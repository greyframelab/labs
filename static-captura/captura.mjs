// VØID_LOOM · STATIC — captura real cada hora.
// Graba ~60 s del waterfall (0–30 MHz, 1024 bins) de un KiwiSDR público y el audio AM
// de la señal más fuerte. Lo deja en ./salida/ para publicarlo en la rama static-datos.
// Una sola conexión por hora: no ocupa plazas de los receptores de voluntarios.
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = process.env.SALIDA || 'salida';
const SEG_WF = Number(process.env.SEG_WF || 60);     // segundos de waterfall
const SEG_AU = Number(process.env.SEG_AU || 30);     // segundos de audio que se guardan (de los ~40 s tras sintonizar)
const IDENT = 'VOID_LOOM-STATIC (1 captura/hora)';
mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const espera = ms => new Promise(r => setTimeout(r, ms));

async function receptores() {
  const txt = await (await fetch('http://rx.linkfanel.net/kiwisdr_com.js')).text();
  const i0 = txt.indexOf('['), i1 = txt.lastIndexOf(']');
  let arr;
  try { arr = Function('return ' + txt.slice(i0, i1 + 1))(); }
  catch (e) { console.error('lista ilegible:', txt.slice(0, 300)); throw e; }
  const ok = arr.filter(r => r.offline !== 'yes' && r.status === 'active'
    && /^0-3\d{7}$/.test(r.bands || '') && (+r.users_max - +r.users) >= 2 && r.gps);
  for (let i = ok.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ok[i], ok[j]] = [ok[j], ok[i]]; }
  return ok;
}

function rutas(url) {
  let base = url.replace(/^http/, 'ws').replace(/\/$/, '');
  if (!/:\d+$/.test(base)) base += ':8073';
  const ts = Date.now();
  return [`${base}/ws/kiwi/${ts}`, `${base}/kiwi/${ts}`];
}

function abrir(u) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(u); ws.binaryType = 'arraybuffer';
    const t = setTimeout(() => { try { ws.close(); } catch {} rej(new Error('timeout')); }, 10000);
    ws.onopen = () => { clearTimeout(t); res(ws); };
    ws.onerror = () => { clearTimeout(t); rej(new Error('ws error')); };
  });
}

const tag = b => String.fromCharCode(b[0], b[1], b[2]);
const msgText = b => new TextDecoder().decode(b.subarray(4));

// bandas de radiodifusión (AM): donde la señal más fuerte suele ser una voz o música, no un dato
const BANDAS = [[0.53, 1.71], [2.3, 2.5], [3.2, 3.4], [3.9, 4.0], [4.75, 5.06], [5.9, 6.2], [7.2, 7.45], [9.4, 9.9], [11.6, 12.1], [13.57, 13.87], [15.1, 15.8], [17.48, 17.9], [18.9, 19.02], [21.45, 21.85], [25.67, 26.1]];
function dominante(filas) {
  const N = 1024, media = new Float32Array(N);
  for (const f of filas) for (let i = 0; i < N; i++) media[i] += f.d[i] / filas.length;
  const sorted = Array.from(media).sort((a, b) => a - b); const suelo = sorted[Math.floor(N * 0.4)];
  let best = -1, bv = -1e9;
  for (const [lo, hi] of BANDAS) for (let i = Math.floor(lo / 30 * N); i <= Math.min(N - 1, Math.floor(hi / 30 * N)); i++) if (media[i] - suelo > bv) { bv = media[i] - suelo; best = i; }
  return { bin: best, mhz: (best + 0.5) * 30 / N, db: bv, suelo };
}

// ---------- una sesión: waterfall y audio a la vez (mismo timestamp, como el cliente web de Kiwi) ----------
async function sesion(rx) {
  let wf = null, base = null; const ts = Date.now();
  for (const r of rutas(rx.url)) { const rb = r.replace(/\/\d+$/, '/' + ts); try { wf = await abrir(rb + '/W/F'); base = rb; break; } catch {} }
  if (!wf) throw new Error('no conecta');
  const filas = []; let malo = '', cerradoW = false;
  wf.onmessage = ev => { const b = new Uint8Array(ev.data); const t = tag(b);
    if (t === 'W/F' && b.length >= 16 + 1024) filas.push({ t: Date.now(), d: b.slice(16, 16 + 1024) });
    else if (t === 'MSG') { const m = msgText(b); if (/\bbadp=1\b|\btoo_busy=[1-9]|\bdown=1|\binactivity_timeout|\bredirect=/.test(m)) malo = m; } };
  wf.onclose = () => { cerradoW = true; };
  for (const m of ['SET auth t=kiwi p=#', `SET ident_user=${IDENT}`, 'SET zoom=0 start=0', 'SET maxdb=-10 mindb=-110', 'SET wf_speed=4', 'SET wf_comp=0', 'SET interp=13']) wf.send(m);
  // audio: se abre enseguida en una frecuencia provisional y se resintoniza cuando se conoce la voz dominante
  let au = null, sr = 12000, trozos = [], desde = Infinity, khz = 9420;
  await espera(400);
  try { au = await abrir(base + '/SND'); } catch (e) { log('audio no abre:', e.message); }
  if (au) {
    au.onmessage = ev => { const b = new Uint8Array(ev.data); const t = tag(b);
      if (t === 'SND') { const d = b.subarray(10); const n = d.length >> 1; const pcm = new Int16Array(n);
        for (let i = 0; i < n; i++) pcm[i] = (d[2 * i] << 8 | d[2 * i + 1]) << 16 >> 16; if (Date.now() >= desde) trozos.push(pcm); }
      else if (t === 'MSG') { const m = msgText(b); const r = m.match(/sample_rate=([\d.]+)/); if (r) sr = Math.round(+r[1]);
        if (/audio_init|sample_rate/.test(m)) { try { au.send('SET AR OK in=12000 out=44100'); } catch {} } } };
    for (const m of ['SET auth t=kiwi p=#', `SET ident_user=${IDENT}`, 'SET compression=0', `SET mod=am low_cut=-4900 high_cut=4900 freq=${khz.toFixed(3)}`,
      'SET agc=1 hang=0 thresh=-100 slope=6 decay=1000 manGain=50', 'SET squelch=0 max=0', 'SET AR OK in=12000 out=44100']) au.send(m);
  }
  const t0 = Date.now(); let dom = null;
  while (Date.now() - t0 < SEG_WF * 1000 && !cerradoW && !malo) {
    try { wf.send('SET keepalive'); au && au.send('SET keepalive'); } catch {}
    if (!dom && Date.now() - t0 > 18000 && filas.length > 50) { dom = dominante(filas); khz = dom.mhz * 1000;
      log(`dominante ${dom.mhz.toFixed(3)} MHz +${dom.db.toFixed(1)} dB · sintonizando`);
      if (au) { try { au.send(`SET mod=am low_cut=-4900 high_cut=4900 freq=${khz.toFixed(3)}`); } catch {} desde = Date.now() + 1500; } }
    await espera(2000);
  }
  for (const w of [wf, au]) try { w && w.close(); } catch {}
  if (malo) throw new Error('receptor: ' + malo);
  log(`waterfall: ${filas.length} filas en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (!dom) dom = dominante(filas);
  const n = trozos.reduce((a, c) => a + c.length, 0), pcm = new Int16Array(n); let o = 0; for (const c of trozos) { pcm.set(c, o); o += c.length; }
  let rms = 0; for (let i = 0; i < n; i++) rms += pcm[i] * pcm[i]; rms = Math.sqrt(rms / Math.max(1, n));
  log(`audio: ${(n / sr).toFixed(1)} s a ${sr} Hz · rms ${rms.toFixed(0)}`);
  return { filas, dom, pcm, sr, rms };
}

function habla(pcm, sr) {
  const w = Math.floor(sr * 0.02), env = [];
  for (let i = 0; i + w <= pcm.length; i += w) { let a = 0; for (let j = 0; j < w; j++) a += Math.abs(pcm[i + j]); env.push(a / w); }
  if (env.length < 100) return 0;
  const m = env.reduce((a, b) => a + b, 0) / env.length; let v = 0; for (const e of env) v += (e - m) ** 2;
  const cv = Math.sqrt(v / env.length) / (m + 1e-9);
  // cuánta de esa variación cae entre 2 y 8 Hz (sílabas), frente a la lenta (desvanecimiento) y la rápida
  const box = (n) => env.map((_, i) => { let a = 0, c = 0; for (let k = Math.max(0, i - n); k <= Math.min(env.length - 1, i + n); k++) { a += env[k]; c++; } return a / c; });
  const lento = box(12), fino = box(1); let sil = 0, tot = 0;
  for (let i = 0; i < env.length; i++) { sil += (fino[i] - lento[i]) ** 2; tot += (env[i] - m) ** 2; }
  return +(cv * Math.sqrt(sil / (tot + 1e-9))).toFixed(3);
}

function wav(pcm, sr) {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++) b.writeInt16LE(pcm[i], 44 + 2 * i);
  return b;
}

const lista = await receptores();
log(`${lista.length} receptores con plazas libres`);
// se busca una voz: hasta 4 sesiones buenas; se queda la que más suena a habla
let mejor = null, buenas = 0;
for (const rx of lista.slice(0, 24)) {
  if (buenas >= 4 || (mejor && mejor.score >= 0.3)) break;
  try {
    log('probando', rx.name.slice(0, 60), rx.url);
    const r = await sesion(rx);
    if (r.filas.length < 100) throw new Error('pocas filas: ' + r.filas.length);
    if (r.pcm.length < r.sr * 10 || r.rms < 30) throw new Error('sin voz audible');
    if (r.dom.db < 12) throw new Error(`voz demasiado débil (${r.dom.db.toFixed(1)} dB)`);
    r.keep = r.pcm.subarray(Math.max(0, r.pcm.length - r.sr * SEG_AU)); r.score = habla(r.keep, r.sr); r.rx = rx; buenas++;
    log(`habla ${r.score}`);
    if (!mejor || r.score > mejor.score) mejor = r;
  } catch (e) { log('falló:', e.message); }
}
if (!mejor) { console.error('ningún receptor dio voz'); process.exit(1); }
{
  const { filas, dom, keep, sr, rx, score } = mejor;
  const sel = []; let next = filas[0].t;
  for (const f of filas) if (f.t >= next) { sel.push(f.d); next += 125; }
  const bin = Buffer.alloc(sel.length * 1024); sel.forEach((d, i) => bin.set(d, i * 1024));
  writeFileSync(`${OUT}/wf.bin`, bin);
  writeFileSync(`${OUT}/audio.wav`, wav(keep, sr));
  const gps = (rx.gps || '').match(/-?[\d.]+/g) || [];
  const meta = {
    t_utc: new Date(filas[0].t).toISOString(), segundos: (filas.at(-1).t - filas[0].t) / 1000,
    receptor: { nombre: rx.name, lugar: rx.loc, lat: +gps[0], lon: +gps[1], url: rx.url },
    waterfall: { archivo: 'wf.bin', filas: sel.length, fps: 8, bins: 1024, mhz: [0, 30], db: [-110, -10], codigo: 'dB = valor - 255' },
    dominante: { mhz: +dom.mhz.toFixed(4), db_sobre_suelo: +dom.db.toFixed(1) },
    audio: { archivo: 'audio.wav', sr, modo: 'AM', khz: +(dom.mhz * 1000).toFixed(3), segundos: +(keep.length / sr).toFixed(1), habla: score },
  };
  writeFileSync(`${OUT}/latest.json`, JSON.stringify(meta, null, 2));
  log('OK', JSON.stringify(meta.receptor), 'habla', score);
}
