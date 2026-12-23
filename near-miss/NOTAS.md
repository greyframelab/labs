# VØID_LOOM · NEAR MISS — notas y estado (23 dic 2026)

## Concepto
Accidentes que no ocurren. La luz es la distancia que separa a dos objetos en órbita cuando se cruzan: larga si pasan lejos, una chispa si casi se tocan.

## Decisiones (con Toni)
- Descartado: asteroides (el dato llega a cuentagotas), relieve de máquina en primer plano («parece la Estrella de la Muerte»), láminas abstractas («no parecen dos objetos») y rocas (el dato habla de satélites).
- Se ven los objetos reales, con variedad: catorce formas, elegidas por el nombre del catálogo (`director.js`, `tipo()`). «R/B» es un cuerpo de cohete, «DEB» un resto, «OBJECT» un bulto sin identificar.
- Muchos cruces a la vez: cada uno se queda 72 s, así que hay unos veinte en pantalla.
- A menos de 500 m, todo se apaga 6 s y queda solo esa pareja.
- Texto: la distancia, los nombres con su número NORAD y la hora. `?sala=0` lo quita.

## Qué es real y qué no
- Real: quién se cruza con quién, la hora, la distancia mínima y la velocidad, según la predicción de SOCRATES Plus. No es una medición en vivo.
- De la obra: las formas (interpretadas por tipo), sus tamaños, su orientación y su sitio en la imagen. La línea mide lo que dice el dato en el instante del cruce; después los cuerpos derivan despacio y crece un poco.
- Fuera los acoplados (menos de 0,05 km/s entre sí): una nave atracada en su estación no se cruza con ella.

## Cómo funciona
- `datos.js`: `near-miss-datos.yml` lee CelesTrak cada 8 h y publica las próximas 17 h en la rama `near-miss-datos`; web y app leen esa copia. La app, si falta, descarga CelesTrak una vez y guarda el fichero. CelesTrak pide una descarga por actualización y no insistir si algo falla: no cambiar la frecuencia.
- `director.js`: coloca cada pareja con puntos de superficie (`nube.js`) para que su distancia mínima sea la del dato. Todo sale del reloj: consola y salida dibujan lo mismo.
- `campo.js`: WebGL2; cada objeto es una fórmula (`formas.js`) trazada solo en su rectángulo de pantalla.
- `motor.js`: NM-3 0X56 · D3BR1S. Dron, coro y cortes de materia a 86 BPM en bucle; cada cruce rompe la atmósfera en su instante exacto. Tomas: `tools/audio/osc_stems.py`; película y Reel: `osc_peli.py`. La primera versión (92 BPM, más batería) se cambió a petición de Toni: más oscura, más glitch.
- Película y Reel: `tools/rueda.js`, con el mismo motor. Los 25 cruces del 22 dic, 108 s comprimidos en 15.

## Pendiente
- Probar los fps en una gráfica real (hasta ahora solo sin tarjeta) y en móvil.
- Una jornada entera en la app instalada.
- Escribir a CelesTrak para contarles el uso en sala.
