// VØID_LOOM · OVERHEAD — la PARTITURA: traduce lo que hace el director en gestos del motor de sonido.
// La usan la consola (en directo, con AudioContext) y la escucha de validación (OfflineAudioContext). Mismo código, mismo sonido.
export class Partitura {
  constructor(director, motor, aCtx) {   // aCtx(tAbs ms) → tiempo del contexto de audio (s)
    this.D = director; this.M = motor; this.aCtx = aCtx; this.hechos = new Set(); this.prevEl = new Map(); this.ultimoPaso = 0; this.ilum = 0;
  }
  tension(tAbs) {
    const m = this.D.momento(tAbs), s = (tAbs - m.t0) / 1000;
    if (m.tipo === 'DUENO') return s < 20 ? .25 + .75 * Math.min(1, s / 20) : Math.max(.12, 1 - (s - 22) / 6);
    if (m.tipo === 'CUENTA') return .3 + .4 * Math.min(1, s / 16);
    if (m.tipo === 'OBJETO') return .35 + .15 * Math.exp(-Math.pow((s - 6) / 2, 2));
    return .2 + .08 * Math.sin(tAbs / 23000);
  }
  // se llama cada ~250 ms con el reloj absoluto
  paso(tAbs) {
    const D = this.D, M = this.M;
    // 1 · capas continuas
    M.tick(this.aCtx(tAbs), { tension: this.tension(tAbs), iluminadas: this.ilum, espectro: .5 + .5 * Math.sin(tAbs / 41000) });
    // 2 · momentos: los gestos se programan con antelación (el reverso necesita 2,4 s antes del corte)
    for (const dt of [0, 3000]) {
      const m = D.momento(tAbs + dt), clave = m.tipo + m.t0;
      if (!this.hechos.has('rev' + clave) && m.t0 > tAbs) { this.hechos.add('rev' + clave); M.reverso(this.aCtx(m.t0), Math.min(2.4, (m.t0 - tAbs) / 1000)); }
      if (this.hechos.has(clave)) continue; this.hechos.add(clave);
      // si la sala arranca a mitad de un momento, lo que ya pasó no se programa (Web Audio no acepta tiempos pasados)
      const ya = M.ctx.currentTime + .03, fut = (x) => Math.max(ya, x);
      if (m.tipo === 'OBJETO' && this.aCtx(m.o.tz) > ya) M.destello(this.aCtx(m.o.tz));
      if (m.tipo === 'CUENTA' && this.aCtx(m.t1) > ya + 1) M.cuenta(fut(this.aCtx(m.t0)), Math.max(1, this.aCtx(m.t1) - fut(this.aCtx(m.t0))));
      if (m.tipo === 'DUENO' && this.aCtx(m.t0 + 22000) > ya + .5) { const a = fut(this.aCtx(m.t0 + 10000)), b = Math.max(a + .1, this.aCtx(m.t0 + 20000)); M.dueno(a, b, Math.max(b + .05, this.aCtx(m.t0 + 22000))); }
      if (m.tipo !== 'VIGILIA' && this.aCtx(m.t0) > ya) M.placa(this.aCtx(m.t0), 36.708 * 4 * 16 / 15, 6, .1, (Math.random() - .5));
    }
    if (this.hechos.size > 400) this.hechos = new Set([...this.hechos].slice(-200));
    // 3 · cada máquina iluminada que entra en el cielo de la sala (sube de 10°) es un paso
    if (tAbs - this.ultimoPaso >= 1000) { this.ultimoPaso = tAbs; const sb = D.sobreLaSala(tAbs); this.ilum = sb.iluminadas;
      const mudo = D.momento(tAbs).tipo === 'DUENO';
      for (const v of sb.vis) { const p = this.prevEl.get(v.s.id); if (p !== undefined && p < 10 && v.el >= 10 && v.luz > .5 && !mudo) M.paso(this.aCtx(tAbs) + Math.random() * .8, Math.sin(v.az * Math.PI / 180), .6, v.s.familia !== 'STARLINK');
        this.prevEl.set(v.s.id, v.el); } }
  }
  // la cuenta real (eventos del director)
  cuenta(ev) { this.M.contada(this.aCtx(ev.t), ev.n, ev.dn); }
}
