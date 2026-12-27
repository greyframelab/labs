# VØID_LOOM · FALLING APART 01 · NO ARCHITECT
Un edificio que nadie diseña: cada tres segundos un número público al azar (drand) escribe el compás entero: cómo se rompe, qué suena, qué cámara entra y por dónde llega la luz. Ningún compás se repite. Un cuadro con su tira de LED, que enseña el código que se está ejecutando. 

**FALLING APART** es el formato: un cuadro que se deshace sin fin y nunca igual, con el código que lo deshace a la vista debajo. El motor no cambia; la arquitectura, sí.

- `index.html` la obra · clic o espacio empieza · `F` pantalla completa · `D` datos (fps, GPU, estado del azar)
- `?edificio=01` qué edificio carga · `?archivo` sin red · `?auto` arranca sola · `?datos` enseña los fps (como la tecla D) · `?alto=720` fija la resolución · `?t=8.6` un fotograma fijo
- `?fisica` solo el cuadro, a sangre, para un monitor 4:5 puesto de pie · `&giro=90` o `&giro=-90` gira la imagen si no lo hace el sistema · `&previa` enseña debajo cómo se verá el panel LED · `P` conecta el panel
- `panel.js` el código en vivo a 128×32 puntos, y cómo se manda por USB · `panel/` el programa de la placa ESP32
- `partitura.js` escribe cada compás de 3 s desde un número público: golpes, planos, luz, apagones y saltos. La leen la imagen, el sonido y el LED
- `motor.js` la imagen (WebGL2), no sabe nada del edificio · `sonido.js` el sonido en directo, sin pista grabada · `fractura.js` saltos de tiempo y limitador
- `audio/` sonidos sueltos (`golpes.flac`, `aire.flac`) y su índice; salen de `tools/kit.py`. Breaks del banco de SEVER: créditos en `sever/snd/fs/CREDITS.md`
- `tools/grabar/` cómo se saca un Reel (vídeo, sonido y firma) · `tools/hornear.py` cómo entra otro edificio
- `edificios/<id>/` cada arquitectura: `v.bin`, `i.bin` y `ficha.json`

## V2 · el edificio lo decide el azar
`?edificio=v2` no carga ningún modelo: `generador.js` levanta el edificio a partir de un número público de drand. El mismo número da siempre el mismo edificio.
- El número está en `edificios/v2/ficha.json` (`nace`). `&nace=<64 hex>&ronda=<n>` usa otro y `&nace=nuevo` toma el último publicado; sin red, el de la ficha.
- Tres tipos (puente, racimo y patio), con muros de huecos gigantes, un tambor con escalera de caracol y escaleras exteriores. Esas piezas se separan enteras y tienen planos propios que las siguen.

## Añadir otro edificio
`python3 tools/hornear.py modelo.ifc salida` corta cualquier IFC en bloques y saca `salida_v.bin`, `salida_i.bin` y `salida_meta.json`; con eso se monta `edificios/<id>/` (la ficha del 01 sirve de plantilla). Funcionan mejor los edificios con muchas piezas: un modelo de pocas deja el cuadro vacío. Hay que comprobar la licencia del modelo: tiene que permitir obras derivadas.

## Obra física
Un monitor de 19" 5:4 (1280×1024) puesto de pie llena el cuadro entero; debajo, dos módulos LED HUB75 P2.5 de 64×32 en fila.

1. **La placa** (una vez): graba `panel/firmware-esp32s3-waveshare.bin` en la dirección `0x0`. Es para la Waveshare ESP32-S3-RGB-Matrix. Con otra placa ESP32-S3, cambia los pines al principio de `panel/panel.ino` y compílalo con el Arduino IDE.
2. Al encender sale una línea azul de punta a punta. Si está partida o del revés, los módulos o el cable plano están cambiados.
3. **La app**: menú No Architect → Obra física, y elige hacia dónde gira la imagen. Con el modo instalación arranca y busca el panel sola; si se suelta el cable, vuelve a conectar.

El brillo y el tope de corriente (3 A) están al principio de `panel.ino`. El texto entra sin fogonazos, pero el cuadro sí tiene destellos. Si la obra se para, el panel se apaga a los 3 segundos.

## Créditos
- Edificio 01: *BIM Whale Sample Files*, de André Wisén (github.com/andrewisen/bim-whale-ifc-samples), que permite usarlos libremente en su README. Conviene confirmarlo por escrito con el autor antes de vender la obra.
- Azar: drand quicknet (League of Entropy).

## Aviso
Tiene destellos y cambios bruscos de luz: hay que avisar en la entrada de la sala.

## Rendimiento
Baja o sube la resolución sola según los fps. En un portátil con AMD integrada, entre 25 y 50 fps según el plano (tecla `D`).
