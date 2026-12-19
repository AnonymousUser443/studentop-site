// Project real illustrations, bookmarks and the chosen paper cut between
// their layout boxes. Keep them outside the copy that gets re-typeset.
let lastLayout,cutIndex=0
function takeLayout(){
 if(reduced)return
 const stageBox=stage.getBoundingClientRect()
 const read=node=>{
  if(!node)return null
  const b=node.getBoundingClientRect()
  return {node,x:b.left-stageBox.left,y:b.top-stageBox.top,w:b.width,h:b.height}
 }
 return {id:current().id,card,part,plate:read(scene.querySelector('.plate')),
  tags:Array.from(scene.querySelectorAll('.tag'),read),
  flower:read(scene.querySelector('#flower')),wings:Object.fromEntries(Array.from(scene.querySelectorAll('.wing'),
   n=>[n.dataset.action.slice(4),read(n.firstChild)]))}
}
function flySheet(old,target,item,kind,reverse=false){
 if(!old||!target||!item)return
 const layer=document.createElement('div')
 const pic=item.cloneNode(true)
 layer.className='flying '+kind
 layer.setAttribute('aria-hidden','true');layer.inert=true
 if(kind==='flower'){
  pic.removeAttribute('id');pic.querySelector('.old-cut')?.remove()
 }
 layer.append(pic);stage.insertBefore(layer,scene)
 const style=(b,opacity,angle=0)=>({left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px',opacity,transform:'rotate('+angle+'deg)'})
 const wing=kind==='wing-image'
 const frames=wing?[style(old,1),{...style(target,.91),offset:.7},style(target,0)]:
  [style(old,0,-56),{...style(old,1,-52),offset:.05},{...style(target,1,0),offset:.86},style(target,reverse?1:0)]
 const anim=layer.animate(frames,{easing:'cubic-bezier(.43,.01,.18,1)',duration:wing?1380:1170,direction:reverse?'reverse':'normal',fill:'both'})
 anim.onfinish=()=>layer.remove()
}
// A small travelling wave follows the selected cord across its neighbours.
function retractShelf(picked){
 const shelf=document.createElement('div')
 shelf.className='departing cards shelf'
 shelf.inert=true;shelf.setAttribute('aria-hidden','true')
 shelf.append(...scene.children)
 stage.insertBefore(shelf,scene)
 const tags=shelf.querySelectorAll('.tag')
 tags.forEach((tag,i)=>{
  if(i===picked){tag.style.visibility='hidden';return}
  const distance=i-picked
  tag.animate([{opacity:1,transform:'none'},
   {opacity:.94,offset:.21,transform:'translateY(.48cqw) rotate('+(-distance*.55)+'deg)'},
   {opacity:0,transform:'translateY(-8.8cqw) rotate('+(distance*1.53)+'deg) scale(.84)'}],
   {delay:Math.abs(distance)*21,duration:384,easing:'cubic-bezier(.43,0,.62,.68)',fill:'both'})
 })
 for(const el of shelf.querySelectorAll('.kicker,h2,p,.corner')){
  el.animate([{opacity:1},{opacity:0,transform:'translateY(-1.23cqw)'}],{duration:211,fill:'forwards'})
 }
 shelf.animate([{opacity:1},{opacity:0}],{delay:421,duration:142}).onfinish=()=>shelf.remove()
}
// One double-sided object. Change the mounting from a narrow slip to a framed
// photograph while it is edge-on, then play the identical path backwards.
function turnBookmark(slot,face,back){
 if(!slot.h||!face.h)return
 const layer=document.createElement('div'),slip=slot.node.cloneNode(true),photo=face.node.cloneNode()
 slip.style.removeProperty('visibility')
 layer.className='turning-slip'
 layer.setAttribute('aria-hidden','true');layer.inert=true
 layer.append(slip,photo);stage.append(layer)
 const beat=back?982:1110
 const options={duration:beat,direction:back?'reverse':'normal',fill:'both'}
 const move=(b,angle,top,roll,offset,easing)=>({
  offset,left:(b.x+b.w*.5)+'px',top:(b.y+b.h*.5-top)+'px',
  transform:'perspective(98cqw) rotateZ('+roll+'deg) rotateY('+angle+'deg)',easing
 })
 const mid={x:mix(slot.x+slot.w*.5,face.x+face.w*.5,.56),y:mix(slot.y+slot.h*.5,face.y+face.h*.5,.61),w:0,h:0}
 for(const [child,box] of [[slip,slot],[photo,face]]){
  child.style.width=box.w+'px';child.style.height=box.h+'px'
  child.style.left=-box.w/2+'px';child.style.top=-box.h/2+'px'
 }
 // Cross 90 degrees at speed. A deceleration there holds a blank sliver.
 const anim=layer.animate([move(slot,0,0,0,0,'cubic-bezier(.42,.02,.64,.44)'),
   move(mid,-90,.081*H,-6,.46,'cubic-bezier(.23,.36,.44,1)'),
   move(face,-184,.006*H,1.1,.83,'ease-in-out'),move(face,-180,0,0,1,'linear')],options)
 festivalLight.unthread(slot,face,beat,back)
 const endpoint=back?slot.node:face.node
 endpoint.animate([{opacity:0},{opacity:1}],{delay:beat-95,duration:95,fill:'backwards'})
 anim.onfinish=()=>layer.remove()
}
function carryLayout(old,fresh){
 if(reduced)return
 const to=takeLayout()
 lastLayout=to
 if(!old)return
 // New keyboard actions must never strand an old sheet in front of the stage.
 stage.querySelectorAll('.flying,.turning-slip').forEach(n=>n.remove())
 const size=(x,y,w,h=w)=>({x:(x-w/2)*W/1600,y:(y-h/2)*H/900,w:w*W/1600,h:h*H/900})
 if(old.id===35)cutIndex=old.part
 if(old.id===35||to.id===35){
  const back=to.id===35,other=back?old.id:to.id
  if(other===34||other===36){
   const flower=back?to.flower:old.flower
   const start=other===34?size(895,553,68):size(947,315,68)
   if(flower)flySheet(start,flower,flower.node,'flower',!back)
   if(back)$('flower').animate([{opacity:0},{opacity:1}],{delay:675,duration:315,fill:'backwards'})
  }
 }
 if(fresh){
  const back=!!to.wings[old.id],wing=old.wings[to.id]||to.wings[old.id]
  if(old.id===39||to.id===39){
   const returning=to.id===39
   craftFlight.begin(returning?to:old,returning?old:to,returning)
  }
  else if(wing)flySheet(wing,size(800,450,1600,900),wing.node,'wing-image',back)
 }
 if(old.id===14.5&&to.id===14.5){
  const back=to.card<0,slot=back?to.tags[old.card]:old.tags[to.card],face=back?old.plate:to.plate
  if(slot&&face)turnBookmark(slot,face,back)
 }
}

// Carry only the object through the frame of the scroll. The actor keeps
// moving behind it. Coordinates stay in stage units until the final draw.
const craftFlight=(()=>{
 const props=new Map()
 const layer=document.createElement('div'),glass=document.createElement('canvas')
 layer.className='flying craft';layer.inert=true;layer.setAttribute('aria-hidden','true')
 const g=glass.getContext('2d')
 let returning,sceneId
 function clear(){
  if(!props.size)return
  for(const {poster,original} of props.values()){
   if(poster.isConnected)leaves.lend(poster,false)
   if(original)original.style.visibility=''
  }
  props.clear();layer.replaceChildren();layer.remove()
 }
 function begin(shelf,page,back){
  const id=page.id
  if(![35,36,38,40].includes(id))return
  returning=back;sceneId=id
  for(const key of id===38?[38,36]:[id===40?36:id]){
   const slot=shelf.wings[key]
   if(!slot)continue
   const poster=slot.node,view=leaves.lend(poster,key===36||back?1:0)
   if(!view?.mark){leaves.lend(poster,false);continue}
   if(back)poster.closest('.wing').classList.add('landing')
   const prop={poster,view,slot}
   if(key===35&&page.flower){
    const original=page.flower.node
    prop.original=original
    const print=original.cloneNode(true)
    print.removeAttribute('id');print.classList.add('flower')
    print.querySelector('.old-cut')?.remove()
    original.style.visibility='hidden'
    prop.print=print;layer.append(print)
   }
   props.set(key,prop)
  }
  if(!props.size)return
  glass.width=world.width;glass.height=world.height
  layer.prepend(glass);stage.insertBefore(layer,$('nav'))
 }
 function placement(prop){
  const {view,slot}=prop
  const [u,v,w,angle]=view.mark
  let bounds=slot
  if(returning&&view.canvas.isConnected){
   const b=view.canvas.getBoundingClientRect(),s=stage.getBoundingClientRect()
   bounds={x:b.x-s.x,y:b.y-s.y,w:b.width,h:b.height}
  }
  return [(bounds.x+bounds.w*u)*1600/W,(bounds.y+bounds.h*v)*900/H,bounds.w*w*1600/W,angle]
 }
 function paint(t,age,clock){
  if(!props.size)return
  g.setTransform(glass.width/1600,0,0,glass.height/900,0,0)
  g.clearRect(0,0,1600,900)
  for(const [id,prop] of props){
   const [x0,y0,w0,rot]=placement(prop)
   // When two objects trade places, send the fish under the tassel.
   const escort=id===36&&sceneId!==36
   const delay=escort?.078:id===35&&!returning?.083:0
   const p=smooth(delay,1.36+delay,age),q=returning?1-p:p
   if(id!==36)prop.view.lent=smooth(.003,.053,q)
   const arc=sin(PI*q)
   let x1,y1,w1,angle=0,end,air,turn,light
   if(id===35){
    x1=1120;y1=425;w1=544
   }else if(id===38){
    const [px,py,r,f]=panorama.hanging(t,clock(38))
    x1=(px-171*sin(r))*1600/750;y1=(py+171*cos(r))*900/422
    w1=234*1600/750;angle=r;end=f
   }else{
    [x1,y1,w1,air,turn,light]=carpPose(sceneId,t)
    angle=.014*sin(t*1.76)+.087*air*cos(t*1.51)+.177*pageant.reaction(t)
   }
   const route=u=>[mix(x0,x1,u)+sin(u*PI)*(id===38?77:escort?-68:34),
    mix(y0,y1,u)+sin(u*PI)*(escort?155:id===38?-127:id===35?-74:-161)]
   const [x,y]=route(q)
   const width=mix(w0,w1,id===35?q*(.73+.27*q):q)*(1+.156*arc)
   festivalLight.followCraft(route,q,returning,id)
   if(id===35&&prop.print){
    const style=prop.print.style
    style.transform='translate('+x*W/1600+'px,'+y*H/900+'px) rotate('+(-33*arc)+'deg) scale('+width/544+') translate(-50%,-50%)'
    style.opacity=smooth(.001,.045,q)
   }else if(id===38){
    g.save()
    g.globalAlpha=smooth(.001,.047,q)
    g.translate(x,y);g.scale(width/234,width/234);g.rotate(angle+.41*arc*cos(q*PI))
    g.translate(0,-171)
    panorama.drawBag(g,end-.38*sin(tau*q)*arc,smooth(.79,1,q))
    g.restore()
   }else if(id===36){
    if(!escort)atelier.shadow(c,x1+69,y1+116,336,smooth(.67,1,q)*.93)
    const bank=turn?smooth(.49,.72,q):0
    const twist=mix(rot,angle,q)+arc*(escort?-.52:.29)*cos(q*PI)
    g.save();g.translate(x,y);g.scale(cos(PI*bank),1);g.translate(-x,-y)
    puppet.project(t,[atelier.carp(x,y,width,twist)],q*pageant.reaction(t),pageant.gaze,1600,900,g,
     [mix(.63,air,q)+arc*.46,mix(.13,light,q),0,arc*.85])
    g.restore()
    if(turn)glow(x,y,108,'#ffd17a',bell(bank,.5,.29)*.86)
   }
  }
 }
 return {begin,paint,clear,carries:key=>props.has(key)}
})()
