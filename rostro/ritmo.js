// VØID_LOOM · ROSTRO — ritmo: que cada fotograma caiga a su hora (consola y salida).
//  · la pantalla manda: se mide su refresco y se dibuja en un divisor exacto. A 60 Hz, 60; a 144, 72; a 120, 60.
//    Pedir «60» en una pantalla de 144 daba 48 a trompicones, y la calidad automática lo tomaba por falta de gráfica
//  · el reloj del sonido avanza a saltos (de 3 a 20 ms, según la tarjeta): sirve para programar golpes, no para mover una cara
const HZ = [50, 60, 72, 75, 90, 100, 120, 144, 165, 180, 200, 240, 360];

// refresco de la pantalla en Hz, medido sin dibujar nada
export function medirRefresco(n = 36) {
  return new Promise((ok) => {
    const d = []; let a = 0, fin = false; const cerrar = () => { if (fin) return; fin = true; if (d.length < 12) return ok(60); d.sort((x, y) => x - y); const hz = 1000 / d[d.length >> 1]; const c = HZ.find((h) => Math.abs(h - hz) / h < 0.045); ok(c || Math.max(24, Math.min(360, hz))); };
    const f = (t) => { if (fin) return; if (a) d.push(t - a); a = t; if (d.length >= n) cerrar(); else requestAnimationFrame(f); };
    requestAnimationFrame(f); setTimeout(cerrar, 2500);
  });
}

// decide en qué refrescos se dibuja. max: fotogramas por segundo que se piden (60 o 30)
export function crearRitmo() {
  let hz = 60, max = 60, div = 1, ult = 0;
  const calc = () => { div = Math.max(1, Math.ceil(hz / (max * 1.25) - 0.02)); };
  return {
    get fps() { return hz / div; }, get hz() { return hz; },
    pantalla(h) { hz = h; calc(); }, pide(m) { max = m; calc(); },
    toca(ts) { if (ts - ult < (div - 0.5) * 1000 / hz) return 0; const dt = ult ? (ts - ult) / 1000 : 0; ult = ts; return dt || 1e-3; },
  };
}

// reloj de la imagen: corre con el del ordenador y se arrima al del sonido poco a poco (como mucho un 3 %).
// Si el sonido tropieza, la cara no se entera; solo salta si se han separado más de un segundo (el audio se ha parado y ha vuelto)
export function crearReloj(ctx) {
  let off = null, ult = 0, med = 0, tropiezos = 0;
  return {
    get tropiezos() { return tropiezos; },
    ahora(ts) {
      const p = performance.now(), bruto = p / 1000 - ctx.currentTime, dt = Math.min(0.1, Math.max(0, (p - ult) / 1000));
      if (off === null || Math.abs(bruto - off) > 1) { if (off !== null) tropiezos++; off = med = bruto; }
      else { if (bruto - med > 0.04) { tropiezos++; med = bruto; } med += (bruto - med) * (1 - Math.exp(-dt / 1.5)); const d = med - off; off += Math.max(-0.03 * dt, Math.min(0.03 * dt, d * dt)); }
      ult = p; return ts / 1000 - off;
    },
  };
}
