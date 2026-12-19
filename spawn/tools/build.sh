#!/usr/bin/env bash
# VØID_LOOM · SPAWN — empaqueta src/sala.js (three.js 0.187.0 incluido) en spawn.js, que es lo que cargan la web y la app.
# Uso: bash spawn/tools/build.sh   (desde la raíz del repo)
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d)
(cd "$TMP" && npm init -y >/dev/null && npm install --no-save three@0.187.0 esbuild@0.24.2 >/dev/null)
"$TMP/node_modules/.bin/esbuild" src/sala.js --bundle --format=esm --target=es2022 --minify \
  --alias:three/addons="$TMP/node_modules/three/examples/jsm" --alias:three="$TMP/node_modules/three" --outfile=spawn.js
rm -rf "$TMP"
echo "spawn.js listo"
