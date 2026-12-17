// Stage cues are deliberately separate from the words seen by the audience.
function spoken(p){
 const id=p.id
 if(id===0)return '欢迎来到理韵文化协会冬至雅集。今天是十二月十九日，我们提前聚在这里，迎接十二月二十二日的冬至。'
 if(id===14.5)return '我们先不看器物的名字。抽一枚签，先说看见了什么，再猜它做什么用。哪一点让你这样猜？答不出名字也没关系。'
 if(id===1)return '大家好，欢迎来到冬至雅集。想象一下，北京一年中最长的夜刚刚到来，往后的白天却开始慢慢变长了。接下来我们从天上看起，沿着这盏灯，走到一桌热饭前。等这段旅程结束，灯就交到你们手里了。'
 if(id===3)return '请看天边这道短短的弧线。在北京，冬至正午的太阳一年中升得最低，白昼最短。先猜一猜，冬天冷，是因为地球离太阳远了吗？其实地球在一月初就会经过近日点。地轴是倾斜的，冬至这天阳光直射南回归线，北京的太阳照得斜，白天又短。看看自己的影子，冬天正午，它会在身后拉得很长。过了这一天，太阳直射点开始向北移动，白天也一点点变长了。'
 if(id===13)return '看这三层圆形白石台。北京天坛南侧的圜丘，曾是冬至祭天的地方。人站在露天的石台上，头顶就是天。圆形象天，台阶、栏板常常用到九或九的倍数。古人把九看作阳数。北边还有一座皇穹宇，平日存放祭天的神版。从圆到九，古人把敬天的心意，藏进了走过的每一级台阶。'
 if(id===14)return '大典之前，皇帝要斋戒，先把心静下来。再看看这张老照片，仪仗从大清门出发，向着天坛而行。旗帜、车辂、乐队，远远望去像一条长河。这样有次序的仪仗，叫作卤簿。如果我们跟着队伍一直走进去，大典上还会见到些什么呢？'
 if(id===23)return '北方有句俏皮话，冬至不端饺子碗，冻掉耳朵没人管。你们看一眼，饺子的形状像不像耳朵？相传张仲景看见百姓耳朵受冻，就把羊肉和药材包成耳朵模样，煮成汤送给大家，叫作娇耳。传说很难考证，但冬天里有人惦记你冷不冷，这份心意很好懂。'
 if(id===26)return '从天上的太阳走到桌上的热汤，大家还记得哪些细节？五道小题，欢迎和旁边的人商量。我们一起猜，猜完就来看答案。'
 if(id===33)return '杜甫写过，天时人事日相催，冬至阳生春又来。夜再长，春会来。接下来，先让这一点春意从我们自己的手里长出来。'
 if(id===4)return scriptData.notes[3].replace('凌晨四点五十分','')
 if(id<=33)return scriptData.notes[id-1].replace('，天黑得最早','').replace('冬至当天','冬至这天')
 if(id===34)return '如果寒冷和黑夜是冬天给我们的题，我们能拿什么回答？一张红纸，一盏鱼灯，一只香囊。它们各有自己的来历。今天我们借它们的颜色、光和香气，一起迎冬至。'
 if(id===35)return '前面那枝梅，我们是一天染一瓣。今天换个办法，折一张红纸，画好花样，剪掉几处小角。等你把纸打开，看看刚才剪的一笔，变成了几朵花。剪好以后，可以把窗花贴到岁时卡上。'
 if(id===36)return '徽州正月里，大鱼小鱼游过村巷。鱼是年年有余，灯是长夜有光。今天我们把它借到冬至。'
 if(id===37)return '把卡纸折成风琴褶，贴好鱼头和鱼尾，画上鳞片，给小鱼点睛。今天只用 LED 小灯，室内不用明火。想一个名字吧，等会儿我们一起把灯点起来。'
 if(id===38)return scriptData.intros[3]+' 选个布袋，装上密封香包，抽绳收口，系上流苏。香料不能吃，对气味敏感的同学也可以留一只空袋。'
 if(id===39)return '红，等春。光，盼有余。香，求平安。想一想你最想把这件小东西送给谁。现在就选一件，开始吧。'
 if(id===40)return '有没有人愿意说说自己的作品？你给它起了什么名字，又想把它带给谁？'
 return '刚才从知野手里游出来的那一点光，现在已经有了这么多同伴。谢谢你们。祝大家冬至安好，我们一起留张合影吧！'
}
function printBook(){
 const rows=program.map(p=>'<section><small>'+p.chap[2]+'　'+(p.seconds?timecode(p.start)+' – '+timecode(p.start+p.seconds):'自由停留')+'　'+(p.id>=1&&p.id<=33&&p.id!==14.5?'讲稿 '+p.id+' 页':'')+'</small><h2>'+p.title+'</h2><b>'+p.cue+'</b><p>'+spoken(p)+'</p></section>').join('')
 const cards=bookmarks.map(([q,n,h,a,e,f],j)=>'<section><h3>'+(j+1)+'　'+a+'</h3><p>'+q+n+'　提示　'+h+'</p><p>'+e+'</p><b>'+f+'</b></section>').join('')
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>一阳来复 · 主持手册</title><style>
 @page{size:A4;margin:16mm 18mm}body{font:18px/1.7 "Microsoft YaHei",sans-serif;max-width:860px;padding:4%;margin:auto;color:#113b3e;background:#fffdf6}h1,h2,h3{font-family:STKaiti,KaiTi,serif;margin:.1em 0}h1{font-size:2.4em}small,b{color:#8b3a25}section{border-top:1px solid #c4ab7c;padding:1em 0;break-inside:avoid}p{margin:.5em 0}aside{padding:1em 0}article{break-before:page}@media print{body{font-size:11pt;background:white;padding:0}section{padding:.68em 0}article:nth-last-child(2) section{padding:.5em 0}article:nth-last-child(2){columns:2;column-gap:8mm}article:nth-last-child(2) h1{column-span:all}}</style>
 <h1>一阳来复 · 主持手册</h1><b>2026 年 12 月 19 日　文萃楼 J911　理韵文化协会</b>
 <aside>从点灯算起，讲解、抽签、答题和手作引入共约 30 分钟。制作、作品分享与合影另计。所有场景都等主持人推进，超时不会自行切幕。时间紧时，八枚签里选两三枚，按 N 继续。</aside>
 <p>使用扩展屏。先打开现场大屏，按 P 打开讲者窗，移回主持人屏幕。把大屏移到投影上按 F，按空格点灯。单屏请用这份手册，避免将答案投出。若误关讲者窗，再按 P。演出无需联网。</p>
 <p>空格、右方向键或 PageDown 推进，左方向键或 PageUp 返回。G 打开目录，点击跳转。I 看原图，C 触发当前互动，B 回到手作选择。M 静音，T 暂停或继续计时，Home 回迎宾并重置，End 到作品展。点击最上方可唤出控制条。</p>
 <p>书签按 1–8 选签，空格依次看提示、揭晓、回架，H 回架，N 进入祭器。答题用 A–D 或 1–4 选择，空格公布。第 5 签的钟声为合成示意。按 End 打开作品展。线上请大家扫码投稿，按 C 换图，按 P 可隐藏网络作品。离线时可在讲者窗导入已获授权的本机照片，关闭大屏后清空。没有照片时显示标明示例的插画。</p>
 <p>现场备份请保留学长的 33 页 PPT 及 9 页手作 PDF。讲稿保留前 33 页顺序，在第 14 页之后插入抽签。手作安全事项请在发材料时重申。下文红字为舞台提示。</p>
 ${rows}<article><h1>八签速查</h1>${cards}</article>
 <article><h1>三站操作</h1>${scriptData.crafts.map((v,i)=>'<section><h2>'+['剪纸','鱼灯','香囊'][i]+'</h2>'+v.map(t=>'<p>'+t+'</p>').join('')+'</section>').join('')}
 <p>剪刀用后收好，传递时柄朝向对方。只用 LED 小灯，注意竹签、小零件和电池。香料不可食用，对气味敏感、哮喘或过敏者慎用，幼儿不拆香包。</p>
 <p>讲述与图像依据主办方提供的《冬至节气》主题分享、讲解词、《冬至祭天·猜猜看》书签和《冬至手作三项目》两份材料。玉苍璧图出自《备物昭诚·祭器图》，光绪出大清门照片由山本赞七郎拍摄，《大驾卤簿图》局部为中国国家博物馆藏。新绘场景为艺术示意，原资料图请按 I 查看。</p></article></html>`
}
