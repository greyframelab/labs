// VØID_LOOM · VEIL — la ESCENA (WebGL2, sin librerías).
// La Tierra vive dentro de un velo magnético que el viento del Sol empuja a cada minuto; dentro del velo vive la máquina.
//   VELO      la magnetopausa con su forma real (Shue et al. 1998), calculada con el viento que mide ahora el satélite en L1:
//             r(θ) = r0 · (2 / (1 + cos θ))^α. Ondas Kelvin-Helmholtz corren por los flancos a la velocidad del viento.
//   CHOQUE    el frente de choque y la magnetofunda: el viento frenado y turbulento delante del velo
//   VIENTO    granos que llegan del Sol en línea recta; su densidad es la densidad real de protones
//   DESGARRO  con Bz al sur el velo se rasga (reconexión): bordes incandescentes y chorros hacia los polos
//   MÁQUINA   el halo de órbitas: LEO (miles de satélites), GPS (MEO) y el anillo geoestacionario (42 164 km). Es el único color.
//             Cuando el velo se comprime por dentro del anillo, los satélites quedan fuera, a la intemperie, y fallan.
//   TIERRA    una esfera negra con la piel de la máquina en el lado de noche (retícula y luces), y óvalos de aurora en los polos
// Unidades: radios terrestres (RE). El Sol está en −x, el norte en +y.
// pasos por rayo: en vivo la acumulación temporal suma pasadas con distinto desfase, así que bastan menos pasos por frame
export const CALIDAD = { ALTA: { px: 1.0, pasos: 210, vivo: 132 }, MEDIA: { px: 0.75, pasos: 150, vivo: 100 }, BAJA: { px: 0.5, pasos: 110, vivo: 72 } };
export const RE_KM = 6371, GEO = 6.62;
export function velo({ v, n, bz }) {                 // estado físico a partir del dato
  const pd = 1.67e-6 * Math.max(n, 0.01) * v * v;    // presión dinámica (nPa)
  const r0 = (10.22 + 1.29 * Math.tanh(0.184 * (bz + 8.14))) * Math.pow(pd, -1 / 6.6);
  const al = (0.58 - 0.007 * bz) * (1 + 0.024 * Math.log(pd));
  return { pd, r0, al, km: Math.round(r0 * RE_KM), llega: Math.round(1.5e6 / v / 60), fuera: r0 < GEO };
}

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`;
const COMUN = `
float h(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * n3(p); p = p * 2.07 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }
float rid(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * (1.0 - abs(2.0 * n3(p) - 1.0)); p = p * 2.11 + vec3(5.1, 1.3, 7.7); a *= .5; } return s; }`;
const ESCENA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 R; uniform float T, R0, AL, SPD, DEN, TEAR, PASOS, AUR, FR; uniform vec3 CP, CT; uniform float FOV;
${COMUN}
float rmp(float c){ return R0 * pow(2.0 / (1.0 + c), AL); }
float rbs(float c){ return 1.32 * R0 * pow(2.0 / (1.0 + c), 0.86); }
vec3 tierra(vec3 p, vec3 rd){
  vec3 n = normalize(p), sol = vec3(-1, 0, 0);
  float dia = dot(n, sol), lat = asin(clamp(n.y, -1., 1.)), lon = atan(n.z, n.x + 1e-5);
  float noche = smoothstep(0.05, -0.25, dia);
  float tierraM = smoothstep(0.52, 0.6, fbm(n * 2.3 + 4.0));                       // masas de tierra (procedural, no cartográfico)
  vec2 g = vec2(lon * 18.0 / 3.14159, lat * 18.0 / 3.14159);                   // retícula cada 10°
  vec2 gf = abs(fract(g) - 0.5); float ret = smoothstep(0.03, 0.0, min(gf.x, gf.y)) * 0.25;
  vec3 cel = floor(n * 170.0); float luz = step(0.8, h(cel)) * tierraM * (0.5 + 0.5 * h(cel + 3.0)) * (0.6 + 0.8 * fbm(n * 14.0));
  float red = smoothstep(0.012, 0.0, abs(fract(fbm(n * 9.0) * 7.0) - 0.5) - 0.48) * tierraM * 0.5;
  vec3 cian = vec3(0.0, 0.9, 1.0);
  vec3 c = vec3(0.012, 0.013, 0.016) * (0.4 + 0.6 * max(dia, 0.0)) + vec3(0.07, 0.075, 0.08) * pow(max(dia, 0.0), 1.5) * (0.5 + 0.7 * tierraM);
  c += vec3(1.0, 0.75, 0.5) * exp(-pow(dia / 0.05, 2.0)) * 0.05;                       // la línea del amanecer
  c += noche * (cian * (ret * 0.5 + red * 0.9) + vec3(1.0, 0.86, 0.66) * luz * 3.6);
  float fr = pow(1.0 - abs(dot(n, -rd)), 3.0); c += vec3(0.55, 0.75, 1.0) * fr * 0.5 * (0.15 + 0.85 * smoothstep(-0.2, 0.6, dia));
  float ov = exp(-pow((abs(lat) - 1.17) / 0.05, 2.0)) * (0.5 + n3(vec3(lon * 6.0, T * 0.4, 0.0)));       // óvalos de aurora (~67°)
  c += vec3(1.0, 0.96, 0.92) * ov * AUR * 2.4;
  return c;
}
void main(){
  vec2 q = (uv * R - 0.5 * R) / R.y;
  vec3 fw = normalize(CT - CP), rt = normalize(cross(fw, vec3(0,1,0))), up = cross(rt, fw);
  vec3 rd = normalize(fw * FOV + q.x * rt + q.y * up);
  float f = SPD / 400.0;
  // la Tierra corta el rayo
  float b = dot(CP, rd), cc = dot(CP, CP) - 1.0, disc = b * b - cc, tE = 1e9;
  if (disc > 0.0) { float tt = -b - sqrt(disc); if (tt > 0.0) tE = tt; }
  float cB = dot(CP, CP) - 62.0 * 62.0, dB = b * b - cB, t0 = 0.0, t1 = 0.0;
  if (dB > 0.0) { t0 = max(0.0, -b - sqrt(dB)); t1 = min(-b + sqrt(dB), tE); }
  float dt = max(t1 - t0, 0.0) / PASOS;
  vec3 acc = vec3(0); float tr = 1.0, jit = fract(h(vec3(gl_FragCoord.xy, 1.7)) + FR * 0.6180340);
  vec3 calido = vec3(1.0, 0.95, 0.88);
  float contra = pow(max(dot(rd, vec3(-1, 0, 0)), 0.0), 5.0);                    // mirando hacia el Sol, el velo brilla a contraluz
  for (int i = 0; i < 260; i++){
    if (float(i) >= PASOS) break;
    float t = t0 + (float(i) + jit) * dt; vec3 p = CP + rd * t;
    float r = length(p), c = -p.x / max(r, 1e-4);
    float rm = rmp(c), rb = rbs(c), side = 1.0 - c * c, ang = atan(p.z, p.y + 1e-5);
    float kh = sin(p.x * 0.42 + T * 0.9 * f + 2.0 * sin(ang * 3.0)) * side * 1.6 * (1.0 + 0.8 * TEAR)
             + TEAR * sin(p.x * 1.3 - T * 2.2 * f + 5.0 * sin(ang * 5.0 + p.x * 0.2)) * 0.9 * side;      // arrugas de tormenta
    float d0 = r - rm - kh, w = 0.13 + 0.16 * side;
    float velo = 0.0, borde = 0.0, funda = 0.0, choque = 0.0, grano = 0.0, chorro = 0.0;
    if (abs(d0) < 1.5 + 4.0 * w && c > -0.75) {                                   // solo cerca de la lámina se teje el velo
      float d = d0 - (fbm(p * 0.18 + vec3(T * 0.06 * f, 0, 0)) - 0.5) * 3.0;
      float sh = exp(-d * d / (w * w));
      if (sh > 0.002) {
        float rp = length(p.yz);
        float fil = rid(vec3(rp * (0.16 + 0.1 * TEAR) - T * 0.25 * f, ang * (7.0 + 5.0 * TEAR), p.x * 0.05));  // hebras que nacen en la nariz y corren por los flancos (el flujo)
        float eje = smoothstep(0.6, 5.0, rp);                                      // en el eje las hebras no convergen en un punto: se funden en un tejido
        fil = mix(0.42 + 0.38 * fbm(vec3(p.y * 0.5, p.z * 0.5, p.x * 0.3 - T * 0.2 * f)), fil, eje);
        float pl = pow(fil, 7.0) * 9.0;                                           // pliegues: crestas finas y brillantes
        velo = sh * (pow(fil, 4.6) * 4.2 + pl) * smoothstep(-0.75, 0.25, c);
        if (TEAR > 0.01) {
          float tn = fbm(p * 0.22 + T * 0.05);
          float hueco = TEAR * smoothstep(0.55, 0.72, tn) * smoothstep(0.15, 0.8, c);
          borde = TEAR * exp(-pow((tn - 0.6) / 0.022, 2.0)) * smoothstep(0.15, 0.8, c) * exp(-d * d / (w * w * 5.0));
          velo *= 1.0 - 0.96 * hueco;
        }
        velo *= (1.0 + 0.5 * clamp(DEN / 30.0, 0.0, 1.0)) * smoothstep(0.5, 4.0, t);
      }
    }
    if (r > rm && r < rb && c > -0.6) funda = pow(fbm(vec3(p.x * 0.35 - T * 0.5 * f, p.y * 0.35, p.z * 0.35)), 3.0) * 0.5 * (0.3 + 0.7 * clamp(DEN / 6.0, 0.08, 1.0)) * smoothstep(-0.6, 0.9, c);
    if (abs(r - rb) < 1.8 && c > -0.2) choque = exp(-pow((r - rb) / 0.6, 2.0)) * 0.3 * smoothstep(-0.2, 0.9, c) * (0.5 + fbm(p * 0.3 + T * 0.1));
    if (r > rb) { vec3 gq = vec3(p.x - T * 6.0 * f, p.y, p.z) * vec3(0.16, 1.2, 1.2), gi = floor(gq), gf = fract(gq);
      grano = smoothstep(5.0, 18.0, t) * step(0.986 - 0.02 * clamp(DEN / 5., 0., 1.), h(gi)) * smoothstep(0.07, 0.0, length(gf.yz - 0.5)) * smoothstep(0.0, 0.5, gf.x) * smoothstep(1.0, 0.6, gf.x); }
    if (TEAR > 0.01 && abs(p.x) < 1.5 && abs(p.z) < 1.5) chorro = TEAR * exp(-pow(abs(p.x) / 0.28, 2.0) - pow(abs(p.z) / 0.28, 2.0)) * step(1.0, abs(p.y)) * step(abs(p.y), rm * 0.95)
                 * pow(fbm(vec3(p.x * 3.0, p.y * 0.6 - T * 3.0 * sign(p.y), p.z * 3.0)), 2.0) * 2.0;
    float cerca = smoothstep(1.5, 9.0, t);
    float lit = 0.14 + 0.86 * smoothstep(-0.55, 0.85, c);                         // el Sol está en -x: la nariz recibe, la cola queda en sombra
    vec3 colV = mix(vec3(0.42, 0.52, 0.66), calido, smoothstep(0.25, 0.85, lit)) * lit * (1.0 + 2.2 * contra);
    vec3 e = colV * velo * 1.6 * (1.0 - 0.3 * TEAR) * (0.35 + 0.65 * smoothstep(2.0, 10.0, t))
          + calido * ((funda * 0.03 + choque * 0.05) * cerca * lit + grano * 34.0 * smoothstep(-0.4, 0.6, c) + chorro * 5.0 + borde * 38.0);
    acc += tr * e * dt * 0.09;
    tr *= exp(-(velo * 0.55 + (funda + choque) * cerca + chorro) * dt * 0.03);
    if (tr < 0.01) break;
  }
  if (tE < 1e8) acc += tr * tierra(CP + rd * tE, rd);
  float dm = length(cross(CP, rd)), dl = -b;
  if (dl > 0.0 && dm > 1.0) { vec3 pc = CP + rd * dl; float sl = smoothstep(-0.3, 0.7, -pc.x / dm);
    acc += tr * vec3(0.45, 0.75, 1.0) * exp(-(dm - 1.0) / 0.018) * (0.15 + 1.4 * sl) * 0.9; }
  if (any(isnan(acc)) || any(isinf(acc))) acc = vec3(0);
  o = vec4(min(acc, vec3(60.0)), 1);
}`;
// halo de la máquina: satélites y trazas de órbita como puntos aditivos
const PVS = `#version 300 es
in vec4 a; in vec2 b;                     // a = (radio, inclinación, nodo, fase) · b = (tipo, brillo)
uniform vec3 CP, CT; uniform float FOV, ASP, R0, AL, T, ESC, PA;
out float vb; out float vo; out float vk; out float vt;
void main(){
  float k = b.x, w = (k < 1.5 ? 6.2832 / 5700.0 : k < 3.5 ? 6.2832 / 43080.0 : 6.2832 / 86164.0) * ESC;   // periodos reales (s)
  float u = a.w + ((k == 0.0 || k == 2.0 || k == 4.0) ? T * w : 0.0);
  vec3 N = vec3(cos(a.z), 0, sin(a.z)), M = vec3(-sin(a.z), 0, cos(a.z)), Y = vec3(0, 1, 0);
  vec3 p = a.x * (cos(u) * N + sin(u) * (cos(a.y) * M + sin(a.y) * Y));
  vec3 fw = normalize(CT - CP), rt = normalize(cross(fw, vec3(0,1,0))), up = cross(rt, fw);
  vec3 v = p - CP; float z = dot(v, fw), dist = length(v);
  vec2 s = vec2(dot(v, rt), dot(v, up)) * FOV / z; s.x /= ASP;
  vec3 rd = v / dist; float bb = dot(CP, rd), cc = dot(CP, CP) - 1.0, di = bb * bb - cc;
  bool oculto = di > 0.0 && (-bb - sqrt(di)) > 0.0 && (-bb - sqrt(di)) < dist;
  gl_Position = (z < 0.05 || oculto) ? vec4(9, 9, 9, 1) : vec4(s * 2.0, 0.0, 1.0);
  float c = -p.x / a.x, rm = R0 * pow(2.0 / (1.0 + c), AL);
  vo = step(rm, a.x); vk = a.w * 97.0 + a.z * 13.0; vt = k;
  float sat = (k == 0.0 || k == 2.0 || k == 4.0) ? 1.0 : 0.0;
  float sol = clamp(0.5 - 0.5 * (p.x / a.x), 0.0, 1.0);                       // lado de día (Sol en -x)
  vb = b.y * (0.35 + 0.65 * sol);
  float fl = step(0.9985, fract(sin(a.w * 431.7 + a.z * 77.1 + floor(T * 0.7 + a.w * 9.0) * 3.3) * 9573.1));   // destello: el panel refleja el Sol
  vb += fl * 6.0 * sol;
  gl_PointSize = sat > 0.5 ? (k == 0.0 ? clamp(12.0 / dist, 0.9, 2.0) : clamp(30.0 / dist, 1.2, 5.0)) * (0.7 + 0.4 * b.y) * (1.0 + fl * 1.5) : 1.4;
}`;
const PFS = `#version 300 es
precision highp float; in float vb; in float vo; in float vk; in float vt; out vec4 o; uniform float T, PA;
void main(){
  vec2 c = gl_PointCoord - 0.5; float core = smoothstep(0.5, 0.0, length(c)); core *= core;
  bool sat = (vt == 0.0 || vt == 2.0 || vt == 4.0);
  float fallo = vo > 0.5 ? step(0.55, fract(sin(vk + floor(T * 11.0) * 13.1) * 4375.5)) : 1.0;
  vec3 cian = vec3(0.0, 0.9, 1.0);
  float a = (sat ? (0.7 + 0.9 * vb) * (vt == 0.0 ? 0.4 : 1.0) : (vt == 1.0 ? 0.014 : vt == 3.0 ? 0.06 : 0.16)) * PA;
  vec3 col = mix(cian, vec3(1.0), sat ? 0.22 : 0.0) * core * a * (vo > 0.5 ? 0.5 * fallo : 1.0);
  o = vec4(col, 0.0);
}`;
const COPIA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; void main(){ o = texture(S, uv); }`;
// ACUMULA: mezcla el velo nuevo (dibujado a escala E del búfer) con la historia; A = peso del nuevo
const ACUMULA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S, H; uniform vec2 E; uniform float A;
void main(){ vec3 n = texture(S, uv * E).rgb, p = texture(H, uv).rgb;
  vec3 m = mix(p, n, A); o = vec4(m, 1); }`;
const UMBRAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform float U;
void main(){ vec3 c = texture(S, uv).rgb; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(U, U * 2.5, l), 1); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D S; uniform vec2 DIR;
void main(){ vec3 s = vec3(0); float w[7] = float[](0.2, 0.17, 0.12, 0.08, 0.05, 0.025, 0.012); s += texture(S, uv).rgb * w[0];
  for (int i = 1; i < 7; i++){ s += (texture(S, uv + DIR * float(i)).rgb + texture(S, uv - DIR * float(i)).rgb) * w[i]; } o = vec4(s, 1); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D S, B1, B2, AN, TX; uniform vec2 R; uniform float SEED, GL, TXA, FUN;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + SEED) * 43758.5453); }
void main(){
  vec2 u = uv;
  // fallo de la máquina: desplazamientos de franjas cuando los satélites quedan fuera del velo
  float fr = floor(u.y * 90.0), g = step(1.0 - GL * 0.06, h(vec2(fr, floor(SEED * 7.0)))) * GL;
  u.x += g * (h(vec2(fr, 3.0)) - 0.5) * 0.03;
  vec2 d = (u - 0.5) * 0.0025;                                                   // aberración cromática radial, sutil
  vec3 c = vec3(texture(S, u + d).r, texture(S, u).g, texture(S, u - d).b);
  c += texture(B1, u).rgb * 0.55 + texture(B2, u).rgb * 0.45 + texture(AN, u).rgb * vec3(0.75, 0.95, 1.1) * 0.55;
  c = max(c - 0.006, 0.0); c = 1.0 - exp(-c * 1.2); c = c * c * (2.15 - 1.15 * c);   // negro más hondo, luces que no se lavan
  float r = length((uv - 0.5) * vec2(R.x / R.y, 1.0)); c *= 1.0 - 0.45 * smoothstep(0.35, 1.1, r);
  float l = dot(c, vec3(0.33)); c += (h(uv * R) - 0.5) * 0.014 * (1.0 - l);
  vec4 tx = texture(TX, vec2(uv.x, 1.0 - uv.y)); c = mix(c, tx.rgb, tx.a * TXA);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1.0 / 1.05)) * FUN, 1);
}`;

function lcg(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// el halo: órbitas reales en su forma (radios, inclinaciones y periodos); el número de satélites es indicativo
function halo() {
  const R = lcg(4417), A = [], B = [], add = (r, i, n, f, k, b) => { A.push(r, i, n, f); B.push(k, b); };
  const capa = (planos, porPlano, r, inc, trazas) => {
    for (let p = 0; p < planos; p++) { const nodo = (p / planos) * 6.2832 + R() * 0.05;
      for (let s = 0; s < porPlano; s++) add(r + R() * 0.004, inc, nodo, (s / porPlano) * 6.2832 + p * 0.37, 0, R());
      for (let s = 0; s < trazas; s++) add(r, inc, nodo, (s / trazas) * 6.2832, 1, 0); }
  };
  capa(72, 22, 1.086, 0.925, 260);                // LEO 550 km · 53°
  capa(36, 20, 1.09, 1.70, 260);                  // LEO polar · 97,6°
  capa(28, 14, 1.075, 0.75, 200);                 // LEO 43°
  for (let p = 0; p < 6; p++) { const nodo = p * 1.0472; for (let s = 0; s < 5; s++) add(4.166, 0.96, nodo, s * 1.2566 + p, 2, R());
    for (let s = 0; s < 360; s++) add(4.166, 0.96, nodo, s * 0.01745, 3, 0); }                    // GPS · 20 200 km · 55°
  for (let s = 0; s < 560; s++) { const cl = Math.floor(R() * 16); add(GEO, 0.0, 0.0, cl / 16 * 6.2832 + (R() - 0.5) * 0.3 + (R() < 0.3 ? R() * 6.28 : 0), 4, R()); }
  for (let s = 0; s < 1440; s++) add(GEO, 0.0, 0.0, s / 1440 * 6.2832, 5, 0);                      // anillo geoestacionario
  return { A: new Float32Array(A), B: new Float32Array(B), n: A.length / 4 };
}

// fijo: render determinista (fotos y Reel): sin acumulación temporal ni resolución adaptable
export function crearEscena({ canvas, w, h, calidad = 'ALTA', teselas = 0, fijo = !!teselas } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: fijo, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const Q = CALIDAD[calidad] || CALIDAD.ALTA;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); p.u = {}; return p; };
  const U = (p, n) => (n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)));
  const P = { esc: prog(VS, ESCENA), pts: prog(PVS, PFS), cop: prog(VS, COPIA), acu: prog(VS, ACUMULA), umb: prog(VS, UMBRAL), blur: prog(VS, BLUR), fin: prog(VS, FINAL) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const k of ['esc', 'cop', 'acu', 'umb', 'blur', 'fin']) { gl.bindAttribLocation(P[k], 0, 'p'); gl.linkProgram(P[k]); P[k].u = {}; }
  const HL = halo(), vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
  gl.bindAttribLocation(P.pts, 0, 'a'); gl.bindAttribLocation(P.pts, 1, 'b'); gl.linkProgram(P.pts); P.pts.u = {};
  const ba = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ba); gl.bufferData(gl.ARRAY_BUFFER, HL.A, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, HL.B, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const fbo = (fw, fh) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w: fw, h: fh }; };
  // capa de texto: una línea de dato grabada (la cartela explica el resto)
  const tc = document.createElement('canvas'), tex = gl.createTexture(); let txa = 0, txaObj = 0;
  let W = w, H = h, F = {};
  function crea() {
    for (const k in F) { gl.deleteFramebuffer(F[k].f); gl.deleteTexture(F[k].t); }   // libera los búferes del tamaño anterior
    // el velo es niebla: en vivo no necesita más de ~2,1 Mpx (pantallas retina y 4K se reescalan)
    const tope = fijo ? 1 : Math.min(1, Math.sqrt(2.1e6 / (W * H * Q.px * Q.px)));
    const sw = Math.max(64, Math.round(W * Q.px * tope)), shh = Math.max(36, Math.round(H * Q.px * tope));
    F = { S: fbo(sw, shh), H0: fbo(sw, shh), H1: fbo(sw, shh), M: fbo(W, H), A: fbo(W >> 2, H >> 2), B: fbo(W >> 2, H >> 2), C: fbo(W >> 3, H >> 3), D: fbo(W >> 3, H >> 3), E: fbo(W >> 2, H >> 2), G: fbo(W >> 2, H >> 2) };
    canvas.width = W; canvas.height = H; tc.width = W; tc.height = H; pintaTexto(lineas);
  }
  let lineas = [];
  function pintaTexto(ls) {
    const x = tc.getContext('2d'); x.clearRect(0, 0, W, H); const s = H / 1440;
    x.font = `${Math.max(9, Math.round(15 * s))}px "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
    ls.forEach(([str, col, a], i) => { x.fillStyle = col; x.globalAlpha = a; let cx = 120 * s; const y = H - (100 - 26 * i) * s;
      for (const ch of str) { x.fillText(ch, cx, y); cx += x.measureText(ch).width + 3.4 * s; } });
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  crea();
  // estado suavizado (el velo no salta: se mueve)
  const st = { v: 400, n: 3, bz: 0, r0: 11, al: 0.58, tear: 0, aur: 0.15 }, obj = { ...st };
  let tPrev = null;
  function estado(d) {
    const V = velo(d); Object.assign(obj, { v: d.v, n: d.n, bz: d.bz, r0: V.r0, al: V.al, tear: Math.max(0, Math.min(1, -d.bz / 12)), aur: 0.12 + Math.max(0, Math.min(1, -d.bz / 15)) * 0.9 });
    const km = V.km.toLocaleString('es-ES').replace(/\./g, ' ');
    lineas = [[`${d.fuente}  ·  ${d.ts}  ·  ${Math.round(d.v)} KM/S  ·  ${d.n.toFixed(2)} P/CM³  ·  BZ ${d.bz.toFixed(1)} NT`, '#fff7ed', 0.55],
      [`THE VEIL IS ${km} KM AWAY  ·  THE MACHINES LIVE AT 42 164 KM  ·  THIS WIND ARRIVES IN ${V.llega} MIN`, V.fuera ? '#ffffff' : '#00e5ff', 0.85]];
    if (V.fuera) lineas.push(['THE MACHINES ARE OUTSIDE THE VEIL', '#00e5ff', 0.95]);
    pintaTexto(lineas);
  }
  function suaviza(t) {
    const dt = tPrev == null ? 99 : Math.max(0, Math.min(1, t - tPrev)); tPrev = t; const k = 1 - Math.exp(-dt / 6);
    for (const key of Object.keys(st)) st[key] += (obj[key] - st[key]) * k;
  }
  function pase(p, dst, setup, tiles) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); const vw = dst ? dst.w : W, vh = dst ? dst.h : H; gl.viewport(0, 0, vw, vh);
    gl.useProgram(p); setup && setup(p); gl.bindVertexArray(vaoQ);
    if (!tiles) { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return; }
    gl.enable(gl.SCISSOR_TEST);
    for (let y = 0; y < vh; y += tiles) for (let x = 0; x < vw; x += tiles) { gl.scissor(x, y, tiles, tiles); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.finish(); }
    gl.disable(gl.SCISSOR_TEST);
  }
  const tx = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U(p, n), i); };
  // ritmo de frame: resolución adaptable (mantiene ~60 fps) y acumulación temporal (sin parpadeo de ruido)
  let recien = false, esc = 1, ema = 16.7, nF = 0, tReal = null, cpPrev = null, tCorte = -99, fr = 0, hist = 0;
  function frame(t, cam) {
    suaviza(t); const c = cam || { cp: [-38, 11, -44], ct: [-7, 0, 0], fov: 1.15 };
    const ahoraMs = performance.now(), dReal = tReal == null ? 16.7 : Math.min(250, ahoraMs - tReal); tReal = ahoraMs;
    if (!fijo) {
      ema += (dReal - ema) * 0.08;
      // objetivo: el periodo al que se quiere dibujar (60 Hz, 50 Hz de un proyector, o 33 ms si la salida va a 30 fps exactos)
      const ob = c.objetivoMs || 16.7;
      if (++nF % 12 === 0) { if (ema > ob * 1.17) esc = Math.max(0.42, esc * 0.9); else if (ema < ob * 0.87) esc = Math.min(1, esc * 1.04); }
    }
    // corte de cámara: si salta, la historia del velo funde hacia el plano nuevo (fundido, no salto)
    const salto = cpPrev && Math.hypot(c.cp[0] - cpPrev[0], c.cp[1] - cpPrev[1], c.cp[2] - cpPrev[2]) > 1.5;
    cpPrev = c.cp.slice(); if (salto) tCorte = t;
    const desde = t - tCorte, seco = !!c.seco;
    const dts = Math.max(0.004, dReal / 1000);
    let A = fijo ? 1 : 1 - Math.exp(-dts / 0.045);
    if (!fijo && !seco && desde < 0.9) A = Math.min(A, 1 - Math.exp(-dts / (0.06 + 0.3 * (1 - desde / 0.9))));
    if ((seco && desde < 0.05) || recien) { A = 1; recien = false; }
    const PA = fijo || seco ? 1 : Math.min(1, Math.max(0, (desde - 0.15) / 0.7));
    const ew = Math.max(32, Math.round(F.S.w * esc)), eh = Math.max(18, Math.round(F.S.h * esc));
    gl.disable(gl.BLEND);
    pase(P.esc, { f: F.S.f, w: ew, h: eh }, (p) => {
      gl.uniform2f(U(p, 'R'), ew, eh); gl.uniform1f(U(p, 'FR'), fijo ? 0 : (fr = (fr + 1) % 4096)); gl.uniform1f(U(p, 'T'), t); gl.uniform1f(U(p, 'R0'), st.r0); gl.uniform1f(U(p, 'AL'), st.al);
      gl.uniform1f(U(p, 'SPD'), st.v); gl.uniform1f(U(p, 'DEN'), st.n); gl.uniform1f(U(p, 'TEAR'), st.tear); gl.uniform1f(U(p, 'AUR'), st.aur);
      gl.uniform1f(U(p, 'PASOS'), fijo ? Q.pasos : Q.vivo); gl.uniform3fv(U(p, 'CP'), c.cp); gl.uniform3fv(U(p, 'CT'), c.ct); gl.uniform1f(U(p, 'FOV'), c.fov);
    }, teselas);
    const Hp = hist ? F.H1 : F.H0, Hn = hist ? F.H0 : F.H1; hist ^= 1;
    pase(P.acu, Hn, (p) => { tx(p, 'S', 0, F.S.t); tx(p, 'H', 1, Hp.t); gl.uniform2f(U(p, 'E'), ew / F.S.w, eh / F.S.h); gl.uniform1f(U(p, 'A'), A); });
    pase(P.cop, F.M, (p) => tx(p, 'S', 0, Hn.t));
    // la máquina
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.M.f); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const pp = P.pts; gl.useProgram(pp);
    gl.uniform3fv(U(pp, 'CP'), c.cp); gl.uniform3fv(U(pp, 'CT'), c.ct); gl.uniform1f(U(pp, 'FOV'), c.fov); gl.uniform1f(U(pp, 'ASP'), W / H);
    gl.uniform1f(U(pp, 'R0'), st.r0); gl.uniform1f(U(pp, 'AL'), st.al); gl.uniform1f(U(pp, 'T'), t); gl.uniform1f(U(pp, 'ESC'), c.esc || 1); gl.uniform1f(U(pp, 'PA'), PA);
    gl.bindVertexArray(vaoP); gl.drawArrays(gl.POINTS, 0, HL.n); gl.disable(gl.BLEND);
    // bloom en dos escalas y destello anamórfico (horizontal, frío)
    const bl = (src, dst, dx, dy) => pase(P.blur, dst, (p) => { tx(p, 'S', 0, src.t); gl.uniform2f(U(p, 'DIR'), dx / dst.w, dy / dst.h); });
    bl(F.M, F.A, 1, 0); bl(F.A, F.B, 0, 1); bl(F.B, F.A, 2, 0); bl(F.A, F.B, 0, 2);
    bl(F.B, F.C, 2, 0); bl(F.C, F.D, 0, 2); bl(F.D, F.C, 3, 0); bl(F.C, F.D, 0, 3);
    pase(P.umb, F.E, (p) => { tx(p, 'S', 0, F.M.t); gl.uniform1f(U(p, 'U'), 0.9); });
    bl(F.E, F.G, 4, 0); bl(F.G, F.E, 9, 0); bl(F.E, F.G, 18, 0);
    const out = st.r0 < GEO ? Math.min(1, (GEO - st.r0) * 1.5) : 0;
    txa += (1 - txa) * (1 - Math.exp(-dts / 0.35));
    pase(P.fin, null, (p) => { tx(p, 'S', 0, F.M.t); tx(p, 'B1', 1, F.B.t); tx(p, 'B2', 2, F.D.t); tx(p, 'AN', 3, F.G.t); tx(p, 'TX', 4, tex);
      gl.uniform2f(U(p, 'R'), W, H); gl.uniform1f(U(p, 'SEED'), (t * 7.13) % 97); gl.uniform1f(U(p, 'GL'), out); gl.uniform1f(U(p, 'TXA'), c.texto === false ? 0 : c.texto === 'fijo' ? 1 : txa); gl.uniform1f(U(p, 'FUN'), c.fundido == null ? 1 : c.fundido); });
  }
  return {
    frame, estado, velo: () => ({ ...st }),
    resize(w2, h2) { W = w2; H = h2; crea(); recien = true; },   // la historia es nueva: el primer frame no mezcla con negro
    info: () => ({ satelites: Math.round(HL.n), calidad, escala: esc, ms: ema }),
    fin: () => { gl.finish(); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
  };
}
