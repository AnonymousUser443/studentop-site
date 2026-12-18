// Three optional craft previews. Only choices on this device are retained.
const guide=(()=>{
 const $=id=>document.getElementById(id)
 const craft=[
  {name:'剪纸',title:'剪一朵窗花',image:'assets/paper.webp',sound:'paper',
   about:'把红纸对折，再对折。沿着折边剪几个小月牙，等纸一展开，一扇窗就有了花。',prompt:'选个纹样，展开这张红纸。',choices:['团花','飞雪','星芒']},
  {name:'鱼灯',title:'点一盏鱼灯',image:'assets/workshop.webp',sound:'fish',
   about:'一折一叠，纸上就有了鱼鳞。画上眼睛，系一条尾巴，再用 LED 小灯照亮鱼肚。',prompt:'选一种灯色，照亮你的鱼灯。',choices:['朱砂','琥珀','碧玉']},
  {name:'香囊',title:'系一缕冬香',image:'assets/pouch.webp',sound:'pouch',
   about:'把香料轻轻碾开，拢进小小的锦囊。留一截绳打个结，走动时，袖边就有了香气。',prompt:'选一味冬香试系。现场香料以实物为准。',choices:['橘皮','松针','桂花']}
 ]
 const key='liyun-dongzhi-2026-crafts-v11'
 let picks=[-1,-1,-1],index=0
 try{
   const old=JSON.parse(localStorage.getItem('liyun-dongzhi-2026-crafts-v4'))
   const read=JSON.parse(localStorage.getItem(key))??(Array.isArray(old)?[old[0],-1,old[1]]:null)
   if(Array.isArray(read)&&read.length===3&&read.every(n=>Number.isInteger(n)&&n>=-1&&n<=2))picks=read
 }catch{}
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const svg=(body,view='0 0 200 200')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+body+'</svg>'
 const rot=(i,n,inside)=>'<g transform="rotate('+i*360/n+' 100 100)">'+inside+'</g>'
 const badge=(id,done)=>{
  const icon=[
   '<path d="M32 31L44 15Q49 15 44 22L26 41M30 29L20 16Q16 17 20 23L38 41"/><circle cx="23" cy="44" r="5"/><circle cx="41" cy="44" r="5"/><circle cx="32" cy="32" r="1.5"/>',
   '<path d="M15 31Q27 14 44 31L52 24Q49 32 52 39L44 32Q29 50 15 31ZM24 25Q32 31 24 38M33 21L39 24M26 41L25 47"/><circle cx="21" cy="30" r="1"/>',
   '<path d="M26 23Q22 17 25 17Q31 20 39 17L38 23Q54 44 32 46Q10 44 26 23ZM23 23H41M32 46V52M32 27L37 34L32 40L27 34Z"/>'
  ][id]
  return svg('<path d="M32 1L40 6Q56 8 58 24L63 32L58 40Q56 56 40 58L32 63L24 58Q8 56 6 40L1 32L6 24Q8 8 24 6Z" fill="'+(done?'#873027':'#103939')+'" stroke="#efd09a" stroke-width="1.3"/><circle cx="32" cy="32" r="25" fill="none" stroke="#b9995d" stroke-width=".8"/><g stroke="#ffe5a9" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+icon+'</g>','0 0 64 64')
 }
 function paper(k){
   const n=[8,6,10][k]
   return '<g fill="#b12e1e" fill-rule="evenodd">'+repeat(n,i=>rot(i,n,'<g class="slice" style="--fold:'+(-360*i/n)+'deg">'+[
     '<path d="M100 100L70 37Q65 15 100 8Q135 15 130 37ZM100 17Q62 37 100 65Q138 37 100 17M100 28Q85 36 100 54Q115 36 100 28"/><path d="M100 99L95 57L100 39L105 57Z"/>',
     '<path d="M96 100V73L65 53V43L96 64V45L78 33V22L96 35V14L100 7L104 14V35L122 22V33L104 45V64L135 43V53L104 73V100Z"/><path d="M100 99L70 71L75 57L81 69L97 76Z"/>',
     '<path d="M100 100L79 42L93 30L100 6L107 30L121 42ZM100 31L91 46L100 70L109 46Z"/><circle cx="100" cy="49" r="4"/>'
   ][k]+'</g>'))+'<circle cx="100" cy="100" r="22"/>'+repeat(n,i=>rot(i,n,'<path d="M100 97Q92 87 100 75Q108 87 100 97" fill="#fff1ca"/>'))+'</g>'
 }
 function pouch(k){
   const fabric=['#b94426','#1a554e','#996121'][k]
   const knot='<g class="cord" fill="none" stroke="#b17029" stroke-width="3.6"><path d="M100 53C63 -6 136 -6 100 53M100 54C30 87 14 20 100 54C187 20 171 87 100 54"/><path stroke="#ffe2a1" stroke-width="1.4" d="M100 52C63 -7 136 -7 100 52M100 53C30 86 14 19 100 53C187 19 171 86 100 53"/></g>'
   const fringe='<g class="fringe"><path d="M100 136V174" stroke="#b57832" stroke-width="4"/><path fill="'+fabric+'" d="M96 161Q86 172 86 189Q97 195 116 189Q113 167 104 161Z"/><circle cx="100" cy="157" r="7" fill="#dda03c"/><path fill="none" stroke="#ffcf7a" d="M99 165L94 189M101 165V191M103 165L110 189M95 165H106"/></g>'
   return '<g class="pouch" stroke="#b9833e" stroke-width="1.8">'+fringe+
    '<path d="M59 32Q98 42 141 32L126 57Q207 131 100 150Q-7 131 74 57Z" fill="'+fabric+'"/>'+
    '<path fill="none" stroke="#fbd480" d="M77 65Q5 126 100 145Q195 126 123 65M77 39L84 55M123 39L116 55"/>'+
    '<g stroke="#ffd98d" fill="none">'+repeat(6,i=>rot(i,6,'<path d="M100 100Q81 83 100 72Q119 83 100 100M100 90L100 81"/><circle cx="114" cy="75" r="2.25"/>'))+
    '</g><circle cx="100" cy="100" r="6" fill="#ffdc8a"/>'+knot+
    '<path stroke="#fbd480" stroke-width="5" d="M71 56H129"/><circle cx="100" cy="55" r="6" fill="#edbd59"/></g>'
 }
 function fishLamp(k){
   const color=['#c94724','#da821b','#187069'][k],rim=['#fc9f44','#ffd368','#76c9a9'][k]
   const fins='<g class="silk-tail" stroke="#e9ac59" stroke-width="1.9">'+
    '<path d="M77 100C45 95 47 43 4 53C21 34 48 44 61 68Q69 86 84 87Z"/>'+
    '<path d="M83 96C56 108 58 165 5 154C27 141 15 95 74 92Z"/>'+
    '<path d="M76 95Q31 78 6 112Q28 105 46 117Q64 115 76 95Z" fill="'+rim+'"/>'+
    '<path d="M79 97C42 81 57 52 12 50M75 96C35 102 48 138 13 152M77 95Q39 92 16 108" stroke="#ffe5a6" fill="none"/></g>'
   const blossom=repeat(5,i=>'<path transform="rotate('+i*72+' 125 94)" d="M125 94C111 82 119 75 125 79C131 75 139 82 125 94" fill="#fff0ad" stroke="none"/>')
   return '<g class="silk-fish" fill="'+color+'" stroke="#ae6424" stroke-width="1.75" stroke-linejoin="round">'+fins+
    '<path d="M135 65Q102 30 71 52Q94 45 96 75M138 119Q114 156 86 142Q99 141 102 122" fill="'+rim+'"/>'+
    '<g class="lantern-tag"><path fill="none" d="M149 123V148"/><path d="M142 143H156V170L149 166L142 170Z" fill="#ffe8a6"/><path d="M149 149L153 154L149 159L145 154Z"/></g>'+
    '<path d="M65 95Q111 30 171 72Q198 94 181 108Q122 161 65 95Z"/>'+
    '<path d="M70 99Q128 140 186 102Q137 163 70 99" fill="'+rim+'" stroke="none"/>'+
    '<g stroke="#ffdf86" fill="none">'+repeat(4,i=>'<path d="M'+(80+i*9)+' '+(78-4*i)+'q-13 '+(16+4*i)+' 0 '+(33+8*i)+'"/>')+
    '<path d="M154 64Q132 97 160 121M158 68Q137 97 164 118"/>'+
    '</g>'+blossom+'<circle cx="125" cy="94" r="3.1" fill="#ffc550"/><circle cx="168" cy="90" r="10" fill="#fff4c7"/><circle cx="170" cy="91" r="6" fill="#233834"/><circle cx="172" cy="88" r="2.8" stroke="none" fill="white"/><path d="M178 103Q184 105 188 100" fill="none"/></g>'
 }
 const sample=i=>svg([paper,fishLamp,pouch][i](Math.max(0,picks[i])))
 const print=document.createElement('div')
 print.id='print'
 $('story').after(print)
 const study=$('study'),letter=$('letter'),gift=$('keepsake')
 let busy=false,fromLetter=false
 let passing=false
 // One transition at a time, including hardware Back and taps on the backdrop.
 async function leave(panel,next){
   if(busy||!panel.open)return
   busy=true
   if(!next)foley.cue('shut')
   const seal=!reduced&&panel===study&&next===invite
   let cover
   if(next)panel.classList.add('handing')
   if(seal){
    // The very same folded doors close on the last print, then open on
    // the invitation. Keep them aligned with a scrolled short viewport.
    cover=document.createElement('div')
    cover.className='courtesy-cover';cover.setAttribute('aria-hidden','true')
    cover.style.top=panel.scrollTop+'px';cover.style.height=panel.clientHeight+'px'
    for(const el of letter.querySelectorAll('.fold,.seal'))cover.append(el.cloneNode(true))
    panel.append(cover)
   }
   panel.classList.add('leaving')
   if(!reduced&&panel.getAnimations){
    const anim=panel.getAnimations().find(a=>a.animationName?.startsWith('shut'))
    if(anim)await anim.finished.catch(()=>{})
   }
   leaves.close(panel.querySelector('.picture img'))
   const bounds=seal&&panel.getBoundingClientRect()
   panel.close();cover?.remove();panel.classList.remove('leaving','handing','joined','sealed');busy=false
   if(next){
    passing=true
    try{next()}finally{passing=false}
    if(seal&&letter.open){
     letter.classList.add('sealed')
     const b=letter.getBoundingClientRect()
     letter.animate([{transform:'scale('+bounds.width/b.width+','+bounds.height/b.height+')'},{transform:'none'}],
       {duration:365,easing:'cubic-bezier(.28,.72,.24,1)'})
    }
   }
 }
 function show(panel){
   panel.classList.toggle('joined',passing)
   panel.showModal();panel.scrollTop=0
 }
 function invite(){
   if(busy||letter.open)return
   show(letter);foley.cue('letter')
   leaves.display(letter.querySelector('.picture img'),3)
 }
 function list(){
  for(const name of ['crafts','souvenir']){
   const el=$(name)
   el.innerHTML=craft.map((s,i)=>'<button data-id="'+i+'" class="'+(picks[i]>=0?'marked':'')+'">'+badge(i,picks[i]>=0)+'<span>'+s.name+'</span>'+(name==='souvenir'&&picks[i]>=0?'<small>'+s.choices[picks[i]]+'</small>':'')+'</button>').join('')
   el.onclick=e=>{
     const b=e.target.closest('button')
     if(!b||busy)return
     e.stopPropagation()
     if(name==='souvenir')leave(letter,()=>open(+b.dataset.id,true))
     else open(+b.dataset.id)
   }
  }
 }
 const clouds=svg('<path d="M0 65Q37 64 60 44C113 -6 164 36 145 65C133 83 91 80 101 57Q109 43 121 57M24 79C94 74 63 26 103 30M67 85C122 80 149 103 181 62Q160 114 104 105M128 118Q174 122 200 104" fill="none" stroke="#be8e4b" stroke-width="3" stroke-linecap="round"/>','0 0 200 140')
 for(const cloud of document.querySelectorAll('.ruyi'))cloud.innerHTML=clouds
 for(const sky of document.querySelectorAll('.flecks'))sky.innerHTML=repeat(14,i=>'<i style="left:'+((i*37+3)%98)+'%;animation-delay:-'+(i*.79)+'s;animation-duration:'+(4+i%4)+'s"></i>')
 // Moving print layers stay independent of the ink illustration.
 function effects(i){
   const shapes=[
    repeat(14,j=>rot(j,14,'<path style="animation-delay:'+j*.017+'s" d="M99 12Q81 9 97 -9L108 1Z" fill="'+(j%3?'#c54826':'#e49f34')+'" class="scrap"/>')),
    '<circle class="lumen" cx="124" cy="96" r="19" fill="#fff6a7" stroke="none"/>'+
    repeat(12,j=>rot(j,12,'<path class="glint" style="animation-delay:'+j*.022+'s" stroke="none" fill="'+(j%2?'#d38628':'#ffbd52')+'" d="M100-3Q101 7 108 8Q101 9 100 19Q99 9 92 8Q99 7 100-3"/>')),
    repeat(3,j=>'<path class="aroma" style="animation-delay:'+j*.16+'s" d="M'+(67+j*31)+' 74q-18 -30 3 -43t-7 -45"/>')
   ][i]
   return '<svg class="reaction" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#c08032" stroke-width="3">'+shapes+'</g></svg>'
 }
 function display(react=false){
   const s=craft[index],k=picks[index]
   print.innerHTML=''
   print.classList.toggle('preview',k<0)
   const demo=$('demo')
   demo.innerHTML=sample(index)
   $('demo').setAttribute('aria-label',['展开窗花','点亮鱼灯','系好香囊'][index])
   if(react&&!reduced){
    demo.insertAdjacentHTML('beforeend',effects(index))
    $('result').animate([{opacity:.14,translate:'0 4px'},{opacity:1,translate:'none'}],{duration:380,easing:'ease-out'})
   }
   $('result').textContent=k<0?s.prompt:[
     s.choices[k]+'窗花，收进岁时卡了。',
     s.choices[k]+'灯色，年年有余。',
     '系好一囊'+s.choices[k]+'香。现场香料以实物为准。'
   ][index]
   for(const [i,b] of [...$('choices').children].entries())b.setAttribute('aria-pressed',k===i)
 }
 function open(i,viaLetter=false,turn=false){
   if(busy||study.open&&!turn)return
   index=i;fromLetter=viaLetter
   const s=craft[i]
   tried=-Infinity
   study.dataset.scene=s.sound
   $('step').textContent=['壹','贰','叁'][i]
   $('story').src=s.image;$('story').alt=i===1?'折好的纸鱼灯和手作材料':'知野和知言一起做'+s.name
   $('topic').textContent=s.title
   $('about').textContent=s.about
   $('choices').innerHTML=s.choices.map((v,k)=>'<button data-pick="'+k+'">'+v+'</button>').join('')
   $('onward').textContent=i===2||fromLetter?'展开请柬':'下一幕 · '+craft[i+1].name
   display()
   if(turn)study.scrollTop=0
   else show(study)
   leaves.display($('story'),i,picks[i])
   foley.cue('open',i)
 }
 let tried=-Infinity
 function pick(i){
   if(busy||!study.open)return
   if(i===picks[index]&&performance.now()-tried<840)return
   tried=performance.now()
   picks[index]=i
   leaves.respond($('story'),i)
   try{localStorage.setItem(key,JSON.stringify(picks))}catch{}
   list();display(true);foley.cue(craft[index].sound,i)
 }
 $('choices').onclick=e=>{
   const b=e.target.closest('button')
   if(b)pick(+b.dataset.pick)
 }
 $('demo').onclick=()=>pick(Math.max(picks[index],0))
 // Turn the leaf around its spine. The backdrop and album remain mounted.
 $('onward').onclick=async()=>{
  if(busy||study.classList.contains('turn'))return
  if(index===2||fromLetter)return leave(study,invite)
  const sheet=study.firstElementChild
  busy=true
  study.classList.add('turn')
  if(!reduced){
   const close=sheet.animate([{transform:'none'},{transform:'perspective(1040px) rotateY(-81deg)',filter:'brightness(.72)'}],
    {duration:273,easing:'cubic-bezier(.46,0,.74,.49)',fill:'forwards'})
   await close.finished.catch(()=>{});close.cancel()
  }
  busy=false
  open(index+1,false,true)
  if(!reduced){
   const reveal=sheet.animate([{transform:'perspective(1040px) rotateY(82deg)',filter:'brightness(.8)'},{transform:'none',filter:'brightness(1)'}],
    {duration:516,easing:'cubic-bezier(.18,.75,.16,1)'})
   await reveal.finished.catch(()=>{})
  }
  study.classList.remove('turn')
 }
 $('backTo').onclick=()=>leave(study)
 const back=()=>leave(gift,invite)
 $('backLetter').onclick=back
 $('return').onclick=()=>leave(letter)
 for(const panel of [study,letter,gift]){
  const close=()=>leave(panel,panel===gift||(panel===study&&fromLetter)?invite:null)
  panel.querySelector('.dismiss').onclick=close
  panel.addEventListener('cancel',e=>{e.preventDefault();close()})
  panel.onclick=e=>{if(e.target===panel)close()}
 }
 const load=src=>new Promise((resolve,reject)=>{
   const img=new Image(); img.onload=()=>resolve(img);img.onerror=reject;img.src=src
 })
 async function card(){
  const canvas=document.createElement('canvas'),p=canvas.getContext('2d')
  canvas.width=1080;canvas.height=1620
  // Data URLs also survive direct file:// use, where a bitmap can taint the canvas.
  const icons=await Promise.all(craft.map((s,i)=>load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sample(i).replace('<svg ','<svg width="400" height="400" ')))))
  const paper=p.createLinearGradient(0,0,0,1620)
  paper.addColorStop(0,'#fffae6');paper.addColorStop(1,'#efdbb4');p.fillStyle=paper;p.fillRect(0,0,1080,1620)
  p.strokeStyle='#ad7944';p.lineWidth=3;p.strokeRect(40,40,1000,1540);p.lineWidth=1;p.strokeRect(51,51,978,1518)
  function line(text,y,size,color='#28453e',font='Song'){
    p.fillStyle=color;p.textAlign='center';p.font=size+'px '+font+',serif';p.fillText(text,540,y)
  }
  line('北 京 理 工 大 学 理 韵 文 化 协 会',155,36)
  line('冬至雅集',355,171,'#912517','Brush')
  line('剪 彩 佩 香　·　暖 冬 迎 至',451,42,'#845124')
  p.fillStyle='#fff2cf';p.beginPath();p.arc(540,675,181,0,Math.PI*2);p.fill()
  if(art.dragon){
    const h=532*art.dragon.height/art.dragon.width
    p.drawImage(art.dragon,274,670-h/2,532,h)
  }
  line('剪 纸　·　鱼 灯　·　香 囊',942,36,'#915f30')
  icons.forEach((im,i)=>{
    const x=220+320*i
    p.drawImage(im,x-103,997,206,206)
    p.fillStyle='#963429';p.font='38px Song,serif';p.fillText((craft[i].choices[picks[i]]||'')+craft[i].name,x,1268)
  })
  line('2026 年 12 月 19 日',1410,48)
  line('文萃楼 J911　·　北京理工大学',1493,34)
  return canvas.toDataURL('image/png')
 }
 $('save').onclick=async()=>{
   if(busy)return
   try{
     $('save').disabled=true
     const url=await card();$('card').src=url;$('download').href=url
     leave(letter,()=>{show(gift);foley.cue('stamp')})
   }catch{$('save').textContent='请截图留存'}
   finally{$('save').disabled=false}
 }
 // Defer secondary images until the opening assets have been requested.
 window.addEventListener('load',()=>craft.forEach(s=>{const im=new Image();im.src=s.image}))
 list()
 return {open,invite,leave,cutout:k=>svg(paper(k))}
})()
