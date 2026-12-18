// VØID_LOOM · LEDGER — consola y salida.
// CONSOLA: lee Bitcoin en directo (mempool.space), alimenta la ciudad, el director decide el plano, toca el sonido y dibuja la vista previa.
// SALIDA: recibe de la consola las transacciones, los bloques y el plan, y levanta la misma ciudad a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearEscena, etiqueta } from './escena.js';
import { crearDirector, NOMBRE } from './director.js';
import { crearDatos } from './datos.js';
import { Motor } from './motor.js';
const ch = new BroadcastChannel('voidloom-ledger'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('ledger-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.5, 0.75, 0.95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;

  // 01 · la ciudad
  paso(0, 'LEVANTANDO LA CIUDAD', 'GPU …');
  await new Promise((r) => setTimeout(r, 50));
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  const inf = E.info(); li(0).querySelector('.d').textContent = inf.edificios + ' EDIFICIOS · VISTA PREVIA';
  const D = crearDirector({ escena: E });
  if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0, 9999);         // pruebas: fija un plano
  const hist = { txs: [], bloque: null };
  let motor = null, actx = null, ultimo = null;
  // 02 · la red
  paso(1, 'ESCUCHANDO LA RED', SIM ? 'MUESTRA REAL · SIMULADO' : 'MEMPOOL.SPACE …');
  const pendientes = [];
  const DT = crearDatos({ simulado: SIM, cadaBloque: +(Q.get('cadabloque') || 75),
    alTx: (d) => pendientes.push(d),
    alBloque: (b, inicial) => pendientes.push({ bloque: b, inicial }),
    alEstado: (s) => { $('e-fuente').textContent = s.fuente; $('e-fuente').className = SIM ? 'rojo' : s.vivo ? 'vivo' : 'mem'; } });
  const vivo = await new Promise((r) => { const k = setInterval(() => { if (DT.vivo) { clearInterval(k); r(true); } }, 200); setTimeout(() => { clearInterval(k); r(false); }, 12000); });
  li(1).querySelector('.d').textContent = vivo ? 'EN VIVO · ' + DT.fuente : 'SIN SEÑAL · REINTENTA SOLA'; if (!vivo) li(1).className = 'err';
  // 03 · el último bloque
  paso(2, 'BUSCANDO EL ÚLTIMO BLOQUE', '…');
  await new Promise((r) => { const k = setInterval(() => { if (DT.altura) { clearInterval(k); r(); } }, 200); setTimeout(() => { clearInterval(k); r(); }, vivo ? 8000 : 300); });
  li(2).querySelector('.d').textContent = DT.altura ? 'BLOQUE ' + mil(DT.altura) : '—';
  // 04 · la luz
  paso(3, 'ENCENDIENDO LA LUZ', 'SHADERS …'); E.frame(0, null);
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.25);
    $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 1.5, { huella: ultimo && ultimo.txid }), 300);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'ledger-salida');
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('ledger-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let salidaAbierta = false;
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { if (!salidaAbierta || m.nueva) ch.postMessage({ tipo: 'historia', T0, ...hist }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  setInterval(() => {
    $('e-ritmo').textContent = DT.ritmo.toFixed(1); $('e-leidos').textContent = mil(DT.leidos); $('e-bloques').textContent = DT.bloques;
    $('e-altura').textContent = DT.altura ? mil(DT.altura) : '—';
    if (ultimo) { $('e-tx').textContent = etiqueta(ultimo.value) + ' · ' + ultimo.txid.slice(0, 12); $('e-tx').className = ultimo.value >= 1e8 ? 'vivo' : ''; }
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
  }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0;
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    while (pendientes.length) {
      const m = pendientes.shift();
      if (m.bloque) { E.bloque(m.bloque, t, m.inicial); if (!m.inicial) { D.bloque(t); if (motor) motor.bloque(actx.currentTime + 0.05); }
        const mm = { tipo: 'bloque', b: m.bloque, t, inicial: m.inicial }; ch.postMessage(mm); hist.bloque = mm; continue; }
      ultimo = m; const info = E.tx(m, t); D.tx(m, info, t); if (motor) motor.tx(m.value, actx.currentTime + 0.02);
      const mm = { tipo: 'tx', d: m, t }; ch.postMessage(mm); hist.txs.push(mm); if (hist.txs.length > 200) hist.txs.shift();
    }
    const plan = D.decide(t);
    if (plan !== planPrev) { planPrev = plan; ch.postMessage({ tipo: 'plan', plan: { ...plan, c: plan.c ? { x: plan.c.x, y: plan.c.y, z: plan.c.z, side: plan.c.side } : null }, T0 }); if (motor) motor.setPlano(plan.tipo, actx.currentTime); }
    if (salidaAbierta && now - tPinta < 66) return; tPinta = now;
    E.frame(t, plan);
  }
  requestAnimationFrame(bucle);
  setInterval(() => { const p = D.plan; if (p) ch.postMessage({ tipo: 'plan', plan: { ...p, c: p.c ? { x: p.c.x, y: p.c.y, z: p.c.z, side: p.c.side } : null }, T0 }); }, 1000);
  window.__ledger = { E, D, DT, ahora };
}

export async function salida() {
  soySalida('ledger-salida');
  // ritmo: tope de ~2,1 Mpx, resolución adaptable en los cortes y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  let kPlan = null; const R = crearRitmo({ alCambiar: (w, h) => { W = w; H = h; E.resize(w, h); } }), dims = () => R.dims();
  const corte = (p) => { const k = p && p.t0; if (k !== kPlan) { kPlan = k; R.alCorte(); } };
  let [W, H] = dims(), T0 = null, plan = null;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() });
  const aplica = (m) => { if (m.tipo === 'tx') E.tx(m.d, m.t); if (m.tipo === 'bloque') E.bloque(m.b, m.t, m.inicial); };
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'historia') { T0 = m.T0; if (m.bloque) E.bloque(m.bloque.b, m.bloque.t, true); m.txs.forEach(aplica); }
    if ((m.tipo === 'tx' || m.tipo === 'bloque') && T0 != null) aplica(m);
    if (m.tipo === 'plan') { plan = m.plan; corte(plan); if (T0 == null) T0 = m.T0; }
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola', nueva: true }); setInterval(() => ch.postMessage({ tipo: 'hola' }), 5000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; if (T0 == null) return; const t = Date.now() / 1000 - T0;
    if (!visto && plan) { visto = true; $('carga').style.display = 'none'; } E.frame(t, plan); }
  requestAnimationFrame(bucle);
}
