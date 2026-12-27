// VØID_LOOM · VEIL — el VIAJE (v2). Una sola cámara, sin cortes.
// Sale de las luces de las ciudades, cruza la máquina, descubre que está dentro de una bóveda, atraviesa la tela, la ve entera
// desde fuera, rodea la cola y vuelve a casa de cara al viento. Una vuelta dura unos 3 minutos y medio y empalma consigo misma.
// Las estaciones se miden en radios terrestres (a) y en la distancia real del velo (b·r0): si el viento aprieta, el encuadre lo acompaña.
//   az: 0 = hacia el Sol · 180 = lado de noche. el: altura sobre el ecuador (grados). ct: punto de mira [RE] + [r0].
const G = Math.PI / 180;
export const ESTACIONES = [
  { n: 'HOGAR', a: 1.95, b: 0, az: 142, el: 24, ca: [0, 0.35, 0], cb: [0, 0, 0], fov: 0.86, d: 26 },
  { n: 'ANILLO', a: 6.4, b: 0.12, az: 118, el: 9, ca: [0, 0.6, 0], cb: [-0.08, 0, 0], fov: 0.92, d: 24 },
  { n: 'BOVEDA', a: 0, b: 1.15, az: 163, el: 13, ca: [0, 0, 0], cb: [-0.4, 0.22, 0], fov: 1.22, d: 32 },
  { n: 'PIEL', a: 0, b: 2.35, az: 108, el: 26, ca: [0, 0, 0], cb: [0.15, 0.35, 0.2], fov: 0.95, d: 28 },
  { n: 'FLANCO', a: 0, b: 3.3, az: 70, el: 12, ca: [0, 0, 0], cb: [0.45, 0.05, 0], fov: 0.88, d: 30 },
  { n: 'NARIZ', a: 0, b: 3.1, az: 22, el: -9, ca: [0, 0, 0], cb: [-0.1, 0.12, 0], fov: 0.95, d: 26 },
  { n: 'COLA', a: 0, b: 2.5, az: -128, el: -16, ca: [0, 0, 0], cb: [-0.2, 0.15, 0], fov: 1.1, d: 30 },
];
const N = ESTACIONES.length; const t0s = []; let acc = 0; for (const e of ESTACIONES) { t0s.push(acc); acc += e.d; }
export const VUELTA = acc;
// ángulos sin salto entre estaciones (siempre por el camino corto)
const AZ = [ESTACIONES[0].az]; for (let i = 1; i <= N; i++) { let d = ESTACIONES[i % N].az - ESTACIONES[i - 1].az; d -= Math.round(d / 360) * 360; AZ.push(AZ[i - 1] + d); }
const GIRO = AZ[N] - AZ[0];
const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
export function estacion(tau) { const x = ((tau % VUELTA) + VUELTA) % VUELTA; let i = N - 1; while (t0s[i] > x) i--; return { i, u: (x - t0s[i]) / ESTACIONES[i].d, n: ESTACIONES[(x - t0s[i]) / ESTACIONES[i].d < 0.5 ? i : (i + 1) % N].n }; }
export function viaje(tau, r0 = 12) {
  let { i, u } = estacion(tau); u = u + 0.6 * (u * u * (3 - 2 * u) - u);                         // se demora un poco en cada estación, nunca se para
  const k = [i - 1, i, i + 1, i + 2], E = (j) => ESTACIONES[((j % N) + N) % N], z = (f) => cr(f(k[0]), f(k[1]), f(k[2]), f(k[3]), u);
  const az = z((j) => AZ[((j % N) + N) % N] + Math.floor(j / N) * GIRO) * G, el = z((j) => E(j).el) * G, r = Math.max(1.45, Math.exp(z((j) => Math.log(E(j).a + E(j).b * r0))));
  const ct = [0, 1, 2].map((c) => z((j) => E(j).ca[c] + E(j).cb[c] * r0)), a2 = 0.035 * Math.sin(tau * 0.11);
  return { cp: [-r * Math.cos(el) * Math.cos(az), r * Math.sin(el), r * Math.cos(el) * Math.sin(az)], ct, fov: z((j) => E(j).fov), up: [Math.sin(a2), Math.cos(a2), 0] };
}
export const tauDe = (n) => { const i = ESTACIONES.findIndex((e) => e.n === n); return i < 0 ? 0 : t0s[i]; };
// foto fija de una estación
export const camara = (n, u = 0, r0 = 12) => viaje(tauDe(n) + u, r0);
