// VØID_LOOM · NOBODY — los disparos. 45 organoides cerebrales humanos, 856.988 señales, 16 h 7 min de grabación.
// Itatani, N. (2026), Zenodo 18298694, CC BY 4.0. Grabado en la Neuroplatform de FinalSpark, sin estímulo.
// Un organoide (fs417-org0) no trae voltajes: se enciende con una luz media y en pantalla sale «----»
export async function cargaDatos() {
  const [J, b] = await Promise.all([fetch('./luz/disparos.json').then((r) => r.json()), fetch('./luz/disparos.bin').then((r) => r.arrayBuffer())]); let p = 0;
  return J.map((o) => {
    const l = o.l, d = new Uint16Array(b, p, l), a = new Int16Array(b, p + 2 * l, l), c = new Uint8Array(b, p + 4 * l, l); p += 5 * l + (l % 2);
    const T = new Float64Array(o.n), A = new Float32Array(o.n), C = new Uint8Array(o.n); let s = 0, n = 0;
    for (let i = 0; i < l; i++) { s += d[i]; if (c[i] === 255) continue; T[n] = s / 1e4; A[n] = o.v ? a[i] / 10 : 45; C[n++] = c[i]; }
    return { id: o.id, dur: o.dur, sinV: !o.v, n: o.n, q: o.q, fecha: o.f, T, A, C };
  });
}
export const busca = (T, x) => { let a = 0, b = T.length; while (a < b) { const m = (a + b) >> 1; T[m] < x ? (a = m + 1) : (b = m); } return a; };   // primer disparo en x o después
