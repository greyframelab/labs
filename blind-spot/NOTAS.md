# VØID_LOOM · BLIND SPOT · estado (27 dic 2026, v1.4)

**Concepto**: un instrumento que convierte vídeo en ondas y ondas en imagen. La Tierra es una de sus voces.

## Archivos
- `index.html`: motor de audio (loops de 9 s, cortador, redoble, golpes), WebGL2 e interacción. `earth.js`: cliente SeedLink 4 y descodificador miniSEED 2/3 (Steim 1/2). `worklet.js`: FOLD. `midi.js`: DDJ-200.
- `snd/`: 126 loops (7 voces x 6 sonidos x 3 frases: `kickA`, `kickA2`, `kickA3`) y dos golpes. `vid/`: ocho vídeos propios como atlas (`a?.jpg`) y como corte de tiempo (`p?.jpg`); `earth.png`: 24 h de sismograma.
- `tools/`: cómo se generaron vídeo y sonido. `loops.py` y `earth_snd.py` necesitan `daemon/bank/`, `voidlib.py` y `bankplay.py`. `FRASE=1` o `FRASE=2` generan las frases 2 y 3; antes hay que haber generado la 1, que marca el nivel.
- `?sala`: arranca sola y sin botones.

## Decisiones
- 26 dic 2026, Toni: tipo HOTPLUG pero radicalmente nuevo, conectable, SOLO y LIVE, gráficos muy pros de onda y vídeo, sonidos muy variados. Las cámaras de tráfico del primer concepto se quitaron. Sí a la Tierra como séptimo instrumento.
- 9 s = 4 compases a 106,67 BPM. Todo comparte rejilla.
- Los rótulos no usan nombres de máquinas comerciales. Los sonidos tipo caja de ritmos están sintetizados, sin samples de esas máquinas.
- La onda central es una máscara: la amplitud destapa el corte de tiempo del vídeo.
- Los textos van en su propio lienzo a resolución completa; solo el WebGL baja de calidad si el equipo va justo.
- El registro del terremoto de Tohoku (2011) estaba disponible y no se usa: murieron miles de personas.

- v1.1, Toni pidió mejorar los cables: ahora son mazos de fibras trenzadas (programa `cable`, WebGL). El nivel real de los últimos 0,6 s viaja por dentro y cada cable acaba en una clavija del núcleo.
- Si se mantiene pulsado y después se arrastra, manda el cable, no el redoble.
- v1.2: tres frases por sonido. Se descargan las 2 y 3 después de arrancar y solo hay una decodificada por sonido, así que la memoria no crece. `phrase()` las cambia al empezar un compás y en su sitio del bucle. SOLO cambia solo; en LIVE se toca la letra encendida.
- v1.2.1, Toni: el arranque era «a lo loco», y lo quiere ordenado pero «no tan progresivo». `INTRO`: 6 compases (13 s), una voz por compás, bombo a los 4,5 s, sin trocear.
- v1.2.3: legibilidad en horizontal. Franja propia para la ayuda (`RSV` 84), textos mínimos de 13, 11 y 10 px, lo desenchufado más claro y sin cifras de segundos sobre la onda. Al cambiar rótulos, comprobar 1600x760, 1280x720, 1100x640 y 1920x1000.
- v1.2.2: en vertical, las letras del SYNTH van bajo su nombre (antes caían debajo de DRUMS y Toni no las encontraba). Probé 42 botones a la vista y los descartó: demasiado intrusivos y se perdía la figura del SYNTH. Las figuras mandan.
- `BS.clean=1` quita los textos: para sacar fotogramas de la web.
- v1.3, Toni: el modo automático y el resto de sonidos están bien, lo que no funcionaba eran los synths. Los 18 loops de SYNTH son nuevos: Surge XT 1.3.4 (GPL-3) con presets de fábrica, frases propias en Re menor. `tools/synths.py`. Presets: VHS Soundtrack, Jupiter-8, Saw Pluck, Moogy Saw, Retrograde y Soft Sync Saw (solo aquí; los rótulos no usan nombres comerciales). Todos a -20,5 LUFS. `loops.py` ya no genera los de SYNTH.
- Se probó un SOLO con temas (groove, rotura, calma, vuelta) y Toni prefirió el de antes. No volver a proponerlo.
- v1.4, Toni: «¿siempre en Re menor?», más variedad tonal «para ganar textura y originalidad». Cuatro COLORES: 0 Re eólico, 1 Fa frigio (cinta), 2 Si dórico (percusión hecha nota), 3 Sol# frigio (acordes al revés). El 0 y los synths llevan además una niebla sacada de su propia voz.
  - Cambian synth, bajo, pad, tierra A/D/F y fx E (`snd/c1`, `c2`, `c3`: 66 archivos por color, 128 kb/s). Bombo, percusión y el resto son los mismos. Los golpes no se mueven: `hits.json` vale para todos.
  - Solo cambia SOLO, en el golpe de cada 32 compases: `prepara()` descarga en el compás 22 y `cambia()` decodifica durante el vacío. Si la red falla, se queda en el color que hay. En LIVE no cambia nunca solo.
  - RESO y la Tierra en directo siguen el tono. `afin()` evita que SOLO elija un sonido que aún no esté en el color.
  - Se genera con `tools/colores.py` (junto a `loops.py`, `earth_snd.py`, `synths.py`). El pad F lleva la novena: en frigio se desplaza para no chocar.

## Datos sísmicos
- En directo: `wss://rtserve.earthscope.org/seedlink`, subprotocolo `SeedLink4.0`, una sola conexión. IU: PAB, ANMO, KONO, MAJO, CTAO, SNZO, COLA, canal 00 BHZ. Probado el 26 dic 2026: 560 paquetes, 0 errores, 6-11 s de retraso. Contenido CC BY 4.0: citar EarthScope.
- Registros: CH.BALST 10 nov 2025 (Servicio Sismológico Suizo), BW.UH4 27 may 2010 (BayernNetz), NZ.CRLZ 4 sep 2009 (GeoNet). Tomados de los datos de prueba de ObsPy. Pendiente: confirmar la licencia y la cita de cada red antes de exponer.
- Un movimiento se detecta comparando la señal reciente con la de fondo (STA/LTA > 5). Puede ser un sismo o ruido local: la pantalla dice "Movimiento", no "terremoto".

## Pendiente
- Probar en el PC de sala y con la DDJ-200 física.
- El motor corta y reordena loops; no compone desde cero.
