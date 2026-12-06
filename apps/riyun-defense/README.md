# 理韵寻踪 · 软件工程导论课程设计答辩

七幕，30 个可寻址放映场景。源讲稿中的 15 个内容锚按原顺序展开，最后在湖畔单独谢幕。沙盘用四次操作推进开发节点，镜头会缓慢漫游，也可以拖动接管。

## 本地放映

```powershell
npm run build
npm run preview
```

放映地址为 `http://127.0.0.1:4178/`。在本机首次安装依赖时可从本目录执行 `D:\NodeShared\bin\node-shared.cmd install .`。开发预览用 `npm run dev`，默认端口 5178。

`dist/` 包含字体、舞台画面、两段产品实录和徽记图库。使用本地 HTTP 服务即可离线放映。

公网入口为 [StudentOP 课程设计答辩](https://studentop.cn:14355/riyun-defense/)，也可从主站「项目作品」打开。构建后，由站点所有者授权运行 `bash deploy/deploy-riyun-defense.sh` 发布独立答辩应用。

| 操作 | 快捷键 |
| --- | --- |
| 翻页或推进数据、沙盘 | `←` / `→`，`Page Up` / `Page Down`，或 `Space` / `Shift + Space` |
| 选页 | `G`，可输入页码 |
| 全屏 | `F` |
| 黑屏及恢复 | `B`，黑屏期间的视频会暂停 |
| 演讲者视图 | 在放映窗口按 `P`。双窗共享页码、沙盘阶段和黑屏状态，私有备注与计时只显示在演讲者端 |
| 终章播放或暂停 | 在「十景入画，方寸成卷」按 `V`，也可以从演讲者端操作 |
| 显示或隐藏工具栏 | `H` |
| 快捷键帮助 | `?` |

## 舞台调度

每一拍先确定观众需要看见的证据，再安排出场顺序。角色只在有动作和视线关系时进入画面。工程数据由讲者逐项推进，检验口径和量度与动画一起保留。

- 知野和鹅鸭一起趴在北湖实拍上沿，在架构页分饰玩家和开发者。第 17–20 页用同一身汉服串起遮掩、揭面、落印和引出实录。第 21 页知野指向图纸，Q 版 Codex 接手绘制。发布页的三个知野分别负责装箱、上线和巡检。
- 第 13–14 页展示各色样的 Hex。第 14 页色卡进场后，六位字符逐列跳到对应数值。
- 性能复核用全息银幕逐项显示指标，先给基准，再让数值和比较条相遇。验收环按 195、35、7 这一顺序展开扇面、分类数字和累计数，短按一次翻页器前进一项。知野在屏幕后方看结果。
- 相邻两帧由 `src/choreography.ts` 中卷揭位置、方向与共享画框连接。舞台图幅从全景收成装裱，地图沿原坐标翻到后端架构，赋韵与 HUD 交接同一张实录，宣纸中线转为性能基线，并继续铺成发布路线。
- `src/frames.css` 中的照片装裱有开窗、活动边轨和边角。需要核对证据时可直接打开场景，例如 `/#overview-lake`、`/#studio-sync`、`/#refinement-git` 或 `/#finale`。
- 现场投影形状为 16:9。系统设置减少动态效果时直接显示目标构图。无 WebGL 的设备以同模型的四张静帧放映沙盘。

## 素材和数据

- 讲稿按缘起、筑境、共绘、赋韵、琢玉、成卷、守望组织。逐页备注在 `src/deck.ts`。
- [知野设定与姿势](src/assets/zhiye/README.md) 记录原设和照片边框反应的图像输入。[新增演出素材](src/assets/zhiye/acts/README.md) 记录知野、Codex 和谢幕的图像输入与各页动作。[舞台原画记录](src/assets/art/README.md) 记录北湖主视觉。
- [徽记图库](public/emblems/index.html) 共 154 枚、13 类，逐枚为独立透明 WebP。[素材清单](public/emblems/catalog.json) 有分类、原图输入、生成提示词与文件哈希。
- [项目实录](src/assets/evidence/README.md) 区分真实校园照片、历史版本、模拟定位与合成相机画面。[宣纸迭代重放](src/assets/evidence/paper-iterations/README.md) 对照三个历史版本与一次回退。
- Studio 视频来自隔离草稿双窗口实录。《十景成卷》为 `1582f24` 开发版的原组件、原模型和原镜头，压时为 24 秒，音轨包含原版落题木击。
- [定位](../liyun-explorer/docs/REAL-LOCATION.md)、[Studio](../liyun-explorer/docs/STUDIO-GUIDE.md)、[11 月 15 日性能复核](../liyun-explorer/docs/performance-20261115/QA.md)、[11 月 16 日发布](../../docs/LIYUN-RELEASE-20261116.md)、[12 月 1 日 AVIF 验证](../liyun-explorer/qa/photo-avif-only-20261201/VERIFICATION.md) 为对应工程证据。
