# VØID_LOOM · WAS — notas y estado (22 dic 2026)

## Concepto
Cuando alguien muere, otra persona cambia una palabra en Wikipedia: «is» → «was». La pieza escucha ese cambio y lo hace ocurrir en una multitud a tamaño real. También llega gente: cada biografía nueva de una persona viva levanta una figura. La sala trata de quién llega y quién se va.

## Decisiones (con Toni)
- Los primeros frames (cabezas rapadas, ropa igual, filas) resultaban demasiado tétricos: podían recordar a prisioneros. Se cambió a personas variadas (edad, cuerpo, pelo, ropa), repartidas como en una plaza, con la cabeza alta; entra gente; el «was» no se apaga, queda en ámbar.
- Audio: Access to Arasaka, dark glitch ambient. Atmósfera y errores por delante, sin batería marcada.
- Nunca se muestra un nombre. Solo el oficio, sacado de la primera frase de la página («an Italian Olympic boxer»). Si la frase no lo dice claro, no se muestra nada.

## Cómo funciona
- `datos.js`: EventStreams (`categorize` → «<año> deaths» y «Living people») + API de MediaWiki cada 60 s, ordenada por fecha, como red de seguridad. En enero escucha dos años. Ediciones: cada 8 s se pregunta cuáles de los artículos editados son de personas vivas (hasta 50 por consulta). LLEGA solo si la página tiene menos de dos días. MEMORIA sin red; `?simulado` para pruebas.
- `gente.js`: plaza determinista (~8.300 personas, 10 cuerpos). Consola y salida la generan igual; por el canal solo viajan cambios.
- `escena.js`: WebGL2 sin librerías. Tres niveles de detalle (36.000, 4.200 y unos 3.000 triángulos), reflejo del suelo, MSAA, profundidad de campo, resplandor. El verbo se proyecta sobre la tela del pecho. Las cabezas giran en el vertex shader hacia quien cambia, con una ola que sale de esa persona; en PASEO miran a la cámara.
- Letras: las del «is» se sueltan y suben (vertex shader, 2.600 por cambio); un hilo fino por cada «was» reciente. Al cambiar la palabra, una onda recorre la plaza apagando y encendiendo los demás «is».
- `director.js`: PLAZA · PASEO · ROSTRO · ALTO. FUE → GRÚA. LLEGA → RUEDO. Los hechos esperan turno: nunca se pisan.
- `motor.js` + `audio/`: tomas compuestas con `tools/audio/stems.py` (86 BPM, pedal en Re#). El cambio cae 3,2 s después de empezar la toma, igual que en la imagen.
- `geo/gente.bin`: mallas exportadas con Blender (`tools/figuras/`, `tools/empaqueta_geo.py`).
- `pelicula.html` + `tools/rueda.js` + `tools/audio/reel.py`: Reel 9:16 determinista. El oficio del Reel es real; el momento está recreado.

## Pendiente
- **Probar el dato en vivo.** Desde el entorno de trabajo no se llega a Wikipedia: el código está escrito según su documentación y probado solo en simulado. Mirar en la consola cuántos «is» → «was» y llegadas entran por hora.
- Medir fps en la gráfica del PC de sala (ALTA) y en la AMD integrada (MEDIA o BAJA).
- Revisar los oficios que saca `queEra()` con páginas reales durante un rato.
