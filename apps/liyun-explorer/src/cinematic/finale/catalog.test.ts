import { expect, it } from 'vitest';
import { finaleSites, finalPreviewSites, finishedTenSights } from './catalog';
import { makeStudy } from './studies';
import { flightEnd, makeFlight, sub } from './flight';
import { m, VoxelVolume } from './voxels';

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
