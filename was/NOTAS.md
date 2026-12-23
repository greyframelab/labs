# VØID_LOOM · WAS — notas y estado (22 dic 2026, versión 2)

## Concepto
Cuando alguien muere, otra persona cambia una palabra en Wikipedia: «is» → «was». La pieza escucha ese cambio y lo hace ocurrir en un solo cuerpo, delante de ti. También llega gente: cada biografía nueva de una persona viva arma a alguien desde la oscuridad.

## Por qué hay una versión 2
La primera (una plaza con unas 8.300 personas en 3D) iba a unos 2 fps en una gráfica integrada (AMD Radeon 0x1506: 425–619 ms por fotograma a 1080p). Con Toni se decidió replantear la forma, no parchearla: una persona cada vez, esculpida e iluminada antes en Blender; en directo solo se mueve luz y se corta la imagen. La versión 1 está en el historial (PR #242).

## Decisiones (con Toni)
- De sus referencias (moda con prendas translúcidas y luz dentro, figuras deshechas en tiras) solo se toma eso: la luz bajo la ropa y el cuerpo en tiras. Negro, un acento ámbar y misterio.
- Sin nombre y sin cara: la imagen borra la cara siempre. Del dato solo se enseña qué era la persona, y solo si la primera frase de su página lo dice claro.
- «was» se lee entero unos segundos antes de que el cuerpo se vaya.
- Lo que pasa ahora («NOW») y lo que ha pasado hoy («TODAY · 14:32 UTC») van siempre distinguidos. Sin red: «MEMORY · NO SIGNAL», con oficios reales de fallecidos en diciembre de 2026.
- Audio: Access to Arasaka, dark glitch ambient.

## Cómo funciona
- `gente/N.png`: ocho personas. Cada PNG lleva tres luces, una por canal: R contraluz (raíz cuadrada, máx. 2,4) · G «is» · B «was» (raíz cuarta, máx. 200). Se hacen con `tools/figuras/`: `esculpe.py` (malla MakeHuman CC0 + tela simulada) → `ilumina.py` (Cycles) → `empaqueta.py`. `FIG` en `cuerpo.js` guarda la altura del pecho y de la cara de cada una.
- Definición (23 dic 2026, a petición de Toni): figuras a 1700 × 2550 px con relieve fino en el plástico y el tejido, enfoque suave al empaquetar, sin desfase de color en reposo, y vista previa de la consola hasta 1080p con la SALIDA cerrada.
- `cuerpo.js`: un pase de pantalla (desgarro, relevo por bloques, arrastre, marcha) + resplandor a 1/4 y 1/16 + final. Las ocho personas se suben a la gráfica al empezar: ningún relevo da tirón.
- `director.js`: VIVE (9–12 s, dos seguidas) → FUE (19,5 s; el cambio cae a los 3,2 s, igual que en el sonido) → NACE. `estado(plan, t)` es puro. Entre un «was» y el siguiente pasan unos 55 s, para que quien esté un minuto en la sala vea al menos uno. Un hecho real se adelanta: le toca a quien esté en pantalla.
- `datos.js`: EventStreams (`categorize` → «<año> deaths» y «Living people») + API de MediaWiki cada 60 s como red de seguridad. `deHoy()` da, sin nombre, a los que han pasado a «was» en 24 h.
- `motor.js` + `audio/`: tomas compuestas con `tools/audio/stems.py` (86 BPM, pedal en Re#). Nuevo en v2: `cambia_N` (relevo troceado) y, en `fue`, el instante del corte congelado y estirado con el cuerpo.
- `ritmo-gpu.js`: la salida baja o sube sola la resolución para no ir a saltos. La consola enseña a cuántos fps va.
- `pelicula.html` + `tools/rueda.js` + `tools/audio/reel.py`: Reel 9:16 determinista (33 s). Es una recreación, no una captura en directo.

## Comprobado
- Dato en vivo, desde el Chrome de Toni (22 dic 2026): API y EventStreams responden; 36 personas entraron en «2026 deaths» en 24 h.
- Fluidez en su PC (AMD Radeon 0x1506, 1080p, motor final): 59,9 fps durante 29 s con relevo y «was», 2 fotogramas tardíos de 1.738, los dos en el primer segundo. Unos 7 ms de gráfica por fotograma: dibujando dos veces cada fotograma sigue a 60; con tres ya no llega.

## Pendiente
- Probar la app instalada y confirmar en la consola los fps de la SALIDA en el PC de sala.
- Mirar una jornada entera: cuántos «was» y cuántas llegadas entran por hora y qué oficios saca `queEra()`.
