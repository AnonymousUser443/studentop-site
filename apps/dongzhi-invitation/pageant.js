// All distances use the same 1600 × 900 stage. The camera approaches the
// mountain planes along z. The sky is at infinity and the framing hills pass last.
const pageant=(()=>{
 const gaze=[0,0]
 let target=[0,0],last=0,gesture=-50,softLamp
 function point(e){
  if(reduced)return
  const b=world.getBoundingClientRect()
  target=[(e.clientX-b.left)/b.width*2-1,(e.clientY-b.top)/b.height*2-1]
  last=performance.now()/1000
 }
 function update(t){
  for(let j=0;j<2;j++)gaze[j]+=(target[j]*(1-smooth(1.3,3.1,t-last))-gaze[j])*.094
 }
 function respond(){
  const t=performance.now()/1000
  if(reduced||t-gesture<1.32)return false
  gesture=t;return true
 }
 function reset(){
  gesture=-50;target=[0,0];gaze.fill(0)
 }
 function foreground(t,phase,side){
  if(reduced||phase<0||phase>=1)return
  const lamp=softLens()
  const x=side>0?1605:0,y=1280-1770*phase
  stack(x+side*92*sin(4*phase+t*.31),y,1,.13*cos(t),.81*sin(PI*phase))
  glow(0,0,386,'#ffcc66',.53)
  place(lamp,0,0,316+117*phase)
  c.restore()
 }
 function softLens(){
  if(!softLamp){
   // Cache the out-of-focus optics once. Only the closest lamps enter this plane.
   softLamp=document.createElement('canvas')
   softLamp.width=412;softLamp.height=616
   const g=softLamp.getContext('2d')
   g.filter='blur(7px)';g.drawImage(art.lotus,30,36,352,540)
  }
  return softLamp
 }
 const reaction=t=>bell(t-gesture,.33,.21)-.24*bell(t-gesture,.73,.17)
 function place(img,x,y,w,r=0,py=.5){
  stack(x,y,1,r)
  const h=w*img.height/img.width
  c.drawImage(img,-w/2,-h*py,w,h)
  c.restore()
 }
 function fish(x,y,w,angle=0){
  glow(x,y,w*.42,'#ffac41',.34)
  return [3,x-w*.739,y-w*.244,w,w*.5,angle,.739,.488]
 }
 function pet(x,y,w,angle=0){
  const h=w*art.dragon.height/art.dragon.width
  return [2,x-w*.5,y-h*.5,w,h,angle]
 }
 function dial(t,x,y,k,twist=0){
  stack(x,y,k,twist)
  glow(0,0,505,'#ffdf7e',.51)
  place(art.wheel,0,0,740,.025*t)
  disc(0,0,377,null,'#c08337',1.15)
  disc(0,0,383,null,'#fff7ce',2)
  c.rotate(-t*.061)
  for(let j=0;j<12;j++){
   c.rotate(PI/6)
   disc(0,-377,5,'#ffbb47','#fffae2',1.6)
   shine(0,-377,j%2?11:22,.56+.39*sin(t*1.63+j))
  }
  c.restore()
 }
 // Float the distant lanterns smoothly through the frame. Their speed and
 // parallax are determined by size, so none are locked to the sun wheel.
 function skyLamps(t,width,height,pan=0,quiet=false){
  const unit=min(width,height)
  for(let n=0;n<21;n++){
   const f=flakes[n],p=(t*(.022+.024*f.d)+f.p)%1
   const x=((f.x*width+unit*.051*sin(t*.39+n)+pan*f.d+width*12)%width)
   const opacity=quiet?smooth(.38,.54,x/width):1
   const k=unit*(.009+.022*f.d)
   stack(x,height*(1.02-1.13*p),k,.093*sin(t*1.05+n),opacity*sin(p*PI)*.84)
   glow(0,0,1.32,'#ffc25c',.71)
   ink('M-.48 -.55Q0 -.76 .48 -.55L.32 .55Q0 .66 -.32 .55Z','#ffa644','#ffdf80',.045)
   ink('M-.31 .53L-.13 -.48H.13L.31 .53Z','#ffd463')
   disc(0,.45,.16,'#fffbc3')
   c.restore()
  }
 }

 // Silk turns edge-on before exposing its reverse. The gold selvage follows
 // the width of the fabric. Motifs travel with the warp rather than the camera.
 function silk(t,x,y,w,h,rotation,phase,color,width){
  stack(x,y,1,rotation)
  const edge=(q,side)=>{
   const a=q*7.5-t*1.21+phase
   return [w*q,h*(sin(a)*.68+.31*sin(1.69*a+phase))+
    side*width*smooth(0,.12,q)*(1-smooth(.81,1,q))*(.55+.45*cos(q*4+phase))*(.11+.89*sin(a*.65-.75))]
  }
  const shape=new Path2D()
  for(let j=0;j<=88;j++)shape.lineTo(...edge(j/88,1))
  for(let j=88;j>=0;j--)shape.lineTo(...edge(j/88,-1))
  shape.closePath()
  ink(shape,color,'#ffe6a2',2)
  c.save();c.clip(shape)
  for(let j=0;j<95;j++){
   const f=flakes[j],q=(f.x+t*.092)%1
   disc(...edge(q,f.y*2-1),f.d*2.7,'#fff7bcbb')
  }
  c.restore()
  const thread=new Path2D()
  for(let j=0;j<=66;j++)thread.lineTo(...edge(j/66,1.2))
  ink(thread,null,'#cf9035',1)
  for(let j=0;j<3;j++){
   const p=(t*.104+j*.321)%1
   shine(...edge(p,1),8+4*sin(t+j),sin(p*PI))
  }
  c.restore()
 }
 function lotus(t,x,y,w,alpha=1){
  stack(x,y,1,.09*sin(t*1.66+x*.006),alpha)
  glow(0,0,w*.94,'#ffc04b',.42+.14*cos(t*2))
  const im=art.lotus,h=w*im.height/im.width,cut=.705
  c.drawImage(im,0,0,im.width,im.height*cut,-w/2,-h*.39,w,h*cut)
  stack(0,h*(cut-.39),1,.16*sin(t*1.88+x*.006-.7))
  c.drawImage(im,0,im.height*cut,im.width,im.height*(1-cut),-w/2,-.65,w,h*(1-cut)+.66)
  c.restore();c.restore()
 }
 function ground(t,dx,y,zoom=1){
  const w=1880*zoom
  place(art.ridge,800+dx+24*sin(.31*t),y,w,0,1)
 }
 function sky(t,dx=0){
  c.drawImage(art.jade,-55+dx+9*sin(.27*t),-31,1710,963)
 }
 function greet(t,a,launch){
  const push=launch?smooth(0,1.65,a):0
  const approach=launch?0:1-out(0,2.55,a)
  const dx=14*sin(t*.36)+gaze[0]*26
  stack(800,421,1+.4*push+.081*approach)
  c.translate(-800,-421)
  sky(t,dx*.16)
  dial(t,1180+dx*.41,359+6*sin(t*.51),1.455+.024*cos(.35*t),-.36*push)
  skyLamps(t,1600,850,dx*.61,true)
  const x=650+dx*.83+51*approach,y=63+6*sin(t*.72)+gaze[1]*7
  const w=1180,h=w*art.host.height/art.host.width
  const fx=x+w*.196+8*cos(t*1.15),fy=y+h*.296+12*sin(t*1.54)
  const tap=reaction(t)
  const layers=[[0,x,y,w,h],pet(1396+dx*1.31+24*cos(t*.74),687+20*sin(t*1.28)-36*tap,414,-.11+.079*sin(t*1.21))]
  if(!launch)layers.push(fish(fx-17*tap,fy-65*tap,294,.089*sin(t*1.39)-.29*tap))
  puppet.project(t,layers,tap+push,gaze)
  ground(t,dx*1.38,973+26*approach)
  lotus(t,1558+dx*1.52,443+51*cos(t*.67)+160*approach,110)
  lotus(t,51+dx,104+25*sin(t*.79)-175*approach,79)
  c.restore()
  if(!launch)foreground(t,(a%18-6)/6.6,1)
  return [fx,fy]
 }
 function menu(t,a){
  const arrive=1-out(0,1.86,a),dx=sin(t*.31)*21+gaze[0]*26
  sky(t,dx*.2)
  stack(426,359,1+.63*arrive)
  c.translate(-426,-359)
  dial(t,416+dx*.55,343,1+.015*cos(t*.51),.33*arrive)
  skyLamps(t,1600,900,dx)
  const x=64+dx,y=36+8*sin(t*1.24)
  const tap=reaction(t)
  puppet.project(t,[
    [1,x,y,692,692*4/3,.014*cos(t*1.3),.5,.5,1,smooth(.54,1.81,a)],
    pet(194+dx*1.4,621+20*sin(1.9*t)-39*tap,336,-.07+.08*cos(t*1.74)),
    fish(x+134,y+152+14*sin(t*1.42)-45*tap,203,-.21+.14*sin(t*1.7))
  ],tap,gaze)
  ground(t,dx*1.72,965)
  lotus(t,691+dx*1.71,692+25*cos(t*.7),125)
  c.restore()
 }
 function wash(color,opacity){
  if(opacity<=0)return
  c.save();c.globalAlpha*=clamp(opacity);c.fillStyle=color
  c.fillRect(0,0,1600,900);c.restore()
 }
 const route=p=>[554+520*p+170*sin(p*tau),389+127*cos(p*7.46)]
 function journey(t,p,portrait=false){
  const [x,y]=route(p)
  const bank=Math.atan2(-948*sin(p*7.46),2100+1068*cos(p*tau))
  const drift=sin(PI*p),roll=cos(t*1.24)*.084
  stack(800,450,1+.137*p,.026*sin(tau*p))
  c.translate(-800,-450)
  c.drawImage(art.jade,-47-386*p,-151,2150,1210)
  skyLamps(t+8*p,1600,900,-880*p)
  for(let j=0;j<3;j++){
   const z=2.76-.83*j-p*2.16
   if(z<.24)continue
   const k=1.5/z,dir=j%2===0?1:-1
   const w=1860+1160*k
   const x=800+dir*(.5*w-890)*(1-smooth(.53,1.91,k)) + 27*sin(6*p+j)
   stack(x,936+92*k,1,0,smooth(.24,.59,z)*(.51+.49*smooth(.49,1.1,k)))
   c.scale(dir,1)
   place(art.ridge,0,0,w,0,1)
   c.restore()
  }
  silk(t,-205,590-119*p,2150,145,roll-.082,.41,'#138d81ba',76)
  silk(t,-233,632-82*p,2180,166,roll-.126,1.42,'#ef773ec7',59)
  silk(t,-250,652-123*p,2180,135,roll-.145,1.86,'#ffc647aa',27)
  const size=portrait?193+119*drift:285+239*drift
  const layers=[fish(x,y,size,bank*.79)]
  const catchUp=smooth(.02,.4,p)*(1-smooth(.57,.99,p))
  if(catchUp>.001){
   const w=portrait?86+144*catchUp:100+251*catchUp
   layers.push(pet(1640-((portrait?1550:1590)-x)*catchUp+22*cos(t*1.8),y-(portrait?149:206)+34*sin(6*p),w,.16*sin(9*p)))
  }
  puppet.project(t,layers)
  c.restore()
  for(let j=0;j<4;j++){
   const q=p*1.82-.29*j
   if(q<0||q>1)continue
   lotus(t+j,j%2?455-577*q:1130+596*q,585-505*q,38+245*q*q,sin(PI*q))
  }
  if(portrait){
   for(const sign of [-1,1]){
    const q=p*2.37-(sign<0?.16:1.14)
    if(q>0&&q<1){
     stack(x+sign*(239-q*52),1040-1130*q,1,.12*sin(t),sin(q*PI))
     place(softLens(),0,0,132+148*q);c.restore()
    }
   }
   return
  }
  foreground(t,(p-.06)*2.36,-1)
  foreground(t,(p-.47)*2.29,1)
 }
 function pass(t,a){
  if(a<1.64){
   const [x,y]=greet(t,a,true)
   const p=smooth(0,1.61,a)
   const u=mix(x,800,p)+sin(tau*p)*216,v=mix(y,450,p)-sin(PI*p)*162
   glow(u,v,240+560*p,'#ffc044',.59)
   if(p>.13){
    stack(0,0,1,0,smooth(.13,.47,p))
    dial(t,800,450,.26+2.85*p*p,1.26*p)
    c.restore()
   }
   puppet.project(t,[fish(u,v,294+399*p,-.96*p)])
   wash('#fff6ce',smooth(1.26,1.64,a))
  }else if(a<6.26){
   journey(t,(a-1.64)/4.62)
   wash('#fff6ce',1-smooth(1.64,2.13,a)+smooth(5.68,6.26,a))
  }else{
   menu(t,a-6.26)
   wash('#fff6ce',1-smooth(6.26,6.98,a))
  }
 }
 function answers(t,i,a){
  const intro=i%2?0:1-out(.11,1.51,a),yes=i%2?bell(a,.44,.34):0
  const dx=12*sin(t*.58)+gaze[0]*13,tap=reaction(t)+yes
  if(i<4){
   const x=157+dx-236*intro,y=262+8*sin(1.34*t)+73*intro
   puppet.project(t,[[1,x,y,516,688,-.016+.016*cos(t*1.2),.5,.5,i===3?2:0,i===3?smooth(.03,.97,a):0],
    fish(x+99,y+80+13*cos(t*1.82)-49*tap,202,-.19-.28*tap)],tap,gaze)
   lotus(t,60+dx*2,795+24*sin(t),151)
  }else{
   const x=1349+dx+302*intro,y=679+25*sin(t*1.33)-42*tap
   puppet.project(t,[pet(x,y,446,-.084+.094*sin(t*1.17))],tap,gaze)
  }
 }
 return {point,update,respond,reset,greet,menu,pass,answers,journey,route,dial,lotus,skyLamps,fish,pet,reaction,gaze}
})()
