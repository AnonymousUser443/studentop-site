import type { CampusReading } from './location/geolocation';
import type { CheckInEligibility } from './location/checkIn';
import type { QualityPreset, QualitySpec } from './settings/spec';
import type { PhotoCheckInProps } from './photos/PhotoCheckIn';
export type UV = { u: number; v: number };
export type MapCamera = { scale: number; x: number; y: number };
export type Viewport = { width: number; height: number };
export type IconName = 'book' | 'flower' | 'leaf' | 'scroll' | 'people' | 'settings' | 'compass' | 'chest' | 'lake' | 'gate' | 'sport' | 'star' | 'lock' | 'moon' | 'tower' | 'close' | 'sound' | 'fullscreen' | 'plus';
export type Landmark = { id: string; name: string; subtitle: string; uv: UV; icon: IconName; regionId: string; description: string; verse: string; progress: number; checkInRadius: number; isBeacon?: boolean; photos?:{url:string;alt:string}[] };
export type GameSettings = {
  music: boolean; volume: number; track: number;
  /** @deprecated 派生字段：基础预设 low→'low'，high/ultra→'high'。仅兼容旧环境层。 */
  quality: 'high' | 'low';
  reducedMotion: boolean;
  /** 画质预设，见 src/settings/spec.ts */
  qualityPreset: QualityPreset;
  /** custom 覆盖项的原始基底；必须随存档一起保存，避免刷新后回到 high。 */
  baseQualityPreset: Exclude<QualityPreset, 'custom'>;
  qualityOverrides: Partial<QualitySpec>;
  /** 智能稳帧开关。关闭时不采样、不应用会话渲染预算。 */
  autoDegrade: boolean;
  /** 被动降级的来源档位，供设置页"恢复原档"；null 表示未被降级 */
  degradedFrom: 'high' | 'ultra' | null;
  /** 界面音效开关 */
  uiSound: boolean;
  uiSoundChoices: import('../shared/game-settings.mjs').UiSoundChoices;
  /** 减少强闪光（光敏防护） */
  reduceFlash: boolean;
  /** UI 缩放 */
  hudScale: 0.9 | 1 | 1.12;
  dragSensitivity: number;
  zoomLimit: number;
  doubleZoom: 1.2 | 1.45 | 1.8;
  /** 播报停留秒数。 */
  messageDuration: 2.4 | 3.6 | 5;
  showCinematic: boolean;
  redDot: boolean;
};
// Version 3 adds quality presets / auto-degrade / UI prefs on top of the v2 shape.
// playerUV is the virtual exploration avatar; live GPS/heading must never be persisted or synced.
export type ExplorationState = { version: 3; discoveredIds: string[]; unlockedRegionIds: string[]; playerUV: UV; settings: GameSettings };
export type AccountUser = { id: string; nickname: string; studentId: string; uid: string; gm?: true };
export type SceneEvent = { id: number; type: 'discover'; landmarkId: string; from: UV; to: UV; startedAt: number; duration: number };
export type PanelId = 'profile' | 'collection' | 'activities' | null;
export type MapSceneProps = { camera: MapCamera; viewport: Viewport; landmarks: Landmark[]; discoveredIds: string[]; selectedId: string | null; playerUV: UV; liveLocation?: CampusReading | null; locationFresh?: boolean; headingAngle?: number | null; event: SceneEvent | null; reducedMotion: boolean; onCameraChange: (camera: MapCamera) => void; onSelect: (id: string) => void; onVisualPosition?: (uv:UV,camera:MapCamera)=>void; disabled?: boolean; fixedTime?: number; paused?: boolean; paperArrivalKey?: string; paperArrivalPending?: boolean; onPaperArrivalBusy?: (busy: boolean) => void; reduceFlash?: boolean; paperDetail?: 'simple' | 'full' };
export type EffectsProps = { camera: MapCamera; viewport: Viewport; landmarks: Landmark[]; discoveredIds: string[]; event: SceneEvent | null; settings: GameSettings; /** 由 useSettings 解析出的最终画质参数；环境层只读这里 */ spec: QualitySpec; paused: boolean; seed?: number; fixedTime?: number };
export type HudProps = {
  progress: number; collected: number; activePanel: PanelId; selected: Landmark | null; discovered: boolean;
  checkIn: CheckInEligibility | null; state: ExplorationState; landmarks: Landmark[];
  entered: boolean; toast: string | null; isFullscreen: boolean; audioBlocked: boolean; activityReturn: boolean;
  account: AccountUser | null; loginBusy: boolean; loginError: string | null;
  photo: Omit<PhotoCheckInProps,'landmarkId'|'eligibility'>;
  onGmCheckIn?: (id: string) => Promise<void>;
  onPanel: (id: PanelId) => void; onSelect: (id: string) => void; onClose: () => void;
  onExplore: () => void; onLocate: () => void; onSettings: (settings: Partial<GameSettings>) => void;
  onReset: () => void; onFullscreen: () => void; onCenter: () => void; onEnter: () => void;
  onLogin: (nickname: string, studentId: string, password?: string, gm?: boolean) => void; onGuest: () => void;
  onClearLoginError: () => void;
  onLogout: () => void; onLoginPrompt: () => void;
};
