import { afterEach, describe, expect, it, vi } from 'vitest';
import { sanitizeSettings } from '../../shared/game-settings.mjs';
import { createSoundEffects } from './soundEffects';

function fixture() {
  const started: string[] = [], stopped = vi.fn();
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const context = {
    state: 'running', destination: {}, resume: async () => undefined,
    decodeAudioData: async (input: ArrayBuffer) => new TextDecoder().decode(input),
    createDynamicsCompressor: () => ({ ...node(), context }),
    createGain: () => ({ ...node(), gain: {value: 0} }),
    createBufferSource: () => ({ ...node(), buffer: '', stop: stopped, start() { started.push(this.buffer); } }),
  } as unknown as AudioContext;
  return { context, started, stopped };
}
const clips = Object.fromEntries(['click-jade', 'click-paper', 'click-wood'].map(id => [`./local-sfx/${id}.opus`, id]));
const runPending = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('operation sound effects', () => {
  it('round trips valid choices, drops unknown keys and cross-category clips, and defaults to rotation', () => {
    const state = sanitizeSettings({ uiSoundChoices: {confirm: 'click-paper', map: 'click-jade', bad: 'external-url', cancel: 'rotate'} });
    expect(state.uiSoundChoices).toEqual({confirm: 'click-paper'});
    expect(sanitizeSettings(state)).toEqual(state);
    expect(sanitizeSettings({}).uiSoundChoices).toEqual({});
  });
  it('decodes each source once, plays in rotation, then honours a stored fixed choice', async () => {
    const now = vi.spyOn(performance, 'now');
    const request = vi.fn(async (url: string) => ({ok:true, arrayBuffer: async () => new TextEncoder().encode(url).buffer}));
    vi.stubGlobal('fetch', request);
    const {context, started} = fixture();
    const sfx = createSoundEffects(clips), fallback = vi.fn();
    sfx.warm(context);
    await runPending();
    for (const [index, choices] of [{}, {}, {confirm: 'click-wood'}, {confirm:'click-wood'}].entries()) {
      now.mockReturnValue(100 * index);
      sfx.play(context, {kind:'confirm'}, () => ({volume:.4, choices}), fallback);
    }
    expect(request).toHaveBeenCalledTimes(3);
    expect(started).toEqual(['click-jade', 'click-paper', 'click-wood', 'click-wood']);
    expect(fallback).not.toHaveBeenCalled();
  });
  it('uses one synth cue when no local pack exists, skips muted cues and bounds rapid gestures', () => {
    const {context, started} = fixture();
    const sfx = createSoundEffects({}), fallback = vi.fn();
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const allowed = () => ({volume:.4, choices:{}});
    sfx.play(context, {kind:'map'}, allowed, fallback);
    now.mockReturnValue(20);
    sfx.play(context, {kind:'map'}, allowed, fallback);
    now.mockReturnValue(200);
    sfx.play(context, {kind:'map'}, () => null, fallback);
    expect(started).toEqual([]);
    expect(fallback).toHaveBeenCalledTimes(1);
  });
  it('mute/stop cancels a pending audition without replaying later', async () => {
    let complete!: (r: {ok:true; arrayBuffer():Promise<ArrayBuffer>}) => void;
    vi.stubGlobal('fetch', () => new Promise(resolve => { complete = resolve; }));
    const {context, started} = fixture();
    const sfx = createSoundEffects(clips), fallback = vi.fn();
    sfx.play(context, {kind:'confirm', clip:'click-jade', preview:true}, () => ({volume:.4, choices:{}}), fallback);
    sfx.stop();
    complete({ok:true, arrayBuffer: async () => new TextEncoder().encode('click-jade').buffer});
    await runPending();
    expect(started).toEqual([]);
    expect(fallback).not.toHaveBeenCalled();
  });
});
