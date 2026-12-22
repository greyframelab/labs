// VØID_LOOM · ALL CLEAR — el SONIDO. 4L-CL 0X6E · W41L. Una sirena mecánica por región en alerta: dos coronas de agujeros en proporción 5:6,
// como las de verdad, afinadas en Re menor. Su tono sigue la misma curva que la luz (director.vueltas). Debajo, ritmo roto a 110 BPM que
// se espesa cuando hay más regiones a la vez. Cuando no queda ninguna, silencio.
import { BAR, vueltas } from './director.js';
import { GOLPES } from './audio/golpes.js';
import { N } from './regiones.js';
const TOMAS = ['ritmo_1', 'ritmo_2', 'bajo', 'golpe'], NOTA = [110, 146.83, 220, 174.61, 293.66, 146.83, 130.81, 220, 110], L8 = 8 * BAR, clamp = (x) => Math.max(0, Math.min(1, x));
export const nivel2 = (n) => clamp((n - 4) / 4);
export function golpes(t, n) { if (!n) return 0; const q = ((t % L8) + L8) % L8, a = nivel2(n); let k = 0; for (const [nom, w] of [['ritmo_1', 1 - a], ['ritmo_2', a]]) if (w > 0) for (const [c, g] of GOLPES[nom]) { const d = q - c; if (d >= 0 && d < 0.5) k = Math.max(k, g * w * Math.exp(-d / 0.09)); } return k; }
export class Motor {
  constructor(ctx) { this.ctx = ctx; this.b = {}; }
  async carga() { await Promise.all(TOMAS.map(async (n) => { const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) throw new Error(n); this.b[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); })); }
  arranca(t, mem) {
    const c = this.ctx, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.base = c.currentTime - t;
    this.sal = this.sal || g(0.74, c.destination); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.knee.value = 4; lim.attack.value = 0.003; lim.release.value = 0.16; lim.connect(g(0.76, this.sal));
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; lp.connect(lim); this.hueco = g(1, lp); this.golpeG = g(0.9, lp);
    // sala: respuesta oscura de hormigón, calculada una vez
    const n = Math.round(4.6 * c.sampleRate), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const e = i / c.sampleRate, a = 0.05 + 0.17 * Math.exp(-e / 1.1); y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-e / 1.25) * Math.min(1, e / 0.018); } }
    const cv = c.createConvolver(); cv.buffer = ir; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150; cv.connect(hp); hp.connect(g(0.55, this.hueco)); this.env = g(1, cv);
    this.sir = g(0.62, this.hueco); this.sir.connect(this.env); const fs = c.createBiquadFilter(); fs.type = 'lowpass'; fs.frequency.value = 1500; fs.Q.value = 0.4; fs.connect(this.sir); this.fs = fs;
    // dron en Re
    this.dr = g(0, this.hueco); [36.71, 73.42, 73.6, 110.1, 146.5].forEach((f, i) => { const o = c.createOscillator(), a = g([0.5, 0.3, 0.26, 0.1, 0.06][i], this.dr); o.frequency.value = f; const l = c.createOscillator(), la = g([0, 0.1, 0.12, 0.06, 0.05][i], a.gain); l.frequency.value = 0.031 + i * 0.017; l.connect(la); l.start(); o.connect(a); o.start(); });
    // bucles, en el mismo compás que la imagen
    this.g = {}; const en = c.currentTime + 0.15, fase = ((en - this.base) % L8 + L8) % L8; for (const [nom, v] of [['ritmo_1', 0], ['ritmo_2', 0], ['bajo', 0]]) { const s = c.createBufferSource(); s.buffer = this.b[nom]; s.loop = true; s.loopStart = BAR; s.loopEnd = 9 * BAR; this.g[nom] = g(v, this.hueco); s.connect(this.g[nom]); s.start(en, BAR + fase); }
    const re = [0, 0], im = [0, 0]; [1, 2, 3, 4, 5, 7].forEach((h) => { im[h] = Math.cos(h * 0.7) / h ** 1.25; re[h] = Math.sin(h * 0.7) / h ** 1.25; }); for (let i = 0; i < 8; i++) { re[i] = re[i] || 0; im[i] = im[i] || 0; } this.onda = c.createPeriodicWave(new Float32Array(re), new Float32Array(im)); this.v = new Array(N).fill(null);
  }
  volumen(v) { if (!this.sal) { this.sal = this.ctx.createGain(); this.sal.connect(this.ctx.destination); } this.sal.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  golpe(t) { return golpes(t, this.n || 0); }
  // apagón y golpe de una alerta nueva, en el compás exacto
  plan(p, mem, t) {
    const c = this.ctx, en = this.base + p.t0; if (p.tipo !== 'SALTA' && p.tipo !== 'CLEAR') return; const h = this.hueco.gain; if (p.tipo === 'CLEAR') return;
    h.cancelScheduledValues(c.currentTime); h.setValueAtTime(1, Math.max(c.currentTime, en - 0.26)); h.linearRampToValueAtTime(0.0001, Math.max(c.currentTime + 0.01, en - 0.235)); h.setValueAtTime(0.0001, en - 0.004); h.linearRampToValueAtTime(1, en + 0.004);
    const s = c.createBufferSource(); s.buffer = this.b.golpe; s.playbackRate.value = 1; s.connect(this.golpeG); s.start(Math.max(c.currentTime, en - 0.02));
  }
  late(t, mem) {
    const c = this.ctx, en = c.currentTime + 0.06, ta = t + 0.06; let n = 0; mem.forEach((m) => { if (m.t1 != null && ta >= m.t1 && (m.t0 == null || ta < m.t0)) n++; }); this.n = n; const a = nivel2(n), on = n ? 1 : 0, pone = (x, v, k = 0.4) => x.gain.setTargetAtTime(v, en, k);
    pone(this.g.ritmo_1, on * (1 - a) * 0.56); pone(this.g.ritmo_2, on * a * 0.54); pone(this.g.bajo, on * (0.10 + 0.24 * clamp((n - 3) / 9)), 1.2); pone(this.dr, on * 0.15, 1.5); this.fs.frequency.setTargetAtTime(1150 + 40 * Math.min(12, n), en, 1);
    const norma = 1 / Math.sqrt(1 + 0.42 * n);
    mem.forEach((m, i) => { const w = vueltas(m, i, ta); let v = this.v[i];
      if (w < 0.012) { if (v) { v.a.gain.setTargetAtTime(0, en, 0.1); v.o.forEach((o) => o.stop(en + 1)); this.v[i] = null; } return; }
      if (!v) { const p = c.createStereoPanner(); p.pan.value = (i / (N - 1) - 0.5) * 1.6; p.connect(this.fs); const g = c.createGain(); g.gain.value = 0; g.connect(p); v = this.v[i] = { a: g, o: [1, 1.2].map((r, k) => { const o = c.createOscillator(); o.setPeriodicWave(this.onda); o.frequency.value = 20; const q = c.createGain(); q.gain.value = k ? 0.8 : 1; o.connect(q); q.connect(g); o.start(); return o; }) }; }
      const f = NOTA[i % NOTA.length] * (1 + 0.004 * Math.sin(i * 2.3)); v.o[0].frequency.setTargetAtTime(f * w, en, 0.03); v.o[1].frequency.setTargetAtTime(f * 1.2 * w, en, 0.03); const nueva = Math.exp(-Math.max(0, ta - m.t1) / 6); v.a.gain.setTargetAtTime(Math.pow(w, 1.6) * (norma + 0.55 * nueva) * (f > 250 ? 0.75 : 1), en, 0.05); });
  }
}
