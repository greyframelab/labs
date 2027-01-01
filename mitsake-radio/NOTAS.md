# MITSAKE RADIO · estado (1 ene 2027, v0.4)

Emisora online del sello MITSAKE. Sin servidor: cada hora UTC se compone desde su propio número, así que todos oyen la misma canción en el mismo segundo.

- `radio.js`: programa, sintonización, sintonía (`IDENT`), lista y medición. Se genera: no editar a mano.
- `core.js`, `worklet.js`, `worker.js`, `view.js`, `sounds.json`, imágenes: copia de `unhandled/` 1.6. En `core.js` cambia el orden al azar de las voces (Chrome y Safari ordenan distinto) y exporta `NAMEA`.
- `now.js` (generado): dice qué suena ahora; lo usa la sección *MITSAKE RADIO* de la web de VØID_LOOM.
- `tools/mk.py`: textos en inglés y español, datos para buscadores y medición. `BASE=https://dominio/ GC=codigo python3 mitsake-radio/tools/mk.py`.
- **No cambiar `core.js` sin querer**: cambia las canciones, y quien tenga la versión antigua en caché oiría otras. Al tocar cualquier archivo, subir `?v=` en `mk.py`.

## Salida de sonido
En el móvil, la música va directa al altavoz (`ctx.destination`, `latencyHint: 'playback'`) con 20 s de compases escritos por delante. Antes pasaba por un `MediaStream` y un `<audio>`, que guarda mucho menos colchón; Toni notó cortes en el teléfono. Un `<audio>` con 10 s de silencio en bucle mantiene el reproductor del sistema.

## Nombres
`CORE.title((hora * 28 + puesto) % 6557)`: no se repite ninguno en casi 10 días. No añadir ni quitar palabras de `NA`/`NB` sin mantener 79 y 83.

## Me gusta
El corazón guarda la canción que suena (o cualquiera del programa) en `localStorage.mitsakeLikes`, solo en ese navegador. COPIAR LISTA da nombre, código, hora UTC, semilla y versión: con la hora y la versión del motor se puede volver a generar la canción exacta.

## Medición
GoatCounter, sin cookies. Apagada hasta poner el código (`GC=`). Cuenta visitas, `radio-play`, `radio-share` y `radio-1/5/15/30/60/120-min`.

## Comprobado
Dos oyentes a menos de 0,05 s; cambio de canción y de hora sin cortes; 336 horas de programa con 3,2 s de silencio como máximo.

## Sin comprobar
Móvil real, pantalla bloqueada, Safari.

Créditos: los de `unhandled/NOTAS.md`.
