// Tracks are analysed after encoding. All effects read the same media time,
// including after a pause, loop or seek. No microphone or streaming connection.
let responsive=true
const soundField={bass:0,swell:0,air:0,hit:0,notes:[]}
for(const value of Object.values(cueSheet))value.map=atob(value.map)
function sampleMusic(){
 const f=soundField
 f.bass=f.swell=f.air=f.hit=0;f.notes.length=0
 if(!responsive||muted||!volume||document.hidden||reduced)return
 for(const [key,audio] of Object.entries(music)){
  const data=cueSheet[key]?.map
  if(!data||!levels[key]||audio.paused)continue
  const t=audio.currentTime*25,n=Math.floor(t),q=t-n,k=sin(levels[key]*PI/2)**2
  const read=i=>(data.charCodeAt(i)||0)/255
  const val=i=>k*mix(read(4*n+i),read(4*n+i+4),q)
  f.bass+=val(0);f.swell+=val(1);f.air+=val(2)
  for(let j=n;j>=max(0,n-43);j--){
   const strength=k*read(4*j+3)
   if(strength<.16)continue
   const age=(t-j)/25
   f.hit=max(f.hit,strength*exp(-age*4.8))
   f.notes.push({age,strength,j})
  }
 }
}
const pools={
 pass:[200,323],reader:[510,185],solstice:[1230,387],dial:[1154,442],sunrise:[1170,590],
 reunion:[1391,401],rites:[1391,401],visit:[1374,386],ancestry:[1391,401],
 altar:[1365,363],procession:[1291,309],cards:[797,720],objects:[401,458],
 earth:[1255,628],deer:[1113,735],spring:[1125,592],shoes:[1143,531],
 count:[1157,436],song:[794,748],plum:[1051,334],writing:[800,739],hearth:[280,633],
 dumpling:[919,507],rice:[1195,609],flavors:[1330,584],quiz:[1250,594],
 gift:[963,567],paper:[1120,424],workshop:[1153,420],lantern:[1129,401],
 sachet:[400,319],poem:[1125,592],choice:[802,759],gallery:[1144,669],
 finale:[801,666],review:[800,674],triptych:[790,759]
}
function musicLight(t,s){
 const [x,y]=pools[s]||[800,450],{bass,swell,air,notes,hit}=soundField
 if(!notes.length&&!swell&&!bass&&!air)return
 if(s==='pass'&&elapsed()<8.6)return
 const city=['finale','review','choice','gallery','lantern'].includes(s)
 const water=city||s==='spring'||s==='poem'
 const holy=['dial','sunrise','count','paper','sachet','lantern'].includes(s)
 const radius=({dial:380,sunrise:295,count:347,paper:276,sachet:273,lantern:306})[s]
 const high=dayScenes.includes(s)
 glow(x,y,177+135*swell,'#ffad47',.14*bass+.15*hit)
 if(city){
  for(const side of [-1,1]){
   glow(800+side*605,604,250,'#ff9829',.26*bass+.11*hit)
   stack(800+side*302,753,1,0,.19*swell);c.scale(1,.119);glow(0,0,230,'#ffbb60');c.restore()
  }
 }
 if(holy){
  const cy=s==='sunrise'?449:y
  for(let j=0;j<2;j++){
   const q=t*.21+j*PI
   const arc=new Path2D()
   arc.arc(x,cy,radius+6,q-.46*(.2+swell),q)
   stack(0,0,1,0,.72*air+.22*hit)
   ink(arc,null,'#ffdf9e',2.1)
   shine(x+(radius+6)*cos(q),cy+(radius+6)*sin(q),8+18*hit)
   c.restore()
  }
 }
 for(const {age,strength,j} of notes){
  const f=flakes[j%flakes.length],u=age/1.76,p=out(0,1,u),a=strength*(1-u)**2
  if(water&&strength>.56){
   stack(city?800+(f.x-.5)*1230:x+330*(f.x-.5),city?723+145*f.y:y+75*f.y,1,0,.82*a)
   c.scale(1,.14);disc(0,0,30+p*198,null,city?'#ffda84':'#e3ffff',3)
   c.restore()
  }
  if(s==='finale'&&strength>.74){
   const fx=f.x<.5?91+f.x*630:1200+(f.x-.5)*590,fy=124+237*f.y
   stack(fx,fy,1,0,.92*a)
   for(let i=0;i<18;i++){
    const q=tau*i/18,r=(i%2?128:93)*p
    const dx=r*cos(q),dy=r*sin(q)+u*u*120
    const d=new Path2D();d.moveTo(dx,dy);d.lineTo(dx-23*(1-p)*cos(q),dy-23*(1-p)*sin(q))
    ink(d,null,'#ffd596',2.3);disc(dx,dy,2.5,'#ffedbe')
   }
   c.restore()
  }
  for(let i=0;i<4;i++){
   const b=flakes[(j+i*21)%flakes.length]
   const dx=(b.x-.5)*(140+443*p),dy=(b.y-.5)*125-(72+166*b.d)*p
   const px=x+dx+14*sin(t*1.5+i),py=y+dy
   if(high)disc(px,py,2+b.d,'#cb632d66')
   shine(px,py,(7+13*b.d)*(1-u),a*(.7+.56*air))
  }
 }
}