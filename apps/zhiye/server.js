import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {db} from './db.js'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.wasm':'application/wasm'}
const save=db.prepare('INSERT INTO ideas(token,topic,idea,name,images,sketch) VALUES(?,?,?,?,?,?) ON CONFLICT(token) DO NOTHING')
const existing=db.prepare('SELECT id FROM ideas WHERE token=?')
function validImage(s){
  if(typeof s!=='string'||s.length>2796204) return false
  const b=Buffer.from(s,'base64')
  if(b.length>2097152 || b.length<64 || b.toString('base64')!==s || b.toString('ascii',4,12)!=='ftypavif') return false
  let meta=false, media=false
  for(let offset=0;offset<b.length;){
    if(offset+8>b.length) return false
    const size=b.readUInt32BE(offset), type=b.toString('latin1',offset+4,offset+8)
    if(size<8 || offset+size>b.length) return false
    if(type==='meta'){
      const box=b.subarray(offset+8,offset+size)
      const pos=box.indexOf('ispe')
      if(pos<4 || pos+16>box.length || !box.includes('av01')) return false
      const dims=[box.readUInt32BE(pos+8),box.readUInt32BE(pos+12)]
      meta=dims.every(n=>n>0 && n<=1440)
    }
    if(type==='mdat' && size>8) media=true
    offset+=size
  }
  return meta && media
}
async function receive(req,res){
  const token=req.headers['idempotency-key']
  if(req.headers['content-type']!=='application/json' || !/^[a-f0-9]{32}$/.test(token)) return res.writeHead(400).end()
  const chunks=[]
  let length=0
  for await(const chunk of req){
    length+=chunk.length
    if(length>11*1024*1024) return res.writeHead(413).end()
    chunks.push(chunk)
  }
  let submission
  try { submission=JSON.parse(Buffer.concat(chunks)) }
  catch {return res.writeHead(400).end()}
  const {sketch=null,idea,name,images}=submission??{}
  if((sketch!==null&&!validImage(sketch))||typeof idea!=='string'||idea.length>500||
    typeof name!=='string'||name.length>30||!Array.isArray(images)||images.length>3||
    (!idea.trim()&&!images.length&&!sketch)||!images.every(validImage)) return res.writeHead(422).end()
  save.run(token,-1,idea.trim(),name.trim(),JSON.stringify(images),sketch)
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(existing.get(token)))
}
export const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  try{
    const path=req.url.split('?')[0]
    if(path==='/api/ideas' && req.method==='POST') return await receive(req,res)
    const asset=path==='/'?'/index.html':path
    const type=types[extname(asset)]
    if(!['GET','HEAD'].includes(req.method)||!type||!/^\/(?:art\/|codec\/)?[\w-]+\.\w+$/.test(asset)) return res.writeHead(404).end()
    const data=await readFile(new URL('./public'+asset,import.meta.url))
    res.writeHead(200,{'Content-Type':type}).end(data)
  }catch(e){
    if(e.code!=='ENOENT') console.error(e.code)
    res.writeHead(e.code==='ENOENT'?404:500).end()
  }
})
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  server.listen(Number(process.env.PORT||4179),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
}
