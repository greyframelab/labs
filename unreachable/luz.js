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
  const R = new THREE.WebGLRenderer({ canvas: opts.canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false;
  const mapa = await new THREE.TextureLoader().loadAsync(opts.mapa || 'memoria/mapa.png');
  mapa.colorSpace = THREE.NoColorSpace; mapa.flipY = false; mapa.generateMipmaps = true; mapa.minFilter = THREE.LinearMipmapLinearFilter; mapa.magFilter = THREE.NearestFilter; mapa.anisotropy = 8;

  // ---------- ESTADO en CPU (512²): R = corte reciente (1 → 0 en ~50 s), G = ceniza del día, B = destello de anuncio
  const est = new Float32Array(NE * NE * 4), estTex = new THREE.DataTexture(est, NE, NE, THREE.RGBAFormat, THREE.FloatType);
  estTex.minFilter = estTex.magFilter = THREE.LinearFilter; estTex.flipY = false; estTex.needsUpdate = true;
  const haces = [];                                // {x, y, h, t0, rojo}
  let ahora = 0;
  function evento(tipo, rs, t = ahora, extra = {}) {
    for (const r of rs) {
      const cx = (r[0] + r[2] / 2) / LADO, cy = (r[1] + r[3] / 2) / LADO, lado = Math.max(r[2], r[3]);
      const i0 = Math.floor(r[0] / LADO * NE), j0 = Math.floor(r[1] / LADO * NE), n = Math.max(1, Math.ceil(lado / LADO * NE));
      for (let j = j0; j < Math.min(NE, j0 + n); j++) for (let i = i0; i < Math.min(NE, i0 + n); i++) { const k = (j * NE + i) * 4;
        if (tipo === 'R') { est[k] = 1; est[k + 1] = Math.min(1, est[k + 1] + .5); } else est[k + 2] = 1; }
      if (tipo === 'R' && r === rs[0]) { const v = extra.alto ?? Math.abs((Math.sin(cx * 9137.1 + cy * 4271.7 + t * 13.1) * 43758.5453) % 1);
        haces.push({ x: cx, y: cy, h: .004 + .025 * v * v + .30 * Math.pow(v, 14) + .05 * Math.pow(Math.min(1, lado / 16), .5), t0: t, rojo: extra.rojo || 0,
          lado, grande: !!extra.grande, nombre: extra.nombre || null, prefijo: extra.prefijo || null }); }
    }
    if (haces.length > 6000) haces.splice(0, haces.length - 6000);
  }
  function avanza(dt) {
    ahora += dt; const kR = Math.exp(-dt / 50), kB = Math.exp(-dt / 1.2), kG = Math.exp(-dt / 86400);
    for (let k = 0; k < est.length; k += 4) { est[k] *= kR; est[k + 1] *= kG; est[k + 2] *= kB; }
    estTex.needsUpdate = true;
    while (haces.length && ahora - haces[0].t0 > 7) haces.shift();
  }

  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .0002, 20); cam.up.set(0, 0, 1);
  const U = { mapa: { value: mapa }, est: { value: estTex }, T: { value: 0 }, pais: { value: 0 }, roj: { value: 0 }, refl: { value: 0 }, hl: { value: .035 }, trazo: { value: 1 } };
  const GL = `float h3(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }`;

  // ---------- CAMPO: puntos de luz en una laca negra
  const campo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: U, extensions: { derivatives: true },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=vec2(uv.x,1.-uv.y); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D mapa, est, ordT; uniform float T, pais, roj, trazo; varying vec2 vUv; varying vec3 vW; ${GL}
      void main(){ const float N=${LADO}.; vec2 c=vUv*N, ci=floor(c), f=fract(c)-.5; vec4 m=texture2D(mapa,(ci+.5)/N, -16.); vec4 e=texture2D(est,vUv);
        float fw=max(fwidth(c.x),fwidth(c.y));
        float r=.16+.10*m.r, d=length(f), pt=smoothstep(r+fw*.7,r-fw*.7,d)*m.a;            // un punto por bloque
        float avg=textureLod(mapa,vUv,max(0.,log2(fw)+1.5)).a;                                                     // de lejos: la densidad media
        float lejos=smoothstep(.35,1.4,fw);
        float viv=mix(pt*(.35+.65*h3(ci)), avg*.13, lejos); viv*=step(texture2D(ordT,vUv).r,trazo);
        float tono=.25+.75*pow(m.r,1.5);                                                     // lo específico brilla más
        vec3 col=vec3(.80,.86,1.)*tono*viv*.45;
        float idx=floor(m.b*255.+.5), esR=step(abs(idx-pais),.5)*step(.5,pais)*roj;
        col=mix(col, vec3(1.,.05,.03)*(pt*.9*(1.-lejos)+avg*.06*lejos), esR);                                          // el país caído
        col*=1.-.96*clamp(e.g*1.6,0.,1.);                                                     // ceniza: lo retirado hoy queda oscuro
        col+=vec3(1.,.97,.93)*pow(e.r,6.)*viv*4.;                                             // el corte recién hecho arde blanco
        col+=vec3(.75,.85,1.)*e.b*pt*.9;                                                      // un anuncio: el punto parpadea
        // la laca: un reflejo largo muy tenue que se mueve
        float banda=exp(-pow((vW.x*.8+vW.y*.6-sin(T*.05)*.6)/.25,2.)); col+=vec3(.010,.011,.014)*banda;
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
    vertexShader: `attribute vec2 uvh; attribute float ord; uniform sampler2D est, mapa; uniform float pais, roj, hl, trazo; varying vec3 vC; varying float vA;
      void main(){ vec4 e=textureLod(est,uvh,0.); vec4 m=textureLod(mapa,uvh,3.); float idx=floor(textureLod(mapa,uvh,0.).b*255.+.5);
        float corte=smoothstep(.02,.25,e.r), fresco=smoothstep(.55,1.,e.r);
        float esR=step(abs(idx-pais),.5)*step(.5,pais)*roj;
        vC=mix(vec3(.85,.9,1.), vec3(1.,.06,.03), esR); vA=(.30+.25*m.a)*(1.-corte)+fresco*2.6+esR*2.5;
        vec3 p=position; ${espejo ? 'p.z=-p.z;' : ''} float dc=length(cameraPosition-p); vA*=clamp(hl/dc,0.,1.)*(1.+fresco*4.); float pun=trazo-ord; vA*=step(0.,pun)*(1.+12.*exp(-max(pun,0.)*900.)*step(trazo,.999)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ gl_FragColor=vec4(vC*vA*.9,1.); }` });
  const hilo = new THREE.Line(gH, matHilo(false)); hilo.frustumCulled = false; S.add(hilo);

  // ---------- HACES: una retirada dispara un haz vertical (y su reflejo en la laca)
  const MAXH = 6000, aB = new Float32Array(MAXH * 4), aK = new Float32Array(MAXH * 2);
  const gB = new THREE.InstancedBufferGeometry();
  gB.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3));
  const iB = new THREE.InstancedBufferAttribute(aB, 4), iK = new THREE.InstancedBufferAttribute(aK, 2); gB.setAttribute('b', iB); gB.setAttribute('k', iK);
  const matHaz = (espejo) => new THREE.ShaderMaterial({ uniforms: { ...U, ancho: { value: .0011 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 b; attribute vec2 k; uniform float ancho; varying vec2 vQ; varying float vE, vR, vH;
      void main(){ float edad=k.x; float sube=1.-pow(1.-clamp(edad/.35,0.,1.),3.);           // el haz sale disparado y se queda
        float top=b.z*sube, cola=0.;                              // y se consume desde abajo
        float z=mix(cola,top,position.y); vH=position.y;
        vec3 base=vec3(b.x-.5,.5-b.y,0.), up=vec3(0.,0.,1.); vec3 vd=normalize(cameraPosition-base); vec3 rt=normalize(cross(up,vd));
        float w=ancho*(1.+edad*.4)*clamp(length(cameraPosition-base)*2.,.25,3.);
        vec3 p=base+rt*position.x*w+up*z; vH=0.; ${espejo ? 'p.z=-p.z;' : ''}
        vQ=vec2(position.x*2.,position.y); vE=exp(-edad*.75)*smoothstep(0.,.03,edad); vH=1.-smoothstep(.25,.45,edad); vR=k.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vQ; varying float vE, vR, vH; void main(){ float x=abs(vQ.x);
        float nucleo=exp(-x*x*40.), halo=exp(-x*x*3.)*.18;
        float cab=0.;
        float a=(nucleo+halo)*vE*(pow(1.-vQ.y,1.4)*.9+.05+cab*nucleo);
        vec3 c=mix(vec3(.92,.95,1.),vec3(1.,.06,.03),vR)*a*${espejo ? '.16*(1.-vQ.y)' : '2.2'};
        gl_FragColor=vec4(min(c,vec3(8.)),1.); }` });
  const haz = new THREE.Mesh(gB, matHaz(false)), hazE = new THREE.Mesh(gB, matHaz(true)); haz.frustumCulled = hazE.frustumCulled = false; S.add(hazE); S.add(haz);

  // ---------- FLARE en la base de cada haz (un punto que quema la laca)
  const gF = new THREE.InstancedBufferGeometry(); gF.setAttribute('position', gB.getAttribute('position')); gF.setAttribute('b', iB); gF.setAttribute('k', iK);
  const flare = new THREE.Mesh(gF, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 b; attribute vec2 k; varying vec2 vQ; varying float vE, vR;
      void main(){ vec3 base=vec3(b.x-.5,.5-b.y,.0005); vec4 cv=viewMatrix*vec4(base,1.); float s=.012*(.6+b.z*2.);
        vQ=vec2(position.x*2.,position.y*2.-1.); cv.xy+=vQ*s; vE=exp(-k.x*2.2); vR=k.y; gl_Position=projectionMatrix*cv; }`,
    fragmentShader: `varying vec2 vQ; varying float vE, vR; void main(){ float r=length(vQ); float a=(exp(-r*r*60.)*1.4+exp(-r*r*6.)*.12)*vE;
        gl_FragColor=vec4(mix(vec3(1.,.97,.94),vec3(1.,.08,.04),vR)*a,1.); }` }));
  flare.frustumCulled = false; S.add(flare);

  // ---------- post: bloom de tres escalas + estela anamórfica, ACES, viñeta, grano muy sutil
  const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  const pase = (m, tgt) => { quad.material = m; R.setRenderTarget(tgt); R.render(qs, oc); };
  const Mbl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, umbral: { value: 0 } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; uniform float umbral; varying vec2 vUv;
      vec3 s(vec2 o){ vec3 c=min(texture2D(t,vUv+o).rgb,vec3(48.)); return max(c-umbral,0.); }
      void main(){ vec3 c=s(vec2(0.))*.227+(s(d*1.38)+s(-d*1.38))*.316+(s(d*3.23)+s(-d*3.23))*.07; gl_FragColor=vec4(c,1.); }` });
  const Mfin = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, an: { value: null }, tt: { value: 0 }, expo: { value: 1 }, res: { value: new THREE.Vector2() } }, vertexShader: VQ,
    fragmentShader: `uniform sampler2D t, b1, b2, b3, an; uniform float tt, expo; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 q=vUv-.5; vec3 c=texture2D(t,vUv).rgb;
        c+=texture2D(b1,vUv).rgb*.35+texture2D(b2,vUv).rgb*.45+texture2D(b3,vUv).rgb*.6+texture2D(an,vUv).rgb*vec3(.55,.65,.9)*.35;
        c=aces(min(c*expo,vec3(60.))); c*=1.-dot(q*vec2(1.,1.3),q*vec2(1.,1.3))*.9;
        float g=hh(vUv*res+fract(tt*7.1)*91.)-.5; c+=g*.008*(1.-smoothstep(.05,.4,dot(c,vec3(.33))));
        gl_FragColor=vec4(pow(max(c,0.),vec3(1.08)),1.); }` });
  let rt, a1, a2, b1, b2, c1, c2, h1, h2;
  function resize(w, h) { W = w; H = h; [rt, a1, a2, b1, b2, c1, c2, h1, h2].forEach(x => x && x.dispose());
    const F = { type: THREE.HalfFloatType };
    rt = new THREE.WebGLRenderTarget(W, H, { ...F, samples: 4 });
    a1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, F); a2 = a1.clone(); b1 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, F); b2 = b1.clone();
    c1 = new THREE.WebGLRenderTarget(W >> 5, H >> 5, F); c2 = c1.clone(); h1 = new THREE.WebGLRenderTarget(W >> 2, H >> 4, F); h2 = h1.clone();
    R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); Mfin.uniforms.res.value.set(W, H); }
  resize(W, H);
  const blur = (src, a, b, umbral = 0, ex = 1, ey = 1) => { Mbl.uniforms.umbral.value = umbral; Mbl.uniforms.t.value = src.texture; Mbl.uniforms.d.value.set(ex / a.width, 0); pase(Mbl, b);
    Mbl.uniforms.umbral.value = 0; Mbl.uniforms.t.value = b.texture; Mbl.uniforms.d.value.set(0, ey / a.height); pase(Mbl, a); };

  // st: {pos, mira (lienzo en [0,1]², z altura), fov, expo, t, pais, roj}
  function dibuja(st) {
    U.T.value = st.t / 1000; U.hl.value = st.hilo ?? .035; U.trazo.value = st.trazo ?? 1;
    const pp = st.paises && st.paises[0]; if (pp) { st.pais = pp.i; st.roj = pp.k; } U.pais.value = st.pais || 0; U.roj.value = st.roj || 0;
    const n = Math.min(MAXH, haces.length); for (let i = 0; i < n; i++) { const h = haces[haces.length - n + i]; aB.set([h.x, h.y, h.h, 0], i * 4); aK.set([ahora - h.t0, h.rojo], i * 2); }
    gB.instanceCount = gF.instanceCount = n; iB.needsUpdate = iK.needsUpdate = true; haz.visible = hazE.visible = flare.visible = n > 0;
    cam.fov = H > W ? 2 * Math.atan(Math.tan(st.fov * Math.PI / 360) * 1.4) * 180 / Math.PI : st.fov; cam.updateProjectionMatrix(); cam.position.set(st.pos[0] - .5, .5 - st.pos[1], st.pos[2]); cam.lookAt(st.mira[0] - .5, .5 - st.mira[1], st.mira[2] || 0);
    R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(S, cam);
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
