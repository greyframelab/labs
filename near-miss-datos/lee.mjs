// Descarga una vez el fichero de SOCRATES Plus y deja salida/cruces.json con las próximas 40 h, usando el mismo código que la obra (near-miss/datos.js).
// Política de CelesTrak: una descarga por actualización (hay tres al día) y parar ante cualquier respuesta que no sea 200. No se reintenta.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CSV, normaliza, empaqueta } from '../near-miss/datos.js';
const r = await fetch(CSV, { signal: AbortSignal.timeout(120000), headers: { 'user-agent': 'VOID_LOOM-NEAR-MISS/1.0 (https://greyframelab.github.io/labs/)' } });
if (r.status !== 200) { console.error('CelesTrak responde', r.status, '· no se insiste'); process.exit(1); }
const csv = await r.text(), ya = Date.now(), E = normaliza(csv, ya - 300e3, ya + 40 * 3600e3);
if (E.length < 1000) { console.error('muy pocos cruces:', E.length, csv.slice(0, 200)); process.exit(1); }
mkdirSync('salida', { recursive: true }); const j = JSON.stringify(empaqueta(E, ya)); writeFileSync('salida/cruces.json', j);
const c = E.filter((x) => x.km < .5), h = (t) => new Date(t).toISOString().slice(11, 19);
console.log(`CSV ${(csv.length / 1e6).toFixed(1)} MB · ${csv.split('\n').length - 2} cruces en 7 días · ${E.length} en las próximas 40 h (uno cada ${(40.08 * 3600 / E.length).toFixed(1)} s) · ${c.length} a menos de 500 m (uno cada ${(40.08 * 60 / Math.max(1, c.length)).toFixed(1)} min) · copia ${(j.length / 1e6).toFixed(2)} MB`);
E.filter((x) => x.t > ya).slice(0, 6).forEach((x) => console.log(h(x.t), Math.round(x.km * 1000) + ' m', x.v + ' km/s', x.a, '×', x.b));
