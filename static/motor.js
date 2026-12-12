// VØID_LOOM · STATIC — el SONIDO (Web Audio). "ST-4T 0X60 · C0MB"
// IDM quirúrgico tipo Autechre con los golpes reales del banco de DAEMON (Surge XT, VSCO 2 CE, Freesound CC0), en seco.
// El peine toca el tambor: a 96 BPM, cada semicorchea lee la fila de pines que pasa por el peine en ese instante.
//   PULSO    bombo en 1 y 9 fijos + polimetría 11·7·5·13 que el dato rota cada dos compases
//   PEINE    la densidad de señales bajo el peine decide las notas del bajo FM y los clics de datos
//   FT8      ráfaga de ticks a 1/64 en las ventanas reales de FT8 (cada 15 s en UTC)
//   RAYO     estático de banda ancha → impacto de metales y la batería se pliega
//   ONDA     flanger sobre el drone hacia el cruce · CAMBIO DE RECEPTOR → el dial gira
export const BPM = 96;
const STEP = 60 / BPM / 4;
const USO = ['k_tight', 'k_fm', 's_fmlo', 's_gate', 'h_fmlo', 'h_fm', 'mic1', 'mt6', 'imp1', 'metal1', 'metal3', 'metal5', 'mt0', 'mt1',
  'pad2sus_38', 'pad8five_38', 'tex12', 'rsr0', 'sub2', 'ir_plate'];
const euclid = (k, n, rot = 0) => Array.from({ length: n }, (_, i) => ((i + rot) * k) % n < k);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Motor {
  constructor(ac, seed = 1) {
    this.ac = ac; this.s = seed >>> 0; this.B = {}; this.paso = 0; this.t0 = 0; this.listo = false;
    this.dato = { dens: 0, voz: 0, dom: 0 }; this.ev = [];
    const g = (v = 1) => { const x = ac.createGain(); x.gain.value = v; return x; };
    this.master = g(0.8);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.12;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.06;
    const lpF = ac.createBiquadFilter(); lpF.type = 'lowpass'; lpF.frequency.value = 6000;
    this.mix = g(0.9); this.mix.connect(lpF); lpF.connect(comp); comp.connect(lim); lim.connect(this.master); this.master.connect(ac.destination);
    this.drm = g(1); this.drm.connect(this.mix);
    const sat = ac.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(3 * x); } sat.curve = c;
    const hpS = ac.createBiquadFilter(); hpS.type = 'highpass'; hpS.frequency.value = 200; const par = g(0.4);
    this.drm.connect(sat); sat.connect(hpS); hpS.connect(par); par.connect(this.mix);
    this.duck = g(1); this.duck.connect(this.mix);              // bajo y drone con sidechain del bombo
    this.bas = g(0.85); this.bas.connect(this.duck);
    this.drn = g(0.75); this.drn.connect(this.duck);
    this.ton = g(1.1); this.ton.connect(this.mix);
    this.fx = g(0.9); this.fx.connect(this.mix);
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
  play(id, t, o = {}) {
    const b = this.B[id]; if (!b || t < this.ac.currentTime - 0.01) return null; const ac = this.ac;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    let n = s; if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); n = f; }
    const g = ac.createGain(), v = o.gain ?? 1, d = o.dur || b.duration / (o.rate || 1), fo = o.fout || 0.01;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.fin || 0.002)); g.gain.setValueAtTime(v, t + Math.max(0.003, d - fo)); g.gain.linearRampToValueAtTime(0, t + d);
    const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan || 0));
    n.connect(g); g.connect(p); p.connect(o.bus || this.drm); if (o.plate) p.connect(this.plate);
    s.start(t, o.off || 0); s.stop(t + d + 0.02); return s;
  }
  kick(t, v) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.07);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55 * v, t + 0.001); g.gain.setTargetAtTime(0, t + 0.01, 0.05);
    o.connect(g); g.connect(this.drm); o.start(t); o.stop(t + 0.5);
    this.duck.gain.cancelScheduledValues(t); this.duck.gain.setValueAtTime(0.55, t); this.duck.gain.setTargetAtTime(1, t + 0.01, 0.12); }
  bajo(t, f, d) { const ac = this.ac, car = ac.createOscillator(), mod = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(), h2 = ac.createOscillator(), g2 = ac.createGain();
    car.frequency.setValueAtTime(this.prev, t); car.frequency.setTargetAtTime(f, t, 0.025); mod.frequency.setValueAtTime(this.prev, t); mod.frequency.setTargetAtTime(f, t, 0.025);
    mg.gain.setValueAtTime(f * 2.8, t); mg.gain.setTargetAtTime(f * 0.4, t, 0.06); mod.connect(mg); mg.connect(car.frequency);
    h2.frequency.setValueAtTime(this.prev * 2, t); h2.frequency.setTargetAtTime(f * 2, t, 0.025); g2.gain.value = 0.3; h2.connect(g2); g2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, d * 0.5);
    car.connect(g); g.connect(this.bas); for (const x of [car, mod, h2]) { x.start(t); x.stop(t + d + 0.3); } this.prev = f; }
  drone(t) {
    for (const [pan, rate, off] of [[-0.9, 0.5, 0], [0.9, 0.502, 1.7]]) this.play('pad2sus_38', t, { rate, gain: 0.34, lp: 900, pan, fin: 2.5, fout: 2.5, off, bus: this.drn, dur: 24 });
    this.play('pad8five_38', t, { rate: 0.5, gain: 0.22, lp: 600, fin: 3, fout: 3, bus: this.drn, dur: 24 });
  }
  arranca(t) { this.t0 = t; this.paso = 0; this.ultDrone = -99; }
  programa(hasta) {
    if (!this.listo) return;
    while (this.t0 + this.paso * STEP < hasta) { this.tocaPaso(this.paso, this.t0 + this.paso * STEP); this.paso++; }
  }
  setDato(d) { this.dato = d; }
  rayo(t) { this.ev.push(['rayo', t]); }
  onda(t) { this.ev.push(['onda', t]); }
  cambio(t) { this.ev.push(['cambio', t]); }
  tocaPaso(s, t) {
    const bar = Math.floor(s / 16), st = s % 16, ph = Math.floor(bar / 2), D = this.dato;
    const rot = ph + Math.floor(D.dens * 3) % 3, cyc = (k, n, r) => euclid(k, n, r)[s % n], j = () => (this.R() - 0.5) * 0.004;
    if (t - this.ultDrone > 20) { this.drone(t); this.ultDrone = t; }
    // eventos del dato (rayo, onda, cambio) que caen en este paso
    for (let i = this.ev.length - 1; i >= 0; i--) { const [k, te] = this.ev[i]; if (te > t + STEP) continue; this.ev.splice(i, 1); this.evento(k, Math.max(t, te)); }
    if (st === 0 || st === 8 || cyc(4, 11, rot)) { const v = st === 0 || st === 8 ? 1 : 0.62;
      this.play('k_tight', t + j(), { gain: 0.95 * v, dur: 0.22, fout: 0.03 }); this.play('k_fm', t, { gain: 0.35 * v, lp: 1800, dur: 0.18 }); this.kick(t, v); this.ultK = t; }
    if (cyc(2, 7, rot + 1) && st !== 0 && st !== 8) this.play('s_fmlo', t + 0.003 + j(), { gain: 0.5, lp: 2000, dur: 0.09, fout: 0.012, pan: 0.1, plate: true });
    if (st === 4 || st === 12) this.play('s_gate', t, { gain: 0.42, lp: 2400, dur: 0.07, fout: 0.01, pan: -0.05, plate: true });
    if (cyc(3, 5, rot)) for (let k = 0; k < 1 + (s % 3 === 0 ? 1 : 0); k++)
      this.play('h_fmlo', t + (k * STEP) / 2, { rate: 1 + 0.04 * ((s + k) % 3), gain: 0.3 - 0.08 * k, lp: 2200, dur: 0.04, fout: 0.008, pan: -0.7 + (1.4 * ((s * 3) % 11)) / 10 });
    if (cyc(5, 13, rot + 2) && D.dens > 0.05) this.play('mic1', t + STEP * 0.5, { rate: 0.75 + 0.1 * (s % 4), gain: 0.22, lp: 2000, dur: 0.03, fout: 0.006, pan: 0.6 - (1.2 * ((s * 5) % 13)) / 12 });
    // FT8: ventanas reales de 15 s (UTC); ráfaga al cierre de cada ventana
    const utc = (Date.now() / 1000 + (t - this.ac.currentTime)) % 15;
    if (utc > 12.4 && utc < 12.4 + STEP + 0.001) for (let k = 0; k < 8; k++)
      this.play('h_fm', t + (k * STEP) / 4, { rate: 1.1 - 0.06 * k, gain: 0.08 + 0.025 * k, lp: 2000, dur: 0.03, fout: 0.006, pan: 0.4 });
    // re-secuenciado escrito en plantilla: el último tiempo de cada frase cae de tono a 1/32
    if (bar % 2 === 1 && st >= 12) for (let k = 0; k < 2; k++) { const i = (st - 12) * 2 + k;
      this.play('k_tight', t + (k * STEP) / 2, { rate: 1 - 0.06 * i, gain: 0.7 * Math.pow(0.85, i), dur: STEP / 2, fout: 0.004 });
      this.play('s_fmlo', t + (k * STEP) / 2 + 0.002, { rate: 1 - 0.06 * i, gain: 0.3 * Math.pow(0.85, i), dur: STEP / 2, fout: 0.004, lp: 1800 }); }
    // bajo FM: alturas desde la densidad de voces bajo el peine
    if (euclid(7, 16, 3)[(st + bar) % 16] && D.voz > 0.04) { const sc = [0, 3, 5, 7, 10, 12], f = hz(50) * Math.pow(2, sc[Math.floor(D.voz * 37) % 6] / 12);
      this.bajo(t + 0.002, f, STEP * (st % 4 === 3 ? 1.6 : 0.8)); }
    // la señal dominante (ámbar): granos DTMF en grupos de tres
    if (D.dom > 0.5 && st % 8 === 6) for (let k = 0; k < 3; k++) this.play('tex12', t + (k * STEP) / 2, { gain: 0.3, lp: 1600, dur: 0.025, fin: 0.004, fout: 0.008, off: (s * 0.53 + k * 0.7) % 12, bus: this.ton });
  }
  evento(k, t) {
    if (k === 'rayo') {
      this.play('mt6', t, { gain: 0.6, lp: 2400, rate: 0.8, dur: 1.4, fout: 0.3, bus: this.fx, plate: true });
      this.play('imp1', t, { gain: 0.45, lp: 1800, dur: 1.6, fout: 0.4, bus: this.fx });
      ['metal1', 'metal3', 'metal5', 'mt1', 'mt0'].forEach((id, i) => this.play(id, t + 0.004 * i, { rate: Math.pow(2, (-12 + 3 * i) / 12), gain: 0.3, lp: 2200, dur: 0.35, fout: 0.08, pan: -0.8 + 0.4 * i, bus: this.fx }));
      for (let i = 0; i < 6; i++) this.play('k_tight', t + STEP * 2 + (i * STEP) / 2, { rate: 1 - 0.1 * i, gain: 0.6 * Math.pow(0.85, i), dur: STEP / 2, fout: 0.004 });
    } else if (k === 'onda') {
      this.play('rsr0', t, { gain: 0.3, lp: 3000, bus: this.fx });
    } else if (k === 'cambio') {
      this.play('sub2', t, { gain: 0.3, dur: 1.2, bus: this.fx });
      this.drn.gain.setValueAtTime(0.75, t); this.drn.gain.linearRampToValueAtTime(0.2, t + 0.4); this.drn.gain.linearRampToValueAtTime(0.75, t + 0.9);
    }
  }
}
