import type { FinaleSite, Study } from './catalog';
import type { Point } from './studies';

export const flightEnd = 23.4;
export const titleAt = 24.85;
export const finaleDuration = 28.0;

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (n: number) => n * n * (3 - 2 * n);
export const mix = (a: number, b: number, n: number) => a + (b - a) * n;
export const blend = (a: Point, b: Point, n: number): Point => [mix(a[0], b[0], n), mix(a[1], b[1], n), mix(a[2], b[2], n)];
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Point, b: Point): Point => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export function normal(a: Point): Point {
  const n = Math.hypot(...a);
  return n < .001 ? [0, 0, 1] : [a[0] / n, a[1] / n, a[2] / n];
}
export const position = ({uv}: FinaleSite): Point => [(uv.u - .435) * 105, 0, (uv.v - .51) * 99];

const order: readonly Study[] = ['danfeng', 'lake', 'square', 'motto', 'wencui', 'gantang', 'sports', 'workshop', 'ginkgo', 'field'];
const height: Partial<Record<Study, number>> = { danfeng: 1.45, lake: .40, square: 1.82, motto: .95, wencui: 1.9,
  gantang: 1.2, sports: 2.22, workshop: 2.65, ginkgo: 1.45, field: .45, library: 2.4, museum: 2.25 };
const broad: readonly Study[] = ['lake', 'square', 'sports', 'workshop', 'field'];
const referencePass: Partial<Record<Study, readonly [Point, Point]>> = {
  square: [[4.2, 6.5, -13.1], [-5.8, 4.4, -8.6]],
  // Keep the second knot above the Sports Center canopy.
  sports: [[-4.8, 7.2, -15.2], [7.5, 5.2, -8.5]],
  // Approach from the open side of the track, with the grandstand behind it.
  field: [[10.2, 8.0, 8.3], [-5.0, 7.25, 8.3]],
};
type Knot = { at: number; point: Point };

// Hermite interpolation retains velocity between shots. The vertical tangent is
// limited at peaks and valleys to keep the low passes above the architecture.
function makeSpline(knots: Knot[]) {
  const tangents = knots.map(({ point, at }, index): Point => {
    if (index === 0 || index === knots.length - 1) return [0, 0, 0];
    const a = knots[index - 1], b = knots[index + 1];
    const entering = (point[1] - a.point[1]) / (at - a.at);
    const leaving = (b.point[1] - point[1]) / (b.at - at);
    const vertical = entering * leaving > 0 ? 2 * entering * leaving / (entering + leaving) : 0;
    return [(b.point[0] - a.point[0]) / (b.at - a.at), vertical, (b.point[2] - a.point[2]) / (b.at - a.at)];
  });
  return (time: number): Point => {
    const i = knots.findIndex(knot => knot.at > time);
    if (i < 0) return knots[knots.length - 1].point;
    if (i === 0) return knots[0].point;
    const a = knots[i - 1], b = knots[i], duration = b.at - a.at;
    const t = (time - a.at) / duration, t2 = t * t, t3 = t2 * t;
    const axis = (j: 0 | 1 | 2) => (2*t3 - 3*t2 + 1)*a.point[j] + (t3 - 2*t2 + t)*duration*tangents[i - 1][j]
      + (-2*t3 + 3*t2)*b.point[j] + (t3 - t2)*duration*tangents[i][j];
    return [axis(0), axis(1), axis(2)];
  };
}

export function makeFlight(sites: readonly FinaleSite[]) {
  const rank = (site: FinaleSite) => {
    const index = order.indexOf(site.study);
    return index < 0 ? order.length : index;
  };
  const route = [...sites].sort((a, b) => {
    return rank(a) - rank(b) || a.uv.v - b.uv.v;
  });
  const anchors = route.map(position);
  const interval = (flightEnd - 3.2) / route.length;
  const passes = route.map((site, index) => ({ site, name: site.name, at: 2.45 + index * interval, anchor: anchors[index] }));
  const first = anchors[0], last = anchors[anchors.length - 1];
  const start: Point = [first[0] - 5, 29, first[2] - 18];
  const eyes: Knot[] = [{ at: 0, point: start }];
  const looks: Knot[] = [{ at: 0, point: [first[0] + 2, 1, first[2] + 6] }];
  const offset = (center: Point, heading: Point, ahead: number, side: number, y: number): Point =>
    [center[0] + heading[0] * ahead - heading[2] * side, y, center[2] + heading[2] * ahead + heading[0] * side];

  for (const [index, site] of route.entries()) {
    const { at, anchor } = passes[index];
    const from = anchors[index - 1] ?? start, to = anchors[index + 1] ?? [last[0] - 12, 0, last[2] + 13];
    const incoming = normal([anchor[0] - from[0], 0, anchor[2] - from[2]]);
    const outward = normal([to[0] - anchor[0], 0, to[2] - anchor[2]]);
    const bisector = normal(blend(incoming, outward, .55));
    const turning = incoming[0] * outward[2] - incoming[2] * outward[0];
    const side = Math.abs(turning) > .43 ? -Math.sign(turning) : index % 3 === 1 ? -1 : 1;
    const wide = broad.includes(site.study) ? 2.3 : site.study === 'gantang' ? 1.4 : 0;
    const aimHeight = height[site.study] ?? 1.5;
    const aimDepth = site.study === 'gantang' ? 1.35 : site.study === 'square' ? -1.05 : 0;
    const subject: Point = [anchor[0], 0, anchor[2]+aimDepth];
    const reference = referencePass[site.study];
    const frame = ([x,y,z]: Point): Point => [anchor[0]+x, y, anchor[2]+z];
    eyes.push(
      { at: at - .52, point: reference ? frame(reference[0]) : offset(anchor, incoming, -10 - wide, side * (4.6 + wide), 6.8 + wide * .7) },
      { at: at + .33, point: reference ? frame(reference[1]) : offset(anchor, bisector, -3.5, side * (6.3 + wide), 5.2 + wide * .7) },
    );
    looks.push(
      { at: at - .52, point: offset(subject, outward, .18, 0, aimHeight) },
      { at: at + .33, point: offset(subject, outward, 1.6, 0, aimHeight + .17) },
    );
  }
  eyes.push({ at: flightEnd, point: [last[0] - 16, 18, last[2] + 22] }, { at: 26.2, point: [-10, 91, 81] });
  looks.push({ at: flightEnd, point: [-10, 1, 5] }, { at: 26.2, point: [-2, 0, 1] });
  const eyeAt = makeSpline(eyes), lookAt = makeSpline(looks);
  function cameraAt(time: number) {
    const eye = eyeAt(time), look = lookAt(time);
    const yaw = (at: number) => {
      const delta = sub(lookAt(at), eyeAt(at));
      return Math.atan2(delta[0], delta[2]);
    };
    const change = yaw(time + .14) - yaw(time - .14);
    const roll = -.205 * Math.tanh(Math.sin(change) * 2.65) * (1 - ease(clamp((time - flightEnd) / 2)));
    return { eye, look, roll };
  }
  return { passes, cameraAt };
}
