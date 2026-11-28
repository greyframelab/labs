// ======================================================================
// VØID_LOOM · MENSAJERO / THE LISTENER — idioma.js
// IDIOMA de todo lo que se lee: capa de datos, frases de la máquina (MATRIZ), eventos de la red y consola.
// ES por defecto. EN con ?lang=en, o desde la consola (se guarda y la salida lo sigue en directo).
// ======================================================================
(function(){
  const Q=new URLSearchParams(location.search);
  let guardado=null; try{ guardado=localStorage.getItem('mensajero-lang'); }catch(e){}
  let lang=(Q.get('lang')||guardado||'es').toLowerCase()==='en'?'en':'es';
  const T={
    es:{EN_DIRECTO:'EN DIRECTO', MEMORIA_SIN:'MEMORIA (SIN CONEXIÓN)', ULTIMA:(s)=>'ÚLTIMA LECTURA HACE '+s+' S  ·  SE LEE CADA 5 S',
      TIERRA:'TIERRA', REF:['LUNA','SOL','MARTE','JÚPITER','PLUTÓN'], LUZ:'LUZ', SU_LUZ:'SU LUZ TARDA',
      AHORA_MISMO:(l,n)=>'AHORA MISMO · UNA ANTENA EN '+l+' ESCUCHA A '+n, SIN_CONEXION:(n)=>'SIN CONEXIÓN · LA ÚLTIMA SEÑAL FUE DE '+n,
      CAMBIO:'CAMBIO DE ESCUCHA', AHORA_ESCUCHA:(n)=>'AHORA ESCUCHA A '+n, MEM:' (MEMORIA)',
      TONO:'TONO ← DISTANCIA ', PULSO:'PULSO ← ', BRILLO:'BRILLO ← ', TIMBRE:'TIMBRE ← ', VOZ:'VOZ ← ',
      SALIO:(h)=>'ESTA SEÑAL SALIÓ HACE '+h, VIAJADO:(d)=>'Y HA VIAJADO '+d+' HASTA AQUÍ',
      ADQUIERE:(q,n)=>q+' ADQUIERE SEÑAL DE '+n, PIERDE:(q,n)=>q+' DEJA DE ESCUCHAR A '+n, CAMBIA:(q,a,b)=>q+' PASA DE '+a+' A '+b,
      PIEZA_PASA:(q,n)=>'LA PIEZA PASA A ESCUCHAR '+q+' → '+n,
      MILLONES:' MILLONES DE KM', SEGUNDOS:' SEGUNDOS', MILM:' mil M km',
      ESTADO:{'EN VIVO':'EN VIVO','MEMORIA':'MEMORIA'}, EN_MARCHA:'EN MARCHA', CONECTADA:'CONECTADA', SIN_ABRIR:'SIN ABRIR', BANDA:'banda', NOTA:'nota', ACTIVOS:'activos',
      PLANO:{}},
    en:{EN_DIRECTO:'LIVE', MEMORIA_SIN:'MEMORY (OFFLINE)', ULTIMA:(s)=>'LAST READING '+s+' S AGO  ·  READ EVERY 5 S',
      TIERRA:'EARTH', REF:['MOON','SUN','MARS','JUPITER','PLUTO'], LUZ:'LIGHT', SU_LUZ:'ITS LIGHT TAKES',
      AHORA_MISMO:(l,n)=>'RIGHT NOW · AN ANTENNA IN '+l+' IS LISTENING TO '+n, SIN_CONEXION:(n)=>'OFFLINE · THE LAST SIGNAL CAME FROM '+n,
      CAMBIO:'LISTENING CHANGE', AHORA_ESCUCHA:(n)=>'NOW LISTENING TO '+n, MEM:' (MEMORY)',
      TONO:'PITCH ← DISTANCE ', PULSO:'PULSE ← ', BRILLO:'BRIGHTNESS ← ', TIMBRE:'TIMBRE ← ', VOZ:'VOICE ← ',
      SALIO:(h)=>'THIS SIGNAL LEFT '+h+' AGO', VIAJADO:(d)=>'AND HAS TRAVELLED '+d+' TO REACH US',
      ADQUIERE:(q,n)=>q+' ACQUIRES SIGNAL FROM '+n, PIERDE:(q,n)=>q+' STOPS LISTENING TO '+n, CAMBIA:(q,a,b)=>q+' SWITCHES FROM '+a+' TO '+b,
      PIEZA_PASA:(q,n)=>'THE PIECE NOW LISTENS TO '+q+' → '+n,
      MILLONES:' MILLION KM', SEGUNDOS:' SECONDS', MILM:' B km',
      ESTADO:{'EN VIVO':'LIVE','MEMORIA':'MEMORY'}, EN_MARCHA:'RUNNING', CONECTADA:'CONNECTED', SIN_ABRIR:'NOT OPEN', BANDA:'band', NOTA:'note', ACTIVOS:'active',
      PLANO:{PERFIL:'PROFILE',NOCHE:'NIGHT',CIELO:'SKY',CUENCO:'DISH',BAJO:'LOW',HEROE:'HERO',GIRO:'TURN',RED:'NETWORK',NEGRO:'BLACK',NOMBRE:'NAME'}}
  };
  const I={
    get lang(){ return lang; },
    t:(k,...a)=>{ const v=T[lang][k]; return typeof v==='function'?v(...a):v; },
    // números: coma decimal y punto de miles en ES; al revés en EN
    dec:(n,d)=>{ const s=(+n).toFixed(d); return lang==='es'?s.replace('.',','):s; },
    miles:(n)=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,lang==='es'?'.':','),
    plano:(p)=>T[lang].PLANO[p]||p,
    set(l){ lang=l==='en'?'en':'es'; try{ localStorage.setItem('mensajero-lang',lang); }catch(e){} I.aplica(); },
    // textos fijos del HTML: data-en (y data-en-html) guardan la versión inglesa; el español es el texto original
    aplica(){ if(typeof document==='undefined') return; document.documentElement.lang=lang;
      document.querySelectorAll('[data-en],[data-en-html]').forEach(el=>{
        const html=el.hasAttribute('data-en-html');
        if(el.dataset.es===undefined){ const n=html?null:[...el.childNodes].find(c=>c.nodeType===3&&c.textContent.trim()); el.dataset.es=html?el.innerHTML:(n?n.textContent:''); }
        const v=lang==='en'?(html?el.getAttribute('data-en-html'):el.getAttribute('data-en')):el.dataset.es;
        if(html) el.innerHTML=v; else { const n=[...el.childNodes].find(c=>c.nodeType===3&&c.textContent.trim()); if(n) n.textContent=v; else el.prepend(document.createTextNode(v)); } }); }
  };
  window.MensajeroIdioma=I;
  if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',()=>I.aplica());
})();
