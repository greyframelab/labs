// VØID_LOOM · NEAR MISS — consola y salida.
// CONSOLA: lee los cruces, suena la pieza y se ve una vista previa. SALIDA: la misma imagen a pantalla completa, en su proceso; las dos van por el reloj del dato.
import { crearCampo } from './campo.js';
import { crearDirector, programa, LIMITE } from './director.js';
import { crearDatos, MEMORIA, BUCLE, LARGO, T_MEM } from './datos.js'; const P_MEM = programa(BUCLE, 3600e3, 5);
import { Motor } from './motor.js';
import { crearRitmo, abreSalida, soySalida } from './ritmo-gpu.js';
const ch = new BroadcastChannel('voidloom-near-miss'), $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), SALA = Q.get('sala') !== '0';
const hms = (t) => new Date(t).toISOString().slice(11, 19), metros = (km) => Math.round(km * 1000).toLocaleString('en').replace(/,/g, ' ') + ' m';
// texto de sala: quiénes son, mientras está abierto; y al deshacerse, la distancia que lo evitó. Nada más
export function sala(el) {
  el.innerHTML = '<p class="g"></p><p class="s"></p><p class="h"></p><p class="dato"></p><ol class="lista">' + '<li></li>'.repeat(7) + '</ol>'; const [g, s, h, d, ol] = el.children, li = [...ol.children]; if (Q.get('dato') === '0') ol.style.display = 'none'; let k0 = '', kl = '', il = 0, El = null;
  return { cruce(u) { const p = u && u.p, ve = p && u.d > 1.1 && u.d < p.dura + 4.2, k = ve ? p.id + (u.hecha ? '1' : '0') : ''; if (k === k0) return; k0 = k; el.classList.toggle('ve', !!ve); el.classList.toggle('hecha', !!(ve && u.hecha)); if (!ve) return;
      g.textContent = u.hecha ? 'MISSED BY ' + metros(p.e.km) : 'THIS DID NOT HAPPEN'; s.textContent = `${p.e.a} × ${p.e.b}`; h.textContent = `NORAD ${p.e.ia} × ${p.e.ib} · ${hms(p.e.tr || p.e.t)} UTC`; },
    // el dato, tal como llega y muy pequeño: los cruces que acaban de pasar y los que vienen. Cada línea se enciende en su segundo, cuando suena
    lista(E, t, u) { if (!E || !E.length) return; if (E !== El) { El = E; il = 0; } while (il > 0 && E[il - 1].t > t) il--; while (il < E.length && E[il].t <= t) il++; const ab = u && u.p ? u.p.e : null, k = il + '·' + (ab ? ab.t : '') + (il && t - E[il - 1].t < 700 ? '!' : ''); if (k === kl) return; kl = k;
      li.forEach((x, j) => { const e = E[il - 4 + j]; x.textContent = e ? `${new Date(e.tr || e.t).toISOString().slice(11, 21)}  ${(e.km.toFixed(3) + ' km').padStart(8)}  ${(e.v.toFixed(3) + ' km/s').padStart(11)}  ${e.a} × ${e.b}` : ''; x.className = !e ? '' : ab && e.t === ab.t && e.ia === ab.ia ? 'abre' : e.t > t ? 'viene' : t - e.t < 700 ? 'ya' : ''; }); },
    dato(m, s) { const n = s > 0 && s < 100 ? `NEXT IN ${s} S · ` : '', T = n + { VIVO: (n ? '' : 'NOW · ') + 'PREDICTED BY CELESTRAK SOCRATES', MEMORIA: 'MEMORY · 22 DEC 2026, 21:00 UTC', ENSAYO: 'REHEARSAL' }[m]; if (d.textContent !== T) d.textContent = T; d.className = 'dato ' + (m === 'VIVO' ? 'vivo' : ''); } };
}
// reloj del dato: en vivo, la hora real; en memoria, aquellos dos minutos en bucle (se entra con la sala ya llena)
const reloj = (mem, T0) => (mem ? T_MEM + 6e3 + ((Date.now() - T0) % (LARGO * 780)) : Date.now());
export async function consola() {
  const INST = Q.has('instalacion'), SIM = Q.has('simulado'), T0 = Date.now(), seg = () => (Date.now() - T0) / 1000; let ens = null;
  const li = (i) => $('carga-l').children[i], paso = (i, txt, det) => { for (let j = 0; j < i; j++) li(j).className = 'ok'; li(i).className = 'act'; if (det) li(i).lastElementChild.textContent = det; $('carga-b').style.width = (i + 1) * 25 + '%'; $('carga-t').textContent = txt; };
  const crono = setInterval(() => { $('carga-s').textContent = Math.round(seg()) + ' S'; }, 250), tam = () => { const r = $('marco').getBoundingClientRect(), k = Math.min(Math.min(2, devicePixelRatio || 1), (innerWidth < 821 ? 760 : 960) / Math.max(1, r.width, r.height)); return [Math.max(64, Math.round(r.width * k)), Math.max(64, Math.round(r.height * k))]; };
  const falla = (e) => { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); $('carga-t').textContent = /WebGL2/.test(e.message) ? 'SIN WEBGL2' : 'ERROR AL CARGAR'; const x = document.createElement('div'); x.className = 'nota'; x.textContent = String(e.message || e).slice(0, 400); $('carga-t').parentNode.after(x); };
  paso(0, 'SE PREPARA LA LUZ', '…'); let E; try { const [w, h] = tam(); E = crearCampo({ canvas: $('o'), w, h, sombra: 1024 }); await E.listo(); li(0).lastElementChild.textContent = 'OK'; } catch (e) { return falla(e); }
  paso(1, 'LEYENDO LOS CRUCES', '…'); const DT = crearDatos({ simulado: SIM }); await DT.listo; li(1).lastElementChild.textContent = DT.modo === 'VIVO' ? DT.E.length.toLocaleString('es') : 'MEMORIA';
  paso(2, 'EL SONIDO', '6 TOMAS'); const actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', sampleRate: 48000 }), M = new Motor(actx); let sonOK = true; await M.carga().catch((e) => { sonOK = false; console.error(e); li(2).lastElementChild.textContent = 'ERROR'; });
  paso(3, 'LISTO', 'CONSOLA · SALIDA'); li(3).className = 'ok'; clearInterval(crono); $('carga').classList.add('fuera'); setTimeout(() => ($('carga').style.display = 'none'), 1000);
  const [w0, h0] = tam(), D = crearDirector({ asp: w0 / h0 }), TX = SALA ? sala($('sala')) : null, mem = () => DT.modo !== 'VIVO';
  let Pv = null, Ev = null; const prog = () => { if (Ev !== DT.E) { Ev = DT.E; Pv = programa(Ev); } return Pv; };   // de todos los cruces, los que la sala abre
  // ensayo: el cruce real de 196 m del 22 de diciembre, dicho como ensayo en pantalla
  const fuente = () => { if (ens && Date.now() > ens.fin) { ens = null; manda(); } return ens ? { E: ens.E, P: ens.E, t: Date.now(), modo: 'ENSAYO' } : { E: mem() ? BUCLE : DT.E, P: mem() ? P_MEM : prog(), t: reloj(mem(), T0), modo: DT.modo }; };
  const manda = () => ch.postMessage({ tipo: 'todo', T0, mem: mem(), modo: ens ? 'ENSAYO' : DT.modo, P: ens ? ens.E : mem() ? null : D0(), E: ens ? ens.E : mem() ? null : D0(DT.E) }), D0 = (L = prog()) => { const a = Date.now() - 90e3, b = Date.now() + 900e3; return L.filter((x) => x.t > a && x.t < b); };
  let on = false; function arrancar() { if (on || !sonOK) return; on = true; $('arrancar').disabled = true; $('arrancar').textContent = 'EN MARCHA'; actx.resume(); M.volumen(+$('vol').value); M.arranca(); setInterval(() => { if (actx.state !== 'running') actx.resume(); }, 3000); }
  $('arrancar').onclick = arrancar; $('vol').oninput = () => on && M.volumen(+$('vol').value); $('salida').onclick = () => abreSalida('salida.html' + location.search, 'near-miss', 'popup,width=1280,height=720');
  $('ensayo').onclick = () => { const m = MEMORIA.find((x) => x.km < .2); ens = { E: [{ ...m, t: Date.now() + 8000, tr: m.t }], fin: Date.now() + 24500 }; manda(); };
  let tSal = -1e9, inf = ''; ch.onmessage = (e) => { const m = e.data || {}; if (m.tipo === 'hola') { tSal = performance.now(); manda(); } if (m.tipo === 'aqui') { tSal = performance.now(); inf = m.info; } };
  addEventListener('keydown', (e) => { if (/^f$/i.test(e.key)) $('marco').requestFullscreen?.(); }); const re = () => { const [w, h] = tam(); E.resize(w, h); D.aspecto(w / h); }; addEventListener('resize', re); document.addEventListener('fullscreenchange', re);
  const F = $('marco'), llena = (v) => { F.classList.toggle('llena', v); document.documentElement.style.overflow = v ? 'hidden' : ''; re(); }; $('pantalla').onclick = () => { if (F.requestFullscreen) F.requestFullscreen().catch(() => llena(true)); else llena(true); }; F.addEventListener('click', () => { if (F.classList.contains('llena')) llena(false); });
  setInterval(() => { if (!on) return; const f = fuente(); D.pon(f.P); const v = D.estado(f.t, 0); M.late(v.p || v.luego, f.E, f.t); }, 120); setInterval(manda, 60e3);
  let tP = 0, u = null, nF = 0, tF = performance.now(), fps = 0;
  function bucle(now) { requestAnimationFrame(bucle); if (now - tP < (performance.now() - tSal < 4000 ? 200 : 14)) return; tP = now; const f = fuente(); D.pon(f.P); u = D.estado(f.t, seg()); try { E.frame(u); } catch (e) { console.error(e); } nF++; if (TX) { TX.cruce(u); TX.lista(f.E, f.t, u); } } requestAnimationFrame(bucle);
  setInterval(() => { const f = fuente(), t = performance.now(); fps = Math.round(nF * 1000 / (t - tF)); nF = 0; tF = t; TX && TX.dato(f.modo, u && !u.p && u.luego ? Math.ceil((u.luego.e.t - f.t) / 1000) : 0); const prox = f.P.find((x) => x.t > f.t), ext = f.P.find((x) => x.t > f.t && x.km < LIMITE), cr = u && u.p ? u.p.e : null, falta = (x) => { const s = Math.max(0, Math.round((x.t - f.t) / 1000)); return s > 90 ? Math.round(s / 60) + ' MIN' : s + ' S'; };
    $('e-modo').textContent = { VIVO: 'EN DIRECTO', MEMORIA: 'MEMORIA', ENSAYO: 'ENSAYO' }[f.modo]; $('e-modo').className = f.modo === 'VIVO' ? 'vivo' : 'mem'; $('e-n').textContent = f.modo === 'VIVO' ? f.E.length.toLocaleString('es') : 25; $('e-hora').textContent = f.modo === 'VIVO' ? new Date(DT.hora).toISOString().slice(0, 16).replace('T', ' ') : '22 DIC 2026'; $('e-utc').textContent = f.modo === 'MEMORIA' ? hms(T_MEM + ((f.t - T_MEM) % LARGO)) : hms(f.t); $('e-lec').textContent = `${DT.lecturas} · ${DT.fallos} FALLOS`;
    $('e-ult').textContent = cr ? metros(cr.km) : '—'; $('e-par').textContent = cr ? `${cr.a} × ${cr.b}` : '—'; $('e-prox').textContent = prox ? falta(prox) : '—'; $('e-ext').textContent = ext ? `${metros(ext.km)} · ${falta(ext)}` : '—'; $('e-vis').textContent = u ? u.fase : '—'; $('e-son').textContent = on ? 'EN MARCHA' : 'PARADO'; $('e-sal').textContent = performance.now() - tSal < 4000 ? 'ABIERTA' + (inf ? ' · ' + inf : '') : 'CERRADA'; $('e-fps').textContent = fps; }, 1000);
  if (INST) { arrancar(); setTimeout(() => $('salida').click(), 1200); } window.__nm = { E, D, DT, M };
}
export async function salida() {
  soySalida('near-miss'); let m = null, E = null; const TX = SALA ? sala($('sala')) : null, R = crearRitmo({ alCambiar: (w, h) => { E && E.resize(w, h); D.aspecto(innerWidth / innerHeight); } }), [w, h] = R.dims(), D = crearDirector({ asp: innerWidth / innerHeight });
  try { E = crearCampo({ canvas: $('o'), w, h }); await E.listo(); } catch (e) { console.error('[MENSAJERO_GPU_FALLO] ' + (e.message || e)); return; }
  let n = 0, tn = performance.now(), ks = null; ch.onmessage = (e) => { const x = e.data || {}; if (x.tipo !== 'todo') return; m = x; D.pon(m.P || P_MEM); TX && TX.dato(m.modo); $('carga').style.display = 'none'; };
  const hola = () => { const t = performance.now(), fps = Math.round(n * 1000 / (t - tn)); n = 0; tn = t; ch.postMessage(m ? { tipo: 'aqui', info: `${E.canvas.height}P · ${fps} FPS` } : { tipo: 'hola' }); }; hola(); setInterval(hola, 1500);
  addEventListener('resize', () => R.resize()); addEventListener('dblclick', () => document.documentElement.requestFullscreen?.());
  // si la consola calla, la salida sigue con los cruces que ya tiene (15 minutos) y después con la memoria
  function bucle(now) { requestAnimationFrame(bucle); if (!m || !R.paso(now)) return; let mem = m.mem && m.modo !== 'ENSAYO', t = reloj(mem, m.T0); if (!mem && m.P && (!m.P.length || m.P[m.P.length - 1].t < t - 60e3)) { m = { ...m, mem: true, P: null, E: null, modo: 'MEMORIA' }; D.pon(P_MEM); TX && TX.dato('MEMORIA'); return; }
    const u = D.estado(t, (Date.now() - m.T0) / 1000); const id = u.p ? u.p.id : ''; if (id !== ks) { ks = id; R.alCorte(); } E.frame(u); if (TX) { TX.cruce(u); TX.lista(m.E || BUCLE, t, u); TX.dato(m.modo, !u.p && u.luego ? Math.ceil((u.luego.e.t - t) / 1000) : 0); } n++; } requestAnimationFrame(bucle);
}
