import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createServer as createVite } from 'vite';
import { createApiServer, GM_NICKNAME, GM_STUDENT_ID } from '../server/server.mjs';
import { openStore } from '../server/store.mjs';
import { createInternalTestingProfile, loadInternalTestingProfile } from '../server/internal-testing.mjs';

const host = '127.0.0.1';
const port = 5175;
const origin = `http://${host}:${port}`;

if (process.argv.length === 3 && process.argv[2] === '--init') {
  const input = createInterface({ input: process.stdin, terminal: false, crlfDelay: Infinity });
  let password;
  for await (const line of input) { password = line; break; }
  createInternalTestingProfile(password);
} else if (process.argv.length !== 2) {
  throw new Error('理韵内测启动参数无效');
}

const internalTesting = loadInternalTestingProfile();
const store = openStore({ dataDir: internalTesting.dataDir });
let api, vite, closing;
function close() {
  closing ??= (async () => {
    try { await vite?.close(); }
    finally {
      api?.closeAllConnections();
      if (api?.listening) await new Promise(resolve => api.close(resolve));
      store.close();
    }
  })();
  return closing;
}

try {
  await store.upsertUser({ studentId: GM_STUDENT_ID, nickname: GM_NICKNAME, password: internalTesting.accountPassword });
  if (process.argv[2] === '--init') console.log('理韵内测配置与 GM 账号已创建');
  else {
    api = createApiServer(store, { production: false, publicOrigin: origin, internalTesting });
    api.listen(0, host);
    await once(api, 'listening');
    const target = { target: `http://${host}:${api.address().port}`, changeOrigin: true };
    vite = await createVite({
      root: fileURLToPath(new URL('../', import.meta.url)),
      mode: 'internal',
      server: { host, port, strictPort: true, proxy: { '/api/editor': target, '/api/content': target, '/api': target } },
    });
    await vite.listen();
    console.log(`理韵寻踪内部测试 · ${origin}/`);
    process.once('SIGINT', () => { void close(); });
    process.once('SIGTERM', () => { void close(); });
  }
} catch (error) {
  await close();
  throw error;
} finally {
  if (process.argv[2] === '--init') await close();
}
