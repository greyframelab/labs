# VØID_LOOM · ALL CLEAR — notas y estado (22 dic 2026)

## Concepto
La señal que da nombre a la obra es la que anuncia el final. La sala la espera. Mientras quede una región de Ucrania en alerta aérea, el cuerpo arde.

## Decisiones (con Toni)
- Abstracta, sin persona: una esfera de bocinas de sirena, laca negra, un solo acento rojo.
- Texto mínimo pero grande: el nombre de la región y desde cuándo. Sin él no se entiende la obra; `?sala=0` lo quita.
- Son 27 regiones: 24 óblast, Crimea, Kyiv y Sevastopol. Los primeros bocetos y el vídeo del 22 dic decían 26 porque la primera fuente omite Crimea: no usarlos.
- Se dice «under alert», no «siren sounding»: en las zonas ocupadas la alerta figura en el sistema ucraniano, no significa que suene una sirena en la calle.
- Sin señal NO es «all clear»: la sala aguanta lo último y lo dice. El final solo se acepta si lo confirman dos fuentes independientes.
- Los ensayos desde la consola salen rotulados «REHEARSAL».

## Cómo funciona
- `regiones.js`: las 27, de oeste a este. `datos.js`: tres fuentes en orden; una región cuenta desde que lo hace el primero de sus distritos (los avisos sueltos de municipio no).
- La app lee cada 15 s por su puente. La web no puede (CORS): `.github/workflows/all-clear-datos.yml` publica una lectura cada 5 min en la rama `all-clear-datos`. La sala enseña «LIVE» o «READ AT hh:mm KYIV».
- `director.js`: ANCHO, CERCA, SALTA, CALLA, CLEAR, siempre en compás. `vueltas()` es la curva del rotor: la usan la luz y el sonido.
- `cuerpo.js`: WebGL2; haces a 1/3 de resolución con humo leído de una textura 3D; profundidad primero para no pintar dos veces.
- `motor.js`: una sirena por región (dos coronas 5:6) y nada más (23 dic, a petición de Toni: fuera ritmo, clics, bajo y dron). La que salta suena cerca y se va alejando. Los bucles de `audio/` y `tools/audio/stems.py` ya no se usan.

- `pelicula.html` + `tools/audio/reel.py`: Reel 9:16 determinista (35 s) de la noche del 22 dic, con las 27 regiones.

## Comprobado (22 dic 2026)
- Fuentes: vadimklimenko.com, siren.pp.ua y ubilling.net.ua responden sin clave; ninguna deja leerla desde otra página (CORS), probado desde el Chrome de Toni.
- Gráfica integrada de Toni (AMD Radeon 0x1506) a 1080p: 21–31 ms por fotograma con 19 regiones encendidas (30 fps estables); a 918p, 14–22 ms. La primera versión tardaba 50–74 ms.
- Sonido: renderizado fuera de línea 90 s con 3, 5, 19 y 0 regiones: sin cortes, y silencio total al llegar a cero.

- Móvil (23 dic): en el teléfono de Toni no cargaba. El shader del cuerpo usaba 411 bloques de uniforms y WebGL2 solo garantiza 224; empaquetados, 155. Consola en vertical.

- Fechas (23 dic): Luhansk sale sin fecha porque las fuentes no coinciden (4 abr 2022 en vadimklimenko.com, 1 nov 2026 en siren.pp.ua). Horas de la noche del 22 contadas desde el primer distrito en alerta: Dnipro 16:36, Sumy 22:00, Chernihiv 22:04 (ubilling.net.ua daba la de otro distrito).

## Pendiente
- Que lo vea alguien ucraniano antes de exponerla.
- Escribir a los responsables de las fuentes para contarles el uso en sala.
- Una jornada entera en la app instalada y fps de la SALIDA en el PC de sala.
