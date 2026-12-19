// Run against the standalone artifacts, using locally installed Playwright and Edge.
const {chromium}=require(process.env.PW_PATH||'playwright')
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict')
const root=path.resolve(process.argv[2]),shots=path.resolve(root,'../检查')
fs.mkdirSync(shots,{recursive:true})
const file=name=>pathToFileURL(path.join(root,name)).href
const errors=[],calls=[]
const normal=process.argv.includes('--motion')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:normal?['--enable-unsafe-swiftshader']:['--disable-webgl']})
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:720},offline:true,reducedMotion:normal?'no-preference':'reduce'})
 ctx.on('request',r=>{if(/^https?:/.test(r.url()))calls.push(r.url().slice(0,100))})
 ctx.on('page',p=>{p.on('pageerror',e=>{errors.push(e.message);console.log('page',e.message.slice(0,220))})
 p.on('console',m=>{if(m.type()==='error'){console.log('error',m.text().slice(0,200));errors.push(m.text().slice(0,200))}})})
 const pg=await ctx.newPage()
 pg.setDefaultTimeout(12000)
 await pg.goto(file('一阳来复-现场大屏.html'))
 await pg.waitForFunction('typeof ready!=="undefined" && ready')
 const key=async(k,p=pg)=>{await pg.evaluate(()=>{lastAction=-1000});await p.keyboard.press(k)}
 const state=()=>pg.evaluate(()=>[current().id,card,part,shown,selected])
 const snap=async(name)=>{
  await pg.evaluate(async()=>{projectFrame(performance.now());await Promise.all(Array.from(scene.querySelectorAll('img'),img=>img.decode()))})
  await pg.screenshot({path:path.join(shots,name+'.jpg'),type:'jpeg',quality:87})
 }
 console.log('ready',await pg.evaluate(()=>[program.length,total,puppet.ready,document.fonts.status,world.width,Object.keys(art).length]))
 if(normal){
  await snap('first')
  await pg.locator('.action').click()
  for(const sec of [1.1,3.9,6.7,9.5]){
   await pg.waitForFunction('elapsed()>='+sec)
   await snap('open'+sec)
   console.log('opening',await pg.evaluate(()=>[elapsed(),score.currentTime,melody,music[melody].paused]))
  }
  assert.equal(await pg.evaluate(()=>melody),await pg.evaluate(()=>playlist.length?'daybreak':'frost'))
  assert(await pg.evaluate(()=>score.currentTime>8.5))
  await key('ArrowRight')
  await pg.waitForTimeout(520);await snap('wipe')
  // Execute all rendering paths at entry, half wipe, settle and on long holds.
  const bounds=await pg.evaluate(()=>{
   const bad=[]
   for(const [i,p] of program.entries()){
    move(i)
    for(const a of [.01,.52,2.33,61]){
     transitionAt=started=stepAt=performance.now()-a*1000
     projectFrame(performance.now())
    }
    for(const anim of scene.getAnimations({subtree:true}))if(anim.effect.getTiming().iterations===1)anim.finish()
    const st=stage.getBoundingClientRect()
    for(const el of scene.querySelectorAll('.copy,.wing,.tag,.quizcopy button,.steps')){
     const r=el.getBoundingClientRect()
     if(r.left<st.left-1||r.top<st.top-1||r.bottom>st.bottom+1||r.right>st.right+1)bad.push([p.id,el.className])
    }
   }
   return bad
  })
  assert.deepEqual(bounds,[])
  for(const id of [4,10,15,20,34,35,37,41]){
   await pg.evaluate(id=>jump(id),id)
   await pg.waitForTimeout(1900)
   if(id===37)await key('c')
   const track=await pg.evaluate(()=>[melody,music[melody].currentTime,music[melody].paused])
   assert.equal(track[0],await pg.evaluate(()=>playlist.length)?({4:'view',10:'snow',15:'clear',20:'brush',34:'lights',35:'lights',37:'lights',41:'lights'})[id]:id===15?'ritual':id>=22?'warmth':'frost')
   assert(track[1]>.2&&!track[2],JSON.stringify(track))
   await snap('live'+id)
   if(id===34){
    await pg.waitForFunction('elapsed()%6.71>3.6 && elapsed()%6.71<3.71')
    await snap('blink')
   }
   await pg.waitForTimeout(1400);await snap('hold'+id)
  }
  await pg.setViewportSize({width:1920,height:1080})
  await pg.evaluate(()=>jump(34));await pg.waitForTimeout(2450);await snap('full')
  await pg.setViewportSize({width:1024,height:768})
  await pg.evaluate(()=>jump(14.5));await pg.waitForTimeout(2000);await snap('standard')
  await key('g');await snap('menu')
 }else{
  const pop=ctx.waitForEvent('page');await key('p');const desk=await pop
  await desk.waitForSelector('#lines')
  await key('Space',desk);assert.equal((await state())[0],1)
  await key('Home');assert.equal((await state())[0],0)
  for(let i=0;i<43;i++){
   const [id]=await state()
   assert.equal(id,i<15?i:i===15?14.5:i-1)
   await snap(String(id))
   if([13,14,16].includes(id)){
    await key('i');await snap('archive'+id);await key('Escape')
   }
   if(id===14.5){
    for(const k of [4,0,5,1,2,3,6,7]){
     await key('Space');assert.equal((await state())[1],k)
     await key('Space');assert.equal((await state())[2],1)
     await key('Space');assert.equal((await state())[2],2)
     await snap('sign'+k);await key('Space')
    }
    assert.equal(await pg.locator('.done').count(),8)
    await key('8');await key('h');assert.equal((await state())[1],-1)
   }
   if(id>=27&&id<=31){
    await key('abcd1'[id-27]);assert.equal((await state())[4],(id-27)%4)
    await key('Space');assert.equal((await state())[3],true)
    assert.equal((await pg.locator('.true b').textContent()),'CBBCB'[id-27])
    await snap('reveal'+id)
   }
   if([15,19,20,21,25,35,37,38].includes(id)){
    for(let k=0;k<({15:4,21:9,25:3}[id]||1);k++)await key('c')
    await snap('cue'+id)
    if(id===21)assert.equal(await pg.locator('.written').count(),9)
   }
   if(id===35){
    await key('c');await snap('third')
    assert.equal(await pg.locator('#flower .petal').count(),5)
    assert.equal(await pg.locator('#flower .medallion text').textContent(),'吉')
   }
   if(id===40){
    await desk.locator('#files').setInputFiles([path.join(shots,'1.jpg'),path.join(shots,'4.jpg')])
    await pg.waitForFunction('works.length===2')
    await key('c');await snap('works')
    await pg.waitForFunction('document.querySelector("#work").dataset.visible===works[1]')
    assert.equal(await pg.locator('#work figcaption strong').textContent(),'现场手作')
   }
   if(id===41){
    await key('c');assert(await pg.locator('.copy').evaluate(el=>el.getAttribute('aria-hidden')==='true'&&getComputedStyle(el).opacity==='0'))
    await desk.locator('#clear').click();assert.equal(await pg.evaluate(()=>works.length),0)
   }
   if(i<42)await key('Space')
  }
  await key('g');await pg.locator('[data-action="jump14.5"]').click()
  await key('n');assert.equal((await state())[0],15)
  await key('b');await pg.locator('.wing').nth(1).click();assert.equal((await state())[0],36)
  await key('End');await key('t');await key('m')
  assert(await pg.evaluate(()=>muted&&music[melody].muted&&clockSince>0))
  await key('Home');assert.equal(await pg.evaluate(()=>clockSeconds()),0)
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');assert.equal((await state())[0],1)
  await key('f');await pg.waitForFunction('!!document.fullscreenElement')
  await key('f');await pg.waitForFunction('!document.fullscreenElement')
  await key('Escape');assert(await pg.evaluate(()=>elapsed()>=9))
  await key('ArrowLeft');assert.equal((await state())[0],0)
  await key('p');await desk.locator('#jump').selectOption('15');await desk.locator('#go').click()
  await desk.locator('[data-action=pick4]').click()
  assert.equal((await state())[1],4)
  await desk.screenshot({path:path.join(shots,'desk.jpg')})
  await desk.close()
  await pg.goto(file('主持手册.html'))
  assert.equal(await pg.locator('section').count(),54)
  await pg.pdf({path:path.join(root,'主持手册.pdf'),format:'A4',printBackground:true,preferCSSPageSize:true})
 }
 assert.deepEqual(errors,[]);assert.deepEqual(calls,[])
 console.log('PASS',normal?'motion':'43 scenes + cues + print',errors,calls)
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,850));process.exitCode=1})
