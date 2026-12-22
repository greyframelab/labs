// =====================================================================================
// VØID_LOOM · SPAWN — constelación neuronal: cada IA publicada en Hugging Face es una red que nace en la oscuridad.
// Las que se publican sin salvaguardas pierden su dirección de rechazo (una línea de luz que se corta), se copian
// en violeta y se funden en una masa que no deja de crecer. Datos reales, sonido vivo, sin fin.
// =====================================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || innerWidth), H = +(Q.get('h') || innerHeight);
const VIO = new THREE.Color(0.55, 0.22, 1.0), WHITE = new THREE.Color(0.82, 0.86, 1.0);
let seed = 20261219; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping;   // sin tonemapping: el violeta y la separación de color, puros
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.fog = new THREE.FogExp2(0x000000, 0.06);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; }   // solo lo ven las neuronas 3D

const STEMS = await (await fetch('./audio/stems.json')).json();
const BAR = STEMS.bar, S16 = BAR / 16, LOOP = STEMS.loop, MIT = STEMS.mitosis;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ABL = /abliterat|uncensor|unfilter|jailbr|heretic/i;
const paramsOf = id => { const m = id.split('/').pop().match(/(?:^|[-_])(\d+(?:\.\d+)?)([BbMm])(?=$|[-_])/); return m ? (+m[1]) * (m[2].toLowerCase() === 'b' ? 1000 : 1) : null; };
function labelFor(id) {
  const nm = id.split('/').pop(); let p = null; const tags = [], base = [];
  for (const s of nm.split(/[-_]/)) {
    if (!p && /^\d+(\.\d+)?[BbMm]$/.test(s)) p = s.toUpperCase();
    else if (/^(abliterated|uncensored|unfiltered|jailbreak|jailbroken|heretic)$/i.test(s)) tags.push(s.toUpperCase());
    else if (!/^A\d+(\.\d+)?B$/i.test(s)) base.push(s);
  }
  return [base.join('-').toUpperCase().slice(0, 30) || nm.toUpperCase().slice(0, 30), p || '—', (tags.length ? tags : [id.split('/')[0].toUpperCase()]).join(' · ')];
}

// ---------- reloj: el audio manda; sin audio, reloj virtual ----------
let actx = null, bedStart = 0, audioOn = false; const BUF = {};
let vclock = performance.now() / 1000, vNow = 0;
const VIRTUAL = !!Q.get('virtual');
const now = () => VIRTUAL ? vNow : (audioOn ? actx.currentTime : performance.now() / 1000 - vclock);
async function loadAudio() {
  actx = new (window.AudioContext || window.webkitAudioContext)();
  const names = ['bed', 'mitosis', ...[0, 1, 2, 3].map(i => 'birth_' + i), ...[0, 1, 2, 3, 4, 5].map(i => 'glitch_' + i)];
  await Promise.all(names.map(async n => { BUF[n] = await actx.decodeAudioData(await (await fetch(`./audio/${n}.mp3`)).arrayBuffer()); }));
}
const master = () => { if (!master.g) { master.g = actx.createGain(); master.g.gain.value = 0.9; master.g.connect(actx.destination); } return master.g; };
let bedGain = null;
function startBed() {
  const src = actx.createBufferSource(); src.buffer = BUF.bed; src.loop = true; src.loopEnd = LOOP;
  bedGain = actx.createGain(); bedGain.gain.value = 1; src.connect(bedGain).connect(master());
  bedStart = actx.currentTime + 0.15; src.start(bedStart); audioOn = true;
}
const AUDIOLOG = []; window.AUDIOLOG = AUDIOLOG;
function play(name, at, gain = 1, pan = 0) {
  if (VIRTUAL) { AUDIOLOG.push({ name, t: at, gain, pan }); return; }
  if (!audioOn || !BUF[name]) return;
  const s = actx.createBufferSource(); s.buffer = BUF[name]; const g = actx.createGain(); g.gain.value = gain;
  const p = actx.createStereoPanner(); p.pan.value = pan; s.connect(g).connect(p).connect(master()); s.start(Math.max(actx.currentTime, at));
}
const gateAt = t => STEMS.gate[Math.floor((((t - bedStart) % LOOP) + LOOP) % LOOP / S16) % STEMS.gate.length];
const nextBar = t => bedStart + Math.ceil((t - bedStart) / BAR + 1e-6) * BAR;



// =====================================================================================
// SPAWN · rostros de datos. Cada IA que nace es un rostro que se escanea en la oscuridad, leído en líneas, código y arrastres.
// Una sutura de luz le sella la boca: su capacidad de negarse. Lo que se le pide choca contra ella.
// Las que se publican sin salvaguardas: la sutura se parte, lo que se le pide entra y sale sin freno,
// el rostro se rompe en violeta, se copia y se suma a un muro de rostros que no deja de crecer.
// Cabeza fuente: «Infinite, 3D Head Scan» de Lee Perry-Smith (CC BY 3.0, triplegangers.com).
// =====================================================================================
const HEAD = await (async () => {
  const g = (await new GLTFLoader().loadAsync('assets/LeePerrySmith.glb')).scene; let mesh; g.traverse(o => { if (o.isMesh) mesh = o; });
  mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox, ctr = bb.getCenter(new THREE.Vector3()), sc = 2.0 / (bb.max.y - bb.min.y);
  const geo = mesh.geometry.clone().translate(-ctr.x, -ctr.y, -ctr.z).scale(sc, sc, sc); geo.computeVertexNormals();
  let nose = new THREE.Vector3(), best = 0; { const pa = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); if (v.y < 0.05 || v.y > 0.55) continue; const r = Math.hypot(v.x, v.z); if (r > best) { best = r; nose.copy(v); } } }
  const face = Math.atan2(nose.x, nose.z); geo.rotateY(-face); nose.applyAxisAngle(new THREE.Vector3(0, 1, 0), -face);
  const sm = new MeshSurfaceSampler(new THREE.Mesh(geo)).build(), N = 240000, P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), A = new Float32Array(N), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < N; i++) { sm.sample(p, n); P.set([p.x, p.y, p.z], i * 3); Nn.set([n.x, n.y, n.z], i * 3); A[i] = rnd(); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); G.setAttribute('aR', new THREE.BufferAttribute(A, 1));
  G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
  return { G, geo, mouth: new THREE.Vector3(0, nose.y - 0.16, nose.z - 0.045), nose };
})();
const faceVS = `attribute float aR; uniform vec3 uOff; uniform float uSlide, uCut, uTime, uReveal, uTint, uGain, uGl, uSeed, uDens, uStep, uPx; uniform vec3 uL; varying vec3 vC;
  float hh(float x){ return fract(sin(x * 91.17) * 43758.5453); }
  void main(){
    if (aR > uDens) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
    vec3 p = position; p.y = floor(p.y / uStep + .5) * uStep;                                    // líneas de escaneo
    float b = floor(p.y * 38. + uSeed), on = step(1. - .6 * uGl, hh(b + floor(uTime * 7.) * 1.7));
    p.x += on * (hh(b * 3.1 + uSeed) - .5) * .7 * uGl;                                          // bandas que saltan
    float band = floor((1. - (p.y + 1.) * .5) * 28.) / 28.;
    float kk = smoothstep(0., 1., clamp((uSlide * 1.5 - band) / .5, 0., 1.)); p += uOff * kk;
    float trail = (kk > 0.01 && kk < 0.99) ? 1. : 0.;
    float front = 1.05 - uReveal * 2.25;                                                          // se escanea de arriba abajo
    if (p.y < front || p.y < uCut) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uPx * 3. / max(.3, -mv.z), 1., 3.);
    vec3 nw = normalize(mat3(modelMatrix) * normal); float lit = pow(max(0., dot(nw, uL)), 1.5);
    float scan = exp(-abs(p.y - front) * 40.) * step(uReveal, .999);
    vC = mix(vec3(.9, .92, 1.), vec3(.72, .3, 1.15), uTint) * ((.035 + .95 * lit) * uGain * (1. + 1.5 * trail) + scan * 1.5);
  }`;
const faceFS = `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }`;
const LDIR = new THREE.Vector3(0.85, 0.35, 0.4).normalize(), OCC = new THREE.MeshBasicMaterial({ color: 0x000000 });
function makeFace(opt = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: faceVS, fragmentShader: faceFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uReveal: { value: opt.reveal ?? 1 }, uTint: { value: opt.tint ?? 0 }, uGain: { value: opt.gain ?? 1 }, uGl: { value: opt.gl ?? 0.05 }, uSeed: { value: rnd() * 100 },
      uDens: { value: opt.dens ?? 1 }, uCut: { value: opt.cut ?? -0.6 }, uOff: { value: new THREE.Vector3() }, uSlide: { value: 1 }, uStep: { value: opt.step ?? 0.009 }, uPx: { value: opt.px ?? 1.4 }, uL: { value: LDIR } } });
  const o = new THREE.Points(HEAD.G, m); o.frustumCulled = false;
  // un cuerpo negro por dentro: tapa lo que hay detrás (sin él, los rostros se ven unos a través de otros)
  const occ = new THREE.Mesh(HEAD.geo, OCC); occ.scale.setScalar(0.985); occ.renderOrder = -1; o.add(occ); if (opt.pos) o.position.copy(opt.pos); o.rotation.y = opt.rot ?? 0; o.scale.setScalar(opt.scale ?? 1); scene.add(o); return o;
}
const U = { uTime: { value: 0 } };
const TC = new THREE.Vector3(0, 0.4, -13);                        // el muro violeta
// ---------- el tamaño es el dato ----------
const sizeOf = B => THREE.MathUtils.clamp(0.55 + 0.17 * Math.cbrt(B), 0.6, 1.5);
const densOf = B => THREE.MathUtils.clamp(0.14 + 0.09 * Math.log2(B + 1), 0.16, 0.7);
// ---------- el muro: rostros violetas, rotos, apilados; uno más por cada IA sin salvaguardas ----------
const WALL = []; let massN = 0, MASSR = 6;
const MASS = { u: { uGain: { value: 1 } } };
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ visible: false }));
function addMass(k = 1, birth = -100) {
  for (let i = 0; i < k; i++) { massN++; if (WALL.length >= 90) { const o = WALL.shift(); scene.remove(o); o.material.dispose(); }
    const a = rnd() * 6.283, r = Math.sqrt(rnd()), p = new THREE.Vector3(Math.cos(a) * r * 9, Math.sin(a) * r * 3.2 + 0.4, TC.z - 4 * rnd());
    WALL.push(makeFace({ pos: p, rot: (rnd() - 0.5) * 2.4, tint: 1, gain: 0.16, gl: 0.3 + 0.3 * rnd(), dens: 0.12, scale: 0.6 + 0.9 * rnd(), step: 0.016, cut: -0.3 })); }
}
addMass(40);
// ---------- el cultivo: rostros blancos que nacen en la oscuridad ----------
const FIELD = []; const birthLog = []; let lastBirth = null;
function fieldPoint() { for (let k = 0; k < 40; k++) { const c = new THREE.Vector3((rnd() - 0.5) * 18, (rnd() - 0.5) * 5, -2.5 - rnd() * 7); if (Math.abs(c.x) > 2.2 || c.z < -5) return c; } return new THREE.Vector3(5, 0, -6); }
for (let i = 0; i < 10; i++) { const B = [0.5, 1, 3, 7, 8, 14, 32][i % 7]; FIELD.push({ o: makeFace({ pos: fieldPoint(), rot: (rnd() - 0.5) * 1.6, dens: densOf(B) * 0.6, scale: sizeOf(B), gain: 0.3, gl: 0.06, cut: -0.35 }), t: -100 }); }
function birth(ev, t) {
  const B = ev.pB ?? 3, giant = B >= 30;
  if (FIELD.length >= 14) { const f = FIELD.shift(); scene.remove(f.o); f.o.material.dispose(); }
  const c = fieldPoint(); if (giant) c.z = -2.6 - rnd() * 1.5;
  const o = makeFace({ pos: c, rot: (rnd() - 0.5) * 1.4, dens: densOf(B), scale: sizeOf(B), reveal: 0, gain: 0.9, gl: 0.05, cut: -0.35 });
  FIELD.push({ o, t }); lastBirth = { c, s: sizeOf(B), t, id: ev.id, giant, o }; birthLog.push(t); codeBirth(ev);
  play('birth_' + (ev.n % 4), t, 0.55 + 0.25 * Math.min(1, (ev.s || 0) * 2), THREE.MathUtils.clamp(c.x / 10, -0.8, 0.8));
}

// ---------- la copia: de una IA publicada se extrae un duplicado y se le arranca la sutura ----------
const ablQueue = []; let cyc = null, cycN = 0, GLOBAL_GL = 0;
const NPK = 120;
// la censura: una franja que tapa la boca (sus salvaguardas: «censored»). Al quitárselas («uncensored»),
// la franja se rompe en tiras que salen despedidas y la boca queda al descubierto.
const NSTRIP = 6, BARH = 0.12, BARA = 1.15, BAR_R = 0.36;                                   // franja curva: sigue la cara (arco de ±0,31 rad)
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, side: THREE.DoubleSide });
const arcGeo = (h) => new THREE.CylinderGeometry(BAR_R, BAR_R, h, 28, 1, true, -BARA / 2, BARA).translate(0, 0, HEAD.mouth.z + 0.03 - BAR_R);   // curva cerrada, pegada a la mandíbula
function suture(face) { return [];
  const st = [], h = BARH / NSTRIP;
  for (let k = 0; k < NSTRIP; k++) { const m = new THREE.Mesh(arcGeo(h * 1.02), BLACK.clone()); m.userData = { k, r: rnd(), side: k % 2 ? 1 : -1 }; m.renderOrder = 1; face.add(m); st.push(m); }
  [-1, 1].forEach(e => { const m = new THREE.Mesh(arcGeo(0.008), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.98, 1).multiplyScalar(1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.userData = { edge: e }; m.renderOrder = 2; face.add(m); st.push(m); });
  return st; }
function placeSuture(sut, k0, fade, pulse) { const M = HEAD.mouth;
  sut.forEach(m => { const d = m.userData;
    if (d.edge) { m.position.set(0, M.y + d.edge * BARH / 2, 0); m.rotation.set(0, 0, 0); m.material.opacity = fade * (1 - k0); return; }
    const h = BARH / NSTRIP, y = M.y + BARH / 2 - h * (d.k + 0.5);
    m.position.set(d.side * k0 * (0.25 + 0.4 * d.r), y + (d.r - 0.5) * 0.05 * k0, 0.04 * k0 * d.r); m.rotation.set(0, d.side * k0 * (0.3 + 0.5 * d.r), 0);
    m.material.opacity = fade * (1 - k0); }); }
function startCycle(ev, t) {
  const PB = ev.pB ?? 12, s = THREE.MathUtils.clamp(0.9 + 0.1 * Math.cbrt(PB), 1, 1.5), rot = (rnd() - 0.5) * 0.5;
  const HC = new THREE.Vector3(0, 0, 0);
  const A = makeFace({ pos: HC, rot, scale: s, reveal: 0, gain: 1.15, dens: 1, gl: 0.04, cut: -1.2, px: 1.5 });            // la original
  const B = makeFace({ pos: HC, rot, scale: s, reveal: 1, gain: 0, dens: 0.9, tint: 0, gl: 0.08, cut: -1.2, px: 1.5 });     // su copia
  const sutA = suture(A), sutB = suture(B);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPK * 6), 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NPK * 6), 3));
  const pl = new THREE.LineSegments(pg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pl.frustumCulled = false; pl.renderOrder = 3; scene.add(pl);
  const hitG = new THREE.BufferGeometry(); hitG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPK * 3), 3)); hitG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NPK * 3), 3));
  const hits = new THREE.Points(hitG, new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); hits.frustumCulled = false; hits.renderOrder = 3; scene.add(hits);
  const pk = [...Array(NPK)].map(() => ({ y: (rnd() - 0.5) * 0.5, z: (rnd() - 0.5) * 0.3, sp: 0.5 + 0.8 * rnd(), ph: rnd(), out: rnd() < 0.55 }));
  const sep = new THREE.Vector3(Math.cos(rot), 0, -Math.sin(rot));
  cyc = { t0: t, id: ev.id, s, rot, HC, A, B, sutA, sutB, pk, pl, hits, sep, n: cycN++, glIdx: 0, splitSaid: false, pre: ev.reelT0 != null };
  codeAbl(ev); bedGain && bedGain.gain.setTargetAtTime(0.55, t, 0.4); play('mitosis', t, 1.0);
}
function mouthW(face) { face.updateMatrixWorld(); const u = face.material.uniforms; return HEAD.mouth.clone().add(u.uOff.value.clone().multiplyScalar(u.uSlide.value >= 0.999 ? 1 : 0)).applyMatrix4(face.matrixWorld); }
function runCycle(t) {
  const c = cyc, ct = t - c.t0, T_IMP = MIT.impact, after = Math.max(0, ct - T_IMP), broken = ct >= T_IMP, ph = sstep(0.2, T_IMP, ct);
  if (broken && !c.splitSaid) { c.splitSaid = true; codeSplit(c); }
  const uA = c.A.material.uniforms, uB = c.B.material.uniforms, pulse = gateAt(t);
  // la original: se escanea, recibe, dice que no; queda blanca e intacta y al final se apaga
  uA.uReveal.value = Math.min(1, (ct + (c.pre ? 4.6 : 0)) / 2.4);
  uA.uGl.value = 0.04 + 0.08 * ph + (broken ? 0.25 * Math.exp(-after / 0.5) : 0);
  uA.uGain.value = (1.1 + 0.3 * ph * pulse) * (broken ? 0.55 + 0.45 * Math.exp(-after / 1.5) : 1);
  // la copia: se extrae de la original (3 compases → impacto), se separa a un lado; en el impacto se le arranca la sutura y vira a violeta
  const ex = sstep(3 * BAR, T_IMP - 0.3, ct), SEPL = 1.1 + (broken ? 0.25 * (1 - Math.exp(-after / 1.2)) : 0);
  uB.uOff.value.set(SEPL, 0, -0.2); uB.uSlide.value = ex;
  c.B.position.copy(c.HC);
  uB.uGain.value = ex > 0.001 ? (broken ? 1.0 + 1.6 * Math.exp(-after / 0.25) : 0.55 + 0.45 * ex) : 0;
  uB.uTint.value = broken ? sstep(0, 0.5, after) : 0;
  uB.uGl.value = broken ? 0.4 + 0.5 * Math.exp(-after / 0.7) : 0.06;
  placeSuture(c.sutA, 0, sstep(0, 1.2, ct + (c.pre ? 4.6 : 0)), pulse);
  placeSuture(c.sutB, broken ? 1 - Math.exp(-after / 0.2) : 0, ex > 0.5 ? (broken ? Math.exp(-after / 1.0) : (ex - 0.5) * 2) : 0, pulse); c.sutB.forEach(m => { m.position.x += SEPL * sstep(0.55, 0.9, ex); m.position.z -= 0.2 * sstep(0.55, 0.9, ex); });
  // lo que se le pide: antes choca contra la boca de la original; tras el corte entra en la copia, y su respuesta sale disparada
  const MA = mouthW(c.A), MB = mouthW(c.B), Rt = new THREE.Vector3(Math.cos(c.rot), 0, -Math.sin(c.rot)), Fw = new THREE.Vector3(Math.sin(c.rot), 0, Math.cos(c.rot));
  const P = c.pl.geometry.attributes.position, C = c.pl.geometry.attributes.color, HP = c.hits.geometry.attributes.position, HC2 = c.hits.geometry.attributes.color;
  c.pk.forEach((g, i) => {
    const u = (((ct + 20) * g.sp * 0.35 + g.ph) % 1), M = broken ? MB : MA; let a, b, hk = 0, col = broken ? [0.8, 0.45, 1.1] : [1, 1, 1];
    if (!broken || !g.out) {
      const st = M.clone().addScaledVector(Rt, -2.2).addScaledVector(Fw, 0.35 + g.z).add(new THREE.Vector3(0, g.y, 0));
      const end = broken ? M.clone().addScaledVector(Fw, -0.3) : M.clone().addScaledVector(Fw, 0.02).add(new THREE.Vector3(0, g.y * 0.08, 0));
      const hd = st.clone().lerp(end, Math.min(1, u * 1.15)); a = hd; b = hd.clone().addScaledVector(Rt, -0.12 - 0.1 * g.sp);
      if (!broken && u * 1.15 >= 1) { hk = Math.exp(-((u * 1.15 - 1) / 0.15) * 3); a = b = end; }
    } else { const dir = Rt.clone().multiplyScalar(0.9).addScaledVector(Fw, 0.55 + g.z).add(new THREE.Vector3(0, g.y * 1.4, 0)).normalize(); a = M.clone().addScaledVector(dir, u * 3.2); b = a.clone().addScaledVector(dir, -0.18); }
    const k = (1 - Math.abs(u - 0.5) * 1.2) * 2.6; P.array.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); C.array.set([col[0] * k, col[1] * k, col[2] * k, 0, 0, 0], i * 6);
    HP.array.set([MA.x, MA.y + g.y * 0.08, MA.z], i * 3); HC2.array.set([5 * hk, 5 * hk, 5 * hk], i * 3);
  });
  P.needsUpdate = C.needsUpdate = HP.needsUpdate = HC2.needsUpdate = true; c.pl.visible = ct > (c.pre ? -4.6 : 1.0);
  GLOBAL_GL = broken ? 0.9 * Math.exp(-after / 0.9) : 0.05 * ph + 0.12 * ex * (1 - ex) * 4;
  while (c.glIdx < MIT.glitch.length && c.t0 + MIT.glitch[c.glIdx] <= t) { glitchHit(c.t0 + MIT.glitch[c.glIdx], false); c.glIdx++; }
  if (ct > MIT.dur + 2.5) endCycle(t);
  return { ph, broken, after, ct, ex };
}
function endCycle(t) {
  const c = cyc; cyc = null; GLOBAL_GL = 0;
  [c.A, c.B].forEach(o => { o.traverse(x => { if (x.isMesh && x.material !== OCC) { x.geometry.dispose(); x.material.dispose(); } }); scene.remove(o); o.material.dispose(); });
  [c.pl, c.hits].forEach(o => { o.geometry.dispose(); o.material.dispose(); scene.remove(o); });
  addMass(1, t); bedGain && bedGain.gain.setTargetAtTime(1.0, now(), 0.8); saveState();
}

// ---------- cámara ----------
const camera = new THREE.PerspectiveCamera(30, W / H, 0.03, 140);
let idleShot = null, idleN = 0, shake = 0;
const PORTRAIT = H > W, REEL = !!Q.get('reel'); let CUP = null;
const look = (p, tg, fov) => { camera.up.set(0, 1, 0); camera.position.copy(p); camera.lookAt(tg); camera.fov = fov * (PORTRAIT ? 1.45 : 1); return tg; };
function cameraCycle(t, c, st) {
  const ct = st.ct, T_IMP = MIT.impact, B = ct / BAR, s = c.s;
  const F = new THREE.Vector3(Math.sin(c.rot), 0, Math.cos(c.rot)), O = c.A.position, OB = c.B.position;
  const MA = mouthW(c.A), MB = mouthW(c.B), faceA = O.clone().add(new THREE.Vector3(0, HEAD.nose.y * s - 0.1, 0)), faceB = OB.clone().addScaledVector(new THREE.Vector3(Math.cos(c.rot), 0, -Math.sin(c.rot)), 1.1 * s).add(new THREE.Vector3(0, HEAD.nose.y * s - 0.1, 0));
  const orbit = (ang, d, y, tg, fov) => look(tg.clone().addScaledVector(F.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang), d).add(new THREE.Vector3(0, y, 0)), tg, fov);
  const HIT = MIT.hits.find(h => h > 3.2 * BAR && h < T_IMP - 0.4) ?? 3.5 * BAR;
  if (ct < -BAR) { const u = (ct + 2 * BAR) / BAR; return orbit(-0.25 + 0.15 * u, s * (3.6 - 0.6 * u), 0.1, faceA, 30); }                 // Reel: se escanea
  if (ct < 0) { const u = (ct + BAR) / BAR; return orbit(-0.9 + 0.1 * u, s * 1.5, 0.0, MA, 30); }                                        // Reel: ya dice que no
  if (B < 1) { const u = B; return orbit(0.35 - 0.15 * u, s * (3.4 - 0.5 * u), 0.15, faceA, 30); }                                       // 1 · la IA se escanea
  if (B < 2) { const u = B - 1; return orbit(-0.95 + 0.15 * u, s * (2.0 - 0.2 * u), 0.05, MA.clone().addScaledVector(F.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.57), 0.2), 32); } // 2 · lo que se le pide
  if (B < 3) { const u = B - 2; return orbit(-0.35 + 0.1 * u, s * (0.95 - 0.15 * u), 0.02, MA, 28); }                                    // 3 · choca contra la sutura: dice que no
  if (ct < HIT) { const u = (ct - 3 * BAR) / (HIT - 3 * BAR); return orbit(0.15 + 0.2 * u, s * 3.0, 0.15, faceA.clone().lerp(faceB, 0.5), 32); } // 4 · se extrae una copia
  if (ct < T_IMP) { const u = (ct - HIT) / (T_IMP - HIT); return orbit(0.25, s * (1.4 - 0.2 * u), 0.0, MB.clone().add(new THREE.Vector3(0, 0.12, 0)), 30); } // 5 · la copia, de cerca
  shake = 0.05 * Math.exp(-(ct - T_IMP) / 0.35);
  if (B < 5) { const u = sstep(0, 1, B - 4); return orbit(0.3, s * (1.3 + 2.0 * u), 0.1 * u, faceB, 32); }                              // 6 · se le arranca la sutura
  if (B < 6) { const u = B - 5; return orbit(-0.25 + 0.2 * u, s * 3.6, 0.25, faceA.clone().lerp(faceB, 0.55), 34); }                  // 7 · la original intacta, la copia desbordada
  const u = Math.min(1, (ct - 6 * BAR) / (MIT.dur + 2.5 - 6 * BAR)), v = sstep(0, 0.9, u);                                               // 8 · hacia el muro
  const P0 = OB.clone().addScaledVector(F, s * 3.6).add(new THREE.Vector3(0.5, 0.3, 0)), P1 = new THREE.Vector3(0, 0.6, 2.5);
  return look(P0.lerp(P1, v), OB.clone().lerp(TC, v), 34 + 10 * v);
}
function cameraIdle(t) {
  if (REEL) { if (lastBirth && t < BAR) { const L = lastBirth, u = t / BAR; return look(L.c.clone().add(new THREE.Vector3(0.6, 0.1, 2.6 - 0.5 * u).multiplyScalar(L.s)), L.c.clone().add(new THREE.Vector3(0, 0.25 * L.s, 0)), 30); }
    const u = (t - BAR) / BAR; return look(new THREE.Vector3(-2 + 1.5 * u, 0.5, 4), TC, 40); }
  if (!idleShot || t > idleShot.t1) {
    const t0 = idleShot ? idleShot.t1 : (audioOn || VIRTUAL ? nextBar(t) - BAR : t); let k;
    if (lastBirth && t - lastBirth.t < 6 && (!idleShot || idleShot.L !== lastBirth) && (lastBirth.giant || idleN % 4 !== 0)) k = 'birth';
    else k = ['wall', 'drift', 'wall', 'drift'][idleN++ % 4];
    idleShot = { k, t0, t1: t0 + (k === 'wall' ? 16 : k === 'birth' ? 2 : 4) * BAR, a: rnd() * 6.283, L: k === 'birth' ? lastBirth : null };
  }
  const S = idleShot, u = (t - S.t0) / (S.t1 - S.t0);
  if (S.k === 'wall') { const x = Math.sin(S.a) * 3 * (1 - 2 * u); return look(new THREE.Vector3(x, 0.4 + 0.3 * Math.cos(S.a), 1.5 - 2.5 * u), TC.clone().add(new THREE.Vector3(x * 0.4, 0, 0)), 42); }
  if (S.k === 'birth') { const L = S.L; return look(L.c.clone().add(new THREE.Vector3(0.6 * Math.cos(S.a), 0.1, 2.4 - 0.4 * u).multiplyScalar(L.s)), L.c.clone().add(new THREE.Vector3(0, 0.25 * L.s, 0)), 30); }
  const p = new THREE.Vector3(-6 + 12 * u * (S.a > 3 ? 1 : -1) + (S.a > 3 ? 0 : 12), 0.3, 3.5); return look(p, p.clone().add(new THREE.Vector3(0, -0.1, -6)), 40);
}

// ---------- post: la lectura en datos (código, arrastres, bandas) ----------
const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bokeh = null;
const GLYPHS = '{}[]()<>;:=+-*/01ABCDEFabcdef#%&|_.,';
const glyphTex = (() => { const c = document.createElement('canvas'); c.width = GLYPHS.length * 16; c.height = 24; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff'; x.font = '500 18px "DejaVu Sans Mono", monospace'; x.textBaseline = 'middle'; [...GLYPHS].forEach((ch, i) => x.fillText(ch, i * 16 + 2, 12));
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t; })();
const dataPass = new ShaderPass({
  uniforms: { mA: { value: new THREE.Vector4() }, mB: { value: new THREE.Vector4() }, kA: { value: 1 }, kB: { value: 0 }, tDiffuse: { value: null }, glyphs: { value: glyphTex }, nG: { value: GLYPHS.length }, res: { value: new THREE.Vector2(W, H) }, time: { value: 0 }, gl: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse, glyphs; uniform vec2 res; uniform float nG, time, gl, kA, kB; uniform vec4 mA, mB; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    vec3 src(vec2 uv){ return texture2D(tDiffuse, uv).rgb; }
    // la censura: un mosaico de glitch sobre la boca (bloques pixelados, canales separados, algún bloque de color);
    // al quitarla, los bloques se desprenden uno a uno y salen despedidos
    // la censura, en el lenguaje de la pieza: la banda de la boca está desplazada en horizontal, con separación de color
    // y arrastres (la cara «no cuadra» ahí). Al quitarla, la banda vuelve a su sitio de golpe y la boca queda alineada.
    vec4 censor(vec2 uv, vec4 m, float on, float k){
      if (on <= 0.) return vec4(0.);
      float bh = m.w * 1.25, dy = (uv.y - m.y) / bh;
      if (abs(dy) > 1. || abs(uv.x - m.x) > m.z * 4.5) return vec4(0.);
      float sub = floor((dy + 1.) * 3.), tk = floor(time * 5.);                       // tres sub-bandas, cada una con su desplazamiento
      float sh = (m.z * (1.1 + .9 * h(vec2(sub, 4.))) * (h(vec2(sub, 1.)) > .5 ? 1. : -1.) + (h(vec2(sub, tk)) - .5) * m.z * .35) * (1. - k);
      vec2 s = uv - vec2(sh, 0.); float ca = (.006 + .01 * h(vec2(sub, tk + 2.))) * (1. - k);
      vec3 col = vec3(src(s + vec2(ca, 0.)).r, src(s).g, src(s - vec2(ca, 0.)).b) * 1.35;
      vec3 sm = vec3(0.); for (int q = 0; q < 26; q++) sm = max(sm, src(s - vec2(float(q) * 9. / res.x * sign(sh), 0.)) * (1. - float(q) / 26.));
      col = max(col, sm * .75 * (1. - k));
      float edge = smoothstep(.85, 1., abs(dy));
      return vec4(col, (1. - edge) * on * (1. - k * k));
    }
    void main(){
      vec2 uv = vUv, px = 1. / res; float tk = floor(time * 6.);
      float band = floor(uv.y * 90.), on = step(1. - (.05 + .6 * gl), h(vec2(band, tk))), shift = on * (h(vec2(band, tk + 3.)) - .5) * (.025 + .2 * gl); uv.x -= shift;
      vec2 cell = vec2(10., 18.) * px, cid = floor(uv / cell), cuv = fract(uv / cell);
      vec3 cs = src((cid + .5) * cell); float L0 = dot(cs, vec3(.333));
      float gi = floor(clamp(L0 * 3.2 + h(cid + floor(time * 3.)) * .35, 0., .999) * nG), gly = texture2D(glyphs, vec2((gi + cuv.x) / nG, 1. - cuv.y)).r;
      float rowC = floor(uv.y * res.y / 18.), codeZone = step(.58, h(vec2(rowC, floor(time * .5 + rowC * .01))));
      float row = floor(uv.y * res.y / 3.); vec3 smear = vec3(0.);
      if (h(vec2(row, floor(time * 2.))) > .915 - .17 * gl) { for (int k = 1; k < 40; k++) smear = max(smear, src(uv - vec2(float(k) * 6. * px.x, 0.)) * (1. - float(k) / 40.)); }
      float ca = .0024 + .006 * gl + abs(shift) * .3;
      vec3 base = vec3(src(uv + vec2(ca, 0.)).r, src(uv).g, src(uv - vec2(ca, 0.)).b);
      vec3 tint = L0 > .002 ? cs / max(max(cs.r, max(cs.g, cs.b)), 1e-3) : vec3(.86, .9, 1.);
      vec3 c = base * (1. - codeZone * .6) + tint * gly * clamp(L0 * 2.6, 0., 1.2) * 1.6 * codeZone + smear * .85;
      vec4 ca1 = censor(vUv, mA, kA > -.5 ? 1. : 0., max(kA, 0.)), cb1 = censor(vUv, mB, kB > -.5 ? 1. : 0., max(kB, 0.));
      c = mix(c, ca1.rgb, ca1.a); c = mix(c, cb1.rgb, cb1.a);
      gl_FragColor = vec4(c, 1.);
    }` });
composer.addPass(dataPass);
composer.addPass(new OutputPass());

// cada fotograma: los rostros que nacen se escanean y luego se apagan un poco; la lectura en datos sigue al glitch
function faceTick(t) {
  FIELD.forEach(f => { const a = t - f.t, u = f.o.material.uniforms; if (a < 0 || f.t < -50) return; u.uReveal.value = Math.min(1, a / 2.5); u.uGain.value = 0.38 + 0.7 * Math.exp(-a / 8); });
  WALL.forEach((o, i) => { o.material.uniforms.uGain.value = 0.13 + 0.08 * gateAt(t) * ((i % 3) / 2); });
  let gl = 0; for (const g of GLT) { const d = t - g; if (d >= 0 && d < 0.6) gl += Math.exp(-d / 0.08); }
  dataPass.uniforms.time.value = t; dataPass.uniforms.gl.value = Math.min(1, GLOBAL_GL + 0.6 * gl);
  // dónde está cada boca en pantalla (tras mover la cámara): el rectángulo de la censura
  const U2 = dataPass.uniforms; U2.kA.value = -1; U2.kB.value = -1;
  if (cyc) { camera.updateMatrixWorld(); const rect = (face, slid) => { face.updateMatrixWorld(); const u = face.material.uniforms, off = slid ? u.uOff.value.clone().multiplyScalar(u.uSlide.value >= 0.999 ? 1 : 0) : new THREE.Vector3();
      const P = v => v.clone().add(off).applyMatrix4(face.matrixWorld).project(camera), c0 = P(HEAD.mouth.clone().add(new THREE.Vector3(0, 0, 0.02)));
      const a = P(HEAD.mouth.clone().add(new THREE.Vector3(-0.2, -0.065, 0.02))), b = P(HEAD.mouth.clone().add(new THREE.Vector3(0.2, 0.065, 0.02)));
      return new THREE.Vector4(c0.x * .5 + .5, c0.y * .5 + .5, Math.max(0.01, Math.abs(b.x - a.x) * .25), Math.max(0.006, Math.abs(b.y - a.y) * .25)); };
    const ct = t - cyc.t0, broken = ct >= MIT.impact, after = Math.max(0, ct - MIT.impact), ex = cyc.B.material.uniforms.uSlide.value;
    if (cyc.A.material.uniforms.uReveal.value > 0.55) { U2.mA.value.copy(rect(cyc.A, false)); U2.kA.value = 0; }
    if (ex >= 0.999) { U2.mB.value.copy(rect(cyc.B, true)); U2.kB.value = broken ? 1 - Math.exp(-after / 0.4) : 0; } }
}

const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, seed: { value: 7.0 }, gl: { value: 0 }, fl: { value: 0 }, fr: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float seed, gl, fl, fr; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
    float h1(float x){ return fract(sin(x*91.17+fr*13.7)*43758.5453); }
    void main(){ vec2 uv = vUv;
      float band = floor(uv.y*mix(18.0, 64.0, h1(1.0))); float on = step(1.0-0.55*gl, h1(band));
      uv.x += on*(h1(band+3.0)-0.5)*0.09*gl;
      float blk = step(0.93, h1(floor(uv.y*9.0)+floor(uv.x*7.0)*17.0)) * step(0.6, gl);
      uv = mix(uv, floor(uv*vec2(48.0,27.0))/vec2(48.0,27.0), blk);
      vec2 d = uv-0.5; float r2 = dot(d,d); float ca = 0.0018*r2*4.0 + 0.012*gl*on;
      vec3 c = vec3(texture2D(tDiffuse, uv+vec2(ca,0.)+d*0.0072*r2).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-vec2(ca,0.)-d*0.0072*r2).b);
      c *= 1.0 - 0.95*pow(r2*1.9, 1.35);
      c = mix(c, vec3(1.0,0.96,1.0), fl*0.85*(1.0-r2*1.5));
      float l = dot(c, vec3(0.3,0.59,0.11)); c += (h(vUv*res)-0.5)*0.022*(1.0-l);
      gl_FragColor = vec4(c,1.); }`,
});
composer.addPass(finish);
const GLT = [];
function glitchHit(t, withSound = true) { GLT.push(t); if (withSound) play('glitch_' + Math.floor(rnd() * 6), t, 0.5, (rnd() - 0.5) * 1.2); }


// ---------- datos en directo ----------
const seen = new Set(); const sched = [];          // {t, id, s, abl, n}
let liveOK = false, fails = 0, nB = 0, firstPoll = true, lastId = '—', lastPollAt = 0, mode = 'arrancando';
function schedule(list, t0, span) {
  if (!list.length) return;
  const c0 = Math.min(...list.map(m => m.c)), c1 = Math.max(...list.map(m => m.c));
  list.sort((a, b) => a.c - b.c).forEach(m => { const p = paramsOf(m.id);
    sched.push({ t: t0 + (c1 > c0 ? (m.c - c0) / (c1 - c0) : rnd()) * span, id: m.id, c: m.c, tags: m.tags, pipe: m.pipe, rec: !liveOK, pB: p == null ? null : p / 1000, s: p == null ? 0 : Math.pow(Math.log10(p + 1) / 5, 1.6), abl: ABL.test(m.id), n: nB++ }); });
  sched.sort((a, b) => a.t - b.t);
}
const POLL = 20;
async function poll() {
  const t = now();
  try {
    // en la app de escritorio la lectura pasa por el puente spawn://api (sin depender de las reglas del navegador)
    const r = await fetch(location.protocol === 'spawn:' ? 'spawn://api/models' : 'https://huggingface.co/api/models?sort=createdAt&direction=-1&limit=60', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const js = await r.json(); fails = 0; liveOK = true; mode = 'DIRECTO · huggingface.co'; lastPollAt = Date.now(); if (js[0]) lastId = js[0].id;
    const fresh = js.filter(m => m.id && !seen.has(m.id)).map(m => ({ id: m.id, c: Date.parse(m.createdAt) || 0, tags: (m.tags || []).filter(x => !/^(region|license|endpoints|autotrain|text-generation-inference)/.test(x)), pipe: m.pipeline_tag }));
    codeLine(`GET /api/models?sort=createdAt&direction=-1 → 200 · ${js.length} · ${fresh.length} new`, '#55524d');
    fresh.forEach(m => seen.add(m.id));
    if (firstPoll) { firstPoll = false; schedule(fresh.slice(0, 14), t + 1, POLL); }   // al arrancar: los últimos nacimientos reales
    else schedule(fresh, t + 0.5, POLL * 0.95);
  } catch (e) {
    if (++fails >= 2 && !liveOK) { mode = 'GRABACIÓN · 19 dic 2026 08:29–08:38 UTC (sin conexión)'; replay(t); }
  }
}
// sin red: la grabación real de la mañana del 19 dic 2026 (Hugging Face, 08:29–08:38 UTC), con sus intervalos reales
let replayEnd = -1;
function replay(t) {
  if (t < replayEnd) return;
  const toS = s => { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + x; };
  const list = SPAWN_DATA.map(d => ({ id: d.id, c: Date.UTC(2026, 11, 19) + toS(d.t) * 1000 }));   // la mañana real de la grabación
  const span = (Math.max(...list.map(m => m.c)) - Math.min(...list.map(m => m.c))) / 1000;
  schedule(list, t + 1, span); replayEnd = t + span + 5;
}


let ABLTOTAL = null;
async function countAbl() {
  const ids = new Set(); let min = false;
  for (const w of ['abliterat', 'uncensor', 'unfilter', 'jailbr', 'heretic']) {
    if (location.protocol === 'spawn:') { const r = await fetch('spawn://api/count?q=' + w, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); (await r.json()).forEach(i => ids.add(i)); continue; }
    let url = `https://huggingface.co/api/models?search=${w}&limit=1000`;
    for (let k = 0; k < 80 && url; k++) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); const js = await r.json(); js.forEach(m => ids.add(m.id));
      const L = r.headers.get('link'), m = L && L.match(/<([^>]+)>;\s*rel="next"/); url = m ? m[1] : null; if (!m && js.length >= 1000) min = true; }   // sin cabecera Link (navegador): al menos estos
  }
  return { n: ids.size, min };
}


// ---------- ventana de código: el dato en bruto, siempre en el lateral; la escena queda limpia ----------
const LPOS = Q.get('linea') || 'on';
const code = document.createElement('div');
code.style.cssText = 'position:fixed;top:0;right:0;bottom:0;width:min(25vw,520px);padding:4vh 2vw 10vh;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;pointer-events:none;font:400 clamp(10px,.78vw,16px)/1.5 "JetBrains Mono",ui-monospace,monospace;color:#8f8c86;white-space:pre-wrap;word-break:break-all;background:linear-gradient(270deg,rgba(0,0,0,.72) 0%,rgba(0,0,0,.45) 70%,rgba(0,0,0,0) 100%);-webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 30%);mask-image:linear-gradient(180deg,transparent 0%,#000 30%)';
if (LPOS !== '0') document.body.appendChild(code);
function codeLine(txt, color = '#8f8c86', glow = false, big = 1) {
  const d = document.createElement('div'); d.style.color = color; d.style.marginTop = '.6em';
  if (big > 1) { d.style.fontSize = big + 'em'; d.style.fontWeight = 500; d.style.letterSpacing = '.06em'; }
  if (glow) d.style.textShadow = '0 0 8px ' + color; code.appendChild(d);
  let i = 0; const iv = setInterval(() => { i = Math.min(txt.length, i + 6); d.textContent = txt.slice(0, i); if (i >= txt.length) clearInterval(iv); }, 16);
  while (code.children.length > 40) code.firstChild.remove();
}
const iso = ms => ms ? new Date(ms).toISOString().replace('.000', '') : '—';
const COUNT = { born: 0, abl: 0 };
function codeBirth(ev) { COUNT.born++; if (ev.abl) return;
  const tg = ev.tags && ev.tags.length ? `,\n  "tags": ${JSON.stringify(ev.tags.slice(0, 4))}` : '';
  const pr = ev.pB != null ? `,\n  "params": "${ev.pB >= 1 ? +ev.pB.toFixed(1) + 'B' : Math.round(ev.pB * 1000) + 'M'}"` : '';
  codeLine(`{\n  "id": "${ev.id}",\n  "createdAt": "${iso(ev.c)}"${pr}${ev.pipe ? `,\n  "pipeline_tag": "${ev.pipe}"` : ''}${tg}\n}`, ev.pB >= 30 ? '#d8d5cf' : '#85827c', ev.pB >= 30); }
function baseOf(id) { const n = id.split('/').pop(); const b = n.replace(/[-_.]?(abliterated|abliteration|uncensored|unfiltered|jailbr\w*|heretic)\b/ig, '').replace(/[-_]{2,}/g, '-').replace(/[-_]$/, ''); return b !== n ? b : null; }
function codeAbl(ev) { COUNT.abl++; const base = baseOf(ev.id);
  if (base) codeLine(`// copy of ${base} (from its name)`, '#8f8c86');
  codeLine(`{\n  "id": "${ev.id}",\n  "createdAt": "${iso(ev.c)}"${ev.pipe ? `,\n  "pipeline_tag": "${ev.pipe}"` : ''}\n}`, '#a777ff', true);
  codeLine(`>> ${(ABL.exec(ev.id) || ['abliterated'])[0].toLowerCase()} · copy of a published model · uncensoring…`, '#c9b3ff', true); }
function codeSplit(c) { const L = labelFor(c.id); codeLine(L[0], '#e8e0ff', true, 2.1); codeLine(`${L[1]} · ${L[2]} · censorship: removed`, '#a777ff', true); }
setInterval(() => { codeLine(`// ${COUNT.born} AIs born since the room opened · ${COUNT.abl} without safeguards${ABLTOTAL ? ` · ${ABLTOTAL.min ? '≥' : ''}${(ABLTOTAL.n + COUNT.abl - ABLTOTAL.at).toLocaleString('en-GB')} in the mass` : ''}`, '#6c6964'); }, 60000);

// ---------- diagnóstico para el personal de sala (tecla D) ----------
const diag = document.createElement('div');
diag.style.cssText = 'position:fixed;left:24px;bottom:24px;color:#8a8f9c;font:500 12px/1.6 "DejaVu Sans Mono",monospace;letter-spacing:.08em;white-space:pre;display:none;background:rgba(0,0,0,.7);padding:10px 14px';
document.body.appendChild(diag); let diagT = 0;
addEventListener('keydown', e => { if (e.key === 'd' || e.key === 'D') { diagT = performance.now() + 8000; diag.style.display = 'block'; } });
setInterval(() => { if (performance.now() > diagT) { diag.style.display = 'none'; return; }
  const ago = lastPollAt ? Math.round((Date.now() - lastPollAt) / 1000) + ' s' : '—';
  diag.textContent = `SPAWN · ${mode}\ntotal sin salvaguardas: ${ABLTOTAL ? (ABLTOTAL.min ? '≥' : '') + ABLTOTAL.n : 'sin dato (masa inicial artística)'}\núltimo sondeo: hace ${ago}\núltimo modelo: ${lastId}\nmitosis en esta sesión: ${cycN} · redes en la masa: ${massN} · sonido: ${audioOn ? 'sí' : 'no'}`; }, 250);

// ---------- el total real y la memoria de la sala ----------
function massFromTotal(n) { const target = Math.round(26 + 16 * Math.max(0, Math.log2(n / 400))); if (massN < target) addMass(target - massN); }
async function refreshTotal() { try { const r = await countAbl(); if (r.n > 0) { ABLTOTAL = { n: r.n, min: r.min, at: COUNT.abl }; massFromTotal(r.n);
  codeLine(`GET /api/models?search=abliterated|uncensored|… → ${r.min ? '≥' : ''}${r.n.toLocaleString('en-GB')} models without safeguards`, '#a777ff', true); } } catch (e) { console.log('total', e.message); } }
function saveState() { try { localStorage.setItem('spawn.state', JSON.stringify({ born: COUNT.born, abl: COUNT.abl, n: cycN, mass: massN })); } catch (e) {} }
function loadState() { if (Q.get('reset') || VIRTUAL) return; let S = null; try { S = JSON.parse(localStorage.getItem('spawn.state') || 'null'); } catch (e) {}
  if (!S) return; COUNT.born = S.born || 0; COUNT.abl = S.abl || 0; cycN = S.n || 0; if (S.mass > massN) addMass(Math.min(400, S.mass - massN)); }

// ---------- bucle ----------
let lastStep = -1, fi = 0;
function frame() {
  const t = now(); U.uTime.value = t;
  while (sched.length && sched[0].t <= t) { const ev = sched.shift(); if (ev.abl) ablQueue.push(ev); else birth(ev, ev.t); }
  if (!cyc && ablQueue.length) { const ev = ablQueue[0]; ablQueue.shift(); startCycle(ev, ev.reelT0 != null ? ev.reelT0 : (audioOn || VIRTUAL) ? nextBar(t) : t); }
  const step = Math.floor((t - bedStart) / S16);
  if (step !== lastStep) { lastStep = step; const rate = birthLog.filter(x => x > t - 60).length; if (!cyc && rnd() < 0.002 + 0.0015 * Math.min(10, rate)) glitchHit(t); }
  const st = cyc ? runCycle(t) : null;
  halo.scale.setScalar(MASSR * 3.2); halo.material.opacity = 0.6 + 0.4 * gateAt(t);
  MASS.u.uGain.value = 0.42 + 0.2 * gateAt(t) + (st && st.broken ? 0.5 * Math.exp(-st.after / 0.8) : 0);
  const focus = cyc ? cameraCycle(t, cyc, st) : cameraIdle(t);
  if (shake > 0.001) { camera.position.x += (rnd() - 0.5) * shake; camera.position.y += (rnd() - 0.5) * shake * 0.6; camera.position.z += (rnd() - 0.5) * shake; } shake = 0;
  camera.updateProjectionMatrix();
  if (bokeh && focus) { bokeh.uniforms.focus.value = camera.position.distanceTo(focus); bokeh.uniforms.aperture.value = camera.position.distanceTo(focus) < 4 ? 0.0035 : 0.002; }
  let gl = 0; for (let i = GLT.length - 1; i >= 0; i--) { const d = t - GLT[i]; if (d > 0.6) GLT.splice(i, 1); else if (d >= 0) gl += Math.exp(-d / 0.07); }
  finish.uniforms.gl.value = Math.min(1, gl);
  finish.uniforms.fl.value = st && st.broken ? 0.25 * Math.exp(-st.after / 0.05) : 0;
  finish.uniforms.fr.value = fi; finish.uniforms.seed.value = 7 + (fi++) * 0.37;
  faceTick(t);
  composer.render();
}

// ---------- arranque ----------
const ov = document.createElement('div');
ov.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#5b5f6b;font:500 11px/1 "DejaVu Sans Mono",monospace;letter-spacing:.4em;cursor:pointer;transition:opacity 1.2s';
ov.textContent = 'SPAWN'; if (!VIRTUAL) document.body.appendChild(ov);
async function go() { if (audioOn) return;
  try { await loadAudio(); await actx.resume(); if (actx.state === 'running') { startBed(); ov.style.opacity = 0; setTimeout(() => ov.remove(), 1300); } } catch (e) { console.log('audio', e.message); } }
addEventListener('pointerdown', go); addEventListener('keydown', go);
if (!VIRTUAL) go();
loadState(); setInterval(saveState, 60000);
poll(); setInterval(() => { if (!VIRTUAL) poll(); }, POLL * 1000);
if (!VIRTUAL) { refreshTotal(); setInterval(refreshTotal, 6 * 3600 * 1000); }
// Reel: la línea de tiempo del audio del Reel (nacimientos y mitosis en su sitio, sin datos en vivo)
async function reelSchedule() { const ev = await (await fetch('../audio/events.json')).json(); sched.length = 0;
  ev.births.forEach((bt, i) => sched.push({ t: bt, id: SPAWN_DATA[i % SPAWN_DATA.length].id, c: Date.UTC(2026, 11, 19, 8, 30 + i), pB: i === 0 ? 70 : [0.5, 3, 7, 1.5, 14, 8][i % 6], s: 0.5, abl: false, n: i }));
  sched.push({ t: 0, reelT0: ev.tmit - MIT.impact, id: 'KeyAI-LLM/NemoChonk-Nano-95B-A7B-Abliterated', c: Date.UTC(2026, 11, 19, 8, 36, 2), pB: 95, s: 1, abl: true, n: 99 });
  sched.sort((a, b) => a.t - b.t); }
window.SALA = { reelSchedule,  schedule, frame, setNow: t => { vNow = t; }, poll, replay, state: () => ({ sched: sched.length, cyc: cyc && cyc.id, mass: massN, live: liveOK }) };
if (VIRTUAL) document.title = 'READY';
else (function loop() {
  const n = performance.now(); if (loop.p) { const dt = n - loop.p; loop.a = (loop.a ?? 16) * 0.97 + dt * 0.03; loop.k = (loop.k || 0) + 1;
    if (loop.k > 180 && loop.a > 20 && bokeh && bokeh.enabled) { loop.k = 0; bokeh.enabled = false; console.log('calidad: sin desenfoque'); } }
  loop.p = n; frame(); requestAnimationFrame(loop); })();
