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
  tags:Array.from(scene.querySelectorAll('.tag'),read),work:read($('work')?.firstChild),
  flower:read($('flower')),wings:Object.fromEntries(Array.from(scene.querySelectorAll('.wing'),
   n=>[n.dataset.action.slice(4),read(n.firstChild)]))}
}
function flySheet(old,target,item,kind,reverse=false){
 if(!old||!target||!item)return
 const layer=document.createElement('div'),pic=item.cloneNode(true)
 layer.className='flying '+kind
 layer.setAttribute('aria-hidden','true');layer.inert=true
 if(kind==='flower')pic.removeAttribute('id')
 layer.append(pic);stage.insertBefore(layer,scene)
 const style=(b,opacity,angle=0)=>({left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px',opacity,transform:'rotate('+angle+'deg)'})
 const wing=kind==='wing-image'
 const frames=wing?[style(old,1),{...style(target,1),offset:.78},style(target,0)]:
  [style(old,kind==='flower'?0:1),{...style(old,1),offset:.05},style(target,1,kind==='flower'?76:0),style(target,0,kind==='flower'?76:0)]
 const anim=layer.animate(frames,{easing:'cubic-bezier(.43,.01,.18,1)',duration:wing?1380:1170,direction:reverse?'reverse':'normal',fill:'both'})
 anim.onfinish=()=>layer.remove()
}
function carryLayout(old,fresh){
 if(reduced)return
 const to=takeLayout()
 lastLayout=to
 if(!old)return
 // New keyboard actions must never strand an old sheet in front of the stage.
 stage.querySelectorAll('.flying').forEach(n=>n.remove())
 const size=(x,y,w,h=w)=>({x:(x-w/2)*W/1600,y:(y-h/2)*H/900,w:w*W/1600,h:h*H/900})
 if(old.id===35)cutIndex=old.part
 if(old.id===35||to.id===35){
  const back=to.id===35,other=back?old.id:to.id
  if(other===34||other===36){
   const flower=back?to.flower:old.flower
   const start=other===34?size(895,553,68):size(947,315,68)
   flySheet(start,flower,flower.node,'flower',!back)
   if(back)$('flower').animate([{opacity:0},{opacity:1}],{delay:675,duration:315,fill:'backwards'})
  }
 }
 if(fresh){
  const back=!!to.wings[old.id],wing=old.wings[to.id]||to.wings[old.id]
  if(wing){
   const end=(back?old:to).id===38?size(397,370,492,738):size(800,450,1600,900)
   flySheet(wing,end,wing.node,'wing-image',back)
  }
  if(old.id===40&&to.id===39||to.id===40&&old.id===39){
   const out=old.id===39,display=out?to:old,tile=(out?old:to).wings[36]
   if(tile&&display.work)flySheet(tile,display.work,display.work.node,'wing-image',!out)
  }
 }
 if(old.id===14.5&&to.id===14.5){
  const back=to.card<0,slot=back?to.tags[old.card]:old.tags[to.card],face=back?old.plate:to.plate
  if(slot&&face){
   const cardLayer=slot.node.cloneNode(true)
   cardLayer.classList.add('turning')
   flySheet(slot,face,cardLayer,'fold',back)
   flySheet(slot,face,face.node,'photo',back)
   if(!back)face.node.animate([{opacity:0},{opacity:1}],{duration:250,delay:560,fill:'backwards'})
   else slot.node.animate([{opacity:0},{opacity:1}],{duration:230,delay:710,fill:'backwards'})
  }
 }
}