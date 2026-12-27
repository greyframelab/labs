// VØID_LOOM · FALLING APART · panel LED fisico (dos modulos HUB75 de 64x32 en fila: 128x32)
// La placa ESP32 no sabe nada de la obra: recibe fotogramas de 16 colores por USB y los enseña (panel/panel.ino).
// Aqui se dibuja el codigo en vivo con 21 letras por linea y se manda. Sin fogonazos: el texto nuevo entra a su brillo y ya.
(raiz => {
const W = 128, H = 32, BYTES = W * H / 2, FPS = 30, LARGO = 4 + 48 + BYTES + 2;
const COL = { fondo: [0, 0, 0], blanco: [158, 178, 199], gris: [92, 104, 120], cian: [0, 217, 255], magenta: [255, 20, 158], naranja: [255, 107, 15] };
const crc16 = (d, a, b) => { let c = 0xffff; for (let i = a; i < b; i++) { c ^= d[i] << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1 ^ 0x1021) & 0xffff : c << 1 & 0xffff; } return c; };

function crearLienzo(fuente) {
  const G = {}; for (const k in fuente) G[k] = [0, 2, 4, 6, 8, 10, 12].map(i => parseInt(fuente[k].substr(i, 2), 16));
  const px = new Uint8Array(W * H), pal = new Uint8Array(48); let np = 1;
  // el color con su brillo ocupa un hueco de la paleta; nunca hacen falta mas de 16
  const tinta = (c, k = 1) => { const v = c.map(x => Math.round(x * k)); for (let i = 0; i < np; i++) if (pal[i * 3] === v[0] && pal[i * 3 + 1] === v[1] && pal[i * 3 + 2] === v[2]) return i; if (np >= 16) return np - 1; pal.set(v, np * 3); return np++; };
  const limpia = () => { px.fill(0); pal.fill(0); np = 1; };
  const punto = (x, y, i) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = i; };
  const texto = (x, y, s, i) => { for (const ch of s) { const g = G[ch.toLowerCase()]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r] >> 4 - q & 1) punto(x + q, y + r, i); x += 6; } };
  return { px, pal, tinta, limpia, punto, texto };
}

// trama: 'N' 'A' 'F' secuencia · paleta 16xRGB · 4 bits por punto · crc16 de todo lo anterior desde la secuencia
function trama(L, seq, d = new Uint8Array(LARGO)) { d[0] = 78; d[1] = 65; d[2] = 70; d[3] = seq & 255; d.set(L.pal, 4); for (let i = 0; i < BYTES; i++) d[52 + i] = L.px[i * 2] << 4 | L.px[i * 2 + 1]; const c = crc16(d, 3, 52 + BYTES); d[52 + BYTES] = c >> 8; d[53 + BYTES] = c & 255; return d; }

// el mismo codigo que la tira de la obra, con las palabras justas para 21 letras
function lineas(B, { NC, pz, np }) {
  const o = 3 * B.n, E = [[o - .002, 'n = sha256(drand)', 'blanco'], [o - .001, '> ' + B.hash.slice(0, 18), 'magenta']];
  B.H.forEach(([t, h], j) => { const cs = []; for (let c = 0; c < NC; c++) if (B.hi[c] === j) cs.push(c);
    if (!cs.length) { E.push([o + t, `tick(${h})`, 'gris']); return; }
    const c = cs[Math.floor(h * 7) % cs.length], q = pz[c][Math.floor(h * 13 + j) % pz[c].length], v = B.T[c], a = v.map(Math.abs), x = a.indexOf(Math.max(...a)), nm = `${q[0]}.${String(q[1]).padStart(3, '0')}`;
    E.push([o + t, a[x] > .01 ? `${nm} ${'xyz'[x]}${v[x] >= 0 ? '+' : ''}${v[x].toFixed(1)}` : B.r === 7 ? nm + ' home' : nm + ' hold', h >= 1.6 ? ['magenta', 'cian', 'naranja'][x] : h >= .9 ? 'blanco' : 'gris']); });
  B.CUT.forEach(([t, c]) => E.push([o + t + .001, `camera(${c})`, 'blanco']));
  return E.sort((a, b) => a[0] - b[0]);
}
function dibuja(L, t, { B, P, oscuro, datos }) {
  L.limpia(); const f = t - 3 * B.n, N = B.num, gris = L.tinta(COL.gris, .8), cian = L.tinta(COL.cian, .55), apag = L.tinta([10, 14, 17]);
  // cabecera: de donde sale el numero (drand en vivo o archivo), su ronda y lo que falta para el siguiente
  L.texto(1, 0, `${N.live ? 'drand' : 'archive'} ${N.round}`, N.live ? cian : gris);
  const n = N.live ? 8 : 5, x0 = W - n * 4 + 1, q = Math.floor((1 - f / 3) * n + .999); for (let i = 0; i < n; i++) for (let y = 2; y < 5; y++) for (let x = 0; x < 3; x++) L.punto(x0 + i * 4 + x, y, i < q ? cian : apag);
  if (oscuro) { L.texto(1, 24, 'await next()' + (t % 1 < .5 ? '▮' : ''), L.tinta(COL.blanco)); return; }
  B.evp ||= lineas(B, datos); if (P) P.evp ||= lineas(P, datos);
  const V = [...(P ? P.evp.slice(-3) : []), ...B.evp].filter(e => e[0] <= t).slice(-3);
  V.forEach(([a, s, c], i) => { const ult = i === V.length - 1, ed = t - a, ty = ed > .06 ? s.length : Math.max(4, Math.floor(s.length * (ed + .02) / .08)); L.texto(1, 8 + 8 * i, s.slice(0, ty) + (ult && s.length < 21 ? '▮' : ''), L.tinta(COL[c], ult ? 1 : .55)); });
}

// ---------------------------------------------------------------- USB (WebSerial)
function crearPanel({ fuente, datos, aviso = () => {} }) {
  const L = crearLienzo(fuente), buf = [new Uint8Array(LARGO), new Uint8Array(LARGO)]; let k = 0, seq = 0, ult = -1, w = null, ocupado = false, puerto = null, estado = 'sin panel', abriendo = false, env = 0, salt = 0;
  const pon = e => { if (e !== estado) { estado = e; aviso(e); } };
  const suelta = async () => { const p = puerto, x = w; w = null; puerto = null; ocupado = false; try { x && x.releaseLock(); } catch (e) {} try { p && await p.close(); } catch (e) {} };
  async function abre(p) {
    if (abriendo || w) return !!w; abriendo = true; let rd = null;
    try {
      await p.open({ baudRate: 921600, bufferSize: 16384 }); puerto = p; pon('buscando la placa');
      // solo se le habla a la placa que se presenta: asi no se escribe en otro aparato por error
      rd = p.readable.getReader(); const dec = new TextDecoder(), fin = performance.now() + 5000; let s = '', ok = false;
      while (!ok && performance.now() < fin) { const r = await Promise.race([rd.read(), new Promise(z => setTimeout(z, 1500, null))]); if (!r) break; if (r.done) break; s = (s + dec.decode(r.value)).slice(-200); ok = s.includes('NOARCH 128x32'); }
      if (!ok) { await rd.cancel().catch(() => {}); rd.releaseLock(); pon('ese aparato no es el panel'); await suelta(); return false; }
      w = p.writable.getWriter(); pon('panel conectado');
      (async () => { try { for (;;) { const { done } = await rd.read(); if (done) break; } } catch (e) {} try { rd.releaseLock(); } catch (e) {} if (puerto === p) { await suelta(); pon('panel desconectado'); } })();
      return true;
    } catch (e) { try { rd && rd.releaseLock(); } catch (x) {} await suelta(); pon('no se puede abrir el puerto'); return false; } finally { abriendo = false; }
  }
  const S = typeof navigator !== 'undefined' && navigator.serial;
  const api = { L, get estado() { return estado; }, get conectado() { return !!w; }, get enviados() { return env; }, get saltados() { return salt; }, abre,
    // pide permiso (hace falta un clic o una tecla) y conecta
    async pide() { if (!S) { pon('este navegador no sabe hablar con el panel (usa Chrome, Edge o la app)'); return false; } if (w) return true; try { return await abre(await S.requestPort()); } catch (e) { return false; } },
    // vuelve a conectar solo con los aparatos que ya tenian permiso
    async busca() { if (!S || w || abriendo) return; for (const p of await S.getPorts()) if (await abre(p)) return; },
    pinta(t, e) { const c = Math.floor(t * FPS); if (c === ult) return; ult = c; dibuja(L, t, { ...e, datos }); if (!w) return; if (ocupado) { salt++; return; } ocupado = true; const b = buf[k ^= 1]; w.write(trama(L, seq++, b)).then(() => { ocupado = false; env++; }, () => { suelta(); pon('panel desconectado'); }); } };
  if (S) { api.busca(); setInterval(() => api.busca(), 5000); }
  return api;
}
// para verlo sin tenerlo: los mismos puntos, dibujados en un lienzo
function simula(L, cv) { const p = 8; if (cv.width !== W * p) { cv.width = W * p; cv.height = H * p; } const c = cv.getContext('2d'); c.fillStyle = '#040405'; c.fillRect(0, 0, cv.width, cv.height); for (let i = 0; i < W * H; i++) { const j = L.px[i] * 3, r = L.pal[j], g = L.pal[j + 1], b = L.pal[j + 2], on = r + g + b; c.fillStyle = on ? `rgb(${r},${g},${b})` : '#0b0c0e'; c.beginPath(); c.arc((i % W + .5) * p, (Math.floor(i / W) + .5) * p, p * .36, 0, 7); c.fill(); } }
const M = { W, H, LARGO, FPS, crc16, crearLienzo, trama, lineas, dibuja, crearPanel, simula };
if (typeof module !== 'undefined') module.exports = M; else raiz.PANEL = M;
})(typeof window !== 'undefined' ? window : globalThis);
