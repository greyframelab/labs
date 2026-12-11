# VØID_LOOM · PATHOGEN · app de escritorio

La pieza `pathogen/` empaquetada para Windows y Mac (Electron).

- **URLhaus, en directo**: la app pregunta cada minuto a URLhaus (abuse.ch) por las URLs de malware más recientes (`/v1/urls/recent/limit/100/`). La pieza las recoge por el puente `pathogen://api/recent` (solo lectura, solo esa dirección).
- **Auth-Key**: abuse.ch pide una clave personal y gratuita (auth.abuse.ch → API ACCESS). Se pega una vez en la consola (*AUTH-KEY DE ABUSE.CH*); la app la guarda **cifrada solo en este ordenador** (`safeStorage`) y la usa solo para esa petición. Nunca está en la pieza, en la web ni en el repositorio. Menú Pathogen → *Borrar la Auth-Key de este ordenador*.
- Sin clave, la consola lo dice en rojo (FALTA LA AUTH-KEY). Sin red, la pieza sigue con lo último que leyó y lo dice.
- **Consola** en la pantalla principal (vista previa en calidad BAJA) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA necesita gráfica dedicada; MEDIA; BAJA).
- **Pantalla de carga**: el cuerpo, la fuente, las heridas y los haces, con su estado.
- **Modo instalación** (menú Pathogen): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/pathogen-app.yml`) al cambiar `pathogen/` o `pathogen-app/` en main; los ejecutables quedan en la release `pathogen-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
