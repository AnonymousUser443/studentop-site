import {drawing,reset,update} from './draw.js'
const $ = id => document.getElementById(id)
let step = 0, busy = false, audio, sound = false
const pictures = []
const pages = ['write','review','done']
const hosts = ['brush','post','peek-stars']
const lines = ['画笔交给你啦！','要寄出啦！','收到啦，谢谢你！']
const labels = ['预览灵感信','寄给知野','再寄一封']
function chime(notes) {
  if (!sound) return
  notes.forEach((hz,i)=>{
    const oscillator = audio.createOscillator(), gain = audio.createGain()
    const t = audio.currentTime + i*.085
    oscillator.frequency.value = hz
    gain.gain.setValueAtTime(.075,t)
    gain.gain.exponentialRampToValueAtTime(.001,t+.22)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(t)
    oscillator.stop(t+.24)
  })
}
$('sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  sound = !sound
  $('sound').setAttribute('aria-pressed',sound)
  $('waves').setAttribute('d',sound?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m0-5-5 5')
  chime([523,784])
}
$('help').onclick = () => document.querySelector('dialog').showModal()
function status(message='') { $('status').textContent = message }
function burst(el,count){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box=el.getBoundingClientRect()
  for(let i=0;i<count;i++){
    const star=document.createElement('span')
    star.textContent=i%2?'✦':'❀'
    star.setAttribute('aria-hidden','true')
    star.className='petal'
    const angle=2*Math.PI*i/count
    const distance=box.height*(.55+.4*Math.random())
    star.style.left=box.left+box.width/2+'px'
    star.style.top=box.top+box.height/2+'px'
    document.body.append(star)
    const motion=star.animate([
      {transform:'scale(.4)',opacity:0},
      {opacity:1,offset:.35},
      {transform:'translate('+distance*Math.sin(angle)+'px,'+distance*Math.cos(angle)+'px) rotate(120deg)',opacity:0}
    ],{duration:600+Math.random()*300,easing:'ease-out'})
    motion.onfinish=()=>star.remove()
  }
}
function show(n) {
  step = n
  pages.forEach((id,i)=>$(id).hidden = n!==i)
  $('counter').textContent = n===2?'已完成':['01 / 02　自由创作','02 / 02　确认寄出'][n]
  Array.from($('steps').children).forEach((bar,i)=>bar.classList.toggle('on',i<=n))
  $('host').src = 'art/'+hosts[n]+'.webp'
  $('host').alt = '知野'
  $('speech').textContent = lines[n]
  $('back').hidden = n!==1
  $('next').firstElementChild.textContent = labels[n]
  status()
  if (n===1) {
    $('sketch').hidden=!drawing()
    if(drawing()) $('sketch').src=drawing().toDataURL()
    $('bodyText').textContent = $('idea').value.trim()
    $('photos').replaceChildren(...pictures.map(p=>preview(p.url)))
  }
  if(n===2) {
    chime([523,659,784,1047])
    requestAnimationFrame(()=>burst(document.querySelector('.seal'),22))
  }
  else chime([523,659])
}
function flip(n) {
  show(n)
  $(pages[n]).querySelector('h2').focus({preventScroll:true})
  window.scrollTo(0,0)
}

let greeting=0
function react(art,line){
  $('host').src='art/'+art+'.webp'
  $('speech').textContent=line
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('hello').animate([{transform:'rotate(-4deg) scale(.96)'},{transform:'rotate(3deg) scale(1.05)'},{transform:'none'}],{duration:430})
}
$('hello').onclick=()=>{
  const reactions=[['peek-magnifier','我来悄悄看一眼～'],['peek-stars','哇，灵感来了！'],['brush','画笔交给你啦！']]
  react(...reactions[greeting++%3])
  burst($('hello'),9)
  chime([587,784])
}
$('pad').addEventListener('paint',()=>{
  status()
  if(!drawing()) react('brush',lines[0])
  else if($('speech').textContent!=='我在看，接着画～') react('peek-magnifier','我在看，接着画～')
})
$('idea').onfocus=()=>react('developer','你说，我记！')
$('idea').oninput = () => {
  $('count').textContent = $('idea').value.length+' / 500'
  status()
}
function preview(url) {
  const img = new Image()
  img.src = url
  img.alt = '参考图'
  return img
}
function drawImages(){
  $('images').replaceChildren(...pictures.map(({url},i)=>{
    const b = document.createElement('button')
    b.type='button'
    b.setAttribute('aria-label','移除参考图 '+(i+1))
    b.append(preview(url))
    b.onclick=()=>{
      URL.revokeObjectURL(url)
      pictures.splice(i,1)
      drawImages()
      status()
    }
    return b
  }))
  $('add').hidden = pictures.length>=3
}
async function convert(file) {
  if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type) || file.size>12*1024**2)
    throw Error('请选择 12 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。')
  const image = await createImageBitmap(file).catch(()=>{throw Error('图片无法读取，请换一张。')})
  const scale=Math.min(1,1440/Math.max(image.width,image.height))
  const canvas=document.createElement('canvas')
  const width=canvas.width=Math.max(1,Math.round(image.width*scale))
  const height=canvas.height=Math.max(1,Math.round(image.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0,width,height)
  image.close()
  return encode(canvas)
}
async function encode(canvas){
  const {width,height}=canvas, ctx=canvas.getContext("2d")
  const pixels=new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer)
  const worker = new Worker(new URL('./encode.js',import.meta.url),{type:'module'})
  try {
    const bytes = await new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=()=>reject(Error('AVIF 转换失败，请重试或仅提交文字。'))
      worker.postMessage({pixels,width,height},[pixels.buffer])
    })
    if(!bytes?.length || bytes.length>2*1024**2) throw Error('转换结果异常或超过 2 MB，请裁小图片。')
    return new Blob([bytes],{type:'image/avif'})
  } finally { worker.terminate() }
}
function lock(on){
  busy=on
  $("form").setAttribute("aria-busy",on)
  for(const el of $('form').elements) el.disabled=on
  if(!on) update()
}
async function add(files){
  if(busy || step!==0 || !files.length) return
  if(pictures.length+files.length>3) return status('每封信最多放 3 张参考图。')
  lock(true)
  try{
    for(const file of files){
      status('正在本机转换第 '+(pictures.length+1)+' 张图片…')
      const blob=await convert(file)
      pictures.push({blob,url:URL.createObjectURL(blob)})
      drawImages()
    }
    react('peek-stars','参考图收到啦！')
    status('转换完成，寄出时只上传 AVIF。')
  }catch(e){status(e.message)}
  finally{lock(false)}
}
$('add').onclick=()=>$('file').click()
$('file').onchange=e=>{add([...e.target.files]);e.target.value=''}
document.onpaste=e=>{if(step===0 && e.clipboardData.files.length){e.preventDefault();add([...e.clipboardData.files])}}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('back').onclick=()=>flip(step-1)
function asData(blob){
  return new Promise((resolve,reject)=>{
    const r=new FileReader()
    r.onload=()=>resolve(r.result.split(',')[1])
    r.onerror=reject
    r.readAsDataURL(blob)
  })
}
let lastBody, key
$('form').onsubmit=async e=>{
  e.preventDefault()
  if(busy) return
  if(step===2){
    $('form').reset()
    $('idea').oninput()
    pictures.splice(0).forEach(p=>URL.revokeObjectURL(p.url))
    drawImages()
    reset()
    $("photos").replaceChildren()
    $("sketch").removeAttribute("src")
    lastBody=null
    return flip(0)
  }
  if(step===0){
    if(!$('idea').value.trim() && !pictures.length && !drawing()) return status('画一笔、写一句或贴张图，就可以寄啦。')
    return flip(1)
  }
  lock(true)
  status(drawing()?'正在本机把涂鸦转成 AVIF…':'正在寄出…')
  try{
    const sketch=drawing()?await asData(await encode(drawing())):null
    status('正在寄出…')
    const body=JSON.stringify({sketch,idea:$('idea').value.trim(),name:$('name').value.trim(),images:await Promise.all(pictures.map(p=>asData(p.blob)))})
    if(body!==lastBody) key=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    lastBody=body
    const r=await fetch('./api/ideas',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body,signal:AbortSignal.timeout(45000)})
    if(!r.ok) throw Error()
    const {id}=await r.json()
    $('receipt').textContent='灵感信 #'+String(id).padStart(4,'0')+' 已收录，谢谢你的灵感！'
    flip(2)
  }catch{status('寄送失败，内容还在。请检查网络后重试。')}
  finally{lock(false)}
}
show(0)
