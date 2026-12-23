// VØID_LOOM · ALL CLEAR — el SONIDO: solo sirenas. Una por región en alerta y nada más. Cuando no queda ninguna, silencio.
// Cada sirena es una mecánica de verdad: un rotor con dos coronas de agujeros en proporción 5:6 que corta el aire. Al coger vueltas sube el tono,
// se abre el timbre y late el corte de las palas; al soltarla, pierde vueltas y se apaga sola. Su curva es la de la luz (director.vueltas).
// La que acaba de saltar suena cerca. Con los minutos se va alejando: más sala, menos detalle, como se oye una ciudad de noche.
import { vueltas } from './director.js';
import { N } from './regiones.js';
const NOTA = [110, 146.83, 220, 87.31, 293.66, 146.83, 130.81, 174.61, 73.42, 220, 98];   // la corona grave; la otra va una tercera menor por encima
export class Motor {
  constructor(ctx) { this.ctx = ctx; }
  async carga() {}
  arranca(t) {
    const c = this.ctx, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.base = c.currentTime - t;
    this.sal = this.sal || g(0.8, c.destination); const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.knee.value = 10; lim.attack.value = 0.02; lim.release.value = 0.4; lim.connect(g(0.9, this.sal));
    this.hueco = g(1, lim);
    // sala: hormigón grande y oscuro, calculada una vez
    const n = Math.round(6.5 * c.sampleRate), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const e = i / c.sampleRate, a = 0.04 + 0.2 * Math.exp(-e / 0.9); y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-e / 1.7) * Math.min(1, e / 0.03); } }
    const cv = c.createConvolver(); cv.buffer = ir; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 95; cv.connect(hp); hp.connect(g(0.6, this.hueco)); this.env = cv; const h2 = c.createBiquadFilter(); h2.type = 'highpass'; h2.frequency.value = 70; h2.connect(this.hueco); this.seco = g(1, h2);
    const H = [0, 1, 0.42, 0.30, 0.17, 0.13, 0.05, 0.07, 0.03], re = new Float32Array(H.length), im = new Float32Array(H.length); H.forEach((a, h) => { im[h] = a * Math.cos(h * 0.7); re[h] = a * Math.sin(h * 0.7); }); this.onda = c.createPeriodicWave(re, im); this.v = new Array(N).fill(null);
  }
  volumen(v) { if (!this.sal) { this.sal = this.ctx.createGain(); this.sal.connect(this.ctx.destination); } this.sal.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  // antes de una alerta nueva, todas callan un instante
  plan(p) {
    if (p.tipo !== 'SALTA') return; const c = this.ctx, en = this.base + p.t0, h = this.hueco.gain, a = Math.max(c.currentTime, en - 0.34);
    h.cancelScheduledValues(c.currentTime); h.setValueAtTime(1, a); h.linearRampToValueAtTime(0.0001, Math.max(a + 0.01, en - 0.24)); h.setValueAtTime(0.0001, Math.max(a + 0.02, en - 0.03)); h.linearRampToValueAtTime(1, en + 0.05);
  }
  voz(i) {
    const c = this.ctx, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }, p = c.createStereoPanner(); p.pan.value = (i / (N - 1) - 0.5) * 1.7;
    const seco = g(0, this.seco), sala = g(0, this.env); p.connect(seco); p.connect(sala); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200; f.Q.value = 0.6; f.connect(p); const corte = g(0.86, f);
    const osc = (tipo, amp) => { const o = c.createOscillator(); if (tipo) o.setPeriodicWave(this.onda); o.frequency.value = 10; o.connect(g(amp, corte)); o.start(); return o; };
    const pala = c.createOscillator(), hondo = g(0.14, corte.gain); pala.frequency.value = 1; pala.connect(hondo); pala.start();   // las palas trocean el aire
    return { o: [osc(1, 0.5), osc(1, 0.42), osc(0, 0.34)], pala, f, seco, sala };
  }
  late(t, mem) {
    if (!this.v) return; const c = this.ctx, en = c.currentTime + 0.06, ta = t + 0.06; let n = 0; mem.forEach((m) => { if (m.t1 != null && ta >= m.t1 && (m.t0 == null || ta < m.t0)) n++; }); const norma = 0.24 / Math.sqrt(1 + 0.24 * n);
    mem.forEach((m, i) => { const w = vueltas(m, i, ta); let v = this.v[i];
      if (w < 0.012) { if (v) { v.seco.gain.setTargetAtTime(0, en, 0.1); v.sala.gain.setTargetAtTime(0, en, 0.1); [...v.o, v.pala].forEach((o) => o.stop(en + 1)); this.v[i] = null; } return; }
      if (!v) v = this.v[i] = this.voz(i);
      const edad = Math.max(0, ta - m.t1), cerca = Math.exp(-edad / 26), f = NOTA[i % NOTA.length] * (1 + 0.004 * Math.sin(i * 2.3)) * (1 + 0.0022 * Math.sin(ta * 0.41 + i * 1.7)) * w, k = 0.035, a = Math.pow(w, 1.7) * norma * (NOTA[i % NOTA.length] > 250 ? 0.7 : 1);
      v.o[0].frequency.setTargetAtTime(f, en, k); v.o[1].frequency.setTargetAtTime(f * 1.2, en, k); v.o[2].frequency.setTargetAtTime(f / 2, en, k); v.pala.frequency.setTargetAtTime(Math.max(0.5, f / 11), en, k);
      v.f.frequency.setTargetAtTime(160 + (620 + 900 * cerca) * w * w, en, 0.06); v.seco.gain.setTargetAtTime(a * (0.30 + 1.05 * cerca), en, 0.06); v.sala.gain.setTargetAtTime(a * (0.95 + 0.35 * cerca), en, 0.06); });
  }
}
