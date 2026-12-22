// =====================================================================================
// VØID_LOOM · SPAWN — constelación neuronal: cada IA publicada en Hugging Face es una red que nace en la oscuridad.
// Las que se publican sin salvaguardas pierden su dirección de rechazo (una línea de luz que se corta), se copian
// en violeta y se funden en una masa que no deja de crecer. Datos reales, sonido vivo, sin fin.
// =====================================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.fog = new THREE.FogExp2(0x000000, 0.06);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; }   // solo lo ven las neuronas 3D
const TC = new THREE.Vector3(-5.5, -0.4, -9);          // centro de la masa violeta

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



// ---------- redes: cada IA es una red de capas; todo se dibuja en buffers grandes con un shader que la hace vivir ----------
const U = { uTime: { value: 0 }, uFog: { value: 0.055 }, uW: { value: WHITE.clone() }, uV: { value: VIO.clone() } };
const edgeVS = `attribute float lp, birth, ph, act, tint; uniform float uTime, uFog, uGain, uTintAdd; varying float vA, vT;
  void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
    float age = uTime - birth - lp*1.1; float grow = clamp(age/0.35, 0., 1.); float flash = age > 0. ? exp(-age*2.2) : 0.;
    float pulse = exp(-fract(uTime*0.21 + ph - lp*0.85)*13.);
    float fog = exp(-pow(-mv.z*uFog, 2.));
    vA = (grow*(0.07 + 0.22*act + 0.95*act*pulse) + flash*1.6) * fog * uGain; vT = clamp(tint + uTintAdd, 0., 1.); }`;
const edgeFS = `uniform vec3 uW, uV; varying float vA, vT; void main(){ gl_FragColor = vec4(mix(uW, uV, vT)*vA, 1.); }`;
const nodeVS = `attribute float lp, birth, ph, act, tint, sz; uniform float uTime, uFog, uGain, uTintAdd, uPx; varying float vA, vT, vS;
  void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
    float age = uTime - birth - lp*1.1; float grow = clamp(age/0.25, 0., 1.); float flash = age > 0. ? exp(-age*2.0) : 0.;
    float pulse = exp(-fract(uTime*0.21 + ph - lp*0.85)*13.);
    float fog = exp(-pow(-mv.z*uFog, 2.));
    gl_PointSize = clamp(sz * uPx / max(0.3, -mv.z) * (1. + 0.6*pulse*act + 1.2*flash), 1.5, 34.) * grow; vS = gl_PointSize;
    vA = (0.35 + 0.65*act + 1.2*pulse*act + 2.0*flash) * fog * uGain; vT = clamp(tint + uTintAdd, 0., 1.); }`;
// neurona: núcleo nítido casi blanco, anillo fino del color de la red y un halo muy corto (nada de manchas borrosas)
const nodeFS = `uniform vec3 uW, uV; varying float vA, vT, vS; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d)*2.; if (r > 1.) discard;
  float aa = 1.5/max(vS, 2.);
  float core = 1. - smoothstep(0.26 - aa, 0.26 + aa, r);
  float ring = (1. - smoothstep(0.012, 0.012 + aa, abs(r - 0.62))) * step(6., vS);
  float halo = exp(-r*r*9.)*0.35;
  vec3 c = mix(uW, uV, vT);
  gl_FragColor = vec4((mix(c, vec3(1.), 0.55)*core*1.6 + c*ring*0.9 + c*halo)*vA, 1.); }`;
function netMats(gain = 1) {
  const u = { ...U, uGain: { value: gain }, uTintAdd: { value: 0 }, uPx: { value: H * 0.035 } };
  const em = new THREE.ShaderMaterial({ uniforms: u, vertexShader: edgeVS, fragmentShader: edgeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const nm = new THREE.ShaderMaterial({ uniforms: u, vertexShader: nodeVS, fragmentShader: nodeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return { em, nm, u };
}
// topología de una red: L capas en un volumen de lente; cada neurona conecta con 3 de la capa siguiente
function topo(size, opt = {}) {
  const L = opt.layers || (5 + Math.floor(rnd() * 3)), lay = [];
  for (let l = 0; l < L; l++) { const x = (l / (L - 1) - 0.5) * size * 1.7, env = Math.sin(Math.PI * (l + 0.5) / L), n = Math.max(3, Math.round((opt.n || 9) * (0.55 + 0.45 * env))), arr = [];
    const a0 = rnd() * 6.283; for (let k = 0; k < n; k++) { const a = a0 + k * 2.39996, r = size * 0.55 * Math.sqrt((k + 0.5) / n) * (0.45 + 0.55 * env); arr.push({ p: new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r), lp: l / (L - 1), act: Math.pow(rnd(), 2.2) }); }
    lay.push(arr); }
  const E = []; for (let l = 0; l < L - 1; l++) { const nx = lay[l + 1]; lay[l].forEach(a => {
    const near = nx.map(b => [b, (b.p.y - a.p.y) ** 2 + (b.p.z - a.p.z) ** 2]).sort((p, q) => p[1] - q[1]);
    for (let e = 0; e < Math.min(3, near.length); e++) E.push([a, near[e][0], Math.pow(rnd(), 2.5)]);
    if (rnd() < 0.25) E.push([a, nx[Math.floor(rnd() * nx.length)], Math.pow(rnd(), 3)]); }); }
  return { N: lay.flat(), E, size };
}
class NetBuf {
  constructor(capE, capN, gain) {
    this.capE = capE; this.capN = capN; this.e = 0; this.n = 0; this.ring = false; const mk = (cap, comps) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3));
      ['lp', 'birth', 'ph', 'act', 'tint', ...comps].forEach(k => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(cap).fill(k === 'birth' ? 1e9 : 0), 1)));
      g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); return g; };
    this.ge = mk(capE * 2, []); this.gn = mk(capN, ['sz']); const m = netMats(gain); this.u = m.u;
    this.lines = new THREE.LineSegments(this.ge, m.em); this.pts = new THREE.Points(this.gn, m.nm); this.lines.frustumCulled = this.pts.frustumCulled = false;
    scene.add(this.lines, this.pts);
  }
  add(T, M, birth, tint, ph = rnd()) {        // T = topología, M = Matrix4 de colocación
    const ne = T.E.length * 2, nn = T.N.length;
    if (this.e + ne > this.capE * 2) { if (!this.ring) return false; this.e = 0; }
    if (this.n + nn > this.capN) { if (!this.ring) return false; this.n = 0; }
    const ge = this.ge.attributes, gn = this.gn.attributes, v = new THREE.Vector3();
    T.E.forEach(([a, b, act], i) => { [a, b].forEach((q, j) => { const k = this.e + i * 2 + j; v.copy(q.p).applyMatrix4(M); ge.position.setXYZ(k, v.x, v.y, v.z);
      ge.lp.setX(k, q.lp); ge.birth.setX(k, birth); ge.ph.setX(k, ph); ge.act.setX(k, act); ge.tint.setX(k, tint); }); });
    T.N.forEach((q, i) => { const k = this.n + i; v.copy(q.p).applyMatrix4(M); gn.position.setXYZ(k, v.x, v.y, v.z);
      gn.lp.setX(k, q.lp); gn.birth.setX(k, birth); gn.ph.setX(k, ph); gn.act.setX(k, q.act); gn.tint.setX(k, tint); gn.sz.setX(k, T.size * (0.06 + 0.14 * q.act)); });
    const rng = (o, c) => ({ offset: o, count: c });
    Object.values(ge).forEach(a => { a.addUpdateRange ? a.addUpdateRange(this.e * a.itemSize, ne * a.itemSize) : 0; a.needsUpdate = true; });
    Object.values(gn).forEach(a => { a.addUpdateRange ? a.addUpdateRange(this.n * a.itemSize, nn * a.itemSize) : 0; a.needsUpdate = true; });
    this.e += ne; this.n += nn; this.ge.setDrawRange(0, Math.max(this.ge.drawRange.count, this.e)); this.gn.setDrawRange(0, Math.max(this.gn.drawRange.count, this.n));
    return true;
  }
}
// ---------- cada IA es una arquitectura: una torre de capas cuadradas, cada una una matriz de neuronas ----------
// local: capas en el plano XY, apiladas a lo largo de Z (de la entrada, z negativa, a la salida, z positiva)
function towerTopo(size, L, n, hole = null) {
  const gap = size * 0.34, half = size / 2, N = [], E = [], layers = [];
  for (let l = 0; l < L; l++) {
    const z = (l - (L - 1) / 2) * gap, lp = l / Math.max(1, L - 1), grid = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = (i / (n - 1) - 0.5) * size, v = (j / (n - 1) - 0.5) * size;
      if (hole && Math.hypot(u - hole.x, v - hole.y) < hole.r) { grid.push(null); continue; }
      const wave = Math.pow(0.5 + 0.5 * Math.sin(u / size * 9 + l * 0.9) * Math.cos(v / size * 7 - l * 0.6), 6);
      const q = { p: new THREE.Vector3(u, v, z), lp, act: Math.min(1, 0.75 * wave + 0.35 * Math.pow(rnd(), 4)) }; grid.push(q); N.push(q);
    }
    const c = (a, b, dz = 0) => ({ p: new THREE.Vector3(a * half * 1.06, b * half * 1.06, z + dz), lp });
    const cr = [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)];
    for (let e = 0; e < 4; e++) E.push([cr[e], cr[(e + 1) % 4], 0.42]);                          // marco
    cr.forEach(k => E.push([k, { p: k.p.clone().setZ(z + gap * 0.12), lp }, 0.7]));              // marcas de esquina
    layers.push(grid);
  }
  for (let l = 0; l < L - 1; l++) { const A = layers[l], B = layers[l + 1];
    for (let i = 0; i < A.length; i++) { if (!A[i] || rnd() > 0.085) continue;
      for (let e = 0; e < 2; e++) { const gi = Math.floor(i / n) + Math.round((rnd() - 0.5) * 2.4), gj = i % n + Math.round((rnd() - 0.5) * 2.4);
        if (gi < 0 || gj < 0 || gi >= n || gj >= n || !B[gi * n + gj]) continue; E.push([A[i], B[gi * n + gj], rnd() < 0.08 ? 0.9 : 0.12]); } } }
  return { N, E, size, gap, L, n, zs: -(L - 1) / 2 * gap, ze: (L - 1) / 2 * gap };
}
// el tamaño es el dato: los parámetros reales del modelo deciden el tamaño y las capas de su torre
const sizeOf = B => THREE.MathUtils.clamp(0.32 * Math.cbrt(B), 0.2, 2.4);
const archOf = B => ({ L: THREE.MathUtils.clamp(3 + Math.round(Math.log2(B + 1)), 3, 12), n: THREE.MathUtils.clamp(6 + Math.round(2 * Math.log2(B + 1)), 6, 22) });
const sampleB = () => [0.5, 0.5, 1, 1.5, 1.5, 3, 3, 4, 7, 7, 8, 8, 12, 14, 24, 32, 70][Math.floor(rnd() * 17)];
const randQ = (tilt = 0.5) => new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * tilt, rnd() * 6.283, (rnd() - 0.5) * tilt * 0.6));
const place = (c, q) => new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1));
const FIELD = new NetBuf(90000, 160000, 0.55); FIELD.ring = true;       // las IAs blancas: las que nacen hoy
const MASS = new NetBuf(90000, 140000, 0.42);                           // la masa violeta: las que no se niegan a nada
let MASSR = 1.6, massN = 0;
const inMass = c => c.distanceTo(TC) < MASSR + 1.8;
function fieldPoint() { for (let k = 0; k < 40; k++) { const c = new THREE.Vector3((rnd() - 0.5) * 32, (rnd() - 0.5) * 10, 3 - rnd() * 34); if (!inMass(c)) return c; } return new THREE.Vector3(8, 0, -12); }
for (let i = 0; i < 120; i++) { const B = sampleB(), A = archOf(B); FIELD.add(towerTopo(sizeOf(B), A.L, A.n), place(fieldPoint(), randQ()), -60 - rnd() * 60, 0); }
function addMass(k = 1, birth = -100) {
  for (let i = 0; i < k; i++) { massN++; MASSR = 1.2 + 0.3 * Math.sqrt(massN);
    const d = new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.55, rnd() - 0.5).normalize().multiplyScalar(MASSR * Math.cbrt(rnd()));
    const s = 0.5 + 0.55 * rnd(), L = 5 + Math.floor(rnd() * 4), n = 9 + Math.floor(rnd() * 5);
    MASS.add(towerTopo(s, L, n, { x: 0, y: 0, r: s * 0.13 }), place(TC.clone().add(d), randQ(6.28)), birth - rnd() * 2, 1); }
}
addMass(40);
const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: VIO.clone().multiplyScalar(0.09), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
halo.position.copy(TC); scene.add(halo);
{ const n = 2600, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = (rnd() - 0.5) * 50; P[i * 3 + 1] = (rnd() - 0.5) * 18; P[i * 3 + 2] = 6 - rnd() * 46; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x4a4d5c, size: 0.016, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }))); }

// ---------- nacimientos ----------
const birthLog = []; let lastBirth = null;
function birth(ev, t) {
  const B = ev.pB ?? 3, s = sizeOf(B), A = archOf(B), c = fieldPoint(), giant = B >= 30;
  if (c.z < -18 || giant) c.z = (giant ? -6 : -4) - rnd() * (giant ? 5 : 12);
  FIELD.add(towerTopo(s, A.L, A.n), place(c, randQ()), t, 0, rnd());
  lastBirth = { c, s, t, id: ev.id, giant }; birthLog.push(t); codeBirth(ev);
  play('birth_' + (ev.n % 4), t, 0.55 + 0.25 * Math.min(1, (ev.s || 0) * 2), THREE.MathUtils.clamp(c.x / 10, -0.8, 0.8));
}

// ---------- la mitosis: las señales chocan contra el muro (dice que no); la línea se corta; ya no las frena nada ----------
const ablQueue = []; let cyc = null, cycN = 0;
const NSIG = 90, TSEG = 12;
function glass(size, col, k) { return new THREE.Mesh(new THREE.PlaneGeometry(size * 1.06, size * 1.06), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); }
function ringLine(r, col) { const pts = []; for (let a = 0; a <= 64; a++) pts.push(new THREE.Vector3(Math.cos(a / 64 * 6.2832) * r, Math.sin(a / 64 * 6.2832) * r, 0));
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); }
function startCycle(ev, t) {
  const PB = ev.pB ?? 12, s = THREE.MathUtils.clamp(1.1 + 0.25 * Math.cbrt(PB), 1.3, 2.4), AR = archOf(Math.max(PB, 14));
  const L = Math.max(9, AR.L), n = Math.max(17, AR.n);
  const a = 0.6 + cycN * 2.39996, HC = TC.clone().add(new THREE.Vector3(Math.cos(a) * (MASSR + 2 + s * 1.6), 0.3 + 0.4 * Math.sin(cycN * 1.7), Math.sin(a) * (MASSR + 2 + s * 1.6)));
  if (HC.z > TC.z + MASSR + 2) HC.z = TC.z + MASSR + 2;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08 * (rnd() - 0.5), rnd() * 6.283, 0.05 * (rnd() - 0.5)));
  const hole = { x: s * (rnd() - 0.5) * 0.25, y: s * (rnd() - 0.5) * 0.25, r: s * 0.11 };
  const T0 = towerTopo(s, L, n), T1 = towerTopo(s, L, n, hole);
  const G = new THREE.Group(), GB = new THREE.Group(); G.position.copy(HC); G.quaternion.copy(q); GB.position.copy(HC); GB.quaternion.copy(q); scene.add(G, GB);
  const I = new THREE.Matrix4();
  const A = new NetBuf(T0.E.length + 8, T0.N.length + 8, 1.0), A2 = new NetBuf(T1.E.length + 8, T1.N.length + 8, 0), B = new NetBuf(T1.E.length + 8, T1.N.length + 8, 0);
  A.add(T0, I, ev.reelT0 != null ? t - 4.4 : t, 0, 0.3); A2.add(T1, I, t - 30, 1, 0.3); B.add(T1, I, t - 30, 1, 0.3);
  G.add(A.lines, A.pts, A2.lines, A2.pts); GB.add(B.lines, B.pts);
  // cristales de las capas, el muro y los anillos del corte
  const gl = [], ringsA = [], ringsB = [];
  for (let l = 0; l < L; l++) { const z = T0.zs + l * T0.gap;
    const g1 = glass(s, WHITE, 0.012); g1.position.z = z; G.add(g1); gl.push(g1);
    const g2 = glass(s, VIO, 0.018); g2.position.z = z; g2.visible = false; GB.add(g2); gl.push(g2);
    // la quemadura: brasas en el borde del agujero de cada capa (sin círculo: una herida que se enfría)
    [[ringsA, G], [ringsB, GB]].forEach(([arr, par]) => { const n = 70, P = new Float32Array(n * 3), rr = Math.max(hole.r, s * 0.06);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, d = rr * (0.92 + 0.35 * Math.pow(rnd(), 2)); P[i * 3] = hole.x + Math.cos(a) * d; P[i * 3 + 1] = hole.y + Math.sin(a) * d; P[i * 3 + 2] = z + (rnd() - 0.5) * 0.01; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      const r = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1, 0.75, 1), size: 0.016 * s, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      par.add(r); arr.push(r); }); }
  const wallZ = T0.zs + Math.floor(L * 0.55) * T0.gap;
  const wall = glass(s, new THREE.Color(0.05, 0.05, 0.065), 1); wall.position.z = wallZ; G.add(wall);
  // la dirección de rechazo: núcleo fino y halo, a lo largo de todo el eje
  const beamCore = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97, 1).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamHalo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.82, 1), transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false });
  const ext = T0.ze + s * 1.6, beams = [];
  [-1, 1].forEach(side => [[0.006, beamCore], [0.05, beamHalo], [0.13, beamHalo]].forEach(([r, m]) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r * s, r * s, 1, 16, 1, true), m); me.rotation.x = Math.PI / 2; me.userData.side = side; G.add(me); beams.push(me); }));
  // señales: corrientes que viajan de la entrada a la salida
  const sig = [...Array(NSIG)].map(() => ({ u: (rnd() - 0.5) * s * 0.9, v: (rnd() - 0.5) * s * 0.9, sp: 0.6 + 0.8 * rnd(), ph: rnd() * 10, hit: -9 }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSIG * TSEG * 6), 3)); sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NSIG * TSEG * 6), 3));
  const sigLines = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSIG * 2 * 3), 3)); hg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NSIG * 2 * 3), 3));
  const heads = new THREE.Points(hg, new THREE.PointsMaterial({ size: 0.035 * s, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  sigLines.frustumCulled = heads.frustumCulled = false; G.add(sigLines, heads);
  const sep = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  cyc = { t0: t, id: ev.id, s, HC, q, G, GB, T0, T1, A, A2, B, gl, ringsA, ringsB, wall, wallZ, beams, ext, hole, sig, sigLines, heads, sep, n: cycN++, glIdx: 0, splitSaid: false };
  codeAbl(ev); bedGain && bedGain.gain.setTargetAtTime(0.55, t, 0.4); play('mitosis', t, 1.0);
}
function runCycle(t) {
  const c = cyc, ct = t - c.t0, T_IMP = MIT.impact, after = Math.max(0, ct - T_IMP), broken = ct >= T_IMP, ph = sstep(0.2, T_IMP, ct), s = c.s, T = c.T0;
  if (broken && !c.splitSaid) { c.splitSaid = true; codeSplit(c); }
  // la torre: blanca y entera hasta el corte; en el corte se cambia por la violeta con el canal quemado
  c.A.u.uGain.value = broken ? 0 : 1.0 + 0.6 * ph * gateAt(t);
  c.A2.u.uGain.value = broken ? 0.9 + 2.4 * Math.exp(-after / 0.35) : 0;
  c.B.u.uGain.value = broken ? 0.8 + 1.6 * Math.exp(-after / 0.5) : 0;
  const SEP = broken ? s * 1.5 * (1 - Math.exp(-after / 1.1)) : 0;
  c.GB.position.copy(c.HC).addScaledVector(c.sep, SEP); c.G.position.copy(c.HC).addScaledVector(c.sep, -SEP * 0.5);
  // mirando a lo largo del eje, los cristales se suman: se atenúan para que el túnel no se vuelva gris
  const axW = new THREE.Vector3(0, 0, 1).applyQuaternion(c.q), cd = camera.getWorldDirection(new THREE.Vector3()), along = Math.abs(cd.dot(axW)), gk = 1 - 0.85 * sstep(0.5, 0.9, along);
  c.gl.forEach((g, i) => { if (i % 2 === 0) g.visible = true, g.material.color.copy(broken ? VIO : WHITE).multiplyScalar((broken ? 0.018 : 0.012) * gk); else { g.visible = broken; g.material.color.copy(VIO).multiplyScalar(0.018 * gk); } });
  // brasas: estallan en el corte, al rojo violeta, parpadean y se apagan en unos segundos
  const heat = broken ? Math.exp(-after / 1.3) : 0;
  [...c.ringsA, ...c.ringsB].forEach((r, i) => { r.material.opacity = Math.min(1, heat * (0.45 + 0.2 * Math.sin(t * 37 + i * 1.7)));
    r.material.color.setRGB(0.75, 0.32 + 0.2 * heat, 1).multiplyScalar(0.8 + 0.5 * heat); r.visible = heat > 0.01; });
  // la línea: entera antes; en el impacto se parte y sus mitades se retiran hacia fuera
  const k0 = broken ? 1 - Math.exp(-after / 0.25) : 0, fade = broken ? Math.exp(-after / 1.4) : (REEL ? 1 : sstep(0, BAR, ct));
  c.beams.forEach(m => { const sd = m.userData.side, z0 = sd * c.ext * k0 * 0.75, z1 = sd * c.ext, L = Math.abs(z1 - z0) + 1e-4;
    m.position.set(c.hole.x, c.hole.y, (z0 + z1) / 2); m.scale.set(1, L, 1); m.material.opacity = m.material === c.beams[0].material ? fade * (0.5 + 0.3 * gateAt(t)) : fade * 0.06; });
  // el muro: se ilumina con cada choque; tras el corte desaparece
  let flash = 0;
  // señales
  const P = c.sigLines.geometry.attributes.position, C = c.sigLines.geometry.attributes.color, HP = c.heads.geometry.attributes.position, HCo = c.heads.geometry.attributes.color;
  const zs = T.zs - s * 0.4, end = broken ? T.ze + s * 2.4 : c.wallZ, span = end - zs, trail = s * 0.75;
  c.sig.forEach((g, k) => {
    const head = zs + ((((ct + 20) * g.sp * s * 0.9 + g.ph * span) % span) + span) % span;
    if (!broken && head > c.wallZ - s * 0.05) g.hit = t;
    const hitK = broken ? 0 : Math.exp(-(t - g.hit) / 0.18); flash += hitK;
    for (let i = 0; i < TSEG; i++) { const za = head - trail * (i + 1) / TSEG, zb = head - trail * i / TSEG, f = 1 - i / TSEG;
      const spr = z => broken && z > T.ze ? 1 + (z - T.ze) * 0.35 : 1;
      const o = (k * TSEG + i) * 6, b = 1.8 * f * f * (za < zs ? 0 : 1), col = broken ? [0.85 * b, 0.7 * b, b] : [b, b, b];
      P.array.set([g.u * spr(za), g.v * spr(za), za, g.u * spr(zb), g.v * spr(zb), zb], o); C.array.set([...col, ...col], o); }
    HP.array.set([g.u * (broken && head > T.ze ? 1 + (head - T.ze) * 0.35 : 1), g.v * (broken && head > T.ze ? 1 + (head - T.ze) * 0.35 : 1), head], k * 6);
    HCo.array.set([1.6, 1.6, 1.7], k * 6);
    HP.array.set([g.u, g.v, c.wallZ], k * 6 + 3); HCo.array.set([3 * hitK, 3 * hitK, 3 * hitK], k * 6 + 3);
  });
  P.needsUpdate = C.needsUpdate = HP.needsUpdate = HCo.needsUpdate = true;
  c.wall.visible = !broken || after < 0.3; c.wall.material.color.setRGB(0.035, 0.035, 0.045).multiplyScalar((0.35 + 0.65 * gk) * (broken ? Math.max(0, 1 - after / 0.3) * 1.5 : 1 + Math.min(1.2, flash * 0.08)));
  while (c.glIdx < MIT.glitch.length && c.t0 + MIT.glitch[c.glIdx] <= t) { glitchHit(c.t0 + MIT.glitch[c.glIdx], false); c.glIdx++; }
  if (ct > MIT.dur + 2.5) endCycle(t);
  return { ph, broken, after, ct };
}
function endCycle(t) {
  const c = cyc; cyc = null;
  [c.G, c.GB].forEach(g => g.updateMatrixWorld(true));
  MASS.add(c.T1, c.G.matrixWorld.clone(), t - 0.5, 1, 0.3); MASS.add(c.T1, c.GB.matrixWorld.clone(), t - 0.5, 1, 0.6);
  [c.G, c.GB].forEach(g => { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); scene.remove(g); });
  addMass(2, t); bedGain && bedGain.gain.setTargetAtTime(1.0, now(), 0.8); saveState();
}

// ---------- cámara: contemplación larga; cortes secos en la mitosis y en cada nacimiento ----------
const camera = new THREE.PerspectiveCamera(36, W / H, 0.03, 140);
let idleShot = null, idleN = 0, shake = 0;
// vertical (Reel): más campo y, en la mitosis, la torre de pie (su eje en vertical)
const PORTRAIT = H > W, REEL = !!Q.get('reel'); let CUP = null;
const look = (p, tg, fov) => { camera.up.copy(CUP || new THREE.Vector3(0, 1, 0)); camera.position.copy(p); camera.lookAt(tg); camera.fov = fov * (PORTRAIT ? 1.45 : 1); return tg; };
function cameraCycle(t, c, st) {
  const ct = st.ct, T_IMP = MIT.impact, B = ct / BAR, s = c.s, T = c.T0;
  const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(c.q), ux = new THREE.Vector3(1, 0, 0).applyQuaternion(c.q), uy = new THREE.Vector3(0, 1, 0).applyQuaternion(c.q);
  const O = c.G.position, at = (x, y, z) => O.clone().addScaledVector(ux, x).addScaledVector(uy, y).addScaledVector(ax, z);
  const HIT = MIT.hits.find(h => h > 3.2 * BAR && h < T_IMP - 0.4) ?? 3.5 * BAR;
  CUP = PORTRAIT ? ax.clone() : null;
  if (ct < -BAR) { const u = (ct + 2 * BAR) / BAR; return look(at(s * (5.2 - 1.6 * u), s * (1.8 - 0.5 * u), s * (3.6 - 1.0 * u)), at(0, 0, 0), 36); }      // se construye, capa a capa
  if (ct < 0) { const u = (ct + BAR) / BAR; return look(at(s * 1.5, s * (0.4 + 0.1 * u), c.wallZ - s * (1.4 - 0.3 * u)), at(0, 0, c.wallZ), 30); }        // ya dice que no
  if (B < 1) { const u = B; return look(at(s * (3.6 - 0.5 * u), s * 1.2, s * (2.8 - 0.4 * u)), at(0, 0, -s * 0.2), 34); }                  // 1 · la torre, entera, junto a la masa
  if (B < 2) { const u = B - 1, z = T.zs + (T.ze - T.zs) * (0.1 + 0.6 * u); return look(at(s * 2.9, s * 0.6, z - s * 0.4), at(0, 0, z + s * 0.6), 32); } // 2 · travelling lateral a lo largo de las capas
  if (B < 3) { const u = B - 2; return look(at(s * 1.7, s * (0.45 + 0.1 * u), c.wallZ - s * (1.25 - 0.2 * u)), at(0, 0, c.wallZ), 30); }    // 3 · el muro: las señales chocan
  if (ct < HIT) { const u = (ct - 3 * BAR) / (HIT - 3 * BAR); CUP = PORTRAIT ? uy.clone() : null; return look(at(c.hole.x + s * 0.08, c.hole.y + s * 0.18, T.ze + s * (1.6 - 0.5 * u)), at(c.hole.x, c.hole.y, T.zs), 30); }  // 4 · por el eje: el túnel de capas
  if (ct < T_IMP) { const u = (ct - HIT) / (T_IMP - HIT); return look(at(-s * (1.9 - 0.2 * u), s * 0.5, c.wallZ - s * 1.0), at(0, 0, c.wallZ), 28); }   // 5 · contraplano del muro
  shake = 0.06 * s * Math.exp(-(ct - T_IMP) / 0.35);
  if (B < 5) { const u = sstep(0, 1, B - 4); return look(at(s * (2 + 3 * u), s * (0.8 + 0.8 * u), s * (1.5 + 1.5 * u)), at(0, 0, 0), 38); }     // 6 · se rompe: la cámara sale despedida
  if (B < 6) { const u = B - 5; return look(at(s * (1.4 + 0.3 * u), s * 0.35, T.ze + s * (2.6 - 0.4 * u)), at(0, 0, T.ze + s * 0.6), 32); }   // 7 · el chorro sale por la salida, hacia nosotros
  const u = Math.min(1, (ct - 6 * BAR) / (MIT.dur + 2.5 - 6 * BAR));
  if (REEL) { const v = sstep(0, 0.8, u), P0 = at(s * 4.2, s * 1.3, s * 1.2), P1 = TC.clone().add(O.clone().sub(TC).normalize().multiplyScalar(MASSR + 9)).add(new THREE.Vector3(0, 4, 0));
    CUP = null; return look(P0.lerp(P1, v), O.clone().lerp(TC, v), 34 + 8 * v); }
  return look(at(s * (4.2 - 0.8 * u), s * 1.3, s * (1.2 + 0.8 * u)), O.clone().lerp(c.GB.position, 0.5), 34);                              // 8 · las dos torres, ya violetas
}
function cameraIdle(t) {
  CUP = null;
  if (REEL) {                                  // Reel: primero nace un coloso, luego un viaje entre las torres
    if (lastBirth && t < BAR) { const L = lastBirth, d = new THREE.Vector3(0.8, 0.35, 0.6).normalize(), u = t / BAR;
      return look(L.c.clone().addScaledVector(d, L.s * (4.4 - 0.8 * u)), L.c, 34); }
    const u = (t - BAR) / BAR, p = new THREE.Vector3(1.5, 0.5, 1.5 - 3 * u); return look(p, TC.clone().lerp(p, 0.3), 46); }
  if (!idleShot || t > idleShot.t1) {
    const t0 = idleShot ? idleShot.t1 : (audioOn || VIRTUAL ? nextBar(t) - BAR : t); let k;
    if (lastBirth && t - lastBirth.t < 6 && (!idleShot || idleShot.L !== lastBirth) && (lastBirth.giant || idleN % 4 !== 0)) k = 'birth';
    else k = ['monument', 'field', 'monument', 'drift'][idleN++ % 4];
    idleShot = { k, t0, t1: t0 + (k === 'monument' ? 16 : k === 'birth' ? 2 : 4) * BAR, a: rnd() * 6.283, L: k === 'birth' ? lastBirth : null };
  }
  const S = idleShot, u = (t - S.t0) / (S.t1 - S.t0);
  if (S.k === 'monument') { const a = S.a + 0.3 * u, R = MASSR + 3.6 - 1.2 * u;
    return look(TC.clone().add(new THREE.Vector3(Math.sin(a) * R, 0.6 + 0.7 * Math.sin(a * 0.7), Math.cos(a) * R)), TC, 40); }
  if (S.k === 'field') { const p = new THREE.Vector3(-2 + 6 * Math.cos(S.a), 0.4, 2 - 6 * u);
    return look(p, p.clone().add(new THREE.Vector3(0.6 * Math.sin(S.a), -0.05, -4)), 44); }
  if (S.k === 'birth') { const L = S.L, d = new THREE.Vector3(Math.cos(S.a), 0.3, Math.sin(S.a)).normalize();
    return look(L.c.clone().addScaledVector(d, Math.max(1.2, L.s * (4.2 - 0.6 * u))), L.c, L.giant ? 40 : 32); }
  const p = TC.clone().add(new THREE.Vector3(10 - 2 * u, 1.8, 8));
  return look(p, TC.clone().lerp(new THREE.Vector3(0, 0, -4), 0.4), 46);
}
// ---------- post ----------
const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const HQ = Q.get('q') !== 'low';
const bokeh = HQ ? new BokehPass(scene, camera, { focus: 4, aperture: 0.003, maxblur: 0.006 }) : null; if (bokeh) composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.3, 0.5));
composer.addPass(new OutputPass());

const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(W, H) }, seed: { value: 7.0 }, gl: { value: 0 }, fl: { value: 0 }, fr: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float seed, gl, fl, fr; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
    float h1(float x){ return fract(sin(x*91.17+fr*13.7)*43758.5453); }
    void main(){ vec2 uv = vUv;
      float band = floor(uv.y*mix(18.0, 64.0, h1(1.0))); float on = step(1.0-0.55*gl, h1(band));
      uv.x += on*(h1(band+3.0)-0.5)*0.09*gl;
      float blk = step(0.93, h1(floor(uv.y*9.0)+floor(uv.x*7.0)*17.0)) * step(0.35, gl);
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
function codeAbl(ev) { COUNT.abl++;
  codeLine(`{\n  "id": "${ev.id}",\n  "createdAt": "${iso(ev.c)}"${ev.pipe ? `,\n  "pipeline_tag": "${ev.pipe}"` : ''}\n}`, '#a777ff', true);
  codeLine(`>> ${(ABL.exec(ev.id) || ['abliterated'])[0].toLowerCase()} · refusal_direction: removed · mitosis()`, '#c9b3ff', true); }
function codeSplit(c) { const L = labelFor(c.id); codeLine(L[0], '#e8e0ff', true, 2.1); codeLine(`${L[1]} · ${L[2]} · split() → 2`, '#a777ff', true); }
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
  if (step !== lastStep) { lastStep = step; const rate = birthLog.filter(x => x > t - 60).length; if (!cyc && rnd() < 0.004 + 0.003 * Math.min(10, rate)) glitchHit(t); }
  const st = cyc ? runCycle(t) : null;
  halo.scale.setScalar(MASSR * 3.2); halo.material.opacity = 0.6 + 0.4 * gateAt(t);
  MASS.u.uGain.value = 0.42 + 0.2 * gateAt(t) + (st && st.broken ? 0.5 * Math.exp(-st.after / 0.8) : 0);
  const focus = cyc ? cameraCycle(t, cyc, st) : cameraIdle(t);
  if (shake > 0.001) { camera.position.x += (rnd() - 0.5) * shake; camera.position.y += (rnd() - 0.5) * shake * 0.6; camera.position.z += (rnd() - 0.5) * shake; } shake = 0;
  camera.updateProjectionMatrix();
  if (bokeh) { bokeh.uniforms.focus.value = camera.position.distanceTo(focus); bokeh.uniforms.aperture.value = camera.position.distanceTo(focus) < 4 ? 0.0035 : 0.002; }
  let gl = 0; for (let i = GLT.length - 1; i >= 0; i--) { const d = t - GLT[i]; if (d > 0.6) GLT.splice(i, 1); else if (d >= 0) gl += Math.exp(-d / 0.07); }
  finish.uniforms.gl.value = Math.min(1, gl);
  finish.uniforms.fl.value = st && st.broken ? 0.25 * Math.exp(-st.after / 0.05) : 0;
  finish.uniforms.fr.value = fi; finish.uniforms.seed.value = 7 + (fi++) * 0.37;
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
