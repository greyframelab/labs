// VØID_LOOM · VEIL — el VELO (v2). Una tela, no una niebla.
// El velo es geometría: una malla con la forma real de la magnetopausa (Shue et al., 1998) que se pliega como un tejido.
// Se dibuja en la gráfica como cualquier objeto 3D, así que va fluido también en gráficas integradas.
//   VELO      malla de hilos (las líneas del campo); se ve por espesor: donde se pliega, la luz se acumula
//   DESGARRO  con Bz al sur la trama se abre en jirones por el lado del Sol
//   VIENTO    trazos que siguen el flujo alrededor del velo: tantos como densidad, tan largos como velocidad
//   TIERRA    costas reales (Natural Earth) y ciudades reales (GeoNames, por población), girada a la hora UTC real
//   MÁQUINA   órbitas reales en radio, inclinación y periodo; el único color
// Unidades: radios terrestres (RE). El Sol está en -x, el norte en +y.
export const CALIDAD = { ALTA: { nu: 640, nv: 340, aa: 4 }, MEDIA: { nu: 480, nv: 260, aa: 4 }, BAJA: { nu: 340, nv: 190, aa: 2 } };
export const RE_KM = 6371, GEO = 6.62;

export function velo({ v, n, bz }) {
  const pd = Math.max(0.02, 1.67e-6 * n * v * v), r0 = (10.22 + 1.29 * Math.tanh(0.184 * (bz + 8.14))) * pd ** (-1 / 6.6);
  const al = (0.58 - 0.007 * bz) * (1 + 0.024 * Math.log(pd));
  return { pd, r0, al, km: Math.round(r0 * RE_KM), llega: Math.round(1.5e6 / v / 60), fuera: r0 < GEO };
}
// punto subsolar real: hacia dónde mira la Tierra en esta hora UTC
export function solDe(ms) {
  const d = new Date(ms), h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  const n = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
  return { lon: (12 - h) * 15 * Math.PI / 180, dec: -0.409 * Math.cos(2 * Math.PI * (n + 10) / 365.25) };
}

const CAB = `#version 300 es
precision highp float; precision highp int;
`;
const COM = `
uniform mat4 VP; uniform vec3 CP; uniform float F, R0, AL, TEAR, GOLPE, T;
`;
// ---------------------------------------------------------------- velo
const VVS = CAB + COM + `
in vec2 a; out vec3 vP, vN; out vec2 vS; out float vD, vX; out vec2 vE;
vec3 base(vec2 s){ float th = 2.62 * pow(s.y, 0.82), r = R0 * pow(2.0 / (1.0 + cos(th)), AL); return vec3(-cos(th) * r, sin(th) * r * cos(s.x), sin(th) * r * sin(s.x)); }
// pliegues: deformación iterada; anisótropa (los pliegues corren con el flujo, de la nariz a la cola)
vec3 tela(vec2 s){
  vec3 b = base(s); float ro = length(b.yz), k = ro / (ro + R0 * 0.75);
  vec2 e = b.yz / max(ro, 1e-4) * k; float x = (b.x + R0) / R0;
  vec3 c = vec3(e * 3.1, x * 0.42 - F * 0.050), q = c;
  q += 0.42 * sin(q.yzx * 1.7 + vec3(0.0, 1.3, F * 0.031));
  q += 0.27 * sin(q.zxy * 2.9 + vec3(2.1, F * 0.043, 0.7));
  q += 0.150 * sin(q.yzx * 5.3 + vec3(F * 0.06, 0.4, 1.9));
  q += 0.068 * sin(q.zxy * 11.0 + vec3(0.3, 2.2, F * 0.09));
  q += (0.022 + 0.05 * TEAR) * sin(q.yzx * 23.0 + vec3(1.0, F * 0.2, 0.0));
  vec3 d = q - c; float A = R0 * (0.05 + 0.52 * smoothstep(0.0, 1.6, x)) * (1.0 + 0.35 * TEAR);
  float kk = smoothstep(0.0, 0.30, k); vec2 di = b.yz / max(ro, 1e-4) * kk;
  vec3 n = normalize(vec3(-0.35 * (1.0 - k) - 0.02, di));
  vec3 tg = vec3(0.0, -di.y, di.x);
  // golpe: una onda que recorre la tela de la nariz a la cola
  float on = GOLPE > 0.0 ? exp(-pow((x - GOLPE * 2.2) / 0.22, 2.0)) * exp(-GOLPE * 0.5) : 0.0;
  return b + A * (n * d.x * 0.95 + tg * d.y * 1.5 + vec3(d.z * 0.5, 0, 0)) - n * on * R0 * 0.16;
}
void main(){
  vec2 s = vec2(a.x * 6.2831853, a.y); vec3 p0 = tela(s); s.y = max(s.y, 0.012); vec2 h = vec2(0.004, 0.0016);
  vec3 p = tela(s), pu = tela(s + vec2(h.x, 0)), pv = tela(s + vec2(0, h.y));
  vec3 b = base(s), bu = base(s + vec2(h.x, 0)), bv = base(s + vec2(0, h.y));
  vec3 n = cross(pu - p, pv - p); float ar = length(n), a0 = length(cross(bu - b, bv - b));
  float ro = length(b.yz), k = ro / (ro + R0 * 0.75); vE = b.zy / max(ro, 1e-4) * k; if (a.y < 0.012) vE *= a.y / 0.012;
  vP = p0; vN = n / max(ar, 1e-9); vD = clamp(a0 / max(ar, 1e-9), 0.0, 6.0); vS = a; vX = (b.x + R0) / R0;
  gl_Position = VP * vec4(p0, 1);
}`;
const VFS = CAB + COM + `
in vec3 vP, vN; in vec2 vS; in float vD, vX; in vec2 vE; out vec4 o;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// hilo antialias: 1 en el centro del hilo; se funde a su media cuando es más fino que un píxel
float hilo(float x, float w){ float fw = fwidth(x); float d = abs(fract(x) - 0.5) * 2.0; float l = smoothstep(w + fw * 2.0, w - fw * 0.5, d); return mix(l, w, smoothstep(0.30, 0.55, fw)); }
void main(){
  vec3 rd = normalize(vP - CP), n = normalize(vN); float dist = length(vP - CP);
  float nv = abs(dot(n, rd)); vec3 L = vec3(-1, 0, 0);
  // trama: los hilos son las líneas del campo. En la nariz van de polo a polo; en los flancos se dejan llevar hacia la cola
  vec2 e = vE; float lar = e.y * 1.4 + vX * 0.9;
  float ond = e.x + 0.010 * sin(lar * 7.0 + e.x * 30.0);
  // hebras siempre finas: el número de hilos se dobla al acercarse, así nunca hay bandas anchas ni muaré
  float fe = max(fwidth(ond), 1e-7), oc = log2(1.0 / (fe * 4.0)), o0 = floor(oc), fo = oc - o0, f0 = exp2(o0);
  float urd = mix(hilo(ond * f0, 0.42), hilo(ond * f0 * 2.0, 0.42), fo);
  float mech = ns(vec2(ond * 90.0, lar * 1.5)) * 0.5 + ns(vec2(ond * 317.0 + 40.0, lar * 3.0)) * 0.3 + ns(vec2(ond * 23.0, lar * 1.1 + 9.0)) * 0.6;
  float tej = mix(0.42, urd, 0.50) * (0.10 + 1.5 * pow(mech, 2.6)) * 1.9;
  // desgarro: jirones a lo largo del hilo
  float roto = 0.0, filo = 0.0;
  if (TEAR > 0.01) {
    float id = floor(ond * 900.0), az = h2(vec2(id, 3.0)) - 0.5, az2 = h2(vec2(floor(ond * 150.0), 7.0)) - 0.5, fin = smoothstep(0.7, 0.2, fe * 900.0);
    float j = ns(vec2(ond * 8.0 + 5.0, lar * 1.5 - F * 0.006)) * 0.85 + ns(vec2(ond * 37.0, lar * 2.4)) * 0.38 + az2 * 0.10 + az * 0.24 * fin;
    float um = mix(1.4, 0.70, TEAR) + 0.40 * smoothstep(0.5, 2.6, vX);
    float q = j - um; roto = smoothstep(-0.035, 0.03, q); filo = exp(-pow(max(-q, 0.0) / 0.09, 1.4)) * (1.0 - roto);
  }
  // espesor óptico: de canto, o comprimida, la tela acumula luz
  float tau = 0.058 * tej * (0.35 + 0.65 * vD) / max(nv, 0.045);
  float al = (1.0 - exp(-tau)) * (1.0 - roto);
  float cola = smoothstep(4.3, 2.2, vX), cerca = smoothstep(0.25, 2.2, dist);
  // luz: el Sol la baña de lado; a contraluz la atraviesa
  float dif = pow(abs(dot(n, L)), 1.2), con = pow(max(dot(rd, L), 0.0), 3.0);
  vec3 hv = normalize(L - rd); float br = pow(abs(dot(n, hv)), 60.0);
  float sol = mix(1.0, 0.10, smoothstep(0.1, 3.0, vX));
  vec3 cal = vec3(1.0, 0.955, 0.90), fri = vec3(0.46, 0.60, 0.82);
  vec3 c = mix(fri, cal, clamp(sol * 1.1, 0.0, 1.0)) * (0.045 + 1.35 * dif * sol + 0.40 * con * (0.3 + sol) + 0.30 * pow(1.0 - nv, 2.5));
  c += cal * br * 1.6 * sol * (0.4 + 0.6 * urd);
  c += cal * filo * 1.6 * TEAR * (0.3 + 0.7 * sol);
  float on = GOLPE > 0.0 ? exp(-pow((vX - GOLPE * 2.2) / 0.12, 2.0)) * exp(-GOLPE * 0.6) : 0.0; c += cal * on * 2.2;
  al = clamp(al * (1.0 + 3.0 * filo * TEAR), 0.0, 0.96) * cola * cerca;
  if (!gl_FrontFacing) c *= 0.82;                                  // la bóveda, algo más en sombra que la cara de fuera
  o = vec4(c * al, al * 0.86);
}`;
// ---------------------------------------------------------------- Tierra
const TVS = CAB + COM + `in vec3 a; out vec3 vP; uniform float RAD; void main(){ vP = a; gl_Position = VP * vec4(a * RAD, 1); }`;
const TFS = CAB + COM + `
in vec3 vP; out vec4 o; uniform sampler2D TI; uniform vec2 SOL; uniform float AUR, ATM;
void main(){
  vec3 n = normalize(vP), rd = normalize(vP - CP); float dia = -n.x, nv = max(dot(n, -rd), 0.0);
  if (ATM > 0.5) { float g = pow(1.0 - clamp(abs(dot(n, rd)), 0.0, 1.0), 1.0); float b = smoothstep(0.0, 0.42, abs(dot(n, rd)));
    float s = smoothstep(-0.35, 0.5, dia); o = vec4(vec3(0.42, 0.68, 1.0) * b * b * (0.06 + 1.1 * s) * 0.9, 0); return; }
  vec3 N = vec3(-sin(SOL.y), cos(SOL.y), 0), e1 = vec3(-cos(SOL.y), -sin(SOL.y), 0), e2 = cross(N, e1);
  float la = asin(clamp(dot(n, N), -1., 1.)), lo = SOL.x + atan(dot(n, e2), dot(n, e1));
  vec2 uv = vec2(lo / 6.2831853 + 0.5, 0.5 - la / 3.14159265);
  vec2 dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  vec4 t = textureGrad(TI, uv, dx, dy); float noche = smoothstep(0.10, -0.16, dia);
  float tie = t.g, ciu = t.r;
  vec3 c = mix(vec3(0.010, 0.014, 0.022), vec3(0.034, 0.035, 0.038), tie);                       // de noche se intuye la costa
  float d = max(dia, 0.0); c += mix(vec3(0.030, 0.05, 0.08), vec3(0.30, 0.29, 0.27), tie) * d * (0.6 + 0.4 * d);
  vec3 hv = normalize(vec3(-1, 0, 0) - rd); c += vec3(0.9, 0.85, 0.75) * pow(max(dot(n, hv), 0.0), 90.0) * (1.0 - tie) * 0.8 * step(0.0, dia);   // el Sol en el mar
  c += vec3(1.0, 0.76, 0.50) * pow(ciu, 1.7) * noche * 1.6;
  c += vec3(1.0, 0.55, 0.28) * exp(-pow((dia - 0.02) / 0.07, 2.0)) * 0.018;
  c += vec3(0.4, 0.66, 1.0) * pow(1.0 - nv, 3.5) * (0.05 + 0.85 * smoothstep(-0.25, 0.5, dia));
  o = vec4(c, 1);
}`;
// auroras: cortinas en los dos óvalos magnéticos
const AVS = CAB + COM + `
in vec2 a; out vec2 vA; uniform vec2 SOL; uniform float AUR;
void main(){ float ph = a.x * 6.2831853, sg = a.y > 1.5 ? -1.0 : 1.0, h = mod(a.y, 2.0);
  float col = 0.36 + 0.11 * AUR + 0.035 * sin(ph * 5.0 + F * 0.3) + 0.018 * sin(ph * 13.0 - F * 0.5) + 0.05 * cos(ph);
  vec3 n = vec3(sin(col) * cos(ph), sg * cos(col), sin(col) * sin(ph)); float c = cos(SOL.y), s = sin(SOL.y); n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
  vA = vec2(ph, h); gl_Position = VP * vec4(n * (1.012 + h * (0.035 + 0.05 * AUR)), 1); }`;
const AFS = CAB + COM + `
in vec2 vA; out vec4 o; uniform float AUR;
void main(){ float r = 0.5 + 0.5 * sin(vA.x * 190.0 + 3.0 * sin(vA.x * 17.0 + F)) ; r *= 0.5 + 0.5 * sin(vA.x * 31.0 - F * 0.8); float n = 0.5 + 0.5 * cos(vA.x);
  o = vec4(vec3(0.45, 0.95, 1.0) * (0.25 + r) * pow(clamp(1.0 - vA.y, 0.0, 1.0), 1.8) * smoothstep(0.0, 0.08, vA.y) * AUR * (0.25 + 0.75 * n) * 0.9, 0); }`;
// ---------------------------------------------------------------- viento
const WVS = CAB + COM + `
in vec4 a; out float vA; uniform float LAR;
void main(){ float L = 150.0, fin = float(gl_VertexID & 1);
  float x = mod(a.z * L + F * 5.5 * (0.85 + 0.3 * a.w), L) - 62.0 - fin * LAR * (0.5 + a.w);
  float u = x + R0 * 1.12, rs2 = 4.7 * R0 * (0.5 * (u + sqrt(u * u + R0 * R0 * 0.12)));
  float r0 = a.x * 46.0, ro = sqrt(r0 * r0 + rs2 * 1.12), ph = a.y * 6.2831853 + 0.02 * sin(x * 0.2 + a.w * 40.0);
  vec3 p = vec3(x, ro * cos(ph), ro * sin(ph)); float cer = exp(-r0 / (R0 * 0.8));
  vA = (0.05 + 0.34 * cer) * (1.0 - fin) * smoothstep(-62.0, -40.0, x) * smoothstep(80.0, 30.0, x) * smoothstep(3.0, 14.0, length(p - CP)) * (0.35 + 0.65 * a.w);
  gl_Position = VP * vec4(p, 1); }`;
const WFS = CAB + `in float vA; out vec4 o; void main(){ o = vec4(vec3(1.0, 0.93, 0.84) * vA, 0); }`;
// ---------------------------------------------------------------- la máquina
const MVS = CAB + COM + `
in vec4 a; in vec2 b; out float vA; flat out float vK; uniform float ALT; uniform vec2 SOL;
void main(){ float r = a.x, ts = b.x < 0.0 ? 0.0 : T * 0.62 / pow(r, 1.5) * (r < 2.0 ? 0.12 : 0.6), an = a.w + ts, k = abs(b.x);
  vec3 q = vec3(cos(an), 0, sin(an)) * r; float ci = cos(a.y), si = sin(a.y); q = vec3(q.x, q.z * si, q.z * ci); float cn = cos(a.z), sn = sin(a.z); q = vec3(q.x * cn - q.z * sn, q.y, q.x * sn + q.z * cn);
  float c = cos(SOL.y), s = sin(SOL.y); q = vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z);
  float som = q.x > 0.0 && length(q.yz) < 1.0 ? 0.15 : 1.0, dist = length(q - CP);
  float th = acos(clamp(-q.x / r, -1.0, 1.0)), fuera = smoothstep(-0.2, 0.3, r - R0 * pow(2.0 / (1.0 + cos(th)), AL));
  float falla = mix(1.0, step(0.45, fract(sin(floor(T * 9.0) * 12.9 + b.y * 78.2) * 43758.5)) * 1.7, fuera);
  bool leo = r < 2.0; vK = fuera; float px = ALT / 1080.0;
  gl_PointSize = clamp((leo ? 11.0 : 34.0) / dist, leo ? 1.0 : 1.6, leo ? 2.6 : 7.0) * px; if (b.x == -5.0) gl_PointSize = max(1.0, 1.1 * px);
  vA = (b.x == -5.0 ? 0.30 : leo ? 0.42 * smoothstep(17.0, 5.0, dist) : 1.5) * som * falla * (0.4 + 0.6 * b.y);
  gl_Position = VP * vec4(q, 1); }`;
const MFS = CAB + `in float vA; flat in float vK; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d = exp(-dot(p, p) * 2.2); o = vec4(mix(vec3(0.0, 0.86, 1.0), vec3(0.85, 0.97, 1.0), vK * 0.8) * vA * d, 0); }`;
// ---------------------------------------------------------------- post
const QVS = CAB + `in vec2 a; out vec2 uv; void main(){ uv = a * 0.5 + 0.5; gl_Position = vec4(a, 0, 1); }`;
const BAJ = CAB + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; uniform float UM; void main(){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += texture(S, uv + D * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb; c = min(c * 0.25, vec3(12)); o = vec4(max(c - UM, 0.0), 1); }`;
const BLU = CAB + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; void main(){ vec3 c = texture(S, uv).rgb * 0.227; c += (texture(S, uv + D * 1.385).rgb + texture(S, uv - D * 1.385).rgb) * 0.316; c += (texture(S, uv + D * 3.231).rgb + texture(S, uv - D * 3.231).rgb) * 0.0703; o = vec4(c, 1); }`;
const FIN = CAB + `
in vec2 uv; out vec4 o; uniform sampler2D S, B1, B2, TX; uniform vec2 R; uniform float SEED, TXA, FUN, GOL;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + SEED) * 43758.5453); }
void main(){ vec2 d = (uv - 0.5) * (0.0007 + 0.004 * GOL);
  vec3 c = vec3(texture(S, uv + d).r, texture(S, uv).g, texture(S, uv - d).b);
  c += texture(B1, uv).rgb * 0.30 + texture(B2, uv).rgb * 0.34; c *= 1.18;
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0., 1.), vec3(1.0 / 1.9)); c = max(c - 0.018, 0.0) * 1.018;
  float v = length((uv - 0.5) * vec2(R.x / R.y, 1.0)); c *= 1.0 - 0.35 * smoothstep(0.45, 1.15, v);
  c += (h(gl_FragCoord.xy) - 0.5) * 0.011; c *= FUN;
  vec4 t = texture(TX, vec2(uv.x, 1.0 - uv.y)); c *= 1.0 - 0.86 * TXA * smoothstep(0.20, 0.11, uv.y) * smoothstep(0.66, 0.30, uv.x); o = vec4(mix(c, t.rgb, t.a * TXA), 1); }`;

const lcg = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function maquina() {
  const R = lcg(4417), A = [], B = [], add = (r, i, n, f, k) => { A.push(r, i, n, f); B.push(k, R()); };
  const capa = (pl, por, r, inc) => { for (let p = 0; p < pl; p++) for (let s = 0; s < por; s++) add(r + R() * 0.006, inc, p / pl * 6.2832, s / por * 6.2832 + p * 0.37, 1); };
  capa(72, 22, 1.086, 0.925); capa(36, 20, 1.09, 1.70); capa(28, 14, 1.075, 0.75);
  for (let p = 0; p < 6; p++) { for (let s = 0; s < 5; s++) add(4.166, 0.96, p * 1.0472, s * 1.2566 + p, 2); for (let s = 0; s < 420; s++) add(4.166, 0.96, p * 1.0472, s / 420 * 6.2832, -5); }
  for (let s = 0; s < 560; s++) { const c = Math.floor(R() * 16); add(GEO, 0, 0, c / 16 * 6.2832 + (R() - 0.5) * 0.3 + (R() < 0.3 ? R() * 6.28 : 0), 3); }
  for (let s = 0; s < 2600; s++) add(GEO, 0, 0, s / 2600 * 6.2832, -5);
  return { A: new Float32Array(A), B: new Float32Array(B), n: B.length / 2 };
}
const NW = 16000;
function vistas(cp, ct, fov, asp, up = [0, 1, 0]) {
  const s = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nn = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = nn(s(ct, cp)), r = nn(x(f, up)), u = x(r, f), q = 1 / Math.tan((asp < 1 ? 2 * Math.atan(Math.tan(fov / 2) * Math.min(1.6, 1 / Math.sqrt(asp))) : fov) / 2), N = 0.05, Z = 400, A = (Z + N) / (N - Z), B = 2 * Z * N / (N - Z);
  const qx = q / asp, tx = -d(r, cp), ty = -d(u, cp), tz = d(f, cp);
  return new Float32Array([r[0] * qx, u[0] * q, -f[0] * A, f[0], r[1] * qx, u[1] * q, -f[1] * A, f[1], r[2] * qx, u[2] * q, -f[2] * A, f[2], tx * qx, ty * q, tz * A + B, -tz]);
}

export function crearEscena({ canvas, w, h, calidad = 'ALTA', fijo = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: fijo, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float');
  const Q = CALIDAD[calidad] || CALIDAD.ALTA;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P = { velo: prog(VVS, VFS), tie: prog(TVS, TFS), aur: prog(AVS, AFS), vie: prog(WVS, WFS), maq: prog(MVS, MFS), baj: prog(QVS, BAJ), blu: prog(QVS, BLU), fin: prog(QVS, FIN) };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const vao = (ats, idx) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); ats.forEach(([d, n], i) => { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }); if (idx) buf(idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return v; };
  const malla = (nu, nv, f, dim) => { const V = new Float32Array((nu + 1) * (nv + 1) * dim), I = new Uint32Array(nu * nv * 6); let k = 0, q = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) for (const x of f(i / nu, j / nv)) V[k++] = x;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I[q++] = a; I[q++] = b; I[q++] = a + 1; I[q++] = a + 1; I[q++] = b; I[q++] = b + 1; } return [V, I]; };
  const [mv, mi] = malla(Q.nu, Q.nv, (u, v) => [u, 0.00002 + v * v * 0.35 + v * 0.64998], 2), aV = vao([[mv, 2]], mi);
  const [ev, ei] = malla(128, 64, (u, v) => { const a = u * 6.2831853, b = v * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }, 3), aE = vao([[ev, 3]], ei);
  const au = []; for (const s of [0, 2]) for (let i = 0; i < 720; i++) { const a = i / 720, b = (i + 1) / 720; au.push(a, s, a, s + 0.999, b, s, b, s, a, s + 0.999, b, s + 0.999); } const aA = vao([[new Float32Array(au), 2]]);
  const RW = lcg(99), wv = new Float32Array(NW * 8); for (let i = 0; i < NW; i++) { const r = [Math.sqrt(RW()) ** 1.7, RW(), RW(), RW()]; wv.set(r, i * 8); wv.set(r, i * 8 + 4); } const aW = vao([[wv, 4]]);
  const HL = maquina(), aM = vao([[HL.A, 4], [HL.B, 2]]), aQ = vao([[new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]]);
  // Tierra real
  const tT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  const lista = new Promise((ok) => { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tT); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); ok(true); }; im.onerror = () => ok(false); im.src = window.VEIL_TIERRA || new URL('tierra.png', import.meta.url).href; });
  // búferes
  const F = {}; let W = w, H = h, ms = null; const tc = document.createElement('canvas'), tex = gl.createTexture(); let lineas = [], txa = 0;
  const lin = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const fbo = (fw, fh) => { fw = Math.max(2, fw | 0); fh = Math.max(2, fh | 0); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, fw, fh); lin(); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w: fw, h: fh }; };
  function crea() {
    for (const k in F) { gl.deleteFramebuffer(F[k].f); gl.deleteTexture(F[k].t); } if (ms) { gl.deleteFramebuffer(ms.f); gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); }
    canvas.width = W; canvas.height = H; const aa = Math.min(Q.aa, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)?.[0] || 0);
    ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, aa, gl.R11F_G11F_B10F, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, aa, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.d);
    F.M = fbo(W, H); F.A = fbo(W / 4, H / 4); F.B = fbo(W / 4, H / 4); F.C = fbo(W / 16, H / 16); F.D = fbo(W / 16, H / 16); pintaTexto();
  }
  function pintaTexto() {
    const k = Math.min(1, 1920 / Math.max(W, H)), w2 = Math.round(W * k), h2 = Math.round(H * k); tc.width = w2; tc.height = h2; const x = tc.getContext('2d'), s = Math.min(w2, h2) / 1080; x.clearRect(0, 0, w2, h2);
    x.font = `${Math.max(10, Math.round(15 * s))}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`; try { x.letterSpacing = 3 * s + 'px'; } catch (e) {}
    lineas.forEach(([str, col, a], i) => { x.fillStyle = col; x.globalAlpha = a; x.fillText(str, 72 * s, h2 - (72 + 28 * (lineas.length - 1 - i)) * s); });
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); lin();
  }
  crea();
  const st = { v: 400, n: 3, r0: 11, al: 0.58, tear: 0, aur: 0.15 }, obj = { ...st }; let tPrev = null, fase = 0, tG = -99, primero = true;
  const mil = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function estado(d) {
    const V = velo(d), cl = (x) => Math.max(0, Math.min(1, x)); Object.assign(obj, { v: d.v, n: d.n, r0: V.r0, al: V.al, tear: cl((-d.bz - 3) / 14), aur: 0.18 + cl(-d.bz / 15) * 0.82 });
    lineas = [[`${d.fuente}   ${d.ts}   ${Math.round(d.v)} KM/S   ${d.n.toFixed(2)} P/CM³   BZ ${d.bz.toFixed(1)} NT`, '#fff3e4', 0.5], [V.fuera ? `THE VEIL IS ${mil(V.km)} KM AWAY. THE MACHINES ARE OUTSIDE.` : `THE VEIL IS ${mil(V.km)} KM AWAY. THIS WIND ARRIVES IN ${V.llega} MIN.`, '#00dcff', 0.9]]; pintaTexto();
  }
  const usa = (q, set) => { gl.useProgram(q.p); set && set(q.u); };
  const tx = (u, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); };
  function pase(q, dst, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H); usa(q, set); gl.bindVertexArray(aQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // t = segundos de la pieza · cam = {cp, ct, fov, up, texto, fundido, ms (hora UTC para la Tierra)}
  function frame(t, cam, soloEstado) {
    const dt = tPrev == null ? 0 : Math.max(0, Math.min(0.25, t - tPrev)); tPrev = t; const k = primero ? 1 : 1 - Math.exp(-dt / 5); primero = false; for (const q in st) st[q] += (obj[q] - st[q]) * k;
    fase += dt * st.v / 400;                                     // la fase se integra: si cambia el viento, la tela acelera, no salta
    txa += (1 - txa) * (1 - Math.exp(-dt / 0.5));
    if (soloEstado) return;
    const VP = vistas(cam.cp, cam.ct, cam.fov, W / H, cam.up), S = solDe(cam.ms ?? Date.now()), g = t - tG, gol = g >= 0 && g < 9 ? Math.max(1e-3, g * 0.55) : 0;
    const com = (u) => { gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.CP, cam.cp); gl.uniform1f(u.F, fase + 40); gl.uniform1f(u.T, t); gl.uniform1f(u.R0, st.r0); gl.uniform1f(u.AL, st.al); gl.uniform1f(u.TEAR, st.tear); gl.uniform1f(u.GOLPE, gol); if (u.SOL) gl.uniform2f(u.SOL, S.lon, S.dec); if (u.AUR) gl.uniform1f(u.AUR, st.aur); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // Tierra
    const tie = (rad, atm) => { usa(P.tie, (u) => { com(u); gl.uniform1f(u.RAD, rad); gl.uniform1f(u.ATM, atm); tx(u, 'TI', 0, tT); }); gl.bindVertexArray(aE); gl.drawElements(gl.TRIANGLES, ei.length, gl.UNSIGNED_INT, 0); };
    tie(1, 0); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); tie(1.035, 1);
    gl.disable(gl.CULL_FACE); usa(P.aur, com); gl.bindVertexArray(aA); gl.drawArrays(gl.TRIANGLES, 0, au.length / 2);
    // velo por dentro → máquina → velo por fuera → viento
    const tela = (cara) => { gl.enable(gl.CULL_FACE); gl.cullFace(cara); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); usa(P.velo, com); gl.bindVertexArray(aV); gl.drawElements(gl.TRIANGLES, mi.length, gl.UNSIGNED_INT, 0); gl.disable(gl.CULL_FACE); };
    tela(gl.FRONT);
    gl.blendFunc(gl.ONE, gl.ONE); usa(P.maq, (u) => { com(u); gl.uniform1f(u.ALT, H); }); gl.bindVertexArray(aM); gl.drawArrays(gl.POINTS, 0, HL.n);
    tela(gl.BACK);
    gl.blendFunc(gl.ONE, gl.ONE); usa(P.vie, (u) => { com(u); gl.uniform1f(u.LAR, 0.25 + st.v / 420); }); gl.bindVertexArray(aW); gl.drawArrays(gl.LINES, 0, 2 * Math.round(NW * Math.min(1, 0.10 + 0.25 * Math.log1p(st.n))));
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.M.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const baj = (a, b, um) => pase(P.baj, b, (u) => { tx(u, 'S', 0, a.t); gl.uniform2f(u.D, 1 / a.w, 1 / a.h); gl.uniform1f(u.UM, um); }), blu = (a, b, x, y) => pase(P.blu, b, (u) => { tx(u, 'S', 0, a.t); gl.uniform2f(u.D, x / a.w, y / a.h); });
    baj(F.M, F.A, 0.35); blu(F.A, F.B, 1, 0); blu(F.B, F.A, 0, 1); baj(F.A, F.C, 0); blu(F.C, F.D, 1, 0); blu(F.D, F.C, 0, 1); blu(F.C, F.D, 2, 0); blu(F.D, F.C, 0, 2);
    pase(P.fin, null, (u) => { tx(u, 'S', 0, F.M.t); tx(u, 'B1', 1, F.A.t); tx(u, 'B2', 2, F.C.t); tx(u, 'TX', 3, tex); gl.uniform2f(u.R, W, H); gl.uniform1f(u.SEED, (t * 7.13) % 10); gl.uniform1f(u.FUN, cam.fundido ?? 1); gl.uniform1f(u.GOL, gol ? Math.exp(-g * 2) : 0); gl.uniform1f(u.TXA, cam.texto === false ? 0 : cam.texto === 'fijo' ? 1 : txa); });
  }
  return { frame, estado, lista, golpe: (t) => { tG = t; }, salta: () => { primero = true; }, velo: () => ({ r0: st.r0, al: st.al, tear: st.tear, fuera: st.r0 < GEO }), resize: (a, b) => { if (a === W && b === H) return; W = a; H = b; crea(); }, info: () => ({ satelites: 1584 + 720 + 392 + 30 + 560, calidad, triangulos: mi.length / 3 }), fin: () => gl.finish() };
}
