// el sonido de cada animal va escrito en la misma partitura que la imagen: aqui solo se pone en hora
export class Sonido{constructor(){this.c=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});this.g=this.c.createGain();this.g.gain.value=0;this.g.connect(this.c.destination);this.b=new Map();this.on=false;this.v=.8;this.s=null;}
 trae(id){if(!this.b.has(id)){this.b.set(id,fetch('audio/'+id+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).then(b=>this.c.decodeAudioData(b)).catch(e=>{this.b.delete(id);console.error(id,e);return null;}));while(this.b.size>3)this.b.delete(this.b.keys().next().value);}return this.b.get(id);}
 volumen(v){this.v=v;if(this.on)this.g.gain.setTargetAtTime(v*v*1.25,this.c.currentTime,.05);}
 arranca(){this.on=true;this.c.resume();this.volumen(this.v);}
 corta(d=.08){const s=this.s;this.s=null;if(!s)return;const t=this.c.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,d/3);s.n.stop(t+d*2);}
 // se llama varias veces por segundo: arranca lo que toca y corrige si se separa de la imagen
 async pon(clave,id,seg){if(!this.on||this.c.state!=='running'||this.ocupa)return;const lat=this.c.outputLatency||this.c.baseLatency||0;if(this.s&&this.s.k===clave){const x=this.s.o+(this.c.currentTime-this.s.t)-lat-seg();if(Math.abs(x)<.07)return;}
  this.ocupa=true;const b=await this.trae(id);this.ocupa=false;if(!b)return;const o=seg()+lat+.05;if(o<0||o>b.duration-.2){this.corta();return;}this.corta();const n=this.c.createBufferSource(),g=this.c.createGain(),t=this.c.currentTime+.05;n.buffer=b;n.connect(g).connect(this.g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.06);n.start(t,o);this.s={k:clave,n,g,t,o};}}
