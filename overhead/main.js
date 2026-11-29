// VØID_LOOM · OVERHEAD — consola y salida.
<<<<<<< HEAD
// No hay vueltas: la pieza es una VIGILIA continua y el director decide con el reloj real y el dato (director.js).
// CONSOLA: lee el cielo, dibuja la vista previa y TOCA el sonido (motor.js + partitura.js). SALIDA: el mismo director a pantalla completa.
import { crearDirector, NOMBRE_DUENO } from './director.js';
import { Motor } from './motor.js';
import { Partitura } from './partitura.js';
const ch = new BroadcastChannel('voidloom-overhead');
const $ = (id) => document.getElementById(id);
const NOMBRE_MOM = { VIGILIA: 'VIGILIA', OBJETO: 'EL OBJETO', CUENTA: 'LA CUENTA', DUENO: 'EL DUEÑO' };
const hace = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? m + ' MIN' : Math.floor(m / 60) + ' H ' + (m % 60) + ' MIN'; };
const estrellasP = fetch('memoria/estrellas.json').then(r => r.json());
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };

async function montar(D, lat, lon, w, h) {
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  return crearDirector({ canvas: $('c'), lienzo: $('t'), w, h, lat, lon, tle: D.tle, duenos: D.duenos, estrellas: await estrellasP, vivo: true });
=======
// CONSOLA: lee el cielo en directo, compone el sonido, toca las vueltas y manda a la SALIDA (proyector) el dato y el reloj de cada vuelta.
// SALIDA: recibe el mismo dato y dibuja la misma vuelta con el mismo reloj (Date.now), a pantalla completa.
import { crearPieza, DUR } from './pieza.js';
import { componerFondo, SonidoVivo } from './sonido.js';
const ch = new BroadcastChannel('voidloom-overhead');
const $ = (id) => document.getElementById(id);
const MOV = (s) => s < 16 ? 'I · EL OBJETO' : s < 32 ? 'II · LA CUENTA' : s < 54 ? 'III · LA ÓRBITA' : s < 80 ? 'IV · EL DUEÑO' : 'V · ECO';
const MES = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
const fecha = (f) => f ? f.getUTCDate() + ' ' + MES[f.getUTCMonth()] + ' ' + f.getUTCFullYear() : '—';
const hace = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? m + ' MIN' : Math.floor(m / 60) + ' H ' + (m % 60) + ' MIN'; };
const estrellasP = fetch('memoria/estrellas.json').then(r => r.json());

function tamano(cv, el) { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; }

async function montar(D, lat, lon, ancho, alto, vivo = true) {
  // si WebGL falla, la app de escritorio lo ve en la consola y se reinicia con otro modo gráfico
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  return crearPieza({ canvas: $('c'), lienzo: $('t'), w: ancho, h: alto, lat, lon, tle: D.tle, duenos: D.duenos, estrellas: await estrellasP, vivo });
>>>>>>> origin/main
}

// ------------------------------------------------------------- CONSOLA
async function consola() {
  const Q = new URLSearchParams(location.search), INSTALACION = Q.has('instalacion');
<<<<<<< HEAD
  try { const g = JSON.parse(localStorage.getItem('overhead-sala') || 'null'); if (g) { $('lat').value = g.lat; $('lon').value = g.lon; } } catch (e) {}
  const lat = () => +$('lat').value || 41.39, lon = () => +$('lon').value || 2.17;
  let D = await OverheadDatos.lee(); $('carga-t').textContent = 'PREPARANDO LA PIEZA';
  let [W, H] = tamano($('marco'));
  let DIR = await montar(D, lat(), lon(), W, H), ctx = null, motor = null, part = null, salidaAbierta = false, ultimoEv = 0, rehacer = false;
  $('carga').style.display = 'none';
  const pinta = () => {
    $('e-fuente').textContent = D.fuente; $('e-fuente').className = D.fuente === 'MEMORIA' ? 'mem' : 'vivo';
    $('e-fdue').textContent = D.fuenteDuenos; $('e-total').textContent = miles(DIR.total); $('e-uno').textContent = miles(DIR.deUno) + ' · SPACEX'; };
  pinta();
  const enviaDatos = () => ch.postMessage({ tipo: 'datos', D, lat: lat(), lon: lon() });
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { salidaAbierta = true; $('e-salida').textContent = 'ABIERTA'; enviaDatos(); } };
  // el dato se relee cada 6 h; la pieza se rehace en el siguiente corte
  setInterval(async () => { try { D = await OverheadDatos.lee(); rehacer = true; } catch (e) {} }, OverheadDatos.CADA);
  setInterval(() => { $('e-hace').textContent = hace(Date.now() - D.cuando); }, 5000); $('e-hace').textContent = 'AHORA';
  for (const id of ['lat', 'lon']) $(id).addEventListener('change', () => { localStorage.setItem('overhead-sala', JSON.stringify({ lat: lat(), lon: lon() })); rehacer = true; });

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await ctx.resume();
    motor = new Motor(ctx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); motor.arranca(ctx.currentTime + .1);
    const aCtx = (tAbs) => ctx.currentTime + (tAbs - Date.now()) / 1000;
    part = new Partitura(DIR, motor, aCtx); $('e-sonido').textContent = 'EN MARCHA';
    setInterval(() => { try { part.paso(Date.now()); } catch (e) { console.warn(e); } }, 250);
    // si el audio se suspende (cambio de dispositivo), se reanuda
    setInterval(() => { if (ctx.state !== 'running') ctx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => window.open('salida.html', 'overhead-salida', 'popup');
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); DIR.resize(W, H); });
  if (INSTALACION) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let tUlt = 0, corteAnt = 0;
  async function bucle(now) {
    requestAnimationFrame(bucle);
    const t = Date.now();
    if (rehacer && t >= corteAnt) { rehacer = false; DIR = await montar(D, lat(), lon(), W, H); if (part) part.D = DIR; ultimoEv = 0; enviaDatos(); pinta(); }
    if (salidaAbierta && now - tUlt < 66) return; tUlt = now;          // con la salida abierta, la vista previa va a 15 fps
    const r = DIR.frame(t); corteAnt = r.proximoCorte;
    for (; ultimoEv < DIR.eventos.length; ultimoEv++) { const e = DIR.eventos[ultimoEv]; if (e.tipo === 'cuenta' && part) part.cuenta(e); }
    if (DIR.eventos.length > 2000) { DIR.eventos.splice(0, 1500); ultimoEv = Math.max(0, ultimoEv - 1500); }
    $('e-mov').textContent = NOMBRE_MOM[r.momento] + (r.momento === 'VIGILIA' ? ' · ' + r.plano : '');
    $('e-sat').textContent = r.sat; $('e-alt').textContent = r.alt + ' KM · ' + r.dueno; $('e-cuenta').textContent = r.cuenta ? miles(r.cuenta) : '—';
    const falta = Math.max(0, Math.round((r.proximoCorte - t) / 1000)); $('e-lanz').textContent = 'CORTE EN ' + falta + ' S';
=======
  let D = await OverheadDatos.lee(); $('carga-t').textContent = 'PREPARANDO LA PIEZA';
  const lat = () => +$('lat').value || 41.39, lon = () => +$('lon').value || 2.17;
  try { const g = JSON.parse(localStorage.getItem('overhead-sala') || 'null'); if (g) { $('lat').value = g.lat; $('lon').value = g.lon; } } catch (e) {}
  let [W, H] = tamano($('t'), $('marco'));
  let P = await montar(D, lat(), lon(), W, H), T0 = 0, info = null, ctx = null, son = null, salidaAbierta = false, ultimoEv = 0, pendiente = null;
  $('carga').style.display = 'none';
  const pinta = () => {
    $('e-fuente').textContent = D.fuente; $('e-fuente').className = D.fuente === 'MEMORIA' ? 'mem' : 'vivo';
    $('e-fdue').textContent = D.fuenteDuenos; $('e-total').textContent = miles(P.total); $('e-uno').textContent = miles(P.deUno) + ' · SPACEX';
    if (info) { $('e-sat').textContent = info.nombre; $('e-lanz').textContent = fecha(info.lanzado); } };
  pinta();
  const nuevaVuelta = () => {
    T0 = Date.now(); info = P.vuelta(T0); ultimoEv = 0;
    ch.postMessage({ tipo: 'vuelta', T0, lat: lat(), lon: lon() });
    if (son && ctx) son.vuelta(ctx.currentTime + .05);
    pinta();
  };
  const enviaDatos = () => ch.postMessage({ tipo: 'datos', D, lat: lat(), lon: lon(), T0 });
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { salidaAbierta = true; $('e-salida').textContent = 'ABIERTA'; enviaDatos(); } };
  // el dato se relee cada 6 h; el cambio entra al empezar la vuelta siguiente
  setInterval(async () => { try { pendiente = await OverheadDatos.lee(); } catch (e) {} }, OverheadDatos.CADA);
  setInterval(() => { $('e-hace').textContent = hace(Date.now() - D.cuando); }, 5000); $('e-hace').textContent = 'AHORA';
  // cambiar la sala rehace la pieza en la vuelta siguiente
  for (const id of ['lat', 'lon']) $(id).addEventListener('change', () => { localStorage.setItem('overhead-sala', JSON.stringify({ lat: lat(), lon: lon() })); pendiente = pendiente || D; });

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; $('e-sonido').textContent = 'COMPONIENDO';
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await ctx.resume();
    son = new SonidoVivo(ctx); son.volumen(+$('vol').value);
    nuevaVuelta();                                     // la imagen arranca ya; el sonido entra en cuanto está compuesto, en su punto de la vuelta
    componerFondo(Date.now() & 0xffff).then((b) => { son.fondo = b; son.vuelta(ctx.currentTime + .05, (Date.now() - T0) / 1000 + .05); $('e-sonido').textContent = 'EN MARCHA'; })
      .catch(() => { $('e-sonido').textContent = 'SIN SONIDO'; });
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => son && son.volumen(+$('vol').value);
  $('salida').onclick = () => { window.open('salida.html', 'overhead-salida', 'popup'); };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('t'), $('marco')); P.resize(W, H); });
  if (INSTALACION) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let tUlt = 0;
  async function bucle(now) {
    requestAnimationFrame(bucle);
    if (!T0) return;
    let s = (Date.now() - T0) / 1000;
    if (s >= DUR) {
      if (pendiente) { D = pendiente; pendiente = null; P = await montar(D, lat(), lon(), W, H); enviaDatos(); }
      nuevaVuelta(); s = 0;
    }
    if (salidaAbierta && now - tUlt < 66) return; tUlt = now;       // con la salida abierta, la vista previa va a 15 fps
    const r = P.frame(s);
    const ev = window.eventos || []; for (; ultimoEv < ev.length; ultimoEv++) { const e = ev[ultimoEv]; if (e.tipo === 'cuenta' && son) son.cuenta(e.n, e.dn); }
    $('e-alt').textContent = r.alt + ' KM'; $('e-cuenta').textContent = miles(r.cuenta); $('e-mov').textContent = MOV(s);
>>>>>>> origin/main
  }
  requestAnimationFrame(bucle);
}

// ------------------------------------------------------------- SALIDA
export async function salida() {
<<<<<<< HEAD
  let DIR = null;
  const dims = () => [innerWidth, innerHeight].map(x => Math.round(x * Math.min(2, devicePixelRatio || 1)));
  ch.onmessage = async (e) => { const m = e.data || {};
    if (m.tipo === 'datos') { const [W, H] = dims(); DIR = await montar(m.D, m.lat, m.lon, W, H); document.getElementById('carga').style.display = 'none'; } };
  ch.postMessage({ tipo: 'hola' });
  addEventListener('resize', () => { if (DIR) { const [W, H] = dims(); DIR.resize(W, H); } });
  const bucle = () => { requestAnimationFrame(bucle); if (DIR) DIR.frame(Date.now()); };
=======
  let P = null, T0 = 0, D = null;
  const [W, H] = [innerWidth * Math.min(2, devicePixelRatio || 1), innerHeight * Math.min(2, devicePixelRatio || 1)].map(Math.round);
  ch.onmessage = async (e) => { const m = e.data || {};
    if (m.tipo === 'datos') { D = m.D; P = await montar(D, m.lat, m.lon, W, H); if (m.T0) { T0 = m.T0; P.vuelta(T0); } document.getElementById('carga').style.display = 'none'; }
    if (m.tipo === 'vuelta' && P) { T0 = m.T0; P.vuelta(T0); } };
  ch.postMessage({ tipo: 'hola' });
  addEventListener('resize', () => P && P.resize(Math.round(innerWidth * Math.min(2, devicePixelRatio || 1)), Math.round(innerHeight * Math.min(2, devicePixelRatio || 1))));
  const bucle = () => { requestAnimationFrame(bucle); if (!P || !T0) return; const s = (Date.now() - T0) / 1000; if (s < DUR) P.frame(s); };
>>>>>>> origin/main
  requestAnimationFrame(bucle);
}
if (!location.pathname.endsWith('salida.html')) consola();
