# SPEC-139: 千里江山走廊专幅绢本舆图、手绘城塞旌旗题签与地道宋语重铸

- **Spec ID**: `SPEC-139`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-106`, `SPEC-107`, `SPEC-108`, `SPEC-110`, `SPEC-114`, `SPEC-120`, `SPEC-135`, `SPEC-136`, `SPEC-137`, `SPEC-138`
- **Code Targets**: `assets/map/qianli_jiangshan_corridor_hd.jpg`, `assets/map/song_corridor_sprites_hd.png`, `assets/map/song_corridor_sprites_hd.json`, `index.html`, `src/data/corridor_15_nodes.js`, `src/engine/cutscene_timeline.js`, `src/engine/induction_cutscenes.js`, `src/engine/settlement_life_engine.js`, `src/ui/prologue_story_view.js`, `src/ui/song_ui_kit.js`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_106.test.mjs`, `scripts/tests/spec_107.test.mjs`, `scripts/tests/spec_110.test.mjs`, `scripts/tests/spec_120.test.mjs`, `scripts/tests/spec_136.test.mjs`, `scripts/tests/spec_137.test.mjs`, `scripts/tests/spec_138.test.mjs`, `scripts/tests/spec_139.test.mjs`

## 1. 范围与目标（Scope）

在 RPG 渐进漏斗情节主线（`SPEC-101/102/111/114/131/132/135`）全部关单的基础上，从**资产画幅精度、Canvas 宋画渲染语法与北宋地道历史语汇**三个根部层面，一次性重铸大地图舞台及全流程关联画卷引用：

1. **地道宋语正名、大地图 2–3 字无括号专名与轻触收笺检视体验**：
   - 全仓清零 AI 缝合生造词 `坊署`（`步入坊署`、`城中坊署`、`开放坊署`、`所在坊署`），永久纳入世界内叙事词禁扫描；
   - 按据点真实地理形制（`capital` / `prefecture` / `stronghold_bandit` / `strategic_pass` / `border_market`）动态输出地道宋代指令与底栏页签（`入城 / 城内`、`入寨 / 寨内`、`入关 / 关内`、`登津 / 津内`、`入市 / 津市`）；
   - 将 15 据点的 **2–3 字无括号地图专名（`mapName` / `mapNameByScenario`）** 与 **行政建制副题（`adminTitle` / `adminTitleByScenario`）** 彻底分离：大地图常驻题签、顶栏方位、立志谱落脚点与卷宗摘要统一采用无括号历史专名（如 `汴京`、`相州`、`洛阳`、`颍昌`、`岳州`、`杭州`/`临安`），行政建制（如 `东京开封府`）仅作为检视画笺与城内副题低对比小注；
   - 移除 `#world-node-float` 右上角现代网页圆形 `✕` 关闭按钮（`.node-float-close`）、`·` 连缀数据库字段串及驻此态重复 `气力` 行，点击空白绢面、拖动画卷或按 `Esc` 自然收卷。

2. **宋画熟绢题签与手绘宋金五方牙旗（清退 Web 左红条提醒框与方块字贴片）**：
   - `src/ui/world_scroll_canvas.js` 全面移除 `fillRect` 黑底矩形 + 左侧 `4.5px` 红竖条（Web Alert Toast `border-left` 模式）+ 亮黄线框 `strokeRect` + 屋顶 `辕 / 戍` 红金汉字方块贴片；
   - 城池题签重绘为**宋画熟绢题跋签**（温润墨玉熟绢渐隐底衬 + 上下极细泥金暗纹托线 + 微敛八角折角 + 宋刻玉白楷字，零左侧彩色竖条、零刺眼亮黄线框）；
   - 势力归属与主角行辕由插立于城垣侧畔的**手绘宋金旌旗精灵**直观传达（大宋朱红牙旗、岳家军玄赤背嵬帅旗、大金皂雕狼牙旗、伪齐枯黄旗、忠义赤旗，以及主角所在地的鎏金行辕大纛与骏马精灵）。

3. **`2400×2000` 走廊专幅《千里江山》青绿绢本舆图、手绘北宋等距城塞图集与水陆古道**：
   - 新建 `assets/map/qianli_jiangshan_corridor_hd.jpg`（`2400×2000`，`< 1.8 MB`）：100% 画幅专绘「北起太行相州黄河、中贯汴洛颍昌淮泗、南达襄阳江陵鄂州洞庭与京口临安」历史走廊，采用北宋工笔青绿界画方志舆图笔意（王希孟《千里江山图》石青、石绿、赭石矿物设色、细密铁线勾皴、茶褐古绢肌理与清晰河道水系），与工笔界画城塞精灵保持空间频率与材质浑然一体，彻底替代仅占 6% 局部面积的东亚塑料高程图（同步更新开屏五镜片头首镜、标题背景及入世剧场的山河长卷引用，以及 `verify_full_suite.mjs` 核心资产校验表）；
   - 重新标定 `CORRIDOR_15_NODES` 在 `2400×2000` 走廊专幅舆图平川河谷上的舒展地理坐标（横向跨度 `>= 1400px`、纵向跨度 `>= 1200px`、任意相邻据点间距 `>= 180px`），保持与山川河脉走向严格吻合；
   - 新建 `assets/map/song_corridor_sprites_hd.png` 与 `song_corridor_sprites_hd.json`（经茶褐古绢正片叠底调色与边缘宣纸溶底净化的 32-bit RGBA 透明手绘北宋院体工笔 2.5D 城阙、瓮城、军屯坞堡、兵燹残垣、栈道雄关、水津楼船港、山泊忠义寨、互市商津、近景金穗/军屯郊野、五方牙旗与行脚轻骑图集），彻底替代程序几何多边形色块图集；
   - 彻底废除 `ctx.setLineDash` 几何均分流程图虚线与生硬双轨线：水陆路网均按多折点 `waypoints` 绕行山坳与真实河床，以单笔两端收尖飞白的温润赭墨古驿道与石青淡墨水脉勾连。

- **不包含**：严禁修改并行轨道 `SPEC-109` 独占锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`；不改动 RPG 序章多日剧情节拍与 `12×8` 六角快战棋底层数学引擎。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/corridor_15_nodes.js`
- `MAP_DIMENSIONS = { width: 2400, height: 2000 }`
- `CORRIDOR_15_NODES` 每项据点契约规范化：
  - `mapName`: 默认 2–3 字无括号地图专名（`临安`、`汴京`、`相州`、`太行寨`、`风陵渡`、`洛阳`、`颍昌`、`襄阳`、`邓州`、`鄂州`、`江陵`、`岳州`、`盱眙`、`楚州`、`黄天荡`），`name` 与 `nameByScenario` 同步去除括号百科后缀以保证全引擎通知、存档摘要与立志谱落脚地一致纯净；
  - `mapNameByScenario`: 年代差异专名（`1126_jingkang` 下 `linan -> '杭州'`、`xuyi_market -> '盱眙津'`、`huangtiandang -> '京口'`）；
  - `adminTitle` / `adminTitleByScenario`: 行政建制或地理副题（如 `东京开封府`、`西京河南府`、`京西北路朱仙重镇`、`八百里洞庭水寨`、`两浙西路余杭`），仅用于检视画笺与城内副题，绝不拼入大地图题签；
  - `x, y`: 锚定 `2400×2000` 走廊专幅舆图的舒展世界坐标（`x ∈ [320, 2080], y ∈ [220, 1800]`，任意两点欧氏距离 `>= 180px`），并同步校准 20 条 `CORRIDOR_EDGES` 的山水绕行 `curveOffset`。
- 新增导出纯函数：
  - `resolveNodeMapName(nodeDef, scenarioId)`: 返回当前年代 2–3 字无括号地图专名；
  - `resolveNodeAdminTitle(nodeDef, scenarioId)`: 返回当前年代行政建制副题；
  - `resolveNodeEntryLabels(nodeDef)`: 按 `nodeType` 与水陆属性返回 `{ enterVerb, dockLabel }`（`capital/prefecture -> { enterVerb: '入城', dockLabel: '城内' }`；`stronghold_bandit -> { enterVerb: '入寨', dockLabel: '寨内' }`；水津 `strategic_pass -> { enterVerb: '登津', dockLabel: '津内' }`；陆关 `strategic_pass -> { enterVerb: '入关', dockLabel: '关内' }`；`border_market -> { enterVerb: '入市', dockLabel: '津市' }`）。

### 2.2 `assets/map/song_corridor_sprites_hd.json` & `src/ui/world_scroll_canvas.js`
- `song_corridor_sprites_hd.json` 包含全部手绘透明切片矩形 `{ x, y, w, h }`：
  - 城塞与地标切片：`city_imperial`、`city_metropolis`、`city_prefecture`、`city_military`、`city_ruin`、`lm_pass`、`lm_port`、`lm_stronghold`、`suburb_market`、`suburb_farm_gold`、`suburb_farm_green`；
  - 旌旗与行辕切片：`banner_song`、`banner_yue`、`banner_jin`、`banner_qi`、`banner_loyalist`、`banner_headquarters`、`unit_player_cavalry`。
- `resolveNodeVisualProfile(nodeDef, stateNode, intelView, scenarioId)`：
  - 返回 `{ spriteKey, suburbSpriteKey, bannerSpriteKey, visualTreatment, nameplateText, showProsperitySubLabel: false }`；
  - `nameplateText` 严格取 `resolveNodeMapName`，100% 零括号；
  - `bannerSpriteKey` 按可见度与势力返回对应宋金手绘牙旗切片 key。
- `WorldScrollCanvas` 渲染契约：
  - 底图加载 `./assets/map/qianli_jiangshan_corridor_hd.jpg`，图集加载 `./assets/map/song_corridor_sprites_hd.png/.json`；
  - 驿道与水脉循 `waypoints` 样条曲线使用单笔飞白毛笔笔触（`terrain === 'river' || terrain === 'marsh'` 走石青淡墨水脉，其余走赭墨飞白古驿道），全文件零 `setLineDash` 调用；
  - 题签采用宋画熟绢八角折角衬底与泥金细线，零左侧红/蓝彩色竖条；
  - 点击非据点空白绢面时触发 `onDismissNode()` 自动收合 `#world-node-float`。

### 2.3 `src/ui/song_ui_kit.js`、`src/ui/lacquer_cabinet_app.js` & 关联画卷引用
- `renderSongWorldNodeDossierHtml(params)`：
  - 移除 `.node-float-close` 圆形 `✕` 按钮；
  - 头图左下以无框宋刻字呈现纯净专名与低对比建制副题（零括号）；
  - 正文以自然宋语单句呈现守将兵势与风物（零 `·` 字段拼接串，驻此态零重复 `气力` 读数）；
  - 主令按钮按 `isHere` 与 `resolveNodeEntryLabels(node)` 输出 `入城 / 入寨 / 入关 / 登津 / 入市` 或 `启程前往`。
- `#stage-dock` 第二枚页签随玩家当前所在据点动态更新为 `resolveNodeEntryLabels(currentNode).dockLabel`（`城内 / 寨内 / 关内 / 津内 / 津市`）。
- `src/engine/cutscene_timeline.js`、`src/engine/induction_cutscenes.js`、`src/ui/prologue_story_view.js` 中原指向旧塑料浮雕图的山河背景全部切换至 `./assets/map/qianli_jiangshan_corridor_hd.jpg`。
- `scripts/verify_full_suite.mjs` 同步更新核心地图资产校验项并挂载 `SPEC-139`（同时清理 `specModules` 中已由 `ADR-003` 归并删除的旧碎片编号条目，确保全套执行干净利落）。

## 3. 硬性不变量（不变量）

1. **零 AI 生造词与零地图括号铁律**：`index.html`、`src/data/**`、`src/engine/**`、`src/ui/**` 中严禁出现 `坊署`、`步入坊署`、`城中坊署`；全部 15 个据点在任意剧本下的 `resolveNodeMapName` 与 `nameplateText` 严禁包含 `（`、`）`、`(`、`)`，且字数严格满足 `2 <= length <= 3`。
2. **走廊专幅高密度拓扑铁律**：`qianli_jiangshan_corridor_hd.jpg` 尺寸严格为 `2400×2000` 且体积 `< 1.8 MB`；15 据点坐标横向跨度 `max(x) - min(x) >= 1400`、纵向跨度 `max(y) - min(y) >= 1200`、任意两据点间距 `>= 180px`，彻底杜绝 6% 微缩糊团。
3. **零程序几何积木、零流程图虚线、零 Web 左色条框与零圆形 `✕` 钮**：除并行 `SPEC-109` 锁定的 `src/ui/asset_resolver.js` 外，`index.html`、`src/**` 与 `scripts/**` 全面清退 `san11_shanhe_relief_hd` 与 `san11_iso_sprites_hd` 引用；`world_scroll_canvas.js` 严禁调用 `setLineDash`，严禁绘制题签左侧彩色竖条与屋顶 `辕 / 戍` 汉字方块；`song_ui_kit.js` 与 `index.html` 严禁在 `#world-node-float` 渲染 `✕` 关闭钮。
4. **双尺寸零碰撞零遮挡与并行锁隔离**：`1280×720` 与 `860×720` 下 15 节点题签两两零重叠、紧贴城基，点开据点画笺零遮挡邻城与底栏；与并行 `SPEC-109` 保持 100% 零文件锁冲突。

## 4. 异常与边界场景（边界）

- **行脚途中底栏页签文案**：当 `world.playerLocation.inTransit === true` 时，底栏第二页签显示当前途经/出发据点对应称谓并提示行脚途中不可入驻，绝不回退为 `坊署`。
- **画卷拖拽与轻触收笺防误触**：指针按下并拖拽移动距离 `> 6px` 视为平移画卷；原地点按（位移 `<= 6px`）且未命中任何据点热区时，平滑收合已展开的 `#world-node-float`。
- **无头 Node 测试环境**：`WorldScrollCanvas` 与全部导出几何/语义纯函数在无 DOM / 无 `Image` 解码的 Node 测试环境下零报错执行。

## 5. 可执行验收标准（验收）

- [x] `AC-139-01`: 全仓清零 `坊署`（含 `步入坊署`、`城中坊署`）与大地图括号消歧名；15 据点 `resolveNodeMapName` 在 `1126/1134` 双剧本下 100% 为 2–3 字无括号历史专名，`resolveNodeEntryLabels` 按城/寨/关/津输出地道动词与底栏签，`#world-node-float` 移除圆形 `✕` 钮、`·` 拼接字段串与重复气力行。
- [x] `AC-139-02`: `assets/map/qianli_jiangshan_corridor_hd.jpg`（`2400×2000` 走廊专幅《千里江山》工笔青绿绢本舆图）与 `assets/map/song_corridor_sprites_hd.png/.json`（32-bit 透明混绢手绘北宋城塞与五方牙旗图集）实盘落盘且本地静态服务 HTTP 200；15 据点新坐标满足横向跨度 `>= 1400px`、纵向跨度 `>= 1200px`、最小间距 `>= 180px`。
- [x] `AC-139-03`: `world_scroll_canvas.js`、`cutscene_timeline.js`、`induction_cutscenes.js` 与 `prologue_story_view.js` 完成新舆图及手绘城塞旌旗图集挂载，彻底清退 `san11_shanhe_relief_hd`、`san11_iso_sprites_hd`、`ctx.setLineDash` 几何虚线、左侧红竖条亮黄框 Web 铭牌及屋顶 `辕 / 戍` 方块贴片，实装宋画熟绢题签、手绘阵营牙旗及循山谷河脉蜿蜒的单笔飞白古驿道/石青水脉。
- [x] `AC-139-04`: `computeMapLabelLayout`、`frameCorridorFocus` 与 `computeNodeFloatPlacement` 在新走廊坐标下于 `1280×720` 与 `860×720` 双视口保持 15 节点题签两两零重叠、紧贴城基，点开汴京等据点画笺零遮挡邻城且轻触空白绢面可自然收合。
- [x] `AC-139-05`: `node ./scripts/sdd_cli.mjs lint` 与全量已实现 Spec 验收套件 PASS（与 `SPEC-109` 零锁冲突），且 `http://127.0.0.1:5179/` 强制刷新后在 `1280×720` 与 `860×720` 下逐屏截屏目视验收片头山河卷、大地图全景、近景手绘城塞旌旗题签及城/寨/津画笺交互零报错、零破图、零现代网页违和感。
