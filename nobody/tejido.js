// VØID_LOOM · NOBODY — el TEJIDO. La luz de cada electrodo se calculó antes, una sola vez, atravesando la carne (tools/). Como la luz se suma, en directo
// solo hay que encender cada una con su disparo: diez capas por plano (ocho electrodos y dos luces de sala) y, en el muro, los 45 a la vez.
import { busca } from './datos.js';
import { escena, aGrab, CPS, PIDE, JUICIO, DEC, VALE } from './director.js';
export const SPEC = [[1, .10, .10], [1, .22, .05], [1, .55, .05], [.55, .95, .06], [1, .13, .22], [1, .36, .04], [.72, .95, .06], [.05, .72, .80]];
// cámara de cada plano: ojo, punto al que mira, apertura · y las láminas con texto, en el mundo: x0, x1, y0, y1, z, cuerpo, interlínea, líneas, velo
const CAM = { hA: [[0, 1.22, 4.55], [0, 1.20, 0], .285], hB: [[-.75, .62, 2.75], [-.12, .74, .2], .30], vA: [[0, 1.25, 4.55], [0, 1.22, 0], .60], vB: [[-.80, .70, 3.1], [-.36, .74, .2], .50] };
const LAM = { hB: [-.912, -.348, .71, 1.062, 1.16, .0325, .0480, 7, .55], hA: [-1.47, -.39, .70, 2.0, 1.16, .0540, .0745, 17, .45], hD: [.32, 1.36, .14, .97, 1.32, .0600, .0960, 6, .55],
  vB: [-.93, -.37, .82, 1.44, 1.16, .0370, .0560, 9, .55], vA: [-1.05, -.37, .72, 2.0, 1.16, .0440, .0690, 18, .45], vD: [.29, 1.10, .12, 1.0, 1.32, .0500, .0830, 6, .55] };
const PULSO = { hA: [.50, .60, .24, .42], hB: [.52, .52, .36, .55], hS: [.47, .62, .10, .18], hT: [.5, .62, .30, .40], hR: [.5, .5, .35, .45], hE: [.5, .35, .5, .5], vA: [.5, .56, .36, .22], vB: [.6, .52, .6, .3], vS: [.45, .6, .22, .12], vT: [.5, .7, .55, .3], vR: [.5, .5, .55, .25], vE: [.5, .4, .6, .4] };
const GAN = { E: .52, S: 1.55, T: .85, R: .72, F: 1.25, W: 1.25 }, GLIFOS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~█', RGB = SPEC.map((s) => s.map((x) => Math.pow(x, .72)));
const nz = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ip = (t, X, Y) => { if (t <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (t < X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (t - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };

const VS = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const CAB = `#version 300 es
precision highp float;precision highp sampler2DArray;precision highp usampler2DArray;in vec2 u;out vec4 o;`;
const F_LUZ = CAB + `uniform sampler2DArray L;uniform usampler2DArray I;uniform sampler2D D,T;uniform vec3 w[45];uniform vec2 amb;uniform vec4 z;uniform vec2 dol,rec;uniform vec4 pu;uniform float pf,peso;uniform bool muro;
void main(){vec2 p=vec2(u.x,1.-u.y);p=(p-.5)*rec+.5;p=(p-.5)/z.x+.5;
 if(!muro){float d=texture(D,p).r;p+=d*dol;vec2 q=(p-pu.xy)/pu.zw;float g=exp(-pow(dot(q,q),1.5))*pf;p-=(p-vec2(pu.x,pu.y+.18))*g;}
 p=clamp(p,.0005,.9995);vec3 a=vec3(0);
 if(muro){ivec2 s=textureSize(I,0).xy,c=ivec2(p*vec2(s));for(int i=0;i<9;i++){uint k=texelFetch(I,ivec3(c,i),0).r;vec3 W=w[k];if(W.x+W.y+W.z>.0001){vec3 x=texture(L,vec3(p,float(i))).rgb;a+=x*x*x*W;}}
  vec3 x=texture(L,vec3(p,9.)).rgb,y=texture(L,vec3(p,10.)).rgb;a+=x*x*x*amb.x+y*y*y*amb.y;}
 else{for(int i=0;i<8;i++){if(w[i].x+w[i].y+w[i].z>.0001){vec3 x=texture(L,vec3(p,float(i))).rgb;a+=x*x*x*w[i];}}
  vec3 x=texture(L,vec3(p,8.)).rgb,y=texture(L,vec3(p,9.)).rgb;a+=x*x*x*amb.x+y*y*y*amb.y;
  vec2 tp=vec2(p.x,1.-p.y);vec4 t=texture(T,tp);vec3 gl=textureLod(T,tp,3.).rgb*.6+textureLod(T,tp,4.5).rgb*.7;a=a*(1.-t.a)+t.rgb*1.45+gl*.30;}
 o=vec4(max(a,0.)*peso,1);}`;
const V_TXT = `#version 300 es
layout(location=0)in vec4 r;layout(location=1)in vec4 g;layout(location=2)in vec4 c;uniform vec3 E,R,U,F;uniform vec2 f;uniform float Z;out vec2 u;out vec4 k;out vec2 e;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 P=vec3(r.x+r.z*q.x,r.y+r.w*q.y,g.w)-E;float z=dot(P,F);gl_Position=vec4(dot(P,R)/f.x,dot(P,U)/f.y,0,z);u=vec2(g.x+g.z*q.x,g.y-q.y);k=c;e=q;}`;
const F_TXT = `#version 300 es
precision highp float;in vec2 u,e;in vec4 k;out vec4 o;uniform sampler2D A;void main(){if(k.a>0.){vec2 s=smoothstep(0.,.10,e)*smoothstep(1.,.90,e);o=vec4(0,0,0,k.a*s.x*s.y);}else{float a=texture(A,u).r;o=vec4(k.rgb*a,0);}}`;
const F_BAJA = CAB + `uniform sampler2D S;uniform vec2 px;void main(){vec3 a=vec3(0);for(int i=0;i<4;i++)a+=min(texture(S,u+px*(vec2(i&1,i>>1)*2.-1.)).rgb,8.);o=vec4(a*.25,1);}`;
const F_BLUR = CAB + `uniform sampler2D S;uniform vec2 px;void main(){vec3 a=texture(S,u).rgb*.1335;float g[4]=float[4](.2347,.1410,.0508,.0067);float d[4]=float[4](1.459,3.404,5.352,7.302);for(int i=0;i<4;i++)a+=(texture(S,u+px*d[i]).rgb+texture(S,u-px*d[i]).rgb)*g[i];o=vec4(a,1);}`;
const F_FIN = CAB + `uniform sampler2D H,B1,B2,B3,Q;uniform vec2 al;uniform float gr,ap;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 a=texture(H,u).rgb+.10*texture(B1,u).rgb+.07*texture(B2,u).rgb+.05*texture(B3,u).rgb;float L=max(a.r,max(a.g,a.b)),k=clamp((L-1.2)/6.,0.,1.);a=mix(a,vec3(L),k);a=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14);a=pow(clamp(a,0.,1.),vec3(1./2.2));
 vec2 c=(u-.5)*vec2(1.45,1.2);a*=1.-.40*dot(c,c);a*=ap;vec4 t=texture(Q,vec2(u.x,1.-u.y));a=a*(1.-min(t.g*1.6,.80)*al.x)*(1.-t.r*al.x)+t.r*al.x*al.y*vec3(.96,.95,.93);
 a+=(h(gl_FragCoord.xy+gr*61.7)+h(gl_FragCoord.yx+gr*37.3+9.)-1.)*.0075;o=vec4(a,1);}`;

// LA MATRIZ de VØID_LOOM (la de la firma y la web): 5 × 7 celdas por letra
const V_CEL = `#version 300 es
layout(location=0)in vec4 r;layout(location=1)in float b;out float v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=r.xy+r.zw*q;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);v=b;}`;
const F_CEL = `#version 300 es
precision highp float;in float v;out vec4 o;void main(){o=vec4(.97,.96,.94,v);}`;
const MZ = { A: 0x3a31fc631, B: 0x7a31f463e, C: 0x3e108420f, D: 0x7a318c63e, E: 0x7e10f421f, F: 0x7e10f4210, G: 0x3e109c62f, H: 0x4631fc631, I: 0x7c842109f, K: 0x4654c5251, L: 0x42108421f, M: 0x4775ac631, N: 0x47359c631, O: 0x3a318c62e, S: 0x3e107043e, V: 0x46318c544, W: 0x4631ad6aa, Y: 0x462a21084, 4: 0x4a52f8842, 5: 0x7e1e0862e, 6: 0x3a10f462e, 8: 0x3a317462e, 9: 0x3a317842e, _: 0x1f };
const filas = (R) => R.reduce((a, r, i) => a + r * 2 ** (5 * (6 - i)), 0); MZ['Ø'] = filas([0xF, 0x13, 0x15, 0x15, 0x15, 0x19, 0x1E]); MZ['>'] = filas([16, 8, 4, 2, 4, 8, 16]); MZ[','] = filas([0, 0, 0, 0, 4, 4, 8]); MZ['█'] = filas([31, 31, 31, 31, 31, 31, 31]);
const celdas = (s) => { const C = []; [...s.toUpperCase()].forEach((ch, i) => { const g = MZ[ch] || 0; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if ((g / 2 ** (34 - (r * 5 + c))) & 1) C.push([i * 7 + c, r, i]); }); return C; }, azar = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

// lo que brilla cada electrodo en t: solo depende de los disparos anteriores
export function energia(p, O, t, tr, g, E = new Float32Array(8), r0 = null, lento = 0) {
  E.fill(0); const o = O[p], ta = lento ? .03 : .02, r = r0, T = o.T, v = lento || 1; let i = busca(T, r + 1e-6) - 1; for (; i >= 0; i--) { const d = (r - T[i]) * v; if (d > tr * 6) break; E[o.C[i]] += g * Math.min(1.8, Math.pow(Math.abs(o.A[i]) / 50, .9)) * Math.exp(-d / tr) * (1 - .75 * Math.exp(-d / ta)); } return E;
}
export function crearTejido({ canvas, w, h, O, orienta = null, lado = 1600, conserva = false }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: conserva, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('WebGL2: sin buffer de luz'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: (n) => (n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n))) }; };
  const pL = prog(VS, F_LUZ), pT = prog(V_TXT, F_TXT), pD = prog(VS, F_BAJA), pB = prog(VS, F_BLUR), pF = prog(VS, F_FIN), pC = prog(V_CEL, F_CEL), vacio = gl.createVertexArray();
  const tex = (n, un, tg = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + un); gl.bindTexture(tg, n); }, par = (tg, f, m = f) => { gl.texParameteri(tg, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(tg, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(tg, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(tg, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  const lienzo = (W, H, f16 = true, mip = false) => { const t = gl.createTexture(); tex(t, 0); const n = mip ? 1 + Math.floor(Math.log2(Math.max(W, H))) : 1; gl.texStorage2D(gl.TEXTURE_2D, n, f16 ? gl.RGBA16F : gl.RGBA8, W, H); par(gl.TEXTURE_2D, gl.LINEAR, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, W, H }; }, tira = (x) => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); } };
  let W = w, H = h, HD, TX, B = [], ori = orienta || (w / h < .8 ? 'v' : 'h');
  const monta = () => { canvas.width = W; canvas.height = H; tira(HD); tira(TX); B.flat().forEach(tira); HD = lienzo(W, H); const a = ori === 'v' ? 9 / 16 : 16 / 9, th = Math.round(Math.min(1920, Math.max(H, W / a))); TX = lienzo(Math.round(th * a), th, false, true); B = [4, 16, 64].map((k) => [0, 1].map(() => lienzo(Math.max(4, Math.round(W / k)), Math.max(4, Math.round(H / k))))); }; monta();
  // letras
  const at = document.createElement('canvas'), CW = 40, CH = 72; at.width = CW * GLIFOS.length; at.height = CH; const tA = gl.createTexture(), qc = document.createElement('canvas'), tQ = gl.createTexture(); let qk = null, seco = null;
  const letras = () => { const c = at.getContext('2d'); c.clearRect(0, 0, at.width, CH); c.fillStyle = '#fff'; c.font = '55px "Letra"'; c.textBaseline = 'alphabetic'; [...GLIFOS].forEach((g, i) => (g === '█' ? c.fillRect(i * CW + 4, 10, 30, 52) : c.fillText(g, i * CW + 2, 55))); tex(tA, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); par(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR); };
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), MAX = 4000, vd = new Float32Array(MAX * 12); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, vd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  // celdas de la matriz
  const vaoC = gl.createVertexArray(), vbC = gl.createBuffer(), cd = new Float32Array(1400 * 5); gl.bindVertexArray(vaoC); gl.bindBuffer(gl.ARRAY_BUFFER, vbC); gl.bufferData(gl.ARRAY_BUFFER, cd.byteLength, gl.DYNAMIC_DRAW); [[0, 4, 0], [1, 1, 16]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); let nc = 0; const E45 = new Float32Array(45);
  // cada celda es de uno de los 45: se enciende en su momento y late con sus disparos. w0: ancho que reserva · dt: segundos desde que aparece
  const matriz = (s, cel, dy, al, dt, w0 = s, late = 1) => { const u = Math.min(W / (ori === 'v' ? 1000 : 1920), H / 1080), k = Math.max(2, Math.round(cel * u)), x0 = Math.round(W / 2 - (w0.length * 7 - 2) * k / 2), y0 = Math.round(H / 2 + dy * u - 3.5 * k), g = Math.max(1, Math.round(k * .16)); for (const [x, y, i] of celdas(s)) { if (nc >= 1400) break; const j = (x * 7 + y * 13) % 45, q = azar(x + 1, y + 1), d = dt - q * .38, on = d < 0 ? 0 : d < .10 ? 1 : late ? .70 + .30 * Math.min(1, E45[j]) : 1; cd.set([(x0 + x * k) / W, (y0 + y * k) / H, (k - g) / W, (k - g) / H, al * on], nc++ * 5); } };
  const pintaMatriz = () => { if (!nc) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pC.p); gl.bindVertexArray(vaoC); gl.bindBuffer(gl.ARRAY_BUFFER, vbC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cd.subarray(0, nc * 5)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nc); gl.disable(gl.BLEND); };
  // planos
  const PL = {}; let META = null; const cual = (k) => ori + k;
  async function carga(id) {
    if (PL[id]) return PL[id].ok; const p = (PL[id] = { listo: false }); p.ok = (async () => {
      const m = META[id], n = m.muro ? 11 : 10, v = id[0] === 'v', L = m.muro ? Math.max(lado, Math.min(1920, lado * 1.2)) : lado, a = Math.round(v ? L * 9 / 16 : L), b = Math.round(v ? L : L * 9 / 16); p.t = gl.createTexture(); tex(p.t, 0, gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, a, b, n); par(gl.TEXTURE_2D_ARRAY, gl.LINEAR);
      await Promise.all(Array.from({ length: n }, async (_, i) => { const r = await fetch(`./luz/${id}/${i}.webp`); if (!r.ok) throw new Error(id + '/' + i); const im = await createImageBitmap(await r.blob(), { resizeWidth: a, resizeHeight: b, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); tex(p.t, 0, gl.TEXTURE_2D_ARRAY); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, a, b, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); }));
      const x = await (await fetch(`./luz/${id}/${m.muro ? 'i' : 'd'}.bin`)).arrayBuffer(), dw = v ? 135 : 240, dh = v ? 240 : 135; p.x = gl.createTexture();
      if (m.muro) { tex(p.x, 0, gl.TEXTURE_2D_ARRAY); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8UI, dw, dh, 9, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array(x)); par(gl.TEXTURE_2D_ARRAY, gl.NEAREST); } else { tex(p.x, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, dw, dh, 0, gl.RED, gl.HALF_FLOAT, new Uint16Array(x)); par(gl.TEXTURE_2D, gl.LINEAR); }
      p.m = m.m.map((q) => q * 8); p.muro = !!m.muro; p.listo = true; })(); return p.ok;
  }
  const hueco2D = gl.createTexture(); tex(hueco2D, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); par(gl.TEXTURE_2D, gl.NEAREST); const huecoI = gl.createTexture(); tex(huecoI, 0, gl.TEXTURE_2D_ARRAY); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8UI, 1, 1, 1, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array(4)); par(gl.TEXTURE_2D_ARRAY, gl.NEAREST);
  // ---- el texto de las láminas
  const BL = [.90, .94, .98], AN = [1, .43, .21], GR = [.30, .34, .40], BL2 = [.62, .68, .74], CI = [.30, .80, .95]; let coma = 0; let nv = 0;
  const velo = (q) => { if (nv < MAX) vd.set([q[0] - .05, q[2] - .05, q[1] - q[0] + .1, q[3] - q[2] + .1, 0, 0, 0, q[4], 0, 0, 0, q[8]], nv++ * 12); };
  const linea = (q, i, s, c0) => { coma = 0; const k = q[5] / 60, a = CW * k * .9; for (let j = 0; j < s.length && nv < MAX; j++) { if (s[j] === ' ') continue; const g = GLIFOS.indexOf(s[j]); if (g < 0) continue; if (s[j] === '"') coma ^= 1; const c = c0 === BL ? (j < 1 ? GR : coma || s[j] === '"' ? CI : /[().]/.test(s[j]) ? GR : BL) : c0; vd.set([q[0] + j * a, q[3] - i * q[6] - CH * k, CW * k, CH * k, g / GLIFOS.length, 1, 1 / GLIFOS.length, q[4], c[0], c[1], c[2], 0], nv++ * 12); } };
  const bloque = (q, L) => { L = L.slice(-q[7]); if (!L.length) return; velo(q); L.forEach(([s, c], i) => linea(q, i, s, c)); };
  const orden = (a, s, t, fijo) => { const c = Math.floor((t - a) * CPS); return ['> ' + s.slice(0, c) + (c < s.length || (fijo && t % 1 < .5) || (t % 1 < .5 && t - a < s.length / CPS + .3) ? '█' : ''), BL]; };
  const guion = (S, t) => { const L = []; for (const [a, k, s] of S) { if (t < a) break; if (k === 'q') { if (L.length) L.push(['', BL]); L.push(orden(a, s, t)); } else L.push(['  ' + s.slice(0, Math.floor((t - a) * 48)), AN]); } return L; };
  const registro = (o, i1, n, desde) => { const L = []; for (let i = Math.max(0, i1 - n); i < i1; i++) { if (o.T[i] < desde) continue; const v = o.A[i], u = o.sinV ? '----' : (v < 0 ? '' : '+') + v.toFixed(1); L.push([`  ch_${o.C[i]} ${o.T[i].toFixed(3).padStart(8)}s ${u.padStart(6)}uV`, RGB[o.C[i]]]); } return L; };
  // una sola ventana de código: la orden y, debajo, lo que devuelve. Cuando la orden es «habla», lo que devuelve son sus disparos
  function textos(k, p, t, r) {
    const o = O[p.k], i1 = busca(o.T, r + 1e-6), q = LAM[ori + k];
    if (k === 'B') { if (t < p.s1) bloque(q, guion(p.S, t)); else if (t >= p.pide) { const L = [orden(p.pide, PIDE, t)]; if (t < p.resp) { const e = t - p.pide - PIDE.length / CPS - .15; if (e > 0) L.push(['  waiting' + '.'.repeat(1 + Math.floor(e * 3) % 3), GR]); } else L.push(...registro(o, i1, q[7] - 1, aGrab(p, p.resp) - .002)); bloque(q, L); } }
    if (k === 'A' && t < p.v0 + .1) { const d0 = aGrab(p, p.habla), L = guion(p.S, t); if (t >= p.habla) L.push(...registro(o, i1, q[7], d0)); bloque(q, L);
      const a = p.habla + (p.s1 - p.habla > 3 ? 1.5 : .5), D = LAM[ori + 'D']; if (t > a) { const L2 = [orden(a, 'decode(signal)', t)]; if (t > a + .9) L2.push(['  unknown', AN]); if (t > a + 1.2) L2.push(['', BL], ['  signals ' + String(i1 - busca(o.T, d0)).padStart(6), BL2], ['  decoded ' + '0'.padStart(6), AN]); bloque(D, L2); } }
  }
  function pintaTexto(k) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, TX.b); gl.viewport(0, 0, TX.W, TX.H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!nv) { seco === 1 || (tex(TX.t, 0), gl.generateMipmap(gl.TEXTURE_2D)); seco = 1; return; } seco = 0;
    const [e, m, f] = CAM[ori + k], F = nz(m.map((x, i) => x - e[i])), R = nz(cr(F, [0, 1, 0])), U = cr(R, F); gl.useProgram(pT.p); gl.uniform3fv(pT.u('E'), e); gl.uniform3fv(pT.u('R'), R); gl.uniform3fv(pT.u('U'), U); gl.uniform3fv(pT.u('F'), F); gl.uniform2f(pT.u('f'), f * TX.W / TX.H, f); gl.uniform1i(pT.u('A'), 0); tex(tA, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vd.subarray(0, nv * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nv); gl.disable(gl.BLEND); tex(TX.t, 0); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // código sobre la imagen, sin lámina: en el campo y en el negro del final. y: de -1 a 1
  function sueltas(L, x, y, fs, lh, al) {
    nv = 0; const q = [x, 0, 0, y, 0, fs, lh]; L.forEach(([s, c], i) => linea(q, i, s, c)); if (!nv) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pT.p); gl.uniform3f(pT.u('E'), 0, 0, 1); gl.uniform3f(pT.u('R'), 1, 0, 0); gl.uniform3f(pT.u('U'), 0, 1, 0); gl.uniform3f(pT.u('F'), 0, 0, -1); gl.uniform2f(pT.u('f'), W / H, 1); gl.uniform1i(pT.u('A'), 0); tex(tA, 0);
    for (let i = 0; i < nv; i++) for (let j = 8; j < 11; j++) vd[i * 12 + j] = Math.pow(vd[i * 12 + j], .62) * al; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vd.subarray(0, nv * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nv); gl.disable(gl.BLEND);
  }
  const tapa = (fb, p) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb ? fb.b : null); gl.viewport(0, 0, fb ? fb.W : W, fb ? fb.H : H); gl.useProgram(p.p); gl.bindVertexArray(vacio); }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  // ---- titulares sobre el negro y sobre el muro
  function titular(clave, L) {   // L: [texto, cuerpo, dy]
    if (clave === qk) return; qk = clave; qc.width = Math.min(1920, W); qc.height = Math.round(qc.width * H / W); const c = qc.getContext('2d'), u = Math.min(qc.width / (ori === 'v' ? 1000 : 1920), qc.height / 1080); c.fillStyle = '#000'; c.fillRect(0, 0, qc.width, qc.height); c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalCompositeOperation = 'lighter';
    for (const [s, f, dy, sombra] of L) { const y = qc.height / 2 + dy * u; if (sombra) { const w = (s.length * 7 - 2) * f * u, h = 7 * f * u; c.shadowColor = '#0f0'; c.shadowBlur = 70 * u; c.shadowOffsetX = 5000; c.fillStyle = '#0f0'; c.fillRect(qc.width / 2 - w / 2 - 5000, y - h / 2, w, h); c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; } else { c.font = `${f * u}px "Letra"`; c.fillStyle = '#f00'; c.fillText(s, qc.width / 2, y); } }
    tex(tQ, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, qc); par(gl.TEXTURE_2D, gl.LINEAR);
  }
  // hay organoides que gritan y otros que apenas hablan: a cada descarga se le da la luz justa para que se vea (los disparos no cambian)
  const LUZ = new WeakMap(), luzDe = (p) => { let g = LUZ.get(p); if (g) return g; const T = O[p.k].T, e = new Float32Array(8), n = busca(T, aGrab(p, p.s2)) - busca(T, aGrab(p, p.s1)), n0 = busca(T, aGrab(p, p.s1)) - busca(T, aGrab(p, 0)), t1 = cl((p.s2 - p.s1) / Math.max(1, n) * 3.5, .20, .85), t0 = cl(p.s1 / Math.max(1, n0) * 1.3, .30, .75);
    const media = (a, b, tr, gg, lento) => { let s = 0, m = .1, k = 0; for (let t = a; t < b; t += .15, k++) { energia(p.k, O, t, tr, gg, e, aGrab(p, t), lento); const x = Math.max(...e); s += x; m = Math.max(m, x); } return [s / k, m]; }; const [ms, xs] = media(p.s1 + .5, p.s2, t1, .36, (p.s2 - p.s1) / 2), [mc] = media(1, p.s1, t0, .80, 0);
    g = [cl(Math.max(2.4 / xs, 1.15 / ms), .7, 4), cl(.62 / Math.max(.01, mc), .7, 2.2), t1, t0]; LUZ.set(p, g); return g; };
  titular('', []); const E8 = new Float32Array(8), e2 = new Float32Array(8), w3 = new Float32Array(135); let nf = 0;
  function frame(p, t, op = {}) {
    nf++; const r = aGrab(p, t), len = t >= p.s1 && t < p.s2, S = escena(p, t); const [g1, g0, t1, tq] = op.reel ? [1, 1, .20, .30] : luzDe(p); energia(p.k, O, t, len ? t1 : tq, len ? .36 * g1 : .80 * g0, E8, r, len ? (p.s2 - p.s1) / 2 : 0); if (!len && t >= p.s2 && t < p.s2 + 1) { /* la tormenta se apaga sin salto */ energia(p.k, O, t, t1, .36 * g1, e2, Math.min(r, aGrab(p, p.s2)), 6.5); const k = Math.exp(-(t - p.s2) / .3); for (let i = 0; i < 8; i++) E8[i] = Math.max(E8[i], e2[i] * k); }
    const fg = p.resp == null ? 1 : ip(t, [p.resp - .5, p.resp + .6, p.resp + 2.5], [1, .80, .72]); let pm = 0; for (let i = 0; i < 8; i++) { E8[i] = 2.1 * Math.tanh(E8[i] / 1.5) * fg; pm += E8[i] / 8; }
    const am = ip(t, [0, 1.5, 6, p.s1, p.s1 + 1, p.s2, p.v0, p.v1, p.v1 + .5, p.fin], op.reel ? [.05, .06, .10, .12, .17, .13, .10, .10, .085, .10] : [.03, .09, .11, .12, .17, .13, .10, .10, .085, .10]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, HD.b); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const s of S) {
      const id = cual(s.k), P = PL[id], k = id[1]; if (!P || !P.listo) continue; let d = null;
      if (!P.muro) { nv = 0; if (!op.limpia) textos(k, p, t, r); pintaTexto(k); for (let i = 0; i < 8; i++) for (let c = 0; c < 3; c++) w3[i * 3 + c] = E8[i] > .004 ? SPEC[i][c] * E8[i] * P.m[i] : 0; }
      else for (let i = 0; i < 45; i++) { const rr = p.r45[i] + t - p.v0 + .6; energia(i, O, t, .34, 1, e2, rr); let tot = 0, a = [0, 0, 0]; for (let c = 0; c < 8; c++) { tot += e2[c]; for (let j = 0; j < 3; j++) a[j] += e2[c] * SPEC[c][j]; } const q = O[i].q + .35, b = 2.4 * Math.tanh(tot / q * .8) * (.35 + .65 * Math.min(1, q / 2)) * cl((t - p.v0 - .012 * ((i * 17) % 45)) / .5) * 1.25; E45[i] = b / 2; for (let j = 0; j < 3; j++) w3[i * 3 + j] = b * (a[j] + 1e-3 * SPEC[i % 8][j]) / (tot + 1e-3) * P.m[i]; }
      tapa(HD, pL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); tex(P.t, 0, gl.TEXTURE_2D_ARRAY); gl.uniform1i(pL.u('L'), 0); tex(P.muro ? P.x : huecoI, 1, gl.TEXTURE_2D_ARRAY); gl.uniform1i(pL.u('I'), 1); tex(P.muro ? hueco2D : P.x, 2); gl.uniform1i(pL.u('D'), 2); tex(TX.t, 3); gl.uniform1i(pL.u('T'), 3);
      gl.uniform1i(pL.u('muro'), P.muro ? 1 : 0); gl.uniform3fv(pL.u('w'), w3); const m = P.m, f = P.muro ? 45 : 8; gl.uniform2f(pL.u('amb'), (P.muro ? .17 : am) * m[f], (P.muro ? .05 : am * .28) * m[f + 1]); gl.uniform4f(pL.u('z'), s.z, 0, 0, 0);
      const ai = ori === 'v' ? 9 / 16 : 16 / 9, ac = W / H; gl.uniform2f(pL.u('rec'), ac < ai ? ac / ai : 1, ac < ai ? 1 : ai / ac); gl.uniform2f(pL.u('dol'), s.dol[0] * s.u * .36, s.dol[1] * s.u * .6); if (!P.muro) gl.uniform4fv(pL.u('pu'), PULSO[id]); gl.uniform1f(pL.u('pf'), .016 * Math.min(pm, 1.2) + .005 * Math.sin(t * 1.5)); gl.uniform1f(pL.u('peso'), s.w * (GAN[k] || 1.12)); tri(); gl.disable(gl.BLEND);
    }
    let src = HD; for (let i = 0; i < 3; i++) { const [a, b] = B[i]; tapa(a, pD); tex(src.t, 0); gl.uniform1i(pD.u('S'), 0); gl.uniform2f(pD.u('px'), 1 / src.W, 1 / src.H); tri(); for (let j = 0; j < 2; j++) { const x = j ? b : a, y = j ? a : b; tapa(y, pB); tex(x.t, 0); gl.uniform1i(pB.u('S'), 0); gl.uniform2f(pB.u('px'), j ? 0 : 1.15 / x.W, j ? 1.15 / x.H : 0); tri(); } src = a; }
    // titulares
    let ta = 0, tb = 1; nc = 0; const v = ori === 'v', tv = p.fin + VALE;
    if (t >= tv) { const al = cl((p.dur - t - .15) / .6); matriz('NOBODY', v ? 21 : 30, 0, al, t - tv, 'NOBODY', 0); if (op.firma) matriz('VØID_LOOM', v ? 4 : 5, v ? 130 : 180, al, t - tv - .6, 'VØID_LOOM', 0); else if (t > tv + 1 && p.ficha) { titular('f' + p.ficha, [[p.ficha, v ? 24 : 22, v ? 170 : 220]]); ta = cl((t - tv - 1) / .8) * al; tb = .55; } }
    tapa(null, pF); tex(HD.t, 0); gl.uniform1i(pF.u('H'), 0); B.forEach((b, i) => { tex(b[0].t, i + 1); gl.uniform1i(pF.u('B' + (i + 1)), i + 1); }); tex(tQ, 4); gl.uniform1i(pF.u('Q'), 4); gl.uniform2f(pF.u('al'), ta, tb); gl.uniform1f(pF.u('gr'), nf % 97); gl.uniform1f(pF.u('ap'), t >= p.s1 - .38 && t < p.s1 ? 0 : t < .8 && !op.reel ? t / .8 : 1); tri(); pintaMatriz();
    if (!op.limpia) { const a = W / H; const FF = p.P.find((x) => x.k === 'F'); if (t >= p.v0 && t < FF.b) { const al = cl((FF.b - t) / .35), fs = v ? .074 : .083; sueltas(guion(p.campo, t).filter((x) => x[0]), v ? -a + .10 : -a + .20, v ? .74 : .90, fs, fs * 1.32, al); }
      else if (t >= p.fin + DEC) { const s = '> ' + JUICIO, fs = v ? .046 : .052, al = cl((p.dur - t - .15) / .6); sueltas([orden(p.fin + DEC, JUICIO, t)], -s.length * fs * .3, v ? .27 : .40, fs, fs * 1.4, al); } }
  }
  return {
    async listo(alPaso) { await Promise.all([document.fonts.load('60px "Letra"', 'NOBODYØ').then(letras), fetch('./luz/luz.json').then((r) => r.json()).then((j) => { META = j; })]); qk = null; const K = [...new Set(['S', 'B', 'R', 'E', 'A', 'T', 'F', 'W'].map(cual))]; let n = 0; for (const k of K) { await carga(k); alPaso && alPaso(++n, K.length); } },
    frame, resize(a, b) { if (a === W && b === H) return; W = a; H = b; qk = null; monta(); }, get orienta() { return ori; }, canvas, gl,
  };
}
