// VØID_LOOM · WAS — el DIRECTOR. Metros.
//   PLAZA   a la altura de los ojos, la multitud hasta la niebla       PASEO  la cámara camina entre la gente; las cabezas la siguen
//   ROSTRO  una persona de cerca: alguien está escribiendo sobre ella ahora     ALTO   desde arriba, la plaza entera
// FUE    (alguien ha muerto): ROSTRO del que se va → la palabra cambia a los CAMBIO s → GRÚA: la cámara sube y todos se giran a mirarlo
// LLEGA  (biografía nueva de alguien vivo): la figura se levanta del suelo → RUEDO: los de alrededor la miran
import { camino } from './gente.js';
export const CAMBIO = 3.2, NOMBRE = { PLAZA: 'PLAZA', PASEO: 'PASEO', ROSTRO: 'ROSTRO', ALTO: 'ALTO', FUE: 'FUE · PRIMER PLANO', GRUA: 'FUE · GRÚA', LLEGA: 'LLEGA', RUEDO: 'LLEGA · RUEDO' };
const LENTOS = [['PLAZA', 20], ['PASEO', 26], ['ROSTRO', 12], ['ALTO', 18], ['ROSTRO', 12], ['PASEO', 22]];
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }, mz = (a, b, k) => a + (b - a) * k, mv = (a, b, k) => a.map((x, i) => mz(x, b[i], k));
const rad = (d) => (d * Math.PI) / 180, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// posición relativa a una figura: 'f' metros delante, 'l' de lado, 'z' de alto
function rel(G, i, f, l, z) { const c = Math.cos(G.r[i]), s = Math.sin(G.r[i]); return [G.x[i] + s * f + c * l, G.y[i] - c * f + s * l, z]; }
export function camara(plan, t, asp, G, M) {
  const u = t - plan.t0, v = asp < 1, g = plan.s % 2 ? 1 : -1, i = plan.i, fv = (h, w) => rad(v ? w : h);
  const libre = (cp, r, obj) => (j, x, y) => { // quita a quien tape la cámara o la línea hasta el protagonista
    if (j === i && obj) return false; const dx = x - cp[0], dy = y - cp[1]; if (dx * dx + dy * dy < r * r) return true; if (!obj) return false;
    const ox = obj[0] - cp[0], oy = obj[1] - cp[1], L = Math.hypot(ox, oy), a = (dx * ox + dy * oy) / L; return a > 0 && a < L - 0.35 && Math.abs(dx * oy - dy * ox) / L < 0.34 + 0.16 * a; };
  const pecho = i >= 0 ? (M[G.m[i]].sh - 0.02) * G.s[i] : 1.3;
  const retrato = (k) => { const d = v ? mz(2.75, 2.35, k) : mz(2.7, 2.25, k), cp = rel(G, i, d, g * mz(0.62, 0.34, k), pecho + 0.10), ct = rel(G, i, 0, v ? 0 : g * 0.06, pecho + (v ? 0.0 : 0.015)); return { cp, ct, fov: fv(23.5, 31), foco: dist(cp, rel(G, i, 0.12, 0, pecho)), ap: 26, bok: 16, niebla: 0.05, z0: 3, libre: libre(cp, 0.9, ct) }; };
  switch (plan.tipo) {
    case 'PASEO': { const y = (plan.s % 17) - 20 + u * 0.62, cp = [camino(y), y, 1.52 + 0.012 * Math.sin(u * 3.6)], y2 = y + 4.2, ct = [camino(y2) + 0.25 * g * Math.sin(u * 0.21), y2, 1.30]; return { cp, ct, fov: fv(38, 46), foco: 3.4, ap: 9, bok: 12, niebla: 0.032, z0: 5, libre: libre(cp, 0.75), mira: [cp[0], cp[1] , 1.5, 0.85], ola: [cp[0], cp[1], -99, 9] }; }
    case 'ALTO': { const a = rad(-90 + g * (12 + u * 1.3)), R = 13.5, cp = [Math.cos(a) * R, Math.sin(a) * R, 9.2 - u * 0.05]; return { cp, ct: [0, 1.2, 0], fov: fv(38, 52), foco: 16, ap: 6, bok: 5, niebla: 0.016, z0: 16, libre: null }; }
    case 'ROSTRO': return retrato(sm(u / 14));
    case 'FUE': return retrato(sm(u / 9));
    case 'GRUA': { const k = sm(u / 11), cp = mv(rel(G, i, v ? 2.4 : 2.29, g * 0.34, pecho + 0.10), rel(G, i, v ? 11.5 : 9.6, g * 2.6, v ? 8.6 : 6.4), k), ct = mv(rel(G, i, 0, 0, pecho), rel(G, i, v ? 0.2 : -0.6, 0, 0.9), k), o = rel(G, i, 0, 0, pecho);
      return { cp, ct, fov: mz(fv(23.5, 31), fv(33, 44), k), foco: dist(cp, o), ap: mz(26, 7, k), bok: mz(16, 6, k), niebla: mz(0.05, 0.018, k), z0: mz(3, 12, k), libre: libre(cp, mz(0.9, 0.4, k), k < 0.6 ? o : null) }; }
    case 'LLEGA': { const k = sm(u / 9), cp = rel(G, i, mz(4.6, v ? 3.4 : 3.1, k), g * mz(1.0, 0.45, k), mz(1.0, 1.35, k)), ct = rel(G, i, 0, 0, mz(0.95, 1.12, k)); return { cp, ct, fov: fv(27, 36), foco: dist(cp, ct), ap: 18, bok: 14, niebla: 0.04, z0: 4, libre: libre(cp, 0.9, ct) }; }
    case 'RUEDO': { const k = sm(u / 12), a = g * mz(0.05, 0.42, k), R = mz(3.6, 6.6, k), cp = rel(G, i, Math.cos(a) * R, Math.sin(a) * R, mz(1.4, 3.0, k)), ct = rel(G, i, 0, 0, 1.0); return { cp, ct, fov: fv(32, 46), foco: dist(cp, ct), ap: 10, bok: 9, niebla: 0.026, z0: 6, libre: libre(cp, 0.8, k < 0.5 ? ct : null) }; }
    default: { const x = g * (3.2 - u * 0.07), cp = [x, -9.5 + u * 0.10, 2.25], ct = [x * 0.4, 0, 0.95]; return { cp, ct, fov: fv(34, 50), foco: 7, ap: 6, bok: 7, niebla: 0.024, z0: 7, libre: libre(cp, 1.1) }; }
  }
}
// luces y miradas que dependen del momento: ámbar del que se va, cálida de quien llega
export function momento(G, M, t, hechos, plan) {
  const luces = []; let mira = null, ola = null, gli = 0;
  for (const h of hechos.slice(-3)) {
    const te = t - h.t, i = h.i; if (te < 0 || te > 80) continue; const z = (M[G.m[i]].sh - 0.13) * G.s[i], p = (f, a) => rel(G, i, f, 0, a);
    if (h.q === 'fue') { const k = Math.min(1, te / 1.1) * (0.35 + 0.65 * Math.exp(-te / 26)) * (1 + 1.2 * Math.exp(-Math.max(0, te - 1.05) / 0.3) * (te > 1.05 ? 1 : 0));
      luces.push({ p: p(0.46, z - 0.16), c: [1, 0.30, 0.03], i: 1.3 * k, a: 0.10 }, { p: p(1.0, 0.55), c: [1, 0.30, 0.03], i: 3.2 * k, a: 0.8 });
      if (te < 1.1) gli = Math.max(gli, 0.55 * (1 - te / 1.1));
      if (te > 1.4 && te < 26) { mira = [G.x[i], G.y[i], 1.4, 1 - sm((te - 20) / 6)]; ola = [G.x[i], G.y[i], h.t + 1.6, 5.5]; } }
    else { const k = Math.min(1, Math.max(0, te - 0.2) / 1.2) * (0.3 + 0.7 * Math.exp(-te / 22)); luces.push({ p: p(0.55, z - 0.1), c: [1, 0.84, 0.62], i: 1.3 * k, a: 0.14 }, { p: p(0.5, 0.35 + Math.min(1.5, te * 0.5)), c: [1, 0.86, 0.66], i: 1.9 * k * (0.45 + 0.55 * Math.exp(-te / 4)), a: 0.5 });
      if (te > 2.6 && te < 24) { mira = [G.x[i], G.y[i], 1.4, 1 - sm((te - 18) / 6)]; ola = [G.x[i], G.y[i], h.t + 2.8, 5.0]; } }
  }
  // letras que suben: muchas de quien acaba de cambiar, un hilo fino de todos los «was» de hoy; y la onda que cruza la plaza
  const focos = [], ult = hechos.filter((h) => h.q === 'fue' && h.t < t).pop(); let onda = null;
  const foco = (i, tt, n) => focos.push({ p: rel(G, i, 0.25, 0, (M[G.m[i]].sh - 0.13) * G.s[i]), t: tt, n, r: G.r[i] });
  if (ult) { foco(ult.i, ult.t + 0.55, t - ult.t < 45 ? 2600 : 60); if (t - ult.t < 16) onda = [G.x[ult.i], G.y[ult.i], ult.t + 1.05, 1]; }
  for (let k = G.registro.length - 1, c = 0; k >= 0 && c < 50; k--) { const h = G.registro[k]; if (h.q !== 'fue' || (ult && h.i === ult.i) || h.t > t) continue; c++; foco(h.i, h.t - 40, 46); }
  return { luces, mira2: mira, ola2: ola, gli, focos, onda };
}
export function crearDirector({ G, seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0; const cola = [], recientes = [];
  const nuevo = (tipo, t, dur, ex = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), i: -1, ...ex });
  return {
    get plan() { return plan; }, get cola() { return cola.length; },
    // pide una escena; devuelve cuándo empieza (los hechos esperan su turno, nunca se pisan)
    escena(q, i, t) { const s2 = 1 + Math.floor(R() * 1000); if (cola.length > 6) return false; cola.push(q === 'fue' ? ['FUE', 8.6, { i, s: s2, q }] : ['LLEGA', 8.5, { i, s: s2, q }]); cola.push(q === 'fue' ? ['GRUA', 15, { i, s: s2 }] : ['RUEDO', 11, { i, s: s2 }]); if (plan && !['FUE', 'GRUA', 'LLEGA', 'RUEDO'].includes(plan.tipo)) plan.dur = Math.min(plan.dur, t - plan.t0); return true; },
    editado(i) { recientes.push(i); if (recientes.length > 30) recientes.shift(); },
    fuerza(tipo, t, ex) { cola.length = 0; nuevo(tipo, t, 9999, ex); },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; const i = tipo === 'ROSTRO' ? (recientes.filter((j) => Math.abs(G.r[j]) < 0.7 && G.est[j] === 0 && G.m[j] < 8).pop() ?? G.elige(R)) : -1; return nuevo(tipo, t, dur * (0.88 + R() * 0.24), { i });
    },
  };
}
