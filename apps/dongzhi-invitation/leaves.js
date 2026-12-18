// The three album leaves and invitation each have their own cast. Keep the
// opaque poster in the DOM for assistive text and during a slow first decode.
const leaves=(()=>{
 const urls=[
  ['assets/spring-window.webp','assets/paper-keeper.webp','assets/paper-keeper-rest.webp','assets/paper-companion.webp','assets/paper-companion-rest.webp'],
  ['assets/craft-table.webp','assets/paper-carp.webp'],
  ['assets/fragrant-hills.webp','assets/raised-sleeve.webp','assets/pouch-keeper.webp','assets/pouch-companion.webp'],
  ['assets/letter-peaks.webp','assets/messenger.webp','assets/messenger-rest.webp']
 ]
 const requests=[],plates=[],active=new Map()
 const read=async src=>{const im=new Image();im.src=src;await im.decode();return im}
 function prepare(i){
  if(!requests[i])requests[i]=Promise.all(urls[i].map(read)).then(([back,a,b,d,e])=>{
   if(i===0){
    puppet.bind(7,a,{lids:b,rect:[1777,885,1054,286,260,176],eyes:[1124,405,35,32,1227,352,54,44]})
    puppet.bind(8,d,{lids:e,rect:[1353,1163,852,270,388,258],eyes:[981,435,109,88,1158,359,56,60]})
   }else if(i===1)puppet.bind(5,a)
   else if(i===2){atelier.pouch(a,b);puppet.bind(10,d)}
   else puppet.bind(6,a,{lids:b,rect:[1570,1002,404,426,460,224],eyes:[506,524,83,74,764,547,101,74]})
   plates[i]=back
   return back
  }).catch(err=>{requests[i]=null;throw err})
  return requests[i]
 }
 function warm(list){
  for(const i of list)prepare(i).catch(()=>{})
 }
 const petal=new Path2D('M0 0C-14 -6 -9 -21 -2 -16L0 -14L3 -16C12 -18 12 -6 0 0')
 const mote=new Path2D('M0 -13Q1 -1 9 0Q1 1 0 13Q-1 1 -9 0Q-1 -1 0 -13')
 const cut=new Path2D('M-2 -9L13 -6L-6 9Q1 1 -2 -9Z')
 function glow(g,x,y,r,strength,tint='#ffb939'){
  if(strength<.005)return
  g.save();g.globalCompositeOperation='screen';g.globalAlpha*=clamp(strength)
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,tint);grad.addColorStop(.44,tint+'82');grad.addColorStop(1,tint+'00')
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function star(g,x,y,r,angle,alpha){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r)
  g.globalAlpha*=clamp(alpha);g.fillStyle='#fffbe4';g.fill(mote);g.restore()
 }
 function flower(g,x,y,k,a,tint,n=5){
  g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);g.fillStyle=tint
  g.strokeStyle='#fff0be';g.lineWidth=.76
  for(let i=0;i<n;i++){g.rotate(tau/n);g.fill(petal);g.stroke(petal)}
  g.beginPath();g.arc(0,0,3.7,0,tau);g.fillStyle='#fff7c6';g.fill();g.restore()
 }
 function flourish(g,t,i,x,y,h,k,clear){
  if(h<0||h>=2.4)return
  const tint=['#be3619','#de9422','#455f40'][k]
  const point=v=>{
   const r=27+173*v,angle=5.13*v-1.3
   if(i===0)return [x+r*cos(angle),y+r*.87*sin(angle)]
   if(i===1)return [x-183+492*v,y-117*sin(v*PI)+28*sin(v*9)]
   if(i===2)return [x+54*sin(v*9)-36*v,y-206*v]
   return [x-14+115*v+55*sin(v*6),y-303*v]
  }
  g.save();g.lineCap='round'
  const head=1.6*smooth(.036,1.44,h)
  for(let j=0;j<2;j++){
   const thread=new Path2D()
   const top=min(1,head),bottom=max(0,head-.46)
   if(bottom>top)continue
   for(let n=0;n<=28;n++){
    const v=mix(bottom,top,n/28),[a,b]=point(v)
    thread.lineTo(a+j*9*sin(v*8),b+j*7*cos(v*7))
   }
   g.globalAlpha=sin(PI*head/1.6)*.88
   g.strokeStyle=j?'#fffadc':'#d98824';g.lineWidth=j?2:1.9;g.stroke(thread)
   if(head<1)star(g,...point(head),1.32,.14,.91)
  }
  g.restore()
  for(let j=0;j<25;j++){
   const f=flakes[j+27],v=range(.29*f.y,1.11+.95*f.d,h)
   if(v<=0||v>=1)continue
   const a=5.63*f.x-1.27,r=37+out(0,1,v)*(53+139*f.d)
   const px=x+r*cos(a)+(i===1?64*v:0),py=y+r*sin(a)*.83-103*v+(i===0?96:28)*v*v
   g.save();g.globalAlpha=.96*sin(v*PI)*clear(px,py)
   if(j%3===0)star(g,px,py,.43+f.d,v*.84,1)
   else if(i===0){
    g.translate(px,py);g.rotate(a+5*v);g.scale(cos(v*8+a),1)
    g.fillStyle=j%3===2?'#de6618':'#ba2616';g.fill(cut)
   }else if(i===2||i===3){
    flower(g,px,py,.24+.34*f.y,v*5+f.p,i===3?'#dd5931':[tint,'#ffac22','#d48116'][j%3],i===2?4:5)
   }else{
    g.translate(px,py);g.rotate(f.p+v*7);g.scale(.42,.61)
    g.fillStyle=k===2?'#79b99b':'#ffce60';g.fill(petal)
   }
   g.restore()
  }
 }
 function paint(view,now){
  const {canvas,ctx:g,i,poster,tall,start}=view
  const w=tall?456:1024,h=tall?546:510
  const t=now/1000,a=t-start,dt=min(.068,max(0,t-view.at)),event=t-view.hit
  view.at=t
  const gx=view.focus
  for(let j=0;j<2;j++)gx[j]+=(view.target[j]*(1-smooth(.56,2.6,t-view.look))-gx[j])*(1-exp(-5.7*dt))
  const choice=max(0,view.choice)
  view.color+=(choice-view.color)*(1-exp(-6.5*dt))
  const pulse=q=>smooth(0,.13,q)*(bell(q,.39,.236)-.22*bell(q,.87,.234))
  const enter=1-out(.05,1.57,a),tap=pulse(event)+.41*pulse(a-.35)
  const late=pulse(event-.17)+.46*pulse(a-.52)
  const dx=4*sin(t*.58)+gx[0]*7,dy=3*cos(t*.53)+gx[1]*4
  const layers=[],options=[0,range(0,1.02,event),0,late]
  const background=plates[i]
  let x,y
  const faces=[]
  const clear=(px,py)=>{
   let alpha=1
   for(const [cx,cy,rx,ry] of faces)alpha*=smooth(.65,1.35,((px-cx)/rx)**2+((py-cy)/ry)**2)
   return alpha
  }
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  g.save()
  const zoom=1.025+.057*enter+.01*sin(t*.43)
  g.translate(w*.5+dx*.4,h*.5+dy*.4);g.scale(zoom,zoom);g.translate(-w*.5,-h*.5)
  if(i===1){
   if(tall)g.drawImage(background,-556,0,1024,576)
   else g.drawImage(background,-465,-42,1502,845)
  }else if(tall)g.drawImage(background,i===0?-578:-152,-4,1114,556)
  else g.drawImage(background,0,0,w,h)
  if(i===3){
   // The sun is separate from the restored mountains. Leave its gold leaf
   // and the distant lanterns visible through the dragon's moving whiskers.
   const cx=353-9*gx[0],cy=136+51*enter+6*sin(.7*t),r=167
   g.save();g.translate(cx,cy)
   const sun=g.createRadialGradient(-53,-41,12,0,0,r)
   sun.addColorStop(0,'#ffda7e');sun.addColorStop(.91,'#f5ae47');sun.addColorStop(1,'#ffc25d')
   g.globalAlpha=.85;g.fillStyle=sun;g.beginPath();g.arc(0,0,r,0,tau);g.fill()
   g.strokeStyle='#fff3bb';g.lineWidth=1.6;g.stroke()
   g.beginPath();g.arc(0,0,r+7,0,tau);g.stroke()
   for(let j=0;j<62;j++){
    const f=flakes[j],s=pow(f.y,.5)*r
    g.fillStyle='#fff2ae';g.fillRect(cos(f.p)*s,sin(f.p)*s,1.4+f.d*5,1.22)
   }
   g.restore()
  }
  g.restore()
  if(i===0){
   // Give the upright scroll a portrait composition. A mechanical centre
   // crop of the landscape would put the dragon on top of the paper cut.
   const host=tall?[-280+dx+20*enter,96+dy,917,457]:[9+dx+30*enter,8+dy,1021,511]
   const dragon=[24-52*enter,163,384,330]
   x=host[0]+host[2]*.476-7*tap;y=host[1]+host[3]*.62-23*tap
   faces.push([host[0]+host[2]*.666,host[1]+host[3]*.44,95,73])
   if(!tall){
    atelier.shadow(g,dragon[0]+dragon[2]*.53,dragon[1]+dragon[3]*.955,dragon[2]*.37,.51)
    faces.push([dragon[0]+298,dragon[1]+128,64,46])
   }
   glow(g,x,y,148,.38+.22*tap)
   layers.push([7,...host])
   if(!tall)layers.push([8,...dragon])
  }else if(i===1){
   x=(tall?139:395)+9*sin(t*.98)+dx
   y=(tall?261:222)+11*cos(t*1.43)+dy-48*tap+37*enter
   const width=tall?441:725
   atelier.shadow(g,x+width*.11,tall?385:332,width*.469,.86-.36*tap)
   glow(g,x+width*.13,y+21,width*.44,.32+.28*tap)
   const angle=.038*sin(t*1.87)+.141*tap+(tall?-.189:0)
   if(!view.lent)layers.push(atelier.carp(x,y,width,angle))
   view.angle=angle
   options[0]=.63;options[1]=view.choice<0?.13:.79+.22*tap;options[2]=view.color
  }else if(i===2){
   const host=tall?[-112+dx-22*enter,31+dy,632,526]:[-1+dx-52*enter,6+dy,624,520]
   const dragon=[481+58*enter-30*late,147+7*late,517,345]
   x=host[0]+host[2]*.683;y=host[1]+host[3]*.491-15*tap
   faces.push([host[0]+host[2]*.52,host[1]+host[3]*.354,99,72])
   if(!tall){
    atelier.shadow(g,dragon[0]+dragon[2]*.49,dragon[1]+dragon[3]*.947,dragon[2]*.37,.55)
    faces.push([dragon[0]+96,dragon[1]+98,64,49])
   }
   glow(g,x,y,137,.21+.22*tap)
   layers.push([9,...host])
   layers.push([12,...host])
   if(!tall)layers.push([10,...dragon])
  }else{
   const width=661+23*tap-136*enter
   const left=190+dx*1.8+174*enter-23*tap,top=32+dy+14*sin(t*1.69)-77*enter-18*tap
   // The seal sits 78% down the painted height. Follow the rotation of
   // the envelope about the same pivot as the paired paws.
   const tilt=-.015+.038*sin(t*1.23)-.174*enter+.057*tap,height=width*1002/1570
   x=left+width*(.45-.087*cos(tilt))-height*.196*sin(tilt)
   y=top+height*(.59+.196*cos(tilt))-.087*width*sin(tilt)
   faces.push([left+width*.41,top+width*.346,112,47])
   glow(g,x,y,182,.32+.33*tap)
   layers.push([6,left,top,width,height,tilt,.45,.59])
  }
  if(tall){
   view.mark=[x/w,y/h,[166,441,179][i]/w,view.angle||0]
   if(i!==1)options[0]=view.lent||0
  }
  if(layers.length)puppet.project(t,layers,tap,gx,w,h,g,options)
  if(i===2&&!tall){
   // The little jar sits in front of the robe. Restore just its silhouette.
   g.save()
   g.clip(new Path2D('M0 470L21 468Q-7 404 48 385L60 382Q48 371 70 367L81 373Q105 374 100 385Q160 405 124 469L148 471L153 512L0 512Z'))
   g.drawImage(background,0,0,1024,510);g.restore()
  }
  if(i===1||i===3)glow(g,x,y,i===1?131:57,.18+.12*sin(t*2.13)+.42*tap)
  if(i===3)star(g,x,y,1+1.4*tap,.257,.53+.37*sin(t*2.78))
  if(i===2)for(let j=0;j<3;j++){
    const v=(t*.265+j/3)%1
    const px=x+29*sin(v*5.4+j*2)+34*v,py=y-v*145
    g.save();g.globalAlpha=.75*sin(v*PI);g.beginPath();g.moveTo(px,py)
    g.bezierCurveTo(px-35,py-29,px+21,py-43,px+11,py-67)
    g.strokeStyle='#fff5cc';g.lineWidth=2.5;g.stroke();g.restore()
  }
  for(let j=0;j<(tall?11:21);j++){
   const f=flakes[55+j],v=(f.y+t*(.089+.074*f.d))%1
   const px=f.x*w+sin(v*6+t*.69+j)*31,py=(i===1||i===3?1-v:v)*h
   g.save();g.globalAlpha=clear(px,py)*sin(PI*v)
   if(i===2&&j%3===0)flower(g,px,py,.36+f.d*.28,t*.9+j,'#eaa53a',4)
   else if(i===0&&j%4===1){
    g.save();g.translate(px,py);g.rotate(t*1.7+f.p);g.scale(cos(4*v+t+j),.86)
    g.fillStyle='#c63919';g.fill(cut);g.restore()
   }else star(g,px,py,.21+.45*f.y,t*.5+f.p,.9)
   g.restore()
  }
  if(event<2.4)flourish(g,t,i,x,y,event,choice,clear)
  if(!canvas.isConnected&&poster.isConnected)poster.after(canvas)
 }
 let frame=0
 function loop(now){
  frame=0
  if(document.hidden)return
  for(const [poster,view] of active){
   if(!poster.isConnected||(!view.tall&&!poster.closest('dialog')?.open)){
    close(poster);continue
   }
   if(!plates[view.i]||!puppet.ready||now-view.last<(view.tall?40:23))continue
   paint(view,now);view.last=now
  }
  if(active.size)frame=requestAnimationFrame(loop)
 }
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&!frame&&active.size)frame=requestAnimationFrame(loop)
 })
 function close(poster){
  const view=active.get(poster)
  if(!view)return
  view.controller.abort();view.canvas.remove();active.delete(poster)
 }
 function respond(poster,k){
  const view=active.get(poster)
  if(!view)return false
  if(k!=null)view.choice=k
  const now=performance.now()/1000
  if(now-view.hit<1.02)return false
  view.hit=now;return true
 }
 function display(poster,i,choice=-1,tall=false){
  close(poster)
  if(reduced||!puppet.ready)return
  const canvas=document.createElement('canvas')
  canvas.className='bound-print'
  canvas.width=tall?456:min(1260,max(720,Math.round(460*devicePixelRatio)))
  canvas.height=tall?546:Math.round(canvas.width*510/1024)
  const ctx=canvas.getContext('2d',{alpha:false})
  const start=performance.now()/1000
  const controller=new AbortController(),{signal}=controller
  const view={canvas,ctx,poster,i,choice,tall,start,at:start,last:-100,controller,
    focus:[0,0],target:[0,0],look:-100,hit:-100,color:max(0,choice)}
  active.set(poster,view)
  function follow(event){
   const b=canvas.getBoundingClientRect()
   if(!b.width||!b.height)return
   view.target=[(event.clientX-b.left)/b.width*2-1,(event.clientY-b.top)/b.height*2-1]
   view.look=performance.now()/1000
  }
  canvas.addEventListener('pointermove',follow,{signal,passive:true})
  canvas.addEventListener('pointerdown',follow,{signal,passive:true})
  if(!tall){
   const cue=['paper','fish','pouch','letter'][i]
   canvas.tabIndex=0;canvas.setAttribute('role','button')
   canvas.setAttribute('aria-label',['让知野举起窗花','让纸鱼游起来','轻晃香囊','让知言递来请柬'][i])
   const touch=()=>{if(respond(poster))foley.cue(cue,max(0,view.choice))}
   canvas.addEventListener('click',touch,{signal})
   canvas.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)touch()}
   },{signal})
  }else{
   canvas.setAttribute('aria-hidden','true')
   canvas.addEventListener('pointerenter',()=>respond(poster),{signal})
  }
  function show(){
   if(active.get(poster)!==view||!poster.isConnected)return
   paint(view,performance.now())
   if(!frame)frame=requestAnimationFrame(loop)
  }
  if(plates[i])show()
  else prepare(i).then(show).catch(err=>{
   close(poster);console.warn('Using the printed illustration.',err.message)
  })
 }
 // Hold the mount in the scroll while its object travels over the frame.
 function lend(poster,lent){
  const view=active.get(poster)
  if(!view?.tall)return
  view.lent=lent
  if(plates[view.i]&&poster.isConnected)paint(view,performance.now())
  return view
 }
 return {prepare,warm,ready:i=>!!plates[i],get table(){return plates[1]||art.workshop},display,respond,close,lend}
})()
