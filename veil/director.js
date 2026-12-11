// VØID_LOOM · VEIL — el DIRECTOR: decide el plano a partir del dato.
//   Viento en calma → planos lentos: ESCALA (lejos, el velo entero y la Tierra como un punto), FLANCO (el velo entero de perfil), NARIZ (de cara al Sol), CENIT (desde el norte),
//   CATEDRAL (dentro del velo, detrás de la Tierra, mirando al Sol) y ANILLO (rozando el anillo geoestacionario).
//   Golpe (racha de viento, Bz que gira al sur o una tormenta que llega) → NARIZ → ANILLO → CATEDRAL, en sincronía con el sonido.
export const NOMBRE = { ESCALA: 'ESCALA', FLANCO: 'FLANCO', NARIZ: 'NARIZ', CENIT: 'CENIT', CATEDRAL: 'CATEDRAL', ANILLO: 'ANILLO' };
const LENTOS = [['ESCALA', 20], ['FLANCO', 22], ['CATEDRAL', 18], ['NARIZ', 16], ['ANILLO', 16], ['FLANCO', 18], ['CENIT', 14]];
const rot = (p, a) => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const suave = (x) => x * x * (3 - 2 * x);

// cámara de cada plano en el instante u (s desde el corte); r0 = distancia actual del velo (RE)
export function camara(tipo, u, r0 = 12, s = 1) {
  // la cámara nunca se para: arranca suave (4 s) y sigue a velocidad constante; en planos largos satura sin frenazo
  const kr = (u < 4 ? u * u / 8 : u - 2) / 30, k = 1.4 * Math.tanh(kr / 1.4), g = (s % 2 ? 1 : -1);
  switch (tipo) {
    case 'ESCALA': return { cp: rot([34 - 4 * k, 6 + 2 * k, -50 + 4 * k], g * 0.05 * k), ct: [-9, 1, 2], fov: 1.2 };   // por detrás y a contraluz: el velo entero como una bóveda, la Tierra un punto con su anillo
    case 'NARIZ': return { cp: rot([-Math.max(38, r0 * 3.2), 7 + 2 * k, -6], g * 0.12 * k), ct: [0, 0.5, 0], fov: 1.35 };
    case 'CENIT': return { cp: [-r0 * 0.4, 62 - 6 * k, 0.01 + 4 * k * g], ct: [-r0 * 0.4, 0, 0], fov: 1.25 };
    case 'CATEDRAL': return { cp: rot([7.5 - 1.2 * k, 2.2 + 0.6 * k, -5.5], g * 0.06 * k), ct: [-r0 * 0.6, 3.5 + 1.5 * k, 2.5], fov: 0.82 };
    case 'ANILLO': {   // rozando el anillo; si el velo lo ha dejado fuera, la cámara se queda dentro del velo y mira la máquina a través de él
      const a = 2.6 + g * 0.18 * k, rc = r0 < 6.62 ? Math.max(2.6, r0 * 0.78) : 7.3;
      return { cp: [rc * Math.cos(a), 0.55 + 0.3 * k, rc * Math.sin(a)], ct: [-2.5, -0.2, 0], fov: r0 < 6.62 ? 0.95 : 1.05 }; }
    default: return { cp: rot(mix([-38, 11, -44], [-34, 9, -40], k), g * 0.1 * k), ct: [-7, 0, 0], fov: 1.15 };      // FLANCO
  }
}

export function crearDirector({ seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, cola = [], ultGolpe = -99;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), corte: true, ...extra });
  return {
    get plan() { return plan; },
    golpe(t) { if (t - ultGolpe < 40) return; ultGolpe = t; cola = [['NARIZ', 8, { golpe: true }], ['ANILLO', 9, { golpe: true }], ['CATEDRAL', 12, { golpe: true }]]; plan = null; },
    fuerza(tipo, t, dur = 9999) { cola = [[tipo, dur]]; plan = null; ultGolpe = 1e9; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}
