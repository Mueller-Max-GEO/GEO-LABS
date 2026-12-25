import cv2, numpy as np, tifffile
from pyproj import Transformer
from scipy import ndimage as ndi
from common import *
t = tifffile.TiffFile('data/hintereis_hoehen_suedtirol.tif'); pg=t.pages[0]; a=pg.asarray().astype(np.float32)
sc=pg.tags[33550].value if 33550 in pg.tags else None; tp=pg.tags[33922].value if 33922 in pg.tags else None
print(a.shape,a.min(),a.max(),sc,tp, pg.tags[42113].value if 42113 in pg.tags else None)
nod = (a<500)|(a>5000); a[nod]=np.nan
tr=Transformer.from_crs(4326,25832,always_xy=True)
x=(np.arange(FX)+.5)*DF; y=(np.arange(FY)+.5)*DF
lon,lat=lonlat(*np.meshgrid(x,y)); E,N=tr.transform(lon,lat)
mt=pg.tags[34264].value if 34264 in pg.tags else (10,0,0,628500,0,-10,0,5191500)
px=(E-mt[3])/mt[0]-.5; py=(N-mt[7])/mt[5]-.5
b=cv2.remap(a,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR,borderValue=np.nan)
at=np.load('dem10.npy'); d=b-at; ok=np.isfinite(d)
print('covered',ok.mean()); 
np.save('st10.npy',b)
v=np.clip((np.nan_to_num(d)+40)/80*255,0,255).astype(np.uint8); v=cv2.applyColorMap(v,cv2.COLORMAP_TWILIGHT_SHIFTED); v[~ok]=0
cv2.imwrite('view/diff.png',cv2.resize(v,(900,750)))
