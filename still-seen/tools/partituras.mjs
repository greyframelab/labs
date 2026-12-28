// saca la partitura de cada animal a un json para sonido.py: node partituras.mjs salida.json
import {ANIMALES} from '../animales.js';import {partitura} from '../partitura.js';import fs from 'fs';
const o={};for(const a of ANIMALES){const p=partitura(a);o[a.id]={dur:p.dur,muere:p.muere,ini:p.ini,fin:p.fin,tp:p.primero?p.tp:0,pico:p.pico?p.T[p.pico]:0,g:p.G.map(g=>({t:g.t,j:g.j,n:g.n,v:g.v}))};}fs.writeFileSync(process.argv[2],JSON.stringify(o));
