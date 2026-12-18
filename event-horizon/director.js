// VØID_LOOM · EVENT HORIZON — el DIRECTOR: decide el plano. Unidades: radios de Schwarzschild (la sombra mide ~2,6).
//   GENERAL  el agujero entero, el disco por encima y por debajo de la sombra (la lente)
//   CAÍDA    desde arriba y cerca: se lee cómo el dato pasa de texto a hexadecimal, a binario y a hilo
//   RASANTE  a ras del disco: el texto en primer plano a escala de edificio, la sombra monumental detrás
//   ÓRBITA   una vuelta lenta alrededor, a poca altura
//   CÉNIT    desde el polo: el disco entero como un disco de vinilo de texto que gira hacia el centro
// CHORRO (bloque minado o sismo M ≥ 6): RASANTE → GENERAL, en sincronía con el impacto del sonido.
export const NOMBRE = { GENERAL: 'GENERAL', CAIDA: 'CAÍDA', RASANTE: 'RASANTE', ORBITA: 'ÓRBITA', CENIT: 'CÉNIT' };
const LENTOS = [['GENERAL', 24], ['CAIDA', 20], ['RASANTE', 18], ['ORBITA', 26], ['GENERAL', 18], ['CENIT', 16], ['CAIDA', 18], ['RASANTE', 16]];
const rad = (d) => (d * Math.PI) / 180;
const esf = (D, inc, yaw) => [D * Math.cos(rad(inc)) * Math.sin(rad(yaw)), D * Math.sin(rad(inc)), -D * Math.cos(rad(inc)) * Math.cos(rad(yaw))];

// cámara del plano 'tipo' a u segundos del corte; s = semilla del plano (lado del movimiento)
export function camara(tipo, u, s = 1, asp = 16 / 9) {
  const kr = (u < 4 ? (u * u) / 8 : u - 2) / 30, k = 1.4 * Math.tanh(kr / 1.4), g = s % 2 ? 1 : -1;
  const vert = asp < 1;                 // pantalla vertical (Reel o móvil): un poco más de campo
  const fv = (f) => rad(vert ? f * 1.25 : f);
  switch (tipo) {
    case 'CAIDA': return { cp: esf(13 - 0.8 * k, 27 + 2 * k, g * 4 * k), ct: [0, 0, -5], fov: fv(36) };
    case 'RASANTE': return { cp: esf(11.5 - 0.9 * k, 3.2 + 0.4 * k, 14 - g * 5 * k), ct: [0, 0.15, 0], fov: fv(52) };
    case 'ORBITA': return { cp: esf(16, 12 + 2 * Math.sin(u * 0.05), g * u * 2.6), ct: [0, 0, 0], fov: fv(42) };
    case 'CENIT': return { cp: esf(24 - 2 * k, 72, g * u * 1.2), ct: [0, 0, 0], fov: fv(40) };
    default: return { cp: esf(19 + 2 * k, 8.5 + 0.8 * k, g * 6 * k), ct: [0, -0.1, 0], fov: fv(40) };   // GENERAL
  }
}

export function crearDirector({ seed = 11 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, cola = [], ultChorro = -99;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), ...extra });
  return {
    get plan() { return plan; },
    chorro(t) { if (t - ultChorro < 30) return; ultChorro = t; cola = [['RASANTE', 10, { golpe: true }], ['GENERAL', 16, { golpe: true }]]; plan = null; },
    fuerza(tipo, t, dur = 9999) { cola = [[tipo, dur]]; plan = null; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}
