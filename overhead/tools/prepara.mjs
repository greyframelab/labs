// Prepara los datos locales de OVERHEAD:
//  - memoria/cielo.tle : instantánea de todas las órbitas (para MEMORIA y para el render de validación)
//  - memoria/estrellas.json : estrellas hasta magnitud 6 [ra°, dec°, mag, bv]
//  - memoria/duenos.json : de quién es cada satélite (grupo) y cuándo se lanzó, del SATCAT de CelesTrak
// Uso: node tools/prepara.mjs <carpeta con *.tle> <stars.6.json de d3-celestial> <satcat.csv>
import fs from 'fs'; import path from 'path';
// grupos de dueño (mismo criterio que cielo.js: grupoDe)
export function grupo(nombre, owner) {
  if (/STARLINK/.test(nombre)) return 'SPACEX';
  if (/ONEWEB/.test(nombre)) return 'ONEWEB';
  if (/KUIPER/.test(nombre)) return 'AMAZON';
  if (owner === 'PRC' || /QIANFAN|GUOWANG|TIANMU|YAOGAN|GAOFEN|BEIDOU|FENGYUN|TIANLIAN|CHINASAT|CSS/.test(nombre)) return 'CHINA';
  if (owner === 'CIS' || /COSMOS|KOSMOS|YAMAL|EXPRESS|ELEKTRO|GLONASS/.test(nombre)) return 'RUSIA';
  if (owner === 'US' && /^USA|WGS|SBIRS|NROL|PRAETORIAN|MUOS|AEHF|SDA|UFO|DSP|GPS/.test(nombre)) return 'MILITAR';
  if (['ESA','FR','GER','IT','EUTE','SES','UK','SPN','EUME','NETH','BEL','SWED','LUXE','POL','FIN','NOR','DEN','POR','CZE','AUS','GREC','EU'].includes(owner)) return 'EUROPA';
  return 'RESTO';
}
const [dirTle, estrellas, satcat] = process.argv.slice(2);
const vistos = new Set(); let out = [];
for (const f of fs.readdirSync(dirTle).filter(f => f.endsWith('.tle')).sort()) {
  const L = fs.readFileSync(path.join(dirTle, f), 'utf8').split(/\r?\n/);
  for (let i = 0; i + 2 < L.length + 1; i += 3) {
    const [n, a, b] = [L[i], L[i + 1], L[i + 2]]; if (!a || !b || a[0] !== '1') continue;
    const id = a.slice(2, 7); if (vistos.has(id)) continue; vistos.add(id);
    out.push(n.trim(), a.trimEnd(), b.trimEnd());
  }
}
fs.mkdirSync('memoria', { recursive: true });
fs.writeFileSync('memoria/cielo.tle', out.join('\n') + '\n');
const s = JSON.parse(fs.readFileSync(estrellas, 'utf8')).features.map(f => [+f.geometry.coordinates[0].toFixed(3), +f.geometry.coordinates[1].toFixed(3), +f.properties.mag, +(+f.properties.bv || 0.6).toFixed(2)]);
fs.writeFileSync('memoria/estrellas.json', JSON.stringify(s));
console.log('órbitas', out.length / 3, '· estrellas', s.length);

// DUEÑOS: el cielo repartido
if (satcat) {
  const L = fs.readFileSync(satcat, 'utf8').split(/\r?\n/), cab = L[0].split(','), ix = (k) => cab.indexOf(k);
  const ids = new Set([...vistos].map(x => +x)), duenos = {};
  for (const l of L.slice(1)) { const c = l.split(','); const id = +c[ix('NORAD_CAT_ID')]; if (!ids.has(id)) continue;
    duenos[id] = [grupo(c[ix('OBJECT_NAME')], c[ix('OWNER')]), c[ix('LAUNCH_DATE')]]; }
  fs.writeFileSync('memoria/duenos.json', JSON.stringify(duenos));
  const n = {}; for (const [g] of Object.values(duenos)) n[g] = (n[g] || 0) + 1; console.log('dueños', n);
}
