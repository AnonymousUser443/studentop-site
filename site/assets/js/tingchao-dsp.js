/* AudioWorklet, one mono input per singer plus an optional local playback reference.
 * Only past samples are inspected. There is no look-ahead or extra output queue. */
const N = 6,
  MASK = 32767,
  TAPS = 24;
class History {
  raw = new Float32Array(MASK + 1);
  smooth = new Float32Array(MASK + 1);
  sum = 0;
  write(i, x) {
    this.sum += x - this.raw[(i - 8) & MASK];
    this.raw[i & MASK] = x;
    this.smooth[i & MASK] = this.sum * 0.125;
  }
}

// Normalized correlation is independent of microphone gain. A coarse low-pass
// search is followed by a sample-accurate check on the original waveforms.
function search(a, b, end, first, last, step, span) {
  let xx = 0,
    best = 0,
    lag = 0;
  for (let i = end; i > end - span; i -= 13) xx += a[i & MASK] ** 2;
  if (xx < 1e-7) return 0;
  for (let d = first; d <= last; d += step) {
    let xy = 0,
      yy = 0;
    for (let i = end; i > end - span; i -= 13) {
      const y = b[(i - d) & MASK];
      xy += a[i & MASK] * y;
      yy += y * y;
    }
    const power = (xy * xy) / (xx * yy + 1e-18);
    if (power > best) {
      best = power;
      lag = d;
    }
  }
  return lag;
}
function match(a, b, end, first, last) {
  const coarse = search(a.smooth, b.smooth, end, first, last, 8, 1664);
  const lag = search(a.raw, b.raw, end, Math.max(first, coarse - 8), Math.min(last, coarse + 8), 1, 1664);
  let xy = 0,
    xx = 0,
    yy = 0;
  for (let i = end; i > end - 1664; i--) {
    const x = a.raw[i & MASK],
      y = b.raw[(i - lag) & MASK];
    xy += x * y;
    xx += x * x;
    yy += y * y;
  }
  return { lag, coherence: (xy * xy) / (xx * yy + 1e-16), ratio: xx / (yy + 1e-12) };
}

class Channel extends History {
  weights = new Float32Array(TAPS);
  lag = 0;
  candidate = 0;
  misses = 0;
  gain = 1;
  target = 1;
  energy = 0;
  detectEcho(ref, end, rate, second) {
    const first = Math.floor(rate * 0.018),
      last = Math.min(30000, Math.floor(rate * 0.24));
    const mid = first + 8 * Math.floor((last - first) / 16);
    if (!second) {
      this.echoEnd = end;
      this.early = match(this, ref, end, first, mid + 8);
      return;
    }
    if (!this.early) return;
    const late = match(this, ref, this.echoEnd, mid, last);
    const hit = this.early.coherence > late.coherence ? this.early : late;
    this.early = null;
    // Do not learn from loud near-end speech or a single chance match.
    if (hit.coherence > 0.28 && hit.ratio < 0.81 && hit.lag > 10) {
      if (Math.abs(hit.lag - this.candidate) <= 3) {
        if (Math.abs(hit.lag - this.lag) > 4) {
          this.lag = hit.lag;
          this.weights.fill(0);
        }
        this.misses = 0;
      }
      this.candidate = hit.lag;
    } else {
      this.candidate = 0;
      if (++this.misses > 4) this.lag = 0;
    }
  }
  detectBleed(others, end, rate, second) {
    // Ignore similarly loud voices. Duck only a quieter, highly correlated copy.
    const range = Math.round(rate * 0.018);
    if (!second) {
      this.bleedEnd = end;
      this.pendingGain = 1;
    }
    if (this.pendingGain == null) return;
    for (let k = second ? 1 : 0; k < others.length; k += 2) {
      const other = others[k];
      if (other === this || other.energy < this.energy * 2.4) continue;
      const hit = match(this, other, this.bleedEnd - range, -range, range);
      if (hit.coherence > 0.52 && hit.ratio < 0.42)
        this.pendingGain = Math.min(this.pendingGain, Math.max(0.09, 1 - (hit.coherence - 0.52) * 2.4));
    }
    if (second) {
      this.target = this.pendingGain;
      this.pendingGain = null;
    }
  }
  cancel(ref, start, n, scratch) {
    if (!this.lag) return false;
    const w = this.weights;
    let xx = 0,
      yy = 0,
      xy = 0;
    const offset = start - this.lag;
    for (let i = 0; i < n; i++) {
      const x = this.raw[(start + i) & MASK],
        y = ref[(offset + i) & MASK];
      xx += x * x;
      yy += y * y;
      xy += x * y;
    }
    if (xx < 1e-9 || yy < 1e-8 || xx > 1.4 * yy) return false;
    // Freeze adaptation during double-talk. Reject a block if subtraction
    // would increase its energy (e.g. following a jitter-buffer adjustment).
    const adapt = xy * xy > 0.23 * xx * yy;
    let residual = 0;
    for (let i = 0; i < n; i++) {
      let estimate = 0,
        norm = 0.00001;
      const base = offset + i + 5;
      for (let j = 0; j < TAPS; j++) {
        const y = ref[(base - j) & MASK];
        estimate += w[j] * y;
        norm += y * y;
      }
      const e = this.raw[(start + i) & MASK] - estimate;
      scratch[i] = e;
      residual += e * e;
      if (adapt) {
        const k = (0.24 * e) / norm;
        for (let j = 0; j < TAPS; j++) w[j] += k * ref[(base - j) & MASK];
      }
    }
    if (residual > xx * 2) w.fill(0);
    return residual < xx;
  }
}

// On-demand acoustic loop measurement. The coded noise burst is never
// repeated through the voice mix. Correlate only newly available lags each
// quantum, keeping audio-thread work bounded. No samples leave the processor.
class LoopTest {
  cursor = 0;
  best = 0;
  lag = 0;
  constructor(slot) {
    this.slot = slot;
    this.pulse = new Float32Array(Math.round(sampleRate * 0.024));
    this.record = new Float32Array(Math.round(sampleRate * 0.42));
    let seed = 3559,
      x = 0;
    for (let i = 0; i < this.pulse.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      x = x * 0.6 + 0.04 * (seed / 2147483648 - 1);
      this.pulse[i] = x * Math.sin((Math.PI * i) / this.pulse.length);
    }
  }
  render(input, out, gain) {
    const ref = this.pulse,
      mic = this.record;
    for (let i = 0; i < out.length; i++) {
      const t = this.cursor++;
      out[i] = (ref[t] || 0) * gain;
      if (t >= mic.length) continue;
      mic[t] = input?.[i] ?? 0;
      const d = t - ref.length + 1;
      if (d < sampleRate * 0.004) continue;
      let xy = 0,
        xx = 0,
        yy = 0;
      for (let j = 0; j < ref.length; j += 3) {
        const x = ref[j],
          y = mic[d + j];
        xx += x * x;
        yy += y * y;
        xy += x * y;
      }
      const rho = (xy * xy) / (xx * yy + 1e-14);
      if (rho > this.best && yy > 1e-8) {
        this.best = rho;
        this.lag = d;
      }
    }
    return this.cursor >= mic.length;
  }
  get result() {
    return { slot: this.slot, ms: this.best > 0.12 ? Math.round((1000 * this.lag) / sampleRate) : null };
  }
}

class TingchaoMixer extends AudioWorkletProcessor {
  channels = Array.from({ length: N }, () => new Channel());
  ref = new History();
  scratch = new Float32Array(128);
  cursor = 0;
  turn = 0;
  enabled = true;
  master = 0.55;
  music = 0;
  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      if (data.reset != null) {
        this.channels[data.reset] = new Channel();
        if (this.test?.slot === data.reset) this.test = null;
      }
      if (data.test != null) this.test = new LoopTest(data.test);
      if (data.enabled != null) {
        this.enabled = data.enabled;
        if (!this.enabled)
          for (const c of this.channels) {
            c.lag = c.candidate = 0;
            c.gain = c.target = 1;
            c.weights.fill(0);
          }
      }
      if (data.master != null) this.master = data.master;
      if (data.music != null) this.music = data.music;
    };
  }
  process(inputs, outputs) {
    const out = outputs[0][0],
      n = out.length,
      start = this.cursor;
    if (this.scratch.length < n) this.scratch = new Float32Array(n);
    out.fill(0);
    if (this.test) {
      if (this.test.render(inputs[this.test.slot][0], out, this.master)) {
        this.port.postMessage(this.test.result);
        this.test = null;
      }
      return true;
    }
    for (let k = 0; k < N; k++) {
      const c = this.channels[k],
        input = inputs[k][0];
      let power = 0;
      for (let i = 0; i < n; i++) {
        const x = input ? input[i] : 0;
        c.write(start + i, x);
        power += x * x;
      }
      c.energy = 0.88 * c.energy + (0.12 * power) / n;
    }
    // Split each correlation scan across two adjacent quanta. Every channel
    // still gets one echo check and two bleed checks per 36 renders.
    const task = this.turn++ % (6 * N);
    const pair = Math.floor(task / 2);
    const echo = pair % 3 === 0;
    const round = Math.floor(pair / 3);
    const check = this.channels[echo ? round : (round * 2 + (pair % 3) - 1) % N];
    if (this.enabled && check.energy > 1e-8) {
      if (echo) check.detectEcho(this.ref, start - 1, sampleRate, task % 2);
      else check.detectBleed(this.channels, start - 1, sampleRate, task % 2);
    } else {
      check.early = check.pendingGain = null;
      check.target = 1;
    }
    for (let k = 0; k < N; k++) {
      if (!inputs[k][0]) continue;
      const c = this.channels[k];
      const filter = this.enabled && c.cancel(this.ref.raw, start, n, this.scratch);
      const desired = this.enabled ? c.target : 1;
      for (let i = 0; i < n; i++) {
        c.gain += (desired - c.gain) * (desired < c.gain ? 0.004 : 0.0015);
        out[i] += (filter ? this.scratch[i] : inputs[k][0][i]) * c.gain;
      }
    }
    const music = inputs[N][0];
    for (let i = 0; i < n; i++) {
      // Soft knee for loud groups, linear below the knee.
      const x = out[i] * this.master;
      out[i] = Math.abs(x) <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((Math.abs(x) - 0.8) * 5));
      this.ref.write(start + i, out[i] + (music ? music[i] * this.music : 0));
    }
    this.cursor = (start + n) & MASK;
    return true;
  }
}
registerProcessor("tingchao-mixer", TingchaoMixer);

// 192 samples per packet. Slot tags distinguish a hole from an old packet
// after wrap. The audio thread never waits on the main thread or a retransmit.
const FRAME = 192,
  SLOTS = 16,
  HISTORY = 8191;
class Playout extends AudioWorkletProcessor {
  pcm = new Int16Array(SLOTS * FRAME);
  tags = new Float64Array(SLOTS);
  redundant = new Uint8Array(SLOTS);
  history = new Float32Array(HISTORY + 1);
  cursor = 0;
  running = false;
  floor = Infinity;
  prior = -Infinity;
  highest = 0;
  read = 0;
  tail = 0;
  gap = 0;
  blend = 0;
  speed = 1;
  peak = 0;
  dropped = 0;
  repaired = 0;
  concealed = 0;
  ticks = 0;
  constructor({ processorOptions: { rate } }) {
    super();
    this.ms = rate / 1000;
    this.step = rate / sampleRate;
    this.frameMs = FRAME / this.ms;
    this.minMs = rate === 48000 ? 8 : 16;
    this.startMs = this.target = rate === 48000 ? 12 : 16;
    this.maxMs = rate === 48000 ? 24 : 36;
    this.limit = rate === 48000 ? 32 : 48;
    this.fadeSamples = Math.ceil(sampleRate * 0.002);
    this.port.onmessage = ({ data }) => {
      if (data === "stop") this.closed = true;
      else if (data === "mute") this.reset();
      else if (data.byteLength === 392 || data.byteLength === 776) this.receive(data);
    };
  }
  reset() {
    this.tags.fill(0);
    this.history.fill(0);
    this.running = false;
    this.gap = this.blend = this.highest = this.tail = 0;
    this.speed = 1;
    this.target = this.startMs;
    this.mergePending = false;
    this.prior = -Infinity;
    this.floor = Infinity;
  }
  put(seq, samples, offset) {
    const slot = seq & (SLOTS - 1);
    if (this.tags[slot] === seq) {
      // A reordered primary arrived in time. Do not count this as a repair.
      if (!offset) this.redundant[slot] = 0;
      return;
    }
    if ((seq + 1) * FRAME <= this.read) return;
    this.tags[slot] = seq;
    this.redundant[slot] = offset ? 1 : 0;
    this.pcm.set(samples.subarray(offset, offset + FRAME), slot * FRAME);
  }
  receive(data) {
    const header = new Uint32Array(data, 0, 2);
    const id = header[0],
      stamp = header[1];
    const now = currentTime * 1000;
    const age = now - stamp;
    // Extend unsigned sequence numbers across wrap. A new talk spurt is
    // distinguishable from loss: the capture clock advanced without packets.
    const delta = (id - this.lastId) | 0;
    if (this.highest && delta > 0 && Math.abs(stamp - this.stamp - delta * this.frameMs) > 2) this.reset();
    if (!this.highest) {
      this.read = SLOTS * FRAME;
      this.highest = SLOTS - 1;
      this.lastId = id - 1;
      this.floor = age;
      this.windowStart = now;
      this.windowMin = age;
      this.prior = now;
    }
    const seq = this.highest + ((id - this.lastId) | 0);
    const end = (seq + 1) * FRAME;
    if (end <= this.read || seq < this.highest - SLOTS + 1) {
      this.dropped++;
      return;
    }
    if (seq > this.highest) {
      // Keep the transit minimum over the preceding window and the current
      // one. An isolated late batch cannot reset the baseline, but a lasting
      // device clock step cannot leave the queue permanently starved either.
      const dt = now - this.prior;
      if (now - this.windowStart >= 80) {
        this.floor = this.windowMin;
        this.windowStart = now;
        this.windowMin = Infinity;
      }
      this.windowMin = Math.min(this.windowMin, age);
      this.floor = Math.min(age, this.floor);
      if (age - this.floor > this.limit) {
        this.dropped++;
        return;
      }
      const extra = age - this.floor;
      this.target = Math.min(
        this.maxMs,
        Math.max(this.minMs, this.target - dt * 0.002, extra + this.frameMs + 3),
      );
      this.lastId = id;
      this.stamp = stamp;
      this.prior = now;
      this.highest = seq;
      this.tail = end;
      // Look at the newest packet's distance from its earliest possible
      // arrival. This stays steady even when a browser batches several sends.
      const lead = (end - this.read) / this.ms + extra;
      // Bound queued PCM independently of time spent in transit. Including
      // the latter here could repeatedly trim below the startup threshold.
      if (end - this.read > this.limit * this.ms) {
        const keep = Math.round(Math.max(this.startMs, this.target - extra) * this.ms);
        const next = end - keep;
        if (next > this.read) {
          this.dropped += Math.ceil((next - this.read) / FRAME);
          this.read = next;
          if (this.running && !this.gap) this.mergePending = true;
        }
      }
      const error = lead - this.target;
      const correction = Math.max(-0.0025, Math.min(0.0025, error * 0.0006));
      this.speed += (1 + correction - this.speed) * Math.min(1, dt / 100);
      this.needed = Math.max(0, (this.target - lead) * this.ms);
      this.peak = Math.max(this.peak, (end - this.read) / this.ms);
    }
    const samples = new Int16Array(data, 8);
    this.put(seq, samples, 0);
    if (samples.length === FRAME * 2) this.put(seq - 1, samples, FRAME);
  }
  beginMerge() {
    // Find a recent speech period with a similar ending. Use a decimated
    // comparison so the cost of an underrun is bounded even with six mics.
    const h = this.history,
      end = this.cursor;
    const stride = Math.max(1, Math.round(sampleRate / 12000));
    let best = Infinity;
    for (let d = Math.ceil(sampleRate * 0.0025); d <= sampleRate * 0.014; d += stride) {
      let cost = 0;
      for (let j = 1; j <= stride * 36; j += stride) {
        const x = h[(end - j) & HISTORY] - h[(end - d - j) & HISTORY];
        cost += x * x;
      }
      if (cost < best) {
        best = cost;
        this.period = d;
      }
    }
    this.offset = h[(end - 1) & HISTORY] - h[(end - this.period) & HISTORY];
    this.blend = this.fadeSamples;
  }
  process(_, outputs) {
    if (this.closed) return false;
    const out = outputs[0][0];
    if (!this.running && this.tail - this.read >= this.startMs * this.ms) this.running = true;
    if (!this.running) out.fill(0);
    else {
      if (this.mergePending) {
        this.beginMerge();
        this.mergePending = false;
      }
      const step = this.step * this.speed;
      for (let i = 0; i < out.length; i++) {
        const index = Math.floor(this.read);
        const seq = Math.floor(index / FRAME),
          slot = seq & (SLOTS - 1);
        const valid = this.tags[slot] === seq;
        let x = 0;
        if (valid) {
          if (this.redundant[slot]) {
            this.repaired++;
            this.redundant[slot] = 0;
          }
          const pos = index - seq * FRAME,
            at = slot * FRAME + pos;
          const a = this.pcm[at];
          const b =
            pos < FRAME - 1 || this.tags[(slot + 1) % SLOTS] === seq + 1
              ? this.pcm[(at + 1) % this.pcm.length]
              : a;
          x = (a + (b - a) * (this.read - index)) / 32768;
        } else {
          if (!this.gap && !this.blend) this.beginMerge();
          this.blend = this.fadeSamples;
          this.gap++;
          this.concealed++;
        }
        if (this.blend) {
          const gain = Math.min(1, Math.max(0, (0.024 - this.gap / sampleRate) / 0.014));
          const predicted = this.history[(this.cursor - this.period) & HISTORY] + this.offset;
          this.offset *= 0.93;
          const mix = this.blend / this.fadeSamples;
          x = x * (1 - mix) + Math.max(-1, Math.min(1, predicted)) * gain * mix;
          if (valid && !--this.blend) this.gap = 0;
        }
        this.history[this.cursor++ & HISTORY] = out[i] = x;
        // Wait only for a missing tail while increasing the target. A hole
        // between two known packets must advance on the sender timeline.
        if (!valid && this.read >= this.tail && this.needed > 0) this.needed -= step;
        else this.read += step;
        if (this.gap >= sampleRate * 0.032 && !valid) {
          this.running = false;
          this.gap = this.blend = 0;
          out.fill(0, i + 1);
          break;
        }
      }
    }
    if ((this.ticks += out.length) >= sampleRate / 2) {
      this.port.postMessage({
        peakMs: this.peak,
        targetMs: Math.round(this.target),
        dropped: this.dropped,
        repaired: this.repaired,
        plcMs: Math.round((this.concealed * 1000) / sampleRate),
      });
      this.peak = this.ticks = this.concealed = 0;
    }
    return true;
  }
}
registerProcessor("tingchao-playout", Playout);
