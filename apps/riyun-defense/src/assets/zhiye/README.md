# 知野 · 角色资产

## 半身表演

以下半身像使用内置 ImageGen，实际传入知野设定第 01、03 页和用户提供的 `原神参考图1.png`。照片边框前三种反应和引路采用《追光者》的 `lanyan-game-peek-review.webp` 参考探头构图。数据银幕和结尾的半身像参考 `ni-review-lanyan-paint.webp` 的视线和姿势关系。所有图都是透明 WebP，伸出画框的动作由舞台排版、遮挡与时间轴完成。

| 文件 | 生成提示要点 |
| --- | --- |
| `peek-magnifier.webp` | 萌系胸像，身体靠近镜头，一只翡翠灰眼睛隔着黄铜放大镜微微放大，嘴巴小小张开，另一只手靠在想象中的纸边。 |
| `peek-no.webp` | 同一角色胸像，紧张皱眉，两只小手抬起来急忙摆手，张嘴阻止在地图上堆太多叶片。 |
| `peek-stars.webp` | 同一角色胸像，眼中各有金色星形高光，眉眼舒展，小手靠到下巴附近，看到效果变清楚后开怀笑起来。 |
| `half-guide.webp` | 同一角色半身，斜身向画面左侧伸出摊开的掌心，目光顺着手势。放映中用于湖边引路和游戏画框。 |
| `reading-hologram.webp` | 知野在画面右侧，朝左垂眼看数据，托着下巴满意微笑。朝银幕一侧带薄荷青的反光。银幕和数据由程序另画。 |
| `farewell-half.webp` | 微微低头，手里只有一片金色银杏。右上方有微弱暖光，左下方带湖边和松林的青绿色反光。 |

造型依据为用户提供的《知野角色设定集》审阅版，三视图和《原神参考图1.png》分别作为 ImageGen 的角色与画风图像输入。

| 文件 | 出场动作 | 溯源 |
| --- | --- | --- |
| `front.webp` | 正面站定，微闭眼、浅笑 | 原设第 02 页三视图，抠出原图轮廓 |
| `profile.webp` | 侧身朝画面右 | 原设第 02 页三视图，抠出原图轮廓 |
| `back.webp` | 背朝观众，双片围巾可见 | 原设第 02 页三视图，抠出原图轮廓 |
| `lead.webp` | 向左迈步并抬手指路 | 内置 ImageGen，输入三视图与参考画风 |
| `unveil.webp` | 朝画面左侧摊手，目光落向掌心 | 内置 ImageGen，输入三视图与参考画风 |
| `stamp.webp` | 在画面右侧举起小朱印 | 内置 ImageGen，输入三视图与参考画风 |
| `farewell.webp` | 低头端详一枚银杏 | 内置 ImageGen，输入三视图与参考画风 |

角色识别以发顶回环、本人右耳鬓铜花与米白流苏、深竹青围巾、月白竹纹右衽、单枚暖铜扣、炭灰阔腿裤和竹青拼色系带鞋为准。铜花在本人右侧，放映中保留原来的朝向。所有图片均为保留透明通道的 WebP。

内置 ImageGen 原图尺寸为 1024 × 1536，动作图裁去多余空白后以 1200 px 高导出。展卷图清除了角色外的半透明雾层。原设中的轻微纸面底色用相近色连通区域透明化，保留角色线稿。

## 动作图提示词

四张动作图的共同提示词

> Create a single isolated transparent full-body 2D animation character sprite for an original Chinese university campus fantasy presentation. IMAGE 1 is the authoritative official one-page turnaround of 知野 (Zhiye), not a layout to copy. IMAGE 2 is the actual style screenshot reference for rendering only, not a subject or character to copy. Preserve exact modest or light-chibi teenage boy proportions, facial contours, short fluffy MUTED WARM SAGE GREEN HAIR, huge SINGLE LOOP OF HAIR over crown, FOUR-PETAL small copper floral ornament and short lightweight ivory square-ended tassel on CHARACTER'S RIGHT TEMPLE (viewer-left from front), relaxed half-closed smiling eyes with jade irises (uncovered when looking up), deep desaturated sage wrap scarf descending behind him in two unequal leaves with a sparse soft golden cloud embroidery, warm ivory short plain wide-sleeve wrap jacket with green edges, single copper cloud clasp, single sparse bamboo motif at the hem of his left front panel, charcoal wide-leg trousers, real white-sage lace-up sneakers. Preserve the original restraint, campus everyday nature, soft character proportions, gentle slightly mischievous expression. Style borrowed from screenshot ONLY: handcrafted pigment granules, softly layered shaded green cloth, slightly irregular precise painted edges, two to three gentle shade layers and subtle bounce light, not glossy vector-flat art or photoreal. Transparent real RGBA with no background or scenery, no ground shadows, no text, no typography, no symbols, physically credible hands, single character only, weights and identity match the reference. Show entire person plus hands and sole silhouette with at least a 6% margin on each edge.

每张图追加的动作要求

 - `lead` · He is three-quarter turned toward image-left, gently walking with leftward body movement and almost front-facing torso. Image-left forearm reaches outward with an open index-finger pointing hand toward a left frame, palm relaxed, other arm close to torso. Scarf trails very subtly to image-right in still air. A readable guide gesture. Do not add props.
 - `unveil` · A natural broad presenting stance in three-quarter view facing image-left; character settles body, moves left-facing open hand toward a picture or scroll that will be added separately later. Both fingertips are separated from edge of body, toward image-left. His eyes are lightly open, looking toward the presenting palm. Do not draw a scroll, painting, papers, glowing magic or other prop.
 - `stamp` · Three-quarter pointing gaze to image-left, posture slightly leaning as if making a visit mark on an imaginary tabletop. In his image-left hand, he holds a very small weathered muted vermilion carving stamp, solid rectangular body capped with a warm bronze top. Other hand relaxed at jacket. Stamp and hand distinct silhouette. No table, no floating characters, no ground.
 - `farewell` · Completely full-body three-quarter pose facing viewer-left, calm small smile with lowered eyelids. He briefly studies a single small ochre dry ginkgo leaf held close to chest at viewer-left, elbows relaxed. Quiet, natural character acting. No additional props or decoration.
