// VØID_LOOM · UNREACHABLE — la PARTITURA común: imagen y sonido leen la misma rejilla, anclada al reloj absoluto (segundos de época).
export const BPM = 92, PASO = 60 / BPM / 4, COMPAS = PASO * 16, CICLO = COMPAS * 4, CASILLA = PASO / 2;   // casilla = 1/32
export const euclid = (k, n, r = 0) => Array.from({ length: n }, (_, i) => ((i + r) * k) % n < k);
export const rotacion = (paso) => Math.floor(Math.floor(paso / 16) / 4) % 16;
export const hayBombo = (paso) => ((paso % 16) + 16) % 16 === 0;   // el latido: uno por compás
// el escáner cruza el cuadro en los tres primeros compases de cada ciclo de cuatro; el cuarto, oscuro
export const escaner = (t) => { const f = (t % CICLO) / CICLO; return f < .75 ? f / .75 * 1.1 - .05 : -1; };
// el bombo, visto: un destello que cae en 120 ms
export const pulso = (t) => { const p = Math.floor(t / PASO), dt = t - p * PASO; return hayBombo(p) ? Math.exp(-dt / .35) : (hayBombo(p - 1) ? 0 : 0); };
