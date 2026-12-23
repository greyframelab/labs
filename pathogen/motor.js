// VØID_LOOM · PATHOGEN — el MOTOR de sonido (Web Audio). Receta P4TH0G3N v1 · ficha "ref - Access to Arasaka" (solo audio).
// 98 BPM en medio tiempo, pedal en La#. Todo por debajo de ~2 kHz, sin ruido. El DATO manda:
//   CUERPO     dron aditivo en pedal con formante que barre, sombra de 2.ª menor y tritono, sub y pad de sierras filtradas
//   RESPIRA    sin mordidas, la herida solo respira: un latido sordo cada dos tiempos
//   MORDIDA    cada URL nueva: reverb invertida que crece hacia el golpe, impacto, 808 que cae 5 semitonos y chapa granulada;
//              después el cuerpo reacciona unos compases (bombos rotos, golpe seco en el 3, clics finos, Reese troceado) y se calma
//   CAÍDA      cada URL tumbada: el sonido se hunde bajo el agua un compás, una esquirla fría desciende y el pulso se detiene
//   ACTIVIDAD  cuantas más URLs vivas, más se abre el pad y más clics hay en la trama
// Funciona igual en vivo (AudioContext) y en la película (OfflineAudioContext).
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const P = 34, F0 = hz(P);                    // La#1 = 58,3 Hz
export const BPM = 98;
const PATRON = [[0, 6, 10, 13], [0, 3, 10, 14], [0, 6, 9, 11, 13], [0, 7, 10, 15], [0, 3, 6, 10]];
const PUERTA = [[1,1,0,1, 0,0,1,0, 1,0,1,1, 0,1,0,0], [1,0,1,1, 0,1,0,0, 1,1,0,1, 0,0,1,0]];
const euclid = (k, n, r = 0) => Array.from({ length: n }, (_, i) => ((i + r) * k) % n < k);
const CLICS = [euclid(5, 16, 0), euclid(7, 16, 3), euclid(6, 16, 1)];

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
// la cola de la mordida al revés: parciales del pedal que batan y crecen hacia el impacto (sin ruido)
function invertida(ctx, R) {
  const SR = ctx.sampleRate, n = Math.floor(1.6 * SR), b = ctx.createBuffer(2, n, SR);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c);
    const P = [1, 2, 3, 4, 6].map((k) => ({ f: F0 * k * (1 + (R() - 0.5) * 0.006), a: 1 / k ** 0.9, ph: R() * 6.28 }));
    for (let i = 0; i < n; i++) { const t = i / SR; let v = 0; for (const p of P) v += p.a * Math.sin(p.ph + 6.2832 * p.f * t);
      d[i] = Math.tanh(1.3 * v) * ((i / n) ** 3) * 0.6; } }
  return b;
}
const curva = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };

export class Motor {
  constructor(ctx, seed = 1) {
    this.ctx = ctx; let s = seed >>> 0; this.R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const c = ctx, g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; }; this.g = g;
    const bq = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }; this.bq = bq;
    this.master = g(0.6);
    this.agua = bq('lowpass', 9000, 0.9);
    const lp = bq('lowpass', 2600, 0.6);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -22; comp.ratio.value = 3; comp.attack.value = 0.015; comp.release.value = 0.35;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001; lim.release.value = 0.12;
    this.salida = g(1);
    this.master.connect(this.agua); this.agua.connect(lp); lp.connect(comp); comp.connect(lim); lim.connect(this.salida); this.salida.connect(c.destination);
    this.rev = c.createConvolver(); this.rev.buffer = respuesta(c, 6.0, 1700, 0.03, this.R);
    this.revS = c.createConvolver(); this.revS.buffer = respuesta(c, 1.2, 3000, 0.008, this.R);
    this.sendL = g(1); this.sendS = g(1); this.sendL.connect(this.rev); this.sendS.connect(this.revS);
    const wl = g(0.85), ws = g(0.3); this.rev.connect(wl); this.revS.connect(ws); wl.connect(this.master); ws.connect(this.master);
    // bus de batería con saturación paralela (para que el bombo se oiga en altavoces pequeños)
    this.bat = g(1); this.batF = bq('lowpass', 16000, 0.7); this.batG = g(1); this.bat.connect(this.batF); this.batF.connect(this.batG); this.batG.connect(this.master);
    const sp = c.createWaveShaper(); sp.curve = curva(3.5); const sph = bq('highpass', 180), spg = g(0.75);
    this.batG.connect(sp); sp.connect(sph); sph.connect(spg); spg.connect(this.master); const bs = g(0.3); this.batG.connect(bs); bs.connect(this.sendS);
    this.chapa = [hz(P + 24), hz(P + 24) * 1.37, hz(P + 24) * 1.91].map((f) => karplus(c, f, 2.5, 0.25, 0.998, this.R));
    this.inv = invertida(c, this.R);
    this.BEAT = 60 / BPM; this.BAR = 4 * this.BEAT; this.S16 = this.BEAT / 4;
    this.energia = 0; this.tE = 0; this.act = 0.5; this.next = 0; this.bar = 0; this.pausa = 0;
  }
  volumen(v) { this.salida.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  osc(type, f, t0, dest, v = 1) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; const k = this.g(v); o.connect(k); k.connect(dest); o.start(t0); return o; }
  lfo(dest, per, depth, base, t0) { const o = this.ctx.createOscillator(), k = this.g(depth); o.frequency.value = 1 / per; o.connect(k); k.connect(dest); dest.value = base; o.start(t0); return o; }

  // ---------------------------------------------------------------- el cuerpo (capas sostenidas)
  arranca(t0) {
    const c = this.ctx, g = this.g, bq = this.bq;
    this.t0 = t0; this.next = t0 + 0.05;
    const mg = c.createChannelMerger(2), dly = c.createDelay(0.05); dly.delayTime.value = 0.011; mg.connect(this.master); this.ancho = g(1);
    this.ancho.connect(mg, 0, 0); this.ancho.connect(dly); dly.connect(mg, 0, 1);
    const ent = g(0); ent.gain.setValueAtTime(0, t0); ent.gain.linearRampToValueAtTime(1, t0 + 4); ent.connect(this.ancho);
    const lv = g(0.55); ent.connect(lv); lv.connect(this.sendL); this.ent = ent;
    // DRON aditivo en pedal: parciales por un formante que barre (periodo 48 s)
    const d = g(0.17), form = bq('bandpass', 380, 1.4), dl = bq('lowpass', 1400), dsum = g(1);
    for (let k = 1; k <= 18; k++) { const f = F0 * k; if (f > 1900) break; this.osc('sine', f, t0, dl, 0.8 / k ** 0.85); }
    for (const [f, v] of [[F0 * 2, 1], [F0 * 2 * 1.004, 0.8], [F0 * 3, 0.5]]) this.osc('sawtooth', f, t0, form, v * 0.3);
    dl.connect(dsum); form.connect(dsum); dsum.connect(d); d.connect(ent);
    this.lfo(form.frequency, 48, 300, 420, t0);
    // SOMBRA: segunda menor y tritono, respiran despacio
    const so = g(0.1); this.lfo(so.gain, 41, 0.07, 0.1, t0); so.connect(ent);
    for (const [m, v] of [[P + 13, 1], [P + 18, 0.6], [P + 25, 0.3]]) this.osc('sine', hz(m), t0, so, v);
    // SUB
    this.sub = g(0.1); this.osc('sine', F0, t0, this.sub, 1); this.sub.connect(ent);
    // MASA GRAVE (Detection): racimo de sierras en el pedal y la quinta, filtro que respira cada 37 s
    this.masa = g(0.09); const mf = bq('lowpass', 180, 1.1), mw = c.createWaveShaper(); mw.curve = curva(1.3);
    for (const [f, ct] of [[F0, -9], [F0, 7], [F0 * 1.5, -4], [F0 * 1.5, 5], [F0 * 2, 0]]) { const o = this.osc('sawtooth', f, t0, mf, f > F0 * 1.9 ? 0.12 : 0.22); o.detune.value = ct; }
    mf.connect(mw); mw.connect(this.masa); this.masa.connect(ent); this.lfo(mf.frequency, 37, 110, 190, t0); this.lfo(this.masa.gain, 23, 0.035, 0.09, t0);
    // DRON ALTO lejano: novena menor y quinta muy suaves, solo a la sala larga (el aire de la herida)
    const al = g(0.045), alf = bq('lowpass', 900, 0.5); for (const [m, ct] of [[P + 31, -5], [P + 37, 6], [P + 43, -3]]) { const o = this.osc('triangle', hz(m), t0, alf, 0.5); o.detune.value = ct; }
    alf.connect(al); al.connect(this.sendL); this.lfo(al.gain, 53, 0.03, 0.045, t0);
    // PAD de sierras desafinadas (La# menor) en dos filtros; la actividad lo abre
    this.pad = g(0.06); this.padF = bq('lowpass', 430, 0.6); const p2 = bq('lowpass', 1300, 0.5); this.padF.connect(p2); p2.connect(this.pad); this.pad.connect(ent);
    for (const m of [P + 12, P + 15, P + 19, P + 24]) for (const det of [-7, -2, 3, 8]) { const o = this.osc('sawtooth', hz(m), t0, this.padF, 0.12); o.detune.value = det; }
    // CAPA TEMBLOROSA (desde la mordida): pad abierto troceado a 1/16
    this.trem = g(0); this.tremG = g(0); const tb = bq('bandpass', 900, 0.7); p2.connect(tb); tb.connect(this.tremG); this.tremG.connect(this.trem); this.trem.connect(ent);
    // REESE troceado con puerta (la infección que se propaga por las pistas)
    this.reese = g(0); this.reeseG = g(0); const rl = bq('lowpass', 950, 0.8), rw = c.createWaveShaper(); rw.curve = curva(1.6);
    for (const [f, ct] of [[F0, 0], [F0, 11], [F0 * 2, -6]]) { const o = this.osc('sawtooth', f, t0, rl, f > F0 * 1.5 ? 0.18 : 0.3); o.detune.value = ct; }
    rl.connect(rw); rw.connect(this.reeseG); this.reeseG.connect(this.reese); this.reese.connect(this.bat);
    // CORO de formantes (el pasaje): sierras por dos formantes de 'o', todo por debajo de ~1 kHz
    this.coro = g(0); const f1 = bq('bandpass', 480, 6), f2 = bq('bandpass', 860, 7), cs = g(1);
    for (const [m, d] of [[P + 24, -6], [P + 27, 4], [P + 31, -3], [P + 36, 7]]) { const o = this.osc('sawtooth', hz(m), t0, cs, 0.2); o.detune.value = d; }
    cs.connect(f1); cs.connect(f2); f1.connect(this.coro); f2.connect(this.coro); this.coro.connect(ent); const cl = g(0.6); this.coro.connect(cl); cl.connect(this.sendL);
    this.actividad(this.act, t0);
  }
  // cuántas URLs vivas hay (0..1): abre el pad y llena la trama
  actividad(a, t) {
    this.act = Math.max(0, Math.min(1, a)); if (!this.padF) return;
    this.padF.frequency.setTargetAtTime(300 + 420 * this.act, t, 6); this.pad.gain.setTargetAtTime(0.06 + 0.04 * this.act, t, 6);
  }

  // ---------------------------------------------------------------- instrumentos
  bombo(t, vel = 1, tail = 0.3, f0 = 150) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), e = this.g(0), ws = c.createWaveShaper(), m2 = this.g(0.3);
    ws.curve = curva(1.8); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(F0, t + 0.09);
    o2.frequency.setValueAtTime(f0 * 2, t); o2.frequency.exponentialRampToValueAtTime(F0 * 2, t + 0.09);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.75 * vel, t + 0.002); e.gain.exponentialRampToValueAtTime(0.001, t + tail * 3);
    o.connect(ws); o2.connect(m2); m2.connect(ws); ws.connect(e); e.connect(this.bat); o.start(t); o2.start(t); o.stop(t + tail * 3 + 0.05); o2.stop(t + tail * 3 + 0.05);
    const k = c.createOscillator(), ke = this.g(0); k.frequency.value = 500; ke.gain.setValueAtTime(0.12 * vel, t); ke.gain.exponentialRampToValueAtTime(0.001, t + 0.01); k.connect(ke); ke.connect(this.bat); k.start(t); k.stop(t + 0.02);
  }
  seco(t, vel = 1) {   // golpe seco en lugar de caja: seno 240→125 + FM, saturado, paso bajo 1,6 kHz
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = this.g(0), e = this.g(0), f = this.bq('lowpass', 1600, 0.7), ws = c.createWaveShaper();
    ws.curve = curva(2.6); o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(125, t + 0.06);
    m.frequency.value = 310; mg.gain.setValueAtTime(320, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.06); m.connect(mg); mg.connect(o.frequency);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5 * vel, t + 0.001); e.gain.exponentialRampToValueAtTime(0.0008, t + 0.4);
    o.connect(ws); ws.connect(f); f.connect(e); e.connect(this.bat); const s = this.g(0.35); e.connect(s); s.connect(this.sendL);
    o.start(t); m.start(t); o.stop(t + 0.45); m.stop(t + 0.45);
  }
  clic(t, f, vel, pan) {
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = this.g(f * 1.4), e = this.g(0), lp = this.bq('lowpass', 4200, 0.7), p = c.createStereoPanner();
    o.frequency.value = f; m.frequency.value = f * 1.5; m.connect(mg); mg.connect(o.frequency);
    e.gain.setValueAtTime(vel, t); e.gain.exponentialRampToValueAtTime(0.0005, t + 0.012); p.pan.value = pan;
    o.connect(lp); lp.connect(e); e.connect(p); p.connect(this.bat); o.start(t); m.start(t); o.stop(t + 0.02); m.stop(t + 0.02);
  }
  latido(t, vel = 0.4) { this.bombo(t, vel, 0.22, 90); }
  bajo(t, semi = 0, dur = 0.9, slide = 0, vel = 1) {   // 808 afinado al pedal, con glissando opcional (Evasion)
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0), m2 = this.g(0.3), f = F0 * 2 ** (semi / 12);
    ws.curve = curva(1.6); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * 2 ** (slide / 12), t + dur * 0.8);
    o2.frequency.setValueAtTime(f * 2, t + 0.03); if (slide) o2.frequency.exponentialRampToValueAtTime(f * 2 * 2 ** (slide / 12), t + dur * 0.8);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.32 * vel, t + 0.004); e.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.2);
    o.connect(ws); o2.connect(m2); m2.connect(ws); ws.connect(e); e.connect(this.bat); o.start(t); o2.start(t); o.stop(t + dur + 0.5); o2.stop(t + dur + 0.5);
  }
  hat(t, vel = 1) {   // seis cuadradas inarmónicas tipo 909, paso banda 5–8,5 kHz, muy bajo
    const c = this.ctx, e = this.g(0), bp = this.bq('bandpass', 6800, 1.2);
    for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + 0.06); }
    e.gain.setValueAtTime(0.014 * vel, t); e.gain.exponentialRampToValueAtTime(0.0003, t + 0.04); bp.connect(e); e.connect(this.bat);
  }
  grano(buf, t, rate, dur, pos, v, pan) {
    const c = this.ctx, b = c.createBufferSource(), e = this.g(0), p = c.createStereoPanner(), f = this.bq('lowpass', 1900, 0.7);
    b.buffer = buf; b.playbackRate.value = rate; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + dur * 0.4); e.gain.linearRampToValueAtTime(0, t + dur);
    p.pan.value = pan; b.connect(f); f.connect(e); e.connect(p); p.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL);
    b.start(t, Math.min(pos, buf.duration - 0.1), dur * rate + 0.01); b.stop(t + dur + 0.02);
  }
  textura(t, v) {   // chapa de Karplus granulada a 1/4 de velocidad: el metal húmedo de fondo, un compás
    for (let k = 0; k < 10; k++) { const tk = t + this.R() * this.BAR; this.grano(this.chapa[k % 3], tk, 0.25, 0.12 + this.R() * 0.3, this.R() * 1.5, v * (0.6 + this.R() * 0.4), this.R() * 1.4 - 0.7); }
  }
  glis(t, semis = 5, dur = 2.4, vel = 1) {      // 808 con glissando: la infección baja al cuerpo
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0), m2 = this.g(0.35);
    const f = F0 * 2; ws.curve = curva(1.7);
    o.frequency.setValueAtTime(f * 3, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o.frequency.exponentialRampToValueAtTime(f * 2 ** (-semis / 12), t + dur * 0.7);
    o2.frequency.setValueAtTime(f * 2, t + 0.03); o2.frequency.exponentialRampToValueAtTime(f * 2 * 2 ** (-semis / 12), t + dur * 0.7);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.42 * vel, t + 0.004); e.gain.setTargetAtTime(0.0001, t + dur * 0.45, dur * 0.25);
    o.connect(ws); o2.connect(m2); m2.connect(ws); ws.connect(e); e.connect(this.master); o.start(t); o2.start(t); o.stop(t + dur + 0.6); o2.stop(t + dur + 0.6);
  }

  // ---------------------------------------------------------------- eventos del dato
  // MORDIDA en el instante t (la reverb invertida empieza 1,6 s antes: llamar con t ≥ ahora + 1,6)
  mordida(t) {
    const c = this.ctx, b = c.createBufferSource(), e = this.g(0.5); b.buffer = this.inv; b.connect(e); e.connect(this.master); b.start(Math.max(c.currentTime, t - this.inv.duration));
    // impacto: seno que cae desde 4× al pedal + octava, saturado
    const o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), ie = this.g(0), m2 = this.g(0.5);
    ws.curve = curva(2.2); o.frequency.setValueAtTime(F0 * 4, t); o.frequency.exponentialRampToValueAtTime(F0, t + 0.15);
    o2.frequency.setValueAtTime(F0 * 8, t); o2.frequency.exponentialRampToValueAtTime(F0 * 2, t + 0.15);
    ie.gain.setValueAtTime(0, t); ie.gain.linearRampToValueAtTime(0.7, t + 0.003); ie.gain.exponentialRampToValueAtTime(0.001, t + 3);
    o.connect(ws); o2.connect(m2); m2.connect(ws); ws.connect(ie); ie.connect(this.master); const s = this.g(0.4); ie.connect(s); s.connect(this.sendL);
    o.start(t); o2.start(t); o.stop(t + 3.1); o2.stop(t + 3.1);
    this.glis(t + 0.01, 5, 2.4, 0.8);
    for (let k = 0; k < 140; k++) { const tk = t + 0.05 + Math.pow(this.R(), 1.6) * 4.8; this.grano(this.chapa[k % 3], tk, 0.25, 0.03 + this.R() * 0.11, this.R() * 0.6, 0.16 * Math.exp(-(tk - t) / 1.8), this.R() * 1.6 - 0.8); }
    // el cuerpo reacciona: la trama se enciende a partir del siguiente compás
    this.energia = 1; this.tE = t; this.mordidaT = t; this.salto = t;
    this.trem.gain.cancelScheduledValues(t); this.trem.gain.setValueAtTime(0, t); this.trem.gain.linearRampToValueAtTime(0.5, t + this.BAR); this.trem.gain.setTargetAtTime(0, t + 5 * this.BAR, 4);
  }
  // CAÍDA: alguien tumbó una URL. Bajo el agua un compás, esquirla fría que desciende, el pulso se para
  caida(t) {
    const a = this.agua.frequency, B = this.BAR; a.cancelScheduledValues(t); a.setValueAtTime(9000, t); a.exponentialRampToValueAtTime(320, t + 0.5); a.setValueAtTime(340, t + B - 0.5); a.exponentialRampToValueAtTime(9000, t + B);
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = this.g(0), e = this.g(0), lp = this.bq('lowpass', 1800, 0.7);
    o.frequency.setValueAtTime(hz(P + 36), t); o.frequency.exponentialRampToValueAtTime(hz(P + 24), t + 1.8); m.frequency.setValueAtTime(hz(P + 36) * 1.41, t); m.frequency.exponentialRampToValueAtTime(hz(P + 24) * 1.41, t + 1.8);
    mg.gain.setValueAtTime(400, t); mg.gain.exponentialRampToValueAtTime(5, t + 1.5); m.connect(mg); mg.connect(o.frequency);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.12, t + 0.02); e.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
    o.connect(lp); lp.connect(e); e.connect(this.master); const s = this.g(0.9); e.connect(s); s.connect(this.sendL); o.start(t); m.start(t); o.stop(t + 2.5); m.stop(t + 2.5);
    this.glis(t + 0.02, 7, 3.0, 0.55);
    this.pausa = t + B;
  }

  // ---------------------------------------------------------------- estructura en bloques (como los temas de la ficha)
  // ciclo de 32 compases (~78 s): ATMÓSFERA 8 · BLOQUE A 8 · PASAJE 8 · BLOQUE B 8. Los drones mandan; siempre hay pulso.
  // Una mordida salta al bloque siguiente con batería; una caída hunde un compás bajo el agua.
  seccion(b) { const k = b % 32; return k < 8 ? 'ATMOS' : k < 16 ? 'A' : k < 24 ? 'PASAJE' : 'B'; }
  programa(hasta) {
    while (this.next < hasta) {
      const t = this.next, S = this.S16, B = this.BAR, BT = this.BEAT;
      if (this.salto && t >= this.salto) { const k = this.bar % 32; if (k < 8 || (k >= 16 && k < 24)) this.bar += (k < 8 ? 8 - k : 24 - k); this.salto = 0; }
      const b = this.bar, sec = this.seccion(b), k = b % 32, prev = this.seccion(b - 1);
      const calla = this.pausa && t < this.pausa, R = this.R;
      // transiciones: tape-stop al entrar al pasaje, vuelta con la batería abierta
      if (sec === 'PASAJE' && prev !== 'PASAJE') { const f = this.batF.frequency; f.setValueAtTime(16000, t - 0.6); f.exponentialRampToValueAtTime(160, t + 0.05); this.batG.gain.setValueAtTime(1, t - 0.2); this.batG.gain.linearRampToValueAtTime(0, t + 0.1);
        this.coro.gain.setTargetAtTime(0.09, t, 1.5); this.trem.gain.setTargetAtTime(0.4, t, 1); }
      if (sec !== 'PASAJE' && prev === 'PASAJE') { this.batF.frequency.setValueAtTime(16000, t); this.batG.gain.setValueAtTime(1, t); this.coro.gain.setTargetAtTime(0, t, 0.8); this.trem.gain.setTargetAtTime(0, t + B, 2); }
      const P2 = PUERTA[b % 2], gg = this.reeseG.gain;
      if (!calla) {
        if (sec === 'ATMOS') {   // atmósfera: el bombo en el 1, latido sordo y clics sueltos
          this.bombo(t + 0.004, 0.55, 0.7, 110); if (k % 2) this.latido(t + 2 * BT + 0.06, 0.26);
          for (let st = 3; st < 16; st += 5) if (R() < 0.4) this.clic(t + st * S, 1500 + R() * 300, 0.04, R() - 0.5);
          if (k === 7) for (let j = 0; j < 3; j++) this.bombo(t + 12 * S + j * (4 * S / 3), 0.6, 0.16, 130);
          if (k % 2 === 0) this.bajo(t, 0, 3.4, k % 4 ? -3 : 0, 0.8);
          this.textura(t, 0.12);
        } else if (sec === 'PASAJE') {   // pasaje: sin batería; el 808 largo con glissando y el coro
          if (k % 2 === 0) this.bajo(t, [1, -2, 0, -5][(k >> 1) % 4], 3.6, -5, 0.9); this.textura(t, 0.18);
          for (let st = 0; st < 16; st += 4) if (R() < 0.35) this.clic(t + st * S + S * 2, 1700 + R() * 300, 0.035, R() - 0.5);
        } else {   // bloques: breakbeat roto, golpe seco en el 3, clics y hats, 808 que se desvía
          const duro = sec === 'B', pat = PATRON[b % PATRON.length];
          for (const st of pat) this.bombo(t + st * S + (R() - 0.5) * 0.006, st === 0 ? 0.95 : 0.8, st === 0 || st === 10 ? 0.45 : 0.24);
          this.seco(t + 8 * S + 0.004, 0.9);
          if (b % 2 === 1) this.seco(t + 15 * S, 0.35);
          if (duro && b % 4 === 2) this.seco(t + 11 * S, 0.5);
          const tp = CLICS[b % 3];
          for (let st = 0; st < 16; st++) { if (tp[st] && R() < 0.4 + 0.3 * this.act) this.clic(t + st * S + (R() - 0.5) * 0.004, 1500 + R() * 300, 0.05 + R() * 0.04, R() * 1.2 - 0.6);
          }
          const notas = [[0, 0, 1.1, 0], [10, b % 4 === 3 ? 1 : 0, 0.6, 0], [6, -2, 0.5, 0]];
          for (const [st, sm, d, sl] of notas) if (pat.includes(st) || st === 0) this.bajo(t + st * S, sm, d, b % 8 === 7 && st === 10 ? -5 : sl, 0.85);
          if (duro) { for (let st = 0; st < 16; st++) gg.setTargetAtTime(P2[st] ? 1 : 0, t + st * S, 0.003); this.reese.gain.setTargetAtTime(0.16, t, 0.2); }
          else this.reese.gain.setTargetAtTime(0, t, 0.4);
          if (b % 4 === 3) for (let j = 0; j < 3; j++) this.bombo(t + 12 * S + j * (4 * S / 3), 0.7, 0.16, 140);   // ráfaga en tresillo
          if (duro && b % 8 === 7) for (let j = 0; j < 8; j++) this.bombo(t + 14 * S + j * (S / 4), 0.35 + j * 0.06, 0.08, 160);   // stutter a 1/64
          this.textura(t, 0.07); const tg = this.tremG.gain; for (let st = 0; st < 16; st++) tg.setTargetAtTime(st % 2 ? 0.2 : 1, t + st * S, 0.004);
        }
      } else this.reese.gain.setTargetAtTime(0, t, 0.05);
      this.next += B; this.bar++;
    }
  }
}
