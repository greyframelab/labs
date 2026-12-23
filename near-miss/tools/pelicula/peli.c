// NEAR MISS v2 · dos cuerpos enteros; el haz entre las puntas ES la distancia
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
static float bl;
I V beam(V o,V d,float tm){V u=sub(tip[1],tip[0]);float L=sqrtf(dot(u,u));u=mul(u,1/L);V w=sub(o,tip[0]);float b=dot(d,u),dd=dot(d,w),e=dot(u,w),den=1-b*b+1e-6f;float s=(e-b*dd)/den;s=mn(L,mx(0,s));float t=s*b-dd;if(t<0)t=0;int oc=t>tm;V q=sub(add(o,mul(d,t)),add(tip[0],mul(u,s)));float r2=dot(q,q);if(oc)return v(0,0,0);
 float cr=mx(.0045f,.00042f*t);float core=expf(-r2/(cr*cr))*46*mn(1,.0045f/cr*2.6f),h1=.0022f/(r2+.0016f)*expf(-r2*14),h2=0;return v(core+h1*.75f+h2*.18f,core+h1*.88f+h2*.38f,core*1.02f+h1*1.05f+h2*1.0f);}
I V env(V d){return v(0,0,0);}
I V stu(V d,float r){float w=.10f+r*.5f;float a=expf(-powf((d.y-.55f+.25f*d.x)/w,2)),b=expf(-powf((d.x+.75f)/w,2))*.6f,c=expf(-powf((d.y+.7f)/w,2))*.12f;float e=(a+b+c)*amb;return v(e*.80f,e*.90f,e*1.06f);}
I V lit(V p,V n,V rd,float rough,float alb,uint32_t*rs){V L=add(tip[0],mul(sub(tip[1],tip[0]),.04f+.92f*rnd(rs)));V l=sub(L,p);float d2=dot(l,l),d=sqrtf(d2);l=mul(l,1/d);float nl=dot(n,l);if(nl<=0)return v(0,0,0);if(vis(add(p,mul(n,.01f)),L)<.5f)return v(0,0,0);
 V h=nrm(sub(l,rd));float nh=cl(dot(n,h)),a2=rough*rough*rough*rough,D=a2/(3.1416f*powf(nh*nh*(a2-1)+1,2)+1e-6f),F=.05f+.95f*powf(1-cl(dot(h,l)),5);float e=8.5f*Ig*bl*nl/(.12f+powf(d,1.62f))*(alb+D*F*.25f);float f=cl(d*.10f);return v(e*(.72f-.45f*f),e*(.85f-.35f*f),e*1.08f);}
I float hh(V q,int m){ // relieve fino por material
 if(m==1){float a=fabsf(n3(mul(q,4.2f))-.5f),b=fabsf(n3(add(mul(q,11),v(4,7,1)))-.5f),c=fabsf(n3(mul(q,27))-.5f);return .050f*a+.013f*b+.002f*c;}
 if(m==3){return .016f*n3(mul(q,9))+.007f*n3(mul(q,31))+.012f*cl((n3(mul(q,4))-.62f)*8);}
 if(m==2)return .0022f*n3(mul(q,40));
 return .0005f*n3(mul(q,20));}
static V trace(V ro,V rd,uint32_t*rs,int dep,float*T){int id=0;float t=march(ro,rd,170,&id);float tm=t>0?t:300;*T=tm;V c=mul(beam(ro,rd,tm),Ig*.32f);if(t<0)return c;V p=add(ro,mul(rd,t));V n=grad(p);map(p,&id);const P*o=&bo[id>>3];int m=id&7;V q=tol(o,p);
  float e=.006f,h0=hh(q,m);V g=v(hh(v(q.x+e,q.y,q.z),m)-h0,hh(v(q.x,q.y+e,q.z),m)-h0,hh(v(q.x,q.y,q.z+e),m)-h0);n=nrm(sub(n,mul(tow(o,g),1/e)));if(dot(n,rd)>0)n=nrm(sub(n,mul(rd,1.05f*dot(n,rd))));
  float alb=.12f,ru=.40f,F0=.35f;float dirt=n3(mul(q,3.3f))*.6f+n3(mul(q,12))*.4f;
  if(m==0){V nl=grad(p);nl=v(o->m[0]*nl.x+o->m[1]*nl.y+o->m[2]*nl.z,o->m[3]*nl.x+o->m[4]*nl.y+o->m[5]*nl.z,o->m[6]*nl.x+o->m[7]*nl.y+o->m[8]*nl.z);float a=q.x,b=q.z;if(o->ty==5){a=q.z;b=q.x;}if(o->ty==2&&fabsf(nl.y)<.3f)a=q.y;
   float cx=fabsf(a/.14f-floorf(a/.14f)-.5f),cz=fabsf(b/.155f-floorf(b/.155f)-.5f),fi=fabsf(b/.026f-floorf(b/.026f)-.5f);float pxl=.0014f*t/o->s/mx(.25f,fabsf(dot(n,rd)));float wx=.0049f,wz=.0047f,dx=(.5f-cx)*.14f,dz=(.5f-cz)*.155f;float gl=mx(cl((wx+pxl*.5f-dx)/pxl)*mn(1,2*wx/pxl),cl((wz+pxl*.5f-dz)/pxl)*mn(1,2*wz/pxl));float fv=pxl<.012f?1:0;uint32_t hc=((int)floorf(a/.14f)*374761393u+(int)floorf(b/.155f)*668265263u);hc=(hc^(hc>>13))*1274126177u;float cv=((hc>>16)&255)/255.f;alb=.085f*gl+(1-gl)*(.010f+.010f*cv+(fi>.45f?.012f*fv:0));ru=.4f*gl+(1-gl)*(.17f+.05f*cv);F0=.30f*gl+(1-gl)*.07f;
   float j=.022f;n=nrm(add(n,mul(v(cv-.5f,((hc>>8)&255)/255.f-.5f,((hc>>4)&255)/255.f-.5f),j)));}
  else if(m==1){alb=.030f;ru=.20f;F0=.60f;}
  else if(m==2){float w=cl((dirt-.35f)*2.2f);alb=.045f+.075f*w;ru=.32f+.2f*w;F0=.36f;}
  else if(m==3){float so=cl((dirt-.30f)*2.4f);float st=cl((n3(v(q.x*.9f,q.y*7,q.z*7))-.35f)*2);alb=.018f+.085f*so*st;ru=.40f+.22f*(1-so);F0=.10f+.32f*so*st;}
  else{alb=.018f;ru=.22f;F0=.05f;}
  if(o->ty==4){alb*=.42f;F0*=.55f;}
  V r=sub(rd,mul(n,2*dot(rd,n)));r=nrm(add(r,mul(v(rnd(rs)-.5f,rnd(rs)-.5f,rnd(rs)-.5f),ru*ru*1.6f)));float F=F0+(1-F0)*powf(1-cl(-dot(n,rd)),5);
  float oc=1;{int k;float a=map(add(p,mul(n,.08f)),&k)/.08f,b=map(add(p,mul(n,.28f)),&k)/.28f;oc=cl(.25f+.40f*a+.40f*b);}
  V s=stu(r,ru);if(vis(add(p,mul(n,.012f)),add(p,mul(r,5)))>.5f){c=add(c,mul(s,F*oc*.60f));V B=beam(add(p,mul(n,.01f)),r,60);c=add(c,mul(v(mn(B.x,8),mn(B.y,8),mn(B.z,8)),F*Ig*.32f));}
  c=add(c,mul(lit(p,n,rd,ru,alb,rs),.62f));{V x=lit(p,n,rd,mx(ru,.3f),0,rs);c=add(c,mul(x,F0*1.1f));}
  V l=nrm(add(sun,mul(v(rnd(rs)-.5f,rnd(rs)-.5f,rnd(rs)-.5f),.02f)));float nl=dot(n,l);if(nl>0&&vis(add(p,mul(n,.012f)),add(p,mul(l,22)))>.5f){V h=nrm(sub(l,rd));float nh=cl(dot(n,h)),a2=ru*ru*ru*ru,D=a2/(3.1416f*powf(nh*nh*(a2-1)+1,2)+1e-6f);float Fh=F0+(1-F0)*powf(1-cl(dot(h,l)),5);float e=sI*nl*(alb+mn(D,11)*Fh*.16f);c=add(c,v(e*.95f,e*.98f,e*1.03f));}
  float o1=.5f+.5f*n.y;c=add(c,mul(v(.10f,.14f,.22f),amb*(alb+.02f)*.75f*(.35f+o1)*oc));return c;}
static void rot(P*o,float a,float b,float g){float ca=cosf(a),sa=sinf(a),cb=cosf(b),sb=sinf(b),cg=cosf(g),sg=sinf(g);float m[9]={ca*cb,ca*sb*sg-sa*cg,ca*sb*cg+sa*sg,sa*cb,sa*sb*sg+ca*cg,sa*sb*cg-ca*sg,-sb,cb*sg,cb*cg};for(int i=0;i<9;i++)o->m[i]=m[i];}
I float so(const P*o,V p){int k;return obj(o->ty,tol(o,p),&k)*o->s;}
static float cerca(uint32_t*rs){V A=bo[0].c,Bc=bo[1].c;float best=1e9;V bp={0,0,0};
 for(int i=0;i<60000;i++){V p;if(i<36000){p=add(add(A,mul(sub(Bc,A),rnd(rs))),mul(v(rnd(rs)-.5f,rnd(rs)-.5f,rnd(rs)-.5f),10));}else{float w=.9f*expf(-(i-36000)*.00022f);p=add(bp,mul(v(rnd(rs)-.5f,rnd(rs)-.5f,rnd(rs)-.5f),w));}
  float a=so(&bo[0],p),b=so(&bo[1],p);if(a<0&&b<0)return 0;a=mx(a,0);b=mx(b,0);if(a+b<best){best=a+b;bp=p;}}
 for(int s=0;s<2;s++){V p=bp;for(int i=0;i<80;i++){float d=so(&bo[s],p),e=.003f;V g=v(so(&bo[s],v(p.x+e,p.y,p.z))-d,so(&bo[s],v(p.x,p.y+e,p.z))-d,so(&bo[s],v(p.x,p.y,p.z+e))-d);p=sub(p,mul(nrm(g),d*.7f));}tip[s]=p;}
 V e=sub(tip[1],tip[0]);return sqrtf(dot(e,e));}
typedef struct{P b[2];V t[2];V of,u;float gap,tc;V ax[2];float w[2];}Z;static Z zz[64];
I V girar(V p,V k,float a){float c=cosf(a),s=sinf(a);return add(add(mul(p,c),mul(cross(k,p),s)),mul(k,dot(k,p)*(1-c)));}
I float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
int main(int ac,char**av){int W=atoi(av[1]),H=atoi(av[2]),SP=atoi(av[3]);float fps=atof(av[4]);int f0=atoi(av[5]),f1=atoi(av[6]),st=ac>7?atoi(av[7]):1;float*F=calloc(W*H,24);
 static const float BR[14]={5.6f,6.1f,2.7f,2.9f,2.75f,3.6f,4.3f,2.3f,2.6f,3.4f,2.9f,2.6f,2.6f,3.3f};
 int NN,HK;float fov,HIT,FIN,zc;if(scanf("%d %d %f %f %f %f",&NN,&HK,&fov,&HIT,&FIN,&zc)!=6)return 1;uint32_t q9=4242;
 for(int z=0;z<NN;z++){float gap,r[6];V dr,of;float tc;if(scanf("%f %d %f %f %f %f %d %f %f %f %f %f %f %f %f %f %f %f",&gap,&bo[0].ty,&bo[0].s,r,r+1,r+2,&bo[1].ty,&bo[1].s,r+3,r+4,r+5,&dr.x,&dr.y,&dr.z,&of.x,&of.y,&of.z,&tc)!=18)return 1;dr=nrm(dr);
  rot(&bo[0],r[0],r[1],r[2]);rot(&bo[1],r[3],r[4],r[5]);bo[0].B=BR[bo[0].ty];bo[1].B=BR[bo[1].ty];bo[0].c=v(0,0,0);float L=bo[0].B*bo[0].s+bo[1].B*bo[1].s+gap;uint32_t q0=77;float g0=0,lo=0,hi=L;for(int k=0;k<15;k++){float M=(lo+hi)/2;bo[1].c=mul(dr,M);g0=cerca(&q0);if(fabsf(g0-gap)<.01f)break;if(g0<gap)lo=M;else hi=M;}
  for(int k=0;k<8&&fabsf(g0-gap)>.004f;k++){V u=nrm(sub(tip[1],tip[0]));bo[1].c=add(bo[1].c,mul(u,gap-g0));g0=cerca(&q0);}
  V mid=sub(mul(add(tip[0],tip[1]),.5f),of);Z*o=&zz[z];for(int k=0;k<2;k++){bo[k].c=sub(bo[k].c,mid);tip[k]=sub(tip[k],mid);o->b[k]=bo[k];o->t[k]=tip[k];o->ax[k]=nrm(v(rnd(&q9)-.5f,rnd(&q9)-.5f,rnd(&q9)-.5f));o->w[k]=.05f+.09f*rnd(&q9);}
  V e=nrm(sub(tip[1],tip[0]));V a=nrm(cross(e,v(.2f,.1f,1)));o->u=nrm(add(mul(a,rnd(&q9)<.5f?1:-1),mul(cross(e,a),.5f*(rnd(&q9)-.5f))));o->gap=gap;o->of=of;o->tc=tc;}
 V hk=zz[HK].of;fprintf(stderr,"resuelto\n");
 for(int f=f0;f<f1;f+=st){float t=f/fps;memset(F,0,W*H*24L);
  float p=ss(0,HIT,t),q=ss(HIT-.2f,FIN+.6f,t);V ro=v(-.55f+1.1f*p,.35f-.55f*p,-3.2f+3.6f*p);V ta=v(ro.x*.3f,ro.y*.3f,-40);
  {V r2=v(hk.x*.22f+.25f*sinf(t*.4f),hk.y*.22f-.1f,zc);V t2=v(hk.x,hk.y,hk.z);ro=add(mul(ro,1-q),mul(r2,q));float qa=ss(HIT-.45f,HIT-.05f,t);ta=add(mul(ta,1-qa),mul(t2,qa));}
  float roll=-.05f+.09f*p-.05f*q;sun=nrm(v(-.55f,.62f,.22f));
  V fw=nrm(sub(ta,ro)),rt=nrm(cross(fw,v(sinf(roll),cosf(roll),0))),up=cross(rt,fw);float ff=1/tanf(fov*.5f*.0174533f);
  // orden de pintado: de lejos a cerca
  int od[64];for(int i=0;i<NN;i++)od[i]=i;for(int i=0;i<NN;i++)for(int j=i+1;j<NN;j++){V a=sub(zz[od[i]].of,ro),b=sub(zz[od[j]].of,ro);if(dot(a,a)<dot(b,b)){int k=od[i];od[i]=od[j];od[j]=k;}}
  for(int zi=0;zi<NN;zi++){int z=od[zi];Z*o=&zz[z];float ta_=t-o->tc;if(ta_<-.22f)continue;float lum=1,cut=HIT-.46f;
   if(z!=HK&&o->tc<HIT){if(t>cut)lum=expf(-(t-cut)/.035f);if(t>FIN+.62f)lum=1;}
   if(z==HK){if(t>FIN-.35f&&t<FIN+.62f)lum=mx(.0f,1-(t-FIN+.35f)/.35f);}
   if(t>FIN+1.55f)lum=0;if(lum<.004f)continue;
   float D=5.5f,x=-D*expf(-(ta_+.30f)/.125f)+.035f*mx(0,ta_);float gap=o->gap;
   float fl=ta_<0?0:1+3.2f*expf(-ta_/.14f);float re=ss(-.20f,.06f,ta_);if(z!=HK&&o->tc<HIT&&t>FIN+.62f)fl=1+2.f*expf(-(t-FIN-.62f)/.12f);
   for(int k=0;k<2;k++){float sg=k?.5f:-.5f;V sh=mul(o->u,x*sg*2);float an=o->w[k]*(ta_+.2f)*(k?1:-1)*(z==HK?.55f:1);bo[k]=o->b[k];V T0=o->t[k];bo[k].c=add(add(T0,girar(sub(o->b[k].c,T0),o->ax[k],an)),sh);tip[k]=add(T0,sh);
    for(int i=0;i<3;i++){V row=girar(v(o->b[k].m[i*3],o->b[k].m[i*3+1],o->b[k].m[i*3+2]),o->ax[k],an);bo[k].m[i*3]=row.x;bo[k].m[i*3+1]=row.y;bo[k].m[i*3+2]=row.z;}}
   {V e=sub(tip[1],tip[0]);gap=sqrtf(dot(e,e));}bl=mn(5.5f,.55f+gap*.95f);V of=o->of;Ig=(1.6f+1.6f/(.35f+o->gap))*fl*(z==HK&&t<FIN+.3f?1.5f:1);if(ta_<0)Ig=0;amb=re;sI=6.5f*re;dens=.8f;float zk=lum;
  // caja en pantalla
  float x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(int k=0;k<4;k++){V p=k<2?bo[k].c:tip[k-2];float R=k<2?bo[k].B*bo[k].s:2.6f;V q=sub(p,ro);float zz=dot(q,fw);if(zz<R+.3f){x0=y0=-1e9;x1=y1=1e9;break;}float X=dot(q,rt)*ff/zz,Y=dot(q,up)*ff/zz,E=R*ff/(zz-R);x0=mn(x0,X-E);x1=mx(x1,X+E);y0=mn(y0,Y-E);y1=mx(y1,Y+E);}
  int X0=mx(0,mn(W,(x0*H+W)/2)),X1=mx(0,mn(W,(x1*H+W)/2+2)),Y0=mx(0,mn(H,(H-y1*H)/2)),Y1=mx(0,mn(H,(H-y0*H)/2+2));float zf=expf(-.016f*sqrtf(dot(sub(of,ro),sub(of,ro))))*zk;
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=Y0;y<Y1;y++)for(int x=X0;x<X1;x++){V A={0,0,0},B={0,0,0};int hn=0;uint32_t rs=(y*W+x)*2654435761u+17+z*7919;rnd(&rs);
   for(int s=0;s<SP;s++){float ux=(2*(x+((s%2)+rnd(&rs))/2)-W)/H,uy=(H-2*(y+(((s/2)%2)+rnd(&rs))/2))/H;V rd=nrm(add(add(mul(rt,ux),mul(up,uy)),mul(fw,ff)));
    // descarte rapido
    int ok=0;for(int k=0;k<2;k++){V q=sub(bo[k].c,ro);float b=dot(q,rd);if(dot(q,q)-b*b<powf(bo[k].B*bo[k].s,2)*1.02f)ok=1;}
    float T=300;V c;if(ok)c=trace(ro,rd,&rs,0,&T);else c=mul(beam(ro,rd,300),Ig*.32f);if(T<299)hn++;float m=mx(c.x,mx(c.y,c.z));if(m>30)c=mul(c,30/m);A=add(A,c);
    if(dens>0&&s<2){V gm0=mul(add(tip[0],tip[1]),.5f);float tc=dot(sub(gm0,ro),rd),h=2.2f+gap*.5f,t0=mx(.2f,tc-h),t1=mn(T,tc+h);if(t1>t0)for(int i=0;i<5;i++){V p=add(ro,mul(rd,t0+(t1-t0)*(i+rnd(&rs))/5));V L=add(tip[0],mul(sub(tip[1],tip[0]),rnd(&rs)));V l=sub(L,p);float d2=dot(l,l);if(vis(p,L)<.5f)continue;float g=Ig*bl*dens*(t1-t0)/5/(d2+.35f)*.008f*expf(-d2*.95f),f=cl(sqrtf(d2)*.13f);B=add(B,mul(v(g*(.60f-.5f*f),g*(.78f-.52f*f),g*(1.1f-.2f*f)),SP/2.f));}}}
   float al=1-(float)hn/SP;float*o=F+3*(y*W+x);o[0]=o[0]*al+A.x/SP*zf;o[1]=o[1]*al+A.y/SP*zf;o[2]=o[2]*al+A.z/SP*zf;o+=3*W*H;o[0]=o[0]*al+B.x/SP*zf;o[1]=o[1]*al+B.y/SP*zf;o[2]=o[2]*al+B.z/SP*zf;}
  }
  fwrite(F,24,W*H,stdout);fflush(stdout);}
 return 0;}
