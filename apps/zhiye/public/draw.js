const $=id=>document.getElementById(id)
const pad=$('pad'), ctx=pad.getContext('2d',{willReadFrequently:true})
const colors=['#284e45','#ea7864','#eeb33d','#6cac79','#669cd2','#b582be']
let ink=colors[0], erasing=false, pointer=null, last, occupied=false
const past=[], future=[]
function choose(color){
  erasing=!color
  if(color) ink=color
  $('erase').setAttribute('aria-pressed',erasing)
  Array.from($('colors').children).forEach((el,i)=>el.setAttribute('aria-pressed',colors[i]===color))
  $('tip').style.background=erasing?'#fff':ink
}
colors.forEach((color,i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.style.background=color
  button.setAttribute('aria-label',['松墨','珊瑚','琥珀','竹青','湖蓝','藤紫'][i])
  button.onclick=()=>choose(color)
  $('colors').append(button)
})
$('erase').onclick=()=>choose(erasing?ink:null)
$('size').oninput=()=>$('tip').style.width=Math.max(4,$('size').value/2)+'px'
function snapshot(){return ctx.getImageData(0,0,pad.width,pad.height)}
function update(){
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  $('clear').disabled=!occupied
  $('hint').hidden=occupied
}
function check(){
  occupied=new Uint32Array(snapshot().data.buffer).some(pixel=>pixel!==0)
  update()
}
function remember(){
  if(past.length>=16) past.shift()
  past.push(snapshot())
  future.length=0
}
function restore(from,to){
  if(pointer!==null || !from.length) return
  to.push(snapshot())
  ctx.putImageData(from.pop(),0,0)
  check()
}
$('undo').onclick=()=>restore(past,future)
$('redo').onclick=()=>restore(future,past)
$('clear').onclick=()=>{
  if(pointer!==null || !occupied) return
  remember()
  ctx.clearRect(0,0,pad.width,pad.height)
  check()
}
function point(e){
  const r=pad.getBoundingClientRect()
  return [(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]
}
function stroke(e){
  const next=point(e)
  ctx.beginPath()
  ctx.moveTo(...last)
  ctx.lineTo(...next)
  ctx.stroke()
  last=next
}
pad.onpointerdown=e=>{
  if(pointer!==null || e.button!==0 || (erasing&&!occupied)) return
  pointer=e.pointerId
  pad.setPointerCapture(pointer)
  remember()
  last=point(e)
  ctx.globalCompositeOperation=erasing?'destination-out':'source-over'
  ctx.strokeStyle=ctx.fillStyle=ink
  ctx.lineCap='round'
  ctx.lineWidth=Number($('size').value)*(erasing?2:1)
  ctx.beginPath()
  ctx.arc(...last,ctx.lineWidth/2,0,Math.PI*2)
  ctx.fill()
  $('hint').hidden=true
  document.body.classList.add('drawing')
}
pad.onpointermove=e=>{
  if(pointer!==e.pointerId) return
  const events=e.getCoalescedEvents?.()
  if(events?.length) events.forEach(stroke)
  else stroke(e)
}
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
  if(e.pointerId!==pointer) return
  if(e.type==='pointerup') stroke(e)
  pointer=null
  document.body.classList.remove('drawing')
  if(erasing) check()
  else { occupied=true; update() }
  pad.dispatchEvent(new Event('paint'))
}
function zoom(on){
  document.body.classList.toggle('zoom',on)
  $('expand').textContent=on?'完成涂鸦':'放大画布'
  $('expand').setAttribute('aria-pressed',on)
  for(const el of document.querySelectorAll('header,.hero,.progress,footer,#write > :not(#studio)')) el.inert=on
}
$('expand').onclick=()=>zoom(!document.body.classList.contains('zoom'))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('zoom')) zoom(false)
  if($('write').hidden || e.target.matches('textarea,input') || $('form').matches('[aria-busy=true]')) return
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault()
    $(e.shiftKey?'redo':'undo').click()
  }
})
export function reset(){
  past.length=future.length=0
  ctx.clearRect(0,0,pad.width,pad.height)
  occupied=false
  choose(colors[0])
  $('size').oninput()
  update()
}
export function drawing(){
  return occupied?pad:null
}
export {update}
reset()
