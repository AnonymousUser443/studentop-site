import { describe, expect, it } from 'vitest';
import { clientPointInPageRect, clientRectInPageRect } from './pageViewport';

describe('whole-page viewport coordinates', () => {
  it('keeps original axes for native landscape, including an offset surface', () => {
    const origin = { left: 18, top: 24, right: 818 };
    expect(clientPointInPageRect({ clientX: 68, clientY: 64 }, origin, false)).toEqual({ x: 50, y: 40 });
    expect(clientRectInPageRect({ left: 68, top: 64, right: 168, bottom: 94 }, origin, false))
      .toEqual({ left: 50, top: 40, right: 150, bottom: 70 });
  });

  it('projects a clockwise portrait gesture and label box back onto logical landscape axes', () => {
    const origin = { left: 8, top: 18, right: 368 };
    expect(clientPointInPageRect({ clientX: 328, clientY: 68 }, origin, true)).toEqual({ x: 50, y: 40 });
    expect(clientPointInPageRect({ clientX: 328, clientY: 168 }, origin, true)).toEqual({ x: 150, y: 40 });
    expect(clientRectInPageRect({ left: 298, top: 68, right: 328, bottom: 168 }, origin, true))
      .toEqual({ left: 50, top: 40, right: 150, bottom: 70 });
  });
});
