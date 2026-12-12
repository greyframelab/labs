// VØID_LOOM · STATIC — la FUENTE: el espectro de radio del planeta (0–30 MHz) desde receptores públicos KiwiSDR.
// App de escritorio: el proceso principal se conecta por WebSocket a un receptor con plazas libres (lista pública de kiwisdr.com,
//   vía rx.linkfanel.net), lee el waterfall (1024 bins, dB) y la pieza lo recoge por el puente static://api/wf.
//   Cada pocos minutos salta a otro receptor de otro lugar del mundo (respeta los límites de cada propietario).
// Web: no puede abrir WebSockets sin cifrar desde https, así que va en SIMULADO (patrones de radio reales, valores inventados) y lo dice.
import { NCOL } from './escena.js';

// convierte una fila del waterfall (Uint8 de 1024 valores, dB + 255) en largos de pin y ámbar
export function aPines(raw) {
  const n = raw.length, col = new Float32Array(NCOL);
  for (let i = 0; i < NCOL; i++) { const a = Math.floor((i * n) / NCOL), b = Math.max(a + 1, Math.floor(((i + 1) * n) / NCOL)); let m = 0; for (let j = a; j < b; j++) m = Math.max(m, raw[j]); col[i] = m; }
  const s = Array.from(col).sort((x, y) => x - y), suelo = s[Math.floor(NCOL * 0.4)];
  const largo = new Uint8Array(NCOL), ambar = new Uint8Array(NCOL);
  let dom = -1, dv = 0, media = 0;
  for (let i = 0; i < NCOL; i++) { const e = col[i] - suelo; media += e; const L = e > 9 ? Math.min(1, 0.22 + (e - 9) / 32) : 0; largo[i] = Math.round(L * 255);
    if (e > dv && i > 2) { dv = e; dom = i; } }
  if (dom >= 0 && dv > 24) for (let k = -1; k <= 1; k++) if (dom + k >= 0 && dom + k < NCOL && largo[dom + k]) ambar[dom + k] = 255;
  return { largo, ambar, media: media / NCOL, dom, mhz: dom >= 0 ? ((dom + 0.5) / NCOL) * 30 : 0, dbDom: dv };
}

// muestra simulada: el mismo modelo de espectro que la validación (emisoras, voces, FT8, morse, radar, rayos)
function muestra() {
  let s = 7; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = (x, w) => Math.exp(-(x / w) * (x / w));
  const CAR = [0.045, 0.06, 0.095, 0.13, 0.142, 0.30, 0.322, 0.34, 0.705, 0.72, 0.88, 0.905, 0.93];
  const lanes = new Array(14).fill(0); let k = 0;
  return (t) => {
    const raw = new Uint8Array(1024); k++;
    if (k % 9 === 0) for (let i = 0; i < 14; i++) lanes[i] = R() > 0.55 ? 1 : 0;
    const rayo = R() < 0.004, ft8 = (Date.now() / 1000) % 15 < 12.6, morse = R() > 0.45;
    for (let i = 0; i < 1024; i++) {
      const f = (i + 0.5) / 1024; let e = 0.08 * R();
      for (const c of CAR) e += 0.8 * g(f - c, 0.0011) * (0.85 + 0.15 * Math.sin(t * 0.7 + c * 40));
      if (f > 0.17 && f < 0.27 && lanes[Math.floor((f - 0.17) * 130)] && R() > 0.35) e += 0.9;
      if (f > 0.4 && f < 0.47 && ft8 && R() > 0.95) e += 0.9;
      if (Math.abs(f - 0.63) < 0.0015 && morse) e += 1.0;
      e += 0.9 * g(f - (0.48 + ((t * 0.21) % 1) * 0.09), 0.0012);
      if (rayo) e += 0.6 + 0.4 * R();
      e += 1.3 * g(f - 0.555, 0.0012);
      raw[i] = Math.max(0, Math.min(255, 140 + e * 40 + R() * 6));
    }
    return raw;
  };
}

const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

export function crearDatos({ simulado = false, alFila, alEstado }) {
  const APP = location.protocol === 'static:';
  const st = { simulado: simulado || !APP, vivo: false, receptor: null, filas: 0, cambios: 0, error: '', fuente: '' };
  let desde = 0;
  if (st.simulado) {
    const M = muestra(), t0 = performance.now();
    st.receptor = { name: 'SIMULATED · INVENTED VALUES', loc: 'SIMULATED', url: '' }; st.fuente = 'SIMULADO';
    setInterval(() => { const t = (performance.now() - t0) / 1000; alFila(aPines(M(t)), { t, simulado: true }); st.filas++; alEstado && alEstado(st); }, 125);
    setTimeout(() => alEstado && alEstado(st), 50);
    return { st };
  }
  async function lee() {
    try {
      const r = await fetch('static://api/wf?desde=' + desde, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (j.receptor && (!st.receptor || j.receptor.url !== st.receptor.url)) { if (st.receptor) st.cambios++; st.receptor = j.receptor; alEstado && alEstado(st, { cambio: true }); }
      for (const f of j.filas || []) { alFila(aPines(b64(f)), { t: performance.now() / 1000 }); st.filas++; }
      desde = j.n; st.vivo = !!j.vivo; st.error = j.error || ''; st.fuente = j.vivo ? 'KIWISDR · EN VIVO' : (j.error || 'CONECTANDO');
    } catch (e) { st.vivo = false; st.error = String(e.message || e); st.fuente = 'SIN SEÑAL'; }
    alEstado && alEstado(st);
  }
  setInterval(lee, 200); lee();
  return { st };
}
