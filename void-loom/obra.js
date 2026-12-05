/* VØID_LOOM · página de obra */
window.PAGE_ES={'ct.k':'Festivales · exposiciones · instituciones','ct.intro':'Dossier, rider técnico y presentación de cada obra bajo petición.'};
const ID=window.WORK, w=WORKS[ID];
document.querySelectorAll('.feat,.w-room .side,.w-room .stage,.inst,.w-nav').forEach(el=>el.style.setProperty('--acc',w.acc));
document.getElementById('h-img').src=w.img;
document.getElementById('w-stage').innerHTML=roomHTML(w.img);
document.getElementById('w-gal').innerHTML=Array.from({length:GAL[ID]||1},(_,i)=>`<img src="img/${ID}${i?'-'+(i+1):''}.jpg" alt="" loading="lazy">`).join('');
const i0=ALL.indexOf(ID), P=ALL[(i0-1+ALL.length)%ALL.length], N=ALL[(i0+1)%ALL.length];
const url=id=>`obras/${id}/`;
function render(){ const L=w[LANG], R=ROOM[ID][LANG], RL=ROOM_L[LANG], U=UI[LANG];
  document.title=`${w.t} · VØID_LOOM`;
  document.getElementById('crumb').textContent='← '+U.back;
  document.getElementById('h-k').textContent=`${U.act} ${ACTOF[ID]} · ${ACTNAME[LANG][ACTOF[ID]]}`;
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
window.onLang=render; setLang(LANG); mountSting('');
