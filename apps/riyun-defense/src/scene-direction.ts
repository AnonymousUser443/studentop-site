import gsap from 'gsap';
import './scene-direction.css';

type Point = { x: number; y: number };
type Edge = 'left' | 'right' | 'top' | 'bottom';
const closed: Record<Edge, string> = {
  left: 'inset(0 100% 0 0)',
  right: 'inset(0 0 0 100%)',
  top: 'inset(0 0 100% 0)',
  bottom: 'inset(100% 0 0 0)',
};

function stagePoint(root: HTMLElement, element: Element, x: number, y: number): Point {
  const stage = root.getBoundingClientRect();
  const bounds = element.getBoundingClientRect();
  const scale = stage.width / root.offsetWidth || 1;
  return {
    x: (bounds.left - stage.left + bounds.width * x) / scale,
    y: (bounds.top - stage.top + bounds.height * y) / scale,
  };
}

function performance(root: HTMLElement) {
  const timeline = gsap.timeline();
  const extras: HTMLElement[] = [];
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];

  function cueTween(nodes: HTMLElement | HTMLElement[], from: gsap.TweenVars, to: gsap.TweenVars, at: number) {
    if (Array.isArray(nodes) && !nodes.length) return;
    // Apply the starting frame before the outer wipe can expose this region.
    gsap.set(nodes, from);
    timeline.to(nodes, to, at);
  }

  function open(nodes: HTMLElement[], at: number, edge: Edge, duration = .36, gap = 0, travel = 15) {
    if (!nodes.length) return;
    const x = edge === 'left' ? -travel : edge === 'right' ? travel : 0;
    const y = edge === 'top' ? -travel : edge === 'bottom' ? travel : 0;
    cueTween(nodes, { clipPath: closed[edge], ...(travel ? { x, y } : {}) },
      { clipPath: 'inset(-12% -12% -12% -12%)', ...(travel ? { x: 0, y: 0 } : {}), duration, stagger: gap, ease: 'power2.out' }, at);
    timeline.set(nodes, { clearProps: 'clipPath' }, at + duration + gap * (nodes.length - 1));
  }

  function marker(className: string, position: Point) {
    const element = document.createElement('i');
    element.className = `scene-gesture ${className}`;
    element.style.left = `${position.x}px`;
    element.style.top = `${position.y}px`;
    element.setAttribute('aria-hidden', 'true');
    root.append(element);
    extras.push(element);
    return element;
  }

  function line(from: Point, to: Point, at: number, duration = .4, retreat = false) {
    const ray = marker('scene-ray', from);
    const x = to.x - from.x;
    const y = to.y - from.y;
    ray.style.width = `${Math.hypot(x, y)}px`;
    const rotation = Math.atan2(y, x) * 180 / Math.PI;
    timeline.set(ray, { visibility: 'visible' }, at);
    cueTween(ray, { scaleX: 0, rotation }, { scaleX: 1, duration, ease: 'power2.inOut' }, at);
    if (retreat) {
      timeline.to(ray, { clipPath: 'inset(0% 0% 0% 100%)', duration: .29, ease: 'power1.in' }, at + duration + .26);
    }
  }

  function ring(element: Element, x: number, y: number, at: number, reverse = false) {
    const halo = marker('scene-halo', stagePoint(root, element, x, y));
    timeline.set(halo, { visibility: 'visible' }, at);
    cueTween(halo,
      { scale: reverse ? 2.5 : .45, clipPath: 'circle(0%)' },
      { scale: 1, clipPath: 'circle(75%)', duration: .33, ease: 'power3.out' }, at);
    timeline.to(halo, { scale: 1.48, clipPath: 'circle(0%)', duration: .42, ease: 'power2.in' }, at + .47);
  }

  function trace(items: HTMLElement[], at: number, interval: number, x = .1, y = 0, retreat = false) {
    for (let index = 1; index < items.length; index++) {
      line(stagePoint(root, items[index - 1], x, y), stagePoint(root, items[index], x, y),
        at + (index - 1) * interval, interval, retreat);
    }
  }

  return { root, timeline, extras, all, open, cueTween, marker, line, ring, trace };
}

type Scene = ReturnType<typeof performance>;
type Direction = (scene: Scene) => void;

const directions: Record<string, Direction> = {
  overview({ all, open, cueTween }) {
    // The dusk folio arrives with the page. Three travel notes follow it.
    const notes = all('.intro-trail li');
    open(notes, .67, 'left', .42, .2, 40);
    cueTween(all('.intro-trail li b'), { y: 7 }, { y: 0, duration: .36, stagger: .2, ease: 'power3.out' }, .74);
  },
  'overview-lake'({ all, open, ring }) {
    const photo = all('.campus-folio')[0];
    if (photo) ring(photo, .50, .54, .98, true);
    open(all('.intro-trail li'), 1.08, 'right', .37, .14, 19);
  },
  journey({ all, trace, open }) {
    const route = all('.journey-steps li');
    trace(route, .62, .16, .5, 1.35, true);
    open(route, .60, 'left', .30, .16, 18);
    open(all('.journey-text'), 1.17, 'top', .36);
  },
  'journey-discover'({ all, open, ring }) {
    open(all('.journey-text'), 1.01, 'bottom', .47, 0, 22);
    const discovery = all('.journey-steps li:nth-child(2)')[0];
    if (discovery) ring(discovery, .5, 1.32, .93);
  },
  'journey-collect'({ all, open, ring, line, root }) {
    const arrival = all('.journey-steps li:nth-child(3)')[0];
    const collection = all('.journey-steps li:nth-child(4)')[0];
    if (arrival && collection) {
      line(stagePoint(root, arrival, .5, 1.34), stagePoint(root, collection, .5, 1.34), .65, .38, true);
      ring(collection, .5, 1.34, 1.03);
    }
    open(all('.journey-text'), 1.07, 'left', .4);
  },
  geo({ all, open, line, root, ring }) {
    const photo = all('.geo-photo .frame-window')[0];
    const map = all('.geo-map .frame-window')[0];
    if (photo && map) {
      const shore = stagePoint(root, photo, 1, .51);
      const folio = stagePoint(root, map, 0, .77);
      line(shore, folio, .88, .47, true);
      ring(map, .04, .77, 1.28);
    }
    open(all('.geo-flow li'), 1.01, 'left', .34, .16);
  },
  'geo-calibration'({ all, open, trace, ring }) {
    const steps = all('.geo-flow li');
    trace(steps, .79, .24, 0, 0, true);
    open(steps, .67, 'top', .37, .24);
    if (steps[3]) ring(steps[3], .005, 0, 1.52, true);
  },
  architecture({ all, open, root, line }) {
    const ports = all('.architecture-port');
    const paths = all('.architecture-path');
    const storage = all('.architecture-foundation');
    ports.forEach((port, i) => {
      if (!storage[i]) return;
      line(stagePoint(root, port, .040, 1), stagePoint(root, storage[i], .040, 0), .91 + i * .12, .34, true);
    });
    open(ports, .65, 'top', .39, .13, 32);
    open(paths, .99, 'top', .41, .13);
    open(storage, 1.14, 'top', .40, .13, 19);
  },
  'architecture-release'({ all, open, root, line }) {
    const player = all('.architecture-port:first-child')[0];
    const published = all('.architecture-foundation:last-child')[0];
    if (player && published) {
      const from = stagePoint(root, published, 0, .76);
      const inside = stagePoint(root, player, 1, .76);
      const anchor = (from.x + inside.x) / 2;
      line(from, { x: anchor, y: from.y }, 1.43, .16, true);
      line({ x: anchor, y: from.y }, { x: anchor, y: inside.y }, 1.59, .29, true);
      line({ x: anchor, y: inside.y }, inside, 1.88, .16, true);
    }
    open(all('.architecture-port'), .59, 'top', .32, .11);
    open(all('.architecture-path'), .83, 'left', .33, .09);
    open(all('.architecture-foundation'), .98, 'left', .41, .14);
  },
  studio({ all, open, cueTween }) {
    const entries = all('.studio-flow li');
    open(entries, .73, 'left', .39, .23, 34);
    cueTween(all('.studio-flow li span'), { clipPath: closed.left }, { clipPath: 'inset(0)', duration: .36, stagger: .23, ease: 'power1.out' }, .91);
  },
  'studio-sync'({ all, open, ring }) {
    open(all('.studio-flow li'), .55, 'bottom', .35, .11, 17);
    const launch = all('.studio-replay .finale-play')[0];
    if (launch) {
      open([launch], .94, 'top', .32, 0, 0);
      ring(launch, .5, .5, 1.25, true);
    }
  },
  aesthetics({ all, open }) {
    open(all('.aesthetics-palette li'), .83, 'left', .34, .16, 26);
  },
  'aesthetics-palette'({ all, open, cueTween }) {
    const pigments = all('.aesthetics-palette li');
    open(pigments, .65, 'left', .31, .16, 17);
    cueTween(all('.aesthetics-palette i'),
      { scaleX: .18, transformOrigin: 'left center' },
      { scaleX: 1, duration: .40, stagger: .16, ease: 'power3.out' }, .72);
  },
  hud({ all, open }) {
    open(all('.hud-meaning div'), .74, 'right', .38, .20, 28);
    open(all('.hud-checkin figcaption'), 1.26, 'left', .42);
  },
  'hud-drawer'({ all, open, line, ring, root }) {
    const screenshot = all('.hud-shot .frame-window')[0];
    const notes = all('.hud-meaning div');
    if (screenshot && notes.length) {
      const edge = stagePoint(root, screenshot, 1, .34);
      line(edge, stagePoint(root, notes[0], 0, .5), .82, .32, true);
      ring(screenshot, .67, .40, 1.05, true);
    }
    open(notes, .94, 'left', .37, .17);
  },
  culture({ all, open }) {
    open(all('.culture-objects button'), .72, 'left', .33, .155, 22);
  },
  'culture-paper'({ all, open, cueTween }) {
    const rules = all('.culture-objects button');
    open(rules, .64, 'top', .30, .12);
    // The visible paper image is already the settled output of the real UI.
    // Shift the foreground label as the image opening finishes, not the evidence.
    cueTween(all('.culture-shot figcaption span'), { x: 20, clipPath: closed.right },
      { x: 0, clipPath: 'inset(0)', duration: .43, ease: 'power3.out' }, 1.02);
  },
  'culture-seal'({ all, open, root, marker, timeline, cueTween }) {
    const evidence = all('.culture-shot .frame-window')[0];
    if (evidence) {
      const edge = stagePoint(root, evidence, .82, .79);
      const stamp = marker('scene-impression', edge);
      timeline.set(stamp, { visibility: 'visible' }, .72);
      cueTween(stamp, { scale: 1.45, rotation: -7, clipPath: 'circle(0%)' },
        { scale: .96, rotation: -7, clipPath: 'circle(75%)', duration: .43, ease: 'power4.in' }, .72);
      timeline.to(stamp, { scale: 1.25, clipPath: 'circle(0%)', duration: .26, ease: 'power2.out' }, 1.15);
    }
    open(all('.culture-objects button'), .62, 'left', .30, .15);
    open(all('.culture-shot figcaption span'), 1.08, 'top', .40);
  },
  finale({ all, open, cueTween }) {
    const trigger = all('.finale-screen .finale-play');
    open(trigger, .98, 'bottom', .35, 0, 0);
    cueTween(all('.finale-shortcut'), { clipPath: closed.right },
      { clipPath: 'inset(0)', duration: .36, ease: 'power2.out' }, 1.30);
  },
  'human-intent'({ all, open, trace, root, line }) {
    const phases = all('.creation-flow li');
    trace(phases, .74, .21, .007, -.29, true);
    const start = phases[0];
    const end = phases.at(-1);
    if (start && end) {
      const last = stagePoint(root, end, .48, 1.01);
      const first = stagePoint(root, start, .18, 1.01);
      const returnY = Math.max(last.y, first.y) + 67;
      line(last, { x: last.x, y: returnY }, 1.40, .20, true);
      line({ x: last.x, y: returnY }, { x: first.x, y: returnY }, 1.60, .51, true);
      line({ x: first.x, y: returnY }, first, 2.11, .20, true);
    }
    open(phases, .65, 'top', .40, .21, 20);
  },
  development({ all, open, cueTween }) {
    open(all('.sandbox-detail'), .78, 'top', .35);
    open(all('.sandbox-steps li'), .89, 'left', .28, .11);
    cueTween(all('.sandbox-viewport'), { clipPath: 'ellipse(0% 0% at 48% 66%)' },
      { clipPath: 'ellipse(110% 110% at 48% 66%)', duration: .71, ease: 'power3.out' }, .47);
  },
  refinement({ all, open, root, line, cueTween }) {
    const seam = all('.paper-seam')[0];
    if (seam) {
      line(stagePoint(root, seam, .5, 0), stagePoint(root, seam, .5, 1), .81, .49, true);
      cueTween(all('.paper-seam span'), { scale: .6 }, { scale: 1, duration: .33, ease: 'back.out(1.5)' }, 1.10);
    }
    open(all('.refinement-decisions li'), .95, 'left', .38, .18);
  },
  delivery({ all, open, trace }) {
    const checkpoints = all('.delivery-flow li');
    trace(checkpoints, .62, .22, .08, 0, true);
    open(checkpoints, .56, 'top', .39, .22, 22);
    open(all('.delivery-server'), 1.34, 'bottom', .40, 0, 19);
  },
  'delivery-rollback'({ all, open, trace, ring }) {
    const checkpoints = all('.delivery-flow li');
    const rollback = [...checkpoints].reverse();
    open(checkpoints, .60, 'top', .31, .1, 10);
    if (rollback[0]) ring(rollback[0], .08, 0, .99, true);
    trace(rollback, 1.08, .18, .08, 0, true);
    open(all('.delivery-server'), 1.55, 'left', .39);
  },
};

export type ScenePerformance = { pause: () => void; resume: () => void; dispose: () => void };

export function performScene(root: HTMLElement, sceneId: string): ScenePerformance {
  const direction = directions[sceneId];

  let scene: Scene | undefined;
  const context = gsap.context(() => {
    scene = performance(root);
    direction?.(scene);
  }, root);
  return {
    pause: () => { scene?.timeline.pause(); },
    resume: () => { scene?.timeline.resume(); },
    dispose: () => {
      context.revert();
      scene?.extras.forEach((item) => item.remove());
    },
  };
}
