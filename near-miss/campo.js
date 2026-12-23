// VØID_LOOM · NEAR MISS — el CAMPO. Dibuja la pareja, la colisión que no fue y la luz que sale de donde se habrían tocado.
// Cada trozo es rígido: tiene su velocidad, su eje y su giro, y vuelve exactamente a su sitio. Una sola luz con sombra en las seis direcciones; el aire se marcha contra esa misma sombra.
import { rompe } from './trozos.js';
const N3 = `uniform sampler3D N3;float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(N3,(i+f+.5)/32.).r;}`;
const MUEVE = `uniform sampler2D TZ;uniform mat3 M;uniform vec3 c;uniform float s,E;uniform mat4 VP;
vec3 gir(vec3 p,vec3 k,float a){float C=cos(a),S=sin(a);return p*C+cross(k,p)*S+k*dot(k,p)*(1.-C);}
void mueve(vec3 po,vec3 no,int id,out vec3 p,out vec3 n){vec3 ce=texelFetch(TZ,ivec2(id,0),0).xyz;vec4 v=texelFetch(TZ,ivec2(id,1),0),k=texelFetch(TZ,ivec2(id,2),0);float a=k.w*E;p=c+M*(ce*s)+gir(M*((po-ce)*s),k.xyz,a)+v.xyz*E;n=gir(M*no,k.xyz,a);}`;
const VT = `layout(location=0) in vec4 a;layout(location=1) in vec3 b;layout(location=2) in float mat;`+MUEVE+`out vec3 P,N,q,nq;flat out float mt,cel;void main(){vec3 p,n;mueve(a.xyz,b.xyz,int(a.w),p,n);P=p;N=n;q=a.xyz;nq=b.xyz;mt=mat;cel=a.w;gl_Position=VP*vec4(p,1);}`;
const LUZ = `uniform sampler2DArrayShadow SM;uniform vec3 L;uniform float gt;
float sombra(vec3 p,float bias){vec3 d=p-L,a=abs(d);float m;vec2 uv;float f;if(a.x>=a.y&&a.x>=a.z){m=a.x;f=d.x>0.?0.:1.;uv=d.x>0.?vec2(-d.z,-d.y):vec2(d.z,-d.y);}else if(a.y>=a.z){m=a.y;f=d.y>0.?2.:3.;uv=d.y>0.?vec2(d.x,d.z):vec2(d.x,-d.z);}else{m=a.z;f=d.z>0.?4.:5.;uv=d.z>0.?vec2(d.x,-d.y):vec2(-d.x,-d.y);}
 float n=.05,F=40.,z=(F+n)/(F-n)-2.*F*n/(F-n)/(m-bias);return texture(SM,vec4(uv/m*.5+.5,f,z*.5+.5));}`;
const FT = N3+LUZ+`in vec3 P,N,q,nq;flat in float mt,cel;uniform vec3 ro;uniform float Il,Rl,TY,pol;out vec4 O;
float cl(float x){return clamp(x,0.,1.);}
float ggx(float nh,float r){float a=r*r*r*r;return a/(3.1416*pow(nh*nh*(a-1.)+1.,2.)+1e-6);}
float rel(vec3 q,int m){if(m==1){vec3 w=q+.10*vec3(n3(q*2.3),n3(q.yzx*2.3+5.),n3(q.zxy*2.3+9.));return .022*abs(n3(w*vec3(6.1,4.3,5.2))-.5)+.013*abs(n3(w.zxy*vec3(10.3,8.1,12.7)+3.)-.5)+.006*abs(n3(w.yzx*21.+7.)-.5);}if(m==3)return .012*n3(q*5.)+.0020*n3(q*23.);if(m==2)return .0009*n3(q*38.);return .0005*n3(q*20.);}
void main(){int m=int(mt+.5);vec3 V=normalize(ro-P),ng=normalize(N),n=ng;bool den=pol>.5?gl_FrontFacing!=(pol<1.5):dot(ng,V)<0.;float px=length(fwidth(q));
 float e=max(.006,px),h0=rel(q,m);vec3 gr=vec3(rel(q+vec3(e,0,0),m)-h0,rel(q+vec3(0,e,0),m)-h0,rel(q+vec3(0,0,e),m)-h0)/e;
 // el relieve se calcula en el cuerpo y se lleva al mundo con la misma rotación del trozo
 vec3 dx=dFdx(P),dy=dFdy(P),qx=dFdx(q),qy=dFdy(q);vec3 r1=cross(dy,ng),r2=cross(ng,dx);float det=dot(dx,r1);vec3 sg=sign(det)*(dot(gr,qx)*r1+dot(gr,qy)*r2);n=normalize(abs(det)*ng-sg*smoothstep(.06,.01,px));
 if(den){n=-n;ng=-ng;}{float q0=dot(n,V);if(q0<.02)n=normalize(n+V*(.02-q0)*1.02);q0=dot(ng,V);if(q0<0.)ng=normalize(ng-V*q0*1.02);}
 float alb=.12,ru=.4,F0=.35,su=n3(q*3.3)*.6+n3(q*12.)*.4;vec3 tin=vec3(1);
 if(m==0){float a=q.x,z=q.z;vec3 na=abs(nq);if(TY==5.){a=q.z;z=q.x;}if(TY==2.&&na.y<.3)a=q.y;if(TY==12.||TY==13.){if(na.x>.6)a=q.y;else if(na.z>.6)z=q.y;}
  vec2 cc=abs(fract(vec2(a/.14,z/.155))-.5),dl=(.5-cc)*vec2(.14,.155);const float w=.0045;vec2 gv=clamp((w+px*.5-dl)/max(px,1e-4),0.,1.)*min(vec2(1),2.4*w/max(px,1e-4));float gl=max(gv.x,gv.y);float cv=n3(vec3(floor(a/.14)*3.7,floor(z/.155)*5.3,1.)),fi=abs(fract(z/.026)-.5)>.45&&px<.012?.014:0.;alb=mix(.012+.014*cv+fi,.16,gl);ru=mix(.16+.08*cv,.4,gl);F0=mix(.10,.40,gl);if(den){alb=.10;ru=.55;F0=.06;}}
 else if(m==1){alb=TY==13.?.10:.05;ru=.24;F0=.72;}
 else if(m==2){float w=cl((su-.35)*2.2);alb=.07+.10*w;ru=.30+.2*w;F0=.42;}
 else if(m==3){alb=.03+.12*cl((su-.30)*2.4);ru=.45;F0=.25;}
 else{alb=.02;ru=.25;F0=.06;}
 if(TY==4.||TY==11.){alb*=.7;F0*=.8;}
 if(den&&m!=0){alb*=.7;ru=min(.7,ru+.15);}
 vec3 l=L-P;float d=length(l);l/=d;float nl=cl(dot(n,l)),ngl=dot(ng,l);
 float shd=0.;{vec3 u=normalize(cross(l,vec3(.3,1,.2))),w=cross(l,u);float k=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*(.006+.012*d),t=k+float(i)*2.4;shd+=sombra(P+ng*.012+(u*cos(t)+w*sin(t))*r,.012+.004*d);}shd/=8.;}
 vec3 hv=normalize(l+V);float D=min(ggx(cl(dot(n,hv)),max(ru,.2)),30.),Fh=F0+(1.-F0)*pow(1.-cl(dot(hv,l)),5.),nv=cl(dot(n,V));
 float tr=(m==0||m==1)&&ngl<0.?0.:1.;vec3 C=vec3(1)*Il*nl*tr*shd/(.30+pow(d,1.30))*(alb+D*Fh*.30);
 // contra: un filo muy tenue, para que la silueta exista en lo negro
 vec3 R=reflect(-V,n);float kk=pow(1.-nv,4.);vec3 Pq=P-vec3(-3.4,3.6,2.2);float ce=.34+1.7*exp(-.055*dot(Pq,Pq)),ro2=ru+.18*(su-.5);C+=Rl*(F0*.8+(1.-F0)*kk)*ce*(exp(-pow((R.y-.5+.2*R.x)/(.10+.45*ro2),2.))*vec3(.85,.93,1.)+.35*exp(-pow((R.x+.8)/(.16+.4*ro2),2.))*vec3(.8,.9,1.));
 C+=Rl*.03*alb*(1.+n.y);if(m==0){float gt2=cl(-dot(n,l));C+=Il*gt2*.010*shd/(.30+pow(d,1.3));}
 O=vec4(min(C,vec3(40)),1);}`;
// polvo de metal: trozos mínimos, uno por instancia
const VP2 = `uniform vec3 vA,vB;uniform float E,semi,fz;uniform vec3 oA,oB;uniform mat4 VP;out vec3 P,N,q,nq;flat out float mt,cel;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 gir(vec3 p,vec3 k,float a){float C=cos(a),S=sin(a);return p*C+cross(k,p)*S+k*dot(k,p)*(1.-C);}
void main(){float i=float(gl_InstanceID)+semi;vec3 u=normalize(vec3(h(i),h(i+.31),h(i+.73))*2.-1.+1e-4);float w=h(i+.17),sp=pow(h(i+.51),1.7);bool qA=h(i+.9)<.5;vec3 v=(qA?vA:vB)*(.05+1.5*h(i+.21))+u*(.18+1.5*sp)*fz;
 float sz=.0035+.085*pow(h(i+.61),16.);sz*=smoothstep(.02,.42,E-.25*h(i+.44));vec2 k=vec2(gl_VertexID==1?1.:gl_VertexID==2?.3:0.,gl_VertexID==2?1.:0.)-.4;vec3 ax=normalize(vec3(h(i+.4),h(i+.5),h(i+.6))*2.-1.);vec3 b1=normalize(cross(u,ax)),b2=normalize(cross(b1,ax));float a=E*(4.+22.*h(i+.8));
 vec3 lp=gir((b1*k.x*(1.+2.*h(i+.3))+b2*k.y)*sz,ax,a);P=(qA?oA:oB)+v*E*1.02+u*.05+lp;N=gir(cross(b1,b2),ax,a);q=vec3(k*sz+i*.37,i);nq=vec3(0,1,0);mt=w<.35?1.:2.;cel=i;gl_Position=VP*vec4(P,1);if(E<.002)gl_Position=vec4(9);}`;
const VF = `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
// luz en el aire: se marcha el rayo y se pregunta a la sombra en cada paso
const FV = LUZ+N3+`in vec2 uv;out vec4 O;uniform sampler2D Z;uniform mat4 IV;uniform vec3 ro;uniform float Iv,ti;void main(){float z=texture(Z,uv).r;vec4 p=IV*vec4(uv*2.-1.,z*2.-1.,1.);p/=p.w;vec3 d=p.xyz-ro;float T=min(length(d),40.);d=normalize(d);float tc=dot(L-ro,d),D=length(L-ro-d*tc);D=max(D,.03);
 float a0=atan((0.-tc)/D),a1=atan((T-tc)/D);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));float s=0.;const int K=56;for(int i=0;i<K;i++){float a=mix(a0,a1,(float(i)+j)/float(K)),t=tc+D*tan(a);vec3 x=ro+d*t;float r=length(x-L);s+=sombra(x,.02)*(.35+1.1*n3(x*.9+vec3(0,ti*.1,0))*n3(x*2.3))*exp(-r*.20);}
 s*=(a1-a0)/D/float(K);O=vec4(vec3(s*Iv),1);}`;
const FB = `in vec2 uv;out vec4 O;uniform sampler2D A;uniform vec2 d;uniform float um;void main(){vec4 s=vec4(0);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)s+=min(texture(A,uv+vec2(x,y)*d),vec4(60));s*=.25;s=max(s-um,0.);O=s;}`;
const FG = `in vec2 uv;out vec4 O;uniform sampler2D A;uniform vec2 d;uniform float sg;void main(){vec4 s=texture(A,uv);float w=1.;for(int i=1;i<=10;i++){float x=float(i)*sg/3.6,k=exp(-.5*x*x/(sg*sg));s+=(texture(A,uv+d*x)+texture(A,uv-d*x))*k;w+=2.*k;}O=s/w;}`;
const FF = `in vec2 uv;out vec4 O;uniform sampler2D A,V,B1,B2,B3;uniform vec3 Kv;uniform float ti,ex;float h(vec2 p){p=fract(p*vec2(.1031,.1030)+ti);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*77.);}void main(){vec3 a=min(texture(A,uv).rgb,vec3(60))+texture(V,uv).rgb*Kv+texture(B1,uv).rgb*.10+texture(B2,uv).rgb*.05*Kv+texture(B3,uv).rgb*.04*Kv;a*=ex;a=max(a-vec3(.0075,.0072,.0068),0.)*1.12;a=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14);a=pow(clamp(a,0.,1.),vec3(1./2.2));vec2 v=uv-.5;a*=1.-.5*dot(v,v);a+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+17.3)-1.)*.010;O=vec4(a,1);}`;
const nz=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r;};
const per=(f,as,n,F)=>new Float32Array([f/as,0,0,0,0,f,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]);
const mira=(e,z,up)=>{const x=nz(cr(up,z)),y=cr(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);};
const inv=m=>{const M=[...m].map(Number),A=[0,1,2,3].map(i=>[0,1,2,3].map(j=>M[j*4+i]).concat([0,1,2,3].map(j=>+(i===j))));for(let i=0;i<4;i++){let p=i;for(let k=i;k<4;k++)if(Math.abs(A[k][i])>Math.abs(A[p][i]))p=k;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];A[i]=A[i].map(x=>x/d);for(let k=0;k<4;k++)if(k!==i){const f=A[k][i];A[k]=A[k].map((x,j)=>x-f*A[i][j]);}}const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[j*4+i]=A[i][4+j];return r;};
const gira=(p,k,a)=>{const c=Math.cos(a),s=Math.sin(a),x=cr(k,p),d=dot(k,p)*(1-c);return p.map((v,i)=>v*c+x[i]*s+k[i]*d);};
const ap=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[3+i]*p[1]+m[6+i]*p[2]);

const TROZOS = [420, 400, 330, 360, 220, 400, 400, 260, 330, 400, 380, 160, 260, 220], NP = 42000;
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// quien rompe las mallas: un worker; si el navegador no lo deja, se hace aquí mismo
const taller = (() => { let w = null, n = 0; const M = new Map(); try { w = new Worker(new URL('./trozos.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { const x = M.get(e.data.id); M.delete(e.data.id); x && (e.data.error ? x[1](new Error(e.data.error)) : x[0](e.data.r)); }; w.onerror = () => { w = null; for (const [, x] of M) rompe(x[2]).then(x[0], x[1]); M.clear(); }; } catch (e) { w = null; }
  return (o) => (w ? new Promise((a, b) => { const id = ++n; M.set(id, [a, b, o]); w.postMessage({ ...o, id }); }) : rompe(o)); })();
export function crearCampo({ canvas, w, h, sombra = 1536, muestras = 4 }) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!g) throw new Error('sin WebGL2');
  if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) throw new Error('sin buffers de color en coma flotante'); g.getExtension('OES_texture_float_linear');
  const CAB = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArrayShadow;precision highp sampler3D;\n', sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, CAB + s); g.compileShader(x); return x; };
  const pr = (v, f) => { const p = g.createProgram(), a = sh(g.VERTEX_SHADER, v), b = sh(g.FRAGMENT_SHADER, f); g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); return { p, a, b, u: null }; }, lista = (o) => { if (o.u) return o; if (!g.getProgramParameter(o.p, g.LINK_STATUS)) throw new Error((g.getShaderInfoLog(o.a) || '') + (g.getShaderInfoLog(o.b) || '') + (g.getProgramInfoLog(o.p) || 'enlace')); o.u = {}; const n = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(o.p, i).name; o.u[a] = g.getUniformLocation(o.p, a); } return o; };
  const NEG = 'in vec3 P;out vec4 O;void main(){O=vec4(1);}', PT = pr(VT, FT), PS = pr(VT, NEG), PP = pr(VP2, FT), PQ = pr(VP2, NEG), PV = pr(VF, FV), PB = pr(VF, FB), PG = pr(VF, FG), PF = pr(VF, FF), TODOS = [PT, PS, PP, PQ, PV, PB, PG, PF];
  const par = g.getExtension('KHR_parallel_shader_compile'), listo = async () => { for (const o of TODOS) { while (par && !g.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30)); lista(o); } return true; };
  const tex = (W, H, i, f, t, d, l) => { const x = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, i, W, H, 0, f, t, d); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, l ? g.LINEAR : g.NEAREST); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return x; };
  { const N = 32, d = new Float32Array(N ** 3); for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let q = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) >>> 0; q = Math.imul(q ^ (q >>> 13), 1274126177) >>> 0; q ^= q >>> 16; d[(z * N + y) * N + x] = (q & 0xffff) / 65535; } g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_3D, g.createTexture()); g.texImage3D(g.TEXTURE_3D, 0, g.R16F, N, N, N, 0, g.RED, g.FLOAT, d); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_3D, k, g.LINEAR); }
  // sombra en las seis direcciones de la luz
  const SR = Math.min(sombra, g.getParameter(g.MAX_TEXTURE_SIZE)), sm = g.createTexture(); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D_ARRAY, sm); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.DEPTH_COMPONENT24, SR, SR, 6); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D_ARRAY, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D_ARRAY, k, g.CLAMP_TO_EDGE);
  const sf = [0, 1, 2, 3, 4, 5].map((i) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, sm, 0, i); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return f; });
  const EJ = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]], O3 = [0, 0, 0], VS = EJ.map(([d, u]) => mul(per(1, 1, .05, 40), mira(O3, d.map((x) => -x), u))), vac = g.createVertexArray();
  const MS = Math.min(muestras, g.getParameter(g.MAX_SAMPLES)); let L = null;
  const lienzo = (W, H, z) => { const t = tex(W, H, g.RGBA16F, g.RGBA, g.HALF_FLOAT, null, 1), f = g.createFramebuffer(); let d = null; g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); if (z) { d = tex(W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, d, 0); } return { t, f, w: W, h: H, d }; };
  function resize(W, H) { if (L && L.A.w === W && L.A.h === H) return; if (L) { for (const x of Object.values(L)) { x.t && g.deleteTexture(x.t); x.d && g.deleteTexture(x.d); x.f && g.deleteFramebuffer(x.f); x.r && x.r.forEach((r) => g.deleteRenderbuffer(r)); } } canvas.width = W; canvas.height = H;
    const f = g.createFramebuffer(), r = []; g.bindFramebuffer(g.FRAMEBUFFER, f); for (const [F, a] of [[g.RGBA16F, g.COLOR_ATTACHMENT0], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]]) { const b = g.createRenderbuffer(); r.push(b); g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, MS, F, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, a, g.RENDERBUFFER, b); }
    const q = (k) => [Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k))]; L = { M: { f, r }, A: lienzo(W, H, 1), V: lienzo(...q(2)), V2: lienzo(...q(2)), B1: lienzo(...q(4)), C1: lienzo(...q(4)), B2: lienzo(...q(8)), C2: lienzo(...q(8)), B3: lienzo(...q(24)), C3: lienzo(...q(24)) }; }
  resize(w, h);
  // las parejas preparadas: la que está en la sala y la siguiente
  const LISTAS = new Map(), suelta = (x) => { for (const b of x.B || []) { g.deleteVertexArray(b.va); g.deleteBuffer(b.b1); g.deleteBuffer(b.b2); g.deleteBuffer(b.bi); g.deleteTexture(b.tz); } };
  function sube(o, m, p, k0) {
    const va = g.createVertexArray(), b1 = g.createBuffer(), b2 = g.createBuffer(), bi = g.createBuffer(); g.bindVertexArray(va); g.bindBuffer(g.ARRAY_BUFFER, b1); g.bufferData(g.ARRAY_BUFFER, m.P, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 16, 0); g.bindBuffer(g.ARRAY_BUFFER, b2); g.bufferData(g.ARRAY_BUFFER, m.Q, g.STATIC_DRAW); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.BYTE, true, 4, 0); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 1, g.UNSIGNED_BYTE, false, 4, 3); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, bi); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.I, g.STATIC_DRAW); g.bindVertexArray(null);
    const n = m.ce.length / 3, D = new Float32Array(n * 12), r = rng(o.sem), c = ap(o.m, o.pt).map((x) => -x * o.s), F = p.fuerza;
    for (let i = 0; i < n; i++) { const ce = [m.ce[i * 3], m.ce[i * 3 + 1], m.ce[i * 3 + 2]], W = ap(o.m, ce).map((x, j) => x * o.s + c[j]), d = Math.hypot(...W), u = nz(W.map((x) => x / (d + .2) + (r() - .5) * .9)), sp = F * (.45 + .6 * r()) / Math.pow(.40 + d, .55), ar = .2 + .8 * Math.exp(-d * .45); D.set([...ce, 0], i * 4); D.set([0, 1, 2].map((j) => u[j] * sp + o.v[j] * (.4 + .6 * ar)).concat(0), (n + i) * 4); D.set([...nz([r() - .5, r() - .5, r() - .5]), (r() - .5) * 5.2 / (.45 + d * d * .5)], (2 * n + i) * 4); }
    return { va, b1, b2, bi, n: m.I.length, tz: tex(n, 3, g.RGBA32F, g.RGBA, g.FLOAT, D, 0), o };
  }
  function prepara(p) { if (!p || LISTAS.has(p.id)) return LISTAS.get(p && p.id); const x = { B: null, p }; LISTAS.set(p.id, x); x.pr = Promise.all([p.A, p.B].map((o) => taller({ ty: o.ty, pt: o.pt, K: TROZOS[o.ty], sem: o.sem }))).then((m) => { if (LISTAS.get(p.id) !== x) return; x.B = m.map((q, i) => sube(i ? p.B : p.A, q, p)); }).catch((e) => { console.error(e); setTimeout(() => LISTAS.delete(p.id), 3000); });
    if (LISTAS.size > 3) { const k = LISTAS.keys().next().value; suelta(LISTAS.get(k)); LISTAS.delete(k); } return x; }
  const bt = (u, i, t) => { if (u === undefined) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u, i); }; let nf = 0, dAnt = 9;
  // e = estado del director
  const frame = (e) => {
    nf++; const W = L.A.w, H = L.A.h; prepara(e.p); prepara(e.luego); const X = e.p && LISTAS.get(e.p.id), B = X && X.B && e.d !== undefined ? X.B : null; if (!B) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); return false; }
    const p = e.p, E = e.E, f = 1 / Math.tan(e.fov * Math.PI / 360), z = nz(e.ro.map((x, i) => x - e.ta[i])), VP = mul(per(f, W / H, .1, 80), mira(e.ro, z, nz([Math.sin(e.roll), Math.cos(e.roll), 0])));
    const Q = B.map((b) => { const o = b.o, a = o.om * e.tau, col = [0, 1, 2].map((i) => gira(o.m.slice(i * 3, i * 3 + 3), o.k, a)).flat(), c = ap(col, o.pt).map((x, i) => -x * o.s + o.eje[i] + o.w[i] * e.tau); return { b, m: new Float32Array(col), c, s: o.s, ty: o.ty }; });
    const luz = (u) => { g.uniform3fv(u.ro, e.ro); g.uniform3fv(u.L, O3); g.uniform1f(u.Il, e.Il); g.uniform1f(u.Rl, e.Rl); g.uniform1i(u.N3, 7); g.uniform1i(u.SM, 6); };
    const pinta = (a, d, vp, som, np) => { lista(a); lista(d); g.useProgram(a.p); const u = a.u; g.uniformMatrix4fv(u.VP, false, vp); g.uniform1f(u.E, E); if (!som) luz(u); for (const x of Q) { g.uniformMatrix3fv(u.M, false, x.m); g.uniform3fv(u.c, x.c); g.uniform1f(u.s, x.s); bt(u.TZ, 0, x.b.tz); if (!som) { g.uniform1f(u.TY, x.ty); g.uniform1f(u.pol, 1); } g.bindVertexArray(x.b.va); g.drawElements(g.TRIANGLES, x.b.n, g.UNSIGNED_INT, 0); }
      if (E > .02) { g.useProgram(d.p); const v = d.u; g.uniformMatrix4fv(v.VP, false, vp); g.uniform1f(v.E, E); g.uniform1f(v.semi, p.A.sem % 9000); g.uniform1f(v.fz, p.fuerza / 1.5); g.uniform3fv(v.vA, p.A.v); g.uniform3fv(v.vB, p.B.v); g.uniform3fv(v.oA, p.A.eje); g.uniform3fv(v.oB, p.B.eje); if (!som) { luz(v); g.uniform1f(v.TY, 0); g.uniform1f(v.pol, 0); } g.bindVertexArray(vac); g.drawArraysInstanced(g.TRIANGLES, 0, 3, np); } };
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D_ARRAY, null); g.viewport(0, 0, SR, SR);
    // en los golpes se rehacen las seis caras; el resto del tiempo todo va despacio y basta con tres por fotograma
    const vivo = Math.abs(e.d - dAnt) > .2 || (e.d > -.1 && e.d < .9) || e.d > p.dura; dAnt = e.d; VS.forEach((v, i) => { if (!vivo && !frame.todo && (i + nf) % 2) return; g.bindFramebuffer(g.FRAMEBUFFER, sf[i]); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT); pinta(PS, PQ, v, true, 14000); }); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D_ARRAY, sm);
    g.bindFramebuffer(g.FRAMEBUFFER, L.M.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); pinta(PT, PP, VP, false, NP);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, L.M.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, L.A.f); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST); g.disable(g.DEPTH_TEST); g.bindVertexArray(vac);
    const pasa = (o, d, fn) => { lista(o); g.bindFramebuffer(g.FRAMEBUFFER, d ? d.f : null); g.viewport(0, 0, d ? d.w : W, d ? d.h : H); g.useProgram(o.p); fn(o.u); g.drawArrays(g.TRIANGLES, 0, 3); }, des = (a, b, s) => { pasa(PG, b, (u) => { bt(u.A, 0, a.t); g.uniform2f(u.d, 1 / a.w, 0); g.uniform1f(u.sg, s); }); pasa(PG, a, (u) => { bt(u.A, 0, b.t); g.uniform2f(u.d, 0, 1 / a.h); g.uniform1f(u.sg, s); }); }, baj = (a, b, um) => pasa(PB, b, (u) => { bt(u.A, 0, a.t); g.uniform2f(u.d, .5 / b.w, .5 / b.h); g.uniform1f(u.um, um); });
    pasa(PV, L.V, (u) => { bt(u.Z, 0, L.A.d); g.uniformMatrix4fv(u.IV, false, inv(VP)); g.uniform3fv(u.ro, e.ro); g.uniform3fv(u.L, O3); g.uniform1f(u.Iv, e.Iv); g.uniform1f(u.ti, e.ti % 900); g.uniform1i(u.SM, 6); g.uniform1i(u.N3, 7); }); const k = Math.min(W, H) / 1080; des(L.V, L.V2, Math.max(.8, 1.6 * k));
    baj(L.A, L.B1, .5); des(L.B1, L.C1, Math.max(.8, 3 * k)); baj(L.B1, L.B2, 0); des(L.B2, L.C2, Math.max(.8, 7 * k)); baj(L.B2, L.B3, 0); des(L.B3, L.C3, Math.max(.8, 7 * k));
    pasa(PF, null, (u) => { bt(u.A, 0, L.A.t); bt(u.V, 1, L.V.t); bt(u.B1, 2, L.B1.t); bt(u.B2, 3, L.B2.t); bt(u.B3, 4, L.B3.t); g.uniform3fv(u.Kv, [.82, .92, 1.08]); g.uniform1f(u.ti, (e.ti * 7.13) % 1); g.uniform1f(u.ex, 1); }); return true;
  };
  return { canvas, frame, resize, listo, prepara, lista: (p) => !!(p && LISTAS.get(p.id) && LISTAS.get(p.id).B), gl: g };
}
