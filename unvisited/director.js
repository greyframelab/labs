// VØID_LOOM · UNVISITED — el DIRECTOR. Decide en vivo qué se mira y cómo, con lo que va llegando.
//   SALA      la sala recién nacida, desde dentro, a la altura de los ojos
//   TRIPODE   el escáner de cerca, el abanico pasando por delante
//   PASILLO   travelling por el edificio, a ras de suelo
//   PLANTA    cenital: la rejilla y los anillos del escaneo (precisión)
//   REGISTRO  rasante sobre el libro: la fila del certificado elegido y, al final, su sala
//   ESCALA    la cámara se aleja hasta ver todo lo que ha nacido (como mucho, una vez cada 28 s)
//   IMPOSTOR  interrumpe lo que sea cuando nace un impostor: todo se apaga menos la sala roja
//   GLOSA     el escáner escribe en el suelo una frase hecha con el dato real (cada 40–60 s, después de cada impostor y a cada hora en punto)
// Los comodines prefieren PASILLO. Nunca dos planos iguales seguidos.
export const PLANOS = ['SALA', 'TRIPODE', 'PASILLO', 'PLANTA', 'REGISTRO', 'ESCALA', 'IMPOSTOR', 'GLOSA'];
export const NOMBRE = { SALA: 'SALA', TRIPODE: 'TRÍPODE', PASILLO: 'PASILLO', PLANTA: 'PLANTA', REGISTRO: 'REGISTRO', ESCALA: 'ESCALA', IMPOSTOR: 'IMPOSTOR', GLOSA: 'GLOSA' };

export function crearDirector({ escena, seed = 7 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const rr = (a, b) => a + (b - a) * R();
  let plan = null, ultimaEscala = 0, pendientes = [], proximaGlosa = rr(26, 38), forzada = null;
  const DUR = { SALA: [5.5, 7.5], TRIPODE: [3.8, 5], PASILLO: [6, 8], PLANTA: [5, 6.5], ESCALA: [9, 9], REGISTRO: [6, 7.5], IMPOSTOR: [5.5, 5.5], GLOSA: [9.5, 9.5] };
  const mejor = (lista) => lista.sort((a, b) => b.c.score - a.c.score)[0] || null;
  function salaPara(t, tipo) {
    const vivas = escena.salas.filter((r) => !r.muerta);
    if (tipo === 'REGISTRO') return mejor(vivas.filter((r) => r.ledger && r.tb > t - 6 && r.tb <= t + 1.5));
    return mejor(vivas.filter((r) => r.tb >= t + 0.2 && r.tb <= t + 2.6)) || mejor(vivas.filter((r) => r.tb > t - 4 && r.tb <= t + 6)) || vivas[vivas.length - 1] || null;
  }
  function nuevo(t, forzado) {
    let tipo = forzado, sala = null;
    const trasImpostor = plan && plan.tipo === 'IMPOSTOR';
    if (!tipo && (trasImpostor || forzada || t >= proximaGlosa)) { tipo = 'GLOSA'; sala = trasImpostor ? escena.sala(plan.sala) : salaPara(t - 3, 'SALA'); proximaGlosa = t + rr(40, 60); }
    if (tipo === 'GLOSA') { const [a, b] = DUR.GLOSA; const ctx = forzada; forzada = null; plan = { tipo, t0: t, dur: rr(a, b), sala: sala ? sala.id : null, corte: !!plan, glosa: ctx || {} }; return plan; }
    if (!tipo) {
      const opts = ['SALA', 'SALA', 'TRIPODE', 'PASILLO', 'PLANTA', 'SALA', 'REGISTRO'];
      if (t - ultimaEscala > 28 && escena.vivas() > 12) opts.push('ESCALA', 'ESCALA', 'ESCALA');
      do { tipo = opts[Math.floor(R() * opts.length)]; } while (plan && tipo === plan.tipo);
      if (!plan) tipo = 'SALA';
      sala = salaPara(t, tipo);
      if (tipo === 'REGISTRO' && !sala) { tipo = 'SALA'; sala = salaPara(t, tipo); }
      if (plan && sala && sala.wild && tipo === 'SALA' && plan.tipo !== 'PASILLO' && R() < 0.5) tipo = 'PASILLO';
      if (tipo === 'ESCALA') ultimaEscala = t;
    } else sala = forzado === 'IMPOSTOR' ? pendientes.shift() : salaPara(t, tipo);
    const [a, b] = DUR[tipo]; let dur = rr(a, b);
    // si un impostor va a nacer pronto, el plano termina justo antes (nada de planos de un segundo)
    if (tipo !== 'IMPOSTOR' && pendientes.length) { const hasta = pendientes[0].tb - 0.6 - t; if (hasta < dur) dur = Math.max(1.6, hasta); }
    plan = { tipo, t0: t, dur, sala: sala ? sala.id : null, corte: !!plan };
    return plan;
  }
  return {
    // el comisario avisa de cada sala; si es un impostor, el director corta para verlo nacer
    sala(r) { if (r && r.imp) pendientes.push(r); },
    decide(t) {
      if (pendientes.length && pendientes[0].tb - 0.6 <= t + 0.05 && (!plan || plan.tipo !== 'IMPOSTOR' || t >= plan.t0 + plan.dur)) return nuevo(t, 'IMPOSTOR');
      while (pendientes.length && pendientes[0].tb < t - 3) pendientes.shift();
      if (!plan || t >= plan.t0 + plan.dur) return nuevo(t);
      return plan;
    },
    // la hora en punto: la pieza escribe cuántos lugares han nacido en la última hora
    fuerza(ctx) { forzada = ctx; },
    get plan() { return plan; },
  };
}
