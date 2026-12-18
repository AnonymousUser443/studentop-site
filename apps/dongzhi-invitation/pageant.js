// All distances use the same 1600 × 900 stage. The camera approaches the
// mountain planes along z. The sky is at infinity and the framing hills pass last.
const pageant=(()=>{
 const gaze=[0,0]
 let target=[0,0],last=0,gesture=-50,softLamp,lookAt=0,touch=[0,0]
 function point(e){
  if(reduced)return
  const b=world.getBoundingClientRect()
  target=[(e.clientX-b.left)/b.width*2-1,(e.clientY-b.top)/b.height*2-1]
  last=performance.now()/1000
 }
 function update(t){
  const follow=1-exp(-6*clamp(t-lookAt))
  lookAt=t
  for(let j=0;j<2;j++)gaze[j]+=(target[j]*(1-smooth(1.3,3.1,t-last))-gaze[j])*follow
 }
 function respond(){
  const t=performance.now()/1000
  if(reduced||t-gesture<1.32)return false
  gesture=t;touch=[...target];return true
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
 const reaction=t=>smooth(0,.135,t-gesture)*(bell(t-gesture,.33,.21)-.24*bell(t-gesture,.73,.17))
 // A tap catches a golden thread from the lantern. The tail follows the
 // remembered contact point even when the gaze has moved on.
 function blessing(x,y,w,width=1600,height=900){
  const h=performance.now()/1000-gesture
  if(reduced||h<0||h>1.59)return
  const tx=width*(1+touch[0])/2,ty=height*(1+touch[1])/2
  const length=Math.hypot(tx-x,ty-y),unit=min(width,height)/650
  const rise=min(.28*height,.32*length+w*.23)
  const point=u=>[mix(tx,x,u)+rise*.23*sin(u*tau),mix(ty,y,u)-rise*sin(PI*u)]
  const head=out(.016,.83,h),tail=smooth(.13,1.06,h)
  if(head>tail){
   const thread=new Path2D()
   for(let i=0;i<=39;i++)thread.lineTo(...point(mix(tail,head,i/39)))
   stack(0,0,1,0,sin(PI*min(1,h/1.06)))
   ink(thread,null,'#f3b34469',4.7*unit);ink(thread,null,'#fff7c3',1.4*unit)
   shine(...point(head),unit*22,.93)
   c.restore()
  }
  for(let i=0;i<24;i++){
   const f=flakes[65+i],u=range(.28*f.x,1.12+.46*f.d,h)
   if(u<=0||u>=1)continue
   const [a,b]=point(f.x)
   const px=a+w*u*(f.d-.5)*.75,py=b+w*(u*u*.44-u*f.y*.57)
   const k=sin(PI*u)*.94
   if(i%3===0)shine(px,py,unit*(5+f.d*10),k)
   else{
    stack(px,py,unit*(4+4*f.y),u*5+f.p,k)
    c.scale(cos(u*8+f.p),1)
    ink('M0 -1Q1.36-.34 0 1Q-1.36-.34 0-1',i%4?'#ecad43':'#ce4221','#fff6c3',.18);c.restore()
   }
  }
  glow(x,y,w*.55,'#ffbd51',.48*bell(h,.41,.24))
 }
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

 // The two gold rings turn in opposite directions. A short train of petals
 // marks the early acceleration, leaving just a few glints during a hold.
 function corona(t,x,y,k,turn,energy){
  dial(t,x,y,k,turn)
  if(reduced)return
  stack(x,y,k,-.084*t-.71*turn)
  for(let i=0;i<8;i++){
   c.rotate(PI/4)
   const r=398+energy*(45+36*sin(i*5+t*1.8))
   stack(0,r,1+.76*energy,t*.28+i,.58+.28*sin(t*.93+i))
   for(let p=0;p<5;p++){
    c.rotate(tau/5)
    ink('M0 0Q-10 -11 0 -14Q10 -11 0 0',i%3?'#f8be57':'#ef7955','#fff2c5',.9)
   }
   disc(0,0,2,'#fff9dc')
   c.restore()
  }
  c.restore()
 }
 // A narrow side of the fabric flashes gold as it rolls. Keep phase tied
 // to distance travelled, so replay, skip and a slow device trace the same arc.
 function ribbon(u,lane){
  const phase=lane*1.82
  const lift=sin(PI*u),reach=out(0,.29,u),fall=smooth(.56,.99,u)
  const w=lane===0?51:lane===1?35:19
  const edge=(q,side)=>{
   const a=5.45*q+5.8*u+phase
   const twist=sin(4.7*q-5.1*u+phase)
   const y=520-158*q+238*fall+142*sin(5.3*u+.36*q)+
      (80+lift*126)*sin(a)+46*cos(2*a+.7)+390*(1-reach)
   return [-260+2140*q,y+w*(.44+lift)*side*twist*(.68+.32*sin(a*1.35))]
  }
  const cloth=new Path2D(),rim=new Path2D()
  for(let j=0;j<=80;j++){
   const q=j/80
   cloth.lineTo(...edge(q,1));rim.lineTo(...edge(q,1.035))
  }
  for(let j=80;j>=0;j--)cloth.lineTo(...edge(j/80,-1))
  cloth.closePath()
  const sheen=c.createLinearGradient(2300-2100*u,0,-1100*u,420)
  const dyes=[['#119888','#6af5db','#108977'],['#e64424','#ffb057','#ef4e32'],['#ffd56c','#fff3bb','#ffac49']][lane]
  for(let i=0;i<=4;i++)sheen.addColorStop(i/4,dyes[[0,1,2,1,0][i]]+'da')
  ink(cloth,sheen,'#fff0b6',2.9)
  ink(rim,null,'#dc9636',1.6)
  c.save();c.clip(cloth)
  c.fillStyle='#fff7cfbf'
  for(const f of flakes){
   const q=(f.x+.19*u)%1
   const [x,y]=edge(q,2*f.y-1)
   const r=1+3*f.d
   c.fillRect(x,y,r,.64*r)
   if(f.d>.58)c.fillRect(x+6,y+2,.9*r,r*.4)
  }
  c.restore()
  // A small flock of folded paper birds rides the fold of the top ribbon.
  if(lane===0)for(let j=0;j<4;j++){
   const q=.15+u*.79-j*.043
   const [x,y]=edge(q,-1.32),[nx,ny]=edge(q+.002,-1.32)
   stack(x,y-18-18*sin(u*6+j),1.11-j*.12,Math.atan2(ny-y,nx-x),lift)
   ink('M-31 -15L-2 -9L22 0L-11 4L-24 17L-21 3L-9 -2Z','#ffffec','#ffe193',.96)
   ink('M-21 3L-9 -2L22 0L-11 4Z','#ffdf91')
   c.restore()
  }
  for(let j=0;j<4;j++){
   const q=(u*.62+j/4)%1
   shine(...edge(q,1),12+6*cos(phase+q*7),.89)
  }
 }
 function peak(x,base,w,dir,alpha=1){
  if(x+w*.5<0||x-w*.5>1600||alpha<=0)return
  stack(x,base,1,0,alpha);c.scale(dir,1)
  place(art.peaks,0,0,w,0,1)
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
 function greet(t,a,launch=false){
  const push=launch?smooth(.02,1.26,a):0
  const approach=launch?0:1-out(0,2.55,a)
  const dx=14*sin(t*.36)+gaze[0]*26
  const x=650+dx*.83+51*approach,y=63+6*sin(t*.72)+gaze[1]*7
  const w=1180,h=w*art.host.height/art.host.width
  const fx=x+w*.224+8*cos(t*1.54),fy=y+h*.325+12*sin(t*1.54)
  const tap=reaction(t)
  if(!launch)sky(t,dx*.16)
  if(!push){
   stack(800,421,1+.081*approach);c.translate(-800,-421)
  }else c.save()
  if(!launch){
   corona(t,1180+dx*.41,359+6*sin(t*.51),1.455+.024*cos(.35*t),0,0)
   skyLamps(t,1600,850,dx*.61,true)
  }
  const layers=[[0,x+1080*push,y+145*push,w,h]]
  c.globalAlpha*=1-smooth(.26,.96,push)
  if(!launch){
   layers.push(pet(1396+dx*1.31+24*cos(t*.74),687+20*sin(t*1.28)-36*tap,414,-.11+.079*sin(t*1.21)),
     fish(fx-17*tap,fy-65*tap,294,.089*sin(t*1.39)-.29*tap))
  }
  puppet.project(t,layers,tap+push,gaze)
  if(!launch)blessing(fx-17*tap,fy-65*tap,294)
  shine(fx-4,fy+67-39*tap,13+31*tap+55*push,.51+.21*sin(t*2)+tap+push)
  ground(t,dx*1.38+push*280,973+26*approach+238*push)
  lotus(t,1558+dx*1.52+340*push,443+51*cos(t*.67)+160*approach,110)
  lotus(t,51+dx-340*push,104+25*sin(t*.79)-175*approach,79)
  c.restore()
  if(!launch)foreground(t,(a%18-6)/6.6,1)
 }
 // After the mountain pass, bring the same host into focus before tracking
 // left. Keep the fish attached to his fingertips throughout the pullback.
 function landing(t,a){
  const rise=smooth(4.74,6.54,a),pull=smooth(7.02,8.72,a)
  const dx=sin(t*.31)*17+gaze[0]*21
  const cx=800-360*pull+dx,cy=359+6*sin(t*.69)+4*gaze[1]+136*(1-rise)
  const width=523+1390*rise-819*pull+24*sin(t*.42)
  const h=width*art.host.height/art.host.width
  const x=cx-width*.442,y=cy-h*.393
  const tap=reaction(t)
  const fx=x+width*(.224+.006*cos(t*1.54)-.017*tap),fy=y+h*(.325-.079*tap+.014*sin(t*1.54))
  const alpha=smooth(4.99,5.74,a)
  if(alpha>0){
   stack(0,0,1,0,alpha)
   corona(t,cx-dx*.54,cy,width*.00117+.015*cos(t*.51),.32*(1-pull)-.61*(1-rise),1-pull)
   skyLamps(t,1600,900,dx*1.12)
   glow(cx-width*.201,cy+width*.11,width*.36,'#ffd788',.39-.14*pull)
   puppet.project(t,[[0,x,y,width,h]],tap,gaze)
   glow(fx,fy+width*.063,width*.122,'#ffc552',.24+.17*(1-pull))
   // The lower edge of the portrait disappears in moving cloud, even while
   // it is still small and distant. Keep the fingers and face clear.
   const mist=c.createLinearGradient(0,y+.67*h,0,y+.985*h)
   mist.addColorStop(0,'#fff4dc00');mist.addColorStop(1,'#fff4dc')
   c.fillStyle=mist;c.fillRect(0,y+.67*h,1600,max(0,920-y-.67*h))
   c.restore()
  }
  return [fx,fy,width*.22,.094*sin(t*1.39)-.27*tap]
 }
 // Shared projected and handheld flight. Fixed music marks in seconds:
 // 1.125 first drum, 3.915 pass, 6.72 face, 7.425 silk and scrolls, 9 settle.
 const route=(a,small=false)=>{
  const p=range(1.12,5.84,a)
  const x=613+435*p+139*sin(tau*p-.25)-320*smooth(.65,.925,p)
  const y=414-128*sin(PI*p*2.58-.5)+52*sin(PI*p*4.25)
  const w=(small?234:360)+(small?75:142)*sin(PI*p)
  return [x,y,w,-.38*cos(PI*p*2.58-.5)+.17*cos(PI*p*4.25)]
 }
 function passage(t,a,handheld=false,portrait=false){
  const p=range(1.13,5.98,a),u=smooth(.14,1.38,a),sweep=smooth(1.31,2.86,a)
  const blend=handheld?.blend??1
  const dx=14*sin(t*.36)+gaze[0]*26
  const [x,y,w,bank]=route(a,portrait)
  if(blend>0){
   const zoom=1+.27*sin(p*PI)
   stack(800,450,zoom,.025*sin(p*tau),blend);c.translate(-800,-450)
   sky(t,dx*.16-108*sin(p*tau)*sin(p*PI))
   c.restore()
  }
  if(a<2.86){
   const cx=mix(1180+dx*.41,800,u)-1550*sweep,cy=mix(359+6*sin(t*.51),431,u)
   const k=1.455+.024*cos(.35*t)+.845*bell(a,.84,.39)-.43*sweep
   stack(0,0,1,0,blend)
   corona(t,portrait?mix(594,cx,.31)-840*sweep:cx,cy,portrait?.62*k:k,1.28*u+.27*sweep,sin(u*PI)+.42*u)
   glow(cx,cy,798,'#ffdf85',.46*bell(a,.92,.33))
   c.restore()
  }
  if(a<5.81){
   stack(0,0,1,0,blend*(1-smooth(4.44,5.81,a)))
   skyLamps(t+6*p,1600,900,dx*.61-1280*p,true);c.restore()
  }
  if(a<1.26&&!handheld)greet(t,a,true)
  const end=handheld?handheld.end:landing(t,a)
  // Medium crags travel behind the silk. A second range crosses in front
  // of the first stream and the fish stays clear of the near silhouettes.
  const vista=smooth(1.22,2.23,a)*(1-smooth(4.7,5.69,a))
  if(vista>0){
   peak(1910-2010*p,731,906,-1,.65*vista)
   peak(3000-2180*p,743,795,1,.76*vista)
   peak(1190-2370*p,924,1178,1,.89*vista)
   stack(0,0,1,0,vista)
   ribbon(p,1)
   peak(2370-3350*p,1016,1277,-1,.93)
   peak(3660-3520*p,1092+298*smooth(.71,1,p),1383,1)
   ribbon(p,0);ribbon(p,2)
   c.restore()
  }
  if(a>4.52&&!handheld){
   stack(0,0,1,0,smooth(4.52,5.35,a))
   const pull=smooth(7.02,8.72,a)
   ground(t,22*sin(t*.4)+gaze[0]*39,1080-111*pull,1.15+.24*(1-pull))
   c.restore()
  }
  const home=smooth(4.71,5.86,a)
  const k=handheld?smooth(0,1.19,a):out(0,1.36,a)
  const handX=650+dx*.83+1180*.224+8*cos(t*1.54)
  const handY=63+6*sin(t*.72)+gaze[1]*7+1180*art.host.height/art.host.width*.325+12*sin(t*1.54)
  const start=handheld?.fish??[handX,handY,294,.089*sin(t*1.39)]
  const fx=mix(mix(start[0],x,k)-(handheld?48:181)*sin(PI*k),end?.[0]??x,home)-97*sin(PI*home)
  const fy=mix(mix(start[1],y,k)-(handheld?73:137)*sin(PI*k),end?.[1]??y,home)+100*sin(PI*home)
  const size=mix(mix(start[2],w,k)+(portrait?32:285)*bell(a,.95,.41)*k,end?.[2]??w,home)
  const angle=mix(mix(start[3],bank,k)+.49*sin(tau*k),end?.[3]??bank,home)
  const layers=[]
  const leave=smooth(1.28,2.58,a),returning=smooth(6.65,8.74,a)
  const tap=reaction(t)
  if(a<2.58){
   const initial=handheld?.pet??[1396+dx*1.31+24*cos(t*.74),687+20*sin(t*1.28),414,-.11+.079*sin(t*1.21)]
   const move=handheld?blend:u
   layers.push(pet(mix(initial[0],portrait?631:1021,move)-1650*leave,
    mix(initial[1],portrait?325:383,move)+38*sin(4*a)*move,
    mix(initial[2],portrait?392:762,move),mix(initial[3],-.28+.079*sin(t*1.21),move)))
  }else if(returning>0&&!handheld){
   layers.push(pet(962-520*returning+gaze[0]*34+17*sin(t*.91),1174-498*returning+21*sin(t*1.63)-39*tap,
    524-107*returning,-.146+.098*cos(t*1.41)))
  }
  const trail=sin(p*PI)*(1-home)
  if(trail>.001){
   for(let j=0;j<31;j++){
    const d=(j/31+t*.64)%1
    const [px,py]=route(a-.53*d,portrait)
    shine(px-w*(.24+d*.7),py+sin(9*d+t*2)*59*d,3+9*flakes[j].d,trail*(1-d))
   }
  }
  layers.push(fish(fx,fy,size,angle))
  if(handheld)handheld.project(layers,tap,gaze)
  else puppet.project(t,layers,tap,gaze)
  if(!handheld&&a>8.7)blessing(fx,fy,size)
  shine(fx-.018*size,fy+.223*size,(.064+.061*tap)*size,.61+.29*cos(t*2))
  if(vista>0){
   peak(1970-4680*p,1404,1635,-1,vista)
   peak(4150-4510*p,1576,1600,1,vista)
   for(let j=0;j<4;j++){
    const q=p*1.9-.31*j
    if(q>0&&q<1){
     const lx=1480-1436*q+j*135,ly=722-566*q
     const clear=smooth(105,240,Math.hypot(lx-fx,ly-fy))
     lotus(t+j,lx,ly,54+158*q*q,vista*sin(PI*q)*clear)
    }
   }
   const aim=portrait?x:800
   for(const side of [-1,1]){
    const q=p*2.42-(side<0?.11:1.12)
    if(q>0&&q<1){
     stack(aim+side*(portrait?234:733)-q*94,1115-1440*q,1,.16*cos(t),sin(q*PI)*.91)
     place(softLens(),0,0,(portrait?166:264)+180*q);c.restore()
    }
   }
  }
  if(!handheld&&a>5.18){
   const pull=smooth(7.02,8.72,a)
   lotus(t,1490-800*pull+28*sin(.71*t),1230-498*pull+32*cos(t*.73),116,pull)
   foreground(t,((a-5.18)%18)/3.47,1)
  }
 }
 function answers(t,i,a){
  const intro=i%2?0:1-out(.11,1.51,a),yes=i%2?bell(a,.44,.34):0
  const dx=12*sin(t*.58)+gaze[0]*13,tap=reaction(t)+yes
  if(i<4){
   const x=104+dx-236*intro,y=176+8*sin(1.34*t)+73*intro
   const mark=i===3&&a>.23?2:1
   const reveal=i===2?smooth(.53,1.46,a):a<=.23?1-smooth(0,.23,a):smooth(.23,1.26,a)
   puppet.project(t,[[1,x,y,606,808,-.016+.016*cos(t*1.2),.5,.5,mark,reveal],
    fish(x+89,y+135+13*cos(t*1.82)-49*tap,202,-.19-.28*tap)],tap,gaze)
   blessing(x+89,y+135-49*tap,203)
   lotus(t,60+dx*2,795+24*sin(t),151)
  }else{
   const x=1349+dx+302*intro,y=679+25*sin(t*1.33)-42*tap
   puppet.project(t,[pet(x,y,446,-.084+.094*sin(t*1.17))],tap,gaze)
  }
 }
 return {point,update,respond,reset,greet,pass:passage,answers,route,dial,lotus,skyLamps,fish,pet,reaction,gaze,blessing}
})()
