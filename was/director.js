// VØID_LOOM · WAS — el DIRECTOR. Una persona cada vez.
//   VIVE   alguien está: «is» encendido bajo la prenda. Entra por relevo, bloque a bloque, desde la persona anterior
//   FUE    la palabra cambia a los CAMBIO s; el cuerpo se estira, se vuelve tiempo y se marcha; negro
//   NACE   alguien se arma desde las filas de luz: después de cada FUE, o porque alguien vivo acaba de tener página
// estado(plan, t) es puro: consola y salida dibujan lo mismo con solo compartir el plan.
import { PERSONAS } from './cuerpo.js';
export const CAMBIO = 3.2, RELEVO = 1.7, DUR = { FUE: 19.5, NACE: 13 }, NOMBRE = { VIVE: 'IS', FUE: '«IS» → «WAS»', NACE: 'LLEGA' };
const lim = (x) => Math.max(0, Math.min(1, x)), sm = (x) => { x = lim(x); return x * x * (3 - 2 * x); }, mz = (a, b, k) => a + (b - a) * k;
const rnd = (n) => { const x = Math.sin(n * 91.17 + 7.3) * 43758.5453; return x - Math.floor(x); };
// encuadres: x, y del pecho y alto de la figura al empezar y al acabar (el plano empuja despacio)
const ENC = { CUERPO: [0.5, 0.50, 1.14, 0.5, 0.50, 1.24], PECHO: [0.5, 0.395, 1.72, 0.5, 0.385, 1.86], LEJOS: [0.5, 0.50, 0.80, 0.5, 0.50, 0.87], LADO: [0.35, 0.47, 1.34, 0.39, 0.47, 1.40], OTRO: [0.65, 0.47, 1.40, 0.61, 0.47, 1.34] };
const ORDEN = ['CUERPO', 'PECHO', 'LADO', 'LEJOS', 'OTRO', 'PECHO'];
function donde(enc, u, dur, asp) { const E = ENC[enc] || ENC.CUERPO, k = lim(u / dur), v = asp < 1; const x = mz(E[0], E[3], k), z = mz(E[2], E[5], k); return { x: v ? mz(x, 0.5, 0.75) : x, y: mz(E[1], E[4], k), z: v ? z * 0.92 : z }; }
const golpe = (u, a, d) => (u >= a && u < a + d ? Math.pow(1 - (u - a) / d, 1.4) : 0);
export const latido = (u) => { const f = ((u % 1.16) + 1.16) % 1.16; return Math.exp(-f / 0.13) + 0.55 * Math.exp(-Math.max(0, f - 0.2) / 0.12) * (f > 0.2 ? 1 : 0); };
// cortes: instantes de las ediciones reales más recientes (segundos)
export function estado(plan, t, asp = 16 / 9, cortes = []) {
  let u = t - plan.t0; const e = { t, sem: 1 + (plan.s % 37), dir: plan.s % 2 ? 1 : -1, a: { p: plan.p, ...donde(plan.enc, u, plan.dur, asp) } };
  let c = 0; for (const k of cortes) c = Math.max(c, golpe(t - k, 0, 0.42) * (0.55 + 0.45 * rnd(k)));
  if (plan.tipo === 'FUE') {
    const g = u - CAMBIO, d = e.dir, q = sm(u / 2.6), A = e.a; A.x = mz(plan.x0 ?? 0.5, asp < 1 ? 0.5 - d * 0.10 : 0.5 - d * 0.14, sm((u - 0.6) / 6)); A.y = mz(plan.y0 ?? A.y, A.y, q); A.z = mz(plan.z0 ?? A.z, A.z, q);
    e.luz = u < CAMBIO ? 0.80 + 0.34 * Math.max(0, Math.exp(-(((u - 0.15 + 0.82) % 0.82) / 0.16))) : g < 1.05 ? (Math.floor(u * 13) % 3 ? 1.25 : 0.25) : 1.05 * Math.exp(-(g - 1.05) / 13) + 0.12;
    e.pal = u < CAMBIO ? 0 : sm(g / 0.95) * (g < 1.05 && Math.floor(u * 11) % 4 === 0 ? 0.4 : 1); e.corte = Math.max(c * (g < 0 ? 0.6 : 0), g > 0 && g < 1.05 ? 0.95 * (1 - g / 1.05) : 0);
    // «was» se lee entera casi dos segundos; después el cuerpo se va
    e.arr = g < 0.9 ? 0 : lim(0.10 * sm((g - 0.9) / 1.2) + 0.92 * Math.pow(sm((g - 2.7) / 6.6), 0.85)); e.ida = sm((g - 7.4) / 7.4); e.frio = 1 - 0.25 * sm(g / 3); return e;
  }
  if (plan.tipo === 'NACE') { const pre = plan.antes ? 1.3 : 0;
    if (u < pre) { const k = u / pre; e.a = plan.antes; e.corte = 0.9 * Math.sin(Math.PI * k); e.luz = e.frio = Math.floor(u * 14) % 3 ? (1 - k) ** 1.5 : 0.15 * (1 - k); return e; }
    u -= pre; const n = sm((u - 0.5) / 4.6); e.arr = 1 - Math.pow(n, 1.15); e.ida = 1 - sm(u / 3.6); e.luz = 0.25 + (plan.vivo ? 1.25 : 0.95) * sm((u - 2.4) / 1.6) - (plan.vivo ? 0.5 : 0.2) * sm((u - 5) / 5) + 0.12 * latido(t) * sm((u - 5) / 2); e.corte = c * sm((u - 5) / 1); return e; }
  e.luz = 0.90 + 0.13 * latido(t); e.corte = c;
  if (plan.antes && u < RELEVO) { const k = u / RELEVO; e.b = e.a; e.a = plan.antes; e.mez = sm(k); e.corte = Math.max(c, 0.75 * Math.sin(Math.PI * k)); }
  return e;
}
export function crearDirector({ seed = 7, alPlan } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), S = () => 1 + Math.floor(R() * 1000);
  let plan = null, bolsa = [], o = 0, vidas = 0, p = -1; const cola = [];
  const otra = () => { if (!bolsa.length) { bolsa = Array.from({ length: PERSONAS }, (_, i) => i); for (let i = bolsa.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]]; } if (bolsa[bolsa.length - 1] === p) bolsa.reverse(); } return (p = bolsa.pop()); };
  const pon = (x) => { plan = { s: S(), ...x }; alPlan && alPlan(plan); return plan; };
  return {
    get plan() { return plan; }, get cola() { return cola.length; },
    // un hecho real: si hay alguien en pantalla, le toca a esa persona en cuanto acabe su relevo
    hecho(x, t) { if (cola.length > 5) return false; cola.push(x); if (plan && plan.tipo === 'VIVE') plan.dur = Math.min(plan.dur, Math.max(RELEVO + 0.6, t - plan.t0)); return true; },
    // cada dos relevos (unos 55 s entre «was» y «was»: quien pasa un minuto en la sala ve uno), la sala vuelve sobre alguien que se ha ido hoy (dato real de las últimas 24 h, con su hora)
    decide(t, asp, hoy) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (!plan || plan.tipo === 'FUE') { const k = cola.findIndex((x) => x.q === 'llega'), v = k >= 0 ? cola.splice(k, 1)[0] : null; vidas = 0; return pon({ tipo: 'NACE', t0: t, dur: DUR.NACE, p: otra(), enc: 'CUERPO', vivo: !!v }); }
      const ult = estado(plan, t, asp).a, k = cola.findIndex((x) => x.q === 'fue'), l = cola.findIndex((x) => x.q === 'llega');
      const fin = (d) => pon({ tipo: 'FUE', t0: t, dur: DUR.FUE, p: plan.p, enc: plan.enc === 'PECHO' ? 'PECHO' : 'CUERPO', x0: ult.x, z0: ult.z, y0: ult.y, txt: d.txt, hora: d.hora || null, vivo: !!d.vivo });
      if (k >= 0) return fin(cola.splice(k, 1)[0]); if (l >= 0) { cola.splice(l, 1); vidas = 0; return pon({ tipo: 'NACE', t0: t, dur: DUR.NACE, p: otra(), enc: 'CUERPO', vivo: true, antes: ult }); }
      if (vidas >= 2) { const d = hoy && hoy(); if (d) return fin(d); }
      vidas++; return pon({ tipo: 'VIVE', t0: t, dur: 9 + R() * 3, p: otra(), enc: ORDEN[o++ % ORDEN.length], antes: ult });
    },
  };
}
