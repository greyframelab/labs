// VØID_LOOM · WITHDRAWN — el SONIDO, sintetizado en vivo (Web Audio; igual en AudioContext y OfflineAudioContext).
// Dark ambient minimalista: la masa grave y lenta de Tineidae y la precisión de tonos puros y clics de Ryoji Ikeda.
//   MASA       un dron grave en Re que respira muy despacio: sub, quinta, clúster desafinado y una resonancia metálica lejana.
//   DATOS      cada anuncio es un clic de un milisegundo en la rejilla de 1/32 (no se oye uno: se oye el flujo, como grano).
//   RETIRADA   un tono puro que se corta en seco, y un hueco: la masa se calla 1/32. Lo que se retira, se oye irse.
//   ESCÁNER    cuando la línea de luz cruza el cuadro, un seno grave sube despacio bajo la masa (de 55 a 110 Hz).
//   LATIDO     un golpe de sub, casi inaudible, al principio de cada compás: la rejilla se siente, no se marca.
//   SILENCIO   un país cae: se va todo menos un seno puro; seis segundos después, un impacto grave que tarda en morir.
import { PASO, CASILLA, COMPAS, CICLO } from './reloj.js';
const RE = 73.42;

export class Motor {
  constructor(ctx, semilla = 1) {
    this.ctx = ctx; let s = (semilla >>> 0) || 1; this.rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const c = ctx;
    this.vol = c.createGain(); this.vol.gain.value = .7;
    const hs = c.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 3000; hs.gain.value = -8;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 22;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .25;
    this.puerta = c.createGain();                                     // los huecos de las retiradas
    this.masa = c.createGain(); this.masa.connect(this.puerta);
    this.datos = c.createGain(); this.datos.connect(this.puerta);
    this.puerta.connect(hs); hs.connect(hp); hp.connect(lim); lim.connect(this.vol); this.vol.connect(c.destination);
    this.libre = c.createGain(); this.libre.connect(hp);             // lo que no pasa por la puerta (tonos que se cortan, latido, impacto)
    this.paso = 0; this.tPaso = 0; this.off = 0; this.dens = .3; this.hechas = new Set();
  }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // epoca0: segundos de época que corresponden al tiempo de contexto t0 (la rejilla es la misma que la de la imagen)
  arranca(t0, epoca0 = 0) {
    const c = this.ctx; this.off = epoca0 - t0; this.paso = Math.ceil((t0 + this.off) / PASO); this.tPaso = this.paso * PASO - this.off;
    const osc = (f, tipo, g, dest, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; const a = c.createGain(); a.gain.value = g; o.connect(a); a.connect(dest); o.start(t0); return o; };
    // MASA: sub + fundamental + quinta + clúster desafinado (batido lento), con un paso bajo que respira
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 560; this.lp.Q.value = .7; this.lp.connect(this.masa);
    osc(RE / 2, 'sine', .2, this.masa); osc(RE, 'sine', .16, this.masa);
    for (const [f, d, g] of [[RE, -7, .10], [RE, 6, .10], [RE * 1.5, -4, .07], [RE * 1.5, 5, .06], [RE * 2, -11, .05], [RE * 3, 3, .035], [RE * 16 / 15, 0, .018]]) osc(f, 'sawtooth', g, this.lp, d);
    const l1 = c.createOscillator(); l1.frequency.value = .021; const g1 = c.createGain(); g1.gain.value = 140; l1.connect(g1); g1.connect(this.lp.frequency); l1.start(t0);
    // resonancia metálica lejana (un parcial alto y quieto, muy bajo de nivel)
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = RE * 9; bp.Q.value = 18; bp.connect(this.masa);
    osc(RE * 9.03, 'sawtooth', .11, bp); osc(RE * 8.97, 'sawtooth', .11, bp); osc(RE * 6.02, 'sawtooth', .05, bp);
    // respiración de la masa entera (dos LFO lentos, no periódica)
    const la = c.createOscillator(); la.frequency.value = .043; const ga = c.createGain(); ga.gain.value = .12; la.connect(ga); ga.connect(this.masa.gain);
    const lb = c.createOscillator(); lb.frequency.value = .0171; const gb = c.createGain(); gb.gain.value = .08; lb.connect(gb); gb.connect(this.masa.gain); la.start(t0); lb.start(t0);
  }
  // ---- voces
  clic(t, v, alto) {   // un milisegundo de seno: grave o medio, nunca agudo
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.value = alto ? 1046.5 : 523.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * v, t + .0004); g.gain.linearRampToValueAtTime(0, t + .0016);
    p.pan.value = (this.rnd() - .5) * 1.6; o.connect(g); g.connect(p); p.connect(this.datos); o.start(t); o.stop(t + .003); }
  latido(t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(52, t); o.frequency.exponentialRampToValueAtTime(38, t + .3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(this.libre); o.start(t); o.stop(t + .75); }
  barrido(t) {   // la línea de luz cruza el cuadro (tres compases): un seno grave sube despacio
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), d = COMPAS * 3; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(110, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + d * .5); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(this.libre); o.start(t); o.stop(t + d + .01); }
  corte(t) {   // la retirada: un tono puro que se corta en seco (y la masa se calla 1/32)
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = [293.66, 329.63, 440, 587.33][Math.floor(this.rnd() * 4)], t0 = Math.max(c.currentTime, t - .1);
    o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.07, t0 + .02); g.gain.setValueAtTime(.07, t); g.gain.linearRampToValueAtTime(0, t + .0015);
    o.connect(g); g.connect(this.libre); o.start(t0); o.stop(t + .01);
    const pg = this.puerta.gain; pg.setValueAtTime(1, t); pg.linearRampToValueAtTime(.18, t + .0015); pg.setValueAtTime(.18, t + CASILLA - .0015); pg.linearRampToValueAtTime(1, t + CASILLA); }
  silencio(t) {
    const c = this.ctx; for (const g of [this.masa.gain, this.datos.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + 1.2); g.setValueAtTime(0, t + 6); g.linearRampToValueAtTime(1, t + 12); }
    const o = c.createOscillator(), a = c.createGain(); o.frequency.value = RE * 2; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.09, t + 1); a.gain.setValueAtTime(.09, t + 5.98); a.gain.linearRampToValueAtTime(0, t + 6);
    o.connect(a); a.connect(this.libre); o.start(t); o.stop(t + 6.05);
    for (const [f, g, d] of [[RE / 2, .5, 9], [RE, .22, 6], [RE * 1.5, .1, 4], [RE * 2.01, .06, 7]]) { const p = c.createOscillator(), b = c.createGain(); p.frequency.setValueAtTime(f * 1.06, t + 6); p.frequency.exponentialRampToValueAtTime(f, t + 6.4);
      b.gain.setValueAtTime(0, t + 6); b.gain.linearRampToValueAtTime(g, t + 6.008); b.gain.exponentialRampToValueAtTime(.001, t + 6 + d); p.connect(b); b.connect(this.libre); p.start(t + 6); p.stop(t + 6 + d + .1); } }
  // ---- programación hasta `hasta` (tiempo de contexto). est = {A (anuncios/s), R (retiradas/s)}
  programa(hasta, est) {
    this.dens += (Math.min(1, (est.A || 0) / 180) - this.dens) * .2;
    while (this.tPaso < hasta) {
      const t = this.tPaso, i = this.paso, st = ((i % 16) + 16) % 16, enCiclo = ((i % 64) + 64) % 64;
      if (st === 0) this.latido(t);
      if (enCiclo === 0) this.barrido(t);                                                     // el escáner empieza con el ciclo de cuatro compases
      for (const h of [0, .5]) if (this.rnd() < this.dens * (h ? .35 : .6)) this.clic(t + h * PASO, .5 + this.rnd() * .5, this.rnd() < .2);
      this.paso++; this.tPaso += PASO;
    }
    this.lp.frequency.setTargetAtTime(Math.max(220, 600 - (est.R || 0) * 6), Math.max(this.ctx.currentTime, hasta - 1), 3);   // más retiradas: la masa se cierra
  }
  // una retirada cae en la casilla de 1/32 siguiente; devuelve el segundo de época en que suena (la imagen abre la herida entonces)
  retirada(t) { const q = Math.ceil((Math.max(this.ctx.currentTime + .12, t) + this.off) / CASILLA), tq = q * CASILLA - this.off;
    if (!this.hechas.has(q)) { this.hechas.add(q); if (this.rnd() < .3) this.corte(tq); }   // no todas suenan: el oído no las cuenta, las siente
    if (this.hechas.size > 4000) this.hechas = new Set([...this.hechas].slice(-1000)); return tq + this.off; }
}
