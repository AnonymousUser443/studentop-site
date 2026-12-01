// Reproducible, project-original cues; no sampled or external audio is used.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { UI_CUES } from '../shared/game-settings.mjs';
const rate=48000, tau=Math.PI*2;
const recipe={
  confirm:[.16,720,[0]], hover:[.11,1040,[0]], open:[.42,392,[0,7,12]],
  cancel:[.32,520,[0,-5]], tab:[.26,850,[0,3]], toggle:[.20,620,[0,5]],
  adjust:[.10,940,[0]], map:[.29,480,[0,7]], reward:[.85,370,[0,4,7,12]],
  complete:[1.50,294,[0,7,12,16,19]], error:[.29,275,[0,-3]],
};
for(const [kind,{clips}] of Object.entries(UI_CUES)) {
  const [time,root,notes]=recipe[kind];
  for(const [i,{id}] of clips.entries()) {
    const seconds=time*(1+i*.11), step=notes.length===1?0:seconds/(notes.length+2.1);
    const samples=Buffer.alloc(Math.round(rate*seconds)*2);
    let seed=891721+id.length*217+i*5001, previous=0;
    for(let n=0;n<samples.length/2;n++) {
      const t=n/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1, soft=(previous*.6+white*.4);previous=soft;
      let y=0;
      for(const [k,note] of notes.entries()) {
        const age=t-k*step;if(age<0) continue;
        const hz=root*2**((note+(i===1?2:i===2?-5:0))/12), a=tau*hz*age;
        const ring=(Math.sin(a)+.19*Math.sin(a*(i===2?1.66:2.04))*Math.exp(-age*31)+.09*Math.sin(a*3.01)*Math.exp(-age*48));
        const decay=kind==='complete'||kind==='reward'?5.6 : notes.length>1 ? 17 : 35;
        y+=ring*(1-Math.exp(-age*690))*Math.exp(-age*decay)*(.49/(1+k*.19));
      }
      if(i===1 || kind==='tab' || kind==='adjust') y+=.18*soft*Math.exp(-t*43)*Math.min(1,t*700);
      if(kind==='reward'||kind==='complete') y+=.25*Math.sin(tau*root*.5*t)*Math.min(1,t*150)*Math.exp(-t*9);
      y*=Math.min(1,(seconds-t)/.028);
      samples.writeInt16LE(Math.round(Math.max(-1,Math.min(1,y))*32767),n*2);
    }
    const dir=new URL('../src/audio/builtin-sfx/',import.meta.url);
    mkdirSync(fileURLToPath(dir),{recursive:true});
    const output=fileURLToPath(new URL(`${id}.opus`,dir));
    const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0','-map_metadata','-1','-c:a','libopus','-b:a','40k','-application','audio','-serial_offset','0',output],{input:samples,encoding:'utf8',windowsHide:true});
    if(result.error||result.status!==0) throw result.error??new Error(result.stderr);
  }
}
console.log(`Prepared ${Object.values(UI_CUES).flatMap(x=>x.clips).length} original operation sounds.`);
