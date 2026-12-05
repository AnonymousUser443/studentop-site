import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import type { gsap as Gsap } from 'gsap';
import { emitUiSound } from '../audio/useUiSound';
import type { CinematicPayload } from '../app/stores/useCinematic';
import { LANDMARKS } from '../content/catalog';
import { getRegion } from '../content/regions';
import { useMotionPreferences } from '../motion/useMotionPreferences';
import { createPaperBurn } from './burn';
import FinaleScreen from './finale/FinaleScreen';
import styles from './cinematic.module.css';

type Props = { payload: CinematicPayload | null; onComplete: (id: number) => void };
const paperArt = [
  [/丹枫园/, 'danfeng'], [/北湖/, 'beihu'], [/甘棠园/, 'gantang'], [/文博中心/, 'wenbo'], [/校训石/, 'motto'],
  [/文萃(?:圆)?楼/, 'wencui'], [/图书馆/, 'library'], [/南操场/, 'south-field'], [/银杏林/, 'ginkgo'], [/工训楼/, 'workshop'],
] as const;

export default memo(function CinematicScreen({ payload, onComplete }: Props) {
  if (!payload) return null;
  return payload.type === 'finale' ? <FinaleScreen key={payload.id} payload={payload} onComplete={onComplete} />
    : <Presentation key={payload.id} payload={payload} onComplete={onComplete} />;
});

function FolioBorder() {
  return <div className={styles.folioBorder} aria-hidden="true">
    <span data-frame-rail /><span data-frame-rail />
    {[0, 1, 2, 3].map(corner => <svg key={corner} viewBox="0 0 88 78" fill="none">
      <path data-frame-stroke pathLength="1" d="M1 77V13Q1 1 13 1H87M7 57V19Q7 7 19 7H68" />
      <path data-frame-stroke pathLength="1" d="M7 39C7 18 32 11 36 23C40 34 23 38 22 28C21 22 31 20 35 26M14 49C21 41 26 42 33 44C28 50 21 54 14 49M44 13C52 9 60 11 63 15C55 19 48 18 44 13" />
    </svg>)}
  </div>;
}

function Presentation({ payload, onComplete }: { payload: CinematicPayload; onComplete: Props['onComplete'] }) {
  const host = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const particles = useRef<HTMLCanvasElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const exitMotion = useRef<gsap.core.Tween | null>(null);
  const engine = useRef<typeof Gsap | null>(null);
  const closing = useRef(false);
  const stamped = useRef(false);
  const { reducedMotion, reduceFlash } = useMotionPreferences();
  const [photoURL, setPhotoURL] = useState<string>();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const landmark = LANDMARKS.find(item => item.id === payload.contentId);
  const region = getRegion(payload.contentId);
  const title = landmark?.name ?? region?.name ?? '校园新章';
  const verse = region?.story.verse ?? landmark?.verse;
  const artwork = paperArt.find(([match]) => match.test(title))?.[1];
  const illustration = artwork ? '/assets/checkin-paper/' + artwork + '.webp' : region?.art.hero;
  const showPhoto = Boolean(photoURL && !photoFailed);
  const duration = reducedMotion ? .8 : payload.quick ? 2.4 : 3.65;

  useLayoutEffect(() => {
    if (!payload.capture) return;
    const url = URL.createObjectURL(payload.capture);
    setPhotoURL(url);
    return () => URL.revokeObjectURL(url);
  }, [payload.capture]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    timeline.current?.pause();
    const element = host.current;
    const finish = () => onComplete(payload.id);
    if (element && engine.current) exitMotion.current = engine.current.to(element, {
      opacity: 0, duration: reducedMotion ? .12 : .24, ease: 'power2.in', onComplete: finish,
    });
    else finish();
  }, [onComplete, payload.id, reducedMotion]);

  useLayoutEffect(() => {
    let disposed = false;
    let context: gsap.Context | undefined;
    let stopBurn: (() => void) | undefined;
    let fallbackAdvance: number | undefined;
    const respondToVisibility = () => { if (!closing.current) timeline.current?.paused(document.hidden); };
    document.addEventListener('visibilitychange', respondToVisibility);
    void import('gsap').then(({ gsap }) => {
      const root = host.current, paper = sheet.current, canvas = particles.current;
      if (disposed || closing.current || !root || !paper || !canvas) return;
      engine.current = gsap;
      context = gsap.context(() => {
        const stage = root.querySelector('[data-cinema-stage]');
        const seal = root.querySelector('[data-cinema-seal]');
        const imprint = root.querySelector('[data-cinema-imprint]');
        const folio = root.querySelector('[data-cinema-art]');
        const strokes = root.querySelectorAll('[data-frame-stroke]');
        const rails = root.querySelectorAll('[data-frame-rail]');
        const text = root.querySelectorAll('[data-cinema-copy]');
        const tl = gsap.timeline({ paused: document.hidden });
        timeline.current = tl;
        const impact = () => {
          root.dataset.cinemaPhase = 'impact';
          if (stamped.current) return;
          stamped.current = true;
          emitUiSound('reward');
        };
        if (reducedMotion) {
          tl.set(paper, { autoAlpha: 0 })
            .fromTo(root, { opacity: 0 }, { opacity: 1, duration: .23 })
            .fromTo(seal, { opacity: 0 }, { opacity: 1, duration: .24 }, .32)
            .call(impact, [], .4);
        } else {
          const speed = payload.quick ? .70 : 1;
          const burn = createPaperBurn(paper, canvas, reduceFlash);
          stopBurn = burn.dispose;
          const state = { progress: 0 };
          const contact = 2.33 * speed;
          const shake = reduceFlash ? 0 : 1;
          const dx = Math.min(root.clientWidth * .013, 18) * shake;
          const portrait = root.clientHeight > root.clientWidth;
          tl.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .22 * speed }, 0)
            .fromTo(stage, { scale: 1.024 }, { scale: 1, duration: .9 * speed, ease: 'power2.out' }, 0)
            .call(() => { root.dataset.cinemaPhase = 'postcard'; }, [], .05 * speed)
            .fromTo(folio, { x: -root.clientWidth * (portrait ? .65 : .97), y: root.clientHeight * .59, rotate: -21, scale: .79 },
              { x: 12, rotate: 2.5, scale: 1.014, duration: .87 * speed, ease: 'power3.out' }, .04 * speed)
            .to(folio, { y: -13, duration: .78 * speed, ease: 'power2.out' }, .04 * speed)
            .to(folio, { x: 0, y: 0, rotate: -.85, scale: 1, duration: .33 * speed, ease: 'sine.inOut' }, .91 * speed)
            .fromTo(rails, { scaleX: 0 }, { scaleX: 1, duration: .72 * speed, ease: 'power2.inOut' }, .52 * speed)
            .fromTo(strokes, { attr: { 'stroke-dashoffset': 1 } },
              { attr: { 'stroke-dashoffset': 0 }, duration: .69 * speed, stagger: .044 * speed, ease: 'sine.inOut' }, .64 * speed)
            .fromTo(text, { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: .36 * speed, stagger: .10 * speed }, 1.36 * speed)
            .call(() => { root.dataset.cinemaPhase = 'burn'; }, [], .79 * speed)
            .to(state, { progress: 1, duration: 1.28 * speed, ease: 'power1.inOut', onUpdate: () => burn.paint(state.progress) }, .79 * speed)
            .to(state, { progress: 1.23, duration: .22 * speed, ease: 'none', onUpdate: () => burn.paint(state.progress) }, 2.07 * speed)
            .fromTo(seal, { opacity: 0, scale: 2.05, x: 23, y: -103, rotate: -17 },
              { opacity: 1, scale: 1, x: 0, y: 0, rotate: -8, duration: .27 * speed, ease: 'power3.in' }, 2.06 * speed)
            .call(impact, [], contact)
            .fromTo(imprint, { opacity: reduceFlash ? .25 : .9, scale: .72 },
              { opacity: 0, scale: 1.48, ease: 'power2.out', duration: .47 * speed, immediateRender: false }, contact)
            .to(seal, { scaleX: 1.07, scaleY: .94, duration: .055 }, contact)
            .to(seal, { scale: 1, duration: .13, ease: 'power2.out' }, contact + .055);
          if (shake) {
            tl.to(stage, { x: -dx, y: dx * .52, rotate: -.63, duration: .041, ease: 'none' }, contact)
              .to(stage, { x: dx * .72, y: -dx * .36, rotate: .40, duration: .054, ease: 'none' }, contact + .041)
              .to(stage, { x: -dx * .32, y: dx * .20, rotate: -.18, duration: .061, ease: 'none' }, contact + .095)
              .to(stage, { x: 0, y: 0, rotate: 0, duration: .13, ease: 'power2.out' }, contact + .156);
          }
        }
        tl.call(() => {
          root.dataset.cinemaPhase = 'settled';
          if (payload.autoAdvance) close();
        }, [], duration);
        root.dataset.timelineReady = 'true';
        root.dataset.timelineDuration = String(tl.duration());
      }, root);
    }).catch(() => {
      if (!disposed && host.current) {
        host.current.style.opacity = '1';
        if (payload.autoAdvance) fallbackAdvance = window.setTimeout(close, duration * 1000);
      }
    });
    return () => {
      disposed = true;
      window.clearTimeout(fallbackAdvance);
      document.removeEventListener('visibilitychange', respondToVisibility);
      stopBurn?.();
      context?.revert();
      timeline.current = null;
    };
  }, [close, duration, payload.autoAdvance, payload.quick, reduceFlash, reducedMotion]);

  useLayoutEffect(() => () => { exitMotion.current?.kill(); }, []);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault(); close();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [close]);

  return <Dialog.Root open onOpenChange={open => { if (!open) close(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content asChild onOpenAutoFocus={event => { event.preventDefault(); continueButton.current?.focus(); }}
        onCloseAutoFocus={event => { event.preventDefault(); }} onEscapeKeyDown={event => { event.preventDefault(); close(); }}>
        <div className={styles.screen} ref={host} data-testid="cinematic-screen" data-cinematic-id={payload.contentId}
          data-duration={duration} data-quick={payload.quick || undefined} onClick={close}>
          <Dialog.Description className="sr-only">打卡进度已保存。点击画面、按空格或 Escape 可继续探索。</Dialog.Description>
          <div className={styles.stage} data-cinema-stage>
            <header className={styles.header}>
              <span>{region?.story.chapter ?? '校园手札'}</span>
              <span>{payload.progressDelta > 0 ? '探索度 +' + payload.progressDelta + '%' : payload.unlockedRegions?.length ? '新区域已启' : '旅途留影'}</span>
            </header>
            <div className={styles.layout}>
              <figure className={styles.folio} data-cinema-art data-art-state={showPhoto ? 'capture' : illustration && !artFailed ? 'hero' : 'fallback'}>
                <div className={styles.aperture}>
                  {showPhoto ? <img className={styles.capture} src={photoURL} alt={title + ' · 本次打卡照片'} onError={() => setPhotoFailed(true)} />
                    : illustration && !artFailed ? <img className={styles.illustration} src={illustration} alt={title + ' · 宣纸插画'} onError={() => setArtFailed(true)} />
                    : <div className={styles.landscape} aria-hidden="true"><span /><span /><span /></div>}
                  <div className={styles.sheet} ref={sheet} data-cinema-paper aria-hidden="true">
                    {illustration && !artFailed && <img src={illustration} alt="" onError={() => setArtFailed(true)} />}
                    <span>理韵寻踪</span>
                  </div>
                  <canvas className={styles.embers} ref={particles} aria-hidden="true" />
                </div>
                <figcaption>{showPhoto ? '现场留影' : payload.capture ? '照片暂未显影 · 宣纸插画' : '宣纸插画'} <span aria-hidden="true">◇</span></figcaption>
                <FolioBorder />
                <div className={styles.stampWell} aria-hidden="true">
                  <span className={styles.imprint} data-cinema-imprint />
                  <span className={styles.seal} data-cinema-seal><span>打卡</span><span>成功</span></span>
                </div>
              </figure>
              <section className={styles.story}>
                <p className={styles.eyebrow} data-cinema-copy>{payload.type === 'region' ? '分区已启' : '打卡成功 · 校园手札'}</p>
                <Dialog.Title className={styles.title} data-cinema-copy>{title}</Dialog.Title>
                {verse && <p className={styles.verse} data-cinema-copy>{verse}</p>}
                {!!payload.unlockedRegions?.length && <p className={styles.regionNote} data-cinema-copy>已点亮 · {payload.unlockedRegions.map(id => getRegion(id)?.name ?? id).join('、')}</p>}
                <button ref={continueButton} className={styles.continue} type="button" data-sfx="silent" onClick={event => { event.stopPropagation(); close(); }}>继续探索 <span aria-hidden="true">↩</span></button>
              </section>
            </div>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
