// VØID_LOOM · web — genera una página por obra (obras/<id>/index.html) desde data.js y comprueba que no falte nada.
// Uso, desde la raíz del repo:  node void-loom/tools/obras.js
const fs=require('fs'), path=require('path'), vm=require('vm');
const ROOT=path.join(__dirname,'..');
const ctx={window:{}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,'data.js'),'utf8')+';this.D={WORKS,ROOM,GAL,ALL,INSTALL,ACTOF,RELEASES};',ctx);
const {WORKS,ROOM,GAL,ALL,ACTOF,RELEASES}=ctx.D;
const tpl=fs.readFileSync(path.join(__dirname,'obra-plantilla.html'),'utf8');
const escA=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
let errs=[];
for(const id of ALL){
  const w=WORKS[id];
  if(!w){ errs.push(`${id}: falta en WORKS`); continue; }
  for(const l of ['en','es']){ const L=w[l]; if(!L) { errs.push(`${id}: falta el idioma ${l}`); continue; }
    for(const k of ['kind','line','score','txt','q','spec']) if(!L[k]) errs.push(`${id}.${l}: falta ${k}`); }
  if(!ROOM[id]||!ROOM[id].en||!ROOM[id].es) errs.push(`${id}: falta su bloque EN LA SALA (ROOM)`);
  if(!ACTOF[id]) errs.push(`${id}: falta su acto en ACTOF`);
  if(!RELEASES.some(r=>r[1]===id)) errs.push(`${id}: falta su línea en RELEASES`);
  const n=GAL[id]||1;
  for(let i=0;i<n;i++){ const f=path.join(ROOT,'img',`${id}${i?'-'+(i+1):''}.jpg`); if(!fs.existsSync(f)) errs.push(`${id}: falta la imagen ${path.relative(ROOT,f)}`); }
  const dir=path.join(ROOT,'obras',id); fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),tpl.split('@@ID@@').join(id).split('@@T@@').join(w.t).split('@@D@@').join(escA(w.en.line)));
}
// productos que no van en la web de artista (decisión de Toni, 14 dic 2026)
const NO_WEB=['sever'];
// cada app de escritorio del repo (.github/workflows/<x>-app.yml) tiene que tener su obra en la web
const WF=path.join(ROOT,'..','.github','workflows');
if(fs.existsSync(WF)) for(const f of fs.readdirSync(WF)){ const m=f.match(/^(.+)-app\.ya?ml$/); if(!m) continue;
  if(NO_WEB.includes(m[1])) continue;
  const tag=`${m[1]}-app-latest`; if(!Object.values(WORKS).some(w=>w.rel===tag)) errs.push(`la app ${tag} (${f}) no está en la web: añade la obra (void-loom/NUEVA_OBRA.md)`); }
// páginas de obras que ya no están en ALL
for(const d of fs.readdirSync(path.join(ROOT,'obras'))) if(!ALL.includes(d)) errs.push(`obras/${d}/ sobra: no está en ALL`);
if(errs.length){ console.error('Revisar:\n- '+errs.join('\n- ')); process.exit(1); }
console.log(`OK · ${ALL.length} páginas de obra generadas`);
