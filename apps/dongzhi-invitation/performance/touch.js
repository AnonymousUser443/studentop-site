// Physical contact is a transaction: commit on release, or cancel the whole
// chord. Mouse, presenter remotes and the notes window keep their own inputs.
const stageTouch=(()=>{
 const grips=$('grips'),index=$('index'),swipe=$('swipe')
 const thread=$('thread').firstElementChild
 const contacts=new Set()
 // Some infrared boards report a single mouse instead of touch contacts.
 const params=new URLSearchParams(location.search)
 const emulate=params.has('touch')&&params.get('touch')!=='0'
 let enabled=false,side='left',gesture,idle,blockedUntil=0,confirmUntil=0,passTimer
 const icon=path=>'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+path+'</svg>'
 const arrow=icon('<path d="M14 9l12 11-12 11M9 15l5 5-5 5"/>')
 const list=icon('<path d="M9 11h22M5 20h10l5-5 5 5h10M9 29h22"/><path d="M15 20l5 5 5-5"/>')
 const grip=(where,cmd)=>'<div class="grip '+where+'"><button data-action="'+cmd+'">'+arrow+'</button><button data-action="menu" aria-label="现场目录" aria-controls="index">'+list+'</button></div>'
 grips.innerHTML=grip('left','prev')+'<div id="localAct"></div>'+grip('right','next')
 const prev=grips.querySelector('[data-action="prev"]'),next=grips.querySelector('[data-action="next"]')
 const tools=$('localAct')
 function wakeGrips(){
  grips.classList.remove('rest')
  clearTimeout(idle)
  idle=setTimeout(()=>grips.classList.add('rest'),current().scene==='finale'?3200:5300)
 }
 function enable(){
  if(enabled)return
  enabled=true;stage.classList.add('tactile')
  $('nav').hidden=true
  if(ready)sync()
 }
 function label(forward){
  const s=current().scene
  if(s==='gallery')return forward?'下一幅':'上一幅'
  if(!forward){
   if(s==='cards'&&card>=0)return part?'上一步':'回签架'
   if(s==='quiz'&&shown)return '再猜一次'
   return pos===1?'回迎宾':'上一幕'
  }
  if(s==='cards')return card<0?collected.size===bookmarks.length?'收签':'抽一签':['看提示','揭晓','回签架'][part]
  if(s==='quiz')return shown?'继续':'揭晓'
  if(s==='greet')return '点灯入席'
  if(s==='pass'&&!reduced&&elapsed()<9)return '启卷'
  return '下一幕'
 }
 function sync(fresh=false){
  if(!enabled)return
  const {scene:s,id}=current()
  if(fresh){cancel();confirmUntil=0}
  grips.hidden=archive||!index.hidden
  if(fresh||!pos)wakeGrips()
  prev.disabled=!pos
  next.disabled=pos===program.length-1
  prev.setAttribute('aria-label',s==='gallery'?'回手作':label(false))
  next.setAttribute('aria-label',s==='gallery'?'去合影':label(true))
  clearTimeout(passTimer)
  if(s==='pass'&&!reduced&&elapsed()<9)passTimer=setTimeout(()=>next.setAttribute('aria-label','下一幕'),9000-elapsed()*1000)
  const items=[]
  if(id>=35&&id<=38)items.push(['回三卷','jump39'])
  if(id>=8&&id<=10)items.push(['回三候','jump7'])
  if(s==='sachet'&&!reduced)items.push(['摇香囊','act'])
  if(s==='writing')items.push(['沿字格划动落墨'])
  if(s==='finale')items.push([part?'显示题字':'隐去题字','act'])
  if(s==='gallery'&&wall.count()>1)items.push(['左右滑动换画'])
  if(s==='greet')items.push(['左右滑动翻幕'])
  const markup=items.map(([text,cmd])=>cmd?htmlButton(text,cmd,''):'<span>'+text+'</span>').join('')
  if(tools.innerHTML!==markup)tools.innerHTML=markup
 }
 // Both ends open the same chapter picker within reach of the operating hand.
 function settings(){
  if(!index.querySelector('.folio'))return
  for(const [key,value] of Object.entries({volume:muted?'开声音':'静音',timer:clockSince?'暂停计时':'开始计时',full:document.fullscreenElement?'退出全屏':'全屏'})){
   index.querySelector('[data-action="'+key+'"]').textContent=value
  }
 }
 function chapter(n){
  const list=index.querySelector('.pages')
  for(const [i,el] of [...index.querySelectorAll('.chapters button')].entries())el.setAttribute('aria-pressed',String(i===n))
  list.innerHTML=program.filter(p=>p.chap===chapters[n]).map(p=>
   htmlButton('<small>'+timecode(p.start)+'</small>'+p.title.replace('\n',''),'jump'+p.id,p===current()?'on':'')).join('')
  if(!reduced)list.animate([{opacity:.2,transform:'translateY(.45cqw)'},{opacity:1,transform:'none'}],{duration:245})
 }
 function menu(open){
  if(!enabled)return false
  grips.hidden=open||archive
  if(!open){
   index.replaceChildren();wakeGrips()
   return true
  }
  $('nav').hidden=true
  index.className='pick-side '+side
  index.innerHTML='<section class="folio" aria-label="现场目录"><h3>一阳来复<small>'+current().chap[2]+'　·　'+(pos+1)+' / '+program.length+'</small></h3>'+
   '<section class="chapters">'+chapters.map(([,num,name],i)=>htmlButton('<small>'+num+'</small>'+name,'chapter'+i,'')).join('')+'</section>'+
   '<section class="pages"></section><footer>'+['volume','timer','full','menu'].map(key=>htmlButton(key==='menu'?'合卷':'',key,'')).join('')+'</footer></section>'
  chapter(chapters.indexOf(current().chap));settings()
  return true
 }
 function activate(cmd,button){
  const now=performance.now()
  if(cmd.startsWith('chapter')){confirmUntil=0;return chapter(+cmd.slice(7))}
  if(cmd==='menu'){
   confirmUntil=0
   side=button?.closest('.grip')?.classList.contains('right')?'right':'left'
   return menuToggle()
  }
  if(cmd==='jump'+current().id)return menuToggle(false)
  if(pos&&(cmd==='jump0'||cmd==='prev'&&pos===1)){
   if(now>confirmUntil){confirmUntil=now+1700;notice('再按一次回迎宾，重置计时和签架');return}
  }
  confirmUntil=0
  // Protect newly appeared controls under the same fingertip, including the
  // change from reveal to continue on a quiz and the opening's skip action.
  if(/^(next|prev|leave|shelf|archive|pick|jump|work)/.test(cmd)){
   blockedUntil=now+(reduced?360:650)
  }
  command(cmd)
 }
 function click(e){
  // Chromium dispatches a compatibility click after pointerup, even on a
  // different button after a scene change. Preserve real keyboard activation.
  if(e.detail&&(emulate||e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents))return
  const el=e.target.closest('button')
  if(el?.closest('#grips,.folio'))activate(el.dataset.action,el)
  else if(e.target===index&&enabled)menuToggle(false)
  else handleButton(e)
 }
 function cancel(){
  thread.classList.remove('pulling')
  gesture?.button?.classList.remove('pressed')
  if(gesture?.row)for(const el of gesture.row.children)el.classList.remove('traced')
  if(gesture?.pull)panorama.dragBag(performance.now()/1000,null)
  gesture=null;swipe.hidden=true
 }
 function reset(){cancel();contacts.clear()}
 function down(e){
  if(e.pointerType==='mouse'&&!emulate)return
  contacts.add(e.pointerId)
  if(contacts.size!==1||!e.isPrimary||e.button!==0){cancel();return}
  if(!ready||!stage.contains(e.target))return
  enable()
  const b=stage.getBoundingClientRect()
  const finale=current().scene==='finale',bottom=e.clientY>b.bottom-b.height*.16
  if(finale&&index.hidden&&bottom&&grips.classList.contains('rest')){wakeGrips();return}
  if(!finale||bottom)wakeGrips()
  const button=e.target.closest('button')
  if(button?.disabled||performance.now()<blockedUntil&&!button?.closest('#index,[data-action="menu"]'))return
  const worldHit=e.target===world
  const slide=!archive&&index.hidden&&(worldHit||button?.id==='flower')
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,b,button,worldHit,slide,backdrop:e.target===index,
   pos,card,part,shown,archive,menu:index.hidden,cmd:button?.dataset.action||button?.id,
   start:performance.now(),threshold:min(145,max(65,b.width*.063)),travel:0}
  if(button?.parentElement.id==='chars'){
   gesture.row=button.parentElement
   gesture.box=gesture.row.getBoundingClientRect()
  }
  if(worldHit&&current().scene==='sachet'&&!reduced&&shotAge()>1.45){
   const [px,py,r]=panorama.hanging(performance.now()/1000,elapsed())
   const x=(e.clientX-b.left)*750/b.width-px,y=(e.clientY-b.top)*422/b.height-py
   const along=y*cos(r)-x*sin(r),across=x*cos(r)+y*sin(r)
   if(along>65&&along<367&&Math.abs(across)<(along>260?45:100)){
    gesture.radius=max(143,along)
    gesture.slide=false
   }
  }
  button?.classList.add('pressed')
  // A stable capture target survives replacement of thumbnails or text.
  stage.setPointerCapture(e.pointerId)
 }
 function track(e,g){
  const dx=e.clientX-g.x,dy=e.clientY-g.y,distance=Math.abs(dx)
  g.travel=max(g.travel,Math.hypot(dx,dy))
  if(g.travel<max(13,g.threshold*.16))return
  g.drag=true;g.button?.classList.remove('pressed')
  if(g.row){
   const {left,top,bottom,width}=g.box
   const q=(e.clientX-left)/width
   const valid=e.clientY>top-14&&e.clientY<bottom+14&&q>-.04&&q<1.04
   g.stroke=valid?min(calligraphy.length-1,Math.floor(clamp(q)*calligraphy.length)):-1
   for(const [i,el] of [...g.row.children].entries())el.classList.toggle('traced',i<=g.stroke)
   return
  }
  if(g.radius){
   if(!g.pull&&distance<Math.abs(dy))return
   g.pull=true
   panorama.dragBag(performance.now()/1000,-.41*Math.tanh(dx*750/g.b.width/g.radius/.41))
   return
  }
  if(Math.abs(dy)>g.threshold*.52&&Math.abs(dy)>distance)g.slide=false
  const horizontal=g.slide&&distance>Math.abs(dy)*1.65
  const gallery=current().scene==='gallery',forward=dx<0
  const possible=gallery?wall.count()>1:forward?pos<program.length-1:pos>0
  swipe.hidden=!(horizontal&&possible)
  g.commit=!swipe.hidden&&distance>=g.threshold
  if(!reduced){
   thread.classList.toggle('pulling',!swipe.hidden)
   if(!swipe.hidden){
    const unit=1600/g.b.width,x=(e.clientX-g.b.left)*unit,y=(e.clientY-g.b.top)*unit
    const length=min(1,unit*Math.hypot(dx,dy)/290)
    thread.setAttribute('transform','translate('+x+' '+y+') rotate('+Math.atan2(dy,dx)*180/PI+') scale('+length+' 1)')
   }
  }
  if(swipe.hidden)return
  const amount=clamp(distance/g.threshold)
  const text=label(forward)
  if(swipe.textContent!==text)swipe.textContent=text
  swipe.classList.toggle('armed',g.commit)
  swipe.classList.toggle('back',!forward)
  swipe.style.setProperty('--progress',amount)
 }
 function up(e){
  if(!contacts.delete(e.pointerId)||gesture?.id!==e.pointerId)return
  const g=gesture
  track(e,g);cancel()
  const {button,b}=g,dt=performance.now()-g.start
  if(pos!==g.pos||part!==g.part||card!==g.card||shown!==g.shown||archive!==g.archive||index.hidden!==g.menu||
     e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)return
  if(g.drag){
   if(g.pull){
    if(performance.now()-stepAt>980){
     stepAt=performance.now();part++;foley.enable();foley.cue('pouch')
    }
    return
   }
   if(g.row){
    if(g.stroke>=0&&g.row.isConnected)activate('write'+g.stroke)
    return
   }
   if(!g.commit||dt>1450)return
   const forward=e.clientX<g.x
   if(current().scene==='gallery'){
    const n=wall.count()
    if(n>1)activate('work'+((part+(forward?1:n-1))%n))
   }else activate(forward?'next':'prev')
  }else if(dt<900){
   if(button){
    if(button.isConnected&&!button.disabled&&g.cmd===(button.dataset.action||button.id))activate(g.cmd,button)
   }else if(g.backdrop)menuToggle(false)
   else if(g.worldHit){pageant.point(e);tapPainting(e)}
  }
 }
 window.addEventListener('pointerdown',down,true)
 window.addEventListener('pointermove',e=>{if(gesture?.id===e.pointerId)track(e,gesture)},true)
 window.addEventListener('pointerup',up,true)
 window.addEventListener('pointercancel',e=>{if(contacts.delete(e.pointerId))cancel()},true)
 stage.addEventListener('lostpointercapture',e=>{if(gesture?.id===e.pointerId)cancel()})
 stage.addEventListener('contextmenu',e=>{if(enabled)e.preventDefault()})
 window.addEventListener('blur',reset)
 window.addEventListener('resize',reset)
 document.addEventListener('visibilitychange',reset)
 document.addEventListener('fullscreenchange',settings)
 // Windows can report 20 touch points on a mouse-only projection host.
 // Hybrid machines also opt in on the first real finger or pen contact.
 if(emulate||!params.has('touch')&&matchMedia('(any-pointer:coarse)').matches)enable()
 return {click,sync,settings,menu,emulate,holding:()=>!!gesture}
})()
