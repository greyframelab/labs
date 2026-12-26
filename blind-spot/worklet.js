// FOLD: graba el bus y lo re-secuencia en trozos, siempre en rejilla (1/16 = st muestras)
class Fold extends AudioWorkletProcessor{
  constructor(o){super();const p=o.processorOptions;this.st=p.step*sampleRate;this.t0=p.t0;this.n=sampleRate*4|0;this.b=[new Float32Array(this.n),new Float32Array(this.n)];this.cell=-1;
    this.pat=[[1,1,0],[.5,1,-.06],[1.5,1,0],[.25,1,.04],[1,-1,0],[.75,1,-.08],[2,1,0],[1/3,1,-.03]]}
  process(I,O){const i=I[0],o=O[0],n=this.n;
    for(let k=0;k<128;k++){const f=currentFrame+k,p=f-this.t0*sampleRate,c=Math.floor(p/(this.st*4));
      if(c!==this.cell){this.cell=c;const h=((c*7+(c>>2)*3)%8+8)%8;this.p=this.pat[h];this.a=f;}
      const w=((f%n)+n)%n;for(let c=0;c<2;c++)this.b[c][w]=i[c]?i[c][k]:i[0]?i[0][k]:0;
      const L=this.p[0]*this.st,e=f-this.a,j=Math.floor(e/L),u=e-j*L,r=(this.p[1])*(1+this.p[2]*j);
      const env=Math.min(1,u/90,(L-u)/90);
      let q=r>0?this.a-L*(j?0:0)+u*r-(e<L&&r>1?0:0):this.a+L-u;q=j||r<0?q-(r<0?L*2:0):f;   // 1ª vuelta en directo, luego repite
      if(q>f)q=f;const m=((q%n)+n)%n,m0=m|0,x=m-m0,m1=(m0+1)%n;
      for(let c=0;c<2;c++)if(o[c])o[c][k]=(this.b[c][m0]*(1-x)+this.b[c][m1]*x)*Math.max(0,env)}
    return true}}
registerProcessor('fold',Fold);
