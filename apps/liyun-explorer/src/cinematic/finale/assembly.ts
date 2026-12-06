import { clamp, ease } from './flight';
import { flightDirections, growthStages, rootDirections, type Face, type Point, type VoxelPiece } from './voxels';

export const courseCount = 14;

type Motion<T> = { shape: T; landed?: T; at: number; duration: number; origin: Point; bend: Point; grows: boolean };
export type Geometry<T> = { settled: T; construction?: { readyAt: number; motions: Motion<T>[] } };

const rest: Point = [0, 0, 0];

function flyIn({ faces, landed, step, direction }: VoxelPiece, passAt: number, cameraBearing: Point): Motion<Face[]> {
  const layer = step / (courseCount - 1);
  const angle = (direction / flightDirections + (step % 3) * .035 + passAt * .047) * Math.PI * 2;
  const rayX = Math.cos(angle), rayZ = Math.sin(angle);
  const foreground = Math.max(0, rayX * cameraBearing[0] + rayZ * cameraBearing[2]) ** 2;
  const distance = (5.2 + (direction % 3) * 1.05) * (1 - .6 * foreground);
  const x = rayX * distance, z = rayZ * distance;
  const high = (.8 + (direction % 4) * .56 + layer * 1.1) * (1 - .23 * foreground);
  const side = direction % 2 ? .25 : -.25;
  const duration = .53 + (direction % 3) * .065;
  const lands = passAt - .43 + layer * .88 + (direction % 4) * .023;
  return {
    shape: faces, landed, at: lands - duration, duration, grows: false,
    origin: [x, high, z], bend: [x * .40 - z * side, high * .4 + .8, z * .40 + x * side],
  };
}

function growFromGround({ faces, step, direction }: VoxelPiece, passAt: number, stagger: number): Motion<Face[]> {
  let upper = 0;
  for (const face of faces) for (const point of face.points) upper = Math.max(upper, point[1]);
  const angle = (direction + .5) * Math.PI * 2 / rootDirections;
  const distance = step < 3 ? .26 : .68 + (direction % 2) * .24;
  const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance;
  return {
    shape: faces, at: passAt - .86 + stagger * .23 + step / (growthStages - 1) * .65,
    duration: step < 3 ? .43 : .53, grows: true,
    // Every block starts completely below the earth, including high crowns.
    origin: [x * .30, -upper - .24, z * .30],
    bend: [x, -upper * .22, z],
  };
}

export function buildGeometry(settled: Face[], pieces: VoxelPiece[], passAt: number,
  { stagger = 0, cameraBearing = rest }: { stagger?: number; cameraBearing?: Point } = {},
): Geometry<Face[]> {
  if (!pieces.length) return { settled };
  const motions = pieces.map(piece => piece.grows ? growFromGround(piece, passAt, stagger) : flyIn(piece, passAt, cameraBearing));
  const readyAt = Math.max(...motions.map(motion => motion.at + motion.duration));
  return { settled, construction: { readyAt, motions } };
}

export function mapGeometry<T, U>(geometry: Geometry<T>, map: (shape: T) => U): Geometry<U> {
  const { settled, construction } = geometry;
  return {
    settled: map(settled),
    construction: construction && {
      ...construction,
      motions: construction.motions.map(({ shape, landed, ...motion }) => ({
        ...motion, shape: map(shape), landed: landed === undefined ? undefined : map(landed),
      })),
    },
  };
}

export function drawGeometry<T>(geometry: Geometry<T>, time: number, draw: (shape: T, offset: Point, clipsToGround: boolean) => void) {
  const { settled, construction } = geometry;
  if (!construction || time >= construction.readyAt) {
    draw(settled, rest, false);
    return;
  }
  for (const motion of construction.motions) {
    if (time < motion.at) continue;
    if (motion.landed !== undefined && time >= motion.at + motion.duration) {
      draw(motion.landed, rest, false);
      continue;
    }
    const timeInMotion = ease(clamp((time - motion.at) / motion.duration));
    const remaining = 1 - timeInMotion;
    const from = remaining ** 2, arc = 2 * timeInMotion * remaining;
    const { origin, bend } = motion;
    draw(motion.shape, [
      origin[0] * from + bend[0] * arc,
      origin[1] * from + bend[1] * arc,
      origin[2] * from + bend[2] * arc,
    ], motion.grows && remaining > 0);
  }
}
