// VØID_LOOM · OVERHEAD — consola y salida.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
// OVERHEAD 7: vueltas de 100 s sobre el cielo real de cada momento (hojas.js). El reloj manda: la CONSOLA (vista previa y sonido)
// y la SALIDA calculan la misma vuelta sin hablarse; solo comparten las órbitas y la sala.
import { crearHojas } from './hojas.js';
import { Sonido } from './sonido.js';
const ch = new BroadcastChannel('voidloom-overhead');
const $ = (id) => document.getElementById(id);
const NOMBRE_MOM = { APERTURA: 'LA PRIMERA LÁMINA', CIELO: 'EL CIELO', PASO: 'PASA UNA MÁQUINA', DUENO: 'EL DUEÑO', CIERRE: 'SE RETIRA' };
const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const hace = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? m + ' MIN' : Math.floor(m / 60) + ' H ' + (m % 60) + ' MIN'; };
const estrellasP = fetch('memoria/estrellas.json').then(r => r.json());
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };

// cada montaje estrena lienzo: al releer las órbitas, el nuevo se prepara detrás y solo entonces sustituye al anterior
async function montar(D, lat, lon, w, h, antes) {
  const viejo = $('t'), c = antes ? viejo.cloneNode(false) : viejo;
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const N = await crearHojas({ canvas: c, w, h, lat, lon, tle: D.tle, duenos: D.duenos, estrellas: await estrellasP });
  if (antes) { N.frame(Date.now()); viejo.replaceWith(c); antes.fuera(); }
  return N;
}
// la hora de cada fotograma: el reloj del monitor, corregido poco a poco hacia la hora real (sin tirones)
function reloj() { let d = null; return (now) => { const e = Date.now() - now; if (d === null || Math.abs(e - d) > 400) d = e; else d += (e - d) * .01; return now + d; }; }

// ------------------------------------------------------------- CONSOLA
async function consola() {
  const Q = new URLSearchParams(location.search), INSTALACION = Q.has('instalacion');
  try { const g = JSON.parse(localStorage.getItem('overhead-sala') || 'null'); if (g) { $('lat').value = g.lat; $('lon').value = g.lon; } } catch (e) {}
  const lat = () => +$('lat').value || 41.39, lon = () => +$('lon').value || 2.17;
  // CARGA: cuatro pasos visibles (de dónde salen las órbitas y los dueños, la escena, la sala) y el tiempo que lleva
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [.08, .38, .62, .92];
  const paso = (i, nombre, det, estado = 'act') => { for (let j = 0; j < 4; j++) { const e = li(j); if (j < i && !e.classList.contains('err')) { e.classList.remove('act'); e.classList.add('ok'); } }
    const e = li(i); e.className = estado; if (det) e.querySelector('.d').textContent = det; $('carga-b').style.width = (PESO[i] * 100) + '%'; $('carga-t').textContent = nombre; };
  let D; for (let intento = 0; ; intento++) {
    try { D = await OverheadDatos.lee((i, n, det) => paso(i, i ? 'LEYENDO LOS DUEÑOS' : 'LEYENDO LAS ÓRBITAS', det + ' …')); break; }
    catch (e) { paso(0, 'SIN DATOS · REINTENTANDO', 'ERROR', 'err'); await new Promise(r => setTimeout(r, Math.min(30000, 3000 * 2 ** intento))); } }
  li(0).querySelector('.d').textContent = miles(D.tle.split('\n').filter(l => l.startsWith('1 ')).length) + ' · ' + D.fuente;
  li(1).querySelector('.d').textContent = D.fuenteDuenos;
  paso(2, 'PREPARANDO LA ESCENA', 'LÁMINAS · LUZ …');
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));           // deja pintar el paso antes del trabajo pesado
  let [W, H] = tamano($('marco'));
  let DIR = await montar(D, lat(), lon(), W, H), ctx = null, son = null, salidaAbierta = false, rehacer = false; const hora = reloj();
  li(2).querySelector('.d').textContent = miles(DIR.total) + ' MÁQUINAS';
  paso(3, 'LA SALA', lat().toFixed(2) + ' · ' + lon().toFixed(2));
  DIR.frame(Date.now());                                                              // primer frame: compila los shaders antes de enseñar nada
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise(r => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => $('carga').style.display = 'none', 1000);
  const pinta = () => {
    $('e-fuente').textContent = D.fuente; $('e-fuente').className = D.fuente === 'MEMORIA' ? 'mem' : 'vivo';
    $('e-fdue').textContent = D.fuenteDuenos; $('e-total').textContent = miles(DIR.total); $('e-uno').textContent = miles(DIR.deUno) + ' · SPACEX'; $('e-cuenta').textContent = miles(DIR.hojas); };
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
    son = new Sonido(ctx); son.volumen(+$('vol').value); $('e-sonido').textContent = 'CARGANDO';
    try { await son.carga(); } catch (e) { $('e-sonido').textContent = 'SIN SONIDO'; $('arrancar').disabled = false; $('arrancar').textContent = 'REINTENTAR'; return; }
    son.paso(); setInterval(() => { if (ctx.state === 'running') son.paso(); }, 1000); $('e-sonido').textContent = 'EN MARCHA';
    // si el audio se suspende (cambio de dispositivo), se reanuda
    setInterval(() => { if (ctx.state !== 'running') ctx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => son && son.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'overhead-salida');
  // pantalla completa de la vista previa (F, o el botón en el móvil): solo la obra, sin panel
  const llena = (si) => { document.body.classList.toggle('llena', si); if (si) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); setTimeout(ajusta, 60); };
  const ajusta = () => { [W, H] = tamano($('marco')); const k = Math.min(1, Math.sqrt(2.1e6 / (W * H))) * esc; W = Math.round(W * k); H = Math.round(H * k); DIR.resize(W, H); };
  let esc = 1, malos = 0, vistos = 0;
  $('llena').onclick = (e) => { e.stopPropagation(); if (!ctx) arrancar(); llena(true); }; $('marco').onclick = () => { if (document.body.classList.contains('llena')) llena(false); };
  addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('llena'); setTimeout(ajusta, 60); });
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') llena(!document.body.classList.contains('llena')); });
  addEventListener('resize', ajusta); ajusta();
  if (INSTALACION) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let tUlt = 0, tPanel = 0, montando = false;
  function bucle(now) {
    requestAnimationFrame(bucle);
    if (salidaAbierta && now - tUlt < 66) return; const dt = now - tUlt; tUlt = now;          // con la salida abierta, la vista previa va a 15 fps
    const r = DIR.frame(hora(now));
    // las órbitas nuevas (o la sala nueva) entran cuando el cielo está vacío, entre vuelta y vuelta
    if (rehacer && !montando && r.t > 98.6) { rehacer = false; montando = true; montar(D, lat(), lon(), W, H, DIR).then(n => { DIR = n; pinta(); enviaDatos(); }).finally(() => { montando = false; }); }
    // la vista previa también se adapta si la gráfica no llega
    if (!salidaAbierta && dt < 400) { vistos++; if (dt > 24) malos++; if (vistos >= 150) { if (malos > 30 && esc > .5) { esc = Math.max(.5, esc * .82); ajusta(); if (esc < .7) DIR.alivio(true); } vistos = malos = 0; } }
    if (now - tPanel < 200) return; tPanel = now;
    $('e-mov').textContent = NOMBRE_MOM[r.momento]; $('e-sat').textContent = r.sat; $('e-alt').textContent = r.alt + ' KM · ' + r.dueno;
    $('e-lanz').textContent = 'EN ' + Math.round(r.alDueno) + ' S'; $('e-hojas').textContent = r.hojas;
  }
  requestAnimationFrame(bucle);
}

// ------------------------------------------------------------- SALIDA
export async function salida() {
  soySalida('overhead-salida');
  let DIR = null, kC = null, cola = Promise.resolve(); const hora = reloj();
  // ritmo: tope de ~2,1 Mpx, resolución adaptable entre vueltas y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  const R = crearRitmo({ alCambiar: (w, h) => DIR && DIR.resize(w, h) }), dims = () => R.dims();
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'datos') cola = cola.then(async () => { const [W, H] = dims(); DIR = await montar(m.D, m.lat, m.lon, W, H, DIR); document.getElementById('carga').style.display = 'none'; }); };
  ch.postMessage({ tipo: 'hola' });
  addEventListener('resize', () => { if (DIR) { const [W, H] = dims(); DIR.resize(W, H); } });
  const bucle = (now) => { requestAnimationFrame(bucle); if (!DIR || !R.paso(now)) return; const r = DIR.frame(hora(now)), k = r.vuelta + r.momento; if (k !== kC) { kC = k; R.alCorte(); DIR.alivio(R.medio || R.esc < .7); } };
  requestAnimationFrame(bucle);
}
if (!location.pathname.endsWith('salida.html')) consola();
