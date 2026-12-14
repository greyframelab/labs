// SEVER · FRACTURE — glitch processor (AudioWorklet)
// Ring buffer + scheduled glitch events: repeat (buffer stutter), tape (tape stop), rev (reverse grab).
// Continuous: crush bits / downsample, mix.
class Fracture extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'bits', defaultValue: 16, minValue: 2, maxValue: 16, automationRate: 'k-rate' },
      { name: 'down', defaultValue: 1, minValue: 1, maxValue: 40, automationRate: 'k-rate' },
      { name: 'crush', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }
    ];
  }
  constructor() {
    super();
    this.N = sampleRate * 4 | 0;
    this.L = new Float32Array(this.N);
    this.R = new Float32Array(this.N);
    this.w = 0;           // write head (absolute sample count)
    this.q = [];          // queued events
    this.ev = null;       // active event
    this.hl = 0; this.hr = 0; this.hc = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m.type === 'clear') { this.q = []; this.ev = null; return; }
      m.s0 = Math.round(m.at * sampleRate);
      m.n = Math.max(1, Math.round(m.dur * sampleRate));
      if (m.type === 'repeat') m.len = Math.max(32, Math.round(m.len * sampleRate));
      this.q.push(m);
      this.q.sort((a, b) => a.s0 - b.s0);
    };
  }
  rd(buf, pos) {
    const N = this.N;
    let i = Math.floor(pos), f = pos - i;
    const a = buf[((i % N) + N) % N], b = buf[(((i + 1) % N) + N) % N];
    return a + (b - a) * f;
  }
  process(inputs, outputs, p) {
    const inp = inputs[0], out = outputs[0];
    const il = inp[0] || null, ir = inp[1] || il;
    const ol = out[0], or = out[1] || out[0];
    const n = ol.length, N = this.N;
    const bits = p.bits[0], down = Math.max(1, Math.round(p.down[0])), crush = p.crush[0];
    const qs = Math.pow(2, bits - 1);
    const t0 = Math.round(currentTime * sampleRate);
    for (let k = 0; k < n; k++) {
      const s = t0 + k;
      const xl = il ? il[k] : 0, xr = ir ? ir[k] : 0;
      this.L[this.w % N] = xl; this.R[this.w % N] = xr; this.w++;
      if (!this.ev && this.q.length && this.q[0].s0 <= s) {
        const e = this.q.shift();
        if (s - e.s0 < e.n) { this.ev = e; e.start = this.w - 1; e.rp = e.start; e.rate = 1; }
      }
      let yl = xl, yr = xr;
      const e = this.ev;
      if (e) {
        const t = s - e.s0;
        if (t >= e.n) { this.ev = null; }
        else {
          // 2 ms edge fades so nothing clicks
          const ef = Math.min(1, t / 96, (e.n - t) / 96);
          let gl, gr;
          if (e.type === 'repeat') {
            const L = e.len, ph = t % L, cyc = Math.floor(t / L);
            const drift = Math.pow(e.drift || 1, cyc);
            const pos = e.start - L + ph * drift % L;
            const lf = Math.min(1, ph / 48, (L - ph) / 48);
            const g = Math.pow(e.decay || 1, cyc) * lf;
            gl = this.rd(this.L, pos) * g; gr = this.rd(this.R, pos) * g;
          } else if (e.type === 'tape') {
            e.rate = Math.max(0, 1 - t / e.n);
            e.rp += e.rate;
            gl = this.rd(this.L, e.rp) * (0.3 + 0.7 * e.rate);
            gr = this.rd(this.R, e.rp) * (0.3 + 0.7 * e.rate);
          } else { // rev
            const pos = e.start - t;
            gl = this.rd(this.L, pos); gr = this.rd(this.R, pos);
          }
          yl = xl * (1 - ef) + gl * ef; yr = xr * (1 - ef) + gr * ef;
        }
      }
      // crush: sample hold + bit quantize, blended
      if (crush > 0.001) {
        if (this.hc++ % down === 0) { this.hl = yl; this.hr = yr; }
        const cl = Math.round(this.hl * qs) / qs, cr = Math.round(this.hr * qs) / qs;
        yl = yl * (1 - crush) + cl * crush; yr = yr * (1 - crush) + cr * crush;
      }
      ol[k] = yl; if (or !== ol) or[k] = yr;
    }
    return true;
  }
}
registerProcessor('fracture', Fracture);
