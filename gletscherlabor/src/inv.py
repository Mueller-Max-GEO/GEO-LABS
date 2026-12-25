import sys
from gl import *; import cal2,time,cv2
from scipy import ndimage as ndi
cal2.setp(np.load('calx3.npy'))
G=lambda a,s: ndi.gaussian_filter(np.asarray(a,float).reshape(NY,NX),s).ravel()
g06=p['g06'].ravel(); hefm=p['hef']
# HEF-Einzugsgebiet: nächster Gletscher in g06 (ohne Kesselwand usw.) + Vorfeld im Rofental bis 2300 m
def corr(y,d): return d if y<=1855 else (d*(1885-y)/30 if y<1885 else 0.)
BL=[]
def hist(B,s,d,y0=1802,y1=2006,save=()):
    reset(B,*s); o={}; BL.clear()
    for y in range(y0,y1+1):
        year(y,dT=corr(y,d)); 
        if y in OBS and OBS[y][0]==OBS[y][0]: m=hef&(g.H>3); BL.append((y,g.bann[m].mean(),OBS[y][0]/1000,ela(g.bann,B+g.M+g.H,m),OBS[y][1]))
        if y in save: o[y]=[g.H.copy(),g.M.copy(),g.D.copy(),g.firn.copy(),g.Ds.copy(),g.tfree.copy(),g.csnow.copy(),g.cfirn.copy()]
    return o
def bed0():
    zs=G(Zs,3).reshape(NY,NX); gy,gx=np.gradient(zs,DX); a=np.arctan(np.hypot(gx,gy)); Hg=np.clip(1.1e5/(0.8*900*9.81*np.maximum(np.sin(a),.09)),0,230).ravel()
    dist=ndi.distance_transform_edt(p['g06']).ravel()*DX; Hg=np.where(g06,np.minimum(Hg,1.1*np.sqrt(dist*120)),0); return (G(Hg,1)*g06).astype(np.float32)
o2=cv2.resize(cv2.imread('ortho_raw.png'),(NX*5,NY*5),interpolation=cv2.INTER_AREA)
def pic(maps,fn):
    v=o2.copy()
    for m,c in maps:
        k,_=cv2.findContours(cv2.resize(m.reshape(NY,NX).astype(np.uint8),(NX*5,NY*5),interpolation=cv2.INTER_LINEAR),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(v,k,-1,c,2)
    cv2.imwrite(fn,v)
import os
OUTF=float(os.environ.get('OUTF','.3')); g.P[8]+=float(os.environ.get('TB','0'))
foot=ndi.binary_dilation(p['g06'],iterations=3).astype(float); g.accf[:]=(p['accf'].ravel()*np.clip(OUTF+(1-OUTF)*G(foot,1.2),0,1)).astype(np.float32)
av=p['aval'].copy(); ok=av>=0; av[ok]=np.where(ndi.binary_dilation(p['g06'],iterations=2).ravel()[av[ok]],av[ok],-1); g.aval[:]=av
# Einzugsgebiet HEF: Fließweg auf geglätteter Fläche führt in die Maske von 2003
def region():
    zs=G(Zs,1.5).reshape(NY,NX); nxt=np.zeros(N,int)
    for j in range(NY):
        for i in range(NX):
            y0,y1,x0,x1=max(j-1,0),min(j+2,NY),max(i-1,0),min(i+2,NX); w=zs[y0:y1,x0:x1]; a,b=np.unravel_index(w.argmin(),w.shape); nxt[j*NX+i]=(y0+a)*NX+x0+b
    lab=hefm.ravel().copy(); 
    for k in range(N):
        q=k; 
        for _ in range(400):
            if hefm.ravel()[q]: lab[k]=True; break
            if nxt[q]==q: break
            q=nxt[q]
    return lab.reshape(NY,NX),nxt
