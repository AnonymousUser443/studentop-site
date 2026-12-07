import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSettings } from '../types';
import type { UiCue } from '../../shared/game-settings.mjs';
import { createSoundEffects } from './soundEffects';
import { useSettings } from '../app/stores/useSettings';

const normalTrack = (value: number) => Math.min(2, Math.max(0, Number.isFinite(value) ? Math.floor(value) : 0));
const normalVolume = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.55));
const finaleTrack = '/assets/audio/feng-ru-song.opus';
type MusicTrack = number | 'finale';

/** Owns exactly one music element. start() must be invoked directly by a user gesture. */
export function useAudio(settings: GameSettings, entered: boolean) {
  const [blocked, setBlocked] = useState(false);
  const [finale, setFinaleMusic] = useState(false);
  const config = useRef({ settings, entered, finale });
  config.current = { settings, entered, finale };
  const element = useRef<HTMLAudioElement | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const effects = useRef<ReturnType<typeof createSoundEffects> | null>(null);
  effects.current ??= createSoundEffects();
  const alive = useRef(true);
  const started = useRef(false);
  const track = useRef<MusicTrack | null>(null);
  const campusPosition = useRef<{ track: number; time: number } | null>(null);
  const fallback = useRef(false);
  const finaleUnavailable = useRef(false);
  const request = useRef(0);
  const fadeFrame = useRef<number | null>(null);
  const resumeWhenVisible = useRef(false);
  const recoverRef = useRef<() => void>(() => undefined);

  const cancelFade = useCallback(() => {
    if (fadeFrame.current !== null) cancelAnimationFrame(fadeFrame.current);
    fadeFrame.current = null;
  }, []);

  const fadeTo = useCallback((target: number, milliseconds = 500, after?: () => void) => {
    cancelFade();
    const audio = element.current;
    if (!audio) return;
    const startVolume = audio.volume;
    const startTime = performance.now();
    const step = (now: number) => {
      if (!alive.current || element.current !== audio) return;
      const fraction = Math.min(1, (now - startTime) / milliseconds);
      audio.volume = normalVolume(startVolume + (target - startVolume) * fraction);
      if (fraction < 1) fadeFrame.current = requestAnimationFrame(step);
      else { fadeFrame.current = null; after?.(); }
    };
    fadeFrame.current = requestAnimationFrame(step);
  }, [cancelFade]);

  const getAudio = useCallback(() => {
    if (element.current) return element.current;
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = 0;
    audio.setAttribute('playsinline', '');
    audio.addEventListener('error', () => {
      if (alive.current && element.current === audio) recoverRef.current();
    });
    element.current = audio;
    return audio;
  }, []);

  const loadTrack = useCallback((number: number) => {
    const audio = getAudio();
    const opus = Boolean(audio.canPlayType('audio/ogg; codecs="opus"'));
    const next: MusicTrack = config.current.finale && opus && !finaleUnavailable.current ? 'finale' : normalTrack(number);
    if (track.current === next && !audio.error) return audio;
    if (next === 'finale' && typeof track.current === 'number') {
      campusPosition.current = { track: track.current, time: audio.currentTime };
    }
    request.current++;
    cancelFade();
    audio.pause();
    audio.volume = 0;
    track.current = next;
    audio.loop = next !== 'finale';
    fallback.current = !opus;
    audio.src = next === 'finale' ? finaleTrack : `/assets/audio/bgm${next + 1}.${fallback.current ? 'mp3' : 'opus'}`;
    audio.load();
    if (typeof next === 'number' && campusPosition.current) {
      const position = campusPosition.current;
      campusPosition.current = null;
      if (position.track === next) audio.currentTime = position.time;
    }
    return audio;
  }, [cancelFade, getAudio]);

  const play = useCallback(() => {
    const audio = element.current;
    if (!audio || !config.current.settings.music || document.hidden) return;
    const token = ++request.current;
    // Invoke play synchronously. Do not await AudioContext.resume before this call.
    const playback = audio.play();
    playback.then(() => {
      if (!alive.current || request.current !== token || element.current !== audio) return;
      setBlocked(false);
      if (document.hidden) { resumeWhenVisible.current = true; audio.pause(); return; }
      fadeTo(normalVolume(config.current.settings.volume));
    }).catch((error: unknown) => {
      if (!alive.current || request.current !== token) return;
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'AbortError') return; // Intentional track change/pause is not a playback denial.
      if (name === 'NotSupportedError') recoverRef.current();
      else setBlocked(true);
    });
  }, [fadeTo]);

  recoverRef.current = () => {
    const audio = element.current;
    if (!audio) return;
    if (track.current === 'finale') {
      finaleUnavailable.current = true;
      loadTrack(config.current.settings.track);
    } else if (typeof track.current === 'number' && !fallback.current) {
      request.current++;
      fallback.current = true;
      audio.src = `/assets/audio/bgm${track.current + 1}.mp3`;
      audio.load();
    } else {
      setBlocked(true);
      return;
    }
    if (started.current && config.current.entered) play();
  };

  const restartFinale = useCallback(() => {
    const audio = element.current;
    if (track.current !== 'finale' || !audio) return;
    audio.currentTime = 0;
    if (audio.paused) play();
  }, [play]);

  const unlockChime = useCallback(() => {
    try {
      const Constructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) return;
      if (!audioContext.current || audioContext.current.state === 'closed') audioContext.current = new Constructor();
      if (audioContext.current.state === 'suspended') void audioContext.current.resume().catch(() => undefined);
    } catch { /* Music remains usable when Web Audio is unavailable. */ }
  }, []);

  const start = useCallback((number?: number) => {
    started.current = true;
    loadTrack(number === undefined ? config.current.settings.track : number);
    if (config.current.settings.uiSound) unlockChime();
    if (config.current.settings.music) { unlockChime(); play(); }
    else setBlocked(false);
  }, [loadTrack, play, unlockChime]);

  useEffect(() => {
    alive.current = true;
    const visibility = () => {
      const audio = element.current;
      if (!audio && !audioContext.current) return;
      if (document.hidden) {
        resumeWhenVisible.current = Boolean(audio && !audio.paused) || resumeWhenVisible.current;
        cancelFade(); audio?.pause(); effects.current?.stop();
        if (audioContext.current?.state === 'running') void audioContext.current.suspend().catch(() => undefined);
      } else if (resumeWhenVisible.current && started.current && config.current.entered && config.current.settings.music) {
        resumeWhenVisible.current = false; unlockChime(); play();
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      alive.current = false; effects.current?.stop(); request.current++; cancelFade();
      document.removeEventListener('visibilitychange', visibility);
      if (element.current) { element.current.pause(); element.current.removeAttribute('src'); element.current.load(); element.current = null; }
      if (audioContext.current && audioContext.current.state !== 'closed') void audioContext.current.close().catch(() => undefined);
      audioContext.current = null; track.current = null;
    };
  }, [cancelFade, play, unlockChime]);

  useEffect(() => {
    if (!entered || !settings.music) {
      resumeWhenVisible.current = false;
      request.current++;
      fadeTo(0, 140, () => element.current?.pause());
      if (!settings.music) setBlocked(false);
      return;
    }
    if (!started.current) return;
    const audio = loadTrack(settings.track);
    if (document.hidden) { resumeWhenVisible.current = true; return; }
    if (audio.paused) {
      if (track.current !== 'finale' || !audio.ended) play();
    }
    else fadeTo(normalVolume(settings.volume), 200);
  }, [settings.track, settings.volume, settings.music, entered, finale, fadeTo, loadTrack, play]);

  useEffect(() => {
    if (!settings.uiSound || settings.volume === 0) effects.current?.stop();
  }, [settings.uiSound, settings.volume]);

  const playUi = useCallback((kind: UiCue = 'confirm') => {
    const readVolume = () => {
      const sound = useSettings.getState().settings;
      return alive.current && sound.uiSound && !document.hidden ? normalVolume(sound.volume) : 0;
    };
    if (readVolume() <= 0) return;
    unlockChime();
    const context = audioContext.current;
    if (!context) return;
    effects.current!.warm(context);
    effects.current!.play(context, kind, readVolume);
  }, [unlockChime]);

  return { blocked, start, playUi, setFinaleMusic, restartFinale };
}

export default useAudio;
