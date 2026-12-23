// VØID_LOOM · ALL CLEAR — los DATOS. Alertas aéreas de Ucrania, región a región, públicas y sin clave.
// Tres fuentes, en orden: vadimklimenko.com (mapa de alertas) → siren.pp.ua (API oficial, formato ukrainealarm) → ubilling.net.ua (copia de la primera).
// Una región está en alerta desde que lo está el primero de sus distritos. Los avisos sueltos de un municipio no cuentan.
// APP: lee cada 15 s por el puente allclear://api/<fuente>. WEB: las fuentes no dejan leerlas desde otra página (CORS); el repo publica una lectura
// en la rama all-clear-datos cada 5 min (.github/workflows/all-clear-datos.yml) y la sala enseña su hora.
// Sin nada de eso: MEMORIA, la noche real del 22 al 23 de diciembre de 2026, y se dice. NUNCA se apaga por falta de dato: sin señal no es «all clear».
// Esto es una obra. No sirve para avisar ni para protegerse.
import { REG, N } from './regiones.js';
export const APP = typeof location !== 'undefined' && location.protocol === 'allclear:';
const WEB = 'https://raw.githubusercontent.com/greyframelab/labs/all-clear-datos/alertas.json';
export const FUENTES = [['vadim', 'https://vadimklimenko.com/map/statuses.json'], ['siren', 'https://siren.pp.ua/api/v3/alerts'], ['ubilling', 'https://ubilling.net.ua/aerialalerts/']];
const ms = (s) => { const d = s ? Date.parse(s) : NaN; return Number.isFinite(d) ? d : null; }, min = (a, b) => (a == null ? b : b == null ? a : Math.min(a, b));
// hora de Kyiv sin zona → instante
const kyiv = (s) => { const u = ms(String(s).replace(' ', 'T') + 'Z'); if (u == null) return null; const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kiev', hour: '2-digit', minute: '2-digit', day: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(u)).reduce((o, p) => ({ ...o, [p.type]: +p.value }), {}), d = new Date(u); let h = f.hour * 60 + f.minute - d.getUTCHours() * 60 - d.getUTCMinutes(); if (h < -720) h += 1440; if (h > 720) h -= 1440; return u - h * 60000; };
const LEE = {
  vadim(j) { const S = j.states; if (!S) return null; return REG.map((r) => { const e = S[r.uk] || (r.uk2 && S[r.uk2]); if (!e) return null; let on = !!e.enabled, t = e.enabled ? ms(e.enabled_at) : null; for (const d of Object.values(e.districts || {})) if (d.enabled) { on = true; t = min(t, ms(d.enabled_at)); } return { on, desde: on ? t : null }; }); },
  siren(j) { if (!Array.isArray(j)) return null; const R = REG.map(() => ({ on: false, desde: null })); for (const a of j) { if (a.regionType === 'Community') continue; const id = +a.regionId, al = (a.activeAlerts || []).filter((x) => x.type === 'AIR' && +x.regionId === id); if (!al.length) continue; REG.forEach((r, i) => { if (r.id === id || (r.d && id >= r.d[0] && id <= r.d[1]) || (id === 9999 && r.n === 'SEVASTOPOL') || (id === 564 && r.n === 'ZAPORIZHZHIA') || (id === 1293 && r.n === 'KHARKIV')) { R[i].on = true; for (const x of al) R[i].desde = min(R[i].desde, ms(x.activeAlertLevels?.[0]?.createdAt || x.lastUpdate)); } }); } return R; },
  ubilling(j) { const S = j.states; if (!S) return null; return REG.map((r) => { const e = S[r.uk] || (r.n === 'CRIMEA' && S['Севастополь']); return e ? { on: !!e.alertnow, desde: e.alertnow ? kyiv(e.changed) : null } : null; }); },
};
// una lectura vale si trae todas las regiones y alguna en alerta: Crimea y Sevastopol llevan en alerta desde diciembre de 2022, así que un «todo en calma» repentino
// solo se acepta si lo dicen dos fuentes que no dependen una de otra (siren.pp.ua y cualquiera de las otras dos)
export function normaliza(fuente, j) { try { const R = LEE[fuente](j); if (!R || R.length !== N || !R.every(Boolean)) return null; REG.forEach((r, i) => { if (r.sinFecha) R[i].desde = null; }); return R; } catch (e) { return null; } }
export async function lectura(pide) {
  const calma = new Set();
  for (const [f, url] of FUENTES) { let R = null; try { R = normaliza(f, await pide(f, url)); } catch (e) {} if (!R) continue; if (R.some((r) => r.on)) return { fuente: f, hora: Date.now(), r: R }; calma.add(f); if (calma.has('siren') && calma.size > 1) return { fuente: f, hora: Date.now(), r: R }; }
  return null;
}
const T = (s) => Date.parse(s + ':00+02:00');
// 22 dic 2026, 22:11 en Kyiv: la noche con la que empezó la obra
export const MEMORIA = { CRIMEA: T('2022-12-11T00:22'), SEVASTOPOL: T('2022-12-11T00:22'), LUHANSK: null, ZAPORIZHZHIA: T('2026-12-22T18:26'), DONETSK: T('2026-12-22T20:58'), KHARKIV: T('2026-12-22T21:47'), DNIPRO: T('2026-12-22T16:36'), SUMY: T('2026-12-22T22:00'), CHERNIHIV: T('2026-12-22T22:04') };
export function crearDatos({ alEstado, simulado = false } = {}) {
  const st = { modo: 'ESPERA', fuente: '—', hora: 0, r: null, lecturas: 0, fallos: 0 };
  const pideJ = async (u) => { const c = new AbortController(), k = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(k); } };
  const memoria = () => ({ fuente: 'memoria', hora: T('2026-12-22T22:11'), r: REG.map((x) => (x.n in MEMORIA ? { on: true, desde: MEMORIA[x.n] } : { on: false, desde: null })) });
  let ultimo = 0;
  async function vuelta() {
    let L = null; if (!simulado) { try { L = APP ? await lectura((f) => pideJ('allclear://api/' + f)) : await pideJ(WEB + '?' + Math.floor(Date.now() / 60000)); if (L && (!Array.isArray(L.r) || L.r.length !== N)) L = null; } catch (e) {} }
    if (L) { ultimo = Date.now(); st.lecturas++; Object.assign(st, L); st.modo = Date.now() - L.hora < 90e3 ? 'VIVO' : Date.now() - L.hora < 45 * 60e3 ? 'LECTURA' : 'ANTIGUA'; }
    // sin dato: se aguanta lo último 10 min (dicho en pantalla); después, o si nunca hubo, memoria
    else { st.fallos++; if (!ultimo || Date.now() - ultimo > 600e3) { Object.assign(st, memoria()); st.modo = 'MEMORIA'; } else st.modo = 'SIN SEÑAL'; }
    alEstado && alEstado(st); return st;
  }
  st.listo = vuelta(); setInterval(vuelta, APP ? 15000 : 60000); return st;
}
