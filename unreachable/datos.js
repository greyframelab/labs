// VØID_LOOM · UNREACHABLE — los DATOS en vivo.
//   RIS Live (RIPE NCC): cada anuncio y cada retirada de rutas de internet, en el momento en que los colectores los ven.
//   IODA (Georgia Tech): apagones de internet por país, detectados con varias señales (BGP, sondas activas, telescopio).
// Si no hay conexión, la pieza no inventa nada: el lienzo se queda quieto y las heridas se cierran despacio.
import { rects } from './hilbert.js';

const RIS = 'wss://ris-live.ripe.net/v1/ws/?client=void-loom-unreachable';
const IODA = (typeof location !== 'undefined' && location.protocol === 'unreachable:' ? 'unreachable://ioda' : 'https://api.ioda.inetintel.cc.gatech.edu') + '/v2';   // en la app, por el puente (sin CORS)

export function crearDatos({ alEvento, alEstado, colectores = ['rrc00', 'rrc01', 'rrc03', 'rrc21'] } = {}) {
  let ws = null, vivo = false, ultimo = 0, reintento = 1000;
  const cuenta = { R: 0, A: 0 }, porSegundo = [], redes = new Map();   // ventana de 60 s; quién retira más
  const visto = new Map();                                             // un mismo prefijo, una vez por segundo (los colectores repiten)
  function conecta() {
    try { ws = new WebSocket(RIS); } catch (e) { return programa(); }
    ws.onopen = () => { vivo = true; reintento = 1000;
      for (const host of colectores) ws.send(JSON.stringify({ type: 'ris_subscribe', data: { type: 'UPDATE', host, socketOptions: { includeRaw: false } } }));
      alEstado && alEstado({ vivo: true }); };
    ws.onmessage = (m) => { let d; try { d = JSON.parse(m.data); } catch (e) { return; } if (d.type !== 'ris_message') return;
      const x = d.data || {}, t = Date.now(), path = x.path || [], origen = path.length ? path[path.length - 1] : null; ultimo = t;
      const uno = (tipo, p) => { const k = tipo + p; if (t - (visto.get(k) || 0) < 1000) return; visto.set(k, t);
        const r = rects(p); if (!r) return; cuenta[tipo]++; alEvento && alEvento({ tipo, prefijo: p, rects: r, red: origen, t });
        if (tipo === 'R' && origen) redes.set(origen, (redes.get(origen) || 0) + 1); };
      for (const p of (x.withdrawals || [])) uno('R', p);
      for (const a of (x.announcements || [])) for (const p of (a.prefixes || [])) uno('A', p);
      if (visto.size > 200000) visto.clear(); };
    ws.onclose = ws.onerror = () => { if (vivo) { vivo = false; alEstado && alEstado({ vivo: false }); } programa(); };
  }
  function programa() { setTimeout(conecta, reintento); reintento = Math.min(60000, reintento * 2); }
  // cada segundo: ritmo de retiradas y anuncios (para el director y el sonido)
  setInterval(() => { porSegundo.push({ R: cuenta.R, A: cuenta.A, t: Date.now() }); cuenta.R = 0; cuenta.A = 0; if (porSegundo.length > 3600) porSegundo.shift(); }, 1000);
  function ritmo(seg = 10) { const v = porSegundo.slice(-seg); const s = v.reduce((a, b) => ({ R: a.R + b.R, A: a.A + b.A }), { R: 0, A: 0 }); return { R: s.R / Math.max(1, v.length), A: s.A / Math.max(1, v.length) }; }
  function hora() { const h = Date.now() - 3600000; return porSegundo.filter(x => x.t >= h).reduce((a, b) => ({ R: a.R + b.R, A: a.A + b.A }), { R: 0, A: 0 }); }
  function quienRetira() { let m = null; for (const [k, v] of redes) if (!m || v > m[1]) m = [k, v]; redes.clear(); return m; }

  // IODA: alertas de país de la última hora. Formato defensivo: si cambia, simplemente no hay apagones que mostrar.
  let apagones = [];
  async function leeIODA() {
    const hasta = Math.floor(Date.now() / 1000), desde = hasta - 3 * 3600;
    try { const r = await fetch(`${IODA}/outages/alerts?from=${desde}&until=${hasta}&entityType=country&limit=200`, { cache: 'no-store' }); if (!r.ok) throw 0;
      const j = await r.json(), lista = Array.isArray(j.data) ? j.data : (j.data && j.data.alerts) || [], porPais = new Map();
      for (const a of lista) { const ent = a.entity || {}, cc = (ent.code || '').toUpperCase(); if (!cc || (ent.type && ent.type !== 'country')) continue;
        const nivel = a.level || a.condition || ''; const t = (a.time || a.from || 0) * 1000;
        const p = porPais.get(cc) || { cc, nombre: ent.name || cc, critico: 0, ultimo: 0 }; if (/critical/i.test(nivel)) p.critico++; p.ultimo = Math.max(p.ultimo, t); porPais.set(cc, p); }
      apagones = [...porPais.values()].filter(p => p.critico > 0 && Date.now() - p.ultimo < 90 * 60000).sort((a, b) => b.critico - a.critico).slice(0, 4);
    } catch (e) { /* sin IODA: no se muestra ningún país caído */ }
  }
  leeIODA(); setInterval(leeIODA, 5 * 60000);
  conecta();
  return { ritmo, hora, quienRetira, get apagones() { return apagones; }, get vivo() { return vivo && Date.now() - ultimo < 15000; } };
}
