# VØID_LOOM · UNHANDLED · estado (2 ene 2027, v1.6.5)

**Concepto**: un error no es un sonido añadido, es el mismo sonido leído desde donde no toca. La imagen guarda su memoria y se lee en el mismo punto que el audio.

## Archivos
- `core.js`: composición, síntesis, mezcla, errores, máster, WAV y MIDI. El mismo código suena en vivo y exporta.
- `worker.js`: escribe los compases por adelantado y exporta. `worklet.js`: reproducción. `view.js`: imagen (WebGL2) y portadas. `app.js`: interacción. `midi.js`: DDJ-200.
- `sounds.json`: 18 grabaciones para acordes y drones, y desde la 1.1 otros 19 instrumentos grabados nota a nota: `L0-L7` melodía, `P0-P7` acordes, `D0-D2` drones. El número final es la nota MIDI. Todo lo demás es síntesis.
  - Surge XT 1.3.4, presets de fábrica: Tape Keys, Sawari Pizz, Trashion EP, Clavichord, Blade 3 · Tape Magic, Grains Of Filth, Aliascape, String Machine 4, Deep Choir · Hollow Code, Bowed.
  - VSCO 2 CE: arpa, pizzicato de chelo, piano · chelos, violas, trompa · chelo grave.
  - En la 1.1, golpes, bajo, errores y mezcla no cambian. Niveles medidos contra los sonidos anteriores.
  - Desde la 1.2, 41 golpes grabados (WAV): `K0-K11` bombos, `S0-S13` cajas, `H0-H14` platos y percusión, del banco de DAEMON (Surge XT, VSCO 2 CE y Freesound CC0). Sin breaks ni golpes de tráiler.
  - (1.2) El kit principal (`song.sound`) sigue siendo siempre de los 30 sintéticos. `song.kits` lleva el segundo kit (BOOT, FAULT, STALL, DRIFT, SWAP, LEAK) y el de respuestas. Notas, golpes y errores no cambian: solo el timbre de 1 de cada 5 golpes. Las canciones guardadas antes no tienen `kits` y suenan igual.
- `<máquina>.jpg`: 24 fotogramas por máquina (rojo = luz, verde = silueta, azul = profundidad). `<máquina>_xl.jpg`: imagen grande para portadas.
- `salida.html`: VIDEO OUT, la imagen sola para el proyector. La consola dibuja una vez y las dos ventanas la muestran.
- `?sala`: arranca sola y sin interfaz. `?seed=N`: una canción concreta.

## Sonido MITSAKE (1.3.0, aprobado por Toni: «es nuestro sonido»)
- **Cajas de ritmos** (`MAQ`): ocho, sintetizadas aquí, sin muestras de marcas: NINE, EIGHT, SIX, FM, TWELVE, TUBE, PING, CRUSH. Cada canción toca una de principio a fin, break incluido (`song.mq`; 0 = batería clásica, 1 de cada 9).
- **Cambios por paso** (`song.lock`, `song.lb`, `song.ll`): ciertos pasos fijan su tono, duración, filtro o grano, siempre en el mismo sitio.
- **Synths** (`syn`, `SB`, `SL`, `SP`): FM, tabla de ondas, pulso, sync y sierra, con movimiento a tempo. Conviven con los anteriores.
- **Melodía en torno al 30 % de los compases** (`song.sing`): picos, una parte media y una calma; dice algo y calla.
- **Bajos** (1.4.0): ninguno suena más fuerte que su bombo. Cada canción mide los dos antes de empezar y baja el bajo si hace falta (`song.bmax`, `song.bg`). En la 1.3.0 quedaban unos 3 dB por encima del bombo y Toni los notó excesivos. Vuelven los bajos clásicos; los cuatro con más cuerpo, en el 15 % de las canciones.
- **Canciones Ochre** (1.4.0, `song.pret`): 1 de cada 10. Acordes dóricos anchos, notas sueltas de teclado, caja seca (TUBE o PING) y los mismos errores que el resto. Solo en ritmos LIMP, HALF y SEVEN. De cuatro pruebas, Toni eligió OVERFLOW (9764168) y UNDERRUN (7182574). Son un añadido: el resto de canciones no cambia, para que la radio siga siendo variada.
- **Efectos** (1.5.0, `song.fx`): poco presentes y variados, por decisión de Toni. Algo más de la mitad de las canciones no lleva ninguno; el resto, uno o dos. Delay (`ECHO`, 6 tipos): solo en finales de frase, y pierde el tempo cuando salta un error. Flanger (`FLG`, 4 tipos): de camino al pico o en las calmas, sin tocar bombo ni bajo. Fallos de transmisión (`GL`): LOWRATE (códec sin datos), DESYNC (el canal derecho se retrasa) y CROSSTALK (el bajo se cuela en la batería). Las canciones guardadas de antes no llevan `fx` y suenan igual.
- **Vuelta al primer motor** (1.6.0, `song.a`): Toni notó que las canciones perdían calidad y la esencia errorcore, y de tres pruebas eligió la primera versión (0.2.1). `compose` vuelve a ese motor en unas 6 de cada 7 canciones y conserva lo que le gustó: Surge y VSCO, tres familias de batería (tipo Elektron, grabadas, originales), efectos, bajo limitado al bombo, detalle al doble de velocidad en las lentas (`song.dt`), más error en el pico y melodía al 30 %. Los synths por código son invitados (3 de cada 10). El resto son las canciones Ochre, sin cambios.
- **Sin lentas** (1.6.1): a Toni no le suenan bien. `best` no devuelve nada por debajo de 105 BPM (DUB ya no sale; STAGGER y TRIAD suben de tempo) y da más peso a las rápidas: 1 de cada 3 pasa de 148 BPM.
- **Baterías cañeras** (1.6.2, `song.bite`): las cajas Elektron y las grabadas tenían los mismos golpes que las originales, pero un 20 % menos de ataque y 2 dB menos de brillo. Se realza el ataque por encima de 1 kHz, sube la saturación paralela y hay más redobles. Cuanto más cañeras, mejor (Toni).
- **Bajos y compresores** (1.6.3): con el límite del bombo y las baterías más fuertes, el bajo había caído 2,5 dB en la mezcla. Ahora también se levanta cuando queda corto (`song.blift`), lleva algo de saturación para el móvil y pasa por un compresor; la batería, por otro (en `Bus.run`, solo si el compás trae `bite`).
- **Nombres** (1.6.4): con 40 palabras se repetían cada hora y media en la radio. Ahora son dos palabras (`NA` 79 × `NB` 83, ambos primos: 6.557 títulos antes de volver al primero). `title(n)`; en la app, `n` sale de la semilla. El sorteo antiguo sigue gastando su número para que la música no cambie. Las guardadas conservan su nombre.
- **Ocho máquinas nuevas** (1.6.5): cráneo, insecto, teléfono, corazón, mandíbula, oído, torre de servidores y silla de dentista (Blender). Ya son 16; cada canción usa 3 (`castOf`, según la semilla), así que el dibujo de canciones antiguas puede cambiar; el sonido no. Mismo formato: atlas 6×4 de 576 px (rojo luz, verde silueta, azul profundidad) y `_xl.jpg` de 1800 px para portadas. Para añadir otra basta con su nombre en `MACH` y sus archivos, también en `mitsake-radio/`.
- **Descartado** (1 ene 2027): melodías de pregunta y respuesta, y el error como gancho cada dos compases.
- Probado y retirado: más melodías, errores más frecuentes y pads de cinco voces. Sonaba recargado y se cortaba en el móvil (33 % del tiempo en el compás más pesado, frente al 11 % actual). **Un cambio cada vez, oído aparte, antes de tocar esto.**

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
