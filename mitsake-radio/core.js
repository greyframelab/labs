/* VØID_LOOM · UNHANDLED · core
   One code for three jobs: it writes the song, it plays it and it exports it. No DOM, no Web Audio.
   compose(seed) -> song      barEvents(song,i) -> notes      Renderer -> eight stems per bar
   Bus -> mix, errors, master (runs inside the worklet and, unchanged, inside the export)            */
'use strict';
(function (G) {
const SR = 44100, VO = ['KICK', 'SNARE', 'TICK', 'BREAK', 'BASS', 'LEAD', 'PAD', 'DRONE'];
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (...a) => { let h = 2166136261; for (const x of a) { h ^= x | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; };
const pick = (r, a) => a[r() * a.length | 0], hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const TAU = Math.PI * 2;

/* ---------- sound of one hit: everything is synthesised here, or layered with single hits of our own bank ---------- */
const sec = s => new Float32Array(Math.ceil(s * SR));
function svf(x, mode, fc, q) { /* fc: number or function(i) */
  let a = 0, b = 0; const k = 1 / q, y = new Float32Array(x.length), fn = typeof fc === 'function'; let g = Math.tan(Math.PI * Math.min(fn ? fc(0) : fc, 19000) / SR);
  for (let i = 0; i < x.length; i++) {
    if (fn && !(i & 15)) g = Math.tan(Math.PI * clamp(fc(i), 20, 19000) / SR);
    const a1 = 1 / (1 + g * (g + k)), v3 = x[i] - b, v1 = a1 * a + g * a1 * v3, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b;
    y[i] = mode === 0 ? v2 : mode === 1 ? v1 : x[i] - k * v1 - v2;
  } return y;
}
const norm = (x, p = 1) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= p / m; return x; };
const fadeOut = (x, ms) => { const n = Math.min(x.length, ms * SR / 1000 | 0); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; };
const noise = (n, r) => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = r() * 2 - 1; return y; };
const S = { /* ten of each, and every song tunes its own */
  kick(r, k) {
    const T = [[.34, 48, 210, .03, 1.7, .11, 0], [.5, 45, 150, .045, 1.35, .2, 0], [.26, 52, 330, .017, 2.4, .08, 0], [.62, 41, 120, .06, 1.2, .26, 0], [.3, 50, 480, .011, 3, .1, 1.6], [.4, 47, 180, .035, 4.2, .13, 0], [.22, 58, 620, .008, 2, .07, .8], [.45, 43, 95, .09, 2.2, .17, .5], [.36, 49, 260, .024, 6, .1, 2.4], [.28, 54, 140, .05, 1.1, .09, 0]][k];
    const f = T[1] * (.95 + r() * .12), y = sec(T[0]), nz = svf(noise(y.length, r), 1, 2200 + r() * 2600, .8); let ph = 0;
    for (let i = 0; i < y.length; i++) { const t = i / SR; ph += TAU * (f + T[2] * Math.exp(-t / T[3]) + 900 * Math.exp(-t / .0016)) / SR; const e = Math.min(1, t / .0005) * Math.exp(-t / T[5]);
      const fm = T[6] ? Math.sin(ph * 1.5) * T[6] * Math.exp(-t / .03) : 0;
      y[i] = Math.tanh((Math.sin(ph + fm) * e + nz[i] * .7 * Math.exp(-t / .003)) * T[4]); }
    return fadeOut(norm(svf(y, 0, 7500, .7)), 12);
  },
  snare(r, k) {
    const T = [[.2, 186, 1900, .75, 1, 0], [.26, 172, 1500, .5, 1.1, 1], [.15, 240, 2600, .9, .8, 2], [.3, 150, 1250, .6, 1.1, 1], [.18, 205, 3100, .9, .9, 2], [.34, 128, 1050, .7, 1.2, 3], [.12, 320, 2100, 1, .35, 2], [.4, 165, 1700, .55, 1.3, 4], [.09, 410, 3600, 1, .2, 0], [.28, 196, 2300, .35, 1.3, 5]][k], [L, f0, nf, bd, na, m] = T;
    const y = sec(L), f = f0 * (.94 + r() * .12), sp = .0085 + r() * .005; let nz = norm(svf(svf(noise(y.length, r), 1, nf * (.9 + r() * .2), .9), 0, 7500, .7)); let ph = 0;
    for (let i = 0; i < y.length; i++) { const t = i / SR; ph += TAU * f * (1 + 1.1 * Math.exp(-t / .009)) / SR;
      const body = (Math.sin(ph + (m === 2 ? 2.2 * Math.sin(ph * 1.47) * Math.exp(-t / .05) : 0)) + .4 * Math.sin(ph * 1.58)) * .75 * Math.exp(-t / (L * .2));
      let en = Math.exp(-t / (L * .24)); if (m === 1) en = t < sp * 3 ? Math.exp(-(t % sp) / .0035) : Math.exp(-(t - sp * 3) / (L * .24)); if (m === 3) en = t < L * .5 ? .8 - t : Math.max(0, (.8 - t) * (1 - (t - L * .5) * 40)); if (m === 4) en = t / L < .7 ? (t / L / .7) ** 2 : Math.exp(-(t - L * .7) / .02); if (m === 5) en = Math.exp(-t / (L * .24)) * (.55 + .45 * Math.sign(Math.sin(t * TAU * 62)));
      y[i] = Math.tanh((body * bd + nz[i] * en * na) * 1.5); }
    return fadeOut(norm(y), 14);
  },
  tick(r, k) {
    const T = [[.045, 3100, 0], [.07, 1800, 0], [.03, 4300, 0], [.055, 2500, 1], [.024, 1250, 2], [.16, 5200, 1], [.018, 2200, 2], [.05, 3600, 3], [.09, 1500, 4], [.035, 5200, 3]][k], [L, f0, m] = T, y = sec(L); let ph = 0, ph2 = 0; const f = f0 * (.88 + r() * .24), q0 = 480 + r() * 120;
    const nz = noise(y.length, r), sq = [2.0, 3.04, 4.16, 5.43, 6.79, 8.21].map(q => q * q0);
    for (let i = 0; i < y.length; i++) { const t = i / SR; ph += TAU * f / SR; ph2 += TAU * f * 1.413 / SR; let v;
      if (m === 1) { v = 0; for (const q of sq) v += (t * q % 1) < .5 ? 1 : -1; v = v / 6 + nz[i] * .4; } else if (m === 2) v = Math.sin(ph * (1 + 2 * Math.exp(-t / .002))) * (i < 60 ? 1.5 : 1); else if (m === 3) v = nz[i]; else if (m === 4) v = nz[i] * (Math.sin(t * TAU * 190) > .2 ? 1 : .1) + Math.sin(ph) * .4; else v = Math.sin(ph + 3.1 * Math.sin(ph2)) + nz[i] * .3;
      y[i] = v * Math.min(1, t / .0004) * Math.exp(-t / (L * .28)); }
    return fadeOut(norm(svf(svf(y, 2, m === 2 ? 700 : 2200, .7), 0, 8800, .7)), 4);
  },
};
/* ---------- drum machines: each one is built a different way, and a song plays one of them from start to end ----------
   every machine has 2 kicks, 2 backbeats (snare, clap) and 3 tops (closed, open, percussion) */
const TAUM = Math.PI * 2, sqr = p => (p % 1) < .5 ? 1 : -1, tri = p => { const q = p % 1; return q < .5 ? 4 * q - 1 : 3 - 4 * q; };
const gen = (s, f) => { const y = sec(s); for (let i = 0; i < y.length; i++) y[i] = f(i / SR, i); return y; };
const lpf = (x, f, q = .7) => svf(x, 0, f, q), bpf = (x, f, q = 1) => svf(x, 1, f, q), hpf = (x, f, q = .7) => svf(x, 2, f, q), mixd = (...a) => { const y = new Float32Array(Math.max(...a.map(q => q[0].length))); for (const [x, g, at = 0] of a) for (let i = 0; i < x.length && i + at < y.length; i++) y[i + at] += x[i] * g; return y; };
const satur = (x, d) => { const k = Math.tanh(d); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * d) / k; return x; };
const grit = (x, bits, rate) => { const q = 2 ** (bits - 1), st = SR / rate; let h = 0, c = 0; for (let i = 0; i < x.length; i++) { if (i >= c) { h = Math.round(x[i] * q) / q; c += st; } x[i] = h; } return x; };
const sweep = (s, f0, f1, tau, dec, wave = Math.sin, hold = 0) => { let p = 0; return gen(s, t => { p += (f1 + (f0 - f1) * Math.exp(-t / tau)) / SR; return (wave === Math.sin ? Math.sin(p * TAUM) : wave(p)) * (t < hold ? 1 : Math.exp(-(t - hold) / dec)); }); };
const nz = (s, r, dec) => gen(s, t => (r() * 2 - 1) * Math.exp(-t / dec)), metal = (s, fs, dec) => { const p = fs.map(() => 0); return gen(s, t => { let v = 0; for (let k = 0; k < fs.length; k++) { p[k] += fs[k] / SR; v += sqr(p[k]); } return v / fs.length * Math.exp(-t / dec); }); };
const claps = (s, r, f, q, gap, tail) => { const n = nz(s, r, 99), e = t => (t < gap * 3 ? Math.exp(-(t % gap) / (gap * .32)) : .75 * Math.exp(-(t - gap * 3) / tail)); return gen(s, (t, i) => n[i] * e(t)).length && bpf(gen(s, (t, i) => n[i] * e(t)), f, q); };
const MAQ = [
  { /* NINE: triangle that dives into a soft sine, noise with air, sampled metal */
    k: [r => satur(mixd([sweep(.5, 260, 50 + r() * 6, .024, .13, Math.sin, .03), 1], [hpf(nz(.02, r, .0035), 1500), .5]), 1.9), r => satur(mixd([sweep(.42, 420, 55 + r() * 8, .016, .09, Math.sin, .02), 1], [hpf(nz(.02, r, .002), 3000), .8]), 3.4)],
    s: [r => mixd([sweep(.2, 330, 185, .012, .045, tri), .7], [sweep(.2, 480, 330, .01, .03, tri), .4], [hpf(nz(.3, r, .075), 1400), .55]), r => claps(.34, r, 1150, 1.4, .0105, .07)],
    t: [r => hpf(grit(mixd([metal(.09, [263, 400, 421, 474, 587, 845].map(f => f * 3.1), .02), .8], [nz(.09, r, .018), .5]), 6, 30000), 6200), r => hpf(grit(mixd([metal(.34, [263, 400, 421, 474, 587, 845].map(f => f * 3.1), .11), .8], [nz(.34, r, .1), .5]), 6, 30000), 5600), r => satur(bpf(mixd([sweep(.06, 520, 500, .01, .012, tri), 1], [sweep(.06, 1010, 1000, .01, .008, tri), .8]), 1100, 1.2), 3)] },
  { /* EIGHT: long pure bass, two drums and a little hiss, a cowbell */
    k: [r => satur(mixd([sweep(.95, 130, 46 + r() * 5, .012, .3), 1], [lpf(nz(.01, r, .002), 1800), .35]), 1.25), r => satur(sweep(.55, 170, 52 + r() * 6, .02, .15), 2.4)],
    s: [r => mixd([sweep(.2, 190, 178, .01, .06), .8], [sweep(.2, 345, 330, .01, .035), .45], [hpf(nz(.22, r, .05), 2600), .4]), r => mixd([claps(.5, r, 1000, 2, .011, .1), 1], [bpf(nz(.5, r, .13), 1500, .8), .16])],
    t: [r => hpf(bpf(metal(.07, [205, 304, 370, 523, 540, 800], .017), 8600, 1.4), 6400), r => hpf(bpf(metal(.42, [205, 304, 370, 523, 540, 800], .15), 7800, 1.1), 5200), r => bpf(metal(.3, [540, 800], .07), 900, 1.1)] },
  { /* SIX: small, dry, tin */
    k: [r => satur(mixd([sweep(.26, 118, 62 + r() * 6, .014, .06), 1], [sweep(.1, 240, 128, .01, .02), .5]), 1.5), r => satur(sweep(.2, 200, 70 + r() * 8, .01, .045), 3)],
    s: [r => mixd([sweep(.14, 240, 210, .008, .028), .6], [hpf(nz(.18, r, .038), 2200), .7]), r => bpf(nz(.12, r, .022), 1900, 2)],
    t: [r => hpf(metal(.06, [245, 306, 365, 415, 437, 619].map(f => f * 1.7), .011), 7000, 1.2), r => hpf(metal(.26, [245, 306, 365, 415, 437, 619].map(f => f * 1.7), .075), 6400, 1.2), r => sweep(.22, 230, 150 + r() * 40, .02, .05)] },
  { /* FM: two operators, feedback, ratios that never agree */
    k: [0, 1].map(v => r => { const f = 48 + r() * 8, ra = [1.41, .5][v], ix = [9, 14][v]; let p = 0, m = 0, fb = 0; return satur(gen(.45, t => { p += (f + [230, 420][v] * Math.exp(-t / [.022, .012][v])) / SR; m += f * ra * 4 / SR; fb = Math.sin(m * TAUM + fb * .9); return Math.sin(p * TAUM + fb * ix * Math.exp(-t / [.018, .03][v])) * Math.exp(-t / .12); }), [1.3, 2.2][v]); }),
    s: [0, 1].map(v => r => { const f = [196, 310][v] * (.95 + r() * .1); let p = 0, m = 0, fb = 0; return gen([.24, .16][v], t => { p += f * (1 + .8 * Math.exp(-t / .008)) / SR; m += f * [3.37, 7.13][v] / SR; fb = Math.sin(m * TAUM + fb * 2.6); return Math.sin(p * TAUM + fb * (1 + 7 * Math.exp(-t / .03))) * Math.exp(-t / [.05, .028][v]); }); }),
    t: [0, 1, 2].map(v => r => { const f = [2310, 1720, 410][v] * (.94 + r() * .12); let p = 0, m = 0, fb = 0; const y = gen([.05, .22, .16][v], t => { p += f / SR; m += f * [2.71, 1.93, 1.37][v] / SR; fb = Math.sin(m * TAUM + fb * [3, 2.4, .6][v]); return Math.sin(p * TAUM + fb * [4, 5, 3][v] * Math.exp(-t / .06)) * Math.exp(-t / [.01, .055, .03][v]); }); return v < 2 ? hpf(y, 3800) : y; }) },
  { /* TWELVE: everything recorded too slow, at twelve bits, and played back up */
    k: [r => grit(satur(mixd([sweep(.4, 210, 56, .02, .09, Math.sin, .02), 1], [bpf(nz(.06, r, .012), 900, 1), .6]), 2.6), 7, 11000), r => grit(satur(mixd([sweep(.36, 150, 48, .03, .12, tri), 1], [bpf(nz(.03, r, .006), 2400, 1), .9]), 1.7), 6, 9000)],
    s: [r => lpf(grit(satur(mixd([sweep(.26, 260, 168, .012, .05, tri), .9], [bpf(nz(.3, r, .07), 1700, .7), .9]), 2.2), 7, 13000), 7800), r => lpf(grit(mixd([claps(.3, r, 1400, 1, .009, .05), 1], [sweep(.1, 400, 220, .01, .02, tri), .5]), 6, 10000), 7000)],
    t: [r => hpf(grit(mixd([metal(.08, [310, 455, 620, 885].map(f => f * 4), .016), .7], [nz(.08, r, .014), .6]), 5, 16000), 3600), r => hpf(grit(mixd([metal(.28, [310, 455, 620, 885].map(f => f * 4), .08), .5], [nz(.28, r, .07), .7]), 5, 14000), 3000), r => grit(satur(sweep(.2, 620, 260 + r() * 80, .015, .04, tri), 2), 6, 9000)] },
  { /* TUBE: one oscillator, one wobble, one valve. Little robots */
    k: [r => { let p = 0; const d = 30 + r() * 30; return satur(gen(.42, t => { p += (54 + 380 * Math.exp(-t / .02) + 22 * Math.sin(t * TAUM * d) * Math.exp(-t / .08)) / SR; return tri(p) * Math.exp(-t / .1); }), 4.5); }, r => { let p = 0; return satur(gen(.5, t => { p += (46 + 900 * Math.exp(-t / .007)) / SR; return Math.sin(p * TAUM) * Math.exp(-t / .15); }), 7); }],
    s: [r => { let p = 0, h = 0, c = 0; return satur(gen(.2, (t, i) => { if (i >= c) { h = r() * 2 - 1; c += SR / 5200; } p += (210 + 900 * h * Math.exp(-t / .05)) / SR; return sqr(p) * Math.exp(-t / .045); }), 1.6); }, r => { let p = 0, q = 0; return gen(.24, t => { p += (300 + 1500 * Math.exp(-t / .02)) / SR; q += 713 / SR; return tri(p) * Math.sin(q * TAUM) * Math.exp(-t / .05); }); }],
    t: [r => hpf(gen(.05, t => sqr(t * 5120 + sqr(t * 1310) * .3) * Math.exp(-t / .009)), 3600), r => hpf(gen(.2, t => sqr(t * 4100 + sqr(t * 937) * .5) * (.6 + .4 * sqr(t * 58)) * Math.exp(-t / .055)), 3200), r => { let p = 0; const f = 420 + r() * 300; return gen(.16, t => { p += f * (1 + 1.6 * Math.exp(-t / .012) + .25 * Math.sin(t * TAUM * 44)) / SR; return tri(p) * Math.exp(-t / .035); }); }] },
  { /* PING: filters struck until they ring */
    k: [r => { const e = gen(.5, (t, i) => i < 40 ? 1 : 0); return satur(mixd([norm(bpf(e, 52 + r() * 6, 9)), 1], [norm(bpf(gen(.1, (t, i) => i < 20 ? 1 : 0), 190, 4)), .55]), 2.1); }, r => satur(mixd([norm(bpf(gen(.42, (t, i) => i < 60 ? r() * 2 - 1 : 0), t => 58 + 190 * Math.exp(-t / 900), 7)), 1]), 3.2)],
    s: [r => mixd([norm(bpf(gen(.22, (t, i) => i < 24 ? 1 : 0), 235, 8)), .8], [norm(bpf(nz(.22, r, .05), 2300, 3)), .55]), r => mixd([norm(bpf(nz(.18, r, .03), 820, 6)), .9], [norm(bpf(nz(.18, r, .02), 3100, 5)), .5])],
    t: [r => norm(bpf(nz(.05, r, .008), 6400, 6)), r => norm(bpf(nz(.24, r, .06), 5200, 7)), r => norm(bpf(gen(.2, (t, i) => i < 16 ? 1 : 0), 640 + r() * 420, 22))] },
  { /* CRUSH: a loud box pushed through its own overdrive */
    k: [r => lpf(satur(mixd([sweep(.42, 300, 49, .02, .15, Math.sin, .06), 1], [hpf(nz(.02, r, .004), 1200), .5]), 9), 5200), r => grit(satur(sweep(.5, 190, 44 + r() * 6, .035, .19, tri, .05), 6), 5, 20000)],
    s: [r => lpf(satur(mixd([sweep(.3, 300, 172, .014, .07, tri), 1], [hpf(nz(.34, r, .1), 900), .8]), 5), 8200), r => grit(satur(bpf(nz(.26, r, .08), t => 3200 * Math.exp(-t / 5200) + 500, 2.4), 5), 5, 15000)],
    t: [r => hpf(satur(mixd([nz(.06, r, .012), 1], [metal(.06, [1170, 1730, 2410], .012), .6]), 3), 4600), r => hpf(satur(nz(.24, r, .07), 3), 4200), r => satur(bpf(metal(.2, [610, 905, 1377], .05), 1500, 1.5), 5)] }];
const MQ = [22, 24, 25]; /* where the machines start in each voice */
const maqHit = (v, k, r) => { const q = k - MQ[v], n = [2, 2, 3][v], m = MAQ[q / n | 0], y = m['kst'[v]][q % n](r); return fadeOut(norm(lpf(y, [9000, 9500, 10500][v])), 5); };
/* ---------- pitched voices: written straight into the stem ---------- */
function bassNote(L, R, at, len, f0, f1, g, k, br) {
  const n = Math.min(L.length - at, len + 1300 | 0); let a = 0, b = 0, p = 0, p2 = 0, p3 = 0; const lf = Math.log(f0 / f1);
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = f1 * Math.exp(lf * Math.exp(-t / .022)); p += f / SR; if (p > 1) p -= 1; p2 += f * 1.0045 / SR; if (p2 > 1) p2 -= 1; p3 += f * .9952 / SR; if (p3 > 1) p3 -= 1;
    const e = Math.min(1, t / .003) * (i < len ? 1 : Math.exp(-(i - len) / 260)); let y;
    if (k === 0) { const w = TAU * p; y = Math.sin(w + (2.6 * Math.exp(-t / .07) + .5 + br) * Math.sin(w)) + .3 * Math.sin(2 * w); y *= Math.exp(-t / .5); }
    else {
      let x, fc, q = 1.4;
      if (k === 1) { x = (p2 + p3 + p - 1.5) * .9; fc = 170 + 900 * br * (.55 + .45 * Math.sin(t * 9)) + 500 * Math.exp(-t / .09); }
      else if (k === 2) { x = p * 2 - 1; fc = 120 + (900 + 1500 * br) * Math.exp(-t / .075); q = 4.6; }
      else if (k === 3) { x = (p < .5 ? .8 : -.8); fc = 210 + 700 * br + 700 * Math.exp(-t / .05); }
      else if (k === 5) { x = Math.tanh(1.5 * Math.sin(TAU * p) + .5 * Math.sin(TAU * 2 * p)) * .9; fc = 420 + 400 * br; }
      else if (k === 6) { const v = .5 + .5 * Math.sin(t * (18 + 20 * br)); x = (p * 2 - 1) * .7 + (p2 * 2 - 1) * .5; fc = 260 + 900 * v * (.4 + br); q = 5.5; }
      else if (k === 7) { const w = TAU * p; x = Math.sin(w + 3.4 * Math.exp(-t / .03) * Math.sin(w * 3.01)) * Math.exp(-t / .22) * 1.2; fc = 2200; }
      else if (k === 8) { const w = .5 + .4 * Math.sin(t * 2.2); x = (p * 2 - 1) - (((p + w) % 1) * 2 - 1) + (p3 * 2 - 1) * .5; x *= .7; fc = 300 + 1100 * br; }
      else { const w = TAU * p; x = Math.sin(3.2 * Math.sin(w) * (.5 + br * .6 + .7 * Math.exp(-t / .12))); fc = 1400; }
      const gg = Math.tan(Math.PI * Math.min(fc, 9000) / SR), kk = 1 / q, a1 = 1 / (1 + gg * (gg + kk)), v3 = x - b, v1 = a1 * a + gg * a1 * v3, v2 = b + gg * v1; a = 2 * v1 - a; b = 2 * v2 - b;
      y = v2 * 1.05 + .55 * Math.sin(TAU * p);
    }
    y = Math.tanh(y * 1.25) * e * g; L[at + i] += y; R[at + i] += y;
  }
}
const VOW = [[640, 1090, 2450], [430, 1850, 2500], [340, 820, 2300], [500, 980, 2400], [300, 2100, 2800]];
function leadNote(L, R, at, len, f, g, k, br, pan, vw) {
  const rel = k === 1 ? 900 : 5200, n = Math.min(L.length - at, len + rel * 4 | 0), gl = g * Math.sqrt(.5 - pan * .5) * 1.4, gr = g * Math.sqrt(.5 + pan * .5) * 1.4; let a = 0, b = 0, p = 0, p2 = .33, c = [0, 0, 0, 0, 0, 0], nx = 1;
  vw = Math.abs(Math.round(vw || 0)); const va = VOW[vw % 5], vb = VOW[(vw * 3 + 1) % 5];
  for (let i = 0; i < n; i++) {
    const t = i / SR, dp = f / SR, d2 = f * 1.0062 / SR; p += dp; if (p > 1) p -= 1; p2 += d2; if (p2 > 1) p2 -= 1;
    const e = Math.min(1, t / (k === 1 ? .006 : .0025)) * (i < len ? 1 : Math.exp(-(i - len) / rel)); let y;
    const saw = q => { const h = dp * 1.5; let v = 2 * q - 1; if (q < h) { const u = q / h; v -= u + u - u * u - 1; } else if (q > 1 - h) { const u = (q - 1) / h; v -= u * u + u + u + 1; } return v; };
    if (k === 1) { /* a voice that never says the word: glottal source through three formants */
      const x = saw(p) * .8 + saw(p2) * .4, m = Math.min(1, t / .16); y = 0;
      for (let j = 0; j < 3; j++) { const fc = va[j] + (vb[j] - va[j]) * m, gg = Math.PI * fc / SR, kk = .11, a1 = 1 / (1 + gg * (gg + kk)), v3 = x - c[j * 2 + 1], v1 = a1 * c[j * 2] + gg * a1 * v3, v2 = c[j * 2 + 1] + gg * v1; c[j * 2] = 2 * v1 - c[j * 2]; c[j * 2 + 1] = 2 * v2 - c[j * 2 + 1]; y += v1 * [.5, .32, .12][j]; }
      y *= .8;
    } else {
      let x, fc, q = 1.1;
      if (k === 0) { x = saw(p) * .5 + saw(p2) * .5; fc = 260 + (1700 + 2200 * br) * Math.exp(-t / .13); q = 2; }
      else if (k === 2) { const w = .5 + .34 * Math.sin(t * 5 + vw); x = saw(p) - saw((p + w) % 1); x *= .55; fc = 700 + 1300 * br; }
      else if (k === 5) { /* plucked wire */ x = (p < .12 ? 1 : -.14) * Math.exp(-t / .32); fc = 500 + 3800 * Math.exp(-t / (.05 + br * .1)); q = 1.6; }
      else if (k === 6) { /* two notes that disagree */ const w = TAU * p; x = (Math.sin(w) + Math.sin(w * 2.003) * .5 + Math.sin(w * .5) * .4) * .7 * (.75 + .25 * Math.sin(t * 26)); fc = 1900; }
      else if (k === 7) { /* hard sync */ const z = (p * (1.5 + br * 2 + 1.2 * Math.exp(-t / .1))) % 1; x = (z * 2 - 1) * (1 - p) * 1.1; fc = 900 + 1700 * br; }
      else if (k === 8) { /* organ with dust */ const w = TAU * p; x = (Math.sin(w) + .6 * Math.sin(w * 2) + .3 * Math.sin(w * 3) + .25 * Math.sin(w * 4)) * .5; fc = 1500 + 900 * br; x *= Math.min(1, t / .02); }
      else if (k === 3) { const w = TAU * p; x = Math.sin(w + (1.1 + br) * Math.exp(-t / .3) * Math.sin(w * 2 + .3 * Math.sin(w))) * Math.exp(-t / .5); fc = 2600; }
      else { x = Math.tanh((saw(p) + saw(p2) + saw((p * 1.0 + .5) % 1) * .5) * 1.3) * .6; fc = 380 + 900 * br + 1500 * Math.exp(-t / .05); q = 1.8; }
      const gg = Math.PI * Math.min(fc, 7000) / SR * 1.02, kk = 1 / q, a1 = 1 / (1 + gg * (gg + kk)), v3 = x - b, v1 = a1 * a + gg * a1 * v3, v2 = b + gg * v1; a = 2 * v1 - a; b = 2 * v2 - b; y = v2;
      if (k === 0) y *= Math.exp(-t / .38);
    }
    y *= e; L[at + i] += y * gl; R[at + i] += y * gr;
  }
}
function padChord(L, R, at, len, ns, g, k, br) { /* written chords, not samples: four timbres, slow filter, wide */
  const n = Math.min(L.length - at, len + SR * .8 | 0), at0 = SR * [.5, .05, .9, .3][k], rel = SR * .8, N = ns.length, ph = ns.map((_, i) => [(i * .37) % 1, (i * .61 + .2) % 1]), inc = ns.map(m => hz(m) / SR); let la = 0, lb = 0, ra = 0, rb = 0, gg = .05; const kk = .8;
  for (let i = 0; i < n; i++) { const t = i / SR; let l = 0, r = 0;
    for (let q = 0; q < N; q++) { const P = ph[q], d = inc[q]; P[0] += d * .9975; if (P[0] > 1) P[0] -= 1; P[1] += d * 1.0025; if (P[1] > 1) P[1] -= 1; let a, b;
      if (k === 0) { a = P[0] * 2 - 1; b = P[1] * 2 - 1; } else if (k === 1) { const w = .5 + .3 * Math.sin(t * .9 + q); a = P[0] < w ? .7 : -.7; b = P[1] < w ? .7 : -.7; } else { const x = TAU * P[0], y = TAU * P[1], I = k === 2 ? .8 + .7 * Math.sin(t * .5 + q) : 1.6 * Math.exp(-t / 1.4); a = Math.sin(x + I * Math.sin(x * (k === 2 ? 1 : 2))); b = Math.sin(y + I * Math.sin(y * (k === 2 ? 1 : 2))); }
      const z = .5 + .3 * Math.sin(q * 2.1); l += a * z + b * (1 - z); r += b * z + a * (1 - z); }
    if (!(i & 31)) gg = Math.PI * (260 + 1900 * br * (.6 + .4 * Math.sin(t * .7)) + (k === 1 ? 900 * Math.exp(-t / .4) : 0)) / SR; const a1 = 1 / (1 + gg * (gg + kk)); let v3 = l - lb, v1 = a1 * la + gg * a1 * v3, v2 = lb + gg * v1; la = 2 * v1 - la; lb = 2 * v2 - lb; l = v2; v3 = r - rb; v1 = a1 * ra + gg * a1 * v3; v2 = rb + gg * v1; ra = 2 * v1 - ra; rb = 2 * v2 - rb; r = v2;
    const e = Math.min(1, i / at0) * (i > n - rel ? (n - i) / rel : 1) * g / N; L[at + i] += l * e; R[at + i] += r * e; }
}
function droneNote(L, R, at, len, f, g, k, sd) { /* something large that never moves */
  const n = Math.min(L.length - at, len + SR * 1.6 | 0), r = rng(sd), at0 = SR * .9, rel = SR * 1.6, P = [[1, 1.003, 2, 3.01, 4.97], [1, 1.498, 2.004, 2.99], [.5, 1, 1.0594, 2.01], [1, 2.76, 5.4, .501]][k], ph = P.map(() => [r(), r()]); let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; let l = 0, q = 0; for (let j = 0; j < P.length; j++) { const u = ph[j], z = f * P[j] / SR; u[0] += z; u[1] += z * 1.0016; if (u[0] > 1) u[0] -= 1; if (u[1] > 1) u[1] -= 1; const m = (.55 + .45 * Math.sin(t * (.21 + j * .13) + j * 2)) / (1 + j * .8); l += Math.sin(TAU * u[0]) * m; q += Math.sin(TAU * u[1]) * m; }
    const w = r() * 2 - 1, kf = .012 + .009 * Math.sin(t * .5 + k); a += kf * (w - a); b += kf * (a - b); c += kf * 1.2 * ((r() * 2 - 1) - c); d += kf * 1.2 * (c - d); l = Math.tanh(l * .9) + b * (k === 3 ? 9 : 4); q = Math.tanh(q * .9) + d * (k === 3 ? 9 : 4);
    const e = Math.min(1, i / at0) * (i > n - rel ? (n - i) / rel : 1) * g; L[at + i] += l * e; R[at + i] += q * e; }
}
function fxNote(L, R, at, len, f, g, k, sd) { /* 1: air going up, 2: weight arriving, 3: everything let go */
  const r = rng(sd), n = Math.min(L.length - at, k === 2 ? SR * 1.5 : k === 3 ? SR * 2.5 : len | 0); let a = 0, b = 0, c = 0, d = 0, p = 0;
  for (let i = 0; i < n; i++) { const x = i / n, t = i / SR; let l, q;
    if (k === 2) { p += (f * .5 + 70 * Math.exp(-t / .07)) / SR; l = q = Math.tanh(2 * Math.sin(TAU * p)) * Math.exp(-t / .5) * .9; const w = r() * 2 - 1; a += .05 * (w - a); l += a * 1.6 * Math.exp(-t / .18); q -= a * 1.6 * Math.exp(-t / .18); }
    else { const u = k === 1 ? x * x : (1 - x) ** 2, fc = .01 + .16 * u, kk = .35; const w1 = r() * 2 - 1, w2 = r() * 2 - 1; a += fc * b; const h = w1 - a - kk * b; b += fc * h; c += fc * d; const h2 = w2 - c - kk * d; d += fc * h2; l = b * u * .5; q = d * u * .5; if (k === 1) { const m = .7 + .3 * Math.sign(Math.sin(TAU * (t * 4 + x * x * 20))); l *= m; q *= m; l *= x > .985 ? (1 - x) / .015 : 1; q *= x > .985 ? (1 - x) / .015 : 1; } }
    L[at + i] += l * g; R[at + i] += q * g; }
}
/* ---------- the synth box: one engine, four ways of making a wave, and every step can hold its own settings ---------- */
const WTN = 1024, WT = (() => { /* six frames to travel through; nothing above the 24th harmonic, so it stays clean */
  const H = [h => 1 / h, h => h % 2 ? 1 / h : 0, h => Math.exp(-((h - 5) ** 2) / 3) + .5 / h, h => (h === 1 ? 1 : 0) + Math.exp(-((h - 9) ** 2) / 5) * .8, h => [1, 2, 3, 7, 11, 13].includes(h) ? .8 / Math.sqrt(h) : 0, h => h % 4 === 1 ? 1 / Math.sqrt(h) : .1 / h];
  return H.map(a => { const y = new Float32Array(WTN + 1); for (let i = 0; i <= WTN; i++) for (let h = 1; h < 25; h++) y[i] += a(h) * Math.sin(TAU * h * i / WTN + h * h * .7); let m = 1e-6; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i <= WTN; i++) y[i] /= m; return y; }); })();
/* o: w wave (0 saw, 1 pulse, 2 fm, 3 table, 4 sync) a,b its two knobs, ix fm depth, id its decay, c cutoff, ev filter env, ed its decay, q, hp, dr drive, d amp decay, su sustain, at, rl, det, lf lfo in steps, ld depth, ls shape (1 stepped), gt gate pattern */
function syn(L, R, at, len, f, g, o, l, step, pan, from) {
  const rel = o.rl || 900, n = Math.min(L.length - at, len + rel * 5 | 0); if (n <= 0) return; const gl = g * Math.sqrt(.5 - pan * .5) * 1.4, gr = g * Math.sqrt(.5 + pan * .5) * 1.4, dt = 1 + (o.det || 0), cm = l ? l.c : 1, im = l ? l.i : 1, q = Math.min(9, o.q * (l ? l.q : 1)), kk = 1 / q, ed = o.ed * (l ? l.d : 1), ad = o.d * (l ? l.d : 1), fr = from && o.gl ? Math.log(from / f) : 0, lp = (o.lf || 4) * step, st = o.st || 0;
  let p = .1, p2 = .6, m = 0, fb = 0, a = 0, b = 0, c = 0, d = 0, h = 0, h2 = 0, gg = .05, lv = 0, mod = 0, gv = 1, gw = 1; const sh = (l ? l.s : 3) * 7919 | 0, t1 = 1 / SR, sw = q => 2 * q - 1, bl = (q, dp) => { if (q < dp) { const u = q / dp; return u + u - u * u - 1; } if (q > 1 - dp) { const u = (q - 1) / dp; return u * u + u + u + 1; } return 0; };
  for (let i = 0; i < n; i++) { const t = i * t1;
    if (!(i & 15)) { const x = i / lp; mod = o.ls ? ((Math.imul((x | 0) + sh, 2654435761) >>> 16) % 1000) / 500 - 1 : Math.sin(TAU * x); lv += (mod - lv) * (o.ls ? .35 : 1);
      if (o.gt) gw = o.gt[(i / step | 0) % o.gt.length] ? 1 : .12; const fc = o.c * cm * (1 + (o.ld || 0) * lv) + o.ev * Math.exp(-t / ed) + f * .6; gg = Math.tan(Math.PI * clamp(fc, 60, 9500) / SR); }
    gv += (gw - gv) * .004; const fq = f * (o.vb ? 1 + .0035 * o.vb * Math.min(1, t * 2.5) * Math.sin(TAU * 5.1 * t) : 1) * (o.ww ? 1 + .0026 * Math.sin(TAU * .43 * o.ww * t + o.ww * 4) : 1) * (fr ? Math.exp(fr * Math.exp(-t / .03)) : 1), dp = fq / SR, d2 = dp * dt; p += dp; if (p >= 1) p -= 1; p2 += d2; if (p2 >= 1) p2 -= 1; let x;
    switch (o.w) {
      case 0: x = (sw(p) - bl(p, dp) + sw(p2) - bl(p2, d2)) * .5; break;
      case 1: { const w = clamp(o.a + o.b * lv, .08, .92), r = (p + w) % 1; x = (sw(p) - bl(p, dp) - sw(r) + bl(r, dp)) * .6 + (o.sb ? (p2 * 2 - 1) * .3 : 0); break; }
      case 2: { m += dp * o.a; if (m >= 1) m -= 1; fb = Math.sin(TAU * m + fb * o.b); const I = (o.ix * Math.exp(-t / o.id) + (o.i0 || 0)) * im * (1 + (o.li || 0) * lv); x = Math.sin(TAU * p + fb * I) * .7 + Math.sin(TAU * p2 * (o.r2 || 1) + fb * I * .5) * .35; break; }
      case 3: { const z = clamp(o.a + o.b * lv + (o.we || 0) * Math.exp(-t / .2) + (im - 1) * .8, 0, 4.99), k = z | 0, u = z - k, j = p * WTN, j0 = j | 0, s0 = j - j0, A = WT[k], B = WT[k + 1], y0 = A[j0] + (A[j0 + 1] - A[j0]) * s0, y1 = B[j0] + (B[j0 + 1] - B[j0]) * s0, jj = p2 * WTN | 0; x = (y0 + (y1 - y0) * u) * .7 + (A[jj] + (B[jj] - A[jj]) * u) * .35; break; }
      default: { const rt = (o.a + o.b * lv + 1.4 * Math.exp(-t / .09)) * im, z = (p * rt) % 1; x = sw(z) * (1 - p) * 1.1; }
    }
    if (o.dr) x = Math.tanh(x * o.dr) * (.9 / Math.tanh(o.dr));
    const a1 = 1 / (1 + gg * (gg + kk)); let v3 = x - b, v1 = a1 * a + gg * a1 * v3, v2 = b + gg * v1; a = 2 * v1 - a; b = 2 * v2 - b; let y = st === 1 ? v1 * kk * 1.6 : v2;
    if (!st) { const b1 = 1 / (1 + gg * (gg + 1.4)); v3 = y - d; v1 = b1 * c + gg * b1 * v3; v2 = d + gg * v1; c = 2 * v1 - c; d = 2 * v2 - d; y = v2; }
    if (o.cr) { if (i >= h2) { h = Math.round(y * 24) / 24; h2 += SR / o.cr; } y = h; }
    const e = Math.min(1, t / o.at) * (o.su + (1 - o.su) * Math.exp(-t / ad)) * (i < len ? 1 : Math.exp(-(i - len) / rel)) * gv; y = Math.tanh(y * 1.3) * e; L[at + i] += y * gl; R[at + i] += y * gr; } }
const SB = [ /* basses */
  { w: 2, a: 1, b: .7, ix: 5, id: .07, i0: .6, c: 900, ev: 2400, ed: .09, q: 1.2, dr: 1.6, d: .35, su: .3, at: .002, det: .003, lf: 3, ld: .3, ls: 1, gl: 1 },
  { w: 0, a: 0, b: 0, c: 190, ev: 2100, ed: .085, q: 5, dr: 2.2, d: .4, su: .45, at: .002, det: .006, lf: 3, ld: .5, ls: 1, gl: 1 },
  { w: 3, a: 1.5, b: 1.3, we: 1.6, c: 520, ev: 1500, ed: .12, q: 2.2, dr: 2.6, d: .5, su: .5, at: .003, det: .004, lf: 2, ld: .5, ls: 1, gl: 1 },
  { w: 2, a: 3.5, b: .3, ix: 7, id: .035, i0: .25, c: 1300, ev: 1800, ed: .05, q: 1, dr: 1.2, d: .2, su: .15, at: .001, det: .002, lf: 5, ld: .3, ls: 1 },
  { w: 4, a: 1.5, b: .5, c: 420, ev: 1700, ed: .11, q: 2.6, dr: 2, d: .45, su: .4, at: .002, lf: 6, ld: .6, gl: 1 },
  { w: 1, a: .5, b: .3, sb: 1, c: 300, ev: 1300, ed: .14, q: 3.4, dr: 3, d: .5, su: .6, at: .003, det: -.5, lf: 1.5, ld: .7, cr: 15000, gl: 1 },
  /* the heavy ones */
  { w: 0, a: 0, b: 0, c: 590, ev: 1200, ed: .2, q: 1.6, dr: 4.5, d: 1.2, su: .85, at: .003, det: .013, lf: 7, ld: .45, gl: 1 },
  { w: 2, a: 1, b: 1.2, ix: 4, id: .3, i0: 1.6, li: .8, c: 870, ev: 1700, ed: .12, q: 2, dr: 3.4, d: .8, su: .7, at: .002, det: .005, lf: 1.5, ld: .6, ls: 1, gl: 1 },
  { w: 2, a: 1, b: .2, ix: 2.6, id: .05, i0: .35, c: 800, ev: 1750, ed: .06, q: .9, dr: 5, d: 1.1, su: .35, at: .001, lf: 8, ld: .2, gl: 1 },
  { w: 1, a: .5, b: .32, c: 510, ev: 2100, ed: .16, q: 2.8, dr: 4.2, d: .9, su: .7, at: .002, det: .01, lf: 5, ld: .6, gl: 1 }];
const SL = [ /* leads */
  { w: 2, a: 2, b: .4, ix: 3.2, id: .16, i0: .3, c: 1900, ev: 2600, ed: .2, q: .9, d: .32, su: .12, at: .002, rl: 3200, det: .004, lf: 7, ld: .4, ls: 1, li: .5 },
  { w: 3, a: 2.6, b: 2, we: 1.4, c: 1100, ev: 2600, ed: .12, q: 2, dr: 1.3, d: .24, su: .2, at: .002, rl: 2200, det: .005, lf: 1, ld: .5, ls: 1 },
  { w: 2, a: 1.41, b: .9, ix: 2.4, id: .09, i0: .2, c: 1500, ev: 2200, ed: .1, q: 1.4, d: .2, su: .06, at: .001, rl: 4200, det: .007, lf: 3, ld: .5, ls: 1, li: .7 },
  { w: 1, a: .3, b: .2, c: 700, ev: 2900, ed: .07, q: 4.2, dr: 1.5, d: .22, su: .15, at: .002, rl: 2000, det: .005, lf: 2, ld: .6, ls: 1, gl: 1 },
  { w: 4, a: 1.8, b: .7, c: 1000, ev: 2100, ed: .15, q: 2.2, d: .3, su: .25, at: .002, rl: 2400, lf: 3, ld: .5, ls: 1, gl: 1 },
  { w: 0, a: 0, b: 0, c: 480, ev: 2600, ed: .1, q: 3.4, dr: 1.8, d: .26, su: .2, at: .002, rl: 2600, det: .009, lf: 5, ld: .5 },
  { w: 3, a: 3.4, b: 1.2, c: 1700, ev: 900, ed: .3, q: 1.1, d: .5, su: .3, at: .012, rl: 5200, det: .008, lf: 9, ld: .4, cr: 17000 },
  { w: 2, a: .5, b: .2, r2: 2, ix: 2.2, id: .3, i0: .5, c: 1300, ev: 1500, ed: .22, q: 1.3, d: .6, su: .4, at: .008, rl: 4800, det: .005, lf: 6, ld: .4, li: .4 },
  /* the delicate ones: a bow, felt, breath, a wire */
  { w: 2, a: 1, b: 0, ix: .5, id: .6, i0: .25, c: 2400, ev: 0, ed: 1, q: .8, d: 6, su: .8, at: .09, rl: 11000, det: .003, lf: 1.4, ld: .1, vb: 1 },
  { w: 2, a: 1, b: 0, r2: 2, ix: 1.3, id: .09, i0: .12, c: 2100, ev: 1500, ed: .25, q: .8, d: .8, su: .05, at: .004, rl: 10000, det: .002, lf: 9, ld: .15 },
  { w: 3, a: .3, b: .5, c: 1900, ev: 400, ed: .5, q: .9, d: 3, su: .65, at: .06, rl: 13000, det: .006, lf: 11, ld: .25, vb: .7 },
  { w: 1, a: .2, b: .12, c: 900, ev: 2300, ed: .18, q: 1, d: .7, su: .08, at: .002, rl: 9000, det: .004, lf: 8, ld: .2 }];
const SP = [ /* pads */
  { w: 3, a: 1.4, b: 1.3, c: 900, ev: 0, ed: 1, q: 1, d: 9, su: 1, at: .35, rl: 9000, det: .006, lf: 24, ld: .5 },
  { w: 2, a: 1, b: .3, ix: 1.4, id: 1.6, i0: .7, c: 1300, ev: 500, ed: .8, q: .9, d: 9, su: 1, at: .18, rl: 9000, det: .004, lf: 13, ld: .4, li: .6 },
  { w: 0, a: 0, b: 0, c: 420, ev: 900, ed: .7, q: 1.8, d: 9, su: 1, at: .05, rl: 6000, det: .011, lf: 3, ld: .9, ls: 1 },
  { w: 3, a: 3, b: 1.6, c: 1100, ev: 600, ed: .4, q: 1.4, d: 9, su: 1, at: .02, rl: 5000, det: .008, lf: 2, ld: .6, ls: 1, gt: 1 },
  { w: 1, a: .5, b: .36, c: 700, ev: 700, ed: .6, q: 1.2, d: 9, su: 1, at: .09, rl: 8000, det: .007, lf: 17, ld: .5, gt: 1 },
  { w: 2, a: 2.005, b: .8, ix: 2.6, id: .5, i0: .35, c: 950, ev: 1400, ed: .35, q: 1.1, d: 2.2, su: .45, at: .006, rl: 7000, det: .005, lf: 6, ld: .5, ls: 1, li: .5 },
  /* the delicate ones */
  { w: 3, a: .2, b: .6, c: 1700, ev: 0, ed: 1, q: .8, d: 9, su: 1, at: .7, rl: 9000, det: .008, lf: 37, ld: .35, fi: 1 },
  { w: 2, a: 1, b: 0, r2: 2, ix: .9, id: 1.2, i0: .3, c: 2300, ev: 500, ed: .9, q: .8, d: 3, su: .4, at: .012, rl: 9000, det: .004, lf: 19, ld: .25, li: .4, fi: 1 },
  { w: 0, a: 0, b: 0, c: 1050, ev: 0, ed: 1, q: .8, d: 9, su: 1, at: .5, rl: 9000, det: .007, lf: 29, ld: .45, fi: 1 },
  { w: 3, a: 1.1, b: .5, c: 2100, ev: 0, ed: 1, q: .8, d: 9, su: 1, at: .28, rl: 9000, det: .01, lf: 11, ld: .3, fi: 1 }];
function play(L, R, at, src, o) { /* one shot or long sample; o: rate gain pan off len atk rel lp trem rev */
  const sl = src[0], sr = src[1] || sl, rate = o.rate || 1, pan = o.pan || 0, g = o.gain == null ? 1 : o.gain, gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan);
  let pos = o.off || 0; const max = Math.min(L.length - at, o.len || Infinity, o.loop ? Infinity : ((sl.length - 2 - pos) / rate | 0)), A = o.atk || 0, B = o.rel || 0; if (max <= 0) return;
  let al = 0, ar = 0, bl = 0, br = 0; const lp = o.lp ? 1 - Math.exp(-TAU * o.lp / SR) : 0, end = sl.length - 2, X = o.loop ? Math.min(end * .2, 40000) | 0 : 0, tr = o.trem || 0;
  for (let i = 0; i < max; i++) {
    let q = o.rev ? end - pos : pos; const j = q | 0, u = q - j; let l = sl[j] + (sl[j + 1] - sl[j]) * u, r = sr[j] + (sr[j + 1] - sr[j]) * u;
    if (X && pos > end - X) { const z = (pos - end + X) / X, qq = pos - end + X, jj = qq | 0; l = l * (1 - z) + sl[jj] * z; r = r * (1 - z) + sr[jj] * z; }
    pos += rate; if (X && pos >= end) pos -= end - X;
    if (lp) { al += lp * (l - al); bl += lp * (al - bl); l = bl; ar += lp * (r - ar); br += lp * (ar - br); r = br; }
    let e = 1; if (i < A) e = i / A; if (B && i > max - B) e *= (max - i) / B; if (tr) e *= 1 - tr * (.5 + .5 * Math.sin(i * o.tf));
    L[at + i] += l * gl * e; R[at + i] += r * gr * e;
  }
}

/* ---------- writing ---------- */
const SCALE = { AEOLIAN: [0, 2, 3, 5, 7, 8, 10], PHRYGIAN: [0, 1, 3, 5, 7, 8, 10], DORIAN: [0, 2, 3, 5, 7, 9, 10], HARMONIC: [0, 2, 3, 5, 7, 8, 11], LYDIAN: [0, 2, 4, 6, 7, 9, 11], LOCRIAN: [0, 1, 3, 5, 6, 8, 10] };
const PROG = { AEOLIAN: [[0, 0, -4, -2], [0, 3, -4, -5], [0, -4, 3, -2], [0, 0, 3, -4], [0, -2, -4, -2], [0, -5, -4, 3]], PHRYGIAN: [[0, 1, 0, -2], [0, 0, 1, -4], [0, -4, 1, 0], [0, 1, 3, 1]], DORIAN: [[0, 5, 0, 3], [0, -2, 5, 0], [0, 3, -2, 5], [0, 0, 5, 5]], HARMONIC: [[0, -4, 5, -5], [0, 0, -4, -5], [0, 5, -4, -5]], LYDIAN: [[0, 2, 0, -3], [0, 0, 2, 4], [0, -3, 2, 0]], LOCRIAN: [[0, 1, 0, 1], [0, -2, 1, 0], [0, 1, 3, 1]] };
/* eight ways to walk. n: sixteenths per bar; k, s: two bars; sw: lateness of the off sixteenth. Half the songs use a written groove, the other half a new one grown from the same habits */
const WALK = {
  STAGGER: { n: 16, bpm: [106, 122], sw: .2, k: ['x..x...x..x.....x..x......x..x..', 'x.....x...x.....x..x..x.......x.', 'x..x....x.....x.x.....x..x......'], s: ['....x.......x.......x..x....x...', '....x.......x..x....x.......x...', '......x.....x.......x.....x.x...'] },
  HALF: { n: 16, bpm: [132, 148], sw: .1, k: ['x.....x.........x..x..........x.', 'x..x......x.....x......x..x.....', 'x.........x..x..x.x.............'], s: ['........x...............x.......', '........x..x............x.....x.', '........x...............x...x...'] },
  RUSH: { n: 16, bpm: [160, 174], sw: .04, k: ['x.x.......x.....x.x.......x..x..', 'x..x......x.....x.........xx....', 'x.....x...x.....x.x....x..x.....'], s: ['....x..x.x..x.......x..x.x..x...', '....x..x....x..x....x..x..x.x...', '....x.......x..x..x.x..x....x..x'] },
  LIMP: { n: 16, bpm: [108, 124], sw: .14, k: ['x....x....x....x....x....x....x.', 'x..x..x.......x.x..x..x.........', 'x......x...x....x......x.x......'], s: ['....x.......x.......x.......x..x', '.....x....x.........x.....x.....', '....x....x..x.......x....x..x...'] },
  SEVEN: { n: 14, bpm: [116, 138], sw: .08, k: ['x.....x.x.....x..x....x.....', 'x..x....x.....x.....x...x.x.', 'x...x.....x...x...x.....x..x'], s: ['....x.....x.......x.....x..x', '....x.......x.....x...x.....', '..........x.......x.......x.'] },
  DUB: { n: 16, bpm: [72, 84], sw: .24, k: ['x.........x.....x......x........', 'x......x........x.........x..x..', 'x...............x..x......x.....'], s: ['........x...............x......x', '........x..........x....x.......', '....x.......x.......x.......x...'] },
  FOOT: { n: 16, bpm: [150, 160], sw: .03, k: ['x..x..x..x..x..xx..x..x...x.x...', 'x..x..x...x.x...x..x..x..x..x.x.', 'x.x...x..x..x...x..x..x.........'], s: ['............x...............x...', '......x.....x.........x.....x...', '............x...........x...x...'] },
  TRIAD: { n: 12, bpm: [110, 130], sw: .1, k: ['x.....x..x..x.......x...', 'x..x....x...x.....x..x..', 'x....x......x..x......x.'], s: ['....x.....x.....x.....x.', '......x...........x..x..', '....x...x.......x.......'] },
};
/* six rooms: the same notes, produced by someone else */
const ROOM = { BOOTH: { rv: .55, dec: .74, damp: .42, drive: .18, top: 12500, duck: 1, wow: 0 }, HALL: { rv: 1.5, dec: .885, damp: .26, drive: .12, top: 10500, duck: 1.15, wow: 0 }, TAPE: { rv: 1, dec: .82, damp: .24, drive: .34, top: 7600, duck: .8, wow: 34 }, STEEL: { rv: 1.15, dec: .85, damp: .55, drive: .26, top: 12000, duck: 1, wow: 0 }, DUST: { rv: .8, dec: .8, damp: .3, drive: .42, top: 8800, duck: 1.3, wow: 14 }, CLOSE: { rv: .3, dec: .7, damp: .5, drive: .1, top: 13500, duck: .7, wow: 0 } };
/* K S T B Ba L P D */
const WHO = { BOOT: '00100011', LOAD: '10101011', DRIFT: '00000111', RUN: '11111011', RETRY: '11101111', OVERRUN: '11111111', SWAP: '11011111', FAULT: '00000111', LEAK: '10011111', STALL: '01001011', HALT: '00000011', ABORT: '11111101' };
const EN = { BOOT: .2, LOAD: .45, DRIFT: .3, RUN: .74, RETRY: .64, OVERRUN: 1, SWAP: .82, FAULT: .28, LEAK: .42, STALL: .38, HALT: .15, ABORT: .9 };
/* two words: 79 by 83, both prime, so counting up runs through 6557 titles before one comes back */
const NA = 'STALE SIGNAL ZERO TRIPLE SALTED FERAL EMPTY SHADOW HALF WARM CARBON PIXEL STATIC PACKET RAW GLOBAL SILENT FLAT STEEL STRAY GHOST FALSE COLD LUNAR DROWNED IRON HARD ROOT BURNT SOFT SECTOR BLACK TORN NATIVE GLASS BROKEN LAST MIRROR BINARY LAZY DOUBLE HEX MEMORY NAKED TIDAL DEEP WINTER COPPER LOST GREEDY IDLE HOLLOW DIRTY LOCAL SPLIT DEAD VELVET ACID SOLAR KERNEL FROZEN LEAKY WHITE FATAL REMOTE NEON NIGHT FIRST ROGUE RUSTED PAPER NULL BLIND CACHE PHANTOM WILD SALT NEEDLE LOOSE'.split(' '), NB = 'LOOP THREAD RETRY PULSE TIMEOUT DUMP PATCH ECHO MUTEX BRIDGE VALVE GARDEN ARCADE HARBOUR CHECKSUM NOISE HEAP SPINE LATCH MOTEL TEETH PANIC OVERFLOW LUNG NERVE REGISTER HALO RELAY FUSE RACE PIPE SESSION TOWER ABORT TOKEN MERGE BONES TEMPLE TRACE DIFF REBOOT CATHEDRAL FAULT UNDERRUN JITTER OPCODE CLOCK ORBIT HANDSHAKE OFFSET INODE CRASH CURSOR TRAP FORK HANDS BRANCH HALT POINTER SOCKET LOCK EXCEPTION PROTOCOL COMMIT SKIN SYNTAX LEAK GATE TUNNEL BUFFER QUEUE TURBINE ENGINE RETURN STACK VECTOR PISTON MACHINE DRIFT DAEMON WITNESS TONGUE PARITY'.split(' ');
const title = n => { const a = NA[n % 79] + ' ' + NB[n % 83], k = hash(n, 79) % 10; if (k > 2) return a; const [x, y] = ['O0', 'E3', 'I1'][k], i = a.indexOf(x, 1); return i < 0 ? a : a.slice(0, i) + y + a.slice(i + 1); };
const PADS = [['pad5sus', 'pad5b2'], ['pad1m', 'pad1m'], ['pad9m', 'pad9m'], ['pad2sus', 'pad2five'], ['strm', 'strfive'], ['pad4m', 'pad4five'], ['pad3m', 'pad3m'], ['trem', 'trem'], ['pad10sus', 'pad10sus'], ['pad0m', 'pad0five']];
const DRONES = ['pad8five', 'pad6five', 'pad7b2', 'pad0five'];
const OLD = [10, 10, 10, 8, 9, 9, 14, 8], NS = [38, 40, 49, 8, 19, 29, 32, 11]; /* KICK, SNARE and TICK from 10 on are recorded hits; LEAD 9-16, PAD 14-21 and DRONE 8-10 are instruments recorded note by note: Surge XT and VSCO 2 CE */
const ROLE = { ARP: [9, 10, 12, 14, 15, 16], STAB: [9, 11, 12, 16], MOTIF: [9, 11, 13, 14, 16, 10] }; /* sounds per voice. PAD 10-13 and DRONE 4-7 are synthesised */
const TRIM = [[0.47,0.4,0.46,0.37,0.42,0.31,0.54,0.35,0.33,0.62,0.38,0.31,0.28,0.2,0.2,0.34,0.32,0.41,0.56,0.2,0.21,0.62,0.37,0.36,0.34,0.35,0.64,0.53,0.5,0.42,0.38,0.56,0.39,0.25,0.58,0.64,0.22,0.24],[1.18,1.03,1.11,0.98,1.05,0.77,1.32,0.67,1.38,1.37,1.1,0.68,0.54,0.53,0.95,1.09,0.97,1.04,0.88,1.19,0.64,0.61,0.97,0.73,1.65,1.62,1.4,1.17,1.83,2.27,1.37,1.78,0.84,1.66,0.68,1.53,2.0,1.94,0.57,0.63],[1.82,1.47,2.43,1.69,2.01,1.14,2.33,1.79,1.75,2.07,1.63,1.02,1.6,1.86,1.6,2.28,0.98,1.16,1.57,2.02,0.74,0.87,0.68,1.89,1.45,2.05,1.24,1.14,3.17,1.58,1.03,3.59,1.6,0.92,2.32,1.45,1.08,2.16,1.35,0.85,1.94,1.18,1.13,2.33,1.29,1.54,1.74,1.01,0.56],[1.43,1.48,1.88,1.95,2.33,1.96,2.03,1.69],[0.53,0.7,0.64,0.34,0.43,0.38,0.64,0.42,0.53,0.41,0.43,0.39,0.46,0.39,0.33,0.41,0.41,0.45,0.35],[1.2,0.67,0.64,0.52,0.7,1.25,0.65,0.85,0.72,2.43,2.04,1.91,2.45,2.5,2.2,1.82,2.16,0.89,1.09,1.19,0.86,1.12,0.88,1.11,0.74,0.62,0.7,0.76,0.73],[1.54,1.52,0.86,0.83,1.05,0.89,1.07,1.15,0.95,1.13,0.52,0.43,0.49,0.35,1.36,1.34,0.79,1.67,1.15,1.34,1.09,1.32,0.39,0.31,0.33,0.47,0.37,0.38,0.27,0.25,0.25,0.25],[0.8,0.78,0.98,1,0.27,0.28,0.28,0.26,0.42,1.3,0.5]]; /* level of each sound, measured (calib.js) */
const LEADS = ['MOTIF', 'ARP', 'STAB', 'CALL', 'MOTIF B'];

function grow(r, list, n, lo, hi) { /* a new pattern with the habits of the written ones */
  if (r() < .45) return pick(r, list); const N = n * 2, w = Array.from({ length: N }, (_, i) => list.reduce((a, p) => a + (p[i] === 'x' ? 1 : 0), 0) / list.length); let out, c;
  for (let t = 0; t < 40; t++) { out = ''; c = 0; for (let i = 0; i < N; i++) { const must = list.every(p => p[i] === 'x'), two = out.endsWith('xx'), q = must || !two && r() < w[i] * .75 + w[(i + n) % N] * .2 + (i % 2 ? .02 : .05); out += q ? 'x' : '.'; c += q; } if (c >= lo && c <= hi) return out; } return pick(r, list);
}
function phrase(r, N) { const mot = []; let s = pick(r, [0, 0, 2, 3]), dg = pick(r, [0, 2, 4, 7]); const gaps = pick(r, [[2, 3, 3, 4, 5, 6, 8], [1, 2, 2, 3, 6], [3, 3, 3, 4, 6], [4, 6, 8, 10]]); while (s < N - 2) { mot.push([s, dg, pick(r, [1, 2, 2, 3, 5])]); s += pick(r, gaps); dg = clamp(dg + pick(r, [-3, -2, -1, -1, 1, 1, 2, 4]), -2, 9); } return mot; }
function bassline(r, kp, n, role) { const out = [], N = n * 2; for (let i = 0; i < N; i++) { const k = kp[i] === 'x';
  if (role === 'PULSE') { if (i % 2 === 0 && r() < .86) out.push([i, r() < .75 ? 0 : pick(r, [7, 4, 2]), 1.4]); } else if (role === 'LONG') { if (i % n === 0) out.push([i, 0, n * .7]); else if (i % n === n - 4 && r() < .7) out.push([i, pick(r, [4, 6, 2, 7]), 3]); } else if (role === 'OFF') { if (!k && i % 4 === 2 || i === 0) out.push([i, pick(r, [0, 0, 7, 4]), 1.6]); }
  else { const on = k ? .55 : i % 4 === 2 ? .34 : i % 2 ? .1 : .2; if (r() < on || i === 0) out.push([i, i % n === 0 ? 0 : pick(r, [0, 0, 0, 7, 12, 4, 2, 6]), pick(r, [1, 1, 2, 2, 3])]); } } return out; }
function form(r, secs, wk) { /* an arc, never the same one: way in, climb, fall, peak, way out. Lengths aim at seconds, not at bars */
  const L = (s, m = 4) => Math.max(m, Math.round(s / secs / 4) * 4), f = []; const way = r();
  if (way < .4) f.push(['BOOT', L(11)], ['LOAD', L(16)]); else if (way < .62) f.push(['DRIFT', L(20)], ['LOAD', L(13)]); else if (way < .84) f.push(['LOAD', L(18)]); else f.push(['BOOT', L(15)]);
  f.push(['RUN', L(26 + r() * 12)]); f.push([pick(r, ['FAULT', 'LEAK', 'STALL', 'DRIFT']), L(14 + r() * 6)]); f.push([pick(r, ['RETRY', 'SWAP', 'RUN']), L(18 + r() * 12)]);
  if (r() < .5) { f.push(['OVERRUN', L(28)]); f.push([pick(r, ['FAULT', 'STALL', 'LEAK']), L(10)]); f.push([r() < .5 ? 'SWAP' : 'OVERRUN', L(24)]); } else { if (r() < .5) f.push(['FAULT', L(8)]); f.push(['OVERRUN', L(36 + r() * 12)]); }
  f.push(r() < .22 ? ['ABORT', 4] : ['HALT', L(10)]); return f;
}
function pace(song, bpm) { song.bpm = bpm; song.step = Math.round(SR * 15 / bpm); song.bar = song.step * song.n; }
function compose(seed, prev) {
  const r = rng(hash(seed, 77)); let wk = pick(r, Object.keys(WALK)); if (prev) for (let i = 0; i < 9 && (wk === prev.walk || wk === prev.walk2); i++) wk = pick(r, Object.keys(WALK));
  const W = WALK[wk], n = W.n, bpm = W.bpm[0] + r() * (W.bpm[1] - W.bpm[0]) | 0; let room = pick(r, Object.keys(ROOM)); if (prev && room === prev.room) room = pick(r, Object.keys(ROOM));
  const mode = pick(r, ['AEOLIAN', 'AEOLIAN', 'PHRYGIAN', 'DORIAN', 'DORIAN', 'HARMONIC', 'LYDIAN', 'LOCRIAN']); let root = 31 + (r() * 12 | 0); if (prev && root === prev.root) root = 31 + (root - 31 + 5) % 12;
  const sc = SCALE[mode], kp = grow(r, W.k, n, 4, 12), sp = grow(r, W.s, n, 2, 8), kp2 = grow(r, W.k, n, 3, 12), sp2 = grow(r, W.s, n, 2, 8), role = pick(r, ['RIFF', 'RIFF', 'PULSE', 'LONG', 'OFF']);
  const N = n * 2, map = Array.from({ length: N }, (_, i) => r() < .5 ? i : r() * N / 2 * 2 | 0), sections = form(r, n * 15 / bpm, wk).map(([name, bars], i) => { const who = [...WHO[name]].map(Number); if (name === 'RUN' || name === 'RETRY' || name === 'SWAP') { if (r() < .35) who[5] ^= 1; if (r() < .3) who[3] ^= 1; } if (name === 'LOAD' && r() < .4) { who[0] = 0; who[1] = 1; }
    return { name, bars, energy: EN[name] * (.94 + r() * .06), dens: .3 + r() * .45, err: clamp([.5, .32, .55, .85, .25][r() * 5 | 0] * (name === 'FAULT' ? 1.5 : 1), 0, 1), who, take: hash(seed, i, name.length), grv: name === 'SWAP' || name === 'LEAK' ? 1 : 0, lead: name === 'DRIFT' ? pick(r, [1, 0, 3]) : r() * 5 | 0, key: 0 }; });
  const pk = sections.map((s, i) => s.energy > .75 ? i : -1).filter(i => i >= 0); if (pk.length > 1) { const d = pick(r, [0, 0, 2, 3, -2, 5]); for (let i = pk[pk.length - 1]; i < sections.length; i++) sections[i].key = d; }
  const song = { v: 2, seed, walk: wk, walk2: prev ? prev.walk : '', n, room, mode, sc, prog: pick(r, PROG[mode]), prog2: pick(r, PROG[mode]), root, mot: phrase(r, N), mot2: phrase(r, N), kp, sp, kp2, sp2, role, bass: bassline(r, kp, n, role), bass2: bassline(r, kp2, n, pick(r, ['RIFF', 'PULSE', 'LONG', 'OFF'])), map, sections, sw: W.sw * (.8 + r() * .5), poly: pick(r, [3, 5, 7, 9, 11, 13]), tpat: Array.from({ length: 13 }, () => r()), arp: pick(r, [[0, 2, 4, 7], [0, 4, 2, 6, 7], [0, 7, 4], [7, 4, 2, 0, 2, 4], [0, 2, 4, 6, 8, 6]]), stab: grow(r, ['..x..x....x..x....x..x.......x..'.slice(0, N), '...x..x......x.....x..x.........'.slice(0, N), 'x.....x...x.......x.....x...x...'.slice(0, N)], n, 3, 9),
    sound: OLD.map(k => r() * k | 0), et: [r() * 1e9 | 0, r() * 1e9 | 0, r() * 1e9 | 0], name: 'UNH-' + (seed % 1000 + '').padStart(3, '0') + ' 0X' + bpm.toString(16).toUpperCase() + ' · ' + (r(), title(hash(seed, 83) % 6557)) };
  /* the first engine, the one that had it: machine voices, hard grooves, the error in charge. Only the pretty songs (one in eight) take the long road below.
     What it keeps from the long road: the recorded instruments, the three families of drums, a bass that never beats its kick, slow songs with fast hands, more faults at the peak, and the effects */
  if (!(rng(hash(seed, 1701))() < .2 && ['LIMP', 'HALF', 'SEVEN'].includes(wk))) { const z = rng(hash(seed, 3001)), A = song.sound, pk = sections.find(x => x.name === 'OVERRUN') || sections[1], ro = LEADS[pk.lead]; song.a = 1; song.bmax = .78; song.blift = 1.7; /* the bass is brought to its place under the kick, up as well as down */
    if (z() < .55) A[5] = pick(z, ROLE[ro] || ROLE.MOTIF); if (z() < .55) A[6] = 14 + (z() * 8 | 0); if (z() < .4) A[7] = 8 + (z() * 3 | 0);
    const d = z(); if (d < .5) { const m = z() * 8 | 0, K = [v => 22 + m * 2 + v, v => 24 + m * 2 + v, v => 25 + m * 3 + v], a = z() < .7 ? 0 : 1, b = z() < .62 ? 0 : 1; A[0] = K[0](a); A[1] = K[1](b); A[2] = K[2](0); song.mq = m + 1; song.kits = [[K[0](1 - a), K[1](1 - b), K[2](0)], [A[0], K[1](1 - b), K[2](2)], K[2](1)];
      song.lock = Array.from({ length: 8 }, (_, i) => { const v = i < 1 ? 0 : i < 4 ? 1 : 2, w = z(); return { v, at: z() * n * 2 | 0, r: pick(z, v ? [.5, .67, .75, 1.33, 1.5, 2] : [.84, 1.19, 1.5]), d: w < .4 ? .25 + z() * .5 : 1, f: z() < .4 ? 900 + z() * 3000 : 0, c: z() < .45 ? 1 : 0 }; }); }
    else if (d < .78) for (const v of [0, 1, 2]) A[v] = 10 + (z() * (MQ[v] - 10) | 0);
    const md = sections.map((x, i) => x.energy > .5 && x.name !== 'OVERRUN' ? i : -1).filter(i => i >= 0); song.sing = sections.map(() => 1); if (md.length) song.sing[md[z() * md.length | 0]] = 0;
    /* now and then a guest from the synth box: one voice, at most two, so the recorded band is never covered */
    { const g = rng(hash(seed, 3002)), lk = m => Array.from({ length: m }, (_, i) => ({ at: g() * n * 2 | 0, c: pick(g, [.45, .7, 1.6, 2.4, 3.2]), i: pick(g, [.3, .6, 1.4, 1.9]), d: pick(g, [.35, .6, 1.5, 2.6]), q: pick(g, [1, 1.3, 1.8]), o: g() < .22 ? 12 : 0, s: i + 1 + (seed % 97) })), w = g(), G = w < .12 ? [5] : w < .2 ? [6] : w < .3 ? [4] : w < .35 ? [4, 5] : [];
      for (const v of G) A[v] = v === 4 ? 9 + (g() * 6 | 0) : v === 5 ? 17 + (g() * 8 | 0) : 22 + (g() * 6 | 0);
      if (G.length) { song.lb = lk(6); song.ll = lk(9); song.gate = grow(g, ['x.xx.x.xx.x.xx.x'.repeat(2).slice(0, n * 2), 'x..x..x.x..x.xx.'.repeat(2).slice(0, n * 2), 'xx.x.xx.x.xx.x.x'.repeat(2).slice(0, n * 2)], n, 9, 24); } }
    song.bite = song.mq ? 1 : A[0] > 9 ? 1.15 : .45; /* the newer kits are darker than the first ones: this gives them their teeth back */
    if (bpm < 112) song.dt = bpm < 90 ? 1 : .75; const f = fxPick(seed); if (f) song.fx = f; pace(song, bpm); return song; }
  const q = rng(hash(seed, 501)); song.v = 3;
  /* who plays it: half the time, one of the recorded instruments, chosen for what it has to play */
  { const pk = sections.find(x => x.name === 'OVERRUN') || sections[1], ro = LEADS[pk.lead]; if (q() < .55) song.sound[5] = pick(q, ROLE[ro] || ROLE.MOTIF); if (q() < .55) song.sound[6] = 14 + (q() * 8 | 0); if (q() < .4) song.sound[7] = 8 + (q() * 3 | 0); }
  do song.sound2 = pick(q, [0, 2, 3, 5, 6, 8, 9, 10, 13, 14, 16]); while (song.sound2 === song.sound[5]); /* who answers at the peak */
  /* the drums: a song takes one machine. Its second kick, its clap and its percussion play where the song changes the subject.
     And, like in a good box, a step can lock its own pitch, length, filter and grain: eight locks per song, written once, so the ear learns them */
  { const z = rng(hash(seed, 733)), A = song.sound, pz = rng(hash(seed, 1701))() < .27 && ['LIMP', 'HALF', 'SEVEN'].includes(wk), m0 = z() * 9 | 0, mq = pz && m0 !== 6 && m0 !== 7 ? 6 + (hash(seed, 1702) & 1) : m0, K = [v => 22 + (mq - 1) * 2 + v, v => 24 + (mq - 1) * 2 + v, v => 25 + (mq - 1) * 3 + v];
    if (mq) { const a = z() < .7 ? 0 : 1, b = z() < .62 ? 0 : 1; A[0] = K[0](a); A[1] = K[1](b); A[2] = K[2](0); song.kits = [[K[0](1 - a), K[1](1 - b), K[2](0)], [A[0], K[1](1 - b), K[2](2)], K[2](1)]; }
    else { const one = (v, no) => { let k; do k = z() < .5 ? 10 + (z() * (MQ[v] - 10) | 0) : z() * 10 | 0; while (no.includes(k)); return k; }, s2 = one(1, [A[1]]); song.kits = [[one(0, [A[0]]), s2, one(2, [A[2]])], [A[0], one(1, [A[1], s2]), 17 + (z() * 8 | 0)], 35]; }
    song.lock = Array.from({ length: 8 }, (_, i) => { const v = i < 1 ? 0 : i < 4 ? 1 : 2, w = z(); return { v, at: z() * n * 2 | 0, r: pick(z, v ? [.5, .67, .75, 1.33, 1.5, 2] : [.84, 1.19, 1.5]), d: w < .4 ? .25 + z() * .5 : 1, f: z() < .4 ? 900 + z() * 3000 : 0, c: z() < .45 ? 1 : 0 }; });
    song.mq = mq; song.v = 5; }
  /* the synths: most songs take them from the box. Bass and lead have their own locks; a pad may open and close with the beat */
  { const z = rng(hash(seed, 911)), A = song.sound, lk = m => Array.from({ length: m }, (_, i) => ({ at: z() * n * 2 | 0, c: pick(z, [.45, .7, 1.6, 2.4, 3.2]), i: pick(z, [.3, .6, 1.4, 1.9]), d: pick(z, [.35, .6, 1.5, 2.6]), q: pick(z, [1, 1.3, 1.8]), o: z() < .22 ? 12 : 0, s: i + 1 + (seed % 97) }));
    if (z() < .75) A[4] = 9 + (z() * 6 | 0); if (z() < .7) A[5] = 17 + (z() * 8 | 0); if (z() < .6) A[6] = 22 + (z() * 6 | 0); if (z() < .5) { do song.sound2 = 17 + (z() * 8 | 0); while (song.sound2 === A[5]); }
    { const z2 = rng(hash(seed, 1201)), pk = sections.map((x, i) => x.name === 'OVERRUN' ? i : -1).filter(i => i >= 0), cm = sections.map((x, i) => x.energy < .5 && !['BOOT', 'LOAD', 'HALT'].includes(x.name) ? i : -1).filter(i => i >= 0);
      song.sing = sections.map(() => 0); for (const i of pk) song.sing[i] = 1; if (!pk.length) song.sing[1] = 1; { const md = sections.map((x, i) => ['RUN', 'RETRY', 'SWAP'].includes(x.name) ? i : -1).filter(i => i >= 0); if (md.length) song.sing[md[z2() * md.length | 0]] = 1; } if (cm.length) song.sing[cm[z2() * cm.length | 0]] = 1; } /* where the melody is allowed */
    { const z3 = rng(hash(seed, 1303)); if (z3() < .15) A[4] = 15 + (z3() * 4 | 0); song.bmax = .84; } /* a heavy bass is an event, not the rule; and no bass is louder than its kick */
    song.lb = lk(6); song.ll = lk(9); song.gate = grow(z, ['x.xx.x.xx.x.xx.x'.repeat(2).slice(0, n * 2), 'x..x..x.x..x.xx.'.repeat(2).slice(0, n * 2), 'xx.x.xx.x.xx.x.x'.repeat(2).slice(0, n * 2)], n, 9, 24); }
  /* one song in ten is a pretty one: wide dorian chords that barely move, a glimmer of keys, a small dry kit */
  { const z = rng(hash(seed, 1701)); if (z() < .27 && ['LIMP', 'HALF', 'SEVEN'].includes(wk)) { song.mode = 'DORIAN'; song.sc = SCALE[song.mode];
    song.prog = pick(z, { AEOLIAN: [[0, -4, 3, -2], [-4, -2, 0, 3], [5, -2, 3, -4], [0, 3, -2, 5]], DORIAN: [[0, 5, 3, -2], [3, -2, 0, 5], [0, -2, 3, 5]], LYDIAN: [[0, 2, -3, -5], [-3, -5, 0, 2], [0, -5, -3, 2]] }[song.mode]); song.prog2 = song.prog;
    const fig = pick(z, [[[0, 2], [3, 3], [5, 4]], [[2, 1], [4, 3], [7, 2], [10, 4]], [[0, 4], [6, 3], [8, 2]], [[4, 2], [6, 1], [7, 3]], [[0, 1], [2, 2], [8, 4]]]), ans = pick(z, [[[4, 4], [10, 2]], [[6, 3]], [[0, 3], [3, 2]], [[8, 4], [12, 2]]]), T = [];
    for (const b of [0, 2, 4, 5]) { const cd = inKey(song, song.prog[b >> 1]); (b === 0 || b === 4 ? fig : b === 2 ? ans : [[z() < .5 ? 4 : 6, 2]]).forEach(([q, d], i) => T.push([b, Math.round(q * n / 16), cd + (b === 5 ? 9 : d), (i === 0 ? 5 : 8) * n / 16])); } /* a glimmer of keys taken from the chord, and then air */
    let base = song.root; while (base < 53) base += 12; song.pret = { T, base, lead: pick(z, [26, 26, 28, 27]), pad: pick(z, [0, 2, 3, 1]) }; song.bmax = .72; for (const x of sections) x.err = Math.max(x.err, .5); /* pretty, and it breaks like the rest */ if (song.sound[4] > 14) song.sound[4] = 9 + (z() * 6 | 0); if (song.sound[4] !== 12 && hash(seed, 1703) % 10 < 7) song.sound[4] = 12; /* small resonant box, dorian light, a bass that speaks little */ } }
  pace(song, bpm); { const q = fxPick(seed); if (q) song.fx = q; } return song;
}
/* it writes twelve in the same style and shows one. What counts: a groove with air, a kick and a snare that do not step on each other, a bass that moves, a climb you can hear */
function worth(song) {
  let sc = 0; const per = song.sections.map((s, k) => { const a = song.sections.slice(0, k).reduce((x, y) => x + y.bars, 0), b = Math.min(s.bars - 1, s.bars >> 1), c = [0, 0, 0, 0, 0, 0, 0, 0]; for (const q of [b, b + 1 < s.bars ? b + 1 : b]) for (const e of barEvents(song, a + q).ev) if ((e.g || 1) > .3) c[e.v]++; return c.map(x => x / 2 * 16 / song.n); });
  const pk = per[song.sections.findIndex(s => s.name === 'OVERRUN')] || per[1], run = per[song.sections.findIndex(s => s.name === 'RUN')] || per[1], near = (x, a, b, w) => x < a ? (x - a) * w : x > b ? (b - x) * w : 0, all = c => c.reduce((a, x) => a + x, 0), fast = song.bpm > 145 ? .8 : 1;
  sc += near(run[0], 2, 6 * fast, .8) + near(run[1], 1, 4, .7) + near(run[4], 2, 8, .35) + near(pk[5], 3, 13, .25) + near(all(pk), 26, 58, .07);
  let cl = 0, off = 0, k = 0; for (let i = 0; i < song.kp.length; i++) { if (song.kp[i] === 'x') { k++; if (song.sp[i] === 'x') cl++; if (i % 4) off++; } } sc -= cl * .9; sc += near(off / k, .35, .75, 4); if (song.kp[0] !== 'x') sc -= 1;
  const bs = new Set(song.bass.map(x => x[1])).size; sc += near(bs, 2, 5, .8); const low = Math.min(...per.map(all)); sc += near(all(pk) / (low + 1), 2.5, 20, .8);
  sc += near(new Set(song.prog).size, 3, 4, .7) + near(song.mot.length, 4, 9, .4); const len = total(song) * song.bar / SR; return sc + near(len, 140, 215, .04);
}
/* no slow songs: Toni finds them flat. And when the draw is not a fast one, four times in ten it draws again */
function best(seed, prev, n = 12) { let b = compose(seed, prev); for (let k = 1; k < 60 && (b.bpm < 105 || (k === 1 && b.bpm < 148 && hash(seed, 4001) % 10 < 4)); k++) b = compose(hash(seed, k + 500) % 1e9, prev); let bs = worth(b), got = 1; const wk = b.walk; for (let k = 1; k < 160 && got < n; k++) { const s = compose(hash(seed, k) % 1e9, prev); if (s.walk !== wk) continue; got++; const w = worth(s); if (w > bs) { bs = w; b = s; } } return b; }
const total = song => song.sections.reduce((a, s) => a + s.bars, 0);
function where(song, i) { let a = 0; for (let k = 0; k < song.sections.length; k++) { const n = song.sections[k].bars; if (i < a + n) return { k, sec: song.sections[k], j: i - a, start: a }; a += n; } return null; }
const deg = (song, d) => { const n = 7, o = Math.floor(d / n); return song.sc[((d % n) + n) % n] + 12 * o; };
const inKey = (song, ch) => { let b = 0, e = 99; for (let d = -7; d < 8; d++) { const q = Math.abs(deg(song, d) - ch); if (q < e) { e = q; b = d; } } return b; };

const calmDown = (song, ch, d) => { const cq = inKey(song, ch), rub = x => [0, 2, 4].some(t => (((deg(song, x) - deg(song, cq + t)) % 12) + 12) % 12 === 1); return [0, -1, 1, -2, 2].map(k => d + k).find(x => !rub(x)) ?? d; };
function barEvents(song, i) {
  const w = where(song, i); if (!w) return null; const { sec, j } = w, n = song.n, E = sec.energy, D = sec.dens, B = sec.bars, r = rng(hash(song.seed, sec.take, j)), r4 = rng(hash(song.seed, sec.take, j >> 2, 9)), rs = rng(hash(sec.take, 21));
  const ev = [], half = j & 1, last = j === B - 1, turn = j % 4 === 3, prog = j / B, add = (v, s, o) => { if (s < n) ev.push(Object.assign({ v, s }, o)); }, sw = (s, k) => s + (s % 2 ? song.sw * k : 0), nx = song.sections[w.k + 1], climb = nx && nx.energy > E + .15, pv = song.sections[w.k - 1];
  const g2 = sec.grv, kp = g2 ? song.kp2 : song.kp, sp = g2 ? song.sp2 : song.sp, bl = g2 ? song.bass2 : song.bass, root = song.root + (sec.key || 0);
  const calm = E < .35, ch = (calm || g2 ? song.prog2 : song.prog)[(j >> 1) % 4], on = sec.who.slice(), thin = calm;
  /* a section grows: one or two voices wait, then arrive on the four; some bars hold their breath */
  if (B >= 8 && !calm) { const wait = [3, 5, 6, 2, 4].filter(v => on[v]).map(v => [rs(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, E > .9 ? 1 : 2); wait.forEach((v, q) => { if (j < 4 * (q + 1) && j < B / 2) on[v] = 0; }); const hole = [0, 1, 3, 4][rs() * 4 | 0]; if (B >= 16 && j === (B >> 1) - 1) { on[0] = on[4] = 0; } if (B >= 12 && j >= B - 4 && !climb) on[hole] = 0; }
  if (song.sing && on[5] && !(song.sing[w.k] && (j & 3) < (w.k & 1 || sec.name === 'OVERRUN' ? 3 : 2) + (sec.name === 'OVERRUN' && j >= 8 && j < 12 ? 1 : 0))) on[5] = 0; /* it says it in two bars and leaves two for the drums */
  const late = !song.sing && song.v > 2 && E > .88 && sec.name === 'OVERRUN' && j >= Math.min(8, B >> 1); if (song.v > 2 && sec.name === 'HALT') on[5] = 2; /* the end remembers the theme */
  if (climb && last) { on[0] = 0; on[4] = 0; }
  if (climb && j === B - 2 && B > 4) add(7, 0, { fx: 1, d: n * 2, g: .6 + E * .3 }); /* the air goes up */
  if (j === 0 && pv && E > pv.energy + .2) add(7, 0, { fx: 2, d: n, g: .9 }); if (j === 0 && pv && E < pv.energy - .3) add(7, 0, { fx: 3, d: n, g: .7 });
  let edits = turn ? (song.bite ? 3 : 2) : r() < .3 + E * (song.bite ? .55 : .3) ? 1 : 0;
  const hit = (v, s, g, p, can) => {
    if (can && edits > 0 && r() < .3 + (turn && s > n * .6 ? .4 : 0)) { edits--; const c = pick(r, [3, 4, 5, 6, 8]), L = pick(r, [1, 1.5, 2, 2]), kind = r(), dir = pick(r, [-1, 1, 1]) * (.02 + r() * .07);
      for (let q = 0; q < c; q++) { const at = kind < .2 ? L * (q / c) ** .6 : kind < .35 ? L * (q / c) ** 1.6 : q * L / c; add(v, s + at, { g: g * (.5 + .5 * (dir > 0 ? (q + 1) / c : 1 - q / c)), r: p * (1 + dir * q), cut: L / c * 1.4 }); } return; }
    add(v, s, { g, r: p });
  };
  const stall = sec.name === 'STALL', H = n * half;
  if (on[0]) for (let s = 0; s < n; s++) { const x = kp[s + H] === 'x'; let q = x; if (x && s && r4() < .1) q = false; if (!x && s > 5 && s % 2 === 0 && turn && r() < .09 + D * .14) q = true; if (last && s > n * .7 && E < .9) q = false; if (q) hit(0, sw(s, .3), s % 8 ? .86 : 1, 1, s > n / 2); }
  if (on[1]) for (let s = 0; s < n; s++) { const x = sp[s + H] === 'x'; if (x && !(stall && s < n / 2)) hit(1, sw(s, .5), 1, 1, s > n * .55 || turn); else if (!stall && r() < .04 + D * .18 && s % 4 !== 0) add(1, sw(s, 1), { g: .14 + r() * .16, r: 1.12, cut: 1 }); }
  if (on[1] && climb && last) for (let q = 0; q < 12; q++) add(1, n * .5 + n * .5 * (1 - (1 - q / 12) ** 1.5), { g: .25 + q * .05, r: 1 + q * .015, cut: .7 });
  if (on[2]) { const P = song.poly; for (let s = 0; s < n; s++) { const c = song.tpat[(s + j % 4 * n) % P], need = .66 - D * .5 - E * .14; if (c > need) hit(2, sw(s, 1), (s % 4 === 2 ? .85 : .42 + .35 * c), c > .8 ? 1.18 : 1, c > .9); }
    if (half && r4() < .7) { const t = pick(r4, [3, 4, 6]); for (let q = 0; q < t; q++) add(2, n - 1 + q / t, { g: .25 + q * .1, r: 1.05, cut: .3 }); } }
  if (on[3]) { const rot = (j >> 2) * 3; for (let s = 0; s < n; s++) { if (r4() < .2 - D * .12) continue; let m = song.map[(s + H + rot) % (n * 2)]; if (turn && r() < .35) m = r() * n * 2 | 0; const rev = turn && r() < .12; add(3, s, { g: .7 + .3 * (s % 2 === 0), slice: m, rev, pan: s % 2 ? .3 : -.3, r: turn && s > n - 5 ? 1 - (s - n + 5) * .05 : 1 }); } }
  const low = x => { while (x > root + 15) x -= 12; while (x < 28) x += 12; return x; };
  if (on[4]) { let pf = null; for (const [s0, d, l] of bl) { if (s0 < H || s0 >= H + n) continue; const s = s0 - H; if (s && r4() < .12) continue; let dd = d; if (turn && s > n / 2) dd = pick(r, [d, d + 7, d - 3, d + 2]); const nn = low(root + ch + (d === 12 ? 12 : deg(song, dd)));
      add(4, sw(s, .6), { n: nn, d: Math.min(l, n - s) * .92, g: s % 8 ? .84 : 1, from: pf || nn, b: clamp(E * .45 + prog * .35 + (r() - .5) * .3, 0, 1) }); pf = nn; }
    if (turn && r() < .5) { const nn = low(root + ch + 12), c = pick(r, [4, 6, 8]), dn = pick(r, [1, 1, 0, 2]); for (let q = 0; q < c; q++) add(4, n - 2 + q * 2 / c, { n: nn - q * dn, d: 1.7 / c, g: .7, from: nn, b: .7 }); } }
  if (song.pret && song.sing[w.k] && sec.who[5] && sec.name !== 'HALT') { on[5] = 0; const P = song.pret, b = j & 7; if (!(climb && last) && !(B > 12 && j >= 8 && j < 12)) for (const [q, s, d0, l] of P.T) { if (q !== b || (j >> 3 & 1 && q === 5)) continue; const cq = inKey(song, ch), rub = x => [2, 4, 6, 8].some(t => (((deg(song, x) - deg(song, cq + t)) % 12) + 12) % 12 === 1), rest = x => l < 3 || !rub(x), d = [0, -1, 1, -2, 2].map(k => d0 + k).find(rest) ?? d0; /* a long note never rubs against the chord */ let m = P.base + (sec.key || 0) + deg(song, d); while (m > 86) m -= 12; add(5, s, { n: m, d: l * .96, g: (s % 4 ? .8 : 1) * (q > 3 ? .85 : 1), b: .3 + E * .15, pan: ((s * 7 + q) % 9 / 9 - .45) * 1.1, k: P.lead, vw: d });
      } }
  if (song.pret && on[5] !== 2) on[5] = 0;
  if (on[5]) { const ph = j >> 1 & 3, sparse = thin ? .2 : 0, role = LEADS[sec.lead || 0], up = x => { while (x > 76) x -= 12; while (x < 50) x += 12; return x; }, nt = d => up(root + 24 + deg(song, d)), cd = inKey(song, ch);
    const put = (M, gap, o) => { for (const [s0, d, l] of M) if (s0 >= H && s0 < H + n && ev.every(e => e.v !== 5 || Math.abs(e.s - (s0 - H)) >= gap)) add(5, sw(s0 - H, .8), Object.assign({ n: nt(ph === 1 ? d + 1 : d), d: l * .8, g: .5, b: .2 + E * .4 + prog * .2, pan: s0 % 2 ? .55 : -.55, vw: s0 + Math.abs(d), k: song.sound2 }, o)); };
    if (on[5] === 2) { if (j < 4) for (const [a, d, l] of song.mot) { const x = a * 2 - j * n; if (x >= 0 && x < n) add(5, x, { n: nt(d), d: l * 1.8, g: .62 - j * .1, b: .25, pan: 0, vw: a + Math.abs(d) }); } }
    else if (role === 'ARP') { const A = song.arp, every = E > .6 ? 1 : 2; for (let s = 0; s < n; s += every) { if (r4() < .15 + sparse) continue; const q = ((j * n + s) / every | 0); add(5, sw(s, .6), { n: nt(cd + A[q % A.length]), d: .7, g: .45 + .3 * (q % 3 === 0), b: .1 + prog * .6, pan: Math.sin(q * 1.3) * .6, vw: q }); } }
    else if (role === 'STAB') { for (let s = 0; s < n; s++) if (song.stab[s + H] === 'x' && r4() > sparse) for (const q of [0, 2, 4, E > .8 ? 6 : 4]) add(5, sw(s, .7), { n: nt(cd + q), d: .8, g: .42, b: .3 + E * .4, pan: (q - 3) * .2, vw: s }); }
    else { const M = role === 'MOTIF B' ? song.mot2 : song.mot; if (!(role === 'CALL' && ph % 2)) for (const [s0, d, l] of M) { if (s0 < H || s0 >= H + n) continue; if (r4() < sparse) continue; const dd = ph === 1 ? d + 1 : ph === 3 && s0 >= n ? d - 2 : d, st = turn && r() < .3 ? 3 : 1, s = s0 - H;
      for (let q = 0; q < st; q++) add(5, sw(s, .8) + q * .5, { n: nt(song.a && l > 2 ? calmDown(song, ch, dd) : dd), d: st > 1 ? .4 : l * .8, g: .9 - q * .22, b: .2 + E * .4 + prog * .2, pan: ((s0 * 7) % 9 / 9 - .45) * .8, vw: s0 + d });
      if (!song.sing && E > .9 && prog > .5) add(5, sw(s, .8), { n: nt(dd + 2), d: l * .6, g: .4, b: .3, pan: .5, vw: d }); } }   if (late) { if (role === 'ARP' || role === 'STAB') put(song.mot, 0, { g: .62 }); else put(role === 'MOTIF B' ? song.mot : song.mot2, 1.4); }
  }
  if (on[6] && !half && song.pret) { const cd = inKey(song, ch), ns = []; for (const q of [2, 4, 6, 8]) { let m = root + deg(song, cd + q); while (m < 55) m += 12; while (m > 76) m -= 12; while (ns.some(x => Math.abs(x - m) < 2) && m < 80) m += 12; ns.push(m); } add(6, 0, { ns: ns.sort((a, b) => a - b), d: n * Math.min(2, B - j), g: thin ? 1.25 : 1, b: clamp(.45 + prog * .3, 0, 1) }); }
  else if (on[6] && !half) add(6, 0, { ch: ch + (sec.key || 0), dg: inKey(song, ch), key: sec.key || 0, d: n * Math.min(2, B - j), five: ch !== 0 && ch !== 5 && ch !== 3 ? 1 : 0, g: thin ? 1.35 : 1, b: clamp((thin ? .55 : .25) + prog * .3 + E * .15, 0, 1), voi: j >> 1 });
  if (on[7] && j % 4 === 0) add(7, 0, { d: n * Math.min(4, B - j), g: thin ? 1.2 : .9, ch: sec.key || 0 });
  if (song.dt && E > .35 && sec.name !== 'HALT' && !(climb && last)) { /* slow pulse, fast hands: the half steps between the steps. Written per section, so it is a pattern and not a rain */
    const X = song.dt, q = rng(hash(song.seed, sec.take, 71)), rr = rng(hash(song.seed, sec.take, j, 72)), sh = q() * 7 | 0, A = ['x..x.x..x.x..x.x', 'x.x..xx.x..x.xx.', '.x.x..x.xx.x..x.', 'x.xx.x..x.x.xx.x'][q() * 4 | 0], C = ['..x...x....x..x.', '...x..x...x..x..', '.x....x..x....x.'][q() * 3 | 0], rest = j % 4 === 2 && E < .8;
    for (let s = 0; s < n; s++) { const u = s + .5, a = A[(s + sh * half) % 16] === 'x', c = C[(s + sh) % 16] === 'x';
      if (on[2] && a && !rest && rr() < .55 + X * .4) add(2, u, { g: .2 + .22 * (s % 4 === 3) + rr() * .08, r: 1.06, cut: .5 });
      if (on[3] && c && rr() < X) add(3, u, { g: .62, slice: song.map[(s * 2 + 1 + H) % (n * 2)], pan: s % 2 ? -.45 : .45, r: 1 });
      if (on[1] && !stall && !rest && c && s % 8 !== 4 && rr() < .5 * X) add(1, u, { g: .2 + rr() * .14, r: 1.14, cut: .6 });
      if (on[0] && s % 8 === 7 && rr() < .5 * X) add(0, u, { g: .62, r: 1.04, cut: 1.2 }); }
    if (on[4]) for (const e of ev.slice()) if (e.v === 4 && e.d > 1.3 && rr() < .5 * X) { const d0 = e.d; e.d = d0 * .55; add(4, e.s + d0 * .55 + .1, { n: e.n + (rr() < .35 && e.n < root + 4 ? 12 : 0), d: d0 * .35, g: e.g * .72, from: e.n, b: Math.min(1, e.b + .2) }); }
    if (on[1] && !half === (sh % 2 > 0)) { const c = pick(rr, [6, 8, 9]), at = pick(q, [6, 10, 14]) * n / 16, L = pick(rr, [1, 1.5]), up = rr() < .5 ? 1 : -1; for (let k = 0; k < c; k++) add(k % 3 ? 2 : 1, at + k * L / c, { g: .2 + .3 * k / c, r: 1 + up * k * .05, cut: L / c * 1.3 }); } }
  if (song.kits) { const [K2, K3, OP] = song.kits, z = rng(hash(song.seed, sec.take, j, 44)), other = g2 || ['FAULT', 'STALL', 'DRIFT', 'BOOT'].includes(sec.name), A = other ? K2 : song.sound;
    for (const e of ev) { if (song.pret && e.v < 4) e.g *= [.96, .88, 1, .8][e.v]; if (e.v > 2) continue; e.k = A[e.v]; if (e.v === 1 && !e.cut && e.g > .5 && turn && e.s > n * .55 && z() < .6) e.k = K3[1];
      if (e.v === 2 && !e.cut) { const q = Math.floor(e.s); if (song.tpat[(q + 3) % song.poly] > .8) e.k = K3[2]; else if (q % 4 === 2 && E > .6 && song.tpat[q % 13] > .45) e.k = OP; }
      if (song.lock) { const q = Math.floor(e.s) + H; for (const l of song.lock) if (l.v === e.v && l.at === q && (e.v || j > 1)) { e.r *= l.r; e.ld = l.d; e.lf = l.f; e.lc = l.c; } } } }
  if (song.lb) for (const e of ev) if ((e.v === 4 || e.v === 5) && e.l == null) { const q = Math.floor(e.s) + H, l = (e.v === 4 ? song.lb : song.ll).find(x => x.at === q); if (l) { e.l = l; if (e.v === 5 && l.o && e.n + l.o < 82) e.n += l.o; } }
  return { ev, w, er: errors(song, i, w) };
}
/* ---------- the errors are written too: three templates per song, so the ear learns them ---------- */
const OPS = ['SKIP', 'FREEZE', 'REVERSE', 'TAPE', 'RATE', 'CRUSH', 'DROP', 'SCATTER'];
function errors(song, i, w) {
  const { sec, j } = w, n = song.n, B = sec.bars, r = rng(hash(song.et[j % 8 > 5 ? 2 : j & 1], 3)), rx = rng(hash(song.seed, sec.take, j, 5)), out = [], amt = sec.err, put = (s, d, op, a) => { s = Math.round(s * n / 16 * 2) / 2; d = Math.min(d, n - s); if (d > 0 && !out.some(o => s < o.s + o.d && s + d > o.s)) out.push({ s, d, op, a, b: 0 }); }, end = () => out.sort((a, b) => a.s - b.s);
  if (sec.name === 'HALT') { if (j === 0) put(12, 4, 0, 1); else if (j === 1) { put(4, 2, 1, .3); put(12, 4, 0, .5); } else if (j === B - 1) { const c = song.seed % 3; if (c === 0) { put(0, 4, 0, 1); put(4, 4, 0, .5); put(8, 3, 0, .25); put(11, 5, 3, 1); } else if (c === 1) { put(0, 6, 1, .5); put(6, 10, 3, 1); } else { put(0, 4, 4, .5); put(4, 4, 2, 1); put(8, 8, 1, .3); } } return end(); }
  if (sec.name === 'ABORT' && j === B - 1) { put(4, 4, 0, .5); put(8, 2, 0, .25); put(10, 6, 6, 8); return end(); }
  const k = j < 2 && sec.energy > .4 ? 0 : amt * 3.4 * (1 + (song.dt || 0) * .7) * (song.a && sec.name === 'OVERRUN' ? 1.5 : 1);
  const T = [[6.5, .5, 6, .25], [9, 1.5, 0, .5], [13, 1, 5, .5], [4, 2, 4, r() < .5 ? .5 : 2], [11, .5, 6, .25], [12, 2, 0, .25], [15, 1, 1, .3], [7, 1, 2, 1], [10, 2, 7, .5], [3, 1, 0, .25], [14, 1, 5, 1], [5, 1.5, 1, .5], [2, 1, 2, .5], [8, 1, 4, 2], [13.5, .5, 6, .125], [6, 2, 7, 1]];
  for (let q = 0; q < k; q++) { if (q > k - 1 && rx() > k % 1) break; put(...T[r() * T.length | 0]); }
  if (j % 4 === 3 && rx() < .5 + amt * .4) { out.length = 0; put(...pick(rx, [[12, 4, 0, .5], [14, 2, 3, 1], [12, 4, 7, .5], [13, 3, 0, .25], [12, 4, 2, 2], [12, 4, 4, .5], [14, 2, 1, .4], [13, 3, 5, .5], [12, 4, 0, 1.5]])); if (rx() < amt) put(6, 1, 6, .25); if (rx() < amt * .6) put(3, 1, 0, .25); }
  if (j === B - 1) { out.length = 0; const c = rx(); if (c < .4) { put(8, 4, 0, 1); put(12, 2, 0, .5); put(14, 1, 0, .25); put(15, .97, 6, 1); } else if (c < .65) { put(8, 4, 7, 1); put(12, 4, 3, 1); } else if (c < .85) { put(10, 2, 0, .5); put(12, 1, 0, .25); put(13, 1, 0, .125); put(14, 2, 2, 1); } else { put(12, 3, 4, .5); put(15, .97, 6, 1); } }
  return end();
}

/* ---------- eight stems, bar by bar; what rings over goes into the next bar ---------- */
const TAIL = [1, 1, .6, 1, .7, 1.6, 9, 13];
class Renderer {
  constructor(bank) { this.bank = bank; this.kits = {}; }
  open(song) { if (!song.trim) { song.trim = 1; const t = new Renderer(this.bank); t.open(song); let a = 0, best = 0, at = 0; for (const x of song.sections) { if (x.energy > best) { best = x.energy; at = a; } a += x.bars; }
      const B = new Bus(), L = new Float32Array(song.bar), Q = new Float32Array(song.bar); let e = 0, n = 0, x1 = 0, x2 = 0; const pre = [0, 1, 2, 3].map(i => t.bar(at + 2 + i)); if (song.bmax) { let ek = 0, eb = 0; for (const b of pre) for (let k = 0; k < b.len; k++) { ek += b.stems[0][k] ** 2; eb += b.stems[8][k] ** 2; } song.bg = ek > 1e-6 && eb > 1e-6 ? clamp(song.bmax * Math.sqrt(ek / eb), .45, song.blift || 1) : 1; for (const b of pre) for (const q of [8, 9]) for (let k = 0; k < b.len; k++) b.stems[q][k] *= song.bg; }
      for (let i = 0; i < 4; i++) { const b = pre[i]; b.er = []; B.nextBar(); B.trim = .5; B.room = b.room; B.run(b, 0, b.len, L, Q, 0); if (i) for (let k = 0; k < L.length; k++) { x1 += .012 * (L[k] - x1); const h = L[k] - x1; x2 += .2 * (h - x2); const w = h + (h - x2) * .5; e += w * w; n++; } }
      song.trim = clamp(.5 * .172 / Math.sqrt(e / n + 1e-9), .2, 1.6); this.kits[song.seed] = t.kit; }
    this.song = song; this.carry = TAIL.map(() => null); this.kit = this.kits[song.seed] || {}; this.kits = {}; }
  smp(id) { return this.bank[id + '_38'] || this.bank[id]; }
  drum(v, k) { const key = v + ':' + k; if (this.kit[key]) return this.kit[key]; if (k >= MQ[v]) return this.kit[key] = [maqHit(v, k, rng(hash(this.song.seed, v, k)))]; if (k > 9) return this.kit[key] = [this.hit(v, k)]; const f = S[['kick', 'snare', 'tick'][v]], y = f(rng(hash(this.song.seed, v, k)), k), z = f(rng(hash(this.song.seed, v, k, 5)), (k * 3 + 1) % 10), m = new Float32Array(Math.max(y.length, v ? z.length : 0) || y.length); /* a quieter second hit inside the first */
    for (let i = 0; i < m.length; i++) m[i] = (y[i] || 0) + (v ? (z[i] || 0) * .3 : 0); return this.kit[key] = [fadeOut(norm(m), 6)]; }
  /* a recorded hit, tuned for the song, pushed and rounded like the written ones */
  hit(v, k) { const b = this.bank['KSH'[v] + (k - 10)]; if (!b) return this.drum(v, k % 10)[0]; const r = rng(hash(this.song.seed, v, k, 9)), q = [.94, .9, .88][v] + r() * [.12, .22, .26][v], x = b[0], n = Math.floor((x.length - 2) / q), y = new Float32Array(n), d = [1.5, 1.6, 1.2][v]; for (let i = 0; i < n; i++) { const p = i * q, j = p | 0; y[i] = Math.tanh((x[j] + (x[j + 1] - x[j]) * (p - j)) * d); }
    return fadeOut(norm(v === 2 ? svf(svf(y, 2, k > 16 ? 260 : 1800, .7), 0, 8200, .7) : svf(y, 0, 7500, .7)), 6); }
  /* the break is ours: two bars played by this song's own kit in a small room, then cut into 32 */
  /* the nearest recorded note, moved as little as possible */
  near(id, m, at) { let b = null, e = 99; for (const q of at) { const d = Math.abs(q - m); if (d < e && this.bank[id + '_' + q]) { e = d; b = q; } } return b == null ? null : [this.bank[id + '_' + b], 2 ** ((m - b) / 12)]; }
  brk(k) { const s = this.song, key = 'b' + k + s.step; if (this.kit[key]) return this.kit[key]; const N = s.n * 2, L = s.step * N, a = new Float32Array(L), b = new Float32Array(L), r = rng(hash(s.seed, 31, k));
    const P = [['x.....x...x.....x.....x..xx.....', '....x..o.o..x..o....x..o.o..x.o.'], ['x.x.......xx....x.x.......x.....', '....x..o.o.ox.......x..o.o..x..x'], ['x..x..x...x.x...x..x....x.x..x..', '....x.o...o.x.o.....x.o...o.x...'], ['x...x...x...x.x.x...x..xx...x...', '..o.x..o..o.x..o..o.x..o.oo.x.oo']][k & 3], F = k >> 2;
    const own = s.mq, kk = this.drum(0, own ? s.kits[0][0] : [0, 2, 4, 1, 6, 9, 7, 8][k]), ss = this.drum(1, own ? s.sound[1] : [3, 1, 0, 4, 6, 9, 2, 7][k]), hh = this.drum(2, own ? s.kits[2] : 5), h2 = this.drum(2, own ? s.sound[2] : [3, 7, 1, 9][k & 3]);
    for (let i = 0; i < N; i++) { const at = i * s.step + (i % 2 ? s.step * .12 : 0) | 0, q = i % 32; if (P[0][q] === 'x') play(a, b, at, kk, { gain: .8, rate: F ? 1.5 : 1.25 }); if (P[1][q] !== '.') play(a, b, at, ss, { gain: P[1][q] === 'x' ? .85 : .25, rate: F ? 1.3 : 1.1 }); if (i % 2 === 0 || r() < .3) play(a, b, at, i % 8 === 6 ? hh : h2, { gain: i % 4 === 2 ? .4 : .2, pan: .2 }); }
    const d = F ? [397, 701, 1009] : [809, 1153, 1511]; for (const [x, o] of [[a, 0], [b, 131]]) for (let i = 2200; i < L; i++) x[i] += .23 * x[i - d[0] - o] - .19 * x[i - d[1] + o] + .13 * x[i - d[2] - o];
    if (k === 5 || k === 6) for (const x of [a, b]) { let h = 0; for (let i = 0; i < L; i++) { if (i % 5 === 0) h = Math.round(x[i] * 14) / 14; x[i] = h; } }
    const f = x => norm(svf(svf(x.map(v => Math.tanh(v * 2.2)), 2, F ? 260 : 170, .7), 0, F ? 5200 : 3800, .7), .8); return this.kit[key] = [f(a), f(b)]; }
  bar(i) {
    const s = this.song, N = s.bar, be = barEvents(s, i); if (!be) return null; const out = [], snd = s.sound, buf = TAIL.map((t, v) => { const n = N + (t * SR | 0), c = this.carry[v], a = new Float32Array(n), b = new Float32Array(n); if (c) { a.set(c[0].length > n ? c[0].subarray(0, n) : c[0]); b.set(c[1].length > n ? c[1].subarray(0, n) : c[1]); } return [a, b]; });
    for (const e of be.ev) {
      const [L, R] = buf[e.v], at = Math.max(0, e.s * s.step | 0), v = e.v;
      if (v < 3) { const dk = e.k == null ? snd[v] : e.k; let src = this.drum(v, dk); if (e.lc) { const q = 'c' + v + ':' + dk; src = this.kit[q] || (this.kit[q] = [norm(lpf(grit(src[0].slice(), 5, v ? 9000 : 7000), 7000))]); }
        const pan = v === 2 ? (((e.s * 5 | 0) % 7) / 7 - .43) * .9 : 0, ln = e.ld < 1 ? Math.max(500, src[0].length / e.r * e.ld | 0) : 0; play(L, R, at, src, { gain: e.g * [.95, .62, .3][v] * TRIM[v][dk], rate: e.r, pan, lp: e.lf || 0, len: e.cut ? Math.max(300, e.cut * s.step | 0) : ln, rel: e.cut ? 90 : ln ? Math.min(900, ln >> 1) : 0 }); }
      else if (v === 3) play(L, R, at, this.brk(snd[3]), { off: e.slice * s.step, len: s.step, atk: 40, rel: 90, gain: e.g * .42 * TRIM[3][snd[3]], pan: e.pan, rate: e.r });
      else if (v === 4 && snd[4] > 8) { const g = e.g * (s.bg || 1) * .5 * TRIM[4][snd[4]], o = SB[snd[4] - 9], n = e.d * s.step | 0; syn(L, R, at, n, hz(e.n), g, Object.assign({}, o, { c: o.c * (.6 + e.b * 1.1) }), e.l, s.step, 0, hz(e.from)); const m = Math.min(L.length - at, n + 1300), w = TAU * hz(e.n) / SR; let ps = 0; for (let i = 0; i < m; i++) { ps += w * (1 + .7 * Math.exp(-i / 420)); const y = Math.tanh(Math.sin(ps) * 1.35) * Math.min(1, i / 90) * (i < n ? 1 : Math.exp(-(i - n) / 260)) * g * .8; L[at + i] += y; R[at + i] += y; } }
      else if (v === 4) bassNote(L, R, at, e.d * s.step | 0, hz(e.from), hz(e.n), e.g * (s.bg || 1) * .5 * TRIM[4][snd[4]], snd[4], e.b);
      else if (v === 5) { const k = e.k == null ? snd[5] : e.k; if (k > 16) { const o = SL[k - 17]; syn(L, R, at, e.d * s.step | 0, hz(e.n), e.g * .3 * TRIM[5][k], Object.assign({}, o, { c: o.c * (.55 + e.b) }), e.l, s.step, e.pan, 0); } else if (k > 8) { const q = this.near('L' + (k - 9), e.n, [52, 60, 68, 76]), n = e.d * s.step | 0; if (q) play(L, R, at, q[0], { rate: q[1], len: n + 9000, rel: 8600, gain: e.g * .3 * TRIM[5][k], pan: e.pan, lp: 1500 + 7000 * (e.b || .3) }); } else leadNote(L, R, at, e.d * s.step | 0, hz(e.n), e.g * .3 * TRIM[5][k], k, e.b, e.pan, e.vw); }
      else if (e.fx) fxNote(L, R, at, e.d * s.step | 0, hz(s.root), e.g * [0, .34, .8, .3][e.fx], e.fx, hash(s.seed, i));
      else if (v === 6 && e.ns) { const o = SP[6 + s.pret.pad], g0 = e.g * .3 * .45; e.ns.forEach((m, z) => syn(L, R, at + z * 1500, Math.max(900, (e.d * s.step | 0) - z * 1500), hz(m), g0, Object.assign({}, o, { c: o.c * (.5 + e.b * .8), ww: 1 + z * .3 }), { c: 1, i: 1, d: 1, q: 1, s: z + 2 }, s.step, [-.55, .35, -.2, .6][z], 0)); }
      else if (v === 6 && snd[6] > 21) { const dd = e.dg || 0, V = [[0, 4, 9, 11], [0, 4, 8, 13], [0, 6, 9, 11], [0, 4, 7, 9]][((e.voi || 0) + s.seed) % 4], k = snd[6], o = SP[k - 22], g0 = e.g * .3 * TRIM[6][k], G = o.gt ? [...(s.gate || 'x')].map(c => c === 'x') : 0;
        V.forEach((q, z) => { let m = s.root + 12 + (e.key || 0) + deg(s, dd + q); while (m > 74) m -= 12; for (const sd of [-1, 1]) syn(L, R, at + (sd > 0 ? 61 : 0), e.d * s.step | 0, hz(m) * (1 + sd * .0016), g0 / (1 + z * .12) * .7, Object.assign({}, o, { c: o.c * (.6 + e.b), gt: G, lf: o.lf * (1 + z * .17) }), { c: 1, i: 1, d: 1, q: 1, s: z + 2 }, s.step, clamp(sd * .62 + [-.1, .3, -.3, .15][z], -.9, .9), 0); }); }
      else if (v === 6 && snd[6] > 13) { const dd = e.dg || 0, V = [[0, 4, 9, 11], [0, 4, 8, 13], [0, 6, 9, 11], [0, 4, 7, 9]][((e.voi || 0) + s.seed) % 4], k = snd[6], n = e.d * s.step | 0;
        V.forEach((q, z) => { let m = s.root + 12 + (e.key || 0) + deg(s, dd + q); while (m > 74) m -= 12; const w = this.near('P' + (k - 14), m, [48, 57, 66]); if (w) play(L, R, at + z * 90, w[0], { rate: w[1], loop: 1, off: z * 7001 % 40000, len: n + SR * .7 | 0, atk: SR * .18, rel: SR * .8, gain: e.g * .3 * TRIM[6][k] / (1 + z * .12), pan: [-.1, .45, -.5, .25][z], lp: 800 + 4200 * e.b }); }); }
      else if (v === 7 && snd[7] > 7 && !e.fx) { const k = snd[7]; let m = s.root + (e.ch || 0); while (m < 30) m += 12; while (m > 43) m -= 12; const w = this.near('D' + (k - 8), m, [36]); if (w) for (const p of [-.5, .5]) play(L, R, at, w[0], { rate: w[1] * (p > 0 ? 1.003 : 1), loop: 1, off: p > 0 ? 50000 : 0, len: (e.d * s.step) + SR * 1.6 | 0, atk: SR * .8, rel: SR * 1.8, gain: e.g * .5 * TRIM[7][k], pan: p, lp: 1100 }); }
      else if (v === 6 && snd[6] > 9) { const dd = e.dg || 0, V = [[0, 4, 9, 11, 15], [0, 4, 8, 13], [0, 6, 9, 11, 16], [0, 4, 7, 9, 13]][((e.voi || 0) + s.seed) % 4], nn = V.map(q => s.root + 12 + (e.key || 0) + deg(s, dd + q)).map(q => q > 76 ? q - 12 : q); padChord(L, R, at, e.d * s.step | 0, nn, e.g * .5 * TRIM[6][snd[6]], snd[6] - 10, e.b); }
      else if (v === 7 && snd[7] > 3) { let m = s.root + (e.ch || 0); while (m < 33) m += 12; droneNote(L, R, at, e.d * s.step | 0, hz(m), e.g * .3 * TRIM[7][snd[7]], snd[7] - 4, hash(s.seed, 8)); }
      else { let id, rt = 38; const n = e.d * s.step | 0; if (v === 6) { id = PADS[snd[6]][e.five]; } else id = DRONES[snd[7]]; const src = this.smp(id); if (!src) continue; let semi = s.root + (e.ch || 0) + (v === 6 ? 12 : 0) - rt; while (semi > 7) semi -= 12; while (semi < -7) semi += 12;
        const g = src.g || (src.g = (() => { let q = 0; const m = Math.min(src[0].length, SR * 8); for (let i = SR; i < m; i++) q += src[0][i] ** 2; return .1 / Math.sqrt(q / Math.max(1, m - SR) + 1e-7); })());
        for (const [p, det] of v === 6 ? [[-.75, 1], [.75, 1.0035]] : [[0, 1]]) play(L, R, at, src, { rate: 2 ** (semi / 12) * det, loop: 1, off: p > 0 ? SR * .7 | 0 : 0, len: n + SR * (v === 6 ? .7 : 1.6) | 0, atk: SR * (v === 6 ? .25 : .9), rel: SR * (v === 6 ? .9 : 2), gain: e.g * Math.min(g, 6) * (v === 6 ? .62 : .8) * TRIM[v][snd[v]], pan: p, lp: v === 6 ? 700 + 3200 * e.b : 800, trem: v === 6 && snd[6] % 3 === 1 ? .5 : 0, tf: TAU / (s.step * 3) }); }
    }
    for (let v = 0; v < 8; v++) { const [a, b] = buf[v]; out.push(a.slice(0, N), b.slice(0, N)); this.carry[v] = [a.slice(N), b.slice(N)]; }
    if (s.bite) { const Q = this.bt || (this.bt = new Float32Array(16)), c = .16; for (const [v, k, g] of [[0, .5, 1], [1, .75, 1.08], [2, .5, 1.1], [3, .9, 1.16]]) for (const h of [0, 1]) { const x = out[v * 2 + h], q = v * 2 + h, b = k * s.bite; let a = Q[q], d = Q[q + 8]; for (let z = 0; z < x.length; z++) { a += c * (x[z] - a); d += c * (a - d); x[z] = (x[z] + b * (x[z] - d)) * g; } Q[q] = a; Q[q + 8] = d; } if (s.blift) for (const h of [8, 9]) { const x = out[h]; for (let z = 0; z < x.length; z++) x[z] += .2 * Math.tanh(x[z] * 7); } /* edge, so a phone can hear it too */ }
    if (s.fx && s.fx.g) glitch(s, i, be.w, out, s.step);
    return { i, fx: s.fx && (s.fx.e || s.fx.f) ? fxPlan(s, i, be) : null, bite: s.bite ? 1 : 0, n: s.n, room: ROOM[s.room], trim: s.trim, stems: out, len: N, step: s.step, er: be.er, ev: be.ev, k: be.w.k, j: be.w.j, fade: be.w.sec.name === 'HALT' && be.w.j === be.w.sec.bars - 1 };
  }
}

/* ---------- mix, errors and master ---------- */
const RING = 1 << 19, RM = RING - 1;
/* level, room, how much the kick pushes it away */
const MIX = [[1, .015, 0], [.92, .10, 0], [1, .10, 0], [.96, .06, .15], [.9, 0, .5], [.95, .24, .2], [.8, .2, .45], [.62, .1, .3]];
const SN = [3.2, 2.2, 1.6];
/* three faults of transmission, done to the bar's stems. LOWRATE: the codec starves and keeps only the loudest partials. DESYNC: the right channel falls behind and snaps back on the one. CROSSTALK: the bass leaks into the break and bends it */
const FN = 1024, FW = Float32Array.from({ length: FN }, (_, i) => Math.sin(Math.PI * (i + .5) / FN)), FC = Float32Array.from({ length: FN / 2 }, (_, i) => Math.cos(TAU * i / FN)), FS = Float32Array.from({ length: FN / 2 }, (_, i) => Math.sin(TAU * i / FN));
function fft(a, b, inv) { const N = FN; for (let i = 1, j = 0; i < N; i++) { let k = N >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { let t = a[i]; a[i] = a[j]; a[j] = t; t = b[i]; b[i] = b[j]; b[j] = t; } } for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, st = N / L; for (let i = 0; i < N; i += L) for (let k = 0, q = 0; k < h; k++, q += st) { const c = FC[q], d = inv ? FS[q] : -FS[q], x = a[i + k + h] * c - b[i + k + h] * d, y = a[i + k + h] * d + b[i + k + h] * c; a[i + k + h] = a[i + k] - x; b[i + k + h] = b[i + k] - y; a[i + k] += x; b[i + k] += y; } } if (inv) for (let i = 0; i < N; i++) { a[i] /= N; b[i] /= N; } }
function lowrate(L, Q, keep, from) { let any = 0; for (let i = 0; i < L.length; i += 16) any = Math.max(any, Math.abs(L[i])); if (any < 1e-4) return; const n = L.length, ol = new Float32Array(n), or = new Float32Array(n), a = new Float32Array(FN), b = new Float32Array(FN), m = new Float32Array(FN / 2), on = new Uint8Array(FN / 2), H = FN / 2;
  for (let p = -H, f = 0; p < n; p += H, f++) { for (let i = 0; i < FN; i++) { const q = p + i, w = FW[i]; a[i] = q >= 0 && q < n ? L[q] * w : 0; b[i] = q >= 0 && q < n ? Q[q] * w : 0; } fft(a, b, 0);
    if (f % 3 === 0) { for (let k = 1; k < H; k++) m[k] = (a[k] * a[k] + b[k] * b[k] + a[FN - k] * a[FN - k] + b[FN - k] * b[FN - k]) * k; const t = Float32Array.from(m).sort()[H - 1 - keep]; for (let k = 1; k < H; k++) on[k] = m[k] > t && k < 190 ? 1 : 0; }
    a[0] = b[0] = a[H] = b[H] = 0; for (let k = 1; k < H; k++) if (!on[k]) a[k] = b[k] = a[FN - k] = b[FN - k] = 0; fft(a, b, 1); for (let i = 0; i < FN; i++) { const q = p + i; if (q >= 0 && q < n) { ol[q] += a[i] * FW[i]; or[q] += b[i] * FW[i]; } } }
  for (let i = from; i < n; i++) { const e = Math.min(1, (i - from) / 200, (n - i) / 200); L[i] += (ol[i] * 1.15 - L[i]) * e; Q[i] += (or[i] * 1.15 - Q[i]) * e; } }
const GL = ['LOWRATE', 'DESYNC', 'CROSSTALK'];
function glitch(s, i, w, o, step) {
  const { j, sec } = w, N = o[0].length, r = rng(hash(s.seed, i, 2601)), B = sec.bars, calm = sec.name === 'HALT' || sec.name === 'BOOT'; if (calm || !(j === B - 1 && B > 4 ? r() < .6 : j % 8 === 6 ? r() < .6 : j % 8 === 3 && r() < .12)) return; const half = r() < .5 ? 0 : Math.round(s.n / 2) * step | 0;
  if (s.fx.g === 'LOWRATE') for (const v of [1, 2, 3, 5, 6]) lowrate(o[v * 2], o[v * 2 + 1], [7, 11, 16][r() * 3 | 0], half);
  else if (s.fx.g === 'DESYNC') { const M = (N - half) * .985, top = step * [.5, 1, 1.5][r() * 3 | 0]; for (const v of [1, 2, 3, 5, 6]) { const x = o[v * 2 + 1], c = x.slice(); for (let q = half; q < N; q++) { const u = Math.min(1, (q - half) / M), t = q - top * u * u, k = Math.floor(t), f = t - k, y = c[Math.max(0, k)] * (1 - f) + c[Math.min(N - 1, Math.max(0, k + 1))] * f, e = Math.min(1, (N - q) / 160); x[q] = y * e + c[q] * (1 - e); } } }
  else { let e = 1e-3; const bl = o[8], bx = new Float32Array(N); for (let q = 0; q < N; q++) { const a = Math.abs(bl[q]); e = a > e ? a : e + (1e-3 - e) * .0002; bx[q] = bl[q] / (e + .02); } for (const v of [1, 3, 5]) for (const c of [0, 1]) { const x = o[v * 2 + c]; for (let q = half; q < N; q++) { const k = Math.min(1, (q - half) / 160, (N - q) / 160); x[q] *= 1 - k * .8 + k * 1.9 * bx[q]; } } }
}
/* most songs carry none of this. Six echoes and four sweeps, so two songs in a row never share the trick */
const ECHO = { DARK: { dt: 3, fb: .5, lp: .24 }, FALL: { dt: 2, fb: .6, lp: .3, sl: .05 }, RISE: { dt: 3, fb: .55, lp: .34, sl: -.04 }, COMB: { dt: .25, fb: .86, lp: .5, w: .5 }, CRUSH: { dt: 1.5, fb: .55, lp: .45, cr: 9 }, FIVE: { dt: 5, fb: .4, lp: .2 } }, EK = Object.keys(ECHO), FLG = ['OPEN', 'CLOSE', 'STEP', 'TAIL'];
function fxPick(seed) { const r = rng(hash(seed, 1801)), x = r(), a = EK[r() * 6 | 0], b = FLG[r() * 4 | 0]; const g = GL[r() * 3 | 0]; return x < .12 ? { e: a } : x < .2 ? { f: b } : x < .24 ? { e: a, f: b } : x < .42 ? { g } : x < .46 ? { e: a, g } : null; }
function fxPlan(s, i, be) {
  const { k, j, sec } = be.w, B = sec.bars, n = s.n, last = j === B - 1, r = rng(hash(s.seed, i, 2501)), nx = s.sections[k + 1], th = [], jmp = [], X = s.fx, c0 = ECHO[X.e] || ECHO.DARK;
  if (X.e && (last || j % 4 === 3)) { const c = be.ev.filter(e => (e.v === 5 || e.v === 1) && e.s >= n - 6 && (e.g || 1) > .35).sort((a, b) => b.v - a.v || b.s - a.s)[0]; if (c && r() < (last ? .9 : .5)) th.push([c.s - .05, c.s + Math.min(2, Math.max(1, e1(c)))]); }
  if (X.e && X.e !== 'COMB') for (const e of be.er) if (r() < .4) jmp.push([e.s, e.s + e.d + 1, [1.5, 2, 4][r() * 3 | 0]]);
  let f = null; if (X.f) { const up = X.f !== 'TAIL' && nx && nx.name === 'OVERRUN' ? Math.min(4, B) : 0, q = j - (B - up); if (up && q >= 0) f = X.f === 'CLOSE' ? [.55, .55, q / up, (q + 1) / up] : [q / up * .6, (q + 1) / up * .6, 1 - q / up, 1 - (q + 1) / up]; else if (X.f === 'TAIL' && (sec.name === 'HALT' || sec.name === 'DRIFT')) f = [.1 + j / B * .4, .1 + (j + 1) / B * .4, .5 + .5 * Math.cos(j * 1.3), .5 + .5 * Math.cos((j + 1) * 1.3)]; }
  return { id: s.seed, dt: c0.dt, fb: c0.fb, lp: c0.lp, sl: c0.sl || 0, cr: c0.cr || 0, wet: .62 * (c0.w || 1), th, j: jmp, f, st: X.f === 'STEP' };
}
const e1 = e => e.d || e.cut || 1;
class Bus {
  constructor() {
    this.rl = new Float32Array(RING); this.rr = new Float32Array(RING); this.t = 0; this.g = new Float32Array(8).fill(1); this.tg = new Float32Array(8).fill(1); this.duck = 0; this.lv = new Float32Array(8);
    this.op = null; this.live = null; this.xf = 0; this.old = null; this.lag = 0; this.hold = [0, 0, 0]; this.lp = [0, 0, 0, 0];
    this.D = [1123, 1481, 1867, 2309, 2741, 3203, 1327, 1693].map(n => new Float32Array(n)); this.di = new Int32Array(8); this.dl = new Float32Array(8);
    this.hp = [0, 0, 0, 0]; this.pk = [0, 0, 0, 0]; this.LA = 160; this.dly = [new Float32Array(this.LA), new Float32Array(this.LA)]; this.lg = 1; this.li = 0; this.env = 1; this.seed = 1; this.trim = 1; this.room = ROOM.BOOTH; this.c = { rv: 1, dec: .83, damp: .36, drive: .16, top: .8, duck: 1, wow: 0 }; this.pre = [new Float32Array(1024), new Float32Array(1024)]; this.tp = [0, 0, 0, 0]; this.sd = 0; this.gl = 0; this.cb = 0; this.cd = 0; this.E = null; this.dc = [0, 0]; this.m = 0; this.shots = []; this.sat = [0, 0];
  }
  /* an error is a reading head in the wrong place. a: slice in sixteenths; returns the lag in samples */
  start(o, step, live) { const t = this.t, sl = Math.max(48, Math.round((o.a || .5) * step)); const s = { op: o.op, t0: t, sl, len: o.len || 0, live, step, sx: o.sx || 0, pos: t - 60, b: o.b || 0, a: o.a, src: Math.floor((t - this.bar0) / sl) * sl + this.bar0 - sl, seq: this.seed = Math.imul(this.seed, 48271) & 0x7fffffff }; if (s.src + 8 < t - RING * .8) s.src = t - sl; return s; }
  lagOf(s) {
    const n = this.t - s.t0, sl = s.sl;
    switch (s.op) {
      case 0: return this.t - (s.src + ((this.t - this.bar0) % sl + sl) % sl);
      case 1: { const g = Math.max(420, sl * .32 | 0); return this.t - (s.t0 - g * 2 + n % g); }
      case 2: { const L = Math.max(sl * 2, 2000); return 2 * (n % L) + 1; }
      case 3: { const L = s.len || s.step * 4, x = Math.min(1, n / L); return Math.min(n - L * (x - x * x * .5), RING * .5); }
      case 4: { const q = s.a >= 1.5 ? 2 : .5; if (q === 2) { const L = s.len || s.step * 4, m = n % L; return Math.max(0, L - m); } const L = s.len || s.step * 8; return (n % L) * .5; }
      case 8: { /* the head under a finger: still = frozen, moving = scratch */
        const want = s.t0 - s.sx * s.step * (this.nn || 16) - 60; s.pos += (want - s.pos) * .0009; const g = 1764, m = n % g; s.gr = m; return this.t - Math.min(this.t - 1, s.pos + m); }
      case 7: { const c = Math.floor((this.t - this.bar0) / sl), h = hash(c, s.seq); return (h % 15 + 1) * sl; }
    } return 0;
  }
  edge(s) { /* tiny fades where the head jumps, so it never clicks */
    const n = this.t - s.t0, sl = s.op === 1 ? Math.max(420, s.sl * .32 | 0) : s.op === 2 ? Math.max(s.sl * 2, 2000) : s.sl, F = s.op === 1 ? 130 : 56; let m;
    if (s.op === 0 || s.op === 7) m = ((this.t - this.bar0) % sl + sl) % sl; else if (s.op === 1 || s.op === 2) m = n % sl; else return 1;
    return m < F ? m / F : m > sl - F ? (sl - m) / F : 1;
  }
  read(s, out) {
    const lag = s ? this.lagOf(s) : this.c.wow > 1 ? this.c.wow * (1.1 + Math.sin(this.t * 1.02e-4) * .8 + Math.sin(this.t * 7.1e-4) * .1) : 0, p = this.t - lag, j = Math.floor(p), u = p - j; let l = this.rl[j & RM], r = this.rr[j & RM]; if (u) { l += (this.rl[j + 1 & RM] - l) * u; r += (this.rr[j + 1 & RM] - r) * u; }
    if (s && s.op === 8) { /* two grains, half a grain apart, so a frozen head hums instead of clicking */
      const g = 1764, w = .5 - .5 * Math.cos(TAU * s.gr / g), m2 = (s.gr + g / 2) % g, j2 = Math.floor(s.pos + m2) & RM; l = l * w + this.rl[j2] * (1 - w); r = r * w + this.rr[j2] * (1 - w); const v = Math.abs(s.pos - (s.lp || s.pos)); s.lp = s.pos; s.sp = (s.sp || 0) + (Math.min(3, v) - (s.sp || 0)) * .002; this.lag = this.t - s.pos;
      if (s.sp > .05) { const z = Math.min(1, s.sp), jj = Math.floor(s.pos), u2 = s.pos - jj; l = l * (1 - z) + (this.rl[jj & RM] * (1 - u2) + this.rl[jj + 1 & RM] * u2) * z; r = r * (1 - z) + (this.rr[jj & RM] * (1 - u2) + this.rr[jj + 1 & RM] * u2) * z; }
    } else if (s) {
      if (s.op < 3 || s.op === 7) { const e = this.edge(s); l *= e; r *= e; }
      if (s.op === 3) { const e = 1 - .75 * Math.min(1, (this.t - s.t0) / (s.len || s.step * 4)); l *= e; r *= e; }
      if (s.op === 5) { const d = 3 + (s.a * 9 | 0), H = this.hold; if (--H[0] <= 0) { H[0] = d; const q = 11; H[1] = Math.round(l * q) / q; H[2] = Math.round(r * q) / q; } l = H[1]; r = H[2]; const k = .34, P = this.lp; P[0] += k * (l - P[0]); P[1] += k * (r - P[1]); P[2] += k * (P[0] - P[2]); P[3] += k * (P[1] - P[3]); l = P[2] * .85; r = P[3] * .85; }
      if (s.op === 6) { const m = ((this.t - this.bar0) % (s.sl * 2) + s.sl * 2) % (s.sl * 2), e = m < s.sl ? Math.max(0, 1 - m / 44) : Math.min(1, (m - s.sl) / 44); l *= e; r *= e; }
      this.lag = lag;
    } else this.lag = 0;
    out[0] = l; out[1] = r;
  }
  /* B: bar from the renderer. from..to inside it. ol, or: where to write */
  run(B, from, to, ol, or, w0) {
    const st = B.stems, tmp = this.sat, X = this._x || (this._x = [0, 0]), Y = this._y || (this._y = [0, 0]), LA = this.LA;
    const Z = this.c, Q = this.room; for (const k of ['rv', 'dec', 'damp', 'drive', 'duck', 'wow']) Z[k] += (Q[k] - Z[k]) * .02; Z.top += (1 - Math.exp(-TAU * Q.top / SR) - Z.top) * .02;
    for (let i = from; i < to; i++) {
      if (i === 0) { this.bar0 = this.t; this.nn = B.n; }
      if (!this.handled) while (this.ei < B.er.length && B.er[this.ei].s * B.step <= i) { const e = B.er[this.ei++]; this.old = this.op; this.xf = 0; this.op = this.start(Object.assign({}, e, { len: e.d * B.step | 0 }), B.step, false); }
      /* sum */
      let l = 0, r = 0, dl = 0, dr = 0, sl = 0, sr = 0; const k = Math.abs(st[0][i] * this.g[0]); this.duck = k > this.duck ? this.duck + (k - this.duck) * .02 : this.duck * .99988;
      const du = Math.min(1, this.duck * 1.5 * Z.duck);
      let cg = 1; if (B.bite) { /* the bass through a compressor: firm and even, and its attack gets out before the gain comes down */ const x = (Math.abs(st[8][i]) + Math.abs(st[9][i])) * .5 * this.trim; this.cb += (x - this.cb) * (x > this.cb ? .0018 : .00022); cg = 2.1 * (this.cb > .035 ? (.035 / this.cb) ** .65 : 1); }
      for (let v = 0; v < 8; v++) { this.g[v] += (this.tg[v] - this.g[v]) * .004; const M = MIX[v], q = M[0] * this.g[v] * (1 - M[2] * (B.bite ? .8 : 1) * du) * (v === 4 ? cg : 1), a = st[v * 2][i] * q, b = st[v * 2 + 1][i] * q; const z = a < 0 ? -a : a; this.lv[v] = z > this.lv[v] ? z : this.lv[v] * .9997; if (v < 4) { dl += a; dr += b; } else { l += a; r += b; } sl += a * M[1]; sr += b * M[1]; }
      for (let q = this.shots.length - 1; q >= 0; q--) { const h = this.shots[q]; if (h.p >= h.b.length) { this.shots.splice(q, 1); continue; } const a = h.b[h.p++] * h.g; dl += a; dr += a; sl += a * .1; sr += a * .1; }
      if (B.fx) { const o = this.fx(B.fx, i, B.step, B.len, st, du); l += o[0]; r += o[1]; sl += o[0] * .12; sr += o[1] * .12; }
      let dm = 1; if (B.bite) { /* and the drums through another: ten milliseconds of free hit, then the body comes up */ const x = Math.max(Math.abs(dl), Math.abs(dr)) * this.trim; this.cd += (x - this.cd) * (x > this.cd ? .0023 : .0003); dm = 1.55 * (this.cd > .11 ? (.11 / this.cd) ** .5 : 1); } const dv = Z.drive * (B.bite ? 1.7 : 1); l += dl * dm + Math.tanh(dl * 2.4) * dv; r += dr * dm + Math.tanh(dr * 2.4) * dv; { const p0 = this.t & 1023, a = this.pre[0][p0], b = this.pre[1][p0]; this.pre[0][p0] = sl * Z.rv; this.pre[1][p0] = sr * Z.rv; sl = a; sr = b; }
      /* room: eight lines, dark */
      let sum = 0; const D = this.D, di = this.di, d = this.dl; for (let q = 0; q < 8; q++) { const v = D[q][di[q]]; d[q] += (v - d[q]) * Z.damp; sum += d[q]; } sum *= .25;
      for (let q = 0; q < 8; q++) { D[q][di[q]] = (q & 1 ? sr : sl) + (d[q] - sum) * Z.dec; if (++di[q] >= D[q].length) di[q] = 0; }
      l += (d[0] + d[2] - d[4] + d[6]) * .5; r += (d[1] + d[3] - d[5] + d[7]) * .5;
      const p = this.t & RM; this.rl[p] = l; this.rr[p] = r;
      /* the wrong head */
      let s = this.live || this.op; if (this.op && this.op.len && this.t - this.op.t0 >= this.op.len) { if (!this.live) { this.old = this.op; this.xf = 0; } this.op = null; s = this.live; }
      if (this.old !== null || this.xf < 1) { this.xf += 1 / 90; if (this.xf >= 1) { this.xf = 1; this.old = null; } }
      this.read(s, X); l = X[0]; r = X[1]; if (this.xf < 1) { const lg = this.lag; this.read(this.old, Y); this.lag = lg; l = Y[0] + (l - Y[0]) * this.xf; r = Y[1] + (r - Y[1]) * this.xf; }
      this.t++;
      if (B.fade) { const q = i / B.len, e = q < .35 ? 1 : Math.max(0, 1 - (q - .35) / .62) ** 1.4; l *= e; r *= e; }
      /* master: rumble out, a little warmth, limiter that looks ahead */
      const H = this.hp; H[0] += .0036 * (l - H[0]); H[1] += .0036 * (r - H[1]); l -= H[0]; r -= H[1];
      { const P = this.tp, k = Z.top; P[0] += k * (l - P[0]); P[1] += k * (r - P[1]); l = P[0]; r = P[1]; const m = (l + r) * .5; let s1 = (l - r) * .5; this.sd += .016 * (s1 - this.sd); s1 = (s1 - this.sd) * 1.15; l = m + s1; r = m - s1; }
      const G0 = this.trim; l *= G0; r *= G0; { const a = Math.max(Math.abs(l), Math.abs(r)); this.gl += (a - this.gl) * (a > this.gl ? .002 : .00012); const o = this.gl > .3 ? (.3 / this.gl) ** .35 : 1; l *= o * 1.12; r *= o * 1.12; } l = l / (1 + Math.abs(l) * .13) * 1.06; r = r / (1 + Math.abs(r) * .13) * 1.06;
      const a = Math.max(Math.abs(l), Math.abs(r)), want = a > .84 ? .84 / a : 1; this.lg = want < this.lg ? want : Math.min(1, this.lg + (1 - this.lg) * .00022); this.env += (this.lg - this.env) * .035; const e = Math.min(this.env, 1), q = this.li; let y0 = this.dly[0][q] * e, y1 = this.dly[1][q] * e; this.dly[0][q] = l; this.dly[1][q] = r; this.li = q + 1 >= LA ? 0 : q + 1;
      y0 = y0 > .87 ? .87 : y0 < -.87 ? -.87 : y0; y1 = y1 > .87 ? .87 : y1 < -.87 ? -.87 : y1; ol[w0 + i - from] = y0; or[w0 + i - from] = y1; this.m = Math.max(this.m * .9996, Math.abs(y0));
    }
  }
  nextBar() { this.ei = 0; }
  /* two effects, each with one job. A throw: the last hit of a phrase is sent to a tempo echo that loses its clock when an error lands. A flanger: it opens on the way to the peak and shuts on the one. Both go in before the heads, so errors break them too */
  fx(F, i, step, len, st, du) {
    if (this.E && this.E.id !== F.id) this.E = null; const E = this.E || (this.E = { id: F.id, k: 0, hl: 0, hr: 0, sd: 0, l: new Float32Array(131072), r: new Float32Array(131072), p: 0, d: F.dt * step, s: 0, a: [0, 0, 0, 0], fl: new Float32Array(1024), fr: new Float32Array(1024), h: [0, 0, 0, 0], m: 0, o: [0, 0] });
    const p = E.p++, a = E.a, h = E.h, at = i / step; let on = 0, want = F.dt; for (const t of F.th) if (at >= t[0] && at < t[1]) on = 1; for (const j of F.j) if (at >= j[0] && at < j[1]) want = j[2];
    E.s += (on - E.s) * .004; if (F.sl) { E.sd = on ? 0 : Math.min(1, Math.max(-1, E.sd + F.sl / step / 4)); want *= 1 + E.sd * .9; } E.d += (want * step - E.d) * .00035;
    const g = this.g, q = p - E.d, j = Math.floor(q), u = q - j; let l = 0, r = 0; if (j >= 0) { l = E.l[j & 131071] * (1 - u) + E.l[j + 1 & 131071] * u; r = E.r[j & 131071] * (1 - u) + E.r[j + 1 & 131071] * u; }
    if (F.cr) { if (++E.k >= F.cr) { E.k = 0; E.hl = l; E.hr = r; } l = E.hl; r = E.hr; } a[0] += F.lp * (l - a[0]); a[1] += F.lp * (r - a[1]); a[2] += .035 * (a[0] - a[2]); a[3] += .035 * (a[1] - a[3]); l = a[0] - a[2]; r = a[1] - a[3]; /* each repeat darker and thinner */
    const x = ((st[10][i] + st[11][i]) * g[5] * MIX[5][0] * SN[0] + (st[2][i] + st[3][i]) * g[1] * MIX[1][0] * SN[1] + (st[6][i] + st[7][i]) * g[3] * MIX[3][0] * SN[2]) * .5 * E.s; E.l[p & 131071] = Math.tanh(x + r * F.fb); E.r[p & 131071] = Math.tanh(l * F.fb * 1.04);
    const k = F.wet * (1 - .6 * du); let ol = l * k, or = r * k;
    const m = F.f ? F.f[0] + (F.f[1] - F.f[0]) * i / len : 0; E.m += (m - E.m) * .002;
    if (E.m > .001) { const y0 = st[12][i] * g[6] + st[6][i] * g[3] + st[4][i] * g[2] * .6, y1 = st[13][i] * g[6] + st[7][i] * g[3] + st[5][i] * g[2] * .6; h[0] += .032 * (y0 - h[0]); h[1] += .032 * (y1 - h[1]);
      const z0 = F.f ? F.f[2] + (F.f[3] - F.f[2]) * (F.st ? Math.floor(i / step) * step : i) / len : 0, z = E.z = (E.z || 0) + (z0 - (E.z || 0)) * .003, rd = (B, t) => { const q = p - t, j = Math.floor(q), u = q - j; return B[j & 1023] * (1 - u) + B[j + 1 & 1023] * u; }, e0 = p > 700 ? rd(E.fl, 14 + 330 * z * z) : 0, e1 = p > 700 ? rd(E.fr, 14 + 330 * Math.min(1, z * 1.12) ** 2) : 0;
      E.fl[p & 1023] = Math.tanh(y0 - h[0] + e0 * .72); E.fr[p & 1023] = Math.tanh(y1 - h[1] + e1 * .72); ol += e0 * E.m; or += e1 * E.m; }
    E.o[0] = ol; E.o[1] = or; return E.o;
  }
}

/* ---------- files ---------- */
function wav(chs, bits, sr = SR) { /* chs: [Float32Array...] */
  const n = chs[0].length, C = chs.length, B = bits / 8, buf = new ArrayBuffer(44 + n * C * B), d = new DataView(buf), u = new Uint8Array(buf), str = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); d.setUint32(4, 36 + n * C * B, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, C, true); d.setUint32(24, sr, true); d.setUint32(28, sr * C * B, true); d.setUint16(32, C * B, true); d.setUint16(34, bits, true); str(36, 'data'); d.setUint32(40, n * C * B, true);
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) { const x = clamp(chs[c][i], -1, 1); if (bits === 24) { const v = x * 8388607 | 0; u[o] = v; u[o + 1] = v >> 8; u[o + 2] = v >> 16; o += 3; } else { const dz = (Math.random() - Math.random()) * .7; d.setInt16(o, clamp(Math.round(x * 32766 + dz), -32768, 32767), true); o += 2; } }
  return u;
}
function midi(song) {
  const PPQ = 480, ST = PPQ / 4, trk = VO.map(() => []), T = total(song), GM = [36, 38, 42, 39];
  for (let i = 0; i < T; i++) { const b = barEvents(song, i); for (const e of b.ev) { const on = Math.round((i * song.n + e.s) * ST), v = clamp(Math.round((e.g || .8) * 110), 1, 127); let ns, d = (e.d || e.cut || .5) * ST;
    if (e.v < 3) ns = [GM[e.v]]; else if (e.v === 3) ns = [60 + e.slice]; else if (e.v < 6) ns = [e.n]; else if (e.v === 6) ns = [0, 2, 4, 6].map(q => deg(song, (e.dg || 0) + q) + 12 + (e.key || 0) + song.root); else ns = e.fx ? [] : [0, 7].map(x => x + song.root + (e.ch || 0));
    for (const n of ns) { trk[e.v].push([on, 1, n, v], [on + Math.max(10, Math.round(d)), 0, n, 0]); } } }
  const vl = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }, chunk = (id, b) => [...[...id].map(c => c.charCodeAt(0)), b.length >>> 24, b.length >> 16 & 255, b.length >> 8 & 255, b.length & 255, ...b];
  const us = Math.round(60e6 / (SR * 15 / song.step)), out = [...chunk('MThd', [0, 1, 0, 9, PPQ >> 8, PPQ & 255])]; const push = a => { for (const x of a) out.push(x); };
  push(chunk('MTrk', [0, 255, 88, 4, song.n === 14 ? 7 : song.n / 4, song.n === 14 ? 3 : 2, 24, 8, 0, 255, 81, 3, us >> 16, us >> 8 & 255, us & 255, 0, 255, 47, 0]));
  trk.forEach((t, v) => { t.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const ch = v < 3 ? 9 : v - 3, b = [0, 255, 3, VO[v].length, ...[...VO[v]].map(c => c.charCodeAt(0))]; let p = 0; for (const [at, on, n, vel] of t) { b.push(...vl(at - p), (on ? 144 : 128) | ch, n & 127, vel); p = at; } b.push(0, 255, 47, 0); push(chunk('MTrk', b)); });
  return new Uint8Array(out);
}
/* the whole song through the same bus. each(bar) lets the page draw progress */
function* bounce(bank, song, gains, want) {
  const R = new Renderer(bank), B = new Bus(), T = total(song), n = T * song.bar, L = new Float32Array(n), Rr = new Float32Array(n), st = want ? VO.map(() => [new Float32Array(n), new Float32Array(n)]) : null; R.open(song); if (gains) { B.g.set(gains); B.tg.set(gains); }
  for (let i = 0; i < T; i++) { const b = R.bar(i); B.nextBar(); B.trim = song.trim; B.room = b.room; B.run(b, 0, b.len, L, Rr, i * song.bar); if (st) for (let v = 0; v < 8; v++) { st[v][0].set(b.stems[v * 2], i * song.bar); st[v][1].set(b.stems[v * 2 + 1], i * song.bar); } yield (i + 1) / T; }
  return { L: L.subarray(B.LA), R: Rr.subarray(B.LA), st };
}
G.CORE = { title, best, worth, pace, LEADS, ROOM, TRIM, SR, VO, OPS, NS, compose, total, where, barEvents, Renderer, Bus, wav, midi, bounce, hash, rng, play, bassNote, leadNote, hz, WALK };
})(typeof globalThis !== 'undefined' ? globalThis : self);
