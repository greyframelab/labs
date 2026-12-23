// VØID_LOOM · NEAR MISS — el DIRECTOR. La sala enseña el accidente que no ocurre.
//   Dos objetos reales llegan a su cruce. En el instante exacto de su distancia mínima se abre la colisión que no fue y queda suspendida. Después se deshace:
//   los dos vuelven a estar enteros y siguen. Cuanto más cerca pasan, más se abre y más dura. Cuanto más rápido, más se dispersa.
//   Todo sale del cruce y de la hora: la misma hora da la misma imagen en consola y salida.
import { NUBE } from './nube.js';
export const LIMITE = 1, PAUSA = 1.5, ANTES = 4.4, VIENE = 17, DESHACE = 1.3, DESPUES = 3.4;
const cl = (x) => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mx = (a, b, k) => a + (b - a) * k;
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// qué es cada cosa: lo dice su nombre en el catálogo. Lo que no se sabe se queda como un bulto sin identificar
export function tipo(n, id) {
  const N = n.toUpperCase(), h = id % 3; let m;
  if (/\bDEB\b|DEBRIS|COOLANT|WESTFORD/.test(N)) return h ? 4 : 11; if (/R\/B|\bAKM\b|\bPKM\b|BREEZE|FREGAT|CENTAUR|CZ-|\bPLAT\b|ADAPTER/.test(N)) return 3;
  if ((m = N.match(/STARLINK-(\d+)/))) return +m[1] >= 30000 ? 0 : 1; if (/ONEWEB/.test(N)) return 9; if (/FLOCK|LEMUR|DOVE|TIANMU|SPIRE/.test(N)) return 8;
  if (/^OBJECT|UNKNOWN|TBA|\bOBJECT [A-Z]+$/.test(N)) return 7; if (/COSMOS|METEOR|OKEAN|TSELINA/.test(N)) return 5; if (/JILIN|GAOFEN|WORLDVIEW|PLEIADES|SKYSAT|SENTINEL|SPOT|SUPERVIEW|KOMPSAT|ZIYUAN/.test(N)) return 10;
  if (/AEROCUBE|CUBE/.test(N)) return h ? 12 : 2; if (/LISA-T|SAIL|ROSA/.test(N)) return 13; if (/HULIANWANG|QIANFAN|GLOBALSTAR|IRIDIUM|SHIYAN|YAOGAN|USA |NOAA|DMSP|ORBCOMM/.test(N)) return 6;
  return [12, 6, 2, 8, 6, 12, 10][id % 7];
}
// cuánto dura abierto, en segundos, según la distancia
export const abierto = (km) => (km < .5 ? 10.5 : mx(4.6, 8.2, cl((5 - km) / 4.4)));
const fin = (e) => e.t + (abierto(e.km) + DESHACE + DESPUES) * 1000;
// de todos los cruces, los que se abren: uno detrás de otro. Gana el más cercano; a igual distancia, el menos visto (los Starlink son mayoría).
// Se cuenta desde el principio de cada hora, para que una lectura nueva no cambie lo que ya está pasando.
export function programa(E, H = 3600e3, pausa = PAUSA) {
  const P = []; let i = 0;
  while (i < E.length) { const h = Math.floor(E[i].t / H) * H, F = []; while (i < E.length && E[i].t < h + H) F.push(E[i++]);
    let t = h, a = 0, ult = []; for (;;) { const d0 = t + ANTES * 1000, d = d0 + (t > h ? pausa * 1000 : 0); while (a < F.length && F[a].t < d0) a++; if (a >= F.length) break; let b = null, bs = 1e9, x5 = null;
      for (let j = a; j < F.length && F[j].t < d + 26e3; j++) { const x = F[j]; if (fin(x) > h + H) break; if (x.km < .5 && (!x5 || x.km < x5.km)) x5 = x; }
      if (x5 && x5.t < d + 12.5e3) { P.push(x5); ult = [tipo(x5.a, x5.ia), tipo(x5.b, x5.ib), ...ult].slice(0, 4); t = fin(x5); continue; }
      while (a < F.length && F[a].t < d) a++; if (a >= F.length) break;
      for (let j = a; j < F.length && F[j].t < Math.max(d + 12.5e3, F[a].t + 1); j++) { const x = F[j]; if (fin(x) > h + H || (x5 && x !== x5 && fin(x) + ANTES * 1000 > x5.t)) continue; const A = tipo(x.a, x.ia), B = tipo(x.b, x.ib), st = (A < 2) + (B < 2), s = (x.km + .35) * [.8, 1.25, 2.6][st] * (x.v < 1 ? 1.6 : 1) * (1 + .45 * (ult.includes(A) + ult.includes(B))) * (x === x5 ? .01 : 1); if (s < bs) { bs = s; b = x; } }
      if (!b) b = x5; if (!b) { if (fin(F[a]) > h + H) break; b = F[a]; } P.push(b); ult = [tipo(b.a, b.ia), tipo(b.b, b.ib), ...ult].slice(0, 4); t = fin(b); } }
  return P;
}
const TAM = NUBE.map((N) => { let m = 0; for (let i = 0; i < N.length; i += 3) m = Math.max(m, Math.hypot(N[i], N[i + 1], N[i + 2]) / 100); return m; });
const PTS = NUBE.map((N) => { const r = []; for (let i = 0; i < N.length; i += 3) r.push([N[i] / 100, N[i + 1] / 100, N[i + 2] / 100]); return r; });
const rot = (a, b, c) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(c), sg = Math.sin(c); return [ca * cb, sa * cb, -sb, ca * sb * sg - sa * cg, sa * sb * sg + ca * cg, cb * sg, ca * sb * cg + sa * sg, sa * sb * cg - ca * sg, cb * cg]; };   // por columnas: cuerpo → mundo
const ap = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]], gira = (p, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = cr(k, p), d = dt(k, p) * (1 - c); return p.map((v, i) => v * c + x[i] * s + k[i] * d); };
// un cuerpo: de varias posturas al azar, la que se toca por su centro y se deja ver
function postura(ty, s, e, r, asp) {
  let best = null, bs = 1e9; for (let q = 0; q < 60; q++) { const m = rot(r() * 6.283, Math.asin(r() * 2 - 1), r() * 6.283), W = PTS[ty].map((p) => ap(m, p)); let k = 0, d = -1e9; W.forEach((w, i) => { const x = dt(w, e); if (x > d) { d = x; k = i; } });
    let sx = 0, sy = 0, sz = 0, mxx = 0, myy = 0; for (const w of W) { mxx += w[0]; myy += w[1]; } mxx /= W.length; myy /= W.length; let sxy = 0; for (const w of W) { sx += (w[0] - mxx) ** 2; sy += (w[1] - myy) ** 2; sxy += (w[0] - mxx) * (w[1] - myy); } const area = Math.sqrt(Math.max(0, sx * sy - sxy * sxy)) / W.length, c = W[k], lado = Math.hypot(c[0] - mxx, c[1] - myy, c[2]);
    const an = Math.sqrt(sx / W.length), al = Math.sqrt(sy / W.length), v = lado / TAM[ty] - 2.1 * Math.sqrt(area) / TAM[ty] + .9 * ((asp < 1 ? an - al : al - an) + .12 * TAM[ty] > 0 ? ((asp < 1 ? an - al : al - an) / TAM[ty] + .12) : 0); if (v < bs) { bs = v; best = { m, pt: PTS[ty][k] }; } } return { ty, s, ...best };
}
export function crearPareja(e, asp = 16 / 9) {
  const r = rng((e.ia * 31 + e.ib * 17 + Math.round(e.t / 7)) | 0), sg = r() < .5 ? -1 : 1, V = asp < 1, ej = nz(V ? [(r() - .5) * .7, sg, .25 - r() * .7] : [sg, (r() - .5) * .8, .25 - r() * .7]), esc = (ty) => 1.55 * Math.pow(TAM[ty], -.18);
  const A = postura(tipo(e.a, e.ia), 1, ej, r, asp), B = postura(tipo(e.b, e.ib), 1, ej.map((x) => -x), r, asp); A.s = esc(A.ty); B.s = esc(B.ty);
  // sentido del paso: perpendicular a la línea que los une, así que nunca se tocan
  const l = nz(cr(ej, [0, 0, 1])), k = nz(cr(ej, l)), g = (r() - .5) * 1.3, w = nz(l.map((x, i) => (x * Math.cos(g) + k[i] * Math.sin(g)) * (r() < 2 ? 1 : 1))), v = cl(e.v / 15), gap = .10 + .15 * Math.min(5, e.km);
  A.eje = ej.map((x) => -x * gap / 2); B.eje = ej.map((x) => x * gap / 2); A.w = w.map((x) => x * (.5 + 1.0 * v)); B.w = w.map((x) => -x * (.3 + .6 * v)); for (const o of [A, B]) { o.k = nz([r() - .5, r() - .5, r() - .5]); o.om = (.03 + .07 * r()) * (r() < .5 ? -1 : 1); o.sem = (r() * 1e9) | 0; }
  // si chocaran, cada nube seguiría su camino: la velocidad del dato decide cuánto
  const fv = .30 + .95 * v; A.v = [0, 1, 2].map((i) => ej[i] * 1.55 * fv + w[i] * 1.1 * fv); B.v = [0, 1, 2].map((i) => -ej[i] * 1.55 * fv - w[i] * .95 * fv);
  // encuadre: que la pareja llene la pared
  const X = [], Y = []; for (const o of [A, B]) for (const p of PTS[o.ty]) { const q = ap(o.m, [p[0] - o.pt[0], p[1] - o.pt[1], p[2] - o.pt[2]]).map((x, i) => x * o.s + o.eje[i]); X.push(q[0]); Y.push(q[1]); } const pc = (a, f) => a.slice().sort((x, y) => x - y)[Math.floor(f * (a.length - 1))], x0 = pc(X, .08), x1 = pc(X, .92), y0 = pc(Y, .08), y1 = pc(Y, .92), th = Math.tan((V ? 50 : 42) * Math.PI / 360);
  const cx = (x0 + x1) / 2 * .55, cy = (y0 + y1) / 2 * .55, R = Math.max(6.2, Math.min(13, 1.04 * Math.max((Math.max(x1 - cx, cx - x0)) / (th * asp), Math.max(y1 - cy, cy - y0) / th) + 1.2)); const c = cl((5 - e.km) / 4.8);
  const cA = [0, 1, 2].map((i) => { let m = 0; for (const q of PTS[A.ty]) m += ap(A.m, q.map((x, j) => x - A.pt[j]))[i]; return m / PTS[A.ty].length * A.s + A.eje[i]; }); return { id: e.t + '·' + e.ia, e, A, B, cA, R, ta: [cx, cy, 0], fov: V ? 50 : 42, giro: (r() < .5 ? -1 : 1) * (.26 + .12 * r()), alza: (r() - .5) * .9, abre: mx(.40, .95, Math.pow(c, .8)), fuerza: 1.5 * fv, dura: e.dura || abierto(e.km) };
}
export function crearDirector({ asp = 16 / 9 } = {}) {
  let P = [], A = asp, sig = 0; const M = new Map(), de = (e) => { const k = e.t + '·' + e.ia; let p = M.get(k); if (!p) { p = crearPareja(e, A); M.set(k, p); if (M.size > 12) M.delete(M.keys().next().value); } return p; };
  return {
    pon(x) { if (x !== P) { P = x; sig = 0; } }, aspecto(a) { if (Math.abs(a - A) > .02) { A = a; M.clear(); } },
    // ahora: ms del reloj del dato
    estado(ahora, tR = 0) {
      while (sig > 0 && P[sig - 1] && fin(P[sig - 1]) > ahora) sig--; while (sig < P.length && fin(P[sig]) <= ahora) sig++; const e = P[sig], x = P[sig + 1]; const luego = x && x.t - ahora < 60e3 ? de(x) : null; if (!e) return { p: null, luego: null, ti: tR, fase: 'NADA' };
      const p = de(e), d = (ahora - e.t) / 1000, a0 = sig ? fin(P[sig - 1]) : -1e15, ini = -Math.min(VIENE, Math.max(ANTES, (e.t - a0) / 1000)); if (d < ini) return { p: null, luego: p, ti: tR, fase: 'ESPERA', falta: -d };
      const T1 = p.dura + DESHACE, re = cl((d - p.dura) / DESHACE), m = p.abre; let E = d <= 0 ? 0 : m * (.62 * (1 - Math.exp(-d / .16)) + .38 * (1 - Math.exp(-d / 1.1))) + .034 * m * d; E *= 1 - Math.pow(re, 3.2); if (d >= T1) E = 0;
      // llegan desde que se va la pareja anterior: primero la cámara va pegada a uno de los dos, recorriéndolo; luego se abre y aparece el otro
      const tau = d < 0 ? -2.1 * (1 - Math.exp(d / 2.1)) : d > T1 ? d - T1 : 0, dg = d < 0 ? d : d > T1 ? d - T1 : 0, gr = dg * Math.abs(dg) / (Math.abs(dg) + 2.5), ab = ss(0, .06, E), v = 1 - ss(ini * .62, -.9, d), cerca = Math.exp(-Math.abs(tau) * 1.1), en = ss(ini, ini + 1.8, d) * (1 - ss(T1 + 1.9, T1 + DESPUES, d));
      const f = ss(-1, p.dura, d), an = p.giro * (2 * f - 1) + p.giro * .16 * ss(p.dura, T1 + 3, d) - p.giro * 2.3 * v, z = p.R * (1.04 - .24 * ss(.2, p.dura, d) + .34 * ss(p.dura, T1 + 2.6, d)) * (1 - v) + v * Math.max(3.9, p.R * .55), q = p.cA.map((x, i) => x + p.A.w[i] * tau), ta = p.ta.map((x, i) => x + (q[i] - x) * v), al = p.alza * Math.cos(an * 2) + .4;
      return { p, luego, d, E, tau, gira: gr, ti: tR, abierta: d > 0 && d < T1, hecha: d >= T1, fase: d < 0 ? 'LLEGAN' : d < p.dura ? 'ABIERTO' : d < T1 ? 'SE DESHACE' : 'SIGUEN', ro: [ta[0] * mx(.6, 1, v) + Math.sin(an) * z, ta[1] * mx(.6, 1, v) + al * mx(1, .8, v), ta[2] + Math.cos(an) * z], ta, fov: p.fov, roll: .05 * Math.sin(p.e.ia + d * .12) + .16 * v * Math.sign(p.giro),
        Il: mx(5 * cerca, 19, ab) * (1 + 3.2 * (d > 0 ? Math.exp(-d / .14) : 0) + (d > T1 ? 2.6 * Math.exp(-(d - T1) / .14) : 0)) * en, Rl: mx(mx(.62, .74, v), .24, ab) * en, Iv: mx(.10 * cerca, .115, ab) * en, foco: [-3.4 + 5.2 * Math.sin(d * .23 + p.e.ib), 3.6 + 1.2 * Math.sin(d * .17), 2.2 + 1.6 * Math.cos(d * .23 + p.e.ib)] };
    },
  };
}
// los cruces que no se abren: una luz lejana en su segundo exacto [x, y en pantalla, distancia, brillo], más viva cuanto más cerca pasan. E: todos los cruces, por hora
let iL = 0, EL = null;
export function lejanas(E, t, abre, k = 1) {
  if (!E || !E.length) return []; if (E !== EL) { EL = E; iL = 0; } while (iL > 0 && E[iL - 1].t > t - 5200) iL--; while (iL < E.length && E[iL].t < t - 5200) iL++; const o = [];
  for (let i = iL; i < E.length && E[i].t <= t; i++) { const e = E[i]; if (abre && e.t === abre.t && e.ia === abre.ia) continue; const s = (t - e.t) / 1000, r = rng((e.ia * 13 + e.ib * 7) | 0), I = k * (1 - Math.exp(-s / .03)) * (.75 * Math.exp(-s / .5) + .45 * Math.exp(-s / 1.7)) * (.35 + 1.0 * Math.pow(cl((5 - e.km) / 5), 1.3)); if (I > .006) o.push([(r() * 2 - 1) * .94, -.45 + 1.38 * r(), 24 + 14 * r(), I]); } return o;
}
