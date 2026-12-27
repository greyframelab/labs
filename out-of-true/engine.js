/* VØID_LOOM · OUT OF TRUE · engine
   Two sheets per voice. Sheet A has N even lines, sheet B has N + D and is bent.
   The bend is the score: the two agree D times per cycle, exactly where it hits. A fringe crossing the
   playhead is a hit. Image and sound read the same numbers from V[].

   A cycle is two bars = 128 ticks (1/64 notes).
   v.F holds the bend: at every hit it is a whole number, halfway between them it is .5  */
'use strict';
const TICKS = 128, ROWS = 4;
const BANK = {
  kick: ['k_punch','k_punch','k_tight','k_fm','k_808','k_drk','k_muted','k_hard','dm1','k_dist'],
  snare: ['s_clap','s_fmlo','s_gate','s_clap','s_fat','s_metal','dm6','dm4','s_fm','s_drs'],
  hat: ['h_909','h_909','h_fmlo','h_fm','h_metal','h_crush','dm7','h_909o'],
  cut: ['mic1','dm2','p_bongo','dm8','k_click','fx0','grind1','p_congo','mic0','MOD_FM','brk0','brk2','brk4','brk10','brk14','brk16'],
  metal: ['metal0','metal1','metal2','metal3','metal4','metal5','mt0','mt1','mt2'],
  bass: ['MOD_FMB','MOD_FMB','MOD_FMB','bass9_38','bass10_38','bass13_38','bass15_38','bass18_38','bass7_38','bass2_38','MOD_FOLD','MOD_BELOW','MOD_ACID','MOD_ACID'],
  synth: ['MOD_REESE','MOD_REESE','poly0_38','poly1_38','poly2_38','poly3_38','poly4_38','braam3_38','MOD_FM','MOD_FOLD'],
  pad: ['pad2sus_38','pad5b2_38','pad1m_38','pad9m_38','strfive_38','trem_38','pad7b2_38','pad6five_38','pad3m_38','pad10sus_38'],
  drone: ['pad8five_38','pad4five_38','pad0five_38','tex15','tex17','tex19','tex20','tex23','tex27'],
  fx: ['fx1','fx4','mic2','mic3','tex12','mt3','grind2','rsr0','gong0','imp5','sub0'],
  hit: ['imp1','mt6','sub0','rsr0','rsr2','imp5','gong0'],
  ir: ['ir_plate','ir_hall'],
};
/* N: lines on sheet A. q: grid in ticks. pool: fringe counts that groove. h: band height */
const DEF = [
  { id: 'fx',    name: 'FX',    N: 452, q: 8, pool: [1, 2, 3],                    h: .7,  lv: .30 },
  { id: 'hat',   name: 'HAT',   N: 420, q: 2, pool: [11, 13, 16, 19, 22, 24, 27], h: .75, lv: .30 },
  { id: 'cut',   name: 'CUT',   N: 356, q: 2, pool: [5, 7, 9, 10, 13, 14],        h: .8,  lv: .40 },
  { id: 'metal', name: 'METAL', N: 288, q: 4, pool: [1, 2, 3, 5, 7],              h: .9,  lv: .34 },
  { id: 'snare', name: 'SNARE', N: 224, q: 4, pool: [2, 2, 4, 4, 3, 5],           h: 1,   lv: .72 },
  { id: 'kick',  name: 'KICK',  N: 148, q: 4, pool: [3, 4, 4, 5, 5, 6, 7],        h: 1.4, lv: 1.0 },
  { id: 'bass',  name: 'BASS',  N: 180, q: 4, pool: [3, 5, 6, 7, 9],              h: 1.1, lv: .62 },
  { id: 'synth', name: 'SYNTH', N: 260, q: 4, pool: [1, 2, 3, 3, 5],              h: 1.2, lv: .42 },
  { id: 'pad',   name: 'PAD',   N: 196, q: 16, pool: [1, 2, 1, 3],                h: 1.1, lv: .34 },
  { id: 'drone', name: 'DRONE', N: 116, q: 16, pool: [1, 2, 3, 4],                h: 1.1, lv: .40 },
];
/* six ways of being broken. mt: written lateness of each 16th, in ms. sn: where the body falls, bar by bar */
const CH = {
  BROKEN: { sn: [[4, 13], [6, 12], [4, 11], [7, 12, 15], [3, 12], [4, 10]], kd: [3, 4], pul: 2, ed: 1, mt: [0, 9, 0, 14, 0, 6, 3, 11, 0, 12, 0, 5, 4, 9, 0, 16] },
  HALF:   { sn: [[8], [9], [8, 14], [7], [8, 11]], kd: [2, 3], pul: 2, ed: 1.15, mt: [0, 20, 6, 24, 0, 16, 10, 22, 0, 24, 4, 18, 8, 28, 0, 20] },
  RUSH:   { sn: [[4, 12], [4, 7, 12], [4, 10, 15], [3, 12, 13], [4, 12, 14]], kd: [3, 5], pul: 1, ed: .9, mt: [0, 0, 3, 0, 0, 5, 0, 2, 0, 0, 4, 0, 0, 6, 0, 3] },
  THREE:  { sn: [[6, 12], [3, 9], [6, 15], [5, 12]], kd: [3, 4], pul: 3, ed: 1, mt: [0, 7, 0, 3, 12, 0, 5, 0, 9, 0, 14, 0, 2, 10, 0, 6] },
  LOOSE:  { sn: [[5, 12], [4, 10], [7, 12], [3, 11, 14]], kd: [3, 4], pul: 4, ed: 1.3, mt: [0, 14, 4, 18, 9, 3, 15, 7, 0, 12, 20, 5, 2, 17, 8, 11] },
  NEEDLE: { sn: [[4, 12], [12], [4, 13], [11]], kd: [2, 3], pul: 2, ed: 1.6, mt: [0, 2, 0, 3, 0, 1, 2, 4, 0, 3, 0, 1, 2, 0, 3, 5] },
};
/* editing lanes: chance of a plain hit, repeats, length in 16ths, pitch ramp */
const EDK = { kick: [.80, [2, 2, 3], [1, 1, 2], .10], snare: [.62, [2, 3, 4, 5, 6, 8], [1, 2, 2, 4], .08], ghost: [.80, [2, 3, 4], [1, 2], .08], hat: [.72, [2, 3, 4, 4, 6, 8], [1, 1, 2, 2], .05], cut: [.45, [3, 4, 5, 7, 9, 11, 13], [2, 2, 3, 4], .06], metal: [.80, [3, 5, 7], [2, 3, 4], .07], bass: [.84, [2, 3, 4], [1, 2], .03], synth: [.80, [2, 3, 5], [2, 3], .02] };
const IX = Object.fromEntries(DEF.map((d, i) => [d.id, i]));
const SCALES = [
  ['PHRYGIAN', [0, 1, 3, 5, 7, 8, 10]], ['MINOR', [0, 2, 3, 5, 7, 8, 10]],
  ['LOCRIAN', [0, 1, 3, 5, 6, 8, 10]], ['DORIAN', [0, 2, 3, 5, 7, 9, 10]],
];
const NAMES = {
  low: ['ONE SHEET', 'NEAR SILENCE', 'ALMOST EQUAL', 'HELD APART', 'THIN AIR'],
  mid: ['FIRST FRINGE', 'OFFSET', 'SLIPPING', 'HALF A LINE', 'VERNIER', 'DRIFT', 'TOLERANCE'],
  high: ['COINCIDENCE', 'ALIAS', 'FULL CONTACT', 'ALL AGREE', 'NYQUIST', 'OVERPRINT'],
};
const TRIM = {}; /* filled by trim.js: level match measured through the real chain */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };


class Engine {
  constructor(ctx, buffers, seed = Date.now()) {
    this.c = ctx; this.b = { ...buffers }; this.R = rng(seed); this.seed0 = seed % 1e6; this.solo = true; this.stut = null; this.liftAll = false; this.listeners = []; this.chaos = .4;
    this.V = DEF.map((d, i) => ({ ...d, i, D: 1, s: 0, sT: 0, ps: 0, tilt: 0, tiltT: 0, on: 0, lift: 0, env: 0, hand: 0, held: false, k: { level: 1, tone: .5, pitch: 0, length: .5, space: 0 }, own: false, snd: BANK[d.id][0], kit: [], core: [], cur: [], nxt: [], F: new Float32Array(512), ring: 11 }));
    this.bpm = 96; this.tick = 0; this.log = new Map(); this.hits = []; this.late = []; this.root = 0; this.scale = SCALES[0]; this.motif = [0, 0, 4, 2]; this.chord = [0, 2, 4, 6]; this.bn = 0;
    this.graph(); this.newArc(true);
  }
  pick(a) { return a[Math.floor(this.R() * a.length)]; }
  ri(a, b) { return a + Math.floor(this.R() * (b - a + 1)); }
  shuf(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  get tickDur() { return 60 / this.bpm / 16; }
  get cycleDur() { return this.tickDur * TICKS; }
  graph() {
    const c = this.c, g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.out = g(.93);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -4.5; lim.ratio.value = 10; lim.attack.value = .002; lim.release.value = .09; lim.knee.value = 3;
    const clip = c.createWaveShaper(), cv = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cv[i] = Math.abs(x) < .7 ? x : Math.sign(x) * (.7 + .22 * Math.tanh((Math.abs(x) - .7) / .22)); }
    clip.curve = cv; clip.oversample = '2x';
    this.master = g(.76); const low = c.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 26;
    const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 3800; air.gain.value = -5; const dark = c.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 8500; dark.Q.value = .5; const dark2 = c.createBiquadFilter(); dark2.type = 'lowpass'; dark2.frequency.value = 11000; dark2.Q.value = .6;
    /* performance fx: FILTER, CRUSH, SPACE */
    this.fxF = c.createBiquadFilter(); this.fxF.type = 'lowpass'; this.fxF.frequency.value = 20000; this.fxF.Q.value = .7;
    const cr = c.createWaveShaper(), cc = new Float32Array(4096); for (let i = 0; i < 4096; i++) { const x = i / 2047.5 - 1; cc[i] = Math.round(Math.tanh(x * 2.4) * 7) / 7 * .62; } cr.curve = cc;
    const crl = c.createBiquadFilter(); crl.type = 'lowpass'; crl.frequency.value = 5200; this.dry = g(1); this.wet = g(0); this.thr = g(0);
    this.master.connect(this.dry).connect(this.fxF); this.master.connect(cr).connect(crl).connect(this.wet).connect(this.fxF); this.fxF.connect(low).connect(air).connect(dark).connect(dark2).connect(lim).connect(clip).connect(this.out);
    this.an = c.createAnalyser(); this.an.fftSize = 1024; this.out.connect(this.an);
    this.out.connect(c.destination);
    this.drum = g(1); this.duck = g(1); this.mus = g(1);
    const par = c.createWaveShaper(), pc = new Float32Array(1025); for (let i = 0; i < 1025; i++) pc[i] = Math.tanh((i / 512 - 1) * 3.2); par.curve = pc;
    const php = c.createBiquadFilter(); php.type = 'highpass'; php.frequency.value = 180; const pg = g(.40);
    /* FOLD re-sequences the drum bus itself: the machine quotes what it has just played */
    this.post = g(1); try { this.fold = new AudioWorkletNode(c, 'fold', { outputChannelCount: [2] }); this.drum.connect(this.fold).connect(this.post); } catch (e) { this.fold = null; this.drum.connect(this.post); }
    this.post.connect(this.master); this.post.connect(php).connect(par).connect(pg).connect(this.master);
    this.mus.connect(this.duck).connect(this.master);
    this.plate = c.createConvolver(); this.plate.buffer = this.b.ir_plate; this.hall = c.createConvolver(); this.hall.buffer = this.b.ir_hall;
    const pr = g(.5), hr = g(.62); this.plate.connect(pr).connect(this.duck); this.hall.connect(hr).connect(this.duck);
    /* SPACE throws the drums and the music at the hall, never the hall at itself */
    const thp = c.createBiquadFilter(); thp.type = 'highpass'; thp.frequency.value = 220; this.drum.connect(thp); this.mus.connect(thp); thp.connect(this.thr).connect(this.hall); hr.disconnect(); hr.connect(low);
    this.dg = g(0); this.df = c.createBiquadFilter(); this.df.type = 'lowpass'; this.df.frequency.value = 900; this.df.Q.value = .8;
    this.dg.connect(this.df).connect(this.mus); this.dg.connect(this.hall);
    this.dB = g(0); this.dB.connect(this.dg); this.dA = g(1); this.dA.connect(this.dg);
  }


  /* ------ sounds born for this section: kick, body, tick and scrap, synthesised in a few ms ------ */
  /* new sounds are made ahead, one at a time, so that a change of section never has to stop for them. Each kind has its own dice: the order is the same however early they are made */
  born(id) { const q = (this.shelf ||= {})[id] ||= []; return q.length ? q.shift() : this.forge(id); }
  stock() { for (const id of ['kick', 'snare', 'hat', 'cut', 'metal']) { const q = (this.shelf ||= {})[id] ||= []; if (q.length < 4) { q.push(this.forge(id)); return true; } } return false; }
  forge(id) {
    const R = (this.dice ||= {})[id] ||= rng(this.seed0 * 31 + id.length * 977 + id.charCodeAt(0)), sr = this.c.sampleRate, P2 = Math.PI * 2, r = (a, b) => a + (b - a) * R(), len = { kick: r(.22, .5), snare: r(.12, .3), hat: r(.03, .11), cut: r(.03, .2), metal: r(.12, .34) }[id], n = Math.floor(sr * len), b = this.c.createBuffer(1, n, sr), x = b.getChannelData(0);
    if (id === 'kick') { const f0 = r(120, 330), f1 = r(41, 56), k = r(28, 75), dr = r(1.1, 4), cl = r(.1, .5), cf = r(700, 1900); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += P2 * (f1 + (f0 - f1) * Math.exp(-t * k)) / sr; x[i] = Math.tanh((Math.sin(p) + cl * Math.sin(P2 * cf * t + 3 * Math.sin(P2 * cf * 1.41 * t)) * Math.exp(-t * 260)) * dr) * Math.exp(-t * 5 / len * .9); } }
    else if (id === 'metal') { const f = r(90, 240), q = [1, r(1.3, 1.6), r(2.1, 2.7), r(3.3, 4.1), r(4.9, 5.7)], ix = r(0, 2.5); for (let i = 0; i < n; i++) { const t = i / sr; let y = 0; q.forEach((m, j) => y += Math.sin(P2 * f * m * t + ix * Math.sin(P2 * f * m * 1.27 * t) * Math.exp(-t * 20)) * Math.exp(-t * (4 + j * 5) / len) / (1 + j * .7)); x[i] = y * .4; } }
    else { const S = id === 'snare', dk = id === 'hat' ? .55 : .35; let z = 0; const f = S ? r(150, 260) : id === 'hat' ? r(700, 1700) : r(140, 800), m = r(1.37, 7.9), ix = S ? r(3, 10) : r(1.5, 9), dec = r(3.5, 8) / len, bd = r(.4, 1), bend = id === 'cut' ? r(-.7, 1.4) : 0, crush = R() < .3 ? this.ri(4, 14) : 1; let h = 0, p = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; p += P2 * f * (1 + bend * t / len) / sr; if (i % crush === 0) h = Math.sin(p * (S ? 5.3 : 1) + ix * Math.sin(p * m + ix * .6 * Math.sin(p * m * 1.618)) * Math.exp(-t * dec * .5)) * Math.exp(-t * dec); z += (h - z) * dk; x[i] = z * (S ? .6 : 1) + (S ? bd * Math.sin(P2 * f * t * (1 + .5 * Math.exp(-t * 60))) * Math.exp(-t * dec * 1.5) : 0); } }
    const f = Math.min(n, 90); for (let i = 0; i < f; i++) x[n - 1 - i] *= i / f; for (let i = 0; i < 12; i++) x[i] *= i / 12;
    levelOf(b); const name = `BORN_${id}_${(this.bn++).toString(16).toUpperCase().padStart(2, '0')}`; this.b[name] = b; const T = Object.entries(TRIM).filter(([k]) => k.startsWith(id + ':') && !k.includes('MOD_') && !k.includes('brk')).map(e => e[1]).sort((a, b) => a - b); TRIM[id + ':' + name] = (T[T.length >> 1] || 1) * (id === 'hat' ? .8 : 1);
    const old = Object.keys(this.b).filter(k => k.startsWith('BORN_')); if (old.length > 60) for (const k of old.slice(0, 20)) if (!this.V.some(v => v.kit.includes(k)) && !Object.values(this.shelf || {}).some(q => q.includes(k))) { delete this.b[k]; delete this.b['~' + k]; for (const id of ['kick', 'snare', 'hat', 'cut', 'metal']) delete TRIM[id + ':' + k]; } return name;
  }
  reversed(id, b) { const k = '~' + id; if (!this.b[k]) { const o = this.c.createBuffer(1, b.length, b.sampleRate), x = b.getChannelData(0), y = o.getChannelData(0); for (let i = 0; i < x.length; i++) y[i] = x[x.length - 1 - i]; o.norm = b.norm; this.b[k] = o; } return this.b[k]; }
  /* the player's choice stays until the player changes it */
  choose(v, snd) { v.own = true; v.snd = snd; v.kit = [snd, snd, snd]; if (v.id === 'drone') this.newDrone = true; else { v.vary = 0; this.try(v); } }
  /* hear one hit now */
  try(v) { if (v.id === 'drone') return; this.voice(v, 0, { g: 1, k: 0, n: 0, nx: { bass: 10, synth: 20, pad: 60, fx: 60 }[v.id] || 16, i: 0 }, this.c.currentTime + .02); }
  /* what the five knobs mean, for whoever is sounding */
  kn() { const k = this.vx?.k; return k ? { g: k.level * k.level, r: Math.pow(2, k.pitch / 12), d: Math.pow(4, k.length * 2 - 1), t: Math.pow(6, k.tone * 2 - 1), s: k.space } : { g: 1, r: 1, d: 1, t: 1, s: 0 }; }
  sound(v, keep) { if (v.own) return; const R = this.R, bn = ['kick', 'snare', 'hat', 'cut', 'metal'].includes(v.id), one = () => bn && R() < .5 ? this.born(v.id) : this.pick(BANK[v.id]); if (!keep) v.snd = one(); v.kit = [v.snd, one(), one()]; if (v.id === 'drone') this.newDrone = true; }

  /* ------ arcs and sections ------ */
  newArc(first) {
    const R = this.R; this.arc = []; const shape = this.pick([[.45, .6, .8, .4, .85, 1, .55], [.5, .75, .95, .35, .65, 1, .8], [.4, .85, .55, .75, 1, .3, .9]]); if (first) shape[0] = .55;
    const base = this.pick([84, 92, 98, 104, 112, 120, 132].filter(x => x !== this.lastBpm)), root = this.pick([0, -2, 3, 1, -4, 5, -1]), used = new Set(), cs = this.shuf(Object.keys(CH)); this.lastBpm = base; let bpm = base;
    shape.forEach((e, k) => {
      const name = this.pick((e < .45 ? NAMES.low : e < .8 ? NAMES.mid : NAMES.high).filter(n => !used.has(n))); used.add(name);
      if (k && R() < .35) bpm = Math.max(72, Math.min(168, this.pick([base, base * 4 / 3, base * 3 / 4, base * 1.5]))); /* metric modulation: the new tempo is a fraction of the old one */
      this.arc.push({ name, e, len: first && k === 0 ? 3 : e > .8 ? 6 : e < .4 ? 3 : 4, bpm: Math.round(bpm * 10) / 10, root: root + (k > 3 && R() < .6 ? this.pick([-4, 3, 5]) : 0), scale: this.pick(SCALES), view: k, ch: cs[k % cs.length] });
    });
    this.si = -1; this.secStart = 0; this.secEnd = 0; if (first) { this.bpm = this.arc[0].bpm; this.enter(0, 0); }
  }
  enter(k, tick, t = 0) {
    const s = this.arc[k], prev = this.si < 0 ? null : this.arc[this.si], R = this.R, e = s.e;
    this.si = k; this.secStart = tick - tick % TICKS; this.secEnd = this.secStart + s.len * TICKS; this.root = s.root; this.scale = s.scale; this.C = CH[s.ch];
    this.master.gain.setTargetAtTime(.76 * (.58 + .44 * e), t, .25);
    this.prog = this.pick([[0, 0, -2, -2], [0, 0, 3, -2], [0, -4, -2, 0], [0, 0, 0, 1], [0, 5, 3, -2]]);
    this.motif = Array.from({ length: this.pick([5, 7, 9, 11]) }, (_, i) => i === 0 ? 0 : this.pick([0, 0, 0, 2, 4, -1, 1, 6, -3, 7])); this.notes = Array.from({ length: this.pick([5, 7, 11]) }, () => this.pick([0, 0, 2, 4, -1, 6, 1])); this.lens = Array.from({ length: this.pick([3, 5, 7]) }, () => this.pick([.25, .4, .6, 1, 1.8]));
    this.chord = this.pick([[0, 2, 4, 6], [0, 4, 6, 8], [0, 3, 4, 8], [0, 2, 6, 9]]); this.mix = Array.from({ length: 16 }, (_, i) => this.C.mt[i] * (.8 + .4 * R()));
    const want = { hat: e > .38, cut: e > .5 || R() < .5, metal: R() < .4 + e * .3, snare: e > .42, kick: e > .38, synth: R() < .75, bass: e > .36, drone: true, pad: e < .6 || R() < .55, fx: R() < .3 + e * .35 }; if (e < .45) want.metal = want.cut = true;
    /* some sections are not a full band but a cast: the same machine, another room */
    const casts = e < .5 ? [['drone', 'cut', 'metal'], ['pad', 'synth', 'fx'], ['bass', 'cut', 'drone'], ['pad', 'drone', 'hat', 'metal']] : e < .85 ? [['kick', 'snare', 'bass', 'drone'], ['kick', 'cut', 'synth', 'drone'], ['snare', 'hat', 'cut', 'pad'], ['kick', 'hat', 'metal', 'bass', 'fx'], ['bass', 'synth', 'snare', 'drone']] : [['kick', 'snare', 'hat', 'cut', 'bass'], ['kick', 'snare', 'cut', 'metal', 'bass', 'synth', 'fx']];
    if (prev && R() < .5) { const c = this.pick(casts); for (const k in want) want[k] = c.includes(k); }
    for (const v of this.V) {
      if (v.held || v.pin || (this.solo && v.hand > tick)) continue; const was = v.on; v.on = want[v.id] ? 1 : 0; if (v.on && !was && tick) v.lift = Math.max(v.lift, .62);
      v.s = v.sT = 0; v.tiltT = v.id === 'synth' ? this.pick([0, 0, 2, 4, 6, -4]) : 0; if (!v.kit.length || R() < .8) this.sound(v); v.ring = this.pick([5, 7, 9, 11, 13]); v.rn = this.ri(2, 5); v.rot = this.ri(0, 12); this.write(v);
    }
    this.refresh(tick); if (prev && e > .7) this.fx(R() < .5 ? 'imp1' : 'mt6', t, .5); if (prev && e < .45) this.fx(this.pick(['sub0', 'imp1']), t, .4); this.emit('section', s);
  }
  /* AUTO: at once. LIVE: on the next bar, with its breath before it */
  next() { this.jump = true; if (!this.solo) { this.jumpAt = Math.ceil((this.tick + 30) / 64) * 64; this.act(.12); } }

  /* ------ writing. Chance with a trade: a two-bar core that comes back, and lanes of edits whose lengths never fit it ------ */
  una(id) { const [p, N, P, rm] = EDK[id], ch = this.chaos * this.C.ed * 2; if (this.R() < 1 - (1 - p) * ch) return null; const n = this.pick(N), sp = Math.max(this.pick(P), n / 8); return { n, sp, pr: (this.R() * 2 - 1) * rm * Math.min(1, 6 / n), sh: this.pick([-1, -1, 0, 1]), cv: n > 3 && this.R() < .6 ? this.pick([.5, .62, 1.6, 2.1]) : 1 }; }
  lane(id) { const L = Array.from({ length: this.pick([5, 7, 9, 11, 13]) }, () => this.una(id)); L[0] = null; if (this.chaos > .12 && L.every(x => !x)) L[this.ri(1, L.length - 1)] = { n: this.pick(EDK[id][1]), sp: this.pick(EDK[id][2]), pr: 0, sh: -1, cv: 1 }; return L; }
  euc(k, n, i) { i = ((i % n) + n) % n; return (i * k) % n < k; }
  write(v) {
    const C = this.C, R = this.R, h = []; v.lane = EDK[v.id] ? this.lane(v.id) : [null]; const add = (p, g, o = {}) => h.push({ p, g, ...o });
    if (v.id === 'kick') { for (let b = 0; b < 2; b++) { const n = this.ri(...C.kd) + (b ? 0 : 1), W = this.shuf([3, 5, 6, 7, 10, 10, 11, 13, 14, 2, 9]), S = b ? this.shuf(v.b0 || []).slice(0, 1) : []; const set = new Set(C === CH.HALF || C === CH.THREE ? [0] : [0, this.pick([8, 8, 8, 10])]); /* the pulse is nailed; what is broken is everything around it */ for (const x of [...S, ...W]) if (set.size < n && ![...set].some(y => Math.abs(y - x) < (R() < .25 ? 1 : 2))) set.add(x); if (!b) v.b0 = [...set]; [...set].forEach(x => add(b * 16 + x, x % 8 === 0 ? 1 : x % 4 ? .82 : .92)); } }
    else if (v.id === 'snare') { v.acc = [this.pick(C.sn), this.pick(C.sn)]; v.acc.forEach((a, b) => a.forEach((x, i) => add(b * 16 + x, i > 1 ? .75 : 1))); v.glane = this.lane('ghost'); }
    else if (v.id === 'bass') { const kk = this.V[IX.kick].core.map(x => x.p); add(0, 1); kk.forEach(p => p && R() < .55 && add(p, .9)); for (let p = 2; p < 32; p++) if (this.euc(v.rn, v.ring, p + v.rot) && !h.some(x => Math.abs(x.p - p) < 1)) R() < .6 && add(p, .7); }
    else if (v.id === 'synth') { const n = this.ri(2, 5); this.shuf([0, 3, 6, 7, 10, 11, 13, 14, 19, 22, 23, 26, 27, 29, 30]).slice(0, n).forEach((p, i) => add(p, i ? .7 : 1)); }
    else if (v.id === 'metal') this.shuf([3, 6, 7, 11, 13, 14, 18, 21, 23, 26, 27, 30, 31]).slice(0, this.ri(1, 4)).forEach(p => add(p, .5 + .5 * R(), { i: this.ri(0, 2) }));
    else if (v.id === 'cut') { const n = this.ri(2, 5); this.shuf([1, 3, 5, 7, 9, 10, 11, 13, 15, 17, 19, 21, 22, 23, 25, 27, 29, 30]).slice(0, n).forEach(p => add(p, .6 + .4 * R(), { i: this.ri(0, 2), sl: this.ri(0, 31), run: this.pick([1, 2, 3, 4]) })); }
    else if (v.id === 'pad') this.pick([[0], [0, 16], [0, 22], [0, 10, 24], [6]]).forEach(p => add(p, 1));
    else if (v.id === 'fx') this.shuf([0, 8, 12, 14, 20, 24, 28]).slice(0, this.ri(1, 2)).forEach(p => add(p, 1, { i: this.ri(0, 2) }));
    else if (v.id === 'drone') { const n = this.ri(1, 4); for (let i = 0; i < n; i++) add(i * 32 / n, 1); }
    v.core = h.sort((a, b) => a.p - b.p); v.extra = 0;
  }
  /* one cycle of one voice, as it will really be played: core + ring + edits + corruption + ending */
  render(v, cy) {
    const R = this.R, C = this.C, e = this.arc[this.si].e, rel = cy - this.secStart / TICKS, last = (cy + 1) * TICKS >= this.secEnd, ch = this.chaos, out = [], dr = ['kick', 'snare', 'hat', 'cut', 'metal'].includes(v.id), var2 = rel % 2 === 1;
    let core = v.core.map(h => ({ ...h }));
    /* corruption: every pass a few hits move, vanish or change voice; never the first one */
    if (!['drone', 'pad', 'fx'].includes(v.id)) core = core.filter((h, i) => { if (!i) return true; if (var2 && R() < ch * .34) { const m = R(); if (m < .3 && core.length > 2) return false; if (m < .7) h.p = Math.max(1, Math.min(31.5, h.p + this.pick([-1, 1, -.5, .5, 2]))); else h.i = this.ri(0, 2); } return true; });
    if (v.id === 'snare') for (let p = 1; p < 32; p++) if (!core.some(h => Math.abs(h.p - p) < 1.1) && this.euc(v.rn, v.ring, p + v.rot + (var2 ? cy * 32 : 0)) && (p * 5 + v.rot) % 11 < 4 + e * 4) core.push({ p, g: .2 + .05 * ((p * 3) % 4), gh: 1, i: 1 + (p % 2) });
    if (v.id === 'hat') { for (let p = 0; p < 32; p++) { const deco = this.euc(v.rn, v.ring, p + v.rot + (var2 ? cy * 32 : 0)); if (deco && ((p * 7 + v.rot) % 9 < 7)) core.push({ p, g: .5 + .12 * ((p * 3 + v.rot) % 5), i: 1 + (p % 2), dc: 1 }); else if (p % C.pul === 0 && !(C.pul === 1 && (p * 5 + v.rot) % 7 < 2)) core.push({ p, g: p % 8 === 4 ? .85 : p % 4 === 2 ? .62 : .42, i: 0, pul: 1 }); } }
    for (const x of v.core.filter(h => h.add)) if (!core.some(h => h.p === x.p)) core.push({ ...x });
    core.sort((a, b) => a.p - b.p);
    /* lanes: the count never restarts, so an edit does not fall twice on the same step */
    v.n = var2 ? (v.n || 0) : 0; let busy = -1; /* odd passes are the same as the first: that is the groove. Even ones run on and never repeat */
    for (const h of core) {
      if (h.p < busy) continue; const lane = h.gh ? v.glane : v.lane, ed = h.pul && !h.dc ? null : lane[(v.n++) % lane.length], use = ed && e > .3 && (h.p % 16 !== 0 || v.id === 'cut') && h.p + ed.sp <= 32.01 ? ed : null;
      const lateMs = dr || v.id === 'bass' ? this.mix[Math.floor(h.p) % 16] * (h.g > .9 ? .3 : 1) : 4, off = lateMs / 1000 / this.tickDur, p = h.p * 4 + (h.p * 4 < .01 ? 0 : off);
      if (!use) { out.push({ ...h, t: p, d: 0 }); continue; } busy = h.p + use.sp;
      for (let q = 0; q < use.n; q++) { const f = Math.pow(q / use.n, use.cv), f1 = Math.pow((q + 1) / use.n, use.cv), g = h.g * (use.sh > 0 ? .35 + .65 * q / use.n : use.sh < 0 ? 1 - .7 * q / use.n : q % 2 ? .55 : .95); out.push({ ...h, t: p + f * use.sp * 4, d: (f1 - f) * use.sp * 4, g, r: Math.max(.3, 1 + use.pr * q), q, ed: use, pan: (q % 2 ? 1 : -1) * Math.min(.55, .1 * q), sl: h.sl }); }
    }
    let ev = out;
    /* endings: a written gesture on the last bar of each pair, a bigger one before a new section */
    const G = this.gest[cy]; if (G && dr) {
      const z = G.at * 4; if (v.id !== 'drone') ev = ev.filter(h => h.t < z || (G.k === 'burst' && v.id === 'hat'));
      const run = (n, sp, cv, pr, sh, at = G.at) => { for (let q = 0; q < n; q++) { const f = Math.pow(q / n, cv), f1 = Math.pow((q + 1) / n, cv); ev.push({ t: (at + f * sp) * 4, d: (f1 - f) * sp * 4, g: sh < 0 ? 1 - .72 * q / n : .3 + .7 * q / n, r: 1 + pr * q, q, i: q % 3 === 2 ? 1 : 0, pan: -.6 + 1.2 * q / n, ed: { n, sp } }); } };
      if (G.k === 'ball' && v.id === 'snare') run(13, 32 - G.at, .55, .03, -1);
      if (G.k === 'tuplet' && v.id === (G.w ? 'snare' : 'cut')) run(G.n, 32 - G.at, 1, G.w ? -.03 : .04, 1);
      if (G.k === 'burst') { if (v.id === 'kick') run(7, 32 - G.at, 1.5, -.03, 1); }
      if (G.k === 'rolls' && v.id === 'snare') { run(6, 2, 1, .04, -1); run(4, 2, 1, -.07, 1, G.at + 2.5); run(9, 3, .6, .05, -1, G.at + 5); }
      if (G.k === 'chirp' && v.id === 'hat') run(24, 32 - G.at, .5, .012, 1);
      if (G.k === 'hole' && v.id === 'metal') run(1, 2, 1, 0, -1);
    }
    ev.sort((a, b) => a.t - b.t); ev = ev.filter(h => h.t < 127.9); for (let i = 0; i < ev.length; i++) { ev[i].k = i; ev[i].nx = (ev[i + 1]?.t ?? TICKS) - ev[i].t; ev[i].id = cy + ':' + i; } return ev;
  }
  gesture(cy) { const R = this.R, e = this.arc[this.si].e, rel = cy - this.secStart / TICKS, last = (cy + 1) * TICKS >= this.secEnd; if (e < .42 || !(rel % 2 === 1 || last) || R() > .55 + this.chaos * .5) return null; const k = this.pick(['ball', 'tuplet', 'burst', 'rolls', 'chirp', 'hole'].filter(x => x !== this.lastG)); this.lastG = k; return { k, at: { ball: 24, tuplet: this.pick([24, 26, 28]), burst: 28, rolls: 24, chirp: this.pick([24, 26]), hole: this.pick([25, 27, 29]) }[k], n: this.pick([5, 7, 9, 11]), w: R() < .5 }; }
  compose(cy) { (this.gest ||= {})[cy] = this.gesture(cy); delete this.gest[cy - 3]; for (const v of this.V) v.nxt = this.render(v, cy); this.tame(cy); }
  /* the referee. One burst at a time, few per pass, none faster than the ear can follow: broken, never out of control */
  tame(cy, key = 'nxt', only = null) {
    const rel = cy - this.secStart / TICKS, plain = rel % 2 === 0, e = this.arc[this.si].e, max = Math.round((plain ? 1 : 2) + this.chaos * (plain ? 3 : 6) * e), dr = ['cut', 'snare', 'kick', 'hat', 'metal', 'bass', 'synth'].map(k => this.V[IX[k]]), runs = [];
    for (const v of dr) { if (!v.on || v.held) continue; let g = null; for (const h of v[key]) { if (h.ed && h.q === 0) runs.push(g = { v, ed: h.ed, a: h.t, b: h.t + h.ed.sp * 4, H: [h] }); else if (h.ed && g && h.ed === g.ed) g.H.push(h); } }
    const G = this.gest?.[cy], rank = r => (only && r.v !== only ? 1000 : 0) + (G && r.a >= G.at * 4 - 1 ? 100 : 0) + r.H.length + (r.v.id === 'cut' ? 4 : r.v.id === 'hat' ? -2 : 0), keep = []; runs.sort((x, y) => rank(y) - rank(x));
    for (const r of runs) { if (only && r.v !== only) { keep.push(r); continue; } const free = !keep.some(k => k.a < r.b + 2 && r.a < k.b + 2), kill = new Set(); if (free && keep.length < max) { keep.push(r); let last = -9; for (const h of r.H) { if ((h.t - last) * this.tickDur < .030) kill.add(h); else last = h.t; } } else r.H.forEach((h, i) => { if (i) kill.add(h); else { h.ed = null; h.d = 0; h.q = undefined; } }); r.v[key] = r.v[key].filter(h => !kill.has(h)); }
    /* density: a ceiling on drum hits per second; the quietest go first */
    const D = ['hat', 'snare', 'cut', 'metal'].map(k => this.V[IX[k]]).filter(v => v.on), cap = this.cycleDur * (5 + 5 * e); let n = D.reduce((a, v) => a + v[key].length, 0);
    if (n > cap) for (const o of D.filter(v => !only || v === only).flatMap(v => v[key].filter(h => !h.ed && h.g < .6).map(h => ({ v, h }))).sort((x, y) => x.h.g - y.h.g)) { if (n <= cap) break; o.v[key] = o.v[key].filter(h => h !== o.h); n--; }
    for (const v of this.V) v[key].forEach((h, i, L) => { h.k = i; h.nx = (L[i + 1]?.t ?? TICKS) - h.t; });
  }
  /* write again from here: this cycle and the next one */
  refresh(tick) { const cy = Math.floor(tick / TICKS); this.compose(cy); for (const v of this.V) { v.cur = v.nxt; v.D = v.cur.length; } this.compose(cy + 1); this.warpAll(); }
  one(v, tick = this.tick) { const cy = Math.floor(tick / TICKS); this.gest ||= {}; v.cur = this.render(v, cy); v.nxt = this.render(v, cy + 1); this.tame(cy, 'cur', v); this.tame(cy + 1, 'nxt', v); v.D = v.cur.length; this.warp(v); }
  rewrite(v) { this.act(.06); this.sound(v, this.R() < .5); v.ring = this.pick([5, 7, 9, 11, 13]); v.rn = this.ri(2, 5); v.rot = this.ri(0, 12); this.write(v); this.one(v); v.on = 1; this.emit('rewrite', v); }
  more(v, k) { if (k > 0) { const free = this.shuf(Array.from({ length: 63 }, (_, i) => i / 2)).find(p => (p % 1 === 0 || this.R() < .4) && !v.core.some(h => Math.abs(h.p - p) < .9)); if (free !== undefined) v.core.push({ p: free, g: .8, add: 1, i: this.ri(0, 2), sl: this.ri(0, 31) }); } else if (v.core.length > 1) { let j = v.core.length - 1; for (let i = 1; i < v.core.length; i++) if (v.core[i].g < v.core[j].g) j = i; v.core.splice(j, 1); } v.core.sort((a, b) => a.p - b.p); this.one(v); }

  /* ------ the sheet: B is bent so that its lines meet those of A exactly at the hits, and nowhere else ------ */
  warpAll() { for (const v of this.V) this.warp(v); }
  warp(v) { this.bendTo(v, v.F, v.cur); this.bendTo(v, v.G ||= new Float32Array(512), v.nxt); }
  bendTo(v, F, L) {
    const n = F.length, W0 = { hat: 2.4, cut: 2.6, fx: 6, pad: 9, drone: 12, kick: 4.6, bass: 4, synth: 4.4 }[v.id] || 3.6, E = (L || []).map(h => ({ t: (((h.t / TICKS + v.s) % 1) + 1) % 1 * TICKS, g: h.g })).sort((a, b) => a.t - b.t); if (!E.length) { F.fill(.5); return; }
    const m = E.length, w = E.map((h, i) => { const l = i ? h.t - E[i - 1].t : h.t + TICKS - E[m - 1].t, r = i < m - 1 ? E[i + 1].t - h.t : E[0].t + TICKS - h.t; const W = W0 * (.45 + .6 * h.g); return [Math.max(.12, Math.min(W, l / 2)), Math.max(.12, Math.min(W, r / 2))]; }); let j = 0;
    for (let i = 0; i < n; i++) { const t = i / n * TICKS; while (j < m && E[j].t <= t) j++; const a = j - 1, b = j, ta = a < 0 ? E[m - 1].t - TICKS : E[a].t, wa = w[a < 0 ? m - 1 : a][1], tb = b >= m ? E[0].t + TICKS : E[b].t, wb = w[b >= m ? 0 : b][0]; F[i] = t < ta + wa ? a + .5 * (t - ta) / wa : t > tb - wb ? b - .5 * (tb - t) / wb : a + .5; }
  }
  Fat(v, u) { const x = (((u % 1) + 1) % 1) * v.F.length, i = Math.floor(x); return v.F[i]; }
  touch(v, cycles = this.solo ? 6 : 12) { v.hand = this.tick + cycles * TICKS; this.act(.05); }
  /* how much is being played: it rises with every move of the hands and cools in some sixteen bars */
  act(x) { const n = this.tick; if (n - (this.actT ?? -99) < 4 && x < .1) return; this.actT = n; this.heat = Math.min(1, (this.heat || 0) + x); }
  /* LIVE. The player leads and the band answers, in phrases of eight bars: it leans in, holds its breath, falls on the one. What the hands touched is left alone */
  band(n, t) {
    const s = this.arc[this.si], rel = n - this.secStart, n0 = rel % TICKS, ph = Math.floor(rel / TICKS) % 4, V = this.V, R = this.R; this.heat = (this.heat || 0) * .9994; const hot = this.heat;
    if (n0 === 0) { s.e0 ??= s.e; s.e = Math.min(1, Math.max(.3, s.e0 + .42 * hot + [-.04, 0, .07, .14][ph])); this.master.gain.setTargetAtTime(.76 * (.58 + .44 * s.e), t, .4); }
    const free = V.filter(v => v.on && !v.held && !v.pin && v.hand < n && v.id !== 'drone' && v.id !== 'fx'), coming = this.jumpAt > n;
    if (n0 === 0 && ph === 0 && rel) { /* the one */
      this.fx(hot > .5 ? 'imp1' : this.pick(['mt6', 'imp1', 'sub0']), t, .3 + .3 * s.e); this.emit('phrase', hot);
      for (const v of this.shuf([...free]).slice(0, hot > .5 ? 2 : 1)) { if (R() < .4) this.sound(v, true); this.write(v); this.one(v, n); v.auto = n + 64; this.emit('auto', v); }
    } else if (n0 === 0 && ph === 2) this.emit('half', hot);
    if (n0 === 64 && ph % 2 && free.length && R() < .4 + this.chaos * .4) { const v = this.pick(free); if (v.id === 'synth') v.tiltT = this.pick([-6, -4, 2, 4, 6]); else if (v.id !== 'hat' && v.id !== 'pad') { v.tiltT = this.pick([1, 2, -1]); v.untilt = n + 32; } else { v.out = n + 32; v.on = 0; } v.auto = n + 32; }
    for (const v of V) { if (v.untilt && n >= v.untilt) { v.untilt = 0; if (!v.held) v.tiltT = 0; } if (v.out && n >= v.out) { v.out = 0; if (v.hand < n) v.on = 1; } }
    /* the breath before the one. Never over a held key */
    const end = coming ? this.jumpAt - n : ph === 3 ? TICKS - n0 : 0, busy = this.stut?.by === 'hand' || this.liftAll === true || Object.values(this.pf || {}).includes('hand');
    if (end === 32 && !busy) this.play('rsr0', t + 32 * this.tickDur - 2.6 > t ? t + 32 * this.tickDur - 2.6 : t, { g: .24 + .14 * s.e, bus: this.mus, hall: .2, off: Math.max(0, 2.6 - 32 * this.tickDur) });
    if (end === 16 && !busy && !this.stut && (coming || R() < .45 + hot * .4)) this.stutter(true, 'auto');
    if (end === 6 && !busy && (coming || hot > .45)) this.liftAll = 'auto';
    if (end === 1) { if (this.stut?.by === 'auto') this.stutter(false); if (this.liftAll === 'auto') this.liftAll = false; }
  }

  /* ------ sound ------ */
  play(id, t, { g = 1, rate = 1, pan = 0, dur = 0, lp = 0, lpEnd = 0, hp = 0, bus = this.drum, send = 0, hall = 0, att = .001, rel = .02, off = 0, q = .7, from = 0, rev = false } = {}) {
    let b = this.b[id]; if (!b) return; const N = this.kn(); g *= N.g; rate *= N.r; from *= N.r; if (dur) dur *= N.d; if (N.t < 1) lp = (lp || 2600) * N.t; else if (N.t > 1 && lp) lp = Math.min(16000, lp * N.t); if (N.t !== 1) { if (lpEnd) lpEnd = Math.min(lp, lpEnd * N.t); } if (N.s) { send += N.s * .45; hall += N.s * .5; } if (rev) b = this.reversed(id, b); const c = this.c, s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; if (from) { s.playbackRate.setValueAtTime(from, Math.max(t, c.currentTime)); s.playbackRate.setTargetAtTime(rate, Math.max(t, c.currentTime), .022); }
    const len = Math.min(dur || 99, (b.duration - off) / rate), a = c.createGain(); t = Math.max(t, c.currentTime);
    g *= b.norm || 1; rel = Math.min(rel, len * .5);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att); a.gain.setValueAtTime(g, t + Math.max(att, len - rel)); a.gain.linearRampToValueAtTime(0, t + len);
    let n = s; if (N.t > 1.02) { const f = c.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 900; f.gain.value = 9 * Math.log(N.t) / Math.log(6); n.connect(f); n = f; }
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(lp, t); if (lpEnd) f.frequency.exponentialRampToValueAtTime(lpEnd, t + len * .8); n.connect(f); n = f; }
    if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; n.connect(f); n = f; }
    const p = c.createStereoPanner(); p.pan.value = pan; n.connect(a).connect(p).connect(bus);
    if (send) { const x = c.createGain(); x.gain.value = send; p.connect(x).connect(this.plate); }
    if (hall) { const x = c.createGain(); x.gain.value = hall; p.connect(x).connect(this.hall); }
    s.start(t, off); s.stop(t + len + .01);
  }
  fx(id, t, g) { this.play(id, t, { g, bus: this.mus, hall: .3, lp: 5000 }); }
  /* the tail of the kick is tuned to the key */
  sub(t, g, rate, key = 1, len = .3) {
    const N = this.kn(); g *= N.g; rate *= N.r; len *= N.d; const c = this.c, o = c.createOscillator(), a = c.createGain(); t = Math.max(t, c.currentTime);
    o.frequency.setValueAtTime(150 * rate, t); o.frequency.exponentialRampToValueAtTime(48 * rate * key, t + .055); o.frequency.exponentialRampToValueAtTime(43.6 * rate * key, t + .3);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .002); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a).connect(this.drum); o.start(t); o.stop(t + len + .02);
  }
  /* modular patches, no samples: FM pair into a wavefolder and a low-pass gate */
  /* the bass that leads: short FM notes that slide from the one before, index falling from 2.8 to .4, a second harmonic for small speakers */
  fmBass(t, f, from, g, dur, open) {
    const N = this.kn(); f *= N.r; from *= N.r; g *= N.g; dur *= N.d; open *= Math.min(3, N.t);
    const c = this.c; t = Math.max(t, c.currentTime); const o = c.createOscillator(), h = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), hg = c.createGain(), a = c.createGain(), sh = c.createWaveShaper(), lp = c.createBiquadFilter();
    if (!this.tanh) { this.tanh = new Float32Array(1025); for (let i = 0; i < 1025; i++) this.tanh[i] = Math.tanh((i / 512 - 1) * 1.9); } sh.curve = this.tanh;
    for (const [x, k] of [[o, 1], [h, 2], [m, 1]]) { x.frequency.setValueAtTime((from || f) * k, t); x.frequency.setTargetAtTime(f * k, t, .025); }
    mg.gain.setValueAtTime(f * 2.8 * open, t); mg.gain.setTargetAtTime(f * .4, t, Math.min(.12, dur * .4)); m.connect(mg); mg.connect(o.frequency); hg.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 1500 * N.t; if (N.s) { const x = this.c.createGain(); x.gain.value = N.s * .5; lp.connect(x).connect(this.hall); }
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .003); a.gain.setValueAtTime(g, t + dur * .7); a.gain.linearRampToValueAtTime(0, t + dur); o.connect(a); h.connect(hg).connect(a); a.connect(sh).connect(lp).connect(this.mus); for (const x of [o, h, m]) { x.start(t); x.stop(t + dur + .02); }
  }
  /* detuned saws, dark, moving inside */
  reese(t, f, g, dur, pan, cut) {
    const N = this.kn(); f *= N.r; g *= N.g; dur *= N.d; cut = Math.max(180, cut * N.t);
    const c = this.c; t = Math.max(t, c.currentTime); const a = c.createGain(), lp = c.createBiquadFilter(), p = c.createStereoPanner(), H = c.createGain(); lp.type = 'lowpass'; lp.Q.value = 2.2; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(170, t + dur); p.pan.value = pan; H.gain.value = .3 + N.s * .5;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.001, t + dur); for (const d of [-9, 0, 11]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + .02); } lp.connect(a).connect(p).connect(this.mus); p.connect(H).connect(this.hall);
  }
  modular(kind, t, f, { g = 1, dur = .2, pan = 0, bus = this.mus, send = .1, hall = 0, amt = 1 }) {
    const N = this.kn(); f *= N.r; g *= N.g; dur *= N.d; amt *= Math.min(2.2, N.t); send += N.s * .45; hall += N.s * .5;
    const c = this.c; t = Math.max(t, c.currentTime); dur = Math.max(.05, dur);
    const P = { FOLD: [1, .0, 5.5, 'triangle'], FM: [1.414, 5, 1.2, 'sine'], BELOW: [.5, 3, 2.6, 'sine'], PING: [2.76, 2.2, 1, 'sine'], ACID: [1, 0, 1.6, 'sawtooth'] }[kind];
    const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), pre = c.createGain(), sh = c.createWaveShaper(), lpg = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner();
    if (!this.foldC) { this.foldC = new Float32Array(4097); for (let i = 0; i < 4097; i++) this.foldC[i] = Math.sin((i / 2048 - 1) * Math.PI * 3.2) * .8; }
    o.type = P[3]; o.frequency.setValueAtTime(f * (kind === 'ACID' ? .94 : 1), t); o.frequency.exponentialRampToValueAtTime(f, t + .03); m.frequency.value = f * P[0];
    mg.gain.setValueAtTime(f * P[1] * amt, t); mg.gain.exponentialRampToValueAtTime(Math.max(.01, f * .08), t + dur * .8); m.connect(mg).connect(o.frequency);
    pre.gain.setValueAtTime(Math.min(1, P[2] / 6 * amt), t); pre.gain.exponentialRampToValueAtTime(.09, t + dur); sh.curve = this.foldC; sh.oversample = '2x';
    lpg.type = 'lowpass'; lpg.Q.value = kind === 'ACID' ? 9 : 1.2; const top = kind === 'ACID' ? 2600 : 5200; lpg.frequency.setValueAtTime(Math.min(top, f * 14), t); lpg.frequency.exponentialRampToValueAtTime(Math.max(120, f * 1.2), t + dur * .9);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .003); a.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = pan;
    o.connect(pre).connect(sh).connect(lpg).connect(a).connect(p).connect(bus);
    if (send) { const x = c.createGain(); x.gain.value = send; p.connect(x).connect(this.plate); } if (hall) { const x = c.createGain(); x.gain.value = hall; p.connect(x).connect(this.hall); }
    o.start(t); m.start(t); o.stop(t + dur + .02); m.stop(t + dur + .02);
  }

  semis(deg) { const s = this.scale[1], n = s.length, o = Math.floor(deg / n); return s[deg - o * n] + 12 * o + this.root + this.shift(); }
  shift() { return this.prog ? this.prog[Math.floor(Math.max(0, this.tick - this.secStart) / (2 * TICKS)) % 4] : 0; }
  refold(t, back, len, n, ps, gs) { if (!this.fold) return; const sr = this.c.sampleRate; this.fold.port.postMessage({ t: Math.round(t * sr), src: Math.round((t - back) * sr), L: Math.round(len * sr), reps: n, ps, gs }); this.emit('fold', { t, d: len * n }); }
  voice(v, r, h, t, bend = 1) { this.vx = v; try { this.speak(v, r, h, t, bend); } finally { this.vx = null; } }
  speak(v, r, h, t, bend) {
    const R = this.R, d = this.tickDur, tl = v.tilt < 0 ? ROWS - 1 - r : r, fall = Math.pow(.72, tl), rr = .95 + .1 * R(), vel = h.g * rr, pit = (h.r || 1) * Math.pow(1.09, tl) * bend, k = h.n ?? h.k ?? 0, snd = v.kit[(h.i || 0) % 3] || v.snd, g = v.lv * vel * fall * (TRIM[v.id + ':' + snd] || 1), lfo = Math.sin(this.tick / 211 + v.i), dur = h.d ? Math.max(.012, h.d * d * .86) : 0, pan = h.pan || 0;
    switch (v.id) {
      case 'kick': this.play(snd, t, { g: g * .8, rate: pit, dur: dur ? Math.max(.03, dur) : 0, lp: h.q ? 4200 : 0 }); if (!h.q || h.d > 3) this.sub(t, v.lv * vel * fall * .62, pit, Math.pow(2, ((this.root + 18) % 12 - 6) / 12), dur ? Math.max(.06, dur) : .3);
        this.duck.gain.cancelScheduledValues(t); this.duck.gain.setValueAtTime(.30, t + .004); this.duck.gain.linearRampToValueAtTime(1, t + .15); break;
      case 'snare': this.play(snd, t, { g, rate: pit * (h.gh ? 1.14 : 1), send: h.gh ? .02 : h.q ? .04 : .12, dur: dur || (h.gh ? .06 : .3), pan: pan || (h.gh ? (k % 2 ? .35 : -.35) : 0), lp: 1100 + 3900 * h.g, rev: !h.d && !h.gh && k % 9 === 7 }); break;
      case 'hat': this.play(snd, t, { g, rate: pit * (1 + (k % 5) * .03), pan: pan || (h.dc ? -.7 + 1.4 * ((k * 3) % 11) / 10 : .15), dur: dur || (h.dc && k % 7 === 3 ? .15 : .045), hp: 700, lp: 2200 + 4600 * h.g }); break;
      case 'cut': {
        if (snd.startsWith('brk')) { const b = this.b[snd]; if (!b) break; const n = 32, sl = ((h.sl || 0) + (h.d && h.q % 4 === 3 ? h.q : 0)) % n, len = dur || Math.min(b.duration / n * (h.run || 1), d * 4 * (h.run || 1)); this.play(snd, t, { g: g * 1.15, rate: pit, off: Math.min(b.duration - .15, sl * b.duration / n), dur: len, pan, hp: 120, lp: 3800, send: .03, rel: .006, rev: !h.d && k % 5 === 4 }); break; }
        if (snd.startsWith('MOD_')) { this.modular(snd.slice(4), t, 73.42 * Math.pow(2, this.semis([7, 9, 4, 11, 0][k % 5]) / 12) * pit, { g: g * .4, dur: dur || d * [2, 5, 3, 9][k % 4], pan: pan || .6 * Math.sin(k * 2.4), bus: this.drum, send: .1 }); break; }
        this.play(snd, t, { g, rate: pit * [1, .75, 1.5, 1.12, .5][k % 5], pan: pan || .6 * Math.sin(k * 2.4), dur: dur || d * [2, 6, 3][k % 3], lp: 3200, send: k % 4 === 3 ? .16 : .03, rev: !h.d && k % 6 === 5 }); break; }
      case 'metal': this.play(snd, t, { g, rate: pit * Math.pow(2, (this.semis([0, 4, 2, 6, 1][k % 5]) - 17) / 12), pan: pan || -.5 * Math.sin(k * 1.9), dur: dur || [.09, .34, .16][k % 3], send: h.d ? .05 : .16, hall: .05, lp: 1900 + 700 * lfo }); break;
      case 'bass': {
        const deg = this.motif[k % this.motif.length] + (tl ? [0, 2, 4, 7][tl] : 0); let st = this.semis(deg); while (st > 9) st -= 12; const len = dur || Math.max(.05, Math.min(h.nx * [.45, .8, .3, 1][k % 4], 20) * d), o = [900, 1500, 2600, 700, 1900][k % 5] * (1.05 + .55 * lfo), rate = Math.pow(2, st / 12) * (h.r || 1) * bend, from = this.lastB && k % 3 !== 0 ? this.lastB : 0; this.lastB = rate;
        if (snd === 'MOD_FMB') { this.fmBass(t, 73.42 * rate, from ? 73.42 * from : 0, g * .42, Math.min(len, .5), .5 + .5 * lfo * lfo + (k % 3 === 0 ? .3 : 0)); break; }
        if (snd.startsWith('MOD_')) this.modular(snd.slice(4), t, 73.42 * rate, { g: g * .62, dur: len * 1.15, amt: .5 + o / 3000, send: .03 }); else this.play(snd, t, { g, rate, from, dur: len, lp: o * 1.6, lpEnd: 160, q: 3, bus: this.mus, att: .004, rel: .02 }); break; }
      case 'synth': {
        const st = this.semis(this.chord[r] + this.notes[k % this.notes.length]), len = dur || Math.max(.05, Math.min(h.nx, 30) * d * this.lens[k % this.lens.length]);
        if (snd === 'MOD_REESE') { this.reese(t, 73.42 * Math.pow(2, st / 12) * bend, g * .16, len, (r - 1.5) * .42, 700 + 500 * lfo); break; }
        if (snd.startsWith('MOD_')) { this.modular(snd.slice(4), t, 73.42 * Math.pow(2, st / 12) * bend, { g: g * .4 * (v.tilt ? 1.25 : .8), dur: len, pan: (r - 1.5) * .42, send: .2, hall: .22, amt: .8 }); break; }
        this.play(snd, t, { g: g * .62 * (v.tilt ? 1.25 : .8), rate: Math.pow(2, st / 12) * bend, pan: (r - 1.5) * .42, dur: len, lp: (1300 + 700 * lfo) * [1, .5, 1.4, .7][k % 4], lpEnd: 240, q: 1.5, bus: this.mus, send: .16, hall: .22, att: .004, rel: .05 }); break; }
      case 'pad': { if (tl > 2) break; const st = this.root + this.shift(), len = Math.min(h.nx * 1.12 * d, 9); this.play(snd, t, { g: g * [1, .5, .42][tl], rate: Math.pow(2, st / 12) * [1, 2, 1.4983][tl] * bend, dur: len, off: .3, att: Math.min(.5, len * .22), rel: len * .35, lp: 600 + 1000 * this.arc[this.si].e, lpEnd: 340, q: 1, pan: (tl - 1) * .3, bus: this.mus, hall: .45 }); break; }
      case 'fx': this.play(snd, t, { g, rate: pit * [1, .5, 1.5, .75][k % 4], dur: Math.min(3.6, h.nx * d * .8), att: .004, rel: .5, pan: .5 * Math.sin(k * 2.1), lp: 2800, lpEnd: 400, bus: this.mus, send: .12, hall: .3 }); break;
    }
  }
  /* the drone is the same idea in air: two copies, tuned D beats per cycle apart */
  startDrone(t) {
    const c = this.c, v = this.V[IX.drone], b = this.b[v.snd]; if (!b) return;
    if (this.dn) for (const n of this.dn) { n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.lv, t); n.g.gain.linearRampToValueAtTime(0, t + 2.2); n.s.stop(t + 2.3); }
    const base = Math.pow(2, this.root / 12), beat = Math.max(1, v.D) / this.cycleDur; this.beatHz = beat;
    this.dn = [0, 1].map(k => {
      const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.loop = true; s.loopStart = 1.5; s.loopEnd = b.duration - .8;
      s.playbackRate.value = base * (k ? 1 + beat / 73.42 : 1); p.pan.value = k ? .45 : -.45; const lv = .5 * (b.norm || 1) * (TRIM['drone:' + v.snd] || 1);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 1.6); s.connect(g).connect(p).connect(k ? this.dB : this.dA); s.start(t, 1.5); return { s, g, lv };
    });
    this.subO?.forEach(o => { o.g.gain.setTargetAtTime(0, t, .5); o.o.stop(t + 3); });
    this.shadow?.forEach(o => { o.g.gain.setTargetAtTime(0, t, .8); o.o.stop(t + 5); }); /* a minor second and a tritone breathing underneath */
    this.shadow = [[1.0595, .021], [1.4142, .013]].map(([k, w]) => { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'triangle'; o.frequency.value = 73.42 * base * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + 4); l.frequency.value = w; lg.gain.value = .02; l.connect(lg).connect(g.gain); o.connect(g).connect(this.dg); o.start(t); l.start(t); return { o, g }; });
    this.subO = [0, 1].map(k => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 36.71 * 2 * base + (k ? beat : 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + 1.5); o.connect(g).connect(k ? this.dB : this.dA); o.start(t); return { o, g }; });
  }


  /* ------ clock ------ */
  start(t) { this.nextT = t; this.tick = 0; this.startDrone(t); this.newDrone = false; this.map = [{ t, tick: 0 }]; this.refresh(0); for (const v of this.V) v.lift = v.on ? .62 : 0; this.running = true; }
  /* after a long stop (sleep, a cut in the sound) it goes on from now: it does not try to play what was missed */
  pump(until) { const now = this.c.currentTime; if (this.nextT < now - .25) { this.nextT = now + .06; this.map = [{ t: this.nextT, tick: this.tick }]; this.hits.length = 0; } while (this.nextT < until) this.step(); }
  step() {
    const t = this.nextT, n = this.tick, d = this.tickDur, V = this.V, n0 = n % TICKS; this.log.delete(n - 256);
    if (n && n0 === 0) { for (const v of V) { (v.H ||= new Float32Array(512)).set(v.F); v.cur = v.nxt; } this.tame(n / TICKS, 'cur'); for (const v of V) v.D = v.cur.length; if (!(n >= this.secEnd)) { this.emit('cycle', (n - this.secStart) / TICKS); this.compose(n / TICKS + 1); this.warpAll(); } }
    if (n >= this.secEnd || (this.jump && (this.jumpAt ? n >= this.jumpAt : n % 32 === 0))) {
      if (!this.solo && !this.jump) { this.secEnd += 4 * TICKS; this.compose(Math.floor(n / TICKS) + 1); this.warpAll(); }
      else { this.jump = false; this.jumpAt = 0; if (this.arc[this.si].e0 !== undefined) this.arc[this.si].e = this.arc[this.si].e0; let k = this.si + 1; if (k >= this.arc.length) { this.newArc(); k = 0; } if (this.arc[k].bpm !== this.bpm) { this.bpm = this.arc[k].bpm; this.newDrone = true; } this.enter(k, n, t); }
    }
    if (this.newDrone && n % 32 === 0) { this.newDrone = false; this.startDrone(t); }
    if (this.solo) this.autoplay(n, t); else this.band(n, t);
    for (const v of V) {
      if (Math.abs(v.sT - v.s) > 1e-5) { v.s += (v.sT - v.s) * (v.held ? .6 : .2); if (Math.abs(v.sT - v.s) < 2e-4) v.s = v.sT; this.warp(v); }
      v.tilt += (v.tiltT - v.tilt) * (v.held ? .6 : .2); if (Math.abs(v.tilt - v.tiltT) < .02) v.tilt = v.tiltT; const on = v.on && !this.liftAll ? 1 : 0; v.lift += (on - v.lift) * .22; if (Math.abs(on - v.lift) < .01) v.lift = on;
    }
    this.dB.gain.setTargetAtTime(V[IX.drone].lift, t, .03); this.dg.gain.setTargetAtTime((V[IX.drone].on ? (this.liftAll ? .75 : .85) : .12) * V[IX.drone].k.level ** 2, t, .2); this.df.frequency.setTargetAtTime(this.liftAll ? 260 : (500 + 1500 * this.arc[this.si].e) * Math.pow(6, V[IX.drone].k.tone * 2 - 1), t, .15);
    let ev = [];
    if (this.stut) {
      const s = this.stut, h = n - s.n0, len = h < 16 ? 8 : h < 32 ? 4 : 2; ev = (this.log.get(s.src + h % len) || []).map(e => ({ ...e, bend: Math.pow(1.012, h) })); if (!ev.length && h % len === 0) ev = (this.log.get(s.any) || []).map(e => ({ ...e, bend: Math.pow(1.012, h) })); for (const v of V) v.ps = v.s;
    } else {
      for (const v of V) {
        const ds = (v.s - v.ps) * TICKS; v.ps = v.s; if (v.lift < .5) continue; const lead = v.tilt < -.4 ? ROWS - 1 : 0, st = Math.round(Math.abs(v.tilt)); let c = 0;
        for (const h of v.cur) {
          const q = (((h.t + v.s * TICKS) % TICKS) + TICKS) % TICKS; let hit = q >= n0 && q < n0 + 1, fr = q - n0;
          if (!hit && ds && c < 3) { let a = q - ds - n0; a -= Math.round(a / TICKS) * TICKS; let b = q - n0; b -= Math.round(b / TICKS) * TICKS; if (Math.abs(a) < 40 && (a >= 0) !== (b >= 0)) { hit = true; fr = c * .3; } }
          if (!hit) continue; c++; v.count = (v.count || 0) + (h.q ? 0 : 1); const hh = { ...h, n: h.q ? v.count : v.count };
          ev.push({ v: v.i, r: lead, h: hh, fr }); if (st || v.id === 'synth') for (let j = 1; j < ROWS; j++) { const e = { v: v.i, r: Math.abs(lead - j), h: hh, fr }; if (!st) ev.push(e); else if (!h.d) this.late.push({ at: n + st * j, e }); }
        }
      }
      this.late = this.late.filter(l => { if (l.at > n) return true; if (l.at === n && V[l.e.v].lift >= .5) ev.push(l.e); return false; });
      /* FOLD */
      const e = this.arc[this.si].e; if (e > .5 && n0 % 8 === 0 && n0 && !this.gest[Math.floor(n / TICKS)]?.k?.match(/hole/) && !this.pf?.crush && n > (this.foldT || 0) && this.R() < .03 + this.chaos * .10) { this.foldT = n + 96; const f = this.pick([[1, 4], [.5, 6], [.5, 4], [.25, 8], [.25, 12], [.75, 4], [1 / 3, 6]]); this.refold(t, f[0] * 4 * d * this.pick([1, 1, 2]), f[0] * 4 * d, f[1], this.pick([0, 0, -.06, .05, -.03]), this.pick([1, .92, .85])); }
      this.log.set(n, ev); if (ev.length) this.lastAny = n;
    }
    for (const e of ev) { const v = V[e.v], at = t + (e.fr || 0) * d + .002; this.voice(v, e.r, e.h, at, e.bend); this.hits.push({ t: at, v: e.v, r: e.r, tick: n, g: e.h.g, ed: e.h.ed, q: e.h.q }); }
    this.tick++; this.nextT += d; this.map.push({ t: this.nextT, tick: this.tick }); if (this.map.length > 60) this.map.shift();
  }
  autoplay(n, t) {
    const V = this.V, R = this.R, s = this.arc[this.si], left = this.secEnd - n, nx = this.arc[(this.si + 1) % this.arc.length], rel = n - this.secStart, cy = Math.floor(rel / TICKS), ch = this.chaos;
    const free = V.filter(v => v.on && !v.held && !v.pin && v.hand < n && v.id !== 'drone' && v.id !== 'fx');
    if (rel && rel % TICKS === 0 && cy % 2 === 0) for (const v of free) { v.sT = Math.round(v.s); }
    /* one voice at a time is written again; the others hold the memory */
    if (rel && rel % TICKS === 64 && left > TICKS && free.length && R() < .35 + ch * .6) { const v = this.pick(free); if (R() < .5) this.sound(v, true); this.write(v); v.nxt = this.render(v, Math.floor(n / TICKS) + 1); v.auto = n + 64; this.emit('auto', v); }
    if (n % 32 === 0 && cy % 2 === 1 && left > 32 && free.length && R() < .25 + ch * .5) {
      const v = this.pick(free), m = R(); if (m < .5) v.sT = v.s + this.pick([-3, -1, 1, 2, 3, 5]) / 32; else if (v.id === 'synth') v.tiltT = this.pick([-8, -4, 0, 2, 4, 8]); else if (v.id !== 'hat' && v.id !== 'pad') { v.tiltT = this.pick([1, 1, 2, -1, 3]); v.untilt = n + this.pick([8, 16, 32]); } else { v.out = n + this.pick([16, 32]); v.on = 0; }
      v.auto = n + 32; this.emit('auto', v);
    }
    for (const v of V) { if (v.untilt && n >= v.untilt) { v.untilt = 0; if (!v.held) v.tiltT = 0; } if (v.out && n >= v.out) { v.out = 0; if (v.hand < n) v.on = 1; } }
    if (left === 64 && nx.e > s.e + .15 && R() < .5) this.perf('filter', true, 'auto', t); if (left === 24 && nx.e < s.e - .2) this.perf('space', true, 'auto', t);
    if (s.e > .7 && n % 64 === 48 && left > 64 && n > (this.foldT || 0) && R() < .12) { this.perf('crush', true, 'auto', t); this.uncrush = n + 16; } if (n === this.uncrush) this.perf('crush', false, 'auto', t);
    if (left === 32 && nx.e > .7 && !this.stut) this.play('rsr0', t + 32 * this.tickDur - 2.6, { g: .34, bus: this.mus, hall: .2 });
    if (left === 16 && nx.e >= s.e && !this.stut && R() < .4) this.stutter(true, 'auto'); if (left === 12 && nx.e > .8 && !this.stut) this.liftAll = 'auto';
    if (left <= 1) { this.perf('filter', false, 'auto', t); this.perf('space', false, 'auto', t); if (this.stut?.by === 'auto') this.stutter(false); if (this.liftAll === 'auto') this.liftAll = false; }
  }
  perf(id, on, by = 'hand', t = this.c.currentTime) {
    if (on && by === 'hand') this.act(.1);
    this.pf ||= {}; if (!on && by === 'auto' && this.pf[id] !== 'auto') return; this.pf[id] = on ? by : 0; const G = (p, v, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); };
    if (id === 'filter') { G(this.fxF.frequency, on ? 260 : 20000, on ? .35 : .05); G(this.fxF.Q, on ? 6 : .7, .2); }
    if (id === 'crush') { G(this.wet.gain, on ? .8 : 0, .008); G(this.dry.gain, on ? .3 : 1, .008); }
    if (id === 'space') { G(this.thr.gain, on ? .6 : 0, .03); G(this.dry.gain, on ? .4 : 1, .06); }
  }
  stutter(on, by = 'hand') { if (on && !this.stut) this.stut = { n0: this.tick, src: this.tick - 8, any: this.lastAny ?? 0, by }; else if (!on) this.stut = null; }
  lift(on) { if (on) this.act(.12); if (!on && this.liftAll) this.fx('mt6', this.nextT, .42); this.liftAll = on; }

  /* fractional tick heard right now */
  pos(now) {
    const m = this.map; if (!m) return 0; let i = m.length - 1; while (i > 0 && m[i].t > now) i--; const a = m[i], tk = a.tick + Math.max(0, now - a.t) / this.tickDur;
    if (this.stut) { const h = Math.max(0, tk - this.stut.n0), len = h < 16 ? 8 : h < 32 ? 4 : 2; return this.stut.src + h % len; } return tk;
  }
  on(f) { this.listeners.push(f); } emit(k, d) { this.listeners.forEach(f => f(k, d)); }
}

/* level match on the loudest 60 ms */
function levelOf(b) { const x = b.getChannelData(0), w = Math.min(x.length, Math.floor(b.sampleRate * .06)); let m = 1e-6; for (let i = 0; i < x.length; i += w) { let s = 0; const e = Math.min(x.length, i + w); for (let j = i; j < e; j++) s += x[j] * x[j]; m = Math.max(m, Math.sqrt(s / w)); } b.norm = Math.min(6, .26 / m); return b; }
/* decoded while the page is open, before anyone presses START. An offline context needs no gesture */
/* long, dark material is kept at 24 kHz: the master closes at 8.5 anyway, and it takes half the memory */
const DARK = /^(pad|tex|str|trem|gong|imp|rsr|sub|mt|brk|bass|braam|poly|mic[23]|fx4)/;
async function decodeBank(base, onp, rate = 48000) {
  const ids = [...new Set(Object.values(BANK).flat().filter(x => !x.startsWith('MOD_')))], out = {}, oc = new OfflineAudioContext(1, 1, rate), lo = new OfflineAudioContext(1, 1, 24000); let n = 0, next = 0;
  /* one packed file (id -> base64 mp3) or a folder of mp3 */
  let pack = null; if (base.endsWith('.json')) { const r = await fetch(base); if (!r.ok) throw new Error(base); pack = await r.json(); }
  const one = async () => { while (next < ids.length) { const id = ids[next++]; let ab;
    if (pack) { const q = atob(pack[id]), u = new Uint8Array(q.length); for (let i = 0; i < q.length; i++) u[i] = q.charCodeAt(i); ab = u.buffer; }
    else { const r = await fetch(`${base}${id}.mp3`); if (!r.ok) throw new Error(id); ab = await r.arrayBuffer(); }
    if (pack) pack[id] = null; const b = await (DARK.test(id) ? lo : oc).decodeAudioData(ab); levelOf(b); out[id] = b; onp?.(++n / ids.length); } };
  await Promise.all([one(), one(), one(), one()]); return out;
}
async function loadBank(ctx, base, onp, ready) {
  try { await ctx.audioWorklet.addModule(new URL('fold.js', document.querySelector('script[src*="engine.js"]').src).href); } catch (e) { console.warn('fold', e); }
  return ready && ctx.sampleRate === 48000 ? ready : decodeBank(base, onp, ctx.sampleRate);
}
if (typeof module !== 'undefined') module.exports = { Engine, DEF, BANK };
