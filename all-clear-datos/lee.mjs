// Lee las alertas con el mismo código que la app (all-clear/datos.js) y deja salida/alertas.json: { fuente, hora, r: [{ on, desde } × 27] }
import { mkdirSync, writeFileSync } from 'node:fs';
import { lectura } from '../all-clear/datos.js';
const L = await lectura(async (f, url) => { const r = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'VOID_LOOM-ALL-CLEAR/1.0 (https://greyframelab.github.io/labs/)' } }); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
if (!L) { console.error('ninguna fuente responde'); process.exit(1); }
mkdirSync('salida', { recursive: true }); writeFileSync('salida/alertas.json', JSON.stringify(L)); console.log(L.fuente, new Date(L.hora).toISOString(), L.r.filter((x) => x.on).length + ' en alerta');
