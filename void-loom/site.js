/* VØID_LOOM · web: piezas comunes (MATRIZ, idioma, navegación, firma) */
const MATRIX={'A':0x3a31fc631,'B':0x7a31f463e,'C':0x3e108420f,'D':0x7a318c63e,'E':0x7e10f421f,'F':0x7e10f4210,'G':0x3e109c62f,'H':0x4631fc631,'I':0x7c842109f,'J':0x1c210862e,'K':0x4654c5251,'L':0x42108421f,'M':0x4775ac631,'N':0x47359c631,'Ñ':0x3811cd671,'O':0x3a318c62e,'P':0x7a31f4210,'Q':0x3a318d64d,'R':0x7a31f5251,'S':0x3e107043e,'T':0x7c8421084,'U':0x46318c62e,'V':0x46318c544,'W':0x4631ad6aa,'X':0x462a22a31,'Y':0x462a21084,'Z':0x7c222221f,'0':0x3a75ae62e,'1':0x11842108e,'2':0x3a213221f,'3':0x78217043e,'4':0x4a52f8842,'5':0x7e1e0862e,'6':0x3a10f462e,'7':0x7c2222108,'8':0x3a317462e,'9':0x3a317842e,'_':0x1f,'·':0x20000,'-':0xF8000};
MATRIX['Ø']=[0xF,0x13,0x15,0x15,0x15,0x19,0x1E].reduce((a,r,i)=>a+r*2**(5*(6-i)),0);
const glyph=ch=>MATRIX[ch]??MATRIX[ch.normalize('NFD').replace(/[̀-ͯ]/g,'')]??0;
function mx(text,{write=false}={}){
  const t=String(text).toUpperCase(), adv=7, n=t.length, W=adv*n-2, gap=.16, s=1-gap; let cells=[];
  for(let i=0;i<n;i++){ const ch=t[i], g=glyph(ch); if(/[ÁÉÍÓÚ]/.test(ch)) cells.push([i,-2,3]);
    for(let r=0;r<7;r++) for(let c=0;c<5;c++) if((g/2**(34-(r*5+c)))&1) cells.push([i,r,c]); }
  let k=7; const rnd=()=>((k=(k*16807)%2147483647)/2147483647);
  return `<svg class="mx" viewBox="0 0 ${W} 9" aria-hidden="true">${cells.map(([i,r,c])=>`<rect x="${i*adv+c+gap/2}" y="${r+gap/2+2}" width="${s}" height="${s}"${write?` style="--d:${(i*.09+c*.012+r*.008+rnd()*.22).toFixed(3)}s"`:''}/>`).join('')}</svg>`;
}
function paintMx(){ document.querySelectorAll('[data-mx]').forEach(el=>{ el.innerHTML=mx((LANG==='es'&&el.dataset.mxEs)||el.dataset.mx,{write:!!el.dataset.write}); }); }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* idioma: EN por defecto en el HTML; ES desde el diccionario de la página */
const EN={}; document.querySelectorAll('[data-i]').forEach(el=>EN[el.dataset.i]=el.innerHTML);
let LANG=(()=>{ const q=new URLSearchParams(location.search).get('lang'); if(q) return q==='es'?'es':'en'; try{ const s=localStorage.getItem('vl-lang'); if(s) return s; }catch(e){} return (navigator.language||'').startsWith('es')?'es':'en'; })();
const NAV_ES={'nav.home':'Inicio','nav.works':'Obras','nav.partitura':'Partitura','nav.archive':'Archivo','nav.releases':'Instrumentos','nav.artist':'Artista','nav.contact':'Contacto','nav.menu':'Menú',
 'ft.ex':'Explorar','ft.paint':'Pintura · Instagram','ft.live':'Instrumentos','ft.so':'Redes','ft.lab':'Greyframe Labs'};
function setLang(l){ LANG=l; document.documentElement.lang=l; try{localStorage.setItem('vl-lang',l)}catch(e){}
  const ES=Object.assign({},NAV_ES,window.PAGE_ES||{});
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
  document.querySelectorAll('[data-i]').forEach(el=>{ el.innerHTML=(l==='es'&&ES[el.dataset.i])||EN[el.dataset.i]; });
  if(window.onLang) window.onLang(l); paintMx(); }

/* navegación */
(function(){ const mb=document.querySelector('.menu-b'), menu=document.getElementById('menu');
  if(mb){ mb.onclick=()=>{ const o=menu.classList.toggle('open'); mb.setAttribute('aria-expanded',o); };
    menu.addEventListener('click',e=>{ if(e.target.closest('a')){ menu.classList.remove('open'); mb.setAttribute('aria-expanded','false'); } }); }
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>setLang(b.dataset.lang)); })();

/* firma de cierre: el sting real de VØID_LOOM */
function mountSting(root){ const cv=document.getElementById('stingc'); if(!cv) return;
  window.VL_SIZE=[540,960]; const s=document.createElement('script'); s.src=root+'../semilla/void-loom-sting.js'; s.onload=()=>{
  const out=cv.getContext('2d'); let t0=null, raf=0, fr=0; const DUR=6.5;
  const go=ts=>{ if(t0===null) t0=ts; const t=Math.min(DUR,(ts-t0)/1000); const c=VL.sceneCtx(); const st=VL.drawSting(c,t,{accent:'#F2F0EA'}); VL.post(out,fr++,{grain:.3,flash:st.flash,flashColor:'#F2F0EA'}); if(t<DUR) raf=requestAnimationFrame(go); };
  if(REDUCED){ document.fonts.ready.then(()=>{ const c=VL.sceneCtx(); VL.drawSting(c,DUR*.72,{accent:'#F2F0EA'}); VL.post(out,0,{grain:.3}); }); return; }
  document.fonts.ready.then(()=>new IntersectionObserver(([e])=>{ if(e.isIntersecting){ cancelAnimationFrame(raf); t0=null; raf=requestAnimationFrame(go);} },{threshold:.5}).observe(cv.parentElement));
}; document.body.appendChild(s); }

/* vista de sala simulada (proyección, reflejo, persona a escala) */
const MAN='<svg class="man" viewBox="0 0 40 120" aria-hidden="true"><circle cx="20" cy="9" r="7.5"/><path d="M11 21Q20 17 29 21L32 60L28 61L26.5 118L21.5 118L20 72L18.5 118L13.5 118L12 61L8 60Z"/></svg>';
function roomHTML(img){ return `<div class="room on"><div class="spill" style="background-image:url(${img})"></div><div class="wall"><img src="${img}" alt=""></div><div class="floor"><img src="${img}" alt=""></div>${MAN}<span class="s tag" data-room-tag></span></div>`; }
