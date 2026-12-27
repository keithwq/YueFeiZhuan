# SPEC-143: 太阁 3 式门前挡驾弹出机制、1126 宋控东京实景建制与剧情人物防剧透隔离

- **Spec ID**: `SPEC-143`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-103`, `SPEC-133`, `SPEC-135`, `SPEC-140`, `SPEC-141`
- **Code Targets**: `src/data/corridor_15_nodes.js`, `src/data/song_cases_and_nightlife.js`, `src/data/chronicle_story_arcs.js`, `src/engine/world_clock_and_travel.js`, `src/engine/settlement_life_engine.js`, `src/engine/story_arc_dispatcher.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_143.test.mjs`

## 1. 范围与目标（Scope）

彻底根除初抵 1126 东京汴京及全图 15 据点「所有地点都能直接走进去点菜单、无门槛提前见到剧情大人物、1126 宋控东京冒出金占期建筑」三大反《太阁立志传 3》沉浸病灶：

- **包含**：
  1. **1126 宋控东京真实建制纠偏（消灭金占建筑穿帮）**：
     - `src/data/corridor_15_nodes.js` 新增北宋京师文化模板 `northern_song_capital`（`汴京樊楼`、`勾栏瓦舍茶坊`、`城南官仓`）与 `cultureByScenario`，使 `1126_jingkang` 大宋东京（宗泽守城）呈现 6 栋真实北宋东京建筑（`治所牙帐`、`防务校场`、`复合坊市`、`汴京樊楼`、`勾栏瓦舍茶坊`、`城南官仓`），彻底清除金占期的「忠义社暗桩」与「签军劳役营」；`1134_shaoxing` 伪齐沦陷期汴京保持 `central_plains_jin`（含暗桩与签军营）。
  2. **《太阁立志传 3》式「门前挡驾弹出」机制（全图 15 据点统一生效）**：
     - `resolveVenueAccessAndHost` 新增显式准入行为字段 `entryBehavior: 'enter_interior' | 'bounce_at_gate' | 'trigger_story_then_bounce'` 与 `bounceAction`；
     - 凡门第未达、资财不敷或权限受限之建筑，点击后**严禁打开室内大堂（`gameState.openBuildingId` 恒保持 `null`）**，而是直接在城内全景上触发 **「太阁 3 式门前挡驾弹出演出」（`.gate-bounce-overlay`）**（门官/门童/仓卒/签判官无框立绘 + 一声喝退对话卷 + 退回街市按钮，当场弹回城内街景）：
       - **白身（`careerTier <= 1`）点任意城 `治所牙帐` / `皇城司暗衙`**：本传卷一汴京首次点击直接拉起杜充门官冷眼羞辱剧情并弹回城内街景；其余或再点直接触发门官喝退弹出（若怀有投名状/荐书允许于门前呈递换转帖指往校场）；
       - **未达二楼雅阁门槛（`careerTier < 3` 且盘缠 `< 2贯` 且非酒楼东家，经 `SPEC-145` 演进为太阁 3 式双重门）点高门 `歌馆酒楼`（汴京樊楼 / 临安丰乐楼等）**：仅可步入**一楼市井散座**由知客接待饮浊酒听风声，点登二楼雅阁即遭梯口拦阻，绝不放进二楼珠帘雅阁见名流（李师师等）或显「盘下酒楼」；
       - **未领查仓实务或白身点 `城南官仓` / `栈道军仓` / 禁地**：直接被官仓守卒执矛喝止弹回街景；
       - **二阶末等小校（`careerTier === 2`）未获本镇主帅识拔、且无待审/待保举/待复命时点 `治所牙帐`**：门前签判官挡驾弹回街景并指回校场立功；
       - **潜入敌占城点 `治所牙帐` / `防务校场`**：除非身负敌后在身军令（如风陵渡会王彦），否则敌哨喝止弹出（门外仅准暗探敌情或速退避哨）。
     - 初抵 1126 东京的白身玩家仅能自然推门进入合乎身份之处：`防务校场`（城西招军主线入口）、`复合坊市`（市井买卖）、`勾栏瓦舍茶坊`（市井听书打探）、`行辕客舍`（投宿与亲随营帐）。
  3. **剧情关键人物防剧透与防乱入隔离（严禁白身满街直接撞见剧情人）**：
     - 修正 `NPC_DAILY_SCHEDULES`：删除 `zong_ze` 黄昏乱入 `barracks`、删除 `li_shishi` 晨曦乱入 `market_ward`；
     - `getSettlementPresence(worldState, rosterState, nodeId, excludeCharId, gameState)` 增加严格剧情与门第过滤：
       - 未获本镇主帅识拔（`careerTier < 3` 且 `!sf.marshalRecognizedByNode?.[nodeId]`）前，本镇主官/帅臣（`node.governorId`，如 1126 汴京宗泽、杭州赵构、相州王彦等）绝不出现在公共建筑散逛席位中；
       - 本传卷一未结卷（`!chron.volumeOneCompleted`）在汴京熬炼期间，屏蔽未进入当前剧情节点的历史大人物/名流随机乱入开放建筑（白身在坊市/茶坊/校场绝不提前撞见宗泽、李师师、梁红玉、高宠、李清照、刘豫、宋五嫂），仅按史实阶段依次登场；
       - 城内全景建筑标牌对所有 `entryBehavior !== 'enter_interior'` 的门禁建筑不亮暖黄可结交人物灯点、悬停严禁剧透门内人物姓名，提示清晰为门禁语境（如「杜府门官把守 · 叩门问询」「樊楼门禁 · 闲人莫入」「官仓重地 · 无票止步」）。
  4. **白身与卷一未识拔前封堵「军令差遣」抽屉偷跑**：
     - `getAvailableLocalCases` 对白身（`careerTier <= 1`）及本传卷一未获本镇主帅识拔（`!sf.marshalRecognizedByNode?.[nid]`）严格返回 `[]`，杜绝白身连留守司大门都进不去却能直接揭取「奉东京留守军令」的严重穿帮；城内顶部无军令且白身时隐去 `军令差遣` 按钮。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 独占锁定的 3 个文件：`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`；
  - 不改变 `CHRONICLE_CHARACTERS` 40 人基线，不破坏既有 1134 临安夜访抓万俟卨把柄与卷一完整七段主线闭环。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/corridor_15_nodes.js`
- `REGIONAL_CULTURE_TEMPLATES` 新增 `northern_song_capital`（`pleasure_pavilion` 汴京樊楼、`yijian_teahouse` 勾栏瓦舍茶坊、`capital_granary` 城南官仓）。
- `kaifeng` 节点声明 `cultureByScenario: { '1126_jingkang': 'northern_song_capital', '1134_shaoxing': 'central_plains_jin' }`。
- `resolveNodeBuildings(nodeId, prosperityState, phaseOfDay = 'day', scenarioId = null)` 依据 `scenarioId` 解析文化槽，默认未传 `scenarioId` 时兼容回退 `node.culture`。

### 2.2 `src/engine/settlement_life_engine.js`
- `resolveVenueAccessAndHost(gameState, nodeId, building, occupants)` 返回对象新增：
  - `entryBehavior`: `'enter_interior' | 'bounce_at_gate' | 'trigger_story_then_bounce'`
  - `gateStoryHook`: `{ hookType, payload } | null`（供首次触门直接拉起剧情后弹回）
  - `bounceTitle`: 门前挡驾弹出标题（如 `留守司门前挡驾` / `樊楼门童拦阻` / `城南官仓禁入`）
- `visitBuilding(gameState, buildingId)`：
  - 同步调用 `resolveVenueAccessAndHost` 校验门禁；
  - 若 `entryBehavior === 'bounce_at_gate'` 或 `'trigger_story_then_bounce'`，返回 `{ ok: true, bounced: true, entryBehavior, access, building, occupants: [], capturedLeverage: null, narrative }`（**绝不提前放行或暴露门内人物**）；
  - 若 `entryBehavior === 'enter_interior'`，正常放行并维持既有抓把柄等全部契约。
- `getSettlementPresence(worldState, rosterState, nodeId, excludeCharId = null, gameState = null)`：当传入 `gameState` 时执行剧情人物与高门主官防剧透隔离，严禁白身与卷一熬炼期在开放场所提前撞见剧情关键人物。
- `getAvailableLocalCases(gameState, nodeId)`：白身（`careerTier <= 1`）与本传卷一未识拔前严格返回 `[]`。

### 2.3 `src/ui/settlement_and_duel_views.js` & `src/ui/lacquer_cabinet_app.js`
- `gameState.gateBouncePrompt`（非持久化瞬态 UI 状态）：当点击门禁建筑触发 `bounce_at_gate` 时，保持 `gameState.openBuildingId = null` 并在城内全景之上渲染 `.gate-bounce-overlay`（门官/门童/仓卒无框立绘 + 喝退台词卷 + 「退回街市」与合法门前动作），点击即收卷回到城内街景。
- `trigger_story_then_bounce`（如卷一首次叩留守司大门）：点击直接触发 `venue_threshold` 剧情，剧终自动弹回城内街景（`openBuildingId = null`）。

## 3. 硬性不变量（不变量）

1. **进不去就是被弹出来铁律**：凡 `entryBehavior !== 'enter_interior'` 之建筑，点击后 `gameState.openBuildingId` 必须严格保持 `null`，严禁进入室内大堂。
2. **1126 宋控东京建制纯净铁律**：`1126_jingkang` 汴京 6 栋建筑严禁出现 `loyalist_cell`（忠义社暗桩）或 `conscript_camp`（签军劳役营），且全 6 栋保持 `3 <= count <= 6` 硬上限。
3. **剧情人物防提前剧透铁律**：`zong_ze` 永不黄昏乱入 `barracks`，`li_shishi` 永不晨曦乱入 `market_ward`；白身入 1126 东京在开放建筑中 `occupants` 绝不包含 `zong_ze` / `li_shishi` / `liang_hongyu` / `gao_chong` / `liu_yu` / `li_qingzhao` / `song_wusao`；门禁建筑标牌在城内全景上零暖黄人物灯点、零泄露门内人物名。
4. **并行锁与零破坏红线**：零触碰 `SPEC-109` 锁定 3 文件；1134 临安子夜丰乐楼抓万俟卨把柄、卷一完整七段大河剧与 15 城五阶门第全部保持 100% 畅通。

## 4. 异常与边界场景（边界）

- **城南粮仓霉米案与樊楼双重门（`SPEC-145` 收口）**：玩家晋升二阶小校并进入卷一 `grassroots_twin_cases` 阶段时，`城南官仓` 解锁进入开展「城南粮仓霉米案」实景查赃；未满三阶官身且盘缠 `< 2贯` 时步入 `汴京樊楼` 仅至一楼散座（`tavern_ground_hall`），满三阶官身或盘缠 `>= 2贯` 或已购酒楼方可登临二楼雅阁结识李师师与开展风月暗探。
- **携带吉倩投名状叩留守司门**：虽被门官挡在留守司大门外不得入正堂（`openBuildingId === null`），但门前弹出框保留「呈递河朔义勇投名状」动作，呈递后门官出具转帖指引前往城西防务校场。
- **敌占城身负在身军令（如风陵渡分支 B 会王彦）**：保留敌后潜行执行军令的合法入口，不阻塞卷一分支 B 与跨城公案破局。

## 5. 可执行验收标准（验收）

- [x] `AC-143-01`: 1126 宋控东京建制纠偏：`createWorldState('1126_jingkang')` 下汴京 6 栋建筑为北宋京师建制（含 `capital_granary` 城南官仓、`yijian_teahouse` 勾栏瓦舍茶坊、`pleasure_pavilion` 汴京樊楼，零 `loyalist_cell` / `conscript_camp`）；`1134_shaoxing` 伪齐汴京保持金占期暗桩与签军营建制。
- [x] `AC-143-02`: 太阁 3 式门前挡驾弹出与一二楼隔离闭环：1126 白身在东京点击 `yamen`（首次为 `trigger_story_then_bounce`、后续为 `bounce_at_gate`）、点击 `capital_granary`（`bounce_at_gate`），`visitBuilding` 均返回 `bounced: true` 且 `openBuildingId` 恒保持 `null`；点击 `pleasure_pavilion`（`< 2贯`）仅至一楼散座（`tavern_ground_hall`，不见李师师、二楼梯口拦阻）；全图 15 城白身叩 `yamen` 与二阶未识拔无召叩 `yamen` 均门前弹出。
- [x] `AC-143-03`: 剧情人物防提前剧透与军令抽屉封堵：`zong_ze` 不再黄昏现身 `barracks`、`li_shishi` 不再晨曦现身 `market_ward`；白身入 1126 东京全开放场所零泄露 `zong_ze` / `li_shishi` / `liang_hongyu` / `gao_chong` / `liu_yu` / `li_qingzhao` / `song_wusao`；门禁建筑在城内全景零暖黄灯点、零剧透门内人物名；`getAvailableLocalCases` 对白身与卷一未识拔前严格返回 `[]`。
- [x] `AC-143-04`: 解锁渐进与既有主线零回归：二阶领双差解锁 `capital_granary`、三阶官身或盘缠 `>= 2贯` 解锁 `pleasure_pavilion` 二楼雅阁、获宗泽识拔后解锁 `yamen` 帅堂；1134 临安子夜丰乐楼抓把柄与 `SPEC-101..142` 全量测试 100% 通过，`sdd_cli.mjs lint` 0 errors 且零触碰 `SPEC-109` 锁定 3 文件。
- [x] `AC-143-05`: 双视口（`1280×720` 与 `860×720`）禁缓存强刷实机浏览器验收：白身进入 1126 东京汴京全景，目视确认 6 栋均为真实北宋京师建筑（零暗桩/签军营）、顶部无越阶军令抽屉、门禁建筑无暖黄人物灯点；实测点击 `治所牙帐`（首触杜充门官剧情并弹回街景、再点弹门官挡驾覆层）、点击 `汴京樊楼`（弹樊楼门童挡驾覆层、不见李师师）、点击 `城南官仓`（弹官仓守卒喝止覆层）、点击 `复合坊市` 与 `防务校场`（正常入内且零提前剧透剧情人），全程零报错、零破图、零滚动条。
