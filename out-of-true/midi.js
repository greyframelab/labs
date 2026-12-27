// OUT OF TRUE con la Pioneer DDJ-200 (mismos mensajes que VØID_LOOM LIVE, HOTPLUG y BLIND SPOT). En la web y en la app.
// Pads izquierdos 1-8: KICK SNARE HAT CUT METAL BASS SYNTH PAD, ponen o levantan la lámina · SHIFT + pad: reescribe esa voz
// Pads derechos 1-5 (mantener): FILTER CRUSH SPACE STUTTER LIFT · 6: NEXT · 7: REWRITE · 8: otra escena
// Jog izquierdo: desliza la lámina de la última voz tocada, y si la mueves rápido rasca
// Fader izquierdo: CHAOS · PLAY: AUTO / LIVE · CUE (mantener): LIFT ALL · SYNC: otro ángulo
'use strict';
{
const VO = ['kick', 'snare', 'hat', 'cut', 'metal', 'bass', 'synth', 'pad'], FX = ['filter', 'crush', 'space', 'stutter', 'lift']; let out = null;
const handle = (st, n, x) => {
  const O = window.OOT; if (!O) return; const ty = st & 0xf0, ch = st & 15;
  if (ty === 0xb0) { if (n === 0x13 && ch === 0) O.chaos(x / 127); else if (ch === 0 && (n === 0x21 || n === 0x22)) O.slide(null, (x - 64) / 640); return; }
  const down = ty === 0x90 && x > 0, up = ty === 0x80 || (ty === 0x90 && !x); if (!down && !up) return;
  if (ch >= 7 && ch <= 10 && n < 8) {
    const right = ch >= 9, shift = ch === 8 || ch === 10;
    if (right) { if (n < 5) O.perf(FX[n], down); else if (down) n === 5 ? O.next() : n === 6 ? O.dice() : O.scene(); return; }
    if (down) { const i = IX[VO[n]]; shift ? O.rewrite(i) : O.toggle(i); O.pick(i); } return;
  }
  if (n === 0x0c) { O.perf('lift', down); return; } if (!down) return;
  if (n === 0x0b) O.mode(!O.E.solo); else if (n === 0x58) O.look();
};
window.MIDIMSG = handle;
setInterval(() => { if (out && window.OOT) VO.forEach((k, i) => { try { out.send([0x97, i, OOT.E.V[IX[k]].on ? 127 : 0]); } catch (e) {} }); }, 200);
if (navigator.requestMIDIAccess) navigator.requestMIDIAccess().then(a => { const bind = () => { a.inputs.forEach(i => { i.onmidimessage = e => handle(e.data[0], e.data[1], e.data[2] || 0); }); out = null; a.outputs.forEach(o => { if (/DDJ-?200/i.test(o.name || '')) out = o; }); }; bind(); a.onstatechange = bind; }).catch(() => {});
}
