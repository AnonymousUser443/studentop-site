const scope = new URL(self.registration.scope);
const prefix = `riyun-defense:${scope.pathname}:`;
const pinCache = `${prefix}clients`;
const record = new URL('.deck-cache-info', scope).href;
const retention = 30 * 24 * 60 * 60 * 1000;
const preparations = new Map();
const versionPattern = /^[a-f0-9]{24}$/;
const manifestPattern = /^assets\/deck-([a-f0-9]{24})\.json$/;

const address = (path) => new URL(path, scope).href;
const cacheName = (version) => `${prefix}${version}`;
const manifestName = (version) => `assets/deck-${version}.json`;
const clientKey = (id) => address(`.deck-client/${id}`);
const inScope = (url) => url.origin === scope.origin && url.pathname.startsWith(scope.pathname);

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function revisionInfo(version) {
  const response = await caches.match(record, { cacheName: cacheName(version) });
  return response ? response.json() : null;
}

async function revisions() {
  const versions = (await caches.keys()).filter((name) => name.startsWith(prefix))
    .map((name) => name.slice(prefix.length)).filter((version) => versionPattern.test(version));
  return (await Promise.all(versions.map(revisionInfo))).filter(Boolean).sort((a, b) => b.usedAt - a.usedAt);
}

async function bindClient(id, version) {
  if (id) await (await caches.open(pinCache)).put(clientKey(id), new Response(version));
}

async function boundVersion(id) {
  const binding = id && await caches.match(clientKey(id), { cacheName: pinCache });
  return binding ? binding.text() : '';
}

async function prune() {
  const clients = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
    .filter((client) => inScope(new URL(client.url)));
  const pins = await caches.open(pinCache);
  const liveKeys = new Set(clients.map((client) => clientKey(client.id)));
  await Promise.all((await pins.keys()).filter((key) => !liveKeys.has(key.url)).map((key) => pins.delete(key)));
  const liveVersions = new Set(await Promise.all(clients.map((client) => boundVersion(client.id))));
  const old = (await revisions()).filter(({ version }) => !liveVersions.has(version) && !preparations.has(version));
  const recent = old.filter(({ complete, usedAt }) => complete && Date.now() - usedAt < retention).slice(0, 2);
  await Promise.all(old.filter((entry) => entry.complete ? !recent.includes(entry) : Date.now() - entry.usedAt >= retention)
    .map(({ version }) => caches.delete(cacheName(version))));
}

function assetResponse(entry) {
  return fetch(address(entry.path), {
    cache: 'reload', integrity: entry.integrity, signal: AbortSignal.timeout(180_000),
  }).then((response) => {
    if (response.status !== 200 || response.redirected) throw new Error(`资源不可用 ${entry.path}`);
    return response;
  });
}

async function prepare(version, report) {
  const cache = await caches.open(cacheName(version));
  const manifestUrl = address(manifestName(version));
  const previous = await revisionInfo(version);
  const existingManifest = await cache.match(manifestUrl);
  const manifestResponse = existingManifest ?? await fetch(manifestUrl, { cache: 'no-store', signal: AbortSignal.timeout(30_000) });
  if (!manifestResponse.ok) throw new Error('无法读取演示资源清单');
  const { assets, version: actualVersion } = await manifestResponse.clone().json();
  if (actualVersion !== version || !assets.length || assets.some(({ path, integrity, bytes }) =>
    !inScope(new URL(address(path))) || !/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity) || !Number.isInteger(bytes))) {
    throw new Error('演示资源清单版本有误');
  }
  await cache.put(manifestUrl, manifestResponse);
  const total = assets.reduce((sum, { bytes }) => sum + bytes, 0);
  const present = new Set((await cache.keys()).map(({ url }) => url));
  const missing = assets.filter(({ path }) => !present.has(address(path)));
  const available = total - missing.reduce((sum, { bytes }) => sum + bytes, 0);
  let loaded = available;
  let downloaded = 0;
  report({ loaded, total });
  const writeInfo = (complete) => cache.put(record, Response.json({ version, usedAt: Date.now(), complete }));
  if (missing.length) {
    await writeInfo(false);
    const brothers = await Promise.all((await revisions()).filter((item) => item.version !== version && item.complete).map(async (item) => {
      const name = cacheName(item.version);
      const response = await caches.match(address(manifestName(item.version)), { cacheName: name });
      const oldAssets = response ? (await response.json()).assets : [];
      return [name, new Map(oldAssets.map(({ path, integrity }) => [path, integrity]))];
    }));
    let failure;
    async function loadBatch() {
      while (missing.length && !failure) {
        const entry = missing.shift();
        try {
          let response;
          for (const [name, hashes] of brothers) {
            if (hashes.get(entry.path) === entry.integrity) response = await caches.match(address(entry.path), { cacheName: name });
            if (response) break;
          }
          if (!response) {
            response = await assetResponse(entry);
            downloaded += entry.bytes;
          }
          await cache.put(address(entry.path), response);
          loaded += entry.bytes;
          report({ loaded, total });
        } catch (error) {
          failure = error;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(missing.length, 5) }, loadBatch));
    if (failure) throw failure;
  }
  await writeInfo(true);
  return { reused: Boolean(previous?.complete && !downloaded), total };
}

self.addEventListener('message', (event) => {
  const client = event.source;
  const port = event.ports[0];
  const version = event.data?.version;
  if (event.data?.type !== 'prepare' || !port || !client?.url || !versionPattern.test(version) || !inScope(new URL(client.url))) return;
  if (!preparations.has(version)) {
    const listeners = new Set();
    const task = prepare(version, (status) => listeners.forEach((listener) => listener.postMessage({ type: 'progress', ...status })));
    preparations.set(version, { task, listeners });
  }
  const { task, listeners } = preparations.get(version);
  listeners.add(port);
  event.waitUntil((async () => {
    try {
      const status = await task;
      await bindClient(client.id, version);
      port.postMessage({ type: 'ready', ...status });
      await prune().catch(() => {});
    } catch (error) {
      port.postMessage({ type: 'error', message: String(error?.message ?? error) });
    } finally {
      preparations.delete(version);
      listeners.delete(port);
      port.close();
    }
  })());
});

async function openDeck(event) {
  try {
    const response = await fetch(event.request, { cache: 'no-store', signal: AbortSignal.timeout(12_000) });
    if (response.ok) {
      const html = await response.clone().text();
      const path = /<meta name="deck-manifest" content="([^"]+)"/.exec(html)?.[1];
      const version = path && manifestPattern.exec(path)?.[1];
      if (version) await bindClient(event.resultingClientId, version);
      return response;
    }
    if (response.status < 500) return response;
  } catch {
    // An offline reload opens a completely prepared edition.
  }
  for (const { complete, version } of await revisions()) {
    if (!complete) continue;
    const response = await caches.match(scope.href, { cacheName: cacheName(version) });
    if (response) {
      await bindClient(event.resultingClientId, version);
      return response;
    }
  }
  return new Response('演示资源尚未完整缓存，请联网后重试。', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

async function withRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const blob = await response.blob();
  const size = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = Math.min(size - 1, match[1] && match[2] ? Number(match[2]) : size - 1);
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Type': blob.type || 'video/mp4',
    },
  });
}

async function serveAsset(request, clientId) {
  const version = await boundVersion(clientId);
  if (version) {
    const cached = await caches.match(request.url, { cacheName: cacheName(version) });
    if (cached) {
      const range = request.headers.get('Range');
      return range ? withRange(cached, range) : cached;
    }
  }
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !inScope(url)) return;
  if (request.mode === 'navigate' && [scope.pathname, `${scope.pathname}index.html`].includes(url.pathname)) {
    event.respondWith(openDeck(event));
  } else if (event.clientId && /^(assets|fonts|media|emblems)\//.test(url.pathname.slice(scope.pathname.length))) {
    event.respondWith(serveAsset(request, event.clientId));
  }
});
