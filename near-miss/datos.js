// VØID_LOOM · NEAR MISS — los DATOS. SOCRATES Plus, de CelesTrak: cada pareja de objetos en órbita que va a pasar a menos de 5 km, con su hora exacta.
// Es una PREDICCIÓN calculada con órbitas reales y recalculada tres veces al día, no una medición. La sala dispara cada cruce en su instante.
// CelesTrak pide descargar una sola vez por actualización: el repo la lee cada 8 h (.github/workflows/near-miss-datos.yml), publica una copia mínima
// en la rama near-miss-datos y todas las salas beben de ella. La app, si esa copia falta o es vieja, lee CelesTrak directamente y guarda el fichero.
// Sin nada de eso: MEMORIA, 25 cruces reales del 22 de diciembre de 2026, y se dice en pantalla.
export const APP = typeof location !== 'undefined' && location.protocol === 'nearmiss:';
export const CSV = 'https://celestrak.org/SOCRATES/sort-minRange.csv';
const WEB = 'https://raw.githubusercontent.com/greyframelab/labs/near-miss-datos/cruces.json';
const R = [['STARLINK-5920', 55935, 'FLOCK 4G-34', 62650, 4.553, 3.678, 15.106], ['PTD-4 (LISA-T)', 60565, 'STARLINK-33772', 63656, 9.973, 2.228, 11.071], ['STARLINK-4048', 52839, 'STARLINK-38288', 100315, 15.743, 3.378, 9.396], ['POLYTECH UNIVERSE-4', 61747, 'OBJECT AU', 61777, 19.186, 4.588, .082], ['SHIYAN-13 (SY-13)', 51102, 'UNKNOWN', 89172, 27.029, 3.472, 14.123], ['STARLINK-36520', 67466, 'SL-3 DEB', 25655, 39.957, 2.229, 8.061], ['STARLINK-34785', 65354, 'STARLINK-38261', 100309, 42.836, 4.275, 7.573], ['SALSAT', 46495, 'STARLINK-30965', 58477, 61.416, 4.364, 13.914], ['STARLINK-5918', 55939, 'COSMOS 1953', 19210, 64.199, 3.517, 5.236], ['JILIN-1 KUANFU 01C', 52443, 'OBJECT D', 101294, 67.33, 4.464, 8.539], ['LIZZIESAT-2 (LS-2)', 62383, 'STARLINK-37965', 69753, 69.236, 1.571, 13.812], ['STARLINK-34453', 64441, 'STARLINK-38133', 100216, 69.39, 4.569, 13.865], ['HULIANWANG DIGUI-126', 67066, 'COSMOS 2251 DEB', 34026, 69.676, 4.361, 3.036], ['TIANMU-1 16', 58701, 'STARLINK-36063', 66606, 70.222, 2.029, 8.523], ['WILDFIRE 6', 57763, 'METEOR 2-19', 20670, 71.908, 4.643, 6.963], ['STARLINK-32269', 60377, 'OTTER', 62623, 82.559, 2.77, 6.712], ['HIBARI', 49400, 'STARLINK-3707', 52133, 82.978, 3.384, 14.347], ['AEROCUBE 8C', 41853, 'STARLINK-31187', 58790, 83.095, 3.415, 11.894], ['ONEWEB-0179', 48212, 'STARLINK-34650', 66258, 84.783, 4.377, 13.765], ['STARLINK-30248', 57610, 'T1DES 1 (DRAGOON 1)', 64542, 94.733, 2.553, 13.707], ['SCOUT X-4 R/B', 933, 'OBJECT C', 66995, 95.138, 1.009, 9.056], ['LEMUR-2-MDQURESHI', 100942, 'HINCUBE', 39445, 103.937, 2.986, 11.188], ['OBJECT W', 56866, 'STARLINK-34351', 64387, 106.299, 2.55, 9.596], ['AEROCUBE 8C', 41853, 'STARLINK-30865', 58226, 110.627, .196, 12.807], ['ONEWEB-1033', 101635, 'DMSP 5D-2 F13 DEB', 40437, 112.648, 3.233, 9.926]];
export const T_MEM = Date.parse('2026-12-22T21:00:00Z');
export const MEMORIA = R.map(([a, ia, b, ib, s, km, v]) => ({ a, ia, b, ib, t: T_MEM + s * 1000, km, v }));
// la memoria en bucle: los mismos cruces una y otra vez durante 26 h, cada uno con su hora verdadera (tr) para el texto
export const LARGO = 118e3, BUCLE = Array.from({ length: 794 }, (_, n) => MEMORIA.map((x) => ({ ...x, t: x.t + n * LARGO, tr: x.t }))).flat();
// una línea del CSV: NORAD_CAT_ID_1,OBJECT_NAME_1,DSE_1,NORAD_CAT_ID_2,OBJECT_NAME_2,DSE_2,TCA,TCA_RANGE,TCA_RELATIVE_SPEED,MAX_PROB,DILUTION
const campos = (l) => { const o = []; let s = '', q = false; for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { o.push(s); s = ''; } else s += c; } o.push(s); return o; };
const nombre = (s) => s.replace(/\s*\[[^\]]*\]\s*$/, '').trim();
export function normaliza(csv, desde, hasta) {
  const L = csv.split(/\r?\n/), h = campos(L[0]).map((x) => x.trim()), i = Object.fromEntries(h.map((x, k) => [x, k])), pide = ['NORAD_CAT_ID_1', 'OBJECT_NAME_1', 'NORAD_CAT_ID_2', 'OBJECT_NAME_2', 'TCA', 'TCA_RANGE', 'TCA_RELATIVE_SPEED'];
  if (pide.some((k) => !(k in i))) throw new Error('el CSV de SOCRATES ha cambiado de columnas: ' + L[0].slice(0, 160)); const o = [];
  for (let k = 1; k < L.length; k++) { if (!L[k]) continue; const c = campos(L[k]), t = Date.parse(c[i.TCA].trim().replace(' ', 'T') + 'Z'), km = +c[i.TCA_RANGE], v = +c[i.TCA_RELATIVE_SPEED];
    // fuera los acoplados (una nave atracada en su estación da 0 km y 0 km/s todo el rato): no se cruzan, van juntos
    if (!(t >= desde && t < hasta) || !Number.isFinite(km) || !(v >= .05)) continue; o.push({ a: nombre(c[i.OBJECT_NAME_1]), ia: +c[i.NORAD_CAT_ID_1], b: nombre(c[i.OBJECT_NAME_2]), ib: +c[i.NORAD_CAT_ID_2], t, km, v }); }
  return o.sort((x, y) => x.t - y.t);
}
export const empaqueta = (E, hora) => ({ hora, fuente: 'CelesTrak SOCRATES Plus', t0: E.length ? E[0].t : hora, e: E.map((x) => [x.t - (E.length ? E[0].t : hora), Math.round(x.km * 1000), Math.round(x.v * 1000), x.a, x.ia, x.b, x.ib]) });
export const abre = (j) => j.e.map(([d, m, v, a, ia, b, ib]) => ({ t: j.t0 + d, km: m / 1000, v: v / 1000, a, ia, b, ib }));
export function crearDatos({ simulado = false } = {}) {
  const st = { modo: 'ESPERA', hora: 0, E: [], lecturas: 0, fallos: 0, listo: null }; const D = 24 * 3600e3;
  const pide = async (u, txt) => { const c = new AbortController(), k = setTimeout(() => c.abort(), 45000); try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await (txt ? r.text() : r.json()); } finally { clearTimeout(k); } };
  // quedan cruces por delante: media hora como mínimo
  const vale = (E) => E.length && E[E.length - 1].t > Date.now() + 1800e3 && E[0].t < Date.now() + 60e3;
  async function vuelta() {
    if (!simulado) { try { const j = await pide(WEB + '?' + Math.floor(Date.now() / 600e3)), E = abre(j); if (vale(E)) { Object.assign(st, { E, hora: j.hora, modo: 'VIVO' }); st.lecturas++; return st; } } catch (e) { st.fallos++; }
      if (APP && !vale(st.E)) { try { const E = normaliza(await pide('nearmiss://api/socrates', true), Date.now() - 300e3, Date.now() + D); if (vale(E)) { Object.assign(st, { E, hora: Date.now(), modo: 'VIVO' }); st.lecturas++; return st; } } catch (e) { st.fallos++; } }
      if (vale(st.E)) return st; }
    st.modo = 'MEMORIA'; st.E = BUCLE; st.hora = T_MEM; return st;
  }
  st.listo = vuelta(); setInterval(vuelta, 20 * 60e3); return st;
}
