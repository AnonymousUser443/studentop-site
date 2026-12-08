// Production UI + real temporary API/SQLite. GPS and photos are synthetic.
// Does not start Vite, a tunnel, the workspace runner or any production service.
import { createRequire } from 'node:module';
import { readFileSync,existsSync,mkdirSync,writeFileSync,mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
async function checkPageOrientation(page, {width, height}) {
  const rotated=width<height;
  await page.waitForFunction(({width,height,rotated})=>{
    const body=document.body, stage=document.querySelector('.game-stage'), transform=getComputedStyle(body).transform;
    const rect=body.getBoundingClientRect(), matrix=new DOMMatrixReadOnly(transform==='none'?undefined:transform);
    return stage?.clientWidth===(rotated?height:width)&&stage.clientHeight===(rotated?width:height)&&
      rect.left===0&&rect.top===0&&rect.width===width&&rect.height===height&&
      (rotated?matrix.a===0&&matrix.b===1&&matrix.c===-1&&matrix.d===0:transform==='none')&&
      !document.querySelector('.orientation-gate');
  },{width,height,rotated});
  check(`Logical landscape fills the ${width}×${height} viewport ${rotated?'with':'without'} rotation`,true);
}
async function open(mode='avif',viewport={width:1440,height:900},reducedMotion='reduce') {
  const context=await browser.newContext({viewport,reducedMotion});let failUpload=false, delayUpload=false, loseResponse=false;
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
async function checkPortraitMapGesture(page) {
  const world=page.locator('.map-world');
  const camera=()=>world.evaluate(el=>{
    const matrix=new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return {x:matrix.e,y:matrix.f,scale:matrix.a};
  });
  const point=await page.getByTestId('map-scene').evaluate(el=>{
    for(const x of [innerWidth*.45,innerWidth*.53,innerWidth*.60]) {
      for(const y of [innerHeight*.50,innerHeight*.56,innerHeight*.62]) {
        const hit=document.elementFromPoint(x,y);
        if(el.contains(hit)&&!hit.closest('button'))return {x,y};
      }
    }
    throw new Error('No visible map background to test gestures');
  });
  const initial=await camera();
  await page.mouse.dblclick(point.x,point.y);
  await page.waitForFunction(scale=>new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.map-world')).transform).a>scale,initial.scale);
  const before=await camera();
  await page.mouse.move(point.x,point.y);await page.mouse.down();
  await page.mouse.move(point.x,point.y+42,{steps:5});await page.mouse.up();
  await page.waitForFunction(x=>new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.map-world')).transform).e>x+15,before.x);
  const after=await camera();
  check('Portrait double-click zooms, and a physical Y drag pans only along logical X',Math.abs(after.y-before.y)<1&&after.scale===before.scale);
}
async function login(page,id) {
  await page.getByLabel('昵称',{exact:true}).fill('PHOTO-QA');await page.getByLabel('学号 / ID',{exact:true}).fill(id);
  await page.getByRole('button',{name:'登录并进入',exact:true}).click();await page.getByRole('button',{name:'继续旅程',exact:true}).click();
}
async function checkCompactEntry(page) {
  await page.locator('.entry-actions .enter-campus').waitFor();
  await page.getByLabel('学号 / ID',{exact:true}).focus();
  await page.evaluate(() => {
    Object.defineProperty(visualViewport,'height',{configurable:true,value:210});
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(() => {
    const button = document.querySelector('.entry-actions .enter-campus');
    const card = document.querySelector('.entry-card')?.getBoundingClientRect();
    if (!button || !card || card.left < 0 || card.right > visualViewport.width) return false;
    const rect = button.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return rect.width > rect.height && rect.top >= 0 && rect.bottom <= visualViewport.height && button.contains(hit);
  },undefined,{timeout:5000});
  check('Portrait login stays upright and tappable above the keyboard',true);
  check('Ordinary login has no password input',await page.locator('.entry-login input[type=password]').count()===0);
  await page.evaluate(() => {
    delete visualViewport.height;
    visualViewport.dispatchEvent(new Event('resize'));
  });
}
const photoEntry=page=>page.getByTestId('landmark-photo-entry');
const photoSheet=page=>page.getByTestId('landmark-photo-sheet');
// The landmark's eligibility status lives on the details page, which is inert while the drawer is open.
const waitForCheckIn=(page,reason)=>page.locator('[data-testid="check-in-status"][data-reason="'+reason+'"]').waitFor({state:'attached'});
async function checkRoundControls(page, state) {
  const layout=await photoSheet(page).locator('.photo-choices').evaluate(row=>{
    const content=row.closest('.landmark-photo-content');
    const buttons=[...row.querySelectorAll('.photo-action')];
    return {
      fits:row.scrollWidth<=row.clientWidth+1&&content.scrollWidth<=content.clientWidth+1,
      circles:buttons.length>=2&&buttons.every(button=>button.offsetWidth===44&&button.offsetHeight===44&&getComputedStyle(button).borderRadius==='50%'),
    };
  });
  check(state+' keeps the controls round and inside the postcard',layout.fits&&layout.circles);
}
async function selectWencui(page) {
  await page.locator('[data-testid="game-stage"][data-entered="true"]').waitFor();
  const cinematic=page.getByTestId('cinematic-screen');
  if(await cinematic.count()) {await page.getByRole('button',{name:'继续探索',exact:false}).click();await cinematic.waitFor({state:'detached'});}
  if(!await page.locator('.collection-modal').isVisible()) await page.getByTestId('dock-collection').click();await page.locator('.collection-item').filter({hasText:'文萃楼'}).click();
  await page.getByTestId('landmark-detail-page').waitFor();
}
async function openPhotoDrawer(page) {
  if (await photoEntry(page).getAttribute('data-ready') === 'false') {
    await page.getByTestId('landmark-locate').click();
    await waitForCheckIn(page,'ready');
  }
  await photoEntry(page).click();
  await photoSheet(page).getByRole('region',{name:'拍照打卡',exact:true}).waitFor();
}
async function checkLayeredPhotoMotion(page, rotated) {
  if (await photoEntry(page).getAttribute('data-ready') === 'false') await page.getByTestId('landmark-locate').click();
  await waitForCheckIn(page,'ready');
  await page.waitForFunction(() => !document.querySelector('.landmark-modal').hasAttribute('data-paper-moving'));
  const frames = await page.evaluate(async rotated => {
    const modal = document.querySelector('.landmark-modal');
    const detail = modal.querySelector('.landmark-copy');
    const sheet = modal.querySelector('.landmark-photo-sheet');
    const postcard = modal.querySelector('.landmark-postcard');
    const entry = detail.querySelector('.landmark-photo-entry');
    const x = element => {
      const bounds = element.getBoundingClientRect();
      return rotated ? bounds.top : bounds.left;
    };
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    async function motion(button) {
      button.click();
      await nextFrame();
      const animations = postcard.getAnimations();
      animations.forEach(animation => animation.pause());
      const at = time => {
        animations.forEach(animation => animation.currentTime = time);
        return { card: x(postcard), dialog: x(modal) };
      };
      const points = [at(0),at(130),at(600)];
      animations.forEach(animation => animation.finish());
      return points;
    }
    const [start, mid, end] = await motion(entry);
    const back = sheet.querySelector('.landmark-photo-back');
    const focusedBack = document.activeElement === back;
    const [, retreat, tucked] = await motion(back);
    return {start,mid,end,retreat,tucked,focusedBack,focusedEntry:document.activeElement === entry};
  },rotated);
  const { start, mid, end, retreat, tucked, focusedBack, focusedEntry } = frames;
  const mode = rotated ? 'Rotated portrait' : 'Landscape';
  check(mode + ': the same postcard slides from left to right and returns ' + JSON.stringify(frames),
    mid.card > start.card && mid.card < end.card && end.card-start.card>85 && retreat.card<end.card
    && Math.abs(tucked.card-start.card)<9);
  check(mode + ': moving the postcard leaves the dialog stationary',
    [mid,end,retreat,tucked].every(frame=>Math.abs(frame.dialog-start.dialog)<1));
  check(mode + ': focus follows the postcard and returns to the entry', focusedBack&&focusedEntry);
}
async function checkReturnedToDetails(page,action) {
  await page.getByTestId('photo-live-video').waitFor({state:'detached'});
  await page.waitForFunction(()=>{
    const entry=document.querySelector('[data-testid="landmark-photo-entry"]');
    return entry!==null&&document.activeElement===entry;
  },undefined,{timeout:5000});
  const tracksEnded=await page.evaluate(()=>{
    const tracks=window.__cameraTest.streams.flatMap(stream=>stream.getTracks());
    return tracks.length>0&&tracks.every(track=>track.readyState==='ended');
  });
  check(action+' restores focus to the details entry and releases the camera',
    tracksEnded&&await photoEntry(page).getAttribute('aria-expanded')==='false'&&await photoSheet(page).getAttribute('aria-hidden')==='true');
}
async function openCamera(page) {
  const live = page.getByTestId('photo-live-video');
  if (!await live.waitFor({timeout:1200}).then(() => true, () => false)) {
    const control = page.getByRole('button',{name:/^(开启相机拍照|重新拍摄)$/});
    if (await control.count()) await control.click();
  }
  await page.waitForFunction(()=>{const video=document.querySelector('[data-testid="photo-live-video"]');return video?.readyState>=2;});
}
async function takePhoto(page) {
  const dimensions=await page.getByTestId('photo-live-video').evaluate(video=>({width:video.videoWidth,height:video.videoHeight}));
  await page.getByTestId('photo-shutter-button').click();
  await page.getByTestId('photo-compression').waitFor({timeout:25000});
  return dimensions;
}
try {
  const animated=await open('avif',{width:1440,height:900},'no-preference');
  await animated.page.setViewportSize({width:320,height:640});
  await checkPageOrientation(animated.page,{width:320,height:640});
  await animated.page.locator('.entry-card[data-letter-ready]').waitFor();
  await checkCompactEntry(animated.page);
  await animated.page.setViewportSize({width:1440,height:900});
  await animated.page.getByRole('button',{name:'游客模式 · 进度仅保存在本机'}).click();
  await selectWencui(animated.page);
  await animated.page.locator('.landmark-modal[data-letter-ready]').waitFor();
  check('Landmark subtitle, verse and description use a continuous, staggered glyph reveal',await animated.page.getByTestId('landmark-detail-page').evaluate(detail=>{
    const glyphs=selector=>[...detail.querySelectorAll(selector+' .scroll-glyph')];
    const [title,subtitle,verse,body]=['h2','.landmark-place > p','.landmark-verse','.landmark-description'].map(glyphs);
    const delay=glyph=>parseFloat(getComputedStyle(glyph).getPropertyValue('--glyph-in'));
    return [title,subtitle,verse,body].every(line=>line.length>1&&delay(line[0])<delay(line.at(-1)))
      && delay(title[0])<delay(subtitle[0])&&delay(subtitle[0])<delay(verse[0])&&delay(verse[0])<delay(body[0]);
  }));
  await checkLayeredPhotoMotion(animated.page,false);
  await animated.page.setViewportSize({width:390,height:844});
  await checkPageOrientation(animated.page,{width:390,height:844});
  await checkLayeredPhotoMotion(animated.page,true);
  const scenery=animated.page.locator('.scenery-cloud-far .scenery-cloud');
  check('Cloud animation pauses while the landmark dialog is open',await scenery.evaluate(el=>getComputedStyle(el).animationPlayState)==='paused');
  await animated.page.locator('.landmark-modal .modal-close').click();
  await animated.page.locator('.landmark-modal').waitFor({state:'detached'});
  await animated.page.locator('.collection-modal .modal-close').click();
  await animated.page.waitForFunction(()=>document.querySelector('.game-stage')?.dataset.worldPaused==='false');
  await animated.page.mouse.move(195,720);
  await animated.page.waitForFunction(()=>{
    const scheme=document.querySelector('.game-stage').style;
    return parseFloat(scheme.getPropertyValue('--par-x'))>2&&Math.abs(parseFloat(scheme.getPropertyValue('--par-y')))<.5;
  });
  check('Scenery parallax follows the logical X axis in portrait',true);
  await animated.page.waitForFunction(()=>[...document.querySelectorAll('.campus-scenery img')].every(img=>img.complete&&img.naturalWidth>0));
  check('Native frame layers and arrival artwork are requested',
    ['backplate-v1.webp','ginkgo-v1.webp','maple-v1.webp','cloud-v1.webp','frost-frame.webp'].every(name=>network.some(n=>n.path.endsWith('/'+name))));
  check('The artwork sits below pins and cannot intercept map gestures',await animated.page.evaluate(()=>{
    const frame=document.querySelector('.campus-scenery'), markers=document.querySelector('.map-markers');
    return frame.parentElement===markers.parentElement && getComputedStyle(frame).pointerEvents==='none'
      && Number(getComputedStyle(frame).zIndex)<Number(getComputedStyle(markers).zIndex);
  }));
  await animated.page.screenshot({path:path.join(out,'scenery-portrait.png')});
  await animated.page.setViewportSize({width:1440,height:900});
  await checkPageOrientation(animated.page,{width:1440,height:900});
  await animated.page.screenshot({path:path.join(out,'scenery-landscape.png')});
  await animated.context.close();
  const guest=await open('avif',{width:390,height:844});await guest.page.getByRole('button',{name:'游客模式 · 进度仅保存在本机'}).click();
  check('Reduced motion keeps foliage and clouds static',await guest.page.locator('.campus-scenery img.scenery-branch,.campus-scenery img.scenery-cloud')
    .evaluateAll(layers=>layers.length===4&&layers.every(layer=>getComputedStyle(layer).animationName==='none')));
  await checkPageOrientation(guest.page,{width:390,height:844});
  await checkPortraitMapGesture(guest.page);
  await selectWencui(guest.page);
  check('Reduced motion renders the text without a stagger',await guest.page.getByTestId('landmark-detail-page').locator('.scroll-glyph').count()===0);
  check('Landmark starts on details without mounting the photo controls',
    await photoEntry(guest.page).getAttribute('aria-expanded')==='false'&&
    await photoSheet(guest.page).getAttribute('aria-hidden')==='true'&&
    await photoSheet(guest.page).locator('.photo-checkin').count()===0);
  check('AVIF worker/wasm not loaded before opening the photo drawer',!network.some(n=>/\.wasm$|avif\.worker/.test(n.path)));
  await photoEntry(guest.page).click();
  await guest.page.getByText('还没有到这儿哦～',{exact:true}).waitFor();
  check('Out of range keeps the compact camera trigger visibly inactive and closed',
    await photoEntry(guest.page).getAttribute('data-ready')==='false' && await photoSheet(guest.page).getAttribute('aria-hidden')==='true');
  await openPhotoDrawer(guest.page);
  check('Reduced motion lands the sheet without animating its geometry',await guest.page.getByTestId('landmark-postcard').evaluate(sheet=>{
    const modal=sheet.closest('.landmark-modal');
    return modal.dataset.reducedMotion==='true'&&
      !modal.getAnimations({subtree:true}).some(animation=>['transform','translate','scale','width'].includes(animation.transitionProperty));
  }));
  check('Guest sees honest login requirement and cannot fake an uploaded check-in',await guest.page.getByRole('button',{name:'登录后拍照打卡'}).isVisible());
  await guest.context.close();
  const unavailable=await open('unavailable');
  await login(unavailable.page,'photo-browser-unavailable');await selectWencui(unavailable.page);await openPhotoDrawer(unavailable.page);
  await waitForCheckIn(unavailable.page,'ready');
  await openCamera(unavailable.page);await unavailable.page.getByTestId('photo-shutter-button').click();
  await unavailable.page.getByRole('alert').filter({hasText:'AVIF 压缩未完成'}).waitFor();
  check('Failed AVIF encoding blocks upload instead of sending PNG/WebP/JPEG',await unavailable.page.getByTestId('photo-upload-button').count()===0&&store.db.prepare('SELECT count(*) AS n FROM photo_checkins').get().n===0);
  await unavailable.context.close();
  for(const mode of ['avif','wasm']) {
    const viewport=mode==='avif'?{width:1440,height:900}:{width:390,height:844};
    const h=await open(mode,viewport);const {page}=h;
    await checkPageOrientation(page,viewport);
    await login(page,'photo-browser-'+mode);await selectWencui(page);
    if(mode==='avif') await page.evaluate(()=>{window.__cameraTest.deny=true;});
    check(`${mode}: there are no file inputs or album entry points`,await page.locator('input[type="file"]').count()===0&&await page.getByRole('button',{name:'从相册选择'}).count()===0);
    check(`${mode}: camera is never requested before the user clicks`,await page.evaluate(()=>window.__cameraTest.requests.length===0));
    await openPhotoDrawer(page);
    if(mode==='avif') {
      await page.getByRole('alert').filter({hasText:'相机权限未开启'}).waitFor();
      check('Denied camera has retry feedback and no album fallback',await page.locator('input[type="file"]').count()===0);
      for(const action of ['cancel','escape']) {
        await page.evaluate(()=>{Object.assign(window.__cameraTest,{deny:false,defer:true,release:null});});
        await photoSheet(page).getByRole('button',{name:'开启相机拍照',exact:true}).click();
        await page.waitForFunction(()=>typeof window.__cameraTest.release==='function',undefined,{timeout:5000});
        if(action==='cancel')await photoSheet(page).getByRole('button',{name:'取消拍摄',exact:true}).click();
        else await page.keyboard.press('Escape');
        await page.evaluate(()=>{window.__cameraTest.release();window.__cameraTest.defer=false;});
        await page.waitForFunction(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')),undefined,{timeout:5000});
        if(action==='cancel') {
          check('Cancelling a pending camera request stops its late stream',await page.getByTestId('photo-live-video').count()===0);
        } else {
          await checkReturnedToDetails(page,'Escape during camera authorization');
          await openPhotoDrawer(page);
        }
      }
    }
    await openCamera(page);
    check(`${mode}: the shutter becomes active after verifying arrival`,await page.getByTestId('photo-shutter-button').isEnabled());
    check(`${mode}: rear-camera preference never requests audio`,await page.evaluate(()=>window.__cameraTest.requests.every(r=>r.audio===false&&r.video.facingMode.ideal==='environment')));
    await waitForCheckIn(page,'ready');
    if(mode==='avif')await page.screenshot({path:path.join(out,'desktop-live-preview.png')});
    const frame=await takePhoto(page);
    const label=await page.getByTestId('photo-compression').innerText();check(`${mode}: expected actual compression format`,label.startsWith('AVIF'));formats.push({requested:mode,label});
    const scale=Math.min(1,1920/Math.max(frame.width,frame.height)),width=Math.round(frame.width*scale),height=Math.round(frame.height*scale);
    check(`${mode}: live frame keeps aspect ratio within 1920 pixels`,label.includes(`${width} × ${height}`));
    check(`${mode}: live snapshot preview decodes`,await page.getByAltText('待上传照片预览').evaluate((img,width)=>img.complete&&img.naturalWidth===width,width));
    check(`${mode}: taking a frame releases every media track`,await page.evaluate(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))));
    const submit=page.getByTestId('photo-upload-button');await submit.scrollIntoViewIfNeeded();
    await checkRoundControls(page,mode+' captured photo');
    if(mode==='avif') {
      const preview=await page.getByAltText('待上传照片预览').getAttribute('src');
      await openCamera(page);await page.getByRole('button',{name:'取消拍摄',exact:true}).click();
      check('Cancelling a retake preserves the existing camera snapshot',await page.getByAltText('待上传照片预览').getAttribute('src')===preview);
      await openCamera(page);
      const requestsBeforeReturn=await page.evaluate(()=>window.__cameraTest.requests.length);
      await photoSheet(page).getByRole('button',{name:'返回风物详情',exact:true}).click();
      await checkReturnedToDetails(page,'Returning from live preview');
      await openPhotoDrawer(page);
      check('Reopening the drawer keeps the draft without restarting the camera',
        await page.getByAltText('待上传照片预览').getAttribute('src')===preview&&
        await page.evaluate(()=>window.__cameraTest.requests.length)===requestsBeforeReturn);
      await openCamera(page);await page.evaluate(()=>{window.__cameraTest.hidden=true;document.dispatchEvent(new Event('visibilitychange'));});
      await page.waitForFunction(()=>window.__cameraTest.streams.every(s=>s.getTracks().every(t=>t.readyState==='ended')));
      await page.evaluate(()=>{window.__cameraTest.hidden=false;document.dispatchEvent(new Event('visibilitychange'));});
      check('Background stops the camera and does not silently reopen it',await page.getByTestId('photo-live-video').count()===0);
      const draft=photoSheet(page).getByAltText('待上传照片预览');
      await page.setViewportSize({width:390,height:844});await checkPageOrientation(page,{width:390,height:844});
      await draft.waitFor();
      check('The open drawer keeps the same draft in a portrait viewport',await draft.getAttribute('src')===preview);
      await page.setViewportSize({width:1440,height:900});await checkPageOrientation(page,{width:1440,height:900});
      await draft.waitFor();
      check('Returning to a landscape viewport preserves the photo draft',await draft.getAttribute('src')===preview);
      await page.evaluate(()=>window.__photoGPS.set({latitude:40}));
      await photoSheet(page).getByRole('button',{name:'定位并显示朝向',exact:true}).click();
      await waitForCheckIn(page,'outside-map');
      await page.waitForFunction(()=>document.querySelector('[data-testid="photo-upload-button"]').disabled);
      check('Outside campus cannot upload a prepared image',await submit.isDisabled());
      await checkRoundControls(page,'Outside campus');
      await page.evaluate(gps=>window.__photoGPS.set(gps),PHOTO_ANCHORS.wencui);
      await page.evaluate(()=>window.__photoGPS.set({accuracy:80}));await waitForCheckIn(page,'poor-accuracy');check('Poor GPS accuracy keeps prepared photo but blocks upload',await submit.isDisabled());
      await page.evaluate(()=>window.__photoGPS.set({accuracy:5}));await waitForCheckIn(page,'ready');
      h.fail();await submit.click();await page.getByRole('alert').filter({hasText:'合成网络故障'}).waitFor();
      check('Failed upload does not mark progress or discard selected photo',await page.getByTestId('game-stage').getAttribute('data-progress')==='0'&&await page.getByAltText('待上传照片预览').isVisible());
      await page.screenshot({path:path.join(out,'desktop-upload-retry.png')});
      h.lose();await submit.click();await page.getByRole('alert').filter({hasText:'网络连接中断'}).waitFor();
      check('Lost success response is not shown as success before acknowledgement',await page.getByTestId('game-stage').getAttribute('data-progress')==='0');h.delay();
    }
    if(mode==='avif') await page.emulateMedia({reducedMotion:'no-preference'});
    const cueTrace = await page.evaluateHandle(() => {
      const events=[];
      window.addEventListener('liyun:ui-sfx', event => {
        if (event.detail.kind === 'reward') events.push({ phase:document.querySelector('[data-testid="cinematic-screen"]')?.dataset.cinemaPhase });
      });
      return events;
    });
    const entryTrace = mode === 'avif' ? await page.evaluateHandle(() => {
      const trace = { furthestX: 0, partialBorder: false };
      const sample = () => {
        const screen = document.querySelector('[data-testid="cinematic-screen"][data-timeline-ready]');
        if (!screen || screen.dataset.cinemaPhase !== 'settled') requestAnimationFrame(sample);
        const folio = screen?.querySelector('[data-cinema-art]');
        if (!folio) return;
        trace.furthestX = Math.min(trace.furthestX, new DOMMatrixReadOnly(getComputedStyle(folio).transform).m41);
        const border = Number.parseFloat(folio.querySelector('[data-frame-stroke]').getAttribute('stroke-dashoffset'));
        trace.partialBorder ||= border > 0 && border < .99;
      };
      requestAnimationFrame(sample);
      return trace;
    }) : null;
    await submit.click();
    if(mode==='avif')check('Uploading state disables duplicate submit',await submit.isDisabled());
    const performance=page.getByTestId('cinematic-screen');
    await performance.waitFor({timeout:20000});
    check(`${mode}: only server-confirmed upload updates point completion`,await page.getByTestId('game-stage').getAttribute('data-progress')==='3');
    const user=store.db.prepare('SELECT id FROM users WHERE student_id=?').get('photo-browser-'+mode), records=store.getPhotoCheckins(user.id);
    check(`${mode}: real backend has exactly one photo and matching progress`,records.length===1&&store.getProgress(user.id).state.discoveredIds.includes('wencui'));
    check(`${mode}: backend stored genuine requested format`,records[0].mimeType==='image/avif');
    const capture=performance.getByAltText(/本次打卡照片$/);
    await capture.waitFor();
    const shownHash=await capture.evaluate(async img=>{
      await img.decode();
      const bytes=await (await fetch(img.currentSrc)).arrayBuffer();
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), byte=>byte.toString(16).padStart(2,'0')).join('');
    });
    const storedHash=createHash('sha256').update(store.getPhotoImage(user.id,records[0].id).bytes).digest('hex');
    check(`${mode}: cinematic reveals exactly the uploaded AVIF through an in-memory URL`,shownHash===storedHash && (await capture.getAttribute('src')).startsWith('blob:'));
    if(mode==='avif') {
      await page.waitForFunction(()=>{
        const screen=document.querySelector('[data-testid="cinematic-screen"]');
        const clip=screen?.querySelector('[data-cinema-paper]').style.clipPath;
        const edge=clip?.startsWith('polygon(') ? Number.parseFloat(clip.split(',')[2]?.trim()) : 0;
        return screen?.dataset.cinemaPhase==='burn' && edge>48 && edge<78;
      });
      check('Ink impact outline stays hidden while the paper is burning',await performance.locator('[data-cinema-imprint]').evaluate(el=>getComputedStyle(el).opacity==='0'));
      await page.screenshot({path:path.join(out,'checkin-embers.png')});
    }
    await page.waitForFunction(()=>document.querySelector('[data-testid="cinematic-screen"]')?.dataset.cinemaPhase==='settled');
    if (entryTrace) {
      const entry = await entryTrace.jsonValue();
      check('Postcard starts off-screen and its border draws during entry ' + JSON.stringify(entry), entry.furthestX < -200 && entry.partialBorder);
    }
    const cues=await cueTrace.jsonValue();
    check(`${mode}: only the seal impact emits a cinematic sound`,JSON.stringify(cues)===JSON.stringify([{phase:'impact'}]));
    await page.screenshot({path:path.join(out,`checkin-settled-${mode}.png`)});
    await page.getByRole('button',{name:'继续探索',exact:false}).click();
    await performance.waitFor({state:'detached'});
    await selectWencui(page);await openPhotoDrawer(page);
    await page.getByAltText('我的打卡照片').waitFor();await page.getByAltText('我的打卡照片').evaluate(img=>img.decode());
    await page.screenshot({path:path.join(out,`${mode}-saved-${mode==='avif'?'desktop':'mobile'}.png`)});
    if(mode==='avif') {
      await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'继续旅程',exact:true}).click();await selectWencui(page);await openPhotoDrawer(page);
      await page.getByAltText('我的打卡照片').waitFor();await page.getByAltText('我的打卡照片').evaluate(img=>img.decode());
      check('Reload restores real photo and cloud progress without a fresh GPS fix',await page.getByTestId('game-stage').getAttribute('data-progress')==='3');
      await page.setViewportSize({width:844,height:390});await page.getByAltText('我的打卡照片').scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(out,'mobile-saved-photo.png')});
    }
    if(mode==='wasm') {
      await page.getByRole('button',{name:'关闭面板',exact:true}).click();
      await page.locator('.collection-modal').waitFor();
      store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);expectedFailures.push('Injected expired session');
      await selectWencui(page);await openPhotoDrawer(page);await page.getByRole('button',{name:'登录已过期，重新登录',exact:true}).click();
      await page.getByLabel('昵称',{exact:true}).waitFor();
      check('Expired session has a working sign-in recovery path',await page.getByLabel('昵称',{exact:true}).isVisible());
      await login(page,'photo-browser-'+mode);await selectWencui(page);await openPhotoDrawer(page);await page.getByAltText('我的打卡照片').waitFor();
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
