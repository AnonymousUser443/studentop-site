// Same compositor as the stand-alone file, with versioned external assets.
// Licensed audio is delivered separately by the venue host, outside Git.
import vm from 'node:vm'
import {files,resources} from '../public.mjs'
import {stagePlates} from './plates.mjs'
export function festival(read,put){
 const url='assets/media/dongzhi/'
 const source=file=>read(file).toString('utf8').replaceAll('\r\n','\n')
 const use=(name,data)=>put(url+name,Buffer.isBuffer(data)?data:Buffer.from(data))
 const mobile=source('index.html').replace('<head>','<head><base href="/'+url+'"><script>if(new URLSearchParams(location.search).has("show"))location.replace("/dongzhi/show/")</script>')
 const licenses=resources.filter(r=>r.endsWith('.txt')).map(r=>source('assets/'+r)).join('\n')
 for(const file of [...files,...resources.filter(f=>!f.endsWith('.txt')).map(r=>'assets/'+r)]){
  if(file!=='index.html')use(file,read(file))
 }
 const page=(name,html)=>put('dongzhi/'+name+'index.html',Buffer.from(html+'\n<!--\n'+licenses+'\n-->'))
 page('',mobile)
 const script=file=>source('performance/'+file)
 const media={}
 const names=stagePlates.map(k=>k+'.webp')
 for(const name of [...names,'post.png','archive13-1.jpg','archive16-0.jpg','archive16-1.jpg','card1.png',
  ...Array.from({length:7},(_,i)=>'card'+(2+i)+'.jpg'),'warmth.mp3','ritual.mp3','frost.mp3','script.woff2','serif.woff2']){
  const file=name==='workshop.webp'?'assets/workshop.webp':'media/'+name
  if(file.startsWith('media/'))use(file,read('performance/'+file))
  media[name.split('.')[0]]='/'+url+file
 }
 const js=[
  ...['scene','atelier','puppet','leaves','sound','pageant','panorama'].map(f=>source(f+'.js')),
  script('program.js'),'const scriptData='+script('materials.json'),script('notes.js'),
  'const cueSheet=window.dongzhiScore||{}',
  'const media='+JSON.stringify(media)+';for(const k of Object.keys(cueSheet))if(k!=="letter")media[k]="/dongzhi/score/"+k+".mp3"',
  ...['connections','river','resonance','depth','stage','wall','fold','screen','motion','console','touch','main'].map(f=>script(f+'.js'))
 ].join('\n;\n')
 new vm.Script(js)
 use('performance.js',js)
 use('performance.css',script('stage.css')+'\n'+script('wall.css')+'\n'+script('touch.css'))
 const html=script('index.html').replace('<head>','<head><base href="/'+url+'">')
  .replace('<style>/*STYLES*/</style>','<link rel="stylesheet" href="performance.css">')
  .replace('<script>/*SOURCE*/</script>','<script src="/dongzhi/score/marks.js"></script><script src="performance.js"></script>')
 page('show/',html)
}
