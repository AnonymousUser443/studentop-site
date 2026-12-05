import type { Study } from './catalog';
import { m, VoxelVolume } from './voxels';
export type { Face, Point } from './voxels';

/** Coordinates are in grid cells inside each diorama plot. */
function facade(v: VoxelVolume, at: number, sign: 1 | -1, x0: number, y0: number, columns: number, rows: number,
  pitch: number, yPitch: number, tile: number, trim: number, width = pitch - 2) {
  const face = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) => {
    const a = at + sign * z, b = at + sign * (z + d);
    v.box(x,y,Math.min(a,b),x+w,y+h,Math.max(a,b),color);
  };
  for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
    const x = x0 + col*pitch, y = y0 + row*yPitch, h = yPitch - 2;
    face(x,y,-2,width,h,3,0);
    face(x,y,-3,width,h,1,(col*3+row*17)%19===0 ? m.amber : col%4===1 ? m.glassLight : tile);
    if ((row+col)%4 === 0 && width > 3) face(x+Math.floor(width/2),y,-1,1,h,1,trim);
    face(x-1,y-1,-1,width+2,1,2,trim);
  }
}

function stairs(v: VoxelVolume, x0: number, x1: number, z: number, n: number, material: number, direction = 1) {
  for (let i = 0; i < n; i++) {
    const a = z - i*direction, b = a + (n-i+1)*direction;
    v.box(x0,0,Math.min(a,b),x1,i+1,Math.max(a,b),material);
  }
}

function tree(v: VoxelVolume, x: number, z: number, h: number, leaf: number, tip: number, base = 1) {
  v.box(x-1,base,z-1,x+1,base+h,z+1,m.wood,'wood');
  v.box(x-3,base+h-6,z-2,x+4,base+h-5,z+3,m.bark,'wood');
  v.oval(x,z,4,4,base+h-7,base+h-4,leaf,'crown');
  v.oval(x-1,z,5,4,base+h-5,base+h-1,leaf,'crown');
  v.oval(x+2,z-1,3,3,base+h-4,base+h,tip,'crown');
  v.oval(x-1,z+1,3,3,base+h-1,base+h+2,tip,'crown');
}

function danfeng(v: VoxelVolume) {
  v.box(-36,0,-22,37,1,24,m.paver);
  v.box(-30,1,-16,27,27,15,m.plaster);
  v.box(-33,1,-16,-29,29,16,m.concrete);
  v.box(24,1,-17,31,33,16,m.ivory);
  v.box(-30,27,-16,27,29,15,m.mortar);
  v.box(-31,28,-17,30,30,16,m.ivory);
  v.box(22,31,-17,33,34,16,m.plaster);
  v.box(-23,29,-8,20,30,7,m.stone);
  v.box(-4,30,-6,9,32,3,m.mortar);
  v.box(-28,1,14,24,5,17,m.glassBlue);
  v.box(-28,1,-18,24,5,-15,m.glassBlue);
  for(let x=-27;x<24;x+=4) {
    v.box(x,2,16,x+1,5,17,m.plaster);
    v.box(x,2,-18,x+1,5,-17,m.plaster);
  }
  for (const sign of [-1,1] as const) {
    const at = sign === 1 ? 15 : -16;
    facade(v,at,sign,-28,6,12,5,4,4,m.glassBlue,m.ivory,3);
    facade(v,at,sign,25,7,1,5,4,4,m.glassDark,m.concrete,3);
    for (let row = 4; row < 27; row += 4) {
      const z = Math.min(at,at+sign);
      v.box(-29,row,z,24,row+1,z+1,m.concrete);
    }
  }
  for (let z=-12;z<12;z+=4) for (let y=6;y<26;y+=4) {
    v.box(-33,y,z,-32,y+2,z+3,m.glassDark);
    v.box(30,y,z,31,y+2,z+3,m.glass);
  }
  stairs(v,-9,13,18,3,m.concrete);
  v.box(-8,1,13,12,5,16,m.glassDark);
  v.box(-10,5,14,14,7,19,m.ivory);
  for (let i=0;i<7;i++) tree(v,-27+i*8,21+i%2,12+i%3*2,m.mapleDark,i%2?m.maple:m.copper,1);
}

function gantang(v: VoxelVolume) {
  v.box(-34,0,-24,35,1,26,m.path);
  v.box(-30,1,-17,19,25,14,m.crimson);
  v.box(14,1,-9,31,17,21,m.brick);
  v.box(-32,24,-19,21,27,15,m.terracotta);
  v.box(-29,27,-17,19,28,14,m.crimson);
  v.box(13,17,-10,32,19,22,m.copper);
  v.box(-27,3,11,18,7,15,m.glassDark);
  v.box(-30,10,12,19,16,16,m.brickShade);
  v.box(-28,11,15,17,15,17,m.glassRoof);
  for(let x=-27;x<17;x+=5) {
    v.box(x,11,16,x+1,15,17,m.brick);
    if(x%3!==0) v.box(x+1,11,16,x+4,15,17,m.warm);
  }
  v.box(-31,15,14,21,17,19,m.terracotta);
  v.box(-27,10,16,18,11,19,m.copper);
  for (const sign of [-1,1] as const) {
    facade(v,sign === 1 ? 14 : -17,sign,-27,7,9,4,5,4,m.glassDark,m.copper,3);
    for (let x=-28;x<17;x+=6) {
      const z = sign===1 ? 14 : -18;
      v.box(x,1,z,x+1,10,z+1,m.brickShade);
    }
  }
  facade(v,21,1,17,4,3,3,4,4,m.glass,m.copper,3);
  for (let z=-14;z<=10;z+=4) for (const y of [5,11,20]) {
    v.box(-31,y,z,-28,y+3,z+3,0);
    v.box(-28,y,z,-27,y+3,z+3,y===11?m.amber:m.glassBlue);
    v.box(-31,y-1,z,-29,y,z+3,m.terracotta);
  }
  v.oval(-6,28,33,14,0,1,m.stone);
  v.oval(-6,28,30,12,1,2,m.lake);
  for (let i=0;i<28;i++) {
    const x=-29+i*17%45, z=20+(i*9)%17;
    v.box(x,1,z,x+2+i%5,2,z+1,i%7===0?m.amber:i%3===0?m.ripple:m.water);
  }
  for(const x of [-33,22]) {
    tree(v,x,17,16+Math.abs(x)%4,m.pine,m.olive);
    v.box(x,1,23,x+1,8,24,m.iron); v.box(x-1,8,22,x+2,10,25,m.lamp);
  }
}

function wencui(v: VoxelVolume) {
  v.oval(0,0,35,31,0,1,m.paver);
  v.oval(0,0,32,28,1,3,m.concrete);
  v.oval(0,0,27,23,3,8,m.glassDark);
  v.oval(0,0,28,24,8,12,m.plaster);
  v.oval(0,0,28,24,12,25,m.ivory);
  v.oval(0,0,28,24,25,27,m.plaster);
  v.oval(0,0,26,22,27,28,m.warm);
  v.oval(0,0,21,18,28,31,m.plaster);
  v.oval(0,0,21,18,31,32,m.ivory);
  v.oval(0,0,17,14,32,33,m.concrete);
  for (let i=0;i<44;i++) {
    const a = (i+.5)*Math.PI*2/44;
    const x=Math.round(Math.cos(a)*26), z=Math.round(Math.sin(a)*22);
    const ox=Math.round(Math.cos(a)*28), oz=Math.round(Math.sin(a)*24);
    v.box(Math.min(x,ox),13,Math.min(z,oz),Math.max(x,ox)+1,23,Math.max(z,oz)+1,0);
    v.box(x,13,z,x+1,23,z+1,i%11===0?m.glassLight:m.glassDark);
    const px=Math.round(Math.cos(a+.07)*26), pz=Math.round(Math.sin(a+.07)*22);
    v.box(px,4,pz,px+1,8,pz+1,i%4===0 ? m.iron : m.stone);
  }
  stairs(v,-11,11,27,3,m.ivory);
  v.box(-5,3,22,5,21,25,m.glassDark);
  v.box(-1,5,25,0,19,26,m.iron);
  v.box(-3,22,23,3,27,25,m.plaster);
  v.box(-2,24,24,2,27,26,m.olive);
  v.box(-1,24,25,1,26,27,m.pine);
  v.box(0,25,26,1,27,27,m.warm);
  for(const x of [-32,32]) { v.box(x-1,1,28,x+1,6,30,m.path); v.box(x-1,6,28,x+1,8,30,m.lamp); }
}

function workshop(v: VoxelVolume) {
  v.box(-38,0,-23,38,1,26,m.paver);
  v.box(-34,1,-16,32,36,17,m.steel);
  v.box(-37,1,-16,-33,39,17,m.zinc);
  v.box(30,1,-18,34,37,18,m.concrete);
  v.box(-36,35,-18,34,38,18,m.zinc);
  v.box(-22,38,-8,17,40,6,m.stone);
  v.box(-21,40,-7,16,41,5,m.glassRoof);
  for (const sign of [-1,1] as const) {
    const z = sign===1?17:-16;
    facade(v,z,sign,-30,5,15,7,4,4,m.glassBlue,m.zinc,3);
    for (let x=-32;x<31;x+=8) {
      const line = Math.min(z,z+sign);
      v.box(x,4,line,x+1,35,line+1,m.concrete);
    }
  }
  // The long facade has diagonal framing running through its grid of windows.
  v.box(-16,15,15,2,35,17,m.glassBlue);
  for(let x=-16;x<3;x+=2) v.box(x,15,17,x+1,35,18,m.steel);
  for(let y=16;y<35;y+=3) v.box(-16,y,17,2,y+1,18,m.zinc);
  for(let y=7;y<34;y++) {
    for(const origin of [-31,-16,2,15]) {
      const phase=(y-7)%14, x=origin+(phase < 7 ? phase : 14-phase);
      v.box(x,y,17,x+1,y+1,19,m.glassRoof);
    }
  }
  v.box(10,1,9,25,13,19,0);
  v.box(10,1,8,25,12,9,m.iron);
  v.box(8,1,17,10,13,19,m.glassRoof);
  v.box(25,1,17,27,13,19,m.glassRoof);
  v.box(8,13,17,27,15,21,m.concrete);
  stairs(v,7,28,21,3,m.concrete);
  for(let x=-34;x<35;x+=11) v.box(x,1,22,x+7,2,24,m.hedge);
}

function sports(v: VoxelVolume) {
  v.box(-49,0,-28,49,1,36,m.olive);
  v.box(-42,1,-23,43,2,24,m.paver);
  v.box(-36,2,-20,6,26,14,m.plaster);
  v.box(-37,3,-18,-35,9,13,m.glassBlue);
  v.box(-37,18,-18,-35,24,13,m.glassDark);
  v.box(-36,9,-18,-35,10,13,m.zinc);
  v.box(-35,18,13,6,26,15,m.glassBlue);
  for (let x=-34;x<6;x+=4) {
    v.box(x,18,14,x+1,25,15,m.glassRoof);
    v.box(x,3,14,x+1,17,15,m.concrete);
  }
  for (const x of [-22,-15,0]) v.box(x,3,13,x+2,18,15,m.glassDark);
  for (let z=-17;z<14;z+=3) v.box(-37,18,z,-36,24,z+1,m.glassRoof);
  v.box(5,2,-14,17,29,13,m.steel);
  v.box(5,2,12,17,29,16,m.glassDark);
  for (const x of [6,10,14]) v.box(x,4,15,x+1,29,16,m.glassRoof);
  for (let y=7;y<28;y+=5) v.box(5,y,15,17,y+1,16,m.steel);
  stairs(v,6,16,16,2,m.concrete);
  v.box(17,2,-19,40,20,13,m.ivory);
  for (let x=18;x<40;x+=4) v.box(x,3,13,x+1,18,14,m.concrete);
  v.box(18,17,13,39,19,14,m.zinc);

  // The thin silver eaves extend past the folded, darker soffits.
  const canopy = (start: number, end: number, back: number, top: (t: number) => number, tip: (t: number) => number) => {
    for (let x=start;x<end;x++) {
      const t = (x-start)/(end-start-1), y = top(t), front = tip(t);
      v.box(x,y-1,back,x+1,y+1,front,m.glassRoof);
      v.box(x,y-2,front-1,x+1,y+1,front,m.zinc);
      for (let z=back;z<front-1;z++) {
        const fold = Math.min(4, Math.floor((front-z)/5));
        const rib = (Math.floor((x-start)/3) + Math.floor((z-back)/4)) % 3 === 0;
        v.box(x,y-2-fold,z,x+1,y-1,z+1,rib?m.steel:m.glassDark);
      }
    }
  };
  canopy(-48,8,-24,t=>34-Math.round(6*t),t=>32-Math.round(12*t));
  canopy(3,22,-19,t=>35-Math.round(2*t),t=>22+Math.round(2*t));
  canopy(16,49,-23,t=>23-Math.round(t),t=>19+Math.round(7*t));
}

function motto(v: VoxelVolume) {
  v.box(-34,0,-17,34,1,19,m.paver);
  v.box(-30,1,-9,30,2,11,m.concrete);
  const strokes = [
    [0,26,24,30,26,42,6,56], [32,37,17,17,19,27,41,36], [56,47,47,47,47,32,36,32], [56,62,30,30,10,26,9,60],
    [16,8,48,13,28,12,0,4], [32,37,17,17,19,27,41,36], [0,24,30,26,26,26,18,16], [28,4,0,0,0,0,60,15],
  ];
  for(let x=-28;x<29;x++) {
    const zLow=-4+Math.floor(Math.cos(x*.17)*2);
    const front=4+Math.floor(Math.cos(x*.13)*1.5);
    const high=15+Math.floor(Math.sin(x*.15)*1.1)+Math.floor(Math.cos(x*.35)*1.1);
    v.box(x,2,zLow,x+1,high,front,m.plaster);
    for(let y=3;y<high-1;y++) if ((17*x+y*19)%9===0 || (x+y*7)%14===0) {
      v.box(x,y,front-1,x+1,y+1,front,(x+5*y)%3?m.mortar:m.granite);
    }
    // 德以明理，学以精工
    const layout=x+27-(x>=0 ? 1 : 0);
    if(layout>=0 && layout%7<6 && x!==0) {
      const glyph = strokes[Math.floor(layout/7)];
      for(let row=0;glyph && row<glyph.length;row++) {
        if ((glyph[row] & (1 << (layout%7))) !== 0) v.box(x,12-row,front-1,x+1,13-row,front,m.ink);
      }
    }
  }
  for (const x of [-31,30]) for(const z of [-10,12]) tree(v,x,z,15+Math.abs(x)%5,m.leaf,m.grass);
  for(let x=-21;x<=21;x+=13) {
    v.box(x,1,12,x+2,2,14,m.stone);
    v.box(x,2,12,x+2,3,13,m.steel);
  }
}

function lake(v: VoxelVolume) {
  v.oval(0,0,46,29,0,1,m.olive);
  v.oval(0,0,43,26,1,2,m.ripple);
  v.oval(0,0,40,23,1,2,m.water);
  v.oval(0,0,35,19,1,2,m.lake);
  for(let i=0;i<37;i++){
    const x=(i*17%59)-29,z=(i*11%33)-16;
    v.box(x,1,z,x+2+i%8,2,z+1,x< -7 && i%3===0?m.quartz:i%4===0?m.lily:m.water);
  }
  v.box(0,2,11,42,3,15,m.bark);
  for(let x=1;x<42;x+=2) v.box(x,3,11,x+1,4,15,m.wood);
  for(let x=1;x<42;x+=5) for(const z of [10,15]) v.box(x,2,z,x+1,8,z+1,m.warm);
  for(const z of [10,15]) v.box(1,7,z,42,8,z+1,m.wood);
  for(let i=0;i<12;i++) tree(v,-37+i*6,-26+Math.floor(Math.abs(i-5)*.7),11+i%4*2,m.leaf,i%3?m.grass:m.gold);
  for(const [x0,x1,top] of [[13,29,12],[28,47,15]]) {
    v.box(x0,1,-34,x1,top,-29,m.plaster);
    for(let x=x0+1;x<x1-1;x+=3) for(const y of [4,7,10]) {
      v.box(x,y,-30,x+1,y+1,-28,m.glassBlue);
    }
  }
}

function square(v: VoxelVolume) {
  v.box(-46,0,-34,46,1,35,m.concrete);
  v.box(-45,1,-11,45,2,34,m.plaster);
  for (let x=-42;x<45;x+=6) v.box(x,1,-11,x+1,2,34,m.concrete);
  for (let z=-10;z<34;z+=5) v.box(-45,1,z,45,2,z+1,m.concrete);
  for (const x of [-33,32]) v.box(x,1,-11,x+2,2,34,m.mortar);

  // Glazed entry bays sit between two receding window ribbons.
  v.box(-24,1,-32,24,20,-12,m.plaster);
  v.box(-24,20,-32,24,21,-12,m.ivory);
  v.box(-20,13,-12,20,17,-11,m.glassBlue);
  v.box(-17,2,-13,17,11,-11,m.glassDark);
  for (let x=-19;x<20;x+=4) {
    v.box(x,13,-11,x+1,17,-10,m.concrete);
    if (Math.abs(x) < 17) v.box(x,2,-11,x+1,11,-10,m.steel);
  }
  v.box(-18,6,-12,18,7,-10,m.glassRoof);
  v.box(-19,8,-12,19,9,-8,m.zinc);
  for (let i=0;i<3;i++) v.box(-12,1,-11+i,13,4-i,-10+i,m.concrete);
  for (const sign of [-1,1]) for (let side=21;side<=43;side++) {
    const front = -10-Math.round(((side-21)/23)**2*8);
    const x = sign > 0 ? side : -side-1;
    const roof = side < 31 ? 19 : 15;
    v.box(x,1,-31,x+1,roof,front,m.plaster);
    v.box(x,roof-1,-31,x+1,roof,front+1,m.ivory);
    if (side >= 30 || side === 25) {
      const pane = side % 4 ? m.glassBlue : m.glassRoof;
      v.box(x,4,front-1,x+1,7,front,pane);
      v.box(x,9,front-1,x+1,12,front,pane);
    }
  }

  const z = 15;
  v.box(-14,2,z-5,14,7,z+5,m.ink);
  v.box(-14,6,z-5,14,7,z+5,m.iron);
  v.box(-11,7,z-3,11,8,z+3,m.ink);
  v.box(-2,3,z+4,2,5,z+6,m.iron);
  const metal = (x: number, y: number) => {
    v.box(x,y,z-1,x+1,y+1,z+1,m.ink);
    v.box(x,y,z+1,x+1,y+1,z+2,m.iron);
  };
  const stroke = (points: readonly (readonly [number, number])[]) => {
    for (let i=1;i<points.length;i++) {
      const [ax,ay] = points[i-1], [bx,by] = points[i];
      const length = Math.max(Math.abs(bx-ax),Math.abs(by-ay));
      let previousX = ax, previousY = ay;
      metal(ax,ay);
      for (let j=1;j<=length;j++) {
        const x = Math.round(ax+(bx-ax)*j/length), y = Math.round(ay+(by-ay)*j/length);
        if (x !== previousX && y !== previousY) metal(previousX,y);
        metal(x,y);
        previousX=x; previousY=y;
      }
    }
  };
  stroke([[-10,8],[-8,8],[-7,9],[-6,15],[-5,20],[-4,23],[-3,24],[-1,24],[0,25],[-1,26],[-4,27],[-5,28],[-5,38]]);
  stroke([[10,8],[8,8],[7,9],[6,14],[5,19],[4,25],[3,27],[1,28],[2,30],[4,31],[5,32],[5,36]]);
  stroke([[-6,8],[-5,12],[-4,17],[-3,21],[-1,23],[1,23],[3,21],[4,16],[5,11],[6,8]]);
  stroke([[-3,34],[-2,30],[-1,28],[0,27],[1,27],[2,28],[3,30],[3,42]]);
  stroke([[-3,34],[-2,32],[0,31],[2,32],[3,34]]);
}

function field(v: VoxelVolume) {
  v.oval(0,0,43,28,0,1,m.mortar);
  v.oval(0,0,41,26,1,2,m.terracotta);
  for (let i=0;i<4;i++) {
    v.oval(0,0,40-i*2,25-i*2,2,3,m.warm);
    v.oval(0,0,39-i*2,24-i*2,2,3,m.terracotta);
  }
  v.oval(0,0,32,17,2,3,m.field);
  for(let x=-26;x<27;x+=7) v.box(x,2,-12,x+3,3,12,m.grass);
  for(const z of [-12,12]) v.box(-25,2,z,26,3,z+1,m.paint);
  for(const x of [-25,0,25]) v.box(x,2,-12,x+1,3,13,m.paint);
  v.oval(0,0,5,5,2,3,m.paint);
  v.oval(0,0,4,4,2,3,m.grass);
  for(let i=0;i<6;i++) v.box(-29,1,-30-i,29,2+i,-28-i,m.ivory);
  for(let x=-29;x<=29;x+=7) v.box(x,1,-35,x+1,17,-34,m.steel);
  for(let tier=0;tier<5;tier++) v.box(-30,14+tier,-36+tier,30,15+tier,-33+tier,m.plaster);
  for (const x of [-46,31]) {
    v.box(x,1,-41,x+14,14,-27,m.brick);
    v.box(x,1,-38,x+3,17,-27,m.plaster);
    v.box(x,14,-42,x+15,15,-26,m.plaster);
    facade(v,-27,1,x+4,4,2,2,4,4,m.glassBlue,m.ivory,3);
  }
  for(const x of [-34,34]) for(const z of [-24,19]){
    v.box(x,1,z,x+1,16,z+1,m.iron);
    v.box(x-2,15,z-1,x+3,17,z+2,m.glassRoof);
  }
}

function ginkgo(v: VoxelVolume) {
  v.box(-36,0,-21,36,1,21,m.olive);
  v.box(-35,1,-6,35,2,6,m.path);
  for(let x=-33;x<=33;x+=7) for(const z of [-15,-9,10,17]) {
    tree(v,x+(z<0?1:0),z,13+Math.abs(x+z)%7,m.gold+(Math.abs(x+z)%2),x%3?m.yellow:m.warm);
  }
  for (let i=0;i<63;i++) {
    const x=(i*37%69)-34,z=(i*19%37)-18;
    if(Math.abs(z)>5) v.box(x,1,z,x+1,2,z+1,i%2?m.rust:m.gold);
  }
  for(const x of [-21,11]) {
    v.box(x,1,-8,x+7,3,-6,m.bark); v.box(x,3,-9,x+7,4,-6,m.warm);
    v.box(x,3,-9,x+7,6,-8,m.wood);
  }
}

const models: Partial<Record<Study, (v: VoxelVolume) => void>> = {
  lake, danfeng, gantang, wencui, workshop, sports, motto, square, field, ginkgo,
  museum: v => {
    v.box(-31,0,-18,31,2,20,m.paver);
    v.box(-29,2,-17,29,28,17,m.concrete);
    v.box(-23,4,14,23,25,18,m.glassDark);
    for(let x=-24;x<=24;x+=6) v.box(x,3,17,x+2,26,20,m.ivory);
    v.box(-30,26,-18,30,29,20,m.glassRoof); stairs(v,-24,24,21,4,m.ivory);
  },
  library: v => {
    v.box(-36,0,-23,36,2,24,m.paver);
    for (const x of [-32,14]) {
      v.box(x,2,-18,x+18,37,17,m.stone);
      facade(v,17,1,x+2,5,4,7,4,4,m.glassBlue,m.zinc,2);
    }
    v.box(-14,2,-16,14,26,11,m.glassDark);
    v.box(-14,12,-8,14,13,17,m.warm);
    facade(v,11,1,-12,5,6,5,4,4,m.glass,m.steel,3);
    stairs(v,-13,13,19,4,m.concrete);
  },
};

export function makeStudy(kind: Study, assemblySteps = 0) {
  const volume = new VoxelVolume();
  const build = models[kind] ?? ((v: VoxelVolume) => {
    v.oval(0,0,16,12,0,3,m.paver);
    for(let y=3;y<20;y++) {
      const r=Math.max(1,Math.min(y-2,20-y));
      v.box(-r,y,-r,r+1,y+1,r+1,y%2?m.gold:m.warm);
    }
  });
  build(volume);
  return { ...volume.mesh(), pieces: assemblySteps ? volume.construction(assemblySteps) : [] };
}
