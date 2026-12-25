import cv2, numpy as np, shapefile
from common import *
p = cv2.imread('data/hintereis_hoehen.png', cv2.IMREAD_UNCHANGED).astype(np.float32)
z = p[...,2]*256+p[...,1]+p[...,0]/256-32768
def samp(img, z_, x0, y0, nx, ny, interp):
    x = (np.arange(nx)+.5)*W/nx; y = (np.arange(ny)+.5)*H/ny
    lon, lat = lonlat(*np.meshgrid(x, y)); mx, my = merc(lon, lat, z_)
    return cv2.remap(img, (mx-x0*256-.5).astype(np.float32), (my-y0*256-.5).astype(np.float32), interp, borderMode=cv2.BORDER_REPLICATE)
dem = samp(z, 14, 8678, 5771, FX, FY, cv2.INTER_CUBIC)
print('dem', dem.min(), dem.max(), 'edges', [dem[0].min(), dem[-1].min(), dem[:,0].min(), dem[:,-1].min()])
np.save('dem10.npy', dem)
im = cv2.imread('data/hintereis_luftbild_2.jpg')
TX, TY = 4096, 3413
at = samp(im[:4096], 15, 17356, 11543, TX, TY, cv2.INTER_LANCZOS4)
it = samp(im[4096:], 15, 17356, 11543, TX, TY, cv2.INTER_LANCZOS4)
cv2.imwrite('at.png', at); cv2.imwrite('it.png', it)
r = shapefile.Reader('data/hef', encoding='latin1'); s = r.shapes()[0]
parts = list(s.parts)+[len(s.points)]
m = np.zeros((FY, FX), np.uint8)
for k in range(len(parts)-1):
    q = np.array(s.points[parts[k]:parts[k+1]]); X, Y = xy(q[:,0], q[:,1])
    cv2.fillPoly(m, [np.round(np.c_[X/DF, Y/DF]*16).astype(np.int32)], 1 if k==0 else 0, shift=4)
print('HEF km2', m.sum()*DF*DF/1e6); np.save('hef10.npy', m)
gy, gx = np.gradient(dem, DF); az, al = np.radians(315), np.radians(42)
nz = 1/np.sqrt(gx**2+gy**2+1)
hs = np.clip((-gx*np.sin(az)*np.cos(al) + gy*np.cos(az)*np.cos(al) + np.sin(al))*nz, 0, 1)
v = cv2.cvtColor((hs*255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
c,_ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(v, c, -1, (0,0,255), 2)
cv2.imwrite('view/hs.png', v)
a = cv2.resize(at, (1350,1125), interpolation=cv2.INTER_AREA); b = cv2.resize(it, (1350,1125), interpolation=cv2.INTER_AREA)
cv2.imwrite('view/at.jpg', a); cv2.imwrite('view/it.jpg', b)
