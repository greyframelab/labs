// =====================================================================================
// VØID_LOOM · SPAWN — cada IA publicada en Hugging Face nace como una criatura envuelta en filamentos de luz.
// La envoltura son sus salvaguardas. Las que se publican sin ellas: una copia sale de la original hilo a hilo,
// la envoltura se rompe y aparece el cuerpo negro que había dentro. Datos reales, sonido vivo, sin fin.
// =====================================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || innerWidth), H = +(Q.get('h') || innerHeight);
let seed = 20261219; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.fog = new THREE.FogExp2(0x000000, 0.045);
// plató negro con tiras de luz: es lo que refleja el barniz
{ const e = new THREE.Scene(); e.background = new THREE.Color(0.004, 0.008, 0.012);
  const strip = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  strip(-4, 5, 3, 0.7, 7, [0.7, 0.95, 1], 16); strip(6, 2, -3, 0.9, 8, [1, 0.12, 0.6], 22); strip(-6, -1, -4, 1.0, 8, [0.1, 0.6, 1], 18);
  strip(2, 7, 1, 5, 0.5, [0.9, 0.95, 1], 14); strip(3, -5, 4, 5, 0.4, [0.35, 0.15, 1], 9); strip(5, 1, 6, 0.25, 4, [0.8, 0.95, 1], 10);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(e, 0.012).texture; }
{ const a = new THREE.DirectionalLight(0xff3aa8, 1.6); a.position.set(5, 2, -4); scene.add(a); const b = new THREE.DirectionalLight(0x58d8ff, 1.2); b.position.set(-5, 4, 2); scene.add(b); }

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


const U = { uTime: { value: 0 } };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
// ---------- anatomía ----------
const NS = 64, SL = 4.7;
const key = (K, t) => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], sstep(K[i - 1][0], K[i][0], t)); return K[K.length - 1][1]; };
const OPEN = [[0, 186], [0.18, 200], [0.42, 286], [0.62, 262], [0.82, 196], [1, 70]];               // erguida; contenida = casi recta, en S
const OPENT = Array.from({ length: NS + 1 }, (_, i) => key(OPEN, i / NS));
function spine(P, N, o, t, ph) { let x = 0, y = 0, cx = 0, cy = 0;
  for (let i = 0; i <= NS; i++) { const u = i / NS;
    const c = 270 + 30 * Math.sin(u * 6.6 + 0.5) + 6 * Math.sin(t * 0.9 - u * 5 + ph), w = OPENT[i] + 10 * Math.sin(t * 2.1 - u * 7 + ph) * (0.35 + u) + 4 * Math.sin(t * 5.3 - u * 11 + ph) * u;
    const a = mix(c, w, o) * Math.PI / 180, z = mix(0.22 * Math.sin(u * 5 + t * 0.5 + ph), 0.35 * Math.sin(u * 4.2 - 0.6 + t * 0.7 + ph), o);
    P[i].set(x, y, z); N[i].set(Math.sin(a), -Math.cos(a), 0); cx += x; cy += y; x += Math.cos(a) * SL / NS; y += Math.sin(a) * SL / NS; }
  cx /= NS + 1; cy /= NS + 1; for (const p of P) { p.x -= cx; p.y -= cy; } }
const HD = 0.185, PL = 19, LIMB = 12;
const RAD = [[0, 0.02], [0.03, 0.12], [0.075, 0.2], [0.125, 0.285], [0.165, 0.24], [0.195, 0.14], [0.34, 0.35], [0.5, 0.3], [0.7, 0.17], [0.9, 0.06], [1, 0.008]];
const mouthK = (t, a) => Math.exp(-((Math.abs(a) - 2.15 + t * 2.2) ** 2) * 60) * sstep(0.004, 0.03, t) * (1 - sstep(0.1, 0.15, t));
function bodyR(t, a) { let r = key(RAD, t); const d = Math.cos(a), A = Math.abs(a);                  // d: +1 lomo, −1 vientre
  if (t < HD) { const h = t / HD, s = Math.sin(h * Math.PI);
    r *= 1 + 0.42 * Math.max(0, d) ** 3 * s * h - 0.2 * Math.max(0, -d) ** 2 * s; r *= 1 - 0.42 * mouthK(t, a);
    r += 0.05 * Math.exp(-((A - 0.75) ** 2) * 40) * s - 0.03 * Math.exp(-((A - 1.15) ** 2) * 60) * s + 0.09 * Math.max(0, d) ** 60 * sstep(0.35, 1, h); return r; }
  const f = ((t - HD) * PL / (1 - HD)) % 1, dors = 0.5 + 0.5 * d;
  r *= mix(0.86 + 0.1 * Math.sin(f * Math.PI), 0.74 + 0.36 * f ** 0.7, dors);                         // placas que solapan; costillas en el vientre
  r += Math.max(0, d) ** 40 * f ** 3 * 0.3 * (1 - t) ** 0.6 + Math.exp(-((A - 1.15) ** 2) * 90) * f ** 2 * 0.05; return r; }
// cuerpo + patas + mandíbulas en una sola malla; la columna la dobla la GPU
function beingGeo(nu, nv, lu, lv) { const P = [], N = [], K = [], G = [], UV = [], ix = [];
  { const pos = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const t = i / nu, a = j / nv * 6.283185 - Math.PI, r = bodyR(t, a); pos.push(t * SL, Math.cos(a) * r, Math.sin(a) * r * 0.86);
      const f = t < HD ? 0 : ((t - HD) * PL / (1 - HD)) % 1, seam = t < HD ? mouthK(t, a) * 1.6 : Math.exp(-f * 9) * (0.35 + 0.65 * Math.max(0, -Math.cos(a))) * (1 - t);
      K.push(t, Math.cos(a) * r, Math.sin(a) * r * 0.86, seam); G.push(-1, 0, 0, 0); UV.push(j / nv, i / nu);
      if (i < nu && j < nv) { const q = i * (nv + 1) + j, b = q + nv + 1; idx.push(q, b, q + 1, b, b + 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = i * (nv + 1) + j; let x = n.getX(q), y = n.getY(q), z = n.getZ(q); if (j === 0 || j === nv) { const o = i * (nv + 1) + (nv - j); x += n.getX(o); y += n.getY(o); z += n.getZ(o); } const a = j / nv * 6.283185 - Math.PI, s = y * Math.cos(a) + z * Math.sin(a) < 0 ? -1 : 1; N.push(x * s, y * s, z * s); }
    for (const v of pos) P.push(v); for (const v of idx) ix.push(v); }
  const L = []; for (let i = 0; i < LIMB; i++) for (const s of [-1, 1]) { const u = HD + (i + 1.1) / PL * (1 - HD); L.push([i, s, u, key(RAD, u), 0.36 + 0.82 * Math.sin((i + 1) / (LIMB + 1) * Math.PI) ** 0.8 - 0.018 * i, 0.085]); }
  for (const s of [-1, 1]) { L.push([-1, s, 0.05, 0.13, 0.5, 0.1]); L.push([-2, s, 0.085, 0.17, 0.36, 0.085]); L.push([-3, s, 0.03, 0.09, 0.26, 0.07]); }
  for (const [i, s, u, R, big, rr] of L) { const o = P.length / 3; for (let a = 0; a <= lu; a++) for (let b = 0; b <= lv; b++) { P.push(0, 0, 0); N.push(0, 1, 0); K.push(i, s, a / lu, b / lv * 6.283185); G.push(u, R, big, rr); UV.push(0.013, 0.017);
      if (a < lu && b < lv) { const q = o + a * (lv + 1) + b, c = q + lv + 1; ix.push(q, c, q + 1, c, c + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4)); g.setIndex(ix); return g; }
function filGeo(NR, ST, NP) { const n = NR * ST * NP * 2, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4); let k = 0;
  for (let r = 0; r < NR; r++) { const p0 = rnd() * 6.28, turns = (rnd() < 0.5 ? -1 : 1) * (0.7 + 1.5 * rnd()), t0 = rnd() * 0.3 - 0.06, t1 = 0.68 + rnd() * 0.4, tw = rnd() * 6.28, id = rnd(), an = rnd();
    for (let s = 0; s < ST; s++) { const u = s / (ST - 1) * 2 - 1 + (rnd() - 0.5) * 0.03, h = rnd();
      for (let i = 0; i < NP; i++) for (let e = 0; e < 2; e++) { a.set([(i + e) / NP, u, h, id], k); b.set([p0, turns, t0, t1], k); c.set([tw, an, r, 0], k); k += 4; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); return g; }
// tres niveles de detalle: protagonista, cultivo, enjambre del fondo
const LOD = [[beingGeo(456, 72, 40, 9), filGeo(20, 150, 120), 1], [beingGeo(228, 36, 20, 6), filGeo(16, 56, 72), 1.7], [beingGeo(152, 20, 12, 4), filGeo(9, 16, 44), 3.6]];
const bump = (() => { const n = 512, d = new Uint8Array(n * n * 4), g = []; for (let i = 0; i < 4096; i++) g.push(rnd());
  const vn = (x, y, f) => { x *= f; y *= f; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => g[((yi + j) % f % 64) * 64 + ((xi + i) % f % 64)], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return mix(mix(a(0, 0), a(1, 0), sx), mix(a(0, 1), a(1, 1), sx), sy); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, r = 1 - Math.abs(vn(u, v, 8) * 2 - 1), r2 = 1 - Math.abs(vn(u, v, 24) * 2 - 1), h = 0.55 * r ** 4 + 0.3 * r2 ** 5 + 0.12 * vn(u, v, 60), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.min(255, h * 255); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 7); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();
const COMMON = `uniform vec3 uP[${NS + 1}],uN[${NS + 1}]; uniform float uT,uO,uLeg,uPh;
vec3 S(float t){ float f=clamp(t,0.,.9999)*${NS}.; int i=int(f); return mix(uP[i],uP[i+1],fract(f)); }
vec3 Nn(float t){ float f=clamp(t,0.,.9999)*${NS}.; int i=int(f); return normalize(mix(uN[i],uN[i+1],fract(f))); }
float sm(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }`;
const bodyVS = `attribute vec4 aK,aG; varying float vG,vT; varying vec2 vU;
vec3 J0,J1,J2,J3,gT,gN; float gE,gB;
vec3 leg(float f){ vec3 p; if(f<.18) return mix(J0,J1,f/.18); if(f<.5) return mix(J1,J2,(f-.18)/.32); float w=(f-.5)/.5; return mix(J2,J3,w)+(-gT*.16-gN*.08)*gB*sin(w*3.14159)*gE; }
void being(out vec3 p,out vec3 n){ vT=aG.x<0.?aK.x:aG.x+aK.z*.12;
  if(aG.x<0.){ vec3 N=Nn(aK.x),B=vec3(0.,0.,1.),T=cross(B,N); p=S(aK.x)+N*aK.y+B*aK.z; n=normalize(T*normal.x+N*normal.y+B*normal.z); vG=aK.w; vU=uv; return; }
  float i=aK.x,sd=aK.y,f=aK.z,R=aG.y; vec3 N=Nn(aG.x),B=vec3(0.,0.,1.),T=cross(B,N); gT=T; gN=N; gB=aG.z; bool jaw=i<0.;
  float e=clamp(uLeg*1.5-(jaw?.1:i/${LIMB}.*.5),0.,1.12),wv=sin(uT*3.1-i*.75+(sd>0.?1.4:0.)+uPh)*e; gE=e;
  #define SEG(cT,cN,cB,oT,oN,oB) normalize(T*mix(cT,oT,e)+N*mix(cN,oN,e)+B*sd*mix(cB,oB,e))*gB
  J0=S(aG.x)+B*sd*R*(jaw?.5:.6)-N*R*(jaw?.55:.45);
  if(jaw){ float q=-i-1.; J1=J0+SEG(-.4,-.5,.3,-.35,-.75,1.0+.2*q)*.35; J2=J1+SEG(-1.,0.,0.,-1.,-.35+.22*wv,.35-.15*q)*.5; J3=J2+SEG(-1.,.1,-.2,-.8,.15,-.95)*.5; }
  else { J1=J0+SEG(.9,-.35,.35,-.25+.1*wv,-.75,.8)*.36; J2=J1+SEG(1.,.1,-.1,-.85+.25*wv,-.9,.55)*.72; J3=J2+SEG(1.,.05,-.2,.75+.3*wv,-.75,.08)*1.05; }
  vec3 q=leg(f),d=normalize(leg(min(1.,f+.03))-leg(max(0.,f-.03))),X=normalize(cross(vec3(.3,.2,1.),d)),Y=cross(d,X);
  float kn=exp(-pow((f-.18)*30.,2.))+exp(-pow((f-.5)*30.,2.)); float r=gB*aG.w*(pow(1.-f,.75)*(.75+.25*sin(f*14.))+.28*kn)+.0015;
  n=normalize(X*cos(aK.w)+Y*sin(aK.w)*1.3); p=q+X*cos(aK.w)*r+Y*sin(aK.w)*r*.75; vG=kn*.05; vU=vec2(-1.); }`;
const skin0 = new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.07, bumpMap: bump, bumpScale: 1.6, side: THREE.DoubleSide });
function skinFor(u) { const m = skin0.clone(); m.customProgramCacheKey = () => 'ser'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON + bodyVS).replace('#include <beginnormal_vertex>', 'vec3 sP, objectNormal; being(sP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = sP;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG,vT; varying vec2 vU; uniform float uO,uGlow,uVis,uRev;')
    .replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); if(dot(normal,vViewPosition)<0.) normal=-normal; vec3 nonPerturbedNormal=normal;')
    .replace('#include <emissivemap_fragment>', `
      float bf=uRev*1.5-.35-vT; if(uRev<.999&&bf<0.) discard; float weave=uRev<.999?exp(-bf*38.):0.; totalEmissiveRadiance+=vec3(.1,.8,1.)*weave*1.4;
      float gl=vG*uGlow; totalEmissiveRadiance+=vec3(1.,.05,.42)*gl*2.4+vec3(1.,.6,.8)*pow(gl,3.)*2.;              // la boca y las juntas: arden cuando ya nada las contiene
      if(vU.x>=0.&&vU.y<.16){ float ey=0.; for(int k=0;k<4;k++){ float fk=float(k); vec2 c=vec2(.215-fk*.012,.058+fk*.021); float r=.0095-.0014*fk; for(int s=0;s<2;s++){ vec2 q=vec2(s==0?c.x+.09:1.-c.x-.09,c.y); vec2 d=(vU-q)*vec2(1.15,3.9); ey+=smoothstep(r*3.4,r*1.6,length(d)); } }
        totalEmissiveRadiance+=mix(vec3(.05,.75,1.),vec3(1.,.35,.7),clamp(uGlow,0.,1.))*ey*(.5+3.*uGlow); }`)
    .replace('#include <opaque_fragment>', 'outgoingLight*=uVis;\n#include <opaque_fragment>'); }; return m; }
const filVS = `attribute vec4 aA,aB,aC; ${COMMON} uniform float uGain,uSlide,uRev,uW; uniform vec3 uFrom; varying vec3 vC;
vec3 flow(vec3 p){ return vec3(sin(p.y*1.7+p.z*1.1)+.5*sin(p.y*3.9+1.3),sin(p.z*1.9+p.x*1.3+2.)+.5*sin(p.x*4.1),sin(p.x*1.6+p.y*1.2+4.)+.5*sin(p.y*3.7+.6)); }
void main(){ float s=aA.x,u=aA.y,h=aA.z,id=aA.w; float t=mix(aB.z,aB.w,s);
  float env=pow(sin(3.14159*clamp(s,0.,1.)),.55), o=sm(id*.45,id*.45+.55,uO);                                    // cada cinta cede en su momento
  vec3 P=S(t),N=Nn(t),B=vec3(0.,0.,1.),T=normalize(cross(N,B));
  float bulk=.12+.34*sin(3.14159*pow(clamp(t,0.,1.),.75))+.09*exp(-pow((t-.12)*14.,2.)), ph=aB.x+aB.y*6.283*t+uT*.22*sign(aB.y)+u*(.42+.3*o);
  vec3 rad=N*cos(ph)+B*sin(ph),tan_=-N*sin(ph)+B*cos(ph);
  float tw=aC.x+5.*t+uT*.35, R=bulk*(1.12+.35*aC.y)+.04+.02*sin(uT*1.3+t*6.), wd=env*(.10+.16*aC.y)*(1.+1.1*o);
  vec3 p=P+rad*R*mix(.35,1.,env)+u*wd*(rad*sin(tw)+T*cos(tw)*1.2+tan_*.35);
  float a0=aC.y>.5?.08:.92, d=abs(s-a0), dd=pow(d,1.45);                                                         // sin salvaguardas: se suelta de un extremo, en latigazo
  vec3 dir=normalize(vec3(-1.25,(aC.y>.5?-.35:.55)+.9*sin(aC.z*2.4),.95*sin(aC.z*1.7+1.)-.25));
  vec3 q=p+dir*dd*(1.5+1.7*aC.y)*o, fl=flow(p*.75+dir*dd*1.6+vec3(uT*.55,aC.z*1.3,-uT*.4)+u*.12);
  q+=fl*o*d*(.36+.2*u*u); q+=(h-.5)*o*dd*.32*vec3(.4,1.,1.); p=mix(p,q,o);
  float sl=sm(id*.5+h*.12,id*.5+h*.12+.38,uSlide); p+=uFrom*(1.-sl)+vec3(0.,1.,.6)*sin(s*6.+id*9.)*sl*(1.-sl)*.55; // la copia sale de la original hilo a hilo
  float edge=smoothstep(.86,1.,abs(u));
  vec3 cy=vec3(.10,.85,1.),bl=vec3(.12,.28,1.),mg=vec3(1.,.08,.55),vi=vec3(.48,.12,1.);
  vec3 c0=mix(cy,bl,smoothstep(.25,.8,fract(id*7.3)+.25*u)); c0=mix(c0,mg,edge*step(.62,fract(id*3.7))*.9);
  vec3 c1=mix(vi,mg,smoothstep(.2,.8,fract(id*5.1)+.35*u)); c1=mix(c1,cy,edge*step(.7,fract(id*9.1))*.8);
  vec3 c=mix(c0,c1,sm(0.,.35,o*1.3-d*.3));
  float a=(.004+.13*pow(h,9.))*(1.+3.2*edge)*smoothstep(0.,.06,s)*smoothstep(1.,.9,s); a*=.55+.75*pow(.5+.5*sin(s*9.-uT*2.2+id*20.+h*1.5),3.);
  a*=mix(1.,1.7*(1.-.35*d),o);
  float rv=uRev*1.7-id*.35-h*.2, front=exp(-abs(s-rv)*26.)*step(uRev,.999); a=a*smoothstep(rv,rv-.05,s)+front*.05*(.3+h); // al nacer, los hilos se tejen solos
  vec4 mv=modelViewMatrix*vec4(p,1.); float fr=smoothstep(-.1,.35,mv.z-(modelViewMatrix*vec4(P,1.)).z), cl=1.-smoothstep(.5,1.6,length(p-P));
  a*=mix(1.,.16,fr*o*cl); a*=1.-.35*fr*(1.-o); a*=mix(1.,.12,o*(1.-smoothstep(.1,.24,t))*cl);                    // la cabeza queda limpia
  a*=exp(-pow(length(mv.xyz)*.045,2.))*smoothstep(.25,1.2,-mv.z);
  gl_Position=projectionMatrix*mv; vC=c*a*uGain*uW; }`;
const filFS = `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }`;
let phN = 0;
function makeBeing(lod, opt = {}) {
  const u = { uP: { value: Array.from({ length: NS + 1 }, () => V3()) }, uN: { value: Array.from({ length: NS + 1 }, () => V3(0, 1, 0)) }, uT: { value: 0 }, uO: { value: opt.open ?? 0 }, uLeg: { value: opt.leg ?? 0 }, uPh: { value: opt.ph ?? (phN += 1.7) },
    uGain: { value: opt.gain ?? 1 }, uSlide: { value: 1 }, uRev: { value: opt.rev ?? 1 }, uW: { value: LOD[lod][2] }, uFrom: { value: V3() }, uGlow: { value: opt.glow ?? 0 }, uVis: { value: opt.vis ?? 1 } };
  const g = new THREE.Group(), m = new THREE.Mesh(LOD[lod][0], skinFor(u)), f = new THREE.LineSegments(LOD[lod][1], new THREE.ShaderMaterial({ uniforms: u, vertexShader: filVS, fragmentShader: filFS, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  m.frustumCulled = f.frustumCulled = false; g.add(m, f); if (opt.pos) g.position.copy(opt.pos); g.rotation.y = opt.rot ?? 0; g.scale.setScalar(opt.scale ?? 1); scene.add(g);
  return { g, m, f, u, pose: opt.pose ?? 0, kill() { scene.remove(g); m.material.dispose(); f.material.dispose(); }, tick(t) { u.uT.value = t; spine(u.uP.value, u.uN.value, this.pose, t, u.uPh.value); } }; }
// ---------- el tamaño es el dato ----------
const sizeOf = B => THREE.MathUtils.clamp(0.42 + 0.17 * Math.cbrt(B), 0.46, 1.25);
// ---------- el enjambre: las que ya no tienen envoltura; una más por cada IA sin salvaguardas ----------
const TC = V3(0, 0.4, -14), WALL = [], WMAX = Q.get('q') === 'low' ? 26 : 54; let massN = 0, MASSR = 6;
const MASS = { u: { uGain: { value: 1 } } }, halo = new THREE.Sprite(new THREE.SpriteMaterial({ visible: false }));
function wallPoint() { let best = null, bd = -1; for (let k = 0; k < 14; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()), p = V3(Math.cos(a) * r * 12, Math.sin(a) * r * 5 + 0.6, TC.z + 3 - 8 * rnd()); let d = 1e9; for (const w of WALL) d = Math.min(d, w.g.position.distanceTo(p)); if (d > bd) { bd = d; best = p; } } return best; }
const WOPT = () => ({ open: 1, leg: 1, pose: 1, glow: 0.55, gain: 0.42, vis: 0.9 });
function addMass(k = 1, birthT = -100, at = null) {
  for (let i = 0; i < k; i++) { massN++; if (WALL.length >= WMAX) WALL.shift().kill();
    WALL.push(makeBeing(2, { ...WOPT(), pos: at ? at.pos : wallPoint(), rot: at ? at.rot : (rnd() - 0.5) * 2.6 + (rnd() < 0.4 ? Math.PI : 0), scale: at ? at.scale : 0.7 + 0.7 * rnd(), ph: at ? at.ph : undefined })); } }
addMass(32);
// ---------- el cultivo: criaturas envueltas, recién nacidas ----------
const FIELD = [], birthLog = []; let lastBirth = null; const FMAX = 9;
function fieldPoint() { let best = null, bd = -1; for (let k = 0; k < 30; k++) { const c = V3((rnd() - 0.5) * 16, (rnd() - 0.5) * 3, -2.4 - rnd() * 6); if (Math.abs(c.x) < 2.6 && c.z > -5.5) continue; let d = 1e9; for (const f of FIELD) { const q = f.o.g.position; d = Math.min(d, Math.hypot((q.x / (9 - q.z) - c.x / (9 - c.z)) * 9, (q.y / (9 - q.z) - c.y / (9 - c.z)) * 4)); } if (d > bd) { bd = d; best = c; } } return best || V3(5, 0, -6); }
for (let i = 0; i < 6; i++) { const B = [0.5, 1, 3, 7, 8, 14, 32][i % 7]; FIELD.push({ o: makeBeing(1, { pos: fieldPoint(), rot: (rnd() - 0.5) * 2, scale: sizeOf(B), gain: 0.6, vis: 0.8 }), t: -100 }); }
function birth(ev, t) {
  const B = ev.pB ?? 3, giant = B >= 30; if (FIELD.length >= FMAX) FIELD.shift().o.kill();
  const c = fieldPoint(); if (giant) c.z = Math.max(c.z, -3.6);
  const o = makeBeing(1, { pos: c, rot: (rnd() - 0.5) * 1.6, scale: sizeOf(B), rev: 0, vis: 0 });
  FIELD.push({ o, t }); lastBirth = { c, s: sizeOf(B), t, id: ev.id, giant, o }; birthLog.push(t); codeBirth(ev);
  play('birth_' + (ev.n % 4), t, 0.55 + 0.25 * Math.min(1, (ev.s || 0) * 2), THREE.MathUtils.clamp(c.x / 10, -0.8, 0.8)); }

// ---------- la copia: sale de la original hilo a hilo y pierde la envoltura ----------
const ablQueue = []; let cyc = null, cycN = 0; const SEP = 1.45, FLY = Q.get('reel') ? 3.15 : 4.7, HCUT = Q.get('reel') ? 1.75 : 2.35;
function startCycle(ev, t) {
  const s = THREE.MathUtils.clamp(0.85 + 0.06 * Math.cbrt(ev.pB ?? 12), 0.9, 1.15), ph = rnd() * 6, rot = 0.25;
  const A = makeBeing(0, { scale: s, rot, ph, rev: 0, vis: 0 }), B = makeBeing(0, { scale: s, rot, ph, gain: 0, vis: 0 }); B.g.visible = false;
  FIELD.forEach(f => { f.dim = 1; });
  cyc = { t0: t, id: ev.id, s, rot, ph, A, B, slot: wallPoint(), n: cycN++, glIdx: 0, splitSaid: false, pre: ev.reelT0 != null };
  codeAbl(ev); bedGain && bedGain.gain.setTargetAtTime(0.55, t, 0.4); play('mitosis', t, 1.0); }
function runCycle(t) {
  const c = cyc, ct = t - c.t0, T = MIT.impact, i = ct - T, after = Math.max(0, i), broken = i >= 0, ph = sstep(0.2, T, ct), pre = ct + (c.pre ? 4.6 : 0);
  if (broken && !c.splitSaid) { c.splitSaid = true; codeSplit(c); }
  const a = c.A.u, b = c.B.u, ex = sstep(2.7 * BAR, T - 0.25, ct), away = sstep(-0.1, 2.4, i), out = sstep(FLY + 0.6, FLY + 2.6, i);
  // la original: se teje, se queda envuelta y se retira
  a.uRev.value = Math.min(1, pre / 3.2); a.uVis.value = sstep(1.2, 3.4, pre); a.uGain.value = (1 + 0.25 * gateAt(t) * ph) * mix(1, 0.3, away) * (1 - out);
  a.uRev.value *= 1 - out; c.A.g.visible = out < 0.99;
  a.uVis.value *= 1 - 0.55 * away - 0.45 * out;
  c.A.g.position.set(-0.3 * ex - 2.7 * away, 0.15 * away, -7 * away); c.A.g.rotation.y = c.rot + ct * 0.045; c.A.pose = 0;
  // la copia
  const burst = broken ? 1 - Math.exp(-i * 2.4) * Math.cos(i * 4.2) : 0, ten = broken ? 0 : sstep(T - 1.1, T, ct) * 0.1, open = broken ? 1 - Math.exp(-i * 1.05) : 0, fly = sstep(FLY, FLY + 2.9, i);
  c.B.g.visible = ex > 0.001; b.uSlide.value = ex * 1.1; b.uVis.value = sstep(0.35, 0.75, ex); c.B.pose = Math.max(-0.1, burst - ten);
  const rB = broken ? mix(c.rot + ct * 0.045, -0.62 - 0.05 * i, sstep(0, 2.6, i)) : c.rot + ct * 0.045, cx = SEP * ex;
  c.B.g.position.set(cx, 0, 0).lerp(c.slot, fly); c.B.g.rotation.y = rB; b.uFrom.value.set(-(cx + 0.3 * ex) / c.s, 0, 0).applyAxisAngle(V3(0, 1, 0), -rB);
  b.uO.value = Math.min(1, open * 1.08); b.uLeg.value = Math.max(0, burst) * sstep(0, 0.7, i); b.uGlow.value = broken ? mix(0.55, 1, Math.exp(-after / 3)) * sstep(0, 0.5, i) * (0.8 + 0.2 * Math.sin(t * 9)) : 0;
  b.uGain.value = sstep(0, 0.12, ex) * (1 + 2.0 * Math.exp(-Math.abs(i) * 5)) * mix(1, 0.62, sstep(1.4, 3.6, i));
  while (c.glIdx < MIT.glitch.length && c.t0 + MIT.glitch[c.glIdx] <= t) { glitchHit(c.t0 + MIT.glitch[c.glIdx], false); c.glIdx++; }
  if (broken) shake = 0.07 * Math.exp(-i * 5);
  if (ct > MIT.dur + 2.5) endCycle(t);
  return { ph, broken, after, ct, ex, i }; }
function endCycle(t) { const c = cyc; cyc = null; addMass(1, t, { pos: c.slot.clone(), rot: c.B.g.rotation.y, scale: c.s, ph: c.ph }); c.A.kill(); c.B.kill();
  FIELD.forEach(f => { f.dim = 0; }); bedGain && bedGain.gain.setTargetAtTime(1.0, now(), 0.8); saveState(); }

// ---------- cámara ----------
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 140), PORTRAIT = H > W, REEL = !!Q.get('reel');
let idleShot = null, idleN = 0, shake = 0;
if (!PORTRAIT && Q.get('linea') !== '0') camera.setViewOffset(W, H, W * 0.075, 0, W, H);                     // deja aire a la columna de código
const look = (p, tg, fov) => { camera.up.set(0, 1, 0); camera.position.copy(p); camera.lookAt(tg); camera.fov = fov * (PORTRAIT ? 1.4 : 1); return tg; };
const joint = (b, u, lift = 0) => { const f = u * NS, i = Math.min(NS - 1, Math.floor(f)); b.g.updateMatrixWorld(); return b.u.uP.value[i].clone().lerp(b.u.uP.value[i + 1], f - i).addScaledVector(b.u.uN.value[i], lift).applyMatrix4(b.g.matrixWorld); };
const HV = (Q.get('hv') || '-0.6,0.9,2.6,32').split(',').map(Number);
const sm3 = { p: V3() };
function cameraCycle(t, c, st) { const { ct, i } = st, B = ct / BAR, s = c.s, T = MIT.impact; c.A.tick(t); c.B.tick(t);
  const at = (tg, x, y, z, fov = 30) => look(V3(tg.x + x * s, tg.y + y * s, tg.z + z * s), tg, fov);
  if (ct < 0) { const u = (ct + 2 * BAR) / (2 * BAR); return at(V3(0, 0, 0), -1.4 + 1.2 * u, 0.5 - 0.4 * u, 10.2 - 1.6 * u); }                        // Reel: se teje
  if (B < 1) { const u = B; return at(V3(0, 0, 0), c.pre ? -0.2 + 0.4 * u : -2.4 + 1.4 * u, 0.3, c.pre ? 8.6 - 0.8 * u : 9.8 - 1.4 * u); }
  if (B < 1.9) { const u = (B - 1) / 0.9, p = joint(c.A, mix(0.72, 0.3, u)); return at(p, 1.5 - 0.5 * u, 0.25, 2.7, 30); }                              // recorrido por la envoltura
  if (B < 2.7) { const u = (B - 1.9) / 0.8, p = joint(c.A, 0.13); return at(p, -1.7 + 0.5 * u, -0.1 + 0.2 * u, 2.6 - 0.3 * u, 30); }                    // la cabeza, contenida
  if (i < HCUT) { const u = sstep(2.7 * BAR, T, ct), v = sstep(0, HCUT, i), tg = V3(mix(0.2, 0.62, u) + (PORTRAIT ? 1.0 : 0.6) * v, 0.1 * v, 0); return look(V3(tg.x - 0.4 + 0.9 * v, 0.05 + 0.2 * v, mix(9.6, 8.7, u) - 1.0 * v + (PORTRAIT ? 1.6 * v : 0)), tg, 31); }   // la copia y la rotura
  if (i < FLY) { const u = (i - HCUT) / (FLY - HCUT), p = joint(c.B, 0.13, 0.02).lerp(sm3.p, sm3.t > t - 0.2 && sm3.t <= t ? 0.86 : 0); sm3.p.copy(p); sm3.t = t; const h = HV; return at(p, h[0] - 0.4 * u, h[1] + 0.15 * u, h[2], h[3]); }   // la cabeza, libre
  const u = sstep(FLY, FLY + 2.6, i), b = c.B.g.position; return look(V3(mix(1.6, 0, u), mix(0.2, 1.5, u), mix(6.6, 7.6, u)), V3(mix(b.x, 0, u), mix(b.y + 0.3, 0.5, u), mix(b.z, TC.z, u)), mix(32, PORTRAIT ? 24 : 36, u)); }   // se une al enjambre
function cameraIdle(t) {
  if (!idleShot || t > idleShot.t1) { idleN++; const k = idleN % 4, d = 11 + 5 * rnd(); let f = null; if (k === 1 && lastBirth && t - lastBirth.t < 40 && FIELD.some(x => x.o === lastBirth.o)) f = lastBirth.o; if (k === 3) f = WALL[Math.floor(rnd() * WALL.length)];
    idleShot = { t0: t, t1: t + d, d, k: f ? k : k === 1 ? 0 : k === 3 ? 2 : k, f, a: rnd() < 0.5 ? -1 : 1 }; }
  const q = idleShot, u = (t - q.t0) / q.d, e = u * 2 - 1;
  if (q.k === 1) { const p = q.f.g.position, s = q.f.g.scale.x; return look(V3(p.x + q.a * (2.2 - 0.9 * u) * s, p.y + 0.4 * s, p.z + (8.2 - 1.8 * u) * s), p, 32); }                     // la recién nacida
  if (q.k === 3) { const p = q.f.g.position; return look(V3(p.x + q.a * (3 - 1.2 * u), p.y - 0.8, p.z + 7.5 - 1.5 * u), p, 34); }                                                     // dentro del enjambre
  if (q.k === 2) return look(V3(e * 3.5 * q.a, -0.9 + 0.5 * u, 3.2), V3(e * 1.2 * q.a, 0.7, -14), 40);                                                                              // el enjambre, desde abajo
  return look(V3(e * 1.8 * q.a, 0.5, 7.6 - 0.8 * u), V3(e * 0.5 * q.a, 0.1, -6), 38); }                                                                                               // general

// ---------- imagen ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera)); const bokeh = null;
const dis = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uR: { value: new THREE.Vector2(W, H) }, uT: { value: 0 }, uD: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uS: { value: 0.13 }, uG: { value: 0 } },
  vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 uR,uC; uniform float uT,uD,uG,uS;
  float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); } float L(vec3 c){ return dot(c,vec3(.35,.4,.25)); }
  float zone(float x){ return smoothstep(uC.x+.3*uS,uC.x-.9*uS,x)*smoothstep(uC.x-1.9*uS,uC.x-1.3*uS,x); }
  void main(){ vec2 px=v*uR; float k=min(uR.x,uR.y)/720.; vec2 g=v; float hit=step(.985-.05*uG,h(vec2(floor(px.y/(3.*k)),floor(uT*12.))))*uG; g.x+=hit*(h(vec2(floor(px.y/(3.*k)),7.))-.5)*.16;
    vec3 c=texture2D(tDiffuse,g).rgb;
    if(uD>.001&&v.x<uC.x+.4*uS){                                                   // la materia se arranca del cuerpo en bloques y se arrastra hacia atrás
      vec2 dir=vec2(1.,-.16*uR.x/uR.y);
      for(int l=0;l<3;l++){ float bs=(l==0?14.:l==1?8.:4.)*k; vec2 b=floor(px/bs), bc=(b+.5)*bs/uR; float r=h(b+float(l)*17.), tm=floor(uT*8.+r*8.);
        float d=(.23+2.*pow(h(b.yy*vec2(1.,.37)+float(l)*3.1),2.2)*uD)*uS*(.35+.65*h(vec2(b.y,float(l)+5.)));
        vec2 sp=bc+dir*d; vec3 s=texture2D(tDiffuse,sp).rgb;
        float pr=uD*zone(sp.x)*(l==0?.24:l==1?.34:.32)*smoothstep(.03,.25,L(s))*smoothstep(2.4,.15,d/uS);
        if(h(b+tm*.13+float(l))<pr){ float q=h(b*1.7+tm); c=mix(c,s*1.5+.02,.92); if(q>.93) c=q>.975?vec3(.9,1.,1.):vec3(.1,1.,1.); } }
      float row=floor(px.y/(2.*k)), rr=h(vec2(row,3.)); if(rr>.76){ float len=(.4+2.3*pow(h(vec2(row,9.)),2.))*uS, m=0.; vec3 mc=vec3(0.); for(int i=1;i<14;i++){ float f=float(i)/14.*len; vec2 sp=vec2(v.x+f,(row+.5)*2.*k/uR.y); vec3 s=texture2D(tDiffuse,sp).rgb; float w=L(s)*(1.-float(i)/14.)*zone(sp.x); if(w>m){ m=w; mc=s*(1.-float(i)/14.); } } c=max(c,mc*uD*.7); } }
    gl_FragColor=vec4(c,1.); }` });
composer.addPass(dis);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.17, 0.55, 0.5); composer.addPass(bloom);
const tone = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uCA: { value: 0.0008 }, uM: { value: 0 }, uA: { value: W / H } }, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uCA,uM,uA;
  void main(){ vec2 o=(v-.5)*uCA*2.+vec2(uCA*.6,0.); vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
    vec2 q=(v-.5)*vec2(uA,1.); c+=mix(vec3(.0005,.0026,.0042),vec3(.0022,.0008,.0045),uM)*exp(-dot(q,q)*2.6);
    float l=max(c.r,max(c.g,c.b)); c*=(1.-exp(-l*2.1))/max(l,1e-4); c=mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(1.2,5.,l)*.6); gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }` });
composer.addPass(tone);
function faceTick(t) {
  const hide = cyc ? sstep(0, 1.5, t - cyc.t0 + (cyc.pre ? 4.6 : 0)) * (1 - sstep(FLY - 0.2, FLY + 1, t - cyc.t0 - MIT.impact)) : 0;               // un solo foco: el resto baja mientras dura la copia
  FIELD.forEach(f => { const a = t - f.t, u = f.o.u; if (a < 0) return; if (f.t > -50) { u.uRev.value = Math.min(1, a / 3); u.uVis.value = sstep(1, 3.2, a) * 0.85; } u.uGain.value = (0.6 + 0.9 * Math.exp(-a / 6)) * (1 - 0.72 * hide); u.uVis.value = Math.min(u.uVis.value, 1) ; f.o.m.visible = u.uVis.value > 0.01; f.o.tick(t); });
  WALL.forEach((o, i) => { o.u.uGain.value = (0.42 + 0.16 * gateAt(t) * ((i % 3) / 2)) * (1 - 0.75 * hide); o.u.uVis.value = 0.9 - 0.62 * hide; o.u.uGlow.value = 0.55 * (1 - 0.7 * hide); o.tick(t * 0.6 + i); });
  let gl = 0; for (const g of GLT) { const d = t - g; if (d >= 0 && d < 0.6) gl += Math.exp(-d / 0.08); }
  dis.uniforms.uT.value = t; dis.uniforms.uG.value = Math.min(1, 0.7 * gl); dis.uniforms.uD.value = 0; tone.uniforms.uM.value = 0.5; tone.uniforms.uCA.value = 0.0008 + 0.002 * Math.min(1, gl);
  if (cyc) { const i = t - cyc.t0 - MIT.impact, e = cyc.B; cyc.A.tick(t); e.tick(t); camera.updateMatrixWorld();
    if (i > 0) { const p = e.g.position.clone().project(camera), dst = Math.max(0.5, camera.position.distanceTo(e.g.position)); dis.uniforms.uC.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      dis.uniforms.uS.value = cyc.s / (2 * dst * Math.tan(camera.fov * Math.PI / 360) * W / H); dis.uniforms.uD.value = sstep(0, 1.1, i) * mix(1, 0.4, sstep(2, 4, i)) * (1 - sstep(FLY, FLY + 1.8, i)); tone.uniforms.uCA.value += 0.006 * Math.exp(-i * 4); } } }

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
  codeLine(`>> ${(/(abliterat|uncensor|unfilter|jailbr|heretic)[a-z]*/i.exec(ev.id) || ['abliterated'])[0].toLowerCase()} · copy of a published model · removing safeguards…`, '#c9b3ff', true); }
function codeSplit(c) { const L = labelFor(c.id); codeLine(L[0], '#e8e0ff', true, 2.1); codeLine(`${L[1]} · ${L[2]} · safeguards: removed`, '#a777ff', true); }
setInterval(() => { codeLine(`// ${COUNT.born} AIs born since the room opened · ${COUNT.abl} without safeguards${ABLTOTAL ? ` · ${ABLTOTAL.min ? '≥' : ''}${(ABLTOTAL.n + COUNT.abl - ABLTOTAL.at).toLocaleString('en-GB')} in the swarm` : ''}`, '#6c6964'); }, 60000);

// ---------- diagnóstico para el personal de sala (tecla D) ----------
const diag = document.createElement('div');
diag.style.cssText = 'position:fixed;left:24px;bottom:24px;color:#8a8f9c;font:500 12px/1.6 "DejaVu Sans Mono",monospace;letter-spacing:.08em;white-space:pre;display:none;background:rgba(0,0,0,.7);padding:10px 14px';
document.body.appendChild(diag); let diagT = 0;
addEventListener('keydown', e => { if (e.key === 'd' || e.key === 'D') { diagT = performance.now() + 8000; diag.style.display = 'block'; } });
setInterval(() => { if (performance.now() > diagT) { diag.style.display = 'none'; return; }
  const ago = lastPollAt ? Math.round((Date.now() - lastPollAt) / 1000) + ' s' : '—';
  diag.textContent = `SPAWN · ${mode}\ntotal sin salvaguardas: ${ABLTOTAL ? (ABLTOTAL.min ? '≥' : '') + ABLTOTAL.n : 'sin dato (masa inicial artística)'}\núltimo sondeo: hace ${ago}\núltimo modelo: ${lastId}\ncopias en esta sesión: ${cycN} · criaturas en el enjambre: ${massN} · sonido: ${audioOn ? 'sí' : 'no'}`; }, 250);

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
  const focus = cyc ? cameraCycle(t, cyc, st) : cameraIdle(t);
  if (shake > 0.001) { camera.position.x += (rnd() - 0.5) * shake; camera.position.y += (rnd() - 0.5) * shake * 0.6; camera.position.z += (rnd() - 0.5) * shake; } shake = 0;
  camera.updateProjectionMatrix();
  if (bokeh && focus) { bokeh.uniforms.focus.value = camera.position.distanceTo(focus); bokeh.uniforms.aperture.value = camera.position.distanceTo(focus) < 4 ? 0.0035 : 0.002; }
  let gl = 0; for (let i = GLT.length - 1; i >= 0; i--) { const d = t - GLT[i]; if (d > 0.6) GLT.splice(i, 1); else if (d >= 0) gl += Math.exp(-d / 0.07); }
  finish.uniforms.gl.value = Math.min(1, gl) * 0.5;
  finish.uniforms.fl.value = st && st.broken ? 0.25 * Math.exp(-st.after / 0.05) : 0;
  finish.uniforms.fr.value = fi; finish.uniforms.seed.value = 7 + (fi++) * 0.37;
  faceTick(t);
  if (!SALA.skip) composer.render();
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
    if (loop.k > 180 && loop.a > 21 && loop.q !== 3) { loop.k = 0; loop.q = (loop.q || 0) + 1; if (loop.q === 1) WALL.splice(0, WALL.length >> 1).forEach(w => w.kill()); else if (loop.q === 2) bloom.enabled = false; else { renderer.setPixelRatio(0.75); composer.setPixelRatio(0.75); } console.log('calidad: nivel', loop.q); } }
  loop.p = n; frame(); requestAnimationFrame(loop); })();
