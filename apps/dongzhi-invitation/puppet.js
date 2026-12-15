// A small weighted mesh rig. Sprite coordinates are in reference pixels, not screen pixels.
const puppet=(()=>{
 const vs=`
 precision highp float;
 attribute vec2 uv;
 varying vec2 tex;
 uniform vec4 rect;
 uniform vec4 motion; // time, look X and Y, response to tap
 uniform vec2 pivot;
 uniform vec2 size;
 uniform float turn;
 uniform mediump int part;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float local(vec2 p,vec2 r){vec2 k=p/r;return exp(-dot(k,k));}
 void main(){
  tex=uv;
  float t=motion.x;
  float tap=motion.w;
  vec2 q=uv, look=motion.yz;
  float wind=sin(2.1*t);
  float breath=sin(t*1.88);
  if(part==0){
   // Collar pinned at left, flexing in two waves with different phases.
   float u=uv.x;
   float s=sin(3.2*t-7.5*u+uv.y);
   q.y+=pow(u,1.1)*(.115*s+.062*sin(5.2*t-10.*u)-.116*tap);
   q.x+=u*.022*cos(t*2.7-u*6.);
  }
  if(part==1){
   vec2 p=q*vec2(1024.,1536.);
   float shoulder=1.-smoothstep(395.,938.,p.y);
   p.y-=breath*6.5*shoulder;
   p.x+=4.*sin(1.6*t+.3)*shoulder;
   float head=(1.-smoothstep(375.,455.,p.y))*smoothstep(338.,445.,p.x);
   vec2 center=vec2(630.,415.);
   float nod=.036*sin(t*1.7)+look.x*.068+.055*tap;
   vec2 tilted=rot(nod)*(p-center)+center;
   p+=head*(tilted-p+vec2(look.x*8.,look.y*11.+2.5*breath+tap*12.));
   float curl=1.-smoothstep(55.,175.,p.y);
   p.x+=curl*(11.*sin(t*2.7+.5)+7.*cos(t*3.4)+tap*11.);
   p.y+=curl*5.*sin(t*2.6);
   float tassel=local(p-vec2(458.,365.),vec2(52.,52.));
   p.x+=tassel*9.*sin(3.55*t+.8);
   float hair=local(p-vec2(825.,232.),vec2(90.,123.));
   p.y+=hair*(7.*sin(4.1*t-p.x*.025)+5.*wind);
   float arm=(1.-smoothstep(272.,490.,p.x))*(1.-smoothstep(655.,800.,p.y));
   vec2 elbow=vec2(430.,520.);
   vec2 wrist=vec2(296.,520.);
   vec2 moved=rot(.038*wind+tap*.078-look.y*.057)*(p-elbow)+elbow;
   moved+= (1.-smoothstep(270.,356.,p.x))*(rot(.035*sin(2.1*t-.6)+tap*.066)*(p-wrist)+wrist-p);
   p+=arm*(moved-p);
   p.y+=local(p-vec2(894.,845.),vec2(142.,220.))*12.*sin(3.*t-.02*p.x);
   q=p/vec2(1024.,1536.);
  }
  if(part==2){
   float k=1.-smoothstep(.12,.92,uv.y);
   q.x+=k*(.033*sin(t*2.8-uv.y*6.)+.021*cos(3.9*t+uv.x*7.));
   q.y+=k*(.045*sin(2.5*t-uv.x*8.)+.021*sin(t*4.6-uv.x*12.));
   q.y+=.013*sin(3.6*t+uv.x*12.)*smoothstep(.3,.58,abs(uv.x-.5));
  }
  if(part==3){
   vec2 p=q*vec2(1296.,1184.);
   float head=1.-smoothstep(514.,795.,p.y);
   vec2 base=vec2(676.,640.);
   p+=head*(rot(.042*sin(t*1.95)+.078*look.x)*(p-base)+base-p);
   p.y-=head*(9.*sin(t*2.2)-8.*look.y);
   float tail=smoothstep(814.,1080.,p.x)*smoothstep(540.,654.,p.y);
   p.x+=tail*25.*cos(t*2.9-p.y*.005);
   p.y+=tail*24.*sin(t*3.5+p.x*.003);
   q=p/vec2(1296.,1184.);
  }
  if(part==4){
   // The loose sleeve follows the wrist. Keep the shoulder and scarf knot anchored.
   float chest=1.-smoothstep(.56,1.,uv.y);
   float neck=smoothstep(.385,.58,uv.x)*(1.-smoothstep(.47,.6,uv.y));
   vec2 base=vec2(.715,.522);
   q+=neck*(rot(.027*sin(t*1.42)+.046*look.x+.042*tap)*(q-base)+base-q);
   q+=chest*vec2(.004*sin(1.31*t)+.006*look.x,-.006*breath+.005*look.y);
   q.x+=.019*sin(2.35*t+.3)*(1.-smoothstep(.03,.17,uv.y));
   q.x+=local(uv-vec2(.52,.425),vec2(.041,.068))*.012*sin(2.87*t);
   q.y+=local(uv-vec2(.879,.31),vec2(.076,.16))*.009*sin(t*2.7-uv.x*12.);
   float arm=1.-smoothstep(.245,.55,uv.x);
   q.y+=arm*(.013*sin(t*1.54)-.047*tap);
   q.x+=arm*.006*cos(t*1.54);
   q.x+=local(uv-vec2(.295,.938),vec2(.19,.12))*.012*sin(t*1.54-1.);
  }
  if(part==5){
   float tail=smoothstep(.38,.94,uv.x);
   q.y+=tail*(.072*sin(t*2.4-uv.x*6.)-.045*tap);
   q.x+=tail*.023*sin(t*2.4-uv.x*6.+1.45);
   vec2 base=vec2(.32,.444);
   q+=(1.-smoothstep(.28,.54,uv.x))*(rot(.052*sin(t*1.87)+.07*tap)*(q-base)+base-q);
   q.y+=local(uv-vec2(.14,.54),vec2(.135,.093))*.028*sin(t*2.35);
   q.y+=local(uv-vec2(.469,.25),vec2(.08,.11))*.024*cos(t*3.);
  }
  if(part==6){
   // Hearth: pin the lattice, tabletop and bowl. The spoon and its hand move together.
   float head=local(uv-vec2(.157,.35),vec2(.149,.22));
   float room=smoothstep(0.,.06,uv.x)*smoothstep(0.,.13,uv.y);
   float spoon=local(uv-vec2(.205,.554),vec2(.086,.05));
   float pet=local(uv-vec2(.373,.509),vec2(.088,.138));
   q.y+=room*(head*.0065*sin(1.63*t)+spoon*.009*sin(1.63*t-.75)+pet*.009*sin(1.63*t-1.1));
   q.x+=room*(head*.0036*cos(t*1.63)+spoon*.004*sin(1.63*t-.75)-pet*.004*sin(t*1.5));
   q.x+=local(uv-vec2(.493,.61),vec2(.048,.071))*.009*sin(2.7*t);
   q.x+=local(uv-vec2(.116,.403),vec2(.026,.058))*.005*sin(2.54*t);
  }
  vec2 pos=rot(turn)*((q-pivot)*rect.zw)+pivot*rect.zw+rect.xy;
  gl_Position=vec4((pos/size*2.-1.)*vec2(1.,-1.),0.,1.);
 }`
 const fs=`
 precision highp float;
 uniform sampler2D sprite;
 uniform vec4 motion;
 uniform float blink;
 uniform mediump int part;
 varying vec2 tex;
 uniform sampler2D closed;
 uniform vec4 eyeA,eyeB;
 uniform vec2 atlas;
 uniform vec4 patch;
 vec4 eyelid(vec4 original,vec4 eye){
   vec2 d=(tex*atlas-eye.xy)/eye.zw;
   float mask=1.-smoothstep(.81,1.,length(d));
   if(mask<=0.) return original;
   // Slide the painted lid across the open iris. The lid is sampled in its own
   // moving coordinates, so the two lash lines never cross-fade in place.
   float sweep=(1.-blink)*.64*(1.-.48*d.x*d.x);
   float lash=.17*d.x*d.x;
   if(part==6)lash+=.16+.14*d.x;
   if(part==1)lash+=.04;
   if(part==4)lash-=.19*d.x;
   float below=d.y+sweep-lash;
   vec2 source=tex;
   source.y+=sweep*eye.w/atlas.y*(1.-smoothstep(.29,.8,abs(below)));
   float cut=1.-smoothstep(.11,.24,below);
   cut=max(cut,smoothstep(.5,.86,blink));
   return mix(original,texture2D(closed,(source-patch.xy)/patch.zw),mask*cut*smoothstep(.025,.27,blink));
 }
 void main(){
  vec4 pixel=texture2D(sprite,tex);
  if(blink>.001){
   pixel=eyelid(pixel,eyeA);
   pixel=eyelid(pixel,eyeB);
  }
  gl_FragColor=pixel;
 }`
 let gl,mesh,loc,program,textures=[],rests=[],ready=false
 let aim=[0,0],look=[0,0],touched=-12,spark=-12
 let surface=document.createElement('canvas')
 // Unequal intervals and a short hold. No two independent blink loops can collide.
 function blinkAt(t){
  const b=(t+19)%19
  for(const when of [2.35,6.96,12.65,16.19]){
   const v=b-when
   if(v>=0&&v<.236)return smooth(0,.081,v)*(1-smooth(.111,.236,v))
  }
  return 0
 }
 // Each rest texture contains only the eye strip of a matching painted pose.
 // [source width, height, crop left, top, width, height] in original pixels.
 const patches={
  1:[1024,1536,490,248,218,112],
  3:[840,768,240,180,252,162],
  4:[1414,1112,772,291,326,190],
  6:[1672,941,207,278,239,173]
 }
 const eyes={
  1:[1024,1536,554,308,28,23,646,294,40,24],
  3:[1296,1184,460,390,46,63,634,426,69,59],
  4:[1414,1112,854,406,48,39,998,374,65,42],
  6:[750,422,125,166,23,19,173,178,16,19]
 }
 function compile(type,s){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,s);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   return shader
 }
 function init(){
  try{
   gl=surface.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false})
   if(!gl)return
   program=gl.createProgram()
   gl.attachShader(program,compile(gl.VERTEX_SHADER,vs))
   gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs))
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program)
   const u=n=>gl.getUniformLocation(program,n)
   loc={rect:u('rect'),size:u('size'),pivot:u('pivot'),turn:u('turn'),motion:u('motion'),part:u('part'),blink:u('blink'),eyeA:u('eyeA'),eyeB:u('eyeB'),atlas:u('atlas'),patch:u('patch')}
   gl.uniform1i(u("closed"),1)
   const cols=76,rows=86,vertices=[],indices=[]
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
    vertices.push(x/cols,y/rows)
    const i=y*(cols+1)+x,j=i+cols+1
    if(x<cols&&y<rows)indices.push(i,j,j+1,i,j+1,i+1)
   }
   mesh=indices.length
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
   const at=gl.getAttribLocation(program,'uv')
   gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
   const upload=image=>{
     if(!image)return null
     const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
     for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
     for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
     return tx
   }
   textures=[art.scarf,art.figure,art.fish,art.dragon,art.host,art.soar,art.hearth].map(upload)
   rests=[null,art.runnerLids,null,art.petLids,art.hostLids,null,art.hearthLids].map(upload)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   ready=true
  }catch(e){ready=false;console.warn('Using the layered Canvas renderer.',e.message)}
 }
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false})
 surface.addEventListener('webglcontextrestored',init)
 function frame(t,dragon=false){
   // Keep the drawing buffer allocated across the moon-to-hero transition.
   const res=Math.min(1120,Math.max(650,Math.round(world.width*(wide?.78:1.37))))
   if(surface.width!==res){surface.width=res;surface.height=Math.round(res*1.34)}
   if(dragon)gl.viewport(0,surface.height-416,416,416)
   else gl.viewport(0,0,surface.width,surface.height)
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(loc.size,1024,dragon?1024:1372)
   gl.uniform4f(loc.motion,t,look[0],look[1],pulse(t))
   currentTime=t
 }
 let currentTime=0
 function paint(part,x,y,w,h,turn=0,px=.5,py=.5){
   gl.uniform1i(loc.part,part);gl.uniform4f(loc.rect,x,y,w,h)
   gl.uniform1f(loc.turn,turn);gl.uniform2f(loc.pivot,px,py)
   const blink=reduced||!rests[part]?0:blinkAt(currentTime+(part===3?2.03:0))
   gl.uniform1f(loc.blink,blink)
   if(blink){
    const [w,h,...pair]=eyes[part]
    const [pw,ph,x,y,cw,ch]=patches[part]
    gl.uniform4f(loc.patch,x/pw,y/ph,cw/pw,ch/ph)
    gl.uniform2f(loc.atlas,w,h)
    gl.uniform4fv(loc.eyeA,pair.slice(0,4));gl.uniform4fv(loc.eyeB,pair.slice(4))
   }
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rests[part]||textures[part])
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[part]);gl.drawElements(gl.TRIANGLES,mesh,gl.UNSIGNED_SHORT,0)
 }
 function pulse(t){
   const dt=t-spark
   return smooth(0,.36,dt)*(1-smooth(.36,.84,dt))-.14*smooth(.6,.86,dt)*(1-smooth(.86,1.23,dt))
 }
 function reset(){aim=[0,0];look=[0,0];touched=spark=-12}
 function update(t){
   const fall=1-smooth(1.3,3.1,t-touched)
   for(let i=0;i<2;i++)look[i]+=(aim[i]*fall-look[i])*.15
 }
 function companion(t,x,y,w,h){
   if(!ready||reduced){c.drawImage(art.dragon,x,y,w,h);return}
   update(t);frame(t,true);paint(3,0,24,1024,976)
   c.drawImage(surface,0,0,416,416,x,y-h*24/976,w,h*1024/976)
 }
 function cast(t,w){
   update(t)
   const tap=pulse(t),a=1-out(6.38,7.9,t)
   const dx=look[0]*14,dy=look[1]*9
   const pose=[61+dx-118*a,148+dy+100*a,938,1407,-.011*sin(1.72*t),.62,.6]
   const scarf=[671+dx,351+dy+102*a-6*sin(1.88*t),623,208,-.64+.118*sin(2.3*t)+a*.43,.03,.68]
   const fish=[-180+sin(1.47*t)*24+dx*2-129*a-25*tap,-48+sin(2*t)*23+dy*1.8-115*a-72*tap,813,542,.068*sin(2.21*t)-tap*.18,.62,.82]
   if(ready){
     frame(t)
     paint(0,...scarf);paint(1,...pose);paint(2,...fish)
     c.drawImage(surface,0,0,1024,1372)
   }else{
     // GPU unavailable: retain all separate layers, articulation at collar and fish, and tap response.
     const layer=(img,[x,y,w,h,angle,px,py])=>{
       stack(x+px*w,y+py*h,1,angle);c.drawImage(img,-px*w,-py*h,w,h);c.restore()
     }
     layer(art.scarf,scarf);layer(art.figure,pose);layer(art.fish,fish)
   }
   glow(fish[0]+490,fish[1]+427,155,'#ff8226',.24+.11*sin(t*2.1))
   if(t-spark<1.2&&t>=spark){
    const u=range(spark,spark+1.2,t)
    for(let i=0;i<22;i++){
      const n=i*tau/22,k=(55+i%5*39)*out(0,1,u)
      shine(299+k*cos(n),511+k*sin(n)-u*125,(9+i%4*3)*(1-u),1-u)
    }
   }
 }
 function point(e){
  if(reduced||mode!=='play'||clock<8.62)return
  const box=posterBox(clock)
  aim=[max(-1,min(1,(e.clientX-box.x-box.w*.6)/box.w*2.8)),max(-1,min(1,(e.clientY-box.y-box.w*.45)/box.w*2))]
  touched=clock
  // Never interrupt the follow-through or re-seed the current particle burst.
  if(e.type==='pointerdown'&&e.isPrimary!==false&&clock-spark>=1.32){
   spark=clock;foley.cue('fish')
  }
 }
 world.addEventListener('pointermove',point)
 world.addEventListener('pointerdown',point)
 // The projection director supplies a back-to-front set of articulated layers.
 function project(t,layers,response=0,gaze=[0,0]){
  if(!ready||reduced){
   const sources=[art.scarf,art.figure,art.fish,art.dragon,art.host,art.soar,art.hearth]
   for(const [part,x,y,w,h,a=0,px=.5,py=.5] of layers){
    stack(x+px*w,y+py*h,1,a);c.drawImage(sources[part],-px*w,-py*h,w,h);c.restore()
   }
   return
  }
  const res=min(1920,max(960,world.width))
  if(surface.width!==res||surface.height!==Math.round(res*9/16)){surface.width=res;surface.height=Math.round(res*9/16)}
  gl.viewport(0,0,res,surface.height)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(loc.size,1600,900)
  currentTime=t;gl.uniform4f(loc.motion,t,gaze[0],gaze[1],response)
  for(const layer of layers)paint(...layer)
  c.drawImage(surface,0,0,1600,900)
 }
 return {reset,init,cast,companion,project,get ready(){return ready}}
})()
