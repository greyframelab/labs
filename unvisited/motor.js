// VØID_LOOM · UNVISITED — el MOTOR de sonido (Web Audio, síntesis limpia: senos, resonancias, granos; sin ruido como capa).
// Dark ambient en la línea Access to Arasaka (granos graves, trituración, golpes cinematográficos), Tineidae (drones, sala enorme) e Ikeda (senos exactos, rejilla).
// Rítmico pero lento: 72 bpm. Funciona igual en vivo (AudioContext) y en la película de validación (OfflineAudioContext).
//   PULSO      seno grave exacto con su sombra a la octava (plantilla euclídea que rota por compás)
//   DATOS      un tic senoidal en la rejilla de semicorcheas; la densidad sigue al flujo real de certificados
//   SALA       el escáner gira: un tono que da la vuelta en estéreo (altura según el tipo de certificado) y, al cerrar, un impacto grave
//   IMPOSTOR   dos senos que baten y no coinciden; todo lo demás se hunde
//   CORTE      micro-ráfaga descendente en cada cambio de plano
//   DRONE      Mi grave (41,2 Hz) con parciales que respiran; ESCALA lo abre
//   NUBE       granos de una chapa física, transpuestos una octava abajo
//   REGISTRO   cascada: cada carácter de la huella del certificado, una altura (rejilla de fusas)
//   TRÍPODE    el motor del escáner, grave, modulado a la velocidad de giro
//   CORO       un coro sintético oscuro (formantes), apenas presente; se abre en GLOSA y ESCALA (Tineidae)
//   METAL      golpe FM oscuro en el tercer tiempo, roto (Access to Arasaka)
//   GLITCH     al nacer algunas salas, el tono del escáner se tartamudea y se tritura en granos
//   GLOSA      cada letra escrita, un tic; cada renglón terminado, una nota grave
//   BAJO       un pedal grave sobre la raíz, con armónicos (se oye también en altavoces pequeños); se mueve medio tono y vuelve
//   PAD        acordes menores anchos y lentos (i–VI–iv–v sobre la raíz), sierras desafinadas muy filtradas: la melancolía
//   MOTIVO     una línea melódica escasa que sale de la huella del certificado: cada carácter hexadecimal, un grado de la escala
//   ROTO       percusión rota y detallada: golpe grave, cuerpo seco en el tres, fantasmas y redobles a 1/32–1/64 al final de frase
//   La raíz del drone se desplaza despacio (Mi, Fa, Re, Mi, Re#) cada dos minutos: la sala nunca suena igual.
export const BPM = 72, S16 = 60 / BPM / 4;
const SCAN = 2.2;
const euclid = (k, n, r = 0) => Array.from({ length: n }, (_, i) => ((i + r) * k) % n < k);
const F_TIPO = { normal: 98, comodin: 110, maquina: 87.3, impostor: 58.3 };
const HEXF = Array.from({ length: 16 }, (_, k) => 392 * 2 ** (k / 16));
const GAN = {          // por plano: pulso, datos, registro, motor, pasillo, apertura, resto (duck), coro
  SALA: [1, 0.8, 0, 0.25, 0, 0, 1, 0.5], TRIPODE: [1, 0.6, 0, 1, 0, 0, 1, 0.35], PASILLO: [1, 0.8, 0, 0, 1, 0, 1, 0.45], PLANTA: [0, 1.5, 0, 0, 0, 0, 1, 0.5],
  REGISTRO: [0.45, 0, 1, 0, 0, 0, 1, 0.4], ESCALA: [0.8, 1, 0, 0, 0, 1, 1, 0.8], IMPOSTOR: [0.35, 0.25, 0, 0, 0, 0, 0.35, 0], GLOSA: [0.35, 0.15, 0, 0, 0, 0.5, 0.8, 1],
  GENERAL: [1, 1, 0, 0, 0, 0, 1, 0.25],
};
const RAICES = [41.2, 43.65, 36.71, 41.2, 38.89];
const ACORDES = [[0, 3, 7, 10, 14], [-4, 0, 3, 7, 11], [5, 8, 12, 15, 19], [7, 10, 14, 17, 22]];   // i, VI, iv, v (semitonos sobre la raíz)
const ESCALA = [0, 3, 5, 7, 10, 12, 14, 15, 17, 19, 22, 24, 26, 27, 29, 31];                        // menor natural + pentatónica, 16 grados (uno por carácter hex)

export class Motor {
  constructor(ctx, seed = 1) {
    this.ctx = ctx; let s = seed >>> 0; this.R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const c = ctx, g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; };
    this.master = g(0.2);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 4; comp.ratio.value = 14; comp.attack.value = 0.003; comp.release.value = 0.25;
    const lim = c.createWaveShaper(); lim.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(1.15 * ((i / 1024) - 1)) / Math.tanh(1.15)); lim.oversample = '2x';
    this.master.connect(comp); comp.connect(lim); lim.connect(c.destination);
    // espacios: sala de hormigón grande y una pequeña (sin delays)
    this.big = c.createConvolver(); this.big.buffer = this.ir(6.5, 1700, 0.04, 5); this.big.connect(this.master);
    this.small = c.createConvolver(); this.small.buffer = this.ir(1.4, 3200, 0.012, 9); this.small.connect(this.master);
    const hp = (f) => { const b = c.createBiquadFilter(); b.type = 'highpass'; b.frequency.value = f; return b; };
    this.sendBig = hp(90); this.sendBig.connect(this.big); this.sendSmall = hp(300); this.sendSmall.connect(this.small);
    // buses
    this.duck = g(1); this.duck.connect(this.master);                          // todo lo que se hunde con el impostor
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 1200; this.lp.Q.value = 0.5; this.lpOut = g(1); this.lp.connect(this.lpOut); this.lpOut.connect(this.duck);
    this.lpSend = g(0.35); this.lpOut.connect(this.lpSend); this.lpSend.connect(this.sendSmall);
    this.pulsoBus = g(1); this.pulsoBus.connect(this.duck); const ps = g(0.3); this.pulsoBus.connect(ps); ps.connect(this.sendBig); const ps2 = g(0.1); this.pulsoBus.connect(ps2); ps2.connect(this.sendSmall);
    this.gan = { pulso: 1, datos: 1, reg: 0, motor: 0, pasillo: 0, abre: 0, duck: 1, coro: 0.25 }; this.plano = 'SALA';
    this.paso = 0; this.ritmo = 250; this.huella = 'a3f09c7e5b1d2846';
    const solo = globalThis.UNV_SOLO || '';      // depuración: escuchar una sola capa
    this.M = (n) => (!solo || solo === n ? 1 : 0);
    this.pulsoBus.gain.value = 0.63 * this.M('pulso'); this.lpOut.gain.value = 1.1 * this.M('datos');
  }
  ir(dur, damp, pre, seed) {      // respuesta de sala sintética (cola oscura); es el espacio, no una capa de ruido
    const c = this.ctx, n = Math.floor(dur * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1, a = Math.exp(-2 * Math.PI * damp / c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, e = 0;
      for (let i = 0; i < n; i++) { y = (1 - a) * r() + a * y; d[i] = i < pre * c.sampleRate ? 0 : y * Math.exp(-i / (c.sampleRate * dur / 6.5)); e += d[i] * d[i]; }
      const k = 1 / Math.sqrt(e + 1e-9) * 0.7; for (let i = 0; i < n; i++) d[i] *= k; }
    return b;
  }
  // tiempo de la pieza (s) → tiempo del contexto
  arranca(ctx0, pieza0) {
    this.c0 = ctx0; this.p0 = pieza0; this.paso = Math.ceil((pieza0) / S16);
    this.drones(); this.nube();
  }
  T(tp) { return this.c0 + (tp - this.p0); }
  volumen(v) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  setPlano(tipo, tp) {
    const a = GAN[tipo] || GAN.GENERAL; this.plano = tipo;
    [this.gan.pulso, this.gan.datos, this.gan.reg, this.gan.motor, this.gan.pasillo, this.gan.abre, this.gan.duck, this.gan.coro] = a;
    const t = Math.max(this.ctx.currentTime, this.T(tp));
    this.duck.gain.setTargetAtTime(this.gan.duck, t, 0.08);
    this.motorG && this.motorG.gain.setTargetAtTime(this.gan.motor * 0.12, t, 0.15);
    this.coroG && this.coroG.gain.setTargetAtTime(this.gan.coro * 0.075 * this.M('coro'), t, 1.2);
  }
  // ---------------------------------------------------------------- instrumentos
  env(node, t, a, peak, tau) { node.gain.setValueAtTime(0, t); node.gain.linearRampToValueAtTime(peak, t + a); node.gain.setTargetAtTime(0, t + a, tau); }
  seno(f, t, dur, peak, a, tau, dest, pan = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; this.env(g, t, a, peak, tau);
    if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(dest); } else { o.connect(g); g.connect(dest); }
    o.start(t); o.stop(t + dur);
  }
  thump(t, v) {
    const c = this.ctx, sh = c.createWaveShaper(); sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(1.4 * ((i / 512) - 1))); sh.connect(this.pulsoBus);
    [[1, 1, 0.34], [2, 0.5, 0.14], [3, 0.2, 0.07], [4, 0.08, 0.04]].forEach(([k, a, tau]) => {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(64 * k, t); o.frequency.exponentialRampToValueAtTime(37 * k, t + 0.09);
      this.env(g, t, 0.0015, a * v * 0.9, tau); o.connect(g); g.connect(sh); o.start(t); o.stop(t + 1.6);
    });
  }
  pad(t, acorde, dur) {
    const c = this.ctx, raiz = (this.raiz || 41.2) * 4, out = c.createGain(), lp = c.createBiquadFilter(), v = Math.max(0.25, this.gan.coro);
    lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(380, t); lp.frequency.linearRampToValueAtTime(820, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(420, t + dur);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.05 * v * this.M('pad'), t + 2.2); out.gain.setValueAtTime(0.05 * v * this.M('pad'), t + dur - 1.2); out.gain.linearRampToValueAtTime(0, t + dur + 0.6);
    lp.connect(out); out.connect(this.duck); const sb = c.createGain(); sb.gain.value = 1.1; out.connect(sb); sb.connect(this.sendBig);
    acorde.forEach((st, i) => [-7, 0, 7].forEach((cents) => { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = raiz * 2 ** (st / 12) * 2 ** (cents / 1200);
      p.pan.value = (i / (acorde.length - 1) - 0.5) * 1.2 + cents / 30; o.connect(p); p.connect(lp); o.start(t); o.stop(t + dur + 0.8); }));
  }
  motivo(t, grado, dur) {
    const c = this.ctx, f = (this.raiz || 41.2) * 8 * 2 ** (grado / 12), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); o2.frequency.value = f * 0.5;
    lp.type = 'lowpass'; lp.frequency.value = 1400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07 * this.M('motivo'), t + 0.03); g.gain.setTargetAtTime(0, t + 0.12, dur * 0.4);
    const g2 = c.createGain(); g2.gain.value = 0.5; o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.duck); const sb = c.createGain(); sb.gain.value = 1.3; g.connect(sb); sb.connect(this.sendBig);
    o.start(t); o2.start(t); o.stop(t + dur * 3); o2.stop(t + dur * 3);
  }
  // cuerpo seco (caja oscura sin ruido): seno que cae + FM corto, recortado por arriba
  cuerpo(t, v, fantasma = false, pitch = 1) {
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), lp = c.createBiquadFilter(), sh = c.createWaveShaper();
    sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(2.2 * ((i / 512) - 1)));
    o.frequency.setValueAtTime(210 * pitch, t); o.frequency.exponentialRampToValueAtTime(118 * pitch, t + 0.05); m.frequency.value = 333 * pitch; mg.gain.setValueAtTime(fantasma ? 120 : 380, t); mg.gain.exponentialRampToValueAtTime(5, t + 0.08);
    lp.type = 'lowpass'; lp.frequency.value = 1450; this.env(g, t, 0.0012, 0.34 * v * this.M('pulso'), fantasma ? 0.03 : 0.07);
    m.connect(mg); mg.connect(o.frequency); o.connect(sh); sh.connect(lp); lp.connect(g); g.connect(this.duck); const sb = c.createGain(); sb.gain.value = fantasma ? 0.15 : 0.45; g.connect(sb); sb.connect(this.sendSmall);
    o.start(t); m.start(t); o.stop(t + 0.5); m.stop(t + 0.5);
  }
  bajo(t, f, dur, v) {
    const c = this.ctx, o = c.createOscillator(), sub = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), sg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; sub.frequency.value = f / 2; lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(140, t); lp.frequency.linearRampToValueAtTime(230, t + dur * 0.45); lp.frequency.linearRampToValueAtTime(180, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * v * this.M('bajo'), t + 0.06); g.gain.setValueAtTime(0.16 * v * this.M('bajo'), t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur);
    sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(0.22 * v * this.M('bajo'), t + 0.08); sg.gain.setValueAtTime(0.22 * v * this.M('bajo'), t + dur * 0.8); sg.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(lp); lp.connect(g); g.connect(this.duck); sub.connect(sg); sg.connect(this.duck); o.start(t); sub.start(t); o.stop(t + dur + 0.05); sub.stop(t + dur + 0.05);
  }
  metal(t, v, ratio = 1.41) {
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain(), lp = c.createBiquadFilter();
    car.frequency.value = 164.8; mod.frequency.value = 164.8 * ratio; mg.gain.setValueAtTime(420, t); mg.gain.exponentialRampToValueAtTime(8, t + 0.35);
    lp.type = 'lowpass'; lp.frequency.value = 1300; this.env(g, t, 0.002, 0.36 * v * this.M('pulso'), 0.12);
    mod.connect(mg); mg.connect(car.frequency); car.connect(lp); lp.connect(g); g.connect(this.duck); const sb = c.createGain(); sb.gain.value = 0.5; g.connect(sb); sb.connect(this.sendSmall);
    car.start(t); mod.start(t); car.stop(t + 1); mod.stop(t + 1);
  }
  // Arasaka: el tono del escáner se tartamudea y se tritura
  glitch(t, f0) {
    const pasos = 6 + Math.floor(this.R() * 6);
    for (let j = 0; j < pasos; j++) this.seno(f0 * 2 * 2 ** (-j / 9), t + j * S16 / 4, 0.05, 0.16 * (1 - j / pasos) * this.M('sala'), 0.0006, 0.012, this.lp, (j % 2 ? 0.7 : -0.7));
    if (!this.fuente) return;
    const c = this.ctx;
    for (let j = 0; j < 14; j++) { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), tt = t + 0.12 + this.R() * 0.3, d = 0.01 + 0.02 * this.R();
      s.buffer = this.fuente; s.playbackRate.value = 0.7 + 0.8 * this.R(); p.pan.value = this.R() * 2 - 1; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.22 * this.M('sala'), tt + 0.002); g.gain.linearRampToValueAtTime(0, tt + d);
      s.connect(g); g.connect(p); p.connect(this.lp); s.start(tt, this.R() * 2.5, d * 3); s.stop(tt + d + 0.01); }
  }
  // GLOSA: el escáner escribe; cada letra un tic, cada renglón una nota grave
  glosa(lineas, tp) {
    lineas.forEach((txt, li) => {
      const lt0 = tp + 0.3 + li * 1.5, lt1 = lt0 + Math.min(2.6, 0.8 + txt.length * 0.243 * 0.2), n = Math.max(4, txt.replace(/ /g, '').length);
      for (let j = 0; j < n; j++) { const t = this.T(lt0 + (lt1 - lt0) * j / n); this.seno(HEXF[(j * 5 + li * 3) % 16] * 0.25, t, 0.08, 0.12 * this.M('glosa'), 0.0005, 0.008, this.lp, (j / n) * 1.4 - 0.7); }
      this.seno((this.raiz || 41.2) * [3, 4, 4.76][li % 3], this.T(lt1), 4, 0.16 * this.M('glosa'), 0.02, 1.4, this.duck);
    });
  }
  sala(r, tp) {      // r: { tb, kind, h, san, end }
    const c = this.ctx, t = this.T(r.tb); if (t < c.currentTime - 0.05) return;
    const f0 = F_TIPO[r.kind] || 196, g = c.createGain(), p = c.createStereoPanner(), am = c.createGain(), lfo = c.createOscillator(), lfoG = c.createGain();
    const N = 64, cv = new Float32Array(N), pv = new Float32Array(N);
    for (let i = 0; i < N; i++) { const u = i / (N - 1); cv[i] = Math.sin(Math.PI * u) ** 1.5 * 0.13 * (r.h === 2 ? 1.4 : 1); pv[i] = Math.cos(2 * Math.PI * u) * 0.9; }
    g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(cv.map((v) => v * this.M('sala')), t, SCAN); p.pan.setValueAtTime(0, t); p.pan.setValueCurveAtTime(pv, t, SCAN);
    am.gain.value = 0.8; lfo.frequency.value = 4 / SCAN; lfoG.gain.value = 0.2; lfo.connect(lfoG); lfoG.connect(am.gain);
    [[1, 1], [1.5, 0.25]].forEach(([k, a]) => { const o = c.createOscillator(), ga = c.createGain(); o.frequency.value = f0 * k; ga.gain.value = a; o.connect(ga); ga.connect(am); o.start(t); o.stop(t + SCAN + 0.05); });
    am.connect(g); g.connect(p); p.connect(this.duck); const sb = c.createGain(); sb.gain.value = 0.5; p.connect(sb); sb.connect(this.sendBig);
    lfo.start(t); lfo.stop(t + SCAN + 0.05);
    if (this.R() < 0.6 || r.kind === 'maquina') this.glitch(t + SCAN * (0.4 + 0.4 * this.R()), f0);
    this.impacto(r.tb + SCAN, r.san > 25 ? 1.3 : 1);
    if (r.san > 25 || r.h === 2) { const o = c.createOscillator(), g2 = c.createGain(), te = this.T(r.tb + SCAN); o.frequency.setValueAtTime(62, te); o.frequency.exponentialRampToValueAtTime(29, te + 0.9); this.env(g2, te, 0.004, 0.5 * this.M('sala'), 0.45); o.connect(g2); g2.connect(this.master); o.start(te); o.stop(te + 3); }
  }
  impacto(tp, k = 1) {
    const c = this.ctx, t = this.T(tp), sh = c.createWaveShaper(); sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(1.2 * ((i / 512) - 1)));
    const out = c.createGain(); out.gain.value = 0.2 * k * this.M('sala'); sh.connect(out); out.connect(this.master); const sb = c.createGain(); sb.gain.value = 0.7; out.connect(sb); sb.connect(this.sendBig);
    [[41.2, 0.48, 1.4], [82.4, 0.35, 2.0], [174.6, 0.22, 1.6], [233.1, 0.16, 1.2], [311.1, 0.11, 0.9], [466.2, 0.06, 0.6], [110, 0.22, 0.25], [220, 0.11, 0.12], [330, 0.07, 0.08]]
      .forEach(([f, a, d]) => this.seno(f, t, d * 5, a, 0.003, d, sh));
  }
  impostor(tp) {
    const c = this.ctx, t = this.T(tp), out = c.createGain(); out.gain.value = this.M('impostor'); out.connect(this.master); const sb = c.createGain(); sb.gain.value = 0.6; out.connect(sb); sb.connect(this.sendBig);
    [[116.5, 0.34], [118.9, 0.34], [58.3, 0.17]].forEach(([f, a]) => this.seno(f, t, 10, a, 0.02, 1.6, out, f === 118.9 ? 0.25 : 0));
    for (let j = 0; j < 6; j++) this.seno(233.1 * (1 + 0.012 * j), t + j * S16 / 2, 0.3, 0.25 * 0.8 ** j, 0.001, 0.04, out, (-1) ** j * 0.5);
  }
  corte(tp) {
    const t = this.T(tp) - 0.06; if (t < this.ctx.currentTime) return;
    for (let j = 0; j < 6; j++) this.seno(660 * 2 ** (-j / 7), t + j * S16 / 4, 0.05, 0.3 - 0.04 * j, 0.0003, 0.004, this.lp, 0.5 - j * 0.2);
  }
  // ---------------------------------------------------------------- capas continuas
  drones() {
    this.oscs = [];
    const c = this.ctx, mk = (ratios, det, pan) => ratios.map((r) => { const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.value = 41.2 * r * (1 + det); this.oscs.push([o, r * (1 + det)]); g.gain.value = 0; p.pan.value = pan; o.connect(g); g.connect(p); p.connect(this.dbus); o.start(this.c0); return g; });
    this.dbus = c.createGain(); this.dbus.gain.value = 0; this.dbus.gain.setTargetAtTime(0.15 * this.M('drone'), this.c0, 0.3);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 36; this.dbus.connect(hp); hp.connect(this.duck);
    const R6 = [1, 2, 3, 4.24, 6, 8.48];
    this.dL = mk(R6, 0, -0.6); this.dR = mk(R6, 0.0021, 0.6);
    this.mid = [1, 1.0595, 1.5, 2].map((r, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 138.6 * r; this.oscs.push([o, 138.6 / 41.2 * r]); g.gain.value = [.25, .18, .14, .08][i] / 0.55; o.connect(g); g.connect(this.dbus); o.start(this.c0); return g; });
    // sombra: clúster grave (raíz, segunda menor, tritono) que respira en periodos de 30–50 s (Tineidae)
    this.sombra = c.createGain(); this.sombra.gain.value = 0; this.sombra.gain.setTargetAtTime(0.17 * this.M('drone'), this.c0, 4);
    const slp = c.createBiquadFilter(); slp.type = 'lowpass'; slp.frequency.value = 320; slp.Q.value = 0.4; this.sombra.connect(slp); slp.connect(this.duck);
    const ss = c.createGain(); ss.gain.value = 0.6; slp.connect(ss); ss.connect(this.sendBig);
    [[2, 0, -0.7, 37], [2.003, 0, 0.7, 41], [2.119, 0, -0.3, 47], [2.828, 0, 0.3, 53], [3, 0, 0, 31], [4.238, 0, -0.5, 43], [5.657, 0, 0.5, 59]].forEach(([r, _, pan, per]) => {
      const o = c.createOscillator(), g2 = c.createGain(), p = c.createStereoPanner(), lfo = c.createOscillator(), lg = c.createGain();
      o.frequency.value = 41.2 * r; this.oscs.push([o, r]); g2.gain.value = 0.5; lfo.frequency.value = 1 / per; lg.gain.value = 0.5; lfo.connect(lg); lg.connect(g2.gain);
      p.pan.value = pan; o.connect(g2); g2.connect(p); p.connect(this.sombra); o.start(this.c0); lfo.start(this.c0);
    });
    // coro: sierras suaves por formantes (a/o), muy oscuro, muy lento
    this.coroG = c.createGain(); this.coroG.gain.value = 0; const clp = c.createBiquadFilter(); clp.type = 'lowpass'; clp.frequency.value = 700; clp.Q.value = 0.3;
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 430; f1.Q.value = 6; f2.frequency.value = 760; f2.Q.value = 8;
    const fg = c.createGain(); fg.gain.value = 2.2; this.coroG.connect(clp); clp.connect(f1); clp.connect(f2); f1.connect(fg); f2.connect(fg); fg.connect(this.duck); const cs = c.createGain(); cs.gain.value = 1.4; fg.connect(cs); cs.connect(this.sendBig);
    [[4, -0.012, -0.5], [4.76, 0.008, 0.4], [6, -0.006, -0.2], [7.13, 0.011, 0.6], [8, 0.004, 0]].forEach(([r, det, pan]) => {
      for (const d of [-1, 1]) { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = 41.2 * r * (1 + det * d); this.oscs.push([o, r * (1 + det * d)]); p.pan.value = pan * d; o.connect(p); p.connect(this.coroG); o.start(this.c0); }
    });
    this.coroG.gain.setTargetAtTime(this.gan.coro * 0.075 * this.M('coro'), this.c0, 2);
    // motor del escáner (TRÍPODE)
    const mo = c.createOscillator(), fm = c.createOscillator(), fmG = c.createGain(); mo.frequency.value = 98; fm.frequency.value = 1 / SCAN; fmG.gain.value = 6; fm.connect(fmG); fmG.connect(mo.frequency);
    this.motorG = c.createGain(); this.motorG.gain.value = 0; mo.connect(this.motorG); this.motorG.connect(this.duck); mo.start(this.c0); fm.start(this.c0);
  }
  respira(t) {
    const tp = this.p0 + (t - this.c0);
    const raiz = RAICES[Math.floor(Math.max(0, tp) / 120) % RAICES.length];
    if (raiz !== this.raiz) { this.raiz = raiz; for (const [o, r] of this.oscs) o.frequency.setTargetAtTime(raiz * r, t, 4); }
    const form = 0.5 + 0.5 * Math.sin(2 * Math.PI * tp / 19 - 1.2), op = this.gan.abre;
    const aL = [1, .5, .28 * form + .3 * op, .2 * (1 - form) + .2 * op, .12 * form + .15 * op, .06 + .1 * op];
    const aR = [1, .5, .28 * (1 - form) + .3 * op, .2 * form + .2 * op, .12 + .15 * op, .06 * form + .1 * op];
    this.dL.forEach((g, i) => g.gain.setTargetAtTime(aL[i], t, 0.4)); this.dR.forEach((g, i) => g.gain.setTargetAtTime(aR[i], t, 0.4));
    const m = 0.6 + 0.4 * Math.sin(2 * Math.PI * tp / 13); this.mid.forEach((g, i) => g.gain.setTargetAtTime([.25, .18, .14, .08][i] / 0.55 * m, t, 0.4));
  }
  nube() {   // la fuente de los granos: una chapa física (Karplus-Strong), tocada una vez y guardada
    const c = this.ctx, n = Math.floor(3 * c.sampleRate), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let s = 77;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
    [[65.4, 1], [98, 0.6]].forEach(([f, a]) => { const L = Math.round(c.sampleRate / f), buf = Float32Array.from({ length: L }, r); let lp = 0;
      for (let i = 0; i < n; i++) { const j = i % L, x = buf[j], y = 0.5 * (x + buf[(j + 1) % L]) * 0.9985; buf[j] = y; lp = lp + 0.12 * (x - lp); d[i] += lp * a; } });
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= m + 1e-9;
    this.fuente = b; this.hann = Float32Array.from({ length: 32 }, (_, i) => Math.sin(Math.PI * i / 31) ** 2);
    this.nubeBus = c.createGain(); this.nubeBus.gain.value = 0.85 * this.M('nube'); const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1100;
    this.nubeBus.connect(lp2); const dry = c.createGain(); dry.gain.value = 0.6; lp2.connect(dry); dry.connect(this.duck); lp2.connect(this.sendBig);
    this.tNube = this.c0;
  }
  granos(hasta) {
    const c = this.ctx, dens = 16 * (0.6 + 1.2 * this.gan.abre);
    while (this.tNube < hasta) {
      this.tNube += -Math.log(this.R() + 1e-9) / dens; const t = this.tNube; if (t < c.currentTime) continue;
      const lento = this.R() < 0.7, dur = lento ? 0.12 + 0.3 * this.R() : 0.15 + 0.35 * this.R();
      const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = this.fuente; src.playbackRate.value = lento ? (this.R() < 0.5 ? 0.25 : 0.5) + 0.01 * this.R() : 0.99 + 0.02 * this.R();
      p.pan.value = this.R() * 1.6 - 0.8; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(this.hann.map((v) => v * (lento ? 1 : 0.6) * 0.5), t, dur);
      src.connect(g); g.connect(p); p.connect(this.nubeBus);
      const off = Math.max(0, Math.min(2.4, (lento ? 0.35 : 0.6) * 3 + (this.R() - 0.5) * 1.5)); src.start(t, off, dur * src.playbackRate.value + 0.01); src.stop(t + dur + 0.02);
    }
  }
  // ---------------------------------------------------------------- la rejilla: se programa por delante (hasta = tiempo del contexto)
  programa(hasta, { ritmo = 250, huella } = {}) {
    this.ritmo = ritmo; if (huella) this.huella = huella.replace(/[^0-9a-f]/gi, '').toLowerCase() || this.huella;
    const c = this.ctx, dens = Math.min(1, ritmo / 320);
    this.respira(Math.max(c.currentTime, hasta - 0.6));
    this.granos(hasta);
    while (true) {
      const tp = this.paso * S16, t = this.T(tp); if (t >= hasta) break; const i = this.paso; this.paso++;
      if (t < c.currentTime) continue;
      const bar = Math.floor(i / 16), k = ((i % 16) + 16) % 16;
      // pulso
      const pat = euclid(3, 16, [0, 2, 0, 5][bar % 4]);
      if (pat[k] || (this.gan.pasillo > 0.5 && k % 4 === 2)) { const v = this.gan.pulso * (k === 0 ? 0.95 : 0.7); if (v > 0.02) this.thump(t, v); }
      // pad: un acorde cada dos compases
      if (k === 0 && bar % 2 === 0) this.pad(t, ACORDES[Math.floor(bar / 2) % 4], 60 / BPM * 8);
      // motivo: cada cuatro compases, 4–6 notas escasas leídas de la huella del último certificado
      if (bar % 4 === 1 && [0, 3, 6, 10, 14].includes(k) && this.gan.coro > 0.1) { const j = [0, 3, 6, 10, 14].indexOf(k), ch = this.huella[(bar * 5 + j) % this.huella.length];
        if (j < 4 || parseInt(ch, 16) > 7) this.motivo(t, ESCALA[parseInt(ch, 16) || 0], j === 4 ? 1.6 : 0.9); }
      // roto: cuerpo seco en el tres; fantasmas; redobles al final de cada cuatro compases
      if (k === 8 && this.gan.pulso > 0.3) this.cuerpo(t, 0.85 * this.gan.pulso);
      if ([3, 6, 11, 14].includes(k) && euclid(5, 16, bar % 7)[(k + bar) % 16] && this.gan.pulso > 0.3) this.cuerpo(t + 0.008, 0.22 * this.gan.pulso, true);
      if (bar % 4 === 3 && k >= 12 && this.gan.pulso > 0.3) for (let r2 = 0; r2 < (k >= 14 ? 4 : 2); r2++) this.cuerpo(t + r2 * S16 / (k >= 14 ? 4 : 2), (0.14 + 0.05 * (k - 12)) * this.gan.pulso, true, 1 + 0.06 * r2);
      // bajo: pedal sobre la raíz, medio tono arriba y vuelta (cada compás una nota larga)
      if (k === 0 && this.gan.pulso > 0.2) this.bajo(t, (this.raiz || 41.2) * 2 * [1, 1, 1.0595, 1, 0.8909, 1, 1.0595, 0.9439][bar % 8], 60 / BPM * 4, 0.9 * Math.min(1, this.gan.pulso + 0.2));
      // metal fantasma: casi no se oye, pero empuja
      if ((k === 10 || k === 13) && euclid(3, 8, 2)[bar % 8] && this.gan.pulso > 0.3) this.metal(t + 0.012, 0.18 * this.gan.pulso, 2.3);
      // metal (Arasaka): golpe FM oscuro en el tercer tiempo, no siempre
      if (k === 8 && euclid(5, 8, 1)[bar % 8] && this.gan.pulso > 0.3) this.metal(t, 0.8 * this.gan.pulso);
      if ((k === 14 || k === 15) && bar % 4 === 3 && this.gan.pulso > 0.3) this.metal(t, 0.35 * this.gan.pulso, 1.5);
      // datos
      if (this.gan.datos > 0.02) {
        const pl = this.gan.datos > 1.2, on = euclid(pl ? 11 : 7, 16, bar % 5)[k] || this.R() < 0.18 * dens * (pl ? 0 : 1);
        if (on) { const f = [440, 523.3, 392, 587.3, 493.9][(i * 3) % 5] * (pl && i % 2 ? 0.5 : 1);
          this.seno(f, t, 0.06, this.gan.datos * (k % 4 === 0 ? 0.4 : 0.22) * 2.0, 0.0004, pl ? 0.004 : 0.006, this.lp, ((i * 5) % 7) / 3.5 - 1); }
      }
      // registro: cascada de fusas con la huella del certificado
      if (this.gan.reg > 0.05) for (let h2 = 0; h2 < 2; h2++) {
        const j = i * 2 + h2, tj = t + h2 * S16 / 2;
        if (euclid(13, 16, Math.floor(j / 16) % 4)[j % 16]) { const ch = this.huella[j % this.huella.length], f = HEXF[parseInt(ch, 16) || 0];
          this.seno(f, tj, 0.05, this.gan.reg * (j % 8 === 0 ? 0.32 : 0.17) * 2.0, 0.0003, 0.0035, this.lp, ((j * 7) % 11) / 5.5 - 1); }
        if (j % 32 === 0) this.seno(55, tj, 1.2, 0.5 * this.gan.reg, 0.004, 0.25, this.pulsoBus);
      }
    }
  }
}
