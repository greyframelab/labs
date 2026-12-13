// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · el DIRECTOR: dos estados y sus planos.
//   LÍNEA       todo el aire a la vez (20–30 s), siempre empieza en SALA. Planos lentos: SALA, MURO, SUELO, RASANTE, CENIT.
//   ANTICIPACIÓN los 6 s antes: el trazo ámbar de la voz late y la cámara se acerca a su frecuencia.
//   EXTRACCIÓN  una sola voz llena el muro (4 compases). Planos: SALA o FRENTE (de cara a su frecuencia).
// La extracción cae siempre en un compás: el sonido y la imagen la marcan en el mismo instante.
import { SALA } from './escena.js';
export const NOMBRE = { SALA: 'SALA', MURO: 'MURO', SUELO: 'SUELO', RASANTE: 'RASANTE', CENIT: 'CENIT', FRENTE: 'FRENTE', ANTICIPA: 'HACIA LA VOZ' };
const LENTOS = [['MURO', 10], ['SUELO', 9], ['RASANTE', 8], ['CENIT', 9], ['MURO', 9], ['RASANTE', 8]];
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
    case 'ANTICIPA': { const a = camara('SALA', 0, 1, s, dom), b = { cp: [WX + 9.0, EYE + 0.1, zd - 4.5], ct: [WX, EYE + 0.2, zd + 0.4], fl: 1.05 };
      const kk = ease(u / dur); return { cp: lerp(a.cp, b.cp, kk), ct: lerp(a.ct, b.ct, kk), fl: a.fl + (b.fl - a.fl) * kk }; }
    case 'FRENTE': { const kk = 1 - Math.pow(1 - Math.min(1, u / dur), 2); return { cp: lerp([WX + 9.0, EYE + 0.1, zd - 4.5], [WX + 6.6, EYE, zd - 2.2], kk), ct: lerp([WX, EYE + 0.2, zd + 0.4], [WX, EYE + 0.35, zd + 1.4], kk), fl: 1.05 }; }
    default: { const cp = lerp([0, EYE, -0.3], [0.15, EYE, 0.5], k), f = [Math.sin(YAW), 0, Math.cos(YAW)];   // SALA (el frame aprobado)
      return { cp, ct: [cp[0] + f[0], EYE, cp[2] + f[2]], fl: 1.031 }; }
  }
}

export function crearDirector({ seed = 7, primera = null } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, estado = 'LINEA', proxEx = null, ex = null, n = 0, armado = false, salaHecha = false;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), ...extra });
  const BARS = 4;
  return {
    get plan() { return plan; },
    get estado() { return estado; },
    get ex() { return ex; },             // { t0, t1 } de la extracción en curso o la próxima
    // fuerza una extracción lo antes posible (cambio de receptor, golpe del aire…)
    pronto(t) { if (estado === 'LINEA' && proxEx && proxEx - t > 12) proxEx = t + 6 + R() * 3; },
    // nivel de extracción 0..1 en el instante t (sube en 0,5 s, baja en 0,9 s al volver)
    // la onda se abre desde su frecuencia en 1,6 s y se pliega de vuelta en 1,2 s
    ext(t) { if (!ex) return 0; if (t < ex.t0) return 0; if (t < ex.t0 + 1.6) return ease((t - ex.t0) / 1.6); if (t < ex.t1) return 1; return Math.max(0, 1 - ease((t - ex.t1) / 1.2)); },
    ant(t) { if (estado !== 'LINEA' || proxEx == null || !armado) return 0; return ease(1 - (proxEx - t) / 6); },
    decide(t, bar = 2.5) {
      if (proxEx == null) proxEx = t + (primera ?? 15 + R() * 3);   // la primera llega pronto
      if (estado === 'LINEA' && t >= proxEx - 0.05) {
        const t0 = proxEx;
        ex = { t0, t1: t0 + BARS * bar, n: n++ }; estado = 'EXTRACCION'; armado = false;
        return nuevo('FRENTE', t0, BARS * bar + 1.4, { ex: true });
      }
      if (estado === 'EXTRACCION' && t >= ex.t1 + 1.4) { estado = 'LINEA'; proxEx = t + 20 + R() * 10; plan = null; salaHecha = false; }
      if (armado && estado === 'LINEA' && (!plan || plan.tipo !== 'ANTICIPA')) return nuevo('ANTICIPA', t, Math.max(0.5, proxEx - t));
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (!salaHecha) { salaHecha = true; return nuevo('SALA', t, Math.min(12, Math.max(4, (proxEx || t + 99) - t - 6))); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length];
      return nuevo(tipo, t, Math.min(dur * (0.85 + R() * 0.3), Math.max(3, (proxEx || t + 99) - t - 6)));
    },
    get proxima() { return proxEx; },
    arma(t0) { proxEx = t0; armado = true; },
    get armado() { return armado; },
  };
}
