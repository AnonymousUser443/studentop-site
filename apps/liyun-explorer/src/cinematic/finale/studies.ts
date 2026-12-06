import type { Study } from './catalog';
import { Solid, type Tint } from './solids';
import { m, VoxelVolume } from './voxels';
export type { Face, Point } from './voxels';

type V3 = [number, number, number];
/** A landmark plot: polygon solids for the architecture, a voxel volume for ground, water and planting. */
type Plot = { solid: Solid; garden: VoxelVolume };

const PANEL = '#e6e6e2', PANEL_B = '#d6d7d4', GLASS = '#4d6370', GLASS_DARK = '#2f3e49', GLASS_BLUE = '#2c4257', STEEL = '#7f8a8c';
const ROOF = '#d3d7d8', ROOF_B = '#bfc5c7', FASCIA = '#dfe3e4', SOFFIT = '#4b5157', SOFFIT_B = '#3d4349';
const WHITE = '#eceae2', TRIM = '#d9d6cb', GRAY = '#9a9d9b', GRAY_B = '#8b8e8c', BEIGE = '#d8ccb4';
const BRICK = '#b0563f', BRICK_B = '#9c4a37', BRICK_DARK = '#7c3a2c', WARM_GLASS = '#f0c27a';
const WOODC = '#8a6248', WOOD_DARK = '#6f4c38', POST = '#7a3b2e', TILE = '#596066', TILE_B = '#4c5359';
const PAVING = '#cdc5aa', PAVING_B = '#c3bc9f', LAWN = '#8f9a5a', LAWN_B = '#879152', FLAT_ROOF = '#8f918c';

/** 德以明理 学以精工, one 16x16 bitmap per character, row 0 at the top, bit 0 on the left. */
const MOTTO = [
  [0, 1560, 32744, 524, 16342, 16344, 10568, 16332, 14, 32750, 1548, 9868, 26092, 22956, 7948, 0],
  [0, 4192, 4288, 4300, 6540, 6156, 6156, 6156, 2124, 3180, 3132, 7708, 13196, 25060, 16480, 0],
  [0, 16190, 25470, 25446, 32614, 32638, 25446, 25446, 16230, 25470, 24958, 24966, 24960, 14528, 4288, 0],
  [0, 32640, 27903, 25804, 32712, 28616, 25822, 32734, 16264, 1036, 32712, 32700, 1038, 32706, 32704, 0],
  [0, 6348, 6552, 3088, 32766, 24582, 24582, 4080, 3840, 768, 32766, 32766, 256, 384, 448, 64],
  [0, 4192, 4288, 4300, 6540, 6156, 6156, 6156, 2124, 3180, 3132, 7708, 13196, 25060, 16480, 0],
  [0, 1048, 32746, 1086, 16316, 3134, 32766, 7944, 16316, 12782, 16266, 12682, 16264, 8584, 12696, 0],
  [0, 0, 16380, 384, 384, 384, 384, 384, 384, 384, 384, 384, 384, 32766, 0, 0],
];

const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shift = (p: V3, d: V3, k: number): V3 => [p[0] + d[0] * k, p[1], p[2] + d[2] * k];

/** Coordinates are in grid cells inside each diorama plot. */
function tree(v: VoxelVolume, x: number, z: number, h: number, leaf: number, tip: number, base = 1) {
  v.box(x-1,base,z-1,x+1,base+h,z+1,m.wood,'wood');
  v.box(x-3,base+h-6,z-2,x+4,base+h-5,z+3,m.bark,'wood');
  v.oval(x,z,4,4,base+h-7,base+h-4,leaf,'crown');
  v.oval(x-1,z,5,4,base+h-5,base+h-1,leaf,'crown');
  v.oval(x+2,z-1,3,3,base+h-4,base+h,tip,'crown');
  v.oval(x-1,z+1,3,3,base+h-1,base+h+2,tip,'crown');
}

/** A tree whose trunk is limewashed to the height of a person's reach. */
function limewashed(v: VoxelVolume, x: number, z: number, h: number, leaf: number, tip: number) {
  tree(v, x, z, h, leaf, tip);
  v.box(x - 1, 1, z - 1, x + 1, 4, z + 1, m.ivory, 'wood');
}

/** The four walls of a rectangular block as grids of solid parts; `skip` leaves walls out (F B L R). */
function walls(s: Solid, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tint: Tint, nx = 4, nz = 2, floors = 2, skip = '') {
  const solid = (columns: number) => ({ columns, floors, skip: () => true });
  if (!skip.includes('F')) s.bays('x', z1, 1, x0, x1, y0, y1, tint, solid(nx));
  if (!skip.includes('B')) s.bays('x', z0, -1, x0, x1, y0, y1, tint, solid(nx));
  if (!skip.includes('L')) s.bays('z', x0, -1, z0, z1, y0, y1, tint, solid(nz));
  if (!skip.includes('R')) s.bays('z', x1, 1, z0, z1, y0, y1, tint, solid(nz));
}

/**
 * A folded-plate canopy: a flat panelled top over a faceted dark soffit, one rigid part per panel.
 * Corners run front-left, front-right, back-right, back-left.
 */
function plate(s: Solid, corners: readonly [V3, V3, V3, V3], thickness: number, nu: number, nv: number, fold: number,
  top: readonly [Tint, Tint], soffit: readonly [Tint, Tint], fascia: Tint) {
  const at = (u: number, v: number): V3 => mix3(mix3(corners[0], corners[1], u), mix3(corners[3], corners[2], u), v);
  const under = (i: number, j: number): V3 => {
    const p = at(i / nu, j / nv);
    const edge = i === 0 || j === 0 || i === nu || j === nv;
    return [p[0], p[1] - thickness - (edge ? 0 : (i + j) % 2 ? fold : -fold), p[2]];
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = at(i / nu, j / nv), b = at((i + 1) / nu, j / nv), c = at((i + 1) / nu, (j + 1) / nv), d = at(i / nu, (j + 1) / nv);
    const ua = under(i, j), ub = under(i + 1, j), uc = under(i + 1, j + 1), ud = under(i, j + 1);
    s.group(() => {
      s.poly([a, b, c, d], top[(i + j) % 2], [0, 1, 0]);
      s.poly([ua, ub, uc], soffit[(i + j) % 2], [0, -1, 0]);
      s.poly([ua, uc, ud], soffit[(i + j + 1) % 2], [0, -1, 0]);
      if (j === 0) s.poly([a, b, ub, ua], fascia, [0, 0, 1]);
      if (j === nv - 1) s.poly([c, d, ud, uc], fascia, [0, 0, -1]);
      if (i === 0) s.poly([d, a, ua, ud], fascia, [-1, 0, 0]);
      if (i === nu - 1) s.poly([b, c, uc, ub], fascia, [1, 0, 0]);
    });
  }
}

/** A curved wing: solid bands and recessed window bands from angle a0 to a1 around an ellipse. */
function drum(s: Solid, cx: number, cz: number, rx: number, rz: number, a0: number, a1: number,
  solid: readonly (readonly [number, number])[], windows: readonly (readonly [number, number])[], wall: Tint, glass: Tint, bar: Tint, sides: number) {
  const point = (a: number, k: number, y: number): V3 => [cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k];
  const step = (a1 - a0) / sides, recess = 1 - .7 / Math.min(rx, rz), proud = recess + .4 / Math.min(rx, rz);
  for (let i = 0; i < sides; i++) {
    const p = a0 + step * i, q = p + step, mid = (p + q) / 2;
    const outward: V3 = [Math.cos(mid), 0, Math.sin(mid)];
    s.group(() => {
      for (const [base, head] of solid) s.poly([point(p, 1, base), point(q, 1, base), point(q, 1, head), point(p, 1, head)], wall, outward);
      for (const [base, head] of windows) {
        s.poly([point(p, recess, base), point(q, recess, base), point(q, recess, head), point(p, recess, head)], glass, outward);
        s.poly([point(p, 1, base), point(q, 1, base), point(q, recess, base), point(p, recess, base)], wall, [0, 1, 0]);
        s.poly([point(p, 1, head), point(q, 1, head), point(q, recess, head), point(p, recess, head)], wall, [0, -1, 0]);
      }
    });
  }
  for (let i = 1; i < sides; i++) {
    const a = a0 + step * i;
    const tangent: V3 = [-Math.sin(a) * rx, 0, Math.cos(a) * rz];
    const t = Math.hypot(tangent[0], tangent[2]), half: V3 = [tangent[0] / t * .22, 0, tangent[2] / t * .22];
    const outward: V3 = [Math.cos(a), 0, Math.sin(a)];
    s.group(() => {
      for (const [base, head] of windows) {
        const lo = point(a, proud, base), hi = point(a, proud, head);
        s.poly([shift(lo, half, -1), shift(lo, half, 1), shift(hi, half, 1), shift(hi, half, -1)], bar, outward);
        s.poly([shift(lo, half, -1), shift(point(a, recess, base), half, -1), shift(point(a, recess, head), half, -1), shift(hi, half, -1)], bar, half);
        s.poly([shift(lo, half, 1), shift(point(a, recess, base), half, 1), shift(point(a, recess, head), half, 1), shift(hi, half, 1)], bar, [-half[0], 0, -half[2]]);
      }
    });
  }
}

/** A drum pierced by one tall narrow window per bay, between heights w0 and w1. */
function slitDrum(s: Solid, cx: number, cz: number, r: number, y0: number, y1: number, w0: number, w1: number, wall: Tint, glass: Tint, count: number, blind: (bay: number) => boolean) {
  const point = (a: number, radius: number, y: number): V3 => [cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius];
  const out = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)];
  const step = Math.PI * 2 / count, inset = r - .7;
  for (let i = 0; i < count; i++) {
    const a0 = i * step, a1 = a0 + step, a2 = a0 + step * .32, a3 = a1 - step * .32;
    s.group(() => {
      if (blind(i)) { s.poly([point(a0, r, y0), point(a1, r, y0), point(a1, r, y1), point(a0, r, y1)], wall, out((a0 + a1) / 2)); return; }
      s.poly([point(a0, r, y0), point(a2, r, y0), point(a2, r, y1), point(a0, r, y1)], wall, out((a0 + a2) / 2));
      s.poly([point(a3, r, y0), point(a1, r, y0), point(a1, r, y1), point(a3, r, y1)], wall, out((a3 + a1) / 2));
      s.poly([point(a2, r, y0), point(a3, r, y0), point(a3, r, w0), point(a2, r, w0)], wall, out((a2 + a3) / 2));
      s.poly([point(a2, r, w1), point(a3, r, w1), point(a3, r, y1), point(a2, r, y1)], wall, out((a2 + a3) / 2));
      s.poly([point(a2, inset, w0), point(a3, inset, w0), point(a3, inset, w1), point(a2, inset, w1)], glass, out((a2 + a3) / 2));
      s.poly([point(a2, r, w0), point(a2, inset, w0), point(a2, inset, w1), point(a2, r, w1)], wall, out(a2 + Math.PI / 2));
      s.poly([point(a3, r, w0), point(a3, inset, w0), point(a3, inset, w1), point(a3, r, w1)], wall, out(a3 - Math.PI / 2));
      s.poly([point(a2, r, w0), point(a3, r, w0), point(a3, inset, w0), point(a2, inset, w0)], wall, [0, 1, 0]);
      s.poly([point(a2, r, w1), point(a3, r, w1), point(a3, inset, w1), point(a2, inset, w1)], wall, [0, -1, 0]);
    });
  }
}

/** The university emblem as a ring around a green disc, standing on a facade that faces +z. */
function emblem(s: Solid, x: number, y: number, z: number, outer: number, inner: number) {
  const n = 14, at = (r: number, i: number): V3 => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r, z];
  s.group(() => {
    for (let i = 0; i < n; i++) s.poly([at(outer, i), at(outer, i + 1), at(inner, i + 1), at(inner, i)], WHITE, [0, 0, 1]);
    s.poly(Array.from({ length: n }, (_, i) => at(inner, i)), '#2f6b4f', [0, 0, 1]);
  });
}

/** Catmull-Rom through 2D points, for the calligraphic strokes of the Culture Square sculpture. */
function curve(points: readonly (readonly [number, number])[], samples = 6): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(i + 2, points.length - 1)];
    for (let s = 0; s < samples; s++) {
      const t = s / samples, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
        + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)) as [number, number]);
    }
  }
  out.push([points[points.length - 1][0], points[points.length - 1][1]]);
  return out;
}

/** Turns an upright outline into a counter-clockwise one as seen from +z. */
function counterClockwise(outline: readonly (readonly [number, number])[]): [number, number][] {
  let area = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const ring = outline.map(([x, y]) => [x, y] as [number, number]);
  return area < 0 ? ring.reverse() : ring;
}

/** An upright plate cut to an outline, used for the heart between the letters. */
function upright(s: Solid, shape: readonly (readonly [number, number])[], z0: number, z1: number, tint: Tint) {
  const ring = counterClockwise(shape);
  const c: [number, number] = [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length];
  const at = (p: readonly [number, number], z: number): V3 => [p[0], p[1], z];
  s.group(() => {
    s.poly([[c[0], c[1], z1], ...ring.map(p => at(p, z1))], tint, [0, 0, 1]);
    s.poly([[c[0], c[1], z0], ...ring.map(p => at(p, z0))], tint, [0, 0, -1]);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      s.poly([at(a, z0), at(b, z0), at(b, z1), at(a, z1)], tint, [b[1] - a[1], a[0] - b[0], 0]);
    }
  });
}

/** A rough slab: an upright outline extruded in z, with its front and back edges bevelled. */
function boulder(s: Solid, shape: readonly (readonly [number, number])[], z0: number, z1: number, bevel: number, face: Tint, side: Tint) {
  const outline = counterClockwise(shape);
  const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length, cy = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
  const inner = outline.map(([x, y]) => {
    const d = Math.hypot(cx - x, cy - y);
    return [x + (cx - x) / d * bevel, y + (cy - y) / d * bevel] as [number, number];
  });
  const at = (p: readonly [number, number], z: number): V3 => [p[0], p[1], z];
  for (const [front, back, sign] of [[z1, z1 - bevel, 1], [z0, z0 + bevel, -1]] as const) {
    s.group(() => {
      s.poly([[cx, cy, front], ...inner.map(p => at(p, front))], face, [0, 0, sign]);
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length], n: V3 = [b[1] - a[1], a[0] - b[0], 0];
        s.poly([at(inner[i], front), at(inner[(i + 1) % outline.length], front), at(b, back), at(a, back)], side, [n[0], n[1], sign * Math.hypot(n[0], n[1])]);
      }
    });
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    s.poly([at(a, z1 - bevel), at(b, z1 - bevel), at(b, z0 + bevel), at(a, z0 + bevel)], side, [b[1] - a[1], a[0] - b[0], 0]);
  }
}

/** A hipped roof with upturned corners: a flared eave, a steeper middle tier and a short ridge along x. */
function hipRoof(s: Solid, cx: number, cz: number, hw: number, hd: number, y: number, rise: number, lift: number, tint: Tint, tintB: Tint) {
  const marks: [number, number, boolean][] = [[1, 1, true], [1, 0, false], [1, -1, true], [0, -1, false], [-1, -1, true], [-1, 0, false], [-1, 1, true], [0, 1, false]];
  const ring = (k: number, yy: number, corner: number): V3[] => marks.map(([px, pz, isCorner]) => [cx + px * hw * k, yy + (isCorner ? corner : 0), cz + pz * hd * k]);
  const eave = ring(1, y, lift), mid = ring(.56, y + rise * .55, 0);
  const ends: V3[] = [[cx + hw * .2, y + rise, cz], [cx + hw * .2, y + rise, cz], [cx + hw * .2, y + rise, cz], [cx - hw * .2, y + rise, cz],
    [cx - hw * .2, y + rise, cz], [cx - hw * .2, y + rise, cz], [cx - hw * .2, y + rise, cz], [cx + hw * .2, y + rise, cz]];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const outward: V3 = [eave[i][0] + eave[j][0] - 2 * cx, 0, eave[i][2] + eave[j][2] - 2 * cz];
    const lower = (p: V3): V3 => [p[0], p[1] - .5, p[2]];
    s.group(() => {
      s.poly([eave[i], eave[j], mid[j], mid[i]], tintB, [outward[0], outward[1] + 2, outward[2]]);
      s.poly([mid[i], mid[j], ends[i]], tint, [outward[0], outward[1] + 2, outward[2]]);
      s.poly([eave[i], eave[j], lower(eave[j]), lower(eave[i])], tintB, outward);
      s.poly([[cx, y - .5, cz], lower(eave[j]), lower(eave[i])], '#7b6a58', [0, -1, 0]);
    });
  }
}

/** A gabled roof with its ridge along x, closed underneath. */
function gableRoof(s: Solid, x0: number, z0: number, x1: number, z1: number, y: number, rise: number, tint: Tint) {
  const zm = (z0 + z1) / 2, top = y + rise;
  s.group(() => {
    s.poly([[x0, y, z1], [x1, y, z1], [x1, top, zm], [x0, top, zm]], tint, [0, 1, 1]);
    s.poly([[x0, y, z0], [x1, y, z0], [x1, top, zm], [x0, top, zm]], TILE_B, [0, 1, -1]);
    s.poly([[x0, y, z0], [x0, y, z1], [x0, top, zm]], TILE_B, [-1, 0, 0]);
    s.poly([[x1, y, z0], [x1, y, z1], [x1, top, zm]], TILE_B, [1, 0, 0]);
    s.poly([[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], '#7b6a58', [0, -1, 0]);
  });
}

/** A timber deck on the water with a post-and-rail fence along its two long sides. */
function deck(s: Solid, x0: number, z0: number, x1: number, z1: number, y: number, alongX: boolean, tint: Tint) {
  s.box(x0, y, z0, x1, y + .6, z1, tint, 'Y');
  const rail = (from: number, to: number, fixed: number, along: boolean) => {
    const posts = Math.max(1, Math.round((to - from) / 3.5));
    for (let i = 0; i <= posts; i++) {
      const u = from + (to - from) * i / posts;
      if (along) s.box(u - .2, y + .6, fixed - .2, u + .2, y + 2.1, fixed + .2, tint);
      else s.box(fixed - .2, y + .6, u - .2, fixed + .2, y + 2.1, u + .2, tint);
    }
    if (along) s.box(from, y + 1.75, fixed - .15, to, y + 2.05, fixed + .15, tint);
    else s.box(fixed - .15, y + 1.75, from, fixed + .15, y + 2.05, to, tint);
  };
  if (alongX) { rail(x0, x1, z0 + .25, true); rail(x0, x1, z1 - .25, true); }
  else { rail(z0, z1, x0 + .25, false); rail(z0, z1, x1 - .25, false); }
}

function lampPost(s: Solid, x: number, z: number, height = 8) {
  s.box(x, 1, z, x + .5, height, z + .5, m.iron);
  s.box(x - .5, height, z - .5, x + 1, height + 1, z + 1, m.lamp);
}

function sports({ solid: s, garden }: Plot) {
  // Lawn with the paved apron cut out of it, so the two never share a plane.
  s.frame(-49, -30, 49, 36, -42, -23, 44, 25, 1, '#97914e', 7, 4);
  s.tiles(-42, -23, 44, 25, 1, '#d2c8ab', 6, 4, '#c8bd9f');

  // The main canopy is a sail pulled up at its front-left corner and coming down to the eaves at the back.
  const front = (x: number) => 31 - (x + 47) * 12 / 57.7;
  const roofY = (x: number, z: number) => {
    const t = (front(x) - z) / (front(x) + 20);
    return (34 - .295 * (x + 47)) * (1 - t) + 20 * t;
  };
  const soffit = (x: number, z: number) => roofY(x, z) - 2.6;
  plate(s, [[-47, 34, 31], [10.7, 17, 19], [10.7, 20, -20], [-38, 20, -20]],
    1.6, 12, 8, .8, [ROOF, ROOF_B], [SOFFIT, SOFFIT_B], FASCIA);

  // The long hall: white metal panels over a dark glazed base, split by the tall entrance strips.
  s.wall('x', 12, 1, -31, 6.7, 1, 13, PANEL, [
    { from: -31, to: -22.2, base: 1, head: 5.6, glass: GLASS_DARK, depth: .8, bars: 4, bar: STEEL },
    { from: -31, to: -22.2, base: 8.4, head: 10.2, glass: GLASS_DARK, depth: .7, bars: 4, bar: STEEL },
    { from: -22, to: -20.2, base: 1, head: 13, glass: GLASS_BLUE, depth: .6 },
    { from: -18.8, to: -17, base: 1, head: 13, glass: GLASS_BLUE, depth: .6 },
    { from: -12.5, to: -7.5, base: 8.6, head: 9.5, glass: GLASS_DARK, depth: .5 },
  ], PANEL_B, STEEL);
  s.bays('x', -18, -1, -31, 6.7, 1, 17.4, PANEL_B, { columns: 9, floors: 1, pier: 2.6, sill: 9, head: 12.5, glass: GLASS_DARK, depth: .7 });
  s.wall('z', 6.7, 1, -18, -12, 1, 13, PANEL_B);
  s.wall('z', 6.7, 1, 12, 13, 1, 13, PANEL_B);
  // A clerestory of glass fills the wedge between the hall and the canopy.
  for (let i = 0; i < 12; i++) {
    const x = -31 + i * 37.7 / 12, x1 = x + 37.7 / 12;
    s.group(() => {
      s.poly([[x, 13, 12], [x1, 13, 12], [x1, soffit(x1, 12), 12], [x, soffit(x, 12), 12]], GLASS_DARK, [0, 0, 1]);
      s.box(x - .15, 13, 12, x + .15, soffit(x, 12), 12.3, STEEL, 'Z');
    });
  }
  // The glazed end sits under the deepest overhang.
  s.curtain('x', 12, 1, -38, -31, 1, 16, { columns: 2, floors: 3, glass: GLASS_DARK, bar: STEEL });
  s.curtain('z', -38, -1, -18, 12, 1, 16, { columns: 6, floors: 3, glass: GLASS_DARK, bar: STEEL });
  s.poly([[-38, 16, 12], [-31, 16, 12], [-31, soffit(-31, 12), 12], [-38, soffit(-38, 12), 12]], GLASS_DARK, [0, 0, 1]);
  s.poly([[-38, 16, -18], [-38, 16, 12], [-38, soffit(-38, 12), 12], [-38, soffit(-38, -18), -18]], GLASS_DARK, [-1, 0, 0]);
  s.poly([[-31, 16, -18], [-31, 16, 12], [-31, soffit(-31, 12), 12], [-31, soffit(-31, -18), -18]], PANEL_B, [-1, 0, 0]);
  s.wall('x', -18, -1, -38, -31, 1, 16, PANEL_B);

  // The glass tower at the right end rises through the canopy and carries its own small one.
  s.curtain('x', 13, 1, 6.7, 12.5, 1, 22, { columns: 2, floors: 5, glass: GLASS, bar: PANEL, stick: .7 });
  s.curtain('z', 6.7, -1, -12, 13, 13, 22, { columns: 5, floors: 2, glass: GLASS, bar: PANEL });
  s.curtain('z', 12.5, 1, -12, 13, 10, 22, { columns: 5, floors: 3, glass: GLASS, bar: PANEL });
  s.curtain('x', -12, -1, 6.7, 12.5, 1, 22, { columns: 2, floors: 5, glass: GLASS, bar: PANEL });
  s.box(5.5, 7, 13, 13.5, 7.5, 17, FASCIA);
  s.box(6, 1, 13, 13, 1.5, 16, m.concrete);
  for (const x of [6, 12.4]) s.box(x, 1.5, 16.4, x + .6, 7, 17, STEEL);
  plate(s, [[3, 24, 24], [21, 23.2, 24], [21, 23.6, -13], [3, 24.2, -13]], 1.1, 4, 6, .5, [ROOF, ROOF_B], [SOFFIT, SOFFIT_B], FASCIA);

  // The low wing on the right carries the long thin canopy.
  s.wall('x', 11, 1, 12.5, 40, 1, 10, PANEL);
  s.bays('x', -16, -1, 12.5, 40, 1, 10, PANEL_B, { columns: 6, floors: 1, pier: 3.6, sill: 2.5, head: 7.5, glass: GLASS_DARK, depth: .8 });
  s.wall('z', 40, 1, -16, 11, 1, 10, PANEL_B);
  s.poly([[12.5, 10, -16], [12.5, 10, 11], [40, 10, 11], [40, 10, -16]], PANEL_B, [0, 1, 0]);
  plate(s, [[12.5, 13.6, 23], [49, 13, 21], [49, 12.6, -18], [12.5, 13.2, -18]], 1.1, 8, 7, .5, [ROOF, ROOF_B], [SOFFIT, SOFFIT_B], FASCIA);

  for (const [x, z] of [[-36, 30], [0, 31], [36, 30]] as const) lampPost(s, x, z);
  for (const [x, z, h] of [[-43, -25, 15], [-34, -26, 12], [38, -25, 14], [44, -8, 12], [-44, 12, 11]] as const) {
    tree(garden, x, z, h, m.leaf, m.grass);
  }
}

function square({ solid: s, garden }: Plot) {
  // Pale stone paving with darker bands framing the central court.
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) {
    const framed = (i === 2 || i === 9) && j >= 2 && j <= 6 || (j === 2 || j === 6) && i >= 2 && i <= 9;
    const court = i > 2 && i < 9 && j > 2 && j < 6;
    s.tiles(-46 + i * 92 / 12, -34 + j * 69 / 9, -46 + (i + 1) * 92 / 12, -34 + (j + 1) * 69 / 9, 1,
      framed ? '#a9a79c' : court ? '#d3d1c7' : (i + j) % 2 ? '#c9c7bd' : '#bfbdb2');
  }

  // The sculpture: black steel strokes on a stepped granite plinth.
  s.box(-12, 1, 10, 12, 9, 20, '#37352f');
  s.box(-10.5, 9, 11.5, 10.5, 10, 18.5, '#25231f');
  s.box(-2, 4, 20, 2, 6.2, 20.25, '#5a554a');
  const X = (px: number) => (px - 780) * .043, Y = (py: number) => 10 + (745 - py) * .043;
  const stroke = (points: readonly (readonly [number, number])[], depth = .95, width = 1.2) =>
    s.stroke(curve(points).map(([px, py]) => [X(px), Y(py), 15] as V3), width, depth, '#1f2226');
  // The outer and inner arches share a flat crown.
  stroke([[590, 745], [615, 735], [640, 690], [665, 620], [690, 545], [706, 485], [720, 455], [742, 441], [790, 438], [828, 444], [848, 462], [864, 510], [882, 590], [900, 670], [918, 722], [942, 740], [975, 745]]);
  stroke([[690, 745], [702, 700], [714, 630], [726, 560], [738, 505], [754, 468], [790, 456], [824, 466], [840, 495], [854, 560], [870, 640], [884, 705], [896, 745]], .85);
  // The two uprights and the fork that carries the spike.
  stroke([[693, 245], [696, 330], [699, 400], [706, 428], [722, 440], [745, 440]]);
  stroke([[857, 270], [858, 340], [852, 372], [836, 398], [812, 420], [795, 436]]);
  stroke([[735, 305], [733, 370], [740, 398], [758, 412], [785, 410], [804, 396], [814, 372]]);
  stroke([[814, 372], [826, 392], [846, 388], [856, 372]], .85);
  stroke([[814, 372], [815, 330], [813, 250], [809, 175]], .55, .8);

  // Student Service Center: a central block between two curved wings.
  const cz = -23, rz = 9, top = 30, wing = 24;
  const bands = [[1, 4], [8, 11], [15, 18], [21.5, wing]] as const, windows = [[4, 8], [11, 15], [18, 21.5]] as const;
  drum(s, -17, cz, 10, rz, Math.PI / 2, Math.PI * 1.5, bands, windows, PANEL, GLASS, PANEL, 9);
  drum(s, 17, cz, 15, rz, -Math.PI / 2, Math.PI / 2, bands, windows, PANEL, GLASS, PANEL, 11);
  for (const [cx, rx, from] of [[-17, 10, Math.PI / 2], [17, 15, -Math.PI / 2]] as const) {
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = from + i / 12 * Math.PI;
      return [cx + Math.cos(a) * rx, wing, cz + Math.sin(a) * rz] as V3;
    });
    s.poly(arc, PANEL_B, [0, 1, 0]);
  }
  s.wall('x', -14, 1, -17, 17, 1, top, PANEL, [
    { from: -5.5, to: 15.5, base: 23, head: 26.6, glass: GLASS, depth: .7, bars: 5, bar: STEEL },
    { from: -5.5, to: 15.5, base: 12, head: 19.6, glass: GLASS, depth: .9, bars: 5, transom: .5, bar: PANEL },
    { from: -4, to: 14, base: 1, head: 8.6, glass: GLASS_DARK, depth: 1, bars: 4, transom: .74, bar: STEEL },
    { from: -11.6, to: -9, base: 22, head: 24.6, glass: GLASS_DARK, depth: .7 },
    { from: -11.6, to: -9, base: 14, head: 16.6, glass: GLASS_DARK, depth: .7 },
    { from: -11.6, to: -9, base: 6, head: 8.6, glass: GLASS_DARK, depth: .7 },
  ], PANEL_B, STEEL);
  s.box(-17.6, 28.4, -32.6, 17.6, top, -13.4, PANEL);
  s.bays('x', -32, -1, -17, 17, 1, top, PANEL_B, { columns: 6, floors: 3, pier: 2.6, sill: 2, head: 6.5, glass: GLASS, depth: .7 });
  for (const sign of [-1, 1] as const) s.wall('z', sign * 17, sign, -32, -14, wing, top, PANEL_B);
  s.poly([[-17.6, top, -32.6], [-17.6, top, -13.4], [17.6, top, -13.4], [17.6, top, -32.6]], '#cfcbc0', [0, 1, 0]);
  s.box(-5, 8.8, -14, 15, 9.4, -9.5, FASCIA);
  for (const x of [-4.4, 13.8]) s.box(x, 1, -10.2, x + .6, 8.8, -9.6, STEEL);
  s.box(-9, top, -27, -3, top + 2, -22, m.zinc);
  s.box(4, top, -28, 9, top + 1.4, -23, m.steel);
  for (const x of [-13, 12]) s.box(x, top, -25, x + .3, top + 7, -24.7, m.iron);
  for (let i = 0; i < 6; i++) s.box(-15.6, 11 + i * 2.3, -14, -14.2, 12.6 + i * 2.3, -13.82, '#4d5357');

  for (const [x, z] of [[-40, 22], [40, 22]] as const) lampPost(s, x, z, 9);
  for (const [x, z, h] of [[-41, -28, 15], [-42, -8, 12], [43, -27, 14], [43, -6, 12], [-40, 4, 10]] as const) {
    tree(garden, x, z, h, m.leaf, m.grass);
  }
}

function danfeng({ solid: s, garden }: Plot) {
  // Plaza under the buildings, a lawn strip, and the walk under the maples.
  s.tiles(-44, -26, 46, 4, 1, PAVING, 6, 3, PAVING_B);
  s.tiles(-44, 4, 46, 12, 1, LAWN, 6, 1, LAWN_B);
  s.tiles(-44, 12, 46, 28, 1, '#cdbf9a', 6, 2, '#c3b48e');
  for (let i = 0; i < 70; i++) {
    const x = -42 + (i * 37) % 86, z = 13 + (i * 19) % 14;
    garden.box(x, 1, z, x + 1 + (i % 2), 2, z + 1, i % 3 === 0 ? m.gold : i % 3 === 1 ? m.rust : m.copper);
  }

  // The dormitory: six storeys of red brick with a rounded bay at its corner.
  const x0 = -40, z0 = -20, z1 = 2, top = 26.2, floors = 6;
  const win = { pier: 1.2, sill: 1, head: 3.6, glass: GLASS_DARK, depth: .6, bars: 1, transom: .5, bar: '#c9c4b6' };
  s.bays('x', z1, 1, x0, 2, 1, top, BRICK, { columns: 10, floors, ...win });
  s.bays('x', z0, -1, x0, 8, 1, top, BRICK_B, { columns: 12, floors, ...win });
  s.bays('z', x0, -1, z0, z1, 1, top, BRICK_B, { columns: 5, floors, ...win });
  s.bays('z', 8, 1, z0, -4, 1, top, BRICK_B, { columns: 4, floors, ...win });
  for (let f = 0; f < floors; f++) {
    const y = 1 + f * 4.2;
    drum(s, 2, -4, 6, 6, 0, Math.PI / 2, [[y, y + 1.1], [y + 3.5, y + 4.2]], [[y + 1.1, y + 3.5]], BRICK, GLASS_DARK, WHITE, 6);
  }
  drum(s, 2, -4, 6.3, 6.3, 0, Math.PI / 2, [[1, 2.4]], [], WHITE, GLASS_DARK, WHITE, 6);
  s.wall('x', z1 + .3, 1, x0 - .3, 2, 1, 2.4, WHITE);
  s.wall('z', x0 - .3, -1, z0, z1 + .3, 1, 2.4, WHITE);
  s.wall('z', 8.3, 1, z0, -4, 1, 2.4, WHITE);
  const corner = Array.from({ length: 5 }, (_, i) => {
    const a = (i + 1) / 6 * Math.PI / 2;
    return [2 + Math.cos(a) * 6, top, -4 + Math.sin(a) * 6] as V3;
  });
  s.poly([[x0, top, z0], [8, top, z0], ...corner, [2, top, z1], [x0, top, z1]], FLAT_ROOF, [0, 1, 0]);
  s.box(-30, top, -12, -22, top + 2, -5, m.zinc);
  s.box(-12, top, -14, -5, top + 1.4, -8, m.steel);

  // The low red-brick block with its terrace.
  s.bays('x', 0, 1, 14, 44, 1, 13.4, BRICK, { columns: 6, floors: 3, pier: 1.8, sill: .9, head: 3.4, glass: GLASS_DARK, depth: .7, bars: 1, transom: .5, bar: WHITE });
  s.bays('z', 44, 1, -22, 0, 1, 13.4, BRICK_B, { columns: 4, floors: 3, pier: 2.2, sill: .9, head: 3.4, glass: GLASS_DARK, depth: .7, bar: WHITE });
  s.bays('x', -22, -1, 14, 44, 1, 13.4, BRICK_B, { columns: 6, floors: 3, pier: 2.2, sill: .9, head: 3.4, glass: GLASS_DARK, depth: .7, bar: WHITE });
  s.wall('z', 14, -1, -22, 0, 1, 13.4, BRICK_B);
  s.tiles(14, -22, 44, 0, 13.4, FLAT_ROOF, 3, 2);
  s.box(12, 1, 0, 46, 2.4, 9, m.concrete);
  s.box(22, 1, 9, 38, 1.7, 11, m.concrete);

  for (let i = 0; i < 7; i++) limewashed(garden, -38 + i * 13, 20 + (i % 2) * 3, 13 + (i % 3) * 2, m.mapleDark, i % 2 ? m.maple : m.copper);
  for (const [x, z, h] of [[-44, -10, 14], [42, -25, 13], [-24, -24, 12]] as const) tree(garden, x, z, h, m.leaf, m.grass);
}

function lake({ solid: s, garden }: Plot) {
  // The shore, the shallows and the deep water.
  garden.oval(0, 0, 46, 30, 0, 1, m.olive);
  garden.oval(0, 0, 43, 27, 1, 2, m.ripple);
  garden.oval(0, 0, 40, 24, 1, 2, m.water);
  garden.oval(0, 0, 34, 19, 1, 2, m.lake);
  for (let i = 0; i < 40; i++) {
    const x = (i * 17 % 59) - 29, z = (i * 11 % 33) - 16;
    garden.box(x, 1, z, x + 2 + i % 6, 2, z + 1, x < -7 && i % 3 === 0 ? m.quartz : i % 4 === 0 ? m.lily : m.water);
  }

  // The waterside pavilion: a hipped roof on four posts over a timber deck.
  const px = -20, pz = -8;
  s.box(px - 7, 2, pz - 7, px + 7, 3, pz + 7, WOODC, 'Y');
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) {
    s.box(px + dx - .6, 0, pz + dz - .6, px + dx + .6, 9, pz + dz + .6, POST);
  }
  for (const dz of [-6, 6]) {
    s.box(px - 6, 3.9, pz + dz - .2, px + 6, 4.3, pz + dz + .2, WOOD_DARK);
    s.box(px - 6, 3.3, pz + dz - .15, px + 6, 3.55, pz + dz + .15, WOOD_DARK);
  }
  s.box(px + 2, 3, pz - 1, px + 6, 3.8, pz + 1, WOOD_DARK);
  hipRoof(s, px, pz, 8.6, 8.6, 9, 5.6, 1.3, TILE, TILE_B);

  // A covered walk joins it to the shore, and an open boardwalk zigzags across the lake.
  s.box(-45, 2, pz - 2.2, px - 7, 2.7, pz + 2.2, WOODC, 'Y');
  for (let x = -44; x < px - 7; x += 4) for (const dz of [-2, 2]) s.box(x - .3, 2.7, pz + dz - .3, x + .3, 6.4, pz + dz + .3, POST);
  gableRoof(s, -45.5, pz - 3.3, px - 6.4, pz + 3.3, 6.4, 1.5, TILE);
  deck(s, px + 7, pz - 2, 14, pz + 2, 2, true, WOODC);
  deck(s, 12, pz + 2, 16, 14, 2, false, WOODC);
  deck(s, 16, 10, 34, 14, 2, true, WOODC);
  deck(s, 34, 4, 44, 16, 2, false, WOODC);
  s.box(35, 3.6, 4.6, 36.6, 5.2, 5, '#e8762c');

  // The flats beyond the trees.
  for (const [x0, x1, top] of [[-34, -18, 15], [-10, 8, 17], [16, 30, 14]] as const) {
    s.bays('x', -33, 1, x0, x1, 1, top, '#dcdad3', { columns: 6, floors: 4, pier: 1.2, sill: 1.5, head: 3.1, glass: GLASS, depth: .4, bar: WHITE });
    walls(s, x0, -41, x1, -33, 1, top, '#d2d0c9', 4, 1, 4, 'F');
    s.tiles(x0, -41, x1, -33, top, '#b9694a', 3, 1);
  }

  for (const [x, z, h] of [[-41, 22, 15], [-38, -22, 14], [39, -20, 15], [40, 25, 13], [-18, 28, 12], [6, -28, 14], [-24, -30, 13]] as const) {
    tree(garden, x, z, h, m.grass, m.moss);
  }
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, x = Math.round(Math.cos(a) * 42), z = Math.round(Math.sin(a) * 26);
    garden.box(x, 1, z, x + 1, 4 + (i % 4), z + 1, i % 2 ? m.yellow : m.gold, 'crown');
  }
}

function gantang({ solid: s, garden }: Plot) {
  // The pond in front, edged with stone.
  garden.oval(-4, 25, 37, 15, 0, 1, m.stone);
  garden.oval(-4, 25, 34, 12, 1, 2, m.lake);
  for (let i = 0; i < 26; i++) {
    const x = -30 + (i * 17) % 54, z = 17 + (i * 9) % 16;
    garden.box(x, 1, z, x + 2 + i % 5, 2, z + 1, i % 7 === 0 ? m.amber : i % 3 === 0 ? m.ripple : m.water);
  }
  s.tiles(-44, -42, 46, 12, 1, PAVING, 6, 4, PAVING_B);

  // The canteen: three storeys of red brick on the left, two on the right, with the lamps on.
  const lit = (c: number, f: number) => (c * 7 + f * 3) % 5 < 3 ? WARM_GLASS : GLASS_DARK;
  for (let c = 0; c < 8; c++) for (let f = 0; f < 3; f++) {
    const x = -36 + c * 6, y = 1 + f * 5.4;
    s.wall('x', 8, 1, x, x + 6, y, y + 5.4, BRICK, [{ from: x + .8, to: x + 5.2, base: y + .9, head: y + 4.3, glass: lit(c, f), depth: .7, bars: 1, transom: .5, bar: BRICK_DARK }], BRICK_DARK);
  }
  walls(s, -36, -22, 12, 8, 1, 17.2, BRICK, 6, 4, 3, 'F');
  s.box(-36.4, 16.2, -22.4, 12.4, 17.8, 8.4, BRICK_DARK, 'Y');
  for (let c = 0; c < 4; c++) for (let f = 0; f < 2; f++) {
    const x = 12 + c * 7, y = 1 + f * 5.4;
    s.wall('x', 12, 1, x, x + 7, y, y + 5.4, BRICK, [{ from: x + .9, to: x + 6.1, base: y + .9, head: y + 4.3, glass: lit(c + 3, f + 1), depth: .7, bars: 2, transom: .5, bar: BRICK_DARK }], BRICK_DARK);
  }
  walls(s, 12, -16, 40, 12, 1, 11.8, BRICK, 4, 4, 2, 'FL');
  s.wall('z', 12, -1, 8, 12, 1, 11.8, BRICK);
  s.box(11.6, 10.8, -16.4, 40.4, 12.4, 12.4, BRICK_DARK, 'Y');
  s.box(-2, 6.2, 8, 12, 6.7, 12, WHITE);

  // The dormitory behind, every window lit.
  s.bays('x', -26, 1, 16, 46, 1, 34.6, '#b9b6ae', { columns: 8, floors: 8, pier: 1.8, sill: 1, head: 3, glass: WARM_GLASS, depth: .5, bar: '#8f8d86' });
  walls(s, 16, -40, 46, -26, 1, 34.6, '#aeaba3', 4, 2, 8, 'F');
  s.tiles(16, -40, 46, -26, 34.6, FLAT_ROOF, 3, 2);

  for (const [x, z, h] of [[-43, 4, 13], [-42, -18, 14], [43, -6, 13], [44, 14, 12]] as const) tree(garden, x, z, h, m.blossom, m.ivory);
  for (const [x, z] of [[-38, 13], [10, 14], [40, 15]] as const) lampPost(s, x, z);
}

function wencui({ solid: s, garden }: Plot) {
  // Paving around the podium, with a lawn in front for the letters.
  s.tiles(-46, -38, 46, -29, 1, PAVING, 6, 1);
  s.tiles(-46, -29, -30, 30, 1, PAVING, 1, 4);
  s.tiles(30, -29, 46, 30, 1, PAVING, 1, 4);
  s.tiles(-30, -29, 30, 30, 1, PAVING, 4, 4);
  s.tiles(-46, 30, -20, 38, 1, PAVING, 2, 1);
  s.tiles(-20, 30, 20, 38, 1, LAWN, 4, 1, LAWN_B);
  s.tiles(20, 30, 46, 38, 1, PAVING, 2, 1);

  // The podium: a recessed colonnade under a stone band.
  s.wall('x', 29, 1, -30, 30, 5, 9, '#c4c2b9');
  s.wall('x', 27, 1, -30, 30, 1, 5, GLASS_DARK);
  s.poly([[-30, 5, 27], [-30, 5, 29], [30, 5, 29], [30, 5, 27]], '#b3b1a8', [0, -1, 0]);
  for (let x = -27; x <= 27; x += 6) s.box(x - .9, 1, 27.6, x + .9, 5, 29, '#b3b1a8');
  s.wall('z', -30, -1, 27, 29, 1, 5, '#b3b1a8');
  s.wall('z', 30, 1, 27, 29, 1, 5, '#b3b1a8');
  s.bays('z', -30, -1, -29, 27, 1, 9, '#c4c2b9', { columns: 7, floors: 1, pier: 3, sill: 2.2, head: 6.6, glass: GLASS_DARK, depth: .6 });
  s.bays('z', 30, 1, -29, 27, 1, 9, '#c4c2b9', { columns: 7, floors: 1, pier: 3, sill: 2.2, head: 6.6, glass: GLASS_DARK, depth: .6 });
  s.bays('x', -29, -1, -30, 30, 1, 9, '#c4c2b9', { columns: 8, floors: 1, pier: 3, sill: 2.2, head: 6.6, glass: GLASS_DARK, depth: .6 });
  s.tiles(-30, -29, 30, 29, 9, '#b3b1a8', 4, 4);
  s.box(-12, 1, 29, 12, 1.6, 31, m.concrete);

  // The round hall: a drum pierced by tall slits, crowned by a smaller one and the emblem.
  slitDrum(s, 0, -2, 23, 9, 27, 11.5, 24.5, '#c4c2b9', GLASS_DARK, 24, bay => bay === 5 || bay === 6);
  s.ring(0, -2, 23, 23, 15 / 23, 1, 27, '#b3b1a8', 24, 4);
  s.column(0, -2, 16, 16, 27, 31, '#b3b1a8', 28);
  s.column(0, -2, 17, 17, 31, 32, '#c4c2b9', 28);
  s.wall('x', 21.25, 1, -2.6, 2.6, 9, 18.6, WHITE, [{ from: -1.8, to: 1.8, base: 9, head: 18, glass: GLASS_DARK, depth: .6 }]);
  emblem(s, 0, 23.4, 21.3, 2.2, 1.6);

  // I ♥ BIT
  const gold = '#d8b25a', bar = (path: V3[]) => s.stroke(path, 1.2, .9, gold);
  bar([[-12, 1, 34], [-12, 6.6, 34]]);
  upright(s, [[-7, 1.3], [-5.4, 3.4], [-4.5, 4.6], [-4.8, 5.8], [-6, 6.3], [-7, 5.4], [-8, 6.3], [-9.2, 5.8], [-9.5, 4.6], [-8.6, 3.4]], 33.4, 34.6, '#c23b2e');
  bar([[-2.5, 1, 34], [-2.5, 6.6, 34]]);
  bar([[-2.5, 6.6, 34], [-0.4, 6.6, 34], [0.7, 5.8, 34], [0.7, 4.6, 34], [-0.4, 3.9, 34], [-2.5, 3.9, 34]]);
  bar([[-2.5, 3.9, 34], [-0.2, 3.9, 34], [1, 3.1, 34], [1, 1.8, 34], [-0.2, 1, 34], [-2.5, 1, 34]]);
  bar([[4.5, 1, 34], [4.5, 6.6, 34]]);
  bar([[7.5, 6.6, 34], [12.5, 6.6, 34]]);
  bar([[10, 6.6, 34], [10, 1, 34]]);

  for (const x of [-38, 38]) lampPost(s, x, 24, 9);
  for (const [x, z, h] of [[-40, -34, 13], [40, -34, 14], [-41, 20, 12], [41, 20, 12]] as const) tree(garden, x, z, h, m.leaf, m.grass);
}

function motto({ solid: s, garden }: Plot) {
  s.tiles(-46, -22, 46, 26, 1, PAVING, 8, 4, PAVING_B);

  // The stone: a rough granite slab, taller at the left, with the motto cut into its face.
  boulder(s, [[-20, 1], [-20.8, 6], [-19.6, 12.4], [-16.5, 15.6], [-9, 16.4], [-2, 15.6], [6, 16.6], [13, 15.8], [18.6, 13.8], [20.8, 8], [20, 1]],
    -3, 4, 1.3, '#bdbab0', '#aaa79d');
  const pitch = .24, top = 10.6, face = 4.2;
  MOTTO.forEach((glyph, index) => {
    const left = -17.8 + index * (16 * pitch + .45) + (index >= 4 ? 1.75 : 0);
    for (let row = 0; row < 16; row++) {
      for (let bit = 0; bit < 16;) {
        if (!(glyph[row] >> bit & 1)) { bit++; continue; }
        let end = bit;
        while (end < 15 && glyph[row] >> (end + 1) & 1) end++;
        const x0 = left + bit * pitch, x1 = left + (end + 1) * pitch, y1 = top - row * pitch, y0 = y1 - pitch;
        s.poly([[x0, y0, face], [x0, y1, face], [x1, y1, face], [x1, y0, face]], '#7a2e22', [0, 0, 1]);
        bit = end + 1;
      }
    }
  });
  for (const x of [-13, -4.5, 4.5, 13]) s.box(x - .8, 1, 6, x + .8, 1.9, 7.4, '#6f7377');

  // The administration building behind: a colonnade under a ribbon window, a rounded end and a green roof.
  s.wall('x', -25, 1, -42, 24, 5, 13.4, WHITE, [{ from: -40, to: 22, base: 8, head: 10.4, glass: GLASS, depth: .6, bars: 12, bar: TRIM }], TRIM);
  s.wall('x', -27.2, 1, -42, 24, 1, 5, GLASS_DARK);
  s.poly([[-42, 5, -27.2], [-42, 5, -25], [24, 5, -25], [24, 5, -27.2]], TRIM, [0, -1, 0]);
  for (let x = -40; x <= 22; x += 6.2) s.box(x - .7, 1, -25.8, x + .7, 5, -25, TRIM);
  s.wall('z', -42, -1, -41, -25, 1, 13.4, WHITE);
  s.wall('x', -41, -1, -42, 24, 1, 13.4, TRIM);
  s.tiles(-42, -41, 24, -25, 13.4, '#7f9a5e', 6, 2, '#759052');
  drum(s, 24, -33, 8, 8, -Math.PI / 2, Math.PI / 2, [[1, 5], [10.4, 13.4]], [[5, 8]], WHITE, GLASS_DARK, TRIM, 10);
  s.poly([[24, 13.4, -33], ...Array.from({ length: 11 }, (_, i) => {
    const a = -Math.PI / 2 + i / 10 * Math.PI;
    return [24 + Math.cos(a) * 8, 13.4, -33 + Math.sin(a) * 8] as V3;
  })], '#7f9a5e', [0, 1, 0]);
  for (const x of [-26, -8, 10]) {
    tree(garden, x, -15, 11, m.ivory, m.blossom);
    s.box(x - 3, 1, -18, x + 3, 1.8, -12, m.stone);
  }

  for (const [x, z, h] of [[-37, 8, 15], [37, 10, 14], [-33, -8, 14], [34, -6, 13]] as const) limewashed(garden, x, z, h, m.leaf, m.grass);
}

function field({ solid: s, garden }: Plot) {
  // The track and the pitch stay voxel-built: lane rings, mowing stripes and line markings.
  garden.oval(0, 0, 43, 28, 0, 1, m.mortar);
  garden.oval(0, 0, 41, 26, 1, 2, m.terracotta);
  for (let i = 0; i < 4; i++) {
    garden.oval(0, 0, 40 - i * 2, 25 - i * 2, 2, 3, m.warm);
    garden.oval(0, 0, 39 - i * 2, 24 - i * 2, 2, 3, m.terracotta);
  }
  garden.oval(0, 0, 32, 17, 2, 3, m.field);
  for (let x = -26; x < 27; x += 7) garden.box(x, 2, -12, x + 3, 3, 12, m.grass);
  for (const z of [-12, 12]) garden.box(-25, 2, z, 26, 3, z + 1, m.paint);
  for (const x of [-25, 0, 25]) garden.box(x, 2, -12, x + 1, 3, 13, m.paint);
  garden.oval(0, 0, 5, 5, 2, 3, m.paint);
  garden.oval(0, 0, 4, 4, 2, 3, m.grass);

  // The grandstand: stepped tiers under a broad cantilevered canopy that rises at the centre.
  for (let k = 0; k < 6; k++) s.box(-34, 1, -29 - k * 1.5, 34, 3.8 + k * 1.7, -30.5 - k * 1.5, k % 2 ? WHITE : '#dcdad1', 'Y');
  s.wall('x', -38.6, -1, -36, 36, 1, 16, '#dcdad1');
  s.wall('z', -34.4, -1, -38.6, -29, 1, 12.3, '#dcdad1');
  s.wall('z', 34.4, 1, -38.6, -29, 1, 12.3, '#dcdad1');
  const canopy = [WHITE, '#e2e0d8'] as const, under = ['#c9c7bf', '#bdbbb3'] as const;
  plate(s, [[-38, 18, -25], [-13, 18, -25], [-13, 16, -39], [-38, 16, -39]], .9, 5, 3, .35, canopy, under, WHITE);
  plate(s, [[-13, 20.4, -24], [13, 20.4, -24], [13, 18.4, -39], [-13, 18.4, -39]], .9, 5, 3, .35, canopy, under, WHITE);
  plate(s, [[13, 18, -25], [38, 18, -25], [38, 16, -39], [13, 16, -39]], .9, 5, 3, .35, canopy, under, WHITE);
  for (let x = -34; x <= 34; x += 8.5) {
    s.box(x - .5, 12, -38.4, x + .5, 16, -37.6, WHITE);
    s.stroke([[x, 13, -38], [x, 17.2, -29]], .5, .5, WHITE, [1, 0, 0]);
  }

  // Floodlights, goals, a scoreboard and the fence along the road.
  for (const [x, z] of [[-42, -16], [42, -16], [-42, 18], [42, 18]] as const) {
    s.box(x - .5, 1, z - .5, x + .5, 23, z + .5, m.iron);
    s.box(x - 2.4, 21, z - .5, x + 2.4, 25, z + .5, '#dfe3e4');
  }
  for (const x of [-26, 25]) {
    s.box(x, 3, -3, x + .4, 6.6, -2.6, WHITE);
    s.box(x, 3, 2.6, x + .4, 6.6, 3, WHITE);
    s.box(x, 6.2, -3, x + .4, 6.6, 3, WHITE);
  }
  s.box(36, 1, 25, 36.6, 9, 25.6, m.iron);
  s.box(33, 7, 25.1, 39.6, 11.5, 25.5, GLASS_DARK);
  for (let x = -36; x <= 36; x += 6) s.box(x - .2, 1, 30.8, x + .2, 3.6, 31.2, WHITE);
  s.box(-36, 2.7, 30.9, 36, 3, 31.1, WHITE);
  s.box(-36, 1.8, 30.9, 36, 2.1, 31.1, WHITE);

  for (const [x, z, h] of [[-44, 26, 12], [44, 27, 12], [-44, -30, 13], [44, -30, 13]] as const) tree(garden, x, z, h, m.leaf, m.grass);
}

function ginkgo({ solid: s, garden }: Plot) {
  // The west edge abuts the running track. Keep the grove and its furniture clear of it.
  garden.box(-9, 0, -24, 40, 1, 24, m.olive);
  garden.box(-9, 1, -5, 39, 2, 5, m.path);
  for (let i = 0; i < 90; i++) {
    const x = (i * 37 % 47) - 8, z = (i * 19 % 47) - 23;
    if (Math.abs(z) > 5) garden.box(x, 1, z, x + 1, 2, z + 1, i % 2 ? m.rust : m.gold);
  }
  for (let x = -3; x <= 39; x += 7) for (const z of [-9, 9]) {
    limewashed(garden, x + (z < 0 ? 1 : 0), z, 18 + Math.abs(x + z) % 5, m.gold + (Math.abs(x + z) % 2), x % 3 ? m.yellow : m.warm);
  }
  // Benches along the walk, and a pergola in the grove.
  for (const x of [-5, 11]) {
    s.box(x, 1, -7.6, x + 7, 2.2, -6.6, WOODC);
    s.box(x, 2.2, -7.9, x + 7, 3.6, -7.6, WOOD_DARK);
  }
  for (const x of [22, 30, 38]) for (const z of [18, 22]) s.box(x - .3, 1, z - .3, x + .3, 6.5, z + .3, POST);
  for (const z of [18, 22]) s.box(21.4, 6.5, z - .3, 38.6, 7, z + .3, WOOD_DARK);
  for (let x = 22; x <= 38; x += 2) s.box(x - .2, 7, 17.4, x + .2, 7.35, 22.6, WOODC);

  // Set the Physics Experiment Center beyond the back of the adjacent grandstand.
  const front = -38, back = -53;
  s.bays('x', front, 1, -42, -8, 1, 21, GRAY, { columns: 8, floors: 4, pier: 1.6, sill: 1.3, head: 3.7, glass: GLASS_DARK, depth: .6, bar: '#c9ccca' });
  s.curtain('z', -8, 1, back, front, 1, 21, { columns: 3, floors: 4, glass: GLASS, bar: '#c9ccca' });
  walls(s, -42, back, -8, front, 1, 21, GRAY_B, 4, 2, 4, 'FR');
  s.tiles(-42, back, -8, front, 21, FLAT_ROOF, 3, 2);
  s.box(-42.4, 20, back - .4, -7.6, 21.6, front + .4, GRAY, 'Y');
  for (let i = 0; i < 6; i++) s.box(-12.6, 6 + i * 2.2, front, -11.4, 7.4 + i * 2.2, front + .2, '#4d5357');
  emblem(s, -15.5, 17.6, front + .2, 1.3, .95);

  // The Chemistry Experiment Center: beige stone around a tall glass wall.
  s.curtain('x', -27, 1, 4, 22, 1, 19, { columns: 4, floors: 3, glass: '#6d9a8c', bar: '#e3dccb', stick: .6 });
  s.bays('x', -27, 1, 22, 40, 1, 19, BEIGE, { columns: 4, floors: 4, pier: 1.8, sill: 1.2, head: 3.6, glass: GLASS_DARK, depth: .6 });
  walls(s, 4, -42, 40, -27, 1, 19, '#cbbfa7', 4, 2, 4, 'F');
  s.tiles(4, -42, 40, -27, 19, FLAT_ROOF, 3, 2);
}

function workshop({ solid: s, garden }: Plot) {
  s.tiles(-46, -18, 46, 30, 1, PAVING, 8, 4, PAVING_B);

  // The long teaching block: six storeys of window grid, a glazed stair and two braced bays.
  const x0 = -36, x1 = 34, z0 = -12, z1 = 14, top = 27.4, floors = 6, bay = 3.5;
  const grid = (from: number, to: number) =>
    s.bays('x', z1, 1, from, to, 1, top, '#b4b6b4', { columns: Math.round((to - from) / bay), floors, pier: 1.1, sill: 1, head: 3.5, glass: GLASS, depth: .5, bar: WHITE });
  grid(x0, -22);
  s.curtain('x', z1, 1, -22, -10, 5, top, { columns: 3, floors: 5, glass: '#4f7f96', bar: WHITE, stick: .5 });
  s.wall('x', z1, 1, -22, -10, 1, 5, '#b4b6b4', [{ from: -20.5, to: -11.5, base: 1, head: 4.2, glass: GLASS_DARK, depth: .7 }]);
  grid(-10, 4);
  grid(4, x1);
  s.wall('x', z1 + .5, 1, 4, 12, 1, 8.6, WHITE, [{ from: 5.2, to: 10.8, base: 1, head: 7.4, glass: GLASS_DARK, depth: 1.2 }]);
  const brace = (from: number, pairs: number) => {
    for (let f = 0; f < floors; f++) for (let c = 0; c < pairs; c++) {
      const y0 = 1 + f * 4.4 + .3, y1 = 1 + (f + 1) * 4.4 - .3, a = from + c * bay * 2, b = a + bay * 2;
      s.stroke((c + f) % 2 ? [[b, y0, z1 + .2], [a, y1, z1 + .2]] : [[a, y0, z1 + .2], [b, y1, z1 + .2]], .5, .4, WHITE);
    }
  };
  brace(x0, 2);
  brace(-10, 2);
  s.bays('x', z0, -1, x0, x1, 1, top, '#a9aba9', { columns: 20, floors, pier: 1.1, sill: 1, head: 3.5, glass: GLASS, depth: .5, bar: WHITE });
  walls(s, x0, z0, x1, z1, 1, top, '#a9aba9', 1, 4, 6, 'FBL');
  s.bays('z', x0, -1, z0, -4, 1, top, '#a9aba9', { columns: 2, floors, skip: () => true });
  s.curtain('z', x0, -1, -4, 0, 1, top, { columns: 1, floors, glass: '#4f7f96', bar: WHITE, stick: .5 });
  s.bays('z', x0, -1, 0, z1, 1, top, '#a9aba9', { columns: 3, floors, skip: () => true });
  s.tiles(x0, z0, x1, z1, top, FLAT_ROOF, 6, 2);
  s.box(x0 - .4, top, z0 - .4, x1 + .4, top + 1.2, z1 + .4, '#c4c6c4', 'Y');
  s.box(-20, top + 1.2, -6, -10, top + 3.4, 2, m.zinc);

  // The low brick workshop beside it.
  s.bays('x', 8, 1, -48, -39, 1, 9.4, BRICK, { columns: 3, floors: 2, pier: 1.4, sill: 1, head: 3.4, glass: GLASS_DARK, depth: .5, bar: WHITE });
  walls(s, -48, -8, -39, 8, 1, 9.4, BRICK_B, 3, 2, 2, 'F');
  s.tiles(-48, -8, -39, 8, 9.4, '#a8563f', 2, 2);

  for (let x = -34; x < 35; x += 11) garden.box(x, 1, 20, x + 7, 2, 22, m.hedge);
  for (const [x, z, h] of [[40, 22, 14], [42, 4, 13], [-44, 24, 12]] as const) tree(garden, x, z, h, m.leaf, m.grass);
  for (const [x, z] of [[-30, 17], [0, 17], [30, 17]] as const) lampPost(s, x, z);
}

function museum({ garden }: Plot) {
  garden.box(-31, 0, -18, 31, 2, 20, m.paver);
  garden.box(-29, 2, -17, 29, 28, 17, m.concrete);
  garden.box(-23, 4, 14, 23, 25, 18, m.glassDark);
  for (let x = -24; x <= 24; x += 6) garden.box(x, 3, 17, x + 2, 26, 20, m.ivory);
  garden.box(-30, 26, -18, 30, 29, 20, m.glassRoof);
  for (let i = 0; i < 4; i++) garden.box(-24, 0, 21 + i, 24, 3 - i, 22 + i, m.ivory);
}

function library({ garden }: Plot) {
  garden.box(-36, 0, -23, 36, 2, 24, m.paver);
  for (const x of [-32, 14]) {
    garden.box(x, 2, -18, x + 18, 37, 17, m.stone);
    for (let row = 0; row < 7; row++) for (let col = 0; col < 4; col++) {
      const fx = x + 2 + col * 4, fy = 5 + row * 4;
      garden.box(fx, fy, 15, fx + 2, fy + 2, 18, m.glassBlue);
      garden.box(fx, fy, 15, fx + 2, fy + 2, 18, 0);
      garden.box(fx, fy, 16, fx + 2, fy + 2, 18, m.glassBlue);
    }
  }
  garden.box(-14, 2, -16, 14, 26, 11, m.glassDark);
  garden.box(-14, 12, -8, 14, 13, 17, m.warm);
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {
    garden.box(-12 + col * 4, 5 + row * 4, 9, -9 + col * 4, 7 + row * 4, 12, m.glass);
  }
  for (let i = 0; i < 4; i++) garden.box(-13, 0, 19 + i, 13, 3 - i, 20 + i, m.concrete);
}

function marker({ garden }: Plot) {
  garden.oval(0, 0, 16, 12, 0, 3, m.paver);
  for (let y = 3; y < 20; y++) {
    const r = Math.max(1, Math.min(y - 2, 20 - y));
    garden.box(-r, y, -r, r + 1, y + 1, r + 1, y % 2 ? m.gold : m.warm);
  }
}

const models: Partial<Record<Study, (plot: Plot) => void>> = {
  danfeng, lake, gantang, square, motto, wencui, sports, field, ginkgo, workshop,
};
const extras: Record<string, (plot: Plot) => void> = { museum, library };

export function makeStudy(kind: Study, assemblySteps = 0) {
  const plot: Plot = { solid: new Solid(), garden: new VoxelVolume() };
  (models[kind] ?? extras[kind] ?? marker)(plot);
  const built = plot.solid.mesh(), voxels = plot.garden.mesh();
  return {
    faces: [...built.faces, ...voxels.faces],
    voxels: built.voxels + voxels.voxels,
    pieces: assemblySteps ? [...plot.solid.construction(assemblySteps), ...plot.garden.construction(assemblySteps)] : [],
  };
}
