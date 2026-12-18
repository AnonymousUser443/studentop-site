// Each burst follows the object that produced it, in the same 1600 x 900 plane.
// Curves have a moving head and a tapered tail. The little flecks drift off the
// trailing edge instead of restarting a circular particle emitter on every click.
const festivalLight=(()=>{
 const gold='#ffcc71',pearl='#fff5c4',jade='#87f1ce',red='#ff8455'
 const petal=new Path2D('M0 0Q-1.3-.9-.35-1.71L0-1.55L.34-1.71Q1.31-.94 0 0')
 let ignited=-100,arrival=-100,ribbon=null
 const age=()=>performance.now()/1000
 function ignite(first){
  if(first)ignited=age()
 }
 function deliver(){
  if(!reduced)arrival=age()
 }
 function reset(){arrival=ignited=-100;ribbon=letter=null}
 function lanternLevel(hit){
  return reduced?1:out(.015,1.05,max(hit,age()-ignited))
 }
 function floret(x,y,k,r,tint,alpha){
  stack(x,y,k,r,alpha)
  for(let i=0;i<5;i++){
   c.rotate(tau/5);ink(petal,tint,'#fff4b7',.075)
  }
  disc(0,0,.32,pearl)
  c.restore()
 }
 function filament(path,head,len,width,tint,alpha,turn=0){
  const start=max(0,head-len),end=min(1,head)
  if(end<=start||alpha<.01)return
  const edge=new Path2D(),wire=new Path2D(),lower=[]
  let last=path(start-.001)
  for(let j=0;j<=34;j++){
   const u=j/34,q=mix(start,end,u),[x,y]=path(q)
   const angle=Math.atan2(y-last[1],x-last[0])
   const w=width*pow(sin(PI*u),.79)*(.64+.36*cos(8*u+turn))
   const dx=w*sin(angle),dy=w*cos(angle)
   edge.lineTo(x+dx,y-dy);wire.lineTo(x+dx,y-dy)
   lower.push([x-dx,y+dy]);last=[x,y]
  }
  for(let j=lower.length-1;j>=0;j--)edge.lineTo(...lower[j])
  stack(0,0,1,0,alpha)
  ink(edge,tint+'66');ink(wire,null,tint,1.65)
  if(head<=1)shine(...last,13+width*1.7,.86)
  c.restore()
 }
 function followCraft(route,q,back,id){
  const alpha=sin(PI*q)
  if(alpha<.001)return
  const path=u=>route(back?1-u:u)
  const k=back?1-q:q
  filament(path,k,.37,10,id===38?red:gold,alpha)
  filament(u=>{const [x,y]=path(u);return [x+12*sin(tau*u),y+14*sin(9*u)]},k,.49,3,pearl,.93*alpha)
  const [x,y]=route(q)
  glow(x,y,172,gold,.39*alpha)
  for(let j=0;j<20;j++){
   const f=flakes[j+id],u=clamp((k-.57*f.x)*1.81)
   if(!u||u===1)continue
   const [a,b]=path(f.x*.57)
   const px=a+98*u*cos(f.p),py=b+u*(79*sin(f.p)-76*u)
   if(j%5===0)floret(px,py,3+4*f.y,u*5,f.d>.5?red:gold,sin(PI*u)*alpha)
   else shine(px,py,4+f.y*12,sin(PI*u)*alpha)
  }
 }
 function unthread(slot,face,beat,back){
  const anchor=(b,v)=>[(b.x+.5*b.w)*1600/W,(b.y+b.h*v)*900/H]
  ribbon={start:age(),duration:beat/1000,back,a:anchor(slot,.105),b:anchor(face,.5)}
 }
 function tagLight(){
  if(!ribbon)return
  const {start,duration,back,a,b}=ribbon,h=(age()-start)/duration
  if(h>=1.34){ribbon=null;return}
  const p=back?1-h:h
  const light=bell(p,.46,.215)
  const route=v=>[mix(a[0],b[0],v)+72*sin(tau*v),mix(a[1],b[1],v)-139*sin(v*PI)]
  const q=smooth(.025,.98,p)
  filament(route,1.78*q,.78,12,gold,.86*sin(PI*q),p*4)
  filament(v=>{const [x,y]=route(v);return [x+21*sin(9*v),y-18*sin(6*v)]},
    1.68*q-.017,.68,4,pearl,sin(PI*q))
  const [x,y]=route(.48)
  glow(x,y,247,gold,light*.76)
  shine(x,y,58,light)
  for(let j=0;j<34;j++){
   const f=flakes[j+44],u=range(.1+.34*f.x,1.04+f.d*.27,h)
   if(!u||u===1)continue
   const [ox,oy]=route(back?1-f.x:f.x)
   const px=ox+174*cos(f.p)*u,py=oy+123*sin(f.p)*u-33*u*u
   if(j%3===0){
    stack(px,py,5+f.y*6,f.p+u*5,sin(u*PI)*.87)
    c.scale(cos(u*10+f.p),1);ink(petal,j%2?red:gold,pearl,.09);c.restore()
   }else shine(px,py,4+f.y*16,sin(PI*u)*.85)
  }
 }
 // Choose a place in the landscape where the little courier can see both
 // rows without covering the clue. One continuous flight joins all five.
 const perches=[[924,574,362],[1074,325,428],[545,627,290],[1072,565,356],[669,618,310]]
 let letter=null
 function postAnswer(button,open){
  if(reduced||!button)return
  const b=button.getBoundingClientRect(),bounds=stage.getBoundingClientRect()
  letter={start:age(),id:current().id,open,
   x:(b.right-bounds.left-b.width*.095)*1600/bounds.width,y:(b.top-bounds.top+b.height*.5)*900/bounds.height}
 }
 function courier(t,blend){
  if(reduced||!puppet.ready||!leaves.ready(3))return
  const perch=blend(i=>perches[i-27],118)
  if(!perch){letter=null;return}
  const [x0,y0,w,vis]=perch
  if(letter?.id!==current().id)letter=null
  const open=letter?.open,h=letter?age()-letter.start:99
  const nod=h-(open?.16:.67),tap=bell(nod,.08,.164)-.41*bell(nod,.39,.207)
  const late=bell(nod,.31,.24),sail=1-vis
  const x=x0+14*sin(.81*t)+186*sail-41*tap
  const y=y0+16*sin(1.39*t)+96*sail+26*tap-32*late
  const height=w*1002/1570,bank=.047*sin(1.32*t)+.096*tap-.27*sail
  stack(0,0,1,0,vis)
  const ox=x+.37*w,oy=y+.794*height
  glow(ox,oy,w*.55,gold,.13+.26*late)
  puppet.project(t,[[6,x,y,w,height,bank]],tap,pageant.gaze,1600,900,c,[0,0,0,late])
  if(h<1.68){
   const end=letter,u=smooth(.03,.78,h)
   const path=p=>{
    const v=open?p:1-p
    return [mix(ox,end.x,v)+51*sin(PI*v),mix(oy,end.y,v)+126*sin(PI*v)]
   }
   const head=1.42*u
   filament(path,head,.42,10,open?gold:jade,.94*sin(PI*u),5*u)
   filament(v=>{const [x,y]=path(v);return [x+6*sin(v*10),y+11*sin(v*9)]},head-.04,.36,3,pearl,.86*sin(PI*u))
   const [px,py]=path(min(head,1))
   if(head<1)floret(px,py,10,4*u,open?red:gold,smooth(0,.14,u))
   const [bx,by]=path(1)
   glow(bx,by,147,gold,.69*bell(h,.58,.164))
   for(let j=0;j<25;j++){
    const f=flakes[j+48],v=range(.13+.33*f.x,1.18+.46*f.d,h)
    if(!v||v>=1)continue
    const [a,b]=path(f.x),dx=88*v*cos(f.p),dy=v*(84*sin(f.p)-67*v)
    if(j%6===0)floret(a+dx,b+dy,4+5*f.d,f.p+v*4,j%2?red:gold,sin(PI*v))
    else shine(a+dx,b+dy,6+13*f.y,sin(PI*v))
   }
  }
  c.restore()
 }
 function lightFish(t,x,y,hit){
  if(reduced||hit>2.9)return
  const flash=bell(hit,.27,.18),wake=bell(hit,.76,.57)
  glow(x-17,y+24,330,red,.32*wake)
  glow(x,y,153,gold,.51*flash)
  for(const sign of [-1,1]){
   const path=q=>{
    const a=q*4.57-.37+sign*.18,r=78+q*371
    return [x-66-r*sin(a),y+sign*(r*.71*cos(a)-26)+26*q]
   }
   const u=smooth(.04,2.23,hit-(sign+1)*.08)
   filament(path,u*1.54,.55,12,sign<0?gold:jade,sin(PI*u)*.85,t)
   filament(q=>{const [a,b]=path(q);return [a+11*sin(7*q),b+sign*15]},u*1.58-.04,.62,3,pearl,sin(PI*u)*.83)
   for(let i=0;i<35;i++){
    const f=flakes[i+(sign>0?35:0)],v=range(.055+f.x*.57,1.69+f.y*.99,hit)
    if(!v||v>=1)continue
    const q=(.26+.77*f.d)*out(0,1,v),pos=path(q)
    const px=pos[0]+89*v*cos(f.p),py=pos[1]+70*v*sin(f.p)-84*v*v
    const a=sin(PI*v)**.78
    if(i%6===2)floret(px,py,4.6+f.d*4,2*v+f.p,i%2?gold:red,.79*a)
    else if(i%3)shine(px,py,4+12*f.y,.79*a)
    else{stack(px,py,4+5*f.y,8*v+f.p,a);c.scale(cos(8*v+f.p),1);ink(petal,pearl);c.restore()}
   }
  }
  // Light hitting the water makes a second, slower beat.
  for(let n=0;n<3;n++){
   const u=range(.26+n*.21,2.27+n*.21,hit)
   if(!u||u===1)continue
   stack(x,763,1,0,.62*sin(u*PI))
   c.scale(1,.103)
   const r=366*out(0,1,u)
   disc(0,0,r,null,gold,2.45)
   glow(0,0,r*.92,gold,.44)
   c.restore()
  }
 }
 // The two companions share their joint weights with the little paintings.
 // A cut has a sharp attack and falling scraps. Incense lingers in the air.
 function workbench(s,t,a,hit,part){
  if(reduced)return
  const paper=s==='paper',carried=craftFlight.carries(paper?35:38)
  const h=part||hit<a-.1?hit:paper?a-.54:60
  const lift=bell(h,.35,.18),late=bell(h,.59,.28)-.34*bell(h,1.04,.22)
  const enter=smooth(.41,1.57,a)
  if(enter&&puppet.ready&&leaves.ready(paper?0:2)){
   const w=paper?334:318,x=paper?518+15*late:543-18*late
   const height=paper?w*1163/1353:w*2/3
   const y=840-height+54*(1-enter)-17*lift+4*sin(t*1.48)
   stack(0,0,1,0,enter)
   atelier.shadow(c,x+w*.48,y+height*.916,w*.44,.73)
   puppet.project(t,[[paper?8:10,x,y,w,height]],lift,pageant.gaze,1600,900,c,[0,0,0,late])
   c.restore()
  }
  if(carried||h<0||h>(paper?2.17:3.39))return
  if(paper){
   const ring=u=>{
    const r=279+14*sin(8*PI*u),theta=-2.96+tau*u+.42*part
    return [1120+r*cos(theta),425+r*sin(theta)]
   }
   const p=smooth(0,1.16,h)
   filament(ring,1.43*p,.43,8,gold,sin(PI*p),p*4)
   filament(u=>{const [x,y]=ring(u);return [x+9*sin(u*25),y+9*cos(u*25)]},1.34*p-.036,.31,3,pearl,sin(PI*p))
   for(let j=0;j<46;j++){
    const f=flakes[j+54],v=range(.055+.46*f.x,1.23+f.y*.87,h)
    if(!v||v>=1)continue
    const [x,y]=ring(f.x),u=out(0,1,v),theta=f.x*tau+.42*part-2.96
    const px=x+(44+119*f.d)*u*cos(theta)+17*v*sin(12*v+f.p)
    const py=y+u*(86*sin(theta)-105*f.d)+238*v*v
    if(j%3===0)shine(px,py,6+12*f.d,sin(v*PI))
    else{
     stack(px,py,5+7*f.y,theta+v*(3+6*f.d),sin(v*PI)**.6)
     c.scale(cos(f.p+11*v),1)
     ink(j%2?petal:'M-1 0Q.2-.22 1.4-1L.69 .35L-.69 .84Z',j%4?'#e34923':gold,'#ffcb76',.103)
     c.restore()
    }
   }
  }else{
   const [x,y,r]=panorama.hanging(t,a),ox=(x-163*sin(r))*1600/750,oy=(y+163*cos(r))*900/422
   glow(ox,oy,207,gold,lift*.27)
   for(const side of [-1,1]){
    const scent=u=>[ox+side*(53+186*u+66*sin(7*u)),oy+58-312*u+26*sin(10*u+side)]
    const p=smooth(.02,.02+2.42,h-(side+1)*.114)
    filament(scent,1.59*p,.62,10,side>0?gold:pearl,.72*sin(PI*p),p*3)
    for(let j=0;j<21;j++){
     const f=flakes[j+(side>0?113:35)],v=range(.045+f.y*.82,1.99+f.x*1.34,h)
     if(!v||v>=1)continue
     const [x,y]=scent(v*.92),px=x+v*95*sin(f.p),py=y+v*112*cos(f.p)
     if(j%4===0)floret(px,py,4+f.d*5,f.p+4*v,j%3?gold:pearl,sin(v*PI)*.92)
     else shine(px,py,3+14*f.d,sin(v*PI)*.83)
    }
   }
  }
 }
 function riverFlight(t){
  const h=age()-arrival
  if(reduced||h>2.75)return [0,0,0]
  // The carp delivers the same red envelope seen on the phone. Aim at the
  // lower left edge of the exposed silk, where the moving gold seam starts.
  const start=t-h,x0=480+81*sin(start*.61),y0=747+24*cos(start*.89)
  const lift=smooth(0,.49,h)*(1-smooth(.49,2.31,h))
  const q=smooth(.055,.63,h)
  const pos=v=>[mix(x0,658,v)-44*sin(v*PI),mix(y0,579,v)-51*sin(v*PI)]
  const fade=1-smooth(.49,.68,h)
  filament(pos,1.59*smooth(.065,.91,h),.62,12,gold,.96,h*4)
  filament(v=>{const [x,y]=pos(v);return [x-21*sin(PI*v),y+19*sin(v*5)]},
    1.64*smooth(.087,.92,h),.6,4,pearl,.94)
  if(fade>0){
   const [x,y]=pos(q)
   stack(x,y,(.4+.6*out(0,.22,h))*(1-.6*q*q),-.27+.51*sin(PI*q),fade*smooth(0,.13,h))
   glow(0,0,104,gold,.9)
   ink('M-35 -22H35V22H-35Z','#bb3018','#ffcf79',3)
   ink('M-35 -22L0 4L35 -22',null,'#ffe395',3)
   disc(0,4,5,pearl);c.restore()
  }
  const pulse=bell(h,.58,.175)
  glow(640,577,182,gold,pulse);shine(634,577,56,pulse)
  for(let i=0;i<36;i++){
   const f=flakes[i],v=range(.14+f.x*.54,1.32+f.d,h)
   if(v<=0||v>=1)continue
   const [x,y]=pos(.12+.88*f.x),px=x-94*v*sin(f.p),py=y+59*v*cos(f.p)-106*v*v
   if(i%5===0)floret(px,py,4+f.d*4,h*3+f.p,i%2?gold:red,sin(v*PI))
   else shine(px,py,5+13*f.d,sin(v*PI)*.84)
  }
  return [66*lift,-47*lift,-.32*bell(h,.35,.21)+.14*bell(h,.98,.32)]
 }
 // Light, trail and reflection share one ballistic path per spark.
 function shell(x,y,size,style,h,energy,origin){
  if(h<-.85||h>3.16||energy<.01)return
  const tint=['#ffc052','#67e7c4','#ff8057','#ffdee0'][style%4]
  const f=flakes[style%flakes.length]
  if(h<.02){
   const p=range(-.84,0,h)
   const [sx,sy]=origin||[x+(f.x-.5)*183,624]
   const path=q=>[mix(sx,x,q)+6*sin(PI*3*q),y+(sy-y)*(1-q)**1.55]
   const [px,py]=path(p)
   filament(path,p,.24,2.7,gold,.9*energy)
   shine(px,py,14+8*p,p*energy)
   stack(0,0,1,0,p*energy)
   for(let j=0;j<13;j++){
    const v=j/13,s=flakes[60+j],[a,b]=path(max(0,p-v*.33))
    disc(a+v*24*cos(s.p),b+24*s.d*v,1.45,pearl)
   }
   c.restore()
   return
  }
  const power=energy*(1-smooth(1.23,2.88,h))
  const flash=power*(.74*bell(h,.035,.14)+.21*bell(h,.47,.4))
  glow(x,y,size*1.58,tint,flash)
  shine(x,y,size*.34,flash)
  const rx=800+(x-800)*.72
  stack(rx,785,1,0,.74*flash+.16*power);c.scale(1,.22);glow(0,0,size*1.5,tint);c.restore()
  // Break the reflected light at water level into little horizontal crests.
  for(let k=0;k<15;k++){
   const s=flakes[k+style%7],w=4+31*s.d+7*sin(h*9+k)
   stack(rx+(s.x-.5)*size*1.53+6*cos(h*4+k),752+s.y*128,1,0,(.19*power+.63*flash)*(.63+.34*cos(h*11+k)))
   c.scale(1,.09);disc(0,0,max(2,w),tint);c.restore()
  }
  // Delayed inner petals, chrysanthemum tips and falling gold willow flowers
  // have different terminal velocities and afterglow.
  const willow=style%4===0,blossom=style%4===2,n=willow?74:blossom?95:79
  c.save();c.lineCap='round'
  for(let i=0;i<n;i++){
   const a=flakes[(i+style*17)%flakes.length]
   const sub=i%3===0,span=1.17+a.d*1.14+(willow?.73:0)
   const u=h-a.x*.096-(sub?.152:0)
   if(u<=0||u>=span)continue
   const theta=i*tau/n+(a.p-PI)*.015+style*.52,dx=cos(theta),dy=sin(theta)
   const petal=blossom?.77+.254*cos(theta*5+1.08):1
   const speed=(sub?.62:1)*size*petal*(blossom?.96+.11*a.y:.78+.42*a.y)
   const pull=(willow?48:23)*(1+(.5-a.d)*.57),life=(1-smooth(.33,1,u/span))*energy
   const xy=v=>{
    const r=speed*(1-exp(-v*(willow?2.34:3.18)))
    return [x+r*dx+v*v*(a.x-.3)*17+4*sin(v*4+a.p)*v,y+r*dy+v*v*pull]
   }
   const [px,py]=xy(u)
   const paint=sub?(willow?'#ff9863':gold):i%7===0?pearl:tint
   const flicker=.7+.3*sin(21*u+a.p)
   const tail=(willow?.68:.34)*(.35+.92*a.x)
   const [bx,by]=xy(max(0,u-tail)),[cx,cy]=xy(max(0,u-tail*.5))
   const trail=new Path2D()
   trail.moveTo(bx,by);trail.quadraticCurveTo(cx,cy,px,py)
   stack(0,0,1,0,life*flicker)
   ink(trail,null,paint+'29',5.8);ink(trail,null,paint+'c9',1.24+.78*a.y)
   c.globalCompositeOperation='lighter'
   if(i%7===0)shine(px,py,7+5*a.d)
   else{
    if(i%2)glow(px,py,8+a.x*4,paint,.62)
    disc(px,py,1.25+a.x,sub?pearl:paint)
   }
   if(willow||i%4===0)for(let k=1;k<6;k++){
    if(u<=.062*k)break
    const [rx,ry]=xy(u-.062*k)
    disc(rx+sin(a.p+k)*k*1.47,ry+k*k*.73,1.57-.18*k,paint)
   }
   c.restore()
  }
  c.restore()
 }
 const salvos=[
  [.91,305,224,191,0],[1.51,1277,192,185,2],[2.19,1411,267,105,1],
  [3.02,161,282,129,3],[4.01,1190,166,151,0],[4.59,401,147,146,1],
  [8.96,261,224,147,2],[9.58,1302,264,178,3],[12.02,432,151,116,0],
  [15.67,1245,192,163,1],[16.04,199,276,115,3],[16.32,347,201,131,0]
 ]
 // Choose one recorded attack before launch, then leave the flight time alone.
 // Sampling bass every frame to change the radius makes the sparks jump backwards.
 const cues=new Map(),requests=[]
 let lastTap=-2,serial=0
 function beginFinale(){
  cues.clear();requests.length=0;lastTap=-2;serial=0
 }
 function cue(time,a){
  if(cues.has(time))return cues.get(time)
  const track=music[melody],map=cueSheet[melody]?.map
  let chosen=time,best=0,energy=0
  if(responsive&&!muted&&volume&&map&&track&&!track.paused){
   const center=track.currentTime+time-a
   for(let j=Math.floor(center*25)-7;j<=Math.ceil(center*25)+7;j++){
    const delta=j/25-center
    if(Math.abs(delta)>.265)continue
    const index=(j*4+map.length)%map.length
    const strength=map.charCodeAt(index+3)/255
    const weight=strength*(1-Math.abs(delta)*1.7)
    if(weight>best){best=weight;chosen=time+delta;energy=strength}
   }
  }
  const plan=[chosen,energy]
  cues.set(time,plan)
  return plan
 }
 function release(x,y){
  const a=elapsed()
  if(reduced||a-lastTap<.44)return false
  lastTap=a
  const left=x<800,tx=part?x:left?min(x,459):max(x,1141)
  const px=max(90,min(1510,tx)),py=max(84,min(326,y*.83))
  requests.push([a+.65,px,py,109+42*flakes[serial%flakes.length].y,[2,1,0,3][serial++%4],[x,max(626,y)]])
  if(requests.length>5)requests.shift()
  return true
 }
 function fireworks(t,a){
  if(reduced)return
  for(const [time,x,y,r,kind] of salvos){
   const cycle=Math.floor((a-time+1.15)/21),nominal=time+cycle*21
   if(cycle<0||a-nominal>3.45)continue
   const [beat,power]=cue(nominal,a)
   const shift=cycle?42*sin(cycle*4.1+time):0
   shell((cycle%2?1600-x:x)+shift,y,r*(1+.074*power),kind+cycle,a-beat,cycle?.87:1)
  }
  for(const [time,x,y,r,style,origin] of requests){
   const h=a-time
   shell(x,y,r,style,h<0?h*.84/.65:h,1,origin)
  }
 }
 // At chapter boundaries the eye follows the last visible moon, lamp or seal.
 // The same mask runs in reverse on previous. A wide feather keeps the two
 // paintings in contact instead of creating a solid circular wipe.
 const apertures={3:[503,198],6:[1170,590],11:[1125,591],18:[1157,436],22:[507,349],27:[507,198],34:[964,562]}
 function aperture(from,to){
  return Math.abs(from-to)===1?apertures[max(from,to)]:null
 }
 function radius(x,y,q){return mix(-210,Math.hypot(max(1600-x,x),max(900-y,y))+235,q)}
 function turnPage(ctx,from,to,p){
  const point=aperture(from,to)
  if(!point)return false
  const [x,y]=point,dir=to>from
  const r=radius(x,y,dir?p:1-p)
  ctx.save()
  ctx.scale(ctx.canvas.width/1600,ctx.canvas.height/900)
  ctx.globalCompositeOperation='destination-out'
  const g=ctx.createRadialGradient(x,y,0,x,y,1950)
  const color=dir?'#000':'#0000',clear=dir?'#0000':'#000'
  const alpha=clamp((r+200)/400)
  g.addColorStop(0,'rgba(0,0,0,'+(dir?alpha:1-alpha)+')')
  if(r>200)g.addColorStop((r-200)/1950,color)
  g.addColorStop(clamp((r+200)/1950),clear)
  ctx.fillStyle=g;ctx.fillRect(0,0,1600,900)
  ctx.restore()
  return true
 }
 function ornaments(from,to,p){
  const origin=aperture(from,to)
  if(reduced||!origin||p<=0||p>=1)return
  const first=max(from,to),q=to>from?p:1-p
  const [x,y]=origin,r=radius(x,y,q)
  const light=sin(PI*q)**1.36
  const hue=first===18||first===27?jade:gold
  glow(x,y,392,gold,.54*bell(q,.145,.103))
  if(r<0)return
  stack(x,y,1,0,light)
  const gradient=c.createRadialGradient(0,0,0,0,0,r+95)
  gradient.addColorStop(0,'#ffda7600')
  gradient.addColorStop(max(0,(r-128)/(r+95)),'#ffd56c00')
  gradient.addColorStop(r/(r+95),'#fff2b858');gradient.addColorStop(1,'#ffe16a00')
  disc(0,0,r+95,gradient)
  for(let l=0;l<3;l++){
   const path=u=>{
    const theta=(u-.46)*2.84+q*2.2+l*tau/3
    const span=r+28*sin(theta*3+q*2)+13*sin(theta*9+q*3)
    return [span*cos(theta),span*sin(theta)]
   }
   filament(path,1.34*q+.46,.84,l?7:12,l===0?hue:pearl,.87,8*q)
  }
  for(let j=0;j<54;j++){
   const f=flakes[j],theta=f.p+.36*q
   const d=r*(1.02-.45*f.d)
   const px=cos(theta)*d,py=sin(theta)*d
   if(j%6===0)floret(px,py,5+6*f.d,q*4+theta,j%4?hue:red,.78)
   else if(j%3)shine(px,py,4+f.x*19,.84)
   else{
    stack(px,py,5+f.d*9,theta-1.2+q*4,.83);c.scale(sin(f.p+q*11),1)
    ink(petal,j%2?red:pearl,'#ffe2a3',.085);c.restore()
   }
  }
  c.restore()
 }
 return {ignite,lanternLevel,lightFish,workbench,courier,postAnswer,deliver,riverFlight,beginFinale,release,fireworks,reset,turnPage,ornaments,unthread,tagLight,followCraft}
})()

// Keep the interactive surface alive. Only the words or the object that actually
// changed should play new motion. All keyboard, remote and mouse commands meet here.
function floatIn(el,delay=0,duration=470,x=0,y=.9){
 if(reduced||!el)return
 return el.animate([{opacity:0,transform:'translate('+x+'cqw,'+y+'cqw)'},{opacity:1,transform:'none'}],
  {duration,delay,easing:'cubic-bezier(.19,.72,.21,1)',fill:'backwards'})
}
function leavePage(next){
 stage.querySelector('.departing')?.remove()
 if(reduced||!ready||!scene.firstElementChild||!next||!pos&&next!==1)return
 const paper=document.createElement('div')
 paper.className='departing '+scene.className
 paper.setAttribute('aria-hidden','true');paper.inert=true
 // Keep the actual font, layout, and still-running animations at the cut.
 const pieces=Array.from(scene.children)
 const selectedWing=scene.querySelector('.wing[data-action="jump'+program[next].id+'"]')
 if(selectedWing&&!scene.classList.contains('choice'))selectedWing.style.opacity=0
 for(const node of pieces){
  if(node.id==='flower')continue
  for(const anim of node.getAnimations({subtree:true})){
   if(anim.playState!=='running')continue
   const el=anim.effect.target,style=getComputedStyle(el)
   if(el instanceof HTMLElement){
    el.style.opacity=style.opacity;el.style.transform=style.transform
   }
  }
  paper.append(node)
 }
 stage.insertBefore(paper,scene)
 const wallExit=paper.classList.contains('gallery')
 const end=wallExit?'translateY(-3%) scale(.962)':'translateX('+(next>pos?-1:1)+'%)'
 const anim=paper.animate([{opacity:1},{opacity:0,transform:end}],
  {duration:wallExit?560:335,easing:'cubic-bezier(.32,.04,.42,1)',fill:'forwards'})
 anim.onfinish=()=>paper.remove()
}
function inkTitle(el,delay,grand=false){
 if(!el||reduced)return
 if(grand){
  // The four characters land separately, while the seal stays on the paper.
  const text=el.textContent
  el.setAttribute('aria-label',text)
  el.replaceChildren(...Array.from(text,(ch,i)=>{
   const glyph=document.createElement('span')
   glyph.textContent=ch;glyph.className='brush-letter'
   glyph.setAttribute('aria-hidden','true')
   glyph.animate([
    {opacity:0,transform:'translateY(-.19em) scale(1.32) rotate('+(i%2?-6:5)+'deg)',filter:'blur(.046em)'},
    {opacity:1,offset:.59,filter:'blur(0)'},
    {opacity:1,transform:'none',filter:'blur(0)'}
   ],{delay:delay+i*119,duration:805,easing:'cubic-bezier(.19,.69,.22,1)',fill:'backwards'})
   return glyph
  }))
 }else{
  el.animate([{opacity:0,clipPath:'inset(-32% 100% -28% -10%)',transform:'translateX(-.25em)'},
   {opacity:1,offset:.43},{opacity:1,clipPath:'inset(-32% -12% -28% -10%)',transform:'none'}],
   {duration:740,delay,easing:'cubic-bezier(.24,.69,.18,1)',fill:'backwards'})
 }
}
function presentPage(s,fresh,old){
 const copy=scene.firstElementChild
 const delay=s==='pass'?max(0,7450-elapsed()*1000):fresh?(wipe?567:50):0
 if(archive)return
 if(s==='gallery')return
 if(!fresh&&s!=='cards'){
  floatIn(scene.querySelector('#work,.plate'),0,447,.94,.25)
  return
 }
 const shelf=s==='cards'&&card<0
 const grand=['pass','greet','finale'].includes(s)
 const intro=!fresh&&s==='cards'&&old?.card!==card
 const first=delay+(intro?shelf?145:369:0)
 const line=copy.querySelector('h1,h2')
 if(fresh||intro){
  floatIn(copy.querySelector('.kicker'),first,545,copy.classList.contains('right')?1.8:-1.25,0)
  inkTitle(line,first+76,grand)
  floatIn(copy.querySelector(':scope>p:not(.small)'),first+(grand?424:194),680,0,1.1)
 }else if(s==='cards'&&old?.part!==part){
  if(part===2||old.part===2){
   inkTitle(line,0)
   floatIn(copy.querySelector(':scope>p:not(.small)'),94)
  }
  floatIn(copy.querySelector('.kicker'),0,307,-.51,0)
 }
 if(s==='cards'&&!shelf){
  floatIn(copy.querySelector('.small'),126)
  if(intro)floatIn(copy.querySelector('.links'),first+303)
  if(part===2)sealPulse(scene.querySelector('.plate'))
 }
 if(!fresh)return
 const group=copy.querySelector('.choices,#chars,.answers,.steps,.riteline')
 if(group)Array.from(group.children).forEach((child,i)=>{
  floatIn(child,first+248+i*(s==='quiz'?93:62),573,s==='quiz'?-.83:0,.84)
 })
 for(const el of copy.querySelectorAll(':scope>.action,em'))floatIn(el,first+(grand?652:485),610,0,.69)
 floatIn(scene.querySelector('.corner'),first+288,480,1.44,0)
 floatIn(scene.querySelector('.plate'),first,689,-1.75,0)
 if(s==='gallery')floatIn($('work'),first,780,.86,-1.16)
}
function sealPulse(el){
 if(!el||reduced)return
 el.animate([{filter:'brightness(1)'},{filter:'brightness(1.23) drop-shadow(0 0 .72cqw #ffcf75)',offset:.38},
  {filter:'brightness(1)'}],{duration:791,easing:'ease-out'})
}
function reviseText(el,text,delay=0){
 if(!el||el.textContent===text)return
 el.textContent=text
 floatIn(el,delay,447,0,.57)
}
function refreshPage(s){
 const copy=scene.firstElementChild
 const action=copy.querySelector('.action')
 if(s==='quiz'){
  const [,ans,why]=quizData[current().id-27]
  const group=copy.querySelector('.choices')
  festivalLight.postAnswer(group.children[shown?ans:selected],shown)
  group.classList.toggle('resolved',shown)
  for(const [i,el] of [...group.children].entries()){
   el.setAttribute('aria-pressed',String(i===selected))
   el.classList.toggle('on',!shown&&i===selected)
   el.classList.toggle('true',shown&&i===ans)
   el.classList.toggle('miss',shown&&i===selected&&i!==ans)
   if((shown?i===ans:i===selected)&&!reduced){
    el.querySelector('b').animate([{transform:'scale(1.38) rotate(-15deg)'},{transform:'scale(.92)',offset:.56},{transform:'none'}],
     {duration:423,easing:'cubic-bezier(.25,.65,.3,1)'})
    if(shown)sealPulse(el)
   }
  }
  reviseText(copy.querySelector('.small'),shown?letters[ans]+'　'+why:'',214)
  action.textContent=shown?'继续':'揭晓'
 }else if(s==='writing'){
  const row=$('chars'),before=row.querySelectorAll('.written').length
  for(const [i,el] of [...row.children].entries()){
   el.style.setProperty('--stroke-delay',max(0,i-before)*66+'ms')
   el.classList.toggle('written',i<part)
  }
  action.textContent=part===9?'再写一遍':'落墨'
 }else if(s==='song'){
  copy.querySelectorAll('.verse-lines span').forEach((line,i)=>line.classList.toggle('on',i===part))
 }else if(s==='lantern'){
  reviseText(copy.querySelector('h2'),'灯火可亲',108)
  reviseText(copy.querySelector('p'),'年年有余，岁岁平安。',267)
  action.textContent='再点一次'
 }else if(s==='flavors'){
  reviseText(copy.querySelector('.kicker'),places[part][0])
  reviseText(copy.querySelector('h2'),places[part][1],111)
 }else if(s==='finale'){
  copy.classList.toggle('no-inscription',!!part)
  copy.setAttribute('aria-hidden',String(!!part))
 }else if(s==='paper'){
  const mount=$('flower'),previous=mount.lastElementChild
  mount.querySelector('.old-cut')?.remove()
  mount.insertAdjacentHTML('beforeend',rosette(part))
  if(reduced)previous.remove()
  else{
   previous.classList.add('old-cut')
   const out=previous.animate([{opacity:1},{opacity:0,transform:'rotate(14deg) scale(.83)'}],
    {duration:333,easing:'ease-in',fill:'forwards'})
   out.onfinish=()=>previous.remove()
   sealPulse(mount)
  }
  cutIndex=part
 }else if(s==='gallery'&&$('wall')){
  wall.refresh()
 }else return false
 return true
}
