// VØID_LOOM · LEDGER — la ESCENA.
// Una megaciudad en cañón, de noche y bajo la lluvia, que construye el dinero. Todo lo que brilla es dato real:
//   VENTANAS   cada transacción que llega enciende una ventana (ámbar) en una fachada
//   CARTELES   las transacciones se escriben en neón: importe en BTC (alto ∝ importe) y su huella (txid)
//   PLACAS     fragmentos de huella grabados en las fachadas
//   BLOQUE     el gran cartel que cruza la calle: número de bloque y transacciones; cuando se cierra uno real,
//              una planta entera de la ciudad se enciende a la vez (la planta nueva) y cae polvo de chispas
// Imagen: negro, hormigón mojado, luz fría secundaria y un único acento ámbar. Sin texto sobre la imagen: el texto es neón de la ciudad.
import * as THREE from './vendor/three.js';

export const WC = 9;                        // media anchura del cañón (m)
export const CALIDAD = { ALTA: { px: 1, lluvia: 3600, bloom: 1 }, MEDIA: { px: 0.8, lluvia: 2400, bloom: 1 }, BAJA: { px: 0.6, lluvia: 1400, bloom: 0.8 } };
const AMBAR = new THREE.Color(1.0, 0.45, 0.08), FRIO = new THREE.Color(0.7, 0.74, 0.8);
const N_CART = 40, N_PLACA = 44, N_VENT = 160, BAND0 = 44;
const FUENTE = '700 1px ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace';
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const btc = (sat) => sat / 1e8;
export function etiqueta(v) { const b = btc(v); return b >= 0.01 ? b.toFixed(2) + 'BTC' : String(v).slice(0, 7) + 'SAT'; }
const mil = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ------------------------------------------------------------ shaders
const VTX = `varying vec3 vW; varying vec3 vN;
void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const NIEBLA = `uniform vec3 fogC; uniform float fogK, espejo;
vec3 niebla(vec3 c, vec3 w){ float d = length(w - cameraPosition); float f = 1.0 - exp(-d * fogK);
  vec3 fc = fogC * (0.55 + 0.45 * clamp(1.0 - abs(w.y) / 90.0, 0.0, 1.0)); return mix(c, fc, f); }
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`;
const FACHADA = `uniform float t, bandA, bandY; ${NIEBLA}
varying vec3 vW; varying vec3 vN;
void main(){
  vec3 n = normalize(vN), w = vW; w.y = abs(w.y); float side = sign(w.x);
  vec3 base = vec3(0.014, 0.014, 0.016) * (0.65 + 0.7 * h3(floor(w * vec3(0.0, 1.3, 0.45))));
  vec3 e = vec3(0.0);
  if (abs(n.x) > 0.5) {
    float fl = floor(w.y / 3.0), bb = floor(w.z / 2.3), fy = fract(w.y / 3.0), fb = fract(w.z / 2.3);
    float win = step(0.22, fy) * step(fy, 0.86) * step(0.14, fb) * step(fb, 0.86);
    float r = h3(vec3(bb, fl, side));
    float blind = 0.35 + 0.65 * step(0.3, fract(fy * 11.0)), grad = 0.4 + 0.6 * fy;
    float litw = step(0.45, r) * step(r, 0.95) * (r - 0.45) * 2.4;
    float lita = step(0.978, r) * (0.8 + 0.2 * sin(t * (2.0 + r * 9.0) + r * 40.0));
    vec3 cw = vec3(0.70, 0.74, 0.80), ca = vec3(1.0, 0.45, 0.08);
    e += win * blind * grad * (cw * litw + ca * lita * 3.2);
    float inb = step(bandY, w.y) * step(w.y, bandY + 6.0) * bandA;
    e += win * blind * ca * inb * 5.0 + ca * inb * step(fy, 0.1) * 8.0;
    float shop = step(0.3, w.y) * step(w.y, 3.6), slat = 0.25 + 0.75 * step(0.35, fract(w.y * 7.0));
    e += shop * step(0.42, r) * slat * r * mix(cw * 0.9, ca, step(0.82, r)) * 0.9;
    e += cw * step(0.87, h3(vec3(fl, floor(w.z / 9.0), side * 3.0))) * step(fy, 0.035) * 3.0;
  }
  vec3 c = base * (0.35 + 0.65 * max(n.y, 0.0)) * (abs(n.y) > 0.5 ? 0.35 : 1.0) + e;
  gl_FragColor = vec4(niebla(c, vW), 1.0) * vec4(vec3(espejo), 1.0);
}`;
const METAL = `${NIEBLA} varying vec3 vW; varying vec3 vN;
void main(){ vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float fr = pow(1.0 - abs(dot(n, v)), 4.0);
  vec3 c = vec3(0.016, 0.016, 0.018) * (0.5 + 0.5 * max(n.y, 0.0)) + fogC * fr * 0.9;
  gl_FragColor = vec4(niebla(c, vW) * espejo, 1.0); }`;
const CALLE = `uniform float t; ${NIEBLA} varying vec3 vW; varying vec3 vN;
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h3(vec3(i, 0.0)), h3(vec3(i + vec2(1, 0), 0.0)), f.x), mix(h3(vec3(i + vec2(0, 1), 0.0)), h3(vec3(i + vec2(1, 1), 0.0)), f.x), f.y); }
void main(){ vec2 p = vW.xz;
  float pud = smoothstep(0.45, 0.6, vn(p * 0.35) * 0.65 + vn(p * 1.3) * 0.35);              // charcos
  vec2 cell = floor(p * 1.6), fc = fract(p * 1.6) - 0.5; float ph = h3(vec3(cell, 1.0));      // gotas que rompen el reflejo
  float rt = fract(t * 0.9 + ph); float ring = smoothstep(0.06, 0.0, abs(length(fc) - rt * 0.5)) * (1.0 - rt) * step(0.6, ph);
  float a = mix(0.8, 0.22, pud) + ring * 0.25;
  vec3 c = vec3(0.006, 0.006, 0.007);
  gl_FragColor = vec4(niebla(c, vW), clamp(a, 0.0, 1.0)); }`;
const NEON = `uniform sampler2D map; uniform float lum, on; ${NIEBLA} varying vec2 vUv; varying vec3 vW;
void main(){ vec3 c = texture2D(map, vUv).rgb * lum * on; gl_FragColor = vec4(niebla(c, vW) * espejo, 1.0); }`;
const VTX_UV = `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

// ------------------------------------------------------------ neón en lienzo (el dato escrito)
function lienzoNeon(lines, W, H, vertical, tenue) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  pintaNeon(c, lines, W, H, vertical, tenue); return cv;
}
function pintaNeon(c, lines, W, H, vertical, tenue) {
  c.fillStyle = '#040302'; c.fillRect(0, 0, W, H);
  const col = tenue ? '#c4601a' : '#ff8a1c';
  c.strokeStyle = col; c.lineWidth = Math.max(3, W * 0.03); c.shadowColor = col; c.shadowBlur = W * 0.06;
  c.strokeRect(c.lineWidth, c.lineWidth, W - 2 * c.lineWidth, H - 2 * c.lineWidth);
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (vertical) {
    const ch = [...lines[0]], step = (H - W * 0.4) / ch.length, fs = Math.min(W * 0.7, step * 0.92);
    c.font = FUENTE.replace('1px', fs + 'px');
    ch.forEach((k, i) => c.fillText(k, W / 2, W * 0.2 + step * (i + 0.5)));
  } else {
    const fs = Math.min(H / (lines.length * 1.3), W / (Math.max(...lines.map((l) => l.length)) * 0.66));
    c.font = FUENTE.replace('1px', fs + 'px');
    lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  }
}

export function crearEscena({ canvas, w, h, calidad = 'ALTA', seed = 978749, preservar = false } = {}) {
  const Q = CALIDAD[calidad] || CALIDAD.ALTA, R = mulberry(seed);
  const rr = (a, b) => a + (b - a) * R();
  // el búfer solo se preserva para capturas (pelicula): en vivo costaba una copia a pantalla completa por frame
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preservar });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(new THREE.Color(0.045, 0.04, 0.035), 1);   // el fondo del cañón es niebla, no negro
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, w / h, 0.1, 900);
  const U = { t: { value: 0 }, fogC: { value: new THREE.Color(0.10, 0.085, 0.07) }, fogK: { value: 0.017 }, espejo: { value: 1 }, bandA: { value: 0 }, bandY: { value: BAND0 } };
  const UE = { ...U, espejo: { value: 0.8 } };                    // el reflejo en el asfalto es más tenue
  const mat = (frag, u, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VTX, fragmentShader: frag, uniforms: u, ...extra });
  const mFach = mat(FACHADA, U), mFachE = mat(FACHADA, UE, { side: THREE.BackSide });
  const mMet = mat(METAL, U), mMetE = mat(METAL, UE, { side: THREE.BackSide });
  const espejo = new THREE.Group(); espejo.scale.y = -1; scene.add(espejo);

  // ---------------------------------------------------------- edificios, jaulas, aires, tuberías (instanciados; el reflejo comparte matrices)
  const caja = new THREE.BoxGeometry(1, 1, 1), tubo = new THREE.CylinderGeometry(1, 1, 1, 8);
  const edif = [], piezas = [], tubos = [];
  for (const side of [-1, 1]) {
    let z = -40;
    while (z < 480) {
      const wd = rr(5, 14), top = rr(95, 205), sb = R() * 1.5, xf = side * (WC + sb);
      edif.push([xf + side * 7, top / 2, z + wd / 2, 14, top, wd - 0.05]);
      for (let f = 0; f * 3 < Math.min(top, 120); f++) for (let b = 0; b * 2.3 < wd - 1; b++) {
        const q = R(), zz = z + 0.5 + b * 2.3 + 1.15;
        if (q < 0.3) piezas.push([xf - side * 0.4, f * 3 + 1.25, zz, 0.8, 2.3, 2.0]);
        else if (q < 0.42) piezas.push([xf - side * 0.25, f * 3 + 0.8, zz + 0.4, 0.5, 0.5, 0.75]);
      }
      if (R() < 0.5) for (let f = 2; f < Math.min(top, 120) / 3; f += 2 + Math.floor(R() * 3)) {
        piezas.push([xf - side * 0.6, f * 3 + 0.05, z + wd / 2, 1.2, 0.12, wd - 0.3]);
        piezas.push([xf - side * 1.18, f * 3 + 0.6, z + wd / 2, 0.04, 1.1, wd - 0.3]);
      }
      for (let k = 0; k < wd / 3; k++) if (R() < 0.55) { const r = 0.06 + R() * 0.14; tubos.push([xf - side * (0.18 + R() * 0.25), top / 2, z + 0.6 + R() * (wd - 1.2), r, top, r]); }
      z += wd;
    }
  }
  function instancias(geo, lista, m, mE) {
    const a = new THREE.InstancedMesh(geo, m, lista.length), M = new THREE.Matrix4();
    lista.forEach(([x, y, z, sx, sy, sz], i) => { M.makeScale(sx, sy, sz).setPosition(x, y, z); a.setMatrixAt(i, M); });
    a.frustumCulled = false; scene.add(a);
    const b = new THREE.InstancedMesh(geo, mE, lista.length); b.instanceMatrix = a.instanceMatrix; b.frustumCulled = false; espejo.add(b);
    return a;
  }
  instancias(caja, edif, mFach, mFachE); instancias(caja, piezas, mMet, mMetE); instancias(tubo, tubos, mMet, mMetE);

  // calle mojada: deja ver el reflejo donde hay charcos
  const calle = new THREE.Mesh(new THREE.PlaneGeometry(2 * WC + 6, 900), new THREE.ShaderMaterial({ vertexShader: VTX, fragmentShader: CALLE, uniforms: U, transparent: true }));
  calle.rotation.x = -Math.PI / 2; calle.position.set(0, 0, 400); calle.renderOrder = 2; scene.add(calle);

  // cables que cruzan el cañón
  const cab = [];
  for (let k = 0; k < 70; k++) { const yb = rr(8, 70), zb = rr(-10, 430), sag = rr(0.6, 3.2);
    for (let j = 0; j < 24; j++) { const s0 = j / 24, s1 = (j + 1) / 24; for (const s of [s0, s1]) cab.push(-WC + 2 * WC * s, yb - sag * 4 * s * (1 - s), zb); } }
  const gCab = new THREE.BufferGeometry(); gCab.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
  scene.add(new THREE.LineSegments(gCab, new THREE.LineBasicMaterial({ color: 0x0c0b0a })));

  // ---------------------------------------------------------- neón: carteles (transacciones), placas (huellas), el bloque
  const pl1 = new THREE.PlaneGeometry(1, 1);
  function neon(cv, lum) {
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const u = { map: { value: tex }, lum: { value: lum }, on: { value: 1 }, fogC: U.fogC, fogK: U.fogK, espejo: U.espejo };
    const uE = { ...u, espejo: UE.espejo };
    const a = new THREE.Mesh(pl1, new THREE.ShaderMaterial({ vertexShader: VTX_UV, fragmentShader: NEON, uniforms: u, side: THREE.DoubleSide }));
    const b = new THREE.Mesh(pl1, new THREE.ShaderMaterial({ vertexShader: VTX_UV, fragmentShader: NEON, uniforms: uE, side: THREE.DoubleSide }));
    scene.add(a); espejo.add(b); return { a, b, tex, u, cv };
  }
  const coloca = (n, x, y, z, sx, sy, ry) => { for (const m of [n.a, n.b]) { m.position.set(x, y, z); m.scale.set(sx, sy, 1); m.rotation.set(0, ry, 0); } };
  const carteles = [];
  for (let i = 0; i < N_CART; i++) {
    const side = i % 2 ? 1 : -1, vert = i % 3 !== 2, z = 6 + i * 8 + rr(-2, 2), y = rr(4.5, 20) + (i % 5) * 1.2;
    const W2 = vert ? 128 : 512, H2 = vert ? 640 : 220;
    const n = neon(lienzoNeon(['—'], W2, H2, vert), 5);
    const sx = vert ? 1.0 : 3.6, sy = vert ? 5.0 : 1.55;
    coloca(n, side * (WC - 0.8 - sx / 2), y, z, sx, sy, Math.PI);
    const brazo = new THREE.Mesh(caja, mMet); brazo.scale.set(sx + 0.8, 0.14, 0.14); brazo.position.set(side * (WC - 0.4 - sx / 2), y + sy / 2 + 0.12, z); scene.add(brazo);
    carteles.push({ ...n, side, vert, W2, H2, x: side * (WC - 0.8 - sx / 2), y, z, sx, sy, t0: -9, tx: null });
  }
  const placas = [];
  for (let i = 0; i < N_PLACA; i++) {
    const side = i % 2 ? 1 : -1, z = 4 + i * 7 + rr(-2, 2), y = rr(4.5, 18);
    const n = neon(lienzoNeon(['——'], 384, 96, false, true), 3.2);
    coloca(n, side * (WC - 0.1), y, z, 2.6, 0.65, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    placas.push({ ...n, side, y, z });
  }
  const VIGA_Z = 62, VIGA_Y = 19.6;
  const viga = new THREE.Mesh(caja, mMet); viga.scale.set(2 * WC + 4, 1.6, 1.2); viga.position.set(0, VIGA_Y - 2.3, VIGA_Z); scene.add(viga);
  const bloqueN = neon(lienzoNeon(['— — —', '— TX'], 1024, 266, false), 7);
  coloca(bloqueN, 0, VIGA_Y, VIGA_Z - 0.7, 13.5, 3.5, Math.PI);

  // ventanas vivas: cada transacción enciende una (ámbar) y se apaga despacio
  const gV = new THREE.InstancedMesh(pl1, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N_VENT);
  gV.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N_VENT * 3), 3); gV.frustumCulled = false; scene.add(gV);
  const vent = Array.from({ length: N_VENT }, () => ({ t0: -99, k: 1 }));
  let iV = 0;

  // chispas de la planta nueva
  const NCH = 900, chP = new Float32Array(NCH * 3), chV = new Float32Array(NCH * 3), chB = [];
  for (let i = 0; i < NCH; i++) chB.push([rr(-WC, WC), rr(0, 6), rr(30, 200), rr(-0.4, 0.4), rr(-3, -0.5), rr(-0.4, 0.4)]);
  const gCh = new THREE.BufferGeometry(); gCh.setAttribute('position', new THREE.BufferAttribute(chP, 3));
  const mCh = new THREE.PointsMaterial({ color: AMBAR.clone().multiplyScalar(3), size: 0.18, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(gCh, mCh));

  // lluvia: estelas casi verticales alrededor de la cámara
  const NL = Q.lluvia, lP = new Float32Array(NL * 6), lS = [];
  for (let i = 0; i < NL; i++) lS.push([rr(-1, 1), rr(0, 1), rr(-1, 1), rr(0.7, 1.3)]);
  const gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.BufferAttribute(lP, 3));
  const mL = new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.52, 0.48), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending });
  const lluvia = new THREE.LineSegments(gL, mL); lluvia.frustumCulled = false; scene.add(lluvia);

  // ---------------------------------------------------------- post: bloom HDR, tone map, viñeta, aberración mínima, grano sutil, corte
  const composer = new THREE.EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(w, h);
  composer.addPass(new THREE.RenderPass(scene, cam));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.8 * Q.bloom, 0.8, 0.58); composer.addPass(bloom);
  const fin = new THREE.ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, res: { value: new THREE.Vector2(w, h) }, cut: { value: 0 }, flash: { value: 0 }, agua: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t, cut, flash, agua; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec2 uv = vUv, px = 1.0 / res; float band = floor(uv.y * 28.0);
        uv.x += cut * (h(vec2(band, floor(t * 30.0))) - 0.5) * 0.07 * step(0.5, h(vec2(band * 3.1, floor(t * 30.0))));
        uv += agua * 0.004 * vec2(sin(uv.y * 40.0 + t * 3.0), cos(uv.x * 30.0 + t * 2.0));
        vec2 ca = (vUv - 0.5) * 0.0012 + vec2(px.x * 5.0 * cut, 0.0);
        vec3 c = vec3(texture2D(tDiffuse, uv + ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ca).b);
        vec3 st = vec3(0.0); for (int k = 1; k < 18; k++) st = max(st, texture2D(tDiffuse, uv + vec2(0.0, float(k) * 6.0 * px.y)).rgb * exp(-float(k) / 7.0));
        c += st * 0.12;                                                     // la lluvia arrastra la luz hacia abajo
        c += vec3(1.0, 0.6, 0.2) * flash * 0.35;
        c = 1.0 - exp(-c * 1.45); c = pow(c, vec3(1.02));
        c = mix(c, c * vec3(0.75, 0.82, 1.0), agua * 0.5);
        vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.9;
        float l = dot(c, vec3(0.299,0.587,0.114));
        c += (h(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.02 * (1.0 - smoothstep(0.05, 0.4, l));
        gl_FragColor = vec4(clamp(c, 0.0, 0.95), 1.0); }`,
  });
  composer.addPass(fin);

  // ---------------------------------------------------------- dato → ciudad
  let iC = 0, iP = 0, bloq = { height: 0, tx_count: 0, t: -99 }, nBloques = 0;
  function tx(d, t) {
    // ventana: una fachada al azar, a la altura de la calle o de los primeros pisos
    const v = vent[iV], side = R() < 0.5 ? -1 : 1, M = new THREE.Matrix4();
    const zz = Math.floor(rr(0, 300) / 2.3) * 2.3 + 1.15, fl = Math.floor(rr(1, 30));
    M.makeRotationY(side > 0 ? -Math.PI / 2 : Math.PI / 2).setPosition(side * (WC - 0.02), fl * 3 + 1.62, zz); M.scale(new THREE.Vector3(1.66, 1.9, 1));
    gV.setMatrixAt(iV, M); gV.instanceMatrix.needsUpdate = true; v.t0 = t; v.k = 0.6 + Math.min(2.4, Math.log10(d.value / 1e4 + 1) * 0.5); iV = (iV + 1) % N_VENT;
    // cartel: el más viejo pasa a ser la nueva transacción
    const c = carteles[iC]; iC = (iC + 1) % N_CART;
    const lab = etiqueta(d.value), lines = c.vert ? [lab] : [lab, d.txid.slice(0, 10)];
    pintaNeon(c.cv.getContext('2d'), lines, c.W2, c.H2, c.vert); c.tex.needsUpdate = true; c.t0 = t; c.tx = d;
    c.u.lum.value = Math.min(5.2, 3.6 + 0.35 * Math.log10(d.value / 1e4 + 1));
    const p = placas[iP]; iP = (iP + 1) % N_PLACA;
    pintaNeon(p.cv.getContext('2d'), [d.txid.slice(10, 18)], 384, 96, false, true); p.tex.needsUpdate = true;
    return { cartel: carteles.indexOf(c), x: c.x, y: c.y, z: c.z, side: c.side };
  }
  function bloque(b, t, inicial) {
    bloq = { ...b, t: inicial ? -99 : t };
    pintaNeon(bloqueN.cv.getContext('2d'), [mil(b.height), mil(b.tx_count) + ' TX'], 1024, 266, false); bloqueN.tex.needsUpdate = true;
    if (!inicial) { nBloques++; U.bandY.value = BAND0 + (nBloques % 12) * 6; for (let i = 0; i < NCH; i++) chB[i][1] = rr(0, 6); }
  }

  // ---------------------------------------------------------- cámara: el director manda el plano
  const tgt = new THREE.Vector3();
  function camara(t, plan) {
    const p = plan || { tipo: 'CALLE', t0: 0, dur: 20, s: 1 }, u = Math.max(0, t - p.t0), s = p.s || 1;
    let pos, look, fov = 60;
    const z0 = ((s * 97) % 160) - 20;
    if (p.tipo === 'CARTEL' && p.c) { const c = p.c; pos = [c.x - c.side * (6.5 - u * 0.15), c.y - 2.8 + u * 0.08, c.z - 12 + u * 0.35]; look = [c.x, c.y, c.z]; fov = 42; }
    else if (p.tipo === 'VENTANA') { const sd = s % 2 ? 1 : -1; pos = [sd * (WC - 5.5), 9 + (s % 4) * 3 + u * 0.12, z0 + u * 0.6]; look = [sd * WC, 12 + (s % 4) * 3, z0 + 22 + u * 0.6]; fov = 48; }
    else if (p.tipo === 'CHARCO') { pos = [1.1, 0.32, z0 + u * 0.9]; look = [0, -0.4, z0 + 45 + u * 0.9]; fov = 66; }
    else if (p.tipo === 'CABLES') { const x = -WC * 0.75 + (u / p.dur) * WC * 1.5; pos = [x, 22 + Math.sin(u * 0.3), z0]; look = [x * 0.6, 21, z0 + 38]; fov = 54; }
    else if (p.tipo === 'CONTRAPICADO') { pos = [2.2, 2.6 + u * 0.05, VIGA_Z - 15 + u * 0.25]; look = [0, VIGA_Y + 1.5, VIGA_Z]; fov = 74; }
    else if (p.tipo === 'AZOTEA') { const by = U.bandY.value; pos = [-3 + u * 0.3, by + 5, 70 + u * 1.2]; look = [WC, by + 2, 110 + u * 1.2]; fov = 58; }
    else if (p.tipo === 'CENIT') { pos = [0.5, 150 - u * 1.2, -30 + u * 2.2]; look = [0, 18, 120 + u * 2.2]; fov = 46; }
    else { pos = [1.3 + Math.sin(u * 0.2) * 0.4, 5 + Math.sin(u * 0.13) * 0.6, z0 + u * 1.6]; look = [0, 12, z0 + 50 + u * 1.6]; }
    // temblor del impacto
    const k = Math.max(0, 1 - (t - bloq.t) / 2.2), sh = k * k * 0.5;
    pos = pos.map((v, i) => v + sh * Math.sin(t * (37 + i * 11) + i));
    if (w < h) fov *= 1.45;
    cam.fov = fov; cam.aspect = w / h; cam.position.set(...pos); cam.lookAt(tgt.set(...look)); cam.updateProjectionMatrix();
    return pos;
  }

  const Ctmp = new THREE.Color();
  function frame(t, plan) {
    U.t.value = t; fin.uniforms.t.value = t;
    const pos = camara(t, plan);
    // planta nueva: destello y luz que se queda encendida un tiempo
    const ub = t - bloq.t;
    U.bandA.value = ub < 0 ? 0 : ub < 0.25 ? ub / 0.25 * 1.1 : Math.max(0, 1.1 * Math.exp(-(ub - 0.25) / 3.5)) + (ub < 90 ? 0.25 * (1 - ub / 90) : 0);
    fin.uniforms.flash.value = ub >= 0 && ub < 0.5 ? 1 - ub / 0.5 : 0;
    fin.uniforms.agua.value = ub > 0.3 && ub < 3.4 ? Math.sin(Math.min(1, (ub - 0.3) / 3.1) * Math.PI) : 0;
    fin.uniforms.cut.value = plan && plan.corte && t - plan.t0 >= 0 && t - plan.t0 < 0.12 ? 1 - (t - plan.t0) / 0.12 : 0;
    // chispas
    mCh.opacity = ub >= 0 && ub < 8 ? Math.min(1, ub * 4) * (1 - ub / 8) : 0;
    if (mCh.opacity > 0) { for (let i = 0; i < NCH; i++) { const b = chB[i]; chP[i * 3] = b[0] + b[3] * ub; chP[i * 3 + 1] = U.bandY.value + b[1] + b[4] * ub - 4.9 * ub * ub * 0.15; chP[i * 3 + 2] = b[2] + b[5] * ub; } gCh.attributes.position.needsUpdate = true; }
    // ventanas vivas
    const C = Ctmp;
    for (let i = 0; i < N_VENT; i++) { const a = t - vent[i].t0, e = a < 0 ? 0 : a < 0.08 ? a / 0.08 : Math.exp(-(a - 0.08) / 6); C.copy(AMBAR).multiplyScalar(e * 3.2 * vent[i].k); gV.setColorAt(i, C); }
    gV.instanceColor.needsUpdate = true;
    // carteles: se encienden con parpadeo de neón
    for (const c of carteles) { const a = t - c.t0; c.u.on.value = a < 0 || a > 0.7 ? 1 : (Math.sin(a * 90) > 0.2 ? 1 : 0.15) * Math.min(1, a / 0.7 + 0.2); }
    // lluvia alrededor de la cámara (determinista en t)
    const BX = 18, BY = 26, BZ = 30, vy = 22;
    for (let i = 0; i < NL; i++) { const s = lS[i]; let y = ((s[1] * BY - t * vy * s[3]) % BY + BY) % BY;
      const x = pos[0] + s[0] * BX, z = pos[2] + 12 + s[2] * BZ, yy = pos[1] - BY / 2 + y, L = 0.55 * s[3];
      const o = i * 6; lP[o] = x; lP[o + 1] = yy; lP[o + 2] = z; lP[o + 3] = x + 0.03; lP[o + 4] = yy - L; lP[o + 5] = z; }   // sin arrays temporales: 3 600 gotas por frame
    gL.attributes.position.needsUpdate = true;
    composer.render();
  }

  return {
    tx, bloque, frame,
    cartel: (i) => carteles[i], bloqueInfo: () => bloq,
    resize(W2, H2) { w = W2; h = H2; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h); fin.uniforms.res.value.set(w, h); },
    info: () => ({ carteles: N_CART, ventanas: N_VENT, edificios: edif.length, piezas: piezas.length }),
  };
}
