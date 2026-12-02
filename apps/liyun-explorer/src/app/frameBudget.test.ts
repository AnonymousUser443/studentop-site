import { describe, expect, it } from 'vitest';
import { budgetBlur, budgetLight, createFrameBudget, frameHealth, watchFrameBudget } from './frameBudget';
import { QUALITY_PRESETS } from '../settings/spec';

describe('session frame budget', () => {
  it('does not react to one isolated long frame', () => {
    expect(frameHealth([16, 17, 16, 18, 16, 16, 17, 16, 16, 18, 80])).toBe('mixed');
  });

  it('classifies sustained missed presentation frames and supports faster refresh rates', () => {
    expect(frameHealth(Array(50).fill(16.7))).toBe('stable');
    expect(frameHealth(Array(50).fill(8.3))).toBe('stable');
    expect(frameHealth(Array(50).fill(33.4))).toBe('strained');
    expect(frameHealth([...Array(35).fill(16.7), ...Array(15).fill(50)])).toBe('strained');
  });

  it('steps down after two strained windows and recovers conservatively', () => {
    const budgets: string[] = [];
    const governor = createFrameBudget(budget => budgets.push(budget));
    for (let i = 0; i < 2; i++) governor.observe('strained');
    expect(budgets).toEqual(['balanced']);
    for (let i = 0; i < 3; i++) governor.observe('strained');
    expect(budgets).toEqual(['balanced', 'guarded']);
    for (let i = 0; i < 9; i++) governor.observe('stable');
    expect(budgets).toEqual(['balanced', 'guarded', 'balanced']);
  });

  it('discards pre-hide evidence and never runs a RAF while hidden or disposed', () => {
    const budgets: string[] = [];
    const callbacks = new Map<number, FrameRequestCallback>();
    let now = 0, sequence = 0, visible = true;
    const monitor = watchFrameBudget({
      request(cb) { callbacks.set(++sequence, cb); return sequence; },
      cancel(id) { callbacks.delete(id); },
      visible: () => visible,
    }, budget => budgets.push(budget));
    const advance = (duration: number) => {
      for (let elapsed = 0; elapsed < duration; elapsed += 40) {
        now += 40;
        const pending = [...callbacks.values()];
        callbacks.clear();
        pending.forEach(cb => cb(now));
      }
    };
    advance(2400);
    expect(budgets).toEqual([]);
    visible = false; monitor.stop();
    advance(60_000); monitor.resume();
    expect(callbacks.size).toBe(0);
    visible = true; monitor.resume();
    advance(2400);
    expect(budgets).toEqual([]);
    advance(1400);
    expect(budgets).toEqual(['balanced']);
    monitor.dispose();
    expect(callbacks.size).toBe(0);
  });

  it('only trims soft effects, never the configured geometry or reveal quality', () => {
    const spec = QUALITY_PRESETS.ultra;
    const guarded = budgetLight(spec, 'guarded');
    expect(guarded.pixelDensity).toBe(.8);
    expect(guarded.lightFps).toBe(30);
    expect(guarded.leafCount).toBe(spec.leafCount);
    expect(guarded.inkRevealFidelity).toBe(spec.inkRevealFidelity);
    expect(budgetBlur(10, 'guarded')).toBe(2);
  });
});
