// VØID_LOOM · EVENT HORIZON — la ESCENA (WebGL2, sin librerías).
// Un agujero negro de Schwarzschild en la sala. La luz se curva de verdad: cada píxel lanza un rayo que sigue la geodésica nula
// exacta (x'' = −1,5 h² x / r⁵, radio de Schwarzschild = 1) y puede cruzar varias veces el disco: por eso el disco se ve por encima,
// por delante y por debajo de la sombra.
//   DISCO     hecho del dato. Cada evento real de internet entra por el borde exterior como texto y cae en espiral:
//             fuera se lee (r > 8,6) · luego hexadecimal · luego binario · al borde se estira hasta ser un hilo (espaguetización).
//             El disco gira a la velocidad de Kepler (más rápido cuanto más cerca) y el gas que se acerca brilla más (Doppler).
//   CARRILES  el texto vive en carriles concéntricos. Cada P segundos nace uno nuevo en el borde y todos caen un paso:
//             el borde exterior es AHORA; lo que roza la sombra entró hace ~2,5 min.
//   CHORRO    al minar un bloque de Bitcoin (o con un sismo fuerte), un chorro rojo sale por los polos con el hash como pulsos,
//             y tiñe el gas interior. Es el único color.
//   ANILLO    el anillo de fotones, nítido, alrededor de la sombra.
export const CALIDAD = { ALTA: { px: 1.0, pasos: 340 }, MEDIA: { px: 0.75, pasos: 280 }, BAJA: { px: 0.5, pasos: 220 } };
export const RIN = 2.35, ROUT = 16.0, DS = 0.036, LANES = 96, LEN = 1024, PER = 2.0;
export const DPHI0 = 0.6 * 0.72 * DS;              // ancho angular de un carácter (rad): el texto es invariante de escala
export const CHARS_VUELTA = Math.floor(6.2832 / DPHI0);

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`;
const ESCENA = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
in vec2 uv; out vec4 o;
uniform vec2 R, JIT; uniform float T, PHI, PASOS, FOV, JET, JT, ESTR; uniform vec3 CP, CT;
uniform sampler2D GLY; uniform usampler2D LN; uniform uint HB[8];
const float RIN = ${RIN.toFixed(3)}, ROUT = ${ROUT.toFixed(3)}, DS = ${DS.toFixed(4)}, LNOUT = ${Math.log(ROUT).toFixed(6)};
const float NL = ${LANES}.0, LEN = ${LEN}.0, DPHI0 = ${DPHI0.toFixed(6)}, KP = ${(0.55 * PER / (1.5 * DS)).toFixed(4)};
float h1(float n){ return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float stretchS(float r){ float k = clamp((7.2 - r) / (7.2 - RIN), 0., 1.); return 1. + 14. * pow(k, 2.2); }
float glyph(int c, vec2 g, float lod){
  if (c < 33 || c > 127 || g.x < 0. || g.x > 1. || g.y < 0. || g.y > 1.) return 0.;
  int i = c - 32; vec2 cell = vec2(float(i % 16), float(i / 16));
  return textureLod(GLY, (cell + vec2(0.04 + 0.92 * g.x, 0.02 + 0.96 * g.y)) / vec2(16., 6.), lod).r;
}
int bitAt(int i){ i = ((i % 256) + 256) % 256; return int((HB[i / 32] >> uint(31 - i % 32)) & 1u); }
// el disco en el punto p (en el plano y = 0): emisión (rgb) y opacidad (a)
vec4 disco(vec3 p, vec3 dirObs, float L){
  float r = length(p.xz); if (r < RIN || r > ROUT) return vec4(0);
  float phi = atan(p.z, p.x);
  float q = PHI - (LNOUT - log(r)) / DS, lid = floor(q), fv = fract(q);
  int row = int(mod(lid, NL));
  float kep = KP * (pow(r, -1.5) - pow(ROUT, -1.5));
  float a = mod(-(phi - kep) - h1(lid) * 6.2832, 6.2832);
  float S = stretchS(r), cu = a / (DPHI0 * S), gx = fract(cu); int ci = int(cu);
  float gy = (fv - 0.14) / 0.72;
  float txt = 0.0, heat = 0.0;
  if (ci < int(LEN)) {
    uvec4 d = texelFetch(LN, ivec2(ci, row), 0);
    int code = int(d.r), hexc = int(d.b); heat = float(d.g) / 255.;
    float texel = 0.72 * DS * r / 80.0, lod = log2(max(1.0, L * FOV * 2.0 / R.y / texel));
    float wT = smoothstep(8.2, 9.0, r), wH = smoothstep(5.1, 5.7, r) * (1. - wT), wB = smoothstep(3.25, 3.65, r) * (1. - wT - wH), wS = max(0., 1. - wT - wH - wB);
    float gT = wT > 0. ? glyph(code, vec2(gx, gy), lod) : 0.;
    float gH = wH > 0. ? glyph(hexc > 32 ? hexc : 0, vec2(gx, gy), lod) : 0.;
    float gB = wB > 0. ? glyph(hexc > 32 ? (((code >> (ci % 7)) & 1) == 1 ? 49 : 48) : 0, vec2(gx, gy), lod) : 0.;
    float gS = hexc > 32 ? 0.6 * exp(-pow((fv - 0.5) / 0.16, 2.)) * smoothstep(0., 0.08, gx) * smoothstep(1., 0.92, gx) : 0.;
    txt = (wT * gT + wH * gH + wB * gB + wS * gS) * (0.28 + 0.5 * heat);
  }
  float gas = vn(vec2(a * 34.0, log(r) * 70.0 + PHI * 0.3)) * vn(vec2(a * 9.0 + 3.1, log(r) * 23.0));
  gas = pow(clamp((gas - 0.18) * 2.0, 0., 1.), 2.0);
  float beta = min(0.7, sqrt(0.5 / r)); vec3 tang = vec3(-p.z / r, 0, p.x / r);
  float g = sqrt(1. - beta * beta) / (1. - beta * dot(tang, dirObs)); g *= sqrt(1. - 1. / r);
  float boost = pow(g, 3.8), prof = pow(r / RIN, -1.85) * smoothstep(RIN, RIN + 0.5, r) * (1. - smoothstep(ROUT - 3., ROUT, r));
  float heatR = smoothstep(6., 2.4, r);
  float em = (txt * (2.4 + 6.0 * heatR) + gas * (0.14 + 0.9 * heatR) * ESTR + 0.02 + 0.25 * heatR * heatR) * prof * boost * 2.4;
  float al = clamp(txt * 0.95 + gas * 0.14 + 0.045 + 0.16 * heatR, 0., 0.97);
  float cw = clamp((g - 0.7) * 1.2, 0., 1.);
  vec3 col = em * vec3(1.0, 0.9 + 0.08 * cw, 0.78 + 0.2 * cw);
  float hot = smoothstep(0.9, 0.98, heat) * clamp(txt * 3.0, 0., 1.);                 // los eventos de más peso caen al rojo
  col = mix(col, col.r * vec3(1.25, 0.07, 0.05), hot);
  col += JET * exp(-(r - RIN) / 1.2) * (0.2 + txt) * 0.4 * vec3(1.0, 0.05, 0.04);
  return vec4(col, al);
}
void main(){
  vec2 px = (gl_FragCoord.xy + JIT) / R * 2.0 - 1.0; px.x *= R.x / R.y;
  vec3 fw = normalize(CT - CP), rt = normalize(cross(fw, vec3(0, 1, 0))), up = cross(rt, fw);
  vec3 x = CP, v = normalize(fw + (rt * px.x + up * px.y) * FOV);
  vec3 hv = cross(x, v); float h2v = dot(hv, hv);
  vec3 C = vec3(0); float Tr = 1.0, PR = 0.0, L = 0.0; int cruces = 0; bool dentro = false;
  for (int i = 0; i < 520; i++) {
    if (float(i) >= PASOS) break;
    float r = length(x);
    if (r < 1.0) { dentro = true; break; }
    if (r > 70.0 && dot(x, v) > 0.0) {
      vec3 d = normalize(v); float u = atan(d.z, d.x) * 180., w = asin(clamp(d.y, -1., 1.)) * 180.;
      vec2 cc = floor(vec2(u, w)); float hs = h2(cc * vec2(0.171, 3.117));
      if (hs > 0.992) { vec2 f = vec2(u, w) - cc - 0.5; C += Tr * exp(-dot(f, f) * 140.) * (hs - 0.992) * 110. * vec3(0.85, 0.88, 1.0); }
      break;
    }
    float dt = clamp(0.045 * r * (r < 3.0 ? 0.5 : 1.0), 0.008, 1.2);
    { float qq = (r - 1.5) / 0.018; PR += Tr * exp(-qq * qq) * dt * 0.55; }
    float rp = length(x.xz);
    if (rp > RIN * 0.92 && rp < 9.0 && abs(x.y) < 0.6) {            // bruma de datos sobre y bajo el disco
      float hg = 0.05 + 0.025 * rp, vy = x.y / hg, dens = exp(-vy * vy) * pow(rp / RIN, -2.4) * smoothstep(RIN * 0.92, RIN + 0.4, rp);
      float beta = min(0.7, sqrt(0.5 / rp)); vec3 tang = vec3(-x.z / rp, 0, x.x / rp);
      float gg = sqrt(1. - beta * beta) / (1. - beta * dot(tang, -normalize(v))); float e = dens * pow(gg, 3.6) * dt * 0.075 * ESTR;
      float cw = clamp((gg - 0.7) * 1.2, 0., 1.);
      C += Tr * (e * vec3(1.0, 0.9 + 0.08 * cw, 0.8 + 0.2 * cw) + JET * dens * dt * 0.05 * vec3(1.0, 0.06, 0.05));
    }
    if (JET > 0.0) {                                                 // chorro rojo: el hash del bloque sube en pulsos
      float ay = abs(x.y), da = length(x.xz);
      if (ay > 1.25 && ay < 70.0) {
        float wd = 0.018 + 0.008 * ay;
        float core = exp(-da * da / (wd * wd)), halo = exp(-da * da / (wd * wd * 40.)) * 0.035 * exp(-ay / 4.) + exp(-da * da / (wd * wd * 5.)) * 0.12;
        float seg = (ay - 1.25) / 0.26 - JT * 9.0; float bi = floor(seg), fr = seg - bi;
        float pulse = bitAt(int(bi)) == 1 ? 1.0 : 0.18; pulse *= smoothstep(0., 0.12, fr) * (1. - smoothstep(0.78, 1., fr)) * 0.85 + 0.15;
        float fall = exp(-ay / 13.) * smoothstep(1.25, 2.2, ay) * (1. + 1.5 * exp(-ay / 2.));
        float e = (core * pulse * 3.2 + halo) * fall * JET * dt, wc = core * pulse * fall * JET * dt * 0.9;
        C += Tr * (e * vec3(1.0, 0.055, 0.04) + wc * vec3(0.6, 0.28, 0.25));
      }
    }
    vec3 a = -1.5 * h2v * x / pow(r, 5.0);
    vec3 xn = x + v * dt + 0.5 * a * dt * dt; float rn = length(xn);
    vec3 an = -1.5 * h2v * xn / pow(rn, 5.0);
    vec3 vn2 = v + 0.5 * (a + an) * dt;
    if ((x.y > 0.0) != (xn.y > 0.0) && cruces < 6) {
      float k = x.y / (x.y - xn.y); vec3 p = mix(x, xn, k);
      vec4 dsk = disco(p, -normalize(xn - x), L + dt * k);
      if (dsk.a > 0.0) { cruces++; C += Tr * dsk.rgb; Tr *= 1.0 - dsk.a; if (Tr < 0.01) break; }
    }
    L += dt * length(v); x = xn; v = vn2;
  }
  if (!dentro) C += PR * vec3(1.0, 0.95, 0.88);
  o = vec4(C, 1);
}`;
const COPIA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; void main(){ o = texture(S, uv); }`;
const ACUMULA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S, H; uniform vec2 E; uniform float A;
void main(){ vec3 n = texture(S, uv * E).rgb, p = texture(H, uv).rgb; o = vec4(mix(p, n, A), 1); }`;
const UMBRAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform float U;
void main(){ vec3 c = texture(S, uv).rgb; o = vec4(max(c - U, 0.0), 1); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 DIR;
void main(){ vec3 s = vec3(0); float w[7] = float[](0.2, 0.17, 0.12, 0.08, 0.05, 0.025, 0.012); s += texture(S, uv).rgb * w[0];
  for (int i = 1; i < 7; i++){ s += (texture(S, uv + DIR * float(i)).rgb + texture(S, uv - DIR * float(i)).rgb) * w[i]; } o = vec4(s, 1); }`;
// tonemap fílmico (ACES), desaturación de altas, sombras algo frías, aberración cromática sutil, viñeta, grano fino y capa de sala
const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, B1, B2, AN, TX; uniform vec2 R, HC; uniform float SEED, EXPO, TXA, FUN, GLI, GT, HR;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + SEED) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0., 1.); }
float hg(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
void main(){
  // corrupción del dato al borde del horizonte (GLI: el tráfico real y el chorro): franjas desplazadas en bloques,
  // solo el rojo se separa, y un desgarro vertical a lo largo del chorro
  vec2 q = uv, asp = vec2(R.x / R.y, 1.0); float rr = length((uv - HC) * asp) / max(HR, 1e-3);
  float zona = exp(-pow(max(rr - 1.0, 0.0) / 0.9, 2.0)) * smoothstep(0.0, 0.6, rr), rs = 0.0;
  if (GLI > 0.0 && zona > 0.01) {
    float fil = floor(uv.y * R.y / (3.0 + 9.0 * hg(vec2(floor(uv.y * 40.0), floor(GT * 7.0))))), tk = floor(GT * 9.0 + hg(vec2(fil, 3.1)) * 4.0);
    float hb = hg(vec2(fil, tk));
    if (hb > 1.0 - GLI * 0.5 * zona) { float a = hg(vec2(fil, tk + 7.7)); q.x += (a - 0.5) * 0.07 * GLI * (a > 0.8 ? 2.0 : 1.0); rs = step(0.75, hg(vec2(fil, tk + 3.3))); }
  }
  float dx = abs(uv.x - HC.x) * R.x;
  if (GLI > 0.15 && dx < 10.0) { float seg = floor(uv.y * 14.0 + hg(vec2(floor(uv.x * R.x / 3.0), 1.0)) * 3.0), tk = floor(GT * 11.0);
    if (hg(vec2(seg, tk + floor(uv.x * R.x / 4.0))) > 1.0 - (GLI - 0.15) * 1.1) q.y += (hg(vec2(seg, tk + 5.0)) - 0.5) * 0.08 * GLI; }
  vec2 d = (uv - 0.5) * 0.0024 + vec2(rs * 0.006, 0.0);
  vec3 c = vec3(max(texture(S, q + d).r, texture(S, q).r * rs), texture(S, q).g, texture(S, q - d * (1.0 - rs)).b);
  c += texture(B1, uv).rgb * 0.4 + texture(B2, uv).rgb * 0.18 + texture(AN, uv).rgb * vec3(0.55, 0.6, 0.75) * 0.15;
  c *= EXPO;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), k = clamp((l - 2.0) / 6.0, 0., 1.); c = mix(c, vec3(l), k * 0.5);
  c = aces(c * 0.9);
  float sh = clamp(1.0 - dot(c, vec3(0.333)) * 3.0, 0., 1.); c *= 1.0 - 0.06 * sh * vec3(1.0, 0.4, -0.5);
  float r = length((uv - 0.5) * vec2(R.x / R.y, 1.0) / vec2(R.x / R.y, 1.0)); c *= 1.0 - 0.55 * pow(clamp(r - 0.25, 0., 1.), 1.6);
  c = pow(c, vec3(1.0 / 2.2));
  c += (h(uv * R) - 0.5) * 0.012 * (1.0 - dot(c, vec3(0.333)) * 0.8);
  vec4 tx = texture(TX, vec2(uv.x, 1.0 - uv.y)); c = mix(c, tx.rgb, tx.a * TXA);
  o = vec4(clamp(c, 0., 1.) * FUN, 1);
}`;

// dónde cae el agujero en pantalla (uv) y el radio de su sombra (en alto de pantalla)
function pantallaHoyo(cam, asp) {
  const n = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const fw = n(cam.ct.map((c, i) => c - cam.cp[i])), rt = n(cr(fw, [0, 1, 0])), up = cr(rt, fw), d = cam.cp.map((c) => -c), z = dt(d, fw), F = Math.tan(cam.fov / 2), D = Math.hypot(...d);
  if (z <= 0) return [0.5, 0.5, 0];
  return [(dt(d, rt) / z / F / asp + 1) / 2, (dt(d, up) / z / F + 1) / 2, 2.6 / D / F / 2];
}
// el atlas de glifos: JetBrains Mono, 95 caracteres ASCII + el punto medio (·, en la celda 127) en 16 × 6 celdas
function atlas(fuente) {
  const cw = 48, chh = 80, cv = document.createElement('canvas'); cv.width = cw * 16; cv.height = chh * 6;
  const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff';
  x.font = `400 ${Math.round(chh * 0.78)}px ${fuente}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 96; i++) x.fillText(i === 95 ? '·' : String.fromCharCode(32 + i), (i % 16) * cw + cw / 2, Math.floor(i / 16) * chh + chh * 0.54);
  return cv;
}

// fijo: render determinista (fotos y película): sin acumulación temporal ni resolución adaptable
export function crearEscena({ canvas, w, h, calidad = 'ALTA', fijo = false, fuente = '"JetBrains Mono", ui-monospace, monospace' } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: fijo, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const Q = CALIDAD[calidad] || CALIDAD.ALTA;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); p.u = {}; return p; };
  const U = (p, n) => (n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)));
  const P = { esc: prog(VS, ESCENA), cop: prog(VS, COPIA), acu: prog(VS, ACUMULA), umb: prog(VS, UMBRAL), blur: prog(VS, BLUR), fin: prog(VS, FINAL) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const fbo = (fw, fh) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w: fw, h: fh }; };
  // glifos (con mipmaps: el texto lejano no parpadea)
  const gly = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, gly);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(fuente)); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // carriles: RGBA8UI · R = carácter · G = calor (lo recién llegado arde más) · B = carácter hexadecimal · A = fuente
  const ln = gl.createTexture(), lnData = new Uint8Array(LEN * LANES * 4); gl.bindTexture(gl.TEXTURE_2D, ln);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, LEN, LANES, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, lnData);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const sucias = new Set();
  // capa de sala (texto en pantalla, solo en el museo)
  const tc = document.createElement('canvas'), tex = gl.createTexture();
  let W = w, H = h, F = {};
  function crea() {
    const tope = fijo ? 1 : Math.min(1, Math.sqrt(2.4e6 / (W * H * Q.px * Q.px)));
    const sw = Math.max(64, Math.round(W * Q.px * tope)), shh = Math.max(36, Math.round(H * Q.px * tope));
    F = { S: fbo(sw, shh), H0: fbo(sw, shh), H1: fbo(sw, shh), M: fbo(W, H), A: fbo(W >> 2, H >> 2), B: fbo(W >> 2, H >> 2), C: fbo(W >> 3, H >> 3), D: fbo(W >> 3, H >> 3), E: fbo(W >> 2, H >> 2), G: fbo(W >> 2, H >> 2) };
    canvas.width = W; canvas.height = H; tc.width = W; tc.height = H; sala(salaPrev);
  }
  let salaPrev = null, pintor = null;
  function sala(estado) {          // estado → la capa de texto (la pinta quien la conoce: main.js pasa la función)
    salaPrev = estado; const x = tc.getContext('2d'); x.clearRect(0, 0, W, H);
    if (estado && pintor) pintor(x, W, H, estado);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  crea();
  // escribe en el carril 'row' a partir de la posición 'pos' (bytes: código, calor, hex, fuente)
  function escribe(row, pos, bytes) {
    row = ((row % LANES) + LANES) % LANES; const o = (row * LEN + pos) * 4;
    if (pos <= 0) lnData.fill(0, row * LEN * 4, (row + 1) * LEN * 4);
    lnData.set(bytes.subarray(0, Math.max(0, Math.min(bytes.length, (LEN - pos) * 4))), o); sucias.add(row);
  }
  function sube() {
    if (!sucias.size) return; gl.bindTexture(gl.TEXTURE_2D, ln);
    for (const r of sucias) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, LEN, 1, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, lnData.subarray(r * LEN * 4, (r + 1) * LEN * 4));
    sucias.clear();
  }
  function pase(p, dst, setup) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
    gl.useProgram(p); setup && setup(p); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const tx = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U(p, n), i); };
  let esc = 1, ema = 16.7, nF = 0, tReal = null, cpPrev = null, tCorte = -99, hist = 0, fr = 0;
  const HB = new Uint32Array(8);
  // frame(t, cam, ev): cam = { cp, ct, fov }, ev = { phi (fase de carriles), jet (0..1), jt (tiempo del chorro), estr (gas), expo, texto, fundido, seco }
  function frame(t, cam, ev = {}) {
    sube();
    const ahoraMs = performance.now(), dReal = tReal == null ? 16.7 : Math.min(250, ahoraMs - tReal); tReal = ahoraMs;
    if (!fijo) { ema += (dReal - ema) * 0.08; if (++nF % 12 === 0) { if (ema > 19.5) esc = Math.max(0.4, esc * 0.9); else if (ema < 14.5) esc = Math.min(1, esc * 1.04); } }
    const salto = cpPrev && Math.hypot(cam.cp[0] - cpPrev[0], cam.cp[1] - cpPrev[1], cam.cp[2] - cpPrev[2]) > 1.0; cpPrev = cam.cp.slice(); if (salto) tCorte = t;
    const desde = t - tCorte, dts = Math.max(0.004, dReal / 1000);
    let A = fijo ? 1 : 1 - Math.exp(-dts / 0.05);
    if (!fijo && !ev.seco && desde < 0.8) A = Math.min(A, 1 - Math.exp(-dts / (0.06 + 0.3 * (1 - desde / 0.8))));
    if (ev.seco && desde < 0.05) A = 1;
    if (ev.acumula != null) A = ev.acumula;
    const ew = Math.max(32, Math.round(F.S.w * esc)), eh = Math.max(18, Math.round(F.S.h * esc));
    fr = (fr + 1) % 4096; const jx = fijo && ev.jit ? ev.jit[0] : (Math.random() - 0.5), jy = fijo && ev.jit ? ev.jit[1] : (Math.random() - 0.5);
    gl.disable(gl.BLEND);
    pase(P.esc, { f: F.S.f, w: ew, h: eh }, (p) => {
      gl.uniform2f(U(p, 'R'), ew, eh); gl.uniform2f(U(p, 'JIT'), jx, jy); gl.uniform1f(U(p, 'T'), t); gl.uniform1f(U(p, 'PHI'), ev.phi || 0);
      gl.uniform1f(U(p, 'PASOS'), Q.pasos); gl.uniform1f(U(p, 'FOV'), Math.tan(cam.fov / 2)); gl.uniform1f(U(p, 'JET'), ev.jet || 0); gl.uniform1f(U(p, 'JT'), ev.jt || 0);
      gl.uniform1f(U(p, 'ESTR'), ev.estr == null ? 1 : ev.estr); gl.uniform3fv(U(p, 'CP'), cam.cp); gl.uniform3fv(U(p, 'CT'), cam.ct);
      gl.uniform1uiv(U(p, 'HB'), ev.hb || HB); tx(p, 'GLY', 0, gly);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ln); gl.uniform1i(U(p, 'LN'), 1);
    });
    const Hp = hist ? F.H1 : F.H0, Hn = hist ? F.H0 : F.H1; hist ^= 1;
    pase(P.acu, Hn, (p) => { tx(p, 'S', 0, F.S.t); tx(p, 'H', 1, Hp.t); gl.uniform2f(U(p, 'E'), ew / F.S.w, eh / F.S.h); gl.uniform1f(U(p, 'A'), A); });
    pase(P.cop, F.M, (p) => tx(p, 'S', 0, Hn.t));
    const bl = (src, dst, dx, dy) => pase(P.blur, dst, (p) => { tx(p, 'S', 0, src.t); gl.uniform2f(U(p, 'DIR'), dx / dst.w, dy / dst.h); });
    pase(P.umb, F.E, (p) => { tx(p, 'S', 0, F.M.t); gl.uniform1f(U(p, 'U'), 0.85); });
    bl(F.E, F.A, 1, 0); bl(F.A, F.B, 0, 1); bl(F.B, F.A, 2, 0); bl(F.A, F.B, 0, 2);
    bl(F.B, F.C, 2, 0); bl(F.C, F.D, 0, 2); bl(F.D, F.C, 4, 0); bl(F.C, F.D, 0, 4);
    pase(P.umb, F.E, (p) => { tx(p, 'S', 0, F.M.t); gl.uniform1f(U(p, 'U'), 4.0); });
    bl(F.E, F.G, 4, 0); bl(F.G, F.E, 10, 0); bl(F.E, F.G, 22, 0);
    pase(P.fin, null, (p) => { tx(p, 'S', 0, F.M.t); tx(p, 'B1', 1, F.B.t); tx(p, 'B2', 2, F.D.t); tx(p, 'AN', 3, F.G.t); tx(p, 'TX', 4, tex);
      gl.uniform2f(U(p, 'R'), W, H); gl.uniform1f(U(p, 'SEED'), (t * 7.13) % 97); gl.uniform1f(U(p, 'EXPO'), ev.expo || 1);
      gl.uniform1f(U(p, 'TXA'), ev.texto === false ? 0 : 1); gl.uniform1f(U(p, 'FUN'), ev.fundido == null ? 1 : ev.fundido);
      const hc = pantallaHoyo(cam, W / H); gl.uniform2f(U(p, 'HC'), hc[0], hc[1]); gl.uniform1f(U(p, 'HR'), hc[2]);
      gl.uniform1f(U(p, 'GLI'), ev.gli || 0); gl.uniform1f(U(p, 'GT'), t); });
  }
  return {
    frame, escribe, sala,
    carriles: () => lnData.slice(),
    cargaCarriles(d) { lnData.set(d.subarray ? d : new Uint8Array(d)); for (let r = 0; r < LANES; r++) sucias.add(r); },
    pintor: (f) => { pintor = f; sala(salaPrev); },
    resize(w2, h2) { W = w2; H = h2; crea(); },
    info: () => ({ calidad, escala: esc, ms: ema }),
    fin: () => { gl.finish(); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
  };
}
