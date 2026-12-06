// VØID_LOOM · VEIL — los DATOS: el viento solar en directo, medido en L1 (1,5 millones de km hacia el Sol).
// NOAA SWPC, abierto y gratuito, un dato por minuto del satélite activo (SOLAR-1, ACE, IMAP…):
//   viento: /json/rtsw/rtsw_wind_1m.json  → proton_speed (km/s), proton_density (p/cm³)
//   campo:  /json/rtsw/rtsw_mag_1m.json   → bz_gsm, bt (nT)
// Se leen cada 2 minutos y se toma la fila más reciente del satélite activo. En la app pasan por el puente veil://api.
// Sin señal: la pieza sigue con la ÚLTIMA LECTURA REAL que tenga y lo dice (consola en rojo y línea de dato "OFFLINE").
// ?simulado: recorre la serie real guardada (muestra.js) para pruebas; la consola lo marca en rojo.
// MEMORIA (curatorial): si el viento lleva mucho tiempo en calma, cada cierto tiempo la pieza recuerda una tormenta real
// (mayo de 2024) durante ~70 s y la línea de dato lo dice (HISTORICAL). ?memoria=0 la apaga.
import { MUESTRA } from './muestra.js';

export function crearDatos({ alDato, alEstado, simulado = false, memoria = true, cadaMemoria = 720, durMemoria = 70 } = {}) {
  const APP = location.protocol === 'veil:';
  const URL_V = APP ? 'veil://api/wind' : 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json';
  const URL_M = APP ? 'veil://api/mag' : 'https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json';
  const st = { vivo: false, fuente: simulado ? 'MUESTRA REAL · SIMULADO' : 'NOAA SWPC · L1', lecturas: 0, ultimo: null, memoria: false, satelite: '—' };
  let real = { ...MUESTRA.hoy, fuente: 'LAST READING · ' + MUESTRA.hoy.fuente }, calmaDesde = performance.now(), memHasta = 0, ultMem = performance.now();
  const estado = () => alEstado && alEstado({ ...st });
  const emite = () => { const d = st.memoria ? { ...MUESTRA.tormenta } : real; st.ultimo = d; alDato && alDato({ ...d, memoria: st.memoria }); estado(); };
  const j = (u) => fetch(u, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const ultimaActiva = (a) => { let best = null; for (const r of a) if (r && (r.active === true || r.active === 'true') && (!best || r.time_tag > best.time_tag)) best = r; return best || a[a.length - 1]; };
  const hora = (tt) => { const d = new Date(tt.endsWith('Z') ? tt : tt + 'Z'); const p = (x) => String(x).padStart(2, '0');
    return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}  ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`; };

  async function lee() {
    try {
      const [w, m] = await Promise.all([j(URL_V), j(URL_M)]);
      const a = ultimaActiva(w), b = ultimaActiva(m);
      const v = +a.proton_speed, n = +a.proton_density, bz = +b.bz_gsm, bt = +b.bt;
      if (!isFinite(v) || !isFinite(n) || !isFinite(bz)) throw new Error('fila incompleta');
      st.satelite = String(a.source || '—').toUpperCase();
      real = { fuente: st.satelite + ' · L1', ts: hora(a.time_tag), v, n, bz, bt };
      st.lecturas++; st.vivo = true;
    } catch (e) { st.vivo = false; real = { ...real, fuente: 'OFFLINE · ' + real.fuente.replace(/^(OFFLINE|LAST READING) · /, '') }; }
    revisaMemoria(); emite();
  }
  function revisaMemoria() {
    const now = performance.now(), calma = real.bz > -3 && real.v < 520;
    if (!calma) calmaDesde = now;
    if (st.memoria && now > memHasta) { st.memoria = false; ultMem = now; }
    if (memoria && !st.memoria && calma && now - calmaDesde > cadaMemoria * 1000 && now - ultMem > cadaMemoria * 1000) { st.memoria = true; memHasta = now + durMemoria * 1000; }
  }
  if (simulado) {
    let k = 0; st.vivo = true;
    const paso = () => { const [hh, v, n, bz] = MUESTRA.serie[k++ % MUESTRA.serie.length]; real = { fuente: 'SOLAR-1 · L1 · SIMULADO', ts: `06.12.2026  ${hh} UTC`, v, n, bz, bt: 8.5 }; st.lecturas++; revisaMemoria(); emite(); };
    paso(); setInterval(paso, 20000);
  } else { lee(); setInterval(lee, 120000); }
  setInterval(() => { const antes = st.memoria; revisaMemoria(); if (st.memoria !== antes) emite(); }, 2000);
  return st;
}
