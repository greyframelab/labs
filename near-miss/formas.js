// VØID_LOOM · NEAR MISS — las FORMAS. Cada objeto es una fórmula (SDF), una por tipo. Interpretación de cada tipo, no un plano real.
// Generado desde tools/pelicula/peli.c con tools/pelicula/glsl.py: la película y la sala dibujan lo mismo.
export const BASE = `
float len2(float a,float b){return length(vec2(a,b));}
float cl(float x){return clamp(x,0.,1.);} float mx(float a,float b){return max(a,b);} float mn(float a,float b){return min(a,b);}
vec3 mul(vec3 a,float s){return a*s;} vec3 sub(vec3 a,vec3 b){return a-b;} vec3 add(vec3 a,vec3 b){return a+b;}
uniform highp sampler3D N3;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(N3,(i+f+.5)/32.).r;}
float bx(vec3 p,float x,float y,float z){vec3 q=abs(p)-vec3(x,y,z);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float rb(vec3 p,float x,float y,float z,float r){return bx(p,x-r,y-r,z-r)-r;}
float cyx(vec3 p,float h,float r){float a=len2(p.y,p.z)-r,b=abs(p.x)-h;return min(max(a,b),0.)+len2(max(a,0.),max(b,0.));}
float cyy(vec3 p,float h,float r){return cyx(p.yxz,h,r);} float cyz(vec3 p,float h,float r){return cyx(p.zyx,h,r);}
float seg(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,u=b-a;return length(q-u*cl(dot(q,u)/dot(u,u)))-r;}
vec3 T(vec3 p,float x,float y,float z){return p-vec3(x,y,z);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y+s*p.z,-s*p.y+c*p.z);}
vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.y,-s*p.x+c*p.y,p.z);}
#define U(e,k) {float _e=(e);if(_e<d){d=_e;mt=k;}}
float ala(vec3 p,float x0,float n,float w,float hz,float zg,out int mt){mt=0;float d=1e9,L=n*w,x=p.x-x0,dd=bx(T(p,x0+L*.5,0.,0.),L*.5+.1,zg+.06,hz+.06);if(dd>.5)return dd;
 float i=clamp(floor(x/w),0.,n-1.);for(float j=i-1.;j<=i+1.;j++){if(j<0.||j>=n)continue;float s=mod(j,2.)>.5?-1.:1.;vec3 q=rz(T(p,x0+(j+.5)*w,0.,0.),s*atan(zg/w));U(bx(q,w*.5-.012,.008,hz),0)U(bx(T(q,0.,-.014,0.),w*.5-.03,.006,.02),2)U(bx(vec3(q.x,q.y+.014,abs(q.z)-hz*.62),w*.5-.03,.006,.014),2)}
 float xe=x-round(x/w)*w;U(cyz(vec3(xe,p.y,p.z),hz+.015,.016),2)return max(d,x-L-.03);}
`;
export const OBJ = [
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,1.15,.075,.72,.02),2);
  {float X=abs(p.x)-.56,Z=abs(p.z)-.34;U(rb(vec3(X,p.y+.10,Z),.50,.035,.29,.01),4);} 
  {float z=p.z-round(cl((p.z+.6)/1.2)*4.)*.3+.6;U(bx(vec3(p.x,p.y-.095,z),1.08,.022,.018),2);}
  U(rb(T(p,-.45,.16,.2),.30,.09,.24,.02),1);U(rb(T(p,.42,.14,-.22),.22,.07,.30,.02),1);U(cyy(T(p,.55,.16,.32),.09,.15),2);U(cyy(T(p,-.72,.17,-.38),.10,.10),4);
  U(seg(p,vec3(-1.1,.12,.6),vec3(1.1,.12,.6),.022),2);
  if(TY==0){vec3 q=vec3(abs(p.x),p.y,p.z);U(bx(T(q,1.32,.02,0.),.20,.03,.10),2);q=rx(T(q,0.,.02,0.),p.x>0.?.55:.42);U(ala(q,1.52,9.,.42,.78,.045,k),k);}
  else{U(bx(T(p,1.30,.02,0.),.18,.03,.09),2);U(ala(rx(T(p,0.,.02,0.),.9),1.48,11.,.40,.62,.05,k),k);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,1.15,.075,.72,.02),2);
  {float X=abs(p.x)-.56,Z=abs(p.z)-.34;U(rb(vec3(X,p.y+.10,Z),.50,.035,.29,.01),4);} 
  {float z=p.z-round(cl((p.z+.6)/1.2)*4.)*.3+.6;U(bx(vec3(p.x,p.y-.095,z),1.08,.022,.018),2);}
  U(rb(T(p,-.45,.16,.2),.30,.09,.24,.02),1);U(rb(T(p,.42,.14,-.22),.22,.07,.30,.02),1);U(cyy(T(p,.55,.16,.32),.09,.15),2);U(cyy(T(p,-.72,.17,-.38),.10,.10),4);
  U(seg(p,vec3(-1.1,.12,.6),vec3(1.1,.12,.6),.022),2);
  if(TY==0){vec3 q=vec3(abs(p.x),p.y,p.z);U(bx(T(q,1.32,.02,0.),.20,.03,.10),2);q=rx(T(q,0.,.02,0.),p.x>0.?.55:.42);U(ala(q,1.52,9.,.42,.78,.045,k),k);}
  else{U(bx(T(p,1.30,.02,0.),.18,.03,.09),2);U(ala(rx(T(p,0.,.02,0.),.9),1.48,11.,.40,.62,.05,k),k);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,.80,.50,.50,.012),2);d=mx(d,-(rb(vec3(p.x,abs(p.y)-.52,p.z),.70,.045,.41,.01)));U(bx(p,.71,.482,.42),0);d=mx(d,-rb(vec3(p.x,p.y,abs(p.z)-.52),.70,.41,.04,.01));U(bx(p,.71,.42,.488),4);
  U(cyx(T(p,-.84,.08,0.),.07,.25),2);d=mx(d,-cyx(T(p,-.92,.08,0.),.09,.19));U(cyx(T(p,-.82,.08,0.),.012,.19),4);
  for(float s=-1.;s<=1.;s+=2.){vec3 q=rz(T(p,.80,s*.50,0.),s*1.08);U(bx(T(q,.76,0.,0.),.72,.012,.46),0);U(bx(T(q,.76,-.016*s,0.),.73,.006,.02),2);U(cyz(q,.40,.028),2);}
  U(seg(p,vec3(.7,.3,.5),vec3(.2,.55,2.1),.010),2);U(seg(p,vec3(.7,-.3,-.5),vec3(.5,-.7,-2.0),.010),2);
  {vec3 q=vec3(p.x-.0,p.y-.51,p.z);U(cyy(T(q,.35,0.,.28),.02,.05),2);U(cyy(T(q,-.4,0.,-.2),.03,.07),4);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  float r=len2(p.y,p.z),x=p.x;float dent=.035*n3(mul(p,2.1))+.10*exp(-(pow(x-.35,2.)+pow(p.y-.75,2.)+pow(p.z-.45,2.))*9.);
  float e;{float X=abs(x)-.85;X=mx(X,0.);e=sqrt(X*X*2.6+r*r)-.92;e=e*.62+dent;}U(e,3);
  for(float i=0.;i<3.;i++){float X=x+.85-i*.85;U(len2(X,r-.915)-.028,2);}
  {float X=x-1.35;U(mx(abs(X)-.10,abs(r-.62)-.05),2);}
  
  {float X=x-1.42,R=.24+.40*sqrt(mx(X,0.)/1.15)+.05*mx(X,0.);float n=mx(abs(r-R)-.018,abs(X-.575)-.575);U(n*.8,3);float y2=x-2.57;U(mx(abs(y2)-.02,abs(r-.70)-.03),2);}
  U(cyx(T(p,1.38,0.,0.),.12,.27),3);
  
  {U(len2(x+1.95,r-.55)-.035,2);float a=atan(p.z,p.y),w=6.28318/10.,ai=round(a/w)*w;float ca=cos(ai),sa=sin(ai);vec3 q=vec3(x,ca*p.y+sa*p.z,-sa*p.y+ca*p.z);U(seg(q,vec3(-1.95,.55,-.12),vec3(-1.2,.70,.12),.017),2);U(seg(q,vec3(-1.95,.55,.12),vec3(-1.2,.70,-.12),.017),2);}
  U(seg(p,vec3(-.9,.93,.12),vec3(.95,.93,.12),.045),2);{float a=.7;vec3 q=rx(p,a);U(seg(q,vec3(-.8,.95,0.),vec3(.9,.95,0.),.022),2);}
  U(seg(p,vec3(1.3,.55,.2),vec3(2.0,.95,.55),.014),2);U(seg(p,vec3(2.0,.95,.55),vec3(2.5,.85,1.0),.011),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  float wy=.50*(n3(vec3(p.x*1.1+3.,1.,p.z*1.1))-.5)*2.+.085*(n3(vec3(p.x*2.7,5.,p.z*2.7))-.5)*2.+.20*p.x*p.x*(p.x>0.?1.:-.35)+.05*abs(n3(vec3(p.x*4.5,2.,p.z*4.5))-.5);
  float y=p.y-wy;float a=atan(p.z,p.x),r=len2(p.x*.78,p.z);float ca=cos(a),sa=sin(a);float R=.95+.75*(n3(vec3(ca*1.6+5.,sa*1.6,3.))-.35)+.55*abs(n3(vec3(ca*5.+1.,sa*5.,7.))-.5)+.20*abs(n3(vec3(ca*17.,sa*17.,9.))-.5);
  float o=(r-R)*.55;float hole=(.30+.22*n3(vec3(p.x*6.,p.z*6.,2.))-len2(p.x+.35,p.z-.30))*.6,ho2=(.15+.12*n3(vec3(p.x*9.,p.z*9.,4.))-len2(p.x-.62,p.z+.42))*.6;o=mx(o,mx(hole,ho2));
  float peel=n3(vec3(p.x*1.9+8.,p.z*1.9,6.))-.52;float th=.060;
  
  float hx=p.x/.085,hz=p.z/.085;float q1=hx-floor(hx/1.)*1.-.5,q2=hz/1.732-floor(hz/1.732)-.5;float h1=len2(q1,q2*1.732);float r1=hx+.5-floor(hx+.5)-.5,r2=hz/1.732+.5-floor(hz/1.732+.5)-.5;h1=mn(h1,len2(r1,r2*1.732));float cel=(.43-h1)*.085;
  float base=mx(abs(y)-th,o)*.55;float core=peel>0.?mx(base,mn(cel,y+th*.55)*.55):base;U(core,peel>0.?2:3);
  {float y3=y+.12+.25*mx(0.,p.x);U(mx(abs(y3)-.006,mx(o+.10,-(p.x+.1)))*.5,1);}
  U(seg(p,vec3(-1.0,-.05,-.5),vec3(-1.9,.55,-.9),.030),2);U(seg(p,vec3(-1.9,.55,-.9),vec3(-2.25,.35,-1.35),.026),2);U(seg(p,vec3(.2,.0,.9),vec3(.55,.65,1.75),.022),2);U(seg(p,vec3(.9,.2,-.4),vec3(1.75,.75,-1.05),.016),2);U(seg(p,vec3(.9,.2,-.3),vec3(1.55,1.05,-.7),.011),2);U(seg(p,vec3(1.55,1.05,-.7),vec3(2.05,.95,-.35),.009),2);
  {vec3 q=T(p,-2.0,-.55,.6);q=rz(rx(q,.7),.5);U(bx(q,.16,.012,.10),2);q=T(p,1.65,-.45,.75);q=rz(rx(q,1.7),1.1);U(bx(q,.10,.010,.15),2);q=T(p,.4,-.85,-.9);q=rx(q,.5);U(bx(q,.07,.05,.012),2);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  float r=len2(p.y,p.z);U(cyx(p,1.05,.60)-.05,1);U(cyx(T(p,-1.35,0.,0.),.28,.46)-.03,2);{float X=mx(p.x-1.05,0.);U(mx((sqrt(X*X*3.+r*r)-.62)*.6,-(p.x-.9)),3);}
  for(float i=0.;i<4.;i++)U(len2(p.x+.95-i*.62,r-.66)-.024,2);
  {float a=atan(p.z,p.y),w=6.28318/12.,ai=round(a/w)*w;vec3 q=vec3(p.x,cos(ai)*p.y+sin(ai)*p.z,-sin(ai)*p.y+cos(ai)*p.z);U(bx(T(q,-.02,.675,0.),.98,.014,.016),2);}
  {vec3 q=vec3(p.x,p.y,abs(p.z));U(seg(q,vec3(.1,0.,.6),vec3(.1,0.,1.15),.045),2);vec3 w=vec3(q.z-1.15,p.y,p.x-.1);w=rx(w,.30);U(ala(w,0.,5.,.44,.68,.0,k),k);U(bx(T(w,1.1,-.02,.70),1.12,.02,.016),2);U(bx(T(w,1.1,-.02,-.70),1.12,.02,.016),2);}
  for(float i=0.;i<3.;i++){float a=i*2.094+.5;U(seg(p,vec3(-1.6,.3*cos(a),.3*sin(a)),vec3(-2.7,1.05*cos(a),1.05*sin(a)),.013),2);}
  {vec3 q=T(p,-1.85,0.,0.);float R=len2(q.y,q.z);U(mx(abs(q.x+.75*R*R-.05)-.010,R-.42)*.7,2);U(seg(q,vec3(0.,0.,0.),vec3(-.42,0.,0.),.022),4);}
  U(seg(p,vec3(.6,.6,.1),vec3(.75,1.75,.3),.012),2);U(rb(T(p,.35,.74,-.05),.26,.12,.20,.02),1);U(rb(T(p,-.5,-.72,.1),.20,.10,.24,.02),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,.62,.78,.62,.03),1);U(rb(T(p,0.,.82,0.),.66,.035,.66,.01),2);U(rb(T(p,0.,-.82,0.),.66,.035,.66,.01),2);{vec3 q=vec3(abs(p.x)-.62,p.y,abs(p.z)-.62);U(bx(q,.03,.80,.03),2);}
  U(rb(T(p,0.,-.92,0.),.52,.06,.52,.01),4);U(cyy(T(p,.25,.95,-.2),.12,.16),2);U(cyy(T(p,-.3,.90,.25),.07,.10),4);
  U(bx(T(p,-.78,0.,0.),.18,.03,.08),2);{vec3 q=vec3(-p.x,p.y,p.z);q=rx(q,-.75);U(ala(q,.95,6.,.50,.66,.02,k),k);}
  {vec3 q=rz(T(p,1.02,-.30,.25),-.5);float R=len2(q.y,q.z);U(mx(abs(q.x-.55*R*R)-.012,R-.48)*.7,2);U(seg(q,vec3(0.,0.,0.),vec3(.42,0.,0.),.016),2);U(seg(p,vec3(.6,-.1,.2),vec3(1.0,-.28,.25),.03),2);}
  U(seg(p,vec3(.5,.8,.5),vec3(1.1,1.9,.9),.011),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  vec3 q=p;float w=.10*(n3(mul(p,1.7))-.5)*2.;U((rb(q,.95,.62,.66,.10)+w)*.8,1);U(cyx(T(p,-1.02,0.,0.),.09,.44),2);U(abs(cyx(T(p,-1.16,0.,0.),.05,.47))-.012,2);U((rb(T(p,.35,.66,.05),.36,.20,.30,.06)+w)*.8,1);
  for(float i=0.;i<3.;i++){float X=p.x+.55-i*.55;float e=rb(vec3(p.x,p.y,p.z),.97,.64,.68,.10)+w;U(mx(abs(X)-.018,abs(e)-.014)*.8,4);}
  U(seg(p,vec3(.8,-.5,.5),vec3(1.7,-1.1,1.0),.012),2);U(seg(p,vec3(.5,.8,-.1),vec3(.65,1.8,-.35),.011),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,.30,.92,.30,.012),2);U(bx(p,.27,.80,.306),0);U(cyy(T(p,0.,-.95,0.),.10,.22),4);
  {vec3 q=vec3(abs(p.x)-.30,p.y-.88,p.z);q=rz(q,-.10);U(bx(T(q,.95,0.,0.),.92,.010,.29),0);U(bx(T(q,.95,-.014,0.),.93,.006,.016),2);U(bx(T(q,.95,.0,.60),.92,.010,.27),0);U(bx(T(q,.95,0.,-.60),.92,.010,.27),0);}
  {vec3 q=rx(T(p,0.,-.92,.30),.6);U(bx(T(q,0.,0.,.32),.28,.010,.30),2);}U(seg(p,vec3(.2,-.6,.3),vec3(.5,-1.2,1.5),.010),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  {vec3 q=p;float w=.62-.20*q.y;U(rb(vec3(q.x/(w/.62),q.y,q.z/(w/.62)),.60,.62,.45,.03)*.75,2);}U(rb(T(p,0.,.66,0.),.42,.05,.34,.01),2);U(rb(T(p,0.,-.70,0.),.72,.05,.52,.01),4);
  for(float i=0.;i<4.;i++)U(bx(T(p,-.54+i*.36,-.78,0.),.13,.05,.46),2);
  {vec3 q=vec3(abs(p.x),p.y,p.z);U(seg(q,vec3(.5,.1,0.),vec3(1.15,.30,0.),.028),2);vec3 w=rx(T(q,1.15,.30,0.),.5);U(ala(w,0.,3.,.62,.52,.0,k),k);}
  U(cyy(T(p,.2,.76,.1),.10,.08),2);U(seg(p,vec3(-.3,.6,.2),vec3(-.5,1.5,.4),.010),2);
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  float r=len2(p.y,p.z);U(cyx(p,1.0,.46)-.02,1);d=mx(d,-cyx(T(p,.75,0.,0.),.40,.40));U(cyx(T(p,.42,0.,0.),.02,.40),4);U(cyx(T(p,-1.12,0.,0.),.14,.56),2);
  for(float i=0.;i<4.;i++)U(len2(p.x+.7-i*.52,r-.49)-.020,2);{vec3 q=rz(T(p,1.02,.46,0.),-.9);U(bx(T(q,.0,.40,0.),.012,.40,.40),2);}
  for(float i=0.;i<3.;i++){vec3 q=rx(p,i*2.094+.3);U(bx(T(q,-1.05,1.55,0.),.38,1.0,.010),0);U(bx(T(q,-1.05,1.55,-.016),.014,1.0,.006),2);U(seg(q,vec3(-1.05,.5,0.),vec3(-1.05,.62,0.),.05),2);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  float wy=.35*sin(p.x*1.15+.6)+.12*n3(vec3(p.x*2.6,3.,p.z*2.)),a=.35*sin(p.x*.8);vec3 q=rx(vec3(p.x,p.y-wy,p.z),a);float jag=.10*abs(n3(vec3(p.x*5.,8.,1.))-.5)*2.;
  U(mx(abs(q.y)-.018,mx(abs(q.z)-.30+jag,abs(q.x+.25*n3(vec3(q.z*8.,1.,4.)))-1.65))*.6,3);
  for(float s=-1.;s<=1.;s+=2.)U(mx(len2(q.y-.10*(s+1.),q.z-s*.30)-.022,abs(q.x)-1.75)*.75,2);
  {float X=q.x-round(cl((q.x+1.5)/3.)*8.)*.375+1.5;U(bx(vec3(X,q.y-.10,q.z),.012,.012,.30)*.75,2);}
  U(seg(p,vec3(1.4,.5,.2),vec3(2.1,1.1,.5),.014),2);U(seg(p,vec3(2.1,1.1,.5),vec3(2.2,.6,1.0),.011),2);{vec3 w=rz(T(p,-2.1,.6,.3),.8);U(bx(w,.14,.010,.09),2);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,.62,.62,.62,.015),2);{vec3 q=vec3(abs(p.x),abs(p.y),abs(p.z));U(bx(q,.54,.54,.634),0);U(bx(q,.54,.634,.54),0);U(bx(q,.634,.54,.54),4);}U(cyz(T(p,.1,.05,.66),.05,.20),2);
  {float a=.785;vec3 q=vec3(p.x,cos(a)*p.y+sin(a)*p.z,-sin(a)*p.y+cos(a)*p.z);q=vec3(p.x,abs(p.y),abs(p.z));U(seg(q,vec3(-.6,.55,.55),vec3(-1.0,1.6,1.6),.013),2);}
 return d;}`,
`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;
  U(rb(p,.42,.60,.28,.012),2);U(bx(p,.36,.54,.288),0);U(bx(p,.428,.52,.22),4);
  float w=.07*(n3(vec3(p.x*2.,p.y*2.,1.))-.5)*2.;vec3 q=vec3(p.x,p.y-1.9,p.z-w);U(mx(bx(q,1.15,1.05,.007),-(abs(q.x)+abs(q.y)<.12?1.:-1.))*.7,1);
  {vec3 e=vec3(abs(p.x),p.y-1.9,p.z);U(seg(e,vec3(0.,-1.2,0.),vec3(1.2,-1.05,0.),.018),2);U(seg(e,vec3(1.2,-1.05,0.),vec3(1.2,1.08,0.),.012),2);U(seg(e,vec3(0.,1.08,0.),vec3(1.2,1.08,0.),.012),2);}U(seg(p,vec3(0.,.6,0.),vec3(0.,.75,0.),.05),2);
 return d;}`,
];
