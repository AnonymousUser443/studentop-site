import type { GameSettings } from '../src/types';
/** Shared browser/API defaults, including control, message and custom-quality preferences. */
export const DEFAULT_SETTINGS: GameSettings;
/** Rebuilds the complete settings whitelist; nested overrides are copied and validated. */
export function sanitizeSettings(input: unknown): GameSettings;

export type UiCue = 'confirm' | 'hover' | 'open' | 'cancel' | 'tab' | 'toggle' | 'adjust' | 'map' | 'reward' | 'complete' | 'error';
export type UiSoundChoices = Partial<Record<UiCue, string>>;
export const UI_CUES: Record<UiCue, { label: string; maxSeconds: number; clips: { id: string; title: string; source: string }[] }>;
export const UI_CUE_KEYS: UiCue[];
export function isUiCue(value: unknown): value is UiCue;
export function sanitizeUiSoundChoices(raw: unknown): UiSoundChoices;
