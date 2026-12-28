// VØID_LOOM · NOBODY — los CUENCOS. Cada electrodo es un resonador afinado: el disparo lo golpea y él canta. Ocho del organoide y uno por cada uno de los 45.
class Cuencos extends AudioWorkletProcessor {
  constructor() { super(); this.q = []; this.V = []; this.g = [1, 1]; this.o = [1, 1]; this.e = 0; const NOTA = [32, 39, 44, 45, 51, 56, 57, 63], PAN = [-.15, .35, -.55, .6, -.75, .05, .7, -.4], VOL = [1, .9, .95, .75, .7, .8, .6, .5], SC = [0, 1, 5, 7, 8, 12, 13, 17, 19, 20], hz = (n) => 440 * 2 ** ((n - 69) / 12);
    const voz = (M, pan, bus, v) => { const a = (pan + 1) * Math.PI / 4; this.V.push({ M: M.map(([f, Q, g]) => { const r = Math.exp(-Math.PI * f / Q / sampleRate), th = 2 * Math.PI * f / sampleRate; return { a: 2 * r * Math.cos(th), b: -r * r, g: g * Math.sin(th), y1: 0, y2: 0 }; }), x: 0, l: Math.cos(a) * v, r: Math.sin(a) * v, bus, viva: 0 }); };
    for (let c = 0; c < 8; c++) voz([[1, 520, 1], [2.003, 700, .42], [2.76, 900, .16], [4.02, 1100, .09]].map(([m, q, g]) => { const f = hz(NOTA[c]) * m; return [f, q * (.6 + f / 500), g * Math.sqrt(m)]; }), PAN[c], 0, VOL[c]);
    for (let i = 0; i < 45; i++) { const f = hz(44 + SC[(i * 7) % 10] + (i % 4 === 1 ? 12 : 0)) * (1 + .002 * Math.sin(i * 7.3)); voz([[f, 1400, 1], [f * 2.002, 1800, .3]], ((i % 9) - 4) / 4.4, 1, .35); }
    this.port.onmessage = (e) => { const m = e.data; if (m.ev) { for (const x of m.ev) this.q.push(x); this.q.sort((a, b) => a[0] - b[0]); } if (m.g) this.o = m.g; if (m.calla) this.q = []; }; }
  process(_, sal) {
    const L = sal[0][0], R = sal[0][1], C = sal[1][0], N = L.length, t0 = currentFrame; let k = 0;
    for (let i = 0; i < N; i++) {
      const f = t0 + i; while (this.q.length && this.q[0][0] * sampleRate <= f) { const e = this.q.shift(), v = this.V[e[1]]; v.x += e[2]; v.viva = sampleRate * 9; if (e[1] < 8) this.c = e[2]; }
      this.g[0] += (this.o[0] - this.g[0]) * 4e-5; this.g[1] += (this.o[1] - this.g[1]) * 4e-5; let l = 0, r = 0;
      for (k = 0; k < this.V.length; k++) { const v = this.V[k]; if (!v.viva) continue; v.viva--; let y = 0; for (const m of v.M) { const z = v.x * m.g + m.a * m.y1 + m.b * m.y2; m.y2 = m.y1; m.y1 = z; y += z; } v.x = v.x < 1e-5 ? 0 : v.x * .9; y *= this.g[v.bus] * .016; l += y * v.l; r += y * v.r; }
      // hay organoides que no callan: su canto se contiene despacio, sin tocar a los discretos
      const p2 = l * l + r * r; this.e += (p2 - this.e) * (p2 > this.e ? 1.2e-5 : 5e-6); const k2 = Math.min(1, .115 / Math.sqrt(this.e + 1e-9)); l *= k2; r *= k2;
      L[i] = Math.tanh(l * 1.3) * .77; R[i] = Math.tanh(r * 1.3) * .77; const c = this.c || 0; C[i] = c * (Math.random() * 2 - 1); this.c = c < 1e-4 ? 0 : c * .9705;
    } return true;
  }
}
registerProcessor('cuencos', Cuencos);
