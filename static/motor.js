// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · el SONIDO (Web Audio). "NF-L0 0X60 · N41R0B1"
// Skill void-loom-idm-quirurgico (aprobada): golpes reales del banco de DAEMON, en seco, con lógica tipo Autechre.
// Pulso en 1 y 9 + polimetría 11·7·5·13 que el aire rota cada dos compases; re-secuenciado en plantilla; bajo FM; drone.
// La textura de datos son granos de 25 ms de la RADIO REAL que escucha el receptor.
//   LÍNEA       todo el aire: la polimetría sigue viva en registro bajo, ticks que se abren cuando el aire se llena,
//               granos dispersos del ruido, la raíz sola y larga, el drone delante. Nunca se para.
//   EXTRACCIÓN  una voz: impacto, batería completa con cuerpo y ráfagas, bajo FM protagonista, granos densos de la voz.
export const BPM = 96;
export const STEP = 60 / BPM / 4, BAR = 16 * STEP;
const USO = ['k_tight', 'k_fm', 's_fmlo', 's_gate', 'h_fmlo', 'h_fm', 'mic1', 'mt6', 'imp1', 'metal1', 'metal3', 'metal5', 'mt0', 'mt1',
  'pad2sus_38', 'pad8five_38', 'rsr0', 'sub2', 'ir_plate'];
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
    this.dens = 0; this.ex = null; this.radio = null;
    const g = (v = 1) => { const x = ac.createGain(); x.gain.value = v; return x; };
    this.master = g(0.8);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.12;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.06;
    const lpF = ac.createBiquadFilter(); lpF.type = 'lowpass'; lpF.frequency.value = 6000;
    this.mix = g(0.9); this.mix.connect(lpF); lpF.connect(comp); comp.connect(lim); lim.connect(this.master); this.master.connect(ac.destination);
    this.drm = g(1); this.drm.connect(this.mix);
    const sat = ac.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(3 * x); } sat.curve = c;
    const hpS = ac.createBiquadFilter(); hpS.type = 'highpass'; hpS.frequency.value = 200; const par = g(0.55);
    this.drm.connect(sat); sat.connect(hpS); hpS.connect(par); par.connect(this.mix);
    this.duck = g(1); this.duck.connect(this.mix);
    this.bas = g(0.8); this.bas.connect(this.duck);
    this.drnLvl = g(1.15); this.drnLvl.connect(this.duck); this.drn = g(0.75); this.drn.connect(this.drnLvl);
    // la radio real: banda de voz, sin soplido
    const h1 = ac.createBiquadFilter(); h1.type = 'highpass'; h1.frequency.value = 300; const l1 = ac.createBiquadFilter(); l1.type = 'lowpass'; l1.frequency.value = 2600;
    this.rad = g(1.5); this.rad.connect(h1); h1.connect(l1); l1.connect(this.mix);
    this.fx = g(0.9); this.fx.connect(this.mix);
    // LA VOZ: la radio real, limpia y en su banda, se oye entera durante la extracción
    const h2 = ac.createBiquadFilter(); h2.type = 'highpass'; h2.frequency.value = 280; const l2 = ac.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = 3200;
    const vc = ac.createDynamicsCompressor(); vc.threshold.value = -24; vc.ratio.value = 4; vc.attack.value = 0.005; vc.release.value = 0.15;
    this.vozBus = g(0.9); this.vozBus.connect(h2); h2.connect(l2); l2.connect(vc); vc.connect(this.duck);
    this.voz = null;
    this.plate = ac.createConvolver(); const pg = g(0.07); this.plate.connect(pg); pg.connect(this.mix);
    this.prev = hz(50);
  }
  R() { return (this.s = (this.s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  async cargar(base, prog) {
    let n = 0; const man = await (await fetch(base + 'bank.json')).json(); const by = {}; for (const s of man.sounds) by[s.id] = s;
    await Promise.all(USO.map(async (id) => { const ab = await (await fetch(base + by[id].file)).arrayBuffer(); this.B[id] = await this.ac.decodeAudioData(ab); prog && prog(++n, USO.length); }));
    const ir = this.B.ir_plate, L = Math.min(ir.length, Math.floor(0.6 * ir.sampleRate)), cut = this.ac.createBuffer(2, L, ir.sampleRate);
    for (let ch = 0; ch < 2; ch++) cut.getChannelData(ch).set(ir.getChannelData(Math.min(ch, ir.numberOfChannels - 1)).subarray(0, L));
    this.plate.buffer = cut; this.listo = true;
  }
  volumen(v) { this.master.gain.setTargetAtTime(v, this.ac.currentTime, 0.05); }
  // la radio real más reciente (Float32 -1..1 a su frecuencia de muestreo): de ahí salen los granos
  setRadio(x, sr) { if (!x || x.length < sr * 0.5) return; const b = this.ac.createBuffer(1, x.length, Math.max(8000, Math.min(96000, sr))); b.getChannelData(0).set(x); this.radio = b; }
  setDato(d) { this.dens = Math.max(0, Math.min(14, Math.round((d.dens || 0) * 14))); }
  // tiempo (reloj de audio) del primer compás que empieza después de t
  compasTras(t) { return this.t0 + Math.ceil((t - this.t0) / BAR - 1e-6) * BAR; }
  // programa una extracción de 'bars' compases que empieza en el compás t0 (reloj de audio)
  extraccion(t0, bars = 4, vz = null) {
    const t1 = t0 + bars * BAR; this.ex = { t0, t1 };
    // el dial: se sintoniza la voz durante la anticipación (FM limpia que barre y se fija)
    { const ac = this.ac, ta = Math.max(ac.currentTime, t0 - 2.45), o = ac.createOscillator(), md = ac.createOscillator(), mg = ac.createGain(), gg = ac.createGain();
      o.frequency.setValueAtTime(180, ta); o.frequency.setTargetAtTime(700, ta, 0.6); md.frequency.setValueAtTime(362, ta); md.frequency.setTargetAtTime(1407, ta, 0.6);
      mg.gain.value = 300; md.connect(mg); mg.connect(o.frequency); gg.gain.setValueAtTime(0, ta); gg.gain.linearRampToValueAtTime(0.06, ta + 0.3); gg.gain.setValueAtTime(0.06, t0 - 0.4); gg.gain.linearRampToValueAtTime(0, t0);
      o.connect(gg); gg.connect(this.fx); o.start(ta); md.start(ta); o.stop(t0 + 0.05); md.stop(t0 + 0.05); }
    // la voz real, limpia: suena entera mientras ocupa el muro
    if (vz && vz.x && vz.x.length > vz.sr) {
      const x = limpiaVoz(vz.x), sr = Math.max(8000, Math.min(96000, vz.sr)), b = this.ac.createBuffer(1, x.length, sr); b.getChannelData(0).set(x);
      const dur = Math.min(b.duration, t1 - t0 + 0.9), off = Math.max(0, b.duration - dur);
      this.voz = { x, sr, t0, off }; this.play(null, t0, { buf: b, off, dur, gain: 0.95, fin: 0.03, fout: 0.9, bus: this.vozBus });
    }
    this.play('rsr0', Math.max(this.ac.currentTime, t0 - 2.668), { gain: 0.3, lp: 3000, bus: this.fx });
    const dg = this.drnLvl.gain; dg.setValueAtTime(1.15, Math.max(this.ac.currentTime, t0 - 0.6)); dg.linearRampToValueAtTime(1.25, t0 - 0.05); dg.linearRampToValueAtTime(0.7, t0 + 0.2);
    dg.setValueAtTime(0.7, t1 - 0.3); dg.linearRampToValueAtTime(1.15, t1 + 0.8);
    this.play('mt6', t0, { gain: 0.6, lp: 2400, rate: 0.8, dur: 1.4, fout: 0.3, bus: this.fx, plate: true });
    this.play('imp1', t0, { gain: 0.45, lp: 1800, dur: 1.6, fout: 0.4, bus: this.fx });
    ['metal1', 'metal3', 'metal5', 'mt1', 'mt0'].forEach((id, i) => this.play(id, t0 + 0.004 * i, { rate: Math.pow(2, (-12 + 3 * i) / 12), gain: 0.3, lp: 2200, dur: 0.35, fout: 0.08, pan: -0.8 + 0.4 * i, bus: this.fx }));
    for (let i = 0; i < 6; i++) this.play('k_tight', t0 + STEP * 2 + (i * STEP) / 2, { rate: 1 - 0.1 * i, gain: 0.6 * Math.pow(0.85, i), dur: STEP / 2, fout: 0.004 });
    // la vuelta: el dial, con sub2 debajo
    this.play('sub2', t1 - 0.5, { gain: 0.3, dur: 1.2, bus: this.fx });
    return { t0, t1 };
  }
  play(id, t, o = {}) {
    const b = o.buf || this.B[id]; if (!b || t < this.ac.currentTime - 0.01) return null; const ac = this.ac;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    let n = s; if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
    const g = ac.createGain(), v = o.gain ?? 1, d = o.dur || b.duration / (o.rate || 1), fo = o.fout || 0.01;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.fin || 0.002)); g.gain.setValueAtTime(v, t + Math.max(0.003, d - fo)); g.gain.linearRampToValueAtTime(0, t + d);
    const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan || 0));
    n.connect(g); g.connect(p); p.connect(o.bus || this.drm); if (o.plate) p.connect(this.plate);
    s.start(t, Math.max(0, o.off || 0)); s.stop(t + d + 0.02); return s;
  }
  kick(t, v) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.07);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * v, t + 0.001); g.gain.setTargetAtTime(0, t + 0.01, 0.05);
    o.connect(g); g.connect(this.drm); o.start(t); o.stop(t + 0.5);
    this.duck.gain.cancelScheduledValues(t); this.duck.gain.setValueAtTime(0.55, t); this.duck.gain.setTargetAtTime(1, t + 0.01, 0.12); }
  bajo(t, f0, f, d, vel = 0.42, idx = 2.8) { const ac = this.ac, car = ac.createOscillator(), mod = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(), h2 = ac.createOscillator(), g2 = ac.createGain();
    car.frequency.setValueAtTime(f0, t); car.frequency.setTargetAtTime(f, t, 0.025); mod.frequency.setValueAtTime(f0, t); mod.frequency.setTargetAtTime(f, t, 0.025);
    mg.gain.setValueAtTime(f * idx, t); mg.gain.setTargetAtTime(f * 0.4, t, 0.06); mod.connect(mg); mg.connect(car.frequency);
    h2.frequency.setValueAtTime(f0 * 2, t); h2.frequency.setTargetAtTime(f * 2, t, 0.025); g2.gain.value = 0.3; h2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, d * 0.5);
    car.connect(g); g.connect(this.bas); for (const x of [car, mod, h2]) { x.start(t); x.stop(t + d + 0.3); } }
  drone(t) {
    for (const [pan, rate, off] of [[-0.9, 0.5, 0], [0.9, 0.502, 1.7]]) this.play('pad2sus_38', t, { rate, gain: 0.34, lp: 900, pan, fin: 2.5, fout: 2.5, off, bus: this.drn, dur: 24 });
    this.play('pad8five_38', t, { rate: 0.5, gain: 0.22, lp: 600, fin: 3, fout: 3, bus: this.drn, dur: 24 });
  }
  arranca(t) { this.t0 = t; this.paso = 0; this.ultDrone = -99; }
  programa(hasta) { if (!this.listo) return; while (this.t0 + this.paso * STEP < hasta) { this.tocaPaso(this.paso, this.t0 + this.paso * STEP); this.paso++; } }
  grano(t, off, gain, pan) { if (!this.radio) return; const L = 0.025, o = Math.max(0, Math.min(this.radio.duration - L, off));
    this.play(null, t, { buf: this.radio, off: o, dur: L, gain, pan, fin: 0.012, fout: 0.012, bus: this.rad }); }
  tocaPaso(s, t) {
    const bar = Math.floor(s / 16), st = s % 16, ph = Math.floor(bar / 2), voz = this.dens;
    const E = !!(this.ex && t >= this.ex.t0 - 0.001 && t < this.ex.t1 - 0.001);
    const rot = ph + (voz % 3), cyc = (k, n, r) => euclid(k, n, r)[s % n], j = (sd = 0.0018) => (this.R() - 0.5) * 2 * sd;
    if (t - this.ultDrone > 20) { this.drone(t); this.ultDrone = t; }
    // BOMBO: 1 y 9 siempre; el ciclo de 11 solo con una voz
    if (st === 0 || st === 8 || (E && cyc(4, 11, rot))) { const v = (st === 0 || st === 8 ? 1 : 0.62) * (E ? 1 : 0.78);
      this.play('k_tight', t + j(), { gain: 0.95 * v, dur: E ? 0.22 : 0.16, fout: 0.03 }); this.play('k_fm', t, { gain: 0.35 * v, lp: E ? 1800 : 1100, dur: 0.18 }); this.kick(t, v); }
    // CUERPO
    if (E && cyc(2, 7, rot + 1) && st !== 0 && st !== 8) this.play('s_fmlo', t + 0.003 + j(), { gain: 0.5, lp: 2000, dur: 0.09, fout: 0.012, pan: 0.1, plate: true });
    if (E && (st === 4 || st === 12)) this.play('s_gate', t, { gain: 0.42, lp: 2400, dur: 0.07, fout: 0.01, pan: -0.05, plate: true });
    if (!E && st === 12 && bar % 2 === 1) this.play('s_fmlo', t + j(), { gain: 0.2, lp: 900, dur: 0.07, fout: 0.02, pan: -0.3 });
    // TICKS: ciclo de 5 en los dos estados
    if (cyc(3, 5, rot)) for (let k = 0; k < 1 + (E && s % 3 === 0 ? 1 : 0); k++)
      this.play('h_fmlo', t + (k * STEP) / 2 + j(0.001), { rate: 1 + 0.04 * ((s + k) % 3) - (E ? 0 : 0.12), gain: E ? 0.3 - 0.08 * k : 0.1 + (0.08 * voz) / 14,
        lp: E ? 2200 : 1300, dur: E ? 0.04 : 0.03, fout: 0.008, pan: Math.max(-1, Math.min(1, (-0.7 + (1.4 * ((s * 3) % 11)) / 10) * (E ? 1 : 1.25))) });
    // CLICS: ciclo de 13
    if (cyc(5, 13, rot + 2)) this.play('mic1', t + STEP * 0.5, { rate: 0.75 + 0.1 * (s % 4), gain: E ? 0.22 : 0.12, lp: E ? 2000 : 1400, dur: 0.03, fout: 0.006, pan: 0.6 - (1.2 * ((s * 5) % 13)) / 12 });
    // FT8 con una voz: ráfaga a 1/64 al cierre de la ventana
    if (E && bar % 2 === 0 && st === 12) for (let k = 0; k < 8; k++) this.play('h_fm', t + (k * STEP) / 4, { rate: 1.1 - 0.06 * k, gain: 0.08 + 0.025 * k, lp: 2000, dur: 0.03, fout: 0.006, pan: 0.4 });
    // re-secuenciado en plantilla: el último tiempo de la frase cae de tono a 1/32 (suave en la línea)
    if (bar % 2 === 1 && st >= 12 && (E || bar % 4 === 1)) for (let k = 0; k < 2; k++) { const i = (st - 12) * 2 + k, gg = E ? 1 : 0.6;
      this.play('k_tight', t + (k * STEP) / 2, { rate: 1 - 0.06 * i, gain: 0.7 * Math.pow(E ? 0.85 : 0.78, i) * gg, dur: STEP / 2, fout: 0.004 });
      this.play('s_fmlo', t + (k * STEP) / 2 + 0.002, { rate: 1 - 0.06 * i, gain: 0.3 * Math.pow(0.85, i) * gg, dur: STEP / 2, fout: 0.004, lp: 1800 }); }
    // BAJO FM: protagonista con una voz; en la línea, la raíz sola y larga
    const root = hz(50);
    if (E && euclid(7, 16, 3)[(st + bar) % 16] && voz > 3) { const f = root * Math.pow(2, [0, 3, 5, 7, 10, 12][voz % 6] / 12);
      this.bajo(t + 0.002, this.prev, f, STEP * (st % 4 === 3 ? 1.6 : 0.8)); this.prev = f; }
    else if (!E && (st === 0 || st === 8) && bar % 2 === 0) { this.bajo(t + 0.002, root, root, STEP * 5, 0.3, 0.6); this.prev = root; }
    // GRANOS de la radio real
    if (this.radio) {
      const D = this.radio.duration;
      if (E) { if (s % 2 === 0) for (let k = 0; k < 3; k++) this.grano(t + (k * STEP) / 3, D - 1.2 + ((s * STEP + k * STEP / 3) % 1.0), 0.34, 0); }
      else if ((Math.floor(s / 2) % 3 !== 0 && s % 4 === 2) || voz > 9) for (let k = 0; k < 2; k++)
        this.grano(t + (k * STEP) / 2, (s * 0.53 + k * 0.7) % Math.max(0.1, D - 0.1), 0.2, -0.8 + (1.6 * ((s * 7 + k * 3) % 13)) / 12);
    }
  }
}
