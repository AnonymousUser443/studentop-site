import { expect, it } from 'vitest';
import { glyphAt, glyphs, shakeAt } from './titleMotion';
import { finaleDuration, titleAt } from './flight';

it('lands four glyphs on distinct beats with a visible impact and settled title', () => {
  for (const [i, glyph] of glyphs.entries()) {
    expect(glyphAt(i, glyph.hit - glyph.travel, false).opacity).toBeCloseTo(0);
    expect(glyphAt(i, glyph.hit - .07, false).y).toBeLessThan(-30);
    expect(glyphAt(i, glyph.hit, false).squash).toBeLessThan(.91);
    if (i) expect(glyph.hit - glyphs[i-1].hit).toBeGreaterThan(.4);
    expect(Math.abs(shakeAt(i, 0, 24).x)).toBeGreaterThan(20);
    expect(shakeAt(i, .34, 24).x).toBeCloseTo(0);
    expect(glyphAt(i, finaleDuration - titleAt, false)).toMatchObject({ opacity: 1, squash: 1, ring: 0 });
    expect(glyphAt(i, 0, true)).toMatchObject({ y: 0, opacity: 1, ring: 0 });
  }
});
