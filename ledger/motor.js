// VØID_LOOM · LEDGER — el MOTOR de sonido (Web Audio). Receta aprobada por Toni: LEDGER v6 (4 dic 2026).
// Dark ambient en la línea de Access to Arasaka: los drones mandan, percusión mínima, sin melodía, todo por debajo de ~2 kHz, sin ruido.
// 84 bpm a medio tiempo, Do menor (Do m – La♭ – Fa m – Sol m como masa, un acorde por compás).
//   DRONE     Do grave aditivo con un formante que barre despacio
//   SOMBRA    clúster disonante (segunda menor y tritono) que respira cada ~27 s
//   ALIENTO   sierras desafinadas muy filtradas (<260 Hz) que suben y bajan
//   CORO      coro de formantes oscuro; crece después de cada bloque
//   METAL     granos de una chapa física a 1/4 de velocidad (la textura de Arasaka)
//   PAD       la masa de acordes, muy filtrada
//   LATIDO    un golpe grave y largo por compás; golpe seco cada dos; eco grave donde lo pide la huella de la transacción
//   ESQUIRLA  instantes tonales congelados, una octava o una quinta abajo, donde lo dicta la huella
//   LLUVIA    cada transacción real, un grano grave (más grave cuanto mayor el importe)
//   BLOQUE    impacto, metal que resuena, cascotes y un compás "bajo el agua" (todo filtrado que vuelve a abrirse)
// Funciona igual en vivo (AudioContext) y en la película (OfflineAudioContext).
export const BPM = 84, BEAT = 60 / BPM, BAR = 4 * BEAT, S16 = BEAT / 4;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const PROG = [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-5, -2, 2, 5]], C3 = 48;

function karplus(ctx, f, dur, bright, decay, R) {
  const SR = ctx.sampleRate, n = Math.floor(dur * SR), L = Math.max(4, Math.round(SR / f)), buf = new Float32Array(L), out = ctx.createBuffer(1, n, SR), o = out.getChannelData(0);
  for (let i = 0; i < L; i++) buf[i] = R() * 2 - 1;
  let lp = 0; const a = Math.min(0.95, (700 + 9000 * bright) / SR * 6.28);
  for (let i = 0; i < L; i++) { lp += a * (buf[i] - lp); buf[i] = lp; }
  for (let i = 0; i < n; i++) { const j = i % L, nx = (j + 1) % L; const v = buf[j]; o[i] = v; buf[j] = decay * 0.5 * (v + buf[nx]); }
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); for (let i = 0; i < n; i++) o[i] /= m || 1;
  return out;
}
function respuesta(ctx, dur, damp, pre, R) {
  const SR = ctx.sampleRate, n = Math.floor(dur * SR), b = ctx.createBuffer(2, n, SR), a = Math.min(0.99, damp / SR * 6.28);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const x = (R() * 2 - 1) * Math.exp(-i / SR / (dur / 6.5)); lp += a * (x - lp); lp += a * (x - lp); d[i] = i < pre * SR ? 0 : lp; } }
  return b;
}
const curva = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };

export class Motor {
  constructor(ctx, seed = 1) {
    this.ctx = ctx; let s = seed >>> 0; this.R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const c = ctx, g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; }; this.g = g;
    const bq = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }; this.bq = bq;
    this.master = g(0.55);
    this.agua = bq('lowpass', 9000, 0.9);
    const lp = bq('lowpass', 2400, 0.6), lp2 = bq('lowpass', 2400, 0.6);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001; lim.release.value = 0.15;
    this.salida = g(1);
    this.agua.connect(lp); lp.connect(lp2); lp2.connect(comp); comp.connect(lim); lim.connect(this.salida); this.salida.connect(c.destination);
    this.master.connect(this.agua);
    this.rev = c.createConvolver(); this.rev.buffer = respuesta(c, 7, 1000, 0.045, this.R);
    this.revS = c.createConvolver(); this.revS.buffer = respuesta(c, 1.2, 1400, 0.008, this.R);
    this.sendL = g(1); this.sendS = g(1); this.sendL.connect(this.rev); this.sendS.connect(this.revS);
    const wl = g(0.75), ws = g(0.45); this.rev.connect(wl); this.revS.connect(ws); wl.connect(this.master); ws.connect(this.master);
    this.shaper = curva(2.2); this.shaperG = curva(3.4);
    this.chapa = karplus(c, hz(36), 1.6, 0.22, 0.998, this.R);
    this.chapa2 = karplus(c, hz(37), 1.6, 0.22, 0.998, this.R);
    this.metalB = karplus(c, hz(24), 5, 0.18, 0.9989, this.R);
    this.next = 0; this.bar = 0; this.sinPulso = -1; this.huella = 'a3f9c1e7';
  }
  volumen(v) { this.salida.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  lfo(dest, per, depth, base, t0, fase = 0) {
    const o = this.ctx.createOscillator(), k = this.g(depth); o.frequency.value = 1 / per; o.connect(k); k.connect(dest); dest.value = base; o.start(t0 + fase); return o;
  }
  osc(type, f, t0, dest, v = 1) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; const k = this.g(v); o.connect(k); k.connect(dest); o.start(t0); return o; }

  // ---------------------------------------------------------------- capas sostenidas
  arranca(t0) {
    const c = this.ctx, g = this.g, bq = this.bq;
    this.t0 = t0; this.next = t0;
    const ent = g(0); ent.gain.setValueAtTime(0, t0); ent.gain.linearRampToValueAtTime(1, t0 + 4); ent.connect(this.master);
    const sendLv = g(0.35); ent.connect(sendLv); sendLv.connect(this.sendL);
    // DRONE: Do2 + Sol2 + Do1, sierras por un formante que barre
    const d = g(0.075), dl = bq('lowpass', 620), form = bq('bandpass', 240, 1.4), dsum = g(1);
    for (const [f, v] of [[65.41, 1], [65.62, 0.8], [98.0, 0.55], [32.7, 0.3]]) this.osc('sawtooth', f, t0, dl, v * 0.35);
    dl.connect(form); dl.connect(dsum); form.connect(dsum); dsum.connect(d); d.connect(ent);
    this.lfo(form.frequency, 23, 70, 250, t0);
    for (let k = 1; k < 7; k++) this.osc('sine', 65.41 * k, t0, d, 0.5 / k ** 0.7);
    // SOMBRA
    const so = g(0.1); this.lfo(so.gain, 27, 0.055, 0.1, t0); so.connect(ent);
    this.osc('sine', hz(37), t0, so, 1); this.osc('sine', hz(54) * 1.0006, t0, so, 0.7); this.osc('sine', hz(25), t0, so, 0.25); this.osc('sine', hz(49), t0, so, 0.35);
    // ALIENTO
    const al = g(0.13), a1 = bq('lowpass', 380), a2 = bq('lowpass', 380); a1.connect(a2); a2.connect(al); al.connect(ent);
    this.lfo(al.gain, 19, 0.065, 0.13, t0, 2);
    for (const r of [1, 1.0035, 0.9968, 1.4983, 2.0021]) this.osc('sawtooth', 65.41 * r, t0, a1, 0.25);
    // CORO
    this.coro = g(0.034); const cl = bq('lowpass', 650), csum = g(1), cl2 = bq('lowpass', 700); this.coro.connect(ent);
    for (const [m, dt] of [[48, 0], [55, 0.003], [51, -0.002], [60, 0.001]]) this.osc('sawtooth', hz(m) * (1 + dt), t0, cl, 0.25);
    cl.connect(csum); for (const [f, v] of [[330, 1], [520, 0.7], [250, 0.5]]) { const p = bq('bandpass', f, 7); const pv = g(v * 3); cl.connect(p); p.connect(pv); pv.connect(csum); }
    csum.connect(cl2); cl2.connect(this.coro);
    const cS = g(0.6); this.coro.connect(cS); cS.connect(this.sendL);
  }

  // ---------------------------------------------------------------- eventos
  golpe(t, vel = 1) {   // golpe grave largo
    const c = this.ctx, o = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0);
    ws.curve = this.shaperG; o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.35);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.42 * vel, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
    o.connect(ws); ws.connect(e); e.connect(this.master); const s = this.g(0.12); e.connect(s); s.connect(this.sendS); o.start(t); o.stop(t + 1.45);
  }
  seco(t, vel = 1) {    // golpe seco y oscuro (FM grave, sin ruido)
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = this.g(0), e = this.g(0), f = this.bq('lowpass', 850, 0.7), ws = c.createWaveShaper();
    ws.curve = curva(2.6); o.frequency.setValueAtTime(280, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.06);
    m.frequency.value = 233; mg.gain.setValueAtTime(600, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.08); m.connect(mg); mg.connect(o.frequency);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.3 * vel, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
    o.connect(ws); ws.connect(f); f.connect(e); e.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL);
    o.start(t); m.start(t); o.stop(t + 0.5); m.stop(t + 0.5);
  }
  grano(buf, t, rate, dur, pos, v, pan, dest) {
    const c = this.ctx, b = c.createBufferSource(), e = this.g(0), p = c.createStereoPanner ? c.createStereoPanner() : null, f = this.bq('lowpass', 600, 0.7);
    b.buffer = buf; b.playbackRate.value = rate; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + dur * 0.4); e.gain.linearRampToValueAtTime(0, t + dur);
    b.connect(f); f.connect(e); if (p) { p.pan.value = pan; e.connect(p); p.connect(dest); } else e.connect(dest);
    b.start(t, pos, dur * rate + 0.01); b.stop(t + dur + 0.02);
  }
  acorde(t, ch, dur) {
    const e = this.g(0), f = this.bq('lowpass', 680, 0.6), f2 = this.bq('lowpass', 820, 0.6);
    for (const iv of PROG[ch]) for (const det of [-6, 6]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(C3 + iv) * 2 ** (det / 1200); o.connect(f); o.start(t); o.stop(t + dur + 0.1); }
    f.connect(f2); f2.connect(e); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.028, t + 1.2); e.gain.setValueAtTime(0.028, t + dur - 1.6); e.gain.linearRampToValueAtTime(0, t + dur);
    e.connect(this.master); const s = this.g(0.7); e.connect(s); s.connect(this.sendL);
  }
  esquirla(t, nota, dur) {
    const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), e = this.g(0), f = this.bq('lowpass', 600, 0.6);
    o.type = 'triangle'; o.frequency.value = hz(nota); o2.type = 'sine'; o2.frequency.value = hz(nota) * 1.003;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.05, t + 0.3); e.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f); o2.connect(f); f.connect(e); const s = this.g(1.2); e.connect(s); s.connect(this.sendL); e.connect(this.master);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // una transacción real: un grano grave en la lluvia (alto ∝ importe)
  tx(value, t) {
    if (this.ultTx && t - this.ultTx < 0.09) return; this.ultTx = t;
    const lv = Math.log10(value + 10), f = 1100 / (1 + (lv - 4.5) * 0.6), c = this.ctx, o = c.createOscillator(), e = this.g(0), fl = this.bq('lowpass', 700, 0.7);
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.08 + 0.015 * (lv - 4.5), t + 0.002); e.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    o.connect(fl); fl.connect(e); const dst = this.g(1); if (p) { p.pan.value = this.R() * 1.7 - 0.85; e.connect(p); p.connect(dst); } else e.connect(dst);
    dst.connect(this.master); const s = this.g(0.7); dst.connect(s); s.connect(this.sendL); o.start(t); o.stop(t + 0.08);
    if (value > 1e9) this.grano(this.metalB, t, 0.5, 1.6, 0.05, 0.08, this.R() - 0.5, this.master);
  }
  // un bloque real se cierra
  bloque(t) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0);
    ws.curve = curva(2.2); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(22, t + 0.6);
    o2.frequency.setValueAtTime(184, t); o2.frequency.exponentialRampToValueAtTime(44, t + 0.6);
    const m2 = this.g(0.45); o2.connect(m2); m2.connect(ws); o.connect(ws); ws.connect(e);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.75, t + 0.003); e.gain.exponentialRampToValueAtTime(0.001, t + 5);
    e.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL); o.start(t); o2.start(t); o.stop(t + 5.1); o2.stop(t + 5.1);
    for (const r of [1, 0.75, 0.5]) this.grano(this.metalB, t + 0.01, r, 4.5, 0.0, 0.22, (this.R() - 0.5) * 0.6, this.master);
    for (let k = 0; k < 70; k++) { const tk = t + 0.06 + (k / 70) ** 1.6 * 4; const b = c.createOscillator(), be = this.g(0), p = c.createStereoPanner ? c.createStereoPanner() : null;
      b.frequency.value = 150 + this.R() * 330; be.gain.setValueAtTime(0, tk); be.gain.linearRampToValueAtTime((0.05 + this.R() * 0.12) * (1 - k / 80), tk + 0.002); be.gain.exponentialRampToValueAtTime(0.0005, tk + 0.03);
      b.connect(be); if (p) { p.pan.value = this.R() * 1.8 - 0.9; be.connect(p); p.connect(this.master); } else be.connect(this.master); b.start(tk); b.stop(tk + 0.04); }
    // un compás bajo el agua
    const a = this.agua.frequency; a.cancelScheduledValues(t); a.setValueAtTime(9000, t + 0.3); a.exponentialRampToValueAtTime(380, t + 0.6); a.setValueAtTime(420, t + BAR - 0.6); a.exponentialRampToValueAtTime(9000, t + BAR);
    if (this.coro) { this.coro.gain.cancelScheduledValues(t); this.coro.gain.setValueAtTime(0.034, t); this.coro.gain.linearRampToValueAtTime(0.05, t + 3); this.coro.gain.linearRampToValueAtTime(0.034, t + 30); }
    this.sinPulso = t + BAR;
  }
  // (película) crescendo invertido antes de un bloque que ya se sabe que llega
  preBloque(t) {
    const e = this.g(0), f = this.bq('lowpass', 600, 0.6);
    for (const iv of PROG[0]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(C3 + iv - 12); o.connect(f); o.start(t - BAR); o.stop(t + 0.05); }
    f.connect(e); e.gain.setValueAtTime(0.0001, t - BAR); e.gain.exponentialRampToValueAtTime(0.09, t - 0.02); e.gain.linearRampToValueAtTime(0, t + 0.04);
    e.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL);
  }
  setPlano(tipo, t) {
    if (!this.coro) return; const v = tipo === 'CENIT' ? 1.3 : tipo === 'CHARCO' ? 1.15 : 1; this.sendL.gain.setTargetAtTime(v, t, 1.5);
  }

  // ---------------------------------------------------------------- programación por compases (con antelación)
  programa(hasta, { huella } = {}) {
    if (huella) this.huella = huella;
    while (this.next < hasta) {
      const t = this.next, b = this.bar, hx = this.huella, H = (i) => parseInt(hx[(b * 3 + i) % hx.length], 16) || 0;
      this.acorde(t, b % 4, BAR + 1.8);
      if (b >= 2 && t >= this.sinPulso) {
        this.golpe(t, 1);
        if (b % 2 === 1) this.seco(t + 10 * S16 + (this.R() - 0.5) * 0.006, 0.55);
        if (H(0) > 9) this.golpe(t + 11 * S16, 0.45);
      }
      if (H(1) % 2 === 0) { const ch = PROG[b % 4]; this.esquirla(t + (H(2) % 8) * S16 * 2, C3 + ch[H(3) % 4] - (H(4) > 7 ? 12 : 19), (1 + (H(5) % 4) * 0.8) * BEAT); }
      for (let k = 0; k < 110; k++) { const tk = t + this.R() * BAR; this.grano(this.R() < 0.6 ? this.chapa : this.chapa2, tk, 0.25, 0.06 + this.R() * 0.16, this.R() * 1.2, 0.16, this.R() * 1.6 - 0.8, this.master); }
      this.next += BAR; this.bar++;
    }
  }
}
