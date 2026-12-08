import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, RefObject } from 'react';
import gsap from 'gsap';
import cover from './assets/art/cover.webp';
import campus from './assets/evidence/campus.webp';
import guide from './assets/zhiye/half-guide.webp';
import farewell from './assets/zhiye/farewell-half.webp';
import { slides, STAGE_HEIGHT, STAGE_WIDTH } from './deck';
import type { DeckPosition } from './deck';
import { DevelopmentSandbox, SandboxSteps } from './DevelopmentSandbox';
import { Exhibit } from './Exhibits';
import { PaperCasebook } from './PaperCasebook';
import { Actor, StageAct } from './StageActs';
import { QualityPerformance } from './QualityPerformance';
import { revealSheet, slideSurface, stageDirection } from './choreography';
import { performScene } from './scene-direction';
import type { ScenePerformance } from './scene-direction';
import './choreography.css';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

type OnStage = { current: DeckPosition; departing: DeckPosition | null };

const mediaBridges: Partial<Record<string, [string, string]>> = {
  'journey:journey': ['[data-frame="journey-window"]', '[data-frame="journey-window"]'],
  'geo:geo': ['.geo-map', '.geo-map'],
  'studio:studio': ['.studio-shot', '.studio-shot'],
  'aesthetics:hud': ['[data-frame="jade-world"]', '.hud-shot'],
  'aesthetics:aesthetics': ['[data-frame="jade-world"]', '[data-frame="jade-world"]'],
  'hud:hud': ['.hud-shot', '.hud-shot'],
  'culture:culture': ['.culture-shot', '.culture-shot'],
};

function subscribeToMotionPreference(onChange: () => void) {
  motionPreference.addEventListener('change', onChange);
  return () => motionPreference.removeEventListener('change', onChange);
}

function frameWithin(stage: DOMRect, node: Element) {
  const bounds = node.getBoundingClientRect();
  const zoom = stage.width / STAGE_WIDTH;
  return { x: (bounds.x - stage.x) / zoom, y: (bounds.y - stage.y) / zoom, width: bounds.width / zoom, height: bounds.height / zoom };
}

function panelImage(section: HTMLElement, selector: string) {
  const frame = section.querySelector<HTMLElement>(selector);
  const media = frame?.querySelector<HTMLImageElement | HTMLVideoElement>('[data-frame-media] :is(img, video)');
  if (!frame || !media) return null;
  const src = media instanceof HTMLImageElement
    ? (media.complete && media.naturalWidth ? media.currentSrc : '')
    : (media.currentTime === 0 ? media.poster : '');
  const { objectFit, objectPosition } = getComputedStyle(media);
  const frameTransform = new DOMMatrixReadOnly(getComputedStyle(frame).transform);
  if (!src || frameTransform.b || frameTransform.c || !media.clientWidth || !media.clientHeight) return null;
  return { frame, media, src, objectFit, objectPosition };
}

function sendCyclistAcross(stage: HTMLElement, outgoing: HTMLElement, timeline: gsap.core.Timeline) {
  const bike = outgoing.querySelector<HTMLImageElement>('.stage-actor--bike');
  if (!bike?.complete || !bike.naturalWidth) return;
  const pose = getComputedStyle(bike);
  if (Number(pose.opacity) < .01) return;

  // Lift the visible pose above the two page masks while keeping its exact entrance frame.
  const rider = bike.cloneNode() as HTMLImageElement;
  rider.alt = '';
  rider.dataset.bikeCrossing = '';
  Object.assign(rider.style, {
    left: `${bike.offsetLeft}px`,
    top: `${bike.offsetTop}px`,
    right: 'auto',
    bottom: 'auto',
    zIndex: '3',
    opacity: pose.opacity,
    transform: pose.transform,
  });
  stage.append(rider);
  bike.dataset.bikeDeparture = '';
  const poseX = new DOMMatrixReadOnly(pose.transform).m41;
  const distance = bike.offsetLeft + poseX + bike.offsetWidth + 45;
  timeline.to(rider, { x: `-=${distance}`, duration: 1.08, ease: 'power1.in' }, 0);
  return () => {
    rider.remove();
    delete bike.dataset.bikeDeparture;
  };
}

export function Stage({ index, cue = 0, preview = false, paused = false, onCue, videoRef }: {
  index: number;
  cue?: number;
  preview?: boolean;
  paused?: boolean;
  onCue?: (cue: number) => void;
  videoRef?: RefObject<HTMLVideoElement | null>;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const seam = useRef<HTMLDivElement>(null);
  const performances = useRef(new Map<number, ScenePerformance>());
  const previewId = useId();
  const [scale, setScale] = useState(1);
  const [sandboxPrepared, setSandboxPrepared] = useState(false);
  const reduceMotion = useSyncExternalStore(subscribeToMotionPreference, () => motionPreference.matches);
  const animate = !preview && !reduceMotion;
  const [onStage, setOnStage] = useState<OnStage>(() => ({ current: { index, cue }, departing: null }));
  const { current, departing } = onStage;
  const slide = slides[current.index];
  const progressIndex = departing?.index ?? current.index;

  // Keep the last visible page and its cue mounted until the new surface completely
  // covers it. If the clicker advances again, pick up the newest request at that seam.
  if (current.index !== index && (!departing || !animate)) {
    setOnStage({
      current: { index, cue },
      departing: animate && Math.abs(index - current.index) === 1 ? current : null,
    });
  } else if (departing && !animate) {
    setOnStage({ current: { index, cue }, departing: null });
  } else if (current.index === index && current.cue !== cue) {
    setOnStage({ current: { index, cue }, departing });
  }

  useEffect(() => {
    if (!preview && slides.slice(Math.max(0, index - 1), index + 2).some(({ layout }) => layout === 'sandbox')) {
      setSandboxPrepared(true);
    }
  }, [index, preview]);

  useLayoutEffect(() => {
    const element = viewport.current!;
    const measure = () => setScale(Math.min(element.clientWidth / STAGE_WIDTH, element.clientHeight / STAGE_HEIGHT));
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    return () => resize.disconnect();
  }, []);

  useLayoutEffect(() => {
    const canvas = stage.current!;
    const movingFrame = plate.current!;
    const hingeLine = seam.current!;
    if (!departing || !animate) return;
    const from = departing.index;
    const to = current.index;

    const outgoing = canvas.querySelector<HTMLElement>(`[data-scene="${from}"]`)!;
    const incoming = canvas.querySelector<HTMLElement>(`[data-scene="${to}"]`)!;
    const frozenTransitions = outgoing.getAnimations({ subtree: true })
      .filter((animation) => 'transitionProperty' in animation && animation.playState === 'running');
    frozenTransitions.forEach((animation) => {
      const frame = animation.currentTime;
      animation.pause();
      if (frame !== null) animation.currentTime = frame;
    });
    outgoing.querySelectorAll('video').forEach((video) => video.pause());
    const backwards = from > to;
    const beat = stageDirection(backwards ? slides[from] : slide);
    const motion = beat.rig;
    canvas.dataset.choreography = motion;
    const tl = gsap.timeline();
    revealSheet(tl, incoming, motion, beat.hinge, backwards);
    tl.fromTo(incoming.querySelector('.slide-copy'), { x: backwards ? -55 : 55 }, { x: 0, duration: .67, ease: 'power3.out' }, .28);
    tl.to(outgoing.querySelector('.slide-copy'), { x: backwards ? 47 : -47, duration: .42, ease: 'power2.in' }, 0);
    const restoreCyclist = slides[from].id === 'journey' && slide.id === 'journey-discover'
      ? sendCyclistAcross(canvas, outgoing, tl)
      : undefined;

    // Lift the previous comparison off the table before the three archive prints turn up.
    const liftedProof = slide.id === 'refinement-git' ? outgoing.querySelector<HTMLElement>('.paper-proof') : null;
    if (liftedProof) tl.to(liftedProof, { x: -86, y: -655, rotation: -13, duration: .58, ease: 'power2.in' }, 0);

    const forwardKey = `${slides[from].layout}:${slide.layout}`;
    const reverseKey = `${slide.layout}:${slides[from].layout}`;
    const bridge = mediaBridges[forwardKey] ?? mediaBridges[reverseKey];
    let restoreSharedMedia: (() => void) | undefined;
    if (bridge) {
      const reversed = !mediaBridges[forwardKey];
      const [first, second] = bridge;
      const start = panelImage(outgoing, reversed ? second : first);
      const end = panelImage(incoming, reversed ? first : second);
      const sourceOpening = start?.frame.querySelector('[data-frame-media]')?.getAnimations().some((animation) => animation.playState !== 'finished');
      if (start && end && start.src === end.src && start.objectFit === end.objectFit && !sourceOpening) {
        const stageBox = canvas.getBoundingClientRect();
        const origin = frameWithin(stageBox, start.media);
        const target = frameWithin(stageBox, end.media);
        end.frame.dataset.sharedDestination = '';
        start.media.dataset.sharedMedia = '';
        end.media.dataset.sharedMedia = '';
        gsap.set(movingFrame, {
          ...origin,
          visibility: 'visible',
          backgroundImage: `url("${start.src}")`,
          backgroundPosition: start.objectPosition,
          backgroundSize: start.objectFit === 'cover' || start.objectFit === 'contain' ? start.objectFit : '100% 100%',
        });
        tl.to(movingFrame, { ...target, backgroundPosition: end.objectPosition, duration: .86, ease: 'power3.inOut' }, 0);
        restoreSharedMedia = () => {
          delete end.frame.dataset.sharedDestination;
          delete start.media.dataset.sharedMedia;
          delete end.media.dataset.sharedMedia;
        };
      }
    }

    const measured = [slides[from].layout, slide.layout];
    const print = outgoing.querySelector<HTMLElement>('.paper-case--second');
    const printIsLanded = print && Math.abs(new DOMMatrixReadOnly(getComputedStyle(print).transform).f) < 1;
    const paperEdge = printIsLanded ? print.querySelector('.paper-case-print') : null;
    if (measured.includes('quality') && (measured.includes('delivery') || paperEdge)) {
      const edge = paperEdge && frameWithin(canvas.getBoundingClientRect(), paperEdge);
      const folded = edge && { x: edge.x, y: edge.y, rotation: 90, scaleX: edge.height / 240 };
      const testDivider = slide.id === 'quality-tests' || slides[from].id === 'quality-tests';
      const measuredLine = testDivider
        ? { x: 128, y: 836, rotation: 0, scaleX: 5.4 }
        : { x: 365, y: 542, rotation: 0, scaleX: 2.56 };
      const routeLine = { x: 120, y: 514, rotation: 0, scaleX: 7 };
      const poses = { refinement: folded ?? measuredLine, quality: measuredLine, delivery: routeLine };
      const fromPose = poses[measured[0] as keyof typeof poses];
      const toPose = poses[measured[1] as keyof typeof poses];
      tl.set(hingeLine, { ...fromPose, scaleY: 0, visibility: 'visible' }, 0);
      tl.to(hingeLine, { ...toPose, duration: .82, ease: 'power3.inOut' }, 0);
      tl.to(hingeLine, { scaleY: 1, duration: .20 }, .05);
      tl.to(hingeLine, { scaleY: 0, duration: .20 }, .69);
    }

    tl.eventCallback('onComplete', () => {
      setOnStage((state) => state.departing === departing ? { ...state, departing: null } : state);
    });
    return () => {
      tl.kill();
      delete canvas.dataset.choreography;
      incoming.style.removeProperty('clip-path');
      restoreSharedMedia?.();
      restoreCyclist?.();
      movingFrame.style.visibility = 'hidden';
      hingeLine.style.visibility = 'hidden';
      frozenTransitions.forEach((animation) => {
        if (outgoing.classList.contains('active')) animation.play();
        else animation.cancel();
      });
      if (liftedProof) gsap.set(liftedProof, { clearProps: 'transform' });
      gsap.set([incoming.querySelector('.slide-copy'), outgoing.querySelector('.slide-copy')], { clearProps: 'transform' });
    };
  }, [animate, current.index, departing, slide]);

  useLayoutEffect(() => {
    const scenes = performances.current;
    for (const [position, performance] of scenes) {
      if (animate && position === departing?.index) performance.pause();
      else if (animate && position === current.index) performance.resume();
      else {
        performance.dispose();
        scenes.delete(position);
      }
    }
    if (!animate || scenes.has(current.index)) return;
    const section = stage.current?.querySelector<HTMLElement>(`[data-scene="${current.index}"]`);
    if (section) scenes.set(current.index, performScene(section, slide.id));
  }, [animate, current.index, departing, slide.id]);

  useLayoutEffect(() => {
    const scenes = performances.current;
    return () => {
      scenes.forEach((performance) => performance.dispose());
      scenes.clear();
    };
  }, []);

  return (
    <div className={`deck-viewport${preview ? ' preview-viewport' : ''}`} ref={viewport} aria-hidden={preview || undefined}>
      <div ref={stage} className="deck-stage" data-layout={slide.layout} data-slide={slide.id}
        data-progress-layout={slides[progressIndex].layout} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        {slides.map((page, position) => {
          const active = position === current.index;
          const leaving = position === departing?.index;
          const shown = active || leaving;
          const sceneCue = active ? current.cue : leaving ? departing.cue : 0;
          if (preview && !active) return null;
          const heading = `${preview ? previewId : ''}slide-title-${page.id}`;
          const sandbox = page.layout === 'sandbox' && page.id === 'development';
          const artwork = page.artwork;
          const sceneStyle = { '--scene-surface': slideSurface(page.layout) } as CSSProperties;
          return (
            <section key={page.id} className={`slide slide--${page.layout}${active ? ' active' : ''}`} data-scene={position}
              data-slide-id={page.id} data-departing={leaving ? 'true' : undefined}
              aria-labelledby={heading} aria-hidden={!active} inert={!active || current.index !== index} style={sceneStyle}>
              {(page.layout === 'cover' || page.layout === 'closing') && (
                <figure className={`slide-guest slide-guest--${page.layout}`}>
                  <img src={page.layout === 'cover' ? guide : farewell}
                    alt={page.layout === 'cover' ? '知野在北湖边伸手引路' : '知野低头端详一片银杏叶'} draggable="false" />
                </figure>
              )}
              {page.layout === 'editorial' && artwork && (
                <figure className="campus-folio" style={{ left: artwork.x, top: artwork.y, width: Math.round(1920 * artwork.scale) }}>
                  <img className="folio-photo" src={page.id === 'overview-lake' ? campus : cover} alt={page.id === 'overview-lake' ? '北理工良乡校区北湖实拍' : '理韵寻踪原创美术 · 北湖暮色'} />
                  {page.id === 'overview-lake' && <Actor pose="lake" />}
                </figure>
              )}
              <div className="slide-copy">
                <p className="slide-eyebrow">{page.layout === 'curtain' ? '谢幕' : page.eyebrow}</p>
                {page.lead && page.layout !== 'curtain' && <p className="slide-lead">{page.lead}</p>}
                <h1 id={heading}>{page.title}</h1>
                {page.verse && (
                  <div className="curtain-verse">
                    {page.verse.map((line) => <p key={line}>{line}</p>)}
                  </div>
                )}
                {page.body && <p className="slide-body">{page.body}</p>}
                {page.layout === 'cover' && <p className="cover-prompt">按 → 随知野开卷</p>}
                {sandbox && <SandboxSteps cue={sceneCue} onCue={active ? onCue : undefined} />}
              </div>
              {page.id === 'refinement-git'
                ? <PaperCasebook perform={shown && animate} />
                : page.layout === 'quality'
                  ? <QualityPerformance cue={sceneCue} acceptance={page.id === 'quality-tests'}
                      perform={shown && animate} frozen={leaving} />
                  : <Exhibit layout={page.layout} sceneId={page.id} active={shown} preview={preview} videoRef={videoRef} />}
              {page.layout === 'human' && (
                <ol className="creation-flow">
                  <li><strong>人定方向</strong><span>确定体验与审美目标</span></li>
                  <li><strong>AI 实现</strong><span>把想法做成能运行的方案</span></li>
                  <li><strong>亲自试用</strong><span>在实际情境里判断效果</span></li>
                  <li><strong>人做取舍</strong><span>打磨、重做或及时撤回</span></li>
                </ol>
              )}
              <StageAct scene={page.id} animate={animate} />
              {sandbox && <DevelopmentSandbox cue={sceneCue} enabled={sandboxPrepared} preview={preview} reduced={reduceMotion}
                active={active && !paused} frozen={leaving} />}
            </section>
          );
        })}
        <div ref={plate} className="moving-frame" aria-hidden="true" />
        <div ref={seam} className="seam-carrier" aria-hidden="true" />
        <div className="stage-progress" aria-hidden="true">
          <div className="stage-progress-line"><i style={{ width: `${(progressIndex / (slides.length - 1)) * 100}%` }} /></div>
          <span>{String(progressIndex + 1).padStart(2, '0')}<i />{slides.length}</span>
        </div>
      </div>
    </div>
  );
}
