import gsap from 'gsap';
import cover from './assets/art/cover.webp';
import route from './assets/art/route.webp';
import night from './assets/art/night.webp';
import curtain from './assets/art/curtain-lake.webp';
import { STAGE_HEIGHT, STAGE_WIDTH, type Slide } from './deck';

type Point = [number, number];
type Motion = 'unroll' | 'trace' | 'hinge' | 'iris' | 'sweep';
type Cue = { hinge: Point; rig: Motion };

// The hinge coordinates are authored in the 1920 × 1080 stage space.
const chapterCues: Record<Slide['layout'], Cue> = {
  cover: { hinge: [1435, 527], rig: 'unroll' },
  editorial: { hinge: [1720, 795], rig: 'hinge' },
  journey: { hinge: [1655, 659], rig: 'trace' },
  geo: { hinge: [698, 720], rig: 'hinge' },
  architecture: { hinge: [1631, 798], rig: 'trace' },
  studio: { hinge: [803, 850], rig: 'unroll' },
  aesthetics: { hinge: [1640, 781], rig: 'hinge' },
  hud: { hinge: [1744, 786], rig: 'iris' },
  culture: { hinge: [1174, 819], rig: 'iris' },
  finale: { hinge: [547, 756], rig: 'hinge' },
  human: { hinge: [1647, 721], rig: 'unroll' },
  sandbox: { hinge: [675, 834], rig: 'unroll' },
  refinement: { hinge: [1199, 829], rig: 'trace' },
  quality: { hinge: [1711, 785], rig: 'trace' },
  delivery: { hinge: [1705, 430], rig: 'sweep' },
  closing: { hinge: [1409, 576], rig: 'iris' },
  curtain: { hinge: [960, 525], rig: 'hinge' },
};

const cutCues: Partial<Record<string, Cue>> = {
  'overview-lake': { hinge: [1458, 718], rig: 'unroll' },
  'journey-discover': { hinge: [1601, 744], rig: 'trace' },
  'journey-collect': { hinge: [1748, 665], rig: 'iris' },
  'geo-calibration': { hinge: [783, 761], rig: 'trace' },
  'architecture-release': { hinge: [1718, 775], rig: 'sweep' },
  'studio-sync': { hinge: [711, 834], rig: 'hinge' },
  'aesthetics-palette': { hinge: [1672, 774], rig: 'trace' },
  'hud-drawer': { hinge: [1197, 798], rig: 'unroll' },
  'culture-paper': { hinge: [1210, 844], rig: 'unroll' },
  'culture-seal': { hinge: [1740, 810], rig: 'iris' },
  'refinement-git': { hinge: [1695, 832], rig: 'unroll' },
  'quality-tests': { hinge: [1730, 657], rig: 'sweep' },
  'delivery-rollback': { hinge: [1571, 476], rig: 'trace' },
};

export function stageDirection(slide: Slide): Cue {
  return cutCues[slide.id] ?? chapterCues[slide.layout];
}

const clipShapes: Record<Motion, (p: number, origin: Point, backwards: boolean) => string> = {
  unroll: (p, _, back) => `inset(0 ${back ? 0 : 100 * (1 - p)}% 0 ${back ? 100 * (1 - p) : 0}%)`,
  trace: (p, _, back) => {
    const x = p * 127;
    const a = back ? 100 - x : x;
    const b = back ? 100 - x + 27 : x - 27;
    const edge = back ? 100 : 0;
    return `polygon(${edge}% 0, ${a}% 0, ${b}% 100%, ${edge}% 100%)`;
  },
  hinge: (p) => `inset(${(1 - p) * 49}% 0 ${(1 - p) * 51}% 0)`,
  iris: (p, [x, y]) => {
    const farX = Math.max(x, STAGE_WIDTH - x);
    const farY = Math.max(y, STAGE_HEIGHT - y);
    return `circle(${p * (Math.hypot(farX, farY) + 1)}px at ${x}px ${y}px)`;
  },
  sweep: (p, _, back) => `inset(${back ? (1 - p) * 100 : 0}% 0 ${back ? 0 : (1 - p) * 100}% 0)`,
};

export function slideSurface(layout: Slide['layout']) {
  if (layout === 'curtain') return `linear-gradient(180deg,#10241b58,transparent 50%,#111b178c 100%), url("${curtain}")`;
  if (layout === 'cover' || layout === 'closing') return `linear-gradient(90deg,#12251cd9,#162d237e 41%,#101e1815 76%), url("${layout === 'cover' ? cover : night}")`;
  if (layout === 'delivery') return `linear-gradient(#152e24e0,#152e24aa), url("${route}")`;
  if (layout === 'quality') return 'radial-gradient(ellipse at 75% 75%,#2e5141,#16382e 51%,#0f2923)';
  return ['aesthetics','hud','culture','finale'].includes(layout)
    ? 'radial-gradient(ellipse at 80% 32%,#304635,#172f26 57%,#11251e)'
    : 'radial-gradient(ellipse at 69% 28%,#fbf1d8,#e9dcb8)';
}

export function revealSheet(timeline: gsap.core.Timeline, sheet: HTMLElement, rig: Motion, origin: Point, backwards: boolean) {
  const cursor = { position: 0 };
  sheet.style.clipPath = clipShapes[rig](0, origin, backwards);
  timeline.to(cursor, {
    position: 1, duration: .73, ease: rig === 'hinge' ? 'power3.inOut' : 'power2.inOut',
    onUpdate: () => { sheet.style.clipPath = clipShapes[rig](cursor.position, origin, backwards); },
  }, .14);
}
