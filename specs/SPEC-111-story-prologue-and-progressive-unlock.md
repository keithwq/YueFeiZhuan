# SPEC-111: 相州汤阴多日慢热开篇、战后收获升级、乡里改造与五阶成长主线

- **Spec ID**: `SPEC-111`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-103`, `SPEC-104`, `SPEC-106`, `SPEC-110`, `SPEC-114`, `SPEC-132`
- **Code Targets**: `src/engine/prologue_and_progression.js`, `src/ui/prologue_story_view.js`, `index.html`, `src/ui/song_scroll_theme.css`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_111.test.mjs`

## 1. 范围与目标（Scope）

严格遵循《总设计宪章 §1.4》，将 1126 靖康元年相州汤阴开篇打造成**「多日慢热生活代入 × 实战收获升级 × 亲手改造村庄」**三位一体的完整核心玩法首秀，让玩家在最初五分钟便以亲身体验明白：打完每一场架都有实打实的收获，人物与绝技可以亲手升级，家乡与城池可以亲手改造并肉眼看到蜕变：

- **第一幕 · 寻常霜晨、初试收获与故土营建（靖康元年 11 月 1 日）**：
  - 全屏宋画标题画卷提供 `新启征程`、`续旧卷宗`、`另择时代`、`群英宝鉴`。
  - **岳家茅舍寒晨入戏段**：黑场定场幕（`靖康 · 相州汤阴 · 永和乡`）→ 寒霜村口切入暖灯茅舍内景 → 少年布衣空手岳飞独自入画（糙米粥、白蜡木枪特写）→ 慈母装三百文铜钱袋特写与寒晨家常乒乓对手戏 → 主角择念应答、执枪辞母推门入村。
  - **第一日晨曦 · 周同草堂三合试枪 → 战后剧情与「修为/秘技升级展卷」（主焦点：`周同草堂`；顺路可选：`村口枯树` 牛皋晨间闲话）**：
    - 推门完成先抑后扬三合试枪（见 `SPEC-131`）与周同初日留课后，展开**宋刻战果与修为升级卷**（直观展示 `武艺 72 ➔ 78`、`乡望 0 ➔ 20`、`书匣启封`），并让玩家**亲手择一淬炼升级**（`淬枪破锋` 解封首式压箱特技 `沥泉龙吟斩旗` 或 `固本培元` 精进架势与基础招式威力），使玩家在接下来的集市恶差与磁相道实战中即可亲手施放带专属特技原画与切镜动效的压箱绝技。
  - **第一日午时 · 汤阴集市买盐破局（主焦点：`汤阴集市`；可选：`村口枯树`；静默：`周同草堂`）**：
    - 直面县衙恶差借军需压价扣米，亲手三路破局（拆秤验底铅 / 持枪 1v1 实战并可施放刚解封的压箱特技 / 掏八十文护邻息事）；持枪胜出后无缝衔接**战后街坊拜谢剧情与收获展卷**（武艺/乡望/铜钱真实入账），提粗盐姜枣回村步入**第一日暮色**。
  - **第一日暮色 · 提盐姜归家（主焦点：`岳家茅舍 · 归家交盐姜`）**：
    - 提盐姜推门交母喝热姜汤歇宿，真实跨入数日之后（**11 月 4 日 · 晨曦**）。
- **第二幕 · 亲手改造汤阴村庄与烽烟压境（贯穿 11 月 1 日午后至 11 月 4 日子夜）**：
  - **汤阴乡里营造与实景蜕变（Village Renovation Loop）**：
    - 汤阴村巷（`tangyin_hub`）置有精简宋画**「乡里营造」**卷钮与村庄气象匾（`寒霜凋敝 Lv.1` ➔ `烟火初安 Lv.2` ➔ `乡勇守望 Lv.3`），全为器物跃迁对比、零网页表单：
      1. **修缮岳家茅舍与冬灶（`cottage_hearth`）**：耗 `乡望 15` 或 `铜钱 40 文`，`漏风茅檐 ➔ 暖灯炊烟`；改造后岳家茅舍牌匾升阶并亮起暖灯炊烟实景光晕，慈母安泰，主角体力上限/体魄与风雅成长；
      2. **集市重立官民公秤与义茶棚（`market_scale_shed`）**：集市风波平息后解锁，耗 `乡望 20`，`恶差横行 ➔ 公平茶市`；改造后汤阴集市牌匾升阶，商算与辩才成长，乡邻感念筹备盘缠干粮（实入贯文账本 `+60 文`）；
      3. **村口筑保甲木栅与流民义粥棚（`village_watch_porridge`）**：闻村口流民或积 `乡望 25` 后解锁，耗 `乡望 25`（或施铜钱 `30 文`），`荒雪枯树 ➔ 粥棚守望`；改造后村口实景升阶、牛皋率乡勇立桩操练，兵略与恤民跃升。
    - **自身淬炼升级入口**：玩家随时可在汤阴营造/修行卷中消耗多余乡望与铜钱再次精进武艺/兵略或强化基础枪札威力（清晰显示 `旧值 ➔ 新值` 跃迁）。
    - **改造底蕴真实延续至正式大地图**：离乡赴汴京进入《千里江山》大地图时，汤阴已完成的改造阶数实时延续至相州聚落（提升相州基础民心/繁荣与主角自带【汤阴乡勇厚望】开局加成），绝不“出序章归零”。
  - **11 月 4 日烽烟压境四时辰推进**：
    - `晨曦 · 村口枯树`（河北流民南逃）→ `午时 · 周同草堂`（恩师郑重赠白蜡木枪托付）→ `暮色 · 相州土城门`（风雪贴募兵榜忠孝抉择）→ `子夜 · 岳家茅舍`（柴扉徘徊 → 豆灯潜台词 → 四步亲手落针刺字 `尽 → 忠 → 报 → 国`）→ 次日 **11 月 5 日晨曦**携真实剩余铜钱、修为特技与汤阴改造底蕴拉开《千里江山》大地图。
- **UI 渐进生长与老玩家直达通道**：
  - 顶栏、书匣、大地图、公库与朝局随五阶身份逐层展开；始终保留 `略过序章` 与 `另择时代` 直达入口。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/prologue_and_progression.js`
- `TANGYIN_LOCATIONS = ['cottage', 'village_gate', 'zhoutong_yard', 'market', 'city_gate']`
- `CAREER_TIERS = { 1..5 }`
- `TANGYIN_VILLAGE_PROJECTS`：声明 3 项汤阴实景改造工程（`cottage_hearth`、`market_scale_shed`、`village_watch_porridge`），每项含 `{ id, spotId, title, beforeState, afterState, costRenown, costCopper, unlockCheck(prologueState), rewardSummary, applyEffect(gameState) }`。
- `TANGYIN_SELF_UPGRADES`：声明序章可亲手点选的个人/招式升级项（如 `temper_spear_dragon` 淬枪解封压箱特技 `liquan_dragon_break`、`drill_martial_tier` 校桩淬炼武艺 +4、`study_tactics_scroll` 研读阵略兵略 +4）。
- `createPrologueState()`：维护 `act`、`currentLocation`、`activeSceneKey`、`prologueDayStage`、`tattooRitualIndex`、`villageRenown`、`villageLevel`（1..3）、`villageUpgrades`（已完工改造 ID 数组）、`claimedSelfUpgrades`、`pendingSpoilsSummary` 与 `flags`。
- `getTangyinVillageSpots(prologueState, gameState)`：**五地标常驻与单主焦点纯函数**（经 `SPEC-144` 演进收口），每项除 `{ id, seal, name, spriteSrc, posClass, role, highlight, badge, note }` 外，同时携带 `upgraded: boolean` 与 `upgradedTitle` 以驱动实景建筑视觉蜕变；全流程 7 阶段恒定显影全部 **5 处**汤阴实景地标（拒绝建筑凭空消失），且任一时刻 `highlight === true` 与 `role === 'primary'` 主焦点恒为 `1`。
- `applyPrologueSelfUpgrade(prologueState, gameState, upgradeId)`：校验消耗与唯一性，真实提升主角修为/解封压箱特技至 `gameState.unlockedCards` 与 `gameState.deckLoadout`，返回 `{ ok, beforeVal, afterVal, unlockedCardId, summary, outcomes }`。
- `buildTangyinVillageProject(prologueState, gameState, projectId)`：校验前置条件与乡望/铜钱消耗，落成改造工程、升级 `villageLevel`（每落成 1 项升一阶，满 2 项 `Lv.2 烟火初安`，满 3 项 `Lv.3 乡勇守望`），同步将收益写入主角修为与账本，返回 `{ ok, villageLevel, project, outcomes }`。
- `completeSaltDeliveryAndSleep` / `completeSpearEntrustment` / `completeTattooAndDepart`：离乡时将 `villageLevel` 与 `villageUpgrades` 真实继承至 `gameState.world.nodes.xiangzhou` 与 `gameState.storyFlags.tangyinLegacy`。

### 2.2 `src/ui/prologue_story_view.js`
- `renderTangyinHubStage`：渲染 7 阶段五地标常驻村巷实景，左上纪年匾并列呈现当前村庄气象（`寒霜凋敝 / 烟火初安 / 乡勇守望`），已改造建筑牌匾与屋宇呈现暖灯/炊烟/木栅实景升阶标识，并挂载无表单、器物跃迁式的**「乡里营造 · 淬艺修身」**雅宋素绢展卷入口。
- 试枪与集市对局收束严格接入 `SPEC-132` 战后剧情与收获展卷，不再静默回村。

## 3. 硬性不变量（不变量）

1. **拒绝一日走完半生（真实跨日结构）**：汤阴开篇跨两段独立日程（11 月 1 日寻常生活日 + 11 月 4 日烽烟压境日 + 11 月 5 日离乡），买盐后必先归家交盐姜歇宿。
2. **赠枪必须经师徒沉淀后托付**：第一日初试解锁书匣、战后收获与个人淬艺升级，白蜡木枪仍待 11 月 4 日二访草堂由周同郑重相赠。
3. **五地标常驻且单主焦点铁律（`SPEC-144` 收口）**：全流程 7 阶段 `getTangyinVillageSpots` 恒定返回 5 处汤阴实景地标，其中 `highlight === true` 与 `role === 'primary'` 恒为 `1`，非焦点地标均可点击触发当刻生活情境而零跳关。
4. **序章「收获 → 升级 → 改村」真闭环且延续至大地图**：序章对局（周同试枪、集市恶差）必产可见收获并支持亲手升级修为/解封首式压箱特技；3 项汤阴改造工程必须真实改变 `villageLevel`、实景建筑呈现与角色/账本状态，且 `completeTattooAndDepart` 真实写入大地图相州底蕴。
5. **贯文连续、零教程黑话与零 `<svg>`**：`1 贯 = 1000 文` 真实扣减与赠补守恒；全链路零 `新手教程 / 教学提示 / 点击此处`、零 `<svg>`、零网页表单控件。

## 4. 异常与边界场景（边界）

- **玩家不愿改造直接推主线离乡**：3 项村庄改造与额外淬艺升级均为顺畅自然的正向奖励循环，不锁死 7 阶段主线推进；同时在主线关键节点（初试枪后、平息集市后）以自然收获卷引导玩家亲手体验至少一次升级与改村。
- **中途略过序章**：右上角 `略过序章` 随时可用，平滑补齐信物与盘缠直入大地图。

## 5. 可执行验收标准（验收）

- [x] `AC-111-01`: 完整保留岳家茅舍寒晨入戏段；全流程 7 个村巷阶段 5 处汤阴实景地标常驻显影且 `highlight === true` 主焦点恒为 `1`。
- [x] `AC-111-02`: 真实跨日慢热生活与情感爬坡闭环实测通过：`11月1日 晨曦(初试枪意) → 午时(集市恶差与街坊余韵) → 暮色(提盐姜归家喝热汤歇宿)` → `11月4日 晨曦(村口河北流民潮) → 午时(再赴草堂周同郑重赠枪) → 暮色(土城门风雪贴榜) → 子夜(柴扉徘徊与四步刺字)` → `11月5日 晨曦(离乡)`，日期跨度真实递增且铜钱实扣连续留存。
- [x] `AC-111-03`: 序章「战后收获 → 个人/特技升级 → 亲手改造汤阴村庄」闭环实测通过：周同试枪与集市对局真实产出乡望与修为并开放亲手升级/解封压箱特技，3 项汤阴实景改造（修缮茅舍、立公秤茶棚、筑保甲粥棚）逐阶提升 `villageLevel`（1➔3）并真实改变实景地标状态，离乡后完整延续至大地图相州聚落；`resolveHudVisibility` 与 `略过序章` 保持完好。
- [x] `AC-111-04`: 实机浏览器双视口（`1280×720` / `860×720`）强刷核验汤阴开篇、战后收获升级卷、乡里营造改造实景蜕变与跨日刺字全链路，零报错、零破图、零遮挡、零教程黑话、零 `<svg>`。
