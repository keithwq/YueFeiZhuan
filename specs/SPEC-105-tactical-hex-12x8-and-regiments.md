# SPEC-105: 12×8 真·正六角山水快战棋、机关特写动效、沙场收获展卷与具名精锐营养成

- **Spec ID**: `SPEC-105`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-104`, `SPEC-132`
- **Code Targets**: `src/engine/hex_math_12x8.js`, `src/engine/tactical_fast_battle.js`, `src/engine/regiment_and_supplies.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_105.test.mjs`

## 1. 范围与目标（Scope）

构建 5–8 分钟快节奏、具名王牌营伍与“匹夫破万军”互穿的 `12×8` 真·正六角山水快战棋：
- **真六角数学与山水活机关特写演出**：严格奇偶错行 ↔ 立方坐标（Cube Coordinates）真六角距离与寻路；`12×8` 紧凑山水战场（6–8 回合决胜）配备四大山水活机关（顺流火船、霹雳炮震裂冰河沉重骑、隘口滚木礌石、战鼓激昂连动），施放任一活机关时在战场上弹出**专属宋画机关切镜横幅与差异化动效**（冰裂水柱、火船烈焰江浪、山石轰落、鎏金战鼓波纹），彻底告别枯燥点击无演出。
- **阶梯统兵权与孤骑斩帅旗**：低阶仅控 1 支建制营围绕军令旗抢头功 → 统制/节度使/宣抚使解锁全军指挥；孤骑冲阵贴近敌帅本阵触发 `SPEC-132` 1v1 斩帅旗令敌全线溃散。
- **沙场决胜必展「战果与收获展卷」**：战棋分出胜负后（歼灭/斩旗/回合终判）禁止停留在死寂棋盘等待手点「鸣金回城」，必须自动结算并原地展开**沙场战果与收获展卷**（真实入账功勋、老兵经验、军资缴获与军令头功奖励，以 `旧值 ➔ 新值` 器物跃迁呈现，附单键班师回城）。
- **三大硬通货军需与具名精锐营晋升体系**：粮秣 / 战马 / 重械守恒晋升步人甲、神臂弓、拍竿大车船与背嵬重骑。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/hex_math_12x8.js`
- `BOARD_COLS = 12`, `BOARD_ROWS = 8`
- `offsetToCube(col, row)`、`cubeToOffset(q, r, s)`、`hexDistance(a, b)`、`getHexNeighbors(col, row)`、`findHexPath(...)`。

### 2.2 `src/engine/tactical_fast_battle.js`
- `BATTLE_TEMPLATES`：4 张山水快战棋场景（`huangtiandang_river`、`frozen_yellow_river`、`xianren_mountain_pass`、`xiangyang_siege`）。
- `createFastBattle`、`moveUnit`、`attackUnit`、`triggerTerrainMechanism`、`attemptLoneRiderFlagCharge`、`resolveFlagChargeOutcome`。
- `settleBattleSpoils(gameState, battle)`：幂等结算沙场战果（依据胜负、军令头功达成、孤骑斩旗与歼敌营数真实入账功勋、老兵经验、粮秣/战马/重械缴获与兵略成长），返回 `{ verdictTitle, won, transitions: [{ label, before, after, tone }], summaryLine }` 供战棋舞台渲染收获展卷。

### 2.3 `src/engine/regiment_and_supplies.js` & `src/ui/tactical_hex_12x8_view.js`
- `SUPPLY_KEYS = ['grain', 'warhorses', 'heavyGear']`、`REGIMENT_TIERS`、`createNamedRegiment`、`promoteRegiment`、`resupplyRegiment`。
- `tactical_hex_12x8_view.js`：四大活机关触发专属切镜横幅 + 差异化 Canvas 特效；`battle.status !== 'active'` 时在战场上浮现**沙场战果与收获展卷**展示 `settleBattleSpoils` 结果并提供单键 `班师回城`。

## 3. 硬性不变量（不变量）

1. **真六角数学与零涂色兵站**：`hexDistance` 严格立方距离、`offsetToCube/cubeToOffset` 恒等往返、邻格对称；棋盘硬锁 `12×8` 且严禁格子涂色占领。
2. **兵权隔离与三大硬通货守恒**：低阶军官操作非己营被拒；晋升精锐营资源不足严拒且账目守恒。
3. **沙场终战必展收获展卷**：`battle.status !== 'active'` 时必须经 `settleBattleSpoils` 真实结算并渲染收获展卷（零空手回城）；四大活机关各自拥有独立的切镜与动效。

## 4. 异常与边界场景（边界）

- **冰河震裂通行**：冰河转为深水后陆地步骑不可踏入。
- **孤骑斩旗失利 / 回合耗尽**：战败或平局收兵同样展开战果回顾卷，记录实战磨砺与兵略心得，绝不破坏世界状态。

## 5. 可执行验收标准（验收）

- [x] `AC-105-01`: `hex_math_12x8.js` 严格实现奇偶错行↔立方坐标恒等往返转换与真立方距离，且全部 6 邻格对称无越界。
- [x] `AC-105-02`: `12×8` 山水快战棋完整执行阶梯兵权、限回合军令抢功结算与四大山水活机关（各具差异化切镜与特效）真实改变战场地形与战损。
- [x] `AC-105-03`: 孤骑冲阵贴近敌帅本阵拉起 1v1 斩旗战；斩旗获胜令敌军全线溃散判胜，且终战必经 `settleBattleSpoils` 真实入账并展开沙场战果收获展卷。
- [x] `AC-105-04`: 军需严格收敛为「粮秣/战马/重械」三项硬通货；普通营须配齐对应军需与老兵经验方可晋升为步人甲、神臂弓、拍竿车船或背嵬重骑，资源不足拒绝晋升且账目守恒。
