// VØID_LOOM · CORTEX — imagen.js
// La luz de cada plano está calculada antes (tools/luz.c) y guardada por capas: 17 láminas, 5 cables y 3 focos.
// Aquí se enciende cada capa. Las láminas son planos reales: cada una se proyecta con la cámara de verdad, así que
// se mueven, vibran y se separan en tres dimensiones sin perder la calidad del cálculo.
const X0 = [...Array(17)].map((_, i) => -120 + 15 * i);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const marco = (e, a) => { const f = nrm(sub(a, e)), r = nrm(cross(f, [0, 0, 1])); return { e, f, r, u: cross(r, f) }; };
const HD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2D;in vec2 q;out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
const VS = `#version 300 es
in vec2 a;out vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0,1);}`;
const F_LUZ = HD + `
uniform sampler2DArray uA;uniform sampler2D uZ;uniform float uS[25];uniform float uX[17];uniform vec3 uC[68];uniform vec3 uL[8];uniform float uV[5];
uniform vec3 uE,uF,uR,uU,uEb,uFb,uRb,uUb;uniform vec4 uP;uniform vec2 uSh;uniform float uT,uG,uFire[17];uniform vec4 uW[6];uniform vec4 uWc[6];uniform vec2 uWk[6];uniform int uNW;
vec2 pr(vec3 P){vec3 w=P-uEb;float z=dot(w,uFb);z=abs(z)<.01?.01:z;vec2 s=vec2(dot(w,uRb),dot(w,uUb))/z/uP.z;return vec2(.5+.5*s.x/uP.w,.5-.5*s.y);}
float bord(vec2 u){vec2 b=smoothstep(vec2(0.),vec2(.03),u)*smoothstep(vec2(0.),vec2(.03),1.-u);return b.x*b.y;}
float capa(int i,vec2 u){vec3 t=texture(uA,vec3(u,float(i/3))).rgb;float v=t[i%3];return v*v*uS[i];}
void main(){vec2 p=q*2.-1.;
 if(uG>.01){float b=floor(q.y*46.+h1(vec2(floor(uT*24.),3.))*9.);float g=h1(vec2(b,floor(uT*24.)));p.x+=(g>.80?(h1(vec2(b,9.))-.5)*.5*uG:0.);}
 vec3 d=normalize(uF+uR*(p.x*uP.x*uP.y+uSh.x)+uU*(p.y*uP.x+uSh.y));float df=dot(d,uFb);vec3 c=vec3(0);
 // máquina: cables y focos, con su profundidad
 vec3 P=uE+d*(330./max(df,.05));vec2 u=pr(P);for(int k=0;k<3;k++){float z=texture(uZ,clamp(u,0.,1.)).r;u=pr(uE+d*(z/max(df,.05)));}
 float bo=bord(u);if(bo>0.){float rr=length((u-.5)*vec2(uP.w,1.));
  for(int k=0;k<5;k++){vec2 w=u+vec2(sin(u.y*24.+uT*83.),cos(u.x*22.+uT*71.))*uV[k]*.0016;float fl=.62+.55*pow(.5+.5*sin(rr*34.+uT*(5.+float(k))+float(k)*2.),3.);c+=capa(17+k,w)*uL[k]*fl*bo;}
  c+=(capa(22,u)*uL[5]+capa(23,u)*uL[6]+capa(24,u)*uL[7])*bo;}
 float tc=dot(vec3(0.,-14.,8.)-uE,uFb)/max(df,.05);
 for(int i=0;i<17;i++){float x0=-120.+15.*float(i),X=uX[i],w=smoothstep(26.,150.,abs(x0-uEb.x));float t=(X-uE.x)/(abs(d.x)<1e-5?1e-5:d.x);vec3 A=uE+d*t,B=uE+d*tc;A.x=x0;vec3 Bb=B;Bb.x-=X-x0;
  vec2 ua=pr(A),ub=pr(Bb);vec2 uu=mix(ub,ua,w);float b=bord(uu);if(b<=0.)continue;float v=capa(i,uu)*b;if(v<.0004)continue;vec3 Q=mix(vec3(x0,B.yz),A,w);
  float s=clamp((66.-Q.y)/164.,0.,1.);vec3 k0=uC[i*4],k1=uC[i*4+1],k2=uC[i*4+2],k3=uC[i*4+3];vec3 col=s<.3?mix(k0,k1,s/.3):s<.62?mix(k1,k2,(s-.3)/.32):mix(k2,k3,(s-.62)/.38);
  vec3 hu=col/max(.02,max(col.r,max(col.g,col.b)));
  // neuronas: puntos que disparan sobre los pliegues, al ritmo del EEG de esa media hora
  if(uFire[i]>.01&&abs(Q.y)<130.&&abs(Q.z)<100.){vec2 g=Q.yz*.42+float(i)*7.3;vec2 ce=floor(g),f=fract(g)-.5;float ti=uT*3.+h1(ce)*17.;float on=step(1.-.10*uFire[i],h1(ce+floor(ti)*.37));col+=(col*2.+vec3(.55))*on*exp(-dot(f,f)*16.)*exp(-fract(ti)*3.5)*7.*uFire[i];}
  for(int n=0;n<6;n++){if(n>=uNW)break;float D=length((vec3(X,Q.yz)-uW[n].xyz)*vec3(uWk[n].y,1.,1.));float e=(D-uW[n].w)/uWk[n].x;e=e>0.?e*2.6:e;e=exp(-e*e);float am=max(uWc[n].r,max(uWc[n].g,uWc[n].b));col+=hu*e*am*.85+uWc[n].rgb*e*.30;}
  c+=v*col;}
 o=vec4(c*1.75,1.);}`;
const F_BL = HD + `uniform sampler2D uI;uniform vec2 uD;void main(){vec3 c=texture(uI,q).rgb*.1964;c+=(texture(uI,q+uD*1.411).rgb+texture(uI,q-uD*1.411).rgb)*.2969;c+=(texture(uI,q+uD*3.294).rgb+texture(uI,q-uD*3.294).rgb)*.0945;c+=(texture(uI,q+uD*5.176).rgb+texture(uI,q-uD*5.176).rgb)*.0104;o=vec4(c,1.);}`;
const F_FIN = HD + `uniform sampler2D uI,uB,uB2,uB3;uniform float uT,uAb,uFd,uNi;uniform vec2 uRes;
// la luz se calcula a su resolución y se amplía aquí: Catmull-Rom (9 lecturas) y enfoque que respeta los bordes
vec3 cr(vec2 u){vec2 s=vec2(textureSize(uI,0)),p=u*s,c=floor(p-.5)+.5,f=p-c;vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),g=f*(.5+f*(2.-1.5*f)),h=f*f*(-.5+.5*f),m=b+g,o=g/m;vec2 A=(c-1.)/s,B=(c+o)/s,D=(c+2.)/s;
 return max(vec3(0),texture(uI,vec2(B.x,A.y)).rgb*m.x*a.y+texture(uI,vec2(A.x,B.y)).rgb*a.x*m.y+texture(uI,B).rgb*m.x*m.y+texture(uI,vec2(D.x,B.y)).rgb*h.x*m.y+texture(uI,vec2(B.x,D.y)).rgb*m.x*h.y)/(m.x*m.y+m.x*(a.y+h.y)+m.y*(a.x+h.x));}
vec3 nit(vec2 u){vec2 e=1./vec2(textureSize(uI,0));vec3 c=cr(u),n=texture(uI,u+vec2(0,e.y)).rgb,s=texture(uI,u-vec2(0,e.y)).rgb,w=texture(uI,u-vec2(e.x,0)).rgb,x=texture(uI,u+vec2(e.x,0)).rgb;vec3 lo=min(c,min(min(n,s),min(w,x))),hi=max(c,max(max(n,s),max(w,x)));return clamp(c+(c-.25*(n+s+w+x))*uNi,lo*.7,hi*1.15);}
vec3 ac(vec3 x){return x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);}
void main(){vec2 d=q-.5;vec3 c=nit(q);if(uAb>.0002)c.rb=vec2(texture(uI,q+d*uAb).r,texture(uI,q-d*uAb).b)*min(1.,uAb*400.)+c.rb*(1.-min(1.,uAb*400.));{float l=dot(c,vec3(.30,.48,.22));c=max(vec3(0),mix(vec3(l),c,1.42));}c=c*.84+texture(uB,q).rgb*.10+texture(uB2,q).rgb*.10+texture(uB3,q).rgb*.10;
 vec3 y=ac(max(c,0.));float m=dot(y,vec3(.3333));y=m+(y-m)*1.15;y*=1.-.34*dot(d*vec2(1.7,1.5),d*vec2(1.7,1.5));y=pow(clamp(y*uFd,0.,1.),vec3(.4545));o=vec4(y+(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.013,1.);}`;

// paquete: [largo de cabecera][índice JSON][datos]
export const abre = (b) => { const n = new DataView(b).getUint32(0, true), I = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); const f = (k) => b.slice(4 + n + I[k][0], 4 + n + I[k][0] + I[k][1]); f.tiene = (k) => k in I; return f; };
export async function crearImagen(cv, base = '') {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!new URLSearchParams(location.search).get('render') });
  if (!gl) throw Error('webgl2 no disponible');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error('shader ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('shader ' + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const PL = prog(F_LUZ), PB = prog(F_BL), PF = prog(F_FIN);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const [CAM, N2, sil] = await Promise.all([fetch(base + 'luz.json').then((r) => r.json()), fetch(base + 'noche3.json').then((r) => r.json()), fetch(base + 'silueta.bin').then((r) => r.arrayBuffer())]);
  const SIL = new Uint8Array(sil), dentro = (i, y, z) => { const a = Math.round((y + 112) / 4), b = Math.round((z + 72) / 4); if (a < 0 || b < 0 || a > 47 || b > 39) return false; const n = (i * 40 + b) * 48 + a; return !!(SIL[n >> 3] & (128 >> (n & 7))); };
  // ---- planos: tres en memoria de vídeo como mucho; el resto espera comprimido
  const PLN = {}, orden = [], MOVIL = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)), LADO = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), +(new URLSearchParams(location.search).get('lado')) || (MOVIL ? 1920 : 2560)), MAXP = MOVIL ? 3 : 4;
  const cargar = (k) => {
    if (!CAM[k]) return Promise.reject(Error('plano ' + k));
    if (PLN[k]) { orden.splice(orden.indexOf(k), 1); orden.push(k); return PLN[k].lista; }
    const S = { k, ok: false, ...CAM[k] }; PLN[k] = S; orden.push(k); S.m = marco(S.e, S.a); const ek = Math.min(1, LADO / Math.max(S.w, S.h)), rw = Math.round(S.w * ek), rh = Math.round(S.h * ek); let tw, th;
    S.lista = (async () => {
      const D = abre(await fetch(base + `luz/${k}.bin`).then((r) => { if (!r.ok) throw Error('luz ' + k); return r.arrayBuffer(); })), z = D('z.bin'), c = D('c.bin');
      const im = await Promise.all([...Array(9)].map((_, j) => createImageBitmap(new Blob([D(j + '.jpg')], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(ek < 1 ? { resizeWidth: rw, resizeHeight: rh, resizeQuality: 'high' } : {}) })));
      tw = im[0].width; th = im[0].height; S.cab = new Uint8Array(c); S.tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, S.tx); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB8, tw, th, 9);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.CLAMP_TO_EDGE);
      for (let j = 0; j < 9; j++) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, S.tx); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, j, tw, th, 1, gl.RGB, gl.UNSIGNED_BYTE, im[j]); im[j].close(); if (!parado) await new Promise((r) => setTimeout(r, 12)); }   // una capa por fotograma: sin tirón
      S.zt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, S.zt); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, S.w >> 2, S.h >> 2, 0, gl.RED, gl.HALF_FLOAT, new Uint16Array(z)); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      S.ok = true;
      while (orden.filter((x) => PLN[x].ok).length > MAXP) { const v = orden.find((x) => PLN[x].ok && x !== act && x !== k); if (!v) break; gl.deleteTexture(PLN[v].tx); gl.deleteTexture(PLN[v].zt); delete PLN[v]; orden.splice(orden.indexOf(v), 1); }
      return S;
    })(); S.lista.catch((e) => { console.warn('plano', k, e); delete PLN[k]; orden.splice(orden.indexOf(k), 1); }); return S.lista;
  };
  let act = null, W = 0, H = 0, CW = 0, CH = 0, fb = [], parado = false, cur = null;
  const mk = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); w = Math.max(2, w | 0); h = Math.max(2, h | 0); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const resize = (w, h, cw = w, ch = h) => { if (cw !== CW || ch !== CH) { CW = cw; CH = ch; cv.width = cw; cv.height = ch; } if (w === W && h === H) return; W = w; H = h; fb.forEach((f) => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }); fb = [mk(w, h), mk(w >> 2, h >> 2), mk(w >> 2, h >> 2), mk(w >> 3, h >> 3), mk(w >> 3, h >> 3), mk(w >> 5, h >> 5), mk(w >> 5, h >> 5)]; };
  const usa = (P, f) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : CW, f ? f.h : CH); };
  const tex = (P, n, i, t, ty = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(ty, t); gl.uniform1i(P.u[n], i); };
  const fuera = 1.0;
  function camara(S, mv) {                                         // cámara viva alrededor de la calculada
    const a = W / H, ab = S.w / S.h; let fov = S.vis; if (a < ab) fov = Math.min(S.fov * .985, S.vis * Math.max(1, Math.min(1.12, (ab / a) ** .5))); else fov = Math.min(S.vis, S.fov * ab / a * .985); fov *= mv.zoom * fuera;
    const e = add(add(add(S.e, S.m.r, mv.x), S.m.u, mv.y), S.m.f, mv.z), t = add(add(S.a, S.m.r, mv.x * .55), S.m.u, mv.y * .55); const c = { ...marco(e, t), a, ab }, q = mv.enc; let sx = 0, sy = 0;
    if (q) { fov *= q.z; const g = q.g || 0, C = Math.cos(g), N = Math.sin(g), r = c.r, u = c.u; c.r = [0, 1, 2].map((i) => (r[i] * C + u[i] * N) * (q.m ? -1 : 1)); c.u = [0, 1, 2].map((i) => u[i] * C - r[i] * N);
      const co = Math.abs(C) + Math.abs(N) * a, mx = Math.max(0, S.fov * ab - fov * a * co) * .9, my = Math.max(0, S.fov - fov * co) * .9; sx = q.x * mx; sy = q.y * my; }
    return Object.assign(c, { fov, sx, sy });
  }
  function frame(t, E) {                                           // E: estado de luz (instrumento.js)
    const S = PLN[E.plano] && PLN[E.plano].ok ? PLN[E.plano] : PLN[act]; if (!S || !S.ok) return; act = S.k; const c = cur = camara(S, E.cam); cur.S = S;
    usa(PL, fb[0]); const u = PL.u; tex(PL, 'uA', 0, S.tx, gl.TEXTURE_2D_ARRAY); tex(PL, 'uZ', 1, S.zt); gl.uniform1fv(u.uS, S.s); gl.uniform1fv(u.uX, E.X); gl.uniform3fv(u.uC, E.C); gl.uniform3fv(u.uL, E.L); gl.uniform1fv(u.uV, E.V); gl.uniform1fv(u.uFire, E.fire);
    for (const [n, v] of [['uE', c.e], ['uF', c.f], ['uR', c.r], ['uU', c.u], ['uEb', S.e], ['uFb', S.m.f], ['uRb', S.m.r], ['uUb', S.m.u]]) gl.uniform3fv(u[n], v);
    gl.uniform4f(u.uP, c.fov, c.a, S.fov, c.ab); gl.uniform2f(u.uSh, c.sx, c.sy); gl.uniform1f(u.uT, t % 1000); gl.uniform1f(u.uG, E.glitch); gl.uniform4fv(u.uW, E.W); gl.uniform4fv(u.uWc, E.Wc); gl.uniform2fv(u.uWk, E.Wk); gl.uniform1i(u.uNW, E.nW); gl.drawArrays(gl.TRIANGLES, 0, 3);
    let src = fb[0]; for (const [a, b] of [[1, 2], [3, 4], [5, 6]]) for (const [de, ha, dx, dy] of [[src, fb[b], 1, 0], [fb[b], fb[a], 0, 1], [fb[a], fb[b], 1, 0], [fb[b], fb[a], 0, 1]]) { usa(PB, ha); tex(PB, 'uI', 0, de.t); const k = de === src ? 1.2 : 1.6; gl.uniform2f(PB.u.uD, dx * k / ha.w, dy * k / ha.h); gl.drawArrays(gl.TRIANGLES, 0, 3); src = fb[a]; }
    usa(PF, null); tex(PF, 'uI', 0, fb[0].t); tex(PF, 'uB', 1, fb[1].t); tex(PF, 'uB2', 2, fb[3].t); tex(PF, 'uB3', 3, fb[5].t); gl.uniform1f(PF.u.uT, t % 100); gl.uniform1f(PF.u.uNi, .55); gl.uniform1f(PF.u.uAb, .010 * E.golpe); gl.uniform1f(PF.u.uFd, E.fundido); gl.uniform2f(PF.u.uRes, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // ---- dónde toca la mano: x,y de 0 a 1 -> lámina, altura (0–4) y punto real del cerebro
  const pantalla = (P, c = cur) => { const w = sub(P, c.e), z = dot(w, c.f); return [.5 + .5 * (dot(w, c.r) / z - c.sx) / c.fov / c.a, .5 - .5 * (dot(w, c.u) / z - c.sy) / c.fov]; };
  function tocar(x, y) {
    if (!cur) return null; const c = cur, S = c.S, px = (x * 2 - 1) * c.a, py = 1 - y * 2, A = pantalla([-120, -14, 10]), B = pantalla([120, -14, 10]), ax = (B[0] - A[0]) * c.a, ay = B[1] - A[1], l2 = ax * ax + ay * ay;
    const s = (((x - A[0]) * c.a) * ax + (y - A[1]) * ay) / l2, or = ((x - A[0]) * c.a * -ay + (y - A[1]) * ax) / Math.sqrt(l2), i = Math.max(0, Math.min(16, Math.round((l2 < .06 ? (x - pantalla([0, -110, 10])[0]) / ((pantalla([0, 82, 10])[0] - pantalla([0, -110, 10])[0]) || 1) : s) * 16)));   // de perfil las láminas se tapan: manda la posición de lado a lado
    const d = nrm(add(add(c.f, c.r, px * c.fov + c.sx), c.u, py * c.fov + c.sy)), tt = (X0[i] - c.e[0]) / (Math.abs(d[0]) < 1e-4 ? 1e-4 : d[0]); let P = add(c.e, d, tt);
    if (tt < 0 || Math.abs(P[1] + 14) > 110 || Math.abs(P[2] - 8) > 90) { const tc = dot(sub([0, -14, 8], c.e), S.m.f) / dot(d, S.m.f); P = add(c.e, d, tc); P[0] = X0[i]; }
    let en = dentro(i, P[1], P[2]); if (!en) for (let j = 1; j < 4 && !en; j++) en = dentro(Math.max(0, i - j), P[1], P[2]) || dentro(Math.min(16, i + j), P[1], P[2]);
    P[1] = Math.max(-95, Math.min(65, P[1])); P[2] = Math.max(-55, Math.min(75, P[2]));
    const T = pantalla([X0[i], -14, 72]), Bj = pantalla([X0[i], -14, -52]), alto = Math.max(.08, Math.abs(T[1] - Bj[1]) + .5 * Math.abs(T[0] - Bj[0]) * c.a), h = Math.max(0, Math.min(4, Math.floor((or * Math.sign(ax || 1) / alto + .5) * 5)));
    const w = sub(add(c.e, d, 330), S.e), z = dot(w, S.m.f), u = .5 + .5 * dot(w, S.m.r) / z / S.fov / (S.w / S.h), v = .5 - .5 * dot(w, S.m.u) / z / S.fov, cw = S.w >> 3, ch = S.h >> 3; const cb = u > 0 && v > 0 && u < 1 && v < 1 ? S.cab[Math.floor(v * ch) * cw + Math.floor(u * cw)] - 1 : -1;
    return { i, h, P, dentro: en, cable: en ? -1 : cb };
  }
  return { gl, frame, resize, cargar, listo: (k) => !!(PLN[k] && PLN[k].ok), tocar, pantalla, N2, CAM, set parado(v) { parado = v; }, get plano() { return act; } };
}
