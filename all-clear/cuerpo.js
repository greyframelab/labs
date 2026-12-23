// VØID_LOOM · ALL CLEAR — el CUERPO: 27 bocinas de sirena en una esfera, una por región de Ucrania, ordenadas de oeste a este.
// La que está en alerta arde: luz roja que sale de su garganta, el rotor que la trocea y el haz que cruza la sala. WebGL2, un solo canvas.
// Los datos van empaquetados: ningún shader pasa de 224 bloques de uniforms, el mínimo que garantiza WebGL2 (muchos móviles no dan más).
// Pases: profundidad → materia (laca negra, reflejos con oclusión entre bocinas) → haces a menor resolución → resplandor → color → bordes.
const dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
// 26 direcciones repartidas por repulsión, de oeste a este
export let P=[];for(let i=0;i<27;i++){const y=1-2*(i+.5)/27,r=Math.sqrt(1-y*y),a=i*2.399963+.55;P.push([r*Math.cos(a),y,r*Math.sin(a)])}
for(let k=0;k<400;k++)for(let i=0;i<27;i++){let f=[0,0,0];for(let j=0;j<27;j++)if(i!=j){const w=sub(P[i],P[j]),r2=dt(w,w);f=f.map((v,q)=>v+w[q]/(r2*r2))}P[i]=nz(P[i].map((v,q)=>v+f[q]*.01))}
P=P.map(p=>{const a=.35,b=.30;p=[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];return[p[0]*Math.cos(b)-p[1]*Math.sin(b),p[0]*Math.sin(b)+p[1]*Math.cos(b),p[2]]}).sort((a,b)=>a[0]-b[0]);
// malla de la bocina
const ZD=-2.55;
const rh=z=>{const u=(z-ZD)/-ZD;return .150+.50*Math.pow(u,3.4)+.085*u};
function bocina(sg){const pr=[];const add=(r,z,m)=>pr.push([r,z,m]);for(let i=0;i<=26;i++){const z=ZD*Math.pow(1-i/26,1.35);pr.push([rh(z),z,0,-(rh(z+.004)-rh(z-.004))/.008])}for(let i=1;i<=8;i++){const a=Math.PI-Math.PI*i/8;add(.778+.043*Math.cos(a),.046*Math.sin(a),1)}add(.823,-.022,1);add(.862,-.030,1);add(.872,-.042,1);add(.872,-.082,1);add(.862,-.094,1);add(.775,-.098,1);
 const ZS=[-.099,-.2,-.33,-.48];for(let k=0;k<4;k++){const c=-.75-.52*k;ZS.push(c+.12,c+.0505,c+.036,c,c-.036,c-.0505,c-.14,c-.26)}ZS.push(ZD+.1205,ZD+.119,ZD+.06,ZD);const rx=z=>{let r=rh(z)+.034;for(let k=0;k<4;k++){const c=-.75-.52*k,d=Math.abs(z-c);if(d<.05)r+=.028*(d<.036?1:(.05-d)/.014)}if(z<ZD+.12)r+=.05;return r};for(const z of ZS.sort((a,b)=>b-a))pr.push([rx(z),z,2,(rx(z+.007)-rx(z-.007))/.014]);
 const V=[],I=[];const n=pr.length;for(let j=0;j<n;j++){const a=pr[Math.max(0,j-1)],b=pr[Math.min(n-1,j+1)],dr=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dr,dz)||1;let nr=-dz/l,nq=dr/l;if(pr[j][3]!==undefined){const m=pr[j][3],e=pr[j][2]===2,q=Math.hypot(1,m);nr=(e?1:-1)/q;nq=(e?-m:-m)/q}for(let i=0;i<=sg;i++){const t=i/sg*2*Math.PI;V.push(pr[j][0]*Math.cos(t),pr[j][0]*Math.sin(t),pr[j][1],nr*Math.cos(t),nr*Math.sin(t),nq,pr[j][2])}}
 for(let j=0;j<n-1;j++)for(let i=0;i<sg;i++){const o=j*(sg+1)+i;I.push(o,o+1,o+sg+1,o+1,o+sg+2,o+sg+1)}
 // disco del rotor y cono
 let o=V.length/7;for(let i=0;i<=sg;i++){const t=i/sg*2*Math.PI;for(const r of[0,.16])V.push(r*Math.cos(t),r*Math.sin(t),ZD+.002,0,0,1,3)}for(let i=0;i<sg;i++){const q=o+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}
 o=V.length/7;for(let i=0;i<=sg;i++){const t=i/sg*2*Math.PI,c=Math.cos(t),s=Math.sin(t);V.push(.075*c,.075*s,ZD,c*.98,s*.98,.18,4,0,0,ZD+.4,c*.98,s*.98,.18,4)}for(let i=0;i<sg;i++){const q=o+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}
 return{V,I}}
function esfera(){const V=[],I=[],n=40;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=j/n*Math.PI,b=i/n*2*Math.PI,p=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];V.push(...p.map(v=>v*.7),...p,5)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=j*(n+1)+i;I.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1)}return{V,I}}

export function crearCuerpo({ canvas, w, h, ss = 1, fk = 4, guarda = false, ms = 4, sg = 60, pre = true, nv = 10 }) {
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:guarda,powerPreference:'high-performance'});if(!gl)throw new Error('WebGL2');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('sin color flotante');gl.getExtension('OES_texture_float_linear');
const NM=Math.min(ms,Math.max(0,...(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[0])));let AM=null,rc=null,W=0,H=0,RW,RH,A,NV,B,G,bl=[];
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);const u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u}};
function malla(g){const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.V),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,1,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.I),gl.STATIC_DRAW);return{v,n:g.I.length}}
const tex=(w,h,f=gl.RGBA16F)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,fb,w,h}};
const COM=`uniform vec3 uZ[27],uX[27];uniform vec4 uS[27];uniform int uNA;uniform vec3 uE;uniform float uT;const float ZD=-2.55;const vec3 RJ=vec3(26.,.42,.30);
float rh(float z){float u=clamp((z-ZD)/-ZD,0.,1.);return .150+.50*pow(u,3.4)+.085*u;}
vec3 loc(vec3 p,int i){vec3 q=p-uZ[i]*3.12;return vec3(dot(q,uX[i]),dot(q,cross(uZ[i],uX[i])),dot(q,uZ[i]));}vec3 lod(vec3 q,int i){return vec3(dot(q,uX[i]),dot(q,cross(uZ[i],uX[i])),dot(q,uZ[i]));}`;
const VS_B=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aM;uniform mat4 uVP;uniform int uId;uniform vec3 uZ[27],uX[27];invariant gl_Position;out vec3 p,n,l;out float m;flat out int id;
void main(){l=aP;m=aM;int k=gl_InstanceID;id=k;if(uId==0){vec3 z=uZ[k],x=uX[k],y=cross(z,x);p=z*3.12+x*aP.x+y*aP.y+z*aP.z;n=x*aN.x+y*aN.y+z*aN.z;}else{p=aP;n=aN;}gl_Position=uVP*vec4(p,1);}`;const pZ=prog(VS_B,`out vec4 o;void main(){o=vec4(0);}`),pB=prog(VS_B,COM+`in vec3 p,n,l;in float m;flat in int id;out vec4 o;
float cj(float a,float c,float w,float s){float d=max(abs(a-c)-w,0.);return exp(-d*d/(s*s));}
vec3 env(vec3 d,float r){float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,d.z),g=r*.55;float e=3.6*cj(el,1.02,.10,.05+g)*cj(az,-.6,1.3,.3)+3.2*cj(az,-1.95,.10,.06+g)*cj(el,.15,.7,.25)+1.5*cj(az,2.15,.06,.05+g)*cj(el,.15,.7,.25)+.45*cj(az,-.95,.03,.03+g)*cj(el,.1,.7,.2)+.010+.02*max(d.y,0.);return e*vec3(.88,.97,1.10);}
// visibilidad: ¿otra bocina tapa el rayo?
uniform ivec4 uVe[68];int ve(int i){return uVe[i/4][i%4];}float vis(vec3 ro,vec3 rd,int yo){float v=1.;int b0=max(yo,0)*10;for(int j=0;j<${nv};j++){int i=ve(b0+j);vec3 a=loc(ro,i),d=lod(rd,i);float A=dot(d.xy,d.xy)+1e-5,t=-dot(a.xy,d.xy)/A;for(int k=0;k<2;k++){float zc=a.z+d.z*t;if(zc>0.)t=min(t,-a.z/(d.z+sign(d.z)*1e-4));t=max(t,0.);}vec3 q=a+d*t;if(t<=0.||q.z>.05||q.z<-3.)continue;float R=rh(q.z)+.04;v*=smoothstep(R*.86,R*1.12+.02*t,length(q.xy));if(v<.02)return 0.;}float b=dot(ro,rd),c=dot(ro,ro)-.5;if(b<0.&&b*b>c)v*=.05;return v;}
float D(float nh,float a){float a2=a*a,q=nh*nh*(a2-1.)+1.;return a2/(3.1416*q*q);}
void main(){vec3 N=normalize(n),v=normalize(uE-p);if(dot(N,v)<0.)N=-N;float al=.011,F0=.080,ro=.17;bool dentro=m<.5,labio=m>.5&&m<1.5;float ao=1.;
 // detalle mecanizado: surcos de torno en la garganta, tornillos en la brida y en los collares. Se apaga solo cuando no cabe en el píxel
 if(m<2.5){vec3 nl=vec3(dot(N,uX[id]),dot(N,cross(uZ[id],uX[id])),dot(N,uZ[id]));float rr=length(l.xy),an=atan(l.y,l.x),px=length(fwidth(l));vec2 er=l.xy/max(rr,1e-4),et=vec2(-er.y,er.x);
  if(dentro){float f=smoothstep(.030,.008,px)*smoothstep(-2.3,-1.5,l.z)*smoothstep(-.02,-.10,l.z);nl.z+=.13*f*sin(l.z*88.);float es=smoothstep(.02,.004,px);for(int k=0;k<3;k++){float d=(l.z+.30+.42*float(k))/.022;nl.z+=.75*es*d*exp(-d*d);}}
  else{float zc=labio?-.062:-.75-.52*clamp(floor((-l.z-.75)/.52+.5),0.,3.),n_=labio?16.:9.,R=labio?.872:rr,w=(fract(an*n_/6.28318)-.5)*6.28318/n_*R,h=l.z-zc;float q=length(vec2(w,h)),B=labio?.017:.021;if(labio?l.z<-.036:abs(h)<.04){float f=smoothstep(.014,.004,px),b=exp(-pow(q/B,4.));ao*=1.-.55*f*(smoothstep(B*1.9,B*1.2,q)-b*.9);nl.xy+=et*(w/B)*1.1*b*f;nl.z+=(h/B)*1.1*b*f;}}
  N=normalize(uX[id]*nl.x+cross(uZ[id],uX[id])*nl.y+uZ[id]*nl.z);if(dot(N,v)<0.)N=normalize(N-2.*dot(N,v)*v);}
 if(labio){F0=.155;ro=.21;}
 // brillo estable: donde la forma gira muy deprisa dentro de un píxel, el reflejo se abre en vez de romperse a trozos
 vec3 dX=dFdx(N),dY=dFdy(N);ro=sqrt(sqrt(min(pow(ro,4.)+min(.55*(dot(dX,dX)+dot(dY,dY)),.10),1.)));
 if(m>1.5&&m<2.5){float k=pow(max(cos(atan(l.y,l.x)*14.),0.),6.);ro+=.05*k;ao*=smoothstep(-2.75,-.55,l.z)*.92+.08;}
 if(dentro)ao*=mix(.12,1.,smoothstep(-1.7,-.05,l.z));
 vec3 c=vec3(0);
 if(m>2.5&&m<3.5){float r=length(l.xy),a=atan(l.y,l.x)*9./6.28318+uS[id].y;a=fract(a);float s=smoothstep(.22,.26,a)*smoothstep(.78,.74,a)*step(.07,r)*step(r,.148);c=(RJ*1.1+vec3(0,5,3.2))*s*uS[id].x*1.4;o=vec4(c,length(uE-p));return;}
 if(m>4.5){ro=.26;ao=.25;}
 float a=ro*ro,nv=max(dot(N,v),.001);vec3 r=reflect(-v,N);float F=F0+(1.-F0)*pow(1.-nv,5.)*(1.-ro*.6);
 float s=1.;if(dentro){vec3 d=lod(r,id);if(d.z<=.0)s=.10;else{vec2 q=l.xy-d.xy*(l.z/d.z);s=mix(.12,1.,smoothstep(.80,.66,length(q)));}}
 vec3 ev=env(r,ro)*F*s*mix(ao,1.,.35)*1.1;ev*=smoothstep(.0012,.007,ev.g);if(ev.g>.0012)ev*=vis(p+N*.03,r,m>4.5?-1:id);c+=ev;c+=vec3(.9,.97,1.08)*al*.2*max(N.y*.6+.3,0.)*ao;
 for(int q_=0;q_<11;q_++){int k=q_<10?ve(id*10+q_):id;if(uS[k].x<.004)continue;
  if(k==id&&dentro){vec3 w=uZ[k]*(3.12+ZD)-p;float r2=dot(w,w);w/=sqrt(r2);float nl=max(dot(N,w),0.),cl=max(-dot(w,uZ[k]),0.);vec3 h=normalize(w+v);float vh=max(dot(h,v),.001),nh=max(dot(N,h),0.),kk=a/2.;float G=.25/((nl*(1.-kk)+kk)*(nv*(1.-kk)+kk)),Fr=F0+(1.-F0)*pow(1.-vh,5.);c+=RJ*uS[k].x*(al*3./3.1416+min(D(nh,max(a,.045)),40.)*G*Fr)*nl*cl*.246/(r2+.02);}
  else if(k!=id&&m<4.5){vec3 w=uZ[k]*2.87-p;float r2=dot(w,w),L=sqrt(r2);if(L>7.)continue;w/=L;float cl=-dot(w,uZ[k]),nl=dot(N,w);if(cl<.02||nl<=0.)continue;vec3 h=normalize(w+v);c+=RJ*uS[k].x*(al/3.1416+min(D(max(dot(N,h),0.),max(a*1.35,.06)),12.)*.25*(F0+.9*pow(1.-max(dot(h,v),0.),5.)))*nl*cl*.055/(r2+.05)*ao;}}
 o=vec4(min(c,vec3(7.)),length(uE-p));}`);
const FS=`out vec2 q;void main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;q=a;gl_Position=vec4(a*2.-1.,0,1);}`;
const pN=prog(FS,COM+`in vec2 q;out vec4 o;uniform sampler2D uC;uniform vec3 uVx,uVy,uVz;uniform vec2 uF;
uniform highp sampler3D uNo;float vn(vec3 x){return texture(uNo,x/32.).r;}
void main(){vec2 s=(q*2.-1.)*uF;vec3 d=normalize(uVx*s.x+uVy*s.y-uVz);float T=min(texture(uC,q).a,40.);vec3 c=vec3(0);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 for(int q_=0;q_<uNA;q_++){int k=int(uS[q_].z);vec3 a=loc(uE,k),b=lod(d,k);const float tg=.150;float za=-.75/tg,oz=a.z-za,A=dot(b.xy,b.xy)-tg*tg*b.z*b.z,B=dot(a.xy,b.xy)-tg*tg*oz*b.z,C=dot(a.xy,a.xy)-tg*tg*oz*oz,Di=B*B-A*C,t0=0.,t1=T;if(Di<0.&&A>0.)continue;if(Di>=0.&&A>0.){Di=sqrt(Di);t0=max(0.,(-B-Di)/A);t1=min(t1,(-B+Di)/A);}if(t0>=t1)continue;const int N=8;float dl=(t1-t0)/float(N);
  for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dl;vec3 l=a+b*t;if(l.z<0.)continue;float w=(l.z-za)*tg,r=length(l.xy)/w;if(r>1.)continue;float an=atan(l.y,l.x)*1.+uS[k].y*.698+l.z*.05,ra=.5+.5*sin(an*9.);ra=.10+2.5*pow(ra,10.)+.55*pow(.5+.5*sin(an*27.+1.),7.);vec3 g=uE+d*t;vec3 dr=uZ[k]*uT*.55;float hu=.16+1.9*pow(vn(g*.75-dr*.7),1.6)*(.35+1.3*vn(g*2.6-dr*2.3));
   float den=ra*hu*pow(1.-r*r,.75)*exp(-l.z*.12)*.55/(w*w),nu=hu*exp(-r*r*16.)*exp(-l.z*.16)*1.5/(w*w);c+=uS[k].x*(RJ*(den+nu*.8)*dl*.0098+vec3(1.,.30,.20)*nu*dl*.150);}}
 o=vec4(c,1);}`);
const pC=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uC,uV;uniform vec2 uR,uS;uniform float uK;void main(){vec4 c=texture(uC,q);vec3 b=vec3(0);b=c.rgb;vec3 v=vec3(0);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 u=q+vec2(x,y)/uS*1.05;float d=texture(uC,u).a,k=exp(-abs(min(d,30.)-min(c.a,30.))*.9)*exp(-float(x*x+y*y)*.3);v+=texture(uV,u).rgb*k;w+=k;}vec2 s=(q*2.-1.)*vec2(1.,uR.y/uR.x);float g=c.a>39.?.0022*exp(-pow((s.x+.30)/.34,2.))*exp(-pow(s.y/.34,2.)):0.;o=vec4(b+v/w*uK+g*vec3(.8,.95,1.15),1);}`);
const pBl=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uC;uniform vec2 uD;void main(){vec3 s=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/12.5);s+=min(texture(uC,q+uD*float(i)*2.).rgb,vec3(6.))*k;w+=k;}o=vec4(s/w,1);}`);
const pF=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uC,uA,uB,uD,uTx;uniform float uTi,uFl;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 x=texture(uC,q).rgb*1.3;x=x*.95+(texture(uA,q).rgb*.07+texture(uB,q).rgb*.07+texture(uD,q).rgb*.06)*1.3;float rj=clamp((x.r-1.6*x.b)/(x.r+.02),0.,1.);x.gb*=1.-.62*rj;x=max(x-vec3(.0040,.0050,.0058),0.);x=1.-exp(-x*1.95);x=pow(x,vec3(1./1.85));x+=(h(gl_FragCoord.xy+fract(uTi)*71.)-.5)*.012;o=vec4(x,1);}`);

const pX=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uC;uniform vec2 uR;float L(vec3 c){return dot(c,vec3(.45,.4,.15));}void main(){vec2 e=1./uR;vec3 m=texture(uC,q).rgb;float a=L(texture(uC,q+e*vec2(-1,-1)).rgb),b=L(texture(uC,q+e*vec2(1,-1)).rgb),c=L(texture(uC,q+e*vec2(-1,1)).rgb),d=L(texture(uC,q+e).rgb),M=L(m),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<.05){o=vec4(m,1);return;}vec2 v=vec2(-((a+b)-(c+d)),((a+c)-(b+d)));float r=max((a+b+c+d)*.03,.008),k=1./(min(abs(v.x),abs(v.y))+r);v=clamp(v*k,-8.,8.)*e;vec3 A=.5*(texture(uC,q+v*(-1./6.)).rgb+texture(uC,q+v*(1./6.)).rgb),B=A*.5+.25*(texture(uC,q-v*.5).rgb+texture(uC,q+v*.5).rgb);float l=L(B);o=vec4(l<lo||l>hi?A:B,1);}`);
// a cada bocina solo le importan sus diez vecinas: le dan luz y le tapan los reflejos
const VE=new Int32Array(272);VE.set(P.flatMap((p,i)=>P.map((q,j)=>[dt(p,q),j]).filter(x=>x[1]!==i).sort((a,b)=>b[0]-a[0]).slice(0,10).map(x=>x[1])));
const MB=malla(bocina(sg)),ME=malla(esfera()),va=gl.createVertexArray();
// humo: ruido 3D ya cocinado (en vivo solo se lee)
const NO=(()=>{const n=32,a=new Float32Array(n*n*n);let s=7;for(let i=0;i<a.length;i++){s=(s*16807)%2147483647;a[i]=s/2147483647}const u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a[i]*255;const t=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,n,n,n,0,gl.RED,gl.UNSIGNED_BYTE,u);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.REPEAT);return t})();
let rb=null;const suelta=(x)=>{if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.fb)}};
function resize(w,h){w=Math.max(64,w|0);h=Math.max(36,h|0);if(w===W&&h===H)return;W=w;H=h;canvas.width=W;canvas.height=H;RW=Math.round(W*ss);RH=Math.round(H*ss);[A,NV,B,G].forEach(suelta);bl.flat().forEach(suelta);if(rb)gl.deleteRenderbuffer(rb);
 A=tex(RW,RH);if(rc)gl.deleteRenderbuffer(rc);if(AM)gl.deleteFramebuffer(AM);AM=gl.createFramebuffer();rb=gl.createRenderbuffer();rc=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,AM);
 gl.bindRenderbuffer(gl.RENDERBUFFER,rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,NM,gl.RGBA16F,RW,RH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rc);
 gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,NM,gl.DEPTH_COMPONENT24,RW,RH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
 NV=tex(W/fk|0,H/fk|0);B=tex(W,H);G=tex(W,H,gl.RGBA8);bl=[2,8,24].map((k)=>[tex(Math.max(2,W/k|0),Math.max(2,H/k|0)),tex(Math.max(2,W/k|0),Math.max(2,H/k|0))])}
const usa=(P,o)=>{gl.useProgram(P.p);let n=0;for(const k in o){const l=P.u[k];if(l==null)continue;const v=o[k];if(v.t3){gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_3D,v.t3);gl.uniform1i(l,9)}else if(v instanceof WebGLTexture){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,n++)}else if(v.i!=null)gl.uniform1i(l,v.i);else if(typeof v=='number')gl.uniform1f(l,v);else if(v.length==81)gl.uniform3fv(l,v);else if(v.length==272)gl.uniform4iv(l,v);else if(v.length==108)gl.uniform4fv(l,v);else if(v.length==27)(v instanceof Int32Array?gl.uniform1iv(l,v):gl.uniform1fv(l,v));else if(v.length==16)gl.uniformMatrix4fv(l,false,v);else if(v.length==3)gl.uniform3fv(l,v);else gl.uniform2fv(l,v)}};
const pasa=(P,o,u)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.fb:null);gl.viewport(0,0,o?o.w:W,o?o.h:H);gl.bindVertexArray(va);usa(P,u);gl.drawArrays(gl.TRIANGLES,0,3)};
function frame({on,gi,yaw=0,pit=0,dist=17,tx=.75,ti,rot,e,t,fov=39.5,ex=1}){
 if(!W)return;if(H>W){/* vertical: el cuerpo llena el ancho y sube para dejar sitio al nombre */if(!e){fov*=.66;t=[.1,-1.5,0]}else{fov*=.92;t=[t[0],t[1]-.7,t[2]]}}
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);const R=rot||(p=>{const a=[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c];return[a[0],a[1]*cp-a[2]*sp,a[1]*sp+a[2]*cp]});
 const Z=[],X=[],Y=[];P.forEach(p=>{const x=nz(cr(Math.abs(p[1])>.95?[1,0,0]:[0,1,0],p)),y=cr(p,x);Z.push(...R(p));X.push(...R(x));Y.push(...R(y))});
 e=e||[0,0,dist];t=t||[tx,0,0];const vz=nz(sub(e,t)),vx=nz(cr([0,1,0],vz)),vy=cr(vz,vx),th=Math.tan(fov*Math.PI/360),F=[th,th*H/W],n=.5,f=80;const V=[vx[0],vy[0],vz[0],0,vx[1],vy[1],vz[1],0,vx[2],vy[2],vz[2],0,-dt(vx,e),-dt(vy,e),-dt(vz,e),1],Pm=[1/F[0],0,0,0,0,1/F[1],0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0],VP=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let q=0;for(let k=0;k<4;k++)q+=Pm[k*4+j]*V[i*4+k];VP[i*4+j]=q}
 let nA=0;const act=new Int32Array(27);for(let k=0;k<27;k++)if(on[k]>.004)act[nA++]=k;
 const S=new Float32Array(108);for(let k=0;k<27;k++){S[k*4]=on[k];S[k*4+1]=gi[k];S[k*4+2]=act[k]}
 const U={uVe:VE,uS:S,uNA:{i:nA},uZ:Z,uX:X,uE:e,uT:ti,uVP:VP};
 gl.bindFramebuffer(gl.FRAMEBUFFER,AM);gl.viewport(0,0,RW,RH);gl.clearColor(0,0,0,40);gl.enable(gl.DEPTH_TEST);gl.clear(16640);if(pre){gl.depthFunc(gl.LESS);gl.colorMask(false,false,false,false);usa(pZ,{...U,uId:{i:0}});gl.bindVertexArray(MB.v);gl.drawElementsInstanced(gl.TRIANGLES,MB.n,gl.UNSIGNED_INT,0,27);gl.colorMask(true,true,true,true)}gl.depthFunc(gl.LEQUAL);usa(pB,{...U,uId:{i:0}});gl.bindVertexArray(MB.v);gl.drawElementsInstanced(gl.TRIANGLES,MB.n,gl.UNSIGNED_INT,0,27);usa(pB,{...U,uId:{i:1}});gl.bindVertexArray(ME.v);gl.drawElementsInstanced(gl.TRIANGLES,ME.n,gl.UNSIGNED_INT,0,1);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,AM);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,A.fb);gl.blitFramebuffer(0,0,RW,RH,0,0,RW,RH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 pasa(pN,NV,{...U,uNo:{t3:NO},uC:A.t,uVx:vx,uVy:vy,uVz:vz,uF:F});pasa(pC,B,{uC:A.t,uV:NV.t,uR:[W,H],uS:[NV.w,NV.h],uK:ex});let src=B.t;bl.forEach(([a,b])=>{pasa(pBl,a,{uC:src,uD:[1/a.w,0]});pasa(pBl,b,{uC:a.t,uD:[0,1/b.h]});src=b.t});
 pasa(pF,G,{uC:B.t,uA:bl[0][1].t,uB:bl[1][1].t,uD:bl[2][1].t,uTi:ti});pasa(pX,null,{uC:G.t,uR:[W,H]})}

resize(w,h);return{canvas,frame,resize,gl};
}
