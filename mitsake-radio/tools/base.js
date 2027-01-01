/* MITSAKE RADIO · no server: the clock writes the programme. Every hour is composed from its own number,
   so every listener gets the same songs at the same second and each browser plays them for itself. */
'use strict';
{
const $ = i => document.getElementById(i), ES = /^es/i.test(navigator.language || ''), T = (es, en) => ES ? es : en, HR = 3600, AHEAD = 20;
let off = 0; const now = () => Date.now() / 1000 + off; /* seconds, corrected with the clock of whoever serves the page */
const hm = t => new Date((t - off) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }), ms = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/* ---------- the programme ---------- */
const PG = new Map();
function hour(h) { if (PG.has(h)) return PG.get(h); const a = [], end = (h + 1) * HR; let t = h * HR, p = null, k = 0;
  const len = s => CORE.total(s) * s.bar / CORE.SR, pick = m => CORE.best(CORE.hash(h, a.length, 7, m) % 1e9, p);
  while (end - t > 20) { const rem = end - t; let s = pick(0); /* the last songs are chosen by length, so the hour closes without a hole */
    if (rem < 760) { let b = -1e9; for (let m = 0; m < 50; m++) { const c = pick(m), r = rem - len(c), w = r <= 0 ? r * .2 : -Math.min(...[[125, 185], [265, 370], [400, 999]].map(([x, y]) => r < x ? x - r : r > y ? r - y : 0)); if (w > b) { b = w; s = c; } if (w > -2) break; } }
    s.name = s.name.split(' · ')[0] + ' · ' + CORE.title((h * 28 + a.length) % 6557);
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
  if (e.cut && b.i === e.n - 1) b.fade = true; bars.set(b.sid + ':' + b.i, { ev: b.ev, len: b.len, n: b.n }); while (bars.size > 30) bars.delete(bars.keys().next().value);
  node.port.postMessage({ bar: b }, b.stems.map(x => x.buffer)); if (!started) { started = true; const g = gen; stT = setTimeout(() => { if (on && g === gen) { send({ on: true }); paint(); } }, Math.max(0, (t - now()) * 1000)); } }
function onN(ev) { const m = ev.data; if (m.s) { S = m; last = { t: performance.now(), pos: m.pos }; return; } if (!('at' in m)) return; const e = slots.get(m.sid); if (!e) return; ahead = Math.max(0, ahead - e.bar); at = m.at; hitI = 0; last = { t: performance.now(), pos: 0 };
  if (cur !== e) { cur = e; sec = -1; VIEW.own(e.song); paint(); for (const k of slots.keys()) if (k < e.id - 1) slots.delete(k); }
  const late = now() - (e.t + m.at * e.bar); if (Math.abs(late) > 4) { tune0(); return; } /* the computer slept, or could not keep up */
  const w = CORE.where(e.song, at); if (w && w.k !== sec) { sec = w.k; VIEW.section(w.sec.name, w.sec.energy, e.song, w.k); } else if (w && w.j % 4 === 0) { VIEW.cut(w.sec.energy, w.sec.energy > .6); if (w.j % 8 === 0) VIEW.frameUp(w.sec.energy, e.song, w.k, w.j); } ask(); }
function tune0() { fresh(); tune(); }
function fresh() { if (node) { node.port.onmessage = null; node.disconnect(); } node = new AudioWorkletNode(ctx, 'unhandled', { numberOfInputs: 0, outputChannelCount: [2] }); node.port.onmessage = onN; node.connect(out); at = -1; S = { op: -1, lag: 0 }; }
let out, el;
async function play() { on = true; paint(); if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC({ sampleRate: 44100, latencyHint: 'playback' }); ctx.resume(); out = ctx.destination;
    if (matchMedia('(pointer:coarse)').matches) { const n = 80000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); el.loop = true; el.play().catch(() => {}); } /* ten silent seconds in a loop tell the phone this is a player; the music goes straight to the speaker, with its deep buffer, and never through this element */
    for (const f of ['core.js', 'worklet.js']) try { await ctx.audioWorklet.addModule(f + VER); } catch (_) { const u = URL.createObjectURL(new Blob([await (await fetch(f + VER)).text()], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(u); }
    if ('mediaSession' in navigator) { navigator.mediaSession.setActionHandler('play', () => on || play()); navigator.mediaSession.setActionHandler('pause', () => on && stop()); } }
  ctx.resume(); if (el) el.play().catch(() => {}); if (!on) return; tune0(); }
function stop() { on = false; gen++; clearTimeout(stT); send({ on: false }); setTimeout(() => { if (!on && ctx) { ctx.suspend(); if (el) el.pause(); } }, 400); want = null; cur = null; paint(); }
/* ---------- the ones worth keeping: a list that lives in this browser and nowhere else ---------- */
const LK = new Map(); try { for (const x of JSON.parse(localStorage.mitsakeLikes || '[]')) LK.set(x.id, x); } catch (_) {}
const HEART = '<svg viewBox="0 0 24 22" width="24" height="22" aria-hidden="true"><path d="M12 20.5 2.6 11.2a5.6 5.6 0 0 1 0-8 5.7 5.7 0 0 1 8 0L12 4.6l1.4-1.4a5.7 5.7 0 0 1 8 0 5.6 5.6 0 0 1 0 8z"/></svg>';
const like = e => { if (LK.has(e.id)) LK.delete(e.id); else { const [c, w] = e.song.name.split(' · '); LK.set(e.id, { id: e.id, w, c, seed: e.song.seed, bpm: e.song.bpm, t: Math.round(e.t), v: VER.replace(/\D/g, '') }); } try { localStorage.mitsakeLikes = JSON.stringify([...LK.values()].slice(-500)); } catch (_) {} };
const heart = (b, e, w) => { const y = LK.has(e.id); b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', (y ? T('Quitar de me gusta: ', 'Remove from liked: ') : T('Me gusta: ', 'Like: ')) + w); };
/* ---------- what you read ---------- */
function paint() { document.body.classList.toggle('on', on); $('pl').setAttribute('aria-label', on ? T('Parar', 'Stop') : T('Escuchar', 'Play')); const e = on && cur || slot(now()), s = e.song, [c, w] = s.name.split(' · '); { const q = $('nm'); if (q.dataset.w !== w + innerWidth) { q.dataset.w = w + innerWidth; q.textContent = w; q.style.fontSize = ''; const k = q.clientWidth / q.scrollWidth; if (k < 1) q.style.fontSize = Math.floor(parseFloat(getComputedStyle(q).fontSize) * k * .98) + 'px'; } } heart($('lk'), e, w); $('mt').textContent = on && !cur ? T('Sintonizando', 'Tuning in') : on ? `${c}, ${s.bpm} BPM` : T('Suena ahora, para todos a la vez', 'On now, the same for everyone'); const q = next(e); $('nx').textContent = `${hm(q.t)}  ${q.song.name.split(' · ')[1]}`; paint.e = e;
  if ('mediaSession' in navigator && on && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: w, artist: 'MITSAKE RADIO', album: c }); }
let tab = 0;
function row(e, w, dur, hot) { const l = document.createElement('li'); l.innerHTML = '<span></span><b></b><span></span><button class="hb">' + HEART + '</button>'; l.children[0].textContent = e.when || hm(e.t); l.children[1].textContent = w; l.children[2].textContent = dur; const h = l.children[3]; heart(h, e, w); h.onclick = () => { like(e); heart(h, e, w); paint(); if (tab) list(); }; if (hot) l.className = 'c'; $('li').append(l); }
function list() { $('li').innerHTML = ''; $('tp').setAttribute('aria-pressed', !tab); $('tl').setAttribute('aria-pressed', !!tab); $('tl').textContent = T('ME GUSTA', 'LIKED') + (LK.size ? ' ' + LK.size : ''); $('cp').hidden = !tab || !LK.size; $('no').hidden = !tab || LK.size > 0;
  if (tab) { [...LK.values()].reverse().forEach(x => { const d = new Date(x.t * 1000); row({ id: x.id, t: x.t, when: d.toLocaleDateString([], { day: '2-digit', month: '2-digit' }), song: { name: x.c + ' · ' + x.w, seed: x.seed, bpm: x.bpm } }, x.w, x.bpm + ' BPM'); }); return; }
  const t = now(), h = Math.floor(t / HR), a = hour(h - 1).concat(hour(h), hour(h + 1)), i = a.indexOf(slot(t)); a.slice(Math.max(0, i - 8), i + 9).forEach(e => row(e, e.song.name.split(' · ')[1], ms(e.n * e.bar), e === a[i])); const c = $('li').querySelector('.c'); if (c) c.scrollIntoView({ block: 'center' }); }
$('lk').innerHTML = HEART; $('lk').onclick = () => { const e = on && cur || slot(now()); like(e); paint(); };
$('tp').textContent = T('PROGRAMA', 'PROGRAMME'); $('tp').onclick = () => { tab = 0; list(); }; $('tl').onclick = () => { tab = 1; list(); }; $('no').textContent = T('Toca el corazón mientras suena una canción y se quedará aquí.', 'Tap the heart while a song is playing and it will stay here.');
$('cp').textContent = T('COPIAR LISTA', 'COPY LIST'); $('cp').onclick = async () => { const x = [...LK.values()].map(q => `${q.w}, ${q.c}, ${new Date(q.t * 1000).toISOString().slice(0, 16)}Z, ${q.seed}, v${q.v}`).join('\n'); try { await navigator.clipboard.writeText('MITSAKE RADIO\n' + x); $('cp').textContent = T('COPIADA', 'COPIED'); } catch (_) { $('cp').textContent = T('NO SE HA PODIDO COPIAR', 'COULD NOT COPY'); } setTimeout(() => { $('cp').textContent = T('COPIAR LISTA', 'COPY LIST'); }, 2200); };
$('bl').textContent = T('PROGRAMA', 'PROGRAMME'); $('lc').textContent = T('CERRAR', 'CLOSE'); $('bl').onclick = () => { $('ls').hidden = false; tab = 0; list(); }; $('lc').onclick = () => { $('ls').hidden = true; };
$('pl').onclick = () => on ? stop() : play().catch(e => { on = false; paint(); $('mt').textContent = T('No arranca el sonido: ', 'The sound will not start: ') + e.message; });
addEventListener('keydown', e => { if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('pl').click(); } });
/* ---------- picture ---------- */
let neg = null, dk = 0; function loop() { requestAnimationFrame(loop); const n = performance.now(), t = now(); if (n - dk > 500) { dk = n; window.DOCK = $('dock').offsetHeight / innerHeight; $('ck').textContent = hm(t); if (!(on && cur) && paint.e !== slot(t)) { paint(); } }
  const e = on && cur || paint.e; if (e) $('bar').firstChild.style.width = Math.max(0, Math.min(100, (t - e.t) / (e.n * e.bar) * 100)) + '%';
  if (on && cur && at >= 0) { const b = bars.get(cur.id + ':' + at), w = CORE.where(cur.song, at); if (b) { const p = Math.min(1, last.pos + (n - last.t) / 1000 / (b.len / 44100)); if (!b.o) b.o = b.ev.slice().sort((x, y) => x.s - y.s); while (hitI < b.o.length && b.o[hitI].s / b.n <= p) VIEW.hit(b.o[hitI++], w ? w.sec.energy : .5); } }
  const r = VIEW.frame(n / 1000, { op: on && at >= 0 ? S.op : -1, lag: S.lag, a: S.a, age: S.age || 0, play: on, frozen: false }); if (r !== undefined && r !== neg) { neg = r; document.body.classList.toggle('neg', !!r); } }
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
