# VØID_LOOM · OUT OF TRUE · estado (27 dic 2026, v1.0)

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

## Decisiones de Toni (27 dic 2026)
- Tipo cerspense, pero radicalmente distinto a lo hecho. IDM experimental, muy completo, con AUTO y LIVE.
- El moiré regular (v0.1 y v0.2) no tenía «el random IDM» de los otros instrumentos. De ahí la lámina doblada.
- Visuales «muy modernos»: fuera las ondas y fuera el tótem («el cilindro es raro»); el túnel se fue con él.
- No se entendía «YOUR HAND»: ahora es un punto rojo junto al nombre.
- Nombre: OUT OF TRUE. Antes, NEITHER (provisional).

## Pendiente
- Fluidez en móvil y en el PC de sala: HALL y SLABS son las escenas más exigentes.
- DDJ-200 real: solo se ha probado con mensajes simulados.
- Valor de partida de CHAOS (ahora 55).
- Reel 9:16 con cierre propio.
