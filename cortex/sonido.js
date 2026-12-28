// VØID_LOOM · CORTEX — sonido.js
// 85 frases (17 medias horas × 5 cables) en una sola rejilla, notas de mano y el cortador. Reloj, cambio de frase a compás y
// cortador vienen del motor de BLIND SPOT. Todo se programa en tiempo absoluto: igual en vivo que en render.
import { abre } from './imagen.js';
export const VOZ = ['s', 'p', 'k', 'b', 'd'];                       // Fp2-F4 cuerdas · F4-C4 percusión · C4-P4 bombo · P4-O2 bajo · C4-A1 dron
const NIV = [.95, 1.0, 1.02, .82, .95], ESC = [0, 3, 5, 7, 10];
// [largo, paso de origen, repeticiones, tono por repetición, al revés]
const CUT = [[[4, 0], [2, 4], [2, 4], [3, 10], [3, 10], [2, 12, 8, -.05]], [[3, 0], [3, 4], [2, 0, 4, .06], [4, 8], [1, 4, 3], [3, 12, 6, -.04]], [[2, 0], [1, 2, 4], [5, 4], [2, 12, 0, 0, 1], [3, 8], [3, 8, 9, .03]], [[6, 0], [2, 6, 6, -.08], [4, 8], [4, 12, 0, 0, 1]], [[1, 0], [1, 0], [2, 4], [4, 0, 0, 0, 1], [4, 4], [4, 14, 16, .02]], [[5, 0], [5, 3], [3, 8, 2, 0], [3, 4, 12, -.03]]];
export async function crearSonido(ac, base = '') {
  const M = await fetch(base + 'banco.json').then((r) => r.json()), PQ = {}, paq = (i) => PQ[i] || (PQ[i] = fetch(base + `snd/${i}.bin`).then((r) => { if (!r.ok) throw Error('snd'); return r.arrayBuffer(); }).then(abre)), LOOP = M.loop, ST = M.st, BAR = ST * 16, raw = {}, buf = {}, rev = {};
  const baja = (n) => raw[n] || (raw[n] = (async () => { const a = await paq(1); if (a.tiene(n)) return a(n); return (await paq(2))(n); })());
  const deco = (n) => buf[n] || (buf[n] = baja(n).then((b) => ac.decodeAudioData(b.slice(0))).then((b) => { buf[n].b = b; return b; }));
  const G = (v = 1) => { const g = ac.createGain(); g.gain.value = v; return g; }, BQ = (t, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
  // ---- mesa
  const sum = G(.9), mundo = G(1), mlp = BQ('lowpass', 16000), mhp = BQ('highpass', 20), c1 = ac.createDynamicsCompressor(), c2 = ac.createDynamicsCompressor(), an = ac.createAnalyser(), vol = G(1), fin = G(.62);
  c1.threshold.value = -11; c1.ratio.value = 2; c1.attack.value = .018; c1.release.value = .16; c1.knee.value = 8; c2.threshold.value = -4; c2.ratio.value = 20; c2.attack.value = .001; c2.release.value = .08; c2.knee.value = 0; an.fftSize = 1024;
  mundo.connect(mlp).connect(mhp).connect(sum); sum.connect(c1).connect(c2).connect(fin).connect(vol); vol.connect(an); vol.connect(ac.destination);
  // sala de hormigón, oscura
  const ir = ac.createBuffer(2, ac.sampleRate * 5 | 0, ac.sampleRate); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let l = 0, l2 = 0; for (let i = 0; i < x.length; i++) { const e = i / ac.sampleRate, k = .30 * Math.exp(-e * .9) + .05; l += (rn() * 2 - 1 - l) * k; l2 += (l - l2) * k; x[i] = l2 * Math.exp(-e * 1.25) * Math.min(1, e / .02); } }
  const cv = ac.createConvolver(); cv.buffer = ir; const sala = G(1), vh = BQ('highpass', 170), sOut = G(1.5); sala.connect(vh).connect(cv).connect(sOut).connect(sum);
  const mano = G(.95), mS = G(.42); mano.connect(sum); mano.connect(mS).connect(sala); const mw = G(.10); mundo.connect(mw).connect(sala);
  const v = VOZ.map((id, i) => { const lb = G(1), dk = G(1), lp = BQ('lowpass', i === 1 ? 14000 : 7000), g = G(0), a = ac.createAnalyser(); a.fftSize = 512; lb.connect(dk); dk.connect(lp).connect(g); g.connect(mundo); g.connect(a); return { id, i, lb, dk, lp, g, a, k: -1, src: null, on: false, pend: null }; });
  let t0 = 0, dueño = null; const S = {};
  const off = (T) => .1 + (((T - t0) % LOOP) + LOOP) % LOOP;
  const pon = (o, k, T) => { const b = buf[o.id + k] && buf[o.id + k].b; if (!b || o.k === k) return; const s = ac.createBufferSource(), e = G(0); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LOOP; e.gain.setValueAtTime(0, T - .004); e.gain.linearRampToValueAtTime(1, T + .004); s.connect(e).connect(o.lb); s.start(Math.max(0, T - .004), off(T - .004)); if (o.src) { o.src.e.gain.setValueAtTime(1, T - .004); o.src.e.gain.linearRampToValueAtTime(0, T + .006); o.src.s.stop(T + .03); } o.src = { s, e }; o.k = k; };
  const flip = (n) => { if (rev[n]) return rev[n]; const b = buf[n].b, r = ac.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(b.getChannelData(c).slice().reverse()); const ks = Object.keys(rev); if (ks.length > 8) delete rev[ks[0]]; return rev[n] = r; };
  Object.assign(S, {
    M, LOOP, ST, BAR, v, baja, deco, ac, mlp, get t0() { return t0; },
    async prepara(ini = [4]) { await Promise.all([...M.notas.flatMap((m) => [0, 1, 2, 3, 4].map((c) => deco(`n${c}_${m}`))), ...['hit', 'rise', 'on', 'off', 'dream'].map(deco), ...ini.flatMap((k) => VOZ.map((x) => deco(x + k)))]); },
    resto() { paq(2).catch(() => { delete PQ[2]; for (const k in raw) if (!(buf[k] && buf[k].b)) delete raw[k]; }); },
    empieza(T) { t0 = T; const s = ac.createBufferSource(), g = G(0); s.buffer = buf.dream.b; s.loop = true; s.loopStart = .15; s.loopEnd = 16.15; s.connect(g).connect(sum); s.start(T, .15); S.sueño = g; g.gain.setTargetAtTime(.9, T, 2.5); },
    // pide la frase k y avisa cuando está decodificada; libera las lejanas
    lista(k) { let ok = true; for (const x of VOZ) { const n = x + k; if (!buf[n]) deco(n).catch(() => { delete buf[n]; delete raw[n]; }); if (!(buf[n] && buf[n].b)) ok = false; } const ks = Object.keys(buf).filter((n) => /^[spkbd]\d+$/.test(n) && buf[n].b); if (ks.length > 45) for (const n of ks) { const q = +n.slice(1); if (q !== k && !v.some((o) => o.k === q) && Math.abs(q - k) > 4) delete buf[n]; } return ok; },
    frase(k, T) { for (const o of v) pon(o, k, T); },
    nivel(i, on, T, tau = .012) { const o = v[i]; if (o.on === on) return; o.on = on; o.g.gain.cancelScheduledValues(T); o.g.gain.setTargetAtTime(on ? NIV[i] : 0, T, on ? .004 : tau); },
    abre(x, T) { v.forEach((o, i) => o.lp.frequency.setTargetAtTime([1500, 7000, 5200, 420, 1300][i] * 2 ** (x * [3, 1.2, 0, 2.6, 2.6][i]), T, .05)); mw.gain.setTargetAtTime(.07 + .30 * x, T, .1); },
    nota(k, c, vel, T, { baja: bj = 0, corta = 0, grave = 0, pan = null } = {}) { const m = 39 + 12 * Math.floor(k / 5) + ESC[k % 5] + M.tr[S.tono ?? 4] + grave + (c === 3 || c === 2 ? 0 : 12) - (m2(k, c)), n = M.notas.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a), b = buf[`n${c}_${n}`]; if (!b || !b.b) return; const s = ac.createBufferSource(), g = G(0), p = ac.createStereoPanner(), l = BQ('lowpass', bj || 900 + 5200 * vel); s.buffer = b.b; s.playbackRate.value = 2 ** ((m - n) / 12); p.pan.value = pan ?? (k / 16 * 1.4 - .7); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vel * .62, T + .0015); if (corta) { g.gain.setValueAtTime(vel * .62, T + corta); g.gain.linearRampToValueAtTime(0, T + corta + .006); } s.connect(l).connect(g).connect(p).connect(mano); s.start(T); if (corta) s.stop(T + corta + .02); },
    fx(n, T, g = 1, { rate = 1, seco = false, off: o = 0 } = {}) { const b = buf[n] && buf[n].b; if (!b) return null; const s = ac.createBufferSource(), q = G(g); s.buffer = b; s.playbackRate.value = rate; s.connect(q).connect(sum); if (!seco) q.connect(mS); s.start(T, o); return { s, q }; },
    // agacha todo lo demás en cada bombo
    agacha(k, tb) { for (const h of M.hits['k' + k] || []) { const d = (((h - (tb - t0)) % LOOP) + LOOP) % LOOP; if (d >= ST * 4 - 1e-6) continue; const t = tb + d; for (const [i, x] of [[3, .34], [4, .45], [0, .72]]) { const g = v[i].dk.gain; g.setTargetAtTime(x, t, .004); g.setTargetAtTime(1, t + .035, .08); } } },
    // CORTADOR: vuelve a secuenciar un compás de lo que suena
    corta(i, tb, r) { const o = v[i]; if (o.k < 0 || !o.on) return []; const n = o.id + o.k, b = buf[n] && buf[n].b; if (!b) return []; const c = CUT[r % CUT.length], comp = Math.round((tb - t0) / BAR) % 2, ev = []; let p = 0; o.lb.gain.setTargetAtTime(0, tb - .002, .0008); o.lb.gain.setTargetAtTime(1, tb + BAR - .002, .0008);
      for (const [L, so, rep = 1, ps = 0, rv = 0] of c) { const m = Math.max(1, rep), d = L * ST / m; for (let j = 0; j < m; j++) { const t = tb + p * ST + j * d, s = ac.createBufferSource(), e = G(0), of = .1 + comp * BAR + so * ST; s.buffer = rv ? flip(n) : b; s.playbackRate.value = Math.max(.3, 1 + ps * j); const a = m > 1 ? .95 - .4 * Math.abs(j / m - .3) : 1; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .0015); e.gain.setValueAtTime(a, t + d - .003); e.gain.linearRampToValueAtTime(0, t + d); s.connect(e).connect(o.dk); s.start(t, rv ? Math.max(0, b.duration - of - d) : of, d * 1.6); s.stop(t + d + .005); ev.push(t); } p += L; } return ev; },
    // la carga: el mundo se cierra mientras la mano aguanta
    carga(T) { const r = S.fx('rise', T, .0001, { rate: 1.3 }); if (r) { r.q.gain.setValueAtTime(.0001, T); r.q.gain.linearRampToValueAtTime(.55, T + 3.3); } S.r = r; mlp.frequency.cancelScheduledValues(T); mlp.frequency.setTargetAtTime(420, T + .1, 1.1); mhp.frequency.setTargetAtTime(130, T + .3, 1.2); },
    suelta(T, c) { if (S.r) { S.r.q.gain.cancelScheduledValues(T); S.r.q.gain.setTargetAtTime(0, T, .012); S.r.s.stop(T + .2); S.r = null; } mlp.frequency.cancelScheduledValues(T); mlp.frequency.setTargetAtTime(16000, T, .006); mhp.frequency.cancelScheduledValues(T); mhp.frequency.setTargetAtTime(20, T, .006); if (c > .3) S.fx('hit', T, .35 + .6 * c); },
    volumen(x) { vol.gain.setTargetAtTime(x, ac.currentTime, .05); },
    niveles() { const d = S._d || (S._d = new Float32Array(512)); return v.map((o) => { o.a.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; return Math.min(1, Math.sqrt(s / 512) * 4); }); },
  });
  const m2 = (k, c) => (c === 0 && k > 11 ? 12 : 0);
  return S;
}
