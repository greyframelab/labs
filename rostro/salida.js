// VØID_LOOM · ROSTRO — ventana de salida. Solo la obra, a la resolución del proyector.
// No espera frames de la consola: calcula la misma pieza por su cuenta (misma semilla, mismo azar)
// con el reloj que le pasa la consola, así que va fluida aunque los mensajes lleguen a destiempo.
// El sonido sale de la consola.
import { crearEscena } from './escena.js';
import { crearPieza, accAt } from './partitura.js';
import { crearAnimador } from './anim.js';
import { crearCalidad } from './calidad.js';

const cv = document.getElementById('c'), hint = document.getElementById('hint');
let esc; try { esc = await crearEscena(cv, '#FF1A1A', './assets/', { preservar: false }); } catch (e) { console.error('[ROSTRO_GPU_FALLO]', e); throw e; }
// si el sistema se lleva la gráfica (reposo, cambio de pantalla, driver), la salida se recarga y la consola le devuelve la pieza
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 1200); });
const ch = new BroadcastChannel('rostro-salida');
let P = null, an = null, code = '', id = 0, start = 0, sala = { fadeOut: 1, bri: 1, seguro: true, ext: null, forzarMedio: false }, haveClock = false;
ch.onmessage = (e) => {
  const d = e.data; if (!d) return;
  if (d.type === 'pieza') {
    if (d.id === id && P) return;                                  // ya la tiene: no la reinicia
    P = crearPieza(d.code, d.opts); an = crearAnimador(P, d.seed, d.intensidad, d.sigue && an ? an : null);
    code = d.code; id = d.id; esc.acento(accAt(P, 0));
    if (d.start) { start = d.start; haveClock = true; }            // el reloj de la pieza nueva llega con ella: sin saltos
  }
  else if (d.type === 'golpe') { if (an) an.golpe(d.emo); }
  else if (d.type === 'reloj') {
    // el reloj se suaviza: pequeñas diferencias de entrega no se notan
    if (d.code !== code) return;                                   // reloj de una pieza que aún no tiene
    if (!haveClock || Math.abs(d.start - start) > 250) start = d.start; else start += (d.start - start) * 0.05;
    haveClock = true; sala = d; if (d.fx) esc.fx(d.fx); if (d.vista) esc.vista(d.vista); esc.seguro(d.seguro); if (d.res && d.res !== res) { res = d.res; cal.reset(); esc.calidad(false); size(); }
  }
};
const vivo = () => ch.postMessage({ type: 'vivo', code, id, fps: Math.round(cal.fps), nivel: cal.n, w: cv.width, h: cv.height });
addEventListener('dblclick', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
document.addEventListener('fullscreenchange', () => hint.classList.toggle('off', !!document.fullscreenElement));
setTimeout(() => hint.classList.add('off'), 9000);

// calidad automática: baja por pasos, y vuelve a subir cuando la gráfica se despeja; solo en un corte de plano
const NIV = [{ k: 1, fps: 60, l: false }, { k: 0.85, fps: 60, l: false }, { k: 0.85, fps: 30, l: false }, { k: 0.8, fps: 30, l: true }, { k: 0.65, fps: 30, l: true }, { k: 0.45, fps: 30, l: true }];
const cal = crearCalidad(NIV); let lastDraw = 0, lastCut = -1;
// resolución acotada a la nitidez elegida en la consola: 1080p (por defecto), 1440p o 4K de píxeles reales
const PX = { 1080: 2.2e6, 1440: 3.9e6, 2160: 8.6e6 }; let res = 1080;
const size = () => { let d = Math.min(devicePixelRatio || 1, 2); const px = innerWidth * innerHeight * d * d; if (px > PX[res]) d *= Math.sqrt(PX[res] / px);
  esc.tamano(innerWidth * d * cal.N.k, innerHeight * d * cal.N.k); };
addEventListener('resize', size); size(); setInterval(vivo, 500); vivo();
const FRONTAL = new Set(['medio', 'macro', 'boca', 'ojo', 'lejos', 'frente', 'ojos']);
function frame(ts) {
  requestAnimationFrame(frame);
  if (!an || !haveClock) return;
  if (ts - lastDraw < 1000 / cal.N.fps - 2) return;   // 30 fps exactos si no llega a 60: sin tirones
  const dd = (ts - lastDraw) / 1000; lastDraw = ts;
  const tRaw = Math.max(0, (performance.timeOrigin + performance.now() - start) / 1000), tt = Math.min(P.dur, tRaw);
  an.externo(sala.ext ? sala.ext.c : null, sala.ext ? sala.ext.w : 0, sala.ext ? sala.ext.emo : null);
  const st = an.avanzar(tt);
  if (sala.seguro) { st.sweep *= 0.6; st.rim = Math.min(st.rim, 1.4); }
  let pl = an.plano(tt); if (sala.forzarMedio && !FRONTAL.has(pl.name)) pl = { name: 'frente', since: pl.since, at: pl.at };
  if (cal.paso(dd, pl.at !== lastCut)) { esc.calidad(cal.N.l); size(); } lastCut = pl.at;
  const fadeP = P.continuo ? (P.primera ? Math.min(1, tRaw / 1.2) : 1) : Math.max(0, Math.min(1, tRaw / 1.2, (P.dur + 1.5 - tRaw) / 2.2));
  esc.acento(accAt(P, tt));
  esc.pose(st.c, tt, st.bumps, st.emo); esc.camara(pl.name, pl.since); esc.luz(st.rim, st.sweep, st.swx, sala.bri); esc.render(tt, fadeP * sala.fadeOut, st.glitch, st.speed, st.morphAge);
}
requestAnimationFrame(frame);
