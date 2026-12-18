// VØID_LOOM · VEIL — consola y salida.
// CONSOLA: lee el viento solar en directo (NOAA SWPC, L1), calcula el velo, el director decide el plano, toca el sonido y dibuja la vista previa.
// SALIDA: recibe de la consola el dato y el plan, y levanta el mismo velo a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearEscena, velo, GEO } from './escena.js';
import { crearDirector, camara, NOMBRE } from './director.js';
import { crearDatos } from './datos.js';
import { Motor, tempo } from './motor.js';
const ch = new BroadcastChannel('voidloom-veil'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('veil-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.5, 0.75, 0.95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;

  // 01 · el velo
  paso(0, 'TEJIENDO EL VELO', 'GPU …');
  await new Promise((r) => setTimeout(r, 50));
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  li(0).querySelector('.d').textContent = 'VISTA PREVIA · BAJA';
  const D = crearDirector();
  if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0);
  let motor = null, actx = null, ultimo = null, prev = null;
  // 02 · el viento
  paso(1, 'ESCUCHANDO EL VIENTO', SIM ? 'MUESTRA REAL · SIMULADO' : 'NOAA SWPC · L1 …');
  const llegadas = [];
  const DT = crearDatos({ simulado: SIM, memoria: Q.get('memoria') !== '0', cadaMemoria: +(Q.get('cadamemoria') || 720),
    alDato: (d) => llegadas.push(d),
    alEstado: (s) => { $('e-fuente').textContent = s.memoria ? 'MEMORIA · TORMENTA 2024' : s.fuente; $('e-fuente').className = SIM || !s.vivo ? 'rojo' : s.memoria ? 'mem' : 'vivo'; } });
  const vivo = await new Promise((r) => { const k = setInterval(() => { if (DT.vivo) { clearInterval(k); r(true); } }, 200); setTimeout(() => { clearInterval(k); r(false); }, 12000); });
  li(1).querySelector('.d').textContent = vivo ? 'EN VIVO · ' + DT.satelite : 'SIN SEÑAL · ÚLTIMA LECTURA'; if (!vivo) li(1).className = 'err';
  // 03 · el campo
  paso(2, 'MIDIENDO EL CAMPO', '…');
  await new Promise((r) => { const k = setInterval(() => { if (DT.ultimo) { clearInterval(k); r(); } }, 200); setTimeout(() => { clearInterval(k); r(); }, 3000); });
  if (DT.ultimo) li(2).querySelector('.d').textContent = 'BZ ' + DT.ultimo.bz.toFixed(1) + ' NT · VELO A ' + mil(velo(DT.ultimo).km) + ' KM';
  // 04 · la máquina
  paso(3, 'ENCENDIENDO LA MÁQUINA', 'ÓRBITAS …'); E.frame(0, camara('FLANCO', 0)); li(3).querySelector('.d').textContent = mil(E.info().satelites) + ' PUNTOS · LEO · GPS · GEO';
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.25);
    if (ultimo) motor.dato({ ...ultimo, fuera: velo(ultimo).fuera }, actx.currentTime);
    $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 1.5), 300);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'veil-salida');
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('veil-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let salidaAbierta = false;
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { if (ultimo) ch.postMessage({ tipo: 'dato', d: ultimo, T0 }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  setInterval(() => {
    if (ultimo) { const V = velo(ultimo);
      $('e-v').textContent = Math.round(ultimo.v) + ' KM/S'; $('e-n').textContent = ultimo.n.toFixed(2) + ' P/CM³'; $('e-bz').textContent = ultimo.bz.toFixed(1) + ' NT';
      $('e-bz').className = ultimo.bz < -5 ? 'vivo' : ''; $('e-ts').textContent = ultimo.ts;
      $('e-velo').textContent = mil(V.km) + ' KM · ' + V.r0.toFixed(1) + ' RE'; $('e-margen').textContent = V.fuera ? 'FUERA DEL VELO' : mil(V.km - GEO * 6371) + ' KM';
      $('e-margen').className = V.fuera ? 'rojo' : ''; $('e-llega').textContent = V.llega + ' MIN'; $('e-bpm').textContent = tempo(ultimo.v) + ' BPM'; }
    $('e-lect').textContent = DT.lecturas;
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
  }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0;
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    while (llegadas.length) {
      const d = llegadas.shift(), V = velo(d);
      const golpe = prev && ((d.bz < -5 && prev.bz >= -5) || d.v - prev.v > 60 || (d.memoria && !prev.memoria));
      ultimo = d; prev = d; E.estado(d); ch.postMessage({ tipo: 'dato', d, T0 });
      if (motor) motor.dato({ ...d, fuera: V.fuera }, actx.currentTime);
      if (golpe) { D.golpe(t); if (motor) motor.desgarro(actx.currentTime + 0.1); ch.postMessage({ tipo: 'golpe', t }); }
    }
    const plan = D.decide(t);
    if (plan !== planPrev) { planPrev = plan; ch.postMessage({ tipo: 'plan', plan, T0 }); if (motor) motor.setPlano(plan.tipo, actx.currentTime); }
    if (salidaAbierta && now - tPinta < 66) return;   // con la salida abierta, la vista previa va a 15 fps para dejar la GPU a la sala
    tPinta = now;   // (antes esta línea había quedado dentro del comentario: la vista previa nunca bajaba de ritmo)
    E.frame(t, { ...camara(plan.tipo, t - plan.t0, E.velo().r0, plan.s), seco: !!plan.golpe });
  }
  requestAnimationFrame(bucle);
  setInterval(() => { const p = D.plan; if (p) ch.postMessage({ tipo: 'plan', plan: p, T0 }); }, 1000);
  window.__veil = { E, D, DT, ahora };
}

export async function salida() {
  soySalida('veil-salida');
  // ritmo: tope de ~2,1 Mpx y 30 fps exactos si la gráfica no llega. El velo ya adapta su resolución por dentro (escena.js);
  // aquí solo baja el lienzo si ni con el velo al mínimo llega (minEsc alto)
  let kPlan = null; const R = crearRitmo({ minEsc: 0.75, alCambiar: (w, h) => { W = w; H = h; E.resize(w, h); } }), dims = () => R.dims();
  let [W, H] = dims(), T0 = null, plan = null;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() });
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'dato') { E.estado(m.d); if (T0 == null) T0 = m.T0; }
    if (m.tipo === 'plan') { plan = m.plan; if (plan.t0 !== kPlan) { kPlan = plan.t0; R.alCorte(); } if (T0 == null) T0 = m.T0; }
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola', nueva: true }); setInterval(() => ch.postMessage({ tipo: 'hola' }), 5000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; if (T0 == null || !plan) return; const t = Date.now() / 1000 - T0;
    if (!visto) { visto = true; $('carga').style.display = 'none'; } E.frame(t, { ...camara(plan.tipo, t - plan.t0, E.velo().r0, plan.s), seco: !!plan.golpe, objetivoMs: R.medio ? 2000 / R.hz : 1000 / R.hz }); }
  requestAnimationFrame(bucle);
}
