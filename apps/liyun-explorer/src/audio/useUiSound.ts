import { useEffect, type RefObject } from 'react';
import type { UiCue } from '../../shared/game-settings.mjs';
import { fixedSounds } from '../../shared/fixed-sounds.mjs';

const isUiCue = (value: unknown): value is UiCue => typeof value === 'string' && Object.hasOwn(fixedSounds, value);

export function emitUiSound(kind: UiCue) {
  window.dispatchEvent(new CustomEvent('liyun:ui-sfx', {detail: {kind}}));
}

type PlayUi = (kind: UiCue) => void;
const controls = 'button,a[href],summary,[role="button"],[role="link"],[role="switch"],[role="tab"],[role="option"],[data-sfx]';
const disabled = '[inert],:disabled,[aria-disabled="true"],[data-disabled]';
const closeButtons = '.settings-close,.modal-close,.collection-return,.location-stop';
const openButtons = '.menu-login,.menu-rail-button,.enter-campus,[data-testid="dock-activities"],[data-testid="dock-collection"],[data-testid="activity-entry"]';

export function soundForControl(element: HTMLElement): UiCue | null {
  const explicit = element.dataset.sfx;
  if (explicit === 'silent') return null;
  if (isUiCue(explicit)) return explicit;
  if (element.matches('.menu-close,.menu-rail-return')) return 'menu-close';
  if (element.matches('[data-testid="dock-activities"],[data-testid="activity-entry"]')) return 'activity-open';
  const role = element.getAttribute('role');
  if (role === 'tab') return 'tab';
  if (role === 'switch' || role === 'option') return 'toggle';
  if (element.matches('summary')) return element.parentElement?.hasAttribute('open') ? 'cancel' : 'open';
  if (element.matches(closeButtons)) return 'cancel';
  if (element.matches(openButtons)) return 'open';
  return 'confirm';
}

/** Delegates native mouse, touch and keyboard clicks, including this app's portal controls. */
export function useUiSound(stage: RefObject<HTMLElement | null>, play: PlayUi, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const control = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null;
      const element = target.closest<HTMLElement>(controls);
      if (!element || element.closest(disabled)) return null;
      return stage.current?.contains(element) || element.closest('[data-radix-popper-content-wrapper],[role="dialog"],.menu-screen,.settings-screen') ? element : null;
    };
    const click = (event: MouseEvent) => {
      const item = control(event.target);
      const kind = item && soundForControl(item);
      if (kind) play(kind);
    };
    const cue = (event: Event) => {
      const value = (event as CustomEvent<unknown>).detail;
      if (!value || typeof value !== 'object') return;
      const { kind } = value as { kind?: unknown };
      if (isUiCue(kind)) play(kind);
    };
    document.addEventListener('click', click, true);
    window.addEventListener('liyun:ui-sfx', cue);
    return () => {
      document.removeEventListener('click', click, true);
      window.removeEventListener('liyun:ui-sfx', cue);
    };
  }, [enabled, play, stage]);
}
