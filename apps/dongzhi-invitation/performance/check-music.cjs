// Additional checks for the offline library bundle, with real media clocks.
const {chromium}=require(process.env.PW_PATH||'playwright')
const path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})
 try {
 const ctx=await browser.newContext({viewport:{width:1280,height:720},offline:true})
 const pg=await ctx.newPage(),errors=[]
 ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 pg.on('pageerror',e=>errors.push(e.message))
 await pg.goto(pathToFileURL(path.resolve(process.argv[2],'一阳来复-现场大屏.html')).href)
 await pg.waitForFunction('typeof ready!=="undefined"&&ready')
 await pg.locator('.action').click()
 await pg.waitForFunction('Object.values(music).every(a=>a.duration>0)')
 const list=await pg.evaluate(()=>Object.entries(cueSheet).map(([name,data])=>[name,data.start,Math.abs(music[name].duration-data.map.length/100)]))
 assert.equal(list.length,12)
 for(const [name,start,drift] of list){
  assert(drift<.12,name+' '+drift)
  if(!start)continue
  await pg.evaluate(id=>{jump(id);if(id===1)skip()},start)
  await pg.waitForFunction(name=>melody===name&&music[name].currentTime>.27&&!music[name].paused,name)
  console.log('playing',name,start)
 }
 const popup=ctx.waitForEvent('page')
 await pg.keyboard.press('p')
 const desk=await popup
 await desk.waitForSelector('#react')
 await pg.evaluate(()=>{jump(37);music.lights.currentTime=104})
 await desk.waitForFunction(()=>document.querySelector('#piece').textContent.includes('弦乐起'))
 await pg.waitForFunction('soundField.notes.length>0&&soundField.bass>0')
 await desk.locator('#react').click()
 assert(await pg.evaluate(()=>!responsive&&!soundField.notes.length&&!soundField.bass&&!music.lights.paused))
 await pg.waitForTimeout(300)
 await desk.locator('#react').click()
 await pg.waitForFunction('soundField.swell>0')
 await pg.keyboard.press('m')
 assert(await pg.evaluate(()=>muted&&soundField.hit===0&&!soundField.notes.length))
 await pg.waitForTimeout(300);await pg.keyboard.press('m')
 const saved=await pg.evaluate(()=>{jump(18);return music.lights.currentTime})
 await pg.waitForTimeout(2700)
 assert(await pg.evaluate(()=>music.lights.paused))
 await pg.evaluate(()=>jump(36))
 await pg.waitForFunction('!music.lights.paused')
 assert(await pg.evaluate(()=>music.lights.currentTime)>=saved)
 // Exercise all adjacent routes in both directions, including rapid re-entry.
 await pg.evaluate(()=>{
  for(const step of [1,-1]){
   for(let i=step===1?0:program.length-1;i>=0&&i<program.length;i+=step){
    move(i)
    for(const age of [.16,.76,1.29,5]){
     transitionAt=started=stepAt=performance.now()-age*1000
     projectFrame(performance.now())
    }
   }
  }
 })
 await pg.waitForTimeout(1650)
 console.log('reset',await pg.evaluate(()=>[current().id,!!stage.querySelector('.flying'),melody,Object.entries(music).map(([k,a])=>[k,a.currentTime,a.paused])]))
 assert(await pg.evaluate(()=>!stage.querySelector('.flying')&&!melody&&Object.values(music).every(track=>track.paused&&track.currentTime<.1)))
 assert.deepEqual(errors,[])
 console.log('PASS 12 tracks, envelope timing, presenter cue, silence, resume, bidirectional navigation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})