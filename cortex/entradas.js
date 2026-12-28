// VØID_LOOM · CORTEX — entradas.js
// Dedos o ratón, teclado, DDJ-200 y la voz de la sala. Todas acaban en los mismos gestos.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function tactil(cv, I, IM, ya) {
  const xy = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} I.mano(e.pointerId, ...xy(e), ya(), IM); });
  cv.addEventListener('pointermove', (e) => { if (I.manos.has(e.pointerId)) for (const c of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e].slice(-3) : [e]) I.mueve(e.pointerId, ...xy(c), ya(), IM); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, (e) => I.quita(e.pointerId, ya()));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); I.abre(I.abrirQ - e.deltaY * .0012, ya()); }, { passive: false });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
}
const FILA = 'qwertyuiopasdfghj';
export function teclado(I, ya, extra = {}) {
  let alt = 2; const ab = new Set();
  addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), t = ya(), n = FILA.indexOf(k);
    if (n >= 0) { ab.add(k); I.ultima = t; I.toca(n, alt, .8, t); } else if (k >= '1' && k <= '5') I.cable(+k - 1, t); else if (k === ' ') { e.preventDefault(); I.empiezaCarga(t, I.quiere ?? I.K, alt); } else if (e.key === 'ArrowUp') alt = Math.max(0, alt - 1); else if (e.key === 'ArrowDown') alt = Math.min(4, alt + 1); else if (e.key === 'ArrowRight') I.abre(I.abrirQ + .15, t); else if (e.key === 'ArrowLeft') I.abre(I.abrirQ - .15, t); else if (extra[k]) extra[k](t); });
  addEventListener('keyup', (e) => { if (e.key === ' ') I.sueltaCarga(ya()); });
}
// ---- Pioneer DDJ-200 (mismos mensajes que el mapeo de VØID_LOOM LIVE)
export async function ddj(I, S, ya) {
  if (!navigator.requestMIDIAccess) return false; let out = null, ok = false, pos = 4, alt = 2; const es = (p) => /DDJ-?200/i.test(p.name || '');
  const led = (st, n) => { if (out) try { out.send([st, n, 127]); setTimeout(() => { try { out.send([st, n, 0]); } catch (e) {} }, 140); } catch (e) {} }, ult = {};
  const msg = (st, n, v) => { const t = ya(), ty = st & 0xf0, ch = st & 15, on = ty === 0x90 && v > 0, off = ty === 0x80 || (ty === 0x90 && !v);
    if (ty === 0xb0) {
      if (ch < 2 && [0x21, 0x22, 0x29].includes(n)) { if (ch === 0) { const a = Math.round(pos); pos = cl(pos + (v - 64) * (n === 0x29 ? .5 : .05), 0, 16); const b = Math.round(pos); for (let i = a; i !== b;) { i += Math.sign(b - a); I.toca(i, alt, cl(.35 + Math.abs(v - 64) * .05, .35, .95), t + Math.abs(i - a) * .015, null, { n: .02 }); } } else I.abre(I.abrirQ + (v - 64) * .006, t); }   // jog A: recorre la noche · jog B: abre el cerebro
      else if (ch < 2 && n === 0x13) { if (ch === 0) { I.e = Math.max(.03, v / 127); I.ultima = t; } else alt = 4 - Math.min(4, Math.floor(v / 25.5)); }              // fader A: energía · fader B: altura de la mano
      else if (ch < 2 && [7, 0x0b, 0x0f].includes(n)) { const i = [[0, 1, 2], [3, 4, 4]][ch][[7, 0x0b, 0x0f].indexOf(n)]; S.v[i].lb.gain.setTargetAtTime(v / 64, t, .02); I.ultima = t; }   // EQ: nivel de cada cable
      else if (ch === 6 && n === 0x1f) I.abre(v / 127, t); return; }                                                                               // crossfader: abre el cerebro
    if (ch >= 7 && ch <= 10 && n < 8) { const B = ch > 8, sh = ch === 8 || ch === 10, id = 'd' + ch + n;
      if (!sh) { const i = (B ? 8 : 0) + n; if (on) { led(st, n); pos = i; ult[id] = t; I.toca(i, alt, .85, t); I.manos.set(id, { id, x: .5, y: .5, t, i, h: alt, P: null }); } else if (off) I.quita(id, t); }                    // pads: 16 láminas; mantener carga
      else if (on) { led(st, n); if (!B && n < 5) I.cable(n, t); else if (B) { const p = I.PLA[n % I.PLA.length]; I.quierePlano && I.quierePlano(p); } } return; }                          // SHIFT: cables y planos
    if (!on) return; if (n === 0x0b) { if (I.dormida) I.toca(4, 2, .8, t); else I.duerme(t); } else if (n === 0x0c) I.rompe(t); else if (n === 0x58) { I.empiezaCarga(t, Math.round(pos), alt); setTimeout(() => I.sueltaCarga(ya()), 3300); } };
  try { const a = await navigator.requestMIDIAccess(); const b = () => { a.inputs.forEach((i) => { i.onmidimessage = (e) => msg(e.data[0], e.data[1], e.data[2]); if (es(i)) ok = true; }); a.outputs.forEach((o) => { if (es(o)) out = o; }); }; b(); a.onstatechange = b; return ok; } catch (e) { return false; }
}
// ---- LA VOZ. Se analiza aquí, en el momento: no se graba, no se envía, no se guarda.
export async function voz(ac, I, ya) {
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
  const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; an.fftSize = 2048; an.smoothingTimeConstant = 0; src.connect(hp).connect(an);
  const x = new Float32Array(2048), F = new Float32Array(1024); let suelo = +(leer('cortex.suelo') || .12), lento = 0, alto = false, ug = -9, f0 = 0, desde = -1, hasta = -9, li = -1, cal = 0, cs = 0;
  const tono = () => { const y = new Float32Array(1024); for (let i = 0; i < 1024; i++) y[i] = (x[2 * i] + x[2 * i + 1]) / 2; const sr = ac.sampleRate / 2; let b = 0, bl = 0, e0 = 0; for (const v of y) e0 += v * v; if (e0 < 1e-5) return [0, 0]; for (let L = sr / 800 | 0; L < sr / 80; L++) { let s = 0, e1 = 0; for (let i = 0; i < 1024 - L; i++) { s += y[i] * y[i + L]; e1 += y[i + L] * y[i + L]; } const r = s / Math.sqrt(e0 * e1 + 1e-9); if (r > b) { b = r; bl = L; } } return bl ? [sr / bl, b] : [0, 0]; };
  return { calibra() { cal = 240; cs = 0; }, get suelo() { return suelo; },
    tick(nivelObra) { an.getFloatTimeDomainData(x); let s = 0; for (const v of x) s += v * v; const lv = cl((20 * Math.log10(Math.sqrt(s / 2048) + 1e-7) + 62) / 46), t = ya();
      if (cal) { cs = Math.max(cs * .995, lv); if (!--cal) { suelo = cl(cs + .06, .05, .7); guardar('cortex.suelo', suelo); } return; }
      lento = lento * .985 + lv * .015; const umb = Math.max(suelo, lento) + .16 * nivelObra, so = lv - umb;                       // la obra no se escucha a sí misma
      if (so > .15 && !alto && t - ug > .11) { alto = true; ug = t; an.getFloatFrequencyData(F); let a = 0, b = 1e-9; for (let i = 3; i < 700; i++) { const m = 10 ** (F[i] / 20); a += m * i; b += m; } const br = cl(a / b / 190); I.toca(Math.round(cl(I.K + (Math.random() - .5) * 9, 0, 16)), 4 - Math.min(4, br * 5 | 0), cl(so * 2.4, .35, 1), t + .004); }   // una palmada: grave abajo, brillante arriba
      if (so < .05) alto = false;
      const [f, c] = lv > umb ? tono() : [0, 0]; if (c > .86 && f) { if (desde < 0) desde = t; hasta = t; f0 = f0 ? f0 * .75 + f * .25 : f; const i = Math.round(cl(Math.log2(f0 / 95) / 2.4) * 16); if (t - desde > .16 && i !== li) { I.toca(i, 4, cl(.35 + lv * .5), t + .004, null, { n: .03 }); li = i; if (I.carga && I.carga.voz) I.carga.i = i; } if (t - desde > .8 && !I.carga) { I.empiezaCarga(t, i, 4); if (I.carga) I.carga.voz = 1; } }   // la voz recorre la noche con el tono; si la sostienes, carga
      else if (t - hasta > .2 && desde >= 0) { desde = -1; f0 = 0; li = -1; if (I.carga && I.carga.voz) I.sueltaCarga(t); } } };
}
export const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
