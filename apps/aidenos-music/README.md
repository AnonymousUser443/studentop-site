# 听潮 · AidenOS Music

听潮直接挂载在 AidenOS 的原生窗口内容区。桌面负责拖动、缩放、贴靠和单实例；音频运行时独立于窗口，关闭、最小化和锁屏都保留此前的播放状态。

界面提供首页、四类搜索、歌单／专辑／歌手详情、个人音乐库、播放队列、逐字歌词、悬浮迷你播放器和锁屏媒体卡。日光、夜航均有原创分层插画，也可跟随桌面外观。真实账号通过网易云 App 扫码连接，各浏览器独立。支持喜欢歌曲、普通／私密歌单创建和本人歌单曲目增删。

沉浸歌词可切换“随行／演出”。“潮汐演出”移植 Folia Sonnet 的文字 PV 渲染，按需加载 PixiJS，并直接使用听潮的昼夜配色和既有字库。小窗口、减少动态效果、WebGL 初始化失败或上下文丢失时回到随行歌词；隐藏时释放画布，暂停时停止连续 GPU 绘制。首版不包含上游模型节拍分析、主题库和账号播放器。来源、适配边界与许可见 [THIRD_PARTY.md](THIRD_PARTY.md) 和[迁移记录](../../docs/tingchao-folia/QA.md)。

## K 歌房

从听潮左侧「K 歌房」或底部麦克风按钮进入，点「创建 K 歌房」。大屏用听潮现有播放器显示当前歌曲和同步歌词，支持清唱。点「去点歌」可回到听潮搜索伴奏版，返回房间时麦位保留。原曲保留原唱，不进行人声分离。点击二维码可放大，手机用系统浏览器扫码，或在同站 `/mic/` 输入 8 位房间码。入房后点「开麦」，切到后台自动静音。关闭听潮、锁屏或结束房间会切断人声。

### 先试麦

在仓库根目录运行下列命令之一。试玩使用隔离桌面、临时账号和测试音轨，命令行会显示测试答案，不需要音乐账号。按 Ctrl+C 关闭，最长运行两小时。

```powershell
# 本机演示，在同一台机器用第二个浏览器窗口打开邀请链接
node qa/tingchao/karaoke-preview.mjs
# 同网手机试麦，把示例 IP 换成大屏电脑能被手机访问的内网 IPv4
node qa/tingchao/karaoke-preview.mjs 192.168.1.20
```

本机演示桌面为 `http://127.0.0.1:28919/`，局域网演示桌面为 `http://127.0.0.1:28920/`。该模式的手机通过 `https://所选IP:9443/mic/` 访问访客页面、信令和中转服务。若无线网络已隔离，手机可能连邀请页也打不开。要跨网络连接，需要在可达的公网 HTTPS 主站同时提供页面、信令和 WebSocket 中转。局域网调试时，优先通过环境变量 `TINGCHAO_CERT`、`TINGCHAO_KEY` 指向仓库外、手机信任且覆盖所选 IP 的 PEM 证书和私钥。未提供时，使用 OpenSSL 生成内存中的临时自签证书，部分手机会拒绝麦克风权限。不要关闭浏览器安全检查。线上沿用主站 HTTPS 和现有听潮 nginx 配置片段，只有麦克风独立页允许录音。

### 正常开发

```powershell
# 如果首次使用且尚未设置本地桌面答案，先交互配置
node tools/configure-desktop-auth.mjs
# 可选，只有需要手机接入时才设置
$env:TINGCHAO_LAN_IP = "192.168.1.20"
node tools/dev-workspace.mjs --site-only --music
```

### 扩声与网络

- 最多六支麦同时上行。房间有效期四小时，服务端仅在内存中保存短时信令、昵称和麦位状态。邀请链接等同入场许可，请只分享给一起唱的人。手机不会接收歌曲或其他人的语音。
- 线上由同源 HTTPS 页面请求麦克风权限。手机与大屏经 `POST /__desktop/karaoke` 交换连接信息和心跳。每个麦位独立选路，切换时保留麦位、音量和大屏静音设置。为防止意外扩声，切换完成需在手机上重新点开麦。
- 第一次 WebRTC 只使用本地候选。失败或超时后，双方用 STUN 重新收集地址，通过 ICE 尝试打洞。默认使用 [Cloudflare 公共 STUN](https://developers.cloudflare.com/realtime/sfu/get-started/connection-patterns/)，可在桌面认证服务通过 `TINGCHAO_STUN` 设置至多三个逗号分隔的 `stun:主机:端口`。STUN 服务会看到请求方的网络地址。两次直连的人声都不经房间服务器转发。大屏按实际选中的候选对显示路由，启用 STUN 后仍有可能选中本地候选。
- 如果 AP 隔离、NAT 或 UDP 限制让两轮连接都失败，自动改走同源 `wss://当前站点/__desktop/karaoke/audio`。沿用现有 HTTPS 端口和反向代理，使用听潮的 `ws` 依赖，不需要 TURN 账号。页面、房间服务和 nginx 配置需一起发布。房间保存在内存，各端请求须到达同一进程。
- 直连使用无序、零重传的 WebRTC DataChannel，传送单声道 48 kHz、16 位 PCM。每 4 毫秒发送 192 个样本。大屏通过 `pcm-red1` 告知手机支持冗余后，手机可在当前帧后附上前一帧，单包由 392 字节增至 776 字节。每支开麦的手机音频净负载从 768 kbit/s 增至最高 1.536 Mbit/s。发送积压时优先省略副本，静音或切换线路会清空副本。旧版手机仍可单帧上行。
- 中转使用单声道 24 kHz、16 位 PCM，每帧 8 毫秒，保持 392 字节。每支开启的麦占用服务器约 384 kbit/s 入站及相同的出站带宽，另有协议开销。WSS 逐段加密，服务器能读取实时人声，不保存录音。中转连接彻底断开后需重新加入。
- 每支麦独立按序号重排，到播放时仍缺帧则用副本恢复，副本也缺失时按近期波形周期短暂续音。连续缺音 10 毫秒后逐渐衰减，24 毫秒时静音，恢复时用 2 毫秒交叉淡化。接收端依据采集时钟与渲染时钟的相对变化调整目标缓冲，通过最高 ±0.25% 的平滑速率修正跟踪时钟偏差。持续拥塞或长时间调度暂停仍可能断音。

| 线路 | 起播缓冲 | 自适应目标 | 接收队列上限 |
| --- | ---: | ---: | ---: |
| 本地或打洞直连 | 12 ms | 8–24 ms | 32 ms |
| WSS 中转 | 16 ms | 16–36 ms | 48 ms |

- 每支麦有独立的竖推子、电平表和静音键。连接时绘制线路图标并短暂显示线路名称，随后仅保留图标和网络往返时间。悬停约 650 毫秒可查看缓冲目标、最近半秒的缓冲峰值和算法补音时长，以及累计副本修复和丢弃次数。灰灯代表静音。网络往返和排队时间都不能代表扩声总延迟。
- 设计参考了 [WebRTC NetEq 的按时播放与缺包恢复](https://webrtc.googlesource.com/src/+/refs/heads/main/modules/audio_coding/neteq/g3doc/index.md)、[SonoBus 的每人独立缓冲](https://github.com/sonosaurus/sonobus/blob/main/doc/SonoBus%20User%20Guide.md) 和 [JackTrip 的序号槽位与抖动测试](https://github.com/jacktrip/jacktrip/blob/main/src/Regulator.cpp)。听潮使用自己的 PCM AudioWorklet 实现。

### 测量实际延迟

1. 先调低音量，用有线音箱扩声。暂停伴奏，保持手机在前台并开麦。手机远离音箱，避免反馈啸叫。
2. 点麦位推子下面的秒表。大屏会暂停所有人声扩声约 420 毫秒，播放一段 24 毫秒的低音量测试噪声，匹配麦克风回传波形。测量只在大屏内存中完成，结束后自动恢复混音。
3. 结果包含输出设备、声波传播、手机采集与处理、上行传输和大屏播放缓冲。建议连续测三次，目标为 50 毫秒以内，理想值低于 30 毫秒。受系统音频、蓝牙、网络、混响和设备距离影响，单次结果有波动。检测不到时可在安静环境重试。弱网或公网中转无法保证达标。

### 回声与串扰

- 手机可选择系统回声消除。大屏默认启用 AudioWorklet，在过往输出里搜索约 18–240 毫秒的回声延迟，以归一化最小均方滤波估计回声。支持媒体捕获时把伴奏加入本地参考。多麦比较相对强度和波形相关性，衰减较弱的重复拾音。两人同音齐唱或强混响时若发生误压，可关闭抑制。两端都需要支持 AudioWorklet。
- 房间服务随桌面认证进程启动。建房、管理和结束要求有效桌面会话及 CSRF。手机使用独立麦位令牌，无需解锁桌面。新增或修改站点前仍按仓库授权流程处理。

### 回归测试

```powershell
node --test qa/tingchao/karaoke-room.test.mjs qa/tingchao/karaoke-dsp.test.mjs qa/tingchao/karaoke-playout.test.mjs
# 可选，使用本机 Edge、模拟麦和隔离账号
npm install --prefix .tmp/ktv-test --no-save playwright-core
node qa/tingchao/karaoke-browser.mjs
```

播放测试用固定随机种子模拟批量投递、乱序、丢包、时钟漂移和 200 毫秒停顿。连续扫频测试统计跳变和近静音时长，非周期样本验证副本恢复精度。浏览器用例验证双麦直连和主动丢包修复，再模拟掉线和两轮都没有可用 ICE 候选的情况，检查中转麦最终输出和静音。设置 `SIX_MICS=1` 可覆盖六麦混音。默认把 STUN 指向回环测试地址。用例不证明真实公网 NAT 穿透成功，也不测量物理设备延迟。

## 本地开发

使用 Node.js 24，从仓库根目录运行：

```powershell
npm --prefix apps/aidenos-music ci
node tools/dev-workspace.mjs --site-only --music
```

在 `http://127.0.0.1:8899/` 的桌面内打开听潮。`--music` 管理 8901 音乐后端和 Vite 模块构建监听，编译模块暂存到主站专用资源目录；无需单独打开音乐网页。首次桌面私密门禁沿用仓库既有配置流程，音乐密钥与会话存储由启动器放在独立私有目录。

```powershell
node tools/build-music.mjs
node tools/build-site.mjs
node tools/build-site.mjs --check dist-site
```

音乐依赖、锁文件和源码只属于本工程；主站公开目录保存有意提交的编译模块、CSS、字体与插画。`dist-site` 是由既有主站编译器产生的版本化发布目录。开发源码和诊断脚本不会进入公开目录。

## 边界

- `src/domain.ts` 固定领域类型、Service、Runtime 和桌面宿主接口。
- `src/services` 只访问同源 `/__desktop/music/v1/`，处理账号缓存、并发去重、取消与播放租约；UI 只读取领域数据。
- `src/runtime` 拥有唯一音频元素、队列、媒体键、音量及持久化状态。重复歌曲有不同队列标识。刷新恢复队列和进度，等待用户播放，不保存临时音源 URL。
- `src/lyrics` 解析 YRC／LRC 并回退到纯音乐；UI 只更新当前行和当前词。窗口隐藏时冻结视图订阅并取消视觉 RAF，音频时钟继续。
- `src/ui` 由 Motion 处理页面／面板，GSAP 处理封面展开及分层场景。上下文在卸载或不可见时清理；尊重桌面减少动态效果设置。
- `src/index.tsx` 暴露 `mountMusicApp`、`mountMusicSurface` 和 `ensureMusicRuntime`，销毁视图不销毁运行时。
- `server` 使用固定 SDK 4.41.1，白名单封装上游能力、加密 Cookie 和独立 SQLite 存储，详见[后端说明](server/README.md)。

浏览和歌单编辑要求桌面解锁，写入校验来源与 CSRF。首次播放获取 12 小时租约，锁屏后只允许持有该租约的播放解析。退出音乐账号会清除播放、租约及媒体信息。播放遵循接口实际返回的权限、试听范围和音质。

## 验证与发布

```powershell
npm --prefix apps/aidenos-music test
node --test apps/aidenos-music/server/app.test.mjs
node --test qa/music-proxy-tests.mjs qa/music-workspace-tests.mjs qa/music-release-tests.mjs
```

[浏览器验收](../../qa/tingchao/run-browser.mjs) 通过 OpenCLI 在真实桌面中操作。合成 fixture 使用临时账号、数据库及低音量 WAV；`--live` 只验证官方游客数据和真实音源，不登录或编辑真实账号。结果与截图保存在 `qa/tingchao`，交付范围和发布收据见[实施记录](../../docs/tingchao/PROGRESS.md)。

发布须遵守仓库部署授权与 `rpi-site-publish` 流程。专用 prepare/apply 脚本打包主页、认证网关与音乐服务，检查已审查提交、双层哈希和线上基线，持有共享发布锁后原子切换。树莓派在本机生成私有密钥；失败恢复原指针、配置及服务。音乐 SDK 只监听回环，无新增域名。

字体清单与 Noto 许可、原创素材清单分别位于 `docs/tingchao/font-manifest.json`、`site/assets/fonts/OFL-Noto*.txt` 和 `docs/tingchao/asset-manifest.json`。动态中文通过 unicode-range 分片加载。

本版包含云盘歌曲读取、歌曲评论与点赞回复、本人私密歌单、官方心动歌单、可选桌面歌词，以及 Folia Sonnet / Tilt 歌词呈现。窗口打开后，最小化、最大化／还原和关闭位于内容区右上角，顶部空白处仍可拖动或双击最大化。列表入场共用 `ListEntrance`，按滚动可见范围触发，虚拟列表保持稳定行高；夜间基色为 `#153A30`。云盘暂不提供上传或删除。桌面歌词位于 AidenOS 浏览器桌面内。见[验收记录](../../docs/tingchao-vnext/QA.md)和[生产发布记录](../../docs/tingchao-vnext/RELEASE-20261116.md)。
