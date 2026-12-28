# VØID_LOOM · NOBODY — notas y estado (28 dic 2026, versión 1)

## Concepto
*No body / nobody.* Tejido de cerebro humano cultivado, sin cuerpo, conectado a una máquina. Un terminal lo interroga y él solo puede disparar. No se dice si hay alguien.

## El dato
- N. Itatani (2026), Zenodo 18298694, CC BY 4.0. 45 organoides de prosencéfalo humano, ocho electrodos cada uno, 856.988 disparos, 16 h 7 min, sin estímulo. Grabado en la Neuroplatform de FinalSpark.
- Es grabado, no en directo. Se dice en la cartela, en la consola y en el guion («is this now» → «no» y la fecha).
- La fecha de cada grabación sale del nombre del archivo original (`spont140225` = 14 feb 2025).
- Un archivo (fs417-org0) trae los tiempos pero no los voltajes: en pantalla sale «----» y se enciende con una luz media.

## Qué es de la obra y qué no
- Reales: qué electrodo dispara, cuándo y con qué voltaje; el silencio de la última pregunta y lo que viene después.
- De la obra: las preguntas y el momento de hacerlas, la forma del tejido, la máquina, el color de cada electrodo y su nota. En el laboratorio es un chip pequeño.
- La descarga (los dos segundos más densos de los siguientes) se estira 6,5 veces. El resto va a su velocidad.
- A cada organoide se le ajusta la luz para que los discretos también se vean. Los disparos no cambian.

## Cómo funciona
- `luz/`: la luz de cada electrodo está calculada antes con un trazador propio (`tools/trazador.c`: transporte en tejido translúcido, láminas esmeriladas y máquina). Como la luz se suma, en directo solo se enciende cada capa con su disparo. Diez capas por plano; en los muros, 45 células en nueve capas más un índice. Juego horizontal (`h`) y vertical (`v`, móvil y Reel).
- `tejido.js`: composición, paralaje por profundidad, texto en las láminas, resplandor y grano.
- `director.js`: puro. Un ciclo por organoide: interrogatorio → descarga → los 45 → espera un silencio → «is anyone there» → lo que vino después → negro con su ficha. Cada organoide sigue donde lo dejó. Simulado: 860 interrogatorios, unas 19,5 h de sala, antes de repetir uno.
- `resonador.js` + `motor.js`: cada electrodo golpea un cuenco afinado (Sol# frigio); debajo, tierra y pads de BLIND SPOT a media velocidad (`tools/stems.py`). Sin pulso.
- `pelicula.html` + `tools/reel.py`: Reel 9:16 con el mismo motor.

## Decisiones (con Toni)
- Dato libre, sin claves. Nueva estética: láminas translúcidas, color espectral difuminado, mecánica medio oculta.
- La primera música (IDM con batería) era demasiado rítmica: dark ambient en la línea de BLIND SPOT.
- Tipografía: Departure Mono (píxel, OFL) en las láminas y la matriz de VØID_LOOM en los titulares; cada celda es de uno de los 45 y late con sus disparos. IBM Plex se quedaba corta.
- Al vídeo de 66 s dio el sí («me gusta todo, sigue hasta el final»).

## Pendiente
- Probar la app en el PC de sala y mirar en la consola los fps de la SALIDA (aquí solo se ha podido probar sin tarjeta gráfica).
- Validar de oído el sonido en directo.
