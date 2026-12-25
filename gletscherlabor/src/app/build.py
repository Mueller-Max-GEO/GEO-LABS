import sys,os; sys.path.insert(0,'.'); os.chdir('.'); os.environ.update(TB='.75',OUTF='.15',LIA='-1.6')
from inv import *; import json,zlib,base64
st=np.load('states.npz'); z=np.load('z10.npy'); B=st['B']; line=np.load('line.npz'); reg=np.load('reg.npy'); ice06=np.load('ice06_10.npy'); P=np.load('P.npy')
up=lambda a: cv2.resize(np.asarray(a,np.float32).reshape(NY,NX),(FX,FY),interpolation=cv2.INTER_CUBIC)
def spline(a):   # wie im Shader: kubischer B-Spline
    a=np.pad(np.asarray(a,np.float64).reshape(NY,NX),2,mode='edge'); y=(np.arange(FY)+.5)/FY*NY-.5+2; x=(np.arange(FX)+.5)/FX*NX-.5+2; return ndi.map_coordinates(a,np.meshgrid(y,x,indexing='ij'),order=3,prefilter=False,mode='nearest').astype(np.float32)
hc=np.maximum(Zs-B,0).reshape(NY,NX); hf=np.maximum(spline(hc),0); w=np.clip(cv2.GaussianBlur((hf>4).astype(np.float32),(0,0),3)*1.6-.4,0,1)
rng=np.random.default_rng(1); rough=sum(a*cv2.GaussianBlur(rng.standard_normal((FY,FX)).astype(np.float32),(0,0),s)*s for s,a in((1.2,.9),(3,1.6),(8,2.5)))
zb=cv2.GaussianBlur(z,(0,0),4); zs_=spline(Zs)
bed=np.where(hf>0,z*(1-w)+(np.minimum(zb,z+3)-hf+rough*np.clip(hf/25,0,1))*w-hf*(1-w)*np.clip(hf/6,0,1),z); bed=np.minimum(bed,z).astype(np.float32)
res=np.clip(z-cv2.GaussianBlur(z,(0,0),6),-5,5)*np.clip(cv2.GaussianBlur((ndi.binary_erosion(np.load('hef10.npy')>0,iterations=6)|ndi.binary_erosion(np.load('ice_now10.npy'),iterations=6)).astype(np.float32),(0,0),4),0,1)
print('bed-z',(bed-z).min(),'res',res.std())
Bc=cv2.resize(bed,(NX,NY),interpolation=cv2.INTER_AREA); print('Bett grob/fein',np.abs(Bc.ravel()-B)[B<Zs-10].mean())
parts=[];meta={}
def add(n,a,q=None,off=0.):
    a=np.asarray(a); sh=a.shape
    if q is not None: a=np.clip(np.round((a-off)/q),0,65535).astype(np.uint16)
    if a.dtype==np.uint16 and a.ndim==2:   # Prädiktor + Byte-Ebenen
        e=a.astype(np.int64); p=np.zeros_like(e); p[1:,1:]=e[:-1,1:]+e[1:,:-1]-e[:-1,:-1]; p[0,1:]=e[0,:-1]; p[1:,0]=e[:-1,0]; d=((e-p)&65535); zz=np.where(d<32768,d*2,(65536-d)*2-1).astype(np.uint16); raw=(zz&255).astype(np.uint8).tobytes()+(zz>>8).astype(np.uint8).tobytes(); enc='p'
    elif a.dtype==np.uint16: raw=(a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes(); enc='s'
    else: raw=a.tobytes(); enc='r'
    c=zlib.compressobj(9,zlib.DEFLATED,-15); b=c.compress(raw)+c.flush(); meta[n]=dict(o=sum(map(len,parts)),l=len(b),n=int(a.size),raw=len(raw),t=str(a.dtype),e=enc,w=int(sh[-1]) if a.ndim==2 else 0,q=q or 0,off=off); parts.append(b)
add('bed',bed,.1,1900.); add('res',res,.05,-10.); add('B',B.reshape(NY,NX),.05,1900.)
add('accf',np.round(np.clip(g.accf,0,1)*255).astype(np.uint8)); add('wall',(g.wall>0).astype(np.uint8)); add('aval',(g.aval+1).astype(np.uint16)); add('reg',reg.astype(np.uint8)); add('rad',np.clip(np.round(p['R']/1.5),0,255).astype(np.uint8).reshape(24,-1))
for t in 'ab':
    for k,q in (('H',.01),('M',.002),('D',.001),('Ds',.0001),('firn',.001),('snow',.001)): add(t+'_'+k,st[t+'_'+k].reshape(NY,NX),q)
    add(t+'_bann',st[t+'_bann'].reshape(NY,NX),.001,-20.)
    for k in ('csnow','cfirn','cblast'): add(t+'_'+k,st[t+'_'+k].astype(np.float32))
i0=1850-Y0; add('T',T[i0:].astype(np.float32).ravel()); add('Pr',PR[i0:].astype(np.float32).ravel()); add('lx',line['x'].astype(np.float32)); add('ly',line['y'].astype(np.float32)); add('ls',line['s'].astype(np.float32)); add('lk',line['k'].astype(np.uint16))
blob=b''.join(parts)
r=cv2.imread('albedo.png'); ok,alb=cv2.imencode('.jpg',r,[cv2.IMWRITE_JPEG_QUALITY,84,cv2.IMWRITE_JPEG_PROGRESSIVE,0,cv2.IMWRITE_JPEG_OPTIMIZE,1])
svf=np.load('svf10.npy'); sh=np.load('sh10.npy'); rr=np.load('rr10.npy'); aux=np.dstack([np.clip(rr/1.25,0,1),np.clip(svf,0,1),sh])*255; ok,au=cv2.imencode('.jpg',aux.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
ref=slice(1961-Y0,1991-Y0); refT=T[ref].mean(0); refP=PR[ref].mean(0); a=slice(1906-Y0,2006-Y0); vent=1.6-T[a].mean()
obs=[[y,OBS[y][0],None if np.isnan(OBS[y][1]) else OBS[y][1],None if np.isnan(OBS[y][2]) else OBS[y][2]] for y in OBS]
peaks=[['Weißkugel',27505,66805,3739],['Langtauferer Spitze',42505,59205,3529],['Hintere Hintereisspitze',56405,39205,3485],['Finailspitze',108105,86305,3514],['Weißseespitze',20605,13005,3498]]
for q in peaks: q[1]/=10; q[2]/=10; print(q, z[int(q[2]/10),int(q[1]/10)])
info=dict(NX=NX,NY=NY,DX=DX,FX=FX,FY=FY,y0=1850,yEnd=2025,nyears=int(len(T)-i0),P=[float(v) for v in P],crad=(p['flat'][:,None]*np.array([.55,.78,1.,1.1,1.2])).ravel().round(2).tolist(),hw=st['hw'].round(4).tolist(),wEnd=float(st['wEnd']),refT=refT.round(3).tolist(),refP=refP.round(2).tolist(),lia=-1.6,vent=float(vent),obs=obs,peaks=peaks,meta=meta)
sr={int(r[0]):r for r in np.load('series.npy')}; Y=[y for y in OBS if y<=2011]; de=lambda v,d: (('%+.*f'%(d,v)) if d==2 else '%.*f'%(d,v)).replace('.',',').replace('-','−').replace('+','+')
m=lambda i,o: (np.mean([sr[y][i] for y in Y]),np.mean([OBS[y][o] for y in Y])); mb,oe=m(1,0),m(2,1); area=lambda y:(sr[y][3],OBS[y][2])
cmp_=[('Mittlere Jahresbilanz 1953–2011',de(mb[0],2)+' m',de(mb[1]/1000,2)+' m'),('Mittlere ELA 1953–2011',de(oe[0],0)+' m',de(oe[1],0)+' m'),('Fläche 1953',de(area(1953)[0],1)+' km²',de(area(1953)[1],1)+' km²'),('Fläche 2011',de(area(2011)[0],1)+' km²',de(area(2011)[1],1)+' km²'),('Fläche 2022',de(area(2022)[0],1)+' km²',de(area(2022)[1],1)+' km²'),('Jahresbilanz 2022',de(sr[2022][1],2)+' m',de(OBS[2022][0]/1000,2)+' m'),('Größte Eisdicke 2023','136 m','etwa 162 m')]
CMP=''.join('<tr><td>%s</td><td>%s</td><td>%s</td></tr>'%c for c in cmp_); print(cmp_)
b64=lambda b: base64.b64encode(b).decode()
A='app/'; rd=lambda f: open(A+f,encoding='utf8').read()
J=open('simjs.js').read(); J='function jsCore(){'+J[:J.index('var retasmFunc')]+'\nreturn asmFunc({});}'
html=rd('page.html').replace('/*CSS*/',rd('style.css')).replace('/*JS*/','\n'.join(rd(f) for f in('shaders.js','gl.js','ui.js'))).replace('/*WORKER*/',rd('worker.js').replace('/*JSCORE*/',J)).replace('@CMP@',CMP).replace('@INFO@',json.dumps(info,separators=(',',':'))).replace('@BLOB@',b64(blob)).replace('@ALB@',b64(alb.tobytes())).replace('@AUX@',b64(au.tobytes())).replace('@WASM@',b64(open('sim.wasm','rb').read()))
open(A+'index.html','w',encoding='utf8').write(html); print('blob %.2f alb %.2f aux %.2f gesamt %.2f MB'%(len(blob)/1e6,len(alb)/1e6,len(au)/1e6,len(html.encode())/1e6)); print({k:round(v['l']/1e3) for k,v in meta.items() if v['l']>3e4}); print('Vent Mittel 61-90 %.2f, 1996-2025 %.2f'%(refT.mean()+vent,T[1996-Y0:].mean()+vent),'P',refP.sum())
