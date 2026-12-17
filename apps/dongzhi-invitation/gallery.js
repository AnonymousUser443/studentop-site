// Static/offline invitations remain usable without a submission service.
const gallery=(()=>{
 const url='/api/dongzhi/'
 async function read(){
  const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout?.(6500)})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!Array.isArray(data.works))throw Error()
  return data
 }
 function init(){
  const form=$('upload'),panel=$('post'),photo=$('photo'),thumb=$('thumb'),send=$('send')
  const hint=$('postHint'),receipt=$('receipt'),entry=$('submitWork')
  let blob,sending=false,open=false,live=false,seq=0,delivered=null
  const album=$('album'),photos=$('photos'),view=$('viewWorks')
  function display(works){
   view.hidden=!works.length
   if(!album.open)return
   const key=works.map(w=>w.id).join(',')
   if(photos.dataset.list===key)return
   photos.dataset.list=key
   photos.replaceChildren(...works.map(w=>{
    const item=document.createElement('figure')
    const img=new Image()
    img.loading='lazy';img.src=url+w.id;img.alt=w.title
    const label=document.createElement('figcaption')
    label.textContent=w.title+'　·　'+w.author
    item.append(img,label)
    return item
   }))
   if(!works.length)photos.textContent='静候第一幅作品'
  }
  view.onclick=()=>{album.showModal();photos.textContent='正在取画…';status()}
  album.onclose=()=>{photos.replaceChildren();delete photos.dataset.list}
  album.querySelector('button').onclick=()=>album.close()
  const status=async()=>{
   if(location.protocol==='file:')return
   try{
    const data=await read()
    if(live!==data.live)$('consent').checked=false
    open=data.open;live=data.live;display(data.works)
    entry.classList.toggle('accepting',open)
    entry.textContent=open?'作品投稿':'作品展'
    hint.textContent=open?(live?'拍下剪纸、鱼灯或香囊，投给现场大屏。':'作品经现场工作人员确认后展出。'):'本场投稿已关闭。'
    $('visibility').textContent=live?'同意照片、题名与署名立即在活动网页和大屏公开。':'同意审核后在活动网页和大屏公开展示。'
    if(delivered&&data.works.some(w=>w.id===delivered)){
     receipt.textContent='已送达作品展 · '+delivered.slice(0,6)+'　可点「看作品展」查看。'
     delivered=null
    }
   }catch{
    open=false;entry.classList.remove('accepting');entry.textContent='作品投稿'
    if(album.open){photos.textContent='暂时无法连接作品展';delete photos.dataset.list}
    hint.textContent='投稿服务暂未连接，请稍后再试。'
   }
   send.disabled=!blob||!open||sending
  }
  entry.onclick=e=>{
   e.stopPropagation()
   panel.showModal();foley.enable();foley.cue('letter');status()
  }
  const close=()=>{if(!sending)panel.close()}
  panel.querySelector('.dismiss').onclick=$('cancelPost').onclick=close
  panel.oncancel=e=>{if(sending)e.preventDefault()}
  panel.onclick=e=>{if(e.target===panel)close()}
  function clear(){
   seq++;form.reset();blob=null;send.disabled=true
   if(thumb.src)URL.revokeObjectURL(thumb.src)
   thumb.removeAttribute('src');thumb.hidden=true
  }
  photo.onchange=async()=>{
   delivered=null;const id=++seq,file=photo.files[0]
   send.disabled=true;blob=null;thumb.hidden=true;receipt.textContent=''
   if(thumb.src)URL.revokeObjectURL(thumb.src)
   if(!file)return
   if(file.size>20*1024*1024){receipt.textContent='请选择小于 20 MB 的照片。';return}
   const src=URL.createObjectURL(file)
   try{
    const img=new Image();img.src=src;await img.decode()
    if(id!==seq)return
    const cv=document.createElement('canvas'),k=min(1,1600/max(img.width,img.height))
    cv.width=Math.max(1,Math.round(img.width*k));cv.height=Math.max(1,Math.round(img.height*k))
    const p=cv.getContext('2d')
    p.fillStyle='#fff';p.fillRect(0,0,cv.width,cv.height);p.drawImage(img,0,0,cv.width,cv.height)
    const jpeg=await new Promise(done=>cv.toBlob(done,'image/jpeg',.85))
    if(!jpeg)throw Error()
    if(id!==seq)return
    blob=jpeg;thumb.src=URL.createObjectURL(blob);thumb.hidden=false
    send.disabled=!open||sending
    receipt.textContent=open?'':'可在本机试选照片，投稿尚未开放。'
   }catch{if(id===seq)receipt.textContent='无法读取照片，请换一张 JPG 或 PNG。'}
   finally{URL.revokeObjectURL(src)}
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   if(sending||!blob||!open||!$('consent').checked)return
   sending=true;send.disabled=true;receipt.textContent='鱼灯正在过桥…'
   for(const el of form.querySelectorAll('input'))el.disabled=true
   try{
    const r=await fetch(url,{method:'POST',body:blob,signal:AbortSignal.timeout?.(25000),
     headers:{'Content-Type':'image/jpeg','X-Title':encodeURIComponent($('caption').value.trim()),
      'X-Author':encodeURIComponent($('author').value.trim()),'X-Consent':'yes','X-Live':live?'yes':'no'}})
    const data=await r.json()
    if(!r.ok||!data.id){receipt.textContent=data.message||'未投递成功，请重试。';return}
    clear();delivered=data.id
    receipt.textContent=(data.duplicate?'这幅作品已收录':'已收到')+' · '+data.id.slice(0,6)+(data.visible?'　正在上墙。':'　请等待现场确认。')
    status()
    foley.cue('stamp')
   }catch{receipt.textContent='未收到回执，请检查网络后重试。'}
   finally{
    sending=false;send.disabled=!blob||!open
    for(const el of form.querySelectorAll('input'))el.disabled=false
   }
  }
  panel.onclose=()=>{delivered=null;clear();receipt.textContent=''}
  if(location.protocol==='file:'){
   entry.textContent='投稿预告';hint.textContent='离线预览仅供试选。12 月 19 日请从活动网页投稿。'
  }else{
   if(new URLSearchParams(location.search).has('post'))panel.showModal()
   status()
   setInterval(()=>{if(!document.hidden&&!sending&&(panel.open||album.open))status()},3000)
   setInterval(()=>{if(!document.hidden&&!sending&&!panel.open)status()},30000)
  }
 }
 return {init,url,read}
})()