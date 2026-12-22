// VØID_LOOM · UNVISITED — los DATOS en vivo: los certificados que se emiten ahora mismo en todo el mundo.
// Certificate Transparency: cada certificado TLS que emite una autoridad se publica en registros públicos y auditables.
//   1 · CertStream (wss://certstream.calidog.io): el flujo agregado de esos registros, en directo.
//   2 · En la app de escritorio, si CertStream no responde, la app lee ella misma los registros de Google, Cloudflare,
//       Sectigo… (lista oficial de Chrome) por el puente unvisited://ct y pasa cada certificado ya leído.
//   3 · En el navegador, si CertStream no responde, se leen directamente los registros de teselas (ct-web.js).
// Sin conexión la pieza no inventa nada: no nacen salas nuevas y el edificio se queda como estaba.
// ?simulado usa un flujo simulado (solo para pruebas; la consola lo dice en rojo).
import { crearSim } from './sim.js';
import { crearLectorWeb } from './ct-web.js';

const CERTSTREAM = 'wss://certstream.calidog.io/';
const EN_APP = typeof location !== 'undefined' && location.protocol === 'unvisited:';

export function crearDatos({ alCert, alEstado, simulado = false } = {}) {
  let fuente = 'SIN SEÑAL', ultimo = 0, ws = null, reintento = 2000, puenteSeq = 0, puenteActivo = false;
  const estado = () => alEstado && alEstado({ fuente: vivo() ? fuente : 'SIN SEÑAL', vivo: vivo() });
  const vivo = () => Date.now() - ultimo < 15000;
  const entra = (c, f) => { ultimo = Date.now(); if (fuente !== f) { fuente = f; estado(); } alCert && alCert(c); };

  if (simulado) {
    const S = crearSim(Date.now() & 0xffff, 0.00005); let t0 = performance.now(), acum = 0;
    setInterval(() => { const t = (performance.now() - t0) / 1000; acum += S.porSegundo(t) * 0.1; while (acum >= 1) { acum--; entra(S.cert(t), 'SIMULADO'); } }, 100);
    return { get fuente() { return 'SIMULADO'; }, get vivo() { return true; } };
  }

  // 1 · CertStream
  function conecta() {
    try { ws = new WebSocket(CERTSTREAM); } catch (e) { return programa(); }
    ws.onmessage = (m) => {
      let d; try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.message_type !== 'certificate_update') return;
      const lc = (d.data && d.data.leaf_cert) || {}, all = lc.all_domains || [];
      if (!all.length) return;
      const issuer = (lc.issuer && (lc.issuer.O || lc.issuer.CN)) || '';
      entra({ domain: all[0], san: all.length, issuer, huella: (lc.fingerprint || '').replace(/:/g, ''), caduca: +lc.not_after || 0, reloj: Date.now() / 1000, t: Date.now() / 1000 }, 'CERTSTREAM');
    };
    ws.onclose = ws.onerror = () => { try { ws.close(); } catch (e) {} ws = null; estado(); programa(); };
  }
  function programa() { setTimeout(conecta, reintento); reintento = Math.min(60000, reintento * 2); }
  conecta();

  // 2 · el puente de la app: registros de Certificate Transparency leídos por la propia app
  if (EN_APP) {
    setInterval(async () => {
      if (fuente === 'CERTSTREAM' && vivo()) { if (puenteActivo) { puenteActivo = false; fetch('unvisited://ct/parar').catch(() => {}); } return; }
      puenteActivo = true;
      try {
        const r = await fetch('unvisited://ct/feed?desde=' + puenteSeq, { cache: 'no-store' }); if (!r.ok) return;
        const j = await r.json(); puenteSeq = j.seq;
        for (const c of j.certs || []) entra(c, 'LOGS CT');
      } catch (e) { /* sin puente: nada */ }
    }, 600);
  }
  // 3 · en el navegador: los registros de teselas, leídos aquí mismo, mientras CertStream calle
  if (!EN_APP) {
    const W = crearLectorWeb((c) => entra(c, 'LOGS CT'));
    setInterval(() => { const cs = fuente === 'CERTSTREAM' && vivo(); if (cs && W.activo) W.para(); else if (!cs && !W.activo) W.arranca(); }, 4000);
  }
  setInterval(estado, 2000);
  return { get fuente() { return vivo() ? fuente : 'SIN SEÑAL'; }, get vivo() { return vivo(); } };
}
