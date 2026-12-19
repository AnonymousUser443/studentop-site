// node build.mjs <output directory>  (standalone offline show and printable script)
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
import {stagePlates} from './plates.mjs'
const root=path.dirname(fileURLToPath(import.meta.url))
const read=f=>fs.readFileSync(path.resolve(root,f),'utf8')
const dest=path.resolve(process.argv[2]||'rehearsal')
fs.mkdirSync(dest,{recursive:true})
const media=fs.readdirSync(path.join(root,'media'))
const key=f=>path.parse(f).name
const mime={woff2:'font/woff2',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg',png:'image/png'}
function uri(rel){
 const file=path.join(root,rel)
 return 'data:'+mime[path.extname(file).slice(1)]+';base64,'+fs.readFileSync(file).toString('base64')
}
const program=read('program.js')+'\nconst scriptData='+read('materials.json')+'\n'+read('notes.js')
const library=['scene','atelier','puppet','leaves','sound','pageant','panorama'].map(f=>read('../'+f+'.js')).join('\n')
const artNames=stagePlates
const present=media.filter(f=>/\.(png|jpg|webp|mp3)$/.test(f))
const missing=artNames.filter(k=>!present.includes(k+'.webp'))
if(missing.length&&!process.argv.includes('--draft'))throw Error('Missing paintings '+missing)
if(missing.length)console.warn('Rehearsal draft, still pending',missing)
const mediaMap=Object.fromEntries(present.map(f=>[key(f),uri('media/'+f)]))
const local=process.argv.indexOf('--music')
const marks=local<0?{}:JSON.parse(fs.readFileSync(path.resolve(process.argv[local+1],'marks.json'),'utf8'))
for(const id of Object.keys(marks)){
 if(id==='letter')continue
 mediaMap[id]='data:audio/mpeg;base64,'+fs.readFileSync(path.resolve(process.argv[local+1],id+'.mp3')).toString('base64')
}
const joined=[library,program,'const cueSheet='+JSON.stringify(marks),read('connections.js'),read('river.js'),read('resonance.js'),read('depth.js'),'const media='+JSON.stringify(mediaMap),read('stage.js'),read('wall.js'),read('fold.js'),read('screen.js'),read('motion.js'),read('console.js'),read('touch.js'),read('main.js')].join('\n;\n')
new vm.Script(joined)
const html=read('index.html').replace('/*STYLES*/',()=>read('stage.css')+'\n'+read('wall.css')+'\n'+read('touch.css'))
 .replace('/*SOURCE*/',()=>joined.replaceAll('</script>','<\\/script>'))
 .replace(/assets\/([\w.-]+\.(?:webp|woff2|mp3))/g,(_,f)=>uri('../assets/'+f))
 .replace(/media\/([\w.-]+\.woff2)/g,(_,f)=>uri('media/'+f))
const licenses=['MaShanZheng','NotoSerifSC'].map(n=>read('../assets/'+n+'-OFL.txt')).join('\n')
fs.writeFileSync(path.join(dest,'一阳来复-现场大屏.html'),html+'\n<!--\n'+licenses+'\n-->')
// Keep one copy of the embedded artwork and music, including on a USB drive.
fs.writeFileSync(path.join(dest,'一阳来复-触屏启动.html'),`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><title>一阳来复 · 触屏启动</title>
<meta http-equiv="refresh" content="0; url=一阳来复-现场大屏.html?touch">
<body style="background:#062b32;color:#fff0ca"><a style="color:inherit" href="一阳来复-现场大屏.html?touch">进入触屏演出</a>
<p>请将本文件与「一阳来复-现场大屏.html」放在同一文件夹。</p></body></html>`)
const book=vm.runInNewContext(program+'\n;printBook()')
fs.writeFileSync(path.join(dest,'主持手册.html'),book)
console.log('Show',Math.round(Buffer.byteLength(html)/1024),'KiB, scenes',vm.runInNewContext(program+';program.length'), 'assets',present.length)
