// VØID_LOOM · PATHOGEN — el DIRECTOR: decide el plano a partir del dato.
//   En calma, planos de 6 a 9 s alrededor de la herida más reciente:
//     HERIDA  la herida, la placa y el bosque de haces detrás (el plano de la pieza)
//     PLACA   rasante sobre la placa: se lee la URL grabada
//     CENIT   desde arriba: la infección como un circuito impreso sobre la carne; los haces son puntos
//     RAS     a ras de los cables, hacia el bosque de haces y las torres
//     BOSQUE  plano abierto: todo el cuerpo, todas las infecciones vivas y las torres con el dato en grande
//     SEGUIR  la cámara vuela baja detrás del frente de la infección mientras avanza
//     VUELO   la cámara cruza el bosque de haces hacia las torres
//     GRUA    de la herida al cielo: revela el bosque de haces y las torres
//   MORDIDA (URL nueva) → HERIDA (la mordida) → PLACA (qué es) → SEGUIR (cómo se extiende) → GRUA (cuántas hay), en sincronía con el sonido.
//   CAÍDA (URL tumbada) → CICATRIZ: la cámara mira cómo se apaga ese haz.
export const NOMBRE = { HERIDA: 'HERIDA', PLACA: 'PLACA', CENIT: 'CENIT', RAS: 'RAS', BOSQUE: 'BOSQUE', CICATRIZ: 'CICATRIZ', SEGUIR: 'SEGUIR', GRUA: 'GRÚA', VUELO: 'VUELO' };
const LENTOS = [['VUELO', 9], ['HERIDA', 7], ['GRUA', 9], ['PLACA', 6], ['RAS', 7], ['BOSQUE', 8], ['CENIT', 6]];
const vfov = (g) => 0.5 / Math.tan((g * Math.PI) / 360);

// cámara de cada plano en el instante u (s desde el corte), relativa a la herida H = [x, z]
export function camara(tipo, u, H = [1.8, 12.5], s = 1, S = null) {
  const kr = (u < 1 ? (u * u) / 2 : u - 0.5) / 11, k = 1.4 * Math.tanh(kr / 1.4), g = s % 2 ? 1 : -1;
  const [hx, hz] = H;
  switch (tipo) {
    case 'PLACA': { const px = hx - 4.55, pz = hz - 3.65;
      return { cp: [px - 0.6 + g * 1.5 * k, 3.7 - 0.5 * k, pz - 5.6 + 0.7 * k], ct: [px + 1.1 + g * 0.3 * k, 0.5, pz + 0.7], fov: vfov(50), foco: 6.6 }; }
    case 'CENIT': { const a = g * 0.08 * k + 0.3;
      return { cp: [hx + Math.sin(a) * 0.1, 30 - 4 * k, hz - 0.1 - 3 + 2 * k], ct: [hx, 0, hz + 1.5], fov: vfov(46), foco: 30 }; }
    case 'VUELO': { const z = 14 + 7 * u, x = 2 + 2.2 * Math.sin(u * 0.45) * g; return { cp: [x, 4.2 + 1.3 * Math.sin(u * 0.35), z], ct: [x + 1.6 * Math.cos(u * 0.45) * g, 4.6 + 0.35 * u, z + 20], fov: vfov(62), foco: 24 }; }
    case 'RAS': return { cp: [hx - 9 + g * 2.5 * k, 1.35 + 0.2 * k, hz - 7 + 2 * k], ct: [hx + 6, 2.4, hz + 60], fov: vfov(44), foco: 14 };
    case 'BOSQUE': return { cp: [hx * 0.3 + g * 4 * k, 16 - 2 * k, Math.min(hz, 40) - 26 + 3 * k], ct: [hx * 0.2, 3, 95], fov: vfov(52), foco: 60 };
    case 'SEGUIR': { // S = [x, z, dx, dz]: el frente de la infección y su dirección
      const [fx, fz, dx, dz] = S || [hx, hz, 0, 1], nx = -dz, nz = dx;
      return { cp: [fx - dx * 3.2 + nx * 1.4 * g, 2.4, fz - dz * 3.2 + nz * 1.4 * g], ct: [fx + dx * 2.5, 0.2, fz + dz * 2.5], fov: vfov(48), foco: 4.5 }; }
    case 'GRUA': { const e = Math.min(1, u / 8.5), q = e * e * (3 - 2 * e);
      return { cp: [hx - 2.5 + g * 2 * q, 0.9 + 21 * q, hz - 5 - 12 * q], ct: [hx + 0.5 * g, 0.6 + 5 * q, hz + 6 + 40 * q], fov: vfov(50 + 6 * q), foco: 8 + 50 * q }; }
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
    mordida() { cola = [['HERIDA', 5, { golpe: true }], ['PLACA', 5, { golpe: true }], ['SEGUIR', 5.5, { golpe: true }], ['GRUA', 8.5, { golpe: true }]]; plan = null; },
    caida(S) { if (plan && plan.golpe && plan.tipo !== 'CICATRIZ') return; cola = [['CICATRIZ', 5.5, { golpe: true, S }]]; plan = null; },
    fuerza(tipo, t, dur = 9999) { cola = [[tipo, dur]]; plan = null; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}

// el frente de la infección (para SEGUIR): recorre la rama más larga que sale de la herida; f ∈ [0, 1] a lo largo del plano
export const frente = (h, f) => { const ramas = h.T.S.filter((r) => r.d0 === 0), s = ramas.reduce((m, r) => (r.dist[r.dist.length - 1] > m.dist[m.dist.length - 1] ? r : m), ramas[0]);
  const Lr = s.dist[s.dist.length - 1], D = Math.min(Lr - 0.01, Math.max(0.3, Lr * (0.3 + 0.68 * Math.min(1, Math.max(0, f))))); let j = 1; while (j < s.pts.length - 1 && s.dist[j] < D) j++;
  const a = s.pts[j - 1], b = s.pts[j], q = (D - s.dist[j - 1]) / (s.dist[j] - s.dist[j - 1] || 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [h.x + a[0] + (b[0] - a[0]) * q, h.z + a[1] + (b[1] - a[1]) * q, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
