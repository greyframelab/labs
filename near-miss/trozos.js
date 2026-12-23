// VØID_LOOM · NEAR MISS — los TROZOS. Lee la malla de un objeto y la rompe alrededor de un punto: diminuto en el impacto, piezas enteras lejos.
// Corre aparte (worker) para que la imagen no se pare. La misma semilla da siempre la misma rotura: consola y salida ven lo mismo.
const M = new Map();
async function malla(ty) {   // ty: número de forma, con «s» detrás para la ligera
  if (M.has(ty)) return M.get(ty);
  const p = (async () => {
    const r = await fetch(new URL(`./mallas/${ty}.bin`, import.meta.url)); if (!r.ok) throw new Error('malla ' + ty);
    const B = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), dv = new DataView(B.buffer), n = dv.getUint32(0, true), nt = dv.getUint32(4, true), lo = [0, 1, 2].map((i) => dv.getFloat32(8 + i * 4, true)), hi = [0, 1, 2].map((i) => dv.getFloat32(20 + i * 4, true)); let o = 32;
    const V = new Float32Array(n * 3); for (let k = 0; k < 3; k++) { let a = 0; const e = (hi[k] - lo[k]) / 65535; for (let i = 0; i < n; i++) { a = (a + B[o + i] + (B[o + n + i] << 8)) & 65535; V[i * 3 + k] = lo[k] + a * e; } o += 2 * n; }
    const N = new Uint8Array(n * 4); for (let k = 0; k < 4; k++) { for (let i = 0; i < n; i++) N[i * 4 + k] = B[o + i]; o += n; }   // normal (8 bits con signo) y material
    const T = new Uint32Array(nt * 3), m = nt * 3; let a = 0; for (let i = 0; i < m; i++) { const z = B[o + i] | (B[o + m + i] << 8) | (B[o + 2 * m + i] << 16); a += z & 1 ? -((z + 1) >> 1) : z >> 1; T[i] = a; } return { n, V, N, T, lo, hi };
  })(); M.set(ty, p); p.catch(() => M.delete(ty)); return p;
}
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// ty: forma · pt: punto del impacto en el cuerpo · K: número de trozos · fina: además de la ligera (que da las sombras), la malla de cerca
export async function rompe({ ty, pt, K, sem, fina }) {
  const L0 = await malla(ty + 's'), { V, T } = L0, nt = T.length / 3, r = rng(sem), S = new Float32Array(K * 3), c = (j, k) => (V[T[j * 3] * 3 + k] + V[T[j * 3 + 1] * 3 + k] + V[T[j * 3 + 2] * 3 + k]) / 3;
  // semillas: probabilidad ~ 1/(d+.22)^2.8, por reservorio. Salen siempre de la ligera: todas las calidades se rompen igual
  { const P = Math.min(nt, 24000), key = new Float32Array(P), id = new Uint32Array(P); for (let i = 0; i < P; i++) { const j = Math.floor(r() * nt); id[i] = j; const d = Math.hypot(c(j, 0) - pt[0], c(j, 1) - pt[1], c(j, 2) - pt[2]); key[i] = Math.log(r() + 1e-12) * Math.pow(.22 + d, 2.8); } const o = [...id.keys()].sort((a, b) => key[b] - key[a]); for (let i = 0; i < K; i++) for (let k = 0; k < 3; k++) S[i * 3 + k] = c(id[o[i]], k); }
  const s = corta(L0, S, K); if (!fina) return { s, m: null }; return { s, m: corta(await malla(String(ty)), S, K) };
}
function corta({ n, V, N, T, lo, hi }, S, K) {
  const nt = T.length / 3, C = new Float32Array(nt * 3); for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = (V[T[i * 3] * 3 + k] + V[T[i * 3 + 1] * 3 + k] + V[T[i * 3 + 2] * 3 + k]) / 3;
  // vecino más cercano con rejilla: cada celda guarda las semillas candidatas
  const g = 18, L = [0, 1, 2].map((k) => (hi[k] - lo[k]) / g + 1e-6), diag = Math.hypot(...L) / 2, cand = new Array(g * g * g), W = new Uint16Array(nt);
  const lista = (x, y, z) => { const q = (x * g + y) * g + z; if (cand[q]) return cand[q]; const c = [lo[0] + (x + .5) * L[0], lo[1] + (y + .5) * L[1], lo[2] + (z + .5) * L[2]], d = new Float32Array(K); let m = 1e9; for (let i = 0; i < K; i++) { d[i] = Math.hypot(S[i * 3] - c[0], S[i * 3 + 1] - c[1], S[i * 3 + 2] - c[2]); if (d[i] < m) m = d[i]; } const l = []; for (let i = 0; i < K; i++) if (d[i] <= m + 2 * diag + .08) l.push(i); return (cand[q] = l); }, cl = (x) => (x < 0 ? 0 : x > g - 1 ? g - 1 : x | 0);
  for (let i = 0; i < nt; i++) { const a = C[i * 3], b = C[i * 3 + 1], c = C[i * 3 + 2], x = a + .006 * Math.sin(b * 37 + c * 29), y = b + .006 * Math.sin(c * 37 + a * 29), z = c + .006 * Math.sin(a * 37 + b * 29); let m = 1e9, w = 0; for (const s of lista(cl((x - lo[0]) / L[0]), cl((y - lo[1]) / L[1]), cl((z - lo[2]) / L[2]))) { const u = S[s * 3] - x, v = S[s * 3 + 1] - y, q = S[s * 3 + 2] - z, d = u * u + v * v + q * q; if (d < m) { m = d; w = s; } } W[i] = w; }
  // el corte, limpio: cada vértice de frontera se lleva al plano que separa sus dos trozos, sin salir de la superficie (los dos lados se mueven igual: entero, encaja)
  const X = V.slice(), c1 = new Int32Array(n).fill(-1), c2 = new Int32Array(n).fill(-1); for (let i = 0; i < nt * 3; i++) { const w = W[(i / 3) | 0], v = T[i]; if (c1[v] < 0) c1[v] = w; else if (c1[v] !== w && c2[v] < 0) c2[v] = w; }
  const dif = (a, b, c, p, q) => { const x = a + .006 * Math.sin(b * 37 + c * 29), y = b + .006 * Math.sin(c * 37 + a * 29), z = c + .006 * Math.sin(a * 37 + b * 29); return (S[p] - x) ** 2 + (S[p + 1] - y) ** 2 + (S[p + 2] - z) ** 2 - (S[q] - x) ** 2 - (S[q + 1] - y) ** 2 - (S[q + 2] - z) ** 2; };
  for (let i = 0; i < n; i++) { if (c2[i] < 0) continue; const p = c1[i] * 3, q = c2[i] * 3, no = [0, 1, 2].map((k) => ((N[i * 4 + k] << 24) >> 24) / 127); let u = [S[q] - S[p], S[q + 1] - S[p + 1], S[q + 2] - S[p + 2]]; const e = u[0] * no[0] + u[1] * no[1] + u[2] * no[2]; u = u.map((x, k) => x - e * no[k]); const l = Math.hypot(...u); if (l < 1e-5) continue; u = u.map((x) => x / l); const o3 = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]]; let t = 0;
    for (let k = 0; k < 3; k++) { const f = dif(o3[0] + u[0] * t, o3[1] + u[1] * t, o3[2] + u[2] * t, p, q), h = 1e-3, g2 = (dif(o3[0] + u[0] * (t + h), o3[1] + u[1] * (t + h), o3[2] + u[2] * (t + h), p, q) - f) / h; if (Math.abs(g2) < 1e-6) break; t = Math.max(-.024, Math.min(.024, t - f / g2)); } for (let k = 0; k < 3; k++) X[i * 3 + k] = o3[k] + u[k] * t; }
  // un vértice que toca dos trozos se duplica
  const cap = n + Math.floor(nt * .9) + 64, dueño = new Int32Array(cap).fill(-1), sig = new Int32Array(cap).fill(-1), de = new Uint32Array(cap), I = new Uint32Array(nt * 3); let nv = n; for (let i = 0; i < n; i++) de[i] = i;
  for (let i = 0; i < nt * 3; i++) { const w = W[(i / 3) | 0]; let v = T[i]; for (;;) { if (dueño[v] === -1) { dueño[v] = w; break; } if (dueño[v] === w) break; if (sig[v] === -1) { if (nv >= cap) break; sig[v] = nv; de[nv] = T[i]; dueño[nv] = w; v = nv++; break; } v = sig[v]; } I[i] = v; }
  const P = new Float32Array(nv * 4), Q = new Uint8Array(nv * 4), ce = new Float32Array(K * 3), q = new Uint32Array(K);
  for (let i = 0; i < nv; i++) { const j = de[i], w = Math.max(0, dueño[i]); P[i * 4] = X[j * 3]; P[i * 4 + 1] = X[j * 3 + 1]; P[i * 4 + 2] = X[j * 3 + 2]; P[i * 4 + 3] = w; Q[i * 4] = N[j * 4]; Q[i * 4 + 1] = N[j * 4 + 1]; Q[i * 4 + 2] = N[j * 4 + 2]; Q[i * 4 + 3] = N[j * 4 + 3]; for (let k = 0; k < 3; k++) ce[w * 3 + k] += V[j * 3 + k]; q[w]++; }
  for (let i = 0; i < K; i++) for (let k = 0; k < 3; k++) ce[i * 3 + k] /= Math.max(1, q[i]); return { P, Q, I, ce };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async (e) => { try { const r = await rompe(e.data); self.postMessage({ id: e.data.id, r }, [r.s, r.m].filter(Boolean).flatMap((x) => [x.P.buffer, x.Q.buffer, x.I.buffer, x.ce.buffer])); } catch (x) { self.postMessage({ id: e.data.id, error: String(x.message || x) }); } };
