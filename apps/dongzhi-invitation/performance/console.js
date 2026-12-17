// A separate local window keeps notes and answers off the projection.
let desk=null,clockSince=0,clockBank=0,workEpoch=0,workChange=0
function clockSeconds(){return clockBank+(clockSince?(performance.now()-clockSince)/1000:0)}
function setClock(run){
 clockBank=clockSeconds();clockSince=run?performance.now():0
 updateDesk()
}
function deskEl(id){return desk.document.getElementById(id)}
function updateClock(){
 if(!desk||desk.closed)return
 const p=current(),secs=clockSeconds()
 deskEl('piece').textContent=melody?(cueSheet[melody]?.name||'原配乐')+'　'+timecode(music[melody].currentTime):'迎宾 · 待点灯'
 deskEl('clock').textContent=timecode(secs)+' / 30:00'
 const cue=melody==='lights'?108-music.lights.currentTime:Infinity
 if(cue<16&&cue>-3&&p.id===37&&!part)
  deskEl('piece').textContent+=cue>0?'　弦乐起还有 '+Math.ceil(cue)+' 秒':'　弦乐起 · 按 C 点灯'
 deskEl('react').textContent='声画联动　'+(responsive&&!reduced&&playlist.length?'开':'关')
 deskEl('tick').textContent=clockSince?'暂停计时':'开始计时'
 deskEl('mute').textContent=muted?'恢复声音 M':'静音 M'
 deskEl('timing').textContent=p.seconds?'本幕计划 '+timecode(p.start)+' – '+timecode(p.start+p.seconds):'自由停留'
 deskEl('clock').style.color=p.seconds&&secs>p.start+p.seconds?'#ffab86':'#ffdf9c'
}
function updateDesk(){
 if(!desk||desk.closed)return
 const p=current(),q=program[pos+1]
 updateClock()
 deskEl('title').textContent=p.title.replace('\n','')
 deskEl('cue').textContent=p.cue
 deskEl('jump').value=pos
 deskEl('upnext').textContent=q?'下一幕　'+q.title.replace('\n',''):'合影留念'
 let lines=spoken(p)
 if(card>=0&&p.scene==='cards'){
  const [ask,next,hint,title,body,echo]=bookmarks[card]
  lines=[ask+next,'提示　'+hint,'揭晓　'+title+'。'+body,echo].join('\n')
 }
 if(p.scene==='quiz'){
  const [list,index]=quizData[p.id-27]
  lines='答案　'+letters[index]+'　'+list[index]+'\n'+lines
 }
 deskEl('lines').textContent=lines
 if(wall.online){deskEl('feed').textContent=wall.enabled?'隐藏网络作品':'接收网络作品';deskEl('state').textContent=wall.status()+' · 网络作品 '+wall.size+' 幅'}
 deskEl('amount').textContent='本机作品 '+works.length+' 张'
 deskEl('extra').innerHTML=p.scene==='cards'?bookmarks.map((b,i)=>htmlButton((collected.has(i)?'✓ ':'')+(i+1)+' '+b[3],'pick'+i,'')).join('')+htmlButton('收签','leave',''):
  p.scene==='quiz'?Array.from(letters,(l,i)=>htmlButton(l,'answer'+i,'')).join(''):
  references[p.id]?htmlButton('开合原图','archive',''):''
}
function refreshExhibit(){
 part=0;workChange=performance.now()
 if(current().scene==='gallery')renderScreen()
 updateDesk()
}
async function addPhotos(files){
 const batch=workEpoch
 let bad=0
 for(const file of files){
  if(batch!==workEpoch)return
  if(!/^image\/(jpeg|webp|png|avif)$/.test(file.type)){bad++;continue}
  const url=URL.createObjectURL(file),im=new Image()
  im.src=url
  try{await im.decode()}catch{URL.revokeObjectURL(url);bad++;continue}
  if(batch!==workEpoch){URL.revokeObjectURL(url);return}
  works.push(url)
 }
 if(current().scene==='gallery')refreshExhibit()
 else updateDesk()
 if(desk&&!desk.closed)deskEl('result').textContent=bad?'已跳过 '+bad+' 张无法读取的照片':'导入完成'
}
function clearPhotos(){
 workEpoch++
 for(const url of works)URL.revokeObjectURL(url)
 works.length=0
 if(current().scene==='gallery')refreshExhibit()
 if(desk&&!desk.closed)deskEl('result').textContent='已清空'
 updateDesk()
}
function openDesk(){
 if(desk&&!desk.closed){desk.focus();return}
 desk=window.open('','_blank','popup,width=820,height=865')
 if(!desk){notice('请允许弹出讲者窗，再按 P');return}
 const doc=desk.document
 doc.open()
 doc.write(`<!doctype html><html lang="zh"><meta charset="utf-8"><title>主持人 · 一阳来复</title>
 <style>*{box-sizing:border-box}body{margin:0;background:#092d31;color:#ffefd3;font:17px/1.65 system-ui;padding:22px 5%}
 header,nav,footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center}header{justify-content:space-between}
 h1{font:36px KaiTi,serif;margin:.6em 0}#clock{font:30px monospace}button,select,label{font:inherit;background:#164347;color:inherit;border:1px solid #ad9665;padding:5px 14px;cursor:pointer}
 button:hover,label:hover{background:#22615c}#advance{background:#fbd897;color:#123438;padding-inline:28px}
 #cue,#upnext,#extra{color:#fed18a;margin:14px 0}#lines{white-space:pre-line;background:#fff1d6;color:#192e29;padding:18px 21px;font:21px/1.75 "Microsoft YaHei",sans-serif}
 #extra{display:flex;flex-wrap:wrap;gap:6px}footer,aside{font-size:15px;margin:13px 0;color:#d5e4ce}select{max-width:100%}input{width:90px}</style>
 <header><span id="clock"></span><span id="timing"></span><button id="tick" data-action="timer"></button></header>
 <h1 id="title"></h1><nav><button data-action="prev">上一幕</button><button id="advance" data-action="next">推进　→</button>
 <button data-action="act">互动 C</button><button id="mute" data-action="volume">静音 M</button>音乐<input id="level" type="range" min="0" max="100" value="${volume*100}"></nav>
 <aside><span id="piece"></span>　<button id="react" data-action="react">声画联动　开</button></aside><aside ${wall.online?"":"hidden"}><span id="state"></span> <button id="feed" data-action="feed"></button> <button data-action="jump40">进入作品展</button></aside><div id="extra"></div><div id="cue"></div><div id="lines"></div><div id="upnext"></div>
 <select id="jump">${program.map((p,i)=>`<option value="${i}">${timecode(p.start)}　${p.title}</option>`).join('')}</select>
 <button id="go">跳转</button><footer><label>导入已授权作品<input id="files" type="file" hidden multiple accept="image/jpeg,image/webp,image/png,image/avif"></label>
 <span id="amount"></span><button id="clear">清空本机作品</button><span id="result"></span></footer>
 <aside>先把大屏移至投影，回到大屏点灯以开启音乐。空格推进，方向键翻幕，数字选签或作答，H 回架，N 收签，I 原图，B 手作选择，End 作品展。手动导入的照片仅在本机内存。Home 会重置演出计时。</aside></html>`)
 doc.close()
 doc.addEventListener('keydown',keyAction)
 doc.addEventListener('click',handleButton)
 deskEl('go').onclick=()=>move(+deskEl('jump').value)
 deskEl('level').oninput=e=>{volume=Number(e.target.value)/100;mixMusic()}
 deskEl('files').onchange=e=>{addPhotos(Array.from(e.target.files));e.target.value=''}
 deskEl('clear').onclick=clearPhotos
 updateDesk()
}
setInterval(updateClock,500)
window.addEventListener('pagehide',()=>{if(desk&&!desk.closed)desk.close()})