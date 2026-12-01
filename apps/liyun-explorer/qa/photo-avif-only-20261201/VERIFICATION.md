# AVIF 上传约束 · 2026-12-01

基于已合并 `3b3f04e` 和本地发布许可修复 `b2432ce`，按用户“上传前压成 AVIF”的要求，取消新照片上传的 WebP/JPEG 降级。原生编码不支持时使用本地 AVIF Worker/WASM，照片过大降低 AVIF 质量；编码失败或预览失败则提示并阻止上传。前端发送前校验 MIME，后端实际解码并拒绝把 JPEG/WebP 改名为 AVIF 的请求。历史 JPEG/WebP 读取仍兼容。界面结构、样式和地图内容未修改。

- `npm test`：27 文件、215 项通过。
- `npm run test:server`：46 项通过；补充将元数据拒绝用例改为真实 AVIF 后，`node --test server/photos.test.mjs` 的 22 项再次通过。
- `npm run build`：TypeScript、Vite 和产物体积约束通过。
- `scripts/browser-photo-qa.mjs`：39 项通过，见 report.json。桌面及横屏移动尺寸均实际存储 AVIF；原生编码不支持时本地 WASM 成功；编码器不可用时不上传；权限、距离、失败重试、刷新回显及过期重登继续通过。
- 发布封装与缓存：8 项通过，编码器许可和 WASM 随不可变版本资源封装。

浏览器使用合成视频帧、模拟定位、测试账号和临时 SQLite，服务器实际解码输出 AVIF。没有访问物理相机、相册或生产服务。本地预览账号服务已重启以启用新校验，测试数据库保留。线上发布仍等待用户提供 SSH 连接信息。
