// VØID_LOOM · STATIC — la ESCENA (WebGL2, sin librerías).
// El espectro de radio del planeta, en directo, se graba en un tambor de precisión que gira sin parar.
//   TAMBOR   eje = frecuencia (0–30 MHz), giro = tiempo. Cada señal real hace salir un pin de acero.
//   CABEZAL  el raíl de arriba escribe el instante: por delante, el tambor liso (lo que aún no ha llegado).
//   PEINE    dientes de acero en el frente: se doblan cuando pasa un pin (eso es lo que suena).
//   ONDA     los frentes de onda cruzan la máquina y levantan los pines a su paso.
//   ORIGEN   un planeta negro: se enciende el receptor que escucha y salen de él las ondas.
// Un solo acento: ámbar fósforo, la señal dominante del espectro en este instante.
export const NCOL = 480, NROW = 1800, LEN = 4.8, RAD = 1.0, CAH = 0.15, CAC = -1.0;
export const DA = (Math.PI * 2) / NROW;
export const CALIDAD = { ALTA: { px: 1.0, pasos: 220 }, MEDIA: { px: 0.75, pasos: 170 }, BAJA: { px: 0.5, pasos: 130 } };

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`;

const ESCENA = `#version 300 es
precision highp float; precision highp usampler2D;
in vec2 uv; out vec4 o;
uniform vec2 R; uniform float T, ROT, WR, PASOS, FL, MODO, OWR, FLASH;
uniform vec3 CP, CT, WS, RX;
uniform sampler2D PIN;          // NCOL x NROW: r = largo del pin (0..1), g = ámbar
const float PI = 3.14159265, LEN = ${LEN.toFixed(2)}, RAD = ${RAD.toFixed(2)}, CAH = ${CAH.toFixed(3)}, CAC = ${CAC.toFixed(3)};
const float NC = ${NCOL}.0, NR = ${NROW}.0, DX = LEN / NC, DAg = 2.0 * PI / NR;
int MAT;
float sm(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float wave(vec3 q){ float d = length(q - WS), s = 0.; for (int k = 0; k < 3; k++){ float z = (d - (WR - float(k) * 0.38)) / 0.05; s += exp(-z * z) * (1. - 0.28 * float(k)); } return s; }
vec2 pin(int r, int c){ r = ((r % int(NR)) + int(NR)) % int(NR); return texelFetch(PIN, ivec2(c, r), 0).rg; }
float map(vec3 p, bool mat){
  float rr = length(p.yz), ang = atan(p.z, p.y) + ROT;
  float d = max(rr - RAD, abs(p.x) - LEN * 0.5);
  float gx = mod(p.x + LEN * 0.5, DX) - DX * 0.5;
  d = max(d, -max(abs(gx) - 0.0016, RAD - 0.0025 - rr));
  int m = 0;
  if (rr < RAD + 0.12 && abs(p.x) < LEN * 0.5 + 0.05) {
    float cf = (p.x + LEN * 0.5) / DX, af = ang / DAg;
    int c0 = int(floor(cf)) - (fract(cf) < 0.5 ? 1 : 0), r0 = int(floor(af)) - (fract(af) < 0.5 ? 1 : 0);
    for (int dc = 0; dc <= 1; dc++) for (int dr = 0; dr <= 1; dr++) {
      int c = c0 + dc, rw = r0 + dr; if (c < 0 || c >= int(NC)) continue;
      float ca = (float(rw) + 0.5) * DAg - ROT, wa = atan(sin(ca), cos(ca));
      if (wa > CAH && wa < CAH + 2.2) continue;                 // futuro: aún sin escribir
      vec2 P = pin(rw, c); float L = P.r * 0.056; if (L <= 0.002) continue;
      float born = sm(CAH, CAH - 0.10, wa);
      vec3 dir = vec3(0, cos(ca), sin(ca)), base = vec3(-LEN * 0.5 + (float(c) + 0.5) * DX, dir.yz * RAD);
      float wv = wave(base); L *= (1. + 0.9 * wv) * born; if (L < 0.002) continue;
      vec3 q = p - base; float h = dot(q, dir); vec3 rad = q - dir * h;
      float rd = 0.0052 * (1. - 0.35 * sm(0., L, h));
      float dp = max(length(rad) - rd, max(-h, h - L)); dp = min(dp, length(q - dir * L) - rd * 0.95);
      if (dp < d) { d = dp; m = P.g > 0.5 ? 3 : (wv > 0.55 && h > L * 0.7 ? 5 : 1); }
    }
  }
  { // peine
    vec3 dir = vec3(0, cos(CAC), sin(CAC)), tn = vec3(0, -sin(CAC), cos(CAC));
    vec3 q = p - dir * (RAD + 0.040); float qn = dot(q, dir), qt = -dot(q, tn);
    float CP8 = DX * 8.; float tcf = floor((p.x + LEN * 0.5) / CP8); float qx = (p.x + LEN * 0.5) - (tcf + 0.5) * CP8;
    int col = int(tcf) * 8 + 4, rw = int(floor((CAC + ROT) / DAg)); float Lc = 0.;
    if (col >= 0 && col < int(NC)) for (int k = -1; k <= 1; k++) for (int cc = -4; cc < 4; cc += 2) Lc = max(Lc, pin(rw + k, clamp(col + cc, 0, int(NC) - 1)).r * 0.056);
    float bend = max(0., Lc - 0.040) * 1.4, pr = clamp(1. - qt / 0.36, 0., 1.);
    float tooth = max(sdBox(vec3(qx, qn - bend * pr * pr, qt - 0.18), vec3(CP8 * 0.30, 0.004, 0.18)), abs(p.x) - LEN * 0.5);
    float base = sdBox(vec3(p.x, qn - 0.012, qt - 0.42), vec3(LEN * 0.5 + 0.06, 0.025, 0.06)) - 0.004;
    float dc = min(tooth, base); if (dc < d) { d = dc; m = 2; }
  }
  { // cabezal
    vec3 dir = vec3(0, cos(CAH), sin(CAH)), tn = vec3(0, -sin(CAH), cos(CAH));
    vec3 q = p - dir * (RAD + 0.085); float qn = dot(q, dir), qt = dot(q, tn);
    float rail = sdBox(vec3(p.x, qn, qt), vec3(LEN * 0.5 + 0.10, 0.035, 0.03)) - 0.004;
    float slit = sdBox(vec3(p.x, qn + 0.040, qt), vec3(LEN * 0.5, 0.003, 0.0025));
    if (rail < d) { d = rail; m = 6; } if (slit < d) { d = slit; m = 7; }
  }
  float ax = max(rr - 0.12, abs(p.x) - LEN * 0.5 - 0.6); if (ax < d) { d = ax; m = 4; }
  if (mat) MAT = m;
  return d;
}
vec3 nor(vec3 p){ const vec2 k = vec2(1, -1); float e = 0.0004;
  return normalize(k.xyy * map(p + k.xyy * e, false) + k.yyx * map(p + k.yyx * e, false) + k.yxy * map(p + k.yxy * e, false) + k.xxx * map(p + k.xxx * e, false)); }
float ao(vec3 p, vec3 n){ float s = 0., w = 1.; for (int i = 1; i <= 3; i++){ float h = 0.008 * float(i); s += (h - map(p + n * h, false)) * w; w *= 0.7; } return clamp(1. - s * 45., 0., 1.); }
vec3 env(vec3 d){
  vec3 c = vec3(0);
  c += vec3(0.6, 0.65, 0.72) * 0.10 * sm(0., -0.6, d.y);
  float k0 = atan(d.x, d.z); c += vec3(0.8, 0.88, 1.0) * 0.9 * sm(0.25, 0.12, abs(k0 - 2.6)) * sm(-0.35, -0.1, d.y) * sm(0.1, -0.05, d.y);
  if (d.y > 0.) { float k = d.z / d.y; c += vec3(0.85, 0.92, 1.0) * 3.0 * sm(0.35, 0.2, abs(k + 0.15)) * sm(0.15, 0.4, d.y); }
  float k = atan(d.x, -d.z); c += vec3(0.8, 0.88, 1.0) * 1.4 * sm(0.18, 0.1, abs(k - 0.9)) * sm(-0.1, 0.1, d.y) * sm(0.7, 0.4, d.y);
  return c;
}
vec3 shade(vec3 p, vec3 d, int m){
  vec3 n = nor(p), r = reflect(d, n); float ci = max(0., -dot(d, n)), oc = ao(p, n);
  vec3 L1 = normalize(vec3(-0.25, 1.0, -0.35)); float dif = max(0., dot(n, L1));
  vec3 c;
  if (m == 0) { float F = 0.04 + 0.96 * pow(1. - ci, 5.); float ring = 0.85 + 0.15 * sin(p.x * 2600.); c = env(r) * F * ring + vec3(0.012, 0.013, 0.016) * (dif + 0.2); }
  else if (m == 1 || m == 4) { float F = 0.55 + 0.45 * pow(1. - ci, 5.); vec3 hv = normalize(L1 - d); c = env(r) * F * 0.9 + vec3(0.9, 0.95, 1.0) * pow(max(0., dot(n, hv)), 180.) * 6. + vec3(0.05, 0.055, 0.06) * dif; }
  else if (m == 2) { float F = 0.25 + 0.75 * pow(1. - ci, 5.); vec3 hv = normalize(L1 - d); c = env(r) * F * 0.5 + vec3(0.8, 0.85, 0.9) * pow(max(0., dot(n, hv)), 40.) * 1.6 + vec3(0.02) * dif; }
  else if (m == 6) { float F = 0.12 + 0.88 * pow(1. - ci, 5.); vec3 hv = normalize(L1 - d); c = env(r) * F * 0.8 + vec3(0.8, 0.85, 0.9) * pow(max(0., dot(n, hv)), 60.) * 1.2; }
  else if (m == 7) c = vec3(0.85, 0.93, 1.0) * 4.0;
  else if (m == 5) c = vec3(0.8, 0.9, 1.0) * 0.35 + env(r) * 0.6;
  else c = vec3(1.0, 0.42, 0.02) * 1.7 + env(r) * 0.3;
  return c * oc;
}
vec3 origen(vec3 ro, vec3 d){
  vec3 sun = normalize(vec3(1.0, 0.25, 0.55)), col = vec3(0);
  float b = dot(ro, d), cc = dot(ro, ro) - 1., ds = b * b - cc, th = -1.;
  if (ds > 0.) th = -b - sqrt(ds);
  if (th > 0.) { vec3 n = ro + d * th; float ndl = dot(n, sun);
    float lim = sm(-0.05, 0.25, ndl) * pow(1. - max(0., -dot(n, d)), 3.) * 1.4;
    float dr = acos(clamp(dot(n, RX), -1., 1.));
    float hot = exp(-dr * dr / 0.00004) * 6. + exp(-dr * dr / 0.002) * 0.25, ring = 0.;
    for (int k = 0; k < 4; k++){ float q = (dr - (OWR - float(k) * 0.16)) / 0.012; ring += exp(-q * q) * (1. - 0.22 * float(k)); }
    col = vec3(0.75, 0.83, 1.0) * lim * 0.55 + vec3(0.8, 0.86, 1.0) * (hot + ring * 0.05 * step(dr, OWR + 0.05)); }
  // cáscaras de onda en el espacio
  float tm = th > 0. ? th : 8., acc = 0.;
  for (int k = 0; k < 40; k++){ float tt = (float(k) + 0.5) / 40. * tm; vec3 q = ro + d * tt; float alt = length(q) - 1.; if (alt < 0.) continue;
    float r = length(q - RX); for (int j = 0; j < 4; j++){ float s = (r - (OWR * 1.15 - float(j) * 0.18)) / 0.012; acc += exp(-s * s) * (1. - 0.22 * float(j)) * exp(-alt * 2.2); } }
  return col + vec3(0.10, 0.085, 0.07) * acc * tm / 40. * 0.5;
}
void main(){
  vec2 q = (uv - 0.5) * vec2(R.x / R.y, 1.);
  vec3 f = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), f)), up = cross(f, rt);
  vec3 d = normalize(f * FL + rt * q.x + up * q.y);
  vec3 c = vec3(0); float dep = 50.;
  if (MODO > 0.5) c = origen(CP, d);
  else {
    float t = 0.;
    for (int i = 0; i < 400; i++){ if (float(i) >= PASOS) break; float h = map(CP + d * t, false); if (h < 0.00015 * (1. + t)) { dep = t; break; } t += max(h * 0.8, 0.00008); if (t > 12.) break; }
    if (dep < 12.) { vec3 p = CP + d * dep; map(p, true); c = shade(p, d, MAT); }
    // la onda en el aire: un brillo frío muy tenue en la cresta
    float tm = min(dep, 6.), acc = 0.; for (int k = 0; k < 24; k++){ vec3 qq = CP + d * ((float(k) + 0.5) / 24. * tm); acc += wave(qq); }
    c += vec3(0.05, 0.055, 0.06) * acc * tm / 24. * 0.4;
  }
  c = mix(c, vec3(1.) - min(c, 1.), FLASH);       // rayo: fotograma en negativo
  o = vec4(c, dep);
}`;

const POST = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, B; uniform vec2 R; uniform float T, GRANO;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 cuv = uv - 0.5; float ab = 0.0016;
  vec3 c = vec3(texture(S, uv + cuv * ab).r, texture(S, uv).g, texture(S, uv - cuv * ab).b);
  c += texture(B, uv).rgb;
  c = 1. - exp(-c * 2.0);
  c = pow(clamp((c - 0.008) / 0.992, 0., 1.), vec3(1.05));
  c *= clamp(1. - 0.5 * (cuv.x * cuv.x * 2.8 + cuv.y * cuv.y * 4.), 0., 1.);
  c += (h(uv * R + T * 61.) - 0.5) * GRANO;
  o = vec4(c, 1);
}`;
const BRILLO = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; uniform int PASO;
void main(){
  if (PASO == 0) { vec3 c = texture(S, uv).rgb; o = vec4(max(c - 0.5, 0.), 1); return; }
  vec3 a = vec3(0); float w = 0.;
  for (int i = -6; i <= 6; i++){ float k = exp(-float(i * i) / 14.); a += texture(S, uv + D * float(i)).rgb * k; w += k; }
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
  // textura de pines (anillo de NROW filas)
  const pins = new Uint8Array(NCOL * NROW * 2);
  const tPin = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tPin);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, NCOL, NROW, 0, gl.RG, gl.UNSIGNED_BYTE, pins);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const fbo = (W, H) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, W, H }; };
  let W = w, H = h, A, B1, B2;
  const dims = () => { canvas.width = W; canvas.height = H; const sw = Math.max(64, Math.round(W * Q.px)), sh = Math.max(64, Math.round(H * Q.px));
    A = fbo(sw, sh); B1 = fbo(sw >> 2, sh >> 2); B2 = fbo(sw >> 2, sh >> 2); };
  dims();
  let dirty = new Set(), escritas = 0;
  const pass = (P, F, setU) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, F ? F.f : null); gl.viewport(0, 0, F ? F.W : W, F ? F.H : H); setU(P.U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return {
    // escribe una fila del espectro (Uint8Array NCOL de largos 0..255 y NCOL de ámbar 0/255) en la fila del anillo r
    fila(r, largo, ambar) { r = ((r % NROW) + NROW) % NROW; const o = r * NCOL * 2;
      for (let i = 0; i < NCOL; i++) { pins[o + 2 * i] = largo[i]; pins[o + 2 * i + 1] = ambar ? ambar[i] : 0; } dirty.add(r); escritas++; },
    get escritas() { return escritas; },
    resize(w2, h2) { W = w2; H = h2; dims(); },
    frame(t, cam, S) {     // S: { rot, wr, modo, owr, rx, flash }
      if (dirty.size) { gl.bindTexture(gl.TEXTURE_2D, tPin);
        const rs = [...dirty].sort((a, b) => a - b); let i = 0;
        while (i < rs.length) { let j = i; while (j + 1 < rs.length && rs[j + 1] === rs[j] + 1) j++;
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rs[i], NCOL, j - i + 1, gl.RG, gl.UNSIGNED_BYTE, pins, rs[i] * NCOL * 2); i = j + 1; }
        dirty.clear(); }
      pass(pE, A, (U) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tPin); gl.uniform1i(U.PIN, 0);
        gl.uniform2f(U.R, A.W, A.H); gl.uniform1f(U.T, t); gl.uniform1f(U.ROT, S.rot); gl.uniform1f(U.WR, S.wr); gl.uniform1f(U.PASOS, Q.pasos);
        gl.uniform1f(U.FL, cam.fl); gl.uniform3fv(U.CP, cam.cp); gl.uniform3fv(U.CT, cam.ct); gl.uniform3fv(U.WS, [-3.0, 3.5, 2.0]);
        gl.uniform1f(U.MODO, S.modo || 0); gl.uniform1f(U.OWR, S.owr || 0.5); gl.uniform3fv(U.RX, S.rx || [-0.35, 0.42, -0.84]); gl.uniform1f(U.FLASH, S.flash || 0); });
      pass(pB, B1, (U) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(U.S, 0); gl.uniform1i(U.PASO, 0); });
      pass(pB, B2, (U) => { gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform1i(U.PASO, 1); gl.uniform2f(U.D, 1 / B1.W, 0); });
      pass(pB, B1, (U) => { gl.bindTexture(gl.TEXTURE_2D, B2.t); gl.uniform1i(U.PASO, 1); gl.uniform2f(U.D, 0, 1 / B1.H); });
      pass(pP, null, (U) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(U.S, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B1.t); gl.uniform1i(U.B, 1); gl.uniform2f(U.R, W, H); gl.uniform1f(U.T, t); gl.uniform1f(U.GRANO, 0.012); });
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
