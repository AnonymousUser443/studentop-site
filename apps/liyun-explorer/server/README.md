# 理韵寻踪 · 账号 API

Node 24内置HTTP、SQLite与crypto；照片校验新增Sharp运行依赖，在应用目录执行 `npm ci`。游客入口独立于账号服务；照片上传需要登录。照片接口、schema3和发布包说明见[PHOTO-CHECKIN.md](../docs/PHOTO-CHECKIN.md)。

## 运行配置

从仓库根执行 `node tools/dev-workspace.mjs`，完整模式自动托管本 API、主页和三个前端，统一启动、健康检查与退出清理。API 固定监听 127.0.0.1:8787，前端仍通过同源 `/api` 访问；无需额外终端。启动失败或子进程异常退出会清理本次服务，保留外部服务。

单独调试 API 时，可在退出自己启动的完整模式后运行 `npm --prefix apps/liyun-explorer run server`。下表的 Host、Port 和生产 Origin 设置用于独立运行；统一开发启动器固定使用回环开发契约，不受这些独立服务的网络覆盖值影响，仍遵循 `LIYUN_DATA_DIR`。生产变更须遵守[部署政策](../../../DEPLOYMENT-POLICY.md)。

| 变量 | 说明 |
| --- | --- |
| LIYUN_API_HOST | 默认 127.0.0.1；生产必须只监听回环 |
| LIYUN_API_PORT | 默认 8787，也兼容 PORT |
| LIYUN_DATA_DIR | 默认本模块旁的 data 目录；生产必须在 webroot/仓库外，例如 /var/lib/liyun-account |
| NODE_ENV | 生产设置 production |
| LIYUN_PUBLIC_ORIGIN | 生产必填精确 HTTPS origin，含公开端口，无尾斜杠；缺失/非法拒绝启动 |
| LIYUN_DEV_PUBLIC_ORIGIN | 可选手机开发测试地址，例如当前隧道的完整HTTPS origin。统一启动器和独立开发服务均支持；本机来源继续可用，其他隧道地址仍拒绝。不能用于生产 |

开发命令（仅由负责人执行）：

```sh
node server/server.mjs
```

前端请求走同源 /api，开发由 Vite 反代，生产由 HTTPS nginx 反代。生产 POST/PUT 必须带匹配 Origin；不启用 CORS。入口按 realpath 判断，支持 current 软链。

## GM 内部测试

从仓库根目录运行 `npm --prefix apps/liyun-explorer run dev:internal`，打开 `http://127.0.0.1:5175/`。内测客户端使用独立端口和 `.private/liyun-internal/data/` 的 SQLite 存档，可和普通开发版分别运行。内测账号使用统一访问口令，GM 学号为 `1145141919810`，显示昵称为 `Aiden`。

- 地标详情里的 GM 按钮会保存测试打卡并触发正常的收录、揭纸、音效与演出，已收录地标可重播。模拟打卡不生成照片；需要测试现场拍摄时可使用原有拍照入口。
- 设置的「数据」页可一键解锁全地图或一键收录全部地标。「解锁全地图」只改变分区；「收录全部地标」同时补齐打卡进度。可用同页的「重置探索进度」重新测试。

在另一份签出里首次配置时，用本机私密输入将口令经 stdin 提供给 `node apps/liyun-explorer/scripts/dev-internal.mjs --init`。该命令创建配置和 GM 账号；访问口令只保存为带盐摘要。

### 正式站 GM 测试

正式站从入口的「GM 内测入口」走 `POST /api/auth/gm-login`，同一个学号可同时拥有正常游戏身份与独立测试身份。管理员在自有设备生成专用口令，将带盐摘要和随机存储密钥保存在服务数据目录的 `gm/access.json`，并准备空的 `gm/data/`。文件权限为 0600，目录为 0700，由账号服务用户持有。

测试账号的会话、照片、打卡和重置通过 `gm/data/` 中的独立 SQLite 处理。普通账号即使学号相同也无法使用 GM API。浏览器进入 GM 会话期间保留原来的本机存档，退出测试后恢复该存档。

## 认证与迁移

- 普通页面只要求填写昵称和自选游戏 ID。浏览器为该 ID 生成随机设备凭据，保存在此站点的 IndexedDB，再交由现有登录 API 校验。清除站点数据或更换浏览器会失去该设备凭据。已有口令账号仍可通过「旧账号登录」访问存档。
- 新口令用随机 16 字节盐、scrypt 64 字节摘要；校验 timingSafeEqual。错误口令不会更新昵称/登录时间/进度或签发会话。
- 当前数据库schema3新增照片表及上传/重置代际，schema2正常账号与会话继续有效。schema1仍沿用锁定迁移：旧无口令账号锁定、旧令牌撤销，不能从公开接口设置首口令。
- 管理员迁移只对已线下核验的旧账号开放，见[迁移步骤](<../docs/ACCOUNT.md#旧账号的受控迁移>)。无账号恢复/迁移 HTTP API。
- 会话仍为随机 32 字节 Bearer token、30 天有效期，服务端仅存 SHA-256。
- 账号 5 次失败 / 5 分钟；共享 socket 600 次失败 / 5 分钟仅作高阈值防滥用。429 带 Retry-After，窗口内不继续哈希；不信任客户端伪造的 X-Forwarded-For。节流为有界进程内状态，重启会重置，不能代替边缘防护。
- 登录校验在 Node 工作线程池执行，同一账号一次只接收一个登录；服务同时处理两份哈希，最多排队 24 份。拥塞时返回带 Retry-After 的 503，已有会话可继续访问存档。仅提交账号更新时持有 SQLite 写事务。

## 云存档边界

[进度清洗](<progress.mjs>)兼容 v1/v2/v3 并输出 v3。v1 演示打卡不升级，v2/v3 保留有效打卡及固定公共锚点。设置与前端共用 [严格白名单](../shared/game-settings.mjs)：music/volume/quality/reducedMotion/track/qualityPreset/qualityOverrides/autoDegrade/degradedFrom/uiSound/uiSoundChoices/reduceFlash/hudScale；覆盖项也逐字段、逐类型校验。raw GPS、朝向、未知字段、口令或令牌均不传播。SQLite 数据库 schema 仍为 2，无需重建数据库；JSON 存档版本与数据库版本不同。

部署 API 时须包含 `shared/game-settings.mjs`，并保持相对目录。v3 前端应与支持 v3 的 API 配套发布；旧 API 会拒绝新存档。此处仅记录代码契约，不授权部署。

playerUV 只允许起点或已发现地标的固定 UV，任意坐标回落起点。v1 演示仅保留合法设置，转为 v2 空打卡，不把旧点击升级成 GPS 打卡。启动时清洗旧快照并删除不再有效的旧台账；旧备份/WAL历史需管理员按保留策略安全清理，不宣称物理擦除。

## 回归交接

在应用目录执行以下回归；具体通过结果应记录对应提交和测试环境：

```sh
npm run test:server
npm test -- --run src/account.test.ts
```

[存储回归](<store.test.mjs>)覆盖口令校验/接管拒绝、随机盐、过期、真实 schema1 锁定及受控迁移、敏感字段不落盘。[HTTP 回归](<server.test.mjs>)覆盖完整流程、JSON 类型/长度、同源、失败节流与云清洗。[客户端回归](<../src/account.test.ts>)覆盖仅一次口令请求、禁缓存/跳转、HTTPS 以及 GPS/未知字段传输拦截。

完整[账号契约](<../docs/ACCOUNT.md>)与[部署说明](<../../../deploy/pi-liyun/ACCOUNT-API.md>)。
