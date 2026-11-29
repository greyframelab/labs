// VØID_LOOM · UNREACHABLE — la curva de Hilbert: cada dirección de internet tiene su sitio fijo en el lienzo,
// y las direcciones vecinas quedan juntas. Orden 11: 2048×2048 píxeles, un píxel = un bloque /22 (1.024 direcciones).
export const ORDEN = 11, LADO = 1 << ORDEN;

// índice (0 … 4^11−1) → [x, y]   (el mismo algoritmo que tools/prepara.py)
export function d2xy(d) {
  let x = 0, y = 0, t = d;
  for (let s = 1; s < LADO; s *= 2) {
    const rx = 1 & Math.floor(t / 2), ry = 1 & (t ^ rx);
    if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } const k = x; x = y; y = k; }
    x += s * rx; y += s * ry; t = Math.floor(t / 4);
  }
  return [x, y];
}
// "a.b.c.d/n" → rectángulos [x, y, ancho, alto] en píxeles del lienzo (un bloque alineado de Hilbert es un cuadrado o dos)
export function rects(prefijo) {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/.exec(prefijo); if (!m) return null;
  const n = +m[5]; if (n < 8 || n > 32) return null;
  const ip = ((+m[1] << 24) >>> 0) + (+m[2] << 16) + (+m[3] << 8) + +m[4], i22 = Math.floor(ip / 1024);
  const e = Math.max(0, 22 - n), out = [];
  const cuadrado = (d, k) => { const [x, y] = d2xy(d), lado = 1 << k; out.push([(x >> k) << k, (y >> k) << k, lado, lado]); };
  if (e % 2 === 0) cuadrado(i22, e / 2);
  else { const k = (e - 1) / 2, mitad = 4 ** k; cuadrado(i22, k); cuadrado(i22 + mitad, k); }
  return out;
}
