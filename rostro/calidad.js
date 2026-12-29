// VØID_LOOM · ROSTRO — calidad automática (consola y salida). Lo primero es que no se trabe: si la gráfica no llega,
// baja la resolución interna antes que los fotogramas. El nivel de partida se mide al arrancar (escoger), así que la
// pieza empieza fluida en vez de descubrirlo a tirones delante del público.
//  · si va justa, espera a un corte de plano para que el cambio no se vea; si va mal de verdad, baja ya
//  · vuelve a probar un nivel mejor muy de tarde en tarde, y si no aguanta no insiste en dos horas
export const NIVELES = [
  { k: 1, opt: true, brillo: true, fino: true, fps: 60 },
  { k: 0.86, opt: true, brillo: true, fino: true, fps: 60 },
  { k: 0.72, opt: true, brillo: true, fino: true, fps: 60 },
  { k: 0.6, opt: true, brillo: true, fino: false, fps: 60 },
  { k: 0.5, opt: false, brillo: true, fino: false, fps: 60 },
  { k: 0.6, opt: false, brillo: true, fino: false, fps: 30 },
  { k: 0.45, opt: false, brillo: false, fino: false, fps: 30 },
];
export function crearCalidad(ritmo, { espera = 300, castigo = 7200 } = {}) {
  let n = 0, avg = 60, low = 0, mal = 0, bien = 0, probado = 1e9, techo = 0, techoT = 0;
  const ir = (k) => { n = k; low = mal = bien = 0; ritmo.pide(NIVELES[n].fps); avg = ritmo.fps; };
  ir(0);
  return {
    get n() { return n; }, get N() { return NIVELES[n]; }, get fps() { return avg; },
    // mide cada nivel con la gráfica de verdad y se queda con el mejor que deja aire (25 %)
    async escoger(esc) {
      for (let k = 0; k < NIVELES.length; k++) {
        ir(k); esc.nivel(NIVELES[k]); const ms = esc.medir(); await new Promise((r) => setTimeout(r, 0));
        if (ms * 1.25 < 1000 / ritmo.fps) break;
      }
      probado = 1e9; techo = Math.max(0, n - 1); techoT = castigo; return n;   // lo medido manda: no se pone a probar niveles que ya no aguantaron
    },
    // dt: segundos desde el fotograma anterior · corte: true si acaba de cambiar el plano. Devuelve true si cambia el nivel
    paso(dt, corte) {
      if (!(dt > 0 && dt < 0.5)) return false;
      avg += (1 / dt - avg) * 0.05; probado += dt; if (techoT > 0 && (techoT -= dt) <= 0) techo = 0;
      const F = ritmo.fps, s = dt * F;                                   // s: cuántos fotogramas ha durado este
      mal = avg < F * 0.7 ? mal + dt : 0;
      if (avg < F * 0.9) { low += dt; bien = 0; } else { low = Math.max(0, low - dt * 0.5); bien = s > 1.6 ? 0 : bien + dt; }
      if (((corte && low > 1.5) || mal > 1.2) && n < NIVELES.length - 1) {
        if (probado < 120) { techo = n + 1; techoT = castigo; }
        ir(n + 1); probado = 1e9; return true;
      }
      if (corte && n > techo && bien > espera) { ir(n - 1); probado = 0; return true; }
      return false;
    },
  };
}
