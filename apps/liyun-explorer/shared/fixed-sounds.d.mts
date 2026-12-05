import type { UiCue } from './game-settings.mjs';
export const recordings: Record<string, [file: string, limitSeconds: number]>;
export const fixedSounds: Partial<Record<UiCue, string>>;
