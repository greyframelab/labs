// VØID_LOOM · EVENT HORIZON — el TRÁFICO: cuántos eventos caen al disco por segundo decide cuánto se corrompe la imagen
// al borde del horizonte (franjas desplazadas, solo el rojo se separa). Determinista: depende del tiempo y de los eventos
// escritos, así que la consola, la salida y la película ven lo mismo.
export function crearTrafico() {
  const recientes = [];
  return {
    cae(t) { recientes.push(t); },
    // gli: corrupción 0..1 (casi limpia en reposo; sube con el tráfico)
    estado(t) {
      while (recientes.length && recientes[0] < t - 3) recientes.shift();
      const ritmo = recientes.filter((x) => x <= t).length / 3;
      return { ritmo, gli: 0.03 + 0.35 * Math.min(1, Math.max(0, (ritmo - 3) / 14)) ** 1.6 };
    },
  };
}
