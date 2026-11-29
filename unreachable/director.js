// VØID_LOOM · UNREACHABLE — el DIRECTOR. La consola decide el PLAN con el dato en vivo; consola y salida lo dibujan igual.
//   RESPIRACIÓN  siempre: la cámara se desliza a ras del lienzo por donde acaba de pasar algo (tramos de 30 s).
//   DESGARRO     cuando las retiradas se disparan (más del triple de lo normal): la cámara baja a la herida más grande.
//   SILENCIO     si IODA detecta un país caído: su región se enciende roja desde dentro (cada 10 min, 30 s).
//   BALANCE      en punto: la cámara se eleva y ve el cuadro entero; la máquina escribe la hora.
// Lo que se escribe sale del dato de ese instante (glosas.js). Nada se inventa: sin flujo, no hay heridas nuevas.
import { glosaRespira, glosaDesgarro, glosaSilencio, glosaBalance } from './glosas.js';
import { escaner, pulso } from './reloj.js';

const SLOT = 30000;
const h32 = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const cl = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => cl((t - a) / (b - a));
const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const nombrePais = (() => { let dn = null; try { dn = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (e) {} return (cc, en) => ((dn && dn.of(cc)) || en || cc).toUpperCase(); })();

// ---------- el PLAN (solo en la consola)
export function crearPlanificador({ paises, redes, datos }) {
  const ixPais = new Map(paises.map((p, i) => [p[0], i + 1])), grandes = paises.filter(p => p[4] > 3000);
  let plan = null, heridas = [], base = 3;               // heridas recientes: [{x,y,tam,t,red}]
  function nota(ev) { if (ev.tipo !== 'R') return; const r = ev.rects[0]; heridas.push({ x: (r[0] + r[2] / 2) / 2048, y: (r[1] + r[3] / 2) / 2048, tam: r[2] * r[3] * ev.rects.length, t: ev.t, red: ev.red }); if (heridas.length > 400) heridas.splice(0, 100); }
  function decide(t) {
    const hora = Math.floor(t / 3600000) * 3600000, k = Math.floor(t / SLOT), rit = datos.ritmo(10), rit10 = datos.ritmo(600);
    base = mix(base, Math.max(1, rit10.R), .02);
    const sigue = plan && t < plan.t1 && plan.tipo !== 'RESPIRACION';
    if (sigue) return plan;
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
export function crearDirector({ L, lienzo, w, h }) {
  let W = w, H = h; const ox = lienzo.getContext('2d'); lienzo.width = W; lienzo.height = H;
  function matriz(t, x0, y0, cel, k, al) { for (let i = 0; i < t.length; i++) { const g = glifoM(t[i]); if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { if (!(Math.floor(g / 2 ** (34 - (r * 5 + c))) % 2)) continue;
      const hh = ((i * 131 + r * 17 + c * 7) % 97) / 97, vis = cl((k * 1.15 - (i + hh * .8) / t.length) * 14); if (vis <= 0) continue;
      ox.fillStyle = 'rgba(236,240,248,' + (al * vis) + ')'; const s = cel * .8; ox.fillRect(x0 + i * cel * 6.2 + c * cel + (cel - s) / 2, y0 + r * cel + (cel - s) / 2, s, s); }
    if ('ÁÉÍÓÚ'.includes(t[i])) { const vis = cl((k * 1.15 - i / t.length) * 14); ox.fillStyle = 'rgba(236,240,248,' + (al * vis) + ')'; const s = cel * .8;
      ox.fillRect(x0 + i * cel * 6.2 + 3 * cel + (cel - s) / 2, y0 - 2.6 * cel, s, s); ox.fillRect(x0 + i * cel * 6.2 + 2 * cel + (cel - s) / 2, y0 - 1.6 * cel, s, s); } } }
  const linea = (t, y, c0, k, al) => { const c = Math.min(c0, W * .88 / Math.max(1, t.length * 6.2)); matriz(t, W * .06, y, c, k, al); };

  function frame(tAbs, plan, salida) {
    if (!plan) return;
    const s = (tAbs - plan.t0) / 1000, dur = (plan.t1 - plan.t0) / 1000, u = cl(s / dur), rr = (n) => h32(plan.k * 31 + n);
    let pos, mira, fov = 38, foco = .58, prof = .32, expo = 1.2, paises = [];
    const x = plan.x, y = plan.y, ang = rr(1) * 6.283, dx = Math.cos(ang), dy = Math.sin(ang);
    if (plan.tipo === 'RESPIRACION') {           // travelling rasante: la cámara se desliza y mira hacia delante
      const z = mix(.014, .045, rr(2)), L0 = mix(.03, .08, rr(3)), avance = mix(-.5, .5, u) * L0;
      pos = [x - dx * (L0 * .6 - avance), y - dy * (L0 * .6 - avance), z]; mira = [x + dx * (avance + L0 * .5), y + dy * (avance + L0 * .5), 0];
      fov = mix(34, 46, rr(4)); foco = mix(.5, .66, rr(5));
    } else if (plan.tipo === 'DESGARRO') {      // baja a la herida y la mira de cerca
      const z = mix(.07, .03, ease(seg(s, 0, 7))), r = mix(.16, .07, ease(seg(s, 0, 7)));
      pos = [x - dx * r, y - dy * r, z]; mira = [x, y, 0]; fov = mix(40, 32, u); foco = .55; prof = .25;
    } else if (plan.tipo === 'SILENCIO') {      // el país: su región se enciende roja desde dentro
      const z = mix(.12, .06, ease(u)), r = mix(.16, .1, u);
      pos = [x - dx * r, y - dy * r, z]; mira = [x, y, 0]; fov = 38; prof = .45; paises = [{ i: plan.pais, k: ease(seg(s, 2, 8)) * (1 - seg(s, dur - 2, dur)) }];
    } else {                                     // BALANCE: el cuadro entero, desde arriba
      const z = mix(.5, .95, ease(u)); pos = [.5 + Math.cos(u * .6 + rr(6) * 6) * .05, 1.15 + u * .1, z]; mira = [.5, .5, 0]; fov = 34; prof = .6; foco = .5;
    }
    // la luz rasante gira muy despacio; un barrido de brillo recorre la laca
    L.dibuja({ pos, mira, fov, foco, prof, expo: expo * Math.min(1, s / .6), t: tAbs, paises, barrido: Math.sin(tAbs / 20000) * .6, scan: escaner(tAbs / 1000), pulso: pulso(tAbs / 1000) });
    // texto: solo el dato y su glosa, los primeros segundos del tramo
    ox.clearRect(0, 0, W, H); ox.drawImage(L.R.domElement, 0, 0, W, H);
    const cel = H / 200, a = Math.min(1, s / 1) * cl((Math.min(dur, 12) - s) / 1.5);
    if (a > 0 && plan.lineas) plan.lineas.forEach((l, i) => linea(l, H * .82 + i * cel * 10.5, cel * (i ? .82 : 1), seg(s, .6 + i * 1.8, 3.5 + i * 2), (i ? .5 : .88) * a));
    return { tipo: plan.tipo, s, dur };
  }
  function resize(w2, h2) { W = w2; H = h2; lienzo.width = W; lienzo.height = H; L.resize(W, H); }
  return { frame, resize };
}
