const scene=$('scene'),digits='一二三四五六七八九',letters='ABCD'
const references={
 13:[['card6','天坛 · 圜丘'],['archive13-1','天坛 · 皇穹宇']],
 14:[['card7','天坛 · 斋宫'],['card8','光绪皇帝出大清门 · 山本赞七郎 摄']],
 16:[['archive16-0','西安 · 隋唐圜丘遗址'],['archive16-1','《大驾卤簿图》局部 · 中国国家博物馆藏']]
}
const htmlButton=(text,cmd,style='action')=>`<button class="${style}" data-action="${cmd}">${text}</button>`
const press=(text,cmd)=>htmlButton(text,cmd,'corner')
const plate=i=>`<img class="plate" style="aspect-ratio:${art['card'+(i+1)].width}/${art['card'+(i+1)].height}" src="${media['card'+(i+1)]}" alt="第${i+1}签资料图">`
let cutNumber=0
function rosette(n){
 const petals=[8,6,5][n]
 const shape=[
  '<path fill-rule="evenodd" d="M0-17C-10-31-39-63 0-89C39-63 10-31 0-17M0-34Q-22-62 0-79Q22-62 0-34M0-43Q-9-59 0-70Q9-59 0-43"/><path d="M17-47Q27-61 22-74Q36-65 17-47M-17-47Q-27-61-22-74Q-36-65-17-47"/><circle cy="-89" r="4"/>',
  '<path d="M-3-17V-41L-29-54L-28-61L-4-48V-62L-17-73L-15-79L-4-70V-83L0-94L4-83V-70L15-79L17-73L4-62V-48L28-61L29-54L3-41V-17Z"/><path fill-rule="evenodd" d="M4-22L15-48L30-42L21-27ZM11-27L17-41L23-39L18-31ZM27-65L39-80L36-62Z"/><circle cx="-9" cy="-56" r="3"/>',
  '<path fill-rule="evenodd" d="M0-17C-63-24-36-96 0-76C36-96 63-24 0-17M0-27C-47-38-32-78 0-60C32-78 47-38 0-27M0-34Q-23-46 0-54Q23-46 0-34"/><path d="M0-65L-11-83L0-92L11-83ZM31-40Q28-68 48-72Q58-53 31-40"/><circle cy="-28" r="4"/>'
 ][n]
 const repeat=(total,make)=>Array.from({length:total},(_,j)=>`<g transform="rotate(${360*j/total})">${make(j)}</g>`).join('')
 const foil='<g fill="#ffe3a0"><circle cy="-87" r="1"/><path d="M0-74Q-1.5-61 0-51Q1.5-61 0-74"/></g>'
 const lace=repeat(petals,i=>`<g class="petal" style="--angle:${-i*360/petals}deg;--wait:${i*29}ms">${shape}${foil}</g>`)
 const hem=repeat(petals*2,i=>i%2
  ?'<path fill-rule="evenodd" d="M0-92C-4-91-11-82 0-74C11-82 4-91 0-92M0-88Q-6-83 0-79Q6-83 0-88"/><path d="M-3-91Q-10-78-19-81Q-14-90-3-91M3-91Q10-78 19-81Q14-90 3-91"/>'
  :'<path d="M-3-92L0-97L3-92L0-88Z" fill="#f7c46c"/>')
 const id='vermillion'+(++cutNumber)
 return `<svg viewBox="-100 -100 200 200" aria-hidden="true">
  <defs><linearGradient id="${id}" x2=".9" y2=".73">
   <stop stop-color="#931c13"/><stop offset=".36" stop-color="#d73c18"/>
   <stop offset=".56" stop-color="#b42114"/><stop offset=".76" stop-color="#d13a1d"/><stop offset="1" stop-color="#84130d"/>
  </linearGradient></defs>
  <g class="woven" fill="url(#${id}) #b52817">
   <g fill="none" stroke="#a32a16"><circle stroke-width="2.4" r="96"/><circle stroke-width="2.4" r="92"/><circle class="filigree" stroke="#edb04d" stroke-dasharray="600" stroke-width="1.5" r="94"/></g>
   <g class="cut">${lace}${hem}<g class="medallion">
    <circle r="26"/><circle fill="#fff1c9" r="21"/><circle fill="none" stroke="#d69947" r="19"/>
    <text fill="#a12512" font-family="Brush" text-anchor="middle" y="10" font-size="29">${'春福吉'[n]}</text>
   </g></g>
  </g></svg>`
}
function wing(key,name,tag,id,i){
 return `<button class="wing" data-action="jump${id}" style="--wait:${.27+.16*i}s"><img alt="" src="${(art[key]||art.jade).src}"><span>${name}</span><small>${tag}</small></button>`
}
function renderScreen(fresh=false){
 const p=current(),s=p.scene,id=p.id,old=lastLayout
 stageTouch.sync(fresh)
 if(!fresh&&refreshPage(s)){updateDesk();return}
 if(!fresh&&s==='cards'&&old&&old.card!==card){
  const measured=takeLayout()
  old.tags=measured.tags;old.plate=measured.plate
  if(old.card<0&&card>=0)retractShelf(card)
 }
 scene.className=s+(dayScenes.includes(s)?' light':'')+(s==='cards'&&card<0?' shelf':'')
 if(!fresh&&s==='cards'&&card<0)scene.classList.add('returning')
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
  if(s==='paper')outer=`<button id="flower" class="silk-window" data-action="act" aria-label="换窗花">${rosette(part)}</button>`
  if(s==='lantern'){
   if(part){title='灯火可亲';line='年年有余，岁岁平安。'}
   extra+='<em>只用 LED 小灯</em>'+htmlButton(part?'再点一次':'点亮鱼灯','act')
  }
  if(s==='sachet')extra+='<em>香料不可食用，怕香可留空袋。</em>'
 }
 if(s==='gallery')outer=wall.view()
 if(s==='finale'){label='丙午　冬至雅集';side+=' final'}
 const tag=s==='greet'?'h1':'h2'
 scene.innerHTML=`<section class="copy ${side}"><div class="kicker">${label}</div><${tag} class="${size}">${title}</${tag}>${line?'<p>'+line+'</p>':''}${extra}</section>`+outer
 if(!fresh&&s==='cards'&&card<0&&old?.card>=0)scene.querySelectorAll('.tag')[old.card].classList.add('landing')
 if(s==='gallery')wall.mount()
 if(s==='choice')scene.querySelectorAll('.wing img').forEach((im,i)=>leaves.display(im,i,-1,true))
 if(s==='finale'&&part)scene.firstChild.hidden=true
 if(archive){
  scene.insertAdjacentHTML('beforeend',`<div class="archive">${references[id].map(([key,cap])=>`<figure><img alt="${cap}" src="${media[key]}"><figcaption>${cap}</figcaption></figure>`).join('')}${htmlButton('收起资料','archive')}</div>`)
 }
 if(!reduced)presentPage(s,fresh,old)
 carryLayout(old,fresh)
 updateDesk()
}
function menuToggle(force=$('index').hidden){
 const el=$('index')
 if(force===!el.hidden)return
 el.hidden=!force
 if(stageTouch.menu(force))return
 if(!force)return
 if(!reduced)el.animate([{opacity:0,transform:'translateY(-2%)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'})
 el.innerHTML='<h3>一阳来复'+htmlButton('合卷　×','menu','')+'</h3><div>'+program.map((p,i)=>htmlButton(`<small>${timecode(p.start)}</small>${p.title.replace('\n','')}`,'jump'+p.id,i===pos?'on':'')).join('')+'</div>'
}
