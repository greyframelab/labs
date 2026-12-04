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
  async function cargaLista() {
    const r = await fetchFn(LISTA, { headers: UA }); if (!r.ok) throw new Error('lista ' + r.status);
    const j = await r.json(), ahora = Date.now(), out = [];
    for (const op of j.operators || []) for (const l of op.logs || []) {
      const st = l.state || {}, ok = st.usable || st.qualified;
      const ti = l.temporal_interval, enIntervalo = !ti || (Date.parse(ti.start_inclusive) <= ahora && ahora < Date.parse(ti.end_exclusive));
      if (ok && enIntervalo && l.url) out.push({ url: l.url.replace(/\/?$/, '/'), nombre: l.description || op.name, tam: 0 });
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
  async function paso() {
    if (!activo) return;
    try {
      if (!logs.length || Date.now() - ultimaLista > 6 * 3600000) await cargaLista();
      const L = logs[i++ % logs.length];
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
