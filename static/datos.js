// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · la FUENTE: el aire real (0–30 MHz) de receptores públicos KiwiSDR.
// APP  (static:)  en directo: el proceso principal escucha un receptor (waterfall + audio AM de la señal dominante)
//                 y la pieza lo recoge por el puente static://api/wf y static://api/au.
// WEB  (https)    real con retraso: cada hora una tarea de GitHub graba ~60 s de un receptor y los publica en la rama
//                 static-datos; la web los reproduce y dice cuándo y dónde se grabaron. Si no llega, usa la muestra
//                 real guardada junto a la pieza (Nairobi, 12 dic 2026).
import { NB } from './escena.js';
const RAW = 'https://raw.githubusercontent.com/greyframelab/labs/static-datos/';
const D0 = Math.floor((2 / 30) * NB);           // la voz se busca entre 2 y 30 MHz

// fila del waterfall (Uint8 de NB, dB + 255) → dB sobre el suelo x4 (0..255) y su media
export function aFila(raw) {
  const s = Array.from(raw).sort((a, b) => a - b), suelo = s[Math.floor(NB * 0.4)];
  const e = new Uint8Array(NB); let media = 0;
  for (let i = 0; i < NB; i++) { const v = raw[i] - suelo; media += Math.max(0, v); e[i] = Math.max(0, Math.min(255, v * 4)); }
  return { e, media: media / NB, suelo: suelo - 255 };
}

// la voz más fuerte del aire: el bin que más sobresale de media en las últimas filas
export function crearDominante(n = 64) {
  const acc = new Float32Array(NB), cola = [];
  return {
    añade(e) { cola.push(e); for (let i = 0; i < NB; i++) acc[i] += e[i]; if (cola.length > n) { const o = cola.shift(); for (let i = 0; i < NB; i++) acc[i] -= o[i]; } },
    get() { let b = -1, v = -1; for (let i = D0; i < NB - 2; i++) if (acc[i] > v) { v = acc[i]; b = i; }
      return { bin: b, u: (b + 0.5) / NB, mhz: ((b + 0.5) * 30) / NB, db: v / Math.max(1, cola.length) / 4 }; },
  };
}

const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function wav16(ab) {
  const dv = new DataView(ab); let sr = dv.getUint32(24, true), off = 12, dataOff = 44, len = ab.byteLength - 44;
  while (off < ab.byteLength - 8) { const id = String.fromCharCode(dv.getUint8(off), dv.getUint8(off + 1), dv.getUint8(off + 2), dv.getUint8(off + 3)), sz = dv.getUint32(off + 4, true);
    if (id === 'fmt ') sr = dv.getUint32(off + 12, true); if (id === 'data') { dataOff = off + 8; len = sz; break; } off += 8 + sz; }
  const n = len >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = dv.getInt16(dataOff + 2 * i, true) / 32768;
  return { x, sr };
}

export function crearDatos({ alFila, alEstado }) {
  const APP = location.protocol === 'static:';
  const st = { modo: APP ? 'VIVO' : 'GRABADO', vivo: false, receptor: null, filas: 0, cambios: 0, error: '', t_utc: null, muestra: false };
  const audio = { x: new Float32Array(12000 * 16), sr: 12000, n: 0, w: 0 };      // anillo de ~16 s de la voz
  const pushAudio = (y) => { for (let i = 0; i < y.length; i++) { audio.x[audio.w] = y[i]; audio.w = (audio.w + 1) % audio.x.length; } audio.n += y.length; };
  // 1 s de la voz más reciente (normalizado), para el muro
  const ventana = (seg = 1) => { const L = Math.min(audio.x.length, Math.floor(audio.sr * seg)), out = new Float32Array(L); let m = 1e-6, dc = 0;
    for (let i = 0; i < L; i++) { const v = audio.x[(audio.w - L + i + audio.x.length) % audio.x.length]; out[i] = v; dc += v; } dc /= L;
    for (let i = 0; i < L; i++) { out[i] -= dc; m = Math.max(m, Math.abs(out[i])); } for (let i = 0; i < L; i++) out[i] /= m; return out; };

  if (!APP) {
    (async () => {
      let meta, wf, au;
      try {
        meta = await (await fetch(RAW + 'latest.json', { cache: 'no-store' })).json();
        if (!meta.audio) throw new Error('captura sin voz');            // sin voz, la muestra guardada (que sí la tiene)
        wf = new Uint8Array(await (await fetch(RAW + 'wf.bin', { cache: 'no-store' })).arrayBuffer());
        au = meta.audio ? wav16(await (await fetch(RAW + 'audio.wav', { cache: 'no-store' })).arrayBuffer()) : null;
      } catch (e) {
        st.muestra = true;
        meta = await (await fetch('muestra/latest.json')).json();
        wf = new Uint8Array(await (await fetch('muestra/wf.bin')).arrayBuffer());
        au = wav16(await (await fetch('muestra/audio.wav')).arrayBuffer());
      }
      st.receptor = { name: meta.receptor.nombre, loc: meta.receptor.lugar, lat: meta.receptor.lat, lon: meta.receptor.lon };
      st.t_utc = meta.t_utc; st.audioKhz = meta.audio ? meta.audio.khz : null; alEstado && alEstado(st);
      const N = Math.floor(wf.length / NB), fps = (meta.waterfall && meta.waterfall.fps) || 8;
      // la grabación se reproduce en bucle, fila a fila, a su ritmo real; la voz también
      // al abrir, la sala ya tiene el minuto entero grabado (como si llevara un rato escuchando)
      for (let i = 0; i < N; i++) alFila(aFila(wf.subarray(i * NB, (i + 1) * NB)));
      st.filas = N;
      let k = 0, ka = 0; const t0 = performance.now();
      if (au) { audio.sr = au.sr; audio.todo = au.x; pushAudio(au.x.subarray(0, Math.min(au.x.length, audio.x.length))); }
      setInterval(() => {
        const objetivo = Math.floor(((performance.now() - t0) / 1000) * fps);
        while (k < objetivo) { const r = wf.subarray((k % N) * NB, (k % N + 1) * NB); alFila(aFila(r)); k++; st.filas++; }
        if (au) { const ta = Math.floor(((performance.now() - t0) / 1000) * au.sr), ini = ka % au.x.length; const n = ta - ka;
          if (n > 0) { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = au.x[(ini + i) % au.x.length]; pushAudio(y); ka = ta; } }
        alEstado && alEstado(st);
      }, 1000 / fps);
    })().catch((e) => { st.error = String(e.message || e); alEstado && alEstado(st); });
    return { st, audio, ventana, sintonizar() {} };
  }

  let desde = 0, desdeA = 0;
  async function lee() {
    try {
      const r = await fetch('static://api/wf?desde=' + desde, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (j.receptor && (!st.receptor || j.receptor.url !== st.receptor.url)) { if (st.receptor) st.cambios++; st.receptor = j.receptor; alEstado && alEstado(st, { cambio: true }); }
      for (const f of j.filas || []) { alFila(aFila(b64(f))); st.filas++; }
      desde = j.n; st.vivo = !!j.vivo; st.error = j.error || '';
      const a = await (await fetch('static://api/au?desde=' + desdeA, { cache: 'no-store' })).json();
      if (a.sr) audio.sr = a.sr; st.audioKhz = a.khz || null;
      for (const c of a.trozos || []) { const u = b64(c), n = u.length >> 1, y = new Float32Array(n), dv = new DataView(u.buffer); for (let i = 0; i < n; i++) y[i] = dv.getInt16(2 * i, true) / 32768; pushAudio(y); }
      desdeA = a.n || desdeA;
    } catch (e) { st.vivo = false; st.error = String(e.message || e); }
    alEstado && alEstado(st);
  }
  setInterval(lee, 200); lee();
  // pide al receptor que sintonice la voz dominante (AM)
  const sintonizar = (khz) => fetch('static://api/sintoniza?khz=' + khz.toFixed(3)).catch(() => {});
  return { st, audio, ventana, sintonizar };
}
