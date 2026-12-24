// VØID_LOOM · FALLING APART · los saltos de tiempo, sobre la mezcla entera y a la vez que en la imagen (a partir de SEVER · FRACTURE),
// los apagones en seco y un limitador al final.
class Fractura extends AudioWorkletProcessor {
  constructor() { super(); this.N = sampleRate * 3 | 0; this.b = [new Float32Array(this.N), new Float32Array(this.N)]; this.w = 0; this.q = []; this.ev = null; this.g = []; this.gv = 1; this.D = 144; this.dl = [new Float32Array(this.D), new Float32Array(this.D)]; this.lg = 1; this.i = 0; this.pk = new Float32Array(this.D);
    this.port.onmessage = ({ data: m }) => { const s0 = Math.round(m.at * sampleRate), n = Math.max(1, Math.round(m.dur * sampleRate)); if (m.k === 'dark') this.g.push([s0, s0 + n]); else { this.q.push({ k: m.k, s0, n, L: Math.max(32, Math.round((m.len || 0) * sampleRate)) }); this.q.sort((a, b) => a.s0 - b.s0); } }; }
  rd(b, p) { const N = this.N, i = Math.floor(p), f = p - i, a = b[(i % N + N) % N]; return a + (b[((i + 1) % N + N) % N] - a) * f; }
  process(inp, out) { const I = inp[0], O = out[0], n = O[0].length, N = this.N, D = this.D;
    for (let k = 0; k < n; k++) { const s = currentFrame + k, x = [I[0] ? I[0][k] : 0, I[1] ? I[1][k] : I[0] ? I[0][k] : 0], p = this.w % N; this.b[0][p] = x[0]; this.b[1][p] = x[1]; this.w++;
      while (!this.ev && this.q.length && this.q[0].s0 <= s) { const e = this.q.shift(); if (s - e.s0 < e.n) { this.ev = e; e.st = this.w - 1 - (s - e.s0); e.rp = e.st; } }
      const e = this.ev; if (e) { const t = s - e.s0; if (t >= e.n) this.ev = null; else { const ef = Math.min(1, t / 96, (e.n - t) / 96); let pos, g = 1; if (e.k === 'repeat') { const ph = t % e.L; pos = e.st - e.L + ph; g = .97 ** Math.floor(t / e.L) * Math.min(1, ph / 48, (e.L - ph) / 48); } else if (e.k === 'tape') { const r = 1 - t / e.n; e.rp += r; pos = e.rp; g = .25 + .75 * r; } else pos = e.st - t; for (let c = 0; c < 2; c++) x[c] = x[c] * (1 - ef) + this.rd(this.b[c], pos) * g * ef; } }
      while (this.g.length && this.g[0][1] <= s) this.g.shift(); const off = this.g.length && s >= this.g[0][0] - 60; this.gv += Math.max(-1 / 60, Math.min(1 / 60, (off ? 0 : 1) - this.gv)); x[0] *= this.gv; x[1] *= this.gv;
      const j = this.i; this.i = (j + 1) % D; const m = Math.max(Math.abs(x[0]), Math.abs(x[1])); this.pk[j] = m; if (m * this.lg > .84) this.obj = Math.min(this.obj || 1, .84 / m), this.hold = D; if (this.hold > 0) { this.hold--; this.lg += (this.obj - this.lg) * .045; } else { this.obj = 1; this.lg += (1 - this.lg) * .00018; }
      for (let c = 0; c < 2; c++) { const y = this.dl[c][j] * this.lg; this.dl[c][j] = x[c]; O[c][k] = Math.max(-.89, Math.min(.89, y)); } }
    return true; }
}
registerProcessor('fractura', Fractura);
