'use strict';
{
const $ = i => document.getElementById(i), P = new URLSearchParams(location.search), AC = [1, .16, .055];
const view = new View($('gl')), sc = $('sc'), g2 = sc.getContext('2d'); let ctx, E, W, H, ST, mob, CHk = null, clean = false, pre = true, running = false, hands = new Map(), arcView = [2, 4, 1, 3, 2, 1, 4], autoView = true, hist = [], edits = [], shot = 0, lastV = IX.kick;
/* before START the sheets drift on their own */
const idleE = Object.create(Engine.prototype), idle = DEF.map((d, i) => { const v = { ...d, i, s: 0, tilt: [0, 0, 3, 0, 0, 0, 0, 5, 0, 0][i], lift: 1, env: 0, F: new Float32Array(512) }, n = [2, 24, 14, 4, 9, 6, 8, 5, 2, 3][i], r = rng(i * 77 + 5); let t = 0; v.cur = []; while (v.cur.length < n) { t = Math.floor(r() * 62) * 2; if (r() < .3) for (let q = 0; q < 6 && v.cur.length < n; q++) v.cur.push({ t: t + q * (6 - q) * .4, g: 1 - q * .1 }); else v.cur.push({ t, g: .5 + .5 * r() }); } v.cur.sort((a, b) => a.t - b.t); v.D = n; idleE.bendTo(v, v.F, v.cur); return v; });
const V = () => E ? E.V : idle;

/* rows */
$('L').innerHTML = DEF.map((d, i) => `<div class="row" data-i="${i}" role="button" tabindex="0" aria-label="Lift sheet ${d.name}"><b>${d.name}<i></i></b><span></span><div class="d"></div></div>`).join('');
$('Rr').innerHTML = DEF.map((d, i) => `<div class="row"><button data-i="${i}" data-k="-1" aria-label="${d.name}: one line less">−</button><button class="s" data-i="${i}" data-k="s" title="Change sound"></button><button data-i="${i}" data-k="1" aria-label="${d.name}: one line more">+</button></div>`).join('');
$('vw').innerHTML = VIEWS.map((n, i) => `<button data-v="${i}">${n}</button>`).join('');
const Ls = [...$('L').children], Rs = [...$('Rr').children];
function layout() {
  W = innerWidth; H = innerHeight; mob = W <= 1000; const full = clean || pre, gl = full ? 0 : mob ? 74 : 178, gr = full ? 0 : mob ? 38 : 196, t = full ? 0 : mob ? 84 : 64, b = full ? 0 : mob ? 88 + 152 : 126 + 62;
  ST = { x: gl, y: t, w: W - gl - gr, h: H - t - b }; view.size(W, H, ST); $('bot').style.height = b + 'px';
  $('L').style.cssText = `left:0;top:${t}px;width:${gl}px;height:${ST.h}px`; $('Rr').style.cssText = `right:0;top:${t}px;width:${gr}px;height:${ST.h}px`;
  DEF.forEach((_, i) => { for (const r of [Ls[i], Rs[i]]) { r.style.top = view.Y[i] * 100 + '%'; r.style.height = (view.Y[i + 1] - view.Y[i]) * 100 + '%'; r.classList.toggle('sm', !mob && (view.Y[i + 1] - view.Y[i]) * ST.h < 40); } });
  const dp = Math.min(devicePixelRatio || 1, 2); sc.width = W * dp; sc.height = (mob ? 88 : 126) * dp; g2.setTransform(dp, 0, 0, dp, 0, 0);
}
addEventListener('resize', layout); layout(); view.va = view.vb = 2; view.cam = 0;

const toggle = i => { if (!E) return; const v = E.V[i]; v.on = v.on ? 0 : 1; E.touch(v); };
const lines = (i, k) => { if (!E) return; const v = E.V[i]; E.more(v, k); E.touch(v); };
const sound = i => { const v = E?.V[i]; if (!v) return; E.sound(v); E.touch(v); };
const rewrite = i => { const v = E?.V[i]; if (!v) return; E.rewrite(v); E.touch(v); view.gl_ = .8; };
/* hold a name to keep that voice through NEXT and REWRITE */
let pinT = 0, pinned = false, downT = 0; const pinRow = (r, x, y) => { const v = E.V[+r.dataset.i]; v.pin = !v.pin; pinned = true; tip.innerHTML = `<em>${v.name}</em> ${v.pin ? 'KEPT' : 'FREE'}`; tip.style.opacity = 1; tip.style.left = x + 24 + 'px'; tip.style.top = y - 10 + 'px'; setTimeout(() => tip.style.opacity = 0, 1100); };
$('L').addEventListener('pointerdown', e => { const r = e.target.closest('.row'); pinned = false; downT = 0; clearTimeout(pinT); if (!r || !E || e.target.closest('.d')) return; downT = e.timeStamp; const { clientX: x, clientY: y } = e; pinT = setTimeout(() => pinRow(r, x, y), 450); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('L').addEventListener(k, () => clearTimeout(pinT)); $('L').addEventListener('contextmenu', e => e.preventDefault());
$('L').addEventListener('click', e => { if (pinned) { pinned = false; return; } if (downT && e.timeStamp - downT > 450) { const q = e.target.closest('.row'); if (q && E) pinRow(q, e.clientX, e.clientY); pinned = false; return; } const r = e.target.closest('.row'); if (!r) return; e.target.closest('.d') ? rewrite(+r.dataset.i) : toggle(+r.dataset.i); });
$('L').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.i) toggle(+e.target.dataset.i); });
$('Rr').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.dataset.k === 's' ? sound(+b.dataset.i) : lines(+b.dataset.i, +b.dataset.k); });
$('vw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { +b.dataset.v === view.vb ? view.look(Math.random() * 1e6 | 0) : view.go(+b.dataset.v); autoView = false; } });
const mode = s => { if (!E) return; E.solo = s; if (s) autoView = true; $('solo').className = s ? 'on' : ''; $('live').className = s ? '' : 'on'; };
$('solo').onclick = () => mode(true); $('live').onclick = () => mode(false); $('next').onclick = () => E?.next(); $('dice').onclick = () => { if (!E) return; E.V.forEach(v => { if (v.on && !v.pin) E.rewrite(v); }); view.gl_ = 1; };
const hold = (b, f) => { const u = () => { if (b.dataset.h) { delete b.dataset.h; f(false); } }; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); b.dataset.h = 1; f(true); }); b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); };
const FXK = { q: 'filter', w: 'crush', e: 'space', r: 'stutter', ' ': 'lift' }, fxv = { filter: 0, crush: 0, space: 0 };
const perf = (f, on) => { if (!E) return; f === 'lift' ? E.lift(on) : f === 'stutter' ? E.stutter(on) : E.perf(f, on); };
[...$('pf').children].forEach(b => hold(b, on => perf(b.dataset.f, on)));
const hide = () => { clean = !clean; document.body.classList.toggle('clean', clean); layout(); }; $('hide').onclick = hide;
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); if (!E) return; if (FXK[k]) { e.preventDefault(); perf(FXK[k], true); } else if (k >= '0' && k <= '9') toggle((+k + 9) % 10); else if (k === 'n') E.next(); else if (k === 'd') { E.V.forEach(v => { if (v.on && !v.pin) E.rewrite(v); }); view.gl_ = 1; } else if (k === 'h') hide(); else if (k === 'v') { view.go((view.vb + 1) % 5); autoView = false; } else if (k === 'a') mode(!E.solo); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (E && FXK[k]) { e.preventDefault(); perf(FXK[k], false); } });
addEventListener('blur', () => { if (E) for (const f of Object.values(FXK)) if (f === 'lift' ? E.liftAll === true : f === 'stutter' ? E.stut?.by === 'hand' : E.pf?.[f] === 'hand') perf(f, false); });

/* the hand: across = slide sheet B, up/down = tilt it, tap = lift it */
const cv = $('gl'), tip = $('tip');
cv.addEventListener('pointerdown', e => { if (!E) return; const h = view.hit(e.clientX, e.clientY); if (P.has('sala')) return; if (!h) { if (clean) hide(); return; } cv.setPointerCapture(e.pointerId); lastV = h.i; const v = E.V[h.i]; hands.set(e.pointerId, { ...h, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false, sum: 0, tl: v.tiltT }); v.held = true; E.touch(v); });
cv.addEventListener('pointermove', e => {
  const o = hands.get(e.pointerId); if (!o) { if (E && e.pointerType === 'mouse') { const h = view.hit(e.clientX, e.clientY); E.V.forEach(v => v.hv = h && h.i === v.i ? 1 : 0); cv.style.cursor = h ? 'grab' : ''; } return; }
  if (!o.moved && Math.hypot(e.clientX - o.x0, e.clientY - o.y0) < 5) return; o.moved = true; const v = E.V[o.i], n = view.hit(e.clientX, e.clientY); let du;
  if (n) { du = n.u - o.u; du -= Math.round(du); if (Math.abs(du) > .3) du = 0; o.u = n.u; } else du = 0; const dy = (n && n.vert) || o.vert ? e.clientX - o.x0 : e.clientY - o.y0;
  if (Math.abs(dy) > 26) v.tiltT = Math.max(-8, Math.min(8, Math.round(o.tl + (dy - Math.sign(dy) * 26) / -14))); 
  v.sT += du; o.sum += du; v.on = 1; E.touch(v);
  const light = Math.round(o.sum * ST.w), sheet = o.sum * ST.w * v.D / (Math.round(v.N * view.k) + v.D);
  tip.innerHTML = `SHEET ${sheet.toFixed(1)} px<br><em>LIGHT ${light} px</em>${v.tiltT ? `<br>TILT ${v.tiltT > 0 ? '+' : ''}${v.tiltT}` : ''}`; tip.style.opacity = 1; tip.style.left = Math.min(W - 130, e.clientX + 20) + 'px'; tip.style.top = Math.max(8, e.clientY - 64) + 'px';
});
const end = e => { const o = hands.get(e.pointerId); if (!o) return; hands.delete(e.pointerId); const v = E.V[o.i]; v.held = false; E.touch(v); if (!o.moved && performance.now() - o.t < 400 && e.type === 'pointerup') toggle(o.i); if (!hands.size) tip.style.opacity = 0; };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
let wa = 0; cv.addEventListener('wheel', e => { if (!E) return; e.preventDefault(); wa += e.deltaY; if (Math.abs(wa) < 40) return; const h = view.hit(e.clientX, e.clientY); if (h) lines(h.i, wa < 0 ? 1 : -1); wa = 0; }, { passive: false });

$('ch').oninput = e => { if (E) E.chaos = e.target.value / 100; };
$('go').onclick = async () => {
  if (running) return; running = true; const b = $('go'); b.textContent = 'LOADING 0%';
  try {
    ctx = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); ctx.resume();
    const bank = await loadBank(ctx, 'sounds.json', p => b.textContent = `LOADING ${Math.round(p * 100)}%`);
    E = new Engine(ctx, bank, P.has('seed') ? +P.get('seed') : Date.now()); E.start(ctx.currentTime + .15); /* a suspended context simply waits for its first gesture */ E.chaos = $('ch').value / 100; window.OOT = { pick: i => { lastV = i; }, E, view, perf, toggle, rewrite, mode, next: () => E.next(), look: () => view.look(Math.random() * 1e6 | 0), scene: () => { view.go((view.vb + 1) % 5); autoView = false; }, dice: () => $('dice').click(), chaos: x => { E.chaos = x; $('ch').value = x * 100; }, slide: (i, d) => { i ??= lastV; const v = E.V[i]; v.sT += d; v.on = 1; lastV = i; E.touch(v); } };
    /* AUTO cuts on the bar: a new room for every section, a new angle every four bars */
    let seed = 1; const cutq = []; window.CUTQ = cutq;
    E.on((k, d) => { if (k === 'section') { cutq.push({ t: E.nextT, f: () => { view.cut = 1; view.look(++seed * 37 + (Date.now() % 997)); if (E.solo && autoView) { shot = 0; view.cutTo(arcView[d.view], seed * 13); } } }); } else if (k === 'cycle' && d && (d % 2 === 0 || E.arc[E.si].e > .75)) cutq.push({ t: E.nextT, f: () => { if (!E.solo || !autoView) return; shot++; const pool = [0, 1, 2, 3, 4].filter(x => x !== view.vb); view.cutTo(shot % 2 ? view.vb : pool[Math.floor(Math.random() * pool.length)], Math.random() * 1e6 | 0); } }); else if (k === 'fold') view.gl_ = .7; });
    setInterval(() => { if (ctx.state === 'running') E.pump(ctx.currentTime + (document.hidden ? 1.6 : .13)); }, 20);
    pre = false; document.body.classList.remove('pre'); layout(); $('gate').style.opacity = 0; $('gate').style.pointerEvents = 'none'; setTimeout(() => $('gate').remove(), 900);
  } catch (e) { running = false; b.textContent = 'TRY AGAIN'; console.error(e); }
};
addEventListener('pointerdown', () => ctx?.state === 'suspended' && ctx.resume());

const LABEL = { k_tight: 'TIGHT', k_punch: 'PUNCH', k_fm: 'FM', k_808: 'LONG', k_drk: 'LOUD', k_muted: 'MUTED', k_hard: 'HARD', dm1: 'WELD', k_dist: 'DIRT', s_fmlo: 'FM LOW', s_gate: 'GATE', s_clap: 'CLAP', s_fat: 'FAT', s_metal: 'STEEL', dm6: 'THIN', dm4: 'BODY', s_fm: 'FM', s_drs: 'ROOM', h_fmlo: 'FM LOW', h_909: 'CLOSED', h_fm: 'FM', h_metal: 'STEEL', h_crush: 'CRUSH', dm7: 'SHORT', h_909o: 'OPEN', mic1: 'CLICK', dm2: 'TAPE', p_bongo: 'SKIN', dm8: 'TOM', k_click: 'GLITCH', fx0: 'ERROR', grind1: 'CHAIN', p_congo: 'HAND', mic0: 'BROKEN', mt0: 'ANVIL', mt1: 'ANVIL 2', mt2: 'PIPE', bass9_38: 'FM', bass10_38: 'METALLIC', bass13_38: 'REESE', bass15_38: 'REESE 2', bass18_38: 'CYBER', bass7_38: 'WOOD', bass2_38: 'HEAVY', poly0_38: 'ORBIT', poly1_38: 'RETRO', poly2_38: 'MEGA', poly3_38: 'DISTORT', poly4_38: 'CHOIR', braam3_38: 'HORNS', pad2sus_38: 'DIGITAL', pad8five_38: 'BEES', pad5b2_38: 'LUNG', pad1m_38: 'CHOIR', pad4five_38: 'BURDEN', pad9m_38: 'GROWTH', brk0: 'BREAK 1', brk2: 'BREAK 2', brk4: 'BREAK 3', brk10: 'BREAK 4', brk14: 'BREAK 5', brk16: 'BREAK 6', tex15: 'SPACE', tex19: 'CAVERN', tex17: 'SPACE 2', tex20: 'DEEP', tex23: 'LOW', tex27: 'HOLE', pad0five_38: 'SWEEP', strfive_38: 'STRINGS', trem_38: 'CELLO', pad7b2_38: 'OCCLUDED', pad6five_38: 'CRYSTAL', pad3m_38: 'KING', pad10sus_38: 'PROUD', fx1: 'GLITCH', fx4: 'TERROR', mic2: 'RAW DATA', mic3: 'STREAM', tex12: 'DIAL', mt3: 'CONCRETE', grind2: 'CHAIN', rsr0: 'REVERSE', gong0: 'GONG', imp5: 'BANG', sub0: 'SUB DROP' };
const nameOf = s => !s ? '' : s.startsWith('BORN_') ? 'NEW ' + s.split('_')[2] : s.startsWith('MOD_') ? 'MODULAR ' + s.slice(4) : LABEL[s] || s.replace('metal', 'HIT ').toUpperCase();
const txt = (el, s) => { if (el._t !== s) { el._t = s; el.textContent = s; } };
function panel(now, pos, V) {
  const h = mob ? 88 : 126, px = mob ? 10 : 20, x0 = ST.x, w = mob ? W - x0 - 10 : ST.w, top = 24, lh = (h - top - 6) / DEF.length, u = (pos % TICKS) / TICKS; g2.clearRect(0, 0, W, h);
  g2.font = '500 11px "Geist Mono",monospace'; g2.fillStyle = '#9a9ea3'; g2.fillText(mob ? 'GRID' : 'WHERE THEY AGREE', px, 15); if (!mob) { const hv = E && (V.find(v => v.held) || V[lastV]); g2.fillStyle = '#9a9ea3'; if (hv) g2.fillText('SHEETS OF ' + hv.name, px, 30); }
  g2.fillStyle = '#25282b'; for (let i = 0; i <= 8; i++) g2.fillRect(x0 + w * i / 8, top - 6, 1, h - top);
  if (E && !mob) { /* vernier: sheet A above, sheet B below, at the playhead. Where the two meet in one line, it sounds */
    const hv = V.find(v => v.held) || V[lastV] || V[IX.kick], vx = 20, vw = 138, vy = 40, vh = h - 50, nn = Math.round(hv.N * view.k), span = 9 / nn, xa = [];
    g2.save(); g2.beginPath(); g2.rect(vx, vy, vw, vh); g2.clip(); const fr = f => ((f % 1) + 1) % 1;
    for (let j = -6; j <= 6; j++) { const pa = u * nn, x = vx + vw / 2 + (j - fr(pa)) * vw / 9 / 1; xa.push(x); g2.fillStyle = '#c9ccd0'; g2.fillRect(x - 2, vy, 4, vh / 2 - 1); }
    for (let j = -6; j <= 6; j++) { const pb = u * nn + E.Fat(hv, u), x = vx + vw / 2 + (j - fr(pb)) * vw / 9, near = Math.min(...xa.map(q => Math.abs(q - x))), hot = Math.max(0, 1 - near / 3) * hv.lift; g2.globalAlpha = hv.lift; g2.fillStyle = hot > .15 ? '#ff3014' : '#7a7f85'; g2.fillRect(x - 2, vy + vh / 2 + 1 + (1 - hv.lift) * 16, 4, vh / 2 - 1); g2.globalAlpha = 1; }
    g2.restore(); }
  if (E) { const c0 = Math.floor(pos / TICKS) * TICKS;
    for (const v of V) { const y = top + v.i * lh, bh = lh - 3;
      if (v.lift > .5) for (const h of v.cur) { const p = (((h.t / TICKS + v.s) % 1) + 1) % 1, past = p <= u; g2.fillStyle = past ? '#e4e6e8' : '#565b60'; const hh = Math.max(2, bh * (.25 + .75 * h.g)), ww = h.d ? Math.max(1.5, h.d * w / TICKS - 1) : Math.max(2.5, w / TICKS * 1.6); g2.fillRect(x0 + w * p, y + bh - hh, ww, hh); } }
    for (const e of hist) { if (e.tick < c0) continue; const a = now - e.t; if (a > .22) continue; g2.fillStyle = '#ff3014'; g2.fillRect(x0 + w * (e.tick % TICKS) / TICKS + 1, top + e.v * lh - 1, Math.max(3, w / TICKS * 1.6), lh - 1); }
    g2.fillStyle = '#ff3014'; g2.fillRect(x0 + w * u, top - 8, 1, h - top + 4);
    if (!mob) { /* energy of the arc */ const ax = W - 186, aw = 166, tot = E.arc.reduce((s, a) => s + a.len, 0); let x = ax; g2.fillStyle = '#9a9ea3'; g2.fillText('ENERGY', ax, 15);
      E.arc.forEach((a, i) => { const ww = aw * a.len / tot, hh = 12 + a.e * 70; g2.fillStyle = i === E.si ? '#f1f2f3' : i < E.si ? '#44484c' : '#1d2022'; g2.fillRect(x, h - 6 - hh, ww - 2, hh); if (i === E.si) { g2.fillStyle = '#ff3014'; g2.fillRect(x + (ww - 2) * Math.min(1, (pos - E.secStart) / (E.secEnd - E.secStart)), h - 6 - hh, 2, hh); } x += ww; }); } }
}
const scp = $('scope'), g3 = scp.getContext('2d'), wv = new Float32Array(1024);
function scope() { if (!E || mob) return; const w = 200, h = 40; if (scp.width !== w * 2) { scp.width = w * 2; scp.height = h * 2; g3.scale(2, 2); } E.an.getFloatTimeDomainData(wv); g3.clearRect(0, 0, w, h); let z = 0; for (let i = 1; i < 400; i++) if (wv[i - 1] < 0 && wv[i] >= 0) { z = i; break; } g3.strokeStyle = '#e8eaec'; g3.lineWidth = 1; g3.beginPath(); for (let i = 0; i < w; i++) { const y = h / 2 - wv[z + Math.floor(i * 3)] * h * .55; i ? g3.lineTo(i, y) : g3.moveTo(i, y); } g3.stroke(); }
/* ?sala: starts by itself, no readouts, nothing to press. A browser may ask for one click before it lets sound out */
if (P.has('sala')) { document.body.classList.add('sala'); const go = () => { if (!running) $('go').click(); }; const wait = setInterval(() => { if (E) { clearInterval(wait); if (!clean) hide(); } }, 100); setTimeout(go, 400); addEventListener('pointerdown', () => { ctx?.resume(); }); }
let last = performance.now(), slow = 0, fps = 0, uiT = 0; const t00 = last;
function frame(ts) {
  requestAnimationFrame(frame); if (window.HOLD) return; const dt = Math.min(.1, (ts - last) / 1000); last = ts; const T = (ts - t00) / 1000; let pos, now = 0;
  if (E) { now = ctx.currentTime - (ctx.outputLatency || 0); pos = Math.max(0, E.pos(now)); while (E.hits.length && E.hits[0].t <= now) { const h = E.hits.shift(); hist.push(h); const w = E.V[h.v]; w.env = Math.max(w.env, .35 + .65 * h.g); if (h.ed && !h.q) { edits.unshift([DEF[h.v].name, h.ed]); edits.length = Math.min(edits.length, 1); } if (hist.length > 90) hist.shift(); } }
  else { pos = T * 22; const q = pos % TICKS; idle.forEach(v => { for (const h of v.cur) if (h.t <= q && h.t > (v.l ?? q)) v.env = h.g; v.l = q; }); }
  const vs = V(); for (const v of vs) { v.env *= Math.exp(-dt * (v.id === 'drone' || v.id === 'synth' || v.id === 'pad' ? 4 : 8)); const hv = v.held ? 1 : v.hv ? .5 : (E && v.auto > E.tick) ? .6 : 0; v.hover = (v.hover || 0) + (hv - (v.hover || 0)) * .2; }
  for (const f in fxv) fxv[f] += ((E?.pf?.[f] ? 1 : 0) - fxv[f]) * (f === 'crush' ? .6 : .12);
  for (const q = window.CUTQ || []; q.length && q[0].t <= now;) q.shift().f();
  view.draw({ fx: fxv, V: vs, u: (pos % TICKS) / TICKS, T, dt, kick: vs[IX.kick].env ** 2, snare: vs[IX.snare].env ** 2, metal: vs[IX.metal].env ** 2, energy: E ? E.arc[E.si].e : .4, accent: AC, run: !!E });
  if (!clean && ts - uiT > 33) { uiT = ts; panel(now, pos, vs); scope();
    vs.forEach((v, i) => { const r = Ls[i], c = r.children; r.classList.toggle('off', !v.on && !!E); const nn = Math.round(v.N * view.k), dot = c[0].lastChild, left = E ? Math.max(0, Math.min(1, (v.hand - E.tick) / (6 * TICKS))) : 0; txt(c[1], `${nn} / ${nn + v.D}`); dot.className = v.pin ? 'pin' : v.held || (left > 0 && E.solo) ? 'hd' : E && v.auto > E.tick ? 'mv' : ''; dot.style.opacity = v.pin || v.held ? 1 : left > 0 && E.solo ? .25 + .75 * left : 1; txt(c[2], '' + v.D); txt(Rs[i].children[1], nameOf(v.snd)); });
    [...$('vw').children].forEach((b, i) => b.className = i === view.vb ? 'on' : '');
    if (E) { const s = E.arc[E.si], nx = E.arc[E.si + 1], bar = Math.floor(Math.max(0, pos - E.secStart) / 64) + 1, tot = (E.secEnd - E.secStart) / 64, bt = Math.max(0, Math.ceil((E.secEnd - pos) / 16)); txt($('now'), s.name); txt($('nowb'), `BAR ${Math.min(bar, tot)} OF ${tot}`); txt($('nxt'), nx ? nx.name : 'NEW ARC'); txt($('nxb'), E.solo ? `IN ${bt} BEATS` : 'WHEN YOU SAY'); if (edits[0]) { const [n, d] = edits[0]; txt($('ed'), `${n} ${d.n} IN ${+d.sp.toFixed(2)}${d.cv && d.cv !== 1 ? (d.cv < 1 ? ', SLOWING' : ', RUSHING') : ''}`); } $('inf').innerHTML = `${E.bpm} BPM, ${E.arc[E.si].ch}<br>${E.scale[0]}`; [...$('pf').children].forEach(b => { const f = b.dataset.f; b.className = (f === 'lift' ? E.liftAll : f === 'stutter' ? E.stut : E.pf?.[f]) ? 'hot' : ''; }); } }
  if (!window.NOQ && dt > .024) slow++; else slow = Math.max(0, slow - .5); if (slow > 45 && view.q > .55) { view.q -= .15; slow = 0; layout(); }
}
requestAnimationFrame(frame);
}
