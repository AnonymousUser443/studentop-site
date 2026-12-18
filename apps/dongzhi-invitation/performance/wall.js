// Live feed is optional. Local photos are never uploaded by this page.
const wall=(()=>{
 const online=location.protocol==='https:'||location.protocol==='http:'
 const api='/api/dongzhi/'
 let items=[],last='',pending=false,connected=false,open=false,direct=false,enabled=online
 let freshAt=-10000,queued=[],remembered=new Map(),redirected=false
 const showing=()=>current().scene==='gallery'
 const samples=[['workshop','纸鱼迎冬'],['gift','知野赠灯'],['sachet','草木留香']]
 const demo=()=>!online&&!works.length
 const count=()=>demo()?samples.length:items.length+works.length
 const sampleKey=i=>'local-art-'+i
 function cached(id){
  let image=remembered.get(id)
  if(!image){
   image=new Image();image.src=api+id
   remembered.set(id,image)
  }
  return image
 }
 function status(){
  if(!enabled)return '仅本机'
  if(!connected)return '正在连接作品展'
  return !open?'投稿已关闭':direct?'扫码即展':'审核后展出'
 }
 function saveChange(){
  if(!ready)return
  if(showing()){workChange=performance.now();renderScreen()}
  else updateDesk()
 }
 function setFeed(data){
  const next=data.works.filter(w=>/^[a-f0-9]{24}$/.test(w.id))
  const signature=[data.open,data.live,...next.map(w=>w.id)].join(',')
  const wasConnected=connected,gateChanged=open!==data.open||direct!==data.live
  connected=true;open=data.open;direct=data.live
  if(last===signature&&wasConnected)return
  const known=new Set(items.map(w=>w.id)),ids=new Set(next.map(w=>w.id))
  const selected=items[part]?.id,local=part-items.length
  const added=next.filter(w=>!known.has(w.id))
  for(const id of remembered.keys())if(!ids.has(id))remembered.delete(id)
  queued=queued.filter(id=>ids.has(id))
  items=next
  if(showing()){
   if(added.length){
    const arrivals=added.map(w=>w.id).reverse()
    if(!last||!known.size&&items.length>1&& !wasConnected){part=0}
    else if(!reduced&&(queued.length||performance.now()-freshAt<2800)&&selected&&ids.has(selected)){
     queued.push(...arrivals);part=next.findIndex(w=>w.id===selected)
     // Keep the current scroll mounted and its deadline intact during bursts.
     if(wasConnected&&!gateChanged&&[...known].every(id=>ids.has(id))){
      last=signature
      rail(part);updateDesk()
      return
     }
    }else{
     part=next.findIndex(w=>w.id===arrivals[0]);queued.push(...arrivals.slice(1))
     freshAt=performance.now()
    }
   }else part=selected?Math.max(0,next.findIndex(w=>w.id===selected)):local>=0&&works[local]?next.length+local:0
  }else queued=[]
  last=signature
  saveChange()
 }
 async function poll(){
  if(!enabled||pending||document.hidden||!ready)return
  pending=true
  const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),7000)
  try{
   const r=await fetch(api,{cache:'no-store',signal:ctl.signal})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(!Array.isArray(data.works))throw Error()
   if(enabled)setFeed(data)
  }catch{
   if(connected){connected=false;saveChange()}
  }finally{clearTimeout(timeout);pending=false}
 }
 function next(){
  if(!queued.length)return (part+1)%Math.max(1,count())
  freshAt=performance.now()
  const id=queued.shift()
  return Math.max(0,items.findIndex(w=>w.id===id))
 }
 function view(){
  return '<div id="wall">'+
   '<section class="send-art"><div class="kicker">冬至雅集　·　作品展</div><h2>满窗生花</h2>'+
   '<p></p><div class="scan-frame"></div></section>'+
   '<figure id="work"><div class="mount"></div><figcaption><strong></strong><span></span></figcaption></figure>'+
   '<div id="sequence"></div><div class="work-count"><span></span>'+htmlButton('再赏一件','act')+'</div></div>'
 }
 function mount(){
  const panel=$('wall')
  if(!reduced){
   panel.style.setProperty('--hang',wipe?'.51s':'.08s')
   const left=panel.querySelector('.send-art')
   const start=wipe?410:55
   floatIn(left.querySelector('.kicker'),start,530,-1,0)
   inkTitle(left.querySelector('h2'),start+88,true)
   floatIn(left.querySelector('p'),start+319)
   floatIn(left.querySelector('.scan-frame'),start+455,660,0,1.25)
   floatIn(panel.querySelector('.work-count'),start+730)
  }
  refresh()
 }
 function info(){
  const area=$('wall').querySelector('.send-art'),qr=area.lastElementChild
  if(!online){
   if(!area.classList.contains('silk-window')){
    area.classList.add('silk-window')
    area.querySelector('p').textContent=current().line
    const wheel=art.wheel.cloneNode();wheel.alt=''
    qr.append(wheel);qr.insertAdjacentHTML('beforeend',rosette(cutIndex))
   }
   return
  }
  const showQR=enabled&&connected&&open
  area.querySelector('p').textContent=showQR?'扫一扫，把你的手作送上画卷。':enabled?status():'本机作品展'
  if(showQR){
   if(!qr.firstChild)qr.innerHTML='<img class="scan" src="'+media.post+'" alt="扫码进入鱼灯寄画"><small></small>'
   qr.lastChild.textContent='鱼灯寄画　·　'+status()
  }else qr.replaceChildren()
 }
 // Hold the previous print until the new image has decoded. A withdrawn work
 // is the exception: take it out of the projection and the thumbnail rail now.
 function allowed(key){
  return key==='sample'||(demo()&&key.startsWith('local-art-'))||works.includes(key)||items.some(w=>w.id===key)
 }
 function refresh(){
  const i=part%Math.max(1,count()),entry=items[i],local=works[i-items.length]
  const sample=demo()?samples[i]:null
  const target=sample?sampleKey(i):entry?.id||local||'sample'
  const frame=$('work'),mount=frame.firstChild,caption=frame.lastChild
  const isNew=(entry&&performance.now()-freshAt<900)||(!online&&local&&frame.dataset.visible?.startsWith('local-art-'))
  info();rail(i)
  for(const node of mount.querySelectorAll('[data-print]')){
   if(!allowed(node.dataset.print))node.remove()
  }
  if(frame.dataset.visible&&!allowed(frame.dataset.visible)){
   delete frame.dataset.visible
   caption.firstChild.textContent='';caption.lastChild.textContent=''
   frame.classList.remove('arrival')
  }
  if(frame.dataset.target===target)return
  frame.dataset.target=target
  if(frame.dataset.visible===target)return
  const image=entry?cached(entry.id):new Image()
  if(!entry)image.src=local||art[sample?.[0]||'gift'].src
  const active=()=>frame.isConnected&&showing()&&frame.dataset.target===target&&allowed(target)
  const place=(img,error=false)=>{
   if(!active())return
   const animate=!reduced&&!!frame.dataset.visible&&!error
   const previous=mount.firstElementChild
   const arrival=!!isNew&&!error
   img.alt=entry?.title||'手作展览图'
   const sheet=document.createElement('div')
   sheet.className='print';sheet.dataset.print=target
   sheet.append(img)
   mount.replaceChildren(sheet)
   frame.classList.remove('arrival')
   if(animate||arrival){
    if(previous&&animate){
     previous.setAttribute('aria-hidden','true')
     mount.append(previous)
     previous.className='print receding'
    }
    if(!reduced){
     sheet.classList.add('unfold')
     const edge=document.createElement('div');edge.className='gold-thread'
     edge.setAttribute('aria-hidden','true')
     for(let k=0;k<13;k++){
      const light=document.createElement('i'),f=flakes[k]
      light.style.cssText='top:'+(5+f.x*90)+'%;--size:'+(.36+f.d*.97)+'cqw;--lag:'+(f.y*.34)+'s'
      edge.append(light)
     }
     mount.append(edge)
     edge.onanimationend=e=>{if(e.target===edge){edge.remove();previous?.remove();sheet.classList.remove('unfold')}}
     if(arrival){festivalLight.deliver();foley.cue('fish')}
     floatIn(caption,arrival?648:268,476,0,.45)
    }
   }
   frame.classList.toggle('arrival',arrival)
   frame.dataset.visible=target
   caption.firstChild.textContent=error?'暂时无法取画':entry?.title||sample?.[1]||(local?'现场手作':'知野赠灯')
   caption.lastChild.textContent=error?'示例插画':entry?.author||(local?'本机作品':'示例插画')
   if(error){
    delete frame.dataset.target;delete frame.dataset.visible
    if(entry)remembered.delete(entry.id)
    last=''
   }
  }
  image.decode().then(()=>place(image),()=>place(art.gift.cloneNode(),true))
 }
 function rail(i){
  const entry=items[i],strip=$('sequence'),keep=new Set()
  const counter=$('wall').querySelector('.work-count')
  counter.firstChild.textContent=count()?'第 '+(i+1)+' 幅　/　共 '+count()+' 幅':'静候第一幅作品'
  counter.lastChild.hidden=count()<2
  const slots=new Map([...strip.children].map(el=>[el.dataset.key,{el,x:el.getBoundingClientRect().left}]))
  if(entry)keep.add(entry.id)
  const buttons=[]
  for(let n=1;n<Math.min(5,count());n++){
   const j=(i+n)%count(),other=items[j]
   const key=demo()?sampleKey(j):other?.id||works[j-items.length]
   if(other)keep.add(other.id)
   const button=slots.get(key)?.el||document.createElement('button')
   if(!button.firstChild){
    const pic=new Image()
    pic.src=demo()?art[samples[j][0]].src:other?cached(other.id).src:key
    pic.alt=other?.title||'现场手作'
    button.append(pic)
   }
   button.dataset.action='work'+j;button.dataset.key=key;buttons.push(button)
  }
  strip.replaceChildren(...buttons)
  if(!reduced)for(const el of buttons){
   const before=slots.get(el.dataset.key)
   if(!before)floatIn(el,115,464,.67,.53)
   else{
    const dx=before.x-el.getBoundingClientRect().left
    if(dx)el.animate([{transform:'translateX('+dx+'px)'},{transform:'none'}],{duration:518,easing:'cubic-bezier(.2,.75,.25,1)'})
   }
  }
  for(const key of remembered.keys())if(!keep.has(key))remembered.delete(key)
 }
 function toggle(){
  enabled=!enabled;items=[];remembered.clear();queued=[];last='';open=connected=false
  if(showing())part=0
  saveChange();poll()
 }
 function start(){
  if(!online||redirected)return
  redirected=true
  if(new URLSearchParams(location.search).has('gallery'))jump(40)
  poll()
  setInterval(()=>{if(showing()||desk&&!desk.closed)poll()},1800)
  document.addEventListener('visibilitychange',poll)
 }
 return {online,count,view,mount,refresh,poll,start,next,toggle,status,get enabled(){return enabled},get interval(){return queued.length?3100:8500},get size(){return items.length}}
})()
