import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../site/assets/js/tingchao-dsp.js", import.meta.url), "utf8");

function harness(rate, outputRate) {
  const stats = [];
  const { Playout, time } = Function(
    "AudioWorkletProcessor",
    "sampleRate",
    "let currentTime=0;function registerProcessor(){}\n" +
      source +
      "\nreturn {Playout,time:v=>currentTime=v};",
  )(
    class {
      port = { postMessage: (m) => stats.push(m) };
    },
    outputRate,
  );
  const p = new Playout({ processorOptions: { rate } });
  const out = new Float32Array(128);
  return {
    stats,
    time,
    send(data) {
      p.port.onmessage({ data });
    },
    render() {
      p.process([], [[out]]);
      return out;
    },
  };
}

function packet(n, rate, backup = false) {
  const bytes = new ArrayBuffer(backup ? 776 : 392);
  new Uint32Array(bytes, 0, 2).set([n, (n * 192000) / rate]);
  const samples = new Int16Array(bytes, 8);
  for (let i = 0; i < samples.length; i++) {
    const t = ((n - 1) * 192 + (i < 192 ? i : i - 384)) / rate;
    // Continuous swept tone. Large discontinuities and silent renders are errors.
    samples[i] = 12000 * Math.sin(2 * Math.PI * (173 * t + 3 * Math.sin(4 * t)));
  }
  return bytes;
}

function simulate({
  rate = 48000,
  outputRate = 48000,
  seconds = 10,
  batch = 0,
  jitter = 0,
  loss = 0,
  ppm = 0,
  pause = 0,
  backup = false,
} = {}) {
  let seed = 42;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const h = harness(rate, outputRate);
  const arrivals = [];
  for (let n = 1; n <= (seconds * rate) / 192 + 10; n++) {
    if (random() < loss) continue;
    let at = (n * 192000) / rate / (1 + ppm / 1e6) + random() * jitter;
    if (batch) at = Math.ceil(at / batch) * batch;
    if (pause && at % 1000 < pause) at += pause - (at % 1000);
    arrivals.push({ at, n });
  }
  arrivals.sort((a, b) => a.at - b.at);
  let next = 0,
    silent = 0,
    jump = 0,
    prev = 0;
  for (let i = 0; i < seconds * outputRate; i += 128) {
    const now = i / outputRate;
    h.time(now);
    while (next < arrivals.length && arrivals[next].at <= now * 1000)
      h.send(packet(arrivals[next++].n, rate, backup));
    const out = h.render();
    if (now < 0.2) {
      prev = out[127];
      continue;
    }
    let energy = 0;
    for (const x of out) {
      energy += x * x;
      jump = Math.max(jump, Math.abs(x - prev));
      prev = x;
    }
    if (energy < 0.001) silent += 128;
  }
  return {
    quietMs: Math.round((silent * 1000) / outputRate),
    jump: +jump.toFixed(4),
    peakMs: Math.ceil(Math.max(...h.stats.map((s) => s.peakMs))),
    targetMs: h.stats.at(-1).targetMs,
    plcMs: h.stats.reduce((t, s) => t + s.plcMs, 0),
    repaired: h.stats.at(-1).repaired,
    dropped: h.stats.at(-1).dropped,
  };
}

for (const [name, opts] of Object.entries({
  clean: {},
  batched: { batch: 16 },
  reordered: { jitter: 12 },
  lossy: { jitter: 8, loss: 0.05 },
  stalls: { pause: 24 },
  relay: { rate: 24000, batch: 16, jitter: 10, outputRate: 44100 },
  faster: { ppm: 500, seconds: 40 },
  slower: { ppm: -500, seconds: 40, outputRate: 96000 },
})) {
  test("continuous playout / " + name, (t) => {
    const result = simulate(opts);
    t.diagnostic(JSON.stringify(result));
    assert.equal(result.quietMs, 0);
    assert.ok(result.jump < 0.06);
    assert.ok(result.peakMs <= (opts.rate === 24000 ? 48 : 32));
    if (name === "clean" || opts.ppm) {
      assert.equal(result.targetMs, 8);
      assert.equal(result.dropped, 0);
      assert.equal(result.plcMs, 0);
    }
    if (name === "reordered") {
      assert.ok(result.targetMs > 8 && result.targetMs <= 24);
      assert.ok(result.plcMs < 50);
    }
  });
}

test("recover when a device clock or path delay steps up during a session", () => {
  for (const shift of [14, 22, 28, 36, 65]) {
    const h = harness(48000, 48000);
    let seq = 1;
    for (let i = 0; i < 48000 * 4; i += 128) {
      h.time(i / 48000);
      while (seq * 4 + (seq >= 250 ? shift : 0) <= i / 48) {
        h.send(packet(seq++, 48000));
      }
      const out = h.render();
      if (i >= 2 * 48000) assert.ok(out.some((x) => Math.abs(x) > 0.01));
    }
    const tail = h.stats.slice(-4);
    assert.ok(
      tail.every((s) => s.plcMs === 0 && s.peakMs <= 32),
      "step " + shift + " ms " + JSON.stringify(tail),
    );
    assert.equal(tail.at(-1).dropped, tail[0].dropped);
  }
});

test("one extra frame recovers isolated losses before their playout deadline", (t) => {
  const result = simulate({ jitter: 8, loss: 0.05, backup: true });
  t.diagnostic(JSON.stringify(result));
  assert.equal(result.quietMs, 0);
  assert.ok(result.repaired > 80);
  assert.ok(result.plcMs < 80);
  assert.ok(result.jump < 0.06);
});

test("a lost non-periodic frame is recovered sample-for-sample from its successor", () => {
  const clean = harness(48000, 48000),
    lossy = harness(48000, 48000);
  let seed = 37,
    previous;
  for (let n = 1; n <= 5; n++) {
    const bytes = packet(n, 48000, n > 1);
    const pcm = new Int16Array(bytes, 8, 192);
    for (let i = 0; i < pcm.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      pcm[i] = (seed >>> 16) - 32768;
    }
    if (previous) new Int16Array(bytes, 392).set(previous);
    previous = pcm;
    clean.send(bytes.slice(0, 392));
    if (n !== 3) lossy.send(bytes);
  }
  for (let i = 0; i < 7; i++) assert.deepEqual(lossy.render(), clean.render());
});

test("a burst exceeding the queue limit crossfades to the current audio", () => {
  const h = harness(48000, 48000);
  function push(n, value) {
    const bytes = packet(n, 48000);
    new Int16Array(bytes, 8).fill(value);
    h.send(bytes);
  }
  for (let n = 1; n <= 4; n++) push(n, 12000);
  const last = h.render()[127];
  for (let n = 5; n <= 55; n++) push(n, -12000);
  const out = h.render();
  assert.ok(Math.abs(out[0] - last) < 0.02);
  assert.ok(out[127] < -0.3);
  for (let i = 1; i < out.length; i++) assert.ok(Math.abs(out[i] - out[i - 1]) < 0.02);
});

test("reorders available audio, ignores duplicates, wraps sequence numbers and clears on mute", () => {
  const h = harness(48000, 48000);
  function send(seq, value, stamp) {
    const frame = packet(1, 48000);
    new Uint32Array(frame, 0, 2).set([seq, stamp]);
    new Int16Array(frame, 8).fill(value * 8192);
    h.send(frame);
  }
  send(0xfffffffe, 1, 4);
  send(0, 3, 12);
  send(0xffffffff, 2, 8);
  send(0xffffffff, -2, 8);
  assert.equal(h.render()[64], 0.25);
  assert.equal(h.render()[100], 0.5);
  h.render();
  assert.equal(h.render()[64], 0.75);
  h.send("mute");
  assert.ok(h.render().every((x) => x === 0));
  for (let n = 1; n <= 3; n++) send(n, -1, 400 + n * 4);
  assert.ok(h.render().every((x) => x === -0.25));
});

test("after 200 ms without arrivals, reject stale audio and promptly resume fresh PCM", () => {
  for (const rate of [48000, 24000])
    for (const outputRate of [44100, 48000, 96000]) {
      const h = harness(rate, outputRate);
      const ms = 192000 / rate;
      function send(n, level) {
        const frame = packet(n, rate);
        new Int16Array(frame, 8).fill(level);
        h.send(frame);
      }
      for (let n = 1; n <= 3; n++) send(n, 9000);
      assert.ok(h.render().every((x) => x > 0));
      for (let i = 128; i < outputRate * 0.2; i += 128) {
        h.time(i / outputRate);
        const out = h.render();
        if (i > outputRate * 0.07) assert.ok(out.every((x) => x === 0));
      }
      h.time(0.2);
      for (let n = 4; n <= 120 / ms; n++) send(n, 9000);
      assert.ok(h.render().every((x) => x === 0));
      for (let n = Math.floor(120 / ms) + 1; n <= 200 / ms; n++) send(n, -9000);
      let resumed = false;
      for (let i = 0; i < outputRate * 0.35; i += 128) {
        h.time(0.2 + i / outputRate);
        const out = h.render();
        assert.ok(out.every((x) => x <= 0));
        if (i < outputRate * 0.016 && out.some((x) => x < -0.2)) resumed = true;
        if (i > outputRate * 0.085) assert.ok(out.every((x) => x === 0));
      }
      assert.ok(resumed);
      assert.ok(h.stats[0].dropped > 0);
      assert.ok(h.stats[0].peakMs <= (rate === 48000 ? 32 : 48));
    }
});
