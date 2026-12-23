// VØID_LOOM · PATHOGEN — consola y salida.
// CONSOLA: lee URLhaus (abuse.ch), siembra el cuerpo, suelta las mordidas y las caídas, el director decide el plano,
//          toca el sonido y dibuja la vista previa.
// SALIDA:  recibe de la consola las heridas y el plan, y levanta el mismo cuerpo a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearEscena } from './escena.js';
import { crearDirector, camara, NOMBRE, frente } from './director.js';
import { crearDatos, aSitio } from './datos.js';
import { desactiva } from './infeccion.js';
import { crearCodigo, jsonDe } from './codigo.js';
import { Motor, BPM } from './motor.js';
const ch = new BroadcastChannel('voidloom-pathogen'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('pathogen-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const ANTICIPO = 1.7;      // la reverb invertida de la mordida empieza antes que la imagen
const camDe = (E, plan, t, asp = 1.78) => { const h = E.heroe(); const S = plan.tipo === 'SEGUIR' && h ? frente(h, (t - plan.t0) / plan.dur) : plan.S;
  const c = camara(plan.tipo, t - plan.t0, h ? [h.x, h.z] : [1.8, 12.5], plan.s, S);
  if (asp < 0.9) c.fov *= plan.tipo === 'PLACA' ? 0.5 : 0.78;   // móvil en vertical: abre el campo para que quepa lo importante
  return c; };
const hhmm = (d) => { const p = (x) => String(x).padStart(2, '0'); return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`; };
const crudo = (s) => ({ nueva: !!s.nueva, id: s.id, url: s.url, url_status: s.online === false || s.down != null ? 'offline' : 'online', threat: s.threat, tags: s.tags, date_added: s.fecha });

const modoDe = (s) => (s.simulado ? 'SIMULATED' : !s.vivo ? 'OFFLINE' : s.web ? 'EVERY 5 MIN' : 'LIVE');
function lineaDe(s, h, tr, ultCaida, arranque) {
  const hace = h ? tr - h.born : 99;
  const l1 = s.simulado ? 'URLHAUS · SIMULATED  ·  ADDRESSES ARE INVENTED (RESERVED DOCUMENTATION RANGES)'
    : `${s.vivo ? (s.web && s.leida ? 'URLHAUS · ABUSE.CH · READ ' + hhmm(new Date(s.leida)) : 'URLHAUS · ABUSE.CH') : 'OFFLINE · LAST READING'}  ·  ${s.online} ONLINE  ·  ${s.caidas} TAKEN DOWN SINCE ${hhmm(arranque)}`;
  const FR = ['THE INTERNET IS A BODY. DAY AND NIGHT, PEOPLE REPORT ADDRESSES THAT SPREAD MALWARE.',
    'EVERY WHITE LIGHT IS ONE OF THOSE ADDRESSES, STILL ONLINE.',
    `GREEN IS THE NEWEST BITE${h && h.hora ? ': REPORTED AT ' + h.hora : ''}. THE INFECTION SPREADS FROM THE WOUND.`,
    'WHEN SOMEONE TAKES AN ADDRESS DOWN, ITS LIGHT FALLS AND A WHITE SCAR REMAINS.'];
  const l2 = tr - ultCaida < 8 ? FR[3] : hace < 11 ? FR[2] : FR[Math.floor(tr / 8) % FR.length];
  return [[l2, '#39ff6a', 0.9], [l1, s.simulado || !s.vivo ? '#ffffff' : '#e8f5ec', 0.5]];
}
const cartelesDe = (s, E, arranque) => ({ vivas: s.online, caidas: s.caidas, desde: hhmm(arranque), modo: s.simulado ? ['SIMULATED'] : s.web ? ['READ', 'EVERY', '5 MIN'] : ['LIVE', 'EVERY', 'MINUTE'],
  ultimas: E.sitios().filter((x) => x.down == null).sort((a, b) => b.born - a.born || String(b.fecha).localeCompare(String(a.fecha))).slice(0, 9).map((x) => desactiva(x.url)) });
const codLectura = (l) => `${l.sim ? '// SIMULATED READING' : 'GET /v1/urls/recent/limit/100/'}\n→ ${l.status} OK · ${l.n} urls · ${l.nuevas} new${l.web ? '   // READ EVERY 5 MIN' : ''}`;

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado'), APP = location.protocol === 'pathogen:';
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.5, 0.75, 0.95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0, arranque = new Date();

  // 01 · el cuerpo
  paso(0, 'LEVANTANDO EL CUERPO', 'GPU …');
  await new Promise((r) => setTimeout(r, 50));
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  const C = crearCodigo($('cod')); C.resize(W, H);
  // la columna de código: todo lo que se escribe aquí se manda también a la salida
  const cod = (txt, col, glow = false, big = 1) => { C.linea(txt, col, glow, big); ch.postMessage({ tipo: 'cod', txt, col, glow, big }); };
  li(0).querySelector('.d').textContent = 'VISTA PREVIA · BAJA';
  const D = crearDirector();
  if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0);
  let motor = null, actx = null, st = null;
  const mordidas = [], caidas = [];
  // 02 · la fuente
  paso(1, 'ESCUCHANDO URLHAUS', SIM ? 'MUESTRA · SIMULADO' : APP ? 'ABUSE.CH …' : 'ABUSE.CH · COPIA CADA 5 MIN …');
  const DT = crearDatos({ simulado: SIM,
    alSiembra: (l) => { E.siembra(l); ch.postMessage({ tipo: 'siembra', l: l.map(crudo) }); },
    alNueva: (s) => mordidas.push(s),
    alCae: (id) => caidas.push(id),
    alEstado: (s) => { st = s; },
    alLectura: (l) => cod(codLectura(l), '#6f6c67') });
  await new Promise((r) => { const k = setInterval(() => { if (st && (st.lecturas || st.error)) { clearInterval(k); r(); } }, 200); setTimeout(() => { clearInterval(k); r(); }, 12000); });
  const sim = st && st.simulado;
  li(1).querySelector('.d').textContent = sim ? 'SIMULADO · VALORES INVENTADOS' : st && st.vivo ? (st.web ? 'EN VIVO · CADA 5 MIN · ' : 'EN VIVO · ') + st.conocidas + ' URLS' : st && st.sinClave ? 'FALTA LA AUTH-KEY' : 'SIN SEÑAL';
  if (sim || !st || !st.vivo) li(1).className = 'err';
  // 03 · las heridas
  paso(2, 'ABRIENDO LAS HERIDAS', '…');
  const inf = E.info(); li(2).querySelector('.d').textContent = inf.heridas + ' HERIDAS · ' + inf.vivas + ' VIVAS';
  // 04 · los haces
  paso(3, 'LEVANTANDO LOS HACES', '…'); E.frame(0, camara('HERIDA', 0)); li(3).querySelector('.d').textContent = Math.min(44, inf.vivas) + ' HACES';
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  if (APP) $('clave-caja').style.display = '';

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.25);
    $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 1.5), 300);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'pathogen-salida');
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('pathogen-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  $('clave-ok').onclick = async () => { const k = $('clave').value.trim(); if (!k) return; $('clave-ok').disabled = true; const ok = await DT.clave(k); $('clave').value = ''; $('clave-ok').disabled = false; $('clave-est').textContent = ok ? 'GUARDADA EN ESTE ORDENADOR' : 'NO SE PUDO GUARDAR'; };
  let salidaAbierta = false, ultCaida = -99, cartelPrev = '';
  const linea = () => lineaDe(DT.st, E.heroe(), ahora(), ultCaida, arranque);
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') {
    const h = E.heroe(); ch.postMessage({ tipo: 'estado', T0, l: E.sitios().filter((s) => s !== h).map(crudo), h: h ? crudo(h) : null, hb: h ? h.born : 0, caidas: E.sitios().filter((s) => s.down != null && s.down > -100).map((s) => [s.id, s.down]), linea: linea() });
    if (D.plan) ch.postMessage({ tipo: 'plan', plan: D.plan, T0 }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if ((e.key === 'f' || e.key === 'F') && document.activeElement !== $('clave')) document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); C.resize(W, H); });

  setInterval(() => {
    const s = DT.st, h = E.heroe();
    $('e-fuente').textContent = s.simulado ? 'SIMULADO · VALORES INVENTADOS' : s.vivo ? s.fuente : s.sinClave ? 'FALTA LA AUTH-KEY' : 'SIN SEÑAL · ' + (s.error || '');
    $('e-fuente').className = s.simulado || !s.vivo ? 'rojo' : 'vivo';
    $('e-ult').textContent = s.ultima || '—'; $('e-vivas').textContent = s.online; $('e-caidas').textContent = s.caidas; $('e-nuevas').textContent = s.nuevas; $('e-lect').textContent = s.lecturas;
    $('e-url').textContent = h ? desactiva(h.url) : '—'; $('e-cola').textContent = mordidas.length;
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
    $('e-bpm').textContent = BPM + ' BPM';
    const L = linea(); E.linea(L); C.frase(L[0][0], L[1][0], L[0][1]); ch.postMessage({ tipo: 'linea', L });
    const CA = cartelesDe(s, E, arranque), mo = modoDe(s); C.modo(mo); ch.postMessage({ tipo: 'modo', mo });
    if (JSON.stringify(CA) !== cartelPrev) { cartelPrev = JSON.stringify(CA); E.carteles(CA); ch.postMessage({ tipo: 'carteles', CA }); }
    if (motor) motor.actividad(Math.min(1, s.online / 80), actx.currentTime);
  }, 1000);
  setInterval(() => { if (E.poda(160)) ch.postMessage({ tipo: 'poda' }); }, 300000);
  setInterval(() => { const l = E.sitios().filter((x) => x !== E.heroe()); if (!l.length) return; const s = l[Math.floor(Math.random() * l.length)];
    cod(jsonDe(s, desactiva), s.down != null ? '#5e636b' : '#8f939b'); }, 7000);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0; const pendientes = [];
  function avanza() {
    const t = ahora();
    while (mordidas.length && !pendientes.length) {           // una mordida a la vez: el sonido empieza antes que la imagen
      const s = mordidas.shift(), tv = t + ANTICIPO; pendientes.push([s, tv]);
      if (motor) motor.mordida(actx.currentTime + ANTICIPO);
      ch.postMessage({ tipo: 'nueva', u: crudo(s), tv });
    }
    if (pendientes.length && t >= pendientes[0][1]) { const [s, tv] = pendientes.shift(); E.nueva(s, tv); D.mordida();
      cod('>> NEW MALWARE ADDRESS · bite()', '#39ff6a', true, 1.15); cod(jsonDe(s, desactiva), '#7dffa0', true); }
    while (caidas.length) { const id = caidas.shift(), s = E.sitio(id); E.cae(id, t); ultCaida = t; ch.postMessage({ tipo: 'cae', id, t });
      if (s && s !== E.heroe()) D.caida([s.x, s.z]); if (motor) motor.caida(actx.currentTime + 0.05); }
    const plan = D.decide(t);
    if (plan !== planPrev) { planPrev = plan; ch.postMessage({ tipo: 'plan', plan, T0 }); }
    return [t, plan];
  }
  setInterval(() => { if (document.hidden) avanza(); }, 250);   // tapada (en el móvil, la salida la tapa) no hay fotogramas, pero el dato y los planos siguen
  function bucle(now) {
    requestAnimationFrame(bucle); const [t, plan] = avanza();
    if (salidaAbierta && now - tPinta < 66) return;   // con la salida abierta, la vista previa va a 15 fps para dejar la GPU a la sala
    tPinta = now;
    E.frame(t, camDe(E, plan, t, W / H)); C.pinta();
  }
  requestAnimationFrame(bucle);
  setInterval(() => { const p = D.plan; if (p) ch.postMessage({ tipo: 'plan', plan: p, T0 }); }, 1000);
  window.__pathogen = { E, D, DT, ahora };
}

export async function salida() {
  soySalida('pathogen-salida');
  // ritmo: tope de ~2,1 Mpx, resolución adaptable en los cortes y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  const MOVIL = matchMedia('(pointer: coarse)').matches;
  let kPlan = null; const R = crearRitmo({ tope: MOVIL ? 0.9e6 : 2.1e6, alCambiar: (w, h) => { W = w; H = h; E.resize(w, h); } }), dims = () => R.dims();
  const corte = (p) => { const k = p && p.t0; if (k !== kPlan) { kPlan = k; R.alCorte(); } };
  let [W, H] = dims(), T0 = null, plan = null, listo = false;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: MOVIL ? 'MEDIA' : CAL() });
  // el texto va siempre a la resolución de la pantalla, aunque la escena baje la suya
  const nitido = () => { const d = Math.min(2, devicePixelRatio || 1); C.resize(Math.round(innerWidth * d), Math.round(innerHeight * d)); };
  const C = crearCodigo($('cod')); nitido();
  const pend = [];
  // AUTÓNOMA: si no hay consola (o el móvil la ha congelado al taparla), la salida lee el dato y dirige los planos ella sola
  let solo = false, tMsg = performance.now(); const DIR = crearDirector({ seed: Date.now() & 0xffff }), ahora = () => Date.now() / 1000 - T0;
  function autonoma() {
    solo = true; const arranque = new Date(); let ultCaida = -99, prev = ''; if (T0 == null) T0 = Date.now() / 1000;
    const DT = crearDatos({ simulado: Q.has('simulado'),
      alSiembra: (l) => { E.siembra(l); listo = true; }, alNueva: (s) => { if (!E.sitio(s.id)) pend.push([s, ahora()]); },
      alCae: (id) => { const s = E.sitio(id), t = ahora(); E.cae(id, t); ultCaida = t; if (s && s !== E.heroe()) DIR.caida([s.x, s.z]); },
      alLectura: (l) => C.linea(codLectura(l), '#6f6c67') });
    setInterval(() => { const s = DT.st, L = lineaDe(s, E.heroe(), ahora(), ultCaida, arranque); C.frase(L[0][0], L[1][0], L[0][1]); C.modo(modoDe(s));
      const CA = cartelesDe(s, E, arranque), j = JSON.stringify(CA); if (j !== prev) { prev = j; E.carteles(CA); } }, 1000);
    setInterval(() => { const l = E.sitios().filter((x) => x !== E.heroe()); if (l.length) { const s = l[Math.floor(Math.random() * l.length)]; C.linea(jsonDe(s, desactiva), s.down != null ? '#5e636b' : '#8f939b'); } }, 7000);
    setInterval(() => E.poda(160), 300000);
  }
  setInterval(() => { if (!solo && !document.hidden && performance.now() - tMsg > 6000) autonoma(); }, 1000);
  document.addEventListener('visibilitychange', () => { tMsg = performance.now(); });
  ch.onmessage = (e) => { const m = e.data || {}; if (solo && m.tipo !== 'calidad') return; if (m.tipo !== 'hola') tMsg = performance.now();
    if (m.tipo === 'estado' && !listo) { listo = true; T0 = m.T0;
      E.siembra(m.l.map((u) => aSitio(u, u.nueva))); if (m.h) E.nueva(aSitio(m.h, m.h.nueva), m.hb);
      for (const [id, t] of m.caidas) E.cae(id, t); E.linea(m.linea); }
    if (!listo) return;
    if (m.tipo === 'siembra') E.siembra(m.l.map((u) => aSitio(u, u.nueva)));
    if (m.tipo === 'modo') C.modo(m.mo);
    if (m.tipo === 'nueva') pend.push([aSitio(m.u, true), m.tv]);
    if (m.tipo === 'cae') E.cae(m.id, m.t);
    if (m.tipo === 'linea') { E.linea(m.L); C.frase(m.L[0][0], m.L[1][0], m.L[0][1]); }
    if (m.tipo === 'cod') C.linea(m.txt, m.col, m.glow, m.big);
    if (m.tipo === 'carteles') E.carteles(m.CA);
    if (m.tipo === 'plan' && !(plan && m.plan.t0 < plan.t0)) { plan = m.plan; corte(plan); }
    if (m.tipo === 'poda') E.poda(160);
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola', nueva: true }); setInterval(() => { if (!listo) ch.postMessage({ tipo: 'hola' }); }, 2000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); nitido(); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; if (T0 == null || !listo) return; const t = Date.now() / 1000 - T0;
    if (pend.length && t >= pend[0][1]) { const [s, tv] = pend.shift(); E.nueva(s, tv); if (solo) { DIR.mordida(); C.linea('>> NEW MALWARE ADDRESS · bite()', '#39ff6a', true, 1.15); C.linea(jsonDe(s, desactiva), '#7dffa0', true); } }
    // si la consola se retrasa, la salida pasa de plano sola: nunca se queda clavada en uno
    if (solo || (plan && t > plan.t0 + plan.dur + 1.5)) { const p = DIR.decide(t); if (p !== plan) { plan = p; corte(plan); } }
    if (!plan) return;
    if (!visto) { visto = true; $('carga').style.display = 'none'; } E.frame(t, camDe(E, plan, t, W / H)); C.pinta(); }
  requestAnimationFrame(bucle);
  window.__salida = { E, get plan() { return plan; }, get T0() { return T0; } };
}
