// VØID_LOOM · WITHDRAWN — el SONIDO, sintetizado en vivo (Web Audio; vale igual para AudioContext y OfflineAudioContext).
// Referencia: AUTECHRE. Seco y frío, ritmo que muta en plantillas, FM sin campanas, casi sin reverb.
//   PULSO      un bombo diseñado sobre una plantilla euclidiana que rota cada 4 compases (92 BPM): el ritmo manda.
//   ANUNCIOS   ticks FM graves y cortos; su densidad es la de los anuncios reales (cada paso, una probabilidad).
//   RETIRADAS  no suenan: QUITAN. Cada retirada abre un hueco de 1/32 en todo el bus y deja un golpe sordo que cae.
//              Una ráfaga de retiradas es una ráfaga de huecos: se oye cómo internet pierde trozos.
//   DRON       parciales sobre Re (73,4 Hz) con un formante que barre; el sub, mono.
//   SILENCIO   un país cae: todo se va menos el sub; seis segundos después, un golpe grave resonante.
const BPM = 92, PASO = 60 / BPM / 4, RE = 73.42;
const euclid = (k, n, r = 0) => Array.from({ length: n }, (_, i) => ((i + r) * k) % n < k);

export class Motor {
  constructor(ctx, semilla = 1) {
    this.ctx = ctx; let s = (semilla >>> 0) || 1; this.rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const c = ctx;
    // máster: estante de agudos, compresor suave, limitador y la PUERTA de las retiradas (todo pasa por ella)
    this.vol = c.createGain(); this.vol.gain.value = .55;
    const hs = c.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 2200; hs.gain.value = -6;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 24;
    const comp = c.createDynamicsCompressor(); Object.assign(comp, {}); comp.threshold.value = -10; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .2;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    this.puerta = c.createGain(); this.puerta.gain.value = 1;
    this.bus = c.createGain(); this.bus.connect(this.puerta); this.puerta.connect(hs); hs.connect(hp); hp.connect(comp); comp.connect(lim); lim.connect(this.vol); this.vol.connect(c.destination);
    this.subBus = c.createGain(); this.subBus.connect(hp);                 // el sub no pasa por la puerta: queda cuando todo se va
    this.ritmoBus = c.createGain(); this.ritmoBus.connect(this.bus);
    this.paso = 0; this.tPaso = 0; this.dens = .3; this.huecosHechos = new Set();
  }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  arranca(t0) {
    const c = this.ctx; this.tPaso = t0;
    // sub mono en Re
    const sub = c.createOscillator(); sub.frequency.value = RE / 2; const gs = c.createGain(); gs.gain.value = .07; sub.connect(gs); gs.connect(this.subBus); sub.start(t0);
    // dron de parciales con formante que barre (lento, no periódico)
    this.form = c.createBiquadFilter(); this.form.type = 'bandpass'; this.form.Q.value = 1.6; this.form.frequency.value = 420;
    const gd = c.createGain(); gd.gain.value = .9; this.form.connect(gd); gd.connect(this.bus); this.dronG = gd;
    for (const [k, a, d] of [[1, .6, 0], [2, .5, 4], [3, .35, -6], [4, .3, 3], [5, .22, -9], [6, .18, 7], [7, .3, -3], [9, .26, 5], [11, .22, -7], [13, .16, 4], [15, .12, -5], [17, .08, 6]]) {
      const o = c.createOscillator(); o.type = k < 3 ? 'sine' : 'triangle'; o.frequency.value = RE * k; o.detune.value = d; const g = c.createGain(); g.gain.value = a * .5; o.connect(g); g.connect(this.form); o.start(t0); }
    const lfo = c.createOscillator(); lfo.frequency.value = .031; const lg = c.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(this.form.frequency); lfo.start(t0);
    const lfo2 = c.createOscillator(); lfo2.frequency.value = .0137; const lg2 = c.createGain(); lg2.gain.value = 120; lfo2.connect(lg2); lg2.connect(this.form.frequency); lfo2.start(t0);
  }
  // ---- voces
  bombo(t, v = 1) { const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(43, t + .09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.95 * v, t + .002); g.gain.exponentialRampToValueAtTime(.001, t + .38);
    const sh = c.createWaveShaper(); sh.curve = Motor.curva || (Motor.curva = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(2.2 * (i / 511.5 - 1)) / Math.tanh(2.2)));
    o.connect(sh); sh.connect(g); g.connect(this.ritmoBus); o.start(t); o.stop(t + .4);
    // click: FM corto y grave (sin ruido)
    const m = c.createOscillator(), gm = c.createGain(), k = c.createOscillator(), gk = c.createGain(); m.frequency.value = 1180; gm.gain.value = 900; k.frequency.value = 620;
    m.connect(gm); gm.connect(k.frequency); gk.gain.setValueAtTime(.18 * v, t); gk.gain.exponentialRampToValueAtTime(.001, t + .012); k.connect(gk); gk.connect(this.ritmoBus); m.start(t); k.start(t); m.stop(t + .02); k.stop(t + .02); }
  tick(t, v, alto) {   // FM inarmónico grave, cortísimo: un anuncio
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), gm = c.createGain(), g = c.createGain(), p = c.createStereoPanner();
    const f = alto ? 880 + this.rnd() * 300 : 330 + this.rnd() * 180; car.frequency.value = f; mod.frequency.value = f * 1.414; gm.gain.setValueAtTime(f * 2.2, t); gm.gain.exponentialRampToValueAtTime(f * .1, t + .03);
    mod.connect(gm); gm.connect(car.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2 * v, t + .0015); g.gain.exponentialRampToValueAtTime(.0005, t + .045);
    p.pan.value = (this.rnd() - .5) * 1.4; car.connect(g); g.connect(p); p.connect(this.ritmoBus); car.start(t); mod.start(t); car.stop(t + .06); mod.stop(t + .06); }
  hueco(t, largo = PASO / 2) {   // una retirada: el bus entero se calla 1/32 (con rampas de 2 ms: sin clics) y cae un golpe sordo
    const g = this.puerta.gain; g.setValueAtTime(1, t); g.linearRampToValueAtTime(.04, t + .002); g.setValueAtTime(.04, t + largo - .002); g.linearRampToValueAtTime(1, t + largo);
    const c = this.ctx, o = c.createOscillator(), ga = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + .22);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(180, t + .2);
    ga.gain.setValueAtTime(0, t); ga.gain.linearRampToValueAtTime(.16, t + .004); ga.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(lp); lp.connect(ga); ga.connect(this.subBus); o.start(t); o.stop(t + .28); }
  silencio(t) {   // un país cae: todo menos el sub se va; a los 6 s, golpe grave resonante y vuelve
    const g = this.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .8); g.setValueAtTime(0, t + 6); g.linearRampToValueAtTime(1, t + 9);
    const c = this.ctx; for (const [f, a] of [[RE / 2, .2], [RE, .2], [RE * 1.5, .12], [RE * 3, .08], [RE * 4.5, .05]]) { const o = c.createOscillator(), ga = c.createGain(); o.frequency.value = f;
      ga.gain.setValueAtTime(0, t + 6); ga.gain.linearRampToValueAtTime(a, t + 6.01); ga.gain.exponentialRampToValueAtTime(.001, t + 10); o.connect(ga); ga.connect(this.subBus); o.start(t + 6); o.stop(t + 10.1); } }
  // ---- programación: hasta `hasta` segundos de contexto. est = {A (anuncios/s), R (retiradas/s)}, huecos = tiempos de contexto de las retiradas
  programa(hasta, est) {
    this.dens += ((Math.min(1, (est.A || 0) / 160)) - this.dens) * .2;
    while (this.tPaso < hasta) {
      const t = this.tPaso, i = this.paso, compas = Math.floor(i / 16), st = i % 16, rot = Math.floor(compas / 4) % 16;
      const K = euclid(5, 16, rot), Tk = euclid(7, 16, (rot * 3) % 16), sw = (st % 2) * PASO * .12;
      if (st === 0 || K[st]) this.bombo(t, st === 0 ? 1 : .78);
      if (Tk[st] && this.rnd() < .35 + this.dens * .65) this.tick(t + sw, .6 + this.rnd() * .4, false);
      if (this.rnd() < this.dens * .5) this.tick(t + sw + PASO / 2, .35 + this.rnd() * .3, this.rnd() < .25);   // contratiempos que trae el flujo
      if (st === 15 && compas % 4 === 3) for (let r = 0; r < 4; r++) this.tick(t + r * PASO / 4, .5 + r * .1, true);   // ratchet de fin de frase (escrito, no al azar)
      this.paso++; this.tPaso += PASO;
    }
    // el formante sigue a la tensión: más retiradas, más cerrado y más grave
    this.form.frequency.setTargetAtTime(Math.max(160, 520 - (est.R || 0) * 6), Math.max(this.ctx.currentTime, hasta - 1), 2);
  }
  retirada(t) { const q = Math.ceil(Math.max(this.ctx.currentTime + .01, t) / (PASO / 2)); if (this.huecosHechos.has(q)) return;   // uno por casilla de 1/32
    this.huecosHechos.add(q); if (this.huecosHechos.size > 4000) this.huecosHechos = new Set([...this.huecosHechos].slice(-1000)); this.hueco(q * PASO / 2); }   // los huecos caen en la rejilla de 1/32
}
