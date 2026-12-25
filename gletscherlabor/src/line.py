from inv import *
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
def build():
    q=np.load('ia.npz'); H=q['H55'].reshape(NY,NX); zs=G(Zs,1.2).reshape(NY,NX)
    d=ndi.distance_transform_edt(p['hef'])
    floor=ndi.minimum_filter(zs,size=11); rel=zs-floor
    c=np.where(p['hef'],1+30/(.3+d)**1.6,1+(rel/12)**1.5+6)
    idx=np.arange(N).reshape(NY,NX); R,C,W=[],[],[]
    for dj,di in((0,1),(1,0),(1,1),(1,-1)):
        a=idx[max(0,-dj):NY-max(0,dj),max(0,-di):NX-max(0,di)]; b=idx[dj:, di:] if di>=0 else idx[dj:, :NX+di]
        if di<0: a=idx[:NY-dj,-di:]
        w=(c.ravel()[a]+c.ravel()[b])/2*np.hypot(dj,di); up=0
        R+=[a.ravel(),b.ravel()];C+=[b.ravel(),a.ravel()];W+=[w.ravel()]*2
    Gm=coo_matrix((np.concatenate(W),(np.concatenate(R),np.concatenate(C))),shape=(N,N)).tocsr()
    hj,hi=91,41
    # Ende: tiefster Punkt am Ostrand
    je=int(np.argmin(zs[:60,NX-1])); print('Start',zs[hj,hi],'Ende',je,zs[je,NX-1])
    D,pr=dijkstra(Gm,indices=idx[hj,hi],return_predecessors=True); k=idx[je,NX-1]; path=[k]
    while pr[k]>=0: k=pr[k]; path.append(k)
    path=np.array(path[::-1]); y,x=np.divmod(path,NX); xs=ndi.gaussian_filter1d((x+.5)*DX,4,mode='nearest'); ys=ndi.gaussian_filter1d((y+.5)*DX,4,mode='nearest')
    s=np.r_[0,np.cumsum(np.hypot(np.diff(xs),np.diff(ys)))]; sn=np.arange(0,s[-1],37.5); lx=np.interp(sn,s,xs); ly=np.interp(sn,s,ys); k=(ly//DX).astype(int)*NX+(lx//DX).astype(int)
    np.savez('line.npz',x=lx,y=ly,s=sn,k=k); v=cv2.imread('view/ia.jpg'); cv2.polylines(v,[np.int32(np.c_[lx,ly]/15)],False,(255,0,255),2); cv2.imwrite('view/line.jpg',v); print(len(sn),sn[-1])
    r,_=region(); np.save('reg.npy',r); print('Region km2',r.sum()*DX*DX/1e6)
_l=np.load('line.npz'); sn,k=_l['s'],_l['k']
def tip(H):
    t=0;gap=0
    for i in range(len(k)):
        if H[k[i]]>4: t=i;gap=0
        elif i>30:
            gap+=1
            if gap>3: break
    return sn[t]
