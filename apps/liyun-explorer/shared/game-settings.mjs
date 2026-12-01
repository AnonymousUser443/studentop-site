// Fixed IDs are shared by the browser, save sanitizer, and local asset converter.
const cue = (label, maxSeconds, clips) => ({ label, maxSeconds, clips: clips.map(([id, title, source]) => ({ id, title, source })) });
export const UI_CUES = {
  confirm: cue('普通点击', .34, [['click-jade','玉扣轻点','GeneralClick 1'],['click-paper','清脆落笔','GeneralClick 3'],['click-wood','短促木音','GeneralClick 5']]),
  hover: cue('悬停提示', .23, [['hover-tap','轻拨','SmallTabClick'],['hover-tick','细响','Beep 1']]),
  open: cue('打开面板', .8, [['open-scroll','展开卷轴','GeneralOpen'],['open-menu','开启手札','MenuOpen']]),
  cancel: cue('返回与关闭', .65, [['close-scroll','合上卷轴','GeneralReturn'],['close-menu','收起手札','MenuClose']]),
  tab: cue('切换分类与翻页', .55, [['tab-soft','轻翻','TabClick 2'],['tab-paper','纸页','PageFlip 1']]),
  toggle: cue('开关与选项', .34, [['toggle-jade','扣合','SwitchOn'],['toggle-soft','轻触','SwitchOff']]),
  adjust: cue('滑杆调整', .27, [['adjust-step','刻度轻点','GeneralClick 2'],['adjust-tick','刻度短响','GeneralClick 4']]),
  map: cue('地图缩放、定位与地标', .4, [['map-pin','地图落点','MapClick'],['map-guide','导航提示','QuestNavigate']]),
  reward: cue('打卡成功与奖励', 1.45, [['reward-stamp','落印','Obtained 1'],['reward-gem','拾得','Obtained 2']]),
  complete: cue('集齐地标', 2.4, [['complete-quest','终章 · 结成','QuestComplete'],['complete-rank','终章 · 进阶','BattlePassLevelUp']]),
  error: cue('操作未完成', .55, [['error-soft','低声提醒','Beep 2'],['error-hint','短提示','Hint']]),
};
export const UI_CUE_KEYS = Object.keys(UI_CUES);
export const isUiCue = value => typeof value === 'string' && Object.hasOwn(UI_CUES, value);

/** Omit the rotation default and unknown IDs from old, imported or remote saves. */
export function sanitizeUiSoundChoices(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(UI_CUE_KEYS.flatMap(kind => UI_CUES[kind].clips.some(clip => clip.id === raw[kind]) ? [[kind, raw[kind]]] : []));
}

// Browser and zero-dependency Node API share this strict, environment-free whitelist.
export const DEFAULT_SETTINGS = {
  music: true, volume: 0.35, track: 0, quality: 'high', reducedMotion: false,
  qualityPreset: 'high', baseQualityPreset: 'high', qualityOverrides: {}, autoDegrade: true, degradedFrom: null,
  uiSound: true, uiSoundChoices: {}, reduceFlash: false, hudScale: 1,
  dragSensitivity: 1, zoomLimit: 2.7, doubleZoom: 1.45,
  messageDuration: 3.6, showCinematic: true, redDot: true,
};
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {};
const num = (value, min, max) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : undefined;
const pick = (value, choices) => typeof value === 'string' && choices.includes(value) ? value : undefined;

export function sanitizeSettings(raw) {
  const input = record(raw), d = DEFAULT_SETTINGS;
  const preset = input.qualityPreset ?? (input.quality === 'low' ? 'low' : d.qualityPreset);
  const validPreset = pick(preset, ['low', 'high', 'ultra', 'custom']) ?? d.qualityPreset;
  const baseQualityPreset = validPreset === 'custom'
    ? pick(input.baseQualityPreset, ['low', 'high', 'ultra']) ?? d.baseQualityPreset
    : validPreset;
  return {
    music: typeof input.music === 'boolean' ? input.music : d.music,
    volume: num(input.volume, 0, 1) ?? d.volume,
    track: Number.isInteger(input.track) && input.track >= 0 && input.track <= 2 ? input.track : d.track,
    quality: baseQualityPreset === 'low' ? 'low' : 'high',
    reducedMotion: typeof input.reducedMotion === 'boolean' ? input.reducedMotion : d.reducedMotion,
    qualityPreset: validPreset,
    baseQualityPreset,
    qualityOverrides: sanitizeOverrides(input.qualityOverrides),
    autoDegrade: typeof input.autoDegrade === 'boolean' ? input.autoDegrade : d.autoDegrade,
    degradedFrom: pick(input.degradedFrom, ['high', 'ultra']) ?? null,
    uiSound: typeof input.uiSound === 'boolean' ? input.uiSound : d.uiSound,
    uiSoundChoices: sanitizeUiSoundChoices(input.uiSoundChoices),
    reduceFlash: typeof input.reduceFlash === 'boolean' ? input.reduceFlash : d.reduceFlash,
    hudScale: [0.9, 1, 1.12].includes(input.hudScale) ? input.hudScale : d.hudScale,
    dragSensitivity: num(input.dragSensitivity, 0.6, 2) ?? d.dragSensitivity,
    zoomLimit: num(input.zoomLimit, 1.5, 4) ?? d.zoomLimit,
    doubleZoom: [1.2, 1.45, 1.8].includes(input.doubleZoom) ? input.doubleZoom : d.doubleZoom,
    messageDuration: [2.4, 3.6, 5].includes(input.messageDuration) ? input.messageDuration : d.messageDuration,
    showCinematic: typeof input.showCinematic === 'boolean' ? input.showCinematic : d.showCinematic,
    redDot: typeof input.redDot === 'boolean' ? input.redDot : d.redDot,
  };
}

function sanitizeOverrides(raw) {
  const source = record(raw), out = {};
  for (const [key, min, max, rounded] of [
    ['pixelDensity', .75, 2, false], ['fogFps', 10, 60, true], ['lightFps', 10, 60, true],
    ['leafCount', 0, 40, true], ['moteCount', 0, 80, true], ['inkLayers', 0, 2, true],
    ['backdropBlur', 0, 24, true], ['glowLayers', 1, 3, true],
  ]) {
    const value = num(source[key], min, max);
    if (value !== undefined) out[key] = rounded ? Math.round(value) : value;
  }
  const fidelity = pick(source.inkRevealFidelity, ['simple', 'full']);
  if (fidelity) out.inkRevealFidelity = fidelity;
  if (typeof source.cssAmbient === 'boolean') out.cssAmbient = source.cssAmbient;
  const shadow = pick(source.dropShadows, ['flat', 'soft', 'rich']);
  if (shadow) out.dropShadows = shadow;
  return out;
}
