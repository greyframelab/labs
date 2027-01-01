// STILL SEEN · la placa en tiempo real (WebGL2 sin librerias)
import {ahora} from './animales.js';import {partitura} from './partitura.js';
const PW=2560,PH=1440,PX0=196,PX1=PW-196,PY0=92,PY1=PH-92,N=592,MAXS=64;
const rnd=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const VS=`#version 300 es
in vec2 a;out vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const CAB=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;uniform vec3 cam;uniform vec2 res;uniform float t;
vec2 mundo(vec2 v,float k){vec2 p=vec2(v.x-.5,.5-v.y)*vec2(${PW}.,${PW}.*res.y/res.x)/cam.z+cam.xy;return p+(cam.xy-vec2(1280.,720.))*k;}
vec2 uvp(vec2 p){return p/vec2(${PW}.,${PH}.);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
export async function crea(cv,W,H){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');if(!gl)throw new Error('WebGL2 no disponible');cv.width=W;cv.height=H;let vert=H>W;const RAIZ=new URL('.',import.meta.url).href;
 const pr=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const m={};return{p,u:n=>m[n]??(m[n]=gl.getUniformLocation(p,n))};};
 const trae=async n=>{const r=await fetch(RAIZ+'tx/'+n+'.webp');if(!r.ok)throw new Error(n+' '+r.status);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});};
 const sube=im=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);im.close?.();return x;};const tex=async n=>sube(await trae(n));
 const [tF,tA,tJ]=await Promise.all(['film','atras','jaula'].map(tex));let tC=null,tD=null,S=null;
 const rt=(w,h)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);const L=1+Math.floor(Math.log2(Math.max(w,h)));gl.texStorage2D(gl.TEXTURE_2D,L,gl.RGBA16F,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return{x,f,w,h};};
 let rL=rt(W>>1,H>>1),rF=rt(W,H);const lienzo=(fl)=>{const c=document.createElement('canvas'),K=fl?.5:1;c.width=W*K;c.height=H*K;const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fl?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return{c,K,g:c.getContext('2d'),x,llena:true,sube(){gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);fl?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,c):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);if(fl)gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);}};};
 let cT=lienzo(1),cG=lienzo(),uG=null;
 // --- hojas: una por registro
 const BIC=`vec4 bic(sampler2D b,vec2 v,float l){vec2 s=vec2(textureSize(b,int(l)));vec2 p=v*s-.5,f=fract(p);p=floor(p);vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.;vec2 g0=w0+w1,g1=w2+w3,a=w1/g0-1.,c=w3/g1+1.;
  return g0.y*(g0.x*textureLod(b,(p+vec2(a.x,a.y)+.5)/s,l)+g1.x*textureLod(b,(p+vec2(c.x,a.y)+.5)/s,l))+g1.y*(g0.x*textureLod(b,(p+vec2(a.x,c.y)+.5)/s,l)+g1.x*textureLod(b,(p+vec2(c.x,c.y)+.5)/s,l));}`;
 const talla=(w,h)=>{w=Math.max(64,w&~1);h=Math.max(64,h&~1);if(w===W&&h===H)return;W=w;H=h;vert=H>W;cv.width=W;cv.height=H;for(const q of[rL,rF]){gl.deleteFramebuffer(q.f);gl.deleteTexture(q.x);}for(const q of[cT,cG])gl.deleteTexture(q.x);rL=rt(W>>1,H>>1);rF=rt(W,H);cT=lienzo(1);cG=lienzo();uG=null;};
 const pH=pr(`#version 300 es
 layout(location=0) in vec2 a;layout(location=1) in vec4 R;layout(location=2) in vec4 S;layout(location=3) in vec4 C;uniform vec3 cam;uniform vec2 res;out vec2 p;flat out vec4 r,s,c;
 void main(){r=R;s=S;c=C;vec2 q=R.xy+a*(R.zw+S.x*7.+30.);p=q;vec2 k=(cam.xy-vec2(1280.,720.))*-.035;vec2 v=(q-cam.xy-k)*cam.z/vec2(${PW}.,${PW}.*res.y/res.x);gl_Position=vec4(v.x*2.,-v.y*2.,0.,1.);}`,
 `#version 300 es
 precision highp float;in vec2 p;flat in vec4 r,s,c;out vec4 o;uniform sampler2D F;uniform float t;float h(float n){return fract(sin(n*91.7+s.y*37.1)*4375.5);}
 void main(){vec3 f=texture(F,p/vec2(${PW}.,${PH}.)+vec2(t*.0011,-t*.0007)).rgb;vec2 wp=p+(f.rr-.5)*vec2(26.,18.)*step(8.,s.x);vec2 q2=abs(wp-r.xy)-r.zw;float d=max(q2.x,q2.y);float a=1./(1.+exp(clamp(d/s.x,-30.,30.)));vec2 q=(p-r.xy)/r.zw*.5+.5;
 float v=h(1.)<.5?q.y:1.-q.y;float T=.17+.40*f.r+.34*v;float li=exp(-pow((d+s.x*2.4)/(2.2+s.x*.22),2.))*.62;
 for(int i=0;i<3;i++){float u_=h(3.+float(i));u_=fract(u_+t*.006*(h(9.+float(i))-.5));li+=exp(-pow((q.x-u_)*r.z*2./mix(1.6,7.,h(12.+float(i))),2.))*mix(.12,.42,h(15.+float(i)));}
 for(int i=0;i<2;i++){float u_=h(20.+float(i));li+=exp(-pow((q.y-u_)*r.w*2./mix(1.6,5.,h(23.+float(i))),2.))*mix(.10,.32,h(26.+float(i)));}
 li+=f.g*.42+f.b*.28;float e=c.w;vec3 col=c.rgb*(T+li*.8)+li*.022;o=vec4(a*col*s.z*e*.76,.72*a*min(1.,e*1.4));}`);
 const pL=pr(VS,CAB+`uniform sampler2D C,F,A,D,J,L,T;uniform float amb,rojo;uniform vec3 ct;${BIC}
 // metal: las caras planas reflejan la sala (dos focos alargados), los cantos reflejan la placa encendida que tienen detras
 vec3 pieza(vec4 d,vec2 p,vec3 vi,float al){vec2 n=(d.rg*2.-1.)*1.02;float nz=sqrt(max(1.-dot(n,n),.0));vec3 R=vec3(2.*nz*n,2.*nz*nz-1.);R.xy+=(p-cam.xy)/2600.;
  vec2 of=vec2(n.x,-n.y)*vec2(1.,res.x/res.y)*cam.z/${PW}.;vec3 at=bic(L,u+of*al,3.).rgb*.6+bic(L,u+of*al*2.2,5.).rgb*.6+vi*amb*1.5;vec2 iu=vec2(u.x,1.-u.y)+vec2(n.x,n.y)*vec2(1.,res.x/res.y)*cam.z/${PW}.*26.;at+=ct*(textureLod(T,iu,3.).r*1.6+textureLod(T,iu,1.5).r*1.2);
  float w=smoothstep(.10,-.42,R.z);float f1=smoothstep(.17,.09,abs(R.y+.44+R.x*.08)),f2=smoothstep(.20,.10,abs(R.x+.50))*smoothstep(.95,.3,abs(R.y)),f3=smoothstep(.07,.02,abs(R.x-.60))*smoothstep(.95,.3,abs(R.y)),f4=exp(-pow((R.y+R.x*.5-.02)/.55,2.));
  vec3 sala=(vec3(.72,.88,1.)*(f1*.75+f2*.95+f3*.5+f4*.075)+vec3(.016,.021,.025))*(.30+.85*amb);sala+=at*.20;
  float F0=d.b*d.b,fr=pow(1.-nz,3.);return smoothstep(.87,.95,d.b)*(at*.30+.10+.10*amb)+F0*(at*w*1.7+sala)+at*fr*.26*smoothstep(.0,.12,d.b)+vec3(.0015,.002,.0024);}
 void main(){vec2 p=mundo(u,0.),pf=mundo(u,.0),pa=mundo(u,-.07);vec4 l=texture(L,u);vec3 LL=l.rgb;float oc=1.-l.a;vec3 f=texture(F,uvp(pf)+vec2(t*.0009,-t*.0005)).rgb;
 vec3 hal=bic(L,u,5.).rgb*.55+bic(L,u,6.).rgb*.45;float y=p.y;vec3 vi=vec3(.018+.012*f.r,.060+.050*f.r,.078+.060*f.r)*(.35+.9*(1.-smoothstep(0.,1400.,y)))*(.55+.8*texture(F,uvp(p)*.45+.2).r);vi+=(f.g*.05+f.b*.035)*vec3(.45,.9,1.);
 vec3 c=vi*amb*(1.-.8*oc)+LL+hal*.10+vec3(.75,.02,.015)*rojo*(.12+.25*f.r+.5*f.g);
 vec3 at=texture(A,uvp(pa)).rgb;vec3 am=texture(A,uvp(mundo(u,-.035))).rgb;c*=1.-at.r*.52;c*=1.-am.g*.45;
 vec3 loc=bic(L,u,3.).rgb*.5+bic(L,u,4.).rgb*.5+vi*amb+vec3(.5,.02,.01)*rojo*.3;float lum=max(loc.r,max(loc.g,loc.b));
 vec3 b=texture(C,uvp(p)).rgb;float Tt=b.r*b.r,hn=b.g*1.8,bo=b.b;c*=Tt*.93+.07*step(.985,b.r);vec3 bl=vec3(1.,.97,.90)*lum*1.05;float hb=pow(hn,1.45)*.60;
 c=c*(1.-.35*min(hn,1.))+hb*(loc*.72+bl*.42+vec3(.030,.040,.045)*amb*1.5)+bo*(loc*.34+bl*.05);
 // tubos
 vec2 iu=vec2(u.x,1.-u.y);vec3 tv=texture(T,iu).rgb;float tu=tv.r,g1=bic(T,iu,3.).r,g2=bic(T,iu,5.).r;vec2 tp=1./vec2(textureSize(T,0));float pv=tv.g-tv.r*.0;c=c*(1.-pv*.62);c+=ct*(g2*1.7+g1*.75);float bv=abs(texture(T,iu+vec2(tp.x,0.)).g-texture(T,iu-vec2(tp.x,0.)).g)+abs(texture(T,iu+vec2(0.,tp.y)).g-texture(T,iu-vec2(0.,tp.y)).g);c+=pv*ct*.34+min(bv,1.)*(ct*.62+.035);c+=tu*(ct*2.1+.42);c=mix(c,vec3(.006)+ct*(tv.b>.0?pow(clamp((tv.b-.5)*2.,0.,1.),3.)*.55:0.),smoothstep(.1,.45,tv.b));
 // sombra y pieza negra delante
 float so=texture(D,uvp(mundo(u,.012)+vec2(-9.,-15.)),4.).a*.6+texture(D,uvp(mundo(u,.014)+vec2(-3.,-6.)),2.).a*.4;c*=1.-so*.52;vec4 de=texture(D,uvp(mundo(u,.02)));if(de.a>.004)c=mix(c,pieza(de,p,vi,46.)+vec3(.5,.015,.01)*rojo*.10*de.b,de.a);
 float re=exp(-pow((y-236.)/5.,2.))*.10+exp(-pow((y-1212.)/9.,2.))*.10+exp(-pow((y-131.)/3.,2.))*.12;c+=re*(.3+.9*f.r)*vec3(.45,.85,1.)*(.3+lum*1.2);
 float dg=dot(p,vec2(.86,-.5));c+=(smoothstep(60.,0.,abs(mod(dg-t*22.,2600.)-900.))*.5+smoothstep(260.,0.,abs(mod(dg-t*22.,2600.)-1200.)))*vec3(.35,.6,.7)*.012;
 vec2 e=min(p-vec2(${PX0}.,${PY0}.),vec2(${PX1}.,${PY1}.)-p);float m=smoothstep(0.,2.,min(e.x,e.y));float ca=min(e.x,e.y);if(ca<30.)c+=(bic(L,u,4.).rgb*.55+hal*.75+vi*amb*.9+.006)*(exp(-pow((ca-15.)/1.5,2.))*.55+exp(-pow((ca-2.)/1.8,2.))*1.1+smoothstep(15.,2.,ca)*.16);c*=m;
 vec3 ex=vec3(.0035,.010,.027)*(1.2-smoothstep(0.,${PH}.,y))*(.5+f.r);c+=(ex+hal*.10)*(1.-m);
 vec2 pj=mundo(u,.03);vec4 j=texture(J,uvp(pj));float sj=texture(J,uvp(mundo(u,.018)+vec2(-7.,-12.)),4.).a;c*=1.-sj*.45;if(j.a>.004)c=mix(c,pieza(j,p,vi*.8+hal*.35,150.)*.9,j.a);o=vec4(c,1.);}`);
 const pB=pr(VS,CAB+`uniform sampler2D I,G;uniform float fade,gli;${BIC}void main(){vec2 d=u-.5;vec2 q=u;float bn=step(.90,h1(vec2(floor(u.y*70.),floor(t*18.))))*gli;q.x+=bn*(h1(vec2(floor(u.y*70.),floor(t*18.)+9.))-.5)*.035;float k=dot(d,d)*.0042+bn*.0016;
 vec3 c=vec3(texture(I,q+d*k).r,texture(I,q).g,texture(I,q-d*k).b);c=c*.93+min(bic(I,u,2.).rgb,2.)*.07+min(bic(I,u,3.).rgb,2.)*.06+min(bic(I,u,5.).rgb,2.)*.06+min(bic(I,u,6.).rgb,2.)*.045;
 float so=smoothstep(.46,.14,u.y);c*=1.-.95*so;vec2 tq=(u-vec2(.16,.235))/vec2(.36,.17);c*=1.-.74*exp(-dot(tq,tq)*1.5);c*=1.-.42*smoothstep(.28,.72,length(d*vec2(1.05,.92)));float g=dot(c,vec3(.333));c=max(g+(c-g)*1.08,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 c+=(h1(u*res+mod(t*24.,61.)*7.1)-.5)*.014;vec4 x=texture(G,vec2(u.x,1.-u.y));c=c*(1.-x.a)+x.rgb;o=vec4(c*fade,1.);}`);
 const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const vq=gl.createVertexArray();gl.bindVertexArray(vq);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const ib=gl.createBuffer(),da=new Float32Array(MAXS*12);const vh=gl.createVertexArray();gl.bindVertexArray(vh);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,da.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(1+i,1);}
 // --- registros
 const VE=[.20,.72,.03],AM=[1.,.40,.10],HU=[.30,.50,.62];   // visto · vivo · restos
 const prepara=async(a)=>{const n=a.id;const [c,d,m]=await Promise.all([trae(n+'-cuerpo'),trae(n+'-delante'),fetch(RAIZ+'tx/'+n+'.json').then(r=>r.json())]);const pa=partitura(a);const sem=[...n].reduce((k,c)=>k*31+c.charCodeAt(0)|0,7);const [b0,b1,t0,t1]=m.b,an=b1-b0;
  const alto=x=>{const i=Math.round(x/4);for(let k=0;k<40;k++)for(const j of[i-k,i+k])if(m.col[j]>0)return[j*4,m.col[j]];return[x,640];};
  const tope={};const G=pa.G.filter(g=>{const k=g.y;tope[k]=(tope[k]||0)+1;return tope[k]<=(g.v?4:26);});
  const REG=G.map((g,k)=>{const q=rnd(sem+k*977+13),[x,ye]=alto(b0+an*(.03+.94*q()));const N_=g.n,f=Math.max(.62,Math.min(1,an/1700));const w=(N_<6?110+q()*110:[26,54,110,190,290][Math.min(4,Math.floor(q()*4.6))])*f,h=560+q()*440,c=600+q()*150;
   const y0=Math.max(PY0+58,c-h/2),y1=Math.min(PY1-175,c+h/2),x0=Math.max(PX0+30,x-w/2),x1=Math.min(PX1-30,x+w/2);
   return{...g,x,r:[(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2],b:[3,7,14,24][q()*4|0],s:q(),br:.72+q()*.34,tn:.66+q()*.46,tx:cl(x+(q()<.5?-1:1)*(44+q()*150),PX0+60,PX1-60),ty:190+q()*Math.max(30,ye-290),tw:[2.4,3.2,4.6,7][q()*4|0],ye};});
  const cx=(b0+b1)/2,VIV=[[cx-an*.27,655,an*.24+90,405,30,.62,1],[cx+an*.03,600,an*.17+70,410,40,.60,2],[cx+an*.32,665,an*.22+110,465,26,.66,3]];
  // la tira: segmentos por año
  const LED={};for(const g of pa.G)(LED[g.y]??=[]).push(g);const mx=Math.max(1,...Object.values(LED).map(l=>l.length));
  return{a,m,pa,REG,VIV,LED,mx,c,d,cab:[m.ox+a.cab[0]*m.k,m.oy-a.cab[1]*m.k]};};
 const P=(x,y,c)=>[((x-c.x)*c.z/PW+.5)*W,((y-c.y)*c.z/(PW*H/W)+.5)*H];
 const F_=(n,s)=>`${s}px ${n}`;
 // --- display: el dato como codigo y una tira de LED; cada registro es un segmento
 function grabado(tt,f){if(uG!==null&&tt>=uG&&tt-uG<.032&&f.txt!==0)return;uG=tt;const g=cG.g;g.clearRect(0,0,W,H);if(f.txt===0)return cG.sube();const {a,pa}=S,u=Math.min(W,H)/1080*(vert?1.12:1),mu=tt>=pa.muere,Y=pa.ano(tt);const B='#e8f2f8',G='#93a5af',R='#ff3526',V='#7df03a',A='#ffb052',O='#a9d3ea';const obs=!!a.obs,cR=obs?V:O;
  g.textBaseline='alphabetic';g.textAlign='left';const fs=Math.round((vert?27:31)*u),mx=Math.round((vert?.07:.082)*W),bx=W-mx,ty=Math.round(H-(vert?.12:.098)*H),l1=ty-Math.round(162*u),li=Math.round(fs*1.62);
  const w=(s,x,y,c,ft='M3')=>{g.font=F_(ft,fs);g.fillStyle=c;g.fillText(s,x,y);return x+g.measureText(s).width;};
  const d=tt-pa.muere;let x=w(a.cod,mx,l1,G);x=w('.alive',x,l1,B);x=w(' = ',x,l1,G);let val=mu?'false':'true';if(d>=0&&d<.55){const q=Math.floor(d/.05),gl='01#/\\_<>=+';val='false'.slice(0,Math.floor(d/.11)).padEnd(5,'·').split('').map((c,i)=>c==='·'?gl[(q*7+i*3)%gl.length]:c).join('');}
  x=w(val,x,l1,mu?R:A,'M4');
  const com=(x,y,t0,t1,s)=>{if(tt<t0||tt>t1)return false;g.globalAlpha=cl((t1-tt)/.4);w('  # '+s.slice(0,Math.floor((tt-t0)*34)),x,y,G);g.globalAlpha=1;return true;};
  let habla=com(x,l1,pa.muere+.7,pa.ini-.1,a.com);const tR=pa.primero?pa.tp:pa.ini+.6;
  if(tt<3.4)habla=com(x,l1,.8,3.4,a.sci)||habla;
  if(tt>=tR-.05){const al=cl((tt-tR+.05)/.25),y2=l1+li;g.globalAlpha=al;let z=w(a.cod,mx,y2,G);z=w(obs?'.sightings':'.records',z,y2,B);z=w(' = ',z,y2,G);const n=pa.G.reduce((k,q)=>k+(!q.v&&q.t<=tt+1e-4&&(!obs||q.o)?1:0),0);z=w(String(n),z,y2,n?cR:R,'M4');g.globalAlpha=1;x=z;habla=com(z,y2,tR+.5,pa.primero?tR+3.6:pa.fin+6,pa.nuevo?'a new record':a.despues);}
  if(habla&&!pa.primero&&tt>tR+1.4){g.font=F_('M3',fs);x+=g.measureText('  # '+a.despues).width;habla=false;}
  if(Math.floor(tt*1.9)%2===0&&!habla){g.fillStyle=tt>=tR?cR:mu?R:A;g.fillRect(Math.round(x+fs*.35),(tt>=tR?l1+li:l1)-fs*.72,fs*.5,fs*.84);}
  // tira: la misma medida para todos los animales, vaya la linea de 22 años o de 429. Un registro, un segmento; con mas de 14 en un año, la columna se comprime (sube en logaritmo)
  const HOY=ahora(),nY=HOY-a.ini,X_=y=>mx+(bx-mx)*(y-a.ini)/nY,lw=Math.max(2,Math.round(4.5*u)),altM=92*u,pas=4*u;
  const [y0,dy]=pa.T[Y],fr=cl((tt-y0)/dy),av=Y===a.fin||Y>=HOY?0:cl((fr-.35)/.65),cx=X_(Y+av*av*(3-2*av)),ps=8*u,nT=Math.floor((bx-mx)/ps+.01);
  for(let i=0;i<=nT;i++){const xx=mx+i*(bx-mx)/nT;g.fillStyle=xx<=cx+.5?'rgba(165,190,203,.60)':'rgba(120,145,158,.24)';g.fillRect(Math.round(xx-lw/2),ty,lw,Math.max(1,Math.round(1.5*u)));}
  for(const y in S.LED){const l=S.LED[y];if(l[0].t>tt)continue;const xx=Math.round(X_(+y)-lw/2),p=(l.length<=14?l.length*pas:14*pas+(altM-14*pas)*Math.min(1,Math.log(l.length/14)/2.5))/l.length,lh=p>=3*u?Math.max(1,Math.round(p*.62)):p+.5;
   for(let i=0;i<l.length&&l[i].t<=tt;i++){const q=l[i],ee=Math.exp(-(tt-q.t)/.9),c=q.v?A:obs&&q.o?V:O;g.fillStyle=c;g.globalAlpha=q.v?(mu?.42:.8+.2*ee):.74+.26*ee;if(ee>.05){g.shadowColor=c;g.shadowBlur=14*u*ee;}else g.shadowBlur=0;g.fillRect(xx,p>=3*u?Math.round(ty-(i+1)*p):ty-(i+1)*p,lw,lh);}
   g.shadowBlur=0;g.globalAlpha=1;}
  if(mu){const xx=Math.round(X_(a.fin)),k=Math.min(1,d/.4),hh=74*u*k;g.fillStyle=R;g.fillRect(xx-1,Math.round(ty-hh),Math.max(1,Math.round(1.6*u)),Math.round(hh+8*u));}
  const fy=Math.round(23*u);g.font=F_('M4',fy);const ww=g.measureText('0000').width;g.fillStyle=mu&&Y===a.fin?R:B;g.fillText(String(Y),Math.round(cl(cx-ww/2,mx,bx-ww)),ty+Math.round(36*u));g.fillRect(Math.round(cx-lw/2),ty+Math.round(5*u),Math.max(2,lw),Math.round(5*u));
  cG.sube();}
 function tubos(act,c,viv){if(!act.length&&!cT.llena)return;cT.llena=act.length>0;const g=cT.g;g.setTransform(cT.K,0,0,cT.K,0,0);g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';g.lineJoin='round';const esc=c.z*W/PW;const casq=(x,y,an,al)=>{for(let i=0;i<5;i++){const a=an*(1-i*.2);g.fillStyle=`rgb(0,0,${[130,18,20,24,34][i]})`;g.fillRect(x-a/2,y,a,al);}};for(const q of act){const v=Math.min(1,q.e);if(v<.03)continue;const s=Math.sign(q.x-q.tx)||1,rad=18*esc,[x0,y0]=P(q.tx,-60,c),[xx,yy]=P(q.x,q.ye,c),y1=P(0,q.ty,c)[1],tw=Math.max(1,q.tw*esc),Lt=(y1-y0)+Math.abs(xx-x0)+(yy-y1),fin=yy-tw*2.6-6*esc;
   const tra=()=>{g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y1-rad);g.quadraticCurveTo(x0,y1,x0+s*rad,y1);g.lineTo(xx-s*rad,y1);g.quadraticCurveTo(xx,y1,xx,y1+rad);g.lineTo(xx,fin);g.stroke();};
   g.strokeStyle=`rgb(0,${120+135*v|0},0)`;g.lineWidth=tw*2.5+1.5*esc;tra();                      // vidrio
   g.strokeStyle=`rgb(${255*v|0},0,0)`;g.lineWidth=Math.max(1,tw*.82);g.setLineDash([Lt*Math.min(1,q.k),Lt*3]);tra();g.setLineDash([]);   // gas
   const an=tw*3.1+3*esc;casq(xx,fin-9*esc,an,9*esc+tw);casq(xx,fin+tw,an*.62,4*esc);                // casquillo y punta
   if(q.k>=1){g.fillStyle=`rgb(${255*v|0},0,0)`;g.beginPath();g.moveTo(xx-an*.20,fin+tw+4*esc);g.lineTo(xx+an*.20,fin+tw+4*esc);g.lineTo(xx,yy+2*esc);g.fill();}}cT.sube();}
 const usa=(p,tx)=>{gl.useProgram(p.p);tx.forEach(([n,x],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(p.u(n),i);});};
 return{prepara,H:()=>H,vertical:()=>vert,talla,pon(x){if(S&&S!==x){gl.deleteTexture(tC);gl.deleteTexture(tD);}if(S!==x){tC=sube(x.c);tD=sube(x.d);x.c=x.d=null;}S=x;uG=null;},suelta(x){if(x&&x!==S){x.c?.close?.();x.d?.close?.();x.c=x.d=null;}},gl,get S(){return S;},dibuja(f){if(!S)return;const {pa,REG,VIV}=S,MUERE=pa.muere,obs=!!S.a.obs;const tt=f.t,c={x:f.cam[0],y:f.cam[1],z:f.cam[2]};const viv=tt<MUERE?1:0,ap=tt<MUERE?1:Math.max(0,1-(tt-MUERE)/.9)*(Math.sin(tt*90)>-.2-(tt-MUERE)*2?1:.25);const act=[];let k=0;
  const mete=(r_,b,sd,br,col,e)=>{if(k>=MAXS||e<.012)return;da.set([...r_,b,sd*10,br,0,...col,e],k++*12);};
  if(ap>0)for(const q of VIV)mete([q[0],q[1],q[2],q[3]],q[4],q[6]*.31,q[5],AM,ap*(.86+.14*Math.sin(tt*(.8+q[6]*.23)+q[6]*2)));
  let fu=0;for(const q of REG){const d=tt-q.t;if(q.t<0||d<-.09||d>5)continue;const v=q.v;const e=d<0?0:Math.min(1,d/.05)*(d<.22&&Math.sin(d*95+q.s*9)<-.35?.35:1)*Math.exp(-Math.max(0,d-.12)/(v?.5:.55+q.s*.5));if(!v){mete(q.r,q.b,q.s,q.br,(q.o?VE:HU).map(z=>z*q.tn),e);fu+=e;}act.push({...q,e:d<0?.8:v?e*.9:Math.min(1,e*1.15),k:d<0?cl((d+.09)/.09):1});}
  act.sort((a,b)=>b.e-a.e);gl.disable(gl.DEPTH_TEST);
  const u0=p=>{gl.uniform3f(p.u('cam'),c.x,c.y,c.z);gl.uniform2f(p.u('res'),W,H);gl.uniform1f(p.u('t'),tt);};
  gl.bindFramebuffer(gl.FRAMEBUFFER,rL.f);gl.viewport(0,0,rL.w,rL.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);usa(pH,[['F',tF]]);u0(pH);gl.bindVertexArray(vh);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,da);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);if(k)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k);gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,rL.x);gl.generateMipmap(gl.TEXTURE_2D);
  tubos(act.slice(0,viv?6:10),c,viv);grabado(tt,f);
  gl.bindVertexArray(vq);gl.bindFramebuffer(gl.FRAMEBUFFER,rF.f);gl.viewport(0,0,W,H);usa(pL,[['C',tC],['F',tF],['A',tA],['D',tD],['J',tJ],['L',rL.x],['T',cT.x]]);u0(pL);const md=tt-MUERE;gl.uniform1f(pL.u('amb'),viv?.62:.62-.34*sm(0,1.2,md)+.22*Math.min(1,fu/8));gl.uniform1f(pL.u('rojo'),md>=0&&md<2.6?Math.exp(-md*1.5)*Math.min(1,md/.03):0);const ct=viv?AM:obs&&!(act[0]&&!act[0].o)?VE:HU;gl.uniform3f(pL.u('ct'),ct[0]*1.25,ct[1]*1.25,ct[2]*1.25);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindTexture(gl.TEXTURE_2D,rF.x);gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);usa(pB,[['I',rF.x],['G',cG.x]]);u0(pB);gl.uniform1f(pB.u('fade'),f.fade??1);gl.uniform1f(pB.u('gli'),f.gl||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}};
}
