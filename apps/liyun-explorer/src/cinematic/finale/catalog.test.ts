import { expect, it } from 'vitest';
import { finaleSites, finalPreviewSites, finishedTenSights } from './catalog';
import { makeStudy } from './studies';
import { flightEnd, makeFlight, sub } from './flight';
import { flightDirections, m, VoxelVolume, type Point } from './voxels';
import { buildGeometry, courseCount, drawGeometry } from './assembly';

const roster = finalPreviewSites.map((site, i) => ({ ...site, id: `published-${i}` }));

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
