export type Point = readonly [x: number, y: number, z: number];
export type Face = { points: Point[]; color: string; normal?: Point };

const unit = .12;
const width = 100, height = 47, depth = 87;
const palette = [
  '#d7ceb1','#e8dfc5','#b7b39e','#9b9a88','#626d65','#32463e',
  '#517473','#6f9690','#395b62','#27434e','#c69a60','#e3be7b',
  '#c1ae83','#a5875c','#7d674a','#865342','#aa6650','#8f4035',
  '#ac5544','#c27558','#6a3530','#9a8e71','#576851','#6a7650',
  '#968c4b','#c3a74c','#d7b759','#9a6541','#a08455','#567056',
  '#78916a','#476c59','#365b54','#5a887e','#6f9e8b','#9ab19a',
  '#e9e2cd','#3a3730','#eac98b','#90704f','#b57046','#d69a53',
  '#718581','#929f91','#afbcb3','#b68a63','#8c4a35','#577358',
] as const;

export const m = {
  plaster: 1, ivory: 2, concrete: 3, mortar: 4, stone: 5, iron: 6,
  glass: 7, glassLight: 8, glassBlue: 9, glassDark: 10, amber: 11, lamp: 12,
  paver: 13, sand: 14, bark: 15, clay: 16, brick: 17, crimson: 18,
  terracotta: 19, copper: 20, brickShade: 21, granite: 22, hedge: 23, olive: 24,
  moss: 25, gold: 26, yellow: 27, rust: 28, path: 29, leaf: 30,
  grass: 31, pine: 32, lake: 33, water: 34, ripple: 35, lily: 36,
  paint: 37, ink: 38, warm: 39, wood: 40, mapleDark: 41, maple: 42,
  steel: 43, zinc: 44, glassRoof: 45, quartz: 46, redwood: 47, field: 48,
} as const;

function shade(hex: string, level: number) {
  const channel = (start: number) => Math.round(parseInt(hex.slice(start, start + 2), 16) * level).toString(16).padStart(2, '0');
  return '#' + channel(1) + channel(3) + channel(5);
}
const sun = [[.84, 1.01], [.73, 1.05], [.79, .98]];
const colors = palette.map(color => sun.map(axis => axis.map(light => shade(color, Math.min(light, 1)))));

/** A cell has one material. Air cells expose adjacent surfaces at real depth. */
export class VoxelVolume {
  private cells = new Uint8Array(width * height * depth);
  private min = [width, height, depth];
  private max = [0, 0, 0];
  private filled = 0;

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number) {
    x0 += width / 2; x1 += width / 2; z0 += (depth - 1) / 2; z1 += (depth - 1) / 2;
    if (x0 < 0 || y0 < 0 || z0 < 0 || x1 > width || y1 > height || z1 > depth) throw new RangeError('Voxel detail exceeds its plot');
    if (x0 >= x1 || y0 >= y1 || z0 >= z1) return;
    const starts = [x0, y0, z0], ends = [x1, y1, z1];
    for (let axis = 0; axis < 3; axis++) {
      this.min[axis] = Math.min(this.min[axis], starts[axis]);
      this.max[axis] = Math.max(this.max[axis], ends[axis]);
    }
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) {
      let index = (z * height + y) * width + x0;
      for (let x = x0; x < x1; x++, index++) {
        if (color && !this.cells[index]) this.filled++;
        if (!color && this.cells[index]) this.filled--;
        this.cells[index] = color;
      }
    }
  }

  oval(cx: number, cz: number, rx: number, rz: number, base: number, top: number, color: number) {
    for (let z = cz - rz; z < cz + rz; z++) {
      const span = Math.floor(Math.sqrt(1 - ((z + .5 - cz) / rz) ** 2) * rx + .5);
      this.box(cx - span, base, z, cx + span, top, z + 1, color);
    }
  }

  mesh() {
    const faces: Face[] = [], dimensions = [width, height, depth];
    const local = (p: number[]): Point => [(p[0] - width/2)*unit, p[1]*unit, (p[2] - (depth-1)/2)*unit];
    const cells = this.cells;
    const read = (p: number[]) => cells[(p[2]*height + p[1])*width + p[0]];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const span = this.max[u] - this.min[u], rows = this.max[v] - this.min[v];
      if (span <= 0 || rows <= 0) continue;
      const mask = new Int8Array(span * rows);
      const point = [0, 0, 0], next = [0, 0, 0];
      for (let slice = this.min[axis] - 1; slice < this.max[axis]; slice++) {
        point[axis] = slice; next[axis] = slice + 1;
        for (let j = 0; j < rows; j++) {
          point[v] = next[v] = this.min[v] + j;
          for (let i = 0; i < span; i++) {
            point[u] = next[u] = this.min[u] + i;
            const a = slice >= 0 ? read(point) : 0, b = slice+1 < dimensions[axis] ? read(next) : 0;
            mask[j*span+i] = a && !b ? a : !a && b ? -b : 0;
          }
        }
        for (let j = 0; j < rows; j++) for (let i = 0; i < span; i++) {
          const cell = mask[j*span+i];
          if (!cell) continue;
          let w = 1, h = 1;
          while (i+w < span && mask[j*span+i+w] === cell) w++;
          outer: while (j+h < rows) {
            for (let k = 0; k < w; k++) if (mask[(j+h)*span+i+k] !== cell) break outer;
            h++;
          }
          for (let row = j; row < j+h; row++) mask.fill(0, row*span+i, row*span+i+w);
          const corner = (dx: number, dy: number) => {
            const p = [0, 0, 0];
            p[axis] = slice+1; p[u] = this.min[u]+i+dx; p[v] = this.min[v]+j+dy;
            return local(p);
          };
          const normal: [number, number, number] = [0,0,0];
          normal[axis] = Math.sign(cell);
          const quad = [corner(0,0), corner(w,0), corner(w,h), corner(0,h)];
          faces.push({ points: cell > 0 ? quad : quad.reverse(), normal, color: colors[Math.abs(cell)-1][axis][cell > 0 ? 1 : 0] });
        }
      }
    }
    return { faces, voxels: this.filled };
  }
}
