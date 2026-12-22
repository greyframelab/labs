// VØID_LOOM · UNVISITED · lector de Certificate Transparency (proceso principal de la app)
// Si CertStream no responde, la app lee ella misma los registros públicos de CT que Chrome considera válidos
// (lista oficial: gstatic.com/ct/log_list/v3/log_list.json), toma los últimos certificados de cada uno y los lee con
// crypto.X509Certificate (dominios, emisor, huella). La pieza los recoge por el puente unvisited://ct/feed.
'use strict';
const crypto = require('crypto');
const LISTA = 'https://www.gstatic.com/ct/log_list/v3/log_list.json';
const UA = { 'user-agent': 'VOID_LOOM-UNVISITED/1.0 (installation; greyframelab.github.io/labs)' };

function crearLectorCT(fetchFn) {
  let logs = [], i = 0, activo = false, timer = null, seq = 0, ultimaLista = 0;
  const cola = [], vistos = new Set();
  // QUÉ REGISTROS LEER. Cada registro guarda los certificados que CADUCAN en su intervalo (no los emitidos en él): los que
  // se emiten hoy caducan dentro de 3 meses o 1 año, así que se leen los registros cuyo intervalo cae entre hoy y dentro de
  // 400 días. Antes se elegía el intervalo que contenía la fecha de hoy y, a final de año, esos registros ya no reciben casi
  // nada: por eso la pieza se quedó sin certificados en diciembre de 2026.
  // Se leen los dos tipos de la lista oficial: los clásicos (RFC 6962, get-sth / get-entries) y los de teselas
  // (static-ct-api: checkpoint + tile/data), que es donde publican ya Let's Encrypt, Google y otros.
  async function cargaLista() {
    const r = await fetchFn(LISTA, { headers: UA }); if (!r.ok) throw new Error('lista ' + r.status);
    const j = await r.json(), ahora = Date.now(), lejos = ahora + 400 * 864e5, out = [];
    const vale = (l) => { const st = l.state || {}, ti = l.temporal_interval;
      return (st.usable || st.qualified) && (!ti || (Date.parse(ti.end_exclusive) > ahora && Date.parse(ti.start_inclusive) < lejos)); };
    for (const op of j.operators || []) {
      for (const l of op.logs || []) if (vale(l) && l.url) out.push({ tipo: 'rfc', url: l.url.replace(/\/?$/, '/'), nombre: l.description || op.name, tam: 0 });
      for (const l of op.tiled_logs || []) if (vale(l) && l.monitoring_url) out.push({ tipo: 'tesela', url: l.monitoring_url.replace(/\/?$/, '/'), nombre: l.description || op.name, tam: 0 });
    }
    logs = out; ultimaLista = ahora;
  }
  function lee(der) {
    try {
      const x = new crypto.X509Certificate(der);
      const dns = (x.subjectAltName || '').split(/,\s*/).filter((s) => s.startsWith('DNS:')).map((s) => s.slice(4));
      const cn = /CN=([^\n]+)/.exec(x.subject || ''); const all = dns.length ? dns : cn ? [cn[1]] : [];
      if (!all.length) return null;
      const o = /O=([^\n]+)/.exec(x.issuer || ''), icn = /CN=([^\n]+)/.exec(x.issuer || '');
      return { domain: all[0], san: all.length, issuer: (o && o[1]) || (icn && icn[1]) || '', huella: (x.fingerprint256 || '').replace(/:/g, '').toLowerCase(), caduca: Math.round(Date.parse(x.validTo) / 1000) || 0, reloj: Date.now() / 1000, t: Date.now() / 1000 };
    } catch (e) { return null; }
  }
  // MerkleTreeLeaf (RFC 6962): versión, tipo, sello de tiempo, tipo de entrada; x509 → certificado en la hoja; precert → certificado en extra_data
  function entrada(e) {
    const leaf = Buffer.from(e.leaf_input, 'base64'), tipo = leaf.readUInt16BE(10);
    if (tipo === 0) { const n = leaf.readUIntBE(12, 3); return lee(leaf.subarray(15, 15 + n)); }
    const extra = Buffer.from(e.extra_data || '', 'base64'); if (extra.length < 3) return null;
    const n = extra.readUIntBE(0, 3); return lee(extra.subarray(3, 3 + n));
  }
  // static-ct-api: índice de tesela en grupos de 3 cifras (x001/x234/067) y hoja TileLeaf
  const rutaTesela = (n) => { const g = []; do { g.unshift(String(n % 1000).padStart(3, '0')); n = Math.floor(n / 1000); } while (n > 0); return g.map((x, k) => (k < g.length - 1 ? 'x' : '') + x).join('/'); };
  function hojas(buf) {
    const out = []; let o = 0;
    const u24 = () => { const n = buf.readUIntBE(o, 3); o += 3; return n; }, u16 = () => { const n = buf.readUInt16BE(o); o += 2; return n; };
    while (o + 10 <= buf.length) {
      o += 8; const tipo = u16(); let der;
      const salta = (n) => { o += n; };   // (o += u16() perdería el avance que hace la propia lectura)
      if (tipo === 0) { const n = u24(); der = buf.subarray(o, o + n); o += n; salta(u16()); salta(u16()); }
      else if (tipo === 1) { o += 32; salta(u24()); salta(u16()); const n = u24(); der = buf.subarray(o, o + n); o += n; salta(u16()); }
      else break;
      out.push(der);
    }
    return out;
  }
  async function pasoTesela(L) {
    const ck = await (await fetchFn(L.url + 'checkpoint', { headers: UA })).text();
    const tam = parseInt(ck.split('\n')[1], 10); if (!tam || tam === L.tam) return;
    const idx = Math.floor((tam - 1) / 256), w = tam - idx * 256;
    const r = await fetchFn(L.url + 'tile/data/' + rutaTesela(idx) + (w < 256 ? '.p/' + w : ''), { headers: UA }); if (!r.ok) return;
    const ders = hojas(Buffer.from(await r.arrayBuffer())); L.tam = tam;
    for (const der of ders.slice(-48)) mete(lee(der));
  }
  function mete(c) { if (!c || vistos.has(c.huella)) return; vistos.add(c.huella); c.seq = ++seq; cola.push(c); }
  async function paso() {
    if (!activo) return;
    try {
      if (!logs.length || Date.now() - ultimaLista > 6 * 3600000) { try { await cargaLista(); } catch (e) { if (!logs.length) { timer = setTimeout(paso, 15000); return; } } }   // sin lista y sin red: reintento con calma
      const L = logs[i++ % logs.length];
      if (L.tipo === 'tesela') { await pasoTesela(L); if (vistos.size > 50000) vistos.clear(); if (cola.length > 4000) cola.splice(0, cola.length - 4000); timer = setTimeout(paso, 300); return; }
      const sth = await (await fetchFn(L.url + 'ct/v1/get-sth', { headers: UA })).json(), tam = sth.tree_size;
      if (tam && tam !== L.tam) {
        const fin = tam - 1, ini = Math.max(L.tam || 0, tam - 48);
        const r = await fetchFn(`${L.url}ct/v1/get-entries?start=${ini}&end=${fin}`, { headers: UA });
        if (r.ok) { const j = await r.json(); L.tam = tam;
          for (const e of j.entries || []) { const c = entrada(e); if (!c || vistos.has(c.huella)) continue; vistos.add(c.huella); c.seq = ++seq; cola.push(c); }
          if (vistos.size > 50000) vistos.clear(); if (cola.length > 4000) cola.splice(0, cola.length - 4000); }
      }
    } catch (e) { /* un registro que no responde: se pasa al siguiente */ }
    timer = setTimeout(paso, 300);
  }
  return {
    arranca() { if (activo) return; activo = true; paso(); },
    para() { activo = false; clearTimeout(timer); },
    desde(n) { if (!activo) this.arranca(); return { seq, certs: cola.filter((c) => c.seq > n).slice(-800) }; },
  };
}
module.exports = { crearLectorCT };
