// VØID_LOOM · UNREACHABLE — el SONIDO, sintetizado en vivo (Web Audio; igual en AudioContext y OfflineAudioContext).
// Dos fuerzas, una partitura: la MASA de Tineidae (dron grave por capas, metales resonando lejos, un espacio enorme y oscuro)
// y el DATO de Ryoji Ikeda (senos puros, clics de un milisegundo, cortes absolutos). Todo en la rejilla de reloj.js.
//   MASA       sub que deriva, clúster desafinado con un paso bajo que respira, coro de parciales con formante lento
//              y metales: peines resonantes (Re, La, Do) excitados por impulsos, con una sala oscura de 9 s.
//   DATO       cada anuncio que entra en la rejilla se oye como su DIRECCIÓN: los bits del prefijo, clic a clic, a 1/64.
//              Con mucho tráfico es una ráfaga de datos; con poco, puntos sueltos.
//   RETIRADA   un seno puro (su altura sale del sitio del prefijo en el cuadro) que se corta en seco; la masa se hunde 1/32.
//              En un desgarro, cortes ABSOLUTOS de 1/16: silencio digital, sin cola.
//   ESCÁNER    un seno sube de 110 a 880 Hz mientras la línea de luz cruza el cuadro (tres compases).
//   LATIDO     un golpe de sub al principio de cada compás, casi inaudible.
//   SILENCIO   un país cae: se va todo menos un seno a 1 kHz muy bajo (el tono de prueba); seis segundos después, el impacto.
import { PASO, CASILLA, COMPAS } from './reloj.js';
const RE = 73.42;

function salaOscura(ctx, dur = 9) {   // impulso sintético: parciales graves que decaen (sin ruido blanco): un espacio grave y metálico
  const n = Math.floor(dur * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 1234 + ch * 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const P = Array.from({ length: 160 }, () => [40 + Math.pow(r(), 2.2) * 2400, r() * 6.283, .4 + r() * 2.6]);
    const w = P.map(p => 6.283 * p[0] / ctx.sampleRate), k = P.map(p => Math.exp(-p[2] * (p[0] / 600 + .4) / ctx.sampleRate));
    const ph = P.map(p => p[1]), a = P.map(() => 1);
    for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < P.length; j++) { v += Math.sin(ph[j]) * a[j]; ph[j] += w[j]; a[j] *= k[j]; } d[i] = v * Math.min(1, i / (ctx.sampleRate * .03)) / 12; } }
  return b;
}

export class Motor {
  constructor(ctx, semilla = 1) {
    this.ctx = ctx; let s = (semilla >>> 0) || 1; this.rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const c = ctx;
    this.vol = c.createGain(); this.vol.gain.value = .6;
    const hs = c.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 4200; hs.gain.value = -9;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 22;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .3;
    this.mix = c.createGain(); this.mix.connect(hs); hs.connect(hp); hp.connect(lim); lim.connect(this.vol); this.vol.connect(c.destination);
    // la sala (solo para la masa y los metales: el dato va seco)
    this.sala = c.createConvolver(); this.sala.buffer = salaOscura(c); const gs = c.createGain(); gs.gain.value = .55; this.sala.connect(gs); gs.connect(this.mix);
    this.puerta = c.createGain(); this.puerta.connect(this.mix);                    // los huecos y los cortes absolutos
    this.masa = c.createGain(); this.masa.connect(this.puerta); this.envSala = c.createGain(); this.envSala.gain.value = .5; this.masa.connect(this.envSala); this.envSala.connect(this.sala);
    this.dato = c.createGain(); this.dato.connect(this.puerta);
    this.libre = c.createGain(); this.libre.connect(this.mix);                       // lo que no pasa por los huecos (latido, tonos, impacto)
    this.paso = 0; this.tPaso = 0; this.off = 0; this.dens = .3; this.hechas = new Set(); this.cola = []; this.rafaga = 0;
  }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // epoca0: segundos de época que corresponden al tiempo de contexto t0 (la rejilla es la misma que la de la imagen)
  arranca(t0, epoca0 = 0) {
    const c = this.ctx; this.off = epoca0 - t0; this.paso = Math.ceil((t0 + this.off) / PASO); this.tPaso = this.paso * PASO - this.off;
    const osc = (f, tipo, g, dest, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; const a = c.createGain(); a.gain.value = g; o.connect(a); a.connect(dest); o.start(t0); return o; };
    const lfo = (f, amp, param) => { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = amp; o.connect(g); g.connect(param); o.start(t0); };
    // 1 · sub que deriva (dos senos muy cerca: un batido de varios segundos)
    const s1 = osc(RE / 2, 'sine', .15, this.masa); osc(RE / 2 + .07, 'sine', .11, this.masa); lfo(.013, 1.2, s1.detune);
    // 2 · clúster grave desafinado con un paso bajo que respira y satura suave
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 520; this.lp.Q.value = 1.1;
    const sat = c.createWaveShaper(); sat.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(1.6 * (i / 511.5 - 1)) / Math.tanh(1.6)); this.lp.connect(sat); sat.connect(this.masa);
    for (const [f, d, g] of [[RE, -9, .09], [RE, 8, .09], [RE * 1.5, -5, .06], [RE * 1.5, 6, .05], [RE * 2, -12, .045], [RE * 16 / 15, 3, .02], [RE * 3, 4, .03]]) osc(f, 'sawtooth', g, this.lp, d);
    lfo(.019, 160, this.lp.frequency); lfo(.0071, 90, this.lp.frequency);
    // 3 · coro de parciales (5.º a 12.º armónico) con formante lento: el aire oscuro de la sala
    this.form = c.createBiquadFilter(); this.form.type = 'bandpass'; this.form.frequency.value = 600; this.form.Q.value = 2.2; const gf = c.createGain(); gf.gain.value = .5; this.form.connect(gf); gf.connect(this.masa);
    for (let k = 5; k <= 12; k++) osc(RE * k, 'triangle', .05 / Math.sqrt(k - 4), this.form, (this.rnd() - .5) * 14);
    lfo(.011, 260, this.form.frequency); lfo(.029, 90, this.form.frequency);
    // 4 · metales: peines resonantes (retardo con realimentación) afinados a Re, La y Do, que suenan cuando un impulso los toca
    this.peines = [RE * 2, RE * 3, RE * 16 / 5].map((f) => { const d = c.createDelay(1); d.delayTime.value = 1 / f; const fb = c.createGain(); fb.gain.value = .972;
      const lpf = c.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 2200; lpf.Q.value = -6; d.connect(lpf);   // sin pico de resonancia: el bucle no se embala lpf.connect(fb); fb.connect(d);
      const out = c.createGain(); out.gain.value = .5; d.connect(out); out.connect(this.masa); return d; });
    lfo(.043, .1, this.masa.gain); lfo(.0171, .07, this.masa.gain);   // la masa entera respira
  }
  // ---- voces
  metal(t, k = 0, v = 1) {   // un impulso grave excita un peine: un metal enorme que suena lejos
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 40 + this.rnd() * 30;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 * v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g); g.connect(this.peines[k % 3]); o.start(t); o.stop(t + .08); }
  bits(t, prefijo, v) {   // la dirección del anuncio, bit a bit: clic (1) o nada (0) a 1/64; 16 bits = un paso exacto
    const m = /^(\d+)\.(\d+)\./.exec(prefijo || ''); if (!m) return; const b = (+m[1] << 8) | +m[2], dt = PASO / 16, c = this.ctx, p = c.createStereoPanner(); p.pan.value = (this.rnd() - .5) * 1.6; p.connect(this.dato);
    for (let i = 0; i < 16; i++) if ((b >> (15 - i)) & 1) { const tt = t + i * dt, o = c.createOscillator(), g = c.createGain(); o.frequency.value = i < 8 ? 1760 : 880;
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(.24 * v, tt + .0003); g.gain.linearRampToValueAtTime(0, tt + .0011); o.connect(g); g.connect(p); o.start(tt); o.stop(tt + .002); } }
  clic(t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.value = this.rnd() < .7 ? 440 : 880;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.26 * v, t + .0004); g.gain.linearRampToValueAtTime(0, t + .0016); p.pan.value = (this.rnd() - .5) * 1.8; o.connect(g); g.connect(p); p.connect(this.dato); o.start(t); o.stop(t + .003); }
  latido(t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(50, t); o.frequency.exponentialRampToValueAtTime(37, t + .35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .8); o.connect(g); g.connect(this.libre); o.start(t); o.stop(t + .85); }
  barrido(t) {   // el escáner: un seno puro sube mientras la línea cruza el cuadro; un metal marca la salida
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), d = COMPAS * 3; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + d * .3); g.gain.setValueAtTime(.035, t + d * .9); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(this.libre); o.start(t); o.stop(t + d + .01); this.metal(t, 0, .8); }
  corte(t, f) {   // la retirada: un seno puro aparece y se corta en seco; la masa se hunde 1/32
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t0 = Math.max(c.currentTime, t - .14);
    o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.06, t0 + .03); g.gain.setValueAtTime(.06, t); g.gain.linearRampToValueAtTime(0, t + .0012);
    o.connect(g); g.connect(this.libre); o.start(t0); o.stop(t + .01);
    const pg = this.puerta.gain; pg.setValueAtTime(1, t); pg.linearRampToValueAtTime(.25, t + .0015); pg.setValueAtTime(.25, t + CASILLA - .0015); pg.linearRampToValueAtTime(1, t + CASILLA); }
  haz(t, f) {   // un haz grande: el hilo se rompe (clic seco) y la luz sube (un seno puro que asciende una octava y se apaga en la sala)
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); p.pan.value = (this.rnd() - .5) * 1.2;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + .35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .002); g.gain.exponentialRampToValueAtTime(.02, t + .35); g.gain.exponentialRampToValueAtTime(.0005, t + 1.6);
    o.connect(g); g.connect(p); p.connect(this.libre); const e = c.createGain(); e.gain.value = .5; g.connect(e); e.connect(this.sala); o.start(t); o.stop(t + 1.7);
    this.clic(t, 1); this.metal(t, Math.floor(this.rnd() * 3), .35); }
  cero(t) {   // desgarro: corte absoluto de 1/16 (silencio digital) en todo lo que suena
    for (const g of [this.puerta.gain, this.libre.gain]) { g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + .0008); g.setValueAtTime(0, t + PASO - .0008); g.linearRampToValueAtTime(1, t + PASO); } }
  silencio(t) {
    const c = this.ctx; for (const g of [this.masa.gain, this.dato.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + 1.5); g.setValueAtTime(0, t + 6); g.linearRampToValueAtTime(1, t + 14); }
    const o = c.createOscillator(), a = c.createGain(); o.frequency.value = 1000; a.gain.setValueAtTime(0, t + 1); a.gain.linearRampToValueAtTime(.022, t + 1.01); a.gain.setValueAtTime(.022, t + 5.99); a.gain.linearRampToValueAtTime(0, t + 6);
    o.connect(a); a.connect(this.libre); o.start(t + 1); o.stop(t + 6.05);
    for (const [f, g, d] of [[RE / 2, .26, 10], [RE, .13, 7], [RE * 1.5, .06, 5], [RE * 2.01, .035, 8]]) { const p = c.createOscillator(), b = c.createGain(); p.frequency.setValueAtTime(f * 1.06, t + 6); p.frequency.exponentialRampToValueAtTime(f, t + 6.4);
      b.gain.setValueAtTime(0, t + 6); b.gain.linearRampToValueAtTime(g, t + 6.008); b.gain.exponentialRampToValueAtTime(.001, t + 6 + d); p.connect(b); b.connect(this.libre); b.connect(this.sala); p.start(t + 6); p.stop(t + 6 + d + .1); }
    for (let k = 0; k < 3; k++) this.metal(t + 6 + k * .007, k, 1.1); }
  // ---- programación hasta `hasta` (tiempo de contexto). est = {A, R (por segundo)}
  programa(hasta, est) {
    this.dens += (Math.min(1, (est.A || 0) / 180) - this.dens) * .2; this.rafaga = (est.R || 0) > 20 ? 1 : 0;
    while (this.tPaso < hasta) {
      const t = this.tPaso, i = this.paso, st = ((i % 16) + 16) % 16, enCiclo = ((i % 64) + 64) % 64;
      if (st === 0) this.latido(t);
      if (enCiclo === 0) this.barrido(t);
      if (st === 8 && this.rnd() < .3) this.metal(t, Math.floor(this.rnd() * 3), .5 + this.rnd() * .5);
      const a = this.cola.length ? this.cola.shift() : null;
      if (a && (st % 4 === 0 || this.rnd() < this.dens * .5)) this.bits(t, a, .6 + this.dens * .4);
      else if (this.rnd() < this.dens * .45) this.clic(t + (this.rnd() < .5 ? 0 : PASO / 2), .4 + this.rnd() * .5);
      if (this.rafaga && (st === 3 || st === 11 || st === 14)) this.cero(t);   // desgarro: el silencio absoluto entra en la rejilla
      this.paso++; this.tPaso += PASO;
    }
    if (this.cola.length > 64) this.cola.splice(0, this.cola.length - 64);
    this.lp.frequency.setTargetAtTime(Math.max(200, 560 - (est.R || 0) * 7), Math.max(this.ctx.currentTime, hasta - 1), 3);
    this.envSala.gain.setTargetAtTime(.5 + Math.min(.4, (est.R || 0) / 60), Math.max(this.ctx.currentTime, hasta - 1), 4);
  }
  anuncio(prefijo) { if (this.cola.length < 128) this.cola.push(prefijo); }
  // una retirada cae en la casilla de 1/32 siguiente; devuelve el segundo de época en que suena (la imagen abre la herida entonces)
  // x, y: su sitio en el cuadro (0–1) → la altura del seno, en Re (de 147 a 587 Hz)
  retirada(t, x = .5, y = .5, grande = false) { const q = Math.ceil((Math.max(this.ctx.currentTime + .15, t) + this.off) / CASILLA), tq = q * CASILLA - this.off;
    if (!this.hechas.has(q) || grande) { this.hechas.add(q); if (grande || this.rnd() < .06) { const esc = [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5, 2, 9 / 4, 12 / 5, 8 / 3, 3, 4]; { const fq = RE * 2 * esc[Math.floor((x * .6 + y * .4) * esc.length) % esc.length]; this.corte(tq, fq); if (grande && this.qHaz !== q) { this.qHaz = q; this.haz(tq, fq); } } } }
    if (this.hechas.size > 4000) this.hechas = new Set([...this.hechas].slice(-1000)); return tq + this.off; }
}
