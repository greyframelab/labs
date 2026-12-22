// VØID_LOOM · WAS — la ESCENA (WebGL2, sin librerías). Metros; z hacia arriba; cada figura mira hacia -y con giro 0.
// Diez personas esculpidas (MakeHuman CC0 + tela simulada), tres niveles de detalle, instanciadas en una plaza de miles.
// El verbo va proyectado sobre la tela del pecho y es la única luz propia: «is» blanco frío, «was» ámbar, «is» cálido de quien llega.
// Pases: reflejo del suelo mojado → escena HDR con MSAA (alfa = distancia) → profundidad de campo → resplandor → final.
export const N_MOD = 10, FILAS = 32;
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
function vista(cp, ct, fov, asp, espejo, jit, W, H) {
  const f = V3.norm(V3.sub(ct, cp)), r = V3.norm(V3.cruz(f, [0, 0, 1])), u = V3.cruz(r, f), n = 0.12, F = 160, k = 1 / Math.tan(fov / 2);
  const z1 = -(F + n) / (F - n), z2 = (-2 * F * n) / (F - n), jx = jit ? (jit[0] * 2) / W : 0, jy = jit ? (jit[1] * 2) / H : 0;
  // vista·proyección por filas; espejo: refleja z antes de proyectar
  const m = new Float32Array(16), e = espejo ? -1 : 1;
  const fila = (a, d) => [a[0], a[1], a[2] * e, d];
  const R = fila(r, -V3.dot(r, cp)), U = fila(u, -V3.dot(u, cp)), D = fila(f, -V3.dot(f, cp));
  for (let i = 0; i < 4; i++) { const z = D[i]; m[i * 4] = (R[i] * k) / asp + jx * z; m[i * 4 + 1] = U[i] * k + jy * z; m[i * 4 + 2] = -z1 * z + (i === 3 ? z2 : 0); m[i * 4 + 3] = z; }
  return { m, f, r, u };
}
const COMUN = `
uniform vec3 uCam,uRim,uLado; uniform float uT,uNiebla,uZ0; uniform vec3 uBruma;
uniform vec4 uLuz[8]; uniform vec4 uLuzC[8];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
// plató: dos tiras de luz fría detrás (contra) y un relleno alto muy tenue; r = aspereza
vec3 plato(vec3 R,float r){
  vec3 a=uRim,b=uLado; float e=mix(.05,.85,r);
  float az=dot(normalize(R.xy+1e-4),normalize(a.xy)),el=R.z;
  float s1=smoothstep(.62-e,.90+e*.1,az)*smoothstep(.10-e,.30,el)*(1.-smoothstep(.62,.80+e,el));
  float az2=dot(normalize(R.xy+1e-4),normalize(b.xy));
  float s2=smoothstep(.86-e,.97,az2)*smoothstep(-.05-e,.2,el)*(1.-smoothstep(.70,.9+e,el));
  float techo=smoothstep(.55,1.,el);
  return (vec3(.60,.76,1.)*(s1*.95+s2*.75)+vec3(.55,.7,1.)*techo*.035+vec3(.5,.65,1.)*.012*(1.-r*.5))*mix(1.,.42,r);
}
vec3 cielo(vec3 r){ float e=max(r.z,0.),a=.5+.5*dot(normalize(r.xy+1e-5),normalize(uRim.xy)); return uBruma+vec3(.017,.022,.030)*exp(-e*26.)*(.08+.92*a*a*a)+vec3(.0022,.0030,.0045)*exp(-e*5.)*a*a; }
vec3 bruma(vec3 c,float d,vec3 r){return mix(cielo(vec3(r.xy,max(r.z,0.))),c,exp(-max(d-uZ0,0.)*uNiebla));}
// onda: cuando una palabra cambia, la luz recorre la plaza desde esa persona
uniform vec4 uOnda; // x,y,t0,fuerza
float onda(vec2 p,out float cola){ if(uOnda.w<=0.){cola=0.;return 0.;} float t=uT-uOnda.z; if(t<0.){cola=0.;return 0.;} float R=t*6.5,d=length(p-uOnda.xy); float k=uOnda.w*exp(-R/30.); cola=k*smoothstep(0.,1.5,R-d)*exp(-max(R-d,0.)/7.); return k*exp(-pow((d-R)/.55,2.)); }
`;
const VS_FIG = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aM; // oclusión, cabeza
layout(location=3) in vec4 iA; // x,y,giro,escala
layout(location=4) in vec4 iB; // semilla, estado(0 is,1 was,2 nueva), t evento, fila
layout(location=5) in vec4 iC; // t pulso, brillo, t aparición, -
uniform mat4 uVP; uniform float uT; uniform vec4 uCuello; uniform vec4 uMira; uniform vec4 uOla; uniform vec4 uMira2; uniform vec4 uOla2;
centroid out vec3 vL,vNL,vW,vN; centroid out vec2 vM; flat out vec4 vB,vC; flat out float vR;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hacia(vec4 m,vec4 ola){ // cuánto gira la cabeza hacia m (xyz, fuerza), con una ola que sale de ola.xy en ola.z a ola.w m/s
  if(m.w<=0.)return 0.;
  vec2 d=m.xy-iA.xy; float L=length(d); if(L<.05)return 0.;
  d=rot(-iA.z)*d/L; float a=atan(d.x,-d.y);              // 0 = de frente
  float lento=.6+.8*fract(iB.x*7.31), t=uT-ola.z-length(iA.xy-ola.xy)/ola.w-lento*.5;
  float q=smoothstep(0.,1.1*lento,t)*m.w*exp(-L/26.);
  q*=1.-smoothstep(1.7,2.7,abs(a));
  return clamp(a,-1.05,1.05)*q;
}
void main(){
  vec3 p=aP*vec3(1.,1.,2.),n=aN;
  vL=p;vNL=n;
  float g=hacia(uMira,uOla)+hacia(uMira2,uOla2); g=clamp(g,-1.1,1.1);
  float vivo=iB.y>.5&&iB.y<1.5?0.:1.;
  g+=vivo*.10*sin(uT*(.13+.1*fract(iB.x*3.7))+iB.x*40.);
  mat2 R=rot(g*aM.y); p.xy=uCuello.xy+R*(p.xy-uCuello.xy); n.xy=R*n.xy;
  float s=sin(uT*(.5+.3*fract(iB.x*5.1))+iB.x*60.)*vivo;
  p.x+=s*.0045*p.z*p.z; p.y+=cos(uT*.37+iB.x*31.)*.003*p.z*p.z*vivo;
  float resp=sin(uT*(1.25+.3*fract(iB.x*2.9))+iB.x*20.)*vivo; p.y-=resp*.0045*smoothstep(.85,1.15,p.z)*(1.-smoothstep(1.3,1.45,p.z))*step(p.y,uCuello.y);
  p*=iA.w; mat2 G=rot(iA.z); p.xy=G*p.xy; n.xy=G*n.xy;
  p.xy+=iA.xy; vW=p; vN=n; vM=aM; vB=iB; vC=iC; vR=iA.w;
  gl_Position=uVP*vec4(p,1.);
}`;
const FS_FIG = `#version 300 es
precision highp float; precision highp sampler2D;
centroid in vec3 vL,vNL,vW,vN; centroid in vec2 vM; flat in vec4 vB,vC; flat in float vR; out vec4 o;
uniform sampler2D uTx,uDs; uniform vec4 uCuello; uniform float uPecho,uEspejo,uDet;
${COMUN}
float texto(vec2 q,float celda){ // q centrado, unidades de alto de letra
  vec2 c=vec2(mod(celda,4.),floor(celda/4.)); vec2 u=q/vec2(2.,1.)+.5; if(any(lessThan(u,vec2(.01)))||any(greaterThan(u,vec2(.99))))return 0.;
  return texture(uTx,(c+vec2(u.x,1.-u.y))/vec2(4.,2.)).r;
}
void main(){
  float d=distance(vW,uCam); vec3 N=normalize(vN+vec3(0.,0.,1e-5)),V=normalize(uCam-vW); if(uEspejo>.5){vec3 c=uCam;c.z=-c.z;V=normalize(c-vW);d=distance(c,vW);}
  if(dot(N,V)<0.)N=normalize(N-1.6*dot(N,V)*V);
  // quien llega: se levanta desde el suelo, línea a línea
  float ap=uT-vC.z,borde=0.;
  if(ap<4.2){ float alto=(ap-.25)*.62, z=vL.z+(vn(vec2(vL.x*34.,vL.z*9.))-.5)*.16+(h21(vec2(floor(vL.z*90.),floor(uT*18.)))-.5)*.10; if(z>alto)discard; borde=smoothstep(.10,0.,alto-z)*step(z,2.1);
    borde*=.35+.65*step(.45,h21(vec2(floor(vL.z*150.),floor(vL.x*70.)+floor(uT*24.)))); }
  float cab=vM.y, ao=vM.x;
  float rug=mix(.40,.16,smoothstep(.4,.9,cab));
  if(uDet>.5&&d<9.){ float k=(1.-cab)*smoothstep(9.,2.5,d)*smoothstep(.30,.42,vL.z); vec2 q=vec2(atan(vL.x,-vL.y+.02)*.9,vL.z); vec2 e2=vec2(.012,0.);
    #define PLI(p) (fbm(vec2((p).x*5.+fbm((p)*2.1)*2.6,(p).y*3.6+(p).x*2.5)))
    float h0=PLI(q+vB.x*9.),hx=PLI(q+e2+vB.x*9.),hz=PLI(q+e2.yx+vB.x*9.); vec3 T=normalize(cross(vec3(0.,0.,1.),N)+1e-4),B2=cross(N,T); N=normalize(N-k*(T*(hx-h0)+B2*(hz-h0))*1.15); rug+=.05*(h0-.4)*k; }
  float nv=clamp(dot(N,V),0.,1.),F=.04+.80*pow(1.-nv,5.)*smoothstep(0.,.10,nv);
  vec3 R=reflect(-V,N);
  vec3 col=plato(R,rug)*(F+.028+.03*cab)*ao*ao*2.7;
  col+=vec3(.012,.0145,.019)*(max(dot(N,uRim),0.)*.55+max(dot(N,uLado),0.)*.42+.015+.05*max(N.z,0.)+(.035+.16*cab)*max(dot(N,V),0.))*ao*ao;
  col+=vec3(.55,.72,1.)*pow(1.-nv,3.)*max(dot(N,uRim)+.15,0.)*.16*ao*ao;
  // el verbo
  float was=vB.y>.5&&vB.y<1.5?1.:0., nue=vB.y>1.5?1.:0., te=uT-vB.z;
  float celda=0.,ruido=0.; vec3 tinta=vec3(.80,.90,1.); float I=vC.y;
  if(was>.5){ if(te<0.){celda=0.;} else if(te<1.05){ float q=floor(te*13.); celda=q<9.?2.+mod(q*3.+floor(h21(vec2(q,vB.x))*5.),6.):1.; ruido=1.-te/1.05; tinta=mix(vec3(.9,.92,1.),vec3(1.,.30,.03),smoothstep(.15,.9,te)); I*=.5+1.6*step(.35,h21(vec2(q,3.1))); }
    else { celda=1.; tinta=vec3(1.,.27,.02); I=mix(.62,2.5,exp(-(te-1.05)/38.)); I*=1.+1.6*exp(-(te-1.05)/.25);} }
  if(nue>.5){ tinta=mix(vec3(.80,.90,1.),vec3(1.,.86,.66),exp(-max(ap-6.,0.)/40.)); float on=smoothstep(2.7,2.9,ap)*(ap<3.7?step(.42,h21(vec2(floor(uT*22.),1.7))):1.); I=on*mix(1.1,3.2,exp(-max(ap-3.7,0.)/14.)); }
  float pul=uT-vC.x; if(pul>0.&&pul<6.&&was<.5)I*=1.+1.5*exp(-pul/1.3)*smoothstep(0.,.12,pul);
  if(was<.5){float cl,on=onda(vW.xy-vL.xy*.0,cl); I*=1.+2.6*on-.55*cl; tinta=mix(tinta,vec3(1.,.62,.34),clamp(on*1.2+cl*.25,0.,1.));}
  vec2 q=vec2(vL.x-uCuello.x*.35,vL.z-uPecho)/.178;
  if(ruido>0.)q.x+=(h21(vec2(floor(q.y*14.),floor(uT*30.)))-.5)*.5*ruido;
  float m=0.; if(vNL.y<.12&&vL.y<uCuello.y+.03&&abs(q.y)<.5){ m=texto(q,celda); if(uDet>.5&&d<5.)m*=.90+.10*sin(vL.z*2600.); }
  col=mix(col,col*.2,m)+tinta*m*I*1.9;
  // línea de quién era: el dato real, sin nombre
  if(vB.w>=0.&&was>.5&&te>1.2&&vNL.y<.12&&vL.y<uCuello.y+.03){ vec2 e=vec2((vL.x-uCuello.x*.35)/.46+.5,(vL.z-uPecho+.128)/.0288+.5);
    if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){ float c=texture(uDs,vec2(e.x,(vB.w+1.-e.y)/${FILAS}.)).r; float n=clamp((te-1.2)/1.4,0.,1.)*1.1-e.x; col+=vec3(1.,.36,.06)*c*step(0.,n)*(1.4+3.*smoothstep(.06,0.,n))*exp(-max(te-60.,0.)/30.); } }
  // la luz del propio verbo sobre pecho, manos y barbilla
  vec3 lp=vec3(uCuello.x*.35,-.36,uPecho+.02)-vL; float l2=dot(lp,lp); vec3 li=lp/sqrt(l2);
  float ln=max(dot(normalize(vNL),li),0.)/(l2*6.+.16); col+=tinta*I*ln*.0046*mix(1.,.6,cab)*ao;
  col+=tinta*I*pow(max(dot(normalize(vNL),normalize(li+vec3(0,-1,0))),0.),24.)*.03/(l2*8.+.3)*ao;
  for(int i=0;i<8;i++){ if(uLuzC[i].w<=0.)continue; vec3 L=uLuz[i].xyz-vW; float r2=dot(L,L); L/=sqrt(r2); vec3 Hh=normalize(L+V); float a=uLuz[i].w;
    col+=uLuzC[i].rgb*uLuzC[i].w*(max(dot(N,L),0.)*.0095+pow(max(dot(N,Hh),0.),mix(18.,70.,cab))*.035)/(r2+a)*ao; }
  col+=vec3(1.,.80,.56)*borde*borde*.75;
  col=min(max(col,0.),vec3(40.)); if(!(col.r+col.g+col.b>=0.))col=vec3(0.); o=vec4(bruma(col,d,-V),1./d);
}`;
const FS_SUELO = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uRef; uniform mat4 uVP; uniform vec2 uRes; in vec3 vW;
${COMUN}
void main(){
  vec3 V=uCam-vW; float d=length(V); V/=d;
  float lej=smoothstep(26.,4.,d);
  vec2 p=vW.xy; float charco=smoothstep(.40,.60,fbm(p*.55+3.));
  float e=.02; vec2 q=p*3.1+vec2(uT*.03,uT*.02); float a=fbm(q),b=fbm(q+vec2(e*3.1,0)),c=fbm(q+vec2(0,e*3.1));
  vec2 g=vec2(a-b,a-c)/e*mix(.055,.012,charco)*lej;
  for(int i=0;i<8;i++){ if(uLuzC[i].w<=0.||uLuz[i].w>0.6)continue; }
  vec3 N=normalize(vec3(g,1.)); float nv=max(dot(N,V),0.),F=.035+.965*pow(1.-nv,5.);
  vec2 uv=gl_FragCoord.xy/uRes; uv+=N.xy*vec2(.10,.16)*clamp(3./d,.05,1.);
  float lod=mix(3.4,.6,charco);
  vec3 r=textureLod(uRef,uv,lod).rgb*.6+textureLod(uRef,uv,lod+1.6).rgb*.4;
  vec3 R=reflect(-V,N);
  vec3 col=r*(F*1.2+.20)*mix(.7,1.35,charco);
  col+=plato(R,mix(.62,.22,charco))*F*.10*mix(.5,1.3,charco);
  col+=vec3(.0006,.0008,.0011)*(.3+a);
  for(int i=0;i<8;i++){ if(uLuzC[i].w<=0.)continue; vec3 L=uLuz[i].xyz-vW; float r2=dot(L,L); L/=sqrt(r2); col+=uLuzC[i].rgb*uLuzC[i].w*(max(L.z,0.)*.006*(.4+1.1*a)+pow(max(dot(N,normalize(L+V)),0.),60.)*.05)/(r2+uLuz[i].w); }
  {float cl,on=onda(vW.xy,cl); col+=vec3(1.,.42,.12)*on*(.10+.5*a*a)*.16;} o=vec4(bruma(col,d,-V),1./d);
}`;
const VS_SUELO = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec3 uCam; out vec3 vW; out vec2 vUV; void main(){vUV=aQ;vW=vec3(uCam.xy+aQ*150.,0.);gl_Position=uVP*vec4(vW,1.);}`;
// las letras del «is» que se sueltan: suben desde el pecho de quien se va y se pierden en lo alto. Todo en el vertex shader.
const VS_LET = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 iE; // x,y,z,t del cambio
layout(location=2) in vec2 iK; // nº de letras de este foco, giro
uniform mat4 uVP; uniform vec3 uDer,uArr,uCam; uniform float uT,uAsp; out vec2 vU; out float vA,vZ; flat out float vC;
uint hh(uint x){x=(x^61u)^(x>>16);x*=9u;x^=x>>4;x*=0x27d4eb2du;x^=x>>15;return x;}
float sid; float h(float n){return float(hh(uint(gl_VertexID/6)*1973u+uint(abs(sid)*977.)*9277u+uint((n-floor(sid))*131.+7.)*26699u))/4294967295.;}
void main(){ sid=iE.x*13.1+iE.y*7.7; float id=floor(sid); float te=uT-iE.w; vec2 q=aQ;
  float est=h(id),nace=est<.5?pow(h(id+3.),2.)*2.6:1.5+h(id+3.)*22.,vida=mix(7.,17.,h(id+5.));
  float t=te-nace; if(iK.x<=200.){t=mod(te+h(id+3.)*vida,vida);} 
  float a=t/vida; vA=0.; vU=q*.5+.5; vC=floor(h(id+8.)*8.); vZ=0.;
  if(te<0.||t<0.||a>1.||float(gl_VertexID/6)>=iK.x){gl_Position=vec4(2.,2.,2.,1.);return;}
  float c=cos(iK.y),s=sin(iK.y); vec3 p0=vec3((h(id+1.)-.5)*.26,-.02,(h(id+2.)-.5)*.13); p0.xy=mat2(c,s,-s,c)*p0.xy;
  float sube=t*(.34+.55*h(id+4.))+.045*t*t; vec3 p=iE.xyz+p0+vec3(0.,0.,sube); float ab=.07+sube*.13;
  p.x+=sin(sube*1.7+h(id+6.)*6.3+t*.35)*ab*(.4+h(id+7.)); p.y+=cos(sube*1.4+h(id+9.)*6.3+t*.3)*ab*(.4+h(id+7.));
  if(est<.5){float g=exp(-t*2.2); p.xy+=vec2(s,-c)*.35*(1.-g)*(h(id+11.)); }
  float D=distance(p,uCam),sz=mix(.007,.021,h(id+10.)*h(id+14.))*(iK.x>200.?1.:1.25); sz=max(sz,D*.0021); float w=t*(h(id+12.)-.5)*3.; mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w)); vec2 k=R*q*sz;
  p+=uDer*k.x+uArr*k.y; gl_Position=uVP*vec4(p,1.); vZ=D; vA=smoothstep(0.,.04,a)*(1.-smoothstep(.45,1.,a))*(.6+.4*sin(uT*(3.+9.*h(id+13.))+h(id+15.)*9.))*(iK.x>200.?1.15:.6)*(.55+.45*smoothstep(12.,3.,D)); }`;
const FS_LET = `#version 300 es
precision highp float; in vec2 vU; in float vA,vZ; flat in float vC; out vec4 o; uniform sampler2D uL; uniform float uNiebla,uZ0;
void main(){ float m=texture(uL,vec2((vC+vU.x)/8.,1.-vU.y)).r; float k=vA*exp(-max(vZ-uZ0,0.)*uNiebla*.6); o=vec4(mix(vec3(1.,.30,.03),vec3(1.,.55,.22),m)*(m*2.3+.14*smoothstep(.5,.0,length(vU-.5)))*k,0.); }`;
const VS_CIELO = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform vec3 uF,uD,uU; uniform vec2 uTan; out vec3 r; void main(){r=uF+uD*aQ.x*uTan.x+uU*aQ.y*uTan.y;gl_Position=vec4(aQ,.99999,1.);}`;
const FS_CIELO = `#version 300 es
precision highp float; in vec3 r; out vec4 o; ${COMUN} void main(){vec3 d=normalize(r); d.z=abs(d.z); o=vec4(cielo(d),1./150.);}`;
const VS_Q = `#version 300 es
layout(location=0) in vec2 aQ; out vec2 u; void main(){u=aQ*.5+.5;gl_Position=vec4(aQ,0.,1.);}`;
const FS_COPIA = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec4 k; void main(){o=texture(a,u)*k;}`;
// difuminado de lente a media resolución: círculo de confusión por muestra (lo desenfocado no mancha lo que está a foco)
const FS_DOF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform vec3 foco; uniform float n;
float coc(float i){ float d=1./max(i,.004); return clamp(foco.y*(d-foco.x)/max(d,.2),-foco.z,foco.z); }
void main(){ vec4 c=texture(a,u); float cc=abs(coc(c.a)); vec3 s=min(c.rgb,vec3(6.)); float w=1.,md=cc;
  float ang=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.2832;
  for(float i=1.;i<=n;i++){ float r=sqrt(i/n)*foco.z,t=i*2.39996+ang; vec4 q=texture(a,u+vec2(cos(t),sin(t))*r*px); float k=abs(coc(q.a)); if(q.a<c.a)k=min(k,cc*2.); float m=smoothstep(r-1.,r+1.,k); s+=mix(s/w,min(q.rgb,vec3(6.)),m); w+=1.; md=max(md,k*m); }
  o=vec4(s/w,clamp(md/2.2,0.,1.)); }`;
const FS_LIMPIA = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; void main(){ vec4 c=vec4(0.);float w=0.; for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){float k=exp(-float(x*x+y*y)*.35);c+=texture(a,u+vec2(x,y)*px)*k;w+=k;} o=c/w; }`;
const FS_BAJA = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float um;
void main(){ vec3 c=texture(a,u).rgb*4.; for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);c+=texture(a,u+d*px).rgb*2.;} c+=texture(a,u+vec2(2,0)*px).rgb+texture(a,u-vec2(2,0)*px).rgb+texture(a,u+vec2(0,2)*px).rgb+texture(a,u-vec2(0,2)*px).rgb; c/=16.;
  if(um>0.){float l=max(c.r,max(c.g,c.b)); c=min(c,vec3(9.))*smoothstep(um*.3,um*1.6,l);} o=vec4(c,1.);}`;
const FS_SUBE = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float k;
void main(){ vec3 c=vec3(0); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture(a,u+vec2(x,y)*px).rgb*w;} o=vec4(c/16.*k,1.);}`;
const FS_FIN = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a,b,g,s; uniform float uT,fun,gli,conS,expo; uniform vec2 res;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ vec2 v=u;
  if(gli>0.){ float f=floor(v.y*res.y/ (6.+22.*h(vec2(floor(uT*20.),2.)))); float r=h(vec2(f,floor(uT*24.))); if(r>1.-gli*.34)v.x+=(h(vec2(f,floor(uT*24.)+9.))-.5)*.10*gli; }
  vec3 c=texture(a,v).rgb; vec4 d=texture(b,v); c=mix(c,d.rgb,smoothstep(.12,.75,d.a));
  c+=texture(g,v).rgb*.75; c*=expo*fun;
  float L=max(c.r,max(c.g,c.b)),t=1.-exp(-L*1.3); c=c/max(L,1e-5)*t; c+=pow(t,6.)*.30*(1.-c);
  c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.62); c*=c.r+c.g+c.b>0.?1.:0.; vec2 q=v-.5; c*=1.-.62*dot(q,q)*vec2(1.1,1.).x;
  c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.014;
  if(conS>0.){vec4 k=texture(s,vec2(u.x,1.-u.y)); c=mix(c,k.rgb/max(k.a,1e-4),k.a*conS);}
  o=vec4(c,1.); }`;

export async function cargaGeo(base = './geo/') {
  const r = await fetch(base + 'gente.bin'), buf = await r.arrayBuffer(), dv = new DataView(buf), nJ = dv.getUint32(0, true);
  return { meta: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nJ))), buf, ini: 4 + nJ };
}
export function crearEscena({ canvas, w, h, geo, calidad = 'ALTA', guarda = false }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: guarda, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); const ani = gl.getExtension('EXT_texture_filter_anisotropic');
  const Q = { ALTA: { ms: 4, d0: 7, d1: 26, dof: 40, ref: 0.5 }, MEDIA: { ms: 4, d0: 4.5, d1: 22, dof: 24, ref: 0.4 }, BAJA: { ms: 0, d0: 3, d1: 18, dof: 14, ref: 0.3 } }[calidad];
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) + '\n' + s.slice(0, 200)); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const P = { fig: prog(VS_FIG, FS_FIG), suelo: prog(VS_SUELO, FS_SUELO), dof: prog(VS_Q, FS_DOF), limpia: prog(VS_Q, FS_LIMPIA), baja: prog(VS_Q, FS_BAJA), sube: prog(VS_Q, FS_SUBE), fin: prog(VS_Q, FS_FIN), copia: prog(VS_Q, FS_COPIA), let: prog(VS_LET, FS_LET), cielo: prog(VS_CIELO, FS_CIELO) };
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // letras: 6 vértices por letra, una instancia por foco
  const NL = calidad === 'BAJA' ? 1200 : 2600, vaL = gl.createVertexArray(), lb = gl.createBuffer(), li = gl.createBuffer(), focos = new Float32Array(64 * 6); gl.bindVertexArray(vaL); { const q = new Float32Array(NL * 12); for (let i = 0; i < NL; i++) q.set([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1], i * 12); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, q, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, li); gl.bufferData(gl.ARRAY_BUFFER, focos.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(2, 1); }
  const cL = document.createElement('canvas'); cL.width = 512; cL.height = 64; const xL = cL.getContext('2d'); xL.fillStyle = '#000'; xL.fillRect(0, 0, 512, 64); xL.fillStyle = '#fff'; xL.textAlign = 'center'; xL.textBaseline = 'middle'; xL.font = '400 52px "JetBrains Mono", monospace'; [...'isisi1s_'].forEach((c, i) => xL.fillText(c, i * 64 + 32, 34));
  // gente
  const MAXI = 12000, inst = new Float32Array(MAXI * 12), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  const MOD = geo.meta.map((m) => { let o = geo.ini + m.off; return { ...m, L: m.lods.map(([nv, ni]) => {
    const va = gl.createVertexArray(); gl.bindVertexArray(va); const b = gl.createBuffer(), e = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(geo.buf, o, nv * 12), gl.STATIC_DRAW); o += nv * 12;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 12, 9);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(geo.buf, o, ni * 2), gl.STATIC_DRAW); o += ni * 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribDivisor(3 + k, 1); }
    return { va, ni }; }) }; });
  gl.bindVertexArray(null);
  // textos: el verbo (y sus errores) y las líneas de quién era
  const tex2 = (cv, mip = true) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (ani && mip) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const cT = document.createElement('canvas'); cT.width = 2048; cT.height = 512; const xT = cT.getContext('2d'); xT.fillStyle = '#000'; xT.fillRect(0, 0, 2048, 512); xT.fillStyle = '#fff'; xT.textAlign = 'center'; xT.textBaseline = 'alphabetic'; xT.font = '600 208px Inter, "Helvetica Neue", Arial, sans-serif';
  ['is', 'was', 'i5', 'w_s', '1s#', 'wa5', '/as', 'w4s'].forEach((s, i) => xT.fillText(s, (i % 4) * 512 + 256, ((i / 4) | 0) * 256 + 190));
  const TL = tex2(cL), TX = tex2(cT); const cD = document.createElement('canvas'); cD.width = 1024; cD.height = 64 * FILAS; const xD = cD.getContext('2d'); xD.fillStyle = '#000'; xD.fillRect(0, 0, 1024, cD.height); let DS = tex2(cD);
  const cS = document.createElement('canvas'); let SA = null, pintor = null;
  // destinos
  let R = {}; const nuevo = (W, H, mip = false) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 1 + Math.floor(Math.log2(Math.max(W, H))) : 1, gl.RGBA16F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, W, H }; };
  const prof = (o, ms) => { o.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, o.W, o.H); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, o.W, o.H); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); return o; };
  const suelta = (o) => { if (!o) return; o.t && gl.deleteTexture(o.t); o.f && gl.deleteFramebuffer(o.f); o.d && gl.deleteRenderbuffer(o.d); o.c && gl.deleteRenderbuffer(o.c); };
  function resize(W, H) {
    W = Math.max(16, W | 0); H = Math.max(16, H | 0); Object.values(R).flat().forEach(suelta); canvas.width = W; canvas.height = H; R = {};
    R.esc = nuevo(W, H);
    if (Q.ms) { const o = { W, H, f: gl.createFramebuffer(), c: gl.createRenderbuffer() }; gl.bindRenderbuffer(gl.RENDERBUFFER, o.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Q.ms, gl.RGBA16F, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.c); R.ms = prof(o, Q.ms); } else prof(R.esc);
    R.ref = prof(nuevo(Math.ceil(W * Q.ref), Math.ceil(H * Q.ref), true)); R.dof0 = nuevo(W >> 1, H >> 1); R.dof = nuevo(W >> 1, H >> 1); R.b = []; R.s = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 6 && a > 4 && b > 4; i++) { R.b.push(nuevo(a, b)); R.s.push(nuevo(a, b)); a >>= 1; b >>= 1; }
    if (guarda) R.ac = nuevo(W, H);
    repinta();
  }
  const uso = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.W : canvas.width, o ? o.H : canvas.height); };
  const tx = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i); };
  let ultSala = null;
  function repinta() { if (!pintor || !ultSala) return; if (cS.width !== canvas.width || cS.height !== canvas.height) { cS.width = canvas.width; cS.height = canvas.height; } const x = cS.getContext('2d'); x.clearRect(0, 0, cS.width, cS.height); pintor(x, cS.width, cS.height, ultSala); if (SA) gl.deleteTexture(SA); SA = tex2(cS, false); }
  const LZ = new Float32Array(32), LC = new Float32Array(32), cont = new Int32Array(N_MOD * 3), ini = new Int32Array(N_MOD * 3);
  const lodDe = new Int8Array(MAXI);
  // reparte la gente visible por modelo y detalle; 'quita' libra la línea de visión de la cámara
  function reparte(G, cam, v, asp, espejo) {
    const n = G.n, th = Math.tan(cam.fov / 2) * Math.max(1, asp) * 1.12, cF = v.f, k0 = espejo ? 2.2 : Q.d0, k1 = espejo ? 9 : Q.d1; cont.fill(0);
    const zoom = 0.35 / Math.tan(cam.fov / 2) * 0.9; const d0 = k0 * zoom, d1 = k1 * zoom;
    for (let i = 0; i < n; i++) { lodDe[i] = -1; const dx = G.x[i] - cam.cp[0], dy = G.y[i] - cam.cp[1], dz = 0.9 - cam.cp[2];
      const D = Math.sqrt(dx * dx + dy * dy + dz * dz); if (G.tAp[i] > cam.t) continue; if (espejo && D > 28) continue;
      const a = dx * cF[0] + dy * cF[1] + dz * cF[2]; if (a < -1.2) continue; const lx = dx * v.r[0] + dy * v.r[1] + dz * v.r[2], ly = dx * v.u[0] + dy * v.u[1] + dz * v.u[2];
      if (Math.abs(lx) > Math.max(a, 0) * th + 1.2 || Math.abs(ly) > Math.max(a, 0) * Math.tan(cam.fov / 2) * 1.05 + 1.6) continue;
      if (cam.libre && cam.libre(i, G.x[i], G.y[i])) continue;
      const l = D < d0 ? 0 : D < d1 ? 1 : 2; lodDe[i] = l; cont[G.m[i] * 3 + l]++; }
    let s = 0; for (let j = 0; j < 30; j++) { ini[j] = s; s += cont[j]; cont[j] = 0; }
    for (let i = 0; i < n; i++) { const l = lodDe[i]; if (l < 0) continue; const j = G.m[i] * 3 + l, o = (ini[j] + cont[j]++) * 12;
      inst[o] = G.x[i]; inst[o + 1] = G.y[i]; inst[o + 2] = G.r[i]; inst[o + 3] = G.s[i]; inst[o + 4] = G.sem[i]; inst[o + 5] = G.est[i]; inst[o + 6] = G.tEv[i]; inst[o + 7] = G.fila[i]; inst[o + 8] = G.tPul[i]; inst[o + 9] = G.bri[i]; inst[o + 10] = G.tAp[i]; inst[o + 11] = 0; }
    gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, s * 12); return s;
  }
  function comunes(p, e, cam) { gl.uniform3fv(p.u.uCam, cam.cp); gl.uniform3fv(p.u.uRim, e.rim); gl.uniform3fv(p.u.uLado, e.lado); gl.uniform1f(p.u.uT, e.t); gl.uniform1f(p.u.uNiebla, cam.niebla ?? 0.024); gl.uniform1f(p.u.uZ0, cam.z0 ?? 6); gl.uniform3f(p.u.uBruma, 0.0010, 0.0015, 0.0023); gl.uniform4fv(p.u.uLuz, LZ); gl.uniform4fv(p.u.uLuzC, LC); gl.uniform4fv(p.u.uOnda, e.onda || [0, 0, 0, 0]); }
  function gente(vp, espejo, e, cam) {
    const p = P.fig; gl.useProgram(p.p); comunes(p, e, cam); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform1f(p.u.uEspejo, espejo ? 1 : 0); gl.uniform1f(p.u.uDet, espejo || calidad === 'BAJA' ? 0 : 1); tx(p, 'uTx', 0, TX); tx(p, 'uDs', 1, DS);
    const c = [0, 0, 0, 0]; gl.uniform4fv(p.u.uMira, e.mira || c); gl.uniform4fv(p.u.uOla, e.ola || c); gl.uniform4fv(p.u.uMira2, e.mira2 || c); gl.uniform4fv(p.u.uOla2, e.ola2 || c);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    for (let j = 0; j < 30; j++) { if (!cont[j]) continue; const M = MOD[(j / 3) | 0], L = M.L[j % 3]; gl.uniform4f(p.u.uCuello, M.nx, M.ny, M.neck, M.top); gl.uniform1f(p.u.uPecho, M.sh - 0.13 * M.H / 1.7);
      gl.bindVertexArray(L.va); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let k = 0; k < 3; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 48, ini[j] * 48 + k * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, L.ni, gl.UNSIGNED_SHORT, 0, cont[j]); }
  }
  const cieloP = (e, cam, v, asp, esp) => { const p = P.cielo; gl.useProgram(p.p); comunes(p, e, cam); const t = Math.tan(cam.fov / 2), z = esp ? -1 : 1; gl.uniform3f(p.u.uF, v.f[0], v.f[1], v.f[2] * z); gl.uniform3f(p.u.uD, v.r[0], v.r[1], v.r[2] * z); gl.uniform3f(p.u.uU, v.u[0], v.u[1], v.u[2] * z); gl.uniform2f(p.u.uTan, t * asp, t); gl.depthMask(false); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); };
  function letras(vp, v, e, cam, esp) { const F = (e.focos || []).slice(0, 64); if (!F.length) return; F.forEach((f, i) => focos.set([...f.p, f.t, Math.min(NL, f.n), f.r], i * 6)); gl.bindBuffer(gl.ARRAY_BUFFER, li); gl.bufferSubData(gl.ARRAY_BUFFER, 0, focos, 0, F.length * 6);
    const p = P.let; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform3fv(p.u.uDer, v.r); gl.uniform3f(p.u.uArr, v.u[0], v.u[1], v.u[2]); gl.uniform3fv(p.u.uCam, cam.cp); gl.uniform1f(p.u.uT, e.t); gl.uniform1f(p.u.uNiebla, cam.niebla ?? 0.024); gl.uniform1f(p.u.uZ0, cam.z0 ?? 6); tx(p, 'uL', 0, TL);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(vaL); const nMax = Math.max(...F.map((f) => Math.min(NL, f.n))); gl.drawArraysInstanced(gl.TRIANGLES, 0, nMax * 6, F.length); gl.depthMask(true); gl.disable(gl.BLEND); }
  const E = {
    gl, canvas, MOD, resize, pintor(f) { pintor = f; }, sala(s) { ultSala = s; repinta(); },
    linea(fila, txt) { xD.fillStyle = '#000'; xD.fillRect(0, fila * 64, 1024, 64); xD.fillStyle = '#fff'; xD.textAlign = 'center'; xD.textBaseline = 'middle'; let s = 44; do { xD.font = `400 ${s}px "JetBrains Mono", ui-monospace, monospace`; s -= 2; } while (xD.measureText(txt).width > 1000 && s > 18); xD.fillText(txt, 512, fila * 64 + 34); gl.deleteTexture(DS); DS = tex2(cD); },
    // e: {t, rim, lado, mira, ola, luces:[{p,c,i,a}], gli, fun, expo, texto}
    frame(G, cam, e, o = {}) {
      const W = canvas.width, H = canvas.height, asp = W / H; cam.t = e.t; LZ.fill(0); LC.fill(0); (e.luces || []).slice(0, 8).forEach((l, i) => { LZ.set([...l.p, l.a ?? 0.15], i * 4); LC.set([...l.c, l.i], i * 4); });
      const f0 = V3.sub(cam.ct, cam.cp), az = Math.atan2(f0[1], f0[0]) + (cam.luz ?? 0); e.rim = V3.norm([Math.cos(az + 0.25), Math.sin(az + 0.25), 0.55]); e.lado = V3.norm([Math.cos(az + 1.45), Math.sin(az + 1.45), 0.35]);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      const ve = vista(cam.cp, cam.ct, cam.fov, asp, true, null, W, H), v = vista(cam.cp, cam.ct, cam.fov, asp, false, o.jit, W, H);
      gl.clearColor(0.0010, 0.0015, 0.0023, 1 / 150); uso(R.ref); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); cieloP(e, cam, v, asp, true); reparte(G, cam, v, asp, true); gente(ve.m, true, e, cam); letras(ve.m, v, e, cam, true);
      gl.bindTexture(gl.TEXTURE_2D, R.ref.t); gl.generateMipmap(gl.TEXTURE_2D);
      const D = R.ms || R.esc; uso(D); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); cieloP(e, cam, v, asp, false); E.vistos = reparte(G, cam, v, asp, false); gente(v.m, false, e, cam);
      let p = P.suelo; gl.useProgram(p.p); comunes(p, e, cam); gl.uniformMatrix4fv(p.u.uVP, false, v.m); gl.uniform2f(p.u.uRes, W, H); tx(p, 'uRef', 0, R.ref.t); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); letras(v.m, v, e, cam, false);
      if (R.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.esc.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.disable(gl.DEPTH_TEST);
      const pasa = (q, dst, pon) => { uso(dst); gl.useProgram(q.p); pon(q); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      let fuente = R.esc;
      if (o.acumula) { gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.blendColor(0, 0, 0, o.acumula); pasa(P.copia, R.ac, (q) => { tx(q, 'a', 0, R.esc.t); gl.uniform4f(q.u.k, 1, 1, 1, 1); }); gl.disable(gl.BLEND); if (!o.ultima) return; fuente = R.ac; }
      const mx = (cam.bok ?? 14) * H / 1080 * (asp < 1 ? 0.75 : 1);
      pasa(P.dof, R.dof0, (q) => { tx(q, 'a', 0, fuente.t); gl.uniform2f(q.u.px, 1 / W, 1 / H); gl.uniform3f(q.u.foco, cam.foco, (cam.ap ?? 10) * H / 1080, mx); gl.uniform1f(q.u.n, Q.dof); });
      pasa(P.limpia, R.dof, (q) => { tx(q, 'a', 0, R.dof0.t); gl.uniform2f(q.u.px, 2 / W, 2 / H); });
      R.b.forEach((b, i) => { const a = i ? R.b[i - 1] : R.dof; pasa(P.baja, b, (q) => { tx(q, 'a', 0, i ? a.t : fuente.t); gl.uniform2f(q.u.px, 1 / (i ? a.W : W), 1 / (i ? a.H : H)); gl.uniform1f(q.u.um, i ? 0 : 0.35); }); });
      for (let i = R.b.length - 1; i >= 0; i--) { const b = R.b[i], s = R.s[i], g = R.s[i + 1]; pasa(P.copia, s, (q) => { tx(q, 'a', 0, b.t); const k = [0.11, 0.10, 0.08, 0.07, 0.07, 0.07][i]; gl.uniform4f(q.u.k, k, k, k, 1); });
        if (g) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); pasa(P.sube, s, (q) => { tx(q, 'a', 0, g.t); gl.uniform2f(q.u.px, 1 / g.W, 1 / g.H); gl.uniform1f(q.u.k, 1); }); gl.disable(gl.BLEND); } }
      pasa(P.fin, null, (q) => { tx(q, 'a', 0, fuente.t); tx(q, 'b', 1, R.dof.t); tx(q, 'g', 2, R.s[0].t); tx(q, 's', 3, SA || TX); gl.uniform1f(q.u.conS, SA && e.texto !== false ? 1 : 0); gl.uniform1f(q.u.uT, e.t % 1000); gl.uniform1f(q.u.fun, e.fun ?? 1); gl.uniform1f(q.u.gli, e.gli ?? 0); gl.uniform1f(q.u.expo, e.expo ?? 2.3); gl.uniform2f(q.u.res, W, H); });
    },
    fin() { gl.finish(); },
  };
  resize(w, h); return E;
}
