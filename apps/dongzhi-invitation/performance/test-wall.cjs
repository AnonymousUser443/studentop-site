// Local end-to-end test against the actual release HTML, using an isolated database.
const {chromium}=require(process.env.PW_PATH||'playwright')
const {spawn}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]),dest=path.resolve(process.argv[3]),audio=process.argv[4]
const origin='http://127.0.0.1:18919',admin='http://127.0.0.1:18920'
fs.mkdirSync(dest,{recursive:true})
;(async()=>{
 const api=spawn('python',[path.join(__dirname,'../gallery_server.py'),'--port','18919','--admin-port','18920','--db',path.join(dest,'test-'+Date.now()+'.db')],{stdio:['ignore','pipe','inherit']})
 let b
 try{
 await Promise.race([once(api.stdout,'data'),once(api,'exit').then(()=>{throw Error('Gallery service failed')})])
 b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const m=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),pg=await b.newPage({viewport:{width:1440,height:810}}),review=await b.newPage()
 const errors=[]
 for(const page of [pg,m,review]){
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await page.route('**/*',async r=>{
   const url=new URL(r.request().url())
   if(url.origin===admin||url.pathname.startsWith('/api/'))return r.continue()
   if(url.origin!==origin)return r.abort()
   if(url.pathname==='/dongzhi/score/marks.js')return r.fulfill({contentType:'application/javascript',body:audio?'window.dongzhiScore='+fs.readFileSync(path.join(audio,'marks.json'),'utf8'):' '})
   const file=url.pathname.startsWith('/dongzhi/score/')&&audio?path.join(audio,path.basename(url.pathname)):path.join(root,url.pathname+(url.pathname.endsWith('/')?'index.html':''))
   if(!fs.existsSync(file)){errors.push(file);return r.fulfill({status:404,body:''})}
   return r.fulfill({path:file})
  })
 }
 await review.goto(admin)
 await review.locator('[data-mode=live]').click()
 await review.waitForFunction('document.querySelector("[data-mode=live]").getAttribute("aria-pressed")==="true"')
 await m.goto(origin+'/dongzhi/?post')
 await m.waitForFunction('document.querySelector("#visibility").textContent.includes("立即")')
 await pg.goto(origin+'/dongzhi/show/?gallery')
 const snap=(p,file)=>p.screenshot({path:path.join(dest,file+'.jpg'),quality:87,type:'jpeg'})
 await pg.waitForSelector('#wall .scan')
 await pg.waitForTimeout(1900)
 await snap(pg,'empty');await snap(m,'phone')
 const submit=async(name,title)=>{
  await m.setInputFiles('#photo',path.join(__dirname,'media',name+'.webp'))
  await m.fill('#caption',title);await m.fill('#author','雅集试展')
  await m.check('#consent')
  const req=m.waitForResponse(r=>r.request().method()==='POST')
  await m.click('#send')
  const data=await (await req).json()
  assert(data.id);return data
 }
 const a=await submit('workshop','一盏鱼灯')
 assert(a.visible)
 await pg.waitForFunction('document.querySelector("#work strong").textContent==="一盏鱼灯"')
 await pg.waitForTimeout(1100);await snap(pg,'new');await snap(m,'receipt')
 await m.click('#viewWorks');await m.waitForSelector('#album figure');await m.locator('#album button').click()
 await pg.keyboard.press('b')
 assert((await submit('shoes','一针一线')).visible)
 assert((await submit('feast','冬日暖食')).visible)
 await pg.waitForTimeout(2100);assert.equal(await pg.evaluate(()=>current().id),39)
 await pg.keyboard.press('End')
 await pg.waitForSelector('#sequence button:nth-child(2)')
 await pg.waitForTimeout(1950);await snap(pg,'three')
 await pg.getByRole('button',{name:'一盏鱼灯'}).click()
 await pg.waitForFunction('document.querySelector("#work strong").textContent==="一盏鱼灯"')
 await review.locator('article').filter({hasText:'一盏鱼灯'}).getByText('撤下').click()
 await pg.waitForFunction('wall.size===2')
 await review.locator('[data-mode=open]').click()
 await m.waitForFunction('document.querySelector("#visibility").textContent.includes("审核")')
 const c=await submit('gift','待展 <图>')
 assert(!c.visible)
 assert.equal((await pg.request.get(origin+'/api/dongzhi/'+c.id)).status(),404)
 await review.locator('article').filter({hasText:'待展'}).getByText('通过并展示').click()
 await pg.waitForFunction('wall.size===3')
 // Feed two bursts while the first scroll is still on display.
 await review.locator('[data-mode=live]').click()
 await review.waitForFunction('document.querySelector("[data-mode=live]").getAttribute("aria-pressed")==="true"')
 const burst=async name=>{
  const jpeg=await m.evaluate(async url=>{
   const img=new Image();img.src=url;await img.decode()
   const canvas=document.createElement('canvas')
   canvas.getContext('2d').drawImage(img,0,0,300,150)
   return canvas.toDataURL('image/jpeg').split(',')[1]
  },'/assets/media/dongzhi/media/'+name+'.webp')
  const r=await m.request.post(origin+'/api/dongzhi/',{headers:{Origin:origin,'X-Title':name,'Content-Type':'image/jpeg','X-Consent':'yes','X-Live':'yes'},data:Buffer.from(jpeg,'base64')})
  assert.equal(r.status(),201)
 }
 await burst('deer');await pg.evaluate(()=>wall.poll())
 await pg.waitForFunction('document.querySelector("#work strong").textContent==="deer"')
 await burst('spring');await burst('fir');await pg.evaluate(()=>wall.poll())
 await pg.waitForFunction('wall.size===6')
 await pg.waitForFunction('document.querySelector("#work strong").textContent==="spring"')
 await pg.waitForFunction('document.querySelector("#work strong").textContent==="fir"')
 await snap(pg,'burst')
 console.log('PASS multi-upload sequence')
 await review.locator('[data-mode=closed]').click()
 await pg.waitForFunction('!document.querySelector("#wall .scan")')
 const popup=pg.waitForEvent('popup');await pg.keyboard.press('p');const desk=await popup
 await desk.click('#feed');await pg.waitForFunction('wall.size===0')
 await desk.close()
 await m.click('#cancelPost')
 await m.click('#action');await m.click('#skip');await m.waitForSelector('#crafts button')
 await m.locator('#crafts button').nth(1).click();await m.waitForTimeout(1250);await snap(m,'fish')
 assert.deepEqual(errors,[])
 console.log('PASS QR entry, instant upload, phone exhibition, no hijack, selection, removal, review, closure, local-only, mobile lamp')
 }finally{await b?.close();api.kill()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1})
