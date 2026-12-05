import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';
import { AccountError, openStore, sha256, validatePassword } from './store.mjs';
import { PHOTO_RADII, PhotoError, readPhotoUpload, validateArrival, validateCaptureTime, jpegPreview, photoTarget } from './photos.mjs';
import { currentPublication } from './published-content.mjs';
import { readProductionGm } from './production-gm.mjs';

export const GM_STUDENT_ID = '1145141919810';
export const GM_NICKNAME = 'Aiden';

const HOST = process.env.LIYUN_API_HOST ?? '127.0.0.1';
const PORT = Number(process.env.LIYUN_API_PORT ?? process.env.PORT ?? 8787);
const DATA_DIR = process.env.LIYUN_DATA_DIR ?? fileURLToPath(new URL('./data', import.meta.url));
class HttpError extends Error {
  constructor(status, message, retryAfter) { super(message); this.status = status; this.retryAfter = retryAfter; }
}
const sendJson = (res, status, payload, retryAfter) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}) });
  res.end(body);
};
async function readJson(req, limit) {
  const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, '请求须使用 application/json');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= limit) chunks.push(chunk); // Bound memory while draining an oversized body.
  }
  if (size > limit) throw new HttpError(413, '请求体过大');
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, '请求体不是有效 JSON'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, '请求体必须是 JSON 对象');
  return body;
}
const cleanText = (raw, label, max) => {
  if (typeof raw !== 'string') throw new HttpError(400, label + '必须是字符串');
  const s = raw.trim();
  if (!s || s.length > max || /[\u0000-\u001f\u007f]/.test(s)) throw new HttpError(400, label + '不能为空、过长或含控制字符');
  return s;
};
const bearer = req => /^Bearer +([A-Za-z0-9_-]{43})$/i.exec(req.headers.authorization ?? '')?.[1] ?? null;
const loopbackOrigin = value => {
  try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) && u.origin === value; }
  catch { return false; }
};
function configureOrigin(value, production) {
  if (!value) { if (production) throw new Error('LIYUN_PUBLIC_ORIGIN must be explicitly configured in production'); return null; }
  let url;
  try { url = new URL(value); } catch { throw new Error('Invalid LIYUN_PUBLIC_ORIGIN'); }
  if (url.origin !== value || url.username || url.password || (url.protocol !== 'https:' && !(loopbackOrigin(value) && !production))) throw new Error('LIYUN_PUBLIC_ORIGIN must be an exact HTTPS origin, including the public port, without a trailing slash');
  return value;
}
function configureDevelopmentOrigin(value, production, publicOrigin) {
  if (!value) return null;
  if (production || publicOrigin) throw new Error('LIYUN_DEV_PUBLIC_ORIGIN is only allowed for local development');
  if (typeof value !== 'string' || value.includes('*')) throw new Error('LIYUN_DEV_PUBLIC_ORIGIN must be one exact HTTPS origin');
  return configureOrigin(value, true);
}
function guardOrigin(req, origin, method, developmentOrigin) {
  const actual = req.headers.origin;
  const permitted = origin ? actual === origin : loopbackOrigin(actual) || Boolean(developmentOrigin && actual === developmentOrigin);
  if (req.headers['sec-fetch-site'] === 'cross-site' || (actual !== undefined && !permitted)) throw new HttpError(403, '仅允许同源访问');
  if (origin && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && actual !== origin) throw new HttpError(403, '修改请求须带正确 Origin');
}
// Bounded in-memory throttling. Proxy headers are not trusted; nginx peers share the IP bucket.
function loginThrottle(now) {
  const buckets = new Map();
  const get = key => {
    const at = now();
    for (const [id, b] of buckets) if (b.until <= at) buckets.delete(id);
    if (!buckets.has(key)) {
      if (buckets.size >= 1000) throw new HttpError(429, '登录请求过多，请稍后再试', 300);
      buckets.set(key, { count: 0, until: at + 300000 });
    }
    return buckets.get(key);
  };
  return {
    check(key, max) { const b = get(key); if (b.count >= max) throw new HttpError(429, '登录失败次数过多，请稍后再试', Math.max(1, Math.ceil((b.until - now()) / 1000))); },
    fail(key) { get(key).count += 1; }, clear(key) { buckets.delete(key); },
  };
}
// Keep the worker pool and memory bounded, including when many first-time
// visitors log in together. A single account may have only one accepted job,
// so concurrent requests cannot bypass its failed-attempt window.
function loginQueue() {
  let active = 0;
  const waiting = [], accounts = new Set();
  return async (key, run) => {
    if (accounts.has(key)) throw new HttpError(429, '账号正在登录，请稍后重试', 1);
    if (waiting.length >= 24) throw new HttpError(503, '登录请求较多，请稍后重试', 2);
    accounts.add(key);
    if (active < 2) active++;
    else await new Promise(resolve => waiting.push(resolve));
    try { return await run(); }
    finally {
      accounts.delete(key);
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
}
export function createApiServer(ordinaryStore, { publicOrigin = process.env.LIYUN_PUBLIC_ORIGIN, production = process.env.NODE_ENV === 'production', developmentOrigin = null, now = Date.now, internalTesting = null, productionGm = null } = {}) {
  const allowedOrigin = configureOrigin(publicOrigin, production);
  const allowedDevelopmentOrigin = configureDevelopmentOrigin(developmentOrigin,production,allowedOrigin);
  if (internalTesting && (production || !loopbackOrigin(allowedOrigin))) throw new Error('Internal testing requires an explicit loopback origin');
  if (productionGm && (!production || productionGm.store === ordinaryStore)) throw new Error('Production GM requires a separate store');
  const account = (user, gm) => gm ? { ...user, gm: true } : user;
  const throttle = loginThrottle(now);
  const queueLogin = loginQueue();
  let activeUploads = 0;
  const server = createServer(async (req, res) => {
    try {
      const route = new URL(req.url ?? '/', 'http://localhost').pathname;
      const method = req.method ?? 'GET';
      if (method === 'GET' && route === '/api/health') return sendJson(res, 200, { ok: true });
      guardOrigin(req, allowedOrigin, method, allowedDevelopmentOrigin);
      if (internalTesting && method === 'GET' && route === '/api/content/published') return sendJson(res, 200, { published: currentPublication() });
      if (method === 'POST' && (route === '/api/auth/login' || route === '/api/auth/gm-login')) {
        const gmRequest = route === '/api/auth/gm-login';
        if (gmRequest && !productionGm) throw new HttpError(404, '接口不存在');
        const peerKey = 'peer:' + sha256(req.socket.remoteAddress ?? 'unknown');
        let accountKey;
        try {
          throttle.check(peerKey, 600);
          const body = await readJson(req, 8 * 1024);
          const nickname = cleanText(body.nickname, '昵称', 24);
          const studentId = cleanText(body.studentId, '学号 / 游戏 ID', 32);
          accountKey = (gmRequest ? 'gm:' : 'account:') + sha256(studentId);
          // Recheck after parsing, and again when a queued login starts.
          throttle.check(peerKey, 600); throttle.check(accountKey, 5);
          validatePassword(body.password);
          return await queueLogin(accountKey, async () => {
            if (res.destroyed) return;
            throttle.check(peerKey, 600); throttle.check(accountKey, 5);
            const gmLogin = studentId === GM_STUDENT_ID;
            const profile = gmRequest ? productionGm : internalTesting;
            if ((gmRequest && !gmLogin) || (profile && !await profile.accepts(body.password))) throw new HttpError(401, '访问口令不正确');
            if (res.destroyed) return;
            const privileged = gmLogin && Boolean(profile);
            const loginStore = privileged && productionGm ? productionGm.store : ordinaryStore;
            const user = await loginStore.upsertUser({ nickname: privileged ? GM_NICKNAME : nickname, studentId, password: profile?.accountPassword ?? body.password });
            if (res.destroyed) return;
            const token = loginStore.createSession(user.id);
            throttle.clear(accountKey);
            return sendJson(res, 200, { token, user: account(user, privileged) });
          });
        } catch (error) {
          if ([400, 401, 413, 415, 423].includes(error.status)) { throttle.fail(peerKey); if (accountKey) throttle.fail(accountKey); }
          throw error;
        }
      }
      const token = bearer(req);
      const regular = ordinaryStore.resolveSession(token);
      const gmSession = !regular && productionGm?.store.resolveSession(token);
      const session = regular || gmSession;
      if (!session) throw new HttpError(401, '未登录或登录已过期');
      const store = gmSession && productionGm ? productionGm.store : ordinaryStore;
      const isGm = session.user.studentId === GM_STUDENT_ID && Boolean(internalTesting || gmSession);
      if (method === 'POST' && route === '/api/auth/logout') { store.deleteSession(token); return sendJson(res, 200, { ok: true }); }
      if (method === 'GET' && route === '/api/auth/me') return sendJson(res, 200, { user: account(session.user, isGm) });
      if ((internalTesting || productionGm) && method === 'POST' && route === '/api/internal/progress') {
        if (!isGm) throw new HttpError(403, '仅 GM 测试账号可修改测试进度');
        const body = await readJson(req, 1024);
        if (!store.resolveSession(bearer(req))) throw new HttpError(401, '登录已过期，请重新登录');
        if (body.action === 'check-in') {
          const landmarkId = cleanText(body.landmarkId, '地标', 48);
          if (!photoTarget(landmarkId)) throw new HttpError(400, '未知打卡点位');
          return sendJson(res, 200, { state: store.commitTestProgress(session.userId, { landmarkIds: [landmarkId], regionIds: [landmarkId], moveTo: landmarkId }) });
        }
        if (body.action === 'unlock-map' || body.action === 'check-in-all') {
          const regionIds = currentPublication()?.document.sites.map(site => site.id) ?? Object.keys(PHOTO_RADII);
          const landmarkIds = body.action === 'check-in-all' ? regionIds : [];
          return sendJson(res, 200, { state: store.commitTestProgress(session.userId, { landmarkIds, regionIds }) });
        }
        throw new HttpError(400, '未知内测操作');
      }
      if (method === 'GET' && route === '/api/photo-checkins') return sendJson(res, 200, { records:store.getPhotoCheckins(session.userId) });
      const photoImage = /^\/api\/photo-checkins\/([a-f0-9-]{36})\/image$/.exec(route);
      if (method === 'GET' && photoImage) {
        const image = store.getPhotoImage(session.userId,photoImage[1]);
        if (!image) throw new HttpError(404,'照片不存在或不属于当前账号');
        const fallback = new URL(req.url,'http://localhost').searchParams.get('format') === 'jpeg';
        const bytes = fallback && image.mimeType !== 'image/jpeg' ? await jpegPreview(image.bytes) : image.bytes;
        const mime = fallback ? 'image/jpeg' : image.mimeType;
        res.writeHead(200,{'Content-Type':mime,'Content-Length':bytes.length,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});
        return res.end(bytes);
      }
      if (method === 'POST' && route === '/api/photo-checkins') {
        if (activeUploads >= 4) throw new HttpError(429,'上传繁忙，请稍后重试',3);
        activeUploads++;
        const receivedAt = now();
        const epoch = store.photoEpoch(session.userId);
        try {
          const {metadata,image} = await readPhotoUpload(req);
          // Recheck after reading the body: a concurrent logout must not commit.
          if (!store.resolveSession(bearer(req))) throw new HttpError(401,'登录已过期，请重新登录');
          if (!store.hasPhotoRequest(session.userId,metadata.requestId)) {
            validateCaptureTime(metadata.capturedAt,receivedAt);
            validateArrival(metadata.landmarkId,metadata.location,receivedAt);
          }
          const result = store.commitPhotoCheckin(session.userId,{landmarkId:metadata.landmarkId,requestId:metadata.requestId,image,epoch});
          return sendJson(res,result.replayed ? 200 : 201,result);
        } finally { activeUploads--; }
      }
      if (method === 'POST' && route === '/api/progress/reset') return sendJson(res,200,{state:store.resetProgress(session.userId)});
      if (method === 'GET' && route === '/api/progress') {
        const progress = store.getProgress(session.userId);
        return sendJson(res, 200, { state: progress ? progress.state : null, checkins: store.getCheckins(session.userId), updatedAt: progress ? progress.updatedAt : null });
      }
      if (method === 'PUT' && route === '/api/progress') {
        const body = await readJson(req, 256 * 1024);
        let updatedAt;
        try { updatedAt = store.saveProgress(session.userId, body.state); }
        catch (error) { if (error instanceof TypeError) throw new HttpError(400, 'state 必须是 version 1 或 2 的对象'); throw error; }
        return sendJson(res, 200, { updatedAt });
      }
      return sendJson(res, 404, { error: '接口不存在' });
    } catch (error) {
      if (error instanceof HttpError || error instanceof AccountError || error instanceof PhotoError) return sendJson(res, error.status, { error: error.message }, error.retryAfter);
      console.error('[liyun-account] request failed'); // Never log bodies, tokens, credentials or DB contents.
      return sendJson(res, 500, { error: '服务内部错误' });
    }
  });
  server.requestTimeout = 60000; server.headersTimeout = 10000; server.maxHeadersCount = 50;
  return server;
}
export function startAccountServer() {
  const production = process.env.NODE_ENV === 'production';
  configureOrigin(process.env.LIYUN_PUBLIC_ORIGIN, production);
  const gm = production ? readProductionGm(DATA_DIR) : null;
  const store = openStore({ dataDir: DATA_DIR });
  const productionGm = gm ? { ...gm, store: openStore({ dataDir: gm.directory }) } : null;
  const server = createApiServer(store,{developmentOrigin:process.env.LIYUN_DEV_PUBLIC_ORIGIN, productionGm});
  server.listen(PORT, HOST, () => console.log('[liyun-account] listening on loopback port ' + PORT));
  const shutdown = () => { server.close(() => { productionGm?.store.close(); store.close(); process.exit(0); }); };
  process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
  return server;
}
const isMain = (() => { try { return Boolean(process.argv[1]) && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; } })();
if (isMain) startAccountServer();
