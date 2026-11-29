// VØID_LOOM · OVERHEAD — MOTOR de sonido continuo (Web Audio). Nunca hay pista grabada: todo se sintetiza en vivo y no se repite.
// Funciona igual con AudioContext (sala) y con OfflineAudioContext (render de validación): todo se programa en tiempos absolutos.
//
// CAPAS CONTINUAS (dark ambient de drones, línea Tineidae)
//   SUB      Re1 que respira; se aparta (ducking) en cada golpe
//   CINTA    sierras desafinadas → paso bajo resonante que sigue la TENSIÓN del director, con deriva lenta
//   ESPECTRO parciales de Re2 cuyas amplitudes caminan solas (se reprograman cada pocos segundos: nunca igual)
//   GRANOS   nube de tonos en Re frigio; la densidad sigue cuántas máquinas hay iluminadas sobre la sala
// GESTOS (los dispara el dato)
//   paso()      una máquina real entra en el cielo de la sala: doppler que cruza el estéreo
//   reverso()   crecida invertida que lleva a cada corte de plano
//   destello()  EL OBJETO: vidrio que crece y sub que cae
//   cuenta()    LA CUENTA: escalera de Shepard + cada máquina contada
//   dueno()     EL DUEÑO: tensión en anillo, silencio real y la RUPTURA (BRAAM + sub + placas) con su cola
//   sombra()    la máquina que seguimos entra en la sombra de la Tierra: su sonido se corta en seco
const RE = 36.708, FRIGIO = [1, 16 / 15, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5];

function sala(ctx, seg = 6, caida = 1.1, corte = 2000) {
  const N = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, N, ctx.sampleRate), k = Math.exp(-2 * Math.PI * corte / ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; let s = 1234 + c * 777;
    for (let i = 0; i < N; i++) { s = (s * 16807) % 2147483647; y = y * k + ((s / 2147483647) * 2 - 1) * (1 - k); d[i] = y * Math.exp(-i / ctx.sampleRate * caida) * Math.min(1, i / (ctx.sampleRate * .04)); } }
  const cv = ctx.createConvolver(); cv.buffer = b; return cv;
}

export class Motor {
  constructor(ctx, semilla = 1) {
    this.ctx = ctx; let s = (semilla >>> 0) || 1; this.rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const c = ctx;
    // máster: bus seco + sala grande, agudos domados, limitador, volumen
    this.vol = c.createGain(); this.vol.gain.value = .8;
    this.silencio = c.createGain(); this.silencio.gain.value = 1;
    const brillo = c.createBiquadFilter(); brillo.type = 'highshelf'; brillo.frequency.value = 2500; brillo.gain.value = -7;
    const grave = c.createBiquadFilter(); grave.type = 'highpass'; grave.frequency.value = 24;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .3;
    this.bus = c.createGain(); this.rv = sala(c); const mo = c.createGain(); mo.gain.value = .42;
    this.bus.connect(brillo); this.bus.connect(this.rv).connect(mo).connect(brillo);
    brillo.connect(grave).connect(lim).connect(this.silencio).connect(this.vol).connect(c.destination);
    this.duck = c.createGain(); this.duck.gain.value = 1; this.duck.connect(this.bus);
    this.hasta = 0;
  }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  _osc(tipo, f, t0, t1, dest, g = 1, det = 0) { const o = this.ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det;
    const a = this.ctx.createGain(); a.gain.value = g; o.connect(a).connect(dest); o.start(t0); o.stop(t1); return { o, a }; }

  // ---------- arranque de las capas continuas
  arranca(t0) {
    const c = this.ctx; this.t0 = t0;
    // SUB que respira
    const sub = c.createGain(); sub.gain.value = 0; sub.gain.setValueAtTime(0, t0); sub.gain.linearRampToValueAtTime(.27, t0 + 6); sub.connect(this.duck);
    this._osc('sine', RE, t0, t0 + 1e6, sub, 1); this._osc('sine', RE * 2, t0, t0 + 1e6, sub, .16);
    const lfo = this._osc('sine', 1 / 9.5, t0, t0 + 1e6, sub.gain, .09);
    // CINTA: sierras → paso bajo resonante (la tensión mueve el corte)
    this.cinta = c.createBiquadFilter(); this.cinta.type = 'lowpass'; this.cinta.Q.value = 7; this.cinta.frequency.value = 160;
    const cg = c.createGain(); cg.gain.value = 0; cg.gain.setValueAtTime(0, t0); cg.gain.linearRampToValueAtTime(.055, t0 + 8);
    const cpL = c.createStereoPanner(), cpR = c.createStereoPanner(); cpL.pan.value = -.35; cpR.pan.value = .35;
    this.cinta.connect(cg); cg.connect(cpL).connect(this.duck); cg.connect(cpR).connect(this.duck);
    for (const [r, d] of [[2, -9], [2, 7], [2 * FRIGIO[4], -4], [2 * FRIGIO[4], 8], [4, -5], [4 * FRIGIO[1], 3]]) this._osc('sawtooth', RE * r, t0, t0 + 1e6, this.cinta, 1, d);
    this._osc('sine', 1 / 7.3, t0, t0 + 1e6, this.cinta.frequency, 40);      // la cinta respira
    // ESPECTRO: parciales cuyas ganancias se reprograman en tick()
    this.parciales = [];
    for (let k = 1; k <= 22; k++) { const f = 2 * RE * k * (1 + .0007 * k * k); if (f > 2300) break;
      const g = c.createGain(); g.gain.value = 0; g.connect(this.duck); this._osc('sine', f, t0, t0 + 1e6, g, 1); this.parciales.push({ g, k }); }
    this.hasta = t0;
  }

  // ---------- se llama a menudo (cada frame o cada segundo): programa los próximos segundos según el estado del director
  // est: {tension 0..1, iluminadas (nº sobre la sala), estado}
  tick(ahora, est) {
    const c = this.ctx, T = Math.max(ahora, this.hasta), hasta = ahora + 3;
    if (T >= hasta) return;
    // tensión → corte de la cinta
    const ten = Math.max(0, Math.min(1, est.tension ?? .2));
    this.cinta.frequency.setTargetAtTime(90 + 1000 * Math.pow(ten, 1.7), T, 1.2);
    // espectro: cada parcial camina a un nuevo valor
    for (const p of this.parciales) { const a = Math.pow(this.rnd(), 2) * (1 / Math.pow(p.k, .9)) * (p.k % 2 ? 1.4 : .7) * (.05 + .1 * (est.espectro ?? .5));
      p.g.gain.setTargetAtTime(a, T + this.rnd() * 2, 1.5 + this.rnd() * 2); }
    // granos: densidad según las máquinas iluminadas sobre la sala
    const dens = .8 + Math.min(8, (est.iluminadas || 0) / 25) + 4 * ten;
    for (let t = T; t < hasta;) { t += -Math.log(1 - this.rnd()) / dens; if (t >= hasta) break; if (est.mudo) continue;
      const f = RE * 2 ** [2, 3, 3, 4][Math.floor(this.rnd() * 4)] * FRIGIO[Math.floor(this.rnd() * 7)];
      this._grano(f, t, .15 + this.rnd() * .6, .024 * (.4 + .6 * this.rnd()), this.rnd() * 1.8 - .9); }
    this.hasta = hasta;
  }
  _grano(f, t, du, g, pan) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), a = c.createGain(), a2 = c.createGain(), p = c.createStereoPanner();
    o.frequency.value = f; o2.frequency.value = f * 2.003; a2.gain.value = .18; p.pan.value = pan;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + du * .5); a.gain.linearRampToValueAtTime(0, t + du);
    o.connect(a); o2.connect(a2).connect(a); a.connect(p).connect(this.duck); o.start(t); o2.start(t); o.stop(t + du + .02); o2.stop(t + du + .02); }
  _ducking(t, prof = .6, rel = .7) { const g = this.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(1 - prof, t, .01); g.setTargetAtTime(1, t + .05, rel); }

  // ---------- GESTOS
  paso(t, pan0 = 0, fuerza = .5, grave = false) {                       // una máquina real entra en el cielo de la sala
    const c = this.ctx, du = .6 + .8 * this.rnd(), f = RE * 2 ** (grave ? 2 : 3 + (this.rnd() < .4 ? 1 : 0)) * FRIGIO[Math.floor(this.rnd() * 7)];
    const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
    o.frequency.setValueAtTime(f * 1.05, t); o.frequency.linearRampToValueAtTime(f * .95, t + du);
    p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, -pan0 * .9)), t + du);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * fuerza, t + du * .45); g.gain.linearRampToValueAtTime(0, t + du);
    o.connect(lp).connect(g).connect(p).connect(this.bus); o.start(t); o.stop(t + du + .02);
  }
  reverso(tCorte, dur = 2.4) {                                          // crecida invertida hacia un corte
    const c = this.ctx, t0 = tCorte - dur, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
    const cv = new Float32Array(64); for (let i = 0; i < 64; i++) cv[i] = .11 * Math.pow(i / 63, 3);
    g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(cv, t0, dur - .03); g.gain.linearRampToValueAtTime(0, tCorte);
    lp.frequency.setValueAtTime(300, t0); lp.frequency.exponentialRampToValueAtTime(1600, tCorte);
    g.connect(lp).connect(this.bus);
    for (const r of [1, FRIGIO[2], FRIGIO[4], 2]) this._osc('sawtooth', RE * 4 * r, t0, tCorte + .02, g, .25, (this.rnd() - .5) * 14);
  }
  placa(t, f0, dur = 6, g0 = .12, pan = 0) {                             // resonador modal (placa metálica)
    const c = this.ctx, p = c.createStereoPanner(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; p.pan.value = pan; lp.connect(p).connect(this.bus);
    for (const [r, a] of [[1, 1], [1.59, .6], [2.14, .45], [2.65, .3], [3.91, .18], [5.1, .1]]) { const o = this._osc('sine', f0 * r, t, t + dur, lp, 0);
      o.a.gain.setValueAtTime(0, t); o.a.gain.linearRampToValueAtTime(g0 * a, t + .004); o.a.gain.setTargetAtTime(0, t + .01, dur * .3 / Math.sqrt(r)); }
  }
  destello(t) {                                                        // EL OBJETO: el reflejo del sol en los paneles
    const c = this.ctx;
    for (const [r, pan] of [[1, -.35], [FRIGIO[4], .35], [2, 0]]) {
      const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), lp = c.createBiquadFilter(), p = c.createStereoPanner();
      const f = RE * 8 * r; o.frequency.value = f; m.frequency.value = f * 1.5; lp.type = 'lowpass'; lp.frequency.value = 1500; p.pan.value = pan;
      mg.gain.setValueAtTime(0, t - 4); mg.gain.linearRampToValueAtTime(f * 1.1, t); mg.gain.linearRampToValueAtTime(1, t + 5);
      g.gain.setValueAtTime(0, t - 4); g.gain.setTargetAtTime(.05, t - 4, 1.4); g.gain.setTargetAtTime(0, t + .2, 1.7);
      m.connect(mg).connect(o.frequency); o.connect(g).connect(lp).connect(p).connect(this.bus); o.start(t - 4); m.start(t - 4); o.stop(t + 9); m.stop(t + 9); }
    const s = this._osc('sine', 80, t, t + 6, this.bus, 0); s.o.frequency.setValueAtTime(80, t); s.o.frequency.setTargetAtTime(30, t, .9);
    s.a.gain.setValueAtTime(.42, t); s.a.gain.setTargetAtTime(0, t + .05, 1.6); this._ducking(t, .5, .8);
  }
  cuenta(t0, dur = 15) {                                               // LA CUENTA: escalera de Shepard mientras la cámara se aleja
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; g.connect(lp).connect(this.bus);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.075, t0 + 2.5); g.gain.setValueAtTime(.075, t0 + dur - 1.5); g.gain.linearRampToValueAtTime(0, t0 + dur);
    for (let k = 0; k < 7; k++) { const o = c.createOscillator(), a = c.createGain(); o.connect(a).connect(g);
      const N = 40; const fr = new Float32Array(N), am = new Float32Array(N);
      for (let i = 0; i < N; i++) { const oc = (k + 1.6 * i / (N - 1)) % 7; fr[i] = 40 * 2 ** oc; am[i] = Math.exp(-(((oc - 3.2) / 1.4) ** 2)); }
      o.frequency.setValueCurveAtTime(fr, t0, dur); a.gain.setValueCurveAtTime(am, t0, dur); o.start(t0); o.stop(t0 + dur + .05); }
  }
  contada(t, n, dn) { for (let j = 0; j < Math.min(dn, 24); j++) this.paso(t + j * .04 + this.rnd() * .03, this.rnd() * 2 - 1, .8 / (1 + j * .06)); }
  // EL DUEÑO: tensión desde tT0, silencio real desde tSil, RUPTURA en tR
  dueno(tT0, tSil, tR) {
    const c = this.ctx;
    // tensión: clúster de segunda menor en anillo + latido que se acelera
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000; const g = c.createGain(); g.gain.setValueAtTime(0, tT0); g.gain.linearRampToValueAtTime(.24, tSil); g.gain.setValueAtTime(0, tSil);
    const anillo = c.createGain(); anillo.gain.value = 0; const mod = this._osc('sine', 23, tT0, tSil, anillo.gain, 1); mod.o.frequency.linearRampToValueAtTime(55, tSil);
    lp.connect(anillo).connect(g).connect(this.bus);
    for (const [f, a] of [[RE * 4, .4], [RE * 4 * 16 / 15, .4], [RE * 8 * 6 / 5, .24]]) this._osc('sine', f, tT0, tSil + .01, lp, a);
    for (let t = tT0 + 1, k = 0; t < tSil - .3; k++) { const per = 1.25 - .65 * Math.min(1, (t - tT0) / (tSil - tT0));
      const o = this._osc('sine', 80, t, t + .9, this.bus, 0); o.o.frequency.setValueAtTime(80, t); o.o.frequency.exponentialRampToValueAtTime(38, t + .12); o.a.gain.setValueAtTime(.45, t); o.a.gain.setTargetAtTime(0, t, .2); t += per; }
    // silencio real
    this.silencio.gain.setValueAtTime(1, tSil - .02); this.silencio.gain.linearRampToValueAtTime(0, tSil); this.silencio.gain.setValueAtTime(0, tR - .001); this.silencio.gain.setValueAtTime(1, tR);
    // RUPTURA: BRAAM (sierras por paso bajo resonante que cae) + sub que cae + dos placas, y su cola
    const bl = c.createBiquadFilter(); bl.type = 'lowpass'; bl.Q.value = 3; bl.frequency.setValueAtTime(1500, tR); bl.frequency.setTargetAtTime(55, tR, 1.2);
    const bg = c.createGain(); bg.gain.setValueAtTime(0, tR); bg.gain.linearRampToValueAtTime(.34, tR + .02); bg.gain.setTargetAtTime(0, tR + .05, 4.8); bl.connect(bg).connect(this.bus);
    for (const [f, a] of [[RE, 1], [RE * 1.004, 1], [RE * 2 * .997, .8], [RE * 3, .45]]) this._osc('sawtooth', f, tR, tR + 18, bl, a / 3.2);
    const s = this._osc('sine', 85, tR, tR + 12, this.bus, 0); s.o.frequency.setTargetAtTime(25, tR, 1.1); s.a.gain.setValueAtTime(1, tR); s.a.gain.setTargetAtTime(0, tR + .05, 2.6);
    this.placa(tR, RE * 2, 14, .2, -.4); this.placa(tR, RE * 2 * FRIGIO[1], 13, .16, .4); this._ducking(tR, .9, 1.6);
    // cola congelada: granos largos y graves que siguen sonando, cada vez más oscuros
    for (let k = 0; k < 60; k++) { const t = tR + 1.5 + Math.pow(k / 60, 1.3) * 16; this._grano(RE * 2 ** (1 + (k % 3)) * FRIGIO[k % 7], t, .6 + this.rnd() * .9, .05 * (1 - k / 70), this.rnd() * 1.6 - .8); }
  }
  sombra(t) { this.placa(t, RE * 4 * FRIGIO[5], 3, .05, 0); }          // la máquina entra en la sombra de la Tierra
}
