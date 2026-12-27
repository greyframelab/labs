# OUT OF TRUE · estado (27 dic 2026, noche)

Instrumento IDM tocable de VØID_LOOM. Dos láminas de líneas, una doblada: donde coinciden hay luz y un golpe. Versión actual: **1.1.3**. Vive en `out-of-true/` y `out-of-true-app/` del repo greyframelab/labs.

- Instrumento: https://greyframelab.github.io/labs/out-of-true/
- Página de la obra: https://greyframelab.github.io/labs/void-loom/obras/out-of-true/
- Apps: https://github.com/greyframelab/labs/releases/tag/out-of-true-app-latest
- Prototipo: https://claude.ai/artifact/TJ5HWsTP5wkt1rezycNyDP

## PRs
| PR | Qué | Estado |
|---|---|---|
| #296 | Instrumento, app y web (1.0) | Mergeada |
| #297 | 1.1: imagen, sonido, todos los controles y sonido por voz | Mergeada |
| #298 | 1.1.1: portada con HALL y LIVE en móvil | Mergeada |
| #299 | 1.1.2: LIVE engancha, optimizada para sala, HALL por defecto | Mergeada |
| #300 | Textos legibles sobre la portada de cada obra | Cerrada; va dentro de la #301 |
| #301 | 1.1.3: WHEEL, estelas, cámara, mezcla; cabecera de la web con 13 obras | Mergeada |

No queda ningún cambio de OUT OF TRUE sin mergear.

## Decisiones
**La pieza**
- **Nombre:** OUT OF TRUE. NEITHER, el provisional, no convencía.
- **Escenas:** HALL, PLANE, WHEEL, AIR y ARRAY. HALL va la primera y es la de arranque, también detrás de START.
- **Es un instrumento de museo:** tiene que ir fluida y aguantar encendida.

**Controles**
- Claros, todos a la vista y sin ocultarse solos. Solo desaparecen con HIDE o la tecla H.
- Sin fondos negros detrás de los textos: una sombra suave en toda la pantalla.
- En el móvil, LIVE abre las voces solas. Un toque en la imagen recupera los controles tras HIDE.

**LIVE**
- Tiene que enganchar al oyente: frases de ocho compases, más energía cuanto más se toca y cámara que cambia con la música.
- Se puede cambiar el sonido de cada voz: lista, MAKE NEW, SURPRISE ME y cinco mandos (LEVEL, TONE, PITCH, LENGTH, SPACE). DRONE solo tiene LEVEL y TONE.
- Lo que se elige se conserva con NEXT y NEW BEAT.

**Sonido**
- IDM experimental con el azar de HOTPLUG y BLIND SPOT, pero sin volverse loco: una sola ráfaga cada vez.
- Referencia de mezcla: C0MB (seco, oscuro, bombo clavado, bajo FM con deslizamiento).

**Web**
- Imagen principal de la pieza: el pasillo de HALL.
- Cabecera de la home: THE LISTENER, BLIND SPOT, EVENT HORIZON, SPAWN, OUT OF TRUE, NO ARCHITECT, HOTPLUG, ALL CLEAR, WAS, STATIC FLOOR, PATHOGEN, ROSTRO, SEVER.
- En Instalaciones, THE LISTENER va la segunda y SPAWN la quinta.

## Descartado
- Moiré regular con ritmo euclidiano: no tenía «el random IDM».
- TOTEM, el cilindro («es raro»), y el túnel.
- SLABS, los bloques: no acababan de gustar.
- El rótulo «YOUR HAND»: no se entendía. Ahora es un punto rojo.
- La interfaz recortada y la que se escondía sola.

## Entregado
- Web e instrumento, versión 1.1.3.
- Apps 1.1.3: Windows (instalador y portable) y Mac (Apple Silicon e Intel).
- Tres fotos de la pieza para la web, 1600×900: HALL, ARRAY y WHEEL.

## Comprobado (sin tarjeta gráfica)
- Ráfagas que se pisan: 0.
- WHEEL: 17 de 17 anillos acertados al tocar.
- Sonidos en memoria: de 131 a 69 MB en la 1.1.2.
- La memoria no crece en unas 3,5 h de partitura simulada (1.1.2; sin repetir desde las estelas de la 1.1.3).
- Se recupera si la gráfica pierde el contexto o tras una pausa larga.
- Volumen: −14,8 y −13,5 LUFS en dos composiciones.

## Pendiente
- [ ] **Toni:** confirmar en su ordenador que ARRAY ya no sale en blanco y que WHEEL y ARRAY van fluidas.
- [ ] **Toni:** valorar de oído la mezcla de la 1.1.3.
- [ ] **Toni:** decidir si el prototipo sigue público. En la última actualización lo estaba.
- [ ] Probar la DDJ-200 física; solo se ha probado con mensajes simulados.
- [ ] Dejarla varios días encendida en el equipo real de sala.
- [ ] Reel 9:16 con cierre propio. Anotado, sin pedir todavía.

De la web, en otra conversación: la PR #303, que quita la sección En desarrollo, sigue abierta.

## Para retomar
- Partir de `main` actualizado con una rama nueva. Las notas técnicas están en `out-of-true/NOTAS.md`.
- Medir sonido, desde `out-of-true/`: `python3 tools/off.py 60 5 21`. Recalcular niveles: `python3 tools/trim.py`.
- `?sala` arranca sin interfaz. `?seed=N` parte de la misma composición.
- Si cambian `data.js`, `site.js`, `obra.js` o `site.css`: subir `?v=` y lanzar `node void-loom/tools/obras.js`.
- **Próximo paso:** la prueba de Toni en su ordenador. Si hay saltos, aligerar primero las estelas.
