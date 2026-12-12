import {db,directory} from './db.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const folder=resolve(directory,'report')
mkdirSync(folder,{recursive:true})
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const modes=['涂鸦','文字','参考图'], counts=[0,0,0]
let total=0, pictures=0, withImage=0, entries=''
for(const row of db.prepare('SELECT * FROM ideas ORDER BY id DESC').iterate()){
  total++
  const images=JSON.parse(row.images)
  pictures+=images.length
  if(images.length) withImage++
  const labels=modes.filter((label,i)=>{
    if(![row.sketch,row.idea,images.length][i]) return false
    counts[i]++
    return true
  })
  if(row.sketch) images.unshift(row.sketch)
  const links=images.map((s,i)=>{
    const file=row.id+'-'+(row.sketch&&i===0?'sketch':i+1)+'.avif'
    writeFileSync(resolve(folder,file),Buffer.from(s,'base64'))
    return '<a href="'+file+'"><img loading="lazy" src="'+file+'"></a>'
  })
  const time=new Date(row.created+'Z').toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})
  entries+='<article><b>#'+row.id+'　'+labels.join(' + ')+'</b>　'+escape(row.name||'匿名')+' · '+time+'<p>'+escape(row.idea)+'</p>'+links.join('')+'</article>'
}
const stats=modes.map((label,i)=>label+'　'+counts[i]+' 封　<meter value="'+counts[i]+'" max="'+(total||1)+'"></meter>').join('<br>')
const file=resolve(folder,'index.html')
writeFileSync(file,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>知野 · 灵感收件箱</title>
<style>body{max-width:830px;margin:auto;padding:24px;background:#faf5e3;color:#285342;font:16px/2 sans-serif}article{background:white;border-radius:15px;padding:20px;margin:20px 0;overflow-wrap:anywhere}p{white-space:pre-wrap}meter{width:45%}img{max-width:45%;max-height:220px;margin:1%}</style>
<h1>知野 · 灵感收件箱</h1><h3>共 ${total} 封 · ${withImage} 封附图 · ${pictures} 张参考图</h3>${stats}${entries}`)
console.log(file)
