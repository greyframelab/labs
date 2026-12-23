// VØID_LOOM · NEAR MISS — el SONIDO. NM-3 0X56 · D3BR1S. Dark ambient glitch en Re#: dron, coro y materia a 86 BPM.
// Hace lo mismo que la imagen: casi silencio, el golpe se abre en el instante exacto del cruce, se queda colgado y vuelve al revés hasta la nada.
// Los demás cruces, los que la sala no enseña, se oyen de lejos: uno cada pocos segundos, cada uno en su instante.
import { DESHACE } from './director.js';
const TOMAS = ['dron', 'ritmo', 'cruce_1', 'cruce_2', 'cruce_3', 'chispa'];
export class Motor {
  constructor(c) { this.c = c; this.b = {}; this.hechos = new Set(); }
  async carga() {
    await Promise.all(TOMAS.map(async (n) => { const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) throw new Error(n); this.b[n] = await this.c.decodeAudioData(await r.arrayBuffer()); }));
    // el mp3 trae un hueco delante: se quita, para que el golpe caiga en su instante. Y del golpe grande, su reverso
    const c = this.c, corta = (b, seg, rev) => { const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .02) i++; i = Math.max(0, i - 48); const n = Math.min(b.length - i, Math.round(seg * b.sampleRate)), o = c.createBuffer(2, n, b.sampleRate); for (let k = 0; k < 2; k++) { const s = b.getChannelData(Math.min(k, b.numberOfChannels - 1)), d = o.getChannelData(k); for (let j = 0; j < n; j++) d[j] = rev ? s[i + n - 1 - j] * Math.pow(j / n, 1.3) : s[i + j]; } return o; };
    this.b.reves = corta(this.b.chispa, 3.4, true); for (const n of ['chispa', 'cruce_1', 'cruce_2', 'cruce_3']) this.b[n] = corta(this.b[n], 20);
  }
  arranca() {
    const c = this.c, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.sal = this.sal || g(.8, c.destination);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.knee.value = 4; lim.attack.value = .003; lim.release.value = .18; lim.connect(this.sal); this.hueco = g(1, lim); this.gr = g(.95, lim);
    // bucles sin costura: el mp3 trae un compás antes y otro después del tramo que se repite
    const BAR = 240 / 86; for (const [n, v] of [['dron', .95], ['ritmo', .38]]) { const s = c.createBufferSource(); s.buffer = this.b[n]; s.loop = true; s.loopStart = BAR; s.loopEnd = BAR * 9; const q = g(0, this.hueco); s.connect(q); s.start(0, BAR); q.gain.setTargetAtTime(v, c.currentTime, 1.2); this[n] = q; }
    this.viva = true;
  }
  volumen(v) { if (!this.sal) { this.sal = this.c.createGain(); this.sal.connect(this.c.destination); } this.sal.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  toca(n, en, v, pan, d) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), t = Math.max(c.currentTime, en); s.buffer = this.b[n]; g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(d); s.start(t, Math.max(0, t - en)); }
  // p = pareja que se abre (o la siguiente) · E = todos los cruces · ahora = ms del reloj del dato
  late(p, E, ahora) {
    if (!this.viva) return; const c = this.c, h = this.hueco.gain, en = (t) => c.currentTime + (t - ahora) / 1000;
    if (p) { const f = (p.e.t - ahora) / 1000; if (f < .9 && f > -.05 && !this.hechos.has(p.id)) { this.hechos.add(p.id); const t = en(p.e.t), T1 = t + p.dura + DESHACE, k = Math.max(.35, Math.min(1, (5.6 - p.e.km) / 5)), a = Math.max(c.currentTime, t - .42);
      h.cancelScheduledValues(a); h.setValueAtTime(1, a); h.linearRampToValueAtTime(.015, a + .06); h.setValueAtTime(.015, t + .05); h.linearRampToValueAtTime(.62, t + 2.2); h.setValueAtTime(.62, T1 - .5); h.linearRampToValueAtTime(0, T1); h.setValueAtTime(0, T1 + .4); h.linearRampToValueAtTime(1, T1 + 2.6);
      this.toca('chispa', t, .35 + .65 * k, 0, this.gr); this.toca('cruce_' + (1 + (p.e.ib % 3)), t, .5 + .5 * k, 0, this.gr); this.toca('reves', T1 - 3.4, .3 + .6 * k, 0, this.gr); this.gr.gain.setValueAtTime(.95, T1 - .01); this.gr.gain.linearRampToValueAtTime(0, T1 + .012); this.gr.gain.setValueAtTime(.95, T1 + 1.2); this.muda = T1 + .4; } }
    const ini = this.i0 && this.E === E ? this.i0 : 0; let i = ini; this.E = E; while (i < E.length && E[i].t < ahora - 50) i++; this.i0 = Math.max(0, i - 2);
    for (; i < E.length && E[i].t < ahora + 900; i++) { const e = E[i], id = 'x' + e.t + '·' + e.ia; if (this.hechos.has(id) || (p && e === p.e)) continue; this.hechos.add(id); const r = (e.ia * 7919 + e.ib) % 1000 / 1000; this.toca('cruce_' + (1 + (e.ib % 3)), en(e.t), .09 + .20 * Math.max(0, (5 - e.km) / 5), r * 1.6 - .8, this.hueco); }
    if (this.hechos.size > 900) this.hechos = new Set([...this.hechos].slice(-300));
  }
}
