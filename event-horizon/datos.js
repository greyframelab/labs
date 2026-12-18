// VØID_LOOM · EVENT HORIZON — los DATOS: lo que internet hace ahora mismo, de seis fuentes abiertas, sin claves.
//   1 WIKIPEDIA   ediciones de artículos de todas las Wikipedias (Wikimedia EventStreams, SSE)             → título y bytes
//   2 BITCOIN     transacciones que entran en la red y bloques nuevos (mempool.space)                        → txid e importe · BLOQUE = CHORRO
//   3 TLS         certificados que se emiten ahora (Certificate Transparency vía CertStream)                 → dominio y autoridad
//   4 RUTAS       redes de internet que desaparecen de las tablas de rutas (RIPE RIS Live, retiradas BGP)  → prefijo y sistema autónomo
//   5 BLUESKY     posts nuevos (Jetstream). Nunca el texto ni la cuenta: solo idioma e identificador         → idioma y clave
//   6 USGS        terremotos de la última hora (M ≥ 2,5)                                                      → magnitud y lugar · M ≥ 6 = CHORRO
// En la app de escritorio, las fuentes por HTTP (mempool.space y USGS) pasan por el puente eventhorizon://api.
// MEMORIA: si todas las fuentes callan más de 25 s, la pieza vuelve a dejar caer los datos reales guardados (muestra.js) y lo dice.
// ?simulado: recorre esa muestra real desde el principio (pruebas); la consola lo marca en rojo.
import { MUESTRA } from './muestra.js';
export const FUENTES = ['', 'WIKIPEDIA', 'BITCOIN', 'TLS CERTIFICATES', 'INTERNET ROUTES', 'BLUESKY', 'USGS EARTHQUAKES'];
const APP = typeof location !== 'undefined' && location.protocol === 'eventhorizon:';
const URL_MP = APP ? 'eventhorizon://api/mempool' : 'https://mempool.space/api';
const URL_USGS = APP ? 'eventhorizon://api/usgs' : 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_hour.geojson';
const mil = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const btc = (s) => (s / 1e8).toFixed(8) + ' BTC';

export function crearDatos({ alEvento, alBloque, alEstado, simulado = false } = {}) {
  const st = { fuentes: FUENTES.map(() => ({ vivo: false, ultimo: 0, n: 0 })), memoria: false, simulado, ritmo: 0, total: 0 };
  const llegadas = []; let mk = null;
  const emite = (ev) => {
    const f = st.fuentes[ev.fuente]; f.ultimo = Date.now(); f.vivo = true; f.n++; st.total++; llegadas.push(performance.now());
    alEvento && alEvento(ev);
  };
  setInterval(() => {
    const now = performance.now(); while (llegadas.length && now - llegadas[0] > 5000) llegadas.shift(); st.ritmo = llegadas.length / 5;
    for (const f of st.fuentes) if (Date.now() - f.ultimo > 30000) f.vivo = false;
    alEstado && alEstado({ ...st, fuentes: st.fuentes.map((f) => ({ ...f })) });
  }, 1000);

  if (simulado) { memoria(true); return st; }

  // 1 · WIKIPEDIA (solo artículos, sin bots, sin Wikidata ni Commons)
  (function wiki() {
    let es; try { es = new EventSource('https://stream.wikimedia.org/v2/stream/recentchange'); } catch (e) { return setTimeout(wiki, 8000); }
    es.onmessage = (m) => {
      let d; try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.namespace !== 0 || d.bot || !/wiki$/.test(d.wiki || '') || /^(wikidata|commons|meta|species)wiki$/.test(d.wiki) || (d.type !== 'edit' && d.type !== 'new')) return;
      const lang = d.wiki.replace(/wiki$/, '').toUpperCase(), delta = ((d.length && d.length.new) || 0) - ((d.length && d.length.old) || 0);
      emite({ fuente: 1, texto: `${lang}.WIKIPEDIA · ${d.title} · ${delta >= 0 ? '+' : ''}${mil(delta)} B`, peso: Math.min(1, Math.abs(delta) / 4000) });
    };
    es.onerror = () => { try { es.close(); } catch (e) {} setTimeout(wiki, 8000); };
  })();

  // 2 · BITCOIN (mempool.space): transacciones cada 2 s, bloque nuevo cada ~10 min
  const vistos = new Set(); let altura = 0;
  const j = (u) => fetch(u, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  async function txs() {
    try { const a = await j(URL_MP + '/mempool/recent');
      for (const tx of a.slice(0, 6)) { if (vistos.has(tx.txid)) continue; vistos.add(tx.txid); if (vistos.size > 4000) vistos.clear();
        emite({ fuente: 2, texto: `TX ${tx.txid} · ${btc(+tx.value || 0)}`, hex: tx.txid, peso: Math.min(1, Math.log10(1 + (+tx.value || 0)) / 10) }); }
    } catch (e) {}
  }
  async function bloque() {
    try { const h = await j(URL_MP + '/blocks/tip/height');
      if (h !== altura) { const b = (await j(URL_MP + '/v1/blocks'))[0] || { height: h, tx_count: 0, id: '' }; const primero = !altura; altura = b.height;
        const ev = { fuente: 2, texto: `BLOCK ${mil(b.height)} · ${mil(b.tx_count)} TX · ${b.id}`, hex: b.id, peso: 1 };
        emite(ev); if (!primero) alBloque && alBloque({ tipo: 'bloque', altura: b.height, tx: b.tx_count, hash: b.id, hora: b.timestamp }); }
    } catch (e) {}
  }
  txs(); bloque(); setInterval(txs, 2000); setInterval(bloque, 8000);

  // 3 · TLS (CertStream)
  ws('wss://certstream.calidog.io/', null, (d) => {
    if (d.message_type !== 'certificate_update') return;
    const lc = (d.data && d.data.leaf_cert) || {}, dom = (lc.all_domains || [])[0]; if (!dom || Math.random() > 0.25) return;
    const ca = ((lc.issuer && (lc.issuer.O || lc.issuer.CN)) || '').toUpperCase();
    emite({ fuente: 3, texto: `TLS CERT · ${dom} · ${ca}`, hex: (lc.fingerprint || '').replace(/:/g, ''), peso: 0.3 });
  });
  // 4 · RUTAS (RIPE RIS Live): solo las retiradas, redes que dejan de ser alcanzables
  ws('wss://ris-live.ripe.net/v1/ws/?client=void-loom-event-horizon', (s) => s.send(JSON.stringify({ type: 'ris_subscribe', data: { type: 'UPDATE', host: 'rrc00', socketOptions: { includeRaw: false } } })), (m) => {
    const x = m.data || {}; const w = x.withdrawals || []; if (!w.length || Math.random() > 0.35) return;
    emite({ fuente: 4, texto: `ROUTE WITHDRAWN · ${w[0]} · AS${x.peer_asn || '?'} · ${String(x.host || 'RRC').toUpperCase().replace('.RIPE.NET', '')}`, peso: Math.min(1, w.length / 20) });
  });
  // 5 · BLUESKY (Jetstream): un post nuevo = idioma e identificador; nunca el texto ni la cuenta
  ws('wss://jetstream2.us-east.bsky.network/subscribe?wantedCollections=app.bsky.feed.post', null, (d) => {
    if (d.kind !== 'commit' || !d.commit || d.commit.operation !== 'create' || Math.random() > 0.2) return;
    const lang = ((d.commit.record && d.commit.record.langs && d.commit.record.langs[0]) || '··').toUpperCase();
    emite({ fuente: 5, texto: `BLUESKY · NEW POST · ${lang} · ${d.commit.rkey}`, peso: 0.25 });
  });
  // 6 · USGS: terremotos de la última hora (cada minuto); M ≥ 6 dispara el chorro
  const sismos = new Set(); let primeraUSGS = true;
  async function usgs() {
    try { const g = await j(URL_USGS);
      for (const f of g.features || []) { if (sismos.has(f.id)) continue; sismos.add(f.id); const p = f.properties || {};
        emite({ fuente: 6, texto: `USGS ${f.id} · M${(+p.mag).toFixed(1)} · ${String(p.place || '').toUpperCase()}`, peso: Math.min(1, (+p.mag - 2) / 5) });
        if (!primeraUSGS && +p.mag >= 6) alBloque && alBloque({ tipo: 'sismo', mag: +p.mag, lugar: p.place, id: f.id }); }
      primeraUSGS = false;
    } catch (e) {}
  }
  usgs(); setInterval(usgs, 60000);

  function ws(url, alAbrir, alMensaje) {
    let s, espera = 3000;
    (function con() {
      try { s = new WebSocket(url); } catch (e) { return setTimeout(con, espera); }
      s.onopen = () => { espera = 3000; alAbrir && alAbrir(s); };
      s.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch (e) { return; } alMensaje(d); };
      s.onclose = s.onerror = () => { try { s.close(); } catch (e) {} s = null; setTimeout(con, espera); espera = Math.min(60000, espera * 2); };
    })();
  }
  // MEMORIA: si nada llega en 25 s, cae la muestra real guardada (y la línea de sala lo dice)
  setInterval(() => { const vivo = st.fuentes.some((f) => Date.now() - f.ultimo < 25000); if (!vivo && !st.memoria) memoria(true); if (vivo && st.memoria) memoria(false); }, 3000);
  function memoria(on) {
    st.memoria = on; if (mk) { clearInterval(mk); mk = null; } if (!on) return;
    let k = 0; const L = MUESTRA.eventos;
    mk = setInterval(() => { const ev = L[k++ % L.length]; alEvento && alEvento({ ...ev }); llegadas.push(performance.now());
      if (k % 1200 === 400) alBloque && alBloque({ ...MUESTRA.bloque, tipo: 'bloque', memoria: true }); }, 140);
  }
  return st;
}
