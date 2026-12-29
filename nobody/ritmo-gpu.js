// VØID_LOOM · RITMO-GPU — el compás de la SALIDA (original en shared/ritmo-gpu.js; copia idéntica en cada pieza: las apps de escritorio solo empaquetan su carpeta).
// Una proyección que va a saltos se nota más que una con algo menos de resolución. Este módulo:
//  · TOPE DE PÍXELES: nunca dibuja más de ~2,1 Mpx (1080p). En una pantalla 4K o retina la imagen se reescala; en sala no se ve.
//  · RESOLUCIÓN ADAPTABLE: si la gráfica pierde fotogramas de forma sostenida, baja la resolución por pasos (hasta minEsc);
//    si sobra margen, la sube. El cambio se aplica en un corte de plano (alCorte), donde no se nota; si no llega corte, a los pocos segundos.
//  · 30 FPS EXACTOS: si ni con la resolución mínima llega, dibuja uno de cada dos refrescos. 30 constantes se ven fluidos;
//    45 irregulares se ven a saltos. Cada cierto tiempo vuelve a probar 60, también en un corte.
//  · ?ritmo=60 · ?ritmo=30 · ?ritmo=fijo en la URL lo fuerzan (fijo: sin adaptar, para pruebas).
// Uso:  const R = crearRitmo({ alCambiar: (w, h) => E.resize(w, h) });  let [W, H] = R.dims();
//       bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; … E.frame(…); }    al cambiar de plano: R.alCorte();
export function crearRitmo({ tope = 2.1e6, minEsc = 0.55, alCambiar = null, adapta = true } = {}) {
  const P = new URLSearchParams(location.search).get('ritmo');
  const fijo = P === 'fijo' || !adapta;
  let esc = 1, medio = P === '30', tDib = 0;
  let last = 0, per = 1000 / 60, minV = 1e9, tMin = 0, malos = 0, total = 0, tVentana = 0, pendiente = null, tPend = 0, tMedio = 0, tSubida = 0, buenos = 0, techo = 1, tTecho = 0, t0 = 0;
  const dpr = () => Math.min(2, devicePixelRatio || 1);
  function dims(w = innerWidth, h = innerHeight) {
    let W = w * dpr(), H = h * dpr(); const k = Math.min(1, Math.sqrt(tope / (W * H))) * esc;
    return [Math.max(64, Math.round(W * k)), Math.max(36, Math.round(H * k))];
  }
  const aplica = () => { if (pendiente == null) return; esc = pendiente; pendiente = null; if (alCambiar) alCambiar(...dims()); };
  const pide = (e, now) => { if (pendiente == null) tPend = now; pendiente = e; };
  function paso(now) {
    const dt = last ? now - last : per; last = now;
    // periodo de refresco real (50, 60, 75, 120 Hz…): el intervalo más corto de los últimos 10 s. Si ninguno baja de 21 ms
    // la gráfica no llega nunca a tiempo: se toma 60 Hz (las pantallas y proyectores van a 50 Hz o más)
    if (dt > 4 && dt < minV) minV = dt;
    if (!tMin) tMin = now; else if (now - tMin > 10000) { per = minV > 21 ? 1000 / 60 : minV; minV = 1e9; tMin = now; } else if (minV < per) per = minV;
    // a 30 fps: se dibuja si han pasado dos refrescos desde el último dibujo (por tiempo, no por paridad: no se desfasa)
    if (medio) { if (now - tDib < per * 2 - 4) return false; }
    const dDib = tDib ? now - tDib : dt; tDib = now;
    if (fijo || P === '30') return true;
    if (!t0) t0 = now; if (now - t0 < 5000) return true;            // arranque: compilación de shaders y cargas, no se mide
    // ventana de 2 s: ¿qué parte de los fotogramas llegó tarde?
    const esperado = per * (medio ? 2 : 1); total++; if (dDib > esperado * 1.45 && dDib < 400) malos++;
    if (!tVentana) tVentana = now;
    if (now - tVentana > 2000) {
      const r = malos / Math.max(1, total); malos = total = 0; tVentana = now;
      if (r > 0.08) { buenos = 0;
        if (pendiente != null) { /* ya hay un cambio en camino: se espera a que se aplique antes de pedir otro */ }
        else if (esc > minEsc + 0.01) { techo = esc; tTecho = now; pide(Math.max(minEsc, esc * 0.85), now); }
        else if (!medio && P !== '60') { medio = true; tMedio = now; }
      } else if (r < 0.01) {
        buenos++;
        // sube con calma y sin volver durante 3 min al nivel que ya falló (si no, oscila)
        const tope2 = now - tTecho < 180000 ? techo * 0.9 : 1;
        if (!medio && pendiente == null && esc < tope2 && buenos >= 4 && now - tSubida > 8000) { tSubida = now; pide(Math.min(tope2, esc * 1.1), now); }
      }
      // a 30 fps no se puede medir el margen: cada 2 minutos prueba 60 otra vez (si no llega, vuelve en 2 s)
      if (medio && P !== '30' && now - tMedio > 120000) { medio = false; tMedio = now; buenos = 0; }
    }
    if (pendiente != null && now - tPend > 6000) aplica();          // sin corte a la vista: se aplica igual
    return true;
  }
  return {
    dims, paso, alCorte: aplica,
    resize() { if (alCambiar) alCambiar(...dims()); },
    get esc() { return esc; }, get medio() { return medio; }, get hz() { return Math.round(1000 / per); },
    info: () => ({ esc: Math.round(esc * 100) / 100, fps: medio ? '30' : 'pleno', hz: Math.round(1000 / per) }),
  };
}

// SALIDA EN SU PROPIO PROCESO. Abierta con window.open normal, la salida comparte hilo con la consola: cada repintado de la
// consola, el sonido y los datos le roban tiempo al proyector y la imagen da tirones. Con noopener va en otro proceso y la
// consola y la salida solo se hablan por BroadcastChannel (como ya hacían). Como sin opener no hay ventana a la que volver,
// se pregunta antes si ya hay una salida viva para no abrir dos.
const canal = (nombre) => new BroadcastChannel('voidloom-salida-' + nombre);
export function abreSalida(url, nombre, rasgos = 'popup') {
  const c = canal(nombre); let viva = false;
  c.onmessage = (e) => { if (e.data === 'aqui') viva = true; };
  c.postMessage('quien');
  return new Promise((ok) => setTimeout(() => { c.close(); if (!viva) window.open(url, nombre, rasgos + ',noopener'); ok(!viva); }, 150));
}
export function cierraSalida(nombre) { const c = canal(nombre); c.postMessage('cierra'); setTimeout(() => c.close(), 100); }
// botón de la consola: ABRIR -> ABRIENDO… -> CERRAR. Siempre dice en qué estado está la salida; si la ventana no llega a abrirse, lo avisa.
// Vuelve a ABRIR en cuanto la salida se cierra (se despide con «adios») o si deja de contestar.
export function botonSalida(b, nombre, abre) {
  const c = canal(nombre); let est = 'no', t = 0, sordo = 0;
  const pon = (e) => { est = e; t = performance.now(); b.textContent = { no: 'ABRIR LA SALIDA', abre: 'ABRIENDO…', si: 'CERRAR LA SALIDA', mal: 'VENTANA BLOQUEADA' }[e]; };
  c.onmessage = (e) => { if (e.data === 'aqui') { if (est === 'si') t = performance.now(); else if (performance.now() > sordo) pon('si'); } if (e.data === 'adios') { sordo = 0; pon('no'); } };
  b.onclick = () => { if (est === 'si') { c.postMessage('cierra'); sordo = performance.now() + 5000; pon('no'); } else if (est !== 'abre') { sordo = 0; pon('abre'); abre(); } };
  setInterval(() => { c.postMessage('quien'); const d = performance.now() - t; if (est === 'abre' && d > 8000) pon('mal'); if (est === 'si' && d > 20000) pon('no'); }, 2000); c.postMessage('quien');
}
// en la página de salida: se anuncia, responde a «quien», se cierra con «cierra» y se despide
export function soySalida(nombre) {
  const c = canal(nombre);
  c.onmessage = (e) => { if (e.data === 'quien') c.postMessage('aqui'); if (e.data === 'cierra') window.close(); };
  addEventListener('pagehide', () => c.postMessage('adios')); c.postMessage('aqui');
}
