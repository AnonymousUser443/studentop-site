// Winter gathering. Geometry is drawn in scene units, with one timeline shared by sound and picture.
const world = document.getElementById('world')
const c = world.getContext('2d', {alpha:false})
const {sin, cos, PI, min, max, sqrt, pow, exp} = Math, tau = PI*2
const art = {}
const clamp = n => min(1,max(0,n))
const range = (a,b,t) => clamp((t-a)/(b-a))
const smooth = (a,b,t) => {const v=range(a,b,t);return v*v*(3-2*v)}
const out = (a,b,t) => 1-(1-range(a,b,t))**3
const mix = (a,b,t) => a+(b-a)*t
const bell = (x,mid,w) => exp(-(((x-mid)/w)**2))
let W,H,U,wide
function resize(){
 W=world.clientWidth;H=world.clientHeight;U=min(W,H*.59)
 wide=W/H>=.8
 const ratio=min(devicePixelRatio||1,2.75,sqrt(2700000/(W*H)))
 world.width=Math.round(W*ratio);world.height=Math.round(H*ratio)
 c.setTransform(world.width/W,0,0,world.height/H,0,0);c.imageSmoothingQuality='high'
}
function ink(d,fill,line,width=1){
 const p=typeof d==='string'?new Path2D(d):d
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
}
function disc(x,y,r,color,line,width){
 const p=new Path2D();p.arc(x,y,r,0,tau);ink(p,color,line,width)
}
function shade(x,y,r,...colors){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
 return g
}
function glow(x,y,r,col,intensity=1){
 if(intensity<=0||r<=0)return
 c.save();c.globalAlpha*=clamp(intensity);c.globalCompositeOperation='lighter'
 c.fillStyle=shade(x,y,r,col+'de',col+'42',col+'00')
 c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function fill(s,a=1){
 if(a<=0)return
 c.save();c.globalAlpha*=clamp(a);c.fillStyle=s;c.fillRect(0,0,W,H);c.restore()
}
function stack(x,y,k=1,angle=0,opacity=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);c.globalAlpha*=clamp(opacity)
}
const star=new Path2D('M0 -1 Q.06 -.04 .68 0 Q.06 .04 0 1 Q-.06 .04 -.68 0 Q-.06 -.04 0 -1')
function shine(x,y,r,k=1){
 if(r<=0)return
 glow(x,y,r*1.6,'#ffae3c',k*.58)
 stack(x,y,r,.12,k);ink(star,'#fffad3');c.restore()
}
let seed=418
const random=()=> (seed=seed*16807%2147483647)/2147483647
const flakes=Array.from({length:175},()=>({x:random(),y:random(),d:random(),p:random()*tau}))
function snow(t,warm=0,opacity=1){
 c.save();c.globalAlpha*=opacity
 const a=c.globalAlpha
 for(const [i,f] of flakes.entries()){
   const d=f.d*f.d,b=i%3===0
   const y=((f.y+t*(.018+.091*d)+2)%1)*H
   const x=((f.x-.027*t*(.5+d)+sin(t*.83+f.p+d)*.045+10000)%1)*W
   const sz=(.5+2.8*d)*U/410
   c.globalAlpha=a*(.45+.29*sin(2*t+f.p))
   if(i%13===0)shine(x,y,sz*3)
   else if(i%11===1&&warm>.2){
     stack(x,y,sz*2.5,f.p+2*t,warm);c.scale(.66+.41*sin(f.p+3*t),1)
     ink('M0 -1Q1.1 -.5 0 1Q-1.2 0 0 -1','#ff6133');c.restore()
   }else if(i%8===0)glow(x,y,sz*3.5,'#ffe4ac',.78)
   else disc(x,y,sz*(b?.68:.51),b?'#ffc36a':'#fffae9')
 }
 c.restore()
}
function burst(t,at,strength=1){
 const v=range(at,at+1.75,t)
 if(v<=0||v>=1)return
 stack(W/2,H*.45,U/430,0,(1-v)**2*strength)
 for(const [i,f] of flakes.entries()){
   const theta=f.p+v*.18,r=42+(105+f.d*420)*(1-(1-v)**3)
   stack(r*cos(theta),r*sin(theta),1,theta)
   if(i%4===1)ink('M-2 0Q7 -9 17 1Q8 8 -2 0',i%3?'#fffbbd':'#fa7035')
   else ink('M0 0h'+(f.x*60*(1-v)+1),null,'#ffeabd',f.y*2+.2)
   c.restore()
 }
 c.restore()
}

// The phones and the stage use the same atlas. Extra scenery is only decoded
// for the projector. Literal URLs also work in the standalone HTML export.
async function preload(projector=false){
 const sources={
  host:'assets/keeper.webp',hostLids:'assets/host-rest.webp',carp:'assets/carp.webp',
  dragon:'assets/dragon.webp',dragonLids:'assets/dragon-rest.webp',jade:'assets/jade.webp',wheel:'assets/wheel.webp',
  peaks:'assets/peaks.webp',ridge:'assets/cloudbank.webp',lotus:'assets/lotus.webp'
 }
 if(projector)Object.assign(sources,{
  scholar:'assets/reader.webp',scholarLids:'assets/reader-rest.webp',
  page:'assets/calendar.webp',pouch:'assets/pouch.webp',longnight:'assets/night.webp',
  plum:'assets/plum.webp',hearth:'assets/hearth.webp',deskplate:'assets/studio.webp',
  garden:'assets/garden.webp',sachet:'assets/sachet.webp'
 })
 await Promise.all(Object.entries(sources).map(async ([key,src])=>{
   const im=new Image();im.src=src;await im.decode();art[key]=im
 }))
 if(projector){
  await document.fonts.load('64px Brush','一灯赴约冬至')
  puppet.printScroll()
 }
 if(!reduced)puppet.init()
}
function veil(horizontal,from,to,opacity=1){
 const g=horizontal?c.createLinearGradient(from,0,to,0):c.createLinearGradient(0,from,0,to)
 g.addColorStop(0,'#fff3da00');g.addColorStop(.77,'#fff3dae8');g.addColorStop(1,'#fff3da')
 fill(g,opacity)
}
function invitation(t,age,flight){
 const landing=age>=4.71
 const tween=landing?1-smooth(6.73,8.52,age):0
 const emerge=landing?smooth(4.71,6.48,age):1
 const {gaze,dial,lotus,fish,pet,skyLamps}=pageant
 const r=wide?min(W*.236,H*.455):min(W*.464,H*.244)
 const mx=wide?W*(.723-.2*tween):W*(landing?.586-.055*tween:.5),my=H*(wide?.468:landing?.28+.092*tween:.345)
 const push=landing?mix(-.64,(wide?.51:.23)*tween,emerge):0
 const tx=(sin(t*.41)+gaze[0]*1.36)*r*.033,ty=(cos(t*.58)+gaze[1])*r*.018
 const span=max(W*1.07,H*1.86),rise=span*9/16
 const blend=flight?.blend??0
 c.drawImage(art.jade,(W-span)*.5+tx*.33,(H-rise)*.53,span,rise)
 stack(mx,my,1+push,0,emerge*(landing?1:1-blend));c.translate(-mx,-my)
 dial(t,mx+tx*.56,my+ty*.4,r*(landing?1.27:1)/360,-.28*tween)
 skyLamps(t,W,H,tx)
 const tap=pageant.reaction(performance.now()/1000)
 if(!landing){
  const w=1.52*r
  const dragon=[mx+tx*1.7+r*.196,my+ty*1.6+r*.131,w,-.14+.067*sin(t*1.22)]
  const carp=[mx-r*.457+tx*.88,my-r*.248+sin(t*1.76)*r*.067,.689*r,-.23+.15*sin(t*1.43)]
  if(flight){
   flight.pet=flight.map(...dragon)
   flight.fish=flight.map(...carp)
  }else puppet.project(t,[pet(...dragon),fish(...carp)],0,gaze,W,H)
 }else{
  const w=wide?min(W*.869,H*1.29):min(W*1.62,H*.676)
  const h=w*art.host.height/art.host.width
  const x=mx-.446*w+tx,y=my-.39*h+ty+tween*.086*h
  const fx=x+w*(.224-.025*tap)+.006*w*cos(t*1.54),fy=y+h*(.325-.079*tap+.014*sin(t*1.54))
  const layers=[[0,x,y,w,h]]
  const size=w*(wide?.232:.22),angle=.08+.119*sin(t*1.26)-tap*.31
  if(flight)flight.end=flight.map(mx+(fx-mx)*(1+push),my+(fy-my)*(1+push),size*(1+push),angle)
  else layers.push(fish(fx,fy,size,angle))
  if(wide)layers.push(pet(mx+w*.209+1.7*tx,my+h*.276+ty*1.4,w*.324,.054*sin(t*1.3)))
  puppet.project(t,layers,tap,gaze,W,H)
  if(!flight)pageant.blessing(fx,fy,size,W,H)
  if(!flight)shine(fx-.005*w,fy+.055*w,.017*w*(.71+.27*sin(2*t)+tap),.91)
  if(!wide)veil(false,y+h*.64,y+h*.98)
  else if(y+h<H)veil(false,y+h*.81,y+h)
 }
 c.restore()
 // A thin layer of paper-coloured mist joins the crop to the live title.
 stack(0,0,1,0,1-blend)
 if(wide)veil(true,W*.52,W*.28,.89*(1-tween))
 else veil(false,H*(landing?.434:.516),H*(landing?.577:.681),1-.78*tween)
 const width=max(W*1.3,H*.86)
 c.drawImage(art.ridge,(W-width)*.5+tx*2,H-width/3+width*(wide?.05:.02),width,width/3)

 if(!wide){
   const sky=c.createLinearGradient(0,0,0,H*.137)
   sky.addColorStop(0,'#fff4df');sky.addColorStop(.39,'#fff4dfda');sky.addColorStop(1,'#fff4df00');fill(sky)

 }
 if(!wide)lotus(t,tx+.058*W,H*.453+sin(t*.67)*r*.11,r*.254)
 else lotus(t,W*.977+tx,H*.7+cos(t*.85)*r*.095,r*.365)
 c.restore()
}
function draw(age,idle=0){
 const t=reduced?0:idle+max(0,age)
 pageant.update(performance.now()/1000)
 // The phone follows the same flight in stage units. Enter the panorama
 // behind the cover and let the last two peaks pass in front of the portrait.
 if(age<=0||age>=6.35)invitation(t,age)
 else{
  const scale=max(W/1600,H/900)
  const center=pageant.route(age,!wide)[0]-(wide?0:47)
  const left=min(0,max(W-1600*scale,W/2-center*scale)),top=(H-scale*900)/2
  const blend=smooth(0,1.12,age)*(1-smooth(4.71,5.45,age))
  const flight={
   blend,
   map:(x,y,w,a)=>[(x-left)/scale,(y-top)/scale,w/scale,a],
   project(layers,tap,gaze){
    // Keep the GL buffer at viewport resolution when the portrait and the
    // travelling cast overlap. Only transform the sprite rectangles.
    const cast=layers.map(([part,x,y,w,h,...rest])=>[part,left+x*scale,top+y*scale,w*scale,h*scale,...rest])
    stack(0,0,1/scale);c.translate(-left,-top)
    puppet.project(t,cast,tap,gaze,W,H)
    c.restore()
   }
  }
  if(blend<1)invitation(t,age,flight)
  stack(left,top,scale)
  pageant.pass(t,age,flight,!wide)
  c.restore()
 }
 if(age>0&&age<7.09){
  burst(age,1.12,.49);burst(age,6.4,.34)
 }
 snow(t,.51,.66)
}
