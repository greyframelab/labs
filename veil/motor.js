// VØID_LOOM · VEIL — el MOTOR de sonido (V3IL v5). Ficha "ref - Access to Arasaka" (solo audio).
// Como en BLIND SPOT, no se sintetiza en directo: suena un banco de synths, pads, coros, drones y golpes grabados en estudio (snd/, tools/banco.py).
// Dark ambient en Sol (desvío de semitono a La♭). El DATO decide qué suena, cuándo y cómo de abierto:
//   DRONES    seis, sin costura. Siempre hay dos: el de la estación del viaje y el del viento; con Bz al sur entra el de la tormenta
//   PADS      un acorde cada cuatro compases (Sol m9 · Mi♭ · Do m · La♭); la luz del filtro es la velocidad del viento
//   CIFRAS    los synths tocan la lectura: cada cifra de velocidad, densidad y Bz es un grado de la escala. Cambia la lectura, cambia la frase
//   PULSO     nota grave a 1/16 en plantillas fijas: la máquina. Cuando el velo deja fuera el anillo, se desafina y tartamudea
//   LATIDO    un golpe grave largo cada dos compases, uno seco cada cuatro. Con tormenta, bombos rotos
//   TEXTURAS  tantas como protones trae el viento
//   TORMENTA  Reese, coro cerrado, golpes de metal y desgarros (impacto, metal, canto que cae y un compás bajo el agua)
//   TEMPO     velocidad / 4,07 (374 km/s → 92 BPM), compás a compás
// Funciona igual en vivo (AudioContext) y en la película (OfflineAudioContext): const M = new Motor(ctx, seed); await M.carga('snd/').
const hz2 = (st) => 2 ** (st / 12), lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const tempo = (v) => lim(Math.round(v / 4.07), 84, 120);
const ACORDES = ['g', 'e', 'g', 'a', 'g', 'c', 'e', 'a'];
const GRADOS = [0, 3, 7, 10, 12, 14, 15, 7, 3, 2];                     // cifra 0-9 → semitonos sobre Sol (menor, con 9.ª)
const CAE = { a: { 2: 1, 14: 13, 10: 8, 7: 8 }, e: { 2: 3, 14: 15 }, c: { 2: 3, 14: 12, 10: 8 } };   // notas que ceden al acorde
const PUERTA = [[1,0,0,1,0,0,1,0,0,0,1,0,0,1,0,0], [1,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0], [0,0,1,0,0,1,0,0,1,0,0,0,1,0,1,0]];
// mezcla de cada estación: [drone, pad, coro, synths, pulso, texturas, sala]
const MEZCLA = { HOGAR: ['casa', 1.0, 0.9, 0.4, 1.0, 0.9, 0.7, 0.9], ANILLO: ['maquina', 1.05, 0.7, 0.3, 0.9, 1.5, 1.1, 0.8], BOVEDA: ['boveda', 1.0, 1.1, 1.2, 0.8, 0.5, 0.8, 1.35], PIEL: ['piel', 1.0, 1.2, 0.8, 0.9, 0.3, 1.0, 1.2], FLANCO: ['viento', 1.0, 1.1, 0.7, 1.0, 0.5, 0.9, 1.1], NARIZ: ['viento', 1.15, 0.8, 0.6, 0.7, 0.6, 1.2, 1.0], COLA: ['boveda', 1.0, 1.0, 1.3, 0.7, 0.35, 0.8, 1.4] };
const curva = (k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; };

export class Motor {
  constructor(ctx, seed = 1) {
    this.ctx = ctx; let s = seed >>> 0; this.R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    this.B = {}; this.I = {}; this.d = { v: 374, n: 0.33, bz: 0, tear: 0, fuera: false }; this.next = 0; this.bar = 0; this.m = MEZCLA.HOGAR; this.vivos = {};
    const c = ctx, g = this.g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; };
    const bq = this.bq = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    this.salida = g(1); this.master = g(0.5); this.agua = bq('lowpass', 9000, 0.8);
    const lp = bq('lowpass', 3600, 0.5), comp = c.createDynamicsCompressor(), li = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 1.6; comp.attack.value = 0.03; comp.release.value = 0.35; li.threshold.value = -3; li.ratio.value = 20; li.knee.value = 0; li.attack.value = 0.002; li.release.value = 0.14;
    this.master.connect(this.agua); this.agua.connect(lp); lp.connect(comp); comp.connect(li); li.connect(this.salida); this.salida.connect(c.destination);
    // salas reales
    this.hall = c.createConvolver(); this.space = c.createConvolver(); this.vS = g(1); this.hall.connect(this.vS); this.space.connect(this.vS); this.vS.connect(this.master);
    this.aH = g(1); this.aS = g(1); this.aH.connect(this.hall); this.aS.connect(this.space);
    // familias. todo lo sostenido respira con el golpe grave (bomba)
    this.bomba = g(1); this.bomba2 = g(0.72); this.bomba.connect(this.bomba2); this.bomba2.connect(this.master);
    const fam = (v, h, s, dest) => { const n = g(v); n.connect(dest); if (h) { const k = g(h); n.connect(k); k.connect(this.aH); } if (s) { const k = g(s); n.connect(k); k.connect(this.aS); } return n; };
    this.F = { drone: fam(2.3, 0, 0.10, this.bomba), pad: fam(1, 0, 0.45, this.bomba), coro: fam(0.4, 0, 0.7, this.bomba), synth: fam(0.42, 0.35, 0.65, this.bomba), pulso: fam(0.8, 0.22, 0, this.bomba), tex: fam(0.7, 0, 0.5, this.bomba), golpe: fam(1, 0.10, 0.10, this.master), fx: fam(1, 0.2, 0.45, this.master) };
    this.luz = bq('lowpass', 1200, 0.5); this.luz.connect(this.F.pad);                             // la abre la velocidad del viento
    this.sucio = c.createWaveShaper(); this.sucio.curve = curva(2.2); const sl = bq('lowpass', 700, 0.9); this.sucio.connect(sl); sl.connect(this.F.pulso); this.pulF = sl;
  }
  async carga(base = 'snd/', progreso) {
    this.I = await (await fetch(base + 'banco.json')).json(); const K = Object.keys(this.I); let n = 0, i = 0;
    const uno = async () => { while (i < K.length) { const k = K[i++]; this.B[k] = await this.ctx.decodeAudioData(await (await fetch(base + k + '.mp3')).arrayBuffer()); if (progreso) progreso(++n / K.length); } };
    await Promise.all(Array.from({ length: 6 }, uno)); this.hall.buffer = this.B.ir_hall; this.space.buffer = this.B.ir_space;
  }
  volumen(v) { this.salida.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  // una muestra del banco. st: semitonos · pan · lp: paso bajo · off/dur: trozo
  toca(id, t, dest, { v = 1, st = 0, pan = 0, lp = 0, off = 0, dur = 0, a = 0.003, r = 0.08 } = {}) {
    const b = this.B[id]; if (!b) return null; const s = this.ctx.createBufferSource(), e = this.g(0); s.buffer = b; s.playbackRate.value = hz2(st); let n = s;
    if (lp) { const f = this.bq('lowpass', lp, 0.7); n.connect(f); n = f; } if (pan) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(e); e.connect(dest); const L = dur || (b.duration - off) / hz2(st); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); if (dur) { e.gain.setValueAtTime(v, t + Math.max(a, L - r)); e.gain.linearRampToValueAtTime(0, t + L); }
    s.start(t, off); s.stop(t + L + 0.02); return s;
  }
  // ---------------------------------------------------------------- drones: entran y salen en 12 s
  drone(n, t, v, x = 12) {
    let o = this.vivos[n]; if (!o) { if (v <= 0 || !this.B['dr_' + n]) return; const s = this.ctx.createBufferSource(), e = this.g(0), f = this.bq('lowpass', 1500, 0.5); s.buffer = this.B['dr_' + n]; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + this.I['dr_' + n].dur; s.connect(f); f.connect(e); e.connect(this.F.drone); s.start(t, 0.15 + this.R() * 30); o = this.vivos[n] = { s, e, f, v: 0 }; }
    if (Math.abs(o.v - v) < 0.02) return; o.e.gain.cancelScheduledValues(t); o.e.gain.setTargetAtTime(v, t, x / 3); o.v = v;
    if (v <= 0) { o.s.stop(t + x * 2.2); delete this.vivos[n]; }
  }
  // en calma la pieza suena contenida; la tormenta la abre
  drones(t, x) {
    const tor = this.d.tear, base = this.m[0], quiero = { [base]: 0.95 * this.m[1] * (1 - 0.35 * tor), [base === 'viento' ? 'casa' : 'viento']: 0.32 + 0.35 * lim((this.d.v - 280) / 450, 0, 1) }; if (tor > 0.12) quiero.tormenta = 1.0 * tor;
    for (const n of Object.keys(this.vivos)) if (!(n in quiero)) this.drone(n, t, 0, x); for (const n in quiero) this.drone(n, t, quiero[n], x);
  }
  arranca(t0) { this.t0 = t0; this.next = t0 + 0.05; this.master.gain.setValueAtTime(0, t0); this.master.gain.linearRampToValueAtTime(0.5, t0 + 3); this.drones(t0, 5); this.dato(this.d, t0); }
  dato({ v, n, bz, fuera }, t) {
    const tear = lim(-bz / 12, 0, 1), k = lim((v - 280) / 520, 0, 1), m = this.m; this.d = { v, n, bz, tear, fuera: !!fuera }; if (this.t0 == null) return;
    this.luz.frequency.setTargetAtTime(750 + 1500 * k + 500 * tear, t, 3); this.pulF.frequency.setTargetAtTime(420 + 500 * k + 700 * tear, t, 3);
    const T = (f, x) => this.F[f].gain.setTargetAtTime(x, t, 3); T('pad', 1.15 * m[2]); T('coro', (0.36 + 0.5 * tear) * m[3]); T('synth', 0.42 * m[4]); T('pulso', 0.95 * m[5] * (1 + 0.4 * tear)); T('tex', (0.45 + 0.35 * lim(Math.log1p(n) / 3, 0, 1)) * m[6]); this.vS.gain.setTargetAtTime(1.0 * m[7], t, 4);
    this.bomba2.gain.setTargetAtTime(0.72 + 0.28 * tear, t, 2); this.drones(t);
  }
  setPlano(tipo, t) {
    if (tipo === this.plano) return; const dentro = (x) => x === 'HOGAR' || x === 'ANILLO' || x === 'BOVEDA', antes = this.plano; this.plano = tipo; this.m = MEZCLA[tipo] || MEZCLA.HOGAR; this.dato({ ...this.d }, t);
    if (antes && dentro(antes) !== dentro(tipo)) this.cruce(t);
  }
  // ---------------------------------------------------------------- gestos
  golpe(t, vel = 1, id = 'go_k_orch', st = 0) { this.toca(id, t, this.F.golpe, { v: 0.9 * vel, st }); const b = this.bomba.gain; b.setTargetAtTime(1 - 0.38 * vel, t, 0.012); b.setTargetAtTime(1, t + 0.10, 0.22); }
  bajoAgua(t, f, baja, sube) { const a = this.agua.frequency; a.cancelScheduledValues(t); a.setValueAtTime(9000, t); a.exponentialRampToValueAtTime(f, t + baja); a.exponentialRampToValueAtTime(9000, t + baja + sube); }
  cruce(t) { this.bajoAgua(t, 260, 3.2, 6); this.toca('ba_canto', t + 1, this.F.fx, { v: 0.9 }); this.toca('go_gong0', t + 3.1, this.F.fx, { v: 0.6, st: -5 }); }
  // un golpe del viento: impacto, metal que resuena, el bajo que cae y un compás bajo el agua
  desgarro(t) {
    const B = this.BAR || 2.6; this.toca('go_imp3', t, this.F.golpe, { v: 1.1 }); this.toca('go_imp0', t, this.F.golpe, { v: 0.8 }); this.toca('go_imp5', t + 0.01, this.F.fx, { v: 0.7, st: -5 }); this.toca('go_gong0', t + 0.02, this.F.fx, { v: 0.6, st: -12 }); this.toca('go_braam0', t + 0.02, this.F.fx, { v: 0.8 }); this.toca('go_sub1', t + B * 0.5, this.F.golpe, { v: 0.7 });
    const b = this.bomba.gain; b.setTargetAtTime(0.25, t, 0.02); b.setTargetAtTime(1, t + 0.6, B * 0.45); this.bajoAgua(t + 0.4, 420, 0.4, B * 1.2); this.sinPulso = t + B;
  }
  // la lectura, cifra a cifra
  cifras() { const d = this.d, s = `${Math.round(d.v)}${Math.abs(d.n).toFixed(2)}${Math.abs(d.bz).toFixed(2)}`.replace(/\D/g, ''); return [...s].map(Number); }

  // ---------------------------------------------------------------- compás a compás (con antelación)
  programa(hasta) {
    while (this.next < hasta) {
      const BEAT = 60 / tempo(this.d.v), BAR = 4 * BEAT, S = BEAT / 4, t = this.next, b = this.bar, D = this.d, tor = D.tear, R = this.R, F = this.F; this.BAR = BAR;
      const fr = b >> 2, vacio = fr % 6 === 5 && tor < 0.2, ac = ACORDES[fr % 8], ced = CAE[ac] || {}, C = this.cifras(), agu = (x) => (ced[x] ?? x);
      if (b % 4 === 0) {                                                                          // PADS y CORO: un acorde por frase de cuatro compases
        const P = ['quietud', 'calor', 'cuchillas', 'cine'], L = 4 * BAR + 3, uno = (id, dest, v) => { const s = Math.min(L, 13.8); this.toca(id, Math.max(t - 0.6, this.t0), dest, { v, dur: s, a: 0.4, r: 3 }); };
        uno(`pad_${P[(C[0] + fr) % 4]}_${ac}`, this.luz, 0.9); if (fr % 2 && !vacio) uno(`pad_${P[(C[1] + fr + 1) % 4]}_${ac}`, this.luz, 0.45);
        if (ac !== 'c' && (fr % 2 === 1 || tor > 0.3 || this.m[3] > 1)) uno(`coro_${fr % 4 < 2 ? 'hondo' : 'cinta'}_${ac}`, F.coro, 0.9);
      }
      // CIFRAS: tres o cuatro notas largas cada dos compases; la frase vuelve igual mientras la lectura no cambie
      if (b >= 2 && b % 2 === 0) {
        const SY = ['cuerda', 'xp', 'tuba', 'retro', 'cinta'], sy = SY[(fr + C[2]) % 5], k0 = (b % 4) + 1; let st = [0, 3, 6][C[1] % 3];
        for (let k = 0; k < 4 && st < 30; k++) { const c = C[(k0 + k) % C.length], x = agu(GRADOS[c]), alto = x > 7; this.toca(`no_${sy}_${alto ? 67 : 55}`, t + st * S + R() * 0.012, F.synth, { v: 0.78 - 0.1 * k, st: alto ? x - 12 : x, pan: (c - 4.5) * 0.13, lp: 1100 + 130 * c + 700 * tor }); st += 5 + (c % 4) * 2; }
        if (C[3] % 2 === 0) for (let j = 0; j < 3; j++) this.toca('no_cinta_55', t + (24 + j * 2) * S, F.synth, { v: 0.36 - 0.1 * j, st: agu(GRADOS[C[2]]), pan: j % 2 ? 0.5 : -0.5, lp: 900 });
      }
      // PULSO: la máquina
      if (b >= 4 && !vacio) { const P = PUERTA[fr % 3]; for (let s = 0; s < 16; s++) { let on = P[s]; if (D.fuera && R() < 0.3) on = 1 - on; if (!on) continue; const des = D.fuera ? (R() - 0.5) * 0.9 : 0, ra = D.fuera && R() < 0.3 ? 3 : 1;
        for (let j = 0; j < ra; j++) this.toca(`pu_${(b + (s > 8 ? 1 : 0)) % 3}`, t + s * S + j * S / ra, this.sucio, { v: (s % 4 ? 0.34 : 0.5) * (1 - 0.25 * j), st: des + (s === 13 ? agu(3) : s === 10 ? -5 : 0), dur: ra > 1 ? S / ra : 0.5, r: 0.05 }); } }
      // LATIDO
      if (b >= 2 && !vacio && !(this.sinPulso && t < this.sinPulso)) {
        if (b % 2 === 0) { this.golpe(t, 1, b % 8 === 0 ? 'go_k_boom' : 'go_k_orch'); if (b % 8 === 0) this.toca('go_taiko4', t, F.fx, { v: 0.45, st: -3 }); }
        if (b % 4 === 3) this.toca(b % 8 === 3 ? 'go_snr2' : 'go_mt2', t + 8 * S, F.fx, { v: 0.42, st: b % 8 === 3 ? -4 : -7 });
        if (b % 4 === 1 && C[0] > 2) this.golpe(t + 11 * S, 0.5, 'go_timp0', -1);
        if (tor > 0.2) { const Q = [[3, 6, 11], [2, 7, 10, 13], [3, 8, 14], [5, 6, 11, 12]][b % 4]; for (const s of Q) if (R() < 0.45 + 0.5 * tor) this.golpe(t + s * S, 0.72, s % 3 ? 'go_k_drk' : 'go_k_taiko'); this.toca('go_snr2', t + 8 * S, F.fx, { v: 0.7, st: -3 }); this.toca('go_snrs1', t + 8 * S, F.fx, { v: 0.5, st: -5 });
          if (b % 2) for (let j = 0; j < 6; j++) this.toca('go_metal3', t + (12 + j * 4 / 6) * S, F.fx, { v: 0.12 + 0.04 * j, st: -9 - j, pan: j % 2 ? 0.6 : -0.6 });
          if (b % 4 === 0) this.toca('ba_reese', t, F.golpe, { v: 0.8 * tor, st: ac === 'a' ? 1 : ac === 'e' ? -4 : 0, dur: Math.min(7.9, 3.5 * BAR), a: 0.1, r: 1 }); if (b % 8 === 4) this.toca('go_braam3', t, F.fx, { v: 0.55 * tor }); }
      }
      if (b % 16 === 14) this.toca('go_troll0', t, F.fx, { v: 0.4, dur: Math.min(6.8, 2 * BAR), a: BAR, r: 0.1 }); if (b % 11 === 7) this.toca('ba_canto', t, F.fx, { v: 0.6 });
      // TEXTURAS: tantas como protones
      if (b % 3 === 1 || R() < 0.06 + 0.22 * Math.log1p(D.n)) { const T = ['tex4', 'tex15', 'tex31', 'tex50', 'tex11', 'tex10', 'tex5', 'tex20'], id = 'te_' + T[Math.floor(R() * 8)]; this.toca(id, t + R() * BAR, F.tex, { v: 0.6, pan: R() * 1.2 - 0.6 }); }
      this.next += BAR; this.bar++;
    }
  }
}
