// VØID_LOOM · VEIL — la ESCENA (v3). Láminas translúcidas, color espectral y la máquina detrás.
//   VELO      tres láminas con la forma real de la magnetopausa (Shue et al., 1998), plegadas. Son vidrio esmerilado: desenfocan lo que hay
//             detrás y descomponen la luz del Sol (cálida en la nariz, violeta en los flancos, fría en la cola)
//   DESGARRO  con Bz al sur las láminas se abren en jirones y el borde arde
//   VIENTO    trazos que rodean el velo: tantos como densidad, tan largos como velocidad
//   TIERRA    costas reales (Natural Earth), ciudades reales (GeoNames), girada a la hora UTC; auroras con sus colores reales
//   MÁQUINA   el anillo geoestacionario (42.164 km): satélites, tubos y cables. Radio y número son reales; el tamaño y los cables, de la obra
// Todo es geometría y un par de desenfoques: pensado para ir fluido en gráficas integradas.
// Unidades: radios terrestres (RE). El Sol está en -x, el norte en +y.
export const CALIDAD = { ALTA: { nu: 420, nv: 230, aa: 4, capas: 3 }, MEDIA: { nu: 340, nv: 190, aa: 4, capas: 2 }, BAJA: { nu: 240, nv: 130, aa: 2, capas: 2 } };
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
const RUIDO = `
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
uniform sampler2D NZ; uniform highp sampler3D N3;
float nt(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(NZ, (i + f + 0.5) / 256.0, 0.0).r; }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(N3, (i + f + 0.5) / 32.0, 0.0).r; }
`;
// ESPECTRO: 0 rojo-naranja (hacia el Sol) → magenta → violeta → azul → cian (la cola)
const ESP = `
vec3 esp(float x){ x = clamp(x, 0.0, 1.0); vec3 a = vec3(1.0, 0.30, 0.05), b = vec3(1.0, 0.06, 0.34), c = vec3(0.42, 0.10, 1.0), d = vec3(0.02, 0.38, 1.0), e = vec3(0.0, 0.95, 0.86);
  return x < 0.25 ? mix(a, b, x * 4.0) : x < 0.5 ? mix(b, c, x * 4.0 - 1.0) : x < 0.75 ? mix(c, d, x * 4.0 - 2.0) : mix(d, e, x * 4.0 - 3.0); }
`;
// ---------------------------------------------------------------- velo
const VVS = CAB + COM + `
in vec2 a; out vec3 vP, vN; out float vD, vX; out vec2 vE; uniform vec2 CAPA;   // CAPA = escala, fase
vec3 base(vec2 s){ float th = 2.62 * pow(s.y, 0.82), r = R0 * pow(2.0 / (1.0 + cos(th)), AL); return vec3(-cos(th) * r, sin(th) * r * cos(s.x), sin(th) * r * sin(s.x)); }
// pliegues: deformación iterada; anisótropa (los pliegues corren con el flujo, de la nariz a la cola)
vec3 tela(vec2 s){
  vec3 b = base(s); float ro = length(b.yz), k = ro / (ro + R0 * 0.75);
  vec2 e = b.yz / max(ro, 1e-4) * k; float x = (b.x + R0) / R0;
  vec3 c = vec3(e * 3.1, x * 0.42 - F * 0.050 + CAPA.y), q = c;
  q += 0.42 * sin(q.yzx * 1.7 + vec3(0.0, 1.3, F * 0.031));
  q += 0.27 * sin(q.zxy * 2.9 + vec3(2.1, F * 0.043, 0.7));
  q += 0.150 * sin(q.yzx * 5.3 + vec3(F * 0.06, 0.4, 1.9));
  q += 0.068 * sin(q.zxy * 11.0 + vec3(0.3, 2.2, F * 0.09));
  q += (0.022 + 0.022 * TEAR) * sin(q.yzx * 23.0 + vec3(1.0, F * 0.2, 0.0));
  vec3 d = q - c; float A = R0 * (0.05 + 0.52 * smoothstep(0.0, 1.6, x)) * (1.0 + 0.35 * TEAR);
  float kk = smoothstep(0.0, 0.30, k); vec2 di = b.yz / max(ro, 1e-4) * kk;
  vec3 n = normalize(vec3(-0.35 * (1.0 - k) - 0.02, di));
  vec3 tg = vec3(0.0, -di.y, di.x);
  // golpe: una onda que recorre la tela de la nariz a la cola
  float on = GOLPE > 0.0 ? exp(-pow((x - GOLPE * 2.2) / 0.22, 2.0)) * exp(-GOLPE * 0.5) : 0.0;
  return CAPA.x * b + A * (n * d.x * 0.95 + tg * d.y * 1.5 + vec3(d.z * 0.5, 0, 0)) - n * on * R0 * 0.16;
}
void main(){
  vec2 s = vec2(a.x * 6.2831853, a.y); vec3 p0 = tela(s); s.y = max(s.y, 0.012); vec2 h = vec2(0.006, 0.0024);
  vec3 p = tela(s), pu = tela(s + vec2(h.x, 0)), pv = tela(s + vec2(0, h.y));
  vec3 b = base(s), bu = base(s + vec2(h.x, 0)), bv = base(s + vec2(0, h.y));
  vec3 n = cross(pu - p, pv - p); float ar = length(n), a0 = length(cross(bu - b, bv - b));
  float ro = length(b.yz), k = ro / (ro + R0 * 0.75); vE = b.zy / max(ro, 1e-4) * k; if (a.y < 0.012) vE *= a.y / 0.012;
  vP = p0; vN = n / max(ar, 1e-9); vD = clamp(a0 / max(ar, 1e-9), 0.0, 5.0); vX = (b.x + R0) / R0;
  gl_Position = VP * vec4(p0, 1);
}`;
const VFS = CAB + COM + RUIDO + ESP + `
in vec3 vP, vN; in float vD, vX; in vec2 vE; out vec4 o; uniform sampler2D B1; uniform vec2 R, CAPA; uniform float PESO;
float hilo(float x, float w){ float fw = fwidth(x), d = abs(fract(x) - 0.5) * 2.0; return mix(smoothstep(w + fw * 2.0, w - fw * 0.5, d), w, smoothstep(0.30, 0.55, fw)); }
void main(){
  float dist = length(vP - CP), vis = smoothstep(4.3, 2.3, vX) * smoothstep(0.3, 2.6, dist) * PESO; if (vis < 0.004) discard;
  vec3 rd = (vP - CP) / dist, n = normalize(vN); if (dot(n, rd) > 0.0) n = -n; float nv = max(dot(n, -rd), 0.0);
  vec2 e = vE; float lar = e.y * 1.4 + vX * 0.9, ond = e.x + 0.010 * sin(lar * 7.0 + e.x * 30.0) + CAPA.y;
  float veta = nt(vec2(ond * 34.0, lar * 1.3)) * 0.65 + nt(vec2(ond * 130.0, lar * 2.6)) * 0.35;                  // aguas del vidrio, a lo largo del campo
  // desgarro
  float roto = 0.0, filo = 0.0;
  if (TEAR > 0.01) {
    float cer = smoothstep(5.0, 14.0, dist), fe = max(fwidth(ond), 1e-7), az = h2(vec2(floor(ond * 700.0), 3.0)) - 0.5, az2 = h2(vec2(floor(ond * 120.0), 7.0)) - 0.5;
    float j = nt(vec2(ond * 8.0 + 5.0, lar * 1.5 - F * 0.006)) * 0.85 + nt(vec2(ond * 37.0, lar * 2.4)) * 0.38 + az2 * 0.13 * cer + az * 0.22 * smoothstep(0.7, 0.2, fe * 700.0) * cer;
    float q = j - (mix(1.4, 0.70, TEAR) + 0.40 * smoothstep(0.5, 2.6, vX)); roto = smoothstep(-0.03, 0.02, q); filo = exp(-pow(max(-q, 0.0) / 0.055, 1.3)) * (1.0 - roto) * TEAR;
  }
  // vidrio esmerilado: lo de detrás, desenfocado y desviado; cada color se desvía distinto
  vec2 uv = gl_FragCoord.xy / R; vec3 nn = n + (veta - 0.5) * 0.35 * vec3(0.3, 1.0, 0.7); vec2 dv = (mat3(VP) * nn).xy; dv = dv / (length(dv) + 0.6) * 0.055;
  vec3 det = vec3(texture(B1, uv + dv * 0.8).r, texture(B1, uv + dv).g, texture(B1, uv + dv * 1.25).b);
  float canto = pow(1.0 - nv, 3.0), can2 = pow(1.0 - nv, 9.0), den = clamp(vD * 0.35, 0.0, 1.0);
  // interferencia: el grosor cambia con el pliegue y con las aguas
  float gr = 1.1 + 1.5 * veta + 0.9 * den + 0.35 * sin(lar * 2.2 + ond * 9.0), fase = gr * (0.35 + 0.65 * nv);
  vec3 irq = 0.5 + 0.5 * cos(6.2831853 * (fase * vec3(1.0, 1.24, 1.55) + vec3(0.0, 0.06, 0.16)));
  float sx = clamp(vX / 3.1 + (veta - 0.5) * 0.30 + CAPA.y * 0.05, 0.0, 1.0); vec3 tin = esp(sx);
  vec3 L = vec3(-1, 0, 0), hv = normalize(L - rd); float sol = mix(1.0, 0.16, smoothstep(0.1, 3.0, vX));
  float dif = pow(abs(dot(n, L)), 1.5), con = pow(max(dot(rd, L), 0.0), 3.0), br = pow(max(abs(dot(n, hv)), 0.0), 90.0);
  float man = ns(vec2(ond * 3.1 + 2.0, lar * 0.55 - F * 0.004)) * 0.62 + ns(vec2(ond * 8.0, lar * 1.1 + 7.0)) * 0.38; man = smoothstep(0.44, 0.80, man);
  float cuerpo = 0.0035 + man * (0.022 + 0.10 * den * veta) + canto * (0.10 + 0.42 * man) * (0.25 + 0.75 * veta);
  vec3 c = tin * mix(vec3(1.0), irq * 1.9, 0.55) * cuerpo * (0.55 + 0.9 * sol + 0.35 * con);
  c += mix(tin, vec3(1.0, 0.96, 0.92), 0.75) * can2 * (0.18 + 0.62 * man) * (0.55 + 0.6 * sol) * (0.4 + 0.8 * veta);                                          // el canto de la lámina casi blanco
  c += mix(tin, vec3(1.0, 0.86, 0.72), 0.45) * pow(br, 1.6) * 0.24 * sol * pow(veta, 2.5) * 2.4 + esp(sx * 0.7) * dif * sol * 0.030 * (0.2 + 1.6 * man) * (0.4 + veta);
  float fe2 = max(fwidth(ond), 1e-7), oc = log2(1.0 / (fe2 * 9.0)), o0 = floor(oc); float ur = mix(hilo(ond * exp2(o0), 0.16), hilo(ond * exp2(o0) * 2.0, 0.16), oc - o0);
  c += tin * ur * (0.018 + 0.05 * man + 0.30 * canto) * (0.2 + veta) * 0.7;
  float on = GOLPE > 0.0 ? exp(-pow((vX - GOLPE * 2.2) / 0.10, 2.0)) * exp(-GOLPE * 0.6) : 0.0; c += (vec3(1.0, 0.9, 0.8) * 0.7 + tin) * on * 1.6;
  float al = clamp(0.07 + 0.30 * den * veta * man + 0.50 * canto, 0.0, 0.80);
  c += det * al * mix(vec3(1.0), tin * 1.6, 0.35) * 1.05;
  c += (vec3(1.0, 0.10, 0.06) * pow(filo, 1.5) * 0.55 + vec3(1.0, 0.62, 0.34) * pow(filo, 7.0) * 1.1) * (0.25 + 0.75 * veta); al = max(al, filo * 0.35);
  float cola = vis * (1.0 - roto);
  o = vec4(c * cola, al * cola);
}`;
// ---------------------------------------------------------------- Tierra
const TVS = CAB + COM + `in vec3 a; out vec3 vP; uniform float RAD; void main(){ vP = a; gl_Position = VP * vec4(a * RAD, 1); }`;
const TFS = CAB + COM + RUIDO + ESP + `
in vec3 vP; out vec4 o; uniform sampler2D TI; uniform vec2 SOL; uniform float AUR, ATM;
void main(){
  vec3 n = normalize(vP), rd = normalize(vP - CP); float dia = -n.x, nv = max(dot(n, -rd), 0.0);
  if (ATM > 0.5) { float b = smoothstep(0.0, 0.50, abs(dot(n, rd))), s = smoothstep(-0.45, 0.5, dia);                 // aire: fino, con capa de luz propia verdosa de noche
    vec3 c = mix(vec3(0.10, 0.42, 0.62), vec3(0.40, 0.70, 1.0), s) * b * b * (0.16 + 1.5 * s); c += vec3(1.0, 0.32, 0.12) * b * b * exp(-pow((dia + 0.05) / 0.16, 2.0)) * 0.55; o = vec4(c, 0); return; }
  vec3 N = vec3(-sin(SOL.y), cos(SOL.y), 0), e1 = vec3(-cos(SOL.y), -sin(SOL.y), 0), e2 = cross(N, e1);
  float la = asin(clamp(dot(n, N), -1., 1.)), lo = SOL.x + atan(dot(n, e2), dot(n, e1));
  vec2 uv = vec2(lo / 6.2831853 + 0.5, 0.5 - la / 3.14159265), dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  vec4 t = textureGrad(TI, uv, dx, dy); float tie = t.g, ciu = t.r, noche = smoothstep(0.12, -0.18, dia);
  float h1 = textureGrad(TI, uv, dx * 14.0 + vec2(0.0022, 0), dy * 14.0 + vec2(0, 0.0044)).r, h2_ = textureGrad(TI, uv, dx * 30.0 + vec2(0.011, 0), dy * 30.0 + vec2(0, 0.022)).r;   // resplandor de las ciudades
  vec3 g = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo)); float rel = n3(g * 22.0) * 0.5 + n3(g * 55.0) * 0.3 + n3(g * 130.0) * 0.2;
  // nubes: remolinos finos, encendidos por debajo
  vec3 q = g * 3.2 + vec3(T * 0.0015, 0, 0); q += 0.7 * vec3(n3(q * 1.7), n3(q * 1.7 + 9.0), n3(q * 1.7 + 21.0)); float nu = n3(q * 2.1) * 0.5 + n3(q * 5.0) * 0.3 + n3(q * 12.0) * 0.2; nu = smoothstep(0.50, 0.78, nu);
  float zona = n3(g * 2.3 + 4.0) * 0.6 + n3(g * 6.0) * 0.4; vec3 neon = esp(smoothstep(0.34, 0.68, zona));
  vec3 c = mix(vec3(0.004, 0.008, 0.016), vec3(0.016, 0.018, 0.026) * (0.5 + rel), tie);
  float costa = clamp(fwidth(tie) * 1.2, 0.0, 1.0); c += vec3(0.05, 0.16, 0.22) * costa * noche * 0.5;
  float d = max(dia, 0.0); c += mix(vec3(0.02, 0.045, 0.08), vec3(0.26, 0.24, 0.21) * (0.4 + rel), tie) * d; c += vec3(0.55, 0.56, 0.6) * nu * d * 0.8;
  vec3 hv = normalize(vec3(-1, 0, 0) - rd); c += vec3(1.0, 0.75, 0.5) * pow(max(dot(n, hv), 0.0), 70.0) * (1.0 - tie) * 1.4 * step(0.0, dia);
  vec3 luz = mix(vec3(1.0, 0.72, 0.42), neon, 0.30) * pow(ciu, 1.8) * 1.9 + mix(vec3(1.0, 0.34, 0.10), neon, 0.70) * pow(h1, 1.4) * 0.62 + neon * pow(h2_, 1.3) * (0.35 + 0.9 * (1.0 - tie)) * 0.55;
  c += luz * noche * (1.0 - 0.72 * nu); c += (neon * h2_ * 2.2 + vec3(0.02, 0.028, 0.04)) * nu * noche * 0.55;
  c += mix(vec3(0.08, 0.35, 0.55), vec3(0.4, 0.7, 1.0), smoothstep(-0.2, 0.5, dia)) * pow(1.0 - nv, 3.2) * (0.14 + 0.9 * smoothstep(-0.25, 0.5, dia));
  o = vec4(c, 1);
}`;
// auroras: tres cortinas por polo. Verde abajo (oxígeno, 100 km), rojo arriba (oxígeno, 250 km), violeta en el filo (nitrógeno)
const AVS = CAB + COM + `
in vec3 a; out vec3 vA; uniform vec2 SOL; uniform float AUR;
void main(){ float ph = a.x * 6.2831853, sg = a.y > 1.5 ? -1.0 : 1.0, h = mod(a.y, 2.0), k = a.z;
  float col = 0.31 + 0.055 * k + 0.12 * AUR + 0.030 * sin(ph * 5.0 + F * 0.3 + k * 2.0) + 0.016 * sin(ph * 13.0 - F * 0.5 + k) + 0.007 * sin(ph * 41.0 + F * 0.9) + 0.05 * cos(ph);
  vec3 n = vec3(sin(col) * cos(ph), sg * cos(col), sin(col) * sin(ph)); float c = cos(SOL.y), s = sin(SOL.y); n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
  vA = vec3(ph, h, k); gl_Position = VP * vec4(n * (1.010 + h * (0.055 + 0.07 * AUR)), 1); }`;
const AFS = CAB + COM + `
in vec3 vA; out vec4 o; uniform float AUR;
void main(){ float r = 0.5 + 0.5 * sin(vA.x * 190.0 + 3.0 * sin(vA.x * 17.0 + F) + vA.z * 5.0); r *= 0.45 + 0.55 * sin(vA.x * 31.0 - F * 0.8 + vA.z); float n = 0.5 + 0.5 * cos(vA.x), h = vA.y;
  vec3 c = vec3(0.10, 1.0, 0.45) * exp(-pow((h - 0.16) / 0.17, 2.0)) * 1.3 + vec3(1.0, 0.10, 0.28) * exp(-pow((h - 0.58) / 0.26, 2.0)) * 0.55 + vec3(0.55, 0.15, 1.0) * exp(-pow((h - 0.03) / 0.05, 2.0)) * 0.9;
  o = vec4(c * (0.22 + max(r, 0.0)) * smoothstep(1.0, 0.7, h) * smoothstep(0.0, 0.05, h) * (0.35 + 0.9 * AUR) * (0.22 + 0.78 * n) * (1.0 - 0.22 * vA.z) * 1.15, 0); }`;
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
const WFS = CAB + `in float vA; out vec4 o; void main(){ o = vec4(vec3(1.0, 0.78, 0.55) * vA * 1.3, 0); }`;
// ---------------------------------------------------------------- la máquina: metal con luz del Sol, luz de la Tierra y reflejo del velo
const LUZ = ESP + `
vec3 cielo(vec3 d){ float x = d.x * 0.5 + 0.5; vec3 c = esp(x) * (0.030 + 0.20 * pow(1.0 - abs(d.y), 3.0)); c += vec3(1.0, 0.86, 0.7) * pow(max(-d.x, 0.0), 160.0) * 26.0 + vec3(1.0, 0.45, 0.2) * pow(max(-d.x, 0.0), 6.0) * 0.18; return c; }
vec3 metal(vec3 p, vec3 n, vec3 rd, vec3 alb, float bri){ vec3 rf = reflect(rd, n), at = -normalize(p); float nv = max(dot(n, -rd), 0.0), fr = 0.12 + 0.88 * pow(1.0 - nv, 5.0);
  float ds = max(-n.x, 0.0), dt = max(dot(n, at), 0.0), so = p.x > 0.0 && length(p.yz) < 1.0 ? 0.0 : 1.0;
  vec3 c = alb * (vec3(1.0, 0.88, 0.74) * ds * 1.05 * so + vec3(0.10, 0.22, 0.42) * dt * 0.30 + vec3(0.010, 0.012, 0.02)); c += cielo(rf) * fr * bri + vec3(0.12, 0.34, 0.7) * pow(max(dot(rf, at), 0.0), 7.0) * fr * bri * 0.9; return c; }
`;
// satélites: caja, alas, plato y mástil, repetidos por instancia
const SVS = CAB + COM + `
in vec4 a; in vec3 b; in vec4 ia; in vec2 ib; out vec3 vP, vN, vL; flat out vec4 vI; uniform vec2 SOL; uniform float TAM, FUERA;
void main(){ float r = ia.x, an = ia.w + T * 0.62 / pow(r, 1.5) * 0.6; vec3 q = vec3(cos(an), 0, sin(an)) * r, t = vec3(-sin(an), 0, cos(an)), u = vec3(0, 1, 0);
  float ci = cos(ia.y), si = sin(ia.y), cn = cos(ia.z), sn = sin(ia.z), c = cos(SOL.y), s = sin(SOL.y);
  mat3 M1 = mat3(1, 0, 0, 0, ci, -si, 0, si, ci), M2 = mat3(cn, 0, sn, 0, 1, 0, -sn, 0, cn), M3 = mat3(c, s, 0, -s, c, 0, 0, 0, 1), M = M3 * M2 * M1;
  q = M * q; t = M * t; u = M * u; vec3 w = normalize(q);
  float es = TAM * (0.7 + 0.8 * ib.y); vec3 l = a.xyz, nl = b;
  if (a.w > 0.5 && a.w < 1.5) { float g = ib.y * 6.28 + T * 0.02; float cg = cos(g), sg = sin(g); l.xz = mat2(cg, sg, -sg, cg) * l.xz; nl.xz = mat2(cg, sg, -sg, cg) * nl.xz; }                 // las alas buscan el Sol
  mat3 B = mat3(t, u, w); vec3 p = q + B * l * es + u * (ib.y - 0.5) * 0.10; vN = B * nl; vP = p; vL = a.xyz; vI = vec4(a.w, ib, 0.0); gl_Position = VP * vec4(p, 1); }`;
const SFS = CAB + COM + LUZ + RUIDO + `
in vec3 vP, vN, vL; flat in vec4 vI; out vec4 o; uniform float FUERA;
void main(){ vec3 rd = normalize(vP - CP), n = normalize(vN); if (dot(n, rd) > 0.0) n = -n; float dist = length(vP - CP), k = vI.x; vec3 c;
  float falla = mix(1.0, step(0.5, fract(sin(floor(T * 9.0) * 12.9 + vI.z * 78.2) * 43758.5)) * 1.8, FUERA); vec3 ne = mix(vec3(0.0, 0.86, 1.0), esp(fract(vI.z * 3.1)), 0.55);
  if (k < 0.5) { vec2 g = fract(vL.xy * 7.0 + vL.z * 5.0); float ju = smoothstep(0.0, 0.05, min(g.x, g.y)), pl = h2(floor(vL.xy * 7.0 + vL.z * 5.0) + vI.z * 40.0); c = metal(vP, n, rd, mix(vec3(0.30, 0.18, 0.07), vec3(0.11, 0.11, 0.13), step(0.45, pl)) * (0.35 + 0.65 * ju), 1.1); c += ne * step(0.93, pl) * ju * 2.4 * falla; }
  else if (k < 1.5) { vec2 g = fract(vec2(vL.x * 9.0, vL.y * 14.0)); float ju = smoothstep(0.0, 0.07, min(g.x, g.y)); c = metal(vP, n, rd, vec3(0.012, 0.022, 0.06) * (0.4 + ju), 1.5); c += vec3(0.02, 0.05, 0.16) * ju * 0.5; float bo = smoothstep(0.86, 0.98, abs(vL.y) / 0.42); c += ne * bo * 0.7 * falla; }
  else if (k < 2.5) c = metal(vP, n, rd, vec3(0.20, 0.20, 0.23), 1.2);
  else if (k > 4.5) c = metal(vP, n, rd, vec3(0.45, 0.42, 0.40), 1.4) + ne * 0.10;
  else if (k > 3.5) { vec2 g = abs(fract(vL.xy * 16.0) - 0.5); float re = smoothstep(0.40, 0.47, max(g.x, g.y)); c = metal(vP, n, rd, mix(vec3(0.030, 0.030, 0.038), vec3(0.30, 0.24, 0.16), re), 0.9); }
  else c = ne * 5.0 * falla;
  o = vec4(c * smoothstep(0.02, 0.10, dist), 1); }`;
// tubos: haces de cables que siguen el anillo. La malla se concentra junto a la cámara
const UVS = CAB + COM + `
in vec2 a; in vec4 ia; in vec4 ib; out vec3 vP, vN; out vec2 vS; flat out vec4 vI; uniform float ANG; uniform vec2 SOL;
// ia: dr, dy, grosor, fase · ib: serpenteo, tipo, color, giro
vec3 eje(float an){ float w = ib.w * an + ia.w; vec2 d = vec2(ia.x, ia.y) + ib.x * vec2(cos(w), sin(w)) + 0.35 * ib.x * vec2(sin(w * 2.7 + 1.0), cos(w * 3.3)); float r = 6.62 + d.x; return vec3(cos(an) * r, d.y, sin(an) * r); }
void main(){ float x = a.x * 2.0 - 1.0, an = ANG + sign(x) * pow(abs(x), 3.4) * 3.1415926, h = 0.0015; vec3 p = eje(an), t = normalize(eje(an + h) - p), w = normalize(vec3(cos(an), 0, sin(an))), u = normalize(cross(t, w)); w = cross(u, t);
  float f = a.y * 6.2831853, gr = ia.z; float c = cos(SOL.y), s = sin(SOL.y); mat3 M = mat3(c, s, 0, -s, c, 0, 0, 0, 1);
  float col = ib.y < 0.5 ? 1.0 + 0.55 * smoothstep(0.90, 0.94, abs(fract(an * 28.0 / 6.2831853 * 6.0 + ia.w) * 2.0 - 1.0)) : 1.0;                                                         // abrazaderas
  vec3 n = w * cos(f) + u * sin(f); p += n * gr * col; vP = M * p; vN = M * n; vS = vec2(an, a.y); vI = vec4(ib.yz, ia.zw); gl_Position = VP * vec4(vP, 1); }`;
const UFS = CAB + COM + LUZ + RUIDO + `
in vec3 vP, vN; in vec2 vS; flat in vec4 vI; out vec4 o; uniform float FUERA;
void main(){ vec3 rd = normalize(vP - CP), n = normalize(vN); float dist = length(vP - CP); vec3 c, ne = esp(vI.y);
  if (vI.x < 0.5) { float an = fract(vS.x * 520.0), ab = smoothstep(0.90, 0.94, abs(fract(vS.x * 28.0 / 6.2831853 * 6.0 + vI.w) * 2.0 - 1.0)); float ri = smoothstep(0.0, 0.25, an) * smoothstep(1.0, 0.75, an); ri = mix(ri, 0.8, smoothstep(0.25, 0.6, fwidth(vS.x * 520.0)));
    c = metal(vP, n, rd, mix(vec3(0.030, 0.032, 0.040) * (0.35 + ri), vec3(0.26, 0.25, 0.25), ab), mix(0.9, 1.4, ab)); c += ne * ab * smoothstep(0.03, 0.0, abs(fract(vS.y * 1.0) - 0.5) - 0.02) * 1.6; }
  else { float ap = fract(sin(floor(T * 11.0) + vI.w * 9.0) * 4758.5), pul = pow(0.5 + 0.5 * sin(vS.x * 60.0 - T * 1.3 + vI.w * 7.0), 14.0) + pow(0.5 + 0.5 * sin(vS.x * 23.0 + T * 0.8 + vI.w * 3.0), 30.0) * 2.0; float nv = max(dot(n, -rd), 0.0);
    c = ne * (0.55 + 2.6 * pul) * (0.35 + 0.65 * nv) + vec3(1.0) * pow(nv, 5.0) * (0.10 + 1.1 * pul); c *= mix(1.0, step(0.4, ap), FUERA); }
  o = vec4(c * smoothstep(0.01, 0.06, dist), 1); }`;
// órbitas bajas y GPS: puntos y trazas finas
const MVS = CAB + COM + `
in vec4 a; in vec2 b; out float vA; flat out float vK; uniform float ALT; uniform vec2 SOL;
void main(){ float r = a.x, ts = b.x < 0.0 ? 0.0 : T * 0.62 / pow(r, 1.5) * (r < 2.0 ? 0.12 : 0.6), an = a.w + ts, k = abs(b.x);
  vec3 q = vec3(cos(an), 0, sin(an)) * r; float ci = cos(a.y), si = sin(a.y); q = vec3(q.x, q.z * si, q.z * ci); float cn = cos(a.z), sn = sin(a.z); q = vec3(q.x * cn - q.z * sn, q.y, q.x * sn + q.z * cn);
  float c = cos(SOL.y), s = sin(SOL.y); q = vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z); float som = q.x > 0.0 && length(q.yz) < 1.0 ? 0.25 : 1.0, dist = length(q - CP), px = ALT / 1080.0; bool leo = r < 2.0, geo = r > 6.0;
  gl_PointSize = b.x == -5.0 ? max(1.0, 1.1 * px) : clamp((leo ? 11.0 : 34.0) / dist, leo ? 1.0 : 1.6, leo ? 2.4 : 6.0) * px; vK = leo ? 0.0 : geo ? 2.0 : 1.0;
  vA = (b.x == -5.0 ? (geo ? 0.5 * smoothstep(4.0, 12.0, dist) : 0.22) : leo ? 0.40 * smoothstep(17.0, 5.0, dist) : geo ? 1.2 * smoothstep(3.0, 9.0, dist) : 1.3) * som * (0.4 + 0.6 * b.y); gl_Position = VP * vec4(q, 1); }`;
const MFS = CAB + `in float vA; flat in float vK; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d = exp(-dot(p, p) * 2.2); o = vec4((vK < 0.5 ? vec3(0.55, 0.9, 1.0) : vK < 1.5 ? vec3(1.0, 0.12, 0.45) : vec3(0.0, 0.86, 1.0)) * vA * d, 0); }`;
// ---------------------------------------------------------------- post
const QVS = CAB + `in vec2 a; out vec2 uv; void main(){ uv = a * 0.5 + 0.5; gl_Position = vec4(a, 0, 1); }`;
const BAJ = CAB + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; uniform float UM; void main(){ vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += min(texture(S, uv + D * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, vec3(9)); c *= 0.25; o = vec4(max(c - UM, 0.0), 1); }`;
const SUM = CAB + `in vec2 uv; out vec4 o; uniform sampler2D S, B2; void main(){ o = vec4(texture(S, uv).rgb + 0.6 * texture(B2, uv).rgb, 1); }`;
const BLU = CAB + `in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 D; void main(){ vec3 c = texture(S, uv).rgb * 0.227; c += (texture(S, uv + D * 1.385).rgb + texture(S, uv - D * 1.385).rgb) * 0.316; c += (texture(S, uv + D * 3.231).rgb + texture(S, uv - D * 3.231).rgb) * 0.0703; o = vec4(c, 1); }`;
const FIN = CAB + `
in vec2 uv; out vec4 o; uniform sampler2D S, B1, B2, AN, TX; uniform vec2 R; uniform float SEED, TXA, FUN, GOL;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + SEED) * 43758.5453); }
void main(){ vec2 q = uv - 0.5, d = q * dot(q, q) * (0.010 + 0.02 * GOL);
  vec3 c = vec3(texture(S, uv + d).r, texture(S, uv).g, texture(S, uv - d).b);
  c += texture(B1, uv).rgb * 0.34 + texture(B2, uv).rgb * 0.42 + texture(AN, uv).rgb * vec3(0.55, 0.75, 1.0) * 0.30; c *= 1.12;
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0., 1.), vec3(1.0 / 1.95)); c = max(c - 0.022, 0.0) * 1.022;
  float v = length(q * vec2(R.x / R.y, 1.0)); c *= 1.0 - 0.42 * smoothstep(0.45, 1.15, v);
  c += (h(gl_FragCoord.xy) - 0.5) * 0.012; c *= FUN;
  vec4 t = texture(TX, vec2(uv.x, 1.0 - uv.y)); c *= 1.0 - 0.80 * TXA * smoothstep(0.20, 0.11, uv.y) * smoothstep(0.66, 0.30, uv.x); o = vec4(mix(c, t.rgb, t.a * TXA), 1); }`;

const lcg = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function orbitas() {
  const R = lcg(4417), A = [], B = [], add = (r, i, n, f, k) => { A.push(r, i, n, f); B.push(k, R()); };
  const capa = (pl, por, r, inc) => { for (let p = 0; p < pl; p++) for (let s = 0; s < por; s++) add(r + R() * 0.006, inc, p / pl * 6.2832, s / por * 6.2832 + p * 0.37, 1); };
  capa(72, 22, 1.086, 0.925); capa(36, 20, 1.09, 1.70); capa(28, 14, 1.075, 0.75);
  for (let p = 0; p < 6; p++) for (let s = 0; s < 420; s++) add(4.166, 0.96, p * 1.0472, s / 420 * 6.2832, -5);
  for (let s = 0; s < 2600; s++) add(GEO, 0, 0, s / 2600 * 6.2832, -5);
  const S = [], SB = [];
  for (let s = 0; s < 560; s++) { const c = Math.floor(R() * 16), f = c / 16 * 6.2832 + (R() - 0.5) * 0.3 + (R() < 0.3 ? R() * 6.28 : 0); S.push(GEO, 0, 0, f); const k = R(); SB.push(3, k); add(GEO, 0, 0, f, 3); }
  for (let p = 0; p < 6; p++) for (let s = 0; s < 5; s++) { S.push(4.166, 0.96, p * 1.0472, s * 1.2566 + p); SB.push(2, R()); add(4.166, 0.96, p * 1.0472, s * 1.2566 + p, 2); }
  return { A: new Float32Array(A), B: new Float32Array(B), n: B.length / 2, S: new Float32Array(S), SB: new Float32Array(SB), ns: SB.length / 2 };
}
// un satélite: posición + pieza (0 caja, 1 ala, 2 metal claro, 3 luz) y normal
function satelite() {
  const P = [], N = [], tri = (a, b, c, k) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { P.push(...p, k); N.push(...n.map((v) => v / l)); } };
  const caja = (x, y, z, a, b, c, k) => { const V = (i) => [x + (i & 1 ? a : -a), y + (i & 2 ? b : -b), z + (i & 4 ? c : -c)]; for (const [p, q, r, s] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) { tri(V(p), V(q), V(r), k); tri(V(p), V(r), V(s), k); } };
  caja(0, 0, 0, 0.30, 0.42, 0.30, 0); caja(0.0, 0.0, -0.40, 0.22, 0.30, 0.12, 0); caja(0.1, 0.48, 0.05, 0.12, 0.07, 0.12, 2); caja(-0.16, -0.50, 0, 0.06, 0.10, 0.06, 2);
  for (const s of [-1, 1]) { caja(s * 0.42, 0, 0, 0.13, 0.025, 0.025, 2); for (let i = 0; i < 4; i++) caja(s * (0.92 + i * 0.74), 0, 0, 0.35, 0.42, 0.010, 1); caja(s * 3.55, 0, 0, 0.012, 0.42, 0.02, 3); }
  const pl = (cx, cy, cz, r, d) => { const n = 28; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (t, j) => { const u = j / 4; return [cx + Math.cos(t) * r * u, cy + Math.sin(t) * r * u, cz - d * u * u]; }; for (let j = 0; j < 4; j++) { const k = j === 3 ? 5 : 4; tri(q(a, j), q(b, j + 1), q(a, j + 1), k); if (j) tri(q(a, j), q(b, j), q(b, j + 1), k); } } caja(cx, cy, cz - d * 1.5, 0.018, 0.018, 0.05, 3); };
  pl(0.42, 0.62, -0.42, 0.34, 0.12); pl(-0.42, 0.60, -0.40, 0.26, 0.10); caja(0.42, 0.62, -0.62, 0.015, 0.015, 0.12, 2);
  caja(0, -0.95, -0.1, 0.010, 0.42, 0.010, 2); caja(0, -1.38, -0.1, 0.022, 0.022, 0.022, 3); caja(0.31, 0.2, 0.1, 0.012, 0.16, 0.02, 3); caja(-0.31, -0.1, -0.1, 0.012, 0.22, 0.02, 3);
  return { P: new Float32Array(P), N: new Float32Array(N), n: N.length / 3 };
}
// el haz: tubos gruesos oscuros, cables medianos y fibras de luz, trenzados alrededor del anillo
function haz() {
  const R = lcg(77), A = [], B = []; const add = (dr, dy, g, s, tipo, col, giro) => { A.push(dr, dy, g, R() * 6.28); B.push(s, tipo, col, giro); };
  add(0.02, -0.20, 0.036, 0.010, 0, 0.8, 9); add(-0.07, -0.165, 0.024, 0.014, 0, 0.1, 14); add(0.09, -0.16, 0.020, 0.012, 0, 0.35, 11); add(0.03, 0.235, 0.022, 0.018, 0, 0.6, 12);
  for (let i = 0; i < 11; i++) add(-0.02 + (R() - 0.5) * 0.20, -0.16 + (R() - 0.5) * 0.10, 0.0045 + 0.006 * R(), 0.022 + 0.05 * R(), 0, R(), 16 + 34 * R());
  for (let i = 0; i < 7; i++) add((R() - 0.5) * 0.20, (i < 5 ? -0.16 : 0.22) + (R() - 0.5) * 0.09, 0.0022 + 0.0022 * R(), 0.03 + 0.05 * R(), 1, [0.02, 0.28, 0.98, 0.9, 0.42, 0.16, 0.72][i], 14 + 24 * R());
  return { A: new Float32Array(A), B: new Float32Array(B), n: B.length / 4 };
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
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); const cb = /in vec\d b;/.test(v) ? 1 : 0; if (cb) gl.bindAttribLocation(p, 1, 'b'); if (/\bia;/.test(v)) { gl.bindAttribLocation(p, 1 + cb, 'ia'); gl.bindAttribLocation(p, 2 + cb, 'ib'); } gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P = { velo: prog(VVS, VFS), tie: prog(TVS, TFS), aur: prog(AVS, AFS), vie: prog(WVS, WFS), sat: prog(SVS, SFS), tub: prog(UVS, UFS), maq: prog(MVS, MFS), baj: prog(QVS, BAJ), blu: prog(QVS, BLU), sum: prog(QVS, SUM), fin: prog(QVS, FIN) };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  // ats: [datos, componentes, divisor]
  const vao = (ats, idx) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); ats.forEach(([d, n, dv], i) => { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); if (dv) gl.vertexAttribDivisor(i, dv); }); if (idx) buf(idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return v; };
  const malla = (nu, nv, f, dim) => { const V = new Float32Array((nu + 1) * (nv + 1) * dim), I = new Uint32Array(nu * nv * 6); let k = 0, q = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) for (const x of f(i / nu, j / nv)) V[k++] = x;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I[q++] = a; I[q++] = b; I[q++] = a + 1; I[q++] = a + 1; I[q++] = b; I[q++] = b + 1; } return [V, I]; };
  const [mv, mi] = malla(Q.nu, Q.nv, (u, v) => [u, 0.00002 + v * v * 0.35 + v * 0.64998], 2), aV = vao([[mv, 2]], mi);
  const [ev, ei] = malla(128, 64, (u, v) => { const a = u * 6.2831853, b = v * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }, 3), aE = vao([[ev, 3]], ei);
  const au = []; for (const k of [0, 1, 2]) for (const s of [0, 2]) for (let i = 0; i < 900; i++) { const a = i / 900, b = (i + 1) / 900; for (let j = 0; j < 4; j++) { const p = s + j / 4 * 0.999, q = s + (j + 1) / 4 * 0.999; au.push(a, p, k, a, q, k, b, p, k, b, p, k, a, q, k, b, q, k); } } const aA = vao([[new Float32Array(au), 3]]);
  const RW = lcg(99), wv = new Float32Array(NW * 8); for (let i = 0; i < NW; i++) { const r = [Math.sqrt(RW()) ** 1.7, RW(), RW(), RW()]; wv.set(r, i * 8); wv.set(r, i * 8 + 4); } const aW = vao([[wv, 4]]);
  const OR = orbitas(), aM = vao([[OR.A, 4], [OR.B, 2]]), SA = satelite(), aS = vao([[SA.P, 4], [SA.N, 3], [OR.S, 4, 1], [OR.SB, 2, 1]]), HZ = haz();
  const [uv_, ui] = malla(Q.nu * 2, 16, (u, v) => [u, v], 2), aU = vao([[uv_, 2], [HZ.A, 4, 1], [HZ.B, 4, 1]], ui), aQ = vao([[new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]]);
  // ruido: 256² y 32³, siempre el mismo
  const RN = lcg(5), oct = (n) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = RN() * 256; return a; }, tN = gl.createTexture(), tN3 = gl.createTexture(); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tN); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, oct(65536)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, tN3); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, oct(32768)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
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
    F.M = fbo(W, H); F.A = fbo(W / 4, H / 4); F.B = fbo(W / 4, H / 4); F.C = fbo(W / 16, H / 16); F.D = fbo(W / 16, H / 16); F.E = fbo(W / 4, H / 4); F.G = fbo(W / 4, H / 4); pintaTexto();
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
  const CAPAS = [[1.0, 0, 1.0], [1.10, 1.9, 0.75], [0.90, 4.1, 0.55]].slice(0, Q.capas); let quiere = 1, tercera = 1;
  function frame(t, cam, soloEstado) {
    const dt = tPrev == null ? 0 : Math.max(0, Math.min(0.25, t - tPrev)); tPrev = t; const k = primero ? 1 : 1 - Math.exp(-dt / 5); primero = false; for (const q in st) st[q] += (obj[q] - st[q]) * k;
    fase += dt * st.v / 400;                                     // la fase se integra: si cambia el viento, la tela acelera, no salta
    txa += (1 - txa) * (1 - Math.exp(-dt / 0.5));
    tercera += Math.max(-dt / 3, Math.min(dt / 3, quiere - tercera)); if (soloEstado) return;
    const VP = vistas(cam.cp, cam.ct, cam.fov, W / H, cam.up), S = solDe(cam.ms ?? Date.now()), g = t - tG, gol = g >= 0 && g < 9 ? Math.max(1e-3, g * 0.55) : 0, fuera = Math.max(0, Math.min(1, (GEO - st.r0) / 0.4 + 0.2)) * (st.r0 < GEO + 0.08 ? 1 : 0);
    const com = (u) => { gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.CP, cam.cp); gl.uniform1f(u.F, fase + 40); gl.uniform1f(u.T, t); gl.uniform1f(u.R0, st.r0); gl.uniform1f(u.AL, st.al); gl.uniform1f(u.TEAR, st.tear); gl.uniform1f(u.GOLPE, gol); if (u.NZ) gl.uniform1i(u.NZ, 6); if (u.N3) gl.uniform1i(u.N3, 7); if (u.SOL) gl.uniform2f(u.SOL, S.lon, S.dec); if (u.AUR) gl.uniform1f(u.AUR, st.aur); if (u.FUERA) gl.uniform1f(u.FUERA, fuera); };
    const lienzo = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.viewport(0, 0, W, H); }, resuelve = (d) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, d.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
    const baj = (a, b, um) => pase(P.baj, b, (u) => { tx(u, 'S', 0, a.t); gl.uniform2f(u.D, 1 / a.w, 1 / a.h); gl.uniform1f(u.UM, um); }), blu = (a, b, x, y) => pase(P.blu, b, (u) => { tx(u, 'S', 0, a.t); gl.uniform2f(u.D, x / a.w, y / a.h); });
    const nieblas = (um) => { baj(F.M, F.A, um); blu(F.A, F.B, 1, 0); blu(F.B, F.A, 0, 1); baj(F.A, F.C, 0); blu(F.C, F.D, 1, 0); blu(F.D, F.C, 0, 1); blu(F.C, F.D, 2, 0); blu(F.D, F.C, 0, 2); };
    lienzo(); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // 1 · lo sólido: la Tierra y la máquina
    const tie = (rad, atm) => { usa(P.tie, (u) => { com(u); gl.uniform1f(u.RAD, rad); gl.uniform1f(u.ATM, atm); tx(u, 'TI', 0, tT); }); gl.bindVertexArray(aE); gl.drawElements(gl.TRIANGLES, ei.length, gl.UNSIGNED_INT, 0); };
    tie(1, 0);
    usa(P.sat, (u) => { com(u); gl.uniform1f(u.TAM, 0.034); }); gl.bindVertexArray(aS); gl.drawArraysInstanced(gl.TRIANGLES, 0, SA.n, OR.ns);
    const cd = Math.cos(S.dec), sd = Math.sin(S.dec), cx = cam.cp[0] * cd + cam.cp[1] * sd, dA = Math.hypot(Math.hypot(cx, cam.cp[2]) - GEO, cam.cp[1] * cd - cam.cp[0] * sd);
    if (dA < 9) { usa(P.tub, (u) => { com(u); gl.uniform1f(u.ANG, Math.atan2(cam.cp[2], cx)); }); gl.bindVertexArray(aU); gl.drawElementsInstanced(gl.TRIANGLES, ui.length, gl.UNSIGNED_INT, 0, HZ.n); }
    // 2 · la luz: aire, auroras, órbitas
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); tie(1.05, 1); gl.disable(gl.CULL_FACE);
    usa(P.aur, com); gl.bindVertexArray(aA); gl.drawArrays(gl.TRIANGLES, 0, au.length / 3);
    usa(P.maq, (u) => { com(u); gl.uniform1f(u.ALT, H); }); gl.bindVertexArray(aM); gl.drawArrays(gl.POINTS, 0, OR.n);
    // 3 · lo que se verá a través del vidrio, desenfocado
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); resuelve(F.M); nieblas(0); pase(P.sum, F.B, (u) => { tx(u, 'S', 0, F.A.t); tx(u, 'B2', 1, F.C.t); });
    // 4 · las láminas, de la cara de dentro a la de fuera
    lienzo(); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const dentro = Math.hypot(...cam.cp) < st.r0 * 1.2; gl.bindVertexArray(aV);
    for (const cara of [gl.FRONT, gl.BACK]) { gl.cullFace(cara); for (const [e, f, pe] of dentro ? CAPAS : [...CAPAS].reverse()) { const pw = f > 4 ? pe * tercera : pe; if (pw < 0.01) continue; usa(P.velo, (u) => { com(u); tx(u, 'B1', 0, F.B.t); gl.uniform2f(u.R, W, H); gl.uniform2f(u.CAPA, e, f); gl.uniform1f(u.PESO, pw); }); gl.drawElements(gl.TRIANGLES, mi.length, gl.UNSIGNED_INT, 0); } }
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE); usa(P.vie, (u) => { com(u); gl.uniform1f(u.LAR, 0.25 + st.v / 420); }); gl.bindVertexArray(aW); gl.drawArrays(gl.LINES, 0, 2 * Math.round(NW * Math.min(1, 0.10 + 0.25 * Math.log1p(st.n))));
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    // 5 · resplandor, destello horizontal y acabado
    resuelve(F.M); nieblas(0.30); blu(F.A, F.E, 3, 0); blu(F.E, F.G, 9, 0); blu(F.G, F.E, 22, 0);
    pase(P.fin, null, (u) => { tx(u, 'S', 0, F.M.t); tx(u, 'B1', 1, F.A.t); tx(u, 'B2', 2, F.C.t); tx(u, 'AN', 3, F.E.t); tx(u, 'TX', 4, tex); gl.uniform2f(u.R, W, H); gl.uniform1f(u.SEED, (t * 7.13) % 10); gl.uniform1f(u.FUN, cam.fundido ?? 1); gl.uniform1f(u.GOL, gol ? Math.exp(-g * 2) : 0); gl.uniform1f(u.TXA, cam.texto === false ? 0 : cam.texto === 'fijo' ? 1 : txa); });
  }
  return { alivio: (si) => { quiere = si ? 0 : 1; }, frame, estado, lista, golpe: (t) => { tG = t; }, salta: () => { primero = true; }, velo: () => ({ r0: st.r0, al: st.al, tear: st.tear, fuera: st.r0 < GEO }), resize: (a, b) => { if (a === W && b === H) return; W = a; H = b; crea(); }, info: () => ({ satelites: 1584 + 720 + 392 + 30 + 560, calidad, triangulos: mi.length / 3 }), fin: () => gl.finish() };
}
