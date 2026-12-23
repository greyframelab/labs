// VØID_LOOM · WAS — consola y salida.
// CONSOLA: escucha Wikipedia, el director decide quién está y quién se va, suena la pieza y se ve una vista previa.
// SALIDA: recibe el plan y los cortes, y dibuja la misma persona a pantalla completa en el proyector (en su propio proceso).
import { crearCuerpo, cargaGente, PERSONAS } from './cuerpo.js';
import { crearDirector, estado, CAMBIO, NOMBRE } from './director.js';
import { crearDatos } from './datos.js';
import { Motor } from './motor.js';
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
const ch = new BroadcastChannel('voidloom-was'), $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), SALA = Q.get('sala') !== '0';
const hm = (d) => new Date(d).toISOString().slice(11, 16);
// texto de sala: tres líneas de HTML que casi nunca cambian (no cuestan nada a la gráfica)
export function sala(el) {
  el.innerHTML = '<p class="regla">EVERY PERSON HERE HAS A PAGE ON WIKIPEDIA.<br>WHEN THEY DIE, SOMEONE CHANGES ONE WORD.</p><p class="quien"><span></span><i></i></p><p class="dato"></p>';
  const q = el.querySelector('.quien'), a = q.firstChild, b = q.lastChild, d = el.querySelector('.dato'); let kq = '', kd = '';
  return {
    plan(p, t) { const u = t - p.t0, on = p.tipo === 'FUE' && p.txt && u > CAMBIO + 1.9 && u < CAMBIO + 12.5, k = on ? p.t0 + p.txt : ''; if (k === kq) return; kq = k; if (on) { a.innerHTML = '<b>was</b> '; a.append(p.txt); b.textContent = p.vivo ? 'NOW' : p.hora ? `TODAY · ${hm(p.hora)} UTC` : 'MEMORY'; } q.classList.toggle('on', on); },
    dato(s) { const k = s.simulado ? 'SIMULATED' : s.memoria ? 'MEMORY · NO SIGNAL' : `LIVE · ${hm(Date.now())} UTC · LAST 24 H: ${s.fue} “WAS”`; if (k !== kd) { kd = k; d.textContent = k; d.classList.toggle('vivo', !s.simulado && !s.memoria); } },
  };
}
export async function consola() {
  let tSal = -1e9; const INST = Q.has('instalacion'), SIM = Q.has('simulado'), T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;
  const li = (i) => $('carga-l').children[i], paso = (i, txt, det) => { for (let j = 0; j < i; j++) li(j).className = 'ok'; li(i).className = 'act'; if (det) li(i).lastElementChild.textContent = det; $('carga-b').style.width = (i + 1) * 25 + '%'; $('carga-t').textContent = txt; };
  const crono = setInterval(() => { $('carga-s').textContent = Math.round(ahora()) + ' S'; }, 250), tam = () => { const r = $('marco').getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1), k = Math.min(1, Math.sqrt((performance.now() - tSal < 4000 ? 0.92e6 : 2.1e6) / (r.width * r.height * d * d))) * d; return [Math.max(64, Math.round(r.width * k)), Math.max(36, Math.round(r.height * k))]; };
  paso(0, 'LLEGAN LAS PERSONAS', '0 / ' + PERSONAS); let E; try { const [w, h] = tam(); E = crearCuerpo({ canvas: $('o'), w, h, gente: await cargaGente('./gente/', (k) => { li(0).lastElementChild.textContent = `${k} / ${PERSONAS}`; }) }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + e.message); $('carga-t').textContent = /WebGL2/.test(e.message) ? 'SIN WEBGL2' : 'ERROR AL CARGAR'; return; }
  let motor = null, actx = null, est = null, tCorte = -9; const cortes = [], TX = SALA ? sala($('sala')) : null;
  const D = crearDirector({ seed: (Date.now() / 1000) | 0, alPlan: (p) => { ch.postMessage({ tipo: 'plan', plan: p }); if (!motor) return; const en = actx.currentTime + Math.max(0, p.t0 - ahora()); if (p.tipo === 'FUE') motor.fue(en, p.vivo ? 1 : 0.86); else if (p.tipo === 'NACE' && p.vivo) motor.llega(en + (p.antes ? 1.3 : 0)); else if (p.tipo === 'VIVE') motor.cambia(en); } });
  const edita = () => { const t = ahora(); if (t - tCorte < 2.4) return; const p = D.plan; if (p && p.tipo === 'FUE') return; tCorte = t; cortes.push(t); if (cortes.length > 4) cortes.shift(); ch.postMessage({ tipo: 'cortes', cortes }); motor && motor.edicion((Math.random() - 0.5) * 0.7); };
  const hecho = (q, d) => D.hecho({ q, ...d }, ahora());
  paso(1, 'ESCUCHANDO WIKIPEDIA', SIM ? 'SIMULADO' : '…');
  const DT = crearDatos({ simulado: SIM, alFue: (d) => hecho('fue', d), alLlega: (d) => hecho('llega', d), alEdita: edita, alEstado: (s) => { est = s; } });
  await DT.listo; li(1).lastElementChild.textContent = SIM ? 'SIMULADO' : DT.api || DT.flujo ? 'EN VIVO' : 'SIN SEÑAL';
  paso(2, 'AFINANDO EL SONIDO', '19 TOMAS'); actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); const M = new Motor(actx); let sonOK = true; await M.carga().catch(() => { sonOK = false; li(2).lastElementChild.textContent = 'ERROR'; });
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  async function arrancar() { if (motor || !sonOK) return; $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; actx.resume(); motor = M; motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.1); setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000); }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html' + (SALA ? '' : '?sala=0'), 'was'); $('p-fue').onclick = () => hecho('fue', { txt: 'an Italian Olympic boxer', hora: null }); $('p-llega').onclick = () => hecho('llega', {});
  let info = ''; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') ch.postMessage({ tipo: 'todo', T0, plan: D.plan, cortes }); if (m.tipo === 'aqui') { const antes = performance.now() - tSal < 4000; tSal = performance.now(); info = m.info || ''; if (!antes) E.resize(...tam()); } };
  addEventListener('keydown', (e) => { if (/^f$/i.test(e.key)) $('marco').requestFullscreen?.(); }); addEventListener('resize', () => E.resize(...tam())); let abierta = false; setInterval(() => { const a = performance.now() - tSal < 4000; if (abierta && !a) E.resize(...tam()); abierta = a; }, 1000);
  const asp = () => E.canvas.width / E.canvas.height, tick = () => D.decide(ahora(), asp(), DT.deHoy);
  setInterval(tick, 50);   // el cerebro late aunque la consola quede tapada
  let tP = 0; function bucle(now) { requestAnimationFrame(bucle); const plan = tick(), t = ahora(); if (now - tP < (performance.now() - tSal < 4000 ? 200 : 14)) return; tP = now; E.frame(estado(plan, t, asp(), cortes)); TX && TX.plan(plan, t); } requestAnimationFrame(bucle);
  const s1 = () => ({ simulado: SIM, memoria: !!(est && est.memoria), fue: est ? est.hoyFue : 0 });
  setInterval(() => { const s = s1(); if (TX) { TX.dato(s); ch.postMessage({ tipo: 'sala', s }); } if (est) { $('e-vivo').textContent = SIM ? 'SIMULADO' : est.vivo ? 'EN VIVO' : est.memoria ? 'MEMORIA' : '…'; $('e-vivo').className = est.vivo ? 'vivo' : 'mem'; $('e-flujo').textContent = est.flujo ? est.eventos.toLocaleString('es') : '—'; $('e-fue').textContent = est.fue; $('e-llega').textContent = est.llega; $('e-edita').textContent = est.edita; $('e-24').textContent = est.hoyFue; $('e-hoy').textContent = est.dehoy.length; }
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo] + (p.tipo === 'FUE' ? (p.vivo ? ' · AHORA' : p.hora ? ' · HOY' : '') : ''); $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; } $('e-cola').textContent = D.cola; $('e-son').textContent = motor ? 'EN MARCHA' : 'PARADO'; $('e-sal').textContent = performance.now() - tSal < 4000 ? 'ABIERTA' + (info ? ' · ' + info : '') : 'CERRADA'; }, 1000);
  setInterval(() => ch.postMessage({ tipo: 'plan', plan: D.plan }), 1500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1200); }
  window.__was = { E, D, DT, hecho, ahora, edita };
}
export async function salida() {
  soySalida('was'); let T0 = null, plan = null, cortes = [], E = null, tPlan = 0; const TX = SALA ? sala($('sala')) : null, R = crearRitmo({ alCambiar: (w, h) => E && E.resize(w, h) }), [w, h] = R.dims();
  try { E = crearCuerpo({ canvas: $('o'), w, h, gente: await cargaGente() }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + e.message); return; }
  const D = crearDirector({ seed: 99 });   // director de reserva por si la consola calla: solo presencias, ningún «was» sin dato
  const pon = (p) => { if (!p) return; if (!plan || plan.t0 !== p.t0) R.alCorte(); plan = p; tPlan = performance.now(); };
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'todo' && T0 == null) { T0 = m.T0; cortes = m.cortes; pon(m.plan); } if (T0 == null) return; if (m.tipo === 'plan') pon(m.plan); if (m.tipo === 'cortes') cortes = m.cortes; if (m.tipo === 'sala' && TX) TX.dato(m.s); };
  let n = 0, tn = performance.now(), fps = 0; const hola = () => { const t = performance.now(); fps = Math.round(n * 1000 / (t - tn)); n = 0; tn = t; ch.postMessage(T0 == null ? { tipo: 'hola' } : { tipo: 'aqui', info: `${E.canvas.height}P · ${fps} FPS` }); }; hola(); setInterval(hola, 1500); addEventListener('resize', () => R.resize()); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let ok = false; function bucle(now) { requestAnimationFrame(bucle); if (T0 == null || !plan || !R.paso(now)) return; const t = Date.now() / 1000 - T0, asp = innerWidth / innerHeight; if (now - tPlan > 6000 && t > plan.t0 + plan.dur) { const p = D.decide(t, asp, null); if (p !== plan) { plan = p; R.alCorte(); } } if (!ok) { ok = true; $('carga').style.display = 'none'; } E.frame(estado(plan, t, asp, cortes)); TX && TX.plan(plan, t); n++; } requestAnimationFrame(bucle);
}
