# 拍照打卡整合验收 · 2026-12-01

初始基线：GitHub `origin/main` / `56f5a25`；独立工作分支 `feat/map-photo-checkin-20261201`。复用此前未提交的现场相机与压缩模块，按当前控制器、账号、卷轴详情和发布地标架构重新接入。原旧工作目录未改写。合并前已同步团队最新 `66466bc`（设置页和地图校名块更新），整合提交 `cca6d9d`；最终前端、API、构建、地图及浏览器检查在该整合版本重跑。所有界面和地图素材均与最新 main 比较。

按用户最终要求仅增加功能；现有地图素材、主界面 CSS、菜单、卷轴动画、演出、标定模型、地标内容、主页与部署脚本保持当前主分支版本。地标详情新增相机与照片区域，原位置确认按钮改为照片上传确认；重置文案告知删除照片。PDF 的地标数量以用户确认的仓库当前内容为准。

环境：Windows、Node v24.20.0、锁文件安装；生产构建 + 无界面 Edge。命令从仓库根执行：

| 检查 | 实际结果 |
| --- | --- |
| `npm --prefix apps/liyun-explorer test` | 27 文件、212 项通过 |
| `npm --prefix apps/liyun-explorer run test:server` | 45 项通过，包含全部默认地标和新发布地标的照片保存与坐标校验 |
| `npm --prefix apps/liyun-explorer run test:studio` | 13 项通过，团队工坊兼容 |
| `npm --prefix apps/liyun-explorer run build` | TypeScript、Vite、产物检查通过；总包约 20.66 MiB，其中拍照后按需编码器约 3.34 MiB，原播放器仍小于 20 MiB |
| `node --test qa/workspace-api-tests.mjs` | 原有 7 项通过；未改写该测试文件 |
| `node apps/liyun-explorer/scripts/verify-calibrated-map.mjs` | 6 份标定文件未变，检查通过 |
| `node apps/liyun-explorer/scripts/asset-manifest.mjs --check` | 通过；新增编码器许可证进入清单，没有替换地图或界面素材 |
| `node apps/liyun-explorer/scripts/browser-photo-qa.mjs` | 49 项通过，三种格式实际上传、SQLite保存与刷新回显；详见 report.json |
| 本地 API 打包并导入入口 | 14 个文件完整，入口可导入；仅本地临时包，没有部署 |

浏览器覆盖游客登录提示、权限拒绝与重试、取消授权后的迟到流释放、后置相机偏好且无音频、距离门槛、实际视频帧提取、按比例压缩、AVIF编码及WebP/JPEG回退、后台暂停、方向切换保留草稿、网络失败不点亮、成功响应丢失后的幂等重试、上传防连点、账号照片回显、刷新恢复与会话过期后重新登录。新版演出通过现有“继续探索”按钮正常结束。

全部位置、视频、账号为合成测试数据，服务使用隔离临时 SQLite 与随机回环端口。没有访问相册、物理相机、真实用户照片、线上数据库或生产服务器。真实手机权限、现场 GPS 和上线持久化需发布后现场确认。代码同步不等同于上线，前端与 API 必须配套发布。
