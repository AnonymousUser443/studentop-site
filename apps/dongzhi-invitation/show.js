// Projection is a separate entry point. Every spoken cue waits for the presenter.
const theatre=(()=>{
 const enabled=document.body.hasAttribute('data-show')||new URLSearchParams(location.search).has('show')
 const cues=[
  ['北 京 理 工 大 学 理 韵 文 化 协 会','冬至雅集','剪彩佩香　·　暖冬迎至','十二月十九日　　文萃楼 J911'],
  ['序　·　鱼 灯 引 路','一灯赴约','“言言说，山那边还有人家亮着灯。\n我们去问问，他们怎么过冬至？”','知野'],
  ['壹　·　长 夜 问 答','哪一天夜最长？','在北京，一年里哪一个节气的白昼最短？',''],
  ['壹　·　揭 晓','冬至','北半球的白昼短到极处。\n过了冬至，北京的白天就慢慢长起来了。','第一枚书签，送给最先答对的你。'],
  ['贰　·　梅 下 问 答','数九，要数几天？','从冬至数起，九天是一个“九”。\n过完“九九”，一共要数多少天？',''],
  ['贰　·　揭 晓','九九消寒','冬至起，一天染红一瓣。\n九朵梅花开满，正好八十一天。','第二枚书签，送给最先答对的你。'],
  ['叁　·　围 炉 夜 话','你家冬至吃什么？','一碗汤圆，一盘饺子，或是一桌家常菜。\n谁愿意讲讲，自己家里过冬至的味道？','这一枚书签，送给讲家乡故事的你。'],
  ['肆　·　剪 彩','留一扇花窗','把红纸折起，沿折边剪出小小的月牙。\n展开时，缺口连成了花，光也有了形状。','剪纸手绘区　·　点一下冬至历，换一朵窗花'],
  ['伍　·　佩 香','系一缕冬香','香囊可以随身佩戴，也可以赠人。\n今天，选一味喜欢的香，把祝愿一起系进结里。','香囊区　·　装香、收口，再打一个结'],
  ['终　·　灯 火 相 逢','满窗生花','', '']
 ]
 let i=0,at=0,elapsed=0,frame=0,last=-100,ready=false,hiddenAt=0
 let nav,photo,qr,sub,note,heading,tag,refreshing=false
 let works=[],cursor=0,showing='',updated=0
 const wall=()=>i===cues.length-1
 const local=location.protocol==='file:'||document.body.dataset.gallery==='samples'
 const quiz=()=>i===2||i===4
 const label=()=>['点亮鱼灯','启程问冬','揭晓答案','再问一题','揭晓答案','围炉夜话','去剪窗花','去系香囊','看作品展','下一幅'][i]
 let delay=0,previous=null,pattern=0,cutAt=-1000,unlocked=0,torch=0,workToken=0
 function appear(el,duration,wait){
  el.getAnimations().forEach(a=>a.cancel())
  if(reduced)return
  const headingIn=el===heading
  const fromLeft=i===0||i===4||i===5||i===7
  const start=headingIn?{opacity:0,transform:'translateX('+(fromLeft?'-':'')+'5%)',clipPath:'inset(-20% 100% -20% -10%)'}:
   {opacity:0,transform:'translateY(.68em)'}
  const end=headingIn?{opacity:1,transform:'none',clipPath:'inset(-20% -10% -20% -10%)'}:{opacity:1,transform:'none'}
  el.animate([start,end],{duration:headingIn?duration*1.24:duration,delay:wait*1000,easing:'cubic-bezier(.19,.61,.29,1)',fill:'backwards'})
 }
 function choices(){
  const tray=$('answers')
  tray.replaceChildren()
  tray.hidden=!quiz()
  if(!quiz())return
  const correct=i===2?1:2
  const names=i===2?['立冬','冬至','大寒']:['四十九天','七十二天','八十一天']
  const tips=i===2?['立冬是冬季的开始，白昼还在变短。','','大寒时，白昼已经开始变长了。']:['再想想，一共有几个“九”？','还差最后一个“九”。','']
  names.forEach((name,j)=>{
   const b=document.createElement('button')
   b.innerHTML='<span>'+'甲乙丙'[j]+'</span>'+name
   tray.append(b)
   b.onclick=()=>{
    if(performance.now()<unlocked||b.disabled)return
    pageant.respond()
    if(j!==correct){
     b.disabled=true;note.textContent=tips[j];foley.cue('shut');appear(note,280,0);return
    }
    b.classList.add('chosen')
    note.textContent='答对了！'
    foley.cue('stamp')
    const seq=++workToken
    unlocked=performance.now()+520
    if(!reduced){
     const box=b.getBoundingClientRect(),seal=$('stamp')
     seal.getAnimations().forEach(a=>a.cancel())
     seal.hidden=false
     seal.textContent=i===2?'冬至':'九九'
     const bounds=stage.getBoundingClientRect()
     const dx=box.x-bounds.left+box.width*.5,dy=box.y-bounds.top+box.height*.5
     const pose=(x,y,angle,k)=>'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+k+')'
     const [x,y]=i===2?[.365*W,.81*H]:[.598*W,.416*H]
     const angle=i===2?-18:8
     seal.animate([{transform:pose(dx,dy,0,.4),opacity:0},
      {transform:pose(i===2?.49*W:.47*W,i===2?.65*H:.49*H,-5,1.08),opacity:1,offset:.53},
      {transform:pose(x,y,angle,.74),opacity:1,offset:.79},
      {transform:pose(x,y,angle,.43),opacity:0}],
      {duration:965,fill:'forwards',easing:'cubic-bezier(.38,0,.25,1)'})
    }
    setTimeout(()=>{if(seq===workToken)cue(i+1)},530)
   }
   appear(b,520,delay+.47+j*.13)
  })
 }

 function sendOff(node){
  if(reduced||node.hidden)return
  const ghost=node.cloneNode(true)
  ghost.removeAttribute('id')
  ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
  ghost.setAttribute('aria-hidden','true')
  ghost.inert=true
  ghost.className=node===photo?'lastWork':'lastPage'
  stage.append(ghost)
  const end=node===photo?'translate(-70%,12%) rotate(-12deg) scale(.65)':'translate(57%,-85%) rotate(23deg)'
  const motion=ghost.animate([{opacity:1},{opacity:0,transform:end}],{duration:540,easing:'cubic-bezier(.55,0,.8,.5)',fill:'forwards'})
  motion.onfinish=()=>ghost.remove()
 }
 function exhibit(){
  $('advance').hidden=works.length<2
  const work=works[cursor]
  if(!work){
   photo.hidden=true;showing=''
   sub.textContent='把刚做好的手作，交给一盏鱼灯。'
   note.textContent=local?'冬至雅集　·　作品展':'静候第一幅作品'
   return
  }
  note.textContent=(local?'示例作品　·　':'')+'第 '+(cursor+1)+' 幅　/　共 '+works.length+' 幅'
  if(work.id===showing)return
  if(showing)sendOff(photo)
  showing=work.id;photo.hidden=false
  photo.querySelector('img').src=local?work.id:gallery.url+work.id
  photo.querySelector('figcaption').textContent=work.title+'　·　'+work.author
  sub.textContent='你的冬天，已在窗前亮起。'
  last=-100
  if(!reduced){
   photo.getAnimations().forEach(a=>a.cancel())
   photo.animate([{opacity:0,transform:'perspective(1000px) translate(-36%,44%) rotateY(-114deg) rotateZ(-13deg) scale(.18)'},{opacity:1,transform:'perspective(1000px) translate(2%,-2%) rotateY(6deg) rotateZ(3deg) scale(1.01)',offset:.78},{opacity:1,transform:'none'}],{delay:590,fill:'backwards',duration:920,easing:'cubic-bezier(.19,.72,.22,1)'})
  }
  foley.cue('fish')
 }
 async function refresh(){
  if(local||!wall()||document.hidden||refreshing)return
  refreshing=true
  try{
   const data=await gallery.read()
   if(!wall())return
   const newest=data.works[0]?.id
   const current=data.works.findIndex(w=>w.id===showing)
   if(newest!==works[0]?.id||current===-1){cursor=0;updated=elapsed}
   else cursor=current
   works=data.works
   qr.hidden=!data.open||location.hostname!=='studentop.cn'
   exhibit()
   if(data.open&&!works.length)note.textContent='手机打开活动页，点「作品投稿」'
   if(!data.open&&!works.length)note.textContent='作品征集尚未开放'
  }catch{if(wall()){qr.hidden=true;note.textContent='暂时无法连接作品展，正在重试'}}
  finally{refreshing=false}
 }
 function nextPhoto(){
  if(works.length){cursor=(cursor+1)%works.length;updated=elapsed;exhibit()}
 }
 function cue(n){
  if(!ready||n<0||n>=cues.length)return
  const now=performance.now()
  if(n!==0&&n!==9&&now<unlocked)return
  const opening=n===1&&i===0
  const landing=n===1&&!opening
  if(i===1&&n!==1&&n!==0&&!reduced&&$('skipScene').hidden){
   const sleeves=$('chapters').cloneNode(true)
   sleeves.removeAttribute('id');sleeves.inert=true
   sleeves.setAttribute('aria-hidden','true');stage.append(sleeves)
   const actions=[...sleeves.children].map((item,j)=>{
    const selected=Number(item.dataset.jump)===n
    return item.animate(selected?
      [{transform:'none'},{transform:'translateY(-3%) scale(1.09)',offset:.43},{transform:'translateY(-26%) scale(1.82)',opacity:0}]:
      [{clipPath:'inset(-20% -70% -10%)'},{clipPath:'inset(-8% -70% 99%)',transform:'translateY(-19%)',opacity:0}],
     {duration:selected?545:365,delay:selected?0:52*j,easing:'cubic-bezier(.42,0,.58,1)',fill:'forwards'})
   })
   Promise.allSettled(actions.map(a=>a.finished)).then(()=>sleeves.remove())
  }
  const samePlace=(i===2&&n===3)||(i===4&&n===5)
  previous=opening||!n||samePlace||reduced||n===i?null:
    {i,age:i===1&&delay<1?100:elapsed,delay,items:works.length}

  if(n!==0){
   if(i===7)sendOff($('leaf'))
   if(wall()&&n!==i)sendOff(photo)
  }
  workToken++;torch=0
  i=n;at=now;elapsed=0;updated=0
  delay=reduced?0:opening?7.68:i===0?0:samePlace?.24:.65
  unlocked=now+Math.max(420,opening&&!reduced?8740:delay*1000+410)
  foley.enable()
  if(opening){
   score.currentTime=0;score.volume=.48
   score.play().catch(()=>{muted=true;audioState()})
  }else if(n===0)score.pause()
  else{score.volume=.2;foley.cue(['','','fish','open','letter','open','pouch','paper','pouch','letter'][i],i===5?2:0)}
  document.body.dataset.cue=i
  const [k,t,s,m]=cues[i]
  tag.textContent=k;heading.textContent=t;sub.textContent=s;note.textContent=m
  $('advance').hidden=wall()
  $('advance').textContent=label()
  $('prev').disabled=i===0
  $('palm').hidden=i!==0
  $('skipScene').hidden=!opening||reduced
  qr.hidden=true;photo.hidden=true
  showing='';works=[]
  if(wall()){
   if(local)works=[
    {id:art.page.src,title:'冬至历',author:'理韵文化协会'},
    {id:art.pouch.src,title:'一缕冬香',author:'知野与知言'}
   ]
   exhibit();refresh()
  }
  $('knot').hidden=i!==8
  $('leaf').hidden=i!==7
  if(i===7){
   $('leaf').querySelector('img').src=art.page.src
   cutAt=-1000
   cut(false)
  }
  const chapters=$('chapters')
  chapters.hidden=i!==1
  $('lines').hidden=i===1
  if(i===1){
   for(const [j,r] of [...chapters.children].entries()){
    r.disabled=true
    r.getAnimations({subtree:true}).forEach(a=>{if(a.effect.getTiming().iterations===1)a.cancel()})
    if(!reduced){
     const drop=1000*(delay+.19*j)
     r.animate([
      {opacity:0,transform:'translate(13%,-17%) rotate(4deg)',clipPath:'inset(-4% -65% 99% -65%)'},
      {opacity:1,offset:.24},
      {transform:'translate(-1%,2%) rotate(-1.4deg)',clipPath:'inset(-20% -65% -5% -65%)',offset:.73},
      {transform:'none',clipPath:'inset(-20% -65% -5% -65%)'}
     ],{duration:910,delay:drop,fill:'backwards',easing:'cubic-bezier(.24,.63,.35,1)'})
     r.querySelector('.roller').animate([{top:'-1.2%'},{top:'99.7%',offset:.73},{top:'99.7%'}],
      {duration:910,delay:drop,fill:'backwards',easing:'cubic-bezier(.24,.63,.35,1)'})
     r.querySelector('img').animate([{opacity:0,scale:'.48',translate:'0 -22%'},{opacity:1,scale:'1.07',offset:.7},{opacity:1,scale:'1',translate:'0'}],
       {duration:700,delay:drop+220,fill:'backwards',easing:'ease-out'})
    }
   }
   if(landing||reduced)for(const r of chapters.children)r.disabled=false
  }
  choices()
  for(const [j,node] of [tag,heading,sub,note,$('advance')].entries()){
   appear(node,660,delay+j*.122+(quiz()&&j>2?.31:0))
  }
  last=-100
 }
 function cut(change){
  if(change){
   if(i!==7||performance.now()<Math.max(unlocked,cutAt+790))return
   cutAt=performance.now();pattern=(pattern+1)%3
   foley.cue('paper')
  }
  const el=$('motif')
  el.innerHTML=guide.cutout(pattern)
  el.dataset.first=String(!change)
  $('leaf').setAttribute('aria-label',['团花','飞雪','星芒'][pattern]+'，点击换一朵窗花')
 }
 function skipOpening(){
  if(i!==1||$('skipScene').hidden)return
  $('skipScene').hidden=true
  for(const r of $('chapters').children)r.disabled=false
  at=performance.now()-9140;unlocked=0;torch=3
  if(score.readyState)score.currentTime=9
  document.getAnimations().forEach(a=>{if(a.effect?.getTiming().iterations===1)a.finish()})
 }
 function next(){
  if(!ready||performance.now()<unlocked)return
  if(wall()){nextPhoto();unlocked=performance.now()+1500}
  else cue(i+1)
 }
 function paint(t,age){
  const direct=i===1&&delay<1
  panorama.paint(t,age,i,delay,previous,works.length,age-updated)
  if(i===1&&!direct){
   if(age>3.91&&torch===0){foley.cue('fish');torch=1}
   if(age>7.42&&torch===1){foley.cue('letter');torch=2}
   if(age>8.74&&torch===2){$('skipScene').hidden=true;torch=3;for(const r of $('chapters').children)r.disabled=false}
  }
 }
 function tick(now){
  if(document.hidden)return
  if(now-last>=(i<2||elapsed<1.8?15:30)){
   elapsed=max(0,(now-at)/1000)
   if(wall()&&elapsed-updated>10)nextPhoto()
   if(!reduced||last<0)paint(reduced?12:now/1000,reduced?99:elapsed)
   last=now
  }
  frame=requestAnimationFrame(tick)
 }
 function audioState(){
  score.muted=muted;foley.hush()
  $('audio').setAttribute('aria-pressed',String(!muted))
  $('audio').setAttribute('aria-label',muted?'开启音乐':'关闭音乐')
 }
 async function boot(){
  document.title='冬至雅集 · 现场演出'
  document.body.className='theatre'
  stage.insertAdjacentHTML('beforeend',`<article id="lines" aria-live="polite"><div id="chapter"></div><h2 id="verse"></h2><p id="speech"></p><div id="answers"></div><div id="aside"></div></article>
   <nav id="chapters" class="hanging" aria-label="雅集篇章" hidden>
    <button data-jump="2"><span class="scroll"><span class="painting"><img alt="" src="assets/lotus.webp"></span><b>长夜问答</b><i class="roller" aria-hidden="true"></i></span></button>
    <button data-jump="7"><span class="scroll"><span class="painting"><img alt="" src="assets/sachet.webp"></span><b>剪彩佩香</b><i class="roller" aria-hidden="true"></i></span></button>
    <button data-jump="9"><span class="scroll"><span class="painting"><img alt="" src="assets/carp.webp"></span><b>满窗生花</b><i class="roller" aria-hidden="true"></i></span></button>
   </nav>
   <button id="knot" aria-label="轻拨香囊" hidden></button>
   <button id="leaf" hidden><img alt="冬至历"><span id="motif"></span></button>
   <figure id="exhibit" hidden><img alt="雅集作品"><figcaption></figcaption></figure>
   <div id="scan" hidden><img alt="活动页二维码" src="assets/qr.png">扫码投稿</div>
   <nav id="desk"><button id="home" title="Home">迎宾</button><button id="prev" title="←">上一幕</button><button id="screen" title="F">全屏</button></nav><button id="advance" disabled>备灯中</button><button id="palm" aria-label="轻触鱼灯" hidden></button><button id="skipScene" hidden>跳过序章　»</button><span id="stamp" hidden>冬至</span>`)
  nav=$('desk');photo=$('exhibit');qr=$('scan')
  sub=$('speech');note=$('aside');heading=$('verse');tag=$('chapter')
  $('audio').onclick=()=>{muted=!muted;foley.enable();audioState();if(!muted&&i&&score.paused)score.play().catch(()=>{})}
  $('screen').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{$('screen').textContent='请按 F11'}
  }
  for(const r of $('chapters').children)r.onclick=()=>cue(Number(r.dataset.jump))
  stage.addEventListener('pointermove',pageant.point)
  world.addEventListener('pointerdown',e=>{
   if(performance.now()<unlocked||!e.isPrimary)return
   const x=e.offsetX/W,y=e.offsetY/H
   if((i===0&&x>.54)||(i===1&&x<.48)||([2,3,6].includes(i)&&x<.49)||([4,5].includes(i)&&x>.68&&y>.5)){
    pageant.point(e);pageant.respond()
   }
  })
  $('knot').onclick=e=>{
   const box=e.currentTarget.getBoundingClientRect()
   if(performance.now()>=unlocked&&panorama.tug(performance.now()/1000,e.clientX<box.x+box.width/2?-1:1))foley.cue('pouch')
  }
  $('leaf').onclick=()=>cut(true)
  $('palm').onclick=next;$('skipScene').onclick=skipOpening
  $('home').onclick=()=>cue(0);$('prev').onclick=()=>cue(i-1);$('advance').onclick=next
  score.onended=()=>{if(i&&!document.hidden){score.currentTime=9;score.play().catch(()=>{})}}
  window.addEventListener('keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
   if(i===8&&e.key.toLowerCase()==='c'){$('knot').click();return}
   if(i===7&&e.key.toLowerCase()==='c'){cut(true);return}
   if(quiz()&&['1','2','3'].includes(e.key)){$('answers').children[Number(e.key)-1].click();return}
   if(e.key==='Escape'){skipOpening();return}
   if(e.key===' '&&e.target.closest?.('#chapters button,#answers button'))return
   const go={ArrowRight:next,PageDown:next,' ':next,ArrowLeft:()=>cue(i-1),PageUp:()=>cue(i-1),Home:()=>cue(0),End:()=>cue(cues.length-1),f:()=>$('screen').click()}[e.key]
   if(go){e.preventDefault();go()}
  })
  let hide
  const wake=e=>{
   if(e?.clientY>H*.16&&!nav.contains(e.target))return
   nav.classList.remove('away');clearTimeout(hide);hide=setTimeout(()=>{nav.classList.add('away')},2600)
  }
  stage.addEventListener('pointermove',wake);stage.addEventListener('pointerdown',wake);nav.addEventListener('focusin',wake)
  window.addEventListener('keydown',e=>{if(e.key==='Tab'||!i)wake();else nav.classList.add('away')})
  nav.classList.add('away')
  window.addEventListener('resize',()=>{resize();last=-100})
  let suspended=[]
  document.addEventListener('visibilitychange',()=>{
   foley.hush()
   if(document.hidden){
    hiddenAt=performance.now();resume=!score.paused;score.pause();cancelAnimationFrame(frame)
    suspended=stage.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===1)
    for(const a of suspended)a.pause()
   }
   else if(ready){
    if(hiddenAt){
     const paused=performance.now()-hiddenAt
     at+=paused;unlocked+=paused;hiddenAt=0
     for(const a of suspended)if(a.playState==='paused')a.play()
     suspended=[]
    }
    if(resume)score.play().catch(()=>{})
    cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);refresh()
   }
  })

  resize()
  try{
   await Promise.all([preload(true),document.fonts.ready])
   ready=true;$('advance').disabled=false;cue(0);unlocked=0;tick(performance.now())
   if(!local)setInterval(refresh,4000)
  }catch(error){console.error(error);heading.textContent='画面载入失败，请刷新重试'}
 }
 return {enabled,boot}
})()
