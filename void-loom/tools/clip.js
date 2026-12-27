// VØID_LOOM · graba un clip de un instrumento tocando solo, con su propio motor y sin tarjeta de sonido (sin cortes).
// Cambia el AudioContext de la página por uno que se renderiza por pasos y mueve sus temporizadores con ese mismo reloj.
// Uso (desde la raíz del repo): node void-loom/tools/clip.js <hotplug|blind-spot|out-of-true|sever> <segundos> <semilla> <salida.wav>
// Necesita playwright (PW=ruta) y Chrome (CHROME=ruta).
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.css': 'text/css', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' };
const PIEZAS = { // cómo se enciende cada uno
  // marca: [archivo, texto, cambio] expone el estado al servirlo; dato: lo que se apunta cada segundo (tempo y tono)
  'hotplug': { url: 'hotplug/index.html', marca: ['hotplug/engine.js', 'const KT=[0]', 'const KT=window.__KT=[0]', 'S.step=ST;', 'S.step=window.__ST=ST;'], dato: `[15/window.__ST, window.__KT[0]]`, on: `document.getElementById('go').click()` },
  'blind-spot': { url: 'blind-spot/index.html', listo: `!document.getElementById('go').disabled`, on: `document.getElementById('go').click()` },
  'out-of-true': { url: 'out-of-true/index.html', marca: ['out-of-true/engine.js', 'this.bpm = 96;', 'window.__E = this; this.bpm = 96;'], dato: `[window.__E.bpm, window.__E.root]`, on: `(document.getElementById('go')||document.querySelector('#start button, button')).click()` },
  'sever': { url: 'sever/index.html', marca: ['sever/index.html', 'const P = {', 'const P = window.__P = {', 'let playing = false, step', 'window.__bpm = () => bpm; let playing = false, step'], dato: `[Math.round(window.__bpm()), window.__P.root, window.__P.world]`, on: `document.getElementById('gate').click()`, luego: `document.getElementById('auto').click()` },
};
function reloj({ dur, seed, dato }) {
  let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const SR = 48000, OAC = window.OfflineAudioContext, rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window), rPN = performance.now.bind(performance);
  const T = new Map(); let id = 1e6, virt = false, vt = 0, base = 0, raf = new Map(), pend = 0; const R = (window.__R = { ctx: null, t: 0, log: [] });
  const arma = (k) => { const o = T.get(k); if (!virt) o.r = rST(() => dispara(k), o.ms); };
  const dispara = (k) => { const o = T.get(k); if (!o) return; if (o.rep) { o.due += Math.max(1, o.ms); arma(k); } else T.delete(k); try { typeof o.f === 'function' && o.f(...o.a); } catch (e) { console.error(e); } };
  const nuevo = (f, ms, a, rep) => { const k = ++id; T.set(k, { f, ms: Math.max(rep ? 4 : 0, +ms || 0), a, rep, due: performance.now() + (+ms || 0) }); arma(k); return k; };
  window.setTimeout = (f, ms, ...a) => nuevo(f, ms, a, false); window.setInterval = (f, ms, ...a) => nuevo(f, ms, a, true);
  window.clearTimeout = window.clearInterval = (k) => { const o = T.get(k); if (o) { rCT(o.r); T.delete(k); } };
  performance.now = () => (virt ? base + vt * 1000 : rPN());
  const rRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { const k = ++id; raf.set(k, f); if (!virt) rRAF(() => { if (virt || !raf.has(k)) return; raf.delete(k); f(performance.now()); }); return k; };
  window.cancelAnimationFrame = (k) => raf.delete(k);
  window.Worker = class { constructor() { this.k = 0; } postMessage(m) { clearInterval(this.k); if (m) this.k = setInterval(() => this.onmessage && this.onmessage({ data: 0 }), 20); } terminate() { clearInterval(this.k); } };
  class Ctx extends OAC { constructor() { super(2, SR * dur, SR); R.ctx = this; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); } get state() { return 'running'; } get baseLatency() { return 0; } get outputLatency() { return 0; }
    decodeAudioData(...x) { pend++; const p = super.decodeAudioData(...x); p.then(() => pend--, () => pend--); return p; } }
  window.AudioContext = window.webkitAudioContext = Ctx;
  const cede = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  const Q = 512;                                                   // paso del reloj: 10,7 ms
  R.rueda = async () => {
    const c = R.ctx, sus = OAC.prototype.suspend, res = OAC.prototype.resume; base = rPN(); virt = true; for (const o of T.values()) rCT(o.r);
    for (const o of T.values()) o.due = base + Math.min(o.ms, Math.max(0, o.due - base));
    let n = 0; const tot = SR * dur;
    const paso = async () => { vt = n / SR; R.t = vt; const now = base + vt * 1000;
      for (let v = 0; v < 6; v++) { const L = [...T].filter(([, o]) => o.due <= now).sort((x, y) => x[1].due - y[1].due); if (!L.length) break; for (const [k] of L) dispara(k); for (const o of T.values()) if (o.rep && o.due < now - 200) o.due = now; }
      if ((n / Q) % 6 === 0) { const F = [...raf.values()]; raf.clear(); for (const f of F) try { f(now); } catch (e) { console.error(e); } }
      if (dato && n % (SR * 1.024 | 0) < Q) try { R.log.push([+vt.toFixed(1), ...(0, eval)(dato)]); } catch (e) { R.log.push([+vt.toFixed(1), String(e)]); }
      await cede(); let g = 0; while (pend > 0 && g++ < 4000) await new Promise((r) => rST(r, 1));
      n += Q; if (n < tot) sus.call(c, n / SR).then(paso); await res.call(c).catch(() => {}); };
    await cede(); sus.call(c, 0).then(paso); const b = await c.startRendering(), A = b.getChannelData(0), B = b.getChannelData(1), o = new Int16Array(b.length * 2);
    for (let i = 0; i < b.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, A[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, B[i])) * 32767; }
    R.pcm = new Uint8Array(o.buffer); return R.pcm.length; };
  R.trozo = (i, n) => { const u = R.pcm.subarray(i, i + n); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); };
}
(async () => {
  const [pz, dur, seed, out] = process.argv.slice(2), P = PIEZAS[pz], espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 360, height: 220 } }), p = await c.newPage();
  await c.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host !== 'localhost') return r.abort(); const f = path.join(RAIZ, decodeURIComponent(u.pathname)); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); let q = fs.readFileSync(f); const m = P.marca; if (m && u.pathname === '/' + m[0]) { q = q.toString(); for (let i = 1; i < m.length; i += 2) { if (!q.includes(m[i])) console.log('[!] no encuentro', m[i]); q = q.replace(m[i], m[i + 1]); } }
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: q }); });
  const E = {}; const err = (m) => { m = m.slice(0, 200); if (/GPU stall|GL Driver|WebSocket|ERR_FAILED|404/.test(m)) return; if (!E[m]) console.log('[!]', m); E[m] = 1; };
  p.on('pageerror', (e) => err(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && err(m.text()));
  await p.addInitScript(reloj, { dur: +dur, seed: +seed, dato: P.dato }); await p.goto('http://localhost/' + P.url, { waitUntil: 'load', timeout: 120000 }); await espera(1500);
  if (P.listo) await p.waitForFunction(P.listo, null, { timeout: 120000, polling: 300 });
  await p.evaluate(P.on); await espera(P.espera || 9000); if (P.luego) { await p.evaluate(P.luego); await espera(1500); }
  const n = await p.evaluate(() => (window.__R.ctx ? window.__R.rueda() : -1)); if (n < 0) throw new Error('no se ha creado el audio');
  const tr = []; for (let i = 0; i < n; i += 3e6) tr.push(Buffer.from(await p.evaluate(([i, k]) => window.__R.trozo(i, k), [i, 3e6]), 'base64'));
  const d = Buffer.concat(tr), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  fs.writeFileSync(out, Buffer.concat([h, d])); fs.writeFileSync(out.replace(/\.wav$/, '.json'), JSON.stringify(await p.evaluate(() => window.__R.log))); await b.close(); console.log('ok', out);
})().catch((e) => { console.error('fallo', e.message); process.exit(1); });
