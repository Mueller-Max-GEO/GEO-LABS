/* ============================================================================================
   e_water.js – Wasser: Die Oberfläche liest Höhe, Tiefe, Trübung, Schaum und Strömung direkt aus der Simulation.
   Zwischen zwei Rechenschritten wird weich überblendet. Das Wasservolumen entsteht aus der Lichtabsorption (FOGGLSL in d_scene.js).
   ============================================================================================ */
let cur=1, simN=-2;
function swapA(){ cur=1-cur; WU.uA0.value=texA[1-cur]; WU.uA1.value=texA[cur]; }
/* Ruhezustand bei gegebener Verformung k (Phase 1: Der Meeresboden sinkt langsam, das Wasser bleibt ruhig) */
function packRest(k){ const A=bufA[cur], b0=S0.b0, bD=S0.bD, xs=S0.xs;
  for(let n=0;n<S0.N;n++){ const bed=b0[n]-bD[n]*k, h=(bed<0&&xs[n%NXW]<CH_X1+0.5)?-bed:0, o=4*n; A[o]=bed+h; A[o+1]=h; A[o+2]=0; A[o+3]=0; }
  bufA[1-cur].set(A); bufV.fill(0); texA[0].needsUpdate=texA[1].needsUpdate=texV.needsUpdate=true; WU.uMix.value=1; simN=-2; }
/* Simulation auf die Zeit tau bringen und in die Texturen schreiben; false = noch nicht ganz erreicht (wird im nächsten Bild fortgesetzt) */
function simFrame(tau,kk,budget){
  if(tau<=0||!rec||!rec.done||scen.R<=0){ packRest(kk); return true; }
  const S=rec.S, n=Math.min(Math.floor(tau/S.dt+1e-6),Math.floor(TAUEND/S.dt)-1);
  if(simN===n&&S.steps===n+1){ WU.uMix.value=clamp(tau/S.dt-n,0,1); return true; }
  if(simN===n-1&&S.steps===n){ swapA(); S.step(); S.pack(bufA[cur],bufV); texA[cur].needsUpdate=texV.needsUpdate=true; simN=n; WU.uMix.value=clamp(tau/S.dt-n,0,1); return true; }
  const ok=rec.seekStep(n,budget);
  S.pack(bufA[1-cur],bufV); texA[1-cur].needsUpdate=true;
  if(!ok){ bufA[cur].set(bufA[1-cur]); texA[cur].needsUpdate=texV.needsUpdate=true; WU.uMix.value=1; simN=-2; return false; }
  S.step(); S.pack(bufA[cur],bufV); texA[cur].needsUpdate=texV.needsUpdate=true; simN=n; WU.uMix.value=clamp(tau/S.dt-n,0,1); return true;
}
/* Wasserstand an einem Punkt (aus den angezeigten Daten): [Wasserspiegel bzw. Boden, Tiefe, u, w] */
const _ws=[0,0,0,0];
function waterAt(x,z){
  const fx=Math.min(S0.fxOf(x),NXW-1.001), fz=clamp((z+ZD)/S0.dz-0.5,0,NZW-1.001), i=Math.floor(fx), k=Math.floor(fz), ux=fx-i, uz=fz-k;
  const A=bufA[cur], B=bufA[1-cur], m=WU.uMix.value, n=k*NXW+i, w=[(1-ux)*(1-uz),ux*(1-uz),(1-ux)*uz,ux*uz], nn=[n,n+1,n+NXW,n+NXW+1];
  let e=0,h=0,u=0,v=0; for(let q=0;q<4;q++){ const o=4*nn[q]; e+=w[q]*(B[o]+(A[o]-B[o])*m); h+=w[q]*(B[o+1]+(A[o+1]-B[o+1])*m); u+=w[q]*bufV[2*nn[q]]; v+=w[q]*bufV[2*nn[q]+1]; }
  _ws[0]=e; _ws[1]=h; _ws[2]=u; _ws[3]=v; return _ws; }


const WCOL={BODY:'#0E4C7C',CREST:'#7CC9DE',MUD:'#3B3022',MUD2:'#846D49',FOAM:'#F3F7F8'};
const waterMat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,side:THREE.DoubleSide,depthWrite:false});
waterMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,WU,{uTime:U.uTime,uN:U.uN,uW:U.uW,uSky:U.uSky});
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform sampler2D uA0; uniform sampler2D uA1; uniform sampler2D uV; uniform float uMix; uniform float uTime; uniform sampler2D uW; uniform sampler2D uN;
attribute float aI; attribute float aFz; attribute float aDx;
varying vec4 vA; varying vec2 vVel; varying vec3 vWp2; varying vec3 vNg;
${SSTGLSL}
vec4 tx(int i,int k){ k=clamp(k,0,${NZW-1}); return mix(texelFetch(uA0,ivec2(i,k),0),texelFetch(uA1,ivec2(i,k),0),uMix); }
/* entlang der Küste weich interpoliert (kubischer B-Spline): keine sichtbaren Zellen in der Wellenfront */
vec4 row(int i,float fz,vec4 w){ int k=int(floor(fz)); return tx(i,k-1)*w.x+tx(i,k)*w.y+tx(i,k+1)*w.z+tx(i,k+2)*w.w; }`)
  .replace('#include <beginnormal_vertex>',`
  int ii=int(aI+0.5); float u=fract(aFz), u2=u*u, u3=u2*u; vec4 bw=vec4(1.0-3.0*u+3.0*u2-u3,4.0-6.0*u2+3.0*u3,1.0+3.0*u+3.0*u2-3.0*u3,u3)/6.0; vec4 dw=vec4(-1.0+2.0*u-u2,-4.0*u+3.0*u2,1.0+2.0*u-3.0*u2,u2)*0.5;
  vec4 c=row(ii,aFz,bw), cl=row(max(ii-1,0),aFz,bw), cr=row(min(ii+1,${NXW-1}),aFz,bw), cd=row(ii,aFz,dw);
  float e0=c.r, el=cl.g>0.004?cl.r:e0, er=cr.g>0.004?cr.r:e0; float ez=c.g>0.02?cd.r/${fl(S0.dz)}:0.0;
  vec3 objectNormal=normalize(vec3(-(er-el)/aDx,1.0,-ez)); vNg=objectNormal;
  int kv=int(floor(aFz)); vVel=mix(texelFetch(uV,ivec2(ii,clamp(kv,0,${NZW-1})),0).rg,texelFetch(uV,ivec2(ii,clamp(kv+1,0,${NZW-1})),0).rg,u);
  #ifdef USE_TANGENT
  vec3 objectTangent=vec3(1.0,0.0,0.0);
  #endif`)
  .replace('#include <begin_vertex>',`vec3 transformed=vec3(position.x, c.g>0.003?c.r:c.r-0.03, position.z);
  { float in1=1.0-sst(${fl(ZD-0.7)},${fl(ZD-0.05)},position.z); float sw=textureLod(uW,position.xz*0.11+vec2(0.010,0.004)*uTime,1.0).b-0.5; transformed.y+=in1*sst(0.12,0.6,c.g)*sw*0.045;
    float tb=textureLod(uN,position.xz*0.45-vec2(0.05,0.01)*uTime,1.0).b-0.5; transformed.y+=in1*clamp(c.a,0.0,1.0)*tb*0.10*sst(0.02,0.12,c.g); }
  vA=c;`)
  .replace('#include <project_vertex>',`#include <project_vertex>
  vWp2=(modelMatrix*vec4(transformed,1.0)).xyz;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float uTime; uniform sampler2D uN; uniform sampler2D uW; uniform sampler2D uSky;
varying vec4 vA; varying vec2 vVel; varying vec3 vWp2; varying vec3 vNg;
${SSTGLSL}
${FOGGLSL}
${Object.entries(WCOL).map(([k,v])=>`#define W_${k} ${lin(v)}`).join('\n')}
vec3 gNw=vec3(0.0,1.0,0.0); float gCov=0.0, gFoam=0.0, gTurb=0.0; vec2 gQ1; vec2 gQ2; float gWq;
vec2 gDx, gDy; bool gFl;                       /* ruhiges Wasser braucht nur eine Lage */
#define FLOWT(tex,sc,sp) (gFl?mix(textureGrad(tex,gQ1*(sc)+(sp)*uTime,gDx*(sc),gDy*(sc)),textureGrad(tex,gQ2*(sc)+(sp)*uTime,gDx*(sc),gDy*(sc)),gWq):textureGrad(tex,vWp2.xz*(sc)+(sp)*uTime,gDx*(sc),gDy*(sc)))`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  { float dep=vA.g, turb=clamp(vA.b*1.15,0.0,1.0), foam=clamp(vA.a,0.0,1.0), eta=vA.r, spd=length(vVel);
    gDx=dFdx(vWp2.xz); gDy=dFdy(vWp2.xz); gFl=spd>0.03;
    if(dep<0.0025) discard;
    /* Muster wandern mit der Strömung (zwei versetzte Phasen, weich überblendet) */
    vec2 fv=clamp(vVel,-1.5,1.5)*0.62; float p1=fract(uTime*0.42), p2=fract(p1+0.5); gWq=abs(1.0-2.0*p1);
    gQ1=vWp2.xz-fv*(p1-0.5); gQ2=vWp2.xz-fv*(p2-0.5)+vec2(3.7,1.9);
    float sea=1.0-sst(${fl(XC-0.4)},${fl(XC+0.1)},vWp2.x);
    /* kleine Wellen: drei Lagen der Wellentextur */
    vec2 s1=FLOWT(uW,0.17,vec2(0.010,0.003)).rg-0.5, s2=FLOWT(uW,0.47,vec2(0.017,-0.012)).rg-0.5, s3=FLOWT(uW,1.31,vec2(-0.030,0.022)).rg-0.5;
    float ruf=0.26+0.55*sst(0.05,0.6,spd)+0.9*foam+0.30*turb; vec2 sl=(s1*0.9+s2*0.8+s3*0.65)*ruf*sst(0.0,0.05,dep); gNw=normalize(vNg+vec3(-sl.x,0.0,-sl.y));
    /* Wellenkörper: beleuchtete und beschattete Flanken machen auch die flache Welle auf dem Meer sichtbar */
    float lam=(dot(vNg,vec3(${fl(SUN.x)},${fl(SUN.y)},${fl(SUN.z)}))-${fl(SUN.y)}); float rise=clamp(eta*1.5,0.0,0.55)*sea; vec3 col=mix(W_BODY,W_CREST,clamp(rise*1.25+max(lam,0.0)*1.5,0.0,0.85)); float cov=clamp(0.05+rise*0.85+abs(lam)*1.5,0.0,0.62)*sst(0.05,0.35,dep); if(lam<0.0) col=mix(col,W_BODY*0.32,clamp(-lam*2.2,0.0,0.75));
    /* Trübung: braunes, schlammiges Wasser mit Schlieren in Strömungsrichtung */
    vec2 dir=spd>0.02?vVel/spd:vec2(1.0,0.0); bool tbd=turb>0.004||dep<0.05, fmy=foam>0.004||turb>0.004||dep<0.05; vec4 na=tbd?FLOWT(uN,0.15,vec2(0.0)):vec4(0.5); vec2 st=vec2(dot(vWp2.xz-vVel*0.0,dir)*0.16-uTime*clamp(spd,0.0,1.2)*0.10,dot(vWp2.xz,vec2(-dir.y,dir.x))*0.55); float sk=tbd?0.6*textureLod(uN,st,1.0).b+0.4*FLOWT(uN,0.42,vec2(0.0)).b:0.5;
    vec3 mud=mix(W_MUD,W_MUD2,clamp(0.12+0.95*na.r*na.r+0.42*(sk-0.5),0.0,1.0)); float tc=clamp(turb*1.25,0.0,1.0)*mix(0.985,0.92,sea)*sst(0.002,0.020,dep); col=mix(col,mud,tc); cov=mix(cov,1.0,tc);
    /* Schaum: Netz aus Blasen, dichter an Wellenfronten */
    float swash=(1.0-sst(0.004,0.045,dep))*sea*(0.35+0.25*sin(uTime*0.7+vWp2.z*2.0)); float fm=clamp(foam*mix(1.7,1.35,turb)+swash+0.30*turb*sst(0.10,0.7,spd),0.0,1.0);
    float pat=fmy?0.62*FLOWT(uW,0.36,vec2(0.0)).a+0.38*FLOWT(uW,1.05,vec2(0.0)).a:0.0; float fa=smoothstep(1.02-1.02*fm,1.30-0.72*fm,pat+0.10)*sst(0.0,0.14,fm); vec3 fc=mix(W_FOAM,mix(mud*1.8+0.05,W_FOAM,0.40),turb); col=mix(col,fc*(0.80+0.30*pat),fa); cov=mix(cov,1.0,fa*0.96);
    gFoam=fa; gTurb=tc; gCov=cov*sst(0.0025,0.012,dep);
    diffuseColor=vec4(col,1.0); }`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  normal=normalize((viewMatrix*vec4(normalize(mix(gNw,vNg,0.35)),0.0)).xyz);`)
  .replace('#include <opaque_fragment>',`
  if(gl_FrontFacing==false){ diffuseColor.a=1.0; outgoingLight=seaFog(vec3(0.045,0.19,0.27),vWp2,vWp2.y+1e-3,0.0); }
  else { vec3 V=normalize(cameraPosition-vWp2); vec3 N=gNw; float nv=max(dot(N,V),0.02); float F=0.02+0.98*pow(1.0-nv,5.0); F*=(1.0-gFoam*0.85); vec3 R=reflect(-V,N); R.y=abs(R.y)+0.02; R=normalize(R);
    vec3 sky=textureLod(uSky,vec2(atan(R.z,R.x)*0.15915494+0.5,asin(clamp(R.y,-1.0,1.0))*0.31830989+0.5),mix(2.0,3.5,gTurb)).rgb*mix(vec3(1.0),vec3(0.60,0.50,0.38),gTurb);
    float rs=max(dot(R,vec3(${fl(SUN.x)},${fl(SUN.y)},${fl(SUN.z)})),0.0); vec3 glint=vec3(1.0,0.90,0.74)*(pow(rs,420.0)*7.0+pow(rs,60.0)*0.28)*(1.0-gFoam); F=clamp(F*(1.0-0.15*gTurb)+0.035*gTurb,0.0,1.0);
    float edge=sst(0.0025,0.02,vA.g); float ga=min(dot(glint,vec3(0.33)),1.0)*edge; float a=1.0-(1.0-gCov)*(1.0-F*edge)*(1.0-ga);
    outgoingLight=(outgoingLight*gCov*(1.0-F)+sky*F*edge+glint*edge)/max(a,1e-3); diffuseColor.a=a; }
#include <opaque_fragment>`);
};
waterMat.customProgramCacheKey=()=>'waterSim3'; waterMat.forceSinglePass=true;      // sonst zeichnet three.js die Unterseite mit vertauschter Flächenrichtung
/* Gitter der Wasseroberfläche: in x die Zellmitten der Simulation (plus Rand), in z doppelt so fein */
const surf=(()=>{ const NC=NXW+2, NR=2*NZW+1, g=new THREE.BufferGeometry(); const P=new Float32Array(NC*NR*3), aI=new Float32Array(NC*NR), aFz=new Float32Array(NC*NR), aDx=new Float32Array(NC*NR);
  for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){ const n=r*NC+c, i=clamp(c-1,0,NXW-1), x=c===0?XL:(c===NC-1?XR:S0.xs[i]), z=-ZD+r*S0.dz/2;
    P[n*3]=x; P[n*3+2]=z; aI[n]=i; aFz[n]=r/2-0.5; aDx[n]=S0.xs[Math.min(i+1,NXW-1)]-S0.xs[Math.max(i-1,0)]; }
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('aI',new THREE.BufferAttribute(aI,1)); g.setAttribute('aFz',new THREE.BufferAttribute(aFz,1)); g.setAttribute('aDx',new THREE.BufferAttribute(aDx,1));
  const idx=new Uint32Array((NC-1)*(NR-1)*6); let q=0; for(let r=0;r<NR-1;r++)for(let c=0;c<NC-1;c++){ const a=r*NC+c,b=a+1,d=a+NC,e=d+1; idx[q++]=a;idx[q++]=d;idx[q++]=e;idx[q++]=a;idx[q++]=e;idx[q++]=b; }
  g.setIndex(new THREE.BufferAttribute(idx,1));
  const m=new THREE.Mesh(g,waterMat); m.receiveShadow=true; m.frustumCulled=false; m.renderOrder=3; world.add(m); return m; })();

/* Seitenflächen des Wassers. Die dem Betrachter zugewandte Fläche wirkt wie Glas (mit Lichtstrahlen), die abgewandte schließt das Wasser nach hinten ab. */
function wallMesh(n){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((n+1)*6),3)); g.setAttribute('aT',new THREE.Float32BufferAttribute(new Float32Array((n+1)*4),2));
  const idx=[]; for(let i=0;i<n;i++){const a=i*2,b=a+1,c=a+2,d=a+3; idx.push(a,c,d,a,d,b);} g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{uIn:{value:0},uTime:U.uTime,uN:U.uN},
    vertexShader:'attribute vec2 aT; varying vec2 vT; varying vec3 vP; void main(){ vT=aT; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); }',
    fragmentShader:`varying vec2 vT; varying vec3 vP; uniform float uIn,uTime; uniform sampler2D uN; ${SSTGLSL}${FOGGLSL}
    void main(){ if(vT.y<0.5) discard; float tb=clamp(vT.x*1.1,0.0,1.0); vec3 mud=mix(vec3(0.075,0.055,0.03),vec3(0.21,0.165,0.10),texture2D(uN,vP.xy*vec2(0.22,0.9)-vec2(uTime*0.02,0.0)).b); vec4 o;
      if(uIn>0.5){ o=vec4(seaFog(seaIn(vP.y),vP,vP.y+1e-3,0.0),1.0); o.rgb=mix(o.rgb,mud,tb); }
      else { float sx=vP.x+vP.z+vP.y*0.55; float sh=texture2D(uN,vec2(sx*0.085+uTime*0.0035,0.31)).r*0.6+texture2D(uN,vec2(sx*0.27-uTime*0.005,0.72)).r*0.4; sh=smoothstep(0.50,0.80,sh)*exp(vP.y*0.62); float a=sh*0.20+0.05*exp(vP.y*3.0); vec3 c=vec3(0.45,0.80,0.90); o=vec4(mix(c,mud,tb),mix(a,0.90,tb)); }
      gl_FragColor=o;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})); m.frustumCulled=false; world.add(m); return m; }
const NXS=NXW+1;
const fStrip=wallMesh(NXS), bStrip=wallMesh(NXS), lStrip=wallMesh(NZW+1);
const rim=(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((NXS+1)*6),3)); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array((NXS+1)*8),4)); const idx=[]; for(let i=0;i<NXS;i++){const a=i*2; idx.push(a,a+2,a+3,a,a+3,a+1);} g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false})); m.frustumCulled=false; m.renderOrder=4; world.add(m); return m; })();
/* je Bild: welche Seitenfläche liegt vorn, welche hinten? */
function updateWalls(){ const c=camera.position; const set=(m,inside)=>{ m.material.uniforms.uIn.value=inside?1:0; m.renderOrder=inside?1:2.5; m.material.depthWrite=inside; }; set(fStrip,c.z<ZD); set(bStrip,c.z>-ZD); set(lStrip,c.x>XL); }
const cRim=new THREE.Color('#DDF3FF'), cRimM=new THREE.Color('#C9B48A');
const FRONT_H=new Float32Array(NXS+1), FRONT_G=new Float32Array(NXS+1), FRONT_X=new Float32Array(NXS+1);
for(let c=0;c<=NXS;c++){ const i=clamp(c-1,0,NXW-1); FRONT_X[c]=c===0?XL:(c===NXS?XR:S0.xs[i]); }
function updateStrips(){
  const A=bufA[cur], B=bufA[1-cur], m=WU.uMix.value;
  const val=(n,o)=>B[4*n+o]+(A[4*n+o]-B[4*n+o])*m;
  const put=(strip,count,get,store)=>{ const P=strip.geometry.attributes.position.array, C=strip.geometry.attributes.aT.array;
    for(let q=0;q<=count;q++){ const [x,z,n]=get(q); const e=val(n,0), h=val(n,1), tb=clamp(val(n,2),0,1), g=e-h, wet=h>0.004, top=wet?e:g;
      P[q*6]=x;P[q*6+1]=g-0.004;P[q*6+2]=z;P[q*6+3]=x;P[q*6+4]=top;P[q*6+5]=z; C[q*4]=C[q*4+2]=tb; C[q*4+1]=C[q*4+3]=wet?1:0; if(store) store(q,top,g,tb); }
    strip.geometry.attributes.position.needsUpdate=true; strip.geometry.attributes.aT.needsUpdate=true; };
  const RC=rim.geometry.attributes.color.array, RP=rim.geometry.attributes.position.array;
  put(fStrip,NXS,c=>[FRONT_X[c],ZD+0.003,(NZW-1)*NXW+clamp(c-1,0,NXW-1)],(c,h,g,tb)=>{ FRONT_H[c]=h;FRONT_G[c]=g; const x=FRONT_X[c], al=h-g>0.008?0.9:0;
    RP[c*6]=x;RP[c*6+1]=h-0.022;RP[c*6+2]=ZD+0.006;RP[c*6+3]=x;RP[c*6+4]=h+0.006;RP[c*6+5]=ZD+0.006;
    for(let j=0;j<2;j++){ const o=c*8+j*4; RC[o]=lerp(cRim.r,cRimM.r,tb); RC[o+1]=lerp(cRim.g,cRimM.g,tb); RC[o+2]=lerp(cRim.b,cRimM.b,tb); RC[o+3]=al*(j?1:0.35); } });
  put(bStrip,NXS,c=>[FRONT_X[c],-ZD-0.003,clamp(c-1,0,NXW-1)]);
  put(lStrip,NZW+1,r=>[XL-0.003,r===0?-ZD:(r===NZW+1?ZD:S0.zs[r-1]),clamp(r-1,0,NZW-1)*NXW]);
  rim.geometry.attributes.position.needsUpdate=true; rim.geometry.attributes.color.needsUpdate=true;
}
/* Wasserspiegel und Boden an der Schnittfläche */
function frontLevelAt(x){ const f=clamp(S0.fxOf(x)+1,0,NXS-0.001), i=Math.floor(f), u=f-i; return {h:lerp(FRONT_H[i],FRONT_H[i+1],u),g:lerp(FRONT_G[i],FRONT_G[i+1],u)}; }

/* ---------- Gischt an der steilen Wellenfront: Lage und Stärke der Front kommen je Gitterreihe aus der Simulation ---------- */
const frontBuf=new Float32Array(NZW*4), frontTex=new THREE.DataTexture(frontBuf,NZW,1,THREE.RGBAFormat,THREE.FloatType); frontTex.minFilter=frontTex.magFilter=THREE.NearestFilter;
const IF0=Math.round(S0.fxOf(2.5)), IF1=Math.round(S0.fxOf(10.5));
const SPRN=LOWQ?500:2200;
const spray=(()=>{ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); const r=new Float32Array(SPRN*4); for(let i=0;i<r.length;i++) r[i]=hash2(i*0.731,i*0.317+1.7); g.setAttribute('aR',new THREE.InstancedBufferAttribute(r,4)); g.instanceCount=SPRN;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uF:{value:frontTex},uTime:U.uTime,uN:U.uN},vertexShader:`attribute vec4 aR; uniform sampler2D uF; uniform float uTime; varying vec2 vU; varying float vAl; varying float vMud;
    void main(){ float z=mix(${fl(-ZD+0.05)},${fl(ZD-0.05)},aR.x); float fk=(z+${fl(ZD)})/${fl(S0.dz)}-0.5; int k=clamp(int(floor(fk+aR.w)),0,${NZW-1}); vec4 f=texelFetch(uF,ivec2(k,0),0);
      float life=fract(uTime*(0.55+0.5*aR.y)+aR.z*7.0); float v0=0.16+0.34*aR.y; vec3 p=vec3(f.x+(aR.w-0.70)*0.26+f.w*0.18*life,f.y+0.004+(v0*0.62*life-0.32*life*life)*(0.4+0.8*f.z),z+(aR.z-0.5)*0.15);
      float sz=(0.016+0.034*aR.z*aR.z)*(0.6+1.0*life)*(0.5+0.5*f.z); vU=position.xy; vAl=f.z*(1.0-life)*smoothstep(0.0,0.12,life); vMud=smoothstep(${fl(XC-0.3)},${fl(XC+0.6)},p.x); vec4 mv=viewMatrix*vec4(p,1.0); mv.xy+=position.xy*sz; gl_Position=f.z<0.02?vec4(2.0,2.0,2.0,1.0):projectionMatrix*mv; }`,
    fragmentShader:`varying vec2 vU; varying float vAl; varying float vMud; uniform sampler2D uN; void main(){ float r=length(vU); float n=texture2D(uN,vU*0.10+vAl).b; float a=smoothstep(1.0,0.15,r+ (n-0.5)*1.1)*vAl*0.80; if(a<0.004) discard; gl_FragColor=vec4(mix(vec3(0.95,0.98,1.0),vec3(0.62,0.54,0.42),vMud*0.7),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})); m.frustumCulled=false; m.renderOrder=3.5; m.visible=false; world.add(m); return m; })();
function updateSpray(live){ if(!live){ spray.visible=false; return; } const A=bufA[cur]; let any=0;
  for(let k=0;k<NZW;k++){ let best=0,bi=-1; for(let i=IF0;i<IF1;i++){ const o=4*(k*NXW+i), h=A[o+1]; if(h<0.02) continue; const o2=o+8, st=(A[o]-Math.max(A[o2],A[o2]-A[o2+1]))/(S0.xs[i+2]-S0.xs[i])*Math.min(1,h*9); if(st>best){best=st;bi=i;} }
    const q=k*4, s=bi<0?0:sstep(0.22,0.75,best); if(bi>=0){ const n=k*NXW+bi; frontBuf[q]=S0.xs[bi]; frontBuf[q+1]=A[4*n]; frontBuf[q+3]=bufV[2*n]; } frontBuf[q+2]=s; if(s>0.02) any=1; }
  frontTex.needsUpdate=true; spray.visible=!!any; }

/* ---------- Spur des Wellenbergs (Phase 4): verbindet die Lagen des Wellenbergs ---------- */
const ENVN=Math.ceil(TAU5/DS)+14;
const envGeo=new THREE.BufferGeometry(); envGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((ENVN+1)*6),3));
{ const idx=[]; for(let i=0;i<ENVN;i++){const a=i*2; idx.push(a,a+2,a+3,a,a+3,a+1);} envGeo.setIndex(idx); }
const envMesh=new THREE.Mesh(envGeo,new THREE.MeshBasicMaterial({color:0xFFC83D,side:THREE.DoubleSide,depthTest:false,transparent:true})); envMesh.renderOrder=9; envMesh.frustumCulled=false; envMesh.visible=false; world.add(envMesh);
const ENV0=Math.round(1.4/DS);
function updateEnvelope(tau){ const P=envGeo.attributes.position.array; const sNow=Math.min(tau/DS,ENV0+ENVN-0.001); let lx=0, ly=0;
  for(let q=0;q<=ENVN;q++){ const s=Math.min(ENV0+q,sNow), i=Math.floor(s), u=s-i; const x=lerp(rec.crR[i],rec.crR[i+1],u), y=lerp(rec.crRe[i],rec.crRe[i+1],u);
    if(x<XC-0.12||q===0){ lx=x; ly=y; }
    P[q*6]=lx;P[q*6+1]=ly-0.035;P[q*6+2]=ZD+0.09;P[q*6+3]=lx;P[q*6+4]=ly+0.035;P[q*6+5]=ZD+0.09; }
  envGeo.attributes.position.needsUpdate=true; }
