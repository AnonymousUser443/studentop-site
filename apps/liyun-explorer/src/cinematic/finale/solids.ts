import { buildSolidCourses, type SolidFace } from './solid-construction';
import { palette, type Point } from './voxels';

/** A palette index from `m` or a literal hex colour. */
export type Tint = number | string;
type V3 = [number, number, number];
type Part = { faces: SolidFace[] };
export type Opening = {
  from: number; to: number; base: number; head: number;
  /** Omit for an open passage; otherwise the pane colour set back by `depth`. */
  glass?: Tint; depth?: number; bars?: number; transom?: number; bar?: Tint;
};

const unit = .12;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const dir = (a: V3): V3 => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function shade(hex: string, level: number) {
  const channel = (start: number) => Math.round(parseInt(hex.slice(start, start + 2), 16) * level).toString(16).padStart(2, '0');
  return '#' + channel(1) + channel(3) + channel(5);
}
/** Reproduces the voxel mesher's sun table on axis-aligned faces and stays continuous on slopes. */
export const lit = (n: Point) => Math.min(1, Math.max(.7, .9 + .08 * n[0] + .1 * n[1] + .09 * n[2]));
const hex = (tint: Tint) => (typeof tint === 'number' ? palette[tint - 1] : tint);
function cuts(from: number, to: number, values: number[]) {
  const sorted = [from, to, ...values.filter(v => v > from && v < to)].sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1] > 1e-6);
}
const turn2 = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Ear clipping for a simple footprint whose signed area in (x, z) is negative. */
function triangulate(ring: readonly (readonly [number, number])[]) {
  const points = ring.map(([x, z]) => [x, z] as [number, number]);
  const triangles: [number, number][][] = [];
  for (let guard = ring.length * ring.length; points.length > 3 && guard > 0; guard--) {
    let clipped = false;
    for (let i = 0; i < points.length && !clipped; i++) {
      const a = points[(i + points.length - 1) % points.length], b = points[i], c = points[(i + 1) % points.length];
      if (turn2(a, b, c) >= -1e-9) continue;
      const blocked = points.some(p => p !== a && p !== b && p !== c
        && turn2(a, b, p) <= 0 && turn2(b, c, p) <= 0 && turn2(c, a, p) <= 0);
      if (blocked) continue;
      triangles.push([a, b, c]);
      points.splice(i, 1);
      clipped = true;
    }
    if (!clipped) break;
  }
  if (points.length === 3) triangles.push([points[0], points[1], points[2]]);
  return triangles;
}

/**
 * Polygon modeller for the finale landmarks. Coordinates are in plot cells, as in the voxel
 * models, but may be fractional; faces come out in world units with outward winding, a sun-shaded
 * colour and a normal, and every part can be assigned to a flying construction piece.
 */
export class Solid {
  private parts: Part[] = [];
  private current: Part | null = null;
  private grouping = false;
  private cells = 0;

  private begin() {
    if (this.grouping && this.current) return this.current;
    const part: Part = { faces: [] };
    this.parts.push(part);
    this.current = part;
    return part;
  }

  private face(part: Part, points: V3[], tint: Tint, toward?: V3) {
    const c = cross(sub(points[1], points[0]), sub(points[2], points[0]));
    const area = size(c) / 2;
    if (area < 1e-7) return;
    let n: V3 = [c[0] / (2 * area), c[1] / (2 * area), c[2] / (2 * area)];
    let order = points;
    if (toward && dot(n, toward) < 0) { order = [...points].reverse(); n = [-n[0], -n[1], -n[2]]; }
    const material = hex(tint);
    part.faces.push({
      points: order.map(p => [p[0] * unit, p[1] * unit, p[2] * unit] as Point),
      normal: n, material, color: shade(material, lit(n)),
    });
  }

  /** Collects related faces while authoring a multi-surface detail. */
  group(build: () => void) {
    const part = this.begin();
    const grouping = this.grouping;
    this.grouping = true;
    build();
    this.grouping = grouping;
    this.current = part;
    return this;
  }

  /** Axis-aligned block. `skip` lists faces to leave out: x X y Y z Z are +x -x +y -y +z -z. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tint: Tint, skip = 'Y') {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const part = this.begin();
    this.cells += (x1 - x0) * (y1 - y0) * (z1 - z0);
    const faces: [V3[], V3][] = [
      [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0]],
      [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]],
      [[[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0]],
      [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]],
      [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]],
      [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1]],
    ];
    faces.forEach(([points, toward], i) => { if (!skip.includes('xXyYzZ'[i])) this.face(part, points, tint, toward); });
    return this;
  }

  /** A planar convex polygon; `toward` picks the side it faces. */
  poly(points: readonly V3[], tint: Tint, toward?: V3) {
    this.face(this.begin(), [...points], tint, toward);
    return this;
  }

  /** A flat rectangle cut into `nx` by `nz` parts so the ground also arrives piece by piece. */
  tiles(x0: number, z0: number, x1: number, z1: number, y: number, tint: Tint, nx = 1, nz = 1, alternate?: Tint) {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx;
      const za = z0 + (z1 - z0) * j / nz, zb = z0 + (z1 - z0) * (j + 1) / nz;
      this.poly([[xa, y, za], [xa, y, zb], [xb, y, zb], [xb, y, za]], alternate && (i + j) % 2 ? alternate : tint, [0, 1, 0]);
    }
    return this;
  }

  /** A flat rectangle with a rectangular hole, as four strips so no two faces share a plane. */
  frame(x0: number, z0: number, x1: number, z1: number, hx0: number, hz0: number, hx1: number, hz1: number, y: number, tint: Tint, nx = 1, nz = 1) {
    this.tiles(x0, z0, x1, hz0, y, tint, nx, 1);
    this.tiles(x0, hz1, x1, z1, y, tint, nx, 1);
    this.tiles(x0, hz0, hx0, hz1, y, tint, 1, nz);
    this.tiles(hx1, hz0, x1, hz1, y, tint, 1, nz);
    return this;
  }

  /** Vertical extrusion of a simple footprint, capped with `cap` (or left open with false). */
  prism(footprint: readonly (readonly [number, number])[], y0: number, y1: number, tint: Tint, cap: Tint | false = tint) {
    let ring = footprint.map(([x, z]) => [x, z] as [number, number]);
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
      area += x0 * z1 - x1 * z0;
    }
    if (area > 0) ring = ring.reverse();
    const part = this.begin();
    this.cells += Math.abs(area) / 2 * (y1 - y0);
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length, a = ring[i], b = ring[j];
      this.face(part, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], tint, [a[1] - b[1], 0, b[0] - a[0]]);
    }
    if (cap !== false) {
      const triangles = triangulate(ring);
      for (const [y, toward] of [[y1, 1], [y0, -1]] as const) {
        for (const triangle of triangles) this.face(part, triangle.map(([x, z]) => [x, y, z] as V3), cap, [0, toward, 0]);
      }
    }
    return this;
  }

  /** Tapered column or drum with `sides` facets. */
  column(cx: number, cz: number, r0: number, r1: number, y0: number, y1: number, tint: Tint, sides = 20, cap: Tint | false = tint) {
    const part = this.begin();
    this.cells += Math.PI * (r0 * r0 + r0 * r1 + r1 * r1) / 3 * (y1 - y0);
    const ring = (r: number, y: number): V3[] => Array.from({ length: sides }, (_, i): V3 => {
      const a = i / sides * Math.PI * 2;
      return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
    });
    const lower = ring(r0, y0), upper = ring(r1, y1);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides, mid = (i + .5) / sides * Math.PI * 2;
      this.face(part, [lower[i], lower[j], upper[j], upper[i]], tint, [Math.cos(mid), (r0 - r1) / (y1 - y0), Math.sin(mid)]);
    }
    if (cap !== false) {
      this.face(part, upper, cap, [0, 1, 0]);
      this.face(part, lower, cap, [0, -1, 0]);
    }
    return this;
  }

  /** Flat ellipse, optionally cut into `wedges` parts. */
  disc(cx: number, cz: number, rx: number, rz: number, y: number, tint: Tint, sides = 28, wedges = 1) {
    const point = (i: number): V3 => {
      const a = i / sides * Math.PI * 2;
      return [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz];
    };
    for (let w = 0; w < wedges; w++) {
      const from = Math.round(sides * w / wedges), to = Math.round(sides * (w + 1) / wedges);
      const arc = Array.from({ length: to - from + 1 }, (_, i) => point(from + i));
      this.poly(wedges > 1 ? [[cx, y, cz], ...arc] : arc.slice(0, -1), tint, [0, 1, 0]);
    }
    return this;
  }

  /** Flat elliptical band between the `inner` and `outer` scale of the ellipse, in `sectors` parts. */
  ring(cx: number, cz: number, rx: number, rz: number, inner: number, outer: number, y: number, tint: Tint, sides = 40, sectors = 1) {
    const point = (i: number, k: number): V3 => {
      const a = i / sides * Math.PI * 2;
      return [cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k];
    };
    for (let s = 0; s < sectors; s++) {
      const part = this.begin();
      const from = Math.round(sides * s / sectors), to = Math.round(sides * (s + 1) / sectors);
      for (let i = from; i < to; i++) this.face(part, [point(i, inner), point(i, outer), point(i + 1, outer), point(i + 1, inner)], tint, [0, 1, 0]);
    }
    return this;
  }

  /** A sloped slab: the quad a-b-c-d seen from above, plus an underside `thickness` below it. */
  slab(a: V3, b: V3, c: V3, d: V3, thickness: number, top: Tint, bottom: Tint = top, edge: Tint = top) {
    const part = this.begin();
    const corners = [a, b, c, d];
    const n = dir(cross(sub(b, a), sub(d, a)));
    const under = corners.map(p => sub(p, scale(n, thickness)));
    this.cells += size(cross(sub(b, a), sub(d, a))) / 2 * thickness;
    this.face(part, corners, top, [0, 1, 0]);
    this.face(part, under, bottom, [0, -1, 0]);
    const middle = scale(add(add(a, b), add(c, d)), .25);
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4];
      this.face(part, [p, q, under[(i + 1) % 4], under[i]], edge, sub(scale(add(p, q), .5), middle));
    }
    return this;
  }

  /** A ribbon with a rectangular section swept along a path that lies in the plane normal to `normal`. */
  stroke(path: readonly V3[], width: number, depth: number, tint: Tint, normal: V3 = [0, 0, 1]) {
    if (path.length < 2) return this;
    const part = this.begin();
    const n = dir(normal);
    const section = path.map((p, i) => {
      const tangent = dir(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      const u = dir(cross(n, tangent));
      const side = scale(n, width / 2), thick = scale(u, depth / 2);
      return [sub(sub(p, side), thick), sub(add(p, side), thick), add(add(p, side), thick), add(sub(p, side), thick)];
    });
    this.cells += size(sub(path[path.length - 1], path[0])) * width * depth;
    for (let i = 0; i < section.length - 1; i++) {
      const s = section[i], t = section[i + 1];
      const u = dir(cross(n, dir(sub(path[i + 1], path[i]))));
      this.face(part, [s[0], s[1], t[1], t[0]], tint, scale(u, -1));
      this.face(part, [s[1], s[2], t[2], t[1]], tint, n);
      this.face(part, [s[2], s[3], t[3], t[2]], tint, u);
      this.face(part, [s[3], s[0], t[0], t[3]], tint, scale(n, -1));
    }
    this.face(part, section[0], tint, dir(sub(path[0], path[1])));
    this.face(part, section[section.length - 1], tint, dir(sub(path[path.length - 1], path[path.length - 2])));
    return this;
  }

  private pane(part: Part, point: (u: number, y: number, d?: number) => V3, n: V3, along: V3, o: Opening, reveal: Tint, bar: Tint) {
    const depth = o.depth ?? 1;
    this.face(part, [point(o.from, o.base), point(o.from, o.base, depth), point(o.from, o.head, depth), point(o.from, o.head)], reveal, along);
    this.face(part, [point(o.to, o.base), point(o.to, o.base, depth), point(o.to, o.head, depth), point(o.to, o.head)], reveal, scale(along, -1));
    this.face(part, [point(o.from, o.base), point(o.to, o.base), point(o.to, o.base, depth), point(o.from, o.base, depth)], reveal, [0, 1, 0]);
    this.face(part, [point(o.from, o.head), point(o.to, o.head), point(o.to, o.head, depth), point(o.from, o.head, depth)], reveal, [0, -1, 0]);
    if (o.glass !== undefined) {
      this.face(part, [point(o.from, o.base, depth), point(o.to, o.base, depth), point(o.to, o.head, depth), point(o.from, o.head, depth)], o.glass, n);
    }
    const front = Math.max(0, depth - .6), w = .2;
    for (let k = 1; k <= (o.bars ?? 0); k++) {
      const u = o.from + (o.to - o.from) * k / ((o.bars ?? 0) + 1);
      this.face(part, [point(u - w, o.base, front), point(u + w, o.base, front), point(u + w, o.head, front), point(u - w, o.head, front)], bar, n);
      this.face(part, [point(u - w, o.base, front), point(u - w, o.base, depth), point(u - w, o.head, depth), point(u - w, o.head, front)], bar, scale(along, -1));
      this.face(part, [point(u + w, o.base, front), point(u + w, o.base, depth), point(u + w, o.head, depth), point(u + w, o.head, front)], bar, along);
    }
    if (o.transom) {
      const y = o.base + (o.head - o.base) * o.transom;
      this.face(part, [point(o.from, y - w, front), point(o.to, y - w, front), point(o.to, y + w, front), point(o.from, y + w, front)], bar, n);
      this.face(part, [point(o.from, y + w, front), point(o.to, y + w, front), point(o.to, y + w, depth), point(o.from, y + w, depth)], bar, [0, 1, 0]);
      this.face(part, [point(o.from, y - w, front), point(o.to, y - w, front), point(o.to, y - w, depth), point(o.from, y - w, depth)], bar, [0, -1, 0]);
    }
  }

  /**
   * A vertical wall with punched openings. `axis` is the horizontal axis it runs along, `at` the
   * plane coordinate and `out` the side it faces. Openings are measured along the wall's own axis.
   */
  wall(axis: 'x' | 'z', at: number, out: 1 | -1, from: number, to: number, base: number, top: number,
    tint: Tint, openings: readonly Opening[] = [], reveal: Tint = tint, bar: Tint = tint) {
    const n: V3 = axis === 'x' ? [0, 0, out] : [out, 0, 0];
    const along: V3 = axis === 'x' ? [1, 0, 0] : [0, 0, 1];
    const point = (u: number, y: number, d = 0): V3 => (axis === 'x' ? [u, y, at - out * d] : [at - out * d, y, u]);
    const us = cuts(from, to, openings.flatMap(o => [o.from, o.to]));
    const ys = cuts(base, top, openings.flatMap(o => [o.base, o.head]));
    const isOpen = (i: number, j: number) => {
      const u = (us[i] + us[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
      return openings.some(o => u > o.from && u < o.to && y > o.base && y < o.head);
    };
    type Rect = { i0: number; i1: number; j0: number; j1: number };
    const emit = (r: Rect) => this.face(this.begin(),
      [point(us[r.i0], ys[r.j0]), point(us[r.i1], ys[r.j0]), point(us[r.i1], ys[r.j1]), point(us[r.i0], ys[r.j1])], tint, n);
    let active = new Map<string, Rect>();
    for (let j = 0; j < ys.length - 1; j++) {
      const next = new Map<string, Rect>();
      for (let i = 0; i < us.length - 1;) {
        if (isOpen(i, j)) { i++; continue; }
        let k = i;
        while (k < us.length - 1 && !isOpen(k, j)) k++;
        const key = i + ':' + k, held = active.get(key);
        next.set(key, held ? { ...held, j1: j + 1 } : { i0: i, i1: k, j0: j, j1: j + 1 });
        i = k;
      }
      for (const [key, rect] of active) if (!next.has(key)) emit(rect);
      active = next;
    }
    for (const rect of active.values()) emit(rect);
    this.cells += Math.abs(to - from) * (top - base);
    for (const o of openings) this.pane(this.begin(), point, n, along, o, reveal, o.bar ?? bar);
    return this;
  }

  /**
   * A regular grid of windows, one rigid module per bay and floor so the facade arrives bay by bay.
   * `pier` is the solid width between panes, `sill` and `head` the pane's height above each floor line.
   */
  bays(axis: 'x' | 'z', at: number, out: 1 | -1, from: number, to: number, base: number, top: number, tint: Tint, options: {
    columns: number; floors: number; pier?: number; sill?: number; head?: number;
    glass?: Tint; depth?: number; bars?: number; transom?: number; bar?: Tint; reveal?: Tint;
    skip?: (column: number, floor: number) => boolean; solid?: Tint;
  }) {
    const n: V3 = axis === 'x' ? [0, 0, out] : [out, 0, 0];
    const along: V3 = axis === 'x' ? [1, 0, 0] : [0, 0, 1];
    const point = (u: number, y: number, d = 0): V3 => (axis === 'x' ? [u, y, at - out * d] : [at - out * d, y, u]);
    const { columns, floors } = options;
    const bay = (to - from) / columns, storey = (top - base) / floors;
    const pier = options.pier ?? 1.2, sill = options.sill ?? 1, head = options.head ?? storey - 1;
    this.cells += Math.abs(to - from) * (top - base);
    const strip = (part: Part, u0: number, u1: number, y0: number, y1: number, color: Tint) => {
      if (u1 - u0 > 1e-6 && y1 - y0 > 1e-6) this.face(part, [point(u0, y0), point(u1, y0), point(u1, y1), point(u0, y1)], color, n);
    };
    for (let f = 0; f < floors; f++) for (let c = 0; c < columns; c++) {
      const part = this.begin();
      const u0 = from + bay * c, u1 = u0 + bay, y0 = base + storey * f, y1 = y0 + storey;
      if (options.skip?.(c, f)) { strip(part, u0, u1, y0, y1, options.solid ?? tint); continue; }
      const a = u0 + pier / 2, b = u1 - pier / 2, lo = y0 + sill, hi = y0 + head;
      strip(part, u0, a, y0, y1, tint);
      strip(part, b, u1, y0, y1, tint);
      strip(part, a, b, y0, lo, tint);
      strip(part, a, b, hi, y1, tint);
      this.pane(part, point, n, along, {
        from: a, to: b, base: lo, head: hi, glass: options.glass, depth: options.depth,
        bars: options.bars, transom: options.transom, bar: options.bar,
      }, options.reveal ?? tint, options.bar ?? tint);
    }
    return this;
  }

  /**
   * A glazed curtain wall: one pane per storey with mullions standing `stick` proud of the glass.
   * Each storey is a rigid module.
   */
  curtain(axis: 'x' | 'z', at: number, out: 1 | -1, from: number, to: number, base: number, top: number, options: {
    columns: number; floors: number; glass: Tint; bar?: Tint; depth?: number; stick?: number; width?: number;
  }) {
    const n: V3 = axis === 'x' ? [0, 0, out] : [out, 0, 0];
    const along: V3 = axis === 'x' ? [1, 0, 0] : [0, 0, 1];
    const point = (u: number, y: number, d = 0): V3 => (axis === 'x' ? [u, y, at - out * d] : [at - out * d, y, u]);
    const { columns, floors } = options;
    const bar = options.bar ?? '#8f9a98', depth = options.depth ?? .8, front = Math.max(0, depth - (options.stick ?? .55)), w = (options.width ?? .4) / 2;
    const storey = (top - base) / floors, bay = (to - from) / columns;
    this.cells += Math.abs(to - from) * (top - base);
    for (let f = 0; f < floors; f++) {
      const part = this.begin();
      const y0 = base + storey * f, y1 = y0 + storey;
      this.face(part, [point(from, y0, depth), point(to, y0, depth), point(to, y1, depth), point(from, y1, depth)], options.glass, n);
      for (let c = 0; c <= columns; c++) {
        const u = from + bay * c, a = Math.max(from, u - w), b = Math.min(to, u + w);
        this.face(part, [point(a, y0, front), point(b, y0, front), point(b, y1, front), point(a, y1, front)], bar, n);
        if (u - w > from) this.face(part, [point(a, y0, front), point(a, y0, depth), point(a, y1, depth), point(a, y1, front)], bar, scale(along, -1));
        if (u + w < to) this.face(part, [point(b, y0, front), point(b, y0, depth), point(b, y1, depth), point(b, y1, front)], bar, along);
      }
      const t = y1 - w * 2;
      this.face(part, [point(from, t, front), point(to, t, front), point(to, y1, front), point(from, y1, front)], bar, n);
      this.face(part, [point(from, y1, front), point(to, y1, front), point(to, y1, depth), point(from, y1, depth)], bar, [0, 1, 0]);
      this.face(part, [point(from, t, front), point(to, t, front), point(to, t, depth), point(from, t, depth)], bar, [0, -1, 0]);
    }
    return this;
  }

  mesh() {
    return { faces: this.parts.flatMap(part => part.faces), voxels: Math.round(this.cells) };
  }

  construction(steps: number) {
    return buildSolidCourses(this.mesh().faces, steps, (material, normal) => shade(material, lit(normal)));
  }
}
