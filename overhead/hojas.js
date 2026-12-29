// VØID_LOOM · OVERHEAD 7 — HOJAS: el cielo cortado en láminas de cristal.
// Cada plano orbital real (satélites que comparten dueño, inclinación y nodo) es una hoja; su color dice de quién es. La cámara está en la sala
// y mira hacia arriba. Posiciones, planos, dueños, luces de ciudad y acimut del sol: reales, a la hora real y a su velocidad.
// LICENCIAS: altura ×5,5, tamaño de las máquinas, cristal, tubos, y un crepúsculo permanente (la luz del horizonte sigue el acimut del sol, no su altura).
import * as THREE from './vendor/three.js';
import { crearSatelite } from './satelite.js';
export const NOMBRE_DUENO = { SPACEX: 'SPACEX', ONEWEB: 'ONEWEB', AMAZON: 'AMAZON', CHINA: 'CHINA', RUSIA: 'RUSIA', MILITAR: 'EJÉRCITO DE EE. UU.', EUROPA: 'EUROPA', RESTO: 'OTROS' };
export const CICLO = 100, BAR = CICLO / 36, CORTE = 26 * BAR, ABRE = 26.27 * BAR, VUELVE = 31 * BAR, PASOS = [[7 * BAR, 10.5], [19 * BAR, 10.5]];

export async function crearHojas(o){
const lat=o.lat??41.39,lon=o.lon??2.17;let W=o.w||960,H=o.h||540;
const G=['SPACEX','ONEWEB','AMAZON','CHINA','RUSIA','MILITAR','EUROPA','RESTO'];
const COL=['#4f7dff','#ff8a14','#2dff8a','#ff2414','#8a2bff','#ff2bd6','#00d5ff','#9aa8c0'].map(c=>new THREE.Color(c));
const cielo=new OverheadCielo.Cielo(lat,lon);cielo.carga(o.tle,o.duenos);const est=o.estrellas;
const e=cielo.todas(new Date(o.cuando||Date.now())), N=cielo.sats.length, EX=5.5;
const V3=THREE.Vector3, U=new V3(e.sala.x,e.sala.y,e.sala.z).normalize(), sol=new V3(e.sol.u.x,e.sol.u.y,e.sol.u.z).normalize();
const norte=new V3(0,0,1).addScaledVector(U,-U.z).normalize(), este=norte.clone().cross(U);
const R=new THREE.WebGLRenderer({canvas:o.canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!o.preservar}); R.setSize(W,H,false); R.autoClear=false; 
const cam=new THREE.PerspectiveCamera(60,W/H,.004,100);
const planos=new Map(), sats=[];
for(let i=0;i<N;i++){ if(e.L[i]<0) continue; const x=new V3(e.P[i*3],e.P[i*3+1],e.P[i*3+2]), v=new V3(e.V[i*3],e.V[i*3+1],e.V[i*3+2]);
  const alt=x.length()-6378.137; if(!(alt>150&&alt<2200)) continue; const g=Math.max(0,G.indexOf(cielo.sats[i].grupo||'RESTO'));
  const h=x.clone().cross(v).normalize(), inc=Math.acos(h.z)*57.2958, nodo=(Math.atan2(h.x,-h.y)*57.2958+360)%360, ra=1+alt/6378.137*EX, p=x.clone().normalize().multiplyScalar(ra);
  const sx={h,g,i,q:null};sats.push(sx);
  const k=g+':'+Math.round(inc/2)+':'+Math.round(nodo/5)%72+':'+(g===0?0:Math.round(alt/60)); let q=planos.get(k); if(!q) planos.set(k,q={g,h:new V3(),n:0,ra:0,i,m:[]}); q.m.push(sx); q.h.add(h); q.n++; q.ra+=ra; }
const PL=[...planos.values()].filter(q=>q.n>=(q.g===0?14:3)).map(q=>({g:q.g,h:q.h.normalize(),n:q.n,ra:q.ra/q.n,i:q.i,m:q.m}));
const NO=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n3(p);p*=2.03;a*=.5;}return r;}
// ¿la Tierra tapa este punto?
bool tapa(vec3 C,vec3 P){vec3 d=P-C;float L=length(d);d/=L;float b=dot(C,d),q=b*b-dot(C,C)+1.;if(q<0.)return false;float t=-b-sqrt(q);return t>0.&&t<L;}
vec3 cieloC(vec3 d,vec3 u,vec3 s){float el=dot(d,u),az=max(0.,dot(normalize(d-u*el),normalize(s-u*dot(s,u))));
 vec3 c=vec3(.0025,.004,.010)*(1.+2.*exp(-max(el,0.)*3.));
 c+=(vec3(1.,.30,.07)*exp(-max(el,0.)*20.)+vec3(.55,.20,.22)*exp(-max(el,0.)*8.)*.35+vec3(.05,.13,.34)*exp(-max(el,0.)*3.6)*.6)*(.10+.9*pow(az,3.))*.42;return c;}`;
// cielo + estrellas + casquete
const S=new THREE.Scene(), Uu={value:U},Us={value:sol},Ug={value:e.g},Ur={value:1.001},Uext={value:0},Udia={value:0};   // Udia: cerca de la sala siempre anochece; el día real de la Tierra aparece con la distancia
const luz=await new Promise(r=>new THREE.TextureLoader().load(o.luces||'memoria/luces.png',t=>{t.colorSpace=THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;r(t);}));
const fondo=new THREE.Mesh(new THREE.SphereGeometry(60,64,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{u:Uu,s:Us,gst:Ug,cr:Ur,luces:{value:luz}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`uniform vec3 u,s;uniform float gst,cr;uniform sampler2D luces;varying vec3 d;${NO}void main(){vec3 n=normalize(d);float el=dot(n,u);float aire=exp(-(cr-1.001)*16.);float hz=-sqrt(max(0.,1.-1./(cr*cr)));vec3 c=cieloC(n,u,s)*aire;
 if(cr<1.03&&el<hz+.004){float k=smoothstep(hz+.004,hz-.0,el);c=mix(c,vec3(.0008,.001,.0016),k);
  float pf=max(.004,hz+.012-el);vec3 h1=normalize(s-u*dot(s,u)),h2=cross(u,h1);vec2 g=vec2(dot(n,h1),dot(n,h2))/pf;float lum=0.,den=0.;vec3 pt=normalize(u+(h1*g.x+h2*g.y)*.001);float lo=atan(pt.y,pt.x)-gst;vec2 uvL=vec2(fract(lo/6.2831853+.5),asin(clamp(pt.z,-1.,1.))/3.14159265+.5);float real=max(0.,dot(textureLod(luces,uvL,0.).rgb,vec3(.33))-.08);real=smoothstep(0.,.62,real);
  for(int o=0;o<3;o++){float es=(o==0?2.6:o==1?5.2:10.4);vec2 G=g*es,ce=floor(G),fr=fract(G)-.5;float az=h3(vec3(ce,3.+float(o)));vec2 jt=(vec2(h3(vec3(ce,7.)),h3(vec3(ce,11.)))-.5)*.6;
   float zona=real;float an=max(length(fwidth(G)),1e-3);float r=length(fr-jt),p=smoothstep(max(.10,an*.9),0.,r)*min(1.,.22/(an*an+.05));lum+=p*step(1.-.62*zona,az)*(.5+2.*az*az)*step(.01,zona);den+=zona;}
  c+=mix(vec3(1.,.46,.14),vec3(1.,.80,.55),n3(vec3(g*3.,1.)))*(lum*1.15+den*.022)*smoothstep(hz+.004,hz-.004,el);}
 c+=vec3(1.,.48,.17)*exp(-abs(el-hz)*60.)*.07*aire;gl_FragColor=vec4(c,1.);}`})); fondo.renderOrder=-10;fondo.frustumCulled=false;S.add(fondo);
{const P=[],M=[];est.forEach(([ra,de,m])=>{const a=ra/57.2958,d=de/57.2958,v=new V3(Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d));P.push(v.x*50,v.y*50,v.z*50);M.push(m);});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('m',new THREE.Float32BufferAttribute(M,1));
 const p=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:{value:H/1080},u:Uu},vertexShader:`attribute float m;uniform float px;uniform vec3 u;varying float a;bool tp(vec3 C,vec3 d){float b=dot(C,d),q=b*b-dot(C,C)+1.;return q>0.&&b<0.;}void main(){if(tp(cameraPosition,normalize(position))||(length(cameraPosition)<1.01&&dot(normalize(position),u)<.02)){gl_Position=vec4(9.,9.,9.,1.);return;}float b=pow(10.,-.4*(m-1.));a=min(1.,b*2.5);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_PointSize=px*(1.8+min(4.,b*3.));}`,fragmentShader:`varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(vec3(.85,.9,1.)*a*exp(-dot(q,q)*4.),1.);}`}));p.frustumCulled=false;S.add(p);}
// LA TIERRA ENTERA: solo existe cuando la cámara sale de la sala (EL DUEÑO)
const tierra=new THREE.Group();{
 const g=new THREE.Mesh(new THREE.SphereGeometry(1,256,128),new THREE.ShaderMaterial({uniforms:{luces:{value:luz},sol:Us,kd:Udia},vertexShader:`varying vec3 vL,vW;void main(){vL=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D luces;uniform vec3 sol;uniform float kd;varying vec3 vL,vW;${NO}void main(){vec3 n=normalize(vW),V=normalize(cameraPosition-vW);vec2 uv=vec2(atan(vL.y,vL.x)/6.2831853+.5,asin(clamp(vL.z,-1.,1.))/3.14159265+.5);
   float mu=dot(n,sol),dia=smoothstep(-.08,.35,mu)*kd,noche=mix(1.,smoothstep(.12,-.10,mu),kd),l=max(0.,dot(textureLod(luces,uv,0.).rgb,vec3(.33))-.09)*1.1,fw=length(fwidth(vL));
   float a=n3(vL*650.),b=n3(vL*2100.),d=n3(vL*6500.);float te=mix(.5,a,1.-smoothstep(.0008,.003,fw))*.4+mix(.5,b,1.-smoothstep(.0002,.0009,fw))*.35+mix(.5,d,1.-smoothstep(.00007,.0003,fw))*.25;te=smoothstep(.34,.72,te);
   vec3 c=mix(vec3(1.,.47,.15),vec3(1.,.82,.58),te*l)*(pow(l,1.35)*(.25+3.4*te*te)+pow(l,4.)*1.4)*noche*1.9;
   float nb=smoothstep(.47,.76,fbm(vL*4.5+fbm(vL*2.7)*1.7));c=c*(1.-.55*nb)+vec3(.0025,.0045,.011)*(.6+noche)+vec3(.02,.05,.11)*dia*max(mu,0.)+vec3(.42,.48,.60)*nb*dia*max(mu,0.)*.55+vec3(.010,.013,.021)*nb*noche;
   float f=pow(1.-max(dot(n,V),0.),3.6);c+=mix(vec3(.035,.07,.20),vec3(.28,.55,1.),dia)*f*(.35+dia*1.5);gl_FragColor=vec4(c,1.);}`}));
 const at=new THREE.Mesh(new THREE.SphereGeometry(1.06,192,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms:{sol:Us,kd:Udia},vertexShader:`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sol;uniform float kd;varying vec3 vW;void main(){vec3 C=cameraPosition,V=normalize(vW-C),P=C+V*(-dot(C,V));float h=length(P)-1.;if(h<0.)discard;float mu=dot(normalize(P),sol),a=exp(-h/.012),z=smoothstep(-.28,.2,mu),oc=exp(-pow((mu+.03)/.13,2.));vec3 c=(vec3(.2,.45,1.)*(1.-oc*.7)+vec3(1.,.38,.14)*oc*1.4)*a*z*2.3*kd+vec3(.08,.20,.30)*a*.22;gl_FragColor=vec4(c*smoothstep(.06,.035,h),1.);}`}));
 tierra.add(g);S.add(at);S.add(tierra);tierra.visible=at.visible=false;tierra.at=at;g.renderOrder=-1;at.renderOrder=0;}
// techo: todos los planos, como película fina
const VH=`vec3 u=normalize(cross(eje,abs(eje.z)<.98?vec3(0,0,1):vec3(1,0,0))),v=cross(eje,u);`;
function rejilla(ns,nr){const p=[],ix=[];for(let i=0;i<=ns;i++)for(let j=0;j<=nr;j++)p.push(i/ns*6.2831853,j/nr,0);for(let i=0;i<ns;i++)for(let j=0;j<nr;j++){const a=i*(nr+1)+j,b=a+nr+1;ix.push(a,b,a+1,b,b+1,a+1);}return [p,ix];}
const Ulej={value:1},Usolo={value:0},Upres={value:1};
{const [p,ix]=rejilla(256,1),g=new THREE.InstancedBufferGeometry(),L=PL;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
 g.setAttribute('eje',new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(q=>[q.h.x,q.h.y,q.h.z])),3));g.setAttribute('d',new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q,i)=>[q.ra,q.n,q.g,(i*.618)%1])),4));g.instanceCount=L.length;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{col:{value:COL},sol:Us,k:Ulej,solo:Usolo,ext:Uext},
 vertexShader:`attribute vec3 eje;attribute vec4 d;uniform float ext;varying vec3 vW,vN;varying vec4 vD;varying float y;void main(){${VH}float r=d.x-mix(.12,.20,ext)*(1.-position.y);vec3 p=(u*cos(position.x)+v*sin(position.x))*r;vW=p;vN=eje;vD=d;y=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 col[8],sol;uniform float k,solo,ext;varying vec3 vW,vN;varying vec4 vD;varying float y;${NO}void main(){if(tapa(cameraPosition,vW))discard;int g=int(vD.z+.5);vec3 V=normalize(cameraPosition-vW);float nv=abs(dot(normalize(vN),V));float w=max(fwidth(y),1e-4);
 vec3 c=mix(col[g],.5+.5*cos(6.283*(nv+vD.w*.4+vec3(0.,.33,.67))),.3)*(g==0?.006:.012)/(nv+.12)*(pow(clamp(y,0.,1.),2.)+(1.-smoothstep(0.,w*1.5,1.-y))*1.6);gl_FragColor=vec4(min(c*k*(g==0?1.+solo*2.6*(1.-.72*ext):1.-solo)*(1.-.45*ext),vec3(3.)),1.);}`}));m.frustumCulled=false;m.renderOrder=1;S.add(m);}
// hojas candidatas: todas las de los demás dueños y una selección fija de SpaceX
const HJ=PL.map((q,i)=>({q,i})).filter(o=>o.q.g>0||(o.q.m.length>13&&(o.i*7)%29===0)).map(o=>{const h=o.q.h,u=h.clone().cross(Math.abs(h.z)<.98?new V3(0,0,1):new V3(1,0,0)).normalize(),v=h.clone().cross(u);const cc=COL[o.q.g],hs={};cc.getHSL(hs);const c2=new THREE.Color().setHSL((hs.h+[.09,-.10,.16,-.05][o.i%4]+1)%1,Math.min(1,hs.s),Math.min(.62,hs.l*1.05));return {...o,u,v,cc,c2,w:0,z:9,ac:0,hw:1.6,cab:-9,cola:-9,ini:0,fin:0,golpe:0};});
for(const h of HJ)for(const s of h.q.m)s.q=h;
let vivo;
{const g=new THREE.InstancedBufferGeometry(),qp=[],qi=[];[[-1,-.25,.42],[.25,1,.42],[-.16,.16,.2]].forEach(([a,b,hh],t)=>{const o=qp.length/3;qp.push(a,-hh,t,b,-hh,t,b,hh,t,a,hh,t);qi.push(o,o+1,o+2,o,o+2,o+3);});
 g.setAttribute('position',new THREE.Float32BufferAttribute(qp,3));g.setIndex(qi);const aC=new THREE.InstancedBufferAttribute(new Float32Array(sats.length*3),3),aL=new THREE.InstancedBufferAttribute(new Float32Array(sats.length*2),2),aQ=new THREE.InstancedBufferAttribute(new Float32Array(sats.map(s=>s.q?(s.g?2.5:1.35):1)),1);aC.setUsage(THREE.DynamicDrawUsage);aL.setUsage(THREE.DynamicDrawUsage);g.setAttribute('c',aC);vivo=(e)=>{for(let k=0;k<sats.length;k++){const i=sats[k].i,j=i*3,x=e.P[j],y=e.P[j+1],z=e.P[j+2],r=Math.hypot(x,y,z),H=sats[k].q,f=H?H.q.ra/r:(1+(r/6378.137-1)*EX)/r;aC.array[k*3]=x*f;aC.array[k*3+1]=y*f;aC.array[k*3+2]=z*f;let v=e.L[i]<0||r>8600?-1:e.L[i],de=0;if(H&&v>=0){const a=arcoDe(H,x,y,z);if(a>H.cab||a<H.cola)v=-1;else de=H.cab<H.hw?Math.exp(-(H.cab-a)*9):0;}aL.array[k*2]=v;aL.array[k*2+1]=de;}aC.needsUpdate=true;aL.needsUpdate=true;};g.setAttribute('h',new THREE.InstancedBufferAttribute(new Float32Array(sats.flatMap(s=>[s.h.x,s.h.y,s.h.z,s.g])),4));g.setAttribute('l',aL);g.setAttribute('q',aQ);g.instanceCount=sats.length;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{col:{value:COL},solo:Usolo,pres:Upres,ext:Uext},vertexShader:`attribute vec3 c;attribute vec4 h;attribute vec2 l;attribute float q;uniform float ext;varying float vL,vG,vT,vD;varying vec3 vW;void main(){if(l.x<0.){gl_Position=vec4(9.,9.,9.,1.);return;}vD=l.y;vec3 up=normalize(c),ej=normalize(h.xyz),av=cross(ej,up);vec3 p=c+(ej*position.x+av*position.y)*.0030*(h.w<.5?1.:1.6)*q*(1.+l.y*.8)*(1.+.9*ext);vW=p;vL=l.x;vG=h.w;vT=position.z;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 col[8];uniform float solo,pres;varying float vL,vG,vT,vD;varying vec3 vW;${NO}void main(){if(tapa(cameraPosition,vW))discard;vec3 b=mix(col[int(vG+.5)],vec3(1.),vG<.5?.55:.25);gl_FragColor=vec4((vT>1.5?vec3(1.):b)*(.38+1.25*vL)*(vG<.5?1.+solo*.8:1.-solo)*pres*(1.+vD*4.),1.);}`}));m.frustumCulled=false;m.renderOrder=2;S.add(m);}
// hojas de cristal cercanas
const [gp,gi]=rejilla(720,1), gC=new THREE.BufferGeometry();gC.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gC.setIndex(gi);
const uni={eje:{value:new V3()},d:{value:new THREE.Vector4()},fase:{value:0},ancho:{value:.4},gr:{value:.012},c0:{value:null},g0:{value:null},g1:{value:null},g2:{value:null},res:{value:new THREE.Vector2(W,H)},col:{value:new THREE.Color()},col2:{value:new THREE.Color()},u:Uu,s:Us,dens:{value:1},parte:{value:0},peso:{value:1},arco:{value:new V3()},corte:{value:0},ext:Uext};
const Mcr=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthTest:false,depthWrite:false,uniforms:uni,
 vertexShader:`uniform vec3 eje;uniform vec4 d;uniform float ancho,gr,parte;varying vec3 vW,vN;varying vec2 vP;
 void main(){${VH}float a=position.x,y=position.y;vec3 rd=u*cos(a)+v*sin(a),p;if(parte<.5){p=rd*(d.x-ancho*(1.-y));vN=eje;}else{float r=parte<1.5?d.x:d.x-ancho;p=rd*r+eje*(y-.5)*gr;vN=rd;}vW=p;vP=vec2(a,y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 col,col2,u,s,eje;uniform vec4 d;uniform float fase,dens,parte,ancho,peso,corte,ext;uniform vec3 arco;float rel(float a){return mod(a-arco.x+3.14159265,6.2831853)-3.14159265;}uniform vec2 res;uniform sampler2D g0,g1,g2;varying vec3 vW,vN;varying vec2 vP;${NO}
 vec3 fondoB(vec2 q,float f){q=clamp(q,.002,.998);return f<1.?mix(texture2D(g0,q).rgb,texture2D(g1,q).rgb,f):mix(texture2D(g1,q).rgb,texture2D(g2,q).rgb,f-1.);}
 vec3 ent(vec3 r){vec3 c=cieloC(r,u,s)*1.6*(1.-ext);float a=dot(r,s);c+=vec3(1.,.93,.84)*(pow(max(a,0.),90.)*3.+pow(max(a,0.),9.)*.10);c+=vec3(.5,.62,1.)*smoothstep(.985,1.,abs(dot(r,normalize(cross(s,u)+u*.6))))*.5*(1.-.7*ext);return c;}
 void main(){float an=rel(vP.x);if(an>arco.z||an<arco.y)discard;float filoC=corte*exp(-(arco.z-an)*85.)+.13*corte*exp(-(arco.z-an)*9.);if(tapa(cameraPosition,vW))discard;vec3 V=normalize(cameraPosition-vW),Nn=normalize(vN);if(dot(Nn,V)<0.)Nn=-Nn;float nv=max(dot(Nn,V),0.);vec2 q=gl_FragCoord.xy/res;float y=clamp(vP.y,0.,1.);
 vec3 pr=vec3(cos(vP.x),sin(vP.x),0.);float nb=fbm(pr*5.+vec3(0.,0.,y*1.4+d.w*17.));
 if(parte>.5){ // el canto: la luz atrapada dentro sale por aquí
  float es=n3(vec3(pr.xy*22.,y*3.+d.w*9.)),fi=n3(vec3(pr.xy*9.,y*26.));float bo=pow(abs(y*2.-1.),5.);vec3 c=mix(col,vec3(1.),.12)*(.06+1.5*pow(es*fi,2.)*3.+.30*bo*(.3+es))+vec3(1.,.95,.9)*pow(es,6.)*1.6+ent(reflect(-V,Nn))*.6;float lz=.35+1.2*pow(max(0.,dot(normalize(vW),s)*.5+.5),2.);
  float b=smoothstep(0.,.12,y)*smoothstep(1.,.88,y);vec3 dt=fondoB(q+(viewMatrix*vec4(Nn,0.)).xy*.03,1.2)*mix(col,vec3(1.),.3)*.6;c+=mix(col,vec3(1.),.6)*filoC*2.2;gl_FragColor=vec4(mix(texture2D(g0,q).rgb,dt+c*lz*(parte<1.5?1.:.55),peso),1.);return;}
 float n=d.y,sec=fract((vP.x-fase)/6.2831853*n),paso=6.2831853/n;float db=min(sec,1.-sec)*paso*d.x;       // junta: una por satélite real
 float w=max(fwidth(vP.y),1e-5)*1.2,wa=max(fwidth(vP.x)*d.x,1e-5);
 // refracción: cristal con ondulación, prisma hacia los bordes
 vec3 Nv=(viewMatrix*vec4(Nn,0.)).xyz;float bis=1.-smoothstep(0.,.10,min(y,1.-y));
 vec2 on=vec2(n3(pr*11.+y*3.)-.5,n3(pr*11.+y*3.+7.)-.5);vec2 of=(Nv.xy*(.020+.05*bis)+on*.012)*(1.2-nv);
 float fr=clamp(.25+1.55*smoothstep(.30,.72,nb)*(1.-y*.4),0.,2.);
 vec3 b=vec3(fondoB(q+of*1.0,fr).r,fondoB(q+of*1.28,fr).g,fondoB(q+of*1.6,fr).b);
 float gro=1./(nv+.22);                                       // camino dentro del cristal
 vec3 t1=mix(col,col2,smoothstep(.15,.95,y+(nb-.5)*.9));      // color espectral difuminado
 vec3 abso=exp(-(1.-t1)*dens*.42*gro*(.3+.7*nb));
 float la=(.20+1.1*pow(max(0.,dot(normalize(vW),s)*.5+.5),2.))*(1.-.45*ext);
 vec3 c=b*abso;
 c+=t1*la*dens*(.003+.10*pow(smoothstep(.50,.92,nb),1.8)+.15*pow(y,9.)+.05*pow(1.-y,9.))*gro*.5;
 float F=.04+.96*pow(1.-nv,5.);c+=ent(reflect(-V,Nn))*F*1.2;
 float filo=(1.-smoothstep(0.,w*1.6,1.-y))+.5*(1.-smoothstep(0.,w*1.6,y));c+=mix(t1,vec3(1.),.45)*filo*la*1.1;
 float ju=1.-smoothstep(wa*.8,wa*1.8+.0009,db);c=mix(c,c*.25+mix(t1,vec3(1.),.3)*.10*la,ju*(1.-.9*ext));c+=t1*exp(-db*90.)*.10*la;
 c+=mix(t1,vec3(1.),.55)*filoC*1.5;if(!(dot(c,c)<1e8))c=vec3(0.);gl_FragColor=vec4(mix(texture2D(g0,q).rgb,max(c,0.),peso),1.);}`});
const hoja=new THREE.Mesh(gC,Mcr);hoja.frustumCulled=false;const Sh=new THREE.Scene();Sh.add(hoja);
// tubos y cables detrás de cada hoja
const tp=[],ti=[],TA=480,TB=7;for(let i=0;i<=TA;i++)for(let j=0;j<=TB;j++)tp.push(i/TA*6.2831853,j/TB*6.2831853,0);for(let i=0;i<TA;i++)for(let j=0;j<TB;j++){const a=i*(TB+1)+j,b=a+TB+1;ti.push(a,b,a+1,b,b+1,a+1);}
const gT=new THREE.InstancedBufferGeometry();gT.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));gT.setIndex(ti);
const TB_=[[-.03,.0060,0],[-.05,.0034,1],[-.062,.0034,0],[-.074,.0022,1],[-.16,.0095,0],[-.185,.0030,1],[-.29,.0050,0],[-.302,.0022,1]];
gT.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(TB_.flat()),3));gT.instanceCount=TB_.length;
const Mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:{eje:uni.eje,d:uni.d,col:uni.col,col2:uni.col2,u:Uu,s:Us,lado:{value:1},fase:uni.fase,peso:uni.peso,arco:uni.arco,velo:{value:1}},
 vertexShader:`attribute vec3 b;uniform vec3 eje;uniform vec4 d;uniform float lado;varying vec3 vW,vN,vB;varying vec2 vP;void main(){${VH}float a=position.x,t=position.y;float on=sin(a*37.+b.x*90.)*.0025*b.z+sin(a*13.+b.x*50.)*.004*b.z;vec3 rd=u*cos(a)+v*sin(a);vec3 n=rd*cos(t)+eje*sin(t);
  float col=step(.90,fract(a*d.y/6.2831853*3.))*(1.-b.z)*.35;vec3 p=rd*(d.x+b.x+on)+eje*lado*(.018+on)+n*b.y*(1.+col);vW=p;vN=n;vB=b;vP=vec2(a,t);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 col,col2,u,s;uniform vec4 d;uniform float peso,velo;varying vec3 vW,vN,vB;varying vec2 vP;uniform vec3 arco;float rel(float a){return mod(a-arco.x+3.14159265,6.2831853)-3.14159265;}${NO}void main(){float ang=rel(vP.x);if(ang>arco.z-.01||ang<arco.y)discard;if(tapa(cameraPosition,vW))discard;vec3 V=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,V)<0.)n=-n;vec3 r=reflect(-V,n);
  float an=fract(vP.x*d.y/6.2831853*(vB.z>.5?9.:3.));vec3 c=vec3(.03,.033,.04)*(.2+max(0.,dot(n,s))*1.0)+cieloC(r,u,s)*.42+vec3(1.,.93,.84)*pow(max(0.,dot(r,s)),30.)*.8;c+=mix(col2,vec3(1.),.2)*pow(1.-max(dot(n,V),0.),3.)*.09;
  if(vB.z<.5)c*=mix(1.,.35,step(.90,an)*step(an,.915)+step(.985,an));
  float pu=step(.5,vB.z)*smoothstep(.93,1.,fract(vP.x*7.+vB.x*31.+d.w*5.));c+=mix(col,vec3(1.),.5)*pu*3.;gl_FragColor=vec4(c,peso*peso*velo);}`});
const tubos=new THREE.Mesh(gT,Mt);tubos.frustumCulled=false;const St=new THREE.Scene();St.add(tubos);
// el satélite
const Sc=new THREE.Scene(),sat=crearSatelite(),gs=new THREE.Group();gs.add(sat);Sc.add(gs);
const lz=new THREE.DirectionalLight(0xffe9d2,6);Sc.add(lz,lz.target);Sc.add(new THREE.HemisphereLight(0x4a5a90,0x2a1a14,.55));const rim=new THREE.DirectionalLight(0x5f86ff,1.6);Sc.add(rim,rim.target);{const Se=new THREE.Scene();Se.add(new THREE.Mesh(new THREE.SphereGeometry(10,96,48),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{u:Uu,s:Us},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 u,s;varying vec3 d;void main(){vec3 n=normalize(d),h=normalize(s-u*dot(s,u)),l=cross(u,h);float el=dot(n,u),a=dot(n,h),b=dot(n,l);
 vec3 c=vec3(1.,.42,.14)*exp(-abs(el-.05)*7.)*(.15+1.6*pow(max(a,0.),2.))*2.2+vec3(.10,.17,.42)*max(el,0.)*.9;
 c+=vec3(1.,.55,.2)*smoothstep(.05,.0,abs(b-.45-el*.2))*step(0.,el)*3.+vec3(.35,.45,1.)*smoothstep(.07,.0,abs(b+.5+el*.3))*step(0.,el)*4.+vec3(1.,.9,.8)*smoothstep(.04,.0,abs(b+.05-el*.4))*step(.2,el)*5.+vec3(.9,.2,.5)*smoothstep(.05,.0,abs(b-.8))*step(0.,el)*2.;
 c+=vec3(.20,.09,.03)*smoothstep(0.,-.6,el);gl_FragColor=vec4(c,1.);}`})));const pm=new THREE.PMREMGenerator(R);Sc.environment=pm.fromScene(Se,0).texture;Sc.environmentIntensity=2.2;}

// ---- destinos de render (cambian con la resolución interna)
const hf={type:THREE.HalfFloatType};let A,B,D,q0,q1,bl;
const mk=(w,h)=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),hf);
function talla(w,h){W=Math.max(16,w|0);H=Math.max(16,h|0);
 [A,B,D,...(q0||[]),...(q1||[]),...(bl||[]).flat()].forEach(t=>t&&t.dispose());A=mk(W,H);B=mk(W,H);D=new THREE.WebGLRenderTarget(W,H);q0=[0,1].map(()=>mk(W/4,H/4));q1=[0,1].map(()=>mk(W/16,H/16));bl=[2,4,8,16,32].map(s=>[0,1].map(()=>mk(W/s,H/s)));
 R.setSize(W,H,false);uni.res.value.set(W,H);cam.aspect=W/H;}
const VQ=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);qs.add(qm);const pase=(m,t)=>{qm.material=m;R.setRenderTarget(t);R.render(qs,oc);};
const nd={depthTest:false,depthWrite:false,vertexShader:VQ};
const Mc=new THREE.ShaderMaterial({...nd,uniforms:{t:{value:null}},fragmentShader:`uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}`});
const Mb=new THREE.ShaderMaterial({...nd,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},fragmentShader:`uniform sampler2D t;uniform vec2 d;varying vec2 u;vec3 s(vec2 p){return min(texture2D(t,p).rgb,vec3(10.));}void main(){vec3 c=s(u)*.227+(s(u+d*1.38)+s(u-d*1.38))*.316+(s(u+d*3.23)+s(u-d*3.23))*.07;gl_FragColor=vec4(c,1.);}`});
const blur=(src,[x,y],n=2)=>{let s=src;for(let i=0;i<n;i++){Mb.uniforms.t.value=s.texture;Mb.uniforms.d.value.set(1/x.width,0);pase(Mb,y);Mb.uniforms.t.value=y.texture;Mb.uniforms.d.value.set(0,1/x.height);pase(Mb,x);s=x;}};
const Mf=new THREE.ShaderMaterial({...nd,uniforms:{t:{value:null},ex:{value:1},tt:{value:0},b0:{value:null},b1:{value:null},b2:{value:null},b3:{value:null},b4:{value:null}},fragmentShader:`uniform sampler2D t,b0,b1,b2,b3,b4;uniform float ex,tt;varying vec2 u;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 q=u-.5;float ca=dot(q,q)*.008;vec3 c=vec3(texture2D(t,u+q*ca).r,texture2D(t,u).g,texture2D(t,u-q*ca).b);c+=texture2D(b0,u).rgb*.05+texture2D(b1,u).rgb*.09+texture2D(b2,u).rgb*.09+texture2D(b3,u).rgb*.08+texture2D(b4,u).rgb*.07;
 c=aces(c*ex);c=pow(c,vec3(1./1.18));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);c*=1.-dot(q,q)*.75;float g=fract(sin(dot(gl_FragCoord.xy+fract(tt)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(c+g*.008,1.);}`});
const Mx=new THREE.ShaderMaterial({...nd,uniforms:{t:{value:null},px:{value:new THREE.Vector2()}},fragmentShader:`uniform sampler2D t;uniform vec2 px;varying vec2 u;float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){vec3 m=texture2D(t,u).rgb;float a=l(texture2D(t,u+vec2(-1,-1)*px).rgb),b=l(texture2D(t,u+vec2(1,-1)*px).rgb),c=l(texture2D(t,u+vec2(-1,1)*px).rgb),d=l(texture2D(t,u+vec2(1,1)*px).rgb),e=l(m);float mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d)));
 vec2 k=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078),q=1./(min(abs(k.x),abs(k.y))+r);k=clamp(k*q,-8.,8.)*px;vec3 A=.5*(texture2D(t,u+k*(1./3.-.5)).rgb+texture2D(t,u+k*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,u-k*.5).rgb+texture2D(t,u+k*.5).rgb);float lb=l(B);gl_FragColor=vec4(lb<mn||lb>mx?A:B,1.);}`});
// ---- GUION: 100 s por vuelta, 36 compases, el mismo reloj que la música (sonido.js). Consola y salida calculan lo mismo con la hora.
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);},gau=(t,c,w)=>Math.exp(-(((t-c)/w)**2)),G2=57.29578;
const h32=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;};
let VT={k:-1,az:235,s:1};
// EL DUEÑO, visto desde fuera: con el corte, la cámara está ya sobre la ciudad y se aleja de espaldas; con el golpe vuelven los colores y cae a la sala
const SALE=ABRE-.1,LEJOS=80,CAE=VUELVE+2.4,LLEGA=CAE+4.6;
const fuera=t=>t<CORTE+.35||t>LLEGA?0:t<LEJOS?.02+.98*Math.pow(sm(SALE-.6,LEJOS,t),1.7):t<CAE?1:1-(1-Math.pow(1-(t-CAE)/(LLEGA-CAE),2.2));
const guion=t=>({ext:fuera(t),az:VT.az+VT.s*(26*Math.sin((t-20)/100*6.28318)+7*Math.sin(t/50*6.28318)),el:26+24*gau(t,VT.alto,9)+3*Math.sin(t/25*6.28318),solo:t>CORTE&&t<VUELVE+.9?1-sm(VUELVE,VUELVE+.9,t):0,
 pres:.26+.74*sm(3.2*BAR,PASOS[0][0],t)*(1-sm(92,98.5,t)),luz:t>CORTE&&t<ABRE?.10:1+.55*gau(t,VUELVE+.25,.5)+.22*gau(t,PASOS[0][0],.5)+.18*gau(t,PASOS[1][0],.5)});
const dirL=(az,el)=>{az/=G2;el/=G2;return norte.clone().multiplyScalar(Math.cos(az)*Math.cos(el)).addScaledVector(este,Math.sin(az)*Math.cos(el)).addScaledVector(U,Math.sin(el)).normalize();};
const AN=.42,GR=.007,tm=new V3(),tq=new V3(),qb=new THREE.Quaternion(),mb=new THREE.Matrix4();cam.near=.004;uni.ancho.value=AN;uni.gr.value=GR;
const sala=(e)=>{U.set(e.sala.x,e.sala.y,e.sala.z).normalize();sol.set(e.sol.u.x,e.sol.u.y,e.sol.u.z).normalize();norte.set(0,0,1).addScaledVector(U,-U.z).normalize();este.copy(norte).cross(U);Ug.value=e.g;};
const qa=new THREE.Quaternion(),qc=new THREE.Quaternion(),ve=new V3(),vf=new V3();
// fuera de la sala: del cenit de la ciudad a un punto del lado de noche desde el que se ve el borde de luz
function lejos(g,t){const as=W/H,x=g.ext,cs=U.dot(sol);ve.copy(U).addScaledVector(sol,-cs);if(ve.lengthSq()<1e-4)ve.copy(este);ve.normalize();const an=2.2+.10*Math.sin(t*.21),L=sol.clone().multiplyScalar(Math.cos(an)).addScaledVector(ve,Math.sin(an)).applyAxisAngle(U,.10*Math.sin(t*.13+VT.k));
 const fv=as>1.2?52:62,ta=Math.tan(fv/2/G2)*Math.min(1,as),R1=Math.min(9.5,(1.42+.05*(t-LEJOS)/6+.50*sm(VUELVE-1.2,VUELVE+1.6,t))/ta),giro=sm(.04,.75,x),ang=U.angleTo(L);vf.copy(U).cross(L);if(vf.lengthSq()<1e-6)vf.copy(norte);vf.normalize();const dir=U.clone().applyAxisAngle(vf,ang*giro),rr=1.001+(R1-1.001)*x;
 qa.copy(cam.quaternion);const P=tm.copy(dir).multiplyScalar(rr),arr=dirL(g.az,0);arr.addScaledVector(dir,-arr.dot(dir)).normalize();mb.lookAt(P,vf.set(0,0,0),arr);qc.setFromRotationMatrix(mb);
 const k=t<CAE?1:1-sm(CAE+1.6,LLEGA+.25,t);cam.position.copy(P);cam.quaternion.copy(qa).slerp(qc,k);cam.fov+=(fv-cam.fov)*sm(0,.5,x);cam.updateProjectionMatrix();cam.updateMatrixWorld();return P;}
function camara(az,el){const as=W/H,P=tm.copy(U).multiplyScalar(1.001);cam.position.copy(P);cam.up.copy(U);cam.fov=as>1.2?Math.min(70,2*Math.atan(Math.tan(56/G2)/as)*G2):Math.min(96,2*Math.atan(Math.tan(27/G2)/as)*G2);cam.aspect=as;cam.updateProjectionMatrix();cam.lookAt(tq.copy(P).add(dirL(az,el+(as<1?13:0))));cam.updateMatrixWorld();return P;}
// cuánto de una hoja se ve y a qué distancia media
function mide(o,P){let k=0,m=0;for(let j=0;j<96;j++){const a=j/96*6.2831853;tq.copy(o.u).multiplyScalar(Math.cos(a)).addScaledVector(o.v,Math.sin(a)).multiplyScalar(o.q.ra-AN*.5);const dd=tq.distanceTo(P);if(Uext.value<=0&&(tq.x-P.x)*U.x+(tq.y-P.y)*U.y+(tq.z-P.z)*U.z<-.02)continue;tq.project(cam);if(tq.z<1&&Math.abs(tq.x)<1.25&&Math.abs(tq.y)<1.25){k++;m+=dd;}}o.k=k;return k?m/k:9;}
function arcoDe(H,x,y,z){const a=Math.atan2(x*H.v.x+y*H.v.y+z*H.v.z,x*H.u.x+y*H.u.y+z*H.u.z)-H.ac;return a-6.2831853*Math.round(a/6.2831853);}
// VUELTA NUEVA: mira el cielo real de este momento, busca hacia dónde hay mejor cruce de dueños y reparte las entradas al compás
function vuelta(k){const anteriorAz=VT.az;VT={k,az:0,s:h32(k*7+1)<.5?-1:1,alto:[37,41,33,45][k%4]};const as0=W/H;const op=[];
 for(let a=0;a<360;a+=15){const P=camara(a,26);let s=0;const g=new Set();let n=0;for(const o of HJ){const z=mide(o,P),w=Math.min(1,o.k/7)*sm(.45,.57,z);if(w<.3)continue;n++;g.add(o.q.g);s+=o.q.g?w*Math.exp(-(((z-1.05)/.5)**2)):w*.35;}op.push({a,s:Math.min(s,6)+g.size*1.1-Math.max(0,n-13)*.5});}
 op.sort((x,y)=>y.s-x.s||x.a-y.a);const buenos=op.filter(x=>x.s>op[0].s*.72).slice(0,6);VT.az=buenos[Math.floor(h32(k*13+5)*buenos.length)].a;
 const P=camara(guion(5).az,guion(5).el),vis=[];
 for(const o of HJ){const z=mide(o,P);o.z=z;o.w=0;let mx=-9;for(let j=0;j<120;j++){const a=j/120*6.2831853;const d=(o.u.x*U.x+o.u.y*U.y+o.u.z*U.z)*Math.cos(a)+(o.v.x*U.x+o.v.y*U.y+o.v.z*U.z)*Math.sin(a);if(d>mx){mx=d;o.ac=a;}}
  let hw=.05;for(;hw<2.6;hw+=.05){let ve=false;for(const s of [-1,1]){const a=o.ac+s*hw;tq.copy(o.u).multiplyScalar(Math.cos(a)).addScaledVector(o.v,Math.sin(a)).multiplyScalar(o.q.ra);if(tq.sub(P).dot(U)>-.12)ve=true;}if(!ve)break;}o.hw=hw+.05;
  o.e0=9;o.e1=-9;for(let q=-o.hw;q<=o.hw;q+=.03){const a=o.ac+q;tq.copy(o.u).multiplyScalar(Math.cos(a)).addScaledVector(o.v,Math.sin(a)).multiplyScalar(o.q.ra-.1);if(tq.x*U.x+tq.y*U.y+tq.z*U.z<1.0)continue;tq.project(cam);if(tq.z<1&&Math.abs(tq.x)<.98&&Math.abs(tq.y)<.95){o.e0=Math.min(o.e0,q);o.e1=Math.max(o.e1,q);o.lx=tq.x;if(o.e0===q)o.fx=tq.x,o.fy=tq.y;o.ly=tq.y;}}
  o.largo=o.e1>o.e0?Math.hypot((o.lx-o.fx)*W/H,o.ly-o.fy):0;if(o.k>=5&&z>.5)vis.push(o);}
 // la primera: la que recorre más cuadro, a media distancia y, si puede ser, de otro dueño que no sea SpaceX
 const nota=o=>Math.min(1.5,o.largo)*(o.q.g?1:.5)*Math.exp(-(((o.z-1.05)/.6)**2)),pr=vis.slice().sort((x,y)=>nota(y)-nota(x)||x.i-y.i)[0]||HJ[0];VT.pr=pr;
 const res=vis.filter(o=>o!==pr).sort((x,y)=>y.z-x.z),S16=BAR/16;HJ.forEach((o,i)=>{const j=res.indexOf(o),u=j<0?h32(o.i*31+k):j/Math.max(1,res.length-1);o.ini=Math.round((3*BAR+u*3.1*BAR)/S16)*S16;o.dur=2.1;o.fin=93+h32(o.i*17+k)*2.6;});pr.ini=.7;pr.dur=8.6;if(!(pr.e1>pr.e0)){pr.e0=-pr.hw;pr.e1=pr.hw;}pr.fin=95.8;}
let hojasN=0,ant=0,pasoV={c:-1},tope=14,info={};
function elige(e,c){ // la Starlink más alta sobre la sala ahora mismo, y hacia qué lado cruza
 let m=-9,b=-1;for(const s of sats){if(s.g!==0)continue;const j=s.i*3,x=e.P[j],y=e.P[j+1],z=e.P[j+2],r=Math.hypot(x,y,z),d=(x*U.x+y*U.y+z*U.z)/r;if(d>m){m=d;b=s.i;}}
 const j=Math.max(0,b)*3,az=guion(c).az,de=dirL(az+90,0);pasoV={c,i:b,s:(e.V[j]*de.x+e.V[j+1]*de.y+e.V[j+2]*de.z)>0?1:-1};}
function pose(pos,esc,q,luz=1){lz.intensity=6*luz;rim.intensity=1.6*luz;Sc.environmentIntensity=2.2*luz;gs.position.copy(pos);gs.scale.setScalar(esc);gs.quaternion.copy(q);lz.position.copy(pos).addScaledVector(sol,1).addScaledVector(U,.55);lz.target.position.copy(pos);rim.position.copy(pos).add(cam.getWorldDirection(tq)).addScaledVector(U,.4);rim.target.position.copy(pos);R.setRenderTarget(A);R.clearDepth();R.render(Sc,cam);}
function frame(tAbs){
 const t=(tAbs/1000)%100,k=Math.floor(tAbs/1e5),dt=ant&&tAbs>ant&&tAbs-ant<1000?(tAbs-ant)/1000:0;ant=tAbs;
 const e=cielo.todasRapido(new Date(tAbs),1000);sala(e);if(k!==VT.k)vuelta(k);
 for(const o of HJ){const p=(t-o.ini)/o.dur,f=sm(o.fin,o.fin+3.2,t);o.cab=p<=0?-9:-o.hw+2*o.hw*(1-(1-Math.min(1,p))**2);if(o===VT.pr&&p>0){const a=o.e0-.12,b=o.e1+.16;o.cab=p<1?a+(b-a)*p:Math.min(o.hw,b+(t-o.ini-o.dur)*.9);}o.cola=-o.hw+2*o.hw*f;o.golpe=p>0&&p<1.25?1-sm(o===VT.pr?1:.9,1.25,p):0;if(f>=1)o.cab=-9;if(t>CORTE&&t<LLEGA+.3){o.cab=3.2;o.cola=-3.2;o.golpe=0;}}
 vivo(e);const g=guion(t);let P=camara(g.az,g.el);if(g.ext>0)P=lejos(g,t);const fu=sm(.02,.35,g.ext);Uext.value=fu;Ur.value=P.length();Udia.value=sm(.16,.72,g.ext);tierra.visible=tierra.at.visible=g.ext>0&&Ur.value>1.012;tierra.rotation.z=e.g;Usolo.value=g.solo;Upres.value=g.pres;Ulej.value=g.pres;
 for(const o of HJ){const z=mide(o,P),wo=(o.cab>o.cola&&!(o.sobra&&dt)?1:0)*Math.min(1,o.k/5)*sm(.45,.57,z)*(o.q.g===0?1-sm(.10,.32,g.ext):1-g.solo);o.z+=(z-o.z)*(dt?1-Math.exp(-dt/.4):1);o.w+=(wo-o.w)*(dt?1-Math.exp(-dt/(g.solo>.98&&o.q.g?.02:o.golpe>0?.12:g.ext>0?.22:.55)):1);}
 let sel=HJ.filter(o=>o.w>.012&&o.cab>-8).sort((a,b)=>b.z-a.z);// tope de láminas: las que sobran se funden, no desaparecen (con un margen para que no entren y salgan)
 const top=fu>0?tope+4:tope,imp=sel.slice().sort((a,b)=>b.w*b.k*(b.sobra?.8:1)-a.w*a.k*(a.sobra?.8:1));for(const o of HJ)o.sobra=false;imp.forEach((o,i)=>{o.sobra=i>=top;});if(sel.length>top+5){const q=new Set(imp.slice(0,top+5));sel=sel.filter(o=>q.has(o));}hojasN=sel.length;
 R.setRenderTarget(A);R.setClearColor(0,1);R.clear();R.render(S,cam);
 let paso=null;for(const [c,w] of PASOS){const u=(t-c)/w;if(Math.abs(u)<1){paso={c,u};if(pasoV.c!==c+k*100){elige(e,c);pasoV.c=c+k*100;}break;}}
 const ponSat=()=>{const u=paso.u,c=paso.c,sg=pasoV.s,gc=guion(c),az=gc.az+sg*u*78,el=gc.el+10+7*(1-u*u),ds=.30+.34*u*u,b=dirL(gc.az,26),pp=dirL(az,el);mb.lookAt(new V3(),b,U);qb.setFromRotationMatrix(mb);
  pose(P.clone().addScaledVector(pp,ds),.3*(W/H<1?.062:.092),qb.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.85-sg*.22*u,1.0+sg*.30*u,-.2-sg*.10*u))));};
 let puesto=!paso;
 sel.forEach((o,i)=>{if(!puesto&&o.z<.56){ponSat();puesto=true;}
  uni.eje.value.copy(o.q.h);uni.d.value.set(o.q.ra,o.q.n,o.q.g,(o.i*.618)%1);uni.arco.value.set(o.ac,o.cola,o.cab);uni.corte.value=o.golpe;const j=o.q.i*3;tq.set(e.P[j],e.P[j+1],e.P[j+2]);uni.fase.value=Math.atan2(tq.dot(o.v),tq.dot(o.u));uni.col.value.copy(o.cc);uni.col2.value.copy(o.c2);uni.dens.value=(o.q.g===0?.8:1)*(1-.45*fu);uni.peso.value=o.w;Mt.uniforms.lado.value=-Math.sign(o.q.h.dot(P))||1;
  if(fu<.98){Mt.uniforms.velo.value=1-sm(.35,.98,fu);R.setRenderTarget(A);R.clearDepth();R.render(St,cam);}Mc.uniforms.t.value=A.texture;pase(Mc,B);blur(B,q0,1);if(i%2===0||i>=sel.length-4)blur(q0[0],q1,1);uni.g0.value=B.texture;uni.g1.value=q0[0].texture;uni.g2.value=q1[0].texture;R.setRenderTarget(A);for(const pt of [2,0,1]){uni.parte.value=pt;R.render(Sh,cam);}
  // la primera máquina: va en la punta y corta el cielo
  if(o===VT.pr&&o.golpe>0&&o.cab<o.hw*1.01){const a=o.ac+o.cab,rd=o.u.clone().multiplyScalar(Math.cos(a)).addScaledVector(o.v,Math.sin(a)),X=rd.clone().cross(o.q.h).normalize();mb.makeBasis(X,rd,o.q.h);qb.setFromRotationMatrix(mb);const ps=rd.multiplyScalar(o.q.ra+.004);if(ps.clone().sub(P).dot(U)>-.02)pose(ps,.0115*Math.max(.6,ps.distanceTo(P)),qb.clone(),1.15);}});
 if(!puesto)ponSat();
 let s=A;bl.forEach(x=>{blur(s,x,1);s=x[0];});Mf.uniforms.t.value=A.texture;bl.forEach(([x],i)=>Mf.uniforms['b'+i].value=x.texture);Mf.uniforms.ex.value=1.08*g.luz;Mf.uniforms.tt.value=t;pase(Mf,D);Mx.uniforms.t.value=D.texture;Mx.uniforms.px.value.set(1/W,1/H);pase(Mx,null);
 const mom=t<PASOS[0][0]-2.5?'APERTURA':t>=CORTE&&t<VUELVE?'DUENO':paso&&Math.abs(paso.u)<.5?'PASO':t>93?'CIERRE':'CIELO',si=paso?pasoV.i:VT.pr?VT.pr.q.i:0,j=si*3,al=Math.round(Math.hypot(e.P[j],e.P[j+1],e.P[j+2])-6378.137);
 return {momento:mom,t,vuelta:k,hojas:hojasN,sat:(cielo.sats[si]||{}).nombre||'—',dueno:NOMBRE_DUENO[G[Math.max(0,G.indexOf((cielo.sats[si]||{}).grupo||'RESTO'))]],alt:al,alDueno:(CORTE-t+100)%100,az:VT.az};}
talla(o.w,o.h);
return {frame,resize:talla,total:N,deUno:cielo.sats.filter(s=>s.grupo==='SPACEX').length,hojas:PL.length,alivio:(si)=>{tope=si?9:14;},saltar:()=>{ant=0;},fuera:()=>{[A,B,D,...q0,...q1,...bl.flat()].forEach(t=>t.dispose());R.dispose();R.forceContextLoss();}};
}
