// VØID_LOOM · OVERHEAD — la pieza (módulo común para la sala en directo y para el render).

// VØID_LOOM · OVERHEAD — la pieza en cinco movimientos, todo con el dato real del instante T0:
//  I   EL OBJETO (0–16)   el Starlink real que pasa sobre la sala, a 10 m; su destello real; su identidad
//  II  LA CUENTA (16–32)  la cámara se aleja y aparecen los demás: la cuenta real de máquinas a su alrededor
//  III LA ÓRBITA (32–54)  larga exposición mirando al sol que toca el borde de la Tierra; ciudades abajo
//  IV  EL DUEÑO (54–80)   la jaula entera; cada máquina toma el color de su dueño; silencio; se apaga todo lo que no es de uno
//  V   ECO (80–94)        lo que queda; la línea de la máquina
import * as THREE from './vendor/three.js';
import { crear } from './ascension.js';
import { crearSatelite, entorno } from './satelite.js';
export const DUR=94;
// opts: {canvas (WebGL), lienzo (2D de salida), w, h, lat, lon, tle (texto), duenos, estrellas, vivo}
export async function crearPieza(opts){
const {lat=41.39, lon=2.17, duenos, estrellas} = opts; let W=opts.w, H=opts.h;
const cielo=new OverheadCielo.Cielo(lat,lon); cielo.carga(opts.tle, duenos);
const cv=opts.canvas, E=await crear({canvas:cv,w:W,h:H,sats:cielo.sats,estrellas});
const K=E.K, V=(o)=>new THREE.Vector3(o.x,o.y,o.z);
const ease=(x)=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, cl=(x)=>Math.min(1,Math.max(0,x)), mix=(a,b,k)=>a+(b-a)*k, seg=(t,a,b)=>cl((t-a)/(b-a));

// el elegido de cada vuelta: el Starlink iluminado más cerca del cénit de la sala en el instante T0 (dato en directo)
let T0=0, elegido=-1, S0=null, f=null;
function vuelta(t0){ T0=t0; const e0=cielo.todas(new Date(T0)); const sala0=V(e0.sala), up0=sala0.clone().normalize(); let mejor=-2; elegido=-1;
  cielo.sats.forEach((s,i)=>{ if(s.familia!=='STARLINK'||e0.L[i]<.9) return; const p=new THREE.Vector3(e0.P[i*3],e0.P[i*3+1],e0.P[i*3+2]); const c=p.clone().sub(sala0).normalize().dot(up0); if(c>mejor){ mejor=c; elegido=i; } });
  if(elegido<0) cielo.sats.forEach((s,i)=>{ if(elegido<0&&s.familia==='STARLINK'&&e0.L[i]>=0) elegido=i; });   // de noche cerrada: el más cercano aunque esté en sombra
  S0=cielo.sats[elegido]; f=duenos[S0.id]&&duenos[S0.id][1]?new Date(duenos[S0.id][1]):null; cuentaPrev=0; envT=null; window.eventos=[];
  return {nombre:S0.nombre, id:S0.id, lanzado:f}; }
const total=cielo.sats.length, deUno=cielo.sats.filter(s=>s.grupo==='SPACEX').length;

// escena cercana
const SC=new THREE.Scene(), sat=crearSatelite(); SC.add(sat);
const sol=new THREE.DirectionalLight(0xfff4e8,7); sol.castShadow=true; sol.shadow.mapSize.set(2048,2048); Object.assign(sol.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:80}); SC.add(sol,sol.target);
SC.add(new THREE.HemisphereLight(0x05060a,0x1a2438,1.2));
let envT=null;

// MATRIZ
const ov=opts.lienzo; ov.width=W; ov.height=H; const ox=ov.getContext('2d');
function matriz(x,t,x0,y0,cel,k,al,col='236,240,248'){ for(let i=0;i<t.length;i++){ const g=glifoM(t[i]); if(!g) continue;
  for(let r=0;r<7;r++) for(let c=0;c<5;c++){ if(!(Math.floor(g/2**(34-(r*5+c)))%2)) continue;
    const h=((i*131+r*17+c*7)%97)/97, vis=Math.max(0,Math.min(1,(k*1.15-(i+h*.8)/t.length)*14)); if(vis<=0) continue;
    x.fillStyle='rgba('+col+','+(al*vis)+')'; const s=cel*.8; x.fillRect(x0+i*cel*6.2+c*cel+(cel-s)/2,y0+r*cel+(cel-s)/2,s,s); }
  if('ÁÉÍÓÚ'.includes(t[i])){ const vis=Math.max(0,Math.min(1,(k*1.15-i/t.length)*14)); x.fillStyle='rgba('+col+','+(al*vis)+')'; const s=cel*.8;
    x.fillRect(x0+i*cel*6.2+3*cel+(cel-s)/2,y0-2.6*cel,s,s); x.fillRect(x0+i*cel*6.2+2*cel+(cel-s)/2,y0-1.6*cel,s,s); } } }
const MES=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];

window.eventos=[]; let cuentaPrev=0, sPrev=-1;
function frame(s){
  const t=T0+s*1000, e=opts.vivo?cielo.todasRapido(new Date(t)):cielo.todas(new Date(t));
  const dtF=sPrev<0||s<sPrev?1/30:Math.min(.1,s-sPrev); sPrev=s;
  const i=elegido, P=new THREE.Vector3(e.P[i*3],e.P[i*3+1],e.P[i*3+2]), Vv=new THREE.Vector3(e.V[i*3],e.V[i*3+1],e.V[i*3+2]);
  const up=P.clone().normalize(), fw=Vv.clone().addScaledVector(up,-Vv.dot(up)).normalize(), lado=fw.clone().cross(up).normalize(), solD=V(e.sol.u);
  // el satélite: orientación real y alas siguiendo al sol
  sat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fw,up,lado));
  const sl=solD.clone().addScaledVector(lado,-solD.dot(lado)).normalize(), ang=Math.atan2(sl.dot(fw),sl.dot(up));
  sat.children.filter(c=>c.isGroup).forEach(a=>{ a.rotation.set(0,0,0); a.rotateZ(-ang); });
  const refl=sl.clone().multiplyScalar(2*sl.dot(solD)).sub(solD).normalize();
  if(!envT){ envT=entorno(E.R,solD,up.clone().negate()); SC.environment=envT; }

  let pos, mira, camUp=up, fov=40, foco=1e6, ap=0, exposicion=0, colorDueno=0, soloDueno=0, verCerca=true, estela=60, expo=1.35;
  // ---------- I · EL OBJETO: la cámara orbita despacio a 9–12 m y cruza el reflejo del sol (el destello) hacia los 8 s
  // ---------- II · LA CUENTA: se aleja exponencialmente de 12 m a 900 km mirando siempre al elegido
  if(s<32){
    const giro=mix(-.55,.5,ease(seg(s,0,16))), dM=s<16?mix(9,12,s/16):12*Math.pow(900000/12,ease(seg(s,16,31)));
    const dir=refl.clone().applyAxisAngle(sl,giro).addScaledVector(lado,.28).normalize();
    const camRel=dir.multiplyScalar(dM);                                   // metros
    sat.position.copy(camRel).negate(); sol.position.copy(sat.position).addScaledVector(solD,40); sol.target.position.copy(sat.position);
    pos=P.clone().addScaledVector(camRel,.001).multiplyScalar(K);
    const obj=camRel.clone().negate().addScaledVector(lado,s<16?2.2:2.2*Math.max(0,1-(dM-12)/40));
    mira=pos.clone().addScaledVector(obj.normalize(),1); fov=s<16?40:mix(40,56,seg(s,16,31)); verCerca=dM<4000;
    foco=Math.max(.01,dM/1000); ap=s<16?0:mix(.0,.9,seg(s,16.5,20))*(1-seg(s,28,31));
    estela=s<16?30:mix(12,70,seg(s,22,31)); expo=(s<16?1.05:1.3)*(s<1.2?s/1.2:1);
  }
  // ---------- III · LA ÓRBITA: a 1.500 km sobre el elegido, mirando al sol que roza el limbo; larga exposición
  else if(s<54){
    const k=ease(seg(s,32,40)), alt=mix(900,1500,k);
    const solH=solD.clone().addScaledVector(up,-solD.dot(up)).normalize();
    pos=P.clone().addScaledVector(up,alt-550).addScaledVector(solH,-mix(0,600,k)).multiplyScalar(K);
    const d=solD.clone().addScaledVector(up,-mix(.15,.42,k)).normalize(); mira=pos.clone().addScaledVector(d,1);
    fov=mix(56,62,k); exposicion=s<34?0:Math.pow(.25,dtF); verCerca=false; estela=110; expo=1.25;
  }
  // ---------- IV · EL DUEÑO y V · ECO: la jaula
  else {
    const k=ease(seg(s,54,66)), dist=Math.exp(mix(Math.log(9000),Math.log(76000),k));
    const d=up.clone().multiplyScalar(.5).add(solD.clone().multiplyScalar(-.25)).addScaledVector(new THREE.Vector3(0,0,1),.55).normalize();
    pos=d.multiplyScalar(dist*K); mira=new THREE.Vector3(0,0,0).addScaledVector(lado,mix(0,-500,k)); camUp=new THREE.Vector3(0,0,1); fov=mix(36,56,k); verCerca=false; estela=120;
    colorDueno=ease(seg(s,58,64)); soloDueno=s<70?0:ease(seg(s,70,71.2)); expo=1.2*(s>DUR-3?Math.max(0,(DUR-s)/3):1);
  }
  // operador: una deriva de cámara en mano, distinta en cada movimiento (respira; nunca es un raíl)
  const amp=s<16?.014:s<32?.009:s<54?.004:.0025, der=mira.clone().sub(pos).normalize().cross(camUp).normalize(), arr=der.clone().cross(mira.clone().sub(pos).normalize());
  const n1=Math.sin(s*.71+1.3)*.6+Math.sin(s*1.37+.4)*.3+Math.sin(s*2.9)*.1, n2=Math.sin(s*.53+2.1)*.6+Math.sin(s*1.13+.9)*.3+Math.sin(s*3.3+1.)*.1;
  const dist=mira.distanceTo(pos); mira=mira.clone().addScaledVector(der,n1*amp*dist).addScaledVector(arr,n2*amp*dist);
  // el foco: el fondo se difumina detrás del objeto y se aclara al alejarse
  const desenfoque=s<16?.9:s<32?.9*(1-seg(s,16,20)):0;
  e.estela=estela; E.mueve(e);
  E.dibuja({t,pos,mira,up:camUp,fov,foco,ap,cerca:SC,verCerca,exposicion,colorDueno,soloDueno,expo,desenfoque});

  // ---------- la máquina escribe
  ox.clearRect(0,0,W,H); ox.drawImage(cv,0,0); const cel=H/200;
  const alt=Math.round(P.length()-6378.137);
  if(s<16){ const k=seg(s,3,8), a=Math.min(1,(15.5-s)/1.5);
    matriz(ox,S0.nombre+' · '+alt+' KM · SPACEX',W*.06,H*.83,cel,k,.9*a);
    if(f) matriz(ox,'LANZADO EL '+f.getUTCDate()+' '+MES[f.getUTCMonth()]+' '+f.getUTCFullYear()+' · AHORA, SOBRE ESTA SALA',W*.06,H*.83+cel*11,cel,seg(s,5,10),.55*a); }
  // la cuenta real: cuántas máquinas hay dentro de la esfera que la cámara abarca
  if((s>=16&&s<34)||(s>=54&&s<69)){ const rKm=Math.max(.02,pos.distanceTo(P.clone().multiplyScalar(K))*10*1.1); let n=0;
    for(let j=0;j<total;j++){ if(e.L[j]<0) continue; const dx=e.P[j*3]-P.x, dy=e.P[j*3+1]-P.y, dz=e.P[j*3+2]-P.z; if(dx*dx+dy*dy+dz*dz<rKm*rKm) n++; }
    if(s>=54&&n<cuentaPrev) cuentaPrev=n; if(n>cuentaPrev) window.eventos.push({t:s,tipo:'cuenta',n,dn:n-cuentaPrev}); cuentaPrev=n;
    const a=s<40?Math.min(1,(s-16)/1)*Math.min(1,(33.5-s)/1.5):Math.min(1,(s-54)/1)*Math.min(1,(68.6-s)/.6);
    matriz(ox,miles(n),W*.06,H*.80,cel*1.9,1,.95*a); matriz(ox,n===1?'MÁQUINA':'MÁQUINAS',W*.06,H*.80+cel*16,cel,1,.5*a); }
  if(s>=72){ const a=Math.min(1,(DUR-.5-s)/2.5);
    matriz(ox,miles(deUno)+' DE LAS '+miles(total)+' MÁQUINAS',W*.06,H*.80,cel,seg(s,72,77),.92*a);
    matriz(ox,'SON DE UN SOLO DUEÑO',W*.06,H*.80+cel*11,cel,seg(s,74,79),.6*a); }
  window.info={sat:S0.nombre,alt,n:cuentaPrev};
  return {alt,cuenta:cuentaPrev}; }
function resize(w,h){ W=w; H=h; ov.width=w; ov.height=h; E.resize(w,h); }
return { frame, vuelta, resize, cielo, total, deUno, get elegido(){ return S0; } };
}
