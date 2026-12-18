// VØID_LOOM · EVENT HORIZON — los CARRILES: cómo el dato entra en el disco.
// El texto vive en carriles concéntricos. Cada PER segundos nace un carril en el borde exterior y todos caen un paso hacia la sombra
// (la fase PHI la comparten la escena y este escritor). Los eventos que llegan se escriben en el carril que está naciendo,
// repartidos entre fuentes por turnos para que ninguna tape a las demás. Si llega más de lo que cabe en una vuelta, el resto
// se cuenta pero no se escribe: el disco nunca miente sobre la densidad, solo la recorta.
// Al arrancar, los carriles caen muy deprisa durante LLENADO segundos para que el disco se llene con lo que llega en ese rato.
import { LANES, LEN, PER, CHARS_VUELTA } from './escena.js';
export const LLENADO = 22, PER_LLENADO = 0.26;
export const fase = (t) => (t < LLENADO ? t / PER_LLENADO : LLENADO / PER_LLENADO + (t - LLENADO) / PER);
const SEP = '      ·      ';
const HEX = '0123456789abcdef';
function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// a ASCII imprimible: quita tildes; lo que no es latino se queda como su código en hexadecimal (el idioma que no se lee, se vuelve código)
export function ascii(s) {
  let o = '';
  for (const ch of String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')) {
    const c = ch.codePointAt(0);
    o += c >= 32 && c <= 126 ? ch : c === 0xb7 ? '\x7f' : c < 32 ? ' ' : c.toString(16);
  }
  return o;
}
// bytes del texto para la escena: [carácter, calor, carácter hexadecimal, fuente]
export function bytes(ev) {
  const s = ascii(ev.texto), hx = ev.hex && /^[0-9a-f]+$/i.test(ev.hex) ? ev.hex.toLowerCase() : (fnv(s).toString(16).padStart(8, '0') + fnv(s + '#').toString(16).padStart(8, '0')).repeat(8);
  const heat = Math.round(110 + 145 * Math.max(0, Math.min(1, ev.peso || 0)));
  const b = new Uint8Array((s.length + SEP.length) * 4);
  for (let i = 0; i < s.length; i++) { b[i * 4] = s.charCodeAt(i); b[i * 4 + 1] = heat; b[i * 4 + 2] = hx.charCodeAt(i % hx.length); b[i * 4 + 3] = ev.fuente || 0; }
  for (let j = 0; j < SEP.length; j++) { const k = (s.length + j) * 4; b[k] = SEP.charCodeAt(j); b[k + 1] = 60; b[k + 2] = 32; b[k + 3] = 0; }
  return b;
}

// escritor: decide qué cae y dónde; 'aplica(row, pos, bytes)' escribe en la escena (y la consola lo reenvía a la salida)
export function crearEscritor({ aplica, cupo = CHARS_VUELTA - 24 } = {}) {
  const colas = new Map(); let lid = -1, pos = 0, turno = 0, escritos = 0, recortados = 0;
  const orden = () => [...colas.keys()];
  return {
    entra(ev) { const k = ev.fuente || 0; if (!colas.has(k)) colas.set(k, []); const q = colas.get(k); q.push(ev); if (q.length > 160) { q.shift(); recortados++; } },
    paso(t) {
      const id = Math.floor(fase(t));
      if (id !== lid) { lid = id; pos = 0; aplica(id, 0, new Uint8Array(0)); }
      const ks = orden(); if (!ks.length) return;
      for (let n = 0; n < ks.length * 2; n++) {
        const q = colas.get(ks[turno++ % ks.length]); if (!q || !q.length) continue;
        const b = bytes(q[0]), largo = b.length / 4;
        if (pos + largo > cupo) { if (pos === 0) { aplica(id, 0, b.subarray(0, cupo * 4)); pos = cupo; q.shift(); escritos++; } return; }
        q.shift(); aplica(id, pos, b); pos += largo; escritos++;
      }
    },
    get escritos() { return escritos; }, get recortados() { return recortados; }, get pendientes() { let n = 0; for (const q of colas.values()) n += q.length; return n; },
  };
}
export { LANES, LEN };
