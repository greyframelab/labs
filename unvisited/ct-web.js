// VØID_LOOM · UNVISITED — lector de Certificate Transparency en el NAVEGADOR (cuando CertStream no responde).
// Lee los registros de teselas (static-ct-api: checkpoint + tile/data) de la lista oficial de Chrome, cuyo intervalo cae
// entre hoy y dentro de 400 días (ahí caen los certificados que se emiten hoy). Cada certificado se lee con un lector DER
// mínimo: dominios (SAN), emisor, caducidad y huella SHA-256. Si un registro no deja leerse desde el navegador (CORS),
// se salta; en la app de escritorio lo hace la propia app (unvisited-app/ct.js), sin esa limitación.
const LISTA = 'https://www.gstatic.com/ct/log_list/v3/log_list.json';

// ---------------------------------------------------------------- DER mínimo
function tlv(b, o) {
  const tag = b[o]; let len = b[o + 1], p = o + 2;
  if (len & 0x80) { const n = len & 0x7f; len = 0; for (let k = 0; k < n; k++) len = len * 256 + b[p + k]; p += n; }
  return { tag, ini: p, fin: p + len };
}
const hijos = (b, t) => { const out = []; let o = t.ini; while (o < t.fin) { const h = tlv(b, o); out.push(h); o = h.fin; } return out; };
const txt = (b, t) => new TextDecoder().decode(b.subarray(t.ini, t.fin));
const oid = (b, t) => Array.from(b.subarray(t.ini, t.fin)).join('.');
const OID_CN = '85.4.3', OID_O = '85.4.10', OID_SAN = '85.29.17';   // 2.5.4.3 · 2.5.4.10 · 2.5.29.17 en bytes
function nombre(b, t) { const r = {};
  for (const set of hijos(b, t)) for (const atv of hijos(b, set)) { const [o, v] = hijos(b, atv); const k = oid(b, o); if (k === OID_CN) r.CN = txt(b, v); if (k === OID_O) r.O = txt(b, v); }
  return r; }
function fecha(b, t) { const s = txt(b, t); const y = t.tag === 0x17 ? (+s.slice(0, 2) < 50 ? 2000 : 1900) + +s.slice(0, 2) : +s.slice(0, 4), r = t.tag === 0x17 ? s.slice(2) : s.slice(4);
  return Date.UTC(y, +r.slice(0, 2) - 1, +r.slice(2, 4), +r.slice(4, 6), +r.slice(6, 8), +r.slice(8, 10)) / 1000; }
export async function leeCert(der) {
  try {
    const cert = tlv(der, 0), tbs = hijos(der, cert)[0]; let f = hijos(der, tbs); if (f[0].tag === 0xa0) f = f.slice(1);
    const emisor = nombre(der, f[2]), val = hijos(der, f[3]), sujeto = nombre(der, f[4]);
    let dns = [];
    const ext = f.find((x) => x.tag === 0xa3);
    if (ext) for (const e of hijos(der, hijos(der, ext)[0])) { const p = hijos(der, e); if (oid(der, p[0]) !== OID_SAN) continue;
      const oct = p[p.length - 1], seq = tlv(der, oct.ini); dns = hijos(der, seq).filter((g) => g.tag === 0x82).map((g) => txt(der, g)); }
    const all = dns.length ? dns : sujeto.CN ? [sujeto.CN] : []; if (!all.length) return null;
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', der));
    return { domain: all[0], san: all.length, issuer: emisor.O || emisor.CN || '', huella: Array.from(h, (x) => x.toString(16).padStart(2, '0')).join(''),
      caduca: Math.round(fecha(der, val[1])) || 0, reloj: Date.now() / 1000, t: Date.now() / 1000 };
  } catch (e) { return null; }
}

// ---------------------------------------------------------------- teselas
const rutaTesela = (n) => { const g = []; do { g.unshift(String(n % 1000).padStart(3, '0')); n = Math.floor(n / 1000); } while (n > 0); return g.map((x, k) => (k < g.length - 1 ? 'x' : '') + x).join('/'); };
export function hojas(b) {
  const out = []; let o = 0;
  const u24 = () => { const n = (b[o] << 16) | (b[o + 1] << 8) | b[o + 2]; o += 3; return n; }, u16 = () => { const n = (b[o] << 8) | b[o + 1]; o += 2; return n; };
  const salta = (n) => { o += n; };
  while (o + 10 <= b.length) {
    o += 8; const tipo = u16(); let der;
    if (tipo === 0) { const n = u24(); der = b.subarray(o, o + n); o += n; salta(u16()); salta(u16()); }
    else if (tipo === 1) { o += 32; salta(u24()); salta(u16()); const n = u24(); der = b.subarray(o, o + n); o += n; salta(u16()); }
    else break;
    out.push(der);
  }
  return out;
}

export function crearLectorWeb(alCert) {
  let logs = [], i = 0, activo = false, timer = null, tLista = 0; const vistos = new Set();
  async function lista() {
    const j = await (await fetch(LISTA)).json(), ahora = Date.now(), lejos = ahora + 400 * 864e5;
    logs = [];
    for (const op of j.operators || []) for (const l of op.tiled_logs || []) { const st = l.state || {}, ti = l.temporal_interval;
      if ((st.usable || st.qualified) && l.monitoring_url && (!ti || (Date.parse(ti.end_exclusive) > ahora && Date.parse(ti.start_inclusive) < lejos)))
        logs.push({ url: l.monitoring_url.replace(/\/?$/, '/'), tam: 0, fallos: 0 }); }
    tLista = ahora;
  }
  async function paso() {
    if (!activo) return;
    try {
      if (!logs.length || Date.now() - tLista > 6 * 3600000) { try { await lista(); } catch (e) { timer = setTimeout(paso, 15000); return; } }   // sin lista (sin red): reintento con calma
      const vivos = logs.filter((l) => l.fallos < 3); const L = vivos[i++ % Math.max(1, vivos.length)];
      if (L) {
        try {
          const ck = await (await fetch(L.url + 'checkpoint', { cache: 'no-store' })).text(), tam = parseInt(ck.split('\n')[1], 10);
          if (tam && tam !== L.tam) { const idx = Math.floor((tam - 1) / 256), w = tam - idx * 256;
            const r = await fetch(L.url + 'tile/data/' + rutaTesela(idx) + (w < 256 ? '.p/' + w : '')); if (r.ok) {
              L.tam = tam; L.fallos = 0;
              for (const der of hojas(new Uint8Array(await r.arrayBuffer())).slice(-48)) { const c = await leeCert(der);
                if (c && !vistos.has(c.huella)) { vistos.add(c.huella); alCert(c); } }
              if (vistos.size > 50000) vistos.clear(); } }
        } catch (e) { L.fallos++; }        // sin permiso del navegador (CORS) o caído: tras 3 fallos se deja de pedir
      }
    } catch (e) { /* sin lista: se reintenta */ }
    timer = setTimeout(paso, 400);
  }
  return { arranca() { if (!activo) { activo = true; paso(); } }, para() { activo = false; clearTimeout(timer); }, get activo() { return activo; } };
}
