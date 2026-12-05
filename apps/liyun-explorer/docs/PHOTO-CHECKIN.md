# 地图拍照上传打卡

2026-12-01 基于 `origin/main` 的 `56f5a25` 整合之前未提交的现场拍照功能，并于合并前纳入团队最新 `66466bc` 设置与地图更新。按本次用户确认，以仓库当前地标及团队工坊发布内容为准，不另造两个点位。保留新版卷轴详情、设置、地图标定、区域进度与异步登录。

## 用户流程

登录 → 地图或图鉴选择点位 → 开启定位并到达范围 → 开启相机 → 拍下照片 → 本机压缩预览 → 上传照片并打卡。后端保存成功后才点亮，详情显示账号私有照片与服务端时间；刷新后可再次查看。旧位置打卡可补照片。游客可浏览和定位，新拍照打卡须登录。

开启「播放恭喜演出」时，服务端确认后会收起取景页并进入演出。宣纸燃蚀露出这次提交的照片，重击音和全屏震动对齐朱印触纸。照片完整适应画幅，演出只使用本次上传留在内存里的 AVIF，结束后释放临时地址。GM 模拟打卡使用标明来源的宣纸插画。减弱动效用短淡入和静态落印呈现，音效跟随游戏的声音设置。

十景清单由九处完成变为十处完成时，最后一次落印之后会接入《十景成卷》。模型按地标坐标从纸面升起，镜头掠过圆楼与文体中心，随后拉回总览。减弱动效直接显示终章总览。GM 可从「设置 → 数据 → 预演十景成卷」观看效果，测试存档进度独立于预演。

相机使用 `getUserMedia`、优先后置且不录音；没有相册导入。拍照后停止相机，关闭详情、切后台、取消授权等待也释放媒体轨道。照片按比例缩至长边 1920，不放大或裁剪。上传前统一压缩为 AVIF（先尝试原生，再使用本地 Worker/WASM），必要时降低 AVIF 质量，限 1.5 MiB。编码失败时明确提示并禁止上传，不回退其他格式。历史 WebP/JPEG 记录仍可读取。编码器只在拍照后加载，现有播放器仍受 20 MiB 构建预算约束，编码器单独限 4 MiB。

仅发送压缩照片、点位、本次位置和拍摄时间；不发送原文件名、音频、原图或方向。新上传须在拍照后三分钟内。位置必须在 15 秒内收到、误差不超过 50 米且在点位半径内，不按误差扩大范围。新版定位使用页面单调时钟，上传时转换为等龄墙钟时间。前后端使用相同已确认坐标及半径；有正式发布内容时仅允许其中的活动点位。GPS与照片内容不是防作弊证明。

上传失败保留照片与请求 UUID，支持幂等重试；上传中禁止重复操作。照片只允许当前账号通过 Bearer 接口读取，不生成公开 URL，令牌不放 URL。原始定位不落盘。账号照片、点位和完成状态在同一 SQLite 事务内提交。

## 接口

| 接口 | 行为 |
| --- | --- |
| POST /api/photo-checkins | multipart：photo + JSON metadata（landmarkId、UUIDv4 requestId、capturedAt、location 的 latitude/longitude/accuracy/timestamp）；新增 201，同内容重试 200 |
| GET /api/photo-checkins | 当前账号照片元数据 records |
| GET /api/photo-checkins/:id/image | 当前账号图片；其他账号 404，未登录 401；`?format=jpeg` 兼容预览 |
| POST /api/progress/reset | 清除当前账号照片和探索进度，保留偏好设置 |

全部复用现有同源 `/api`、账号与 Origin 规则，禁止缓存。后端实际解码并核验格式、尺寸、静态帧和元数据，拒绝伪装或损坏图片。最多四个并发上传，繁忙返回 429。前端自动保存、上传与显式重置共用串行队列，旧存档不能擦除已提交照片；后端代际阻止重置期间的迟到上传恢复照片。重置确认文案包含照片，失败保留原旅途。

数据库升级为 schema 3，兼容原 schema 1/2；照片 BLOB 保存在原私有 `LIYUN_DATA_DIR/liyun.sqlite`。生产数据库和备份必须位于仓库及 webroot 外。登录新 ID 不导入游客或上一账号旅途。

## 本地运行和发布交接

Node 24；仓库根执行：

```powershell
npm --prefix apps/liyun-explorer ci
node tools/dev-workspace.mjs
```

手机 HTTPS 隧道继续使用 `LIYUN_DEV_PUBLIC_ORIGIN` 精确来源，见 [REAL-LOCATION.md](REAL-LOCATION.md)。不自动建立隧道或调整服务器。

发布必须同时更新前端和账号 API，并在目标平台安装 Sharp；不能将 Windows 的 node_modules 复制到树莓派。打包脚本 `node apps/liyun-explorer/scripts/package-photo-api.mjs <新的绝对输出目录>` 只生成本地交接包，包含账号服务、共享设置、发布内容读取模块、坐标模型和确认覆盖配置。目标使用 `npm ci --omit=dev`、`node server/server.mjs`，保留原私有数据目录、生产 Origin 与 `LIYUN_CONTENT_FILE` 配置。nginx 请求体限额至少 2 MiB、超时至少 60 秒，WASM MIME 为 application/wasm。上线前备份数据库；旧 schema 2 服务不能直接读取升级后的 schema 3，回滚须配套数据库备份。本次代码同步不执行部署。

## 验证

```powershell
npm --prefix apps/liyun-explorer test
npm --prefix apps/liyun-explorer run test:server
npm --prefix apps/liyun-explorer run test:studio
npm --prefix apps/liyun-explorer run build
node apps/liyun-explorer/scripts/verify-calibrated-map.mjs
node apps/liyun-explorer/scripts/asset-manifest.mjs --check
node --test qa/workspace-api-tests.mjs
```

浏览器脚本 `scripts/browser-photo-qa.mjs` 使用生产构建、合成视频流/位置和真实临时 API/SQLite，需 Playwright 与 Edge。通过 `PLAYWRIGHT_MODULE` 指定模块、`LIYUN_QA_RUN` 指定新的证据目录。它不访问物理相机、相册、生产账号或数据库。实际手机权限、校园 GPS 和线上持久化仍需发布后现场验收。
