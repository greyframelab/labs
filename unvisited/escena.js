// VØID_LOOM · UNVISITED — la ESCENA.
// Cada certificado elegido se levanta como una sala y lo mide un escáner LiDAR que gira 360°: los puntos nacen por ángulo,
// la intensidad cae con la distancia y deja los anillos de un escaneo real. El nombre del dominio queda grabado en el suelo.
// Bajo el edificio, el REGISTRO: el libro de todos los certificados que llegan (6 por fila, una fila cada 0,2 s).
// DESMONTAJE: las salas más viejas se deshacen (en el orden inverso al que se midieron) y dejan sitio a las nuevas.
// Imagen: negro, puntos blancos, rojo solo para el impostor. Sin texto sobre la imagen: el texto es materia del edificio.
import * as THREE from './vendor/three.js';

export const H = 1.05, SLAB = 0.07, SCAN = 2.2, MUERTE = 6;
export const CALIDAD = { ALTA: { q: 1, nmax: 7500000 }, MEDIA: { q: 0.6, nmax: 4600000 }, BAJA: { q: 0.36, nmax: 2800000 } };
const VIVAS = 150;                               // salas en pie a la vez (igual en todas las calidades: el edificio es el mismo)
const ACC = new THREE.Color(0xff1a1a);
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function crearEscena({ canvas, w, h, calidad = 'ALTA', seed = 33, preservar = false } = {}) {
  const Q = CALIDAD[calidad] || CALIDAD.ALTA, q = Q.q, NMAX = Q.nmax;
  const R = mulberry(seed), RS = mulberry(seed * 7 + 3);
  const rr = (a, b) => a + (b - a) * R(), pick = (a) => a[Math.floor(R() * a.length)], rnd = () => RS();

  // ------------------------------------------------------------ arquitectura (determinista: solo depende del orden de las salas)
  const salas = [], porId = new Map(), occ = new Map();
  const key = (x, z, y) => x + ',' + z + ',' + y;
  const celdas = (r, f) => { for (let k = 0; k < r.h; k++) for (let i = 0; i < r.w; i++) for (let j = 0; j < r.d; j++) f(key(r.x + i, r.z + j, r.y + k)); };
  function libre(x, z, y, w, d, hh) {
    for (let k = 0; k < hh; k++) for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
      if (occ.has(key(x + i, z + j, y + k))) return false;
      if (Math.abs(x + i) > 8 || Math.abs(z + j) > 8) return false;
    }
    return true;
  }
  const vivas = () => salas.filter((r) => !r.muerta);
  let desmontadas = 0;
  function mata(r, t) { if (r.muerta) return; r.muerta = t; desmontadas++; celdas(r, (k) => { if (occ.get(k) === r) occ.delete(k); }); marcaMuerte(r, t); }
  function coloca(p) {
    const imp = p.kind === 'impostor', wild = p.kind === 'comodin';
    const big = p.san > 25, paid = !/let.?s encrypt|google trust|zerossl|amazon|cloudflare/i.test(p.issuer || '');
    const vs = vivas();
    const model = imp && vs.length ? vs[Math.floor(R() * vs.length)] : null;
    for (let intento = 0; intento < 3; intento++) {
      const vs2 = vivas();
      for (let tries = 0; tries < 120; tries++) {
        const base = vs2.length ? vs2[Math.max(0, vs2.length - 1 - Math.floor(Math.pow(R(), 1.8) * vs2.length))] : null;
        let w = model ? model.w : wild ? 1 : big ? pick([3, 4]) : pick([1, 2, 2, 3]);
        let d = model ? model.d : wild ? pick([4, 5]) : big ? pick([3, 4]) : pick([1, 2, 2, 3]);
        if (wild && R() < 0.5) [w, d] = [d, w];
        const hh = model ? model.h : (big || paid) && R() < 0.6 ? 2 : 1;
        if (!base) { if (libre(-1, -1, 0, w, d, hh)) return crea(p, -1, -1, 0, w, d, hh, imp, wild, paid, model); continue; }
        let y = base.y + (R() < 0.2 && base.y < 2 ? base.h : 0);
        if (R() < 0.1 && base.y > 0) y = base.y - 1;
        if (hh === 2) y = Math.min(y, 1);
        let x, z;
        if (y > base.y) { x = base.x + Math.floor(rr(-1, base.w)); z = base.z + Math.floor(rr(-1, base.d)); }
        else {
          const side = Math.floor(R() * 4);
          if (side === 0) { x = base.x + base.w; z = base.z + Math.floor(rr(-d + 1, base.d)); }
          if (side === 1) { x = base.x - w; z = base.z + Math.floor(rr(-d + 1, base.d)); }
          if (side === 2) { z = base.z + base.d; x = base.x + Math.floor(rr(-w + 1, base.w)); }
          if (side === 3) { z = base.z - d; x = base.x + Math.floor(rr(-w + 1, base.w)); }
        }
        if (!libre(x, z, y, w, d, hh)) continue;
        return crea(p, x, z, y, w, d, hh, imp, wild, paid, model);
      }
      // no cabe: se desmontan las tres salas más viejas y se vuelve a intentar
      vivas().slice(0, 3).forEach((r) => mata(r, p.tb));
    }
    return null;
  }
  function crea(p, x, z, y, w, d, hh, imp, wild, paid, model) {
    const walls = model ? model.walls.slice() : [0, 1, 2, 3].map(() => R() < (paid ? 0.45 : 0.3));
    const glass = (hh === 2 || paid) && !wild ? Math.floor(R() * 4) : -1;
    if (glass >= 0) walls[glass] = true;
    if (wild) { if (w > d) walls[0] = walls[2] = true; else walls[1] = walls[3] = true; }
    const r = { id: p.id, c: p, x, z, y, w, d, h: hh, tb: p.tb, imp, wild, paid, walls, glass, door: Math.floor(R() * 4),
      stairs: y > 0 && R() < 0.5, rail: [0, 1, 2, 3].map(() => R() < 0.5), column: R() < 0.22, seed: R(), a0: R() * Math.PI * 2, muerta: 0 };
    celdas(r, (k) => occ.set(k, r));
    salas.push(r); porId.set(r.id, r);
    return r;
  }

  // ------------------------------------------------------------ puntos (anillo: las salas nuevas ocupan el sitio de las desmontadas)
  const POS = new Float32Array(NMAX * 3), BIR = new Float32Array(NMAX), BRI = new Float32Array(NMAX), IMP = new Float32Array(NMAX), RID = new Float32Array(NMAX), DIE = new Float32Array(NMAX).fill(1e9);
  let wp = 0, top = 0, nTemp = 0;
  const T = { pos: new Float32Array(600000 * 3), bir: new Float32Array(600000), bri: new Float32Array(600000) };
  let curImp = 0;
  function pt(x, y, z, born, bright) { if (nTemp >= 600000) return; T.pos[nTemp * 3] = x; T.pos[nTemp * 3 + 1] = y; T.pos[nTemp * 3 + 2] = z; T.bir[nTemp] = born; T.bri[nTemp] = bright; nTemp++; }
  const nz = (x, y, z) => 0.5 + 0.25 * Math.sin(x * 3.1 + Math.sin(z * 2.3) * 1.7) * Math.sin(z * 2.7 + y * 1.9 + Math.sin(x * 1.3)) + 0.25 * Math.sin(x * 11.7 + z * 9.3 + y * 7.1) * Math.sin(z * 13.1 - x * 5.3);
  const scanner = (r) => [r.x + r.w * 0.5 + (r.seed - 0.5) * 0.4 * r.w, r.y * H + Math.min(1.15, r.h * H * 0.55), r.z + r.d * 0.5 + ((r.seed * 7) % 1 - 0.5) * 0.4 * r.d];
  function bornAt(r, s, x, z) { let a = Math.atan2(z - s[2], x - s[0]) - r.a0; a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return r.tb + SCAN * a / (2 * Math.PI); }
  function lidar(r, s, x, y, z, base, nx, ny, nzv, edge = false) {
    const d = Math.hypot(x - s[0], y - s[1], z - s[2]), n = nz(x, y, z);
    if (!edge && n < 0.2 && rnd() < 0.9) return;
    const ring = 0.62 + 0.38 * Math.pow(0.5 + 0.5 * Math.cos(Math.hypot(x - s[0], z - s[2]) * 26.0), 6);
    const fall = Math.min(1.5, 1.9 / (0.7 + d * d * 0.35));
    const th = (rnd() - 0.5) * (0.004 + 0.006 * d);
    const comp = edge ? 1 : 1 / Math.max(0.3, q);                 // menos puntos en BAJA, misma luz
    pt(x + nx * th, y + ny * th, z + nzv * th, bornAt(r, s, x, z) + d * 0.004, base * comp * (edge ? 1 : (0.4 + 1.2 * n * n) * ring) * (0.35 + 0.65 * fall));
  }
  const sq = Math.sqrt(q), st = (v) => v / sq;                    // pasos de muestreo según calidad
  const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 160;
  const tx = tc.getContext('2d', { willReadFrequently: true });
  function nombre(r, s) {
    const str = r.c.domain || '';
    tx.clearRect(0, 0, 2048, 160); tx.fillStyle = '#fff'; tx.font = '600 120px "DejaVu Sans Mono", Menlo, Consolas, monospace'; tx.textBaseline = 'middle';
    const tw = Math.min(2040, tx.measureText(str).width); tx.fillText(str, 4, 80);
    const IW = Math.ceil(tw) + 8, img = tx.getImageData(0, 0, IW, 160).data;
    const along = r.w >= r.d, L = (along ? r.w : r.d) * 0.86, sc = L / IW;
    const cx = r.x + r.w / 2, cz = r.z + r.d / 2, y0 = r.y * H + 0.004, stp = q < 0.5 ? 3 : 2;
    for (let py = 0; py < 160; py += stp) for (let px = 0; px < IW; px += stp) {
      if (img[(py * IW + px) * 4 + 3] < 120) continue;
      const u = px * sc - L / 2, v = (py - 80) * sc;
      lidar(r, s, along ? cx + u : cx + v, y0, along ? cz + v : cz - u, 0.16 * (stp / 2) ** 2, 0, 1, 0, true);
    }
  }
  function construye(r) {
    nTemp = 0;
    const x0 = r.x, z0 = r.z, y0 = r.y * H, W = r.w, D = r.d, HH = r.h * H, s = scanner(r);
    for (let z = z0 + 0.015; z < z0 + D; z += st(0.028)) for (let x = x0; x < x0 + W; x += st(0.011)) lidar(r, s, x + (rnd() - 0.5) * 0.004, y0, z, 0.10, 0, 1, 0);
    nombre(r, s);
    const edge = (ax, ay, az, bx, by, bz, br, step = 0.008) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / step); for (let i = 0; i <= n; i++) { const u = i / n; lidar(r, s, ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, br, 0, 0, 0, true); } };
    const loop = (y, br) => { edge(x0, y, z0, x0 + W, y, z0, br); edge(x0, y, z0 + D, x0 + W, y, z0 + D, br); edge(x0, y, z0, x0, y, z0 + D, br); edge(x0 + W, y, z0, x0 + W, y, z0 + D, br); };
    loop(y0, 0.2); loop(y0 - SLAB, 0.12);
    const sides = [[x0, z0, x0 + W, z0, 0, -1], [x0 + W, z0, x0 + W, z0 + D, 1, 0], [x0, z0 + D, x0 + W, z0 + D, 0, 1], [x0, z0, x0, z0 + D, -1, 0]];
    sides.forEach(([ax, az, bx, bz, nx, nzv]) => { const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / st(0.012)); for (let i = 0; i <= n; i++) { const u = i / n; for (let y = y0 - SLAB; y <= y0; y += st(0.014)) lidar(r, s, ax + (bx - ax) * u, y, az + (bz - az) * u, 0.09, nx, 0, nzv); } });
    sides.forEach(([ax, az, bx, bz, nx, nzv], si) => {
      const len = Math.hypot(bx - ax, bz - az);
      if (si === r.glass) {
        const m = Math.round(len / 0.33);
        for (let k = 0; k <= m; k++) { const u = k / m; edge(ax + (bx - ax) * u, y0, az + (bz - az) * u, ax + (bx - ax) * u, y0 + HH, az + (bz - az) * u, 0.16, 0.01); }
        for (let y = y0 + 0.7; y < y0 + HH; y += 0.7) edge(ax, y, az, bx, y, bz, 0.12, 0.01);
        for (let i = 0; i < len * HH * 900 * q; i++) { const u = rnd(), y = y0 + rnd() * HH; lidar(r, s, ax + (bx - ax) * u, y, az + (bz - az) * u, 0.035, nx, 0, nzv); }
        return;
      }
      if (r.walls[si]) {
        const dw = 0.5, dh = 0.82, dc = 0.25 + 0.5 * ((r.seed * 7 + si) % 1), n = Math.ceil(len / st(0.016));
        for (let i = 0; i <= n; i++) {
          const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
          const cut = Math.floor(u * 6 + r.seed * 50 + si * 3);
          const tp = HH * (!r.wild && (cut * 0.618 + r.seed) % 1 < 0.22 ? 0.4 + 0.4 * ((cut * 0.37) % 1) : 1.0);
          const door = si === r.door && Math.abs(u - dc) * len < dw / 2 && !r.wild;
          for (let y = 0; y < tp; y += st(0.012)) { if (door && y < dh) continue; lidar(r, s, x, y0 + y, z, 0.075, nx, 0, nzv); }
        }
        edge(ax, y0, az, ax, y0 + HH, az, 0.14);
      } else if (r.y > 0 && r.rail[si]) { edge(ax, y0 + 0.42, az, bx, y0 + 0.42, bz, 0.16); edge(ax, y0 + 0.4, az, bx, y0 + 0.4, bz, 0.08); }
    });
    if (r.wild) {
      const along = r.w > r.d, L = along ? W : D;
      for (let k = 0; k <= L * 4; k++) {
        const u = k / (L * 4), a = along ? [x0 + W * u, z0] : [x0, z0 + D * u], b = along ? [x0 + W * u, z0 + D] : [x0 + W, z0 + D * u], br = 0.2 * (1 - 0.6 * u);
        edge(a[0], y0, a[1], a[0], y0 + HH, a[1], br, 0.01); edge(b[0], y0, b[1], b[0], y0 + HH, b[1], br, 0.01); edge(a[0], y0 + HH, a[1], b[0], y0 + HH, b[1], br, 0.01);
      }
    }
    if (r.y > 0) [[x0, z0], [x0 + W, z0], [x0, z0 + D], [x0 + W, z0 + D]].forEach(([px, pz], k) => { if ((r.seed * 17 + k) % 1 < 0.4) return; for (let y = 0; y < y0 - SLAB; y += 0.01) for (let qq = 0; qq < 3; qq++) lidar(r, s, px + (qq - 1) * 0.012, y, pz, 0.12, 1, 0, 0, true); });
    if (r.stairs) {
      const n = 10, sw = 0.5, run = 0.15, zA = z0 + 0.08, zB = zA + sw;
      for (let k = 0; k < n; k++) { const yy = y0 - (k + 1) * H / n, xx = x0 - k * run; edge(xx, yy, zA, xx, yy, zB, 0.22, 0.006); for (let qq = 0.03; qq < run; qq += 0.03) edge(xx - qq, yy, zA, xx - qq, yy, zB, 0.05, 0.012); }
      edge(x0, y0, zA, x0 - n * run, y0 - H, zA, 0.2, 0.006); edge(x0, y0, zB, x0 - n * run, y0 - H, zB, 0.2, 0.006);
    }
    // polvo suspendido: solo se ve cuando el escáner lo alcanza (bright < 0 marca polvo en el shader)
    for (let i = 0, n = Math.round(W * D * HH * 70 * q); i < n; i++) { const x = x0 + rnd() * W, z = z0 + rnd() * D, y = y0 + 0.05 + rnd() * (HH - 0.1); pt(x, y, z, bornAt(r, s, x, z), -(0.05 + 0.12 * rnd())); }
    if (r.column || r.c.san > 25) {
      const cx = x0 + (r.seed * 13 % 1) * W, cz = z0 + (r.seed * 29 % 1) * D, cols = r.c.san > 25 ? Math.min(12, Math.round(r.c.san / 8)) : 2;
      for (let k = 0; k < cols; k++) for (let y = y0 + HH; y < 22; y += 0.016) if (rnd() < 0.8) pt(cx + (k % 4) * 0.03, y, cz + Math.floor(k / 4) * 0.03, r.tb + SCAN + (y - y0) * 0.05, 0.03 + 0.03 * rnd());
    }
    // al anillo
    if (wp + nTemp > NMAX) wp = 0;
    for (const o of salas) if (o.n && !o.libre && o.s < wp + nTemp && o.s + o.n > wp) { if (!o.muerta) mata(o, r.tb - MUERTE); o.libre = true; }
    POS.set(T.pos.subarray(0, nTemp * 3), wp * 3); BIR.set(T.bir.subarray(0, nTemp), wp); BRI.set(T.bri.subarray(0, nTemp), wp);
    IMP.fill(r.imp ? 1 : 0, wp, wp + nTemp); RID.fill(r.id, wp, wp + nTemp); DIE.fill(1e9, wp, wp + nTemp);
    r.s = wp; r.n = nTemp; sube(wp, nTemp, [aP, aB, aL, aI, aR, aD]);
    wp += nTemp; top = Math.max(top, wp); geo.setDrawRange(0, top);
  }
  function marcaMuerte(r, t) { if (!r.n || r.libre) return; DIE.fill(t, r.s, r.s + r.n); sube(r.s, r.n, [aD]); }
  const pend = new Map();
  function sube(s, n, attrs) { for (const a of attrs) { const k = pend.get(a) || []; k.push([s, n]); pend.set(a, k); } }
  function vuelca() { for (const [a, l] of pend) { a.clearUpdateRanges(); for (const [s, n] of l) a.addUpdateRange(s * a.itemSize, n * a.itemSize); a.needsUpdate = true; } pend.clear(); }

  // ------------------------------------------------------------ render
  // el búfer solo se preserva para capturas (pelicula): en vivo costaba una copia a pantalla completa por frame
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: preservar, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const geo = new THREE.BufferGeometry();
  const aP = new THREE.BufferAttribute(POS, 3), aB = new THREE.BufferAttribute(BIR, 1), aL = new THREE.BufferAttribute(BRI, 1), aI = new THREE.BufferAttribute(IMP, 1), aR = new THREE.BufferAttribute(RID, 1), aD = new THREE.BufferAttribute(DIE, 1);
  [aP, aB, aL, aI, aR, aD].forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('position', aP); geo.setAttribute('birth', aB); geo.setAttribute('bright', aL); geo.setAttribute('imp', aI); geo.setAttribute('rid', aR); geo.setAttribute('death', aD);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); geo.setDrawRange(0, 0);
  const A3 = `vec3(${ACC.r.toFixed(3)}, ${ACC.g.toFixed(3)}, ${ACC.b.toFixed(3)})`;
  const U = { t: { value: 0 }, px: { value: Math.min(w, h) / 1080 }, psz: { value: 1 }, expo: { value: 1 }, fogR: { value: new THREE.Vector2(20, 40) }, focus: { value: -2 }, dimOthers: { value: 1 }, focusD: { value: 5 }, coc: { value: 0 } };
  const VS = `
    attribute float birth, bright, imp, rid, death; uniform float t, px, psz, expo, focus, dimOthers, focusD, coc, refl; uniform vec2 fogR; varying vec3 vC; varying float vS;
    float h(float n){ return fract(sin(n)*43758.5453); }
    void main(){
      float age = t - birth, da = t - death;
      float sd = fract(birth * 0.4545);                                  // orden de desmontaje: el inverso al del escaneo
      if (age < 0.0 || da > ${MUERTE.toFixed(1)} * (1.0 - sd) + 0.2) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; return; }
      float flash = exp(-age * 7.0);
      float br = bright;
      vec3 p0 = position;
      if (bright < 0.0) {                                               // polvo: deriva lenta y se apaga
        br = -bright * (0.4 + 0.6 * step(0.5, h(birth * 7.7 + floor(t * 3.0)))) * exp(-age / 22.0);
        p0 += vec3(sin(t * 0.21 + birth * 11.0), sin(t * 0.13 + birth * 5.0) * 0.6, cos(t * 0.17 + birth * 7.0)) * 0.06;
      }
      float life = (1.0 - 0.45 * smoothstep(40.0, 90.0, age)) * (1.0 + 1.1 * exp(-age / 5.0));
      vec3 p = p0;
      float dying = clamp(da / ${MUERTE.toFixed(1)}, 0.0, 1.0);
      if (da > 0.0) { p.y -= dying * dying * (0.4 + 1.2 * h(birth * 13.1)); life *= (1.0 - 0.7 * dying) * (1.0 + 2.0 * exp(-max(0.0, da - ${MUERTE.toFixed(1)} * (1.0 - sd)) * 8.0)); }
      float g = step(0.8, h(floor(t * 8.0) + floor(position.y * 6.0)));
      p.x += imp * g * (h(floor(t*8.0)+1.7) - 0.5) * 0.14;
      float rf = 1.0;
      if (refl > 0.0) { rf = refl * exp(-max(0.0, p.y) * 1.3); p.y = -0.03 - p.y; }   // suelo de laca: el edificio reflejado, cada vez más tenue con la altura
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float fog = mix(1.2, 0.3, smoothstep(fogR.x, fogR.y, -mv.z));
      float sel = abs(rid - focus) < 0.5 ? 1.0 : dimOthers;
      vC = mix(vec3(0.86, 0.89, 0.92), ${A3} * 1.25, imp) * br * life * fog * expo * sel * (1.0 + 1.3 * flash);
      gl_Position = projectionMatrix * mv;
      float base = px * psz * (1.0 + 0.6 * flash);
      float cc = min(14.0 * px, abs(-mv.z - focusD) * coc * px);
      float sz = base + cc;
      vC *= (base * base) / (sz * sz) * (1.0 + 0.35 * min(1.0, cc));
      if (refl > 0.0) { vC *= rf / 2.6; sz *= 1.6; }
      gl_PointSize = sz; vS = sz;
    }`;
  const FS = `varying vec3 vC; varying float vS; void main(){ float a = 1.0; if (vS > 2.5) { float d = length(gl_PointCoord - 0.5); a = smoothstep(0.5, 0.38, d) * (0.85 + 0.3 * smoothstep(0.3, 0.46, d)); } gl_FragColor = vec4(vC * a, 1.0); }`;
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
  scene.add(new THREE.Points(geo, mat));
  U.refl = { value: 0 };
  if (q > 0.5) { const UR = Object.assign({}, U, { refl: { value: 0.16 } }); const mr = new THREE.ShaderMaterial({ uniforms: UR, vertexShader: VS, fragmentShader: FS, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
    const pr = new THREE.Points(geo, mr); pr.renderOrder = -2; scene.add(pr); }
  // rejilla del suelo (Ikeda), fija
  { const g = [], bb = [], ll = []; for (let x = -16; x <= 16; x += 0.5) for (let z = -16; z <= 16; z += 0.5) { const f = Math.max(0, 1 - Math.hypot(x, z) / 16); for (let k = -2; k <= 2; k++) { g.push(x + k * 0.012, -0.003, z, x, -0.003, z + k * 0.012); bb.push(-1e4, -1e4); ll.push(0.06 * f, 0.06 * f); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); gg.setAttribute('birth', new THREE.Float32BufferAttribute(bb, 1)); gg.setAttribute('bright', new THREE.Float32BufferAttribute(ll, 1));
    const n = bb.length; gg.setAttribute('imp', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); gg.setAttribute('rid', new THREE.Float32BufferAttribute(new Float32Array(n).fill(-5), 1)); gg.setAttribute('death', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1e9), 1));
    scene.add(new THREE.Points(gg, mat)); }

  // ------------------------------------------------------------ REGISTRO: el libro (anillo de filas)
  const LW = 4096, LH = 2048, ROWH = 11, NROWS = Math.floor(LH / ROWH), COLW = LW / 6, ROW_DT = 0.2, LSX = 32, LSZ = 16;
  const lc = document.createElement('canvas'); lc.width = LW; lc.height = LH; const lx = lc.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, LW, LH);
  const ltex = new THREE.CanvasTexture(lc); ltex.minFilter = ltex.magFilter = THREE.NearestFilter; ltex.generateMipmaps = false;
  const rc = document.createElement('canvas'); rc.width = LW; rc.height = ROWH; const rx = rc.getContext('2d');
  const rtex = new THREE.CanvasTexture(rc); rtex.minFilter = rtex.magFilter = THREE.NearestFilter; rtex.generateMipmaps = false;
  const rowBirth = new Float32Array(NROWS).fill(1e9);
  let fila = 0, ledgerListo = false;
  const lmat = new THREE.ShaderMaterial({
    uniforms: { map: { value: ltex }, t: { value: 0 }, gain: { value: 0.22 }, fogR: U.fogR, rowBirth: { value: rowBirth } },
    vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      uniform sampler2D map; uniform float t, gain; uniform vec2 fogR; uniform float rowBirth[${NROWS}]; varying vec2 vUv; varying float vZ;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 tex = vec2(vUv.x, 1.0 - vUv.y) * vec2(${LW}.0, ${LH}.0);
        vec2 cell = floor(tex);
        vec3 s = texture2D(map, vec2((cell.x + 0.5) / ${LW}.0, 1.0 - (cell.y + 0.5) / ${LH}.0)).rgb;
        int row = int(floor(tex.y / ${ROWH}.0));
        float age = t - rowBirth[row];
        if (age < 0.0) discard;
        float d = length(fract(tex) - 0.5), fw = fwidth(tex.x);
        float dotm = mix(smoothstep(0.5, 0.3, d), 0.6, clamp(fw * 1.5 - 0.3, 0.0, 1.0));
        float flick = 0.75 + 0.25 * step(0.5, h(cell * 0.37 + floor(t * 12.0)));
        float fresh = 1.0 + 2.5 * exp(-age * 3.0);
        float fog = mix(1.0, 0.15, smoothstep(fogR.x, fogR.y * 1.4, vZ));
        gl_FragColor = vec4(s * dotm * flick * fresh * gain * fog, 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const ledger = new THREE.Mesh(new THREE.PlaneGeometry(LSX, LSZ), lmat); ledger.rotation.x = -Math.PI / 2; ledger.position.y = -0.015; ledger.renderOrder = -1; scene.add(ledger);
  const ledgerPos = (row, col) => [-LSX / 2 + (col * COLW + 6) / LW * LSX, -LSZ / 2 + (row + 0.5) * ROWH / LH * LSZ];
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('');
  function escribeFila(certs, tf, elegidos = []) {
    const row = fila % NROWS; fila++;
    rx.fillStyle = '#000'; rx.fillRect(0, 0, LW, ROWH); rx.font = '10px "DejaVu Sans Mono", Menlo, Consolas, monospace'; rx.textBaseline = 'top';
    const lista = certs.slice(0, 6); const cols = [0, 1, 2, 3, 4, 5].sort(() => rnd() - 0.5);
    elegidos.forEach((p, i) => { const col = cols[i % 6]; lista[col] = { domain: p.domain, issuer: p.issuer, san: p.san, huella: p.huella, sala: p }; });
    for (let col = 0; col < 6; col++) {
      const c = lista[col]; if (!c) continue;
      const dom = c.domain || '', iss = (c.issuer || '').split(/[ ,]/)[0];
      const line = (dom.length > 30 ? dom.slice(0, 29) + '~' : dom.padEnd(30)) + ' ' + iss.slice(0, 9).padEnd(9) + ' ' + ((c.huella || '').replace(/:/g, '').toLowerCase().slice(0, 16) || hex(16)) + ' ' + String(c.san || 1).padStart(3);
      rx.fillStyle = c.sala ? (c.sala.kind === 'impostor' ? '#ff1a1a' : '#ffffff') : '#8a8a8a';
      rx.fillText(line, col * COLW + 6, 1);
      if (c.sala) { const r = porId.get(c.sala.id); if (r) r.ledger = { row, col, t: tf }; else c.sala.ledger = { row, col, t: tf }; }
    }
    rtex.needsUpdate = true;
    if (!ledgerListo) { renderer.initTexture(ltex); ledgerListo = true; }
    renderer.copyTextureToTexture(rtex, ltex, null, new THREE.Vector2(0, LH - (row + 1) * ROWH));
    rowBirth[row] = tf;
  }

  // ------------------------------------------------------------ GLOSA: el texto que la pieza escribe con el dato real (en el suelo, delante del edificio)
  const GMAX = Math.round(900000 * Math.max(0.5, q));
  const GP = new Float32Array(GMAX * 3), GB = new Float32Array(GMAX), GL = new Float32Array(GMAX), GI = new Float32Array(GMAX), GD = new Float32Array(GMAX).fill(-1e9);
  const gg = new THREE.BufferGeometry(), gA = [new THREE.BufferAttribute(GP, 3), new THREE.BufferAttribute(GB, 1), new THREE.BufferAttribute(GL, 1), new THREE.BufferAttribute(GI, 1), new THREE.BufferAttribute(new Float32Array(GMAX).fill(-7), 1), new THREE.BufferAttribute(GD, 1)];
  ['position', 'birth', 'bright', 'imp', 'rid', 'death'].forEach((n, i) => { gA[i].setUsage(THREE.DynamicDrawUsage); gg.setAttribute(n, gA[i]); });
  gg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); gg.setDrawRange(0, 0);
  const GZ = 10.2, GLH = 0.46;                    // la lápida: z del primer renglón, alto de renglón (m)
  let G = null;                                    // { t0, dur, lineas: [{ y, x0, x1, t0, t1 }], imp }
  const gc = document.createElement('canvas'); gc.width = 4096; gc.height = 200; const gx = gc.getContext('2d', { willReadFrequently: true });
  // en vertical, renglones cortos (se parte por espacios, guiones y puntos)
  function parte(lineas, max) {
    const out = [];
    for (const l of lineas) {
      if (l.length <= max) { out.push(l); continue; }
      let cur = '';
      for (const tok of l.split(/(?<=[ .\-])/)) { if ((cur + tok).length > max && cur) { out.push(cur.trim()); cur = ''; } cur += tok; }
      if (cur.trim()) out.push(cur.trim());
    }
    return out;
  }
  function glosa({ lineas, t0, dur = 9, imp = false }) {
    if (w < h) lineas = parte(lineas, 12);
    let n = 0; const Lm = [], escala = 0.0027;     // m por píxel del lienzo
    lineas.forEach((txt, li) => {
      gx.clearRect(0, 0, 4096, 200); gx.fillStyle = '#fff'; gx.font = '500 150px "DejaVu Sans Mono", Menlo, Consolas, monospace'; gx.textBaseline = 'middle';
      const tw = Math.min(4090, gx.measureText(txt).width); gx.fillText(txt, 2, 100);
      const IW = Math.ceil(tw) + 4, img = gx.getImageData(0, 0, IW, 200).data, wM = IW * escala, xs = -wM / 2, zc = GZ + li * GLH;
      const lt0 = t0 + 0.3 + li * 1.5, lt1 = lt0 + Math.min(2.6, 0.8 + wM * 0.2);
      Lm.push({ z: zc, x0: xs, x1: xs + wM, t0: lt0, t1: lt1 });
      const stp = q < 0.5 ? 3 : 2;
      for (let py = 0; py < 200; py += stp) for (let px = 0; px < IW; px += stp) {
        if (img[(py * IW + px) * 4 + 3] < 110 || n >= GMAX) continue;
        const x = xs + px * escala + (rnd() - 0.5) * 0.004, z = zc + (py - 100) * escala;
        GP[n * 3] = x; GP[n * 3 + 1] = 0.002; GP[n * 3 + 2] = z; GB[n] = lt0 + (px / IW) * (lt1 - lt0) + rnd() * 0.03; GL[n] = 0.3 * (stp / 2) ** 2 * (0.75 + 0.5 * rnd()); GI[n] = imp ? 1 : 0; GD[n] = t0 + dur + 1.5; n++;
      }
    });
    gg.setDrawRange(0, n); gA.forEach((a) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; });
    G = { t0, dur, lineas: Lm, imp, txt: lineas };
  }
  scene.add(new THREE.Points(gg, mat));

  // ------------------------------------------------------------ láser
  const MAXT = 6000, sheetGeo = new THREE.BufferGeometry(), shP = new Float32Array(MAXT * 9), shC = new Float32Array(MAXT * 9);
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(shP, 3)); sheetGeo.setAttribute('color', new THREE.BufferAttribute(shC, 3));
  const sheet = new THREE.Mesh(sheetGeo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  sheet.frustumCulled = false; scene.add(sheet);
  let nt = 0;
  // escritura directa (sin arrays temporales por segmento) y solo se sube a la GPU la parte usada del búfer
  const tri = (a, b, c, col, ka, kb, kc) => { if (nt >= MAXT) return; const o = nt * 9;
    shP[o] = a[0]; shP[o + 1] = a[1]; shP[o + 2] = a[2]; shP[o + 3] = b[0]; shP[o + 4] = b[1]; shP[o + 5] = b[2]; shP[o + 6] = c[0]; shP[o + 7] = c[1]; shP[o + 8] = c[2];
    shC[o] = col.r * ka; shC[o + 1] = col.g * ka; shC[o + 2] = col.b * ka; shC[o + 3] = col.r * kb; shC[o + 4] = col.g * kb; shC[o + 5] = col.b * kb; shC[o + 6] = col.r * kc; shC[o + 7] = col.g * kc; shC[o + 8] = col.b * kc; nt++; };
  const MAXS = 8000, laserGeo = new THREE.BufferGeometry(), laserPos = new Float32Array(MAXS * 6), laserCol = new Float32Array(MAXS * 6);
  laserGeo.setAttribute('position', new THREE.BufferAttribute(laserPos, 3)); laserGeo.setAttribute('color', new THREE.BufferAttribute(laserCol, 3));
  scene.add(new THREE.LineSegments(laserGeo, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthTest: false })));
  const white = new THREE.Color(0.9, 0.93, 1);
  function laser(t, focusId, dimO) {
    let n = 0; nt = 0;
    const seg = (a, b, c, k, k2 = 0.1) => { if (n >= MAXS) return; const o = n * 6;
      laserPos[o] = a[0]; laserPos[o + 1] = a[1]; laserPos[o + 2] = a[2]; laserPos[o + 3] = b[0]; laserPos[o + 4] = b[1]; laserPos[o + 5] = b[2];
      laserCol[o] = c.r * k; laserCol[o + 1] = c.g * k; laserCol[o + 2] = c.b * k; laserCol[o + 3] = c.r * k * k2; laserCol[o + 4] = c.g * k * k2; laserCol[o + 5] = c.b * k * k2; n++; };
    for (let i = salas.length - 1; i >= 0 && i >= salas.length - 16; i--) {
      const r = salas[i], age = t - r.tb; if (age < -0.4 || age > SCAN + 0.4 || r.muerta) continue;
      const s = scanner(r), col = r.imp ? ACC : white, dm = r.id === focusId ? 1 : dimO;
      const on = Math.min(1, Math.max(0, Math.min((age + 0.4) / 0.4, (SCAN + 0.4 - age) / 0.4))) * dm, y0 = r.y * H;
      for (let k = 0; k < 3; k++) { const a = r.a0 + k * 2.094; seg(s, [s[0] + Math.cos(a) * 0.22, y0, s[2] + Math.sin(a) * 0.22], col, 0.35 * on, 0.4); }
      const qd = 0.035; [[-qd, -qd, qd, -qd], [qd, -qd, qd, qd], [qd, qd, -qd, qd], [-qd, qd, -qd, -qd]].forEach((e) => { seg([s[0] + e[0], s[1] + 0.05, s[2] + e[1]], [s[0] + e[2], s[1] + 0.05, s[2] + e[3]], col, 0.6 * on, 1); seg([s[0] + e[0], s[1], s[2] + e[1]], [s[0] + e[2], s[1], s[2] + e[3]], col, 0.6 * on, 1); });
      if (age > SCAN && age < SCAN + 1.0) {
        const k = (age - SCAN) / 1.0, R0 = Math.hypot(Math.max(s[0] - r.x, r.x + r.w - s[0]), Math.max(s[2] - r.z, r.z + r.d - s[2])) * k, M2 = 120, fo = (1 - k) * (1 - k) * dm;
        for (let i2 = 0; i2 < M2; i2++) {
          const a1 = i2 / M2 * 2 * Math.PI, a2 = (i2 + 1) / M2 * 2 * Math.PI, p1 = [s[0] + Math.cos(a1) * R0, y0 + 0.003, s[2] + Math.sin(a1) * R0], p2 = [s[0] + Math.cos(a2) * R0, y0 + 0.003, s[2] + Math.sin(a2) * R0];
          const dentro = (p) => p[0] > r.x && p[0] < r.x + r.w && p[2] > r.z && p[2] < r.z + r.d;
          if (dentro(p1) && dentro(p2)) seg(p1, p2, col, 0.8 * fo, 1);
        }
      }
      if (age < 0 || age > SCAN) continue;
      const a = r.a0 + 2 * Math.PI * age / SCAN, dx = Math.cos(a), dz = Math.sin(a);
      const txx = dx > 0 ? (r.x + r.w - s[0]) / dx : (r.x - s[0]) / dx, tzz = dz > 0 ? (r.z + r.d - s[2]) / dz : (r.z - s[2]) / dz;
      const dmax = Math.min(Math.abs(txx), Math.abs(tzz)), side = Math.abs(txx) < Math.abs(tzz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 2 : 0);
      const N = 70, fade = Math.sin(Math.PI * Math.min(1, age / SCAN)) ** 0.3 * dm;
      // la hoja de luz: del cabezal al suelo y, si hay muro, muro arriba; más intensa cerca del cabezal
      { const M2 = 36, HH2 = r.h * H, sh0 = 0.07 * fade, sh1 = 0.0, prof = [];
        for (let i2 = 0; i2 <= M2; i2++) prof.push([s[0] + dx * dmax * i2 / M2, y0, s[2] + dz * dmax * i2 / M2]);
        const wx = s[0] + dx * dmax, wz = s[2] + dz * dmax, alto = (r.walls[side] || side === r.glass) ? HH2 : Math.min(HH2, s[1] - y0 + 0.4);
        for (let i2 = 1; i2 <= 10; i2++) prof.push([wx, y0 + alto * i2 / 10, wz]);
        for (let i2 = 0; i2 < prof.length - 1; i2++) { const d1 = Math.hypot(prof[i2][0] - s[0], prof[i2][1] - s[1], prof[i2][2] - s[2]), d2 = Math.hypot(prof[i2 + 1][0] - s[0], prof[i2 + 1][1] - s[1], prof[i2 + 1][2] - s[2]);
          const rayas = i2 % 3 === 0 ? 1 : 0.35;                     // la hoja está hecha de rayos: estrías, no una cartulina
          tri(s, prof[i2], prof[i2 + 1], col, sh0 * rayas, 0.03 * fade * rayas / (1 + d1 * 3), 0.03 * fade * rayas / (1 + d2 * 3)); } }
      for (let i2 = 1; i2 <= N; i2++) { const q2 = dmax * i2 / N; seg(s, [s[0] + dx * q2, y0, s[2] + dz * q2], col, (i2 % 7 === 0 ? 0.28 : 0.07) * fade); }
      if (r.walls[side] || side === r.glass) {
        const wx = s[0] + dx * dmax, wz = s[2] + dz * dmax;
        for (let i2 = 0; i2 <= 24; i2++) seg(s, [wx, y0 + r.h * H * i2 / 24, wz], col, (i2 % 6 === 0 ? 0.25 : 0.06) * fade);
        seg([wx, y0, wz], [wx, y0 + r.h * H, wz], col, 0.7 * fade, 1);
      }
      seg(s, [s[0] + dx * dmax, y0 + 0.002, s[2] + dz * dmax], col, 0.9 * fade, 0.9);
    }
    // el escáner que escribe la glosa: pasa sobre cada renglón mientras sus puntos nacen
    if (G && t > G.t0 && t < G.t0 + G.dur + 1) for (const L of G.lineas) {
      if (t < L.t0 - 0.2 || t > L.t1 + 0.3) continue;
      const u = Math.min(1, Math.max(0, (t - L.t0) / (L.t1 - L.t0))), xw = L.x0 + (L.x1 - L.x0) * u, col = G.imp ? ACC : white, head = [xw - 0.4, 0.95, L.z + 0.9];
      for (let i2 = 0; i2 <= 30; i2++) seg(head, [xw, 0.002, L.z - GLH * 0.45 + GLH * 0.9 * i2 / 30], col, (i2 % 5 === 0 ? 0.5 : 0.12));
      seg([xw, 0.003, L.z - GLH * 0.45], [xw, 0.003, L.z + GLH * 0.45], col, 1.4, 1);
    }
    const sube = (g, k) => { for (const at of [g.attributes.position, g.attributes.color]) { at.clearUpdateRanges(); if (k) { at.addUpdateRange(0, k); at.needsUpdate = true; } } };
    laserGeo.setDrawRange(0, n * 2); sube(laserGeo, n * 6);
    sheetGeo.setDrawRange(0, nt * 3); sube(sheetGeo, nt * 9);
  }

  // ------------------------------------------------------------ cámaras por plano (funciones del tiempo local del plano)
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.02, 500);
  let bbC = null;
  function bbox() {
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9, mxy = 0, n = 0;
    for (const r of salas) { if (r.muerta) continue; n++; mnx = Math.min(mnx, r.x); mxx = Math.max(mxx, r.x + r.w); mnz = Math.min(mnz, r.z); mxz = Math.max(mxz, r.z + r.d); mxy = Math.max(mxy, (r.y + r.h) * H); }
    if (!n) return { cx: 0, cz: 0, span: 4, mxy: 1, mnx: -2, mxx: 2 };
    return { cx: (mnx + mxx) / 2, cz: (mnz + mxz) / 2, span: Math.max(mxx - mnx, mxz - mnz, 4), mxy, mnx, mxx };
  }
  const tgt = new THREE.Vector3();
  function camara(t, plan) {
    const bb = bbC || (bbC = bbox());
    const r = plan && plan.sala != null ? porId.get(plan.sala) : null;
    const tipo = plan ? plan.tipo : 'GENERAL', u = plan ? Math.min(1, Math.max(0, (t - plan.t0) / plan.dur)) : 0, t0 = plan ? plan.t0 : 0;
    let pos, look, fov = 30, expo = 1.7, psz = 1, dim = 1, focus = -2, coc = 0, lgain = 0.22, rack = 1;
    const orbit = (cx, cy, cz, az, el, dist) => [cx + Math.cos(az) * Math.cos(el) * dist, cy + Math.sin(el) * dist, cz + Math.sin(az) * Math.cos(el) * dist];
    const az0 = r ? (r.w >= r.d ? Math.PI / 2 : 0) + (((t0 * 0.37) % 1) - 0.5) * 1.1 : (t0 * 0.37) % (Math.PI * 2);   // donde el nombre se lee al derecho
    if (tipo === 'SALA' && r) {
      const cx = r.x + r.w / 2, cz = r.z + r.d / 2, cy = r.y * H + 0.55;
      pos = orbit(cx, cy, cz, az0 + 0.22 * u, 0.17, (1.4 + Math.max(r.w, r.d) * 0.7) * (1.06 - 0.1 * u)); look = [cx, cy, cz]; fov = 38; expo = 2.2; psz = 1.5; coc = 0.55; rack = 0.45 + 0.55 * ease(Math.min(1, u / 0.35));
    } else if (tipo === 'TRIPODE' && r) {
      const s = scanner(r);
      const c = [[r.x, r.z], [r.x + r.w, r.z], [r.x, r.z + r.d], [r.x + r.w, r.z + r.d]].sort((p, o) => Math.hypot(o[0] - s[0], o[1] - s[2]) - Math.hypot(p[0] - s[0], p[1] - s[2]))[0];
      const a = Math.atan2(c[1] - s[2], c[0] - s[0]) + 0.25 * (u - 0.5), dd = Math.min(1.1, 0.7 * Math.hypot(c[0] - s[0], c[1] - s[2]));
      pos = [s[0] + Math.cos(a) * dd, s[1] + 0.18 - 0.08 * u, s[2] + Math.sin(a) * dd]; look = [s[0], s[1] - 0.25, s[2]]; fov = 50; expo = 2.5; psz = 1.6; coc = 1.6;
    } else if (tipo === 'PASILLO') {
      const zr = r ? r.z + r.d / 2 : bb.cz, yr = (r ? r.y * H : 0) + 0.5, x = bb.mnx - 1.5 + (bb.mxx - bb.mnx + 3) * (0.1 + 0.8 * u);
      pos = [x, yr, zr]; look = [x + 3, yr - 0.15, zr + 0.25 * Math.sin(u * 2)]; fov = 55; expo = 2.0; psz = 1.6; coc = 0.35;
    } else if (tipo === 'PLANTA') {
      pos = orbit(bb.cx, 0, bb.cz, az0 + 0.12 * u, 1.53, bb.span * (3.4 - 0.5 * u)); look = [bb.cx, 0, bb.cz]; fov = 16; expo = 1.3;
    } else if (tipo === 'ESCALA') {
      const k = ease(u), cx = r ? r.x + r.w / 2 : bb.cx, cz = r ? r.z + r.d / 2 : bb.cz, tx2 = cx + (bb.cx - cx) * k, tz2 = cz + (bb.cz - cz) * k;
      pos = orbit(tx2, (r ? r.y * H : 0) * (1 - k) + 0.4, tz2, az0 + 0.4 * u, 0.3 + 0.4 * k, 3.6 + bb.span * 2.5 * k); look = [tx2, 0.4 + bb.mxy * 0.3 * k, tz2]; fov = 28 - 6 * k; expo = 2.0 - 0.4 * k; psz = 1.4 - 0.4 * k;
    } else if (tipo === 'REGISTRO' && r && r.ledger) {
      const [lx0, lz0] = ledgerPos(r.ledger.row, r.ledger.col), k = ease(Math.max(0, (u - 0.62) / 0.38)), x = lx0 - 0.3 + 2.2 * u;
      pos = [x, 0.62 + 0.6 * k, lz0 + 0.55 + 0.6 * k];
      look = [x + 1.1 * (1 - k) + (r.x + r.w / 2 - x) * k, (r.y * H + 0.4) * k, lz0 * (1 - k) + (r.z + r.d / 2) * k];
      fov = 36 + 8 * k; expo = 1.6; psz = 1.3; lgain = 1.7 - 1.2 * k; coc = 0.6 * (1 - k);
    } else if (tipo === 'GLOSA' && G) {
      // rasante sobre la lápida, siguiendo al escáner que escribe; al final, se eleva y se ve el texto entero con el edificio detrás
      const L0 = G.lineas[0], Ln = G.lineas[G.lineas.length - 1], cxL = (Math.min(...G.lineas.map((l) => l.x0)) + Math.max(...G.lineas.map((l) => l.x1))) / 2;
      const act = G.lineas.find((l) => t < l.t1 + 0.4) || Ln, uu = Math.min(1, Math.max(0, (t - act.t0) / (act.t1 - act.t0)));
      const k = ease(Math.max(0, (u - 0.7) / 0.3)), xw = act.x0 + (act.x1 - act.x0) * uu;
      const zm = (L0.z + Ln.z) / 2;
      if (w < h) {   // vertical: la lápida entera de frente, acercándose despacio mientras se escribe
        pos = [cxL, 3.8 - 0.6 * u, Ln.z + 6.4 - 1.1 * u]; look = [cxL, 0, zm - 0.1];
        fov = 46; expo = 1.5; psz = 1.3; coc = 0.25; lgain = 0.1; dim = 0.6; focus = -7;
      } else {
      const xc = (xw - 1.2) * (1 - k) + cxL * k;
      pos = [xc + 0.8 * (1 - k), 1.25 + 3.4 * k, act.z * (1 - k) + zm * k + 2.4 + 5.2 * k];
      look = [xc + 0.4 * (1 - k), 0, act.z * (1 - k) + (zm - 0.9) * k];
      fov = 42 + 8 * k; expo = 1.5; psz = 1.3; coc = 0.45 * (1 - k); lgain = 0.12; dim = 0.6; focus = -7;
      }
    } else if (tipo === 'IMPOSTOR' && r) {
      const cx = r.x + r.w / 2, cz = r.z + r.d / 2, cy = r.y * H + 0.5;
      pos = orbit(cx, cy, cz, az0 - 0.3 * u, 0.24, 1.6 + Math.max(r.w, r.d) * 0.65); look = [cx, cy, cz]; fov = 34; expo = 3.0; psz = 1.5; focus = r.id; dim = 0.36; coc = 0.5; lgain = 0.05;
    } else {
      pos = orbit(bb.cx, bb.mxy * 0.35, bb.cz, 0.78 + 0.012 * t, 0.5, bb.span * 2.25); look = [bb.cx, bb.mxy * 0.35, bb.cz]; fov = 22;
    }
    if (w < h) {   // vertical (Reel): misma idea de plano, con la cámara más atrás para que el sujeto quepa a lo ancho
      const k = { SALA: 1.75, IMPOSTOR: 1.8, TRIPODE: 1.35, REGISTRO: 1.25, GLOSA: 1, PLANTA: 0.85, ESCALA: 1.05, PASILLO: 1 }[tipo] || 1.2;
      pos = [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k];
      if (r && (tipo === 'SALA' || tipo === 'IMPOSTOR')) { pos[1] += 0.5; look = [look[0], r.y * H + 0.12, look[2]]; }
      fov *= tipo === 'PASILLO' ? 1.5 : tipo === 'GLOSA' ? 1 : 1.3;
    }
    cam.fov = fov; cam.aspect = w / h; cam.position.set(...pos); cam.lookAt(tgt.set(...look)); cam.updateProjectionMatrix();
    const dist = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
    U.fogR.value.set(dist * 0.6, dist + bb.span * 0.9);
    lmat.uniforms.gain.value = lgain; U.focusD.value = dist * rack; U.coc.value = coc;
    U.expo.value = expo * Math.min(1.15, Math.max(0.3, Math.pow(5.5 / dist, 0.55))); U.psz.value = psz; U.focus.value = focus; U.dimOthers.value = dim;
    return { focus, dim };
  }

  // ------------------------------------------------------------ post: bloom sobre HDR, estelas, tone map (nada quemado), grano sutil
  const composer = new THREE.EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(w, h);
  composer.addPass(new THREE.RenderPass(scene, cam));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.55, 0.9); composer.addPass(bloom);
  const fin = new THREE.ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, res: { value: new THREE.Vector2(w, h) }, cut: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float t, cut; uniform vec2 res; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 px = 1.0 / res, uv = vUv;
        float band = floor(uv.y * 24.0);
        uv.x += cut * (h(vec2(band, floor(t * 30.0))) - 0.5) * 0.08 * step(0.55, h(vec2(band * 3.1, floor(t * 30.0))));
        vec3 c;
        vec2 ca = (vUv - 0.5) * 0.0009 + vec2(px.x * 6.0 * cut, 0.0);
        c.r = texture2D(tDiffuse, uv + ca).r;
        c.g = texture2D(tDiffuse, uv).g;
        c.b = texture2D(tDiffuse, uv - ca).b;
        float pickCol = step(0.975 - 0.06 * cut, h(vec2(floor(gl_FragCoord.x / 2.0), floor(t * 0.5))));
        vec3 st = vec3(0.0);
        for (int k = 1; k < 36; k++) { vec3 s = texture2D(tDiffuse, uv + vec2(0.0, float(k) * 10.0 * px.y)).rgb; st = max(st, s * exp(-float(k) / 12.0)); }
        c += min(st, vec3(0.6)) * pickCol * (0.35 + 0.6 * cut);
        c = 1.0 - exp(-c * 1.35); c = pow(c, vec3(0.95));
        vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.75;
        float l = dot(c, vec3(0.299,0.587,0.114));
        c += (h(gl_FragCoord.xy + fract(t)*91.0) - 0.5) * 0.022 * (1.0 - smoothstep(0.06, 0.45, l));
        gl_FragColor = vec4(clamp(c, 0.0, 0.94), 1.0);
      }`,
  });
  composer.addPass(fin);

  // ------------------------------------------------------------ API
  return {
    salas, sala: (id) => porId.get(id),
    vivas: () => salas.filter((r) => !r.muerta).length,
    // una sala nueva (pick del comisario). Determinista: el mismo orden da el mismo edificio.
    nace(p) {
      const old = salas.filter((r) => !r.muerta);
      if (old.length >= VIVAS) old.slice(0, old.length - VIVAS + 1).forEach((r) => mata(r, p.tb - 1));
      const r = coloca(p); if (!r) return null;
      if (p.ledger) r.ledger = p.ledger;
      construye(r); bbC = null;
      if (salas.length > 600) { for (let i = salas.length - 1; i >= 0; i--) if (salas[i].libre) { porId.delete(salas[i].id); salas.splice(i, 1); } }
      return r;
    },
    fila: escribeFila,
    glosa,
    frame(t, plan) {
      const { focus, dim } = camara(t, plan);
      fin.uniforms.cut.value = plan && t - plan.t0 < 0.12 && t - plan.t0 >= 0 && plan.corte ? 1 - (t - plan.t0) / 0.12 : 0;
      U.t.value = t; fin.uniforms.t.value = t; lmat.uniforms.t.value = t;
      laser(t, focus, dim); vuelca();
      composer.render();
    },
    resize(W2, H2) { w = W2; h = H2; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h); fin.uniforms.res.value.set(w, h); U.px.value = Math.min(w, h) / 1080; },
    info: () => ({ puntos: top, salas: salas.filter((r) => !r.muerta).length, nmax: NMAX, desmontadas }),
  };
}
