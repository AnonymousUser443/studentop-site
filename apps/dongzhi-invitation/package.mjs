// node package.mjs <new output directory>
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root = path.dirname(fileURLToPath(import.meta.url))
import {files,resources} from './public.mjs'
if (!process.argv[2]) throw Error('Pass a new output directory')
const destination = path.resolve(process.argv[2])
const site = path.join(destination,'web')
fs.mkdirSync(destination)
fs.mkdirSync(site)
fs.mkdirSync(path.join(site,'assets'))
const read = name => fs.readFileSync(path.join(root,name),'utf8')
for (const f of [...files,...resources.map(name=>'assets/'+name)]) {
  fs.copyFileSync(path.join(root,f),path.join(site,f))
}
let standalone=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([a-z]+).js"><\/script>/g,(_,name)=>'<script>'+read(name+'.js')+'</script>')
const images={}
for (const f of resources){
  const ext=path.extname(f)
  if(ext==='.txt'){standalone+='\n<!-- '+read('assets/'+f)+' -->';continue}
  const mime={'.woff2':'font/woff2','.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png'}[ext]
  const data='data:'+mime+';base64,'+fs.readFileSync(path.join(root,'assets',f)).toString('base64')
  if(ext==='.webp'&&['night','winter','zhiyan','figure','fish','scarf'].includes(path.basename(f,ext)))images[path.basename(f,ext)]=data
  standalone=standalone.replaceAll('assets/'+f,()=>data)
}
standalone=standalone.replace("'assets/'+id+'.webp'",()=>JSON.stringify(images)+'[id]')
if(standalone.includes('assets/')||standalone.includes('<script src='))throw Error('Unresolved local dependencies')
fs.writeFileSync(path.join(destination,'冬至雅集-欢迎页.html'),standalone)
fs.writeFileSync(path.join(destination,'冬至雅集-现场大屏.html'),standalone.replace('<body>','<body data-show>'))
