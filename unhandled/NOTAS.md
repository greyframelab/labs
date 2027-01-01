# VØID_LOOM · UNHANDLED · estado (1 ene 2027, v1.2.0)

**Concepto**: un error no es un sonido añadido, es el mismo sonido leído desde donde no toca. La imagen guarda su memoria y se lee en el mismo punto que el audio.

## Archivos
- `core.js`: composición, síntesis, mezcla, errores, máster, WAV y MIDI. El mismo código suena en vivo y exporta.
- `worker.js`: escribe los compases por adelantado y exporta. `worklet.js`: reproducción. `view.js`: imagen (WebGL2) y portadas. `app.js`: interacción. `midi.js`: DDJ-200.
- `sounds.json`: 18 grabaciones para acordes y drones, y desde la 1.1 otros 19 instrumentos grabados nota a nota: `L0-L7` melodía, `P0-P7` acordes, `D0-D2` drones. El número final es la nota MIDI. Todo lo demás es síntesis.
  - Surge XT 1.3.4, presets de fábrica: Tape Keys, Sawari Pizz, Trashion EP, Clavichord, Blade 3 · Tape Magic, Grains Of Filth, Aliascape, String Machine 4, Deep Choir · Hollow Code, Bowed.
  - VSCO 2 CE: arpa, pizzicato de chelo, piano · chelos, violas, trompa · chelo grave.
  - En la 1.1, golpes, bajo, errores y mezcla no cambian. Niveles medidos contra los sonidos anteriores.
  - Desde la 1.2, 41 golpes grabados (WAV): `K0-K11` bombos, `S0-S13` cajas, `H0-H14` platos y percusión, del banco de DAEMON (Surge XT, VSCO 2 CE y Freesound CC0). Sin breaks ni golpes de tráiler.
  - El kit principal (`song.sound`) sigue siendo siempre de los 30 sintéticos. `song.kits` lleva el segundo kit (BOOT, FAULT, STALL, DRIFT, SWAP, LEAK) y el de respuestas. Notas, golpes y errores no cambian: solo el timbre de 1 de cada 5 golpes. Las canciones guardadas antes no tienen `kits` y suenan igual.
- `<máquina>.jpg`: 24 fotogramas por máquina (rojo = luz, verde = silueta, azul = profundidad). `<máquina>_xl.jpg`: imagen grande para portadas.
- `salida.html`: VIDEO OUT, la imagen sola para el proyector. La consola dibuja una vez y las dos ventanas la muestran.
- `?sala`: arranca sola y sin interfaz. `?seed=N`: una canción concreta.

## Decisiones de Toni
- El sonido de la versión 0.2.1 es la referencia («eran muy top»). Un intento de limpiar la mezcla (osciladores sin aristas, bombo afinado, ecualización por canción) quitó de 2 a 7 dB de subgrave en varias canciones y se descartó. No volver a tocarlo sin que lo escuche.
- Encima de ese sonido: segunda voz en el pico, el tema que vuelve al final y elección de la mejor de doce canciones del mismo ritmo (`best()`).
- Pantalla simple: ocho errores, KEEP, NEW SONG, AUTO / LIVE y EXPORT a la vista. El resto, en MORE.
- Baterías: las de antes le gustan y mandan; los golpes nuevos solo dan variedad.
- Sello: MITSAKE (marca corta MTSK). Va en portadas, MP3 y ficha de cada lanzamiento.

## Sin comprobar
- Móvil real, DDJ-200 y la app instalada (incluida VIDEO OUT en un proyector).

## Créditos
- Acordes y drones: Surge XT (GPLv3, el sonido resultante es libre) y VSCO 2 Community Edition (CC0).
- Golpes de batería: Surge XT, VSCO 2 CE y Freesound (CC0).
- Tipografías: Big Shoulders Display y Martian Mono (SIL OFL 1.1).
- Codificador MP3: lamejs 1.2.1 (LGPL), sin modificar en `lame.min.js`. Código: https://github.com/zhuker/lamejs
