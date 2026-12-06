/* =====================================================================
   VØID_LOOM · DAEMON — ddj.js
   Pioneer DDJ-200 (mismos mensajes que el mapeo de VØID_LOOM LIVE) y cualquier teclado MIDI.
   DAEMON sigue componiendo solo; el controlador se toca por encima.
   · Pads deck A: 1 NOISE · 2 GLITCH · 3 MONOLITH · 4 saltar · 5 stutter · 6 tape-stop · 7 impacto · 8 puerta
   · Pads deck B: bombo · caja · hats · percusión · metal · gong · timbal · caja al revés (con el kit que suena)
   · Fader A: filtro · PLAY: pausa · CUE: impacto · SYNC: saltar sección
   · Teclado MIDI: cada nota dispara un golpe (Do bombo, Re caja, Mi hats, Fa perc, Sol metal, La gong, Si timbal)
   ===================================================================== */
'use strict';
const DDJ = (() => {
  let out = null, onPort = () => {};
  const isDDJ = p => !!p && /DDJ-?200/i.test(p.name || '');
  const HITS = ['kick', 'snare', 'hat', 'perc', 'metal', 'gong', 'timp', 'rev'];
  function led(st, n) { if (!out) return; try { out.send([st, n, 0x7f]); setTimeout(() => { try { out.send([st, n, 0]); } catch (e) {} }, 140); } catch (e) {} }
  function msg(A, st, n, v) {
    const type = st & 0xf0, ch = st & 0x0f, on = type === 0x90 && v > 0;
    if (type === 0xb0) {
      if (ch === 0 && n === 0x13) A.filter(250 * Math.pow(80, v / 127));          // fader A → filtro 250 Hz–20 kHz
      return;
    }
    if (!on) return;
    if (ch >= 7 && ch <= 10 && n <= 7) {                                          // pads (con o sin SHIFT)
      led(st, n);
      if (ch <= 8) [() => A.world('noise'), () => A.world('glitch'), () => A.world('monolith'), A.skip, A.stutter, A.tape, A.impact, () => DDJ.toggleGate(A)][n]();
      else A.hit(HITS[n], .6 + .4 * v / 127);
      return;
    }
    if (ch === 0 && n === 0x0b) return A.pause();                                 // PLAY
    if (ch === 0 && n === 0x0c) return A.impact();                                // CUE
    if (ch === 0 && n === 0x58) return A.skip();                                  // SYNC
    if (!(ch >= 7 && ch <= 10)) A.hit(HITS[[0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][n % 12]], .4 + .6 * v / 127);   // teclado MIDI genérico
  }
  let gate = false;
  return {
    toggleGate(A) { gate = !gate; A.gate(gate); },
    async start(A, cb) {
      onPort = cb || onPort;
      if (!navigator.requestMIDIAccess) return;
      try {
        const acc = await navigator.requestMIDIAccess();
        const bind = () => { let names = []; acc.inputs.forEach(i => { i.onmidimessage = e => msg(A, e.data[0], e.data[1], e.data[2] || 0); names.push(i.name); });
          out = null; acc.outputs.forEach(o => { if (isDDJ(o)) out = o; }); onPort(names); };
        bind(); acc.onstatechange = bind;
      } catch (e) {}
    },
  };
})();
