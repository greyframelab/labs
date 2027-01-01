/* UNHANDLED with a Pioneer DDJ-200, same messages as the other VØID_LOOM instruments. Web and desktop app.
   Left pads 1-8 (hold): SKIP FREEZE REVERSE TAPE RATE CRUSH DROP SCATTER. SHIFT + left pad: mute that voice
   Right pads 1-8: KICK SNARE HAT BREAK BASS STAB VOICE SUB
   Left jog: scratch the last bar. Left fader: size of the cut
   PLAY left: play / pause. PLAY right: AUTO / LIVE. CUE left: previous section. CUE right: next section. SYNC: new song */
'use strict';
{
let out = null;
const handle = (st, n, x) => {
  const U = window.UNH; if (!U) return; const ty = st & 0xf0, ch = st & 15;
  if (ty === 0xb0) { if (n === 0x13 && ch === 0) U.size(x / 127); else if (ch === 0 && (n === 0x21 || n === 0x22)) U.scratch((x - 64) / 900); return; }
  const down = ty === 0x90 && x > 0, up = ty === 0x80 || ty === 0x90 && !x; if (!down && !up) return;
  if (ch >= 7 && ch <= 10 && n < 8) { if (ch === 7) down ? U.press(n) : U.release(n); else if (ch === 8 && down) U.mute(n); else if (ch === 9 && down) U.hit(n); return; }
  if (!down) return; if (n === 0x0b) ch === 0 ? U.play() : U.mode(); else if (n === 0x0c) U.jump(ch === 0 ? -1 : 1); else if (n === 0x58) U.next();
};
window.MIDIMSG = handle;
setInterval(() => { if (!out || !window.UNH) return; const l = UNH.lit(); for (let i = 0; i < 8; i++) try { out.send([0x97, i, l.op === i ? 127 : 0]); } catch (e) {} }, 60);
if (navigator.requestMIDIAccess) navigator.requestMIDIAccess().then(a => { const bind = () => { a.inputs.forEach(i => { i.onmidimessage = e => handle(e.data[0], e.data[1], e.data[2] || 0); }); out = null; a.outputs.forEach(o => { if (/DDJ-?200/i.test(o.name || '')) out = o; }); }; bind(); a.onstatechange = bind; }).catch(() => {});
}
