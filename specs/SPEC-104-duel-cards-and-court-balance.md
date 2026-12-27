# SPEC-104: 7+2 限额牌匣 1v1 秘技博弈（武斗/舌战同构）与临安朝堂天平

- **Spec ID**: `SPEC-104`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-102`
- **Code Targets**: `src/data/duel_cards_and_fields.js`, `src/engine/duel_card_engine.js`, `src/engine/court_balance_engine.js`, `scripts/tests/spec_104.test.mjs`

## 1. 范围与目标（Scope）

构建快节奏心理博弈的 1v1 秘技卡牌引擎（武艺比武与紫宸殿朝堂舌战同构异演）以及临安朝堂猜忌动态天平：
- **包含**：战前 `7 常驻 + 2 底牌` 限额牌匣构筑、天时场域词条（雪夜黄河坚冰、暴雨小商河、紫宸殿帝心忌武等）、架势/破绽/连携绝技心理博弈、名师问对/险境实战/名胜游历顿悟解锁秘技（彻底废除空点修业读条）、【阴私把柄牌】双态机制（揣怀持续被动拿捏威慑 + 拍桌实证秒杀一次性核销）与【人情援护牌】一击绝杀、临安朝堂「北伐军威 vs 帝心猜忌/秦党权势」动态天平及三大终局支线判定。
- **不包含**：1v1 案桌渲染 UI（归 `SPEC-106`）、大军团 `12×8` 战场走位（归 `SPEC-105`，但提供标准斩旗单挑桥接契约）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/duel_cards_and_fields.js`
- `FIELD_MODIFIERS`（天时场域词条库）：
  - `snow_yellow_river_ice`（雪夜黄河坚冰：重击破势增伤，轻身闪避成本提升）
  - `storm_xiaoshang_mud`（暴雨小商河泥淖：长枪突刺连携强化，弓箭类招式衰减）
  - `zichen_hall_jealousy`（紫宸殿帝心忌武：武功邀功牌反增猜忌，引经据典/忠义大义牌倍率上升）
  - `fanlou_banquet_duel`（樊楼醉饮争锋：诗词风雅与攻心计牌强化）
- `DUEL_CARDS`：涵盖 `martial`（武艺：沥泉点钢、挑滑车、双锤震岳、卖破绽回马枪等）与 `debate`（舌战：出师表义、直陈利害、借古讽今、以退为进等）两大同构体系，每张牌含 `{ id, mode: 'martial'|'debate', tier: 'regular'|'trump', stanceTag: 'fierce'|'steady'|'feint', basePower, postureDamage, comboFrom, fieldSynergy, unlockCondition }`。
- `ENLIGHTENMENT_TRIALS`：名师问对（周同授艺）、生死险境（小商河绝境）、名胜游历（岳阳楼/西湖顿悟）秘技觉醒定义。

### 2.2 `src/engine/duel_card_engine.js`
- `validateDeckLoadout(regularCardIds, trumpCardIds, mode)`：严格校验 **7 张常驻 + 2 张底牌** 限额（不得超配，模式匹配）。
- `computePassiveDeterrence(actorBag, targetId)`：扫描主角怀中所有 `consumed === false && targetId === opponent.id` 的【阴私把柄牌】，返回持续生效的被动拿捏威慑修正（如对手初始架势下降、朝堂表态妥协度提升、攻击意愿受压制），治好屯牌仓鼠症。
- `createDuelSession({ mode, fieldId, player, opponent, playerDeck, opponentDeck, leverageCards, favorCards })`：初始化同构 1v1 博弈状态（生命/气势 `resolve`、架势 `posture`、破绽标记 `exposed`、场域词条、被动威慑即时生效）。
- `playDuelExchange(session, playerMove, opponentMove)`：结算架势克制（猛攻克稳守、卖破绽反制猛攻、稳守破卖破绽）、连携绝技加成与天时场域修正；
  - 若打出 `leverageCardId`（拍桌亮出针对当前对手的【阴私把柄牌】）：直接触发**当庭/当场实证秒杀（或击溃对手全部气势防线）并置 `consumed = true` 一次性核销**；
  - 若打出 `favorCardId`（【人情援护牌】，如韩世忠拍案力保）：触发一击绝杀重创并一次性核销。
- `attemptEnlightenmentUnlock(charState, trialId, context)`：按名师问对/险境实战/游历条件解锁新秘技牌，拒绝空点读条。

### 2.3 `src/engine/court_balance_engine.js`
- `createCourtBalanceState(scenarioId)`：初始化 `northernMight`（北伐军威 0–100）、`imperialSuspicion`（帝心猜忌 0–100）、`qinFactionPower`（秦党权势 0–100）、`goldPlaqueCount`（金牌预警 0–12）。
- `applyCourtShift(courtState, eventType, deltaSpec)`：北伐捷报、军功、朝堂舌战胜负、贪墨把柄曝光、主战派联名均实时驱动天平偏转。
- `evaluateCourtBranches(courtState, playerState)`：实时计算三条终局/重大转折支线解锁状态：
  1. `cleanse_court_by_debate`（文武同心朝堂舌战清君侧）
  2. `burn_gold_plaques_north`（朱仙镇焚金牌抗命渡河/自立）
  3. `retire_to_jianghu`（急流勇退泛舟江湖）

## 3. 硬性不变量（不变量）

1. **7+2 构筑硬上限**：`regularCardIds.length === 7` 且 `trumpCardIds.length <= 2`（构筑上限 7+2），超配必须被 `validateDeckLoadout` 拒绝。
2. **武斗与舌战同构铁律**：`martial` 与 `debate` 共用同一套 `playDuelExchange` 架势/破绽/场域/核销状态机，无重复分叉引擎。
3. **把柄双态不变量**：同一张把柄牌在未核销时可无限次提供被动威慑；一旦拍桌引爆后 `consumed === true`，不得再次提供被动威慑或重复引爆。
4. **朝堂数值钳位**：`northernMight`、`imperialSuspicion`、`qinFactionPower` 严格钳位在 `[0, 100]`，`goldPlaqueCount` 钳位在 `[0, 12]`。

## 4. 异常与边界场景（边界）

- **张冠李戴亮把柄**：对非把柄指向的目标（`card.targetId !== opponent.id`）尝试拍桌引爆时，不得触发秒杀，必须返回明确校验拒绝且不误核销该牌。
- **对手提前投降/气势归零**：某回合气势归零即刻判胜并锁定会话 `status = 'finished'`，后续重复出牌调用返回不可操作错误。

## 5. 可执行验收标准（验收）

- [x] `AC-104-01`: 战前构筑严格执行 `7+2` 限额校验；武艺比武与紫宸殿朝堂舌战共用同一博弈内核，天时场域词条（如雪夜冰河/紫宸殿忌武）真实改变伤害与气势结算数值。
- [x] `AC-104-02`: 【阴私把柄牌】揣怀未核销时真实降低目标对手开局架势/抗性（被动威慑）；拍桌引爆后触发实证秒杀并将该牌永久标记 `consumed: true` 一次性核销（二次使用被拒）；【人情援护牌】可触发援护绝杀并核销。
- [x] `AC-104-03`: 秘技解锁严格绑定名师问对、实战险境或名胜游历顿悟条件，绝无空点修业读条接口。
- [x] `AC-104-04`: 临安朝堂动态天平随北伐战果、舌战胜负与把柄曝光实时联动，准确触发清君侧、朱仙镇焚金牌抗命与急流勇退三条支线状态。
