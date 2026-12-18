// VØID_LOOM · UNREACHABLE — LUZ (v2). Internet como un solo hilo de luz sobre laca negra.
//   CAMPO   cada bloque de direcciones anunciado es un punto de luz fría (el mapa de Hilbert: vecinos en la red, vecinos en el cuadro).
//   HILO    la curva de Hilbert entera, un láser que pasa por todas las direcciones en orden: internet como una sola línea.
//   CORTE   una retirada corta el hilo en su sitio y dispara un haz vertical; la laca lo refleja. Mil retiradas: un bosque de luz.
//   CENIZA  donde se cortó, el campo se apaga y queda oscuro el resto del día.
//   ROJO    solo para un país caído (IODA): su hilo y su campo arden rojos y se apagan.
import * as THREE from './vendor/three.js';
import { LADO, d2xy } from './hilbert.js';

const ORD_HILO = 8, NH = 1 << ORD_HILO;         // el hilo: 65.536 vértices
const NE = 512;                                   // rejilla del estado (cortes y destellos)

export async function crearLuz(opts) {
  let W = opts.w, H = opts.h;
  // sin búfer preservado: el director copia la imagen a su lienzo en la misma tarea (preservar costaba una copia completa por frame)
  const R = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: false, preserveDrawingBuffer: !!opts.preservar, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false;
  const mapa = await new THREE.TextureLoader().loadAsync(opts.mapa || 'memoria/mapa.png');
  mapa.colorSpace = THREE.NoColorSpace; mapa.flipY = false; mapa.generateMipmaps = true; mapa.minFilter = THREE.LinearMipmapLinearFilter; mapa.magFilter = THREE.NearestFilter; mapa.anisotropy = 8;

  // ---------- RELIEVE: el mapa real hecho terreno. Lo denso es montaña, lo vacío es valle (desenfoques a varias escalas del espacio anunciado).
  const NR = 1024, relieve = new Float32Array(NR * NR);
  { const cv = document.createElement('canvas'); cv.width = cv.height = NR; const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.drawImage(mapa.image, 0, 0, NR, NR);
    const px = cx.getImageData(0, 0, NR, NR).data, A = new Float32Array(NR * NR), R = new Float32Array(NR * NR);
    for (let i = 0; i < NR * NR; i++) { A[i] = px[i * 4 + 3] / 255; R[i] = px[i * 4] / 255 * A[i]; }
    const caja = (src, r) => { const tmp = new Float32Array(NR * NR), out = new Float32Array(NR * NR);
      for (let y = 0; y < NR; y++) { let acc = 0; for (let x = -r; x <= r; x++) acc += src[y * NR + Math.min(NR - 1, Math.max(0, x))];
        for (let x = 0; x < NR; x++) { tmp[y * NR + x] = acc / (2 * r + 1); acc += src[y * NR + Math.min(NR - 1, x + r + 1)] - src[y * NR + Math.max(0, x - r)]; } }
      for (let x = 0; x < NR; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += tmp[Math.min(NR - 1, Math.max(0, y)) * NR + x];
        for (let y = 0; y < NR; y++) { out[y * NR + x] = acc / (2 * r + 1); acc += tmp[Math.min(NR - 1, y + r + 1) * NR + x] - tmp[Math.max(0, y - r) * NR + x]; } }
      return out; };
    const g = (src, r) => caja(caja(src, r), r);
    const b2 = g(A, 1), b8 = g(A, 5), b32 = g(A, 20), b128 = g(A, 70), r8 = g(R, 4);
    for (let i = 0; i < NR * NR; i++) relieve[i] = .0055 * b128[i] * b128[i] + .0032 * b32[i] * b32[i] + .0016 * b8[i] + .0006 * b2[i] + .0008 * r8[i]; }
  const relTex = new THREE.DataTexture(relieve, NR, NR, THREE.RedFormat, THREE.FloatType); relTex.flipY = false; relTex.minFilter = relTex.magFilter = THREE.LinearFilter; relTex.needsUpdate = true;
  const alto = (x, y) => { const i = Math.min(NR - 1, Math.max(0, Math.floor(x * NR))), j = Math.min(NR - 1, Math.max(0, Math.floor(y * NR))); return relieve[j * NR + i]; };

  // ---------- ESTADO en CPU (512²): R = corte reciente (1 → 0 en ~50 s), G = ceniza del día, B = destello de anuncio
  const est = new Float32Array(NE * NE * 4), estTex = new THREE.DataTexture(est, NE, NE, THREE.RGBAFormat, THREE.FloatType);
  estTex.minFilter = estTex.magFilter = THREE.LinearFilter; estTex.flipY = false; estTex.needsUpdate = true;
  const haces = [];                                // {x, y, h, t0, rojo}
  let ahora = 0, accE = 0, sucioE = false;
  function evento(tipo, rs, t = ahora, extra = {}) {
    const cR = Math.exp(accE / 50), cB = Math.exp(accE / 1.2);   // compensa el decaimiento que aún no se ha aplicado: tras la próxima subida vale 1
    for (const r of rs) {
      const cx = (r[0] + r[2] / 2) / LADO, cy = (r[1] + r[3] / 2) / LADO, lado = Math.max(r[2], r[3]);
      const i0 = Math.floor(r[0] / LADO * NE), j0 = Math.floor(r[1] / LADO * NE), n = Math.max(1, Math.ceil(lado / LADO * NE));
      for (let j = j0; j < Math.min(NE, j0 + n); j++) for (let i = i0; i < Math.min(NE, i0 + n); i++) { const k = (j * NE + i) * 4;
        if (tipo === 'R') { est[k] = cR; est[k + 1] = Math.min(1, est[k + 1] + .5); } else est[k + 2] = cB; }
      sucioE = true;
      if (tipo === 'R' && r === rs[0]) { const v = extra.alto ?? Math.abs((Math.sin(cx * 9137.1 + cy * 4271.7 + t * 13.1) * 43758.5453) % 1);
        const gr = extra.grande ?? (v > .91 || lado >= 4);   // solo los grandes son haz; el resto, una chispa en la laca
        haces.push({ x: cx, y: cy, h: gr ? .05 + .32 * Math.pow(Math.max(v, .9), 10) + .05 * Math.pow(Math.min(1, lado / 16), .5) : .0012, t0: t, rojo: extra.rojo || 0,
          lado, grande: gr, nombre: extra.nombre || null, prefijo: extra.prefijo || null, hora: extra.hora || null }); }
    }
    if (haces.length > 6000) haces.splice(0, haces.length - 6000);
  }
  function avanza(dt) {
    // el estado (512² × 4 float = 4 MB) se decae y se sube a la GPU como mucho a 20 Hz, y solo a 10 Hz si no hay eventos nuevos.
    // Antes: los 262 000 texels y los 4 MB cada frame. Entre subidas, estK apaga en el shader con el mismo exponencial: idéntico a la vista
    ahora += dt; accE += dt;
    if (accE >= .1 || (sucioE && accE >= .05)) { const kR = Math.exp(-accE / 50), kB = Math.exp(-accE / 1.2), kG = Math.exp(-accE / 86400);
      for (let k = 0; k < est.length; k += 4) { est[k] *= kR; est[k + 1] *= kG; est[k + 2] *= kB; }
      estTex.needsUpdate = true; accE = 0; sucioE = false; }
    U.estK.value.set(Math.exp(-accE / 50), Math.exp(-accE / 86400), Math.exp(-accE / 1.2), 1);
    while (haces.length && ahora - haces[0].t0 > 7) haces.shift();
  }

  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .0002, 20); cam.up.set(0, 0, 1);
  const U = { mapa: { value: mapa }, est: { value: estTex }, estK: { value: new THREE.Vector4(1, 1, 1, 1) }, T: { value: 0 }, pais: { value: 0 }, roj: { value: 0 }, refl: { value: 0 }, hl: { value: .035 }, trazo: { value: 1 }, rel: { value: null }, amb: { value: .15 }, luces: { value: Array.from({ length: 48 }, () => new THREE.Vector4()) } };
  U.rel.value = relTex;
  // estK: el decaimiento desde la última subida del estado (se sube a ≤20 Hz; entre subidas el shader sigue apagándolo, sin escalones)
  const GL = `uniform vec4 estK; float h3(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float relU(sampler2D r, sampler2D e, vec2 uv){ vec4 s=texture2D(e,uv)*estK; return texture2D(r,uv).r-.0014*clamp(s.g*1.5,0.,1.)-.0008*s.r; }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(i),h3(i+vec2(1,0)),f.x),mix(h3(i+vec2(0,1)),h3(i+1.),f.x),f.y); }`;

  // ---------- CAMPO: puntos de luz en una laca negra
  const campo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1023, 1023), new THREE.ShaderMaterial({ uniforms: U, extensions: { derivatives: true },
    vertexShader: `uniform sampler2D rel, est; varying vec2 vUv; varying vec3 vW; ${GL} void main(){ vUv=vec2(uv.x,1.-uv.y); vec3 p=position; p.z+=relU(rel,est,vUv); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D mapa, est, ordT, rel; uniform float T, pais, roj, trazo; varying vec2 vUv; varying vec3 vW; ${GL} uniform vec4 luces[48]; uniform float amb;
  // la luz de los cortes sobre la laca: una mancha que cae con la distancia y una onda que corre por el suelo
  vec2 ilumina(vec2 p){ float l=0., o=0.; for(int i=0;i<48;i++){ vec4 L=luces[i]; if(L.z<=0.) continue; float d=length(p-L.xy);
      float r0=.004+L.z*.02; l+=L.z*r0*r0/(d*d+r0*r0); float rr=L.w*.045; o+=step(.9,L.z)*L.z*.5*exp(-pow((d-rr)/(.0012+L.w*.002),2.))*exp(-L.w*1.3); } return vec2(l,o); }
      void main(){ const float N=${LADO}.; vec2 c=vUv*N, ci=floor(c), f=fract(c)-.5; vec4 m=texture2D(mapa,(ci+.5)/N, -16.); vec4 e=texture2D(est,vUv)*estK;
        float fw=max(fwidth(c.x),fwidth(c.y));
        float r=.16+.10*m.r, d=length(f), pt=smoothstep(r+fw*.7,r-fw*.7,d)*m.a;            // un punto por bloque
        float avg=textureLod(mapa,vUv,max(0.,log2(fw)+1.5)).a;                                                     // de lejos: la densidad media
        float lejos=smoothstep(.35,1.4,fw);
        float viv=mix(pt*(.35+.65*h3(ci)), avg*.13, lejos); viv*=step(texture2D(ordT,vUv).r,trazo);
        float tono=.25+.75*pow(m.r,1.5);                                                     // lo específico brilla más
        vec2 il=ilumina(vW.xy);
        // TERRENO de laca y ceniza: normal del relieve (más el grano fino de la superficie)
        vec2 du=vec2(1./${NR}.,0.), dv=vec2(0.,1./${NR}.);
        float hx=relU(rel,est,vUv+du)-relU(rel,est,vUv-du), hy=relU(rel,est,vUv+dv)-relU(rel,est,vUv-dv);
        vec3 V=normalize(cameraPosition-vW); vec2 q=vW.xy;
        float n1=vn(q*2200.), n2=vn(q*2200.+17.), n3=vn(q*60.), n4=vn(q*60.+5.), gr=vn(q*5200.);
        // microrrelieve: cada bloque de direcciones es una losa con su altura (los bordes de las redes se leen como aristas), más erosión fina
        vec2 c2=vUv*N; float bx=texture2D(mapa,(floor(c2+vec2(1,0))+.5)/N,-16.).a*h3(floor(c2+vec2(1,0)))-texture2D(mapa,(floor(c2-vec2(1,0))+.5)/N,-16.).a*h3(floor(c2-vec2(1,0)));
        float by=texture2D(mapa,(floor(c2+vec2(0,1))+.5)/N,-16.).a*h3(floor(c2+vec2(0,1)))-texture2D(mapa,(floor(c2-vec2(0,1))+.5)/N,-16.).a*h3(floor(c2-vec2(0,1)));
        float ed=smoothstep(.5-fw,.5,max(abs(f.x),abs(f.y)))*(1.-lejos);
        float e1=vn(q*9000.), e2=vn(q*9000.+31.), e3=vn(q*26000.), e4=vn(q*26000.+9.);
        vec3 Nn=normalize(vec3(-hx*${NR/2}.+(n1-.5)*.35+(n3-.5)*.08+(e1-.5)*.3*(1.-lejos)+(e3-.5)*.18*(1.-lejos)-bx*ed*.6*sign(f.x),
                               hy*${NR/2}.+(n2-.5)*.35+(n4-.5)*.08+(e2-.5)*.3*(1.-lejos)+(e4-.5)*.18*(1.-lejos)+by*ed*.6*sign(f.y), 1.));
        float rough=mix(.2,.11,avg)+e.g*.12;
        float fres=.035+.965*pow(1.-max(dot(V,Nn),0.),5.);
        // luz rasante, fría y muy baja: dibuja el relieve con sombra (la sombra compone)
        vec3 Ld0=normalize(vec3(-.8,.45,.16)); float lam=max(dot(Nn,Ld0),0.);
        float ceniza=clamp(e.g*1.5,0.,1.);
        vec3 alb=mix(vec3(.030,.033,.040), vec3(.16,.16,.165)*(.6+.8*gr), ceniza);              // laca negra · ceniza gris con grano
        vec3 col=alb*lam*3.2*amb*2.5 + alb*.25*amb + vec3(.55,.62,.75)*pow(max(dot(Nn,normalize(Ld0+V)),0.),2./(rough*rough))*.25*fres*amb*2.5;
        vec3 sp=vec3(0.); float ex=2./(rough*rough);
        for(int i=0;i<48;i++){ vec4 L=luces[i]; if(L.z<=0.) continue; vec2 dd=L.xy-vW.xy; if(dot(dd,dd)>.09) continue;
          for(int k=0;k<3;k++){ vec3 Lp=vec3(L.xy,texture2D(rel,vec2(L.x+.5,.5-L.y)).r+.003+float(k)*float(k)*.02*L.z); vec3 D=Lp-vW; float d2=dot(D,D); vec3 Ld=D*inversesqrt(d2); vec3 Hh=normalize(Ld+V);
            sp+=pow(max(dot(Nn,Hh),0.),ex)*ex*L.z*.000028/(d2+.00004)*(.25+fres); } }
        col+=sp*vec3(1.,.985,.96);
        // la luz de los haces modela el terreno (lambert con su altura real)
        for(int i=0;i<48;i++){ vec4 L=luces[i]; if(L.z<=0.) continue; vec3 Lp=vec3(L.xy,texture2D(rel,vec2(L.x+.5,.5-L.y)).r+.012); vec3 D=Lp-vW; float d2=dot(D,D); if(d2>.02) continue;
          col+=alb*6.*max(dot(Nn,D*inversesqrt(d2)),0.)*L.z*.00012/(d2+.00002); }
        // polvo de plata: la red anunciada aparece como destellos finos solo donde llega la luz
        // CIUDAD DE NOCHE: internet como un tejido de luz. Cada bloque anunciado es una luz con su propio brillo (pocas muy brillantes, muchas tenues);
        // el resplandor de los barrios sale del mapa real a varias escalas. Lo que se retira hoy se apaga.
        float lod=max(0.,log2(fw));
        float g1=textureLod(mapa,vUv,lod+2.).a, g2=textureLod(mapa,vUv,lod+4.).a, g3=textureLod(mapa,vUv,lod+6.5).a;
        float hb=h3(ci+3.1), br=.06+1.4*pow(hb,9.)+.6*pow(m.r,3.);                            // brillo de cada luz
        vec2 pq=vW.xy*7000.; float polvo=step(.965,h3(floor(pq)))*smoothstep(.45,.15,length(fract(pq)-.5))*m.a; float punto=polvo*br*1.6*(1.-lejos)+pow(avg,3.)*.10*lejos;
        float barrio=pow(g1,6.)*.06+pow(g2,6.)*.05+pow(g3,8.)*.05;                                                    // el resplandor
        float vivo=step(texture2D(ordT,vUv).r,trazo)*(1.-.92*clamp(e.g*1.6,0.,1.));
        vec3 ciudad=(vec3(.80,.86,1.)*punto*.6+vec3(.5,.58,.78)*barrio)*vivo*(.55+.45*n3);
        col+=ciudad*(1.+il.x*1.5);
        col+=vec3(.95,.97,1.)*il.y*.35;                                                       // la onda del corte
        float idx=floor(m.b*255.+.5), esR=step(abs(idx-pais),.5)*step(.5,pais)*roj;
        col=mix(col, col*.5+vec3(1.,.05,.03)*(ed*.35+pt*.04)*(1.-lejos), esR);                                          // el país caído
                                                             // ceniza: lo retirado hoy queda oscuro
        col+=vec3(1.,.97,.93)*pow(e.r,6.)*pt*1.5;                                             // el corte recién hecho arde blanco
        col+=vec3(.75,.85,1.)*e.b*pt*.25;                                                      // un anuncio: el punto parpadea
        // la laca: un reflejo largo muy tenue que se mueve
        
        float dist=length(cameraPosition-vW); col=mix(col, vec3(.010,.012,.016), 1.-exp(-dist*dist*7.));
        gl_FragColor=vec4(col,1.); }` }));
  S.add(campo);

  // ---------- HILO: la curva de Hilbert entera (orden 8)
  const nv = NH * NH, pos = new Float32Array(nv * 3), uvh = new Float32Array(nv * 2), ord = new Float32Array(nv);
  for (let d = 0; d < nv; d++) { let x = 0, y = 0, t = d; for (let s = 1; s < NH; s *= 2) { const rx = 1 & Math.floor(t / 2), ry = 1 & (t ^ rx);
      if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } const k = x; x = y; y = k; } x += s * rx; y += s * ry; t = Math.floor(t / 4); }
    const u = (x + .5) / NH, v = (y + .5) / NH; pos.set([u - .5, .5 - v, .0004], d * 3); uvh.set([u, v], d * 2); ord[d] = d / nv; }
  const ordA = new Float32Array(nv); for (let d = 0; d < nv; d++) { const u = uvh[d * 2], v = uvh[d * 2 + 1]; ordA[Math.floor(v * NH) * NH + Math.floor(u * NH)] = d / nv; }
  const ordTex = new THREE.DataTexture(ordA, NH, NH, THREE.RedFormat, THREE.FloatType); ordTex.flipY = false; ordTex.needsUpdate = true; U.ordT = { value: ordTex };
  const gH = new THREE.BufferGeometry(); gH.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gH.setAttribute('uvh', new THREE.BufferAttribute(uvh, 2)); gH.setAttribute('ord', new THREE.BufferAttribute(ord, 1));
  const matHilo = (espejo) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 uvh; attribute float ord; uniform sampler2D est, mapa, rel; ${GL} uniform float pais, roj, hl, trazo; uniform vec4 luces[48]; uniform float amb;
  // la luz de los cortes sobre la laca: una mancha que cae con la distancia y una onda que corre por el suelo
  vec2 ilumina(vec2 p){ float l=0., o=0.; for(int i=0;i<48;i++){ vec4 L=luces[i]; if(L.z<=0.) continue; float d=length(p-L.xy);
      float r0=.004+L.z*.02; l+=L.z*r0*r0/(d*d+r0*r0); float rr=L.w*.045; o+=step(.9,L.z)*L.z*.5*exp(-pow((d-rr)/(.0012+L.w*.002),2.))*exp(-L.w*1.3); } return vec2(l,o); } varying vec3 vC; varying float vA;
      void main(){ vec4 e=textureLod(est,uvh,0.)*estK; vec4 m=textureLod(mapa,uvh,3.); float idx=floor(textureLod(mapa,uvh,0.).b*255.+.5);
        float corte=smoothstep(.02,.25,e.r), fresco=smoothstep(.55,1.,e.r);
        float esR=step(abs(idx-pais),.5)*step(.5,pais)*roj;
        vC=mix(vec3(.78,.82,.9), vec3(1.,.06,.03), esR); vA=(.30+.25*m.a)*(1.-corte)+fresco*2.6+esR*3.5;
        vec3 p=position; p.z+=relU(rel,est,uvh); ${espejo ? 'p.z=-p.z;' : ''} float dc=length(cameraPosition-p); vec2 il=ilumina(p.xy); vA*=clamp(hl/dc,0.,1.)*(1.+fresco*4.)*(amb*.45+il.x*2.6)+il.y*.4; float pun=trazo-ord; vA*=step(0.,pun)*(1.+12.*exp(-max(pun,0.)*900.)*step(trazo,.999)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ gl_FragColor=vec4(vC*vA*.9,1.); }` });
  const hilo = new THREE.Line(gH, matHilo(false)); hilo.frustumCulled = false; S.add(hilo);

  // ---------- HACES: una retirada dispara un haz vertical (y su reflejo en la laca)
  const MAXH = 6000, aB = new Float32Array(MAXH * 4), aK = new Float32Array(MAXH * 2);
  const gB = new THREE.InstancedBufferGeometry();
  gB.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3));
  const iB = new THREE.InstancedBufferAttribute(aB, 4), iK = new THREE.InstancedBufferAttribute(aK, 2); gB.setAttribute('b', iB); gB.setAttribute('k', iK);
  const matHaz = (espejo) => new THREE.ShaderMaterial({ uniforms: { ...U, ancho: { value: .0028 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 b; attribute vec2 k; uniform float ancho; varying vec2 vQ; varying float vE, vR, vH;
      void main(){ float edad=k.x; float sube=1.-pow(1.-clamp(edad/.35,0.,1.),3.);           // el haz sale disparado y se queda
        float top=b.z*sube, cola=0.;                              // y se consume desde abajo
        float z=mix(cola,top,position.y); vH=position.y;
        vec3 base=vec3(b.x-.5,.5-b.y,b.w), up=vec3(0.,0.,1.); vec3 vd=normalize(cameraPosition-base); vec3 rt=normalize(cross(up,vd));
        float w=ancho*(1.+edad*.4)*clamp(length(cameraPosition-base)*2.,.25,3.);
        vec3 p=base+rt*position.x*w*step(.002,b.z)+up*z; vH=0.; ${espejo ? 'p.z=2.*b.w-p.z;' : ''}
        vQ=vec2(position.x*2.,position.y); vE=exp(-edad*.75)*smoothstep(0.,.03,edad); vH=1.-smoothstep(.25,.45,edad); vR=k.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vQ; varying float vE, vR, vH; void main(){ float x=abs(vQ.x);
        float borde=1.-smoothstep(.55,1.,x); float nucleo=exp(-x*x*40.), halo=(exp(-x*x*3.)*.22+exp(-x*x*.8)*.05)*borde;
        float cab=0.;
        float a=(nucleo+halo)*vE*(pow(1.-vQ.y,1.4)*.9+.05+cab*nucleo);
        vec3 c=mix(vec3(.92,.95,1.),vec3(1.,.06,.03),vR)*a*${espejo ? '.42*pow(1.-vQ.y,2.)' : '2.2'};
        gl_FragColor=vec4(min(c,vec3(8.)),1.); }` });
  const haz = new THREE.Mesh(gB, matHaz(false)), hazE = new THREE.Mesh(gB, matHaz(true)); haz.frustumCulled = hazE.frustumCulled = false; S.add(hazE); S.add(haz);

  // ---------- FLARE en la base de cada haz (un punto que quema la laca)
  const gF = new THREE.InstancedBufferGeometry(); gF.setAttribute('position', gB.getAttribute('position')); gF.setAttribute('b', iB); gF.setAttribute('k', iK);
  const flare = new THREE.Mesh(gF, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 b; attribute vec2 k; varying vec2 vQ; varying float vE, vR;
      void main(){ vec3 base=vec3(b.x-.5,.5-b.y,b.w+.0005); vec4 cv=viewMatrix*vec4(base,1.); float s=.012*(.6+b.z*2.);
        vQ=vec2(position.x*2.,position.y*2.-1.); cv.xy+=vQ*s; vE=exp(-k.x*2.2); vR=k.y; gl_Position=projectionMatrix*cv; }`,
    fragmentShader: `varying vec2 vQ; varying float vE, vR; void main(){ float r=length(vQ); float a=(exp(-r*r*60.)*1.4+exp(-r*r*6.)*.12)*vE;
        gl_FragColor=vec4(mix(vec3(1.,.97,.94),vec3(1.,.08,.04),vR)*a,1.); }` }));
  flare.frustumCulled = false; S.add(flare);

  // ---------- INSCRIPCIONES: el nombre de la red y su bloque, grabados en el aire al pie de su haz (con niebla, profundidad y desenfoque)
  const NI = 4, insc = [];
  for (let i = 0; i < NI; i++) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 112; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    m.up.set(0, 0, 1); m.visible = false; m.frustumCulled = false; S.add(m); insc.push({ cv, cx: cv.getContext('2d'), tx, m, clave: null, k: -1 }); }
  function grabaTexto(cx, t, x0, y0, cel, k, rojo) { const G = (typeof window !== 'undefined' && window.glifoM) || (() => 0);
    for (let i = 0; i < t.length; i++) { const g = G(t[i]); if (!g) continue; const vis = Math.max(0, Math.min(1, (k * 1.2 - i / t.length) * 12)); if (vis <= 0) continue;
      cx.fillStyle = rojo ? 'rgba(255,40,30,' + vis + ')' : 'rgba(236,241,250,' + vis + ')';
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (Math.floor(g / 2 ** (34 - (r * 5 + c))) % 2) cx.fillRect(x0 + i * cel * 6.2 + c * cel + cel * .1, y0 + r * cel + cel * .1, cel * .8, cel * .8); } }
  function inscribe(lista) { 
    const libres = insc.filter(s => !lista.some(e => e.t0 + e.prefijo === s.clave));
    for (const s of insc) s.usada = false;
    for (const e of lista) { let s = insc.find(s => s.clave === e.t0 + e.prefijo) || libres.shift(); if (!s) continue; s.usada = true;
      const k = Math.min(1, e.edad * 2.2); if (s.clave !== e.t0 + e.prefijo || s.k < 1) { s.clave = e.t0 + e.prefijo; s.k = k;
        const cx = s.cx; cx.clearRect(0, 0, 1024, 112); const l1 = e.nombre ? e.nombre.toUpperCase().slice(0, 30) : 'RUTA RETIRADA', l2 = e.prefijo + (e.hora ? ' · ' + e.hora : '');
        cx.fillStyle = 'rgba(236,241,250,.55)'; cx.fillRect(0, 6, 3, 100);
        grabaTexto(cx, l1, 18, 8, 6.4, k, e.rojo > 0); grabaTexto(cx, l2, 18, 66, 4.6, k * .9, false); s.tx.needsUpdate = true; }
      const zb = alto(e.x, e.y), base = new THREE.Vector3(e.x - .5, .5 - e.y, zb), d = base.distanceTo(cam.position), hW = d * .042;
      const rt = new THREE.Vector3().subVectors(cam.position, base).setZ(0).normalize(); const der = new THREE.Vector3(-rt.y, rt.x, 0);
      s.m.scale.set(hW * 1024 / 112, hW, 1); s.m.position.copy(base).addScaledVector(der, hW * .35 + hW * 1024 / 112 / 2).setZ(zb + hW * .9);
      s.m.lookAt(cam.position.x, cam.position.y, s.m.position.z);
      s.m.material.opacity = Math.min(1, e.edad / .25) * Math.max(0, Math.min(1, (4.2 - e.edad) / 1.2)) * 1.6; s.m.visible = true; }
    for (const s of insc) if (!s.usada) { s.m.visible = false; s.clave = null; s.k = -1; } }

  // ---------- post: bloom de tres escalas + estela anamórfica, ACES, viñeta, grano muy sutil
  const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  const pase = (m, tgt) => { quad.material = m; R.setRenderTarget(tgt); R.render(qs, oc); };
  const Mbl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, umbral: { value: 0 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; uniform float umbral; varying vec2 vUv;
      vec3 s(vec2 o){ vec3 c=min(texture2D(t,vUv+o).rgb,vec3(48.)); return max(c-umbral,0.); }
      void main(){ vec3 c=s(vec2(0.))*.227+(s(d*1.38)+s(-d*1.38))*.316+(s(d*3.23)+s(-d*3.23))*.07; gl_FragColor=vec4(c,1.); }` });
  const Mvol = new THREE.ShaderMaterial({ uniforms: { dep: { value: null }, pinv: { value: new THREE.Matrix4() }, lv: { value: Array.from({ length: 96 }, () => new THREE.Vector4()) }, nL: { value: 0 }, roja: { value: new THREE.Vector4() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D dep; uniform mat4 pinv; uniform vec4 lv[96]; uniform vec4 roja; uniform int nL; varying vec2 vUv;
      float integra(vec3 D, float Lr, vec3 C, float e){ float t0=dot(C,D); float h=sqrt(max(dot(C,C)-t0*t0,0.)+e); return (atan((Lr-t0)/h)-atan(-t0/h))/h; }
      void main(){ float d=texture2D(dep,vUv).r; vec4 p=pinv*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 P=p.xyz/p.w; float Lr=d>=.99999?.8:length(P); vec3 D=normalize(P);
        float s=0.; for(int i=0;i<96;i++){ if(i>=nL) break; vec4 L=lv[i]; if(L.w<=0.) continue; s+=L.w*integra(D,Lr,L.xyz,.00002); }
        vec3 c=vec3(.75,.8,.9)*s*.00007;
        if(roja.w>0.) c+=vec3(1.,.06,.03)*roja.w*integra(D,Lr,roja.xyz,.0004)*.0015;
        gl_FragColor=vec4(c,1.); }` });
  const Mfin = new THREE.ShaderMaterial({ uniforms: { txt: { value: null }, tA: { value: 0 }, t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, an: { value: null }, df: { value: null }, vol: { value: null }, dep: { value: null }, foco: { value: .1 }, apert: { value: 1 }, near: { value: .0002 }, far: { value: 20 }, tt: { value: 0 }, expo: { value: 1 }, res: { value: new THREE.Vector2() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D txt; uniform float tA; uniform sampler2D t, b1, b2, b3, an, df, vol, dep; uniform float tt, expo, foco, apert, near, far; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 q=vUv-.5; vec3 c=min(max(texture2D(t,vUv).rgb,0.),vec3(48.));
        float d=texture2D(dep,vUv).r, z=near*far/(far-d*(far-near)); float coc=clamp(abs(1./foco-1./z)*foco*apert*.9,0.,1.);   // desenfoque de profundidad
        c=mix(c,min(max(texture2D(df,vUv).rgb,0.),vec3(48.)),smoothstep(.05,.6,coc));
        c+=texture2D(vol,vUv).rgb;
        if(tA>0.){ vec4 tx=texture2D(txt,vUv); vec4 tg=textureLod(txt,vUv,3.); c=c*(1.-tx.a*.7)+tx.rgb*tx.a*2.4+tg.rgb*tg.a*.9; }   // el texto vive dentro de la imagen: gradación, grano y un brillo propio
        c+=texture2D(b1,vUv).rgb*.35+texture2D(b2,vUv).rgb*.45+texture2D(b3,vUv).rgb*.6+texture2D(an,vUv).rgb*vec3(.55,.65,.9)*.35;
        c=aces(min(c*expo,vec3(60.))); float lu=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(lu),c,.78); c=c*c*(3.-2.*c)*.35+c*.65; c=c*(1.-vec3(.012,.013,.016))+vec3(.012,.013,.016); c*=1.-dot(q*vec2(1.,1.3),q*vec2(1.,1.3))*.9;
        float g=hh(vUv*res+fract(tt*7.1)*91.)-.5; c+=g*.014*(1.-smoothstep(.1,.5,dot(c,vec3(.33))));
        gl_FragColor=vec4(pow(max(c,0.),vec3(1.08)),1.); }` });
  let rt, a1, a2, b1, b2, c1, c2, h1, h2, d1, d2, v1, v2;
  function resize(w, h) { W = w; H = h; [rt, a1, a2, b1, b2, c1, c2, h1, h2, d1, d2, v1, v2].forEach(x => x && x.dispose());
    const F = { type: THREE.HalfFloatType };
    rt = new THREE.WebGLRenderTarget(W, H, { ...F, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H, THREE.FloatType);
    d1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, F); d2 = d1.clone(); v1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, F); v2 = v1.clone();
    a1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, F); a2 = a1.clone(); b1 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, F); b2 = b1.clone();
    c1 = new THREE.WebGLRenderTarget(W >> 5, H >> 5, F); c2 = c1.clone(); h1 = new THREE.WebGLRenderTarget(W >> 2, H >> 4, F); h2 = h1.clone();
    R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); Mfin.uniforms.res.value.set(W, H); }
  resize(W, H);
  const blur = (src, a, b, umbral = 0, ex = 1, ey = 1) => { Mbl.uniforms.umbral.value = umbral; Mbl.uniforms.t.value = src.texture; Mbl.uniforms.d.value.set(ex / a.width, 0); pase(Mbl, b);
    Mbl.uniforms.umbral.value = 0; Mbl.uniforms.t.value = b.texture; Mbl.uniforms.d.value.set(0, ey / a.height); pase(Mbl, a); };

  let txT = null;
  // st: {pos, mira (lienzo en [0,1]², z altura), fov, expo, t, pais, roj}
  function dibuja(st) {
    U.T.value = st.t / 1000; U.hl.value = st.hilo ?? .035; U.trazo.value = st.trazo ?? 1;
    const pp = st.paises && st.paises[0]; if (pp) { st.pais = pp.i; st.roj = pp.k; } U.pais.value = st.pais || 0; U.roj.value = st.roj || 0;
    const n = Math.min(MAXH, haces.length); for (let i = 0; i < n; i++) { const h = haces[haces.length - n + i], o = i * 4; aB[o] = h.x; aB[o + 1] = h.y; aB[o + 2] = h.h; aB[o + 3] = h._zb ?? (h._zb = alto(h.x, h.y)); aK[i * 2] = ahora - h.t0; aK[i * 2 + 1] = h.rojo; }
    { const Ls = U.luces.value; let j = 0; for (let i = haces.length - 1; i >= 0 && j < Ls.length; i--) { const h = haces[i], e = ahora - h.t0; if (e < 0) continue; if (e > 5) break;
        const I = Math.min(1.6, (h.grande ? 1. + h.h * 2 : .22) * Math.exp(-e * (h.grande ? .55 : 1.6)) * Math.min(1, e / .05)); if (I < .03) continue; Ls[j++].set(h.x - .5, .5 - h.y, I, e); }
      for (; j < Ls.length; j++) Ls[j].set(0, 0, 0, 0); }
    U.amb.value = st.amb ?? .3;
    gB.instanceCount = gF.instanceCount = n; for (const [at, k] of [[iB, 4], [iK, 2]]) { at.clearUpdateRanges(); if (n) { at.addUpdateRange(0, n * k); at.needsUpdate = true; } } haz.visible = hazE.visible = flare.visible = n > 0;
    cam.fov = H > W ? 2 * Math.atan(Math.tan(st.fov * Math.PI / 360) * 1.4) * 180 / Math.PI : st.fov; cam.updateProjectionMatrix(); cam.position.set(st.pos[0] - .5, .5 - st.pos[1], st.pos[2] + alto(st.pos[0], st.pos[1]) + .002); cam.lookAt(st.mira[0] - .5, .5 - st.mira[1], (st.mira[2] || 0) + alto(st.mira[0], st.mira[1]));
    cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    inscribe(st.inscripciones === false ? [] : etiquetas(st.nInsc ?? 3, 4.2));
    R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(S, cam);
    { const lv = Mvol.uniforms.lv.value, v = new THREE.Vector3(); let j = 0;
      for (let i = haces.length - 1; i >= 0 && j < lv.length - 2; i--) { const h = haces[i], e = ahora - h.t0; if (e < 0) continue; if (e > 6) break; if (!h.grande) continue;
        const I = (1 + h.h * 3) * Math.exp(-e * .5) * Math.min(1, e / .05), zb = alto(h.x, h.y);
        for (const f of [.08, .35, .7]) { v.set(h.x - .5, .5 - h.y, zb + h.h * f * Math.min(1, e / .35)).applyMatrix4(cam.matrixWorldInverse); lv[j++].set(v.x, v.y, v.z, I); } }
      Mvol.uniforms.nL.value = j;   // el bucle del shader se corta en la última luz encendida (antes recorría siempre las 96)
      for (; j < lv.length; j++) lv[j].set(0, 0, 0, 0);
      Mvol.uniforms.pinv.value.copy(cam.projectionMatrixInverse); Mvol.uniforms.dep.value = rt.depthTexture;
      const rj = Mvol.uniforms.roja.value; rj.set(0, 0, 0, 0);
      if (st.roj > 0 && st.paisPos) { v.set(st.paisPos[0] - .5, .5 - st.paisPos[1], alto(st.paisPos[0], st.paisPos[1]) + .01).applyMatrix4(cam.matrixWorldInverse); rj.set(v.x, v.y, v.z, st.roj); }
      pase(Mvol, v1); blur(v1, v1, v2, 0, 1.5, 1.5); }
    blur(rt, d1, d2, 0, 1, 1); blur(d1, d1, d2, 0, 1.6, 1.6); blur(d1, d1, d2, 0, 2.4, 2.4);
    Mfin.uniforms.df.value = d1.texture; Mfin.uniforms.vol.value = v1.texture; Mfin.uniforms.dep.value = rt.depthTexture;
    { const m = new THREE.Vector3(st.mira[0] - .5, .5 - st.mira[1], (st.mira[2] || 0) + alto(st.mira[0], st.mira[1])); Mfin.uniforms.foco.value = Math.max(.003, m.distanceTo(cam.position)); }
    if (st.texto) { if (!txT || txT.image !== st.texto) { txT && txT.dispose(); txT = new THREE.CanvasTexture(st.texto); txT.generateMipmaps = true; txT.minFilter = THREE.LinearMipmapLinearFilter; txT.colorSpace = THREE.NoColorSpace; }
      if (st.textoNuevo !== false || txT.version === 0) txT.needsUpdate = true; Mfin.uniforms.txt.value = txT; Mfin.uniforms.tA.value = 1; } else Mfin.uniforms.tA.value = 0;   // solo se sube si el texto cambió
    Mfin.uniforms.apert.value = st.apertura ?? 1; Mfin.uniforms.near.value = cam.near; Mfin.uniforms.far.value = cam.far;
    blur(rt, a1, a2, .25); blur(a1, b1, b2); blur(b1, c1, c2, 0, 2, 2); blur(a1, h1, h2, .2, 6, .3); blur(h1, h1, h2, 0, 12, .2);
    Object.assign(Mfin.uniforms.t, { value: rt.texture }); Mfin.uniforms.b1.value = a1.texture; Mfin.uniforms.b2.value = b1.texture; Mfin.uniforms.b3.value = c1.texture; Mfin.uniforms.an.value = h1.texture;
    Mfin.uniforms.tt.value = st.t / 1000; Mfin.uniforms.expo.value = st.expo ?? 1;
    pase(Mfin, null);
  }
  // dónde cae en pantalla un punto del lienzo (para escribir el nombre al pie de su haz). null si queda fuera.
  const _v = new THREE.Vector3();
  function proyecta(x, y, z = 0) { _v.set(x - .5, .5 - y, z).project(cam); if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05) return null; return [(_v.x * .5 + .5) * W, (1 - (_v.y * .5 + .5)) * H]; }
  // los haces que suenan (grandes) y tienen nombre, de los últimos segundos: los n más grandes que se ven
  function etiquetas(n = 3, maxEdad = 4) { const out = [];
    for (let i = haces.length - 1; i >= 0 && out.length < 40; i--) { const h = haces[i], e = ahora - h.t0; if (e > maxEdad) break; if (!h.grande || !h.prefijo || e < 0) continue;
      const p = proyecta(h.x, h.y); if (p) out.push({ ...h, edad: e, px: p[0], py: p[1] }); }
    out.sort((a, b) => b.lado - a.lado || a.edad - b.edad); const sel = [];
    for (const h of out) { if (sel.every(o => Math.hypot(o.px - h.px, o.py - h.py) > W * .12)) sel.push(h); if (sel.length >= n) break; }
    return sel; }
  return { evento, avanza, dibuja, resize, proyecta, etiquetas, R, get ahora() { return ahora; } };
}

// la misma decisión para imagen y sonido: cuánto sube el haz de una retirada y si suena (los grandes suenan, siempre)
export function corteDe(prefijo, rs) {
  let h = 2166136261; for (let i = 0; i < prefijo.length; i++) { h ^= prefijo.charCodeAt(i); h = Math.imul(h, 16777619); }
  let v = ((h >>> 0) % 100000) / 100000; const lado = Math.max(...rs.map(r => Math.max(r[2], r[3])));
  const grande = v > .91 || lado >= 4; if (grande) v = Math.max(v, .93);
  return { alto: v, grande, lado };
}
