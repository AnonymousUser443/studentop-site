// Project the new scenes in the same 1600 × 900 coordinate system as the opening.
const $=id=>document.getElementById(id),stage=$('stage'),score=$('score')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let muted=false,ready=false,pos=0,started=0,stepAt=0,part=0,selected=-1,shown=false,card=-1,archive=false
const collected=new Set(),works=[],current=()=>program[pos]
const elapsed=()=>max(0,(performance.now()-started)/1000)
let wipe=false
const paintings={sunrise:'solstice',dial:'solstice',rites:'reunion',visit:'reunion',cards:'altar',ancestry:'reunion',objects:'altar',count:'deer',song:'spring',writing:'spring',dumpling:'feast',rice:'feast',flavors:'feast',review:'city',poem:'spring',triptych:'solstice',choice:'city',gallery:'city',finale:'city',lantern:'city'}
const oldScenes={greet:0,pass:1,reader:2,plum:5,hearth:6,paper:7,sachet:8}
const dayScenes='greet pass spring earth altar procession shoes plum dumpling rice flavors poem gift workshop'.split(' ')
function wash(light,side,weight=1){
 const col=light?'#fff1d6':'#04252e'
 const g=c.createLinearGradient(side===1?1600:0,0,side===1?600:1000,0)
 g.addColorStop(0,col+'f5');g.addColorStop(.54,col+'ce');g.addColorStop(1,col+'00')
 c.save();c.globalAlpha=weight;c.fillStyle=g;c.fillRect(0,0,1600,900);c.restore()
}
function photograph(t,a,key,s,cam,settled,part,hit){
 const im=key==='gift'?art['winter-window']:key==='workshop'?leaves.table:winterScenes.back(key)||art[key]||art.jade
 const entry=settled||s==='workshop'?0:1-out(.08,3.6,a),g=pageant.gaze
 const [shift,push]=cam
 const scale=1.044+entry*.094+push+.014*sin(t*.32)
 const dx=shift+12*cos(t*.21)+g[0]*9
 stack(800+dx,450+7*sin(.38*t)+g[1]*6,scale)
 c.translate(-800,-450)
 const answer=s==='quiz'&&(viewKey(current())===key?shown:previous?.shown)
 if(key==='plum'&&s==='quiz'){
  c.save();c.scale(1600/750,900/422)
  panorama.plum(t,answer,hit*2.45);c.restore()
 }else c.drawImage(im,0,0,1600,900)
 if(key==='gift'){
  glow(1459,64,186,'#ffb339',.12+.068*sin(1.83*t))
  atelier.present(t,a,entry)
 }
 if(key==='altar')glow(1372,353,260,'#ffbd5a',.24+.15*cos(t*.93))
 if(key==='deer')glow(369,687,270,'#ffad41',.25+.1*cos(t*.92))
 winterScenes.layers(key,t,a,entry,shift,s,part,hit,answer)
 if(answer&&(key==='solstice'||key==='jade')){
  const sun=key==='solstice'
  const x=sun?1145:1310,y=sun?168:267,p=out(.14,1.82,hit)
  glow(x,y,268,'#ffb136',p*(.36+.13*sin(1.74*t)))
  shine(x,y,(sun?78:139)*p,.64+.28*cos(1.51*t))
  if(hit<2.6)for(let i=0;i<23;i++){
   const f=flakes[i],u=range(.19+f.d*.61,1.77+f.x*.68,hit)
   shine(x+254*cos(f.p)*u,y+158*sin(f.p)*u,7+14*f.d,sin(PI*u))
  }
 }
 if(key==='spring'){
  for(let i=0;i<4;i++){
   const v=(i*.25+t*.158)%1
   stack(1124,601,1,-.126,sin(PI*v)*.64);c.scale(1,.23)
   disc(0,0,v*226+4,null,'#d3ffef',3);c.restore()
  }
  for(let j=0;j<14;j++)shine(894+594*flakes[j].x,498+288*flakes[j].y,3+8*flakes[j].d,max(0,sin(1.5*t+j*3))**5)
 }
 if(key==='workshop'||key==='shoes'){
  glow(key==='workshop'?980:1460,120,257,'#ffbc47',.22+.1*cos(t*1.9))
 }
 if(key==='city'){
  // The bridge stays still. Displace only the painted reflections on the river.
  const shore=751,band=5,ratio=im.height/900
  for(let j=0;j<30;j++){
   const y=shore+j*band
   const dx=(.34+j*.097)*(sin(2.1*t+y*.14)+.58*cos(t*1.76-y*.38))
   c.drawImage(im,0,y*ratio,im.width,(band+.48)*ratio,dx,y,1600,band+.48)
  }
  for(let j=0;j<13;j++){
   const f=flakes[j],x=45+1510*f.x,y=726+143*f.y
   stack(x,y,1,0,.31+.28*sin(t*2+j));c.scale(1,.074)
   glow(0,0,38+28*sin(t*1.6+j),'#ffb14a');c.restore()
  }
 }
 c.restore()
 if(['solstice'].includes(key)&&s!=='triptych'&&art.fir){
  stack(-78-158*entry+19*sin(.37*t)+g[0]*33,-88-90*entry+11*cos(.46*t),.38,.043*sin(t*.55)-.175)
  c.drawImage(art.fir,0,0,1600,900);c.restore()
 }
}
const solarNames='立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split(' ')
function instrument(s,a,t){
 if(s==='solstice'){
  const p=out(.64,6,a),theta=-2.51+1.88*p
  stack(805,591,.88)
  const arc=new Path2D()
  arc.arc(0,0,536,-2.51,-.63)
  ink(arc,null,'#ffda8b8c',2)
  const ray=new Path2D();ray.arc(0,0,536,-2.51,theta);ink(ray,null,'#ffd177',4)
  c.restore()
 }else if(s==='dial'){
  stack(1154,442,.86+.14*out(0,2,a),0,out(.12,1.34,a))
  disc(0,0,380,'#072f38ed','#ffc777',3);disc(0,0,369,null,'#cdab68',1)
  c.textAlign='center';c.textBaseline='middle'
  for(let j=0;j<24;j++){
   const q=(j-21)*PI/12-PI/2+(1-out(0,2,a))*.87
   stack(0,0,1,q+PI/2)
   ink('M0 -286V-264',null,j%3?'#dbb979':'#fff8d1',j%3?2:5)
   c.restore()
   stack(323*cos(q),323*sin(q),1)
   if(j===21){glow(0,0,70,'#f59023',.72);disc(0,0,38,'#ab331f','#ffdf89',2)}
   c.font='28px Brush';c.fillStyle=j===21?'#fffddd':'#fbe7bd';c.fillText(solarNames[j],0,0)
   c.restore()
  }
  pageant.dial(t,0,0,.63)
  c.restore()
 }else if(s==='sunrise'){
  stack(1170,449,1)
  disc(0,0,284,'#082c34ed','#fac77b',2);disc(0,0,302,null,'#ffdb94',1)
  for(let j=0;j<6;j++){
   const y=141-j*56
   c.save();c.globalAlpha=smooth(.5+.16*(5-j),1.23+.16*(5-j),a)
   if(j===0){glow(0,y,158,'#ed711e',.58+.14*cos(t*1.6));c.fillStyle='#ffb85c';c.fillRect(-150,y-14,300,28)}
   else{c.fillStyle='#fff1d1';for(const x of [-150,22])c.fillRect(x,y-14,128,28)}
   c.restore()
  }
  c.restore()
 }else if(s==='count'){
  stack(1157,436,1)
  disc(0,0,347,'#0a3039ed','#ffeeac',3)

  c.restore()
 }
}

function floatLights(t,a,s,hit,part){
 const finish=s==='finale',lit=s==='lantern'&&part>0
 if(finish)festivalLight.fireworks(t,a)
 const amount=finish?17+min(15,wall.count()):lit?15:5
 for(let j=0;j<amount;j++){
  const f=flakes[j%flakes.length],distance=.33+.67*f.d
  const x=48+1500*((f.x+Math.floor(j/flakes.length)*.475)%1)+38*sin(t*.34+j)
  const v=(t*(.026+.015*distance)+f.y)%1
  const from=lit&&j>=5?hit-(j-5)*.12:a-min(4,j*.13)
  const y=710-790*v+610*(1-out(0,4,from))
  const clearance=(s==='gallery'||s==='lantern')?mix(.21,1,smooth(500,892,x)):1
  const alpha=out(0,2,from)*sin(v*PI)*(x>382&&x<1218?.46:1)*clearance
  if(y<910&&alpha>0)pageant.lotus(t,x,y,32+distance**3*68,alpha)
 }

 if(s==='lantern'){
  const k=lit?festivalLight.lanternLevel(hit):0
  const x=1150+25*sin(t*.76),y=435+22*cos(t*.83)-55*k
  const pulse=lit?bell(hit,.61,.38):0
  const scale=.79+.047*pulse
  pageant.dial(t,x-45,y,scale,.32*k+.145*pulse)
  stack(x-45,y,1,0,.81-.56*k);disc(0,0,377*scale,'#082937');c.restore()
  // Keep the centre a shade cooler so that the lit silk and individual ribs read.
  stack(x-45,y,1,0,.74*k)
  disc(0,0,210,shade(0,0,210,'#0a3942','#104345bc','#083c4200'))
  c.restore()
  glow(x,y,347,'#ffb129',.19*k)
  if(lit)festivalLight.lightFish(t,x,y,hit)
 }
}
function projectFrame(now){
 stageLink(reduced?4:now/1000,reduced?60:elapsed(),reduced?60:max(0,(now-stepAt)/1000))
}
function paintScene(p,t,a,hit,part,cam,settled){
 const s=p.scene,v=oldScenes[s],key=viewKey(p)
 if(v!=null)panorama.paint(t,s==='plum'?hit:a,v,9,null,s==='sachet'?{lent:craftFlight.carries(38)}:null,a)
 c.save();c.scale(W/1600,H/900)
 if(v==null){
  pageant.update(t)
  photograph(t,a,key,s,cam,settled,part,hit)
  if(s==='finale'){
   const g=c.createLinearGradient(0,0,0,540)
   g.addColorStop(0,'#022530ad');g.addColorStop(1,'#01253500')
   c.fillStyle=g;c.fillRect(0,0,1600,540)
  }else if(['cards','objects','triptych','choice','writing','review','song'].includes(s)){
   c.fillStyle=s==='cards'||s==='objects'?'#052832da':'#032431b9';c.fillRect(0,0,1600,900)
  }else wash(dayScenes.includes(s),0,s==='quiz'?.95:s==='lantern'?.95:.78)
  if(['gallery','finale','lantern','choice'].includes(s))floatLights(t,a,s,hit,part)
  instrument(s,a,t)
 }else if(s==='reader'||s==='hearth'||s==='sachet'||s==='pass'){
  if(s!=='pass'||a>7)wash(dayScenes.includes(s),1,s==='pass'?.76*smooth(7,8.8,a):.75)
 }else wash(dayScenes.includes(s),0,s==='greet'?.33:.64)
 if(s==='paper'||s==='sachet')festivalLight.workbench(s,t,a,hit,part)
 c.restore()
 if(v==null){
  const cold=['deer','solstice','spring','reunion','procession','city','altar'].includes(key)
  snow(t*.55,cold?0:.44,cold?.62:.36)
 }

}
