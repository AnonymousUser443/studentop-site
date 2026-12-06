import { expect, it } from 'vitest';
import { buildGeometry, drawGeometry } from './assembly';
import { lit, shade, Solid } from './solids';
import { flightDirections, type Face, type Point } from './voxels';

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const area = (points: Point[]) => {
  const n = cross(sub(points[1], points[0]), sub(points[2], points[0]));
  let total = 0;
  for (let i = 1; i < points.length - 1; i++) total += dot(cross(sub(points[i], points[0]), sub(points[i + 1], points[0])), n) / Math.hypot(...n);
  return total / 2;
};

/** Every face must wind counter-clockwise seen from the side its shading normal points to. */
function expectOutward(faces: Face[], centre?: Point) {
  for (const face of faces) {
    const winding = cross(sub(face.points[1], face.points[0]), sub(face.points[2], face.points[0]));
    expect(dot(winding, face.normal!), face.color).toBeGreaterThan(0);
    if (centre) {
      const middle = face.points.reduce<Point>((sum, point) => [sum[0] + point[0] / face.points.length, sum[1] + point[1] / face.points.length, sum[2] + point[2] / face.points.length], [0, 0, 0]);
      expect(dot(face.normal!, sub(middle, centre)), face.color).toBeGreaterThan(0);
    }
  }
}

it('winds a box outward on the five faces it keeps', () => {
  const s = new Solid();
  s.box(-6, 0, -4, 6, 5, 4, '#ffffff');
  expect(s.mesh().faces).toHaveLength(5);
  expectOutward(s.mesh().faces, [0, .3, 0]);
});

it('winds every solid primitive outward', () => {
  const s = new Solid();
  s.poly([[-4, 0, 0], [0, 0, 0], [0, 0, 4], [-4, 0, 4]], '#ffffff', [0, 1, 0]);
  s.prism([[-3, -3], [3, -3], [3, 3], [-3, 3]], 0, 2, '#ffffff', '#cccccc');
  s.column(0, 0, 2, 2, 0, 6, '#ffffff', 8);
  s.disc(0, 0, 2, 2, 6, '#ffffff', 8);
  s.ring(0, 0, 2, 2, .5, 1, 6, '#ffffff', 8);
  s.slab([-2, 7, -2], [-2, 7, 2], [2, 7, 2], [2, 7, -2], .5, '#ffffff', '#888888');
  s.stroke([[-6, 0, 0], [-3, 3, 0], [0, 4, 0], [3, 2, 0]], 1, .6, '#ffffff');
  expectOutward(s.mesh().faces);
  expect(s.mesh().voxels).toBeGreaterThan(0);
});

it('leaves a hole in a wall and fills it with a recessed pane, reveals and bars', () => {
  const s = new Solid();
  s.wall('x', 0, 1, -5, 5, 0, 8, '#ffffff', [{ from: -2, to: 2, base: 2, head: 6, glass: '#00aaff', depth: 1, bars: 1, transom: .5, bar: '#888888' }], '#dddddd');
  const { faces } = s.mesh();
  const skin = faces.filter(face => face.normal![2] === 1 && face.points.every(point => point[2] === 0));
  expect(skin).toHaveLength(4);
  for (const face of skin) {
    const xs = face.points.map(point => point[0]), ys = face.points.map(point => point[1]);
    const covers = Math.min(...xs) < 0 && Math.max(...xs) > 0 && Math.min(...ys) < 4 && Math.max(...ys) > 4;
    expect(covers).toBe(false);
  }
  expect(faces.filter(face => face.color === shade('#00aaff', lit([0, 0, 1])))).toHaveLength(1);
  const tones = (tint: string) => new Set([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => shade(tint, lit([x, y, z]))));
  expect(faces.filter(face => tones('#dddddd').has(face.color))).toHaveLength(4);
  expect(faces.filter(face => tones('#888888').has(face.color)).length).toBeGreaterThan(4);
  expectOutward(faces);
});

it('caps a concave footprint without changing its area', () => {
  const s = new Solid();
  const footprint: [number, number][] = [[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6]];
  s.prism(footprint, 0, 3, '#ffffff', '#cccccc');
  const { faces } = s.mesh();
  const cap = faces.filter(face => face.normal![1] === 1);
  // Faces come out in world units, where one plot cell is .12 across.
  expect(cap.reduce((total, face) => total + area(face.points), 0)).toBeCloseTo(20 * .12 * .12, 6);
  expect(faces.filter(face => face.normal![1] === -1).reduce((total, face) => total + area(face.points), 0)).toBeCloseTo(20 * .12 * .12, 6);
  expect(faces).toHaveLength(14);
  expectOutward(faces);
});

it('points window reveals into the opening and mullion sides out of the bars on every wall', () => {
  for (const axis of ['x', 'z'] as const) for (const out of [-1, 1] as const) {
    const along = axis === 'x' ? 0 : 2;
    const s = new Solid();
    s.wall(axis, 0, out, -5, 5, 0, 8, '#ffffff', [
      { from: -2, to: 2, base: 2, head: 6, glass: '#00aaff', depth: 1, bars: 1 },
    ]);
    s.bays(axis, 4, out, -5, 5, 0, 8, '#ffffff', {
      columns: 1, floors: 1, pier: 2, glass: '#00aaff', depth: 1,
    });
    s.curtain(axis, 8, out, -5, 5, 0, 8, { columns: 2, floors: 1, glass: '#00aaff', depth: 1 });
    const faces = s.mesh().faces;
    const plane = (at: number, from: number, to: number) => faces.filter(face => face.points.every(p => {
      const depth = p[axis === 'x' ? 2 : 0] / .12;
      return Math.abs(p[along] / .12 - at) < 1e-7 && depth > from && depth < to;
    })).map(face => face.normal[along]);
    expect(plane(-2, -2, 2)).toEqual([1]);
    expect(plane(2, -2, 2)).toEqual([-1]);
    expect(plane(-4, 2, 6)).toEqual([1]);
    expect(plane(4, 2, 6)).toEqual([-1]);
    for (const [from, to] of [[-2, 2], [6, 10]]) {
      expect(plane(-.2, from, to)).toEqual([-1]);
      expect(plane(.2, from, to)).toEqual([1]);
    }
  }
});

it('flies in cubical fragments from eight directions and restores the exact surface at each landing', () => {
  const s = new Solid();
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 8), lift = i * 2;
    s.box(-40 + (i % 8) * 10, 1, -8 + row * 20, -34 + (i % 8) * 10, 5 + lift, 8 + row * 20, '#ffffff');
  }
  s.column(0, 20, 4, 4, 1, 30, '#ffffff', 12);
  const mesh = s.mesh(), pieces = s.construction(14);
  const flying = pieces.flatMap(piece => piece.faces);
  const landed = pieces.flatMap(piece => piece.landed ?? []);
  expect(pieces.every(piece => !piece.grows)).toBe(true);
  expect(flying.length).toBeGreaterThan(mesh.faces.length);
  expect(flying.every(face => face.points.length === 4 && face.points.every(point =>
    point.every((value, axis) => Math.abs(value - face.points[0][axis]) < .480001)))).toBe(true);
  expect(landed.reduce((total, face) => total + area(face.points), 0))
    .toBeCloseTo(mesh.faces.reduce((total, face) => total + area(face.points), 0), 6);
  expect(new Set(pieces.map(piece => piece.direction)).size).toBe(flightDirections);
  expect(Math.min(...pieces.map(piece => piece.step))).toBeGreaterThanOrEqual(0);
  expect(Math.max(...pieces.map(piece => piece.step))).toBeLessThan(14);

  const geometry = buildGeometry(mesh.faces, pieces, 2);
  const motion = geometry.construction!.motions.reduce((a, b) => a.at + a.duration < b.at + b.duration ? a : b);
  const draw = (time: number) => {
    const shapes: Face[][] = [];
    drawGeometry(geometry, time, (shape) => shapes.push(shape));
    return shapes;
  };
  const touchdown = motion.at + motion.duration;
  expect(draw(touchdown - .01)).toContain(motion.shape);
  expect(draw(touchdown + .01)).toContain(motion.landed);
  expect(draw(geometry.construction!.readyAt)).toEqual([mesh.faces]);
});
