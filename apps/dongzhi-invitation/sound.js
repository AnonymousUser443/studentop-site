// The score uses pre-rendered sample libraries. Only short, touch-driven cues use Web Audio.
const foley=(()=>{
 let ctx,master,noise,last=-1
 function enable(){
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)return
   if(!ctx){
    ctx=new Audio()
    master=ctx.createGain();master.connect(ctx.destination)
    master.gain.value=muted?0:.57
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{}
 }
 function hush(){if(master)master.gain.setTargetAtTime(muted||document.hidden?0:.57,ctx.currentTime,.02)}
 function cue(name,k=0){
  if(muted||!master||document.hidden||ctx.state!=='running')return
  const now=ctx.currentTime
  if(now-last<.075)return
  last=now
  const sound=(hz,delay,duration,amp,end,hiss=false)=>{
   const src=hiss?ctx.createBufferSource():ctx.createOscillator()
   const g=ctx.createGain(),t=now+delay
   if(hiss){
    src.buffer=noise
    const f=ctx.createBiquadFilter()
    f.type='bandpass';f.Q.value=.85;src.connect(f);f.connect(g)
    f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
   }else{
    src.connect(g);src.frequency.setValueAtTime(hz,t)
    if(end)src.frequency.exponentialRampToValueAtTime(end,t+duration)
   }
   g.connect(master);g.gain.setValueAtTime(.0001,t)
   g.gain.exponentialRampToValueAtTime(amp,t+(hiss?duration*.22:.008))
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   src.start(t);src.stop(t+duration+.01)
  }
  const chime=(hz,t)=>{sound(hz,t,.88,.079);sound(hz*2.006,t,.48,.023)}
  const swish=(t=0)=>sound(540,t,.48,.085,3300,true)
  if(name==='fish'){chime(880,.06);chime(1174.66,.21)}
  if(name==='bloom'){
   sound(640,0,.65,.049,3900,true);sound(204,.645,.49,.11,69,true)
   chime(k?880:659.26,.67);chime(k?1318.5:987.77,.79)
  }
  if(name==='open'){swish();chime([587.33,659.26,880][k],.2)}
  if(name==='letter'){swish();sound(1250,.25,.43,.07,440,true);chime(880,.32);chime(1174.66,.5)}
  if(name==='shut')sound(1950,0,.31,.06,420,true)
  if(name==='paper'){for(let t of [0,.13])sound(4300,t,.112,.12,1900,true);chime(1174.66,.3)}
  if(name==='pouch'){swish();chime(659.26,.13);chime(880,.25)}
  if(name==='calendar'){swish();sound(240,.23,.19,.18,90);chime([880,987.77,1174.66][k],.32)}
  if(name==='stamp'){sound(270,0,.25,.26,83);chime(1174.66,.18)}
 }
 return {enable,hush,cue}
})()
