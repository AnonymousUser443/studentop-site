// These paintings use fixed contact points on the ground or table, with a
// separate, slightly faster camera for branches close to the lens.
const winterScenes=(()=>{
 const sets={earth:'soil',deer:'fir-hollow',reunion:'gate',feast:'banquet-table'}
 const subjects={earth:'earth',deer:'deer',rites:'reunion',visit:'reunion',ancestry:'reunion',
  dumpling:'feast',rice:'feast',spring:'spring',poem:'spring'}
 const beat={}
 function stir(scene){
  const key=subjects[scene],t=performance.now()/1000
  if(!key||reduced||t-(beat[key]??-100)<1.8)return
  beat[key]=t
  foley.cue(key==='reunion'?'bloom':key==='feast'?'pouch':'calendar',1)
 }
 function bind(){
  puppet.bind(14,art['winter-doe'],{lids:art['doe-lids'],rect:[1119,1405,180,158,160,112],
   eyes:[260,215,49,34,0,0,1,1]})
  puppet.bind(15,art['gate-plum'])
  puppet.bind(16,art['silk-lamp'])
  puppet.bind(17,art.worm)
 }
 function burrow(t,hit,entry,shift){
  const curl=bell(hit,.34,.21)-.24*bell(hit,1.02,.35)
  const late=bell(hit,.62,.28)-.21*bell(hit,1.33,.29)
  const x=960+shift*.165,y=444
  stack(x+224,y+157,1,-.075)
  atelier.shadow(c,0,1,213,1)
  atelier.shadow(c,-108,14,105,.82)
  c.restore()
  puppet.project(t,[[17,x,y,459,229.5,-.039]],0,pageant.gaze,1600,900,c,[curl,0,0,late])
  glow(x+151,y+93,156,'#ffac54',.087+.066*sin(1.39*t)+.156*late)
  // Snow falls only in the air above the cutaway. A tap frees a small shower.
  const wind=.53*cos(t*.79)+.42*sin(t*1.73)
  const bx=1654+shift*1.1+53*entry,by=-71-33*entry
  stack(bx,by,1,.024*wind-.052*curl)
  c.drawImage(art['red-buds'],-602,-35,630,315);c.restore()
  for(let i=0;i<48;i++){
   const f=flakes[i+37],burst=i>=27
   const v=burst?range(.072+f.d*.51,1.72+f.x*.86,hit):(t*(.093+f.d*.105)+f.y)%1
   if(v<=0||v>=1)continue
   const px=burst?bx-519+f.x*361-106*v:653+967*f.x-95*v
   const top=burst?by+225-141*f.x:-15
   const py=mix(top,330+37*f.d,burst?v*v:v)
   stack(px+24*sin(7*v+f.p),py,1,0,sin(PI*v)**.62)
   disc(0,0,1.7+3.1*f.d,'#fffcec')
   if(i%4===0)shine(0,0,7+5*f.d,.9)
   c.restore()
  }
 }
 function shadeOnSnow(x,y,rx,ry,alpha,angle=-.1){
  stack(x,y,1,angle,alpha);c.scale(rx,ry)
  disc(0,0,1,shade(0,0,1,'#194961de','#41688679','#42628800'));c.restore()
 }
 function forest(t,a,hit,entry,shift){
  const startled=bell(hit,.32,.18)-.6*bell(hit,.55,.13)
  const listen=bell(hit,.68,.43)
  const lower=bell(a,3.6,1.21)+.59*bell((a+1.4)%13.6,8.61,1.71)
  const bow=-.167*lower+.049*listen+.019*sin(.92*t)-.027*pageant.gaze[1]
  const flick=.22*startled+.142*bell((t+1.12)%6.69,2.97,.16)-.09*bell((t+1.12)%6.69,3.19,.18)
  const x=997+shift*.23+18*entry,y=161,w=474,h=w*1405/1119
  shadeOnSnow(x+328,719,238,34,.4)
  for(const [u,v] of [[.313,.962],[.423,.961],[.599,.931],[.851,.922]])shadeOnSnow(x+w*u,y+h*v,32,5.5,.92)
  puppet.project(t,[[14,x,y,w,h]],0,pageant.gaze,1600,900,c,[bow,flick,0,startled])
  // Transform the muzzle in the same neck space as the weighted mesh.
  const dx=-338,dy=-201
  const noseX=x+w*(435+dx*cos(bow)-dy*sin(bow))/1119
  const noseY=y+h*(511+dx*sin(bow)+dy*cos(bow))/1405
  for(let j=0;j<5;j++){
   const v=((t+.094*j)%3.51)/1.86
   if(v>1)continue
   const px=noseX-11-96*v+6*sin(v*4+j),py=noseY+7+18*sin(v*PI)-44*v-.42*j*j
   stack(px,py,1,-.27,sin(v*PI)*.19);c.scale(1,.52)
   disc(0,0,14+43*v,shade(0,0,14+43*v,'#fff7df','#f5fcff73','#edffff00'));c.restore()
  }
  const ax=773+shift*.68+29*entry
  shadeOnSnow(ax+199,768,191,19,.53,.054)
  c.drawImage(art['fallen-antler'],ax,601,383,190)
  shine(ax+269,748,10+12*soundField.hit,.29+.29*cos(t*2.1))
  if(hit<2.51){
   const p=out(.07,1.87,hit)
   for(let i=0;i<18;i++){
    const f=flakes[93+i],v=range(f.y*.55,1.83+f.y*.59,hit)
    shine(ax+112+189*f.x-49*v,767-209*(.27+f.d)*v,4+10*f.d,sin(v*PI)*.92)
   }
   glow(ax+112+p*187,744,111,'#ffcb69',sin(PI*p)*.38)
  }
 }
 function courtyard(t,hit,entry,shift){
  const wind=sin(1.26*t)+.33*sin(t*2.34)
  const tug=bell(hit,.49,.29)-.46*bell(hit,1.06,.31)
  const lamps=[]
  for(let i=0;i<2;i++){
   const x=i?1365:912,y=i?253:301,h=i?257:219,w=h*2/3
   const angle=.039*wind+.021*cos(t*1.57+i)+(.11-.036*i)*tug
   const lx=x-.41*h*sin(angle),ly=y+.39*h
   glow(lx,ly,w*1.68,'#ff751f',.37+.088*sin(1.87*t+i)+.29*soundField.bass+.24*tug)
   if(art['silk-lamp'])lamps.push([16,x-w*.5,y,w,h,angle,.5,.03])
  }
  if(lamps.length)puppet.project(t,lamps,0,pageant.gaze,1600,900,c,[0,.73,0,tug])
  for(const [x,y] of [[912,393],[1365,352]])glow(x,y,81,'#ffb34b',.23+.073*wind+.21*tug)
  glow(1198,661,251,'#ffae4c',.096+.068*cos(.93*t)+.15*soundField.swell)
  for(let j=0;j<23;j++){
   const f=flakes[j+36],v=(f.x+t*.103)%1
   shine(1039+301*f.y+v*34,728-284*v,2.3+5*f.d,.54*sin(PI*v))
  }
  const bx=shift*.93+22*entry-191,by=-94+6*cos(.91*t)-42*entry
  puppet.project(t,[[15,bx,by,1851,1041,.0086*wind,1,.08]],0,pageant.gaze,1600,900,c,[0,0,0,tug])
  // The wind dislodges a few petals from the branch nearest the audience.
  for(let j=0;j<18;j++){
   const f=flakes[j+69],burst=j>=7
   const v=burst?range(.17+.44*f.y,2.53+f.x*1.23,hit):(f.y+t*(.059+.046*f.d))%1
   if(!v||v>=1)continue
   const x=1201+f.x*386-(186+206*f.d)*v+47*sin(v*8+f.p)
   const y=22+215*f.y+v*(733+68*f.d)
   stack(x,y,5+f.d*9,f.p+v*8,.9*sin(PI*v)**.57);c.scale(.16+.84*cos(13*v+f.p),1)
   ink('M0 0Q-1.36-1.1-.26-1.84L0-1.62L.36-1.84Q1.29-1.01 0 0',j%3?'#fff3d8':'#ea704c','#ffd28e',.062);c.restore()
  }
 }
 function vapor(t,x,y,h,j){
  const v=(t*.203+j*.217)%1
  const turn=sin(j*1.2+t*.95+v*3.68)
  stack(x+17*sin(t*1.28+j*3.17),y,1,turn*.069,.31*sin(PI*v))
  const y0=-h*(v+.02),sw=39*turn
  const plume=new Path2D()
  plume.moveTo(0,0)
  plume.bezierCurveTo(17,y0*.33,sw-49,y0*.35,sw,y0*.63)
  plume.bezierCurveTo(sw+51,y0*.82,sw*1.65,y0*.84,sw*.63,y0)
  plume.bezierCurveTo(sw+24,y0*.83,sw+78,y0*.82,sw+21,y0*.65)
  plume.bezierCurveTo(sw-25,y0*.36,34,y0*.43,0,0)
  const silk=c.createLinearGradient(0,0,0,y0)
  silk.addColorStop(0,'#ffe9bb00');silk.addColorStop(.32,'#fff6d0b3')
  silk.addColorStop(.67,'#fffdf4eb');silk.addColorStop(1,'#fffceb00')
  ink(plume,silk);c.restore()
 }
 // Cache the two focal planes. The padded edges let the glaze and fine gold
 // rim soften naturally without clipping when the camera crosses the table.
 const soft=new Map()
 function dish(im,x,y,w,h,r,focus){
  if(focus<=.001){c.drawImage(im,x,y,w,h);return}
  const pad=r*3
  if(!soft.has(im)){
   const plate=document.createElement('canvas')
   plate.width=w+pad*2;plate.height=h+pad*2
   const brush=plate.getContext('2d')
   brush.filter='blur('+r+'px)'
   brush.drawImage(im,pad,pad,w,h)
   soft.set(im,plate)
  }
  const layer=soft.get(im)
  c.save()
  if(focus<.999){
   c.globalAlpha*=1-smooth(.45,1,focus)
   c.drawImage(im,x,y,w,h)
   c.restore();c.save()
  }
  c.globalAlpha*=focus
  c.drawImage(layer,x-pad,y-pad)
  c.restore()
 }
 function family(t,hit,entry,shift,pan,q,index){
  const ping=bell(hit,.71,.46)
  const a=shift*.29+pan*.031,b=shift*.57+pan*.091
  const plateX=498+a-16*entry,bowlX=936+b+14*entry
  const far=1-smooth(-170,-9,pan),near=smooth(8,89,pan)
  stack(-251*q,-58*q,1,0,1-smooth(.04,.77,q))
  atelier.shadow(c,plateX+293,581,297,.94)
  atelier.shadow(c,plateX+312,616,219,.67)
  dish(art.jiaozi,plateX,309,566,368,11,far)
  for(let j=0;j<4;j++)vapor(t,plateX+175+69*j,467,161+64*ping,j)
  c.restore()
  if(q>0&&index!==2){
   serve(t,index,shift,0,4,q,[bowlX+326.5,779,653]);return
  }
  stack(-612*q,-32*q,1,0,1-smooth(.23,.79,q))
  atelier.shadow(c,bowlX+327,699,314,1)
  atelier.shadow(c,bowlX+335,728,241,.65)
  dish(art.tangyuan,bowlX,344,653,435,9,near)
  for(let j=0;j<6;j++)vapor(t,bowlX+221+j*41,516,249+122*ping,j+8)
  glow(bowlX+287,465,123,'#fdf1c6',.083+.066*soundField.swell)
  c.restore()
  if(hit<2.65){
   for(let j=0;j<16;j++){
    const f=flakes[j+34],v=range(.04+.67*f.x,1.31+f.d,hit)
    const x=(j%2===0?plateX:bowlX)+190+278*f.y+v*49*sin(v*5.7+j)
    const y=(j%2===0?458:512)-v*(122+101*f.x)
    shine(x,y,5+11*f.d,sin(PI*v)*.87)
   }
  }
 }
 const servings=['mutton','azuki','wine','wonton','tangyuan']
 // All four bowls share one mould. Cut through the soup with a curved edge
 // so the painted plum branches on the rim stay registered throughout.
 function refill(t,before,after,w,h,u){
  const edge=mix(-.56,.56,u)*w
  const front=z=>edge+w*(.073*sin(z*6.6+u*4)-.047*z)
  const wave=new Path2D()
  wave.moveTo(-w,-h)
  for(let j=0;j<=41;j++)wave.lineTo(front(j/41),h*(j/41-1))
  wave.lineTo(-w,0);wave.closePath()
  const rest=new Path2D(wave);rest.rect(-w,-h,w*2,h)
  for(const [mask,img] of [[rest,before],[wave,after]]){
   c.save();c.clip(mask,'evenodd');c.drawImage(img,-w/2,-h,w,h);c.restore()
  }
  const light=sin(PI*u)
  glow(front(.26),-.72*h,147,'#fff6c7',.66*light)
  for(let j=0;j<4;j++)vapor(t,front(.26)-40+j*27,-h*.57,317,j+5)
  for(let j=0;j<17;j++){
   const f=flakes[j+79],z=.093+.38*f.x
   shine(front(z)+23*sin(f.p+4*u),h*(z-1)-59*u*f.d,4+12*f.y,light*.87)
  }
 }
 function serve(t,index,shift,travel,before=index,u=1,start){
  const k=Math.abs(travel)
  if(k>=1)return
  const wine=index===2,hot=index!==1&&!wine
  const x=mix(start?.[0]??1114,1114+shift*.44,u)+travel*(travel>0?784:619)
  const foot=mix(start?.[1]??752,752,u)-138*k+57*sin(PI*k)
  const w=mix(start?.[2]??708,wine?746:708,u),h=w*2/3
  stack(x,foot,1-.245*k,0,1-smooth(travel>0?.77:.42,travel>0?1:.81,k))
  atelier.shadow(c,18,-74,w*.47,.92)
  atelier.shadow(c,0,-33,w*.32,.85)
  if(before!==index&&u<1)refill(t,art[servings[before]],art[servings[index]],w,h,u)
  else c.drawImage(art[servings[index]],-w/2,-h,w,h)
  if(!wine){
   for(let j=0;j<(hot?6:3);j++)vapor(t,-135+55*j,-h*.66,hot?219:132,j+index*4)
  }
  // Small gilded shapes catch the light as the tray comes to rest.
  for(let j=0;j<3;j++){
   const v=(t*.238+j*.333)%1
   const px=wine?(j<2?-138+266*j:7):201*cos(PI*v)
   const py=wine?(j<2?-179:-456):-h*.73+86*sin(PI*v)
   shine(px,py,9+21*soundField.hit,.68*sin(v*PI)**8)
  }
  c.restore()
 }
 function table(t,hit,entry,shift,pan,s,part,step,a,answer){
  glow(1481,99,177,'#ffb731',.18+.086*cos(1.84*t))
  // Both cameras use the same table coordinates during a 24 <-> 25 move.
  // Track one porcelain bowl from the family dinner into the tasting scene.
  const from=wipe&&previous?.p.scene,to=current().scene
  const linking=(from==='rice'&&to==='flavors'||from==='flavors'&&to==='rice')&&shotAge()<1.53
  const p=linking?smooth(.08,1.48,shotAge()):1
  const q=answer?smooth(.29,1.56,step):linking?to==='flavors'?p:1-p:s==='flavors'?1:0
  const which=answer?3:linking?(to==='flavors'?0:previous.part):part
  if(q<1)family(t,hit,entry,shift,pan,q,which)
  if(q===1||q>0&&which===2){
   const swap=s==='flavors'&&!linking&&step<a-.1&&step<1.07
   const travel=swap?smooth(.027,1.044,step):1
   const last=(which+3)%4,exchange=which===2||last===2
   if(swap&&!exchange)serve(t,which,shift,0,last,travel)
   else{
    if(swap)serve(t,last,shift,-travel)
    serve(t,which,shift,1-q*travel)
   }
   if(swap&&exchange){
    for(let j=0;j<29;j++){
     const f=flakes[j+53],u=range(.29*f.d,.72+.34*f.y,step)
     const r=PI*(.06+.91*u),sx=1130+419*cos(r),sy=517+164*sin(r)
     shine(sx+59*sin(f.p),sy+83*cos(f.p),3+14*f.y,sin(PI*u)**1.46)
    }
   }
  }
  const buds=art['red-buds']
  stack(1620+shift*1.43+pan*.41+136*entry,609+64*entry+13*cos(t*.77),1,.029*sin(t*.76))
  c.drawImage(buds,-693,0,711,356);c.restore()
 }
 function thaw(t,hit){
  if(hit>3.21)return
  for(let j=0;j<5;j++){
   const f=flakes[25+j],v=range(.29*j,2.02+.29*j,hit)
   if(v<=0||v>=1)continue
   const x=1302-96*j,y=365+55*j
   stack(x,y,1,-.067,sin(PI*v)*.78)
   c.scale(1,.21)
   disc(0,0,13+146*v,null,'#fff8d8',2.25)
   disc(0,0,6+130*v,null,'#a3f6ff',3.55)
   c.restore()
   shine(x+v*78,y-12-83*v*f.x,7+12*f.d,sin(PI*v))
  }
 }
 function layers(key,t,a,entry,pan,s,part,step,answer){
  const hit=t-(beat[key]??-100),shift=pageant.gaze[0]*37+11*sin(t*.41)
  if(key==='earth')burrow(t,hit,entry,shift)
  if(key==='deer')forest(t,a,answer?step:hit,entry,shift)
  if(key==='reunion')courtyard(t,hit,entry,shift)
  if(key==='feast')table(t,hit,entry,shift,pan,s,part,step,a,answer)
  if(key==='spring')thaw(t,hit)
 }
 return {bind,layers,stir,interactive:s=>!!subjects[s],back:key=>art[sets[key]]}
})()
