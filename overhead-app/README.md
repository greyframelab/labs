# VØID_LOOM · OVERHEAD · app de escritorio
App para Windows y Mac de [OVERHEAD](../overhead/README.md): los satélites reales que pasan ahora mismo sobre la sala, y de quién son.

- **Consola** en la pantalla principal y **SALIDA** sola, a pantalla completa, en el proyector.
- **Necesita internet** para el dato real (órbitas de CelesTrak y su catálogo de dueños). Pasa por un puente interno (`overhead://celestrak/`), sin bloqueos de CORS. Si CelesTrak no responde, prueba su espejo público en GitHub; sin red, la pieza sigue con la instantánea que va dentro (MEMORIA) y la consola lo dice.
- **Modo instalación** (menú Overhead): arranca sola, abre la salida en el proyector y no se cierra con Escape.
- La ubicación de la sala (latitud y longitud) se cambia en la consola y se recuerda.

Se genera sola con GitHub Actions al cambiar `overhead/` u `overhead-app/` en main, y queda en la release `overhead-app-latest`.
