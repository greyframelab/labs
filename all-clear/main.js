// VØID_LOOM · ALL CLEAR — consola y salida.
// CONSOLA: lee las alertas, el director decide el plano, suena la pieza y se ve una vista previa. SALIDA: la misma imagen, a pantalla completa, en su proceso.
import { crearCuerpo } from './cuerpo.js';
import { crearDirector, estado, nuevaMem, NOMBRE, BAR, vueltas } from './director.js';
import { crearDatos, APP } from './datos.js';
import { REG, N } from './regiones.js';
import { Motor } from './motor.js';
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
const ch = new BroadcastChannel('voidloom-all-clear'), $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), SALA = Q.get('sala') !== '0', TZ = 'Europe/Kiev';
const hm = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d), dia = (d) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }).format(d).toUpperCase();
const largo = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return m >= 2880 ? `${Math.floor(m / 1440).toLocaleString('en')} DAYS` : m >= 60 ? `${Math.floor(m / 60)} H ${m % 60} MIN` : m < 1 ? 'LESS THAN A MINUTE' : `${m} MIN`; };
// texto de sala: un nombre o una cuenta, y una línea. Nada más
export function sala(el) {
  el.innerHTML = '<p class="g"></p><p class="s"></p><p class="dato"></p>'; const [g, s, d] = el.children; let k0 = '';
  return { plan(p, n, t, hoy) { const u = t - p.t0; let a = '', b = '';
      if (p.tipo === 'ANCHO') { a = `${n} OF ${N}`; b = 'REGIONS OF UKRAINE UNDER AIR-RAID ALERT NOW'; }
      else if (p.tipo === 'SALTA') { a = REG[p.i].n; b = p.desde ? `ALERT SINCE ${hm(p.desde)}` : 'ALERT NOW'; }
      else if (p.tipo === 'CERCA') { a = REG[p.i].n; b = !p.desde ? 'UNDER ALERT' : hoy - p.desde > 2 * 864e5 ? `ALERT SINCE ${dia(p.desde)}` : `ALERT SINCE ${hm(p.desde)} · ${largo(hoy - p.desde)}`; }
      else if (p.tipo === 'CALLA') { a = REG[p.i].n; b = p.antes ? `SILENT AFTER ${largo(p.hora - p.antes)}` : 'SILENT'; }
      else if (p.tipo === 'CLEAR' && u > 4) { a = 'ALL CLEAR'; b = `${N} REGIONS IN SILENCE`; }
      const k = a + b; if (k !== k0) { k0 = k; g.textContent = a; s.textContent = b; } },
    dato(x) { const h = x.hora ? hm(x.hora) : ''; const T = { VIVO: `LIVE · ${h} KYIV`, LECTURA: `READ AT ${h} KYIV`, ANTIGUA: `LAST READING ${h} KYIV`, 'SIN SEÑAL': `NO SIGNAL · LAST READING ${h} KYIV`, MEMORIA: 'MEMORY · NIGHT OF 22 DEC 2026', ENSAYO: 'REHEARSAL' }[x.modo] || ''; if (d.textContent !== T) d.textContent = T; d.className = 'dato ' + (x.modo === 'VIVO' || x.modo === 'LECTURA' ? 'vivo' : ''); } };
}
export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado'), T0 = Date.now() / 1000, ahora = () => Date.now() / 1000 - T0;
  const li = (i) => $('carga-l').children[i], paso = (i, txt, det) => { for (let j = 0; j < i; j++) li(j).className = 'ok'; li(i).className = 'act'; if (det) li(i).lastElementChild.textContent = det; $('carga-b').style.width = (i + 1) * 25 + '%'; $('carga-t').textContent = txt; };
  const crono = setInterval(() => { $('carga-s').textContent = Math.round(ahora()) + ' S'; }, 250), tam = () => { const r = $('marco').getBoundingClientRect(), k = Math.min(Math.min(2, devicePixelRatio || 1), 1000 / Math.max(1, r.width, r.height)); return [Math.round(r.width * k), Math.round(r.height * k)]; };
  paso(0, 'SE LEVANTA EL CUERPO', N + ' BOCINAS'); let E; try { const [w, h] = tam(); E = crearCuerpo({ canvas: $('o'), w, h, ss: 1, fk: 4 }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); $('carga-t').textContent = /WebGL2/.test(e.message) ? 'SIN WEBGL2' : 'ERROR AL CARGAR'; const x = document.createElement('div'); x.className = 'nota'; x.textContent = String(e.message || e).slice(0, 300); $('carga-t').parentNode.after(x); return; }
  let motor = null, actx = null, prev = null, est = null, ensayo = 0, quieto = 0; const TX = SALA ? sala($('sala')) : null;
  const todo = () => ({ tipo: 'todo', T0, mem: D.mem, plan: D.plan, prev, s: info1(), k: +$('txt').value, off: motor ? motor.base - (actx.currentTime - ahora()) : null });
  const info1 = () => ({ modo: Date.now() < ensayo ? 'ENSAYO' : est ? est.modo : '', hora: est ? est.hora : 0, mem: !!est && est.modo === 'MEMORIA' }), hoy = () => (est && est.modo === 'MEMORIA' ? est.hora + 40e3 : Date.now());
  const D = crearDirector({ alPlan: (p) => { if (motor) motor.plan(p, D.mem, ahora()); } }); let pAnt = null;
  paso(1, 'LEYENDO LAS ALERTAS', SIM ? 'MEMORIA' : '…');
  const DT = crearDatos({ simulado: SIM, alEstado: (s) => { est = s; if (Date.now() > quieto && s.r) { D.dato(s.r, ahora(), s.modo === 'MEMORIA' && !D.plan); } } });
  await DT.listo; li(1).lastElementChild.textContent = { VIVO: 'EN VIVO', LECTURA: 'HACE ' + Math.max(1, Math.round((Date.now() - DT.hora) / 60000)) + ' MIN' }[DT.modo] || DT.modo;
  paso(2, 'ARRANCAN LOS ROTORES', N + ' SIRENAS'); actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }); const M = new Motor(actx); let sonOK = true; await M.carga().catch((e) => { sonOK = false; console.error(e); li(2).lastElementChild.textContent = 'ERROR'; });
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  function arrancar() { if (motor || !sonOK) return; $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; actx.resume(); motor = M; motor.volumen(+$('vol').value); motor.arranca(ahora(), D.mem); setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000); }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => motor && motor.volumen(+$('vol').value);
  // tamaño del texto de sala: se ajusta delante de la pared y se recuerda
  try { $('txt').value = localStorage.getItem('all-clear-texto') || 1; } catch (e) {} const talla = () => { $('sala').style.setProperty('--k', $('txt').value); ch.postMessage(todo()); }; $('txt').oninput = () => { try { localStorage.setItem('all-clear-texto', $('txt').value); } catch (e) {} talla(); }; talla();
  $('salida').onclick = () => abreSalida('salida.html' + location.search, 'all-clear', 'popup,width=1280,height=720');
  // ensayo: una alerta de prueba, dicha como tal en pantalla. Después vuelve el dato
  const ensaya = (on) => { const L = D.mem.map((m, i) => i).filter((i) => D.mem[i].on !== on); if (!L.length || D.cola) return; quieto = Date.now() + 14000; ensayo = Date.now() + 32000; const i = L[Math.floor(Math.random() * L.length)]; D.dato(D.mem.map((m, j) => (j === i ? { on, desde: on ? Date.now() : null } : { on: m.on, desde: m.desde })), ahora()); setTimeout(() => est && D.dato(est.r, ahora()), 14200); };
  $('p-on').onclick = () => ensaya(true); $('p-off').onclick = () => ensaya(false);
  let tSal = -1e9, inf = ''; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { tSal = performance.now(); ch.postMessage(todo()); } if (m.tipo === 'aqui') { tSal = performance.now(); inf = m.info; } };
  addEventListener('keydown', (e) => { if (/^f$/i.test(e.key)) $('marco').requestFullscreen?.(); }); addEventListener('resize', () => E.resize(...tam())); document.addEventListener('fullscreenchange', () => E.resize(...tam()));
  const tick = () => { const p = D.decide(ahora()); if (p !== pAnt) { prev = pAnt; pAnt = p; ch.postMessage(todo()); } if (motor) motor.late(ahora(), D.mem); return p; };
  setInterval(tick, 50);
  let tP = 0; function bucle(now) { requestAnimationFrame(bucle); const p = tick(), t = ahora(); if (!p || now - tP < (performance.now() - tSal < 4000 ? 200 : 14)) return; tP = now; const s = estado(p, prev, D.mem, t); E.frame(s); if (TX) TX.plan(s.p, s.n, t, hoy()); } requestAnimationFrame(bucle);
  setInterval(() => { ch.postMessage(todo()); const s = info1(); TX && TX.dato(s); const p = D.plan, n = D.mem.filter((m) => m.on).length;
    $('e-modo').textContent = { VIVO: 'EN VIVO', LECTURA: 'LECTURA DEL REPO', ANTIGUA: 'LECTURA ANTIGUA' }[s.modo] || s.modo; $('e-modo').className = /VIVO|LECTURA/.test(s.modo) ? 'vivo' : 'mem'; $('e-fuente').textContent = est ? est.fuente.toUpperCase() : '—'; $('e-hora').textContent = s.hora ? hm(s.hora) : '—'; $('e-n').textContent = `${n} / ${N}`; $('e-lec').textContent = est ? `${est.lecturas} · ${est.fallos} FALLOS` : '—';
    if (p) $('e-plano').textContent = NOMBRE[p.tipo] + (p.i != null ? ' · ' + REG[p.i].n : ''); $('e-cola').textContent = D.cola; $('e-son').textContent = motor ? 'EN MARCHA' : 'PARADO'; $('e-sal').textContent = performance.now() - tSal < 4000 ? 'ABIERTA' + (inf ? ' · ' + inf : '') : 'CERRADA';
    $('mapa').innerHTML = REG.map((r, i) => `<span class="${D.mem[i].on ? 'on' : ''}">${r.n}</span>`).join(''); }, 1000);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1200); }
  window.__ac = { E, D, DT, ahora, ensaya, estado, M };
}
export async function salida() {
  soySalida('all-clear'); let m = null, E = null; const TX = SALA ? sala($('sala')) : null, R = crearRitmo({ alCambiar: (w, h) => E && E.resize(w, h) }), [w, h] = R.dims();
  try { E = crearCuerpo({ canvas: $('o'), w, h }); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); return; }
  let kp = null, ok = false, n = 0, tn = performance.now(), hoyD = 0;
  ch.onmessage = (e) => { const x = e.data || {}; if (x.tipo !== 'todo' || !x.plan) return; m = x; if (kp !== x.plan.t0) { kp = x.plan.t0; R.alCorte(); } hoyD = x.s.mem ? x.s.hora + 40e3 : 0; TX && TX.dato(x.s); if (x.k) $('sala').style.setProperty('--k', x.k); };
  const hola = () => { const t = performance.now(), fps = Math.round(n * 1000 / (t - tn)); n = 0; tn = t; ch.postMessage(m ? { tipo: 'aqui', info: `${E.canvas.height}P · ${fps} FPS` } : { tipo: 'hola' }); }; hola(); setInterval(hola, 1500);
  addEventListener('resize', () => R.resize()); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  // si la consola calla, el cuerpo sigue con lo último que supo
  function bucle(now) { requestAnimationFrame(bucle); if (!m || !R.paso(now)) return; if (!ok) { ok = true; $('carga').style.display = 'none'; } const t = Date.now() / 1000 - m.T0, s = estado(m.plan, m.prev, m.mem, t); E.frame(s); TX && TX.plan(s.p, s.n, t, hoyD || Date.now()); n++; } requestAnimationFrame(bucle);
}
