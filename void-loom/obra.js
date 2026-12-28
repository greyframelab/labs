/* VØID_LOOM · página de obra */
window.PAGE_ES={'ct.k':'Festivales · exposiciones · instituciones','ct.intro':'Dossier, rider técnico y presentación de cada obra bajo petición.'};
const ID=window.WORK, w=WORKS[ID];
document.querySelectorAll('.feat,.w-room .side,.w-room .stage,.inst,.w-nav').forEach(el=>el.style.setProperty('--acc',w.acc));
document.getElementById('h-img').src=w.imgV&&matchMedia('(max-aspect-ratio:3/4)').matches?w.imgV:w.img; // imgV: imagen propia para móvil
document.getElementById('w-stage').innerHTML=roomHTML(w.img);
document.getElementById('w-gal').innerHTML=Array.from({length:GAL[ID]||1},(_,i)=>`<img src="img/${ID}${i?'-'+(i+1):''}.jpg" alt="" loading="lazy">`).join('');
const i0=ALL.indexOf(ID), P=ALL[(i0-1+ALL.length)%ALL.length], N=ALL[(i0+1)%ALL.length];
const url=id=>`obras/${id}/`;
function render(){ const L=w[LANG], R=ROOM[ID][LANG], RL=ROOM_L[LANG], U=UI[LANG];
  document.title=`${w.t} · VØID_LOOM`;
  document.getElementById('crumb').textContent='← '+U.back;
  document.getElementById('h-k').textContent=L.kind;
  document.getElementById('h-l').textContent=L.line;
  document.getElementById('h-s').innerHTML=esc(L.score)+(w.live?`<br>${U.live}`:'');
  document.getElementById('w-q').textContent='“'+L.q.replace(/\.$/,'')+'”';
  document.getElementById('w-txt').innerHTML=L.txt.map(p=>`<p>${esc(p)}</p>`).join('');
  document.getElementById('w-room').innerHTML=['see','visit','sound','phys','dig','uniq'].map(k=>`<div><dt class="s">${RL[k]}</dt><dd>${esc(R[k])}</dd></div>`).join('');
  document.querySelectorAll('[data-room-tag]').forEach(t=>t.textContent=RL.sim);
  document.getElementById('spec-h').textContent=LANG==='es'?'Ficha técnica':'Technical sheet';
  document.getElementById('w-spec').innerHTML=L.spec.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  document.getElementById('w-inst').innerHTML=`<span class="s grey">${RL.inst}</span><p>${RL.instTxt}</p>
    <div class="links"><a class="cta" href="${w.open}"><i>${RL.console}</i></a><a class="cta" href="${REL}${w.rel}"><i>${U.app}</i></a><a class="cta" href="${SRC}${w.src}" rel="noopener"><i>${U.src}</i></a></div>`;
  document.getElementById('w-nav').innerHTML=[[P,U.prev,'← '],[N,U.nxt,'']].map(([id,lab,ar])=>`<a href="${url(id)}" style="--acc:${WORKS[id].acc}"><img src="${WORKS[id].img}" alt="" loading="lazy"><span class="s grey">${ar}${lab}${ar?'':' →'}</span><b>${esc(WORKS[id].t)}</b></a>`).join('');
  document.getElementById('all-l').textContent=U.back;
}
/* MURMULLO: Wikipedia en vivo bajo el título; solo se escribe si llega el dato */
let testigoText=()=>{};
if(ID==='murmullo'&&'EventSource' in window){
  const el=document.createElement('p'); el.className='testigo s'; document.getElementById('h-l').after(el);
  let ev=[], live=false, es=null;
  testigoText=()=>{ const now=Date.now(); ev=ev.filter(e=>now-e.t<30000);
    if(!live||!ev.length){ el.innerHTML=''; return; }
    const n=ev.length, k=new Set(ev.map(e=>e.w)).size;
    el.innerHTML=LANG==='es'?`<i></i><b>Wikipedia en directo</b> · ${n} ${n===1?'cambio hecho':'cambios hechos'} por personas en ${k} ${k===1?'idioma':'idiomas'} en los últimos 30 segundos`
      :`<i></i><b>Wikipedia live</b> · ${n} ${n===1?'edit':'edits'} made by people in ${k} ${k===1?'language':'languages'} in the last 30 seconds`; };
  new IntersectionObserver(([e])=>{
    if(e.isIntersecting&&!es){ es=new EventSource('https://stream.wikimedia.org/v2/stream/recentchange');
      es.onmessage=m=>{ try{ const d=JSON.parse(m.data); if(d.bot||(d.type!=='edit'&&d.type!=='new')||!(d.server_name||'').endsWith('.wikipedia.org')) return;
        ev.push({t:Date.now(),w:d.server_name.split('.')[0]}); live=true; }catch(_){} };
      es.onerror=()=>{ live=false; testigoText(); }; }
    else if(!e.isIntersecting&&es){ es.close(); es=null; live=false; ev=[]; testigoText(); }
  }).observe(document.getElementById('top'));
  setInterval(testigoText,1000);
}
window.onLang=()=>{ render(); testigoText(); }; setLang(LANG); mountSting('');
