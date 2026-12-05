export const glyphs = [
  { text: '理', hit: .40, travel: .41, offset: -18, tilt: -12, strength: 1 },
  { text: '韵', hit: .91, travel: .36, offset: 12, tilt: 8, strength: .87 },
  { text: '寻', hit: 1.45, travel: .44, offset: -8, tilt: -7, strength: 1.06 },
  { text: '踪', hit: 2.08, travel: .48, offset: 18, tilt: 10, strength: 1.24 },
] as const;

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function glyphAt(index: number, time: number, reduced: boolean) {
  if (reduced) return { x: 0, y: 0, angle: 0, opacity: 1, squash: 1, ring: 0 };
  const {hit, travel, tilt, offset} = glyphs[index];
  const remaining = hit - time;
  if (remaining > 0) {
    const phase = clamp(1 - remaining / travel);
    return {
      x: offset * (1 - phase), y: (-216 - index * 7) * (1 - phase ** 2.8),
      angle: tilt * (1 - phase), opacity: clamp(phase * 4), squash: 1, ring: 0,
    };
  }
  const age = -remaining;
  const decay = 1 - clamp(age / .38);
  const bounce = Math.sin(age * 27) * decay ** 2;
  return { x: 0, y: -bounce * 13, angle: tilt * bounce * -.13, opacity: 1,
    squash: 1 - Math.cos(age * 31) * .14 * decay ** 3, ring: decay ** 2 };
}

export function shakeAt(index: number, age: number, strength: number) {
  if (index < 0) return { x: 0, y: 0, angle: 0 };
  const decay = (1 - clamp(age / .34)) ** 2.2;
  const amount = decay * glyphs[index].strength * strength;
  const direction = index % 2 ? -1 : 1;
  return {
    x: direction * Math.cos(age * 61) * amount,
    y: Math.cos(age * 53 + .23) * amount * .64,
    angle: -direction * Math.cos(age * 65) * amount * .042,
  };
}
