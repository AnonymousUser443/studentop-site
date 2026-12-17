const scene=$('scene'),digits='一二三四五六七八九',letters='ABCD'
const references={
 13:[['card6','天坛 · 圜丘'],['archive13-1','天坛 · 皇穹宇']],
 14:[['card7','天坛 · 斋宫'],['card8','光绪皇帝出大清门 · 山本赞七郎 摄']],
 16:[['archive16-0','西安 · 隋唐圜丘遗址'],['archive16-1','《大驾卤簿图》局部 · 中国国家博物馆藏']]
}
const htmlButton=(text,cmd,style='action')=>`<button class="${style}" data-action="${cmd}">${text}</button>`
const press=(text,cmd)=>htmlButton(text,cmd,'corner')
const plate=i=>`<img class="plate" src="${media['card'+(i+1)]}" alt="第${i+1}签资料图">`
const sampleWorks=['workshop','gift','sachet']
function rosette(n){
 const petals=[8,6,10][n]
 const lace=Array.from({length:petals},(_,i)=>`<g transform="rotate(${i*360/petals} 0 0)">
  <path fill-rule="evenodd" d="M0 1 C-4 -23 -45 -49 0 -91 C45 -49 4 -23 0 1 M0 -32 Q-21 -55 0 -76 Q21 -55 0 -32"/>
  <path d="M-2 -22 Q-9 -55 0 -62 Q9 -55 2 -22 Z"/>
  <path fill="none" stroke="currentColor" stroke-width="4" d="M0 -37 Q-33 -31 -32 -66 Q-16 -64 -19 -52 Q-23 -44 -30 -57 M0 -37 Q33 -31 32 -66 Q16 -64 19 -52 Q23 -44 30 -57"/>
  <circle cx="0" cy="-88" r="6"/></g>`).join('')
 return `<svg viewBox="-100 -100 200 200" style="color:#b2241c" fill="currentColor"><circle fill="none" stroke="currentColor" stroke-width="4" r="94"/><g class="cut">${lace}<circle r="23"/><circle fill="#fff2d3" r="19"/><text font-family="Brush" text-anchor="middle" y="10" font-size="30">${'春福吉'[n]}</text></g></svg>`
}
function wing(key,name,tag,id,i){
 return `<button class="wing" data-action="jump${id}" style="--wait:${.27+.16*i}s"><img alt="" src="${(art[key]||art.jade).src}"><span>${name}</span><small>${tag}</small></button>`
}
function renderScreen(fresh=false){
 const p=current(),s=p.scene,id=p.id,old=lastLayout
 scene.className=s+(dayScenes.includes(s)?' light':'')+(s==='cards'&&card<0?' shelf':'')
 let label=p.chap[1]+'　'+p.chap[2],title=p.title,line=p.line,extra='',outer='',side=''
 let size=Math.max(...title.split('\n').map(v=>v.length))>7?'long':''
 if(['pass','reader','hearth','sachet'].includes(s))side='right'
 if(['choice','triptych','song','review','writing','finale'].includes(s))side='center'
 if(s==='reader'&&id===26)label='理韵雅集　·　五问'
 if(id===5)label='一阳初生　·　复卦'
 if(s==='greet'){
  label=p.line;line='二〇二六 · 十二月十九';extra=htmlButton('点灯入席','next')
 }
 if(s==='pass'){label='理韵文化协会　冬至雅集';outer=press('启卷','next')}
 if(s==='dial')extra='<em>丙午冬至　十二月廿二</em>'
 if(id>=8&&id<=10)label='冬至 · '+digits[id-8]+'候'
 if(s==='rites')extra='<div class="riteline"><span>拜冬</span><span>祭天</span><span>祭祖</span><span>献履</span></div>'
 if(references[id])extra=htmlButton('观原图','archive')
 if(s==='triptych'||s==='choice'){
  const items=s==='triptych'?[['earth','蚯蚓结','一候',8],['deer','麋角解','二候',9],['spring','水泉动','三候',10]]:
   [['deskplate','剪纸','等春',35],['workshop','鱼灯','有余',36],['sachet','香囊','平安',38]]
  extra='<div class="wings">'+items.map((v,i)=>wing(...v,i)).join('')+'</div>'
 }
 if(s==='cards'&&card<0){
  side='center';label='敬天问礼　·　八签'
  extra='<div class="tags">'+bookmarks.map((_,i)=>`<button class="tag ${collected.has(i)?'done':''}" style="--wait:${i*.075}s;--y:${Math.cos(i*1.8)*.67}cqw" data-action="pick${i}"><b>${digits[i]}</b><small>${collected.has(i)?'已识':'观物'}</small></button>`).join('')+'</div>'
  outer=press('收签　›','leave')
 }
 if(s==='cards'&&card>=0){
  const [q,n,h,answer,detail,ask]=bookmarks[card]
  side='cardside';label='第'+digits[card]+'签　·　'+['猜猜看','一条线索','揭晓'][part]
  title=part===2?answer:q;line=part===2?detail:n
  outer=plate(card)
  extra=`<p class="small">${part===2?ask:part===1?h:''}</p><div class="links">${htmlButton(['看提示','揭晓','回签架'][part],'next')}${part===2?'':htmlButton('回签架','shelf','')}${htmlButton('收签','leave','')}</div>`
 }
 if(s==='objects'){
  const obj=part
  side='cardside';label='祭器与礼乐　·　'+digits[part];title=bookmarks[obj][3];line=bookmarks[obj][4];outer=plate(obj)
  extra='<div class="riteline">'+['苍璧','瓷登','瓷盏','毛血盘','编钟'].map((v,i)=>htmlButton(v,'item'+i,i===part?'on':'')).join('')+'</div>'
 }
 if(s==='song'){
  extra='<p class="verse-lines">'+line.split('\n').map((l,i)=>`<span class="${i===part?'on':''}">${l}</span>`).join('')+'</p>'
  line='';outer=press('接下一句','act')
 }
 if(s==='writing'){
  extra='<div id="chars">'+Array.from(calligraphy,(x,i)=>`<button class="${i<part?'written':''}" data-action="write${i}" data-ink="${x}">${x}</button>`).join('')+'</div>'+htmlButton(part===9?'再写一遍':'落墨','act')
 }
 if(s==='plum')extra=htmlButton('再染一枝','act')
 if(s==='flavors'){
  title=places[part][1];label=places[part][0];extra=htmlButton('再尝一道','act')
 }
 if(s==='quiz'){
  const [choices,ans,why]=quizData[id-27]
  label='围炉问冬　·　第'+digits[id-27]+'题';side='quizcopy'
  extra='<div class="choices">'+choices.map((v,i)=>htmlButton(`<b>${letters[i]}</b>${v}`,'answer'+i,shown&&ans===i?'true':i===selected?'on':'')).join('')+'</div>'
  extra+=`<p class="small">${shown?letters[ans]+'　'+why:''}</p>`+htmlButton(shown?'继续':'揭晓','next')
 }
 if(s==='review')extra='<div class="answers">'+quizData.map(([items,k],i)=>`<span>${i+1} · ${letters[k]}　${i===1?'白昼渐长':items[k]}</span>`).join('')+'</div>'
 if([35,36,37,38].includes(id)){
  const n=id===35?0:id===38?2:1
  extra='<div class="steps">'+steps[n].map(x=>'<span>'+x+'</span>').join('')+'</div>'
  if(s==='paper')outer=`<button id="flower" data-action="act" aria-label="换窗花">${rosette(part)}</button>`
  if(s==='lantern'){
   if(part){title='灯火可亲';line='年年有余，岁岁平安。'}
   extra+='<em>只用 LED 小灯</em>'+htmlButton(part?'再点一次':'点亮鱼灯','act')
  }
  if(s==='sachet')extra+='<em>香料不可食用，怕香可留空袋。</em>'
 }
 if(s==='gallery'&&wall.online){outer=wall.view()}
 else if(s==='gallery'){
  const count=works.length||sampleWorks.length,i=part%count
  outer=`<figure id="work"><img src="${works.length?works[i]:art[sampleWorks[i]].src}" alt="展览图"><figcaption>${works.length?'现场作品':'示例插画'}　${i+1} / ${count}</figcaption></figure>`
  extra=htmlButton('再赏一件','act')
 }
 if(s==='finale'){label='丙午　冬至雅集';side+=' final'}
 const tag=s==='greet'?'h1':'h2'
 scene.innerHTML=`<section class="copy ${side}"><div class="kicker">${label}</div><${tag} class="${size}">${title}</${tag}>${line?'<p>'+line+'</p>':''}${extra}</section>`+outer
 if(s==='gallery'&&wall.online)wall.mount()
 if(s==='finale'&&part)scene.firstChild.hidden=true
 if(archive){
  scene.insertAdjacentHTML('beforeend',`<div class="archive">${references[id].map(([key,cap])=>`<figure><img alt="${cap}" src="${media[key]}"><figcaption>${cap}</figcaption></figure>`).join('')}${htmlButton('收起资料','archive')}</div>`)
 }
 if(!reduced){
  if(fresh){
   const delay=s==='pass'?max(0,7450-elapsed()*1000):wipe?560:60
   Array.from(scene.firstChild.children).forEach((el,i)=>el.animate([
    {opacity:0,transform:'translateY(1.5cqw)',clipPath:'inset(-15% 100% -15% -15%)'},
    {opacity:1,transform:'none',clipPath:'inset(-15%)'}
   ],{duration:900,delay:delay+120*i,easing:'cubic-bezier(.16,.72,.2,1)',fill:'backwards'}))
   if(s==='pass')scene.lastChild.animate([{opacity:0},{opacity:1}],{duration:500,delay,fill:'backwards'})
  }else{
   const focus=s==='gallery'&&wall.online?null:scene.querySelector('.archive,#work,.plate,.choices .true,.copy em')
   if(focus&&!(old?.card===card&&s==="cards"))focus.animate([{opacity:.3,transform:'translateY(.54cqw)'},{opacity:1,transform:'none'}],{duration:380})
  }
 }
 carryLayout(old,fresh)
 updateDesk()
}
function menuToggle(force=$('index').hidden){
 const el=$('index')
 el.hidden=!force
 if(!force)return
 el.innerHTML='<h3>一阳来复'+htmlButton('合卷　×','menu','')+'</h3><div>'+program.map((p,i)=>htmlButton(`<small>${timecode(p.start)}</small>${p.title.replace('\n','')}`,'jump'+p.id,i===pos?'on':'')).join('')+'</div>'
}