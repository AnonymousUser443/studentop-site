import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { emitUiSound } from '../../audio/useUiSound';
import type { CinematicPayload } from '../../app/stores/useCinematic';
import { LANDMARKS } from '../../content/catalog';
import { useMotionPreferences } from '../../motion/useMotionPreferences';
import { finaleSites } from './catalog';
import { clamp, ease, finaleDuration, flightEnd, makeFlight, titleAt } from './flight';
import { createFinaleScene } from './scene';
import { glyphAt, glyphs, shakeAt } from './titleMotion';
import styles from './finale.module.css';

const sites = finaleSites(LANDMARKS);
const flight = makeFlight(sites);
const pullbackBeat = flight.passes.length;
const titleBeat = pullbackBeat + 1;

type Props = {
  payload: CinematicPayload;
  onComplete: (id: number) => void;
  onFinaleMusic: (playing: boolean) => void;
  onReplayFinaleMusic: () => void;
};

export default function FinaleScreen({ payload, onComplete, onFinaleMusic, onReplayFinaleMusic }: Props) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const { reducedMotion, reduceFlash } = useMotionPreferences();
  const [beat, setBeat] = useState(-1);
  const [replay, setReplay] = useState(0);
  const titled = reducedMotion || beat === titleBeat;
  const pass = flight.passes[beat];
  const phase = titled ? 'title' : beat === pullbackBeat ? 'pullback' : pass ? 'flyby' : 'entry';

  useEffect(() => {
    if (reducedMotion) return;
    onFinaleMusic(true);
    return () => onFinaleMusic(false);
  }, [onFinaleMusic, reducedMotion]);

  useLayoutEffect(() => {
    if (!canvas || !screen.current) return;
    const root = screen.current;
    const scene = createFinaleScene(canvas, flight, reducedMotion);
    let elapsed = reducedMotion ? finaleDuration : 0;
    let frame = 0, last: number | undefined, index = -1, landed = -1, landedAt = 0, lastPaint = -1;
    delete root.dataset.titleHit;
    for (const property of ['--impact-x', '--impact-y', '--impact-angle']) root.style.removeProperty(property);
    root.dataset.treeCount = String(scene?.plantCount ?? 0);
    root.dataset.voxelCount = String(scene?.voxelCount ?? 0);
    root.dataset.finaleRenderer = scene?.renderer ?? 'unavailable';

    function draw() {
      const titleTime = elapsed - titleAt;
      const blur = ease(clamp((elapsed - flightEnd + .18) / 3.04));
      const reveal = ease(clamp(titleTime / .31));
      root.style.setProperty('--finale-blur', (blur * (reducedMotion ? 3.4 : 15)).toFixed(2) + 'px');
      root.style.setProperty('--title-in', reveal.toFixed(3));
      if (titleTime >= 0) {
        const amplitude = reducedMotion ? 0 : Math.min(root.clientWidth * .02, 26) * (reduceFlash ? .25 : 1);
        const shake = shakeAt(landed, elapsed - landedAt, amplitude);
        root.style.setProperty('--impact-x', shake.x.toFixed(2) + 'px');
        root.style.setProperty('--impact-y', shake.y.toFixed(2) + 'px');
        root.style.setProperty('--impact-angle', shake.angle.toFixed(2) + 'deg');
        for (const [i] of glyphs.entries()) {
          const glyph = glyphAt(i, titleTime, reducedMotion);
          root.style.setProperty(`--glyph-motion-${i}`, `translate(${glyph.x.toFixed(2)}%,${glyph.y.toFixed(2)}%) rotate(${glyph.angle.toFixed(2)}deg) scaleY(${glyph.squash.toFixed(3)})`);
          root.style.setProperty(`--glyph-ink-${i}`, glyph.opacity.toFixed(3));
          root.style.setProperty(`--glyph-ring-${i}`, glyph.ring.toFixed(3));
        }
      }
      const cameraTime = Math.min(26.2, elapsed);
      if (lastPaint !== cameraTime) { scene?.draw(cameraTime); lastPaint = cameraTime; }
    }
    function resize() { scene?.resize(); lastPaint = -1; draw(); }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    function tick(now: number) {
      if (last !== undefined) {
        const next = elapsed + (now - last) / 1000;
        elapsed = Math.min(finaleDuration, elapsed >= titleAt ? Math.min(next, elapsed + .10)
          : Math.min(next, titleAt));
      }
      last = now;
      if (elapsed >= titleAt && index !== titleBeat) {
        index = titleBeat;
        setBeat(index);
      } else if (elapsed >= flightEnd && index < pullbackBeat) {
        index = pullbackBeat;
        setBeat(index);
      } else if (flight.passes[index + 1] && elapsed >= flight.passes[index + 1].at - .60) {
        index++;
        setBeat(index);
      }
      const nextGlyph = glyphs[landed + 1];
      const hit = nextGlyph && elapsed >= titleAt + nextGlyph.hit;
      if (hit) { landed++; landedAt = elapsed; }
      draw();
      if (hit) {
        root.dataset.titleHit = String(landed + 1);
        emitUiSound('title-hit');
      }
      if (elapsed < finaleDuration) frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame);
      last = undefined;
      if (!document.hidden && elapsed < finaleDuration) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene?.dispose();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [canvas, reducedMotion, reduceFlash, replay]);

  const restart = () => {
    exit.current?.focus();
    onReplayFinaleMusic();
    setBeat(-1);
    setReplay(value => value + 1);
  };

  return <Dialog.Root open onOpenChange={open => { if (!open) onComplete(payload.id); }}>
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content ref={screen} className={styles.screen} data-testid="finale-screen" data-finale-chapter={titled ? 4 : pass ? 2 : phase === 'pullback' ? 3 : 0}
        data-finale-phase={phase} data-model-count={sites.length} data-finale-site={pass?.name} data-finale-stop={pass ? beat + 1 : undefined}
        onOpenAutoFocus={event => { event.preventDefault(); exit.current?.focus(); }} onCloseAutoFocus={event => event.preventDefault()}>
        <Dialog.Description className="sr-only">随镜头飞过校园，体素从四周飞入搭成地标，树木从地面长出，最后拉回校园全景。按 Escape 可返回校园。</Dialog.Description>
        <div className={styles.picture}>
        <canvas className={styles.canvas} ref={setCanvas} aria-hidden="true" />
        <div className={styles.atmosphere} aria-hidden="true" />
        <div className={styles.topline}>
          <span>良乡校区 · 终章</span>
          <button className={styles.button} ref={exit} type="button" data-sfx="silent" onClick={() => onComplete(payload.id)}>{titled ? '返回校园' : '跳过动画'}</button>
        </div>
        <Dialog.Title className="sr-only">理韵寻踪 · 十景成卷</Dialog.Title>
        {!titled && phase !== 'pullback' && <div className={styles.chapter} key={beat}>
          {pass ? <><span>{String(beat + 1).padStart(2,'0')} / {sites.length}</span><p>{pass.name}</p></> : <p>十景成卷</p>}
        </div>}
        {titled && <div className={styles.endCard}>
          <div className={styles.titleField}>
            <span className={styles.endChapter}>十景成卷</span>
            <p className={styles.title} aria-label="理韵寻踪">
              {glyphs.map(({text}) => <span key={text} aria-hidden="true">{text}</span>)}
            </p>
          </div>
          {!reducedMotion && <button className={styles.replay} type="button" onClick={restart}>重看终章</button>}
        </div>}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
