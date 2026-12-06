import type { DeckPosition } from './deck';

export type ProjectionState = DeckPosition & {
  blackout: boolean;
};

export type ProjectionCommand =
  | { type: 'connect' }
  | { type: 'go'; index: number }
  | { type: 'cue'; cue: number }
  | { type: 'step'; offset: 1 | -1 }
  | { type: 'video' }
  | { type: 'blackout' };

export type ProjectionMessage = ProjectionCommand | { type: 'state'; state: ProjectionState };

const sessionKey = 'riyunProjection';
const blackoutKey = 'riyunBlackout';
const cueKey = 'riyunCue';

export function getProjectionSession() {
  const saved = history.state?.[sessionKey];
  if (typeof saved === 'string') return saved;

  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, '0')).join('');
}

export function readProjectionBlackout() {
  return history.state?.[blackoutKey] === true;
}

export function readProjectionCue() {
  const saved = history.state?.[cueKey];
  return Number.isInteger(saved) && saved >= 0 ? Number(saved) : 0;
}

export function syncProjectionLocation(session: string, slideId: string, cue: number, blackout: boolean) {
  const hash = `#${slideId}`;
  if (location.hash !== hash || history.state?.[sessionKey] !== session || cue !== readProjectionCue() || blackout !== readProjectionBlackout()) {
    history.replaceState({ ...history.state, [sessionKey]: session, [blackoutKey]: blackout, [cueKey]: cue }, '', hash);
  }
}

export function openProjectionChannel(session: string) {
  return new BroadcastChannel(`riyun-defense:${session}`);
}
