import cv2, numpy as np, netCDF4 as nc
from scipy import ndimage as ndi
from common import *
z=np.load('z10.npy'); hef10=np.load('hef10.npy')
rs=lambda a,interp=cv2.INTER_AREA: cv2.resize(a.astype(np.float32),(NX,NY),interpolation=interp)
Z=rs(z)
gy,gx=np.gradient(z,DF); slope10=np.degrees(np.arctan(np.hypot(gx,gy))); slope=rs(slope10)
# --- Horizont (36 Azimute) auf 25 m, daraus Direktstrahlung und Himmelsanteil
def horizon(z,d,naz,rmax):
    ny,nx=z.shape; jj,ii=np.mgrid[0:ny,0:nx].astype(np.float32); out=np.zeros((naz,ny,nx),np.float32)
    steps=[];r=d
    while r<rmax: steps.append(r); r=max(r+d,r*1.12)
    for a in range(naz):
        az=2*np.pi*a/naz; sx,sy=np.sin(az)/d,-np.cos(az)/d; h=np.zeros((ny,nx),np.float32)
        for r in steps:
            q=cv2.remap(z,ii+np.float32(r*sx),jj+np.float32(r*sy),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            h=np.maximum(h,(q-z)/r)
        out[a]=np.arctan(h)
    return out
z25=cv2.resize(z,(540,450),interpolation=cv2.INTER_AREA); hz=horizon(z25,25.,36,9000.)
gy2,gx2=np.gradient(z25,25.); nn=1/np.sqrt(gx2**2+gy2**2+1); nxv,nyv,nzv=-gx2*nn,gy2*nn,nn
lat=np.radians(LATM); R=np.zeros((24,NY,NX),np.float32); flat=[]
for k in range(24):
    doy=(273+15.22*(k+.5))%365.25; dec=np.radians(23.44)*np.sin(2*np.pi*(doy-80)/365.25); I=np.zeros_like(z25); F0=0.;n=0
    for h in np.arange(0.25,24,0.5):
        ha=np.radians(15*(h-12)); s=np.sin(lat)*np.sin(dec)+np.cos(lat)*np.cos(dec)*np.cos(ha); n+=1
        if s<=0.02: continue
        el=np.arcsin(s); az=np.arctan2(-np.sin(ha)*np.cos(dec),np.cos(lat)*np.sin(dec)-np.sin(lat)*np.cos(dec)*np.cos(ha))%(2*np.pi)
        a=az/(2*np.pi)*36; a0=int(a)%36; f=a-int(a); H_=hz[a0]*(1-f)+hz[(a0+1)%36]*f
        I0=1367*(1+0.033*np.cos(2*np.pi*doy/365.25))*0.75**(np.exp(-z25.mean()/8400)/s)
        ci=np.clip(nxv*np.cos(el)*np.sin(az)+nyv*np.cos(el)*np.cos(az)+nzv*s,0,None)
        I+=I0*ci*np.clip((el-H_)/0.02+.5,0,1); F0+=I0*s
    R[k]=rs(I/n); flat.append(F0/n)
print('Direktstrahlung flach', np.round(flat).astype(int))
# --- Himmelsanteil (AO) auf 10 m für die Darstellung
hz10=horizon(z,10.,16,2500.); svf=np.mean(np.cos(hz10)**2,0); np.save('svf10.npy',svf.astype(np.float32))
# --- Gletschermasken
o=cv2.imread('ortho_raw.png'); o2=cv2.resize(o,(FX,FY),interpolation=cv2.INTER_AREA).astype(np.float32); b,g,r=o2[...,0],o2[...,1],o2[...,2]
L=(b+g+r)/3; ice=(L>140)&(r-b<9); ice|=(L>205)
blue=(b>r+6)&(L>95)&(z>2750)&(slope10<40); ice|=blue
ice&=(z>2380); ice=ndi.binary_opening(ice,iterations=2); ice=ndi.binary_closing(ice,iterations=4)
lab,n=ndi.label(ice); sz=ndi.sum(ice,lab,range(1,n+1)); ice=np.isin(lab,1+np.where(sz>400)[0]); ice=ndi.binary_fill_holes(ice)&True
print('Eis im Luftbild km2',ice.sum()*1e-4,'davon HEF-Umriss 2003',(ice&(hef10>0)).sum()*1e-4)
g06=ndi.binary_dilation(ice,iterations=6)&(slope10<45); g06=(g06&~ndi.binary_dilation(hef10>0,iterations=3))|(hef10>0)
np.save('ice_now10.npy',ice); np.save('ice06_10.npy',g06)
v=o2.astype(np.uint8).copy(); c,_=cv2.findContours(g06.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(v,c,-1,(0,200,255),1)
c,_=cv2.findContours(ice.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(v,c,-1,(0,0,255),1); cv2.imwrite('view/mask.jpg',v)
# --- Akkumulation, Lawinen, Wände auf 75 m
accf=np.clip(1-(slope-24)/16,0,1); wall=rs((slope10>42).astype(np.float32)); wall=(wall>.45)&(rs(g06.astype(np.float32))<.6)
aval=-np.ones(NX*NY,np.int32)
for j in range(1,NY-1):
    for i in range(1,NX-1):
        if slope[j,i]<=24: continue
        y,x=j,i
        for _ in range(8):
            w=Z[y-1:y+2,x-1:x+2]; d=np.unravel_index(w.argmin(),w.shape); y+=d[0]-1; x+=d[1]-1
            if not(0<y<NY-1 and 0<x<NX-1): break
            if slope[y,x]<=26: aval[j*NX+i]=y*NX+x; break
            if d==(1,1): break
# --- Klima: HISTALP (1801-2003) + ERA5 (1960-2025), Haushaltsjahre Okt-Sep
ds=nc.Dataset('data/histalp.nc'); T=ds['temp'][:,1,1].filled(np.nan).reshape(-1,12); P=ds['prcp'][:,1,1].filled(np.nan).reshape(-1,12); zr=float(ds['hgt'][1,1])
et,ep=[],[]
for y in open('era5.txt').read().strip().split(';'):
    if ':' in y:
        for m in y.split(':')[1].split(): a,b_=m.split('/'); et.append(float(a)); ep.append(float(b_))
et=np.array(et)[9:9+65*12].reshape(-1,12); ep=np.array(ep)[9:9+65*12].reshape(-1,12)   # 1961..2025
h=T[1961-1802:2004-1802]; hp=P[1961-1802:2004-1802]; e=et[:43]; e_p=ep[:43]
print('Korrelation T Jahr/JJA', np.corrcoef(h.mean(1),e.mean(1))[0,1], np.corrcoef(h[:,8:11].mean(1),e[:,8:11].mean(1))[0,1], 'P', np.corrcoef(hp.sum(1),e_p.sum(1))[0,1])
T2=et+(h.mean(0)-e.mean(0)); P2=ep*(hp.mean(0)/e_p.mean(0))
print('Trend-Check JJA 1991-2003 minus 1961-90: HISTALP',h[30:,8:11].mean()-h[:30,8:11].mean(),'ERA5',e[30:,8:11].mean()-e[:30,8:11].mean())
T=np.vstack([T,T2[43:]]); P=np.vstack([P,P2[43:]]); yrs=np.arange(1802,1802+len(T))
f=lambda a,b:(yrs>=a)&(yrs<=b)
for a,b in [(1802,1850),(1851,1900),(1901,1950),(1961,1990),(1991,2020),(1996,2025),(2016,2025)]: print(a,b,'T %.2f  Mai-Sep %.2f  P %.0f'%(T[f(a,b)].mean(),T[f(a,b)][:,7:12].mean(),P[f(a,b)].sum(1).mean()))
np.savez('prep.npz',Z=Z,slope=slope,R=R,flat=np.array(flat),accf=accf,wall=wall,aval=aval,T=T,P=P,zr=zr,hef=rs(hef10.astype(np.float32))>.5,g06=rs(g06.astype(np.float32))>.5,now=rs(ice.astype(np.float32))>.5)
