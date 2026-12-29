// CORTEX 2.0 · trazador: cerebro MNI en láminas translúcidas que emiten por el canto; detrás, cinco canales de EEG. Cada fuente va a su capa.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#define NB 25
#define FLOOR -116.f
#ifndef MOR
#define MOR 1   // 1: el conector muerde las láminas · 0: hilo tensado de lado a lado
#endif
typedef struct{float x,y,z;}V;
#define I static inline
I V v(float a,float b,float c){V r={a,b,c};return r;}I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}I V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
I float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}I V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}I float len(V a){return sqrtf(dot(a,a));}I V nrm(V a){return mul(a,1/(len(a)+1e-9f));}
I float cl(float x,float a,float b){return x<a?a:x>b?b:x;}I float mx(float a,float b){return a>b?a:b;}I float mn(float a,float b){return a<b?a:b;}I float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
I float rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return(*s&0xffffff)/16777216.f;}
I float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*1440662683u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffff)/65536.f;}
static float ns(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
#define L(q,w,t) ((q)+((w)-(q))*(t))
 return L(L(L(hs(x,y,z),hs(x+1,y,z),a),L(hs(x,y+1,z),hs(x+1,y+1,z),a),b),L(L(hs(x,y,z+1),hs(x+1,y,z+1),a),L(hs(x,y+1,z+1),hs(x+1,y+1,z+1),a),b),c);}
// ---- volumen (160x192x160, mm). índice -> MNI: x-80, y-112, z-72
#define NX 160
#define NY 192
#define NZ 160
static unsigned char*vol;
I void vs(float x,float y,float z,float*sd,float*ws){x*=2;y*=2;z*=2;if(!(x>=0&&y>=0&&z>=0&&x<2*NX-2.02f&&y<2*NY-2.02f&&z<2*NZ-2.02f)){*sd=-12;*ws=-12;return;}int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;const int X=2,Y=4*NX,Z=8*NX*NY;unsigned char*q=vol+2*((size_t)(k*2*NY+j)*2*NX+i);float w[8]={(1-a)*(1-b)*(1-c),a*(1-b)*(1-c),(1-a)*b*(1-c),a*b*(1-c),(1-a)*(1-b)*c,a*(1-b)*c,(1-a)*b*c,a*b*c};int o[8]={0,X,Y,X+Y,Z,X+Z,Y+Z,X+Y+Z};float s=0,t=0;for(int n=0;n<8;n++){s+=w[n]*q[o[n]];t+=w[n]*q[o[n]+1];}*sd=s*(24/255.f)-12;*ws=t*(24/255.f)-12;}
// ---- láminas: posición en el mundo YW[i], corte del cerebro YB[i]
#define NS 17
#define NG 17
static float YW[NS],YB[NS],HT=.85f,OPEN=1,CEN;static int GR[NS];
static float w2(float yb){float f=(yb-YB[0])/(YB[NS-1]-YB[0])*(NS-1);int i=cl(floorf(f),0,NS-2);return YW[i]+(YW[i+1]-YW[i])*(f-i);}   // cerebro -> mundo
static void sheets(){float y=0;for(int i=0;i<NS;i++){YB[i]=15.5f+i*(129.f/(NS-1));float g=OPEN;YW[i]=y;y+=g;GR[i]=i*NG/NS;}CEN=YW[NS-1]*.5f;YB[8]+=5;for(int i=0;i<NS;i++)YW[i]-=CEN;}
// ---- cables: polilíneas con marco transportado
typedef struct{V p,u,w;float s;int c;float r;int kind;}Pt;   // kind 0 canal grueso,1 terminal luminoso,2 cable pasivo
static Pt P[9000];static int NP;static int CE[200],CS[200],NC;static float CL[200];
static void curve(V a,V b,V c,V d,int n,int bin,float r,int kind){V u=v(0,0,1);CS[NC]=NP;float s=0;V o=a;for(int i=0;i<=n;i++){float t=i/(float)n,w=1-t;V q=add(add(mul(a,w*w*w),mul(b,3*w*w*t)),add(mul(c,3*w*t*t),mul(d,t*t*t)));V T=add(add(mul(sub(b,a),w*w),mul(sub(c,b),2*w*t)),mul(sub(d,c),t*t));T=nrm(T);if(!i){u=nrm(cross(T,fabsf(T.z)<.9f?v(0,0,1):v(1,0,0)));}u=nrm(sub(u,mul(T,dot(u,T))));s+=len(sub(q,o));o=q;P[NP++]=(Pt){q,u,cross(T,u),s,NC,r,kind|(bin<<4)};}CE[NC]=NP;CL[NC]=s;NC++;}
typedef struct{V c,h;float r;int ty;}Bx;static Bx B[40];static int NBX;
static void bx(float x,float y,float z,float a,float b,float c,float r,int ty){B[NBX++]=(Bx){v(x,y,z),v(a,b,c),r,ty};}
static V EP[6],EN[6];static float RM[200];
static float fbx(const Bx*b,V p){float x=fabsf(p.x-b->c.x)-b->h.x+b->r,y=fabsf(p.y-b->c.y)-b->h.y+b->r,z=fabsf(p.z-b->c.z)-b->h.z+b->r;return mn(mx(x,mx(y,z)),0)+sqrtf(mx(x,0)*mx(x,0)+mx(y,0)*mx(y,0)+mx(z,0)*mx(z,0))-b->r;}
// rejilla gruesa: distancia mínima a ejes y punto más cercano
#define GC 5.f
#define GNX 130
#define GNY 150
#define GNZ 110
static const float G0[3]={-240,-375,-200};static float*gd;static short*gi;static float*gb;
static const float RMAX=13.5f;
static void*bakew(void*a){for(int z=(int)(size_t)a;z<GNZ;z+=2)for(int y=0;y<GNY;y++)for(int x=0;x<GNX;x++){V p=v(G0[0]+x*GC,G0[1]+y*GC,G0[2]+z*GC);float bd=1e9;int bi=0;for(int i=0;i<NP;i++){V e=sub(P[i].p,p);float d=dot(e,e);float R=P[i].r;d=sqrtf(d)-R;if(d<bd){bd=d;bi=i;}}float b=1e9;for(int i=0;i<NBX;i++)b=mn(b,fbx(B+i,p));for(int i=0;i<6;i++)b=mn(b,len(sub(p,EP[i]))-15);size_t k=((size_t)z*GNY+y)*GNX+x;gd[k]=bd;gi[k]=bi;gb[k]=b;}return 0;}
// material: 1 goma,2 acero,3 luz,4 anodizado
static float cab(V p,int near,int*m,int*bin){float best=1e9;int c0=P[near].c;int a=near-3,b=near+3;if(a<CS[c0])a=CS[c0];if(b>CE[c0]-1)b=CE[c0]-1;float bd=1e9,S=0;int bi=a;float bh=0;for(int i=a;i<b;i++){V A=P[i].p,D=sub(P[i+1].p,A),e=sub(p,A);float h=cl(dot(e,D)/dot(D,D),0,1);V q=sub(e,mul(D,h));float d=dot(q,q);if(d<bd){bd=d;bi=i;bh=h;S=P[i].s+(P[i+1].s-P[i].s)*h;}}
 if(bi>=CE[c0]-1)bi=CE[c0]-2;float d=sqrtf(bd);Pt*q=P+bi;int kd=q->kind&15,bn=q->kind>>4;float R=q->r;V e=sub(p,add(q->p,mul(sub(P[bi+1].p,q->p),bh)));float an=atan2f(dot(e,q->w),dot(e,q->u));
 if(kd==0){float f=S/4.6f;f-=floorf(f);float cor=.75f*sqrtf(mx(0,1-4*(f-.5f)*(f-.5f)));best=(d-(R-.9f+cor))*.8f;*m=1;
  float u=fmodf(S+20,78.f);float cy=mx(d-(R+1.7f),fabsf(u-39)-7);if(cy<best){best=cy;*m=2;}cy=mx(d-(R+2.1f),fabsf(u-39)-1.1f);if(cy<best){best=cy;*m=3;*bin=bn;}cy=mx(d-(R+1.0f),fabsf(fabsf(u-39)-11)-2.2f);if(cy<best){best=cy;*m=4;}
  float ph=an-S*6.2832f/52;ph-=6.2832f*floorf(ph/6.2832f+.5f);float hd=sqrtf((d-R-.9f)*(d-R-.9f)+ph*ph*R*R*.62f)-1.0f;hd*=.75f;if(hd<best){best=hd;*m=3;*bin=bn;}
  float rem=CL[c0]-S;cy=mx(d-(R+3.2f),rem-20);if(cy<best){best=cy;*m=2;}float g=S/3.f;g-=floorf(g);cy=mx(d-(R+3.7f-(g<.45f?.9f:0)),fabsf(rem-11)-6);if(cy<best){best=cy;*m=4;}}
 else if(kd==1){best=(d-R);*m=1;float ph=an-S*6.2832f/16;ph-=3.14159f*floorf(ph/3.14159f+.5f);float hd=(sqrtf((d-R)*(d-R)+ph*ph*R*R*.7f)-.72f)*.75f;if(hd<best){best=hd;*m=3;*bin=bn;}float rem=CL[c0]-S;float cy=mx(d-(R+1.5f),fabsf(rem-9)-6);if(cy<best){best=cy;*m=2;}}
 else if(kd==3&&MOR){float g=S/3.2f;g-=floorf(g);float mid=fabsf(S-CL[c0]*.5f);best=(d-(R-(g<.4f&&mid<CL[c0]*.5f-1?.7f:0)))*.85f;*m=4;for(int q=-1;q<=1;q+=2){float hd=(sqrtf((d-R)*(d-R)+(an-q*1.75f)*(an-q*1.75f)*R*R)-.5f)*.8f;hd=mx(hd,mid-CL[c0]*.5f);if(hd<best){best=hd;*m=3;*bin=bn;}}float cy=mx(d-(R+.5f),fabsf(mid-CL[c0]*.5f+1.2f)-1.f);if(cy<best){best=cy;*m=2;}}
 else if(kd==3){float lib=mn(S,CL[c0]-S);R*=.35f+.65f*ss(0,34,lib);best=d-R;*m=2;float hd=(sqrtf((d-R)*(d-R)+an*an*R*R)-.24f*ss(0,30,lib))*.8f;if(hd<best){best=hd;*m=3;*bin=bn;}float cy=mx(d-(R+.6f),fabsf(S-RM[c0])-12.2f);if(cy<best){best=cy;*m=2;}cy=1e9f;if(cy<best){best=cy;*m=4;}}
 else{best=d-R;*m=(c0&3)==0?4:1;}
 return best;}
static float mach(V p,int*m,int*bin){float x=(p.x-G0[0])/GC,y=(p.y-G0[1])/GC,z=(p.z-G0[2])/GC;if(x<0||y<0||z<0||x>=GNX-1||y>=GNY-1||z>=GNZ-1){*m=0;float a=mx(mx(-x,x-GNX+1),mx(mx(-y,y-GNY+1),mx(-z,z-GNZ+1)));return a*GC+3;}
 int i=x+.5f,j=y+.5f,k=z+.5f;if((unsigned)i>=GNX||(unsigned)j>=GNY||(unsigned)k>=GNZ||(unsigned)(int)x>GNX-2||(unsigned)(int)y>GNY-2||(unsigned)(int)z>GNZ-2){*m=0;return 3;}size_t n=((size_t)k*GNY+j)*GNX+i;float d1=gd[n]-9.f-4.5f,d2=gb[n]-4.5f;float d=1e9;*m=1;if(d1>3)d=d1;else{int a=x,b=y,c=z;int seen[8],ns_=0;for(int o=0;o<8;o++){size_t q=((size_t)(c+(o>>2))*GNY+b+((o>>1)&1))*GNX+a+(o&1);int id=gi[q],dup=0;for(int t=0;t<ns_;t++)if(P[seen[t]].c==P[id].c&&abs(seen[t]-id)<3)dup=1;if(dup)continue;seen[ns_++]=id;int mm=1,bb=0;float e=cab(p,id,&mm,&bb);if(e<d){d=e;*m=mm;*bin=bb;}}}
 if(d2>3){if(d2<d)d=d2;}else{for(int q=0;q<NBX;q++){float e=fbx(B+q,p);if(e<d){d=e;*m=B[q].ty;}}
  for(int q=0;q<6;q++){V e=sub(p,EP[q]);float h=dot(e,EN[q]);float r=len(sub(e,mul(EN[q],h)));float a=mx(r-10.5f,fabsf(h-2.2f)-2.2f);if(a<d){d=a;*m=2;}a=mx(r-7.5f,fabsf(h-6)-3.f);if(a<d){d=a;*m=4;}a=mx(fabsf(r-9.2f)-.8f,fabsf(h-4.6f)-.55f);if(a<d){d=a;*m=3;*bin=q<5?q:4;}a=mx(r-4.4f,fabsf(h-10)-4);if(a<d){d=a;*m=2;}}}
 return d;}
static V mgr(V p){int a,b;float e=.12f;return nrm(v(mach(v(p.x+e,p.y,p.z),&a,&b)-mach(v(p.x-e,p.y,p.z),&a,&b),mach(v(p.x,p.y+e,p.z),&a,&b)-mach(v(p.x,p.y-e,p.z),&a,&b),mach(v(p.x,p.y,p.z+e),&a,&b)-mach(v(p.x,p.y,p.z-e),&a,&b)));}
typedef struct{V b[NB];}Out;static int W,H,SPP;static float*buf;static V E,A_;static float FOV,DOF,FD;static int MOD;
// cajas de luz (dos): direcciones y tamaño
static V LD[3],LU[3],LR[3];static const float LW[3]={.34f,.55f,.16f},LH[3]={.75f,.16f,.9f};
I float box(int i,V d,float q){float c=dot(d,LD[i]);if(c<=.05f)return 0;float a=fabsf(dot(d,LR[i]))/c,b=fabsf(dot(d,LU[i]))/c,w=LW[i],h=LH[i],n=w*h/((w+q)*(h+q));return n*ss(w*1.2f+q*1.6f,mx(w*.85f-q,0),a)*ss(h*1.3f+q*1.6f,mx(h*.55f-q,0),b);}
I V sph(unsigned*s){float a=6.28318f*rn(s),c=2*rn(s)-1,q=sqrtf(mx(0,1-c*c));return v(q*cosf(a),q*sinf(a),c);}
// recorre láminas y máquina
// mod 0: todo · 1: solo lo que se ve directo, sin azar de rebotes (nítido) · 2: solo lo que llega tras rebotar (suave)
static void trace(V o,V d,Out*O0,unsigned*s,int prim,int mod){V th=v(1,1,1);int sc=0,spec=prim,nob=prim;Out basura;Out*O=O0;if(mod==2){memset(&basura,0,sizeof basura);O=&basura;}
 for(int bn=0;bn<26;bn++){if(bn&&mod==1)return;if(bn)O=O0;
  // superficie de máquina más cercana
  float tf=d.z<-1e-5f?(FLOOR-o.z)/d.z:1e9f;if(tf<1e-3f)tf=1e9f;float tm=1e9f;int mm=0,mb=0;{float lo[3]={-235,-370,-195},hi[3]={235+165,370,345};hi[0]=405;float t0=0,t1=mn(tf,1500);const float*q=&o.x,*D=&d.x;for(int k=0;k<3;k++){float iv=1/(fabsf(D[k])<1e-6f?1e-6f:D[k]),a=(lo[k]-q[k])*iv,b=(hi[k]-q[k])*iv;if(a>b){float t=a;a=b;b=t;}t0=mx(t0,a);t1=mn(t1,b);}
   float t=t0+.02f;for(int i=0;i<220&&t<t1;i++){float e=mach(add(o,mul(d,t)),&mm,&mb);if(e<.05f){tm=t;break;}t+=mx(e*.92f,.05f);}}
  float te=mn(tm,tf);
  // láminas entre o y te
  int ev=0;V np=o,N=v(0,0,0);float tau=mod==1?1e9f:-logf(1-rn(s)*.99999f);
  {int dir=d.x>0?1:-1;int i0;if(dir>0){i0=0;while(i0<NS&&YW[i0]+HT<o.x)i0++;}else{i0=NS-1;while(i0>=0&&YW[i0]-HT>o.x)i0--;}
   for(int i=i0;i>=0&&i<NS&&!ev;i+=dir){float ta,tb;if(fabsf(d.x)<1e-5f){if(fabsf(o.x-YW[i])>HT)break;ta=0;tb=te;}else{ta=(YW[i]-dir*HT-o.x)/d.x;tb=(YW[i]+dir*HT-o.x)/d.x;}int inside0=ta<0;ta=mx(ta,0);if(ta>te)break;tb=mn(tb,te);
    // recorte por la caja del cerebro
    {float iv=1/(fabsf(d.y)<1e-6f?1e-6f:d.y),a=(-110-o.y)*iv,b=(79-o.y)*iv;if(a>b){float t=a;a=b;b=t;}ta=mx(ta,a);tb=mn(tb,b);iv=1/(fabsf(d.z)<1e-6f?1e-6f:d.z);a=(-72-o.z)*iv;b=(86-o.z)*iv;if(a>b){float t=a;a=b;b=t;}ta=mx(ta,a);tb=mn(tb,b);}if(tb<=ta)continue;
    float stp=mn(.7f,(tb-ta)*.5f);stp=mx(stp,.12f);float t=ta+stp*rn(s)*.5f;int was=-1;float base=ta;int g=GR[i];
    for(;t<tb;t+=stp){V p=add(o,mul(d,t));float xb=YB[i]+(p.x-YW[i]);float sd,ws;vs(xb,p.y+112,p.z+72,&sd,&ws);if(sd<=0){was=0;if(sd<-2.5f)t+=mn(-sd*.6f,tb-t);continue;}
     if(was!=1){int face=was==-1&&base>0&&!inside0;V n;if(was==-1&&inside0){was=1;goto in;}if(face)n=v(-dir,0,0);else{float a,b,q;vs(xb,p.y+113,p.z+72,&a,&q);vs(xb,p.y+111,p.z+72,&b,&q);float gx=a-b;vs(xb,p.y+112,p.z+73,&a,&q);vs(xb,p.y+112,p.z+71,&b,&q);n=nrm(v(-.35f*dir,-gx,-(a-b)));if(dot(n,d)>0)n=v(-dir,0,0);}
      if(face){V w=mul(v(i*9.f,p.y,p.z),.045f);n=nrm(add(n,v(0,(ns(w)-.5f)*.10f,(ns(add(w,v(5,5,5)))-.5f)*.10f)));}
      float c=cl(-dot(n,d),0,1),F=.045f+.955f*powf(1-c,5);was=1;if(sc<2){V r=sub(d,mul(n,2*dot(d,n)));for(int b=face;b<3;b++){float z=box(b,r,face?.03f:.12f);if(z>0)O->b[22+b]=add(O->b[22+b],mul(th,F*z*(face?4.f:2.f)));}}if(mod==1)th=mul(th,1-mn(F,.3f)*.85f);else if(rn(s)<F*.85f){ev=1;np=p;N=n;break;}}
     in:;
     float rim=.62f*ss(1.7f,.1f,sd)+1.05f*expf(-(sd-.38f)*(sd-.38f)*13.f),ln=.6f*expf(-ws*ws*1.3f)*ss(.8f,2.2f,sd)+.75f*expf(-ws*ws*9.f)*ss(.8f,2.2f,sd),gm=ws<0;float up=.45f+.85f*ss(-60,70,p.z),em=(rim*.17f+ln*.050f+(gm?.0125f:.0040f))*up;V q=mul(th,em*stp);O->b[g]=add(O->b[g],q);
     float ks=(gm?.062f:.034f)+rim*.16f+ln*.05f;tau-=ks*stp;V ab=gm?v(.0060f,.0075f,.0070f):v(.0035f,.0045f,.0040f);if(mod==1){float e=expf(-ks*stp);th=mul(th,e);}th=v(th.x*(1-ab.x*stp),th.y*(1-ab.y*stp),th.z*(1-ab.z*stp));
     if(tau<0){ev=2;np=p;break;}}}}
  if(ev==1){V r=sub(d,mul(N,2*dot(d,N)));o=add(np,mul(N,.06f));d=r;spec=1;nob=sc<2;continue;}
  if(ev==2){sc++;if(sc>14)return;o=np;nob=1;if(rn(s)<.62f){V q=sph(s);d=nrm(add(mul(d,4.5f),q));}else d=sph(s);spec=sc<2?spec:0;float m=mx(th.x,mx(th.y,th.z));if(sc>5){if(rn(s)>m)return;th=mul(th,1/m);}for(int i=0;i<3;i++){/* luz de estudio dentro de las láminas */ O0->b[22+i]=add(O0->b[22+i],mul(th,.0045f));}continue;}
  if(te>1e8f){if(!nob)for(int i=0;i<3;i++)O->b[22+i]=add(O->b[22+i],mul(th,box(i,d,.05f)*4.f));return;}
  V p=add(o,mul(d,te));
  if(tf<tm){float c=-d.z,F=.035f+.965f*powf(1-c,5);float fade=expf(-(p.x*p.x+p.y*p.y)*4.5e-6f);V w=v(p.x*.03f,p.y*.03f,1);float wet=ss(.35f,.62f,ns(w)*.6f+ns(mul(w,3.1f))*.4f);th=mul(th,F*fade*1.35f+.004f);float ro=.10f-.075f*wet;V n=nrm(v((rn(s)-.5f)*ro+(ns(mul(p,.11f))-.5f)*.02f,(rn(s)-.5f)*ro,1));d=sub(d,mul(n,2*dot(d,n)));if(d.z<.002f)d.z=.002f;o=add(p,v(0,0,.05f));spec=1;nob=1;if(mx(th.x,th.y)<.002f)return;continue;}
  th=mul(th,ss(322,185,p.z)*ss(338,215,fabsf(p.y)));if(mx(th.x,th.y)<1e-4f)return;   // la máquina se pierde en la oscuridad: nunca se ve dónde acaba
  if(mm==3){O->b[NG+mb]=add(O->b[NG+mb],mul(th,2.6f));return;}
  V n=mgr(p);float c=cl(-dot(n,d),0,1),F0=mm==2?.55f:mm==4?.08f:.05f,F=F0+(1-F0)*powf(1-c,5),al=mm==2?.02f:mm==4?.012f:.018f,ps=F/(F+al);o=add(p,mul(n,.12f));{V r=sub(d,mul(n,2*dot(d,n)));float ro=mm==2?.10f:mm==4?.16f:.30f;for(int b=0;b<3;b++){float z=F*box(b,r,ro)*4.f+al*mx(dot(n,LD[b]),0)*1.6f;if(z>0)O->b[22+b]=add(O->b[22+b],mul(th,z));}}nob=1;
  if(rn(s)<ps){th=mul(th,F/ps);float ro=mm==2?.16f:mm==4?.20f:.34f;d=sub(d,mul(n,2*dot(d,n)));d=nrm(add(d,mul(sph(s),ro*rn(s))));if(dot(d,n)<0)return;spec=1;}else{th=mul(th,al/(1-ps));d=nrm(add(n,sph(s)));spec=0;}
  if(mx(th.x,th.y)<.0015f)return;}
}
static int nx;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*_){V f=nrm(sub(A_,E)),r=nrm(cross(f,v(0,0,1))),u=cross(r,f);Out O;for(;;){pthread_mutex_lock(&mu);int y=nx++;pthread_mutex_unlock(&mu);if(y>=H)break;for(int x=0;x<W;x++){unsigned s=(y*73856093u)^(x*19349663u)^0x9e3779b9u;s|=1;for(int k=0;k<6;k++)rn(&s);float*q=buf+(size_t)(y*W+x)*NB,c1=rn(&s),c2=rn(&s),c3=rn(&s),c4=rn(&s);
  for(int k=0;k<SPP;k++){memset(&O,0,sizeof O);float j1=c1+k*.8566749f,j2=c2+k*.7338919f,j3=c3+k*.6287067f,j4=c4+k*.5385973f;j1-=floorf(j1);j2-=floorf(j2);j3-=floorf(j3);j4-=floorf(j4);float px=(2*(x+j1)-W)/H*FOV,py=-(2*(y+j2)-H)/H*FOV;V d=nrm(add(f,add(mul(r,px),mul(u,py))));V e=E;if(DOF>0){V fp=add(E,mul(d,FD/dot(d,f)));float a=6.2832f*j3,b=DOF*sqrtf(j4);e=add(E,add(mul(r,b*cosf(a)),mul(u,b*sinf(a))));d=nrm(sub(fp,e));}
   trace(e,d,&O,&s,1,MOD);{int bad=0;unsigned*u=(unsigned*)&O;for(int b=0;b<NB*3;b++)bad|=((u[b]>>23)&255)==255;if(bad)continue;}for(int b=0;b<NB;b++){V z=O.b[b];float m=mx(z.x,mx(z.y,z.z)),c=m>9?9/m:1;q[b]+=(z.x+z.y+z.z)*c/(3*SPP);}}}}return 0;}
static V hitb(V dir,V c){V p=c;float sd,ws;for(int i=0;i<400;i++){vs(p.x+80,p.y+112,p.z+72,&sd,&ws);if(sd>0&&i)break;p=add(p,mul(dir,-.5f));}return p;}
int main(int c,char**a){W=atoi(a[2]);H=atoi(a[3]);SPP=atoi(a[4]);E=v(atof(a[5]),atof(a[6]),atof(a[7]));A_=v(atof(a[8]),atof(a[9]),atof(a[10]));FOV=atof(a[11]);DOF=atof(a[12]);FD=atof(a[13]);OPEN=atof(a[14]);MOD=c>15?atoi(a[15]):0;
 vol=malloc((size_t)NX*NY*NZ*16);FILE*f=fopen("web/vol2.bin","rb");if(!fread(vol,1,(size_t)NX*NY*NZ*16,f))return 1;fclose(f);sheets();
 // electrodos reales del montaje: Fp2 F4 C4 P4 O2 A1 (MNI aprox. del sistema 10-20)
 static const float el[6][3]={{29,68,-4},{50,36,46},{60,-14,62},{46,-70,54},{30,-100,8},{-84,-22,-40}};
 for(int i=0;i<6;i++){V m=v(el[i][0],el[i][1],el[i][2]),dr=nrm(sub(m,v(0,-18,8)));V h=hitb(dr,add(m,mul(dr,30)));V w=add(h,mul(dr,2.5f));EP[i]=v(w2(w.x+80)+(w.x>0?4:-4),w.y,w.z);EN[i]=nrm(dr);fprintf(stderr,"el%d %.0f %.0f %.0f\n",i,EP[i].x,EP[i].y,EP[i].z);}
 for(int e=0;e<6;e++){V dr=nrm(v(0,EN[e].y,EN[e].z));float r[241],q[241],xc=e==5?-84:cl(EP[e].x,-108,108);int n=0,i0=0;
  float x0=0;for(float x=-122;x<=122.01f;x+=1){float xb=YB[0]+(x+120)/240*129,k=130,sd,ws;xb=cl(xb,YB[0],YB[NS-1]);for(;k>4;k-=.25f){vs(xb,-18+dr.y*k+112,8+dr.z*k+72,&sd,&ws);if(sd>0)break;}if(k<=4){if(x<xc&&n){n=0;}else if(n)break;continue;}if(!n)x0=x;if(fabsf(x-xc)<.6f)i0=n;r[n]=k;n++;}
  // hilo tensado: envolvente convexa del perfil (toca los cantos que sobresalen y cruza recto los huecos), suavizada
  for(int i=0;i<n;i++){float b=r[i];for(int a=0;a<i;a+=1)for(int c=n-1;c>i;c-=2){float t=(i-a)/(float)(c-a),h=r[a]+(r[c]-r[a])*t;if(h>b)b=h;}q[i]=b;}memcpy(r,q,sizeof r);
  for(int p=0;p<2;p++){for(int i=0;i<n;i++){float m=0;int w=i<n-1-i?i:n-1-i;if(w>9)w=9;for(int j=-w;j<=w;j++)m+=r[i+j];q[i]=m/(2*w+1);}memcpy(r,q,sizeof r);}
  CS[NC]=NP;float S=0;V o=v(0,0,0);for(int i=MOR?mx(i0-17,0):0,i9=MOR?mn(n,i0+18):n,ia=i;i<i9;i+=2){V a=v(x0+i,-18+dr.y*(r[i]+(MOR?.8f:.3f)),8+dr.z*(r[i]+(MOR?.8f:.3f)));int i1=i+2<n?i+2:i,i2=i>1?i-2:i;V T=nrm(v(i1-i2,dr.y*(r[i1]-r[i2]),dr.z*(r[i1]-r[i2]))),u=nrm(sub(dr,mul(T,dot(dr,T))));if(i>ia)S+=len(sub(a,o));o=a;if(abs(i-i0)<2){RM[NC]=S;EP[e]=add(a,mul(u,MOR?3.6f:1.2f));EN[e]=u;}P[NP++]=(Pt){a,u,cross(T,u),S,NC,MOR?4.3f:.55f,3|((e<5?e:4)<<4)};}CE[NC]=NP;CL[NC]=S;NC++;}
 static const int pr[5][2]={{0,1},{1,2},{2,3},{3,4},{2,5}};
 static const float sx[5]={205,222,228,218,175},ty[5]={190,90,-10,-150,-60},tz[5]={92,170,190,140,-62};
 for(int k=0;k<5;k++){V m=mul(add(EP[pr[k][0]],EP[pr[k][1]]),.5f);V j=v(sx[k],k==4?-60:m.y+(k==0?30:k==3?-40:0),k==4?-88:m.z+(k==0?34:52));V en=v(330+15*k,ty[k]*1.25f,k==4?-120:330);if(k==0)en=v(330,360,250);if(k==3)en=v(330,-365,230);if(k==4)en=v(350,-330,-100);
  V jd=nrm(sub(m,j));V k1=add(j,mul(jd,-190)),k2=add(j,mul(jd,-90));if(k==4){en=v(385,-352,-100);k1=v(330,-250,-101);k2=v(add(j,mul(jd,-90)).x,add(j,mul(jd,-90)).y,-103);}   // el del suelo se apoya en él, no se hunde
  curve(en,k1,k2,j,90,k,k==2?9.f:7.6f,0);
  for(int q=0;q<2;q++){int e=pr[k][q];V x=add(EP[e],mul(EN[e],12));V side=v(0,q?-6:6,0);V c1=add(add(j,side),mul(jd,46));V c2=add(x,mul(EN[e],k==4&&q?46:52));if(k==4&&q){c1=v(40,-44,-110);c2=add(x,mul(EN[e],38));if(c2.z<-108)c2.z=-108;}curve(add(j,mul(side,.6f)),c1,c2,x,60,k,2.3f,1);}}
 for(int i=0;i<30;i++){float A=hs(i,1,3),B_=hs(i,2,3),C=hs(i,3,3);V p=v(215+110*A,-300+600*B_,330),q=v(200+130*C,-340+680*hs(i,4,3),330-60*A);float r=1.2f+1.9f*hs(i,5,3)*hs(i,6,3)+.4f;p.z=q.z=338;p.y=cl(p.y*1.15f,-350,340);float f=i%3?-60-95*hs(i,7,3):60-190*hs(i,7,3);curve(p,v(200+90*C,p.y+(q.y-p.y)*.12f,f),v(200+120*A,q.y+(p.y-q.y)*.15f,f+50*(B_-.5f)),q,90,0,r,2);
  // los que se cruzarían por delante de esta cámara no se cuelgan
  {V dr=nrm(sub(A_,E));int mal=0;for(int n=CS[NC-1];n<NP;n++){V e=sub(P[n].p,E);float t=cl(dot(e,dr),0,300);if(len(sub(e,mul(dr,t)))<30+t*FOV*1.1f)mal=1;}if(mal&&E.x>150){NC--;NP=CS[NC];}}}
 // bastidor
 for(int s=-1;s<=1;s+=2){bx(330,s*150,90,9,13,240,2,4);bx(320,s*150,90,2.2f,5,240,.8f,2);for(int k=0;k<4;k++)bx(316,s*150,-60+k*95,8,20,11,2,k&1?2:4);}bx(338,0,196,7,330,8,1.5f,4);bx(338,0,-40,7,330,8,1.5f,4);bx(328,0,196,2,330,2.6f,.8f,2);for(int k=0;k<9;k++)bx(324,-240+60*k,196,5,9,13,1.5f,k%3?4:2);
 size_t M=(size_t)GNX*GNY*GNZ;gd=malloc(M*4);gi=malloc(M*2);gb=malloc(M*4);pthread_t t[2];for(size_t i=0;i<2;i++)pthread_create(t+i,0,bakew,(void*)i);for(int i=0;i<2;i++)pthread_join(t[i],0);fprintf(stderr,"pts %d\n",NP);for(int i=0;i<NS;i++)fprintf(stderr,"%.2f ",YW[i]);
 LD[0]=nrm(v(.50f,.62f,.52f));LD[1]=nrm(v(-.45f,.05f,.90f));LD[2]=nrm(v(-.86f,-.52f,-.02f));for(int i=0;i<3;i++){LR[i]=nrm(cross(LD[i],v(0,0,1)));LU[i]=cross(LR[i],LD[i]);}
 {V f=nrm(sub(A_,E)),r=nrm(cross(f,v(0,0,1))),u=cross(r,f);int w=W/4,h=H/4;float*D=malloc(w*h*4);for(int y=0;y<h;y++)for(int x=0;x<w;x++){V d=nrm(add(f,add(mul(r,(2*(x+.5f)-w)/h*FOV),mul(u,-(2*(y+.5f)-h)/h*FOV))));
  float tf=d.z<-1e-5f?(FLOOR-E.z)/d.z:1e9f,tm=1e9f,z=E.z;(void)z;int a_,b_;float t0=.02f;for(int i=0;i<400&&t0<1400;i++){float e=mach(add(E,mul(d,t0)),&a_,&b_);if(e<.15f){tm=t0;break;}t0+=mx(e*.92f,.15f);}
  float tb=1e9f;for(int i=0;i<NS;i++){float q=(YW[i]-E.x)/d.x;if(q<=0)continue;V p=add(E,mul(d,q));float sd,ws;vs(YB[i],p.y+112,p.z+72,&sd,&ws);if(sd>0)tb=mn(tb,q);}
  float q=mn(tm,tf);if(tb<q)q=.5f*(tb+len(sub(E,v(0,-12,10))));if(q>1200)q=1200;D[y*w+x]=q*dot(d,f);}
  char n[99];snprintf(n,99,"%s.z",a[1]);FILE*g=fopen(n,"wb");fwrite(D,4,w*h,g);fclose(g);}
 buf=calloc((size_t)W*H*NB,4);for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);f=fopen(a[1],"wb");fwrite(buf,4,(size_t)W*H*NB,f);fclose(f);return 0;}
