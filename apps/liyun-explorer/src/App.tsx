import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { DISPLAY_LANDMARKS as LANDMARKS, displayPlayerUV } from './map/displayLandmarks';
import { progressOf } from './state';
import { checkInEligibility } from './location/checkIn';
import MapScene from './map/MapScene';
import Hud from './hud/Hud';
import LocationControls from './location/LocationControls';
import { useExplorerController } from './app/useExplorerController';
import type { CameraStore } from './app/cameraStore';
import { ActivityScreen, Atmosphere, CalibrationScreen, CinematicScreen, MenuScreen, SettingsScreen } from './app/lazyPages';
import { clientPointInPageRect } from './ui/pageViewport';
import { budgetLight } from './app/frameBudget';
import { useFrameBudget } from './app/useFrameBudget';

function PageLoading() {
  return <div className="app-page-loading" role="status" aria-live="polite" style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'grid', placeItems: 'center', background: 'var(--paper-warm, #f6ecd8)', color: 'var(--ink-primary, #273a32)' }}>正在翻开旅途手札…</div>;
}

function WorldLayer({ cameraStore, map, light }: {
  cameraStore: CameraStore;
  map: Omit<ComponentProps<typeof MapScene>, 'camera'>;
  light?: Omit<ComponentProps<typeof Atmosphere>, 'camera'>;
}) {
  const camera = useSyncExternalStore(cameraStore.subscribe, cameraStore.getSnapshot);
  return <div className="map-layer" inert={map.disabled}>
    <MapScene {...map} camera={camera} />
    {light && <Suspense fallback={null}><Atmosphere {...light} camera={camera} /></Suspense>}
  </div>;
}

export default function App() {
  const stage = useRef<HTMLDivElement>(null);
  const { photo, state, entry, map, environment, motion, audio, session, ui, journey, selected, worldPaused, qualitySpec, announcement, cinematic, retained, actions } = useExplorerController(stage);
  const [arrivalReady, setArrivalReady] = useState(() => !document.getElementById('arrival'));
  const [entryDismissed, setEntryDismissed] = useState(entry.entered);
  const [paperInFlight, setPaperInFlight] = useState(false);
  const [ambientReady, setAmbientReady] = useState(false);
  const sceneryMotion = qualitySpec.cssAmbient && !motion.reducedMotion;
  const frameBudget = useFrameBudget();
  const lightSpec = useMemo(() => budgetLight(qualitySpec, frameBudget), [qualitySpec, frameBudget]);
  useEffect(() => {
    const scene = stage.current;
    if (!scene || !sceneryMotion || worldPaused) return;
    let frame = 0;
    let point: PointerEvent;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      scene.style.removeProperty('--par-x');
      scene.style.removeProperty('--par-y');
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons) return;
      point = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const { x, y } = clientPointInPageRect(point, scene.getBoundingClientRect());
        const offset = (position: number, size: number, limit: number) =>
          Math.min(1, Math.max(-1, position / size * 2 - 1)) * limit;
        scene.style.setProperty('--par-x', offset(x, scene.clientWidth, 6).toFixed(2) + 'px');
        scene.style.setProperty('--par-y', offset(y, scene.clientHeight, 4).toFixed(2) + 'px');
      });
    };
    scene.addEventListener('pointermove', onMove, { passive: true });
    scene.addEventListener('pointerleave', reset);
    scene.addEventListener('pointerdown', reset);
    return () => {
      scene.removeEventListener('pointermove', onMove);
      scene.removeEventListener('pointerleave', reset);
      scene.removeEventListener('pointerdown', reset);
      reset();
    };
  }, [sceneryMotion, worldPaused]);
  useEffect(() => {
    const curtain = document.getElementById('arrival');
    if (!curtain?.parentElement) { setArrivalReady(true); return; }
    const observer = new MutationObserver(() => {
      if (!curtain.isConnected) { observer.disconnect(); setArrivalReady(true); }
    });
    observer.observe(curtain.parentElement, { childList: true });
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (!entry.entered) setEntryDismissed(false); }, [entry.entered]);
  const paperArrivalPending = !arrivalReady || !entry.entered || !entryDismissed || session.restoring || session.loginBusy;
  const paperArrivalKey = !paperArrivalPending ? session.account?.id ?? 'local-journey' : undefined;
  useEffect(() => {
    if (paperArrivalPending || paperInFlight) return;
    const timer = setTimeout(() => setAmbientReady(true), 220);
    return () => clearTimeout(timer);
  }, [paperArrivalPending, paperInFlight]);
  const mapDisabled = worldPaused;
  const pageOpen = entry.entered && !cinematic;
  const progress = progressOf(state);
  const previewId = ui.activityReturn?.kind === 'map' ? ui.activityReturn.landmarkId : null;
  return <div className="game-stage" ref={stage} data-testid="game-stage" data-entered={entry.entered} data-progress={progress} data-activity-open={ui.activityOpen} data-route={ui.route} data-world-paused={worldPaused} data-scenery-motion={sceneryMotion} data-frame-budget={frameBudget}>
    <div className="scene-paper" aria-hidden="true" />
    <WorldLayer cameraStore={map.cameraStore} map={{
      viewport: map.viewport, landmarks: LANDMARKS, discoveredIds: state.discoveredIds, selectedId: ui.selectedId, playerUV: displayPlayerUV(state.playerUV),
      liveLocation: map.reading, locationFresh: map.freshLocation, headingAngle: map.headingAngle, event: journey.event, reducedMotion: motion.reducedMotion,
      onCameraChange: map.moveCamera, onSelect: ui.select, onVisualPosition: map.rememberVisual, fixedTime: journey.fixedTime, paused: worldPaused, disabled: mapDisabled,
      paperArrivalKey, paperArrivalPending, reduceFlash: state.settings.reduceFlash, paperDetail: qualitySpec.inkRevealFidelity, onPaperArrivalBusy: setPaperInFlight,
    }} light={retained.atmosphere && ambientReady ? {
      viewport: map.viewport, landmarks: LANDMARKS, discoveredIds: state.discoveredIds, event: journey.event, settings: { ...state.settings, reducedMotion: motion.reducedMotion },
      spec: lightSpec, paused: worldPaused || paperInFlight, seed: 42, fixedTime: journey.fixedTime,
    } : undefined} />
    <div className="scene-vignette" />
    <div className="hud-layer" inert={ui.activityOpen || ui.route !== 'map' || Boolean(cinematic)}><Hud
      progress={progress} collected={state.discoveredIds.length} activePanel={ui.activePanel} selected={selected} discovered={Boolean(selected && state.discoveredIds.includes(selected.id))}
      checkIn={selected ? checkInEligibility(selected.id, map.location.state) : null} state={state} landmarks={LANDMARKS} entered={entry.entered}
      toast={announcement?.text ?? null} announcement={announcement} activityReturn={Boolean(ui.activityReturn)} isFullscreen={environment.isFullscreen} audioBlocked={audio.blocked}
      photo={photo} account={session.account} loginBusy={session.loginBusy || session.restoring} loginError={session.loginError} onPanel={ui.showPanel} onSelect={ui.select} onClose={ui.close}
      onGmCheckIn={session.account?.gm ? actions.gmCheckIn : undefined}
      onExplore={() => ui.selectedId && journey.discover(ui.selectedId)} onLocate={map.locate} onSettings={actions.updateSettings} onReset={() => { void actions.reset().catch(() => undefined); }}
      onFullscreen={environment.fullscreen} onCenter={map.center} onEnter={actions.enter} onLogin={session.login} onGuest={actions.guest} onLogout={actions.logout} onClearLoginError={session.clearError}
      onEntryDismissed={() => setEntryDismissed(true)}
      entryVisible={arrivalReady}
      onLoginPrompt={actions.loginPrompt} onOpenMenu={() => ui.setRoute('menu')}
      context={entry.entered ? <LocationControls state={map.location.state} heading={map.location.heading} following={map.following} distance={map.distanceLabel} onLocate={map.locate} onStop={map.stopLocation} /> : null}
    /></div>
    {pageOpen && ui.route === 'map' && ui.activityReturn?.kind === 'map' && !ui.activePanel && !ui.selectedId && <section className="activity-map-return" aria-label="活动地图预览">
      <small>{LANDMARKS.find(item => item.id === previewId)?.name} · 校园地图预览</small>
      <button type="button" data-testid="activity-return" onClick={ui.openActivities}><span aria-hidden="true">←</span>返回活动一览</button>
    </section>}
    {retained.activity && <div className="activity-layer" inert={Boolean(cinematic)}>
      <ActivityScreen open={ui.activityOpen} reducedMotion={motion.reducedMotion} quality={state.settings.quality} discoveredIds={state.discoveredIds}
        onClose={ui.closeActivities} onVisitMap={ui.visitActivityMap} onViewCollection={ui.viewActivityCollection} />
    </div>}
    {retained.menu && <MenuScreen open={pageOpen && ui.route === 'menu'}
      account={session.account} progress={progress} collected={state.discoveredIds.length} total={LANDMARKS.length} returnFocus={ui.menuReturnFocus} onClose={() => ui.setRoute('map')} onNavigate={ui.navigateMenu} onLoginPrompt={actions.loginPrompt} />}
    {retained.settings && <SettingsScreen open={pageOpen && ui.route === 'settings'} initialCategory={ui.initialCategory}
      onClose={() => ui.setRoute('menu')} account={session.account} onLoginPrompt={actions.loginPrompt} onLogout={actions.logout} onResetProgress={actions.reset}
      onGmProgress={session.account?.gm ? actions.gmBulk : undefined}
      onGmPreviewFinale={session.account?.gm ? actions.gmPreviewFinale : undefined}
      onClearLocalSave={actions.clearLocalSave} onExportSave={actions.exportSave} isFullscreen={environment.isFullscreen} onFullscreen={environment.fullscreen} onOpenCalibration={import.meta.env.DEV ? () => ui.setRoute('calibration') : undefined} />}
    {ui.route === 'calibration' && (CalibrationScreen ? <Suspense fallback={<PageLoading />}><CalibrationScreen onClose={() => ui.setRoute('map')} /></Suspense> :
      <section data-testid="calibration-local-only" style={{ position: 'absolute', inset: 0, zIndex: 90, display: 'grid', placeContent: 'center', gap: 16, padding: 24, background: 'var(--paper-200)', color: 'var(--ink-900)' }}>
        <h1>地图标定工具</h1><p>仅本地开发环境开放</p><a href="http://127.0.0.1:5174/?tool=calibration" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '8px 16px', border: '1px solid currentColor', width: 'fit-content' }}>打开标定工具 ↗</a>
      </section>)}
    {retained.cinematic && <Suspense fallback={cinematic ? <PageLoading /> : null}>
      <CinematicScreen payload={cinematic} onComplete={actions.completeCinematic}
        onFinaleMusic={audio.setFinaleMusic} onReplayFinaleMusic={audio.restartFinale} />
    </Suspense>}
  </div>;
}
