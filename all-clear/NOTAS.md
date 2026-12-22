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
- `motor.js`: una sirena por región (dos coronas 5:6) + bucles a 110 BPM hechos con `tools/audio/stems.py`.

## Pendiente
- Que lo vea alguien ucraniano antes de exponerla.
- Escribir a los responsables de las fuentes para contarles el uso en sala.
- Una jornada entera en la app instalada y fps de la SALIDA en el PC de sala.
