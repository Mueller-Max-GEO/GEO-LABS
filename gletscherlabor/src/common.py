import numpy as np
LONW, LATN = 10.690, 46.858
LATM = 46.8075
KX = 111320*np.cos(np.radians(LATM)); KY = 111170.0
W, H = 13500.0, 11250.0          # m
DX = 75.0; NX, NY = 180, 150     # simulation grid
DF = 10.0; FX, FY = 1350, 1125   # fine terrain grid
def lonlat(x, y): return LONW+x/KX, LATN-y/KY
def xy(lon, lat): return (lon-LONW)*KX, (LATN-lat)*KY
def merc(lon, lat, z):
    n = 2.0**z*256; r = np.radians(lat)
    return (lon+180)/360*n, (1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*n
