// VØID_LOOM · OVERHEAD — consola y salida.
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
}

// ------------------------------------------------------------- CONSOLA
async function consola() {
  const Q = new URLSearchParams(location.search), INSTALACION = Q.has('instalacion');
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
  }
  requestAnimationFrame(bucle);
}

// ------------------------------------------------------------- SALIDA
export async function salida() {
  let DIR = null;
  const dims = () => [innerWidth, innerHeight].map(x => Math.round(x * Math.min(2, devicePixelRatio || 1)));
  ch.onmessage = async (e) => { const m = e.data || {};
    if (m.tipo === 'datos') { const [W, H] = dims(); DIR = await montar(m.D, m.lat, m.lon, W, H); document.getElementById('carga').style.display = 'none'; } };
  ch.postMessage({ tipo: 'hola' });
  addEventListener('resize', () => { if (DIR) { const [W, H] = dims(); DIR.resize(W, H); } });
  const bucle = () => { requestAnimationFrame(bucle); if (DIR) DIR.frame(Date.now()); };
  requestAnimationFrame(bucle);
}
if (!location.pathname.endsWith('salida.html')) consola();
