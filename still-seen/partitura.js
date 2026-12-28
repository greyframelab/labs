// una partitura por animal, la misma para imagen y sonido: los años no duran igual, se paran donde hay algo que ver
import {HOY,ahora} from './animales.js';
export function partitura(a){const VIDA=9,VACIO=5.2,PAUSA=2.8;const T={},put=(y,t,d)=>T[y]=[t,d];const nv=a.fin-a.ini+1;for(let y=a.ini;y<=a.fin;y++)put(y,(y-a.ini)*VIDA/nv,VIDA/nv);
 const muere=VIDA*(nv-1)/nv,ini=muere+VACIO;put(a.fin,muere,VACIO);let ys=[];for(let y=a.fin+1;y<=HOY;y++)ys.push(y);const r0=a.rec0||a.rec,con=ys.filter(y=>r0[y]),c0=a.obs0?ys.find(y=>a.obs0[y]):con[0];   // en el tigre, la pausa es para el primer avistamiento
 const D=con.length?13+Math.min(13,con.length*.34):11,B=(con.length?.42:1)*D/ys.length,S=con.reduce((k,y)=>k+Math.sqrt(Math.min(30,r0[y])),0);
 let t=ini;for(const y of ys){let d=B+(r0[y]?.58*D*Math.sqrt(Math.min(30,r0[y]))/S:0);if(y===c0)d+=PAUSA;put(y,t,d);t+=d;}const fin=t,dur=fin+7.6;const A=ahora();if(A>HOY){const[t0,d]=T[HOY],q=d/(A-HOY+1);for(let y=HOY;y<=A;y++)put(y,t0+q*(y-HOY),q);}   // los años que vayan llegando caben en el hueco del ultimo
 const vi=Object.keys(a.rec).map(Number).filter(y=>y>a.fin&&y<=A).sort((p,q)=>p-q),tot=vi.reduce((k,y)=>k+a.rec[y],0);
 const G=[];for(const y of Object.keys(a.rec).map(Number).sort((p,q)=>p-q)){if(y<a.ini||y>A)continue;const n=a.rec[y],[t0,d]=T[y],w=y===a.fin?VIDA/nv:Math.min(d,Math.max(.5,d*.92));for(let j=0;j<n;j++)G.push({y,j,n,t:t0+(y===a.fin?-.6+.5*j/n:j*w/n),v:y<=a.fin?1:0,o:y>a.fin&&!!(a.obs&&j<(a.obs[y]||0))?1:0});}
 const ks=Object.keys(T).map(Number).sort((p,q)=>p-q);const ano=t=>{let i=0,j=ks.length-1;while(i<j){const m=i+j+1>>1;if(T[ks[m]][0]<=t+1e-6)i=m;else j=m-1;}return ks[i];};
 return{a,G,T,muere,ini,fin,dur,ano,tot,primero:vi[0]||0,nuevo:!con.length&&vi.length>0,tp:vi[0]?T[c0||vi[0]][0]:fin-1e-3,pico:vi.length?vi.reduce((p,y)=>a.rec[y]>a.rec[p]?y:p,vi[0]):0};}
