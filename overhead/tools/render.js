// Render determinista de la película (para validar y para el Reel): node tools/render.js <carpeta> <w> <h> <fps> <t0> <t1> [t=ISO&lat=&lon=] [preroll s]
// Necesita PW=<ruta a playwright-core> y Chrome. Los tramos se pueden lanzar en paralelo; en la ÓRBITA usa un preroll para la larga exposición.
// node peli.cjs <carpeta> <w> <h> <fps> <t0> <t1> <query> [preroll s]
const { chromium } = require(process.env.PW); const path=require('path'),fs=require('fs');
(async()=>{ const [,, out, w, h, fps, a, b, q, pre]=process.argv; fs.mkdirSync(out,{recursive:true});
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await br.newPage({viewport:{width:+w,height:+h}}); p.on('pageerror',e=>console.log('ERR',e.message));
<<<<<<< HEAD
 await p.goto('file://'+path.resolve(__dirname,'..',process.env.PAGINA||'pelicula.html')+'?w='+w+'&h='+h+(q?'&'+q:'')); await p.waitForFunction(()=>document.title==='LISTO',null,{timeout:0});
 await p.evaluate(()=>new Promise(r=>setTimeout(r,600)));
 const i0=Math.round(+a*fps), i1=Math.round(+b*fps), ip=Math.max(0,i0-Math.round((+pre||0)*fps));
 for(let i=ip;i<i1;i++){ const d=await p.evaluate(s=>window.frame(s),i/fps); if(i>=i0) fs.writeFileSync(out+'/f'+String(i).padStart(5,'0')+'.jpg',Buffer.from(d.split(',')[1],'base64')); }
 const ev=(await p.evaluate(()=>window.eventos)).filter(e=>e.t>1e9||(e.t>=+a&&e.t<+b)) // los eventos del director van en ms absolutos: se guardan todos y se deduplican al mezclar;
=======
 await p.goto('file://'+path.resolve(__dirname,'..','pelicula.html')+'?w='+w+'&h='+h+(q?'&'+q:'')); await p.waitForFunction(()=>document.title==='LISTO',null,{timeout:0});
 await p.evaluate(()=>new Promise(r=>setTimeout(r,600)));
 const i0=Math.round(+a*fps), i1=Math.round(+b*fps), ip=Math.max(0,i0-Math.round((+pre||0)*fps));
 for(let i=ip;i<i1;i++){ const d=await p.evaluate(s=>window.frame(s),i/fps); if(i>=i0) fs.writeFileSync(out+'/f'+String(i).padStart(5,'0')+'.jpg',Buffer.from(d.split(',')[1],'base64')); }
 const ev=(await p.evaluate(()=>window.eventos)).filter(e=>e.t>=+a&&e.t<+b);
>>>>>>> origin/main
 fs.writeFileSync(out+'/eventos_'+a+'.json',JSON.stringify(ev)); console.log('ok',a,b); await br.close(); })();
