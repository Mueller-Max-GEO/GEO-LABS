/* ============================================================================================
   d_scene.js – three.js-Szene: Licht, Himmel, Gesteinskörper, Plattengrenze, Pfeile
   ============================================================================================ */
const QS=new URLSearchParams(location.search);
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOWQ=QS.has('low');
const fl=v=>{const s=String(+(+v).toFixed(5)); return /[.e]/.test(s)?s:s+'.0';};
const lin=hex=>{const c=new THREE.Color(hex); return `vec3(${fl(c.r)},${fl(c.g)},${fl(c.b)})`;};
const $=id=>document.getElementById(id);
const state={t:0,playing:false,speed:1,stopEach:true,labels:true,lvl:'imp',arrows:true,ghost:true,autoCam:true,mode:'explore',view:'oblique',stopAt:null,dirty:true,film:false};
let scen=SCEN.big, rec=null;

const vp=$('viewport');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
const DPR_MAX=LOWQ?1:Math.min(2,devicePixelRatio||1);
let dpr=Math.min(DPR_MAX,1.5);          // beginnt maßvoll und steigt von selbst, wenn das Gerät schnell genug ist
renderer.setPixelRatio(dpr);
renderer.toneMapping=THREE.NeutralToneMapping; renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=!LOWQ; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false; let shadowDirty=true, lastShadow=0;
vp.insertBefore(renderer.domElement,vp.firstChild);
const scene=new THREE.Scene();
const U={uK:{value:0},uTau:{value:0},uTime:{value:0},uR:{value:1},uSlide:{value:0},uQ:{value:new THREE.Vector4(-5,-4.4,-1,0)},uShake:{value:0}};
const SUN=new THREE.Vector3(0.42,0.60,0.46).normalize();

/* ---------- Texturen werden beim Start einmal auf der Grafikkarte berechnet (kachelbar, mit Verkleinerungsstufen) ---------- */
const GEN=`
uvec2 pcg(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v; }
vec2 h22(vec2 c,float per,float sd){ c=mod(c,per); return vec2(pcg(uvec2(ivec2(c)+ivec2(int(sd)*131+7,int(sd)*57+3)))&0xffffu)/65535.0; }
float gn(vec2 p,float per,float sd){ vec2 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.0-15.0)+10.0);
  #define GR(o) dot(normalize(h22(i+o,per,sd)-0.4999),f-o)
  return mix(mix(GR(vec2(0,0)),GR(vec2(1,0)),u.x),mix(GR(vec2(0,1)),GR(vec2(1,1)),u.x),u.y)*1.4; }
float fb(vec2 uv,float per,int n,float sd){ float s=0.0,a=0.5; for(int i=0;i<n;i++){ s+=a*gn(uv*per,per,sd+float(i)); per*=2.0; a*=0.52; } return s; }
float rg(vec2 uv,float per,int n,float sd){ float s=0.0,a=0.5; for(int i=0;i<n;i++){ s+=a*(1.0-abs(gn(uv*per,per,sd+float(i)))*1.7); per*=2.0; a*=0.5; } return s; }
vec3 wo(vec2 uv,float per,float sd){ vec2 p=uv*per, i=floor(p), f=fract(p); float a=9.0,b=9.0,id=0.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), r=h22(i+o,per,sd); vec2 d=o+0.1+0.8*r-f; float q=dot(d,d); if(q<a){ b=a; a=q; id=r.x*0.61+r.y*0.39; } else if(q<b) b=q; }
  return vec3(sqrt(a),sqrt(b),fract(id*7.31)); }`;
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)), fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
function bake(w,h,main,o={}){
  const rt=new THREE.WebGLRenderTarget(w,h,{type:o.half?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:o.clampT?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping,anisotropy:o.aniso||4});
  const m=new THREE.ShaderMaterial({uniforms:o.uniforms||{},vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',fragmentShader:`precision highp float; precision highp int; varying vec2 vUv; ${GEN}\n${main}`,depthTest:false,depthWrite:false});
  fsq.material=m; const tm=renderer.toneMapping; renderer.toneMapping=THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(fsq,fsCam); renderer.setRenderTarget(null); renderer.toneMapping=tm; m.dispose(); return rt.texture; }
const TS=LOWQ?512:1024;
/* uN: R Wolkenrauschen · G Grate · B zweites Wolkenrauschen · A Risse;  uG: R Körner (Zufallswert) · G Körner (Form) · B große Zellen (Zufallswert) · A Zellränder */
U.uN={value:bake(TS,TS,`void main(){ vec2 u=vUv; float r=fb(u,4.0,8,1.0), g=rg(u,6.0,6,11.0), b=fb(u,16.0,5,21.0); vec2 w=u+0.075*vec2(fb(u,5.0,6,31.0),fb(u,5.0,6,37.0));
  vec3 c=wo(w,7.0,41.0), c2=wo(w,17.0,43.0); float mk=smoothstep(-0.05,0.35,fb(u,6.0,4,91.0)); float cr=max((1.0-smoothstep(0.0,0.035,c.y-c.x))*mk,(1.0-smoothstep(0.0,0.05,c2.y-c2.x))*0.6*step(0.55,c2.z)*smoothstep(0.0,0.4,fb(u,8.0,3,97.0))); gl_FragColor=vec4(0.5+0.85*r,g,0.5+0.85*b,cr); }`)};
U.uG={value:bake(TS,TS,`void main(){ vec2 w=vUv+0.0025*vec2(fb(vUv,64.0,2,3.0),fb(vUv,64.0,2,5.0)); vec3 a=wo(w,96.0,51.0), b=wo(vUv+0.006*vec2(fb(vUv,24.0,2,7.0),fb(vUv,24.0,2,9.0)),26.0,61.0); gl_FragColor=vec4(a.z,clamp(a.y-a.x,0.0,1.0),b.z,clamp((b.y-b.x)*1.2,0.0,1.0)); }`)};
/* uW: Wasseroberfläche. RG Neigung der kleinen Wellen (Summe vieler Wellenzüge) · B Höhe · A Schaummuster (Netz aus Blasen) */
U.uW={value:bake(LOWQ?256:512,LOWQ?256:512,`void main(){ vec2 s=vec2(0.0); float h=0.0; for(int i=0;i<56;i++){ vec2 r=h22(vec2(float(i),3.0),997.0,2.0), r2=h22(vec2(float(i),9.0),997.0,4.0); float k=2.0+float(i)*0.42+r2.x*2.0, an=(r.x-0.5)*3.6;
    vec2 d=floor(vec2(cos(an),sin(an))*k+0.5); float l=length(d); if(l<0.5) continue; float a=0.9/(l*sqrt(l)); float ph=6.2831853*(dot(d,vUv)+r.y); s+=a*d*cos(ph); h+=a*sin(ph); }
  vec2 q=vUv+0.018*vec2(fb(vUv,7.0,4,3.0),fb(vUv,7.0,4,8.0)); vec3 a=wo(q,11.0,71.0), b=wo(q,27.0,73.0), c=wo(q,61.0,79.0);
  float net=0.5*(1.0-smoothstep(0.0,0.34,a.y-a.x))+0.32*(1.0-smoothstep(0.0,0.4,b.y-b.x))+0.22*(1.0-smoothstep(0.0,0.5,c.y-c.x)); gl_FragColor=vec4(0.5+s*0.09,0.5+0.35*h,clamp(net+0.22*fb(vUv,8.0,5,83.0),0.0,1.0)); }`)};
const SSTGLSL=`
float sst(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.0,1.0); return t*t*(3.0-2.0*t); }
`;

/* ---------- Himmel: Kulisse, Spiegelung im Wasser und Umgebungslicht aus derselben Formel ---------- */
const SKYGLSL=`
vec3 skyCol(vec3 d){ float h=d.y; vec3 S=vec3(${fl(SUN.x)},${fl(SUN.y)},${fl(SUN.z)}); float mu=max(dot(d,S),0.0);
  vec3 c=mix(vec3(0.58,0.74,0.88),vec3(0.13,0.36,0.70),pow(clamp(h*1.7,0.0,1.0),0.50)); c=mix(c,vec3(0.04,0.15,0.40),smoothstep(0.3,1.0,h));
  c+=vec3(0.55,0.42,0.26)*pow(mu,10.0)*0.5+vec3(0.9,0.8,0.62)*pow(mu,120.0);
  if(h>0.0){ vec2 q=d.xz/(h+0.16); float n=texture2D(uN,q*0.055+0.13).r*0.62+texture2D(uN,q*0.21).b*0.38; float cv=smoothstep(0.50,0.72,n)*smoothstep(0.015,0.16,h);
    float sh=smoothstep(0.46,0.82,texture2D(uN,q*0.055+0.13+S.xz*0.012).r); c=mix(c,mix(vec3(1.02,1.0,0.97),vec3(0.55,0.62,0.70),sh*0.8)*(0.86+0.35*pow(mu,4.0)),cv*0.82); }
  return c; }`;
U.uSky={value:bake(1024,512,`uniform sampler2D uN; ${SKYGLSL}\nvoid main(){ float ph=(vUv.x-0.5)*6.2831853, th=(vUv.y-0.5)*3.14159265; vec3 d=vec3(cos(ph)*cos(th),abs(sin(th)),sin(ph)*cos(th)); vec3 c=skyCol(d); if(vUv.y<0.5) c*=vec3(0.30,0.33,0.36); gl_FragColor=vec4(c,1.0); }`,{uniforms:{uN:U.uN},half:true,clampT:true,aniso:1})};
{ U.uSky.value.mapping=THREE.EquirectangularReflectionMapping; const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromEquirectangular(U.uSky.value).texture; scene.environmentIntensity=0.35; pm.dispose(); U.uSky.value.mapping=THREE.UVMapping; }
{ const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uN:U.uN},vertexShader:'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 vD; uniform sampler2D uN; ${SKYGLSL}
    void main(){ vec3 d=normalize(vD); vec3 c=skyCol(vec3(d.x,max(d.y,0.0),d.z));
      /* unter dem Horizont: Dunst, der in die dunkle Bühne übergeht */
      vec3 lo=mix(vec3(0.052,0.100,0.155),vec3(0.006,0.011,0.019),smoothstep(0.02,0.40,-d.y));
      c=mix(c*0.78,lo,smoothstep(0.022,-0.13,d.y)); gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(50,48,32),m); dome.frustumCulled=false; dome.renderOrder=5; /* zuletzt: nur dort, wo nichts davor steht */ scene.add(dome); }

const camera=new THREE.PerspectiveCamera(34,1,0.1,400);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true; controls.dampingFactor=0.07; controls.minDistance=2.2; controls.maxDistance=90; controls.maxPolarAngle=Math.PI*0.56;
scene.add(new THREE.HemisphereLight(0xd3e4fb,0x9a8a76,1.75));
const sun=new THREE.DirectionalLight(0xfff0d8,3.0); sun.target.position.set(9.2,0,0); sun.position.copy(SUN).multiplyScalar(26).add(sun.target.position); scene.add(sun,sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(LOWQ?1024:2048,LOWQ?1024:2048); Object.assign(sun.shadow.camera,{left:-7.2,right:7.2,top:5.4,bottom:-5.4,near:5,far:46}); sun.shadow.bias=-0.0003; sun.shadow.normalBias=0.012; sun.shadow.radius=2.2;
const fill=new THREE.DirectionalLight(0xc9dcff,0.55); fill.position.set(-10,5,18); scene.add(fill);
const world=new THREE.Group(); scene.add(world);

/* ---------- Gitter der Simulation und ihre Texturen (Wasserspiegel, Tiefe, Trübung, Schaum) ---------- */
const SIMQ=LOWQ?{nx:272,nz:48}:{nx:384,nz:72};
const S0=createSim({nx:SIMQ.nx,nz:SIMQ.nz,R:0});          // Gitter und Ruhezustand (auch für Phase 1 und das tiefe Beben)
const NXW=S0.nx, NZW=S0.nz;
const bufA=[new Float32Array(NXW*NZW*4),new Float32Array(NXW*NZW*4)], bufV=new Float32Array(NXW*NZW*2);
const texA=bufA.map(b=>{ const t=new THREE.DataTexture(b,NXW,NZW,THREE.RGBAFormat,THREE.FloatType); t.minFilter=t.magFilter=THREE.NearestFilter; t.needsUpdate=true; return t; });
const texV=new THREE.DataTexture(bufV,NXW,NZW,THREE.RGFormat,THREE.FloatType); texV.minFilter=texV.magFilter=THREE.NearestFilter; texV.needsUpdate=true;
const WU={uA0:{value:texA[0]},uA1:{value:texA[1]},uV:{value:texV},uMix:{value:1}};
/* Wassertiefe an einem Gitterpunkt des Geländes (für Nässe, Lichtnetz und Farbe unter Wasser) */
const SIMGLSL=`
uniform sampler2D uA0; uniform sampler2D uA1; uniform float uMix;
vec4 simAt(float fi,float fk){ fi=clamp(fi,0.0,${fl(NXW-1)}); fk=clamp(fk,0.0,${fl(NZW-1)}); int i=int(floor(fi)), k=int(floor(fk)); int i1=min(i+1,${NXW-1}), k1=min(k+1,${NZW-1}); float u=fi-float(i), v=fk-float(k);
  return mix(mix(texelFetch(uA1,ivec2(i,k),0),texelFetch(uA1,ivec2(i1,k),0),u),mix(texelFetch(uA1,ivec2(i,k1),0),texelFetch(uA1,ivec2(i1,k1),0),u),v); }`;
/* Licht im Wasser: Farbe eines Punktes P unter Wasser nach Absorption und Streuung auf dem Weg zum Auge.
   Durch die Schnittfläche gesehen ist das Wasser klar (damit man den Meeresboden erkennt), von oben gesehen wie echtes Meerwasser. */
const FOGGLSL=`
vec3 seaIn(float y){ return mix(vec3(0.050,0.300,0.440),vec3(0.0035,0.028,0.085),1.0-exp(min(y,0.0)*0.62)); }
vec3 seaFog(vec3 col,vec3 P,float eta,float turb){
  vec3 ro=cameraPosition, rd=P-ro; float L=length(rd); rd/=L; float t=0.0, top=0.0;
  if(ro.z>${fl(ZD)}) t=max(t,(${fl(ZD)}-ro.z)/min(rd.z,-1e-4)); if(ro.z<${fl(-ZD)}) t=max(t,(${fl(-ZD)}-ro.z)/max(rd.z,1e-4)); if(ro.x<${fl(XL)}) t=max(t,(${fl(XL)}-ro.x)/max(rd.x,1e-4));
  if(ro.y>eta){ float ts=(eta-ro.y)/min(rd.y,-1e-4); if(ts>t){ t=ts; top=1.0; } }
  float d=max(L-t,0.0); vec3 E=ro+rd*t; vec3 ext=mix(vec3(0.46,0.185,0.130),vec3(1.9,0.62,0.42),top); ext=mix(ext,vec3(7.0,8.0,10.0),turb);
  vec3 Tr=exp(-ext*d); vec3 ins=mix(seaIn(0.5*(max(P.y,E.y-2.2)+E.y))*(1.0-0.62*top*smoothstep(0.25,2.6,eta-P.y)),vec3(0.20,0.165,0.11),turb);
  return col*Tr+ins*(1.0-Tr); }`;

/* ---------- Gestein ---------- */
const MAP={x0:6.2,x1:XR};  U.uMap={value:null};                       // Bereich der gemalten Bodenkarte (entsteht in f_land.js)
const DTIP=(-SL0+Math.sqrt(SL0*SL0+4*SLQ*(YTR-YOP)))/(2*SLQ);   // dort endet die Unterseite der kontinentalen Platte auf der abtauchenden Platte
const DEFGLSL=`
float DpF(float x){ float a=(x-(${fl(XU)}))/${fl(DPW)}; float b=(x-(${fl(XSUB)}))/${fl(DPV)}; return (${fl(DPA)}*exp(-a*a)-${fl(DPB)}*exp(-b*b))*sst(-7.0,-6.3,x); }
float HpF(float x){ float a=(x+5.2)/2.6; return 0.25*exp(-a*a)*sst(-7.0,-6.6,x); }
float TzF(float z){ return 0.5+0.5*sst(${fl(-ZR-2.5)},${fl(-ZR)},z); }
/* Mitziehen der kontinentalen Platte im blockierten Abschnitt: Verschiebung entlang der gekrümmten Plattengrenze (landwärts und nach unten).
   Sie ist am Graben null (die Spitze des Keils bleibt am Graben), im blockierten Abschnitt voll und klingt landwärts allmählich ab
   (die Stauchung verteilt sich wie in der Natur über eine lange Strecke). */
float slabY(float d){ return ${fl(YTR)}-${fl(SL0)}*d-${fl(SLQ)}*d*d; }
vec2 dragF(float x,float k){ float d=x-(${fl(XT)}); float w=sst(0.0,${fl(LOCK0+0.5)},d)*(1.0-clamp((d-${fl(LOCK1)})/4.6,0.0,1.0));
  float dl=k*${fl(LOCKDRAG)}*w; float dd=max(d,0.0); return vec2(dl,max(slabY(dd+dl),${fl(YOP)})-max(slabY(dd),${fl(YOP)})); }
`;
const COL={SEAF1:'#6F6A5C',SEAF2:'#A79C84',SED1:'#DCD0B2',SED2:'#A5946F',BAS1:'#20282E',BAS2:'#59666E',DIK1:'#38434A',DIK2:'#66727A',GAB1:'#4C575D',GAB2:'#95A0A6',
  PER1:'#4C5F50',PER2:'#7F9076',PER3:'#26312A',PER4:'#A9B48C',AST1:'#C98A66',AST2:'#A84F30',AST3:'#DE9A63',
  SAND:'#CDBB92',MUD:'#7D7462',WET:'#3E3426',WET2:'#6B5B43',
  SD1:'#E2D2A8',SD2:'#C3A673',SD3:'#8F7650',SD4:'#8D8F88',SD5:'#A9704E',SD6:'#5E5444',GR1:'#C6B49E',GR2:'#A08C78',GR3:'#2F2A28',GR4:'#C48E77',GR5:'#EDE6DA',LC1:'#94806F',LC2:'#66564A',LC3:'#C0AD98',AMB:'#FF9A1F'};
const COLDEF=Object.entries(COL).map(([k,v])=>`#define C_${k} ${lin(v)}`).join('\n');
const ROCKFN=`
uniform sampler2D uN; uniform sampler2D uG;
#define tN(q) texture2D(uN,q)
#define tG(q) texture2D(uG,q)
float gB=0.0, gRo=0.92;                          /* Relief (für die Beleuchtung) und Rauheit */
float aaL(float d,float W,float w){ return clamp((W*0.5+w*0.6-d)/(w*1.2),0.0,1.0)*min(1.0,(W+w*0.5)/(w*1.2)); }     /* geglättete Linie: Abstand, Breite, Bildpunktgröße */
float hs(float x){ return fract(sin(x*127.1+3.7)*43758.5453); }
/* Sedimentschichten: Bänke verschiedener Dicke und Farbe mit scharfen Schichtfugen */
vec3 strata(float s,float u,vec2 q,float dens){
  float wob=(tN(vec2(u*0.05,s*0.08)).r-0.5)*0.16+(tN(vec2(u*0.31,s*0.22)).b-0.5)*0.022; float k=(s+wob)*dens, w=fwidth(k), id=floor(k), f=fract(k);
  if(hs(id)>0.5){ float m=floor(f*3.0); f=fract(f*3.0); id+=0.13+m*0.29; w*=3.0; }
  float r=hs(id*1.7+0.3), r2=hs(id*3.1+5.0);
  vec3 c=r<0.28?C_SD1:r<0.52?C_SD2:r<0.68?C_SD3:r<0.80?C_SD4:r<0.92?mix(C_SD2,C_SD1,0.5):C_SD5; c*=0.86+0.24*r2;
  vec3 av=mix(C_SD2,C_SD1,0.35); c=mix(c,av,smoothstep(0.7,2.2,w));
  float gr=tG(q*1.5).r, la=tN(vec2(u*0.22,s*5.2)).b; c*=0.82+0.20*gr+0.30*la; c*=1.0-0.55*aaL(min(f,1.0-f),0.07,w);
  float vis=clamp(1.2-w*1.6,0.0,1.0); c*=1.0+vis*(0.26*smoothstep(0.30+w,0.04,f)-0.24*smoothstep(0.62,0.97,f));   /* Oberkante im Licht, Unterkante im Schatten: harte Bänke treten hervor */
  gB=la*0.5; return c; }
vec3 rockCol(vec3 P,vec3 nw){
  vec3 an=abs(nw); vec2 q=(an.z>=an.y&&an.z>=an.x)?P.xy:((an.y>=an.x)?P.xz:P.zy); float up=nw.y; vec3 c;
  float mac=tN(q*0.045+0.21).r, wa=tN(q*0.09).r-0.5;
#if KIND==0
  if(up>0.55){ float n=tN(q*0.10).r, hill=smoothstep(-0.35,0.35,sin(P.x*3.9+1.6*sin(P.x*1.3)+0.5*sin(P.z*0.7)+(n-0.5)*3.0)); c=mix(C_SEAF1,C_SEAF2,n)*(0.80+0.34*hill); c*=0.80+0.40*tN(q*0.42).b; c*=0.90+0.16*tG(q*0.8).r; gB=tN(q*0.42).b+hill*0.35+tN(q*1.4).b*0.3; }
  else { float d=vDB;
    if(d<0.05){ c=strata(d*1.6,P.x,q,30.0)*0.95; }
    else if(d<0.165){ vec4 g=tG(P.xy*vec2(0.75,1.15)); float e=smoothstep(0.03,0.34,g.a); c=mix(C_BAS1,C_BAS2,0.18+0.6*g.b)*(0.40+0.75*e); c=mix(c,C_BAS2*1.35,e*e*0.22); c*=0.85+0.3*tG(q*2.1).r; c*=0.88+0.30*smoothstep(0.1,0.7,g.a); gB=0.0; }
    else if(d<0.25){ float dk=tG(vec2(P.x*1.35,P.y*0.05+0.3)).b, e=smoothstep(0.0,0.16,tG(vec2(P.x*1.35,P.y*0.05+0.3)).a); c=mix(C_DIK1,C_DIK2,dk)*(0.62+0.42*e)*(0.84+0.3*tG(q*2.0).r); gB=0.0; }
    else { float g=tG(q*1.25).r; c=mix(C_GAB1,C_GAB2,smoothstep(0.25,0.85,g)); c=mix(c,C_BAS1,step(g,0.2)*0.75); gB=0.0; }
    c*=0.80+0.34*smoothstep(-0.3,0.3,sin(P.x*3.9+1.6*sin(P.x*1.3)));                                         /* Schollen: machen die Wanderung der Platte sichtbar */
    float fw=fwidth(P.x)*1.15, fr=abs(fract(P.x*1.15+0.10*sin(d*9.0)+0.05*(tN(q*0.9).b-0.5))-0.5); float ln=1.0-smoothstep(0.004,0.016+fw,fr); c*=1.0-0.72*ln*step(0.05,d); }
#elif KIND==1
  { float n=tN(q*0.13).r, g=tG(q*0.95).r; c=mix(C_PER1,C_PER2,smoothstep(0.25,0.78,n)); c=mix(c,C_PER4,smoothstep(0.80,0.98,g)*0.55); c=mix(c,C_PER3,step(g,0.17)*0.62); c*=0.86+0.24*tG(q*0.33).b;
    float fo=tN(vec2(P.x*0.10+P.y*0.16,P.y*0.95-P.x*0.05+wa*0.6)).g; c=mix(c,C_PER3,smoothstep(0.62,0.86,fo)*0.45);                                                                                 /* Bänderung */
    c*=0.83+0.30*smoothstep(-0.25,0.25,sin(P.x*2.6+1.1*P.y+1.2*sin(P.x*0.9)));
    float vx=abs(fract(P.x*0.8+0.34*(tN(P.xy*0.12).r-0.5)+0.12*P.y)-0.5), fw=fwidth(P.x)*0.8; float vn=1.0-smoothstep(0.004,0.013+fw,vx); c=mix(c,vec3(0.62,0.70,0.52),vn*0.62);                       /* helle Adern (Serpentin) */
    float cr=tN(q*0.21).a; c*=1.0-0.30*cr; gB=fo*0.8+tN(q*0.33).b*0.8; }
#elif KIND==2
  { float hot=sst(-3.6,-10.0,P.y); float f1=tN(vec2(P.x*0.032+P.y*0.03,P.y*0.17-P.x*0.012+wa*0.10)).r, f2=tN(vec2(P.x*0.09-P.y*0.05,P.y*0.44+wa*0.22)).g; c=mix(C_AST1,C_AST2,hot); c=mix(c,C_AST3,smoothstep(0.42,0.75,f1)*(0.55-0.2*hot));
    c*=0.80+0.36*f2; float g=tG(q*0.8).r; c*=0.88+0.20*g; c=mix(c,C_PER1*0.9,step(g,0.10)*0.35); gB=f2*0.6; }
#else
  float d=vDB;
#if KIND==4
  {
    float dep=-P.y; float n=tN(q*0.16).r; c=mix(C_SAND,C_MUD,sst(0.10,1.7,dep+0.5*(n-0.5))); c*=0.80+0.42*tN(q*0.55).b; c*=0.90+0.18*tG(q*1.1).r;
    float rk=smoothstep(0.62,0.74,tN(q*0.27+0.4).g+0.10*(tN(q*0.05).r-0.5))*sst(0.5,1.3,dep); c=mix(c,C_SD6*1.3,rk*0.45);                                   /* Felsen am Kontinentalhang */
    float rp=sin((P.x+0.22*(tN(q*0.21).r-0.5))*70.0+P.z*3.0)*(1.0-sst(0.25,1.3,dep)); c*=1.0+0.05*rp; gB=tN(q*0.55).b+rk*0.6+rp*0.10+n*1.2;
  }
#else
  {
    float dd=P.x-(${fl(XT)}), lim1=0.30+0.24*tN(vec2(P.x*0.05,0.31)).r+0.22*gauss1((P.x-1.5)/3.0), lim2=2.35+1.5*(tN(vec2(P.x*0.035,0.67)).r-0.5);
    float back=2.05-0.62*(P.y+3.0)+0.35*(tN(q*0.2).r-0.5);
    if(dd<back){ /* Anwachskeil am Plattenrand: vom Meeresboden abgeschabte, in Schuppen übereinandergeschobene Schichten */
      float t=P.x*0.42+(P.y+3.9)*0.90+0.06*sin(P.x*5.0); float sl=t*2.1+0.12*(tN(q*0.3).b-0.5), id=floor(sl), f=fract(sl), w=fwidth(sl);
      c=strata(t*0.92-P.x*0.09+hs(id)*3.0+0.05*sin(P.x*3.0+id*2.0),P.x,q,15.0); c*=1.0-0.66*aaL(min(f,1.0-f),0.05,w); }
    else if(d<lim1){ c=strata(d,P.x,q,13.0); }
    else if(d<lim2){ /* obere Kruste: Granit und Gneis */
      float g=tG(q*1.05).r, sh=tG(q*1.05).g, big=tG(q*0.31+0.2).b; c=mix(C_GR1,C_GR2,smoothstep(0.25,0.8,mac+wa*0.4)); c=mix(c,C_GR5,smoothstep(0.74,0.95,g)*0.62); c=mix(c,C_GR4,smoothstep(0.45,0.7,g)*(1.0-smoothstep(0.7,0.76,g))*0.50); c=mix(c,C_GR3,step(g,0.17)*0.72); c*=0.88+0.22*big; c*=0.84+0.30*smoothstep(0.0,0.25,sh);
      float fo=tN(vec2(P.x*0.055+wa*0.20,P.y*0.50+P.x*0.05+wa*0.55)).g; c*=0.84+0.26*fo; float vq=tN(vec2(P.x*0.05+P.y*0.13,P.y*0.10-P.x*0.07)+0.55).b; float vn=(1.0-smoothstep(0.0,0.008+fwidth(vq),abs(vq-0.5)))*smoothstep(0.52,0.66,tN(q*0.06+0.8).r); c=mix(c,C_GR5,vn*0.5);
      float cr=tN(q*0.17+0.3).a; c*=1.0-0.30*cr; gB=fo*0.8+tN(q*0.35).b*0.9; }
    else { /* untere Kruste: dunkler, gebänderter Gneis */
      float g=tG(q*0.9).r, bn=tN(vec2(P.x*0.045+wa*0.25,P.y*0.85+P.x*0.04+wa*0.9)).g, b2=tN(vec2(P.x*0.12,P.y*2.6+wa*2.2)).b; c=mix(C_LC2,C_LC1,smoothstep(0.35,0.8,bn)); c=mix(c,C_LC3,smoothstep(0.60,0.85,b2)*0.26); c=mix(c,C_GR3,smoothstep(0.42,0.24,b2)*0.26); c*=0.84+0.30*g; float cr=tN(q*0.13+0.7).a; c*=1.0-0.40*cr; gB=bn*0.7+tN(q*0.35).b*0.8; }
    if(dd>=back){ c*=1.0-0.55*(1.0-smoothstep(0.006,0.028,abs(d-lim1))); c*=1.0-0.42*(1.0-smoothstep(0.008,0.04,abs(d-lim2))); c*=1.0-0.6*(1.0-smoothstep(0.02,0.05,dd-back)); }
    /* steile Klüfte: Außerhalb der Verformung bleiben sie gerade, im mitgeschleppten Plattenrand neigen sie sich */
    if(d>lim1*0.8){ float jx=P.x*0.9+0.17*(tN(q*0.11).r-0.5)+0.03*P.y; float id=floor(jx+0.5), fw=fwidth(jx), jf=abs(fract(jx)-0.5); float ln=1.0-smoothstep(0.004+0.004*hs(id),0.014+fw,abs(0.5-jf)); ln*=0.55+0.45*smoothstep(0.35,0.55,tN(vec2(id*0.13,P.y*0.12)).r); c*=1.0-0.62*ln; }
  }
#endif
  { float s=clamp(vStrain,0.0,1.0); vec3 am=C_AMB*(0.35+1.5*dot(c,vec3(0.3,0.5,0.2))); c=mix(c,am,s*0.80); }
#endif
  c*=0.86+0.28*mac; return c; }
/* Erdbebenwellen: laufen vom Herd kreisförmig durch das Gestein */
uniform vec4 uQ;
float quakeBand(vec3 P){ if(uQ.z<0.0) return 0.0; float r=length(vec3(P.xy-uQ.xy,(P.z-${fl(ZD)})*0.5)), u=uQ.z, b=0.0; for(int i=0;i<3;i++){ float c=2.6*(u-float(i)*0.42); if(c>0.0){ float x=(r-c)/(0.040+0.008*c); b+=exp(-x*x)*(1.0-0.28*float(i)); } } float p=(r-4.6*u)/0.10; b+=0.30*exp(-p*p); return b*exp(-r*0.13)*uQ.w; }`;
function rockMat(kind,deform){
  const shiny=kind===4, o={color:0xffffff,side:shiny?THREE.FrontSide:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}, m=shiny?new THREE.MeshStandardMaterial({...o,roughness:0.92,metalness:0}):new THREE.MeshLambertMaterial(o);
  m.defines={...(m.defines||{}),KIND:kind,DEFORM:deform?1:0};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{uK:U.uK,uTau:U.uTau,uSlide:U.uSlide,uN:U.uN,uG:U.uG,uW:U.uW,uQ:U.uQ,uTime:U.uTime,uMap:U.uMap,uMix:WU.uMix,uA0:WU.uA0,uA1:WU.uA1});
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float aDB; attribute float aG; attribute float aWet; attribute float aS; attribute vec2 aFi;
uniform float uK; uniform float uTau; uniform vec4 uQ;
varying vec3 vWp; varying vec3 vNw; varying float vDB; varying float vStrain; varying float vWet; varying float vS; varying vec3 vP0; varying vec4 vSea;
${SSTGLSL}${DEFGLSL}${SIMGLSL}`)
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
#if DEFORM==1
 { float tz=TzF(position.z); float dd=(DpF(position.x+0.01)-DpF(position.x-0.01))/0.02; objectNormal.x+=uK*dd*aG*tz*objectNormal.y; objectNormal=normalize(objectNormal); }
#endif`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
 vStrain=0.0; vWet=0.0;
#if DEFORM==1
 { /* unten wird die Platte voll mitgezogen (entlang der Plattengrenze), oben folgt die Oberfläche der berechneten Senkung und Hebung */
   float tz=TzF(position.z); float fh=1.0-smoothstep(0.42,0.97,aG); vec2 dr=dragF(position.x,uK);
   transformed.x+=(dr.x*fh+uK*HpF(position.x)*aG*0.8)*tz; transformed.y+=(dr.y*fh-uK*DpF(position.x)*(1.0-fh))*tz;
   float sa=(position.x-(${fl(XU+1.0)}))/2.5; vStrain=uK*uK*0.80*exp(-sa*sa)*(0.45+0.55*(1.0-aG))*tz; vWet=clamp((uTau-aWet)/1.2,0.0,1.0); }
#endif
 vDB=aDB; vS=aS; vP0=position; vSea=vec4(0.0); if(aG>0.999) vSea=simAt(aFi.x,aFi.y);
 if(uQ.z>=0.0){ vec2 dq=transformed.xy-uQ.xy; float r=length(dq)+0.01, x=(r-2.6*uQ.z)/0.35; transformed.xy+=dq/r*sin(x*3.0)*exp(-x*x)*0.022*exp(-r*0.10)*uQ.w; }`)
    .replace('#include <project_vertex>',`#include <project_vertex>
 vWp=(modelMatrix*vec4(transformed,1.0)).xyz; vNw=normalize(mat3(modelMatrix)*objectNormal);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float uSlide; uniform float uTime; uniform sampler2D uW; uniform sampler2D uMap;
varying vec3 vWp; varying vec3 vNw; varying float vDB; varying float vStrain; varying float vWet; varying float vS; varying vec3 vP0; varying vec4 vSea;
float gauss1(float x){ return exp(-x*x); }
${SSTGLSL}
${COLDEF}
${ROCKFN}
${FOGGLSL}
float gUnder=0.0, gBand=0.0;`).replace('#include <color_fragment>',`#include <color_fragment>
#if KIND<2
 vec3 P=vec3(vS-uSlide,-vDB,vWp.z);     /* das Muster wandert mit der Platte zum Graben und in die Tiefe */
#else
 vec3 P=vP0;                            /* Lage im unverformten Gestein: Schichten und Klüfte verbiegen sich mit der Platte */
#endif
 vec3 col=rockCol(P,vNw);
#if KIND==4
 if(vP0.x>${fl(MAP.x0)}){ /* Küste: gemalte Bodenkarte, dazu feine Körnung */
   vec2 mu=vec2((vP0.z+${fl(ZD)})/${fl(2*ZD)},(vP0.x-${fl(MAP.x0)})/${fl(MAP.x1-MAP.x0)}); vec4 mp=texture2D(uMap,mu); vec3 mc=mp.rgb*(0.84+0.20*tG(vP0.xz*1.7).r+0.20*tN(vP0.xz*0.8).b);
   float bl=sst(${fl(MAP.x0)},${fl(MAP.x0+0.55)},vP0.x); col=mix(col,mc,bl); gB=mix(gB,tN(vP0.xz*0.8).b*0.7,bl);
   float wetN=smoothstep(0.03,-0.004,vP0.y)*step(vP0.x,${fl(XC+0.6)})*bl; col*=1.0-0.38*wetN; gRo=mix(gRo,0.45,wetN);
   if(vWet>0.001){ float n=tN(vP0.xz*0.33).r, n2=tN(vP0.xz*1.1).b; float m=vWet*smoothstep(0.10,0.45,n+0.25); vec3 mud=mix(C_WET,C_WET2,n2)*(0.8+0.5*tN(vec2(vP0.x*0.18,vP0.z*1.3)).b); col=mix(col,mix(col*0.42,mud,0.74),m);
     float pud=vWet*smoothstep(0.50,0.40,n+0.10*n2); gRo=mix(gRo,0.10,pud); col*=1.0-0.45*pud; gB*=1.0-pud; gRo=mix(gRo,min(gRo,0.55),m*(1.0-pud)); }                /* Schlamm und Pfützen nach der Flut */
 }
#endif
 gUnder=(vWp.z<${fl(ZD-0.0005)}&&((vNw.y>0.3&&vSea.g>0.004)||(vNw.y<=0.3&&vWp.y<-0.02&&vWp.x>${fl(XL+0.001)}&&vWp.x<${fl(XC)})))?1.0:0.0;
 if(gUnder>0.5&&vNw.y>0.3){ /* Lichtnetz am flachen Meeresgrund */
   vec2 cq=vWp.xz*0.62+vSea.g*0.3; float c1=texture2D(uN,cq*0.55+uTime*vec2(0.010,0.006)).g, c2=texture2D(uN,cq*0.55-uTime*vec2(0.007,-0.009)+0.4).g; float ca=pow(clamp(min(c1,c2)*1.25,0.0,1.0),5.0); col*=1.0+2.4*ca*exp(-vSea.g*2.2)*(1.0-vSea.b); }
 gBand=quakeBand(vWp);
 diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
    vec3 grad=sign(det)*(dFdx(gB)*r1+dFdy(gB)*r2); normal=normalize(abs(det)*normal-(KIND==2?0.006:0.011)*grad); }`)
    .replace('#include <opaque_fragment>',`outgoingLight+=vec3(1.0,0.42,0.16)*gBand*0.85;
  if(gUnder>0.5) outgoingLight=seaFog(outgoingLight,vWp,max(vSea.r,vWp.y),vSea.b*sst(${fl(XC-1.5)},${fl(XC+0.2)},vWp.x));
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'rock'+kind+(deform?1:0);
  return m;
}
/* ---------- Körper aus Querschnittsprofilen (hohe Auflösung) ---------- */
/* Weg entlang der Oberkante der ozeanischen Platte (Bogenlänge) – Koordinate für die mitwandernden Gesteinsmuster */
const SARC=(()=>{ const n=Math.round((XR-XL)/0.01), a=new Float32Array(n+1); for(let i=1;i<=n;i++){ const x=XL+(i-0.5)*0.01; a[i]=a[i-1]+0.01*Math.sqrt(1+slabSlope(x)**2); } return a; })();
const sArc=x=>{ const f=clamp((x-XL)/0.01,0,SARC.length-1.001), i=Math.floor(f); return SARC[i]+(SARC[i+1]-SARC[i])*(f-i); };
function makeBody({x0,x1,nx,top,bottom,ny=6,nz=1,kind,deform=false,part='all'}){
  const pos=[],aDB=[],aG=[],idx=[];
  function grid(nu,nv,fn,flip){ const start=pos.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){ const [x,y,z,g,db]=fn(i,j); pos.push(x,y,z); aG.push(g); aDB.push(db); }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){ const a=start+j*(nu+1)+i,b=a+1,d=a+(nu+1),e=d+1; if(flip) idx.push(a,e,b,a,d,e); else idx.push(a,b,e,a,e,d); } }
  const X=i=>x0+(x1-x0)*i/nx;
  const T=(x,z)=>Math.max(YB,top(x,z)), B=x=>Math.max(YB,bottom(x));
  if(part!=='top') for(const zz of [ZD,-ZD]) grid(nx,ny,(i,j)=>{const x=X(i),b=B(x),t=T(x,zz),y=b+(t-b)*j/ny;return [x,y,zz,j/ny,t-y];});
  if(part!=='cut') grid(nx,nz,(i,k)=>{const x=X(i),z=-ZD+2*ZD*k/nz;return [x,T(x,z),z,1,0];},true);   // Oberseite: Normale zeigt nach oben
  if(part!=='top') grid(nx,1,(i,k)=>{const x=X(i);return [x,B(x),-ZD+2*ZD*k,0,1];});
  if(part!=='top') for(const xx of [x0,x1]) grid(ny,nz,(j,k)=>{const z=-ZD+2*ZD*k/nz,b=B(xx),t=T(xx,z),y=b+(t-b)*j/ny;return [xx,y,z,j/ny,t-y];});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('aDB',new THREE.Float32BufferAttribute(aDB,1));
  geo.setAttribute('aG',new THREE.Float32BufferAttribute(aG,1));
  geo.setAttribute('aWet',new THREE.Float32BufferAttribute(new Float32Array(aG.length).fill(1e9),1));
  { const fi=new Float32Array(aG.length*2); for(let v=0;v<aG.length;v++){ fi[2*v]=S0.fxOf(pos[v*3]); fi[2*v+1]=(pos[v*3+2]+ZD)/S0.dz-0.5; } geo.setAttribute('aFi',new THREE.Float32BufferAttribute(fi,2)); }
  { const aS=new Float32Array(aG.length); if(kind<2) for(let v=0;v<aS.length;v++) aS[v]=sArc(pos[v*3]); geo.setAttribute('aS',new THREE.Float32BufferAttribute(aS,1)); }
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,rockMat(kind,deform)); mesh.receiveShadow=kind===4; mesh.frustumCulled=false; mesh.renderOrder=kind===3?-3:kind===4?-1:-2; world.add(mesh);     // große Schnittfläche zuerst: Verdecktes wird gar nicht erst berechnet
  return {mesh,geo};
}
const crustB=x=>slabTop(x)-0.34*Math.sqrt(1+slabSlope(x)**2);
const lithB=x=>slabTop(x)-1.95*Math.sqrt(1+slabSlope(x)**2);
makeBody({x0:XL,x1:XR,nx:LOWQ?300:420,top:(x,z)=>slabTop(x)+(x<XT?reliefOcean(x,z):0),bottom:crustB,ny:8,nz:LOWQ?60:100,kind:0});
makeBody({x0:XL,x1:XR,nx:300,top:x=>crustB(x),bottom:lithB,ny:6,kind:1});
makeBody({x0:XL,x1:XR,nx:240,top:x=>lithB(x),bottom:()=>YB,ny:8,kind:2});
const XW=(()=>{let lo=XT,hi=XR;for(let i=0;i<60;i++){const m=(lo+hi)/2; if(slabTop(m)>YOP)lo=m;else hi=m;}return (lo+hi)/2;})();
makeBody({x0:XW,x1:XR,nx:140,top:()=>YOP,bottom:slabTop,ny:6,kind:2});
{ const o={x0:XT,x1:XR,nx:LOWQ?380:640,top:(x,z)=>gRest(x,z),bottom:x=>Math.max(slabTop(x),YOP),ny:18,nz:LOWQ?100:170,deform:true}; makeBody({...o,kind:3,part:'cut',nz:24}); var OP=makeBody({...o,kind:4,part:'top'}); }

/* ---------- Plattengrenze, blockierter Abschnitt ---------- */
function curveAlong(d0,d1,n,zz,off=0){ const pts=[]; for(let i=0;i<=n;i++){ const x=xAtDist(d0+(d1-d0)*i/n); pts.push(new THREE.Vector3(x,slabTop(x)+off,zz)); } return new THREE.CatmullRomCurve3(pts); }
const dMax=(()=>{let d=0; while(slabTop(xAtDist(d))>YB+0.05 && d<20) d+=0.05; return d;})();
world.add(new THREE.Mesh(new THREE.TubeGeometry(curveAlong(0,dMax,120,ZD+0.012),200,0.022,6,false),new THREE.MeshBasicMaterial({color:0x0d1012})));
/* Der blockierte Abschnitt haftet an der kontinentalen Platte und wird in Phase 1 mit nach unten gezogen; beim Beben reißt er vom Herd aus auf.
   Gezeichnet wird ein Band entlang der Plattengrenze mit ineinander verzahnten Gesteinszacken. */
const LSEG=120, LW=0.24; let lockOff=-1;
const LU={uK:U.uK,uN:U.uN,uG:U.uG,uTime:U.uTime,uRup:{value:-1},uReach:{value:9},uHyp:{value:(DH-LOCK0)/(LOCK1-LOCK0)}};
const lockGeo=(()=>{ const g=new THREE.BufferGeometry(), n=(LSEG+1)*2, uv=new Float32Array(n*2), idx=[]; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  for(let i=0;i<=LSEG;i++){ uv[i*4]=i/LSEG; uv[i*4+1]=-1; uv[i*4+2]=i/LSEG; uv[i*4+3]=1; } for(let i=0;i<LSEG;i++){ const a=i*2; idx.push(a,a+2,a+3,a,a+3,a+1); } g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(idx); return g; })();
function setLock(off){ const P=lockGeo.attributes.position.array;
  for(let i=0;i<=LSEG;i++){ const x=xAtDist(LOCK0+off+(LOCK1-LOCK0)*i/LSEG), y=slabTop(x), a=Math.atan(slabSlope(x)), nx=-Math.sin(a)*LW, ny=Math.cos(a)*LW, o=i*6; P[o]=x-nx;P[o+1]=y-ny;P[o+2]=ZD+0.045; P[o+3]=x+nx;P[o+4]=y+ny;P[o+5]=ZD+0.045; }
  lockGeo.attributes.position.needsUpdate=true; }
setLock(0);
const lockMesh=new THREE.Mesh(lockGeo,new THREE.ShaderMaterial({uniforms:LU,transparent:true,side:THREE.DoubleSide,depthWrite:false,vertexShader:'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',fragmentShader:`
  varying vec2 vU; uniform float uK,uTime,uRup,uReach,uHyp; uniform sampler2D uN,uG; ${SSTGLSL}
  void main(){ float s=vU.x*${fl(LOCK1-LOCK0)}, v=vU.y*${fl(LW)}; float tri=abs(fract(s*3.1)-0.5)*2.0; float jag=(tri-0.5)*0.115+(texture2D(uN,vec2(s*0.33,0.2)).b-0.5)*0.06; float y=v-jag;
    float ends=sst(0.0,0.05,vU.x)*sst(0.0,0.05,1.0-vU.x); float gr=texture2D(uG,vec2(s,v)*1.6).r; float w=fwidth(y);
    vec3 up=mix(vec3(0.83,0.39,0.03),vec3(0.62,0.17,0.01),uK)*(0.62+0.7*gr), lo=vec3(0.085,0.10,0.115)*(0.7+0.9*gr); float core=1.0-sst(0.085,0.105,abs(v)); vec3 c=mix(lo,up,smoothstep(-w,w,y)); float line=1.0-smoothstep(0.008,0.016+w,abs(y));
    vec3 glow=mix(vec3(1.0,0.60,0.10),vec3(1.0,0.36,0.05),uK); float pul=0.85+0.15*sin(uTime*2.0+s*4.0); c=mix(c,glow*1.5,line*(0.35+0.65*uK)*pul); float halo=exp(-abs(v)*15.0)*(0.18+0.55*uK)*pul; float a=max(core,halo); c=mix(glow,c,core);
    if(uRup>=0.0){ float ds=abs(vU.x-uHyp)*${fl(LOCK1-LOCK0)}; float r=min(uRup,uReach); if(ds<r){ float age=uRup-ds; float hot=exp(-age*0.85); vec3 cold=vec3(0.30,0.31,0.30)*(0.6+0.8*gr); float cc=1.0-sst(0.045,0.075,abs(v)); c=mix(cold,mix(vec3(1.0,0.20,0.05),vec3(1.0,0.86,0.45),hot)*1.7,clamp(hot*1.35,0.0,1.0)); float h2=exp(-abs(v)*(8.0+9.0*(1.0-hot)))*hot; a=max(cc,h2); } }
    gl_FragColor=vec4(c,a*ends);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`})); lockMesh.frustumCulled=false; lockMesh.renderOrder=4.5; world.add(lockMesh);
{ const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(XT,slabTop(XT)+0.02,-ZD),new THREE.Vector3(XT,slabTop(XT)+0.02,ZD)]);
  world.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:0x22282a}))); }

/* ---------- Gestrichelte Linien ---------- */
function dashedLine(pts,color=0x17201b,dash=0.18,gap=0.12){
  const g=new THREE.BufferGeometry().setFromPoints(pts);
  const l=new THREE.Line(g,new THREE.LineDashedMaterial({color,dashSize:dash,gapSize:gap,depthTest:false,transparent:true}));
  l.computeLineDistances(); l.renderOrder=6; world.add(l); return l;
}
const NG=220, ghostRest=[], ghostPre=[];
for(let i=0;i<=NG;i++){ const x=XT+(XC+1.2-XT)*i/NG; ghostRest.push(new THREE.Vector3(x,gRest(x,ZD),ZD+0.06)); ghostPre.push(new THREE.Vector3(x,gRest(x,ZD)-Dpat(x),ZD+0.06)); }
const gRestL=dashedLine(ghostRest), gPreL=dashedLine(ghostPre,0x17201b,0.1,0.08);
const seaLine=dashedLine([new THREE.Vector3(XL,0,ZD+0.06),new THREE.Vector3(XC+0.4,0,ZD+0.06)],0x0b3d91,0.22,0.14);
const gauge=dashedLine([new THREE.Vector3(0,0,ZD+0.08),new THREE.Vector3(0,-1,ZD+0.08)],0xffffff,0.08,0.06); gauge.material.opacity=0.95;
/* Zusätzliches Wasser: unten über dem abgesenkten Meeresboden (Phase 1), oben als Wasserberg (Phase 2/3) */
const BANDN=200;
function bandMesh(color,op,N=BANDN){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((N+1)*6),3));
  const idx=[]; for(let i=0;i<N;i++){const a=i*2; idx.push(a,a+2,a+3,a,a+3,a+1);} g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false})); m.renderOrder=5; m.frustumCulled=false; m.visible=false; m.userData.op=op; m.userData.n=N; world.add(m); return m; }
function edgeLine(color){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((BANDN+1)*3),3));
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color,depthTest:false,transparent:true})); l.renderOrder=6; l.frustumCulled=false; l.visible=false; world.add(l); return l; }
const colBand=bandMesh(0x22A9E6,0.78), humpBand=bandMesh(0x22A9E6,0.78), colEdge=edgeLine(0x0b4f7a), humpEdge=edgeLine(0x0b4f7a);
function setBand(m,edge,x0,x1,lo,hi,z,op){ const P=m.geometry.attributes.position.array, E=edge?edge.geometry.attributes.position.array:null;
  const N=m.userData.n; for(let i=0;i<=N;i++){ const x=x0+(x1-x0)*i/N; const a=lo(x); let b=hi(x); if(b<a) b=a;
    P[i*6]=x;P[i*6+1]=a;P[i*6+2]=z;P[i*6+3]=x;P[i*6+4]=b;P[i*6+5]=z; if(E){ E[i*3]=x;E[i*3+1]=(edge===colEdge)?a:b;E[i*3+2]=z; } }
  m.geometry.attributes.position.needsUpdate=true; m.material.opacity=m.userData.op*op; m.visible=op>0.01;
  if(edge){ edge.geometry.attributes.position.needsUpdate=true; edge.material.opacity=op; edge.visible=op>0.01; } }
/* Hervorgehobene Wassersäule über dem Plattenrand: blass = Wasser von Anfang an, leuchtend = Zuwachs; weißer Maßstab = Höhe am Anfang */
const WC0=XU-0.6, WC1=XU+0.6, WCM=WC0-0.3;
const WSTAND={base:bandMesh(0xBFF2FF,0.30,20),plus:bandMesh(0x2FE0FF,0.96,20),l:bandMesh(0xffffff,0.95,1),r:bandMesh(0xffffff,0.95,1),old:bandMesh(0xffffff,1,20),low:bandMesh(0xffffff,0.95,20),bar:bandMesh(0xffffff,0.95,1),t0:bandMesh(0xffffff,0.95,1),t1:bandMesh(0xffffff,0.95,1)};
for(const k in WSTAND) WSTAND[k].renderOrder=k==='base'?5.1:k==='plus'?5.2:5.3;
/* Weg der Platte: Startmarke und Spur hinter den roten Pfeilen */
const xOfArc=s=>{ let a=XL-4,b=XR; for(let i=0;i<34;i++){ const m=(a+b)/2; if(sArc(m)<s) a=m; else b=m; } return (a+b)/2; };
const TRAIL=[0,1,2].map(()=>({line:bandMesh(0xffffff,0.75,12),mark:bandMesh(0xffffff,0.95,1)}));

/* ---------- Pfeile ---------- */
const arrowGroup=new THREE.Group(); world.add(arrowGroup);
const UP=new THREE.Vector3(0,1,0);
/* Pfeile mit hellem Rand und Schattierung: gut lesbar vor Gestein und Wasser */
const arrowOutM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,side:THREE.BackSide});
function makeArrow(color,r=0.06){
  const g=new THREE.Group(), c=new THREE.Color(color), m=new THREE.MeshLambertMaterial({color:c,emissive:c.clone().multiplyScalar(0.55),transparent:true,depthTest:false}), om=arrowOutM.clone(), b=r*0.42;
  const hr=r*2.7, hh=r*6, cyl=(rr,l)=>new THREE.CylinderGeometry(rr,rr,l,20), shaft=new THREE.Mesh(cyl(r,1),m), head=new THREE.Mesh(new THREE.ConeGeometry(hr,hh,28),m);
  const oS=new THREE.Mesh(cyl(r+b,1),om), oH=new THREE.Mesh(new THREE.ConeGeometry(hr+b*2.1,hh+b*4.4,28),om);
  oS.renderOrder=oH.renderOrder=8; shaft.renderOrder=9; head.renderOrder=10; g.add(oS,oH,shaft,head); g.userData={shaft,head,oS,oH,m,om,b,hl:hh,s0:r}; arrowGroup.add(g); g.visible=false; return g;
}
const _v=new THREE.Vector3();
function setArrow(a,from,to,op=1){
  const d=_v.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]); const L=d.length(); if(L<0.05||op<=0.01){a.visible=false;return;}
  a.visible=true; d.normalize(); const hl=Math.min(a.userData.hl,L*0.5), sl=L-hl;
  a.position.set(...from); a.quaternion.setFromUnitVectors(UP,d);
  const D=a.userData; D.shaft.scale.set(1,sl,1); D.shaft.position.y=sl/2; D.head.position.y=sl+hl/2; D.oS.scale.set(1,sl+D.b,1); D.oS.position.y=(sl-D.b)/2; D.oH.position.y=sl+hl/2+D.b*0.7; D.om.opacity=op*0.92;
  D.m.opacity=op; a.userData.to=to; a.userData.from=from;
}
const C_PLATE=0xC4281F, C_DEF=0xEE9410, C_FLOOR=0x1B2126, C_WATER=0x1F6FD6;
const A={ plate1:makeArrow(C_PLATE,0.075), plate2:makeArrow(C_PLATE,0.075), plate3:makeArrow(C_PLATE,0.075),
  defDown:makeArrow(C_DEF), defUp:makeArrow(C_DEF), defPush:makeArrow(C_DEF),
  slipOP:makeArrow(C_PLATE,0.05), slipSl:makeArrow(C_PLATE,0.05), spring:makeArrow(C_DEF),
  floorUp:makeArrow(C_FLOOR,0.075), floorDn:makeArrow(C_FLOOR,0.075),
  col1:makeArrow(C_WATER), col2:makeArrow(C_WATER), col3:makeArrow(C_WATER),
  waveR:makeArrow(C_WATER,0.075), waveL:makeArrow(C_WATER,0.075), waveB:makeArrow(C_WATER,0.065),
  flow1:makeArrow(C_WATER,0.036), flow2:makeArrow(C_WATER,0.036), flow3:makeArrow(C_WATER,0.036) };

