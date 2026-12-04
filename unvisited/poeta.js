// VØID_LOOM · UNVISITED — el POETA. Glosas escritas desde el dato real, nunca inventadas:
// cada línea se rellena con lo que acaba de llegar (el nombre, la hora, quién da fe, cuánto vale, cuántos han nacido).
// La pieza no las pone encima de la imagen: el escáner las mide en el suelo, como una lápida de puntos.
// Español por defecto; ?lang=en en inglés.
const T = {
  es: {
    nacido: (p, h) => [p.domain, `nació a las ${h}. visitas: 0.`],
    da_fe: (p) => [`${corto(p.issuer)} da fe de que existe.`, 'nadie lo ha comprobado.'],
    caduca: (p, h, f) => [`válido hasta el ${f}.`, 'vacío desde siempre.'],
    desde: (n) => [`desde que entraste`, `han nacido ${mil(n)} lugares.`],
    ritmo: (r) => [`un lugar nuevo`, `cada ${Math.max(1, Math.round(1000 / Math.max(1, r)))} milisegundos.`],
    comodin: (p) => [p.domain, 'habitaciones infinitas, todas iguales,', 'ninguna habitada.'],
    muchos: (p) => [`${p.san} nombres`, 'para una sola puerta.'],
    maquina: (p) => [p.domain, 'lo nombró una máquina.', 'lo leerá otra máquina.'],
    impostor: (p, h, f, m) => [p.domain, m ? `imita a ${m}.` : 'imita a otro.', 'tiene el mismo candado.'],
    desmonta: (n) => [`${mil(n)} salas desmontadas.`, 'nadie llegó a entrar.'],
    nadie: () => ['arquitectura para nadie.'],
    unico: () => ['usted es, quizá,', 'el único visitante.'],
    medir: () => ['medir un lugar', 'no es habitarlo.'],
    hora: (n, h) => [`en esta hora`, `han nacido ${mil(n)} lugares.`, 'ninguno tiene ventanas.'],
  },
  en: {
    nacido: (p, h) => [p.domain, `born at ${h}. visits: 0.`],
    da_fe: (p) => [`${corto(p.issuer)} vouches that it exists.`, 'no one has checked.'],
    caduca: (p, h, f) => [`valid until ${f}.`, 'empty since always.'],
    desde: (n) => ['since you walked in', `${mil(n, ',')} places have been born.`],
    ritmo: (r) => ['a new place', `every ${Math.max(1, Math.round(1000 / Math.max(1, r)))} milliseconds.`],
    comodin: (p) => [p.domain, 'endless rooms, all the same,', 'none inhabited.'],
    muchos: (p) => [`${p.san} names`, 'for a single door.'],
    maquina: (p) => [p.domain, 'a machine named it.', 'another machine will read it.'],
    impostor: (p, h, f, m) => [p.domain, m ? `it imitates ${m}.` : 'it imitates another.', 'it has the same padlock.'],
    desmonta: (n) => [`${mil(n, ',')} rooms dismantled.`, 'no one ever went in.'],
    nadie: () => ['architecture for no one.'],
    unico: () => ['you may be', 'the only visitor.'],
    medir: () => ['to measure a place', 'is not to inhabit it.'],
    hora: (n) => ['in this hour', `${mil(n, ',')} places were born.`, 'none of them has windows.'],
  },
};
function mil(n, sep = '.') { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
function corto(e) { return (e || 'una autoridad').replace(/,? (Inc\.?|Limited|LLC|Ltd\.?|nv-sa|S\.A\.)$/i, '').trim(); }
const hhmmss = (s) => { const d = new Date(s * 1000); return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':'); };
const fecha = (s, lang) => new Date(s * 1000).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).toLowerCase();

export function crearPoeta({ lang = 'es', seed = 3 } = {}) {
  let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let recientes = [];
  return {
    set lang(l) { lang = T[l] ? l : 'es'; }, get lang() { return lang; },
    // ctx: { p (sala elegida), nacidos (desde que abrió la sala), ritmo (por segundo), desmontadas, hora (nacidos en esta hora), reloj (epoch s), marca }
    glosa(ctx) {
      const L = T[lang] || T.es, p = ctx.p || {}, h = hhmmss(ctx.reloj || Date.now() / 1000), f = fecha(p.caduca || (ctx.reloj || Date.now() / 1000) + 90 * 86400, lang);
      let opciones;
      if (p.kind === 'impostor') opciones = ['impostor'];
      else {
        opciones = ['nacido', 'da_fe', 'caduca', 'desde', 'ritmo', 'nadie', 'unico', 'medir'];
        if (p.kind === 'comodin') opciones.push('comodin', 'comodin');
        if (p.kind === 'maquina') opciones.push('maquina', 'maquina');
        if (p.san > 25) opciones.push('muchos', 'muchos');
        if (ctx.desmontadas > 20) opciones.push('desmonta');
        if (ctx.hora) opciones = ['hora'];
      }
      const libres = opciones.filter((o) => !recientes.includes(o)); const elige = (libres.length ? libres : opciones)[Math.floor(R() * (libres.length || opciones.length))];
      recientes.push(elige); if (recientes.length > 5) recientes.shift();
      const arg = { nacido: [p, h], da_fe: [p], caduca: [p, h, f], desde: [ctx.nacidos || 0], ritmo: [ctx.ritmo || 250], comodin: [p], muchos: [p], maquina: [p],
        impostor: [p, h, f, ctx.marca], desmonta: [ctx.desmontadas || 0], nadie: [], unico: [], medir: [], hora: [ctx.hora || 0, h] }[elige];
      return { tipo: elige, lineas: L[elige](...arg) };
    },
  };
}
