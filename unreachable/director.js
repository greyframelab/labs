// VØID_LOOM · UNREACHABLE — el DIRECTOR. La consola decide el PLAN con el dato en vivo; consola y salida lo dibujan igual.
//   RESPIRACIÓN  siempre: la cámara se desliza a ras del lienzo por donde acaba de pasar algo (tramos de 30 s).
//   DESGARRO     cuando las retiradas se disparan (más del triple de lo normal): la cámara baja a la herida más grande.
//   SILENCIO     si IODA detecta un país caído: su región se enciende roja desde dentro (cada 10 min, 30 s).
//   BALANCE      en punto: la cámara se eleva y ve el cuadro entero; la máquina escribe la hora.
// Lo que se escribe sale del dato de ese instante (glosas.js). Nada se inventa: sin flujo, no hay heridas nuevas.
import { glosaRespira, glosaDesgarro, glosaSilencio, glosaBalance, glosaApertura } from './glosas.js';

const SLOT = 30000;
const PLANOS = ['RASANTE', 'MACRO', 'HORIZONTE', 'VUELO', 'CONTRAPICADO'];   // escala: medio, cerca, lejos, cerca, cerca-abajo
// el plano n: una permutación por bloque de cinco, que nunca repite el último del bloque anterior
function plano(n) { const b = Math.floor(n / 5), perm = (bb) => { const p = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = Math.floor(h32(bb * 97 + i) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; };
  const p = perm(b); if (b > 0 && p[0] === perm(b - 1)[4]) [p[0], p[1]] = [p[1], p[0]]; return PLANOS[p[n % 5]]; }
function xy2d(x, y) { let d = 0; for (let s = 128; s > 0; s >>= 1) { const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; } } return d; }
function d2xy(d) { let x = 0, y = 0, t = d; for (let s = 1; s < 256; s *= 2) { const rx = 1 & (t >> 1), ry = 1 & (t ^ rx); if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; } x += s * rx; y += s * ry; t >>= 2; } return [x, y]; }
// un punto a lo largo del hilo (d continuo, interpolado entre vértices), en el lienzo [0,1]²
function enHilo(d) { d = Math.max(0, Math.min(65534, d)); const i = Math.floor(d), f = d - i, a = d2xy(i), b = d2xy(i + 1); return [((a[0] + (b[0] - a[0]) * f) + .5) / 256, ((a[1] + (b[1] - a[1]) * f) + .5) / 256]; }
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const cl = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => cl((t - a) / (b - a));
const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const nombrePais = (() => { let dn = null; try { dn = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (e) {} return (cc, en) => ((dn && dn.of(cc)) || en || cc).toUpperCase(); })();

// ---------- el PLAN (solo en la consola)
export function crearPlanificador({ paises, redes, datos }) {
  const ixPais = new Map(paises.map((p, i) => [p[0], i + 1])), grandes = paises.filter(p => p[4] > 3000);
  let plan = null, heridas = [], base = 3, inicio = null;               // heridas recientes: [{x,y,tam,t,red}]
  function nota(ev) { if (ev.tipo !== 'R') return; const r = ev.rects[0]; heridas.push({ x: (r[0] + r[2] / 2) / 2048, y: (r[1] + r[3] / 2) / 2048, tam: r[2] * r[3] * ev.rects.length, t: ev.t, red: ev.red }); if (heridas.length > 400) heridas.splice(0, 100); }
  function decide(t) {
    const hora = Math.floor(t / 3600000) * 3600000, k = Math.floor(t / SLOT), rit = datos.ritmo(10), rit10 = datos.ritmo(600);
    base = mix(base, Math.max(1, rit10.R), .02);
    if (inicio === null) inicio = t;
    const sigue = plan && t < plan.t1 && plan.tipo !== 'RESPIRACION';
    if (sigue) return plan;
    // la apertura enseña la regla: el hilo recorre todo internet, se corta, la cámara baja. Al arrancar y cada 10 min.
    const fase = t % 600000, ap0 = t - inicio < 26000 ? inicio : (fase >= 300000 && fase < 326000 ? t - fase + 300000 : null);
    if (ap0 !== null) { const ult = heridas.filter(h => t - h.t < 20000).sort((a, b) => b.tam - a.tam)[0];
      return plan = { tipo: 'APERTURA', t0: ap0, t1: ap0 + 26000, k, x: ult ? ult.x : .5, y: ult ? ult.y : .5, lineas: glosaApertura(k) }; }
    // en punto: el balance
    if (t - hora < 30000) { const h = datos.hora(); return plan = { tipo: 'BALANCE', t0: hora, t1: hora + 30000, k, x: .5, y: .5, lineas: glosaBalance({ R: h.R, A: h.A, redes: Object.keys(redes).length }, Math.floor(hora / 3600000)) }; }
    // un país caído (IODA): cada 10 min, 30 s
    const ap = datos.apagones; if (ap.length && (t % 600000) < 30000) { const a = ap[Math.floor(t / 600000) % ap.length], i = ixPais.get(a.cc);
      if (i) { const p = paises[i - 1]; return plan = { tipo: 'SILENCIO', t0: t - (t % 600000), t1: t - (t % 600000) + 30000, k, x: p[2], y: p[3], pais: i, lineas: glosaSilencio({ nombre: nombrePais(a.cc, p[1]) }, k) }; } }
    // las retiradas se disparan: a la herida más grande de los últimos segundos
    if (rit.R > Math.max(6, base * 3)) { const rec = heridas.filter(h => t - h.t < 8000).sort((a, b) => b.tam - a.tam)[0];
      if (rec) { const q = datos.quienRetira(), nom = q ? (redes[q[0]] || 'AS' + q[0]) : null;
        return plan = { tipo: 'DESGARRO', t0: t, t1: t + 20000, k, x: rec.x, y: rec.y, lineas: glosaDesgarro({ red: nom, n: q ? q[1] : 0, ritmo: rit.R }, k) }; } }
    // respiración: un tramo nuevo cada 30 s, sobre la última herida (o donde diga la semilla)
    if (plan && plan.tipo === 'RESPIRACION' && plan.k === k) return plan;
    const ult = heridas.filter(h => t - h.t < 30000); const h = ult.length ? ult[Math.floor(h32(k) * ult.length)] : null;
    return plan = { tipo: 'RESPIRACION', t0: k * SLOT, t1: (k + 1) * SLOT, k, x: h ? h.x : grandes[Math.floor(h32(k * 7) * grandes.length)][2], y: h ? h.y : grandes[Math.floor(h32(k * 7) * grandes.length)][3],   // sin heridas: sobre el espacio de un país con mucha red
      lineas: glosaRespira({ ritmo: rit.R, anuncios: rit.A, redes: Object.keys(redes).length, vivo: datos.vivo }, k) };
  }
  return { nota, decide, get plan() { return plan; } };
}

// ---------- el FRAME (consola y salida): cámara y texto a partir del plan y del reloj
// directo: la salida enseña el lienzo WebGL tal cual (sin copiarlo cada frame a un lienzo 2D)
export function crearDirector({ L, lienzo, w, h, directo = false }) {
  let W = w, H = h; const ox = lienzo.getContext('2d'); lienzo.width = W; lienzo.height = H;
  let cxT = ox; const tcv = document.createElement('canvas'), tcx = tcv.getContext('2d');
  // la capa de texto se rehace y se sube a la GPU solo si cambia: cada llamada se anota (con k y alfa redondeados, invisibles
  // a simple vista) y si el frame pide exactamente lo mismo que el anterior no se toca. Antes: lienzo entero + mipmaps cada frame
  let opsT = null, claveT = '', textoNuevo = true;
  function matriz(...a) { if (opsT) { opsT.push(a); return; } matrizYa(...a); }
  function matrizYa(t, x0, y0, cel, k, al, rojo) { for (let i = 0; i < t.length; i++) { const g = glifoM(t[i]); if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { if (!(Math.floor(g / 2 ** (34 - (r * 5 + c))) % 2)) continue;
      const hh = ((i * 131 + r * 17 + c * 7) % 97) / 97, vis = cl((k * 1.15 - (i + hh * .8) / t.length) * 14); if (vis <= 0) continue;
      cxT.fillStyle = (rojo ? 'rgba(255,45,35,' : 'rgba(236,240,248,') + (al * vis) + ')'; const s = cel * .8; cxT.fillRect(x0 + i * cel * 6.2 + c * cel + (cel - s) / 2, y0 + r * cel + (cel - s) / 2, s, s); }
    if ('ÁÉÍÓÚ'.includes(t[i])) { const vis = cl((k * 1.15 - i / t.length) * 14); cxT.fillStyle = (rojo ? 'rgba(255,45,35,' : 'rgba(236,240,248,') + (al * vis) + ')'; const s = cel * .8;
      cxT.fillRect(x0 + i * cel * 6.2 + 3 * cel + (cel - s) / 2, y0 - 2.6 * cel, s, s); cxT.fillRect(x0 + i * cel * 6.2 + 2 * cel + (cel - s) / 2, y0 - 1.6 * cel, s, s); } } }
  const linea = (t, y, c0, k, al) => { const c = Math.min(c0, W * .88 / Math.max(1, t.length * 6.2)); matriz(t, W * .06, y, c, k, al); };

  function frame(tAbs, plan, salida) {
    if (!plan) return;
    const s = (tAbs - plan.t0) / 1000 * (plan.vel || 1), dur = (plan.t1 - plan.t0) / 1000 * (plan.vel || 1), u = cl(s / dur), rr = (n) => h32(plan.k * 31 + n);
    let pos, mira, fov = 40, expo = 1.3, paises = [], hilo = .035, trazo = 1, amb = .3;
    const x = plan.x, y = plan.y, ang = rr(1) * 6.283, dx = Math.cos(ang), dy = Math.sin(ang);
    if (plan.tipo === 'RESPIRACION') {           // cinco planos que se alternan cada 15 s, sin repetir tipo y alternando escala
      const n = plan.k * 2 + (s >= 15 ? 1 : 0), sl = plan.plano ? u : (s % 15) / 15, q = (m) => h32(n * 53 + m), tipo = plan.plano || plano(n), a2 = q(1) * 6.283, ex = Math.cos(a2), ey = Math.sin(a2);
      const jj = plan.plano ? 0 : .05, wx = x + (q(2) - .5) * jj, wy = y + (q(3) - .5) * jj, ent = plan.plano ? 1 : cl((s % 15) / .8);
      expo = 1.2 * (.35 + .65 * ent);
      if (tipo === 'RASANTE') {                  // travelling rasante sobre el campo
        const z = mix(.035, .065, q(4)), L0 = mix(.10, .15, q(5)), av = mix(-.5, .5, sl) * L0 * .6;
        pos = [wx - ex * (L0 - av), wy - ey * (L0 - av), z]; mira = [wx + ex * av * .5, wy + ey * av * .5, 0]; fov = mix(38, 46, q(6));
      } else if (tipo === 'MACRO') {             // pegado al hilo: el momento en que se rompe
        const r = mix(.026, .016, ease(sl)), z = mix(.008, .005, sl);
        pos = [wx - ex * r, wy - ey * r, z]; mira = [wx, wy, .003]; fov = 32;
      } else if (tipo === 'VUELO') {             // la cámara recorre el hilo, dirección a dirección
        const d0 = xy2d(Math.floor(wx * 256), Math.floor(wy * 256)), d = d0 - 90 + sl * 80, p = enHilo(d), m = enHilo(d + 10);
        pos = [p[0], p[1], .012]; mira = [m[0], m[1], .002]; fov = 50;
      } else if (tipo === 'CONTRAPICADO') {      // desde la laca hacia arriba: los haces altos como columnas
        const r = mix(.06, .045, sl); pos = [wx - ex * r, wy - ey * r, .004]; mira = [wx, wy, .022]; fov = 50;
      } else {                                   // HORIZONTE: muy bajo y lejos, internet como una línea de luz
        const r = mix(.42, .36, sl); pos = [wx - ex * r, wy - ey * r, .009]; mira = [wx, wy, .006]; fov = 26; hilo = .05;
      }
    } else if (plan.tipo === 'DESGARRO') {      // baja al desgarro: un bosque de haces
      const e = ease(seg(s, 0, 8)), z = mix(.10, .045, e), r = mix(.22, .11, e);
      pos = [x - dx * r, y - dy * r, z]; mira = [x, y, mix(0, .01, e)]; fov = mix(44, 40, u); expo = 1.3;
    } else if (plan.tipo === 'SILENCIO') {      // el país: su tramo del hilo arde rojo
      const z = mix(.14, .09, ease(u)), r = mix(.24, .16, u);
      pos = [x - dx * r, y - dy * r, z]; mira = [x, y, 0]; paises = [{ i: plan.pais, k: ease(seg(s, 2, 8)) * (1 - seg(s, dur - 2, dur)) }];
    } else if (plan.tipo === 'APERTURA') {      // CÉNIT: el hilo recorre todas las direcciones; después baja al primer corte
      const baja = ease(seg(s, 15, 24)), z = mix(1.5, .06, baja);
      const cx = mix(.5, x, baja), cy = mix(.5, y, baja), off = mix(.002, .12, baja); pos = [cx - dx * off, cy - dy * off, z]; mira = [cx, cy, 0];
      fov = 38; trazo = ease(seg(s, .5, 12)); hilo = mix(2.2, .035, baja); expo = mix(1.5, 1.3, baja); amb = mix(1, .3, baja);
    } else {                                     // BALANCE: el cuadro entero, desde arriba
      const z = mix(.6, 1.5, ease(u)); pos = [.5 + Math.cos(u * .6 + rr(6) * 6) * .04, .5001 + .35 * (1 - ease(u)), z]; mira = [.5, .5, 0]; fov = 38; hilo = mix(.12, .4, ease(u));
    }
    // el texto se escribe en su propia capa y entra en la imagen (gradación, grano, brillo), no encima
    if (tcv.width !== W || tcv.height !== H) { tcv.width = W; tcv.height = H; }
    opsT = []; let hayTexto = false;
    const cel = H / 200, a = plan.tipo === 'APERTURA' ? cl((s - 1) / 1) * cl((15 - s) / 1.5) : Math.min(1, s / 1) * cl((Math.min(dur, 12) - s) / 1.5);
    if (plan.poema) for (const v of plan.poema) {            // versos con su tiempo (reel): centrados, aparecen letra a letra
      const ss = plan.sAbs ?? s; if (ss < v.t0 || ss > v.t1) continue; const al = cl((ss - v.t0) / .5) * cl((v.t1 - ss) / .6), k = cl((ss - v.t0) / Math.max(.6, v.t.length * .028));
      const lineas = v.t.split('\n'), c0 = Math.min(W * .86 / Math.max(...lineas.map(l => l.length)) / 6.2, H / 150);
      lineas.forEach((l, i) => matriz(l, (W - l.length * c0 * 6.2) / 2, H * (v.y ?? .5) + (i - (lineas.length - 1) / 2) * c0 * 11, c0, k, al * .95, v.rojo)); hayTexto = true; }
    if (plan.firma) { const c2 = Math.min(H / 260, W * .8 / (23 * 6.2)), tx = 'VØID_LOOM · UNREACHABLE'; matriz(tx, (W - tx.length * c2 * 6.2) / 2, H * .5 - c2 * 3.5, c2, plan.firma, plan.firma * .9); hayTexto = true; }
    if (!plan.sinTexto && a > 0 && plan.lineas) { plan.lineas.forEach((l, i) => linea(l, H * .82 + i * cel * 10.5, cel * (i ? .82 : 1), seg(s, (plan.tipo === 'APERTURA' ? 1.5 + i * 5 : .6 + i * 1.8), (plan.tipo === 'APERTURA' ? 4.5 + i * 5 : 3.5 + i * 2)), (i ? .5 : .88) * a)); hayTexto = true; }
    { const cl2 = opsT.map((o) => o[0] + '|' + Math.round(o[1]) + '|' + Math.round(o[2]) + '|' + o[3].toFixed(2) + '|' + Math.round(Math.min(1, o[4]) * 160) + '|' + Math.round(o[5] * 128) + '|' + (o[6] ? 1 : 0)).join('~') + '#' + W + 'x' + H;
      const ops = opsT; opsT = null; textoNuevo = cl2 !== claveT;
      if (textoNuevo) { claveT = cl2; tcx.clearRect(0, 0, W, H); cxT = tcx; for (const o of ops) matrizYa(...o); } }
    cxT = ox;
    L.dibuja({ pos, mira, fov, expo: expo * Math.min(1, s / .6), t: tAbs, paises, hilo, trazo, amb, paisPos: plan.tipo === 'SILENCIO' ? [x, y] : null, texto: hayTexto ? tcv : null, textoNuevo, inscripciones: !plan.sinInscripciones && (plan.tipo !== 'APERTURA' || s > 16) });
    if (!directo) { ox.clearRect(0, 0, W, H); ox.drawImage(L.R.domElement, 0, 0, W, H); }
    return { tipo: plan.tipo, s, dur };
  }
  function resize(w2, h2) { W = w2; H = h2; lienzo.width = W; lienzo.height = H; L.resize(W, H); }
  return { frame, resize };
}
