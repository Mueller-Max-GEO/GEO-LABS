// GLSL-Programme (WebGL2). Einheiten: Welt in km, Höhen in Texturen in m über 1900 m.
const GLSL_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
`;
const GLSL_COMMON = GLSL_HEAD + `
uniform vec2 uDim;            // Ausschnitt in m
const float ZR=1900.;
`;
const VS_QUAD = GLSL_HEAD + `out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,.9999999,1.); }`;

// 1) Momentaufnahmen A/B zeitlich und räumlich interpolieren (75 m -> 10 m)
const FS_COMP = GLSL_COMMON + `
uniform usampler2D a0,a1,b0,b1; uniform sampler2D tBed; uniform float uT;
in vec2 v; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec4 w4(float t){ float s=1.-t; return vec4(s*s*s, 3.*t*t*t-6.*t*t+4., 3.*s*s*s-6.*s*s+4., t*t*t)/6.; }
float sq(float c){ float x=(c-128.)/127.; return sign(x)*x*x*300.; }
vec4 dec1(uvec4 q){ vec4 f=vec4(q); float s=f.z/255.; return vec4(sq(f.x),sq(f.y),s*s*6.,f.w/255.*12.-8.); }
void main(){
  ivec2 sz=textureSize(a0,0); vec2 g=v*vec2(sz)-.5; ivec2 b=ivec2(floor(g)); vec2 f=fract(g);
  vec4 wx=w4(f.x),wy=w4(f.y); vec2 E=vec2(0.); vec3 r0=vec3(0.); vec4 r1=vec4(0.);
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){ ivec2 q=clamp(b+ivec2(i-1,j-1),ivec2(0),sz-1); float w=wx[i]*wy[j];
    uvec4 A=texelFetch(a0,q,0),B=texelFetch(b0,q,0); E+=w*vec2(float(A.x),float(B.x))*.03;
    r0+=w*mix(vec3(A.yzw),vec3(B.yzw),uT); r1+=w*mix(dec1(texelFetch(a1,q,0)),dec1(texelFetch(b1,q,0)),uT); }
  vec2 bd=texelFetch(tBed,ivec2(gl_FragCoord.xy),0).rg; r0*=vec3(.002,.0001,.001);
  vec2 th=max(E+bd.g*.85-bd.r-r0.x,0.); float h=mix(th.x,th.y,uT);
  o0=vec4(h,r0); o1=r1; }`;

// 2) Gefälle, Krümmung
const FS_NORM = GLSL_COMMON + `
uniform sampler2D tBed,tC0; in vec2 v; out vec4 o;
float H(ivec2 p){ p=clamp(p,ivec2(0),textureSize(tBed,0)-1); vec4 c=texelFetch(tC0,p,0); return texelFetch(tBed,p,0).r+c.x+c.y; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy);
  float l=H(p+ivec2(-1,0)),r=H(p+ivec2(1,0)),u=H(p+ivec2(0,-1)),d=H(p+ivec2(0,1)),c=H(p);
  float L=H(p+ivec2(-4,0)),R=H(p+ivec2(4,0)),U=H(p+ivec2(0,-4)),D=H(p+ivec2(0,4));
  o=vec4((r-l)/20.,(d-u)/20.,clamp((L+R+U+D-4.*c)/30.,-1.,1.),c); }`;

// 3) Fließlinien-Textur: Rauschen entlang der Bewegung verschmiert (LIC)
const FS_LIC = GLSL_COMMON + `
uniform sampler2D tC1,tC0,tNoise; in vec2 v; out vec4 o;
vec2 dir(vec2 p){ vec2 w=textureLod(tC1,p,0.).xy; return w/max(length(w),.02); }
void main(){ vec2 px=1./uDim; vec4 C=textureLod(tC0,v,0.);
  if(C.x<.5){ o=vec4(.5,.5,0.,0.); return; }
  float s=0.,w=0.,S=0.,W=0.;
  for(int k=0;k<2;k++){ vec2 p=v; float sg=k==0?1.:-1.;
    for(int i=0;i<46;i++){ vec2 m=p*uDim; float a=1.-float(i)/46.;
      if(i<15){ s+=textureLod(tNoise,m/2600.,0.).b*(1.-float(i)/15.); w+=1.-float(i)/15.; }
      S+=a*textureLod(tNoise,m/9000.+.37,0.).r; W+=a;
      p+=dir(p)*sg*(14.+float(i)*1.6)*px; if(textureLod(tC0,p,0.).x<.3)break; } }
  o=vec4(clamp((s/w-.5)*2.6+.5,0.,1.),clamp((S/W-.5)*2.4+.5,0.,1.),0.,1.); }`;

// 3b) Linienfeld: Höhe über Schneegrenze (r) und über Gleichgewichtslinie (g), danach geglättet
const FS_LINE = GLSL_COMMON + `
uniform sampler2D tBed,tC0,tAux; uniform float uEla[5],uSl[5],uSlL[5]; in vec2 v; out vec4 o;
float cls(float r){ return r<.78?(r-.55)/.23:r<1.?1.+(r-.78)/.22:r<1.1?2.+(r-1.)/.1:3.+(r-1.1)/.1; }
float five(float a[5],float c){ c=clamp(c,0.,3.999); int i=int(c); return mix(a[i],a[i+1],fract(c)); }
void main(){ ivec2 m=textureSize(tBed,0)-1,p=ivec2(v*vec2(m+1)); float h=0.,ic=0.; for(int k=0;k<4;k++){ ivec2 q=min(p+ivec2(k&1,k>>1),m); vec4 c=texelFetch(tC0,q,0); h+=.25*(texelFetch(tBed,q,0).r+c.x+c.y); }
  float rr=0.; for(int k=0;k<9;k++){ vec2 d=vec2(float(k%3-1),float(k/3-1))*110./uDim; rr+=textureLod(tAux,v+d,3.).b/9.; ic+=smoothstep(1.,8.,textureLod(tC0,v+d*.6,0.).x)/9.; }
  float c=1.7+(cls(rr*1.25)-1.7)*.6; h+=ZR; o=vec4(clamp(h-mix(five(uSlL,c),five(uSl,c),ic),-450.,450.),clamp(h-five(uEla,c),-450.,450.),0.,1.); }`;
const FS_BLUR = GLSL_COMMON + `uniform sampler2D tIn; uniform vec2 uDir; in vec2 v; out vec4 o; void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/8.); s+=g*texture(tIn,v+uDir*float(i)); w+=g; } o=s/w; }`;

const GLSL_SURF = `
uniform sampler2D tBed,tC0,tC1; uniform float uLift; uniform int uKind;   // 0 Gelände (mit Eis), 1 Eisoberseite, 2 Eisunterseite
float gnd(ivec2 p){ return texelFetch(tBed,p,0).r+texelFetch(tC0,p,0).y; }
float hAt(vec2 uv,out float ice){ vec2 g=uv*vec2(textureSize(tBed,0))-.5; ivec2 b=ivec2(floor(g)),m=textureSize(tBed,0)-1; vec2 f=fract(g); vec2 r=vec2(0.);
  for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1),q=clamp(b+o,ivec2(0),m); float w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y); vec4 c=texelFetch(tC0,q,0); r+=w*vec2(texelFetch(tBed,q,0).r+c.y,c.x); }
  ice=r.y; return r.x; }
`;
const VS_TERR = GLSL_COMMON + GLSL_SURF + `
layout(location=0) in vec2 aP; uniform mat4 uVP; out vec3 wp; out vec2 uv; out float vIce;
void main(){ ivec2 sz=textureSize(tBed,0); ivec2 p=min(ivec2(aP),sz-1); vec4 c=texelFetch(tC0,p,0); float g=texelFetch(tBed,p,0).r+c.y;
  float y=g+(uKind==2?0.:c.x); if(uKind==0&&uLift>0.)y=g; if(uKind>0)y+=uLift;
  vIce=c.x; uv=(vec2(p)+.5)/vec2(sz); vec2 q=uv; if(p.x==0)q.x=0.; if(p.y==0)q.y=0.; if(p.x==sz.x-1)q.x=1.; if(p.y==sz.y-1)q.y=1.;
  wp=vec3(q.x*uDim.x,y+ZR,q.y*uDim.y)*.001; gl_Position=uVP*vec4(wp,1.); }`;

const GLSL_LIGHT = `
uniform vec3 uSun,uCam; uniform float uExp,uFog,uTime,uOver;   // uOver: Bewölkung bei Schneefall
const vec3 SUNC=vec3(3.75,3.42,2.92), SKYC=vec3(.27,.42,.70);
vec3 tone(vec3 x){ x*=uExp; x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); return pow(x,vec3(1./2.2)); }
vec3 skyc(vec3 d){ float h=clamp(d.y*1.15+.18,0.,1.); vec3 c=mix(vec3(.74,.83,.92),vec3(.16,.33,.60),pow(h,.62)); float s=max(dot(d,uSun),0.); c+=vec3(1.,.85,.6)*(pow(s,420.)*2.+pow(s,14.)*.10); return mix(c,vec3(.50,.565,.64)*(.82+.25*h),uOver*.85); }
vec3 haze(vec3 c,vec3 p){ vec3 d=p-uCam; float r=length(d); float f=1.-exp(-max(r-4.+uOver*2.,0.)*(uFog+uOver*.022)); return mix(c,mix(vec3(.60,.71,.84),vec3(.60,.66,.73),uOver),clamp(f,0.,.75)); }
`;
const GLSL_CUT = `
uniform int uCut; uniform sampler2D tSide; uniform vec4 uPlane;     // 0 kein Schnitt, 1 Längsschnitt, 2 Querschnitt
float cutd(vec2 uv,vec3 p){ return uCut==1?textureLod(tSide,uv,0.).r:uCut==2?dot(p.xz,uPlane.xy)-uPlane.z:-1.; }
`;
const GLSL_RAMP = `
vec3 ramp(sampler2D t,float x,float row){ return texture(t,vec2(clamp(x,.004,.996),(row+.5)/4.)).rgb; }
`;
// 4) Oberfläche
const FS_TERR = GLSL_COMMON + GLSL_LIGHT + GLSL_CUT + GLSL_RAMP + `
in vec3 wp; in vec2 uv; in float vIce; out vec4 o;
uniform sampler2D tC0,tC1,tN,tLic,tAlb,tAux,tNoise,tRamp,tLutA,tLutB; uniform float uLift,uT,uPx,uSnowOn; uniform int uKind,uMode;
uniform float uEla[5],uSl[5]; uniform vec4 uLines; uniform float uZones,uWet,uSeason,uZs,uFallS; uniform sampler2D tLand;   // uLines: ELA an, Schneegrenze an, Strichbreite px, ELA ist Vorschau
vec3 lut(float z,float c){ float q=clamp((z-2000.)/25.,0.,78.999); int i=int(q); float f=fract(q); c=clamp(c,0.,3.999); int b=int(c); float g=fract(c);
  #define TX(t) mix(mix(texelFetch(t,ivec2(i,b),0).rgb,texelFetch(t,ivec2(i+1,b),0).rgb,f),mix(texelFetch(t,ivec2(i,b+1),0).rgb,texelFetch(t,ivec2(i+1,b+1),0).rgb,f),g)
  return mix(TX(tLutA),TX(tLutB),uT); }
float cls(float r){ return r<.78?(r-.55)/.23:r<1.?1.+(r-.78)/.22:r<1.1?2.+(r-1.)/.1:3.+(r-1.1)/.1; }
float five(float a[5],float c){ c=clamp(c,0.,3.999); int i=int(c); return mix(a[i],a[i+1],fract(c)); }
float crk(vec2 p,float a,float thr){ vec2 d=vec2(cos(a),sin(a)); vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x))); vec2 t=vec2(q.x/9500.,q.y/1750.)+a*3.7;
  float n=texture(tNoise,t,-1.2).b; return smoothstep(thr,thr+.085,n); }
float crev(vec2 p,float ang,float k){ float b=ang*16./3.14159265,i=floor(b),f=b-i; float thr=mix(.96,.685,k); float u=crk(p,mod(i,16.)*3.14159265/16.,thr),w=crk(p,mod(i+1.,16.)*3.14159265/16.,thr); return max(u*smoothstep(1.,.45,f),w*smoothstep(0.,.55,f)); }
uniform sampler2D tLine; uniform float uSame;
vec2 bs(vec2 u){ vec2 n=vec2(textureSize(tLine,0)),g=u*n-.5,f=fract(g),b=g-f; vec2 a=1.-f,w0=a*a*a/6.,w1=(3.*f*f*f-6.*f*f+4.)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(b-.5+w1/g0)/n,h1=(b+1.5+w3/g1)/n;
  return (textureLod(tLine,vec2(h0.x,h0.y),0.).rg*g0.x+textureLod(tLine,vec2(h1.x,h0.y),0.).rg*g1.x)*g0.y+(textureLod(tLine,vec2(h0.x,h1.y),0.).rg*g0.x+textureLod(tLine,vec2(h1.x,h1.y),0.).rg*g1.x)*g1.y; }
// Abstand zur Linie in Bildpunkten, aus geglättetem Feld und geglätteter Neigung (unabhängig vom Dreiecksnetz)
vec2 lineDist(vec2 u,vec2 f,float pxm){ vec2 e=16./uDim; vec2 gx=(bs(u+vec2(e.x,0.))-bs(u-vec2(e.x,0.)))/32.,gy=(bs(u+vec2(0.,e.y))-bs(u-vec2(0.,e.y)))/32.;
  vec2 s=textureLod(tN,u,3.).xy; vec3 N=normalize(vec3(-s.x,1.,-s.y)),V=normalize(uCam-wp),R=normalize(cross(vec3(0.,1.,0.),V)),U=cross(V,R); float nv=max(dot(N,V),.16);
  vec3 a=(R-V*dot(N,R)/nv)*pxm,b=(U-V*dot(N,U)/nv)*pxm; vec2 g0=vec2(gx.x*a.x+gy.x*a.z,gx.x*b.x+gy.x*b.z),g1=vec2(gx.y*a.x+gy.y*a.z,gx.y*b.x+gy.y*b.z); return abs(f)/max(vec2(length(g0),length(g1)),vec2(.02*pxm)); }
void main(){
  vec2 P=uv*uDim; float z=wp.y*1000.-(uKind>0?uLift:0.); vec4 c0=texture(tC0,uv),c1=texture(tC1,uv),n4=texture(tN,uv); vec3 aux=texture(tAux,uv).rgb;
  float dist=length(wp-uCam), near=smoothstep(3.2,.5,dist), pxm=dist*1000.*uPx;       // m je Bildpunkt
  vec4 nA=texture(tNoise,P/420.),nB=texture(tNoise,P/2300.+.21),nC=texture(tNoise,P/61.+.5),nD=texture(tNoise,P/11.);
  float rrS=textureLod(tAux,uv,4.2).b*1.25,cS=1.7+(cls(rrS)-1.7)*.6;
  if(cutd(uv,wp)>0.)discard; if(uKind>0&&vIce<.6)discard;
  bool bedView=uKind==0&&uLift>0.; float ice=smoothstep(.25,1.6,c0.x)*(bedView?0.:1.);
  vec2 sl=n4.xy; if(bedView)sl*=1.; float slope=atan(length(sl));
  // --- Schnee und Firn aus dem Massenbilanzmodell (Höhe x Besonnung)
  float cl=mix(cls(aux.b*1.25)*.45+cS*.55,cS,ice);
  float zn=z+(nB.r-.5)*46.+(nA.r-.5)*30.; vec3 L3=lut(z+(nB.r-.5)*46.+(nA.r-.5)*30.-(1.-ice)*210.,cl); if(uSeason>.5){ float q=clamp((zn-2000.)/25.,0.,78.999); int i=int(q),b=int(clamp(cl,0.,3.999)); float f=fract(q),g=clamp(cl,0.,3.999)-float(b);
    vec2 s=mix(mix(texelFetch(tLand,ivec2(i,b),0).rg,texelFetch(tLand,ivec2(i+1,b),0).rg,f),mix(texelFetch(tLand,ivec2(i,b+1),0).rg,texelFetch(tLand,ivec2(i+1,b+1),0).rg,f),g); L3.r=mix(s.r,s.g,ice); }
  float dust=uSeason*uFallS*smoothstep(uZs-60.,uZs+120.,z); float shed=1.-smoothstep(.66+.16*dust,1.02+.16*dust,slope+(nA.g-.5)*.35+(nC.r-.5)*.2);
  float sn=L3.r*(uSnowOn)*mix(shed,1.,ice*.55)*(1.+n4.z*.9*(1.-ice)); if(bedView)sn=0.; if(uMode>0)sn*=ice;
  float thin=mix(.12,.03,uSeason); float cov=smoothstep(.0,.05+thin*(1.-ice),sn-.022*nA.b*(1.-.6*uSeason)-(1.-ice)*thin*.5*(nC.b*.6+nA.r*.6+.35*clamp(-n4.z*3.,0.,1.)));
  sl=mix(sl,textureLod(tN,uv,2.4).xy,.62*cov*smoothstep(.10,.9,sn)*(1.-.5*ice)*uSeason);   /* hoher Schnee glättet das Kleinrelief */  float firn=smoothstep(.05,.7,L3.g-.5*nA.b*.6)*ice*uSnowOn;
  // --- Gestein und Schutt
  vec3 rock=texture(tAlb,uv).rgb; { float g=dot(rock,vec3(.3,.55,.15)); rock=mix(vec3(g),rock,1.12)*mix(.62,1.0,smoothstep(.05,.32,g)); } float det=(nC.b-.5)*.26*smoothstep(4.,1.,pxm)+(nC.r-.5)*.26*smoothstep(9.,1.5,pxm)+(nD.b-.5)*.28*smoothstep(1.,.15,pxm)+(nA.b-.5)*.24*smoothstep(24.,5.,pxm); rock*=1.+det*.75;
  float till=smoothstep(.8,3.5,c0.y+(nA.r-.5)*1.5)*(1.-ice); vec3 tillc=vec3(.215,.20,.18)*(.72+.55*nC.b+.3*(nA.b-.5)); rock=mix(rock,tillc,till*.8);
  if(bedView){ float was=smoothstep(.5,6.,c0.x); vec3 pol=vec3(.27,.285,.29)*(.75+.5*nB.b)*(1.+det*.5); rock=mix(rock,pol*mix(vec3(1.),rock/max(dot(rock,vec3(.333)),.02),.35),was*.75); }
  vec2 dn=vec2(0.); float rk=(1.-cov)*(1.-ice);
  { float e=2.2; float h0=nC.b,hx=texture(tNoise,(P+vec2(e,0.))/61.+.5).b,hy=texture(tNoise,(P+vec2(0.,e))/61.+.5).b; dn+=vec2(hx-h0,hy-h0)*(.42*rk+.04*cov)*smoothstep(4.,1.,pxm); 
    float ex=9.; float g0=nA.b,gx=texture(tNoise,(P+vec2(ex,0.))/420.).b,gy=texture(tNoise,(P+vec2(0.,ex))/420.).b; dn+=vec2(gx-g0,gy-g0)*(.62*rk+.05*cov)*smoothstep(26.,5.,pxm); }
  // --- Eis: Fließstreifen, Mittelmoränen, Spalten
  vec4 lic=texture(tLic,uv); float ds=c0.z; vec2 vel=c1.xy; float spd=length(vel); vec2 fd=vel/max(spd,.05);
  float str=lic.r, band=lic.g; vec3 icec=mix(vec3(.155,.205,.235),vec3(.43,.505,.545),clamp(.24+.46*str+.42*(band-.5)+.30*(nA.b-.5)+.18*(nC.b-.5),0.,1.));
  icec=mix(icec,vec3(.22,.37,.47),smoothstep(.45,.95,slope)*.55);                               // steiles Eis: blauer
  icec*=1.-.22*smoothstep(.56,.8,nC.b)*smoothstep(8.,2.,pxm);                                   // Kryokonit
  float mor=smoothstep(.004,.05,ds*(.35+2.6*smoothstep(.52,.80,band))); mor=max(mor*smoothstep(.30,.75,band+.25*(nA.b-.5)),smoothstep(.16,.5,ds)*.7*(.35+.65*smoothstep(.3,.7,str*.6+nC.b*.4)));
  float rim=ice*smoothstep(11.,1.,c0.x)*smoothstep(3050.,2700.,z); mor=max(mor,rim*(.35+.5*nA.b)); vec3 dirt=vec3(.20,.185,.165)*(.7+.7*nC.b); icec=mix(icec,dirt,clamp(mor,0.,.92));
  float crv=0.; vec2 cg=vec2(0.);
  if(ice>.3){ vec2 e=vec2(95.,0.)/uDim; vec2 a=textureLod(tC1,uv+e.xy*vec2(1.,0.),0.).xy-textureLod(tC1,uv-e.xy*vec2(1.,0.),0.).xy, b=textureLod(tC1,uv+vec2(0.,95./uDim.y),0.).xy-textureLod(tC1,uv-vec2(0.,95./uDim.y),0.).xy;
    float exx=a.x/190.,eyy=b.y/190.,exy=.5*(a.y+b.x)/190.; float m=.5*(exx+eyy),d=sqrt(.25*(exx-eyy)*(exx-eyy)+exy*exy); float e1=m+d; float th=.5*atan(2.*exy,exx-eyy);   // Richtung größter Dehnung
    float k=smoothstep(.008,.11,e1)*smoothstep(8.,30.,c0.x); k=max(k,.6*smoothstep(.32,.60,slope)*smoothstep(12.,35.,c0.x)); float ca=mod(th+1.5707963,3.14159265);
    if(k>.02&&pxm<30.){ float q=max(2.5,pxm*.8); crv=crev(P,ca,k); cg=vec2(crev(P+vec2(q,0.),ca,k)-crv,crev(P+vec2(0.,q),ca,k)-crv)/q*5.5; crv*=smoothstep(.02,.16,k); cg*=smoothstep(.02,.16,k); float br=1.-.82*cov*smoothstep(.15,1.2,sn); crv*=br*smoothstep(30.,12.,pxm); cg*=br; } }
  vec3 firnc=mix(vec3(.335,.38,.415),vec3(.52,.56,.58),.35*nB.r+.5*str+.3*nA.b-.1);
  vec3 snowc=vec3(.78,.81,.845)*(.965+.07*nA.r); 
  vec3 alb=mix(rock,icec,ice); alb=mix(alb,firnc,firn*(1.-mor*.5)); float age=uWet; alb=mix(alb,mix(snowc,vec3(.69,.715,.73)*(.93+.12*nB.b),age),cov);
  alb=mix(alb,vec3(.035,.105,.17),clamp(crv,0.,1.)*ice*mix(.86,.34,cov));
  if(ice>.0){ dn-=cg*2.4*ice; float q=6.; float s1=texture(tLic,uv+vec2(q,0.)/uDim).r-str,s2=texture(tLic,uv+vec2(0.,q)/uDim).r-str; dn+=vec2(s1,s2)*.55*ice*(1.-cov*.85); }
  // Windrippel
  { float e=1.6; vec2 w=vec2(P.x*.8+P.y*.6,P.y*.8-P.x*.6)/vec2(170.,54.); float r0=texture(tNoise,w).r,r1=texture(tNoise,w+vec2(.8*e/170.,-.6*e/54.)*3.).r,r2=texture(tNoise,w+vec2(.6*e/170.,.8*e/54.)*3.).r; dn+=vec2(r1-r0,r2-r0)*.32*cov*smoothstep(12.,2.,pxm); }
  // --- Ansichten
  float ov=0.; vec3 oc=vec3(0.);
  if(ice>.0||uKind>0){ if(uMode==1){ oc=ramp(tRamp,c0.x/250.,0.); ov=1.; } else if(uMode==2){ oc=ramp(tRamp,pow(clamp(spd/80.,0.,1.),.5),1.); ov=1.; } else if(uMode==3){ oc=ramp(tRamp,(c1.w+6.)/8.,2.); ov=1.; } }
  if(ov>0.){ oc=pow(oc,vec3(2.2)); if(uMode==2)oc*=.72+.56*str; alb=mix(alb,oc,ice*.93*(1.-.3*crv)); cov*=1.-ice; }
  if(uZones>0.&&ice>.0&&uMode==0){ float ez=five(uEla,cS); vec3 zc=z>ez?vec3(.20,.50,1.):vec3(1.,.42,.12); alb=mix(alb,alb*mix(vec3(1.),zc*1.9,.55),ice*uZones); }
  // --- Beleuchtung (Sonnenstand fest)
  vec3 N=normalize(vec3(-(sl.x+dn.x),1.,-(sl.y+dn.y))); float nl=dot(N,uSun),sh=mix(aux.r,textureLod(tAux,uv,2.3).r,ice); if(uKind>0)sh=mix(sh,1.,.35);
  float so=max(cov,ice*.5); float dif=mix(max(nl,0.),max((nl+.10)/1.10,0.),so); float ao=aux.g*(1.-.35*clamp(-n4.z*-1.,0.,1.)); 
  if(bedView)ao*=mix(1.,.72,smoothstep(1.,8.,c0.x));
  vec3 amb=SKYC*(.36+.64*N.y)*ao+vec3(.20,.18,.15)*(1.-N.y)*.8; amb+=vec3(.17,.205,.26)*so*.42;
  if(bedView)sh*=mix(1.,.8,smoothstep(1.,8.,c0.x));
  amb*=1.+.22*uOver; vec3 col=alb*(SUNC*dif*sh*(1.-.24*uOver)+amb); 
  vec3 V=normalize(uCam-wp),Hh=normalize(V+uSun); float wet=ice*(1.-cov)*(1.-mor); float fr=pow(1.-max(dot(N,V),0.),4.);
  col+=(SUNC*sh*pow(max(dot(N,Hh),0.),60.)*.16+skyc(reflect(-V,N))*fr*.18)*wet;
  if(cov>.4&&pxm<2.5){ float g=texture(tNoise,P/5.3).a; float sp=pow(max(dot(N,Hh),0.),6.)*step(.985,fract(g*7.+dot(V.xz,vec2(9.,13.)))); col+=sp*sh*2.2*smoothstep(2.5,.3,pxm); }
  // --- Linien: Gleichgewichtslinie und Schneegrenze
  if(!bedView||uKind==1){ vec2 F=bs(uv); if(min(abs(F.x),abs(F.y))<120.){ vec2 D=lineDist(uv,F,pxm); float w=uLines.z,im=smoothstep(.8,3.,c0.x);
    float a=uLines.y*mix(1.,1.-im,uSame)*smoothstep(w+2.2,w+1.,D.x),b=smoothstep(w+.5,w-.7,D.x); col=mix(col,mix(vec3(.0,.035,.13),vec3(.0,.40,1.25),b),a);
    a=uLines.x*im*smoothstep(w+2.4,w+1.2,D.y); b=smoothstep(w+.5,w-.7,D.y); col=mix(col,mix(vec3(1.7),vec3(1.75,.045,.05),b),a); } }
  col=haze(col,wp); o=vec4(tone(col),1.); }`;

// 5) Unterseite des angehobenen Eiskörpers
const FS_BOT = GLSL_COMMON + GLSL_LIGHT + GLSL_CUT + `
in vec3 wp; in vec2 uv; in float vIce; out vec4 o; uniform sampler2D tNoise,tN;
void main(){ if(vIce<.6||cutd(uv,wp)>0.)discard; vec2 P=uv*uDim; float n=texture(tNoise,P/600.).b,m=texture(tNoise,P/70.).b; vec3 a=mix(vec3(.10,.23,.33),vec3(.30,.47,.56),n)*(.7+.5*m); o=vec4(tone(haze(a*1.15,wp)),1.); }`;

// 6) Schnittflächen und Blockseiten
const VS_CURT = GLSL_COMMON + GLSL_SURF + `
layout(location=0) in vec4 aQ; uniform mat4 uVP; uniform float uBase; out vec3 wp; out vec2 uv; out float s; flat out float side; out vec3 hh;   // aQ: x,z (m), Bogenlänge, oben/unten
void main(){ uv=aQ.xy/uDim; float ic; float g=hAt(clamp(uv,.0004,.9996),ic); float lo=uKind==1?g+uLift:uBase-ZR,hi=uKind==1?g+ic+uLift:g; float y=aQ.w>.5?hi:lo; s=aQ.z; hh=vec3(g,ic,y-(uKind==1?uLift:0.)); side=0.;
  wp=vec3(aQ.x,y+ZR,aQ.y)*.001; gl_Position=uVP*vec4(wp,1.); }`;
const FS_CURT = GLSL_COMMON + GLSL_LIGHT + GLSL_CUT + GLSL_RAMP + `
in vec3 wp; in vec2 uv; in float s; in vec3 hh; out vec4 o; uniform sampler2D tNoise,tC1,tRamp,tLutA; uniform int uKind,uMode,uSide; uniform float uEla[5];
void main(){ if(uSide==1&&cutd(uv,wp)>0.001)discard; float y=hh.z; vec3 dx=dFdx(wp),dy=dFdy(wp); vec3 N=normalize(cross(dx,dy)); if(dot(N,uCam-wp)<0.)N=-N;
  vec3 a; float px=length(dy)*1000.;
  if(uKind==1){ if(hh.y<.5)discard; float d=clamp((hh.x+hh.y-y)/max(hh.y,1.),0.,1.),dep=hh.x+hh.y-y; float n=texture(tNoise,vec2(s/900.,dep/160.)).b;
    a=mix(vec3(.66,.78,.86),vec3(.10,.33,.52),pow(d,.75)); a*=.9+.24*n;
    float k=pow(1.-d,1.7)*14.,l=abs(fract(k+.18*texture(tNoise,vec2(s/2500.,.3)).r)-.5)*2.; a*=1.-.20*smoothstep(.72,.97,l);          // Jahresschichten, nach unten ausgedünnt
    a=mix(a,vec3(.93,.95,.97),smoothstep(9.,3.,dep)*step(five_(uEla),y+ZR)); a=mix(a,vec3(.17,.14,.12),smoothstep(.955,1.,d)*.85);
    if(uMode==1)a=pow(ramp(tRamp,hh.y/250.,0.),vec3(2.2)); if(uMode==2){ float sp=length(texture(tC1,uv).xy)*(.35+.65*(1.-pow(d,4.))); a=pow(ramp(tRamp,pow(clamp(sp/80.,0.,1.),.5),1.),vec3(2.2)); }
  } else { float t=hh.x-y; vec2 q=vec2(s,y); float w=textureLod(tNoise,q/vec2(26000.,14000.),2.5).r*1100.+textureLod(tNoise,q/vec2(9000.,5200.)+.4,2.).r*170.; float f=(y+w+s*.13);
    float b1=texture(tNoise,vec2(s/26000.,f/2100.)).b,b2=texture(tNoise,vec2(s/11000.,f/560.)).b; a=mix(vec3(.115,.11,.107),vec3(.265,.25,.232),clamp((b1-.5)*2.2+(b2-.5)*1.1+.5,0.,1.)); a=mix(a,vec3(.44,.42,.39),smoothstep(.73,.80,b2)*.55); a*=.82+.36*texture(tNoise,q/210.).b;
    a=mix(vec3(.30,.275,.24)*(.7+.6*texture(tNoise,q/40.).b),a,smoothstep(3.,9.,t)); a*=mix(.55,1.,smoothstep(0.,420.,y+ZR-uBaseF)); }
  float l=max(dot(N,uSun),0.); vec3 c=a*(SUNC*(.34+l*.34)+SKYC*.55+vec3(.12)); o=vec4(tone(haze(c,wp)),1.); }`.replace('uniform float uEla[5];','uniform float uEla[5],uBaseF; float five_(float a[5]){ return a[2]; }');

const FS_SKY = GLSL_COMMON + GLSL_LIGHT + `in vec2 v; out vec4 o; uniform mat4 uIVP; void main(){ vec4 p=uIVP*vec4(v*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w-uCam); vec3 c=skyc(d); float g=smoothstep(.0,-.55,d.y); c=mix(c,vec3(.33,.42,.53),g*.85); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(pow(c,vec3(1./1.35))+(n-.5)/255.,1.); }`;

// 7) Schneefall
const VS_FALL = GLSL_COMMON + `layout(location=0) in vec3 aR; uniform mat4 uVP; uniform vec3 uCam,uTgt; uniform float uTime,uAmt,uBox,uDpr,uZs; out float a; out float soft;
void main(){ vec3 r=aR; float k=fract(r.x*17.3+r.y*31.7),v=.75+.5*fract(r.z*23.1); vec3 c=mix(uCam,uTgt,.42);
  vec3 dr=vec3(uTime*.022*v+sin(uTime*(.5+.5*k)+r.z*40.)*.008,-uTime*.105*v,uTime*.009+cos(uTime*(.45+.4*k)+r.x*40.)*.008);
  vec3 q=(fract(r+dr-c/uBox)-.5)*uBox+c; gl_Position=uVP*vec4(q,1.); float d=gl_Position.w; float s=uBox*(2.0+3.4*k)/max(d,.001); soft=smoothstep(5.,9.,s); gl_PointSize=clamp(s,2.,11.)*uDpr;
  a=clamp((uAmt*1.12-fract(r.y*91.7+r.z*13.3))/.12,0.,1.)*smoothstep(0.,uBox*.10,d)*smoothstep(uZs-120.,uZs+90.,q.y*1000.)*step(1.7,q.y); if(a<=.01)gl_Position=vec4(2.,2.,2.,1.); }`;
const FS_FALL = GLSL_HEAD + `in float a; in float soft; out vec4 o; void main(){ float r=length(gl_PointCoord-.5); vec3 c=mix(vec3(.50,.61,.75),vec3(1.),smoothstep(.46,.26,r)); o=vec4(c,a*mix(.95,.6,soft)*smoothstep(.5,mix(.34,.12,soft),r)); }`;
