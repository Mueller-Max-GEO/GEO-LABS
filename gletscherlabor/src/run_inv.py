from inv import *
import sys
d=float(sys.argv[1]); n=int(sys.argv[2]); start=sys.argv[3] if len(sys.argv)>3 else None
A=float(sys.argv[4]) if len(sys.argv)>4 else 1.; g.P[16]=A; g.P[17]=A
if start: q=np.load(start); B=q['B']; s=(q['H18'],)
else: Hg=bed0(); B=(Zs-Hg).astype(np.float32); s=(Hg,)
want=g06; t=time.time()
dist=ndi.distance_transform_edt(p['g06']).ravel()*DX; CAP=np.minimum(300,5+.42*np.maximum(dist-35,0)); B=np.where(want,np.maximum(B,Zs-CAP),Zs).astype(np.float32)
import line as LN; reg=np.load('reg.npy').ravel()
for it in range(n):
    o=hist(B,s,d,save=(1855,1890,1920,1953,1979,1987,2003,2006)); H,M_=o[2006][0],o[2006][1]
    if it<2: s=(o[1855][0],)     # Vorlauf: Start mit LIA-Zustand
    e=B+M_+H-Zs; m=hef
    print(it,'%.0fs Bias HEF %.1f RMSE %.1f Hmax %.0f mean %.0f Vol %.2f | HEFmaske bedeckt %.2f ausserhalb g06 %.1f km2 | Fl 1855 %.1f 1920 %.1f 1979 %.1f 2006 %.1f'%((time.time()-t),e[m].mean(),np.sqrt((e[m]**2).mean()),H[m].max(),H[m].mean(),H[m].sum()*DX*DX/1e9,(H[m]>3).mean(),((H>3)&~want).sum()*DX*DX/1e6,*[(o[y][0]>3).sum()*DX*DX/1e6 for y in (1855,1920,1979,2006)]),flush=True)
    print('    Laenge',[(y,round(LN.tip(o[y][0])/1000,2),round((o[y][0][reg]>3).sum()*DX*DX/1e6,1)) for y in o]); q_=np.array(BL); print('    dynamisch: b %.2f (Mess. %.2f) r %.2f ELA %.0f (%.0f)'%(q_[:,1].mean(),q_[:,2].mean(),np.corrcoef(q_[:,1],q_[:,2])[0,1],np.nanmean(q_[:,3]),np.nanmean(q_[:,4])),flush=True)
    if it<n-1:
        dd=np.where(want,-.6*np.clip(e,-50,50),0); dd=G(dd,.9); B=np.where(want,np.clip(B+dd,Zs-CAP,Zs-3),Zs).astype(np.float32)
np.savez(os.environ.get('OUT','inv')+'.npz',B=B,H18=s[0],H55=o[1855][0],H06=H,H79=o[1979][0],H20=o[1920][0])
pic([(o[1855][0]>5,(0,0,255)),(o[1920][0]>5,(0,200,255)),(o[2006][0]>5,(255,120,0)),(want,(0,255,0))],'view/'+os.environ.get('OUT','inv')+'.jpg')
