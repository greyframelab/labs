// VØID_LOOM · NOBODY — el SONIDO. NB-DY 0X00 · N0B0DY. Sol# frigio, dark ambient, sin pulso ni batería: los disparos golpean cuencos afinados (resonador.js)
// y debajo están la tierra y los pads de BLIND SPOT, a media velocidad. Cuando el terminal pregunta si hay alguien, la sala se calla de verdad.
import { busca } from './datos.js';
import { aGrab, aPieza, teclas, VALE } from './director.js';
const TOMAS = ['calma', 'tormenta', 'muro', 'sube', 'golpe', 'sala'];
export class Motor {
  constructor(c) { this.c = c; this.b = {}; this.p = null; this.hechos = 0; }
  async carga() { await Promise.all([this.c.audioWorklet.addModule('./resonador.js'), ...TOMAS.map(async (n) => { const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) throw new Error(n); this.b[n] = await this.c.decodeAudioData(await r.arrayBuffer()); })]);
    const c = this.c, n = Math.round(.02 * c.sampleRate), t = (this.b.tecla = c.createBuffer(1, n, c.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) t[i] = Math.sin(2 * Math.PI * 1150 * i / c.sampleRate) * Math.exp(-i / c.sampleRate / .003); }
  arranca(destino) {
    const c = this.c, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.sal = this.sal || g(.8, destino || c.destination);
    // sin compresor: la sala tiene que poder callarse. Solo un techo suave
    const curva = (f, n = 4097) => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = f(i / (n - 1) * 4 - 2); return y; }, forma = (f) => { const w = c.createWaveShaper(), e = g(.5, w); w.curve = curva(f); return [e, w]; }, fil = (t, f) => { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = .6; return x; };
    const [te, tw] = forma((x) => { const a = Math.abs(x); return Math.sign(x) * (a < .55 ? a : .55 + .37 * Math.tanh((a - .55) / .37)); }); tw.connect(this.sal); const lp = fil('lowpass', 7500); lp.connect(te);
    const [pe, pw] = forma((x) => Math.tanh(x * 2.4)), ph = fil('highpass', 320), pl = fil('lowpass', 3600); lp.connect(pe); pw.connect(ph); ph.connect(pl); pl.connect(g(.30, te)); this.mix = lp;
    const sala = c.createConvolver(); sala.buffer = this.b.sala; const sg = g(.55, this.mix); sala.connect(sg); this.sala = sala;
    this.w = new AudioWorkletNode(c, 'cuencos', { numberOfInputs: 0, numberOfOutputs: 3, outputChannelCount: [2, 1, 1] }); const tono = c.createBiquadFilter(); tono.type = 'lowpass'; tono.frequency.value = 1900; tono.Q.value = .5; this.w.connect(tono, 0); this.voz = g(1.5, this.mix); tono.connect(this.voz); this.vozS = g(1.0, sala); tono.connect(this.vozS);
    const cl = c.createBiquadFilter(); cl.type = 'lowpass'; cl.frequency.value = 3000; this.w.connect(cl, 1); cl.connect(g(.10, this.mix)); cl.connect(g(.22, sala));
    const bo = fil('lowpass', 3300), bh = fil('highpass', 90); this.w.connect(bo, 2); bo.connect(bh); this.boca = g(.30, this.mix); bh.connect(this.boca); const bs = g(.34, sala); bh.connect(bs); this.bocaS = bs;
    this.cama = g(0, this.mix); const s = c.createBufferSource(); s.buffer = this.b.calma; s.loop = true; s.loopStart = 2; s.loopEnd = 74; s.connect(this.cama); s.start(0, 2 + Math.random() * 60); this.fx = g(1, this.mix); this.fxS = g(.10, sala); this.fx.connect(this.fxS); this.viva = true; if (this.solo) { if (this.solo === 'boca') { this.w.disconnect(0); this.w.disconnect(1); } else if (this.solo !== 'voz') { this.w.disconnect(); } if (this.solo !== 'cama') this.cama.disconnect(); if (this.solo !== 'fx') this.fx.disconnect(); }
  }
  volumen(v) { if (!this.sal) { this.sal = this.c.createGain(); this.sal.connect(this.c.destination); } this.sal.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  toca(n, en, v, d = this.fx) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = Math.max(c.currentTime, en); s.buffer = this.b[n]; g.gain.value = v; s.connect(g); g.connect(d); if (t - en < s.buffer.duration) s.start(t, t - en); s.onended = () => g.disconnect(); }
  corta() { const c = this.c, f = this.fx; f.gain.setTargetAtTime(0, c.currentTime, .15); setTimeout(() => f.disconnect(), 1500); this.fx = c.createGain(); this.fx.connect(this.mix); this.fx.connect(this.fxS); }
  // p: ciclo · t: segundo del ciclo ahora · ade: cuánto se programa por delante
  late(p, t, O, ade = .5) {
    if (!this.viva) return; const c = this.c, AC = (x) => c.currentTime + x - t, h = t + ade;
    if (this.p !== p) { this.p = p; this.i = null; this.im = null; this.K = teclas(p).filter((x) => x > t - .02); const G = this.cama.gain; G.cancelScheduledValues(c.currentTime); G.setTargetAtTime(.42, c.currentTime, 2.5); const Vz = [[this.voz.gain, 1.25], [this.vozS.gain, .8]]; for (const [g, v] of Vz) { g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(v, c.currentTime, .3); const B = (x, k, q) => { if (x > t) g.setTargetAtTime(v * k, AC(x), q); }; B(p.s1 - .38, 0, .02); B(p.s1, 1.25, .02); B(p.v0, 1, .4); B(p.pide - .1, .04, .14); B(p.resp - .01, .85, .01); B(p.fin - .05, 0, .05); }
      const A = (x, v, k) => { if (x > t) G.setTargetAtTime(v, AC(x), k); }; A(p.s1 - 9, .62, 3); A(p.s1 - .38, 0, .02); A(p.s1, .45, .5); A(p.v0, .08, .6); A(p.v1 - 1.2, .42, 1.6); A(p.pide - .15, .03, .22); A(p.resp, .55, .05); A(p.fin - .1, 0, .06); A(p.fin + VALE + 1.2, .16, 1.6);
      const una = (n, x, v) => { if (x > t - 2) this.toca(n, AC(x), v); }; this.w.port.postMessage({ voz: [AC(p.resp) + .02, AC(p.fin) - .12] }); una('golpe', p.fin + VALE, .22); una('sube', p.s1 - 4.55, .55); una('tormenta', p.s1, .84); una('sube', p.v0 - 4.5, .42); una('muro', p.v0, .76); if (p.resp != null) una('golpe', p.resp, .46);
    }
    const o = O[p.k], ev = [], den = (T, i, r) => Math.max(1, Math.pow(busca(T, r + .25) - busca(T, r - .25), .62)); const lento = (x) => x >= p.s1 && x < p.s2;
    let i = this.i == null ? busca(o.T, aGrab(p, t)) : this.i; const r1 = aGrab(p, h); for (; i < o.T.length && o.T[i] < r1; i++) { const x = aPieza(p, o.T[i]); if (x > p.fin) break; const v = Math.pow(Math.abs(o.A[i]) / 50, .8) / (lento(x) ? Math.max(1, Math.pow(busca(o.T, o.T[i] + .04) - busca(o.T, o.T[i] - .04), .62)) : den(o.T, i, o.T[i])) * (lento(x) ? .62 : 1) * (x >= p.v0 && x < p.v1 ? .3 : 1); ev.push([AC(x), o.C[i], v]); } this.i = i;
    if (h > p.v0 && t < p.v1) { this.im = this.im || O.map((oo, j) => busca(oo.T, p.r45[j] + .6)); O.forEach((oo, j) => { const n = oo.n / oo.dur * 11; let y = this.im[j]; const base = p.r45[j] + .6 - p.v0; for (; y < oo.T.length && oo.T[y] < h + base; y++) { const x = oo.T[y] - base; if (x < p.v1) ev.push([AC(x), 8 + j, 1.5 / Math.sqrt(Math.max(1, n))]); } this.im[j] = y; }); }
    if (ev.length) this.w.port.postMessage({ ev }); while (this.K.length && this.K[0] < h) this.toca('tecla', AC(this.K.shift()), .05, this.mix);
  }
}
