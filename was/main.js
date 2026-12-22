// VØID_LOOM · WAS — consola y salida.
// CONSOLA: escucha Wikipedia, decide quién cambia de tiempo verbal, el director elige el plano y suena la pieza; dibuja la vista previa.
// SALIDA: recibe los cambios y el plan, y levanta la misma plaza a pantalla completa en el proyector (en su propio proceso).
import { crearEscena, cargaGeo } from './escena.js';
import { crearGente } from './gente.js';
import { crearDirector, camara, momento, CAMBIO, NOMBRE } from './director.js';
import { crearDatos } from './datos.js';
import { Motor, CAMBIO_AUDIO } from './motor.js';
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
const ch = new BroadcastChannel('voidloom-was'), $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
const hms = (d = new Date()) => d.toISOString().slice(11, 19), CAL = () => { try { return localStorage.getItem('was-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const tipos = () => Promise.all([document.fonts.load('600 200px Inter', 'iswa'), ...['300', '400'].map((w) => document.fonts.load(`${w} 40px "JetBrains Mono"`))]).catch(() => {});
export function pintaSala(x, W, H, e) {
  const k = Math.min(W / 3840, H / 2160) * (W < H ? 1.6 : 1), m = Math.round(110 * k), F = (w, s) => `${w} ${Math.max(9, Math.round(s * k))}px "JetBrains Mono", ui-monospace, monospace`;
  x.textBaseline = 'top'; x.fillStyle = 'rgba(226,232,242,.86)'; x.font = F(400, 42);
  x.fillText('EACH LIGHT IS A PERSON WITH A PAGE ON WIKIPEDIA.', m, m); x.fillText('WHEN THEY DIE, SOMEONE CHANGES ONE WORD.', m, m + 62 * k);
  x.font = F(300, 28); x.fillStyle = 'rgba(226,232,242,.5)'; const y = H - m - 28 * k;
  const t = e.simulado ? 'SIMULATED' : e.memoria ? 'MEMORY · NO SIGNAL' : `LIVE · ${e.utc} UTC · LAST 24 H: ${e.fue} “WAS” · ${e.llega} NEW “IS”`; x.fillText(t, m + 30 * k, y);
  x.fillStyle = e.simulado || e.memoria ? 'rgba(226,232,242,.4)' : '#ff8a2a'; x.beginPath(); x.arc(m + 8 * k, y + 15 * k, 8 * k, 0, 7); x.fill();
}
function pinta(E, G, plan, t, asp, hechos, mas = {}) { const cam = camara(plan, t, asp, G, E.MOD), m = momento(G, E.MOD, t, hechos, plan); E.frame(G, cam, { t, mira: cam.mira, ola: cam.ola, ...m, ...mas }); }

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado'), SALA = Q.get('sala') !== '0', T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;
  const li = (i) => $('carga-l').children[i], paso = (i, txt, det) => { for (let j = 0; j < i; j++) li(j).className = 'ok'; li(i).className = 'act'; if (det) li(i).lastElementChild.textContent = det; $('carga-b').style.width = (i + 1) * 25 + '%'; $('carga-t').textContent = txt; };
  const crono = setInterval(() => { $('carga-s').textContent = Math.round(ahora()) + ' S'; }, 250), tam = () => { const r = $('marco').getBoundingClientRect(); return [Math.min(1280, Math.round(r.width)), Math.min(720, Math.round(r.height))]; };
  paso(0, 'LEVANTANDO A LA GENTE', '10 CUERPOS'); await tipos(); let E; try { const geo = await cargaGeo(); const [w, h] = tam(); E = crearEscena({ canvas: $('o'), w, h, geo, calidad: 'BAJA' }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + e.message); $('carga-t').textContent = 'SIN WEBGL2'; return; }
  E.pintor(pintaSala); const G = crearGente(), D = crearDirector({ G }), hechos = []; if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0, { i: G.elige() });
  li(0).lastElementChild.textContent = G.n.toLocaleString('es') + ' PERSONAS';
  const esperan = []; let motor = null, actx = null, est = null;
  const manda = (c) => { G.aplica(c, E); ch.postMessage({ tipo: 'cambio', c }); };
  // cada hecho espera su turno: el director le da una escena y entonces ocurre, con el sonido y la imagen en el mismo instante
  function hecho(q, d) { const t = ahora(), i = q === 'fue' ? G.elige() : G.hueco(); if (i == null) return; if (!D.escena(q, i, t)) { if (q === 'fue') { const j = G.lejos(); j != null && manda({ q, i: j, t, fila: -1 }); } else manda({ q, i, t }); return; } esperan.push({ q, i, txt: d.txt }); }
  paso(1, 'ESCUCHANDO WIKIPEDIA', SIM ? 'SIMULADO' : '…');
  const DT = crearDatos({ simulado: SIM, alFue: (d) => hecho('fue', d), alLlega: (d) => hecho('llega', d), alEdita: () => { const i = Math.random() < 0.7 ? G.elige(Math.random, 18) : G.lejos(); if (i == null) return; manda({ q: 'pulso', i, t: ahora() }); D.editado(i); motor && motor.edicion(Math.max(-0.9, Math.min(0.9, G.x[i] / 14))); }, alEstado: (s) => { est = s; } });
  await DT.listo; li(1).lastElementChild.textContent = SIM ? 'SIMULADO' : DT.api || DT.flujo ? 'EN VIVO' : 'SIN SEÑAL';
  // quienes se han ido en las últimas 24 h ya están en la plaza, en ámbar tenue
  for (const h of DT.previas.slice(0, 160)) { const i = G.lejos(); if (i != null) manda({ q: 'fue', i, t: Math.min(-60, (h / 1000) - T0), fila: -1 }); }
  paso(2, 'AFINANDO LOS LATIDOS', '15 TOMAS'); actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); const M = new Motor(actx); let sonOK = true; await M.carga().catch(() => { sonOK = false; li(2).lastElementChild.textContent = 'ERROR'; });
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  async function arrancar() { if (motor || !sonOK) return; $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; actx.resume(); motor = M; motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.1); setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000); }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html' + (SALA ? '' : '?sala=0'), 'was'); $('p-fue').onclick = () => hecho('fue', { txt: 'an Italian Olympic boxer' }); $('p-llega').onclick = () => hecho('llega', {});
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('was-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let tSal = -1e9; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') ch.postMessage({ tipo: 'todo', T0, plan: D.plan, registro: G.registro, hechos }); if (m.tipo === 'aqui') tSal = performance.now(); };
  addEventListener('keydown', (e) => { if (/^f$/i.test(e.key)) $('marco').requestFullscreen?.(); }); addEventListener('resize', () => E.resize(...tam()));
  let prev = null;
  function tick() { const t = ahora(), plan = D.decide(t); if (plan !== prev) { prev = plan; ch.postMessage({ tipo: 'plan', plan });
      if (plan.q) { const k = esperan.findIndex((x) => x.i === plan.i); if (k >= 0) { const x = esperan.splice(k, 1)[0], te = plan.q === 'fue' ? plan.t0 + CAMBIO : plan.t0 + 0.6, c = { q: x.q, i: x.i, t: te, txt: x.txt, fila: x.txt ? G.filaNueva() : -1 }; manda(c); hechos.push(c); if (hechos.length > 6) hechos.shift(); ch.postMessage({ tipo: 'hechos', hechos }); if (motor) plan.q === 'fue' ? motor.fue(actx.currentTime + Math.max(0, te - CAMBIO_AUDIO - ahora())) : motor.llega(actx.currentTime + Math.max(0, te - ahora())); } } }
    return plan; }
  setInterval(tick, 100);   // el cerebro late aunque la consola quede tapada
  let tP = 0; function bucle(now) { requestAnimationFrame(bucle); const plan = tick(); if (now - tP < (performance.now() - tSal < 4000 ? 200 : 30)) return; tP = now; pinta(E, G, plan, ahora(), E.canvas.width / E.canvas.height, hechos, { texto: SALA }); } requestAnimationFrame(bucle);
  const sala = () => ({ simulado: SIM, memoria: !!(est && est.memoria), utc: hms(), fue: est ? est.hoyFue : 0, llega: est ? est.hoyLlega : 0 });
  setInterval(() => { const s = sala(); if (SALA) { E.sala(s); ch.postMessage({ tipo: 'sala', s }); } if (est) { $('e-vivo').textContent = SIM ? 'SIMULADO' : est.vivo ? 'EN VIVO' : est.memoria ? 'MEMORIA' : '…'; $('e-vivo').className = est.vivo ? 'vivo' : 'mem'; $('e-flujo').textContent = est.flujo ? est.eventos.toLocaleString('es') : '—'; $('e-fue').textContent = est.fue; $('e-llega').textContent = est.llega; $('e-edita').textContent = est.edita; $('e-24').textContent = `${est.hoyFue} · ${est.hoyLlega}`; }
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; } $('e-cola').textContent = esperan.length; $('e-son').textContent = motor ? 'EN MARCHA' : 'PARADO'; $('e-sal').textContent = performance.now() - tSal < 4000 ? 'ABIERTA' : 'CERRADA'; }, 1000);
  setInterval(() => ch.postMessage({ tipo: 'plan', plan: D.plan }), 1500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1200); }
  window.__was = { E, G, D, DT, hechos, hecho, ahora };
}
export async function salida() {
  soySalida('was'); const SALA = Q.get('sala') !== '0'; let T0 = null, plan = null, hechos = [], E = null, tPlan = 0; await tipos(); const geo = await cargaGeo(), R = crearRitmo({ alCambiar: (w, h) => E && E.resize(w, h) }), [w, h] = R.dims();
  try { E = crearEscena({ canvas: $('o'), w, h, geo, calidad: CAL() }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + e.message); return; }
  E.pintor(pintaSala); const G = crearGente(), D = crearDirector({ G, seed: 99 });   // director de reserva por si la consola calla
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'todo' && T0 == null) { T0 = m.T0; m.registro.forEach((c) => G.aplica(c, E)); hechos = m.hechos; plan = m.plan; tPlan = performance.now(); } if (T0 == null) return; if (m.tipo === 'cambio') G.aplica(m.c, E); if (m.tipo === 'hechos') hechos = m.hechos; if (m.tipo === 'plan' && m.plan) { if (!plan || plan.t0 !== m.plan.t0) R.alCorte(); plan = m.plan; tPlan = performance.now(); } if (m.tipo === 'sala' && SALA) E.sala(m.s); if (m.tipo === 'calidad') location.reload(); };
  const hola = () => ch.postMessage({ tipo: T0 == null ? 'hola' : 'aqui' }); hola(); setInterval(hola, 1500); addEventListener('resize', () => R.resize()); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let ok = false; function bucle(now) { requestAnimationFrame(bucle); if (T0 == null || !plan || !R.paso(now)) return; const t = Date.now() / 1000 - T0; if (now - tPlan > 6000 && t > plan.t0 + plan.dur) { const p = D.decide(t); if (p !== plan) { plan = p; R.alCorte(); } } if (!ok) { ok = true; $('carga').style.display = 'none'; } pinta(E, G, plan, t, innerWidth / innerHeight, hechos, { texto: SALA }); } requestAnimationFrame(bucle);
}
