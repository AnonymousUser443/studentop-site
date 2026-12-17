// The workbench carp is cut on its original contour, with separate dorsal
// fin, silk tag and double tail. Coordinates refer to a 360 × 202.5 proof.
const carpParts=[
 ['M209 60 Q219 32 248 45 Q231 45 231 59Z',214,56],
 ['M257 73 Q269 73 291 56 Q305 46 344 64 Q328 56 306 74 Q299 81 282 80 Q303 80 316 95 Q326 104 343 101 Q322 106 307 110 Q293 113 277 95 Q268 85 258 85Z',260,79],
 ['M194 98L203 99L206 123L194 124Z',199,100],
 ['M168 80 Q183 55 205 58 Q226 51 242 58 L258 66 Q269 73 262 88 L254 93 L248 97 L238 102 L250 114 Q236 117 226 104 Q185 103 168 80Z',217,79]
].map(([d,x,y])=>[new Path2D(d),x,y])
function paperCarp(t,x,y,w,wind,k){
 stack(x,y,w/176,-.16*wind,k)
 c.translate(-216,-79)
 for(const [i,[path,ax,ay]] of carpParts.entries()){
  stack(ax,ay,1,[.06,.21,.24,0][i]*sin(t*3-i)*wind);c.translate(-ax,-ay)
  c.clip(path);c.drawImage(art.workshop,0,0,360,202.5);c.restore()
 }
 c.restore()
}
function riverLink(t,blend,from,to,oldPart,prevHit,hit,p){
 if(from<32&&to<32)return
 const lit=i=>i===to?(part?out(0,.86,hit):0):(oldPart?out(0,.86,prevHit):0)
 const fish=blend(i=>{
  if(i===36){
   const scale=1.044+.014*sin(.32*t)
   return [800+12*cos(t*.21)+pageant.gaze[0]*9+160*scale,450+7*sin(t*.38)+pageant.gaze[1]*6-99*scale,782*scale,0,0]
  }
  if(i===37)return [1150+25*sin(t*.76),435+22*cos(t*.83)-55*lit(i)-41*pageant.reaction(t),723,1,1]
  if(i===38)return [321+39*cos(t*.72),684+29*sin(t),232,.91,1]
  if(i===39)return [779+23*sin(t*.69),795+12*cos(t*.84),142,1,1]
  if(i===40)return [433+81*sin(t*.61),752+24*cos(t*.89),312,1,1]
  if(i===41)return [773+492*sin(t*.27),747+39*cos(t*.54),171+41*cos(t*.27),.86,1]
 },from===36||to===36?0:122)
 if(fish){
  const [x,y,w,alpha,turn,v]=fish
  const u=Number(turn>=.49),lift=sin(turn*PI)
  const rise=smooth(.11,.73,turn)*(1-smooth(.73,1,turn))
  const yy=y-106*rise
  const turnEdge=bell(turn,.49,.116)
  stack(x,yy,1,0,v);c.scale(1-.90*turnEdge,1-.14*turnEdge);c.translate(-x,-yy)
  if(turn<1&&lift>0){
   const f=(to===36?1-p:p)
   paperCarp(t,x,yy,w,lift,(1-u)*smooth(0,.055,f))
   glow(x,yy,273,'#ffb441',lift*.66)
   for(let j=0;j<22;j++){
    const q=tau*j/22,r=(140+136*turn)
    shine(x+r*cos(q),yy+r*.66*sin(q),7+flakes[j].x*17,lift*.86)
   }
  }
  if(u>0){
   const response=pageant.reaction(t)
   stack(0,0,1,0,u*mix(from===37?.46+.54*lit(37):1,to===37?.46+.54*lit(37):1,p))
   if(to===41||from===41){
    const m=(to===41?p:1-p)+(to===41&&from===41?1-p:0)
    c.translate(x,0);c.scale(mix(1,Math.tanh(6*cos(t*.27)),m),1);c.translate(-x,0)
   }
   puppet.project(t,[pageant.fish(x,yy,w,.064*cos(t*1.51)-.19*response-.26*lift)],response,pageant.gaze)
   if(to===37&&!part)glow(x,yy,w*.22,'#ffb441',.07)
   glow(x,y,w*.23,'#ffba43',.14+soundField.bass*.26+soundField.hit*.32)
   c.restore()
  }
  c.restore()
  if(turnEdge>.01){
   glow(x,yy,372,'#ffad36',turnEdge*.82)
   shine(x,yy,163,turnEdge)
  }
 }
 // A pair of lotus lanterns frames the work and ascends to either side of the photograph.
 for(const sign of [-1,1]){
  const lotus=blend(i=>({
   37:[1130+sign*234,661,27],38:[403+sign*303,731,54],39:[800+sign*638,594,92],
   40:[800+sign*717,151,101],41:[800+sign*672,425,144]
  })[i],74)
  if(lotus){
   const [x,y,w,v]=lotus
   pageant.lotus(t,x,y+39*sin(.59*t+sign),w,v)
   glow(x,y,w*1.4,'#ff9c31',v*soundField.bass*.26)
  }
 }
}