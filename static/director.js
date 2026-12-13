// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · el DIRECTOR: dos estados y sus planos.
//   LÍNEA       todo el aire a la vez (40–80 s). Planos lentos: SALA, MURO, SUELO, RASANTE, CENIT.
//   EXTRACCIÓN  una sola voz llena el muro (4 compases). Planos: SALA o FRENTE (de cara a su frecuencia).
// La extracción cae siempre en un compás: el sonido y la imagen la marcan en el mismo instante.
import { SALA } from './escena.js';
export const NOMBRE = { SALA: 'SALA', MURO: 'MURO', SUELO: 'SUELO', RASANTE: 'RASANTE', CENIT: 'CENIT', FRENTE: 'FRENTE' };
const LENTOS = [['SALA', 16], ['MURO', 12], ['SUELO', 11], ['RASANTE', 10], ['SALA', 13], ['CENIT', 10], ['MURO', 11]];
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const { WX, Z0, LW, EYE } = SALA;
const YAW = (-25 * Math.PI) / 180;

// cámara del plano: u = segundos desde el corte, dur = duración, s = semilla (lado/encuadre), dom = frecuencia de la voz (0..1)
export function camara(tipo, u, dur = 10, s = 1, dom = 0.4) {
  const k = ease(u / dur), g = s % 2 ? 1 : -1;
  const zd = Z0 + dom * LW;
  switch (tipo) {
    case 'MURO': { const z = Z0 + 3 + (s % 5) * 4.5; return { cp: lerp([WX + 6.2, EYE, z - 0.6 * g], [WX + 5.6, EYE, z + 0.6 * g], k), ct: [WX, EYE - 0.25, z + 0.8 * g], fl: 1.25 }; }
    case 'SUELO': return { cp: lerp([WX + 4.8, 0.32, Z0 - 0.4], [WX + 4.5, 0.36, Z0 + 1.2], k), ct: [WX + 0.6, 0.9, Z0 + 16], fl: 1.15 };
    case 'RASANTE': { const z = Z0 + 1 + (s % 3) * 5; return { cp: lerp([WX + 0.55, EYE + 0.05, z], [WX + 0.5, EYE + 0.02, z + 1.6], k), ct: [WX + 0.05, EYE - 0.05, z + 14], fl: 1.5 }; }
    case 'CENIT': return { cp: lerp([WX + 3.2, 9.5, Z0 + 4], [WX + 3.4, 9.2, Z0 + 7], k), ct: [WX + 1.2, 0, Z0 + 12], fl: 1.1 };
    case 'FRENTE': return { cp: lerp([WX + 7.5, EYE, zd + 0.7 * g], [WX + 6.8, EYE, zd - 0.3 * g], k), ct: [WX, EYE + 0.3, zd], fl: 1.05 };
    default: { const cp = lerp([0, EYE, -0.3], [0.15, EYE, 0.5], k), f = [Math.sin(YAW), 0, Math.cos(YAW)];   // SALA (el frame aprobado)
      return { cp, ct: [cp[0] + f[0], EYE, cp[2] + f[2]], fl: 1.031 }; }
  }
}

export function crearDirector({ seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, estado = 'LINEA', proxEx = null, ex = null, n = 0;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), ...extra });
  const BARS = 4;
  return {
    get plan() { return plan; },
    get estado() { return estado; },
    get ex() { return ex; },             // { t0, t1 } de la extracción en curso o la próxima
    // fuerza una extracción lo antes posible (cambio de receptor, golpe del aire…)
    pronto(t) { if (estado === 'LINEA' && proxEx && proxEx - t > 12) proxEx = t + 6 + R() * 3; },
    // nivel de extracción 0..1 en el instante t (sube en 0,5 s, baja en 0,9 s al volver)
    ext(t) { if (!ex) return 0; if (t < ex.t0) return 0; if (t < ex.t0 + 0.5) return ease((t - ex.t0) / 0.5); if (t < ex.t1) return 1; return Math.max(0, 1 - ease((t - ex.t1) / 0.9)); },
    decide(t, bar = 2.5) {
      if (proxEx == null) proxEx = t + 14 + R() * 6;            // la primera llega pronto
      if (estado === 'LINEA' && t >= proxEx - 0.05) {
        const t0 = proxEx;
        ex = { t0, t1: t0 + BARS * bar, n: n++ }; estado = 'EXTRACCION';
        return nuevo(n % 2 ? 'FRENTE' : 'SALA', t0, BARS * bar + 1.4, { ex: true });
      }
      if (estado === 'EXTRACCION' && t >= ex.t1 + 1.4) { estado = 'LINEA'; proxEx = t + 40 + R() * 40; plan = null; }
      if (plan && t < plan.t0 + plan.dur) return plan;
      const [tipo, dur] = LENTOS[k++ % LENTOS.length];
      return nuevo(tipo, t, Math.min(dur * (0.85 + R() * 0.3), Math.max(4, (proxEx || t + 99) - t)));
    },
    get proxima() { return proxEx; },
    arma(t0) { proxEx = t0; },
  };
}
