// VØID_LOOM · ROSTRO — calidad automática (consola y salida). Baja un paso si la gráfica no llega y, pasado un
// rato estable, prueba a subir otra vez: un tirón puntual no deja la obra borrosa el resto del día.
// Los cambios solo se aplican en un corte de plano, para que no se vean.
export function crearCalidad(niveles, { espera = 120, maxima = 3600 } = {}) {
  let n = 0, avg = 60, low = 0, bien = 0, esp = espera, probado = 1e9;
  return {
    get n() { return n; }, get N() { return niveles[n]; }, get fps() { return avg; },
    // dt: segundos desde el fotograma anterior · corte: true si acaba de cambiar el plano. Devuelve true si cambia el nivel
    paso(dt, corte) {
      if (!(dt > 0 && dt < 0.5)) return false;
      avg += (1 / dt - avg) * 0.05; probado += dt;
      const F = niveles[n].fps;
      if (avg < F * 0.82) { low += dt; bien = 0; } else { low = Math.max(0, low - dt * 0.5); if (avg > F * 0.94) bien += dt; }
      if (!corte) return false;
      if (low > 2.5 && n < niveles.length - 1) {
        if (probado < 90) esp = Math.min(maxima, esp * 2);      // acababa de subir y no aguanta: la próxima vez espera el doble
        n++; low = bien = 0; probado = 1e9; avg = niveles[n].fps; return true;
      }
      if (n > 0 && bien > esp) { n--; low = bien = 0; probado = 0; avg = niveles[n].fps; return true; }
      return false;
    },
    reset() { n = 0; low = bien = 0; esp = espera; probado = 1e9; avg = 60; },
  };
}
