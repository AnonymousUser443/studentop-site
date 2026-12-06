import { buildGeometry, courseCount, drawGeometry, type Geometry } from './assembly';
import type { Study } from './catalog';
import {
  blend, clamp, cross, dot, ease, flightEnd, makeFlight, mix, normal, sub,
} from './flight';
import { avenues, floor, ground, makeAvenue, makeCampus } from './landscape';
import { makeStudy, type Face, type Point } from './studies';
import { rootDirections, type VoxelPiece } from './voxels';
import { createWebGlScene } from './webgl';

const border: Face[] = ground.map((a, i) => {
  const b = ground[(i + 1) % ground.length];
  return { points: [a, b, [b[0], -1.35, b[2]], [a[0], -1.35, a[2]]], color: i % 2 ? '#a58255' : '#806844' };
});
const paths = avenues.map((points, i) => makeAvenue(points, i === 1 ? 2.25 : 1.54));
const shoulders = avenues.map((points, i) => makeAvenue(points.map(([x,y,z]) => [x,y-.01,z]), i === 1 ? 2.62 : 1.81));
const hills = Array.from({ length: 36 }, (_, i): Face => {
  const angle = i * Math.PI * 2 / 36, dist = 112 + (i % 3) * 22;
  const x = Math.cos(angle) * dist, z = Math.sin(angle) * dist;
  const tx = -Math.sin(angle), tz = Math.cos(angle);
  return { points: [[x-tx*43,-6,z-tz*43], [x-tx*18,5+(i%4)*3,z-tz*18], [x+tx*4,15+(i*17)%20,z+tz*4],
    [x+tx*24,7+(i%3)*6,z+tz*24], [x+tx*52,-6,z+tz*52]], color: ['#576e5e', '#657861', '#788267', '#53695b'][i % 4] };
});

/** Culture Square and the Sports Center are composed for their flyby angles from the photo reference. */
const studyHeading = (study: Study) => (study === 'square' ? -170 : study === 'sports' ? 156 : 0) * Math.PI / 180;

/** Places a study's settled faces and assembly pieces in world space at its campus anchor. */
export function placeStudy(study: Study, anchor: Point, mesh: { faces: Face[]; pieces: VoxelPiece[] }) {
  const heading = studyHeading(study), sin = Math.sin(heading), cos = Math.cos(heading);
  const orient = ([x, y, z]: Point): Point => [x * cos + z * sin, y, z * cos - x * sin];
  const toWorld = (faces: Face[]): Face[] => faces.map(({ points, color, normal }): Face => ({
    points: points.map(point => {
      const [x, y, z] = orient(point);
      return [x + anchor[0], y + .09, z + anchor[2]];
    }),
    color, normal: normal && orient(normal),
  }));
  return {
    faces: toWorld(mesh.faces),
    pieces: mesh.pieces.map(piece => ({ ...piece, faces: toWorld(piece.faces), landed: piece.landed && toWorld(piece.landed) })),
  };
}

export function createFinaleScene(canvas: HTMLCanvasElement, flight: ReturnType<typeof makeFlight>, reducedMotion: boolean) {
  const models = flight.passes.map(({ site, anchor, at }) => {
    const mesh = makeStudy(site.study, reducedMotion ? 0 : courseCount);
    const placed = placeStudy(site.study, anchor, mesh);
    const [x,,z] = flight.cameraAt(at).eye;
    const cameraBearing = normal([x - anchor[0], 0, z - anchor[2]]);
    return { anchor, radius: 16, geometry: buildGeometry(placed.faces, placed.pieces, at, { cameraBearing }), voxels: mesh.voxels };
  });
  const campus = makeCampus(models.map(model => model.anchor));
  type Prop = { anchor: Point; radius: number; geometry: Geometry<Face[]> };
  type Grove = { anchor: Point; faces: Face[]; pieces: Map<number, VoxelPiece>; time: number; stagger: number };
  const staticPlants: Prop[] = [], staticFaces: Face[] = [];
  const plantGroups = new Map<string, Grove>();
  for (const { anchor, radius, faces, pieces } of campus.plants) {
    const [x,,z] = anchor;
    let nearest: typeof flight.passes[number] | undefined, distance = 11 ** 2;
    if (!reducedMotion) for (const pass of flight.passes) {
      const square = (x - pass.anchor[0]) ** 2 + (z - pass.anchor[2]) ** 2;
      if (square < distance) { distance = square; nearest = pass; }
    }
    if (!nearest) {
      staticPlants.push({ anchor, radius, geometry: { settled: faces } });
      staticFaces.push(...faces);
      continue;
    }
    const stagger = Math.abs(Math.round(x * 31 + z * 17)) % 4 / 3;
    const group = `${nearest.at}:${stagger}`;
    const batch: Grove = plantGroups.get(group) ?? { anchor: nearest.anchor, faces: [], pieces: new Map(), time: nearest.at, stagger };
    batch.faces.push(...faces);
    for (const piece of pieces()) {
      const key = piece.step * rootDirections + piece.direction;
      const existing = batch.pieces.get(key);
      if (existing) existing.faces.push(...piece.faces);
      else batch.pieces.set(key, piece);
    }
    plantGroups.set(group, batch);
  }
  const groves = [...plantGroups.values()].map(({ anchor, faces, pieces, time, stagger }): Prop => ({
    anchor, radius: 15, geometry: buildGeometry(faces, [...pieces.values()], time, { stagger }),
  }));
  const plantMeshes = [{ settled: staticFaces }, ...groves.map(grove => grove.geometry)];
  const props = [...staticPlants, ...groves, ...models];
  const platforms = models.map(({anchor: [x,,z]}): Face => ({points:floor(x,z,10.2,7.7,.03),color:'#ae986c'}));
  const shadowFloor = ground.map(([x,,z]): Point => [x+.6,-2.05,z+2.3]);
  const shadows = campus.plants.map(({anchor:[x,,z],radius}): Face => {
    const r = radius * .37;
    return {points:[[x-r,.022,z],[x-.05,.022,z-r],[x+r*1.45,.022,z+r*.4],[x,.022,z+r]],color:'#ab9a70'};
  });
  const roadMesh = (points: Point[][], color: string) => points.flatMap(road => {
    const length = road.length / 2;
    return road.slice(0, length-1).map((point, i): Face => ({
      points:[point,road[i+1],road[length*2-i-2],road[length*2-i-1]],color,
    }));
  });
  const gl = canvas.getContext('webgl', {alpha:false, antialias:true});
  const gpu = gl && createWebGlScene(gl, [
    {points:shadowFloor,color:'#172b23'}, {points:ground,color:'#c3b184'}, ...hills, ...border,
    ...campus.gardens, ...shadows, ...platforms, ...roadMesh(shoulders,'#a28b62'), ...roadMesh(paths,'#e1cda2'),
  ], plantMeshes, models.map(model => model.geometry));
  const c = gpu ? null : canvas.getContext('2d', { alpha: false });
  if (!gpu && !c) return null;
  let width = 0, height = 0;
  let sky: CanvasGradient;

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.35, 1650 / Math.max(width, height));
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    if (!c) return;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.lineJoin = 'round';
    sky = c.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#243d35'); sky.addColorStop(.45, '#788168'); sky.addColorStop(.74, '#b2a27c'); sky.addColorStop(1, '#35483a');
  }

  function draw(time: number) {
    if (!width || !height) return;
    const { eye, look, roll } = flight.cameraAt(time);
    const forward = normal(sub(look, eye));
    const levelRight = normal(cross(forward, [0, 1, 0])), levelUp = cross(levelRight, forward);
    const sin = Math.sin(roll), cos = Math.cos(roll);
    const right: Point = [levelRight[0]*cos+levelUp[0]*sin,levelRight[1]*cos+levelUp[1]*sin,levelRight[2]*cos+levelUp[2]*sin];
    const up = cross(right, forward);
    const pullback = ease(clamp((time - flightEnd) / 2.8));
    const focal = Math.min(width * mix(.95, 1.18, pullback), height * mix(.94, 1.10, pullback));
    if (gpu) { gpu.draw({eye,right,up,forward,focal}, width, height, time); return; }
    const context = c!;
    const near = .72;
    const depth = (p: Point) => dot(sub(p, eye), forward);
    const project = (p: Point) => {
      const offset = sub(p, eye), z = dot(offset, forward), k = focal / Math.max(z, near);
      return { x: width*.5 + dot(offset, right)*k, y: height*.51 - dot(offset, up)*k, z };
    };
    function clipPlane(points: Point[], signedDistance: (point: Point) => number) {
      const distances = points.map(signedDistance);
      if (distances.every(value => value >= 0)) return points;
      if (distances.every(value => value < 0)) return [];
      const result: Point[] = [];
      for (let i = 0; i < points.length; i++) {
        const previous = (i + points.length - 1) % points.length;
        const a = points[previous], b = points[i], da = distances[previous], db = distances[i];
        if ((da >= 0) !== (db >= 0)) result.push(blend(a, b, -da / (db - da)));
        if (db >= 0) result.push(b);
      }
      return result;
    }
    const nearDistance = (point: Point) => depth(point) - near;
    const aboveGround = (point: Point) => point[1];
    type ScreenPoint = ReturnType<typeof project>;
    function paint(points: ScreenPoint[], color: string) {
      if (points.length < 3) return;
      context.beginPath(); context.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
      context.closePath(); context.fillStyle = color; context.fill();
    }
    const polygon = (points: Point[], color: string) => paint(clipPlane(points, nearDistance).map(project), color);

    context.fillStyle = sky; context.fillRect(0, 0, width, height);
    hills.filter(hill => depth(hill.points[2]) > 35)
      .sort((a,b) => depth(b.points[2]) - depth(a.points[2]))
      .forEach(hill => polygon(hill.points, hill.color));
    polygon(shadowFloor, '#172b23');
    [...border].sort((a,b) => depth(b.points[0]) + depth(b.points[1]) - depth(a.points[0]) - depth(a.points[1]))
      .forEach(edge => polygon(edge.points, edge.color));
    polygon(ground, '#c3b184');
    for (const garden of campus.gardens) polygon(garden.points, garden.color);
    for (const pad of platforms) polygon(pad.points, pad.color);
    shoulders.forEach(shoulder => polygon(shoulder, '#a28b62'));
    paths.forEach(path => polygon(path, '#e1cda2'));
    for (const shadow of shadows) polygon(shadow.points, shadow.color);

    const visible: { points: ScreenPoint[]; depth: number; color: string }[] = [];
    for (const { anchor, radius, geometry } of props) {
      const z = depth(anchor);
      if (z + radius < near) continue;
      const margin = radius * focal / Math.max(near, z - radius);
      const center = project(anchor);
      if (center.x < -margin || center.x > width + margin || center.y < -margin || center.y > height + margin) continue;
      drawGeometry(geometry, time, (faces, [dx, dy, dz], clipsToGround) => {
        for (const face of faces) {
          const vertices: Point[] = dx || dy || dz ? face.points.map(([x, y, z]) => [x + dx, y + dy, z + dz]) : face.points;
          if (face.normal && dot(face.normal, sub(eye, vertices[0])) <= 0) continue;
          const aboveSoil = clipsToGround ? clipPlane(vertices, aboveGround) : vertices;
          if (aboveSoil.length < 3) continue;
          const points = clipPlane(aboveSoil, nearDistance).map(project);
          if (points.length < 3) continue;
          visible.push({ points, color: face.color, depth: points.reduce((sum, p) => sum + p.z, 0) / points.length });
        }
      });
    }
    visible.sort((a,b) => b.depth - a.depth);
    for (const face of visible) paint(face.points, face.color);
  }

  return {
    resize, draw, dispose: () => gpu && gpu.dispose(), plantCount: campus.plants.length,
    voxelCount: models.reduce((sum, model) => sum + model.voxels, 0), renderer: gpu ? 'webgl' : 'canvas',
  };
}
