import ctypes, numpy as np
from common import *
L=ctypes.CDLL('./sim.so'); L.ptr.restype=ctypes.c_void_p
for f in ('step','flow'): pass
L.init.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_float]; L.step.argtypes=[ctypes.c_float]*4+[ctypes.c_int]; L.balance.restype=ctypes.c_float
L.balance.argtypes=[ctypes.c_void_p,ctypes.c_void_p]+[ctypes.c_float]*3+[ctypes.c_void_p]
L.init(NX,NY,DX)
names=['B','H','M','D','snow','firn','bacc','bann','tfree','us','vs','accf','tbx','wall','rad','aval','P','csnow','cfirn','cblast','crad','Ds','melt','S']
def view(k,n,t=ctypes.c_float): return np.ctypeslib.as_array(ctypes.cast(L.ptr(names.index(k)),ctypes.POINTER(t)),(n,))
MAXN=40000; N=NX*NY
class G: pass
g=G()
for k in names:
    if k=='rad': g.rad=view(k,24*MAXN).reshape(24,MAXN)
    elif k=='aval': g.aval=view(k,N,ctypes.c_int32)
    elif k=='P': g.P=view(k,32)
    elif k in('csnow','cfirn','cblast'): setattr(g,k,view(k,400).reshape(5,80))
    elif k=='crad': g.crad=view(k,120).reshape(24,5)
    else: setattr(g,k,view(k,N))
p=np.load('prep.npz'); T,PR=p['T'].astype(np.float32),p['P'].astype(np.float32); Y0=1802
g.accf[:]=p['accf'].ravel(); g.wall[:]=p['wall'].ravel(); g.aval[:]=p['aval']
for k in range(24): g.rad[k,:N]=p['R'][k].ravel(); g.crad[k]=p['flat'][k]*np.array([.55,.78,1.0,1.1,1.2])
hef=p['hef'].ravel(); Zs=p['Z'].ravel(); g.P[9]=p['zr']
def reset(B,H,M=0,D=0,firn=0,Ds=0,tfree=9999):
    g.B[:]=B;g.H[:]=H;g.M[:]=M;g.D[:]=D;g.firn[:]=firn;g.Ds[:]=Ds;g.tfree[:]=tfree;g.snow[:]=0;g.bacc[:]=0;g.bann[:]=0;g.csnow[:]=0;g.cfirn[:]=0;L.setsub(0)
def year(y,dT=0.,dP=0.,flow=1,cb=None):
    t,q=(T[y-Y0],PR[y-Y0]) if np.isscalar(y) else y
    for k in range(24):
        L.step(float(t[k//2]),float(q[k//2]),dT,dP,flow)
        if cb: cb(k)
OBS={int(r.split(',')[0]):[float(x) if x else np.nan for x in r.split(',')[1:]] for r in open('obs.txt').read().split()}
def ela(b,z,mask,bw=50):
    c=np.arange(2400,3750,bw); m=np.array([np.median(b[mask&(np.abs(z-q)<bw)]) if (mask&(np.abs(z-q)<bw)).sum()>5 else np.nan for q in c])
    ok=np.isfinite(m); c,m=c[ok],m[ok]
    if m[0]>=0: return c[0]
    for i in range(len(m)-1):
        if m[i]<0<=m[i+1] and (i+2>=len(m) or m[i+2]>=0 or m[i+1]>.1): return c[i]+(c[i+1]-c[i])*(-m[i])/(m[i+1]-m[i])
    return c[-1]
