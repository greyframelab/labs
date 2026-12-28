#!/bin/bash
# Monta site/: el instrumento tal como se grabó en el Reel (commit c2bfc3b) con los cambios de grabación.
set -e
cd "$(dirname "$0")"; R=$(git rev-parse --show-toplevel); rm -rf site; mkdir site
git -C "$R" archive c2bfc3b blind-spot | tar -x -C site --strip-components=1 --exclude='*/tools*'
patch -s -d site -p1 < instrumento.patch; cp rec.js site/
echo "site/ listo"
