# SPEC-142: 八方玉盘八艺星盘、宋代实物器物图标库与书匣全盘游戏化重铸

- **Spec ID**: `SPEC-142`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-102`, `SPEC-106`, `SPEC-107`, `SPEC-138`, `SPEC-141`
- **Code Targets**: `assets/items`, `src/data/chronicle_characters.js`, `src/data/song_treasures_and_affinity.js`, `src/engine/character_career_and_ledger.js`, `src/engine/legacy_succession_and_save.js`, `src/engine/pouch_and_affinity_engine.js`, `src/engine/settlement_life_engine.js`, `src/ui/song_radar_chart.js`, `src/ui/pouch_and_gift_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_142.test.mjs`

## 1. 范围与目标（Scope）

彻底根除经折书匣与随身器物系统残留的「网页后台平铺进度条 + 纯文本项目符号列表 + 借用场景/卡牌充当宝物图」反游戏化病灶，将人物属性与物品交互全面升格为太阁立志传级雅宋素绢天青游戏视觉形态：

- **包含**：
  1. **升级八维「八艺」与 Canvas 2D 宋刻错金「八方玉盘」星盘**：
     - 在保持现有 7 维键（`strategy`、`martial`、`governance`、`rhetoric`、`commerce`、`craftMed`、`arts`）100% 向后兼容的前提下，于 `SKILL_KEYS` 新增第 8 维 **`espionage`（谍略机变，星盘简称「谍略」）**，为 40 位具名历史人物、1126/1134 剧本覆盖、自创角色与薪火传承补齐 `espionage` 史实基数（旧档缺省自动安全补全）；
     - 独立导出全量八艺中文映射 `EIGHT_ARTS_ORDER` / `EIGHT_ARTS_META`（**绝不触碰** `SPEC-109` 锁定的 `src/ui/asset_resolver.js`），将「谍略」接入夜游监听、密探查案与新秘籍「《皇城司密探录》」实算；
     - 新建 `src/ui/song_radar_chart.js`，以高清 DPR 缩放 **Canvas 2D（零 `<svg>`）** 绘制汝窑青瓷「八方玉盘」八边形蛛网星盘（四组对称轴：`兵略↔医工`、`武艺↔风雅`、`谍略↔辩才`、`商算↔政事`），外层淡墨双线八卦刻度、青瓷玉盘底晕与半透明石青/朱砂能力面、8 顶点松烟墨二字艺名与数值、支持点击/悬停顶点即时浮现该艺详注，彻底替换 `经折书匣 -> 人物生平` 中 7 根平铺进度条。
  2. **独立宋代实物器物美术图标库（`assets/items/*.webp`）**：
     - 独立产出 28 枚风格统一的北宋工笔暗底器物独立图标（每枚 `256×256` WebP，单文件 `< 60 KB`），100% 覆盖 `SONG_TREASURES` 全部兵刃、甲胄、兵书秘谱、珍玩军符、药石干粮，以及公私钱贯、官银、军粮、战马、重械与御赐金牌；
     - 全量替换 `src/data/song_treasures_and_affinity.js` 中的 `artSrc`，彻底告别拿城内风景/战斗人像牌画糊弄宝物缩略图的旧做法（零 404，零触碰 `SPEC-109` 锁定的 `assets/art_manifest.json`）。
  3. **素绢天青经折书匣全四页签游戏化器物图标重构（举一反三、一次清零）**：
     - **人物生平（`character`）**：废除 `• 沥泉神枪` 纯文本 `heirlooms` 列表与 7 根横条，重铸为「人物立绘与官职卡 + 佩带刃甲双器物图标槽 + Canvas 2D 八方玉盘星盘 + 随身器物图标格阵（点按直达锦囊该物详笺）」；
     - **随身锦囊（`pouch`）**：废除 `18×18` 红字方块+文字行列表，重铸为「刃/甲实景图标佩带槽 + 4 列器物图标格阵（实图 + 稀有度色框 + 存量角标 + 佩带印 + 选中底栏快捷操作）」；
     - **公私军需（`ledger`）**：私囊盘缠、公库官银、粮秣、战马、重械全面升级为宋代器物图标数牌（零纯文字 `｜` 拼接行）；
     - **行在朝局（`court`）**：将 3 根纯网页进度条升级为「宋式朝局势衡仪 + 十二道御赐金牌实体刻槽（逐枚点亮） + 怀中密证器物图标卡」。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 独占锁定的 3 个文件：`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`；
  - 不改变 `CHRONICLE_CHARACTERS` 40 人总数与 30.0% 女性群像比例；不引入外部 npm 依赖或 `<svg>`。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/chronicle_characters.js`
- `SKILL_KEYS` 扩展为 8 维不可变数组：`['strategy', 'martial', 'governance', 'rhetoric', 'commerce', 'craftMed', 'arts', 'espionage']`。
- 新增 `EIGHT_ARTS_META`（有序 8 项，顺时针自正北 12 点位起算，保证八边形上下左右对称）：
  1. `{ key: 'strategy', shortLabel: '兵略', fullLabel: '兵略统帅', roleHint: '沙场布阵、军令运筹与统率三军' }`
  2. `{ key: 'martial', shortLabel: '武艺', fullLabel: '阵前武艺', roleHint: '1v1 枪棒交锋与孤骑冲阵斩旗' }`
  3. `{ key: 'espionage', shortLabel: '谍略', fullLabel: '谍略机变', roleHint: '暗桩监听、夜访抓把柄与反间侦缉' }`
  4. `{ key: 'commerce', shortLabel: '商算', fullLabel: '市舶商算', roleHint: '南北行商、茶马市易与筹措军饷' }`
  5. `{ key: 'craftMed', shortLabel: '医工', fullLabel: '营造医道', roleHint: '城防军械营造与惠民药局救伤' }`
  6. `{ key: 'arts', shortLabel: '风雅', fullLabel: '诗词风雅', roleHint: '雅集填词、金石鉴藏与文士结交' }`
  7. `{ key: 'rhetoric', shortLabel: '辩才', fullLabel: '纵横辩才', roleHint: '朝堂舌战、公堂核账与纵横游说' }`
  8. `{ key: 'governance', shortLabel: '政事', fullLabel: '政事理财', roleHint: '州县治政、抚民屯田与清肃吏治' }`
- 新增 `SKILL_LABEL_EIGHT_ZH` 合并 8 维中文全称，供 UI 层调用（`asset_resolver.js` 内 `SKILL_LABEL_ZH` 保持原样零改动）。

### 2.2 `src/data/song_treasures_and_affinity.js`
- 新增 `SUPPLY_ICON_MAP`：`{ coin, silver, grain, warhorse, heavyGear, goldPlaque, leverage }` 映射至 `./assets/items/item_*.webp`。
- `SONG_TREASURES` 全部条目（含新增 `huangcheng_cipher_manual`《皇城司密探录》研习增 `espionage`）的 `artSrc` 100% 指向 `./assets/items/item_*.webp` 独立实物器物图标（零复用 `./assets/scenes/*` 或 `./assets/cards/*`）。

### 2.3 `src/ui/song_radar_chart.js`
- `renderEightArtsRadarMarkup(skills, { canvasId, activeKey, maxVal = 100 })`：返回含 `<canvas class="eight-arts-radar-canvas">` 与底部单行高亮详注条的宋刻八方玉盘容器 HTML（零 `<svg>`）。
- `mountEightArtsRadarCanvas(container, skills, { maxVal = 100, onSelectKey })`：在 Canvas 2D 上以 `devicePixelRatio` 高清绘制：
  - 外圈八角玉盘错金底纹、3 层同心正八边形刻度蛛网与 8 条对角辐射金线；
  - 依据 8 维实值绘制半透明鎏金/朱砂渐变多边形能力面与 8 枚顶点宝珠；
  - 8 个顶点外侧标注清晰宋体二字艺名与数值，点击/悬停顶点可交互切换详注。

### 2.4 `src/ui/pouch_and_gift_view.js` & `src/ui/lacquer_cabinet_app.js`
- `renderCabinetEquipmentAndIconGridHtml(gameState, { compactLimit })`：渲染佩带刃/甲实图槽与随身器物图标网格（用于 `人物生平` 页签，彻底取代 `•` 纯文本信物列表）。
- `renderPouchCabinetHtml(gameState, { selectedItemId })`：渲染 `书匣 -> 随身锦囊` 页签为佩带槽 + 4 列器物图标格阵 + 底部紧凑选中项实景操作栏（佩带/卸下/研习/服用/献功/展全囊）。
- `renderLedgerCabinetHtml(gameState)` / `renderCourtCabinetHtml(gameState)`：使用 `SUPPLY_ICON_MAP` 渲染钱贯、官银、粮秣、战马、重械图标数牌，以及朝局势衡与十二道御赐金牌实体刻槽。

## 3. 硬性不变量（不变量）

1. **并行文件锁与 40 人基线红线**：零触碰 `assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`；`CHRONICLE_CHARACTERS.length === 40` 且女性占比严格为 `30.0%`。
2. **零平铺进度条 & 零纯文本信物清单红线**：`人物生平` 页签中严禁再出现 `7 根平铺 .meter-bar` 或 `• xxx` 纯文本信物列表；`书匣 -> 随身锦囊` 严禁再用单字红方块列表行代替器物图标格。
3. **独立宋代器物图标实盘铁律**：`SONG_TREASURES` 全部条目与 `SUPPLY_ICON_MAP` 100% 指向 `./assets/items/*.webp` 实盘文件，单文件 `< 60 KB`，零 404，零借用 `./assets/scenes/*` 或 `./assets/cards/*`。
4. **旧存档兼容与零 `<svg>` 红线**：缺省 `skills.espionage` 的旧 SaveV1 存档读入后自动补齐合法数值，八方玉盘全程纯 Canvas 2D 绘制，全仓零 `<svg>`、零中文伪斜体、双视口（`1280×720` / `860×720`）零溢出零滚动条。

## 4. 异常与边界场景（边界）

- **旧存档缺少 `skills.espionage`**：`restoreGameStateFromSnapshot` 与 `mountEightArtsRadarCanvas` 均自动按 `(strategy + rhetoric) / 2` 或角色编年史默认值兜底，绝不渲染 `NaN` 或塌陷顶点。
- **修为突破 100（最高 120）**：雷达星盘半径按 `Math.min(1.08, value / 100)` 柔和外扩并高亮破百金芒，绝不裁出画布边界。
- **随身锦囊为空**：图标格阵展示 4 格素绢天青虚位器物槽与雅致空囊提示，不坍塌高度。

## 5. 可执行验收标准（验收）

- [x] `AC-142-01`: 八维「八艺」数据契约与旧档兼容闭环：`SKILL_KEYS` 含 8 维（新增 `espionage` 谍略机变），全部 40 位 `CHRONICLE_CHARACTERS`（女性占比仍严格 30.0%）、1126/1134 剧本覆盖、自创角色、薪火传承与旧存档还原均具备合法 `espionage` 数值，且新增 `huangcheng_cipher_manual` 与谍略研习/夜游机制实算闭环。
- [x] `AC-142-02`: 28 枚独立宋代器物图标资产（`assets/items/*.webp`）100% 实盘落盘（零 404、单图 `<60 KB`），`SONG_TREASURES` 与 `SUPPLY_ICON_MAP` 100% 切换为专属实物器物图标（零借用 `assets/scenes/` 或 `assets/cards/` 糊弄物品图）。
- [x] `AC-142-03`: Canvas 2D 汝窑青瓷「八方玉盘」星盘实装：`src/ui/song_radar_chart.js` 纯 Canvas 2D（零 `<svg>`）绘制正八边形对称星盘，`经折书匣 -> 人物生平` 彻底移除 7 根平铺修为横条，支持顶点悬停/点选查看该艺详注。
- [x] `AC-142-04`: 书匣四页签全盘器物图标化重铸：`人物生平` 彻底废除 `•` 纯文本随身信物列表改为佩带双槽+器物图标格阵（点按直达锦囊），`随身锦囊` 页签升级为 4 列器物图标格阵，`公私军需` 升级为钱/银/粮/马/械器物图标数牌，`行在朝局` 升级为宋式势衡与十二金牌刻槽。
- [x] `AC-142-05`: SDD 静态治理与并行轨道零冲突：`node ./scripts/sdd_cli.mjs lint` 0 errors，零触碰 `SPEC-109` 锁定 3 文件，`verify_full_suite.mjs` 全部已关单 Spec + `SPEC-142` 100% PASS，全仓零 `<svg>`、零中文伪斜体、零 UI 主角硬编码。
- [x] `AC-142-06`: 双视口（`1280×720` 与 `860×720`）禁缓存强刷实机浏览器逐屏截屏目视验收：① 书匣 `人物生平`（八方玉盘八边形星盘 + 佩带槽 + 器物图标格阵）、② 书匣 `随身锦囊`（4 列器物图标格阵与快捷操作）、③ 书匣 `公私军需`（钱/银/粮/马/械图标数牌）与 `行在朝局`（十二金牌刻槽）、④ `《随身锦囊》` 弹窗与 `《宋坊名物铺》` 全新专属器物图标、⑤ 1v1 战后三件套收获展卷新器物图标，全程零报错、零破图、零压盖、零溢出、零滚动条。
