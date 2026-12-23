// VØID_LOOM · ALL CLEAR — el DIRECTOR. Decide qué se ve; la luz de cada bocina la decide el dato.
//   ANCHO  el cuerpo entero y la cuenta: cuántas regiones están en alerta ahora
//   CERCA  una región que ya estaba en alerta: su nombre y desde cuándo
//   SALTA  una alerta nueva: todo se apaga un instante y su bocina arranca sola
//   CALLA  una alerta que acaba: el rotor pierde vueltas y su luz se va
//   CLEAR  las 27 en silencio: la obra termina. Solo si lo dice el dato
// Todo cae en compás (110 BPM), igual que el sonido. estado(plan, mem, t, asp) es puro: el mismo t da la misma imagen en consola y salida.
import { P } from './cuerpo.js';
import { REG, N } from './regiones.js';
export const BPM = 110, BAR = 240 / BPM;
export const NOMBRE = { ANCHO: 'LAS 27', CERCA: 'EN ALERTA', SALTA: 'ALERTA NUEVA', CALLA: 'TERMINA UNA ALERTA', CLEAR: 'ALL CLEAR' };
const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nz = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const giro = (p, d) => { const v = cr(p, d), c = dt(p, d); if (c < -0.9999) return (x) => [x[0], -x[1], -x[2]]; return (x) => { const k = dt(v, x) / (1 + c), w = cr(v, x); return x.map((q, i) => q * c + w[i] + v[i] * k); }; };
export const rY = (p, a) => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
// encuadres de cerca: hacia dónde mira la bocina, ojo, a dónde miramos, campo, exposición de los haces
export const CAM = [[[.93, .18, .32], [2.6, 1.1, 8.2], [3.5, .35, 1], 50], [[.55, .28, .79], [-.6, 1.7, 8.8], [2.3, .55, 2.2], 50], [[.02, .02, 1], [.25, .2, 6.6], [-.1, -.12, 3], 52, .17], [[.16, -.06, .98], [-1.5, .9, 7.4], [.75, -.35, 3], 58, .8], [[-.62, .36, .70], [.6, 1.9, 8.8], [-1.7, .7, 2.2], 52], [[.28, .93, .22], [1.2, -1.4, 8.6], [1.1, 3.5, .7], 54], [[-.72, -.1, .68], [-3.6, -1.2, 8.4], [-2.6, -.2, 2], 50], [[.80, -.42, .43], [.6, -3.0, 8.4], [2.5, -1.1, 1.4], 52]];
const ANG = [[-.62, .14, 20.5], [-.1, -.16, 19.5], [-.85, .05, 19], [.18, .2, 20], [-.35, -.1, 19], [.45, .1, 20.5]];
const clamp = (x) => Math.max(0, Math.min(1, x));
// mem[i] = { on, desde (ms), t1: cuándo arranca aquí, t0: cuándo calla aquí }
export const nuevaMem = () => REG.map(() => ({ on: false, desde: null, t1: null, t0: null }));
// vueltas del rotor: sube, ondea como una sirena y, al callar, se para sola. La misma curva la usa el sonido
export const PER = (i) => (2 + (i * 7) % 3) * BAR * (1 + ((i * 5) % 4) * .5), SUBE = (i) => 1 + .12 * (i % 5);
export function vueltas(m, i, t) { if (m.t1 == null || t < m.t1) return 0; const c = (x) => (1 - Math.exp(-(x - m.t1) / SUBE(i) * 2.2)) * (.8 + .2 * Math.cos(2 * Math.PI * (x - m.t1) / PER(i))); return m.t0 != null && t > m.t0 ? c(m.t0) * Math.exp(-(t - m.t0) / 1.25) : c(t); }
export const cuenta = (mem) => mem.reduce((n, m) => n + (m.on ? 1 : 0), 0);
export function crearDirector({ alPlan } = {}) {
  let plan = null, s = 1, turno = 0, cam = 0, listo = false, ang = 0; const mem = nuevaMem(), cola = [], vistas = []; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const compas = (t) => Math.ceil(t / BAR - 1e-6) * BAR;
  const pon = (p) => { plan = p; alPlan && alPlan(p); return p; };
  // el dato entra aquí. La primera lectura enciende a la vez lo que ya estaba en alerta; después, cada cambio tiene su escena
  function dato(r, t, seco) {
    r.forEach((x, i) => { const m = mem[i];
      if (!listo || seco) { if (x.on && !m.on) Object.assign(m, { on: true, desde: x.desde, t1: t + .2 + i * .07, t0: null }); else if (!x.on && m.on) { m.on = false; m.t0 = t; } else m.desde = x.desde; return; }
      const j = cola.findIndex((c) => c.i === i);
      if (x.on === m.on) { if (j >= 0) cola.splice(j, 1); if (x.on) m.desde = x.desde; return; }
      if (j < 0) cola.push({ i, on: x.on, desde: x.desde, antes: m.desde, hora: Date.now() }); });
    listo = true;
  }
  function decide(t) {
    if (!listo) return plan; const n = cuenta(mem), fin = plan ? plan.t0 + plan.dur : 0;
    // una escena pendiente corta el plano en cuanto llega el compás; se avisa con al menos medio segundo para el apagón
    const urge = cola.length && plan && plan.tipo !== 'SALTA' && plan.tipo !== 'CALLA', listoYa = !plan || t >= fin - .75 || (urge && t > plan.t0 + BAR);
    if (!listoYa || (plan && plan.t0 > t)) return plan;
    const t0 = plan ? compas(Math.max(t + .62, urge ? 0 : fin - .01)) : t;
    // un ataque masivo enciende diez regiones en un minuto: las primeras tienen su escena y el resto entra en bloque, para no contar tarde
    if (cola.length > 5) cola.splice(3).forEach((c, k) => { const m = mem[c.i], d = t0 + BAR + k * .14; if (c.on) Object.assign(m, { on: true, desde: c.desde, t1: d, t0: null }); else { m.on = false; m.t0 = d; } });
    if (cola.length) { const c = cola.shift(), m = mem[c.i], muchas = cola.length;
      if (c.on) { Object.assign(m, { on: true, desde: c.desde, t1: t0, t0: null }); return pon({ tipo: 'SALTA', i: c.i, t0, dur: BAR * (muchas > 1 ? 1 : muchas ? 2 : 4), cam: cam++ % CAM.length, n: n + 1, desde: c.desde }); }
      m.on = false; m.t0 = t0 + BAR * .5; return pon({ tipo: 'CALLA', i: c.i, t0, dur: BAR * (muchas > 1 ? 1.5 : 3), cam: cam++ % CAM.length, n: n - 1, antes: c.antes, hora: c.hora }); }
    if (!n) return plan && plan.tipo === 'CLEAR' ? Object.assign(plan, { dur: plan.dur + 60 }) : pon({ tipo: 'CLEAR', t0, dur: 60, n: 0, a: ang });
    turno++; const vivas = mem.map((m, i) => i).filter((i) => mem[i].on);
    if (turno % 3 === 1 || !plan) return pon({ tipo: 'ANCHO', t0, dur: BAR * 5, a: (ang = (ang + 1) % ANG.length), n });
    const libres = vivas.filter((i) => !vistas.includes(i)); if (!libres.length) vistas.length = 0; const L = libres.length ? libres : vivas, i = L[Math.floor(rnd() * L.length)]; vistas.push(i);
    return pon({ tipo: 'CERCA', i, t0, dur: BAR * 3, cam: cam++ % CAM.length, n, desde: mem[i].desde });
  }
  return { dato, decide, mem, get plan() { return plan; }, get cola() { return cola.length; } };
}
// imagen de un instante. prev = el plan anterior: sigue en pantalla hasta que empieza el nuevo
export function estado(plan, prev, mem, t, golpe = 0) {
  const on = new Array(N).fill(0), gi = new Array(N).fill(0); let sombra = 1, n = 0;
  if (plan.tipo === 'SALTA') { const d = t - plan.t0; sombra = d < 0 ? (d > -.24 ? 0 : 1) : Math.min(1, .03 + Math.pow(d / (plan.dur < BAR * 3 ? .95 : 1.7), 1.8)); }
  if (plan.tipo === 'CLEAR') sombra = 1;
  for (const m of mem) if (m.t1 != null && t >= m.t1 && (m.t0 == null || t < m.t0)) n++;
  const baja = 1 / (1 + .055 * Math.max(0, n - 6));   // con muchas a la vez, cada haz pesa menos: que se sigan leyendo por separado
  mem.forEach((m, i) => { const v = vueltas(m, i, t); if (v < .01) return; const d = t - m.t1, nueva = plan.tipo === 'SALTA' && plan.i === i; let o = m.t0 != null && t > m.t0 ? Math.pow(v, 1.6) * .9 : .12 + 1.05 * Math.pow(clamp((v - .6) / .4), 1.4); if (nueva) o = Math.max(o, .55 + .5 * Math.exp(-d / .5)) * (1 + 2.4 * Math.exp(-d / .16)); else o *= sombra; on[i] = o * (1 + .35 * golpe) * (nueva || plan.i === i ? 1 : baja); gi[i] = i + d * 1.1; });
  const p = t < plan.t0 && prev ? prev : plan, u = Math.max(0, t - p.t0);
  if (p.i != null) { const [d, e, g, f, ex = 1] = CAM[p.cam], R = giro(P[p.i], nz(d)), a = (.05 + .05 * Math.exp(-u / .3)) * Math.min(5, u) * (d[0] < 0 ? -1 : 1), dz = 1 - .02 * Math.min(8, u) - .03 * golpe + .19 * Math.exp(-u / .22); return { on, gi, ti: t, rot: (x) => rY(R(x), a), e: e.map((v, q) => g[q] + (v - g[q]) * dz), t: g, fov: f, ex: ex * (n > 14 ? .8 : 1), p, n }; }
  const [y, pi, D] = ANG[p.a % ANG.length]; return { on, gi, ti: t, yaw: y + .075 * u * (p.a % 2 ? -1 : 1), pit: pi * Math.cos(u * .08), dist: D + 2.2 * Math.exp(-u / .2) - .12 * Math.min(12, u) - .3 * golpe, tx: -1.75, ex: 1, p, n };
}
