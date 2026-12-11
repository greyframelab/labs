// VØID_LOOM · PATHOGEN — el DIRECTOR: decide el plano a partir del dato.
//   En calma, planos lentos alrededor de la herida más reciente:
//     HERIDA  la herida, la placa y el bosque de haces detrás (el plano de la pieza)
//     PLACA   rasante sobre la placa: se lee la URL grabada
//     CENIT   desde arriba: la infección como un circuito impreso sobre la carne; los haces son puntos
//     RAS     a ras de los cables, hacia el bosque de haces y las torres
//     BOSQUE  plano abierto: todo el cuerpo, todas las infecciones vivas
//   MORDIDA (URL nueva) → HERIDA (la mordida) → PLACA → CENIT, en sincronía con el sonido.
//   CAÍDA (URL tumbada) → CICATRIZ: la cámara mira cómo se apaga ese haz.
export const NOMBRE = { HERIDA: 'HERIDA', PLACA: 'PLACA', CENIT: 'CENIT', RAS: 'RAS', BOSQUE: 'BOSQUE', CICATRIZ: 'CICATRIZ' };
const LENTOS = [['HERIDA', 22], ['RAS', 16], ['CENIT', 16], ['BOSQUE', 18], ['PLACA', 14], ['HERIDA', 18]];
const vfov = (g) => 0.5 / Math.tan((g * Math.PI) / 360);

// cámara de cada plano en el instante u (s desde el corte), relativa a la herida H = [x, z]
export function camara(tipo, u, H = [1.8, 12.5], s = 1, S = null) {
  const kr = (u < 4 ? (u * u) / 8 : u - 2) / 30, k = 1.4 * Math.tanh(kr / 1.4), g = s % 2 ? 1 : -1;
  const [hx, hz] = H;
  switch (tipo) {
    case 'PLACA': { const px = hx - 4.55, pz = hz - 3.65;
      return { cp: [px - 3.2 + g * 1.6 * k, 1.75 - 0.15 * k, pz - 3.4 + 0.5 * k], ct: [px - 0.6 + g * 1.2 * k, 0.45, pz + 0.6], fov: vfov(38), foco: 4.6 }; }
    case 'CENIT': { const a = g * 0.08 * k + 0.3;
      return { cp: [hx + Math.sin(a) * 0.1, 30 - 4 * k, hz - 0.1 - 3 + 2 * k], ct: [hx, 0, hz + 1.5], fov: vfov(46), foco: 30 }; }
    case 'RAS': return { cp: [hx - 9 + g * 2.5 * k, 1.35 + 0.2 * k, hz - 7 + 2 * k], ct: [hx + 6, 2.4, hz + 60], fov: vfov(44), foco: 14 };
    case 'BOSQUE': return { cp: [hx * 0.3 + g * 4 * k, 16 - 2 * k, Math.min(hz, 40) - 26 + 3 * k], ct: [hx * 0.2, 3, 95], fov: vfov(52), foco: 60 };
    case 'CICATRIZ': { const [sx, sz] = S || H; return { cp: [sx - 4 + g * 1.5 * k, 10 - k, sz - 13 + 2 * k], ct: [sx, 2.2, sz + 3], fov: vfov(46), foco: 15 }; }
    default: return { cp: [hx - 1.8 + g * 0.6 * k, 4.5 - 0.3 * k, hz - 13.5 + 1.6 * k], ct: [hx - 1.5, 0, hz + 12], fov: vfov(50), foco: 11.5 };   // HERIDA
  }
}

export function crearDirector({ seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, cola = [];
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), ...extra });
  return {
    get plan() { return plan; },
    mordida() { cola = [['HERIDA', 9, { golpe: true }], ['PLACA', 8, { golpe: true }], ['CENIT', 10, { golpe: true }]]; plan = null; },
    caida(S) { if (plan && plan.golpe && plan.tipo !== 'CICATRIZ') return; cola = [['CICATRIZ', 7, { golpe: true, S }]]; plan = null; },
    fuerza(tipo, t, dur = 9999) { cola = [[tipo, dur]]; plan = null; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}
