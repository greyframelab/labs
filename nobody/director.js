// VØID_LOOM · NOBODY — el GUION. Cada ciclo es un organoide: un terminal le pregunta y él solo puede disparar.
// El tiempo es el de la grabación, segundo a segundo. Solo se estiran, 6,5 veces, los dos segundos más densos. Cada organoide sigue donde lo dejó.
// La última pregunta no tiene hora fija: se busca un silencio que está en la grabación, se pregunta cuando empieza, y se espera.
import { busca } from './datos.js';
export const CPS = 17, LENTO = 6.5;
const miles = (n) => n.toString().replace(/\B(?=(\d{3})+$)/g, ',');
// lo que se le pregunta. Todas las respuestas son ciertas. Nunca se inventa una
const GUION = [
  () => [['body', 'none'], ['eyes', 'none'], ['mouth', 'none'], ['is it alive', 'it was']],
  (o) => [['name', o.id], ['born', 'no'], ['is this now', 'no. ' + o.fecha], ['is it alive', 'it was']],
  (o) => [['words', 'none'], ['signals', miles(o.n)], ['meaning', 'unknown'], ['does it know', 'nobody knows']],
  () => [['body', 'none'], ['skin', 'none'], ['hands', 'none'], ['is it someone', 'nobody knows']],
];
export const nuevaMemoria = () => ({ n: 0, r: {} });
// a quién le toca: a quien más grabación le queda por enseñar, en proporción
const turno = (M, O) => { let k = 0, m = 9; O.forEach((o, i) => { if ((M.r[i] || 0) + 75 > o.dur) return; const f = (M.r[i] || 0) / o.dur + ((i * 17) % 45) * 1e-5; if (f < m) { m = f; k = i; } }); return k; };
const cuenta = (T, a, b) => busca(T, b) - busca(T, a);
export function siguiente(M, O) {
  const k = turno(M, O), o = O[k], T = o.T; let r0 = M.r[k] || 0; if (r0 + 75 > o.dur) r0 = 0;
  const G = GUION[M.n % 4](o), S = [], P = [], SEG = []; let t = 0, r = r0;
  const plano = (d, c, m, z, corte) => { P.push({ a: t, b: t + d, k: c, dol: m, zo: z, corte: !!corte }); t += d; }, tramo = (d, v = 1) => { SEG.push([t, t + d, r, r + d * v]); r += d * v; };
  // 1 · el interrogatorio
  S.push([2.6, 'q', 'what are you'], [4.7, 'a', 'human brain tissue'], [6.2, 'a', 'grown in a lab']); let x = 8.6; for (const [q, a] of G.slice(0, 3)) { S.push([x, 'q', q], [x + .5 + q.length / CPS, 'a', a]); x += 1.75 + (q.length + a.length * .4) / CPS; }
  const f1 = Math.max(13.6, x + .4); S.push([f1 + 3.3, 'q', G[3][0]], [f1 + 5.3, 'a', G[3][1]], [f1 + 7, 'q', 'can it speak'], [f1 + 8.5, 'a', 'only like this:']); const habla = f1 + 8.4;
  // 2 · los dos segundos más densos de los próximos
  const c0 = r0 + f1 + 11.6; let s = c0, m = -1; for (let y = c0; y < Math.min(c0 + 24, o.dur - 32); y += .25) { const n = cuenta(T, y, y + 2) - (y - c0) * .4; if (n > m) { m = n; s = y; } }
  const esp = s - r0; tramo(esp); const wA = 1;
  plano(f1, 'B', [-.10, .02], [1, 1.06]); plano(2.9, 'E', [.10, 0], [1.04, 1]); let q = esp - t; if (q > 19) { plano(11, 'A', [-.10, 0], [1, 1.07]); plano(q - 11 > 13 ? 6 : (q - 11) / 2, 'D', [.10, 0], [1.05, 1]); plano(esp - t, 'A', [.10, 0], [1.08, 1]); } else plano(q, 'A', [-.10, 0], [1, 1.07]);
  const s1 = t; tramo(2 * LENTO, 1 / LENTO); plano(3.6, 'C', [.12, 0], [1.06, 1], 1); plano(3, 'D', [-.10, .03], [1, 1.06]); plano(2.6, 'E', [-.12, 0], [1, 1.08]); plano(s1 + 2 * LENTO - t, 'A', [.10, 0], [1.10, 1]); const s2 = t;
  // 3 · los demás
  const v0 = t + 1.5; P[P.length - 1].b += 1.5; t = v0; plano(4.6, 'V', [0, 0], [1.10, 1], 1); plano(6.5, 'W', [0, 0], [1.55, 1]); const v1 = t;
  // 4 · el silencio: el más hondo de los próximos 36 s, y lo que viene después
  const y0 = r + (v1 - s2) + 2.2; let g = null, best = 0; for (let i = busca(T, y0); i < T.length - 1 && T[i] < Math.min(y0 + 36, o.dur - 9); i++) { const d = T[i + 1] - T[i]; if (d < 1.15) continue; const n = cuenta(T, T[i + 1], T[i + 1] + 1), z = Math.min(d, 5) * Math.sqrt(1 + n) - (T[i] - y0) * .10; if (z > best) { best = z; g = [T[i], T[i + 1]]; } }
  let pide = null, resp = null, fin; const R = (y) => s2 + (y - r); 
  if (g) { const largo = g[1] - g[0], esc = largo > 6 ? 0 : 1; pide = R(g[0]) + .12 + (largo > 6 ? largo - 6 : 0); resp = R(g[1]); if (pide - v1 > 15) { plano((pide - v1 - 5) / 2, 'E', [.08, 0], [1, 1.05], 1); plano((pide - v1 - 5) / 2, 'A', [-.08, 0], [1.05, 1]); plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05]); } else plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05], 1); fin = resp + 5; }
  else { pide = v1 + 2.6; const y = r + (pide + 1.3 - s2), i = busca(T, y); resp = i < T.length && T[i] - y < 3 ? R(T[i]) : pide + 3; plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05], 1); fin = resp + 5; }   // hay quien no calla nunca: se le pregunta igual, y no ha dejado de hablar
  const dur = fin + 5.5; SEG.push([s2, dur, r, r + dur - s2]);
  const sig = { n: M.n + 1, r: { ...M.r, [k]: r + fin - s2 } }; if (O.every((oo, i) => (sig.r[i] || 0) + 75 > oo.dur)) sig.r = {};
  return { n: M.n, k, S, P, SEG, habla, s1, s2, v0, v1, pide, resp, fin, dur, mem: sig, r45: O.map((oo, i) => { const a = M.r[i] || 0; return a + 14 > oo.dur ? 0 : a; }), titulos: [[v0 + 1.3, v0 + 3, '> how many', 'q'], [v0 + 3, v0 + 4.7, '45', 'n'], [v0 + 5.7, v0 + 8.2, '856,988 signals', ''], [v0 + 8.5, v0 + 11, 'nobody asked', '']], ficha: `${o.id}   ${o.fecha}   ${Math.round(r0)} s – ${Math.round(r + fin - s2)} s` };
}
export const aGrab = (p, t) => { for (const [a, b, c, d] of p.SEG) if (t < b) return c + (t - a) * (d - c) / (b - a); const [, b, , d] = p.SEG[p.SEG.length - 1]; return d + t - b; };
export const aPieza = (p, r) => { for (const [a, b, c, d] of p.SEG) if (r < d) return a + (r - c) * (b - a) / (d - c); const [, b, , d] = p.SEG[p.SEG.length - 1]; return b + r - d; };
export const teclas = (p) => { const K = []; for (const [a, k, s] of p.S) if (k === 'q') for (let i = 0; i < s.length; i++) K.push(a + i / CPS); if (p.titulos.length) for (let i = 0; i < 8; i++) K.push(p.titulos[0][0] + i / CPS); if (p.pide != null) for (let i = 0; i < 15; i++) K.push(p.pide + i / CPS); return K; };
// planos que están en pantalla en t: el actual y, si encadena, el anterior
const XF = .7;
export function escena(p, t) {
  if (t >= p.fin) return []; let i = 0; while (i < p.P.length - 1 && t >= p.P[i + 1].a) i++;
  const f = (s, w) => { const q = Math.min(1, Math.max(0, (t - s.a) / (s.b - s.a + XF))), e = q * q * (3 - 2 * q) * .5 + q * .5; return { k: s.k, w, u: e - .5, z: s.zo[0] * (1 - e) + s.zo[1] * e, dol: s.dol }; };
  const s = p.P[i]; if (i && !s.corte && t < s.a + XF) { let w = (t - s.a) / XF; w = w * w * (3 - 2 * w); return [f(s, w), f(p.P[i - 1], 1 - w)]; } return [f(s, 1)];
}
// reel: la misma pieza en 35 s, con el organoide y el momento del vídeo (fs363-org1, segundo 313)
export function planReel(O) {
  const k = 1, S = [[.15, 'q', 'what are you'], [1.35, 'a', 'human brain tissue'], [2.3, 'a', 'grown in a lab'], [3.6, 'q', 'body'], [4.2, 'a', 'none'], [4.8, 'q', 'eyes'], [5.4, 'a', 'none'], [7.0, 'q', 'is it alive'], [8.2, 'a', 'it was'], [9.2, 'q', 'can it speak'], [10.4, 'a', 'only like this:']];
  const P = [['B', 6.6, [-.10, .02], [1, 1.06]], ['A', 5.4, [-.08, 0], [1, 1.06]], ['C', 2.4, [.12, 0], [1.06, 1], 1], ['E', 2.2, [-.12, 0], [1, 1.08]], ['A', 4.4, [.10, 0], [1.10, 1]], ['W', 6, [0, 0], [1.7, 1], 1], ['B', 6.2, [.08, 0], [1, 1.05], 1]]; let t = 0; const Q = P.map(([kk, d, dol, zo, c]) => { const x = { a: t, b: t + d, k: kk, dol, zo, corte: !!c }; t += d; return x; });
  const r1 = 342 + 59.93 - 40, resp = 30.6;    // la respuesta: segundo 361,93 de la grabación
  return { n: 0, k, S, P: Q, SEG: [[0, 12, 328, 340], [12, 21, 340, 342], [21, 27, 342, 348], [27, 60, r1 - 3.6, r1 + 29.4]], habla: 10.2, s1: 12, s2: 21, v0: 21, v1: 27, pide: 27.5, resp, fin: 33.2, dur: 36.5, r45: O.map((o) => (o.dur > 200 ? 60 : 20)), titulos: [[21.4, 22.6, '> how many', 'q'], [22.6, 23.7, '45', 'n'], [23.9, 25.3, '856,988 signals', ''], [25.5, 26.95, 'nobody asked', '']], ficha: '' };
}
