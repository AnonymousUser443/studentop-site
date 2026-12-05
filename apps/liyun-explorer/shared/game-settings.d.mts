import type { GameSettings } from '../src/types';
/** Shared browser/API defaults, including control, message and custom-quality preferences. */
export const DEFAULT_SETTINGS: GameSettings;
/** Rebuilds the complete settings whitelist; nested overrides are copied and validated. */
export function sanitizeSettings(input: unknown): GameSettings;

type LegacyCue = 'confirm' | 'hover' | 'open' | 'cancel' | 'tab' | 'toggle' | 'adjust' | 'map' | 'reward' | 'complete' | 'error';
export type UiCue = Exclude<LegacyCue, 'hover'> | 'menu-open' | 'menu-close' | 'activity-open' | 'map-open' | 'title-hit';
export type UiSoundChoices = Partial<Record<LegacyCue, string>>;
export const UI_CUES: Record<LegacyCue, { label: string; maxSeconds: number; clips: { id: string; title: string; source: string }[] }>;
export const UI_CUE_KEYS: LegacyCue[];
export function isUiCue(value: unknown): value is LegacyCue;
export function sanitizeUiSoundChoices(raw: unknown): UiSoundChoices;
