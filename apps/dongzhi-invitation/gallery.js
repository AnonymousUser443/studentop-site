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
  const prompt=$('choosePhoto').querySelector('span'),initialPrompt=prompt.textContent
  const entryText=entry.firstElementChild
  let blob,sending=false,open=false,live=false,seq=0,delivered=null
  const album=$('album'),photos=$('photos'),view=$('viewWorks')
  function display(works){
   view.hidden=!works.length
   if(!album.open)return
   const key=works.map(w=>w.id).join(',')
   if(photos.dataset.list===key)return
   photos.dataset.list=key
   const cards=new Map([...photos.children].map(node=>[node.dataset.id,node]))
   const pinned=[...cards.values()].find(node=>node.offsetTop+node.offsetHeight>album.scrollTop)
   const before=pinned?.getBoundingClientRect().top
   const pages=works.map((w,i)=>{
    if(cards.has(w.id))return cards.get(w.id)
    const item=document.createElement('figure')
    item.dataset.id=w.id
    const img=new Image()
    img.loading='lazy';img.src=url+w.id;img.alt=w.title
    const label=document.createElement('figcaption')
    label.textContent=w.title+'　·　'+w.author
    item.append(img,label)
    if(!reduced)item.animate([{opacity:0,transform:'translateY(1.2em)'},{opacity:1,transform:'none'}],
     {duration:560,delay:min(i,3)*95,easing:'cubic-bezier(.2,.68,.23,1)',fill:'backwards'})
    return item
   })
   photos.replaceChildren(...pages)
   if(pinned?.isConnected&&album.scrollTop>40)album.scrollTop+=pinned.getBoundingClientRect().top-before
   if(!works.length)photos.textContent='静候第一幅作品'
  }
  view.onclick=()=>{album.showModal();album.scrollTop=0;photos.textContent='正在取画…';foley.cue('open');status()}
  album.onclose=()=>{photos.replaceChildren();delete photos.dataset.list}
  album.querySelector('button').onclick=()=>guide.leave(album)
  album.oncancel=e=>{e.preventDefault();guide.leave(album)}
  const status=async()=>{
   if(location.protocol==='file:')return
   try{
    const data=await read()
    if(live!==data.live)$('consent').checked=false
    open=data.open;live=data.live;display(data.works)
    entry.classList.toggle('accepting',open)
    entryText.textContent=open?'作品投稿':'作品展'
    hint.textContent=open?(live?'拍下剪纸、鱼灯或香囊，投给现场大屏。':'作品经现场工作人员确认后展出。'):'本场投稿已关闭。'
    $('visibility').textContent=live?'同意照片、题名与署名立即在活动网页和大屏公开。':'同意审核后在活动网页和大屏公开展示。'
    if(delivered&&data.works.some(w=>w.id===delivered)){
     receipt.textContent='已送达作品展 · 编号 '+delivered.slice(0,6)
     delivered=null
    }
   }catch{
    open=false;entry.classList.remove('accepting');entryText.textContent='作品投稿'
    if(album.open){photos.textContent='暂时无法连接作品展';delete photos.dataset.list}
    hint.textContent='投稿服务暂未连接，请稍后再试。'
   }
   send.disabled=!blob||!open||sending
  }
  entry.onclick=e=>{
   e.stopPropagation()
   panel.showModal();foley.enable();foley.cue('letter');status()
  }
  const close=()=>{if(!sending)guide.leave(panel)}
  panel.querySelector('.dismiss').onclick=$('cancelPost').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclick=e=>{if(e.target===panel)close()}
  function clear(){
   seq++;form.reset();blob=null;send.disabled=true
   prompt.textContent=initialPrompt
   if(thumb.src)URL.revokeObjectURL(thumb.src)
   thumb.removeAttribute('src');thumb.hidden=true
  }
  photo.onchange=async()=>{
   delivered=null;const id=++seq,file=photo.files[0]
   prompt.textContent=initialPrompt
   delete form.dataset.delivery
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
    form.dataset.delivery='chosen'
    prompt.textContent='换张照片'
    send.disabled=!open||sending
    receipt.textContent=open?'':'可在本机试选照片，投稿尚未开放。'
   }catch{if(id===seq)receipt.textContent='无法读取照片，请换一张 JPG 或 PNG。'}
   finally{URL.revokeObjectURL(src)}
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   if(sending||!blob||!open||!$('consent').checked)return
   sending=true;send.disabled=true;receipt.textContent='鱼灯正在过桥…'
   foley.enable();foley.cue('fish')
   form.dataset.delivery='sending'
   for(const el of form.querySelectorAll('input'))el.disabled=true
   try{
    const r=await fetch(url,{method:'POST',body:blob,signal:AbortSignal.timeout?.(25000),
     headers:{'Content-Type':'image/jpeg','X-Title':encodeURIComponent($('caption').value.trim()),
      'X-Author':encodeURIComponent($('author').value.trim()),'X-Consent':'yes','X-Live':live?'yes':'no'}})
    const data=await r.json()
    if(!r.ok||!data.id){receipt.textContent=data.message||'未投递成功，请重试。';return}
    clear();delivered=data.id;form.dataset.delivery='sent'
    prompt.textContent='再寄一幅'
    receipt.textContent=(data.visible?(data.duplicate?'已收录':'正在上墙'):'待现场确认')+' · 编号 '+data.id.slice(0,6)
    status()
    foley.cue('stamp')
   }catch{receipt.textContent='未收到回执，请检查网络后重试。'}
   finally{
    if(form.dataset.delivery==='sending')form.dataset.delivery='chosen'
    sending=false;send.disabled=!blob||!open
    for(const el of form.querySelectorAll('input'))el.disabled=false
   }
  }
  panel.onclose=()=>{delivered=null;clear();delete form.dataset.delivery;receipt.textContent=''}
  if(location.protocol==='file:'){
   entryText.textContent='投稿预告';hint.textContent='离线预览仅供试选。12 月 19 日请从活动网页投稿。'
  }else{
   if(new URLSearchParams(location.search).has('post'))panel.showModal()
   status()
   setInterval(()=>{if(!document.hidden&&!sending&&(panel.open||album.open))status()},3000)
   setInterval(()=>{if(!document.hidden&&!sending&&!panel.open)status()},30000)
  }
 }
 return {init,url,read}
})()
