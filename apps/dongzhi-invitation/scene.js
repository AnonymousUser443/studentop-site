// Winter night. Geometry is drawn in scene units, with one timeline shared by sound and picture.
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
// The fins are cubic splines with delayed tail motion. The moving ribs stay attached to the scales.
function koi(x,y,k,angle,t,shadow=false,flip=false){
 stack(x,y,k,angle)
 if(flip)c.scale(-1,1)
 const gold=shadow?'#f7cc80':'#fff0a6', edge=shadow?'#244c45':'#ffc065'
 const red=shadow?'#214641':'#be3218'
 const a=sin(t*5)*12, b=sin(t*5-.8)*16
 if(!shadow)glow(0,0,94,'#ff8528',.56)
 for(const j of [-1,1]){
   c.save();c.scale(1,j)
   const v=24+b*j
   ink('M-30 1 Q-56 '+(a*j)+' -80 '+(-v)+' Q-103 '+(-v-24)+' -122 '+(-v-12)+' Q-97 '+(-v-10)+' -98 -10 Q-70 '+(10+a*j)+' -30 1',red,edge,1.2)
   for(let i=0;i<4;i++)ink('M-38 0 Q-69 '+(a*j+i*4)+' -90 '+(-v-i*4+10)+' L-110 '+(-v-13),null,gold,.6)
   ink('M-23 -13 Q-57 -42 -78 -33 Q-63 -30 -50 -12L-32 1Z',red,edge,1)
   c.restore()
 }
 const color=shade(14,10,53,'#fffdd4','#ffbb4e','#ea4b18','#99181b')
 const body=new Path2D('M-50 0 C-22 -13 -10 -33 21 -23 Q46 -18 53 1 C40 30 -6 35 -50 0Z')
 ink(body,shadow?red:color,edge,1.8)
 c.save();c.clip(body)
 for(let i=-45;i<23;i+=11){
   ink('M'+i+' -31 q-14 33 0 61',null,gold,1)
   for(let j=-30;j<=24;j+=12)ink('M'+i+' '+j+'q12 7 0 13',null,gold,.8)
 }
 c.restore()
 ink('M24 -22 Q11 1 26 21',null,gold,1.8)
 ink('M12 8 Q-20 9 -31 '+(38+a*.45)+' Q-20 27 0 27 Q12 24 12 8',red,edge,1.4)
 ink('M10 10 Q-1 23 -19 29M9 13L-4 25',null,gold,.75)
 disc(33,-5,6.7,gold);disc(34,-5,4.2,'#44231d');disc(35,-6,1.6,'#fff6c2')
 ink('M47 -3 Q52 -4 55 0 Q57 3 49 4ZM50 4 Q31 21 54 33 Q61 36 59 30',null,edge,1.3)
 if(!shadow){glow(4,5,44,'#ffb226',.35);shine(17,11,8)}
 c.restore()
}
function windowPath(r,open,rotation){
 const p=new Path2D()
 // Five tangential lobes of a prunus blossom.
 for(let i=0;i<5;i++){
   const a=rotation+i*tau/5-PI/2, s=open*.483*r
   const rad=r-s, e=PI/5+Math.asin(s*sin(PI/5)/rad)
   p.arc(s*cos(a),s*sin(a),rad,a-e,a+e)
 }
 p.closePath();return p
}
function filigree(r,t,intensity){
 stack(0,0,r,t*.026,intensity)
 const gold='#ffdc90'
 for(const a of [1,1.028,1.16])disc(0,0,a,null,'#e4bc79aa',a===1?.007:.002)
 for(let i=0;i<80;i++){
   c.rotate(tau/80)
   ink('M0 -1.025V-'+(i%4?'1.046':'1.09'),null,gold,.0025)
   if(i%10===0){
     ink('M0 -1.05L.036 -1.126L0 -1.207L-.036 -1.126Z','#0b302b',gold,.004)
     ink('M0 -1.075L.015 -1.126L0 -1.176L-.015 -1.126Z',gold)
     for(let j of [-1,1]){
       c.save();c.scale(j,1)
       ink('M.038 -1.12 Q.12 -1.07 .23 -1.09 C.31 -1.1 .323 -1.035 .28 -1.044 C.243 -1.053 .277 -1.09 .283 -1.065',null,gold,.004)
       c.restore()
     }
   }
   if(i%10===5)disc(0,-1.115,.011,gold)
 }
 c.restore()
}
function branch(t){
 ink('M-245 -40Q-139 -76 -86 -115L-47 -115L-9 -144L-58 -110L-87 -108L-193 -21Z','#35574c')
 ink('M-177 -58L-143 -118L-143 -147 M-104 -106L-111 -143L-82 -168 M-124 -90L-78 -72L-34 -85',null,'#35574c',3)
 for(const [x,y,k] of [[-144,-118,10],[-110,-139,12],[-56,-112,15],[-95,-103,9],[-77,-73,13],[-39,-84,6],[-127,-85,7],[-30,-128,6],[-155,-41,20]]){
   stack(x,y,k,t*.02);ink(windowPath(1,.98,x),'#bb4c2c');disc(0,0,.24,'#fee694');c.restore()
 }
}
function roost(t){
 ink('M-220 138Q-128 147 -83 108T43 105L143 100L222 54L228 239L-207 232Z','#28554c')
 ink('M-200 171Q-152 127 -77 131Q-23 87 74 88Q138 85 218 51L215 212L-200 212Z','#0f3936','#b4a66e',1)
 ink('M-99 139Q-52 108 -21 109 Q19 103 4 127Q-9 141 -16 128Q-16 120 -10 121 M20 117Q81 84 140 97Q194 96 213 71',null,'#aa925a',1.4)
 ink('M-75 118Q-40 87 14 89Q78 88 122 78Q95 95 20 94Q-14 94 -75 118','#fcead0')
}
function spirit(x,y,size,power,shadow,t){
 const w=size*art.dragon.width/art.dragon.height
 stack(x,y)
 if(shadow)c.drawImage(art.silhouette,-w*.52,-size*.93,w,size)
 else puppet.companion(t,-w*.52,-size*.93,w,size)
 glow(-w*.067,-size*.67,size*.2,'#ffad20',power)
 shine(-w*.067,-size*.67,size*.093,power)
 c.restore()
}
function ribbon(t,k,angle,side,opacity){
 stack(W/2,H*.45,U/430*k,angle,opacity)
 c.scale(side,side)
 let path=new Path2D()
 for(let i=0;i<=130;i++){
  let f=i/130,x=f*880-440,y=118+sin(f*9+t)*37+sin(f*15-t*.6)*18
  path.lineTo(x,y)
 }
 for(let j=0;j<4;j++){
  c.translate(0,j===1?-12:4)
  ink(path,null,['#143e39','#c29450','#edc574','#3e7464'][j],[28,1.5,.7,3][j])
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

function posterBox(t){
 const zoom=1+.28*(1-out(6.38,8.49,t))+.015*sin(max(0,t-8)*.7)
 const w=(wide?max(.68*W,H*.75):max(W*1.06,.693*H))*zoom
 const x=wide?W*.726-w*.52:W*.5-w*.52
 const y=min(-1,(wide?H*.391:H*.365)-w*.514)
 return {x,y,w,mx:x+.625*w,my:y+.239*w,mr:w*.221}
}
function night(t){
 if(W/H<.83)c.drawImage(art.night,0,0,W,H)
 else{
   c.save()
   c.fillStyle='#051c1b';c.fillRect(0,0,W,H)
   const w=max(H*.7,W*.39)
   for(const side of [0,1]){
     const x=side?W-w:0
     c.save();c.beginPath();c.rect(x,0,w,H);c.clip()
     c.drawImage(art.night,x,side?0:H-w*1.5,w,w*1.5)
     const f=c.createLinearGradient(x,0,x+w,0)
     f.addColorStop(0,side?'#051c1b':'#051c1b00')
     f.addColorStop(.42,'#051c1b90');f.addColorStop(1,side?'#051c1b00':'#051c1b')
     fill(f);c.restore()
   }
   c.restore()
 }
 const fade=c.createLinearGradient(0,H*.52,0,H)
 fade.addColorStop(0,'#00181700');fade.addColorStop(.58,'#001b1d6b');fade.addColorStop(1,'#021312ca')
 fill(fade)
}
function cover(t,opacity){
 stack(W*.5,H*.36,U/430,-.018+.014*sin(t),opacity)
 glow(0,-15,260,'#eca441',.34)
 filigree(154,t,.89)
 disc(0,0,147,shade(-40,-46,213,'#fff4ca','#f4c975','#c46b32'),'#f3ce87',1.8)
 c.save(); c.beginPath();c.arc(0,0,146,0,tau);c.clip()
 branch(t)
 ink('M-185 33L-113 -5L-74 14L-38 -6L15 21L87 -19L163 0V163H-171Z','#b28a4b80')
 ink('M-178 41L-95 21L-63 44L30 22L123 39L163 0V163H-171Z','#6e7756b0')
 roost(t)
 c.restore()
 koi(-73+sin(t*.85)*9,1+9*cos(t*1.3),.86,-.44+sin(t)*.13,t)
 spirit(48,94,171,.12+.22*(1+sin(t*2.1)),false,t)
 shine(133,-91,12+6*sin(t*2));shine(-148,53,9+5*cos(t*1.4))
 c.restore()
}
function aperture(t){
 const collapse=smooth(5.14,5.99,t), birth=out(1,1.78,t), life=smooth(2.04,2.61,t)*(1-smooth(5,5.65,t))
 const box=posterBox(t)
 const link=smooth(5.91,6.88,t)
 const x=mix(W*.5,box.mx,link),y=mix(H*mix(.36,.45,smooth(0,.77,t)),box.my,link)
 const r=mix(U/430*(24+145*(1-smooth(0,.63,t))+birth*137+11*bell(t,1.28,.18)+life*13-collapse*115),box.mr,link)
 stack(x,y,r/170,0,smooth(.08,.45,t))
 glow(0,0,390,'#f99f27',.4+bell(t,1.2,.45)*.5)
 glow(0,0,237,'#ffdc72',.55+.4*cos(t*3))
 const shape=windowPath(170,birth*(1-collapse),1.6*(1-birth)+.1*sin(t*1.5))
 ink(shape,shade(-34,-41,228,'#fffdec','#fff8b9',life>.02?'#f2bd61':'#ffdf8b'),'#fff3b9',2)
 if(t<2.6){
   stack(0,0,1,0,1-smooth(1.51,2.52,t))
   for(let i=0;i<5;i++){c.rotate(tau/5);disc(0,-birth*81,170-birth*81,'#fffee95c','#fff7cb9e',1)}
   c.restore()
 }
 if(life>0){
   c.save();c.clip(shape);c.globalAlpha*=life
   const depth=out(2.08,3.6,t)
   stack(-45*(1-depth),0,1);branch(t);c.restore()
   for(let j=0;j<3;j++){
    stack((1-depth)*(j-1)*70,(1-depth)*60+8*j)
    c.beginPath()
    c.moveTo(-200,200)
    for(let i=-200;i<=200;i+=4)c.lineTo(i,35+j*15+sin(i*.03+j*3)*19+sin(i*.09+j*2)*7+sin(i*1.5)*2)
    c.lineTo(200,200);c.fillStyle=['#d29946','#918d56','#627956'][j];c.fill();c.restore()
   }
   stack(0,(1-depth)*96,1);roost(t);c.restore()
   spirit(48,94,148,bell(t,3.92,.3),true,t)
   c.restore()
 }
 if(t>3){
   stack(0,0,1,0,smooth(3.1,4.1,t)*(1-smooth(5,5.58,t)))
   spirit(48,94,148,.7*bell(t,3.95,.42)+.24,false,t)
   c.restore()
 }
 glow(0,0,240,'#fffede',bell(t,1.11,.36)+bell(t,5.76,.49))
 c.restore()
}
function procession(t){
 const fade=smooth(.96,1.14,t)*(1-smooth(5,5.68,t))
 if(fade===0)return
 stack(W/2,H*.45,U/430,0,fade)
 for(let j=0;j<2;j++){
   const phase=out(1.04,3.48,t),arrive=smooth(2.22,3.68,t),leave=smooth(4.37,5.78,t)
   const th=phase*5.9+PI*j-3.8
   const x=mix(cos(th)*(75+phase*143),j?-103:-40,arrive)+sin(t*3+j)*9-375*leave
   const y=mix(sin(th)*202,j?12:-63,arrive)+sin(t*2+j)*11-142*leave
   const a=mix(th+PI*.51,3.07+j*tau-.32*sin(t*2+j),arrive)+leave*.62
   if(t<3.2){
     stack(0,0,1,0,1-smooth(2.12,3.18,t))
     c.globalCompositeOperation='lighter'
     for(let i=0;i<45;i++){
       const l=i/45, h=th-l*2.08
       const p=new Path2D();p.ellipse(0,0,75+phase*143,202,0,h-.049,h)
       ink(p,null,'rgba(248,166,52,'+(1-l)*.56+')',2+4*(1-l))
       if(i%3===0)glow(cos(h)*(75+phase*143),sin(h)*202,27,'#f39a26',(1-l)*.48)
     }
     c.restore()
   }
   stack(x,y,(j?.57:.88)*(.35+phase*.65),a)
   c.scale(1,-1)
   for(let i=1;i<4;i++){
    const dy=sin(t*4+j+i*.35)*40
    ink('M-35 0 Q-115 '+dy+' -181 '+(10*i)+' T-325 '+(20+dy),null,i===1?'#fbc46372':'#fff1ac88',i===1?4:1)
   }
   koi(0,0,1,0,t+j,j===1)
   c.restore()
 }
 c.restore()
}
function hero(t){
 const {x,y,w,mx,my,mr}=posterBox(t)
 c.save()
 // Night, moon and painted backdrop share the same screen-space anchor.
 if(wide){

   fill('#041c1b');c.drawImage(art.winter,x,y,w,w*1.5)
   // The transition is painted over both the sky and the meshes below.
   c.save();c.globalAlpha=.22;c.globalCompositeOperation='lighter';night(t);c.restore()
 }else c.drawImage(art.winter,x,y,w,w*1.5)
 stack(x,y,w/1024);puppet.cast(t,w);c.restore()
 if(wide){
   const mask=c.createLinearGradient(x,0,x+w*.18,0)
   mask.addColorStop(0,'#041c1b');mask.addColorStop(1,'#041c1b00')
   fill(mask)
 }
 const grad=wide?c.createLinearGradient(0,0,W*.65,0):c.createLinearGradient(0,H*.34,0,H)
 grad.addColorStop(0,wide?'#031a1da8':'#06141800')
 grad.addColorStop(.33,wide?'#031a1d83':'#02171cca')
 grad.addColorStop(.65,wide?'#00181666':'#031a1fd4')
 grad.addColorStop(1,wide?'#011a1b00':'#001215e8')
 fill(grad)
 const opening=out(6.21,7.55,t)
 if(opening<1){
   const g=c.createRadialGradient(mx,my,mr*.65,mx,my,mr+opening*Math.hypot(W,H)*1.21)
   g.addColorStop(0,'#02151700');g.addColorStop(.76,'#041819b8');g.addColorStop(1,'#041515')
   fill(g,1-smooth(6.65,7.55,t))
 }
 glow(mx,my,mr*1.68,'#ffde7d',1-smooth(6.52,7.16,t)+.08)
 glow(x+.36*w,y+.43*w,.18*w,'#ff8623',.28+.14*sin(t*2.35)+.4*bell(t,7.3,.39))
 shine(x+.37*w,y+.47*w,w*(.017+.011*sin(t*1.9)),.86)
 c.restore()
}
function draw(t,idle=0){
 night(t)
 const s=t<0?idle:t+idle
 const curtain=smooth(0,.56,t)*(1-smooth(5.98,7.05,t))
 fill('#021415',curtain*.86)
 if(t<.58)cover(t<0?s:idle,1-smooth(0,.5,t))
 if(t>0&&t<7)aperture(t)
 if(t>1.65&&t<5.93){
   const a=smooth(1.65,2.8,t)*(1-smooth(4.94,5.93,t))
   ribbon(t,.88,-.27,1,a);ribbon(t,.96,-.38,-1,a)
 }
 if(t>0)procession(t)
 if(t>6.13){c.save();c.globalAlpha=smooth(6.13,6.78,t);hero(t);c.restore()}
 snow(s,t<0?.47:smooth(.94,1.66,t),1-.75*bell(t,.78,.34))
 burst(t,1.08);burst(t,6.67,.83)
 if(t>0&&t<9){
  fill('#ffefa3',.22*bell(t,1.14,.13)+.28*bell(t,6.72,.145))
  const sweep=range(7.38,8.47,t)
  if(sweep>0&&sweep<1)shine((wide?W*.26:W*.5)+U*(sweep-.5)*.8,H*(wide?.45:.723),U*.106,sin(PI*sweep))
 }
}
async function preload(projector=false){
 await Promise.all((projector?['zhiyan','figure','scarf']:['night','winter','zhiyan','figure','fish','scarf']).map(async id=>{
  const im=new Image()
  im.src='assets/'+id+'.webp';await im.decode();art[id==='zhiyan'?'dragon':id]=im
 }))
 const sil=document.createElement('canvas');sil.width=art.dragon.width;sil.height=art.dragon.height
 const pen=sil.getContext('2d');pen.drawImage(art.dragon,0,0);pen.globalCompositeOperation='source-in'
 pen.fillStyle='#1f4840';pen.fillRect(0,0,sil.width,sil.height);art.silhouette=sil
 for(const [name,src] of [['runnerLids','assets/figure-rest.webp'],['petLids','assets/zhiyan-rest.webp']]){
  const im=new Image();im.src=src;await im.decode();art[name]=im
 }
 if(!projector)puppet.init()
}
