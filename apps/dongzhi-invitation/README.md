# 冬至雅集 V11 · 鱼灯寄画

2026 年 12 月 19 日，文萃楼 J911。手机端有剪纸、鱼灯、香囊三项手作、请柬和作品展。全站构建使用本目录的手机页和 performance 下的 43 幕大屏。旧海报二维码继续有效。

## 现场入口

- [手机欢迎页](https://studentop.cn:14355/dongzhi/) 和 [扫码投稿](https://studentop.cn:14355/dongzhi/?post)。选照片，可填题名与署名，勾选公开展示授权后提交。请避开人脸和个人信息。投稿回执中有作品编号，可点「看作品展」。
- [现场大屏](https://studentop.cn:14355/dongzhi/show/) 可按 F 全屏，空格推进，左箭头返回，G 打开目录，P 打开讲者窗，Home 从头开始。旧地址 /dongzhi/?show 会转到新大屏。
- 按 End 或直开 [满窗生花](https://studentop.cn:14355/dongzhi/show/?gallery)。浏览器阻止自动播放时，点击画面一次。屏幕每 1.8 秒查询，实时收图，集中投稿依次亮相，平时每 8.5 秒轮换。按 C 或点缩略图换画。其他幕次不会被投稿打断。
- 讲者窗可隐藏网络作品并导入本机照片。此操作只影响当前投影，不能撤下官网的作品。离线演出仅使用本机照片与示例。

## 审稿和应急

在有树莓派 SSH 权限的管理电脑上用 Git Bash 连接，窗口保持打开。

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8920:127.0.0.1:8920 biteraiden-pi
```

访问 [审稿台](http://127.0.0.1:8920/)。结束时关闭连接。不要把审稿端口转发到公网。

- 默认「按日期自动」在北京时间 2026 年 12 月 17 至 19 日即时上墙。20 日零时停止接收，已展示作品仍可浏览。手动指定的模式持续生效，彩排后请恢复「按日期自动」。
- 「先审后展」将新作放入待审，点击「通过并展示」后公开。「暂停投稿」停止收新图。「撤下」退回待审，「删除」永久移除。
- 来不及处理异常图片时，在讲者窗先隐藏网络作品，再从审稿台撤下。断网时也可以隐藏网络作品，使用征得授权的本机照片。

## 构建和发布

在仓库根目录运行以下命令。服务需要 Python、Pillow、SQLite、systemd 和现有 nginx 主站配置。曲库目录含 marks.json 和获准在活动网页使用的 11 首 MP3，曲库和真实投稿不进入 Git。仅变更静态内容时跳过服务部署。

```bash
export PI_HOST=biteraiden-pi
node tools/build-site.mjs --out .tmp/festival-v11 --retain 0
node apps/dongzhi-invitation/performance/test-wall.cjs .tmp/festival-v11 "$QA_OUTPUT" "$DONGZHI_TRACKS"
bash deploy/deploy-dongzhi.sh "$DONGZHI_TRACKS"
bash deploy/deploy-site.sh .tmp/festival-v11
bash deploy/preflight-public.sh
bash deploy/checksum-compare.sh .tmp/festival-v11
```

QA_OUTPUT 指向仓库外的独立彩排目录。端到端测试需要 Edge、Playwright、Python 和 Pillow，使用 18919 与 18920 端口及独立数据库。离线演出与配乐见 [演出说明](performance/README.md)。手机页另可用 node package.mjs 打包。

## 投稿数据

服务只在回环地址监听。nginx 转发 /api/dongzhi/ 到 8919，限制请求体 3 MiB，8920 仅供审稿。服务器重新编码照片以去除原图元数据，按内容去重，最多 300 张。生产数据库位于 /var/lib/dongzhi-gallery/gallery.sqlite，独立于发布目录。活动后由主办方清理。开发时使用 python gallery_server.py --preview --db 指定独立数据库预览手机页。

## 画面与声音

scene.js 和 pageant.js 共用金轮、云山、鱼灯、天灯和两位角色的图层。竖屏跟随鱼灯取景，横屏保留宽幅山水。puppet.js 在 WebGL 中驱动人物、围巾、鱼灯和知言的网格，处理眼睑、头部、发梢、抬手与触摸。使用自定义渲染代码，不依赖 Cubism SDK，未导出 Cubism 工程。GPU 不可用时转为 Canvas 分层合成，保留点击、呼吸、漂移及全部活动功能，省去局部网格动作。系统减弱动态时点灯直达主画面。

点灯后前 9 秒以配乐时间驱动开场，随后动画时钟独立运行。右上可静音，左上可跳过，片尾可重看。进入主画面后可拖动改变注视方向，轻点触发鱼灯跃起，1.32 秒内不重复触发。H5 直接运行动画，配套视频只供预览。

| 点灯后 | 画面与声音 |
| --- | --- |
| 0–1.1 秒 | 叩铃，小龙向前，玉轮放大 |
| 1.12 秒 | 低鼓落下，玉轮回转，知言与鱼灯相迎 |
| 2.1–5.1 秒 | 跟拍鱼灯穿过山口，纸燕沿彩绸飞过，两侧近山错时掠过 |
| 5.1–6.72 秒 | 穿过云层，玉轮前显现知野与鱼灯 |
| 7.46–8.74 秒 | 手机题字依次显现，开放请柬和手作入口。大屏挂轴间隔 0.19 秒依次展开 |
| 8.74 秒后 | 主画面保留微动和触摸反馈，第 57 秒返回第 9 秒继续演奏 |

画面取材于用户提供的知野与知言设定，用内置 ImageGen 制作，母图、分层和提示词见 [ART.md](ART.md)。assets/letter.mp3 为本次编写的器乐曲，sound.js 驱动短音效。参考视频用于研究镜头关系，未使用其游戏素材或录屏声音。字体取自 Ma Shan Zheng 与 Noto Serif SC，授权文本随附于 assets。

## 动效与配乐

- 剪纸向两侧展卷，香囊从圆窗浮出，鱼灯按选色点亮。选择纹样即可将窗花贴到年画里。关闭时等待收卷完毕再切换弹窗，避免连续操作重叠。请柬以对开红笺、金扣封印揭开，按 Esc 或轻触遮罩可合起。
- 左右分栏适配横屏，窄屏为竖版年画册页。系统减弱动态时不做开合转场。右上音乐键同时控制配乐与交互提示音。手机切到后台后暂停播放。
- 配乐《冬窗寄信》为 80 BPM，12 拍序章后进入 16 小节主题。古筝、阮、琵琶、笛和二胡使用 DSK Asian DreamZ，弦乐、竖琴、钢片琴、钟琴和鼓使用 MuseScore General。短音效由 Web Audio 生成。发布包仅含渲染结果。正式发布前请核对本机音色库的使用授权。
- 重新渲染时安装 FluidSynth、FFmpeg 以及 Python 的 mido、soundfile、numpy、scipy，运行 `python score.py <输出目录> "D:\Program Files\FluidSynth"`。生成的 folk.mid、hall.mid 分属上述两套音源。把输出的 letter.mp3 复制到 assets 目录后重新打包。保持现有 9 秒开场时间和循环位置，若改变速度需一并校准 player.js。
- 尚未在微信真机上测试音频解锁、来电中断恢复与长按保存。网页静态包不含投稿服务。
