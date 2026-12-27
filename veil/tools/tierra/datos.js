// Prepara land.json y cit.json para tierra.py. Antes: npm i world-atlas topojson-client all-the-cities
const t=require('topojson-client'),w=require('world-atlas/land-50m.json'),fs=require('fs');
const g=t.feature(w,w.objects.land);const P=[];for(const f of (g.features||[g])){const q=f.geometry||f;(q.type==='Polygon'?[q.coordinates]:q.coordinates).forEach(p=>P.push(p));}
fs.writeFileSync('land.json',JSON.stringify(P));
fs.writeFileSync('cit.json',JSON.stringify(require('all-the-cities').map(c=>[c.loc.coordinates[0],c.loc.coordinates[1],c.population])));
