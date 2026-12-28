# SPEC-146: 太阁 3 出品人 P2 空间纵深：酸枣门夜防瓦舍踩点前置与卷二跨州府（客将偏厅/敌营潜袭）多重门闭环

- **Spec ID**: `SPEC-146`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-114`, `SPEC-140`, `SPEC-143`, `SPEC-144`, `SPEC-145`
- **Code Targets**: `src/data/chronicle_story_arcs.js`, `src/engine/retinue_and_council_engine.js`, `src/engine/settlement_life_engine.js`, `src/engine/story_arc_dispatcher.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_140.test.mjs`, `scripts/tests/spec_146.test.mjs`

## 1. 范围与目标（Scope）

按《太阁立志传 3》出品人决断令第三步（P2 核心空间与跨城交互深化），将卷一第二桩底层苦差《酸枣门风雪夜防》与卷二《河朔锋芒 · 三呼过河》跨州府行脚从“点按钮即见主帅/即刻抓到细作”升级为正宗《太阁 3》式**「盲闯必扑空、踩点摸切口、凭虎符或武艺叩开他镇内堂、借坊市义士伪牌夜袭敌营」**的三重空间闭环：

- **包含**：
  1. **《酸枣门风雪夜防》废除校场一键抓探，赋活第 6 栋建筑「勾栏瓦舍茶坊」踩点前置闭环**：
     - **第一重门 · 盲巡惊蛇漏网**：本传卷一 `grassroots_twin_cases` 期间，若未先赴城内摸清金探联络切口（`!sf.wallPatrolInvestigation?.teahouseSignalScouted`）便冒然出巡 `wall_patrol`，伪装货郎的细作听闻甲叶声即灭灯遁入瓦舍暗巷（记录 `patrolAttempted = true`，**不完结 `twinCasesDone.wallPatrol`**），同袍提点须先赴 `勾栏瓦舍茶坊` 暗察夜茶切口；
     - **第二重门 · 勾栏瓦舍茶坊摸清三更赤灯切口 + 行辕客舍同袍布防协同**：`yijian_teahouse` 在夜防未结案且未摸清切口时点亮暖黄灯点「瓦舍夜茶切口」，步入后解锁主行动 `茶座暗察北门货郎切口`（`dutyStage: 'wall_patrol_scout'`），与 `瓦舍茶博士` 乒乓问答锁定“三更梆响、酸枣门角楼连晃三下赤灯”暗号（`teahouseSignalScouted = true`，谍略 `+2`）；随后重返校场发起 `酸枣门三更收网擒金探` 方正式生擒金探结案（若事先于行辕营帐委派吉倩/牛皋协防暗巷酒肆，额外缴获金探密银 `+0.25 贯` 与兵略 `+2`）。
  2. **卷二跨州府友军他镇「客馆偏厅 vs 内堂帅帐」太阁 3 二重门（`allied_guest`）**：
     - 导出 `hasCrossPrefectureWarHallAccess(gameState, nodeId)`：三阶及以下客将过境友军他镇（如卷二初升准统制赴 `相州` 王彦、`太行山寨` 梁兴、`颍昌`），唯具备以下三项凭证之一方可直入内堂见本镇主帅：① 怀揣留守司月度大帐军令虎符（`chron.monthlyCouncil.activeMandateKey`）或本城在身差遣；② 已在本镇 `防务校场` 演武立威获驻军校尉引荐（`sf.alliedEndorsements[nodeId]`）；③ 与本镇主帅私交达三阶「敬慕」以上（`rel.tier >= 3`）（四阶以上节镇大帅免拦）；
     - **无凭证入 `治所牙帐`**：停步于 **客馆偏厅（`accessLevel: 'allied_antechamber'`）** 由 `府衙签判官` 奉茶挡驾（全景与偏厅均不暴露内堂推演军务的主帅），指引玩家或赴本镇校场演武扬名、或回京请领留守司协防虎符；
     - **校场立威破门 / 虎符开堂**：于他镇 `防务校场` 执行 `客将演武立威求引荐`（`earnAlliedBarracksEndorsement`）或携月度军令重入 `治所牙帐`，即开启 **内堂帅帐（`accessLevel: 'allied_inner_hall'`）** 由主帅亲自接见，解锁 `共议河防联兵策应`（`coordinateAlliedJointDefense`：压制金骑压力 `-10`、照亮周边敌情并获友军协拨军粮 `+240 石`）。
  3. **卷二敌占前沿州府（洛阳 / 风陵渡）潜入二重门（`hostile_infiltration`）**：
     - 未持内应伪牌且无专办军令时，硬闯敌占城 `治所牙帐` 或 `防务校场 / 猛安围场` 均遭敌哨刀戟挡驾弹出（`bounce_at_gate`）；
     - 步入敌占城开放之 `忠义社暗桩`（`loyalist_cell`）或 `复合坊市`（`market_ward`），解锁 `密接河洛义士取夜行伪牌`（`acquireHostileInfiltrationPass`：耗气力 `12`，谍略 `+2`，照亮本城敌情 10 日并取得单次 `sf.hostileInfiltrationPass[nodeId] = true`）；
     - 持伪牌再探敌城 `防务校场 / 猛安围场` 即化门前弹出为潜入敌营（`accessLevel: 'hostile_infiltrated_camp'`，`entryBehavior: 'enter_interior'`），解锁 `持伪牌夜袭焚毁敌军粮草`（`sabotageHostileCampWithPass`：核销单次伪牌，金骑压力 `-12`、夺粮 `+180 石`、夺战马 `+8`、功勋 `+65`、谍略 `+3`）。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 锁定的 3 个文件（`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/chronicle_story_arcs.js` & `src/engine/story_arc_dispatcher.js`
- 新增 `STORY_SUPPORTING_CAST.teahouse_master`（`瓦舍茶博士`）与剧情弧 `yue_1126_wall_patrol_teahouse_scout`（`dutyStage: 'wall_patrol_scout'`，100% 符合 `SPEC-114` 乒乓对话门禁）。
- `yue_1126_kaifeng_wall_patrol`：当 `dutyStage === 'wall_patrol'` 且本传卷一尚未完成 `teahouseSignalScouted` 时，动态生成盲巡漏网碰壁剧本并返回 `{ ok: true, scoutRequired: true, openBuildingId: null }`（不标记结案）；完成瓦舍踩点后（或非卷一通用 `dutyStage === 'second'`）正常执行三更收网擒金探结案。

### 2.2 `src/engine/retinue_and_council_engine.js` & `src/engine/settlement_life_engine.js`
- `resolveMonthlyCouncilOutcome` 同步写入 `c.monthlyCouncil.activeMandateKey = choiceId`，作为卷二跨州府留守司虎符凭证。
- `settlement_life_engine.js` 导出：
  - `hasCrossPrefectureWarHallAccess(gameState, nodeId)`
  - `earnAlliedBarracksEndorsement(gameState, nodeId)`
  - `coordinateAlliedJointDefense(gameState, nodeId)`
  - `acquireHostileInfiltrationPass(gameState, nodeId)`
  - `sabotageHostileCampWithPass(gameState, nodeId)`

## 3. 硬性不变量（不变量）

1. **瓦舍未踩点不凭空擒探铁律**：卷一 `dutyStage: 'wall_patrol'` 在 `!teahouseSignalScouted` 时 `twinCasesDone.wallPatrol` 必须保持 `false`；`勾栏瓦舍茶坊` 踩点完成后方可收网擒获。
2. **他镇无凭证不见主帅铁律**：`careerTier <= 3` 客将无虎符、无本镇校场引荐且与主帅关系 `< 3` 阶时，入友军 `yamen` 严格停留于 `allied_antechamber`（`hostActor` 为签判官，全景与偏厅零主帅立绘暴露）。
3. **敌营无伪牌弹回、单次伪牌核销铁律**：无军令且无 `hostileInfiltrationPass` 点敌占 `barracks` / `meng_an_hunting` 必 `bounce_at_gate`；夜袭焚粮执行后必立即核销伪牌防无限刷资源。
4. **并行锁与美学红线**：零触碰 `SPEC-109` 锁定 3 文件；`src/ui/**` 零 `playerId === 'yue_fei'`、零 SVG、零中文伪斜体、角色口语零 `【】` 括号。

## 4. 可执行验收标准（验收）

- [x] `AC-146-01`: 酸枣门夜防第一重门（盲巡漏网碰壁）：卷一未赴瓦舍踩点前执行 `wall_patrol` 触发细作灭灯漏网，`patrolAttempted = true` 且 `twinCasesDone.wallPatrol === false`。
- [x] `AC-146-02`: 勾栏瓦舍茶坊踩点摸切口与同袍协同收网：`yijian_teahouse` 亮起「瓦舍夜茶切口」暖灯并执行 `wall_patrol_scout` 写入 `teahouseSignalScouted = true`；重执 `wall_patrol` 成功擒探结案（委派吉倩/牛皋协防享额外密银与兵略加成）。
- [x] `AC-146-03`: 卷二友军他镇「客馆偏厅 vs 内堂帅帐」二重门：三阶客将无虎符无引荐赴相州/太行山寨 `yamen` 停步 `allied_antechamber` 不见主帅；经本镇 `barracks` 演武立威（或持留守司月度军令虎符）后开启 `allied_inner_hall` 见主帅并可共议联兵策应。
- [x] `AC-146-04`: 卷二敌占前沿（洛阳残破营垒/风陵渡防务校场）潜入二重门：无伪牌闯敌营 `bounce_at_gate`；于 `loyalist_cell` / `wounded_hospice` / `market_ward` 密接义士取得单次夜行伪牌后解锁潜入敌营夜袭焚粮并自动核销伪牌。
- [x] `AC-146-05`: 新增/演进剧本 100% 通过 `SPEC-114` 乒乓对话门禁，全量已实装规范零回归，`sdd_cli.mjs lint` 0 errors 且零触碰 `SPEC-109` 锁定 3 文件。
