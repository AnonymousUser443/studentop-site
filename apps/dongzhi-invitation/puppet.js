// A small weighted mesh rig. Sprite coordinates are in reference pixels, not screen pixels.
const puppet=(()=>{
 const vs=`
 precision highp float;
 attribute vec2 uv;
 varying vec2 tex;
 uniform vec4 rect;
 uniform vec4 motion; // time, look X and Y, response to tap
 uniform vec4 pose;
 uniform vec2 pivot;
 uniform vec2 size;
 uniform float turn;
 uniform mediump int part;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float local(vec2 p,vec2 r){vec2 k=p/r;return exp(-dot(k,k));}
 ${atelier.joints}
 void main(){
  tex=uv;
  float t=motion.x;
  float tap=motion.w;
  vec2 q=uv, look=motion.yz;
  float breath=sin(t*1.88);
  // 0 host, 1 scholar, 2 dragon, 3 fish. Each has independent attachment points.
  if(part==0){
   vec2 base=vec2(.46,.49);
   float neck=smoothstep(.22,.32,uv.x)*(1.-smoothstep(.55,.71,uv.x))*(1.-smoothstep(.44,.56,uv.y));
   q+=neck*(rot(.021*sin(1.43*t)+.049*look.x+.046*tap)*(uv-base)+base-uv);
   q+=(1.-smoothstep(.44,.96,uv.y))*vec2(.004*sin(1.21*t)+.007*look.x,-.005*breath+.007*look.y);
   q.x+=.01*sin(2.35*t+.3)*(1.-smoothstep(.024,.16,uv.y));
   q.x+=local(uv-vec2(.325,.427),vec2(.032,.065))*.009*sin(2.87*t);
   q.y+=local(uv-vec2(.609,.265),vec2(.067,.14))*.011*sin(t*2.7-uv.x*12.);
   float arm=(1.-smoothstep(.23,.37,uv.x))*(1.-smoothstep(.6,.97,uv.y));
   q+=arm*vec2(.006*cos(t*1.54),.014*sin(t*1.54)-.049*tap);
   // Travelling waves start beyond the scarf knot. Offset the two tails.
   float end=smoothstep(.605,.99,uv.x)*smoothstep(.16,.32,uv.y);
   float seam=.647-.25*uv.x;
   float a=t*2.05-uv.x*9.8-.64*smoothstep(seam-.046,seam+.075,uv.y);
   q+=end*vec2(.012*cos(a),.039*sin(a)+.014*sin(a*1.63)-.045*tap);
  }else if(part==1){
   vec2 base=vec2(.505,.382);
   float head=1.-smoothstep(.32,.427,uv.y);
   q+=head*(rot(.027*sin(t*1.53)+look.x*.057+.061*tap)*(uv-base)+base-uv);
   q+=(1.-smoothstep(.34,.93,uv.y))*vec2(.005*sin(1.49*t)+.008*look.x,-.005*breath+.005*look.y);
   q.x+=.009*sin(2.62*t+.32)*(1.-smoothstep(.03,.12,uv.y));
   q.x+=local(uv-vec2(.351,.32),vec2(.039,.052))*.009*cos(3.11*t);
   q.y+=local(uv-vec2(.716,.181),vec2(.067,.12))*.008*sin(t*2.7-uv.x*12.);
   q.y+=(1.-smoothstep(.025,.255,uv.x))*.024*sin(2.25*t+uv.x*7.+smoothstep(.49,.67,uv.y))*smoothstep(.38,.49,uv.y)*(1.-smoothstep(.69,.79,uv.y));
   // Both hands and the entire scroll share a rigid displacement.
   q.y-=smoothstep(.375,.493,uv.y)*(1.-smoothstep(.836,.976,uv.y))*smoothstep(.155,.273,uv.x)*(.007*sin(t*1.88-.32)+.026*tap);
  }else if(part==2){
   float tail=smoothstep(.41,.91,uv.x);
   q.y+=tail*(.086*sin(t*2.4-uv.x*6.)-.042*tap);
   q.x+=tail*.026*sin(t*2.4-uv.x*6.+1.45);
   vec2 base=vec2(.295,.478);
   q+=(1.-smoothstep(.27,.47,uv.x))*(rot(.042*sin(t*1.87)+.062*tap-.045*look.y)*(q-base)+base-q);
   q.y+=local(uv-vec2(.23,.62),vec2(.116,.083))*.02*sin(t*2.35);
   q.y+=local(uv-vec2(.47,.26),vec2(.095,.16))*.025*cos(t*3.);
  }else if(part==3){
   float tail=1.-smoothstep(.02,.65,uv.x);
   q.y+=tail*(.098*sin(3.4*t+uv.x*8.+uv.y*2.)+.039*sin(5.2*t+uv.x*14.));
   q.x+=tail*.024*cos(3.48*t+uv.x*9.);
   q.x+=smoothstep(.63,.9,uv.y)*.031*sin(t*3.1);
  }else q=articulate(uv,t,look,tap);

  vec2 pos=rot(turn)*((q-pivot)*rect.zw)+pivot*rect.zw+rect.xy;
  gl_Position=vec4((pos/size*2.-1.)*vec2(1.,-1.),0.,1.);
 }`
 const fs=`
 precision highp float;
 uniform sampler2D sprite;
 uniform vec4 motion;
 uniform vec4 pose;
 uniform float blink;
 uniform mediump int part;
 varying vec2 tex;
 uniform sampler2D closed;
 uniform vec4 eyeA,eyeB;
 uniform vec2 atlas;
 uniform vec4 patch;
 uniform sampler2D writing;
 uniform float reveal;
 vec4 eyelid(vec4 original,vec4 eye){
   vec2 d=(tex*atlas-eye.xy)/eye.zw;
   float mask=1.-smoothstep(.73,1.,length(d));
   if(mask<=0.) return original;
   // Track each painted lash. Move the leading edge only, leaving the
   // brow and hair fixed. Finish on the closed drawing with no open iris.
   float slope=part==0?-.29:(eye.x<600.?.22:.32);
   float lash=(part==0?.25:.29)+slope*d.x+(part==0?-.049:.077)*d.x*d.x;
   bool whiskers=part==2||part==6||part==8;
   if(part==2)lash=-.11+.16*d.x+.48*d.x*d.x;
   if(part==4)lash=.255-.37*d.x-.032*d.x*d.x;
   if(part==6)lash=-.135+.07*d.x+.63*d.x*d.x;
   if(part==8)lash=eye.x<1100.?-.29-.19*d.x+.71*d.x*d.x:.05-.38*d.x+.62*d.x*d.x;
   if(part==7)lash=.08-(eye.x<1170.?.45:.33)*d.x+.12*d.x*d.x;
   if(part==14)lash=.226-.21*d.x;
   float travel=(1.-blink)*(whiskers?.66:.87)*(1.-.46*d.x*d.x);
   float below=d.y+travel-lash;
   vec2 source=tex;
   float slide=whiskers?1.:1.-smoothstep(.22,.65,abs(below));
   source.y+=travel*eye.w/atlas.y*slide*(1.-smoothstep(.61,.95,abs(d.x)));
   vec4 rest=texture2D(closed,(source-patch.xy)/patch.zw);
   float cut=max(1.-smoothstep(.115,.245,below),smoothstep(.52,.9,blink));
   if(whiskers){
    // Use the edge of the painted lash, including the outer tips. Close
    // from below too, so an iris never dissolves through the moving lid.
    float ink=(1.-smoothstep(.42,.81,rest.r))*rest.a*(1.-smoothstep(.15,.38,abs(below)));
    float lower=mix(.96,-.21,smoothstep(.48,.95,blink));
    float rim=mix(.72,-.26,smoothstep(.57,.95,blink));
    cut=max(max(ink,1.-smoothstep(-.045,.046,below)),smoothstep(lower-.085,lower+.056,d.y-lash));
    cut=max(cut,smoothstep(rim,rim+.1,d.y));
    vec4 still=texture2D(closed,(tex-patch.xy)/patch.zw);
    rest=mix(rest,still,smoothstep(.3,.52,below));
   }
   return mix(original,rest,mask*cut*smoothstep(.01,.18,blink));
 }
 void main(){
  vec4 pixel=texture2D(sprite,tex);
  ${atelier.light}
  if(blink>.001){
   pixel=eyelid(pixel,eyeA);
   if(part!=14)pixel=eyelid(pixel,eyeB);
  }
  if(part==1 && reveal>0.){
   vec2 at=(tex*atlas-vec2(433.,802.))/vec2(524.,316.);
   if(at.x>=0. && at.x<=1. && at.y>=0. && at.y<=1.){
    vec4 mark=texture2D(writing,at);
    float show=smoothstep(at.x,at.x+.08,reveal*1.08);
    pixel=pixel*(1.-mark.a*show)+mark*show;
   }
  }
  gl_FragColor=pixel;
 }`
 // Print once in the source coordinates of the curved sheet. In WebGL the
 // inscription uses the same UVs as the paper and follows every small gesture.
 function inscription(line){
  const sheet=document.createElement('canvas')
  sheet.width=524;sheet.height=316
  const g=sheet.getContext('2d')
  g.textBaseline='middle';g.textAlign='center'
  g.font=(line.length===2?148:100)+'px Brush,Song,serif'
  g.fillStyle='#264d44'
  const pos=line.length===2?[[175,181,-.193],[329,141,-.31]]:
    [[84,200,-.115],[187,183,-.18],[294,155,-.27],[397,119,-.37]]
  for(const [i,ch] of [...line].entries()){
    const [x,y,angle]=pos[i]
    g.save();g.translate(x,y);g.rotate(angle);g.fillText(ch,0,0);g.restore()
  }
  g.translate(425,184);g.rotate(-.32);g.scale(1.45,1.45);g.fillStyle='#ac3e24';g.fillRect(-10,-11,20,22)
  g.font='17px Brush,serif';g.fillStyle='#fff4cc';g.fillText('冬',0,0)
  return sheet
 }
 const marks=[]
 function printScroll(){
  marks[1]=inscription('一灯赴约');marks[2]=inscription('冬至')
 }
 let gl,mesh,loc,program,textures=[],rests=[],letters=[],ready=false
 const extras=[],lidImages=[]
 const sources=()=>[art.host,art.scholar,art.dragon,art.carp,...extras]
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
 const patches=[
  [1474,1067,500,280,247,166],
  [1086,1448,467,324,292,164],
  [1536,1024,195,240,320,180]
 ]
 const eyes=[
  [563,397,32,32,662,349,58,40],
  [550,383,58,40,688,422,47,38],
  [262,319,40,43,410,337,68,54]
 ]
 function compile(type,s){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,s);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   return shader
 }
 function upload(image){
   if(!image)return null
   const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
   return tx
 }
 // A decoded illustration can arrive after the cover has started playing.
 // Retain the source so a context restore can reconstruct every bound joint.
 function bind(id,image,blink){
   if(!image||id<4||extras[id-4]===image)return
   extras[id-4]=image
   if(blink){
    eyes[id]=blink.eyes;patches[id]=blink.rect;lidImages[id-4]=blink.lids
   }
   if(!ready)return
   if(textures[id])gl.deleteTexture(textures[id])
   if(rests[id])gl.deleteTexture(rests[id])
   textures[id]=upload(image);rests[id]=upload(blink?.lids)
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
   loc={rect:u('rect'),size:u('size'),pivot:u('pivot'),turn:u('turn'),motion:u('motion'),part:u('part'),blink:u('blink'),eyeA:u('eyeA'),eyeB:u('eyeB'),atlas:u('atlas'),patch:u('patch'),reveal:u('reveal')}
   gl.uniform1i(u("closed"),1);gl.uniform1i(u("writing"),2)
   loc.pose=u('pose')
   const cols=112,rows=88,vertices=[],indices=[]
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
   letters=marks.map(upload)
   textures=sources().map(upload)
   rests=[art.hostLids,art.scholarLids,art.dragonLids,null,...lidImages].map(upload)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   ready=true
  }catch(e){ready=false;console.warn('Using the layered Canvas renderer.',e.message)}
 }
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false})
 surface.addEventListener('webglcontextrestored',init)
 let currentTime=0
 function paint(part,x,y,w,h,turn=0,px=.5,py=.5,mark=0,progress=0){
   gl.uniform1i(loc.part,part);gl.uniform4f(loc.rect,x,y,w,h)
   gl.uniform1f(loc.turn,turn);gl.uniform2f(loc.pivot,px,py)
   const blink=reduced||!rests[part]?0:blinkAt(currentTime+([2,8].includes(part)?1.49:0))
   gl.uniform1f(loc.blink,blink)
   if(blink||mark){
    const pair=eyes[part]
    const [pw,ph,x,y,cw,ch]=patches[part]
    gl.uniform4f(loc.patch,x/pw,y/ph,cw/pw,ch/ph)
    gl.uniform2f(loc.atlas,pw,ph)
    gl.uniform4fv(loc.eyeA,pair.slice(0,4));gl.uniform4fv(loc.eyeB,pair.slice(4))
   }
   gl.uniform1f(loc.reveal,progress)
   const detail=part===7?textures[13]:letters[mark]
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,detail||textures[part])
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rests[part]||textures[part])
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[part]);gl.drawElements(gl.TRIANGLES,mesh,gl.UNSIGNED_SHORT,0)
 }
 // Coordinates use either the projection stage or the mobile viewport.
 function project(t,layers,response=0,gaze=[0,0],width=1600,height=900,target=c,pose=[0,0,0,0]){
  if(!ready||reduced){
   const images=sources()
   for(const [part,x,y,w,h,a=0,px=.5,py=.5,mark=0,progress=0] of layers){
    target.save();target.translate(x+px*w,y+py*h);target.rotate(a)
    target.drawImage(images[part],-px*w,-py*h,w,h)
    if(mark){
     target.globalAlpha*=progress
     target.drawImage(marks[mark],w*(433/1086-px),h*(802/1448-py),w*524/1086,h*316/1448)
    }
    target.restore()
   }
   return
  }
  // Match the actual projected scale, including the cropped mobile tracking shot.
  // Keep the buffer allocation stable throughout camera zooms.
  const density=target===c?min(max(world.width/width,world.height/height),2048/max(width,height)):target.canvas.width/width
  const res=Math.round(width*density),heightPx=Math.round(height*density)
  // The stage and three small scrolls share one backing surface. The latter
  // occupy just its top-left corner without reallocating the GL framebuffer.
  if(surface.width<res)surface.width=res
  if(surface.height<heightPx)surface.height=heightPx
  const bottom=surface.height-heightPx
  gl.viewport(0,bottom,res,heightPx)
  gl.enable(gl.SCISSOR_TEST);gl.scissor(0,bottom,res,heightPx)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(loc.size,width,height)
  currentTime=t;gl.uniform4f(loc.motion,t,gaze[0],gaze[1],response)
  gl.uniform4fv(loc.pose,pose)
  for(const layer of layers)paint(...layer)
  target.drawImage(surface,0,0,res,heightPx,0,0,width,height)
 }
 return {init,bind,project,printScroll,get ready(){return ready}}
})()
