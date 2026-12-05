import { m, VoxelVolume, type Face, type Point, type VoxelPiece } from './voxels';

export const ground: Point[] = [[-37,0,-39],[32,0,-39],[42,0,-27],[42,0,33],[35,0,42],[-37,0,42],[-46,0,30],[-46,0,-29]];
export const avenues: Point[][] = [
  [[-35,.06,-36],[-24,.06,-24],[-18,.06,-12],[-15,.06,-3],[-12,.06,11],[-12,.06,28],[-2,.06,37]],
  [[-43,.07,-2],[-26,.07,-2],[-12,.07,-2],[0,.07,-2],[10,.07,-1],[24,.07,-1],[39,.07,1]],
  [[12,.065,-37],[11,.065,-25],[10,.065,-13],[10,.065,-1],[9,.065,8],[10,.065,21],[13,.065,37]],
  [[-40,.075,17],[-27,.075,19],[-13,.075,19],[1,.075,17],[10,.075,17],[25,.075,20],[38,.075,22]],
  [[-32,.08,-26],[-19,.08,-22],[-6,.08,-21],[9,.08,-19],[26,.08,-14],[36,.08,-11]],
];

export const floor = (x: number, z: number, w: number, d: number, y = 0): Point[] => [
  [x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],
];
export function makeAvenue(points: Point[], width: number) {
  const offset = (i: number, side: number): Point => {
    const point = points[i], a = points[i - 1] ?? point, b = points[i + 1] ?? point;
    const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
    return [point[0] - width * side * dz / length, point[1], point[2] + width * side * dx / length];
  };
  return [...points.map((_, i) => offset(i, -.5)), ...points.map((_, i) => offset(i, .5)).reverse()];
}

type Prop = { anchor: Point; radius: number; faces: Face[]; pieces: () => VoxelPiece[] };
const leaves = [
  [m.pine,m.leaf,m.grass],
  [m.olive,m.moss,m.gold],
  [m.rust,m.maple,m.gold],
  [m.hedge,m.leaf,m.olive],
  [m.clay,m.mapleDark,m.copper],
] as const;

const trees = new Map<string, { faces: Face[]; pieces: VoxelPiece[] }>();
function treeMesh(tint: number, tier: number) {
  const key = tint + ':' + tier;
  const cached = trees.get(key);
  if (cached) return cached;
  const [shade, body, tip] = leaves[tint];
  const v = new VoxelVolume();
  v.box(-1,0,-1,1,6,1,m.bark,'wood');
  v.box(-2,4,-1,3,5,1,m.wood,'wood');
  v.box(-3,5,-3,3,7,3,shade,'crown');
  v.box(-4,7,-2,4,9,2,body,'crown');
  v.box(-2,7,-4,2,9,4,body,'crown');
  v.box(-3,8,-3,3,10,3,body,'crown');
  v.box(-2+tier,10,-3,2+tier,11,2,tip,'crown');
  v.box(-3,8,1,0,10,4,shade,'crown');
  v.box(2,8,-3,4,10,0,tip,'crown');
  v.box(-1+tier,11,-1,1+tier,12,1,tip,'crown');
  const mesh = { faces: v.mesh().faces, pieces: v.construction(0) };
  trees.set(key, mesh);
  return mesh;
}

function tree(x: number, z: number, h: number, width: number, tint: number, turn: number): Prop {
  const angle = Math.floor(turn*4) * Math.PI/2;
  const sin = Math.round(Math.sin(angle)), cos = Math.round(Math.cos(angle));
  const worldFace = ({points,normal,color}: Face): Face => ({
    points: points.map(([a,b,c]) => [x + (a*cos + c*sin)*width*2.08, b*h/1.44, z+(c*cos-a*sin)*width*2.08]),
    normal: normal && [normal[0]*cos+normal[2]*sin,normal[1],normal[2]*cos-normal[0]*sin],
    color,
  });
  const mesh = treeMesh(tint, Math.floor(turn*3)-1);
  return {
    anchor: [x, h*.5, z], radius: Math.max(h, width), faces: mesh.faces.map(worldFace),
    pieces: () => mesh.pieces.map(piece => ({ ...piece, faces: piece.faces.map(worldFace) })),
  };
}

function distanceToAvenue(x: number, z: number) {
  let nearest = Infinity;
  for (const avenue of avenues) for (let i = 1; i < avenue.length; i++) {
    const a = avenue[i - 1], b = avenue[i], dx = b[0]-a[0], dz = b[2]-a[2];
    const f = Math.max(0, Math.min(1, ((x-a[0])*dx + (z-a[2])*dz) / (dx*dx+dz*dz)));
    nearest = Math.min(nearest, Math.hypot(x-a[0]-f*dx, z-a[2]-f*dz));
  }
  return nearest;
}

export function makeCampus(landmarks: Point[]) {
  const plants: Prop[] = [];
  const gardens: Face[] = [];
  let seed = 307;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const clear = (x: number, z: number, room: number) => landmarks.every(([lx,,lz]) => Math.hypot(lx - x, lz - z) > room);
  const inside = (x: number, z: number) => Math.abs(x + 2) < 42 && Math.abs(z) < 39 && Math.abs(x + 2) + Math.abs(z) < 68;
  for (let row = -9; row < 10; row++) for (let col = -10; col < 10; col++) {
    const x = col * 4.14 + random() * 2.85, z = row * 4.04 + random() * 2.85;
    if (!inside(x, z) || !clear(x, z, 5.9)) continue;
    const verge = distanceToAvenue(x, z);
    if (verge < 1.65) continue;
    const canopy = Math.sin(x * .29 + z * .13) + Math.cos(z * .36 - x * .22);
    const autumn = x < -12 && z < -9 || z > 8 && x < 0;
    const range = autumn ? [1, 2, 4, 3] : [0, 3, 1, 0];
    const h = 1.1 + random() * (canopy > .2 ? 2.6 : 1.3);
    plants.push(tree(x, z, h, h * (.32 + random() * .18), range[Math.floor(random() * 4)], random()));
    if (canopy > .44 && verge > 3.8 && clear(x-1.4, z+1.3, 6.25)) {
      plants.push(tree(x-1.4, z+1.3, h*.65, h*.28, range[0], random()));
    }
    if (random() < .52 && verge > 3.3 && clear(x, z, 7.5)) {
      const length = 2.3 + Math.abs(canopy) * 1.45, edge = canopy > .2 ? '#a5aa75' : '#b4a779';
      gardens.push({ points: floor(x, z, length, 3.1, .015), color: edge },
        { points: floor(x+.49, z+.74, length*.8, 3.3, .017), color: canopy > .2 ? '#a0a16d' : '#b5aa7b' });
    }
  }
  return { plants, gardens };
}
