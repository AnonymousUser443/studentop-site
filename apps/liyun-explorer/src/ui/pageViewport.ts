import type { Viewport } from '../types';

// Keep this condition in sync with the pre-React shell in public/assets/arrival.css.
export const PORTRAIT_PAGE_QUERY = '(aspect-ratio < 1/1)';
export const isPageRotated = () => matchMedia(PORTRAIT_PAGE_QUERY).matches;

export function readPageViewport(): Viewport {
  // The shell already has its logical size, including dynamic browser chrome.
  const body = document.body;
  if (body?.clientWidth && body.clientHeight) return { width: body.clientWidth, height: body.clientHeight };
  return isPageRotated() ? { width: innerHeight, height: innerWidth } : { width: innerWidth, height: innerHeight };
}

type ClientPoint = { clientX: number; clientY: number };
type ClientOrigin = { left: number; top: number; right: number };
type ClientBox = ClientOrigin & { bottom: number };

/** Undo the whole-page clockwise quarter-turn for a client point relative to an element. */
export function clientPointInPageRect(point: ClientPoint, rect: ClientOrigin, rotated = isPageRotated()) {
  return rotated ? { x: point.clientY - rect.top, y: rect.right - point.clientX }
    : { x: point.clientX - rect.left, y: point.clientY - rect.top };
}

/** Return a client bounding box relative to the origin's unrotated layout axes. */
export function clientRectInPageRect(box: ClientBox, origin: ClientOrigin, rotated = isPageRotated()) {
  if (rotated) return { left: box.top - origin.top, top: origin.right - box.right,
    right: box.bottom - origin.top, bottom: origin.right - box.left };
  return { left: box.left - origin.left, top: box.top - origin.top,
    right: box.right - origin.left, bottom: box.bottom - origin.top };
}
