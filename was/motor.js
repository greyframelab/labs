// VØID_LOOM · WAS — el MOTOR de sonido. W4-S 0X56 · T3NSE · dark glitch ambient. Las tomas (audio/) las compone tools/audio/stems.py.
//   LECHO   bucle sin costura: dron en pedal, pad troceado, cuarenta latidos lejanos, clics y errores
//   EDICIÓN alguien escribe sobre una persona viva → un latido suelto (como mucho uno por segundo) o un error breve
//   CAMBIA una persona deja paso a otra: el sonido se trocea lo que dura el relevo
//   FUE     el lecho se apaga antes; un latido solo; la palabra cambia; la nota baja un semitono y se estira con el cuerpo hasta apagarse; el lecho vuelve despacio
//   LLEGA   el lecho se aparta; granos que suben, un latido nuevo y un acorde que se abre
export const CAMBIO_AUDIO = 3.2;
export class Motor {
  constructor(ctx, dst) { this.c = ctx; this.b = {}; this.ult = -9; this.master = ctx.createGain(); this.comp = ctx.createDynamicsCompressor(); Object.assign(this.comp.threshold, { value: -8 }); this.comp.ratio.value = 6; this.comp.attack.value = 0.004; this.comp.release.value = 0.25; this.lecho = ctx.createGain(); this.lecho.gain.value = 0; this.lecho.connect(this.master); this.master.connect(this.comp); this.comp.connect(dst || ctx.destination); }
  async carga(base = './audio/', alPaso) { const N = ['bed', 'fue', 'llega', ...[0, 1, 2, 3].map((i) => 'cambia_' + i), ...[0, 1, 2, 3, 4, 5].flatMap((i) => ['latido_' + i, 'glitch_' + i])]; let k = 0; await Promise.all(N.map(async (n) => { this.b[n] = await this.c.decodeAudioData(await (await fetch(base + n + '.mp3')).arrayBuffer()); alPaso && alPaso(++k, N.length); })); this.dur = (await (await fetch(base + 'stems.json')).json()).bed; }
  volumen(v) { this.master.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  toca(n, t, g = 1, pan = 0, r = 1) { const s = this.c.createBufferSource(), a = this.c.createGain(), p = this.c.createStereoPanner(); s.buffer = this.b[n]; s.playbackRate.value = r; a.gain.value = g; p.pan.value = pan; s.connect(a); a.connect(p); p.connect(this.master); s.start(Math.max(t, this.c.currentTime)); s.onended = () => p.disconnect(); return s; }
  arranca(t) { const s = this.c.createBufferSource(); s.buffer = this.b.bed; s.loop = true; const pre = Math.max(0, (this.b.bed.duration - this.dur) / 2); s.loopStart = pre; s.loopEnd = pre + this.dur; s.connect(this.lecho); s.start(t, pre); this.lecho.gain.setTargetAtTime(1, t, 1.6); this.cama = s; }
  _aparta(t, hondo, baja, vuelve, tau) { const g = this.lecho.gain; g.cancelScheduledValues(t); g.setTargetAtTime(hondo, t, baja); g.setTargetAtTime(1, t + vuelve, tau); this.ocupado = t + vuelve; }
  edicion(pan = 0) { const t = this.c.currentTime; if (t - this.ult < 1.05 || t < (this.ocupado || 0)) return; this.ult = t; const i = (Math.random() * 6) | 0; if (Math.random() < 0.8) this.toca('latido_' + i, t + 0.02, 0.55 + 0.3 * Math.random(), pan); else this.toca('glitch_' + i, t + 0.02, 0.5, pan); }
  cambia(t) { this.k = ((this.k ?? -1) + 1) % 4; this.toca('cambia_' + this.k, t, 0.8); this.ult = t + 0.9; }
  fue(t, g = 1) { this._aparta(t - 0.4, 0, 0.35, 17, 4.5); this.toca('fue', t, g); }                 // t = inicio de la toma; el cambio cae en t + 3,2 s
  llega(t) { this._aparta(t - 0.2, 0.28, 0.6, 9, 3); this.toca('llega', t); }
}
