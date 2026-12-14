# greyframelab/labs · instrucciones para Claude

## Web de VØID_LOOM (`void-loom/`)

Cada proyecto nuevo de VØID_LOOM se añade a la web **en la misma PR que la pieza, sin esperar a que se pida**:

- Si es una idea o está en proceso, entra en *En desarrollo* (`NEXT` en `void-loom/data.js`).
- Si es una instalación terminada (pieza + app + release), entra en el índice *Instalaciones* con su página propia en `void-loom/obras/<id>/`. Se genera con `node void-loom/tools/obras.js`.
- Si es una pieza de la serie LIVE, entra en *Archivo* (`SERIES`).
- Si es una pieza solo de audio (p. ej. hecha con una skill `ref-…`), entra en *Audio* (`AUDIO` + MP3 en `void-loom/audio/`), con nombre cifrado.
- Cada vez que cambien `data.js`, `site.js`, `obra.js` o `site.css`, sube la versión `?v=` de `index.html` y de `tools/obra-plantilla.html`.

**Excepción:** SEVER (`sever/`, `sever-app/`) es un producto y no va en la web de VØID_LOOM (está en `NO_WEB` de `tools/obras.js`).

El procedimiento completo y los criterios están en `void-loom/NUEVA_OBRA.md`. Si una pieza cambia de nombre, de estado o de release, la web se actualiza en la misma PR.
