import type { UiCue } from '../../shared/game-settings.mjs';
import { fixedSounds } from '../../shared/fixed-sounds.mjs';
import localUrls from './localSoundAssets';

const priority = (kind: UiCue) => kind === 'reward' || kind === 'complete' || kind === 'title-hit' ? 3
  : kind === 'open' || kind === 'cancel' || kind.endsWith('-open') || kind.endsWith('-close') ? 2 : 1;

export function createSoundEffects(urls: Record<string, string> = localUrls) {
  const buffers = new Map<string, AudioBuffer>();
  const pending = new Map<string, Promise<AudioBuffer | undefined>>();
  const missing = new Set<string>();
  const last = new Map<string, number>();
  let state: { node: AudioBufferSourceNode; gain: GainNode; priority: number } | undefined;
  let waiting: { serial: number; priority: number } | undefined;
  let serial = 0, warmed: AudioContext | null = null;

  function load(ctx: AudioContext, id: string) {
    const url = urls['./local-sfx/' + id + '.opus'];
    if (!url || missing.has(id)) return Promise.resolve(undefined);
    const cached = buffers.get(id);
    if (cached) return Promise.resolve(cached);
    const existing = pending.get(id);
    if (existing) return existing;
    const task = fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Sound unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => ctx.decodeAudioData(bytes))
      .then(buffer => { buffers.set(id, buffer); return buffer; })
      .catch(() => { if (ctx.state !== 'closed') missing.add(id); return undefined; })
      .finally(() => { pending.delete(id); });
    pending.set(id, task);
    return task;
  }

  function stopVoice(fade: boolean) {
    const active = state;
    state = undefined;
    if (!active) return;
    const now = active.node.context.currentTime;
    if (!fade) { active.node.stop(); return; }
    active.gain.gain.setTargetAtTime(0, now, .005);
    active.node.stop(now + .025);
  }

  return {
    stop() { waiting = undefined; last.clear(); stopVoice(false); },
    warm(ctx: AudioContext) {
      if (warmed === ctx) return;
      warmed = ctx;
      for (const id of new Set(Object.values(fixedSounds))) if (id) void load(ctx, id);
    },
    play(ctx: AudioContext, kind: UiCue, readVolume: () => number) {
      const id = fixedSounds[kind];
      if (!id || !urls['./local-sfx/' + id + '.opus'] || readVolume() <= 0) return;
      const level = priority(kind), time = performance.now();
      if (level < Math.max(state?.priority ?? 0, waiting?.priority ?? 0)
        || time - (last.get(id) ?? -Infinity) < (kind === 'adjust' ? 145 : level === 3 ? 350 : 80)) return;
      last.set(id, time);
      const request = ++serial;
      waiting = { serial: request, priority: level };
      const ready = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      void Promise.all([ready, load(ctx, id)]).then(([, buffer]) => {
        if (waiting?.serial !== request) return;
        waiting = undefined;
        const volume = readVolume();
        if (!buffer || ctx.state !== 'running' || volume <= 0 || performance.now() - time > 260) return;
        stopVoice(true);
        const node = ctx.createBufferSource(), gain = ctx.createGain();
        node.buffer = buffer; gain.gain.value = volume;
        node.connect(gain); gain.connect(ctx.destination);
        state = { node, gain, priority: level };
        node.onended = () => {
          if (state?.node === node) state = undefined;
          node.disconnect(); gain.disconnect();
        };
        node.start();
      }).catch(() => { if (waiting?.serial === request) waiting = undefined; });
    },
  };
}
