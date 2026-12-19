// Optional touch rehearsal. Only opens the offline launcher and its local files.
const {chromium}=require(process.env.PW_PATH||'playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl','--mute-audio']})
 try{
  const p=await browser.newPage({hasTouch:true,offline:true,reducedMotion:'reduce',viewport:{width:1280,height:800}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const cdp=await p.context().newCDPSession(p)
  const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,
   touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))})
  const drag=async(from,to)=>{
   await touch('Start',from);await touch('Move',to);await touch('End')
  }
  const center=async selector=>{
   const b=await p.locator(selector).boundingBox()
   return [b.x+b.width/2,b.y+b.height/2]
  }
  const tap=async selector=>p.touchscreen.tap(...await center(selector))
  const settle=()=>p.waitForTimeout(410)
  const state=()=>p.evaluate(()=>[current().id,part,card,shown,selected])
  const next='.grip.right [data-action=next]'
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'一阳来复-触屏启动.html')).href,{waitUntil:'commit'})
  await p.waitForURL(/\?touch$/)
  await p.waitForFunction('typeof ready!=="undefined"&&ready')
  assert(await p.evaluate(()=>stageTouch.emulate&&!document.getElementById('grips').hidden))
  await tap('#scene .action');await tap(next)
  assert.equal((await state())[0],1)
  await settle();await drag([865,491],[630,500])
  assert.equal((await state())[0],2)
  await tap('.grip.right [data-action=menu]');await tap('[data-action=chapter3]')
  await tap('.pages [data-action="jump14.5"]');await settle()
  const a=await center('.tag:nth-child(2)'),b=await center('.tag:nth-child(4)')
  await touch('Start',a,b);await touch('End')
  await touch('Start',a);await touch('Cancel')
  await drag(a,b)
  assert.deepEqual(await state(),[14.5,0,-1,false,-1])
  await p.touchscreen.tap(...a);await settle();await tap(next)
  assert.deepEqual(await state(),[14.5,1,1,false,-1])
  await settle();await p.evaluate(()=>jump(21))
  await drag(await center('#chars button:first-child'),await center('#chars button:last-child'))
  assert.deepEqual(await state(),[21,9,-1,false,-1])
  await p.evaluate(()=>jump(28));await tap('.choices button:nth-child(2)')
  await tap('#scene .action');await tap('#scene .action')
  assert.deepEqual(await state(),[28,0,-1,true,1])
  await settle();await p.keyboard.press('End')
  await drag([864,416],[696,416]);assert.deepEqual(await state(),[40,1,-1,false,-1])
  await settle();await drag([696,416],[864,416]);assert.deepEqual(await state(),[40,0,-1,false,-1])
  await settle();await tap(next);await settle();await tap('#localAct button')
  assert.deepEqual(await state(),[41,1,-1,false,-1])
  assert.deepEqual(errors,[])
  console.log('PASS touch, offline launcher, letterbox, multi-touch, cards, writing, quiz, gallery and finale')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
