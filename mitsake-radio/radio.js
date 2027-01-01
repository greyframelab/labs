/* MITSAKE RADIO · the station signature: three notes going up, the last one gets stuck, and the mistake lands on the chord.
   Always the same gesture, tuned to the song it opens */
const IDENT = song => { const SR = CORE.SR, N = SR * 3.5 | 0, L = new Float32Array(N + SR * 2), R = new Float32Array(N + SR * 2), G = SR * .125 | 0, r = song.root + 24, third = song.sc[2] === 4 ? 4 : 3, n = (d, t, l, g, k, b) => CORE.leadNote(L, R, t, l, CORE.hz(r + d), g, k, b, 0, 2);
  n(0, 0, G * .9 | 0, .5, 0, .5); n(7, G, G * .9 | 0, .5, 0, .6); n(12, G * 2, G * .9 | 0, .6, 0, .8); CORE.bassNote(L, R, 0, G * 2, CORE.hz(r - 12), CORE.hz(r - 24), .5, 5, .4);
  const a = new Float32Array(N); for (let i = 0; i < G * 3; i++) a[i] = (L[i] + R[i]) * .5;
  let p = G * 3; const src = a.slice(G * 2, G * 3); for (const [l, v] of [[1, 1], [.5, .94], [.5, .88], [.25, .82], [.25, .76], [.25, .7], [.25, .62]]) { const m = G * l | 0; for (let i = 0; i < m; i++) { const q = i * v, j = q | 0, e = Math.min(1, i / 60, (m - i) / 90); a[p + i] = (src[j] + ((src[j + 1] || 0) - src[j]) * (q - j)) * e; } p += m; } /* the record skips and falls */
  const X = new Float32Array(SR * 4), Y = new Float32Array(SR * 4), len = SR * 1.5 | 0; for (const [d, g] of [[-12, .5], [0, .34], [third, .26], [7, .3], [14, .2]]) CORE.leadNote(X, Y, 0, len, CORE.hz(r + d), g, 4, .35, 0, 1); CORE.bassNote(X, Y, 0, len, CORE.hz(r - 24), CORE.hz(r - 24), .7, 5, .3);
  let q = 0; for (let i = p; i < N; i++) { const t = (i - p) / SR, v = t < .95 ? 1 : Math.max(0, 1 - (t - .95) / .85); q += v; const j = q | 0; a[i] = (X[j] + Y[j]) * .5 * Math.min(1, (i - p) / 80) * (t < .95 ? 1 : .35 + .65 * v) * (v > 0 ? 1 : 0); } /* and the chord stops like a tape */
  let m = 1e-5; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < N; i++) a[i] *= .62 / m * Math.min(1, (N - i) / 900); return a; };
/* MITSAKE RADIO · no server: the clock writes the programme. Every hour is composed from its own number,
   so every listener gets the same songs at the same second and each browser plays them for itself. */
{
const $ = i => document.getElementById(i), ES = document.documentElement.lang === 'es', T = (es, en) => ES ? es : en, HR = 3600, AHEAD = 20;
let off = 0; const now = () => Date.now() / 1000 + off; /* seconds, corrected with the clock of whoever serves the page */
const hm = t => new Date((t - off) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }), ms = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/* ---------- the programme ---------- */
const PG = new Map();
function hour(h) { if (PG.has(h)) return PG.get(h); const a = [], end = (h + 1) * HR, used = new Set(); let t = h * HR, p = null, k = 0;
  const len = s => CORE.total(s) * s.bar / CORE.SR, pick = m => CORE.best(CORE.hash(h, a.length, 7, m) % 1e9, p);
  while (end - t > 20) { const rem = end - t; let s = pick(0); /* the last songs are chosen by length, so the hour closes without a hole */
    if (rem < 760) { let b = -1e9; for (let m = 0; m < 50; m++) { const c = pick(m), r = rem - len(c), w = r <= 0 ? r * .2 : -Math.min(...[[125, 185], [265, 370], [400, 999]].map(([x, y]) => r < x ? x - r : r > y ? r - y : 0)); if (w > b) { b = w; s = c; } if (w > -2) break; } }
    const [c, n0] = s.name.split(' · '); let n1 = n0; for (let q = 0; used.has(n1) && q < CORE.NAMEA.length; q++) n1 = CORE.NAMEA[(CORE.hash(s.seed, 3) + q) % CORE.NAMEA.length]; used.add(n1); s.name = c + ' · ' + n1;
    const bar = s.bar / CORE.SR, all = CORE.total(s), n = Math.min(all, Math.floor(rem / bar)); p = s; a.push({ id: h * 100 + a.length, song: s, t, bar, n, cut: n < all, end: t + n * bar }); t += n * bar; }
  PG.set(h, a); if (PG.size > 4) PG.delete(PG.keys().next().value); return a; }
function slot(t) { const h = Math.floor(t / HR), a = hour(h); return a.find(e => t < e.end) || hour(h + 1)[0]; }
const next = e => { const a = hour(Math.floor(e.t / HR)), i = a.indexOf(e); return a[i + 1] || hour(Math.floor(e.t / HR) + 1)[0]; };
/* ---------- sound ---------- */
let ctx, node, W, BK, sp, want = null, started = false, on = false, gen = 0, ahead = 0, S = { op: -1, lag: 0 }, cur = null, at = -1, sec = -1, hitI = 0, last = { t: 0 }, stT = 0, wd = 0; const bars = new Map(), slots = new Map();
const send = m => node && node.port.postMessage(m);
const open = e => { slots.set(e.id, e); W.postMessage({ song: JSON.parse(JSON.stringify(e.song)), sid: e.id }); };
function tune() { /* come in on the next bar there is time for; four bars are rendered unheard first, so the room is already full */
  gen++; started = false; bars.clear(); const e = slot(now() + 1); open(e); const i = Math.max(0, Math.floor((now() + 1 - e.t) / e.bar)); want = { e, i: Math.max(0, i - 4), pre: i }; ahead = 0; ask(); }
function ask() { let guard = 0; while (on && want && guard++ < 40 && ahead < (started ? AHEAD : 7)) { const { e, i } = want; W.postMessage({ want: i, gen, sid: e.id }); ahead += i < (want.pre || 0) ? .01 : e.bar; if (i + 1 >= e.n) { const q = next(e); open(q); want = { e: q, i: 0 }; } else want = { e, i: i + 1, pre: want.pre }; } }
function onW(ev) { const m = ev.data; if (!m.bar || m.bar.gen !== gen || !on) return; const b = m.bar, e = slots.get(b.sid), t = e.t + b.i * e.bar;
  if (!started && t < now() + .12) { ahead = Math.max(0, ahead - e.bar); ask(); return; }
  if (e.cut && b.i === e.n - 1) b.fade = true; const gap = b.i === e.n - 1 ? Math.round((next(e).t - e.end) * CORE.SR) : 0; if (gap > 0) { b.stems = b.stems.map(x => { const y = new Float32Array(x.length + gap); y.set(x); return y; }); b.len += gap; } /* wait for the hour, so nobody runs ahead */ bars.set(b.sid + ':' + b.i, { ev: b.ev, len: b.len, n: b.n }); while (bars.size > 30) bars.delete(bars.keys().next().value);
  node.port.postMessage({ bar: b }, b.stems.map(x => x.buffer)); if (!started) { started = true; const g = gen; stT = setTimeout(() => { if (on && g === gen) { send({ on: true }); paint(); } }, Math.max(0, (t - now()) * 1000)); } }
function onN(ev) { const m = ev.data; if (m.s) { S = m; last = { t: performance.now(), pos: m.pos }; return; } if (!('at' in m)) return; const e = slots.get(m.sid); if (!e) return; ahead = Math.max(0, ahead - e.bar); at = m.at; hitI = 0; last = { t: performance.now(), pos: 0 };
  if (cur !== e) { if (m.at === 0 && e.id % 100 % 3 === 0) { send({ shots: [IDENT(e.song)] }); send({ hit: 0, gain: .8 }); } cur = e; sec = -1; VIEW.own(e.song); paint(); for (const k of slots.keys()) if (k < e.id - 1) slots.delete(k); }
  const late = now() - (e.t + m.at * e.bar); if (Math.abs(late) > 4) { tune0(); return; } /* the computer slept, or could not keep up */
  const w = CORE.where(e.song, at); if (w && w.k !== sec) { sec = w.k; VIEW.section(w.sec.name, w.sec.energy, e.song, w.k); } else if (w && w.j % 4 === 0) { VIEW.cut(w.sec.energy, w.sec.energy > .6); if (w.j % 8 === 0) VIEW.frameUp(w.sec.energy, e.song, w.k, w.j); } ask(); }
function tune0() { fresh(); tune(); }
function fresh() { if (node) { node.port.onmessage = null; node.disconnect(); } node = new AudioWorkletNode(ctx, 'unhandled', { numberOfInputs: 0, outputChannelCount: [2] }); node.port.onmessage = onN; node.connect(out); at = -1; S = { op: -1, lag: 0 }; }
let out, el;
async function play() { on = true; paint(); count('radio-play', 'Play'); if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC({ sampleRate: 44100, latencyHint: 'playback' }); ctx.resume(); out = ctx.destination;
    if (matchMedia('(pointer:coarse)').matches) { const n = 80000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); el.loop = true; el.play().catch(() => {}); } /* ten silent seconds in a loop tell the phone this is a player; the music goes straight to the speaker, with its deep buffer, and never through this element */
    for (const f of ['core.js', 'worklet.js']) try { await ctx.audioWorklet.addModule(f + VER); } catch (_) { const u = URL.createObjectURL(new Blob([await (await fetch(f + VER)).text()], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(u); }
    if ('mediaSession' in navigator) { navigator.mediaSession.setActionHandler('play', () => on || play()); navigator.mediaSession.setActionHandler('pause', () => on && stop()); } }
  ctx.resume(); if (el) el.play().catch(() => {}); if (!on) return; tune0(); }
function stop() { on = false; gen++; clearTimeout(stT); send({ on: false }); setTimeout(() => { if (!on && ctx) { ctx.suspend(); if (el) el.pause(); } }, 400); want = null; cur = null; paint(); }
/* ---------- counting, without cookies or anything about who listens: visits, plays and how long they stay. Off until there is a code in the page ---------- */
const CODE = (document.querySelector('meta[name=goatcounter]') || {}).content, count = (path, title) => { if (CODE && window.goatcounter && goatcounter.count) goatcounter.count({ path, title, event: true }); };
if (CODE) { const s = document.createElement('script'); s.async = true; s.dataset.goatcounter = `https://${CODE}.goatcounter.com/count`; s.src = 'https://gc.zgo.at/count.js'; document.head.append(s); }
let mins = 0, t0 = 0; setInterval(() => { const n = Date.now(); if (on && cur && t0) { const a = Math.floor(mins), b = Math.floor(mins += Math.min(2, (n - t0) / 6e4)); for (const m of [1, 5, 15, 30, 60, 120]) if (a < m && b >= m) count(`radio-${m}-min`, `Listened ${m} min`); } t0 = n; }, 15e3);
/* ---------- what you read ---------- */
function paint() { document.body.classList.toggle('on', on); $('pl').setAttribute('aria-label', on ? T('Parar', 'Stop') : T('Escuchar', 'Play')); const e = on && cur || slot(now()), s = e.song, [c, w] = s.name.split(' · '); $('nm').textContent = w; $('mt').textContent = on && !cur ? T('Sintonizando', 'Tuning in') : on ? `${c}, ${s.bpm} BPM` : T('Suena ahora, para todos a la vez', 'On now, the same for everyone'); const q = next(e); $('nx').textContent = `${hm(q.t)}  ${q.song.name.split(' · ')[1]}`; paint.e = e;
  if ('mediaSession' in navigator && on && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: w, artist: 'MITSAKE RADIO', album: c }); }
function list() { const t = now(), h = Math.floor(t / HR), a = hour(h - 1).concat(hour(h), hour(h + 1)), i = a.indexOf(slot(t)); $('li').innerHTML = ''; a.slice(Math.max(0, i - 8), i + 9).forEach(e => { const l = document.createElement('li'); l.innerHTML = '<span></span><b></b><span></span>'; l.children[0].textContent = hm(e.t); l.children[1].textContent = e.song.name.split(' · ')[1]; l.children[2].textContent = ms(e.n * e.bar); if (e === a[i]) l.className = 'c'; $('li').append(l); }); const c = $('li').querySelector('.c'); if (c) c.scrollIntoView({ block: 'center' }); }
$('lt').textContent = T('PROGRAMA', 'PROGRAMME'); $('bl').textContent = T('PROGRAMA', 'PROGRAMME'); $('lc').textContent = T('CERRAR', 'CLOSE'); $('sh').textContent = T('COMPARTIR', 'SHARE'); $('sh').onclick = async () => { count('radio-share', 'Share'); const u = (document.querySelector('link[rel=canonical]') || location).href; try { if (navigator.share) return await navigator.share({ title: 'MITSAKE RADIO', url: u }); await navigator.clipboard.writeText(u); $('sh').textContent = T('COPIADO', 'COPIED'); } catch (e) { if (e.name !== 'AbortError') $('sh').textContent = u.replace(/^https?:\/\//, ''); return; } setTimeout(() => { $('sh').textContent = T('COMPARTIR', 'SHARE'); }, 2200); };
$('dn').onclick = () => $('about').scrollIntoView({ behavior: CALM ? 'auto' : 'smooth' });
$('bl').onclick = () => { $('ls').hidden = false; list(); }; $('lc').onclick = () => { $('ls').hidden = true; };
$('pl').onclick = () => on ? stop() : play().catch(e => { on = false; paint(); $('mt').textContent = T('No arranca el sonido: ', 'The sound will not start: ') + e.message; });
addEventListener('keydown', e => { if (e.key === ' ' && e.target === document.body && scrollY < 80) { e.preventDefault(); $('pl').click(); } });
/* ---------- picture ---------- */
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches; let neg = null, dk = 0; function loop() { requestAnimationFrame(loop); const n = performance.now(), t = now(); if (n - dk > 500) { dk = n; window.DOCK = 0; $('ck').textContent = hm(t); if (!(on && cur) && paint.e !== slot(t)) { paint(); } }
  const e = on && cur || paint.e; if (e) $('bar').firstChild.style.width = Math.max(0, Math.min(100, (t - e.t) / (e.n * e.bar) * 100)) + '%';
  if (on && cur && at >= 0) { const b = bars.get(cur.id + ':' + at), w = CORE.where(cur.song, at); if (b) { const p = Math.min(1, last.pos + (n - last.t) / 1000 / (b.len / 44100)); if (!b.o) b.o = b.ev.slice().sort((x, y) => x.s - y.s); while (hitI < b.o.length && b.o[hitI].s / b.n <= p) { const h = b.o[hitI++]; if (!CALM) VIEW.hit(h, w ? w.sec.energy : .5); } } }
  if (scrollY > innerHeight) return; const r = VIEW.frame(n / 1000, { op: on && at >= 0 && !CALM ? S.op : -1, lag: S.lag, a: S.a, age: S.age || 0, play: on, frozen: false }); if (r !== undefined && r !== neg) { neg = r; document.body.classList.toggle('neg', !!r); } }
/* ---------- start ---------- */
async function boot() {
  $('mt').textContent = T('Cargando', 'Loading'); const core = new Promise((r, x) => { const s = document.createElement('script'); s.src = 'core.js' + VER; s.onload = r; s.onerror = x; document.body.append(s); });
  const pic = VIEW.init($('cv')).then(() => loop()).catch(() => loop()); await core;
  try { const a = Date.now(), r = await fetch('index.html?t=' + a, { method: 'HEAD', cache: 'no-store' }), d = Date.parse(r.headers.get('date')); if (d && Math.abs(d - Date.now()) > 15e3 && !+r.headers.get('age')) off = (d - (a + Date.now()) / 2) / 1000; } catch (_) {}
  paint(); const list = await (await fetch('sounds.json' + VER)).json(), oc = new OfflineAudioContext(2, 1, 44100); BK = {}; let k = 0; $('mt').textContent = T('Cargando', 'Loading');
  for (const { id, mp3 } of list) { const u = Uint8Array.from(atob(mp3), c => c.charCodeAt(0)), b = await new Promise((a, z) => { const p = oc.decodeAudioData(u.buffer, a, z); if (p && p.then) p.then(a, z); }); BK[id] = b.numberOfChannels > 1 && /^(pad|str|trem|tex)/.test(id) ? [b.getChannelData(0).slice(), b.getChannelData(1).slice()] : [b.getChannelData(0).slice()]; $('mt').textContent = T('Cargando ', 'Loading ') + Math.round(++k / list.length * 100) + '%'; }
  W = new Worker('worker.js' + VER); W.onmessage = e => { if (e.data.ready) { $('pl').disabled = false; paint(); W.onmessage = onW; } }; W.postMessage({ bank: BK }); BK = null; await pic; VIEW.title('MITSAKE', ''); }
window.__r = { slot, hour, now, get cur() { return cur; }, get at() { return at; }, get S() { return S; }, get ahead() { return ahead; }, shift: s => { off += s; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && on && ctx && ctx.state !== 'running') ctx.resume(); });
boot().catch(e => { $('mt').textContent = T('No se ha podido cargar: ', 'It could not load: ') + e.message; });
}
