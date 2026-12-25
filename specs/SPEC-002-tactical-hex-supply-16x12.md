# SPEC-002: 16×12 奇偶错行正六角涂色与四重平衡兵站引擎

- **Spec ID**: `SPEC-002`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-003`
- **Code Targets**: `src/engine/tactical_battle_16x12.js`, `src/ui/tactical_board_16x12.js`

## 1. 范围与目标（Scope）

定义 16×12 奇偶错行尖顶正六角（Pointy-Top Offset Hex）战术棋盘几何、实时占领涂色、四重平衡兵站状态机、八类单向战术指令及特种战术结算规则。

## 2. 接口与数据契约（契约）

- **`tactical_board_16x12.js` 必选导出签名**：
  - `TROOP_SAN14_FORMATION_MAP`（8 大兵种 -> `方圆 / 鱼鳞 / 雁行 / 锋矢 / 铁浮屠 / 钩行 / 长蛇 / 楼船`）
  - `computeReachableGrids(session, unitId)` -> `Map<"r,c", { row, col, cost, path }>`
  - `computeRelativeAttackArc(attacker, defender)` -> `{ arc: 'front'|'flank'|'rear', multiplier: 1.0|1.35|1.65 }`
  - `evaluateSan14SupplyLines(session)`
  - `getActiveFortAt(session, row, col)`
  - `getHexNeighborAtEdge16x12(row, col, edgeIndex)`（1-indexed `1..12`, `1..16`，边序 `0..5 = SE, SW, W, NW, NE, E`：偶行 `[[1,1],[1,0],[0,-1],[-1,0],[-1,1],[0,1]]`，奇行 `[[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[0,1]]`）
  - `getHexNeighbors16x12(row, col)`
  - `getLivingUnits(session, side = null)`
  - `getTerritoryControlSummary(session)`
  - `getTile(session, row, col)` / `getUnitAt(session, row, col)` / `getUnitEffectiveRange(session, unit)` / `manhattanDist(r1, c1, r2, c2)`
- **动作调度契约（`dispatchPlayerAction`）**：
  - `TACTICAL_MOVE_UNIT` -> `moveTacticalUnit`（返回 `runupGrids`, `paintedCount`, `newlyCutEnemyCount`, `facing`）
  - `TACTICAL_ATTACK_UNIT` -> `executeTacticalAttack`（返回 `arcMultiplier`, `totalLossToDefender`, `counterDamageToAttacker`, `specialEffects`, `foragedFromEnemy`）
  - `TACTICAL_BREACH_STRUCTURE` -> `attackFortificationOrGate`（返回 `structDamage`, `remainingDurability`, `destroyed`, `breached`, `foragedFromEnemy`）
  - `TACTICAL_DETONATE_FIRE_OIL_TRAP` -> `detonateFireOilTrap`
  - `TACTICAL_PILIPAO_ICE_BOMBARD` -> `executePilipaoIceBombard`
  - `TACTICAL_TRIGGER_VANGUARD_DUEL` -> `executeVanguardDuel`
  - `TACTICAL_RUN_AI_AND_END_ROUND` -> `runTacticalAiAndAdvanceRound`
  - `COMMIT_TACTICAL_BATTLE_RESULT` -> 结算并退回大沙盘
- **双写涂色数据**：`session.hexTerritory["r,c"]` 与 `session.hexPaint[(r - 1) * 16 + (c - 1)]`（长度 `192`）实时保持同步。

## 3. 硬性不变量（不变量）

必须严格执行 **四重平衡兵站法则**：

1. **防游骑偷格 `<35%` 阈值**：六角 BFS 回连本阵底行（攻方第 1 行 / 守方第 12 行）或友方羊马塞/已控城门时，敌方涂色格仅在曼哈顿距离 `<= 2` 内有存活敌军且总兵力 `>= Math.max(1500, Math.round(unit.troops * 0.35))` 时才阻断粮道；否则判定为 `harassed_unbroken`（**不断粮**）。`paddle_wheel_navy` 在江河格恒为 `water_self_sufficient`。
2. **随军行粮珠缓冲 `fieldRations`**：步人甲/麻扎刀/神臂弓/铁浮屠/漠北游骑初始 `2` 珠；背嵬重骑/西夏铁鹞子/拍竿大车船初始 `3` 珠。重兵真正断粮后先进入 `ration_buffer`，每回合耗 `1` 珠，缓冲期内 **100% 满战力零减益**。
3. **零强制混乱 · 柔和乏粮 `exhausted`**：行粮珠归零后 **严禁写入 `disordered` 或 `immobilizedTurns`**，保留玩家 100% 走位/转向/攻击控制权；仅攻击力 `× 0.80`（`-20%`）、每回合士气 `-12`（保底 `35`）、暂停每回合 `+5` 自然回气。反之，处于 `supplied` / `water_self_sufficient` 且驻己方涂色格防守时防御 `× 1.10`（`+10%`）。
4. **【因粮于敌】正向翻盘**：击溃敌队、摧毁关塞工事、攻破城门或 60s 阵前单挑获胜时调用 `triggerForageFromEnemy`，立即回补 `+2` 行粮珠（不超过上限）、`+18` 士气（上限 `100`），反涂中心与 6 邻格（共 7 枚）并返回 `foragedFromEnemy: true`。

## 4. 异常与边界场景（边界）

- 越界坐标 `getHexNeighborAtEdge16x12` 返回 `null`；非法移动/超射程攻击/重复行动抛出明确中文 `Error` 由 UI toast 提示而不破坏会话状态。
- 士气下降有下限保护（乏粮保底 `35`），兵力归零立即标记 `eliminated = true` 并跳过后续行动。

## 5. 可执行验收标准（验收）

- [x] `AC-002-01`: 奇偶错行正六角 6 邻格拓扑（含偶/奇行 SE 偏移）与 8 大兵种 `TROOP_SAN14_FORMATION_MAP` 准确。
- [x] `AC-002-02`: `paddle_wheel_navy` 在江河格恒为 `water_self_sufficient` 且初始 `maxFieldRations = 3`。
- [x] `AC-002-03`: 敌军兵力 `< Math.max(1500, round(troops * 0.35))` 偷格截断时判定为 `harassed_unbroken`（不断粮）。
- [x] `AC-002-04`: 重兵合围真断粮先入 `ration_buffer`（100% 满战力、每回合耗 1 珠），归零入 `exhausted`（零强制混乱/禁足、攻 `-20%`、每回合士气 `-12` 保底 `35`）。
- [x] `AC-002-05`: 【因粮于敌】击溃敌营/破塞/破门/单挑获胜回补 `+2` 行粮珠、`+18` 士气并反涂周边 7 枚六角格。
- [x] `AC-002-06`: 霹雳火炮破冰轰击与九龙猛火油暗道引爆特技结算正确。
- [x] `AC-002-07`: 无头浏览器实机渲染 192 枚六角格、三国志 14 宋画立绘阵型横牌、高清底图与微缩军阵零异常。
