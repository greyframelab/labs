# VØID_LOOM · añadir una obra nueva a la web

Regla: **cada proyecto nuevo de VØID_LOOM entra en la web en la misma PR que la pieza.** Nadie tiene que pedirlo.

## Dónde va según su estado

| Estado | Dónde |
|---|---|
| Idea o pieza en proceso (sin app ni release) | No entra en la web. Solo se muestran obras terminadas. |
| Instalación terminada (pieza en vivo + app + release) | `WORKS`, `ROOM`, `INSTALL`, `ACTOF`, `GAL` y `RELEASES` en `data.js` → índice *Instalaciones* + página propia en `obras/<id>/`. |
| Pieza de la serie LIVE (loop de motion) | `SERIES` en `data.js` → *Archivo*. |
| Pieza solo de audio | MP3 a 192 kbps en `audio/<id>.mp3` + entrada en `AUDIO` de `data.js` (forma de onda precalculada: 180 valores) → sección *Audio*. |

## Pasos para una instalación terminada

1. **Fotogramas.** Saca 3 fotogramas sin texto de pantalla, con la herramienta de render de la propia pieza (`pelicula.html`, `render.html`, `tools/…`). Guárdalos a 1600×900 en JPG (calidad 80) como `img/<id>.jpg`, `img/<id>-2.jpg` e `img/<id>-3.jpg`. El primero es la portada.
2. **`data.js`**, todo en inglés y español:
   - `WORKS['<id>']`:
     - `t`: título.
     - `acc`: acento de la pieza.
     - `img`, `open`, `rel`, `src` y `live`.
     - `imgV` (opcional): imagen vertical propia para la cabecera en móvil, 1296×2304, con lo importante en el tercio superior.
     - `kind`, `line`, `score`, `txt` (3 párrafos), `q` (una frase) y `spec`.
   - `ROOM['<id>']`: lo que ves, lo que vives, sonido, físico, digital y solo aquí. Habla de la experiencia del público, no del software.
   - Añade el id:
     - en `INSTALL`, justo después de `PRIMERA` (`UNHANDLED` va siempre la primera, decisión de Toni, 1 ene 2027);
     - en `ACTOF`;
     - en `GAL`, con el número de fotogramas;
     - en `RELEASES`, con la fecha de la release `<id>-app-latest`.
3. **Página de la obra:** `node void-loom/tools/obras.js`. Genera `obras/<id>/index.html` y comprueba que no falte ningún texto, imagen o release. Si falta algo, lo lista y sale con error.
4. **Citas y portada de la home**: si la frase `q` es fuerte, añade el id a `QIDS` en `index.html`. **Toda obra nueva entra en `REEL`** (la portada) y sale la más antigua; se quedan siempre 12. Lleva su centro de interés `[x, y]` (0–1), que decide el recorte, y un sufijo (`'-2'`) si conviene otra de sus imágenes: la portada (`hero.js`) la muestra sobre el nombre y la funde con la siguiente. Solo imágenes sin textos ni interfaz, con un motivo claro que se lea en la mitad superior.
5. **Revisión:** abre la home y la página de la obra, en EN y ES, en escritorio y en móvil.

## Criterios (los del artista)

- VØID_LOOM es *an audiovisual art practice exploring the relationship between live data, generative systems and physical space*.
- La obra y el instrumento van separados: la consola, la app y el código van solo en el bloque *Instrumento*.
- Sin datos personales: ni ubicación, ni idiomas, ni ficha personal. La pintura, en segundo plano.
- Nombres de pieza en inglés.

## Clips de los instrumentos

Cada instrumento terminado lleva un clip en *Audio*: el propio motor tocando solo, de 60 a 90 s. Se graba con `node void-loom/tools/clip.js <pieza> <segundos> <semilla> salida.wav`, se corta en compás y se deja a −14 LUFS. En `AUDIO`, `by:'<id>'` en lugar de `key`: muestra el nombre del instrumento y enlaza a su página.

## Nombres de las piezas de audio

Código + tempo en hexadecimal + palabra cifrada, separados por `·`: `VX-R 0X6C · BR3ACH` (0x6C = 108 BPM). Solo caracteres que tiene la matriz de la web: letras, números, espacio, `-`, `_` y `·` (nada de `/` ni `.`).

## Caché

Al cambiar `data.js`, `site.js`, `obra.js` o `site.css`, sube la versión `?v=` en `index.html` y en `tools/obra-plantilla.html` (y regenera con `node void-loom/tools/obras.js`). Si no, los móviles pueden seguir con el `data.js` antiguo.
