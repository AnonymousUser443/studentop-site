import { useCallback, useEffect, useRef, useState } from 'react';
import type { TouchEvent } from 'react';
import { ControlDialog, Pager, useDeckKeys } from './controls';
import type { Panel } from './controls';
import { cueCount, sceneCues, slides, stepPosition } from './deck';
import { getProjectionSession, openProjectionChannel, readProjectionBlackout, readProjectionCue, syncProjectionLocation } from './presentation-sync';
import type { ProjectionMessage } from './presentation-sync';
import { Stage } from './Stage';

function readPosition() {
  const index = Math.max(0, slides.findIndex((slide) => `#${slide.id}` === location.hash));
  return { index, cue: Math.min(readProjectionCue(), cueCount(index) - 1) };
}

function clampIndex(index: number) {
  return Math.max(0, Math.min(slides.length - 1, index));
}

export function Projection() {
  const shell = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const touchOrigin = useRef<{ x: number; y: number } | null>(null);
  const [session] = useState(getProjectionSession);
  const [position, setPosition] = useState(readPosition);
  const { index, cue } = position;
  const [blackout, setBlackout] = useState(readProjectionBlackout);
  const [fullscreen, setFullscreen] = useState(false);
  const [controls, setControls] = useState<boolean | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState('');
  const latest = useRef({ index, cue, blackout });
  const controlsVisible = controls ?? !fullscreen;

  const goTo = useCallback((target: number) => setPosition({ index: clampIndex(target), cue: 0 }), []);
  const step = useCallback((offset: -1 | 1) => setPosition((current) => stepPosition(current, offset)), []);
  const chooseCue = useCallback((target: number) => {
    setPosition((current) => target >= 0 && target < cueCount(current.index) ? { ...current, cue: target } : current);
  }, []);
  const toggleBlackout = useCallback(() => {
    setPanel(null);
    setError('');
    setBlackout((current) => !current);
  }, []);
  const toggleVideo = useCallback(() => {
    const target = video.current;
    const state = latest.current;
    if (!target || state.blackout || slides[state.index].layout !== 'finale') return;
    setError('');
    if (target.paused) {
      void target.play().catch(() => {
        const current = latest.current;
        if (!current.blackout && slides[current.index].layout === 'finale') setError('终章视频无法由快捷键播放，请使用画面中的播放按钮。');
      });
    } else target.pause();
  }, []);

  async function toggleFullscreen() {
    setError('');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.current?.requestFullscreen();
    } catch {
      setError('浏览器未能切换全屏');
    }
  }

  function openPresenter() {
    setError('');
    if (typeof BroadcastChannel === 'undefined') {
      setError('当前浏览器不支持演讲者窗口同步');
      return;
    }

    const url = new URL(location.href);
    url.searchParams.set('presenter', session);
    url.hash = '';
    const presenter = window.open(url.href, `riyun-presenter-${session}`, 'popup,width=1180,height=820');
    if (presenter) presenter.focus();
    else setError('浏览器拦截了演讲者窗口，请允许此页面打开弹窗');
  }

  useEffect(() => {
    const syncSlide = () => setPosition(readPosition());
    const syncFullscreen = () => {
      setFullscreen(document.fullscreenElement === shell.current);
      setControls(null);
    };

    window.addEventListener('hashchange', syncSlide);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('hashchange', syncSlide);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;

    const bus = openProjectionChannel(session);
    channel.current = bus;
    const publish = () => bus.postMessage({ type: 'state', state: latest.current } satisfies ProjectionMessage);
    bus.onmessage = ({ data }: MessageEvent<ProjectionMessage>) => {
      switch (data?.type) {
        case 'connect': publish(); break;
        case 'step':
          if (data.offset === -1 || data.offset === 1) step(data.offset);
          break;
        case 'go':
          if (Number.isInteger(data.index)) goTo(data.index);
          break;
        case 'cue':
          if (Number.isInteger(data.cue)) chooseCue(data.cue);
          break;
        case 'blackout': toggleBlackout(); break;
        case 'video': toggleVideo(); break;
      }
    };
    publish();
    const heartbeat = window.setInterval(publish, 1000);
    return () => {
      window.clearInterval(heartbeat);
      bus.close();
      channel.current = null;
    };
  }, [chooseCue, goTo, session, step, toggleBlackout, toggleVideo]);

  useEffect(() => {
    syncProjectionLocation(session, slides[index].id, cue, blackout);
    latest.current = { index, cue, blackout };
    channel.current?.postMessage({ type: 'state', state: latest.current } satisfies ProjectionMessage);
  }, [index, cue, blackout, session]);

  useEffect(() => {
    if (blackout) shell.current?.querySelectorAll('video').forEach((media) => media.pause());
    const target = video.current;
    if (!target) return;
    if (slides[index].layout !== 'finale') target.pause();
  }, [blackout, index]);

  function onTouchStart(event: TouchEvent) {
    if (event.target instanceof Element && event.target.closest('.sandbox-drag, button, input, video')) {
      touchOrigin.current = null;
      return;
    }
    const touch = event.touches[0];
    touchOrigin.current = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touchOrigin.current;
    const end = event.changedTouches[0];
    touchOrigin.current = null;
    if (!start || !end) return;

    const x = end.clientX - start.x;
    const y = end.clientY - start.y;
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.35) step(x > 0 ? -1 : 1);
  }

  useDeckKeys({
    goTo,
    step,
    toggleBlackout,
    toggleFullscreen: () => { void toggleFullscreen(); },
    toggleControls: () => setControls((current) => !(current ?? !fullscreen)),
    showPanel: (next) => { if (!blackout) setPanel(next); },
    openPresenter,
    toggleVideo: !blackout && slides[index].layout === 'finale' ? toggleVideo : undefined,
    exitBlackout: blackout ? toggleBlackout : undefined,
    suspended: panel !== null,
  });

  return (
    <main className="deck-shell" ref={shell} aria-label="理韵寻踪答辩演示">
      <div className="projection-surface" inert={blackout} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
        onTouchCancel={() => { touchOrigin.current = null; }}
        onClick={(event) => {
          if (fullscreen && !controlsVisible && !(event.target instanceof Element && event.target.closest('button, a, input, video'))) setControls(true);
        }}>
        <Stage index={index} cue={cue} onCue={chooseCue} videoRef={video} paused={blackout} />
      </div>
      <nav className="deck-controls" aria-label="演示控制" hidden={!controlsVisible || blackout}>
        <Pager index={index} cue={cue} step={step} chooseSlide={() => setPanel('slides')} />
        <button className="toolbar-action" type="button" title="黑屏 (B)" onClick={toggleBlackout}>黑屏</button>
        <button className="toolbar-action" type="button" title="全屏 (F)" onClick={() => void toggleFullscreen()}>
          {fullscreen ? '退出全屏' : '全屏'}
        </button>
        <button className="toolbar-action" type="button" title="演讲者视图 (P)" onClick={openPresenter}>演讲者</button>
        <button type="button" title="放映快捷键 (?)" aria-label="放映快捷键" onClick={() => setPanel('help')}>?</button>
      </nav>
      {blackout && <button className="blackout-screen" type="button" aria-label="恢复放映" onClick={toggleBlackout} />}
      {panel && <ControlDialog panel={panel} index={index} goTo={goTo} onClose={() => setPanel(null)} />}
      <span className="visually-hidden" role="status">
        {blackout ? '投影已黑屏' : `第 ${index + 1} 页，共 ${slides.length} 页。${slides[index].title}`}
        {!blackout && sceneCues(index)[cue] && `。${sceneCues(index)[cue].label}`}
      </span>
      {error && !blackout && <p className="projection-error" role="alert">{error}</p>}
    </main>
  );
}
