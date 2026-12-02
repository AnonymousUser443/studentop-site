import type { QualitySpec } from '../settings/spec';

const levels = ['full', 'balanced', 'guarded'] as const;
export type FrameBudget = typeof levels[number];
type FrameHealth = 'stable' | 'mixed' | 'strained';

export const FRAME_WINDOW_MS = 1400;
export const FRAME_WARMUP_MS = 650;
const STRESS_WINDOWS = 2;
const RECOVERY_WINDOWS = 8;
const SETTLE_WINDOWS = 1;

/** Compare missed frames rather than reacting to a single long task or a rounded average FPS. */
export function frameHealth(intervals: readonly number[]): FrameHealth {
  if (intervals.length < 10) return 'mixed';
  const ordered = [...intervals].sort((a, b) => a - b);
  const quantile = (q: number) => ordered[Math.ceil(q * ordered.length) - 1];
  // Treat a steady ~60 Hz as healthy; preserve the tighter target when a faster display is observed.
  const cadence = Math.min(1000 / 60, Math.max(1000 / 144, quantile(.2)));
  const lateRatio = ordered.filter(ms => ms > cadence * 1.55).length / ordered.length;
  const p95 = quantile(.95);
  if (lateRatio >= .22 || (lateRatio >= .12 && p95 > cadence * 1.9)) return 'strained';
  if (lateRatio <= .05 && p95 <= cadence * 1.35) return 'stable';
  return 'mixed';
}

export function createFrameBudget(onChange: (budget: FrameBudget) => void) {
  let level = 0, stress = 0, recovery = 0, settle = 0;
  function resetEvidence() { stress = recovery = settle = 0; }
  return {
    resetEvidence,
    observe(health: FrameHealth) {
      if (settle > 0) { settle--; return; }
      stress = health === 'strained' ? stress + 1 : 0;
      recovery = health === 'stable' ? recovery + 1 : 0;
      const next = stress >= STRESS_WINDOWS ? Math.min(level + 1, levels.length - 1)
        : recovery >= RECOVERY_WINDOWS ? Math.max(0, level - 1) : level;
      if (next === level) return;
      level = next;
      resetEvidence();
      settle = SETTLE_WINDOWS;
      onChange(levels[level]);
    },
  };
}

/** Only soft effects borrow fewer GPU pixels; geometry, motion timing and configured quality stay intact. */
export function budgetLight(spec: QualitySpec, budget: FrameBudget): QualitySpec {
  if (budget === 'full') return spec;
  return {
    ...spec,
    pixelDensity: Math.min(spec.pixelDensity, budget === 'balanced' ? 1 : .8),
    lightFps: Math.min(spec.lightFps, 30),
  };
}

export function budgetBlur(configured: number, budget: FrameBudget) {
  return Math.min(configured, budget === 'full' ? configured : budget === 'balanced' ? 4 : 2);
}

type FrameHost = {
  request: (callback: FrameRequestCallback) => number;
  cancel: (id: number) => void;
  visible: () => boolean;
};

/** RAF does no layout/DOM work. Rebinding visibility discards partial samples, not the current budget. */
export function watchFrameBudget(host: FrameHost, onChange: (budget: FrameBudget) => void) {
  const controller = createFrameBudget(onChange);
  const samples: number[] = [];
  let frame: number | undefined, warmUntil: number | undefined, last: number | undefined, span = 0;
  let disposed = false;
  function stop() {
    if (frame !== undefined) host.cancel(frame);
    frame = warmUntil = last = undefined;
    span = samples.length = 0;
    controller.resetEvidence();
  }
  function tick(now: number) {
    frame = undefined;
    if (disposed || !host.visible()) { stop(); return; }
    warmUntil ??= now + FRAME_WARMUP_MS;
    if (now >= warmUntil) {
      if (last !== undefined && now > last) {
        samples.push(now - last);
        span += now - last;
        if (span >= FRAME_WINDOW_MS) {
          controller.observe(frameHealth(samples));
          span = samples.length = 0;
        }
      }
      last = now;
    }
    if (!disposed) frame = host.request(tick);
  }
  const resume = () => { if (!disposed && frame === undefined && host.visible()) frame = host.request(tick); };
  resume();
  return {
    stop,
    resume,
    dispose() { disposed = true; stop(); },
  };
}
