// VØID_LOOM · LEDGER — el DIRECTOR: decide el plano a partir del dato.
//   Red tranquila → planos lentos (CALLE, CHARCO, CABLES, VENTANA). De vez en cuando, CENIT para ver cuánto ha crecido la ciudad.
//   Transacción grande (≥ 1 BTC) → CARTEL sobre su neón (no más de una cada 20 s).
//   Bloque real → secuencia CONTRAPICADO (el cartel del bloque) → AZOTEA (la planta nueva) → CENIT, en sincronía con el impacto.
export const NOMBRE = { CALLE: 'CALLE', CARTEL: 'CARTEL', VENTANA: 'VENTANA', CHARCO: 'CHARCO', CABLES: 'CABLES', CONTRAPICADO: 'CONTRAPICADO', AZOTEA: 'AZOTEA', CENIT: 'CENIT' };
const LENTOS = [['CALLE', 16], ['CHARCO', 11], ['CABLES', 10], ['VENTANA', 9], ['CALLE', 14], ['CHARCO', 10]];

export function crearDirector({ escena, seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let plan = null, k = 0, cola = [], ultCartel = -99, ultCenit = 0;
  const nuevo = (tipo, t, dur, extra = {}) => (plan = { tipo, t0: t, dur, s: 1 + Math.floor(R() * 1000), corte: true, ...extra });
  return {
    get plan() { return plan; },
    // una transacción grande pide plano
    tx(d, info, t) {
      if (d.value < 1e8 || t - ultCartel < 20 || cola.length || (plan && plan.bloque)) return;
      ultCartel = t; cola.push(['CARTEL', 6.5, { c: escena.cartel(info.cartel) }]);
    },
    bloque(t) { cola = [['CONTRAPICADO', 7, { bloque: true }], ['AZOTEA', 6, { bloque: true }], ['CENIT', 9, { bloque: true }]]; plan = null; ultCenit = t; },
    fuerza(tipo, t, dur = 10) { cola = [[tipo, dur]]; plan = null; ultCartel = 1e9; },
    decide(t) {
      if (plan && t < plan.t0 + plan.dur && !(cola.length && !plan.bloque && cola[0][0] === 'CARTEL')) return plan;
      if (cola.length) { const [tipo, dur, ex] = cola.shift(); return nuevo(tipo, t, dur, ex); }
      if (t - ultCenit > 95) { ultCenit = t; return nuevo('CENIT', t, 8); }
      const [tipo, dur] = LENTOS[k++ % LENTOS.length]; return nuevo(tipo, t, dur * (0.85 + R() * 0.3));
    },
  };
}
