// VØID_LOOM · STILL SEEN — consola y salida. Las dos siguen el mismo animal y el mismo reloj; el sonido sale de la consola.
import{crea}from'./placa.js';import{planos}from'./planos.js';import{ANIMALES,ahora,actualiza,guardado}from'./animales.js';import{partitura}from'./partitura.js';import{Sonido}from'./sonido.js';import{crearRitmo,abreSalida,soySalida}from'./ritmo-gpu.js';
const ch=new BroadcastChannel('voidloom-still-seen'),$=id=>document.getElementById(id),Q=new URLSearchParams(location.search),CLAVE='still-seen-sala',NA=ANIMALES.length;
const letra=()=>Promise.all(['M3','M4'].map(f=>document.fonts.load('20px '+f,'aʻō#0')));
// reproductor: prepara el siguiente mientras se ve el actual y lo sube a la grafica en negro
function visor(E){let act=null,cam=null,prox=null,pide=0;return{get act(){return act;},async pon(i,n){const k=i+':'+n;if(act&&act.k===k)return;if(pide===k)return;pide=k;let x=prox&&prox.i===i?await prox.p:null;if(!x)x=await E.prepara(ANIMALES[i]);if(prox){if(prox.i!==i)prox.p.then(y=>E.suelta(y)).catch(()=>{});prox=null;}if(pide!==k){E.suelta(x);return;}E.pon(x);act={k,i,x};cam=planos(x,n);pide=0;},anticipa(i){if(prox||!act||act.i===i)return;const p=E.prepara(ANIMALES[i]);p.catch(()=>{});prox={i,p};},pinta(t){if(!act)return;const d=act.x.pa.dur;const f=cam(Math.min(Math.max(t,0),d));if(E.vertical())f.cam[2]*=1.6;E.dibuja(f);}};}
const dura=i=>partitura(ANIMALES[i]).dur;
export async function consola(){
 const movil=innerWidth<821,INST=Q.has('instalacion'),li=i=>$('carga-l').children[i],paso=(i,d)=>{for(let j=0;j<i;j++)li(j).className='ok';if(li(i)){li(i).className='act';if(d)li(i).lastElementChild.textContent=d;}$('carga-b').style.width=i*33.4+'%';};
 const tam=()=>{const r=$('marco').getBoundingClientRect(),k=Math.min(Math.min(2,devicePixelRatio||1),(movil?1100:document.fullscreenElement?1920:1280)/Math.max(1,r.width,r.height));return[Math.round(r.width*k),Math.round(r.height*k)];};
 let st={i:0,n:0,t0:Date.now(),fijo:false};try{const m=JSON.parse(localStorage.getItem(CLAVE));if(m&&m.i>=0&&m.i<NA)st={i:m.i,n:m.n|0,t0:Date.now(),fijo:!!m.fijo};}catch(e){}
 const qi=ANIMALES.findIndex(a=>a.id===Q.get('animal'));if(qi>=0)st={...st,i:qi};
 let E,V,S;try{guardado();paso(0,'…');await letra();li(0).lastElementChild.textContent=NA;paso(1,'…');E=await crea($('o'),...tam());V=visor(E);await V.pon(st.i,st.n);li(1).lastElementChild.textContent='OK';paso(2,'…');S=new Sonido();await S.trae(ANIMALES[st.i].id);li(2).lastElementChild.textContent='OK';paso(3);}catch(e){console.error('[MENSAJERO_GPU_FALLO] '+(e.message||e));$('carga-t').textContent=/WebGL2/.test(e.message)?'ESTE NAVEGADOR NO TIENE WEBGL2':'ERROR AL CARGAR: '+String(e.message||e).slice(0,200);return;}
 $('carga').classList.add('fuera');setTimeout(()=>$('carga').style.display='none',900);
 const seg=()=>(Date.now()-st.t0)/1000,manda=()=>ch.postMessage({tipo:'ciclo',...st}),sig=()=>st.fijo?st.i:(st.i+1)%NA;let dur=dura(st.i);
 const va=(i)=>{st={...st,i,n:st.n+1,t0:Date.now()};dur=dura(i);try{localStorage.setItem(CLAVE,JSON.stringify({i:st.i,n:st.n,fijo:st.fijo}));}catch(e){}manda();V.pon(st.i,st.n).catch(e=>console.error(e));lista();};
 st.t0=Date.now();manda();
 // lista
 const L=$('lista');ANIMALES.forEach((a,i)=>{const b=document.createElement('button');b.innerHTML='<span></span><i></i>';b.firstChild.textContent=a.es;b.lastChild.textContent=a.fin;b.title=a.sci;b.onclick=()=>va(i);L.append(b);});const lista=()=>[...L.children].forEach((b,i)=>b.classList.toggle('on',i===st.i));lista();
 const modo=()=>{$('fijo').textContent=st.fijo?'SOLO ESTE ANIMAL':'LOS DOCE, UNO TRAS OTRO';};modo();$('fijo').onclick=()=>{st.fijo=!st.fijo;modo();manda();};$('sigue').onclick=()=>va((st.i+1)%NA);
 let on=false;const arranca=()=>{if(on)return;on=true;$('arrancar').disabled=true;$('arrancar').textContent='SONIDO EN MARCHA';S.volumen(+$('vol').value);S.arranca();setInterval(()=>{if(S.c.state!=='running')S.c.resume();},3000);};$('arrancar').onclick=arranca;$('vol').oninput=()=>S.volumen(+$('vol').value);
 $('salida').onclick=()=>abreSalida('salida.html'+location.search,'still-seen','popup,width=1280,height=720');
 let tS=-1e9,inf='';ch.onmessage=e=>{const m=e.data||{};if(m.tipo==='hola'||m.tipo==='aqui'){tS=performance.now();if(m.tipo==='hola')manda();else inf=m.info;}};
 const F=$('marco'),re=()=>E.talla(...tam()),llena=v=>{F.classList.toggle('llena',v);document.documentElement.style.overflow=v?'hidden':'';re();};addEventListener('resize',re);document.addEventListener('fullscreenchange',re);const grande=()=>{if(F.requestFullscreen)F.requestFullscreen().catch(()=>llena(true));else llena(true);};$('pantalla').onclick=grande;F.onclick=()=>{if(F.classList.contains('llena'))llena(false);};addEventListener('keydown',e=>{if(/^f$/i.test(e.key))grande();});
 setInterval(()=>{const t=seg();if(t>=dur){va(sig());return;}if(t>dur-9||t>14){V.anticipa(sig());if(t>dur-9)S.trae(ANIMALES[sig()].id);}S.pon(st.n,ANIMALES[st.i].id,seg);},120);
 let tP=0,nF=0,tF=performance.now();const bucle=now=>{requestAnimationFrame(bucle);if(now-tP<(performance.now()-tS<4000?190:14))return;tP=now;if(V.act&&V.act.k===st.i+':'+st.n)try{V.pinta(seg());}catch(e){console.error(e);}nF++;};requestAnimationFrame(bucle);
 let g=null;const mira=()=>actualiza().then(r=>g=r).catch(()=>{});mira();setInterval(mira,36e5);
 setInterval(()=>{const a=ANIMALES[st.i],p=V.act?.x.pa,t=seg(),n=performance.now();if(!p)return;$('e-n').textContent=a.es;$('e-s').textContent=a.sci;$('e-f').textContent=a.fecha;$('e-a').textContent=p.ano(Math.min(t,p.dur));$('e-r').textContent=a.obs?Object.values(a.obs).reduce((x,y)=>x+y,0)+' AVISTAMIENTOS':p.tot;$('e-t').textContent=`${Math.max(0,t)|0} / ${p.dur|0} S`;
  $('e-g').textContent=!g?'CONSULTANDO…':!g.ok?'SIN RED · DATOS DEL 28 DIC 2026':new Date(g.t).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}).toUpperCase();$('e-v').textContent=!g||!g.ok?'—':g.nuevos;$('e-fps').textContent=Math.round(nF*1000/(n-tF));nF=0;tF=n;$('e-sal').textContent=n-tS<4000?'ABIERTA'+(inf?' · '+inf:''):'CERRADA';},1000);
 setInterval(manda,15e3);if(INST){arranca();setTimeout(()=>$('salida').click(),1200);}window.__ss={E,V,S,va,seg,get st(){return st;}};}
export async function salida(){soySalida('still-seen');let E,V,st=null,n=0,tn=performance.now(),dur=1e9,solo=false;const R=crearRitmo({alCambiar:(w,h)=>E&&E.talla(w,h)});guardado();
 try{await letra();E=await crea($('o'),...R.dims());V=visor(E);}catch(e){console.error('[MENSAJERO_GPU_FALLO] '+(e.message||e));return;}
 $('o').addEventListener('webglcontextlost',()=>location.reload());
 const pon=m=>{st=m;dur=dura(m.i);guardado();V.pon(m.i,m.n).then(()=>{$('carga').style.display='none';R.alCorte();}).catch(e=>{console.error(e);});};
 ch.onmessage=e=>{const m=e.data||{};if(m.tipo!=='ciclo')return;solo=false;if(!st||m.n!==st.n||m.i!==st.i)pon(m);else st=m;};
 const hola=()=>{const t=performance.now(),f=Math.round(n*1000/(t-tn));n=0;tn=t;ch.postMessage({tipo:st?'aqui':'hola',info:`${E.H()}P · ${f} FPS`});};hola();setInterval(hola,1500);
 setTimeout(()=>{if(!st){solo=true;pon({i:Math.max(0,ANIMALES.findIndex(a=>a.id===Q.get('animal'))),n:0,t0:Date.now(),fijo:Q.has('animal')});}},2500);     // sin consola, la sala va sola
 addEventListener('resize',()=>R.resize());addEventListener('dblclick',()=>document.documentElement.requestFullscreen?.());
 const bucle=now=>{requestAnimationFrame(bucle);if(!st||!R.paso(now))return;const t=(Date.now()-st.t0)/1000,s=st.fijo?st.i:(st.i+1)%NA;if(t>dur+(solo?0:1.5)){pon({...st,i:s,n:st.n+1,t0:solo?Date.now():st.t0+dur*1000});return;}if(t>14)V.anticipa(s);if(V.act&&V.act.k===st.i+':'+st.n){V.pinta(t);n++;}};requestAnimationFrame(bucle);window.__ss={E,V,get st(){return st;}};}
