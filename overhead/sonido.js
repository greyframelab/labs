// VØID_LOOM · OVERHEAD — el sonido en directo (Web Audio). Misma partitura que tools/audio_pelicula.py:
// el FONDO de cada vuelta (dron, destello, latido, coro, metal, tensión, ruptura, silencio) se compone una vez con un
// OfflineAudioContext; encima, en tiempo real, cada máquina que entra en la cuenta suena como un grano (el número es real).
// Dark ambient tipo Tineidae: senos, sierras filtradas, formantes y resonadores. Sin ruido ni agudos que chirríen.
const RE = 36.708, NOTAS = [1, 16 / 15, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5], DUR = 94, SR = 48000;
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const curva = (fn, a, b, n = 400) => { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(a + (b - a) * i / (n - 1)); return c; };

function sala(ctx, seg = 5.5, caida = 1.25) {       // reverberación de sala grande y oscura (convolución, sin delay)
  const N = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, N, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; const k = Math.exp(-2 * Math.PI * 2200 / ctx.sampleRate);
    for (let i = 0; i < N; i++) { y = y * k + (Math.random() * 2 - 1) * (1 - k); d[i] = y * Math.exp(-i / ctx.sampleRate * caida) * Math.min(1, i / (ctx.sampleRate * .03)); } }
  const cv = ctx.createConvolver(); cv.buffer = b; return cv;
}
function osc(ctx, tipo, f, t0, t1, dest, g = 1, det = 0) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det;
  const ga = ctx.createGain(); ga.gain.value = g; o.connect(ga).connect(dest); o.start(t0); o.stop(t1); return { o, g: ga }; }
function grano(ctx, f, t, dur, g, pan, dest) {
  const o = ctx.createOscillator(); o.frequency.value = f; const o2 = ctx.createOscillator(); o2.frequency.value = f * 2.003;
  const a = ctx.createGain(), a2 = ctx.createGain(); a2.gain.value = .18; const p = ctx.createStereoPanner(); p.pan.value = pan;
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + dur * .5); a.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(a); o2.connect(a2).connect(a); a.connect(p).connect(dest); o.start(t); o2.start(t); o.stop(t + dur + .02); o2.stop(t + dur + .02);
}

// ---------------- EL FONDO de una vuelta: la banda sonora compuesta en tools/audio_pelicula.py (sin los pasos de la cuenta,
// que son dato en directo y suenan aparte). Va en sonido/fondo.m4a.
export async function componerFondo() {
  const ctx = new OfflineAudioContext(2, 2, SR);
  const r = await fetch('sonido/fondo.m4a'); if (!r.ok) throw new Error('sin fondo');
  return ctx.decodeAudioData(await r.arrayBuffer());
}

// ---------------- en directo: el fondo en bucle con cada vuelta y los granos de la cuenta real
export class SonidoVivo {
  constructor(ctx) { this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.value = .9; this.out.connect(ctx.destination);
    this.granos = ctx.createGain(); this.granos.gain.value = 1; const rv = sala(ctx, 4, 1.4), mo = ctx.createGain(); mo.gain.value = .35;
    this.granos.connect(this.out); this.granos.connect(rv).connect(mo).connect(this.out); this.fondo = null; this.fuente = null; }
  volumen(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  vuelta(t0ctx, desde = 0) { if (!this.fondo) return; if (this.fuente) try { this.fuente.stop(t0ctx); } catch (e) {}
    if (desde >= DUR - .1) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.fondo; s.connect(this.out); s.start(Math.max(t0ctx, this.ctx.currentTime), Math.max(0, desde)); this.fuente = s; }
  // n: la cuenta real; dn: cuántas máquinas acaban de entrar
  cuenta(n, dn) { const c = this.ctx, t0 = c.currentTime + .02;
    for (let j = 0; j < Math.min(dn, 30); j++) {
      const t = t0 + j * .04 + Math.random() * .03, du = .35 + Math.random() * .45, f = RE * 2 ** (3 + (j % 2)) * NOTAS[(n + j) % 7];
      const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f * .94, t + du);
      const p0 = Math.random() * 2 - 1; p.pan.setValueAtTime(p0, t); p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, p0 - Math.sign(p0) * 1.4)), t + du);
      const a = .045 / (1 + j * .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + du / 2); g.gain.linearRampToValueAtTime(0, t + du);
      o.connect(lp).connect(g).connect(p).connect(this.granos); o.start(t); o.stop(t + du + .02); } }
}
export { DUR };
