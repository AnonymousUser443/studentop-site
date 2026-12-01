import { UI_CUES, type UiCue, type UiSoundChoices } from '../../shared/game-settings.mjs';
import localUrls from './localSoundAssets';
import builtinUrls from './builtinSoundAssets';

const soundUrls = { ...Object.fromEntries(Object.entries(builtinUrls).map(([key, url]) => [key.replace('/builtin-sfx/', '/local-sfx/'), url])), ...localUrls };

export function soundOptions(kind: UiCue, urls: Record<string, string> = soundUrls) {
  return UI_CUES[kind].clips.filter(clip => urls[`./local-sfx/${clip.id}.opus`]);
}

export type CueRequest = { kind: UiCue; clip?: string; preview?: boolean };
const groups: Partial<Record<UiCue, number>> = { hover: 145, adjust: 170, map: 160, reward: 400, complete: 600 };
const levels: Partial<Record<UiCue, number>> = { hover: .25, adjust: .32, map: .53, open: .55, cancel: .55, reward: .8, complete: .9 };
const maxVoices = 4;

export function createSoundEffects(urls: Record<string, string> = soundUrls) {
  const buffers = new Map<string, AudioBuffer>();
  const pending = new Map<string, Promise<AudioBuffer | undefined>>();
  const last = new Map<UiCue, number>();
  const counts = new Map<UiCue, number>();
  const voices = new Map<AudioBufferSourceNode, GainNode>();
  const unavailable = new Set<string>();
  let previewVoice: AudioBufferSourceNode | undefined;
  let epoch = 0, previewEpoch = 0, mixer: DynamicsCompressorNode | null = null;
  const uri = (id: string) => urls[`./local-sfx/${id}.opus`];
  const load = (ctx: AudioContext, id: string) => {
    if (!uri(id) || unavailable.has(id)) return Promise.resolve(undefined);
    const cached = buffers.get(id);
    if (cached) return Promise.resolve(cached);
    const existing = pending.get(id);
    if (existing) return existing;
    const task = fetch(uri(id))
      .then(res => { if (!res.ok) throw new Error('SFX request failed'); return res.arrayBuffer(); })
      .then(bytes => ctx.decodeAudioData(bytes))
      .then(buffer => { buffers.set(id, buffer); return buffer; })
      .catch(() => { if (ctx.state !== 'closed') unavailable.add(id); return undefined; })
      .finally(() => { pending.delete(id); });
    pending.set(id, task);
    return task;
  };
  const end = (node: AudioBufferSourceNode) => {
    const gain = voices.get(node);
    if (!gain) return;
    if (node === previewVoice) previewVoice = undefined;
    voices.delete(node); node.disconnect(); gain.disconnect();
  };
  const stop = () => {
    epoch++; last.clear();
    for (const node of voices.keys()) { node.stop(); end(node); }
  };
  const voice = (ctx: AudioContext, buffer: AudioBuffer, kind: UiCue, volume: number) => {
    if (!mixer || mixer.context !== ctx) {
      mixer = ctx.createDynamicsCompressor();
      // The compressor is a final guard for rapid, overlapping transients.
      mixer.connect(ctx.destination);
    }
    if (voices.size >= maxVoices) {
      const oldest = voices.keys().next().value!; oldest.stop(); end(oldest);
    }
    const node = ctx.createBufferSource(), gain = ctx.createGain();
    node.buffer = buffer; gain.gain.value = volume * (levels[kind] ?? .5);
    node.connect(gain); gain.connect(mixer);
    voices.set(node, gain); node.onended = () => end(node); node.start();
    return node;
  };
  let warmed: AudioContext | null = null;
  return {
    stop,
    warm(ctx: AudioContext) {
      if (warmed === ctx) return;
      warmed = ctx;
      // The full curated pack is small; warm common controls first, then outcome sounds.
      const keys = ['confirm', 'open', 'cancel', 'tab', 'toggle', 'map', 'adjust', 'hover', 'reward', 'complete', 'error'] as const;
      void (async () => {
        for (const kind of keys) {
          if (ctx.state === 'closed') break;
          await Promise.all(soundOptions(kind, urls).map(clip => load(ctx, clip.id)));
        }
      })();
    },
    play(ctx: AudioContext, cue: CueRequest, read: () => {volume: number; choices: UiSoundChoices} | null, fallback: () => void) {
      const initial = read();
      if (!initial) return;
      const {kind, clip, preview} = cue, at = performance.now();
      if (!preview && at - (last.get(kind) ?? -Infinity) < (groups[kind] ?? 55)) return;
      last.set(kind, at);
      const clips = soundOptions(kind, urls);
      const index = counts.get(kind) ?? 0;
      const chosen = clips.find(item => item.id === (clip ?? initial.choices[kind])) ?? clips[index % clips.length];
      if (!clip && !initial.choices[kind] && clips.length) counts.set(kind, index + 1);
      if (preview && previewVoice) { previewVoice.stop(); end(previewVoice); }
      const generation = epoch, previewId = preview ? ++previewEpoch : 0;
      const finish = (sample?: AudioBuffer) => {
        const current = read();
        if (!current || epoch !== generation || (preview && previewId !== previewEpoch) || ctx.state !== 'running') return;
        if (sample) {
          const node = voice(ctx, sample, kind, current.volume);
          if (preview) previewVoice = node;
        }
        else fallback();
      };
      const cached = chosen && buffers.get(chosen.id);
      if (ctx.state === 'running' && (cached || !chosen)) { finish(cached); return; }
      const ready = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
      const loaded = chosen && load(ctx, chosen.id);
      void ready.then(async () => {
        if (!loaded) { finish(); return; }
        let timeout: number | undefined;
        const sample = await (preview ? loaded : Promise.race([loaded, new Promise<undefined>(resolve => { timeout = window.setTimeout(resolve, 110); })]));
        clearTimeout(timeout);
        // A stale normal action should not produce a late click when audio activation was deferred.
        if (preview || performance.now() - at < 260) finish(sample);
      }).catch(() => undefined);
    },
  };
}
