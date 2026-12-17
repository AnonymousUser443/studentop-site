// Live feed is optional. Local photos are never uploaded by this page.
const wall=(()=>{
 const online=location.protocol==='https:'||location.protocol==='http:'
 const api='/api/dongzhi/'
 let items=[],last='',pending=false,connected=false,open=false,direct=false,enabled=online
 let freshAt=-10000,queued=[],remembered=new Map(),redirected=false
 const showing=()=>current().scene==='gallery'
 const count=()=>items.length+works.length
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
      const panel=document.createElement('template')
      panel.innerHTML=view()
      $('sequence').replaceWith(panel.content.querySelector('#sequence'))
      document.querySelector('#wall .work-count').replaceWith(panel.content.querySelector('.work-count'))
      thumbnails(part,items[part]);updateDesk()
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
  const i=part%Math.max(1,count()),entry=items[i],local=works[i-items.length]
  const picture=entry?cached(entry.id).src:local||art.gift.src
  const showQR=enabled&&connected&&open
  return '<div id="wall" class="'+(performance.now()-freshAt<900?'arrival':'')+'">'+
   '<section class="send-art"><div class="kicker">冬至雅集　·　作品展</div><h2>满窗生花</h2>'+
   '<p>'+(showQR?'扫一扫，把你的手作送上画卷。':enabled?status():'本机作品展')+'</p>'+
   (showQR?'<img class="scan" src="'+media.post+'" alt="扫码进入鱼灯寄画"><small>鱼灯寄画　·　'+status()+'</small>':'')+
   '</section><figure id="work"><img src="'+picture+'" alt="手作展览图"><figcaption><strong></strong><span></span></figcaption></figure>'+
   '<div id="sequence"></div><div class="work-count">'+(count()?'<span>第 '+(i+1)+' 幅　/　共 '+count()+' 幅</span>':'<span>静候第一幅作品</span>')+
   (count()>1?htmlButton('再赏一件','act'):'')+'</div></div>'
 }
 function mount(){
  const i=part%Math.max(1,count()),entry=items[i],caption=$('work').lastElementChild
  caption.firstChild.textContent=entry?.title||(count()?'现场手作':'知野赠灯')
  caption.lastChild.textContent=entry?.author||(count()?'本机作品':'示例插画')
  const image=$('work').firstChild
  image.onerror=()=>{
   if(!image.isConnected)return
   if(entry)remembered.delete(entry.id)
   image.onerror=null;image.src=art.gift.src
   caption.firstChild.textContent='暂时无法取画';caption.lastChild.textContent='示例插画'
   last=''
  }
  thumbnails(i,entry)
  if(!reduced&&$('wall').classList.contains('arrival'))foley.cue('fish')
 }
 function thumbnails(i,entry){
  const keep=new Set()
  if(entry)keep.add(entry.id)
  for(let n=1;n<Math.min(5,count());n++){
   const j=(i+n)%count(),other=items[j]
   if(other)keep.add(other.id)
   const button=document.createElement('button'),pic=other?cached(other.id):new Image()
   if(!other)pic.src=works[j-items.length]
   button.dataset.action='work'+j;pic.alt=other?.title||'现场手作'
   button.append(pic);$('sequence').append(button)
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
 return {online,count,view,mount,poll,start,next,toggle,status,get enabled(){return enabled},get interval(){return queued.length?3100:8500},get size(){return items.length}}
})()
