// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · el SONIDO (Web Audio). "NF-L0 0X60 · N41R0B1"
// Skill void-loom-idm-quirurgico (aprobada): golpes reales del banco de DAEMON, en seco, con lógica tipo Autechre.
// Pulso en 1 y 9 + polimetría 11·7·5·13 que el aire rota cada dos compases; re-secuenciado en plantilla; bajo FM; drone.
// La textura de datos son granos de 25 ms de la RADIO REAL que escucha el receptor.
//   LÍNEA       todo el aire: la polimetría sigue viva en registro bajo, ticks que se abren cuando el aire se llena,
//               granos dispersos del ruido, la raíz sola y larga, el drone delante. Nunca se para.
//   EXTRACCIÓN  una voz: impacto, batería completa con cuerpo y ráfagas, bajo FM protagonista, granos densos de la voz.
export const BPM = 96;
export const STEP = 60 / BPM / 4, BAR = 16 * STEP;
const USO = ['mt6', 'pad2sus_38', 'sub2'];
const euclid = (k, n, rot = 0) => Array.from({ length: n }, (_, i) => ((i + rot) * k) % n < k);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// puerta espectral: quita el soplido de onda corta y deja la voz (STFT 512, salto 128)
function fft(re, im) { const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
      re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } }
export function limpiaVoz(x) {
  const N = 512, H = 128, w = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const F = Math.max(1, Math.floor((x.length - N) / H)), mags = [], specs = [];
  for (let f = 0; f < F; f++) { const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < N; i++) re[i] = x[f * H + i] * w[i]; fft(re, im);
    const m = new Float32Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) m[k] = Math.hypot(re[k], im[k]); mags.push(m); specs.push([re, im]); }
  const prof = new Float32Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) { const col = mags.map((m) => m[k]).sort((a, b) => a - b); prof[k] = col[Math.floor(col.length * 0.3)]; }
  const out = new Float32Array(x.length), nrm = new Float32Array(x.length);
  for (let f = 0; f < F; f++) { const [re, im] = specs[f];
    for (let k = 0; k <= N / 2; k++) { const m = mags[f][k], g = Math.max(0.05, (m - 1.8 * prof[k]) / (m + 1e-9)); re[k] *= g; im[k] *= g; if (k > 0 && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
    for (let i = 0; i < N; i++) im[i] = -im[i]; fft(re, im);
    for (let i = 0; i < N; i++) { out[f * H + i] += (re[i] / N) * w[i]; nrm[f * H + i] += w[i] * w[i]; } }
  let pk = 1e-6; for (let i = 0; i < out.length; i++) { out[i] /= Math.max(nrm[i], 1e-3); pk = Math.max(pk, Math.abs(out[i])); }
  for (let i = 0; i < out.length; i++) out[i] /= pk; return out;
}

export class Motor {
  constructor(ac, seed = 1) {
    this.ac = ac; this.s = seed >>> 0; this.B = {}; this.paso = 0; this.t0 = 0; this.listo = false;
    this.ex = null; this.voz = null; this.nuevos = 0;
    const g = (v = 1) => { const x = ac.createGain(); x.gain.value = v; return x; };
    this.master = g(0.8);
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    const lpF = ac.createBiquadFilter(); lpF.type = 'lowpass'; lpF.frequency.value = 6000;
    this.mix = g(1); this.mix.connect(lpF); lpF.connect(lim); lim.connect(this.master); this.master.connect(ac.destination);
    // el aire: banco de tonos puros + drone, con su nivel (se retira en la extracción) y un leve sidechain del golpe
    this.aireLvl = g(0); this.aireLvl.connect(this.mix); this.duck = g(1); this.duck.connect(this.aireLvl);
    this.parc = []; this.dron = g(0.5); this.dron.connect(this.duck);
    const lpA = ac.createBiquadFilter(); lpA.type = 'lowpass'; lpA.frequency.value = 1400; lpA.connect(this.duck);
    for (let i = 0; i < 14; i++) { const o = ac.createOscillator(), gg = g(0), p = ac.createStereoPanner(); o.type = 'sine'; o.frequency.value = 110; o.connect(gg); gg.connect(p); p.connect(lpA); o.start(); this.parc.push({ o, g: gg, p, bin: -1 }); }
    this.puls = g(0.9); this.puls.connect(this.mix);
    this.fx = g(0.9); this.fx.connect(this.mix);
    const h2 = ac.createBiquadFilter(); h2.type = 'highpass'; h2.frequency.value = 280; const l2 = ac.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = 3200;
    const vc = ac.createDynamicsCompressor(); vc.threshold.value = -24; vc.ratio.value = 4; vc.attack.value = 0.005; vc.release.value = 0.15;
    this.vozBus = g(1.0); this.vozBus.connect(h2); h2.connect(l2); l2.connect(vc); vc.connect(this.mix);
    this.media = new Float32Array(1024); this.nf = 0;
  }
  R() { return (this.s = (this.s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  async cargar(base, prog) {
    let n = 0; const man = await (await fetch(base + 'bank.json')).json(); const by = {}; for (const s of man.sounds) by[s.id] = s;
    await Promise.all(USO.map(async (id) => { const ab = await (await fetch(base + by[id].file)).arrayBuffer(); this.B[id] = await this.ac.decodeAudioData(ab); prog && prog(++n, USO.length); }));
    this.listo = true;
  }
  volumen(v) { this.master.gain.setTargetAtTime(v, this.ac.currentTime, 0.05); }
  setRadio() {}
  setDato(d) { this.nuevos = d.nuevos || 0; }
  // cada fila real del waterfall (dB sobre el suelo x4): los tonos respiran con ella
  setFila(e) {
    if (!this.listo) return; const ac = this.ac, now = ac.currentTime; this.nf++;
    for (let i = 0; i < 1024; i++) this.media[i] += (e[i] - this.media[i]) * 0.02;
    if (this.nf % 80 === 1) {                                  // cada ~10 s: las 14 emisoras más fuertes ahora
      const idx = Array.from(this.media.keys()).filter((i) => i > 14).sort((a, b) => this.media[b] - this.media[a]).slice(0, 14);
      idx.forEach((bin, k) => { const P = this.parc[k]; if (P.bin === bin) return; P.bin = bin;
        const o = (((bin + 0.5) * 30) / 1024 / 30) * 3.2, gr = Math.round(o * 5), midi = 38 + 12 * Math.floor(gr / 5) + [0, 3, 5, 7, 10][gr % 5];
        P.o.frequency.setTargetAtTime(hz(midi), now, 0.8); P.p.pan.setTargetAtTime(-0.8 + (1.6 * bin) / 1024, now, 0.5); });
    }
    const top = Math.max(1, this.media[this.parc[0].bin] || 1);
    for (const P of this.parc) { if (P.bin < 0) continue; const niv = Math.min(1, e[P.bin] / 160), a = 0.07 * Math.pow(Math.max(0, this.media[P.bin]) / top, 0.7);
      P.g.gain.setTargetAtTime(niv * a, now, 0.12); }
  }
  compasTras(t) { return this.t0 + Math.ceil((t - this.t0) / BAR - 1e-6) * BAR; }
  golpe(t, v) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.setTargetAtTime(40, t, 0.02);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75 * v, t + 0.001); g.gain.setTargetAtTime(0, t + 0.004, 0.09);
    o.connect(g); g.connect(this.puls); o.start(t); o.stop(t + 0.6);
    this.duck.gain.cancelScheduledValues(t); this.duck.gain.setValueAtTime(0.75, t); this.duck.gain.setTargetAtTime(1, t + 0.01, 0.15); }
  clic(t, f, v, pan = 0, d = 0.012) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner();
    o.frequency.value = f; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.0004); g.gain.setTargetAtTime(0, t + 0.0006, d / 4);
    o.connect(g); g.connect(p); p.connect(this.puls); o.start(t); o.stop(t + d + 0.02); }
  play(id, t, o = {}) {
    const b = o.buf || this.B[id]; if (!b || t < this.ac.currentTime - 0.01) return null; const ac = this.ac;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    let n = s; if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
    const g = ac.createGain(), v = o.gain ?? 1, d = o.dur || b.duration / (o.rate || 1), fo = o.fout || 0.01;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.fin || 0.002)); g.gain.setValueAtTime(v, t + Math.max(0.003, d - fo)); g.gain.linearRampToValueAtTime(0, t + d);
    const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan || 0));
    n.connect(g); g.connect(p); p.connect(o.bus || this.fx); s.start(t, Math.max(0, o.off || 0)); s.stop(t + d + 0.02); return s;
  }
  extraccion(t0, bars = 4, vz = null) {
    const t1 = t0 + bars * BAR, ac = this.ac; this.ex = { t0, t1 };
    // el dial
    { const ta = Math.max(ac.currentTime, t0 - 2.45), o = ac.createOscillator(), md = ac.createOscillator(), mg = ac.createGain(), gg = ac.createGain();
      o.frequency.setValueAtTime(180, ta); o.frequency.setTargetAtTime(700, ta, 0.6); md.frequency.setValueAtTime(362, ta); md.frequency.setTargetAtTime(1407, ta, 0.6);
      mg.gain.value = 300; md.connect(mg); mg.connect(o.frequency); gg.gain.setValueAtTime(0, ta); gg.gain.linearRampToValueAtTime(0.06, ta + 0.3); gg.gain.setValueAtTime(0.06, t0 - 0.4); gg.gain.linearRampToValueAtTime(0, t0);
      o.connect(gg); gg.connect(this.fx); o.start(ta); md.start(ta); o.stop(t0 + 0.05); md.stop(t0 + 0.05); }
    // el aire se retira y vuelve
    const L = this.aireLvl.gain; L.setValueAtTime(1, Math.max(ac.currentTime, t0 - 0.4)); L.linearRampToValueAtTime(1.15, t0 - 0.05); L.linearRampToValueAtTime(0.22, t0 + 0.15);
    L.setValueAtTime(0.22, t1 - 0.3); L.linearRampToValueAtTime(1, t1 + 1.2);
    this.play('mt6', t0, { gain: 0.45, lp: 1800, rate: 0.7, dur: 1.4, fout: 0.5 });
    this.play('sub2', t1 - 0.3, { gain: 0.25, dur: 1.2 });
    // la voz real, limpia, y un clic en cada arranque de sílaba
    if (vz && vz.x && vz.x.length > vz.sr) {
      const x = limpiaVoz(vz.x), sr = Math.max(8000, Math.min(96000, vz.sr)), b = ac.createBuffer(1, x.length, sr); b.getChannelData(0).set(x);
      const dur = Math.min(b.duration, t1 - t0 + 0.9), off = Math.max(0, b.duration - dur);
      this.voz = { x, sr, t0, off }; this.play(null, t0, { buf: b, off, dur, gain: 1.0, fin: 0.02, fout: 0.9, bus: this.vozBus });
      const w = Math.floor(0.02 * sr), hop = Math.floor(0.005 * sr), i0 = Math.floor(off * sr), ev = [];
      let acc = 0; for (let i = i0; i < x.length; i++) { acc += Math.abs(x[i]) - (i - w >= i0 ? Math.abs(x[i - w]) : 0); if ((i - i0) % hop === 0) ev.push(acc / w); }
      const thr = ev.slice().sort((a, b2) => a - b2)[Math.floor(ev.length * 0.7)]; let last = -1;
      for (let k = 1; k < ev.length; k++) { const tt = (k * hop) / sr; if (ev[k] > thr && ev[k - 1] <= thr && tt - last > 0.12 && tt < t1 - t0) { this.clic(t0 + tt, 620, 0.09, 0, 0.01); last = tt; } }
    }
    return { t0, t1 };
  }
  arranca(t) { this.t0 = t; this.paso = 0; const L = this.aireLvl.gain; L.setValueAtTime(0, t); L.linearRampToValueAtTime(1, t + 1.5);
    for (const [pan, rate, off] of [[-0.9, 0.5, 0], [0.9, 0.502, 1.7]]) this.dronar(t, pan, rate, off); }
  dronar(t, pan, rate, off) { const b = this.B.pad2sus_38; if (!b) return; const s = this.ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate;
    const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const p = this.ac.createStereoPanner(); p.pan.value = pan; const g = this.ac.createGain(); g.gain.value = 0.32;
    s.connect(f); f.connect(g); g.connect(p); p.connect(this.dron); s.start(t, off); }
  programa(hasta) { if (!this.listo) return; while (this.t0 + this.paso * STEP < hasta) { this.tocaPaso(this.paso, this.t0 + this.paso * STEP); this.paso++; } }
  tocaPaso(s, t) {
    const st = s % 16, bar = Math.floor(s / 16), E = !!(this.ex && t >= this.ex.t0 - 0.001 && t < this.ex.t1 - 0.001);
    if (st === 0 || st === 8) this.golpe(t, st === 0 ? 0.8 : 0.55);
    if (E) return;
    if (this.nuevos > 2 || euclid(3, 16, Math.floor(s / 32))[st]) this.clic(t + 0.002, 700 + 60 * (s % 5), 0.1 + 0.04 * Math.min(3, this.nuevos), -0.6 + (1.2 * ((s * 5) % 13)) / 12);
    if (st === 15 && bar % 2 === 1) for (let q = 0; q < 4; q++) this.clic(t + (q * STEP) / 4, 900 - 90 * q, 0.07, 0.3);
  }
}
