// VØID_LOOM · UNREACHABLE — lo que la máquina escribe. Cada frase sale de un dato de ese instante; si el dato falta, no se elige.
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const elige = (v, s) => { v = v.filter(Boolean); return v.length ? v[Math.floor(h32(s) * v.length)] : null; };

// c: {ritmo (retiradas/s), anuncios (/s), redes, vivo}
export function glosaRespira(c, s) {
  if (!c.vivo) return ['SIN SEÑAL', 'EL HILO ESPERA ENTERO'];
  const r = Math.max(1, Math.round(c.ritmo));
  return [elige([
    `CADA SEGUNDO, ${r} REDES DEJAN DE LLEGAR A ALGUNA PARTE`,
    `${mil(c.ritmo * 60)} CORTES EN EL ÚLTIMO MINUTO`,
    `${mil(c.anuncios)} RUTAS SE PROMETEN POR SEGUNDO. ${r} SE RETIRAN`,
    `${mil(c.redes)} REDES SOSTIENEN ESTE SUELO`,
  ], s), elige([
    'INTERNET ES UN LUGAR. Y SE ROMPE POR SITIOS',
    'CADA HAZ ES ALGUIEN QUE, AHORA MISMO, YA NO LLEGA',
    'LO QUE DESAPARECE NO HACE RUIDO. AQUÍ, SÍ',
    'UN SOLO HILO PASA POR TODAS LAS DIRECCIONES DEL MUNDO',
    'LA CENIZA ES TODO LO QUE HOY SE HA PERDIDO',
  ], s * 7 + 1)];
}
// c: {red (nombre), n (rutas retiradas), ritmo}
export function glosaDesgarro(c, s) {
  return [c.red ? `${c.red.toUpperCase()} SE VA: ${mil(c.n)} RUTAS EN SEGUNDOS` : `${mil(c.ritmo)} CORTES POR SEGUNDO`,
    elige(['AHORA MISMO, UN TROZO ENTERO DE LA RED SE APAGA', 'DETRÁS DE CADA HAZ HAY GENTE QUE YA NO LLEGA', 'EL MAPA SE CORRIGE SOLO, SIN PREGUNTAR A NADIE'], s)];
}
// c: {nombre (país)}
export function glosaSilencio(c, s) {
  return [`${c.nombre}, FUERA DE LA RED`, elige(['UN PAÍS ENTERO SE QUEDA A OSCURAS · IODA', 'MILLONES DE DIRECCIONES CALLAN A LA VEZ', 'DESDE AQUÍ YA NO SE PUEDE LLEGAR ALLÍ'], s)];
}
// c: {R, A (última hora), redes}
export function glosaBalance(c, h) {
  return [`ESTA HORA: ${mil(c.R)} RUTAS PERDIDAS · ${mil(c.A)} PROMETIDAS`, elige(['INTERNET SE REESCRIBE CADA SEGUNDO', 'EN ALGÚN LUGAR, AHORA MISMO, UNA PARTE DEL MUNDO NO SE PUEDE ALCANZAR', 'EL TERRENO NUNCA ES EL MISMO DOS VECES'], h)];
}
// la apertura: la regla de la pieza, en dos líneas (la primera mientras el hilo se dibuja, la segunda cuando ya está entero)
export function glosaApertura(s) {
  return [elige(['TODO INTERNET. UNA SOLA LÍNEA', 'ESTA LÍNEA PASA POR TODAS LAS DIRECCIONES DEL MUNDO'], s),
    elige(['CADA HAZ DE LUZ ES UNA RED QUE ACABA DE DESAPARECER', 'DONDE SE CORTA, ALGUIEN DEJA DE LLEGAR. AHORA'], s * 3 + 1)];
}
