# greyframelab/labs · instrucciones para Claude

## Web de VØID_LOOM (`void-loom/`)

Cada proyecto nuevo de VØID_LOOM se añade a la web **en la misma PR que la pieza, sin esperar a que se pida**:

- Si es una idea o está en proceso, entra en *En desarrollo* (`NEXT` en `void-loom/data.js`).
- Si es una instalación terminada (pieza + app + release), entra en el índice *Instalaciones* con su página propia en `void-loom/obras/<id>/`. Se genera con `node void-loom/tools/obras.js`.
- Si es una pieza de la serie LIVE, entra en *Archivo* (`SERIES`).

El procedimiento completo y los criterios están en `void-loom/NUEVA_OBRA.md`. Si una pieza cambia de nombre, de estado o de release, la web se actualiza en la misma PR.
