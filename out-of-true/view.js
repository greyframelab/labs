/* VØID_LOOM · OUT OF TRUE · image. The shader draws the two sheets; the moiré is not drawn, it happens. */
'use strict';
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
/* one program per scene: each compiles alone, and a frame only pays for the scene it shows */
const FS = SC => `#version 300 es
#define SC ${SC}
precision highp float;out vec4 o;
uniform vec2 R;uniform vec4 S;uniform float uph,T,mixv,zoom,kick,metalE,snare,run,en,cut,port;uniform float wt;
uniform vec4 SL[10];uniform float cam,pal,pxs;uniform highp sampler2D FT;uniform float gl;
uniform float Y[11],N[10],TL[10],LF[10],E[10],HV[10],SH[10],fF,fC,fS;uniform vec3 AC;
const float PI=3.14159265;
/* smoothstep with its edges reversed is undefined in GLSL: some GPUs return 1 where it should be 0. This one is not */
float ss(float a,float b,float x){float d=b-a;float t=clamp((x-a)/(abs(d)<1e-7?1e-7:d),0.,1.);return t*t*(3.-2.*t);}
vec2 ss(vec2 a,vec2 b,vec2 x){return vec2(ss(a.x,b.x,x.x),ss(a.y,b.y,x.y));}
float hash(float n){return fract(sin(n*91.345)*47453.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=dot(i,vec2(1.,57.));return mix(mix(hash(a),hash(a+1.),f.x),mix(hash(a+57.),hash(a+58.),f.x),f.y);}
/* the bend of sheet B, read from the score */
float bendF(int i,float u){float x=fract(u)*512.;int a=int(x),b=min(a+1,511);float p=texelFetch(FT,ivec2(a,i),0).r,q=texelFetch(FT,ivec2(b,i),0).r;return abs(q-p)>.9?p:mix(p,q,fract(x));}
float agree(int i,float u){float d=abs(fract(bendF(i,u)+.5)-.5);return max(0.,1.-d/.40);}
int band(float y){int i=0;for(int j=0;j<10;j++)if(y>=Y[j])i=j;return i;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
#if SC==0||SC==3
/* AIR: the two sheets as real planes in a dark room */
void ray(vec2 c,out vec3 ro,out vec3 rd){ro=vec3(mix(.10,0.,port),0,-2.15);rd=normalize(vec3(c.x,-c.y,mix(1.62,1.5,port)));
  float yw=(cam<.5?1.:cam<1.5?-1.:cam<2.5?.25:-.45)*mix(.62,.34,port)+.16*sin(T*.11),pt=(cam>1.5?-.34:.24)+.07*sin(T*.083+1.);
  ro.yz=rot(pt)*ro.yz;rd.yz=rot(pt)*rd.yz;ro.xz=rot(yw)*ro.xz;rd.xz=rot(yw)*rd.xz;}
float cloth(vec3 p){float a=.78*(1.-.6*port);return a*(.26*sin(p.x*1.7+p.y*2.1+T*.17)+.09*sin(p.x*3.7-p.y*2.9-T*.23));}
vec2 sheetAt(vec3 ro,vec3 rd,float z){float t=(z-ro.z)/rd.z;vec3 p=ro+rd*t;for(int k=0;k<4;k++){t=mix(t,(z+cloth(p)-ro.z)/rd.z,.85);p=ro+rd*t;}return vec2(p.x/mix(2.5,1.25,port)+.5,.5-p.y/mix(1.36,1.9,port));}
/* every projection returns cycle position u and sheet position y. nz: how much the surface faces us */
vec2 proj(int v,vec2 q,vec2 c,out float nz){
  nz=1.;
  if(v==0)return q;
  if(v!=3)return vec2(-1.);
  vec3 ro,rd;ray(c,ro,rd);return sheetAt(ro,rd,0.);
}
#endif
float slit(float p,float w){float d=.40;w=max(w,.02);p=fract(p+d*.5);return clamp(p/w+.5,0.,1.)-clamp((p-d)/w+.5,0.,1.)+clamp((p-1.)/w+.5,0.,1.);}
float seam(float x){return min(length(vec2(dFdx(x),dFdy(x))),length(vec2(dFdx(fract(x+.5)),dFdy(fract(x+.5)))));}
/* one strip of double sheet, painted anywhere in space. u: time, y: across, fu: size of a pixel in u */
vec3 split(float e){return pal<.5?vec3(1.):pal<1.5?mix(vec3(1.),vec3(.72,1.05,1.35),e):mix(vec3(1.),vec3(1.35,.86,1.12),e);}
vec3 paint(int i,float u,float y,float fu,float dn){
  float beh=fract(uph-u),ahead=1.-beh,nn=N[i]*dn,sl=floor(y*(3.+floor(hash(float(i)+floor(T*3.))*9.))),r1=hash(sl*3.1+float(i)*7.7+floor(T*11.)),hw=E[i]*exp(-beh*13.);
  float bend=hw*(.024*(r1-.5)+.010*sin(y*PI)*sin(beh*70.))+gl*(r1-.5)*.05*step(.55,hash(sl+float(i)*2.3+floor(T*7.)))+cut*(hash(sl+float(i))-.5)*.16*cut;
  float wa=fu*nn,pa=(u+bend)*nn,df=bendF(i,u-TL[i]*(y*4.-.5)/128.),pb=pa+df,fine=ss(.42,.24,wa)*(1.-fF*.94),ds=.014+.17*E[i]*(i==3||i==7||i==2||i==8?1.:.35)+.05*cut;
  float A=slit(pa,wa),on=ss(.5,1.,LF[i]);vec3 B=vec3(slit(pb-ds,wa),slit(pb,wa),slit(pb+ds,wa)),dd=abs(fract(vec3(df-ds,df,df+ds)+.5)-.5),mean=max(vec3(0),1.-dd/.40);
  float trail=exp(-beh*mix(4.2,.9,fS)),near=exp(-min(beh,ahead)*9.),ridge=.5+.5*cos(2.*PI*pa);ridge*=ridge;
  vec3 col=mix(mean*.45,A*B,fine)*on*(.46+1.6*trail)*(1.+.8*E[i]*trail)*split(.5+.5*mean.g);
  col+=vec3(.86,.93,1.)*mix(.3,A,fine)*(.030+.10*near)+ridge*fine*.05*near;col+=vec3(.7,.8,1.)*HV[i]*.05;
  float st=exp(-beh*26.)*E[i]*on*mean.g;col=mix(col,AC*(A*B.g*2.8+mean.g*.5),clamp(st*1.9,0.,1.));
  col+=vec3(1.1)*ss(1.4,.3,min(beh,ahead)/max(fu,1e-5))*(.4+.6*run);return col;}
#if SC==1
/* HALL: you stand in the corridor and time comes at you. The walls are lacquer: each one carries the light of the others */
vec3 wall(vec3 o,vec3 rd,float W,float Hh,float L,float pk,out vec3 P,out vec3 nr,out float t){
  float tx=((rd.x>0.?W:-W)-o.x)/(abs(rd.x)<1e-4?(rd.x>0.?1e-4:-1e-4):rd.x),ty=((rd.y>0.?Hh:-Hh)-o.y)/(abs(rd.y)<1e-4?(rd.y>0.?1e-4:-1e-4):rd.y);bool side=tx<ty;t=min(tx,ty);P=o+rd*t;float s,nd;int i;
  if(side){s=(P.y/Hh*.5+.5)*3.;nd=abs(rd.x);int k=int(clamp(s,0.,2.99));i=rd.x<0.?(k==0?6:k==1?4:2):(k==0?7:k==1?8:3);nr=vec3(rd.x>0.?-1.:1.,0,0);}
  else{s=(P.x/W*.5+.5)*2.;nd=abs(rd.y);int k=int(clamp(s,0.,1.99));i=rd.y<0.?(k==0?5:9):(k==0?0:1);nr=vec3(0,rd.y>0.?-1.:1.,0);}
  float y=fract(s),z=P.z-.42,u=1.-z/L,fu=pk*t/max(nd,.02)/L*1.05;if(u<=0.||u>=1.)return vec3(0);
  float ys=(side?Hh*2./3.:W),ed=min(y,1.-y)*ys,fy=pk*t/max(nd,.05)*.9;vec3 c=paint(i,u,y,fu,.62)*ss(.012,.012+fy,ed);
  c+=vec3(.75,.86,1.)*.018*ss(.030+fy,.012,ed)*ss(.0,.012,ed);                       /* the bevel of each panel */
  return c*exp(-z*.13)*(.55+.45*ss(0.,1.2,P.z));}
vec3 hall(vec2 c){
  float ro=cam<.5?.06*sin(T*.11):cam<1.5?1.5708+.05*sin(T*.1):cam<2.5?.62+.05*sin(T*.09):-.30;c=rot(ro)*c;c+=vec2(cam>2.5?-.16:.05*sin(T*.07),cam>2.5?.10:.03*sin(T*.09));
  float W=mix(1.0,.62,port),Hh=mix(.58,.98,port),L=6.4;if(cam>.5&&cam<1.5){float q=W;W=Hh;Hh=q;}
  vec3 rd=vec3(c.x,-c.y,mix(.86,.80,port)),P,nr,P2,nr2;float t,t2;vec3 col=wall(vec3(0),rd,W,Hh,L,pxs,P,nr,t);
  if(P.z<L+.4){float g=n2(P.xz*vec2(3.,1.3)+P.y*2.)*.5+n2(P.xz*9.+P.y*7.)*.5;vec3 nb=normalize(nr+vec3(g-.5,g-.5,0.)*.035);vec3 r2=reflect(rd,nb);float ct=abs(dot(normalize(rd),nr)),fr=.10+.75*pow(1.-ct,4.);
    float kb=fr*(.45+.55*g)*exp(-P.z*.08);if(kb>.03)col+=wall(P+nr*.002,r2,W,Hh,L,pxs*2.2,P2,nr2,t2)*kb;}
  else col=vec3(0);
  {vec2 e=abs(c)/vec2(W,Hh);float d=max(e.x,e.y)*(L+.42)/.86;col+=vec3(.80,.90,1.)*(.05+.16*en+.9*kick*kick)*2.4*exp(-d*mix(3.4,2.2,kick));}
  /* air: the bar of light is a gate that crosses the haze */
  float zp=.42+(1.-uph)*L,see=1./max(1.,t);float gate=exp(-abs(length(c)*zp/.86-min(W,Hh))*5.)*exp(-zp*.45);
  col+=vec3(.72,.84,1.)*gate*.05*(.4+en)+vec3(.55,.68,.9)*(.010+.020*en)*exp(-length(c)*2.6)+AC*kick*.030*exp(-length(c)*3.);
  return col;}
#endif
#if SC==2
/* SLABS: ten blocks of black glass on a wet floor. A struck one leaves the ground, a lifted one sinks into it */
uniform vec2 LN[10],RT[10];
vec3 blocks(vec3 ro,vec3 rd,float pk,out float bt){
  bt=1e3;float bu=0.,by=0.,be=0.,bn=1.,sd=0.;int bi=-1;
  for(int i=0;i<10;i++){float ca=RT[i].x,sa=RT[i].y,H=SH[i]*mix(1.,1.05,E[i]),b0=E[i]*.07-(1.-LF[i])*H*.95,w=SL[i].w*.5,th=.045;if(b0+H<0.)continue;
    vec3 o=ro-vec3(SL[i].x,b0+H*.5,SL[i].y);o=vec3(ca*o.x-sa*o.z,o.y,sa*o.x+ca*o.z);vec3 d=vec3(ca*rd.x-sa*rd.z,rd.y,sa*rd.x+ca*rd.z);d+=vec3(equal(d,vec3(0)))*1e-5;
    {vec2 k0=LN[i];o.xz-=k0*(o.y+H*.5);d.xz-=k0*d.y;}
    vec3 iv=1./d,m1=(-o)*iv,k=abs(iv)*vec3(w,H*.5,th);vec3 t1=m1-k,t2=m1+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn>tf||tn<.02||tn>bt)continue;vec3 p=o+d*tn;if(p.y+H*.5+b0<0.)continue;
    bt=tn;bi=i;bu=p.y/H+.5;by=clamp(p.x/(2.*w)+.5,0.,1.);sd=tn==t1.z?0.:tn==t1.x?1.:2.;bn=sd==0.?abs(d.z):sd==1.?abs(d.x):abs(d.y);be=sd==0.?min(w-abs(p.x),H*.5-abs(p.y)):sd==1.?th-abs(p.z):0.;}
  if(bi<0)return vec3(0);
  float px=pk*bt/1.15,fu=px/SH[bi],bar=abs(bu-uph)*SH[bi];vec3 col=paint(bi,clamp(bu,.002,.998),by,fu,.34);
  if(sd<.5){float rim=ss(px*2.5+.005,px*.5,be);col=col*(.9+.65*bn)*ss(0.,px*1.6,be)+vec3(.78,.88,1.)*rim*(.16+.7*E[bi]);
    float sh=n2(vec2(by*40.,bu*3.+float(bi)*9.));col+=vec3(.5,.62,.8)*(pow(1.-bn,3.)*.09+.010*sh);}
  else if(sd<1.5)col=col*.55+vec3(.7,.82,1.)*(.05+.25*E[bi]);else col=vec3(.7,.82,1.)*(.12+.6*E[bi]);
  col+=(vec3(.62,.78,1.)*.10+AC*E[bi]*E[bi]*.5)*exp(-bar*14.)*LF[bi];                         /* its own bar of light washes the face */
  return col*exp(-max(0.,bt-1.4)*.15);}
/* a low sky far behind: the blocks are seen against it */
vec3 sky(vec3 rd){float h=abs(rd.y),b=n2(vec2(rd.x*5.+T*.02,h*9.))*.5+n2(vec2(rd.x*13.-T*.03,h*22.))*.3;return mix(vec3(.42,.60,1.),AC,clamp(snare*.6,0.,1.))*(.10+.16*en+.35*kick)*exp(-h*7.)*(.45+b);}
vec3 slabs(vec2 c){
  float yw=cam<.5?.12*sin(T*.06):cam<1.5?.62+.08*sin(T*.05):cam<2.5?-.55+.05*sin(T*.05):.35+.05*sin(T*.06),pt=cam>1.5&&cam<2.5?.46:cam>2.5?-.10:.07,ds=(cam>1.5&&cam<2.5?2.55:cam>2.5?1.62:2.05)*(1.-.04*sin(T*.04));ds*=mix(1.,1.12,port);
  vec3 ro=vec3(0,cam>2.5?.16:.42,-ds),rd=normalize(vec3(c.x,-c.y+(cam>1.5&&cam<2.5?-.13:mix(.10,.06,port)),1.15));rd.yz=rot(pt)*rd.yz;ro.yz=rot(pt)*(ro.yz-vec2(.42,0.))+vec2(.42,0.);ro.xz=rot(yw)*ro.xz+vec2(0.,.35);rd.xz=rot(yw)*rd.xz;
  if(ro.y<.05)ro.y=.05;float bt,b2;vec3 col=blocks(ro,rd,pxs,bt);float fl=rd.y<-1e-3?-ro.y/rd.y:1e3;
  if(fl<bt&&fl<14.){vec3 p=ro+rd*fl;float w1=n2(p.xz*7.+T*.10),w2=n2(p.xz*23.-T*.16),pud=ss(.30,.72,n2(p.xz*1.7+3.)*.65+n2(p.xz*5.)*.35);
    float j=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)*.5,am=mix(.085,.026,pud);vec3 r=reflect(rd,vec3(0,1,0));r.xz+=vec2((w2-.5)*.030+(w1-.5)*.014,0.);vec3 r1=normalize(r+vec3(0,(j-.6)*am,0)),r3=normalize(r+vec3(0,(j+.6)*am,0));float fr=mix(.16,.55,pud)*(.55+.45*pow(1.-abs(rd.y),3.));
    float b3;vec3 rf=(blocks(p+vec3(0,.002,0),r1,pxs*mix(16.,6.,pud),b2)+blocks(p+vec3(0,.002,0),r3,pxs*mix(16.,6.,pud),b3))*.63*exp(-min(b2,b3)*.30);if(b2>900.)rf+=sky(r)*1.3;vec3 g=vec3(0);
    for(int i=0;i<10;i++){vec2 d=p.xz-SL[i].xy;float q=dot(d,d);g+=(AC*E[i]*E[i]*.42+vec3(.55,.72,1.)*(.020+.10*exp(-uph*SH[i]*5.))*LF[i])*(exp(-q*9.)+.18*exp(-q*1.6))*(.45+.8*w1);}
    col=(rf*fr+g*(.35+.65*pud)+vec3(.012,.015,.02)*w1)*exp(-fl*.16)+sky(rd)*ss(3.,14.,fl);}
  /* haze lit by whatever is sounding */
  for(int i=0;i<10;i++){vec3 q=vec3(SL[i].x,SH[i]*uph,SL[i].y)-ro;float tc=clamp(dot(q,rd),0.,min(bt,fl));vec3 e=q-rd*tc;float d=dot(e*vec3(1.,.45,1.),e*vec3(1.,.45,1.));col+=(AC*E[i]*E[i]*.050+vec3(.55,.70,1.)*.0055*LF[i])/(d*9.+.12);}
  if(bt>900.&&(rd.y>0.||fl>=14.))col+=sky(rd);
  return col;}
#endif
#if SC==4
/* ARRAY: every line is a blade standing on a black floor. Where the sheets agree the blade rises */
vec3 arr(vec2 c){
  float yw=cam<.5?.30*sin(T*.07)+.10:cam<1.5?-.78+.1*sin(T*.05):cam<2.5?.55+.08*sin(T*.06):.0,s=sin(yw),k=cos(yw),wd=mix(3.1,1.5,port);vec3 ro=vec3(0.,(cam>2.5?.98:cam>.5&&cam<1.5?.13:mix(.24,.42,port))+.04*sin(T*.05),cam>2.5?-1.55:-1.50),rd=normalize(vec3(c.x,-c.y+(cam>2.5?-.40:mix(.21,.14,port)),mix(1.02,1.12,port)));
  ro.xz=mat2(k,-s,s,k)*ro.xz;rd.xz=mat2(k,-s,s,k)*rd.xz;vec3 acc=vec3(0);float tr=1.;
  for(int n=0;n<10;n++){if(tr<.015)break;int i=9-n;float z=-.55+float(n)*.235;float t=(z-ro.z)/rd.z;vec3 p=ro+rd*t;float u=p.x/wd+.5,fy=max(1e-5,pxs*t*1.35),fu=pxs*t/(max(abs(rd.z),.15)*wd);
    if(t<0.||u<0.||u>1.||abs(p.y)>(LF[i]<.01?.05:2.6))continue;float beh=fract(uph-u),tl=exp(-beh*mix(3.2,.8,fS)),m=agree(i,u),nn=N[i]*(i>4?2.6:1.5),wa=fu*nn;
    float uq=(floor(u*nn)+.5)/nn;float mq=agree(i,uq);m=mix(m,mq,ss(.5,.2,wa));
    float hit=E[i]*exp(-beh*26.);float jag=.72+.28*hash(floor(u*nn)+float(i)*31.),H=.010+LF[i]*pow(m,1.25)*jag*(.20+.52*tl+.42*hit)*(1.+.35*HV[i])*(.75+.5*en)*mix(1.75,1.85,port);
    float y=p.y,ref=step(y,0.);y=abs(y);if(ref>.5){float r=(n2(vec2(p.x*26.,z*9.+y*60.)+T*.3)-.5)*y*.10;u+=r/wd;}float A=mix(.42,slit(u*nn,wa),ss(.5,.25,wa)*(1.-fF*.9));
    float body=ss(H+fy,H-fy,y);float f=min(y/H,1.1);
    vec3 cw=mix(vec3(1.),(pal<.5?mix(vec3(.42,.72,1.75),vec3(1.7,.98,.48),ss(.25,.85,m)):pal<1.5?mix(vec3(.25,.95,1.6),vec3(1.15,1.15,1.2),m):mix(vec3(1.5,.35,1.2),vec3(1.4,1.05,.9),m)),clamp(.15+E[i]*.8,0.,1.)*(i==3||i==7||i==2||i==8?1.:.35));
    float li=(.10+1.0*pow(f,2.))*(.30+1.25*tl)*(.35+.65*m)+exp(-abs(y-H)*mix(240.,150.,tl))*(.7+1.8*tl);
    vec3 cc=cw*li;cc=mix(cc,AC*(1.1+1.8*f),clamp(hit*1.7,0.,1.)*m);cc+=vec3(1.)*ss(1.5*fu,0.,min(beh,1.-beh))*ss(.62,.0,y)*.5;
    float fog=exp(-float(n)*.055),a=A*body;float rf=mix(1.,.42*exp(-y*3.2),ref);
    acc+=tr*cc*a*fog*rf;tr*=1.-a*mix(.94,.25,ref);
    acc+=tr*AC*hit*m*.12*exp(-abs(y-H)*12.)*rf;acc+=tr*vec3(.9,.95,1.)*m*tl*LF[i]*.030*exp(-y*4.);
    acc+=tr*vec3(.8,.9,1.)*HV[i]*.25*ss(fy*1.5,0.,abs(p.y));}
  {float hz=abs(rd.y+ro.y*.12),b=n2(vec2(rd.x*4.+T*.02,rd.y*9.));acc+=tr*mix(vec3(.45,.62,1.),AC,clamp(snare*.5,0.,1.))*(.05+.10*en+.22*kick)*exp(-hz*(rd.y>0.?6.:16.))*(.5+b);}
  return acc;}
#endif
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),q=(f-S.xy)/S.zw,c=(f-S.xy-S.zw*.5)/min(S.w,S.z*1.06);
  if(fC>.3){float px=26.*R.y/900.;vec2 cell=floor(f/px);if(hash(cell.x*.37+cell.y*7.1+floor(T*3.))<.4)f=(cell+.5)*px;q=(f-S.xy)/S.zw;c=(f-S.xy-S.zw*.5)/min(S.w,S.z*1.06);}
  float k0=kick*exp(-dot(c,c)*3.);c*=1.-.035*k0;q=(q-.5)*vec2(1.,1.-.012*kick)+.5;
#if SC==1
  vec3 col=hall(c);
#elif SC==2
  vec3 col=slabs(c);
#elif SC==4
  vec3 col=arr(c);
#else
  float nz;const int v=SC;vec2 w=proj(SC,q,c,nz);
  float yr=w.y,ux=fract(w.x);
  float fu=min(seam(w.x),length(vec2(dFdx(ux),dFdy(ux)))),fy=min(fwidth(yr),fwidth(fract(yr+.5)));
  bool out0=(v==0&&(q.x<0.||q.x>1.||q.y<0.||q.y>1.))||yr<0.||yr>1.||nz<0.||(v==3&&(w.x<0.||w.x>1.));
  float yc=clamp(yr,0.,.99999);int i=band(yc);
  float h=Y[i+1]-Y[i],y=(yc-Y[i])/h,edge=min(y,1.-y)*h/max(fy,1e-5),gap=ss(.8,3.2,edge);
  /* the material: both sheets bend together. Same bend on both, so not one fringe moves.
     Quiet music, straight austere lines; full energy, liquid */
  float yy=float(i)+y,cyc=2.*PI*w.x,behr=fract(uph-ux);
  const float soft=0.;
  float sl=floor(y*(3.+floor(hash(float(i)+floor(T*3.))*9.))),r1=hash(sl*3.1+float(i)*7.7+floor(T*11.));
  float hitw=E[i]*exp(-behr*13.);                           /* what a hit does to the glass right behind it */
  float bend=soft*(.0072*sin(cyc*3.+yy*1.7+T*.45)*sin(y*PI)+.004*sin(cyc*5.-yy*3.1-T*.7))
    +hitw*(.020*(r1-.5)+.010*sin(y*PI)*sin(behr*70.))+gl*(r1-.5)*.05*step(.55,hash(sl+float(i)*2.3+floor(T*7.)))
    +cut*(hash(sl+float(i))-.5)*.16*cut;
  float u=ux,fw=length(vec2(fu,min(fwidth(bend),fu*4.))),wa=fw*N[i],wb=fw*N[i]*1.12;
  float pa=(w.x+bend)*N[i],df=bendF(i,w.x-TL[i]*(y*4.-.5)/128.),pb=pa+df;
  float A=slit(pa,wa),fine=ss(.42,.24,wa)*(1.-fF*.94);
  /* where the sheets are struck hard the coincidence disperses, like light through a real grating */
  float ds=.012+.17*E[i]*(i==3||i==7||i==2?1.:.35)+.05*cut;
  vec3 B=vec3(slit(pb-ds,wb),slit(pb,wb),slit(pb+ds,wb));
  vec3 dd=abs(fract(vec3(df-ds,df,df+ds)+.5)-.5),mean=max(vec3(0),1.-dd/.40);
  float on=v==3?ss(.90,1.,LF[i]):ss(-.004,.004,LF[i]*1.01-u);
  vec3 prod=mix(mean*.45,A*B,fine);
  float shade=1.-.55*slit(pb+.16,wb)*fine*on;            /* the upper sheet shadows the lower one */
  float beh=behr,ahead=1.-beh,trail=exp(-beh*mix(4.6,.9,fS)),wake=exp(-ahead*26.);
  /* the strip just behind the bar is already being bent for the next pass */
  float wr=1.-.9*ss(.03,0.,abs(beh-.30));
  vec3 col=prod*on*wr*(.42+1.5*trail+.4*wake)*(1.+.8*E[i]*trail)*(1.+.4*HV[i]);
  /* lacquer: each line is a ridge, lit by the bar of light that passes */
  float ridge=.5+.5*cos(2.*PI*pa+(u-uph)*9.);ridge=mix(.5,ridge*ridge,fine);
  float near=exp(-min(beh,ahead)*9.);
  col+=vec3(.92,.96,1.)*(A*shade*(.040+.07*near)+ridge*(.012+.06*near))*(1.+HV[i]*2.);
  float st=exp(-beh*34.)*E[i]*on*mean.g;
  col=mix(col,AC*(prod.g*2.8+mean.g*.35),clamp(st*1.9,0.,1.));
  float ph=min(beh,ahead)/max(fu,1e-5);
  col+=vec3(.9)*ss(1.4,.3,ph)*(.35+.65*run);
  col*=gap;if(out0)col=vec3(0);col*=split(.6);
  if(v==3&&!out0){vec3 ro,rd;ray(c,ro,rd);vec3 p=vec3((w.x-.5)*mix(2.5,1.25,port),(.5-w.y)*mix(1.36,1.9,port),0.);float e=.02,z0=cloth(p);vec3 n=normalize(vec3(z0-cloth(p+vec3(e,0,0)),z0-cloth(p+vec3(0,e,0)),-e));
    vec3 r=reflect(rd,n);float ct=abs(dot(rd,n)),sp=pow(max(0.,dot(r,normalize(vec3(-.45,.75,-.5)))),18.),s2=pow(max(0.,dot(r,normalize(vec3(.8,-.1,-.55)))),40.);
    col*=.55+.9*ct;col+=(vec3(.62,.78,1.)*sp*.42+vec3(1.,.90,.80)*s2*.40)*gap*(.35+.65*A*fine+.2);col+=vec3(.5,.62,.85)*pow(1.-ct,3.)*.16*gap;}
  /* AIR: a lifted strip leaves its partner and hangs in the room */
#if SC==3
  {vec3 ro,rd;ray(c,ro,rd);vec3 add=vec3(0);float veil=1.;
    for(int j=0;j<10;j++){float l=1.-LF[j];if(l<.02)continue;l=l*l*(3.-2.*l);float z=-.78*l*(.75+.25*hash(float(j)+3.))-.004,tt=(z-ro.z)/rd.z;vec2 s=sheetAt(ro,rd,z);float fs=pxs*tt/1.4/(max(.25,abs(rd.z))*mix(2.5,1.25,port)),yj=(s.y-Y[j])/(Y[j+1]-Y[j]);
      float in1=ss(0.,fs*1.5,s.x)*ss(1.,1.-fs*1.5,s.x)*ss(0.,.03,yj)*ss(1.,.97,yj)*ss(.02,.25,l);if(in1<.002)continue;
      float n=N[j],g=mix(.4,slit(s.x*n+bendF(j,s.x),fs*n),ss(.5,.26,fs*n));
      float e=ss(.06,.0,min(yj,1.-yj))*.6;
      add+=in1*(vec3(.80,.86,.95)*g*.30+AC*e*.35);veil*=1.-in1*.55;}
    col=col*veil+add;}
#endif
#endif
  {vec2 dq=c;float du=0.;for(int k=0;k<3;k++){float fk=float(k);vec2 g=(dq+vec2(T*.006*(fk+1.),T*.004*sin(fk*2.+T*.1)))*(7.+5.*fk);vec2 id=floor(g),f0=fract(g)-.5;float h0=hash(id.x*3.1+id.y*17.7+fk*5.);vec2 o0=vec2(hash(h0*91.),hash(h0*37.))-.5;float r=length(f0-o0*.7);du+=step(.80,h0)*ss(.050,.0,r)*(.4+.6*sin(T*.5+h0*40.));}col+=vec3(.8,.9,1.)*max(du,0.)*(.020+.10*kick+.05*en*snare);}
  if(fC>.3)col=min(col,vec3(.8));
  vec2 ff=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float od=max(max(S.x-ff.x,ff.x-S.x-S.z),max(S.y-ff.y,ff.y-S.y-S.w));col*=mix(1.,.13,ss(-R.y*.03,R.y*.05,od)*step(1.,S.x));
  col=clamp(col,0.,40.);if(!(col.r+col.g+col.b<1e4))col=vec3(0);
  o=vec4(col*wt,1);
}`;
const FB = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t;uniform vec2 d,R;uniform float th;
void main(){vec2 u=gl_FragCoord.xy/R;vec3 s=vec3(0);float n=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=g*max(texture(t,u+d*float(i)).rgb-th,0.);n+=g;}o=vec4(s/n,1);}`;
/* light shafts: the bright parts smeared away from the vanishing point */
const FR = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t;uniform vec2 R,C;uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/R,d=(C-u)*.55/26.;vec3 s=vec3(0);float w=1.,n=0.;u+=d*h(gl_FragCoord.xy);for(int i=0;i<26;i++){s+=texture(t,u).rgb*w;n+=w;w*=.945;u+=d;}o=vec4(s/n,1);}`;
const FC = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t,b,b2,g;uniform vec2 R;uniform float T,ca,fl,ra;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T)*43758.5453);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec3 film(vec3 x){x*=1.12;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/R,c=u-.5;float r2=dot(c,c);vec2 k=c*(ca+r2*.0035);
vec3 s=vec3(texture(t,u-k).r,texture(t,u).g,texture(t,u+k).b),b1=texture(b,u).rgb,bb=texture(b2,u).rgb;
s=mix(s,b1+s*.35,ss(.16,.46,r2)*.45);                         /* the lens loses its edges */
s+=b1*.75+bb*vec3(1.45,1.15,1.10)+texture(g,u).rgb*ra;s*=1.+fl;s*=1.-r2*.55;
float l=max(max(s.r,s.g),s.b);vec3 a=film(s),e=s/max(l,1e-4)*film(vec3(l)).x;s=mix(a,e,.55);
s=pow(max(s,0.),vec3(.88));s+=(h(gl_FragCoord.xy)-.5)*.014;o=vec4(s,1);}`;

const VIEWS = ['PLANE', 'HALL', 'SLABS', 'AIR', 'ARRAY'];
class View {
  constructor(cv, first = 0) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2');
    this.cv = cv; this.va = this.vb = first; this.m = 1; this.q = 1; this.zoom = 0; this.k = 1; this.en = .4; this.cut = 0; this.T = 0; this.cam = 0; this.pal = 0; this.dens = 1; this.layout(1);
    this.boot(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; for (const k of ['s', 'a', 'b', 'c', 'd', 'g', 'ft']) this[k] = null; this.boot(); this.size(this.cw, this.ch, this.st); });
    const tot = DEF.reduce((s, d) => s + d.h, 0); let y = 0; this.Y = [0]; DEF.forEach(d => { y += d.h / tot; this.Y.push(y); }); this.Y[DEF.length] = 1.0001;
  }
  /* everything that lives in the graphics card. It runs again if the card drops it */
  boot() {
    const gl = this.gl;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; this.par = gl.getExtension('KHR_parallel_shader_compile');
    const pr = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return { p, ok: false, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
    this.make = pr; this.scn = []; this.scn[this.vb] = pr(FS(this.vb)); this.pb = pr(FB); this.pc = pr(FC); this.pr_ = pr(FR); this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  /* the rest of the scenes compile behind the first one, without stopping it */
  warm() { for (const i of [2, 4, 0, 3]) if (!this.scn[i]) { this.scn[i] = this.make(FS(i)); return true; } return false; }
  ready(i) { const p = this.scn[i]; if (!p) return false; return p.ok || !this.par || this.gl.getProgramParameter(p.p, this.par.COMPLETION_STATUS_KHR); }
  prog(i) { const p = this.scn[i] ||= this.make(FS(i)); if (!p.ok) { if (!this.gl.getProgramParameter(p.p, this.gl.LINK_STATUS)) throw new Error('scene ' + i + ' ' + this.gl.getProgramInfoLog(p.p)); p.ok = true; } return p; }
  tex(w, h) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); this.hdr ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  size(cssW, cssH, stage) {
    const gl = this.gl, dp = Math.min(devicePixelRatio || 1, 2, Math.max(.8, Math.sqrt(2.1e6 / (cssW * cssH)))) * this.q, /* never more than 2.1 million pixels to start with */ w = Math.round(cssW * dp), h = Math.round(cssH * dp); this.cw = cssW; this.ch = cssH; this.st = stage; this.dp = dp;
    if (this.cv.width === w && this.cv.height === h && this.s) return; this.cv.width = w; this.cv.height = h;
    for (const k of ['s', 'a', 'b', 'c', 'd', 'g']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].f); }
    this.s = this.tex(w, h); const w4 = w >> 2, h4 = h >> 2; this.a = this.tex(w4, h4); this.b = this.tex(w4, h4); this.c = this.tex(w4 >> 2, h4 >> 2); this.d = this.tex(w4 >> 2, h4 >> 2); this.g = this.tex(w4 >> 1, h4 >> 1);
  }
  /* where the ten monoliths stand: a new plan for every section */
  layout(seed) { const r = rng(seed * 991 + 7), P = this.port || 0; this.ls = seed; this.lp = P; const m = Math.floor(r() * 4), ord = [5, 6, 4, 7, 1, 8, 2, 9, 3, 0]; this.SL = []; this.SH = []; this.LN = [];
    ord.forEach((i, n) => { const f = (n - 4.5) / 4.5; let x, z, a; if (m === 0) { x = f * 1.75; z = .5 * Math.abs(f) - .2 + .5 * r(); a = -f * .5 + .3 * (r() - .5); } else if (m === 1) { const t = n / 10 * 6.283; x = Math.sin(t) * 1.35; z = .35 - Math.cos(t) * 1.0; a = t + 3.14159; } else if (m === 2) { x = (n % 5 - 2) * .72 + (n > 4 ? .36 : 0); z = n > 4 ? .95 : -.25; a = .25 * (r() - .5); } else { x = f * 1.3; z = f * 1.1 + .35; a = -.62 + .1 * r(); }
      if (P) { x *= .56; z *= 1.25; } this.SL[i] = [x, z, a, (i === 5 || i === 9 ? .46 : .24 + .16 * r()) * (P ? .8 : 1)]; this.SH[i] = (i === 5 ? 1.35 : .7 + .75 * r()) * (P ? 1.2 : 1); this.LN[i] = [(r() - .5) * .34, (r() - .5) * .20]; }); this.apart(P); }
  /* outline of a block at height y: centre, its two axes and its half sizes */
  slice(i, y, da = 0, k = 1) { const [X, Z, a0, w] = this.SL[i], a = a0 + da, C = Math.cos(a), S = Math.sin(a), lx = this.LN[i][0] * k * y, lz = this.LN[i][1] * y; return { x: X + C * lx + S * lz, z: Z - S * lx + C * lz, u: [C, -S], v: [S, C], w: w / 2, t: .045 }; }
  /* how deep two outlines are into each other, and which way out. Negative: air between them */
  touch(p, q) { let d = 1e9, n = null; const dx = q.x - p.x, dz = q.z - p.z, ext = (o, m) => Math.abs(o.u[0] * m[0] + o.u[1] * m[1]) * o.w + Math.abs(o.v[0] * m[0] + o.v[1] * m[1]) * o.t; for (const m of [p.u, p.v, q.u, q.v]) { const s = dx * m[0] + dz * m[1], o = ext(p, m) + ext(q, m) - Math.abs(s); if (o < d) { d = o; n = s < 0 ? [-m[0], -m[1]] : m; } } return [d, n]; }
  /* no block goes through another, at any height, however it sways or leans */
  apart(P) {
    const air = .12, worst = (i, j) => { const top = Math.min(this.SH[i], this.SH[j]) * 1.05 + .07; let b = [-1e9, null]; for (let l = 0; l <= 6; l++) for (const [k, m] of [[1, 1], [1, .2], [.2, 1], [.2, .2]]) { const h = this.touch(this.slice(i, top * l / 6, 0, k), this.slice(j, top * l / 6, 0, m)); if (h[0] > b[0]) b = h; } return b; };
    for (let n = 0; n < 160; n++) { let moved = false; for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const [d, m] = worst(i, j), o = d + air; if (o <= 0) continue; moved = true; const f = o * .52 + .002, A = this.SL[i], B = this.SL[j]; A[0] -= m[0] * f; A[1] -= m[1] * f; B[0] += m[0] * f; B[1] += m[1] * f; }
      /* and none of them walks into the camera */
      for (const s of this.SL) { const near = P ? -.95 : -.75; if (s[1] < near) { s[1] = near; moved = true; } } if (!moved) return n; }
    return -1;
  }
  look(seed) { const r = rng(seed); this.cam = Math.floor(r() * 4); this.pal = Math.floor(r() * 3); this.dens = [.55, 1, 1, 1.7][Math.floor(r() * 4)]; this.layout(seed); }
  cutTo(v, seed) { if (this.T > 600) this.T0 += this.T; /* the clock goes back to zero behind a cut, never in sight */ if (!this.ready(v)) v = this.vb; this.va = this.vb = v; this.m = 1; const r = rng(seed); this.cam = Math.floor(r() * 4); }
  go(v) { if (v === this.vb) return; this.va = this.m > .5 ? this.vb : this.va; this.vb = v; this.m = 0; }
  /* same projections as the shader, for the hand */
  hit(x, y) {
    const s = this.st, qx = (x - s.x) / s.w, qy = (y - s.y) / s.h, k = Math.min(s.h, s.w * 1.06), cx = (x - s.x - s.w / 2) / k, cy = (y - s.y - s.h / 2) / k, r = Math.hypot(cx, cy), an = Math.atan2(cx, -cy) / (2 * Math.PI), T = this.T, pt = this.port, mx = (a, b) => a + (b - a) * pt; let u, v;
    const band = y => { let i = 0; for (let j = 0; j < DEF.length; j++) if (y >= this.Y[j]) i = j; return i; }, rot = (a, p, q) => { const S = Math.sin(a), C = Math.cos(a); return [C * p + S * q, -S * p + C * q]; };
    if (this.vb === 0) { u = qx; v = qy; }
    else if (this.vb === 1) { const cm = this.cam, ro = cm < .5 ? .06 * Math.sin(T * .11) : cm < 1.5 ? 1.5708 + .05 * Math.sin(T * .1) : cm < 2.5 ? .62 + .05 * Math.sin(T * .09) : -.30; let [X, Y] = rot(ro, cx, cy); X += cm > 2.5 ? -.16 : .05 * Math.sin(T * .07); Y += cm > 2.5 ? .10 : .03 * Math.sin(T * .09); let Wd = mx(1, .62), Hh = mx(.58, .98); if (cm > .5 && cm < 1.5) [Wd, Hh] = [Hh, Wd];
      const dx = X, dy = -Y, tx = Wd / Math.max(1e-4, Math.abs(dx)), ty = Hh / Math.max(1e-4, Math.abs(dy)), t = Math.min(tx, ty); let i, k; if (tx < ty) { k = Math.floor(Math.min(2.99, (dy * t / Hh * .5 + .5) * 3)); i = dx < 0 ? [6, 4, 2][k] : [7, 8, 3][k]; } else { k = Math.floor(Math.min(1.99, (dx * t / Wd * .5 + .5) * 2)); i = dy < 0 ? [5, 9][k] : [0, 1][k]; } u = 1 - (mx(.86, .80) * t - .42) / 6.4; return u > 0 && u < 1 ? { u, i, v: .5 } : null; }
    else if (this.vb === 2) { const cm = this.cam, yw = cm < .5 ? .12 * Math.sin(T * .06) : cm < 1.5 ? .62 + .08 * Math.sin(T * .05) : cm < 2.5 ? -.55 : .35, p = cm > 1.5 && cm < 2.5 ? .46 : cm > 2.5 ? -.10 : .07, ds = (cm > 1.5 && cm < 2.5 ? 2.55 : cm > 2.5 ? 1.62 : 2.05) * mx(1, 1.12); let o = [0, cm > 2.5 ? .16 : .42, -ds], d = [cx, -cy + (cm > 1.5 && cm < 2.5 ? -.13 : mx(.10, .06)), 1.15]; [d[1], d[2]] = rot(p, d[1], d[2]); { const [a, b] = rot(p, o[1] - .42, o[2]); o[1] = Math.max(.05, a + .42); o[2] = b; } [o[0], o[2]] = rot(yw, o[0], o[2]); o[2] += .35; [d[0], d[2]] = rot(yw, d[0], d[2]);
      let bt = 1e3, R = null; for (let i = 0; i < 10; i++) { const [X, Z, a0, wd] = this.SL[i], a = a0 + .1 * Math.sin(T * .05 + i), C = Math.cos(a), S = Math.sin(a), h = this.SH[i], [lx, lz] = this.ln?.[i] || [0, 0], loc = (p, y0) => { const q = [C * p[0] - S * p[2], p[1], S * p[0] + C * p[2]]; q[0] -= lx * (q[1] - y0); q[2] -= lz * (q[1] - y0); return q; }, O = loc([o[0] - X, o[1], o[2] - Z], 0), D = loc(d, 0); O[1] -= h / 2;
        let tn = -1e9, tf = 1e9; [wd / 2 + .02, h / 2, .045].forEach((e, k) => { const q = Math.abs(D[k]) < 1e-5 ? 1e-5 : D[k], A = (-e - O[k]) / q, B = (e - O[k]) / q; tn = Math.max(tn, Math.min(A, B)); tf = Math.min(tf, Math.max(A, B)); }); if (tn > tf || tn < .02 || tn > bt) continue; bt = tn; R = { u: Math.min(.999, Math.max(0, (O[1] + D[1] * tn) / h + .5)), i, v: .5, vert: 1 }; } return R; }
    else { let o = [mx(.10, 0), 0, -2.15], d = [cx, -cy, mx(1.62, 1.5)]; const cm = this.cam, yw = (cm < .5 ? 1 : cm < 1.5 ? -1 : cm < 2.5 ? .25 : -.45) * mx(.62, .34) + .16 * Math.sin(T * .11), p = (cm > 1.5 ? -.34 : .24) + .07 * Math.sin(T * .083 + 1); for (const w of [o, d]) { [w[1], w[2]] = rot(p, w[1], w[2]); [w[0], w[2]] = rot(yw, w[0], w[2]); } let t = -o[2] / d[2]; for (let n = 0; n < 4; n++) { const X = o[0] + d[0] * t, Y = o[1] + d[1] * t, z = .78 * (1 - .6 * pt) * (.26 * Math.sin(X * 1.7 + Y * 2.1 + T * .17) + .09 * Math.sin(X * 3.7 - Y * 2.9 - T * .23)); t = t * .15 + .85 * (z - o[2]) / d[2]; } u = (o[0] + d[0] * t) / mx(2.5, 1.25) + .5; v = .5 - (o[1] + d[1] * t) / mx(1.36, 1.9); }
    if (this.vb === 4) { const cm = this.cam, yw = cm < .5 ? .30 * Math.sin(T * .07) + .10 : cm < 1.5 ? -.78 + .1 * Math.sin(T * .05) : cm < 2.5 ? .55 + .08 * Math.sin(T * .06) : 0, S = Math.sin(yw), C = Math.cos(yw), wd = mx(3.1, 1.5); let o = [0, (cm > 2.5 ? .98 : cm > .5 && cm < 1.5 ? .13 : mx(.24, .42)) + .04 * Math.sin(T * .05), cm > 2.5 ? -1.55 : -1.50], d = [cx, -cy + (cm > 2.5 ? -.40 : mx(.21, .14)), mx(1.02, 1.12)]; for (const w of [o, d]) { const a = w[0], b = w[2]; w[0] = C * a + S * b; w[2] = -S * a + C * b; } let best = null, bd = .6; for (let n = 0; n < 10; n++) { const t = (-.55 + n * .235 - o[2]) / d[2], py = o[1] + d[1] * t, uu = (o[0] + d[0] * t) / wd + .5; const q = py < 0 ? -py * 1.6 : Math.max(0, py - .11); if (uu >= 0 && uu <= 1 && q < bd) { bd = q; best = { u: uu, i: 9 - n, v: .5 }; } } return best; }
    if (v < 0 || v > 1 || u < 0 || u > 1) return null; const i = band(v); return { u, i, v: (v - this.Y[i]) / (this.Y[i + 1] - this.Y[i]) };
  }
  draw(o) {
    if (this.lost) return;
    const c1 = x => Math.max(0, Math.min(1, x || 0)); o.kick = c1(o.kick); o.snare = c1(o.snare); o.metal = c1(o.metal); for (const v of o.V) { v.env = c1(v.env); v.lift = c1(v.lift); }
    const gl = this.gl, st = this.st, dp = this.dp; this.m = Math.min(1, this.m + o.dt / 1.1); this.zoom += o.dt * (.02 + .05 * o.energy) * (this.vb === 2 || this.va === 2 ? 1 : 0); this.zoom %= 1;
    this.T0 ??= 0; this.T = o.T - this.T0; if (this.T > 7200) { this.T0 = o.T; this.T = 0; } this.port = st.h > st.w ? 1 : 0; this.en += (o.energy - this.en) * Math.min(1, o.dt * 1.2); if (!(this.en >= 0 && this.en <= 1.2)) this.en = o.energy; this.cut *= Math.exp(-o.dt * 2.6);
    const F = (p, n, v) => gl.uniform1f(p.u(n), v), pass = (p, tg) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, tg ? tg.f : null); gl.viewport(0, 0, tg ? tg.w : this.cv.width, tg ? tg.h : this.cv.height); };
    if (this.lp !== this.port) this.layout(this.ls);
    /* the numbers of every frame live always in the same memory: nothing to clean up, no hiccups */
    const B = this.buf ||= { LN: new Float32Array(20), RT: new Float32Array(20), SL: new Float32Array(40), SH: new Float32Array(10), Y: new Float32Array(this.Y), N: new Float32Array(10), TL: new Float32Array(10), LF: new Float32Array(10), E: new Float32Array(10), HV: new Float32Array(10) }; this.ln ||= this.LN.map(() => [0, 0]);
    for (let i = 0; i < 10; i++) { const w = o.V[i], L = this.LN[i], S = this.SL[i], a = S[2] + .1 * Math.sin(this.T * .05 + i); B.LN[i * 2] = this.ln[i][0] = L[0] * (1 - .8 * w.env ** 2) + .03 * Math.sin(this.T * .13 + i * 2); B.LN[i * 2 + 1] = this.ln[i][1] = L[1]; B.RT[i * 2] = Math.cos(a); B.RT[i * 2 + 1] = Math.sin(a); B.SL.set(S, i * 4); B.SH[i] = this.SH[i]; B.TL[i] = w.tilt; B.LF[i] = w.lift; B.E[i] = w.env; B.HV[i] = w.hover || 0; }
    const V = o.V, k = this.k = Math.min(1, Math.max(.3, this.st.w * dp / 2000)) * this.dens;
    if (!this.ft) { this.ft = gl.createTexture(); this.fb = new Float32Array(5120); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, 512, 10); }
    /* behind the bar the sheet already carries the next pass */
    V.forEach((v, i) => { const F = v.F, G = v.G || F; for (let j = 0; j < 512; j++) { let b = o.u - j / 512; b -= Math.floor(b); this.fb[i * 512 + j] = b > .30 && j / 512 < o.u ? G[j] : j / 512 > o.u && b < .30 && v.H ? v.H[j] : F[j]; } });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 10, gl.RED, gl.FLOAT, this.fb);  gl.activeTexture(gl.TEXTURE0); this.gl_ = (this.gl_ || 0) * Math.exp(-o.dt * 7);
    const m = this.va === this.vb ? 1 : this.m * this.m * (3 - 2 * this.m), todo = (m >= 1 ? [[this.vb, 1]] : [[this.va, 1 - m], [this.vb, m]]).filter(x => x[1] > .002);
    todo.forEach(([sc, wt], nth) => { const S = this.prog(sc); pass(S, this.s); F(S, 'wt', wt); if (nth) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
gl.uniform2f(S.u('R'), this.s.w, this.s.h); gl.uniform4f(S.u('S'), st.x * dp, st.y * dp, st.w * dp, st.h * dp);
    F(S, 'uph', o.u); F(S, 'T', this.T); F(S, 'en', this.en); F(S, 'cut', this.cut); F(S, 'port', this.port); F(S, 'cam', this.cam); F(S, 'pal', this.pal); F(S, 'pxs', 1 / Math.min(st.h, st.w * 1.06) / dp); gl.uniform4fv(S.u('SL'), B.SL); gl.uniform1fv(S.u('SH'), B.SH); gl.uniform2fv(S.u('LN'), B.LN); gl.uniform2fv(S.u('RT'), B.RT); F(S, 'kick', o.kick); F(S, 'snare', o.snare); F(S, 'fF', o.fx.filter); F(S, 'fC', o.fx.crush); F(S, 'fS', o.fx.space); F(S, 'run', o.run ? 1 : 0); gl.uniform3f(S.u('AC'), ...o.accent);
    gl.uniform1fv(S.u('Y'), B.Y); 
    for (let i = 0; i < 10; i++) B.N[i] = Math.round(V[i].N * k); gl.uniform1fv(S.u('N'), B.N);
    gl.uniform1i(S.u('FT'), 3);   F(S, 'gl', this.gl_); gl.uniform1fv(S.u('TL'), B.TL); gl.uniform1fv(S.u('LF'), B.LF); gl.uniform1fv(S.u('E'), B.E); gl.uniform1fv(S.u('HV'), B.HV);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); });
    const blur = (src, dst, dx, dy, th) => { pass(this.pb, dst); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(this.pb.u('d'), dx / src.w, dy / src.h); gl.uniform2f(this.pb.u('R'), dst.w, dst.h); F(this.pb, 'th', th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.activeTexture(gl.TEXTURE0); blur(this.s, this.a, 2.5, 0, .55); blur(this.a, this.b, 0, 1.2, 0); blur(this.b, this.c, 2.2, 0, 0); blur(this.c, this.d, 0, 1.8, 0);
    /* vanishing point of each scene */
    const G = this.pr_, w5 = this.cw, h5 = this.ch, kk = Math.min(st.h, st.w * 1.06), vy = [0, 0, .06, 0, .20][this.vb], cx5 = (st.x + st.w / 2) / w5, cy5 = 1 - (st.y + st.h / 2 + vy * kk) / h5; pass(G, this.g); gl.bindTexture(gl.TEXTURE_2D, this.b.t); gl.uniform2f(G.u('R'), this.g.w, this.g.h); gl.uniform2f(G.u('C'), cx5, cy5); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const C = this.pc; pass(C, null); [this.s, this.b, this.d, this.g].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); }); gl.uniform1i(C.u('t'), 0); gl.uniform1i(C.u('b'), 1); gl.uniform1i(C.u('b2'), 2); gl.uniform1i(C.u('g'), 3); F(C, 'ra', this.vb === 0 ? .25 : .95);
    gl.uniform2f(C.u('R'), this.cv.width, this.cv.height); F(C, 'T', o.T % 10); F(C, 'ca', .0006 + .005 * o.metal); F(C, 'fl', .10 * o.kick); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
}
