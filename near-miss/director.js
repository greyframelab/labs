// VØID_LOOM · NEAR MISS — el DIRECTOR. Coloca cada cruce y decide su luz. Todo sale del cruce y de la hora: el mismo instante da la misma imagen en consola y salida.
//   Un cruce llega frenando desde lo oscuro y su línea se enciende en el instante exacto del dato. El largo de la línea es la distancia mínima, a escala.
//   Se queda flotando unos 70 s, así que en la sala siempre hay unos veinte a la vez.
//   Si pasan a menos de 500 m, todo se apaga y queda solo esa pareja. Después vuelve el resto de golpe.
import { NUBE } from './nube.js';
import { RADIO } from './campo.js';
export const LIMITE = .5, VIDA = 72, SOLO = 6.2, CORTE = .46;
const ESC = [.52, .5, .75, .8, .8, .62, .62, .72, .72, .7, .75, .8, .62, .68];
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], su = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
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
const mat = (a, b, g) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g); return [ca * cb, ca * sb * sg - sa * cg, ca * sb * cg + sa * sg, sa * cb, sa * sb * sg + ca * cg, sa * sb * cg - ca * sg, -sb, cb * sg, cb * cg]; };   // filas: mundo → objeto
const aMundo = (m, q) => [m[0] * q[0] + m[3] * q[1] + m[6] * q[2], m[1] * q[0] + m[4] * q[1] + m[7] * q[2], m[2] * q[0] + m[5] * q[1] + m[8] * q[2]];
const gira = (p, k, a) => { const c = Math.cos(a), s = Math.sin(a), x = cr(k, p), d = dt(k, p) * (1 - c); return p.map((v, i) => v * c + x[i] * s + k[i] * d); };
// separa los dos cuerpos a lo largo de dr hasta que sus puntos más cercanos queden exactamente a la distancia del dato
function separa(A, B, dr, gap) {
  const P = (o) => { const N = NUBE[o.ty], r = []; for (let i = 0; i < N.length; i += 3) r.push(aMundo(o.m, [N[i], N[i + 1], N[i + 2]]).map((x) => x * o.s / 100)); return r; }, pa = P(A), pb = P(B); let L = -1e9, t = null, cerca = 1e9, u = null; const g2 = gap * gap;
  for (const a of pa) for (const b of pb) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], e = x * dr[0] + y * dr[1] + z * dr[2], q = x * x + y * y + z * z - e * e; if (q < g2) { const l = -e + Math.sqrt(g2 - q); if (l > L) { L = l; t = [a, b]; } } else if (q < cerca) { cerca = q; u = [a, b, -e]; } }
  if (!t) { t = u; L = u[2] + gap * .2; } const ta = t[0], tb = su(t[1], dr, L), mid = ta.map((x, i) => (x + tb[i]) / 2); return { ca: mid.map((x) => -x), cb: su(dr.map((x) => x * L), mid, -1), t: [su(ta, mid, -1), su(tb, mid, -1)] };
}
const FOV = (asp) => (asp < 1 ? 66 : 52);
// g: colocación a mano (la usa la película); sin ella, la decide el propio cruce
export function crearPareja(e, k, asp = 16 / 9, mano = null) {
  const solo = e.km < LIMITE, r = rng((e.ia * 31 + e.ib * 17 + Math.round(e.t / 7)) | 0), th = Math.tan(FOV(asp) * Math.PI / 360);
  // sitio en pantalla: sucesión R2, que reparte sin amontonar; la profundidad, con otra razón áurea
  const f = (a) => (.5 + k * a) % 1; let X = (f(.7548776662) * 2 - 1) * asp * .84; const Y = (f(.5698402910) * 2 - 1) * (asp < 1 ? .66 : .82) + (asp < 1 ? .18 : 0), z = solo ? (asp < 1 ? 11 : 8.8) : 11 * Math.pow(62 / 11, Math.pow(f(.6180339887), .8)), of = solo ? [0, 0, -z] : [X * z * th, Y * z * th, -z];
  if (!solo && Y < -.3 && X < -.05 * asp) { X = -X; of[0] = X * z * th; }   // la esquina del texto queda libre
  let an = (r() - .5) * 1.5 + (r() < .5 ? Math.PI : 0); if (asp < 1 && r() < .6) an += Math.PI / 2; const dr = nz(solo ? [1, .1, .02] : [Math.cos(an), Math.sin(an), (r() - .5) * .7]), g = () => (r() - .5) * 5.2;
  const A = { ty: tipo(e.a, e.ia) }, B = { ty: tipo(e.b, e.ib) }; A.s = ESC[A.ty]; B.s = ESC[B.ty]; A.m = mat(g(), g(), g()); B.m = mat(g(), g(), g()); if (solo && A.ty === 2 && B.ty === 0) { A.m = mat(.35, 2.6, .5); B.m = mat(-1.12, .3, -.8); }
  if (mano) { A.ty = mano.a; B.ty = mano.b; A.s = mano.sa; B.s = mano.sb; A.m = mat(...mano.ra); B.m = mat(...mano.rb); mano.dr.forEach((x, i) => (dr[i] = x)); mano.of.forEach((x, i) => (of[i] = x)); }
  const S = separa(A, B, nz(dr), e.km); Object.assign(A, { c: S.ca, w: .05 + .09 * r(), k: nz([r() - .5, r() - .5, r() - .5]) }); Object.assign(B, { c: S.cb, w: -.05 - .09 * r(), k: nz([r() - .5, r() - .5, r() - .5]) });
  const d = nz(su(S.t[1], S.t[0], -1)), l = nz(cr(d, [.2, .1, 1])), u = nz(su(l.map((x) => x * (r() < .5 ? 1 : -1)), cr(d, l), (r() - .5) * .5)); return { e, k, solo, of, A, B, t: S.t, u };
}
const col = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
// una pareja en un instante. ta = segundos desde su cruce
export function pareja(p, ta, lum, golpe = 0) {
  const x = -5.5 * Math.exp(-(ta + .3) / .125) + .035 * Math.max(0, ta) * (p.solo ? .5 : 1), re = ss(-.2, .06, ta), t = [0, 1].map((i) => su(su(p.of, p.t[i]), p.u, x * (i ? 1 : -1)));
  const c = [p.A, p.B].map((o, i) => { const a = o.w * (ta + .2) * (p.solo ? .55 : 1), v = gira(o.c.map((q, j) => q - p.t[i][j]), o.k, a), f = [0, 3, 6].map((j) => gira(o.m.slice(j, j + 3), o.k, a)); return { ty: o.ty, s: o.s, c: su(t[i], v), m: col([...f[0], ...f[1], ...f[2]]) }; });
  const gap = Math.hypot(...su(t[1], t[0], -1)), fl = ta < 0 ? 0 : 1 + 3.2 * Math.exp(-ta / .14) + 2 * golpe; return { of: p.of, t, c, Ig: (1.6 + 1.6 / (.35 + p.e.km)) * fl * (p.solo ? 1.5 : 1), bl: Math.min(5.5, .55 + gap * .95), sI: 6.5 * re, amb: re, lum };
}
export function crearDirector({ asp = 16 / 9 } = {}) {
  let E = [], i0 = 0, A = asp; const M = new Map(); let solo = null;
  const D = {
    pon(x) { if (x !== E) { E = x; M.clear(); i0 = 0; } }, aspecto(a) { if (Math.abs(a - A) > .02) { A = a; M.clear(); } },
    // ahora: ms del reloj del dato
    en(ahora) {
      const desde = ahora - VIDA * 1000, hasta = ahora + 1200; let i = i0; while (i > 0 && E[i - 1].t > desde) i--; while (i < E.length && E[i].t < desde) i++; i0 = i; const L = [];
      for (; i < E.length && E[i].t < hasta; i++) { let p = M.get(i); if (!p) { p = crearPareja(E[i], i, A); M.set(i, p); } L.push(p); } if (M.size > 90) for (const k of M.keys()) if (k < i0 - 2 || k > i0 + 80) M.delete(k); return L;
    },
    // estado completo de la imagen
    estado(ahora, tR) {
      const L = D.en(ahora), s = [...L].reverse().find((p) => p.solo && ahora >= p.e.t - CORTE * 1000 && ahora < p.e.t + (SOLO + 1.4) * 1000 && !L.some((q) => q.solo && q !== p && q.e.t < p.e.t && p.e.t - q.e.t < 12000)) || null, ts = s ? (ahora - s.e.t) / 1000 : 99; solo = s;
      const fuera = s && ts < SOLO, vuelve = s && ts >= SOLO, q = s ? ss(-.2, SOLO, ts) * (1 - ss(SOLO, SOLO + 1.4, ts)) : 0, P = []; let ult = null;
      for (const p of L) { const ta = (ahora - p.e.t) / 1000; if (ta < -.22) continue; if (ta >= 0 && (!ult || p.e.t > ult.e.t) && !(fuera && p !== s)) ult = p; let lum = 1 - ss(VIDA - 5, VIDA, ta); if (fuera && p !== s) lum = Math.exp(-(ts + CORTE) / .035) * (ta > 0 ? 1 : 0); if (p.solo && p !== s) lum *= 1 - ss(SOLO + 2, SOLO + 8, ta); if (p === s && vuelve) lum = 1; if (lum > .004) P.push(pareja(p, ta, lum, vuelve ? Math.exp(-(ts - SOLO) / .12) : 0)); }
      const a = tR * .05, ro = [.75 * Math.sin(a), .42 * Math.sin(a * .73 + 1), -1.5 + 1.6 * Math.sin(a * .41)], ta0 = [ro[0] * .3, ro[1] * .3, -40], r2 = [.25 * Math.sin(tR * .4), -.1, A < 1 ? -2.6 : -3.2], qa = s ? (vuelve ? 1 - ss(SOLO, SOLO + 1.4, ts) : 1) : 0;
      return { ro: ro.map((x, i) => x + (r2[i] - x) * q), ta: ta0.map((x, i) => x + ([0, 0, s ? s.of[2] : -40][i] - x) * qa), roll: .05 * Math.sin(tR * .037), fov: FOV(A), sun: nz([-.55, .62, .22]), P, ti: tR, ult, solo: s, ts, n: L.length };
    },
    get solo() { return solo; },
  };
  return D;
}
