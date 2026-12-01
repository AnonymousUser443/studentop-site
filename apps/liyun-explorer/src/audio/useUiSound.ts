import { useEffect, type RefObject } from 'react';
import { isUiCue, type UiCue } from '../../shared/game-settings.mjs';
import type { CueRequest } from './soundEffects';

export function emitUiSound(kind: UiCue, options?: Omit<CueRequest, 'kind'>) {
  window.dispatchEvent(new CustomEvent('liyun:ui-sfx', {detail: {kind, ...options}}));
}

type PlayUi = (kind: UiCue, options?: Omit<CueRequest, 'kind'>) => void;
const controls = 'button,a[href],summary,[role="button"],[role="link"],[role="switch"],[role="tab"],[role="option"],[data-sfx]';
const disabled = '[inert],:disabled,[aria-disabled="true"],[data-disabled]';
const closeButtons = '.settings-close,.menu-close,.menu-rail-return,.modal-close,.collection-return,.location-stop';
const openButtons = '.menu-login,.menu-rail-button,.enter-campus,[data-testid="dock-activities"],[data-testid="dock-collection"],[data-testid="activity-entry"]';

export function soundForControl(element: HTMLElement): UiCue | null {
  const explicit = element.dataset.sfx;
  if (explicit === 'silent') return null;
  if (isUiCue(explicit)) return explicit;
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
    const hover = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !navigator.userActivation?.hasBeenActive) return;
      const item = control(event.target);
      if (item && item !== control(event.relatedTarget) && soundForControl(item)) play('hover');
    };
    const cue = (event: Event) => {
      const value = (event as CustomEvent<unknown>).detail;
      if (!value || typeof value !== 'object') return;
      const request = value as CueRequest | null;
      if (isUiCue(request?.kind)) play(request.kind, {clip: request.clip, preview: request.preview});
    };
    document.addEventListener('click', click, true);
    document.addEventListener('pointerover', hover, true);
    window.addEventListener('liyun:ui-sfx', cue);
    return () => {
      document.removeEventListener('click', click, true);
      document.removeEventListener('pointerover', hover, true);
      window.removeEventListener('liyun:ui-sfx', cue);
    };
  }, [enabled, play, stage]);
}
