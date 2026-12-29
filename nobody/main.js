// VØID_LOOM · NOBODY — consola y salida.
// CONSOLA: decide a quién le toca, suena la pieza y se ve una vista previa. SALIDA: la misma imagen a pantalla completa, en su proceso. Las dos siguen el mismo ciclo y el mismo reloj.
import { cargaDatos, busca } from './datos.js';
import { siguiente, nuevaMemoria, aGrab } from './director.js';
import { crearTejido } from './tejido.js';
import { Motor } from './motor.js';
import { crearRitmo, abreSalida, botonSalida, soySalida } from './ritmo-gpu.js';
const ch = new BroadcastChannel('voidloom-nobody'), $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), CLAVE = 'voidloom-nobody-memoria';
// por dónde va cada organoide se guarda: si la sala se apaga, mañana sigue ahí
const lee = () => { try { const m = JSON.parse(localStorage.getItem(CLAVE)); if (m && m.r && m.n >= 0) return m; } catch (e) {} return nuevaMemoria(); }, guarda = (m) => { try { localStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {} };
export async function consola() {
  const INST = Q.has('instalacion'), T0 = Date.now(), movil = innerWidth < 821;
  const li = (i) => $('carga-l').children[i], paso = (i, txt, det) => { for (let j = 0; j < i; j++) li(j).className = 'ok'; li(i).className = 'act'; if (det) li(i).lastElementChild.textContent = det; $('carga-b').style.width = (i + 1) * 25 + '%'; $('carga-t').textContent = txt; };
  const crono = setInterval(() => { $('carga-s').textContent = Math.round((Date.now() - T0) / 1000) + ' S'; }, 250), tam = () => { const r = $('marco').getBoundingClientRect(), k = Math.min(Math.min(2, devicePixelRatio || 1), (movil ? 1100 : document.fullscreenElement ? 1920 : 1280) / Math.max(1, r.width, r.height)); return [Math.max(64, Math.round(r.width * k)), Math.max(64, Math.round(r.height * k))]; };
  const falla = (e) => { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); clearInterval(crono); $('carga-t').textContent = /WebGL2/.test(e.message) ? 'SIN WEBGL2' : 'ERROR AL CARGAR'; const x = document.createElement('div'); x.className = 'nota'; x.textContent = String(e.message || e).slice(0, 400); $('carga-t').parentNode.after(x); };
  let O, E; try { paso(0, 'LLEGAN LOS DISPAROS', '…'); O = await cargaDatos(); li(0).lastElementChild.textContent = '856.988'; paso(1, 'SE ENCIENDE EL TEJIDO', '…'); const [w, h] = tam(); E = crearTejido({ canvas: $('o'), w, h, O, lado: movil ? 1280 : 1920 }); await E.listo((a, b) => { li(1).lastElementChild.textContent = `${a} / ${b}`; }); } catch (e) { return falla(e); }
  paso(2, 'EL SONIDO', '…'); const actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }), M = new Motor(actx); let sonOK = true; await M.carga().then(() => { li(2).lastElementChild.textContent = 'OK'; }).catch((e) => { sonOK = false; console.error(e); li(2).lastElementChild.textContent = 'ERROR'; });
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  let mem = lee(), p, t0; const manda = () => ch.postMessage({ tipo: 'ciclo', mem, t0 }), empieza = (m) => { mem = m; guarda(m); p = siguiente(m, O); t0 = Date.now(); manda(); }, seg = () => (Date.now() - t0) / 1000; empieza(mem);
  let on = false; function arrancar() { if (on || !sonOK) return; on = true; $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; actx.resume(); M.volumen(+$('vol').value); M.arranca(); setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000); }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => on && M.volumen(+$('vol').value); const abreS = () => abreSalida('salida.html' + location.search, 'nobody', 'popup,width=1280,height=720'); botonSalida($('salida'), 'nobody', abreS);
  $('sigue').onclick = () => { if (M.w) M.w.port.postMessage({ calla: 1 }); if (M.fx) M.corta(); empieza(p.mem); };
  let tSal = -1e9, inf = ''; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { tSal = performance.now(); manda(); } if (m.tipo === 'aqui') { tSal = performance.now(); inf = m.info; } };
  addEventListener('keydown', (e) => { if (/^f$/i.test(e.key)) $('marco').requestFullscreen?.(); }); const re = () => { const [w, h] = tam(); E.resize(w, h); }; addEventListener('resize', re); document.addEventListener('fullscreenchange', re);
  const F = $('marco'), llena = (v) => { F.classList.toggle('llena', v); document.documentElement.style.overflow = v ? 'hidden' : ''; re(); }; $('pantalla').onclick = () => { if (F.requestFullscreen) F.requestFullscreen().catch(() => llena(true)); else llena(true); }; F.addEventListener('click', () => { if (F.classList.contains('llena')) llena(false); });
  setInterval(() => { if (seg() >= p.dur) empieza(p.mem); if (on && actx.state === 'running') M.late(p, seg(), O, .5); }, 100);
  let tP = 0, nF = 0, tF = performance.now(), fps = 0; function bucle(now) { requestAnimationFrame(bucle); if (now - tP < (performance.now() - tSal < 4000 ? 200 : 14)) return; tP = now; try { E.frame(p, seg()); } catch (e) { console.error(e); } nF++; } requestAnimationFrame(bucle);
  const total = O.reduce((a, o) => a + o.dur, 0);
  setInterval(() => { const t = seg(), n = performance.now(), o = O[p.k], r = aGrab(p, t), i = busca(o.T, r); fps = Math.round(nF * 1000 / (n - tF)); nF = 0; tF = n; $('e-id').textContent = o.id; $('e-fecha').textContent = o.fecha.toUpperCase(); $('e-seg').textContent = `${r.toFixed(1)} / ${o.dur}`; $('e-ult').textContent = i ? `CH_${o.C[i - 1]} · ${o.sinV ? '----' : o.A[i - 1].toFixed(1)} µV` : '—'; $('e-ritmo').textContent = i - busca(o.T, r - 1);
    $('e-mom').textContent = t < p.s1 ? 'INTERROGATORIO' : t < p.v0 ? 'LA DESCARGA, 6,5 VECES MÁS LENTA' : t < p.v1 ? 'EL CAMPO: LOS 45' : t < p.pide ? 'SE ESPERA UN SILENCIO' : t < p.resp ? '¿HAY ALGUIEN?' : t < p.fin ? 'RESPONDE' : 'EL JUICIO'; $('e-preg').textContent = t < p.pide ? `EN ${Math.round(p.pide - t)} S` : 'HECHA'; $('e-sil').textContent = `${(p.resp - p.pide).toFixed(1)} S`; $('e-n').textContent = p.n + 1; $('e-rec').textContent = `${(Object.values(mem.r).reduce((a, b) => a + b, 0) / total * 100).toFixed(1)} %`; $('e-son').textContent = on ? 'EN MARCHA' : 'PARADO'; $('e-sal').textContent = n - tSal < 4000 ? 'ABIERTA' + (inf ? ' · ' + inf : '') : 'CERRADA'; $('e-fps').textContent = fps; }, 1000);
  setInterval(manda, 20e3); if (INST) { arrancar(); setTimeout(abreS, 1200); } window.__nb = { E, O, M, get p() { return p; }, seg };
}
export async function salida() {
  soySalida('nobody'); let E = null, p = null, t0 = 0, n = 0, tn = performance.now(); const R = crearRitmo({ alCambiar: (w, h) => E && E.resize(w, h) }), [w, h] = R.dims(); let O;
  try { O = await cargaDatos(); E = crearTejido({ canvas: $('o'), w, h, O, lado: Q.get('calidad') === 'alta' ? 2560 : 1920 }); await E.listo(); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); return; }
  ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo !== 'ciclo') return; if (!p || m.t0 !== t0) { p = siguiente(m.mem, O); t0 = m.t0; } $('carga').style.display = 'none'; };
  const hola = () => { const t = performance.now(), f = Math.round(n * 1000 / (t - tn)); n = 0; tn = t; ch.postMessage({ tipo: p ? 'aqui' : 'hola', info: `${E.canvas.height}P · ${f} FPS` }); }; hola(); setInterval(hola, 1500);
  addEventListener('resize', () => R.resize()); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.()); let ks = 0;
  // si la consola calla, la salida sigue sola con el siguiente
  function bucle(now) { requestAnimationFrame(bucle); if (!p || !R.paso(now)) return; let t = (Date.now() - t0) / 1000; if (t > p.dur + 1.5) { t0 += p.dur * 1000; p = siguiente(p.mem, O); t = (Date.now() - t0) / 1000; } let k = 0; for (const x of p.P) if (t >= x.a) k++; if (k !== ks) { ks = k; R.alCorte(); } E.frame(p, t); n++; } requestAnimationFrame(bucle);
}
