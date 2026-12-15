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
  if(!reduced&&t-gesture>1.24)gesture=t
 }
 function foreground(t,phase,side){
  if(reduced||phase<0||phase>=1)return
  if(!softLamp){
   // Cache the out-of-focus optics once. Only the closest lamps enter this plane.
   softLamp=document.createElement('canvas')
   softLamp.width=412;softLamp.height=616
   const g=softLamp.getContext('2d')
   g.filter='blur(7px)';g.drawImage(art.lotus,30,36,352,540)
  }
  const x=side>0?1605:0,y=1280-1770*phase
  stack(x+side*92*sin(4*phase+t*.31),y,1,.13*cos(t),.81*sin(PI*phase))
  glow(0,0,386,'#ffcc66',.53)
  place(softLamp,0,0,316+117*phase)
  c.restore()
 }
 const reaction=t=>bell(t-gesture,.33,.21)-.24*bell(t-gesture,.73,.17)
 function place(img,x,y,w,r=0,py=.5){
  stack(x,y,1,r)
  const h=w*img.height/img.width
  c.drawImage(img,-w/2,-h*py,w,h)
  c.restore()
 }
 const ray=new Path2D('M0 -248Q-12 -273 0 -289Q12 -273 0 -248Z')
 const leaf=new Path2D('M0 -309C-10 -322 -10 -335 0 -349C10 -335 10 -322 0 -309ZM0 -349Q17 -315 43 -319Q21 -311 0 -349')
 const loop=new Path2D('M-76 -292Q-60 -306 -43 -297Q-34 -293 -35 -301Q-38 -308 -45 -305Q-46 -319 -23 -324L0 -354L23 -324Q46 -319 45 -305Q38 -308 35 -301Q34 -293 43 -297Q60 -306 76 -292')
 function dial(t,x,y,k,twist=0){
  stack(x,y,k,twist)
  glow(0,0,555,'#ffdd81',.82)
  disc(0,0,361,'#fff9dfaa','#ce954d',1.6)
  disc(0,0,350,'#2e756e','#ffe3a0',4)
  disc(0,0,330,null,'#88b898',19)
  disc(0,0,294,'#ffce6f','#fce6ad',6)
  disc(0,0,246,shade(-64,-102,333,'#fffccd','#ffe796','#f5a940'),'#fffae0',3)
  c.save();c.rotate(.036*t)
  for(let j=0;j<16;j++){
   c.rotate(tau/16)
   ink(loop,null,'#ffe3a6',1.45);ink(leaf,'#d6e4b9','#ecdb9c',.9)
   disc(0,-321,5,'#36726a','#ffefb8',1.6)
  }
  c.restore()
  c.save();c.rotate(-t*.055)
  for(let j=0;j<24;j++){
   c.rotate(tau/24)
   ink(ray,j%3?'#f7a447':'#468a7a','#fffae3',2)
   disc(0,-275,3.5,'#fff4c5')
  }
  c.restore()
  c.rotate(-.08*t)
  disc(0,0,375,null,'#bf9049',1.35)
  for(let j=0;j<8;j++){
   c.rotate(PI/4)
   disc(0,-375,7,'#eeb053','#ffebad',2);disc(0,-375,3,'#fffde0')
   shine(0,-375,j%2?13:24,.69+.29*sin(t*1.1+j))
  }
  c.restore()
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
 function fleet(t,dx,density=1,quiet=false){
  for(let n=0;n<24*density;n++){
   const f=flakes[n],p=(t*(.027+.026*f.d)+f.p)%1
   const x=((f.x*1700+60*sin(t*.39+n)+dx*f.d+17000)%1700)-50
   const opacity=quiet?smooth(605,770,x):1
   if(opacity>0)lotus(t+n,x,755-860*p,12+32*f.d,opacity*sin(p*PI)*.9)
  }
 }
 function ground(t,dx,y,zoom=1){
  const w=1880*zoom
  place(art.ridge,800+dx+24*sin(.31*t),y,w,0,1)
 }
 function sky(t,dx=0){
  c.drawImage(art.dawn,-55+dx+9*sin(.27*t),-31,1710,963)
 }
 function greet(t,a,launch){
  const response=reaction(t),push=launch?smooth(0,1.65,a):0
  const approach=launch?0:1-out(0,2.55,a)
  const dx=13*sin(t*.36)+gaze[0]*28
  stack(800,421,1+.51*push+.13*approach)
  c.translate(-800,-421)
  sky(t,dx*.16)
  dial(t,1262+dx*.38,354+7*sin(t*.42),1.14+.024*cos(.35*t),-.36*push)
  fleet(t,dx*.62,1,true)
  silk(t,826,686,1210,123,-.37,1.86,'#ee8d57af',48)
  const x=642+dx*.62+69*approach,y=54+8*sin(t*.72)+gaze[1]*7
  const w=1092,h=w*art.host.height/art.host.width
  const fishX=x+w*.164+8*cos(t*1.15),fishY=y+h*.409+14*sin(t*1.54)
  const petX=959+dx*1.32+32*cos(t*.74),petY=533+20*sin(t*1.28)
  puppet.project(t,[
   [0,x+w*.71,y+h*.503,617,206,-.37+.075*sin(t*1.37),.02,.62],
   [4,x,y,w,h],
   [5,petX,petY,390,390*art.soar.height/art.soar.width,-.075+.072*sin(t*1.21)]
  ],response+push,gaze)
  if(!launch){
   glow(fishX,fishY,162,'#ffb93b',.47+.1*sin(t*2))
   koi(fishX+28,fishY,1.26,.12+.09*sin(t*1.3),t)
  }
  ground(t,dx*1.4,1000+40*approach)
  silk(t,346,975,1600,85,-.188,.43,'#19867cdd',43)
  silk(t,546,961,1450,85,-.206,1.21,'#df492ed6',31)
  lotus(t,1570+dx*1.52,689+58*cos(t*.67)+240*approach,190)
  lotus(t,58+dx,105+25*sin(t*.79)-175*approach,88)
  c.restore()
  if(!launch)foreground(t,(a%18-6)/6.6,1)
  return [fishX+28,fishY]
 }
 function menu(t,a){
  const arrive=1-out(0,1.86,a)
  const dx=sin(t*.31)*23+gaze[0]*27
  sky(t,dx*.19)
  stack(426,359,1+.78*arrive)
  c.translate(-426,-359)
  dial(t,408+dx*.55,352,.94+.015*cos(t*.51),.33*arrive)
  fleet(t,dx,.56)
  silk(t,-206,468,1240,140,-.19,2.32,'#30a695bb',45)
  const x=153+dx,y=51+13*sin(t*1.24)
  puppet.project(t,[[0,x+316,y+184,465,154,-.49+.091*sin(t*1.75),.02,.66],
    [1,x,y,524,786,.023*cos(t*1.3)],
    [5,x-114,y+414+17*sin(1.9*t),306,306*art.soar.height/art.soar.width,-.07+.08*cos(t*1.74)]],reaction(t),gaze)
  koi(x+40,y+134+12*sin(t*1.42),1.16,-.26+.14*sin(t*1.7),t)
  ground(t,dx*1.72,977)
  silk(t,-105,787,1230,99,.08,2.7,'#ec633ace',29)
  lotus(t,675+dx*1.71,626+25*cos(t*.7),128)
  c.restore()
 }
 function wash(color,opacity){
  if(opacity<=0)return
  c.save();c.globalAlpha*=clamp(opacity);c.fillStyle=color
  c.fillRect(0,0,1600,900);c.restore()
 }
 function pass(t,a){
  if(a<1.64){
   const [x,y]=greet(t,a,true)
   const p=smooth(0,1.61,a)
   const u=mix(x,800,p)+sin(tau*p)*255,v=mix(y,450,p)-sin(PI*p)*216
   glow(u,v,240+650*p,'#ffc044',.76)
   if(p>.13){
    stack(0,0,1,0,smooth(.13,.47,p))
    dial(t,800,450,.26+2.85*p*p,1.26*p)
    c.restore()
   }
   koi(u,v,1.26+p*1.54,.12-1.4*p,t)
   wash('#fff6ce',smooth(1.26,1.64,a))
   return
  }
  if(a>=6.26){
   menu(t,a-6.26)
   wash('#fff8de',1-smooth(6.26,6.98,a))
   return
  }
  const p=(a-1.64)/4.62
  sky(t,-39*p)
  c.drawImage(art.scroll,-20-815*p,-85,2490,1040)
  fleet(t+8*p,-880*p)
  // Keep the sides and bottom of every plane outside the frustum, including
  // when the optical centre crosses a ridge. Alternate the exposed mountain face.
  for(let j=0;j<4;j++){
   const z=3.14-.71*j-p*2.55
   if(z<.24)continue
   const k=1.64/z,dir=j%2===0?1:-1
   const w=2040+930*k
   const x=800+dir*(.5*w-858)*(1-smooth(.48,1.65,k)) + 35*sin(6*p+j)
   stack(x,923+63*k,1,0,smooth(.24,.59,z)*(.56+.44*smooth(.49,1.1,k)))
   c.scale(dir,1)
   place(art.ridge,0,0,w,0,1)
   c.restore()
  }
  const drift=sin(PI*p),roll=cos(t*1.24)*.095
  silk(t,-180,552-103*p,2120,155,roll-.082,.41,'#129a89cc',94)
  silk(t,-220,582-54*p,2100,187,roll-.126,1.42,'#ef773eda',78)
  silk(t,-260,630-123*p,2120,132,roll-.145,1.86,'#ffc647be',39)
  // Keep its silhouette broad as it banks. The mountain camera overtakes
  // the fish mid-flight, then the fish surges ahead through the nearest silk.
  const x=565+552*p+209*sin(p*tau),y=387+154*cos(p*7.46)
  const bank=Math.atan2(-1149*sin(p*7.46),1880+724*cos(p*tau))
  koi(x,y,.91+.92*drift,bank,t)
  for(let j=0;j<4;j++){
   const q=p*1.82-.29*j
   if(q<0||q>1)continue
   lotus(t+j,j%2?500-658*q:1100+666*q,566-505*q,30+245*q*q,sin(PI*q))
  }
  foreground(t,(p-.06)*2.36,-1)
  foreground(t,(p-.47)*2.29,1)
  wash('#fff6ce',1-smooth(1.64,2.13,a)+smooth(5.42,6.26,a))
 }
 function answers(t,i,a){
  const intro=i%2?0:1-out(.11,1.51,a),yes=i%2?bell(a,.44,.34):0
  const dx=12*sin(t*.58)+gaze[0]*13,tap=reaction(t)+yes
  if(i<4){
   const x=255+dx-247*intro,y=306+11*sin(1.34*t)+102*intro
   puppet.project(t,[[0,x+216,y+132,348,116,-.4+.13*sin(t*1.51),.03,.58],
    [1,x,y,372,558,-.027+.023*cos(t*1.2)]],tap,gaze)
   koi(x+7,y+84+13*cos(t*1.82)-49*tap,.86,-.19-.28*tap,t)
   lotus(t,60+dx*2,795+24*sin(t),151)
  }else{
   const w=414,h=w*art.soar.height/art.soar.width
   const x=1157+dx+264*intro,y=545+25*sin(t*1.33)-42*tap
   puppet.project(t,[[5,x,y,w,h,-.084+.094*sin(t*1.17)]],tap,gaze)
  }
 }
 return {point,update,respond,greet,menu,pass,answers}
})()
