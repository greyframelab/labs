# OVERHEAD · notas de trabajo (28 nov 2026)

## v7.1 (29 dic 2026): la Tierra entera, una vez por vuelta
Toni preguntó si había planos con la Tierra entera; no los había. Va uno solo, en EL DUEÑO (`lejos()` en `hojas.js`), y vio el vídeo antes del merge.
- La cámara no gira: el corte esconde el cambio, se aleja mirando al suelo y al volver levanta la vista al llegar a la sala.
- El punto final está siempre en el lado de noche, con el borde de luz a la vista, sea la hora que sea.
- Fuera, las láminas de SpaceX se deshacen en red: el cristal tapaba la Tierra y parecía un abanico.
- Las láminas que pasan del tope se funden; antes desaparecían de golpe.
- Cerca de la sala siempre es de noche; el día real de la Tierra aparece con la distancia (`Udia`). Sin eso, de día el suelo saltaba de azul a negro al aterrizar.
- Por la mañana en Barcelona, la noche real está en América: es lo que se ve encendido.
- Es el tramo más pesado para la gráfica (hasta 18 láminas).

## v7 (29 dic 2026): el cielo en láminas
Toni pidió subirla mucho de nivel. Lo de abajo (vigilia, planos, sonido en vivo) es de la v6 y queda como historia.
- **Punto de vista:** desde la sala, mirando hacia arriba. La vista desde fuera (bola con órbitas) se descartó: parecía visualización científica y se acercaba a VEIL.
- **Láminas (`hojas.js`):** planos orbitales reales, agrupados por dueño, inclinación, nodo y altura. Cristal con refracción (copia de la escena a ¼ y 1/16), canto, juntas entre satélites y tubos detrás. Se ven unas 9–14 a la vez.
- **Apertura:** al probarla, Toni preguntó qué eran las bandas. Por eso una máquina corta la primera lámina delante de ti y las demás entran después: la imagen explica la regla, sin rótulos.
- **Vueltas de 100 s:** `vuelta()` puntúa 24 direcciones del cielo real y elige entre las mejores, para que no se repita el encuadre.
- **Tiempo real a velocidad real.** La prueba previa iba a ×12.
- **Rendimiento:** `ritmo-gpu.js` en la salida; si baja de resolución o cae a 30 fps, quedan 9 láminas (`alivio`). **Sin medir en una gráfica real.**
- **Pendiente:** fps en la gráfica de Toni y en el PC de sala, validar la música de oído, Reel nuevo, icono propio.

## Decisiones
- **Nombre:** OVERHEAD (antes CÉNIT). Desde ahora, las piezas van con nombre en inglés.
- **Concepto:** el cielo convertido en techo. Se va de una máquina a todas, y de todas a un solo dueño.
- **Estructura:** cinco movimientos.
  - I EL OBJETO: un Starlink real a 10 m.
  - II LA CUENTA: la cuenta real de máquinas.
  - III LA ÓRBITA: larga exposición mirando al sol en el limbo.
  - IV EL DUEÑO: color por dueño; se apaga todo lo que no es de SpaceX.
  - V ECO.
- **Dato en directo:**
  - Cada vuelta elige el Starlink iluminado más cercano al cénit de la sala.
  - Órbitas de CelesTrak, con su espejo y MEMORIA como respaldo; dueños del SATCAT.
  - Se relee cada 6 h.
- **Color por dueño** (decidido por Toni): SpaceX hielo, OneWeb ámbar, Amazon verde, China rojo, Rusia violeta, militar de EE. UU. magenta, Europa cian y el resto gris.
- **Efectos elegidos por Toni:** sol en el limbo, luces de las ciudades, estelas y bokeh, y trenes de lanzamiento (los recién lanzados brillan más y llevan la estela más larga).
- **Audio:** dark ambient tipo Tineidae, lento y muy detallado. No es groove IDM. Silencio real de 68 a 70 s y un único golpe a los 70 s.

## 29 nov · v5 (feedback: audio límite, más dark y drones, más FX, más nivel visual)
- **Audio v2:**
  - Doce capas: sub con ducking, cinta resonante con chorus, espectro que camina, granos congelados, placas.
  - Efectos: escalera de Shepard, reversos antes de cada corte y dopplers de la cuenta.
  - Momentos: tensión en anillo, ruptura con cola congelada y eco con lloro de cinta.
  - La sala usa la misma base (`sonido/fondo.m4a`) más los dopplers en directo.
- **Imagen:**
  - Cielo: Vía Láctea real en su plano galáctico, con polvo, y 160.000 estrellas débiles.
  - Atmósfera: capa de airglow nocturno.
  - Lente: destello anamórfico, fantasmas, más aberración cromática y bokeh enfocando al elegido en LA CUENTA.
  - Planos: la jaula más cerca, con el anillo geoestacionario cruzando el encuadre.

## 29 nov · VIGILIA (feedback: "parece un loop infinito del mismo vídeo")
- La pieza de sala deja de ser una película de 94 s en bucle. Es una vigilia continua (`director.js`) más momentos disparados por el dato:
  - EL OBJETO: el mejor paso por encima de 70° de cada 5 min.
  - LA CUENTA: a los :20 y :40 de cada hora.
  - EL DUEÑO: en punto.
- Los planos de vigilia (CERCA, ESCOLTA, CÉNIT y HORIZONTE) cambian cada 40 s y se generan de la máquina y la hora.
- El sonido es continuo y sintetizado en directo (`motor.js` + `partitura.js`). Ya no hay `sonido/fondo.m4a`.
- Se valida con `escucha.html`: mismo motor, sin tiempo real.

## Descartado
- **Tondo cenital con rayas de luz:** parecía un gráfico.
- **Cielo desde el suelo con rayas:** "metal rayado".
- **Cortes negros que borran el cielo:** no llegó a probarse.
- **RAYO:** espectáculo sin reflexión digital.
- **Vuelo con groove IDM:** el concepto no se entendía y faltaba el objeto satélite.

## Pendiente
- [ ] Toni: validar el clip v4 y probar la app en la sala con internet.
  - En la consola tiene que salir ÓRBITAS = CELESTRAK, no ESPEJO ni MEMORIA.
- [ ] Rendimiento en el PC de sala: la propagación de unos 12.000 satélites va a 4 Hz con extrapolación, y el plano del objeto lleva sombras.
- [ ] Icono propio de la app (ahora lleva el de THE LISTENER).
- [ ] Reel 9:16.
- [ ] Siguiente pieza: WITHDRAWN (rutas de internet en directo, RIPE RIS Live).

## 29 nov · GLOSAS y planos oscuros
- glosas.js: cada texto suma una frase crítica/poética que sale de un dato real (edad, vueltas, velocidad, hermanos, sombra, noche en la sala). Seis cierres distintos para DUEÑO, uno por hora.
- CERCA gira alrededor del reflejo del sol (el brillo barre las células); si la máquina entra en sombra en el tramo, el director elige CENIT u HORIZONTE. Luz de Tierra en los planos cercanos.
- datos.js: si el espejo trae casi solo Starlink, se completa con la MEMORIA para que la proporción de dueños sea verdad.
- VIGILIA suma el plano GLOBAL (2 de cada 8 tramos): la jaula entera desde 11.000–52.000 km con cada máquina en el color de su dueño, sin apagar a nadie (eso queda para la hora en punto).
