const $=id=>document.getElementById(id)
const stage=$('stage'),score=$('score'),action=$('action'),copy=$('copy'),controls=$('controls')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let mode='loading', clock=0, last=-1, began=0, pausedAt=0, active=false, resume=false
let muted=false, phase=0, raf=0
const idleAt=performance.now()
if(theatre.enabled){
 theatre.boot()
}else{
 initInvitation()
}
function initInvitation(){
 world.addEventListener('pointermove',pageant.point)
 world.addEventListener('pointerdown',e=>{
  if(mode==='play'&&clock>=8.62&&e.isPrimary!==false){
   pageant.point(e)
   if(pageant.respond())foley.cue('fish')
  }
 })
 gallery.init()
function layout(t){
 const start=t<0, end=t>=6.13, settled=t>=8.62
 stage.classList.toggle('end',end)
 stage.classList.toggle('ready',start)
 $('skip').hidden=start||t>=7.3
 $('again').hidden=!settled
 $('crafts').hidden=!settled
 $('submitWork').hidden=!(start||settled)
 $('brand').style.opacity=start?1:max(1-smooth(0,.27,t),smooth(7.48,8.4,t))
 copy.style.opacity=start?1:max(1-smooth(0,.32,t),smooth(7.21,7.65,t))
 controls.style.opacity=start?1:max(1-smooth(0,.24,t),smooth(8.07,8.74,t))
 action.disabled=!(start||settled)
 const title=end?'展开请柬':reduced?'查看邀请':'点亮鱼灯'
 if(action.firstElementChild.textContent!==title){
  action.firstElementChild.textContent=title
  $('hint').textContent=end?'文萃楼 J911　·　静候君来':'12 月 19 日　·　文萃楼 J911'
 }
 for(const [i,el] of [...document.querySelectorAll('h1 span')].entries()){
  const p=end?out(7.36+i*.19,7.98+i*.19,t):1
  el.style.opacity=p;el.style.scale=1+(1-p)*.58;el.style.translate='0 '+(1-p)*-.28+'em'
 }
 $('date').style.opacity=end?smooth(7.94,8.55,t):1
}
function present(t,idle=phase){draw(t,idle);layout(t)}
function queueFrame(){cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
function tick(now){
 if(document.hidden)return
 if(mode==='idle'){
   if(!reduced&&now-last>=32&&!document.querySelector('dialog[open]')){draw(-1,(now-idleAt)/1000);last=now}
 }else if(mode==='play'){
   if(clock<9&&active&&!score.paused&&!score.ended&&score.readyState>=2){
     clock=Math.max(clock,score.currentTime);began=now-clock*1000
   }else clock=(now-began)/1000
   if(clock>8.8&&reduced)return
   if(clock<9||now-last>=32){if(clock>9&&document.querySelector('dialog[open]')){queueFrame();return}if(clock>=9&&last>0&&!$('again').hidden)draw(clock,phase);else present(clock);last=now}
 }
 queueFrame()
}
function play(){
 if(mode==='loading')return
 foley.enable();pageant.reset()
 phase=mode==='idle'&&!reduced?(performance.now()-idleAt)/1000:0
 clock=reduced?9:0;mode='play';active=false
 score.currentTime=clock;score.muted=muted
 began=performance.now()-clock*1000
 score.play().then(()=>{if((performance.now()-began)/1000-score.currentTime>.18)score.currentTime=min(56,(performance.now()-began)/1000);active=true}).catch(()=>{active=false;muted=true;paintAudio()})
 present(clock)
}
function skip(){
 if(mode!=='play')return
 clock=9;began=performance.now()-9000
 if(score.readyState)score.currentTime=9
 present(9)
}
function paintAudio(){
 $('audio').setAttribute('aria-pressed',String(!muted))
 $('audio').setAttribute('aria-label',muted?'开启音乐':'关闭音乐')
 score.muted=muted;foley.hush()
}
$('audio').onclick=e=>{
 e.stopPropagation();muted=!muted;foley.enable();paintAudio()
 if(!muted&&mode==='play'&&score.paused){
   score.currentTime=clock>=57?9+(clock-9)%48:clock
   score.play().then(()=>active=true).catch(()=>{muted=true;paintAudio()})
 }
}
action.onclick=e=>{
 e.stopPropagation()
 if(mode==='idle')play()
 else if(clock>=8.62)guide.invite()
}
stage.onclick=()=>{if(mode==='idle')play()}
$('again').onclick=play
$('skip').onclick=skip
// Repeat only the 16-bar theme. Animation time continues across the audio loop.
function repeatTheme(){
 if(mode!=='play'||document.hidden)return
 score.currentTime=9
 score.play().catch(()=>{active=false})
}
score.addEventListener('ended',repeatTheme)
document.addEventListener('visibilitychange',()=>{
 foley.hush()
 if(document.hidden){
   pausedAt=performance.now();resume=!score.paused
   if(resume)score.pause()
 }else{
   if(pausedAt)began+=performance.now()-pausedAt
   if(score.ended)repeatTheme()
   else if(resume)score.play().catch(()=>active=false)
   queueFrame()
 }
})
window.addEventListener('resize',()=>{
 resize()
 if(mode!=='loading')present(mode==='idle'?-1:clock)
})
resize()
Promise.all([preload(),document.fonts.ready]).then(()=>{
 // Prime both texture sets before the first beat. Present the cover in this same frame.
 if(!reduced)draw(9)
 mode='idle';present(-1);queueFrame()
 if(!reduced&&!navigator.connection?.saveData){
  const prime=()=>leaves.warm([0,3])
  if(window.requestIdleCallback)requestIdleCallback(prime,{timeout:2300})
  else setTimeout(prime,1000)
 }
}).catch(()=>{
 $('hint').textContent='画面载入失败，轻触查看活动信息'
 action.disabled=false;action.firstElementChild.textContent='展开请柬'
 action.onclick=()=>guide.invite()
})
}
