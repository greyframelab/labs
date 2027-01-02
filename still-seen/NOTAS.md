# VØID_LOOM · STILL SEEN — notas y estado (2 ene 2027, versión 1.2.0)

## Concepto
Una radiografía necesita luz detrás. La placa del animal está a oscuras y cada registro real enciende una lámina y un tubo que baja a tocar el hueso. Ámbar: vivo. Rojo: solo el instante en que se acaba. Después, verde si alguien dice haberlo visto y blanco frío si es un resto.

## El dato
- GBIF, API pública de registros, contados por año (28 dic 2026). La app repite la consulta una vez al día y solo la acepta si el total se parece al guardado; si no, sigue con lo guardado. Un registro nuevo entra en su año sin mover los tiempos, que son también los del sonido.
- Los registros sin año no salen: por eso la suma en pantalla es menor que el total de GBIF.
- Tigre de Tasmania: 159 registros posteriores a 1936. 151 son observaciones y es lo que se cuenta (`sightings`); los otros 8, restos. **Ninguna observación está confirmada.** Los 15 registros de «1599» son una fecha de relleno y quedan fuera.
- En los otros once, `records` son sobre todo ejemplares de museo y fósiles. El año es el del registro, que puede ser el de la recogida o el del hallazgo, no el de la muerte. En el dodo, el alca y la tortuga de Pinta hay además 3, 6 y 1 marcados como observación humana: seguramente mal etiquetados. Se cuentan como registros, sin más.
- Cero después: rana de Rabbs, quagga, ʻōʻō de Kauai y sapo dorado.
- Año final: el del último individuo conocido (`the last one dies`) o el de la última vez que se vio u oyó (`last seen`). El ʻōʻō sustituye al bucardo: GBIF devuelve para el bucardo los registros de toda la cabra montés viva.

## Qué es de la obra y qué no
- Reales: las especies, las fechas, y cuántos registros hay cada año.
- De la obra: las radiografías, la máquina, los colores, en qué sitio cae cada lámina, el ritmo (los años no duran lo mismo) y el sonido. En los años con más de 26 registros la tira los cuenta todos, pero solo se encienden 26 láminas (4 tubos por año en vida). La tira mide igual en los doce; hasta 14 registros por año la altura es proporcional y, a partir de ahí, crece en logaritmo para que quepan todos.
- **Anatomía.** El tigre está contrastado con el atlas del esqueleto del tilacino (Warburton y otros, 2019): 7 cervicales, 13 torácicas, 6 lumbares, 2 sacras, 22 caudales, fórmula dental; el largo de los huesos es aproximado. El cráneo está medido sobre la vista lateral de un ejemplar del Smithsonian (USNM; foto en Animal Diversity Web, usada solo como referencia); lo que no se ve desde fuera (senos, cornetes, raíces) sigue anatomía general. **Los otros once cráneos también están medidos, pero no todos sobre su propia especie:**
  - *De la especie:* quagga (University College London, Gentry 1975), foca monje del Caribe (USNM 100358, DigiMorph), dodo (Oxford), paloma migratoria (USNM 18520, Shufeldt 1914), alca gigante (Senckenberg, Frankfurt), vaca marina de Steller (Natural History Museum, Londres) y sapo dorado (TNHC 39447, DigiMorph).
  - *De un pariente cercano, a falta de una buena vista lateral:* cotorra de Carolina (Aratinga solstitialis, su pariente vivo más cercano), ʻōʻō de Kauai (Phainoptila melanoxantha, de la familia más próxima; el pico largo y curvo no está medido), tortuga de Pinta (Chelonoidis donfaustoi, UWZS 32700, otra tortuga de Galápagos; la mandíbula no está medida) y rana de Rabbs (Smilisca baudinii, KU 68183, otra hílida).
  - **Los cuerpos:** el sapo dorado está dibujado entero sobre la tomografía de un ejemplar real, en su misma postura. En la paloma, el largo de alas y patas sale de la lámina de Shufeldt. **Los otros nueve cuerpos siguen anatomía general y no están contrastados**, igual que lo que no se ve desde fuera de los cráneos. Si la pieza va a un museo de ciencias, hay que revisarlos.
  - Fuentes en `tools/craneos.py`. Las fotos y láminas son solo referencia: no salen en la obra.
- Todos se ven al mismo tamaño aproximado en la placa: no están a escala entre sí.

## Mecánica (versión 1.1)
Las piezas están modeladas como relieve (`tools/mecanica.py`): varilla roscada, tensores, tuercas, pinzas de dos mordazas, conectores, perfiles y jaula. La textura guarda hacia dónde mira cada punto y cuánto refleja; la luz la pone el motor: las caras reflejan la sala y los cantos reflejan la placa encendida que tienen detrás, así que el metal cambia de color con los datos. Los tubos son de vidrio con el gas dentro. La etiqueta grabada lleva el nombre científico de cada animal. Los huesos se tratan como tubos huecos: borde brillante y trabécula dentro.

## Sonido
Drones oscuros y glitch ambient, sin pulso (medido: periodicidad entre 0,05 y 0,16). Una pista por animal, con su tónica y su paleta: loops de tierra y pads de BLIND SPOT, pads de Surge XT del banco de DAEMON y síntesis propia. Lo que suena después de la muerte es el sonido del animal vivo, estirado y roto por los registros. Los cuatro sin registros se quedan casi en silencio.

## Pendiente
- Probar en una gráfica real: solo se ha probado con renderizado por software. Baja sola de resolución si no llega.
- Escuchar las doce pistas en sala: están medidas, no escuchadas.
- El nombre es provisional.
- Hay destellos: aviso en la entrada.
