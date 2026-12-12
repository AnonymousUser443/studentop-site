import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import init from './public/codec/avif_enc.js'
import {defaultOptions} from './public/codec/meta.js'

process.env.ZHIYE_DATA=mkdtempSync(join(tmpdir(),'zhiye-survey-'))
const {server}=await import('./server.js')
const handle=server.listeners('request')[0]
const {db}=await import('./db.js')
async function request(data,url='/api/ideas',key='1'.repeat(32)){
  const req=Readable.from(data?[Buffer.from(JSON.stringify(data))]:[])
  Object.assign(req,{headers:{'content-type':'application/json','idempotency-key':key},url,method:data?'POST':'GET'})
  const res={setHeader(){},writeHead(code){this.code=code;return this},end(body){this.body=body}}
  await handle(req,res)
  return res
}
test('page and encoder assets accessible, records private',async()=>{
  for(const path of ['/','/app.js','/art/post.webp','/codec/avif_enc.wasm']) assert.equal((await request(null,path)).code,200)
  for(const path of ['/api/ideas','/data/ideas.sqlite','/../report.js']) assert.equal((await request(null,path)).code,404)
})
test('image only, text only, retries and report',async()=>{
  const encoder=await init({wasmBinary:readFileSync(new URL('./public/codec/avif_enc.wasm',import.meta.url))})
  const pixels=new Uint8Array(32*32*4).fill(210)
  const image=Buffer.from(encoder.encode(pixels,32,32,{...defaultOptions,quality:60,speed:8}))
  const data={name:'',idea:'',images:[image.toString('base64')]}
  assert.equal((await request(data)).code,200)
  assert.equal((await request(data)).body,'{"id":1}')
  for(const patch of [{images:[]},{images:['bad']},{sketch:'bad'},{idea:'a'.repeat(501)},{images:Array(4).fill(data.images[0])}])
    assert.equal((await request({...data,...patch})).code,422)
  assert.equal((await request({...data,images:[],idea:'<注意>'},'/api/ideas','2'.repeat(32))).code,200)
  assert.equal(db.prepare('SELECT count(*) AS n FROM ideas').get().n,2)
  const sketch=data.images[0]
  assert.equal((await request({...data,images:[],sketch},'/api/ideas','3'.repeat(32))).code,200)
  assert.equal((await request({...data,images:[sketch,sketch,sketch],sketch,idea:'自由发挥'},'/api/ideas','4'.repeat(32))).code,200)
  await import('./report.js')
  const report=join(process.env.ZHIYE_DATA,'report')
  assert.deepEqual(readFileSync(join(report,'1-1.avif')),image)
  const html=readFileSync(join(report,'index.html'),'utf8')
  assert.deepEqual(readFileSync(join(report,'3-sketch.avif')),image)
  assert.match(html,/涂鸦　2 封/)
  assert.match(html,/&lt;注意&gt;/)
  assert.match(html,/共 4 封 · 2 封附图 · 4 张参考图/)
})
