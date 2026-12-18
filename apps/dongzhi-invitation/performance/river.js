// One anchor per set. A lantern crossing the roller of a scroll uses
// these poses too, so it can land exactly on the mat in either direction.
function carpPose(i,t){
 const dock=1.044+.014*sin(.32*t)
 if(i===36)return [800+12*cos(t*.21)+pageant.gaze[0]*9+163*dock,
  450+7*sin(t*.38)+pageant.gaze[1]*6-102*dock-4*sin(t*1.75)-35*pageant.reaction(t),806*dock,0,0,0]
 if(i===38)return [238+30*cos(t*.72),707+23*sin(t),192,1,0,.67]
 if(i===40)return [403+81*sin(t*.61),752+24*cos(t*.89),279,1,1,.78]
}
// The same folded fish leaves the work mat, swims through the jade ring,
// carries a guest's letter and dives under the closing fireworks.
function riverLink(t,blend,from,to,oldPart,prevHit,hit,p,finalAge){
 if(from<32&&to<32)return
 const lit=i=>i===to?(part?festivalLight.lanternLevel(hit):0):(oldPart?festivalLight.lanternLevel(prevHit):0)
 const [dx,dy,bank]=to===40?festivalLight.riverFlight(t):[0,0,0]
 const phase=finalAge*.266-.69,heading=cos(phase)
 const dive=1-smooth(.008,.28,Math.abs(heading))
 const crossing=(from<=38&&to>=39)||(to<=38&&from>=39)
 const leaving=from===36||to===36
 const contact=leaving?pageant.reaction(t):0
 const [deskX,deskY]=carpPose(36,t)
 const fish=blend(i=>{
  if(i===36||i===38)return carpPose(i,t)
  if(i===37)return [1026+25*sin(t*.76),435+22*cos(t*.83)-55*lit(i)-41*pageant.reaction(t),666,1,0,-.79+1.58*lit(i)]
  if(i===40){const pose=carpPose(i,t);pose[0]+=dx;pose[1]+=dy;return pose}
  if(i===41)return [800+505*sin(phase),744+25*cos(2*phase)+116*dive,174+28*heading,1,heading>0?1:0,.72]
 },leaving||crossing?0:to===40?57:104)
 if(fish&&!craftFlight.carries(36)){
  const [x,y,w,air,turn,light,v]=fish
  const hop=leaving?sin(PI*air):0
  const push=smooth(.04,.43,air)*(1-smooth(.43,1,air))
  const ending=from===41&&to===41?1:to===41?p:from===41?1-p:0
  const duck=crossing?sin(p*PI)**3:0
  const flip=turn>.5
  const splash=max(dive*ending,duck)
  const yy=y-123*push+splash*(879-y)
  const response=pageant.reaction(t)
  const angle=.014*sin(t*1.76)+.087*air*cos(t*1.51)+.177*response+.334*hop*cos(PI*air)+(flip?-bank:bank)
  if(leaving&&air<1){
   atelier.shadow(c,deskX+69,deskY+116,336*(1+.35*push),v*(1-smooth(0,.43,air))*(.93-.34*contact))
  }
  if(hop>0){
   glow(x,yy,311,'#ffb441',hop*.43)
   for(let j=0;j<16;j++){
    const f=flakes[j],r=range(.23*f.x,1,air)
    const px=x+(f.x-.32)*w*.88+32*sin(5*r+f.p)
    const py=deskY+112-r*(180+202*f.d)
    shine(px,py,5+f.y*18,sin(PI*r)*.84)
   }
  }
  if(splash>.01){
   stack(x,810,1,0,splash);c.scale(1,.142)
   glow(0,0,168,'#ffb34e',.77)
   for(let j=0;j<3;j++)disc(0,0,32+33*j+38*splash,null,'#ffdc8c',2.8)
   c.restore()
  }
  const hide=crossing?duck:max(splash,from!==to&&from!==36&&to!==36?bell(turn,.5,.135):0)
  const alpha=v*(1-smooth(.41,.965,hide))
  if(alpha>.001){
   const tilt=splash?sin(splash*PI)*(crossing?(p>.5?.67:-.67):.53*sin(phase)*Math.sign(heading)):0
   stack(0,0,1,0,alpha)
   if(flip){c.translate(2*x,0);c.scale(-1,1)}
   glow(x,yy,w*.43,'#ffb042',.087+(.18+.062*sin(t*1.85))*max(0,light)+.33*hop)
   puppet.project(t,[atelier.carp(x,yy,w,angle+tilt)],response,pageant.gaze,1600,900,c,
     [air,light,0,pageant.reaction(t-.17)+.83*hop])
   glow(x,yy,w*.192,'#ffae32',.034+.096*soundField.bass+.14*soundField.hit+.13*max(0,response))
   c.restore()
   if(to===36)pageant.blessing(x,yy,285)
  }
 }
 // A pair of lotus lanterns frames the work and ascends to either side of the photograph.
 for(const sign of [-1,1]){
  const lotus=blend(i=>({
   37:[1130+sign*234,661,27],38:[sign<0?96:934,sign<0?731:770,54],39:[800+sign*638,594,92],
   40:[800+sign*735,151,86],41:[800+sign*672,425,144]
  })[i],74)
  if(lotus){
   const [x,y,w,v]=lotus
   pageant.lotus(t,x,y+39*sin(.59*t+sign),w,v)
   glow(x,y,w*1.4,'#ff9c31',v*soundField.bass*.26)
  }
 }
}
