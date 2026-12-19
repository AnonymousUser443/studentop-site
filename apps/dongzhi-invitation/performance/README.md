# 冬至雅集《一阳来复》

主持人控制的 43 幕演出。线上由 web.mjs 生成，扫码寄画、收图与审稿流程见[现场说明](../README.md)。离线版内嵌舞台脚本、插图、讲稿、字体与声音，仅使用本机相册。

## 大触屏

触屏或触控笔可直接操作，普通投影仍可用键盘和鼠标。如果大屏把触摸识别成鼠标，地址末尾加 `?touch` 即可用鼠标拖动翻幕，`?touch=0` 则等第一次实际触碰才显示控件。作品展直达可用 `?gallery&touch`。离线时双击「一阳来复-触屏启动.html」，请与「一阳来复-现场大屏.html」放在同一目录。

- 单指在画面空处向左划推进、向右划返回。金线跟随手指，提示变朱红后松手生效。缩回原位、纵向划动、同时按两处或长按都不会翻幕。下方箭头沿用空格和返回键的顺序，包括签架提示和答题揭晓。
- 从左下或右下三横纹打开同侧目录。点章节，再点幕名。点「合卷」或外侧取消。触屏回迎宾会先提示，再按一次才会重置。键盘 Home 仍立即重置。
- 写九可沿字格划到目标字松手。点窗花换纹样、点鱼灯亮灯，拨香囊后流苏跟着回摆。点「回三候」或「回三卷」可重选。系统开启减少动态效果时，保留点选、划动导航和静态结果。
- 作品展里横划只换画，右下箭头进合影。合影可隐去题字，约三秒后自动隐藏控件。轻触底边唤回，点夜空只放烟花。

## 本地构建

在 performance 目录下用 Node 运行，输出位置选在站点之外。日常只改布局可直接使用 media 下已准备好的素材。变更汉字后先更新字体子集。

```powershell
node build.mjs $out
node check.cjs $out
node check-touch.cjs $out
node check.cjs $out --motion
```

$out 为彩排文件的目标目录。测试使用本机 Edge 和 Playwright。可设置 PW_PATH 为 Playwright 包的完整目录。默认测试会把主持手册输出为 A4 PDF，并将截图存入输出目录同级的「检查」目录。另将原书签 PPTX 只读导出 PDF，保留第 1 页作单面裁切版。

## 曲库彩排版

用给定本机目录生成配乐和节拍文件，音频与生成的 HTML 放在站点和 Git 之外。以上无参数的构建仍可使用原有合成配乐，不含曲库联动。

```powershell
python soundtrack.py D:/CloudMusic $tracks
node build.mjs $out --music $tracks
node check-music.cjs $out
node check.cjs $out
node check.cjs $out --motion
```

soundtrack.py 使用本机 FFmpeg、NumPy、SciPy、SoundFile。以立体声固定增益保留动态，编码后按每秒 25 帧提取低音、乐句包络、高频和瞬态。resonance.js 按音频实际播放时间取样。主计时、音乐和手动翻页互相独立。讲者窗的弦乐提示仅供彩排对拍。

connections.js 负责相邻场景共用的前景、双向路径和同景镜头。river.js 按原画坐标裁出游鱼的鳍、尾、吊牌和鱼身。fold.js 负责卷轴、书签、窗花与作品的版面位置转换。窗口尺寸和减少动态设置由浏览器决定。官网通过 /dongzhi/score/ 单独加载活动授权配乐和节拍数据。曲库缺席时使用三段合成配乐。

## 更新素材

- python materials.py $source 从学长的五份文件提取讲稿、三项手作说明和资料图。需要 python-pptx、python-docx、pymupdf。program.js 编排 33 页和手作引入，14.5 是插入的猜签环节。使用 id 跳转时要经过 jump，不能将它直接当作数组下标。
- python media.py $archive 从归档的 art 和 dat2 目录生成 WebP 与两套 WOFF2。需 FFmpeg、fontTools、brotli 和本机两套字体。新绘知野以角色单页及三视图为准，光色参考《知野·灯起长冬》。仅叠加闭眼稿局部眼周，避免整帧替换。雪林、圜丘和水乡用 DAT2 四倍超分后缩至 2560 宽。其余使用原画尺寸。
- python score.py $scratch $soundfonts 使用 mido、FluidSynth、FFmpeg 和本地 DSK Asian DreamZ、MuseScore General 音色库渲染三段配乐。音色库本身不打包。
- stage.js 负责分层绘制、镜头与遮罩。screen.js 构造台前交互。console.js 管理讲者窗与本机照片。main.js 管理按键、声音与时间。notes.js 输出主持手册。

## 离线验证范围

Edge 断网加载 file 协议文件，核对全部 43 幕和 1800 秒计划。检查八签三阶段、五题揭晓、资料开合、手作、讲者窗、导入和移除两张本机测试图、合影隐字、连续按键及重置。普通模式抽查转场、长停留、开场时间点与曲库衔接。曲库版另验序曲和 11 首乐曲的播放、时间对应、静音、回退续播、主持人提示与双向翻幕。另跑禁用 WebGL 和减少动态效果的全程操作。无外部 HTTP 请求。此为程序与画面检查，现场音响、投影可读性、讲述时长需实地彩排。
