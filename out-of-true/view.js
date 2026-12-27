/* VØID_LOOM · OUT OF TRUE · image. The shader draws the two sheets; the moiré is not drawn, it happens. */
'use strict';
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R;uniform vec4 S;uniform float uph,T,mixv,zoom,kick,metalE,snare,run,en,cut,port;uniform int va,vb;
uniform vec4 SL[10];uniform float cam,pal,pxs;uniform highp sampler2D FT;uniform float gl;
uniform float Y[11],N[10],TL[10],LF[10],E[10],HV[10],SH[10],fF,fC,fS;uniform vec3 AC;
const float PI=3.14159265;
float hash(float n){return fract(sin(n*91.345)*47453.5);}
/* the bend of sheet B, read from the score */
float bendF(int i,float u){float x=fract(u)*512.;int a=int(x),b=min(a+1,511);float p=texelFetch(FT,ivec2(a,i),0).r,q=texelFetch(FT,ivec2(b,i),0).r;return abs(q-p)>.9?p:mix(p,q,fract(x));}
float agree(int i,float u){float d=abs(fract(bendF(i,u)+.5)-.5);return max(0.,1.-d/.40);}
int band(float y){int i=0;for(int j=0;j<10;j++)if(y>=Y[j])i=j;return i;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
/* AIR: the two sheets as real planes in a dark room */
void ray(vec2 c,out vec3 ro,out vec3 rd){ro=vec3(mix(.10,0.,port),0,-2.15);rd=normalize(vec3(c.x,-c.y,mix(1.62,1.5,port)));
  float yw=(cam<.5?1.:cam<1.5?-1.:cam<2.5?.25:-.45)*mix(.62,.34,port)+.16*sin(T*.11),pt=(cam>1.5?-.34:.24)+.07*sin(T*.083+1.);
  ro.yz=rot(pt)*ro.yz;rd.yz=rot(pt)*rd.yz;ro.xz=rot(yw)*ro.xz;rd.xz=rot(yw)*rd.xz;}
vec2 sheetAt(vec3 ro,vec3 rd,float z){float t=(z-ro.z)/rd.z;vec3 p=ro+rd*t;return vec2(p.x/mix(2.5,1.25,port)+.5,.5-p.y/mix(1.36,1.9,port));}
/* every projection returns cycle position u and sheet position y. nz: how much the surface faces us */
vec2 proj(int v,vec2 q,vec2 c,out float nz){
  nz=1.;
  if(v==0)return q;
  if(v!=3)return vec2(-1.);
  vec3 ro,rd;ray(c,ro,rd);return sheetAt(ro,rd,0.);
}
float slit(float p,float w){float d=.40;w=max(w,.02);p=fract(p+d*.5);return clamp(p/w+.5,0.,1.)-clamp((p-d)/w+.5,0.,1.)+clamp((p-1.)/w+.5,0.,1.);}
float seam(float x){return min(length(vec2(dFdx(x),dFdy(x))),length(vec2(dFdx(fract(x+.5)),dFdy(fract(x+.5)))));}
/* one strip of double sheet, painted anywhere in space. u: time, y: across, fu: size of a pixel in u */
vec3 split(float e){return pal<.5?vec3(1.):pal<1.5?mix(vec3(1.),vec3(.72,1.05,1.35),e):mix(vec3(1.),vec3(1.35,.86,1.12),e);}
vec3 paint(int i,float u,float y,float fu,float dn){
  float beh=fract(uph-u),ahead=1.-beh,nn=N[i]*dn,sl=floor(y*(3.+floor(hash(float(i)+floor(T*3.))*9.))),r1=hash(sl*3.1+float(i)*7.7+floor(T*11.)),hw=E[i]*exp(-beh*13.);
  float bend=hw*(.024*(r1-.5)+.010*sin(y*PI)*sin(beh*70.))+gl*(r1-.5)*.05*step(.55,hash(sl+float(i)*2.3+floor(T*7.)))+cut*(hash(sl+float(i))-.5)*.16*cut;
  float wa=fu*nn,pa=(u+bend)*nn,df=bendF(i,u-TL[i]*(y*4.-.5)/128.),pb=pa+df,fine=smoothstep(.42,.24,wa)*(1.-fF*.94),ds=.014+.17*E[i]*(i==3||i==7||i==2||i==8?1.:.35)+.05*cut;
  float A=slit(pa,wa),on=smoothstep(.5,1.,LF[i]);vec3 B=vec3(slit(pb-ds,wa),slit(pb,wa),slit(pb+ds,wa)),dd=abs(fract(vec3(df-ds,df,df+ds)+.5)-.5),mean=max(vec3(0),1.-dd/.40);
  float trail=exp(-beh*mix(4.2,.9,fS)),near=exp(-min(beh,ahead)*9.),ridge=.5+.5*cos(2.*PI*pa);ridge*=ridge;
  vec3 col=mix(mean*.45,A*B,fine)*on*(.46+1.6*trail)*(1.+.8*E[i]*trail)*split(.5+.5*mean.g);
  col+=vec3(.86,.93,1.)*mix(.3,A,fine)*(.030+.10*near)+ridge*fine*.05*near;col+=vec3(.7,.8,1.)*HV[i]*.05;
  float st=exp(-beh*26.)*E[i]*on*mean.g;col=mix(col,AC*(A*B.g*2.8+mean.g*.5),clamp(st*1.9,0.,1.));
  col+=vec3(1.1)*smoothstep(1.4,.3,min(beh,ahead)/max(fu,1e-5))*(.4+.6*run);return col;}
/* HALL: you stand in the corridor and time comes at you */
vec3 hall(vec2 c){
  float ro=cam<.5?.06*sin(T*.11):cam<1.5?1.5708+.05*sin(T*.1):cam<2.5?.62+.05*sin(T*.09):-.30;c=rot(ro)*c;c+=vec2(cam>2.5?-.16:.05*sin(T*.07),cam>2.5?.10:.03*sin(T*.09));
  float W=mix(1.0,.62,port),Hh=mix(.58,.98,port),L=6.4;if(cam>.5&&cam<1.5){float t=W;W=Hh;Hh=t;}
  float fo=mix(.86,.80,port);vec3 rd=vec3(c.x,-c.y,fo);float tx=W/max(abs(rd.x),1e-4),ty=Hh/max(abs(rd.y),1e-4),t=min(tx,ty);vec3 p=rd*t;float s,ndr;int i;
  if(tx<ty){s=(p.y/Hh*.5+.5)*3.;ndr=abs(rd.x);int k=int(clamp(s,0.,2.99));i=rd.x<0.?(k==0?6:k==1?4:2):(k==0?7:k==1?8:3);}
  else{s=(p.x/W*.5+.5)*2.;ndr=abs(rd.y);int k=int(clamp(s,0.,1.99));i=rd.y<0.?(k==0?5:9):(k==0?0:1);}
  float y=fract(s),z=p.z-.42,u=1.-z/L;float fu=pxs*t/max(ndr,.02)/L*1.05;
  vec3 col=vec3(0);if(u>0.&&u<1.){float ys=(tx<ty?Hh*2./3.:W),ed=min(y,1.-y)*ys,fy=pxs*t/max(ndr,.05)*.9;col=paint(i,u,y,fu,.62);col*=smoothstep(.012,.012+fy,ed);
    float dp=(uph-u);col+=vec3(.8,.9,1.)*.05*exp(-abs(dp)*9.)*(.4+en);col*=exp(-z*.13)*(.55+.45*smoothstep(0.,1.2,p.z));}
  else if(u<=0.){col=vec3(.9,.95,1.)*exp(-dot(c,c)*90.)*(.10+.5*kick);}
  return col;}
/* SLABS: ten monoliths of black glass. A struck one leaves the floor, a lifted one sinks into it */
vec3 slabs(vec2 c){
  float yw=cam<.5?.12*sin(T*.06):cam<1.5?.62+.08*sin(T*.05):cam<2.5?-.55:.35,pt=cam>1.5&&cam<2.5?.46:cam>2.5?-.10:.07,ds=cam>1.5&&cam<2.5?2.55:cam>2.5?1.62:2.05;ds*=mix(1.,1.12,port);
  vec3 ro=vec3(0,cam>2.5?.16:.42,-ds),rd=normalize(vec3(c.x,-c.y+(cam>1.5&&cam<2.5?-.13:mix(.10,.06,port)),1.15));rd.yz=rot(pt)*rd.yz;ro.yz=rot(pt)*(ro.yz-vec2(.42,0.))+vec2(.42,0.);ro.xz=rot(yw)*ro.xz+vec2(0.,.35);rd.xz=rot(yw)*rd.xz;
  if(ro.y<.05)ro.y=.05;
  float bt=1e3,bu=0.,by=0.,be=0.,bn=1.,br=0.;int bi=-1;float fl=rd.y<0.?-ro.y/rd.y:1e3;
  for(int i=0;i<10;i++){float a=SL[i].z+.10*sin(T*.05+float(i));vec3 n=vec3(sin(a),0.,cos(a)),x=vec3(cos(a),0.,-sin(a)),o=vec3(SL[i].x,0.,SL[i].y);float d=dot(rd,n);if(abs(d)<.03)continue;float t=dot(o-ro,n)/d;if(t<.05||t>bt)continue;vec3 p=ro+rd*t;float lx=dot(p-o,x)/SL[i].w+.5;if(lx<0.||lx>1.)continue;
    float H=SH[i]*mix(1.,1.05,E[i]),lift=E[i]*.07-(1.-LF[i])*H*.93,ry=p.y<0.?-p.y:p.y,h=(ry-lift)/H;if(h<0.||h>1.||ry<0.)continue;bt=t;bi=i;bu=h;by=lx;br=p.y<0.?1.:0.;bn=abs(d);be=min(min(lx,1.-lx)*SL[i].w,min(h,1.-h)*H);}
  vec3 col=vec3(0);
  if(bi>=0){float px=pxs*bt/1.15,fu=px/SH[bi];col=paint(bi,bu,by,fu,.34);col*=smoothstep(0.,px*1.6,be);float rim=smoothstep(px*3.+.004,px*1.,be);col+=vec3(.75,.85,1.)*rim*(.10+.5*E[bi]);
    float fr=pow(1.-bn,3.);col*=.9+.65*bn;col+=vec3(.5,.62,.8)*fr*.05;col*=exp(-max(0.,bt-1.6)*.16);if(br>.5){float ry=bu*SH[bi];col*=.34*exp(-ry*2.6);}}
  if(fl<8.&&(bi<0||br>.5)){vec3 p=ro+rd*fl;vec3 g=vec3(0);for(int i=0;i<10;i++){vec2 d=p.xz-SL[i].xy;g+=(AC*E[i]*.42+vec3(.6,.75,1.)*.020*LF[i])*exp(-dot(d,d)*9.);}col+=g*exp(-fl*.12);}
  return col;}
/* ARRAY: every line is a blade standing on a black floor. Where the sheets agree the blade rises */
vec3 arr(vec2 c){
  float yw=cam<.5?.30*sin(T*.07)+.10:cam<1.5?-.78+.1*sin(T*.05):cam<2.5?.55+.08*sin(T*.06):.0,s=sin(yw),k=cos(yw),wd=mix(3.1,1.5,port);vec3 ro=vec3(0.,(cam>2.5?.98:cam>.5&&cam<1.5?.13:mix(.30,.42,port))+.04*sin(T*.05),cam>2.5?-1.55:-1.72),rd=normalize(vec3(c.x,-c.y+(cam>2.5?-.40:mix(.13,.10,port)),mix(1.02,1.12,port)));
  ro.xz=mat2(k,-s,s,k)*ro.xz;rd.xz=mat2(k,-s,s,k)*rd.xz;vec3 acc=vec3(0);float tr=1.;
  for(int n=0;n<10;n++){int i=9-n;float z=-.55+float(n)*.235;float t=(z-ro.z)/rd.z;vec3 p=ro+rd*t;float u=p.x/wd+.5,fu=length(vec2(dFdx(u),dFdy(u))),fy=fwidth(p.y);
    if(t<0.||u<0.||u>1.)continue;float beh=fract(uph-u),tl=exp(-beh*mix(3.2,.8,fS)),m=agree(i,u),nn=N[i]*(i>4?2.6:1.5),wa=fu*nn;
    float uq=(floor(u*nn)+.5)/nn;float mq=agree(i,uq);m=mix(m,mq,smoothstep(.5,.2,wa));
    float hit=E[i]*exp(-beh*26.);float jag=.72+.28*hash(floor(u*nn)+float(i)*31.),H=.010+LF[i]*pow(m,1.25)*jag*(.20+.52*tl+.42*hit)*(1.+.35*HV[i])*(.75+.5*en)*mix(1.,1.55,port);
    float y=p.y,ref=step(y,0.);y=abs(y);float A=mix(.42,slit(u*nn,wa),smoothstep(.5,.25,wa)*(1.-fF*.9));
    float body=smoothstep(H+fy,H-fy,y);float f=y/H;
    vec3 cw=mix(vec3(1.),(pal<.5?mix(vec3(.42,.72,1.75),vec3(1.7,.98,.48),smoothstep(.25,.85,m)):pal<1.5?mix(vec3(.25,.95,1.6),vec3(1.15,1.15,1.2),m):mix(vec3(1.5,.35,1.2),vec3(1.4,1.05,.9),m)),clamp(.15+E[i]*.8,0.,1.)*(i==3||i==7||i==2||i==8?1.:.35));
    float li=(.10+1.0*pow(f,2.))*(.30+1.25*tl)*(.35+.65*m)+exp(-abs(y-H)*mix(240.,150.,tl))*(.7+1.8*tl);
    vec3 cc=cw*li;cc=mix(cc,AC*(1.1+1.8*f),clamp(hit*1.7,0.,1.)*m);cc+=vec3(1.)*smoothstep(1.5*fu,0.,min(beh,1.-beh))*smoothstep(.62,.0,y)*.5;
    float fog=exp(-float(n)*.055),a=A*body;float rf=mix(1.,.42*exp(-y*3.2),ref);
    acc+=tr*cc*a*fog*rf;tr*=1.-a*mix(.94,.25,ref);
    acc+=tr*AC*hit*m*.12*exp(-abs(y-H)*12.)*rf;acc+=tr*vec3(.9,.95,1.)*m*tl*LF[i]*.030*exp(-y*4.);
    acc+=tr*vec3(.8,.9,1.)*HV[i]*.25*smoothstep(fy*1.5,0.,abs(p.y));}
  return acc;}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),q=(f-S.xy)/S.zw,c=(f-S.xy-S.zw*.5)/min(S.w,S.z*1.06);
  if(fC>.3){float px=26.*R.y/900.;vec2 cell=floor(f/px);if(hash(cell.x*.37+cell.y*7.1+floor(T*3.))<.4)f=(cell+.5)*px;q=(f-S.xy)/S.zw;c=(f-S.xy-S.zw*.5)/min(S.w,S.z*1.06);}
  float k0=kick*exp(-dot(c,c)*3.);c*=1.-.035*k0;q=(q-.5)*vec2(1.,1.-.012*kick)+.5;
  float n0,n1;vec2 a=proj(va,q,c,n0),b=proj(vb,q,c,n1);float m=smoothstep(0.,1.,mixv);vec2 w=mix(a,b,m);float nz=mix(n0,n1,m);
  int v=mixv<.5?va:vb;float yr=w.y,ux=fract(w.x);
  float fu=min(seam(w.x),length(vec2(dFdx(ux),dFdy(ux)))),fy=min(fwidth(yr),fwidth(fract(yr+.5)));
  bool out0=(v==0&&(q.x<0.||q.x>1.||q.y<0.||q.y>1.))||yr<0.||yr>1.||nz<0.||(v==3&&(w.x<0.||w.x>1.));
  float yc=clamp(yr,0.,.99999);int i=band(yc);
  float h=Y[i+1]-Y[i],y=(yc-Y[i])/h,edge=min(y,1.-y)*h/max(fy,1e-5),gap=smoothstep(.8,3.2,edge);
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
  float A=slit(pa,wa),fine=smoothstep(.42,.24,wa)*(1.-fF*.94);
  /* where the sheets are struck hard the coincidence disperses, like light through a real grating */
  float ds=.012+.17*E[i]*(i==3||i==7||i==2?1.:.35)+.05*cut;
  vec3 B=vec3(slit(pb-ds,wb),slit(pb,wb),slit(pb+ds,wb));
  vec3 dd=abs(fract(vec3(df-ds,df,df+ds)+.5)-.5),mean=max(vec3(0),1.-dd/.40);
  float on=v==3?smoothstep(.90,1.,LF[i]):smoothstep(-.004,.004,LF[i]*1.01-u);
  vec3 prod=mix(mean*.45,A*B,fine);
  float shade=1.-.55*slit(pb+.16,wb)*fine*on;            /* the upper sheet shadows the lower one */
  float beh=behr,ahead=1.-beh,trail=exp(-beh*mix(4.6,.9,fS)),wake=exp(-ahead*26.);
  /* the strip just behind the bar is already being bent for the next pass */
  float wr=1.-.9*smoothstep(.03,0.,abs(beh-.30));
  vec3 col=prod*on*wr*(.42+1.5*trail+.4*wake)*(1.+.8*E[i]*trail)*(1.+.4*HV[i]);
  /* lacquer: each line is a ridge, lit by the bar of light that passes */
  float ridge=.5+.5*cos(2.*PI*pa+(u-uph)*9.);ridge=mix(.5,ridge*ridge,fine);
  float near=exp(-min(beh,ahead)*9.);
  col+=vec3(.92,.96,1.)*(A*shade*(.040+.07*near)+ridge*(.012+.06*near))*(1.+HV[i]*2.);
  float st=exp(-beh*34.)*E[i]*on*mean.g;
  col=mix(col,AC*(prod.g*2.8+mean.g*.35),clamp(st*1.9,0.,1.));
  float ph=min(beh,ahead)/max(fu,1e-5);
  col+=vec3(.9)*smoothstep(1.4,.3,ph)*(.35+.65*run);
  col*=gap;if(out0)col=vec3(0);col*=split(.6);
  {float kb=0.;if(va==0||va==3)kb+=va==vb?1.:1.-m;if((vb==0||vb==3)&&va!=vb)kb+=m;col*=min(1.,kb);}
  /* AIR: a lifted strip leaves its partner and hangs in the room */
  float airm=vb==3?m:va==3?1.-m:0.;
  if(airm>.01){vec3 ro,rd;ray(c,ro,rd);vec3 add=vec3(0);float veil=1.;
    for(int j=0;j<10;j++){float l=1.-LF[j];l=l*l*(3.-2.*l);float z=-.78*l*(.75+.25*hash(float(j)+3.))-.004;vec2 s=sheetAt(ro,rd,z);float fs=length(vec2(dFdx(s.x),dFdy(s.x))),yj=(s.y-Y[j])/(Y[j+1]-Y[j]);
      float in1=smoothstep(0.,fs*1.5,s.x)*smoothstep(1.,1.-fs*1.5,s.x)*smoothstep(0.,.03,yj)*smoothstep(1.,.97,yj)*smoothstep(.02,.25,l);
      float n=N[j],g=mix(.4,slit(s.x*n+bendF(j,s.x),fs*n),smoothstep(.5,.26,fs*n));
      float e=smoothstep(.06,.0,min(yj,1.-yj))*.6;
      add+=in1*(vec3(.80,.86,.95)*g*.30+AC*e*.35);veil*=1.-in1*.55;}
    col=col*mix(1.,veil,airm)+add*airm;}
  for(int e=0;e<2;e++){int w=e==0?va:vb;float k=e==0?1.-m:m;if(va==vb)k=float(e);if(k<.002)continue;if(w==4)col+=arr(c)*k;else if(w==1)col+=hall(c)*k;else if(w==2)col+=slabs(c)*k;}
  if(fC>.3)col=min(col,vec3(.8));
  vec2 ff=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float od=max(max(S.x-ff.x,ff.x-S.x-S.z),max(S.y-ff.y,ff.y-S.y-S.w));col*=mix(1.,.13,smoothstep(-R.y*.03,R.y*.05,od)*step(1.,S.x));
  o=vec4(col,1);
}`;
const FB = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t;uniform vec2 d,R;uniform float th;
void main(){vec2 u=gl_FragCoord.xy/R;vec3 s=vec3(0);float n=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=g*max(texture(t,u+d*float(i)).rgb-th,0.);n+=g;}o=vec4(s/n,1);}`;
const FC = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D t,b,b2;uniform vec2 R;uniform float T,ca,fl;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T)*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/R,c=u-.5;vec2 k=c*ca;
vec3 s=vec3(texture(t,u-k).r,texture(t,u).g,texture(t,u+k).b);
vec3 hb=texture(b2,u).rgb;s+=texture(b,u).rgb*.85+hb*vec3(1.55,1.18,1.10);s*=1.+fl;s+=(h(gl_FragCoord.xy)-.5)*.016;
s=s/(1.+max(max(s.r,s.g),s.b)*.18);o=vec4(pow(max(s,0.),vec3(.92)),1);}`;

const VIEWS = ['PLANE', 'HALL', 'SLABS', 'AIR', 'ARRAY'];
class View {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2');
    this.cv = cv; this.va = 0; this.vb = 0; this.m = 1; this.q = 1; this.zoom = 0; this.k = 1; this.en = .4; this.cut = 0; this.T = 0; this.cam = 0; this.pal = 0; this.dens = 1; this.layout(1);
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
    this.ps = pr(FS); this.pb = pr(FB); this.pc = pr(FC);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tot = DEF.reduce((s, d) => s + d.h, 0); let y = 0; this.Y = [0]; DEF.forEach(d => { y += d.h / tot; this.Y.push(y); }); this.Y[DEF.length] = 1.0001;
  }
  tex(w, h) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  size(cssW, cssH, stage) {
    const gl = this.gl, dp = Math.min(devicePixelRatio || 1, 2) * this.q, w = Math.round(cssW * dp), h = Math.round(cssH * dp); this.cw = cssW; this.ch = cssH; this.st = stage; this.dp = dp;
    if (this.cv.width === w && this.cv.height === h && this.s) return; this.cv.width = w; this.cv.height = h;
    for (const k of ['s', 'a', 'b', 'c', 'd']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].f); }
    this.s = this.tex(w, h); const w4 = w >> 2, h4 = h >> 2; this.a = this.tex(w4, h4); this.b = this.tex(w4, h4); this.c = this.tex(w4 >> 2, h4 >> 2); this.d = this.tex(w4 >> 2, h4 >> 2);
  }
  /* where the ten monoliths stand: a new plan for every section */
  layout(seed) { const r = rng(seed * 991 + 7), P = this.port || 0; this.ls = seed; this.lp = P; const m = Math.floor(r() * 4), ord = [5, 6, 4, 7, 1, 8, 2, 9, 3, 0]; this.SL = []; this.SH = [];
    ord.forEach((i, n) => { const f = (n - 4.5) / 4.5; let x, z, a; if (m === 0) { x = f * 1.75; z = .5 * Math.abs(f) - .2 + .5 * r(); a = -f * .5 + .3 * (r() - .5); } else if (m === 1) { const t = n / 10 * 6.283; x = Math.sin(t) * 1.35; z = .35 - Math.cos(t) * 1.0; a = t + 3.14159; } else if (m === 2) { x = (n % 5 - 2) * .72 + (n > 4 ? .36 : 0); z = n > 4 ? .95 : -.25; a = .25 * (r() - .5); } else { x = f * 1.3; z = f * 1.1 + .35; a = -.62 + .1 * r(); }
      if (P) { x *= .56; z *= 1.25; } this.SL[i] = [x, z, a, (i === 5 || i === 9 ? .46 : .24 + .16 * r()) * (P ? .8 : 1)]; this.SH[i] = (i === 5 ? 1.35 : .7 + .75 * r()) * (P ? 1.2 : 1); }); }
  look(seed) { const r = rng(seed); this.cam = Math.floor(r() * 4); this.pal = Math.floor(r() * 3); this.dens = [.55, 1, 1, 1.7][Math.floor(r() * 4)]; this.layout(seed); }
  cutTo(v, seed) { this.va = this.vb = v; this.m = 1; const r = rng(seed); this.cam = Math.floor(r() * 4); }
  go(v) { if (v === this.vb) return; this.va = this.m > .5 ? this.vb : this.va; this.vb = v; this.m = 0; }
  /* same projections as the shader, for the hand */
  hit(x, y) {
    const s = this.st, qx = (x - s.x) / s.w, qy = (y - s.y) / s.h, k = Math.min(s.h, s.w * 1.06), cx = (x - s.x - s.w / 2) / k, cy = (y - s.y - s.h / 2) / k, r = Math.hypot(cx, cy), an = Math.atan2(cx, -cy) / (2 * Math.PI), T = this.T, pt = this.port, mx = (a, b) => a + (b - a) * pt; let u, v;
    const band = y => { let i = 0; for (let j = 0; j < DEF.length; j++) if (y >= this.Y[j]) i = j; return i; }, rot = (a, p, q) => { const S = Math.sin(a), C = Math.cos(a); return [C * p + S * q, -S * p + C * q]; };
    if (this.vb === 0) { u = qx; v = qy; }
    else if (this.vb === 1) { const cm = this.cam, ro = cm < .5 ? .06 * Math.sin(T * .11) : cm < 1.5 ? 1.5708 + .05 * Math.sin(T * .1) : cm < 2.5 ? .62 + .05 * Math.sin(T * .09) : -.30; let [X, Y] = rot(ro, cx, cy); X += cm > 2.5 ? -.16 : .05 * Math.sin(T * .07); Y += cm > 2.5 ? .10 : .03 * Math.sin(T * .09); let Wd = mx(1, .62), Hh = mx(.58, .98); if (cm > .5 && cm < 1.5) [Wd, Hh] = [Hh, Wd];
      const dx = X, dy = -Y, tx = Wd / Math.max(1e-4, Math.abs(dx)), ty = Hh / Math.max(1e-4, Math.abs(dy)), t = Math.min(tx, ty); let i, k; if (tx < ty) { k = Math.floor(Math.min(2.99, (dy * t / Hh * .5 + .5) * 3)); i = dx < 0 ? [6, 4, 2][k] : [7, 8, 3][k]; } else { k = Math.floor(Math.min(1.99, (dx * t / Wd * .5 + .5) * 2)); i = dy < 0 ? [5, 9][k] : [0, 1][k]; } u = 1 - (mx(.86, .80) * t - .42) / 6.4; return u > 0 && u < 1 ? { u, i, v: .5 } : null; }
    else if (this.vb === 2) { const cm = this.cam, yw = cm < .5 ? .12 * Math.sin(T * .06) : cm < 1.5 ? .62 + .08 * Math.sin(T * .05) : cm < 2.5 ? -.55 : .35, p = cm > 1.5 && cm < 2.5 ? .46 : cm > 2.5 ? -.10 : .07, ds = (cm > 1.5 && cm < 2.5 ? 2.55 : cm > 2.5 ? 1.62 : 2.05) * mx(1, 1.12); let o = [0, cm > 2.5 ? .16 : .42, -ds], d = [cx, -cy + (cm > 1.5 && cm < 2.5 ? -.13 : mx(.10, .06)), 1.15]; [d[1], d[2]] = rot(p, d[1], d[2]); { const [a, b] = rot(p, o[1] - .42, o[2]); o[1] = Math.max(.05, a + .42); o[2] = b; } [o[0], o[2]] = rot(yw, o[0], o[2]); o[2] += .35; [d[0], d[2]] = rot(yw, d[0], d[2]);
      let bt = 1e3, R = null; for (let i = 0; i < 10; i++) { const [X, Z, a0, wd] = this.SL[i], a = a0 + .1 * Math.sin(T * .05 + i), q = d[0] * Math.sin(a) + d[2] * Math.cos(a); if (Math.abs(q) < .03) continue; const t = ((X - o[0]) * Math.sin(a) + (Z - o[2]) * Math.cos(a)) / q; if (t < .05 || t > bt) continue; const px = o[0] + d[0] * t, py = o[1] + d[1] * t, pz = o[2] + d[2] * t, lx = ((px - X) * Math.cos(a) - (pz - Z) * Math.sin(a)) / wd + .5, h = Math.abs(py) / this.SH[i]; if (lx < -.15 || lx > 1.15 || h > 1) continue; bt = t; R = { u: h, i, v: lx, vert: 1 }; } return R; }
    else { let o = [mx(.10, 0), 0, -2.15], d = [cx, -cy, mx(1.62, 1.5)]; const cm = this.cam, yw = (cm < .5 ? 1 : cm < 1.5 ? -1 : cm < 2.5 ? .25 : -.45) * mx(.62, .34) + .16 * Math.sin(T * .11), p = (cm > 1.5 ? -.34 : .24) + .07 * Math.sin(T * .083 + 1); for (const w of [o, d]) { [w[1], w[2]] = rot(p, w[1], w[2]); [w[0], w[2]] = rot(yw, w[0], w[2]); } const t = -o[2] / d[2]; u = (o[0] + d[0] * t) / mx(2.5, 1.25) + .5; v = .5 - (o[1] + d[1] * t) / mx(1.36, 1.9); }
    if (this.vb === 4) { const cm = this.cam, yw = cm < .5 ? .30 * Math.sin(T * .07) + .10 : cm < 1.5 ? -.78 + .1 * Math.sin(T * .05) : cm < 2.5 ? .55 + .08 * Math.sin(T * .06) : 0, S = Math.sin(yw), C = Math.cos(yw), wd = mx(3.1, 1.5); let o = [0, (cm > 2.5 ? .98 : cm > .5 && cm < 1.5 ? .13 : mx(.30, .42)) + .04 * Math.sin(T * .05), cm > 2.5 ? -1.55 : -1.72], d = [cx, -cy + (cm > 2.5 ? -.40 : mx(.13, .10)), mx(1.02, 1.12)]; for (const w of [o, d]) { const a = w[0], b = w[2]; w[0] = C * a + S * b; w[2] = -S * a + C * b; } let best = null, bd = .2; for (let n = 0; n < 10; n++) { const t = (-.55 + n * .235 - o[2]) / d[2], py = o[1] + d[1] * t, uu = (o[0] + d[0] * t) / wd + .5; const q = py < 0 ? -py * 1.6 : Math.max(0, py - .11); if (uu >= 0 && uu <= 1 && q < bd) { bd = q; best = { u: uu, i: 9 - n, v: .5 }; } } return best; }
    if (v < 0 || v > 1 || u < 0 || u > 1) return null; const i = band(v); return { u, i, v: (v - this.Y[i]) / (this.Y[i + 1] - this.Y[i]) };
  }
  draw(o) {
    const gl = this.gl, S = this.ps, st = this.st, dp = this.dp; this.m = Math.min(1, this.m + o.dt / 1.1); this.zoom += o.dt * (.02 + .05 * o.energy) * (this.vb === 2 || this.va === 2 ? 1 : 0); this.zoom %= 1;
    this.T = o.T % 1000; this.port = st.h > st.w ? 1 : 0; this.en += (o.energy - this.en) * Math.min(1, o.dt * 1.2); this.cut *= Math.exp(-o.dt * 2.6);
    const F = (p, n, v) => gl.uniform1f(p.u(n), v), pass = (p, tg) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, tg ? tg.f : null); gl.viewport(0, 0, tg ? tg.w : this.cv.width, tg ? tg.h : this.cv.height); };
    pass(S, this.s); gl.uniform2f(S.u('R'), this.s.w, this.s.h); gl.uniform4f(S.u('S'), st.x * dp, st.y * dp, st.w * dp, st.h * dp);
    F(S, 'uph', o.u); F(S, 'T', this.T); F(S, 'en', this.en); F(S, 'cut', this.cut); F(S, 'port', this.port); F(S, 'cam', this.cam); F(S, 'pal', this.pal); F(S, 'pxs', 1 / Math.min(st.h, st.w * 1.06) / dp); if (this.lp !== this.port) this.layout(this.ls); gl.uniform4fv(S.u('SL'), this.SL.flat()); gl.uniform1fv(S.u('SH'), this.SH); F(S, 'mixv', this.m); F(S, 'zoom', this.zoom); F(S, 'kick', o.kick); F(S, 'snare', o.snare); F(S, 'fF', o.fx.filter); F(S, 'fC', o.fx.crush); F(S, 'fS', o.fx.space); F(S, 'run', o.run ? 1 : 0); gl.uniform1i(S.u('va'), this.va); gl.uniform1i(S.u('vb'), this.vb); gl.uniform3f(S.u('AC'), ...o.accent);
    gl.uniform1fv(S.u('Y'), this.Y); const V = o.V, k = this.k = Math.min(1, Math.max(.3, this.st.w * dp / 2000)) * this.dens;
    gl.uniform1fv(S.u('N'), V.map(v => Math.round(v.N * k)));
    if (!this.ft) { this.ft = gl.createTexture(); this.fb = new Float32Array(5120); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, 512, 10); }
    /* behind the bar the sheet already carries the next pass */
    V.forEach((v, i) => { const F = v.F, G = v.G || F; for (let j = 0; j < 512; j++) { let b = o.u - j / 512; b -= Math.floor(b); this.fb[i * 512 + j] = b > .30 && j / 512 < o.u ? G[j] : j / 512 > o.u && b < .30 && v.H ? v.H[j] : F[j]; } });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 10, gl.RED, gl.FLOAT, this.fb); gl.uniform1i(S.u('FT'), 3); gl.activeTexture(gl.TEXTURE0); this.gl_ = (this.gl_ || 0) * Math.exp(-o.dt * 7); F(S, 'gl', this.gl_); gl.uniform1fv(S.u('TL'), V.map(v => v.tilt)); gl.uniform1fv(S.u('LF'), V.map(v => v.lift)); gl.uniform1fv(S.u('E'), V.map(v => v.env)); gl.uniform1fv(S.u('HV'), V.map(v => v.hover || 0));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const blur = (src, dst, dx, dy, th) => { pass(this.pb, dst); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(this.pb.u('d'), dx / src.w, dy / src.h); gl.uniform2f(this.pb.u('R'), dst.w, dst.h); F(this.pb, 'th', th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.activeTexture(gl.TEXTURE0); blur(this.s, this.a, 2.5, 0, .32); blur(this.a, this.b, 0, 1.2, 0); blur(this.b, this.c, 2.2, 0, 0); blur(this.c, this.d, 0, 1.8, 0);
    const C = this.pc; pass(C, null); [this.s, this.b, this.d].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); }); gl.uniform1i(C.u('t'), 0); gl.uniform1i(C.u('b'), 1); gl.uniform1i(C.u('b2'), 2);
    gl.uniform2f(C.u('R'), this.cv.width, this.cv.height); F(C, 'T', o.T % 10); F(C, 'ca', .0006 + .005 * o.metal); F(C, 'fl', .10 * o.kick); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
}
