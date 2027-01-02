// VØID_LOOM · ROSTRO — PELÍCULA. La pasada entera, ya renderizada: aquí no se calcula nada, solo se reproduce un vídeo en bucle.
// La misma página hace de consola (index.html) y de ventana del proyector (salida-pelicula.html, sin controles).
// Mientras hay proyector, la imagen y el sonido salen de él; la consola queda de mando y enseña una foto de cada emoción.
import { crearPieza, accAt } from './partitura.js';
import { TECLAS, TECLAS_LUZ } from './teclas.js';

const $ = (id) => document.getElementById(id), SALIDA = document.body.dataset.salida !== undefined;
const APP = location.protocol === 'rostro:';
// en la app, el archivo de sala está en el disco; en la web, la versión ligera de la release
const FUENTE = APP ? 'rostro://app/pelicula/sala.mp4' : (location.hostname === '127.0.0.1' && new URLSearchParams(location.search).get('video')) || 'https://github.com/greyframelab/labs/releases/download/rostro-pelicula-borrador/ROSTRO_pelicula_ligera.mp4';
// los cambios de cara salen de la misma partitura con la que se renderizó: no hay una lista aparte que se pueda desajustar
const P = crearPieza('GOLPE7', { continuo: true, primera: true });
const SEGS = P.segs.map((s) => ({ t: s.t0, emo: s.emo, acc: accAt(P, s.t0 + 0.3) }));
const segDe = (t) => { let i = 0; while (i + 1 < SEGS.length && SEGS[i + 1].t <= t + 0.02) i++; return i; };
const v = $('v'), velo = $('velo'), ch = new BroadcastChannel('rostro-pelicula');
const S = { vol: 0.8, bri: 1, negro: false, pausa: false, proj: null, projT: 0, listo: false };

// ---------------------------------------------------------------- reproductor
let gan = 0, meta = 0, rampa = 0;   // el volumen sube y baja en rampa: sin chasquidos al saltar o apagar
function sonar(x) { meta = x; if (!rampa) rampa = setInterval(() => { gan += Math.max(-0.12, Math.min(0.12, meta - gan)); v.volume = Math.max(0, Math.min(1, gan)); if (Math.abs(meta - gan) < 0.005) { gan = meta; v.volume = gan; clearInterval(rampa); rampa = 0; } }, 16); }
const nivel = () => (S.negro || S.pausa ? 0 : S.vol ** 1.6);
function aplicar() {
  sonar(nivel()); velo.style.opacity = S.negro ? 1 : 0; v.style.filter = S.bri === 1 ? '' : `brightness(${S.bri})`;
  if (S.pausa || (!SALIDA && S.proj)) { if (!v.paused) setTimeout(() => { if (S.pausa || (!SALIDA && S.proj)) v.pause(); }, S.pausa ? 150 : 0); } else if (v.paused && S.listo) arrancar();
}
let saltando = 0;
// salto a una emoción: fundido muy corto a negro, para que no se vea buscar
async function saltar(t) {
  const yo = ++saltando; velo.style.transition = 'opacity .09s'; velo.style.opacity = 1; sonar(0); await new Promise((r) => setTimeout(r, 110)); if (yo !== saltando) return;
  await new Promise((r) => { const f = () => { v.removeEventListener('seeked', f); r(); }; v.addEventListener('seeked', f); v.currentTime = Math.max(0, Math.min((v.duration || P.dur) - 0.1, t)); setTimeout(f, 2500); });
  if (yo !== saltando) return; aplicar(); setTimeout(() => { velo.style.transition = ''; }, 200);
}
// devuelve false si el navegador pide un clic para el sonido (se prueba con volumen 0,001: con 0 lo daría por mudo y lo pararía al subirlo)
async function arrancar() { try { await v.play(); return true; } catch (e) { return e.name !== 'NotAllowedError' && e.name !== 'AbortError' ? Promise.reject(e) : e.name === 'AbortError'; } }
// en una sala no hay nadie: si la imagen se queda quieta cuando debería correr, recarga el vídeo y sigue donde iba
let vT = -1, quieta = 0;
setInterval(() => {
  const debe = S.listo && !S.pausa && (SALIDA || !S.proj); if (!debe || v.currentTime !== vT) { quieta = 0; vT = v.currentTime; return; }
  if (++quieta >= 8) { quieta = 0; const t = v.currentTime; v.load(); v.addEventListener('loadedmetadata', () => { v.currentTime = t; arrancar().catch(() => {}); }, { once: true }); }
}, 1000);
const fluidez = () => { const q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : { droppedVideoFrames: 0, totalVideoFrames: 0 }; return { per: q.droppedVideoFrames, tot: q.totalVideoFrames }; };
async function cargar() {
  await new Promise((ok, mal) => { v.src = FUENTE; v.loop = true; v.onerror = () => mal(new Error('no se puede abrir la película')); v.addEventListener('loadeddata', ok, { once: true }); v.load(); });
  v.onerror = () => setTimeout(() => location.reload(), 3000); S.listo = true;
}

if (SALIDA) {
  // ---------------------------------------------------------------- proyector
  const decir = () => ch.postMessage({ type: 'vivo', t: v.currentTime, w: innerWidth * devicePixelRatio | 0, h: innerHeight * devicePixelRatio | 0, pide: !$('hint').classList.contains('off') && $('hint').dataset.clic === '1', ...fluidez() });
  ch.onmessage = (e) => { const d = e.data; if (d.type === 'sala') { Object.assign(S, d.sala); aplicar(); } else if (d.type === 'saltar') saltar(d.t); else if (d.type === 'cerrar') window.close(); };
  addEventListener('dblclick', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}));
  addEventListener('pagehide', () => ch.postMessage({ type: 'adios' }));
  setTimeout(() => { if ($('hint').dataset.clic !== '1') $('hint').classList.add('off'); }, 8000);
  const t0 = +new URLSearchParams(location.search).get('t') || 0;
  const ir = async () => {
    try { await cargar(); } catch (e) { setTimeout(ir, 3000); return; }
    v.currentTime = t0; v.volume = 0.001; ch.postMessage({ type: 'hola' }); setInterval(decir, 250);
    if (!(await arrancar())) { const h = $('hint'); h.dataset.clic = '1'; h.textContent = 'HAZ CLIC PARA EMPEZAR'; h.classList.remove('off'); addEventListener('click', async () => { h.dataset.clic = ''; h.classList.add('off'); await arrancar(); aplicar(); }, { once: true }); }
    aplicar();
  };
  ir();
} else {
  // ---------------------------------------------------------------- consola
  const q = new URLSearchParams(location.search), MUSEO = q.has('museo'), AJ = 'rostro.pelicula';
  // los enlaces antiguos a una pieza o un modo son del directo
  if (q.has('pieza') || q.has('modo')) location.replace('directo.html' + location.search);
  try { const g = JSON.parse(localStorage.getItem(AJ) || '{}'); if (g.vol >= 0 && g.vol <= 1) S.vol = g.vol; if (g.bri >= 0.4 && g.bri <= 1.4) S.bri = g.bri; } catch (e) { /* de fábrica */ }
  const guardar = () => { try { localStorage.setItem(AJ, JSON.stringify({ vol: S.vol, bri: S.bri })); } catch (e) { /* sin memoria */ } };
  const mandar = () => { aplicar(); ch.postMessage({ type: 'sala', sala: { vol: S.vol, bri: S.bri, negro: S.negro, pausa: S.pausa } }); pinta(); };
  const ahora = () => (S.proj ? S.proj.t + (S.pausa ? 0 : (performance.now() - S.projT) / 1000) : v.currentTime);
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

  // línea de tiempo: un tramo por emoción, con su color
  $('tira').innerHTML = SEGS.map((s, i) => `<button data-i="${i}" style="--c:${s.acc};flex:${((SEGS[i + 1] ? SEGS[i + 1].t : P.dur) - s.t).toFixed(2)}" title="${s.emo} · ${mmss(s.t)}" aria-label="${s.emo}"></button>`).join('');
  const teclaDe = {}; for (const [k, e] of Object.entries(TECLAS)) if (e) teclaDe[e] = k.toUpperCase(); for (const [k, e] of Object.entries(TECLAS_LUZ)) if (e) teclaDe[e] = '⇧' + k.toUpperCase();
  $('emos').innerHTML = SEGS.map((s, i) => `<button data-i="${i}" style="--c:${s.acc}"><b>${teclaDe[s.emo] || ''}</b>${s.emo}</button>`).join('');
  const ir = (i) => { i = (i + SEGS.length) % SEGS.length; const t = Math.max(0, SEGS[i].t - 0.05); if (S.pausa) { S.pausa = false; mandar(); } if (S.proj) { ch.postMessage({ type: 'saltar', t }); S.proj.t = t; S.projT = performance.now(); foto(i); } else saltar(t); };
  const irA = (e) => { const i = SEGS.findIndex((s) => s.emo === e); if (i >= 0) ir(i); };
  for (const id of ['tira', 'emos']) $(id).onclick = (e) => { const b = e.target.closest('button'); if (b && S.listo) ir(+b.dataset.i); };
  let fotoI = -1; const foto = (i) => { if (fotoI !== i) { fotoI = i; v.currentTime = SEGS[i].t + Math.min(1.4, ((SEGS[i + 1] ? SEGS[i + 1].t : P.dur) - SEGS[i].t) * 0.6); } };

  let an = -1, ult = -1e9;
  function pinta() {
    const t = ahora(), i = segDe(t), s = SEGS[i]; $('cabezal').style.left = Math.min(100, t / P.dur * 100) + '%'; $('chT').textContent = `${mmss(t)} / ${mmss(P.dur)}`;
    if (i !== an) { an = i; $('chEmo').textContent = $('bigName').textContent = s.emo; document.documentElement.style.setProperty('--acc', s.acc); for (const id of ['tira', 'emos']) [...$(id).children].forEach((b, k) => b.classList.toggle('on', k === i)); if (S.proj) foto(i); }
    $('air').textContent = S.negro ? 'APAGADA' : S.pausa ? 'EN PAUSA' : S.proj ? 'EN EL PROYECTOR' : 'EN ESTA PANTALLA';
    const f = S.proj || fluidez(); $('chFlu').textContent = S.proj && S.proj.pide ? 'EL PROYECTOR PIDE UN CLIC' : f.tot ? (f.per / f.tot < 0.005 ? 'PERFECTA' : `${(f.per / f.tot * 100).toFixed(1)} % PERDIDOS`) : '—';
    $('bPausa').textContent = S.pausa ? 'SEGUIR' : 'PAUSA'; $('bPausa').classList.toggle('on', S.pausa); $('bNegro').classList.toggle('on', S.negro); $('bProj').classList.toggle('on', !!S.proj);
  }
  setInterval(() => {
    if (S.proj && performance.now() - S.projT > 5000) { const t = ahora(); S.proj = null; fotoI = -1; v.currentTime = t % P.dur; aplicar(); }   // se cerró la ventana: la obra sigue aquí
    if (MUSEO && S.listo && !S.proj && performance.now() - ult > 20000) proyectar();
    if (S.listo) pinta();
  }, 100);
  ch.onmessage = (e) => { const d = e.data;
    if (d.type === 'hola') mandar();
    else if (d.type === 'vivo') { const nuevo = !S.proj; S.proj = d; S.projT = performance.now(); if (nuevo) { fotoI = -1; v.pause(); mandar(); foto(segDe(d.t)); } }
    else if (d.type === 'adios' && S.proj) S.projT = -1e9; };
  function proyectar() { if (!S.listo || S.proj || performance.now() - ult < 4000) return; ult = performance.now(); window.open('salida-pelicula.html?t=' + v.currentTime.toFixed(2), 'rostro-salida-pelicula', 'popup,width=1280,height=720,noopener'); }
  const rng = (id, out, val, fn) => { const r = $(id); r.value = val; const set = (m) => { r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); $(out).textContent = r.value; fn(+r.value / 100); if (m) { guardar(); mandar(); } }; r.oninput = () => set(true); set(false); };
  rng('rVol', 'oVol', Math.round(S.vol * 100), (x) => { S.vol = x; }); rng('rBri', 'oBri', Math.round(S.bri * 100), (x) => { S.bri = x; });
  const pausa = () => { if (!S.listo) return; S.pausa = !S.pausa; if (S.proj) { S.proj.t = ahora(); S.projT = performance.now(); } mandar(); }, negro = () => { S.negro = !S.negro; mandar(); };
  const limpia = () => document.body.classList.toggle('solo');
  $('bProj').onclick = proyectar; $('bPausa').onclick = pausa; $('bNegro').onclick = negro; $('bDir').onclick = () => { ch.postMessage({ type: 'cerrar' }); location.href = 'directo.html'; };
  $('bPrev').onclick = () => ir(segDe(ahora()) - 1); $('bNext').onclick = () => ir(segDe(ahora()) + 1);
  addEventListener('keydown', (e) => {
    if (!S.listo || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, kl = k.toLowerCase();
    if (k.startsWith('Arrow') && e.target.type === 'range' && /Left|Right/.test(k)) return;
    if (k.length === 1 && !e.repeat) { const m = e.shiftKey ? TECLAS_LUZ : TECLAS; if (m[kl]) { irA(m[kl]); return; } }
    if (k === ' ') { e.preventDefault(); pausa(); } else if (k === 'ArrowLeft') ir(segDe(ahora()) - 1); else if (k === 'ArrowRight') ir(segDe(ahora()) + 1);
    else if (kl === 'p') proyectar(); else if (kl === 'b') negro(); else if (kl === 'h') limpia();
    else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); const r = $('rVol'); r.value = Math.max(0, Math.min(100, +r.value + (k === 'ArrowUp' ? 5 : -5))); r.oninput(); }
  });

  // ---------------------------------------------------------------- arranque y descarga
  const pant = (tx, sub, p, bot) => { $('bootlog').textContent = tx; $('bootsub').textContent = sub || ''; $('bootbar').classList.toggle('on', p != null); if (p != null) $('bootfill').style.transform = `scaleX(${p})`; $('bootbot').innerHTML = ''; for (const [n, f] of bot || []) { const b = document.createElement('button'); b.className = 'bt'; b.textContent = n; b.onclick = f; $('bootbot').append(b); } };
  const pide = (r, post) => fetch('rostro://app/pelicula/' + r, post ? { method: 'POST' } : undefined).then((x) => x.json()), mb = (n) => Math.round(n / 1e6);
  const DIR = ['IR AL MODO EN DIRECTO', () => { location.href = 'directo.html'; }];
  async function abrir(baja = true) {
    try {
      if (APP) {
        let e = await pide('estado');
        if (baja && (e.estado === 'falta' || e.estado === 'error')) e = await pide('bajar', true);
        while (e.estado === 'bajando' || e.estado === 'comprobando') { const k = e.bytes / e.total; pant(e.estado === 'comprobando' ? 'COMPROBANDO LA PELÍCULA' : `DESCARGANDO LA PELÍCULA · ${Math.floor(k * 100)} %`, `${mb(e.bytes)} de ${mb(e.total)} MB. Solo la primera vez: después funciona sin internet.`, k, [DIR]); await new Promise((r) => setTimeout(r, 400)); e = await pide('estado'); }
        if (e.estado !== 'lista') {
          pant('LA PELÍCULA NO SE HA PODIDO DESCARGAR', `${e.error || 'Sin conexión.'} Lo descargado se conserva.`, null, [['REINTENTAR', () => abrir()], ['ELEGIR UN ARCHIVO', async () => { await pide('elegir', true); abrir(false); }], DIR]);
          if (MUSEO) setTimeout(abrir, 15000); return;
        }
      }
      pant('ABRIENDO LA PELÍCULA', '', null); await cargar();
      const empieza = () => { $('boot').classList.add('off'); aplicar(); if (MUSEO) proyectar(); };
      v.volume = 0.001; if (await arrancar()) empieza(); else pant('', '', null, [['EMPEZAR', async () => { await arrancar(); empieza(); }]]);
    } catch (e) { console.error('[ROSTRO_ERROR]', e); pant('NO SE PUEDE ABRIR LA PELÍCULA', 'Comprueba la conexión o usa el modo en directo.', null, [['REINTENTAR', () => abrir()], DIR]); }
  }
  abrir();
  if (navigator.wakeLock) { const w = () => document.visibilityState === 'visible' && navigator.wakeLock.request('screen').catch(() => {}); w(); document.addEventListener('visibilitychange', w); }
}
