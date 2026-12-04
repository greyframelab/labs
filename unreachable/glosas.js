// VØID_LOOM · UNREACHABLE — lo que la máquina escribe. Cada frase sale de un dato de ese instante; si el dato falta, no se elige.
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const elige = (v, s) => { v = v.filter(Boolean); return v.length ? v[Math.floor(h32(s) * v.length)] : null; };

// c: {ritmo (retiradas/s), anuncios (/s), redes, vivo}
export function glosaRespira(c, s) {
  if (!c.vivo) return ['SIN SEÑAL', 'LAS HERIDAS SE CIERRAN SOLAS'];
  const r = Math.max(1, Math.round(c.ritmo));
  return [elige([
    `CADA SEGUNDO, ${r} REDES DICEN: YA NO ESTOY AQUÍ`,
    `${mil(c.ritmo * 60)} RETIRADAS EN EL ÚLTIMO MINUTO`,
    `${mil(c.anuncios)} PROMESAS POR SEGUNDO. ${r} SE RETIRAN`,
  ], s), elige([
    'INTERNET NO ES UNA NUBE. ES UNA PROMESA QUE SE RETIRA',
    'LO QUE DESAPARECE NO HACE RUIDO',
    `ESTE CUADRO LO PINTAN ${mil(c.redes)} REDES. NINGUNA LO VE ENTERO`,
    'UNA DE CADA CUATRO DIRECCIONES NO LA ANUNCIA NADIE',
    'CADA LOSA ES UNA RED. CADA HUECO, UNA RUTA QUE YA NO LLEGA',
  ], s * 7 + 1)];
}
// c: {red (nombre), n (rutas retiradas), ritmo}
export function glosaDesgarro(c, s) {
  return [c.red ? `${c.red.toUpperCase()} RETIRA ${mil(c.n)} RUTAS` : `${mil(c.ritmo)} RETIRADAS POR SEGUNDO`,
    elige(['AHORA MISMO, UN TROZO DE INTERNET SE VA', 'ALGUIEN, EN ALGÚN SITIO, YA NO LLEGA', 'EL MAPA SE CORRIGE SOLO. SIN PREGUNTAR'], s)];
}
// c: {nombre (país)}
export function glosaSilencio(c, s) {
  return [`${c.nombre} SE APAGA`, elige(['APAGÓN DETECTADO POR IODA', 'UN PAÍS ENTERO RETIRA SUS PROMESAS', 'ALGUIEN HA APAGADO LA LUZ'], s)];
}
// c: {R, A (última hora), redes}
export function glosaBalance(c, h) {
  return [`EN LA ÚLTIMA HORA: ${mil(c.R)} RETIRADAS · ${mil(c.A)} ANUNCIOS`, elige(['INTERNET SE REESCRIBE A CADA SEGUNDO', 'TODO ESTO HA CAMBIADO EN UNA HORA', 'EL CUADRO NUNCA SE TERMINA'], h)];
}
// la apertura: la regla de la pieza, en dos líneas (la primera mientras el hilo se dibuja, la segunda cuando ya está entero)
export function glosaApertura(s) {
  return [elige(['TODAS LAS DIRECCIONES DE INTERNET EN UNA SOLA LÍNEA', 'ESTA LÍNEA PASA POR TODO INTERNET, DIRECCIÓN A DIRECCIÓN'], s),
    elige(['CADA CORTE ES UNA RED QUE DESAPARECE. AHORA', 'CADA HAZ DE LUZ ES UNA RED QUE SE ACABA DE IR'], s * 3 + 1)];
}
