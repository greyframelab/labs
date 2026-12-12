// VØID_LOOM · STATIC — captura real cada hora.
// Graba ~60 s del waterfall (0–30 MHz, 1024 bins) de un KiwiSDR público y el audio AM
// de la señal más fuerte. Lo deja en ./salida/ para publicarlo en la rama static-datos.
// Una sola conexión por hora: no ocupa plazas de los receptores de voluntarios.
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = process.env.SALIDA || 'salida';
const SEG_WF = Number(process.env.SEG_WF || 60);     // segundos de waterfall
const SEG_AU = Number(process.env.SEG_AU || 30);     // segundos de audio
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
    const t = setTimeout(() => { try { ws.close(); } catch {} rej(new Error('timeout')); }, 8000);
    ws.onopen = () => { clearTimeout(t); res(ws); };
    ws.onerror = () => { clearTimeout(t); rej(new Error('ws error')); };
  });
}

const tag = b => String.fromCharCode(b[0], b[1], b[2]);
const msgText = b => new TextDecoder().decode(b.subarray(4));

// ---------- waterfall ----------
async function waterfall(rx) {
  let ws = null, ruta = null;
  for (const r of rutas(rx.url)) { try { ws = await abrir(r + '/W/F'); ruta = r; break; } catch {} }
  if (!ws) throw new Error('no conecta');
  const filas = []; let malo = '';
  ws.onmessage = ev => {
    const b = new Uint8Array(ev.data); const t = tag(b);
    if (t === 'W/F' && b.length >= 16 + 1024) filas.push({ t: Date.now(), d: b.slice(16, 16 + 1024) });
    else if (t === 'MSG') { const m = msgText(b); if (/\bbadp=1\b|\btoo_busy=[1-9]|\bdown=1|\binactivity_timeout|\bredirect=/.test(m)) malo = m; }
  };
  const s = m => ws.send(m);
  s('SET auth t=kiwi p=#'); s(`SET ident_user=${IDENT}`); s('SET zoom=0 start=0');
  s('SET maxdb=-10 mindb=-110'); s('SET wf_speed=4'); s('SET wf_comp=0'); s('SET interp=13');
  const t0 = Date.now(); let cerrado = false;
  ws.onclose = () => { cerrado = true; };
  while (Date.now() - t0 < SEG_WF * 1000 && !cerrado && !malo) { s('SET keepalive'); await espera(2500); }
  try { ws.close(); } catch {}
  if (malo) throw new Error('receptor: ' + malo);
  log(`waterfall: ${filas.length} filas en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return { filas, ruta };
}

// señal dominante: el bin más fuerte sobre su suelo local, entre 2 y 30 MHz
function dominante(filas) {
  const N = 1024, media = new Float32Array(N);
  for (const f of filas) for (let i = 0; i < N; i++) media[i] += f.d[i] / filas.length;
  const sorted = Array.from(media).sort((a, b) => a - b); const suelo = sorted[Math.floor(N * 0.4)];
  let best = -1, bv = -1e9;
  for (let i = Math.floor(2 / 30 * N); i < N - 2; i++) if (media[i] - suelo > bv) { bv = media[i] - suelo; best = i; }
  return { bin: best, mhz: (best + 0.5) * 30 / N, db: bv, suelo };
}

// ---------- audio AM de la señal dominante ----------
async function audio(ruta, khz) {
  const ws = await abrir(ruta + '/SND');
  const trozos = []; let sr = 12000;
  ws.onmessage = ev => {
    const b = new Uint8Array(ev.data); const t = tag(b);
    if (t === 'SND') {
      const d = b.subarray(10); const n = d.length >> 1; const pcm = new Int16Array(n);
      for (let i = 0; i < n; i++) pcm[i] = (d[2 * i] << 8 | d[2 * i + 1]) << 16 >> 16;   // big-endian
      trozos.push(pcm);
    } else if (t === 'MSG') {
      const m = msgText(b); const r = m.match(/sample_rate=([\d.]+)/); if (r) sr = Math.round(+r[1]);
      if (/audio_init|sample_rate/.test(m)) ws.send('SET AR OK in=12000 out=44100');
    }
  };
  const s = m => ws.send(m);
  s('SET auth t=kiwi p=#'); s(`SET ident_user=${IDENT}`); s('SET compression=0');
  s(`SET mod=am low_cut=-4900 high_cut=4900 freq=${khz.toFixed(3)}`);
  s('SET agc=1 hang=0 thresh=-100 slope=6 decay=1000 manGain=50'); s('SET squelch=0 max=0');
  s('SET AR OK in=12000 out=44100');
  const t0 = Date.now(); let cerrado = false; ws.onclose = () => { cerrado = true; };
  while (Date.now() - t0 < SEG_AU * 1000 && !cerrado) { s('SET keepalive'); await espera(2500); }
  try { ws.close(); } catch {}
  const n = trozos.reduce((a, c) => a + c.length, 0); const out = new Int16Array(n);
  let o = 0; for (const c of trozos) { out.set(c, o); o += c.length; }
  log(`audio: ${(n / sr).toFixed(1)} s a ${sr} Hz`);
  return { pcm: out, sr };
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
let hecho = false;
for (const rx of lista.slice(0, 8)) {
  try {
    log('probando', rx.name.slice(0, 60), rx.url);
    const { filas, ruta } = await waterfall(rx);
    if (filas.length < 100) throw new Error('pocas filas: ' + filas.length);
    const dom = dominante(filas);
    log(`dominante ${dom.mhz.toFixed(3)} MHz +${dom.db.toFixed(1)} dB`);
    let au = null;
    try { au = await audio(ruta, dom.mhz * 1000); } catch (e) { log('audio falló:', e.message); }
    // filas a 8 por segundo, como guarda la app
    const sel = []; let next = filas[0].t;
    for (const f of filas) if (f.t >= next) { sel.push(f.d); next += 125; }
    const bin = Buffer.alloc(sel.length * 1024); sel.forEach((d, i) => bin.set(d, i * 1024));
    writeFileSync(`${OUT}/wf.bin`, bin);
    if (au && au.pcm.length > au.sr) writeFileSync(`${OUT}/audio.wav`, wav(au.pcm, au.sr));
    const gps = (rx.gps || '').match(/-?[\d.]+/g) || [];
    const meta = {
      t_utc: new Date(filas[0].t).toISOString(), segundos: (filas.at(-1).t - filas[0].t) / 1000,
      receptor: { nombre: rx.name, lugar: rx.loc, lat: +gps[0], lon: +gps[1], url: rx.url },
      waterfall: { archivo: 'wf.bin', filas: sel.length, fps: 8, bins: 1024, mhz: [0, 30], db: [-110, -10], codigo: 'dB = valor - 255' },
      dominante: { mhz: +dom.mhz.toFixed(4), db_sobre_suelo: +dom.db.toFixed(1) },
      audio: au && au.pcm.length > au.sr ? { archivo: 'audio.wav', sr: au.sr, modo: 'AM', khz: +(dom.mhz * 1000).toFixed(3), segundos: +(au.pcm.length / au.sr).toFixed(1) } : null,
    };
    writeFileSync(`${OUT}/latest.json`, JSON.stringify(meta, null, 2));
    log('OK', JSON.stringify(meta.receptor), meta.audio ? 'con audio' : 'sin audio');
    hecho = true; break;
  } catch (e) { log('falló:', e.message); }
}
if (!hecho) { console.error('ningún receptor respondió'); process.exit(1); }
