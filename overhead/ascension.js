// VØID_LOOM · OVERHEAD · ASCENSIÓN — la cámara sube desde la sala hasta el techo de máquinas.
// Todo en coordenadas reales (ECI), escala 1 unidad = 10 km. La Tierra es un disco negro absoluto con su borde de luz;
// cada satélite es un punto en su posición real, iluminado o en la sombra, con desenfoque de lente (bokeh).
import * as THREE from './vendor/three.js';

const K = 1 / 10, RT = 6378.137 * K, RAD = Math.PI / 180;
// EL CIELO REPARTIDO: un color por dueño
export const GRUPOS = ['SPACEX', 'ONEWEB', 'AMAZON', 'CHINA', 'RUSIA', 'MILITAR', 'EUROPA', 'RESTO'];
const PALETA = ['#cfe2ff', '#ffb000', '#39ff6a', '#ff2a1a', '#8a2bff', '#ff2bd6', '#00e5ff', '#8c8c8c'].map(c => new THREE.Color(c));

export async function crear(opts) {
  const { canvas, w, h, sats, estrellas: cat } = opts;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
  R.setPixelRatio(1); R.setSize(w, h, false); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, w / h, .001, 200000), camC = new THREE.PerspectiveCamera(60, w / h, .05, 5000);
  const Ucolor = { value: 0 }, Usolo = { value: 0 }, Usol = { value: new THREE.Vector3(1, 0, 0) }, Upx = { value: h / 1080 }, Ufoco = { value: 50 }, Uap = { value: 0 }, Ufov = { value: 60 }, UT = { value: 0 };

  // ---------- firmamento (ECI = ecuatorial): catálogo real
  {
    const n = cat.length, P = new Float32Array(n * 3), M = new Float32Array(n * 2);
    cat.forEach(([ra, de, mag, bv], i) => { const a = ra * RAD, d = de * RAD; P.set([Math.cos(d) * Math.cos(a) * 150000, Math.cos(d) * Math.sin(a) * 150000, Math.sin(d) * 150000], i * 3); M.set([mag, bv], i * 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('m', new THREE.BufferAttribute(M, 2));
    const st = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: Upx, fov: Ufov },
      vertexShader: `attribute vec2 m; uniform float px, fov; varying float vA; varying vec3 vC; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float b=pow(10.,-.4*(m.x-1.)); vA=min(1.4,b*1.8*clamp(60./fov,1.,3.)); vC=mix(vec3(.75,.82,1.),vec3(1.,.86,.7),clamp((m.y+.1)/1.6,0.,1.));
        gl_PointSize=px*(1.4+min(4.,b*3.)); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); gl_FragColor=vec4(vC*(exp(-r*9.)+.06*exp(-r*2.))*vA,1.); }` }));
    st.frustumCulled = false; st.renderOrder = -10; S.add(st);
  }
  // ---------- Vía Láctea: su plano real (polo norte galáctico y centro en Sagitario), nubes y polvo; y 160.000 estrellas débiles
  {
    const eq = (ra, de) => { const a = ra * RAD, d = de * RAD; return new THREE.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)); };
    const GX = eq(266.405, -28.936), GZ = eq(192.8595, 27.1283), GY = GZ.clone().cross(GX);
    const via = new THREE.Mesh(new THREE.SphereGeometry(160000, 96, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { gx: { value: GX }, gy: { value: GY }, gz: { value: GZ } },
      vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 gx, gy, gz; varying vec3 vD;
        float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
          return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*n3(p); p*=2.07; a*=.5; } return s; }
        void main(){ vec3 d=normalize(vD); float b=asin(clamp(dot(d,gz),-1.,1.)), l=atan(dot(d,gy),dot(d,gx));
          float banda=exp(-pow(b/.17,2.)), nucleo=exp(-pow(l/.75,2.)-pow(b/.11,2.));
          vec3 g=vec3(dot(d,gx),dot(d,gy),dot(d,gz)); float nube=fbm(g*6.+2.), fino=fbm(g*22.+9.);
          float polvo=smoothstep(.42,.72,fbm(g*9.+5.))*exp(-pow(b/.06,2.));
          float mw=(banda*(.3+1.1*nube*nube)+nucleo*1.6)*(1.-.85*polvo)*(.75+.5*fino);
          vec3 c=mix(vec3(.030,.032,.039),vec3(.044,.038,.032),nucleo)*mw;
          gl_FragColor=vec4(c,1.); }` }));
    via.renderOrder = -12; via.frustumCulled = false; S.add(via);
    let se = 777; const rnd = () => (se = (se * 16807) % 2147483647) / 2147483647;
    const P = [], M = [];
    for (let i = 0; P.length / 3 < 160000 && i < 3e6; i++) {
      const z = rnd() * 2 - 1, f = rnd() * 6.2832, r = Math.sqrt(1 - z * z), v = new THREE.Vector3(r * Math.cos(f), r * Math.sin(f), z);
      const b = Math.asin(v.dot(GZ)), l = Math.atan2(v.dot(GY), v.dot(GX));
      const p = .14 + .86 * Math.exp(-Math.pow(b / .2, 2)) + .9 * Math.exp(-Math.pow(l / .5, 2) - Math.pow(b / .14, 2)); if (rnd() > p / 1.9) continue;
      P.push(v.x * 150000, v.y * 150000, v.z * 150000); M.push(6.2 + 4.3 * Math.pow(rnd(), .5), .2 + rnd() * 1.2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('m', new THREE.Float32BufferAttribute(M, 2));
    const deb = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: Upx, fov: Ufov },
      vertexShader: `attribute vec2 m; uniform float px, fov; varying float vA; varying vec3 vC; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float zoom=clamp(60./fov,1.,6.); float b=pow(10.,-.4*(m.x-1.)); vA=min(1.,b*7.*(1.+.6*log2(zoom)));
        vC=mix(vec3(.72,.80,1.),vec3(1.,.85,.68),clamp((m.y+.1)/1.6,0.,1.)); gl_PointSize=px*1.5; if(vA<.01) gl_Position=vec4(9.,9.,9.,1.); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; gl_FragColor=vec4(vC*exp(-dot(q,q)*5.)*vA,1.); }` }));
    deb.frustumCulled = false; deb.renderOrder = -11; S.add(deb);
  }

  // ---------- la atmósfera vista desde dentro (solo cerca del suelo): resplandor del horizonte y domo ámbar de la ciudad
  const Ualt = { value: 0 }, Uarriba = { value: new THREE.Vector3(0, 0, 1) };
  const aire = new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
    uniforms: { alt: Ualt, arriba: Uarriba, sol: Usol },
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float alt; uniform vec3 arriba, sol; varying vec3 vD; void main(){ float e=dot(normalize(vD),arriba);
      float k=exp(-alt/22.);                                                        // se apaga al subir (km)
      vec3 c=vec3(.010,.013,.022)*exp(-max(e,0.)*2.5)+vec3(.05,.03,.016)*exp(-abs(e)*14.)*(1.+.5*smoothstep(.0,-.2,e));
      c+=vec3(.03,.045,.07)*pow(max(0.,dot(normalize(vD),sol)),6.)*exp(-max(e,0.)*3.);  // el poniente
      gl_FragColor=vec4(c*k*step(-.35,e),1.); }` }));
  aire.renderOrder = -20; aire.frustumCulled = false; S.add(aire);

  // ---------- la Tierra: negro absoluto que tapa, y un borde de atmósfera solo donde le da el sol
  const luces = new THREE.TextureLoader().load(opts.luces || 'memoria/luces.png'); luces.colorSpace = THREE.NoColorSpace;
  const Usala = { value: new THREE.Vector3(1, 0, 0) };
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(RT, 256, 128), new THREE.ShaderMaterial({ uniforms: { luces: { value: luces }, sol: Usol, T: UT, sala: Usala },
    vertexShader: `varying vec3 vL, vW; void main(){ vL=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=normalize(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D luces; uniform vec3 sol, sala; uniform float T; varying vec3 vL, vW;
      void main(){ float lon=atan(vL.y,vL.x), lat=asin(clamp(vL.z,-1.,1.)); vec2 uv=vec2(lon/6.2832+.5, lat/3.1416+.5);
        float noche=smoothstep(.08,-.12,dot(vW,sol)); vec3 L=texture2D(luces,uv).rgb; float l=dot(L,vec3(.33));
<<<<<<< HEAD
        float gr=fract(sin(dot(floor(uv*vec2(8192.,4096.)),vec2(12.9898,78.233)))*43758.5453);   // grano de calle: rompe la mancha en puntos
        float l2=pow(l,2.2)*(.25+1.5*smoothstep(.55,.98,gr));
        vec3 c=vec3(1.,.58,.26)*l2*1.05*noche;                       // la ciudad: ámbar
=======
        vec3 c=vec3(1.,.58,.26)*pow(l,2.4)*1.1*noche;                       // la ciudad: ámbar
>>>>>>> origin/main
        c+=vec3(.012,.014,.02)*smoothstep(-.1,.4,dot(vW,sol));               // el día: casi negro
        float ds=distance(vW,sala); c+=vec3(1.)*exp(-ds*ds*4e5)*(1.2+.8*sin(T*3.));   // la sala: un punto que late
        gl_FragColor=vec4(c,1.); }` }));
  tierra.renderOrder = 0; S.add(tierra);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RT * 1.012, 192, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { sol: Usol },
    vertexShader: `varying vec3 vN, vW; void main(){ vN=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sol; varying vec3 vN, vW; const float RT=637.8136999999999; void main(){ vec3 V=normalize(cameraPosition-vW);
      float limbo=pow(clamp(1.-abs(dot(vN,V)),0.,1.),14.); float dia=smoothstep(-.2,.35,dot(vN,sol)); float haciaSol=pow(max(0.,dot(-V,sol)),12.)*smoothstep(-.35,.05,dot(vN,sol));
      float fuera=smoothstep(RT*1.02,RT*1.08,length(cameraPosition)); gl_FragColor=vec4((vec3(.55,.66,.95)*dia*1.1+vec3(1.,.70,.42)*haciaSol*7.)*limbo*fuera,1.); }` }));
  atm.renderOrder = 1; S.add(atm);
  const brillo = new THREE.Mesh(new THREE.SphereGeometry(RT * 1.0149, 192, 96), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { sol: Usol },
    vertexShader: `varying vec3 vN, vW; void main(){ vN=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sol; varying vec3 vN, vW; const float RT=${RT.toFixed(3)}; void main(){ vec3 V=normalize(cameraPosition-vW);
      float c=clamp(1.-abs(dot(vN,V)),0.,1.); float capa=pow(c,40.)*1.4+pow(c,10.)*.08;
      float noche=smoothstep(.15,-.25,dot(vN,sol)); float fuera=smoothstep(RT*1.03,RT*1.1,length(cameraPosition));
      gl_FragColor=vec4(vec3(.16,.42,.30)*capa*noche*fuera,1.); }` }));
  brillo.renderOrder = 1; S.add(brillo);

  // ---------- el sol: un disco blanco y su halo (la Tierra lo tapa)
  const solG = new THREE.BufferGeometry(); solG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  const solP = new THREE.Points(solG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: Upx },
    vertexShader: `uniform float px; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=px*260.; }`,
    fragmentShader: `void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); float k=smoothstep(.06,.045,r)*40.+exp(-r*9.)*2.5+exp(-r*4.)*.35; k*=smoothstep(1.,.7,r);
      float rayo=exp(-abs(q.y)*60.)*exp(-abs(q.x)*2.5)*3.*smoothstep(1.,.6,abs(q.x));                 // destello anamórfico
      gl_FragColor=vec4(vec3(1.,.96,.9)*(k+rayo),1.); }` }));
  solP.frustumCulled = false; solP.renderOrder = 3; S.add(solP);

  // ---------- las máquinas
  const N = sats.length, P = new Float32Array(N * 3), A = new Float32Array(N * 4);   // luz, mag0, nuevo, id
  sats.forEach((s, i) => A.set([1, s.mag0, (s.nuevo ? 10 : 0) + Math.max(0, GRUPOS.indexOf(s.grupo || 'RESTO')), (s.id % 997) / 997], i * 4));
  const gS = new THREE.BufferGeometry(); gS.setAttribute('position', new THREE.BufferAttribute(P, 3)); gS.setAttribute('a', new THREE.BufferAttribute(A, 4));
  const maquinas = new THREE.Points(gS, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: Upx, foco: Ufoco, ap: Uap, T: UT, sol: Usol, pal: { value: PALETA }, colorD: Ucolor, solo: Usolo },
    vertexShader: `attribute vec4 a; uniform float px, foco, ap, T, colorD, solo; uniform vec3 sol; uniform vec3 pal[8]; varying float vA; varying vec3 vR; varying float vB;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float dist=max(-mv.z,1e-4)*10.;                                   // km
        float luz=a.x; if(luz<0.){ gl_Position=vec4(9.,9.,9.,1.); return; }
        // brillo: magnitud propia + distancia (en km), y los paneles que destellan
        // brillo estilizado: siempre visibles (es un enjambre), más fuertes cuanto más cerca, y los paneles destellan
        float fl=.5+.5*sin(T*(.6+a.w*3.)+a.w*40.);
        float b=(1.4+7.*exp(-dist/900.)+4.*pow(fl,16.))*pow(10.,-.4*(a.y-4.6)*.35);
        float sombra=.06;                                                // en la sombra: casi nada, pero están
        float nuevo=step(9.5,a.z); int gi=int(mod(a.z,10.)+.5); vR=mix(mix(vec3(.9,.93,1.),pal[gi],colorD),vec3(1.),nuevo*.45);
        float apaga=gi==0?mix(1.,.35,colorD*(1.-solo)):1.-solo;
        vA=min(3.,b*(1.+nuevo*2.))*mix(sombra,1.,luz)*apaga*(gi==0?1.:1.+colorD*3.);
        // bokeh: círculo de confusión según la distancia al foco
        float coc=ap*abs(1./max(dist,.01)-1./foco)*foco;
        float s=px*(1.6+min(2.5,b*1.2))*(gi==0?1.:1.+colorD*1.2), tam=s+px*min(60.,coc*18.);
        vB=clamp((tam-s)/max(tam,1.),0.,1.); vA*=s*s/(tam*tam)*(1.+vB*1.5);
        if(!(vA>=0.&&vA<100.)) vA=0.; gl_PointSize=tam; if(vA<.0015) gl_Position=vec4(9.,9.,9.,1.); }`,
    fragmentShader: `varying float vA; varying vec3 vR; varying float vB; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q);
      float nit=exp(-r*r*5.), disco=smoothstep(1.,.86,r)*(.75+.25*smoothstep(.55,.95,r));  // el bokeh con borde (como un objetivo real)
      float k=mix(nit,disco,vB); gl_FragColor=vec4(vR*k*vA,1.); }` }));
  maquinas.frustumCulled = false; maquinas.renderOrder = 2; S.add(maquinas);
  // ESTELAS: cada máquina deja detrás el camino de sus últimos segundos (velocidad real)
  const NSEG = 6, eP = new Float32Array(N * NSEG * 6), eA = new Float32Array(N * NSEG * 4);
  const gEs = new THREE.BufferGeometry(); gEs.setAttribute('position', new THREE.BufferAttribute(eP, 3)); gEs.setAttribute('a', new THREE.BufferAttribute(eA, 2));
  const estelas = new THREE.LineSegments(gEs, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { pal: { value: PALETA }, colorD: Ucolor, solo: Usolo },
    vertexShader: `attribute vec2 a; uniform vec3 pal[8]; uniform float colorD, solo; varying vec3 vC; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
      float dist=-mv.z*10.; float nuevo=step(9.5,abs(a.x)); int gi=int(mod(abs(a.x),10.)+.5); float cola=a.y;
      vC=mix(mix(vec3(.82,.88,1.),pal[gi],colorD),vec3(1.),nuevo*.5)*(.35+.9*exp(-dist/1200.))*(1.+nuevo*1.5)*pow(1.-cola,2.2)*(a.x<0.?.05:1.)*.62*(gi==0?mix(1.,.35,colorD*(1.-solo)):(1.-solo)*(1.+colorD*3.)); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }` }));
  estelas.frustumCulled = false; estelas.renderOrder = 2; S.add(estelas);
  function mueve(est) {
    P.set(est.P); for (let i = 0; i < N; i++) P[i * 3] *= K, P[i * 3 + 1] *= K, P[i * 3 + 2] *= K, A[i * 4] = est.L[i];
    gS.attributes.position.needsUpdate = true; gS.attributes.a.needsUpdate = true;
    Usol.value.set(est.sol.u.x, est.sol.u.y, est.sol.u.z);
    const tau = est.estela ?? opts.estela ?? 110;   // segundos de estela (corta cerca, larga en el espacio)
    for (let i = 0; i < N; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], g = A[i * 4 + 2], l = est.L[i], vx = est.V[i * 3] * K, vy = est.V[i * 3 + 1] * K, vz = est.V[i * 3 + 2] * K;
      // eje de la órbita (h = r × v) y velocidad angular: la estela es un arco, no una recta
      let hx = y * vz - z * vy, hy = z * vx - x * vz, hz = x * vy - y * vx; const hn = Math.hypot(hx, hy, hz) || 1; hx /= hn; hy /= hn; hz /= hn;
      const r = Math.hypot(x, y, z) || 1, w = Math.hypot(vx, vy, vz) / r;
      const largo = tau * (g >= 9.5 ? 2.5 : (.35 + .65 * ((i * 2654435761 >>> 0) % 1000) / 1000));
      const sg = l < .05 ? -1 : 1, gg = sg * Math.max(g, .01);
      let px = x, py = y, pz = z;
      for (let k = 1; k <= NSEG; k++) {
        const th = -w * largo * k / NSEG, c = Math.cos(th), sn = Math.sin(th), d = hx * x + hy * y + hz * z;
        const qx = x * c + (hy * z - hz * y) * sn + hx * d * (1 - c), qy = y * c + (hz * x - hx * z) * sn + hy * d * (1 - c), qz = z * c + (hx * y - hy * x) * sn + hz * d * (1 - c);
        const o = (i * NSEG + k - 1); eP.set([px, py, pz, qx, qy, qz], o * 6); eA.set([gg, (k - 1) / NSEG, gg, k / NSEG], o * 4); px = qx; py = qy; pz = qz; }
    }
    gEs.attributes.position.needsUpdate = true; gEs.attributes.a.needsUpdate = true;
    solG.attributes.position.array.set([est.sol.u.x * 120000, est.sol.u.y * 120000, est.sol.u.z * 120000]); solG.attributes.position.needsUpdate = true;
    tierra.rotation.z = est.g;                     // la Tierra gira (tiempo sidéreo): ECEF → ECI
    const sl = Math.hypot(est.sala.x, est.sala.y, est.sala.z); Usala.value.set(est.sala.x / sl, est.sala.y / sl, est.sala.z / sl);
  }

  // ---------- post: HDR, bloom amplio, ACES, viñeta y grano sutil
  let rt, rt2, b1, b2, b3, b4, acA, acB;
  const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  const Mbl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*.227;
      c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316; c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07; gl_FragColor=vec4(c,1.); }` });
  const Mfin = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b1: { value: null }, b2: { value: null }, tt: { value: 0 }, expo: { value: 1 }, res: { value: new THREE.Vector2() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t, b1, b2; uniform float tt, expo; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 ana(vec2 uv){ vec3 a=vec3(0.); for(int i=-14;i<=14;i++){ float k=float(i)/14.; vec3 s=texture2D(b1,uv+vec2(k*.22,0.)).rgb; a+=max(s-1.1,0.)*exp(-abs(k)*3.5); } return a*vec3(.55,.72,1.)*.05; }
<<<<<<< HEAD
      vec3 fantasmas(vec2 uv){ vec3 a=vec3(0.); for(int i=1;i<=4;i++){ vec2 g=(vec2(.5)-uv)*(float(i)*.42)+vec2(.5); vec3 s=texture2D(b2,g).rgb; a+=max(s-.6,0.)*vec3(.5,.7,1.)*(.035/float(i)); } return a; }
=======
      vec3 fantasmas(vec2 uv){ vec3 a=vec3(0.); for(int i=1;i<=4;i++){ vec2 g=(vec2(.5)-uv)*(float(i)*.42)+vec2(.5); vec3 s=texture2D(b2,g).rgb; a+=max(s-.35,0.)*vec3(.5,.7,1.)*(.06/float(i)); } return a; }
>>>>>>> origin/main
      void main(){ vec2 q=vUv-.5; vec2 ca=q*.0022;
        vec3 c=vec3(texture2D(t,vUv+ca).r,texture2D(t,vUv).g,texture2D(t,vUv-ca).b);
        c+=texture2D(b1,vUv).rgb*.35+texture2D(b2,vUv).rgb*.45+ana(vUv)+fantasmas(vUv); c=aces(c*expo*1.3);
        c*=1.-dot(q,q)*.6; float g=hh(vUv*res+fract(tt*7.1)*91.)-.5; c+=g*.016*(1.-smoothstep(.1,.5,dot(c,vec3(.33))));
        gl_FragColor=vec4(c,1.); }` });
  const Macc = new THREE.ShaderMaterial({ uniforms: { cur: { value: null }, prev: { value: null }, decay: { value: 0 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D cur, prev; uniform float decay; varying vec2 vUv; void main(){ vec3 c=texture2D(cur,vUv).rgb, p=texture2D(prev,vUv).rgb*decay; gl_FragColor=vec4(max(c,p),1.); }` });
  const Mdes = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null }, k: { value: 0 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t, b; uniform float k; varying vec2 vUv; void main(){ gl_FragColor=vec4(mix(texture2D(t,vUv).rgb,texture2D(b,vUv).rgb*1.15,k),1.); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  const pase = (m, tgt) => { quad.material = m; R.setRenderTarget(tgt); R.render(qs, oc); };
  const blur = (src, a, b) => { Mbl.uniforms.t.value = src.texture; Mbl.uniforms.d.value.set(1 / a.width, 0); pase(Mbl, b); Mbl.uniforms.t.value = b.texture; Mbl.uniforms.d.value.set(0, 1 / a.height); pase(Mbl, a); };
  function resize(W, H) {
    [rt, rt2, b1, b2, b3, b4, acA, acB].forEach(x => x && x.dispose());
    rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt2 = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type: THREE.HalfFloatType }); b2 = b1.clone();
    b3 = new THREE.WebGLRenderTarget(W >> 4, H >> 4, { type: THREE.HalfFloatType }); b4 = b3.clone();
    acA = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); acB = acA.clone();
    R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); Upx.value = H / 1080; Mfin.uniforms.res.value.set(W, H);
  }
  resize(w, h);

  function dibuja(st) {
    Ucolor.value = st.colorDueno ?? 0; Usolo.value = st.soloDueno ?? 0;
    UT.value = st.t / 1000; Ufoco.value = st.foco ?? 1e6; Uap.value = st.ap ?? 0; Ufov.value = st.fov;
    cam.fov = st.fov; cam.near = st.near ?? .001; cam.updateProjectionMatrix();
    cam.position.copy(st.pos); cam.up.copy(st.up); cam.lookAt(st.mira);
    aire.position.copy(st.pos); Uarriba.value.copy(st.pos).normalize(); Ualt.value = (st.pos.length() - RT) * 10;
    R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(S, cam);
    // ESCENA CERCANA (en metros, ejes ECI, cámara en el origen): el satélite real a escala
    let base = rt;
    if (st.cerca && st.verCerca !== false) {
      if (st.desenfoque) { blur(rt, b1, b2); Mbl.uniforms.t.value = b1.texture; blur(b1, b1, b2); Mdes.uniforms.t.value = rt.texture; Mdes.uniforms.b.value = b1.texture; Mdes.uniforms.k.value = st.desenfoque; pase(Mdes, rt2); base = rt2; R.setRenderTarget(rt2); }
      R.clearDepth(); camC.fov = cam.fov; camC.aspect = cam.aspect; camC.updateProjectionMatrix(); camC.quaternion.copy(cam.quaternion); camC.position.set(0, 0, 0); R.render(st.cerca, camC); }
    // larga exposición: max(actual, anterior·decay); decay 0 = sin estela
    let src = base;
    if (st.exposicion) { Macc.uniforms.cur.value = base.texture; Macc.uniforms.prev.value = acA.texture; Macc.uniforms.decay.value = st.exposicion; pase(Macc, acB); [acA, acB] = [acB, acA]; src = acA; }
    else { Macc.uniforms.cur.value = base.texture; Macc.uniforms.prev.value = acA.texture; Macc.uniforms.decay.value = 0; pase(Macc, acB); [acA, acB] = [acB, acA]; }
    blur(src, b1, b2); Mbl.uniforms.t.value = b1.texture; blur(b1, b3, b4);
    Mfin.uniforms.t.value = src.texture; Mfin.uniforms.b1.value = b1.texture; Mfin.uniforms.b2.value = b3.texture; Mfin.uniforms.tt.value = st.t / 1000; Mfin.uniforms.expo.value = st.expo ?? 1;
    pase(Mfin, null);
  }
  return { dibuja, mueve, resize, K, RT, R, objs: { solP, maquinas, estelas, tierra, atm } };
}
