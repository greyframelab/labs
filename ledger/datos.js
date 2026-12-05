// VØID_LOOM · LEDGER — los DATOS: Bitcoin en directo (mempool.space, abierto y gratuito).
//   transacciones: /api/mempool/recent (las últimas que han entrado en la red) cada 2 s; las nuevas se reparten en el tiempo
//   bloques:       /api/blocks/tip/height cada 8 s; si cambia, /api/v1/blocks da el bloque nuevo (número, transacciones)
// En la app de escritorio las peticiones pasan por el puente ledger://api (la app pregunta a mempool.space por su cuenta).
// ?simulado: recorre una muestra REAL guardada (muestra.js) para pruebas; la consola lo marca en rojo. Sin red no se enciende nada.
import { MUESTRA } from './muestra.js';

export function crearDatos({ alTx, alBloque, alEstado, simulado = false, cadaBloque = 75 } = {}) {
  const API = location.protocol === 'ledger:' ? 'ledger://api' : 'https://mempool.space/api';
  const st = { vivo: false, fuente: simulado ? 'MUESTRA REAL · SIMULADO' : 'MEMPOOL.SPACE', leidos: 0, bloques: 0, ritmo: 0, altura: 0 };
  const vistos = new Set(), cola = [], llegadas = [];
  const estado = () => alEstado && alEstado({ ...st });
  const j = (p) => fetch(API + p, { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

  function entra(tx) {
    if (!tx || !tx.txid || vistos.has(tx.txid)) return; vistos.add(tx.txid); if (vistos.size > 5000) vistos.clear();
    cola.push({ txid: tx.txid, value: +tx.value || 0, fee: +tx.fee || 0, vsize: +tx.vsize || 1 });
  }
  // reparte la cola en el tiempo: la ciudad no recibe ráfagas, recibe lluvia
  setInterval(() => {
    if (!cola.length) return; const n = Math.max(1, Math.round(cola.length / 10));
    for (let i = 0; i < n && cola.length; i++) { const t = cola.shift(); st.leidos++; llegadas.push(performance.now()); alTx && alTx(t); }
    while (llegadas.length && performance.now() - llegadas[0] > 10000) llegadas.shift(); st.ritmo = llegadas.length / 10;
  }, 200);

  if (simulado) {
    let k = 0, nb = 0;
    st.vivo = true; st.altura = MUESTRA.bloque.height; estado();
    alBloque && alBloque({ ...MUESTRA.bloque }, true);
    setInterval(() => { const m = MUESTRA.txs[k++ % MUESTRA.txs.length]; cola.push({ ...m, txid: m.txid }); }, 170);
    setInterval(() => { nb++; st.bloques++; st.altura = MUESTRA.bloque.height + nb; alBloque && alBloque({ height: st.altura, tx_count: MUESTRA.bloque.tx_count + nb * 37 }, false); estado(); }, cadaBloque * 1000);
    return st;
  }

  async function txs() { try { const a = await j('/mempool/recent'); a.forEach(entra); if (!st.vivo) { st.vivo = true; estado(); } } catch (e) { if (st.vivo) { st.vivo = false; estado(); } } }
  async function bloques(inicial) {
    try {
      const h = await j('/blocks/tip/height');
      if (h !== st.altura) {
        const b = (await j('/v1/blocks'))[0] || { height: h, tx_count: 0 };
        const primero = !st.altura; st.altura = b.height; if (!primero) st.bloques++;
        alBloque && alBloque({ height: b.height, tx_count: b.tx_count, hash: b.id, timestamp: b.timestamp }, primero || inicial);
        estado();
      }
    } catch (e) {}
  }
  txs(); bloques(true); setInterval(txs, 2000); setInterval(() => bloques(false), 8000);
  return st;
}
