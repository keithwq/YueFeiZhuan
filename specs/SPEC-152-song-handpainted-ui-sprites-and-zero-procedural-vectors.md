# SPEC-152: 全游手绘宋式器物美术替换程序矢量图与素绢抉择签重铸

- **Spec ID**: `SPEC-152`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-28`
- **Depends On**: `SPEC-132`, `SPEC-138`, `SPEC-139`, `SPEC-142`, `SPEC-150`, `SPEC-151`
- **Code Targets**: `assets/art_manifest.json`, `assets/ui/ui_seal_cinnabar.png`, `assets/ui/ui_seal_celadon.png`, `assets/ui/ui_seal_gold.png`, `assets/ui/ui_seal_muted.png`, `assets/ui/ui_rect_seal_cinnabar.png`, `assets/ui/ui_rect_seal_celadon.png`, `assets/ui/ui_rect_seal_gold.png`, `assets/ui/ui_brush_skip_stroke.png`, `assets/ui/ui_btn_silk_plaque.png`, `assets/ui/ui_btn_celadon_plaque.png`, `assets/ui/ui_btn_cinnabar_plaque.png`, `assets/ui/ui_btn_gold_plaque.png`, `assets/ui/ui_choice_scroll_slip.png`, `assets/ui/ui_choice_scroll_slip_priority.png`, `assets/ui/ui_frame_song_scroll.png`, `assets/ui/ui_ornament_celadon.png`, `assets/ui/ui_ornament_cinnabar.png`, `assets/ui/ui_ornament_gold.png`, `assets/ui/ui_lamp_dim.png`, `assets/ui/ui_lamp_celadon.png`, `assets/ui/ui_lamp_gold.png`, `assets/ui/ui_lantern_warm.png`, `assets/ui/ui_lantern_alert.png`, `assets/ui/ui_jade_octagon_plate.png`, `assets/ui/ui_tactical_order_token.png`, `assets/map/sprite_song_traveler.png`, `assets/vfx/vfx_debate_scroll.png`, `src/ui/song_ui_kit.js`, `src/ui/prologue_story_view.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `src/ui/local_scroll_map_canvas.js`, `src/ui/world_scroll_canvas.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/combat_vfx_stage.js`, `src/ui/song_radar_chart.js`, `src/ui/pouch_and_gift_view.js`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_152.test.mjs`

## 1. 范围与目标（Scope）

彻底根除全游戏所有程序直接输出的几何矢量假冒图标、CSS 旋转菱形/纯圆点/纯色方块印章及现代 Web 左竖条提醒卡片，全面替换为北宋院体工笔与金石器物手绘透明 PNG 贴图体系：

1. **27 枚 32-bit RGBA 手绘北宋器物美术与 9-Slice 装帧贴图落盘（`assets/ui/`、`assets/map/`、`assets/vfx/`）**：
   - **金石斑驳方印与横长石印底图（7 枚）**：`ui_seal_cinnabar/celadon/gold/muted.png`（4 枚方印）+ `ui_rect_seal_cinnabar/celadon/gold.png`（3 枚 9-Slice 横长石印，彻底取代「大宋」「靖康雪·初入辕门」「结卷」「战云隔绝」「门禁」等全部 CSS 扁平色块长方印）；
   - **9-Slice 宋式哑光素绢/天青/朱漆/檀木无黑描边木牌、锦绫大框与飞白笔触（6 枚）**：`ui_btn_silk/celadon/cinnabar/gold_plaque.png`（无黑描边、无杂乱卷草的哑光宋式牌匾）、`ui_frame_song_scroll.png`（回纹包角锦绫卷轴大框）、`ui_brush_skip_stroke.png`（3.09:1 自然宽长比宣纸飞白笔触，彻底取代「跳过片头」「略过序章」「鸣金回城」圆角网页矩形框）；（`ui_choice_scroll_slip.png` / `ui_choice_scroll_slip_priority.png` 资产保留在库，剧场与室内选项组件已按 `SPEC-153` 升级为无框水墨羽化直语行与轻墨堂务行）；
   - **宋式器物微标与三态莲苞灯珠（8 枚）**：`ui_ornament_celadon.png`（青瓷云纹玉珏）、`ui_ornament_cinnabar.png`（朱砂祥云盘长）、`ui_ornament_gold.png`（泥金五瓣梅花）、`ui_lamp_dim.png` / `ui_lamp_celadon.png` / `ui_lamp_gold.png`（三态瓷莲灯珠）、`ui_lantern_warm.png` / `ui_lantern_alert.png`（手绘宋式暖光/急报小宫灯），100% 清零全游 CSS `rotate(45deg)` 旋转菱形、CSS `border-radius: 50%` 纯圆点与 DOM 裸写 `◆`/`◇`/`✦` 几何符号；
   - **核心画布专属手绘精灵（4 枚）**：
     - `assets/map/sprite_song_traveler.png`：少年岳飞青布短打执白蜡木枪北宋工笔透明行客精灵，彻底取代 `local_scroll_map_canvas.js` 的红底双圆环+文字「岳」；
     - `assets/ui/ui_tactical_order_token.png`：北宋鎏金铜兵符令牌透明精灵，取代 `tactical_hex_12x8_view.js` 的金色程序方块+「令」字；
     - `assets/vfx/vfx_debate_scroll.png`：北宋编联竹简与素绢奏疏透明特效贴图，取代 `combat_vfx_stage.js` 的 6 根 `fillRect` 程序矩形假竹简；
     - `assets/ui/ui_jade_octagon_plate.png`：汝窑天青开片正八边形玉盘底图，取代 `song_radar_chart.js` 纯数学绘制的圆底与外框，叠加半透动态水墨能力多边形。
2. **全仓容器去 Web 提醒卡与本传双幅原画立轴择章重铸**：
   - 全仓清零 `border-left: 3px/3.5px/4px` 左粗竖条提醒卡样式（含 `.dialogue-ink-ribbon`、`.ink-choice-slip`、`.dialogue-scroll-box`、`.cab-regiment-box`、`.volume-finale-epigraph`、`.golden-seal-story` 等）；
   - `renderChronicleStartChoiceModalHtml` 重构为汤阴雪晨与汴京帅堂双幅北宋原画立轴并列择章（零纯文本横条列表），全游选项交互形态由 `SPEC-153` 进一步完成对话直语与室内堂务分家重铸。
3. **画布去几何矢量收口**：
   - `tactical_hex_12x8_view.js` 清零 `setLineDash` 虚线圆环、清零机械放射线、清零部队名牌左色条；战棋机关特效改用实盘水墨飞白笔触与暖光墨晕；
   - `combat_vfx_stage.js` 的 `fillCarvedSealStamp` 改绘手绘斑驳印泥底图、`drawDebateProfileVfx` 改绘手绘竹简奏疏贴图、`fillRingShockwave` 优先使用手绘水墨飞白泼墨冲击贴图；
   - `world_scroll_canvas.js` 与 `local_scroll_map_canvas.js` 清零城塞/行客脚下生硬几何描边椭圆圈，改用柔和青绿/泥金墨晕接地光。

- **不包含（Out of Scope）**：不改变既有玩法规则、存档结构、核心数值公式或 DOM ID；动态数据驱动的 12×8 六边形交互网格热区、15 节点曲线飞白驿道与八艺星盘动态数值能力多边形继续由 Canvas 2D 数据驱动渲染。

## 2. 接口与数据契约（契约）

### 2.1 `assets/art_manifest.json`
- 新增 `uiSprites` 分组（或于 `ui` 资产清单登记全部 16 枚 32-bit 透明 PNG 路径与用途），确保离线静态加载零外链。

### 2.2 `src/ui/song_ui_kit.js`
- `renderSongChoiceRibbonGroupHtml(choices, opts)`：
  - 若 `ch.seal` 存在（不限 `isPrimary`），一律渲染手绘印鉴底图承载的单字篆印（`isPrimary` 挂载 `.is-cinnabar-seal`，其余挂载 `.is-celadon-seal`）；
  - 仅在未传入 `ch.seal` 时，渲染手绘青瓷云珏微标 `.dialogue-ribbon-ornament`（兼容保留 `.dialogue-ribbon-diamond` 类名零回归，CSS 改以透明 PNG 美术贴图呈现，彻底移除 `rotate(45deg)`）。

### 2.3 画布模块契约
- `src/ui/local_scroll_map_canvas.js`：加载 `./assets/map/sprite_song_traveler.png` 并于行客定位与步行途中绘制，严禁出现 `fillText('岳')` + 红色实心圆圈假冒图标。
- `src/ui/tactical_hex_12x8_view.js`：加载 `./assets/ui/ui_tactical_order_token.png` 与 `./assets/vfx/vfx_brush_impact_burst.png`，清零 `setLineDash` 与程序金方块。
- `src/ui/combat_vfx_stage.js`：加载 `./assets/ui/ui_seal_cinnabar.png`、`./assets/ui/ui_seal_gold.png`、`./assets/vfx/vfx_debate_scroll.png`，替换 `fillCarvedSealStamp` 程序红方块与 `drawDebateProfileVfx` 假竹简矩形条。
- `src/ui/song_radar_chart.js`：加载 `./assets/ui/ui_jade_octagon_plate.png` 作为正八边形汝窑玉盘实绘底座（同时在无 `drawImage` 的 Node 测试环境中优雅保持数据多边形与色彩契约）。

## 3. 硬性不变量（不变量）

1. **全仓零 CSS 旋转菱形与纯圆点假图标**：`song_scroll_theme.css` 与 `taikou_loop_theme.css` 中，所有装饰微标、菜单点、进度点、相性五阶灯珠、城内灯火、未读提示点均严禁使用 `transform: rotate(45deg)` 几何菱形或 `border-radius: 50%` 纯色圆点；一律使用具真实透明 Alpha 通道的手绘 PNG 美术贴图（`background-image` / `<img>`）。
2. **全仓零左粗竖条 Web 提醒卡**：`song_scroll_theme.css` 与 `taikou_loop_theme.css` 严禁残留 `border-left: 3px` / `3.5px` / `4px` 现代网页 Alert 提醒条样式。
3. **全仓零程序圆圈文字与程序矩形假器物**：`local_scroll_map_canvas.js` 严禁以 `ctx.arc` + `fillText('岳')` 绘制主角圆圈标；`tactical_hex_12x8_view.js` 严禁调用 `setLineDash` 或以纯 `fillRect`+`strokeRect` 假冒军令令牌；`combat_vfx_stage.js` 严禁以 `fillRect` 绘制 6 根程序假竹简或双白线假红方块印；`pouch_and_gift_view.js` 严禁裸写 `◆`/`◇` 字符。
4. **32-bit 透明通道与自然比例护栏**：全部 16 枚新增 PNG 资产必须存在于磁盘、解码为 RGBA 透明图（具备真实透明底边缘，非不透明白底方块），且在 CSS 中采用 `background-size: contain; background-repeat: no-repeat; background-position: center` 锁死自然长宽比不拉伸变形。

## 4. 异常与边界场景（边界）

- **Node 离线无 DOM/无 Image 测试环境**：所有画布模块加载新 PNG 精灵时须检测 `typeof Image !== 'undefined'` 与 `typeof ctx.drawImage === 'function'`，资源未就绪前以柔和墨晕轻量占位，绝不抛异常或阻断首帧渲染。
- **单字/双字印章安全净空**：所有叠加在手绘石印底图上的单字/双字文本须居中留白并微调字号与阴影对比度，确保在朱砂/天青/鎏金斑驳印泥上清晰可辨（对比度 `>= 4.5:1`）。
- **双视口锁死与零回归**：`1280×720` 与 `860×720` 下所有重铸抉择签、模态框、书匣、小舆图、战棋与 1v1 均保持零滚动条、零压盖、零裁切，且既有 `SPEC-101..151` 测试 100% 绿灯。

## 5. 可执行验收标准（验收）

- [x] `AC-152-01`: **27 枚手绘宋式透明美术与 9-Slice 装帧资产完整落盘与 RGBA 校验**：全部 27 枚 PNG 存在于 `assets/ui/`、`assets/map/`、`assets/vfx/` 且登记于 `assets/art_manifest.json`，逐一解析 PNG IHDR 验证为有效 RGBA 32-bit 透明图。
- [x] `AC-152-02`: **全游 CSS 旋转菱形、纯圆点与左粗竖条 Web 卡片彻底清零**：`song_scroll_theme.css` 与 `taikou_loop_theme.css` 零 `rotate(45deg)` 图标菱形、零 `border-radius: 50%` 状态圆点、零 `border-left: 3px/3.5px/4px` Web 提醒条；全游印章类统一切换为手绘石印 PNG 底图。
- [x] `AC-152-03`: **本传启卷双幅原画立轴择章与微标点选重铸**：`renderChronicleStartChoiceModalHtml` 重构为汤阴雪晨与汴京帅堂双幅北宋原画立轴并列择章（零纯文本横条列表与大段说明），主项配朱砂平印「乡」、次项配天青平印「行」；牌匾点选器切换手绘宋式微标。
- [x] `AC-152-04`: **小舆图行客精灵、战棋虎符令与 1v1 竹简印泥全面去程序假图**：`local_scroll_map_canvas.js` 切换 `sprite_song_traveler.png` 且清零红圆圈「岳」；`tactical_hex_12x8_view.js` 切换 `ui_tactical_order_token.png` 且清零 `setLineDash` 与名牌左色条；`combat_vfx_stage.js` 切换 `vfx_debate_scroll.png` 与手绘印泥底图；`song_radar_chart.js` 接入 `ui_jade_octagon_plate.png` 实绘青瓷玉盘底图；`pouch_and_gift_view.js` 清零裸写 `◆`/`◇` 与 `✦` 字符改用手绘宋式微标。
- [x] `AC-152-05`: **全量 SDD 门禁与 100% 回归绿灯**：`node ./scripts/sdd_cli.mjs lint` 0 errors，`node ./scripts/verify_full_suite.mjs` 全量 100% PASS。
- [x] `AC-152-06`: **双视口强制刷新逐屏目视验收**：在 `http://127.0.0.1:5179/` 禁缓存强刷后，于 `1280×720` 与 `860×720` 逐屏截屏目视复核：本传启卷弹窗（用户首图同屏对比）、标题画卷、汤阴局部小舆图少年行客、城内屋檐小宫灯、书匣青瓷八方玉盘与三态莲苞灯珠、1v1 对决与 12×8 战棋，全部呈现纯正手绘宋画器物质感、零程序假图、零报错、零破图、零滚动条。
