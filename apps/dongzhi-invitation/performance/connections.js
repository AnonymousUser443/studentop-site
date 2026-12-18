// The foreground is independent of both scenic plates. All routes use
// scene IDs (including 14.5), never page indexes, and work in either direction.
let previous=null,transitionAt=0
const cross=document.createElement('canvas')
const crossCtx=cross.getContext('2d')
function capture(){
 wipe=!reduced&&ready&&pos>0
 previous=wipe?{p:current(),a:elapsed(),hit:(performance.now()-stepAt)/1000,part,shown}:null
}
function shotAge(){return max(0,(performance.now()-transitionAt)/1000)}
function camera(s){
 return s==='rice'?[-170,.26]:s==='dumpling'?[89,.26]:s==='visit'?[0,.115]:[0,0]
}
function viewKey(p){
 return p.scene==='quiz'?quizData[p.id-27][3]:paintings[p.scene]||p.scene
}
function stageLink(t,a,hit){
 const now=current(),id=now.id
 const from=wipe?previous:null,before=from?.p.id??id
 const age=from?shotAge():60,p=smooth(0,1.53,age)
 if(p===1)craftFlight.clear()
 const oldTime=(from?.a??a)+age
 // Use the same camera when moving around one landscape or one table.
 const continuous=from&&viewKey(from.p)===viewKey(now)
 const cam=camera(now.scene).map((v,i)=>continuous?mix(camera(from.p.scene)[i],v,p):v)
 const next=()=>paintScene(now,t,a,hit,part,cam,continuous)
 if(p<1){
  if(cross.width!==world.width||cross.height!==world.height){cross.width=world.width;cross.height=world.height}
  const table=(before===36&&id===37)||(before===37&&id===36)
  if(table){
   // Let the night appear BELOW the fish before it lifts, in either direction.
   const back=id===36,r=back?1-p:p
   paintScene(back?now:from.p,t,back?a:oldTime,hit,0,cam,true)
   crossCtx.drawImage(world,0,0)
   // The tabletop now has no baked-in fish. Let the river rise up through
   // the mat, with the real paper carp drawn once in front of both sets.
   crossCtx.save()
   crossCtx.scale(cross.width/1600,cross.height/900)
   crossCtx.translate(1008,368);crossCtx.scale(1,.64)
   crossCtx.globalCompositeOperation='destination-out'
   const edge=1120*smooth(.06,.92,r)
   const mask=crossCtx.createRadialGradient(0,0,edge,0,0,edge+372)
   mask.addColorStop(0,'black');mask.addColorStop(1,'transparent')
   crossCtx.globalAlpha=smooth(.05,.38,r)
   crossCtx.fillStyle=mask;crossCtx.fillRect(-1650,-1650,3300,3300)
   crossCtx.restore()
   paintScene(back?from.p:now,t,back?oldTime:a,back?from.hit+age:hit,back?from.part:part,cam,true)
   c.save();c.globalAlpha=1-smooth(.085,.84,r);c.drawImage(cross,0,0,W,H);c.restore()
  }else{
  paintScene(from.p,t,oldTime,from.hit+age,from.part,continuous?cam:camera(from.p.scene),true)
  crossCtx.drawImage(world,0,0)
  next()
  c.save()
  const d=continuous?0:sin(PI*p),dir=id>before?1:-1
  if(!continuous&&festivalLight.turnPage(crossCtx,before,id,p)){
   c.drawImage(cross,0,0,W,H)
  }else{
   c.globalAlpha=1-smooth(.04,.93,p)
   c.drawImage(cross,-W*d*(.029+.022*dir),-H*.033*d,W*(1+.058*d),H*(1+.066*d))
  }
  c.restore()
  }
 }else next()
 c.save();c.scale(W/1600,H/900)
 const left=p<1?before:id
 const sunState=number=>number===id?a:oldTime
 const source=left===id?part:from.part
 const entry=left===id?hit:from.hit+age
 const blend=(fn,arc=0)=>{
  const u=fn(left),v=fn(id)
  if(!u&&!v)return null
  const x=u||v,y=v||u,r=x.map((n,i)=>mix(n,y[i],p))
  r[1]-=arc*sin(PI*p)
  return [...r,u&&v?1:u?1-p:p]
 }
 skyLink(t,blend,sunState)
 seasonLink(t,blend)
 festivalLight.courier(t,blend)
 if(id===14.5)festivalLight.tagLight()
 winterDays(t,left,id,age,entry,hit)
 riverLink(t,blend,left,id,source,entry,hit,p,id===41?a:oldTime)
 craftFlight.paint(t,age,sunState)
 if(p<1)festivalLight.ornaments(before,id,p)
 if(id!==0)musicLight(t,now.scene)
 c.restore()
}
function skyLink(t,blend,clock){
 const sun=blend(i=>{
  if(i===1&&clock(i)>8.75)return [440,355,0,0]
  if(i===2)return [510+11*sin(.14*t),191+6*cos(.39*t),79,.08]
  if(i===3){const theta=-2.51+1.88*out(.64,6,clock(i));return [805+472*cos(theta),591+472*sin(theta),19,1]}
  if(i===4)return [1154,442,132,.16]
  if(i===5)return [1170,590,14,.56]
  if(i===6)return [1395,396,28,0]
 },69)
 if(sun){
  const [x,y,r,k,vis]=sun
  stack(x,y,1,0,vis*k)
  glow(0,0,r*1.52+70,'#ffa840',.42+soundField.bass*.26)
  disc(0,0,r,shade(-r*.18,-r*.32,r*1.41,'#fffeda','#ffdf92','#ec8a26') )
  c.restore()
 }
 const lamp=blend(i=>({
  5:[1170,590,52,0],6:[1365,353,103,0],7:[1410,178,111,1],
  8:[1487,117,72,.82],9:[1506,93,58,.62],10:[1138,577,30,.76],
  11:[1365,353,106,0],12:[1428,353,127,0],13:[1520,134,99,1],
  14:[1390,162,79,1],14.5:[1438,142,96,1],15:[1348,112,91,.94],
  16:[1365,353,97,0],17:[1555,104,112,.76],18:[1442,80,34,0],
  20:[1443,74,32,0],21:[163,139,66,.9],22:[108,175,92,1],23:[1510,108,96,0],
  24:[1375,112,117,0],25:[1510,100,115,0],26:[67,786,131,0],
  32:[1489,187,93,1],33:[1119,579,34,.72],34:[1502,91,93,0]
 })[i],current().id===34||previous?.p.id===34?-180:54)
 if(lamp){
  const [x,y,w,k,v]=lamp,dy=10*cos(t*1.13+x*.001)
  pageant.lotus(t,x,y+dy,w,k*v)
  glow(x,y+dy,w*1.2,'#ff912a',v*k*(.09+.34*soundField.bass))
 }
}
function seasonLink(t,blend){
 const twig=blend(i=>({6:[-221,-142,.33,-.22],7:[-93,-93,.43,-.1],8:[-123,-86,.38,-.18],
  9:[-45,-80,.42,-.13],10:[-128,-67,.34,-.18],11:[-242,-123,.35,-.34]})[i])
 if(twig&&art.fir){
  const [x,y,k,ang,v]=twig
  stack(x+20*sin(t*.37)+pageant.gaze[0]*30,y+10*cos(.46*t),k,ang+.036*sin(.55*t),v)
  c.drawImage(art.fir,0,0,1600,900);c.restore()
 }
 // Silk cords diverge from the procession into the eight bookmark positions.
 for(let j=0;j<8;j++){
  const cord=blend(i=>({
   13:[1170+j*29,323+j*3,0],14:[911+72*j,513-j*33,.86],
   14.5:[271+j*151.2,408+11*cos(j*1.8),card<0?1:0],
   15:[316+24*j,188,.7],16:[921+65*j,223-j*5,0]
  })[i],68)
  if(cord){
   const [x,y,alpha,v]=cord
   stack(x,y,1,0,alpha*v)
   const line=new Path2D();line.moveTo(0,0);line.bezierCurveTo(9,-44,23*sin(t+j),-y*.4,-11,-y-15)
   ink(line,null,'#e6bd7766',1.6);disc(0,0,5,'#ffc161');shine(0,-21,11,.41+soundField.hit*.57)
   c.restore()
  }
 }
 // Five embers travel between the scholar, each question and the recap.
 for(let j=0;j<5;j++){
  const dot=blend(i=>{
   if(i===26)return [89+j*35,751-13*sin(j),.65]
   if(i>=27&&i<=31)return [1103+j*77,132+9*cos(j*PI/2),i-27===j?1:.47]
   if(i===32)return [394+203*j,704,.95]
   if(i===33)return [1118+(j-2)*68,591+12*cos(j),.25]
  },88)
  if(dot){
   const [x,y,k,v]=dot
   stack(x,y+4*sin(t*1.32+j),k,.785,v)
   c.strokeStyle='#ffe1a2';c.lineWidth=1.5;c.strokeRect(-13,-13,26,26)
   disc(0,0,7,'#f7be63');shine(0,0,22+8*soundField.hit,.72+.23*sin(j+t*2))
   c.restore()
  }
 }
}
const bloomSites=[[347,98],[416,61],[477,91],[566,49],[616,126],[347,192],[447,176],[519,204],[439,279]]
function winterDays(t,from,to,age,prevHit,hit){
 if(![from,to].some(i=>i>=17&&i<=22))return
 function point(i,j,h){
  const row=Math.floor(j/9),col=j%9,q=col*tau/9
  const [bx,by]=bloomSites[row]
  switch(i){
   case 17:return [1188+23*cos(q),580+23*sin(q),0,0]
   case 18:return [1157+(col-4)*54,436+(row-4)*54,15,1]
   case 19:{
    const theta=row*tau/9-.17+.043*sin(.36*t)
    return [800+648*cos(theta)+23*cos(q),477+326*sin(theta)+23*sin(q),5,.93]
   }
   case 20:return [bx*2.135+23*cos(q),by*2.135+23*sin(q),9,0]
   case 21:return [800+(row-4)*137+12*cos(q),645+12*sin(q),4.7,.91]
   case 22:return [212+row*18+9*cos(q),578+19*sin(q)-col*21,3,.18]
   default:return [800,450,0,0]
  }
 }
 for(let j=0;j<81;j++){
  const b=point(from,j,prevHit),e=point(to,j,hit)
  const u=smooth(j%9*.043,1.11+j%9*.043,age),arc=sin(u*PI)
  const x=mix(b[0],e[0],u)+arc*sin(j*1.93)*52,y=mix(b[1],e[1],u)-arc*(43+j%5*15)
  const r=mix(b[2],e[2],u),v=mix(b[3],e[3],u)
  if(v<.01)continue
  const h=(to===18?hit:prevHit)-.51-j*.089
  stack(x,y,1,0,v)
  if((from===18&&u<.55)||(to===18&&u>.45)){
   disc(0,0,r,h>0?'#f1ad58':'#214c52','#ffdd89',1.3)
   if(h>0&&h<1)shine(0,0,29,bell(h,.22,.17))
  }else{
   c.rotate(.12*sin(t+j)+tau*(j%9)/9+PI/2+arc);c.scale(r,r)
   ink('M0 -1.62C1.18 -.56 1.16 .87 0 1.34C-1.16 .87 -1.18 -.56 0 -1.62',arc>.62?'#d94b28':'#ffc273','#ffe5b5',.16)
  }
  c.restore()
  if(j%9===0){
   const light=clamp(.46+.34*cos(t+j)+soundField.hit*.36)
   shine(x,y,9+soundField.air*14,v*light)
   if(to===21||to===19)glow(x-12,y,56,'#ff9b32',soundField.hit*.42*v*light)
  }
 }
}
