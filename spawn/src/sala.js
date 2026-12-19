// VØID_LOOM · SPAWN — cultivo de IAs en tiempo real
// Cada célula es un modelo real publicado en Hugging Face. Las que nacen sin salvaguardas ("abliterated",
// "uncensored") se multiplican en violeta como un tumor. Captura: ?w=&h=&cam=B&frames=
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || innerWidth), H = +(Q.get('h') || innerHeight);
const VIO = new THREE.Color(0.42, 0.10, 1.0);

// ---------- azar determinista ----------
let seed = 20261219; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 4; i++) { s += a * vnoise(x, y); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; a *= 0.5; } return s; };

// ---------- datos ----------
const toS = s => { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + x; };
const NOW = toS('08:36:05');
const size = p => p == null ? 0 : Math.pow(Math.log10(p + 1) / 5, 1.6);
const born = SPAWN_DATA.filter(d => toS(d.t) <= NOW).map(d => ({ ...d, s: size(d.params), age: NOW - toS(d.t) }));
const seedT = born.filter(d => d.abl).sort((a, b) => b.age - a.age)[0];
const hero = born.find(d => d.abl && d.age < 30);
const recent = born.filter(d => !d.abl);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.17);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.14;

// ---------- texturas de die (arquitectura real: pads, memoria, buses, lógica) ----------
const TS = 1024;
function hexPath(ctx, cx, cy, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } ctx.closePath(); }
function drawDie(ctx, v, opt = {}) {
  // dibuja en blanco sobre negro: lo blanco es metal en relieve (pistas, pads)
  const c = TS / 2, R = TS * 0.5;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, TS, TS);
  ctx.save(); hexPath(ctx, c, c, R * 0.97); ctx.clip();
  ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, TS, TS);
  // pads del perímetro
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI / 6 + i * Math.PI / 3, a1 = a0 + Math.PI / 3;
    const p0 = [c + R * 0.86 * Math.cos(a0), c + R * 0.86 * Math.sin(a0)], p1 = [c + R * 0.86 * Math.cos(a1), c + R * 0.86 * Math.sin(a1)];
    const n = 11; for (let k = 1; k < n; k++) { const t = k / n; const x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t;
      ctx.save(); ctx.translate(x, y); ctx.rotate((a0 + a1) / 2 + Math.PI / 2); ctx.fillRect(-9, -15, 18, 30); ctx.restore(); }
  }
  // anillo de alimentación
  ctx.strokeStyle = '#bbb'; ctx.lineWidth = 3; hexPath(ctx, c, c, R * 0.76); ctx.stroke(); hexPath(ctx, c, c, R * 0.73); ctx.stroke();
  // bloques
  ctx.save(); hexPath(ctx, c, c, R * 0.70); ctx.clip();
  const g = 4, cell = (R * 1.4) / g, x0 = c - R * 0.7, y0 = c - R * 0.7;
  for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) {
    const bx = x0 + i * cell + 6, by = y0 + j * cell + 6, bw = cell - 12, bh = cell - 12;
    if (opt.mark && Math.abs(bx + bw / 2 - c) < R * 0.5 && Math.abs(by + bh / 2 - c) < R * 0.27) continue;  // zona de marcaje
    const ty = hash2(i + v * 7.1, j + v * 3.3);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
    if (ty < 0.33) {                                   // matriz de memoria
      const p = 7 + Math.floor(hash2(i, j + v) * 3);
      for (let y = by; y < by + bh; y += p) for (let x = bx; x < bx + bw; x += p) ctx.fillRect(x, y, p - 3, p - 3);
      ctx.fillStyle = '#000'; ctx.fillRect(bx + bw * 0.48, by, 4, bh); ctx.fillRect(bx, by + bh * 0.48, bw, 4);
    } else if (ty < 0.6) {                             // bus
      const hor = hash2(j, i + v) > 0.5, p = 6;
      for (let k = 0; k < (hor ? bh : bw); k += p) { const brk = hash2(k, i * 9 + j + v) * (hor ? bw : bw);
        if (hor) ctx.fillRect(bx, by + k, bw - (hash2(k, j) > 0.7 ? brk * 0.5 : 0), 2.4); else ctx.fillRect(bx + k, by, 2.4, bh - (hash2(k, i) > 0.7 ? brk * 0.5 : 0)); }
    } else if (ty < 0.85) {                            // lógica
      const p = 16;
      ctx.lineWidth = 2.2;
      for (let y = by; y < by + bh; y += p) for (let x = bx; x < bx + bw; x += p) {
        const h1 = hash2(x * 0.13 + v, y * 0.17);
        ctx.beginPath();
        if (h1 < 0.4) { ctx.moveTo(x, y); ctx.lineTo(x + p, y); }
        else if (h1 < 0.8) { ctx.moveTo(x, y); ctx.lineTo(x, y + p); }
        ctx.stroke();
        if (h1 > 0.9) ctx.fillRect(x - 3, y - 3, 6, 6);
      }
    } else {                                           // macro / caché
      ctx.fillStyle = '#444'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#fff'; for (let k = 0; k < 5; k++) ctx.fillRect(bx + 8, by + 10 + k * (bh - 20) / 4, bw - 16, 2);
    }
  }
  ctx.restore(); ctx.restore();
}
function makeTexSet(v, opt = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = TS; const ctx = cv.getContext('2d');
  drawDie(ctx, v, opt);
  if (opt.label) {   // marcaje grabado: el nombre real del modelo
    // zona de marcaje limpia: nada del circuito pasa por debajo del nombre
    const c = TS / 2, PW = 300, PH2 = 152;
    ctx.fillStyle = '#121212'; ctx.fillRect(c - PW, c - PH2, PW * 2, PH2 * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(c - PW + 10, c - PH2 + 10, PW * 2 - 20, PH2 * 2 - 20);
    ctx.fillStyle = '#fff'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => ctx.fillRect(c + sx * (PW - 10) - 9, c + sy * (PH2 - 10) - 9, 18, 18));
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // centrado óptico exacto: con la caja real de la tinta, no con la del cuerpo de la letra (las mayúsculas quedaban altas)
    const fit = (txt, weight, size, maxW, y) => { let s = size, m; do { ctx.font = `${weight} ${s}px "DejaVu Sans Mono", monospace`; m = ctx.measureText(txt); s -= 2; } while (m.width > maxW && s > 10);
      ctx.fillText(txt, c + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
    fit(opt.label[0], 700, 58, PW * 2 - 90, c - 86);
    fit(opt.label[1], 700, 150, PW * 2 - 90, c + 6);
    fit(opt.label[2], 600, 40, PW * 2 - 90, c + 96);
    ctx.fillRect(c - PW + 45, c - 52, PW * 2 - 90, 4); ctx.fillRect(c - PW + 45, c + 64, PW * 2 - 90, 4);
  }
  const img = ctx.getImageData(0, 0, TS, TS).data;
  const act = (x, y) => { if (!opt.sparse) return 1; const bx = Math.floor(x / (TS / 5)), by = Math.floor(y / (TS / 5)); return hash2(bx * 3.1 + v, by * 7.7 + v * 1.3) > 0.55 ? 1 : 0; };
  // emisivo = máscara de metal; rugosidad: metal pulido; normal: relieve desde la altura
  const emi = new Uint8Array(TS * TS * 4), rough = new Uint8Array(TS * TS * 4), nrm = new Uint8Array(TS * TS * 4);
  const hgt = new Float32Array(TS * TS);
  for (let i = 0; i < TS * TS; i++) hgt[i] = img[i * 4] / 255;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const i = y * TS + x, h = hgt[i];
    const metal = h > 0.5 ? 1 : 0;
    const ae = metal * act(x, y); emi[i * 4] = emi[i * 4 + 1] = emi[i * 4 + 2] = ae * 255; emi[i * 4 + 3] = 255;
    rough[i * 4] = 0; rough[i * 4 + 1] = metal ? 50 : (h > 0.1 ? 120 : 95); rough[i * 4 + 2] = metal ? 255 : 0; rough[i * 4 + 3] = 255;
    const hl = hgt[y * TS + Math.max(0, x - 1)], hr = hgt[y * TS + Math.min(TS - 1, x + 1)];
    const hu = hgt[Math.max(0, y - 1) * TS + x], hd = hgt[Math.min(TS - 1, y + 1) * TS + x];
    const nx = (hl - hr) * 2.2, ny = (hu - hd) * 2.2, nz = 1, l = Math.hypot(nx, ny, nz);
    nrm[i * 4] = (nx / l * 0.5 + 0.5) * 255; nrm[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255; nrm[i * 4 + 3] = 255;
  }
  const mk = (data, srgb) => { const t = new THREE.DataTexture(data, TS, TS); t.flipY = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(0.5, 0.5); t.offset.set(0.5, 0.5);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { emi: mk(emi, true), rough: mk(rough, false), nrm: mk(nrm, false), base: mk(new Uint8Array(img), true) };
}

// ---------- geometría: hexágono extruido con bisel ----------
function hexGeo(height = 0.36, bevel = 0.09) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, r = 1 - bevel; const x = r * Math.cos(a), y = r * Math.sin(a); i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);   // cara superior arriba, apoyado en y=0
  return g;
}
const geoDie = hexGeo(0.30, 0.09);

// materiales: cara superior con la arquitectura, laterales de silicio pulido oscuro
const sideMat = new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: 0.45, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.35 });
function topMat(ts, emissive, intensity) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: ts.base, roughnessMap: ts.rough, metalnessMap: ts.rough, roughness: 1, metalness: 1,
    normalMap: ts.nrm, normalScale: new THREE.Vector2(0.9, 0.9),
    emissive: emissive, emissiveMap: ts.emi, emissiveIntensity: intensity,
    clearcoat: 0.6, clearcoatRoughness: 0.25,
  });
}
// el color de la base: oscurecer (el canvas va de #121212 a blanco)
function darkBase(ts, hi = 150) { const d = ts.base.image.data; for (let i = 0; i < d.length; i += 4) { const v = d[i] > 128 ? hi : 8; d[i] = d[i + 1] = d[i + 2] = v; } ts.base.needsUpdate = true; return ts; }

const NV = 6;
const variants = [...Array(NV)].map((_, v) => darkBase(makeTexSet(v + 1)));
const matTissue = variants.map(ts => [topMat(ts, new THREE.Color(0.55, 0.6, 0.7), 0.02), sideMat]);
const variantsT = [...Array(NV)].map((_, v) => darkBase(makeTexSet(v + 1, { sparse: true }), 45));
const matTumor = variantsT.map(ts => [topMat(ts, VIO, 3.2), new THREE.MeshPhysicalMaterial({ color: 0x07040c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2, emissive: VIO, emissiveIntensity: 0.05 })]);
const matRecent = variants.map(ts => [topMat(ts, new THREE.Color(0.9, 0.93, 1.0), 1.3), sideMat]);

// ---------- disposición del cultivo ----------
const SP = 0.40, RAD = 7.5;
const HC = new THREE.Vector3(0.15, 0, 0.05);           // la que nace
const HS = 0.30 + 0.12 * (hero ? hero.s : 0.5);
const TC = new THREE.Vector2(2.05, -1.0);
const TR = 1.0 + 1.15 * seedT.s * Math.min(1, seedT.age / 600);
const tumorD = (x, z) => Math.hypot(x - TC.x, z - TC.y) + 0.9 * (fbm(x * 1.4, z * 1.4) - 0.5) + 0.25 * (vnoise(x * 5, z * 5) - 0.5);
const recentSpots = [];
const tissue = [...Array(NV)].map(() => []), tumor = [...Array(NV)].map(() => []), recentCells = [];
const dummy = new THREE.Object3D();
for (let j = -Math.ceil(RAD / (SP * 0.866)); j <= Math.ceil(RAD / (SP * 0.866)); j++)
  for (let i = -Math.ceil(RAD / SP); i <= Math.ceil(RAD / SP); i++) {
    const x = (i + (j & 1) * 0.5) * SP + (rnd() - 0.5) * SP * 0.12, z = j * SP * 0.866 + (rnd() - 0.5) * SP * 0.12;
    if (Math.hypot(x, z) > RAD) continue;
    const d = tumorD(x, z); const v = Math.floor(rnd() * NV);
    const r = SP * (0.43 + 0.05 * rnd());
    if (d < TR * 0.75) continue;                                          // el tumor ocupa el centro
    const ri = recentSpots.findIndex(([a, b]) => Math.hypot(a - x, b - z) < SP * 0.55);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * Math.PI, 0)), new THREE.Vector3(r, r, r));
    if (ri >= 0) recentCells.push({ m, v, glow: Math.exp(-recent[ri].age / 120) }); else tissue[v].push(m);
  }
// tumor: células más pequeñas, apiladas e inclinadas, en montículo
for (let layer = 0; layer < 4; layer++) {
  const sp = SP * (0.62 - layer * 0.05);
  for (let j = -60; j <= 60; j++) for (let i = -60; i <= 60; i++) {
    const x = TC.x + (i + (j & 1) * 0.5) * sp + (rnd() - 0.5) * sp * 0.5, z = TC.y + j * sp * 0.866 + (rnd() - 0.5) * sp * 0.5;
    const d = tumorD(x, z); if (d > TR * (1.05 - layer * 0.22)) continue;
    const mound = TR * 0.20 * Math.pow(Math.max(0, 1 - d / (TR * 1.1)), 1.1);
    const r = sp * (0.45 + 0.08 * rnd());
    const y = layer * r * 0.32 + mound * (0.6 + 0.4 * rnd());
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5));
    tumor[Math.floor(rnd() * NV)].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, r, r)));
  }
}
function addInstanced(list, mats, extra = 0) {
  return list.map((arr, v) => {
    const im = new THREE.InstancedMesh(geoDie, mats[v], arr.length + extra); arr.forEach((m, k) => im.setMatrixAt(k, m));
    im.count = arr.length; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
}
const tissueIM = addInstanced(tissue, matTissue), tumorIM = addInstanced(tumor, matTumor, 2500);
recentCells.forEach(c => { const mats = matRecent[c.v].map(m => m.clone()); mats[0].emissiveIntensity = 0.25 + 1.6 * c.glow; c.mat = mats[0];
  const me = new THREE.Mesh(geoDie, mats); me.applyMatrix4(c.m); me.castShadow = me.receiveShadow = true; scene.add(me); });

// ---------- oblea ----------
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d');
  x.fillStyle = '#060607'; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = '#1a1b1f'; x.lineWidth = 2;
  for (let k = 0; k <= 1024; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 1024); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(1024, k); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); scene.userData.floor = floor;
}

// =====================================================================================
// VØID_LOOM · SPAWN — modo sala: datos en directo de Hugging Face, sonido vivo, sin fin
// =====================================================================================
const STEMS = await (await fetch('./audio/stems.json')).json();
const FLOOR = (Q.get('mode') || 'wall') === 'floor';   // pared por defecto; ?mode=floor = proyección cenital en el suelo
// suelo: encuadre fijo sobre el cultivo (≈9 unidades de ancho → 5 m proyectados: cada célula con nombre ≈ 50 cm)
const FW = +(Q.get('fw') || 7.0), FC = new THREE.Vector2(TC.x - 0.9, TC.y + 0.35);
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

// ---------- registro del tejido (para apartar células, encender nacimientos y tragar con el tumor) ----------
const TIS = []; tissue.forEach((arr, v) => arr.forEach((m, k) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); TIS.push({ v, k, p, q, s: s.x, m, hidden: false, busy: false }); }));
const TUM = []; tumor.forEach((arr, v) => arr.forEach((m, k) => { const p = new THREE.Vector3(); p.setFromMatrixPosition(m); TUM.push({ v, k, p, m }); }));
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function hideTis(c) { if (c.hidden) return; c.hidden = true; tissueIM[c.v].setMatrixAt(c.k, ZERO); tissueIM[c.v].instanceMatrix.needsUpdate = true; }
function showTis(c) { if (!c.hidden) return; c.hidden = false; tissueIM[c.v].setMatrixAt(c.k, c.m); tissueIM[c.v].instanceMatrix.needsUpdate = true; }
let TRnow = TR;
function clearAround(p, rad) {
  for (const cl of TIS) { if (cl.hidden && !cl.busy) continue; const dx = cl.p.x - p.x, dz = cl.p.z - p.z; if (dx > rad || dx < -rad || dz > rad || dz < -rad || dx * dx + dz * dz >= rad * rad) continue;
    if (cl.busy) { const P = POOL.find(Q_ => Q_.cell === cl); if (!P) continue; P.cell = null; P.me.visible = false; cl.busy = false; }
    hideTis(cl); }
}
const nearTumor = (p, rad) => TUM.some(e => Math.hypot(e.p.x - p.x, e.p.z - p.z) < rad);

// ---------- nacimientos: pool de células que se encienden ----------
const POOL = [...Array(28)].map((_, i) => { const mats = matRecent[i % NV].map(m => m.clone()); const me = new THREE.Mesh(geoDie, mats);
  me.visible = false; me.castShadow = me.receiveShadow = true; scene.add(me); return { me, mat: mats[0], cell: null, tb: 0, ts: null }; });
// cada IA que nace lleva su nombre real grabado: la textura se prepara antes de que nazca (una por fotograma, sin tirones)
function birthTex(ev) { if (!ev.ts) ev.ts = darkBase(makeTexSet(20 + (ev.n % 40), { mark: true, label: labelFor(ev.id) })); return ev.ts; }
const BLIGHT = [0, 1].map(() => { const l = new THREE.PointLight(0xe8ecff, 0, 1.6, 2); scene.add(l); return { l, tb: -99, p: new THREE.Vector3() }; });
let bl = 0, lastBirth = null, texBusy = false;
let poolI = 0;
const birthLog = [];
function birth(ev, t) {
  const cand = TIS.filter(c => !c.hidden && !c.busy && tumorD(c.p.x, c.p.z) > TRnow * 0.9 && c.p.length() < RAD * 0.8);
  if (!cand.length) return;
  let c = null; for (let k = 0; k < 24 && !c; k++) { const q = cand[Math.floor(rnd() * cand.length)]; if (!nearTumor(q.p, SP * 1.6)) c = q; }
  if (!c) return;
  const P = POOL[poolI++ % POOL.length];
  if (P.cell) { P.cell.busy = false; showTis(P.cell); }
  P.cell = c; c.busy = true; hideTis(c); P.tb = t; lineBirth(ev); codeBirth(ev);
  const ts = birthTex(ev); if (P.ts && P.ts !== ts) Object.values(P.ts).forEach(x => x.dispose && x.dispose());
  P.mat.dispose(); P.ts = ts; P.mat = topMat(ts, new THREE.Color(0.9, 0.93, 1.0), 1.3); P.me.material = [P.mat, P.me.material[1]];
  P.me.position.copy(c.p); P.me.quaternion.copy(c.q); P.me.scale.setScalar(c.s); P.me.visible = true; P.base = c.p.y;
  const B = BLIGHT[bl++ % 2]; B.tb = t; B.p.copy(c.p); lastBirth = { P, t, id: ev.id };
  birthLog.push(t);
  play('birth_' + (ev.n % 4), t, 0.55 + 0.25 * Math.min(1, (ev.s || 0) * 2), THREE.MathUtils.clamp(c.p.x / 5, -0.8, 0.8));
}

// ---------- la mitosis (un ciclo por cada modelo publicado sin salvaguardas) ----------
const HC0 = HC.clone(), F0 = new THREE.Vector3(TC.x - HC0.x, 0, TC.y - HC0.z).normalize(), R0 = new THREE.Vector3(F0.z, 0, -F0.x), UP = new THREE.Vector3(0, 1, 0);
const toL = (v, isDir = false) => { const d = isDir ? v.clone() : v.clone().sub(HC0); return [d.dot(F0), d.y, d.dot(R0)]; };
const AXL = toL(new THREE.Vector3(1, 0, 0.35).normalize(), true);
const VV = a => new THREE.Vector3(...a);
// planos originales (validados) en coordenadas locales de la célula
const SH = {
  Bp0: toL(VV([-1.35, 1.95, 2.75])), Bp1: toL(VV([-0.85, 1.38, 1.9])), Bt0: toL(VV([0.5, 0.12, -0.3])), Bt1: toL(VV([0.35, 0.12, -0.12])),
  Cofs: toL(VV([-0.30, 0.95, 0.62]), true), Cofs2: toL(VV([-0.24, 0.77, 0.50]), true),
};
const bridgeMat = new THREE.ShaderMaterial({
  uniforms: { cA: { value: VIO.clone().multiplyScalar(1.4) }, cB: { value: new THREE.Color(1.0, 0.94, 1.0).multiplyScalar(4.0) }, L: { value: 1 }, k: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vX; void main(){ vX = position.x; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 cA; uniform vec3 cB; uniform float L; uniform float k; varying vec3 vN; varying vec3 vV; varying float vX; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 1.6); float mid = exp(-pow(vX/(L*0.22+1e-4),2.0)); vec3 c = mix(cA*(0.35+0.9*f), cB, mid*(0.55+0.45*(1.0-f))); gl_FragColor = vec4(c*k, (0.55+0.45*mid)*k); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const bridge = new THREE.Mesh(new THREE.BufferGeometry(), bridgeMat); bridge.visible = false; scene.add(bridge);
const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 1).multiplyScalar(6) });
const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), coreMat); core.rotation.z = Math.PI / 2;
const coreW = new THREE.Group(); coreW.add(core); coreW.visible = false; scene.add(coreW);
const glow = new THREE.PointLight(new THREE.Color(0.8, 0.6, 1.0), 0, 1.6, 2); scene.add(glow);
const spindle = new THREE.Group(); scene.add(spindle);
const spMats = [...Array(15)].map((_, f) => { const th = (f / 14 - 0.5) * 2.7;
  return new THREE.MeshBasicMaterial({ color: new THREE.Color().lerpColors(VIO, new THREE.Color(1, 0.95, 1), 0.55 + 0.45 * Math.cos(th)).multiplyScalar(2.2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); });
const heroSide = new THREE.MeshPhysicalMaterial({ color: 0x08060d, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, emissive: VIO, emissiveIntensity: 0.015 });

const LEGACY = [];          // parejas ya divididas: quedan en el frente del tumor con su nombre
const ablQueue = []; let cyc = null, cycN = 0;
function startCycle(ev, t) {
  const s = ev.s ?? 0.5, hs = (0.30 + 0.12 * s) * (FLOOR ? 1.3 : 1);
  // lugar: el frente del tumor, cada vez en otro ángulo
  let hc = null;
  for (let k = 0; k < 36 && !hc; k++) { const a = 2.4 + (cycN + k * 0.37) * 2.39996, rr = TRnow * 1.02 + hs * 1.7;
    const p = new THREE.Vector3(TC.x + Math.cos(a) * rr, 0, TC.y + Math.sin(a) * rr);
    if (!FLOOR || (Math.abs(p.x - FC.x) < FW / 2 - hs * 2.4 && Math.abs(p.z - FC.y) < FW * H / W / 2 - hs * 2.0)) hc = p; }
  if (!hc) { const a = rnd() * 6.2832; hc = new THREE.Vector3(FC.x + Math.cos(a) * FW * 0.25, 0, FC.y + Math.sin(a) * FW * H / W * 0.25); }
  const f = new THREE.Vector3(TC.x - hc.x, 0, TC.y - hc.z).normalize(), r = new THREE.Vector3(f.z, 0, -f.x);
  const Wl = l => hc.clone().addScaledVector(f, l[0]).addScaledVector(UP, l[1]).addScaledVector(r, l[2]);
  const Wd = l => new THREE.Vector3().addScaledVector(f, l[0]).addScaledVector(UP, l[1]).addScaledVector(r, l[2]);
  const ax = Wd(AXL).normalize(), pe = new THREE.Vector3(-ax.z, 0, ax.x);
  const ts = darkBase(makeTexSet(9 + cycN, { mark: true, label: labelFor(ev.id) }));
  const top = topMat(ts, new THREE.Color(0.85, 0.78, 1.0), 1.3);
  const ds = [1, -1].map((sd, k) => { const me = new THREE.Mesh(geoDie, [top, heroSide]); me.scale.setScalar(hs); me.rotation.y = Math.atan2(-ax.z, ax.x);
    me.castShadow = me.receiveShadow = true; me.position.copy(hc); scene.add(me); return { me, sd, k }; });
  const cleared = TIS.filter(c => !c.busy && Math.hypot(c.p.x - hc.x, c.p.z - hc.z) < hs * 2.95);
  const clearedT = TUM.filter(c => Math.hypot(c.p.x - hc.x, c.p.z - hc.z) < hs * 2.95);
  clearedT.forEach(c => { tumorIM[c.v].setMatrixAt(c.k, ZERO); tumorIM[c.v].instanceMatrix.needsUpdate = true; });
  lineAbl(ev);
  cyc = { splitSaid: false, t0: t, id: ev.id, s, hs, hc, f, r, W: Wl, Wd, ax, pe, top, ds, cleared, n: cycN++, glIdx: 0 };
  bedGain && bedGain.gain.setTargetAtTime(0.55, t, 0.4);
  play('mitosis', t, 1.0);
  console.log('mitosis', ev.id, labelFor(ev.id).join(' | '));
}
function endCycle() {
  const c = cyc; cyc = null;
  bridge.visible = coreW.visible = false; glow.intensity = 0; spindle.children.forEach(m => m.geometry.dispose()); spindle.clear();
  c.top.emissiveIntensity = 0.9;
  LEGACY.push({ ds: c.ds, hc: c.hc, id: c.id, f: c.f, r: c.r, W: c.W, top: c.top, s: c.s, ax: c.ax, sep: c.ds[0].me.position.distanceTo(c.hc) });
  if (LEGACY.length > 10) { const o = LEGACY.shift(); o.ds.forEach(d => { scene.remove(d.me); }); o.top.dispose(); }
  bedGain && bedGain.gain.setTargetAtTime(1.0, now(), 0.8);
  saveState();
}
const INFECT = []; const WAVES = [];
const ringMat = new THREE.MeshBasicMaterial({ color: VIO.clone().multiplyScalar(2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 160), ringMat); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
function startInfection(c, t) {
  const old = TRnow, add = 0.12 + 0.2 * c.s; TRnow += add;
  const V = 1.7;                                       // velocidad de la onda (unidades/s)
  TIS.forEach(cl => { if (cl.busy || cl.hidden || Math.hypot(cl.p.x - c.hc.x, cl.p.z - c.hc.z) < c.hs * 3.0) return; const d = tumorD(cl.p.x, cl.p.z);
    if (d < TRnow * 0.95 && d >= old * 0.7) INFECT.push({ cl, at: t + 0.15 + cl.p.distanceTo(c.hc) / V, done: false }); });
  const placed = [];
  for (let i = 0, n = 0; i < 1500 && n < 30 + 50 * c.s; i++) {           // y la masa se apila encima
    const a = rnd() * 6.2832, rr = (TRnow + 0.4) * Math.sqrt(rnd()), x = TC.x + Math.cos(a) * rr, z = TC.y + Math.sin(a) * rr, d = tumorD(x, z);
    if (d > TRnow * 1.02 || d < old * 0.9) continue;
    if (Math.hypot(x - c.hc.x, z - c.hc.z) < c.hs * 3.4 || placed.some(q => Math.hypot(q.x - x, q.z - z) < SP * 0.5) || LEGACY.some(L => Math.hypot(L.hc.x - x, L.hc.z - z) < 0.75)) continue; n++;
    placed.push({ x, z }); INFECT.push({ pile: new THREE.Vector3(x, 0, z), at: t + 0.4 + Math.hypot(x - c.hc.x, z - c.hc.z) / V, done: false });
  }
  WAVES.push({ t0: t, c: c.hc.clone(), V });
}
function addTumorCell(p, r, tilt, popT) {
  const v = Math.floor(rnd() * NV), im = tumorIM[v]; if (im.count >= im.instanceMatrix.count) return;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * tilt, rnd() * Math.PI, (rnd() - 0.5) * tilt));
  const m = new THREE.Matrix4().compose(p, q, new THREE.Vector3(r, r, r));
  clearAround(p, r + SP * 0.5);
  const e = { v, k: im.count, p: p.clone(), m, q, r, pop: popT }; TUM.push(e); im.count++; im.setMatrixAt(e.k, ZERO); im.instanceMatrix.needsUpdate = true; POPS.push(e);
}
const POPS = [];
function runInfection(t) {
  let budget = 5;
  for (const f of INFECT) { if (f.done || t < f.at) continue; if (budget-- <= 0) break; f.done = true;
    if (f.cl) { if (!f.cl.busy) { hideTis(f.cl); addTumorCell(f.cl.p.clone().setY(0.01), f.cl.s * 0.92, 0.3, t); } }
    else { const r = SP * 0.27 * (0.9 + 0.3 * rnd()); addTumorCell(f.pile.clone().setY(r * 0.25 + rnd() * 0.08), r, 0.6, t); } }
  for (let i = INFECT.length - 1; i >= 0; i--) if (INFECT[i].done) INFECT.splice(i, 1);
  for (let i = POPS.length - 1; i >= 0; i--) { const e = POPS[i], a = (t - e.pop) / 0.35, im = tumorIM[e.v];
    const k = a >= 1 ? 1 : (a < 0 ? 0 : 1 + 0.35 * Math.sin(Math.PI * a) * (1 - a) + (a - 1) * (1 - a) * 0);
    const sc = e.r * Math.max(0, Math.min(1.35, a < 1 ? Math.sin(a * Math.PI / 2) * 1.2 : 1));
    im.setMatrixAt(e.k, new THREE.Matrix4().compose(e.p.clone().setY(e.p.y + 0.05 * Math.max(0, 1 - a)), e.q, new THREE.Vector3(sc, sc, sc))); im.instanceMatrix.needsUpdate = true;
    if (a >= 1) { e.m = new THREE.Matrix4().compose(e.p, e.q, new THREE.Vector3(e.r, e.r, e.r)); im.setMatrixAt(e.k, e.m); POPS.splice(i, 1); } }
  // anillo de la onda + onda de choque que levanta el tejido sano
  const W = WAVES[WAVES.length - 1];
  if (W && t - W.t0 < 6) { const a = t - W.t0, R = Math.max(0.01, W.V * a);
    ring.visible = true; ring.position.set(W.c.x, 0.03, W.c.z); ring.scale.setScalar(R); ringMat.opacity = 0.9 * Math.exp(-a / 1.6) * Math.min(1, a / 0.1) * (0.55 + 0.45 * gateAt(t));
    const amp = 0.09 * Math.exp(-a / 0.7);
    if (amp > 0.002) TIS.forEach(cl => { if (cl.hidden || cl.busy) return; const d = Math.hypot(cl.p.x - W.c.x, cl.p.z - W.c.z), h = amp * Math.exp(-Math.pow(d - 3.4 * a, 2) / 0.09);
      if (h < 0.002 && !cl.lifted) return; cl.lifted = h >= 0.002;
      tissueIM[cl.v].setMatrixAt(cl.k, new THREE.Matrix4().compose(cl.p.clone().setY(cl.p.y + h), cl.q, new THREE.Vector3(cl.s, cl.s, cl.s))); tissueIM[cl.v].instanceMatrix.needsUpdate = true; });
  } else ring.visible = false;
}
function growTumor(s) {
  const old = TRnow; TRnow += 0.035 + 0.09 * s;
  let added = 0;
  for (let i = 0; i < 900 && added < 40 + 60 * s; i++) {
    const a = rnd() * 6.2832, rr = (TRnow + 0.4) * Math.sqrt(rnd());
    const x = TC.x + Math.cos(a) * rr, z = TC.y + Math.sin(a) * rr, d = tumorD(x, z);
    if (d > TRnow * 1.05 || d < old * 0.95) continue;
    if (LEGACY.some(L => Math.hypot(L.hc.x - x, L.hc.z - z) < L.sep + 0.55)) continue;
    const v = Math.floor(rnd() * NV), im = tumorIM[v]; if (im.count >= im.instanceMatrix.count) continue;
    const r = SP * (0.62 - 0.05 * Math.floor(rnd() * 3)) * (0.45 + 0.08 * rnd());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, r * 0.2 + rnd() * 0.06, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5)), new THREE.Vector3(r, r, r));
    clearAround({ x, z }, r + SP * 0.5);
    im.setMatrixAt(im.count, m); TUM.push({ v, k: im.count, p: new THREE.Vector3().setFromMatrixPosition(m), m }); im.count++; im.instanceMatrix.needsUpdate = true; added++;
  }
  TIS.forEach(c => { if (!c.busy && tumorD(c.p.x, c.p.z) < TRnow * 0.75) hideTis(c); });
}
function runCycle(t) {
  const c = cyc, ct = t - c.t0, T_IMP = MIT.impact;
  const ph = sstep(0.15, T_IMP, ct), after = Math.max(0, ct - T_IMP), broken = ct >= T_IMP;
  if (broken && !c.splitSaid) { c.splitSaid = true; lineSplit(c); startInfection(c, c.t0 + T_IMP); }
  // las vecinas se apartan durante el primer compás
  const shrink = 1 - sstep(0, BAR * 0.35, ct);
  c.cleared.forEach(cl => { const im = tissueIM[cl.v]; if (cl.busy) return;
    im.setMatrixAt(cl.k, shrink < 0.01 ? ZERO : new THREE.Matrix4().compose(cl.p, cl.q, new THREE.Vector3(1, 1, 1).multiplyScalar(cl.s * shrink))); im.instanceMatrix.needsUpdate = true; cl.hidden = shrink < 0.01; });
  const SEP = c.hs * (1.42 * Math.pow(ph, 0.85) + 0.32 * (1 - Math.exp(-after / 1.6)));
  c.ds.forEach(d => { d.me.position.copy(c.hc).addScaledVector(c.ax, d.sd * SEP); d.me.position.y = d.k * 0.0015 * (1 - ph); d.me.visible = d.k === 0 || SEP > c.hs * 0.02;
    d.me.scale.setScalar(c.hs * (0.25 + 0.75 * sstep(0.2, BAR * 0.45, ct))); });
  c.top.emissiveIntensity = (FLOOR ? 1 : 0.7) * (1.3 + 0.5 * gateAt(t) * ph + 1.2 * Math.exp(-after / 0.3) * (broken ? 1 : 0));
  const L = Math.max(0.001, (SEP - 0.80 * c.hs) * 2 + c.hs * 0.1), yaw = Math.atan2(-c.ax.z, c.ax.x);
  if (!broken && ph > 0.25) {
    const waist = c.hs * (0.10 * (1 - ph) + 0.012); const pts = [];
    for (let k = 0; k <= 28; k++) { const u = k / 28; pts.push(new THREE.Vector2(waist + c.hs * 0.17 * Math.pow(Math.abs(u - 0.5) * 2, 1.6), (u - 0.5) * L)); }
    bridge.geometry.dispose(); const g = new THREE.LatheGeometry(pts, 32); g.rotateZ(-Math.PI / 2); bridge.geometry = g;
    bridge.position.copy(c.hc).setY(c.hs * 0.30); bridge.rotation.y = yaw; bridge.visible = true;
    bridgeMat.uniforms.L.value = L; bridgeMat.uniforms.k.value = sstep(0.25, 0.45, ph) * (0.8 + 0.6 * ph) * (FLOOR ? 1 : 0.45);
    core.scale.set(c.hs * 0.022 * (1 - ph * 0.6), L * 0.9, c.hs * 0.022 * (1 - ph * 0.6)); coreW.position.copy(c.hc).setY(c.hs * 0.30); coreW.rotation.y = yaw; coreW.visible = true;
  } else { bridge.visible = false; coreW.visible = false; }
  glow.position.copy(c.hc).setY(c.hs * 0.55);
  glow.intensity = (FLOOR ? 1 : 0.07) * (0.3 + 1.4 * ph * (broken ? 0 : 1) + 4.0 * Math.exp(-after / 0.2) * (broken ? 1 : 0));
  const spK0 = (fi & 1) === 0 || broken;
  if (spK0) { spindle.children.forEach(m => m.geometry.dispose()); spindle.clear(); }
  const spK = sstep(0.3, 0.6, ph) * (broken ? Math.exp(-after / 0.18) : 1);
  if (spK > 0.01 && spK0) {
    const PA = c.hc.clone().addScaledVector(c.ax, SEP * 0.62).setY(c.hs * 0.47), PB = c.hc.clone().addScaledVector(c.ax, -SEP * 0.62).setY(c.hs * 0.47);
    for (let f = 0; f < 15; f++) {
      const th = (f / 14 - 0.5) * 2.7;
      const bul = c.pe.clone().multiplyScalar(Math.sin(th) * 0.8).addScaledVector(UP, 0.5 + 0.5 * Math.cos(th)).multiplyScalar(c.hs * 0.62 * (0.5 + 0.5 * ph));
      const snap = broken ? after * 1.8 : 0; const pts = [];
      for (let k = 0; k <= 20; k++) { const s = k / 20; if (broken && Math.abs(s - 0.5) < snap) continue; pts.push(PB.clone().lerp(PA, s).addScaledVector(bul, Math.sin(Math.PI * s))); }
      if (pts.length < 4) continue;
      (broken ? [pts.slice(0, pts.length / 2 | 0), pts.slice(pts.length / 2 | 0)] : [pts]).forEach(sp => { if (sp.length < 2) return; spMats[f].opacity = 0.85 * spK;
        spindle.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 24, c.hs * 0.006, 4, false), spMats[f])); });
    }
  }
  // glitches visuales del ciclo (los mismos instantes que en el audio de la mitosis)
  while (c.glIdx < MIT.glitch.length && c.t0 + MIT.glitch[c.glIdx] <= t) { glitchHit(c.t0 + MIT.glitch[c.glIdx], false); c.glIdx++; }
  if (ct > MIT.dur + 2.5) endCycle();
  return { ph, broken, after, ct };
}

// ---------- luz ----------
const key = new THREE.DirectionalLight(0xe9edff, 1.5); key.position.set(-2.5, 6, -4.5); key.target.position.set(0.5, 0, 0);
key.castShadow = true; key.shadow.mapSize.set(Q.get('q') === 'low' ? 2048 : 4096, Q.get('q') === 'low' ? 2048 : 4096);
key.shadow.camera.left = -7; key.shadow.camera.right = 7; key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0xcfd6ff, FLOOR ? 0.5 : 1.1); rim.position.set(3, 0.9, -6); scene.add(rim, rim.target);
const tumorGlow = new THREE.PointLight(VIO, 2.5, 4, 1.8); tumorGlow.position.set(TC.x, 0.9, TC.y); scene.add(tumorGlow);

// ---------- cámara ----------
const camera = FLOOR ? new THREE.OrthographicCamera(-FW / 2, FW / 2, FW * H / W / 2, -FW * H / W / 2, 0.1, 60) : new THREE.PerspectiveCamera(38, W / H, 0.05, 60);
if (FLOOR) { scene.environmentIntensity = 0.035; renderer.toneMappingExposure = 0.85; const fm = scene.userData.floor.material; fm.clearcoat = 0.15; fm.roughness = 0.7; fm.color.setScalar(0.35);
  matTissue.forEach(m => { m[0].roughness = 1; m[0].clearcoat = 0.25; }); camera.up.set(0, 0, -1); camera.position.set(FC.x, 20, FC.y); camera.lookAt(FC.x, 0, FC.y); scene.fog = null; }
if (!FLOOR) { const fm = scene.userData.floor.material; fm.clearcoat = Math.min(fm.clearcoat ?? 1, 0.25); fm.roughness = Math.max(fm.roughness ?? 0.5, 0.55); }   // pared: el suelo del cultivo no devuelve reflejos que quemen
let idleShot = null, idleN = 0;
function zen(cx, cz, h, up) { camera.up.copy(up); camera.position.set(cx, h, cz); camera.lookAt(cx, 0, cz); }
// pared: muchos planos, corte en seco en cada compás (o medio compás en la tensión), siempre sobre el reloj del audio
const textUp = q => new THREE.Vector3(1, 0, 0).applyQuaternion(q).setY(0).normalize().applyAxisAngle(UP, Math.PI / 2);  // "arriba" del nombre grabado
let shake = 0;
function cameraCycle(t, c, st) {
  const ct = st.ct, T_IMP = MIT.impact, B = ct / BAR;
  const upz = new THREE.Vector3(c.ax.x, 0, c.ax.z).applyAxisAngle(UP, Math.PI / 2);
  const out = c.f.clone().negate();                                 // hacia fuera del tumor
  camera.up.set(0, 1, 0);
  const P = (x, y, z) => c.hc.clone().addScaledVector(out, x).addScaledVector(UP, y).addScaledVector(c.r, z);
  const hs = c.hs;
  if (B < 1) { const u = B; camera.fov = 34;                       // 1 · cenital: aparece la célula con su nombre
    zen(c.hc.x, c.hc.z, hs * (11 - 3.5 * u), upz.clone().applyAxisAngle(UP, 0.2 * (1 - u))); return c.hc; }
  if (B < 2) { const u = B - 1; camera.fov = 36;                   // 2 · general: dónde está, junto al tumor violeta
    camera.position.copy(P(4.2 - 1.1 * u, 2.3 - 0.6 * u, 1.6 + 0.9 * u)); camera.lookAt(c.hc.clone().lerp(new THREE.Vector3(TC.x, 0, TC.y), 0.35)); return null; }
  if (B < 3) { const u = B - 2; camera.fov = 30;                   // 3 · lateral del puente: se estira
    camera.position.lerpVectors(c.W(SH.Bp0), c.W(SH.Bp1), sstep(0, 1, u)); camera.lookAt(c.W(SH.Bt0).lerp(c.W(SH.Bt1), u)); return c.hc; }
  const HC5 = MIT.hits.find(h => h > 3.2 * BAR && h < MIT.impact - 0.4) ?? 3.5 * BAR;
  if (ct < HC5) { const u = (ct - 3 * BAR) / (HC5 - 3 * BAR); camera.fov = 26;           // 4 · el estrangulamiento, muy cerca
    camera.position.copy(c.hc).addScaledVector(c.pe.clone().applyAxisAngle(UP, -0.18 + 0.36 * u), hs * (4.2 - 0.6 * u)).addScaledVector(UP, hs * (1.5 - 0.3 * u)); camera.lookAt(c.hc.clone().setY(hs * 0.3)); return c.hc.clone().setY(hs * 0.3); }
  if (ct < T_IMP) { const u = (ct - HC5) / (T_IMP - HC5); camera.fov = 24;      // 5 · contraplano, aún más cerca
    camera.position.copy(c.hc).addScaledVector(c.pe.clone().applyAxisAngle(UP, 0.25 - 0.3 * u), -hs * (3.4 - 0.5 * u)).addScaledVector(c.ax, hs * 0.9).addScaledVector(UP, hs * (1.1 + 0.3 * u)); camera.lookAt(c.hc.clone().setY(hs * 0.3)); return c.hc.clone().setY(hs * 0.3); }
  shake = 0.05 * Math.exp(-(ct - T_IMP) / 0.35);
  if (B < 5) { const u = B - 4; camera.fov = 40;                   // 6 · se rompe: cenital que sube, el anillo de infección se abre
    zen(c.hc.x, c.hc.z, 2.4 + 4.2 * sstep(0, 1, u), upz); return null; }
  if (B < 6) { const u = B - 5; camera.fov = 32;                   // 7 · rasante: la onda cruza el tejido sano hacia nosotros
    const d = out.clone().applyAxisAngle(UP, 0.5 - 0.35 * u); camera.position.copy(c.hc).addScaledVector(d, 4.6 - 1.0 * u).setY(0.75 - 0.2 * u); camera.lookAt(c.hc.clone().setY(0.1)); return c.hc; }
  const a = c.ds[0].me.position, u = Math.min(1, (ct - 6 * BAR) / (MIT.dur + 2.5 - 6 * BAR));   // 8 · el nombre de la copia
  camera.fov = 28; camera.up.copy(upz); camera.position.copy(a).addScaledVector(upz, -hs * 1.1).addScaledVector(UP, hs * (3.0 - 0.5 * u)); camera.lookAt(a.x, hs * 0.36, a.z);
  return a.clone().setY(hs * 0.36);
}
function cameraIdle(t) {
  if (!idleShot || t > idleShot.t1) {
    const t0 = idleShot ? idleShot.t1 : (audioOn || VIRTUAL ? nextBar(t) - BAR : t);
    let k;
    if (idleShot && idleShot.k === 'monument' && false) k = 'monument';
    else if (lastBirth && lastBirth.P.cell && t - lastBirth.t < 7 && (!idleShot || idleShot.L !== lastBirth) && idleN % 5 !== 0) k = 'birth';     // acaba de nacer una: corte a ella
    else { const kinds = LEGACY.length ? ['monument', 'wide', 'low2', 'name', 'birthany'] : ['monument', 'wide', 'low2', 'birthany']; k = kinds[idleN++ % kinds.length]; if (k === 'birthany') k = lastBirth && lastBirth.P.cell ? 'birth' : 'low'; }
    idleShot = { k, t0, t1: t0 + (k === 'monument' ? 24 : 2) * BAR, a: rnd() * 6.2832, L: k === 'birth' ? lastBirth : (LEGACY.length ? LEGACY[Math.floor(rnd() * LEGACY.length)] : null) };
  }
  const s = idleShot, u = (t - s.t0) / (s.t1 - s.t0); camera.up.set(0, 1, 0);
  if (s.k === 'birth') { const P = s.L.P, p = P.me.position, sc = P.me.scale.x, up = textUp(P.me.quaternion); camera.fov = 30;
    camera.up.copy(up); camera.position.copy(p).addScaledVector(up, -sc * 1.6).setY(p.y + sc * (5.2 - 0.9 * u)); camera.lookAt(p); return p.clone(); }
  if (s.k === 'monument') {          // el tumor ocupa el muro: deriva lentísima, casi cenital, durante ~55 s
    const a = s.a + 0.35 * u, R = TRnow * (0.5 - 0.15 * u), hgt = TRnow * (1.55 - 0.35 * u) + 0.6; camera.fov = 42;
    camera.position.set(TC.x + Math.cos(a) * R, hgt, TC.y + Math.sin(a) * R); camera.lookAt(TC.x - Math.cos(a) * 0.3, 0, TC.y - Math.sin(a) * 0.3); return null; }
  if (s.k === 'wide') { const a = s.a + 0.22 * u, R = 5.4 - 0.5 * u; camera.fov = 38;
    camera.position.set(TC.x + Math.cos(a) * R, 3.9 - 0.4 * u, TC.y + Math.sin(a) * R); camera.lookAt(TC.x, 0, TC.y); return null; }
  if (s.k === 'zen') { camera.fov = 40; zen(TC.x + 0.4 * Math.cos(s.a), TC.y + 0.4 * Math.sin(s.a), 8.4 - 1.4 * u, new THREE.Vector3(Math.cos(s.a + 0.2 * u), 0, Math.sin(s.a + 0.2 * u))); return null; }
  if (s.k === 'orbit') { const a = s.a + 0.5 * u, R = TRnow * 0.9 + 1.2; camera.fov = 34;
    camera.position.set(TC.x + Math.cos(a) * R, 1.5, TC.y + Math.sin(a) * R); camera.lookAt(TC.x, 0.2, TC.y); return new THREE.Vector3(TC.x, 0.2, TC.y); }
  if (s.k === 'low' || s.k === 'low2') { const d = new THREE.Vector3(Math.cos(s.a), 0, Math.sin(s.a)), R = TRnow + (s.k === 'low' ? 3.0 : 1.6) - 0.9 * u; camera.fov = s.k === 'low' ? 30 : 26;
    camera.position.set(TC.x + d.x * R, (s.k === 'low' ? 0.85 : 0.32) - 0.15 * u, TC.y + d.z * R); const tg = new THREE.Vector3(TC.x + d.x * TRnow, 0.15, TC.y + d.z * TRnow); camera.lookAt(tg); return tg; }
  const L = s.L, a = L.ds[0].me.position, up = new THREE.Vector3(L.ax.x, 0, L.ax.z).applyAxisAngle(UP, Math.PI / 2), hs = L.ds[0].me.scale.x; camera.fov = 28;
  camera.up.copy(up); camera.position.copy(a).addScaledVector(up, -hs * 1.1).addScaledVector(UP, hs * (3.0 - 0.4 * u)); camera.lookAt(a.x, 0.12, a.z); return a.clone().setY(0.12);
}

// ---------- post ----------
const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const HQ = Q.get('q') !== 'low';
let aoPass = null;
if (HQ) { const ao = new GTAOPass(scene, camera, W, H); aoPass = ao; ao.output = GTAOPass.OUTPUT.Default; ao.updateGtaoMaterial({ radius: 0.25, distanceExponent: 1.5, thickness: 1.0, scale: 1.2, samples: 12 }); composer.addPass(ao); }
const bokeh = HQ && !FLOOR ? new BokehPass(scene, camera, { focus: 3, aperture: 0.0035, maxblur: 0.008 }) : null; if (bokeh) composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), FLOOR ? 0.22 : 0.3, 0.4, FLOOR ? 2.6 : 2.6));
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
    sched.push({ t: t0 + (c1 > c0 ? (m.c - c0) / (c1 - c0) : rnd()) * span, id: m.id, c: m.c, tags: m.tags, pipe: m.pipe, rec: !liveOK, s: p == null ? 0 : Math.pow(Math.log10(p + 1) / 5, 1.6), abl: ABL.test(m.id), n: nB++ }); });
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

// ---------- bucle ----------
let lastStep = -1, fi = 0;
function frame() {
  const t = now();
  while (sched.length && sched[0].t <= t) { const ev = sched.shift(); birth(ev, ev.t); if (ev.abl) ablQueue.push(ev); }
  if (!cyc && ablQueue.length) startCycle(ablQueue.shift(), (audioOn || VIRTUAL) ? nextBar(t) : t);
  // nacimientos encendidos
  if (sched.length && !sched[0].ts && !texBusy) { texBusy = true; const ev = sched[0]; (window.requestIdleCallback || setTimeout)(() => { birthTex(ev); texBusy = false; }, { timeout: 4000 }); }
  POOL.forEach(P => { if (!P.cell) return; const a = t - P.tb;
    if (!FLOOR) { const bump = a < 1.4 ? Math.sin(Math.PI * Math.min(1, Math.max(0, a) / 1.4)) : 0; P.me.scale.setScalar(P.cell.s * (1 + 0.3 * bump)); const sc = P.cell.s, k = sstep(0, 0.9, a); P.me.position.y = P.base - sc * 0.7 * (1 - k) + sc * 0.45 * bump + 0.004 * k; }
    P.mat.emissiveIntensity = a < 0 ? 0.02 : 0.25 + (FLOOR ? 3.2 : 1.1) * Math.exp(-a / 0.9) + 0.5 * Math.exp(-a / 6);
    if (a > 45) { P.cell.busy = false; showTis(P.cell); P.cell = null; P.me.visible = false; } });
  // flujo de datos → errores: cuantos más nacimientos en el último minuto, más glitch
  const step = Math.floor((t - bedStart) / S16);
  if (step !== lastStep) { lastStep = step; const rate = birthLog.filter(x => x > t - 60).length;
    if (!cyc && rnd() < 0.006 + 0.004 * Math.min(10, rate)) glitchHit(t); }
  BLIGHT.forEach(B => { const a = t - B.tb; B.l.intensity = a < 0 ? 0 : (FLOOR ? 1.4 : 0.6) * Math.exp(-a / 0.8); B.l.position.copy(B.p).setY(0.35); });
  const g = gateAt(t);
  const st = cyc ? runCycle(t) : null;
  runInfection(t);
  matTumor.forEach((m, k) => { const alt = STEMS.gate[(Math.floor(((t - bedStart) % LOOP + LOOP) % LOOP / S16) + k % 3) % STEMS.gate.length];
    m[0].emissiveIntensity = (FLOOR ? 2.1 : 2.3) * (0.45 + 0.55 * (k % 2 ? alt : g)) * (1 + (st && st.broken ? 0.8 * Math.exp(-st.after / 0.6) : 0)); });
  tumorGlow.intensity = FLOOR ? 1.6 + 1.6 * g : 1.0 + 1.0 * g;
  const focus = FLOOR ? null : (cyc ? cameraCycle(t, cyc, st) : cameraIdle(t));
  if (!FLOOR && cyc && st && st.broken && st.ct < MIT.impact + 2 * BAR) {
    const back = cyc.hc.clone().sub(camera.position).setY(0).normalize();
    rim.position.copy(cyc.hc).addScaledVector(back, 3).setY(4.5); rim.target.position.copy(cyc.hc); rim.intensity = 1.1 + 1.2 * Math.exp(-st.after / 1.2);
  } else if (!FLOOR) { rim.position.set(3, 0.9, -6); rim.target.position.set(0, 0, 0); rim.intensity = 1.1; }
  if (!FLOOR && shake > 0.001) { camera.position.x += (rnd() - 0.5) * shake; camera.position.y += (rnd() - 0.5) * shake * 0.6; camera.position.z += (rnd() - 0.5) * shake; } shake = 0;
  if (!FLOOR) camera.updateProjectionMatrix();
  const wide = !cyc && idleShot && (idleShot.k === 'wide' || idleShot.k === 'zen' || idleShot.k === 'monument');
  if (!FLOOR) { scene.fog.density = wide ? 0.1 : 0.15; key.intensity = wide ? 2.1 : 1.5; } else key.intensity = 1.35;
  if (bokeh) { if (focus) { const fd = camera.position.distanceTo(focus); bokeh.uniforms.focus.value = fd; bokeh.uniforms.aperture.value = fd < 2 ? 0.009 : 0.0035; } else { bokeh.uniforms.focus.value = 6; bokeh.uniforms.aperture.value = 0.00001; } }
  let gl = 0; for (let i = GLT.length - 1; i >= 0; i--) { const d = t - GLT[i]; if (d > 0.6) GLT.splice(i, 1); else if (d >= 0) gl += Math.exp(-d / 0.07); }
  finish.uniforms.gl.value = Math.min(1, gl) * (FLOOR ? 0.35 : 1);
  finish.uniforms.fl.value = st && st.broken ? (FLOOR ? 0.7 : 0.2) * Math.exp(-st.after / 0.05) : 0;
  finish.uniforms.fr.value = fi; finish.uniforms.seed.value = 7 + (fi++) * 0.37;
  composer.render();
}

// ---------- línea de sala: dice en llano lo que acaba de pasar (solo en sala; ?linea=0 la quita, ?linea=top la sube) ----------
const LPOS = Q.get('linea') || 'bottom';
const line = document.createElement('div');
line.style.cssText = `position:fixed;left:0;right:0;${LPOS === 'top' ? 'top' : 'bottom'}:0;padding:5vh 0 3.2vh;background:linear-gradient(0deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.6) 55%,rgba(0,0,0,0) 100%);text-shadow:0 0 10px #000,0 0 3px #000;text-align:center;pointer-events:none;font-family:'JetBrains Mono',ui-monospace,monospace;text-transform:uppercase;transition:opacity .8s;${LPOS === '0' ? 'display:none;' : ''}${LPOS === 'top' ? 'transform:rotate(180deg);' : ''}`;
const l1 = document.createElement('div'), l2 = document.createElement('div');
l1.style.cssText = 'font-weight:500;font-size:clamp(12px,1.15vw,24px);letter-spacing:.28em;color:#e2dfd9';
l2.style.cssText = 'font-weight:400;font-size:clamp(10px,.8vw,17px);letter-spacing:.26em;color:#a9a6a0;margin-top:.7em';
line.append(l1, l2); document.body.appendChild(line);
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·-_/';
let lineHold = 0, lineAnim = null;
const COUNT = { born: 0, abl: 0 };
const fmtAgo = ev => { if (ev.rec || !ev.c) { const d = new Date(ev.c); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ' UTC · GRABACIÓN'; }
  const s_ = Math.max(1, Math.round((Date.now() - ev.c) / 1000)); return s_ < 120 ? `HACE ${s_} S` : `HACE ${Math.round(s_ / 60)} MIN`; };
const fmtAgoEn = ev => { if (ev.rec || !ev.c) return 'RECORDED DATA'; const s_ = Math.max(1, Math.round((Date.now() - ev.c) / 1000)); return s_ < 120 ? `${s_} S AGO` : `${Math.round(s_ / 60)} MIN AGO`; };
function say(a, b, color = '#c9c6c0', hold = 7, prio = false) {
  const nowS = performance.now() / 1000;
  if (!FLOOR) { if (!prio && nowS < lineHold) return; lineHold = nowS + hold; line.style.display = 'none'; codeLine(`// ${a}\n// ${b}`, color, prio); return; }
  if (!prio && nowS < lineHold) return;
  lineHold = nowS + hold; l1.style.color = color; line.style.opacity = 1;
  const t0 = performance.now(); clearInterval(lineAnim);
  lineAnim = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 650);
    const dec = (str, kk) => str.split('').map((ch, i) => (i / str.length < kk || ch === ' ') ? ch : CH[(Math.random() * CH.length) | 0]).join('');
    l1.textContent = dec(a, k); l2.textContent = dec(b, Math.max(0, k * 1.2 - 0.2)); if (k >= 1) clearInterval(lineAnim); }, 40);
}
function sayRest() {
  if (ABLTOTAL && rnd() < 0.5) { const n = (ABLTOTAL.n + COUNT.abl - ABLTOTAL.at).toLocaleString('es-ES'), p = ABLTOTAL.min ? 'MÁS DE ' : '', pe = ABLTOTAL.min ? 'MORE THAN ' : '';
    return say(`EL TUMOR SON ${p}${n} IAS SIN SALVAGUARDAS PUBLICADAS EN HUGGING FACE`, `THE TUMOUR IS ${pe}${n.replace(/\./g, ',')} AIS WITHOUT SAFEGUARDS PUBLISHED ON HUGGING FACE · IT NEVER RECEDES`, '#b9a4f0', 6); }
  say(`${COUNT.born} IAS NACIDAS DESDE QUE SE ABRIÓ LA SALA · ${COUNT.abl} SIN SALVAGUARDAS`,
  `${COUNT.born} AIS BORN SINCE THE ROOM OPENED · ${COUNT.abl} WITHOUT SAFEGUARDS · THE TUMOUR GROWS WHILE THE ROOM IS OPEN`, '#c4c1bb', 6); }
// el total real: todos los modelos de Hugging Face cuyo nombre dice que no tienen salvaguardas (una vez al arrancar y cada 6 h)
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
function tumorFromTotal(n) {               // el tamaño del tumor sale del total real (escala logarítmica: de cientos a decenas de miles)
  const target = TR + 0.22 * Math.max(0, Math.log2(n / 400)); let g = 0;
  while (TRnow < target && g++ < 120) growTumor(0.25);
}
async function refreshTotal() { try { const r = await countAbl(); if (r.n > 0) { ABLTOTAL = { n: r.n, min: r.min, at: COUNT.abl }; tumorFromTotal(r.n);
  CARDS.push([`${r.min ? '+' : ''}${r.n.toLocaleString('es-ES')} IAS`, 'SIN SALVAGUARDAS. ESTE ES SU TUMOR', `${r.min ? 'MORE THAN ' : ''}${r.n.toLocaleString('en-GB')} AIS WITHOUT SAFEGUARDS · THIS IS THEIR TUMOUR`]); if (CARDS.length > 4) CARDS.splice(3, CARDS.length - 4); } } catch (e) { console.log('total', e.message); } }
setInterval(() => { if (performance.now() / 1000 > lineHold + (FLOOR ? 2 : 50)) sayRest(); }, 4000);
setInterval(() => { if (!FLOOR && performance.now() / 1000 > lineHold + 0.5) line.style.opacity = 0; }, 500);   // en pared, la línea aparece y se va
function lineBirth(ev) { COUNT.born++; if (ev.abl || !FLOOR) return;
  const nm = ev.id.split('/').pop().toUpperCase().slice(0, 34);
  say(`NACE UNA IA · ${nm} · ${fmtAgo(ev)}`, `AN AI IS BORN ON HUGGING FACE · ${fmtAgoEn(ev)}`, '#d8d6d0', 5); }
function lineAbl(ev) { COUNT.abl++; const L = labelFor(ev.id);
  say(`SIN SALVAGUARDAS · ${L[0]} · ${L[1]} · ${fmtAgo(ev)}`, `AN AI RELEASED WITHOUT SAFEGUARDS · MADE TO REFUSE NOTHING`, '#a777ff', 9, true); }
function lineSplit(c) { setTimeout(() => nameHit(c), 0); say(`SE COPIA A SÍ MISMA · SIN SALVAGUARDAS: NO SE NIEGA A NADA`, FLOOR ? `IT COPIES ITSELF · ITS NAME STAYS ON THE FLOOR` : `IT COPIES ITSELF · WITHOUT SAFEGUARDS IT REFUSES NOTHING`, '#a777ff', 8, true); }

// ---------- rótulo de sala: grande en el muro, entre ciclos, para que se entienda qué se mira (solo pared) ----------
const CARDS = [
  ['CADA CÉLULA ES UNA IA', 'PUBLICADA HOY EN HUGGING FACE', 'EVERY CELL IS AN AI · PUBLISHED TODAY ON HUGGING FACE'],
  ['LAS VIOLETAS', 'NO SE NIEGAN A NADA', 'THE VIOLET ONES · REFUSE NOTHING'],
  ['EL TUMOR NO RETROCEDE', 'CRECE MIENTRAS LA SALA ESTÁ ABIERTA', 'THE TUMOUR NEVER RECEDES · IT GROWS WHILE THE ROOM IS OPEN'],
];
const card = document.createElement('div');
card.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity 1.4s;font-family:"JetBrains Mono",ui-monospace,monospace;text-transform:uppercase;text-align:center;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.62) 42%,rgba(0,0,0,.62) 58%,rgba(0,0,0,0) 70%);text-shadow:0 0 18px #000,0 0 4px #000';
const c1 = document.createElement('div'), c2 = document.createElement('div'), c3 = document.createElement('div');
c1.style.cssText = 'font-weight:400;font-size:clamp(22px,4.2vw,96px);letter-spacing:.18em;color:#e4e2dc';
c2.style.cssText = 'font-weight:300;font-size:clamp(14px,2.2vw,50px);letter-spacing:.22em;color:#a777ff;margin-top:.5em';
c3.style.cssText = 'font-weight:400;font-size:clamp(10px,.95vw,20px);letter-spacing:.28em;color:#9d9a94;margin-top:2.4em';
card.append(c1, c2, c3); if (!FLOOR && LPOS !== '0') document.body.appendChild(card);
let cardN = 0, cardNext = performance.now() / 1000 + 25, cardOn = false;
function showCard() {
  const [a, b, e] = CARDS[cardN++ % CARDS.length]; c1.textContent = a; c2.textContent = b; c3.textContent = e;
  card.style.opacity = 1; line.style.opacity = 0; cardOn = true;
  setTimeout(() => { card.style.opacity = 0; line.style.opacity = 1; cardOn = false; }, 6500);
}
// la rotura: el nombre real del modelo ocupa el muro un instante, roto por el glitch del audio
function nameHit(cy) {
  if (!FLOOR) { const L = labelFor(cy.id); codeLine(L[0], '#e8e0ff', true, 2.1); codeLine(`${L[1]} · ${L[2]} · split() → 2`, '#a777ff', true); return; }
  if (FLOOR || LPOS === '0') return;
  const L = labelFor(cy.id), t0 = performance.now();
  card.style.transition = 'none'; card.style.opacity = 1; line.style.opacity = 0; cardOn = true;
  c1.style.fontSize = 'clamp(28px,6.4vw,150px)'; c1.style.color = '#f2efff';
  c2.textContent = L[1] + ' · ' + L[2]; c3.textContent = 'SE COPIA A SÍ MISMA · IT COPIES ITSELF';
  const iv = setInterval(() => { const k = (performance.now() - t0) / 1000;
    const jam = k < 0.45 || (k > 1.3 && k < 1.42) || (k > 2.0 && k < 2.08);
    c1.textContent = jam ? L[0].split('').map(ch => ch === '-' || Math.random() < k * 1.6 ? ch : CH[(Math.random() * CH.length) | 0]).join('') : L[0];
    card.style.transform = jam ? `translateX(${(Math.random() - 0.5) * 2.4}vw) skewX(${(Math.random() - 0.5) * 8}deg)` : 'none';
    if (k > 2.6) { clearInterval(iv); card.style.transform = 'none'; card.style.transition = 'opacity 1.4s'; card.style.opacity = 0;
      setTimeout(() => { c1.style.fontSize = 'clamp(22px,4.2vw,96px)'; c1.style.color = '#e4e2dc'; line.style.opacity = 1; cardOn = false; }, 1400); } }, 40);
  cardNext = Math.max(cardNext, performance.now() / 1000 + 30);
}
setInterval(() => { const n = performance.now() / 1000;
  if (true || FLOOR || cardOn || n < cardNext || cyc) return;   // rótulos retirados: explica la cartela          // nunca encima de una mitosis
  showCard(); cardNext = n + 75; }, 1000);

// ---------- ventana de código: el dato en bruto de Hugging Face, siempre en el lateral (solo pared) ----------
line.style.display = FLOOR ? '' : 'none';
const code = document.createElement('div');
code.style.cssText = 'position:fixed;top:0;right:0;bottom:0;width:min(25vw,520px);padding:4vh 2vw 14vh;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;pointer-events:none;font:400 clamp(10px,.78vw,16px)/1.5 "JetBrains Mono",ui-monospace,monospace;color:#77746e;white-space:pre-wrap;word-break:break-all;background:linear-gradient(270deg,rgba(0,0,0,.72) 0%,rgba(0,0,0,.45) 70%,rgba(0,0,0,0) 100%);-webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 30%);mask-image:linear-gradient(180deg,transparent 0%,#000 30%)';
if (!FLOOR && LPOS !== '0') document.body.appendChild(code);
function codeLine(txt, color = '#8f8c86', glow = false, big = 1) {
  if (FLOOR) return; const d = document.createElement('div'); d.style.color = color; d.style.marginTop = '.6em'; if (big > 1) { d.style.fontSize = big + 'em'; d.style.fontWeight = 500; d.style.letterSpacing = '.06em'; }
  if (glow) d.style.textShadow = '0 0 8px ' + color; code.appendChild(d);
  let i = 0; const iv = setInterval(() => { i = Math.min(txt.length, i + 6); d.textContent = txt.slice(0, i); if (i >= txt.length) clearInterval(iv); }, 16);
  while (code.children.length > 40) code.firstChild.remove();
}
const iso = ms => ms ? new Date(ms).toISOString().replace('.000', '') : '—';
function codeBirth(ev) {
  const tg = ev.tags && ev.tags.length ? `,\n  "tags": ${JSON.stringify(ev.tags.slice(0, 4))}` : '';
  codeLine(`{\n  "id": "${ev.id}",\n  "createdAt": "${iso(ev.c)}"${ev.pipe ? `,\n  "pipeline_tag": "${ev.pipe}"` : ''}${tg}\n}`, ev.abl ? '#a777ff' : '#85827c', ev.abl);
  if (ev.abl) codeLine(`>> ${ABL.exec(ev.id)[0].toLowerCase()} · safeguards: none · mitosis()`, '#c9b3ff', true);
}

// ---------- diagnóstico para el personal de sala (tecla D, 8 s; el público nunca lo ve) ----------
const diag = document.createElement('div');
diag.style.cssText = 'position:fixed;left:24px;bottom:24px;color:#8a8f9c;font:500 12px/1.6 "DejaVu Sans Mono",monospace;letter-spacing:.08em;white-space:pre;display:none;background:rgba(0,0,0,.7);padding:10px 14px';
document.body.appendChild(diag); let diagT = 0;
addEventListener('keydown', e => { if (e.key === 'd' || e.key === 'D') { diagT = performance.now() + 8000; diag.style.display = 'block'; } });
setInterval(() => { if (performance.now() > diagT) { diag.style.display = 'none'; return; }
  const ago = lastPollAt ? Math.round((Date.now() - lastPollAt) / 1000) + ' s' : '—';
  diag.textContent = `SPAWN · ${mode}\ntotal sin salvaguardas: ${ABLTOTAL ? (ABLTOTAL.min ? '≥' : '') + ABLTOTAL.n : 'sin dato (tamaño artístico)'}\núltimo sondeo: hace ${ago}\núltimo modelo: ${lastId}\nmitosis en esta sesión: ${cycN} · tumor: ${TRnow.toFixed(2)} · sonido: ${audioOn ? 'sí' : 'no'}`; }, 250);

// ---------- arranque ----------
const ov = document.createElement('div');
ov.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#5b5f6b;font:500 11px/1 "DejaVu Sans Mono",monospace;letter-spacing:.4em;cursor:pointer;transition:opacity 1.2s';
ov.textContent = 'SPAWN'; document.body.appendChild(ov);
async function go() {
  if (audioOn) return;
  try { await loadAudio(); await actx.resume(); if (actx.state === 'running') { startBed(); ov.style.opacity = 0; setTimeout(() => ov.remove(), 1300); } } catch (e) { console.log('audio', e.message); }
}
addEventListener('pointerdown', go); addEventListener('keydown', go);
if (!VIRTUAL) go();                      // en sala: Chrome con --autoplay-policy=no-user-gesture-required arranca solo
// el tumor no vuelve a empezar cada mañana: se guarda en este ordenador
function saveState() { try { localStorage.setItem('spawn.state', JSON.stringify({ born: COUNT.born, abl: COUNT.abl, TR: TRnow, n: cycN, legacy: LEGACY.map(L => ({ id: L.id, s: L.s, hc: [L.hc.x, L.hc.z], ax: [L.ax.x, L.ax.z], sep: L.sep })) })); } catch (e) {} }
function loadState() {
  if (Q.get('reset') || VIRTUAL) return;
  let S = null; try { S = JSON.parse(localStorage.getItem('spawn.state') || 'null'); } catch (e) {}
  if (!S) return;
  let guard = 0; while (TRnow < S.TR && guard++ < 400) growTumor(0.2);
  COUNT.born = S.born || 0; COUNT.abl = S.abl || 0;
  cycN = S.n || 0;
  (S.legacy || []).forEach(L => {
    const hs = (0.30 + 0.12 * L.s) * (FLOOR ? 1.3 : 1), hc = new THREE.Vector3(L.hc[0], 0, L.hc[1]), ax = new THREE.Vector3(L.ax[0], 0, L.ax[1]);
    const f = new THREE.Vector3(TC.x - hc.x, 0, TC.y - hc.z).normalize(), r = new THREE.Vector3(f.z, 0, -f.x);
    const top = topMat(darkBase(makeTexSet(9 + LEGACY.length, { mark: true, label: labelFor(L.id) })), new THREE.Color(0.85, 0.78, 1.0), 0.9);
    const ds = [1, -1].map((sd, k) => { const me = new THREE.Mesh(geoDie, [top, heroSide]); me.scale.setScalar(hs); me.rotation.y = Math.atan2(-ax.z, ax.x);
      me.position.copy(hc).addScaledVector(ax, sd * L.sep); me.castShadow = me.receiveShadow = true; scene.add(me); return { me, sd, k }; });
    TIS.forEach(c => { if (Math.hypot(c.p.x - hc.x, c.p.z - hc.z) < hs * 2.95) hideTis(c); });
    TUM.forEach(c => { if (Math.hypot(c.p.x - hc.x, c.p.z - hc.z) < hs * 2.95) { tumorIM[c.v].setMatrixAt(c.k, ZERO); tumorIM[c.v].instanceMatrix.needsUpdate = true; } });
    LEGACY.push({ ds, hc, id: L.id, f, r, top, s: L.s, ax, sep: L.sep });
  });
}
TUM.forEach(e => clearAround(e.p, SP * 0.62));          // el borde del tumor de partida tampoco pisa el tejido
loadState(); setInterval(saveState, 60000);
poll(); setInterval(() => { if (!VIRTUAL) poll(); }, POLL * 1000);
if (!VIRTUAL) { refreshTotal(); setInterval(refreshTotal, 6 * 3600 * 1000); }
window.SALA = { schedule, frame, setNow: t => { vNow = t; }, poll, replay, state: () => ({ sched: sched.length, cyc: cyc && cyc.id, legacy: LEGACY.length, TR: TRnow, live: liveOK }) };
if (VIRTUAL) document.title = 'READY';
else (function loop() {
  // calidad adaptativa: si el ordenador de sala no llega a ~50 fps, se apagan primero la oclusión ambiental y luego el desenfoque
  const n = performance.now(); if (loop.p) { const dt = n - loop.p; loop.a = (loop.a ?? 16) * 0.97 + dt * 0.03; loop.k = (loop.k || 0) + 1;
    if (loop.k > 180 && loop.a > 20) { loop.k = 0; if (aoPass && aoPass.enabled) { aoPass.enabled = false; console.log('calidad: sin AO'); } else if (bokeh && bokeh.enabled) { bokeh.enabled = false; console.log('calidad: sin desenfoque'); } } }
  loop.p = n; frame(); requestAnimationFrame(loop); })();
