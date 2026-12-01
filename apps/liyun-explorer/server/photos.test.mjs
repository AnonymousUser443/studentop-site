import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { openStore } from './store.mjs';
import { createApiServer } from './server.mjs';
import { MAX_PHOTO_BYTES, PHOTO_ANCHORS, PHOTO_RADII } from './photos.mjs';
const image = format => sharp({create:{width:96,height:64,channels:3,background:'#56826c'}}).toFormat(format).toBuffer();
const fixtureUser = n => ({nickname:'PHOTO-QA',studentId:'synthetic-photo-'+n,password:'synthetic-photo-password'});
async function withApi(fn,options={}) {
  const dir=mkdtempSync(path.join(tmpdir(),'liyun-photo-test-'));
  const store=openStore({dataDir:dir}), server=createApiServer(store,{production:false,publicOrigin:null,...options});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  const login=async n=>{const user=await store.upsertUser(fixtureUser(n));return {user,token:store.createSession(user.id)};};
  const post=async(token,metadata,bytes,mime='image/avif',headers={})=>{
    const body=new FormData();body.set('photo',new Blob([bytes],{type:mime}),'untrusted-original-name.jpg');body.set('metadata',JSON.stringify(metadata));
    const res=await fetch(base+'/api/photo-checkins',{method:'POST',headers:{Authorization:`Bearer ${token}`,...headers},body});
    return {status:res.status,data:await res.json(),headers:res.headers};
  };
  const metadata=(id='wencui')=>({landmarkId:id,requestId:randomUUID(),capturedAt:Date.now(),location:{...PHOTO_ANCHORS[id],accuracy:5,timestamp:Date.now()}});
  try { await fn({base,store,login,post,metadata,dir}); }
  finally { await new Promise(resolve=>server.close(resolve));store.close();rmSync(dir,{recursive:true,force:true}); }
}
for (const [format,mime] of [['avif','image/avif']]) test(`${format}: multipart upload saves image, progress and private read; survives reopening database`,async()=>{
  await withApi(async({store,base,login,post,metadata,dir})=>{
    const {user,token}=await login(format), bytes=await image(format);
    const result=await post(token,metadata(),bytes,mime);
    assert.equal(result.status,201);assert.equal(result.data.record.mimeType,mime);assert.deepEqual(result.data.state.discoveredIds,['wencui']);
    assert.equal(result.data.record.width,96);assert.equal(result.data.record.height,64);
    const url=base+`/api/photo-checkins/${result.data.record.id}/image`,headers={Authorization:`Bearer ${token}`};
    const res=await fetch(url,{headers});assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),mime);assert.match(res.headers.get('cache-control'),/no-store/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes);
    const fallback=await fetch(url+'?format=jpeg',{headers});assert.equal(fallback.headers.get('content-type'),'image/jpeg');assert.equal((await sharp(Buffer.from(await fallback.arrayBuffer())).metadata()).format,'jpeg');
    const columns=Object.keys(store.db.prepare('SELECT * FROM photo_checkins').get());
    for(const secret of ['latitude','longitude','accuracy','timestamp','original_name'])assert.ok(!columns.includes(secret));
    const reopened=openStore({dataDir:dir});
    try {assert.deepEqual(reopened.getPhotoImage(user.id,result.data.record.id).bytes,bytes);assert.deepEqual(reopened.getProgress(user.id).state.discoveredIds,['wencui']);}finally{reopened.close();}
  });
});
test('idempotent retry recovers a lost response; conflicting request and duplicate point are rejected',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('retry'), bytes=await image('avif'), meta=metadata();
    const first=await post(token,meta,bytes);meta.location.timestamp=1;meta.capturedAt=1;
    const second=await post(token,meta,bytes);assert.equal(second.status,200);assert.equal(second.data.replayed,true);assert.deepEqual(second.data.record,first.data.record);
    assert.equal(store.getPhotoCheckins(user.id).length,1);
    assert.equal((await post(token,{...meta,landmarkId:'beihu'},bytes)).status,409);
    assert.equal((await post(token,metadata(),bytes)).status,409);
  });
});
test('photos are account-private; unauthenticated/cross-origin requests cannot upload/read',async()=>{
  await withApi(async({base,login,post,metadata,store})=>{
    const a=await login('owner'),b=await login('other'),bytes=await image('avif'),first=await post(a.token,metadata(),bytes);
    assert.equal((await post(b.token,metadata(),bytes,'image/avif',{Origin:'https://attacker.invalid'})).status,403);
    const endpoint=base+`/api/photo-checkins/${first.data.record.id}/image`;
    assert.equal((await fetch(endpoint)).status,401);assert.equal((await fetch(endpoint,{headers:{Authorization:`Bearer ${b.token}`}})).status,404);
    assert.equal((await fetch(base+'/api/photo-checkins',{headers:{Authorization:`Bearer ${b.token}`}}).then(r=>r.json())).records.length,0);
    store.deleteSession(a.token);assert.equal((await fetch(endpoint,{headers:{Authorization:`Bearer ${a.token}`}})).status,401);
  });
});
for(const [name,edit] of [
  ['outside radius',m=>{m.location.latitude+=.01;}],['poor accuracy',m=>{m.location.accuracy=80;}],
  ['stale fix',m=>{m.location.timestamp-=20000;}],['future fix',m=>{m.location.timestamp+=20000;}],
  ['missing fix',m=>{delete m.location;}],['unknown landmark',m=>{m.landmarkId='unknown';}],
  ['missing capture time',m=>{delete m.capturedAt;}],['old capture',m=>{m.capturedAt-=180001;}],['future capture',m=>{m.capturedAt+=20000;}],
]) test(`reject ${name} without saving photos or progress`,async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login(name), meta=metadata();edit(meta);
    assert.ok([400,422].includes((await post(token,meta,await image('avif'))).status));
    assert.equal(store.getPhotoCheckins(user.id).length,0);assert.equal(store.getProgress(user.id),null);
  });
});
test('reject spoofed format, damaged content, oversized and original-metadata images',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('invalid');
    assert.equal((await post(token,metadata(),await image('webp'),'image/jpeg')).status,415);
    assert.equal((await post(token,metadata(),Buffer.from('<svg onload="alert(1)"/>'))).status,415);
    assert.equal((await post(token,metadata(),(await image('avif')).subarray(0,100))).status,415);
    assert.equal((await post(token,metadata(),Buffer.alloc(MAX_PHOTO_BYTES+1))).status,413);
    const exif=await sharp({create:{width:10,height:10,channels:3,background:'#fff'}}).withMetadata().avif().toBuffer();
    assert.equal((await post(token,metadata(),exif)).status,415);assert.equal(store.getPhotoCheckins(user.id).length,0);
  });
});
test('database error rolls back photo and progress atomically',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('rollback');store.db.exec("CREATE TRIGGER fail_photo_progress BEFORE INSERT ON progress BEGIN SELECT RAISE(ABORT,'synthetic storage failure'); END;");
    assert.equal((await post(token,metadata(),await image('avif'))).status,500);assert.equal(store.getPhotoCheckins(user.id).length,0);assert.equal(store.getProgress(user.id),null);
  });
});
test('late autosave cannot erase photo completion; explicit reset removes photo and progress',async()=>{
  await withApi(async({login,post,metadata,store,base})=>{
    const {user,token}=await login('autosave');await post(token,metadata(),await image('avif'));
    store.saveProgress(user.id,{version:2,discoveredIds:[],settings:{music:false}});assert.deepEqual(store.getProgress(user.id).state.discoveredIds,['wencui']);
    const res=await fetch(base+'/api/progress/reset',{method:'POST',headers:{Authorization:`Bearer ${token}`}});
    assert.equal(res.status,200);assert.deepEqual((await res.json()).state.discoveredIds,[]);
    assert.equal(store.getPhotoCheckins(user.id).length,0);assert.equal(store.getCheckins(user.id).length,0);assert.equal(store.getProgress(user.id).state.settings.music,false);
  });
});
test('backend ranges cover every calibrated point',()=>{
  assert.deepEqual(Object.keys(PHOTO_ANCHORS).sort(),Object.keys(PHOTO_RADII).sort());assert.equal(PHOTO_RADII.wencui,45);assert.equal(PHOTO_RADII.tower,35);
  const frontend=readFileSync(new URL('../src/data.ts',import.meta.url),'utf8');
  const entries=[...frontend.matchAll(/id:'([^']+)'[^\n]+checkInRadius:(\d+)/g)].map(match=>[match[1],Number(match[2])]);
  assert.equal(entries.length,Object.keys(PHOTO_RADII).length);
  assert.deepEqual(Object.fromEntries(entries),PHOTO_RADII);
});

test('new uploads require actual AVIF bytes, including clients that rename JPEG files',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('avif-only');
    for(const format of ['webp','jpeg']) {
      const bytes=await image(format);
      assert.equal((await post(token,metadata(),bytes,`image/${format}`)).status,415);
      assert.equal((await post(token,metadata(),bytes,'image/avif')).status,415);
    }
    assert.equal(store.getPhotoCheckins(user.id).length,0);assert.equal(store.getProgress(user.id),null);
  });
});

for(const format of ['webp','jpeg'])test(`existing ${format} photos remain privately readable`,async()=>{
  await withApi(async({login,base,store})=>{
    const {user,token}=await login('legacy-'+format),bytes=await image(format);
    const result=store.commitPhotoCheckin(user.id,{landmarkId:'wencui',requestId:randomUUID(),epoch:store.photoEpoch(user.id),image:{bytes,width:96,height:64,mimeType:`image/${format}`}});
    const response=await fetch(`${base}/api/photo-checkins/${result.record.id}/image`,{headers:{Authorization:`Bearer ${token}`}});
    assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),`image/${format}`);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
  });
});

test('every repository landmark saves and reads its own photo, including existing position-only check-ins',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('all-points'),bytes=await image('avif');
    store.saveProgress(user.id,{version:3,discoveredIds:['wencui'],unlockedRegionIds:[],settings:{qualityPreset:'low',music:false}});
    for(const id of Object.keys(PHOTO_RADII)) {
      const result=await post(token,metadata(id),bytes);
      assert.equal(result.status,201,id);assert.equal(result.data.record.landmarkId,id);
      assert.deepEqual(store.getPhotoImage(user.id,result.data.record.id).bytes,bytes);
    }
    const state=store.getProgress(user.id).state;
    assert.deepEqual(state.discoveredIds.sort(),Object.keys(PHOTO_RADII).sort());
    assert.deepEqual(state.unlockedRegionIds.sort(),Object.keys(PHOTO_RADII).sort());
    assert.equal(state.settings.qualityPreset,'low');assert.equal(state.settings.music,false);
  });
});

test('published new landmarks and reviewed coordinates use the same arrival rules as the player',async()=>{
  const previous=process.env.LIYUN_CONTENT_FILE;
  try {
    await withApi(async({login,post,metadata,store,dir})=>{
      const center={latitude:39.731,longitude:116.174,source:'manual-field'};
      const geometry=[[[{u:0,v:0},{u:1,v:0},{u:1,v:1},{u:0,v:1}]]];
      const site={id:'new-site',name:'测试地标',subtitle:'测试',intro:'测试',verse:'',icon:'gate',physical:true,center:{uv:{u:.4,v:.5},wgs84:center},radiusM:20,geometry,photos:[]};
      const file=path.join(dir,'published.json');
      writeFileSync(file,JSON.stringify({revision:1,document:{schema:2,mapId:'campus-v04-eaa124716c51375f',boundary:{name:'测试',geometry},sites:[site]}}));
      process.env.LIYUN_CONTENT_FILE=file;
      const {user,token}=await login('published'),bytes=await image('avif');
      assert.equal((await post(token,metadata('wencui'),bytes)).status,400);
      const meta={...metadata(),landmarkId:'new-site',location:{...center,accuracy:5,timestamp:Date.now()}};
      assert.equal((await post(token,{...meta,location:{...meta.location,latitude:center.latitude+.001}},bytes)).status,422);
      const result=await post(token,meta,bytes);assert.equal(result.status,201);
      assert.deepEqual(store.getProgress(user.id).state.discoveredIds,['new-site']);
      assert.deepEqual(result.data.state.playerUV,site.center.uv);
    });
  } finally { if(previous===undefined)delete process.env.LIYUN_CONTENT_FILE;else process.env.LIYUN_CONTENT_FILE=previous; }
});
test('reset while an upload is being decoded prevents the delayed upload from restoring deleted progress',async()=>{
  await withApi(async({login,post,metadata,store})=>{
    const {user,token}=await login('reset-race');
    const commit=store.commitPhotoCheckin;
    store.commitPhotoCheckin=(userId,payload)=>{store.resetProgress(userId);return commit(userId,payload);};
    assert.equal((await post(token,metadata(),await image('avif'),'image/avif')).status,409);
    assert.deepEqual(store.getProgress(user.id).state.discoveredIds,[]);assert.equal(store.getPhotoCheckins(user.id).length,0);
  });
});
