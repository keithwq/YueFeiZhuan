# SPEC-004: 大战略回合演进、内政百业、历史事件与 `<500 KB` 存档协议

- **Spec ID**: `SPEC-004`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-001, SPEC-002, SPEC-003`
- **Code Targets**: `src/engine/grand_strategy.js`, `src/data/historical_events.js`, `src/engine/save_store.js`, `scripts/tests/spec_004.test.mjs`

## 1. 范围与目标（Scope）

作为下一阶段迭代草案，将当前已可游玩的“2.5D 大沙盘 + 16×12 四态战术战棋”扩展为具备完整战略循环并融入《太阁立志传 V》个人视角与逆天改命要素的可持久推进工程：
- 战略回合（旬/月/季）推进与粮饷征收；
- 城池内政百业与设施等第（农桑、商贸、城防、工坊、医馆、道场、水港），为后续城下町百业拜访打好数据底座；
- 主角人生根状态（官阶晋升、功勋、主命评定、个人资金、居城与已习得秘技札 ID 集合）；
- 人物调防、忠诚度、出征编组与人物亲密关系增量（支持与 2,049 史实人物结交/师徒/结义状态留存）；
- 宋金历史事件多分支选择支（黄天荡阻击、仙人关大捷、绍兴北伐、十二道金牌等，含“拒绝十二道金牌 · 直捣黄龙”等逆天改命 IF 分支）；
- 本地浏览器存档/读档（`localStorage` + JSON 导入/导出）。

> **说明**：本 Spec 已完成合入、自动化回归与实机浏览器验收（`Implemented`）。

## 2. 接口与数据契约（契约）

- **城池 ID 命名空间桥接契约**（`src/engine/grand_strategy.js`）：
  - 解决 `src/data/world_geography.js` 中 `CITIES_254` 使用 `city_1..city_254` 而 `src/data/personages_combat.js` / `src/data/seed_officers_2030.js` 中人物 `cityId` 使用语义 slug（如 `'ezhou'` / `'linan'` / `'kaifeng'`）的断层；
  - 导出纯函数 `buildCitySlugMap(cities)` 与 `resolveCityIdFromSlug(citySlug, cities)`，将全部核心名将与史实人物 `cityId` 确定性映射至有效 `city_1..city_254`（越界边疆 slug 具备确定性兜底归属，绝不返回 `undefined`）；
  - 导出 `createInitialStrategyState({ playerOfficerId = 'hero_yue_fei' })` 无副作用初始化运行态（严禁直接修改只读 `CITIES_254`）。
- **战略状态根节点（`schemaVersion: '4.6.0'`）**：扩展 `appState` 为可序列化纯 JSON 对象：
  - `schemaVersion`: `'4.6.0'`
  - `worldCalendar`: `{ turnIndex, year, month, season, day }`（保留顶级 `turnIndex` / `currentYear` / `season` 兼容访问）
  - `playerProfile`: `{ officerId, rankId, rankTitle, merit, personalGold, locationCityId, homeCityId, learnedCardIds: string[], activeMandate: null | { id, title, deadlineTurn, targetCityId, rewardMerit } }`
  - `officerRelations`: 仅存与主角或已交互人物的 delta 字典 `{ [officerId]: { affinityScore, sworn, masterOf, lastMetTurn } }`（空局 `{}`）
  - `cities`: 按 `city_1..city_254` 索引的城池可变状态（仅存可变字段 `faction, garrison, grain, gold, devFarm, devTrade, defense, governorId, facilities: { workshop, clinic, dojo, dock }`）
  - `officers`: 仅存可变归属/伤病/忠诚/所在 `cityId` delta，避免将 2,049 条静态列传重复写入存档
  - `activeBattle`: 挂起中的 16×12 战局快照（可选；要求 `battleId` 由 `turnIndex` + 序列号确定性生成，避免 `Date.now()` 破坏确定性回放）
  - `triggeredEvents`: 已触发历史事件 ID 数组；`eventOutcomes`: `{ [eventId]: choiceId }` 记录分支结果
- **历史事件多分支契约**（`src/data/historical_events.js`）：
  - 每条事件包含 `{ id, title, conditions, chronicle, choices: [{ id, label, requirements?, effects, unlockIfBranch? }] }`；
  - 至少覆盖 `黄天荡阻击`、`仙人关大捷`、`绍兴北伐`、`十二道金牌`（其中至少 2 组含多分支选择，且“十二道金牌”含顺从班师 vs 满足条件解锁“拒金牌·直捣黄龙”IF 分支）；
  - 导出 `evaluateHistoricalEvents(state)` 与 `applyHistoricalEventChoice(state, eventId, choiceId)`。
- **战略调度与战果核销（`src/engine/grand_strategy.js`）**：
  - `dispatchStrategyAction(state, { type, payload })` -> 单向更新战略态并记录编年史；
  - `COMMIT_TACTICAL_BATTLE_RESULT` 除回写对应城池归属与守军外，结算主角功勋 `merit` 并按宋制官阶表（从七品秉义郎 → 正五品承宣使 → 从二品节度使 → 正二品宣抚使 → 从一品枢密副使/太尉）自动判定晋升。
- **存档接口（`src/engine/save_store.js`）**：
  - `serializeGameSave(state)` -> UTF-8 JSON 字符串
  - `deserializeGameSave(jsonStr)` -> 校验 `schemaVersion` 后还原完整运行态

## 3. 硬性不变量（不变量）

- **存档体积上限**：完整存档 JSON 序列化后峰值严格 `< 500 KB`（静态 254 城底表与 2,049 史实列传不得冗余落盘）。
- **向后兼容战术引擎**：战果核销（`COMMIT_TACTICAL_BATTLE_RESULT`）必须正确回写对应城池守军与归属，且不破坏 [SPEC-002](./SPEC-002-tactical-hex-supply-16x12.md) 的四重平衡兵站规则。
- **确定性**：给定相同存档与操作序列，战略回合结算、事件判定与 `battleId` 生成必须可复现（严禁随机种子漂移及 `Date.now()` 污染）。
- **只读底表不可变**：战略初始化、回合结算、内政操作与战果核销均不得修改 `CITIES_254` 只读底表。

## 4. 异常与边界场景（边界）

- 读档时遇到缺失字段或 `schemaVersion` 不匹配必须拒绝覆盖当前状态并返回明确错误原因。
- 城池粮储/资金不足时内政指令必须原子回滚，不得产生负值。
- `resolveCityIdFromSlug` 遇到未知或越界边疆 `citySlug` 必须安全回退至确定性兜底城池 ID，不得返回 `undefined` 或抛异常。
- 历史事件未满足 `requirements` 前置条件时，必须拒绝执行对应 IF 分支选择且不得污染 `eventOutcomes`。

## 5. 可执行验收标准（验收）

- [x] `AC-004-01`: 战略回合推进正确结算 254 城粮饷产销与 `worldCalendar` 纪年变更，且同输入确定性可复现。
- [x] `AC-004-02`: `resolveCityIdFromSlug` 正确将核心名将与史实人物 `cityId` 映射至 `city_1..city_254`（零 `undefined`），且城池内政百业指令正确变更农桑/商贸/城防/兵力并拒绝透支。
- [x] `AC-004-03`: 历史事件链满足条件时精准触发且不重复触发，至少 2 组事件含多分支 `choices[]`（包含“十二道金牌”顺从/满足条件解锁抗命 IF 双结局），战果核销正确回写城池归属与守军。
- [x] `AC-004-04`: `deserializeGameSave(serializeGameSave(state))` 含 `playerProfile` / `officerRelations` / `eventOutcomes` 往返无损，且序列化体积严格 `< 500 KB`。
- [x] `AC-004-05`: `COMMIT_TACTICAL_BATTLE_RESULT` 正确结算主角功勋 `merit` 并触发宋制官阶晋升，且不污染只读 `CITIES_254` 底表。
