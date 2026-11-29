// VØID_LOOM · UNREACHABLE — el LIENZO: todo internet (IPv4) como una superficie de laca negra.
// Cada red anunciada es una losa; lo más específico se levanta más. Una retirada raspa la losa: queda un hueco
// con el borde aún incandescente que se enfría. Un anuncio deposita un polvo frío que se apaga. Un país que cae
// se enciende rojo desde dentro, por las juntas. La luz es rasante: solo las aristas y los reflejos dicen que hay materia.
import * as THREE from './vendor/three.js';
import { LADO } from './hilbert.js';

export async function crearLienzo(opts) {
  let W = opts.w, H = opts.h;
  const R = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false;
  const mapa = await new THREE.TextureLoader().loadAsync(opts.mapa || 'memoria/mapa.png');
  mapa.colorSpace = THREE.NoColorSpace; mapa.minFilter = THREE.LinearMipmapLinearFilter; mapa.magFilter = THREE.LinearFilter; mapa.generateMipmaps = true; mapa.anisotropy = 8; mapa.flipY = false;

  // ---------- ESTADO (ping-pong, LADO²): R calor de retirada, G destello de anuncio, B herida (0/1), A tiempo desde la herida
  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
  let eA = new THREE.WebGLRenderTarget(LADO, LADO, rtOpts), eB = eA.clone(); const imp = new THREE.WebGLRenderTarget(LADO, LADO, rtOpts); let mA = eA.clone(), mB = eA.clone();   // CENIZA: lo que se retiró hoy
  const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  const pase = (m, tgt) => { quad.material = m; R.setRenderTarget(tgt); R.render(qs, oc); };
  const Mest = new THREE.ShaderMaterial({ uniforms: { prev: { value: null }, imp: { value: null }, dt: { value: 0 }, sana: { value: 1 / 900 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D prev, imp; uniform float dt, sana; varying vec2 vUv; void main(){ vec4 p=texture2D(prev,vUv), i=texture2D(imp,vUv);
      float r=max(p.r*exp(-dt/2.6), i.r), g=max(p.g*exp(-dt/.9), i.g);
      float b=i.r>0.?1.:(i.g>0.?max(0.,p.b-.35):max(0.,p.b-dt*sana)); float a=i.r>0.?0.:p.a+dt;   // la herida se cierra si vuelve a anunciarse, o muy despacio
      gl_FragColor=vec4(r,g,b,a); }` });
  const Mmem = new THREE.ShaderMaterial({ uniforms: { prev: { value: null }, est: { value: null }, dt: { value: 0 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D prev, est; uniform float dt; varying vec2 vUv; void main(){ vec4 e=texture2D(est,vUv); float p=texture2D(prev,vUv).r*exp(-dt/86400.);
      float c=max(p, e.b*smoothstep(12.,70.,e.a)*.9); gl_FragColor=vec4(c,0.,0.,1.); }` });   // la herida enfriada se vuelve ceniza y dura el día
  // impulsos: cada evento es un rectángulo en coordenadas del lienzo (instanciado)
  const MAXI = 8192, iR = new Float32Array(MAXI * 4), iT = new Float32Array(MAXI * 2);
  const gI = new THREE.InstancedBufferGeometry(); gI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  const aR = new THREE.InstancedBufferAttribute(iR, 4), aT = new THREE.InstancedBufferAttribute(iT, 2); gI.setAttribute('r', aR); gI.setAttribute('k', aT);
  const mI = new THREE.Mesh(gI, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 r; attribute vec2 k; varying vec2 vK; void main(){ vK=k; vec2 p=(r.xy+position.xy*r.zw)/${LADO}.; gl_Position=vec4(p*2.-1.,0.,1.); }`,
    fragmentShader: `varying vec2 vK; void main(){ gl_FragColor=vec4(vK.x,vK.y,0.,1.); }` }));
  mI.frustumCulled = false; const sI = new THREE.Scene(); sI.add(mI);
  let nI = 0;
  function evento(tipo, rs) { for (const r of rs) { if (nI >= MAXI) return; iR.set(r, nI * 4); iT.set(tipo === 'R' ? [1, 0] : [0, 1], nI * 2); nI++; } }

  // ---------- la SUPERFICIE: un plano con el lienzo; relieve, laca y heridas en el shader
  const Upais = { value: new Float32Array(4) }, Uroj = { value: new Float32Array(4) }, Uluz = { value: new THREE.Vector3(-.9, -.32, .24).normalize() }, UT = { value: 0 }, Ubarr = { value: 0 };
  const sup = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { mapa: { value: mapa }, est: { value: eA.texture }, mem: { value: null }, scan: { value: -1 }, pulso: { value: 0 }, pais: Upais, roj: Uroj, L: Uluz, T: UT, barr: Ubarr },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=vec2(uv.x,1.-uv.y); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D mapa, est, mem; uniform float pais[4], roj[4], T, barr, scan, pulso; uniform vec3 L; varying vec2 vUv; varying vec3 vW;
      const float N=${LADO}.;
      float h3(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float alto(vec2 uv){ vec4 m=texture2D(mapa,uv); vec4 e=texture2D(est,uv); float viv=m.a;
        return viv*(.10+.42*m.r+.05*m.g)-e.b*smoothstep(0.,.45,e.a)*(.38+.10*h3(floor(uv*N)))+(1.-viv)*-.02; }   // la losa cae en medio segundo
      void main(){ vec2 uv=vUv; vec2 uvc=(floor(uv*N)+.5)/N; vec4 m=texture2D(mapa,uvc), e=texture2D(est,uvc); float viv=m.a;
        // relieve: diferencias a un texel, con el tamaño de pantalla (las aristas no se pierden de lejos ni hacen ruido de cerca)
        vec2 px=max(fwidth(uv)*1.5,vec2(1.5/N)); float h=alto(uv), hx=alto(uv+vec2(px.x,0.))-alto(uv-vec2(px.x,0.)), hy=alto(uv+vec2(0.,px.y))-alto(uv-vec2(0.,px.y));
        vec3 n=normalize(vec3(-hx/(2.*px.x*N)*5.,-hy/(2.*px.y*N)*5.,1.));
        vec3 V=normalize(vec3(0.,.55,.83)), Hh=normalize(L+V);                         // sombreado "de cuadro": como si se mirara desde arriba (el de la validación)
        float dif=max(dot(n,L),0.), spec=max(dot(n,Hh),0.); vec3 L2=normalize(vec3(.7,.55,.25)); float spec2=max(dot(n,normalize(L2+V)),0.);
        float rug=.45+.55*abs(sin(m.g*37.));                                      // cada red, su rugosidad
        vec3 alb=vec3(.030,.031,.035)*(.6+.8*m.g);
        vec3 c=alb*dif*viv+vec3(1.,.97,.92)*pow(spec,70.)*2.2*viv+vec3(.04)*pow(spec,12.)*viv+vec3(.55,.62,.78)*pow(spec2,90.)*.9*viv;
        // laca: el plano refleja una luz larga y blanda que barre la superficie despacio
        float banda=exp(-pow((dot(vW.xy,normalize(vec2(.8,.6)))-barr)/.13,2.));
        float lej=clamp(.06/max(length(cameraPosition-vW),.01),0.,1.);
        c+=pow(max(n.z,0.),30.)*banda*rug*vec3(.62,.66,.74)*.022*viv*(.3+.7*lej);
        // herida: borde aún caliente que se enfría (blanco → brasa → negro), fondo negro mate
        float cal=e.r, borde=clamp(length(vec2(dFdx(e.b),dFdy(e.b)))*3.,0.,1.);
        c=mix(c,vec3(.006,.006,.007),e.b*.92);
        float frio=exp(-e.a/40.);                                                   // la herida se enfría en un minuto, pero su borde queda
        c+=(vec3(1.,.95,.9)*smoothstep(.5,1.,cal)*1.4+vec3(.85,.88,.95)*(.12+.6*frio))*borde*2.;
        c+=vec3(1.,.95,.9)*cal*.18*e.b;   // blanco que se enfría a gris azulado (el rojo es solo para los países)
        // anuncio: polvo frío que se posa y se apaga
        float gr=h3(floor(uv*N*3.)+floor(T*3.)); c+=vec3(.82,.88,1.)*e.g*pow(gr,14.)*3.5*viv;               // polvo de plata: granos sueltos, no losas
        // ceniza: lo que se retiró hoy y ya se enfrió (gris mate con grano, sin brillo)
        float ce=texture2D(mem,uvc).r*viv; float gc=h3(floor(uv*N*4.));
        c=mix(c,vec3(.085,.086,.09)*(.6+.8*gc)*(.4+.6*dif+.3),ce*.85*(1.-e.b*(1.-smoothstep(12.,70.,e.a))));
        // escáner: una línea de luz rasante cruza el cuadro cada cuatro compases y enciende las aristas a su paso
        float pr=dot(uv,normalize(vec2(1.,.35)))/1.05, ds=(pr-scan)/.0045, bnd=exp(-ds*ds), cola=exp(-max(0.,-ds)*.06)*step(ds,0.)*step(0.,scan);
        float arista=clamp(1.-n.z,0.,1.)*30.;
        c+=vec3(.92,.95,1.)*(bnd*(.06+arista*.8)+cola*arista*.06)*viv;
        c+=vec3(1.)*pow(spec,70.)*pulso*.6*viv;                                       // el bombo enciende un instante las aristas
        // de lejos el relieve cae por debajo del píxel: el cuadro se lee como pintura (tono de cada red, ceniza y heridas)
        float tx=max(fwidth(uv.x),fwidth(uv.y))*N, lejos=smoothstep(.7,2.6,tx);
        vec3 pint=viv*vec3(.040,.042,.047)*(.45+1.1*m.g)*(.7+.8*m.r)+vec3(.16,.165,.17)*ce+vec3(.9,.92,.95)*e.b*(.25+.75*exp(-e.a/40.))*.5;
        c=mix(c,pint+c*.4,lejos*.85);
        // país que ha caído: la materia brilla roja desde dentro, por las juntas
        float idx=floor(m.b*255.+.5), rj=0.; for(int i=0;i<4;i++) rj=max(rj,roj[i]*step(abs(idx-pais[i]),.5)*step(.5,pais[i]));
        float junta=clamp(length(vec2(dFdx(h),dFdy(h)))*N*.35,0.,1.);
        c=mix(c,c*.35,rj*.7)+vec3(1.,.07,.06)*rj*(.025+2.2*junta)*viv;
        gl_FragColor=vec4(c,1.); }` }));
  const S = new THREE.Scene(); S.add(sup);
  const cam = new THREE.PerspectiveCamera(40, W / H, .0005, 20);

  // ---------- post: HDR, bloom, profundidad de campo por distancia al foco, viñeta, grano sutil
  let rt, b1, b2, b3, b4;
  const Mbl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*.227;
      c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316; c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07; gl_FragColor=vec4(c,1.); }` });
  const blur = (src, a, b) => { Mbl.uniforms.t.value = src.texture; Mbl.uniforms.d.value.set(1 / a.width, 0); pase(Mbl, b); Mbl.uniforms.t.value = b.texture; Mbl.uniforms.d.value.set(0, 1 / a.height); pase(Mbl, a); };
  const Mfin = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b1: { value: null }, b2: { value: null }, tt: { value: 0 }, expo: { value: 1 }, res: { value: new THREE.Vector2() }, foco: { value: .6 }, prof: { value: .35 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t, b1, b2; uniform float tt, expo, foco, prof; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 q=vUv-.5; vec3 s=texture2D(t,vUv).rgb, bl=texture2D(b1,vUv).rgb, bg=texture2D(b2,vUv).rgb;
        float k=clamp(abs(vUv.y-foco)/max(prof,.01),0.,1.); k=k*k;                  // fuera del foco, el lienzo se va
        vec3 c=mix(s,bl*1.05,k*.55); c=c/(1.+max(dot(c,vec3(.33))-6.,0.)*.12);
        c+=bl*.22+bg*.30; c=aces(c*expo*1.3);
        c*=1.-dot(q,q)*.75; float g=hh(vUv*res+fract(tt*7.1)*91.)-.5; c+=g*.014*(1.-smoothstep(.1,.5,dot(c,vec3(.33))));
        gl_FragColor=vec4(c,1.); }` });
  function resize(w, h) { W = w; H = h; [rt, b1, b2, b3, b4].forEach(x => x && x.dispose());
    rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type: THREE.HalfFloatType }); b2 = b1.clone(); b3 = new THREE.WebGLRenderTarget(W >> 4, H >> 4, { type: THREE.HalfFloatType }); b4 = b3.clone();
    R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); Mfin.uniforms.res.value.set(W, H); }
  resize(W, H);
  // limpia el estado
  R.setRenderTarget(eA); R.setClearColor(0, 0); R.clear(); R.setRenderTarget(eB); R.clear(); R.setRenderTarget(mA); R.clear(); R.setRenderTarget(mB); R.clear();

  // avanza el estado dt segundos con los eventos acumulados desde el último paso
  function avanza(dt) {
    R.setRenderTarget(imp); R.setClearColor(0, 0); R.clear();
    if (nI) { gI.instanceCount = nI; aR.needsUpdate = true; aT.needsUpdate = true; R.render(sI, oc); nI = 0; }
    Mest.uniforms.prev.value = eA.texture; Mest.uniforms.imp.value = imp.texture; Mest.uniforms.dt.value = dt; pase(Mest, eB); [eA, eB] = [eB, eA];
    Mmem.uniforms.prev.value = mA.texture; Mmem.uniforms.est.value = eA.texture; Mmem.uniforms.dt.value = dt; pase(Mmem, mB); [mA, mB] = [mB, mA];
    sup.material.uniforms.est.value = eA.texture; sup.material.uniforms.mem.value = mA.texture;
  }
  // st: {pos:[x,y,z] (lienzo en [0,1]², z altura), mira:[x,y,z], fov, foco (0–1 en pantalla), prof, expo, t, paises:[{i, k}], barrido}
  function dibuja(st) {
    UT.value = st.t / 1000; Ubarr.value = st.barrido ?? 0; sup.material.uniforms.scan.value = st.scan ?? -1; sup.material.uniforms.pulso.value = st.pulso ?? 0;
    const p = st.paises || []; for (let i = 0; i < 4; i++) { Upais.value[i] = p[i] ? p[i].i : 0; Uroj.value[i] = p[i] ? p[i].k : 0; }
    cam.fov = st.fov; cam.updateProjectionMatrix(); cam.position.set(st.pos[0] - .5, .5 - st.pos[1], st.pos[2]); cam.up.set(0, 0, 1);
    cam.lookAt(st.mira[0] - .5, .5 - st.mira[1], st.mira[2] || 0);
    R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(S, cam);
    blur(rt, b1, b2); Mbl.uniforms.t.value = b1.texture; blur(b1, b3, b4);
    Object.assign(Mfin.uniforms, {}); Mfin.uniforms.t.value = rt.texture; Mfin.uniforms.b1.value = b1.texture; Mfin.uniforms.b2.value = b3.texture;
    Mfin.uniforms.tt.value = st.t / 1000; Mfin.uniforms.expo.value = st.expo ?? 1; Mfin.uniforms.foco.value = st.foco ?? .6; Mfin.uniforms.prof.value = st.prof ?? .35;
    pase(Mfin, null);
  }
  return { evento, avanza, dibuja, resize, R };
}
