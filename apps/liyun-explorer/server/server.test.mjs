import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openStore } from './store.mjs';
import { createApiServer, GM_NICKNAME, GM_STUDENT_ID } from './server.mjs';
import { START_UV } from './progress.mjs';
import { PHOTO_RADII } from './photos.mjs';
const PASSWORD = 'synthetic-passphrase-24';

test('本机内测共享口令，GM 模拟打卡可重播且与照片和普通账号隔离', async () => {
  const origin = 'http://127.0.0.1:5175';
  const internalTesting = { accountPassword: 'synthetic-storage-password', accepts: async password => password === PASSWORD };
  await withServer(async ({ request }) => {
    const post = (p, { body, token, requestOrigin = origin } = {}) => request(p, { method: 'POST', body, token, headers: { Origin: requestOrigin } });
    const signIn = (studentId, password = PASSWORD) => post('/api/auth/login', { body: { studentId, nickname: '试验昵称', password } });
    const route = '/api/internal/progress';
    const body = { action: 'check-in', landmarkId: 'wencui' };
    assert.equal((await signIn(GM_STUDENT_ID, internalTesting.accountPassword)).status, 401);
    const gm = await signIn(GM_STUDENT_ID);
    const regular = await signIn('internal-visitor');
    assert.equal(gm.status, 200);
    assert.equal(gm.data.user.nickname, GM_NICKNAME);
    assert.equal(gm.data.user.gm, true);
    assert.equal(regular.status, 200);
    assert.equal(regular.data.user.gm, undefined);
    const token = gm.data.token;
    assert.equal((await request('/api/auth/me', { token })).data.user.gm, true);
    assert.equal((await post(route, { body })).status, 401);
    assert.equal((await post(route, { body, token: regular.data.token })).status, 403);
    assert.equal((await post(route, { body: { action: 'unlock-map' }, token: regular.data.token })).status, 403);
    assert.equal((await post(route, { body, token, requestOrigin: 'https://other.example' })).status, 403);
    assert.equal((await post(route, { body: { ...body, landmarkId: '__proto__' }, token })).status, 400);
    assert.equal((await post(route, { body: { action: 'overwrite' }, token })).status, 400);
    const checkIn = await post(route, { body, token });
    assert.equal(checkIn.status, 200);
    assert.deepEqual(checkIn.data.state.discoveredIds, ['wencui']);
    assert.deepEqual(checkIn.data.state.unlockedRegionIds, ['wencui']);
    const first = await request('/api/progress', { token });
    assert.deepEqual((await post(route, { body, token })).data, checkIn.data);
    assert.deepEqual((await request('/api/progress', { token })).data, first.data);
    const ids = Object.keys(PHOTO_RADII).sort();
    const unlocked = await post(route, { body: { action: 'unlock-map' }, token });
    assert.equal(unlocked.status, 200);
    assert.deepEqual(unlocked.data.state.unlockedRegionIds.sort(), ids);
    assert.deepEqual(unlocked.data.state.discoveredIds, ['wencui']);
    assert.deepEqual((await request('/api/progress', { token })).data.checkins, first.data.checkins);
    const complete = await post(route, { body: { action: 'check-in-all' }, token });
    assert.equal(complete.status, 200);
    assert.deepEqual(complete.data.state.discoveredIds.sort(), ids);
    const saved = await request('/api/progress', { token });
    assert.deepEqual(saved.data.checkins.map(checkIn => checkIn.landmarkId).sort(), ids);
    assert.deepEqual((await post(route, { body: { action: 'check-in-all' }, token })).data.state, saved.data.state);
    assert.deepEqual((await request('/api/progress', { token })).data, saved.data);
    assert.deepEqual((await request('/api/photo-checkins', { token })).data.records, []);
    assert.equal((await request('/api/progress', { token: regular.data.token })).data.state, null);
    assert.deepEqual((await post('/api/progress/reset', { token })).data.state.discoveredIds, []);
    assert.equal((await post(route, { body, token })).status, 200);
  }, { publicOrigin: origin, internalTesting });
  assert.throws(() => createApiServer(null, { production:true, publicOrigin:'https://liyun.example', internalTesting }), /loopback origin/);
  await withServer(async ({ request }) => {
    const signIn = await request('/api/auth/login', { method: 'POST', body: { studentId: GM_STUDENT_ID, nickname: GM_NICKNAME, password: PASSWORD } });
    assert.equal(signIn.data.user.gm, undefined);
    const response = await request('/api/internal/progress', { method: 'POST', body: { action: 'unlock-map' }, token: signIn.data.token });
    assert.equal(response.status, 404);
  });
});

function withServer(fn, options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'liyun-api-'));
  const store = openStore({ dataDir: dir });
  const server = createApiServer(store, { production: false, publicOrigin: null, ...options });
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      const request = async (p, { method = 'GET', token, body, headers = {} } = {}) => {
        const res = await fetch(base + p, {
          method,
          headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const text = await res.text();
        const data = text ? JSON.parse(text) : null;
        return { status: res.status, data, headers: res.headers };
      };
      Promise.resolve(fn({ request, base, store })).then(
        () => server.close(() => { store.close(); rmSync(dir, { recursive: true, force: true }); resolve(); }),
        err => server.close(() => { store.close(); rmSync(dir, { recursive: true, force: true }); reject(err); }),
      );
    });
  });
}

test('正式站 GM 通过独立口令登录、切换和重置测试库', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'liyun-gm-data-'));
  const gmStore = openStore({ dataDir: dir });
  const publicOrigin = 'https://liyun.example:14355';
  const productionGm = {store:gmStore, accountPassword:'synthetic-gm-store-key', accepts:async password => password === PASSWORD};
  try {
    await withServer(async ({request, store}) => {
      const headers = {Origin:publicOrigin};
      const login = (studentId,password,gm = false) => request(gm ? '/api/auth/gm-login' : '/api/auth/login',{method:'POST',headers,body:{studentId,password,nickname:'test'}});
      const normal = await login(GM_STUDENT_ID,'ordinary-fixture-password');
      assert.equal(normal.status,200);
      assert.equal(normal.data.user.gm,undefined);
      assert.equal((await login(GM_STUDENT_ID,'ordinary-fixture-password',true)).status,401);
      const gm = await login(GM_STUDENT_ID,PASSWORD,true);
      assert.equal(gm.data.user.gm,true);
      assert.equal(gm.data.user.nickname,GM_NICKNAME);
      assert.equal((await request('/api/auth/me',{token:gm.data.token})).data.user.gm,true);
      const mutate = token => request('/api/internal/progress',{method:'POST',headers,token,body:{action:'check-in',landmarkId:'wencui'}});
      assert.equal((await mutate(normal.data.token)).status,403);
      assert.deepEqual((await mutate(gm.data.token)).data.state.discoveredIds,['wencui']);
      assert.equal(store.db.prepare('SELECT count(*) n FROM users').get().n,1);
      assert.equal(store.db.prepare('SELECT count(*) n FROM checkins').get().n,0);
      assert.equal(gmStore.db.prepare('SELECT count(*) n FROM checkins').get().n,1);
      assert.deepEqual((await request('/api/progress/reset',{method:'POST',headers,token:gm.data.token})).data.state.discoveredIds,[]);
      assert.equal((await request('/api/progress',{token:normal.data.token})).data.state,null);
      await request('/api/auth/logout',{method:'POST',headers,token:gm.data.token});
      assert.equal((await mutate(gm.data.token)).status,401);
      assert.equal((await request('/api/auth/me',{token:normal.data.token})).status,200);
    },{production:true,publicOrigin,productionGm});
    await withServer(async ({request,store}) => {
      const result = await request('/api/auth/gm-login',{method:'POST',headers:{Origin:publicOrigin},body:{studentId:GM_STUDENT_ID,password:PASSWORD,nickname:'test'}});
      assert.equal(result.status,404);
      assert.equal(store.db.prepare('SELECT count(*) n FROM users').get().n,0);
    },{production:true,publicOrigin});
  } finally { gmStore.close(); rmSync(dir,{recursive:true,force:true}); }
});

test('一个学号的排队登录不能阻塞已登录访客的存档读取', async () => {
  await withServer(async ({ request, store }) => {
    const login = body => request('/api/auth/login', { method: 'POST', body });
    const body = { nickname: 'fixture', studentId: 'busy-fixture-id', password: PASSWORD };
    const signed = await login(body);
    assert.equal(signed.status, 200);
    const upsert = store.upsertUser;
    const entered = Promise.withResolvers();
    const gate = Promise.withResolvers();
    store.upsertUser = async args => { entered.resolve(); await gate.promise; return upsert(args); };
    const active = login(body);
    try {
      await entered.promise;
      const second = await login({ ...body, password: 'another-fixture-password' });
      assert.equal(second.status, 429);
      assert.equal(second.headers.get('retry-after'), '1');
      assert.equal((await request('/api/progress', { token: signed.data.token })).status, 200);
    } finally {
      gate.resolve();
      assert.equal((await active).status, 200);
    }
  });
});

test('登录 → 读我 → 保存进度 → 读回 → 登出', async () => {
  await withServer(async ({ request }) => {
    const login = await request('/api/auth/login', { method: 'POST', body: { nickname: '小理', studentId: '20240001', password: PASSWORD } });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    assert.equal(login.data.user.nickname, '小理');
    assert.equal(login.data.user.studentId, '20240001');

    const me = await request('/api/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.id, login.data.user.id);

    const empty = await request('/api/progress', { token: login.data.token });
    assert.equal(empty.status, 200);
    assert.equal(empty.data.state, null);
    assert.deepEqual(empty.data.checkins, []);

    const put = await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: { version: 2, discoveredIds: ['wencui', 'tower'], unlockedRegionIds: ['wencui', 'tower'], playerUV: { u: 0.5, v: 0.5 }, settings: { music: true } } } });
    assert.equal(put.status, 200);
    assert.ok(put.data.updatedAt);

    const progress = await request('/api/progress', { token: login.data.token });
    assert.deepEqual(progress.data.state.discoveredIds, ['wencui', 'tower']);
    assert.deepEqual(progress.data.checkins.map(c => c.landmarkId).sort(), ['tower', 'wencui']);

    const logout = await request('/api/auth/logout', { method: 'POST', token: login.data.token });
    assert.equal(logout.status, 200);
    const after = await request('/api/auth/me', { token: login.data.token });
    assert.equal(after.status, 401);
  });
});

test('v3 HUD 设置经保存、登出和重登完整往返，未知嵌套字段不落盘', async () => {
  await withServer(async ({ request }) => {
    const credentials = { nickname: 'fixture', studentId: 'hud-v3-fixture', password: PASSWORD };
    const first = await request('/api/auth/login', { method:'POST', body:credentials });
    const settings = { music:false, volume:.4, track:2, quality:'high', qualityPreset:'custom', baseQualityPreset:'ultra',
      qualityOverrides:{backdropBlur:12,cssAmbient:false}, reducedMotion:true, autoDegrade:false,
      degradedFrom:'ultra', uiSound:false, uiSoundChoices:{confirm:'click-paper',map:'map-guide'}, reduceFlash:true, hudScale:1.12,
      dragSensitivity:1.7, zoomLimit:3.5, doubleZoom:1.8, messageDuration:5, showCinematic:false, redDot:false };
    const saved = await request('/api/progress', { method:'PUT', token:first.data.token,
      body:{state:{version:3,discoveredIds:['tower'],unlockedRegionIds:['park','beihu','park','private-region-marker'],playerUV:START_UV,settings:{...settings,qualityOverrides:{...settings.qualityOverrides,rawGPS:'private-override-marker'},uiSoundChoices:{...settings.uiSoundChoices,hover:'private-audio-url'},secret:'private-setting-marker'}}} });
    assert.equal(saved.status,200);
    await request('/api/auth/logout',{method:'POST',token:first.data.token});
    const second = await request('/api/auth/login',{method:'POST',body:credentials});
    const read = await request('/api/progress',{token:second.data.token});
    assert.equal(read.status,200);
    assert.equal(read.data.state.version,3);
    assert.deepEqual(read.data.state.settings,settings);
    assert.deepEqual(read.data.state.discoveredIds,['tower']);
    assert.deepEqual(read.data.state.unlockedRegionIds,['park','beihu']);
    assert.deepEqual(read.data.checkins.map(row=>row.landmarkId),['tower']);
    assert.equal(JSON.stringify(read.data).includes('private-'),false);

    const reset = await request('/api/progress',{method:'PUT',token:second.data.token,
      body:{state:{version:3,discoveredIds:[],unlockedRegionIds:[],playerUV:START_UV,settings}}});
    assert.equal(reset.status,200);
    await request('/api/auth/logout',{method:'POST',token:second.data.token});
    const third = await request('/api/auth/login',{method:'POST',body:credentials});
    const afterReset = await request('/api/progress',{token:third.data.token});
    assert.deepEqual(afterReset.data.state.discoveredIds,[]);
    assert.deepEqual(afterReset.data.state.unlockedRegionIds,[]);
    assert.deepEqual(afterReset.data.checkins,[]);
    assert.deepEqual(afterReset.data.state.settings,settings);
  });
});

test('同学号错误口令拒绝，不返回token，不改昵称/进度；正确口令仍可登录', async () => {
  await withServer(async ({ request }) => {
    const first = await request('/api/auth/login', { method: 'POST', body: { nickname: 'fixture', studentId: 'takeover-demo', password: PASSWORD } });
    await request('/api/progress', { method: 'PUT', token: first.data.token, body: { state: { version: 2, discoveredIds: ['tower'] } } });
    const wrong = await request('/api/auth/login', { method: 'POST', body: { nickname: 'attacker', studentId: 'takeover-demo', password: 'wrong-fixture-pass' } });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.data.token, undefined);
    assert.equal(JSON.stringify(wrong.data).includes('wrong-fixture-pass'), false);
    const me = await request('/api/auth/me', { token: first.data.token });
    assert.equal(me.data.user.nickname, 'fixture');
    assert.deepEqual((await request('/api/progress', { token: first.data.token })).data.state.discoveredIds, ['tower']);
    const right = await request('/api/auth/login', { method: 'POST', body: { nickname: 'new-fixture', studentId: 'takeover-demo', password: PASSWORD } });
    assert.equal(right.status, 200);
    assert.equal(right.data.user.id, first.data.user.id);
    assert.equal(right.data.user.nickname, 'new-fixture');
  });
});

test('失败节流：第五次失败后返回429/Retry-After，时间窗结束可重试', async () => {
  let now = 1000000;
  await withServer(async ({ request }) => {
    const body = { nickname: 'fixture', studentId: 'throttle-demo', password: PASSWORD };
    assert.equal((await request('/api/auth/login', { method: 'POST', body })).status, 200);
    for (let n = 0; n < 5; n++) assert.equal((await request('/api/auth/login', { method: 'POST', body: { ...body, password: 'wrong-fixture-pass' } })).status, 401);
    const limited = await request('/api/auth/login', { method: 'POST', body });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('retry-after')) > 0);
    for (let n = 0; n < 40; n++) assert.equal((await request('/api/auth/login', { method: 'POST', body })).status, 429);
    assert.equal((await request('/api/auth/login', { method: 'POST', body: { nickname: 'other-fixture', studentId: 'other-account', password: PASSWORD } })).status, 200);
    now += 300001;
    assert.equal((await request('/api/auth/login', { method: 'POST', body })).status, 200);
  }, { now: () => now });
});

test('生产须显式HTTPS origin，修改请求校验Origin，跨源/无Origin不写入', async () => {
  assert.throws(() => createApiServer({}, { production: true, publicOrigin: null }), /LIYUN_PUBLIC_ORIGIN/);
  assert.throws(() => createApiServer({}, { production: true, publicOrigin: 'http://localhost:8081' }), /HTTPS/);
  const origin = 'https://liyun.example.test:14355';
  await withServer(async ({ request, store }) => {
    const body = { nickname: 'fixture', studentId: 'origin-demo', password: PASSWORD };
    assert.equal((await request('/api/auth/login', { method: 'POST', body })).status, 403);
    assert.equal((await request('/api/auth/login', { method: 'POST', body, headers: { Origin: 'https://other.example.test' } })).status, 403);
    assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0);
    const login = await request('/api/auth/login', { method: 'POST', body, headers: { Origin: origin } });
    assert.equal(login.status, 200);
    assert.equal(login.headers.get('cache-control'), 'no-store');
    assert.equal((await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: { version: 2 } }, headers: { Origin: 'null' } })).status, 403);
    assert.equal((await request('/api/auth/me', { token: login.data.token, headers: { Origin: 'https://other.example.test' } })).status, 403);
    assert.equal((await request('/api/auth/logout', { method: 'POST', token: login.data.token, headers: { Origin: origin } })).status, 200);
  }, { production: true, publicOrigin: origin });
});

test('拒绝非对象JSON/错误字段类型/非法口令，敏感字段不落盘', async () => {
  await withServer(async ({ request, base, store }) => {
    for (const body of [null, [], 'bad', 42, { nickname: {}, studentId: 'demo', password: PASSWORD }, { nickname: 'fixture', studentId: [], password: PASSWORD }, { nickname: 'fixture', studentId: 'demo', password: 'short' }]) {
      assert.equal((await request('/api/auth/login', { method: 'POST', body })).status, 400);
    }
    const malformed = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(malformed.status, 400); await malformed.text();
    const wrongType = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    assert.equal(wrongType.status, 415); await wrongType.text();
    const oversized = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ padding: 'x'.repeat(9000) }) });
    assert.equal(oversized.status, 413); await oversized.text();
    const login = await request('/api/auth/login', { method: 'POST', body: { nickname: 'fixture', studentId: 'privacy-demo', password: PASSWORD } });
    const put = await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: { version: 2, discoveredIds: ['tower'], rawGPS: 'private-gps-marker', password: 'private-password-marker', playerUV: { u: 0.12345, v: 0.54321 }, settings: { secret: 'private-settings-marker' } } } });
    assert.equal(put.status, 200);
    const raw = store.db.prepare('SELECT state_json FROM progress').get().state_json;
    assert.equal(raw.includes('private-'), false);
    assert.deepEqual(JSON.parse(raw).playerUV, START_UV);
    assert.equal((await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: null } })).status, 400);
    await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: { version: 1, discoveredIds: ['tower'], settings: { music: false } } } });
    const old = await request('/api/progress', { token: login.data.token });
    assert.deepEqual(old.data.state.discoveredIds, []); assert.deepEqual(old.data.checkins, []);
    assert.equal(old.data.state.settings.music, false);
  });
});

test('手机开发来源只允许显式指定的一个HTTPS地址，本机仍可用且不扩大到其他隧道',async()=>{
  const origin='https://synthetic-mobile.trycloudflare.com';
  await withServer(async({request,store})=>{
    const body={nickname:'mobile-fixture',studentId:'mobile-origin-fixture',password:PASSWORD};
    assert.equal((await request('/api/auth/login',{method:'POST',body,headers:{Origin:'https://another.trycloudflare.com'}})).status,403);
    assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
    const login=await request('/api/auth/login',{method:'POST',body,headers:{Origin:origin}});
    assert.equal(login.status,200);
    assert.equal((await request('/api/auth/me',{token:login.data.token,headers:{Origin:'http://127.0.0.1:5174'}})).status,200);
    assert.equal((await request('/api/auth/me',{token:login.data.token,headers:{Origin:origin,'Sec-Fetch-Site':'cross-site'}})).status,403);
  },{developmentOrigin:origin});
});
test('开发手机来源必须精确HTTPS且无法用于生产配置',()=>{
  for(const origin of ['http://mobile.trycloudflare.com','https://*.trycloudflare.com','https://mobile.trycloudflare.com/','https://mobile.trycloudflare.com/path']) {
    assert.throws(()=>createApiServer({},{production:false,publicOrigin:null,developmentOrigin:origin}));
  }
  assert.throws(()=>createApiServer({},{production:true,publicOrigin:'https://production.example.test',developmentOrigin:'https://mobile.trycloudflare.com'}),/only allowed for local development/);
});
test('未指定手机来源时仍拒绝外部HTTPS登录',async()=>{
  await withServer(async({request,store})=>{
    const result=await request('/api/auth/login',{method:'POST',headers:{Origin:'https://synthetic-mobile.trycloudflare.com'},body:{nickname:'fixture',studentId:'no-mobile-opt-in',password:PASSWORD}});
    assert.equal(result.status,403);assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);
  },{developmentOrigin:null});
});

test('未登录访问受保护接口返回 401', async () => {
  await withServer(async ({ request }) => {
    for (const [method, p] of [['GET', '/api/progress'], ['PUT', '/api/progress'], ['GET', '/api/auth/me'], ['POST', '/api/auth/logout']]) {
      const res = await request(p, { method });
      assert.equal(res.status, 401, `${method} ${p}`);
    }
  });
});

test('校验入参：空昵称/学号、非法 JSON、超大 body', async () => {
  await withServer(async ({ request }) => {
    const missing = await request('/api/auth/login', { method: 'POST', body: { nickname: '  ', studentId: '20240001', password: PASSWORD } });
    assert.equal(missing.status, 400);

    const badJson = await request('/api/auth/login', { method: 'POST', body: '{' });
    assert.equal(badJson.status, 400);

    const health = await request('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
  });
});

test('进度清洗：非法 discoveredIds 被过滤，非法坐标回落默认', async () => {
  await withServer(async ({ request }) => {
    const login = await request('/api/auth/login', { method: 'POST', body: { nickname: '小理', studentId: '20240001', password: PASSWORD } });
    const put = await request('/api/progress', { method: 'PUT', token: login.data.token, body: { state: { version: 2, discoveredIds: ['tower', 'tower', 42, '', 'library'], unlockedRegionIds: ['x'], playerUV: { u: 99, v: -1 }, settings: null } } });
    assert.equal(put.status, 200);
    const progress = await request('/api/progress', { token: login.data.token });
    assert.deepEqual(progress.data.state.discoveredIds, ['tower', 'library']);
    assert.deepEqual(progress.data.state.playerUV, START_UV);
    assert.deepEqual(progress.data.checkins.map(c => c.landmarkId).sort(), ['library', 'tower']);
  });
});
