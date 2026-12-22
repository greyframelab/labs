// VØID_LOOM · WAS — la GENTE: quién está en la plaza, dónde y en qué tiempo verbal.
// La plaza es determinista (misma semilla en consola y salida): por el canal solo viajan los cambios.
// Estados: 0 «is» · 1 «was» · 2 «is» de quien acaba de llegar. Hay huecos reservados (tAp = NUNCA) que ocupa quien llega.
import { FILAS } from './escena.js';
const CARA = [1, 0, 1, 1, 1, 1, 0, 1, 0, 0];   // modelos que aguantan un primer plano
export const NUNCA = 1e9, RADIO = 54;
export const camino = (y) => 1.7 * Math.sin(y * 0.115);            // el pasillo libre que recorre la cámara en PASEO
export function crearGente(seed = 1938) {
  let s = seed >>> 0; const R = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const H = (x, y) => { let h = (x * 374761393 + y * 668265263 + 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b; };
  const L = [], huecos = []; const PESO = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9], P = 1.0;
  for (let y = -RADIO, f = 0; y < RADIO; y += P * 0.94, f++) for (let x = -RADIO + (f % 2) * P * 0.5; x < RADIO; x += P) {
    const px = x + (R() - 0.5) * 0.68, py = y + (R() - 0.5) * 0.68, d = Math.hypot(px, py), g = R() < 0.8 ? (R() + R() + R() - 1.5) * 0.75 : (R() - 0.5) * 2.6, m = PESO[(R() * PESO.length) | 0], e = 0.95 + R() * 0.09, sem = R();
    if (d > RADIO || Math.abs(px - camino(py)) < 0.78 || vn(px * 0.23 + 50, py * 0.23 + 50) < 0.24) continue;
    const hueco = R() < 0.05 && d < 24; (hueco ? huecos : []).push(L.length); L.push([px, py, g, e, m, sem, hueco]);
  }
  const n = L.length, F = (k) => Float32Array.from(L, k);
  const G = { n, x: F((l) => l[0]), y: F((l) => l[1]), r: F((l) => l[2]), s: F((l) => l[3]), m: Uint8Array.from(L, (l) => l[4]), sem: F((l) => l[5]), est: new Float32Array(n), tEv: new Float32Array(n).fill(-1e4), fila: new Float32Array(n).fill(-1), tPul: new Float32Array(n).fill(-1e4), bri: F((l) => 0.62 + 0.5 * l[5]), tAp: F((l) => (l[6] ? NUNCA : -1e4)) };
  let fila = 0; const usos = new Array(FILAS).fill(-1), registro = [];
  const cerca = (r0, r1, f) => { const c = []; for (let i = 0; i < n; i++) { const d = Math.hypot(G.x[i], G.y[i]); if (d >= r0 && d < r1 && f(i)) c.push(i); } return c; };
  const frente = (i) => Math.abs(G.r[i]) < 0.7;
  return Object.assign(G, {
    // candidatos para un primer plano: adultos, cerca del centro, mirando más o menos al frente
    elige(azar = Math.random, r1 = 15) { const c = cerca(0, r1, (i) => G.est[i] === 0 && G.tAp[i] < 0 && frente(i) && CARA[G.m[i]]); return c[(azar() * c.length) | 0]; },
    lejos(azar = Math.random) { const c = cerca(6, 40, (i) => G.est[i] === 0 && G.tAp[i] < 0 && G.m[i] !== 8 && G.m[i] !== 9); return c[(azar() * c.length) | 0]; },
    hueco(azar = Math.random) { let c = huecos.filter((i) => G.tAp[i] === NUNCA && frente(i) && CARA[G.m[i]]); if (c.length < 4) c = huecos.filter((i) => G.tAp[i] === NUNCA); if (!c.length) { const v = huecos.filter((i) => G.est[i] === 2).sort((a, b) => G.tAp[a] - G.tAp[b])[0]; G.est[v] = 0; return v; } return c[(azar() * c.length) | 0]; },
    fila() { return 0; },
    filaNueva() { const f = fila++ % FILAS; return f; },
    aplica(c, E) { // c: {q:'fue'|'llega'|'pulso', i, t, txt, fila}
      if (c.q === 'pulso') { G.tPul[c.i] = c.t; return; }
      registro.push(c); if (registro.length > 900) registro.shift();
      if (c.q === 'fue') { if (c.txt && E) { if (usos[c.fila] >= 0) G.fila[usos[c.fila]] = -1; usos[c.fila] = c.i; E.linea(c.fila, c.txt); G.fila[c.i] = c.fila; } G.est[c.i] = 1; G.tEv[c.i] = c.t; }
      if (c.q === 'llega') { G.est[c.i] = 2; G.tAp[c.i] = c.t; G.tEv[c.i] = c.t; }
    },
    registro,
  });
}
