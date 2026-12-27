# VØID_LOOM · OUT OF TRUE · estado (27 dic 2026, v1.1.1)

**Concepto**: dos láminas de líneas, una doblada. Donde coinciden hay luz y un golpe. El ritmo vive en el error.

## Archivos
- `engine.js`: composición y sonido. `view.js`: imagen (WebGL2). `app.js`: interacción y lecturas. `fold.js`: re-secuenciado del bus de batería (sale de HOTPLUG). `midi.js`: DDJ-200. `trim.js`: nivel de cada sonido, medido.
- `sounds.json`: 97 sonidos del banco de DAEMON en un solo archivo (`tools/prep.py` lo regenera).
- `tools/off.py SEGUNDOS SEMILLA…`: renderiza sin tarjeta de sonido y mide LUFS. `tools/trim.py`: vuelve a medir los niveles. Los dos se lanzan desde `out-of-true/`.
- `?sala`: arranca sola, sin interfaz. `?seed=N`: misma composición.

## Cómo funciona
- Un ciclo son dos compases (128 pasos de 1/64). Cada voz tiene una lista de golpes por ciclo (`render()`).
- `bendTo()` convierte esa lista en la curva de la lámina B: vale un número entero en cada golpe y ,5 entre medias. El shader solo dibuja las dos láminas. Comprobado: 240 voces y ciclos, el mismo número de franjas que de golpes.
- La lámina ya lleva la vuelta siguiente un 30 % por detrás de la barra.
- Ritmo: núcleo de dos compases, corrupción por vuelta, carriles de edición de 5 a 13, seis caracteres (`CH`) con microtiming escrito y gestos de final de frase.

## v1.1
- Imagen: bloques con volumen, inclinados, sobre suelo mojado (SLABS); cintas curvas (AIR); láminas más altas contra la luz (ARRAY); paredes que se reflejan entre sí (HALL). HDR, haces de luz y desenfoque de lente.
- Sonido: máster más oscuro, bombo clavado, bajo FM con deslizamiento, Reese. `tame()` es el árbitro: una ráfaga cada vez, pocas por vuelta y techo de golpes. Comprobado: 0 ráfagas cruzadas en 240 ciclos.
- Controles: todos los de la v1.0, con nombres más claros y siempre a la vista. Solo `H` los esconde. Quitados solo los dos dibujos de lectura (oscilógrafo y vernier).
- Sonido por voz: lista para elegir y cinco mandos (`choose()`, `kn()` en engine.js). `v.own` protege la elección de NEXT, NEW BEAT y AUTO.
- Carga: un programa de GPU por escena (`FS(n)`, el resto se compila detrás) y sonidos preparados al abrir la página. De START a sonar, la mitad que en la v1.0 (medido aquí, sin GPU).
- Fallo de ARRAY en blanco: `smoothstep` con los bordes al revés está indefinido en GLSL y en la GPU de Toni daba 1 fuera de la lámina. Ahora se usa `ss()`, y no hay derivadas dentro de bucles con `continue`.

- v1.1.1: en móvil LIVE abre las voces solas, y hay HIDE (un toque lo recupera todo). Portada de la web: HALL.

## Decisiones de Toni (27 dic 2026)
- Tipo cerspense, pero radicalmente distinto a lo hecho. IDM experimental, muy completo, con AUTO y LIVE.
- El moiré regular (v0.1 y v0.2) no tenía «el random IDM» de los otros instrumentos. De ahí la lámina doblada.
- Visuales «muy modernos»: fuera las ondas y fuera el tótem («el cilindro es raro»); el túnel se fue con él.
- No se entendía «YOUR HAND»: ahora es un punto rojo junto al nombre.
- v1.0 «a veces se vuelve loca»; pidió controles claros, que no se oculten y que no falte ninguno: «es un instrumento», en LIVE quiere poder cambiar los sonidos.
- Nombre: OUT OF TRUE. Antes, NEITHER (provisional).

## Pendiente
- Fluidez en móvil y en el PC de sala: HALL y SLABS son las escenas más exigentes.
- DDJ-200 real: solo se ha probado con mensajes simulados.
- Reel 9:16 con cierre propio.
