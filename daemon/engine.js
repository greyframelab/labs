/* =====================================================================
   VØID_LOOM · DAEMON — motor v8
   Compone sin fin con un banco de sonidos reales: synths de Surge XT y
   orquesta/percusión de VSCO 2 CE (Versilian Studios). Cada sección se
   compone y renderiza por adelantado (OfflineAudioContext) con salas
   reales, igualado tonal a la ficha y limitador de máster; en directo
   se reproduce y se ve, pista a pista, qué está sonando.
   Tres mundos: NOISE · GLITCH (breakcore) · MONOLITH — abstracto, sin melodía.
   ===================================================================== */
'use strict';
const DAEMON = (() => {
const SR = 48000;
let seed = (Date.now() ^ 0x9E3779B9) >>> 0;
const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = a => a[Math.floor(R() * a.length)];
const rr = (a, b) => a + R() * (b - a);
const ri = (a, b) => Math.floor(rr(a, b + 1));
const shuffle = a => a.map(x => [R(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const lowNote = r => { let m = r; while (hz(m) >= 80) m -= 12; while (hz(m) < 40) m += 12; return m; };
const NOTE = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const euclid = (k, n, rot = 0) => Array.from({length: n}, (_, i) => ((i + rot) * k) % n < k);

let ac = null, G = null, EV = null, CUTS = [];   // CUTS: ventanas de silencio de la batería (cortes, dropouts)            // contexto activo, buses del render, eventos para la vista
const BANK = {list: [], byId: {}, buf: {}, peaks: {}, roots: [38, 44], ready: false};

/* ---------- utilidades ---------- */
function gN(v = 0) { const g = ac.createGain(); g.gain.value = v; return g; }
function bq(type, f, q = .7, gain = 0) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; }
function pan(p) { const s = ac.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p)); return s; }
function osc(type, f, t, stop) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, Math.max(0, t)); o.start(Math.max(0, t)); o.stop(stop); return o; }
function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
const curves = {};
function shaper(k) { if (!curves[k]) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } curves[k] = c; } const w = ac.createWaveShaper(); w.curve = curves[k]; w.oversample = '2x'; return w; }
function envAD(p, t, a, peak, d) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(0, t + a, d / 3.5); }

/* ---------- banco ---------- */
async function loadBank(base, ctx, onProgress) {
  const man = await (await fetch(base + 'bank.json')).json(); BANK.list = man.sounds; BANK.roots = man.roots;
  let done = 0; const q = [...man.sounds];
  async function worker() { while (q.length) { const s = q.shift(); const ab = await (await fetch(base + s.file)).arrayBuffer(); const b = await ctx.decodeAudioData(ab);
    BANK.byId[s.id] = s; BANK.buf[s.id] = b; BANK.peaks[s.id] = peaks(b); onProgress(++done, man.sounds.length); } }
  await Promise.all([worker(), worker(), worker(), worker()]); BANK.ready = true;
}
function peaks(b, n = 120) { const d = b.getChannelData(0), out = new Float32Array(n), w = Math.floor(d.length / n);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * w, e = j + w; j < e; j += 4) m = Math.max(m, Math.abs(d[j])); out[i] = m; } return out; }
const ids = (role, root) => BANK.list.filter(s => s.role === role && (root === undefined || s.root === root)).map(s => s.id);
/* familias (tipo de bombo, caja, hats…) y bases tonales ('bass7' para bass7_38 / bass7_44) */
const fams = (role, list) => BANK.list.filter(s => s.role === role && list.some(f => s.fam === f || (!s.fam && s.id.startsWith(f)))).map(s => s.id);
const bases = (role, re) => [...new Set(ids(role, 38).map(x => x.replace(/_38$/, '')))].filter(x => !re || re.test(x));
const NEEDS_SUB = id => /^(bdr|bk)\d/.test(id);
/* cada golpe distinto: micro-afinación, dinámica y brillo */
const kitLab = l => l.filter(Boolean).map(id => (BANK.byId[id] || BANK.byId[id + '_38'] || {label: id}).label.split(' · ').pop()).join(' / ');
function vary(o, amt = 1) { return Object.assign({}, o, {rate: (o.rate || 1) * (1 + amt * rr(-.035, .035)), gain: (o.gain ?? 1) * rr(1 - .18 * amt, 1), lp: o.lp || (R() < .2 * amt ? rr(2500, 9000) : undefined)}); }
function rootFor(pedal) { let best = BANK.roots[0], d = 99; for (const r of BANK.roots) { for (const o of [-12, 0, 12]) { const dd = Math.abs(pedal - (r + o)); if (dd < d) { d = dd; best = r; } } } return best; }
function rateFor(pedal, root) { let d = pedal - root; while (d > 6) d -= 12; while (d < -6) d += 12; return Math.pow(2, d / 12); }

/* reproducir un sonido del banco dentro del render; registra el evento para la vista */
function SP(id, t, o = {}) {
  const b = BANK.buf[id]; if (!b || t < 0) return;
  if (CUTS.length && G && o.bus === G.drums && CUTS.some(([a, z]) => t >= a - .002 && t < z)) return;
  const rate = o.rate || 1, gain = o.gain ?? 1, dur = Math.min(o.dur ?? b.duration / rate, (b.duration - (o.off || 0)) / rate);
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
  const g = gN(0), fi = o.fadeIn ?? .004, fo = Math.min(o.fadeOut ?? .03, dur * .5);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + fi); g.gain.setValueAtTime(gain, Math.max(t + fi, t + dur - fo)); g.gain.linearRampToValueAtTime(0, t + dur);
  let n = chain(s, g); if (o.lp) n = chain(n, bq('lowpass', o.lp, .7)); if (o.hp) n = chain(n, bq('highpass', o.hp, .7)); if (o.pan) n = chain(n, pan(o.pan));
  n.connect(o.bus || G.mix); if (o.send) { const sg = gN(o.sendAmt ?? .5); n.connect(sg); sg.connect(o.send); }
  s.start(t, o.off || 0, dur + .01);
  if (EV) { const m = BANK.byId[id]; EV.push({t, id, role: o.lane || m.role, label: o.label || m.label + (Math.abs(rate - 1) > .01 ? ` ×${rate.toFixed(2)}` : ''), dur, gain, rate, off: o.off || 0, lp: o.lp, hp: o.hp}); }
}
/* ---- golpes de escena: impactos, sub drops, risers y redobles (Freesound CC0) ---- */
const POOL = (role, fam) => BANK.list.filter(s => s.role === role && (!fam || s.fam === fam)).map(s => s.id);
function IMPACT(t, g = .8, o = {}) { const p = POOL('impact'); if (!p.length) return; SP(pick(p), t, Object.assign({gain: g, bus: G.cine, send: G.hall, sendAmt: .35, lane: 'impact'}, o)); duck(t, .9); }
function SUBDROP(t, g = .75) { const p = POOL('subdrop'); if (!p.length) return; SP(pick(p), t, {gain: g, lp: 700, lane: 'impact'}); }
function RISER(end, g = .5, maxd = 8) { const p = POOL('riser'); if (!p.length) return; const id = pick(p), m = BANK.byId[id], d = Math.min(m.dur, maxd, end);
  SP(id, end - d, {off: m.dur - d, dur: d, gain: g, fadeIn: Math.min(1.5, d * .4), fadeOut: .015, bus: G.cine, send: G.hall, sendAmt: .25, lane: 'fx'}); }
function ROLL(end, g = .55) { const p = POOL('roll'); if (!p.length) return; const id = pick(p), d = BANK.byId[id].dur; SP(id, Math.max(0, end - d), {gain: g, bus: G.cine, send: G.plate, sendAmt: .2, fadeOut: .01, lane: 'roll'}); }
/* entrada y salida de cada sección: la forma del set se nota en las costuras */
function SEAMS(s, len, bar, log) {
  if (s.dropIn) { IMPACT(0, .85); SUBDROP(0, .8); log(0, 'drop · impacto + sub'); }
  if (s.outro === 'riser') { RISER(len, .5); log(Math.max(0, len - 6), 'riser → ' + s.nextWorld); }
  if (s.outro === 'roll') { ROLL(len, .6); RISER(len, .35, 4); log(Math.max(0, len - 3), 'redoble → ' + s.nextWorld); }
  if (s.outro === 'cut') { CUTS.push([len - bar / 2, len + 1]); log(len - bar / 2, 'corte · silencio antes de ' + s.nextWorld); }
}

/* bombo sintético grave bajo el bombo de orquesta (peso y pegada) */
function sub(t, m, dur, vel = 1, slide = 0) {
  const f0 = hz(m), fs = f0 * Math.pow(2, slide / 12), o = ac.createOscillator(), g = gN(), sh = shaper(2.2), end = t + dur * 1.3 + .05;
  o.frequency.setValueAtTime(fs * 2.6, t); o.frequency.exponentialRampToValueAtTime(fs, t + .03); if (slide) o.frequency.exponentialRampToValueAtTime(f0, t + dur * .8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .0015); g.gain.setTargetAtTime(0, t + .01, dur * .42);
  const fin = gN(1); fin.gain.setValueAtTime(1, end - .04); fin.gain.linearRampToValueAtTime(0, end);
  chain(o, g, sh, fin, G.low); o.start(t); o.stop(end + .01); duck(t, vel);
}
/* break real troceado y re-secuenciado al tempo de la sección (16 trozos por compás del loop) */
function BREAK(id, t0, bars, sbar, opt = {}) {
  const m = BANK.byId[id]; if (!m) return; const lb = m.dur / (m.bars || 4); let rate = lb / sbar;
  while (rate > 1.5) rate /= 2; while (rate < .7) rate *= 2;
  const sl = lb / 16, st = sbar / 16, nb = m.bars || 4;
  for (let b = 0; b < bars; b++) for (let k = 0; k < 16; k++) {
    let i = ((b % nb) * 16 + k) % (nb * 16); const r = R();
    if (r < (opt.chaos || 0) * .25) i = ri(0, nb * 16 - 1); else if (r < (opt.chaos || 0) * .35 && k) i = (i - 1 + nb * 16) % (nb * 16);
    const rr2 = r > .97 ? rate * pick([.5, 1.5, 2]) : rate;
    SP(id, t0 + (b * 16 + k) * st, {off: i * sl, dur: st * .98, rate: rr2, gain: opt.gain || .5, lp: opt.lp, hp: opt.hp, bus: G.drums, fadeIn: .002, fadeOut: .006, lane: 'break', label: m.label + (opt.lp ? ' · filtrado' : '')});
  }
}
function duck(t, vel = 1) { const d = G.duck.gain; d.setTargetAtTime(1 - .38 * vel, t, .004); d.setTargetAtTime(1, t + .035, .13); }
/* bombo del kit: si el sample no tiene sub propio (bombo de orquesta, break), se refuerza con uno corto */
function KICK(id, t, gain, lo, ghost = false, o = {}) {
  SP(id, t, vary(Object.assign({gain, bus: G.drums, dur: /^bdr/.test(id) ? .8 : undefined, fadeOut: .25}, o), ghost ? 1.4 : 1));
  if (NEEDS_SUB(id) && !(o.rate > 1.3)) sub(t, lo, ghost ? .3 : .55, ghost ? .5 : .85); else duck(t, ghost ? .5 : .9);
}
function hat(t, vel = 1, d = .022, p = 0) {
  const g = gN(), bp = bq('bandpass', 6800, 1.1); envAD(g.gain, t, .0005, vel * .045, d);
  for (const f of [263, 400, 421, 530, 588, 845]) osc('square', f, t, t + d * 4 + .02).connect(bp);
  chain(bp, bq('highpass', 5000), g, pan(p), G.drums);
}

/* ---------- grafo de un render: buses, salas reales, igualado a la ficha ---------- */
function buildGraph(light = false) {
  const g = {};
  const out = gN(1), glue = ac.createDynamicsCompressor(); glue.threshold.value = -16; glue.ratio.value = 2; glue.attack.value = .02; glue.release.value = .2; glue.knee.value = 8;
  // igualado tonal medido contra los 7 mp3 de la ficha: menos barro en 200–400 Hz, presencia y aire arriba
  chain(out, bq('highpass', 24), bq('lowshelf', 60, .7, 2), bq('peaking', 200, .7, -4.5), bq('peaking', 420, .9, -3), bq('peaking', 1300, 1, 1.5), bq('highshelf', 2600, .7, 4.5), bq('highshelf', 6500, .7, 4), glue, ac.destination);
  const verb = (id, hp, lvl) => { if (light) return gN(0); const c = ac.createConvolver(); c.normalize = true; c.buffer = BANK.buf[id]; const i = gN(1); chain(i, bq('highpass', hp), c, gN(lvl), out); return i; };
  g.space = verb('ir_space', 220, .55); g.hall = verb('ir_hall', 160, .6); g.plate = verb('ir_plate', 300, .4);
  g.duck = gN(1); g.duck.connect(out);
  const dComp = ac.createDynamicsCompressor(); dComp.threshold.value = -18; dComp.ratio.value = 3; dComp.attack.value = .006; dComp.release.value = .12;
  g.drums = gN(1.1); chain(g.drums, dComp, out); g.drums.connect(g.plate);
  const par = gN(1); g.drums.connect(par); chain(par, bq('highpass', 180), shaper(3), gN(.18), out);
  g.low = gN(.42); chain(g.low, shaper(1.3), out);
  g.mix = gN(1); g.mix.connect(g.duck);                         // sostenidos: pads, cuerdas, bajos de Surge… respiran con el bombo
  g.cine = gN(.9); g.cine.connect(out);
  return g;
}

/* =====================================================================
   COMPOSITORES — abstractos: lo tonal es masa armónica, sin melodía
   ===================================================================== */
const COLS = ['m', 'five', 'b2', 'sus'];
const padIds = (root, col) => BANK.list.filter(s => s.role === 'pad' && s.root === root && s.id.includes(col + '_')).map(s => s.id);
function stepDur(s) { return 60 / s.bpm / 4; }
function secLen(s) { return s.bars * s.steps * stepDur(s); }

const COMPOSE = {
  /* ---------------- MONOLITH ---------------- */
  monolith(s, log) {
    const st = stepDur(s), bar = s.steps * st, root = rootFor(s.root), rate = rateFor(s.root, root), lo = lowNote(s.root);
    const at = (b, k = 0) => b * bar + k * st;
    const pal = s.pal; // instrumentos de esta sección
    // capas por compás: el arreglo respira por entradas y salidas
    const on = (lay, b) => pal.lay[lay] && pal.lay[lay].has(b);
    for (let b = 0; b < s.bars; b += 2) {
      const col = pal.cols[(b / 2) % pal.cols.length], d = 2 * bar + 1.5, deg = pal.bassMove[(b / 2) % pal.bassMove.length];
      if (on('pad', b)) SP(`${pal.pads[(b / 2) % pal.pads.length]}_${root}`, at(b), {rate, dur: d, gain: .5, fadeIn: b ? .4 : 1.5, fadeOut: 1.2, send: G.space, sendAmt: .35});
      if (on('strings', b)) SP(`str${['m', 'five', 'b2'].includes(col) ? col : pal.strCol}_${root}`, at(b), {rate, dur: d, gain: .55, fadeIn: .6, fadeOut: 1.2, send: G.space, sendAmt: .5});
      if (on('bass', b)) SP(`${pal.bass}_${root}`, at(b), {rate: rate * Math.pow(2, deg / 12), dur: 2 * bar - .05, gain: .5, fadeIn: .01, fadeOut: .2, lp: 2400});
      if (on('seq', b)) SP(`${pal.seq}_${root}`, at(b), {rate, dur: Math.min(d, 9), gain: .3, fadeIn: .3, fadeOut: .8, pan: rr(-.3, .3), send: G.space, sendAmt: .25});
      if (on('poly', b)) SP(`${pal.polySyn}_${root}`, at(b), {rate, dur: Math.min(d, 7), gain: .22, fadeIn: .2, fadeOut: 1, send: G.space, sendAmt: .4});
      if (on('brass', b)) { SP(`${pick(pal.brass)}_${root}`, at(b), {rate, gain: .45, send: G.space, sendAmt: .4}); log(at(b), 'braam'); }
      if (on('texture', b)) SP(pick(pal.tex), at(b), {rate: pick([.5, 1]), dur: d, gain: .25, fadeIn: 1, fadeOut: 1.5, pan: rr(-.5, .5), send: G.hall, sendAmt: .4, bus: G.cine});
    }
    if (s.impact) { SP(pick(ids('gong')), 0, {gain: .6, send: G.hall, bus: G.cine}); SP(pick(ids('timp')), 0, {gain: .9, bus: G.cine, send: G.hall}); SP(pick(pal.boom), 0, {gain: 1, bus: G.drums}); sub(0, lo, 1.6, .9, 7); log(0, 'impact · ' + BANK.byId[pal.boom[0]].label); }
    if (s.part === 'breakdown') {
      const mt = POOL('metal', 'fs').length ? POOL('metal', 'fs') : ids('metal');
      for (let b = 1; b < s.bars; b += pick([1, 2])) SP(pick(mt), at(b, pick([0, 6, 10, 12])), {rate: pick([.5, .7, 1]), gain: .42, pan: rr(-.6, .6), bus: G.cine, send: G.hall, sendAmt: .65});
      if (R() < .7) for (let b = s.bars - 2, k = 0; k < 2 * s.steps; k++) if (k % pick([2, 2, 3]) === 0) SP(pick(pal.taikos), at(b) + k * st, {gain: .1 + .5 * k / (2 * s.steps), pan: Math.sin(k) * .5, bus: G.cine, send: G.hall, sendAmt: .4});
      SEAMS(s, s.bars * bar, bar, log); log(0, 'breakdown · sin batería · metales en sala'); return;
    }
    if (s.part === 'intro') {
      for (let k = 0; k < s.bars * s.steps; k++) if (k % 3 === 0) SP(pick(pal.taikos), k * st, {gain: .2 + .6 * k / (s.bars * s.steps), pan: Math.sin(k) * .6, bus: G.cine, send: G.hall, sendAmt: .5});
      SP('troll0', Math.max(0, at(s.bars) - 9), {gain: .9, fadeIn: 6, bus: G.cine, send: G.hall}); log(0, `intro · taikos ${3}:16 → timpani roll`); return;
    }
    const K = pal.kicks;
    log(0, `kit · ${kitLab([...pal.kick, pal.kGhost, ...pal.snare, pal.hat])} · ${kitLab(pal.pads)}`);
    for (let b = 0; b < s.bars; b++) {
      const deg = pal.bassMove[Math.floor(b / 2) % pal.bassMove.length], fill = b % 8 === 7;
      if (on('drums', b) && b % 8 === 5 && R() < .55) { KICK(pick(pal.kick), at(b), .85, lo); SP(pick(POOL('metal', 'fs').length ? POOL('metal', 'fs') : ids('metal')), at(b, 8), {rate: pick([.7, 1]), gain: .45, bus: G.cine, send: G.hall, sendAmt: .5}); log(at(b), 'dropout · un golpe y metal'); continue; }
      if (on('drums', b) && b % 4 === 3 && R() < .5) SP(pick(POOL('metal', 'fs').length ? POOL('metal', 'fs') : ids('metal')), at(b, 12), {rate: pick([1, .85]), gain: .3, pan: rr(-.5, .5), bus: G.cine, send: G.plate, sendAmt: .4});
      if (on('drums', b)) {
        for (const k of K[b % K.length]) { if (fill && k >= 8) continue; const g = k === 0 || k === 10 && K[b % K.length].length < 3; KICK(g ? pick(pal.kick) : pal.kGhost, at(b, k), g ? .85 : .55, lo + (k ? deg : 0), !g); }
        SP(pick(pal.snare), at(b, 8), vary({gain: .62, bus: G.drums})); if (R() < .6) SP(pick(pal.taikos), at(b, 8), vary({gain: .3, bus: G.drums}));
        if (b % 2) SP(pal.snGhost, at(b, pal.snGhost === 's_rev' ? 7 : 14) - (pal.snGhost === 's_rev' ? .5 - st : 0), vary({gain: .3, pan: -.3, bus: G.drums}, 1.3));
        for (let k = 0; k < s.steps; k++) if ((b * s.steps + k) % pal.polyCycle === 0) SP(pick(pal.taikos), at(b, k), {gain: rr(.3, .55), pan: Math.sin(k * 1.7 + b) * .6, bus: G.cine, send: G.hall, sendAmt: .3});
        if (fill) { for (let j = 0; j < 8; j++) SP(pick(pal.taikos), at(b, 8 + j), {gain: .35 + .08 * j, pan: (-1) ** j * .5, bus: G.cine, send: G.hall, sendAmt: .35}); log(at(b), 'fill taikos'); }
        if (b % 4 === 0) SP(pick(ids('timp')), at(b), {gain: .55, bus: G.cine, send: G.hall, sendAmt: .4});
      }
      if (on('hats', b)) for (let k = 0; k < s.steps; k++) if (pal.hats[(k + b) % 16]) { const acc = k % 4 === 2, id = acc && pal.hatOpen ? pal.hatOpen : pal.hat;
        SP(id, at(b, k) + (k % 2 ? pal.swing : 0), vary({gain: (acc ? .32 : .2) * rr(.7, 1), pan: .3 * Math.sin(k + b), bus: G.drums}, 1.2)); }
      if (pal.brk && on('drums', b) && b % 2 === 0 && b + 2 <= s.bars) BREAK(pal.brk, at(b), 2, bar * 2, {gain: .32, lp: 1400});
      if (on('metal', b) && b % 2) SP(pick(ids('metal')), at(b, pick([6, 11, 14])), {rate: pick([1, .5, 1.5]), gain: .3, pan: rr(-.7, .7), bus: G.cine, send: G.plate});
    }
    SEAMS(s, s.bars * bar, bar, log);
  },
  /* ---------------- GLITCH / BREAKCORE ---------------- */
  glitch(s, log) {
    const st = stepDur(s), bar = s.steps * st, root = rootFor(s.root), rate = rateFor(s.root, root), lo = lowNote(s.root), pal = s.pal;
    const at = (b, k = 0) => b * bar + k * st;
    const A = pick(['K.HSK.KS.HK.S.KS', 'K..SK.K.S..KS.SH', 'K.KS..KHS.K..S.K', 'KH.S.KK.SH.K.S.S', 'K.SKK..S.K.SK..S', 'K..K..S.K.K..S.H']);
    const mut = p => { const a = p.split(''); for (let j = 0; j < 3; j++) { const i = ri(1, 15), k = ri(1, 15); [a[i], a[k]] = [a[k], a[i]]; } return a.join(''); };
    const HALF = pick(['K.......S.......', 'K.....K.S.......', 'K..K....S...K...']);
    const forms = {A, Ap: mut(A), App: mut(mut(A)), B: R() < .5 ? HALF : mut(pick(['K.HSK.KS.HK.S.KS', 'K.KS..KHS.K..S.K']))};
    const form = pick(['A Ap B App', 'A A B Ap', 'A Ap A B', 'A B Ap B', 'A Ap App B']).split(' ');
    const patAt = b => forms[form[Math.floor(b / 4) % form.length]];
    const micro = POOL('fx', 'micro');
    for (let b = 0; b < s.bars; b++) if (b >= pal.calmBars && R() < .14 * s.chaos) { const k0 = ri(2, 13), n = pick([1, 2, 3]); CUTS.push([at(b, k0), at(b, k0 + n)]); if (micro.length) SP(pick(micro), at(b, k0), {gain: .35, rate: pick([1, 1.5, .7]), pan: rr(-.7, .7), bus: G.cine}); }
    log(0, `forma ${form.join(' ')}${forms.B === HALF ? ' · B a medio tiempo' : ''}`);
    const voice = (c, t, gain = 1, o = {}) => { if (c === 'K') KICK(pick(pal.bk), t, .9 * gain, lo, gain < .8, o);
      else if (c === 'S') SP(pick(pal.sn), t, vary(Object.assign({gain: .8 * gain, bus: G.drums}, o)));
      else if (c === 'H') SP(pal.hat, t, vary(Object.assign({gain: .3 * gain, bus: G.drums}, o), 1.3));
      else if (c === 'P' && pal.perc) SP(pick(pal.perc), t, vary(Object.assign({gain: .4 * gain, pan: rr(-.5, .5), bus: G.drums}, o), 1.3)); };
    for (let b = 0; b < s.bars; b += 2) {
      const deg = pick([0, 0, 1, -2]);
      SP(`${pal.bass}_${root}`, at(b), {rate: rate * Math.pow(2, deg / 12), dur: 2 * bar - .05, gain: .5, lp: 2600});
      if (pal.under === 'trem') SP(`trem_${root}`, at(b), {rate, dur: 2 * bar + .8, gain: .35, fadeIn: .2, fadeOut: .8, send: G.space, sendAmt: .3});
      else if (pal.under === 'seq') SP(`${pal.seq}_${root}`, at(b), {rate, dur: Math.min(2 * bar + .5, 9), gain: .3, fadeIn: .1, fadeOut: .5});
      else SP(pick(pal.tex), at(b), {rate: .5, dur: 2 * bar + 1, gain: .25, fadeIn: .3, fadeOut: 1, bus: G.cine, send: G.hall});
    }
    let ops = 0;
    for (let b = 0; b < s.bars; b++) for (let k = 0; k < s.steps; k++) {
      const pat = patAt(b), t = at(b, k), r = R(), calm = b < pal.calmBars; let c = pat[k % 16];
      if (!calm && pat !== HALF && r < .3 * s.chaos) c = pat[pick(pal.hot)];
      if (micro.length && c === '.' && R() < .1 * s.chaos) for (let j = 0; j < 3; j++) SP(pick(micro), t + j * st / 3, {gain: .22, rate: 1 + .2 * j, dur: st / 3, bus: G.drums, pan: rr(-.6, .6)});
      if (calm || r > .32 * s.chaos) { voice(c, t); if (c === '.') voice(pal.perc && R() < .18 ? 'P' : 'H', t, .4); continue; }
      ops++;
      if (r < .08 * s.chaos) { const n = pick([4, 8]), up = R() < .5, cc = c === '.' ? 'S' : c; for (let j = 0; j < n; j++) voice(cc, t + j * st / (n / 2), .5 + .5 * j / n, {rate: up ? 1 + .07 * j : Math.max(.5, 1.3 - .06 * j), dur: st / (n / 2) * .95}); }
      else if (r < .15 * s.chaos) voice(c === '.' ? 'S' : c, t, 1, {rate: pick([.5, .7]), dur: st * .9});
      else if (r < .22 * s.chaos) voice(c === '.' ? 'K' : c, t, 1, {rate: pick([1.5, 2]), dur: st * .5});
      else if (r < .28 * s.chaos) voice(c === '.' ? 'S' : c, t, 1, {dur: st * rr(.2, .4)});
      if (R() < .1 * s.chaos) SP(pick(ids('metal')), t + st / 2, {rate: pick([1, 1.5, 2]), gain: .25, pan: rr(-.7, .7), dur: .25, bus: G.cine, send: G.plate});
    }
    if (pal.brk) { BREAK(pal.brk, 0, s.bars - (s.endStutter ? 1 : 0), bar, {chaos: s.chaos, gain: .55, hp: pal.brkHp}); log(0, `break real · ${BANK.byId[pal.brk].label.split(' · ').pop()}`); }
    for (let b = 1; b < s.bars; b += 2) if (R() < .5) SP(pick(fams('fx', ['fs']).filter(x => BANK.byId[x].dur < 7)), at(b, pick([0, 8, 12])), {gain: .3, pan: rr(-.8, .8), dur: rr(.3, 1.6), fadeOut: .1, bus: G.cine, send: G.plate, sendAmt: .3});
    if (s.endStutter && R() < .6) { const rz = pick(['fx5', 'fx6']), d = BANK.byId[rz] ? BANK.byId[rz].dur : 0; if (d) SP(rz, Math.max(0, secLen(s) - d), {gain: .45, bus: G.cine, send: G.hall}); }
    if (s.endStutter) { const b = s.bars - 1; for (let j = 0, tt = at(b); j < 24; j++) { SP(pick(pal.sn), tt, {gain: .25 + .6 * j / 24, dur: .2, bus: G.drums}); tt += st * (1 - .7 * j / 24); } log(at(b), 'stutter → ' + s.nextWorld); }
    if (!s.endStutter) SEAMS(s, secLen(s), bar, log); else if (s.dropIn) { IMPACT(0, .85); SUBDROP(0, .8); }
    log(0, `kit · ${kitLab([...pal.bk, ...pal.sn, pal.hat])}`);
    log(0, `break ${s.bpm} BPM · ${s.steps}/16 · caos ${s.chaos.toFixed(2)} · ${ops} ediciones`);
  },
  /* ---------------- NOISE / DRONES ---------------- */
  noise(s, log) {
    const len = secLen(s), root = rootFor(s.root), rate = rateFor(s.root, root), lo = lowNote(s.root), pal = s.pal;
    const tex = shuffle(pal.tex).slice(0, ri(2, 4));
    tex.forEach((id, i) => { const a = rr(0, len * .25); SP(id, a, {rate: pick([.5, .5, 1, .25]), dur: len - a + 1, gain: .35, fadeIn: rr(2, 5), fadeOut: 3, pan: rr(-.7, .7), bus: G.cine, send: G.hall, sendAmt: .5}); });
    SP(`trem_${root}`, 0, {rate: rate * .5, dur: len + 1, gain: .35, fadeIn: 4, fadeOut: 3, send: G.hall, sendAmt: .5});
    const ps = padIds(root, 'b2'); if (ps.length && R() < .7) SP(pick(ps), rr(0, len * .3), {rate: rate * .5, dur: len * .7, gain: .35, fadeIn: 4, fadeOut: 3, send: G.hall});
    for (let t = rr(0, 3), k = 0; t < len - 3 && k < 3; t += rr(5, 10), k++) SP(pick(ids('gong')), t, {rate: pick([.25, .5]), gain: .45, bus: G.cine, send: G.hall, sendAmt: .5});
    for (let k = 0, n = ri(3, 8); k < n; k++) SP(pick(ids('texture').filter(x => x.startsWith('grind'))), rr(1, len - 2), {rate: pick([.5, .7, .35]), gain: .3, pan: rr(-.8, .8), bus: G.cine, send: G.hall});
    if (R() < .5) SP(pick(['fx3', 'fx4', 'fx1']), rr(2, len * .6), {gain: .25, rate: pick([.5, .7]), pan: rr(-.6, .6), bus: G.cine, send: G.hall, sendAmt: .5});
    for (let t = rr(3, 6); t < len - 2; t += rr(4, 8)) { const id = pick(pal.kick); SP(id, t, vary({gain: .55 * (.6 + s.heat * .5), bus: G.drums, send: G.hall, sendAmt: .25, rate: pick([1, .85, .7])})); if (NEEDS_SUB(id)) sub(t, lo, 1.2, .4 + .3 * s.heat, pick([0, 4, 7])); else duck(t, .5); }
    if (s.heat > .45) for (let k = 0, n = ri(1, 2); k < n; k++) IMPACT(rr(3, len - 4), .45, {rate: pick([.5, .7]), send: G.hall, sendAmt: .8});
    if (s.endRiser) { SP('troll0', Math.max(0, len - 9), {gain: .95, fadeIn: 6, bus: G.cine, send: G.hall}); log(len - 9, 'timpani roll → ' + s.nextWorld); RISER(len, .4); }
    else SEAMS(s, len, 4 * stepDur(s) * 16, log);
    if (s.dropIn && s.endRiser) { IMPACT(0, .6); SUBDROP(0, .6); }
    log(0, `masa · ${tex.length} texturas · calor ${s.heat.toFixed(2)}`);
  },
};

/* =====================================================================
   DIRECTOR — paletas de instrumentos muy variadas por sección, sin fin
   ===================================================================== */
const WORDS = ['BR3ACH','H0LD','SPL1CE','DR1FT','N0D3','KERN3L','GH0ST','V01D','CRYPT','R00T','SH4RD','PULS3','D43M0N','N3XUS','STAT1C','F0RK','ZER0','H4SH','S1GNAL','V3CT0R','0VERR1DE','TH4W','SC0RCH','4SH','W1RE','BL4CK1CE'];
const PEDALS = [37, 38, 39, 41, 43, 44, 46];
const D = {world: null, arc: [], pedal: pick(PEDALS), force: null, count: 0, ph: rr(0, 6.28), E: .3, nextE: null, lastOutro: null};
const energyStep = () => { D.ph += rr(.45, .9); return Math.max(0, Math.min(1, .52 + .42 * Math.sin(D.ph) + rr(-.12, .12))); };
const worldFor = (E, not) => { const w = E < .3 ? ['noise', 'noise', 'monolith'] : E > .72 ? ['glitch', 'monolith', 'glitch'] : ['glitch', 'monolith', 'noise']; const c = w.filter(x => x !== not); return pick(c.length ? c : w); };
const cipher = bpm => `${String.fromCharCode(65 + Math.floor(R() * 26))}${pick('XKZRNV')}-${pick('0123456789ABCDEF')} 0X${Math.round(bpm).toString(16).toUpperCase()} · ${pick(WORDS)}`;
function planWorld(w) {
  if (w === 'monolith') { const a = ['intro', 'groove', R() < .6 ? 'peak' : 'groove']; if (R() < .4) a.push('groove'); return a.map(p => ({world: w, part: p})); }
  if (w === 'glitch') return Array.from({length: ri(1, 3)}, (_, i) => ({world: w, part: i ? 'mutate' : 'enter'}));
  return Array.from({length: ri(1, 2)}, (_, i) => ({world: w, part: i ? 'deep' : 'enter'}));
}
function layers(bars, part) { // entradas y salidas por compás
  const all = ['drums', 'bass', 'pad', 'strings', 'hats', 'brass', 'seq', 'poly', 'texture', 'metal'], L = {};
  const pool = shuffle(all.slice(3)).slice(0, ri(3, 6)); const act = new Set(['drums', 'bass', 'pad', ...pool]);
  for (const l of all) { L[l] = new Set(); if (!act.has(l)) continue;
    const enter = l === 'drums' || l === 'bass' ? 0 : ri(0, Math.floor(bars / 2)) & ~1; const gap = part === 'peak' ? -1 : (R() < .5 ? ri(Math.floor(bars / 2), bars - 2) & ~1 : -1);
    for (let b = enter; b < bars; b++) if (!(gap >= 0 && b >= gap && b < gap + 2 && l !== 'pad' && l !== 'texture')) L[l].add(b); }
  if (part === 'peak') { L.brass = new Set([0, 4, 8].filter(b => b < bars)); }
  return L;
}
function nextSpec() {
  if (D.force) { D.arc = planWorld(D.force); D.force = null; }
  if (D.nextE === null) D.nextE = energyStep();
  if (!D.arc.length) D.arc = planWorld(D.count === 0 ? 'noise' : worldFor(D.nextE, D.world));
  const p = D.arc.shift(), w = p.world, changed = w !== D.world;
  const E = D.nextE; D.nextE = energyStep();
  if (!D.arc.length) D.arc = planWorld(worldFor(D.nextE, w));
  if (changed || R() < .25) D.pedal = pick(PEDALS);
  const leaving = D.arc[0].world !== w, root = rootFor(D.pedal);
  const s = {world: w, part: p.part, root: D.pedal, id: ++D.count, nextWorld: D.arc[0].world, energy: E};
  const rising = D.nextE > E + .06 || leaving && D.arc[0].world !== 'noise';
  s.outro = rising ? pick(['riser', 'roll', 'riser', 'cut']) : pick(['cut', 'riser', 'none', 'none']);
  s.dropIn = D.count > 1 && E > .45 && ['riser', 'roll', 'cut'].includes(D.lastOutro); D.lastOutro = s.outro;
  if (w === 'monolith' && p.part !== 'intro') s.part = p.part = E < .32 ? 'breakdown' : E > .76 ? 'peak' : p.part;
  const bk = pick(bases('bass')), taikos = shuffle(ids('taiko').filter(x => !x.startsWith('p_'))).slice(0, ri(2, 4)), one = (role, list) => pick(fams(role, list));
  const tex = shuffle(ids('texture').filter(x => x.startsWith('tex'))).slice(0, ri(3, 5));
  if (w === 'monolith') {
    Object.assign(s, {bpm: pick([86, 92, 108, 112, 117]), steps: 16, bars: p.part === 'intro' ? pick([4, 6]) : pick([8, 8, 12]), impact: p.part !== 'intro' && (changed || p.part === 'peak')});
    if (p.part === 'groove' && leaving) s.bars = 8;
    const km = shuffle(fams('kick', ['orch', 'taiko', 'room', 'drk', 'punch', '808', 'fm', 'dist', 'bdr', 'hard', 'dm'])), hopen = R() < .5;
    s.pal = {bass: bk, pads: shuffle(bases('pad')).slice(0, ri(1, 3)), strCol: pick(['m', 'five', 'b2']), seq: pick(bases('seq')), polySyn: pick(bases('poly')), brass: shuffle(bases('brass')).slice(0, ri(1, 2)),
      kGhost: one('kick', ['tight', 'muted', 'fm', 'click', 'crush', 'drk']), snGhost: one('snare', ['snrs', 'rev', 'fm', 'gate']), hat: one('hat', ['909', 'fm', 'metal', 'tamb', 'crush', 'fmlo']), hatOpen: hopen ? one('hat', ['909o', 'tamb']) : null,
      boom: [one('kick', ['boom', 'orch', 'dist', 'bdr'])], brk: R() < .45 ? pick(ids('break')) : null,
      cols: shuffle(COLS).slice(0, ri(1, 3)), bassMove: pick([[0], [0, -2], [0, 1], [0, -2, 1, 0], [0, 5, 3, 0]]), taikos, tex, kick: km.slice(0, ri(1, 2)),
      snare: shuffle(fams('snare', ['snr0', 'snr1', 'snr2', 'snr3', 'march', 'fat', 'metal', 'clap', 'gate', 'drs', 'fmlo', 'crush', 'dm'])).slice(0, ri(1, 2)), polyCycle: pick([3, 5, 7]), hats: euclid(pick([7, 9, 11, 13]), 16, ri(0, 15)), swing: rr(0, .015),
      kicks: shuffle([[0, 7, 10], [0, 3, 10, 11], [0, 6, 9, 14], [0, 2, 10, 13], [0, 10], [0, 5, 7, 12]]).slice(0, 4)};
    s.pal.lay = layers(s.bars, p.part);
    if (p.part === 'breakdown') { s.pal.lay.drums = new Set(); s.pal.lay.hats = new Set(); s.impact = false; s.bars = pick([6, 8]); s.pal.lay = Object.assign(layers(s.bars, 'groove'), {drums: new Set(), hats: new Set(), bass: new Set()}); }
  }
  if (w === 'glitch') { Object.assign(s, {bpm: pick([168, 174, 180, 186, 190]), steps: pick([16, 16, 14]), bars: pick([12, 16, 16]), chaos: Math.max(.35, Math.min(1, .3 + .75 * E + rr(-.1, .1))), endStutter: leaving && R() < .5});
    s.pal = {bass: bk, under: pick(['trem', 'seq', 'tex']), seq: pick(bases('seq')), tex, bk: shuffle(fams('kick', ['bk', 'tight', 'crush', 'click', 'punch', 'hard', 'fm', 'muted', 'drk', 'dm'])).slice(0, ri(1, 3)),
      sn: shuffle(fams('snare', ['sn1', 'fm', 'crush', 'gate', 'clap', 'drs', 'metal', 'snr', 'dm'])).slice(0, ri(1, 3)), hat: one('hat', ['fm', 'crush', '909', 'metal', 'fmlo', 'dm']),
      brk: R() < .7 ? pick(ids('break')) : null, brkHp: R() < .5 ? 160 : undefined, perc: R() < .6 ? shuffle(ids('taiko').filter(x => x.startsWith('p_'))).slice(0, 2) : null, hot: [0, 3, 4, 7, 12, 15], calmBars: pick([0, 2, 2])}; }
  if (w === 'noise') { Object.assign(s, {bpm: 60, steps: 16, bars: pick([5, 6, 8]), heat: Math.max(.15, Math.min(1, E + rr(-.15, .2))), endRiser: leaving && R() < .5}); s.pal = {tex, kick: shuffle(fams('kick', ['boom', 'dist', 'orch', '808', 'taiko', 'bdr', 'dm'])).slice(0, 2)}; }
  s.name = cipher(s.bpm); s.seed = (R() * 4294967296) >>> 0; D.world = w; return s;
}

/* limitador con anticipación sobre el buffer (máster de estudio) */
function limitBuffer(buf, ceil) {
  const n = buf.length, L = buf.getChannelData(0), Rr = buf.getChannelData(1), W = 256, nb = Math.ceil(n / W), gb = new Float32Array(nb);
  for (let b = 0; b < nb; b++) { let pk = 0; for (let i = b * W, e = Math.min(n, i + W); i < e; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); gb[b] = pk > ceil ? ceil / pk : 1; }
  const gm = new Float32Array(nb); for (let b = 0; b < nb; b++) { let m = 1; for (let j = Math.max(0, b - 1); j <= Math.min(nb - 1, b + 4); j++) m = Math.min(m, gb[j]); gm[b] = m; }
  let g = 1; const rel = Math.exp(-W / (SR * .12)); for (let b = 0; b < nb; b++) { g = gm[b] < g ? gm[b] : 1 - (1 - g) * rel; gm[b] = g; }
  for (let b = 0; b < nb; b++) { const g0 = gm[Math.max(0, b - 1)], g1 = gm[b]; for (let i = b * W, e = Math.min(n, i + W), k = 0; i < e; i++, k++) { const gg = g0 + (g1 - g0) * k / W; L[i] *= gg; Rr[i] *= gg; } }
}
async function renderSection(s) {
  const t0 = performance.now(), events = [], vis = [];
  const len = secLen(s), tail = 5, oc = new OfflineAudioContext(2, Math.ceil((len + tail) * SR), SR);
  const pA = ac, pG = G; ac = oc; G = buildGraph(); seed = s.seed; EV = vis; CUTS = [];
  try { COMPOSE[s.world](s, (t, txt) => events.push([t, txt])); } finally { ac = pA; G = pG; EV = null; CUTS = []; }
  for (let t = 1.5; t < len + tail - .5; t += 1.5) oc.suspend(t).then(() => setTimeout(() => oc.resume(), 12)).catch(() => {});
  const buf = await oc.startRendering();
  const target = {monolith: .26, glitch: .28, noise: .17}[s.world];   // la dinámica entre mundos como en la ficha
  await masterInWorker(buf, len, target);
  return {s, buf, len, events, vis, ms: Math.round(performance.now() - t0)};
}
/* normalización por mundo + limitador, en un Worker: el hilo principal (vista y audio en vivo) no se para */
let MW = null; const mwJobs = new Map(); let mwId = 0;
function masterWorker() {
  if (MW) return MW;
  const src = `const SR=${SR};\n${limitBuffer.toString()}\nonmessage=e=>{const {id,L,R,n,target}=e.data;let sum=0,cnt=0;for(const d of [L,R])for(let i=0;i<n;i+=7){sum+=d[i]*d[i];cnt++;}
const g=Math.min(16,target/Math.sqrt(sum/cnt+1e-12));for(const d of [L,R])for(let i=0;i<d.length;i++)d[i]*=g;
const fake={length:L.length,getChannelData:c=>c?R:L};limitBuffer(fake,.84);postMessage({id,L,R},[L.buffer,R.buffer]);};`;
  MW = new Worker(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})));
  MW.onmessage = e => { const j = mwJobs.get(e.data.id); mwJobs.delete(e.data.id); j(e.data); };
  return MW;
}
function masterInWorker(buf, len, target) {
  return new Promise(res => {
    let w; try { w = masterWorker(); } catch (err) { w = null; }
    const L = buf.getChannelData(0).slice(), R = buf.getChannelData(1).slice(), id = ++mwId;
    if (!w) { const fake = {length: L.length, getChannelData: c => c ? R : L}; let sum = 0, cnt = 0; for (const d of [L, R]) for (let i = 0; i < Math.floor(len * SR); i += 7) { sum += d[i] * d[i]; cnt++; }
      const g = Math.min(16, target / Math.sqrt(sum / cnt + 1e-12)); for (const d of [L, R]) for (let i = 0; i < d.length; i++) d[i] *= g; limitBuffer(fake, .84); buf.copyToChannel(L, 0); buf.copyToChannel(R, 1); return res(); }
    mwJobs.set(id, d => { buf.copyToChannel(d.L, 0); buf.copyToChannel(d.R, 1); res(); });
    w.postMessage({id, L, R, n: Math.floor(len * SR), target}, [L.buffer, R.buffer]);
  });
}

/* =====================================================================
   DIRECTO
   ===================================================================== */
let live = null, onLog = () => {}, onSection = () => {}, onEvent = () => {};
const VQ = []; let vqi = 0;   // cola de eventos visuales, consumida por pump() desde requestAnimationFrame
function pump() { if (!ac || !VQ.length) return; const now = ac.currentTime + .01; let n = 0;
  while (vqi < VQ.length && VQ[vqi].at <= now) { if (now - VQ[vqi].at < .25 || n < 4) onEvent(VQ[vqi].e); vqi++; n++; }
  if (vqi > 512) { VQ.splice(0, vqi); vqi = 0; } }
const L = {gen: 0, cur: null, queue: [], rendering: null, boundary: 0, playing: false, timer: 0};
function buildLive() {
  ac = new AudioContext({sampleRate: SR, latencyHint: 'playback'});
  const lv = {}; lv.in = ac.createGain(); lv.filt = bq('lowpass', 20000, .9); lv.gate = gN(1); lv.tape = ac.createDelay(4); lv.dry = gN(1); lv.wet = gN(0);
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1;
  lv.master = gN(.8); chain(lv.in, lv.filt, lv.gate); lv.gate.connect(lv.dry); lv.gate.connect(lv.tape); lv.tape.connect(lv.wet);
  const sum = gN(1); lv.dry.connect(sum); lv.wet.connect(sum); chain(sum, lim, lv.master, ac.destination);
  lv.an = ac.createAnalyser(); lv.an.fftSize = 2048; lv.anF = ac.createAnalyser(); lv.anF.fftSize = 2048; lv.anF.smoothingTimeConstant = .86; lv.master.connect(lv.an); lv.master.connect(lv.anF);
  live = lv;
}
function play(sec, when) {
  const src = ac.createBufferSource(); src.buffer = sec.buf; const g = gN(1); chain(src, g, live.in); src.start(when);
  sec.start = when; sec.src = src; sec.g = g; L.boundary = when + sec.len;
  const s = sec.s, wait = Math.max(0, (when - ac.currentTime) * 1000);
  setTimeout(() => {
    onSection(s, sec);
    onLog(`section ${s.world.toUpperCase()}·${s.part} "${s.name}"  ${s.bars}×${s.steps}/16  ${s.bpm} BPM  pedal ${NOTE[s.root % 12]}  (render ${sec.ms} ms)`, 'n');
    for (const [t, txt] of sec.events) setTimeout(() => onLog(txt), t * 1000);
  }, wait);
  for (const e of sec.vis) VQ.push({at: when + e.t, e}); VQ.sort((a, b) => a.at - b.at);
}
function prepareNext() {
  if (L.rendering || L.queue.length >= 2) return L.rendering;
  const spec = nextSpec(), gen = L.gen;
  L.rendering = renderSection(spec).then(r => { L.rendering = null; if (gen === L.gen) L.queue.push(r); prepareNext(); return r; })
    .catch(e => { onLog('render error · ' + (e && e.message || e), 'r'); L.rendering = null; return prepareNext(); });
  return L.rendering;
}
function loop() {
  if (!L.playing) return; const now = ac.currentTime;
  if (L.queue.length && now > L.boundary - 1.2) { const n = L.queue.shift(); L.cur = n; play(n, Math.max(L.boundary, now + .05)); prepareNext(); }
  else if (!L.queue.length && now > L.boundary - .3 && L.cur) {
    const c = L.cur, b = 60 / c.s.bpm * 4 * (c.s.steps / 16), off = Math.max(0, c.len - 2 * b), src = ac.createBufferSource(); src.buffer = c.buf;
    const g = gN(1); g.gain.setValueAtTime(1, L.boundary + 2 * b - .03); g.gain.linearRampToValueAtTime(0, L.boundary + 2 * b);
    chain(src, g, live.in); src.start(L.boundary, off, 2 * b); L.boundary += 2 * b; onLog('hold · repite 2 compases mientras compone', 'c');
  }
}
async function start(base, onProgress) {
  if (!ac) { buildLive(); await ac.resume(); await loadBank(base, ac, onProgress); }
  await ac.resume(); L.playing = true;
  if (!L.cur) { onLog('composing first section…', 'c'); await prepareNext(); const first = L.queue.shift(); L.cur = first; play(first, ac.currentTime + .1); prepareNext(); }
  clearInterval(L.timer); L.timer = setInterval(loop, 100);
}
const act = {
  world(w) { D.force = w; L.gen++; L.queue.length = 0; prepareNext(); onLog(`goto ${w.toUpperCase()} (siguiente sección)`, 'c'); },
  skip() { if (L.queue.length && L.cur) { const now = ac.currentTime; L.cur.g.gain.setTargetAtTime(0, now + .04, .03); L.boundary = now + .06; onLog('skip → siguiente sección', 'c'); } },
  stutter() { const c = L.cur; if (!c) return; const now = ac.currentTime, st = 60 / c.s.bpm / 4, off = Math.max(0, now - c.start - st), n = pick([8, 12, 16]);
    live.gate.gain.setTargetAtTime(0, now, .004); let t = now + .01;
    for (let j = 0; j < n; j++) { const len = st * (1 - .55 * j / n) / 1.2, s = ac.createBufferSource(); s.buffer = c.buf; s.playbackRate.value = 1 + .03 * j; const g = gN(0);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.6 + .4 * j / n, t + .002); g.gain.setValueAtTime(.6 + .4 * j / n, t + len - .004); g.gain.linearRampToValueAtTime(0, t + len); chain(s, g, live.dry); s.start(t, off, len + .01); t += len; }
    live.gate.gain.setTargetAtTime(1, t, .01); onLog(`stutter ×${n}`, 'r'); onEvent({role: 'fx', label: `FX · stutter ×${n}`, dur: t - now, gain: 1}); },
  tape() { const t = ac.currentTime + .01, d = 1.1, n = 64, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = .55 * Math.pow(i / (n - 1), 2);
    live.tape.delayTime.cancelScheduledValues(t); live.tape.delayTime.setValueAtTime(0, t); live.tape.delayTime.setValueCurveAtTime(c, t, d);
    live.dry.gain.setTargetAtTime(0, t, .01); live.wet.gain.setValueAtTime(1, t); live.wet.gain.setTargetAtTime(0, t + d * .7, .12); live.dry.gain.setTargetAtTime(1, t + d + .05, .03); live.tape.delayTime.setValueAtTime(0, t + d + .3);
    onLog('tape_stop', 'r'); onEvent({role: 'fx', label: 'FX · tape stop', dur: d, gain: 1}); },
  gate(on) { live.gateOn = on; onLog(`gate ${on ? 'ON' : 'OFF'}`, 'r'); },
  filter(v) { live.filt.frequency.setTargetAtTime(v, ac.currentTime, .15); onLog(`filter ${Math.round(v)} Hz`, 'c'); },
  impact() { const t = ac.currentTime + .02; for (const [id, gg] of [[pick(ids('gong')), .5], [pick(ids('timp')), .8], [pick(fams('kick', ['boom', 'orch', 'dist', 'bdr'])), .9], ...(POOL('impact').length ? [[pick(POOL('impact')), .7]] : [])]) { const s = ac.createBufferSource(); s.buffer = BANK.buf[id]; const g = gN(gg); chain(s, g, live.dry); s.start(t); onEvent({role: BANK.byId[id].role, label: BANK.byId[id].label, dur: 2, gain: gg}); }
    const b = ac.createBufferSource(); b.buffer = BANK.buf[`braam0_${rootFor(D.pedal)}`]; b.playbackRate.value = rateFor(D.pedal, rootFor(D.pedal)); const g = gN(.45); chain(b, g, live.dry); b.start(t); onEvent({role: 'brass', label: 'BRASS · braam I', dur: 4, gain: .45}); onLog('impact', 'r'); },
  /* golpes en directo con el kit de la sección que suena */
  hit(kind, vel = 1) { const c = L.cur, pal = c && c.s.pal || {}, t = ac.currentTime + .005;
    const pool = {kick: pal.kick || pal.bk || fams('kick', ['punch']), snare: pal.snare || pal.sn || fams('snare', ['clap']), hat: [pal.hat || pick(ids('hat'))], perc: pal.perc || pal.taikos || ids('taiko'),
      metal: ids('metal'), imp: POOL('impact'), gong: ids('gong'), fx: fams('fx', ['fs']).filter(x => BANK.byId[x].dur < 7), timp: ids('timp'), rev: ['s_rev']}[kind]; if (!pool || !pool.length) return;
    const id = pick(pool), m = BANK.byId[id]; if (!m) return; const s = ac.createBufferSource(); s.buffer = BANK.buf[id]; s.playbackRate.value = 1 + rr(-.02, .02);
    const g = gN(({fx: .4, kick: .9, snare: .7, hat: .35, perc: .55, metal: .4, gong: .45, timp: .7, rev: .5})[kind] * vel); chain(s, g, live.dry); s.start(t);
    onEvent({id, role: m.role, label: (m.label.includes(' · ') ? m.label : 'X · ' + m.label.toLowerCase()) + ' (live)', dur: Math.min(2, m.dur), gain: vel}); },
  pause() { if (L.playing) { L.playing = false; ac.suspend(); onLog('pause'); } else { L.playing = true; ac.resume(); } },
};
setInterval(() => { if (!live || !live.gateOn || !L.cur) return; const st = 60 / L.cur.s.bpm / 4, now = ac.currentTime, k = Math.floor((now - L.cur.start) / st);
  const p = [1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1]; live.gate.gain.setTargetAtTime(p[k % 16] ? 1 : 0, now, .002); }, 15);

return {start, act, BANK, get live() { return live; }, get ac() { return ac; }, set onLog(f) { onLog = f; }, set onSection(f) { onSection = f; }, set onEvent(f) { onEvent = f; }, NOTE, pump};
})();
