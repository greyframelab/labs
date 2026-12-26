// BLIND SPOT con la Pioneer DDJ-200 (mismos mensajes que VØID_LOOM LIVE y HOTPLUG). Solo en la web y en la app.
// Pads izquierdos 1-7: enchufan o cortan una voz · SHIFT + pad: cambia su sonido · mantener uno y pulsar otro: cable entre los dos
// Pad izquierdo 8: todo a la vez · Pads derechos 1-7: golpe a mano · derecho 8: cortar todo
// SHIFT + pad derecho 1-3 con una voz mantenida: cable a FOLD, RESO o VOID
// Fader izquierdo: brillo general · PLAY: SOLO / LIVE · CUE: cortar · SYNC: mutar
const K=['kick','perc','bass','synth','pad','earth','fx'],X=['fold','reso','void'];
export function startMIDI(B){
 let out=null,held=null,used=false;const $=i=>document.getElementById(i).click(),v=n=>B.by[K[n]],has=(a,d)=>a.out.has(d)?B.unplug(a,d):B.plug(a,d);
 const live=()=>{if($&&document.getElementById('live').getAttribute('aria-pressed')!=='true')B.setMode('live')};
 const handle=(st,n,x)=>{if(!B.ac)return;const ty=st&0xf0,ch=st&15;
  if(ty===0xb0){if(n===0x13&&ch===0&&B.OUT.lp){const f=120*Math.pow(166,x/127);B.OUT.lp.frequency.setTargetAtTime(f,B.ac.currentTime,.03)}return}
  const down=ty===0x90&&x>0,up=ty===0x80||(ty===0x90&&!x);if(!down&&!up)return;
  if(ch>=7&&ch<=10&&n<8){const right=ch>=9,shift=ch===8||ch===10,id=ch*8+n;
   if(up){if(held&&held.id===id){if(!used){const a=held.v;[...a.out.keys()].some(d=>a.to[d])?[...a.out.keys()].forEach(d=>B.unplug(a,d)):B.plug(a,'out')}held=null}return}
   live();
   if(right){if(shift&&held&&n<3){has(held.v,X[n]);used=true}else if(n<7)B.strike(v(n));else $('cut');return}
   if(n===7){$('all');return}if(shift){B.setVar(v(n),v(n).v+1,1);return}
   if(held){has(held.v,v(n).id);used=true;return}held={id,v:v(n)};used=false;return}
  if(!down)return;if(n===0x0b)$(document.getElementById('live').getAttribute('aria-pressed')==='true'?'solo':'live');else if(n===0x0c)$('cut');else if(n===0x58)$('mut')};
 window.MIDIMSG=handle;
 setInterval(()=>{if(out)K.forEach((k,i)=>{try{out.send([0x97,i,B.by[k].out.size?127:0])}catch(e){}})},250);
 if(!navigator.requestMIDIAccess)return;
 navigator.requestMIDIAccess().then(a=>{const bind=()=>{a.inputs.forEach(i=>{i.onmidimessage=e=>handle(e.data[0],e.data[1],e.data[2]||0)});out=null;a.outputs.forEach(o=>{if(/DDJ-?200/i.test(o.name||''))out=o})};bind();a.onstatechange=bind}).catch(()=>{});
}
