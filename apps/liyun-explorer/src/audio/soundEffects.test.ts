import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoundEffects } from './soundEffects';

function fixture() {
  const started: string[] = [], stopped = vi.fn();
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const context = {
    state: 'running', currentTime: 0, destination: {}, resume: async () => undefined,
    decodeAudioData: async (input: ArrayBuffer) => new TextDecoder().decode(input),
    createGain: () => ({ ...node(), gain: {value: 0, setTargetAtTime: vi.fn()} }),
    createBufferSource: () => ({ ...node(), context, buffer: '', stop: stopped, start() { started.push(this.buffer); } }),
  } as unknown as AudioContext;
  return { context, started, stopped };
}
const clips = Object.fromEntries(['click-jade', 'click-paper', 'open-menu', 'unlock-map'].map(id => ['./local-sfx/' + id + '.opus', id]));
const runPending = async () => { for (let i = 0; i < 15; i++) await Promise.resolve(); };
const response = (id: string) => ({ok:true as const, arrayBuffer: async () => new TextEncoder().encode(id).buffer});
const volume = () => .4;
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('fixed operation recordings', () => {
  it('decodes the pack once and always plays the same recording for repeated actions', async () => {
    const now = vi.spyOn(performance, 'now');
    const request = vi.fn(async (url: string) => response(url));
    vi.stubGlobal('fetch', request);
    const { context, started } = fixture();
    const sfx = createSoundEffects(clips);
    sfx.warm(context);
    for (const value of [0, 150, 300]) {
      now.mockReturnValue(value);
      sfx.play(context,'confirm',volume);
      await runPending();
    }
    expect(request).toHaveBeenCalledTimes(4);
    expect(started).toEqual(['click-jade','click-jade','click-jade']);
  });

  it('lets the impact replace a menu sound and prevents click noise from cutting it off', async () => {
    const now = vi.spyOn(performance,'now').mockReturnValue(0);
    vi.stubGlobal('fetch', async (url: string) => response(url));
    const { context, started, stopped } = fixture();
    const sfx = createSoundEffects(clips);
    sfx.play(context,'menu-open',volume);
    await runPending();
    now.mockReturnValue(350);
    sfx.play(context,'reward',volume);
    await runPending();
    sfx.play(context,'confirm',volume);
    await runPending();
    expect(started).toEqual(['open-menu','unlock-map']);
    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it('keeps a missing pack silent and cancels an in-flight recording when muted', async () => {
    let complete!: (r: ReturnType<typeof response>) => void;
    const request = vi.fn(() => new Promise(resolve => { complete = resolve; }));
    vi.stubGlobal('fetch', request);
    const { context, started } = fixture();
    createSoundEffects({}).play(context,'confirm',volume);
    expect(request).not.toHaveBeenCalled();
    const sfx = createSoundEffects(clips);
    sfx.play(context,'confirm',volume);
    sfx.stop();
    complete(response('click-jade'));
    await runPending();
    expect(started).toEqual([]);
  });
});
