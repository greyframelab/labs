# VØID_LOOM · SEVER · app de escritorio

La pieza `sever/` empaquetada para Windows y Mac (Electron). Motor de mutación de breaks para producir y tocar IDM.

- **Trocea un break** en 16 trozos por compás y los reordena en bloques (*chunks*) que se repiten y luego mutan: rolls a 1/32 y 1/64, trozos al revés, cambios de tono, huecos.
- **FRACTURE** rompe la salida: stutter de búfer, tape-stop, reverse, crush, filtro y gate.
- **Modulación**: dos LFO y un aleatorio, con una matriz que los suma a chaos, roll, stutter, crush y cutoff.
- **Cinco mundos, todos de breaks** (teclas 1–5): FRACTURE (breakcore), JUNGLE (breaks rodando sobre sub), LATTICE (IDM polimétrico), MONOLITH (half-time pesado) y VOID (breaks oscuros).
- **TIME / PROCESS** (como TATAT): notas de 1/4, 1/8, 1/16 y 1/32 por peso, bichord (un trozo de un segundo break encima), velocidad, retardo y longitud aleatorios, LIV/MEM (cuánto se repite y cuánto muta).
- **Una sola voz por break** (choke, como Simpler en Slice): cada trozo corta al anterior.
- **Unos 400 sonidos**: 87 breaks y ~180 golpes de batería de Freesound (CC0, créditos en `sever/snd/fs/CREDITS.md`) más el banco de VØID_LOOM. Se cargan por mundo: arranca rápido y el resto llega en segundo plano.
- **Troceado por golpes reales**: cada 16ª del break se ajusta a su transitorio; varispeed en los mundos de breaks.
- **FRACTURE**: stutter de búfer, re-secuenciado, tape-stop, reverse, crush, filtro y gate.
- **Música**: acordes con voice leading, pads sintetizados, drones granulares (tonal + aire), bajos reese / acid / FM / sub / sample con sonido y ritmo nuevos en cada bloque, motivos que vuelven transformados, swing, ghost notes y redobles.
- **Auto**: arreglo infinito sobre una curva de energía (intro, cuerpo, breakdown, build con riser, drop) y cambio de mundo. **Energy** lo controla a mano.
- **Panel de código** (tecla C): muestra en directo lo que decide el motor, bajo la onda.
- **Visual de sala**: el break original con cada trozo iluminándose, la cinta de la salida real y arcos que unen cada trozo con el momento en que suena.
- **Reloj en un Web Worker**: el tempo no se resiente si el sistema va cargado.
- **MIDI**: salida en 5 canales (trozos desde C1 para Simpler › Slice, bajo, kit, lead, acordes), **entrada con Learn** (DDJ-200 u otro controlador) y **Export .mid** de los últimos compases.
- **Surge XT**: seis bajos de Surge XT grabados (Another Dubstep, Wooden Alien, Highpass Terror, FM Bass 3, Metallic Electro, Dusty Bass), con glide y cada mundo con los suyos; tres pads más para los drones y cuatro texturas en la capa de aire.
- **Teclado MIDI** (Keys): desde el Do3 hacia arriba tocas encima con el sonido que elijas (bajo de Surge, pad, campana o pluck); por debajo del Do3, una nota cambia la tonalidad en el siguiente compás. **Clock**: sigue el reloj MIDI del teclado o de Ableton (tempo, start y stop).
- **Next**: sin AUTO, crea un patrón nuevo en el siguiente compás (otros breaks, semilla, chunk, TIME, kit, bajo, drones y armonía) sin salir del mundo. **R** es la mutación ligera (solo semilla).
- **Teclas**: espacio play · A auto · N next · 1–5 mundo · C código · H hold · R semilla · E exportar.

## Con Ableton
- **Mac**: activa el bus IAC (Configuración de Audio MIDI › Estudio MIDI › Driver IAC › "El dispositivo está conectado"), elige "IAC Driver" en *MIDI out* y actívalo como entrada (Track) en Ableton.
- **Windows**: instala loopMIDI, crea un puerto, elígelo en *MIDI out* y actívalo como entrada en Ableton.
- Para los trozos: mete el mismo break en Simpler en modo **Slice** (16 por compás) y pon la pista a escuchar el canal 1.

Se genera sola con GitHub Actions (`.github/workflows/sever-app.yml`) al cambiar `sever/` o `sever-app/` en main. Los ejecutables quedan en la release `sever-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
