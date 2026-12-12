// VØID_LOOM · STATIC — el DIRECTOR: decide el plano a partir del dato.
//   ESCRITURA  macro rasante bajo el cabezal: los pines nacen con el instante
//   PEINE      los dientes de acero se doblan al paso de cada pin: el plano del golpe
//   RASANTE    a ras del tambor, como un paisaje: la radio del planeta como ciudad
//   CENITAL    desde arriba: el tambor se lee como el waterfall de radio
//   MAQUINA    el mecanismo entero: el plano que explica la pieza
//   ONDA       el frente de onda cruza la máquina y levanta los pines
//   ORIGEN     un planeta negro: se enciende el receptor que escucha y salen las ondas
// RAYO → PEINE con fotograma en negativo · CAMBIO DE RECEPTOR → ORIGEN → MAQUINA · cada cierto tiempo, una ONDA.
export const NOMBRE = { ESCRITURA: 'ESCRITURA', PEINE: 'PEINE', RASANTE: 'RASANTE', CENITAL: 'CENITAL', MAQUINA: 'MÁQUINA', ONDA: 'ONDA', ORIGEN: 'ORIGEN' };
const LENTOS = [['MAQUINA', 14], ['ESCRITURA', 10], ['CENITAL', 11], ['PEINE', 9], ['RASANTE', 12], ['MAQUINA', 12], ['ESCRITURA', 9], ['RASANTE', 10]];
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// cámara del plano en el instante u (s desde el corte) de un plano de duración dur; s = semilla del plano (varía el lado)
export function camara(tipo, u, dur = 10, s = 1) {
  const k = ease(u / dur), g = s % 2 ? 1 : -1, x0 = ((s % 7) - 3) * 0.35;
  switch (tipo) {
    case 'ESCRITURA': return { cp: lerp([x0 - 0.48, 1.31, -0.44], [x0 - 0.18 * g, 1.27, -0.38], k), ct: [x0 + 0.30, 1.02, 0.12], fl: 2.6, foco: 0.75 };
    case 'PEINE': return { cp: lerp([x0 - 0.62 * g, 0.42, -1.56], [x0 - 0.30 * g, 0.44, -1.50], k), ct: [x0 + 0.10 * g, 0.52, -0.86], fl: 2.4, foco: 0.9 };
    case 'RASANTE': return { cp: lerp([-2.65 * g, 1.10, -0.30], [-2.0 * g, 1.08, -0.33], k), ct: [2.0 * g, 0.86, -0.35], fl: 3.0, foco: 2.5 };
    case 'CENITAL': return { cp: lerp([x0, 3.25, -0.72], [x0 + 0.45 * g, 3.05, -0.6], k), ct: [x0 + 0.2, 0.9, -0.35], fl: 1.8, foco: 2.4 };
    case 'ONDA': return { cp: lerp([-2.3 * g, 1.25, -2.7], [-1.95 * g, 1.12, -2.35], k), ct: [0.3 * g, 0.3, -0.3], fl: 2.0, foco: 3.0 };
    case 'ORIGEN': return { cp: [0, 0.3, -4.0 + 0.4 * k], ct: [0.15, 0.05, 0], fl: 1.9, foco: 4 };
    default: return { cp: lerp([-4.7 * g, 2.1, -4.3], [-3.6 * g, 2.4, -5.1], k), ct: [0.1 * g, 0.05, 0.0], fl: 2.2, foco: 5.5 };   // MAQUINA
  }
}

export function crearDirector({ seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, cola = [], ultOnda = 0;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), ...extra });
  return {
    get plan() { return plan; },
    rayo(t) { if (plan && plan.golpe) return; cola = [['PEINE', 4.5, { golpe: true, rayo: t }]]; plan = null; },
    cambio() { cola = [['ORIGEN', 6.5, { golpe: true }], ['MAQUINA', 10, { golpe: true }]]; plan = null; },
    onda(t) { ultOnda = t; cola = [['ONDA', 6, { golpe: true, onda: t }]]; plan = null; },
    fuerza(tipo, t, dur = 9999) { cola = [[tipo, dur]]; plan = null; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      if (t - ultOnda > 70) { ultOnda = t; return nuevo('ONDA', t, 6, { onda: t }); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}
