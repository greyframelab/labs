/* the instrument's playback: takes bars, runs the bus, obeys the hand */
const { Bus, SR } = globalThis.CORE;
class Unhandled extends AudioWorkletProcessor {
  constructor() {
    super(); this.B = new Bus(); this.B.bar0 = 0; this.q = []; this.cur = null; this.i = 0; this.on = false; this.n = 0; this.rec = null; this.shots = []; this.vol = 0;
    this.port.onmessage = e => { const m = e.data, B = this.B;
      if (m.bar) { this.q = this.q.filter(b => b.gen === m.bar.gen); this.q.push(m.bar); }
      else if (m.g) B.tg.set(m.g);
      else if ('live' in m) { /* {op,a,sx} or null */
        const st = this.cur ? this.cur.step : 5000, L = B.live;
        if (!m.live) { B.old = L; B.xf = 0; B.live = null; }
        else if (L && L.op === m.live.op && m.live.keep) { if (L.op === 8) { L.sx = m.live.sx; } else if (L.a !== m.live.a) { const s = B.start(m.live, st, true); s.src = L.src + L.sl - s.sl; s.t0 = L.op === 3 || L.op === 4 ? L.t0 : s.t0; B.old = L; B.xf = 0; B.live = s; } }
        else { const s = B.start(m.live, st, true); B.old = L || B.op; B.xf = 0; B.live = s; }
      }
      else if (m.shots) this.shots = m.shots;
      else if ('hit' in m) { if (this.shots[m.hit]) { B.shots.push({ b: this.shots[m.hit], p: 0, g: m.gain || .9 }); if (B.shots.length > 12) B.shots.shift(); } }
      else if ('handled' in m) { B.handled = m.handled; if (m.handled) B.op = null; }
      else if ('on' in m) this.on = m.on;
      else if ('rec' in m) { if (m.rec) this.rec = { b: new Int16Array(65536), n: 0 }; else if (this.rec) { this.port.postMessage({ tape: this.rec.b.slice(0, this.rec.n), end: true }); this.rec = null; } }
    };
  }
  process(_, out) {
    const o = out[0], L = o[0], R = o[1] || o[0], N = L.length, B = this.B; let w = 0;
    if (this.on) while (w < N) {
      if (!this.cur || this.i >= this.cur.len) { const b = this.q.shift(); if (!b) { this.miss = (this.miss || 0) + 1; break; } this.cur = b; this.i = 0; B.trim = b.trim; if (b.room) B.room = b.room; B.nextBar(); this.port.postMessage({ at: b.i, sid: b.sid, left: this.q.length }); }
      const n = Math.min(N - w, this.cur.len - this.i); B.run(this.cur, this.i, this.i + n, L, R, w); this.i += n; w += n;
    }
    const tv = this.on ? 1 : 0; if (this.vol !== 1 || !this.on) for (let i = 0; i < N; i++) { this.vol += (tv - this.vol) * .002; if (this.vol > .999) this.vol = 1; L[i] *= this.vol; R[i] *= this.vol; }
    const r = this.rec; if (r) { for (let i = 0; i < N; i++) { r.b[r.n++] = L[i] * 32767; r.b[r.n++] = R[i] * 32767; } if (r.n >= 65536) { this.port.postMessage({ tape: r.b }, [r.b.buffer]); r.b = new Int16Array(65536); r.n = 0; } }
    if ((this.n += N) >= 768 && this.cur) { this.n = 0; const s = B.live || B.op; this.port.postMessage({ s: 1, ct: currentTime, pos: this.i / this.cur.len, i: this.cur.i, sid: this.cur.sid, op: s ? s.op : -1, hand: !!B.live, a: s ? s.a : 0, age: s ? (B.t - s.t0) / SR : 0, lag: B.lag / SR, lv: Array.from(B.lv), m: B.m, miss: this.miss || 0 }); }
    return true;
  }
}
registerProcessor('unhandled', Unhandled);
