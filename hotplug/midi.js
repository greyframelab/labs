// HOTPLUG con la Pioneer DDJ-200 (mismos mensajes que VØID_LOOM LIVE).
// Pads izquierda = módulos · Pads derecha = anillos 16 13 11 7 5, mundo, reconectar, cortar
// Mantén un pad y pulsa otro: enchufa el primero en el segundo. Un pad suelto: suena o se calla.
// SHIFT + pad: cambia su sonido (A-H) · SHIFT + pad derecho 6: SYNTH suena o calla · SHIFT + pad derecho 7: sonido del SYNTH · Fader izq.: brillo · Fader dcho.: energía · PLAY: solo/live · CUE: repetir · SYNC: mundo
const L=['KICK','TICK','BODY','FOLD','BASS','DRONE','PAD','RESO'],R=['R16','R13','R11','R7','R5'];
export function startMIDI(E,ui,onName){
 let out=null,held=null,used=false;const live=()=>{if(E.mode!='LIVE')ui.mode('LIVE')};
 const led=(st,n,v)=>{if(out)try{out.send([st,n,v])}catch(e){}};
 const onOut=k=>{const c=E.has(k,'OUT');return c&&c.off>1e8};
 const handle=(st,n,v)=>{const ty=st&0xf0,ch=st&0x0f;
  if(ty==0xb0){if(n==0x13&&ch==0){live();E.tone(v/127>.97?1:v/127)}if(n==0x13&&ch==1){live();E.energy=v/127;ui.msg('Energía '+Math.round(E.energy*100),800)}return}
  const down=ty==0x90&&v>0,up=ty==0x80||(ty==0x90&&v==0);if(!down&&!up)return;
  if(ch>=7&&ch<=10&&n<8){const right=ch>=9,shift=ch==8||ch==10,k=right?R[n]:L[n];
   if(up){if(held&&held.id==ch*8+n){if(!used&&!right)ui.link(k,'OUT');held=null}return}
   live();if(right&&shift&&(n==5||n==6)){if(n==6)ui.msg(`SYNTH: sonido ${'ABCDEFGHI'[E.vary('SYNTH')]}`);else{if(!E.ringOf('SYNTH'))E.plug('R11','SYNTH');ui.link('SYNTH','OUT')}return}if(right&&n>=5){if(n==5)ui.msg('Mundo '+E.go());if(n==6)E.burst();if(n==7)E.cutAll();return}
   if(shift&&!right){ui.msg(`${k}: sonido ${'ABCDEFGHI'[E.vary(k)]}`);return}
   if(held&&held.id!=ch*8+n){const a=held.k[0]=='R'&&held.k!='RESO'?held.k:right?k:held.k,b=a==k?held.k:k;ui.link(a,b);used=true;return}
   held={id:ch*8+n,k};used=false;return}
  if(!down)return;if(n==0x0b)ui.mode(E.mode=='SOLO'?'LIVE':'SOLO');else if(n==0x0c){live();E.fold()}else if(n==0x58)ui.msg('Mundo '+E.go())};
 window.MIDIMSG=handle;
 setInterval(()=>{if(out)L.forEach((k,i)=>led(0x97,i,onOut(k)?0x7f:0))},250);
 if(!navigator.requestMIDIAccess)return;
 navigator.requestMIDIAccess().then(a=>{const bind=()=>{const N=[];a.inputs.forEach(i=>{i.onmidimessage=e=>handle(e.data[0],e.data[1],e.data[2]||0);N.push(i.name)});out=null;a.outputs.forEach(o=>{if(/DDJ-?200/i.test(o.name||''))out=o});if(N.length)onName(N.join(', '))};bind();a.onstatechange=bind}).catch(()=>{});
}
