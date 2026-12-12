# 知野的表情研究所

使用 Node.js 22.13+（推荐 24）。在 apps/zhiye 运行，无需安装依赖。

- `npm start` 启动 http://127.0.0.1:4179/ ，可用 PORT 修改端口。
- `npm test` 用临时数据库验证投稿、AVIF 编码、重复请求和收件箱。
- `npm run report` 从 SQLite 生成私有快照，打开输出路径 data/report/index.html 查看涂鸦、文字及参考图各自的投稿数量（可重叠）、文本、署名、北京时间、参考图。再次运行刷新。每封信计一次，支持同一人多次投稿。

## 数据与发布

数据库默认位于 data/ideas.sqlite。正式环境可设置 ZHIYE_DATA 指向站点目录外的持久化私有目录，服务和报表进程使用同一个目录。备份数据库时请用 SQLite 在线备份或先停写。报表含图片副本，不要公开挂载 data 目录。删除投稿时需同步清理导出的副本。

这是独立服务，未纳入主站静态构建。由站点所有者按仓库发布约定运行服务。以下是 HTTPS 反代到 /zhiye/ 的 Nginx 片段，末尾斜杠用于剥离前缀。建议在公网入口按 IP 限速，并监控数据目录占用。

```nginx
# http 块
limit_req_zone $binary_remote_addr zone=zhiye_post:10m rate=6r/m;

# server 块
location = /zhiye { return 301 /zhiye/; }
location = /zhiye/api/ideas {
    client_max_body_size 11m;
    limit_req zone=zhiye_post burst=4 nodelay;
    proxy_pass http://127.0.0.1:4179/api/ideas;
}
location ^~ /zhiye/ {
    proxy_pass http://127.0.0.1:4179/;
}
```

## 资源与约定

- 角色图选自本仓库 apps/riyun-defense/src/assets/zhiye，依据知野审阅版设定。画板支持指针、触摸输入和最近 16 次撤销。
- public/codec 内为 @jsquash/avif 2.1.1 的单线程编码器和参数，许可证随附。图片由浏览器 Worker 编码，长边最多 1440 px，不放大，保留透明度，静态单帧。每张输入限 12 MiB，输出限 2 MiB，最多三张参考图，另可附一张独立涂鸦。服务端校验 AVIF 容器标记和尺寸，不重新解码。
- 仅在最后确认时发送 JSON，图片为 AVIF 的 Base64 数据，不含原件或原文件名。重试同一次请求沿用相同的 Idempotency-Key。刷新页面会清除未寄出的草稿。

## 一键发布

在拥有仓库写权限及树莓派 SSH 访问权限的终端，从仓库根目录执行：

    node apps/zhiye/publish.js --check
    node apps/zhiye/publish.js --publish

第二条命令在 main 上只提交 apps/zhiye，推送到 codex/zhiye-sketch-加提交号的分支，随后按该提交打包，部署到 biteraiden-pi。不会自动合并远端 main。适用现有 /opt/node24、systemd 及 win11-home-projects.conf 环境。需要 sudo -n 权限。数据持久化在 /var/lib/zhiye。发布后校验 https://studentop.cn:14355/zhiye/ 。本机发布若在 GitHub 或 SSH 阶段中断，可在恢复连接后重跑。

树莓派上用以下命令生成私有报表，路径由命令打印。报表不挂到公网。

    sudo env ZHIYE_DATA=/var/lib/zhiye /opt/node24/bin/node "$(systemctl show -p WorkingDirectory --value zhiye)/report.js"
