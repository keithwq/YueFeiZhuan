# SPEC-135: 初抵汴京街市见闻、帅堂阵图考校、实景军令遭遇与私域双锚点主循环

- **Spec ID**: `SPEC-135`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-103`, `SPEC-104`, `SPEC-106`, `SPEC-110`, `SPEC-111`, `SPEC-114`, `SPEC-119`, `SPEC-120`, `SPEC-132`, `SPEC-133`
- **Code Targets**: `src/engine/induction_cutscenes.js`, `src/data/song_cases_and_nightlife.js`, `src/engine/settlement_life_engine.js`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/taikou_loop_theme.css`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_135.test.mjs`

## 1. 范围与目标（Scope）

彻底根除「刚抵汴京城门即被传送门吸进帅堂、答一题直接空降领兵 300 人」的 AI 速通割裂感，让白身岳飞从「相州汤阴」到「步入东京汴梁街市」再到「留守司辕门投效、宗泽阵图考校与风陵渡实景军令」始终保持真实人类步步入世的呼吸节奏：

1. **初抵汴京：先以白身过客踏入东京街市（废除触城门瞬移授官）**：
   - 1126 白身岳飞（`careerTier === 1`）自相州按天行脚抵达汴京城外时，**严禁强行瞬切进宗泽帅堂直接授官领兵**；
   - 先触发克制的**「初入东京汴梁 · 街市见闻」**过场（`kaifeng_first_arrival`：亲眼目睹城头弓弩戒严与内城樊楼笙歌并存的诡谲反差，与宣德门外伤退老卒简短搭话闻得京城实情，严禁由旁白或路人口播攻略式路线指令），随后自然以真实白身身份步入**汴京城内全景**；
   - 白身入城后的门第挡驾、校场投前军统制刘浩入伍、基层巡哨历练及触发宗泽破格识拔的完整五阶晋身链由 `SPEC-140` 声明式纪传引擎统一调度。
2. **汴京「宗泽帅堂古阵图考校」与渐进受职**：
   - 使用室内烛火帅堂实景底图（`./assets/scenes/scene_kaifeng_shuaitang.jpg`），23 岁青年无须岳飞立绘与宗泽立绘对席。
   - 先有老帅观相问询身世的沉稳铺垫，再展卷抛出真实**北宋步骑残局考题**（3 选 1 战术辨析），严禁剧本替岳飞自动抢答。
   - 玩家亲手识破僵守古阵之弊、选出因势应变之策后，方由岳飞亲口答出名句「阵而后战兵法之常，运用之妙，存乎一心！」并获拔擢为**效用小校**（若选稳健守成之策，宗泽亦给出差异化点评与磨砺安排）。
   - 大地图多日行脚沿山水古驿道逐日可视推进（`WorldScrollCanvas.prototype.setTravelProgressMarker` 支持驿道轻骑插值）。
3. **主线军令全链路 RPG 化与编年主线前置门禁（零提前剧透）**：
   - 领受首道主线军令「探明黄河风陵渡金骑虚实」后，肉身行脚赴风陵渡执行必触发实景人物遭遇（王彦多轮对手戏 + 金骑斥候 1v1 秘技札实战试锋），战罢严格遵循 `SPEC-132` 与 `SPEC-114` 直连**风陵渡战后多轮对谈收尾剧情**（与王彦核对截获金骑渡口密报与冰期缓急，绝不干瘪弹回城内或单句简报打发）；
   - 返抵汴京治所牙帐当堂复命触发 **宗泽复命庆功短剧场**，并自动衔接下一阶段 1126 靖康编年主线军令；
   - 所有续奉主线军令（`case_kaifeng_river_defense_supply`、`case_taihang_liaison_raid`）均声明 `prerequisiteCaseId` 且各具 `>= 3` 条破局路径，由 `getAvailableLocalCases(gameState, nodeId)` 严格拦截未解锁主线，杜绝「本府待领差遣」提前剧透。
4. **私域双锚点、城内全屏室内舞台与双视口布局净空**：
   - 自宅 / 帅府书斋 / 行辕客舍歇息回气力与战前 `7+2` 牌匣整备；
   - 全屏室内舞台隐藏底部 `#stage-dock`、左上匾保留安全净空、清除迎客语重复语病、公共空堂严禁以主角立绘冒充路人；窄屏（`860×720`）下汴京左上城匾与右侧军令抽屉保持零重叠净空且军令按钮文字零溢出。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/induction_cutscenes.js` & `src/ui/world_scroll_canvas.js`
- `buildInWorldInductionCutscene(sceneType, context)`：
  - `kaifeng_first_arrival`：1126 白身岳飞初入汴京的街市见闻短幕（城防戒严与樊楼灯火反差、市井议论宗泽老帅，完成后以白身身份落入汴京城内全景，绝不瞬移授官）；
  - `zongze_kaifeng_induction`：室内帅堂底图 + 身世问对铺垫 + 古阵图 3 选 1 战术考校 + 差异化点评与授职；
  - `fengling_scout_encounter` / `zongze_debrief_cutscene` / `starter_career_opening`：保持完整实景剧场闭环。
- `WorldScrollCanvas.prototype.setTravelProgressMarker(marker)`：古驿道曲径轻骑动态微标。

### 2.2 `src/data/song_cases_and_nightlife.js` & `src/engine/settlement_life_engine.js`
- `SONG_CASES_CATALOG`：`case_kaifeng_river_defense_supply` 与 `case_taihang_liaison_raid` 均具 `prerequisiteCaseId` 与 `>= 3` 条破局路径。
- `getAvailableLocalCases(gameState, nodeId)`：按节点、完成态、在身态与 `prerequisiteCaseId` 严格过滤可领差遣。
- `resolveBuildingGreetingText` / `resolveResidenceProfile` / `restAtResidence` / `configurePlayerDuelDeck` / `conductMarketTrade` / `attendYamenCouncil` / `commissionCaseAtNode` / `executeCommissionPathAtTarget` / `reportCommissionAtYamen`。

### 2.3 `src/ui/settlement_and_duel_views.js` & `src/ui/lacquer_cabinet_app.js`
- 1126 白身岳飞初抵汴京触发 `kaifeng_first_arrival` 后以 `careerTier === 1` 进入汴京城内全景（不自动瞬移授官）；
- 堂内出面人物、晋身门径与 `zongze_kaifeng_induction` 帅堂考校的触发前置遵循 `ADR-004` 与 `SPEC-140` 五阶门第及声明式纪传钩子契约。

## 3. 硬性不变量（不变量）

1. **拒绝触城门瞬移授官**：白身岳飞（`careerTier === 1`）自相州行脚抵达汴京时，必须先经历 `kaifeng_first_arrival` 街市见闻并以白身进入汴京城内全景，严禁在抵达瞬间跳过城内晋身链直接空降为军官。
2. **宗泽阵图必由玩家破题**：`zongze_kaifeng_induction` 采用室内帅堂底图且严禁剧本抢答“运用之妙，存乎一心”，3 选 1 战术辨析均给出差异化点评与授职。
3. **主线军令零纯 Toast 秒结与前置门禁铁律**：风陵渡实景遭遇与归衙复命剧场完备，`getAvailableLocalCases` 与 `commissionCaseAtNode` 严格执行 `prerequisiteCaseId` 拦截。
4. **室内与窄屏零压盖、零溢出、零病句、零主角替身占位**：`1280×720` 与 `860×720` 双视口零压盖零溢出，全仓遵守 `SPEC-110` 词禁与零 `<svg>`、零中文伪斜体。

## 4. 异常与边界场景（边界）

- **老玩家在立志谱选择「直赴汴京」**：直接落入汴京城内全景（白身起步），按五阶晋身链赴军营入伍历练后晋见宗泽，不强制重复相州序章。
- **风陵渡斥候试锋失利 / 盘缠见底客舍歇息 / 同城同月重复升堂防刷**：保持完整兜底不死档。

## 5. 可执行验收标准（验收）

- [x] `AC-135-01`: `kaifeng_first_arrival` 初抵汴京见闻短幕实装，白身岳飞抵汴先入城内全景而非瞬移授官；`zongze_kaifeng_induction` 室内帅堂古阵图 3 选 1 考校完备且绝不自动抢答。
- [x] `AC-135-02`: 首道主线军令「黄河风陵渡探敌」落地王彦遭遇、金骑 1v1 试锋与战后实景收尾剧情（零干瘪 toast 回城），归返汴京当堂复命触发宗泽复命剧场并自动颁布下一阶段主线；`getAvailableLocalCases` 严格按 `prerequisiteCaseId` 拦截未解锁续奉主线。
- [x] `AC-135-03`: 私域双锚点歇息回气力、`7+2` 牌匣整备、坊市行商/药局、治所升堂与跨城硬阻断全部生效；迎客语零病句且公共空堂严禁以主角立绘占位。
- [x] `AC-135-04`: 实机浏览器在 `1280×720` 与 `860×720` 双视口验收初入汴京见闻 → 城内全景 → 治所辕门投效宗泽考校 → 风陵渡战后剧情承接 → 军令抽屉零剧透零重叠 → 室内舞台零底栏压盖。
