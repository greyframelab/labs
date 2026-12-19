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
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fit = (txt, weight, size, maxW, y) => { let s = size; do { ctx.font = `${weight} ${s}px "DejaVu Sans Mono", monospace`; s -= 2; } while (ctx.measureText(txt).width > maxW && s > 10); ctx.fillText(txt, c, y); };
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
const recentSpots = recent.map(() => [-2.6 + rnd() * 2.4, -1.0 + rnd() * 2.6]);
const tissue = [...Array(NV)].map(() => []), tumor = [...Array(NV)].map(() => []), recentCells = [];
const dummy = new THREE.Object3D();
for (let j = -Math.ceil(RAD / (SP * 0.866)); j <= Math.ceil(RAD / (SP * 0.866)); j++)
  for (let i = -Math.ceil(RAD / SP); i <= Math.ceil(RAD / SP); i++) {
    const x = (i + (j & 1) * 0.5) * SP + (rnd() - 0.5) * SP * 0.12, z = j * SP * 0.866 + (rnd() - 0.5) * SP * 0.12;
    if (Math.hypot(x, z) > RAD) continue;
    if (Math.hypot(x - HC.x, z - HC.z) < HS * 2.05) continue;            // las vecinas se apartan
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
    if (Math.hypot(x - HC.x, z - HC.z) < HS * 2.0) continue;
    const mound = TR * 0.20 * Math.pow(Math.max(0, 1 - d / (TR * 1.1)), 1.1);
    const r = sp * (0.45 + 0.08 * rnd());
    const y = layer * r * 0.32 + mound * (0.6 + 0.4 * rnd());
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.5));
    tumor[Math.floor(rnd() * NV)].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, r, r)));
  }
}
function addInstanced(list, mats) {
  list.forEach((arr, v) => { if (!arr.length) return;
    const im = new THREE.InstancedMesh(geoDie, mats[v], arr.length); arr.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true; im.receiveShadow = true; scene.add(im); });
}
addInstanced(tissue, matTissue); addInstanced(tumor, matTumor);
recentCells.forEach(c => { const mats = matRecent[c.v].map(m => m.clone()); mats[0].emissiveIntensity = 0.25 + 1.6 * c.glow; c.mat = mats[0];
  const me = new THREE.Mesh(geoDie, mats); me.applyMatrix4(c.m); me.castShadow = me.receiveShadow = true; scene.add(me); });

// ---------- oblea ----------
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d');
  x.fillStyle = '#060607'; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = '#1a1b1f'; x.lineWidth = 2;
  for (let k = 0; k <= 1024; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 1024); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(1024, k); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.22, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
}

