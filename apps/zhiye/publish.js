// Run from the checkout with Node 22.13+. Only apps/zhiye is committed.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const run=(exe,...args)=>execFileSync(exe,args,{stdio:'inherit'})
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const host=process.env.PI_HOST||'biteraiden-pi'
const app='apps/zhiye'
const url='https://studentop.cn:14355/zhiye/'
const check=process.argv.includes('--check')
run(process.execPath,'--test',app+'/test.js')
const tmp=mkdtempSync(join(tmpdir(),'zhiye-release-'))
const archive=join(tmp,'app.tar.gz')
if(check){
  run('tar','-czf',archive,'-C',app,'public','package.json','db.js','server.js','report.js','install.py')
  console.log('Checked local package',archive)
  process.exit(0)
}
if(!process.argv.includes('--publish')) throw Error('Specify --check or --publish')
if(git('branch','--show-current')!=='main') throw Error('Run from main')
run('git','add','--',app)
if(git('diff','--cached','--name-only','--',app))
  run('git','commit','--only','-m','Build freeform Zhiye sketch and sticker idea inbox','--',app)
const sha=git('rev-parse','HEAD')
const branch='codex/zhiye-sketch-'+sha.slice(0,10)
run('git','push','origin',sha+':refs/heads/'+branch)
console.log('https://github.com/AnonymousUser443/studentop-site/tree/'+branch+'/apps/zhiye')
run('git','archive','--format=tar.gz','--output='+archive,sha+':'+app,'public','package.json','db.js','server.js','report.js','install.py')
const digest=createHash('sha256').update(readFileSync(archive)).digest('hex')
const target='/tmp/zhiye-'+sha.slice(0,10)+'-'+Date.now()
const ssh=cmd=>run('ssh','-o','BatchMode=yes','-o','ConnectTimeout=10',host,cmd)
ssh('install -d -m 700 '+target)
run('scp',archive,host+':'+target+'/app.tar.gz')
ssh('cd '+target+' && echo "'+digest+'  app.tar.gz" | sha256sum -c - && tar xzf app.tar.gz && sudo -n python3 install.py')
const res=await fetch(url,{signal:AbortSignal.timeout(15000)})
if(!res.ok||!(await res.text()).includes('id="pad"')) throw Error('Public verification failed')
console.log('Verified',url)
