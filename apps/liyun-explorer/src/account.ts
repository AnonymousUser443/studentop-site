import type { AccountUser, ExplorationState } from './types';
import { START_UV } from './data';
import {KNOWN_ANCHORS} from './content/catalog';
import { sanitizeSettings } from './app/stores/useSettings';
import { deviceCredential } from './deviceCredential';

// 账号与进度同步客户端。所有请求走同源 /api/*（开发经 Vite 反代，生产经 nginx 反代）。
// 任何网络失败都向上抛出，由调用方决定是降级为「游客/本机存档」还是给出提示。

export type CheckinRecord = { landmarkId: string; discoveredAt: string };
export type ServerProgress = { state: ExplorationState | null; checkins: CheckinRecord[]; updatedAt: string | null };
export type LoginResult = { token: string; user: AccountUser };

export const SESSION_KEY = 'liyun.session.v1';
const GM_SESSION_KEY = 'liyun.session.gm.v1';

const API_BASE = '/api';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); this.name = 'ApiError'; }
}

export const isAuthError = (error: unknown) => error instanceof ApiError && error.status === 401;

export function readToken(): string | null {
  try { return localStorage.getItem(SESSION_KEY); }
  catch { return null; }
}

export function readGmSession(): boolean {
  try { return Boolean(readToken() && localStorage.getItem(GM_SESSION_KEY) === 'true'); }
  catch { return false; }
}

export function writeToken(token: string | null, gm = false): void {
  try {
    if (gm && token) localStorage.setItem(GM_SESSION_KEY, 'true');
    else localStorage.removeItem(GM_SESSION_KEY);
    if (token) localStorage.setItem(SESSION_KEY, token);
    else localStorage.removeItem(SESSION_KEY);
  }
  catch { /* 隐私模式下会话仅存活于内存 */ }
}

type ApiOptions = { method?: string; token?: string | null; body?: unknown; signal?: AbortSignal };

async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', token, body, signal } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: 'same-origin', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal });
  }
  catch (error) {
    // 后端不可达（未部署 / 网络断开 / 静态托管无接口）时原样抛出，便于上层降级。
    throw error;
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; }
  catch { data = null; }
  if (!res.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
      ? (data as { error: string }).error
      : `请求失败（${res.status}）`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export function login(nickname: string, studentId: string, password: string, gm = false): Promise<LoginResult> {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128 || /[\u0000-\u001f\u007f]/.test(password)) return Promise.reject(new ApiError(400, '访问口令须为 8–128 个字符，且不能含控制字符'));
  if (typeof location !== 'undefined' && location.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return Promise.reject(new ApiError(400, '账号登录仅支持 HTTPS（本机开发除外）'));
  return api<LoginResult>(gm ? '/auth/gm-login' : '/auth/login', { method: 'POST', body: { nickname, studentId, password } });
}

export async function loginWithDevice(nickname: string, studentId: string): Promise<LoginResult> {
  const id = studentId.trim();
  const credential = await deviceCredential(id).catch(() => {
    throw new ApiError(400, '浏览器无法保存本机凭据，请允许站点存储，或先以游客身份进入');
  });
  try {
    return await login(nickname, id, credential);
  } catch (error) {
    if (isAuthError(error)) throw new ApiError(401, '此 ID 已有关联存档，请回到原浏览器，或用旧账号入口登录');
    throw error;
  }
}

export function logout(token: string): Promise<{ ok: boolean }> {
  return api('/auth/logout', { method: 'POST', token });
}

export function fetchMe(token: string, signal?: AbortSignal): Promise<{ user: AccountUser }> {
  return api('/auth/me', { token, signal });
}

export async function fetchProgress(token: string, signal?: AbortSignal): Promise<ServerProgress> {
  const data = await api<ServerProgress>('/progress', { token, signal });
  const state = data.state ? sanitizeCloudState(data.state) : null;
  const ids = new Set(state?.discoveredIds ?? []);
  return {
    state,
    checkins: Array.isArray(data.checkins) ? data.checkins.filter(c => c && ids.has(c.landmarkId) && typeof c.discoveredAt === 'string' && Number.isFinite(Date.parse(c.discoveredAt))).map(c => ({ landmarkId: c.landmarkId, discoveredAt: new Date(c.discoveredAt).toISOString() })) : [],
    updatedAt: typeof data.updatedAt === 'string' && Number.isFinite(Date.parse(data.updatedAt)) ? new Date(data.updatedAt).toISOString() : null,
  };
}

const record = (value: unknown): Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

// Send only public anchors, never an arbitrary/live-GPS-derived UV or unknown nested fields.
export function sanitizeCloudState(value: unknown): ExplorationState {
  const raw = record(value);
  const known = new Set(Object.keys(KNOWN_ANCHORS));
  const isReal = raw.version === 2 || raw.version === 3;
  const discoveredIds = isReal && Array.isArray(raw.discoveredIds)
    ? [...new Set(raw.discoveredIds.filter((id: unknown): id is string => typeof id === 'string' && known.has(id)))] : [];
  const point = record(raw.playerUV);
  const anchor = isReal ? [START_UV, ...discoveredIds.map(id=>KNOWN_ANCHORS[id])].find(p => p.u === point.u && p.v === point.v) : undefined;
  const s = record(raw.settings);
  const knownRegions = new Set(Object.keys(KNOWN_ANCHORS));
  const unlockedRegionIds = raw.version === 3 && Object.hasOwn(raw, 'unlockedRegionIds')
    ? [...new Set((Array.isArray(raw.unlockedRegionIds) ? raw.unlockedRegionIds : [])
      .filter((id: unknown): id is string => typeof id === 'string' && knownRegions.has(id)))]
    : [...discoveredIds];
  // 所有设置字段在共享白名单声明，浏览器与服务端使用同一份清洗契约。
  return {
    version: 3, discoveredIds, unlockedRegionIds,
    playerUV: { ...(anchor ?? START_UV) },
    settings: sanitizeSettings(s),
  };
}

export function saveProgress(token: string, state: ExplorationState, signal?: AbortSignal): Promise<{ updatedAt: string }> {
  return api('/progress', { method: 'PUT', token, body: { state: sanitizeCloudState(state) }, signal });
}
export async function resetCloudProgress(token:string):Promise<ExplorationState> {
  const result=await api<{state:ExplorationState}>('/progress/reset',{method:'POST',token});
  return sanitizeCloudState(result.state);
}

export type GmBulkAction = 'unlock-map' | 'check-in-all';

export async function updateGmProgress(token: string, command: { action: 'check-in'; landmarkId: string } | { action: GmBulkAction }): Promise<ExplorationState> {
  const { state } = await api<{ state: ExplorationState }>('/internal/progress', { method: 'POST', token, body: command });
  if (state?.version !== 3) throw new Error('内测进度响应异常，请重试');
  const progress = sanitizeCloudState(state);
  if (command.action === 'check-in' && !progress.discoveredIds.includes(command.landmarkId)) throw new Error('模拟打卡结果异常，请重试');
  return progress;
}
