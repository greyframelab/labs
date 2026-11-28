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

// ---------------- EL FONDO de una vuelta (94 s), compuesto sin tiempo real
export async function componerFondo(semilla = 1) {
  let s = semilla >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ctx = new OfflineAudioContext(2, DUR * SR, SR);
  const master = ctx.createGain(), seco = ctx.createGain(), mojado = ctx.createGain(), rv = sala(ctx);
  const brillo = ctx.createBiquadFilter(); brillo.type = 'highshelf'; brillo.frequency.value = 2400; brillo.gain.value = -6;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .25;
  const bus = ctx.createGain(); bus.connect(seco).connect(brillo); bus.connect(rv).connect(mojado).connect(brillo); mojado.gain.value = .38;
  brillo.connect(lim).connect(master).connect(ctx.destination);
  // vida y silencio real (68–70)
  master.gain.setValueAtTime(0, 0); master.gain.linearRampToValueAtTime(.9, 6); master.gain.setValueAtTime(.9, 68); master.gain.setValueAtTime(0, 68.01);
  master.gain.setValueAtTime(0, 69.99); master.gain.setValueAtTime(.9, 70); master.gain.setValueAtTime(.9, 90); master.gain.linearRampToValueAtTime(0, 94);

  // 1 · dron: sub que respira + cuerpo desafinado + quinta
  const sub = osc(ctx, 'sine', RE, 0, DUR, bus, .5); const lfo = osc(ctx, 'sine', 1 / 11, 0, DUR, sub.g.gain, .2);
  for (const d of [-.0021, .0013, .0034]) osc(ctx, 'sine', RE * 2 * (1 + d), 0, DUR, bus, .11);
  const q = ctx.createGain(); q.gain.setValueCurveAtTime(curva(x => .07 * sm((x - 10) / 20), 0, DUR), 0, DUR); q.connect(bus);
  for (const d of [-.0017, .0026]) osc(ctx, 'sine', RE * 3 * (1 + d), 0, DUR, q, 1);
  // sierras filtradas cuyo filtro sigue la tensión
  const ten = (x) => Math.min(1, Math.max(0, .15 + .35 * sm((x - 16) / 16) + .2 * sm((x - 32) / 22) + .45 * sm((x - 56) / 12) - .5 * sm((x - 72) / 18)));
  for (const pan of [-.25, .25]) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .5;
    lp.frequency.setValueCurveAtTime(curva(x => 90 + 900 * Math.pow(ten(x), 1.6), 0, DUR), 0, DUR);
    const p = ctx.createStereoPanner(); p.pan.value = pan; const g = ctx.createGain(); g.gain.value = .07; lp.connect(g).connect(p).connect(bus);
    for (const [r, d] of [[1, -.004], [1, .005], [NOTAS[4], .002], [NOTAS[1] * 2, -.003]]) osc(ctx, 'sawtooth', RE * 2 * r * (1 + d), 0, DUR, lp, 1); }

  // 2 · nube de granos (la densidad es la partitura)
  const dens = (x) => Math.max(.3, 2 + 6 * sm((x - 2) / 12) + 10 * sm((x - 32) / 18) + 16 * sm((x - 58) / 8) - 30 * sm((x - 70) / 6));
  for (let tt = 1; tt < DUR - 1;) { tt += -Math.log(1 - rnd()) / dens(tt); if (tt >= DUR - 1 || (tt > 67.9 && tt < 70)) continue;
    const f = RE * 2 ** [2, 3, 4][Math.floor(rnd() * 3)] * NOTAS[Math.floor(rnd() * 7)];
    grano(ctx, f, tt, .15 + rnd() * .55, .03 * (.4 + .6 * rnd()), rnd() * 2 - 1, bus); }

  // 3 · el destello (≈8,2 s): crecida de vidrio FM que se abre y se suelta
  for (const [r, pan] of [[1, -.3], [NOTAS[4], .3], [2, 0]]) {
    const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner();
    c.frequency.value = RE * 8 * r; m.frequency.value = RE * 8 * r * 1.5; mg.gain.setValueAtTime(0, 4); mg.gain.linearRampToValueAtTime(RE * 8 * r * 1.2, 8.2); mg.gain.exponentialRampToValueAtTime(1, 13);
    m.connect(mg).connect(c.frequency); lp.type = 'lowpass'; lp.frequency.value = 1500; p.pan.value = pan;
    g.gain.setValueAtTime(0, 4); g.gain.setTargetAtTime(.055, 4, 1.4); g.gain.setTargetAtTime(0, 8.4, 1.6);
    c.connect(g).connect(lp).connect(p).connect(bus); c.start(4); m.start(4); c.stop(16); m.stop(16); }
  { const g = osc(ctx, 'sine', RE, 8.2, 16, bus, 0).g; g.gain.setValueAtTime(.4, 8.2); g.gain.setTargetAtTime(0, 8.3, 2); }

  // 4 · latido de sub (≈50 lpm) de la cuenta a la órbita
  for (let tk = 18; tk < 54; tk += 1.2) { const a = sm((tk - 18) / 10) * (1 - sm((tk - 46) / 8));
    for (const [dt, g0] of [[0, .5], [.384, .27]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(72, tk + dt); o.frequency.exponentialRampToValueAtTime(42, tk + dt + .15);
      g.gain.setValueAtTime(g0 * a, tk + dt); g.gain.setTargetAtTime(0, tk + dt, .22); o.connect(g).connect(bus); o.start(tk + dt); o.stop(tk + dt + 1.2); } }

  // 5 · coro sin voz (formantes que se mueven) y metal frotado
  const ac = (x) => sm((x - 30) / 10) * (1 - sm((x - 52) / 6)) + .6 * sm((x - 76) / 6) * (1 - sm((x - 88) / 5));
  for (const pan of [-.4, .4]) { const src = ctx.createGain(); src.gain.value = .2;
    for (const [r, d] of [[1, -.003], [1, .004], [NOTAS[2], .001], [NOTAS[4], -.002], [2, .003]]) osc(ctx, 'sawtooth', RE * 4 * r * (1 + d), 0, DUR, src, 1, pan * 4);
    const g = ctx.createGain(); g.gain.setValueCurveAtTime(curva(x => .55 * ac(x), 0, DUR), 0, DUR); const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus);
    for (const [fc, qq, gg] of [[450, 3, 1], [750, 3, .8], [2400, 6, .08]]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fc; b.Q.value = qq;
      if (fc === 450) b.frequency.setValueCurveAtTime(curva(x => 420 + 120 * Math.sin(2 * Math.PI * x / 13), 0, DUR), 0, DUR);
      const k = ctx.createGain(); k.gain.value = gg; src.connect(b).connect(k).connect(g); } }
  for (const [f0, a, b, g0, pan] of [[RE * 4 * NOTAS[1], 34, 50, .05, -.6], [RE * 3 * NOTAS[5], 40, 56, .04, .6]]) {
    const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = pan; g.gain.setValueCurveAtTime(curva(x => g0 * Math.sin(Math.PI * (x - a) / (b - a)) ** 2, a, b), a, b - a); g.connect(p).connect(bus);
    for (const [r, amp] of [[1, 1], [2.32, .5], [3.86, .3], [5.11, .16]]) osc(ctx, 'sine', f0 * r, a, b, g, amp); }

  // 6 · la tensión del dueño: segunda menor que tiembla más deprisa
  { const g = ctx.createGain(); g.gain.setValueCurveAtTime(curva(x => .3 * sm((x - 56) / 11.9) * (x < 68 ? 1 : 0), 0, DUR), 0, DUR); g.connect(bus);
    const tr = ctx.createGain(); tr.gain.value = 1; const tl = osc(ctx, 'sine', 2, 56, 68, tr.gain, .4); tl.o.frequency.setValueAtTime(2, 56); tl.o.frequency.linearRampToValueAtTime(6, 68); tr.connect(g);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(tr);
    for (const [f, a] of [[RE * 4, .38], [RE * 4 * 16 / 15, .38], [RE * 8 * 16 / 15 * 1.002, .23]]) osc(ctx, 'sine', f, 54, 68.1, lp, a); }

  // 7 · RUPTURA (70 s): BRAAM + sub que cae + placas
  { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .7; lp.frequency.setValueAtTime(1360, 70); lp.frequency.setTargetAtTime(60, 70, 1.1);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, 70); g.gain.linearRampToValueAtTime(.34, 70.02); g.gain.setTargetAtTime(0, 70.05, 4.5); lp.connect(g).connect(bus);
    for (const [f, a] of [[RE, 1], [RE * 1.004, 1], [RE * 2 * .997, .8], [RE * 3, .45]]) osc(ctx, 'sawtooth', f, 70, 86, lp, a / 3.2);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(82, 70); o.frequency.setTargetAtTime(27, 70, .9); og.gain.setValueAtTime(.9, 70); og.gain.setTargetAtTime(0, 70.05, 2.4);
    o.connect(og).connect(bus); o.start(70); o.stop(86);
    for (const [f0, pan] of [[RE * 2, -.5], [RE * 2 * NOTAS[1], .5]]) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(bus);
      for (const [r, a] of [[1, 1], [2.76, .5], [5.4, .25], [8.93, .1]]) { const gg = osc(ctx, 'sine', f0 * r, 70, 86, p, 0).g; gg.gain.setValueAtTime(.08 * a, 70); gg.gain.setTargetAtTime(0, 70.01, 3.5 / Math.pow(r, .6)); } } }

  // 8 · la máquina escribe (granos secos y graves)
  for (const [a, b] of [[3, 10], [72, 79]]) for (let k = 0; k < 70; k++) {
    const tk = a + (b - a) * Math.pow(k / 70, .85) + rnd() * .03, o = osc(ctx, 'sine', 300 + 60 * (k % 4), tk, tk + .05, bus, 0); o.g.gain.setValueAtTime(.07, tk); o.g.gain.setTargetAtTime(0, tk, .006); }
  return ctx.startRendering();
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
  cuenta(n, dn) { const t = this.ctx.currentTime + .02; for (let j = 0; j < Math.min(dn, 40); j++) {
    const f = RE * 2 ** (3 + (j % 2)) * NOTAS[(n + j) % 7]; grano(this.ctx, f, t + j * .025 + Math.random() * .02, .09 + .1 * Math.random(), .05 / (1 + j * .08), Math.random() * 1.8 - .9, this.granos); } }
}
export { DUR };
