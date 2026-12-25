import cv2, numpy as np
from scipy import ndimage as ndi
from common import *
z=np.load('z10.npy'); ice06=np.load('ice06_10.npy'); now=np.load('ice_now10.npy'); svf=np.load('svf10.npy'); jj,ii=np.mgrid[0:FY,0:FX].astype(np.float32)
def hor(z,az,rmax=6500):
    sx,sy=np.sin(az)/DF,-np.cos(az)/DF; h=np.full(z.shape,-9.,np.float32); r=DF
    while r<rmax:
        q=cv2.remap(z,ii+np.float32(r*sx),jj+np.float32(r*sy),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); h=np.maximum(h,(q-z)/r); r=max(r+DF,r*1.02)
    return h
def shadow(az,el,soft): return np.mean([np.clip((np.radians(el)-np.arctan(hor(z,np.radians(az+d))))/np.radians(soft)+.5,0,1) for d in(-1.2,-.4,.4,1.2)],0)
def nrm(z,s):
    g=cv2.GaussianBlur(z,(0,0),s) if s else z; gy,gx=np.gradient(g,DF); n=1/np.sqrt(gx*gx+gy*gy+1); return -gx*n,gy*n,n
def ndl(N,az,el): a,e=np.radians(az),np.radians(el); return np.clip(N[0]*np.sin(a)*np.cos(e)+N[1]*np.cos(a)*np.cos(e)+N[2]*np.sin(e),0,1)
SUNAZ,SUNEL=150,40
sh=shadow(SUNAZ,SUNEL,2.5); np.save('sh10.npy',sh.astype(np.float32))
W4,H4=4096,3413; big=lambda a,i=cv2.INTER_CUBIC: cv2.resize(a.astype(np.float32),(W4,H4),interpolation=i)
o=cv2.imread('ortho_raw.png').astype(np.float32)/255; lin=np.power(o,2.2)
# Dunst abziehen, Foto-Beleuchtung herausrechnen
N=nrm(z,1.0); psh=shadow(155,50,3); E=0.30+1.0*ndl(N,155,50)*psh+.0; E=big(E)/ (0.30+np.sin(np.radians(50)))
lin=np.clip(lin-.020,0.002,None)*np.array([1.17,1.0,.955],np.float32)
alb=lin/np.clip(E,.42,1.5)[...,None]
L=alb.mean(2); Lb=cv2.GaussianBlur(L,(0,0),5)
dark=np.clip((.085-Lb)/.06,0,1); g=1+dark*1.6; alb*=g[...,None]
m=alb.mean(2,keepdims=True); alb=alb*(1-dark[...,None]*.6)+m*np.array([.86,.98,1.14],np.float32)*dark[...,None]*.6   # Blaustich der Schatten weg
alb=m*0+ (alb.mean(2,keepdims=True)+(alb-alb.mean(2,keepdims=True))*1.15); alb=np.clip(alb,.004,1)
dk=np.clip((.13-cv2.GaussianBlur(alb.mean(2),(0,0),6))/.07,0,1)[...,None]; mm=alb.mean(2,keepdims=True); bl=np.clip((alb[...,0:1]/np.maximum(alb[...,2:3],.01)-1.0)/.12,0,1)*(alb[...,0:1]>alb[...,1:2]*.97)*(mm<.4); dk=np.maximum(dk,cv2.GaussianBlur(bl.astype(np.float32),(0,0),3)[...,None]); alb=(mm*np.array([.93,1.,1.06],np.float32)*dk*.85+alb*(1-dk*.85))*(1+dk*1.3)
# Eis, Schneeflecken -> Gestein
sm=alb.mean(2); sat=(alb.max(2)-alb.min(2))/(sm+1e-3)
ice=big(ndi.binary_dilation(now,iterations=3))>.5
snow=((sm>.62)&(sat<.35)); snow=cv2.dilate(snow.astype(np.uint8),np.ones((9,9)))>0
mask=ice|snow; print('Maske %',mask.mean()*100)
def fill(img,mask):   # Pull-Push
    lv=[]; a=img*(~mask)[...,None]; w=(~mask).astype(np.float32)
    while min(a.shape[:2])>4: lv.append((a,w)); a=cv2.resize(a,(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA); w=cv2.resize(w,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_AREA)
    f=a/np.maximum(w,1e-4)[...,None]
    for a,w in lv[::-1]:
        f=cv2.resize(f,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR); ww=np.clip(w,0,1)[...,None]; f=np.where(ww>1e-3,a+f*(1-ww),f)
    return f
_l=cv2.GaussianBlur(fill(alb,mask).mean(2),(0,0),11)[...,None]; alb*=1/np.sqrt(1+(np.maximum(_l-.10,0)/.20)**2)
low=cv2.GaussianBlur(fill(alb,mask),(0,0),14); 
# Detail aus dem Gletschervorfeld (hochpass) als Zufallsmosaik
src=alb/np.maximum(cv2.GaussianBlur(fill(alb,mask),(0,0),14),.01); ok=~(cv2.dilate(mask.astype(np.uint8),np.ones((5,5)))>0)
P=192; rng=np.random.default_rng(3); I=cv2.integral((~ok).astype(np.uint8)); zb=big(z)
cand=[]
def patchok(y,x):
    p=alb[y:y+P:3,x:x+P:3]; b,g,r=p[...,0],p[...,1],p[...,2]
    return (g>r*1.13).mean()<.002 and (g>r*1.0).mean()<.35 and p.mean(2).min()>.07 and p.mean(2).std()/p.mean()<.26
while len(cand)<260:
    y,x=rng.integers(0,H4-P),rng.integers(0,W4-P)
    if I[y+P,x+P]-I[y,x+P]-I[y+P,x]+I[y,x]==0 and 2430<zb[y+P//2,x+P//2]<3000 and patchok(y,x): cand.append((y,x))
det=np.zeros_like(alb); ws=np.zeros((H4,W4),np.float32); w1=np.hanning(P+2)[1:-1].astype(np.float32); w2=np.outer(w1,w1)**.8
for y in range(-P//2,H4,P//2):
    for x in range(-P//2,W4,P//2):
        y0,x0,y1,x1=max(y,0),max(x,0),min(y+P,H4),min(x+P,W4)
        if not mask[y0:y1,x0:x1].any(): continue
        a,b=cand[rng.integers(len(cand))]; p=src[a:a+P,b:b+P]; k=rng.integers(4); p=np.rot90(p,k)
        if rng.random()<.5: p=p[:,::-1]
        s=np.s_[y0-y:y1-y,x0-x:x1-x]; det[y0:y1,x0:x1]+=p[s]*w2[s][...,None]; ws[y0:y1,x0:x1]+=w2[s]
det=det.mean(2,keepdims=True)*.8+det*.2; det=np.where(ws[...,None]>1e-4,det/np.maximum(ws,1e-4)[...,None],1); det=1+(det-1)*1.1
grey=np.array([.185,.205,.222],np.float32)   # frischer Schutt / Rundhöcker: grauer
new=(low*.35+grey*.65)*np.clip(det,.35,2.2)
soft=cv2.GaussianBlur(mask.astype(np.float32),(0,0),4)[...,None]; soft=np.maximum(soft,mask[...,None]*np.clip(cv2.GaussianBlur(mask.astype(np.float32),(0,0),6)[...,None]*1.6-.3,0,1)); alb=alb*(1-soft)+new*soft
alb=np.where((mask)[...,None]&(alb.mean(2,keepdims=True)>.62),new,alb)
_l=cv2.GaussianBlur(alb.mean(2),(0,0),9)[...,None]; alb*=np.clip((alb.mean(2,keepdims=True)+.01)/(_l+.01),.3,3)**.45; alb=np.clip(alb,.012,.62); g_=alb.mean(2,keepdims=True); alb=np.clip(g_+(alb-g_)*1.12,.008,1)
out=np.clip(np.power(np.clip(alb*1.0,0,1),1/2.2),0,1)*255; cv2.imwrite('albedo.png',out.astype(np.uint8))
# Probe mit neuer Beleuchtung
E2=big(.38*svf+1.15*ndl(nrm(z,0),SUNAZ,SUNEL)*sh)[...,None]; pv=np.power(np.clip(alb*E2*1.5,0,1),1/2.2)*255
cv2.imwrite('view/a1.jpg',cv2.resize(out.astype(np.uint8),(1365,1138),interpolation=cv2.INTER_AREA)); cv2.imwrite('view/a2.jpg',pv[1300:2300,1000:2400])
# Sommer-Strahlungsklasse 10 m
R=p=np.load('prep.npz')['R']; flat=np.load('prep.npz')['flat']; k=[17,18,19,20,21,22]; N0=nrm(z,1.0); lat=np.radians(LATM); I=np.zeros_like(z); F0=0
dec=np.radians(18.); 
for h in np.arange(5,19.1,1.0):
    ha=np.radians(15*(h-12)); s=np.sin(lat)*np.sin(dec)+np.cos(lat)*np.cos(dec)*np.cos(ha)
    if s<.05: continue
    el=np.arcsin(s); az=np.arctan2(-np.sin(ha)*np.cos(dec),np.cos(lat)*np.sin(dec)-np.sin(lat)*np.cos(dec)*np.cos(ha)); I0=.75**(.72/s)
    I+=I0*ndl(N0,np.degrees(az),np.degrees(el))*np.clip((np.radians(np.degrees(el))-np.arctan(hor(z,az,4000)))/.03+.5,0,1); F0+=I0*s
rr=I/F0; print('Strahlungsverhaeltnis',np.percentile(rr,[1,10,50,90,99])); np.save('rr10.npy',rr.astype(np.float32))
