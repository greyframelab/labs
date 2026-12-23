# VØID_LOOM · NEAR MISS — notas y estado (23 dic 2026)

## Concepto
El accidente que no ocurre. Dos objetos reales se cruzan; en el segundo de su distancia mínima se abre la colisión que no fue, queda suspendida y se deshace.

## Decisiones (con Toni)
- Descartado por el camino: asteroides, relieve de máquina, láminas, rocas, y la primera versión publicada (muchas parejas unidas por líneas de luz: «ilustraba el dato»). También los anillos de escáner y el color por distancia («hemos perdido estética»).
- Una pareja cada vez, en blanco y negro y con una sola luz, que sale del punto donde se habrían tocado.
- Texto de sala mínimo: THIS DID NOT HAPPEN y, al deshacerse, MISSED BY y la distancia. `?sala=0` lo quita. Y el dato en bruto, muy pequeño, en la esquina: siete cruces con su hora, distancia y velocidad; cada línea se enciende en su segundo, cuando suena. `?dato=0` lo quita.
- Referencia que hay que citar de frente: Cornelia Parker, *Cold Dark Matter: An Exploded View* (1991). Aquello explotó; esto no.

## Qué es real y qué no
- Real: quién se cruza con quién, la hora, la distancia mínima y la velocidad, según la predicción de SOCRATES Plus. No es una medición en vivo.
- El dato manda: la distancia decide cuánto se abre y cuánto dura; la velocidad, cuánto se dispersa; el instante del cruce, el golpe.
- De la obra: la explosión, las formas (interpretadas por el nombre del catálogo), los tamaños, las posturas y el punto de rotura.
- Fuera los acoplados (menos de 0,05 km/s entre sí).

## Cómo funciona
- `datos.js`: `near-miss-datos.yml` lee CelesTrak cada 8 h y publica las próximas 40 h (GitHub se salta lecturas programadas) en la rama `near-miss-datos`; web y app leen esa copia. No cambiar la frecuencia: CelesTrak pide una descarga por actualización.
- `director.js`: `programa()` elige qué cruces se abren (uno cada 40 s, con la sala a oscuras entre medias). Gana el más cercano; a igual distancia, el tipo menos visto, porque los Starlink son mayoría. En una lectura real de 17 h: 1.704 aperturas y 84 combinaciones de tipos. Los de menos de 500 m tienen prioridad. `crearPareja()` decide postura, encuadre y rotura con una semilla del propio cruce: consola y salida ven lo mismo.
- `mallas/`: las 14 formas en malla (5 MB). Se generan con `tools/mallas/` a partir de `formas.c`.
- `trozos.js`: rompe cada malla alrededor del impacto, en un worker: diminuto cerca, piezas enteras lejos.
- `campo.js`: WebGL2. Trozos rígidos, una luz con sombra en seis direcciones y el aire marchado contra esa sombra.
- `motor.js`: NM-3 0X56 · D3BR1S. Silencio, golpe, suspensión y el mismo golpe al revés. Los cruces que no se abren se oyen de lejos, cada uno en su instante.
- Fotos y rodaje: `tools/foto.js`. Sonido del Reel: `tools/audio/obra_reel.py`.

## Pendiente
- Medir los fps en una gráfica real (hasta ahora solo sin tarjeta) y en móvil.
- Una jornada entera en la app instalada.
- Escribir a CelesTrak para contarles el uso en sala.
