// VØID_LOOM · VEIL — el MOTOR de sonido (Web Audio). Receta V3IL v4 · ficha "ref - Access to Arasaka" (solo audio).
// Dark ambient de drones: los drones mandan, percusión mínima y grave, sin melodía, todo por debajo de ~2 kHz, sin ruido.
// Pedal en Sol (desvíos de semitono a La♭ y Fa#). El DATO manda:
//   TEMPO     velocidad del viento / 4,07 (hoy ~374 km/s → 92 BPM). Se ajusta compás a compás, nunca a saltos.
//   ALIENTO   sierras muy filtradas que se abren con la velocidad del viento
//   GRANOS    granos de una chapa física a 1/4 de velocidad: tantos como protones (densidad real; hoy casi ninguno)
//   MEMBRANA  la masa del velo, que respira con las ondas Kelvin-Helmholtz (periodo desde la velocidad)
//   MÁQUINA   un zumbido troceado a 1/16 (plantillas fijas); cuando el velo deja fuera el anillo, tartamudea y se desafina
//   LATIDO    golpe grave largo cada dos compases; golpe seco cada cuatro; ecos graves cuando el campo gira al sur
//   ARCO      cuerda grave frotada (sierras con resonancias de caja): entra y sale en frases de cuatro compases
//   CANTO     sub largo que cae, muy de vez en cuando: la tela cediendo
//   EL VIAJE  la mezcla sigue a la cámara (setPlano): cerca de casa manda la máquina; en la bóveda, el coro y el arco;
//             al cruzar la tela, todo pasa un instante por debajo del agua; fuera manda el viento
//   TORMENTA  con Bz al sur: Reese grave, coro de formantes, bombos rotos dispersos y desgarros (impacto + 808 con glissando)
// Funciona igual en vivo (AudioContext) y en la película (OfflineAudioContext).
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const G1 = hz(31);                                                 // Sol1 = 49 Hz
const MASA = [[43, 46, 50], [39, 43, 46], [43, 46, 50], [44, 47, 51]];   // Sol m · Mi♭ · Sol m · La♭ (desvío de semitono)
const PUERTA = [[1,0,1,1,0,1,0,1,1,0,1,0,1,1,0,1], [1,1,0,1,0,1,1,0,1,0,1,1,0,1,0,0], [1,0,0,1,1,0,1,0,1,1,0,0,1,0,1,1]];
export const tempo = (v) => Math.max(84, Math.min(120, Math.round(v / 4.07)));

function karplus(ctx, f, dur, bright, decay, R) {
  const SR = ctx.sampleRate, n = Math.floor(dur * SR), L = Math.max(4, Math.round(SR / f)), buf = new Float32Array(L), out = ctx.createBuffer(1, n, SR), o = out.getChannelData(0);
  for (let i = 0; i < L; i++) buf[i] = R() * 2 - 1;
  let lp = 0; const a = Math.min(0.95, (700 + 9000 * bright) / SR * 6.28);
  for (let i = 0; i < L; i++) { lp += a * (buf[i] - lp); buf[i] = lp; }
  for (let i = 0; i < n; i++) { const j = i % L, nx = (j + 1) % L; const v = buf[j]; o[i] = v; buf[j] = decay * 0.5 * (v + buf[nx]); }
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); for (let i = 0; i < n; i++) o[i] /= m || 1;
  return out;
}
function respuesta(ctx, dur, damp, pre, R) {
  const SR = ctx.sampleRate, n = Math.floor(dur * SR), b = ctx.createBuffer(2, n, SR), a = Math.min(0.99, damp / SR * 6.28);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const x = (R() * 2 - 1) * Math.exp(-i / SR / (dur / 6.5)); lp += a * (x - lp); lp += a * (x - lp); d[i] = i < pre * SR ? 0 : lp; } }
  return b;
}
const curva = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };

export class Motor {
  constructor(ctx, seed = 1) {
    this.ctx = ctx; let s = seed >>> 0; this.R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const c = ctx, g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; }; this.g = g;
    const bq = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }; this.bq = bq;
    this.master = g(0.25);
    this.agua = bq('lowpass', 9000, 0.9);
    const lp = bq('lowpass', 2200, 0.6), lp2 = bq('lowpass', 2400, 0.6);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001; lim.release.value = 0.15;
    this.salida = g(1);
    this.agua.connect(lp); lp.connect(lp2); lp2.connect(comp); comp.connect(lim); lim.connect(this.salida); this.salida.connect(c.destination);
    this.master.connect(this.agua);
    this.rev = c.createConvolver(); this.rev.buffer = respuesta(c, 9, 900, 0.05, this.R);
    this.revS = c.createConvolver(); this.revS.buffer = respuesta(c, 1.2, 1300, 0.008, this.R);
    this.sendL = g(1); this.sendS = g(1); this.sendL.connect(this.rev); this.sendS.connect(this.revS);
    const wl = g(0.8), ws = g(0.45); this.rev.connect(wl); this.revS.connect(ws); wl.connect(this.master); ws.connect(this.master);
    this.shaperG = curva(3.2);
    this.chapa = karplus(c, hz(33), 1.8, 0.2, 0.998, this.R);
    this.chapa2 = karplus(c, hz(34), 1.8, 0.2, 0.998, this.R);
    this.metalB = karplus(c, hz(19), 5, 0.16, 0.9989, this.R);
    this.d = { v: 374, n: 0.33, bz: 0, tear: 0, fuera: false };
    this.next = 0; this.bar = 0;
  }
  volumen(v) { this.salida.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  lfo(dest, per, depth, base, t0) { const o = this.ctx.createOscillator(), k = this.g(depth); o.frequency.value = 1 / per; o.connect(k); k.connect(dest); dest.value = base; o.start(t0); return o; }
  osc(type, f, t0, dest, v = 1) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; const k = this.g(v); o.connect(k); k.connect(dest); o.start(t0); return o; }

  // ---------------------------------------------------------------- capas sostenidas
  arranca(t0) {
    const c = this.ctx, g = this.g, bq = this.bq;
    this.t0 = t0; this.next = t0 + 0.05;
    // ancho estéreo: la masa sostenida entra por la izquierda tal cual y por la derecha 13 ms más tarde (sin efecto de eco)
    const mg = c.createChannelMerger(2), dly = c.createDelay(0.05); dly.delayTime.value = 0.013; mg.connect(this.master); this.ancho = g(1);
    // el grave (<150 Hz) va en mono; solo se abre lo de arriba
    const gl = bq('lowpass', 150, 0.5), gh = bq('highpass', 150, 0.5); this.ancho.connect(gl); gl.connect(this.master); this.ancho.connect(gh); gh.connect(mg, 0, 0); gh.connect(dly); dly.connect(mg, 0, 1);
    const ent = g(0); ent.gain.setValueAtTime(0, t0); ent.gain.linearRampToValueAtTime(1, t0 + 5); ent.connect(this.ancho);
    const lv = g(0.4); ent.connect(lv); lv.connect(this.sendL); this.ent = ent;
    // DRONE en Sol: sierras por un formante que barre (periodo 51 s) + parciales
    const d = g(0.09), dl = bq('lowpass', 600), form = bq('bandpass', 300, 1.5), dsum = g(1);
    for (const [f, v] of [[G1 * 2, 1], [G1 * 2 * 1.004, 0.8], [G1 * 3, 0.5], [G1, 0.5]]) this.osc('sawtooth', f, t0, dl, v * 0.35);
    dl.connect(form); dl.connect(dsum); form.connect(dsum); dsum.connect(d); d.connect(ent);
    this.lfo(form.frequency, 51, 150, 330, t0);
    for (let k = 1; k < 8; k++) this.osc('sine', G1 * k, t0, d, 0.55 / k ** 0.7);
    // SUB sostenido
    this.sub = g(0.11); this.osc('sine', G1, t0, this.sub, 1); this.sub.connect(ent);
    // SOMBRA: segunda menor y tritono, respiran despacio
    const so = g(0.09); this.lfo(so.gain, 37, 0.06, 0.09, t0); so.connect(ent);
    this.osc('sine', hz(44), t0, so, 1); this.osc('sine', hz(49) * 1.0007, t0, so, 0.7); this.osc('sine', hz(32), t0, so, 0.35); this.osc('triangle', hz(56), t0, so, 0.18);
    // ALIENTO: el viento (se abre con la velocidad)
    this.aliento = g(0.1); this.alF = bq('lowpass', 300); const a2 = bq('lowpass', 420); this.alF.connect(a2); a2.connect(this.aliento); this.aliento.connect(ent);
    for (const r of [1, 1.0035, 0.9968, 1.4983, 2.0021, 2.996]) this.osc('sawtooth', G1 * 2 * r, t0, this.alF, 0.22);
    // CORO de formantes (crece con la tormenta)
    this.coro = g(0.036); const cl = bq('lowpass', 650), csum = g(1), cl2 = bq('lowpass', 700); this.coro.connect(ent);
    for (const [m, dt] of [[43, 0], [50, 0.003], [46, -0.002], [55, 0.001]]) this.osc('sawtooth', hz(m) * (1 + dt), t0, cl, 0.25);
    cl.connect(csum); for (const [f, v] of [[430, 1], [760, 0.7], [280, 0.5]]) { const p = bq('bandpass', f, 7); const pv = g(v * 3); cl.connect(p); p.connect(pv); pv.connect(csum); }
    csum.connect(cl2); cl2.connect(this.coro); const cS = g(0.7); this.coro.connect(cS); cS.connect(this.sendL);
    // REESE grave (solo con tormenta)
    this.reese = g(0); const rl = bq('lowpass', 380, 0.8), ws = c.createWaveShaper(); ws.curve = curva(1.8);
    for (const ct of [-16, -6, 7, 17]) this.osc('sawtooth', G1 * 2 ** (ct / 1200), t0, rl, 0.25);
    rl.connect(ws); ws.connect(this.reese); this.reese.connect(ent);
    // REESE ALTO troceado a 1/16 (solo con tormenta): cuerpo en medios, el velo rasgándose
    this.rAlto = g(0); this.rAltoG = g(0); const ra = bq('bandpass', 720, 0.9), ra2 = bq('lowpass', 1500, 0.7), ws2 = c.createWaveShaper(); ws2.curve = curva(2.4);
    for (const ct of [-18, -7, 6, 19]) this.osc('sawtooth', G1 * 4 * 2 ** (ct / 1200), t0, ra, 0.3);
    ra.connect(ws2); ws2.connect(ra2); ra2.connect(this.rAltoG); this.rAltoG.connect(this.rAlto); this.rAlto.connect(ent);
    const rS = g(0.4); this.rAlto.connect(rS); rS.connect(this.sendL);
    // MÁQUINA: zumbido de acorde, troceado a 1/16
    this.maq = g(0); this.maqF = bq('lowpass', 1500, 0.7); this.maqF.connect(this.maq);
    const mq = this.mqV = g(0.08); this.maq.connect(mq); mq.connect(ent); const mS = g(0.5); mq.connect(mS); mS.connect(this.sendS);
    this.maqO = [hz(55), hz(62), hz(67)].map((f) => this.osc('sine', f, t0, this.maqF, 0.5));
    this.maqO.push(...[hz(55), hz(62)].map((f) => this.osc('triangle', f * 1.003, t0, this.maqF, 0.2)));
    // buses del viaje: multiplican a cada familia sin tocar lo que decide el dato
    // ARCO: cuerda grave frotada, dos voces (Sol y Re), con el batido lento del arco
    this.arco = g(0); const ab = bq('lowpass', 900, 0.5), ac = g(1), ah = bq('highpass', 70, 0.6);
    for (const [f, v, ct] of [[G1, 0.5, 0], [G1 * 2, 0.55, -4], [G1 * 2, 0.45, 5], [G1 * 3, 0.32, 2], [G1 * 4, 0.12, -3]]) this.arcoO = [...(this.arcoO || []), Object.assign(this.osc('sawtooth', f * 2 ** (ct / 1200), t0, ab, v * 0.4), { base: f })];
    for (const [f, q, v] of [[118, 3, 1.2], [245, 4, 1.1], [410, 5, 0.9], [690, 5, 0.5]]) { const b = bq('bandpass', f, q), k = g(v); ab.connect(b); b.connect(k); k.connect(ac); }
    const at = g(0.8); this.lfo(at.gain, 0.21, 0.10, 0.8, t0); this.lfo(at.gain, 7.3, 0.12, 0.8, t0); ac.connect(ah); ah.connect(at); at.connect(this.arco); this.arco.connect(ent);
    const aS = g(0.9); this.arco.connect(aS); aS.connect(this.sendL);
    this.dato(this.d, t0);
  }
  // el dato cambia: lo aplica despacio
  dato({ v, n, bz, fuera }, t) {
    const V = this.viaje || [1, 1, 1, 1, 1];
    const tear = Math.max(0, Math.min(1, -bz / 12));
    this.d = { v, n, bz, tear, fuera: !!fuera };
    if (!this.aliento) return;
    const k = Math.max(0, Math.min(1, (v - 280) / 520));
    this.alF.frequency.setTargetAtTime(220 + 520 * k, t, 4);
    this.reese.gain.setTargetAtTime(0.26 * tear, t, 3); this.coro.gain.setTargetAtTime((0.045 + 0.15 * tear) * V[1], t, 5); this.rAlto.gain.setTargetAtTime(0.42 * tear, t, 3);
    this.aliento.gain.setTargetAtTime((0.05 + 0.1 * k) * (1 + tear) * V[2], t, 4);
    this.sub.gain.setTargetAtTime(0.11 + 0.06 * tear, t, 4);
    this.maqO.forEach((o, i) => o.detune.setTargetAtTime(fuera ? (i % 2 ? -38 : 27) : 0, t, 1.5));
  }

  // ---------------------------------------------------------------- golpes
  golpe(t, vel = 1, f0 = 60, tail = 1.4) {      // golpe grave largo, afinado al pedal
    const c = this.ctx, o = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0);
    ws.curve = this.shaperG; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(G1 * 0.7, t + 0.35);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.42 * vel, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0008, t + tail);
    o.connect(ws); ws.connect(e); e.connect(this.master); const s = this.g(0.12); e.connect(s); s.connect(this.sendS); o.start(t); o.stop(t + tail + 0.05);
  }
  seco(t, vel = 1) {                             // golpe seco y oscuro (FM grave, sin ruido)
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = this.g(0), e = this.g(0), f = this.bq('lowpass', 900, 0.7), ws = c.createWaveShaper();
    ws.curve = curva(2.6); o.frequency.setValueAtTime(250, t); o.frequency.exponentialRampToValueAtTime(122, t + 0.06);
    m.frequency.value = 211; mg.gain.setValueAtTime(560, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.08); m.connect(mg); mg.connect(o.frequency);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.36 * vel, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
    o.connect(ws); ws.connect(f); f.connect(e); e.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL);
    o.start(t); m.start(t); o.stop(t + 0.5); m.stop(t + 0.5);
  }
  glis(t, semis = 5, dur = 2.4, vel = 1) {      // 808 largo con glissando (desvío en semitonos)
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0), m2 = this.g(0.3);
    ws.curve = curva(1.9); o.frequency.setValueAtTime(G1 * 3.2, t); o.frequency.exponentialRampToValueAtTime(G1, t + 0.03); o.frequency.exponentialRampToValueAtTime(G1 * 2 ** (-semis / 12), t + dur * 0.8);
    o2.frequency.setValueAtTime(G1 * 2, t + 0.03); o2.frequency.exponentialRampToValueAtTime(G1 * 2 * 2 ** (-semis / 12), t + dur * 0.8);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.4 * vel, t + 0.005); e.gain.setTargetAtTime(0.0001, t + dur * 0.5, dur * 0.25);
    o.connect(ws); o2.connect(m2); m2.connect(ws); ws.connect(e); e.connect(this.master); o.start(t); o2.start(t); o.stop(t + dur + 0.5); o2.stop(t + dur + 0.5);
  }
  grano(buf, t, rate, dur, pos, v, pan, dest) {
    const c = this.ctx, b = c.createBufferSource(), e = this.g(0), p = c.createStereoPanner ? c.createStereoPanner() : null, f = this.bq('lowpass', 650, 0.7);
    b.buffer = buf; b.playbackRate.value = rate; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + dur * 0.4); e.gain.linearRampToValueAtTime(0, t + dur);
    b.connect(f); f.connect(e); if (p) { p.pan.value = pan; e.connect(p); p.connect(dest); } else e.connect(dest);
    b.start(t, pos, dur * rate + 0.01); b.stop(t + dur + 0.02);
  }
  membrana(t, ch, dur, kh) {                     // la masa del velo: sierras muy filtradas, respira con las ondas KH
    const e = this.g(0), f = this.bq('lowpass', 700, 0.6), f2 = this.bq('lowpass', 1000, 0.6);
    for (const m of MASA[ch]) for (const det of [-7, 6]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m) * 2 ** (det / 1200); o.connect(f); o.start(t); o.stop(t + dur + 0.1); }
    f.connect(f2); f2.connect(e);
    const br = 1 + this.d.tear; f.frequency.setValueAtTime(560 * br, t); f.frequency.linearRampToValueAtTime((560 + 520 * kh) * br, t + dur * 0.5); f.frequency.linearRampToValueAtTime(560 * br, t + dur);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.055, t + 1.6); e.gain.setValueAtTime(0.055, t + dur - 1.8); e.gain.linearRampToValueAtTime(0, t + dur);
    e.connect(this.ancho || this.master); const s = this.g(0.85); e.connect(s); s.connect(this.sendL);
  }
  // un golpe del viento (racha, giro al sur o tormenta que llega): impacto, metal que resuena, 808 que cae y un compás bajo el agua
  desgarro(t) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), e = this.g(0);
    ws.curve = curva(2.2); o.frequency.setValueAtTime(88, t); o.frequency.exponentialRampToValueAtTime(21, t + 0.7);
    o2.frequency.setValueAtTime(176, t); o2.frequency.exponentialRampToValueAtTime(42, t + 0.7);
    const m2 = this.g(0.45); o2.connect(m2); m2.connect(ws); o.connect(ws); ws.connect(e);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.75, t + 0.003); e.gain.exponentialRampToValueAtTime(0.001, t + 5);
    e.connect(this.master); const s = this.g(0.5); e.connect(s); s.connect(this.sendL); o.start(t); o2.start(t); o.stop(t + 5.1); o2.stop(t + 5.1);
    for (const r of [1, 0.75, 0.5]) this.grano(this.metalB, t + 0.01, r, 4.5, 0.0, 0.2, (this.R() - 0.5) * 0.6, this.master);
    this.glis(t + this.BAR * 0.5, 5, 3.2, 0.8);
    const a = this.agua.frequency, B = this.BAR; a.cancelScheduledValues(t); a.setValueAtTime(9000, t + 0.3); a.exponentialRampToValueAtTime(380, t + 0.6); a.setValueAtTime(420, t + B - 0.6); a.exponentialRampToValueAtTime(9000, t + B);
    this.coro.gain.cancelScheduledValues(t); this.coro.gain.setValueAtTime(this.coro.gain.value, t); this.coro.gain.linearRampToValueAtTime(0.07, t + 3); this.coro.gain.linearRampToValueAtTime(0.045 + 0.1 * this.d.tear, t + 30);
    this.sinPulso = t + B;
  }
  // el viaje: mezcla de cada estación [máquina, coro, aliento, arco, sala]
  setPlano(tipo, t) {
    if (!this.sendL || tipo === this.plano) return; const dentro = (x) => x === 'HOGAR' || x === 'ANILLO' || x === 'BOVEDA', antes = this.plano; this.plano = tipo;
    this.viaje = { HOGAR: [1.5, 0.7, 0.5, 0.5, 0.9], ANILLO: [2.0, 0.8, 0.6, 0.7, 1.0], BOVEDA: [0.8, 1.7, 0.8, 1.5, 1.35], PIEL: [0.4, 1.2, 1.4, 1.2, 1.2], FLANCO: [0.5, 1.0, 1.6, 1.0, 1.1], NARIZ: [0.4, 0.8, 2.1, 0.8, 1.0], COLA: [0.6, 1.6, 0.9, 1.7, 1.45] }[tipo] || [1, 1, 1, 1, 1];
    this.sendL.gain.setTargetAtTime(this.viaje[4], t, 4); this.mqV.gain.setTargetAtTime(0.08 * this.viaje[0], t, 5); this.dato({ ...this.d }, t);
    if (antes && dentro(antes) !== dentro(tipo)) this.cruce(t);
  }
  // cruzar la tela: la mezcla se hunde y vuelve; un canto grave la acompaña
  cruce(t) { const a = this.agua.frequency; a.cancelScheduledValues(t); a.setValueAtTime(9000, t); a.exponentialRampToValueAtTime(260, t + 3.2); a.exponentialRampToValueAtTime(9000, t + 9); this.canto(t + 1.6, 7, 9, 0.9); }
  canto(t, semis, dur, vel) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(), e = this.g(0), f = this.bq('lowpass', 520, 0.8), m2 = this.g(0.5), m3 = this.g(0.25), ws = c.createWaveShaper(); ws.curve = curva(1.6);
    for (const [x, k] of [[o, 2], [o2, 3], [o3, 4.02]]) { x.frequency.setValueAtTime(G1 * k * 2 ** (semis / 12), t); x.frequency.setTargetAtTime(G1 * k, t + dur * 0.18, dur * 0.2); x.start(t); x.stop(t + dur + 0.1); }
    o.connect(ws); o2.connect(m2); m2.connect(ws); o3.connect(m3); m3.connect(ws); ws.connect(f); f.connect(e);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.075 * vel, t + dur * 0.35); e.gain.linearRampToValueAtTime(0, t + dur); e.connect(this.master); const s = this.g(1.6); e.connect(s); s.connect(this.sendL);
  }

  // ---------------------------------------------------------------- programación por compases (con antelación)
  programa(hasta) {
    while (this.next < hasta) {
      const bpm = tempo(this.d.v), BEAT = 60 / bpm, BAR = 4 * BEAT, S16 = BEAT / 4; this.BAR = BAR;
      const t = this.next, b = this.bar, D = this.d, tor = D.tear;
      const khPer = 4 * BAR * (400 / Math.max(250, D.v)), kh = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t - this.t0) / khPer);
      // ARCO: frases de cuatro compases; la nota sigue el desvío de la masa
      if (b >= 2 && b % 4 === 2) { const A = this.arco.gain, V = this.viaje || [1, 1, 1, 1, 1], sem = [0, -4, 0, 1][((b >> 2) + 1) % 4], pk = (0.20 + 0.10 * tor) * V[3];
        A.setTargetAtTime(pk, t, BAR * 0.55); A.setTargetAtTime(pk * 0.12, t + 2.5 * BAR, BAR * 0.5);
        this.arcoO.forEach((o) => o.frequency.setTargetAtTime(o.base * 2 ** (sem / 12), t, 0.12)); }
      if (b > 0 && b % 11 === 7) this.canto(t + BEAT, 5, 7, 0.6 + 0.4 * tor);
      if (b % 2 === 0) this.membrana(t, (b / 2) % 4, 2 * BAR + 2, kh);
      // LATIDO: mínimo. Un golpe grave largo por compás; golpe seco cada dos; con tormenta, bombos rotos dispersos
      if (b >= 4 && !(this.sinPulso && t < this.sinPulso)) {
        if (b % 2 === 0 || tor > 0.2) this.golpe(t, 1, 60, 2.2);
        if (b % 4 === 3 || (tor > 0.2 && b % 2 === 1)) this.seco(t + 8 * S16 + (this.R() - 0.5) * 0.006, 0.6);
        if (D.bz < -2 && this.R() < 0.6) this.golpe(t + 11 * S16, 0.45, 52, 0.9);         // eco grave: el campo mira al sur
        if (tor > 0.2) for (const st of [3, 7, 13]) if (this.R() < 0.35 + 0.4 * tor) this.golpe(t + st * S16, 0.8, 70, 0.35);
        if (tor > 0.2 && b % 4 === 3) for (let j = 0; j < 3; j++) this.golpe(t + 12 * S16 + j * BEAT / 3, 0.45 + 0.1 * j, 64, 0.25);   // ráfaga en tresillo
      }
      // MÁQUINA: puerta a 1/16 (si queda fuera del velo, tartamudea)
      if (b >= 2) { const P = PUERTA[b % 3], gg = this.maq.gain;
        for (let st = 0; st < 16; st++) { let on = P[st]; if (D.fuera && this.R() < 0.35) on = 1 - on; const tt = t + st * S16;
          gg.setTargetAtTime(on ? 1 : 0, tt, 0.003); } }
      if (tor > 0.2) { const P2 = PUERTA[(b + 1) % 3], g2 = this.rAltoG.gain;
        for (let st = 0; st < 16; st++) g2.setTargetAtTime(P2[(st * 3) % 16] ? 1 : 0, t + st * S16, 0.003); }
      // GRANOS de la chapa: tantos como protones (densidad real)
      const ng = Math.round(4 + 26 * Math.log1p(D.n) + 30 * tor);
      for (let k = 0; k < ng; k++) { const tk = t + this.R() * BAR; this.grano(this.R() < 0.6 ? this.chapa : this.chapa2, tk, 0.25, 0.07 + this.R() * 0.18, this.R() * 1.3, 0.15, this.R() * 1.6 - 0.8, this.master); }
      this.next += BAR; this.bar++;
    }
  }
}
