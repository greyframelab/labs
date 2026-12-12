// Copia static/ (la versión web) dentro de la app, y el banco de sonidos de DAEMON en www/bank: www/ es lo que se empaqueta.
'use strict';
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', '..', 'static');
const BANK = path.join(__dirname, '..', '..', 'daemon', 'bank');
const DST = path.join(__dirname, '..', 'www');
fs.rmSync(DST, { recursive: true, force: true });
fs.cpSync(SRC, DST, { recursive: true, filter: (p) => !path.basename(p).startsWith('.') && !/(README|NOTAS|CARTELA)\.md$/.test(p) && !p.includes(path.sep + 'tools') });
fs.cpSync(BANK, path.join(DST, 'bank'), { recursive: true });
let n = 0; (function count(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? count(p) : n++; } })(DST);
console.log('static/ + daemon/bank → www/ ·', n, 'archivos');
