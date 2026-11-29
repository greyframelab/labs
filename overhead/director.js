// VØID_LOOM · OVERHEAD — el DIRECTOR. La pieza no es una película en bucle: es una VIGILIA continua sobre la sala,
// y los momentos fuertes los dispara el dato real.
//
//   VIGILIA      siempre. La cámara sigue a la máquina real que en ese momento está más alta sobre la sala, y cambia de
//                plano y de máquina cada 40 s (encuadre, óptica y movimiento salen de la propia máquina y de la hora).
//   EL OBJETO    cuando un satélite iluminado pasa casi por la vertical de la sala (el mejor paso de cada 5 min, si supera 70°):
//                primer plano a escala real, su destello real y su identidad.
//   LA CUENTA    a los :20 y :40 de cada hora: la cámara se aleja de la máquina que seguimos y cuenta las reales.
//   EL DUEÑO     en punto, como un campanario: la jaula entera, cada máquina con el color de su dueño, silencio,
//                y se apaga todo lo que no es de un solo dueño. Las cifras son las de esa hora.
//
// Todo es función del reloj absoluto y del dato: la consola y la salida, con el mismo dato y la misma hora, ven lo mismo.
import * as THREE from './vendor/three.js';
import { crear } from './ascension.js';
import { crearSatelite, entorno } from './satelite.js';
import { glosaVigilia, glosaObjeto, glosaCuenta, glosaDueno } from './glosas.js';
// signo que la MATRIZ no traía
if (typeof MATRIZ === 'object' && !MATRIZ['%']) MATRIZ['%'] = ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'].reduce((n, row, r) => [...row].reduce((m, ch, c) => ch === '#' ? m + 2 ** (34 - (r * 5 + c)) : m, n), 0);

export const NOMBRE_DUENO = { SPACEX: 'SPACEX', ONEWEB: 'ONEWEB', AMAZON: 'AMAZON', CHINA: 'CHINA', RUSIA: 'RUSIA', MILITAR: 'EJÉRCITO DE EE. UU.', EUROPA: 'EUROPA', RESTO: 'OTROS' };
const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const SLOT = 30000, SLOT_OBJ = 300000;
const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, cl = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => cl((t - a) / (b - a));
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export async function crearDirector(opts) {
  const { lat = 41.39, lon = 2.17, duenos, estrellas } = opts; let W = opts.w, H = opts.h;
  const cielo = new OverheadCielo.Cielo(lat, lon); cielo.carga(opts.tle, duenos);
  const cv = opts.canvas, E = await crear({ canvas: cv, w: W, h: H, sats: cielo.sats, estrellas });
  const K = E.K, V = (o) => new THREE.Vector3(o.x, o.y, o.z), RAD = Math.PI / 180;
  const total = cielo.sats.length, deUno = cielo.sats.filter(s => s.grupo === 'SPACEX').length;
  const fechaDe = (s) => { const d = duenos[s.id]; return d && d[1] ? new Date(d[1]) : null; };

  // ---------- escena cercana: el satélite a escala real
  const SC = new THREE.Scene(), sat = crearSatelite(); SC.add(sat);
  const sol = new THREE.DirectionalLight(0xfff4e8, 7); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: .1, far: 80 }); SC.add(sol, sol.target);
  const hemi = new THREE.HemisphereLight(0x05060a, 0x1a2438, 1.2); SC.add(hemi);
  // luz de Tierra: el planeta de debajo devuelve luz azulada (mucha si está de día, casi nada si es de noche)
  const tierraLuz = new THREE.DirectionalLight(0x7d9cd6, 1); SC.add(tierraLuz, tierraLuz.target);
  const porGrupo = {}; for (const s_ of cielo.sats) porGrupo[s_.grupo || 'RESTO'] = (porGrupo[s_.grupo || 'RESTO'] || 0) + 1;
  const nuevos = cielo.sats.filter(s_ => s_.nuevo).length;
  // ¿la máquina de este tramo está al sol de principio a fin? (si no, nada de planos cercanos: se verían negros)
  const cacheLuz = new Map();
  function alSol(k, i) { const c = k + ':' + i; if (cacheLuz.has(c)) return cacheLuz.get(c); let ok = true;
    for (const t of [k * SLOT, k * SLOT + SLOT / 2, (k + 1) * SLOT]) { const d = new Date(t), m = cielo.mira(cielo.sats[i], d, satellite.gstime(d), cielo.sol(d), null); if (!m || m.luz < .6) ok = false; }
    cacheLuz.set(c, ok); if (cacheLuz.size > 50) cacheLuz.delete(cacheLuz.keys().next().value); return ok; }
  const cacheVis = new Map();
  function sobreSala(t) { const c = Math.floor(t / 10000); if (cacheVis.has(c)) return cacheVis.get(c); cielo.tCull = -1e15; const e = cielo.ahora(new Date(c * 10000));
    const r = { vis: e.vis.length, uno: e.vis.filter(v => v.s.grupo === 'SPACEX').length }; cacheVis.set(c, r); if (cacheVis.size > 20) cacheVis.delete(cacheVis.keys().next().value); return r; }
  let envSlot = -1;

  // ---------- MATRIZ
  const ov = opts.lienzo; ov.width = W; ov.height = H; const ox = ov.getContext('2d');
  function matriz(t, x0, y0, cel, k, al) { for (let i = 0; i < t.length; i++) { const g = glifoM(t[i]); if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { if (!(Math.floor(g / 2 ** (34 - (r * 5 + c))) % 2)) continue;
      const h = ((i * 131 + r * 17 + c * 7) % 97) / 97, vis = cl((k * 1.15 - (i + h * .8) / t.length) * 14); if (vis <= 0) continue;
      ox.fillStyle = 'rgba(236,240,248,' + (al * vis) + ')'; const s = cel * .8; ox.fillRect(x0 + i * cel * 6.2 + c * cel + (cel - s) / 2, y0 + r * cel + (cel - s) / 2, s, s); }
    if ('ÁÉÍÓÚ'.includes(t[i])) { const vis = cl((k * 1.15 - i / t.length) * 14); ox.fillStyle = 'rgba(236,240,248,' + (al * vis) + ')'; const s = cel * .8;
      ox.fillRect(x0 + i * cel * 6.2 + 3 * cel + (cel - s) / 2, y0 - 2.6 * cel, s, s); ox.fillRect(x0 + i * cel * 6.2 + 2 * cel + (cel - s) / 2, y0 - 1.6 * cel, s, s); } } }

  // ---------- el plan: todo sale del reloj
  const cacheSeguir = new Map(), cacheObjeto = new Map();
  // la máquina a seguir en un tramo de VIGILIA: la más alta sobre la sala al empezar el tramo (iluminada si la hay)
  function seguida(k) {
    if (cacheSeguir.has(k)) return cacheSeguir.get(k);
    const d = new Date(k * SLOT + 1000); cielo.tCull = -1e15; const e = cielo.ahora(d); let m = null;
    for (const v of e.vis) { const pun = v.el + (v.luz > .5 ? 30 : 0) - (k % 2 && v.s.familia === 'STARLINK' && h32(k) < .35 ? 25 : 0); if (!m || pun > m.p) m = { p: pun, i: cielo.sats.indexOf(v.s) }; }
    const r = m ? m.i : 0; cacheSeguir.set(k, r); if (cacheSeguir.size > 50) cacheSeguir.delete(cacheSeguir.keys().next().value); return r;
  }
  // EL OBJETO de un tramo de 5 min: el paso iluminado más alto (si supera 70°), con el instante exacto de su cénit
  function objetoDe(q) {
    if (cacheObjeto.has(q)) return cacheObjeto.get(q);
    const t0 = q * SLOT_OBJ; let mejor = null;
    // candidatas: las que al empezar el tramo están por encima de −25° (las únicas que pueden pasar por el cénit en 5 min)
    const d0 = new Date(t0), g0 = satellite.gstime(d0), s0 = cielo.sol(d0), cand = [];
    for (const sx of cielo.sats) { const m = cielo.mira(sx, d0, g0, s0, null); if (m && m.el > -25 && m.km < 4000) cand.push(sx); }
    for (let t = t0 + 8000; t < t0 + SLOT_OBJ - 12000; t += 4000) { const d = new Date(t), g = satellite.gstime(d), sl = cielo.sol(d);
      for (const sx of cand) { const v = cielo.mira(sx, d, g, sl, null); if (v && v.luz > .8 && v.el > 70 && (!mejor || v.el > mejor.el)) mejor = { el: v.el, t, id: sx.id }; } }
    if (mejor) { // afina el instante del cénit (±4 s, cada 0,25 s)
      const i = cielo.sats.findIndex(s => s.id === mejor.id); let best = mejor.t, be = -1;
      for (let t = mejor.t - 4000; t <= mejor.t + 4000; t += 250) { const d = new Date(t), g = satellite.gstime(d), sl = cielo.sol(d); const m = cielo.mira(cielo.sats[i], d, g, sl, null); if (m && m.el > be) { be = m.el; best = t; } }
      mejor = { i, tz: best, el: be }; }
    cacheObjeto.set(q, mejor); if (cacheObjeto.size > 20) cacheObjeto.delete(cacheObjeto.keys().next().value); return mejor;
  }
  // qué toca en el instante t (ms): {tipo, t0, t1, ...}
  function momento(t) {
    const hora = Math.floor(t / 3600000) * 3600000;
    if (t - hora < 34000) return { tipo: 'DUENO', t0: hora, t1: hora + 34000 };
    const m = (t - hora) / 60000; for (const mm of [20, 40]) { const a = hora + mm * 60000; if (t >= a && t < a + 18000) return { tipo: 'CUENTA', t0: a, t1: a + 18000 }; }
    const o = objetoDe(Math.floor(t / SLOT_OBJ)); if (o && t >= o.tz - 6000 && t < o.tz + 10000) return { tipo: 'OBJETO', t0: o.tz - 6000, t1: o.tz + 10000, o };
    const k = Math.floor(t / SLOT); return { tipo: 'VIGILIA', t0: k * SLOT, t1: (k + 1) * SLOT, k };
  }
  // los cortes que vienen (para el sonido): el próximo cambio de momento o de tramo
  function proximoCorte(t) { const m = momento(t); return m.t1; }

  const PLANOS = ['CERCA', 'ESCOLTA', 'CENIT', 'HORIZONTE', 'CERCA', 'TELESCOPIO', 'GLOBAL', 'TELAR', 'TELAR', 'TELESCOPIO'];
  let sPrevAbs = 0, cuentaPrev = 0, ultimoMomento = '';
  const eventos = [];       // para el sonido: {tipo, t(ms), ...}

  function frame(tAbs, o = {}) {
    const d = new Date(tAbs), e = opts.vivo ? cielo.todasRapido(d) : cielo.todas(d);
    const dt = sPrevAbs ? Math.min(.1, Math.max(0, (tAbs - sPrevAbs) / 1000)) : 1 / 30; sPrevAbs = tAbs;
    const M = momento(tAbs), s = (tAbs - M.t0) / 1000, dur = (M.t1 - M.t0) / 1000;
    const clave = M.tipo + M.t0; if (clave !== ultimoMomento) { ultimoMomento = clave; cuentaPrev = 0; eventos.push({ tipo: 'momento', momento: M.tipo, t: M.t0, t1: M.t1, o: M.o }); }
    const iSeg = M.tipo === 'OBJETO' ? M.o.i : seguida(Math.floor((M.tipo === 'VIGILIA' ? tAbs : M.t0) / SLOT));
    const S0 = cielo.sats[iSeg];
    const P = new THREE.Vector3(e.P[iSeg * 3], e.P[iSeg * 3 + 1], e.P[iSeg * 3 + 2]), Vv = new THREE.Vector3(e.V[iSeg * 3], e.V[iSeg * 3 + 1], e.V[iSeg * 3 + 2]);
    const up = P.clone().normalize(), fw = Vv.clone().addScaledVector(up, -Vv.dot(up)).normalize(), lado = fw.clone().cross(up).normalize(), solD = V(e.sol.u);
    const sala = V(e.sala).multiplyScalar(K), salaUp = sala.clone().normalize(), norte = new THREE.Vector3(0, 0, 1);
    sat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fw, up, lado));
    const sl = solD.clone().addScaledVector(lado, -solD.dot(lado)).normalize(), ang = Math.atan2(sl.dot(fw), sl.dot(up));
    sat.children.filter(c => c.isGroup).forEach(a => { a.rotation.set(0, 0, 0); a.rotateZ(-ang); });
    const refl = sl.clone().multiplyScalar(2 * sl.dot(solD)).sub(solD).normalize();
    const envK = Math.floor(tAbs / 600000); if (envK !== envSlot) { envSlot = envK; SC.environment = entorno(E.R, solD, up.clone().negate()); }

    let pos, mira, camUp = up, fov = 50, foco = 1e6, ap = 0, exposicion = 0, colorDueno = 0, soloDueno = 0, hilos = 0, span = 2.2, tierraNegra = 0, verCerca = false, estela = 70, expo = 1.25, desenfoque = 0, camRel = null;
    const semilla = (M.k ?? Math.floor(M.t0 / 1000)) * 7 + iSeg;
    const rr = (n) => h32(semilla * 31 + n);
    let plano = M.tipo;

    if (M.tipo === 'VIGILIA') {
      plano = opts.forzar || PLANOS[Math.floor(rr(1) * PLANOS.length)];
      if ((plano === 'CERCA' || plano === 'ESCOLTA') && !alSol(M.k, iSeg)) plano = rr(19) < .5 ? 'CENIT' : 'HORIZONTE';
      if (plano === 'TELESCOPIO' && (P.clone().multiplyScalar(K).sub(sala).normalize().dot(salaUp) < .3 || !alSol(M.k, iSeg))) plano = 'TELAR';   // solo si se ve de verdad desde la sala
      const u = s / dur;
      if (plano === 'CERCA') {               // a pocos metros, girando despacio alrededor de la máquina que pasa sobre la sala
        // la cámara gira despacio alrededor del reflejo del sol: el brillo barre las células durante el plano
        const dM = (W < H ? mix(12, 22, rr(4)) : mix(18, 46, rr(4))) * mix(1, 1.25, u), sg = rr(5) < .5 ? 1 : -1, g0 = mix(-.95, -.55, rr(2)) * sg;   // nunca justo en el espejo: quemaría el panel entero
        camRel = refl.clone().applyAxisAngle(sl, g0 + sg * mix(0, .4, ease(u))).applyAxisAngle(up, mix(-.45, .45, rr(3))).addScaledVector(lado, .22).normalize().multiplyScalar(dM);
        fov = mix(32, 48, rr(6)); verCerca = true; desenfoque = .85; estela = 40; expo = 1.15;
      } else if (plano === 'ESCOLTA') {      // a unos kilómetros: la máquina es un punto sobre la curva de la Tierra
        const dM = mix(900, 5000, rr(7)) * mix(1, 1.6, u), a = rr(8) * 6.283;
        camRel = fw.clone().multiplyScalar(Math.cos(a) * .8).addScaledVector(lado, Math.sin(a) * .8).addScaledVector(up, .35 + rr(9) * .3).normalize().multiplyScalar(dM);
        fov = mix(40, 60, rr(10)); verCerca = dM < 4000; estela = 10;
      } else if (plano === 'CENIT') {        // sobre la vertical de la sala, mirándola: la sala es un punto que late y las máquinas pasan
        const h = mix(700, 1500, rr(11)) * mix(1, 1.15, u), off = new THREE.Vector3(0, 0, 1).cross(salaUp).normalize();
        pos = salaUp.clone().multiplyScalar(E.RT + h / 10).addScaledVector(off, mix(-30, 30, rr(12)) + u * 6);
        mira = sala.clone(); camUp = norte; fov = mix(48, 66, rr(13)); exposicion = Math.pow(.35, dt); estela = 25;
      } else if (plano === 'TELESCOPIO') {   // desde la sala, con teleobjetivo y exposición larga: la máquina cruza el campo de estrellas y deja su raya
        const tMid = (M.t0 + M.t1) / 2, Pm = P.clone().addScaledVector(Vv, (tMid - tAbs) / 1000);
        pos = sala.clone().multiplyScalar(1.00003); mira = Pm.multiplyScalar(K);
        const dirV = mira.clone().sub(pos).normalize(); camUp = salaUp.clone().addScaledVector(dirV, -salaUp.dot(dirV)).normalize();
        fov = mix(9, 15, rr(40)); estela = 0; exposicion = Math.pow(.92, dt * 30) ; expo = 1.5;
      } else if (plano === 'TELAR') {        // el telar: sin la Tierra (un disco negro), solo los hilos de las órbitas reales tejiéndose
        const dist = Math.exp(mix(Math.log(17000), Math.log(60000), rr(30))), el = mix(-.9, .9, rr(31)), az0 = rr(32) * 6.283 + u * mix(.05, .16, rr(33)) * (rr(34) < .5 ? 1 : -1);
        const e1 = salaUp.clone().cross(norte).normalize(), e2 = salaUp.clone().cross(e1).normalize();
        const dd = salaUp.clone().multiplyScalar(Math.cos(el) * Math.cos(az0)).addScaledVector(e1, Math.cos(el) * Math.sin(az0)).addScaledVector(e2, Math.sin(el)).normalize();
        pos = dd.multiplyScalar(dist * K * mix(1, .9, ease(u)) * Math.max(1, H / W * .9));
        // composición: la Tierra negra a un tercio, no en el centro
        const der = new THREE.Vector3().crossVectors(pos.clone().negate().normalize(), norte).normalize();
        mira = der.multiplyScalar(E.RT * mix(.9, 1.6, rr(35)) * (rr(36) < .5 ? 1 : -1) * Math.min(1, W / H) ** 2);
        camUp = norte; fov = mix(28, 44, rr(37)); estela = 0; hilos = 1; span = mix(1.6, 3.4, rr(38)); tierraNegra = 1; expo = 1.25;
        colorDueno = rr(39) < .35 ? ease(seg(s, 6, 14)) : 0;
      } else if (plano === 'GLOBAL') {       // la jaula desde lejos, cada máquina con el color de su dueño (sin apagar a nadie: eso es de la hora en punto)
        const dist = Math.exp(mix(Math.log(11000), Math.log(52000), rr(20))), el = mix(-.6, .9, rr(21)), az0 = rr(22) * 6.283 + u * mix(.08, .22, rr(23)) * (rr(24) < .5 ? 1 : -1);
        const ref = rr(25) < .5 ? solD.clone() : salaUp.clone(), e1 = ref.clone().cross(norte).normalize(), e2 = ref.clone().cross(e1).normalize();
        const dd = ref.clone().multiplyScalar(Math.cos(el) * Math.cos(az0)).addScaledVector(e1, Math.cos(el) * Math.sin(az0)).addScaledVector(e2, Math.sin(el)).normalize();
        pos = dd.multiplyScalar(dist * K * mix(1, .92, u)); mira = new THREE.Vector3(0, 0, 0).addScaledVector(e1, mix(-300, 300, rr(26))); camUp = norte;
        fov = mix(30, 52, rr(27)); estela = 0; hilos = .8; span = 1.3; colorDueno = ease(seg(s, .8, 5)); expo = 1.2;
      } else {                                 // HORIZONTE: a ras de la capa, mirando al borde de la Tierra
        const h = mix(320, 520, rr(14)), az = (rr(15) < .5 ? Math.atan2(solD.dot(norte), solD.dot(new THREE.Vector3(0, 0, 1).cross(salaUp).normalize())) : rr(16) * 6.283) + u * .12;
        const este = new THREE.Vector3(0, 0, 1).cross(salaUp).normalize(), nor = salaUp.clone().cross(este);
        const hz = este.clone().multiplyScalar(Math.cos(az)).addScaledVector(nor, Math.sin(az));
        pos = salaUp.clone().multiplyScalar(E.RT + h / 10); mira = pos.clone().addScaledVector(hz.addScaledVector(salaUp, -mix(.18, .32, rr(17))).normalize(), 1);
        camUp = salaUp; fov = mix(56, 70, rr(18)); estela = 16; exposicion = Math.pow(.3, dt);
      }
    } else if (M.tipo === 'OBJETO') {        // el destello real en el cénit (tz = 6 s dentro del momento)
      const giro = mix(-.55, .5, ease(seg(s, 0, 14))), dM = mix(9, 12, s / dur) * Math.max(1, H / W * 1.5);
      camRel = refl.clone().applyAxisAngle(sl, giro).addScaledVector(lado, .28 * Math.min(1, W / H)).normalize().multiplyScalar(dM);
      fov = 40; verCerca = true; desenfoque = .9; estela = 30; expo = 1.05 * Math.min(1, s / .8);
    } else if (M.tipo === 'CUENTA') {        // se aleja de 12 m a 900 km mirando a la máquina
      const dM = 12 * Math.pow(900000 / 12, ease(seg(s, .5, 16)));
      camRel = refl.clone().applyAxisAngle(sl, .5).addScaledVector(lado, .28).normalize().multiplyScalar(dM);
      fov = mix(40, 56, seg(s, 0, 16)); verCerca = dM < 4000; foco = Math.max(.01, dM / 1000); ap = mix(0, .9, seg(s, .5, 4)) * (1 - seg(s, 12, 15));
      desenfoque = .9 * (1 - seg(s, 0, 4)); estela = mix(12, 70, seg(s, 6, 15));
    } else {                                   // EL DUEÑO: la jaula
      const k = ease(seg(s, 0, 9)), dist = Math.exp(mix(Math.log(7500), Math.log(21000), k));
      const dd = salaUp.clone().multiplyScalar(.5).add(solD.clone().multiplyScalar(-.25)).addScaledVector(norte, .55).normalize();
      pos = dd.multiplyScalar(dist * K); mira = new THREE.Vector3(0, 0, 0).addScaledVector(lado, mix(0, -500, k)); camUp = norte; fov = mix(36, 56, k); estela = 0; hilos = mix(.5, 1, k); span = mix(.8, 2.6, k);
      colorDueno = ease(seg(s, 5, 10)); soloDueno = s < 22 ? 0 : ease(seg(s, 22, 23.2)); expo = 1.2;
    }
    const luzAqui = Math.max(0, e.L[iSeg]); sol.intensity = 7 * luzAqui;
    tierraLuz.intensity = mix(.35, 1.9, cl(up.dot(solD) + .35)) * (verCerca ? 1 : 0);
    if (M.tipo === 'VIGILIA' && plano === 'CERCA' && camRel) {
      // fuera del reflejo, las células son vidrio oscuro: se levanta la luz de Tierra y la exposición, como haría un operador
      const spec = cl((camRel.clone().normalize().dot(refl) - .55) / .4);
      tierraLuz.intensity = Math.max(tierraLuz.intensity, 1.4); hemi.intensity = mix(3.2, 1.4, spec); expo *= mix(1.75, 1, spec);
    } else hemi.intensity = 1.2;
    if (camRel) {
      sat.position.copy(camRel).negate(); tierraLuz.position.copy(sat.position).addScaledVector(up, -40); tierraLuz.target.position.copy(sat.position); sol.position.copy(sat.position).addScaledVector(solD, 40); sol.target.position.copy(sat.position);
      pos = P.clone().addScaledVector(camRel, .001).multiplyScalar(K);
      const obj = camRel.clone().negate().addScaledVector(lado, camRel.length() < 100 ? 2.2 * Math.min(1, W / H) : 0);
      mira = pos.clone().addScaledVector(obj.normalize(), 1);
    }
    // operador: deriva de cámara en mano (más viva cerca)
    const amp = plano === 'TELESCOPIO' ? 0 : verCerca ? .012 : M.tipo === 'DUENO' ? .002 : .005, dir_ = mira.clone().sub(pos).normalize(), der = dir_.clone().cross(camUp).normalize(), arr = der.clone().cross(dir_);
    const ta = tAbs / 1000, n1 = Math.sin(ta * .71 + 1.3) * .6 + Math.sin(ta * 1.37 + .4) * .3 + Math.sin(ta * 2.9) * .1, n2 = Math.sin(ta * .53 + 2.1) * .6 + Math.sin(ta * 1.13 + .9) * .3 + Math.sin(ta * 3.3 + 1) * .1;
    const dm = mira.distanceTo(pos); mira = mira.clone().addScaledVector(der, n1 * amp * dm).addScaledVector(arr, n2 * amp * dm);
    // entrada de cada plano desde negro (corte limpio)
    expo *= Math.min(1, s / .5) * (M.tipo === 'DUENO' && s > dur - 2 ? Math.max(0, (dur - s) / 2) : 1);
    e.estela = estela; e.hilos = hilos; e.span = span; E.mueve(e);
    E.dibuja({ t: tAbs, pos, mira, up: camUp, fov, foco, ap, cerca: SC, verCerca, exposicion: s < .1 ? 0 : exposicion, colorDueno, soloDueno, expo, desenfoque, tierraNegra });

    // ---------- la máquina escribe (lo mínimo, solo lo que es dato)
    ox.clearRect(0, 0, W, H); ox.drawImage(cv, 0, 0); const cel = H / 200, alt = Math.round(P.length() - 6378.137);
    const dueno = NOMBRE_DUENO[S0.grupo || 'RESTO'], nombre = S0.nombre.replace(/[\[\]]/g, '').replace(/\s+/g, ' ');
    const nocheSala = solD.dot(salaUp) < -.1;
    // una línea que cabe siempre: si no cabe al tamaño pedido, encoge
    const linea = (t, y, c0, k, al) => { const c = Math.min(c0, W * .88 / Math.max(1, t.length * 6.2)); matriz(t, W * .06, y, c, k, al); };
    if (M.tipo === 'VIGILIA' && s < 10.5) { const a = Math.min(1, (10.5 - s) / 1.4), sv = sobreSala(M.t0), f = fechaDe(S0);
      linea(nombre + ' · ' + dueno + ' · ' + miles(alt) + ' KM', H * .84, cel * .85, seg(s, .6, 3), .72 * a);
      const g = glosaVigilia({ nombre: S0.nombre, id: S0.id, grupo: S0.grupo || 'RESTO', dueno, alt, vel: Vv.length(), periodo: S0.r && S0.r.no ? 2 * Math.PI / S0.r.no : 0,
        lanzado: f, ahora: d, hermanos: (porGrupo[S0.grupo || 'RESTO'] || 1) - 1, luz: luzAqui, nocheSala, visibles: sv.vis }, M.k * 13 + iSeg);
      linea(g, H * .84 + cel * 10, cel * .85, seg(s, 3, 7), .5 * a); }
    if (M.tipo === 'OBJETO') { const a = Math.min(1, (dur - s) / 1.5), f = fechaDe(S0);
      linea(nombre + ' · ' + alt + ' KM · ' + dueno, H * .80, cel, seg(s, 3, 8), .9 * a);
      linea((f ? 'LANZADO EL ' + f.getUTCDate() + ' ' + MES[f.getUTCMonth()] + ' ' + f.getUTCFullYear() + ' · ' : '') + 'AHORA, SOBRE ESTA SALA', H * .80 + cel * 11, cel, seg(s, 5, 10), .55 * a);
      linea(glosaObjeto({ nocheSala }, Math.floor(M.t0 / 1000)), H * .80 + cel * 22, cel * .85, seg(s, 8, 12.5), .45 * a); }
    let cuenta = 0;
    if (M.tipo === 'CUENTA' || (M.tipo === 'DUENO' && s < 20)) {
      const rKm = Math.max(.02, pos.distanceTo(P.clone().multiplyScalar(K)) * 10 * 1.1);
      for (let j = 0; j < total; j++) { if (e.L[j] < 0) continue; const dx = e.P[j * 3] - P.x, dy = e.P[j * 3 + 1] - P.y, dz = e.P[j * 3 + 2] - P.z; if (dx * dx + dy * dy + dz * dz < rKm * rKm) cuenta++; }
      if (cuenta > cuentaPrev) eventos.push({ tipo: 'cuenta', t: tAbs, n: cuenta, dn: cuenta - cuentaPrev }); cuentaPrev = Math.max(cuentaPrev, cuenta);
      const a = M.tipo === 'CUENTA' ? Math.min(1, s / 1) * Math.min(1, (dur - s) / 1.5) : Math.min(1, s / 1) * Math.min(1, (20.6 - s) / .6);
      matriz(miles(cuentaPrev), W * .06, H * .80, cel * 1.9, 1, .95 * a); matriz(cuentaPrev === 1 ? 'MÁQUINA' : 'MÁQUINAS', W * .06, H * .80 + cel * 16, cel, 1, .5 * a);
      if (M.tipo === 'CUENTA') linea(glosaCuenta({ total, nuevos }, Math.floor(M.t0 / 60000)), H * .80 + cel * 27, cel * .85, seg(s, 12, 15), .5 * a); }
    if (M.tipo === 'DUENO' && s >= 24) { const a = Math.min(1, (dur - .5 - s) / 2.5), sv = sobreSala(M.t0);
      const [l1, l2, nota] = glosaDueno({ deUno, total, salaUno: sv.uno, salaTotal: sv.vis }, Math.floor(M.t0 / 3600000));
      const cD = Math.min(cel * 1.15, W * .88 / (Math.max(l1.length, l2.length) * 6.2));   // las dos líneas, al mismo cuerpo
      matriz(l1, W * .06, H * .78, cD, seg(s, 24, 27.5), .94 * a);
      matriz(l2, W * .06, H * .78 + cD * 11, cD, seg(s, 26, 29.5), .7 * a);
      if (nota) linea(nota, H * .78 + cD * 11 + cel * 13, cel * .7, seg(s, 28.5, 31), .4 * a); }

    return { momento: M.tipo, plano, s, dur, sat: S0.nombre, dueno, alt, cuenta: cuentaPrev, iluminadas: e.L ? null : null, proximoCorte: M.t1 };
  }
  function resize(w, h) { W = w; H = h; ov.width = w; ov.height = h; E.resize(w, h); }
  // cuántas máquinas iluminadas hay ahora sobre la sala (para el sonido; barato: usa la lista de visibles)
  function sobreLaSala(tAbs) { const e = cielo.ahora(new Date(tAbs)); return { vis: e.vis, iluminadas: e.vis.filter(v => v.luz > .5).length }; }
  return { frame, resize, momento, proximoCorte, sobreLaSala, eventos, cielo, total, deUno };
}
