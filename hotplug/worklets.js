// FOLD: graba lo que le enchufan y lo re-secuencia en trozos que se repiten
class Fold extends AudioWorkletProcessor{
 constructor(){super();this.N=1<<18;this.b=[new Float32Array(this.N),new Float32Array(this.N)];this.q=[];this.cur=null;this.port.onmessage=e=>this.q.push(e.data)}
 process(inp,out){const I=inp[0],O=out[0],M=this.N-1,n=O[0].length;for(let i=0;i<n;i++){const f=currentFrame+i;
   for(let c=0;c<2;c++)this.b[c][f&M]=I.length?(I[c]||I[0])[i]:0;
   if(!this.cur&&this.q.length&&f>=this.q[0].t)this.cur=this.q.shift();
   const k=this.cur;if(k&&f>=k.t+k.L*k.reps)this.cur=null;
   if(this.cur){const d=f-k.t,r=Math.floor(d/k.L),p=d-r*k.L,rt=Math.max(.2,1+k.ps*r),x=p*rt,e=Math.min(1,p/110,(k.L-p)/110,Math.max(0,(k.L-x)/110)),g=Math.pow(k.gs,r)*Math.max(0,e);const a=Math.floor(x),w=x-a;for(let c=0;c<2;c++){const B=this.b[c];O[c][i]=x<k.L-1?(B[(k.src+a)&M]*(1-w)+B[(k.src+a+1)&M]*w)*g:0}}
   else for(let c=0;c<2;c++)O[c][i]=this.b[c][f&M]}return true}}
registerProcessor('fold',Fold);
// TAP: manda a la imagen la señal real de cada voz, a un cuarto de la frecuencia
class Tap extends AudioWorkletProcessor{
 constructor(o){super();this.C=o.processorOptions.ch;this.K=256;this.o=new Float32Array(this.C*this.K);this.n=0;this.a=new Float32Array(this.C);this.f0=0}
 process(inp){const I=inp[0];for(let i=0;i<128;i+=4){if(this.n==0)this.f0=(currentFrame+i)/4;for(let c=0;c<this.C;c++){const x=I[c];this.o[c*this.K+this.n]=x?(x[i]+x[i+1]+x[i+2]+x[i+3])*.25:0}if(++this.n==this.K){this.port.postMessage({f:this.f0,d:this.o});this.n=0}}return true}}
registerProcessor('tap',Tap);
