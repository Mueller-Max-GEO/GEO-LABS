/* ============================================================================================
   f_land.js – Küstenebene: Ort, Verkehr, Hafen, Schiffe, Bäume, Trümmer; Schäden und treibende Gegenstände
   Alles, was mehrfach vorkommt, wird als Instanz gezeichnet (ein Zeichenbefehl je Bauart).
   ============================================================================================ */
const land=new THREE.Group(); world.add(land);
const mergeGeometries=BufferGeometryUtils.mergeGeometries;
let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;}; const rr=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)];
function mkCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function toTex(c,o={}){ const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; if(o.noflip) t.flipY=false; return t; }

/* ---------- Bildatlas für Gebäude und Fahrzeuge: 4 × 4 Felder ---------- */
const CELL={plaster:0,wood:1,slide:2,win:3,door:4,kawara:5,metal:6,concrete:7,apt:8,shop:9,school:10,gravel:11,glass:12,corr:13,vent:14,plain:15};
const ATLAS=(()=>{ const Q=LOWQ?128:256, [c,g]=mkCanvas(Q*4,Q*4); const k=Q/256;
  const cell=(n,fn)=>{ g.save(); g.translate((n%4)*Q,Math.floor(n/4)*Q); g.beginPath(); g.rect(0,0,Q,Q); g.clip(); g.scale(k,k); fn(); g.restore(); };
  const R=(x,y,w,h,f)=>{ g.fillStyle=f; g.fillRect(x,y,w,h); };
  const speck=(n,a)=>{ for(let i=0;i<n;i++){ const v=rnd()<0.5?0:255; R(rnd()*256,rnd()*256,1+rnd()*3,1+rnd()*3,`rgba(${v},${v},${v},${a*rnd()})`); } };
  const streak=(n,a)=>{ for(let i=0;i<n;i++){ const x=rnd()*256,h=20+rnd()*120; const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,`rgba(60,50,40,${a*rnd()})`); gr.addColorStop(1,'rgba(60,50,40,0)'); g.fillStyle=gr; g.save(); g.translate(0,rnd()*40); g.fillRect(x,0,2+rnd()*5,h); g.restore(); } };
  const pane=(x,y,w,h)=>{ R(x-5,y-5,w+10,h+10,'#8d8c88'); R(x-3,y-3,w+6,h+6,'#d9d8d2'); const gr=g.createLinearGradient(x,y,x+w*0.6,y+h); gr.addColorStop(0,'#7f9bb0'); gr.addColorStop(0.35,'#3b5063'); gr.addColorStop(1,'#1c2935'); g.fillStyle=gr; g.fillRect(x,y,w,h); g.fillStyle='rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x,y+h*0.55); g.lineTo(x+w*0.55,y); g.lineTo(x+w*0.8,y); g.lineTo(x,y+h*0.85); g.fill(); R(x,y+h+5,w+4,4,'rgba(0,0,0,.28)'); };
  const wallB=()=>{ R(0,0,256,256,'#efece5'); speck(500,0.06); streak(16,0.13); };
  cell(0,wallB);
  cell(1,()=>{ R(0,0,256,256,'#8a6a4c'); for(let x=0;x<256;x+=21){ R(x,0,20,256,`rgba(${rnd()<0.5?'30,18,8':'255,230,190'},${0.05+0.13*rnd()})`); R(x,0,2,256,'rgba(20,12,6,.55)'); } for(let i=0;i<200;i++) R(rnd()*256,rnd()*256,1.2,10+rnd()*50,'rgba(30,18,8,.14)'); streak(10,0.3); });
  cell(2,()=>{ wallB(); pane(30,40,96,186); pane(130,40,96,186); R(20,20,216,12,'#6a5f52'); R(20,232,216,8,'#a39c8e'); });
  cell(3,()=>{ wallB(); pane(62,66,62,96); pane(130,66,62,96); R(50,170,154,7,'#b7b1a4'); });
  cell(4,()=>{ wallB(); R(84,36,92,214,'#5d5145'); R(92,44,76,206,'#7a4f33'); for(let y=60;y<240;y+=26) R(92,y,76,2,'rgba(0,0,0,.35)'); R(150,140,8,24,'#d8c58a'); pane(194,90,44,60); R(70,26,120,10,'#6b6256'); });
  cell(5,()=>{ R(0,0,256,256,'#8c9096'); for(let y=0;y<256;y+=18){ for(let x=0;x<256;x+=16){ const gr=g.createLinearGradient(x,0,x+16,0); gr.addColorStop(0,'rgba(0,0,0,.50)'); gr.addColorStop(0.35,'rgba(255,255,255,.34)'); gr.addColorStop(1,'rgba(0,0,0,.42)'); g.fillStyle=gr; g.fillRect(x,y,16,18); R(x,y,16,18,`rgba(${rnd()<0.5?0:255},${rnd()<0.5?0:255},255,${0.07*rnd()})`); } R(0,y+15,256,3,'rgba(0,0,0,.55)'); } });
  cell(6,()=>{ R(0,0,256,256,'#a9b0b4'); for(let x=0;x<256;x+=16){ R(x,0,3,256,'rgba(255,255,255,.35)'); R(x+4,0,3,256,'rgba(0,0,0,.28)'); } streak(18,0.22); for(let i=0;i<12;i++){ g.fillStyle='rgba(130,70,30,.16)'; g.beginPath(); g.arc(rnd()*256,rnd()*256,6+rnd()*18,0,7); g.fill(); } });
  cell(7,()=>{ R(0,0,256,256,'#b1ada4'); speck(900,0.10); streak(22,0.22); for(let y=64;y<256;y+=64) R(0,y,256,1.5,'rgba(0,0,0,.22)'); for(let x=64;x<256;x+=64) R(x,0,1.5,256,'rgba(0,0,0,.16)'); });
  cell(8,()=>{ R(0,0,256,256,'#e2ddd1'); speck(200,0.06); R(14,24,228,200,'#58534b'); pane(26,46,96,150); pane(130,46,96,150); R(0,0,256,18,'#c9c3b5'); R(8,138,240,92,'rgba(236,232,224,.97)'); for(let x=14;x<246;x+=9) R(x,142,2,84,'rgba(0,0,0,.13)'); R(8,134,240,7,'#8f9293'); R(8,230,240,5,'rgba(0,0,0,.35)'); });
  cell(9,()=>{ R(0,0,256,256,'#dcd8d0'); R(0,0,256,56,'#fff'); R(0,18,256,20,'rgba(0,0,0,.0)'); pane(14,76,104,164); pane(126,76,116,164); R(20,150,90,80,'rgba(255,214,140,.35)'); R(130,150,104,80,'rgba(255,214,140,.28)'); });
  cell(10,()=>{ R(0,0,256,256,'#eeebe3'); streak(8,0.10); pane(16,60,68,112); pane(94,60,68,112); pane(172,60,68,112); R(0,196,256,6,'rgba(0,0,0,.12)'); R(0,0,256,8,'#cfcabd'); });
  cell(11,()=>{ R(0,0,256,256,'#8d8b86'); speck(2400,0.22); R(0,0,256,10,'#b9b6ae'); R(0,246,256,10,'#b9b6ae'); R(0,0,10,256,'#b9b6ae'); R(246,0,10,256,'#b9b6ae'); R(70,60,52,40,'#cfd2d2'); R(74,64,44,32,'#777'); R(150,150,40,40,'#c5c8c8'); });
  cell(12,()=>{ const gr=g.createLinearGradient(0,0,0,256); gr.addColorStop(0,'#6f8799'); gr.addColorStop(0.5,'#23303b'); gr.addColorStop(1,'#141b22'); g.fillStyle=gr; g.fillRect(0,0,256,256); });
  cell(13,()=>{ R(0,0,256,256,'#dadada'); for(let x=0;x<256;x+=14){ R(x,0,5,256,'rgba(0,0,0,.26)'); R(x+6,0,3,256,'rgba(255,255,255,.35)'); } R(0,0,256,8,'rgba(0,0,0,.4)'); R(0,248,256,8,'rgba(0,0,0,.4)'); R(0,0,6,256,'rgba(0,0,0,.4)'); R(250,0,6,256,'rgba(0,0,0,.4)'); });
  cell(14,()=>{ wallB(); R(98,90,60,46,'#6b6256'); for(let y=94;y<134;y+=8) R(102,y,52,3,'#2e2a25'); });
  cell(15,()=>{ R(0,0,256,256,'#fff'); });
  return toTex(c); })();

/* ---------- Baukasten: jede Fläche ist ein eigenes Viereck (dadurch kann ein Haus beim Einsturz in Platten zerfallen) ---------- */
function Kit(){ const P=[],N=[],UV=[],C=[],Pa=[],I=[]; const _c=new THREE.Color();
  const K={ quad(a,b,c,d,cell='plain',part=0,col=0xffffff,r){ const n=P.length/3, ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2], vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]; let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const l=Math.hypot(nx,ny,nz)||1; nx/=l;ny/=l;nz/=l;
      const id=CELL[cell], cx=id%4, cy=Math.floor(id/4), e=0.012, q=r||[0,0,1,1]; _c.set(col);
      [[a,q[0],q[1]],[b,q[2],q[1]],[c,q[2],q[3]],[d,q[0],q[3]]].forEach(([p,u,v])=>{ P.push(...p); N.push(nx,ny,nz); UV.push((cx+e+(1-2*e)*u)/4,1-(cy+1-e-(1-2*e)*v)/4); C.push(_c.r,_c.g,_c.b); Pa.push(part); }); I.push(n,n+1,n+2,n,n+2,n+3); return K; },
    /* Quader; Vorder-/Rückseite und Seiten in Felder geteilt. o: f,b,l,r = Feldliste, t = Dachfeld */
    box(x,y,z,w,h,d,o={}){ const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2, part=o.p||0, col=o.c??0xffffff, def=o.s||'plain';
      const face=(p0,p1,cells)=>{ const L=cells||[def]; L.forEach((ce,i)=>{ const a=i/L.length,b=(i+1)/L.length, l=(q)=>[p0[0]+(p1[0]-p0[0])*q,0,p0[1]+(p1[1]-p0[1])*q], A=l(a),B=l(b); K.quad([A[0],y,A[2]],[B[0],y,B[2]],[B[0],y+h,B[2]],[A[0],y+h,A[2]],ce,part,col); }); };
      face([x0,z1],[x1,z1],o.f); face([x1,z0],[x0,z0],o.b||o.f); face([x1,z1],[x1,z0],o.r); face([x0,z0],[x0,z1],o.l||o.r);
      K.quad([x0,y+h,z1],[x1,y+h,z1],[x1,y+h,z0],[x0,y+h,z0],o.t||def,o.tp??part,o.tc??col); return K; },
    /* Satteldach mit Überstand und Dicke (First entlang x) */
    gable(x,y,z,w,d,h,ov=0.03,cell='kawara',part=2,col=0xffffff,wall='vent'){ const X0=x-w/2-ov,X1=x+w/2+ov,Z=d/2+ov, e=-h*ov/(d/2), t=0.012; const n=Math.max(1,Math.round((w+2*ov)/0.16));
      for(let i=0;i<n;i++){ const a=X0+(X1-X0)*i/n,b=X0+(X1-X0)*(i+1)/n; K.quad([a,y+e+t,z+Z],[b,y+e+t,z+Z],[b,y+h+t,z],[a,y+h+t,z],cell,part,col); K.quad([b,y+e+t,z-Z],[a,y+e+t,z-Z],[a,y+h+t,z],[b,y+h+t,z],cell,part,col); }
      K.quad([X0,y+e,z+Z],[X1,y+e,z+Z],[X1,y+e+t,z+Z],[X0,y+e+t,z+Z],'plain',2,0x777777); K.quad([X1,y+e,z-Z],[X0,y+e,z-Z],[X0,y+e+t,z-Z],[X1,y+e+t,z-Z],'plain',2,0x777777);
      for(const [xx,s] of [[X1,1],[X0,-1]]){ const a=[xx,y+e,z+Z*s],b=[xx,y+e,z-Z*s]; K.quad(a,[xx,y+h,z],[xx,y+h+t,z],[xx,y+e+t,z+Z*s],'plain',2,0x888888); K.quad([xx,y+h,z],b,[xx,y+e+t,z-Z*s],[xx,y+h+t,z],'plain',2,0x888888); }
      const g0=x-w/2,g1=x+w/2; K.quad([g1,y,z+d/2],[g1,y,z-d/2],[g1,y+h,z],[g1,y+h,z],wall,1); K.quad([g0,y,z-d/2],[g0,y,z+d/2],[g0,y+h,z],[g0,y+h,z],wall,1);
      K.box(x,y+h+0.002,z,w+2*ov,0.018,0.022,{p:2,c:0x9a9a9a}); return K; },
    /* Walmdach */
    hip(x,y,z,w,d,h,ov=0.035,cell='kawara'){ const a=x-w/2-ov,b=x+w/2+ov,c=z-d/2-ov,e=z+d/2+ov,r=Math.max(0,(w-d)/2+0.02),t=0.012, A=[a,y+t,e],B=[b,y+t,e],C2=[b,y+t,c],D=[a,y+t,c],R0=[x-r,y+h,z],R1=[x+r,y+h,z];
      K.quad(A,B,R1,R0,cell,2); K.quad(C2,D,R0,R1,cell,2); K.quad(B,C2,R1,R1,cell,2); K.quad(D,A,R0,R0,cell,2);
      for(const [p,q] of [[A,B],[B,C2],[C2,D],[D,A]]) K.quad([p[0],y-0.004,p[2]],[q[0],y-0.004,q[2]],q,p,'plain',2,0x777777); K.box(x,y+h-0.008,z,2*r+0.03,0.018,0.022,{p:2,c:0x9a9a9a}); return K; },
    done(){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aPart',new THREE.Float32BufferAttribute(Pa,1)); g.setIndex(I); return g; } };
  return K; }

/* ---------- Bauarten ---------- */
const ST=0.112;                                              // Höhe eines Stockwerks
const TYPES={
  trad:()=>{ const K=Kit(); K.box(0,-0.02,0,0.34,0.032,0.28,{s:'concrete'}); K.box(0,0.012,0,0.32,ST,0.25,{p:1,f:['win','door','slide'],b:['win','plaster','win'],r:['wood','win']});
    K.hip(0,0.012+ST,0,0.32,0.25,0.055,0.045); K.box(-0.02,0.03+ST,0,0.22,ST*0.92,0.18,{p:1,f:['slide','win'],b:['win','win'],r:['plaster']}); K.gable(-0.02,0.03+ST*1.92,0,0.22,0.18,0.072,0.04); K.box(0.185,0.02,0.03,0.02,0.045,0.05,{c:0xc9cccb}); return K.done(); },
  modern:()=>{ const K=Kit(); K.box(0,-0.02,0,0.28,0.032,0.26,{s:'concrete'}); K.box(0,0.012,0,0.26,ST,0.24,{p:1,f:['slide','door'],b:['win','win'],r:['win','plaster']}); K.box(0,0.012+ST,0,0.26,ST,0.24,{p:1,f:['slide','win'],b:['win','plaster'],r:['plaster','win']});
    K.gable(0,0.012+2*ST,0,0.26,0.24,0.085,0.026,'metal'); K.box(-0.06,0.008+ST,0.145,0.14,0.05,0.05,{c:0xdddad2}); K.box(-0.12,0.01,0.165,0.008,ST,0.008,{c:0xaaa59a}); return K.done(); },
  low:()=>{ const K=Kit(); K.box(0,-0.02,0,0.38,0.032,0.25,{s:'concrete'}); K.box(0,0.012,0,0.36,ST*0.95,0.22,{p:1,f:['slide','slide','door'],b:['win','wood','win'],r:['wood']}); K.hip(0,0.012+ST*0.95,0,0.36,0.22,0.105,0.05); K.box(0.12,0.012+ST*0.95,0.0,0.03,0.12,0.03,{s:'concrete'}); return K.done(); },
  shop:()=>{ const K=Kit(); K.box(0,-0.02,0,0.40,0.03,0.30,{s:'concrete'}); K.box(0,0.01,0,0.38,0.14,0.28,{f:['shop','shop','shop'],b:['concrete'],r:['plaster','win'],t:'gravel'}); K.box(0,0.118,0.143,0.38,0.034,0.012,{p:2}); K.box(0.10,0.15,-0.05,0.07,0.035,0.05,{c:0xc8cbcb}); return K.done(); },
  apt:()=>{ const K=Kit(), F=5, h=0.104; K.box(0,-0.03,0,0.70,0.045,0.33,{s:'concrete'}); for(let i=0;i<F;i++){ const y=0.015+i*h; K.box(0,y,0,0.66,h,0.26,{p:1,f:Array(6).fill('apt'),b:['win','door','win','door','win','door'],r:['concrete','win']}); K.box(0,y+h-0.004,0.145,0.66,0.009,0.05,{s:'concrete'}); for(let k=0;k<=6;k++) K.box(-0.33+0.11*k,y,0.146,0.006,h,0.046,{c:0xd8d4ca}); K.box(0,y+h-0.004,-0.15,0.66,0.009,0.05,{s:'concrete'}); }
    K.box(0,0.015+F*h,0,0.68,0.02,0.28,{s:'concrete',t:'gravel'}); K.box(0.36,-0.02,-0.05,0.09,F*h+0.10,0.16,{s:'concrete',t:'gravel'}); K.box(-0.18,0.035+F*h,-0.02,0.10,0.055,0.08,{c:0xe7e9e8}); K.box(0.05,0.035+F*h,0.02,0.06,0.03,0.05,{c:0xc3c6c6}); return K.done(); },
  ware:()=>{ const K=Kit(); K.box(0,-0.02,0,0.86,0.03,0.50,{s:'concrete'}); K.box(0,0.01,0,0.82,0.19,0.46,{p:1,f:['corr','shop','corr','shop','corr'],b:['corr','corr','corr'],r:['corr','corr']}); K.gable(0,0.20,0,0.82,0.46,0.07,0.025,'metal',2,0xffffff,'corr'); return K.done(); },
  school:()=>{ const K=Kit(), h=0.115; K.box(0,-0.10,0,1.06,0.115,0.34,{s:'concrete'}); for(let i=0;i<3;i++){ const y=0.015+i*h; K.box(0,y,0,1.0,h,0.26,{f:Array(8).fill('school'),b:Array(8).fill('school'),r:['concrete','win']}); }
    K.box(0,0.015+3*h,0,1.02,0.022,0.28,{s:'concrete',t:'gravel'}); K.box(0,0.015,0.14,0.16,3*h+0.10,0.07,{c:0xf3efe6,f:['plaster']}); K.box(0,0.30+0.10,0.1765,0.075,0.075,0.004,{c:0x1f8f4d}); K.box(0,0.30+0.128,0.179,0.05,0.018,0.003,{}); K.box(0,0.30+0.112,0.179,0.018,0.05,0.003,{}); return K.done(); }
};
/* gemeinsames Material: Putz- und Dachfarbe je Haus, Schlammrand, Einsturz in Platten, Zittern beim Beben */
function cityMat(inst){ const m=new THREE.MeshStandardMaterial({map:ATLAS,vertexColors:true,roughness:0.82,metalness:0.0,side:THREE.DoubleSide}); m.defines={CINST:inst?1:0};
  m.onBeforeCompile=sh=>{ sh.uniforms.uTime=U.uTime; sh.uniforms.uShake=U.uShake; sh.uniforms.uN=U.uN;
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float aPart; uniform float uTime,uShake; varying vec3 vTint; varying vec2 vMd; varying vec3 vLp;
#if CINST==1
attribute vec3 iW; attribute vec3 iR; attribute vec2 iD;
#endif
vec3 h3(float n){ return fract(sin(vec3(n*12.99,n*78.23+1.7,n*37.72+4.1))*43758.5453)-0.5; }`)
    .replace('#include <begin_vertex>',`vec3 transformed=position; vTint=vec3(1.0); vMd=vec2(position.y,-1.0); vLp=position;
#if CINST==1
 vTint=aPart<0.5?vec3(1.0):(aPart<1.5?iW:iR); vMd.y=iD.y;
 { float c=iD.x; if(c>0.001){ vec3 r=h3(floor(float(gl_VertexID)/4.0)*0.137+1.0); vec3 r2=h3(float(gl_VertexID)*0.071+3.0); transformed.y=max(0.004,position.y*(1.0-0.86*c)+0.05*c*(r.y+0.5)); transformed.xz+=(r.xz*0.22+position.xz*0.35)*c; transformed+=r2*0.03*c; } }
 transformed.x+=sin(uTime*41.0+instanceMatrix[3].z*9.0)*uShake*(0.35+position.y*3.0);
#endif`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTint; varying vec2 vMd; varying vec3 vLp; uniform sampler2D uN;')
    .replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb*=vTint; { float n=texture2D(uN,vLp.xy*1.1+vLp.zz*0.7).r; diffuseColor.rgb*=0.86+0.26*n; diffuseColor.rgb*=0.72+0.28*smoothstep(0.0,0.06,vLp.y); float md=smoothstep(vMd.y+0.012,vMd.y-0.012,vMd.x+(n-0.5)*0.03)*step(0.0,vMd.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.115,0.085,0.052)*(0.7+0.7*n),md*0.74); }`); };
  m.customProgramCacheKey=()=>'city'+(inst?1:0); return m; }
const cityI=cityMat(true), cityS=cityMat(false);
function shadowy(o){ o.traverse(m=>{ if(m.isMesh){ m.castShadow=true; m.receiveShadow=true; } }); return o; }

/* ---------- Ortsplan ---------- */
const ROAD_X=8.75, RAIL_X=10.05, SIDE=[-1.45,0.32,2.28,5.30];               // Hauptstraße, Bahnlinie, Querstraßen (z)
const houses=[], cars=[], boats=[], treeInst=[];
const WALLC=['#F4F0E6','#EADFCB','#DDD8CC','#E9D7BC','#CFD6D8','#E4CFC0','#C9BFAE'], ROOFC=['#4C5661','#39424C','#5A616A','#7A3E33','#5B4A3C','#38536E','#6E5148','#2F3A40'];
function house(x,z,type,ry=0,sc=1){ const y=gRest(x,z); houses.push({x,z,y,ry,type,sc,w:new THREE.Color(type==='ware'?pick(['#C9D0D2','#B8C4C9','#D2CBB9']):pick(WALLC)),r:new THREE.Color(type==='shop'?pick(['#2E7D4F','#C23B2B','#2C62A8']):type==='ware'?pick(['#7E97A6','#8E5A4C']):pick(ROOFC)),dir:rnd()<0.5?1:-1}); }
const clearOf=(x,z,m)=>{ if(x<8.95&&Math.abs(z-chZ(x))<0.62+m) return false; for(const s of SIDE) if(Math.abs(z-s)<0.13+m) return false; for(const c of CONCRETE) if(Math.abs(x-c[0])<0.17+c[2]+m*0.4&&Math.abs(z-c[1])<c[3]+0.10+m) return false; return true; };
for(const c of CONCRETE) house(c[0],c[1],'apt',Math.PI/2);
for(const [rx,ry] of [[7.98,-1],[8.40,1],[9.10,-1],[9.70,1],[10.42,-1]]) for(let z=-1.22;z<=5.78;z+=0.375){ if(!clearOf(rx,z,0.12)||rnd()<0.07) continue; const near=Math.abs(rx-ROAD_X)<0.4; house(rx+rr(-0.03,0.03),z+rr(-0.025,0.025),near&&rnd()<0.22?'shop':pick(['trad','trad','modern','low','modern']),ry*Math.PI/2+rr(-0.05,0.05),rr(0.92,1.04)); }
for(const [x,z] of [[9.30,-2.35],[8.15,-3.35],[8.42,-3.62],[9.55,-4.35],[9.28,-4.62],[9.62,-4.75],[8.35,-5.35],[10.45,-2.9],[10.42,-3.4],[10.45,-5.2],[9.15,-1.95]]) if(clearOf(x,z,0.1)) house(x,z,pick(['trad','low','trad']),rr(-0.4,0.4)+(rnd()<0.5?Math.PI/2:0));
house(8.05,5.60,'ware',Math.PI/2,0.8); house(8.02,-2.15,'ware',Math.PI/2,0.9); house(8.32,3.10,'ware',0.08,0.62);
const wooden=t=>t==='trad'||t==='modern'||t==='low'||t==='shop';
const byType={}; for(const h of houses) (byType[h.type]||(byType[h.type]=[])).push(h);
for(const t in byType){ const L=byType[t], g=TYPES[t]().clone(); const im=new THREE.InstancedMesh(g,cityI,L.length), W=new Float32Array(L.length*3), Rr=new Float32Array(L.length*3), D=new Float32Array(L.length*2).fill(0);
  L.forEach((h,i)=>{ h.mesh=im; h.i=i; h.w.toArray(W,i*3); h.r.toArray(Rr,i*3); D[i*2+1]=-1; }); g.setAttribute('iW',new THREE.InstancedBufferAttribute(W,3)); g.setAttribute('iR',new THREE.InstancedBufferAttribute(Rr,3)); im.iD=new THREE.InstancedBufferAttribute(D,2); g.setAttribute('iD',im.iD);
  im.castShadow=im.receiveShadow=true; im.frustumCulled=false; land.add(im); }
const houseMeshes=[...new Set(houses.map(h=>h.mesh))];
const _M=new THREE.Matrix4(), _Q=new THREE.Quaternion(), _E=new THREE.Euler(), _S=new THREE.Vector3(), _P=new THREE.Vector3();
function setHouse(h,x,y,z,rx,ry,rz){ _E.set(rx,ry,rz,'YXZ'); _Q.setFromEuler(_E); _S.setScalar(h.sc); _P.set(x,y,z); _M.compose(_P,_Q,_S); h.mesh.setMatrixAt(h.i,_M); }
houses.forEach(h=>setHouse(h,h.x,h.y,h.z,0,h.ry,0));
/* höher gelegene Schule: Evakuierungsort */
const school=(()=>{ const m=new THREE.Mesh(TYPES.school(),cityS), x=11.52, z=0.9; m.position.set(x,gRest(x,z)+0.0,z); m.rotation.y=-Math.PI/2; m.userData={x,z}; shadowy(m); land.add(m); return m; })();

/* ---------- Bodenkarte der Küste (gemalt): Strand, Dünen, Reisfelder, Straßen, Grundstücke, Fundamente, Schatten am Boden ---------- */
{ const PX=LOWQ?120:236, W=Math.round(2*ZD*PX), H=Math.round((MAP.x1-MAP.x0)*PX), [c,g]=mkCanvas(W,H); const X=z=>(z+ZD)*PX, Y=x=>(x-MAP.x0)*PX;
  const rect=(x0,x1,z0,z1,f)=>{ g.fillStyle=f; g.fillRect(X(z0),Y(x0),(z1-z0)*PX,(x1-x0)*PX); };
  const blob=(n,x0,x1,z0,z1,cols,r0,r1,a)=>{ for(let i=0;i<n;i++){ const x=rr(x0,x1),z=rr(z0,z1),r=rr(r0,r1)*PX; const gr=g.createRadialGradient(X(z),Y(x),0,X(z),Y(x),r); const co=pick(cols); gr.addColorStop(0,co+Math.round(a*255*rr(0.5,1)).toString(16).padStart(2,'0')); gr.addColorStop(1,co+'00'); g.fillStyle=gr; g.fillRect(X(z)-r,Y(x)-r,2*r,2*r); } };
  const tufts=(n,x0,x1,z0,z1,cols,l,a)=>{ g.lineWidth=Math.max(1,PX*0.006); for(let i=0;i<n;i++){ const x=rr(x0,x1),z=rr(z0,z1); g.strokeStyle=pick(cols); g.globalAlpha=a*rr(0.4,1); g.beginPath(); g.moveTo(X(z),Y(x)); g.lineTo(X(z)+rr(-1,1)*l*PX,Y(x)-rr(0.3,1)*l*PX); g.stroke(); } g.globalAlpha=1; };
  const base=g.createLinearGradient(0,0,0,H); const st=(x,co)=>base.addColorStop(clamp((x-MAP.x0)/(MAP.x1-MAP.x0),0,1),co); st(6.2,'#A9A284'); st(6.8,'#C3B890'); st(7.0,'#D6C79C'); st(7.12,'#E3D5AC'); st(7.45,'#DDCB9F'); st(7.6,'#A8A070'); st(7.95,'#87905A'); st(8.3,'#86905A'); st(10.4,'#7F8C55'); st(10.65,'#5E6E3C'); st(11,'#46552E'); st(12,'#3E4C2A'); g.fillStyle=base; g.fillRect(0,0,W,H);
  blob(260,6.2,7.5,-6,6,['#F0E4C2','#B5A67E','#CDBB8C'],0.05,0.35,0.28); blob(200,7.5,8.0,-6,6,['#C9B98A','#66713F','#8D9258','#D8C99C'],0.04,0.22,0.5); blob(420,7.9,10.7,-6,6,['#6F7C45','#9AA066','#A79A6A','#5F6E3C'],0.08,0.4,0.33); blob(420,10.6,12,-6,6,['#2F3B20','#5A6A38','#6B5D3E','#38472A'],0.05,0.3,0.5);
  tufts(LOWQ?1500:5200,7.42,8.0,-6,6,['#5F6B38','#8B9253','#B9AE76'],0.035,0.8); tufts(LOWQ?1500:4200,7.9,10.7,-6,6,['#566432','#8F9A58','#A8A56C'],0.022,0.55);
  /* Spülsaum */
  g.strokeStyle='rgba(120,100,66,.35)'; for(let k=0;k<4;k++){ g.lineWidth=PX*0.008; g.beginPath(); for(let z=-6;z<=6;z+=0.05){ const x=7.03+0.05*k+0.03*Math.sin(z*2.3+k)+0.014*Math.sin(z*9+k*2); z===-6?g.moveTo(X(z),Y(x)):g.lineTo(X(z),Y(x)); } g.stroke(); }
  /* Reisfelder im Norden */
  for(let zi=0;zi<9;zi++)for(let xi=0;xi<5;xi++){ const z0=-5.95+zi*0.50, x0=8.02+xi*0.52+(xi>=2?0.2:0), x1=x0+0.47, z1=z0+0.46; if(x1>10.72||z1>-1.6||(x0<ROAD_X+0.2&&x1>ROAD_X-0.2)||(x0<RAIL_X+0.18&&x1>RAIL_X-0.18)) continue; if(houses.some(h=>h.x>x0-0.2&&h.x<x1+0.2&&h.z>z0-0.2&&h.z<z1+0.2)) continue;
    rect(x0-0.02,x1+0.02,z0-0.02,z1+0.02,'#A89B6C'); const wet=rnd()<0.42; const co=wet?pick(['#5F7468','#66786A','#58705F']):pick(['#7F9A48','#8FA654','#A6AC5E','#6E8B42','#B7AA62']); rect(x0,x1,z0,z1,co);
    g.save(); g.beginPath(); g.rect(X(z0),Y(x0),(z1-z0)*PX,(x1-x0)*PX); g.clip(); const n=22, vert=rnd()<0.5; g.strokeStyle=wet?'rgba(130,160,80,.75)':'rgba(40,60,15,.33)'; g.lineWidth=PX*0.007; g.setLineDash(wet?[PX*0.012,PX*0.014]:[]); for(let i=0;i<n;i++){ g.beginPath(); if(vert){ const z=z0+(z1-z0)*(i+0.5)/n; g.moveTo(X(z),Y(x0)); g.lineTo(X(z),Y(x1)); } else { const x=x0+(x1-x0)*(i+0.5)/n; g.moveTo(X(z0),Y(x)); g.lineTo(X(z1),Y(x)); } g.stroke(); } g.setLineDash([]); g.restore(); blob(4,x0,x1,z0,z1,['#4F6030','#C2B878'],0.05,0.18,0.3); }
  /* bebaute Fläche: Kies, Höfe, Gärten */
  rect(7.78,10.66,-1.62,5.98,'#9C9680'); blob(300,7.78,10.66,-1.6,5.95,['#B3AB92','#868069','#7E8A56','#A79F88'],0.06,0.28,0.45);
  for(const h of houses){ const big=h.type==='apt'?[0.62,1.0]:h.type==='ware'?[0.72,1.05]:[0.37,0.36]; g.save(); g.translate(X(h.z),Y(h.x)); g.rotate(h.ry); const w=big[0]*PX*h.sc, d=big[1]*PX*h.sc; g.fillStyle=h.type==='apt'||h.type==='ware'?'#8B8984':pick(['#A9A58F','#B5AF9C','#8E9A62','#A39B84']); g.fillRect(-w/2,-d/2,w,d); if(wooden(h.type)&&rnd()<0.7){ g.strokeStyle=pick(['#4F6234','#8A8578','#5E6E3E']); g.lineWidth=PX*0.018; g.strokeRect(-w/2+2,-d/2+2,w-4,d-4); } g.restore(); }
  /* Flussmündung: gemauerte Ufer, Kai */
  for(const s of [-1,1]){ g.beginPath(); for(let x=6.9;x<=8.75;x+=0.03){ const z=chZ(x)+s*(CH_W*(1-0.35*sstep(7.6,CH_X1,x))+0.27); x===6.9?g.moveTo(X(z),Y(x)):g.lineTo(X(z),Y(x)); } g.lineWidth=PX*0.24; g.strokeStyle='#A5A299'; g.stroke(); g.lineWidth=PX*0.012; g.strokeStyle='rgba(60,58,52,.6)'; g.stroke(); }
  g.beginPath(); for(let x=6.2;x<=8.62;x+=0.03){ const z=chZ(x); x===6.2?g.moveTo(X(z),Y(x)):g.lineTo(X(z),Y(x)); } g.lineWidth=PX*0.80; g.strokeStyle='#5E6656'; g.stroke();
  /* Straßen */
  const road=(x0,x1,z0,z1,w,along)=>{ rect(x0,x1,z0,z1,'#B9B5AA'); const e=w*0.13; if(along==='z') rect(x0+e,x1-e,z0,z1,'#4C4F52'); else rect(x0,x1,z0+e,z1-e,'#54575A'); };
  for(const z of SIDE) road(7.86,10.62,z-0.10,z+0.10,0.20,'x'); road(7.80,7.96,-1.6,3.0,0.16,'z'); road(ROAD_X-0.17,ROAD_X+0.17,-6,6,0.34,'z'); for(const z of SIDE) rect(ROAD_X-0.17,ROAD_X+0.17,z-0.074,z+0.074,'#4C4F52');
  g.fillStyle='#E8E6DC'; for(let z=-6;z<6;z+=0.17) if(!SIDE.some(s=>Math.abs(z+0.05-s)<0.16)) g.fillRect(X(z),Y(ROAD_X)-PX*0.005,PX*0.09,PX*0.010); for(const e of [-0.112,0.112]) rect(ROAD_X+e-0.004,ROAD_X+e+0.004,-6,6,'rgba(235,233,222,.85)');
  for(const s of SIDE) for(const e of [-0.13,0.13]) for(let k=-4;k<=4;k++) rect(ROAD_X+k*0.024-0.007,ROAD_X+k*0.024+0.007,s+e-0.022,s+e+0.022,'#E8E6DC');
  blob(260,ROAD_X-0.12,ROAD_X+0.12,-6,6,['#2F3234','#6A6D70'],0.03,0.14,0.35);
  /* Bahnlinie, Hafenplatz, Schulhof */
  rect(RAIL_X-0.13,RAIL_X+0.13,-6,6,'#8B8375'); blob(1400,RAIL_X-0.12,RAIL_X+0.12,-6,6,['#B3AB9B','#5E574C'],0.006,0.018,0.8);
  rect(7.80,8.30,2.62,3.32,'#8F8D87'); rect(7.62,8.28,4.72,5.2,'#8F8D87'); g.fillStyle='#E4E2D8'; for(let i=0;i<8;i++){ g.fillRect(X(2.68+i*0.08),Y(8.10),PX*0.008,PX*0.16); }
  rect(11.02,11.30,0.30,1.55,'#C2AE84'); g.strokeStyle='rgba(255,255,255,.7)'; g.lineWidth=PX*0.008; g.beginPath(); g.ellipse(X(0.92),Y(11.16),PX*0.45,PX*0.10,0,0,7); g.stroke(); rect(10.62,11.05,0.60,0.70,'#8E8B84');
  /* Fundamente mit weichem Schatten: bleiben sichtbar, wenn das Haus weggeschwemmt ist */
  g.shadowColor='rgba(16,14,10,.75)'; g.shadowBlur=PX*0.075; const foot={trad:[0.34,0.28],modern:[0.28,0.26],low:[0.38,0.25],shop:[0.40,0.30],apt:[0.70,0.33],ware:[0.86,0.50]};
  for(let k=0;k<2;k++) for(const h of houses){ const f=foot[h.type]; g.save(); g.translate(X(h.z),Y(h.x)); g.rotate(h.ry); g.fillStyle='#A8A59C'; const w=f[1]*PX*h.sc, d=f[0]*PX*h.sc; g.fillRect(-w/2,-d/2,w,d); if(k&&wooden(h.type)){ g.shadowColor='transparent'; g.strokeStyle='#D0CCC1'; g.lineWidth=PX*0.012; g.strokeRect(-w/2,-d/2,w,d); g.beginPath(); g.moveTo(0,-d/2); g.lineTo(0,d/2); g.moveTo(-w/2,d*0.1); g.lineTo(w/2,d*0.1); g.stroke(); } g.restore(); }
  g.save(); g.fillStyle='#A8A59C'; g.fillRect(X(0.9-0.53),Y(11.52-0.17),1.06*PX,0.34*PX); g.restore(); g.shadowColor='transparent';
  const t=toTex(c,{noflip:true}); t.anisotropy=LOWQ?4:12; U.uMap.value=t; }

/* ---------- Bahnlinie, Strommasten ---------- */
const NSEG=26, railG=(()=>{ const K=Kit(), L=2*ZD/NSEG; K.box(0,-0.01,0,0.22,0.018,L-0.004,{s:'gravel',c:0xb8ad9b}); for(let s=0;s<6;s++) K.box(0,0.008,-L/2+(s+0.5)*L/6,0.17,0.011,0.026,{s:'wood',c:0x9a8a78}); for(const o of [-0.05,0.05]) K.box(o,0.019,0,0.009,0.013,L-0.002,{c:0x7d7068}); return K.done(); })();
function instOf(geo,list,o={}){ const g=geo.clone(), n=list.length, W=new Float32Array(n*3).fill(1), R=new Float32Array(n*3).fill(1), D=new Float32Array(n*2); for(let i=0;i<n;i++){ D[i*2+1]=-1; if(list[i].w) list[i].w.toArray(W,i*3); } g.setAttribute('iW',new THREE.InstancedBufferAttribute(W,3)); g.setAttribute('iR',new THREE.InstancedBufferAttribute(R,3)); const im=new THREE.InstancedMesh(g,cityI,n); im.iD=new THREE.InstancedBufferAttribute(D,2); g.setAttribute('iD',im.iD); im.castShadow=o.shadow!==false; im.receiveShadow=true; im.frustumCulled=false; list.forEach((e,i)=>{e.mesh=im;e.i=i;}); land.add(im); return im; }
const setInst=(e,x,y,z,rx,ry,rz,s=1)=>{ _E.set(rx,ry,rz,'YXZ'); _Q.setFromEuler(_E); _S.setScalar(s); _P.set(x,y,z); _M.compose(_P,_Q,_S); e.mesh.setMatrixAt(e.i,_M); };
const railSegs=[]; for(let i=0;i<NSEG;i++){ const z=-ZD+(i+0.5)*2*ZD/NSEG; railSegs.push({x:RAIL_X,z,y:gRest(RAIL_X,z)+0.004,dir:rnd()<0.5?1:-1}); } instOf(railG,railSegs); railSegs.forEach(o=>setInst(o,o.x,o.y,o.z,0,0,0));
const poleG=(()=>{ const K=Kit(); K.box(0,0,0,0.013,0.42,0.013,{s:'concrete',c:0xd0ccc4}); K.box(0,0.375,0,0.008,0.008,0.13,{c:0x555555}); K.box(0,0.335,0,0.008,0.008,0.10,{c:0x555555}); K.box(0.012,0.28,0,0.022,0.035,0.022,{c:0x8d9295}); return K.done(); })();
const poles=[]; for(let z=-5.75;z<=5.8;z+=0.72){ const x=ROAD_X+0.205; poles.push({x,z,y:gRest(x,z),dmg:0}); } instOf(poleG,poles); poles.forEach(o=>setInst(o,o.x,o.y,o.z,0,0,0));
const wire=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x1d2124,transparent:true,opacity:0.6})); land.add(wire); let wireKey='', shadowKey=null;
function updateWires(){ const pts=[]; for(let i=0;i<poles.length-1;i++){ const a=poles[i],b=poles[i+1]; if(a.dmg>0.2||b.dmg>0.2) continue; for(const [h,off] of [[0.383,-0.06],[0.383,0.06],[0.343,-0.045]]){ let p=null; for(let s=0;s<=7;s++){ const u=s/7, q=new THREE.Vector3(a.x,lerp(a.y,b.y,u)+h-0.035*4*u*(1-u),lerp(a.z,b.z,u)); if(p) pts.push(p,q); p=q; } } } for(const p of []) p; wire.geometry.dispose(); wire.geometry=new THREE.BufferGeometry().setFromPoints(pts); }

/* ---------- Autos: drei Bauformen aus Seitenprofilen ---------- */
function carGeo(kind){ const K=Kit(), L=kind==='truck'?0.21:kind==='van'?0.155:0.175, B=0.072, y0=0.016; const prof=kind==='van'?[[-0.5,0.02],[-0.5,0.05],[-0.46,0.088],[0.34,0.088],[0.47,0.05],[0.5,0.02]]:kind==='truck'?[[-0.5,0.03],[-0.5,0.05],[0.12,0.05],[0.12,0.092],[0.40,0.092],[0.5,0.05],[0.5,0.02]]:[[-0.5,0.022],[-0.5,0.052],[-0.36,0.056],[-0.20,0.085],[0.12,0.085],[0.28,0.055],[0.48,0.046],[0.5,0.022]];
  const p=prof.map(([a,b])=>[a*L,b]); for(let i=0;i<p.length-1;i++){ const [z0,h0]=p[i],[z1,h1]=p[i+1]; const steep=Math.abs(h1-h0)>0.02&&h0>0.04||(kind==='truck'&&i===4); K.quad([B/2,h0,z0],[B/2,h1,z1],[-B/2,h1,z1],[-B/2,h0,z0],steep?'glass':'plain',steep?0:1,steep?0xffffff:0xffffff); }
  for(const s of [1,-1]){ for(let i=0;i<p.length-1;i++){ const [z0,h0]=p[i],[z1,h1]=p[i+1]; if(Math.abs(z1-z0)<1e-4) continue; const a=[s*B/2,y0,z0],b=[s*B/2,y0,z1],c=[s*B/2,h1,z1],d=[s*B/2,h0,z0]; s>0?K.quad(b,a,d,c,'plain',1):K.quad(a,b,c,d,'plain',1); }
    const top=Math.max(...p.map(q=>q[1])), wz0=kind==='truck'?0.15*L:kind==='van'?-0.42*L:-0.27*L, wz1=kind==='truck'?0.38*L:kind==='van'?0.36*L:0.19*L, sx=s*(B/2+0.0008); const a=[sx,0.057,wz0],b=[sx,0.057,wz1],c=[sx,top-0.006,wz1-0.012],d=[sx,top-0.006,wz0+0.012]; s>0?K.quad(b,a,d,c,'glass'):K.quad(a,b,c,d,'glass'); }
  for(const s of [1,-1]) for(const zz of [-0.31,0.31]) { const n=8, r=0.0165, cx=s*(B/2-0.002), cz=zz*L; for(let i=0;i<n;i++){ const a0=i/n*6.2832,a1=(i+1)/n*6.2832, q=(a,x)=>[x,r+Math.sin(a)*r,cz+Math.cos(a)*r]; K.quad(q(a0,cx-0.008),q(a1,cx-0.008),q(a1,cx+0.008),q(a0,cx+0.008),'plain',0,0x15171a); if(i%2===0) K.quad([cx+0.0085*s,r,cz],q(a0,cx+0.0085*s),q(a1,cx+0.0085*s),q(a1+0.785,cx+0.0085*s),'plain',0,0x3a3d40); } }
  K.quad([-B/2+0.006,0.034,L/2+0.001],[-B/2+0.022,0.034,L/2+0.001],[-B/2+0.022,0.043,L/2+0.001],[-B/2+0.006,0.043,L/2+0.001],'plain',0,0xfff6d8); K.quad([B/2-0.022,0.034,L/2+0.001],[B/2-0.006,0.034,L/2+0.001],[B/2-0.006,0.043,L/2+0.001],[B/2-0.022,0.043,L/2+0.001],'plain',0,0xfff6d8); if(kind==='truck') K.box(0,0.05,-0.19*L,B,0.012,0.60*L,{c:0x8d9194}); return K.done(); }
const CARC=['#F2F2F0','#D9DCDD','#2D3A4A','#A32A22','#8F989F','#1D2023','#2F62A0','#C8B87A'];
{ const lots=[]; for(let i=0;i<20;i++){ const s=i%2; lots.push([ROAD_X+(s?0.055:-0.055),-5.7+i*0.585+rr(-0.1,0.1),s?0:Math.PI]); } for(let i=0;i<8;i++) lots.push([8.16+rr(-0.01,0.01),2.72+i*0.08*1.0,Math.PI/2+rr(-0.04,0.04)]); for(const h of houses) if(wooden(h.type)&&rnd()<0.20) lots.push([h.x+Math.sin(h.ry)*0.0+rr(-0.02,0.02),h.z+0.205,Math.PI/2+rr(-0.1,0.1)]); for(let i=0;i<4;i++) lots.push([7.75+i*0.11,4.98+rr(-0.03,0.03),rr(0,3)]);
  for(const [x,z,ry] of lots){ if(x<8.6&&Math.abs(z-chZ(x))<0.6) continue; cars.push({x,z,ry,kind:pick(['sedan','sedan','van','truck']),w:new THREE.Color(pick(CARC)),dir:rnd()<0.5?1:-1}); }
  for(const k of ['sedan','van','truck']) instOf(carGeo(k),cars.filter(c=>c.kind===k)); cars.forEach(o=>setInst(o,o.x,gRest(o.x,o.z)+0.004,o.z,0,o.ry,0)); }
const carMeshes=[...new Set(cars.map(c=>c.mesh))];

/* ---------- Schiffe: Rumpf aus Spanten ---------- */
function hull(K,L,B,D,H,{bow=0.34,stern=0.80,col=0xf2f2ee,low=0x8e2f24,stripe=0x2c62a8,rake=0.10}={}){ const n=14, st=[]; for(let i=0;i<=n;i++){ const s=i/n, z=(s-0.5)*L, f=s>1-bow?Math.sqrt(Math.max(0,1-((s-(1-bow))/bow)**2)):(s<0.12?stern+(1-stern)*s/0.12:1), sh=H*(1+0.42*s*s*s+0.10*(1-s)*(1-s)); st.push({z:z+rake*L*Math.max(0,s-0.8)*0.6,b:B/2*Math.max(0.03,f),k:-D*(s>0.86?1-(s-0.86)/0.14*0.75:1),y:sh}); }
  const W=0.004; for(let i=0;i<n;i++){ const a=st[i],b=st[i+1]; for(const s of [1,-1]){ const q=(p,t,y)=>[s*p.b*t,y,p.z]; const F=(p0,p1,p2,p3,c)=>s>0?K.quad(p1,p0,p3,p2,'plain',0,c):K.quad(p0,p1,p2,p3,'plain',0,c); F(q(a,0.25,a.k),q(b,0.25,b.k),q(b,0.86,W),q(a,0.86,W),low); F(q(a,0.86,W),q(b,0.86,W),q(b,0.97,b.y*0.66),q(a,0.97,a.y*0.66),col); F(q(a,0.97,a.y*0.66),q(b,0.97,b.y*0.66),q(b,1,b.y),q(a,1,a.y),stripe); }
    K.quad([a.b*0.96,a.y-H*0.16,a.z],[-a.b*0.96,a.y-H*0.16,a.z],[-b.b*0.96,b.y-H*0.16,b.z],[b.b*0.96,b.y-H*0.16,b.z],'wood',0,0xc9b79a); }
  const a=st[0]; K.quad([-a.b,a.k*0.4,a.z],[a.b,a.k*0.4,a.z],[a.b,a.y,a.z],[-a.b,a.y,a.z],'plain',0,col); return st; }
function fisher(col,stripe){ const K=Kit(); hull(K,0.44,0.125,0.035,0.055,{col,stripe}); K.box(0,0.045,-0.05,0.078,0.070,0.11,{c:0xf4f3ee,f:['win'],r:['win','win']}); K.box(0,0.115,-0.05,0.092,0.007,0.125,{c:stripe}); K.box(0,0.045,-0.155,0.07,0.024,0.06,{c:0x9db4bd}); K.box(0,0.12,-0.02,0.006,0.13,0.006,{c:0x777777}); K.box(0,0.225,0.03,0.004,0.004,0.12,{c:0x777777}); K.box(0,0.05,0.13,0.005,0.075,0.005,{c:0x777777}); for(let i=0;i<4;i++) K.box((i%2?1:-1)*0.036,0.13,-0.09+i*0.045,0.011,0.013,0.011,{c:0xfff3c4}); for(const s of [-1,1]) for(let i=0;i<3;i++) K.box(s*0.064,0.018,-0.12+i*0.1,0.012,0.022,0.022,{c:0x17191b}); return K.done(); }
function freighter(){ const K=Kit(); hull(K,1.25,0.215,0.06,0.075,{bow:0.20,stern:0.92,col:0x1f3f63,low:0x9c2f25,stripe:0x27507d,rake:0.12}); const CC=[0xb5402f,0x2f6fa8,0x3f8a58,0xd8a53a,0xc9c9c4,0x7a4a8c,0xd06a2f]; for(let i=0;i<9;i++) for(let j=0;j<3;j++){ const h=2+((i*7+j*5)%3>0?1:0)+(i>1&&i<7?1:0); for(let k=0;k<h;k++) K.box((j-1)*0.062,0.066+k*0.031,-0.32+i*0.092,0.058,0.030,0.086,{s:'corr',c:CC[(i*3+j*5+k*2)%7]}); }
  K.box(0,0.06,-0.47,0.17,0.20,0.075,{c:0xf2f1ec,f:['school'],r:['win']}); K.box(0,0.25,-0.468,0.215,0.03,0.05,{c:0xffffff,s:'glass',t:'plain'}); K.box(0,0.06,-0.555,0.06,0.23,0.055,{c:0x27507d}); K.box(0,0.29,-0.47,0.006,0.07,0.006,{c:0x888888}); return K.done(); }
function ferry(){ const K=Kit(); hull(K,0.86,0.20,0.05,0.065,{bow:0.26,stern:0.95,col:0xf5f5f2,low:0x20507a,stripe:0xffffff}); K.box(0,0.055,-0.04,0.185,0.055,0.66,{c:0xf7f7f4,f:['school'],r:Array(7).fill('school')}); K.box(0,0.11,-0.06,0.165,0.045,0.54,{c:0xf7f7f4,f:['school'],r:Array(6).fill('school')}); K.box(0,0.155,0.13,0.17,0.035,0.09,{c:0xf7f7f4,s:'win',t:'plain'}); K.box(0,0.155,-0.17,0.06,0.075,0.08,{c:0x2c62a8}); for(const s of [-1,1]) for(let i=0;i<4;i++) K.box(s*0.086,0.16,-0.24+i*0.09,0.014,0.018,0.05,{c:0xe8742c}); K.box(0,0.19,0.13,0.005,0.07,0.005,{c:0x888888}); return K.done(); }
for(const [x,dz,ry,c,s] of [[7.00,-0.20,0.10,0xf4f4f0,0x2c62a8],[7.52,-0.20,-0.08,0xf4f4f0,0x2e7d5f],[7.92,0.08,0.12,0xeef2f4,0xb3261e],[6.52,0.14,0.30,0xf4f4f0,0x2c62a8],[7.28,0.20,3.05,0xf0ede2,0x334a5e]]){ const z=chZ(x)+dz, g=new THREE.Mesh(fisher(c,s),cityS); g.rotation.order='YXZ'; g.rotation.y=Math.PI/2+ry; g.position.set(x,0,z); g.userData={x,z,ry:g.rotation.y}; shadowy(g); land.add(g); boats.push(g); }
/* Schiffe auf dem offenen Meer: Der Tsunami hebt sie nur kurz an – sie bleiben unbeschädigt */
const seaBoats=[]; for(const [x,z,ry,sc,geo] of [[-11.2,1.6,-0.20,1.15,freighter()],[-5.9,3.3,2.7,1.0,ferry()],[-2.6,-0.4,-1.25,1.5,fisher(0xf4f4f0,0xb3261e)]]){ const g=new THREE.Mesh(geo,cityS); g.rotation.order='YXZ'; g.scale.setScalar(sc); g.position.set(x,0,z); g.userData={x,z,ry:ry+Math.PI/2,sc,len:0.35*sc}; land.add(g); seaBoats.push(g); }
function updateSeaBoats(){ for(const g of seaBoats){ const u=g.userData, e=u.len, c=Math.cos(u.ry), s=Math.sin(u.ry); const h=waterAt(u.x,u.z)[0], f=waterAt(u.x+s*e,u.z+c*e)[0], b=waterAt(u.x-s*e,u.z-c*e)[0], r=waterAt(u.x+c*0.12,u.z-s*0.12)[0], l=waterAt(u.x-c*0.12,u.z+s*0.12)[0]; const t=U.uTime.value;
  g.position.set(u.x,(h*2+f+b)/4+0.006*Math.sin(t*0.9+u.x),u.z); g.rotation.set(-Math.atan2(f-b,2*e)+0.012*Math.sin(t*0.8+u.z),u.ry,Math.atan2(r-l,0.24)*0.8+0.02*Math.sin(t*0.6+u.x)); } }

/* ---------- Hafen: Mole mit Tetrapoden und Leuchtfeuer, Kaimauern ---------- */
{ const K=Kit(); let p=null; for(let x=7.02;x>=5.78;x-=0.155){ const z=4.93-0.10*Math.sin((7.0-x)*1.4); K.box(x,-0.42,z,0.158,0.485,0.11,{s:'concrete'}); K.box(x,0.063,z+0.045,0.158,0.028,0.02,{s:'concrete'}); p=[x,z]; } K.box(p[0],0.06,p[1],0.045,0.04,0.045,{s:'concrete'}); for(let i=0;i<5;i++) K.box(p[0],0.10+i*0.032,p[1],0.036-i*0.003,0.033,0.036-i*0.003,{c:i%2?0xffffff:0xc7352b}); K.box(p[0],0.26,p[1],0.022,0.022,0.022,{c:0xfff1b0}); K.box(p[0],0.282,p[1],0.03,0.007,0.03,{c:0xc7352b});
  for(const s of [-1,1]) for(let x=6.98;x<8.55;x+=0.12){ const w=CH_W*(1-0.35*sstep(7.6,CH_X1,x))+0.11, z0=chZ(x)+s*w; K.box(x+0.06,-0.16,z0,0.122,0.185+0.02*sstep(7.0,8.0,x),0.05,{s:'concrete'}); if(Math.round(x*100)%24<12) K.box(x+0.06,0.03,z0,0.016,0.03,0.016,{c:0x2b2f33}); }
  const m=new THREE.Mesh(K.done(),cityS); shadowy(m); land.add(m);
  const leg=new THREE.CylinderGeometry(0.010,0.017,0.052,7).translate(0,0.026,0), T=[]; for(const d of [[0,1,0],[0.94,-0.33,0],[-0.47,-0.33,0.816],[-0.47,-0.33,-0.816]]) T.push(leg.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,new THREE.Vector3(...d)))); const tg=mergeGeometries(T), n=LOWQ?60:150, im=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({color:0xA7A49B,roughness:0.95}),n);
  for(let i=0;i<n;i++){ const x=rr(5.72,6.95), z=4.93-0.10*Math.sin((7.0-x)*1.4)+0.085+rr(0,0.10), y=-0.045+0.085*(1-(z-4.98)/0.14)*rnd(); _E.set(rr(0,6),rr(0,6),rr(0,6)); _Q.setFromEuler(_E); _S.setScalar(rr(0.8,1.1)); _P.set(x,y,z); _M.compose(_P,_Q,_S); im.setMatrixAt(i,_M); } shadowy(im); im.frustumCulled=false; land.add(im); }

/* ---------- Bäume: Kronen aus Zweigbüscheln (Blattbilder), Stämme, Wind ---------- */
const leafTex=(()=>{ const Q=LOWQ?128:256, [c,g]=mkCanvas(Q*2,Q); const k=Q/256; g.scale(k,k);
  for(let i=0;i<620;i++){ const a=rnd()*6.283, r=Math.sqrt(rnd())*112, x=128+Math.cos(a)*r, y=128+Math.sin(a)*r*0.78, l=16+rnd()*20, an=-Math.PI/2+(x-128)/110+rr(-0.8,0.8), v=Math.floor(80+rnd()*150); g.strokeStyle=`rgb(${v+30},${v+30},${v+30})`; g.lineWidth=2.0+rnd()*2.0; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l); g.stroke(); }
  g.save(); g.beginPath(); g.rect(256,0,256,256); g.clip(); for(let i=0;i<900;i++){ const a=rnd()*6.283, r=Math.pow(rnd(),0.62)*108, x=384+Math.cos(a)*r, y=128+Math.sin(a)*r, v=Math.floor(95+rnd()*160-(y-128)*0.25); g.fillStyle=`rgb(${v},${v},${v})`; g.save(); g.translate(x,y); g.rotate(rnd()*6.3); g.beginPath(); g.ellipse(0,0,5+rnd()*6,2.6+rnd()*3,0,0,7); g.fill(); g.restore(); } g.restore();
  const t=toTex(c); t.anisotropy=4; return t; })();
function treeGeo(kind){ const P=[],N=[],UV=[],C=[],I=[]; const pine=kind==='p', n=LOWQ?9:(kind==='p'?18:16), H=pine?0.40:0.34; const card=(cx,cy,cz,s,ang,tilt,ao)=>{ const b=P.length/3, e=new THREE.Euler(tilt,ang,rr(-0.3,0.3),'YXZ'); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v])=>{ const p=new THREE.Vector3(u*s,v*s*(pine?0.62:0.9),0).applyEuler(e); P.push(cx+p.x,cy+p.y,cz+p.z); const nn=new THREE.Vector3(cx+p.x,(cy+p.y-H*0.55)*1.3+0.05,cz+p.z).normalize(); N.push(nn.x,nn.y,nn.z); UV.push((pine?0:0.5)+(u*0.5+0.5)*0.5,v*0.5+0.5); const sh=ao*(0.72+0.28*(v*0.5+0.5)); C.push(sh,sh,sh); }); I.push(b,b+1,b+2,b,b+2,b+3); };
  for(let i=0;i<n;i++){ const f=(i+0.5)/n, a=i*2.4+rr(-0.3,0.3); if(pine){ const y=0.13+f*0.29, r=(1-f)*0.060+0.004; card(Math.cos(a)*r,y,Math.sin(a)*r,0.088*(1-0.66*f),a+Math.PI/2+rr(-0.25,0.25),rr(-1.05,-0.55)*(1-0.6*f),0.50+0.50*f); } else { const ph=Math.acos(1-1.7*f), r=0.095; card(Math.sin(ph)*Math.cos(a)*r,0.215+Math.cos(ph)*0.075,Math.sin(ph)*Math.sin(a)*r,rr(0.066,0.090),a+Math.PI/2+rr(-0.6,0.6),rr(-0.7,0.2),0.50+0.50*(Math.cos(ph)*0.5+0.5)); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); return g; }
const trunkGeo=k=>{ const h=k==='p'?0.34:0.20, g=new THREE.CylinderGeometry(0.0045,0.0105,h,6,3).translate(0,h/2,0), p=g.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); p.setX(i,p.getX(i)+0.018*Math.sin(y*11)); } return g; };
const treeSpots=[]; { const step=LOWQ?0.16:0.115;
  for(let z=-5.88;z<=5.88;z+=step) for(let c=0;c<4;c++){ const x=XC+0.50+c*0.105+rr(-0.045,0.045), zz=z+rr(-0.05,0.05); if(Math.abs(zz-chZ(x))<0.74||rnd()<0.10) continue; treeSpots.push([x,zz,'p',rr(0.72,1.12)]); }
  for(let i=0;i<(LOWQ?170:400);i++){ const x=10.70+Math.pow(rnd(),0.8)*1.26, z=rr(-5.9,5.9); if(Math.abs(x-11.42)<0.44&&Math.abs(z-0.9)<0.72) continue; if(x<11.1&&Math.abs(z-0.65)<0.12) continue; treeSpots.push([x,z,rnd()<0.22?'p':'d',rr(0.75,1.25)]); }
  for(let i=0;i<70;i++){ const x=rr(7.98,10.62), z=rr(-5.9,5.9); if(!clearOf(x,z,0.02)||Math.abs(x-ROAD_X)<0.24||Math.abs(x-RAIL_X)<0.2||houses.some(h=>Math.abs(h.x-x)<0.21&&Math.abs(h.z-z)<0.21)) continue; treeSpots.push([x,z,'d',rr(0.45,0.75)]); } }
const treeMeshes=[];
for(const k of ['p','d']){ const L=treeSpots.filter(s=>s[2]===k), n=L.length, m=new THREE.MeshStandardMaterial({map:leafTex,vertexColors:true,alphaTest:0.42,side:THREE.DoubleSide,roughness:0.9}); m.alphaToCoverage=!LOWQ;
  m.onBeforeCompile=sh=>{ sh.uniforms.uTime=U.uTime; sh.uniforms.uShake=U.uShake; sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uShake;').replace('#include <begin_vertex>','#include <begin_vertex>\n { float w=position.y*position.y; vec3 o=instanceMatrix[3].xyz; transformed.x+=w*(0.10*sin(uTime*1.3+o.x*3.0+o.z*2.0)+0.05*sin(uTime*3.1+position.z*30.0+o.z*7.0)); transformed.z+=w*0.05*sin(uTime*1.7+o.z*4.0+position.x*20.0); transformed.x+=sin(uTime*37.0+o.z*11.0)*uShake*position.y*4.0; }');
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);'); };
  const can=new THREE.InstancedMesh(treeGeo(k),m,n), tr=new THREE.InstancedMesh(trunkGeo(k),new THREE.MeshStandardMaterial({color:k==='p'?0x6b4c38:0x5c4836,roughness:0.95}),n); can.castShadow=true; can.receiveShadow=true; tr.castShadow=false; can.frustumCulled=tr.frustumCulled=false; const col=new THREE.Color(), CC=k==='p'?['#6E9A58','#7BA863','#628C52','#86AE66']:['#7FA04C','#93AF55','#6E9246','#A3B45E','#87A650'];
  L.forEach((s,i)=>{ col.set(pick(CC)).offsetHSL(rr(-0.015,0.015),0,rr(-0.04,0.04)); can.setColorAt(i,col); treeInst.push({mesh:can,tr,i,x:s[0],z:s[1],y:gRest(s[0],s[1])-0.004,s:s[3],ry:rnd()*6.28,dir:rnd()<0.5?1:-1}); }); land.add(can,tr); treeMeshes.push(can,tr); }
function setTree(o,dx,tilt){ _E.set(tilt*0.15*o.dir,o.ry,0,'XYZ'); _Q.setFromEuler(_E); _Q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-tilt)); _S.setScalar(o.s); _P.set(o.x+dx,o.y,o.z); _M.compose(_P,_Q,_S); o.mesh.setMatrixAt(o.i,_M); o.tr.setMatrixAt(o.i,_M); }
treeInst.forEach(o=>setTree(o,0,0));

/* ---------- Trümmer (Instanzen): Bretter, Wandplatten, Dachteile, Baumstämme ---------- */
const DEBN=LOWQ?170:460;
const debris=new THREE.InstancedMesh((()=>{ const K=Kit(); K.box(0,-0.5,0,1,1,1,{s:'wood'}); return K.done(); })(),new THREE.MeshStandardMaterial({map:ATLAS,color:0xffffff,roughness:0.9}),DEBN); debris.castShadow=debris.receiveShadow=true; debris.frustumCulled=false; land.add(debris);
const debInfo=[]; { const c=new THREE.Color(); for(let i=0;i<DEBN;i++){ const k=rnd(); const sc=k<0.46?[rr(0.10,0.20),0.010,rr(0.014,0.026)]:k<0.68?[rr(0.08,0.13),0.010,rr(0.07,0.11)]:k<0.84?[rr(0.09,0.14),0.014,rr(0.08,0.12)]:[rr(0.18,0.30),0.019,0.019]; c.set(k<0.46?pick(['#C8A880','#A98660','#E0CDA8','#8E7458']):k<0.68?pick(['#FFFFFF','#EADFC8','#D8D2C4']):k<0.84?pick(['#5A6672','#7A4438','#4A5560']):'#8A6A4C'); debInfo.push({sc,spin:rr(-3.5,3.5),jx:rr(-0.12,0.12),jz:rr(-0.12,0.12),lat:rr(-0.25,0.25),tx:rr(-0.25,0.25),tz:rr(-0.25,0.25)}); debris.setColorAt(i,c); _M.makeScale(0,0,0); debris.setMatrixAt(i,_M); } }

/* ---------- Messpunkte (Belastung durch die Strömung) und treibende Gegenstände für die Aufzeichnung ---------- */
const probes=[], floatSpecs=[], OBST=CONCRETE.flatMap(c=>[[c[0],c[1]-0.2,0.17],[c[0],c[1],0.17],[c[0],c[1]+0.2,0.17]].map(o=>({x:o[0],z:o[1],r:o[2]})));
const addProbe=(x,z)=>{ probes.push({x,z}); return probes.length-1; };
for(const o of [...houses,...railSegs,...poles,...treeInst]) o.pi=addProbe(o.x,o.z);
{ for(const o of cars) floatSpecs.push({kind:'car',o,x0:o.x,z0:o.z,ry0:o.ry,th:0.026*rr(0.75,1.25),mob:rr(0.80,0.98),spin:2.0*o.dir,lat:0.05*o.dir,rad:0.08,sink:0.026,rest:0.004,tilt:[0.16*o.dir,0.10]});
  boats.forEach((o,i)=>{ const u=o.userData; floatSpecs.push({kind:'boat',o,x0:u.x,z0:u.z,ry0:u.ry,th:0.018,mob:rr(0.92,1.0),spin:(i%2?1.0:-1.0),lat:(i%2?-0.04:0.04),rad:0.12,sink:0.0,rest:0.030,tilt:[0.05,0.42]}); });
  /* Holzhäuser: ein Teil schwimmt auf, treibt davon und zerbricht unterwegs (so geschah es 2011 vielerorts), die übrigen stürzen an Ort und Stelle ein */
  const L=houses.filter(h=>wooden(h.type)).sort((a,b)=>a.x-b.x); let d=0; const per=Math.max(2,Math.floor(DEBN/L.length));
  L.forEach((h,j)=>{ const fl0=h.type!=='shop'&&rnd()<0.5; let pa=null, life=0; if(fl0){ life=rr(3.5,9); pa=floatSpecs.length; h.fl=pa; floatSpecs.push({kind:'house',o:h,house:h.pi,delay:rr(0,0.5),x0:h.x,z0:h.z,ry0:h.ry,th:0.045,mob:rr(0.72,0.88),spin:rr(-0.7,0.7),lat:rr(-0.06,0.06),rad:0.17,life,sink:0.040,rest:0.0,tilt:[rr(-0.05,0.05),rr(-0.07,0.07)]}); }
    for(let k=0;k<per&&d<DEBN;k++,d++){ const I=debInfo[d], s={kind:'deb',i:d,ry0:I.spin,th:0.006*rr(0.7,1.3),mob:rr(0.90,1.0),spin:I.spin,lat:I.lat*0.24,rad:0.05,sink:0.004,rest:0.006,tilt:[I.tx,I.tz],x0:h.x+I.jx,z0:h.z+I.jz}; if(pa!=null) Object.assign(s,{parent:pa,jx:I.jx,jz:I.jz,delay:life*rr(0.35,0.97)}); else Object.assign(s,{house:h.pi,delay:rr(0,1.6)}); floatSpecs.push(s); } }); }
const _fa=[0,0,0,0];
function updateFloaters(tau,active){
  const t=U.uTime.value;
  for(let j=0;j<floatSpecs.length;j++){ const f=floatSpecs[j], rf=active?rec.floaters[j]:null;
    let x=f.x0, z=f.z0, ry=f.ry0, a=(f.kind==='deb'||f.kind==='house')?2:0;
    if(active){ rec.floaterAt(rf,tau,_fa); x=_fa[0]; z=_fa[1]; ry=_fa[2]; a=_fa[3]; }
    if(f.kind==='deb'&&a>=2){ if(f.hid!==1){ _M.makeScale(0,0,0); debris.setMatrixAt(f.i,_M); f.hid=1; } continue; } f.hid=0;
    if(f.kind==='house'&&a===2){ f.o.gone=false; continue; }
    if(f.kind!=='deb'&&f.kind!=='house'&&a===0&&f.st===0&&Math.abs(x-f.lx)+Math.abs(z-f.lz)<1e-5) { continue; }
    const w=waterAt(x,z), afloat=w[1]>f.th*0.55, y=afloat?w[0]-f.sink:w[0]-w[1]+f.rest; f.st=afloat?1:0; f.lx=x; f.lz=z;
    const moved=Math.hypot(x-f.x0,z-f.z0)>0.08, ph=f.x0*9+f.z0*5; let tx=0, tz=0; if(afloat){ const amp=f.kind==='house'?0.035:0.07; tx=amp*Math.sin(t*2.1+ph)+f.tilt[0]*0.6; tz=amp*0.8*Math.sin(t*1.7+ph*1.3)+(f.kind==='boat'?0:f.tilt[1]*0.6); } else if(moved){ tx=f.tilt[0]; tz=f.tilt[1]; }
    if(f.kind==='deb'){ const I=debInfo[f.i]; _E.set(tx*1.4,ry,tz*1.4,'YXZ'); _Q.setFromEuler(_E); _S.set(I.sc[0],I.sc[1],I.sc[2]); _P.set(x,y+I.sc[1]/2,z); _M.compose(_P,_Q,_S); debris.setMatrixAt(f.i,_M); }
    else if(f.kind==='house'){ const h=f.o, age=tau-rf.tOn, cr=a===3?1:sstep(f.life*0.45,f.life,age); h.gone=true; if(a===3) setHouse(h,x,-20,z,0,0,0); else setHouse(h,x,y-0.02*cr,z,tx,ry,tz); h.mesh.iD.array[h.i*2]=cr*0.95; h.mesh.iD.array[h.i*2+1]=0.055; h.mesh.iD.needsUpdate=true; }
    else if(f.kind==='car') setInst(f.o,x,y,z,tx,ry,tz);
    else { f.o.position.set(x,y,z); f.o.rotation.set(tx,ry,tz,'YXZ'); }
  }
  debris.instanceMatrix.needsUpdate=true; for(const m of carMeshes) m.instanceMatrix.needsUpdate=true; for(const m of houseMeshes) m.instanceMatrix.needsUpdate=true;
}
/* Schäden: aus der bisher größten Belastung E (Wassertiefe + Staudruck) an jedem Gegenstand */
let dmgKey=null;
function updateDamage(tau,active){
  { const key=active?Math.floor(tau/DS):-1; if(key===dmgKey) return; dmgKey=key; }
  const E=o=>active?rec.maxAt(rec.probes[o.pi].E,tau):0;
  for(const h of houses){ if(h.fl!=null&&active&&rec.floaters[h.fl].A[Math.floor(clamp(tau/DS,0,rec.NS-2))]>=2===false) continue; const e=E(h); let dmg=sstep(E_DAMAGE,E_DESTROY,e), col=sstep(E_DESTROY,E_DESTROY*1.3,e); if(h.type==='apt'){ dmg=col=0; } else if(h.type==='ware'){ col=0; dmg*=0.5; } else if(h.fl!=null) col=0;
    setHouse(h,h.x+0.03*dmg,h.y-0.004*col,h.z+0.02*h.dir*dmg,0.03*h.dir*dmg,h.ry+0.10*h.dir*dmg,-0.06*dmg); const D=h.mesh.iD; D.array[h.i*2]=wooden(h.type)?0.10*dmg+0.90*col:0; D.array[h.i*2+1]=e>0.012?Math.min(0.16,e*0.72):-1; D.needsUpdate=true; }
  for(const o of railSegs){ const d=sstep(0.13,0.32,E(o)); setInst(o,o.x+0.20*d*(0.6+0.4*o.dir),o.y+0.014*d,o.z,0.18*d*o.dir,0.35*d*o.dir,-0.20*d); } railSegs[0].mesh.instanceMatrix.needsUpdate=true;
  for(const o of poles){ const d=sstep(0.12,0.26,E(o)); o.dmg=d; setInst(o,o.x,o.y,o.z,0.3*d,0,-1.32*d); } poles[0].mesh.instanceMatrix.needsUpdate=true;
  { let ch=false; for(const o of treeInst){ const d=sstep(0.12,0.34,E(o))*(0.55+0.45*o.dir*o.dir)*(o.s>1.0?0.55:1); if(o.ld!==d){ o.ld=d; setTree(o,0.03*d,1.25*d); ch=true; } } if(ch) for(const m of treeMeshes) m.instanceMatrix.needsUpdate=true; }
  { const key=poles.map(p=>p.dmg>0.2?1:0).join(''); if(key!==wireKey){ wireKey=key; updateWires(); } }
  { const sk=active?Math.round(tau*10):-1; if(sk!==shadowKey){ shadowKey=sk; shadowDirty=true; } }
}
/* Nasser, verschlammter Boden: Zeitpunkt der ersten Überflutung an jedem Punkt der Landoberfläche */
function applyWetMap(){
  const pos=OP.geo.attributes.position.array, aWet=OP.geo.attributes.aWet.array, aG=OP.geo.attributes.aG.array, aDB=OP.geo.attributes.aDB.array, wt=rec&&scen.R>0.2?rec.wetT:null;
  for(let v=0;v<aWet.length;v++){ aWet[v]=1e9; if(!wt) continue; const x=pos[v*3], z=pos[v*3+2]; if(x<XC-0.1||aG[v]<1||aDB[v]>0) continue;
    const i=Math.round(S0.fxOf(x)), k=clamp(Math.round((z+ZD)/S0.dz-0.5),0,NZW-1); let m=wt[k*NXW+i];
    if(i>0) m=Math.min(m,wt[k*NXW+i-1]+0.4); aWet[v]=m; }
  OP.geo.attributes.aWet.needsUpdate=true;
}
