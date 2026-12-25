from gl import *
from scipy.optimize import minimize
ys=[y for y in OBS if y<=2011]; bo=np.array([OBS[y][0] for y in ys])/1000; eo=np.array([OBS[y][1] for y in ys])
# Geometrie 1953-2011: Oberfläche näherungsweise 2006 + Absenkung der Zunge; Maske HEF 2003
def run(years,prof=None):
    out=[];w=[];el=[]
    for y in years:
        reset(Zs-300,300.); 
        ww=[0]
        def cb(k):
            if k==14: ww[0]=g.bacc[hef].mean()
        # Firn: Vorjahresfirn vorhanden oberhalb 3050 m
        g.firn[:]=np.where(Zs>3080,2.,0)
        year(y,flow=0,cb=cb); b=g.bann.copy(); out.append(b[hef].mean()); w.append(ww[0]); el.append(ela(b,Zs,hef))
    return np.array(out),np.array(w),np.array(el)
pz=np.array([2525,2575,2625,2675,2725,2775,2825,2875,2925,2975,3025,3075,3125,3175,3225,3275,3325,3375,3425,3475]); pb=np.array([-8916,-6294,-5258,-4780,-4158,-4052,-2893,-2461,-2036,-1709,-1831,-1668,-1398,-1465,-1300,-998,-649,-218,-198,-73])/1000
x0=np.array([1.7,6.0,10.5,1.65,0.6,6.3])
def setp(x): g.P[3]=x[0]*1e-3; g.P[4]=x[1]*1e-6; g.P[5]=x[2]*1e-6; g.P[7]=x[3]; g.P[8]=x[4]; g.P[0]=-x[5]*1e-3
def cost(x,full=False):
    if min(x[:4])<0.1 or x[2]<x[1]*1.15 or not 5.4<x[5]<6.8 or abs(x[4])>2.5 or x[0]>5 or x[3]>1.75 or x[0]>2.0 or x[1]<4.: return 1e6
    setp(x); b,w,e=run(ys[::1] if full else ys[::2]); o,oe=(bo,eo) if full else (bo[::2],eo[::2])
    reset(Zs-300,300.); g.firn[:]=np.where(Zs>3300,2.,0); year(2018,flow=0); p18=np.array([g.bann[hef&(np.abs(Zs-q)<40)].mean() if (hef&(np.abs(Zs-q)<40)).sum()>3 else np.nan for q in pz])
    c=np.mean((b-o)**2)/.3**2+((b-o).mean()/.05)**2*.5+((w.mean()-1.0)/.15)**2+np.mean((e-oe)**2)/80**2+((e-oe).mean()/25)**2*.5+np.nanmean((p18-pb)**2)/.6**2*.7
    if full: return b,w,e,p18,c
    return c
if __name__=='__main__':
    import time; t=time.time(); print(cost(x0),time.time()-t)
    r=minimize(cost,x0,method='Nelder-Mead',options=dict(maxfev=600,xatol=.01,fatol=.01,initial_simplex=np.vstack([x0]+[x0+d for d in np.diag([.4,1.5,1.5,.3,.6,.4])])))
    print(np.round(r.x,3),r.fun,time.time()-t); b,w,e,p18,c=cost(r.x,True); np.save('calx3.npy',r.x)
    print('b: Mittel Modell %.3f Messung %.3f  RMSE %.3f  r=%.3f'%(b.mean(),bo.mean(),np.sqrt(np.mean((b-bo)**2)),np.corrcoef(b,bo)[0,1])); print('Winter',w.mean())
    ok=np.isfinite(e); print('ELA Modell %.0f Messung %.0f RMSE %.0f r=%.2f'%(e.mean(),eo.mean(),np.sqrt(np.mean((e-eo)**2)),np.corrcoef(e,eo)[0,1]))
    i=[k for k,y in enumerate(ys) if 1961<=y<=1990]; print('61-90: b',b[i].mean(),bo[i].mean(),'ELA',e[i].mean(),eo[i].mean())
    print('Profil 2018',np.c_[pz,np.round(p18,2),pb].tolist())
    s=np.polyfit(bo,eo,1); s2=np.polyfit(b,e,1); print('ELA0 (b=0): Messung %.0f Modell %.0f'%(s[1],s2[1]))
    for nm in ('calx3.npy',):
        setp(np.load(nm)); print(nm)
        for y in (2018,2022,2024):
            reset(Zs-300,300.); g.firn[:]=np.where(Zs>3300,2.,0); ww=[0]
            def cb(k):
                if k==14: ww[0]=g.bacc[hef].mean()
            year(y,flow=0,cb=cb); print(y,'b %.2f (Mess. %s) Winter %.2f ELA %.0f'%(g.bann[hef].mean(),OBS[y][0]/1000,ww[0],ela(g.bann,Zs,hef)))
