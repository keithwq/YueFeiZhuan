# SPEC-145: 太阁 3 式建筑多重门与实景跑腿查赃：歌馆酒楼一楼散座/二楼雅阁分层与《城南粮仓霉米案》四筑联动前置闭环

- **Spec ID**: `SPEC-145`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-103`, `SPEC-114`, `SPEC-133`, `SPEC-140`, `SPEC-143`, `SPEC-144`
- **Code Targets**: `src/data/chronicle_story_arcs.js`, `src/engine/settlement_life_engine.js`, `src/engine/story_arc_dispatcher.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_140.test.mjs`, `scripts/tests/spec_143.test.mjs`, `scripts/tests/spec_145.test.mjs`

## 1. 范围与目标（Scope）

按《太阁立志传 3》策划与出品人决断令第二步（P1 核心玩法纵深改造），将高门酒楼与本传卷一《城南粮仓霉米案》从“单层门禁 / 原地对话框三选一瞬移破案”重铸为正宗《太阁 3》式**「进得去建筑、见不到核心人、在跑腿碰壁中自然悟出破局前置」**的空间探索多重门闭环：

- **包含**：
  1. **歌馆酒楼（汴京樊楼 / 临安丰乐楼）太阁 3 式「一楼市井散座 vs 二楼珠帘雅阁」双重门**：
     - 导出 `canAscendLuxuryUpperFloor(gameState, nodeId)`：唯具备三阶以上统领官身（`careerTier >= 3`）、或私囊盘缠满 **二贯**（`personalPurse >= 2`）、或已置为自家产业（`ownedTavern`）、或持本处专办军令者，方可登临二楼雅阁；
     - **一楼市井散座（`accessLevel: 'tavern_ground_hall'`，`entryBehavior: 'enter_interior'`）**：白身及囊中羞涩的二阶小校（`< 2贯`）推门步入樊楼不再一刀切拒于街外，而是真实进入**一楼大堂散座**，由 `樊楼知客` 接待（绝不见二楼珠帘后的 `李师师` 或吃花酒权贵，城内全景亦严禁悬停剧透 `李师师 在堂`，且一楼无法越层抓二楼阴私把柄）；
     - 一楼散座提供三项真实市井交互：`散座烫碗浊酒歇脚`（耗 `30 文` 复气力 `+15` 并听取酒客风声；查办粮仓案期间可听闻**东街复合坊市张牙侩私卸官米**与**二楼雅阁杜幕僚袖藏原票**双线索）、`欲登二楼珠帘雅阁`（当场触发知客楼梯口礼貌拦阻提示“须三阶官身或押足二贯席银”）、`转赴复合坊市筹措盘缠`；
     - **二楼珠帘雅阁（`accessLevel: 'open_venue'`）**：攒足 `2 贯`（如经复合坊市贩运风物或变卖战利珍玩）或晋升三阶后推门直登二楼雅阁，李师师与雅集窃密、填词捧角、盘下酒楼及子夜抓贪官把柄全数开放。
  2. **《城南粮仓霉米案》废除隔空瞬移，重铸为四筑联动实景前置闭环**：
     - **第一重门（校场领勘合 ➔ 亲赴城南官仓验米无证碰壁）**：在 `防务校场` 未亲验官仓前不再原地拉起破案三选一，而是引导持勘合亲赴 `城南官仓`（`data-act="goto-capital-granary"`）；首次在 `城南官仓` 查验霉米且手无实据（`!marketSealFound`）时，王仓吏以“空口无凭、不予开廒”当场顶回，记录 `sf.granaryInvestigation.inspectedGranary = true` **而不直接结案**，逼出三条真实空间跑腿解法：
     - **解法一 · 市井查赃正道（`城南官仓` 碰壁 ➔ `复合坊市` 查获刮印官袋封条 ➔ 返 `城南官仓` 拍证舌战王仓吏）**：亲验霉米后，`复合坊市` 点亮暖灯并浮现 `查访米行新漕官袋暗记`（`granary_market_clue`），揪出米行张牙侩半刮官印麻袋与私账（`marketSealFound = true`）；携铁证重返 `城南官仓` 方解锁 `拍出官袋封条当堂舌战王仓吏`（1v1 文战对决结案）。
     - **解法二 · 豪阁窃密奇谋（`樊楼一楼` 听风声 ➔ 坊市筹足 `2 贯` 登 `樊楼二楼雅阁` ➔ 暗访李师师截获倒粮原票）**：囊中 `< 2 贯` 时入樊楼仅至一楼散座听取梯口风声；攒足 `>= 2 贯` 登樊楼二楼雅阁后浮现 `暗访李师师查倒粮原票`（`granary_fanlou_vip`），捕获【杜充亲信倒卖军粮实证把柄牌】结案。
     - **解法三 · 军伍义助仁勇（`城南官仓` 碰壁 ➔ 返 `防务校场` 寻后营张宪 1v1 试枪借调中军净粮）**：亲眼见过官仓霉米后返回 `防务校场`，解锁 `寻后营队将张宪切磋借粮`（`granary_zhang_xian`），1v1 武艺切磋结下生死交情并借粮救急结案。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 锁定的 3 个文件（`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`）；
  - 不破坏 `1134_shaoxing` 临安丰乐楼子夜抓万俟卨把柄与全图 15 据点既有门禁。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/settlement_life_engine.js`
- `canAscendLuxuryUpperFloor(gameState, nodeId = null)`: 纯判定函数，`effectiveTier >= 3 || purse >= 2 || ownedTavern || activeMissionPathsHere.length > 0`。
- `drinkTavernGroundWine(gameState)`: 一楼散座饮浊酒歇脚（若盘缠 `>= 0.03` 贯扣 `30 文`，不足则讨碗热茶），恢复气力 `+15`（上限 `100`）；若正查办城南粮仓案则标记 `sf.granaryInvestigation.fanlouRumorHeard = true` 并返回双线破局风声叙事。
- `resolveVenueAccessAndHost`：
  - `pleasure_pavilion` / `nabo_wine_tent`：未达 `canAscendLuxuryUpperFloor` 时返回 `accessLevel: 'tavern_ground_hall'`, `entryBehavior: 'enter_interior'`, `hostActor: STORY_SUPPORTING_CAST.fanlou_doorkeeper`；已达门槛时返回 `accessLevel: 'open_venue'`（若粮仓案已验仓未结，挂载 `granary_fanlou_vip` 主行动）。
  - `market_ward`：当粮仓案已验仓且 `!marketSealFound` 时点亮 `hasStoryPresenceCue: true`（`米行私卸新漕`）并挂载 `granary_market_clue` 主行动。
  - `barracks`：未验仓前显示 `持前军勘合赴城南官仓验粮`（`data-act="goto-capital-granary"`）；已验仓未结案时显示 `寻后营队将张宪切磋借粮`（`granary_zhang_xian`）。
  - `capital_granary`：未获 `marketSealFound` 时主行动为 `持前军勘合查验冬粮`（触发无证碰壁立案）；已获 `marketSealFound` 后升级为 `拍出官袋封条当堂质辩`（触发 1v1 舌战破案）。

### 2.2 `src/data/chronicle_story_arcs.js` & `src/engine/story_arc_dispatcher.js`
- `yue_1126_granary_mold_case`（`dutyStage: 'granary'`）：动态按 `sf.granaryInvestigation?.marketSealFound` 分流——无封条实证时演出王仓吏以“空口无凭”拒不开廒并写入 `inspectedGranary = true`（不标记 `onceFlag` 结案）；持米行刮印官袋封条重返时开放 `granary_debate_clerk` 拉起 1v1 核账舌战结案。
- 新增 `yue_1126_granary_market_clue`（`dutyStage: 'granary_market_clue'`）、`yue_1126_granary_fanlou_vip`（`dutyStage: 'granary_fanlou_vip'`）、`yue_1126_granary_zhang_xian`（`dutyStage: 'granary_zhang_xian'`），全部严格满足 `SPEC-114` 乒乓活人对话契约。

## 3. 硬性不变量（不变量）

1. **樊楼一二楼物理隔离铁律**：`!canAscendLuxuryUpperFloor` 时可入一楼散座，但 `occupants` 绝不暴露 `li_shishi` 或二楼权贵、`visitBuilding` 绝不越层触发 `capturedLeverage`，点击登二楼必遭知客拦阻。
2. **无证不凭空破案铁律**：未在 `城南官仓` 亲验霉米（`!inspectedGranary`）前，`复合坊市` 查赃、`樊楼二楼` 查原票、`校场` 找张宪借粮均不偷跑；未在 `复合坊市` 拿到刮印官封（`!marketSealFound`）前，在 `城南官仓` 无法直接开启舌战秒破王仓吏。
3. **并行锁与美学红线**：零触碰 `SPEC-109` 锁定 3 文件；`src/ui/**` 零 `playerId === 'yue_fei'`、零 SVG、零中文伪斜体、零口语 `【】` 括号。

## 4. 可执行验收标准（验收）

- [x] `AC-145-01`: 歌馆酒楼一楼散座/二楼雅阁双重门：白身及 `< 2贯` 二阶小校步入 `pleasure_pavilion` 均进入 `tavern_ground_hall`（一楼散座，知客接待、不见李师师、零越层抓把柄、全景零 `李师师 在堂` 泄露），散座饮酒复气传风声、点登二楼触发梯口挡驾；攒足 `>= 2贯` 或升三阶后解锁二楼珠帘雅阁见李师师。
- [x] `AC-145-02`: 城南粮仓第一重门（亲验霉米无证驳回）：二阶领双差时校场引导亲赴 `capital_granary`，首次无证查验霉米遭王仓吏驳回，写入 `inspectedGranary = true` 且 `twinCasesDone.granary` 保持 `false`。
- [x] `AC-145-03`: 解法一（坊市查赃 ➔ 官仓亮证舌战闭环）：验仓碰壁后 `market_ward` 点亮 `米行私卸新漕` 并触发 `granary_market_clue` 查获刮印官封（`marketSealFound = true`），重返 `capital_granary` 解锁 `granary_debate_clerk` 拉起 1v1 文战破案。
- [x] `AC-145-04`: 解法二（攒足二贯登樊楼二楼雅阁获李师师倒粮原票把柄）与解法三（验仓后返校场试枪结交张宪借粮）空间闭环：`< 2贯` 在樊楼一楼无法偷跑李师师剧情，`>= 2贯` 登二楼触发 `granary_fanlou_vip` 获把柄结案；验仓后返校场触发 `granary_zhang_xian` 1v1 武战结交张宪结案。
- [x] `AC-145-05`: 全新/重铸剧情弧 100% 通过 `SPEC-114` 活人对话门禁，1134 临安夜访抓万俟卨把柄与全量已实装规范零回归，`sdd_cli.mjs lint` 0 errors 且零触碰 `SPEC-109` 锁定 3 文件。
