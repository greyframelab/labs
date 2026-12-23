# VØID_LOOM · RUNTIME 01 · NO ARCHITECT
Un edificio que nadie diseña: cada tres segundos un número público al azar (drand) decide cómo se rompe y qué luz entra. Un cuadro con su tira de LED, que enseña el código que se está ejecutando. 

**RUNTIME** es el formato: un cuadro que solo existe mientras se ejecuta su código, con ese código a la vista debajo. El motor no cambia; la arquitectura, sí.

- `index.html` la obra · clic o espacio empieza · `F` pantalla completa · `D` datos (fps, GPU, estado del azar)
- `?edificio=01` qué edificio carga · `?archivo` sin red · `?auto` arranca sola · `?alto=720` fija la resolución · `?t=8.6` un fotograma fijo
- `motor.js` motor WebGL2, no sabe nada del edificio · `partitura.json` golpes, cortes y apagones, comunes a imagen, sonido y LED
- `edificios/<id>/` cada arquitectura: `v.bin`, `i.bin` y `ficha.json`

## Añadir otro edificio
`python3 tools/hornear.py modelo.ifc salida` corta cualquier IFC en bloques y saca `salida_v.bin`, `salida_i.bin` y `salida_meta.json`; con eso se monta `edificios/<id>/` (la ficha del 01 sirve de plantilla). Funcionan mejor los edificios con muchas piezas: un modelo de pocas deja el cuadro vacío. Hay que comprobar la licencia del modelo: tiene que permitir obras derivadas.

## Créditos
- Edificio 01: *BIM Whale Sample Files*, de André Wisén (github.com/andrewisen/bim-whale-ifc-samples), que permite usarlos libremente en su README. Conviene confirmarlo por escrito con el autor antes de vender la obra.
- Azar: drand quicknet (League of Entropy).

## Aviso
Tiene destellos y cambios bruscos de luz: hay que avisar en la entrada de la sala.

## Rendimiento
Baja o sube la resolución sola según los fps. Falta medirlo en el portátil con gráfica integrada (tecla `D`).
