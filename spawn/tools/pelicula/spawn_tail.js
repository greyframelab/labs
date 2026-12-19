// ---------- partitura compartida con el audio (tiempos reales de cada evento) ----------
const EV = await (await fetch('../audio/events.json')).json();
const { bar: BAR, tmit: T_MIT, dur: DUR } = EV;
const S16 = BAR / 16;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const decayFrom = (times, t, tau) => { let v = 0; for (const x of times) if (t >= x) v += Math.exp(-(t - x) / tau); return v; };

// ---------- la mitosis ----------
const AX = new THREE.Vector3(1, 0, 0.35).normalize(); const PE = new THREE.Vector3(-AX.z, 0, AX.x);
const nm = hero.id.split('/')[1]; const mm = nm.match(/^(.*?)-(\d+B)-(.*)$/i);
const label = [mm[1].toUpperCase(), mm[2].toUpperCase(), mm[3].toUpperCase().replace(/-/g, ' · ')];
const heroTS = darkBase(makeTexSet(9, { mark: true, label }));
const heroTop = topMat(heroTS, new THREE.Color(0.85, 0.78, 1.0), 1.6);
const heroSide = new THREE.MeshPhysicalMaterial({ color: 0x08060d, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, emissive: VIO, emissiveIntensity: 0.015 });
const yaw = Math.atan2(-AX.z, AX.x);
const daughters = [1, -1].map((sd, k) => {
  const me = new THREE.Mesh(geoDie, [heroTop, heroSide]); me.scale.setScalar(HS); me.rotation.y = yaw;
  me.castShadow = me.receiveShadow = true; scene.add(me); return { me, sd, k };
});
const bridgeMat = new THREE.ShaderMaterial({
  uniforms: { cA: { value: VIO.clone().multiplyScalar(1.4) }, cB: { value: new THREE.Color(1.0, 0.94, 1.0).multiplyScalar(4.0) }, L: { value: 1 }, k: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vX; void main(){ vX = position.x; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 cA; uniform vec3 cB; uniform float L; uniform float k; varying vec3 vN; varying vec3 vV; varying float vX; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 1.6); float mid = exp(-pow(vX/(L*0.22+1e-4),2.0)); vec3 c = mix(cA*(0.35+0.9*f), cB, mid*(0.55+0.45*(1.0-f))); gl_FragColor = vec4(c*k, (0.55+0.45*mid)*k); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const bridge = new THREE.Mesh(new THREE.BufferGeometry(), bridgeMat); bridge.rotation.y = yaw; scene.add(bridge);
const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 1).multiplyScalar(6), transparent: true });
const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), coreMat); core.rotation.z = Math.PI / 2;
const coreW = new THREE.Group(); coreW.add(core); coreW.rotation.y = yaw; scene.add(coreW);
const glow = new THREE.PointLight(new THREE.Color(0.8, 0.6, 1.0), 1.1, 1.6, 2); scene.add(glow);
const spindle = new THREE.Group(); scene.add(spindle);
const spMats = [...Array(15)].map((_, f) => { const th = (f / 14 - 0.5) * 2.7;
  return new THREE.MeshBasicMaterial({ color: new THREE.Color().lerpColors(VIO, new THREE.Color(1, 0.95, 1), 0.55 + 0.45 * Math.cos(th)).multiplyScalar(2.2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); });

function mitosis(t) {
  // fase: una sola célula → se alarga → el puente se estrangula → se rompe en T_MIT → las hijas se alejan
  const ph = sstep(2 * BAR - 0.5, T_MIT, t);
  const after = Math.max(0, t - T_MIT);
  const SEP = HS * (1.42 * Math.pow(ph, 0.85) + 0.32 * (1 - Math.exp(-after / 1.6)));
  // las hijas laten con la puerta del tumor mientras se separan: comparten el mismo circuito
  const beat = EV.gate[Math.min(EV.gate.length - 1, Math.floor(t / S16))];
  daughters.forEach(d => {
    d.me.position.copy(HC).addScaledVector(AX, d.sd * SEP); d.me.position.y = d.k * 0.0015 * (1 - ph);
    d.me.visible = d.k === 0 || SEP > HS * 0.02;
  });
  heroTop.emissiveIntensity = 1.3 + 0.5 * beat * ph + 1.2 * Math.exp(-after / 0.3) * (t >= T_MIT ? 1 : 0);
  // puente de citoplasma
  const broken = t >= T_MIT;
  const L = Math.max(0.001, (SEP - 0.80 * HS) * 2 + HS * 0.1);
  if (!broken && ph > 0.25) {
    const waist = HS * (0.10 * (1 - ph) + 0.012);
    const pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40, x = (u - 0.5) * L; pts.push(new THREE.Vector2(waist + HS * 0.17 * Math.pow(Math.abs(u - 0.5) * 2, 1.6), x)); }
    bridge.geometry.dispose(); const g = new THREE.LatheGeometry(pts, 48); g.rotateZ(-Math.PI / 2); bridge.geometry = g;
    bridge.position.copy(HC).setY(HS * 0.30); bridge.visible = true;
    bridgeMat.uniforms.L.value = L; bridgeMat.uniforms.k.value = sstep(0.25, 0.45, ph) * (0.8 + 0.6 * ph);
    core.scale.set(HS * 0.022 * (1 - ph * 0.6), L * 0.9, HS * 0.022 * (1 - ph * 0.6)); coreW.position.copy(HC).setY(HS * 0.30); coreW.visible = true;
  } else { bridge.visible = false; coreW.visible = false; }
  glow.position.copy(HC).setY(HS * 0.55);
  glow.intensity = 0.3 + 1.4 * ph * (broken ? 0 : 1) + 4.0 * Math.exp(-after / 0.2) * (broken ? 1 : 0);
  // huso mitótico: aparece al alargarse, se tensa, y se rompe con la célula
  spindle.children.forEach(m => m.geometry.dispose()); spindle.clear();
  const spK = sstep(0.3, 0.6, ph) * (broken ? Math.exp(-after / 0.18) : 1);
  if (spK > 0.01) {
    const up = new THREE.Vector3(0, 1, 0);
    const PA = HC.clone().addScaledVector(AX, SEP * 0.62).setY(HS * 0.47), PB = HC.clone().addScaledVector(AX, -SEP * 0.62).setY(HS * 0.47);
    for (let f = 0; f < 15; f++) {
      const th = (f / 14 - 0.5) * 2.7;
      const bul = PE.clone().multiplyScalar(Math.sin(th) * 0.8).addScaledVector(up, 0.5 + 0.5 * Math.cos(th)).multiplyScalar(HS * 0.62 * (0.5 + 0.5 * ph));
      const snap = broken ? after * 1.8 : 0;   // al romperse, cada filamento se retrae hacia su hija
      const pts = []; for (let k = 0; k <= 20; k++) { const s = k / 20; if (broken && Math.abs(s - 0.5) < snap) continue;
        pts.push(PB.clone().lerp(PA, s).addScaledVector(bul, Math.sin(Math.PI * s))); }
      if (pts.length < 4) continue;
      const segs = broken ? [pts.slice(0, pts.length / 2 | 0), pts.slice(pts.length / 2 | 0)] : [pts];
      segs.forEach(sp => { if (sp.length < 2) return;
        spMats[f].opacity = 0.85 * spK;
        spindle.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 40, HS * 0.006, 5, false), spMats[f])); });
    }
  }
  return { ph, broken, after };
}

// ---------- luz de estudio ----------
const key = new THREE.DirectionalLight(0xe9edff, 1.5); key.position.set(-2.5, 6, -4.5); key.target.position.set(0.5, 0, 0);
key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xcfd6ff, 1.1); rim.position.set(3, 0.9, -6); scene.add(rim);
const tumorGlow = new THREE.PointLight(VIO, 2.5, 4, 1.8); tumorGlow.position.set(TC.x, 0.9, TC.y); scene.add(tumorGlow);

// ---------- cámara: planos encadenados al compás ----------
const V = (a) => new THREE.Vector3(...a);
const UPZ = new THREE.Vector3(AX.x, 0, AX.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
const daughterA = () => daughters[0].me.position;
const SHOTS = [
  { t0: 0, t1: 2 * BAR, p0: [-3.0, 5.6, 4.6], p1: [-2.2, 4.3, 3.3], t0v: [0.9, 0, -0.6], t1v: [0.6, 0, -0.35], fov: 38 },                       // escala
  { t0: 2 * BAR, t1: 4 * BAR, zen: true, c0: [1.3, -0.7], c1: [0.8, -0.35], h0: 8.2, h1: 6.6, r0: 0.0, r1: 0.22, fov: 40 },                   // cenital del frente
  { t0: 4 * BAR, t1: T_MIT, p0: [-1.35, 1.95, 2.75], p1: [-0.85, 1.38, 1.9], t0v: [0.5, 0.12, -0.3], t1v: [0.35, 0.12, -0.12], fov: 32, focus: 'hc' },  // la división
  { t0: T_MIT, t1: 7 * BAR, zen: true, c0: [0.15, 0.05], c1: [0.15, 0.05], h0: 2.3, h1: 2.9, r0: 0.0, r1: -0.12, fov: 36, focus: 'hc' },      // cenital del corte
  { t0: 7 * BAR, t1: DUR, follow: true, fov: 30, focus: 'a' },                                                                                 // el nombre
];
const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 60);
const VERT = H > W;
function cameraAt(t) {
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const u = sstep(sh.t0, sh.t1, t) * 0.85 + 0.15 * (t - sh.t0) / (sh.t1 - sh.t0);   // movimiento continuo, sin parar
  camera.fov = sh.fov * (VERT ? (sh.zen ? 1.55 : 1.6) : 1); camera.up.set(0, 1, 0);
  let focus = null;
  if (sh.zen) {
    const c = [sh.c0[0] + (sh.c1[0] - sh.c0[0]) * u, sh.c0[1] + (sh.c1[1] - sh.c0[1]) * u], h = sh.h0 + (sh.h1 - sh.h0) * u;
    camera.up.copy(VERT ? AX : UPZ).applyAxisAngle(new THREE.Vector3(0, 1, 0), sh.r0 + (sh.r1 - sh.r0) * u);
    camera.position.set(c[0], h, c[1]); camera.lookAt(c[0], 0, c[1]);
  } else if (sh.follow) {
    const a = daughterA(); const k = (t - sh.t0) / (sh.t1 - sh.t0);
    camera.position.set(a.x - 0.30 + 0.06 * k, a.y + 0.95 - 0.18 * k, a.z + 0.62 - 0.12 * k); camera.lookAt(a.x + 0.02, HS * 0.36, a.z - 0.04);
  } else {
    camera.position.lerpVectors(V(sh.p0), V(sh.p1), u); camera.lookAt(V(sh.t0v).lerp(V(sh.t1v), u));
  }
  if (sh.focus === 'hc') focus = HC; if (sh.focus === 'a') focus = daughterA().clone().setY(HS * 0.36);
  camera.updateProjectionMatrix();
  return focus;
}

// ---------- post ----------
const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
if (!Q.get('noao')) { const ao = new GTAOPass(scene, camera, W, H); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 1.0;
  ao.updateGtaoMaterial({ radius: 0.25, distanceExponent: 1.5, thickness: 1.0, scale: 1.2, samples: 12 }); composer.addPass(ao); }
const bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.0035, maxblur: 0.008 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), +(Q.get('bloom') || 0.45), 0.5, +(Q.get('thr') || 2.1)));
composer.addPass(new OutputPass());
// glitch: cortes horizontales y separación RGB disparados por los errores del audio; destello en la mitosis
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, seed: { value: 7.0 }, gl: { value: 0 }, fl: { value: 0 }, fr: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float seed, gl, fl, fr; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
    float h1(float x){ return fract(sin(x*91.17+fr*13.7)*43758.5453); }
    void main(){ vec2 uv = vUv;
      float band = floor(uv.y*mix(18.0, 64.0, h1(1.0)));
      float on = step(1.0-0.55*gl, h1(band));
      uv.x += on*(h1(band+3.0)-0.5)*0.09*gl;
      float blk = step(0.93, h1(floor(uv.y*9.0)+floor(uv.x*7.0)*17.0)) * step(0.35, gl);
      uv = mix(uv, floor(uv*vec2(48.0,27.0))/vec2(48.0,27.0), blk);
      vec2 d = uv-0.5; float r2 = dot(d,d);
      float ca = 0.0018*r2*4.0 + 0.012*gl*on;
      vec3 c = vec3(texture2D(tDiffuse, uv+vec2(ca,0.)+d*0.0072*r2).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-vec2(ca,0.)-d*0.0072*r2).b);
      c *= 1.0 - 0.95*pow(r2*1.9, 1.35);
      c = mix(c, vec3(1.0,0.96,1.0), fl*0.85*(1.0-r2*1.5));
      float l = dot(c, vec3(0.3,0.59,0.11));
      c += (h(vUv*res)-0.5)*0.022*(1.0-l);
      gl_FragColor = vec4(c,1.); }`,
});
composer.addPass(finish);

// ---------- un instante t de la pieza ----------
const birthT = EV.births;  // nacimientos reales, en el tiempo de la pieza
recentCells.sort((a, b) => a.m.elements[12] - b.m.elements[12]);
function frameAt(t, fi = 0) {
  const st = mitosis(t);
  // nacimientos: el circuito de cada modelo nuevo se enciende en blanco al nacer y se enfría
  recentCells.forEach((c, i) => { const tb = birthT[i % birthT.length];
    c.mat.emissiveIntensity = t < tb ? 0.02 : 0.25 + 3.2 * Math.exp(-(t - tb) / 0.9) + 0.6 * Math.exp(-(t - tb) / 6); });
  // tumor: late con la puerta del audio (los mismos 1/16 que trocean el pad)
  const g = EV.gate[Math.min(EV.gate.length - 1, Math.floor(t / S16))];
  matTumor.forEach((m, k) => { const alt = EV.gate[Math.min(EV.gate.length - 1, Math.floor(t / S16) + k % 3)];
    m[0].emissiveIntensity = 3.2 * (0.45 + 0.55 * (k % 2 ? alt : g)) * (1 + 0.8 * Math.exp(-Math.max(0, t - T_MIT) / 0.6) * (t >= T_MIT ? 1 : 0)); });
  tumorGlow.intensity = 1.6 + 1.6 * g;
  const focus = cameraAt(t);
  const wide = t < 4 * BAR; scene.fog.density = wide ? 0.075 : 0.17; key.intensity = wide ? 2.1 : 1.5;
  if (focus) { bokeh.uniforms.focus.value = camera.position.distanceTo(focus); bokeh.uniforms.aperture.value = +(Q.get('aper') || 0.0035); }
  else { bokeh.uniforms.focus.value = 6; bokeh.uniforms.aperture.value = 0.00001; }
  finish.uniforms.gl.value = Math.min(1, decayFrom(EV.glitch, t, 0.07));
  finish.uniforms.fl.value = t >= T_MIT ? 0.7 * Math.exp(-(t - T_MIT) / 0.06) : 0;
  finish.uniforms.fr.value = fi; finish.uniforms.seed.value = 7 + fi * 0.37;
  composer.render();
}
window.frameAt = frameAt; window.SPAWN = { DUR, T_MIT, BAR };
console.log('tissue', tissue.reduce((a, b) => a + b.length, 0), 'tumor', tumor.reduce((a, b) => a + b.length, 0), 'recent', recentCells.length, 'hero', hero.id);
if (Q.get('t')) { frameAt(+Q.get('t')); frameAt(+Q.get('t')); document.title = 'DONE'; }
else if (!Q.get('capture')) { const t0 = performance.now(); (function loop() { frameAt(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); })(); }
else document.title = 'READY';
