// VØID_LOOM · STATIC — consola y salida.
// CONSOLA: escucha un receptor KiwiSDR (o la muestra simulada), graba cada fila del espectro en el tambor bajo el cabezal,
//          el director decide el plano, el peine toca el sonido y dibuja la vista previa.
// SALIDA:  recibe de la consola las filas y el plan, y levanta la misma máquina a pantalla completa.
import { crearEscena, NCOL, NROW, DA, CAH, CAC } from './escena.js';
import { crearDirector, camara, NOMBRE } from './director.js';
import { crearDatos } from './datos.js';
import { Motor, BPM } from './motor.js';
const ch = new BroadcastChannel('voidloom-static'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const RPS = (BPM / 60) * 4;          // una fila por semicorchea: el tambor gira a tempo
const ROT0 = 0.35;
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('static-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const rotDe = (t) => ROT0 + DA * RPS * t;
const filaEn = (ang, rot) => Math.floor((ang + rot) / DA);
const hms = (d) => { const p = (x) => String(x).padStart(2, '0'); return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} UTC`; };
function estadoEscena(plan, t, ev) {
  const S = { rot: rotDe(t), wr: 99, modo: 0, flash: 0 };
  if (ev.onda != null && t - ev.onda < 7) S.wr = 2.8 + (t - ev.onda) * 0.32;
  if (ev.rayo != null && t - ev.rayo < 0.09) S.flash = 1;
  if (plan && plan.tipo === 'ORIGEN') { S.modo = 1; S.owr = 0.12 + (t - plan.t0) * 0.11; }
  return S;
}
function camDe(plan, t) {
  const c = camara(plan.tipo, t - plan.t0, plan.dur, plan.s);
  if (plan.rayo != null && t - plan.rayo < 0.5) { const a = (0.5 - (t - plan.rayo)) * 0.012; c.cp = c.cp.map((x, i) => x + Math.sin(t * 90 + i * 2) * a); }   // sacudida
  return c;
}
function linea(st, dom) {
  if (!st || !st.receptor) return 'TUNING …';
  const now = new Date(), f = dom && dom.mhz ? `${dom.mhz.toFixed(3)} MHz` : '— MHz';
  if (st.simulado) return `SIMULATED · INVENTED VALUES   ·   ${f}   ·   ${hms(now)}`;
  return `${st.vivo ? 'LISTENING FROM' : 'LAST HEARD FROM'}  ${String(st.receptor.loc || st.receptor.name || '').toUpperCase().slice(0, 48)}   ·   ${f}   ·   ${hms(now)}`;
}

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.5, 0.75, 0.95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[STATIC_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;
  // 01 · la máquina
  paso(0, 'LEVANTANDO LA MÁQUINA', 'GPU …'); await new Promise((r) => setTimeout(r, 50));
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  li(0).querySelector('.d').textContent = 'VISTA PREVIA · BAJA';
  const D = crearDirector({ seed: Date.now() & 0xffff }); if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0);
  let motor = null, actx = null, st = null, ultima = null, dom = null;
  const meta = new Array(NROW).fill(null), ev = { onda: null, rayo: null };
  let media = 0, ultRayo = -99, cambios = [];
  // 02 · el receptor
  paso(1, 'BUSCANDO UN RECEPTOR', SIM || location.protocol !== 'static:' ? 'MUESTRA · SIMULADO' : 'KIWISDR …');
  const DT = crearDatos({ simulado: SIM,
    alFila: (f) => { ultima = f; },
    alEstado: (s, x) => { st = s; if (x && x.cambio) cambios.push(ahora()); } });
  await new Promise((r) => { const k = setInterval(() => { if (st && (st.filas > 0 || st.error)) { clearInterval(k); r(); } }, 200); setTimeout(() => { clearInterval(k); r(); }, 15000); });
  li(1).querySelector('.d').textContent = st && st.simulado ? 'SIMULADO · VALORES INVENTADOS' : st && st.vivo ? 'EN VIVO · ' + String(st.receptor.loc || '').toUpperCase().slice(0, 24) : 'SIN SEÑAL';
  if (!st || st.simulado || !st.vivo) li(1).className = 'err';
  // 03 · el tambor: se llena con lo que va llegando (la primera vuelta tarda NROW / RPS segundos)
  paso(2, 'GRABANDO EL TAMBOR', '…');
  const vacio = new Uint8Array(NCOL);
  let cab = filaEn(CAH, rotDe(ahora()));
  li(2).querySelector('.d').textContent = NCOL + ' FRECUENCIAS · ' + NROW + ' INSTANTES';
  // 04 · el peine
  paso(3, 'AFINANDO EL PEINE', '…');
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 400)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);

  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'CARGANDO EL BANCO …';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value);
    const base = location.protocol === 'static:' ? './bank/' : '../daemon/bank/';
    await motor.cargar(base, (n, N) => { $('arrancar').textContent = `CARGANDO EL BANCO ${n}/${N}`; });
    $('arrancar').textContent = 'EN MARCHA'; motor.arranca(actx.currentTime + 0.25); $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 0.6), 100);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => window.open('salida.html', 'static-salida', 'popup');
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('static-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let salidaAbierta = false;
  const filas = new Map();          // r → [largo, ambar] (para enviar el tambor entero a la salida)
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') {
    ch.postMessage({ tipo: 'estado', T0, filas: [...filas.entries()].map(([r, [l, a]]) => [r, l, a]), linea: $('testigo').textContent });
    if (D.plan) ch.postMessage({ tipo: 'plan', plan: D.plan, T0, ev }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  setInterval(() => {
    const s = DT.st, p = D.plan;
    $('e-fuente').textContent = s.simulado ? 'SIMULADO · VALORES INVENTADOS' : s.vivo ? 'KIWISDR · EN VIVO' : 'SIN SEÑAL · ' + (s.error || '');
    $('e-fuente').className = s.simulado || !s.vivo ? 'rojo' : 'vivo';
    $('e-rx').textContent = s.receptor ? String(s.receptor.name || '').toUpperCase().slice(0, 40) : '—';
    $('e-loc').textContent = s.receptor ? String(s.receptor.loc || '').toUpperCase().slice(0, 40) : '—';
    $('e-filas').textContent = s.filas; $('e-camb').textContent = s.cambios;
    $('e-dom').textContent = dom && dom.mhz ? dom.mhz.toFixed(3) + ' MHz' : '—';
    if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
    $('e-bpm').textContent = BPM + ' BPM';
    const L = linea(s, dom); $('testigo').textContent = L; ch.postMessage({ tipo: 'linea', L });
  }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0;
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    // el cabezal avanza a tempo: cada fila nueva bajo el raíl es el espectro de este instante
    const c = filaEn(CAH, rotDe(t));
    while (cab < c) { cab++;
      const f = ultima; const L = f ? f.largo : vacio, A = f ? f.ambar : vacio;
      E.fila(cab, L, A); const r = ((cab % NROW) + NROW) % NROW; filas.set(r, [L, A]);
      let act = 0, voz = 0; for (let i = 0; i < NCOL; i++) if (L[i]) { act++; if (i > NCOL * 0.15 && i < NCOL * 0.5) voz++; }
      meta[r] = { dens: act / NCOL, voz: voz / (NCOL * 0.35), dom: f && f.dom >= 0 && f.dbDom > 24 ? 1 : 0 };
      if (f) { dom = f; if (f.media > media + 6 && t - ultRayo > 8) { ultRayo = t; ev.rayo = t; D.rayo(t); if (motor) motor.rayo(actx.currentTime + 0.02); ch.postMessage({ tipo: 'ev', ev }); }
        media = media * 0.97 + f.media * 0.03; }
      ch.postMessage({ tipo: 'fila', r: cab, L, A });
    }
    // lo que pasa por el peine es lo que suena
    const mc = meta[((filaEn(CAC, rotDe(t)) % NROW) + NROW) % NROW]; if (motor && mc) motor.setDato(mc);
    while (cambios.length) { cambios.shift(); D.cambio(); if (motor) motor.cambio(actx.currentTime + 0.05); }
    const plan = D.decide(t);
    if (plan !== planPrev) { planPrev = plan; if (plan.onda != null) { ev.onda = plan.onda; if (motor) motor.onda(actx.currentTime + 0.05); } ch.postMessage({ tipo: 'plan', plan, T0, ev }); }
    if (salidaAbierta && now - tPinta < 66) return;
    tPinta = now;
    E.frame(t, camDe(plan, t), estadoEscena(plan, t, ev));
  }
  requestAnimationFrame(bucle);
  window.__static = { E, D, DT, ahora };
}

export async function salida() {
  const dims = () => [Math.round(innerWidth * Math.min(2, devicePixelRatio || 1)), Math.round(innerHeight * Math.min(2, devicePixelRatio || 1))];
  let [W, H] = dims(), T0 = null, plan = null, ev = { onda: null, rayo: null }, listo = false;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() });
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'estado' && !listo) { listo = true; T0 = m.T0; for (const [r, l, a] of m.filas) E.fila(r, l, a); if ($('testigo')) $('testigo').textContent = m.linea || ''; }
    if (!listo) return;
    if (m.tipo === 'fila') E.fila(m.r, m.L, m.A);
    if (m.tipo === 'linea' && $('testigo')) $('testigo').textContent = m.L;
    if (m.tipo === 'plan') { plan = m.plan; ev = m.ev || ev; }
    if (m.tipo === 'ev') ev = m.ev;
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola' }); setInterval(() => { if (!listo) ch.postMessage({ tipo: 'hola' }); }, 2000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle() { requestAnimationFrame(bucle); if (T0 == null || !plan) return; const t = Date.now() / 1000 - T0;
    if (!visto) { visto = true; $('carga').style.display = 'none'; } E.frame(t, camDe(plan, t), estadoEscena(plan, t, ev)); }
  requestAnimationFrame(bucle);
}
