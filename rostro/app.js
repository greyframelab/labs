// VØID_LOOM · ROSTRO — consola. Lleva el reloj (el del audio), la partitura, el sonido y la vista previa,
// y manda cada frame a la ventana de SALIDA, que dibuja la misma cabeza a la resolución del proyector.
import { crearEscena } from './escena.js';
import { crearAnimador } from './anim.js';
import { crearPieza, nuevoCodigo, accAt, ACENTOS, ESTILOS } from './partitura.js';
import { EMOCIONES, pose } from './rig.js';
import { crearSonido, cargarBanco } from './sonido.js';
import { crearEspejo } from './espejo.js';
import { crearCalidad } from './calidad.js';
import { crearRitmo, crearReloj, medirRefresco } from './ritmo.js';

const $ = (id) => document.getElementById(id);
const S = {
  modo: 'auto', estilo: null, acc: null, emo: null, ambient: true, vol: 0.7, bri: 1, seguro: true, apagado: false, solo: false,
  vista: 'auto',
  fx: { glitch: true, estela: true, atmos: true, destellos: true, laser: true, doble: true, lente: true, esquirlas: true },
  amp: 1, verCam: false, tecla: null, teclaUlt: null, teclaW: 0,
  autoTipo: 'continuo', piezaN: 0, accNow: '',
  res: 1080, cam: null, museo: false, salidaInfo: null,
  P: null, an: null, t0: 0, si: 0, hist: [], hi: -1, salida: false, salidaVista: 0,
};
// TECLADO: cada tecla pone una emoción en directo, encima de la pieza (que sigue con su ritmo); G la suelta
const TECLAS = {
  q: 'MIEDO', w: 'FURIA', e: 'GRITO', r: 'RISA', t: 'TRISTEZA', y: 'ANGUSTIA', u: 'PÁNICO', i: 'SORPRESA', o: 'DOLOR',
  s: 'SÚPLICA', d: 'ASCO', f: 'DESPRECIO', j: 'HORROR', k: 'ODIO', l: 'LOCURA',
  z: 'AGONÍA', x: 'ÉXTASIS', v: 'VERGÜENZA', n: 'CONFUSIÓN', m: 'LLANTO',
  4: 'DESESPERACIÓN', 5: 'NÁUSEA', 6: 'BURLA', 7: 'SOSPECHA', 8: 'ARROGANCIA', 9: 'AGOTAMIENTO', 0: 'VÉRTIGO',
  g: null };
// LUZ: emociones positivas con Mayús + la misma tecla
const TECLAS_LUZ = { q: 'ALEGRÍA', w: 'EUFORIA', e: 'TERNURA', r: 'AMOR', t: 'SERENIDAD', y: 'ALIVIO', u: 'ESPERANZA', i: 'MARAVILLA', o: 'ORGULLO',
  s: 'GRATITUD', d: 'CURIOSIDAD', f: 'DIVERSIÓN', j: 'SATISFACCIÓN', k: 'INSPIRACIÓN', l: 'COMPLICIDAD', g: null };
// AJUSTES: lo que se deja puesto en la consola sigue ahí al volver a abrir la app
const AJ = 'rostro.ajustes', GUARDA = ['vol', 'bri', 'ambient', 'seguro', 'fx', 'vista', 'amp', 'autoTipo', 'res', 'cam'];
try { const g = JSON.parse(localStorage.getItem(AJ) || '{}'); for (const k of GUARDA) if (g[k] != null && typeof g[k] === (k === 'cam' ? 'string' : typeof S[k])) S[k] = k === 'fx' ? Object.assign({}, S.fx, g.fx) : g[k]; } catch (e) { /* sin memoria: arranca con lo de fábrica */ }
let gT = 0; const guardar = () => { clearTimeout(gT); gT = setTimeout(() => { try { localStorage.setItem(AJ, JSON.stringify(Object.fromEntries(GUARDA.map(k => [k, S[k]])))); } catch (e) { /* sin memoria */ } }, 300); };
let esc, snd, ctx, reloj; const esp = crearEspejo(); let espOn = false;

// ---------------------------------------------------------------- arranque
$('go').onclick = async () => {
  $('go').classList.add('off'); $('bootbar').classList.add('on');
  const log = (m, p) => { $('bootlog').textContent = m; if (p != null) $('bootfill').style.transform = `scaleX(${p})`; };
  try {
    log('PREPARANDO EL SONIDO', 0.15);
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0.12, sampleRate: 48000 });
    // arrancando sola en un navegador, el sonido puede pedir un clic: entonces vuelve el botón
    await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 3000))]); if (ctx.state !== 'running') throw new Error('el navegador pide un clic para el sonido');
    snd = crearSonido(ctx, await cargarBanco(ctx)); reloj = crearReloj(ctx); snd.volumen(S.vol); snd.ambiente(S.ambient);
    log('MODELANDO EL ROSTRO', 0.4);
    esc = await crearEscena($('c'), '#FF1A1A'); esc.fx(S.fx); esc.vista(S.vista); esc.seguro(S.seguro);
    $('c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(reiniciar, 1500); });
    log('CALENTANDO LA LUZ', 0.85);
    tamano(); esc.pose(pose('REPOSO'), 0); esc.calentar(); rit.pantalla(await medirRefresco()); await cal.escoger(esc); esc.render(0, 0);
    log('', 1);
    $('boot').classList.add('off');
    const q = new URLSearchParams(location.search);
    if (q.get('modo') === 'manual') setModo('manual'); else if (q.get('modo') === 'espejo') setModo('espejo');
    nueva(q.get('pieza') || null);
    if (S.museo) proyectar();
    // el cerebro de la obra lo marca un worker: el navegador no lo frena aunque la consola quede tapada
    // por la proyección o minimizada (requestAnimationFrame sí se para). La vista previa va aparte.
    try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 14);'], { type: 'text/javascript' }))); wk.onmessage = pulso; }
    catch (err) { setInterval(pulso, 14); }
    requestAnimationFrame(pintar);
  } catch (e) {
    console.error(((e)=>!document.createElement('canvas').getContext('webgl2')||/webgl|shader|context|gpu|gl_|framebuffer|texture/i.test(String(e&&(e.message||e))))(e) ? '[ROSTRO_GPU_FALLO]' : '[ROSTRO_ERROR]', e); $('bootlog').classList.add('err'); log('NO SE PUDO ARRANCAR: ' + (e && e.message || e)); $('go').classList.remove('off');
    if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    if (S.museo) setTimeout(() => $('go').classList.contains('off') || $('go').click(), 10000);   // en sala no hay nadie para pulsar: lo reintenta sola
  }
};
// recarga la consola y vuelve a arrancar sola (si el sistema se lleva la gráfica o el sonido no vuelve)
function reiniciar() { const u = new URL(location.href); u.searchParams.set('arranca', '1'); location.replace(u); }

// ---------------------------------------------------------------- piezas
function nueva(code, fromHist = false) {
  code = (code || nuevoCodigo()).toUpperCase();
  const prev = S.P, prevAcc = prev && S.accNow;
  const opts = { evitar: prevAcc };
  if (S.modo === 'manual') { if (S.estilo) opts.estilo = S.estilo; if (S.acc) opts.acc = S.acc; if (S.emo) opts.emo = S.emo; }
  // AUTOMÁTICO · CONTINUO: un paso sin cortes por todas las expresiones; el siguiente empieza justo donde acaba este
  // ESPEJO usa el mismo paso: sin nadie delante, la obra es la del AUTOMÁTICO
  const cont = S.modo !== 'manual' && S.autoTipo === 'continuo';
  const sigue = !!(prev && prev.continuo && S.modo !== 'manual' && S.autoTipo === 'continuo' && !fromHist && ctx.currentTime - S.t0 >= prev.dur - 0.1);
  if (cont) { opts.continuo = true; opts.primera = !sigue; if (prev && prev.orden) opts.desde = prev.orden[prev.orden.length - 1]; }
  S.P = crearPieza(code, opts);
  S.t0 = sigue ? S.t0 + prev.dur : ctx.currentTime + 0.25; S.si = 0;
  S.piezaMsg = { type: 'pieza', id: ++S.piezaN, code, opts, seed: code.charCodeAt(0) * 31 + code.charCodeAt(1), intensidad: S.seguro ? 0.9 : 1, sigue,
    start: performance.timeOrigin + performance.now() - (reloj.ahora(performance.now()) - S.t0 - LAT()) * 1000 };
  S.an = crearAnimador(S.P, S.piezaMsg.seed, S.piezaMsg.intensidad, sigue ? S.an : null);
  if (typeof salCh !== 'undefined') salCh.postMessage(S.piezaMsg);
  snd.pieza(S.P, S.t0);
  const imp = S.P.events.find(e => e.k === 'impact'); if (imp) snd.oleaje(S.t0 + imp.t - S.P.BAR, S.t0 + imp.t);
  S.accNow = accAt(S.P, 0); esc.acento(S.accNow);
  if (!fromHist) { S.hist = S.hist.slice(0, S.hi + 1); S.hist.push(code); S.hi = S.hist.length - 1; }
  registrar(S.P);
  pintarPieza();
}
function pintarPieza() {
  const P = S.P;
  $('chCode').textContent = P.code; $('chSt').textContent = P.estilo; $('chBpm').textContent = P.bpm;
  $('inCode').value = P.code; $('pieceRef').textContent = P.estilo;
  $('bigName').textContent = P.arco.slice(0, 3).join(' · ');
  $('bigIdea').textContent = P.continuo
    ? `${P.orden.length} expresiones sin cortes · ${Math.round(P.dur / 60 * 10) / 10} min · ${P.orden.slice(0, 4).map(e => e.toLowerCase()).join(' → ')} …`
    : `${ESTILOS[P.estilo].idea} · ${Math.round(P.dur)} s · eco: ${P.arco[3].toLowerCase()}`;
  document.documentElement.style.setProperty('--acc', P.acc);
  [...$('swAcc').children].forEach(b => b.classList.toggle('on', b.dataset.c === P.acc));
  // línea de tiempo con los actos
  const tl = $('tl'); tl.innerHTML = '<i id="tlBar"></i>';
  if (P.continuo) for (const s of P.segs) { const x = (s.t0 / P.dur) * 100; tl.insertAdjacentHTML('beforeend', `<em style="left:${x}%"></em>`); }
  else for (const [t, n] of P.acts) { const x = (t / P.dur) * 100; tl.insertAdjacentHTML('beforeend', `<em style="left:${x}%"></em><span style="left:${x}%">${n}</span>`); }
}
const REG = [];
function registrar(P) {
  const h = new Date(); REG.unshift({ code: P.code, estilo: P.estilo, arco: P.arco.join('/'), hora: h.toLocaleTimeString('es-ES', { hour12: false }) });
  if (REG.length > 200) REG.pop();
  $('nLog').textContent = REG.length;
  $('listLog').innerHTML = REG.slice(0, 40).map(r => `<div><i>${r.hora}</i><button class="go" data-c="${r.code}">${r.code} · ${r.estilo}</button><i>${r.arco}</i></div>`).join('');
}
$('listLog').onclick = (e) => { const b = e.target.closest('button[data-c]'); if (b) nueva(b.dataset.c); };
$('bCsv').onclick = () => {
  const csv = 'hora,pieza,estilo,arco\n' + REG.map(r => [r.hora, r.code, r.estilo, r.arco].join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'rostro-registro.csv'; a.click();
};

// ---------------------------------------------------------------- bucle
let last = 0, lastShot = '', lastPreview = 0;
const rit = crearRitmo(), cal = crearCalidad(rit);
const salCh = new BroadcastChannel('rostro-salida');
salCh.onmessage = (e) => { if (e.data && e.data.type === 'vivo') { if (e.data.id !== S.piezaN && S.piezaMsg) salCh.postMessage(S.piezaMsg); S.salidaVista = performance.now(); S.salidaInfo = e.data; if (!S.salida) { S.salida = true; $('bProj').classList.add('on'); esc.nivel(VISTA_MINI); tamano(); } } };
let fadeOut = 1, tVivo = 0, tMsg = 0;
// con la vista en pantalla, cada fotograma calcula su propio instante; el worker solo entra cuando el navegador la frena o la tapa
const pulso = () => { const t = performance.now(); if (t - last > (S.salida ? 26 : 45)) logica(t); };
const LAT = () => Math.min(0.2, ctx.outputLatency || ctx.baseLatency || 0);

let V = null; // último estado calculado (lo dibuja la vista previa)
function logica(ts) {
  if (!S.P) return;
  if (ts <= last) return; const dt = last ? (ts - last) / 1000 : 0; last = ts;
  vigilar(dt);
  if (S.salida && performance.now() - S.salidaVista > 6000) { S.salida = false; $('bProj').classList.remove('on'); esc.nivel(cal.N); tamano(); }
  const P = S.P, now = ctx.currentTime - S.t0;
  // sonido: programa los golpes que caen en los próximos 250 ms (el reloj es el del audio: sin deriva)
  while (S.si < P.events.length && P.events[S.si].t < now + 0.25) {
    const e = P.events[S.si++]; if (e.t >= now - 0.05) snd.golpe(e, S.t0 + e.t, P);
  }
  const tt = Math.max(0, reloj.ahora(ts) - S.t0 - LAT());   // la cara se mueve con el reloj alisado; los golpes, con el del sonido
  const st = S.an.avanzar(Math.min(tt, P.dur));
  if (S.seguro) { st.sweep *= 0.6; st.rim = Math.min(st.rim, 1.4); }
  // negro → negro: cada pieza entra y sale de la oscuridad
  const fadeP = P.continuo ? (P.primera ? Math.min(1, tt / 1.2) : 1) : Math.max(0, Math.min(1, tt / 1.2, (P.dur + 1.5 - tt) / 2.2));
  fadeOut += ((S.apagado ? 0 : 1) - fadeOut) * Math.min(1, dt * 1.2);
  const fade = fadeP * fadeOut;
  if (ts - tVivo > 45) { tVivo = ts; snd.vivo(st, ctx.currentTime, P.continuo ? 1 : Math.max(0, Math.min(1, (P.dur + 3 - tt) / 3))); }   // 20 veces por segundo: cada llamada mueve 60 parámetros del sonido
  if (P.continuo && tt >= P.dur) { nueva(); return; }
  if (!P.continuo && tt > P.dur + 2.6) { if (S.modo !== 'manual') nueva(); else nueva(P.code, true); return; }
  // en el continuo, el acento cambia con cada expresión (los entornos están en caché: sin tirón)
  const ac = accAt(P, tt); if (ac !== S.accNow) { S.accNow = ac; esc.acento(ac); document.documentElement.style.setProperty('--acc', ac); }
  const hayVista = !document.hidden;

  // ESPEJO: la cara del visitante manda sobre el arco de la pieza mientras está delante
  let pres = 0;
  if (espOn) {
    const r = esp.leer(Math.min(0.1, dt), S.amp); pres = r.presencia;
    S.an.externo(r.c, pres * 0.92, r.emo); S.extC = r.c; S.extEmo = r.emo;
    if (hudTick(ts, 'e')) { $('eCara').textContent = pres > 0.5 ? 'DELANTE' : 'NADIE'; $('eEmo').textContent = pres > 0.5 ? r.emocion : '—'; $('eMs').textContent = Math.round(esp.ms) + ' ms';
      $('eLvl').style.width = (pres * 100) + '%'; }
  }
  // tecla pulsada: manda sobre el arco de la pieza y sobre ESPEJO
  if (dt > 0 && dt < 0.5) S.teclaW += ((S.tecla ? 1 : 0) - S.teclaW) * Math.min(1, dt * 6);
  let ext = espOn && pres > 0.01 ? { c: S.extC, w: pres * 0.92, emo: S.extEmo } : null;
  if (S.teclaW > 0.01 && (S.tecla || S.teclaUlt)) {
    const em = S.tecla || S.teclaUlt;
    ext = { c: pose(em, 1.1), w: S.teclaW, emo: { [em]: 1.1 * S.teclaW } };
    S.an.externo(ext.c, ext.w, ext.emo);
  } else if (!espOn) S.an.externo(null, 0);
  let pl = S.an.plano(tt);
  // con alguien delante, planos frontales: un espejo se mira de frente
  if (pres > 0.5 && !FRONTAL.has(pl.name)) pl = { name: 'frente', since: pl.since, at: pl.at };
  // la salida calcula la pieza por su cuenta: aquí solo va el reloj (en tiempo de pared) y la sala
  const msg = { type: 'reloj', code: P.code, start: performance.timeOrigin + performance.now() - (reloj.ahora(performance.now()) - S.t0 - LAT()) * 1000, // compensa la latencia de salida del audio
    fadeOut, bri: S.bri, seguro: S.seguro, ext, forzarMedio: pres > 0.5, fx: S.fx, vista: S.vista, res: S.res };
  if (ext || ts - tMsg > 90) { tMsg = ts; salCh.postMessage(msg); }

  V = { st, pl, tt, fade };
  const hud = hayVista && hudTick(ts);
  if (hud) {
    $('chAct').textContent = st.act;
    const top = Object.entries(st.emo).sort((a, b) => b[1] - a[1])[0];
    $('chEmo').textContent = top && top[1] > 0.05 ? top[0] : 'REPOSO';
    $('tagTxt').textContent = `${pl.name.toUpperCase()} · ${st.act}`;
    const bar = $('tlBar'); if (bar) bar.style.width = (Math.min(1, tt / P.dur) * 100) + '%';
  }
}

// INFORME: al pulsar en FPS se copia lo que hace falta para saber por qué va lenta en un ordenador concreto
const porSoftware = (g) => /swiftshader|llvmpipe|basic render|software/i.test(g || '');
$('bInf').onclick = async () => {
  const i = S.salida && S.salidaInfo, tx = ['ROSTRO · informe', `gráfica: ${(i ? i.gpu : esc.gpu)}${porSoftware(esc.gpu) ? ' (SIN ACELERACIÓN)' : ''}`,
    `consola: ${Math.round(cal.fps)} fps · Q${cal.n} · ${Math.round(rit.hz)} Hz · tarde ${cal.caidos}% · ms ${cal.medidas.join('/')} · ${$('c').width}×${$('c').height}`,
    i ? `proyector: ${i.fps} fps · Q${i.nivel} · ${i.hz} Hz · tarde ${i.caidos}% · ms ${(i.medidas || []).join('/')} · ${i.w}×${i.h}` : 'proyector: cerrado',
    `sonido: latencia ${Math.round(LAT() * 1000)} ms · tropiezos ${reloj.tropiezos} · ${S.ambient ? 'AMBIENT' : 'BASE'}`, `núcleos ${navigator.hardwareConcurrency} · pantalla ${screen.width}×${screen.height} ×${devicePixelRatio}`].join('\n');
  try { await navigator.clipboard.writeText(tx); $('chFps').textContent = 'INFORME COPIADO'; } catch (e) { prompt('Informe', tx); }
};

// VIGILANCIA: una sala funciona sola todo el día. Cada segundo mira que el sonido corra y que el proyector siga vivo
let vT = 0, vAudio = -1, vParado = 0;
function vigilar(dt) {
  vT += dt; if (vT < 1) return; const paso = Math.min(vT, 5); vT = 0;
  if (ctx.currentTime === vAudio) { vParado += paso; if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (vParado > 20 && S.museo) reiniciar(); }
  else { vParado = 0; vAudio = ctx.currentTime; }
  const ya = performance.now(); if (S.museo && !S.salida && ya - tAbre > 45000 && ya - S.salidaVista > 20000) proyectar();   // se cerró o se colgó la salida: la vuelve a abrir
}

// vista previa: solo dibuja. Con la SALIDA abierta es una foto por plano
const VISTA_MINI = { opt: false };
function pintar(ts) {
  requestAnimationFrame(pintar);
  if (!S.P) return;
  let dt;
  // proyectando, la gráfica es para el proyector: aquí solo se dibuja una imagen en cada corte de plano, donde un respingo no se ve
  if (S.salida) { if (ts - lastPreview < 400) return; const k = V && V.pl.name + V.pl.at; if (!V || (k === lastShot && ts - lastPreview < 20000)) return; lastShot = k; lastPreview = ts; } else { dt = rit.toca(ts); if (!dt) return; }
  logica(ts); if (!V) return;
  if (!S.salida) {
    // calidad automática: baja por pasos y vuelve a subir cuando se despeja; solo en un corte de plano
    const corte = V.pl.name + V.pl.at !== lastShot; lastShot = V.pl.name + V.pl.at;
    if (cal.paso(dt, corte)) esc.nivel(cal.N);
    if (hudTick(ts, 'f')) $('chFps').textContent = Math.round(cal.fps) + (cal.n ? ` · Q${cal.n}` : '') + (porSoftware(esc.gpu) ? ' · SIN GRÁFICA' : '');
  } else { const i = S.salidaInfo; $('chFps').textContent = i && i.w ? `PROYECTOR ${i.fps} · ${Math.round(i.w * i.k)}×${Math.round(i.h * i.k)}${i.nivel ? ` · Q${i.nivel}` : ''}` : 'EN EL PROYECTOR'; }
  const { st, pl, tt, fade } = V;
  esc.pose(st.c, tt, st.bumps, st.emo); esc.camara(pl.name, pl.since); esc.luz(st.rim, st.sweep, st.swx, S.bri); esc.render(tt, fade, st.glitch, st.speed, st.morphAge);
}

const FRONTAL = new Set(['medio', 'macro', 'boca', 'ojo', 'lejos', 'frente', 'ojos']);
const hudT = {}; function hudTick(ts, k = 'a') { if (ts - (hudT[k] || 0) > 200) { hudT[k] = ts; return true; } return false; }

function tamano() {
  const v = $('c'), r = v.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2) * (S.salida ? 0.4 : 1), px = r.width * r.height * dpr * dpr, k = Math.min(1, Math.sqrt(1.3e6 / px));   // la vista previa nunca pide más que un 900p
  esc.tamano(r.width * dpr * k, r.height * dpr * k);
}
addEventListener('resize', () => esc && tamano());

// ---------------------------------------------------------------- controles
function setAuto(tipo) {
  S.autoTipo = tipo; [...$('segAuto').children].forEach(b => b.classList.toggle('on', b.dataset.a === tipo));
  guardar();
  if (S.modo === 'auto') { setModo('auto'); if (S.P && !!S.P.continuo !== (tipo === 'continuo')) nueva(); }
}
$('segAuto').onclick = (e) => { const b = e.target.closest('button'); if (b) setAuto(b.dataset.a); };
function setModo(m) {
  S.modo = m; [...$('segMode').children].forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('chMode').textContent = { auto: 'AUTOMÁTICO', manual: 'MANUAL', espejo: 'ESPEJO' }[m];
  $('boxManual').classList.toggle('hide', m !== 'manual');
  $('boxAuto').classList.toggle('hide', m !== 'auto');
  $('boxEsp').classList.toggle('hide', m !== 'espejo');
  $('modeNote').textContent = {
    auto: S.autoTipo === 'continuo'
      ? 'CONTINUO: un paso sin cortes por todas las expresiones, de la más oscura a la más luminosa y vuelta, con un golpe plástico en cada cambio (la materia se estira, se retuerce y rebota) y ráfagas de caras. Nunca se repite el orden.'
      : 'PIEZAS: nacen solas y se suceden de negro a negro, sin repetir acento seguido. Cada una tiene su arco: tensión, ruptura y eco.',
    manual: 'Elige emoción, estilo y acento. La pieza se repite hasta pulsar NUEVA.',
    espejo: 'La cabeza copia la cara de quien tiene delante y la lleva al extremo. El ritmo y los golpes siguen; sin nadie delante, vuelve al AUTOMÁTICO.' }[m];
  if (m === 'espejo' && !espOn) encenderEspejo(); else if (m !== 'espejo' && espOn) apagarEspejo();
}
let reCam = 0;
const reintentaCam = () => { clearTimeout(reCam); reCam = setTimeout(() => { if (S.modo === 'espejo' && !espOn) encenderEspejo(); }, 8000); };
async function encenderEspejo(deviceId = S.cam) {
  clearTimeout(reCam);
  try {
    const di = s => { $('eCam').textContent = s.toUpperCase(); };
    const fin = () => { espOn = false; S.an && S.an.externo(null, 0); $('ledEsp').className = 'led err'; $('eCam').textContent = 'CÁMARA DESCONECTADA · REINTENTANDO'; reintentaCam(); };
    let v; try { v = await esp.arrancar(deviceId, di, fin); } catch (e) { if (!deviceId) throw e; v = await esp.arrancar(null, di, fin); }  // la elegida no está: usa la que haya
    if (S.modo !== 'espejo') { apagarEspejo(); return; }
    espOn = true; $('ledEsp').className = 'led on';
    const pv = $('camPrev'); pv.srcObject = v.srcObject; pv.play().catch(() => {});
    const cams = await esp.camaras(); const sel = $('selCam');
    sel.innerHTML = cams.map((c, i) => `<option value="${c.deviceId}">${(c.label || 'CÁMARA ' + (i + 1)).toUpperCase()}</option>`).join(''); $('rowCam').classList.toggle('hide', cams.length < 2);
    const uso = v.srcObject.getVideoTracks()[0]; const did = uso && uso.getSettings().deviceId; if (did) sel.value = did;
  } catch (e) { console.error(e); $('eCam').textContent = 'SIN CÁMARA: ' + (e && e.name || e) + ' · REINTENTANDO'; $('ledEsp').className = 'led err'; reintentaCam(); }
}
function apagarEspejo() { esp.parar(); espOn = false; S.an && S.an.externo(null, 0); $('ledEsp').className = 'led'; $('eCam').textContent = 'APAGADA'; }
$('selCam').onchange = () => { S.cam = $('selCam').value; guardar(); esp.parar(); espOn = false; encenderEspejo(S.cam); };
$('bCam').onclick = () => { S.verCam = !S.verCam; $('bCam').classList.toggle('on', S.verCam); $('camPrev').classList.toggle('hide', !S.verCam); };
$('segMode').onclick = (e) => { const b = e.target.closest('button'); if (b) { setModo(b.dataset.m); } };
$('bNew').onclick = () => nueva();
$('inCode').onkeydown = (e) => { if (e.key === 'Enter') nueva($('inCode').value.trim()); e.stopPropagation(); };
$('bPrev').onclick = () => { if (S.hi > 0) { S.hi--; nueva(S.hist[S.hi], true); } };
$('bNext').onclick = () => { if (S.hi < S.hist.length - 1) { S.hi++; nueva(S.hist[S.hi], true); } else nueva(); };
$('swAcc').innerHTML = ACENTOS.map(c => `<button data-c="${c}" style="--c:${c}" title="${c}"><i></i></button>`).join('');
$('swAcc').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.acc = b.dataset.c; if (S.modo !== 'manual') setModo('manual'); nueva(S.P.code, true); };
$('emoList').innerHTML = ['AL AZAR', ...Object.keys(EMOCIONES).filter(e => e !== 'REPOSO')].map(e => `<button data-e="${e}">${e}</button>`).join('');
$('emoList').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.emo = b.dataset.e === 'AL AZAR' ? null : b.dataset.e; [...$('emoList').children].forEach(x => x.classList.toggle('on', x === b)); nueva(); };
$('segSt').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.estilo = b.dataset.s === 'AZAR' ? null : b.dataset.s; [...$('segSt').children].forEach(x => x.classList.toggle('on', x === b)); nueva(); };
$('segAud').onclick = (e) => { const b = e.target.closest('button'); if (b) setAmbient(b.dataset.a === '1'); };
function setAmbient(on) { S.ambient = on; guardar(); snd && snd.ambiente(on); [...$('segAud').children].forEach(x => x.classList.toggle('on', (x.dataset.a === '1') === on)); $('chAud').textContent = on ? 'BASE + AMBIENT' : 'BASE'; }
const rng = (id, out, fn) => { const r = $(id); const set = () => { r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); $(out).textContent = r.value; fn(+r.value); guardar(); }; r.oninput = set; set(); };
$('rVol').value = Math.round(S.vol * 100); $('rBri').value = Math.round(S.bri * 100); $('rAmp').value = Math.round(S.amp * 100);
rng('rVol', 'oVol', v => { S.vol = v / 100; snd && snd.volumen(S.vol); });
rng('rBri', 'oBri', v => { S.bri = v / 100; });
rng('rAmp', 'oAmp', v => { S.amp = v / 100; });
$('bSafe').onclick = () => { S.seguro = !S.seguro; $('bSafe').classList.toggle('on', S.seguro); esc && esc.seguro(S.seguro); guardar(); };
$('bSafe').classList.toggle('on', S.seguro);
function setRes(v) { S.res = v; [...$('segRes').children].forEach(b => b.classList.toggle('on', +b.dataset.r === v)); guardar(); }
$('segRes').onclick = (e) => { const b = e.target.closest('button'); if (b) setRes(+b.dataset.r); };
setRes([1080, 1440, 2160].includes(S.res) ? S.res : 1080);
$('bFab').onclick = () => { try { localStorage.removeItem(AJ); } catch (e) { /* nada */ } clearTimeout(gT); if (ctx) reiniciar(); else location.reload(); };
$('bBlack').onclick = () => apagar();
function apagar() { S.apagado = !S.apagado; $('bBlack').classList.toggle('on', S.apagado); snd && snd.silencio(S.apagado); }
$('bProj').onclick = () => proyectar();
// la salida va en su propio proceso (noopener): la consola ya no le roba tiempo al proyector. Si ya está viva, no abre otra
let tAbre = -1e9;
function proyectar() { if ((S.salida && performance.now() - S.salidaVista < 6000) || performance.now() - tAbre < 15000) return; tAbre = performance.now(); window.open('salida.html', 'rostro-salida', 'popup,width=1280,height=720,noopener'); }
$('bShot').onclick = captura;
function captura() { const a = document.createElement('a'); a.href = esc.renderer.domElement.toDataURL('image/png'); a.download = `rostro-${S.P.code}.png`; a.click(); }
$('bHelp').onclick = () => $('help').classList.toggle('on');
$('help').onclick = () => $('help').classList.remove('on');
function solo() { S.solo = !S.solo; document.body.classList.toggle('solo', S.solo); setTimeout(tamano, 50); }

function tecla(k, luz = false) {
  const em = luz ? TECLAS_LUZ[k] : TECLAS[k];
  if (em === null) { S.tecla = null; } else { S.tecla = em; S.teclaUlt = em; S.an.golpe(em); salCh.postMessage({ type: 'golpe', emo: em }); }
  [...$('teclas').children].forEach(b => b.classList.toggle('on', !luz && b.dataset.k === k && em !== null));
  [...$('teclasLuz').children].forEach(b => b.classList.toggle('on', luz && b.dataset.k === k && em !== null));
  $('chEmo').textContent = em || '—';
}
addEventListener('keydown', (e) => {
  if (!esc || e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (!e.ctrlKey && !e.metaKey && !e.altKey && k.length === 1) {
    const kl = k.toLowerCase();
    if (e.shiftKey && kl in TECLAS_LUZ) { if (!e.repeat) tecla(kl, true); return; }
    if (!e.shiftKey && kl in TECLAS) { if (!e.repeat) tecla(kl); return; }
  }
  if (k === '1') setModo('auto'); else if (k === '2') setModo('manual'); else if (k === '3') setModo('espejo');
  else if (k === ' ') { e.preventDefault(); nueva(); }
  else if (k === 'ArrowLeft') $('bPrev').click(); else if (k === 'ArrowRight') $('bNext').click();
  else if (k === 'p' || k === 'P') proyectar(); else if (k === 'h' || k === 'H') solo();
  else if (k === 'b' || k === 'B') apagar(); else if (k === 'a' || k === 'A') setAmbient(!S.ambient);
  else if (k === 'Tab') { e.preventDefault(); setVista(VISTAS[(VISTAS.indexOf(S.vista) + 1) % VISTAS.length]); }
  else if (k === 'c' || k === 'C') captura(); else if (k === '?') $('help').classList.toggle('on');
  else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); const r = $('rVol'); r.value = Math.max(0, Math.min(100, +r.value + (k === 'ArrowUp' ? 5 : -5))); r.oninput(); }
});
// orden de pantalla (las claves numéricas de un objeto se reordenan solas)
const ORDEN_TECLAS = 'qwertyuiosdfjklzxvnm4567890g'.split('');
$('teclas').innerHTML = ORDEN_TECLAS.map(k => [k, TECLAS[k]]).map(([k, em]) => `<button data-k="${k}"><b>${k.toUpperCase()}</b>${em || 'SOLTAR'}</button>`).join('');
$('teclas').onclick = (e) => { const b = e.target.closest('button'); if (b && esc) tecla(b.dataset.k); };
$('teclasLuz').innerHTML = 'qwertyuiosdfjklg'.split('').map(k => `<button data-k="${k}"><b>⇧${k.toUpperCase()}</b>${TECLAS_LUZ[k] || 'SOLTAR'}</button>`).join('');
$('teclasLuz').onclick = (e) => { const b = e.target.closest('button'); if (b && esc) tecla(b.dataset.k, true); };
// VISTA: NORMAL, CÓDIGO (la piel es el código que la mueve), VECTORES (campo de fuerzas) o AUTO (cambia sola en los cambios)
const VISTAS = ['auto', 'normal', 'codigo', 'vectores'];
function setVista(v) { S.vista = v; guardar(); esc && esc.vista(v); [...$('segVista').children].forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
$('segVista').onclick = (e) => { const b = e.target.closest('button'); if (b) setVista(b.dataset.v); };
setVista(VISTAS.includes(S.vista) ? S.vista : 'auto');
// FX: interruptores (por defecto, todos activos); la salida los recibe en el reloj
const FXN = { glitch: 'GLITCH EN LOS GOLPES', estela: 'ESTELA', atmos: 'ATMÓSFERA Y HACES', destellos: 'DESTELLOS', laser: 'LÁSER', doble: 'DOBLE EXPOSICIÓN', lente: 'LENTE', esquirlas: 'ESQUIRLAS' };
$('fxList').innerHTML = Object.entries(FXN).map(([k, n]) => `<button class="tbtn${S.fx[k] ? ' on' : ''}" data-fx="${k}">${n}</button>`).join('');
$('fxList').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.fx; S.fx[k] = !S.fx[k]; b.classList.toggle('on', S.fx[k]); esc && esc.fx(S.fx); guardar(); };
[...$('segAuto').children].forEach(b => b.classList.toggle('on', b.dataset.a === S.autoTipo));
setModo('auto'); setAmbient(S.ambient);
// MODO INSTALACIÓN (?museo) y tras una recarga de emergencia (?arranca): empieza sola, sin que nadie pulse
{ const q = new URLSearchParams(location.search); S.museo = q.has('museo'); if (S.museo || q.has('arranca')) $('go').click(); }
