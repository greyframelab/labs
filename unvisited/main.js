// VØID_LOOM · UNVISITED — consola y salida.
// CONSOLA: lee los certificados en directo, el comisario elige, el director decide el plano, toca el sonido y dibuja la vista previa.
// SALIDA: recibe de la consola las salas, las filas del registro y el plan, y levanta el mismo edificio a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearEscena, SCAN } from './escena.js';
import { crearDirector, NOMBRE } from './director.js';
import { crearComisario } from './comisario.js';
import { crearDatos } from './datos.js';
import { Motor } from './motor.js';
import { crearPoeta } from './poeta.js';
const ch = new BroadcastChannel('voidloom-unvisited'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('unvisited-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const TIPO = { normal: 'NORMAL', comodin: 'COMODÍN', maquina: 'MÁQUINA', impostor: 'IMPOSTOR' };

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [.25, .5, .75, .95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;

  // 01 · la sala
  paso(0, 'LEVANTANDO LA SALA', 'GPU …');
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  li(0).querySelector('.d').textContent = 'VISTA PREVIA · BAJA';
  const D = crearDirector({ escena: E });
  const P = crearPoeta({ lang: Q.get('lang') === 'en' ? 'en' : (localStorage.getItem('unvisited-lang') || 'es') });
  let horaActual = new Date().getHours(), nacidosHora = 0, llegadosHora0 = 0;
  // historia para la salida (si se abre tarde)
  const hist = { salas: [], filas: [] };
  let motor = null, actx = null, ultimoPick = null;
  const C = crearComisario({ seed: (Date.now() & 0xffffff) });
  // 02 · el flujo
  paso(1, 'ESCUCHANDO LOS CERTIFICADOS', SIM ? 'SIMULADO' : 'CERTSTREAM …');
  const fila = [];
  const DT = crearDatos({ simulado: SIM, alCert: (c) => { C.llega(c); fila.push(c); if (fila.length > 24) fila.shift(); },
    alEstado: (s) => { $('e-fuente').textContent = s.fuente; $('e-fuente').className = SIM ? 'rojo' : s.vivo ? 'vivo' : 'mem'; } });
  const vivo = await new Promise((r) => { const k = setInterval(() => { if (DT.vivo) { clearInterval(k); r(true); } }, 200); setTimeout(() => { clearInterval(k); r(false); }, 12000); });
  li(1).querySelector('.d').textContent = vivo ? 'EN VIVO · ' + DT.fuente : 'SIN SEÑAL · REINTENTA SOLO'; if (!vivo) li(1).className = 'err';
  // 03 · el comisario
  paso(2, 'EL COMISARIO LEE', vivo ? 'ELIGIENDO …' : 'ESPERA');
  await new Promise((r) => setTimeout(r, vivo ? 1800 : 400));
  li(2).querySelector('.d').textContent = vivo ? mil(C.llegados) + ' LEÍDOS' : '—';
  paso(3, 'COMPILANDO LA LUZ', 'SHADERS …'); E.frame(0, null);
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => $('carga').style.display = 'none', 1000);

  // sonido
  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value);
    const tp = ahora() + 0.25; motor.arranca(actx.currentTime + 0.25, tp); if (D.plan) motor.setPlano(D.plan.tipo, tp);
    $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 1, { ritmo: C.ritmo(5), huella: ultimoPick && ultimoPick.huella }), 250);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'unvisited-salida');
  $('lang').value = P.lang; $('lang').onchange = () => { P.lang = $('lang').value; try { localStorage.setItem('unvisited-lang', $('lang').value); } catch (e) {} };
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('unvisited-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad', calidad: $('cal').value }); };
  let salidaAbierta = false;
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { if (!salidaAbierta || m.nueva) ch.postMessage({ tipo: 'historia', T0, ...hist }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  // panel
  setInterval(() => {
    $('e-ritmo').textContent = C.ritmo(5).toFixed(0); $('e-leidos').textContent = mil(C.llegados); $('e-imp').textContent = C.impostores; $('e-imp').className = C.impostores ? 'rojo' : '';
    const i = E.info(); $('e-salas').textContent = i.salas + ' · ' + (i.puntos / 1e6).toFixed(1) + ' M PUNTOS';
    if (ultimoPick) { $('e-dom').textContent = ultimoPick.domain; $('e-tipo').textContent = TIPO[ultimoPick.kind] + ' · ' + (ultimoPick.issuer || '—').split(/[ ,]/)[0].toUpperCase() + ' · ' + ultimoPick.san + ' DOM.'; $('e-dom').className = ultimoPick.kind === 'impostor' ? 'rojo' : ''; }
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
  }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  // bucle: comisario → sala; registro cada 0,2 s; director; vista previa
  let tFila = 0, elegidos = [], planPrev = null, tPinta = 0;
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    if (DT.vivo) {
      const p = C.tick(t);
      if (p) { ultimoPick = p; const r = E.nace(p); if (r) { D.sala(r); elegidos.push(p); if (motor) { motor.sala({ tb: p.tb, kind: p.kind, h: r.h, san: p.san }); if (p.kind === 'impostor') motor.impostor(p.tb); } }
        ch.postMessage({ tipo: 'sala', p }); hist.salas.push(p); if (hist.salas.length > 220) hist.salas.shift(); }
    }
    if (t - tFila >= 0.2 && fila.length) { tFila = t; const certs = fila.slice(-6).map((c) => ({ domain: c.domain, issuer: c.issuer, san: c.san, huella: c.huella }));
      E.fila(certs, t, elegidos); const m = { tipo: 'fila', certs, t, elegidos: elegidos.map((p) => ({ id: p.id, domain: p.domain, issuer: p.issuer, san: p.san, huella: p.huella, kind: p.kind })) };
      ch.postMessage(m); hist.filas.push(m); if (hist.filas.length > 186) hist.filas.shift(); elegidos = []; }
    const plan = D.decide(t);
    // la hora en punto: la pieza escribe cuántos lugares han nacido en esa hora
    const hNow = new Date().getHours(); if (hNow !== horaActual) { horaActual = hNow; D.fuerza({ hora: C.llegados - llegadosHora0 }); llegadosHora0 = C.llegados; }
    if (plan !== planPrev) {
      planPrev = plan;
      if (plan.tipo === 'GLOSA') {
        const sala = E.sala(plan.sala), p = sala ? sala.c : ultimoPick || {};
        const g = P.glosa({ p, nacidos: C.llegados, ritmo: C.ritmo(10), desmontadas: E.info().desmontadas, hora: plan.glosa && plan.glosa.hora, reloj: Date.now() / 1000, marca: p.marca });
        const gl = { lineas: g.lineas, t0: plan.t0, dur: plan.dur, imp: p.kind === 'impostor' };
        E.glosa(gl); ch.postMessage({ tipo: 'glosa', g: gl }); hist.glosa = gl; if (motor) motor.glosa(g.lineas, plan.t0);
      }
      ch.postMessage({ tipo: 'plan', plan, T0 }); if (motor) { motor.setPlano(plan.tipo, plan.t0); if (plan.corte) motor.corte(plan.t0); }
    }
    if (salidaAbierta && now - tPinta < 66) return; tPinta = now;     // con la salida abierta, la vista previa va a 15 fps
    E.frame(t, plan);
  }
  requestAnimationFrame(bucle);
  setInterval(() => ch.postMessage({ tipo: 'plan', plan: D.plan, T0 }), 1000);
  window.__unv = { E, D, C, DT, ahora };
}

export async function salida() {
  soySalida('unvisited-salida');
  // ritmo: tope de ~2,1 Mpx, resolución adaptable en los cortes y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  let kPlan = null; const R = crearRitmo({ alCambiar: (w, h) => { W = w; H = h; E.resize(w, h); } }), dims = () => R.dims();
  const corte = (p) => { const k = p && p.t0; if (k !== kPlan) { kPlan = k; R.alCorte(); } };
  let [W, H] = dims(), T0 = null, plan = null;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() });
  const aplicaSala = (p) => E.nace(p);
  const aplicaFila = (m) => E.fila(m.certs, m.t, m.elegidos || []);
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'historia') { T0 = m.T0; m.salas.forEach(aplicaSala); m.filas.forEach(aplicaFila); if (m.glosa) E.glosa(m.glosa); }
    if (m.tipo === 'glosa' && T0 != null) E.glosa(m.g);
    if (m.tipo === 'sala' && T0 != null) aplicaSala(m.p);
    if (m.tipo === 'fila' && T0 != null) aplicaFila(m);
    if (m.tipo === 'plan') { plan = m.plan; corte(plan); if (T0 == null) T0 = m.T0; }
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola', nueva: true }); setInterval(() => ch.postMessage({ tipo: 'hola' }), 5000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; if (T0 == null) return; const t = Date.now() / 1000 - T0;
    if (!visto && plan) { visto = true; $('carga').style.display = 'none'; } E.frame(t, plan); }
  requestAnimationFrame(bucle);
}
