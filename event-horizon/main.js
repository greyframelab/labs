// VØID_LOOM · EVENT HORIZON — consola y salida.
// CONSOLA: escucha internet en directo (seis fuentes abiertas), escribe cada evento en el disco, el director decide el plano,
//          toca el sonido y dibuja la vista previa. SALIDA: recibe de la consola los carriles, el plan y los chorros, y levanta
//          el mismo agujero a pantalla completa en el proyector.
import { crearEscena } from './escena.js';
import { crearEscritor, fase, LLENADO } from './carriles.js';
import { crearDirector, camara, NOMBRE } from './director.js';
import { crearDatos, FUENTES } from './datos.js';
import { MUESTRA } from './muestra.js';
import { crearTrafico } from './trafico.js';
import { Motor, BPM } from './motor.js';
const ch = new BroadcastChannel('voidloom-event-horizon'), $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tamano = (el) => { const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); return [Math.round(r.width * d), Math.round(r.height * d)]; };
const CAL = () => { try { return localStorage.getItem('eh-calidad') || 'ALTA'; } catch (e) { return 'ALTA'; } };
const hhmmss = (d) => d.toISOString().slice(11, 19);
const bitsDe = (hex) => { const b = []; for (const c of String(hex || '').replace(/^0+/, '').padEnd(64, '0').slice(0, 64)) { const v = parseInt(c, 16) || 0; for (let k = 3; k >= 0; k--) b.push((v >> k) & 1); } return b; };
const hbDe = (bits) => { const u = new Uint32Array(8); for (let i = 0; i < 256; i++) if (bits[i]) u[i >> 5] |= 1 << (31 - (i & 31)); return u; };

// el chorro: cuánto arde en el instante u (s desde el impacto)
export function chorro(u) {
  if (u < 0) return 0; const sube = Math.min(1, u / 0.12), cola = 0.4 + 0.6 * Math.exp(-Math.max(0, u - 3) / 6);
  const fin = u < 32 ? 1 : Math.max(0, 1 - (u - 32) / 14); return sube * cola * fin;
}
export const flash = (u) => (u >= 0 && u < 3 ? 1 + 1.4 * Math.exp(-u / 0.22) : 1);

// la capa de sala: lo que el público lee
// el chorro rasga la imagen: pico de corrupción en el impacto que se calma en unos segundos
export function desgarro(gli, u) { return Math.min(1, gli + (u >= 0 && u < 8 ? 0.75 * Math.exp(-u / 1.6) * Math.min(1, u / 0.15) : 0)); }
export function pintaSala(x, W, H, e) {
  const k = Math.min(W / 3840, H / 2160) * (W < H ? 1.6 : 1), m = Math.round(120 * k);
  const F = (w, s) => `${w} ${Math.max(9, Math.round(s * k))}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
  const WHITE = 'rgba(232,228,218,1)', DIM = 'rgba(232,228,218,0.55)', OFF = 'rgba(232,228,218,0.22)', RED = '#ff261e';
  x.textBaseline = 'top';
  x.font = F(600, 58); x.fillStyle = WHITE;
  x.fillText('EVERYTHING FALLING INTO THE VOID', m, m); x.fillText('HAPPENED ONLINE SECONDS AGO', m, m + 78 * k);
  x.font = F(400, 32); x.fillStyle = RED; x.fillText('THE HEAVIEST EVENTS FALL IN RED', m, m + 176 * k);
  x.font = F(300, 30);
  [[1, 2, 3], [4, 5, 6]].forEach((fila, l) => {
    let xx = m; const yy = m + (250 + 44 * l) * k;
    fila.forEach((i, j) => {
      if (j) { x.fillStyle = OFF; x.fillText(' · ', xx, yy); xx += x.measureText(' · ').width; }
      const vivo = e.memoria || e.simulado ? i === 2 || i === 6 : e.vivas[i];
      x.fillStyle = vivo ? DIM : OFF; x.fillText(FUENTES[i], xx, yy); xx += x.measureText(FUENTES[i]).width;
    });
  });
  // en vivo / memoria
  x.font = F(400, 30);
  const t = e.simulado ? 'SIMULATED · RECORDED ' + MUESTRA.fecha : e.memoria ? 'MEMORY · RECORDED ' + MUESTRA.fecha : `LIVE · ${e.utc} UTC · ${mil(e.ritmo)} EVENTS/S`;
  const tx = m + 34 * k, ty = H - m - 26 * k;
  x.fillStyle = e.simulado ? RED : e.memoria ? DIM : RED; x.beginPath(); x.arc(m + 10 * k, ty + 18 * k, 10 * k, 0, 6.2832); x.fill();
  x.fillStyle = e.simulado ? RED : WHITE; x.fillText(t, tx, ty);
  // placa del chorro
  if (e.chorro) {
    const c = e.chorro, cx = W / 2, y = 62 * k, x0 = cx + 46 * k;
    x.strokeStyle = RED; x.lineWidth = Math.max(1, 2 * k); x.beginPath(); x.moveTo(cx + 8 * k, y + 20 * k); x.lineTo(x0 - 10 * k, y + 20 * k); x.stroke();
    x.fillStyle = RED; x.font = F(600, 30);
    x.fillText(c.tipo === 'sismo' ? `RED JET · EARTHQUAKE M${(+c.mag).toFixed(1)}` : 'RED JET · NEW BITCOIN BLOCK', x0, y);
    x.fillStyle = DIM; x.font = F(300, 26);
    if (c.tipo === 'sismo') { x.fillText(String(c.lugar || '').toUpperCase(), x0, y + 40 * k); x.fillText(`USGS ${c.id} · ITS ID TRAVELS UP THE JET AS PULSES`, x0, y + 74 * k); }
    else { x.fillText(`BLOCK ${mil(c.altura)} · ${mil(c.tx)} TX · MINED ${c.hora ? hhmmss(new Date(c.hora * 1000)) : '—'} UTC` + (c.memoria ? ' · RECORDED' : ''), x0, y + 40 * k);
      x.fillText('ITS HASH TRAVELS UP THE JET AS PULSES', x0, y + 74 * k); }
  }
  x.font = F(300, 26); x.fillStyle = DIM; const sg = 'VØID_LOOM · EVENT HORIZON'; x.fillText(sg, W - m - x.measureText(sg).width, H - m - 26 * k);
}

async function fuentes() { try { await Promise.all(['300', '400', '600'].map((w) => document.fonts.load(`${w} 40px "JetBrains Mono"`))); } catch (e) {} }

export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado'), SALA = Q.get('sala') !== '0';
  const t0c = performance.now(), crono = setInterval(() => { $('carga-s').textContent = Math.round((performance.now() - t0c) / 1000) + ' S'; }, 250);
  const li = (i) => $('carga-l').children[i], PESO = [0.25, 0.55, 0.85, 1];
  const paso = (i, txt, det, est = 'act') => { for (let j = 0; j < i; j++) if (!li(j).classList.contains('err')) li(j).className = 'ok'; li(i).className = est; if (det) li(i).querySelector('.d').textContent = det; $('carga-b').style.width = PESO[i] * 100 + '%'; $('carga-t').textContent = txt; };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch (e) { console.error('[MENSAJERO_GPU_FALLO]'); }
  const T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;

  // 01 · el vacío
  paso(0, 'ABRIENDO EL VACÍO', 'GPU …'); await fuentes();
  let [W, H] = tamano($('marco'));
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: 'BAJA' }); E.pintor(pintaSala);
  li(0).querySelector('.d').textContent = 'LENTE · VISTA PREVIA BAJA';
  const D = crearDirector(); if (Q.get('plano')) D.fuerza(Q.get('plano').toUpperCase(), 0);
  const TR = crearTrafico();
  const ESC = crearEscritor({ aplica: (row, pos, b) => { E.escribe(row, pos, b); if (b.length) TR.cae(ahora()); } });   // la vista previa escribe su disco; la salida escribe el suyo con los mismos eventos
  let motor = null, actx = null, est = null, jet = null;

  // 02 · las fuentes
  paso(1, 'ESCUCHANDO INTERNET', SIM ? 'MUESTRA REAL · SIMULADO' : '6 FUENTES …');
  const DT = crearDatos({ simulado: SIM,
    alEvento: (ev) => { ESC.entra(ev); ch.postMessage({ tipo: 'ev', ev }); if (motor && (ev.peso > 0.45 || Math.random() < 0.12)) motor.evento(actx.currentTime + 0.05, ev.fuente, ev.peso || 0); },
    alBloque: (b) => dispara(b),
    alEstado: (s) => { est = s; } });
  await new Promise((r) => setTimeout(r, SIM ? 400 : 9000));
  const vivas = est ? est.fuentes.filter((f) => f.vivo).length : 0;
  li(1).querySelector('.d').textContent = SIM ? 'SIMULADO' : vivas ? `${vivas} DE 6 EN VIVO` : 'SIN SEÑAL · MEMORIA'; if (!SIM && !vivas) li(1).className = 'err';
  // 03 · el disco
  paso(2, 'LLENANDO EL DISCO', `LOS CARRILES CAEN DEPRISA ${LLENADO} S`);
  // 04 · la sala
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono);
  await new Promise((r) => setTimeout(r, 500)); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);

  function dispara(b) {
    const t = ahora() + 1.7, bits = bitsDe(b.hash || (b.id ? [...String(b.id)].map((c) => c.charCodeAt(0).toString(16)).join('') : ''));
    jet = { t0: t, info: b, hb: Array.from(hbDe(bits)) };
    D.chorro(t - 1.7); ch.postMessage({ tipo: 'chorro', jet, T0 });
    if (motor) motor.chorro(actx.currentTime + 1.7, bits.slice(0, 64));
  }
  async function arrancar() {
    $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA';
    actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); await actx.resume();
    motor = new Motor(actx, Date.now() & 0xffffff); motor.volumen(+$('vol').value); motor.arranca(actx.currentTime + 0.25);
    $('e-son').textContent = 'EN MARCHA';
    setInterval(() => { motor.programa(actx.currentTime + 1.5); motor.actividad(Math.min(1, (est ? est.ritmo : 0) / 40), actx.currentTime); }, 300);
    setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000);
  }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  $('salida').onclick = () => window.open('salida.html' + (SALA ? '' : '?sala=0'), 'eh-salida', 'popup');
  $('chorro').onclick = () => dispara({ ...MUESTRA.bloque, tipo: 'bloque', memoria: true });
  $('cal').value = CAL(); $('cal').onchange = () => { try { localStorage.setItem('eh-calidad', $('cal').value); } catch (e) {} ch.postMessage({ tipo: 'calidad' }); };
  let salidaAbierta = false;
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { ch.postMessage({ tipo: 'todo', carriles: E.carriles(), T0, plan: D.plan, jet }); salidaAbierta = true; $('e-sal').textContent = 'ABIERTA'; } };
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') document.documentElement.requestFullscreen?.(); });
  addEventListener('resize', () => { [W, H] = tamano($('marco')); E.resize(W, H); });

  const estadoSala = () => {
    const vivas = est ? est.fuentes.map((f) => f.vivo) : []; const u = jet ? ahora() - jet.t0 : -1;
    return { vivas, memoria: !!(est && est.memoria), simulado: SIM, ritmo: est ? est.ritmo : 0, utc: hhmmss(new Date()), chorro: jet && u > -1.7 && u < 40 ? jet.info : null };
  };
  setInterval(() => {
    const s = estadoSala(); if (SALA) E.sala(s); ch.postMessage({ tipo: 'sala', s });
    if (est) { $('e-ritmo').textContent = est.ritmo.toFixed(1) + ' /S'; $('e-total').textContent = mil(est.total);
      FUENTES.slice(1).forEach((n, i) => { const f = est.fuentes[i + 1], el = $('f' + (i + 1)); el.textContent = f.vivo ? 'EN VIVO · ' + mil(f.n) : est.memoria ? 'MEMORIA' : 'SIN SEÑAL'; el.className = f.vivo ? 'vivo' : est.memoria ? 'mem' : 'rojo'; }); }
    $('e-esc').textContent = mil(ESC.escritos) + ' · RECORTADOS ' + mil(ESC.recortados);
    const p = D.plan; if (p) { $('e-plano').textContent = NOMBRE[p.tipo]; $('e-c').textContent = Math.max(0, Math.round(p.t0 + p.dur - ahora())) + ' S'; }
    $('e-jet').textContent = jet ? (jet.info.tipo === 'sismo' ? 'SISMO M' + jet.info.mag : 'BLOQUE ' + mil(jet.info.altura)) + ' · HACE ' + Math.max(0, Math.round(ahora() - jet.t0)) + ' S' : '—';
  }, 1000);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1500); }

  let planPrev = null, tPinta = 0;
  // el cerebro (escritor y director) late también con un temporizador: si la consola queda tapada u oculta, el navegador
  // para su requestAnimationFrame, pero la salida sigue recibiendo los eventos y los cambios de plano
  function tick() { const t = ahora(); ESC.paso(t); const plan = D.decide(t); if (plan !== planPrev) { planPrev = plan; ch.postMessage({ tipo: 'plan', plan, T0 }); } return plan; }
  setInterval(tick, 100);
  function bucle(now) {
    requestAnimationFrame(bucle); const t = ahora();
    const plan = tick();
    if (salidaAbierta && now - tPinta < 250) return; tPinta = now;   // con la salida abierta, la vista previa va a 4 fps: la GPU es para la sala
    const u = jet ? t - jet.t0 : -1;
    E.frame(t, camara(plan.tipo, t - plan.t0, plan.s, W / H), { phi: fase(t), jet: jet ? chorro(u) : 0, jt: Math.max(0, u), hb: jet ? Uint32Array.from(jet.hb) : undefined, expo: jet ? flash(u) : 1, seco: !!plan.golpe, texto: SALA, gli: desgarro(TR.estado(t).gli, u) });
  }
  requestAnimationFrame(bucle);
  setInterval(() => { const p = D.plan; if (p) ch.postMessage({ tipo: 'plan', plan: p, T0 }); }, 1000);
  window.__eh = { E, D, DT, ESC, ahora, dispara };
}

export async function salida() {
  const SALA = Q.get('sala') !== '0';
  const dims = () => [Math.round(innerWidth * Math.min(2, devicePixelRatio || 1)), Math.round(innerHeight * Math.min(2, devicePixelRatio || 1))];
  await fuentes();
  let [W, H] = dims(), T0 = null, plan = null, jet = null;
  const E = crearEscena({ canvas: $('o'), w: W, h: H, calidad: CAL() }); E.pintor(pintaSala); const TR = crearTrafico();
  // la salida escribe su propio disco con los eventos que le pasa la consola, y lleva un director de reserva:
  // si la consola deja de mandar planos (pestaña oculta, ventana tapada), la salida sigue sola sin congelarse
  const ESC = crearEscritor({ aplica: (row, pos, b) => { E.escribe(row, pos, b); if (b.length && T0 != null) TR.cae(Date.now() / 1000 - T0); } });
  const D = crearDirector(); let tPlan = -1e9;
  ch.onmessage = (e) => { const m = e.data || {};
    if (m.tipo === 'ev') ESC.entra(m.ev);
    if (m.tipo === 'todo') { T0 = m.T0; if (m.carriles) E.cargaCarriles(m.carriles); if (m.plan) plan = m.plan; jet = m.jet; }
    if (m.tipo === 'plan') { plan = m.plan; tPlan = performance.now(); if (T0 == null) T0 = m.T0; }
    if (m.tipo === 'chorro') { jet = m.jet; if (T0 == null) T0 = m.T0; D.chorro(jet.t0 - 1.7); }
    if (m.tipo === 'sala' && SALA) E.sala(m.s);
    if (m.tipo === 'calidad') location.reload(); };
  ch.postMessage({ tipo: 'hola' }); setInterval(() => { if (T0 == null) ch.postMessage({ tipo: 'hola' }); }, 2000);
  addEventListener('resize', () => { [W, H] = dims(); E.resize(W, H); }); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  let visto = false; const desfase = (Date.now() - performance.timeOrigin - performance.now()) / 1000;
  function bucle(now) { requestAnimationFrame(bucle); if (T0 == null || !plan) return;
    const t = (performance.timeOrigin + now) / 1000 - T0 + desfase;   // el reloj del refresco de pantalla, no el del sistema: el giro va a pasos iguales
    ESC.paso(t); const pr = D.decide(t); if (performance.now() - tPlan > 2500) plan = pr;
    if (!visto) { visto = true; $('carga').style.display = 'none'; }
    const u = jet ? t - jet.t0 : -1;
    E.frame(t, camara(plan.tipo, t - plan.t0, plan.s, W / H), { phi: fase(t), jet: jet ? chorro(u) : 0, jt: Math.max(0, u), hb: jet ? Uint32Array.from(jet.hb) : undefined, expo: jet ? flash(u) : 1, seco: !!plan.golpe, texto: SALA, gli: desgarro(TR.estado(t).gli, u) }); }
  requestAnimationFrame(bucle);
}
export { BPM };
