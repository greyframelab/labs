// VØID_LOOM · NOBODY — el GUION. Cada ciclo es un organoide y una sesión de código: alguien le pregunta y él solo puede disparar.
// El tiempo es el de la grabación, segundo a segundo. Solo se estiran, 6,5 veces, los dos segundos más densos. Cada organoide sigue donde lo dejó.
// La última pregunta no tiene hora fija: se busca un silencio que está en la grabación, se pregunta cuando empieza, y se espera.
// Al final el programa interpreta la respuesta que acabas de ver y devuelve un valor: NOBODY.
import { busca } from './datos.js';
export const CPS = 24, LENTO = 6.5;
const miles = (n) => n.toString().replace(/\B(?=(\d{3})+$)/g, ',');
// la sesión: [orden, lo que devuelve]. Todo lo que devuelve es cierto. Nunca se inventa una respuesta
const GUION = [
  () => [['tissue.body', 'none'], ['tissue.eyes', 'none'], ['tissue.mouth', 'none'], ['tissue.alive', 'it was']],
  (o) => [['tissue.name', o.id], ['tissue.born', 'no'], ['tissue.live', 'no. ' + o.fecha], ['tissue.alive', 'it was']],
  (o) => [['tissue.words', 'none'], ['signals.count()', miles(o.n)], ['signals.meaning()', 'unknown'], ['tissue.alive', 'it was']],
  () => [['tissue.body', 'none'], ['tissue.skin', 'none'], ['tissue.hands', 'none'], ['tissue.someone', 'unknown']],
];
export const PIDE = 'ask("is anyone there")', JUICIO = 'decode(answer)';
export const nuevaMemoria = () => ({ n: 0, r: {} });
// a quién le toca: a quien más grabación le queda por enseñar, en proporción
const turno = (M, O) => { let k = 0, m = 9; O.forEach((o, i) => { if ((M.r[i] || 0) + 75 > o.dur) return; const f = (M.r[i] || 0) / o.dur + ((i * 17) % 45) * 1e-5; if (f < m) { m = f; k = i; } }); return k; };
const cuenta = (T, a, b) => busca(T, b) - busca(T, a);
const campo = (v, k = 1) => [[v + .5 * k, 'q', 'tissues.count()'], [v + 1.4 * k, 'a', '45'], [v + 2.4 * k, 'q', 'signals.count()'], [v + 3.3 * k, 'a', '856,988'], [v + 4.4 * k, 'q', 'signals.meaning()'], [v + 5.5 * k, 'a', 'unknown']];
export function siguiente(M, O) {
  const k = turno(M, O), o = O[k], T = o.T; let r0 = M.r[k] || 0; if (r0 + 75 > o.dur) r0 = 0;
  const G = GUION[M.n % 4](o), S = [], P = [], SEG = []; let t = 0, r = r0;
  const plano = (d, c, m, z, corte) => { P.push({ a: t, b: t + d, k: c, dol: m, zo: z, corte: !!corte }); t += d; }, tramo = (d, v = 1) => { SEG.push([t, t + d, r, r + d * v]); r += d * v; };
  // 1 · la sesión: primero solo se ve lo que hay; luego alguien escribe
  const b0 = 5.6; let x = b0 + 1; const orden = (q, a, gap = 1) => { S.push([x, 'q', q]); x += .35 + q.length / CPS; for (const y of [].concat(a)) { S.push([x, 'a', y]); x += .55; } x += .45 * gap; };
  orden('ask("what are you")', ['human brain tissue', 'grown in a lab'], 2); for (const [q, a] of G.slice(0, 3)) orden(q, a, 1.3);
  const f1 = x + .3, f2 = f1 + 3.6; x = f2 + 1.1; orden(G[3][0], G[3][1], 2.2); S.push([x, 'q', 'tissue.speak()']); const habla = x + .9;
  // 2 · los dos segundos más densos de los próximos
  const c0 = r0 + habla + 4.5; let s = c0, m = -1; for (let y = c0; y < Math.min(c0 + 22, o.dur - 32); y += .25) { const n = cuenta(T, y, y + 2) - (y - c0) * .4; if (n > m) { m = n; s = y; } }
  tramo(s - r0); t = 0; plano(b0, 'S', [-.30, 0], [1, 1.10]); plano(f1 - b0, 'B', [-.10, .02], [1, 1.06]); plano(3.6, 'R', [.12, 0], [1.05, 1]); const q = s - r0 - t; if (q > 21) { plano(11.5, 'A', [-.10, 0], [1, 1.06]); plano(Math.min(5, (q - 11.5) / 2), 'E', [.10, 0], [1.05, 1]); plano(s - r0 - t, 'A', [.10, 0], [1.08, 1]); } else plano(q, 'A', [-.10, 0], [1, 1.07]);
  const s1 = t; tramo(2 * LENTO, 1 / LENTO); plano(3.4, 'T', [.12, .03], [1, 1.08], 1); plano(3.4, 'S', [.30, 0], [1.12, 1]); plano(2.6, 'E', [-.12, 0], [1, 1.08]); plano(s1 + 2 * LENTO - t, 'A', [.10, 0], [1.10, 1]); const s2 = t;
  // 3 · los demás
  const v0 = t + 1.2; P[P.length - 1].b += 1.2; t = v0; plano(7.4, 'F', [0, 0], [1.10, 1], 1); plano(4.6, 'W', [0, 0], [1.5, 1]); const v1 = t;
  // 4 · el silencio: el más hondo de los próximos 36 s, y lo que viene después
  const y0 = r + (v1 - s2) + 2.2; let g = null, best = 0; for (let i = busca(T, y0); i < T.length - 1 && T[i] < Math.min(y0 + 36, o.dur - 9); i++) { const d = T[i + 1] - T[i]; if (d < 1.4) continue; const n = cuenta(T, T[i + 1], T[i + 1] + 1), z = Math.min(d, 5) * Math.sqrt(1 + n) - (T[i] - y0) * .10; if (z > best) { best = z; g = [T[i], T[i + 1]]; } }
  let pide = null, resp = null; const R = (y) => s2 + (y - r);
  if (g) { const largo = g[1] - g[0]; pide = R(g[0]) + .06 + (largo > 6 ? largo - 6 : 0); resp = R(g[1]); if (pide - v1 > 15) { plano((pide - v1 - 5) / 2, 'R', [.10, 0], [1, 1.05], 1); plano((pide - v1 - 5) / 2, 'S', [.30, 0], [1.08, 1]); plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05]); } else plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05], 1); }
  else { pide = v1 + 2.6; const y = r + (pide + 1.5 - s2), i = busca(T, y); resp = i < T.length && T[i] - y < 3 ? R(T[i]) : pide + 3; plano(resp + 5 - t, 'B', [.08, 0], [1, 1.05], 1); }   // hay quien no calla nunca: se le pregunta igual, y no ha dejado de hablar
  const fin = resp + 5, dur = fin + 7.4; SEG.push([s2, dur, r, r + dur - s2]);
  const sig = { n: M.n + 1, r: { ...M.r, [k]: r + fin - s2 } }; if (O.every((oo, i) => (sig.r[i] || 0) + 75 > oo.dur)) sig.r = {};
  return { n: M.n, k, S, P, SEG, habla, s1, s2, v0, v1, pide, resp, fin, dur, mem: sig, r45: O.map((oo, i) => { const a = M.r[i] || 0; return a + 14 > oo.dur ? 0 : a; }), campo: campo(v0), ficha: `${o.id}   ${o.fecha}   ${Math.round(r0)} s – ${Math.round(r + fin - s2)} s` };
}
export const aGrab = (p, t) => { for (const [a, b, c, d] of p.SEG) if (t < b) return c + (t - a) * (d - c) / (b - a); const [, b, , d] = p.SEG[p.SEG.length - 1]; return d + t - b; };
export const aPieza = (p, r) => { for (const [a, b, c, d] of p.SEG) if (r < d) return a + (r - c) * (b - a) / (d - c); const [, b, , d] = p.SEG[p.SEG.length - 1]; return b + r - d; };
// el juicio: sobre el negro, el programa interpreta la respuesta y devuelve un valor
export const DEC = .7, VALE = 1.75;
export const teclas = (p) => { const K = []; for (const [a, k, s] of [...p.S, ...p.campo, [p.pide, 'q', PIDE], [p.fin + DEC, 'q', JUICIO]]) if (k === 'q') for (let i = 0; i < s.length; i++) K.push(a + i / CPS); return K.sort((x, y) => x - y); };
// planos que están en pantalla en t: el actual y, si encadena, el anterior
const XF = .7;
export function escena(p, t) {
  if (t >= p.fin) return []; let i = 0; while (i < p.P.length - 1 && t >= p.P[i + 1].a) i++;
  const f = (s, w) => { const q = Math.min(1, Math.max(0, (t - s.a) / (s.b - s.a + XF))), e = q * q * (3 - 2 * q) * .5 + q * .5; return { k: s.k, w, u: e - .5, z: s.zo[0] * (1 - e) + s.zo[1] * e, dol: s.dol }; };
  const s = p.P[i]; if (i && !s.corte && t < s.a + XF) { let w = (t - s.a) / XF; w = w * w * (3 - 2 * w); return [f(s, w), f(p.P[i - 1], 1 - w)]; } return [f(s, 1)];
}
// reel: la misma pieza en 38 s, con el organoide y el momento del vídeo (fs363-org1)
export function planReel(O) {
  const S = [[.1, 'q', 'ask("what are you")'], [1.15, 'a', 'human brain tissue'], [1.8, 'a', 'grown in a lab'], [2.9, 'q', 'tissue.body'], [3.7, 'a', 'none'], [4.4, 'q', 'tissue.eyes'], [5.2, 'a', 'none'], [8.7, 'q', 'tissue.alive'], [9.5, 'a', 'it was'], [10.2, 'q', 'tissue.speak()']];
  const P = [['B', 6.2, [-.10, .02], [1, 1.06]], ['R', 2.3, [.12, 0], [1.05, 1]], ['A', 3.9, [-.08, 0], [1, 1.06]], ['T', 2.7, [.12, .03], [1, 1.08], 1], ['S', 2.5, [.30, 0], [1.10, 1]], ['A', 3.4, [.10, 0], [1.10, 1]], ['F', 5.2, [0, 0], [1.10, 1], 1], ['W', 1.6, [0, 0], [1.25, 1.1]], ['B', 6.2, [.08, 0], [1, 1.05], 1]]; let t = 0; const Q = P.map(([k, d, dol, zo, c]) => { const x = { a: t, b: t + d, k, dol, zo, corte: !!c }; t += d; return x; });
  const resp = 31.2, r1 = 361.93;    // la respuesta: segundo 361,93 de la grabación
  return { n: 0, k: 1, S, P: Q, SEG: [[0, 12.4, 327.6, 340], [12.4, 21, 340, 342], [21, 27.8, 342, 348.8], [27.8, 60, r1 - 3.4, r1 + 28.8]], habla: 10.8, s1: 12.4, s2: 21, v0: 21, v1: 27.8, pide: 28.3, resp, fin: 34, dur: 38.8, r45: O.map((o) => (o.dur > 200 ? 60 : 20)), campo: campo(21, .72), ficha: '' };
}
