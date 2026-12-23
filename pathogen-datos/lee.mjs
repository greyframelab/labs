// VØID_LOOM · PATHOGEN · lectura para la web
// Lee las 100 URLs más recientes de URLhaus con la Auth-Key del secreto URLHAUS_AUTH_KEY (nunca en el repo ni en la página)
// y deja en salida/recent.json una copia mínima: los mismos campos que usa la pieza, con la dirección ya desactivada (hxxp)
// y los nombres de cuenta tapados (pathogen/tapa.js).
import { mkdirSync, writeFileSync } from 'node:fs';
import { tapa } from '../pathogen/tapa.js';
const KEY = process.env.URLHAUS_AUTH_KEY;
if (!KEY) { console.error('falta el secreto URLHAUS_AUTH_KEY (Settings → Secrets and variables → Actions)'); process.exit(2); }
const r = await fetch('https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/', { headers: { 'Auth-Key': KEY } });
if (!r.ok) { console.error('URLhaus HTTP ' + r.status); process.exit(1); }
const j = await r.json();
if (j.query_status !== 'ok') { console.error('URLhaus ' + j.query_status); process.exit(1); }
const desactiva = (u) => String(u).replace(/^http/i, 'hxxp');
const urls = (j.urls || []).map((u) => ({ id: String(u.id), url: desactiva(tapa(u.url)), url_status: u.url_status, threat: u.threat,
  tags: (u.tags || []).filter(Boolean).slice(0, 4), date_added: u.date_added }));
mkdirSync('salida', { recursive: true });
writeFileSync('salida/recent.json', JSON.stringify({ query_status: 'ok', leida: new Date().toISOString(), fuente: 'URLhaus · abuse.ch', urls }));
writeFileSync('salida/README.md', 'Copia mínima de las URLs más recientes de URLhaus (abuse.ch) para la web de VØID_LOOM · PATHOGEN. Direcciones desactivadas (hxxp) y nombres de cuenta tapados. No abrir.\n');
console.log('ok · ' + urls.length + ' urls');
