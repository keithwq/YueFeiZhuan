# SPEC-150: 太阁式汤阴局部小舆图与大小地图共用宋画舆图画布引擎

- **Spec ID**: `SPEC-150`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-28`
- **Depends On**: `SPEC-133`, `SPEC-139`, `SPEC-140`, `SPEC-144`, `SPEC-147`, `SPEC-148`, `SPEC-149`
- **Code Targets**: `assets/map/tangyin_town_map_hd.jpg`, `src/data/tangyin_local_map.js`, `src/ui/song_scroll_map_core.js`, `src/ui/local_scroll_map_canvas.js`, `src/ui/world_scroll_canvas.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_113.test.mjs`, `scripts/tests/spec_133.test.mjs`, `scripts/tests/spec_148.test.mjs`, `scripts/tests/spec_150.test.mjs`

## 1. 背景、意图与方案选型（Intent & Approaches）

### 1.1 视觉与交互根因
1. **平视背景叠贴鸟瞰精灵的透视割裂**：汤阴序章此前以平视雪巷图（`bg_tangyin_frost_lane.jpg`）铺底、直接叠贴 7 枚等距鸟瞰建筑贴片（`bldg_*.png`），造成建筑悬空飘在天际线且 6 图复用 7 处，观感突兀。
2. **序章与大地图重返双底图割裂**：出村后从大地图重返汤阴（`xiangzhou`）又切换为通用石城底图（`bg_song_city_panorama.jpg`），与故里乡野风貌完全脱节。
3. **缺少《太阁立志传》式「天下大舆图 ⇄ 町镇小舆图 ⇄ 室内立绘舞台」统一操作语境**：外层《千里江山》大地图已建立成熟的宋画 Canvas 拖拽/缩放/熟绢题签/沿道行脚 UX（`SPEC-139` / `SPEC-140` / `SPEC-151`），汤阴作为主角扎根数日的立志故里，理应采用同一套局部小舆图交互语言。

### 1.2 架构方案选型（已选定方案 A）
- **方案 A（已选定）**：**抽取大小地图共享宋画舆图内核（`song_scroll_map_core.js`） + 数据驱动局部小舆图（`local_scroll_map_canvas.js`） + 专幅手绘北宋青绿俯视《汤阴县 · 永和乡舆图》（`assets/map/tangyin_town_map_hd.jpg`）**。七处汤阴院落与汤河木桥、冬雪村道原生绘入整幅舆图底画，彻底取消悬浮 `bldg_*.png` 贴片；序章汤阴与大地图重返汤阴 100% 复用同一套小舆图画布；未来汴京、太行寨等据点亦可按同一数据配置扩展为局部小舆图。
- **方案 B（弃用）**：单独编写不共享内核的汤阴专用画布——会导致拖拽、缩放、飞白路径与熟绢题签两套代码分叉维护。
- **方案 C（弃用）**：继续沿用 `bg_song_city_panorama.jpg` 加贴片平移缩放——无法根治石城违和与悬浮贴片问题。

### 1.3 范围边界（Scope & Non-Goals）
- **包含**：
  1. 抽取 `src/ui/song_scroll_map_core.js`，供外层 `WorldScrollCanvas` 与内层 `LocalScrollMapCanvas` 共用；
  2. 新建 `assets/map/tangyin_town_map_hd.jpg`（`2000×1400`，`< 1.5 MB`）与 `src/data/tangyin_local_map.js`（7 处汤阴地标 + 北道官道出口坐标、村道多折点样条边、最短村道寻路）；
  3. 汤阴序章（含沙盒 7 地标与兼容轨 5 地标）与大地图重返汤阴（`nodeId === 'xiangzhou'` 非焦土态）统一渲染 `LocalScrollMapCanvas`，彻底清除汤阴界面的 `bldg_*.png` 悬浮贴片；
  4. 严格复刻《太阁立志传》与 `SPEC-139` / `SPEC-151` 大地图一致的 UX：左键拖拽平移、滚轮缩放、贴边防露底、单笔飞白赭墨村道、零碰撞仿古熟绢八角折角题签、昼夜四时辰天光与子夜暖灯/打烊态、悬停高亮与简注、点击地标后主角沿村道短促平滑步行抵达门口再推门入室（兼容 `SPEC-149` 专属内景、`SPEC-143/146` 门前挡驾弹层与 `SPEC-111` 乡里改造灯火反馈）。
- **不包含（Out of Scope）**：
  - 不改造其他 14 座州府/关寨（汴京、临安、太行寨等暂保持现有 `city-panorama-stage`，零破坏）；
  - 不改变 `SPEC-148/149` 已确定的七大设施玩法数值、五日慢节奏毕业门禁、专属室内宋画与逐日晨报逻辑。

---

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/song_scroll_map_core.js`（大小地图共享宋画舆图内核）
导出纯函数与交互原语，被 `world_scroll_canvas.js` 与 `local_scroll_map_canvas.js` 共同引用：
- `computeEdgeControlPoint(nodeA, nodeB, edge)` / `sampleQuadraticPoint(p0, cp, p1, t)` / `sampleEdgePathPoint(nodeA, nodeB, edge, t)` / `evalCatmullRom(p0, p1, p2, p3, t)`
- `computeMapLabelLayout(nodes, worldToScreenFn, measureTextWidthFn, options?)`：确定性零碰撞题签排版，严控题签中心紧贴锚点基座。
- `drawNaturalSongPathway(ctx, nodeA, nodeB, edge, worldToScreenFn, highlighted)`：单笔两端收尖飞白赭墨古道 / 石青淡墨水脉，严禁 `ctx.setLineDash`。
- `drawSongSilkNameplate(ctx, lb, styleOpts)`：宋画仿古熟绢暖宣八角折角题签（松烟墨字 + 淡赭金双细线），支持 `isSelected` / `isHovered` / `isPrimary` / `isClosed` / `isVolumeSealed` / `fogVeil` 等状态，零左侧彩色竖条、零亮黄线框。
- `drawPhaseAtmosphereOverlay(ctx, width, height, phase)`：晨曦 / 午时 / 暮色 / 子夜四时辰统一天光叠层。
- `drawWarmLanternGlow(ctx, cx, cy, phase, radius?)`：暖金灯火光晕（用于子夜营业屋宇、主焦点与村貌改造点亮）。
- `clampScrollCamera(camX, camY, zoom, viewW, viewH, mapW, mapH)` 与 `computeMinCoverZoom(viewW, viewH, mapW, mapH, floorZoom?)`。

### 2.2 `src/data/tangyin_local_map.js`（汤阴局部小舆图数据）
- `TANGYIN_MAP_DIMENSIONS = Object.freeze({ width: 2000, height: 1400 })`
- `TANGYIN_LOCAL_NODES`：定义 7 处常驻地标 + 1 处北道出镇口（`north_road_exit`）：
  - 每项包含：`id`（与 `TANGYIN_SANDBOX_LOCATIONS` 对齐：`cottage` / `zhoutong_yard` / `market` / `smithy` / `clinic` / `tavern` / `city_gate`；兼顾经典 5 地标 `village_gate` 映射至 `tavern` 村口地景）、`settlementBuildingId`（分别映射 `residence` / `barracks` / `market_ward` / `tangyin_smithy` / `tangyin_clinic` / `tangyin_tavern` / `yamen`）、`name`、`seal`、`x`、`y`、`hitRadius`、`labelPref`、`lanternOffset`；
  - 坐标跨度满足 `max(x) - min(x) >= 1100`、`max(y) - min(y) >= 650`，任意两地标欧氏间距 `>= 240px`，与 `assets/map/tangyin_town_map_hd.jpg` 实绘院落精准对齐。
- `TANGYIN_LOCAL_EDGES`：连接七处地标与汤河木桥的多折点自然村道（含 `waypoints`），构成全连通无向图。
- `findTangyinLocalPath(fromNodeId, toNodeId)`：BFS/最短路返回村道节点 ID 序列，供主角沿村道平滑行进与路径高亮使用。

### 2.3 `src/ui/local_scroll_map_canvas.js`（通用数据驱动局部小舆图组件）
- 导出 `LocalScrollMapCanvas` 类：
  - 构造参数：`(canvas, { mapDimensions, mapImageSrc, nodes, edges, findPathFn, onActivateNode, onHoverNode, onDismiss })`；
  - 完整继承大地图同款手势：左键按住拖拽平移（位移 `> 6px`）、鼠标滚轮缩放、点击防误触（位移 `<= 6px`）、单击空白绢面触发 `onDismiss()`、双视口（`1280×720` / `860×720`）自动 `frameLocalFocus()` 居中取景；
  - `render(viewModel)`：绘制专幅舆图底画、四时辰天光、飞白村道（悬停/行进中路线暖金高亮）、地标状态圈（主焦点朱砂流金呼吸光环 / 改造暖灯 / 子夜闭户暗态 / 门禁锁态）、主角当前所在处标记（或 `rAF` 步行途中标记）与零碰撞仿古熟绢题签；
  - `walkToAndActivate(targetId, onArrived)`：若主角不在目标地标，沿 `findPathFn` 样条村道执行短促平滑步行动画（`260–420ms`，`prefers-reduced-motion` 或无头环境直达），抵达门口立即触发 `onArrived(targetId)` 推门入室（或触发子夜打烊/门前挡驾提示）；
  - `destroy()`：完整卸载 `window` 级鼠标监听与在途 `rAF`，杜绝切屏泄漏。

### 2.4 视图与主控接入（序章 × 大地图重返双端统一）
- `src/ui/prologue_story_view.js`：
  - `renderTangyinHubStage` 挂载 `<canvas class="tangyin-local-map-canvas">` 与 `LocalScrollMapCanvas`，记录玩家当前所处汤阴地标 `prologue.currentLocation`，点击任意地标沿村道步行进入 `actions.enterTangyinSpot(spotId)`；
  - 保留并完整兼容顶部汤阴地名匾、立志契印 5 印条（`SPEC-149`）、乡里营造/略过序章按钮、居中收获展卷与底栏实时悬停/时辰轻提示条，且保留供无障碍与自动化核验的语义锚点数据属性（零悬浮 `bldg_*.png` 贴片）。
- `src/ui/settlement_and_duel_views.js`：
  - 当 `nodeId === 'xiangzhou'` 且 `node.prosperity !== 'scorched'` 且 `gameState.scenarioId === '1126_jingkang'`（或使用 `tangyin_hometown` 模版）时，渲染与序章 100% 同源的 `LocalScrollMapCanvas`（7 处汤阴设施 + `north_road_exit` 出镇口 + 门前挡驾弹层 + 卷章态势条 + `出城行脚` 按钮）；
  - 点击非家宅建筑沿村道步至门口触发 `visit-bldg`，点击 `residence`（岳家茅舍）触发 `toggle-residence`，点击 `north_road_exit` 触发 `back-world` 返回外层《千里江山》大地图；
  - 焦土废墟态及其他 14 座城市继续走 `city-panorama-stage` 零回归。
- `src/ui/world_scroll_canvas.js`：
  - 改为从 `src/ui/song_scroll_map_core.js` 导入共享几何、飞白古道、熟绢题签与天光绘制函数，保持所有既有导出签名与渲染表现 100% 不变。

---

## 3. 硬性不变量（不变量）

1. **零悬浮建筑贴片铁律**：汤阴序章与大地图重返汤阴（非焦土态）均使用专幅手绘《汤阴永和乡舆图》（`assets/map/tangyin_town_map_hd.jpg`，`2000×1400`，`< 1.5 MB`）与 `LocalScrollMapCanvas`，严禁在汤阴地图上叠贴 `bldg_*.png` 贴片。
2. **大小地图同源 UX 与零虚线铁律**：`world_scroll_canvas.js` 与 `local_scroll_map_canvas.js` 共同依赖 `song_scroll_map_core.js`；两张舆图均支持拖拽平移、滚轮缩放、贴边防露底、零碰撞仿古熟绢暖宣题签与单笔飞白古道，全链路零 `ctx.setLineDash`、零 Web 左色条框、零圆形 `✕` 钮、零 `<svg>`、零中文伪斜体。
3. **汤阴坐标防重叠与全连通铁律**：`TANGYIN_LOCAL_NODES` 7 处地标坐标任意两点欧氏距离 `>= 240px`，`computeMapLabelLayout` 在 `1280×720` 与 `860×720` 双视口下所有题签两两零重叠；`findTangyinLocalPath` 对任意两地标均返回有效连通路径。
4. **双端状态与测试零回归铁律**：序章 7 地标慢节奏（`SPEC-148`）、5 地标兼容轨（`SPEC-111/144`）、专属内景与 5 印条（`SPEC-149`）、卷二相州王彦多重门（`SPEC-146`）以及外层大地图全部规范（`SPEC-106/107/110/136/139/140`）100% 零回归。
5. **无头 Node 与内存安全铁律**：`LocalScrollMapCanvas` 及其路径/排版纯函数在无 DOM 环境下零报错；每次离开汤阴地图舞台时必须调用 `destroy()` 清理全局事件监听与 `rAF`。

---

## 4. 异常与边界场景（边界）

- **子夜打烊点选**：在子夜点击打烊铺面时，不强行推门入室，弹出避让底栏的温润宋语打烊提示并留在汤阴小地图。
- **卷二跨州府门禁挡驾**：大地图重返汤阴处于卷二且未获引荐时，点击 `永和私塾 · 戍楼（yamen）` 正常拉起 `SPEC-143/146` 门前挡驾弹层而非越权直入。
- **宽窄双视口与快速连点**：在 `1280×720` 与 `860×720` 下拖拽、缩放或连点多个地标时，新的 `walkToAndActivate` 请求干净取消旧步行 `rAF` 并转向最新目标，绝不出现双重触发或页面滚动条。
- **本地资产加载中回退**：在 `tangyin_town_map_hd.jpg` 尚未解码完成前，画布以温润古绢底色 `#e7d9bc` + 村道与熟绢题签先渲染，加载完成回调即时重绘，绝不黑屏或抛错。

---

## 5. 可执行验收标准（验收）

- [x] `AC-150-01`: **大小地图共享舆图内核重构零回归**：`src/ui/song_scroll_map_core.js` 承接飞白古道、仿古熟绢题签、零碰撞题签排版与镜头边界工具；`world_scroll_canvas.js` 完成迁移接入，全链路零 `ctx.setLineDash`，外层大地图既有规范（`SPEC-106/107/110/136/139/140`）100% PASS。
- [x] `AC-150-02`: **专幅《汤阴永和乡舆图》实盘落地与连通拓扑**：`assets/map/tangyin_town_map_hd.jpg`（`2000×1400`，`< 1.5 MB`）实盘就位且 HTTP 200；`TANGYIN_LOCAL_NODES` 完整映射 7 处汤阴地标与 `north_road_exit`，任意两地标间距 `>= 240px`，`findTangyinLocalPath` 任意两点全连通，`computeMapLabelLayout` 在 `1280×720` 与 `860×720` 下题签零重叠。
- [x] `AC-150-03`: **序章汤阴与大地图重返 100% 同图同交互**：汤阴序章与大地图重返汤阴（`xiangzhou` 非焦土态）均挂载 `LocalScrollMapCanvas` 并彻底移除 `bldg_*.png` 贴片；支持拖拽平移、滚轮缩放、主角沿村道平滑步行入室、子夜灯火/打烊态、乡里改造标记与北道口返回大地图，并保持 `SPEC-146` 卷二门前挡驾与经典 5 地标轨零回归。
- [x] `AC-150-04`: **全量自动化验收与 SDD 治理门禁全绿**：`scripts/tests/spec_150.test.mjs` 完整覆盖上述真实状态流与渲染断言，相关历史测试口径同步更新，`node ./scripts/sdd_cli.mjs lint` 0 errors，`node ./scripts/verify_full_suite.mjs` 100% PASS。
- [x] `AC-150-05`: **实机强制刷新双视口逐屏目视验收**：在 `http://127.0.0.1:5179` 强刷后于 `1280×720` 与 `860×720` 双视口逐屏截屏目视复核：① 序章汤阴小舆图白昼/子夜灯火与立志五印条零叠压、② 拖拽/缩放与点击地标沿村道步行切入室内实景、③ 大地图点击汤阴入镇重返同一张小舆图及点北道口/出城行脚返回大地图、④ 外层大地图回归零破图与零 console 报错。
