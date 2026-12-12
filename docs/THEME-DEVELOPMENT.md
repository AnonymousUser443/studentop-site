# AidenOS 主题开发

## 五分钟做出第一套主题

1. 在桌面、开始菜单或「设置 → 主题」打开**主题管理器**。选一套主题并点「编辑副本」，或把下方范例保存为 `campus-morning.aiden-theme.json` 后导入。`id` 是固定标识，修改主题名无需改 ID。
2. 展开编辑器的「图标、配色和字体」，调整预设或直接编辑 JSON。「选择本地图片」支持给桌面、全局应用和系统操作图标分别填素材，「选择字体文件」可给界面、标题和等宽文字嵌入 Web 字体。保存后预览桌面、锁屏和开场，应用后刷新一次。
3. 要把主题随站点发布，将清单加进 [`theme-packs.js`](../site/assets/js/theme-packs.js)，静态素材放 `site/assets/img/`，视频放 `site/assets/media/`。当前两套内置主题可以直接作为范例。开发时可用 `/?themePack=campus-morning&open=theme-manager` 选择已安装的主题。这个地址会保存选择，登录后打开管理器。

```json
{
  "schemaVersion": 1,
  "id": "campus-morning",
  "name": "校园晨光",
  "cover": "assets/img/themes/zhiye/desktop.webp",
  "desktop": {
    "wallpaper": { "image": "assets/img/themes/zhiye/desktop.webp", "mobilePosition": 72 },
    "align": "left",
    "icons": { "style": "outline", "shape": "tile", "size": 48, "labels": "plain" }
  },
  "surfaces": { "material": "glass", "icons": "outline" },
  "typography": { "ui": { "families": ["HarmonyOS Sans SC"], "preset": "sans" }, "display": "serif", "mono": "mono" },
  "lock": { "image": "assets/img/themes/zhiye/boot.webp", "clock": "left", "mobilePosition": 70 },
  "boot": {
    "player": "horizon",
    "image": "assets/img/themes/zhiye/boot.webp",
    "caption": "在良乡见。",
    "duration": 3200
  },
  "motion": { "windows": "lift", "reveal": "fade" },
  "variants": {
    "light": { "accent": "#3f654f", "accent-fg": "#ffffff", "radius-window": 18 },
    "dark": { "accent": "#a7c5b1", "accent-fg": "#203229", "radius-window": 18 }
  }
}
```

## 清单字段 v1

只有 `schemaVersion: 1`、`id` 和 `name` 必填。`id` 为 2–40 字符、小写字母开头，后续可用小写字母、数字和连字符。省略的外观配置沿用青玉纸境。明暗模式独立选择。用户的壁纸、强调色、任务栏对齐和开场预设优先于主题包，可在「个性化」清除覆盖。

| 字段 | 值 |
| --- | --- |
| `name`、`author`、`description`、`cover`、`favicon` | 名称最多 40 字符，作者 48，简介 180。封面省略时用桌面壁纸。`favicon` 设置浏览器标签页图标。 |
| `desktop.wallpaper` | 现有壁纸 ID（`chenyu-live`、`chenyu`、`bloom`、`dusk`、`aurora`、`sakura`、`solid`），或对象 `{ image, name?, video?, position?, mobilePosition? }`。视频以图片作静态回退。 |
| `desktop.align`、`desktop.signature` | 任务栏对齐 `center`、`left`。`signature` 用 `paper` 显示青玉纸境的桌面题签，或用 `hidden` 隐藏。 |
| `desktop.icons` | `style` 为 `color`、`outline`、`mono`，省略时沿用全局。`shape` 为 `none`、`tile`、`circle`，`size` 为 24–60 像素，`labels` 为 `pill`、`plain`、`hidden`。`assets` 只替换桌面图标。 |
| `surfaces` | `material` 为 `paper`、`glass`、`solid`。`icons` 指定全局应用图标风格。`appIcons` 替换桌面、开始菜单、任务栏和窗口上的应用图标。`glyphIcons` 替换搜索、关闭、播放等系统操作图标，可用 ID 见 `ICONS.names`。旧版 `font` 仍可设置标题字体。 |
| `typography` | `ui`、`display`、`mono` 分别设置界面、标题和等宽文字。各角色可选预设 `sans`、`serif`、`mono`、`system`，也可填 `{ preset?, families?, faces? }`。 |
| `lock` | `image`、`clock`（`center` 或 `left`）、`ink`（文字）、`shade`（背景遮罩）、`position`、`mobilePosition`。省略 `image` 时沿用桌面壁纸的静态图。 |
| `boot` | `player` 为 `jade`（粒子）、`horizon`、`still` 或 `video`。`image` 是海报，`caption` 最多 65 字符，`tint` 是强调色，`duration` 为 800–10000 毫秒，`position`、`mobilePosition` 控制构图。`player: "video"` 必须填写 `video`，视频静音播放。`still` 固定显示 800 毫秒。自定义播放器可声明 `options`。 |
| `motion` | `windows` 为 `paper`、`lift` 或 `instant`。`reveal` 为 `particles`、`fade` 或 `none`。系统的减少动态偏好优先。 |
| `variants.light`、`variants.dark` | 各自填写下面的样式变量，键名省略 CSS 的 `--`。 |

- **配色。** `variants` 中的颜色用 `#RRGGBB` 或 `#RRGGBBAA`，`accent` 用六位色。可分别设置界面底色和文字（`bg-*`、`text-*`）、强调色及交互状态（`accent-*`、`hover`、`pressed`、`selected`、`focus-ring`）、桌面图标与标签（`desktop-*`、`shortcut-*`）、任务栏和窗口贴边（`taskbar-*`、`snap-*`）、关闭按钮（`danger-*`）、锁屏控件（`lock-control-*`、`lock-feedback`）及终端（`terminal-*`）。主题编辑器会列出所有受支持字段，代码可读 `ThemeEngine.colorTokens`。显式设置 `accent-hover` 等状态色时采用包内值，用户覆盖强调色时重新计算关联状态色。
- **圆角。** `radius-window`、`radius-card`、`radius-menu` 为 0–24 像素，`radius-control` 为 0–20 像素。
- **动效时长。** `dur-fast` 80–260、`dur` 120–400、`dur-slow` 150–520，单位为毫秒，值为整数。
- **图标素材。** `desktop.icons.assets` 与 `surfaces.appIcons` 的键优先用应用 ID，也可用 `ICONS.appNames` 中的图标 ID。值可填单一图片，也可用 `{ "light": "assets/img/pc-light.svg", "dark": "assets/img/pc-dark.svg" }` 分别提供明暗版本。图标支持同源 SVG 和下述位图格式。
- **字体文件。** `families` 按顺序匹配本机字体，`faces` 可写 `{ "src": "assets/fonts/my-family.woff2", "weight": [400, 700], "style": "normal" }`。支持 WOFF2、WOFF、TTF、OTF，也可填对应的 `data:font/*;base64,...`。`weight` 默认 400，`style` 可为 `normal` 或 `italic`，可用 `unicodeRange` 登记分片。字体缺失或缺字时沿用后备栈。
- **其他素材。** 图片用 `assets/img/` 下的 WebP、PNG、JPEG、AVIF 或同格式的 Base64。视频用 `assets/media/` 下的 MP4 或 WebM，保留海报。`position` 和 `mobilePosition` 为横向裁切位置 0–100，默认居中。导出保留内嵌素材及站点资源路径。单份主题文件上限 1.5 MB，视频和较大的字体文件使用站点路径。

## 运行时接口

| 接入点 | 用法 |
| --- | --- |
| 校验和管理 | `ThemeEngine.validate(manifest)` 返回校验过的清单，失败时抛出字段错误。`list()`、`get(id)`、`has(id)` 查询主题库，`install(manifest, replace)`、`remove(id)` 管理本地主题，`serialize(id)` 导出 JSON。内置主题可另存为副本。 |
| 应用和监听 | `Win.setPref('themePack', id)` 应用，`Win.prefs.themePack` 读取当前 ID，`Win.themeAppearance()` 读取解析后的视觉配置。`Win.bus.on('theme:change', callback)` 订阅切换或外观变化，窗口关闭时调用返回的取消订阅函数。原生应用优先使用 CSS 变量。 |
| 自定义播放器 | 在 `theme-boot.js` 之后、`core.js` 之前加载受信任的站点脚本，调用 `ThemeBoot.register('my-intro', factory, parseOptions?)`。清单的 `boot.player` 填 `my-intro`。工厂接收 `{ surface, spec, reduced }`，返回 `{ art?, sceneAt, duration, stop }`。如需自定义参数，第三个参数须校验 `boot.options` 并返回规范化的 JSON 对象，工厂从 `spec.options` 读取。 |

```js
ThemeBoot.register('my-intro', ({ surface, spec, reduced }) => {
  const art = new Image();
  art.src = spec.image;
  art.alt = '';
  art.style.cssText = 'width:100%;height:100%;object-fit:cover';
  surface.append(art);
  const animation = reduced ? null : art.animate([{ opacity: 0 }, { opacity: 1 }], 600);
  return { art, sceneAt: 0, duration: reduced ? 0 : 800, stop() { animation?.cancel(); art.remove(); } };
});
```

`sceneAt` 是可开始壁纸预载的毫秒数，`duration` 是开场结束时间。`stop()` 负责取消动画、计时器、监听器并释放媒体。预览和实际启动共用注册表，宿主负责跳过、锁屏和授权。用户导入的清单可选择已注册播放器。启动播放器代码随站点发布。

### 知野的分件开场

`zhiye-sticker` 的头部、衣身、袖子和飘巾分存为透明 WebP。ImageGen 绘制的睁眼、闭眼和两种嘴型分别导出为透明 WebP，跟随头部切换。时间轨在 [`zhiye-intro.js`](../site/assets/js/zhiye-intro.js) 中，以毫秒标注眨眼、表情、歪头、挥手和布料动作。`ThemeBoot.mount()` 返回的 `seek(ms)` 可暂停并检视指定姿势。升级开场可提高 `boot.revision`（1–999），该主题的新版开场会为访客播放一次。

本地功能回归运行 `node qa/theme-manager-browser.cjs`。发布前打包用 `node tools/build-site.mjs`，校验用 `node tools/build-site.mjs --check dist-site`。至少检查浅色、深色、窄屏、减少动态，以及缺失媒体时的回退。

「知野的北理生活」为站点默认。29 枚应用和项目图标采用独立轮廓、奶油色描边和校园文具的配色。图案源码见 [`zhiye-sticker-art.mjs`](../tools/zhiye-sticker-art.mjs)，可用 `node tools/build-zhiye-icons.mjs` 导出透明 WebP，需要 ImageMagick 7。主题管理器和浏览器标签页共用单独绘制的银杏手账。
