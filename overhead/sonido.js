// VØID_LOOM · OVERHEAD 7 — SONIDO: OVH-7 0X56 · C4NOPY. Tres versiones de la misma partitura (tools/c4nopy.py), una por vuelta.
// La vuelta la marca el reloj (100 s desde el origen del tiempo): los golpes caen con la imagen aunque la salida esté en otro proceso.
// Cada versión es circular, así que en el cambio las dos suenan enteras y se funden sin hueco.
import { CICLO } from './hojas.js';
const XF = 1.5, N = 3;
export class Sonido {
  constructor(ctx) { this.ctx = ctx; this.vol = ctx.createGain(); this.vol.gain.value = .9; const l = ctx.createDynamicsCompressor(); l.threshold.value = -1.5; l.knee.value = 0; l.ratio.value = 20; l.attack.value = .002; l.release.value = .12;
    this.vol.connect(l).connect(ctx.destination); this.buf = []; this.hechas = new Set(); }
  async carga() { await Promise.all([...Array(N)].map(async (_, i) => { const r = await fetch('snd/c4nopy-' + (i + 1) + '.mp3'); if (!r.ok) throw new Error('sonido ' + r.status); this.buf[i] = await this.ctx.decodeAudioData(await r.arrayBuffer()); })); }
  volumen(v) { this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // se llama cada segundo: deja puesta la vuelta actual y la siguiente
  paso(ahora = Date.now()) {
    const c = this.ctx, lat = Math.min(.25, c.outputLatency || c.baseLatency || 0), aCtx = (ms) => c.currentTime + (ms - ahora) / 1000 - lat, k0 = Math.floor(ahora / 1000 / CICLO);
    for (const k of [k0, k0 + 1]) { if (this.hechas.has(k)) continue; const ini = aCtx(k * CICLO * 1000); if (ini - XF > c.currentTime + 30) continue;
      this.hechas.add(k); if (this.hechas.size > 8) this.hechas.delete(this.hechas.values().next().value);
      const b = this.buf[k % N], s = c.createBufferSource(), g = c.createGain(), dur = Math.min(CICLO, b.duration), t0 = Math.max(c.currentTime + .05, ini - XF), fin = ini + CICLO;
      s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = dur; s.connect(g).connect(this.vol);
      const sube = t0 > ini - XF + .1 ? .4 : 2 * XF, cv = (f) => Float32Array.from({ length: 33 }, (_, i) => f(i / 32 * Math.PI / 2));
      g.gain.setValueAtTime(0, t0); g.gain.setValueCurveAtTime(cv(Math.sin), t0, sube); if (fin - XF > t0 + sube + .01) g.gain.setValueCurveAtTime(cv(Math.cos), fin - XF, 2 * XF);
      s.start(t0, (((t0 - ini) % dur) + dur) % dur); s.stop(fin + XF + .05); }
  }
}
