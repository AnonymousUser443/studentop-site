const music={letter:score},levels={letter:0},playlist=Object.keys(cueSheet).filter(k=>k!=='letter')
let volume=.54,melody='',lastMix=0,chimes,lastHit=-2000
for(const k of playlist.length?playlist:['frost','ritual','warmth']){
 const audio=new Audio()
 audio.preload='metadata';audio.src=media[k];audio.loop=true;audio.volume=0
 music[k]=audio;levels[k]=0
}
const played=new Set()
function rewind(track){
 track.volume=0;track.pause()
 if(track.currentTime)track.currentTime=0
}
for(const track of Object.values(music)){
 // During rapid chapter skips, a pending play can complete after Home.
 for(const event of ['playing','pause'])track.addEventListener(event,()=>{
  if(!melody&&(!track.paused||track.currentTime>.005))rewind(track)
 })
}
function trackFor(id){
 if(!id)return ''
 if(id===1&&!reduced&&elapsed()<8.85)return 'letter'
 return playlist.length?playlist.findLast(k=>cueSheet[k].start<=id)
  :id>=22?'warmth':id>=11&&id<=17?'ritual':'frost'
}
function mixMusic(){
 const now=performance.now(),d=min(.25,max(0,(now-lastMix)/1000))
 lastMix=now
 let power=0
 for(const k of Object.keys(music)){
  levels[k]=clamp(levels[k]+(melody===k?1:-1)*d*(k==='letter'?.72:.46))
  power+=sin(levels[k]*PI/2)**2
 }
 for(const [k,track] of Object.entries(music)){
  track.volume=sin(levels[k]*PI/2)*volume/sqrt(max(1,power))
  track.muted=muted||document.hidden
  if(!levels[k]&&k!==melody&&!track.paused)track.pause()
 }
 sampleMusic()
}
function changeMusic(){
 const next=trackFor(current().id)
 if(melody===next)return
 melody=next
 if(!next){
  played.clear()
  for(const [key,track] of Object.entries(music)){levels[key]=0;rewind(track)}
  setTimeout(()=>{if(!melody)for(const track of Object.values(music))rewind(track)},120)
  sampleMusic();return
 }
 const track=music[next]
 // Returning to a chapter resumes its music. Home rewinds every track.
 if(next==='letter'){levels.letter=1;track.currentTime=0}
 if(!played.has(next)){
  track.currentTime=next==='lights'&&current().id>=40?96:0
  played.add(next)
 }
 mixMusic()
 if(!document.hidden)track.play().catch(()=>{})
}
function ring(){
 if(muted||document.hidden||performance.now()-lastHit<1100||!window.AudioContext)return
 lastHit=performance.now()
 chimes??=new AudioContext()
 chimes.resume().catch(()=>{})
 const now=chimes.currentTime
 for(const [ratio,strength] of [[1,.12],[1.212,.046],[2.04,.04],[2.8,.024],[4.21,.013]]){
  const osc=chimes.createOscillator(),gain=chimes.createGain()
  osc.frequency.value=392*ratio
  gain.gain.setValueAtTime(.0001,now)
  gain.gain.exponentialRampToValueAtTime(strength,now+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,now+3.8/Math.sqrt(ratio))
  osc.connect(gain).connect(chimes.destination);osc.start();osc.stop(now+4)
 }
}
function hush(){
 foley.hush();mixMusic()
 if(muted||document.hidden){chimes?.close();chimes=null}
 $('volume').textContent=muted?'静音':'有声'
}
let hideFlash,hideNav
function notice(text){
 $('flash').textContent=text;$('flash').hidden=false
 clearTimeout(hideFlash);hideFlash=setTimeout(()=>$('flash').hidden=true,1700)
}
function move(i){
 if(i<0||i>=program.length)return
 craftFlight.clear()
 lastLayout=takeLayout()
 capture()
 leavePage(i)
 const old=pos
 pos=i;card=selected=-1;if(!i)cutIndex=0;part=current().id===35?cutIndex:0;shown=archive=false
 transitionAt=started=stepAt=workChange=performance.now()
 if(!i){clockSince=clockBank=0;collected.clear();pageant.reset();festivalLight.reset()}
 else if(!old&&i<program.length-2)setClock(true)
 if(current().id>=40)setClock(false)
 if(current().scene==='pass'&&old!==0)started-=9500
 if(!i||!old)wipe=false
 menuToggle(false);$('nav').hidden=true;$('flash').hidden=true
 changeMusic()
 if(current().scene==='finale')festivalLight.beginFinale()
 if(i>1)foley.cue(i>old?'open':'shut',i%3)
 renderScreen(true)
 if(current().scene==='gallery')wall.poll()
}
function jump(id){move(program.findIndex(p=>p.id===id))}
function skip(){
 if(pos===1&&elapsed()<9){started-=9500;changeMusic();renderScreen()}
}
function advance(){
 const s=current().scene
 if(archive){archive=false;renderScreen();return}
 if(s==='pass'&&!reduced&&elapsed()<9){skip();return}
 if(s==='cards'){
  if(card<0){
   card=order.find(k=>!collected.has(k))??-1
   if(card<0){move(pos+1);return}
  }else if(part<2){
   part++
   if(part===2){collected.add(card);if(card===4)ring()}
  }else{part=0;card=-1}
  foley.cue(part===2?'stamp':'letter')
 }else if(s==='quiz'&&!shown){shown=true;stepAt=performance.now();foley.cue('stamp')}
 else{move(pos+1);return}
 renderScreen()
}
function interact(){
 const s=current().scene
 if(winterScenes.interactive(s)){winterScenes.stir(s);return}
 const count={objects:5,song:3,writing:10,flavors:4,paper:3}
 if(s==='gallery'){part=wall.next();workChange=performance.now();renderScreen();return}
 if(s==='sachet'){
  if(panorama.tug(performance.now()/1000,part%2?1:-1)){stepAt=performance.now();part++;foley.cue('pouch')}
  return
 }
 if(s==='workshop'||s==='gift'){
  if(pageant.respond())foley.cue('fish')
  return
 }
 if(s==='plum'){
  if(!reduced&&performance.now()-stepAt<1150)return
  stepAt=performance.now();foley.cue('calendar');return
 }
 if(s==='paper'||s==='flavors'){
  if(!reduced&&(shotAge()<1.18||performance.now()-stepAt<(s==='paper'?880:1070)))return
  stepAt=performance.now()
 }
 if(s==='lantern'){
  if(!reduced&&!pageant.respond())return
  festivalLight.ignite(!part)
  stepAt=performance.now();part=1
 }
 else if(s==='finale')part=1-part
 else if(count[s])part=(part+1)%count[s]
 else return
 if(s==='objects'&&part===4)ring()
 else foley.cue(s==='paper'?'paper':s==='lantern'?'fish':'calendar',part%3)
 renderScreen()
}
let lastAction=-1000,prevCommand=''
function command(cmd){
 if(!ready||!cmd)return
 foley.enable()
 if(melody&&music[melody].paused&&!document.hidden)music[melody].play().catch(()=>{})
 const now=performance.now(),s=current().scene
 if(prevCommand===cmd&&now-lastAction<245)return
 lastAction=now;prevCommand=cmd
 const n=Number(cmd.replace(/^[a-z]+/,''))
 if(cmd==='feed'&&wall.online)return wall.toggle()
 if(cmd.startsWith('work')&&s==='gallery'&&n<wall.count()){part=n;workChange=performance.now();renderScreen();return}
 if(cmd.startsWith('jump'))return jump(n)
 if(cmd.startsWith('pick')&&s==='cards'){card=n;part=0;foley.cue('letter')}
 else if(cmd.startsWith('item')&&s==='objects'){part=n;if(n===4)ring()}
 else if(cmd.startsWith('answer')&&s==='quiz'&&!shown){
  if(n===selected||n<0||n>=4)return
  selected=n;foley.cue('open',n%3)
 }
 else if(cmd.startsWith('write')&&s==='writing'){part=n+1;foley.cue('stamp')}
 else if(cmd==='shelf'&&s==='cards'){card=-1;part=0}
 else if(cmd==='leave'&&s==='cards')return move(pos+1)
 else if(cmd==='archive'&&references[current().id]){archive=!archive;foley.cue(archive?'letter':'shut')}
 else if(cmd==='escape'){
  if(!$('index').hidden)return menuToggle(false)
  if(archive)archive=false
  else if(s==='cards'){card=-1;part=0}
  else return skip()
 }
 else if(cmd==='volume'){muted=!muted;hush();stageTouch.settings();notice(muted?'已静音':'声音已开启');return}
 else if(cmd==='full'){
  const promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
  if(promise)promise.catch(()=>notice('可按 F11 全屏'))
  else notice('可按 F11 全屏')
  return
 }
 else if(cmd==='react'){responsive=!responsive;sampleMusic();updateClock();return}
 else if(cmd==='timer'){setClock(!clockSince);stageTouch.settings();if(!desk||desk.closed)notice(clockSince?'继续计时':'暂停计时');return}
 else if(cmd==='notes')return openDesk()
 else if(cmd==='menu')return menuToggle()
 else if(cmd==='prev'){
  if(archive)archive=false
  else if(s==='quiz'&&shown)shown=false
  else if(s==='cards'&&card>=0){if(part)part--;else card=-1}
  else return move(pos-1)
 }
 else if(cmd==='next')return advance()
 else if(cmd==='act')return interact()
 else return
 renderScreen()
}
function keyAction(e){
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest?.('input,select,textarea'))return
 const key=e.key.toLowerCase(),s=current().scene
 let cmd={arrowright:'next',pagedown:'next',' ':'next',arrowleft:'prev',pageup:'prev',home:'jump0',end:'jump40',g:'menu',p:'notes',f:'full',m:'volume',t:'timer',escape:'escape',c:'act',h:'shelf',n:'leave',b:'jump39',i:'archive'}[key]
 if(s==='cards'&&/^[1-8]$/.test(key))cmd='pick'+(+key-1)
 if(s==='quiz'&&/^[1-4a-d]$/.test(key))cmd='answer'+'1234abcd'.indexOf(key)%4
 if(!cmd)return
 e.preventDefault()
 if(!$('index').hidden&&!['menu','escape'].includes(cmd))return
 command(cmd)
}
function handleButton(e){
 const el=e.target.closest?.('button')
 if(el)command(el.dataset.action||el.id)
}

window.addEventListener('keydown',keyAction)
stage.addEventListener('click',stageTouch.click)
stage.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')pageant.point(e)})
function wake(e){
 if(stageTouch.emulate||e.pointerType!=='mouse'||!$('index').hidden)return
 if((e.clientY-stage.getBoundingClientRect().top)>H*.14&&!$('nav').contains(e.target))return
 $('nav').hidden=false;clearTimeout(hideNav);hideNav=setTimeout(()=>$('nav').hidden=true,3100)
}
for(const type of ['pointerdown','pointermove'])stage.addEventListener(type,wake)
world.addEventListener('pointerdown',e=>{
 if(!stageTouch.emulate&&e.pointerType==='mouse'&&e.button===0&&ready)tapPainting(e)
})
function tapPainting(e){
 const b=world.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height
 const s=current().scene
 if(s==='gallery'){
  // A direct gallery link can open before the browser permits audio playback.
  if(melody&&!muted&&music[melody].paused){foley.enable();music[melody].play().catch(()=>{})}
  return
 }
 if(s==='finale'){
  if(festivalLight.release(1600*x,900*y)){foley.enable();foley.cue('bloom',x<.5?0:1)}
  return
 }
 if(y<.14&&e.pointerType==='mouse'&&!stageTouch.emulate)return
 if(s==='pass'&&elapsed()<9&&!reduced)return
 if(winterScenes.interactive(s)&&x>.4)command('act')
 else if((s==='sachet'&&x<.54)||(s==='paper'&&x>.35)||(['lantern','plum','flavors'].includes(s)&&x>.5))command('act')
 else if((['reader','hearth','pass'].includes(s)&&x<.49)||(['greet','gift','workshop'].includes(s)&&x>.43)){
  pageant.point(e);if(pageant.respond()){foley.enable();foley.cue('fish')}
 }
}
let lastPaint=-1000,pausedAt=0,raf
function frame(now){
 if(!ready||document.hidden)return
 if(now-lastPaint>=(reduced?160:1000/60-1)){
  if(current().scene==='gallery'&&!stageTouch.holding()&&!reduced&&now-workChange>wall.interval&&wall.count()>1){
   part=wall.next();workChange=now;renderScreen()
  }
  if(melody==='letter')changeMusic()
  mixMusic();projectFrame(now);lastPaint=now
 }
 raf=requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>{resize();lastPaint=-1000})
document.addEventListener('visibilitychange',()=>{
 hush();cancelAnimationFrame(raf)
 if(document.hidden){
  pausedAt=performance.now()
  for(const track of Object.values(music))track.pause()
  stage.getAnimations({subtree:true}).forEach(a=>a.pause())
 }else{
  if(pausedAt){
   const gap=performance.now()-pausedAt
   transitionAt+=gap;started+=gap;stepAt+=gap;workChange+=gap;pausedAt=0
   stage.getAnimations({subtree:true}).forEach(a=>a.play())
  }
  for(const [key,track] of Object.entries(music))if(levels[key]||key===melody)track.play().catch(()=>{})
  raf=requestAnimationFrame(frame)
 }
})
async function bootShow(){
 resize()
 await Promise.all([preload(true),document.fonts.load('48px Song','一阳来复'),
  ...Object.entries(media).filter(([name,src])=>name.startsWith('card')||src.startsWith('data:image/webp')||src.endsWith('.webp')).map(async ([name,src])=>{
   const img=new Image();img.src=src;await img.decode();art[name]=img
  })])
 atelier.gift()
 puppet.bind(13,art['paper-open'])
 winterScenes.bind()
 await leaves.prepare(1)
 if(!reduced)leaves.warm([0,2,3])
 ready=true;move(0);wall.start();frame(performance.now())
}
bootShow().catch(error=>{console.error(error);scene.innerHTML='<h2 class="loading">请重新打开现场大屏</h2>'})
