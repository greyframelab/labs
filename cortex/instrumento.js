// VØID_LOOM · CORTEX — instrumento.js
// Un solo juego de gestos para todas las manos: dedo, voz, DDJ-200, teclado y la propia obra cuando toca sola.
//   toca(i,h,vel) · desliza · carga/suelta · cable(c) · abre(x)
// Cuando nadie la toca, se duerme y sueña con lo último que le hicieron (solo gestos, solo en memoria).
import { VOZ } from './sonido.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ex = Math.exp, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function crearInstrumento(S, N2, { modo = 'pub', vertical = false, semilla = 0 } = {}) {
  const { ST, BAR, LOOP } = S, UMB = [.52, .40, .24, .32, .03];      // energía con la que entra cada cable: cuerdas, percusión, bombo, bajo, dron
  let sd = (semilla || Math.random() * 1e9 | 0) + 1; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ri = (n) => Math.floor(R() * n);
  const PLA = vertical ? ['vD', 'vA', 'vT', 'vM'] : ['hD', 'hA', 'hT', 'hM', 'hI', 'hB', 'hC'], TOCAN = vertical ? ['vD', 'vA', 'vT'] : ['hD', 'hA', 'hT'];
  const I = { modo, K: 4, sue: 4, e: 0, dormida: true, ultima: -99, abrir: 0, abrirQ: 0, cab: [1, 1, 1, 1, 1], manos: new Map(), carga: null, rot: null, plano: vertical ? 'vA' : 'hA', planoQ: null, mem: [], quiere: null };
  const g = new Float32Array(17), x = new Float32Array(17), xv = new Float32Array(17), nota = [0, 0, 0, 0, 0], vib = new Float32Array(5), act = new Float32Array(5); let ondas = [], golpe = 0, gl = 0, tF = 0, paso = 0, dest = 0, cam = { k: 0, z: 0 }, tCorte = -99, fun = 0;
  const cola = [];                                                   // sucesos con hora: se ven justo cuando suenan
  const prog = (t, f) => { cola.push([t, f]); };
  const q = (t, d = 1) => S.t0 + Math.ceil((t + .012 - S.t0) / (ST * d) - 1e-6) * ST * d;
  const onda = (P, t, { amp = 1, v = 260, w = 16, c = 4, ach = 1 } = {}) => { ondas.push({ P: P || [-120 + 15 * I.K, -14, 10], t, amp, v, w, c, ach }); if (ondas.length > 6) ondas.shift(); };
  const vivo = (t, n = .06) => { I.ultima = t; if (I.dormida) { I.dormida = false; I.e = Math.max(I.e, .05); S.sueño && S.sueño.gain.setTargetAtTime(.25, t, 1.2); respuesta = null; } I.e = Math.min(1, I.e + n); };
  let respuesta = null, frase = [];
  function toca(i, h, vel, t, P, { eco = false, grave = 0, corta = 0, luz = 1, n = .06, mueve = true } = {}) {
    if (!eco) { vivo(t, n); frase.push([t, i, h, vel]); if (frase.length > 12) frase.shift(); I.mem.push([t, i, h, vel]); if (I.mem.length > 64) I.mem.shift(); respuesta = null; }
    S.nota(i, h, vel, t, { grave, corta, baja: eco ? 1500 : 0 });
    prog(t, () => { g[i] = Math.max(g[i], vel * luz); xv[i] += (R() < .5 ? -1 : 1) * 190 * vel * luz; for (const j of [-1, 1]) if (x[i + j] !== undefined) xv[i + j] += xv[i] * .25; nota[h] = Math.max(nota[h], vel); vib[h] = Math.max(vib[h], vel * .8); onda(P || [-120 + 15 * i, 50 - 32 * h, 45 - 18 * h], t, { amp: .9 * vel * luz, c: h, w: 11 + 8 * vel, v: 230 }); });
    if (mueve) I.quiere = i;
  }
  function cable(c, t) { vivo(t, .03); I.cab[c] ^= 1; const on = !!I.cab[c]; if (on && I.e < UMB[c]) I.e = Math.min(1, UMB[c] + .04); S.fx(on ? 'on' : 'off', t, on ? .7 : .6); prog(t, () => { vib[c] = 1.6; nota[c] = on ? 1.6 : 0; onda(null, t, { amp: on ? 1.2 : .3, c, v: 420, w: 26 }); gl = Math.max(gl, on ? .3 : .55); }); if (!on) S.nivel(c, false, t, .01); else S.nivel(c, true, q(t)); }
  function empiezaCarga(t, i, h, P) { if (I.carga || I.rot) return; I.carga = { t, i, h, P, prox: q(t, 2) }; S.carga(t); vivo(t, .02); }
  function sueltaCarga(t) { const c = I.carga; if (!c) return; I.carga = null; const n = cl((t - c.t) / 3.2), T = q(t); S.suelta(T, n); if (n < .22) return; vivo(t, .15 + .4 * n);
    prog(T, () => { golpe = Math.max(golpe, .5 + .8 * n); gl = Math.max(gl, .35 * n); for (let j = 0; j < 17; j++) { xv[j] += (j - c.i || .5) * 34 * n; g[j] = Math.max(g[j], 1.3 * n * ex(-Math.abs(j - c.i) / 5)); } onda(c.P, T, { amp: 2.0 * n + .4, v: 330, w: 30, c: c.h }); onda(c.P, T + .11, { amp: 1.1 * n, v: 250, w: 12, c: 4 }); for (let j = 0; j < 5; j++) { nota[j] = 1.4 * n; vib[j] = n; } corte(T, true); });
    if (n > .93) I.rot = { desde: Math.ceil((T - S.t0) / BAR - .02), n: 4 }; I.quiere = c.i; }
  function corte(t, manosTambien) { if (!I.planoQ || (I.manos.size && !manosTambien)) return; I.plano = I.planoQ; I.planoQ = null; tCorte = t; cam.k = 1; eligePlano(); }
  let L = null; const eligePlano = (forz) => { const tocando = !I.dormida && I.modo !== 'auto' && !I.rot, l = (tocando ? TOCAN : PLA).filter((p) => p !== I.plano); const p = forz || l[ri(l.length)]; if (L) L.cargar(p).then(() => { I.planoQ = p; }).catch(() => {}); };
  // ---- LA OBRA TOCA SOLA (modo SOLA): escribe con los mismos gestos que una mano
  let plan = null; function sola(b, T) {                             // b: paso de semicorchea
    const c = Math.floor(b / 16), s = b % 16, f = c % 32; if (s === 0) { if (f === 0) { plan = { i: 0, d: 1, h: ri(5), k: [0, 0, 1, 1, 0][ri(5)] }; I.cab = [1, 1, 1, 1, 1]; } I.e = Math.max(I.e, f < 2 ? .1 : f < 4 ? .34 : f < 6 ? .48 : .8); if (f === 16) I.e = .8; }
    if (!plan) return; const paso17 = Math.min(16, Math.floor((c % 32) / 32 * 17));
    if (s === 0 && c % 2 === 0) { I.quiere = (paso17 + (plan.k ? 0 : ri(3) - 1) + 17) % 17; I.abrirQ = f >= 16 && f < 20 ? 1 : f % 8 === 6 ? .55 : .08; }
    if (f >= 2 && f % 4 === 1 && s < 9) { if (s === 0) plan.a = ri(9); toca(cl(plan.a + (plan.d > 0 ? s : 8 - s), 0, 16), (plan.h + (s >> 2)) % 5, .30 + .05 * s, T, null, { n: 0, mueve: false }); if (s === 8) { plan.d *= -1; plan.h = ri(5); } }
    if (f % 4 === 3 && f !== 15 && [0, 3, 6, 10, 11, 14].includes(s)) toca((I.K + [0, 2, 4, 5, 7, 9][s % 6]) % 17, (plan.h + s) % 5, .42, T, null, { n: 0, mueve: false });
    if (f === 16 && s === 0) { for (const j of [1, 2, 3]) if (I.cab[j]) { I.cab[j] = 0; S.nivel(j, false, T, .05); } S.fx('off', T, .5); }
    if (f === 18 && s === 0) empiezaCarga(T, I.K, 2, null); if (f === 19 && s === 14) { sueltaCarga(T); I.cab = [1, 1, 1, 1, 1]; I.abrirQ = 0; }
    if (f === 28 && s === 0) I.rot = { desde: c + 1, n: 3 }; if (s === 0 && c % 4 === 0 && c) dest = T;
  }
  // ---- SUEÑO: lo último que le hicieron, a media velocidad y una octava abajo
  let sue = null; function sueña(t) {
    if (!sue) { const m = I.mem.slice(-24); if (m.length > 3) { const a = m[0][0]; let u = 0, pr = a; sue = m.map(([tt, i, h, v]) => { u += cl(tt - pr, 0, 1.6) * 2.2; pr = tt; return [t + 4 + u, i, h, v]; }); } else sue = [...Array(7)].map((_, j) => [t + 5 + j * .42, 3 + j * 1.5 | 0, 1 + (j >> 1), .5]); sue.fin = sue[sue.length - 1][0] + 9; }
    while (sue.length && sue[0][0] < t + .1) { const [T, i, h, v] = sue.shift(); toca(i, h, .16 + .16 * v, Math.max(t, T), null, { eco: true, grave: -12, luz: 1.5, mueve: false }); prog(Math.max(t, T), () => { I.K = i; }); }
    if (!sue.length && t > sue.fin) sue = null;
  }
  function beat(b, T) {                                              // cada negra
    if (S.lista(I.quiere ?? I.K)) { const k = I.quiere ?? I.K; if (!I.dormida && (S.v[0].k !== k)) { S.frase(k, T); S.tono = k; prog(T, () => { if (I.K !== k) { I.K = k; g[k] = Math.max(g[k], .8); onda([-120 + 15 * k, 10, 10], T, { amp: .55, v: 200, w: 22, c: 2 }); } }); } }
    for (let i = 0; i < 5; i++) { const on = !I.dormida && !!I.cab[i] && I.e > UMB[i] - (S.v[i].on ? .06 : 0) && S.v[i].k >= 0; if (on !== S.v[i].on) { S.nivel(i, on, T, .25); if (on) prog(T, () => { nota[i] = 1.3; vib[i] = .8; }); } }
    if (S.v[2].on) S.agacha(S.v[2].k, T);
    if (b % 4 === 0) { const c = b / 4; const r = I.rot; if (r && c >= r.desde) { if (c >= r.desde + r.n) { I.rot = null; prog(T, () => { golpe = 1.2; gl = .3; onda(null, T, { amp: 2.4, v: 330, w: 34, c: 1 }); corte(T, true); }); S.fx('hit', T, .85); } else { const t2 = c - r.desde; for (let i = 0; i < 4; i++) if (i !== 2 || t2 % 2) S.corta(i, T, c * 7 + i * 3 + ri(2)).forEach((e) => prog(e, () => { nota[i] = Math.max(nota[i], .9); if (i !== 1) { gl = Math.max(gl, .32); I.sal = ri(17); } })); for (const h of [0, .5]) prog(T + h * BAR, () => corte(T, true)); } }
      else if (c % 8 === 0 && c && I.modo === 'auto') prog(T, () => corte(T)); else if (c % 4 === 0 && I.modo !== 'auto' && T - I.ultima > BAR * 2 && T - tCorte > BAR * 4) prog(T, () => corte(T)); if (I.modo === 'auto' && c % 4 === 0 && c % 8 && R() < .6) prog(T, () => corte(T)); }
  }
  let sB = -1; function reloj(t) {                                   // t: hora del sonido
    const h = t + .13, n = Math.floor((h - S.t0) / ST); if (n - sB > 8) sB = n - 1; while (sB < n) { sB++; const T = Math.max(t + .006, S.t0 + sB * ST); if (I.modo === 'auto') sola(sB, T); if (sB % 4 === 0) beat(sB / 4, T);
      if (respuesta && !I.carga) { const r = respuesta.shift(); if (r) toca(r[1], r[2], r[3] * .6, T, null, { eco: true, luz: .8, mueve: false }); if (respuesta && !respuesta.length) respuesta = null; } }
    const c = I.carga; if (c && I.modo !== 'x') { const p = cl((t - c.t) / 3.2); while (c.prox < h) { const T = c.prox; S.nota(c.i, c.h, .25 + .4 * p, Math.max(t, T), { corta: .03 + .05 * (1 - p) }); prog(T, () => { g[c.i] = Math.max(g[c.i], .6 + .9 * p); xv[c.i] += 160 * (R() < .5 ? -1 : 1) * (.4 + p); nota[c.h] = .8; }); c.prox += ST * (p < .3 ? 2 : p < .55 ? 1 : p < .8 ? .5 : .25); } }
    // la obra contesta: repite tu frase del revés cuando te callas
    if (!I.dormida && I.modo !== 'auto' && !I.manos.size && frase.length >= 3 && t - frase[frase.length - 1][0] > .55) { const m = frase.splice(0).slice(-8), a = m[0][0]; const pos = m.map((z) => Math.round((z[0] - a) / ST)), fi = pos[pos.length - 1]; if (fi < 48) { const r = Array(fi + 1).fill(null); m.forEach((z, k) => { r[fi - pos[k]] = [0, z[1], (z[2] + 1) % 5, z[3]]; }); respuesta = [null, null, ...r]; } }
    const idle = t - I.ultima; if (I.modo !== 'auto') { if (!I.dormida && !I.manos.size && idle > 7) I.e = Math.max(0, I.e - (t - tF2) * .035); if (!I.dormida && I.e <= .02 && idle > 14) { I.dormida = true; frase = []; sue = null; I.cab = [1, 1, 1, 1, 1]; I.abrirQ = 0; S.sueño && S.sueño.gain.setTargetAtTime(.95, t, 2.5); } if (I.dormida) sueña(t); }
    tF2 = t;
  } let tF2 = 0;
  // ---- LUZ
  const E = { X: new Float32Array(17), C: new Float32Array(204), L: new Float32Array(24), V: vib, fire: new Float32Array(17), W: new Float32Array(24), Wc: new Float32Array(24), Wk: new Float32Array(12), nW: 0, cam: { x: 0, y: 0, z: 0, zoom: 1 }, plano: I.plano, glitch: 0, golpe: 0, fundido: 0 };
  let KF = 4, act_ = 0, px = 0, py = 0; const env = (id, k, t, tau) => { let m = 0; const p = (((t - S.t0) % LOOP) + LOOP) % LOOP; for (const h of S.M.hits[id + k] || []) { const d = ((p - h) % LOOP + LOOP) % LOOP; if (d < tau * 5) m = Math.max(m, ex(-d / tau)); } return m; };
  function luz(t) {
    const dt = cl(t - tF, 0, .05); tF = t; for (let i = cola.length; i--;) if (cola[i][0] <= t) { const f = cola.splice(i, 1)[0][1]; f(); }
    const ki = S.v[2].on ? env('k', S.v[2].k, t, .13) : 0, se = S.v[0].on ? env('s', S.v[0].k, t, .10) : 0, pe = S.v[1].on ? env('p', S.v[1].k, t, .05) : 0, ba = S.v[3].on ? env('b', S.v[3].k, t, .12) : 0; const viva = I.dormida ? 0 : 1; act_ += (viva - act_) * Math.min(1, dt * 1.6); fun = Math.min(1, fun + dt * .5);
    golpe *= ex(-dt / .16); gl *= ex(-dt / .10); for (let i = 0; i < 5; i++) { nota[i] *= ex(-dt / .17); vib[i] *= ex(-dt / .22); } I.abrir += (I.abrirQ - I.abrir) * Math.min(1, dt * 5); const c = I.carga, cp = c ? cl((t - c.t) / 3.2) : 0;
    // cuerdas: cada lámina vibra y arrastra a sus vecinas
    for (let s = 0; s < 3; s++) { const h = dt / 3; for (let i = 0; i < 17; i++) { const a = -(x[i] * 2100) - xv[i] * 6.5 + 420 * ((x[i - 1] ?? 0) + (x[i + 1] ?? 0) - 2 * x[i]) * .5; xv[i] += a * h; } for (let i = 0; i < 17; i++) x[i] = cl(x[i] + xv[i] * h, -34, 34); }
    const K = I.rot && I.sal != null ? I.sal : I.K; KF += (K - KF) * Math.min(1, dt * (I.dormida ? 2.5 : 16)); const na = ((t - S.t0) / 17) % 1, fa = Math.max(0, na) * (N2.n - 1), a0 = Math.floor(fa);
    for (let j = 0; j < 5; j++) { const A = N2.A[K * N2.n + a0], B = N2.A[Math.min(17 * N2.n - 1, K * N2.n + a0 + 1)]; act[j] += ((A[j] * (1 - fa + a0) + B[j] * (fa - a0)) - act[j]) * Math.min(1, dt * 8); }
    const resp = .5 + .5 * Math.sin(t * 1.55), ab = I.abrir * (vertical ? .22 : .40) + .05 * (1 - act_) * resp;
    for (let i = 0; i < 17; i++) {
      const l = i - 8, lej = Math.abs(i - KF); g[i] *= ex(-dt / .27); E.X[i] = -120 + 15 * i + l * 15 * ab + x[i] + (c ? (c.i - i) * 2.4 * cp * (1 - .3 * Math.sin(t * 60 + i)) : 0);
      let I0 = .085 + .035 * act_ + .10 * (1 - act_) * (1 + Math.sin(i * .75 - t * 1.55)) + .07 * ki; I0 += .34 * act_ * ex(-Math.max(KF - i, 0) / 1.5) * (i < KF - .5 ? 1 : 0); I0 += ex(-(((i - KF) / .5) ** 2)) * (.42 + act_ * (.95 + 1.5 * ki + .3 * se)); I0 += 1.9 * (1 - ex(-g[i] * 1.25));
      if (c) I0 = I0 * (1 - .8 * cp) + ex(-(((i - c.i) / .6) ** 2)) * cp * (2.2 + 1.6 * Math.sin(t * (30 + 50 * cp)) ** 2); I0 += golpe * .30;
      for (let ch = 0; ch < 4; ch++) { const m = I0 * act[ch] * (.8 + 1.1 * nota[ch]), n = (i * 4 + ch) * 3; for (let q3 = 0; q3 < 3; q3++) E.C[n + q3] = N2.C[i][ch][q3] * m; } E.fire[i] = cl(.10 + .5 * g[i] + (i === Math.round(KF) ? .30 * act_ + .5 * pe : 0) + .3 * cp * (c && i === c.i ? 1 : 0) + .5 * golpe) * (I.dormida ? .5 : 1);
    }
    const kc = Math.round(cl(KF, 0, 16)); for (let j = 0; j < 5; j++) { const on = S.v[j].on ? 1 : 0, ev = [se, pe, ki, ba, .35 * act[4]][j], b = (I.cab[j] ? .055 : .008) + on * (.10 * act[j] + .42 * ev) + nota[j] * .85 + golpe * .25 + (I.dormida ? .05 * resp * act[j] : 0); for (let q3 = 0; q3 < 3; q3++) E.L[j * 3 + q3] = N2.C[kc][j][q3] * b * (1 - .6 * cp); }
    const st = (.32 + .68 * act_) * (1 - .75 * cp) * fun; const lz = [[.50, .74, 1, .46 * st + .4 * golpe], [1, .93, .88, .28 * st + .22 * ki * act_ + .3 * golpe], [.75, .86, 1, .0085 * st + .010 * golpe]]; lz.forEach((z, j) => { for (let q3 = 0; q3 < 3; q3++) E.L[(5 + j) * 3 + q3] = z[q3] * z[3]; });
    ondas = ondas.filter((o) => t - o.t < 1.5); E.nW = 0; for (const o of ondas) { const d = t - o.t; if (d < 0) continue; const n = E.nW++, a = o.amp * ex(-d / .42) * 1.15, col = o.c < 5 ? N2.C[kc][o.c] : [1, 1, 1], r = d * o.v * (1 - .22 * d); E.W.set([o.P[0], o.P[1], o.P[2], r], n * 4); E.Wc.set([(col[0] * .9 + .10) * a, (col[1] * .9 + .10) * a, (col[2] * .9 + .10) * a, 0], n * 4); E.Wk.set([o.w + d * 14, .8], n * 2); }
    // cámara: respira, sigue a la mano y recibe los golpes
    const m = [...I.manos.values()][0]; px += ((m ? m.x - .5 : 0) - px) * Math.min(1, dt * 2.5); py += ((m ? m.y - .5 : 0) - py) * Math.min(1, dt * 2.5); cam.k *= ex(-dt / .5); const es = vertical ? .8 : 1;
    E.cam.x = es * (Math.sin(t * .13) * 6 + Math.sin(t * .071 + 1) * 4 + px * 12); E.cam.y = es * (Math.sin(t * .097 + 2) * 4 - py * 8); E.cam.z = Math.sin(t * .06) * 4 + ki * act_ * 1.6 + golpe * 7 + cp * 13; E.cam.zoom = 1.0 - .035 * cp - .012 * golpe + .05 * cam.k + .10 * I.abrir + (cp > .5 ? .003 * Math.sin(t * 97) * cp : 0);
    E.plano = I.plano; E.glitch = cl(gl); E.golpe = cl(golpe * .5 + cp * .35); E.fundido = fun; return E;
  }
  // ---- manos
  let uA = -1;
  const mano = (id, x0, y0, t, IM) => { const p = IM.tocar(x0, y0); if (!p) return; const m = { id, x: x0, y: y0, x0, y0, t, i: p.i, h: p.h, P: p.P, v: 0 }; I.manos.set(id, m); if (I.manos.size === 2) { const [a, b] = [...I.manos.values()]; I.pin = { d: Math.max(.08, Math.hypot(a.x - b.x, a.y - b.y)), a: I.abrirQ }; } if (p.cable >= 0) { m.cable = true; cable(p.cable, t); } else toca(p.i, p.h, p.dentro ? .85 : .5, t, p.P); };
  const mueve = (id, x1, y1, t, IM) => { const m = I.manos.get(id); if (!m) return; const vx = Math.hypot(x1 - m.x, y1 - m.y); m.x = x1; m.y = y1; if (I.manos.size >= 2 && I.pin) { const [a, b] = [...I.manos.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (Math.abs(d - I.pin.d) > .06) { I.pin.on = true; I.abrirQ = cl(I.pin.a + (d - I.pin.d) * 2.4); vivo(t, .002); } if (I.pin.on) return; } if (m.cable) return;
    const p = IM.tocar(x1, y1); if (!p) return; if (Math.hypot(x1 - m.x0, y1 - m.y0) > .03) { m.x0 = x1; m.y0 = y1; if (I.carga && I.carga.id !== id) return; if (!I.carga) m.t = t; }
    if (I.carga) { if (I.carga.i !== p.i) { I.carga.i = p.i; I.carga.P = p.P; m.i = p.i; } I.carga.h = p.h; return; }
    const v = cl(.38 + vx * 9, .38, .95); if (p.i !== m.i) { const dir = Math.sign(p.i - m.i), n = Math.abs(p.i - m.i); for (let j = 1; j <= n; j++) toca(m.i + dir * j, p.h, v, t + (j - 1) * .018, j === n ? p.P : null, { n: .02 }); m.i = p.i; m.h = p.h; } else if (p.h !== m.h) { toca(p.i, p.h, v * .8, t, p.P, { n: .015 }); m.h = p.h; } };
  const quita = (id, t) => { I.manos.delete(id); if (I.manos.size < 2) I.pin = null; if (I.carga && I.carga.id === id) sueltaCarga(t); };
  const manos = (t) => { for (const m of I.manos.values()) if (!m.cable && !I.carga && !(I.pin && I.pin.on) && t - m.t > .42) { empiezaCarga(t, m.i, m.h, m.P); if (I.carga) I.carga.id = m.id; } };
  return Object.assign(I, { toca, cable, empiezaCarga, sueltaCarga, mano, mueve, quita, corte, onda, abre: (v, t) => { I.abrirQ = cl(v); vivo(t, .002); }, TOCAN, PLA, conecta(im) { L = im; for (const l of [PLA, TOCAN]) for (let i = l.length; i--;) if (!im.CAM[l[i]]) l.splice(i, 1); eligePlano(vertical ? 'vD' : 'hD'); }, reloj, luz, tick(t) { manos(t); if (Math.abs(I.abrirQ - uA) > .01) { uA = I.abrirQ; S.abre(uA, t); } reloj(t); return luz(t); }, rompe(t) { I.rot = { desde: Math.ceil((t - S.t0) / BAR), n: 4 }; vivo(t, .5); }, duerme(t) { I.e = 0; I.ultima = t - 99; } });
}
