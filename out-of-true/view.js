/* VØID_LOOM · OUT OF TRUE · image. The shader draws the two sheets; the moiré is not drawn, it happens. */
'use strict';
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
/* one program per scene: each compiles alone, and a frame only pays for the scene it shows */
const FS = SC => `#version 300 es
#define SC ${SC}
precision highp float;out vec4 o;
uniform vec2 R;uniform vec4 S;uniform float uph,T,mixv,zoom,kick,metalE,snare,run,en,cut,port;uniform float wt,psh;
uniform float cam,pal,pxs;uniform highp sampler2D FT;uniform float gl;
uniform float Y[11],N[10],TL[10],LF[10],E[10],HV[10],fF,fC,fS;uniform vec3 AC;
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
/* WHEEL: ten rings around one centre, and time runs round. A wheel that is out of true: each ring leans its own way, and leans more when it is struck.
   They share a centre and no two share a radius, so they can never touch */
uniform vec3 RN[10],RP[10],CR,CX,CY,CZ;
const float FL=-.60;
vec2 rad(int i){return vec2(mix(1.30,.26,Y[i])-.007,mix(1.30,.26,min(Y[i+1],1.))+.007);}
vec3 sky(vec3 rd){float h=abs(rd.y),b=n2(vec2(rd.x*4.+T*.02,h*9.+rd.z*2.))*.6+.4;return mix(vec3(.42,.60,1.),AC,clamp(snare*.6,0.,1.))*(.035+.07*en+.20*kick)*exp(-h*6.)*b;}
vec3 rings(vec3 ro,vec3 rd,float pk,float soft,out float bt){
  bt=1e3;int bi=-1;vec3 bp=vec3(0);float br=0.;
  for(int i=0;i<10;i++){float d=dot(rd,RN[i]);if(abs(d)<1e-3)continue;float t=-dot(ro,RN[i])/d;if(t<.03||t>bt)continue;vec3 p=ro+rd*t;float r=length(p);vec2 q=rad(i);if(r>q.x||r<q.y)continue;bt=t;bi=i;bp=p;br=r;}
  if(bi<0)return vec3(0);
  vec2 q=rad(bi);vec3 n=RN[bi],tg=normalize(cross(n,bp)),ra=bp/br;float u=fract(atan(bp.z,bp.x)/(2.*PI)+.5),px=pk*bt/1.25,ct=abs(dot(rd,n));
  float st=max(.12,length(tg-rd*dot(tg,rd))),sr=max(.06,length(ra-rd*dot(ra,rd))),fu=px*soft/(br*2.*PI*st),fy=px*soft/sr,ed=min(q.x-br,br-q.y),y=(q.x-br)/(q.x-q.y);
  float dn=floor(2.*PI*(q.x+q.y)*.5/.040)/N[bi]*(.75+.25*cut);vec3 col=paint(bi,u,clamp(y,0.,1.),fu,dn);
  col*=ss(0.,fy*1.5,ed)*(.75+.45*ct);
  col+=vec3(.76,.87,1.)*ss(fy*2.4+.004,fy*.4,ed)*(.10+.65*E[bi]*E[bi]+.12*HV[bi]);                 /* the cut edge of the metal */
  /* turned metal: the light opens in a fan from the centre */
  vec3 L1=normalize(vec3(-.55,.62,.55)),L2=normalize(vec3(.75,.35,-.35));float h1=dot(normalize(L1-rd),tg),h2=dot(normalize(L2-rd),tg);
  col+=(vec3(.55,.72,1.)*pow(max(0.,1.-h1*h1),130.)*.16+vec3(1.,.74,.62)*pow(max(0.,1.-h2*h2),190.)*.13)*(.35+.65*LF[bi])*(.80+.25*n2(vec2(br*190.,u*2.)));
  col+=(vec3(.62,.78,1.)*.05+AC*E[bi]*E[bi]*.55)*exp(-abs(fract(u-uph+.5)-.5)*br*24.)*LF[bi];
  return col*exp(-max(0.,bt-1.2)*.10);}
vec3 wheel(vec2 c){
  vec3 ro=CR,rd=normalize(CX*c.x-CY*c.y+CZ*1.25);float bt,b2;vec3 col=rings(ro,rd,pxs,1.,bt);float fl=rd.y<-1e-3?(FL-ro.y)/rd.y:1e3;
  if(fl>0.&&fl<bt){vec3 p=ro+rd*fl;float pud=ss(.30,.72,n2(p.xz*1.6+3.)*.65+n2(p.xz*5.)*.35),w=n2(p.xz*19.-T*.12)-.5;vec3 r=reflect(rd,vec3(0,1,0));r.xz+=w*.022;r=normalize(r);float fr=mix(.14,.42,pud)*(.5+.5*pow(1.-abs(rd.y),2.));
    vec3 rf=rings(p+vec3(0,.002,0),r,pxs,mix(9.,4.,pud),b2)*exp(-(b2)*.25);if(b2>900.)rf+=sky(r);vec3 g=vec3(0);for(int i=0;i<10;i++){vec2 d=p.xz-RP[i].xz;g+=(AC*E[i]*E[i]*.30+vec3(.5,.68,1.)*.018*LF[i])*exp(-dot(d,d)*7.);}
    col=(rf*fr+g*(.3+.6*pud))*exp(-fl*.10)*ss(9.,1.5,length(p.xz))+sky(rd)*ss(3.,10.,fl);}
  else if(bt>900.)col+=sky(rd);
  /* the air around whatever is sounding, and the axle */
  float lim=min(bt,fl>0.?fl:1e3);for(int i=0;i<10;i++){vec3 e=RP[i]-ro;float t=clamp(dot(e,rd),0.,lim);e-=rd*t;col+=(AC*E[i]*E[i]*.030+vec3(.55,.72,1.)*.0016*LF[i])/(dot(e,e)*22.+.06);}
  {float t=clamp(dot(-ro,rd),0.,lim);vec3 e=ro+rd*t;col+=vec3(.85,.93,1.)*(.0011+.010*kick*kick)/(dot(e,e)*6.+.006);}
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
  float k0=kick*exp(-dot(c,c)*3.);c*=1.-.035*k0;
#if SC!=0
  c*=1.-.15*psh;
#endif
 q=(q-.5)*vec2(1.,1.-.012*kick)+.5;
#if SC==1
  vec3 col=hall(c);
#elif SC==2
  vec3 col=wheel(c);
#elif SC==4
  vec3 col=arr(c);
#else
#if SC==0
  /* a wall of light standing on a black floor */
  float wh=S.x<1.?.86:1.,rf=0.;q.y/=wh;if(q.y>1.){rf=(q.y-1.)/.42;float rp=n2(vec2(q.x*46.,q.y*30.+T*.35))-.5;q.x+=rp*.006*rf;q.y=1.-(q.y-1.)*1.7-.004;}
#endif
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
#if SC==0
  if(rf>0.)col*=rf<1.?.42*exp(-rf*2.6)*(.7+.6*n2(vec2(q.x*7.,rf*9.))):0.;
  col+=(vec3(.45,.62,1.)*.030*(.4+en)+AC*kick*.05)*exp(-abs(rf>0.?-rf*.42:1.-q.y)*9.)*step(0.,q.x)*step(q.x,1.);
#endif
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
  vec2 ff=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec2 oq=max(vec2(S.x-ff.x,S.y-ff.y),vec2(ff.x-S.x-S.z,ff.y-S.y-S.w));float od=length(max(oq,0.));col*=mix(1.,.30,ss(0.,R.y*.24,od)*step(1.,S.x));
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
/* phosphor: what was bright a moment ago is still there, and drifts away from the vanishing point */
const FH = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t,p;uniform vec2 R,C;uniform float k,z;
void main(){vec2 u=gl_FragCoord.xy/R;vec3 a=max(texture(t,u).rgb-.30,0.),b=texture(p,C+(u-C)*z).rgb*k;o=vec4(min(max(a,b),vec3(6.)),1);}`;
const FC = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t,b,b2,g,e,h0;uniform vec2 R;uniform float T,ca,fl,ra;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T)*43758.5453);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec3 film(vec3 x){x*=1.12;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/R,c=u-.5;float r2=dot(c,c);vec2 k=c*(ca+r2*.0035);
vec3 s=vec3(texture(t,u-k).r,texture(t,u).g,texture(t,u+k).b),b1=texture(b,u).rgb,bb=texture(b2,u).rgb;
s=mix(s,b1+s*.35,ss(.16,.46,r2)*.45);                         /* the lens loses its edges */
vec3 tr=texture(h0,u).rgb;s+=max(tr-s*1.1,0.)*vec3(.62,.50,.66);
s+=b1*.75+bb*vec3(1.45,1.15,1.10)+texture(g,u).rgb*ra+texture(e,u).rgb*vec3(.55,.80,1.45)*.85;s*=1.+fl;s*=1.-r2*.55;
float l=max(max(s.r,s.g),s.b);vec3 a=film(s),e=s/max(l,1e-4)*film(vec3(l)).x;s=mix(a,e,.55);
s=pow(max(s,0.),vec3(.88));s+=(h(gl_FragCoord.xy)-.5)*.014;o=vec4(s,1);}`;

const VIEWS = ['PLANE', 'HALL', 'WHEEL', 'AIR', 'ARRAY'];
class View {
  constructor(cv, first = 0) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2');
    this.cv = cv; this.va = this.vb = first; this.m = 1; this.q = 1; this.zoom = 0; this.k = 1; this.en = .4; this.cut = 0; this.T = 0; this.cam = 0; this.pal = 0; this.dens = 1; this.layout(1);
    this.boot(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; for (const k of ['s', 'a', 'b', 'c', 'd', 'g', 'e', 'h', 'j', 'ft']) this[k] = null; this.boot(); this.size(this.cw, this.ch, this.st); });
    const tot = DEF.reduce((s, d) => s + d.h, 0); let y = 0; this.Y = [0]; DEF.forEach(d => { y += d.h / tot; this.Y.push(y); }); this.Y[DEF.length] = 1.0001;
  }
  /* everything that lives in the graphics card. It runs again if the card drops it */
  boot() {
    const gl = this.gl;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; this.par = gl.getExtension('KHR_parallel_shader_compile');
    const pr = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return { p, ok: false, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
    this.make = pr; this.scn = []; this.scn[this.vb] = pr(FS(this.vb)); this.pb = pr(FB); this.pc = pr(FC); this.pr_ = pr(FR); this.ph = pr(FH); this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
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
    for (const k of ['s', 'a', 'b', 'c', 'd', 'g', 'e', 'h', 'j']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].f); }
    this.s = this.tex(w, h); const w4 = w >> 2, h4 = h >> 2; this.a = this.tex(w4, h4); this.b = this.tex(w4, h4); this.c = this.tex(w4 >> 2, h4 >> 2); this.d = this.tex(w4 >> 2, h4 >> 2); this.g = this.tex(w4 >> 1, h4 >> 1); this.e = this.tex(w4 >> 2, h4 >> 2); this.h = this.tex(w >> 1, h >> 1); this.j = this.tex(w >> 1, h >> 1); this.fresh = 1;
  }
  /* how the ten rings lean: a new wheel for every phrase. It always changes through the flat position */
  layout(seed) { const r = rng(seed * 991 + 7), m = Math.floor(r() * 4), a0 = r() * 6.283, sg = r() < .5 ? 1 : -1; this.ls = seed; const next = Array.from({ length: 10 }, (_, i) => { const k = i / 9, w = m === 0 ? [.05 + .05 * r(), a0 + 6.283 * r()] : m === 1 ? [.06 + .34 * k, a0] : m === 2 ? [.24, a0 + sg * i * .42] : [i % 2 ? .30 : .05, a0 + (i % 2 ? 0 : 1.6)]; return w; }); if (this.RB) this.nextRB = next; else { this.RB = next; this.amp = 1; } }
  look(seed) { const r = rng(seed); this.cam = Math.floor(r() * 4); this.pal = Math.floor(r() * 3); this.dens = [.55, 1, 1, 1.7][Math.floor(r() * 4)]; this.layout(seed); }
  cutTo(v, seed) { if (this.T > 600) this.T0 += this.T; /* the clock goes back to zero behind a cut, never in sight */ if (!this.ready(v)) v = this.vb; this.va = this.vb = v; this.m = 1; const r = rng(seed); this.cam = Math.floor(r() * 4); }
  go(v) { if (v === this.vb) return; this.va = this.m > .5 ? this.vb : this.va; this.vb = v; this.m = 0; }
  /* same projections as the shader, for the hand */
  hit(x, y) {
    const s = this.st, qx = (x - s.x) / s.w, qy = (y - s.y) / s.h / (this.vb === 0 && s.x < 1 ? .86 : 1), k = Math.min(s.h, s.w * 1.06) / (this.vb === 0 ? 1 : 1 - .15 * (this.psh || 0)), cx = (x - s.x - s.w / 2) / k, cy = (y - s.y - s.h / 2) / k, r = Math.hypot(cx, cy), an = Math.atan2(cx, -cy) / (2 * Math.PI), T = this.T, pt = this.port, mx = (a, b) => a + (b - a) * pt; let u, v;
    const band = y => { let i = 0; for (let j = 0; j < DEF.length; j++) if (y >= this.Y[j]) i = j; return i; }, rot = (a, p, q) => { const S = Math.sin(a), C = Math.cos(a); return [C * p + S * q, -S * p + C * q]; };
    if (this.vb === 0) { u = qx; v = qy; }
    else if (this.vb === 1) { const cm = this.cam, ro = cm < .5 ? .06 * Math.sin(T * .11) : cm < 1.5 ? 1.5708 + .05 * Math.sin(T * .1) : cm < 2.5 ? .62 + .05 * Math.sin(T * .09) : -.30; let [X, Y] = rot(ro, cx, cy); X += cm > 2.5 ? -.16 : .05 * Math.sin(T * .07); Y += cm > 2.5 ? .10 : .03 * Math.sin(T * .09); let Wd = mx(1, .62), Hh = mx(.58, .98); if (cm > .5 && cm < 1.5) [Wd, Hh] = [Hh, Wd];
      const dx = X, dy = -Y, tx = Wd / Math.max(1e-4, Math.abs(dx)), ty = Hh / Math.max(1e-4, Math.abs(dy)), t = Math.min(tx, ty); let i, k; if (tx < ty) { k = Math.floor(Math.min(2.99, (dy * t / Hh * .5 + .5) * 3)); i = dx < 0 ? [6, 4, 2][k] : [7, 8, 3][k]; } else { k = Math.floor(Math.min(1.99, (dx * t / Wd * .5 + .5) * 2)); i = dy < 0 ? [5, 9][k] : [0, 1][k]; } u = 1 - (mx(.86, .80) * t - .42) / 6.4; return u > 0 && u < 1 ? { u, i, v: .5 } : null; }
    else if (this.vb === 2) { const C = this.cm; if (!C) return null; const d = [0, 1, 2].map(k => C.x[k] * cx - C.y[k] * cy + C.z[k] * 1.25); let bt = 1e3, R = null; for (let i = 0; i < 10; i++) { const n = [0, 1, 2].map(k => this.buf.RN[i * 3 + k]), q = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (Math.abs(q) < 1e-3) continue; const t = -(C.o[0] * n[0] + C.o[1] * n[1] + C.o[2] * n[2]) / q; if (t < .03 || t > bt) continue; const p = [0, 1, 2].map(k => C.o[k] + d[k] * t), r = Math.hypot(...p), a = 1.30 - 1.04 * this.Y[i], b = 1.30 - 1.04 * Math.min(1, this.Y[i + 1]); if (r > a || r < b) continue; bt = t; let u = Math.atan2(p[2], p[0]) / (2 * Math.PI) + .5; R = { u: u - Math.floor(u), i, v: (a - r) / (a - b), round: 1 }; } return R; }
    else { let o = [mx(.10, 0), 0, -2.15], d = [cx, -cy, mx(1.62, 1.5)]; const cm = this.cam, yw = (cm < .5 ? 1 : cm < 1.5 ? -1 : cm < 2.5 ? .25 : -.45) * mx(.62, .34) + .16 * Math.sin(T * .11), p = (cm > 1.5 ? -.34 : .24) + .07 * Math.sin(T * .083 + 1); for (const w of [o, d]) { [w[1], w[2]] = rot(p, w[1], w[2]); [w[0], w[2]] = rot(yw, w[0], w[2]); } let t = -o[2] / d[2]; for (let n = 0; n < 4; n++) { const X = o[0] + d[0] * t, Y = o[1] + d[1] * t, z = .78 * (1 - .6 * pt) * (.26 * Math.sin(X * 1.7 + Y * 2.1 + T * .17) + .09 * Math.sin(X * 3.7 - Y * 2.9 - T * .23)); t = t * .15 + .85 * (z - o[2]) / d[2]; } u = (o[0] + d[0] * t) / mx(2.5, 1.25) + .5; v = .5 - (o[1] + d[1] * t) / mx(1.36, 1.9); }
    if (this.vb === 4) { const cm = this.cam, yw = cm < .5 ? .30 * Math.sin(T * .07) + .10 : cm < 1.5 ? -.78 + .1 * Math.sin(T * .05) : cm < 2.5 ? .55 + .08 * Math.sin(T * .06) : 0, S = Math.sin(yw), C = Math.cos(yw), wd = mx(3.1, 1.5); let o = [0, (cm > 2.5 ? .98 : cm > .5 && cm < 1.5 ? .13 : mx(.24, .42)) + .04 * Math.sin(T * .05), cm > 2.5 ? -1.55 : -1.50], d = [cx, -cy + (cm > 2.5 ? -.40 : mx(.21, .14)), mx(1.02, 1.12)]; for (const w of [o, d]) { const a = w[0], b = w[2]; w[0] = C * a + S * b; w[2] = -S * a + C * b; } let best = null, bd = .6; for (let n = 0; n < 10; n++) { const t = (-.55 + n * .235 - o[2]) / d[2], py = o[1] + d[1] * t, uu = (o[0] + d[0] * t) / wd + .5; const q = py < 0 ? -py * 1.6 : Math.max(0, py - .11); if (uu >= 0 && uu <= 1 && q < bd) { bd = q; best = { u: uu, i: 9 - n, v: .5 }; } } return best; }
    if (v < 0 || v > 1 || u < 0 || u > 1) return null; const i = band(v); return { u, i, v: (v - this.Y[i]) / (this.Y[i + 1] - this.Y[i]) };
  }
  draw(o) {
    if (this.lost) return;
    const c1 = x => Math.max(0, Math.min(1, x || 0)); o.kick = c1(o.kick); o.snare = c1(o.snare); o.metal = c1(o.metal); for (const v of o.V) { v.env = c1(v.env); v.lift = c1(v.lift); }
    const gl = this.gl, st = this.st, dp = this.dp; this.m = Math.min(1, this.m + o.dt / 1.1); this.zoom += o.dt * (.02 + .05 * o.energy) * (this.vb === 2 || this.va === 2 ? 1 : 0); this.zoom %= 1;
    this.T0 ??= 0; this.T = o.T - this.T0; if (this.T > 7200) { this.T0 = o.T; this.T = 0; } this.port = st.h > st.w ? 1 : 0; this.en += (o.energy - this.en) * Math.min(1, o.dt * 1.2); if (!(this.en >= 0 && this.en <= 1.2)) this.en = o.energy; this.cut *= Math.exp(-o.dt * 2.6);
    /* the camera never stands still: it leans in slowly, and every cut takes it back */
    { const key = this.vb * 10 + this.cam; if (key !== this.shot) { const hard = this.m >= 1; if (hard) { this.pz = 0; this.fresh = 1; } this.shot = key; } this.pz = Math.min(1, (this.pz || 0) + o.dt / 22 * (.6 + .8 * this.en)); const e = this.pz; this.psh = e * (2 - e); }
    const F = (p, n, v) => gl.uniform1f(p.u(n), v), pass = (p, tg) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, tg ? tg.f : null); gl.viewport(0, 0, tg ? tg.w : this.cv.width, tg ? tg.h : this.cv.height); };
    /* the numbers of every frame live always in the same memory: nothing to clean up, no hiccups */
    const B = this.buf ||= { RN: new Float32Array(30), RP: new Float32Array(30), Y: new Float32Array(this.Y), N: new Float32Array(10), TL: new Float32Array(10), LF: new Float32Array(10), E: new Float32Array(10), HV: new Float32Array(10) };
    if (this.nextRB) { this.amp = Math.max(0, this.amp - o.dt * 2.6); if (this.amp === 0) { this.RB = this.nextRB; this.nextRB = null; } } else this.amp = Math.min(1, this.amp + o.dt * 1.3);
    { const T = this.T, ea = this.amp * this.amp * (3 - 2 * this.amp), cam = this.cam, P = this.port, pi = [.44, .33, 1.28, .62][cam] + .05 * Math.sin(T * .06), ya = [.4, 2.1, .9, -1.1][cam] + T * .018, ds = [2.05, 1.62, 2.10, 1.42][cam] * (P ? 1.35 : 1) * (1 - .03 * Math.sin(T * .05)), ro = P ? 0 : [0, .10, 0, -.24][cam], tx = [0, .16, 0, .22][cam] * (P ? .3 : 1);
      const z = [-Math.sin(ya) * Math.cos(pi), -Math.sin(pi), Math.cos(ya) * Math.cos(pi)], x0 = [Math.cos(ya), 0, Math.sin(ya)], y0 = [z[1] * x0[2] - z[2] * x0[1], z[2] * x0[0] - z[0] * x0[2], z[0] * x0[1] - z[1] * x0[0]], sy = y0[1] < 0 ? -1 : 1, c = Math.cos(ro), s = Math.sin(ro), x = x0.map((q, k) => q * c + y0[k] * sy * s), y = x0.map((q, k) => -q * s + y0[k] * sy * c);
      this.cm = { o: z.map((q, k) => -q * ds + x[k] * tx + (k === 1 ? .02 : 0)), x, y, z };
      for (let i = 0; i < 10; i++) { const [a, w] = this.RB[i], v = o.V[i], e = v.env * v.env, l = v.lift, A = ea * (a * (.55 + .45 * l) + .13 * e) + .010, W = w + T * (.05 + .012 * i), nx = Math.sin(A) * Math.cos(W), nz = Math.sin(A) * Math.sin(W), ny = Math.cos(A); B.RN[i * 3] = nx; B.RN[i * 3 + 1] = ny; B.RN[i * 3 + 2] = nz;
        const an = (o.u - .5) * 2 * Math.PI, r = 1.30 - 1.04 * (this.Y[i] + Math.min(1, this.Y[i + 1])) / 2, px = Math.cos(an), pz = Math.sin(an), py = -(px * nx + pz * nz) / ny, q = r / Math.hypot(px, py, pz); B.RP[i * 3] = px * q; B.RP[i * 3 + 1] = py * q; B.RP[i * 3 + 2] = pz * q; } }
    for (let i = 0; i < 10; i++) { const w = o.V[i]; B.TL[i] = w.tilt; B.LF[i] = w.lift; B.E[i] = w.env; B.HV[i] = w.hover || 0; }
    const V = o.V, k = this.k = Math.min(1, Math.max(.3, this.st.w * dp / 2000)) * this.dens;
    if (!this.ft) { this.ft = gl.createTexture(); this.fb = new Float32Array(5120); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, 512, 10); }
    /* behind the bar the sheet already carries the next pass */
    V.forEach((v, i) => { const F = v.F, G = v.G || F; for (let j = 0; j < 512; j++) { let b = o.u - j / 512; b -= Math.floor(b); this.fb[i * 512 + j] = b > .30 && j / 512 < o.u ? G[j] : j / 512 > o.u && b < .30 && v.H ? v.H[j] : F[j]; } });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 10, gl.RED, gl.FLOAT, this.fb);  gl.activeTexture(gl.TEXTURE0); this.gl_ = (this.gl_ || 0) * Math.exp(-o.dt * 7);
    const m = this.va === this.vb ? 1 : this.m * this.m * (3 - 2 * this.m), todo = (m >= 1 ? [[this.vb, 1]] : [[this.va, 1 - m], [this.vb, m]]).filter(x => x[1] > .002);
    todo.forEach(([sc, wt], nth) => { const S = this.prog(sc); pass(S, this.s); F(S, 'wt', wt); if (nth) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
gl.uniform2f(S.u('R'), this.s.w, this.s.h); gl.uniform4f(S.u('S'), st.x * dp, st.y * dp, st.w * dp, st.h * dp);
    F(S, 'uph', o.u); F(S, 'psh', this.psh); F(S, 'T', this.T); F(S, 'en', this.en); F(S, 'cut', this.cut); F(S, 'port', this.port); F(S, 'cam', this.cam); F(S, 'pal', this.pal); F(S, 'pxs', 1 / Math.min(st.h, st.w * 1.06) / dp); if (sc === 2) { gl.uniform3fv(S.u('RN'), B.RN); gl.uniform3fv(S.u('RP'), B.RP); gl.uniform3fv(S.u('CR'), this.cm.o); gl.uniform3fv(S.u('CX'), this.cm.x); gl.uniform3fv(S.u('CY'), this.cm.y); gl.uniform3fv(S.u('CZ'), this.cm.z); } F(S, 'kick', o.kick); F(S, 'snare', o.snare); F(S, 'fF', o.fx.filter); F(S, 'fC', o.fx.crush); F(S, 'fS', o.fx.space); F(S, 'run', o.run ? 1 : 0); gl.uniform3f(S.u('AC'), ...o.accent);
    gl.uniform1fv(S.u('Y'), B.Y); 
    for (let i = 0; i < 10; i++) B.N[i] = Math.round(V[i].N * k); gl.uniform1fv(S.u('N'), B.N);
    gl.uniform1i(S.u('FT'), 3);   F(S, 'gl', this.gl_); gl.uniform1fv(S.u('TL'), B.TL); gl.uniform1fv(S.u('LF'), B.LF); gl.uniform1fv(S.u('E'), B.E); gl.uniform1fv(S.u('HV'), B.HV);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); });
    const blur = (src, dst, dx, dy, th) => { pass(this.pb, dst); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(this.pb.u('d'), dx / src.w, dy / src.h); gl.uniform2f(this.pb.u('R'), dst.w, dst.h); F(this.pb, 'th', th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.activeTexture(gl.TEXTURE0); blur(this.s, this.a, 2.5, 0, .55); blur(this.a, this.b, 0, 1.2, 0); blur(this.b, this.c, 2.2, 0, 0); blur(this.c, this.d, 0, 1.8, 0); blur(this.c, this.e, 4.2, 0, .05);
    /* vanishing point of each scene */
    const G = this.pr_, w5 = this.cw, h5 = this.ch, kk = Math.min(st.h, st.w * 1.06), vy = [0, 0, 0, 0, .20][this.vb], cx5 = (st.x + st.w / 2) / w5, cy5 = 1 - (st.y + st.h / 2 + vy * kk) / h5; pass(G, this.g); gl.bindTexture(gl.TEXTURE_2D, this.b.t); gl.uniform2f(G.u('R'), this.g.w, this.g.h); gl.uniform2f(G.u('C'), cx5, cy5); gl.drawArrays(gl.TRIANGLES, 0, 3);
    { const H = this.ph; [this.h, this.j] = [this.j, this.h]; pass(H, this.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.s.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.j.t); gl.uniform1i(H.u('t'), 0); gl.uniform1i(H.u('p'), 1); gl.uniform2f(H.u('R'), this.h.w, this.h.h); gl.uniform2f(H.u('C'), cx5, cy5); F(H, 'k', this.fresh ? 0 : Math.exp(-o.dt * (o.fx.space > .3 ? 1.6 : 4.6))); F(H, 'z', this.vb === 0 ? 1 : 1 - o.dt * .22); this.fresh = 0; gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const C = this.pc; pass(C, null); [this.s, this.b, this.d, this.g, this.e, this.h].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); }); gl.uniform1i(C.u('t'), 0); gl.uniform1i(C.u('b'), 1); gl.uniform1i(C.u('b2'), 2); gl.uniform1i(C.u('g'), 3); gl.uniform1i(C.u('e'), 4); gl.uniform1i(C.u('h0'), 5); F(C, 'ra', this.vb === 0 ? .25 : .95);
    gl.uniform2f(C.u('R'), this.cv.width, this.cv.height); F(C, 'T', o.T % 10); F(C, 'ca', .0006 + .005 * o.metal); F(C, 'fl', .10 * o.kick); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
}
