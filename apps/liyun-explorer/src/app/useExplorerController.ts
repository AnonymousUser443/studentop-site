import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DISPLAY_LANDMARKS as LANDMARKS } from '../map/displayLandmarks';
import { uploadPhoto } from '../photos/api';
import { updateGmProgress, type GmBulkAction } from '../account';
import type { PreparedPhoto } from '../photos/compress';
import { checkInEligibility } from '../location/checkIn';
import { useAudio } from '../audio/useAudio';
import { useUiSound } from '../audio/useUiSound';
import { useMotionPreferences } from '../motion/useMotionPreferences';
import { exportSnapshot, resetSnapshot, runtimeMode } from './saveLifecycle';
import { useExploration } from './stores/useExploration';
import { useSettings } from './stores/useSettings';
import { useUi } from './stores/useUi';
import { useCinematic } from './stores/useCinematic';
import { useExplorationState } from './hooks/useExplorationState';
import { useAccountSession } from './hooks/useAccountSession';
import { useMapController } from './hooks/useMapController';
import { useEntryState, useStageEnvironment } from './hooks/useStageEnvironment';
import { usePageNavigation } from './hooks/usePageNavigation';
import { useJourneyActions } from './hooks/useJourneyActions';
import { useQaBridge } from './hooks/useQaBridge';
import { useFrameBudgetGovernor } from './useFrameBudget';
import { useAnnounceQueue } from './useAnnounceQueue';
import { useCinematicPresentation } from './useCinematicPresentation';
import { finishedTenSights } from '../cinematic/finale/catalog';
import { useHotkeys } from './useHotkeys';
import { usePagePreload } from './lazyPages';

const mode = runtimeMode(location.search, import.meta.env.DEV);

/** Compose bounded controllers. Durable, volatile and presentation state keep separate owners. */
export function useExplorerController(stage: RefObject<HTMLDivElement | null>) {
  useState(() => { useUi.getState().setRoute(mode.calibration ? 'calibration' : 'map'); return true; });
  const data = useExplorationState(mode);
  const entry = useEntryState(Boolean(mode.qa || mode.calibration || mode.preview));
  const route = useUi(store => store.route), selectedId = useUi(store => store.selectedId), activePanel = useUi(store => store.activePanel);
  const selected = LANDMARKS.find(place => place.id === selectedId) ?? null;
  const map = useMapController(stage, selected, data.state.discoveredIds);
  const message = useCallback((text: string) => useUi.getState().announce(text, useSettings.getState().settings.messageDuration * 1000), []);
  const environment = useStageEnvironment(stage, message);
  const motion = useMotionPreferences();
  const audio = useAudio(data.state.settings, entry.entered && !mode.isolated);
  useUiSound(stage, audio.playUi, !mode.isolated && route !== 'calibration');
  const session = useAccountSession({ isolated: mode.isolated, suspended: route === 'calibration', replace: data.replace, message, useGmArchive: data.useGmArchive });
  const previousLocationStatus = useRef(map.location.state.status);
  useEffect(() => {
    const next = map.location.state.status;
    if (entry.entered && !mode.isolated && next !== previousLocationStatus.current && (next === 'denied' || next === 'error')) audio.playUi('error');
    previousLocationStatus.current = next;
  }, [audio.playUi, entry.entered, map.location.state.status]);
  const presentationEnabled = entry.entered && !environment.hidden && route === 'map' && !activePanel && !selectedId;
  const cinematic = useCinematicPresentation(presentationEnabled, data.state.settings.showCinematic);
  const ui = usePageNavigation({ stage, entered: entry.entered, cinematicOpen: Boolean(cinematic), stopFollowing: map.stopFollowing, focusPlace: map.focusPlace });
  const journey = useJourneyActions({ qa: mode.isolated, location: map.location.state, message, playUi: audio.playUi, visual: map.visual, frameDiscovery: map.frameDiscovery });
  const worldPaused = environment.hidden || !entry.entered || Boolean(activePanel) || Boolean(selectedId) || route !== 'map' || Boolean(cinematic);
  // The map pauses behind overlays, but their HUD motion still needs a frame budget.
  useFrameBudgetGovernor(entry.entered && route !== 'calibration');
  const announcement = useAnnounceQueue(worldPaused);
  const qualitySpec = useSettings(store => store.spec);
  usePagePreload(entry.entered && route !== 'calibration');

  const enter = useCallback(() => {
    const track = Math.floor(Math.random() * 3);
    useSettings.getState().update({ track }); audio.start(track); entry.markEntered();
    if (matchMedia('(pointer: coarse)').matches) environment.fullscreen();
  }, [audio.start, entry.markEntered, environment.fullscreen]);
  const loginPrompt = useCallback(() => { ui.closeAll(); journey.clear(); entry.showEntry(); session.clearError(); }, [ui.closeAll, journey.clear, entry.showEntry, session.clearError]);
  const handleLogout = useCallback(async () => { ui.closeAll(); journey.clear(); entry.showEntry(); await session.detach(); }, [ui.closeAll, journey.clear, entry.showEntry, session.detach]);
  const guest = useCallback(() => { session.clearError(); enter(); }, [session.clearError, enter]);
  const reset = useCallback(async () => {
    const snapshot = resetSnapshot(useExploration.getState().state);
    try { await session.resetCloud(snapshot); journey.clear(); ui.closeAll(true); map.resetCamera(); message('探索进度与打卡照片已重置，个人设置已保留'); }
    catch { message('重置失败，原旅途与照片已保留，请重试'); throw new Error('重置失败，请检查网络后重试'); }
  }, [journey.clear, ui.closeAll, map.resetCamera, session.resetCloud, message]);
  const gmCheckIn = useCallback(async (id: string) => {
    const progress = await session.runWrite(token => updateGmProgress(token, { action: 'check-in', landmarkId: id }));
    if (useUi.getState().selectedId === id) ui.closeAll(true);
    journey.discover(id, progress);
  }, [session.runWrite, ui.closeAll, journey.discover]);
  const gmBulk = useCallback(async (action: GmBulkAction) => {
    const progress = await session.runWrite(token => updateGmProgress(token, { action }));
    const previous = useExploration.getState().state.discoveredIds;
    useUi.getState().recordCollection(progress.discoveredIds.filter(id => !previous.includes(id)));
    data.replace({ ...progress, settings: useSettings.getState().settings });
  }, [session.runWrite, data.replace]);
  const gmPreviewFinale = useCallback(() => {
    ui.closeAll();
    useCinematic.getState().enqueue({ type: 'finale', contentId: 'gm-preview', progressDelta: 0, availableAt: performance.now() });
  }, [ui.closeAll]);
  const photo = {
    token: session.token, onLocate: map.locate, onLogin: () => { void session.detach().then(loginPrompt); },
    onSubmit: (prepared: PreparedPhoto, requestId: string, signal: AbortSignal) => session.runWrite(async token => {
      signal.throwIfAborted();
      const id = useUi.getState().selectedId;
      const fix = map.location.state.reading;
      if (!id || !fix) throw new Error('请重新打开点位并定位');
      const eligibility = checkInEligibility(id, map.location.state);
      if (!eligibility.allowed) throw new Error(eligibility.message);
      // GPS receipt uses a monotonic clock; send the equivalent wall-clock age.
      const timestamp = Date.now() - Math.max(0, performance.now() - fix.receivedAt);
      return uploadPhoto(token, id, requestId, prepared, {...fix, timestamp}, signal);
    }),
    onComplete: (result: import('../photos/api').PhotoResult, capture: Blob) => {
      const id = result.record.landmarkId;
      const before = useExploration.getState().state;
      if (useUi.getState().selectedId === id && (before.settings.showCinematic
        || finishedTenSights(LANDMARKS, before.discoveredIds, result.state.discoveredIds))) ui.closeAll(true);
      journey.discover(id, result.state, capture);
    },
    onReconcile: (_ids: string[]) => { /* Cloud progress is read by the account session. */ },
  };
  const clearLocalSave = useCallback(async () => {
    const gm = Boolean(session.account?.gm);
    await session.detach();
    try { if (!gm) data.clearLocalArchive(); }
    catch { throw new Error('当前浏览器不允许清空本机存档，请检查隐私设置'); }
    journey.clear(); ui.closeAll(); map.resetCamera(); entry.showEntry();
    message(gm ? '已退出 GM 测试会话' : mode.isolated ? '演示状态已清空，普通存档未变更' : '已清空本机存档并退出本机会话；云端旅途仍保留');
  }, [session.account?.gm, session.detach, data.clearLocalArchive, journey.clear, ui.closeAll, map.resetCamera, entry.showEntry, message]);
  const exportSave = useCallback(async () => {
    try {
      const url = URL.createObjectURL(new Blob([exportSnapshot(useExploration.getState().state)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = `liyun-${mode.isolated ? 'demo-' : ''}save.json`;
      document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      message('当前旅途已导出');
    } catch { throw new Error('导出失败，请检查浏览器下载权限后重试'); }
  }, [message]);

  const cinematicFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (cinematic && !cinematicFocus.current) cinematicFocus.current = document.activeElement as HTMLElement | null;
  }, [cinematic]);
  const completeCinematic = useCallback((id: number) => {
    useCinematic.getState().complete(id); ui.setRoute('map');
    requestAnimationFrame(() => {
      if (useCinematic.getState().queue.some(item => item.availableAt <= performance.now())) return;
      const previous = cinematicFocus.current; cinematicFocus.current = null;
      const fallback = stage.current?.querySelector<HTMLElement>('[data-testid="dock-collection"], [data-testid="activity-entry"], button');
      (previous?.isConnected && !previous.closest('[inert]') ? previous : fallback)?.focus({ preventScroll: true });
    });
  }, [stage, ui.setRoute]);
  useHotkeys({ onActivities: ui.openActivities, onCollection: () => ui.showPanel('collection'), onCenter: map.center, onFullscreen: environment.fullscreen, onLocate: map.locate }, !worldPaused);
  useQaBridge({ enabled: mode.qa, getCamera: () => map.visual.current.camera, getEvent: () => journey.eventRef.current, setCamera: map.setCamera, select: ui.select, discover: journey.discover, reset, freeze: journey.freeze, showPanel: ui.showPanel, replace: data.replace, clear: journey.clear, closeAll: ui.closeAll, resetCamera: map.resetCamera, setEntered: entry.setEntered, setRoute: ui.setRoute });

  const retained = useRef({ menu: false, settings: false, activity: false, atmosphere: false, cinematic: false });
  retained.current.menu ||= route === 'menu'; retained.current.settings ||= route === 'settings'; retained.current.activity ||= ui.activityOpen;
  retained.current.atmosphere ||= entry.entered && route !== 'calibration'; retained.current.cinematic ||= Boolean(cinematic);
  return { photo, state: data.state, entry, map, environment, motion, audio, session, ui, journey, selected, worldPaused, qualitySpec, announcement, cinematic, retained: retained.current,
    actions: { enter, guest, loginPrompt, logout: handleLogout, reset, gmCheckIn, gmBulk, gmPreviewFinale, clearLocalSave, exportSave, completeCinematic, updateSettings: useSettings.getState().update } };
}
