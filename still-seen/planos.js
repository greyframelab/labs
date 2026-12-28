// camara: entra por la cabeza, abre, se queda quieta cuando muere y luego busca donde hay algo encendido
const ez=k=>k*k*(3-2*k),rnd=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export function planos(S,vuelta=0){const {pa,m,cab,a}=S,[b0,b1,t0,t1]=m.b,an=b1-b0,al=t1-t0,q=rnd([...a.id].reduce((k,c)=>k*33+c.charCodeAt(0)|0,5)+vuelta*7919);const G=[1280,720,1.0],lado=()=>q()<.5?-1:1;
 const X=(k)=>b0+an*k,zc=Math.min(3.3,Math.max(2.1,1050/Math.max(300,al*.42))),abre=[1280+(((b0+b1)/2)-1280)*.4,716,an<900?1.16:1.0];
 const cerca=()=>{const o=Math.floor(q()*4);const z=[2.35,1.95,1.75,1.6][o]*(an<900?1.12:1),c=[[cab[0]-an*.06,cab[1]+90],[X(.68),t0+al*.38],[X(.30),t0+al*.44],[X(.5),t0+al*.62]][o];return{o,c:[c[0],Math.min(c[1]+40,860),z]};};
 const P=[[0,[cab[0]-40,cab[1]+70,zc],abre,1],[pa.muere,abre,[abre[0]+8,abre[1]-6,abre[2]*1.06],0]];const D=pa.fin-pa.ini,n=pa.primero?Math.max(3,Math.round(D/5.2)):2;
 // el primer registro se ve donde cae
 const pr=S.REG.find(r=>!r.v&&(!a.obs||r.o));let u=-1;for(let i=0;i<n;i++){const t=pa.ini+D*i/n;let c;if(i===0&&pr){const x=pr.x,y=Math.min(840,pr.ye+110);P.push([t,[x-120,y,1.85],[x-30,y+8,1.72],0]);continue;}
  if(i===n-1||(i===Math.floor(n*.6)&&n>3)){P.push([t,[abre[0],abre[1],abre[2]*1.10],abre,0]);continue;}do c=cerca();while(c.o===u);u=c.o;const d=lado()*(30+q()*50);P.push([t,[c.c[0]+d,c.c[1],c.c[2]*1.05],[c.c[0]-d,c.c[1]+10,c.c[2]*.96],0]);}
 const ult=P[P.length-1][2];P.push([pa.fin,ult,[ult[0]+20,ult[1]-30,ult[2]*1.16],1]);
 return t=>{let i=P.length-1;while(i&&t<P[i][0]-1e-6)i--;const p=P[i],f=i<P.length-1?P[i+1][0]:pa.dur;let k=Math.min(1,(t-p[0])/(f-p[0]));if(p[3])k=ez(k);const L=Math.log,z=Math.exp(L(p[1][2])+(L(p[2][2])-L(p[1][2]))*k),kz=Math.abs(p[2][2]-p[1][2])>.3?(1/z-1/p[1][2])/(1/p[2][2]-1/p[1][2]):k;
  let gl=0;for(const g of S.REG)if(!g.v&&g.j===0&&g.n>=9&&t>=g.t&&t<g.t+.12)gl=1-(t-g.t)/.12;if(t>=pa.muere&&t<pa.muere+.25)gl=1;
  return{t,cam:[p[1][0]+(p[2][0]-p[1][0])*kz,p[1][1]+(p[2][1]-p[1][1])*kz,z],gl,fade:Math.min(1,t/.8,Math.max(0,(pa.dur-t)/.9))};};}
