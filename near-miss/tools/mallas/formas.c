// NEAR MISS · las 14 formas, cada una una fórmula (distancia con signo). empaqueta.py las convierte en mallas
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef struct{float x,y,z;}V;
#define v(a,b,c) ((V){a,b,c})
#define I static inline
I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} I V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
I float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} I V nrm(V a){return mul(a,1.f/sqrtf(dot(a,a)+1e-20f));} I V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
I float cl(float x){return x<0?0:x>1?1:x;} I float mx(float a,float b){return a>b?a:b;} I float mn(float a,float b){return a<b?a:b;}
I float rnd(uint32_t*s){*s=*s*1664525u+1013904223u;uint32_t h=*s;h^=h>>15;h*=2246822519u;h^=h>>13;return (h&0xffffff)/16777216.f;}
I float n3(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float r=0;for(int i=0;i<8;i++){uint32_t h=(X+(i&1))*374761393u+(Y+(i>>1&1))*668265263u+(Z+(i>>2))*1440662683u;h=(h^(h>>13))*1274126177u;h^=h>>16;r+=(h&0xffff)/65535.f*((i&1)?a:1-a)*((i>>1&1)?b:1-b)*((i>>2)?c:1-c);}return r;}

typedef struct{V c;float s,B;int ty;float m[9];}P;static P bo[2];static V tip[2];static float Ig=1,dens=1,amb=1;static V sun;static float sI=1;static int gm;
I float len2(float a,float b){return sqrtf(a*a+b*b);}
I float bx(V p,float x,float y,float z){x=fabsf(p.x)-x;y=fabsf(p.y)-y;z=fabsf(p.z)-z;float X=mx(x,0),Y=mx(y,0),Z=mx(z,0);return sqrtf(X*X+Y*Y+Z*Z)+mn(mx(x,mx(y,z)),0);}
I float rb(V p,float x,float y,float z,float r){return bx(p,x-r,y-r,z-r)-r;}
I float cyx(V p,float h,float r){float a=len2(p.y,p.z)-r,b=fabsf(p.x)-h;return mn(mx(a,b),0)+len2(mx(a,0),mx(b,0));}
I float cyy(V p,float h,float r){return cyx(v(p.y,p.x,p.z),h,r);} I float cyz(V p,float h,float r){return cyx(v(p.z,p.y,p.x),h,r);}
I float seg(V p,V a,V b,float r){V q=sub(p,a),u=sub(b,a);float h=cl(dot(q,u)/dot(u,u));q=sub(q,mul(u,h));return sqrtf(dot(q,q))-r;}
I V T(V p,float x,float y,float z){return v(p.x-x,p.y-y,p.z-z);}
I V rx(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x,c*p.y+s*p.z,-s*p.y+c*p.z);}
I V rz(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x+s*p.y,-s*p.x+c*p.y,p.z);}
#define U(e,k) {float _e=(e);if(_e<d){d=_e;*mt=k;}}
// ala solar plegable a lo largo de +x: n tramos, zigzag de acordeon
I float ala(V p,float x0,int n,float w,float hz,float zg,int*mt){float d=1e9,L=n*w;float x=p.x-x0;float dd=bx(T(p,x0+L/2,0,0),L/2+.1f,zg+.06f,hz+.06f);if(dd>.5f){*mt=0;return dd;}
 int i=floorf(x/w);if(i<0)i=0;if(i>n-1)i=n-1;for(int j=i-1;j<=i+1;j++){if(j<0||j>=n)continue;float s=(j&1)?-1:1;V q=T(p,x0+(j+.5f)*w,0,0);q=rz(q,s*atanf(zg/w));U(bx(q,w*.5f-.012f,.008f,hz),0);U(bx(T(q,0,-.014f,0),w*.5f-.03f,.006f,.02f),2);U(bx(T(q,0,-.014f,hz*.62f),w*.5f-.03f,.006f,.014f),2);U(bx(T(q,0,-.014f,-hz*.62f),w*.5f-.03f,.006f,.014f),2);}
 float xe=x-roundf(x/w)*w;U(cyz(v(xe,p.y,p.z),hz+.015f,.016f),2);return mx(d,x-L-.03f);}
static float obj(int ty,V p,int*mt){float d=1e9;int k;*mt=2;
 if(ty==0||ty==1){// Starlink: 0 = dos alas (serie 30000), 1 = un ala (serie 5000)
  U(rb(p,1.15f,.075f,.72f,.02f),2);
  {float X=fabsf(p.x)-.56f,Z=fabsf(p.z)-.34f;U(rb(v(X,p.y+.10f,Z),.50f,.035f,.29f,.01f),4);} // antenas de fase, cara inferior
  {float z=p.z-roundf(cl((p.z+.6f)/1.2f)*4)*.3f+.6f;U(bx(v(p.x,p.y-.095f,z),1.08f,.022f,.018f),2);}
  U(rb(T(p,-.45f,.16f,.2f),.30f,.09f,.24f,.02f),1);U(rb(T(p,.42f,.14f,-.22f),.22f,.07f,.30f,.02f),1);U(cyy(T(p,.55f,.16f,.32f),.09f,.15f),2);U(cyy(T(p,-.72f,.17f,-.38f),.10f,.10f),4);
  U(seg(p,v(-1.1f,.12f,.6f),v(1.1f,.12f,.6f),.022f),2);
  if(ty==0){V q=v(fabsf(p.x),p.y,p.z);U(bx(T(q,1.32f,.02f,0),.20f,.03f,.10f),2);q=rx(T(q,0,.02f,0),p.x>0?.55f:.42f);U(ala(q,1.52f,9,.42f,.78f,.045f,&k),k);}
  else{U(bx(T(p,1.30f,.02f,0),.18f,.03f,.09f),2);U(ala(rx(T(p,0,.02f,0),.9f),1.48f,11,.40f,.62f,.05f,&k),k);}
 }else if(ty==2){// cubesat 1.5U con aletas
  U(rb(p,.80f,.50f,.50f,.012f),2);d=mx(d,-(rb(v(p.x,fabsf(p.y)-.52f,p.z),.70f,.045f,.41f,.01f)));U(bx(p,.71f,.482f,.42f),0);d=mx(d,-rb(v(p.x,p.y,fabsf(p.z)-.52f),.70f,.41f,.04f,.01f));U(bx(p,.71f,.42f,.488f),4);
  U(cyx(T(p,-.84f,.08f,0),.07f,.25f),2);d=mx(d,-cyx(T(p,-.92f,.08f,0),.09f,.19f));U(cyx(T(p,-.82f,.08f,0),.012f,.19f),4);
  for(int s=-1;s<=1;s+=2){V q=rz(T(p,.80f,s*.50f,0),s*1.08f);U(bx(T(q,.76f,0,0),.72f,.012f,.46f),0);U(bx(T(q,.76f,-.016f*s,0),.73f,.006f,.02f),2);U(cyz(q,.40f,.028f),2);}
  U(seg(p,v(.7f,.3f,.5f),v(.2f,.55f,2.1f),.010f),2);U(seg(p,v(.7f,-.3f,-.5f),v(.5f,-.7f,-2.0f),.010f),2);
  {V q=v(p.x-.0f,p.y-.51f,p.z);U(cyy(T(q,.35f,0,.28f),.02f,.05f),2);U(cyy(T(q,-.4f,0,-.2f),.03f,.07f),4);}
 }else if(ty==3){// etapa superior de cohete
  float r=len2(p.y,p.z),x=p.x;float dent=.035f*n3(mul(p,2.1f))+.10f*expf(-(powf(x-.35f,2)+powf(p.y-.75f,2)+powf(p.z-.45f,2))*9);
  float e;{float X=fabsf(x)-.85f;X=mx(X,0);e=sqrtf(X*X*2.6f+r*r)-.92f;e=e*.62f+dent;}U(e,3);
  for(int i=0;i<3;i++){float X=x+.85f-i*.85f;U(len2(X,r-.915f)-.028f,2);}
  {float X=x-1.35f;U(mx(fabsf(X)-.10f,fabsf(r-.62f)-.05f),2);}
  // tobera hueca
  {float X=x-1.42f,R=.24f+.40f*sqrtf(mx(X,0)/1.15f)+.05f*mx(X,0);float n=mx(fabsf(r-R)-.018f,fabsf(X-.575f)-.575f);U(n*.8f,3);float y2=x-2.57f;U(mx(fabsf(y2)-.02f,fabsf(r-.70f)-.03f),2);}
  U(cyx(T(p,1.38f,0,0),.12f,.27f),3);
  // adaptador delantero con montantes
  {U(len2(x+1.95f,r-.55f)-.035f,2);float a=atan2f(p.z,p.y),w=6.28318f/10,ai=roundf(a/w)*w;float ca=cosf(ai),sa=sinf(ai);V q=v(x,ca*p.y+sa*p.z,-sa*p.y+ca*p.z);U(seg(q,v(-1.95f,.55f,-.12f),v(-1.2f,.70f,.12f),.017f),2);U(seg(q,v(-1.95f,.55f,.12f),v(-1.2f,.70f,-.12f),.017f),2);}
  U(seg(p,v(-.9f,.93f,.12f),v(.95f,.93f,.12f),.045f),2);{float a=.7f;V q=rx(p,a);U(seg(q,v(-.8f,.95f,0),v(.9f,.95f,0),.022f),2);}
  U(seg(p,v(1.3f,.55f,.2f),v(2.0f,.95f,.55f),.014f),2);U(seg(p,v(2.0f,.95f,.55f),v(2.5f,.85f,1.0f),.011f),2);
 }else if(ty==4){// fragmento arrugado de panel nido de abeja
  float wy=.50f*(n3(v(p.x*1.1f+3,1,p.z*1.1f))-.5f)*2+.085f*(n3(v(p.x*2.7f,5,p.z*2.7f))-.5f)*2+.20f*p.x*p.x*(p.x>0?1:-.35f)+.05f*fabsf(n3(v(p.x*4.5f,2,p.z*4.5f))-.5f);
  float y=p.y-wy;float a=atan2f(p.z,p.x),r=len2(p.x*.78f,p.z);float ca=cosf(a),sa=sinf(a);float R=.95f+.75f*(n3(v(ca*1.6f+5,sa*1.6f,3))-.35f)+.55f*fabsf(n3(v(ca*5+1,sa*5,7))-.5f)+.20f*fabsf(n3(v(ca*17,sa*17,9))-.5f);
  float o=(r-R)*.55f;float hole=(.30f+.22f*n3(v(p.x*6,p.z*6,2))-len2(p.x+.35f,p.z-.30f))*.6f,ho2=(.15f+.12f*n3(v(p.x*9,p.z*9,4))-len2(p.x-.62f,p.z+.42f))*.6f;o=mx(o,mx(hole,ho2));
  float peel=n3(v(p.x*1.9f+8,p.z*1.9f,6))-.52f;float th=.060f;
  // celdas hexagonales
  float hx=p.x/.085f,hz=p.z/.085f;float q1=hx-floorf(hx/1.f)*1.f-.5f,q2=hz/1.732f-floorf(hz/1.732f)-.5f;float h1=len2(q1,q2*1.732f);float r1=hx+.5f-floorf(hx+.5f)-.5f,r2=hz/1.732f+.5f-floorf(hz/1.732f+.5f)-.5f;h1=mn(h1,len2(r1,r2*1.732f));float cel=(.43f-h1)*.085f;
  float base=mx(fabsf(y)-th,o)*.55f;float core=peel>0?mx(base,mn(cel,y+th*.55f)*.55f):base;U(core,peel>0?2:3);
  {float y3=y+.12f+.25f*mx(0,p.x);U(mx(fabsf(y3)-.006f,mx(o+.10f,-(p.x+.1f)))*.5f,1);}
  U(seg(p,v(-1.0f,-.05f,-.5f),v(-1.9f,.55f,-.9f),.030f),2);U(seg(p,v(-1.9f,.55f,-.9f),v(-2.25f,.35f,-1.35f),.026f),2);U(seg(p,v(.2f,.0f,.9f),v(.55f,.65f,1.75f),.022f),2);U(seg(p,v(.9f,.2f,-.4f),v(1.75f,.75f,-1.05f),.016f),2);U(seg(p,v(.9f,.2f,-.3f),v(1.55f,1.05f,-.7f),.011f),2);U(seg(p,v(1.55f,1.05f,-.7f),v(2.05f,.95f,-.35f),.009f),2);
  {V q=T(p,-2.0f,-.55f,.6f);q=rz(rx(q,.7f),.5f);U(bx(q,.16f,.012f,.10f),2);q=T(p,1.65f,-.45f,.75f);q=rz(rx(q,1.7f),1.1f);U(bx(q,.10f,.010f,.15f),2);q=T(p,.4f,-.85f,-.9f);q=rx(q,.5f);U(bx(q,.07f,.05f,.012f),2);}
 }else if(ty==5){// satelite sovietico: cilindro presurizado con dos paneles
  float r=len2(p.y,p.z);U(cyx(p,1.05f,.60f)-.05f,1);U(cyx(T(p,-1.35f,0,0),.28f,.46f)-.03f,2);{float X=mx(p.x-1.05f,0);U(mx((sqrtf(X*X*3+r*r)-.62f)*.6f,-(p.x-.9f)),3);}
  for(int i=0;i<4;i++)U(len2(p.x+.95f-i*.62f,r-.66f)-.024f,2);
  {float a=atan2f(p.z,p.y),w=6.28318f/12,ai=roundf(a/w)*w;V q=v(p.x,cosf(ai)*p.y+sinf(ai)*p.z,-sinf(ai)*p.y+cosf(ai)*p.z);U(bx(T(q,-.02f,.675f,0),.98f,.014f,.016f),2);}
  {V q=v(p.x,p.y,fabsf(p.z));U(seg(q,v(.1f,0,.6f),v(.1f,0,1.15f),.045f),2);V w=v(q.z-1.15f,p.y,p.x-.1f);w=rx(w,.30f);U(ala(w,0,5,.44f,.68f,.0f,&k),k);U(bx(T(w,1.1f,-.02f,.70f),1.12f,.02f,.016f),2);U(bx(T(w,1.1f,-.02f,-.70f),1.12f,.02f,.016f),2);}
  for(int i=0;i<3;i++){float a=i*2.094f+.5f;U(seg(p,v(-1.6f,.3f*cosf(a),.3f*sinf(a)),v(-2.7f,1.05f*cosf(a),1.05f*sinf(a)),.013f),2);}
  {V q=T(p,-1.85f,0,0);float R=len2(q.y,q.z);U(mx(fabsf(q.x+.75f*R*R-.05f)-.010f,R-.42f)*.7f,2);U(seg(q,v(0,0,0),v(-.42f,0,0),.022f),4);}
  U(seg(p,v(.6f,.6f,.1f),v(.75f,1.75f,.3f),.012f),2);U(rb(T(p,.35f,.74f,-.05f),.26f,.12f,.20f,.02f),1);U(rb(T(p,-.5f,-.72f,.1f),.20f,.10f,.24f,.02f),2);
 }else if(ty==8){// 3U tipo Dove: cuerpo largo, dos alas anchas y tapa
  U(rb(p,.30f,.92f,.30f,.012f),2);U(bx(p,.27f,.80f,.306f),0);U(cyy(T(p,0,-.95f,0),.10f,.22f),4);
  {V q=v(fabsf(p.x)-.30f,p.y-.88f,p.z);q=rz(q,-.10f);U(bx(T(q,.95f,0,0),.92f,.010f,.29f),0);U(bx(T(q,.95f,-.014f,0),.93f,.006f,.016f),2);U(bx(T(q,.95f,.0f,.60f),.92f,.010f,.27f),0);U(bx(T(q,.95f,0,-.60f),.92f,.010f,.27f),0);}
  {V q=rx(T(p,0,-.92f,.30f),.6f);U(bx(T(q,0,0,.32f),.28f,.010f,.30f),2);}U(seg(p,v(.2f,-.6f,.3f),v(.5f,-1.2f,1.5f),.010f),2);
 }else if(ty==9){// OneWeb: bus trapecial y dos alas en brazos
  {V q=p;float w=.62f-.20f*q.y;U(rb(v(q.x/(w/.62f),q.y,q.z/(w/.62f)),.60f,.62f,.45f,.03f)*.75f,2);}U(rb(T(p,0,.66f,0),.42f,.05f,.34f,.01f),2);U(rb(T(p,0,-.70f,0),.72f,.05f,.52f,.01f),4);
  for(int i=0;i<4;i++)U(bx(T(p,-.54f+i*.36f,-.78f,0),.13f,.05f,.46f),2);
  {V q=v(fabsf(p.x),p.y,p.z);U(seg(q,v(.5f,.1f,0),v(1.15f,.30f,0),.028f),2);V w=rx(T(q,1.15f,.30f,0),.5f);U(ala(w,0,3,.62f,.52f,.0f,&k),k);}
  U(cyy(T(p,.2f,.76f,.1f),.10f,.08f),2);U(seg(p,v(-.3f,.6f,.2f),v(-.5f,1.5f,.4f),.010f),2);
 }else if(ty==10){// telescopio: barril y tres paneles
  float r=len2(p.y,p.z);U(cyx(p,1.0f,.46f)-.02f,1);d=mx(d,-cyx(T(p,.75f,0,0),.40f,.40f));U(cyx(T(p,.42f,0,0),.02f,.40f),4);U(cyx(T(p,-1.12f,0,0),.14f,.56f),2);
  for(int i=0;i<4;i++)U(len2(p.x+.7f-i*.52f,r-.49f)-.020f,2);{V q=rz(T(p,1.02f,.46f,0),-.9f);U(bx(T(q,.0f,.40f,0),.012f,.40f,.40f),2);}
  for(int i=0;i<3;i++){V q=rx(p,i*2.094f+.3f);U(bx(T(q,-1.05f,1.55f,0),.38f,1.0f,.010f),0);U(bx(T(q,-1.05f,1.55f,-.016f),.014f,1.0f,.006f),2);U(seg(q,v(-1.05f,.5f,0),v(-1.05f,.62f,0),.05f),2);}
 }else if(ty==11){// tira arrancada con celosia
  float wy=.35f*sinf(p.x*1.15f+.6f)+.12f*n3(v(p.x*2.6f,3,p.z*2.f)),a=.35f*sinf(p.x*.8f);V q=rx(v(p.x,p.y-wy,p.z),a);float jag=.10f*fabsf(n3(v(p.x*5,8,1))-.5f)*2;
  U(mx(fabsf(q.y)-.018f,mx(fabsf(q.z)-.30f+jag,fabsf(q.x+.25f*n3(v(q.z*8,1,4)))-1.65f))*.6f,3);
  for(int s=-1;s<=1;s+=2)U(mx(len2(q.y-.10f*(s+1),q.z-s*.30f)-.022f,fabsf(q.x)-1.75f)*.75f,2);
  {float X=q.x-roundf(cl((q.x+1.5f)/3)*8)*.375f+1.5f;U(bx(v(X,q.y-.10f,q.z),.012f,.012f,.30f)*.75f,2);}
  U(seg(p,v(1.4f,.5f,.2f),v(2.1f,1.1f,.5f),.014f),2);U(seg(p,v(2.1f,1.1f,.5f),v(2.2f,.6f,1.0f),.011f),2);{V w=rz(T(p,-2.1f,.6f,.3f),.8f);U(bx(w,.14f,.010f,.09f),2);}
 }else if(ty==12){// cubo 1U/microsatelite con cuatro antenas de cinta
  U(rb(p,.62f,.62f,.62f,.015f),2);{V q=v(fabsf(p.x),fabsf(p.y),fabsf(p.z));U(bx(q,.54f,.54f,.634f),0);U(bx(q,.54f,.634f,.54f),0);U(bx(q,.634f,.54f,.54f),4);}U(cyz(T(p,.1f,.05f,.66f),.05f,.20f),2);
  {float a=.785f;V q=v(p.x,cosf(a)*p.y+sinf(a)*p.z,-sinf(a)*p.y+cosf(a)*p.z);q=v(p.x,fabsf(p.y),fabsf(p.z));U(seg(q,v(-.6f,.55f,.55f),v(-1.0f,1.6f,1.6f),.013f),2);}
 }else if(ty==13){// 6U con ala de pelicula fina
  U(rb(p,.42f,.60f,.28f,.012f),2);U(bx(p,.36f,.54f,.288f),0);U(bx(p,.428f,.52f,.22f),4);
  float w=.07f*(n3(v(p.x*2,p.y*2,1))-.5f)*2;V q=v(p.x,p.y-1.9f,p.z-w);U(mx(bx(q,1.15f,1.05f,.007f),-(fabsf(q.x)+fabsf(q.y)<.12f?1.f:-1.f))*.7f,1);
  {V e=v(fabsf(p.x),p.y-1.9f,p.z);U(seg(e,v(0,-1.2f,0),v(1.2f,-1.05f,0),.018f),2);U(seg(e,v(1.2f,-1.05f,0),v(1.2f,1.08f,0),.012f),2);U(seg(e,v(0,1.08f,0),v(1.2f,1.08f,0),.012f),2);}U(seg(p,v(0,.6f,0),v(0,.75f,0),.05f),2);
 }else if(ty==7){// objeto sin identificar: bulto envuelto en manta termica
  V q=p;float w=.10f*(n3(mul(p,1.7f))-.5f)*2;U((rb(q,.95f,.62f,.66f,.10f)+w)*.8f,1);U(cyx(T(p,-1.02f,0,0),.09f,.44f),2);U(fabsf(cyx(T(p,-1.16f,0,0),.05f,.47f))-.012f,2);U((rb(T(p,.35f,.66f,.05f),.36f,.20f,.30f,.06f)+w)*.8f,1);
  for(int i=0;i<3;i++){float X=p.x+.55f-i*.55f;float e=rb(v(p.x,p.y,p.z),.97f,.64f,.68f,.10f)+w;U(mx(fabsf(X)-.018f,fabsf(e)-.014f)*.8f,4);}
  U(seg(p,v(.8f,-.5f,.5f),v(1.7f,-1.1f,1.0f),.012f),2);U(seg(p,v(.5f,.8f,-.1f),v(.65f,1.8f,-.35f),.011f),2);
 }else{// satelite de bus cuadrado, un ala y antenas
  U(rb(p,.62f,.78f,.62f,.03f),1);U(rb(T(p,0,.82f,0),.66f,.035f,.66f,.01f),2);U(rb(T(p,0,-.82f,0),.66f,.035f,.66f,.01f),2);{V q=v(fabsf(p.x)-.62f,p.y,fabsf(p.z)-.62f);U(bx(q,.03f,.80f,.03f),2);}
  U(rb(T(p,0,-.92f,0),.52f,.06f,.52f,.01f),4);U(cyy(T(p,.25f,.95f,-.2f),.12f,.16f),2);U(cyy(T(p,-.3f,.90f,.25f),.07f,.10f),4);
  U(bx(T(p,-.78f,0,0),.18f,.03f,.08f),2);{V q=v(-p.x,p.y,p.z);q=rx(q,-.75f);U(ala(q,.95f,6,.50f,.66f,.02f,&k),k);}
  {V q=rz(T(p,1.02f,-.30f,.25f),-.5f);float R=len2(q.y,q.z);U(mx(fabsf(q.x-.55f*R*R)-.012f,R-.48f)*.7f,2);U(seg(q,v(0,0,0),v(.42f,0,0),.016f),2);U(seg(p,v(.6f,-.1f,.2f),v(1.0f,-.28f,.25f),.03f),2);}
  U(seg(p,v(.5f,.8f,.5f),v(1.1f,1.9f,.9f),.011f),2);
 }
 return d;}
I V tol(const P*o,V p){p=mul(sub(p,o->c),1/o->s);return v(o->m[0]*p.x+o->m[1]*p.y+o->m[2]*p.z,o->m[3]*p.x+o->m[4]*p.y+o->m[5]*p.z,o->m[6]*p.x+o->m[7]*p.y+o->m[8]*p.z);}
I V tow(const P*o,V q){return v(o->m[0]*q.x+o->m[3]*q.y+o->m[6]*q.z,o->m[1]*q.x+o->m[4]*q.y+o->m[7]*q.z,o->m[2]*q.x+o->m[5]*q.y+o->m[8]*q.z);}
I float sdb(const P*o,V p,int*mt){V q=sub(p,o->c);float l=sqrtf(dot(q,q));if(l>o->B*o->s+.6f)return l-o->B*o->s;return obj(o->ty,tol(o,p),mt)*o->s*.92f;}
I float map(V p,int*id){int ma=2,mb=2;float a=sdb(&bo[0],p,&ma),b=sdb(&bo[1],p,&mb);if(a<b){*id=ma;return a;}*id=8+mb;return b;}
I V grad(V p){float e=.004f;int k;float a=map(v(p.x+e,p.y-e,p.z-e),&k),b=map(v(p.x-e,p.y-e,p.z+e),&k),c=map(v(p.x-e,p.y+e,p.z-e),&k),d=map(v(p.x+e,p.y+e,p.z+e),&k);return nrm(v(a-b-c+d,-a-b+c+d,-a+b-c+d));}
I float march(V o,V d,float tm,int*id){float t=.01f;for(int i=0;i<260&&t<tm;i++){float h=map(add(o,mul(d,t)),id);if(h<.0006f*(1+t*.3f))return t;t+=h;}return -1;}
I float vis(V p,V q){V l=sub(q,p);float D=sqrtf(dot(l,l));l=mul(l,1/D);int k;float t=.02f;for(int i=0;i<48&&t<D-.03f;i++){float h=map(add(p,mul(l,t)),&k);if(h<.0008f)return 0;t+=mx(h,.004f);}return 1;}
// luz del haz a lo largo de un rayo, hasta t
