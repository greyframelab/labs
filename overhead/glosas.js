// VØID_LOOM · OVERHEAD — GLOSAS. Lo que la máquina escribe además del dato.
// Cada frase sale de un dato real de ese instante (edad, vueltas, velocidad, hermanos, sombra, la hora en la sala)
// y lo convierte en una pregunta sobre el cielo: de quién es, quién lo decidió, qué queda de él.
// Ninguna frase se inventa una cifra: si el dato no está, la frase no se elige.
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mil = (n) => Math.round(n).toLocaleString('es-ES').replace(/ /g, '.');
const elige = (lista, semilla) => { const v = lista.filter(Boolean); return v.length ? v[Math.floor(h32(semilla) * v.length)] : ''; };

// c: {nombre, id, grupo, dueno, alt, vel (km/s), periodo (min), lanzado (Date|null), ahora (Date), hermanos, luz, nocheSala, visibles}
export function glosaVigilia(c, semilla) {
  const dias = c.lanzado ? Math.floor((c.ahora - c.lanzado) / 864e5) : 0;
  const empresa = ['SPACEX', 'ONEWEB', 'AMAZON'].includes(c.grupo);
  return elige([
    dias > 30 && `LLEVA ${mil(dias)} DÍAS DANDO VUELTAS SOBRE NOSOTROS`,
    dias > 30 && c.periodo && `HA DADO ${mil(dias * 1440 / c.periodo)} VUELTAS AL MUNDO SIN TOCARLO`,
    c.vel && `EN LO QUE TARDAS EN LEER ESTO, RECORRE ${mil(c.vel * 6)} KM`,
    c.periodo && `VE ${Math.round(1440 / c.periodo)} AMANECERES CADA DÍA. TÚ, UNO`,
    ['SPACEX', 'ONEWEB', 'AMAZON'].includes(c.grupo) && c.hermanos > 40 && `TIENE ${mil(c.hermanos)} HERMANOS IDÉNTICOS AHÍ ARRIBA`,
    c.grupo !== 'RESTO' && `ESTRELLA ${c.id}. PROPIEDAD DE ${c.dueno}`,
    c.nocheSala && c.luz > .5 && 'AQUÍ ES DE NOCHE. ALLÍ ARRIBA TODAVÍA ES DE DÍA',
    c.luz < .3 && 'VIAJA A OSCURAS, DENTRO DE LA SOMBRA DE LA TIERRA',
    c.grupo === 'SPACEX' && 'VIDA PREVISTA: CINCO AÑOS. DESPUÉS, CENIZA EN EL AIRE',
    c.visibles > 1 && `UNA DE LAS ${mil(c.visibles)} MÁQUINAS SOBRE TU HORIZONTE AHORA`,
    empresa && 'PARECE UNA ESTRELLA. ES UNA EMPRESA',
    c.grupo === 'MILITAR' && 'TRABAJA PARA UN EJÉRCITO. TAMBIÉN SOBRE ESTA SALA',
    (c.grupo === 'CHINA' || c.grupo === 'RUSIA') && 'OTRA BANDERA CLAVADA EN EL MISMO CIELO',
    'LO QUE PARECE UNA ESTRELLA TIENE UN CONTRATO',
  ], semilla);
}

// c: {nocheSala}
export function glosaObjeto(c, semilla) {
  return elige([
    'ESE DESTELLO ES EL SOL, REBOTADO EN SUS PANELES, CAYENDO AQUÍ',
    'EN LAS FOTOS DE LOS TELESCOPIOS, ESTO ES UNA RAYA',
    'PASA UNA VEZ. LA PRÓXIMA SERÁ OTRA',
    c.nocheSala && 'BRILLA CON UN SOL QUE AQUÍ YA SE HA PUESTO',
    'UN SEGUNDO DE LUZ. UN NÚMERO DE SERIE',
  ], semilla);
}

// c: {total, nuevos}
export function glosaCuenta(c, semilla) {
  return elige([
    'EN 1957 HABÍA UNA. SOLO HACÍA BIP',
    'HACE DIEZ AÑOS ERAN UNAS 1.400',
    c.nuevos > 20 && `${mil(c.nuevos)} LLEGARON EN LOS ÚLTIMOS LANZAMIENTOS`,
    'TODAS SE MUEVEN. NINGUNA ES UNA ESTRELLA',
    'CADA PUNTO, UN CONTRATO',
  ], semilla);
}

// el cierre de cada hora: dos líneas grandes y una nota con las cifras de esa hora
// c: {deUno, total, salaUno, salaTotal}
export function glosaDueno(c, hora) {
  const pct = Math.round(c.deUno / c.total * 100), nota = `${mil(c.deUno)} DE ${mil(c.total)} · UN SOLO DUEÑO`;
  const v = [
    [`${mil(c.deUno)} DE LAS ${mil(c.total)} MÁQUINAS`, 'SON DE UN SOLO DUEÑO', ''],
    [`EL ${pct}% DE LO QUE ORBITA`, 'FIRMA CON UN SOLO NOMBRE', nota],
    ['LAS ESTRELLAS NO TENÍAN DUEÑO.', 'ESTAS, SÍ.', nota],
    ['EL CIELO ERA DE TODOS.', `EL ${pct}% YA TIENE DUEÑO`, nota],
    [`${mil(c.deUno)} MÁQUINAS. UNA SOLA FIRMA.`, 'EL CIELO SE REPARTIÓ SIN PREGUNTAR', `${mil(c.deUno)} DE ${mil(c.total)}`],
    c.salaTotal > 4 && [`SOBRE ESTA SALA, AHORA: ${c.salaUno} DE ${c.salaTotal}`, 'SON DEL MISMO DUEÑO', nota],
  ].filter(Boolean);
  return v[Math.floor(h32(hora * 977 + 3) * v.length)];
}
