# VØID_LOOM · FALLING APART 02 · PANOPTICON · estado (27 dic 2026)

Una prisión circular alrededor de una torre que lo ve todo, y que se deshace. Cada 3 segundos, un número público al azar (drand) decide cómo. Obra en tiempo real: carpeta `panopticon/` del repo `greyframelab/labs`, app en `panopticon-app/`.

- Página: https://greyframelab.github.io/labs/void-loom/obras/panopticon/
- App: release `panopticon-app-latest`, versión 1.0.0 (Windows y Mac), publicada el 24 dic

## PRs
| PR | Qué | Estado |
|---|---|---|
| #270 | Obra, app y web | Mergeada 24 dic |
| #271 | Portada nueva en la web y sitio en el centro del listado | Mergeada 24 dic |
| #272 | PANOPTICON delante de VEIL | Mergeada 24 dic |

No hay PRs de PANOPTICON abiertas ni commits sin fusionar.

## Decisiones
- **Concepto:** lo que se deshace es una máquina de vigilar. En el sitio de la torre hay una cabeza.
- **Abstracción:** el objeto casi no se tiene que reconocer (refs de mmnksr). Después, a petición de Toni, mucha más abstracción, deconstrucción y geometría.
- **Cómo se rompe:** se rompe el espacio, no solo el edificio. El cilindro se desenrolla, se tuerce o se vuelve del revés, y el cuadro se parte en planos con otra perspectiva.
- **Luz:** sale de la torre como una mirada que barre. Paleta térmica: rojo, ámbar y blanco.
- **Edificio:** modelo propio, 3.859 piezas en 438 bloques.
- **Cabeza:** ICT-FaceKit, licencia MIT; hay que citarlo.
- **Sonido:** hierro en directo, raíz Fa, breaks a 160. Más pro que la primera versión.
- **Formato:** cuadro vertical 4:5 y tira LED con el código en directo. Ningún compás se repite (390 de 390 distintos en la prueba).
- **Cierre del Reel:** siete cerrojos, uno por anillo, y un portón. Es solo de esta obra.
- **Portada web:** la prisión desde arriba, que se lee como un ojo y como una máscara (compás 62.16).
- **Orden en la web:** delante de VEIL. Hoy es la 14 de 25, porque han entrado obras nuevas.

## Descartado
- Primera versión, con el edificio demasiado literal.
- La línea blanca que dividía el cuadro: fuera de estilo.
- Luz roja, blanca y azul: parecía una bandera.
- Portada anterior de la web: poco sugerente.

## Entregado
- `panopticon-reel.mp4`: 1080×1920, 30 fps, 26,5 s, −14,0 LUFS, pico −2,1 dB. Con su caption.
- `panopticon-prueba-movimiento.mp4`, `panopticon-frame-validacion.jpg` y `panopticon-planos.jpg`.
- App 1.0.0: instalador y portable de Windows, y `.dmg` para Mac arm64 y x64.

## Pendiente
- [ ] **Toni:** abrir la app en el portátil, pulsar `D` y mirar los fps y si pone «EN VIVO». Ni los fps en gráfica integrada ni el dato en directo están probados.
- [ ] **Toni:** decidir si se actualiza la skill `void-loom-falling-apart`. Pide reconocer el objeto en un segundo, y esta obra hace lo contrario.
- [ ] **Toni:** decidir si se pide permiso para usar el escaneo de la cárcel de Picón. No hace falta para la obra.
- [ ] Publicar el Reel (por confirmar si ya lo está).

## Para retomar
- Partir de `main`. Las ramas `panopticon`, `panopticon-portada` y `panopticon-orden` ya están fusionadas y siguen en GitHub.
- Leer `panopticon/README.md`. Para otro Reel: `panopticon/tools/grabar/README.md`.
- Verla sin red: `?archivo`. Que arranque sola: `?auto`. Ir a un momento: `?t=`.
- Aviso obligatorio en sala: destellos y cambios bruscos de luz.
- **Próximo paso:** los fps en el portátil. Si va justa, se aligera la obra y sale la app 1.0.1.
