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
   return '<g class="pouch" stroke="#b9833e" stroke-width="2"><path d="M100 56C63 -6 136 -6 100 56M100 56C30 92 14 18 100 56C187 18 171 92 100 56M100 136V176" fill="none" stroke-width="4"/><path fill="'+fabric+'" d="M91 163H109L115 190H85Z"/><circle cx="100" cy="159" r="8" fill="#d69b40"/><path d="M61 34Q98 42 139 34L126 57 Q194 135 100 150Q6 135 74 57Z" fill="'+fabric+'"/><path stroke="#fbd480" stroke-width="6" d="M68 56H132"/><path fill="none" stroke="#fbd480" d="M77 65Q13 130 100 145Q187 130 123 65"/><g stroke="#ffd98d" fill="none">'+repeat(6,i=>rot(i,6,'<path d="M100 100Q81 83 100 72Q119 83 100 100"/>'))+'</g><circle cx="100" cy="100" r="6" fill="#ffdc8a"/></g>'
 }
 function fishLamp(k){
   const color=['#cb4225','#df8d17','#27756d'][k]
   return '<g fill="'+color+'" stroke="#9a4d25" stroke-width="2.4"><path d="M129 98Q152 56 186 65Q173 84 151 100Q178 113 181 136Q149 137 129 104"/><path d="M57 65Q65 30 110 46L98 66M79 132Q88 155 112 148L98 128"/><path d="M12 98Q65 20 145 99Q71 183 12 98Z"/><path d="M57 65Q78 99 57 135M42 132V158M37 158H47L49 178H35Z" fill="none" stroke="#bd7728" stroke-width="4"/><circle cx="39" cy="91" r="8" fill="#fff4c7"/><circle cx="37" cy="92" r="4" fill="#194343"/><g stroke="#ffe7a0" fill="none" stroke-width="3">'+repeat(5,i=>'<path d="M'+(68+12*i)+' '+(69+i*4)+'q15 '+(31-i*4)+' 0 '+(61-i*8)+'"/>')+'</g></g>'
 }
 const sample=i=>svg([paper,fishLamp,pouch][i](Math.max(0,picks[i])))
 const print=document.createElement('div')
 print.id='print'
 $('story').after(print)
 const study=$('study'),letter=$('letter'),gift=$('keepsake')
 let busy=false,fromLetter=false
 // One transition at a time, including hardware Back and taps on the backdrop.
 async function leave(panel,next){
   if(busy||!panel.open)return
   busy=true
   if(!next)foley.cue('shut')
   panel.classList.add('leaving')
   if(!reduced&&panel.getAnimations){
    const anim=panel.getAnimations().find(a=>a.animationName?.startsWith('shut'))
    if(anim)await anim.finished.catch(()=>{})
   }
   panel.close();panel.classList.remove('leaving');busy=false
   if(next)next()
 }
 function show(panel){
   panel.showModal();panel.scrollTop=0
 }
 function invite(){
   if(busy||letter.open)return
   show(letter);foley.cue('letter')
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
    repeat(9,j=>rot(j,9,'<path d="M99 12Q81 9 97 -9L108 1Z" fill="'+(j%3?'#c54826':'#e49f34')+'" class="scrap"/>')),
    repeat(3,j=>'<path class="aroma" style="animation-delay:'+j*.16+'s" d="M'+(67+j*31)+' 74q-18 -30 3 -43t-7 -45"/>'),
    repeat(6,j=>rot(j,6,'<path class="scrap" fill="#b83b28" d="M98 4q-8 -8 2 -12q10 6 -2 12"/>'))
   ][i]
   return '<svg class="reaction" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#c08032" stroke-width="3">'+shapes+'</g></svg>'
 }
 function display(){
   const s=craft[index],k=picks[index]
   print.innerHTML=''
   print.classList.toggle('preview',k<0)
   $('demo').innerHTML=sample(index)
   $('demo').setAttribute('aria-label',['展开窗花','点亮鱼灯','系好香囊'][index])
   $('demo').insertAdjacentHTML('beforeend',effects(index))
   $('result').textContent=k<0?s.prompt:[
     s.choices[k]+'窗花，收进岁时卡了。',
     s.choices[k]+'灯色，年年有余。',
     '系好一囊'+s.choices[k]+'香。现场香料以实物为准。'
   ][index]
   for(const [i,b] of [...$('choices').children].entries())b.setAttribute('aria-pressed',k===i)
 }
 function open(i,viaLetter=false){
   if(busy||study.open)return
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
   display();show(study);foley.cue('open',i)
 }
 let tried=-Infinity
 function pick(i){
   if(busy||!study.open)return
   if(i===picks[index]&&performance.now()-tried<840)return
   tried=performance.now()
   picks[index]=i
   try{localStorage.setItem(key,JSON.stringify(picks))}catch{}
   list();display();foley.cue(craft[index].sound,i)
 }
 $('choices').onclick=e=>{
   const b=e.target.closest('button')
   if(b)pick(+b.dataset.pick)
 }
 $('demo').onclick=()=>pick(Math.max(picks[index],0))
 $('onward').onclick=()=>leave(study,index===2||fromLetter?invite:()=>open(index+1))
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
 return {open,invite,cutout:k=>svg(paper(k))}
})()