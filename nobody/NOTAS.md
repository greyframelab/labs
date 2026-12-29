# VØID_LOOM · NOBODY — notas y estado (28 dic 2026, versión 2.1)

## Concepto
*No body / nobody.* Tejido de cerebro humano cultivado, sin cuerpo, conectado a una máquina. Todo ocurre en una sesión de código: alguien le pregunta y él solo puede disparar. Al final contesta delante de ti, el programa interpreta la respuesta (`decode(answer)`) y devuelve un valor: `nobody`. El título es la sentencia, dicha como un valor más.

## El dato
- N. Itatani (2026), Zenodo 18298694, CC BY 4.0. 45 organoides de prosencéfalo humano, ocho electrodos cada uno, 856.988 disparos, 16 h 7 min, sin estímulo. Grabado en la Neuroplatform de FinalSpark.
- Es grabado, no en directo. Se dice en la cartela, en la consola y en el guion («is this now» → «no» y la fecha).
- La fecha de cada grabación sale del nombre del archivo original (`spont140225` = 14 feb 2025).
- Un archivo (fs417-org0) trae los tiempos pero no los voltajes: en pantalla sale «----» y se enciende con una luz media.

## Qué es de la obra y qué no
- `decoded 0` quiere decir que la obra no traduce ninguna señal: nadie sabe qué significan estas. No es un resultado científico.
- Reales: qué electrodo dispara, cuándo y con qué voltaje; el silencio de la última pregunta y lo que viene después.
- De la obra: las preguntas y el momento de hacerlas, la forma del tejido, la máquina, el color de cada electrodo y su nota. En el laboratorio es un chip pequeño.
- La descarga (los dos segundos más densos de los siguientes) se estira 6,5 veces. El resto va a su velocidad.
- A cada organoide se le ajusta la luz para que los discretos también se vean. Los disparos no cambian.

## Cómo funciona
- `luz/`: la luz de cada electrodo está calculada antes con un trazador propio (`tools/trazador.c`: transporte en tejido translúcido, láminas esmeriladas y máquina). Como la luz se suma, en directo solo se enciende cada capa con su disparo. Diez capas por plano; en los muros, 45 células en nueve capas más un índice. Juego horizontal (`h`) y vertical (`v`, móvil y Reel).
- `tejido.js`: composición, paralaje por profundidad, texto en las láminas, resplandor y grano.
- `director.js`: puro. Un ciclo por organoide: el tejido solo, en la máquina → la sesión (`tissue.body` → `none`) → `tissue.speak()` devuelve sus disparos y `decode(signal)`, `unknown` → la descarga → el campo de los 45 → espera un silencio → `ask("is anyone there")` → lo que vino después → `decode(answer)` → `nobody`, y el cursor se queda esperando. Cada organoide sigue donde lo dejó. Simulado: 852 sesiones, casi 20 h de sala, antes de repetir una.
- `resonador.js` + `motor.js`: cada electrodo golpea un cuenco afinado (Sol# frigio); debajo, tierra y pads de BLIND SPOT a media velocidad (`tools/stems.py`). Sin pulso. En la última respuesta, los mismos disparos pasan por la forma de una garganta humana (glotis y tres formantes): casi una vocal. La garganta es de la obra; cuándo y cuánto suena, del tejido.
- `pelicula.html` + `tools/reel.py`: Reel 9:16 con el mismo motor.

## Decisiones (con Toni)
- Dato libre, sin claves. Nueva estética: láminas translúcidas, color espectral difuminado, mecánica medio oculta.
- La primera música (IDM con batería) era demasiado rítmica: dark ambient en la línea de BLIND SPOT.
- Tipografía: Departure Mono (píxel, OFL) para todo, también el final. El rótulo grande NOBODY con la matriz de VØID_LOOM se probó en la 2.0 y se quitó: rompía la sesión de código. La firma y la ficha van como comentarios (`# VØID_LOOM`).
- Versión 2 (28 dic, por la tarde): los rótulos sueltos no se entendían; todo pasa a una sola sesión de código. Planos nuevos con escala (el tejido pequeño en la máquina, contrapicado, por detrás, campo de los 45); fuera los que se repetían. Portada de la web nueva.
- Versión 2.1: al tejido le faltaba calidad y se veía pixelado. Tejido y máquina rehechos con más geometría (surcos, venas, capilares, película húmeda; bordes de luz lisos) y la luz limpiada con Open Image Denoise guiado por color y normal. Planos a 2560 px; en la gráfica solo están los cuatro que tocan.
- Versión 2.1.1: el botón ABRIR LA SALIDA se quedaba mudo si ya había una salida abierta (aunque estuviera tapada) y durante 15 s tras abrirla. Ahora dice su estado (ABRIR, ABRIENDO…, CERRAR, VENTANA BLOQUEADA) y Escape cierra la salida, salvo en modo instalación.
- Al vídeo de 66 s dio el sí («me gusta todo, sigue hasta el final»).

## Pendiente
- Probar la app en el PC de sala y mirar en la consola los fps de la SALIDA (aquí solo se ha podido probar sin tarjeta gráfica).
- Validar de oído el sonido en directo.
