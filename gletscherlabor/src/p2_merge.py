import cv2, numpy as np
from scipy import ndimage as ndi
from common import *
at=np.load('dem10.npy'); st=np.load('st10.npy'); ok=np.isfinite(st)
bad=np.zeros_like(ok); sub=np.abs(np.nan_to_num(st-at))>12; bad[585:670,490:595]=sub[585:670,490:595]; ok&=~ndi.binary_dilation(bad,iterations=4)
w=np.clip(ndi.distance_transform_edt(ok)/12-0.1,0,1); w=w*w*(3-2*w)
z=at*(1-w)+np.nan_to_num(st)*w
z=z.astype(np.float32); np.save('z10.npy',z)
gy,gx=np.gradient(z,DF); a,e=np.radians(315),np.radians(42); nz=1/np.sqrt(gx**2+gy**2+1)
hs=np.clip((-gx*np.sin(a)*np.cos(e)+gy*np.cos(a)*np.cos(e)+np.sin(e))*nz,0,1); cv2.imwrite('view/hs2.png',(hs*255).astype(np.uint8))
print(z.min(),z.max(),np.unravel_index(z.argmax(),z.shape))
# --- Luftbild zusammensetzen, Farben angleichen
A=cv2.imread('at.png').astype(np.float32); I=cv2.imread('it.png').astype(np.float32)
va=~ndi.binary_dilation((A.min(2)>249),iterations=6,structure=np.ones((3,3))); lab,n=ndi.label(~va); 
sz=ndi.sum(~va,lab,range(1,n+1)); holes=np.isin(lab,1+np.where(sz<200000)[0]); va|=holes      # helles Eis ist gültig
vi=~ndi.binary_dilation((I.min(2)>249),iterations=6,structure=np.ones((3,3))); lab,n=ndi.label(~vi); sz=ndi.sum(~vi,lab,range(1,n+1)); vi|=np.isin(lab,1+np.where(sz<200000)[0])
ov=va&vi; print('AT',va.mean(),'IT',vi.mean(),'overlap',ov.mean(),'none',(~(va|vi)).mean())
# Histogramm-Angleich im Überlapp (ohne Eis/Schatten)
lum=A.mean(2); q=ov&(lum>50)&(lum<190)&(I.mean(2)>40)&(I.mean(2)<200)
for c in range(3):
    ps=np.linspace(2,98,25); s=np.percentile(I[...,c][q],ps); t=np.percentile(A[...,c][q],ps)
    s=np.r_[0,s,255]; t=np.r_[t[0]*0.4,t,255]; I[...,c]=np.interp(I[...,c],s,t)
d=ndi.distance_transform_edt(va); w=np.clip(d/40,0,1)[...,None]; w=np.where(vi[...,None],w,1)
O=A*w+I*(1-w); O=np.where((va|vi)[...,None],O,128)
cv2.imwrite('ortho_raw.png',np.clip(O,0,255).astype(np.uint8)); cv2.imwrite('view/o.jpg',cv2.resize(np.clip(O,0,255).astype(np.uint8),(1350,1125),interpolation=cv2.INTER_AREA))
