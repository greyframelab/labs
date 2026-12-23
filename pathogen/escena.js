// VØID_LOOM · PATHOGEN — la ESCENA (WebGL2, sin librerías).
// Internet como un cuerpo: un campo inmenso de cables negros y húmedos, con torres de servidores al fondo.
//   HERIDA   cada URL de malware nueva (URLhaus, abuse.ch) muerde el cuerpo: se abre un cráter, sale un fogonazo y la infección
//            crece desde ahí en pistas de circuito sobre la carne. La URL, desactivada (hxxp), queda grabada en una placa implantada.
//   HACES    cada URL que sigue en línea levanta un haz de luz: el bosque de haces es el número de infecciones vivas ahora mismo.
//   CICATRIZ cuando alguien tumba una URL, su haz se apaga y la infección se enfría en una cicatriz blanca.
//   ESPORAS  la herida más reciente suelta esporas que suben por su haz.
// Un solo acento: verde terminal (infección digital). Todo lo demás, negro y blanco frío.
import { GLOBAL, HEROE, PLACA, VEL, TORRES, pinta, mancha, placa as pintaPlaca, desactiva, etiqueta } from './infeccion.js';

export const CALIDAD = { ALTA: { px: 0.8, pasos: 150 }, MEDIA: { px: 0.66, pasos: 120 }, BAJA: { px: 0.5, pasos: 90 } };
export const MAXH = 64;

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`;

const RUIDO = `float hh(float x){ return fract(sin(x * 12.9898 + 4.1) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(NZ, (i + f + 0.5) / 256.).r; }
float fbm(vec2 p){ return 0.5 * vn(p) + 0.25 * vn(p * 2.03 + 17.1) + 0.125 * vn(p * 4.1 - 9.3); }
`;
// RELIEVE horneado una vez: deformación de los cables, ondulación grande y rugosidad (antes, ~10 lecturas de ruido en cada paso de cada píxel)
const REL = { x0: -130, z0: -45, sx: 260, sz: 290, W: 2048, H: 2304 };
const RELIEVE = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D NZ;
${RUIDO}
void main(){ vec2 p = vec2(${REL.x0}., ${REL.z0}.) + uv * vec2(${REL.sx}., ${REL.sz}.);
  o = vec4(3.2 * (vn(p * vec2(0.06, 0.045)) - 0.5), 0.5 * (fbm(p * 0.12) - 0.5), 0.12 * (fbm(p * 0.6) - 0.5), 1); }`;
// LUZ de los haces sobre el suelo, en un mapa pequeño que se rehace en cada frame: rg = de dónde viene, b = cuánta
const LUZ = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec4 BM[${MAXH}]; uniform int NB;
void main(){ vec2 p = vec2(-64. + uv.x * 128., uv.y * 160.); vec3 a = vec3(0);
  for (int i = 0; i < ${MAXH}; i++){ if (i >= NB) break; vec4 b = BM[i]; vec2 d = b.xy - p; float d2 = dot(d, d);
    float w = b.z * (b.w >= 0. ? clamp(1. - b.w / 2.2, 0., 1.) : 1.) * (1. / (d2 + 0.9) + 0.012 * exp(-d2 / 90.)); a += vec3(d / sqrt(d2 + 0.6), 1.) * w; }
  o = vec4(a, 1); }`;
const ESCENA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 R, JIT; uniform float T, PASOS, FOV; uniform vec3 CP, CT;
uniform sampler2D NZ, EG, EH, HB, LM;
uniform vec4 GR, HR;            // regiones de los lienzos: x0, z1, ancho, fondo
uniform vec4 HP;                // herida: x, z, edad de la mordida (s), apertura (0..1)
uniform vec4 PL; uniform float PLH, PLA;   // placa: centro x, z, semiancho, semifondo · altura · presencia
uniform vec4 BM[${MAXH}]; uniform int NB;  // haces: x, z, intensidad, (edad de caída; < 0 si vive)
uniform vec4 TW[8];             // torres: x, z, radio, altura
uniform sampler2D CA;           // carteles de las torres: 8 celdas verticales (una por torre)
const vec3 G = vec3(0.035, 1.0, 0.15);
${RUIDO}float smax(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (a - b) / k, 0., 1.); return mix(b, a, h) + k * h * (1. - h); }
float suelo(vec2 p){
  vec3 rel = textureLod(HB, (p - vec2(${REL.x0}., ${REL.z0}.)) / vec2(${REL.sx}., ${REL.sz}.), 0.).rgb;
  float wx = p.x + rel.r;
  float s = 1.15, u = wx / s, ci = floor(u), d = (u - ci - 0.5) * s, Rr = 0.34 + 0.22 * hh(ci + 40.);
  float tube = sqrt(max(0., Rr * Rr - d * d));
  float sf = fract(p.y * 0.9 / Rr + hh(ci + 7.) * 10.);
  tube *= 0.93 + 0.07 * smoothstep(0., 0.06, sf) * (1. - smoothstep(0.94, 1., sf));
  float s2 = 0.19, u2 = (wx + 0.09) / s2, c2 = floor(u2), d2 = (u2 - c2 - 0.5) * s2, R2 = 0.06 + 0.03 * hh(c2 + 3.);
  float t2 = sqrt(max(0., R2 * R2 - d2 * d2)) + 0.03;
  vec2 ugs = vec2((p.x - GR.x) / GR.z, (GR.y - p.y) / GR.w); vec3 ifx = textureLod(EG, ugs, 4.).rgb; float inf = clamp((ifx.r + ifx.g) * 22., 0., 1.);
  tube *= 1. - 0.8 * inf; t2 *= 1. - 0.6 * inf;   // la infección aplana la carne: la convierte en placa
  vec2 q = p - HP.xy;
  float melt = exp(-(q.x * q.x * 0.4 + (q.y - 1.5) * (q.y - 1.5)) / 150.) * HP.w;
  tube *= 1. - 0.85 * melt; t2 *= 1. - 0.7 * melt;
  float h = smax(tube, t2, 0.05) + rel.g + rel.b * (1. - 0.8 * inf);
  float r2 = dot(q, q); h += (0.75 * exp(-r2 / 7.) - 1.25 * exp(-r2 / 1.1)) * HP.w;
  vec2 pq = abs(p - PL.xy) - PL.zw; float pd = length(max(pq, 0.));
  float bl = (1. - smoothstep(0.05, 0.5, pd)) * PLA;
  return mix(h, max(PLH - 0.06 * smoothstep(0., 0.08, pd), h * 0.7), bl);
}
float D_ggx(float nh, float a){ float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d + 1e-7); }
float fres(float c){ float m = 1. - c; return 0.04 + 0.96 * m * m * m * m * m; }
vec3 haz(vec3 ro, vec3 rd, float tmax, vec2 c, float w, float gain, float hdec, float caida){
  vec2 d = ro.xz - c; float cr = d.x * rd.z - d.y * rd.x, a = dot(rd.xz, rd.xz); if (cr * cr > 5. * a) return vec3(0);   // el rayo pasa lejos de este haz
  float b = dot(d, rd.xz), tc = -b / (a + 1e-6);
  if (tc < 0. || tc > tmax) return vec3(0);
  vec2 pp = d + rd.xz * tc; float d2 = dot(pp, pp), y = ro.y + rd.y * tc;
  if (y < 0. || d2 > 5. || y > hdec * 5.) return vec3(0);
  float w0 = w; w = max(w, tc * 0.9 / R.y); gain *= sqrt(w0 / w) * 1.6;
  float techo = caida < 0. ? 1e4 : 60. * (1. - caida / 2.2);      // al caer, el haz se derrumba hacia el suelo
  if (y > techo) return vec3(0);
  float g = (w * w * 25.) / (w * w * 25. + d2) * 0.0025 + exp(-d2 / (w * w));
  float sem = fract(c.x * 0.37 + c.y * 0.71);
  float pq = pow(fract(y * 0.07 - T * (0.35 + 0.3 * sem) + sem * 7.), 18.) * 5.;   // paquetes de datos que suben
  return vec3(0.8, 0.9, 1.0) * g * exp(-y / hdec) * gain * (1. + pq * exp(-d2 / (w * w)));
}
// dispersión de la luz de la herida en el aire (integral analítica de una luz puntual en niebla uniforme)
float aura(vec3 ro, vec3 rd, float tmax, vec3 L){
  vec3 d = L - ro; float s0 = dot(d, rd), h2 = max(dot(d, d) - s0 * s0, 0.04), h = sqrt(h2);
  return (atan((tmax - s0) / h) - atan(-s0 / h)) / h;
}
vec3 haces(vec3 ro, vec3 rd, float tmax, int nmax){
  vec3 a = vec3(0);
  for (int i = 0; i < ${MAXH}; i++){ if (i >= NB || i >= nmax) break; vec4 b = BM[i];
    float cae = b.w >= 0. ? clamp(1. - b.w / 2.2, 0., 1.) : 1.;
    a += haz(ro, rd, tmax, b.xy, 0.03, 0.34 * b.z * cae, 18. + 26. * b.z, b.w); }
  // el haz de la herida más reciente: más ancho, sube con la mordida
  float sube = clamp(HP.z / 0.6, 0., 1.);
  vec2 d = ro.xz - HP.xy; float aa = dot(rd.xz, rd.xz), bb = dot(d, rd.xz), tc = -bb / (aa + 1e-6);
  if (tc > 0. && tc < tmax && HP.w > 0.) { vec2 pp = d + rd.xz * tc; float d2 = dot(pp, pp), y = ro.y + rd.y * tc;
    if (y > -0.3 && y < 70. * sube) { float fall = exp(-y / 9.) * 0.85 + 0.15 * exp(-y / 40.);
      float flash = 1. + 4. * exp(-HP.z / 0.35);
      float pq = pow(fract(y * 0.11 - T * 0.9), 14.) * 3.5 + pow(fract(y * 0.043 - T * 0.45 + 0.3), 22.) * 5.;
      a += G * (0.035 / (0.0016 + d2) * 0.02 + 0.6 * exp(-d2 / 0.0009) * (1. + pq)) * fall * 0.9 * flash * HP.w; } }
  return a;
}
// torres: cilindros verticales con tapa (intersección exacta)
float torre(vec3 ro, vec3 rd, out vec3 n, out int id){
  float best = 1e9; id = -1;
  for (int i = 0; i < 8; i++){ vec4 tw = TW[i]; vec2 d = ro.xz - tw.xy;
    float a = dot(rd.xz, rd.xz), b = dot(d, rd.xz), c = dot(d, d) - tw.z * tw.z, disc = b * b - a * c;
    if (disc < 0.) continue; float t = (-b - sqrt(disc)) / a; float y = ro.y + rd.y * t;
    if (t > 0. && y < tw.w && y > -2. && t < best){ best = t; id = i; n = normalize(vec3(d.x + rd.x * t, 0, d.y + rd.z * t)); }
    else if (rd.y < 0.) { float tt = (tw.w - ro.y) / rd.y; vec2 q = d + rd.xz * tt; if (tt > 0. && dot(q, q) < tw.z * tw.z && tt < best){ best = tt; id = i; n = vec3(0, 1, 0); } }
  }
  return best;
}
// la ciudad del fondo: tres capas de siluetas con ventanas encendidas, muy lejos y con bruma entre ellas
vec3 ciudad(vec3 ro, vec3 rd){
  float l = length(rd.xz), e = rd.y / l, a = atan(rd.x, rd.z);
  float hz = exp(-max(e, 0.) * 7.); vec3 c = vec3(0.017, 0.022, 0.030) * hz + G * 0.004 * exp(-max(e, 0.) * 16.);
  for (int k = 2; k >= 0; k--){ float kf = float(k), D = 215. + kf * 120., x = a * D + ro.x, y = ro.y + e * D, an = 11. + kf * 5.;
    float ci = floor(x / an), f = fract(x / an) - 0.5, r = hh(ci + kf * 37.), alt = (10. + 74. * r * r * r) * (1. + 0.3 * kf), w = 0.3 + 0.2 * hh(ci * 1.7 + kf);
    if (y > alt * 0.72) w *= 0.62; if (y > alt || abs(f) > w) continue;
    vec3 b = c * (0.16 + 0.24 * kf) + vec3(0.008, 0.0105, 0.014) * exp(-max(y, 0.) / 16.) * (0.5 + 0.4 * kf);
    vec2 g = vec2(f * an / 0.95, y / 1.9), gi = floor(g), gf = fract(g); float s = hh(gi.x * 7.3 + gi.y * 31.7 + ci * 3.1 + kf);
    float ven = step(0.86, s) * smoothstep(0.15, 0.3, gf.x) * smoothstep(0.85, 0.7, gf.x) * smoothstep(0.25, 0.4, gf.y) * smoothstep(0.8, 0.65, gf.y);
    b += vec3(0.78, 0.88, 1.0) * ven * (0.12 + 0.5 * hh(s * 91.)) / (1. + kf * 0.6);
    b += vec3(0.78, 0.88, 1.0) * smoothstep(0.5, 0., alt - y) * step(0.55, r) * 0.3;
    c = b; }
  return c;
}
// niebla baja: se enciende alrededor de cada haz y de la herida (6 muestras a lo largo del rayo)
vec3 niebla(vec3 ro, vec3 rd, float tmax, float jit){
  float A = 3.4, ta = 0., tb = min(tmax, 85.);
  if (abs(rd.y) > 1e-4) { float t1 = -ro.y / rd.y, t2 = (A - ro.y) / rd.y; ta = max(ta, min(t1, t2)); tb = min(tb, max(t1, t2)); } else if (ro.y > A) return vec3(0);
  if (tb <= ta) return vec3(0); vec3 a = vec3(0); float dt = (tb - ta) / 6.;
  for (int i = 0; i < 6; i++){ vec3 p = ro + rd * (ta + (float(i) + jit) * dt);
    float n = 0.65 * vn(p.xz * 0.32 + vec2(T * 0.10, -T * 0.06) + p.y * 0.4) + 0.35 * vn(p.xz * 1.1 - vec2(T * 0.16, 0.) - p.y * 0.7);
    float de = smoothstep(0.32, 0.78, n) * exp(-max(p.y - 0.3, 0.) * 1.05);
    float lz = texture(LM, vec2((p.x + 64.) / 128., p.z / 160.)).b; vec2 dh = p.xz - HP.xy;
    a += de * (vec3(0.78, 0.88, 1.0) * (min(lz, 1.2) * 0.075 + 0.0009) + G * HP.w * 0.034 / (dot(dh, dh) * 0.22 + 1.) * (1. + 5. * exp(-HP.z / 0.5))) * exp(-(ta + (float(i) + 0.5) * dt) * 0.018) * smoothstep(1.5, 16., (ta + (float(i) + 0.5) * dt)); }
  return a * min(dt, 4.);
}
void main(){
  vec2 q = (uv * R + JIT - 0.5 * R) / R.y;
  vec3 fw = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 ro = CP, rd = normalize(fw * FOV + q.x * rt + q.y * up);
  vec3 fogc = vec3(0.0009, 0.0012, 0.0015);
  vec3 tn; int tid; float tT = torre(ro, rd, tn, tid);
  // suelo: marcha sobre el campo de alturas, desde la losa y = 1,7
  float YM = 1.7, t = 0.05, tp = t; bool hit = false;
  if (ro.y > YM) { if (rd.y < 0.) t = (ro.y - YM) / -rd.y; else t = 1e9; }
  float tmax = min(tT, 240.);
  for (int i = 0; i < 400; i++){
    if (t > tmax) break; if (float(i) >= PASOS) { hit = rd.y < 0.; break; }
    vec3 p = ro + rd * t; if (p.y > YM && rd.y > 0.) { t = 1e9; break; }
    float dy = p.y - suelo(p.xz);
    if (dy < 0.) { hit = true; break; }
    tp = t; t += max(0.0022 * t, dy * (dy > 0.5 ? 0.62 : 0.38));
  }
  if (hit) for (int k = 0; k < 7; k++){ float tm = 0.5 * (t + tp); vec3 p = ro + rd * tm; if (p.y - suelo(p.xz) < 0.) t = tm; else tp = tm; }
  vec3 col; float dist;
  if (!hit && tid < 0) {
    col = ciudad(ro, rd); dist = 260.;
    col += haces(ro, rd, 1e4, 64);
    if (HP.w > 0.) col += G * aura(ro, rd, 300., vec3(HP.x, 0.4, HP.y)) * 0.0022 * HP.w * (1. + 8. * exp(-HP.z / 0.5));
    col += niebla(ro, rd, 1e4, fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)) + T * 0.61)));
    o = vec4(col, dist); return;
  }
  bool esTorre = !hit || tT < t;
  if (esTorre) t = tT;
  vec3 p = ro + rd * t, n, v = -rd; dist = t;
  float alb = 0.010 + 0.006 * vn(p.xz * 3.), rough = mix(0.16 + 0.1 * vn(p.xz * 1.3), 0.55, smoothstep(4., 26., t)); bool enPlaca = false;
  float ao = 1.;
  if (esTorre) { n = tn; alb = 0.008; rough = 0.3; }
  else {
    float e = max(0.004, 0.0024 * t);
    n = normalize(vec3(suelo(p.xz - vec2(e, 0)) - suelo(p.xz + vec2(e, 0)), 2. * e, suelo(p.xz - vec2(0, e)) - suelo(p.xz + vec2(0, e))));
    float fade = 1. - smoothstep(6., 30., t), k = 7., a = 0.007 * fade, e2 = 0.01;
    vec2 pk = vec2(p.x * k, p.z * k * 0.4);
    float b0 = fbm(pk), bx = fbm(pk + vec2(e2 * k, 0)), bz = fbm(pk + vec2(0, e2 * k * 0.4));
    n = normalize(n + vec3(-(bx - b0) / e2 * a, 0, -(bz - b0) / e2 * a));
    { float h0 = suelo(p.xz), r = 0.22, oc = 0.;   // oclusión: cuánto sube la carne alrededor
      oc += max(0., suelo(p.xz + vec2(r, 0)) - h0) + max(0., suelo(p.xz - vec2(r, 0)) - h0) + max(0., suelo(p.xz + vec2(0, r)) - h0) + max(0., suelo(p.xz - vec2(0, r)) - h0);
      ao = clamp(1. - oc * 1.6, 0.15, 1.); }
    vec2 pq = abs(p.xz - PL.xy) - PL.zw; if (PLA > 0.5 && max(pq.x, pq.y) < 0.) { enPlaca = true; alb = 0.012; rough = 0.55 + 0.1 * vn(vec2(p.x * 40., p.z * 3.)); }
  }
  // emisión: lienzo HÉROE (alta resolución) si cae dentro; si no, el GLOBAL
  vec2 ug = vec2((p.x - GR.x) / GR.z, (GR.y - p.z) / GR.w), uh = vec2((p.x - HR.x) / HR.z, (HR.y - p.z) / HR.w);
  bool inH = all(greaterThan(uh, vec2(0.003))) && all(lessThan(uh, vec2(0.997)));
  vec3 eg = texture(EG, ug).rgb, eh = inH ? texture(EH, uh).rgb : eg;
  vec3 g35 = textureLod(EG, ug, 3.5).rgb, g55 = textureLod(EG, ug, 5.5).rgb;
  float B = g35.r * 1.1 + g55.r * 1.6, BW = g35.g * 0.9 + g55.g * 1.2;
  if (inH) { float ed = smoothstep(0.003, 0.08, min(min(uh.x, uh.y), min(1. - uh.x, 1. - uh.y)));
    vec3 h5 = textureLod(EH, uh, 5.).rgb, h7 = textureLod(EH, uh, 7.).rgb;
    B = mix(B, h5.r * 1.5 + h7.r * 2.2, ed); BW = mix(BW, h5.g * 1.2 + h7.g * 1.6, ed); }
  float E = esTorre ? 0. : eh.r, S = esTorre ? 0. : eh.g; if (esTorre) { B = 0.; BW = 0.; }
  if (inH && !esTorre) E = max(E, eh.b * smoothstep(0.25, 0.6, PLH));   // la URL grabada, cuando la placa ha salido
  vec3 c = vec3(0);
  // luz principal fría a contraluz
  vec3 L = normalize(vec3(-0.35, 0.42, 1.0)), Lc = vec3(0.70, 0.82, 1.0);
  { float nl = max(0., dot(n, L)); vec3 hv = normalize(L + v); float nh = max(0., dot(n, hv)), nv = max(1e-3, dot(n, v));
    float sp = D_ggx(nh, rough * rough) * fres(max(0., dot(hv, v))) / (4. * nv + 0.05);
    c += Lc * (alb * nl + sp * nl * (1. - 0.7 * smoothstep(7., 34., t))) * 0.8 * ao;
    float coat = D_ggx(nh, 0.035) * fres(max(0., dot(hv, v))) / (4. * nv + 0.05);
    c += Lc * coat * nl * 0.12 * ao * (enPlaca ? 0. : 1.) * (1. - smoothstep(6., 22., t)); }
  c += vec3(0.5, 0.6, 0.7) * alb * max(0., n.y) * 0.25;
  // cada haz ilumina la carne donde se clava
  if (!esTorre) { vec3 lm = texture(LM, vec2((p.x + 64.) / 128., p.z / 160.)).rgb; vec3 l = normalize(vec3(lm.x, lm.z * 0.5 + 1e-4, lm.y));
    float nl = max(0., dot(n, l)); vec3 hv = normalize(l + v); float sp = D_ggx(max(0., dot(n, hv)), 0.09) * fres(max(0., dot(hv, v))) / (4. * max(1e-3, dot(n, v)) + 0.05);
    c += vec3(0.78, 0.88, 1.0) * (alb * 4. + min(sp, 1.1) * 0.8) * nl * min(lm.z, 2.5) * 1.5 * mix(ao, 1., 0.3); }
  // la herida como luz verde (y el fogonazo de la mordida)
  if (HP.w > 0.) { vec3 dl = vec3(HP.x, -0.25, HP.y) - p; float d2 = dot(dl, dl) + 0.05; vec3 l = dl / sqrt(d2);
    float nl = max(0., dot(n, l)); vec3 hv = normalize(l + v); float nh = max(0., dot(n, hv)), nv = max(1e-3, dot(n, v));
    float sp = D_ggx(nh, rough * rough) * fres(max(0., dot(hv, v))) / (4. * nv + 0.05);
    float I = 9. / (d2 + 0.6) * HP.w * (1. + 6. * exp(-HP.z / 0.4));
    c += G * (alb * 2. + sp) * nl * I * mix(ao, 1., 0.5);
    c += vec3(0.85, 1.0, 0.9) * (alb * 4. + sp * 0.5) * max(0., n.y) * 2.5 * exp(-HP.z / 0.18) * HP.w; }   // el fogonazo blanco ilumina todo el campo
  // el brillo de las pistas sobre el tejido húmedo
  const vec3 W = vec3(0.78, 0.88, 1.0);
  { float fr = fres(max(0., dot(n, v))); c += (G * B + W * BW * 0.35) * (alb * 3. + fr * 0.35) * 0.35 * mix(ao, 1., 0.4); }
  // emisión de la infección y la cicatriz
  { float e = E * (1. + 0.25 * vn(p.xz * 9.));
    vec2 dq = p.xz - HP.xy; float r2 = dot(dq, dq);
    float core = exp(-r2 / 0.5) * HP.w * (1. + 3. * exp(-HP.z / 0.5));
    float onda = HP.z < 4. ? exp(-pow((sqrt(r2) - HP.z * 7.) / 0.25, 2.)) * exp(-HP.z / 1.1) * 2.5 : 0.;   // onda de choque de la mordida
    float r = sqrt(r2), cerca = inH ? 1. : 0.;
    float pulso = 0.55 + 1.9 * pow(0.5 + 0.5 * sin(r * 1.7 - T * 3.2), 8.) * cerca + (1. - cerca) * 0.45;   // la infección late hacia fuera
    float frente = exp(-pow((r - HP.z * 1.35) / 0.5, 2.)) * step(HP.z, 30.) * 2.5 * cerca;                       // el frente que avanza
    float I = e * 2.4 * (pulso + frente) + core * 13. + onda * (esTorre ? 0. : 1.);
    float wh = smoothstep(4., 22., I);
    c += (G * (1. - wh * 0.7) + vec3(0.85, 1.0, 0.9) * wh * 0.7) * I;
    c += W * S * (0.9 + 0.5 * vn(p.xz * 6.)); }
  // torres: rendijas verticales de luz, franjas por planta y una corona
  if (esTorre) { vec4 tw = TW[tid]; vec2 dq = p.xz - tw.xy; float ang = atan(dq.y, dq.x);
    float gu = ang * tw.z / 0.55, gv = p.y / 1.6; vec2 ci = floor(vec2(gu, gv)), f = fract(vec2(gu, gv));
    float on = step(0.9, hh(ci.x * 13.1 + ci.y * 71.7 + float(tid) * 5.3)) * (0.6 + 0.4 * sin(T * 0.3 + ci.x * 1.7 + ci.y));
    float col_ = floor(gu * 0.5), sube = step(0.82, hh(col_ * 3.7 + float(tid) * 9.1));
    float asc = sube * pow(fract(p.y * 0.05 - T * (0.4 + 0.5 * hh(col_ + 2.)) + hh(col_)), 10.) * smoothstep(0.47, 0.5, fract(gu * 0.5)) * (1. - smoothstep(0.5, 0.53, fract(gu * 0.5)));
    float slit = smoothstep(0.42, 0.47, f.x) * (1. - smoothstep(0.53, 0.58, f.x)) * smoothstep(0.08, 0.2, f.y) * (1. - smoothstep(0.8, 0.92, f.y));
    float dy9 = abs(fract(p.y / 9. + 0.5) - 0.5) * 9., band = exp(-dy9 * dy9 / 0.003) * 0.3;
    float corona = smoothstep(0.35, 0.0, tw.w - p.y) * (n.y > 0.5 ? 0. : 1.) * 1.4;
    float fr = pow(1. - abs(dot(n, v)), 4.);
    float costilla = smoothstep(0.85, 1., abs(sin(p.y * 1.2))) * 0.5;
    float rim = pow(1. - abs(dot(n, v)), 3.) * max(0., dot(n, L) + 0.3);
    // la fachada que mira a la sala es una pantalla: el dato en grande
    { float du = (ang + 1.5708) / 1.9, vy = (p.y - tw.w * 0.3) / (tw.w * 0.5);
      if (abs(du) < 0.5 && vy > 0. && vy < 1. && n.y < 0.5) { vec3 cx = texture(CA, vec2((float(tid) + 0.5 + du) / 8., 1. - vy)).rgb;
        float scan = 0.82 + 0.18 * sin(p.y * 40.);
        c += (vec3(cx.r) * vec3(0.8, 0.9, 1.0) * 1.6 + vec3(0.035, 1.0, 0.15) * max(cx.g - cx.r, 0.) * 2.4) * scan; on = 0.; asc = 0.; } }
    c += W * (on * slit * 0.9 + band * 0.6 + corona * 0.7 + asc * 2.2) + Lc * (fr * 0.05 + costilla * 0.006 + rim * 0.2); }
  // niebla
  float f = exp(-t * 0.0105) * (0.55 + 0.45 * exp(-max(0., t - 60.) * 0.01));
  c = c * f + fogc * (1. - f) + (G * B + W * BW * 0.12) * 0.0016 * (1. - f);
  float bruma = (1. - exp(-t * 0.03)) * exp(-max(p.y, 0.) * 1.2) * 0.35;
  c += G * B * bruma * 0.03;
  if (HP.w > 0.) c += G * aura(ro, rd, t, vec3(HP.x, 0.4, HP.y)) * 0.0022 * HP.w * (1. + 8. * exp(-HP.z / 0.5));
  c += haces(ro, rd, t, 64);
  // la carne mojada refleja los haces (como un asfalto con lluvia)
  if (!esTorre && t < 60.) { vec3 rr = reflect(rd, n); if (rr.y > 0.02) {
    float fr = fres(max(0., dot(n, v))) * (1. - smoothstep(30., 60., t)) * (enPlaca ? 0.3 : 1.);
    if (fr > 0.012) c += haces(p + n * 0.03, rr, 80., 22) * fr * 3.6; } }
  c += niebla(ro, rd, t, fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)) + T * 0.61)));
  o = vec4(c, dist);
}`;

// esporas: suben por el haz de la herida más reciente (puntos, se ocultan detrás de la escena)
const PVS = `#version 300 es
precision highp float; uniform vec3 CP, CT; uniform float FOV, ASP, T; uniform vec4 HP; uniform vec2 R;
out float vA; out float vD;
float h1(float x){ return fract(sin(x * 91.3458) * 47453.5453); }
void main(){
  float id = float(gl_VertexID), ph = h1(id), sp = 0.6 + 1.4 * h1(id + 7.), life = 6. + 6. * h1(id + 3.);
  float a = h1(id + 11.) * 6.2832, r = pow(h1(id + 5.), 1.6) * 0.9;
  float u = fract(ph + T / life), y = u * u * 14. * sp - 0.2;
  vec3 p = vec3(HP.x + cos(a) * r * (1. + y * 0.08), y, HP.y + sin(a) * r * (1. + y * 0.08));
  vec3 fw = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt), q = p - CP;
  float z = dot(q, fw); vD = z;
  vA = HP.w * exp(-y / 5.) * smoothstep(0., 0.08, u) * (1. - smoothstep(0.85, 1., u)) * (z > 0.3 ? 1. : 0.) * (0.5 + 2.5 * exp(-HP.z / 1.5));
  vec2 s = vec2(dot(q, rt), dot(q, up)) / z * FOV * 2.; s.x /= ASP;
  gl_Position = vec4(s, 0, 1); gl_PointSize = clamp(R.y / 720. * (1.0 + 26. / z), 1., 6.);
}`;
const PFS = `#version 300 es
precision highp float; in float vA; in float vD; out vec4 o; uniform sampler2D S; uniform vec2 R;
void main(){ float d = texture(S, gl_FragCoord.xy / R).a; if (vD > d) discard;
  vec2 c = gl_PointCoord - 0.5; float k = exp(-dot(c, c) * 9.); o = vec4(vec3(0.15, 1.0, 0.05) * vA * k * 3.5, 1); }`;
const LVS = `#version 300 es
precision highp float; uniform vec3 CP, CT; uniform float FOV, ASP, T; uniform vec4 HP; uniform vec2 R;
out float vA; out float vD; out float vG;
float h1(float x){ return fract(sin(x * 78.233) * 43758.5453); }
void main(){
  float id = floor(float(gl_VertexID) / 2.), cola = mod(float(gl_VertexID), 2.);
  vec3 fw = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 c0 = CP + vec3(fw.x, 0, fw.z) * 14.;                      // caja de lluvia delante de la cámara
  vec3 B = vec3(36., 22., 36.), s = vec3(h1(id), h1(id + 3.1), h1(id + 7.7));
  float vel = 16. + 8. * h1(id + 11.);
  vec3 b0 = c0 - B * 0.5;   // gotas fijas en el mundo, envueltas en la caja (no se mueven con la cámara)
  vec3 p = vec3(b0.x + mod(s.x * 97. + T * 1.2 - b0.x, B.x), -1.0 + mod(s.y * B.y - T * vel, B.y), b0.z + mod(s.z * 113. - b0.z, B.z));
  if (cola > 0.5) p += vec3(-0.035, 0.42, 0.) ;
  vec3 q = p - CP; float z = dot(q, fw); vD = z;
  float hd = length(p.xz - HP.xy); vG = exp(-hd * hd / 40.) * HP.w;
  vA = (z > 0.5 ? 1. : 0.) * smoothstep(0.5, 3., z) * (1. - smoothstep(18., 30., z)) * (cola > 0.5 ? 0.15 : 1.);
  vec2 sc = vec2(dot(q, rt), dot(q, up)) / max(z, 0.01) * FOV * 2.; sc.x /= ASP;
  gl_Position = vec4(sc, 0, 1);
}`;
const LFS = `#version 300 es
precision highp float; in float vA; in float vD; in float vG; out vec4 o; uniform sampler2D S; uniform vec2 R;
void main(){ float d = texture(S, gl_FragCoord.xy / R).a; if (vD > d) discard;
  vec3 c = mix(vec3(0.55, 0.62, 0.7) * 0.05, vec3(0.04, 1.0, 0.15) * 0.22, vG); o = vec4(c * vA, 1); }`;
const UMBRAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform float U;
void main(){ vec3 c = texture(S, uv).rgb; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(U, U * 2.5, l), 1); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 DIR;
void main(){ vec3 s = vec3(0); float w[7] = float[](0.2, 0.17, 0.12, 0.08, 0.05, 0.025, 0.012); s += texture(S, uv).rgb * w[0];
  for (int i = 1; i < 7; i++){ s += (texture(S, uv + DIR * float(i)).rgb + texture(S, uv - DIR * float(i)).rgb) * w[i]; } o = vec4(s, 1); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, B1, B2, B3, TX; uniform vec2 R; uniform float SEED, TXA, FUN;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + SEED) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0., 1.); }
void main(){
  vec2 d = (uv - 0.5) * 0.0025;
  vec3 c = vec3(texture(S, uv + d).r, texture(S, uv).g, texture(S, uv - d).b);
  vec3 bl = texture(B1, uv).rgb, b2 = texture(B2, uv).rgb;
  c += bl * 0.55 + b2 * 0.35 + texture(B3, uv).rgb * vec3(0.5, 1.0, 0.7) * 0.22;
  c = max(c - 0.0025, 0.) * 1.05;
  c = aces(c);
  float r = length((uv - 0.5) * vec2(R.x / R.y, 1.0)); c *= 1.0 - 0.5 * smoothstep(0.3, 1.05, r);
  c = pow(c, vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.33)); c += (h(uv * R) - 0.5) * 0.02 * (1.0 - clamp(l * 2.0, 0., 1.)) * smoothstep(0.0, 0.08, l);
  vec4 tx = texture(TX, vec2(uv.x, 1.0 - uv.y)); c = mix(c, tx.rgb, tx.a * TXA);
  o = vec4(c * FUN, 1);
}`;
// profundidad de campo: mezcla la escena nítida y desenfocada según la distancia
const DOF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S, SB; uniform float FOCO;
void main(){ vec4 a = texture(S, uv); vec3 b = texture(SB, uv).rgb; float z = a.a;
  float coc = z > 1e3 ? 0.85 : clamp(abs(1. / max(z, 0.5) - 1. / FOCO) * 11., 0., 1.) * 0.85;
  o = vec4(mix(a.rgb, b, coc), z); }`;
// antialias temporal: busca cada punto donde estaba en el frame anterior (con la profundidad) y lo mezcla. Con la cámara en marcha queda nítido, sin estela
const ACUMULA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S, H; uniform float A, REP, FOV, FOV0; uniform vec2 R; uniform vec3 CP, CT, CP0, CT0;
void main(){ vec4 c = texture(S, uv); if (REP < 0.5) { o = vec4(mix(texture(H, uv).rgb, c.rgb, A), c.a); return; }
  vec2 q = (uv - 0.5) * R / R.y; vec3 fw = normalize(CT - CP), rt = normalize(cross(vec3(0, 1, 0), fw)), up = cross(fw, rt);
  vec3 p = CP + normalize(fw * FOV + q.x * rt + q.y * up) * c.a;
  vec3 f0 = normalize(CT0 - CP0), r0 = normalize(cross(vec3(0, 1, 0), f0)), u0 = cross(f0, r0), d = p - CP0; float z = dot(d, f0);
  vec2 h = vec2(dot(d, r0), dot(d, u0)) / max(z, 1e-3) * FOV0 * R.y / R + 0.5;
  if (z < 0.05 || any(lessThan(h, vec2(0))) || any(greaterThan(h, vec2(1)))) { o = c; return; }
  vec2 e = 1. / R; vec3 a1 = texture(S, uv + vec2(e.x, 0)).rgb, a2 = texture(S, uv - vec2(e.x, 0)).rgb, a3 = texture(S, uv + vec2(0, e.y)).rgb, a4 = texture(S, uv - vec2(0, e.y)).rgb;
  vec3 mn = min(c.rgb, min(min(a1, a2), min(a3, a4))), mx = max(c.rgb, max(max(a1, a2), max(a3, a4))), g = (mx - mn) * 0.25;
  o = vec4(mix(clamp(texture(H, h).rgb, mn - g, mx + g), c.rgb, A), c.a); }`;
const COPIA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; void main(){ o = texture(S, uv); }`;

function ruido() {   // textura de ruido de valor 256² (se repite)
  const n = new Uint8Array(256 * 256); let s = 12345; for (let i = 0; i < n.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; n[i] = s >>> 24; } return n;
}

// fijo: render determinista (fotos y Reel)
export function crearEscena({ canvas, w, h, calidad = 'ALTA', fijo = false, pasadas: PAS = 8 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: fijo, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const Q = { ...(CALIDAD[calidad] || CALIDAD.ALTA) }; if (fijo) { Q.px = 1; Q.pasos = 220; }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f, attr = ['p']) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); attr.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); p.u = {}; return p; };
  const U = (p, n) => (n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)));
  const P = { esc: prog(VS, ESCENA), pts: prog(PVS, PFS, []), lluvia: prog(LVS, LFS, []), umb: prog(VS, UMBRAL), blur: prog(VS, BLUR), fin: prog(VS, FINAL), dof: prog(VS, DOF), cop: prog(VS, COPIA), acu: prog(VS, ACUMULA), rel: prog(VS, RELIEVE), luz: prog(VS, LUZ) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vaoP = gl.createVertexArray();
  const texLin = (t, mip, wrap = gl.CLAMP_TO_EDGE) => { gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); };
  const NZ = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, NZ); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, ruido()); texLin(NZ, false, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const fbo = (fw, fh) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null); texLin(t, false);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w: fw, h: fh }; };
  const FL = fbo(192, 240), FR = fbo(REL.W, REL.H);
  gl.viewport(0, 0, REL.W, REL.H); gl.useProgram(P.rel); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, NZ); gl.uniform1i(U(P.rel, 'NZ'), 0); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // la profundidad cabe en half float hasta ~65 000: se guarda en el alfa
  // ---------------------------------------------------------------- lienzos de la infección
  const cG = document.createElement('canvas'); cG.width = GLOBAL.W; cG.height = GLOBAL.H;
  const cH = document.createElement('canvas'); cH.width = cH.height = HEROE.W;
  const xG = cG.getContext('2d', { willReadFrequently: false }), xH = cH.getContext('2d');
  xG.fillStyle = '#000'; xG.fillRect(0, 0, cG.width, cG.height); xH.fillStyle = '#000'; xH.fillRect(0, 0, cH.width, cH.height);
  const mG = { x0: GLOBAL.x0, z1: GLOBAL.z1, k: GLOBAL.W / GLOBAL.sx };
  let mH = { x0: 0, z1: 0, k: HEROE.W / HEROE.s };
  const tG = gl.createTexture(), tH = gl.createTexture();
  const sube = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); texLin(t, true); };
  sube(tG, cG); sube(tH, cH); let sucioG = false, sucioH = false;
  // el lienzo global mide 3072 × 3840 (47 MB): subirlo entero cada 6 frames mientras crece una herida daba tirones.
  // Lo que crece cada frame solo toca su zona: se acumula ese rectángulo y se sube solo él (vía un lienzo pequeño de paso).
  // Los cambios grandes (siembra, mordida, caída, poda) siguen subiendo el lienzo entero (sucioG)
  let rG = null; const cP = document.createElement('canvas'), xP = cP.getContext('2d', { willReadFrequently: true });
  const radio = (T) => T.rad ?? (T.rad = T.S.reduce((r, sg) => Math.max(r, ...sg.pts.map((q) => Math.hypot(q[0], q[1])) ) + sg.w * 3, 0) + 0.6);
  const ensuciaG = (st) => { const r = radio(st.T) * mG.k, x = (st.x - mG.x0) * mG.k, y = (mG.z1 - st.z) * mG.k;
    const a = [Math.max(0, Math.floor(x - r)), Math.max(0, Math.floor(y - r)), Math.min(cG.width, Math.ceil(x + r)), Math.min(cG.height, Math.ceil(y + r))];
    rG = rG ? [Math.min(rG[0], a[0]), Math.min(rG[1], a[1]), Math.max(rG[2], a[2]), Math.max(rG[3], a[3])] : a; };
  function subeParte() {
    const [x0, y0, x1, y1] = rG, w = x1 - x0, h = y1 - y0; rG = null; if (w <= 0 || h <= 0) return;
    if (w * h > cG.width * cG.height * 0.4) { sube(tG, cG); return; }
    if (cP.width < w || cP.height < h) { cP.width = Math.max(cP.width, w); cP.height = Math.max(cP.height, h); }
    xP.globalCompositeOperation = 'copy'; xP.drawImage(cG, x0, y0, w, h, 0, 0, w, h);
    const px = xP.getImageData(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, tG); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // carteles de las torres: 8 celdas de 256 × 512 (una por torre)
  const cCA = document.createElement('canvas'); cCA.width = 2048; cCA.height = 512; const xCA = cCA.getContext('2d'), tCA = gl.createTexture();
  function carteles(d) {
    xCA.fillStyle = '#000'; xCA.fillRect(0, 0, 2048, 512);
    const F = (px) => `700 ${px}px "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
    const celda = (i, lineas) => { const x0 = i * 256; let y = 40;
      for (const [txt, px, col, gap] of lineas) { xCA.font = F(px); xCA.fillStyle = col; let w = xCA.measureText(txt).width, k = Math.min(1, 228 / w);
        xCA.save(); xCA.translate(x0 + 14, y + px * k); xCA.scale(k, k); xCA.fillText(txt, 0, 0); xCA.restore(); y += px * k + (gap || 10); } };
    const n = String(d.vivas ?? '—'), c = String(d.caidas ?? 0), lst = d.ultimas || [];
    const VIVAS = [[n, 120, '#fff', 18], ['LIVE', 34, '#fff'], ['MALWARE', 34, '#fff'], ['ADDRESSES', 34, '#fff', 30], ['ONLINE', 22, '#fff'], ['RIGHT NOW', 22, '#fff']];
    const CAIDAS = [[c, 120, '#fff', 18], ['TAKEN', 34, '#fff'], ['DOWN', 34, '#fff', 30], ['BY PEOPLE', 22, '#fff'], ['SINCE ' + (d.desde || ''), 22, '#fff']];
    const LISTA = [['NEWEST', 28, '#0f0'], ['BITES', 28, '#0f0', 24], ...lst.slice(0, 9).map((u, j) => [u.replace(/^hxxps?:\/\//, ''), 17, j === 0 ? '#0f0' : '#fff', 8])];
    const FRASE = [['EVERY', 30, '#fff'], ['LIGHT', 30, '#fff'], ['IS AN', 30, '#fff'], ['ADDRESS', 30, '#fff'], ['THAT', 30, '#fff'], ['SPREADS', 30, '#fff'], ['MALWARE', 30, '#fff', 30], ['GREEN IS', 24, '#0f0'], ['THE NEWEST', 24, '#0f0']];
    const FUENTE = [['URLHAUS', 40, '#fff'], ['ABUSE.CH', 32, '#fff', 30], ...(d.modo || ['LIVE']).map((l) => [l, 26, '#fff'])];
    [VIVAS, LISTA, CAIDAS, FRASE, VIVAS, FUENTE, LISTA, CAIDAS].forEach((l, i) => celda(i, l));
    gl.bindTexture(gl.TEXTURE_2D, tCA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cCA); gl.generateMipmap(gl.TEXTURE_2D); texLin(tCA, true);
  }
  carteles({});
  // capa de texto: la línea de dato (testigo)
  const tc = document.createElement('canvas'), tex = gl.createTexture(); let lineas = [];
  let W = w, H = h, F = {};
  function crea() {
    for (const k in F) { gl.deleteFramebuffer(F[k].f); gl.deleteTexture(F[k].t); }   // libera los búferes del tamaño anterior
    const sw = Math.max(64, Math.round(W * Q.px)), shh = Math.max(36, Math.round(H * Q.px));
    F = { S: fbo(sw, shh), H0: fbo(sw, shh), H1: fbo(sw, shh), M: fbo(W, H), A: fbo(W >> 2, H >> 2), B: fbo(W >> 2, H >> 2), C: fbo(W >> 3, H >> 3), D: fbo(W >> 3, H >> 3), X1: fbo(W >> 3, H >> 3), X2: fbo(W >> 3, H >> 3), Sb: fbo(sw >> 2, shh >> 2), Sb2: fbo(sw >> 2, shh >> 2) };
    canvas.width = W; canvas.height = H; tc.width = W; tc.height = H; pintaTexto();
  }
  function pintaTexto() {
    const x = tc.getContext('2d'); x.clearRect(0, 0, W, H); const s = H / 1440;
    x.font = `${Math.max(11, Math.round(21 * s))}px "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
    lineas.forEach(([str, col, a], i) => { x.fillStyle = col; x.globalAlpha = a; let cx = 120 * s; const y = H - (118 - 36 * i) * s;
      for (const ch of str) { x.fillText(ch, cx, y); cx += x.measureText(ch).width + 3.4 * s; } });
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); texLin(tex, false);
  }
  crea();

  // ---------------------------------------------------------------- las heridas
  const sitios = new Map();          // id → { x, z, T, born, down, url, … }
  let heroe = null, plH = { alto: -0.4 };
  // el color es un evento: solo la herida más reciente es verde (canal R); el resto del cuerpo, blanco frío (canal G)
  const tono = (s) => s === heroe && s.down == null ? ['R', 1] : s.down != null ? ['G', 0.22] : ['G', 0.46];
  const heroeReg = () => ({ x0: heroe.x - HEROE.dx, z1: heroe.z + HEROE.dz });
  function pintaHeroe() {             // rehace el lienzo de alta resolución alrededor de la herida más reciente
    xH.globalCompositeOperation = 'source-over'; xH.fillStyle = '#000'; xH.fillRect(0, 0, cH.width, cH.height);
    if (!heroe) return; const r = heroeReg(); mH = { x0: r.x0, z1: r.z1, k: HEROE.W / HEROE.s };
    for (const s of sitios.values()) {
      if (Math.abs(s.x - heroe.x) > 32 || Math.abs(s.z - heroe.z) > 32) continue;
      const D = s === heroe ? s.D : s.T.max + 1;
      const [cc, kk] = tono(s); mancha(xH, s.x, s.z, mH, s === heroe ? 1.6 : 0.6 * s.esc, cc, kk);
      pinta(xH, s.T, s.x, s.z, mH, 0, D, cc, kk);
      if (s !== heroe) etiqueta(xH, s, mH, 'G', s.down != null ? 0.45 : 0.85, 0.3);
    }
    pintaPlaca(xH, heroe.x, heroe.z, mH, lineasPlaca(heroe));
    sucioH = true;
  }
  const lineasPlaca = (s) => [(s.down != null ? 'MALWARE ADDRESS  ·  TAKEN DOWN' : 'NEW MALWARE ADDRESS  ·  REPORTED ' + (s.hora || 'NOW')).toUpperCase(), desactiva(s.url),
    [s.down != null ? 'OFFLINE' : 'ONLINE NOW', ...(s.tags || []).slice(0, 2), 'SOURCE URLHAUS · ABUSE.CH'].filter(Boolean).join('  ·  ').toUpperCase()];
  // siembra: heridas que ya estaban (llegan ya crecidas, sin mordida)
  function siembra(lista) {
    for (const d of lista) {
      if (sitios.has(d.id)) continue;
      const s = { ...d, born: -1e3, D: 0, down: d.online ? null : -1e3 };
      s.T = d.T; s.esc = d.esc; sitios.set(d.id, s); s.D = s.T.max + 1;
      const [cc, kk] = tono(s); mancha(xG, s.x, s.z, mG, 0.6 * s.esc, cc, kk);
      pinta(xG, s.T, s.x, s.z, mG, 0, s.D, cc, kk); etiqueta(xG, s, mG, 'G', s.down != null ? 0.45 : 0.85, 0.55);
    }
    if (!heroe && lista.length) { heroe = sitios.get(lista[lista.length - 1].id); heroe.born = -1e3; pintaHeroe(); plH.alto = 0.62; }
    sucioG = true;
  }
  // mordida: una URL nueva se convierte en la herida principal
  function nueva(d, t) {
    if (sitios.has(d.id)) return;
    const s = { ...d, born: t, D: 0, down: null }; sitios.set(d.id, s);
    if (heroe) { const h0 = heroe; heroe = null; const [cc, kk] = tono(h0); pinta(xG, h0.T, h0.x, h0.z, mG, 0, h0.D, cc, kk); mancha(xG, h0.x, h0.z, mG, 0.6 * h0.esc, cc, kk); etiqueta(xG, h0, mG, 'G', h0.down != null ? 0.45 : 0.85, 0.55); }
    mancha(xG, s.x, s.z, mG, 0.6 * s.esc, 'R', 1);
    heroe = s; plH.alto = -0.4; pintaHeroe(); sucioG = true;
  }
  // caída: alguien tumbó la URL
  function cae(id, t) {
    const s = sitios.get(id); if (!s || s.down != null) return; s.down = t;
    const [cc, kk] = tono(s); pinta(xG, s.T, s.x, s.z, mG, 0, s.T.max + 1, cc, kk); mancha(xG, s.x, s.z, mG, 0.6 * s.esc, cc, kk); if (s !== heroe) etiqueta(xG, s, mG, 'G', 0.45, 0.55); sucioG = true;
    if (heroe && Math.abs(s.x - heroe.x) < 32 && Math.abs(s.z - heroe.z) < 32) pintaHeroe();
  }
  // poda: el cuerpo guarda las últimas ~160 heridas; las más viejas se borran y el lienzo se rehace
  function poda(max = 160) {
    if (sitios.size <= max) return false;
    const orden = [...sitios.values()].sort((a, b) => (a.born - b.born) || String(a.fecha).localeCompare(String(b.fecha)));
    for (const s of orden.slice(0, sitios.size - max)) if (s !== heroe) sitios.delete(s.id);
    xG.globalCompositeOperation = 'source-over'; xG.fillStyle = '#000'; xG.fillRect(0, 0, cG.width, cG.height);
    for (const s of sitios.values()) { const k = s === heroe ? 1 : 0.42;
      const [cc, kk] = tono(s); mancha(xG, s.x, s.z, mG, 0.6 * s.esc, cc, kk);
      pinta(xG, s.T, s.x, s.z, mG, 0, Math.min(s.D, s.T.max + 1), cc, kk); if (s !== heroe) etiqueta(xG, s, mG, 'G', s.down != null ? 0.45 : 0.85, 0.55); }
    sucioG = true; pintaHeroe(); return true;
  }
  function crece(t) {               // avanza el frente de las heridas que aún crecen
    for (const s of sitios.values()) {
      if (s.born < -100 || s.D > s.T.max) continue;
      const D1 = Math.min(s.T.max + 1, Math.max(0, (t - s.born) * VEL * (s === heroe ? 1 : 2)));
      if (D1 <= s.D) continue;
      const [cc, kk] = tono(s); pinta(xG, s.T, s.x, s.z, mG, s.D, D1, cc, kk); ensuciaG(s);
      if (heroe && Math.abs(s.x - heroe.x) < 32 && Math.abs(s.z - heroe.z) < 32) { pinta(xH, s.T, s.x, s.z, mH, s.D, D1, cc, kk); sucioH = true; if (s === heroe) pintaPlaca(xH, heroe.x, heroe.z, mH, lineasPlaca(heroe)); }
      s.D = D1;
    }
  }
  let nG = 0, nJ = 0, hist = 0, cpPrev = null, camPrev = null, primero = true, Fs = null;
  const HAL = Array.from({ length: 16 }, (_, i) => { const hal = (b, n) => { let f = 1, r = 0; n++; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }; return [hal(2, i), hal(3, i)]; });
  const bm = new Float32Array(4 * 64), tw = new Float32Array(32); TORRES.forEach((v, i) => tw.set(v, i * 4));   // fijos: sin basura por frame
  function frame(t, cam) {
    const c = cam || { cp: [0, 4.5, -1], ct: [0.3, 0, 24.5], fov: 1.07 };
    crece(t);
    if (sucioH) { sube(tH, cH); sucioH = false; }
    if ((sucioG || rG) && (++nG % 6 === 0 || fijo)) { if (sucioG) { sube(tG, cG); sucioG = false; rG = null; } else subeParte(); }
    const edad = heroe ? t - heroe.born : 99, abre = heroe ? Math.min(1, Math.max(0, edad / 0.9)) : 0;
    plH.alto += ((heroe && edad > 1.2 ? 0.62 : -0.4) - plH.alto) * (fijo ? 1 : 0.04);
    const hv = heroe && heroe.down == null ? 1 : heroe ? Math.max(0.15, 1 - (t - heroe.down) / 2.5) : 0;
    // haces: las URLs vivas más recientes y las que acaban de caer
    bm.fill(0); let nb = 0;
    const lista = [...sitios.values()].filter((s) => s !== heroe && (s.down == null || t - s.down < 2.2) && s.born <= t).sort((a, b) => b.born - a.born || (b.orden || 0) - (a.orden || 0));
    for (const s of lista) { if (nb >= 44) break; const o = nb * 4; bm[o] = s.x; bm[o + 1] = s.z; const dh = heroe ? Math.hypot(s.x - heroe.x, s.z - heroe.z) - edad * 26 : 99; bm[o + 2] = (s.int || 0.6) * (1 + 3.2 * Math.exp(-dh * dh / 60));   // la mordida recorre el bosque: cada haz se enciende al paso de la onda
      bm[o + 3] = s.down == null ? -1 : t - s.down; nb++; }
    gl.disable(gl.BLEND);
    const pase = (p, dst, setup) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H); gl.useProgram(p); setup && setup(p); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const tx = (p, n, i, tt) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tt); gl.uniform1i(U(p, n), i); };
    pase(P.luz, FL, (p) => { gl.uniform4fv(U(p, 'BM'), bm); gl.uniform1i(U(p, 'NB'), nb); });
    const hr = heroe ? heroeReg() : { x0: -1e4, z1: -1e4 };
    const escena = (jx, jy) => pase(P.esc, F.S, (p) => {
      gl.uniform2f(U(p, 'JIT'), jx, jy);
      gl.uniform2f(U(p, 'R'), F.S.w, F.S.h); gl.uniform1f(U(p, 'T'), t); gl.uniform1f(U(p, 'PASOS'), Q.pasos); gl.uniform1f(U(p, 'FOV'), c.fov);
      gl.uniform3fv(U(p, 'CP'), c.cp); gl.uniform3fv(U(p, 'CT'), c.ct);
      tx(p, 'NZ', 0, NZ); tx(p, 'EG', 1, tG); tx(p, 'EH', 2, tH);
      gl.uniform4f(U(p, 'GR'), GLOBAL.x0, GLOBAL.z1, GLOBAL.sx, GLOBAL.sz); gl.uniform4f(U(p, 'HR'), hr.x0, hr.z1, HEROE.s, HEROE.s);
      gl.uniform4f(U(p, 'HP'), heroe ? heroe.x : 1e4, heroe ? heroe.z : 1e4, Math.max(0, edad), abre * hv);
      gl.uniform4f(U(p, 'PL'), heroe ? heroe.x + PLACA.dx : 1e4, heroe ? heroe.z + PLACA.dz : 1e4, PLACA.hw, PLACA.hd);
      gl.uniform1f(U(p, 'PLH'), plH.alto); gl.uniform1f(U(p, 'PLA'), heroe ? 1 : 0);
      gl.uniform4fv(U(p, 'BM'), bm); gl.uniform1i(U(p, 'NB'), nb); gl.uniform4fv(U(p, 'TW'), tw); tx(p, 'CA', 3, tCA); tx(p, 'HB', 4, FR.t); tx(p, 'LM', 5, FL.t);
    });
    // antialias: en vivo, acumulación temporal con desfase subpíxel (se reinicia en cada corte); en fijo, 8 pasadas
    const salto = cpPrev && Math.hypot(c.cp[0] - cpPrev[0], c.cp[1] - cpPrev[1], c.cp[2] - cpPrev[2]) > 1.5; const c0 = camPrev || c; camPrev = { cp: c.cp.slice(), ct: c.ct.slice(), fov: c.fov }; cpPrev = c.cp.slice();
    const pasadas = fijo ? PAS : 1;
    for (let i = 0; i < pasadas; i++) {
      const j = HAL[(nJ++) % HAL.length]; escena(j[0] - 0.5, j[1] - 0.5);
      const Hp = hist ? F.H1 : F.H0, Hn = hist ? F.H0 : F.H1; hist ^= 1;
      const A = fijo ? 1 / (i + 1) : (salto || primero ? 1 : 0.16); primero = false;
      pase(P.acu, Hn, (p) => { tx(p, 'S', 0, F.S.t); tx(p, 'H', 1, Hp.t); gl.uniform1f(U(p, 'A'), A); gl.uniform1f(U(p, 'REP'), fijo ? 0 : 1); gl.uniform2f(U(p, 'R'), F.S.w, F.S.h);
        gl.uniform3fv(U(p, 'CP'), c.cp); gl.uniform3fv(U(p, 'CT'), c.ct); gl.uniform1f(U(p, 'FOV'), c.fov); gl.uniform3fv(U(p, 'CP0'), c0.cp); gl.uniform3fv(U(p, 'CT0'), c0.ct); gl.uniform1f(U(p, 'FOV0'), c0.fov); });
      Fs = Hn;
    }
    // profundidad de campo (foco en la herida)
    const foco = c.foco || (heroe ? Math.max(3, Math.hypot(heroe.x - c.cp[0], heroe.z - c.cp[2])) : 14);
    const bl = (src, dst, dx, dy) => pase(P.blur, dst, (p) => { tx(p, 'S', 0, src.t); gl.uniform2f(U(p, 'DIR'), dx / dst.w, dy / dst.h); });
    bl(Fs, F.Sb, 1, 0); bl(F.Sb, F.Sb2, 0, 1); bl(F.Sb2, F.Sb, 1.5, 0); bl(F.Sb, F.Sb2, 0, 1.5);
    pase(P.dof, F.M, (p) => { tx(p, 'S', 0, Fs.t); tx(p, 'SB', 1, F.Sb2.t); gl.uniform1f(U(p, 'FOCO'), foco); });
    // esporas
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.M.f); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD);
    gl.colorMask(true, true, true, false);
    const pp = P.pts; gl.useProgram(pp);
    gl.uniform3fv(U(pp, 'CP'), c.cp); gl.uniform3fv(U(pp, 'CT'), c.ct); gl.uniform1f(U(pp, 'FOV'), c.fov); gl.uniform1f(U(pp, 'ASP'), W / H); gl.uniform1f(U(pp, 'T'), t);
    gl.uniform4f(U(pp, 'HP'), heroe ? heroe.x : 1e4, heroe ? heroe.z : 1e4, Math.max(0, edad), abre * hv); gl.uniform2f(U(pp, 'R'), W, H); tx(pp, 'S', 0, Fs.t);
    gl.bindVertexArray(vaoP); gl.drawArrays(gl.POINTS, 0, 1400);
    // lluvia
    const ll = P.lluvia; gl.useProgram(ll);
    gl.uniform3fv(U(ll, 'CP'), c.cp); gl.uniform3fv(U(ll, 'CT'), c.ct); gl.uniform1f(U(ll, 'FOV'), c.fov); gl.uniform1f(U(ll, 'ASP'), W / H); gl.uniform1f(U(ll, 'T'), t);
    gl.uniform4f(U(ll, 'HP'), heroe ? heroe.x : 1e4, heroe ? heroe.z : 1e4, Math.max(0, edad), abre * hv); gl.uniform2f(U(ll, 'R'), W, H); tx(ll, 'S', 0, Fs.t);
    if (c.lluvia !== false) gl.drawArrays(gl.LINES, 0, 2 * 5200);
    gl.colorMask(true, true, true, true); gl.disable(gl.BLEND);
    // bloom en dos escalas
    pase(P.umb, F.A, (p) => { tx(p, 'S', 0, F.M.t); gl.uniform1f(U(p, 'U'), 0.9); });
    bl(F.A, F.B, 1, 0); bl(F.B, F.A, 0, 1); bl(F.A, F.B, 2, 0); bl(F.B, F.A, 0, 2);
    bl(F.A, F.C, 2, 0); bl(F.C, F.D, 0, 2); bl(F.D, F.C, 4, 0); bl(F.C, F.D, 0, 4);
    pase(P.umb, F.X1, (p) => { tx(p, 'S', 0, F.M.t); gl.uniform1f(U(p, 'U'), 7.0); });
    bl(F.X1, F.X2, 3, 0); bl(F.X2, F.X1, 6, 0); bl(F.X1, F.X2, 10, 0);
    pase(P.fin, null, (p) => { tx(p, 'S', 0, F.M.t); tx(p, 'B1', 1, F.A.t); tx(p, 'B2', 2, F.D.t); tx(p, 'TX', 3, tex); tx(p, 'B3', 4, F.X2.t);
      gl.uniform2f(U(p, 'R'), W, H); gl.uniform1f(U(p, 'SEED'), fijo ? 1 : (t * 7.13) % 97);
      gl.uniform1f(U(p, 'TXA'), c.texto === true ? 1 : 0); gl.uniform1f(U(p, 'FUN'), c.fundido == null ? 1 : c.fundido); });
  }
  return {
    frame, siembra, nueva, cae, poda,
    heroe: () => heroe, sitio: (id) => sitios.get(id), sitios: () => [...sitios.values()],
    linea(ls) { lineas = ls; pintaTexto(); },
    carteles,
    resize(w2, h2) { W = w2; H = h2; crea(); primero = true; },   // la historia es nueva: el primer frame no mezcla con negro
    info: () => ({ heridas: sitios.size, vivas: [...sitios.values()].filter((s) => s.down == null).length, calidad }),
    fin: () => { gl.finish(); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
  };
}
