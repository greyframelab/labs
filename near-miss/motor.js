// VØID_LOOM · NEAR MISS — el SONIDO. NM-3 0X56 · D3BR1S. Dark ambient glitch: dron y coro en Re#, casi sin batería, a 86 BPM. Cada cruce congela un trozo de la atmósfera
// y lo repite cada vez más deprisa, en su instante exacto: más cerca, más corto y más fuerte.
// Antes de un cruce a menos de 500 m, casi silencio; en el instante, el golpe grande; después vuelve todo a la vez.
import { LIMITE, SOLO, CORTE } from './director.js';
const TOMAS = ['dron', 'ritmo', 'cruce_1', 'cruce_2', 'cruce_3', 'chispa', 'vuelta'];
export class Motor {
  constructor(c) { this.c = c; this.b = {}; this.hechos = new Set(); }
  async carga() { await Promise.all(TOMAS.map(async (n) => { const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) throw new Error(n); this.b[n] = await this.c.decodeAudioData(await r.arrayBuffer()); })); }
  arranca() {
    const c = this.c, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.sal = this.sal || g(.8, c.destination);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.ratio.value = 12; lim.knee.value = 4; lim.attack.value = .003; lim.release.value = .18; lim.connect(this.sal); this.hueco = g(1, lim); this.gr = g(.9, lim);
    // bucles sin costura: el mp3 trae un compás antes y otro después del tramo que se repite
    const BAR = 240 / 86; for (const [n, v] of [['dron', .85], ['ritmo', .55]]) { const s = c.createBufferSource(); s.buffer = this.b[n]; s.loop = true; s.loopStart = BAR; s.loopEnd = BAR * 9; const q = g(0, this.hueco); s.connect(q); s.start(0, BAR); q.gain.setTargetAtTime(v, c.currentTime, 1.2); this[n] = q; }
    this.viva = true;
  }
  volumen(v) { if (!this.sal) { this.sal = this.c.createGain(); this.sal.connect(this.c.destination); } this.sal.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  toca(n, en, v, pan, d) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.b[n]; g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(d); s.start(Math.max(c.currentTime, en)); }
  // L = parejas del director; ahora = ms del reloj del dato
  late(L, ahora) {
    if (!this.viva) return; const c = this.c, h = this.hueco.gain;
    for (const p of L) { const f = (p.e.t - ahora) / 1000, id = p.e.t + '·' + p.e.ia; if (f > .9 || f < -.05 || this.hechos.has(id)) continue; this.hechos.add(id); const en = c.currentTime + f, pan = Math.max(-.8, Math.min(.8, p.of[0] / -p.of[2]));
      if (p.solo && en > (this.libre || 0)) { this.libre = en + SOLO + 6; const a = Math.max(c.currentTime, en - CORTE); h.cancelScheduledValues(a); h.setValueAtTime(1, a); h.linearRampToValueAtTime(.02, a + .03); h.setValueAtTime(.02, en + .2); h.linearRampToValueAtTime(.16, en + SOLO - .1); h.setValueAtTime(1, en + SOLO); this.toca('chispa', en, .95, 0, this.gr); this.toca('vuelta', en + SOLO, .85, 0, this.gr); }
      else { const k = Math.max(.12, (5.4 - p.e.km) / 5) * Math.min(1, 16 / -p.of[2] + .35); this.toca('cruce_' + (1 + (p.e.ib % 3)), en, .30 + .75 * k, pan, this.hueco); } }
    if (this.hechos.size > 600) this.hechos = new Set([...this.hechos].slice(-200));
  }
}
