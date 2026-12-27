#!/bin/bash
# Monta site/: el instrumento tal como se grabó en el Reel (commit 5b95f53) con los cambios de grabación.
set -e
cd "$(dirname "$0")"; R=$(git rev-parse --show-toplevel); rm -rf site; mkdir site
git -C "$R" archive 5b95f53 blind-spot | tar -x -C site --strip-components=1 --exclude='*/tools*'
patch -s -d site -p1 < instrumento.patch; cp rec.js site/
echo "site/ listo"
