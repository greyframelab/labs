// VØID_LOOM · NEAR MISS — el SONIDO. NM-4 0X00 · DR1FT. Drones oscuros en Re#, sin pulso: dos bucles de largos que no encajan (31 y 43 s), así que nunca suena dos veces igual.
// Mientras llegan, el filtro se abre muy despacio. Antes del cruce, casi nada. En su instante, un golpe hondo que se queda colgado; al deshacerse, vuelve al revés hasta el silencio.
// Los cruces que la sala no abre son tonos lejanos, cada uno en su segundo, a la vez que su luz.
import { DESHACE } from './director.js';
const TOMAS = ['dron', 'abismo', 'cuerpo', 'lejos_1', 'lejos_2', 'lejos_3', 'lejos_4', 'lejos_5'], LARGO = { dron: 31, abismo: 43 };
export class Motor {
  constructor(c) { this.c = c; this.b = {}; this.hechos = new Set(); }
  async carga() {
    await Promise.all(TOMAS.map(async (n) => { const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) throw new Error(n); this.b[n] = await this.c.decodeAudioData(await r.arrayBuffer()); }));
    // el mp3 trae un hueco delante: se quita, para que el golpe caiga en su instante. Y del golpe, su reverso
    const c = this.c, corta = (b, seg, rev) => { const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .012) i++; i = Math.max(0, i - 48); const n = Math.min(b.length - i, Math.round(seg * b.sampleRate)), o = c.createBuffer(2, n, b.sampleRate); for (let k = 0; k < 2; k++) { const s = b.getChannelData(Math.min(k, b.numberOfChannels - 1)), d = o.getChannelData(k); for (let j = 0; j < n; j++) d[j] = rev ? s[i + n - 1 - j] * Math.pow(j / n, 1.6) : s[i + j]; } return o; };
    this.b.reves = corta(this.b.cuerpo, 4.2, true); this.b.cuerpo = corta(this.b.cuerpo, 20); for (let i = 1; i < 6; i++) this.b['lejos_' + i] = corta(this.b['lejos_' + i], 20);
  }
  arranca() {
    const c = this.c, g = (v, d) => { const x = c.createGain(); x.gain.value = v; x.connect(d); return x; }; this.sal = this.sal || g(.8, c.destination);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.knee.value = 4; lim.attack.value = .004; lim.release.value = .25; lim.connect(this.sal); this.hueco = g(1, lim); this.gr = g(.95, lim); this.fi = c.createBiquadFilter(); this.fi.type = 'lowpass'; this.fi.Q.value = .4; this.fi.frequency.value = 900; this.fi.connect(this.hueco);
    // bucles sin costura: el mp3 trae 2 s de guarda a cada lado del tramo que se repite. Cada uno entra por un sitio distinto
    for (const [n, v] of [['dron', .95], ['abismo', .90]]) { const s = c.createBufferSource(); s.buffer = this.b[n]; s.loop = true; s.loopStart = 2; s.loopEnd = 2 + LARGO[n]; const q = g(0, this.fi); s.connect(q); s.start(0, 2 + (Date.now() / 1000) % LARGO[n]); q.gain.setTargetAtTime(v, c.currentTime, 1.6); }
    this.viva = true;
  }
  volumen(v) { if (!this.sal) { this.sal = this.c.createGain(); this.sal.connect(this.c.destination); } this.sal.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  toca(n, en, v, pan, d, corta) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), t = Math.max(c.currentTime, en); s.buffer = this.b[n]; g.gain.value = v; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(d); s.start(t, Math.max(0, t - en)); if (corta) { g.gain.setValueAtTime(v, Math.max(t, corta - 1.2)); g.gain.linearRampToValueAtTime(0, corta); s.stop(corta + .05); } }
  // p = pareja que se abre (o la siguiente) · E = todos los cruces · ahora = ms del reloj del dato
  late(p, E, ahora) {
    if (!this.viva) return; const c = this.c, h = this.hueco.gain, fr = this.fi.frequency, en = (t) => c.currentTime + (t - ahora) / 1000;
    if (p) { const f = (p.e.t - ahora) / 1000, t = en(p.e.t);
      if (f > 1.2 && f < 16 && this.sube !== p.id) { this.sube = p.id; fr.cancelScheduledValues(c.currentTime); fr.setTargetAtTime(420, c.currentTime, .8); fr.setTargetAtTime(2600, c.currentTime + Math.min(3, f * .3), Math.max(1, f * .42)); }
      if (f < .9 && f > -.05 && !this.hechos.has(p.id)) { this.hechos.add(p.id); const T1 = t + p.dura + DESHACE, k = Math.max(.4, Math.min(1, (5.6 - p.e.km) / 5)), a = Math.max(c.currentTime, t - .5);
        h.cancelScheduledValues(a); h.setValueAtTime(1, a); h.linearRampToValueAtTime(.02, a + .16); h.setValueAtTime(.02, t + .1); h.linearRampToValueAtTime(.7, t + 4); h.setValueAtTime(.7, T1 - .9); h.linearRampToValueAtTime(0, T1); h.setValueAtTime(0, T1 + .35); h.linearRampToValueAtTime(1, T1 + 3); fr.cancelScheduledValues(t); fr.setValueAtTime(700, t);
        this.toca('cuerpo', t, .32 + .46 * k, 0, this.gr, T1); this.toca('reves', T1 - 4.2, .32 + .46 * k, 0, this.gr); this.gr.gain.setValueAtTime(.95, T1 - .01); this.gr.gain.linearRampToValueAtTime(0, T1 + .02); this.gr.gain.setValueAtTime(.95, T1 + 1.2); } }
    const ini = this.i0 && this.E === E ? this.i0 : 0; let i = ini; this.E = E; while (i < E.length && E[i].t < ahora - 50) i++; this.i0 = Math.max(0, i - 2);
    for (; i < E.length && E[i].t < ahora + 900; i++) { const e = E[i], id = 'x' + e.t + '·' + e.ia; if (this.hechos.has(id) || (p && e === p.e)) continue; this.hechos.add(id); const r = (e.ia * 7919 + e.ib) % 1000 / 1000; this.toca('lejos_' + (1 + (e.ib % 5)), en(e.t), .10 + .24 * Math.max(0, (5 - e.km) / 5), r * 1.6 - .8, this.hueco); }
    if (this.hechos.size > 900) this.hechos = new Set([...this.hechos].slice(-300));
  }
}
