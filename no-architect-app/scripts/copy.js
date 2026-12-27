// Copia no-architect/ (la versión web) dentro de la app: www/ es lo que se empaqueta.
'use strict';
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', '..', 'no-architect');
const DST = path.join(__dirname, '..', 'www');
fs.rmSync(DST, { recursive: true, force: true });
fs.cpSync(SRC, DST, { recursive: true, filter: (p) => !path.basename(p).startsWith('.') && !/(README|NOTAS)\.md$/.test(p) && !p.includes(path.sep + 'tools') && !p.endsWith(path.sep + 'panel') && !p.includes(path.sep + 'panel' + path.sep) && !/(pelicula)\.html$/.test(p) });
let n = 0; (function count(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? count(p) : n++; } })(DST);
console.log('no-architect/ → www/ ·', n, 'archivos');
