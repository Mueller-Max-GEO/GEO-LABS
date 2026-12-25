// Gletschermodell Hintereisferner v2 — eine Quelle für Eichung (nativ) und Browser (WebAssembly)
// 1) Eisfluss: 2D-Flachschichtnäherung (Glen n=3) + Gleiten, massenerhaltend (Fluss-Limiter)
// 2) Massenbilanz: Temperatur-Index-Modell mit potentieller Direktstrahlung (Hock 1999), Halbmonatsschritte,
//    Schnee / Firn / Eis, Lawinen- und Windverfrachtung, Schuttbedeckung
// 3) Schutt: im Eis transportiert, schmilzt aus, wird am Eisrand als Moräne abgelagert
#include <stdint.h>
#ifdef __wasm__
#define EXPORT(n) __attribute__((export_name(#n)))
float sqrtf(float x){return __builtin_sqrtf(x);}
static float fabsf_(float x){return __builtin_fabsf(x);}
#define fabsf fabsf_
#else
#include <math.h>
#define EXPORT(n)
#endif
#define MAXN 40000
#define NRAD 24
#define NSUB 24
#define NZ 80          // Säulenmodell: Höhenstufen (2000..3975 m, 25 m)
#define NB 5           // Säulenmodell: Strahlungsklassen
typedef float F;
int nx, ny, N; F dx;
F B[MAXN],H[MAXN],M[MAXN],D[MAXN],Ds[MAXN],snow[MAXN],firn[MAXN],bacc[MAXN],bann[MAXN],tfree[MAXN],us[MAXN],vs[MAXN];
F accf[MAXN],tbx[MAXN],wall[MAXN],acc[MAXN],S[MAXN],qx[MAXN],qy[MAXN],lim[MAXN],dH[MAXN],dD[MAXN],dS[MAXN],raw_[MAXN],melt[MAXN];
F rad[NRAD][MAXN];     // potentielle Direktstrahlung je Halbmonat (W/m2, Tagesmittel)
int32_t aval[MAXN]; uint8_t fl[MAXN]; int32_t act[MAXN]; int nact;
F csnow[NZ*NB], cfirn[NZ*NB], cbal[NZ*NB], cblast[NZ*NB]; F crad[NRAD][NB];
int sub; F yr; int steps;
// Parameter
F P[32]={ -0.0062f, 3.2f, 1.2f,   // 0 lapse, 1 sigma, 2 tsnow
  0.0016f, 7.5e-6f, 1.05e-5f,      // 3 MF (m we/K/d), 4 rs snow, 5 ri ice  (m we /(W m-2) /K/d)
  0.0004f, 1.0f, 0.0f, 3160.f,     // 6 pgrad, 7 pf, 8 tbias, 9 zref
  8.f, 0.55f,                       // 10 tau_firn, 11 aval_frac
  1.0e-4f, 0.004f,                  // 12 erosion, 13 headwall
  0.6f, 0.10f,                      // 14 kappa, 15 Dicke der Schuttschicht für halbe Schmelze (m)
  1.0f, 1.0f,                       // 16 Faktor A, 17 Faktor Gleiten
  -0.62f };                         // 18 Temperaturabweichung über Eis (Gletscherwind, Säulenmodell)
//                     // 16 Faktor A, 17 Faktor Gleiten
#define SPY 31556926.0
static F phiT[5122], pddT[5122]; static int tab=0;
static double exp_(double x){ // genügt für Tabellen
  int n=(int)(x*1.4426950408889634 + (x<0?-0.5:0.5)); double r=x-n*0.6931471805599453,t=1,s=1; for(int i=1;i<18;i++){t*=r/i;s+=t;}
  union{double d;uint64_t u;}v; if(n<-1000)return 0; v.u=(uint64_t)(n+1023)<<52; return s*v.d; }
static void mktab(void){ if(tab)return; tab=1;
  for(int n=0;n<=5120;n++){ double x=(n-2560)/256.0,s=x<0?-1:1,ax=(x<0?-x:x)/1.4142135623730951,t=1/(1+0.3275911*ax);
    double y=1-((((( 1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*exp_(-ax*ax);
    double p=0.5*(1+s*y); phiT[n]=p; pddT[n]=exp_(-0.5*x*x)*0.3989422804014327+x*p; } phiT[5121]=phiT[5120];pddT[5121]=pddT[5120]; }
static inline F lut(const F*t,F x){ F u=(x+10.f)*256.f; if(u<0)u=0; if(u>5119.99f)u=5119.99f; int i=(int)u; F f=u-i; return t[i]*(1-f)+t[i+1]*f; }
static inline F pdd(F T){ F x=T/P[1]; return P[1]*(x>10.f?x:lut(pddT,x)); }
static inline F mx(F a,F b){return a>b?a:b;} static inline F mn(F a,F b){return a<b?a:b;}

EXPORT(init) void init(int nx_,int ny_,F dx_){ nx=nx_;ny=ny_;N=nx*ny;dx=dx_;mktab(); sub=0; yr=0; }
EXPORT(ptr) void* ptr(int k){ void*a[]={B,H,M,D,snow,firn,bacc,bann,tfree,us,vs,accf,tbx,wall,rad,aval,P,csnow,cfirn,cblast,crad,Ds,melt,S}; return a[k]; }
EXPORT(getsub) int getsub(void){return sub;} EXPORT(setsub) void setsub(int s){sub=s;} EXPORT(nsteps) int nsteps(void){return steps;}

static void active(void){ for(int k=0;k<N;k++)fl[k]=0;
  for(int j=0;j<ny;j++)for(int i=0;i<nx;i++)if(H[j*nx+i]>0.02f){ int a=j>1?j-2:0,b=j<ny-2?j+2:ny-1,c=i>1?i-2:0,d=i<nx-2?i+2:nx-1; for(int y=a;y<=b;y++)for(int x=c;x<=d;x++)fl[y*nx+x]=1; }
  nact=0; for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){int k=j*nx+i; if(fl[k])act[nact++]=k; else {qx[k]=0;qy[k]=0;}}
  for(int k=0;k<N;k++){S[k]=B[k]+M[k]+H[k];} }

#define DCAP 3.6e5f   // Obergrenze der Diffusivität (m2/a): betrifft nur Eisbrüche mit übergroßer Dicke
static F flow(F dtmax){
  const F GA=(F)(2*2.4e-24*(900*9.81)*(900*9.81)*(900*9.81)/5*SPY)*P[16], GS=(F)(1.0e-20*(900*9.81)*(900*9.81)*(900*9.81)*SPY)*P[17];
  const F i1=1/dx,i4=0.25f/dx; F Dm=1e-6f;
  for(int a=0;a<nact;a++){int k=act[a];S[k]=B[k]+M[k]+H[k];}
  for(int a=0;a<nact;a++){ int k=act[a];
    F h=0.5f*(H[k]+H[k+1]); if(h>1e-2f){ F sx=(S[k+1]-S[k])*i1, sy=((S[k+nx+1]+S[k+nx])-(S[k-nx+1]+S[k-nx]))*i4; F g=sx*sx+sy*sy; if(g>0.36f)g=0.36f; F h3=h*h*h; F d=(GA*h3*h*h+GS*h3)*g; if(d>DCAP)d=DCAP; if(d>Dm)Dm=d; qx[k]=-d*sx; } else qx[k]=0;
    h=0.5f*(H[k]+H[k+nx]); if(h>1e-2f){ F sy=(S[k+nx]-S[k])*i1, sx=((S[k+nx+1]+S[k+1])-(S[k+nx-1]+S[k-1]))*i4; F g=sx*sx+sy*sy; if(g>0.36f)g=0.36f; F h3=h*h*h; F d=(GA*h3*h*h+GS*h3)*g; if(d>DCAP)d=DCAP; if(d>Dm)Dm=d; qy[k]=-d*sy; } else qy[k]=0; }
  // Ränder des Ausschnitts: nur Ausfluss
  #define EDGE(Q,a,b,sgn) { F h=0.5f*(H[a]+H[b]); F v=0; if(h>1e-2f){ F s=(S[b]-S[a])*i1,g=s*s; if(g>0.36f)g=0.36f; F h3=h*h*h,d=(GA*h3*h*h+GS*h3)*g; if(d>DCAP)d=DCAP; if(d>Dm)Dm=d; v=-d*s; if(v*(sgn)<0)v=0; } Q=v; }
  for(int i=1;i<nx-1;i++){ int a=i,b=i+nx; S[a]=B[a]+M[a]+H[a]; EDGE(qy[a],a,b,-1.f) a=(ny-2)*nx+i;b=a+nx; S[b]=B[b]+M[b]+H[b]; EDGE(qy[a],a,b,1.f) }
  for(int j=1;j<ny-1;j++){ int a=j*nx,b=a+1; S[a]=B[a]+M[a]+H[a]; EDGE(qx[a],a,b,-1.f) a=j*nx+nx-2;b=a+1; S[b]=B[b]+M[b]+H[b]; EDGE(qx[a],a,b,1.f) }
  F dt=mn(dtmax,0.22f*dx*dx/Dm), c=dt*i1;
  for(int a=0;a<nact;a++){ int k=act[a]; F o=mx(qx[k],0)+mx(-qx[k-1],0)+mx(qy[k],0)+mx(-qy[k-nx],0); o*=c; lim[k]=o>H[k]?H[k]/mx(o,1e-9f):1.f; dH[k]=dD[k]=dS[k]=0; us[k]=vs[k]=0; }
  for(int a=0;a<nact;a++){ int k=act[a]; F q=qx[k];
    if(q!=0){ int u=q>0?k:k+1; q*=lim[u]; F w=q/mx(H[u],1.f); F cd=D[u]*w, cs=Ds[u]*w*1.2f; dH[k]-=q;dH[k+1]+=q;dD[k]-=cd;dD[k+1]+=cd;dS[k]-=cs;dS[k+1]+=cs;us[k]+=.5f*q;us[k+1]+=.5f*q; }
    q=qy[k]; if(q!=0){ int u=q>0?k:k+nx; q*=lim[u]; F w=q/mx(H[u],1.f); F cd=D[u]*w, cs=Ds[u]*w*1.2f; dH[k]-=q;dH[k+nx]+=q;dD[k]-=cd;dD[k+nx]+=cd;dS[k]-=cs;dS[k+nx]+=cs;vs[k]+=.5f*q;vs[k+nx]+=.5f*q; } }
  for(int i=1;i<nx-1;i++) if(qy[i]<0){ int k=i+nx; F q=qy[i]*lim[k],w=q/mx(H[k],1.f); dH[k]+=q; dD[k]+=D[k]*w; dS[k]+=Ds[k]*w; vs[k]+=.5f*q; }
  for(int j=1;j<ny-1;j++) if(qx[j*nx]<0){ int k=j*nx+1; F q=qx[j*nx]*lim[k],w=q/mx(H[k],1.f); dH[k]+=q; dD[k]+=D[k]*w; dS[k]+=Ds[k]*w; us[k]+=.5f*q; }
  for(int a=0;a<nact;a++){ int k=act[a]; F hc=mx(H[k],4.f); us[k]=1.2f*us[k]/hc; vs[k]=1.2f*vs[k]/hc;
    H[k]=mx(H[k]+dH[k]*c,0); D[k]=mx(D[k]+dD[k]*c,0); Ds[k]=mx(Ds[k]+dS[k]*c,0); }
  for(int i=0;i<nx;i++)us[i]=vs[i]=us[(ny-1)*nx+i]=vs[(ny-1)*nx+i]=0; for(int j=0;j<ny;j++)us[j*nx]=vs[j*nx]=us[j*nx+nx-1]=vs[j*nx+nx-1]=0;
  // offener Rand: Eis fliesst aus dem Ausschnitt hinaus
  for(int i=0;i<nx;i++){int a=i,b=nx+i; H[a]=H[b];a=(ny-1)*nx+i;b=a-nx;H[a]=H[b];} for(int j=0;j<ny;j++){int a=j*nx;H[a]=H[a+1];a+=nx-1;H[a]=H[a-1];}
  steps++; return dt; }

static void debris(F dt){ const F er=P[12]*dt,hw=P[13]*dt;
  for(int a=0;a<nact;a++){int k=act[a]; F h=H[k];
    if(h>2.f){ F sp=mn(sqrtf(us[k]*us[k]+vs[k]*vs[k]),200.f);
      int nb=(wall[k-nx]>0&&H[k-nx]<2)+(wall[k+nx]>0&&H[k+nx]<2)+(wall[k-1]>0&&H[k-1]<2)+(wall[k+1]>0&&H[k+1]<2);
      D[k]+=er*sp+hw*nb;
      if(h>5.f&&M[k]>0){ F e=M[k]*mn(1.f,sp*dt*(1.f/dx)); M[k]-=e; D[k]+=e; } }
    else if(D[k]>0||Ds[k]>0){ M[k]+=D[k]+Ds[k]; D[k]=0; Ds[k]=0; } } }

static void smb(F Tm,F Pm,F dT,F pf){ const F days=365.25f/NSUB, lapse=P[0],zr=P[9],T0=Tm+P[8]+dT,pp=Pm*0.5e-3f*P[7]*pf; const F*R=rad[sub];
  for(int k=0;k<N;k++){ F z=B[k]+M[k]+H[k],T=T0+tbx[k]+lapse*(z-zr); F r=pp*mx(0.3f,1+P[6]*(z-zr))*lut(phiT,(P[2]-T)/P[1]); raw_[k]=r; acc[k]=r*accf[k]; }
  for(int k=0;k<N;k++){ int t=aval[k]; if(t>=0&&accf[k]<1.f) acc[t]+=P[11]*raw_[k]*(1-accf[k]); }
  for(int k=0;k<N;k++){ F z=B[k]+M[k]+H[k],T=T0+tbx[k]+lapse*(z-zr); F e=days*pdd(T);
    F fs=P[3]+P[4]*R[k], fi=P[3]+P[5]*R[k], ff=0.5f*(fs+fi);
    F s=snow[k]+acc[k]; F ms=mn(s,fs*e); s-=ms; e-=ms/fs; F f=firn[k],mf=mn(f,ff*e); f-=mf; e-=mf/ff;
    F h=H[k],deb=1.f/(1.f+Ds[k]/P[15]); F mi=mn(h*0.9f,fi*deb*e); if(h>0){ F fr=mi/0.9f/h; F dr=D[k]*mn(1.f,fr)*0.05f; D[k]-=dr; Ds[k]+=dr; } h-=mi/0.9f; if(h<0)h=0;
    F cv=f/(P[10]*NSUB); f-=cv; h+=cv/0.9f; snow[k]=s; firn[k]=f; H[k]=h; melt[k]=ms+mf+mi; bacc[k]+=acc[k]-ms-mf-mi; }
  // Säulen (Höhe x Strahlung) auf Eis: liefern Schneegrenze und Feinverteilung des Schnees
  for(int b=0;b<NB;b++){ F Rr=crad[sub][b]; F fs=P[3]+P[4]*Rr,fi=P[3]+P[5]*Rr,ff=.5f*(fs+fi);
    for(int q=0;q<NZ;q++){ int k=b*NZ+q; F z=2000.f+25.f*q,T=T0+P[18]+lapse*(z-zr); F a=pp*mx(0.3f,1+P[6]*(z-zr))*lut(phiT,(P[2]-T)/P[1]); F e=days*pdd(T);
      F s=csnow[k]+a,ms=mn(s,fs*e); s-=ms; e-=ms/fs; F f=cfirn[k],mf=mn(f,ff*e); f-=mf;e-=mf/ff; F mi=fi*e; f-=f/(P[10]*NSUB); csnow[k]=s;cfirn[k]=f;cbal[k]+=a-ms-mf-mi; } } }

// ein Halbmonat; Tmon/Pmon: Monatswert
EXPORT(step) void step(F Tm,F Pm,F dT,F dP,int doflow){
  if(sub==0){ for(int k=0;k<N;k++){firn[k]+=snow[k];snow[k]=0;bann[k]=bacc[k];bacc[k]=0;} for(int k=0;k<NZ*NB;k++){cfirn[k]+=csnow[k];csnow[k]=0;cblast[k]=cbal[k];cbal[k]=0;} }
  smb(Tm,Pm,dT,1+dP); const F h=1.f/NSUB;
  if(doflow){ active(); F t=0; while(t<h-1e-6f){ F dt=flow(h-t); debris(dt); t+=dt; }
    const F k0=P[14]*h/(dx*dx); for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){int k=j*nx+i; dD[k]=H[k]<1.f?k0*(M[k+nx]+M[k-nx]+M[k+1]+M[k-1]-4*M[k]):0;} for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){int k=j*nx+i;M[k]=mx(M[k]+dD[k],0);} }
  for(int k=0;k<N;k++)tfree[k]=H[k]>1.f?0:mn(tfree[k]+h,9999.f);
  sub=(sub+1)%NSUB;
  if(sub==0){ for(int k=0;k<N;k++)bann[k]=bacc[k]; for(int k=0;k<NZ*NB;k++)cblast[k]=cbal[k]; } }

// klimatische Bilanz einer ebenen Eisfläche in Höhe z (12 Monatswerte), m w.e./Jahr
EXPORT(balance) F balance(const F*Tm,const F*Pm,F dT,F dP,F z,F*winter){ F s=0,ice=0,w=0; const F days=365.25f/NSUB;
  for(int k=0;k<NSUB;k++){ F T=Tm[k/2]+P[8]+dT+P[0]*(z-P[9]); F a=Pm[k/2]*0.5e-3f*P[7]*(1+dP)*mx(0.3f,1+P[6]*(z-P[9]))*lut(phiT,(P[2]-T)/P[1]); F R=crad[k][NB/2]; F e=days*pdd(T); F fs=P[3]+P[4]*R; s+=a; F ms=mn(s,fs*e); s-=ms; e-=ms/fs; ice+=(P[3]+P[5]*R)*e; if(k==13&&winter)*winter=s-ice; } return s-ice; }
EXPORT(scratch) F* scratch(void){ static F q[64]; return q; }
