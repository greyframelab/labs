// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · la ESCENA (WebGL2, sin librerías).
// Una sala negra con un muro de 30 m. Todo lo que se ve es el aire real que escucha un receptor KiwiSDR:
//   LÍNEA       a la altura de los ojos, el espectro entero (0–30 MHz, 1024 frecuencias) de este instante.
//   CASCADA     el último minuto del aire cae por el muro bajo la línea y se extiende por el suelo hacia ti.
//   EXTRACCIÓN  la voz más fuerte del aire se amplía hasta ocupar el muro: su forma de onda real en hilos de LED.
//   CORTE       un único trazo ámbar marca la frecuencia de esa voz (en la línea, en la cascada y en el muro).
// Un solo acento: ámbar fósforo. Todo lo demás, blanco quemado sobre negro.
export const NB = 1024, NR = 512, NW = 2048;
export const SALA = { WX: -3.0, Z0: 0.6, LW: 30.0, HW: 6.0, EYE: 1.6, FW: 7.0, ROWH: 1 / 60, CASC0: 0.2 };
export const CALIDAD = { ALTA: { px: 1.0 }, MEDIA: { px: 0.75 }, BAJA: { px: 0.5 } };

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`;

const f3 = (x) => x.toFixed(4);
const ESCENA = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 R; uniform float T, FL, HEAD, EXT, DOM, FLASH, PERSONA, ONDA;
uniform vec3 CP, CT, PP;
uniform sampler2D WF;     // NB x NR: dB sobre el suelo x4 (anillo de filas; HEAD = la más reciente)
uniform sampler2D WV;     // NW x 1: r = parte positiva de la onda, g = parte negativa
const float WX = ${f3(SALA.WX)}, Z0 = ${f3(SALA.Z0)}, LW = ${f3(SALA.LW)}, HW = ${f3(SALA.HW)}, EYE = ${f3(SALA.EYE)}, FW = ${f3(SALA.FW)};
const float ROWH = ${f3(SALA.ROWH)}, CASC0 = ${f3(SALA.CASC0)}, NBf = ${NB}.0, NRf = ${NR}.0, NWf = ${NW}.0;
const vec3 AMB = vec3(1.0, 0.62, 0.0), WHT = vec3(0.95, 0.92, 0.87);
float sm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
// dB sobre el suelo de la frecuencia u (0..1) hace 'row' filas
float dbAt(float u, float row){ float v = (HEAD - floor(row) + 0.5) / NRf; return texture(WF, vec2(u, fract(v))).r * 255. / 4.; }
// patrón con anti-aliasing: duty d de un periodo; cuando el píxel cubre varios periodos, tiende a la media
float pat(float x, float d, float fw){ float f = abs(fract(x) - 0.5); float m = clamp((d * 0.5 - f) / max(fw, 1e-4) + 0.5, 0., 1.); return mix(m, d, sm(0.35, 1.0, fw)); }
float bri(float e){ return 0.025 + 1.25 * pow(clamp((e - 4.) / 24., 0., 1.), 1.25); }

vec3 cascada(float u, float row, float fwu, float fwr, float edad){
  float e = dbAt(u, row), ac = abs(u - DOM) * NBf;
  float led = pat(u * NBf, 0.84, fwu * NBf) * pat(row, 0.8, fwr);
  float v = bri(e) * led * (0.85 * exp(-row / 420.) + 0.15) * edad;
  float dm = 1. - sm(0.6, 1.6, ac);
  return mix(WHT * v, AMB * min(1., v * 3.5 + 0.25 * led), dm);
}

vec3 muro(float z, float y, float fw){
  float u = (z - Z0) / LW, fwu = fw / LW, dy = y - EYE;
  if (u < 0. || u > 1. || y < 0. || y > HW) return vec3(0);
  vec3 c = vec3(0);
  float q = 1. - EXT * 0.85;                                     // el aire se apaga cuando habla una sola voz
  // LÍNEA
  c += WHT * exp(-pow(dy / max(0.0035, fw * 0.8), 2.)) * 1.3 * min(1., 0.012 / max(fw, 1e-4));
  float e0 = dbAt(u, 0.), th = max(0., e0 - 6.) * mix(0.014, 0.0045, EXT);
  if (dy > 0. && dy < th) c += WHT * clamp(0.25 + (e0 - 6.) / 45., 0., 1.) * pat(u * NBf, 0.35, fwu * NBf) * 0.9;
  // CASCADA: el último minuto cae por el muro
  if (dy < -CASC0) c += cascada(u, (-dy - CASC0) / ROWH, fwu, fw / ROWH, 0.72 * q);
  // EXTRACCIÓN: la forma de onda real, hilos de LED con signo
  if (EXT > 0.001) {
    vec2 w = texture(WV, vec2(u, 0.5)).rg;
    float hp = w.r * 2.25 * EXT, hn = w.g * 1.5 * EXT;
    float a = dy > 0. ? dy : -dy, h = dy > 0. ? hp : hn;
    if (a > 0.03 && a < h + 0.03) {
      float k = a / max(h, 1e-3), amp = (0.62 + 0.38 * pow(k, 1.8)) * 1.45;
      float col = pat(u * NWf, 0.72, fwu * NWf), ld = pat(a * 75., 0.5, fw * 75.);
      c += AMB * amp * col * ld + AMB * 1.6 * col * exp(-pow((a - h) / max(0.01, fw * 2.), 2.));
    }
  }
  // CORTE ámbar en la frecuencia de la voz
  float ac = abs(u - DOM) * LW;
  float cut = exp(-pow(ac / max(0.004, fw), 2.));
  float ext = mix(step(-0.12, dy) * step(dy, 0.55), 1., EXT);
  c += AMB * cut * ext * mix(0.9, 2.0, EXT);
  return c;
}

vec3 suelo(float x, float z, float fw){
  float u = (z - Z0) / LW, d = x - WX;
  if (u < 0. || u > 1. || d > FW) return vec3(0);
  float row = (EYE - CASC0) / ROWH + d / ROWH, fade = pow(clamp(1. - d / FW, 0., 1.), 1.2);
  return cascada(u, row, fw / LW, fw / ROWH, 0.62 * fade * (1. - EXT * 0.85));
}

// persona de espaldas (escala): silueta 2D en un plano vertical
float persona(vec2 p){
  p.x = abs(p.x);
  vec2 h = (p - vec2(0., 1.63)) / vec2(0.088, 0.112); float d = (length(h) - 1.) * 0.09;
  vec2 b = p - vec2(0., 1.03); float tor = length(max(abs(b) - vec2(0.17 + 0.02 * smoothstep(0.7, 1.35, p.y) - 0.06 * smoothstep(1.36, 1.46, p.y), 0.40), 0.)) - 0.035;
  float cue = length(max(abs(p - vec2(0., 1.5)) - vec2(0.045, 0.06), 0.));
  float pie = length(max(abs(p - vec2(0.085, 0.32)) - vec2(0.055, 0.32), 0.));
  return min(min(d, tor), min(cue, pie));
}

void main(){
  vec2 q = (uv - 0.5) * vec2(R.x / R.y, 1.);
  vec3 f = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), f)), up = cross(f, rt);
  vec3 d = normalize(f * FL + rt * q.x + up * q.y), ro = CP;
  float pxa = 1. / (R.y * FL);                                    // ángulo de un píxel
  float tw = d.x < 0. ? (WX - ro.x) / d.x : 1e9, tf = d.y < 0. ? -ro.y / d.y : 1e9;
  float tp = PERSONA > 0.5 && abs(d.z) > 1e-4 ? (PP.z - ro.z) / d.z : 1e9; if (tp <= 0.) tp = 1e9;
  vec3 c = vec3(0); float occ = 0.;
  if (tp < min(tw, tf)) { vec3 p = ro + d * tp; float s = persona(vec2(p.x - PP.x, p.y)); occ = 1. - sm(-pxa * tp, pxa * tp, s); }
  if (tw < tf) {
    vec3 p = ro + d * tw; float fw = pxa * tw / max(0.2, abs(d.x));
    c = muro(p.z, p.y, fw);
  } else if (tf < 1e8) {
    vec3 p = ro + d * tf; float fw = pxa * tf / max(0.15, -d.y);
    c = suelo(p.x, p.z, fw);
    // suelo pulido: refleja el muro, nítido cerca del pie y difuso al alejarse
    vec3 r = vec3(d.x, -d.y, d.z);
    if (r.x < 0.) { float t2 = (WX - p.x) / r.x; vec3 p2 = p + r * t2; float dist = p.x - WX;
      float occr = 0.; if (PERSONA > 0.5 && abs(r.z) > 1e-4) { float t3 = (PP.z - p.z) / r.z; if (t3 > 0. && t3 < t2) { vec3 p3 = p + r * t3; occr = 1. - sm(-0.01, 0.01, persona(vec2(p3.x - PP.x, p3.y))); } }
      c += muro(p2.z, p2.y, fw + dist * 0.02 + 0.01) * (0.17 * exp(-dist / 1.4) + 0.02) * (1. - occr); }
  }
  c *= 1. - occ;
  c += AMB * FLASH * 0.25;
  o = vec4(c, occ);
}`;

const POST = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, B, B2; uniform vec2 R; uniform float T, GRANO, EXPO;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 cuv = uv - 0.5;
  vec4 s = texture(S, uv); vec3 c = s.rgb;
  vec3 b1 = texture(B, uv).rgb, b2 = texture(B2, uv).rgb;
  c += b1 * 0.9 + b2 * 0.55;
  c += vec3(b2.r * 0.35, b2.g * 0.55, b2.b * 0.9) * 0.0;
  c *= 1. - 0.6 * s.a;                                           // la silueta sigue negra dentro del halo
  float L = dot(c, vec3(0.299, 0.587, 0.114)) + 1e-6, Lt = 1. - exp(-L * EXPO);
  c = c / L * Lt; c = min(c, vec3(1.)) + max(max(c.r, max(c.g, c.b)) - 1., 0.) * 0.35;
  c *= clamp(1. - 0.32 * (cuv.x * cuv.x * 2.0 + cuv.y * cuv.y * 3.4), 0., 1.);
  c += (h(uv * R + T * 61.) - 0.5) * GRANO * (1. - L);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 1.05)), 1);
}`;
const BRILLO = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; uniform int PASO; uniform float UMB;
void main(){
  if (PASO == 0) { vec3 c = texture(S, uv).rgb; o = vec4(max(c - UMB, 0.), 1); return; }
  vec3 a = vec3(0); float w = 0.;
  for (int i = -7; i <= 7; i++){ float k = exp(-float(i * i) / 18.); a += texture(S, uv + D * float(i)).rgb * k; w += k; }
  o = vec4(a / w, 1);
}`;

function prog(gl, fs) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); U[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, U };
}

export function crearEscena({ canvas, w, h, calidad = 'ALTA' }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  gl.getExtension('EXT_color_buffer_float');
  const Q = CALIDAD[calidad] || CALIDAD.ALTA;
  const pE = prog(gl, ESCENA), pP = prog(gl, POST), pB = prog(gl, BRILLO);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (W, H, fmt, ifmt, type, data, filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, W, H, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t; };
  const wf = new Uint8Array(NB * NR), wv = new Uint8Array(NW * 2);
  const tWF = tex(NB, NR, gl.RED, gl.R8, gl.UNSIGNED_BYTE, wf, gl.NEAREST);
  const tWV = tex(NW, 1, gl.RG, gl.RG8, gl.UNSIGNED_BYTE, wv, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
  const fbo = (W, H) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, W, H }; };
  let W = w, H = h, A, B1, B2, C1, C2;
  const dims = () => { canvas.width = W; canvas.height = H; const sw = Math.max(64, Math.round(W * Q.px)), sh = Math.max(64, Math.round(H * Q.px));
    A = fbo(sw, sh); B1 = fbo(sw >> 2, sh >> 2); B2 = fbo(sw >> 2, sh >> 2); C1 = fbo(sw >> 4, sh >> 4); C2 = fbo(sw >> 4, sh >> 4); };
  dims();
  let head = 0, dirtyRows = [], dirtyW = false, escritas = 0;
  const pass = (P, F, setU) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, F ? F.f : null); gl.viewport(0, 0, F ? F.W : W, F ? F.H : H); setU(P.U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const blur = (src, a, b, umb) => {
    pass(pB, a, (U) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(U.S, 0); gl.uniform1i(U.PASO, 0); gl.uniform1f(U.UMB, umb); });
    pass(pB, b, (U) => { gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(U.PASO, 1); gl.uniform2f(U.D, 1 / a.W, 0); });
    pass(pB, a, (U) => { gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(U.PASO, 1); gl.uniform2f(U.D, 0, 1 / a.H); });
  };
  return {
    // fila nueva del espectro: Uint8Array(NB) con dB sobre el suelo x4 (0..255)
    fila(e) { head = (head + 1) % NR; wf.set(e, head * NB); dirtyRows.push(head); escritas++; },
    // ventana de onda real: Float32Array con muestras en -1..1 (se reparte en NW columnas por máximo con signo)
    onda(x) { const n = x.length; for (let i = 0; i < NW; i++) { const a = Math.floor((i * n) / NW), b = Math.max(a + 1, Math.floor(((i + 1) * n) / NW)); let p = 0, m = 0;
        for (let j = a; j < b; j++) { const v = x[j]; if (v > p) p = v; if (-v > m) m = -v; } wv[2 * i] = Math.min(255, p * 255); wv[2 * i + 1] = Math.min(255, m * 255); } dirtyW = true; },
    get escritas() { return escritas; },
    get head() { return head; },
    resize(w2, h2) { W = w2; H = h2; dims(); },
    // S: { ext 0..1, dom 0..1 (frecuencia de la voz), flash, persona, pp [x,y,z] }
    frame(t, cam, S) {
      if (dirtyRows.length) { gl.bindTexture(gl.TEXTURE_2D, tWF); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        for (const r of dirtyRows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, NB, 1, gl.RED, gl.UNSIGNED_BYTE, wf, r * NB);
        dirtyRows = []; }
      if (dirtyW) { gl.bindTexture(gl.TEXTURE_2D, tWV); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NW, 1, gl.RG, gl.UNSIGNED_BYTE, wv); gl.generateMipmap(gl.TEXTURE_2D); dirtyW = false; }
      pass(pE, A, (U) => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tWF); gl.uniform1i(U.WF, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tWV); gl.uniform1i(U.WV, 1);
        gl.uniform2f(U.R, A.W, A.H); gl.uniform1f(U.T, t); gl.uniform1f(U.FL, cam.fl); gl.uniform3fv(U.CP, cam.cp); gl.uniform3fv(U.CT, cam.ct);
        gl.uniform1f(U.HEAD, head); gl.uniform1f(U.EXT, S.ext || 0); gl.uniform1f(U.DOM, S.dom ?? 0.39); gl.uniform1f(U.FLASH, S.flash || 0);
        gl.uniform1f(U.PERSONA, S.persona ? 1 : 0); gl.uniform3fv(U.PP, S.pp || [-1.9, 0, 7.0]); });
      gl.activeTexture(gl.TEXTURE0);
      blur(A, B1, B2, 0.35); blur(B1, C1, C2, 0.0);
      pass(pP, null, (U) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(U.S, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform1i(U.B, 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, C1.t); gl.uniform1i(U.B2, 2);
        gl.uniform2f(U.R, W, H); gl.uniform1f(U.T, t); gl.uniform1f(U.GRANO, 0.010); gl.uniform1f(U.EXPO, S.expo || 2.4); });
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
