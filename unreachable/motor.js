// VØID_LOOM · UNREACHABLE — el SONIDO, sintetizado en vivo (Web Audio; igual en AudioContext y OfflineAudioContext).
// Motor ABISMO (v2, desde cero). Referencia: Access to Arasaka (dark ambient cinematográfico, drones densos, texturas
// glitch, ritmo roto que aparece y desaparece). Todo en la rejilla de reloj.js (la misma que la imagen).
//   POZO       sub y sierras una octava abajo, paso bajo muy cerrado y saturado: un rumor físico bajo el suelo.
//   CORO       clúster de sierras por dos formantes de vocal cerrada que se desplazan muy despacio, casi todo a la sala.
//   CHAPA      parciales inarmónicos agudos de un metal enorme, cada uno con su respiración lenta.
//   SALA       impulso sintético de 11 s hecho de parciales graves (sin ruido blanco).
//   POLVO      cada anuncio es un grano de seno de 1 ms en la sala: con mucho tráfico, una lluvia de datos lejana.
//   CORTE      una retirada pequeña: un tick FM frío y seco.
//   HAZ        una retirada grande: clic, seno que sube una octava, metal y un golpe grave; la sala se abre.
//   RITMO      en la calma, un latido por compás y ticks escasos; en el desgarro, ritmo roto IDM escrito en plantillas que
//              rotan (bombo diseñado, hats graves, golpes de metal, bajo con armónicos) y la masa tartamudea a 1/64.
//   APERTURA   subida que acelera, 150 ms de vacío e impacto al tocar suelo.
//   SILENCIO   un país cae: todo se va menos un tono de prueba; después el impacto y un latido saturado mientras siga fuera.
import { PASO, CASILLA, COMPAS } from './reloj.js';
const RE = 73.42;
const E5 = Array.from({ length: 16 }, (_, i) => (i * 5) % 16 < 5), E7 = Array.from({ length: 16 }, (_, i) => (i * 7) % 16 < 7);
const PK = [1,0,0,0, 0,0,1,0, 0,0,0,1, 0,0,1,0], PS = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1], BAJO = [1, 1, 16 / 15, 1, 1, 3 / 2, 1, 6 / 5];

function sala(ctx, dur = 11) {   // parciales graves que decaen despacio: un espacio enorme, oscuro y metálico
  const n = Math.floor(dur * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 4321 + ch * 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const P = Array.from({ length: 140 }, () => [35 + Math.pow(r(), 2.6) * 1900, r() * 6.283, .25 + r() * 1.6]);
    const w = P.map(p => 6.283 * p[0] / ctx.sampleRate), k = P.map(p => Math.exp(-p[2] * (p[0] / 700 + .35) / ctx.sampleRate)), ph = P.map(p => p[1]), a = P.map(() => 1);
    for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < P.length; j++) { v += Math.sin(ph[j]) * a[j]; ph[j] += w[j]; a[j] *= k[j]; } d[i] = v * Math.min(1, i / (ctx.sampleRate * .06)) / 11; } }
  return b;
}

export class Motor {
  constructor(ctx, semilla = 1) {
    this.ctx = ctx; let s = (semilla >>> 0) || 1; this.rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const c = ctx;
    this.vol = c.createGain(); this.vol.gain.value = .6; this.pre = .5;
    const hs = c.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 5000; hs.gain.value = -8;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 24;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .25;
    this.mix = c.createGain(); this.mix.gain.value = .5; this.mix.connect(hs); hs.connect(hp); hp.connect(lim); lim.connect(this.vol); this.vol.connect(c.destination);
    this.sala = c.createConvolver(); this.sala.buffer = sala(c); const gs = c.createGain(); gs.gain.value = .7; this.sala.connect(gs); gs.connect(this.mix);
    this.puerta = c.createGain(); this.puerta.connect(this.mix);              // los tartamudeos y el vacío antes del impacto
    this.duck = c.createGain(); this.duck.connect(this.puerta);                // la masa se aparta del bombo
    this.masa = c.createGain(); this.masa.connect(this.duck); this.envSala = c.createGain(); this.envSala.gain.value = .8; this.masa.connect(this.envSala); this.envSala.connect(this.sala);
    this.libre = c.createGain(); this.libre.connect(this.mix);                 // eventos (haz, impacto, tono de prueba)
    this.ritmo = c.createGain(); this.ritmo.gain.value = .45; this.ritmo.connect(this.mix);
    this.curva = Float32Array.from({ length: 2048 }, (_, i) => Math.tanh(2.4 * (i / 1023.5 - 1)) / Math.tanh(2.4));
    const satR = c.createWaveShaper(); satR.curve = this.curva; const hpR = c.createBiquadFilter(); hpR.type = 'highpass'; hpR.frequency.value = 180; const gR = c.createGain(); gR.gain.value = .3;
    this.ritmo.connect(satR); satR.connect(hpR); hpR.connect(gR); gR.connect(this.mix);   // saturación paralela: el bombo se oye en un móvil
    const ondas = (n) => { const re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let k = 1; k <= n; k++) im[k] = 1 / k; return c.createPeriodicWave(re, im); }; this.ondaBajo = ondas(9);
    this.paso = 0; this.tPaso = 0; this.off = 0; this.dens = .3; this.rafaga = 0; this.hechas = new Set(); this.cola = []; this.hastaSilencio = -1; this.qHaz = null;
  }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // epoca0: segundos de época que corresponden al tiempo de contexto t0 (la rejilla es la misma que la de la imagen)
  arranca(t0, epoca0 = 0) {
    const c = this.ctx; this.off = epoca0 - t0; this.paso = Math.ceil((t0 + this.off) / PASO); this.tPaso = this.paso * PASO - this.off;
    const osc = (f, tipo, g, dest, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; const a = c.createGain(); a.gain.value = g; o.connect(a); a.connect(dest); o.start(t0); return o; };
    const lfo = (f, amp, param, fase = 0) => { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = amp; o.connect(g); g.connect(param); o.start(t0 + fase); };
    // POZO
    const s1 = osc(RE / 2, 'sine', .05, this.masa); osc(RE / 2 + .06, 'sine', .035, this.masa); lfo(.011, 1.4, s1.detune);
    this.pozo = c.createBiquadFilter(); this.pozo.type = 'lowpass'; this.pozo.frequency.value = 140; this.pozo.Q.value = .8;
    const sp = c.createWaveShaper(); sp.curve = this.curva; this.pozo.connect(sp); const gp = c.createGain(); gp.gain.value = .1; sp.connect(gp); gp.connect(this.masa);
    for (const [f, d, g] of [[RE / 2, -7, .2], [RE / 2, 8, .2], [RE * 3 / 4, 4, .1], [RE, -3, .07]]) osc(f, 'sawtooth', g, this.pozo, d);
    lfo(.008, 55, this.pozo.frequency); lfo(.0031, 30, this.pozo.frequency);
    // CORO
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 360; f2.frequency.value = 720; f1.Q.value = 8; f2.Q.value = 10;
    const gc = c.createGain(); gc.gain.value = 2.2; f1.connect(gc); f2.connect(gc); const sec = c.createGain(); sec.gain.value = .3; gc.connect(sec); sec.connect(this.masa); const moj = c.createGain(); moj.gain.value = .9; gc.connect(moj); moj.connect(this.sala);
    this.coro = gc;
    for (const [f, d] of [[RE * 2, -9], [RE * 2, 10], [RE * 3, -5], [RE * 12 / 5, 6], [RE * 4, -12], [RE * 3, 7]]) { const o = osc(f, 'sawtooth', .06, f1, d); const g2 = c.createGain(); g2.gain.value = .5; o.connect(g2); g2.connect(f2); }
    lfo(.0057, 80, f1.frequency); lfo(.0079, 140, f2.frequency); lfo(.021, .7, gc.gain);
    // CHAPA
    for (const [r, fr, ph] of [[4.13, .031, 0], [5.71, .047, 3], [7.92, .023, 7], [11.3, .061, 1], [15.6, .037, 5]]) { const o = c.createOscillator(); o.frequency.value = RE * r; const g3 = c.createGain(); g3.gain.value = 0;
      const l = c.createOscillator(); l.frequency.value = fr; const la = c.createGain(); la.gain.value = .03 / Math.sqrt(r); l.connect(la); la.connect(g3.gain); o.connect(g3); g3.connect(this.sala);
      const g4 = c.createGain(); g4.gain.value = .25; g3.connect(g4); g4.connect(this.masa); o.start(t0); l.start(t0 + ph); }
    // PEINES: metales afinados (Re, La, Do) que suenan cuando algo los golpea
    this.peines = [RE * 2, RE * 3, RE * 16 / 5].map((f) => { const d = c.createDelay(1); d.delayTime.value = 1 / f; const fb = c.createGain(); fb.gain.value = .975;
      const lpf = c.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 1900; lpf.Q.value = -6; d.connect(lpf); lpf.connect(fb); fb.connect(d);
      const out = c.createGain(); out.gain.value = .45; d.connect(out); out.connect(this.masa); return d; });
    lfo(.037, .12, this.masa.gain); lfo(.013, .08, this.masa.gain);
  }
  // ---- voces
  metal(t, k = 0, v = 1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 40 + this.rnd() * 30;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 * v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g); g.connect(this.peines[k % 3]); o.start(t); o.stop(t + .08); }
  grano(t, f, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.value = f; p.pan.value = (this.rnd() - .5) * 1.8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1 * v, t + .0004); g.gain.linearRampToValueAtTime(0, t + .0015); o.connect(g); g.connect(p); p.connect(this.sala); const sc = c.createGain(); sc.gain.value = .25; p.connect(sc); sc.connect(this.puerta); o.start(t); o.stop(t + .003); }
  tick(t, f = 2600, v = 1, dest = this.ritmo) { const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), gm = c.createGain(), g = c.createGain(), p = c.createStereoPanner(); p.pan.value = (this.rnd() - .5) * 1.4;
    o.frequency.value = f; m.frequency.value = f * 1.41; gm.gain.setValueAtTime(f * 2.4, t); gm.gain.exponentialRampToValueAtTime(1, t + .02); m.connect(gm); gm.connect(o.frequency);
    g.gain.setValueAtTime(.12 * v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .035); o.connect(g); g.connect(p); p.connect(dest); o.start(t); m.start(t); o.stop(t + .045); m.stop(t + .045); }
  bombo(t, v = 1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), k = c.createOscillator(), gk = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55 * v, t + .0015); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    k.frequency.value = 1500; gk.gain.setValueAtTime(.1 * v, t); gk.gain.exponentialRampToValueAtTime(.001, t + .01);
    o.connect(g); k.connect(gk); g.connect(this.ritmo); gk.connect(this.ritmo); o.start(t); o.stop(t + .75); k.start(t); k.stop(t + .02);
    const d = this.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(1, t); d.linearRampToValueAtTime(.55, t + .01); d.setTargetAtTime(1, t + .02, .16); }
  hat(t, v = 1) { const c = this.ctx, bp = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); bp.type = 'bandpass'; bp.frequency.value = 7200; bp.Q.value = 1.5; p.pan.value = (this.rnd() - .5) * .9;
    g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.005, t + .03); bp.connect(g); g.connect(p); p.connect(this.ritmo);
    for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f * 1.7; o.connect(bp); o.start(t); o.stop(t + .04); } }
  golpe(t, v = 1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(80, t + .05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28 * v, t + .001); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(this.ritmo); const e = c.createGain(); e.gain.value = .3; g.connect(e); e.connect(this.sala);
    o.start(t); o.stop(t + .3); this.metal(t, 2, .6 * v); }
  bajo(t, f, d = .2, v = 1) { const c = this.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.setPeriodicWave(this.ondaBajo); o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(300, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45 * v, t + .002); g.gain.exponentialRampToValueAtTime(.001, t + d * 1.6);
    o.connect(lp); lp.connect(g); g.connect(this.ritmo); o.start(t); o.stop(t + d * 1.7); }
  impacto(t, v = 1, cola = 2.6) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), o2 = c.createOscillator(), g2 = c.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(30, t + .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75 * v, t + .001); g.gain.exponentialRampToValueAtTime(.001, t + cola);
    o2.frequency.setValueAtTime(260, t); o2.frequency.exponentialRampToValueAtTime(60, t + .3); g2.gain.setValueAtTime(.25 * v, t); g2.gain.exponentialRampToValueAtTime(.001, t + .4);
    o.connect(g); o2.connect(g2); g.connect(this.libre); g2.connect(this.libre); const e = c.createGain(); e.gain.value = .5; g.connect(e); g2.connect(e); e.connect(this.sala);
    o.start(t); o2.start(t); o.stop(t + cola + .05); o2.stop(t + .45); for (let k = 0; k < 3; k++) this.metal(t + k * .006, k, 1.1); }
  corte(t, f) { this.tick(t, f * 8, .5, this.libre); }   // una retirada pequeña: un tick frío y seco, a su altura en el cuadro
  haz(t, f) {   // un haz grande: clic, un seno que sube una octava, metal y un golpe grave; la sala se abre un momento
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); p.pan.value = (this.rnd() - .5) * 1.1;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + .35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .002); g.gain.exponentialRampToValueAtTime(.02, t + .35); g.gain.exponentialRampToValueAtTime(.0005, t + 1.8);
    o.connect(g); g.connect(p); p.connect(this.libre); const e = c.createGain(); e.gain.value = .7; g.connect(e); e.connect(this.sala); o.start(t); o.stop(t + 1.9);
    this.tick(t, 3400, 1, this.libre); this.metal(t, Math.floor(this.rnd() * 3), .5);
    const b = c.createOscillator(), gb = c.createGain(); b.frequency.setValueAtTime(90, t); b.frequency.exponentialRampToValueAtTime(40, t + .2); gb.gain.setValueAtTime(0, t); gb.gain.linearRampToValueAtTime(.3, t + .002); gb.gain.exponentialRampToValueAtTime(.001, t + .6);
    b.connect(gb); gb.connect(this.libre); b.start(t); b.stop(t + .65);
    const es = this.envSala.gain; es.setValueAtTime(es.value, t); es.linearRampToValueAtTime(1.3, t + .05); es.setTargetAtTime(.8, t + .1, 1.2); }
  apertura(t0, tImp) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(RE * 2, t0); o.frequency.exponentialRampToValueAtTime(RE * 24, tImp - .15);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.01, t0 + (tImp - t0) * .5); g.gain.linearRampToValueAtTime(.06, tImp - .16); g.gain.linearRampToValueAtTime(0, tImp - .15);
    o.connect(g); g.connect(this.libre); const e = c.createGain(); e.gain.value = .7; g.connect(e); e.connect(this.sala); o.start(t0); o.stop(tImp);
    const cg = this.coro.gain; cg.setValueAtTime(2.2, t0); cg.linearRampToValueAtTime(4, tImp - .2); cg.setTargetAtTime(2.2, tImp, 2);
    const pg = this.puerta.gain; pg.setValueAtTime(1, tImp - .16); pg.linearRampToValueAtTime(0, tImp - .15); pg.setValueAtTime(0, tImp - .002); pg.linearRampToValueAtTime(1, tImp);
    this.impacto(tImp, 1.1, 3); }
  silencio(t) {
    const c = this.ctx; for (const g of [this.masa.gain, this.ritmo.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 1.5); }
    this.masa.gain.setValueAtTime(0, t + 6); this.masa.gain.linearRampToValueAtTime(1, t + 14); this.ritmo.gain.setValueAtTime(.45, t + 6);
    const o = c.createOscillator(), a = c.createGain(); o.frequency.value = 1000; a.gain.setValueAtTime(0, t + 1); a.gain.linearRampToValueAtTime(.018, t + 1.01); a.gain.setValueAtTime(.018, t + 5.99); a.gain.linearRampToValueAtTime(0, t + 6);
    o.connect(a); a.connect(this.libre); o.start(t + 1); o.stop(t + 6.05);
    this.impacto(t + 6, 1, 3.5); this.hastaSilencio = t + 14;
    for (let i = 0, tb = t + 6.6; tb < t + 13.5; i++, tb += PASO * 6) { this.bombo(tb, .6 * (1 - i * .06)); this.bajo(tb, RE * 1.5, .55, .55 * (1 - i * .06)); } }
  // ---- programación hasta `hasta` (tiempo de contexto). est = {A, R (por segundo)}
  programa(hasta, est) {
    this.dens += (Math.min(1, (est.A || 0) / 180) - this.dens) * .2; this.rafaga = (est.R || 0) > 20 ? 1 : 0;
    const tt = Math.max(this.ctx.currentTime, hasta - 1), enSilP = tt < this.hastaSilencio;
    if (!enSilP) { this.ritmo.gain.setTargetAtTime(this.rafaga ? 2.8 : .45, tt, .3); this.masa.gain.setTargetAtTime(this.rafaga ? .8 : 1, tt, .8); }
    this.pozo.frequency.setTargetAtTime(Math.min(260, 130 + (est.R || 0) * 2.5), tt, 2);
    while (this.tPaso < hasta) {
      const t = this.tPaso, i = this.paso, st = ((i % 16) + 16) % 16, bar = Math.floor(i / 16), enSil = t < this.hastaSilencio;
      const a = this.cola.length ? this.cola.shift() : null;          // el polvo de los anuncios
      if (a && this.rnd() < .5 + this.dens * .5) { const m = /^(\d+)\./.exec(a); this.grano(t + this.rnd() * PASO, 880 * (1 + ((m ? +m[1] : 0) % 12) / 12), .5 + this.dens * .5); }
      if (!enSil && !this.rafaga) {
        if (st === 0) this.bombo(t, .85);
        if (st === 10 && bar % 2 === 1) this.bombo(t, .45);
        if (E5[(st + bar % 5) % 16] && st % 4 && this.rnd() < .45) this.tick(t + (st % 2 ? PASO * .12 : 0), 2400 + 260 * (st % 3), .5 + this.dens * .4);
        if (st === 6 && bar % 4 === 0) this.bajo(t, RE, .7, .7);
        if (st === 8 && this.rnd() < .25) this.metal(t, Math.floor(this.rnd() * 3), .5);
      } else if (!enSil) {   // desgarro: ritmo roto en plantillas que rotan; ratchets y tartamudeo de la masa al final de frase
        if (PK[(st + bar * 3) % 16]) this.bombo(t, 1);
        if (E7[(st + bar) % 16]) this.hat(t + (st % 2 ? PASO * .14 : 0), .6 + .3 * (st % 4 === 2));
        if (PS[st]) this.golpe(t, .9);
        if (st % 2 === 0 && (st >> 1) % 4 !== 3) this.bajo(t, RE * BAJO[((st >> 1) + bar) % 8], .22, .85);
        if (bar % 2 === 1 && st === 14) for (let q = 0; q < 8; q++) this.hat(t + q * PASO / 4, .25 + q * .07);
        if (st === 15 && bar % 2 === 0) for (let q = 0; q < 4; q++) { const g = this.puerta.gain, tq = t + q * PASO / 4; g.setValueAtTime(1, tq); g.linearRampToValueAtTime(0, tq + .002); g.setValueAtTime(0, tq + PASO / 8); g.linearRampToValueAtTime(1, tq + PASO / 8 + .002); }
      }
      this.paso++; this.tPaso += PASO;
    }
    if (this.cola.length > 64) this.cola.splice(0, this.cola.length - 64);
  }
  anuncio(prefijo) { if (this.cola.length < 128) this.cola.push(prefijo); }
  // una retirada cae en la casilla de 1/32 siguiente; devuelve el segundo de época en que suena (la imagen abre la herida entonces)
  retirada(t, x = .5, y = .5, grande = false) { const q = Math.ceil((Math.max(this.ctx.currentTime + .15, t) + this.off) / CASILLA), tq = q * CASILLA - this.off;
    if (!this.hechas.has(q) || grande) { this.hechas.add(q); const esc = [1, 16 / 15, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5, 2], fq = RE * 2 * esc[Math.floor((x * .6 + y * .4) * esc.length) % esc.length];
      if (grande && this.qHaz !== q) { this.qHaz = q; this.haz(tq, fq); } else if (this.rnd() < .12) this.corte(tq, fq); }
    if (this.hechas.size > 4000) this.hechas = new Set([...this.hechas].slice(-1000)); return tq + this.off; }
}
