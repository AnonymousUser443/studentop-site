import { expect, it } from 'vitest';
import { finaleSites, finalPreviewSites, finishedTenSights } from './catalog';
import { makeStudy } from './studies';
import { blend, dot, flightEnd, makeFlight, sub } from './flight';
import { flightDirections, m, VoxelVolume, type Face, type Point } from './voxels';
import { buildGeometry, courseCount, drawGeometry } from './assembly';
import { placeStudy } from './scene';

const roster = finalPreviewSites.map((site, i) => ({ ...site, id: `published-${i}` }));

function pointTriangleDistance(p: Point, a: Point, b: Point, c: Point) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return Math.hypot(...ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return Math.hypot(...bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return Math.hypot(...sub(p, blend(a, b, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return Math.hypot(...cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return Math.hypot(...sub(p, blend(a, c, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return Math.hypot(...sub(p, blend(b, c, (d4 - d3) / (d4 - d3 + (d5 - d6)))));
  const sum = va + vb + vc, v = vb / sum, w = vc / sum;
  const closest: Point = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
  return Math.hypot(...sub(p, closest));
}

function distanceToFaces(eye: Point, faces: Face[]) {
  let best = Infinity;
  for (const face of faces) {
    // Faces are merged quads as wide as the plot, so only faces with no corner in reach are skipped.
    if (!face.points.some(point => Math.hypot(...sub(point, eye)) < 13)) continue;
    for (let i = 1; i < face.points.length - 1; i++) best = Math.min(best, pointTriangleDistance(eye, face.points[0], face.points[i], face.points[i + 1]));
  }
  return best;
}

it('uses the current published sites and triggers only at the new completion', () => {
  const all = roster.map(site => site.id);
  const nine = all.slice(0, 9);
  expect(finaleSites(roster)).toEqual(finalPreviewSites);
  expect(finishedTenSights(roster, nine, all)).toBe(true);
  expect(finishedTenSights(roster, all, all)).toBe(false);
  expect(finishedTenSights(roster, nine, [...nine, 'removed-site'])).toBe(false);
  expect(finishedTenSights(roster.slice(0, 8), [], all)).toBe(false);
  expect(finishedTenSights([...roster, { ...roster[0], id: 'extra' }], all, [...all, 'extra'])).toBe(false);
});

it('has geometric faces with height for each of the ten preview landmarks', () => {
  expect(new Set(roster.map(site => site.study)).size).toBe(10);
  for (const site of roster) {
    const { faces, voxels } = makeStudy(site.study);
    expect(voxels).toBeGreaterThan(500);
    expect(faces.length).toBeGreaterThan(8);
    expect(faces.flatMap(face => face.points).some(point => point[1] >= .5)).toBe(true);
  }
});

it('holds every site in view and carries camera velocity through all ten passes', () => {
  const flight = makeFlight(finalPreviewSites);
  expect(new Set(flight.passes.map(pass => pass.name))).toEqual(new Set(roster.map(site => site.name)));
  for (const { at, anchor } of flight.passes) {
    const { eye, look } = flight.cameraAt(at);
    expect(Math.hypot(...sub(look, anchor))).toBeLessThan(4);
    expect(Math.hypot(...sub(eye, anchor))).toBeLessThan(15);
    for (const time of [at - .52, at + .33]) {
      const position = flight.cameraAt(time).eye;
      const before = sub(position, flight.cameraAt(time - .001).eye);
      const after = sub(flight.cameraAt(time + .001).eye, position);
      expect(Math.hypot(...before)).toBeGreaterThan(.001);
      expect(Math.hypot(...sub(after, before))).toBeLessThan(.0003);
    }
  }
  expect(flight.cameraAt(26.2).eye[1]).toBeGreaterThan(flight.cameraAt(flightEnd).eye[1] + 60);
});

it('keeps the camera outside every landmark surface while it passes', () => {
  const flight = makeFlight(finalPreviewSites);
  for (const { site, anchor, at } of flight.passes) {
    const placed = placeStudy(site.study, anchor, makeStudy(site.study));
    let closest = Infinity;
    for (let time = at - 1.2; time <= at + 1.2; time += 1 / 30) closest = Math.min(closest, distanceToFaces(flight.cameraAt(time).eye, placed.faces));
    // The WebGL near plane sits at .57, so anything closer than that is cut open on screen.
    expect(closest, site.study).toBeGreaterThan(.8);
  }
});

it('keeps the silver ginkgo grove and its buildings out of the South Field plot', () => {
  const { passes } = makeFlight(finalPreviewSites);
  const field = passes.find(pass => pass.site.study === 'field')!.anchor;
  const grove = passes.find(pass => pass.site.study === 'ginkgo')!.anchor;
  const { faces } = placeStudy('ginkgo', grove, makeStudy('ginkgo'));
  // Includes the outlying floodlights and the back of the grandstand.
  const bounds = { x: [field[0] - 5.35, field[0] + 5.35], z: [field[2] - 4.68, field[2] + 3.36] };
  for (const face of faces) {
    const x = face.points.map(point => point[0]), z = face.points.map(point => point[2]);
    expect(Math.max(...x) <= bounds.x[0] || Math.min(...x) >= bounds.x[1]
      || Math.max(...z) <= bounds.z[0] || Math.min(...z) >= bounds.z[1]).toBe(true);
  }
});

it('merges solid faces and exposes the depth of a cut window', () => {
  const volume = new VoxelVolume();
  volume.box(-3, 0, -2, 3, 4, 2, m.plaster);
  expect(volume.mesh()).toMatchObject({ voxels: 96, faces: Array(6).fill(expect.any(Object)) });
  volume.box(-1, 1, 1, 1, 3, 2, 0);
  const { faces, voxels } = volume.mesh();
  expect(voxels).toBe(92);
  expect(faces.some(face => face.normal?.[2] === 1 && face.points.every(point => point[2] === .12))).toBe(true);
});

it('caps a separated voxel course while leaving the final surfaces merged', () => {
  const volume = new VoxelVolume();
  volume.box(0, 0, 0, 5, 9, 5, m.plaster);
  const pieces = volume.construction(courseCount);
  expect(pieces[0].faces.some(face => face.normal?.[1] === 1 && face.points[0][1] === .36)).toBe(true);
  expect(volume.mesh().faces).toHaveLength(6);
});

it('builds each landmark as its camera approaches and draws the finished model before pullback', () => {
  for (const {site, at} of makeFlight(finalPreviewSites).passes) {
    const { faces, pieces } = makeStudy(site.study, courseCount);
    const geometry = buildGeometry(faces, pieces, at);
    const frame = (time: number) => {
      const batches: { shape: typeof faces; offset: Point; clipsToGround: boolean }[] = [];
      drawGeometry(geometry, time, (shape, offset, clipsToGround) => batches.push({shape, offset, clipsToGround}));
      return batches;
    };
    expect(frame(at - 1.15)).toHaveLength(0);
    const approach = frame(at - .55), close = frame(at);
    expect(approach.length).toBeGreaterThan(1);
    expect(close.length).toBeGreaterThanOrEqual(approach.length);
    const headings = pieces.filter(piece => !piece.grows).map(piece => piece.direction);
    expect(new Set(headings).size).toBe(flightDirections);
    const flying = approach.filter(batch => !batch.clipsToGround && batch.offset[1] > 0);
    expect(flying.some(({offset}) => offset[0] > 0)).toBe(true);
    expect(flying.some(({offset}) => offset[0] < 0)).toBe(true);
    expect(frame(at + .58)).toEqual([{shape: faces, offset: [0, 0, 0], clipsToGround: false}]);
    expect(frame(flightEnd)[0].shape).toBe(faces);
  }
});

it('starts tree pieces below the ground and grows wood before the crown', () => {
  const { faces, pieces } = makeStudy('ginkgo', courseCount);
  const trees = pieces.filter(piece => piece.grows);
  const motion = buildGeometry(faces, trees, 4).construction!;
  const trunk = motion.motions.filter((_, index) => trees[index].step < 3);
  const crown = motion.motions.filter((_, index) => trees[index].step >= 3);
  expect(trunk.length).toBeGreaterThan(1);
  expect(crown.length).toBeGreaterThan(1);
  expect(Math.max(...trunk.map(piece => piece.at))).toBeLessThan(Math.min(...crown.map(piece => piece.at)));
  for (const piece of motion.motions) {
    expect(piece.shape.every(face => face.points.every(point => point[1] + piece.origin[1] < 0))).toBe(true);
    expect(Math.hypot(piece.bend[0], piece.bend[2])).toBeGreaterThan(Math.hypot(piece.origin[0], piece.origin[2]));
  }
});
