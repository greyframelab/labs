// VØID_LOOM · NEAR MISS — el CAMPO. Dibuja las parejas y la luz que las separa. Cada objeto se traza en su rectángulo de pantalla, de lejos a cerca.
import { BASE, OBJ } from './formas.js';
export const RADIO = [5.6, 6.1, 2.7, 2.9, 2.75, 3.6, 4.3, 2.3, 2.6, 3.4, 2.9, 2.6, 2.6, 3.3];
const VQ = `#version 300 es
uniform vec4 R;out vec2 q;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);q=mix(R.xy,R.zw,p);gl_Position=vec4(q,0.,1.);}`;
const VF = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const CAB = `#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 O;
uniform vec3 ro,fw,rt,up,sun,t0,t1;uniform float ff,asp,px,Ig,bl,sI,amb,zk;
const float LEJOS=300.;vec3 rayo(){return normalize(fw*ff+rt*q.x*asp+up*q.y);}
vec3 haz(vec3 o,vec3 d,float tm,out float th){vec3 u=t1-t0;float L=length(u);u/=L;vec3 w=o-t0;float b=dot(d,u),dd=dot(d,w),e=dot(u,w),s=clamp((e-b*dd)/(1.-b*b+1e-6),0.,L),t=max(0.,s*b-dd);th=t;if(t>tm)return vec3(0);
 vec3 p=o+d*t-t0-u*s;float r2=dot(p,p),cr=max(.0045,.42*px*t*.75),core=exp(-r2/(cr*cr))*46.*min(1.,.0045/cr*2.6),h=.0022/(r2+.0016)*exp(-r2*14.);return vec3(core+h*.75,core+h*.88,core*1.02+h*1.05);}
`;
const cuerpo = (t) => CAB + `#define TY ${t}\n` + BASE + OBJ[t] + `
uniform vec3 c;uniform float s,B;uniform mat3 M;
vec3 loc(vec3 p){return M*(p-c)/s;}
float map(vec3 p,out int m){return obj(loc(p),m)*s*.9;}
float mapa(vec3 p){int m;return map(p,m);}
vec3 grad(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*mapa(p+k.xyy*e)+k.yyx*mapa(p+k.yyx*e)+k.yxy*mapa(p+k.yxy*e)+k.xxx*mapa(p+k.xxx*e));}
float libre(vec3 p,vec3 l,float tm,int n){float t=.03*s;for(int i=0;i<n;i++){float h=mapa(p+l*t);if(h<.0015)return 0.;t+=max(h,.012*s);if(t>tm)break;}return 1.;}
vec3 plato(vec3 d,float r){float w=.10+r*.5;float a=exp(-pow((d.y-.55+.25*d.x)/w,2.)),b=exp(-pow((d.x+.75)/w,2.))*.6,k=exp(-pow((d.y+.7)/w,2.))*.12;return (a+b+k)*amb*vec3(.80,.90,1.06);}
float rel(vec3 q,int m){if(m==1)return .050*abs(n3(q*4.2)-.5)+.013*abs(n3(q*11.+vec3(4,7,1))-.5);if(m==3)return .016*n3(q*9.)+.007*n3(q*31.)+.012*cl((n3(q*4.)-.62)*8.);if(m==2)return .0022*n3(q*40.);return .0005*n3(q*20.);}
float ggx(float nh,float r){float a=r*r*r*r;return a/(3.1416*pow(nh*nh*(a-1.)+1.,2.)+1e-6);}
void main(){vec3 d=rayo(),oc=ro-c;float b=dot(oc,d),R=B*s,h2=b*b-dot(oc,oc)+R*R;if(h2<0.)discard;float h=sqrt(h2),t=max(.05,-b-h),tm=-b+h;if(tm<.05)discard;
 float best=1e9,tb=t,x;bool hit=false;for(int i=0;i<84;i++){x=mapa(ro+d*t);float r=x/(px*t);if(r<best){best=r;tb=t;}if(r<.35){hit=true;break;}t+=x;if(t>tm)break;}
 float al=1.;if(!hit){if(best>1.2)discard;t=tb;al=1.-smoothstep(.35,1.2,best);}
 vec3 p=ro+d*t;int m;map(p,m);float e0=max(.003*s,px*t*.7);vec3 ng=grad(p,e0),n=ng,q=loc(p);
 float e=max(.006,px*t/s),fu=smoothstep(.05,.012,px*t/s);if(fu>0.){float h0=rel(q,m);vec3 g=vec3(rel(q+vec3(e,0,0),m)-h0,rel(q+vec3(0,e,0),m)-h0,rel(q+vec3(0,0,e),m)-h0)/e;n=normalize(n-(g*M)*fu);}
 if(dot(n,d)>0.)n=normalize(n-d*1.05*dot(n,d));
 float alb=.12,ru=.4,F0=.35,su=n3(q*3.3)*.6+n3(q*12.)*.4;
 if(m==0){vec3 nl=M*ng;float a=q.x,z=q.z;if(TY==5){a=q.z;z=q.x;}if(TY==2&&abs(nl.y)<.3)a=q.y;if(TY==12||TY==13){if(abs(nl.x)>.6)a=q.y;else if(abs(nl.z)>.6)z=q.y;}
  float P=px*t/s/max(.25,abs(dot(n,d)));vec2 w=vec2(.0049,.0047),cc=abs(fract(vec2(a/.14,z/.155))-.5),dl=(.5-cc)*vec2(.14,.155);vec2 cv2=clamp((w+P*.5-dl)/P,0.,1.)*min(vec2(1),2.*w/P);float gl=max(cv2.x,cv2.y);
  float cv=n3(vec3(floor(a/.14)*3.7,floor(z/.155)*5.3,1.));float fi=abs(fract(z/.026)-.5)>.45&&P<.012?.012:0.;alb=mix(.010+.010*cv+fi,.085,gl);ru=mix(.17+.05*cv,.4,gl);F0=mix(.07,.30,gl);}
 else if(m==1){alb=TY==13?.085:.030;ru=.22;F0=.60;}
 else if(m==2){float w=cl((su-.35)*2.2);alb=.045+.075*w;ru=.32+.2*w;F0=.36;}
 else if(m==3){float so=cl((su-.30)*2.4),st=cl((n3(vec3(q.x*.9,q.yz*7.))-.35)*2.);alb=.018+.085*so*st;ru=.40+.22*(1.-so);F0=.10+.32*so*st;}
 else{alb=.018;ru=.22;F0=.05;}
 if(TY==4){alb*=.42;F0*=.55;}
 float nv=cl(-dot(n,d)),F=F0+(1.-F0)*pow(1.-nv,5.),k1=mapa(p+n*.08*s)/(.08*s),k2=mapa(p+n*.28*s)/(.28*s),ao=cl(.25+.40*k1+.40*k2);vec3 r=reflect(d,n),C=plato(r,ru)*F*ao*.60;
 // la luz del hueco: tres puntos a lo largo de la línea, una sola sombra
 if(Ig>0.){vec3 mid=mix(t0,t1,.5),l0=mid-p;float ld=length(l0);vec3 S=vec3(0);for(int i=0;i<3;i++){vec3 L=mix(t0,t1,(float(i)+.5)/3.)-p;float ds=length(L);L/=ds;float nl=dot(n,L);if(nl<=0.)continue;vec3 hv=normalize(L-d);float D=min(ggx(cl(dot(n,hv)),max(ru,.3)),40.),Fh=.05+.95*pow(1.-cl(dot(hv,L)),5.);float ee=8.5*Ig*bl*nl/(.12+pow(ds,1.62))*(alb*.62+D*(Fh*.155+F0*.02));float f=cl(ds*.10);S+=ee*vec3(.72-.45*f,.85-.35*f,1.08);}
  if(S.z>.0004)C+=min(S/3.,vec3(20))*libre(p+n*.012*s,l0/ld,ld-.05,18);
  float th;vec3 z=haz(p+n*.02,r,LEJOS,th);C+=min(z,vec3(8))*F*Ig*.32*.7;}
 float nl=dot(n,sun);if(nl>0.&&sI>0.){float sh=libre(p+n*.014*s,sun,B*s*1.6,26);if(sh>0.){vec3 hv=normalize(sun-d);float D=min(ggx(cl(dot(n,hv)),ru),11.),Fh=F0+(1.-F0)*pow(1.-cl(dot(hv,sun)),5.);C+=sI*nl*(alb+D*Fh*.16)*vec3(.95,.98,1.03);}}
 C+=vec3(.10,.14,.22)*amb*(alb+.02)*.75*(.85+.5*n.y)*ao;
 gl_FragDepth=min(.9999,t/LEJOS);O=vec4(min(C,vec3(24))*zk*al,al);}`;
const HAZ = CAB + `uniform float hueco;void main(){vec3 d=rayo();float th;vec3 z=haz(ro,d,LEJOS,th)*Ig*.32;vec3 u=t1-t0;float L=length(u);u/=L;vec3 w=ro+d*th-t0;float s=clamp(dot(w,u),0.,L),r2=dot(w-u*s,w-u*s);
 float g=Ig*bl*.0042*exp(-r2*1.3)/(r2+.22);z+=g*vec3(.42,.60,1.0);gl_FragDepth=min(.9999,th/LEJOS);O=vec4(z*zk,0.);}`;
const BAJA = `#version 300 es
precision highp float;in vec2 uv;out vec4 O;uniform sampler2D A;uniform vec2 d;uniform float um;void main(){vec4 s=vec4(0);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)s+=min(texture(A,uv+vec2(x,y)*d),vec4(60));s*=.25;if(um>0.){s*=1.35;s=max(s-um,0.);s=s/(1.+s*.08);}O=s;}`;
const DESE = `#version 300 es
precision highp float;in vec2 uv;out vec4 O;uniform sampler2D A;uniform vec2 d;uniform float sg;void main(){vec4 s=texture(A,uv);float w=1.;for(int i=1;i<=9;i++){float x=float(i)*sg/3.6,g=exp(-.5*x*x/(sg*sg));s+=(texture(A,uv+d*x)+texture(A,uv-d*x))*g;w+=2.*g;}O=s/w;}`;
const FIN = `#version 300 es
precision highp float;in vec2 uv;out vec4 O;uniform sampler2D A,B1,B2,B3;uniform vec2 res;uniform float ti;
float g(vec2 p){p=fract(p*vec2(.1031,.1030)+ti);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*77.);}
void main(){vec3 a=max(min(texture(A,uv).rgb,vec3(60))*1.35-vec3(.0035,.004,.006),0.);a+=texture(B1,uv).rgb*.14*vec3(.92,.96,1.)+texture(B2,uv).rgb*.042*vec3(.40,.64,1.)+texture(B3,uv).rgb*.026*vec3(.18,.40,1.);
 a=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14);a=pow(clamp(a,0.,1.),vec3(1./2.2));vec2 v=uv-.5;a*=1.-.55*dot(v,v);a+=(g(gl_FragCoord.xy)+g(gl_FragCoord.xy+17.3)-1.)*.012*(1.-a*.8);O=vec4(a,1);}`;
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function crearCampo({ canvas, w, h, alPaso }) {
  const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); if (!g) throw new Error('sin WebGL2');
  if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) throw new Error('sin buffers de color en coma flotante'); g.getExtension('OES_texture_float_linear');
  const par = g.getExtension('KHR_parallel_shader_compile');
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; };
  const prog = (v, f) => { const p = g.createProgram(), a = sh(g.VERTEX_SHADER, v), b = sh(g.FRAGMENT_SHADER, f); g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); return { p, a, b, u: null }; };
  const lista = (o) => { if (o.u) return o; if (!g.getProgramParameter(o.p, g.LINK_STATUS)) throw new Error((g.getShaderInfoLog(o.a) || '') + (g.getShaderInfoLog(o.b) || '') + (g.getProgramInfoLog(o.p) || 'enlace')); o.u = {}; const n = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(o.p, i); o.u[a.name] = g.getUniformLocation(o.p, a.name); } return o; };
  // las 14 formas se compilan en segundo plano: la que aún no está lista no se dibuja, y nada se bloquea
  const cu = OBJ.map((_, i) => prog(VQ, cuerpo(i))), P = { haz: prog(VQ, HAZ), baja: prog(VF, BAJA), dese: prog(VF, DESE), fin: prog(VF, FIN) }; let hechas = 0;
  const lee = (i) => { const o = cu[i]; if (o.u) return o; if (par && !g.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) return null; lista(o); hechas++; alPaso && alPaso(hechas); return o; };
  const listo = async () => { for (let i = 0; i < 14; i++) while (!lee(i)) await new Promise((r) => setTimeout(r, 30)); return true; };
  // ruido 3D, el mismo hash que la película
  { const N = 32, d = new Float32Array(N * N * N); for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let q = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) >>> 0; q = Math.imul(q ^ (q >>> 13), 1274126177) >>> 0; q ^= q >>> 16; d[(z * N + y) * N + x] = (q & 0xffff) / 65535; }
    const t = g.createTexture(); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_3D, t); g.texImage3D(g.TEXTURE_3D, 0, g.R16F, N, N, N, 0, g.RED, g.FLOAT, d); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_3D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, k, g.REPEAT); }
  const vao = g.createVertexArray(); g.bindVertexArray(vao); let L = null;
  const lienzo = (w, h, prof) => { const t = g.createTexture(), f = g.createFramebuffer(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); let r = null; if (prof) { r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); } return { t, f, r, w, h }; };
  function resize(W, H) { if (L && L.a.w === W && L.a.h === H) return; if (L) for (const x of Object.values(L)) { g.deleteTexture(x.t); g.deleteFramebuffer(x.f); x.r && g.deleteRenderbuffer(x.r); } canvas.width = W; canvas.height = H; const q = (k) => [Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k))]; L = { a: lienzo(W, H, true), b1: lienzo(...q(4)), c1: lienzo(...q(4)), b2: lienzo(...q(8)), c2: lienzo(...q(8)), b3: lienzo(...q(16)), c3: lienzo(...q(16)) }; }
  resize(w, h);
  const tex = (u, i, t) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u, i); };
  // e = { ro, ta, roll, fov, sun, P: [{ of, t: [a, b], c: [{ ty, s, c, m }…], Ig, bl, sI, amb, lum }], ti }
  function frame(e) {
    const W = L.a.w, H = L.a.h, asp = W / H, fw = nz(e.ta.map((x, i) => x - e.ro[i])), rt = nz(cr(fw, [Math.sin(e.roll), Math.cos(e.roll), 0])), up = cr(rt, fw), ff = 1 / Math.tan(e.fov * Math.PI / 360), px = 2 / (H * ff);
    g.bindFramebuffer(g.FRAMEBUFFER, L.a.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.enable(g.BLEND);
    const com = (o, z) => { const u = o.u; g.useProgram(o.p); g.uniform3fv(u.ro, e.ro); g.uniform3fv(u.fw, fw); g.uniform3fv(u.rt, rt); g.uniform3fv(u.up, up); u.sun && g.uniform3fv(u.sun, e.sun); g.uniform3fv(u.t0, z.t[0]); g.uniform3fv(u.t1, z.t[1]); g.uniform1f(u.ff, ff); g.uniform1f(u.asp, asp); g.uniform1f(u.px, px); g.uniform1f(u.Ig, z.Ig); g.uniform1f(u.bl, z.bl); u.sI && g.uniform1f(u.sI, z.sI); u.amb && g.uniform1f(u.amb, z.amb); g.uniform1f(u.zk, z.zk); };
    const caja = (pts) => { let a = [9, 9, -9, -9]; for (const [p, R] of pts) { const v = p.map((x, i) => x - e.ro[i]), zz = dt(v, fw); if (zz < R + .15) { if (zz < -R) continue; return [-1, -1, 1, 1]; } const x = dt(v, rt) * ff / zz / asp, y = dt(v, up) * ff / zz, k = R * ff / Math.sqrt(zz * zz - R * R); a = [Math.min(a[0], x - k / asp), Math.min(a[1], y - k), Math.max(a[2], x + k / asp), Math.max(a[3], y + k)]; } return [Math.max(-1, a[0]), Math.max(-1, a[1]), Math.min(1, a[2]), Math.min(1, a[3])]; };
    const O = e.P.filter((z) => z.lum > .004).map((z) => { const v = z.of.map((x, i) => x - e.ro[i]); return [Math.hypot(...v), z]; }).sort((a, b) => b[0] - a[0]);
    for (const [D, z] of O) { z.zk = z.lum * Math.exp(-.016 * D);
      if (z.sI + z.Ig + z.amb > .002) { g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const Q = z.c.map((b) => [Math.hypot(...b.c.map((x, i) => x - e.ro[i])), b]).sort((a, b) => b[0] - a[0]);
        for (const [, b] of Q) { const B = RADIO[b.ty], r = caja([[b.c, B * b.s]]); if (r[2] <= r[0] || r[3] <= r[1]) continue; const o = lee(b.ty); if (!o) continue; com(o, z); const u = o.u; g.uniform4fv(u.R, r); g.uniform3fv(u.c, b.c); g.uniform1f(u.s, b.s); g.uniform1f(u.B, B); g.uniformMatrix3fv(u.M, false, b.m); u.N3 && g.uniform1i(u.N3, 7); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }
      if (z.Ig > 0) { const o = lista(P.haz), r = caja([[z.t[0], 1.7], [z.t[1], 1.7]]); if (r[2] > r[0] && r[3] > r[1]) { com(o, z); g.depthMask(false); g.blendFunc(g.ONE, g.ONE); g.uniform4fv(o.u.R, r); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.depthMask(true); } } }
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
    const pasa = (o, d, f) => { lista(o); g.bindFramebuffer(g.FRAMEBUFFER, d ? d.f : null); g.viewport(0, 0, d ? d.w : W, d ? d.h : H); g.useProgram(o.p); f(o.u); g.drawArrays(g.TRIANGLES, 0, 3); };
    const baja = (a, d, um) => pasa(P.baja, d, (u) => { tex(u.A, 0, a.t); g.uniform2f(u.d, .5 / d.w, .5 / d.h); g.uniform1f(u.um, um); if (!um) g.uniform1f(u.um, 0); });
    const des = (a, b, sg) => { pasa(P.dese, b, (u) => { tex(u.A, 0, a.t); g.uniform2f(u.d, 1 / a.w, 0); g.uniform1f(u.sg, sg); }); pasa(P.dese, a, (u) => { tex(u.A, 0, b.t); g.uniform2f(u.d, 0, 1 / a.h); g.uniform1f(u.sg, sg); }); };
    const k = H / 1080; baja(L.a, L.b1, .55); des(L.b1, L.c1, Math.max(.8, 3 * k)); baja(L.b1, L.b2, 0); des(L.b2, L.c2, Math.max(.8, 6 * k)); baja(L.b2, L.b3, 0); des(L.b3, L.c3, Math.max(.8, 11 * k));
    pasa(P.fin, null, (u) => { tex(u.A, 0, L.a.t); tex(u.B1, 1, L.b1.t); tex(u.B2, 2, L.b2.t); tex(u.B3, 3, L.b3.t); u.res && g.uniform2f(u.res, W, H); g.uniform1f(u.ti, (e.ti * 7.13) % 1); });
  }
  return { canvas, frame, resize, listo, gl: g };
}
