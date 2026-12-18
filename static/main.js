// VØID_LOOM · STATIC FLOOR — NOISE FLOOR · consola y salida.
// CONSOLA: escucha un receptor KiwiSDR (o la última captura real en la web), escribe cada fila del aire en la sala,
//          el director decide el estado (LÍNEA / EXTRACCIÓN) y el plano, el motor toca y la vista previa se dibuja.
// SALIDA:  recibe de la consola las filas, la onda y el plan, y levanta la misma sala a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearEscena, NB } from './escena.js';
import { crearDirector, camara, NOMBRE } from './director.js';
import { crearDatos, crearDominante } from './datos.js';
import { Motor, BPM, BAR } from './motor.js';
const ch = new BroadcastChannel('voidloom-static'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('static-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const hm = (d) => { const p = (x) => String(x).padStart(2, '0'); return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
const lugar = (st) => String((st.receptor && (st.receptor.loc || st.receptor.name)) || '').toUpperCase().slice(0, 40);
const coord = (st) => { const r = st.receptor || {}; if (!(isFinite(r.lat) && isFinite(r.lon))) return '';
  return `${Math.abs(r.lat).toFixed(2)}${r.lat < 0 ? 'S' : 'N'} ${Math.abs(r.lon).toFixed(2)}${r.lon < 0 ? 'W' : 'E'}`; };
function linea(st, dom, estado) {
  if (!st || !st.receptor) return 'TUNING …';
  const hace = st.t_utc ? Math.max(0, Math.round((Date.now() - new Date(st.t_utc)) / 60000)) : 0;
  const edad = hace < 1 ? 'JUST NOW' : hace < 60 ? `${hace} MIN AGO` : `${Math.floor(hace / 60)} H ${hace % 60} MIN AGO`;
  const cuando = st.modo === 'GRABADO' ? (st.muestra ? `RECORDED ${hm(new Date(st.t_utc))} UTC · 12 DEC 2026` : `RECORDED ${hm(new Date(st.t_utc))} UTC · ${edad}`) : `LIVE ${hm(new Date())} UTC`;
  if (estado === 'ANTICIPA' && dom) return `TUNING IN  ·  ${dom.mhz.toFixed(3)} MHz  ·  ${lugar(st)}  ·  ${cuando}`;
  if (estado === 'EXTRACCION' && dom) return `ONE VOICE  ·  ${dom.mhz.toFixed(3)} MHz  ·  +${Math.round(dom.db)} dB  ·  ${lugar(st)}  ·  ${coord(st)}  ·  ${cuando}`;
  return `THE WHOLE AIR  ·  0–30 MHz  ·  ${lugar(st)}  ·  ${cuando}`;
}
const PERSONA = !Q.has('sin-persona'), PP = [-1.85, 0, 7.2];
// el tramo con más habla (modulación de sílabas) entre lo grabado; no repite el anterior
let tramoPrev = -1;
function mejorTramo(x, sr, dur) {
  const L = Math.floor(dur * sr); if (x.length <= L) return x;
  const w = Math.floor(sr * 0.02), env = []; for (let i = 0; i + w <= x.length; i += w) { let a = 0; for (let j = 0; j < w; j++) a += Math.abs(x[i + j]); env.push(a / w); }
  const nW = Math.floor(L / w), cand = [];
  for (let s0 = 0; s0 + nW <= env.length; s0 += 25) { let m = 0; for (let k = 0; k < nW; k++) m += env[s0 + k]; m /= nW; let v = 0, d = 0;
    for (let k = 1; k < nW; k++) { v += (env[s0 + k] - m) ** 2; d += Math.abs(env[s0 + k] - env[s0 + k - 1]); }
    cand.push({ s0, sc: (Math.sqrt(v / nW) / (m + 1e-9)) * (d / nW / (m + 1e-9)) }); }
  cand.sort((a, b) => b.sc - a.sc); const top = cand.filter((c) => Math.abs(c.s0 - tramoPrev) > nW / 2).slice(0, 3); const c = top[Math.floor(Math.random() * top.length)] || cand[0];
  tramoPrev = c.s0; return x.subarray(c.s0 * w, c.s0 * w + L);
}
const CONPERSONA = new Set(['SALA', 'SUELO', 'CENIT']);
function estadoEscena(D, t, dom, plan) { return { ext: D.ext(t), ant: D.ant ? D.ant(t) : 0, dom: dom ? dom.u : 0.39, persona: PERSONA && plan && CONPERSONA.has(plan.tipo), pp: PP }; }
const PLANO = (Q.get('plano') || '').toUpperCase();
function camDe(plan, t, dom) { return camara(PLANO || plan.tipo, t - plan.t0, plan.dur, plan.s, dom ? dom.u : 0.4); }

export async function consola() {
  const INST = Q.has('instalacion');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.5, 0.75, 0.95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[STATIC_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;
  // 01 · la sala
  paso(0, 'LEVANTANDO LA SALA', 'GPU …'); await new Promise((r) => setTimeout(r, 50));
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' });
  li(0).querySelector('.d').textContent = 'VISTA PREVIA · BAJA';
  const D = crearDirector({ seed: Date.now() & 0xffff, primera: Q.has('extraer') ? 8 : 10 });
  const DOM = crearDominante(64);
  let motor = null, actx = null, st = null, dom = null, cambio = false;
  const recientes = [];                    // últimas filas (para la salida)
  let actPrev = 0;
  // 02 · el receptor
  paso(1, 'BUSCANDO EL AIRE', location.protocol === 'static:' ? 'KIWISDR · EN DIRECTO' : 'ÚLTIMA CAPTURA REAL');
  const DT = crearDatos({
    alFila: ({ e, media }) => { E.fila(e); DOM.añade(e); recientes.push(e); if (recientes.length > 512) recientes.shift();
      let act = 0; for (let i = 68; i < NB; i++) if (e[i] > 56) act++; const nuevos = Math.max(0, act - actPrev); actPrev = act;
      if (motor) { motor.setDato({ dens: Math.min(1, act / 140), nuevos }); motor.setFila(e); }
      ch.postMessage({ tipo: 'fila', e }); },
    alEstado: (s, x) => { st = s; if (x && x.cambio) cambio = true; } });
  await new Promise((r) => { const k = setInterval(() => { if (st && (st.filas > 0 || st.error)) { clearInterval(k); r(); } }, 200); setTimeout(() => { clearInterval(k); r(); }, 15000); });
  li(1).querySelector('.d').textContent = !st ? 'SIN SEÑAL' : st.modo === 'VIVO' ? (st.vivo ? 'EN VIVO · ' + lugar(st).slice(0, 22) : 'SIN SEÑAL') : 'GRABADO · ' + lugar(st).slice(0, 22);
  if (!st || (st.modo === 'VIVO' && !st.vivo)) li(1).className = 'err';
  // 03 · la línea
  paso(2, 'TENDIENDO LA LÍNEA', NB + ' FRECUENCIAS · 0–30 MHz');
  // 04 · la voz
  paso(3, 'BUSCANDO LA VOZ', '…'); dom = DOM.get();
  li(3).querySelector('.d').textContent = dom && dom.bin > 0 ? dom.mhz.toFixed(3) + ' MHz' : '—';
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 400)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);

  // reloj común: ahora() ↔ reloj de audio
  const aAc = (t) => (actx ? actx.currentTime + (t - ahora()) : t), deAc = (ta) => ahora() + (ta - actx.currentTime);
  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'CARGANDO EL BANCO …';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value);
    const base = location.protocol === 'static:' ? './bank/' : '../daemon/bank/';
    await motor.cargar(base, (n, N) => { $('arrancar').textContent = `CARGANDO EL BANCO ${n}/${N}`; });
    $('arrancar').textContent = 'EN MARCHA'; motor.arranca(actx.currentTime + 0.25); $('e-son').textContent = 'EN MARCHA';
    setInterval(() => motor.programa(actx.currentTime + 0.6), 100);
    // si el sonido arranca con una extracción ya armada, también suena su voz
    if (D.armado && D.proxima != null && D.proxima - ahora() > 0.3) motor.extraccion(aAc(D.proxima), 4, vozPara());
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'static-salida');
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('static-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let salidaAbierta = false;
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') {
    ch.postMessage({ tipo: 'estado', T0, filas: recientes, linea: $('testigo').textContent, dom });
    ch.postMessage({ tipo: 'plan', plan: D.plan, ex: D.ex, T0 }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  setInterval(() => {
    const s = DT.st;
    $('e-fuente').textContent = s.modo === 'GRABADO' ? (s.muestra ? 'MUESTRA REAL GUARDADA' : 'CAPTURA REAL · ' + (s.t_utc ? hm(new Date(s.t_utc)) + ' UTC' : '…')) : s.vivo ? 'KIWISDR · EN VIVO' : 'SIN SEÑAL · ' + (s.error || '');
    $('e-fuente').className = s.modo === 'VIVO' && !s.vivo ? 'rojo' : 'vivo';
    $('e-rx').textContent = s.receptor ? String(s.receptor.name || '').toUpperCase().slice(0, 40) : '—';
    $('e-loc').textContent = lugar(s) || '—';
    $('e-filas').textContent = s.filas; $('e-camb').textContent = s.cambios;
    $('e-dom').textContent = dom && dom.bin > 0 ? `${dom.mhz.toFixed(3)} MHz · +${Math.round(dom.db)} dB` : '—';
    $('e-est').textContent = D.estado === 'EXTRACCION' ? 'EXTRACCIÓN · UNA VOZ' : D.armado ? 'SINTONIZANDO LA VOZ' : 'LÍNEA · TODO EL AIRE';
    if (D.plan) $('e-plano').textContent = NOMBRE[D.plan.tipo];
    $('e-c').textContent = D.estado === 'EXTRACCION' ? 'AHORA' : D.proxima ? Math.max(0, Math.round(D.proxima - ahora())) + ' S' : '—';
    $('e-bpm').textContent = BPM + ' BPM';
    const L = linea(s, dom, D.estado === 'LINEA' && D.armado ? 'ANTICIPA' : D.estado); $('testigo').textContent = L; ch.postMessage({ tipo: 'linea', L });
  }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0, armado = false, sint = false, ultOnda = 0;
  const vozPara = () => { const A = DT.audio; if (A.n < A.sr) return null; const dur = 4 * BAR + 0.9;
    return { x: mejorTramo(A.todo || DT.ventana(16), A.sr, dur), sr: A.sr }; };
  const vozDe = () => { const s = DT.st; if (s.modo === 'GRABADO' && s.audioKhz) { const b = Math.round((s.audioKhz / 1000 / 30) * NB - 0.5); const g = DOM.get();
      return { bin: b, u: (b + 0.5) / NB, mhz: s.audioKhz / 1000, db: g.bin === b ? g.db : g.db * 0.8 }; } return DOM.get(); };
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    if (cambio) { cambio = false; D.pronto(t); }
    // antes de cada extracción: se elige la voz, se sintoniza (app), se ata al compás y empieza la anticipación (6 s)
    if (D.estado === 'LINEA' && D.proxima != null) {
      const falta = D.proxima - t;
      if (falta < 12 && !sint) { sint = true; dom = vozDe(); if (dom.bin > 0) DT.sintonizar(dom.mhz * 1000); }
      if (falta < 6.6 && !armado) { armado = true; dom = vozDe();
        let t0 = t + 6; if (motor) { const ta = motor.compasTras(aAc(t + 6)); t0 = deAc(ta);
          motor.extraccion(ta, 4, vozPara()); }
        E.texto(`${(dom.mhz * 1000).toFixed(1)}kHz +${Math.round(dom.db)}dB ${coord(DT.st)} `);
        D.arma(t0); ch.postMessage({ tipo: 'arma', t0, dom }); }
    } else if (D.estado === 'EXTRACCION') { armado = false; sint = false; }
    const plan = D.decide(t, BAR);
    if (plan !== planPrev) { planPrev = plan; ch.postMessage({ tipo: 'plan', plan, ex: D.ex, T0, dom }); }
    // la voz en el muro: su último segundo, siempre en movimiento
    const ext = D.ext(t);
    if (ext > 0 && now - ultOnda > 70 && DT.audio.n > DT.audio.sr * 0.5) { ultOnda = now; let w;
      const V = motor && motor.voz, ex = D.ex;
      if (V && ex) { const p = Math.floor((V.off + Math.max(0, t - ex.t0)) * V.sr), L = V.sr, a = Math.max(0, Math.min(V.x.length - L, p - (L >> 1))); w = V.x.subarray(a, a + L); }
      else w = DT.ventana(1);
      E.onda(w);
      if (salidaAbierta) { const d = new Float32Array(4096); for (let i = 0; i < 4096; i++) d[i] = w[Math.floor((i * w.length) / 4096)]; ch.postMessage({ tipo: 'onda', w: d }); } }
    if (salidaAbierta && now - tPinta < 66) return;
    tPinta = now;
    E.frame(t, camDe(plan, t, dom), estadoEscena(D, t, dom, plan));
  }
  requestAnimationFrame(bucle);
  window.__static = { E, D, DT, ahora };
}

export async function salida() {
  soySalida('static-salida');
  // ritmo: tope de ~2,1 Mpx, resolución adaptable en los cortes y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  let kPlan = null; const R = crearRitmo({ alCambiar: (w, h) => { W = w; H = h; E.resize(w, h); } }), dims = () => R.dims();
  const corte = (p) => { const k = p && p.t0; if (k !== kPlan) { kPlan = k; R.alCorte(); } };
  let [W, H] = dims(), T0 = null, plan = null, ex = null, dom = null, listo = false, tA = null;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() });
  const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  const D = { ant: (t) => (tA != null && (!ex || ex.t0 < tA - 1) && t < tA ? ease(1 - (tA - t) / 6) : 0), ext: (t) => { if (!ex || t < ex.t0) return 0; if (t < ex.t0 + 0.5) return ease((t - ex.t0) / 0.5); if (t < ex.t1) return 1; return Math.max(0, 1 - ease((t - ex.t1) / 0.9)); } };
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'estado' && !listo) { listo = true; T0 = m.T0; dom = m.dom; for (const f of m.filas) E.fila(f); if ($('testigo')) $('testigo').textContent = m.linea || ''; }
    if (!listo) return;
    if (m.tipo === 'fila') E.fila(m.e);
    if (m.tipo === 'onda') E.onda(m.w);
    if (m.tipo === 'linea' && $('testigo')) $('testigo').textContent = m.L;
    if (m.tipo === 'plan') { plan = m.plan; corte(plan); ex = m.ex; if (m.dom) dom = m.dom; }
    if (m.tipo === 'arma') { tA = m.t0; dom = m.dom; }
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola' }); setInterval(() => { if (!listo) ch.postMessage({ tipo: 'hola' }); }, 2000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; if (T0 == null || !plan) return; const t = Date.now() / 1000 - T0;
    if (!visto) { visto = true; $('carga').style.display = 'none'; } E.frame(t, camDe(plan, t, dom), estadoEscena(D, t, dom, plan)); }
  requestAnimationFrame(bucle);
}
