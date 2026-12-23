// VØID_LOOM · PATHOGEN — TAPA: las direcciones de sitios compartidos (GitHub, GitLab…) llevan el nombre de la cuenta de una persona,
// a menudo alguien a quien se la han robado. Se tapa la cuenta y el proyecto; el servicio y el archivo siguen siendo el dato real.
// La usan la pieza (web y app) y la copia pública (pathogen-datos/lee.mjs). Aplicarla dos veces no cambia nada.
export const BARRA = '██████';
// [servicio, segmentos de la ruta que identifican a alguien]
const RUTA = [[/^(www\.|raw\.|codeload\.|media\.)?github(usercontent)?\.com$/, 2], [/^gist\.github(usercontent)?\.com$/, 1], [/^(www\.)?gitlab\.com$/, 2],
  [/^(www\.)?bitbucket\.org$/, 2], [/^codeberg\.org$/, 2], [/^gitee\.com$/, 2], [/^(www\.)?huggingface\.co$/, 2], [/^sites\.google\.com$/, 2]];
const SUB = /^([^.]+)\.((?:github|gitlab)\.io|blogspot\.com|wordpress\.com|weebly\.com|000webhostapp\.com)$/;
const PREFIJO = new Set(['repos', 'users', 'datasets', 'spaces', 'view', 'site', '-']);
export function tapa(url) {
  const m = /^([a-z]+:\/\/)([^/?#]*)(.*)$/i.exec(String(url)); if (!m) return String(url);
  let [, pro, host, resto] = m; const fuera = [];
  const arroba = host.lastIndexOf('@'); if (arroba >= 0) host = BARRA + host.slice(arroba);
  const h = host.slice(host.lastIndexOf('@') + 1).replace(/\[\.\]/g, '.').replace(/:\d+$/, '').toLowerCase();
  const s = SUB.exec(h); if (s && s[1] !== BARRA) { fuera.push(s[1]); host = host.replace(new RegExp(s[1].replace(/[^\w]/g, '\\$&'), 'i'), BARRA); }
  const r = RUTA.find(([re]) => re.test(h));
  const corte = resto.search(/[?#]/), cola = corte < 0 ? '' : resto.slice(corte), seg = (corte < 0 ? resto : resto.slice(0, corte)).split('/');
  if (r) { let n = r[1]; for (let i = 1; i < seg.length && n > 0; i++) { if (!seg[i] || PREFIJO.has(seg[i].toLowerCase())) continue; if (seg[i] !== BARRA) fuera.push(seg[i]); seg[i] = BARRA; n--; } }
  for (let i = 1; i < seg.length; i++) if (/^(~|%7e|@)./i.test(seg[i]) && !seg[i].endsWith(BARRA)) { fuera.push(seg[i].replace(/^(~|%7e|@)/i, '')); seg[i] = '~' + BARRA; }
  resto = seg.join('/') + cola;
  for (const f of fuera) if (f.length > 3) resto = resto.replace(new RegExp(f.replace(/[^\w]/g, '\\$&'), 'gi'), BARRA);   // el nombre repetido en el archivo
  return pro + host + resto;
}
