import { cross, dot, sub } from './flight';
import { flightDirections, type Face, type Point, type VoxelPiece } from './voxels';

export type SolidFace = Face & { material: string; normal: Point };

const edge = .48;
const epsilon = 1e-7;
type Cell = {
  coordinates: [number, number, number]; landed: Face[]; material: string; area: number; band: number;
};
const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

function clip(points: Point[], axis: number, plane: number, sign: number) {
  const result: Point[] = [];
  for (const [i, b] of points.entries()) {
    const a = points[(i + points.length - 1) % points.length];
    const da = (a[axis] - plane) * sign, db = (b[axis] - plane) * sign;
    if (da * db < 0) {
      const t = da / (da - db);
      const p: [number, number, number] = [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
      ];
      p[axis] = plane;
      result.push(p);
    }
    if (db >= 0) result.push(b);
  }
  return result;
}

function fragments(face: SolidFace, visit: (coordinates: Cell['coordinates'], points: Point[]) => void) {
  function slice(points: Point[], axis: number, coordinates: number[]) {
    if (axis === 3) {
      visit([coordinates[0], coordinates[1], coordinates[2]], points);
      return;
    }
    const values = points.map(p => p[axis]);
    const low = Math.min(...values), high = Math.max(...values);
    if (high - low < epsilon) {
      // A surface on a grid line belongs to the cube on its interior side.
      slice(points, axis + 1, [...coordinates, Math.floor((low - face.normal[axis] * epsilon) / edge)]);
      return;
    }
    const first = Math.floor((low + epsilon) / edge), last = Math.floor((high - epsilon) / edge);
    for (let i = first; i <= last; i++) {
      const above = i === first ? points : clip(points, axis, i * edge, 1);
      const within = i === last ? above : clip(above, axis, (i + 1) * edge, -1);
      if (within.length >= 3) slice(within, axis + 1, [...coordinates, i]);
    }
  }
  // Keep folded roof panels on the same triangles as the finished renderer.
  const points = face.points;
  if (points.some(p => Math.abs(dot(sub(p, points[0]), face.normal)) > epsilon)) {
    for (let i = 1; i < points.length - 1; i++) slice([points[0], points[i], points[i + 1]], 0, []);
  } else {
    slice(points, 0, []);
  }
}

export function buildSolidCourses(faces: SolidFace[], steps: number, lighting: (material: string, normal: Point) => string): VoxelPiece[] {
  const cells = new Map<string, Cell>();
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const face of faces) fragments(face, (coordinates, points) => {
    let area = 0;
    for (let i = 1; i < points.length - 1; i++) area += Math.hypot(...cross(sub(points[i], points[0]), sub(points[i + 1], points[0])));
    if (area < epsilon) return;
    const id = key(...coordinates);
    let cell = cells.get(id);
    if (!cell) {
      cell = { coordinates, landed: [], material: face.material, area: 0, band: 0 };
      cells.set(id, cell);
      for (const [axis, value] of coordinates.entries()) {
        low[axis] = Math.min(low[axis], value);
        high[axis] = Math.max(high[axis], value);
      }
    }
    cell.landed.push({ points, normal: face.normal, color: face.color });
    if (area > cell.area) {
      cell.area = area;
      cell.material = face.material;
    }
  });
  const span = high.map((end, i) => Math.max(1, end - low[i]));
  for (const cell of cells.values()) {
    const [x, y, z] = cell.coordinates.map((value, i) => value - low[i]);
    const seed = (Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 83492791) ^ Math.imul(z + 1, 19349663)) >>> 0;
    const layer = .66 * y / span[1] + .21 * (.32 * x / span[0] + .68 * z / span[2]);
    const step = Math.floor(steps * (layer + .12 * (seed & 255) / 255));
    cell.band = step * flightDirections + (seed >>> 8) % flightDirections;
  }

  const bands = new Map<number, VoxelPiece & { landed: Face[] }>();
  for (const cell of cells.values()) {
    let course = bands.get(cell.band);
    if (!course) {
      course = { faces: [], landed: [], step: Math.floor(cell.band / flightDirections), direction: cell.band % flightDirections, grows: false };
      bands.set(cell.band, course);
    }
    for (const face of cell.landed) course.landed.push(face);
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
      const neighbor = [...cell.coordinates] as Cell['coordinates'];
      neighbor[axis] += sign;
      if (cells.get(key(...neighbor))?.band === cell.band) continue;
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const normal: [number, number, number] = [0, 0, 0];
      normal[axis] = sign;
      const points = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
        const p = cell.coordinates.map(value => value * edge) as [number, number, number];
        if (sign > 0) p[axis] += edge;
        p[u] += a * edge;
        p[v] += b * edge;
        return p;
      });
      course.faces.push({ points: sign > 0 ? points : points.reverse(), normal, color: lighting(cell.material, normal) });
    }
  }
  return [...bands.values()];
}
