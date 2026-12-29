import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../site/assets/js/tingchao-dsp.js", import.meta.url), "utf8");
// Execute the same stateless browser module with a mock MessagePort.
const Mixer = Function(
  "AudioWorkletProcessor",
  "sampleRate",
  "let Mixer;function registerProcessor(name,ctor){if(name==='tingchao-mixer')Mixer=ctor}\n" +
    source +
    "\nreturn Mixer;",
)(
  class {
    port = {};
  },
  48000,
);
function noise(seed) {
  let v = 0;
  return Float32Array.from({ length: 3 * 48000 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (v = 0.85 * v + 0.035 * (seed / 2147483648 - 1));
  });
}
const a = noise(41),
  b = noise(27);
function measure(make, enabled = true) {
  const mixer = new Mixer();
  mixer.port.onmessage({ data: { enabled, master: 1, music: 1 } });
  const inputs = Array.from({ length: 7 }, () => [new Float32Array(128)]);
  const out = new Float32Array(128),
    outputs = [[out]];
  let signal = 0,
    residual = 0;
  const expected = new Float32Array(128);
  for (let start = 0; start < a.length; start += 128) {
    for (let i = 0; i < 128; i++) {
      const [x, y, m, ideal] = make(start + i);
      inputs[0][0][i] = x;
      inputs[1][0][i] = y;
      inputs[6][0][i] = m;
      expected[i] = ideal;
    }
    mixer.process(inputs, outputs);
    if (start < 48000) continue;
    for (let i = 0; i < 128; i++) {
      assert.ok(Number.isFinite(out[i]));
      residual += (out[i] - expected[i]) ** 2;
      signal += (inputs[0][0][i] + inputs[1][0][i] - expected[i]) ** 2;
    }
  }
  return { residual, signal, db: 10 * Math.log10((signal + 1e-16) / (residual + 1e-16)) };
}
test("reference echo at 75 ms with an extra reflection and noise", (t) => {
  const result = measure((i) => [
    0.34 * (a[i - 3600] || 0) + 0.08 * (a[i - 3608] || 0) + b[i] * 0.02,
    0,
    a[i],
    b[i] * 0.02,
  ]);
  t.diagnostic(JSON.stringify(result));
  assert.ok(result.db > 12);
});
test("long echo in the second delay search window", () => {
  const result = measure((i) => [0.37 * (a[i - 9600] || 0), 0, a[i], 0]);
  assert.ok(result.db > 12);
});
test("weaker copy from another mic at 7 ms", (t) => {
  const result = measure((i) => [a[i], 0.38 * (a[i - 336] || 0), 0, a[i]]);
  t.diagnostic(JSON.stringify(result));
  assert.ok(result.db > 12);
});
test("independent simultaneous inputs, one quieter, are retained", () => {
  const result = measure((i) => [a[i], b[i] * 0.4, 0, a[i] + 0.4 * b[i]]);
  assert.ok(result.residual < 1e-8);
});
test("bypass and master mute", () => {
  const result = measure((i) => [a[i], 0.4 * a[i], 0, 1.4 * a[i]], false);
  assert.ok(result.residual < 1e-8);
  const mixer = new Mixer(),
    out = new Float32Array(128);
  mixer.port.onmessage({ data: { master: 0 } });
  mixer.process(
    Array.from({ length: 7 }, () => [a.subarray(0, 128)]),
    [[out]],
  );
  assert.ok(out.every((x) => x === 0));
});
test("uplink keeps 4/8 ms frame timing and clears partial audio on mute", () => {
  const code = readFileSync(new URL("../../site/assets/js/tingchao-uplink.js", import.meta.url), "utf8");
  for (const target of [24000, 48000])
    for (const rate of [44100, 48000, 96000]) {
      const frames = [];
      const Uplink = Function(
        "AudioWorkletProcessor",
        "sampleRate",
        "let currentTime=0,U;function registerProcessor(name,ctor){U=ctor}\n" + code + "\nreturn U;",
      )(
        class {
          port = { postMessage: (bytes) => frames.push(new Int16Array(bytes.slice(8))) };
        },
        rate,
      );
      const capture = new Uplink();
      function push(count, value) {
        for (let offset = 0; offset < count; offset += 128)
          capture.process([[new Float32Array(Math.min(128, count - offset)).fill(value)]]);
      }
      capture.port.onmessage({ data: { active: true, rate: target } });
      push(100, 0.8);
      capture.port.onmessage({ data: { active: false, rate: target } });
      push(rate, 1);
      assert.equal(frames.length, 0);
      capture.port.onmessage({ data: { active: true, rate: target } });
      push(rate, 0.25);
      assert.equal(frames.length, target / 192);
      assert.ok(frames.every((frame) => frame.length === 192 && frame.every((value) => value === 8192)));
    }
});
test("redundancy carries the previous frame only within a single open direct mic", () => {
  const code = readFileSync(new URL("../../site/assets/js/tingchao-uplink.js", import.meta.url), "utf8");
  const frames = [];
  const Uplink = Function(
    "AudioWorkletProcessor",
    "sampleRate",
    "let currentTime=0,U;function registerProcessor(name,ctor){U=ctor}\n" + code + "\nreturn U;",
  )(
    class {
      port = { postMessage: (bytes) => frames.push(bytes.slice(0)) };
    },
    48000,
  );
  const mic = new Uplink();
  const configure = (active, rate = 48000) => mic.port.onmessage({ data: { active, rate, backup: true } });
  configure(true);
  mic.process([[new Float32Array(192).fill(0.5)]]);
  mic.process([[new Float32Array(192).fill(-0.5)]]);
  configure(false);
  configure(true);
  mic.process([[new Float32Array(192).fill(0.25)]]);
  configure(true, 24000);
  mic.process([[new Float32Array(768).fill(0.125)]]);
  assert.deepEqual(
    frames.map((f) => f.byteLength),
    [392, 776, 392, 392, 392],
  );
  assert.deepEqual(frames[1].slice(392), frames[0].slice(8));
  assert.ok(new Int16Array(frames[1], 8, 192).every((x) => x === -16384));
});
test("acoustic test returns physical loop delay only for a correlated return", () => {
  for (const ms of [24, 50, 200, null]) {
    const mixer = new Mixer();
    let result;
    mixer.port.postMessage = (msg) => (result = msg);
    mixer.port.onmessage({ data: { test: 0 } });
    const history = new Float32Array(24000);
    const inputs = Array.from({ length: 7 }, () => [new Float32Array(128)]);
    const out = new Float32Array(128);
    for (let start = 0; start < 22528 && !result; start += 128) {
      for (let i = 0; i < 128; i++) {
        const at = start + i;
        inputs[0][0][i] = b[at] * 0.002 + (ms === null ? 0 : 0.17 * (history[at - ms * 48] || 0));
      }
      mixer.process(inputs, [[out]]);
      history.set(out, start);
    }
    assert.deepEqual(result, { slot: 0, ms });
  }
});
