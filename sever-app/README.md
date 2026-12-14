# VØID_LOOM · SEVER · app de escritorio

La pieza `sever/` empaquetada para Windows y Mac (Electron). Motor de mutación de breaks para producir y tocar IDM.

- **Trocea un break** en 16 trozos por compás y los reordena en bloques (*chunks*) que se repiten y luego mutan: rolls a 1/32 y 1/64, trozos al revés, cambios de tono, huecos.
- **FRACTURE** rompe la salida: stutter de búfer, tape-stop, reverse, crush, filtro y gate.
- **Modulación**: dos LFO y un aleatorio, con una matriz que los suma a chaos, roll, stutter, crush y cutoff.
- **Cuatro mundos** (teclas 1–4): FRACTURE (breakcore), LATTICE (IDM polimétrico), MONOLITH (half-time pesado) y VOID (drones y dub). Cada uno tiene sus breaks, su kit, su bajo (FM, reese o sub, con sonido y ritmo nuevos en cada bloque), sus drones, su textura, su lead y su progresión de acordes.
- **Suena solo**: breaks, kit, bajo, drones que cambian con los acordes, texturas, lead (campanas FM, stabs o braams) e impactos del banco de VØID_LOOM.
- **Auto**: arreglo infinito por secciones de 16–32 compases: cuerpo, breakdown, build con riser y drop con impacto, cambiando de mundo, break, semilla y tempo.
- **MIDI**: salida en directo (canal 1 trozos desde C1 para Simpler › Slice, canal 2 bajo, canal 3 kit, canal 4 lead, canal 5 acordes) y **Export .mid** de los últimos compases.
- **Teclas**: espacio play · A auto · H hold · R nueva semilla · E exportar.

## Con Ableton
- **Mac**: activa el bus IAC (Configuración de Audio MIDI › Estudio MIDI › Driver IAC › "El dispositivo está conectado"), elige "IAC Driver" en *MIDI out* y actívalo como entrada (Track) en Ableton.
- **Windows**: instala loopMIDI, crea un puerto, elígelo en *MIDI out* y actívalo como entrada en Ableton.
- Para los trozos: mete el mismo break en Simpler en modo **Slice** (16 por compás) y pon la pista a escuchar el canal 1.

Se genera sola con GitHub Actions (`.github/workflows/sever-app.yml`) al cambiar `sever/` o `sever-app/` en main. Los ejecutables quedan en la release `sever-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
