import os
# Endlauf: Zustände 1849 und 2025, Prüfwerte
os.environ.setdefault('TB','.75'); os.environ.setdefault('OUTF','.15'); os.environ.setdefault('LIA','-1.6')
from inv import *; import line as LN, json
q=np.load('fin.npz'); B=q['B']; d=float(os.environ['LIA']); reg=np.load('reg.npy').ravel()
def st(): return dict(H=g.H.copy(),M=g.M.copy(),D=g.D.copy(),Ds=g.Ds.copy(),firn=g.firn.copy(),snow=g.snow.copy(),tfree=g.tfree.copy(),csnow=g.csnow.ravel().copy(),cfirn=g.cfirn.ravel().copy(),cblast=g.cblast.ravel().copy(),bann=g.bann.copy())
crad=np.array([.55,.78,1.0,1.1,1.2]); rr=cv2.resize(np.load('rr10.npy'),(NX,NY),interpolation=cv2.INTER_AREA).ravel()
def cw(m):   # Gewichte der Strahlungsklassen
    r=np.clip(np.interp(rr[m],crad,range(5)),0,4); i=np.minimum(r.astype(int),3); f=r-i; w=np.zeros(5); np.add.at(w,i,1-f); np.add.at(w,i+1,f); return w/w.sum()
hw=cw(hef); print('Klassengewichte',hw.round(2))
def colela():
    o=[]
    for b in range(5):
        a=g.cblast[b]; z=2000.; 
        for i in range(78,-1,-1):
            if a[i+1]<0: z=4000. if i==78 else 2000+25*(i+1); break
            if a[i]<0: z=2000+25*(i+a[i]/(a[i]-a[i+1])); break
        o.append(z)
    return float(np.dot(o,hw))
reset(B,q['H18']); rows=[]; np.save('P.npy',g.P.copy())
for y in range(1802,2026):
    ww=[0]
    def cb(k):
        if k==13: ww[0]=g.bacc[hef&(g.H>3)].mean()
    year(y,dT=corr(y,d),cb=cb)
    if y==1849: s0=st()
    if y in(1995,2010): print(y,'v max',np.hypot(g.us,g.vs)[hef&(g.H>20)].max())
    if y==2023: H=np.where(hef,g.H,0); k=H.argmax(); print('2023: Hmax %.0f m bei %.0f m; Zunge mittel (z<2900) %.0f'%(H.max(),(B+H)[k],H[(H>5)&(Zs<2900)].mean()))
    m=reg&(g.H>3); rows.append((y,g.bann[m].mean(),colela(),m.sum()*DX*DX/1e6,LN.tip(g.H)/1000,g.H[m].sum()*DX*DX/1e9,ww[0]))
s1=st(); rows=np.array(rows); np.savez('states.npz',B=B,hw=hw,wEnd=ww[0],**{'a_'+k:v for k,v in s0.items()},**{'b_'+k:v for k,v in s1.items()}); np.save('series.npy',rows)
R={int(r[0]):r for r in rows}; ys=[y for y in OBS]; b=np.array([R[y][1] for y in ys]); bo=np.array([OBS[y][0]/1000 for y in ys]); e=np.array([R[y][2] for y in ys]); eo=np.array([OBS[y][1] for y in ys]); a=np.array([R[y][3] for y in ys]); ao=np.array([OBS[y][2] for y in ys])
ok=np.isfinite(eo)&(eo<3400); print('b %.2f / %.2f r %.2f RMSE %.2f'%(b.mean(),bo.mean(),np.corrcoef(b,bo)[0,1],np.sqrt(((b-bo)**2).mean()))); print('ELA Säule %.0f / %.0f r %.2f RMSE %.0f'%(e[ok].mean(),eo[ok].mean(),np.corrcoef(e[ok],eo[ok])[0,1],np.sqrt(((e-eo)[ok]**2).mean())))
print('Winter 1961-2010',np.mean([R[y][6] for y in range(1961,2011)]))
for y in (1850,1855,1900,1920,1953,1969,1979,1990,2003,2011,2018,2022,2024,2025): print(y,'b %.2f ELA %.0f Fl %.2f L %.2f Vol %.3f'%tuple(R[y][1:6]), OBS.get(y))
pic([(s0['H']>5,(0,0,255)),(q['H79']>5,(0,200,255)),(s1['H']>5,(255,120,0)),(now,(0,255,0))] if 'now' in globals() else [(s0['H']>5,(0,0,255)),(s1['H']>5,(255,120,0)),(p['now'].ravel(),(0,255,0))],'view/fin.jpg')
