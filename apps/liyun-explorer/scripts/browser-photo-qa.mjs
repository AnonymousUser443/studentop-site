// Production UI + real temporary API/SQLite. GPS and photos are synthetic.
// Does not start Vite, a tunnel, the workspace runner or any production service.
import { createRequire } from 'node:module';
import { readFileSync,existsSync,mkdirSync,writeFileSync,mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { openStore } from '../server/store.mjs';
import { createApiServer } from '../server/server.mjs';
import { PHOTO_ANCHORS } from '../server/photos.mjs';
const require=createRequire(import.meta.url), {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)), dist=path.join(root,'dist');
const runName=process.env.LIYUN_QA_RUN||'live-camera-20261101';
if(!/^[A-Za-z0-9_-]+$/.test(runName))throw new Error('Invalid QA output directory name');
const out=path.join(root,'qa',runName);mkdirSync(out,{recursive:true});
const baseline=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const dir=mkdtempSync(path.join(tmpdir(),'liyun-photo-browser-')),store=openStore({dataDir:dir});
const origin='https://campus-photo.test', server=createApiServer(store,{production:true,publicOrigin:origin});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const apiBase=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const checks=[],errors=[],expectedFailures=[],formats=[],network=[];let activePage;
const check=(name,value)=>{assert.ok(value,name);checks.push({name,passed:true});};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.wasm':'application/wasm','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
async function open(mode='avif',viewport={width:1440,height:900}) {
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});let failUpload=false, delayUpload=false, loseResponse=false;
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());network.push({mode,path:url.pathname});
    if(url.origin!==origin)return route.abort();
    // The content authoring service is separate from the account API. Use the
    // repository's built-in catalog for this account/photo integration fixture.
    if(url.pathname==='/api/content/published')return route.fulfill({json:{published:null}});
    if(url.pathname.startsWith('/api/')) {
      if(req.method()==='POST'&&url.pathname==='/api/photo-checkins'&&failUpload){failUpload=false;expectedFailures.push('Injected HTTP 503 upload failure');return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'合成网络故障，请重试'})});}
      if(req.method()==='POST'&&url.pathname==='/api/photo-checkins'&&delayUpload)await new Promise(resolve=>setTimeout(resolve,600));
      const res=await route.fetch({url:apiBase+url.pathname+url.search});
      if(req.method()==='POST'&&url.pathname==='/api/photo-checkins'&&loseResponse){loseResponse=false;expectedFailures.push('Injected lost success response');return route.abort('connectionreset');}
      return route.fulfill({response:res});
    }
    const file=path.resolve(dist,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(dist+path.sep)||!existsSync(file))return route.fulfill({status:404,body:'Missing QA resource'});
    return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await context.addInitScript(({gps,mode})=>{
    const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.tagName==='AUDIO'?Promise.resolve():play.call(this);};
    const camera={requests:[],streams:[],deny:false,defer:false,release:null,hidden:false};
    Object.defineProperty(document,'hidden',{configurable:true,get:()=>camera.hidden});
    navigator.mediaDevices.getUserMedia=async constraints=>{
      camera.requests.push(constraints);if(camera.deny)throw new DOMException('Synthetic permission denied','NotAllowedError');
      // A real MediaStream from generated canvas pixels, never a physical device.
      // The environment's native fake-device provider cannot reliably reopen.
      const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=1800;
      const context=canvas.getContext('2d');let frame=0;
      const draw=()=>{context.fillStyle='#9fae86';context.fillRect(0,0,2400,1800);context.fillStyle='#315743';context.fillRect(300,300,1800,1000);context.fillStyle='#f6e4ae';context.font='140px sans-serif';context.fillText('LIVE CAMERA QA',450,800);context.font='70px sans-serif';context.fillText(String(frame++),1000,1000);};
      draw();const timer=setInterval(draw,100),stream=canvas.captureStream(10),track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
      track.stop=()=>{clearInterval(timer);stop();};camera.streams.push(stream);
      if(camera.defer)await new Promise(resolve=>{camera.release=resolve;});
      return stream;
    };
    window.__cameraTest=camera;
    const source={...gps,accuracy:5};const timers=new Map();let next=1;
    Object.defineProperty(navigator,'geolocation',{value:{watchPosition(success){const id=next++;const tick=()=>success({coords:{...source,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()});tick();timers.set(id,setInterval(tick,800));return id;},clearWatch(id){clearInterval(timers.get(id));timers.delete(id);}}});
    window.__photoGPS={set(patch){Object.assign(source,patch);}};
    function Orientation(){}Orientation.requestPermission=async()=> 'granted';Object.defineProperty(window,'DeviceOrientationEvent',{value:Orientation});
    const original=HTMLCanvasElement.prototype.toBlob;
    if(mode!=='avif') {
      if(mode==='unavailable')Object.defineProperty(window,'Worker',{value:undefined});
      HTMLCanvasElement.prototype.toBlob=function(callback,type,quality){return original.call(this,callback,(type==='image/avif'||(mode==='jpeg'&&type==='image/webp'))?'image/png':type,quality);};
    }
  },{gps:PHOTO_ANCHORS.wencui,mode});
  const page=await context.newPage();activePage=page;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('503 (Service Unavailable)')&&!(m.text().includes('ERR_CONNECTION_RESET')&&expectedFailures.includes('Injected lost success response'))&&!(m.text().includes('401 (Unauthorized)')&&expectedFailures.includes('Injected expired session')))errors.push(m.text());});
  await page.goto(origin,{waitUntil:'networkidle'});
  return {context,page,fail:()=>{failUpload=true;},delay:()=>{delayUpload=true;},lose:()=>{loseResponse=true;}};
}
async function login(page,id) {
  await page.getByPlaceholder('游戏昵称，请勿用真实姓名').fill('PHOTO-QA');await page.getByPlaceholder('可用测试游戏 ID，不作实名核验').fill(id);await page.getByPlaceholder('8–128 个字符，请勿复用学校密码').fill('synthetic-photo-password');
  await page.getByRole('button',{name:'登录并进入',exact:true}).click();await page.getByRole('button',{name:'继续旅程',exact:true}).click();
}
async function selectWencui(page) {
  const cinematic=page.getByTestId('cinematic-screen');
  if(await cinematic.count()) {await page.getByRole('button',{name:'继续探索',exact:false}).click();await cinematic.waitFor({state:'detached'});}
  await page.getByTestId('dock-collection').click();await page.locator('.collection-item').filter({hasText:'文萃楼'}).click();
  await page.getByRole('region',{name:'拍照打卡'}).waitFor();
}
async function openCamera(page) {
  await page.getByRole('button',{name:/^(开启相机拍照|重新拍摄)$/}).click();
  await page.waitForFunction(()=>{const video=document.querySelector('[data-testid="photo-live-video"]');return video?.readyState>=2;});
}
async function takePhoto(page) {
  const dimensions=await page.getByTestId('photo-live-video').evaluate(video=>({width:video.videoWidth,height:video.videoHeight}));
  await page.getByTestId('photo-shutter-button').click();
  await page.getByTestId('photo-compression').waitFor({timeout:25000});
  return dimensions;
}
try {
  const guest=await open();await guest.page.getByRole('button',{name:'游客模式 · 进度仅保存在本机'}).click();
  await selectWencui(guest.page);
  check('Guest sees honest login requirement and cannot fake an uploaded check-in',await guest.page.getByRole('button',{name:'登录后拍照打卡'}).isVisible());
  check('AVIF worker/wasm not loaded on first map render',!network.some(n=>/\.wasm$|avif\.worker/.test(n.path)));await guest.context.close();
  const unavailable=await open('unavailable');
  await login(unavailable.page,'photo-browser-unavailable');await selectWencui(unavailable.page);
  await unavailable.page.getByRole('button',{name:'定位并显示朝向',exact:true}).last().click();
  await unavailable.page.getByTestId('check-in-status').filter({hasText:'已进入'}).waitFor();
  await openCamera(unavailable.page);await unavailable.page.getByTestId('photo-shutter-button').click();
  await unavailable.page.getByRole('alert').filter({hasText:'AVIF 压缩未完成'}).waitFor();
  check('Failed AVIF encoding blocks upload instead of sending PNG/WebP/JPEG',await unavailable.page.getByTestId('photo-upload-button').isDisabled()&&store.db.prepare('SELECT count(*) AS n FROM photo_checkins').get().n===0);
  await unavailable.context.close();
  for(const mode of ['avif','wasm']) {
    const h=await open(mode,mode==='avif'?{width:1440,height:900}:{width:844,height:390});const {page}=h;
    await login(page,'photo-browser-'+mode);await selectWencui(page);
    check(`${mode}: there are no file inputs or album entry points`,await page.locator('input[type="file"]').count()===0&&await page.getByRole('button',{name:'从相册选择'}).count()===0);
    check(`${mode}: camera is never requested before the user clicks`,await page.evaluate(()=>window.__cameraTest.requests.length===0));
    if(mode==='avif') {
      await page.evaluate(()=>{window.__cameraTest.deny=true;});await page.getByRole('button',{name:'开启相机拍照',exact:true}).click();
      await page.getByRole('alert').filter({hasText:'相机权限未开启'}).waitFor();
      check('Denied camera has retry feedback and no album fallback',await page.locator('input[type="file"]').count()===0);
      await page.evaluate(()=>{window.__cameraTest.deny=false;window.__cameraTest.defer=true;});
      await page.getByRole('button',{name:'开启相机拍照',exact:true}).click();
      await page.waitForFunction(()=>typeof window.__cameraTest.release==='function');
      await page.getByRole('button',{name:'取消拍摄',exact:true}).click();
      await page.evaluate(()=>{window.__cameraTest.release();window.__cameraTest.defer=false;});
      await page.waitForFunction(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
      check('Cancelling a pending camera request stops its late stream',await page.getByTestId('photo-live-video').count()===0);
    }
    await openCamera(page);
    check(`${mode}: shutter requires arrival even while live preview works`,await page.getByTestId('photo-shutter-button').isDisabled());
    check(`${mode}: rear-camera preference never requests audio`,await page.evaluate(()=>window.__cameraTest.requests.every(r=>r.audio===false&&r.video.facingMode.ideal==='environment')));
    await page.getByRole('button',{name:'定位并显示朝向',exact:true}).last().click();
    await page.getByTestId('check-in-status').filter({hasText:'已进入'}).waitFor();
    if(mode==='avif')await page.screenshot({path:path.join(out,'desktop-live-preview.png')});
    const frame=await takePhoto(page);
    const label=await page.getByTestId('photo-compression').innerText();check(`${mode}: expected actual compression format`,label.startsWith('AVIF'));formats.push({requested:mode,label});
    const scale=Math.min(1,1920/Math.max(frame.width,frame.height)),width=Math.round(frame.width*scale),height=Math.round(frame.height*scale);
    check(`${mode}: live frame keeps aspect ratio within 1920 pixels`,label.includes(`${width} × ${height}`));
    check(`${mode}: live snapshot preview decodes`,await page.getByAltText('待上传照片预览').evaluate((img,width)=>img.complete&&img.naturalWidth===width,width));
    check(`${mode}: taking a frame releases every media track`,await page.evaluate(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))));
    const submit=page.getByTestId('photo-upload-button');await submit.scrollIntoViewIfNeeded();
    if(mode==='avif') {
      const preview=await page.getByAltText('待上传照片预览').getAttribute('src');
      await openCamera(page);await page.getByRole('button',{name:'取消拍摄',exact:true}).click();
      check('Cancelling a retake preserves the existing camera snapshot',await page.getByAltText('待上传照片预览').getAttribute('src')===preview);
      await openCamera(page);await page.evaluate(()=>{window.__cameraTest.hidden=true;document.dispatchEvent(new Event('visibilitychange'));});
      await page.waitForFunction(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
      await page.evaluate(()=>{window.__cameraTest.hidden=false;document.dispatchEvent(new Event('visibilitychange'));});
      check('Background stops the camera and does not silently reopen it',await page.getByTestId('photo-live-video').count()===0);
      await page.getByRole('button',{name:'定位并显示朝向',exact:true}).last().click();await page.getByTestId('check-in-status').filter({hasText:'已进入'}).waitFor();
      await page.setViewportSize({width:390,height:844});await page.getByRole('dialog',{name:'请横屏探索'}).waitFor();
      await page.setViewportSize({width:1440,height:900});
      check('Orientation changes preserve the photo draft',await page.getByAltText('待上传照片预览').getAttribute('src')===preview);
      await page.evaluate(()=>window.__photoGPS.set({latitude:40}));await page.getByTestId('check-in-status').filter({hasText:'范围'}).waitFor();
      await page.waitForFunction(()=>document.querySelector('[data-testid="photo-upload-button"]').disabled);
      check('Outside campus cannot upload a prepared image',await submit.isDisabled());
      await page.evaluate(gps=>window.__photoGPS.set(gps),PHOTO_ANCHORS.wencui);
      await page.evaluate(()=>window.__photoGPS.set({accuracy:80}));await page.getByTestId('check-in-status').filter({hasText:'精度不足'}).waitFor();check('Poor GPS accuracy keeps prepared photo but blocks upload',await submit.isDisabled());
      await page.evaluate(()=>window.__photoGPS.set({accuracy:5}));await page.getByTestId('check-in-status').filter({hasText:'已进入'}).waitFor();
      h.fail();await submit.click();await page.getByRole('alert').filter({hasText:'合成网络故障'}).waitFor();
      check('Failed upload does not mark progress or discard selected photo',await page.getByTestId('game-stage').getAttribute('data-progress')==='0'&&await page.getByAltText('待上传照片预览').isVisible());
      await page.screenshot({path:path.join(out,'desktop-upload-retry.png')});
      h.lose();await submit.click();await page.getByRole('alert').filter({hasText:'网络连接中断'}).waitFor();
      check('Lost success response is not shown as success before acknowledgement',await page.getByTestId('game-stage').getAttribute('data-progress')==='0');h.delay();
    }
    await submit.click();
    if(mode==='avif')check('Uploading state disables duplicate submit',await submit.isDisabled());
    await page.getByText('已上传 ·',{exact:false}).waitFor({timeout:20000});
    check(`${mode}: only server-confirmed upload updates point completion`,await page.getByTestId('game-stage').getAttribute('data-progress')==='3');
    const user=store.db.prepare('SELECT id FROM users WHERE student_id=?').get('photo-browser-'+mode), records=store.getPhotoCheckins(user.id);
    check(`${mode}: real backend has exactly one photo and matching progress`,records.length===1&&store.getProgress(user.id).state.discoveredIds.includes('wencui'));
    check(`${mode}: backend stored genuine requested format`,records[0].mimeType==='image/avif');
    await page.getByAltText('我的打卡照片').waitFor();await page.getByAltText('我的打卡照片').evaluate(img=>img.decode());
    await page.screenshot({path:path.join(out,`${mode}-saved-${mode==='avif'?'desktop':'mobile'}.png`)});
    if(mode==='avif') {
      await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'继续旅程',exact:true}).click();await selectWencui(page);
      await page.getByAltText('我的打卡照片').waitFor();await page.getByAltText('我的打卡照片').evaluate(img=>img.decode());
      check('Reload restores real photo and cloud progress without a fresh GPS fix',await page.getByTestId('game-stage').getAttribute('data-progress')==='3');
      await page.setViewportSize({width:844,height:390});await page.getByAltText('我的打卡照片').scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(out,'mobile-saved-photo.png')});
    }
    if(mode==='wasm') {
      await page.waitForTimeout(900);await page.getByRole('button',{name:'关闭面板',exact:true}).click();
      await page.getByTestId('cinematic-screen').waitFor();
      await page.getByRole('button',{name:'继续探索',exact:false}).click();
      await page.getByTestId('cinematic-screen').waitFor({state:'detached'});
      store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);expectedFailures.push('Injected expired session');
      await selectWencui(page);await page.getByRole('button',{name:'登录已过期，重新登录',exact:true}).click();
      await page.getByPlaceholder('游戏昵称，请勿用真实姓名').waitFor();
      check('Expired session has a working sign-in recovery path',await page.getByPlaceholder('游戏昵称，请勿用真实姓名').isVisible());
      await login(page,'photo-browser-'+mode);await selectWencui(page);await page.getByAltText('我的打卡照片').waitFor();
      check('Reauthentication restores the same account photo',store.getPhotoCheckins(user.id)[0].id===records[0].id&&await page.getByTestId('game-stage').getAttribute('data-progress')==='3');
    }
    await h.context.close();
  }
  check('No unexpected browser runtime/console errors',errors.length===0);
  writeFileSync(path.join(out,'report.json'),JSON.stringify({passed:true,baseline,workingTree:true,simulatedGps:true,syntheticCamera:true,physicalCameraAccessed:false,realHttpUpload:true,realSqlite:true,frontendServerStarted:false,productionDeployed:false,checks,formats,expectedFailures,errors},null,2));
  console.log(JSON.stringify({passed:true,checks:checks.length,formats:formats.map(f=>f.requested),realHttpUpload:true}));
} catch(error) {
  if(activePage&&!activePage.isClosed())await activePage.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
  writeFileSync(path.join(out,'failure.json'),JSON.stringify({passed:false,error:String(error),checks,errors},null,2));throw error;
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));store.close();rmSync(dir,{recursive:true,force:true});}
