# VØID_LOOM · FALLING APART 01 · NO ARCHITECT
Un edificio que nadie diseña: cada tres segundos un número público al azar (drand) escribe el compás entero: cómo se rompe, qué suena, qué cámara entra y por dónde llega la luz. Ningún compás se repite. Un cuadro con su tira de LED, que enseña el código que se está ejecutando. 

**FALLING APART** es el formato: un cuadro que se deshace sin fin y nunca igual, con el código que lo deshace a la vista debajo. El motor no cambia; la arquitectura, sí.

- `index.html` la obra · clic o espacio empieza · `F` pantalla completa · `D` datos (fps, GPU, estado del azar)
- `?edificio=01` qué edificio carga · `?archivo` sin red · `?auto` arranca sola · `?alto=720` fija la resolución · `?t=8.6` un fotograma fijo
- `partitura.js` escribe cada compás de 3 s desde un número público: golpes, planos, luz, apagones y saltos. La leen la imagen, el sonido y el LED
- `motor.js` la imagen (WebGL2), no sabe nada del edificio · `sonido.js` el sonido en directo, sin pista grabada · `fractura.js` saltos de tiempo y limitador
- `audio/` sonidos sueltos (`golpes.flac`, `aire.flac`) y su índice; salen de `tools/kit.py`. Breaks del banco de SEVER: créditos en `sever/snd/fs/CREDITS.md`
- `tools/grabar/` cómo se saca un Reel (vídeo, sonido y firma) · `tools/hornear.py` cómo entra otro edificio
- `edificios/<id>/` cada arquitectura: `v.bin`, `i.bin` y `ficha.json`

## Añadir otro edificio
`python3 tools/hornear.py modelo.ifc salida` corta cualquier IFC en bloques y saca `salida_v.bin`, `salida_i.bin` y `salida_meta.json`; con eso se monta `edificios/<id>/` (la ficha del 01 sirve de plantilla). Funcionan mejor los edificios con muchas piezas: un modelo de pocas deja el cuadro vacío. Hay que comprobar la licencia del modelo: tiene que permitir obras derivadas.

## Créditos
- Edificio 01: *BIM Whale Sample Files*, de André Wisén (github.com/andrewisen/bim-whale-ifc-samples), que permite usarlos libremente en su README. Conviene confirmarlo por escrito con el autor antes de vender la obra.
- Azar: drand quicknet (League of Entropy).

## Aviso
Tiene destellos y cambios bruscos de luz: hay que avisar en la entrada de la sala.

## Rendimiento
Baja o sube la resolución sola según los fps. En un portátil con AMD integrada, entre 25 y 50 fps según el plano (tecla `D`).
