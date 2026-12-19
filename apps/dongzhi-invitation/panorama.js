// Projection camera. All positions in a shot are evaluated on a single clock.
// The lantern follows a continuous path from the palm, through the aperture,
// over the scroll, and into the seal. The same point anchors the paper reveal.
const panorama=(()=>{
 const xy=(x,y)=>[x*W,y*H]
 function mote(t,wind){
  for(const f of flakes.slice(0,62)){
   const x=((f.x+t*.012+sin(t*.41+f.p)*.027+wind*f.d+5)%1)*W
   const y=((f.y+t*.037*(.38+f.d))%1)*H
   const r=(.6+f.d*1.8)*H/800
   if(f.d>.94)shine(x,y,r*2,.41+.35*cos(f.p+t))
   else disc(x,y,r,'#fff9d197')
  }
 }
 const curl=new Path2D('M-332 56Q-290 23 -226 29C-179 34 -154 14 -136 -4C-106 -33 -48 -33 -24 -12C-56 -12 -74 -2 -62 5C-51 13 -15 5 2 -9C50 -50 136 -39 159 -15Q124 -24 106 -9C87 10 136 13 170 6Q250 -10 324 26Q249 9 193 33Q126 58 55 33C-20 9 -35 52 -126 35Q-211 10 -332 56Z')
 function cloud(x,y,k,color,alpha=1){
  stack(W*x,H*y,k*W/610,0,alpha)
  ink(curl,color,'#f5d999',.7)
  ink('M-227 27Q-172 41 -116 1Q-89 -19 -49 -16M-63 17Q-18 20 13 -4Q43 -24 87 -24M79 -8Q57 23 156 11',null,'#d6a655a8',.96)
  c.restore()
 }
 function valley(t,pan,depth=1){
  const w=max(W,H*art.jade.width/art.jade.height)*depth,h=w*art.jade.height/art.jade.width
  c.drawImage(art.jade,(W-w)*pan,(H-h)*.63,w,h)
  for(const [a,b,k] of [[.2,.32,.43],[.73,.56,.52],[.51,.84,.93],[-.06,.96,1.08]]){
   cloud(a+(.46-pan)*k*1.18+.019*sin(t*.26+3*k),b,k,'#fff1cf',b*.85)
  }
  mote(t,-pan)
 }
 function wake(t,route,p,len,scale,angle){
  const [x,y]=route(p)
  c.save()
  for(let l=0;l<3;l++){
   const path=new Path2D()
   for(let j=0;j<54;j++){
    const h=j/53,[a,b]=route(max(0,p-h*len))
    path.lineTo(a,b+sin(t*4-7*h+l)*h*H*.038)
   }
   const [a,b]=route(max(0,p-len))
   const g=c.createLinearGradient(a,b,x+.1,y)
   g.addColorStop(0,'#ffdf9400');g.addColorStop(.78,['#ffdd819e','#fff3c4ee','#d88339cc'][l]);g.addColorStop(1,'#fff9c4')
   ink(path,null,g,H*[.014,.004,.002][l])
  }
  c.restore()
  glow(x,y,U*.22,'#ffb03f',.37)
  puppet.project(t,[pageant.fish(x,y,W*.161*scale,angle)],0,[0,0],W,H)
 }
 // The cloud itself becomes the cut edge of the paper, traced twice in gold.
 function paper(t,p){
  if(p<=0)return
  stack(W*(1.28-.813*p),0,H/900)
  const d='M-80 -24C-80 68 68 82 55 148C48 190 -35 162 -22 128C-59 148 -53 206 1 246C82 306 31 356 -15 384C-67 414 -41 467 0 471C40 475 40 432 20 434C72 413 81 485 41 546C-7 608 -56 610 -67 671C-85 759 19 772 8 721C59 755 29 807 -6 820Q-75 848 -100 939'
  const edge=new Path2D(d)
  edge.lineTo(900*W/H+200,939);edge.lineTo(900*W/H+200,-24);edge.closePath()
  c.save();c.translate(-17,0);ink(edge,'#cca258','#f8edbf',4);c.restore()
  const gradient=c.createLinearGradient(-60,0,680,680)
  gradient.addColorStop(0,'#f3dea7');gradient.addColorStop(.21,'#fff7dc');gradient.addColorStop(1,'#f4e5c1')
  ink(edge,gradient,'#ab803b',2)
  c.clip(edge);c.save();c.translate(11,0);ink(d,null,'#d0a46080',1.2);c.restore()
  // Soft contour wash below the writing.
  c.globalAlpha=.075
  c.drawImage(art.jade,0,646,940,380)
  c.globalAlpha=1
  const veil=c.createLinearGradient(0,610,0,875)
  veil.addColorStop(0,'#f8ebcd');veil.addColorStop(1,'#f8ebcd00')
  c.fillStyle=veil;c.fillRect(0,610,940,300)
  c.restore()
 }
 // A small flock crosses the moon only occasionally. Wingbeats vary by bird.
 function flight(t,period,x,y,dx,dy,color){
  const phase=(t%period)/6.7
  if(phase>1)return
  for(let j=0;j<3;j++){
   const u=phase-.069*j
   if(u<=0)continue
   const flap=sin(t*8.4+j*1.25)
   stack(x+dx*u,y+dy*u+sin(u*6+j*2)*7+j*5,1-j*.16,-.18,smooth(0,.1,u)*(1-smooth(.68,.86,u)))
   c.beginPath();c.moveTo(-9,-4.5*flap)
   c.quadraticCurveTo(-4,-3*flap,0,1);c.quadraticCurveTo(3,-6*flap,9,-5*flap)
   c.quadraticCurveTo(4,-6*flap,0,3);c.quadraticCurveTo(-3,-2*flap,-9,-4.5*flap)
   c.fillStyle=color;c.fill()
   c.restore()
  }
 }
 function riverLights(t){
  for(const [x,y,r] of [[37,150,36],[54,253,30],[12,267,33],[92,205,12],[204,318,12],[416,319,17],[601,317,12],[624,317,11]]){
   glow(x,y,r,'#ffa337',.32+.17*sin(2.9*t+x)+.09*sin(4.1*t+x))
  }
  // Successive bands sample the actual bridge reflection at different phases.
  const im=art.longnight,k=im.height/422
  for(let j=0;j<35;j++){
   const y=328+j*2.7
   const dx=(sin(y*1.27+t*2.3)+.7*cos(y*.6-t*1.7))*(.22+j*.068)
   c.drawImage(im,0,y*k,im.width,2.85*k,dx,y,750,2.85)
  }
 }
 function night(t,answer,a){
  c.drawImage(art.longnight,0,0,750,422)
  riverLights(t)
  const dawn=answer?smooth(.06,1.65,a):0,travel=answer?smooth(.84,5.2,a):0
  const mx=236+5*sin(t*.14),my=90+3*cos(t*.39)+104*dawn
  for(const f of flakes.slice(0,70)){
   const x=75+f.x*662,y=12+f.y*247
   if(x<130&&y>147)continue
   shine(x,y,.48+f.d*1.7,(.32+.31*cos(t*1.37+f.p))*(1-dawn*.8))
  }
  stack(mx,my,1,0,1-dawn)
  glow(0,0,104,'#ffd984',.55+.08*sin(t*1.28))
  disc(0,0,38,shade(-12,-12,62,'#ffffdf','#fff2c1','#eca95e'))
  disc(0,0,43+sin(t*.64),null,'#ffe69d83',.48)
  c.restore()
  if(dawn>0){
   const x=99+263*travel,y=224-93*sin(PI*travel)
   stack(0,0,1,0,dawn)
   glow(x,y,212,'#ff8b36',.8)
   const path=new Path2D()
   for(let j=0;j<=90;j++){
    const u=j/90
    path.lineTo(99+263*u,224-93*sin(PI*u))
    if(j%5===0)disc(99+263*u,224-93*sin(PI*u),1.6,'#ffe6a9')
   }
   ink(path,null,'#ffe29e99',.66)
   glow(x,y,66,'#ffb42f',.7+.1*sin(t*2));disc(x,y,17,'#fff1be')
   for(let j=0;j<3;j++){
    const u=(t*.12+j/3)%1
    shine(99+263*u,224-93*sin(PI*u),4,sin(u*PI))
   }
   c.restore()
  }
  flight(t,15.4,89,185,326,-103,"#233938")
  for(let j=0;j<23;j++){
   const v=(j/23+t*.084)%1
   const x=mix(mx,99+263*travel,dawn)+sin(t*1.3+17*j)*v*30
   stack(x,331+v*91,1,0,.54*sin(v*PI))
   c.scale(3+12*v*(1+.46*cos(j+t*2)),.64)
   disc(0,0,1,'#ffe4a2');c.restore()
  }
  for(let j=0;j<6;j++){
   const v=(j*.177+t*.046)%1
   stack(270+j*18+9*sin(t*.48+j),284-217*v,.34+.13*cos(j),.08*cos(t+j),sin(v*PI))
   glow(0,0,31,'#ff993d',.93)
   ink('M-7 -9L7 -9L5 8H-5Z','#f69342','#ffd082',1.6)
   disc(0,6,3,'#fff2af');c.restore()
  }
 }
 const flowerSites=[[347,98,18],[416,61,16],[477,91,19],[566,49,16],[616,126,18],
  [347,192,20],[447,176,21],[519,204,22],[439,279,21]]
 const petal=new Path2D('M0 -2C-3 -6 -10 -20 0 -20C10 -20 3 -6 0 -2Z')
 function plum(t,answer,a){
  c.drawImage(art.plum,0,0,750,422)
  glow(533,169,158,'#ffcc75',.086+.052*sin(t*.81))
  flight(t+2.2,17.5,261,371,435,-74,'#58402d')
  for(const [n,[x,y,k]] of flowerSites.entries()){
   stack(x,y,k/20,.56*n+.064*sin(1.65*t+n))
   for(let j=0;j<9;j++){
    const p=answer?smooth(0,.25,a-.27-(n*9+j)*.054):0
    c.rotate(tau/9)
    ink(petal,'#fff6da','#b45534',.73)
    if(p>0){
     stack(0,0,p+.18*sin(p*PI),0,p)
     ink(petal,j%2?'#b73522':'#cf4524')
     ink('M0 -4V-10',null,'#f9c483',.76)
     disc(0,-10,.9,'#ffd789');c.restore()
    }
   }
   disc(0,0,4,'#ab4822');disc(0,0,2.1,'#ffda84')
   shine(0,0,12,answer?bell(a,.62+n*.486,.14):.21+.19*sin(t*2-n))
   c.restore()
  }
  for(let j=0;j<23;j++){
   const u=(t*(.058+.003*(j%7))+.671*j)%1
   const [x,y]=flowerSites[j%9]
   stack(x+sin(4*u+j)*u*53+u*52,y+u*260,2.3+j%4,u*6+j,sin(PI*u)*.82)
   c.scale(.35+cos(j+t*1.4)*.65,1)
   ink('M0 -1Q1.4 -.55 0 1Q-1.4 0 0 -1',j%4?'#bd482b':'#fff5d8')
   c.restore()
  }
 }
 function steam(t,x,y,h,b){
  for(let j=0;j<4;j++){
   const v=(t*.34+b+j/4)%1
   stack(x+sin(7*v+b)*5+j*2,y-h*v,.44+.7*v,.18*sin(t+b+j),.45*sin(PI*v))
   ink('M0 0C-18 -14 17 -20 0 -35',null,'#fff3db',1.55)
   c.restore()
  }
 }
 function hearth(t,age){
  c.drawImage(art.hearth,0,0,750,422)
  c.save()
  c.beginPath();c.arc(167,151,125,0,tau);c.clip()
  for(const f of flakes.slice(0,92)){
   disc(32+f.x*268+sin(t+f.p)*8,19+(f.y+t*.122*(.44+f.d))%1*264,.3+f.d*1.28,'#fffcdebb')
  }
  c.restore()
  const hop=pageant.reaction(t),inset=1-out(.13,1.98,age)
  const x=199+sin(t*.91)*12+235*inset
  const y=177+cos(t*1.39)*16-31*hop-47*inset
  puppet.project(t,[pageant.pet(x,y,243,-.244+.096*sin(t*1.43))],hop,pageant.gaze,750,422)
  pageant.blessing(x-73,y+36,129,750,422)
  steam(t,104,308,53,0);steam(t,126,303,74,1.21);steam(t,217,318,48,2.5)
  glow(121,303,117,'#ff9638',.14+.07*sin(t*1.9)+.026*sin(t*3.7))
  for(const f of flakes.slice(0,38)){
   const u=(t*.073+f.x)%1
   shine(283+f.y*467+sin(t*.45+f.p)*18,422-u*369,1+f.d*2.4,.35*sin(PI*u))
  }
 }
 function desk(t){
  c.drawImage(art.deskplate,0,0,750,422)
  glow(210+76*cos(t*.35),-21,190,'#ffd774',.28+.095*cos(t*.46))
  for(const f of flakes.slice(0,48)){
   const u=(f.y+.04*t)%1
   const x=125+f.x*564+18*cos(t*.59+f.p)
   if(x<369&&u>.21&&u<.78)continue
   shine(x,u*422,f.d*2.9,.48*sin(u*PI))
  }
  for(let j=0;j<16;j++){
   const v=(j*.239+t*(.093+.006*(j%4)))%1
   stack(673-372*v+27*sin(5*v+j),-45+525*v,3.2+j%5,6*v+j,.89*sin(PI*v))
   c.scale(.17+cos(t*1.9+j),1)
   ink('M-1 -1Q-.23 .26 1 .1L0 1Z',j%3?'#cf321d':'#ffa742')
   c.restore()
  }
 }
 let ringAt=-100,side=1,held=null
 function tug(now,direction){
  if(now-ringAt<1.32)return false
  ringAt=now;side=direction
  return true
 }
 // The bag and the free tassel share the same pivot during a drag, a
 // release, and the flight back to the scroll. Preserve angular velocity.
 function drift(now){
  if(!held)return [0,0]
  const h=held.dragging?0:max(0,now-held.at)
  if(h>5){held=null;return [0,0]}
  const {angle,velocity,tail}=held
  const lean=exp(-1.46*h)*(angle*cos(5.45*h)+(velocity+1.46*angle)/5.45*sin(5.45*h))
  return [lean,exp(-1.85*h)*((tail+.4*angle)*cos(8*h)-.11*velocity*sin(8*h))-.4*lean]
 }
 function dragBag(now,delta){
  if(delta==null){
   if(!held?.dragging)return
   held.velocity*=exp(-16*max(0,now-held.at))
   held.at=now;held.dragging=false
   return
  }
  const before=held?.dragging?held:null
  const [origin,follower]=before?[before.origin,before.tail]:drift(now)
  const angle=max(-.46,min(.46,origin+delta))
  const dt=max(.008,now-(before?.at??now))
  const velocity=before?mix(before.velocity,(angle-before.angle)/dt,1-exp(-14*dt)):0
  const tail=mix(follower,-.68*angle,1-exp(-8*dt))
  held={at:now,angle,tail,origin,velocity:max(-1.4,min(1.4,velocity)),dragging:true}
 }
 function hanging(t,a){
  const touch=max(0,t-ringAt),pull=side*.21*exp(-.87*touch)
  const land=out(0,1.29,a),swing=pull*sin(4.4*touch)+.044*sin(t*1.63)+.027*cos(t*.85)+.27*exp(-1.15*a)*sin(4.2*a)
  const end=pull*.55*sin(4.4*touch-.51)+.065*sin(t*1.63-.85)+.12*exp(-a)*cos(4.2*a)
  const [lean,tail]=drift(t)
  return [186,-327*(1-land)-5,swing+lean,end+tail]
 }
 function drawBag(g,end,cord=1){
  const bag=art.sachet,w=234,h=351,pivot=238
  g.save()
  g.strokeStyle='#fa9d4a';g.lineWidth=2.6
  g.beginPath();g.moveTo(0,32-70*cord);g.lineTo(0,32);g.stroke()
  g.drawImage(bag,0,0,bag.width,bag.height*pivot/h,-w/2,25,w,pivot)
  g.translate(0,pivot+25);g.rotate(end)
  g.drawImage(bag,0,bag.height*pivot/h,bag.width,bag.height*(1-pivot/h),-w/2,-.5,w,h-pivot+.5)
  g.restore()
 }
 function pouch(t,a,lent){
  c.drawImage(art.garden,0,0,750,422)
  glow(94,252,85,'#ffc050',.22+.13*sin(t*2))
  const [x,y,swing,end]=hanging(t,a)
  stack(x,y,1,swing)
  glow(0,156,172,'#ffb84b',.4+.1*sin(t*1.3))
  if(!lent)drawBag(c,end)
  shine(0,79,8,.5+.48*sin(t*1.55))
  for(let j=0;j<24;j++){
   const u=(t*.129+j/24)%1,b=t*.51+u*9+j*.23
   const x=sin(b)*(70+53*u),y=250-u*221
   shine(x,y,1+j%4,sin(PI*u)*.87)
  }
  c.restore()
  mote(t,0)
 }
 function finale(t,age,i,delay,items,entry){
  valley(t,.2+.025*sin(t*.19),1)
  paper(t,1)
  if(!items){
   const h=max(0,age-delay),s=min(W/1590,H/900),enter=out(0,1.12,h)
   stack(.22*W,H*(.673-.212*enter)+H*.008*sin(t*.96),s*(.21+.79*enter),.05*(1-enter),enter)
   pageant.dial(t,0,0,.814)
   c.restore()
   stack(0,0,1,0,enter)
   puppet.project(t,[pageant.pet(.228*W,.443*H+13*s*sin(t*1.25),W*.291,-.119+.072*sin(t*1.43)),
    pageant.fish(.124*W,.344*H+9*s*cos(t*1.14),W*.146,-.28+.084*sin(t))],0,pageant.gaze,W,H)
   c.restore()
  }
  if(i===9&&items&&entry<1.25&&!reduced){
   const path=q=>xy(.015+.245*q,.91-.47*q+.08*sin(q*tau))
   const q=smooth(0,1.24,entry)
   stack(0,0,1,0,sin(PI*q));wake(t,path,q,.31,1,-.51);c.restore()
  }
 }
 function scene(t,i,age,delay,items,entry){
  if(i<2){
   c.save();c.scale(W/1600,H/900)
   if(i===0)pageant.greet(t,age,false)
   else pageant.pass(t,age)
   c.restore();mote(t,0)
   return
  }
  if(i===9){finale(t,age,i,delay,items,entry);return}
  c.save();c.scale(W/750,H/422)
  // Hold the text plane steady. Ease the illustration out behind the
  // players, preserving the anchors for the moon, blossoms and lanterns.
  if(i>=2&&i<=5){
   const near=i<=3
   const dz=i%2?0:1-out(.08,1.88,age)
   const ax=near?182:544,ay=near?178:206
   const s=1.026+.117*dz+.013*sin(.36*t)
   stack(ax,ay,s)
   c.translate(-ax+1.8*sin(t*.41),-ay+1.5*cos(t*.33))
   if(near)night(t,i===3,age)
   else plum(t,i===5,age)
   c.restore()
  }
  if(i>=2&&i<=5){
   c.save();c.scale(750/1600,422/900)
   pageant.answers(t,i,age)
   c.restore()
  }
  if(i===6)hearth(t,age)
  if(i===7)desk(t)
  if(i===8)pouch(t,age,items?.lent)
  c.restore()
 }
 function paint(t,age,i,delay,prev,items,entry){
  pageant.update(t)
  const direct=i===1&&delay<1
  const draw=()=>scene(t,i,direct?100:age,delay,items,entry)
  if(!prev||age>=1.04){draw();return}
  scene(t,prev.i,prev.age+age,prev.delay,prev.items,prev.age+age)
  const p=smooth(0,1.04,age)
  const edge=new Path2D()
  if(prev.i===1&&[2,7,9].includes(i)){
   // Unroll the selected scene at the position of its hanging picture.
   // The top and bottom rods trace the leading edges as the paper widens.
   const cx=W*({2:.582,7:.73,9:.878}[i]),cy=H*(i===7?.36:.41)
   const span=smooth(.19,1.03,age),drop=out(.13,.83,age)
   if(drop===0)return
   const w=mix(W*.062,max(cx,W-cx)+H*.066,span)
   const h=mix(H*.21,H*.75,drop)
   const bend=H*.065*sin(span*PI)
   for(const sign of [1,-1]){
    const x=cx+sign*w
    if(sign>0)edge.moveTo(x,cy-h)
    else edge.lineTo(x,cy+h)
    edge.bezierCurveTo(x+sign*bend,cy-sign*h*.23,x-sign*bend,cy+sign*h*.47,x,cy+sign*h)
   }
   edge.closePath()
   for(const sign of [-1,1]){
    const x=cx+sign*w
    shine(x,cy+sign*h*.58,H*.025,sin(span*PI))
   }
  }else if(i===2||i===6||i===9){
   // Lift the circle from the illustration.
   const x=W*(i===2?.22:i===6?.267:.5),y=H*(i===6?.73:.46)
   edge.arc(x,y,p*Math.hypot(max(W-x,x),max(H-y,y)),0,tau)
  }else{
   const sign=i===4||i===8?-1:1
   const x=(sign<0?W:0)+sign*W*(1.42*p-.21)
   edge.moveTo(x-sign*W*.13,0)
   edge.bezierCurveTo(x+sign*W*.26,H*.3,x-sign*W*.24,H*.57,x+sign*W*.13,H)
   edge.lineTo(sign<0?W:0,H);edge.lineTo(sign<0?W:0,0)
  }
  c.save();c.clip(edge);draw();c.restore()
  ink(edge,null,'#ffca6c99',H*.009*sin(p*PI));ink(edge,null,'#ffefb9',H*.002*sin(p*PI))
 }
 return {paint,plum,tug,hanging,drawBag,dragBag}
})()
