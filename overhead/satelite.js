// VØID_LOOM · OVERHEAD — el objeto: un Starlink (V2 mini) modelado a escala real, en metros.
// Cuerpo plano con la antena en fase (teselas), dos alas de paneles solares con sus celdas y sus pistas,
// terminales láser, buscadores de estrellas y propulsor. Materiales PBR: el sol resbala por las celdas.
import * as THREE from './vendor/three.js';

// textura de celdas solares (color, rugosidad y relieve) dibujada por código
function texturaCeldas(cols = 12, filas = 10) {
  const W = 1024, H = Math.round(W * filas / cols), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), cw = W / cols, ch = H / filas;
  x.fillStyle = '#05070d'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) {
    const v = 10 + Math.random() * 6, px = i * cw, py = j * ch;
    x.fillStyle = `rgb(${v * .55},${v * .7},${v * 1.5})`; x.fillRect(px + 2, py + 2, cw - 4, ch - 4);
    // pistas de plata (busbars) y dedos finos
    x.fillStyle = 'rgba(150,160,175,.55)'; for (let k = 1; k < 3; k++) x.fillRect(px + 2, py + ch * k / 3 - 1, cw - 4, 2);
    x.fillStyle = 'rgba(120,130,150,.22)'; for (let k = 1; k < 14; k++) x.fillRect(px + cw * k / 14, py + 2, 1, ch - 4);
    // esquinas recortadas (celdas monocristalinas)
    x.fillStyle = '#0a0c12'; const r = 6; for (const [a, b] of [[px + 2, py + 2], [px + cw - 2 - r, py + 2], [px + 2, py + ch - 2 - r], [px + cw - 2 - r, py + ch - 2 - r]]) x.fillRect(a, b, r, r);
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function texturaAntena() {
  const W = 1024, H = 680, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#121418'; x.fillRect(0, 0, W, H);
  const s = 34; for (let i = 0; i * s < W; i++) for (let j = 0; j * s < H; j++) {
    const v = 20 + Math.random() * 10; x.fillStyle = `rgb(${v},${v + 1},${v + 3})`; x.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    x.fillStyle = 'rgba(200,205,215,.10)'; x.fillRect(i * s + s / 2 - 1, j * s + 6, 2, s - 12); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function texturaMLI() {        // manta térmica arrugada (relieve)
  const W = 512, c = document.createElement('canvas'); c.width = W; c.height = W; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 900; i++) { const a = Math.random() * 6.28, l = 20 + Math.random() * 90, px = Math.random() * W, py = Math.random() * W, v = 90 + Math.random() * 80;
    x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}
export function crearSatelite() {
  const g = new THREE.Group();
  const celdas = texturaCeldas();
  const mCeldas = new THREE.MeshPhysicalMaterial({ map: celdas, color: 0xffffff, metalness: .15, roughness: .16, clearcoat: .85, clearcoatRoughness: .06, reflectivity: .5, iridescence: .25, iridescenceIOR: 1.6 });
  const mDorso = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: .2, roughness: .7 });
  const mMarco = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: .85, roughness: .55 });   // aluminio anodizado oscuro: el borde no se enciende
  const mCuerpo = new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: .55, roughness: .42 });
  const mAntena = new THREE.MeshStandardMaterial({ map: texturaAntena(), metalness: .4, roughness: .5 });
  const mli = texturaMLI(); const mMLI = new THREE.MeshStandardMaterial({ color: 0x3a3b40, metalness: .9, roughness: .38, bumpMap: mli, bumpScale: 2.5, roughnessMap: mli });   // manta térmica oscura
  const mVidrio = new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, metalness: 0, roughness: .03, transmission: 0, clearcoat: 1 });

  // CUERPO: losa plana 4,1 × 2,7 × 0,35 m; la cara de abajo mira a la Tierra (antena en fase)
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(4.1, .35, 2.7), [mMLI, mMLI, mMLI, mAntena, mMLI, mMLI]);
  g.add(cuerpo);
  // borde biselado y costillas
  for (const z of [-1.35, 1.35]) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.14, .05, .04), mMarco); b.position.set(0, .18, z); g.add(b); }
  // antenas en fase de abajo: cuatro placas que sobresalen, y la de la pasarela (gateway)
  for (const [x, z] of [[-1.05, -.62], [1.05, -.62], [-1.05, .62], [1.05, .62]]) {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.8, .05, 1.08), [mCuerpo, mCuerpo, mCuerpo, mAntena, mCuerpo, mCuerpo]); pl.position.set(x, -.2, z); g.add(pl); }
  // tornillería y costillas del marco superior
  const tor = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, .02, 8), mMarco, 120); let it = 0; const mm = new THREE.Matrix4();
  for (let i = 0; i < 30; i++) for (const z of [-1.32, 1.32]) { mm.setPosition(-2 + i * 4 / 29, .185, z); tor.setMatrixAt(it++, mm); }
  for (let i = 0; i < 20; i++) for (const x of [-2.03, 2.03]) { mm.setPosition(x, .185, -1.3 + i * 2.6 / 19); tor.setMatrixAt(it++, mm); }
  tor.count = it; g.add(tor);
  for (let i = 0; i < 5; i++) { const cs = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, 2.6), mMarco); cs.position.set(-1.6 + i * .8, .186, 0); g.add(cs); }
  // mecanismos de giro de las alas
  for (const z of [-1.42, 1.42]) { const mec = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .18, 24), mMarco); mec.rotation.x = Math.PI / 2; mec.position.set(0, .05, z); g.add(mec); }
  // terminales láser (cúpulas) y buscadores de estrellas
  for (const [x, z] of [[1.6, .9], [1.6, -.9], [-1.6, .9], [-1.6, -.9]]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .12, 32), mMarco); base.position.set(x, .24, z); g.add(base);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(.13, 32, 16, 0, 6.29, 0, 1.57), mVidrio); cup.position.set(x, .3, z); g.add(cup); }
  for (const x of [-.5, .5]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .22, 24), mMarco); st.position.set(x, .27, -1.1); st.rotation.x = .5; g.add(st);
    const le = new THREE.Mesh(new THREE.CircleGeometry(.055, 24), mVidrio); le.position.set(x, .37, -1.05); le.rotation.x = -1.07; g.add(le); }
  const tob = new THREE.Mesh(new THREE.CylinderGeometry(.06, .14, .3, 24, 1, true), mMarco); tob.position.set(-2.1, 0, 0); tob.rotation.z = Math.PI / 2; g.add(tob);

  // ALAS: dos alas, cada una con un brazo y 6 paneles de 2,05 × 4,1 m (≈ 105 m² en total)
  for (const lado of [-1, 1]) {
    const ala = new THREE.Group(); ala.position.set(0, .05, lado * 1.35); g.add(ala);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.4, 12), mMarco); brazo.rotation.x = Math.PI / 2; brazo.position.z = lado * .7; ala.add(brazo);
    for (let k = 0; k < 6; k++) {
      const p = new THREE.Group(); p.position.z = lado * (1.4 + 1.03 + k * 2.08); ala.add(p);
      const cara = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.05), mCeldas); cara.rotation.x = -Math.PI / 2; cara.position.y = .012; p.add(cara);
      const dorso = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.05), mDorso); dorso.rotation.x = Math.PI / 2; dorso.position.y = -.012; p.add(dorso);
      for (const z of [-1.03, 1.03]) { const m = new THREE.Mesh(new THREE.BoxGeometry(4.14, .03, .03), mMarco); m.position.z = z; p.add(m); }
      for (const x of [-2.06, 2.06]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, 2.06), mMarco); m.position.x = x; p.add(m); }
      // bisagras
      const bis = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .5, 10), mMarco); bis.rotation.z = Math.PI / 2; bis.position.set(0, 0, -lado * 1.04); p.add(bis);
    }
    ala.rotation.x = lado * .06;   // leve diedro: las alas no son perfectas
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// entorno para los reflejos: negro, el sol, el borde de la Tierra y el resplandor de la cara de noche
export function entorno(R, solDir, tierraDir) {
  const S = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { sol: { value: solDir.clone().normalize() }, tierra: { value: tierraDir.clone().normalize() } },
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 sol, tierra; varying vec3 vD; void main(){ vec3 d=normalize(vD); float s=max(0.,dot(d,sol));
      vec3 c=vec3(1.,.97,.92)*(pow(s,800.)*60.+pow(s,40.)*1.2);
      float ct=dot(d,tierra); c+=vec3(.010,.013,.024)*smoothstep(.35,.45,ct);            // la Tierra de noche, abajo
      c+=vec3(.25,.33,.55)*exp(-abs(ct-.39)*60.)*(.25+.75*max(0.,dot(d,sol)));           // el limbo encendido
      gl_FragColor=vec4(c,1.); }` });
  S.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  const pm = new THREE.PMREMGenerator(R); const tex = pm.fromScene(S, 0).texture; pm.dispose(); return tex;
}
