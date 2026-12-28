// NOBODY: transporte de luz real dentro del tejido. Cada electrodo se guarda en su propia imagen: la luz es lineal, asi que animar = sumar.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
#define I static inline
I V v(float a,float b,float c){V r={a,b,c};return r;} I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} I V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} I float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} I V nrm(V a){return mul(a,1/sqrtf(dot(a,a)+1e-20f));} I V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} I float cl(float x,float a,float b){return x<a?a:x>b?b:x;} I float mxf(float a,float b){return a>b?a:b;}
I float rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s&0xffffff)/16777216.f;}
I float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*1440662683u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65536.f;}
static float ns(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define L(q,w,t) ((q)+((w)-(q))*(t))
 return L(L(L(hs(x,y,z),hs(x+1,y,z),a),L(hs(x,y+1,z),hs(x+1,y+1,z),a),b),L(L(hs(x,y,z+1),hs(x+1,y,z+1),a),L(hs(x,y+1,z+1),hs(x+1,y+1,z+1),a),b),c);}
static float fb(V p,int o){float a=.5f,s=0;for(int i=0;i<o;i++){s+=a*ns(p);p=add(mul(p,2.03f),v(7.1f,3.3f,5.7f));a*=.5f;}return s;}
#ifndef G
#define G 400
#endif
#define GX 1.45f
static float *g,*dn,*chip;static int W,H,SPP,NI,NB;static float*buf,*fe;static V E,A_;static float FOV;static int CN=4096;
static float smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h);}
static V BU[26];static float BR[26];
static float sul(V p,V n,V wq,float*f3){V fp=add(mul(n,2.1f),mul(wq,2.2f));float f1=fabsf(2*ns(add(fp,v(20,20,20)))-1),f2=fabsf(2*ns(add(mul(fp,2.3f),v(31,12,9)))-1);*f3=fabsf(2*ns(add(mul(fp,5.3f),v(3,41,17)))-1);return powf(1-f1,7)*.130f+powf(1-f2,6)*.046f+powf(1-*f3,5)*.013f;}
static V warp(V p){return v(fb(add(mul(p,1.7f),v(3,9,1)),3)-.44f,fb(add(mul(p,1.7f),v(8,2,7)),3)-.44f,fb(add(mul(p,1.7f),v(1,5,4)),3)-.44f);}
static float sd0(V p){V q=sub(p,v(0,.72f,0));V wq=v(fb(add(mul(p,1.7f),v(3,9,1)),3)-.44f,fb(add(mul(p,1.7f),v(8,2,7)),3)-.44f,fb(add(mul(p,1.7f),v(1,5,4)),3)-.44f);V qq=add(q,mul(wq,.34f));qq.y*=1.10f;float r=sqrtf(dot(qq,qq));float d=r-.90f;
 for(int i=0;i<26;i++){V e=sub(add(q,mul(wq,.16f)),BU[i]);d=smin(d,sqrtf(dot(e,e))-BR[i],.075f);}                  // yemas
 V n=mul(q,1/(sqrtf(dot(q,q))+1e-6f));float f3;d+=sul(p,n,wq,&f3)-.006f*(fb(mul(p,7),2)-.4f)-.0022f*(ns(mul(p,31))-.5f);
 return mxf(d*.68f,-p.y+.004f);}
static void*bk(void*A){for(int z=(int)(size_t)A;z<G;z+=2)for(int y=0;y<G;y++)for(int x=0;x<G;x++){V p=v((x/(G-1.f)*2-1)*GX,y/(G-1.f)*2*GX-.3f,(z/(G-1.f)*2-1)*GX);V qc=sub(p,v(0,.72f,0));float rr=sqrtf(dot(qc,qc));size_t I_=((size_t)z*G+y)*G+x;g[I_]=rr>1.42f?rr-1.25f:rr<.42f?-.30f:sd0(p);
  V c=sub(p,v(0,.66f,0));float r=sqrtf(dot(c,c));float ro=1e9;V q=mul(p,3.4f);int a=floorf(q.x),b=floorf(q.y),d=floorf(q.z);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){V h=v(a+i+hs(a+i,b+j,d+k),b+j+hs(a+i+9,b+j,d+k),d+k+hs(a+i,b+j+9,d+k));V e=sub(q,h);ro=fminf(ro,dot(e,e));}
  ro=sqrtf(ro);float core=cl(1-r/.62f,0,1);dn[I_]=cl(1-.9f*core*core-.55f*cl(1-fabsf(ro-.42f)/.16f,0,1),0,1);}return 0;}
static void bake(){for(int i=0;i<26;i++){float u=(i+.5f)/26,a=i*2.39996f+hs(i,1,1),y=1-1.72f*u,r=sqrtf(1-y*y);float R=.10f+.17f*hs(i,3,2);BU[i]=mul(v(r*cosf(a),y*.92f,r*sinf(a)),.90f-.25f*R);BR[i]=R;}size_t M=(size_t)G*G*G;g=malloc(M*4);dn=malloc(M*4);FILE*f=fopen("tej.bin","rb");if(f){if(fread(g,4,M,f)==M&&fread(dn,4,M,f)==M){fclose(f);return;}}pthread_t t[2];for(size_t i=0;i<2;i++)pthread_create(t+i,0,bk,(void*)i);for(int i=0;i<2;i++)pthread_join(t[i],0);f=fopen("tej.bin","wb");fwrite(g,4,M,f);fwrite(dn,4,M,f);fclose(f);}
I float smp(float*t,V p){float x=(p.x/GX+1)*.5f*(G-1),y=(p.y+.3f)/(2*GX)*(G-1),z=(p.z/GX+1)*.5f*(G-1);x=cl(x,0,G-1.01f);y=cl(y,0,G-1.01f);z=cl(z,0,G-1.01f);int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;float*q=t+(k*G+j)*G+i;
 return ((q[0]*(1-a)+q[1]*a)*(1-b)+(q[G]*(1-a)+q[G+1]*a)*b)*(1-c)+((q[G*G]*(1-a)+q[G*G+1]*a)*(1-b)+(q[G*G+G]*(1-a)+q[G*G+G+1]*a)*b)*c;}
I V grd(V p){float e=.0088f;return nrm(v(smp(g,v(p.x+e,p.y,p.z))-smp(g,v(p.x-e,p.y,p.z)),smp(g,v(p.x,p.y+e,p.z))-smp(g,v(p.x,p.y-e,p.z)),smp(g,v(p.x,p.y,p.z+e))-smp(g,v(p.x,p.y,p.z-e))));}
typedef struct{float x,z,c,s,k,y;}In;static In in[64];
I V toL(In*i,V p){float x=(p.x-i->x)/i->k,z=(p.z-i->z)/i->k;return v(x*i->c+z*i->s,(p.y-i->y)/i->k,-x*i->s+z*i->c);} I V dL(In*i,V d){return v(d.x*i->c+d.z*i->s,d.y,-d.x*i->s+d.z*i->c);} I V dW(In*i,V d){return v(d.x*i->c-d.z*i->s,d.y,d.x*i->s+d.z*i->c);}
// interseccion en local
static float hitL(V o,V d,float tm){V c=v(0,.70f,0);V q=sub(o,c);float b=dot(q,d),h=b*b-dot(q,q)+1.72f;if(h<0)return -1;h=sqrtf(h);float t=mxf(-b-h,0),te=fminf(-b+h,tm);for(int i=0;i<140&&t<te;i++){V p=add(o,mul(d,t));float s=smp(g,p);if(s<.0012f)return t;t+=mxf(s*.85f,.0015f);}return -1;}

#define NPN 4
static const float PX_[8]={-1.2f,-.4f,.4f,1.2f,-1.2f,-.4f,.4f,1.2f},PZ_[8]={-.4f,-.4f,-.4f,-.4f,.4f,.4f,.4f,.4f};
// laminas: x0 x1 y0 y1 z difusion tinte
static const float PN[NPN][7]={{-1.52f,-.34f,.62f,2.06f,1.16f,.034f,0},{.24f,1.40f,.10f,1.02f,1.32f,.022f,1},{.70f,1.68f,.84f,2.30f,1.04f,.060f,2},{-1.68f,-.92f,.10f,.98f,1.44f,.045f,2}};
// ---- maquina: primitivas volcadas a una rejilla fina. tipo: 1 goma, 2 acero, 3 conducto de luz, 4 anodizado negro
#define HG 600
#define HX 2.3f
#define FAR_ .14f
static float *hg,*he;static unsigned char*hi,*hx;
#define CELL (2*HX/(HG-1))
typedef float (*Pf)(V p,const float*q);
static void splat(V lo,V hh,int id,Pf f,const float*q){int a[3],b[3];float L_[3]={(lo.x-FAR_+HX)/CELL,(lo.y-FAR_)/CELL,(lo.z-FAR_+HX)/CELL},H_[3]={(hh.x+FAR_+HX)/CELL,(hh.y+FAR_)/CELL,(hh.z+FAR_+HX)/CELL};for(int k=0;k<3;k++){a[k]=cl(floorf(L_[k]),0,HG-1);b[k]=cl(ceilf(H_[k]),0,HG-1);}
 for(int z=a[2];z<=b[2];z++)for(int y=a[1];y<=b[1];y++)for(int x=a[0];x<=b[0];x++){float d=f(v(x*CELL-HX,y*CELL,z*CELL-HX),q);size_t i=((size_t)z*HG+y)*HG+x;if(id%8==3){if(d<he[i]){he[i]=d;hx[i]=id;}}else if(d<hg[i]){hg[i]=d;hi[i]=id;}}}
static float fcap(V p,const float*q){V a=v(q[0],q[1],q[2]),ba=sub(v(q[3],q[4],q[5]),a),pa=sub(p,a);float h=cl(dot(pa,ba)/(dot(ba,ba)+1e-9f),0,1);V e=sub(pa,mul(ba,h));float r=q[6];if(q[7]>0){float u=(q[8]+h*sqrtf(dot(ba,ba)))/q[7];u-=floorf(u);r+=q[9]*(sqrtf(cl(1-(2*u-1)*(2*u-1),0,1))-.6f);}return sqrtf(dot(e,e))-r;}
static void cap(V a,V b,float r,int id,float per,float off,float am){float q[10]={a.x,a.y,a.z,b.x,b.y,b.z,r,per,off,am};r+=fabsf(am);splat(v(fminf(a.x,b.x)-r,fminf(a.y,b.y)-r,fminf(a.z,b.z)-r),v(mxf(a.x,b.x)+r,mxf(a.y,b.y)+r,mxf(a.z,b.z)+r),id,fcap,q);}
static float fcyl(V p,const float*q){V a=v(q[0],q[1],q[2]),n=v(q[3],q[4],q[5]);V e=sub(p,a);float h=dot(e,n);V r=sub(e,mul(n,h));float x=sqrtf(dot(r,r))-q[6],y=fabsf(h)-q[7];return fminf(mxf(x,y),0)+sqrtf(mxf(x,0)*mxf(x,0)+mxf(y,0)*mxf(y,0))-.004f;}
static void cyl(V c,V n,float r,float h,int id){n=nrm(n);float q[8]={c.x,c.y,c.z,n.x,n.y,n.z,r,h};float R=sqrtf(r*r+h*h)+.01f;splat(sub(c,v(R,R,R)),add(c,v(R,R,R)),id,fcyl,q);}
static float fbox(V p,const float*q){V e=sub(p,v(q[0],q[1],q[2]));V X=v(q[3],q[4],q[5]),Y=v(q[6],q[7],q[8]),Z=cross(X,Y);float a=fabsf(dot(e,X))-q[9]+q[12],b=fabsf(dot(e,Y))-q[10]+q[12],c=fabsf(dot(e,Z))-q[11]+q[12];
 if(q[13]>0){float u=dot(e,Y)/q[13];u=fabsf(u-floorf(u+.5f));float g=(u-.28f)*q[13];(void)g;if(u>.27f)c+=q[14];if(u>.27f)a+=q[14];}
 return fminf(mxf(a,mxf(b,c)),0)+sqrtf(mxf(a,0)*mxf(a,0)+mxf(b,0)*mxf(b,0)+mxf(c,0)*mxf(c,0))-q[12];}
static void box(V c,V X,V Y,float hx,float hy,float hz,float r,int id,float per,float dep){X=nrm(X);Y=nrm(sub(Y,mul(X,dot(X,Y))));float q[15]={c.x,c.y,c.z,X.x,X.y,X.z,Y.x,Y.y,Y.z,hx,hy,hz,r,per,dep};float R=sqrtf(hx*hx+hy*hy+hz*hz);V Z=cross(X,Y);V e=v(fabsf(X.x)*hx+fabsf(Y.x)*hy+fabsf(Z.x)*hz,fabsf(X.y)*hx+fabsf(Y.y)*hy+fabsf(Z.y)*hz,fabsf(X.z)*hx+fabsf(Y.z)*hy+fabsf(Z.z)*hz);(void)R;splat(sub(c,e),add(c,e),id,fbox,q);}
#define UX v(1,0,0)
#define UY v(0,1,0)
#define UZ v(0,0,1)
static void hose(V p,V c1,V c2,V e,int n,float r,int id,float per,float am){V o=p;float L_=0;for(int j=1;j<=n;j++){float t=j/(float)n,w=1-t;V q=add(add(mul(p,w*w*w),mul(c1,3*w*w*t)),add(mul(c2,3*w*t*t),mul(e,t*t*t)));cap(o,q,r,id,per,L_,am);V d=sub(q,o);L_+=sqrtf(dot(d,d));o=q;}}
static void bolt(V c,V n,float r){cyl(c,n,r,.014f,2);cyl(add(c,mul(nrm(n),.012f)),n,r*.55f,.012f,4);}
static void link_(V a,V b,float w,int k){V d=sub(b,a);float L_=sqrtf(dot(d,d));V Y=mul(d,1/L_),c=mul(add(a,b),.5f);V X=nrm(cross(Y,UZ));box(c,X,Y,w,L_*.5f-.05f,w*.72f,.012f,4,0,0);box(add(c,mul(UZ,w*.72f)),X,Y,w*.45f,L_*.5f-.12f,.012f,.004f,2,0,0);cap(add(add(a,mul(X,w*1.7f)),mul(Y,.06f)),add(add(a,mul(X,w*1.7f)),mul(Y,L_*.55f)),w*.42f,4,0,0,0);cap(add(add(a,mul(X,w*1.7f)),mul(Y,.06f)),add(add(b,mul(X,w*1.7f)),mul(Y,-.06f)),w*.20f,2,0,0,0);
 cap(add(add(c,mul(UZ,w*.74f+.012f)),mul(Y,-L_*.22f)),add(add(c,mul(UZ,w*.74f+.012f)),mul(Y,L_*.22f)),.011f,k*8+3,0,0,0);}
static void joint(V c,float r){cyl(c,UZ,r,.085f,2);cyl(c,UZ,r*.72f,.10f,4);cyl(c,UZ,r*.30f,.112f,2);for(int i=0;i<6;i++){float a=i*1.0472f;cyl(add(c,v(r*.86f*cosf(a),r*.86f*sinf(a),.085f)),UZ,.010f,.008f,4);}}
static void bakeh(){FILE*fh=fopen("hw2.bin","rb");size_t M=(size_t)HG*HG*HG;hg=malloc(M*4);he=malloc(M*4);hi=malloc(M);hx=malloc(M);if(fh){if(fread(hg,4,M,fh)&&fread(hi,1,M,fh)&&fread(he,4,M,fh)&&fread(hx,1,M,fh)){fclose(fh);return;}}for(size_t i=0;i<M;i++){hg[i]=he[i]=FAR_;hi[i]=hx[i]=0;}
 for(int sx=-1;sx<=1;sx+=2){                                       // railes y rejilla portacables
  box(v(sx*1.80f,2.3f,-.30f),UX,UY,.070f,2.3f,.085f,.010f,4,0,0);box(v(sx*1.80f,2.3f,-.212f),UX,UY,.022f,2.3f,.012f,.003f,2,0,0);
  for(int k=0;k<4;k++)cap(v(sx*(1.98f+.07f*k),0,-.42f),v(sx*(1.98f+.07f*k),4.6f,-.42f),.011f,2,0,0,0);for(int k=0;k<16;k++)cap(v(sx*1.93f,.15f+k*.29f,-.405f),v(sx*2.24f,.15f+k*.29f,-.405f),.011f,2,0,0,0);
  for(int q=0;q<2;q++){float y=q?1.62f:.62f;                    // carros con tornillos, brazo articulado y aguja
   box(v(sx*1.80f,y,-.14f),UX,UY,.15f,.19f,.11f,.014f,2,0,0);box(v(sx*1.80f,y,-.02f),UX,UY,.10f,.135f,.030f,.008f,4,.045f,.012f);for(int i=0;i<4;i++)bolt(v(sx*1.80f+(i&1?.118f:-.118f),y+(i&2?.155f:-.155f),-.024f),UZ,.022f);
   V A=v(sx*1.80f,y,.06f),B=v(sx*1.50f,y+(q?.42f:.30f),.10f),C=v(sx*1.17f,y+(q?.10f:.17f),.12f);link_(A,B,.052f,(sx>0)*2+q);link_(B,C,.042f,(sx>0)*2+q+4);joint(A,.092f);joint(B,.078f);joint(C,.058f);
   V T=v(sx*.60f,.72f+(q?.36f:-.02f),.06f);V d=sub(T,C);cap(C,add(C,mul(d,.38f)),.034f,2,.022f,0,.008f);cap(add(C,mul(d,.38f)),add(C,mul(d,.50f)),.026f,((sx>0)*2+q)*8+3,0,0,0);cap(add(C,mul(d,.5f)),T,.013f,2,0,0,0);}}
 box(v(0,2.62f,-.22f),UX,UY,.72f,.17f,.30f,.018f,4,0,0);box(v(0,2.62f,.09f),UX,UY,.50f,.13f,.020f,.006f,2,0,0);box(v(0,2.36f,-.22f),UX,UY,.40f,.10f,.24f,.010f,4,.034f,.028f);box(v(0,2.60f,.12f),UY,UX,.095f,.30f,.016f,.004f,4,.030f,.014f); // cabezal
 box(v(-.86f,2.62f,-.18f),UX,UY,.13f,.24f,.20f,.012f,2,0,0);box(v(.88f,2.56f,-.18f),UX,UY,.14f,.30f,.20f,.012f,4,.05f,.014f);for(int i=0;i<6;i++)bolt(v(-.45f+.18f*i,2.745f,.112f),UZ,.016f);for(int i=0;i<4;i++)bolt(v(-.86f+(i&1?.09f:-.09f),2.62f+(i&2?.19f:-.19f),.024f),UZ,.022f);
 box(v(0,2.98f,-.30f),UX,UY,1.80f,.055f,.070f,.010f,2,0,0);box(v(0,3.55f,-.34f),UX,UY,1.80f,.035f,.050f,.010f,4,0,0);box(v(0,2.90f,-.26f),UX,UY,.10f,.16f,.12f,.01f,4,0,0);
 for(int i=0;i<13;i++){float u=(i+.4f)/13,a=i*2.39996f+.5f,y=1-.72f*u,r=sqrtf(1-y*y);V n=v(r*cosf(a),y,r*sinf(a));V p=add(v(0,.72f,0),mul(n,1.15f));for(int k=0;k<60&&sd0(p)>-.05f;k++)p=sub(p,mul(n,.012f));V q=add(p,mul(n,.17f));int big=i%3==0;float R=big?.052f:.021f+.010f*hs(i,4,4);
  cyl(add(p,mul(n,.075f)),n,R*1.55f,.045f,2);cyl(add(p,mul(n,.105f)),n,R*1.62f,.008f,(i%8)*8+3);cyl(add(p,mul(n,.15f)),n,R*1.30f,.035f,4);cap(sub(p,mul(n,.03f)),q,R*.6f,2,0,0,0);
  V e=v(-.36f+.72f*hs(i,8,1),2.27f,-.36f+.30f*hs(i,5,1));V c1=add(q,mul(n,.62f+.35f*hs(i,2,9)));V c2=v(e.x+.25f*n.x,1.70f,e.z+.30f*n.z);hose(q,c1,c2,e,18,R,1,big?.036f:0,big?.013f:0);}
 for(int i=0;i<5;i++){int s=i&1?1:-1;hose(v(s*(.30f+.12f*i),2.78f,-.30f),v(s*(.35f+.1f*i),3.4f+.1f*i,.05f),v(s*(1.2f+.1f*i),3.3f-.35f*i,.10f),v(s*1.74f,1.15f+.42f*i,-.20f),26,i<2?.060f:.034f,1,i<3?.040f:0,i<3?.014f:0);}
 for(int i=0;i<34;i++){int s=i<20?-1:1;float a=hs(i,1,7),b=hs(i,2,7),c=hs(i,3,7);hose(v(s*(.90f+.05f*a),2.50f+.2f*b,-.05f),v(s*(1.1f+.3f*a),2.0f-.5f*b,.35f+.25f*c),v(s*(1.35f+.25f*b),1.35f-.6f*c,.30f+.2f*a),v(s*(1.72f+.05f*c),.15f+.32f*a,-.10f),20,.0105f,1,0,0);}
 for(int i=0;i<8;i++){int s=PX_[i]<0?-1:1;float x0=PX_[i],z0=PZ_[i];float xr=s*(1.36f+.075f*(i%4)+(z0>0?.0f:.04f)),zr=z0>0?.44f+.05f*(i%4):-.52f-.04f*(i%4);float h=1.95f+.10f*(i%4);V P[6]={v(x0*1.0f,.030f,z0),v(x0,.030f,zr),v(xr,.030f,zr),v(xr,h,zr),v(xr-s*.14f,h+.14f,zr*.6f-.05f),v(s*.70f,h+.14f+.05f*(i%4),-.10f+.05f*(i%4))};for(int j=(fabsf(x0)<1?1:0);j<5;j++)cap(P[j],P[j+1],.0145f,i*8+3,0,0,0);
  for(int j=0;j<3;j++)box(v(xr,.45f+.6f*j,zr),UX,UY,.030f,.022f,.030f,.005f,2,0,0);}
 for(int i=0;i<NPN;i++){const float*q=PN[i];for(int k=0;k<4;k++){float x=k&1?q[1]-.055f:q[0]+.055f,y=k&2?q[3]-.055f:q[2]+.055f;box(v(x,y,q[4]-.028f),UX,UY,.050f,.050f,.014f,.004f,4,0,0);bolt(v(x,y,q[4]+.012f),UZ,.022f);cap(v(x,y,q[4]-.03f),v(x,y,q[4]-.30f),.011f,2,0,0,0);}}
 fh=fopen("hw2.bin","wb");fwrite(hg,4,M,fh);fwrite(hi,1,M,fh);fwrite(he,4,M,fh);fwrite(hx,1,M,fh);fclose(fh);}
I float tri_(const float*G_,int i,int j,int k,float a,float b,float c){const float*q=G_+((size_t)k*HG+j)*HG+i;const size_t Z=(size_t)HG*HG;return ((q[0]*(1-a)+q[1]*a)*(1-b)+(q[HG]*(1-a)+q[HG+1]*a)*b)*(1-c)+((q[Z]*(1-a)+q[Z+1]*a)*(1-b)+(q[Z+HG]*(1-a)+q[Z+HG+1]*a)*b)*c;}
I float smh2(V p,float*em){float x=(p.x/HX+1)*.5f*(HG-1),y=p.y/(2*HX)*(HG-1),z=(p.z/HX+1)*.5f*(HG-1);x=cl(x,0,HG-1.01f);y=cl(y,0,HG-1.01f);z=cl(z,0,HG-1.01f);int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;float m=tri_(hg,i,j,k,a,b,c),e=tri_(he,i,j,k,a,b,c);*em=e;return fminf(m,e);}
I float smh(V p){float e;return smh2(p,&e);}
I V grh(V p){float e=.0055f;return nrm(v(smh(v(p.x+e,p.y,p.z))-smh(v(p.x-e,p.y,p.z)),smh(v(p.x,p.y+e,p.z))-smh(v(p.x,p.y-e,p.z)),smh(v(p.x,p.y,p.z+e))-smh(v(p.x,p.y,p.z-e))));}
static float hitH(V o,V d,float tm){float t0=0,t1=tm;const float lo[3]={-HX+.02f,.01f,-HX+.02f},hb[3]={HX-.02f,2*HX-.02f,HX-.02f};const float*O=&o.x,*D=&d.x;for(int k=0;k<3;k++){float iv=1/(fabsf(D[k])<1e-7f?1e-7f:D[k]),a=(lo[k]-O[k])*iv,b=(hb[k]-O[k])*iv;if(a>b){float q=a;a=b;b=q;}t0=mxf(t0,a);t1=fminf(t1,b);}float t=t0;for(int i=0;i<210&&t<t1;i++){float s=smh(add(o,mul(d,t)));if(s<.0014f)return t;t+=mxf(s*.90f,.0022f);}return -1;}
static const float PX[8]={-1.2f,-.4f,.4f,1.2f,-1.2f,-.4f,.4f,1.2f},PZ[8]={-.4f,-.4f,-.4f,-.4f,.4f,.4f,.4f,.4f};
static V EL[2],EC[2];static const V PC={1.f,1.f,1.f};
#define ST 5.2f
#define PA .052f
typedef struct{V b[64];V al,no;int f;}Out;
#define FEAT(a_,n_) do{if(!O->f){O->f=1;O->al=a_;O->no=n_;}}while(0)
#define LG 104
static float*lf;
I float litp(V p,int i){V l=v(PX[i]-p.x,.006f-p.y,PZ[i]-p.z);float r2=dot(l,l)+.0035f,r=sqrtf(r2);float in_=r;if((i&3)==0||(i&3)==3){int c=0;for(int j=1;j<14;j++)c+=smp(g,add(p,mul(l,j/14.f)))<0;in_=r*(c+.5f)/13.5f;}if(l.y>0)return 0;return fminf(-l.y/r*PA/r2*expf(-ST*in_)*.0796f,.10f);}
I float lite(V p,V L){float t2=.01f;for(int j=0;j<22;j++){float sv=smp(g,add(p,mul(L,t2)));if(sv>-.003f)break;t2+=mxf(-sv,.012f)*1.05f;}return expf(-ST*t2)*.0796f;}
static void*lfw(void*a){for(int z=(int)(size_t)a;z<LG;z+=2)for(int y=0;y<LG;y++)for(int x=0;x<LG;x++){V p=v((x/(LG-1.f)*2-1)*GX,y/(LG-1.f)*2*GX-.3f,(z/(LG-1.f)*2-1)*GX);float*o=lf+10*((z*LG+y)*LG+x);p.y=mxf(p.y,.004f);if(smp(g,p)>.06f){for(int i=0;i<10;i++)o[i]=0;continue;}for(int i=0;i<8;i++)o[i]=litp(p,i);o[8]=lite(p,EL[0]);o[9]=lite(p,EL[1]);}return 0;}
I void lfs(V p,float*r){float x=(p.x/GX+1)*.5f*(LG-1),y=(p.y+.3f)/(2*GX)*(LG-1),z=(p.z/GX+1)*.5f*(LG-1);x=cl(x,0,LG-1.01f);y=cl(y,0,LG-1.01f);z=cl(z,0,LG-1.01f);int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;float*q=lf+10*((k*LG+j)*LG+i);const int X=10,Y=10*LG,Z=10*LG*LG;float w0=(1-a)*(1-b)*(1-c),w1=a*(1-b)*(1-c),w2=(1-a)*b*(1-c),w3=a*b*(1-c),w4=(1-a)*(1-b)*c,w5=a*(1-b)*c,w6=(1-a)*b*c,w7=a*b*c;for(int n=0;n<10;n++)r[n]=q[n]*w0+q[n+X]*w1+q[n+Y]*w2+q[n+X+Y]*w3+q[n+Z]*w4+q[n+X+Z]*w5+q[n+Y+Z]*w6+q[n+X+Y+Z]*w7;}

static void walk(int id,V p,V d,V th,Out*o,unsigned*s,V*elL){ // en local; p justo dentro
 for(int k=0;k<72;k++){float t=-logf(1-rn(s)*.99999f)/ST;V q=add(p,mul(d,t));
  if(q.y<.004f){float tt=(p.y-.004f)/mxf(-d.y,1e-4f);p=add(p,mul(d,tt));p.y=.005f;th=mul(th,.34f);float a=6.2832f*rn(s),r=rn(s),sr=sqrtf(r);d=v(sr*cosf(a),sqrtf(1-r),sr*sinf(a));if(smp(g,p)>0)return;continue;}
  if(smp(g,q)>0)return;p=q;float de=smp(dn,p);V al=v(.9965f,.905f+.035f*de,.868f+.045f*de);al=mul(al,.952f+.046f*de);th=had(th,al);
  {float r[10];lfs(p,r);if(NI>1){float q=0;for(int i=0;i<8;i++)q+=r[i];o->b[id]=add(o->b[id],mul(had(th,PC),q*30));for(int i=0;i<2;i++)o->b[NB-2+i]=add(o->b[NB-2+i],mul(had(th,EC[i]),lite(p,elL[i])*9));}
   else{for(int i=0;i<8;i++)o->b[i]=add(o->b[i],mul(had(th,PC),r[i]*46));for(int i=0;i<2;i++)o->b[8+i]=add(o->b[8+i],mul(had(th,EC[i]),r[8+i]*9));}}
  float a=6.2832f*rn(s),c=2*rn(s)-1,sn=sqrtf(1-c*c);d=v(sn*cosf(a),c,sn*sinf(a));float m=mxf(th.x,mxf(th.y,th.z));if(k>6){float pr=fminf(.985f,m);if(rn(s)>pr)return;th=mul(th,1/pr);}}}
I V soft(V d,int i){float c=dot(d,EL[i]);float w=cl((c-.90f)/.05f,0,1);return mul(EC[i],w*w*(3-2*w)*5.5f);} // reflejo de las cajas de luz
static int sh(V p,V d){for(int i=0;i<NI;i++){V q=toL(in+i,p);if(hitL(q,dL(in+i,d),20)>=0||hitH(q,dL(in+i,d),9)>=0)return 1;}return 0;}
static void trace(V o,V d,Out*O,unsigned*s){V th=v(1,1,1);int lastf=0;for(int bn=0;bn<8;bn++){float T=1e9f;int sh_=-1;if(NI==1){T=d.y<-1e-5f?-o.y/d.y:1e9f;if(T<0)T=1e9f;}else if(d.y<-1e-5f)for(int i=0;i<NI;i++){float t=(in[i].y-o.y)/d.y;if(t<.0005f||t>=T)continue;float x=o.x+d.x*t-in[i].x,z=o.z+d.z*t-in[i].z;if(fabsf(x)<2.32f&&fabsf(z)<1.5f){T=t;sh_=i;}}
  if(NI>1&&d.z<-1e-5f){float t=(-1.5f-o.z)/d.z;if(t>.0005f&&t<T){T=t;sh_=-2;}}int id=-1,hwm=0;for(int i=0;i<NI;i++){In*n=in+i;float dx=n->x-o.x,dz=n->z-o.z,dy=n->y+.7f*n->k-o.y,b=dx*d.x+dy*d.y+dz*d.z,R=1.32f*n->k;if(dx*dx+dy*dy+dz*dz-b*b>R*R||b<-R)continue;float t=hitL(toL(n,o),dL(n,d),T/n->k);if(t>=0&&t*n->k<T){T=t*n->k;id=i;hwm=0;}}
  for(int i=0;i<NI;i++){In*n=in+i;float dx=n->x-o.x,dz=n->z-o.z,q=d.x*d.x+d.z*d.z+1e-9f,b=(dx*d.x+dz*d.z)/q;float ex=dx-b*d.x,ez=dz-b*d.z,R=3.25f*n->k;if(ex*ex+ez*ez>R*R)continue;if(NI>1){float dy=n->y+2.3f-o.y,b3=dx*d.x+dy*d.y+dz*d.z;if(dx*dx+dy*dy+dz*dz-b3*b3>15.8f)continue;}float t=hitH(toL(n,o),dL(n,d),T/n->k);if(t>=0&&t*n->k<T){T=t*n->k;id=i;hwm=1;}}
  {int pi=-1,pn=0;for(int i=0;i<NI;i++){V lo=toL(in+i,o),ld=dL(in+i,d);if(fabsf(ld.z)<1e-5f)continue;for(int k=0;k<NPN;k++){const float*q=PN[k];float t=(q[4]-lo.z)/ld.z*in[i].k;if(t<.004f||t>=T)continue;float x=lo.x+ld.x*t/in[i].k,y=lo.y+ld.y*t/in[i].k;if(x<q[0]||x>q[1]||y<q[2]||y>q[3])continue;T=t;pi=i;pn=k;}}
   if(pi>=0){In*n=in+pi;const float*q=PN[pn];V p=add(o,mul(d,T)),l=toL(n,p),ld=dL(n,d);float e=fminf(fminf(l.x-q[0],q[1]-l.x),fminf(l.y-q[2],q[3]-l.y));
    if(e<.011f){FEAT(v(1,1,1),v(0,1,0));for(int i=0;i<8;i++){float a=PX[i]-l.x,b=l.y,c=PZ[i]-l.z;int bi=NI>1?pi:i;O->b[bi]=add(O->b[bi],mul(th,.34f/(a*a+b*b+c*c+.25f)));}O->b[NB-2]=add(O->b[NB-2],mul(had(th,EC[0]),.16f));th=mul(th,.55f);}
    V w=v(l.x*1.4f+pn*7,l.y*1.1f,pn*3.f);float w1=ns(add(mul(w,1.7f),v(ns(mul(w,1.3f))*2,0,0)))-.5f,w2=ns(add(mul(w,2.3f),v(5,ns(mul(w,1.1f))*2,9)))-.5f;V N_=nrm(v(w1*.42f,w2*.34f,ld.z>0?-1:1));float c=cl(-dot(ld,N_),0,1),F=.045f+.955f*powf(1-c,5);
    FEAT(v(.5f,.5f,.5f),v(0,0,1));O->b[NB-2]=add(O->b[NB-2],mul(had(th,EC[0]),.0075f));O->b[NB-1]=add(O->b[NB-1],mul(had(th,EC[1]),.0045f));
    if(bn<3&&rn(s)<.16f){th=mul(th,F/.16f);V r=sub(ld,mul(N_,2*dot(ld,N_)));d=dW(n,r);lastf=2;}
    else{if(bn<3)th=mul(th,(1-F)/.84f);float sg=q[5];if(rn(s)<.20f)sg*=5.f;float a=6.2832f*rn(s),r=sg*sqrtf(-2*logf(1-rn(s)*.9999f));V u=nrm(cross(ld,UY)),v2=cross(ld,u);ld=nrm(add(ld,add(mul(u,r*cosf(a)),mul(v2,r*sinf(a)))));d=dW(n,ld);V ti=q[6]<.5f?v(.90f,.93f,.95f):q[6]<1.5f?v(.95f,.95f,.95f):v(.78f,.88f,.93f);th=had(th,ti);}
    o=add(p,mul(d,.004f));continue;}}
  if(T>200){for(int i=0;i<2;i++)O->b[NB-2+i]=add(O->b[NB-2+i],had(th,bn?mul(soft(d,i),lastf==1?.015f:lastf==2?.30f:1.5f):v(0,0,0)));return;}
  V p=add(o,mul(d,T));float fog=1;th=mul(th,fog);
  if(id>=0&&hwm){lastf=0;In*n=in+id;V q=toL(n,p),ld=dL(n,d),N_=grh(q);int gx=cl((q.x/HX+1)*.5f*(HG-1)+.5f,0,HG-1),gy=cl(q.y/(2*HX)*(HG-1)+.5f,0,HG-1),gz=cl((q.z/HX+1)*.5f*(HG-1)+.5f,0,HG-1);size_t gi=((size_t)gz*HG+gy)*HG+gx;float em_;smh2(q,&em_);int m=em_<.0030f?hx[gi]:hi[gi];int ci=m/8;int ty=m%8;if(!ty)ty=em_<.0030f?3:4;
   FEAT(ty==3?v(1,1,1):ty==2?v(.6f,.6f,.6f):ty==4?v(.12f,.12f,.12f):v(.2f,.2f,.2f),dW(n,N_));if(ty==3){int bi=NI>1?id:ci%8;O->b[bi]=add(O->b[bi],mul(had(th,PC),3.4f));return;}
   float c=cl(-dot(ld,N_),0,1),F0=ty==2?.50f:ty==4?.075f:.045f,F=F0+(1-F0)*powf(1-c,5),al=ty==2?.045f:ty==4?.010f:.014f;for(int i=0;i<2;i++){V el=dL(n,EL[i]);float k=dot(N_,el);if(k>0)O->b[NB-2+i]=add(O->b[NB-2+i],mul(had(th,EC[i]),k*al*.32f));}
   float ps=F/(F+al);if(rn(s)<ps){th=mul(th,F/ps);V r=sub(ld,mul(N_,2*dot(ld,N_)));float ro=(ty==2?.20f:ty==4?.13f:.26f)*(.6f+.9f*ns(mul(q,9)));d=nrm(add(dW(n,r),mul(v(rn(s)-.5f,rn(s)-.5f,rn(s)-.5f),ro)));}else{th=mul(th,al/(1-ps));V r=nrm(add(N_,mul(nrm(v(rn(s)-.5f,rn(s)-.5f,rn(s)-.5f)),.98f)));d=dW(n,r);}
   o=add(p,mul(dW(n,N_),.012f));continue;}
  if(id>=0){lastf=0;In*n=in+id;V q=toL(n,p),ld=dL(n,d);V N_=grd(q);V b=v(0,0,0);{const float fr[3]={17,52,150},am[3]={.085f,.075f,.060f};for(int k=0;k<3;k++){V u=mul(q,fr[k]);b=add(b,mul(v(ns(u)-.5f,ns(add(u,v(9,9,9)))-.5f,ns(add(u,v(4,14,2)))-.5f),am[k]));}}V Ns=nrm(add(N_,b));V tq=v(1,1,1);{V fq=mul(q,5.2f);V wv=v(ns(add(fq,v(3,1,8))),ns(add(fq,v(7,7,2))),ns(add(fq,v(1,9,4))));float a1=fabsf(2*ns(add(mul(q,4.3f),mul(wv,1.5f)))-1),a2=fabsf(2*ns(add(mul(q,10.5f),mul(wv,2.6f)))-1),a3=fabsf(2*ns(add(mul(q,25.f),mul(wv,5.2f)))-1);float ma=cl((ns(add(mul(q,3.1f),v(5,5,5)))-.30f)*2.6f,0,1);float ve=powf(1-a1,18)*.70f+powf(1-a2,13)*.40f+powf(1-a3,9)*.22f*ma;V qc=sub(q,v(0,.72f,0)),wq=warp(q);float f3,su=cl(sul(q,nrm(add(qc,mul(wq,.34f))),wq,&f3)/.10f,0,1);float mo=ns(mul(q,8.5f))*.6f+ns(mul(q,33))*.4f;tq=had(v(1-.34f*ve,1-.82f*cl(ve,0,1),1-.76f*cl(ve,0,1)),v(1-.18f*su,1-.52f*su,1-.50f*su));tq=had(tq,v(1.02f-.08f*mo,1.05f-.20f*mo,1.05f-.17f*mo));}FEAT(tq,dW(n,Ns));float c=cl(-dot(ld,Ns),0,1),F=.045f+.955f*powf(1-c,5);
   if(rn(s)<cl(F*1.5f+.05f,0,.9f)){float pr=cl(F*1.5f+.05f,0,.9f);th=mul(th,F/pr);V r=sub(ld,mul(Ns,2*dot(ld,Ns)));d=nrm(add(dW(n,r),mul(v(rn(s)-.5f,rn(s)-.5f,rn(s)-.5f),.020f+.05f*ns(mul(q,6)))));o=add(p,mul(dW(n,N_),.010f));continue;}
   th=mul(th,(1-F)/(1-cl(F*1.5f+.05f,0,.9f)));V el[2]={dL(n,EL[0]),dL(n,EL[1])};V rd=nrm(add(mul(ld,.72f),mul(N_,-.35f)));th=had(th,tq);walk(id,sub(q,mul(N_,.006f)),rd,th,O,s,el);return;}
  if(sh_==-2){FEAT(v(0,0,0),v(0,0,1));return;}
  // chip
  FEAT(v(.15f,.15f,.15f),v(0,1,0));
  lastf=1;
  int ni=0;float bd=1e9;if(sh_>=0)ni=sh_;(void)bd;V q=toL(in+ni,p);float mt=0,nu=0;{float x=(q.x+6)/12*CN,y=(q.z+6)/12*CN;if(x>1&&y>1&&x<CN-2&&y<CN-2){int i=x,j=y;float a=x-i,b=y-j;float*c=chip+2*(j*CN+i);mt=(c[0]*(1-a)+c[2]*a)*(1-b)+(c[2*CN]*(1-a)+c[2*CN+2]*a)*b;nu=(c[1]*(1-a)+c[3]*a)*(1-b)+(c[2*CN+1]*(1-a)+c[2*CN+3]*a)*b;}}
  for(int i=0;i<8;i++){float a=q.x-PX[i],b=q.z-PZ[i],r=sqrtf(a*a+b*b);if(r<.135f){float w=cl((.135f-r)/.012f,0,1);int bi=NI>1?ni:i;O->b[bi]=add(O->b[bi],mul(had(th,PC),w*(1.6f)*(.55f+.45f*cl(1-r/.13f,0,1))));}}
  for(int i=0;i<2;i++){if(EL[i].y>0){float w=(.016f+.10f*mt+.42f*nu)*EL[i].y*.32f;if(!sh(add(p,v(0,.003f,0)),EL[i]))O->b[NB-2+i]=add(O->b[NB-2+i],mul(had(th,EC[i]),w));}}
  float cn=cl(-d.y,0,1),F=(.05f+.52f*mt)+(1-.05f-.52f*mt)*powf(1-cn,5)*.85f;F*=1-.8f*nu;float al=.016f+.05f*mt+.45f*nu;float ps=F/(F+al);o=add(p,v(0,.0035f,0));
  if(rn(s)<ps){th=mul(th,F/ps);if(mt>.05f)th=had(th,v(1,.93f,.86f));float ro=.045f+.10f*mt+.05f*ns(mul(q,5));V r=v(d.x,-d.y,d.z);d=nrm(add(r,mul(v(rn(s)-.5f,rn(s)-.5f,rn(s)-.5f),ro*1.6f)));if(d.y<.002f)d.y=.002f;}
  else{th=mul(th,al/(1-ps));float a=6.2832f*rn(s),r=rn(s),sr=sqrtf(r);d=v(sr*cosf(a),sqrtf(1-r),sr*sinf(a));}
  if(mxf(th.x,th.y)<.004f)return;}}
static void depth(const char*fn){V f=nrm(sub(A_,E)),r=nrm(cross(f,fabsf(f.y)>.985f?v(0,0,-1):v(0,1,0))),u=cross(r,f);float*D=malloc((size_t)W*H*8);for(int y=0;y<H;y++)for(int x=0;x<W;x++){float px=(2*(x+.5f)-W)/H*FOV,py=-(2*(y+.5f)-H)/H*FOV;V d=nrm(add(f,add(mul(r,px),mul(u,py))));float T=d.y<0?-E.y/d.y:60,P=0;float t=hitL(E,d,T);if(t>0&&t<T)T=t;t=hitH(E,d,T);if(t>0&&t<T)T=t;for(int k=0;k<NPN;k++){const float*q=PN[k];float tt=(q[4]-E.z)/d.z;if(tt<0||tt>T)continue;float X=E.x+d.x*tt,Y=E.y+d.y*tt;if(X>q[0]&&X<q[1]&&Y>q[2]&&Y<q[3]&&(P==0||tt<P))P=tt;}float c=dot(d,f);D[2*(y*W+x)]=T*c;D[2*(y*W+x)+1]=P*c;}FILE*o=fopen(fn,"wb");fwrite(D,8,(size_t)W*H,o);fclose(o);}
static int nx;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;static float DOF,FD;
static void*work(void*_){V f=nrm(sub(A_,E)),r=nrm(cross(f,fabsf(f.y)>.985f?v(0,0,-1):v(0,1,0))),u=cross(r,f);Out O;for(;;){pthread_mutex_lock(&mu);int y=nx++;pthread_mutex_unlock(&mu);if(y>=H)break;for(int x=0;x<W;x++){unsigned s=(y*73856093u)^(x*19349663u)^0x9e3779b9u;if(!s)s=1;for(int i=0;i<4;i++)rn(&s);float*o=buf+(size_t)NB*3*(y*W+x);
  for(int k=0;k<SPP;k++){memset(&O,0,sizeof(V)*NB);O.f=0;O.al=O.no=v(0,0,0);float px=(2*(x+rn(&s))-W)/H*FOV,py=-(2*(y+rn(&s))-H)/H*FOV;V d=nrm(add(f,add(mul(r,px),mul(u,py))));V e=E;if(DOF>0){V fp=add(E,mul(d,FD/dot(d,f)));float a=6.2832f*rn(&s),q=DOF*sqrtf(rn(&s));e=add(E,add(mul(r,q*cosf(a)),mul(u,q*sinf(a))));d=nrm(sub(fp,e));}
   trace(e,d,&O,&s);{float*q=fe+(size_t)6*(y*W+x);q[0]+=O.al.x/SPP;q[1]+=O.al.y/SPP;q[2]+=O.al.z/SPP;q[3]+=O.no.x/SPP;q[4]+=O.no.y/SPP;q[5]+=O.no.z/SPP;}for(int b=0;b<NB;b++){float m=mxf(O.b[b].x,mxf(O.b[b].y,O.b[b].z));float c=m>14?14/m:1;o[b*3]+=O.b[b].x*c/SPP;o[b*3+1]+=O.b[b].y*c/SPP;o[b*3+2]+=O.b[b].z*c/SPP;}}}}return 0;}
// w out W H SPP campo ex ey ez ax ay az fov dof focus
int main(int c,char**a){W=atoi(a[2]);H=atoi(a[3]);SPP=atoi(a[4]);int fi=atoi(a[5]);E=v(atof(a[6]),atof(a[7]),atof(a[8]));A_=v(atof(a[9]),atof(a[10]),atof(a[11]));FOV=atof(a[12]);DOF=atof(a[13]);FD=atof(a[14]);
 bake();bakeh();chip=malloc((size_t)CN*CN*8);FILE*f=fopen("chip.bin","rb");if(!fread(chip,8,(size_t)CN*CN,f))return 1;fclose(f);
 EL[0]=nrm(v(-.60f,.52f,-.95f));EC[0]=v(.62f,.80f,1.0f);EL[1]=nrm(v(.98f,.50f,-.25f));EC[1]=v(1.f,.86f,.78f);if(!fi){NI=1;in[0]=(In){0,0,1,0,1};NB=10;}else{NI=45;NB=47;for(int i=0;i<45;i++){int q=i%9,r=i/9;in[i]=(In){(q-4)*4.66f,0,1,0,1,(4-r)*4.60f};}}
 lf=malloc((size_t)LG*LG*LG*40);{pthread_t p[2];for(size_t i=0;i<2;i++)pthread_create(p+i,0,lfw,(void*)i);for(int i=0;i<2;i++)pthread_join(p[i],0);}
 if(SPP==0){depth(a[1]);return 0;}
 buf=calloc((size_t)W*H*NB*3,4);fe=calloc((size_t)W*H*6,4);pthread_t p[2];for(int i=0;i<2;i++)pthread_create(p+i,0,work,0);for(int i=0;i<2;i++)pthread_join(p[i],0);f=fopen(a[1],"wb");fwrite(buf,4,(size_t)W*H*NB*3,f);fclose(f);{char nm[400];snprintf(nm,400,"%s.fe",a[1]);f=fopen(nm,"wb");fwrite(fe,4,(size_t)W*H*6,f);fclose(f);}return 0;}
