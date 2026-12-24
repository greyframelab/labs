// VØID_LOOM · FALLING APART · partitura. Cada compas (3 s) sale entero de un numero publico: golpes, planos, luz, apagones y saltos.
// La leen la imagen, el sonido y la tira de LED: por eso van siempre a la vez, y por eso no hay dos iguales.
window.crearPartitura = ({ Az, sha, bhex, NC }) => {
const ST = .1875, HS = [.35, .6, .9, 1.6, 2.4, 3.6, 5.5];
// papeles de un compas: 0 entero · 1 grieta · 2 fractura · 3 espera · 4 ruptura · 5 derrumbe · 6 torre · 7 regreso
const FRASES = [[0, 1, 2, 3, 4, 5, 6, 7], [1, 2, 4, 5, 7], [3, 2, 4, 5, 6, 7], [0, 2, 5, 3, 4, 7], [6, 3, 4, 5, 5, 7], [1, 4, 2, 5, 6, 7], [0, 1, 4, 6, 5, 7], [2, 3, 5, 4, 5, 6, 7], [3, 6, 4, 5, 7], [0, 3, 1, 5, 2, 6, 4, 7]];
const N = [8, 12, 20, 14, 28, 36, 20, 14], SPAN = [2.7, 2.6, 2.75, 2.82, 2.65, 2.85, 2.7, 2.5], CUR = [1, .8, 1.25, .55, 1.6, 1, .75, 1], NCUT = [2, 3, 4, 2, 3, 8, 3, 3];
const AMP = [0, .27, .42, .62, 1.15, 1.5, .8, 0], RK = [0, 0, .4, .7, 1, 1.6, 1, 0], EXP = [0, 0, .03, .06, .14, .30, .08, 0], WK = [.45, .55, 1, 1.1, 1.45, 1.2, 1.25, .8];
const PLANOS = ['KGCEN', 'DQNGIJ', 'CDIEKN', 'OFKED', 'BDGA', 'EKICFDGNJQ', 'LMR', 'ECDKO'], DENTRO = 'JGIQN';
const barajar = (a, L) => { const x = [...L]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(a.u() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
function golpes(a, r) { const n = Math.max(5, Math.round(N[r] * a.r(.72, 1.2))), sp = SPAN[r], modo = r === 5 ? a.c(['rafaga', 'rafaga', 'motivo', 'curva']) : a.c(['curva', 'curva', 'euclides', 'motivo', 'rafaga']); let t = [];
  if (modo === 'curva') { const c = CUR[r] * a.r(.72, 1.4); for (let i = 0; i < n; i++) t.push(sp * Math.max(0, Math.min(1, (i + (i ? a.r(-.35, .35) : 0)) / n)) ** c); if (r === 2 || r === 4) t = t.map(x => a.u() < .6 ? Math.round(x / (ST / 2)) * ST / 2 : x); }
  else if (modo === 'euclides') { const g = a.c([16, 20, 24, 12, 14]), k = Math.min(g - 1, Math.round(n * .7)), ro = Math.floor(a.u() * g); for (let i = 0; i < g; i++) if ((i * k + ro) % g < k) t.push(i * 2.8125 / g); }
  else if (modo === 'motivo') { const L = a.c([.5625, .75, .9375, 1.125]), m = [0]; for (let i = 0; i < a.c([3, 4, 5]); i++) m.push(Math.floor(a.u() * L / (ST / 4)) * ST / 4); for (let o = 0; o < sp; o += L) for (const x of m) if (a.u() < .86) t.push(o + x + (a.u() < .15 ? ST / 2 : 0)); }
  else { const q = a.c([3, 4, 5]); for (let k = 0; k < q; k++) { const o = k * 3 / q + (k ? a.c([0, 0, ST, -ST]) : 0), e = a.r(1.2, 2), w = 3 / q * a.r(.5, .92); for (let i = 0; i <= n / q; i++) t.push(o + w * a.u() ** e); } }
  t.push(0); return { modo, H: t.filter(x => x >= 0 && x < sp + .1).sort((x, y) => x - y).map(x => [x, a.c(HS), a.r(-1, 1)]) }; }
function mascara(a, n, wm) { const ext = 90, O = []; for (let k = 0; k < n; k++) { const x0 = (k + .5) / n * ext * .8 - ext * .4 + a.r(-6, 6); let x = x0, w = 3, y = -ext / 2; while (y < ext / 2) { const h = a.c([.6, .9, 1.6, 2.4, 3.6, 5.5]), w0 = w; w = a.c([.25, .5, 1.2, 2, 3, 4.2, 5.5]); const lim = (w + w0) * .35; x += Math.max(-lim, Math.min(lim, (x0 - x) * .25 + a.r(-4, 4))); O.push([y, y + h, x, w * wm, a.r(-1, 1), a.u()]); y += h; } } return O; }
const L = []; let fr = null, nf = -1, ult = -1, k0 = 0, pico = null;
function compas(n, num, abs) { const s = num.rand, id = 'des' + abs, a = new Az(id, s), p = new Az('par' + abs, s), l = new Az('luz' + abs, s);
  if (!fr || nf >= fr.length - 1) { let i; do i = Math.floor(p.u() * FRASES.length); while (i === ult || (!fr && FRASES[i][0])); ult = i; fr = FRASES[i]; nf = 0; k0 = p.c([0, 0, 0, 1, -2, 3, -4].filter(x => x === 0 || x !== k0)); pico = null; } else nf++;
  const r = fr[nf], amp = AMP[r] * a.r(.8, 1.25), eje = a.c([[1, 1, 1], [1.7, .5, .7], [.5, 1.9, .5], [.5, .6, 1.6]]), T = [], A = [], ex = [], ow = [];
  for (let i = 0; i < NC; i++) { T.push([a.c([-1, 0, 0, 1]) * a.c([1, 2, 4]) * amp * eje[0], a.c([-1, 0, 0, 1]) * a.c([1, 2, 3.5]) * amp * eje[1], a.c([-1, -1, 0, 1, 1]) * a.c([1.5, 3, 6, 9]) * amp * eje[2]]); A.push([a.r(-1, 1), a.r(-1, 1), a.r(-1, 1), a.c([0, 0, 0, 0, .12, -.2, .35, .9]) * RK[r]]); ex.push(a.c([0, .4, 1, 1.8]) * EXP[r]); ow.push(a.u()); }
  // golpes; el regreso es el compas mas fuerte de la frase, del reves
  let { modo, H } = golpes(p, r); if (r === 7 && pico) { modo = 'reves'; H = pico.map(([t, h, x]) => [2.8 - t, h, x]).filter(h => h[0] >= 0).reverse(); }
  // cortes de plano, en la rejilla; ningun corte sin su golpe
  const gap = r === 5 ? .3 : .55, CT = [0]; let m = 0; const nc = NCUT[r] + p.c([-1, 0, 0, 1]); while (CT.length < Math.max(2, nc) && m++ < 60) { const x = ST * p.c([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]); if (CT.every(q => Math.abs(q - x) >= gap)) CT.push(x); } CT.sort((x, y) => x - y);
  const pl = [...barajar(p, PLANOS[r]), ...barajar(p, PLANOS[r])]; const CUT = CT.map((t, i) => { const d = DENTRO.includes(pl[i]) || r === 6 ? .35 : 1; return [t, pl[i], { g: l.r(-.42, .42) * d, h: l.r(-.12, .16) * d, z: l.r(.86, 1.1), r: l.r(-.3, .3) * d, s: [l.r(-.28, .28), l.r(-.12, .18), l.r(-.25, .25)], v: l.c([1, 1, -1]) }]; });
  for (const t of CT) { const j = H.findIndex(h => Math.abs(h[0] - t) < .09); if (j >= 0) { const x = H[j][2]; H = H.filter(h => Math.abs(h[0] - t) >= .09); H.push([t, 5.5, x]); } else H.push([t, 5.5, 0]); }
  // apagones y saltos de tiempo
  const fin = nf === fr.length - 1, D = [], W = []; if (fin) D.push([3 - p.c([.375, .375, .5625, .75]), 3]); else if (p.u() < .78) D.push([3 - p.c([.07, .08, .1, .18]), 3]); if (r === 5) for (const t of CT.slice(1)) if (p.u() < .22) D.push([t - .075, t]);
  const libre = (x, d) => x + d <= (fin ? D[0][0] : 2.8) && W.every(w => x >= w[1] + w[2] + .1 || x + d <= w[1] - .1), pw = [.1, .3, .75, .5, 1.4, 2.6, .8, .2][r]; for (let i = 0; i < 4; i++) if (p.u() < pw / 2.4) { const x = p.c(CT.slice(1).concat([1.125, 1.875, 2.25])), k = p.c(['repeat', 'repeat', 'repeat', 'rev']), d = p.c([.225, .375, .375, .5625]); if (x >= .4 && libre(x, d)) W.push([k, x, k === 'rev' ? Math.min(d, x - .02, .375) : d, p.c([.125, .125, .09375, .0833333, .0625, .1875])]); }
  if ([3, 6, 1].includes(r) && p.u() < .5 && libre(2.3, .5)) W.push(['tape', 2.3, .5, 0]); W.sort((x, y) => x[1] - y[1]);
  { const o = CUT.filter(c => !D.some(d => c[0] >= d[0] - .15 && c[0] < d[1])); CUT.length = 0; CUT.push(...o); }
  H = H.filter(h => !D.some(d => h[0] >= d[0] - .004 && h[0] < d[1])).sort((x, y) => x[0] - y[0]); { const O = []; for (const h of H) { const u = O[O.length - 1]; if (!u || h[0] - u[0] > .028) O.push(h); else if (h[1] > u[1]) u[1] = h[1]; } H = O; } if (r === 4 || r === 5) pico = H.map(h => [...h]);
  const hi = ow.map(o => Math.min(H.length - 1, Math.floor(o * H.length))), M = r === 0 ? mascara(l, 6, .5) : r === 1 ? mascara(l, l.c([2, 3, 4]), 1.6) : r === 7 ? mascara(l, 3, 1.5) : mascara(l, l.c([3, 4, 5]), l.r(.85, 1.35));
  const otros = barajar(p, [...PLANOS[r], ...'ECDK']);   // de recambio, por si un plano sale a oscuras
  return { otros, n, abs, id, num, r, nf, nueva: nf === 0, fin, k0, modo, amp, T, A, ex, hi, th: hi.map(i => 3 * n + H[i][0]), H, CUT, D, W, M, wk: WK[r] * l.r(.8, 1.25), dis: l.r(.75, 1.5), pn: barajar(l, [0, 1, 2, 3, 4, 5, 6]), pt: [ST * l.c([7, 8, 9]), ST * l.c([11, 12])], hash: bhex(sha(Uint8Array.from([...s, ...new TextEncoder().encode(id), 0, 0, 0, 0]))), ev: null }; }
return { hasta(n, num, base) { while (!L.length || L[L.length - 1].n < n) { const k = L.length ? L[L.length - 1].n + 1 : 0; L.push(compas(k, num(k), base + k)); if (L.length > 400) L.shift(); } return this.de(n); }, de(n) { return L.find(c => c.n === n) || L[0]; }, get L() { return L; } }; };
