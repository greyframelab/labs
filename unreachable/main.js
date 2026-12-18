// VØID_LOOM · UNREACHABLE — consola y salida.
// CONSOLA: escucha el rumor (RIS Live + IODA), decide el plan, toca el sonido y dibuja la vista previa.
// SALIDA: recibe de la consola los eventos (con el instante exacto en que suenan) y el plan, y dibuja lo mismo a pantalla completa.
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
import { crearLuz as crearLienzo, corteDe } from './luz.js';
import { crearDirector, crearPlanificador } from './director.js';
import { crearDatos } from './datos.js';
import { Motor } from './motor.js';
import { CASILLA } from './reloj.js';
const ch = new BroadcastChannel('voidloom-unreachable'), $ = (id) => document.getElementById(id);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const NOMBRE = { APERTURA: 'APERTURA', RESPIRACION: 'RESPIRACIÓN', DESGARRO: 'DESGARRO', SILENCIO: 'SILENCIO', BALANCE: 'BALANCE' };

// una cola de eventos con su instante (segundos de época): la herida se abre cuando suena su hueco
function crearCola(L) { const q = [];
  return { pon: (e) => q.push(e), aplica(t) { q.sort((a, b) => a.t - b.t); let n = 0; while (q.length && q[0].t <= t && n < 4000) { const e = q.shift(); L.evento(e.tipo, e.rects, undefined, e.x || {}); n++; } if (q.length > 20000) q.splice(0, q.length - 20000); } }; }

export async function consola() {
  const INST = new URLSearchParams(location.search).has('instalacion');
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [.2, .45, .7, .95];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }   // la app prueba otro modo gráfico
  // 01 · el cuadro (memoria del espacio de direcciones)
  paso(0, 'LEYENDO EL CUADRO', 'MEMORIA …');
  const [paises, redes] = await Promise.all([fetch('memoria/paises.json').then(r => r.json()), fetch('memoria/redes.json').then(r => r.json())]);
  let [W, H] = tamano($('marco'));
  const L = await crearLienzo({ canvas: $('g'), w: W, h: H }); li(0).querySelector('.d').textContent = mil(Object.keys(redes).length) + ' REDES';
  // 02 · el rumor
  paso(1, 'ESCUCHANDO EL RUMOR', 'RIS LIVE …');
  let motor = null, ctx = null, aCtx = null, lote = [];
  const cola = crearCola(L); let P = null;
  const D = crearDatos({ alEvento: (e) => {
      P && P.nota(e); const x = (e.rects[0][0] + e.rects[0][2] / 2) / 2048, y = (e.rects[0][1] + e.rects[0][3] / 2) / 2048, ahora = Date.now() / 1000;
      let t = ahora, xx = null; if (e.tipo === 'R') { const c = corteDe(e.prefijo, e.rects); xx = { alto: c.alto, grande: c.grande, prefijo: e.prefijo, hora: new Date().toISOString().slice(11, 19) + ' UTC', nombre: e.red ? (redes[e.red] || 'AS' + e.red) : null };
        t = motor ? motor.retirada(aCtx(ahora), x, y, c.grande) : Math.ceil((ahora + .15) / CASILLA) * CASILLA; }
      else if (motor) motor.anuncio(e.prefijo);
      const ev = { t, tipo: e.tipo, rects: e.rects, x: xx }; cola.pon(ev); if (lote.length < 3000) lote.push(ev); },
    alEstado: (s) => { $('e-flujo').textContent = s.vivo ? 'EN VIVO' : 'SIN SEÑAL'; $('e-flujo').className = s.vivo ? 'vivo' : 'mem'; } });
  P = crearPlanificador({ paises, redes, datos: D });
  const vivo = await new Promise((r) => { const k = setInterval(() => { if (D.vivo) { clearInterval(k); r(true); } }, 200); setTimeout(() => { clearInterval(k); r(false); }, 9000); });
  li(1).querySelector('.d').textContent = vivo ? 'EN VIVO · RIPE NCC' : 'SIN SEÑAL · REINTENTA SOLO'; if (!vivo) li(1).className = 'err';
  $('e-flujo').textContent = vivo ? 'EN VIVO' : 'SIN SEÑAL'; $('e-flujo').className = vivo ? 'vivo' : 'mem';
  // 03 · los apagones
  paso(2, 'BUSCANDO APAGONES', 'IODA …'); await new Promise(r => setTimeout(r, 2500));
  li(2).querySelector('.d').textContent = D.apagones.length ? D.apagones.length + ' PAÍS(ES) CAÍDO(S)' : 'NINGUNO AHORA';
  // 04 · la sala: primer frame (compila los shaders) y fuera la pantalla
  paso(3, 'PREPARANDO LA SALA', 'HILO · LUZ · CENIZA …'); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  const DIR = crearDirector({ L, lienzo: $('o'), w: W, h: H }); L.avanza(1 / 60); DIR.frame(Date.now(), P.decide(Date.now()));
  li(3).className = 'ok'; $('carga-b').style.width = '100%'; $('carga-t').textContent = 'LISTO'; clearInterval(crono);
  await new Promise(r => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => $('carga').style.display = 'none', 1000);

  // sonido
  let aperturaHecha = null, silencioHecho = 0;
  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await ctx.resume();
    motor = new Motor(ctx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); const t0 = ctx.currentTime + .2; motor.arranca(t0, Date.now() / 1000 + .2);
    aCtx = (ep) => ctx.currentTime + (ep - Date.now() / 1000); $('e-son').textContent = 'EN MARCHA';
    setInterval(() => { const r = D.ritmo(5); motor.programa(ctx.currentTime + 1, r);
      const p = P.plan; if (p && p.tipo === 'SILENCIO' && silencioHecho !== p.t0) { silencioHecho = p.t0; motor.silencio(aCtx(p.t0 / 1000 + 1)); }
      if (p && p.tipo === 'APERTURA' && aperturaHecha !== p.t0) { aperturaHecha = p.t0; const tI = aCtx(p.t0 / 1000 + 24); if (tI > ctx.currentTime + .5) motor.apertura(Math.max(ctx.currentTime + .1, aCtx(p.t0 / 1000 + 15)), tI); } }, 250);
    setInterval(() => { if (ctx.state !== 'running') ctx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => abreSalida('salida.html', 'unreachable-salida');
  let salidaAbierta = false; ch.onmessage = (e) => { if ((e.data || {}).tipo === 'hola') { salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  setInterval(() => { if (lote.length) { ch.postMessage({ tipo: 'ev', lista: lote }); lote = []; } ch.postMessage({ tipo: 'plan', plan: P.plan }); }, 100);
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); DIR.resize(W, H); });
  setInterval(() => { const r = D.ritmo(5), h = D.hora(); $('e-a').textContent = r.A.toFixed(0); $('e-r').textContent = r.R.toFixed(1);
    $('e-h').textContent = mil(h.R) + ' R · ' + mil(h.A) + ' A'; $('e-p').textContent = D.apagones.length ? D.apagones.map(a => a.cc).join(' · ') : '—'; $('e-p').className = D.apagones.length ? 'rojo' : '';
    const p = P.plan; if (p) { $('e-m').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round((p.t1 - Date.now()) / 1000)) + ' S'; } }, 500);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let tPrev = performance.now(), tPlan = 0, tPinta = 0;
  function bucle(now) { requestAnimationFrame(bucle); const t = Date.now();
    if (t - tPlan > 250) { tPlan = t; P.decide(t); }
    cola.aplica(t / 1000);
    if (salidaAbierta && now - tPinta < 66) return; tPinta = now;          // con la salida abierta, la vista previa va a 15 fps
    L.avanza(Math.min(.25, (now - tPrev) / 1000)); tPrev = now; DIR.frame(t, P.plan); }
  requestAnimationFrame(bucle);
}

export async function salida() {
  soySalida('unreachable-salida');
  // ritmo: tope de ~2,1 Mpx, resolución adaptable en los cortes y 30 fps exactos si la gráfica no llega (ritmo-gpu.js)
  let kPlan = null; const R = crearRitmo({ alCambiar: (w, h) => { W = w; H = h; DIR.resize(w, h); } }), dims = () => R.dims();
  let [W, H] = dims(); const L = await crearLienzo({ canvas: $('g'), w: W, h: H }), DIR = crearDirector({ L, lienzo: $('o'), w: W, h: H, directo: true }), cola = crearCola(L);
  $('g').style.cssText = 'display:block;width:100%;height:100%'; $('o').style.display = 'none';   // se ve el lienzo WebGL directamente
  let plan = null; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'ev') m.lista.forEach(cola.pon); if (m.tipo === 'plan') { plan = m.plan; if (plan && plan.t0 !== kPlan) { kPlan = plan.t0; R.alCorte(); } } };
  ch.postMessage({ tipo: 'hola' }); setInterval(() => ch.postMessage({ tipo: 'hola' }), 5000);
  addEventListener('resize', () => { [W, H] = dims(); DIR.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let tPrev = performance.now(), visto = false;
  function bucle(now) { requestAnimationFrame(bucle); if (!R.paso(now)) return; const t = Date.now(); cola.aplica(t / 1000); L.avanza(Math.min(.25, (now - tPrev) / 1000)); tPrev = now;
    if (plan) { if (!visto) { visto = true; $('carga').style.display = 'none'; } DIR.frame(t, plan); } }
  requestAnimationFrame(bucle);
}
