# SPEC-141: 随身锦囊宝物、人物相性逐级点亮收藏卡与全战斗收获升级闭环

- **Spec ID**: `SPEC-141`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-102`, `SPEC-103`, `SPEC-104`, `SPEC-105`, `SPEC-120`, `SPEC-132`, `SPEC-137`, `SPEC-138`, `SPEC-140`
- **Code Targets**: `src/data/song_treasures_and_affinity.js`, `src/engine/pouch_and_affinity_engine.js`, `src/ui/pouch_and_gift_view.js`, `src/data/duel_cards_and_fields.js`, `src/data/chronicle_characters.js`, `src/engine/duel_card_engine.js`, `src/engine/tactical_fast_battle.js`, `src/engine/character_career_and_ledger.js`, `src/engine/legacy_succession_and_save.js`, `src/engine/meta_profile_store.js`, `src/engine/settlement_life_engine.js`, `src/engine/prologue_and_progression.js`, `src/engine/story_arc_dispatcher.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/lacquer_cabinet_app.js`, `index.html`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_102.test.mjs`, `scripts/tests/spec_141.test.mjs`

## 1. 范围与目标（Scope）

将游戏体验重心从单向剧情播片彻底拉回**「太阁立志传式养成正反馈核心闭环」**：打通 **「全战斗/游历收获（入囊宝物 + 钱财功勋 + 修为跃迁/秘技顿悟）➔ 随身锦囊（佩带增战力 / 研习涨修为 / 服用复气力 / 坊市买卖与按相性赠礼）➔ 人物环状相性与五阶关系（未逢 ➔ 初识 ➔ 相熟 ➔ 知交 ➔ 莫逆 ➔ 亲爱）➔ 《群英宝鉴》宋刻收藏卡逐级点亮灯印（1/5 ➔ 5/5）➔ 满阶亲爱金印启封永久解锁该角色作为新开局主角」**。

- **包含**：
  1. **决胜演出重铸与全战斗「三件套收获展卷」**：
     - 彻底清零 1v1「胜局已定」下的双行 MUD 数值日志（`第 X 合：……使「xxx（猛攻）」击敌 34，……回敬 17`）与括号机制标签（`（猛攻）`/`（稳守）`/`（虚招）`），改为凝练的一句决胜破招题记；
     - 修正决胜回合双边扣血日志割裂：主角于该合将对手气势打至归零时，不再承受败者反伤、严禁输出“对手回敬 X”；对手击溃主角时亦然；
     - 拆分金军/女真专属骑战招式语汇（`JURCHEN_MARTIAL_CARDS`），凡完颜游奕百户、金骑斥候百户、完颜宗弼、完颜娄室、韩常、金军夜探等金军敌将一律强制走女真骑战牌匣，严禁再使中原《孙子兵法》「不动如山」或汉家枪法招名；
     - **全战斗统一战后收获展卷**：自由切磋、朝堂舌战、`12×8` 沙场战棋以及全部 `story` 剧情战（滑州斩完颜百户、校场老教头点验、城南粮仓舌战、磁相收吉倩、校场会张宪、风陵渡截金骑等）胜后均幂等实算并展示「三件套收获」——**入囊宝物牌匾 + 钱财/功勋 + 修为跃迁（`旧值 ➔ 新值`）**，真正接通 `attemptEnlightenmentUnlock` 与修为破境反馈；`story` 剧情战展卷主按钮保留 `storyAftermathCue` 无缝衔接战后实景剧情，绝不断戏。
  2. **随身「锦囊」实体宝物系统与坊市名物经济循环**：
     - 顶栏（`#top-plaque`）与乌木书匣（`#lacquer-cabinet`）常驻「锦囊」入口，新宝物入囊时亮起朱砂微光点，阅览即消；
     - 将既有纯文本 `heirlooms` 升级为结构化实体器物 `gameState.pouch`（向后 100% 兼容旧存档、`heirlooms` 展示配列与薪火衣钵传承，并接入 SaveV1 序列化与还原）；
     - 实装四类宋代实物，全程以宋式器物牌匾点选交互（零 `<select>`、零网页表格、零数字输入框）：
       - **兵刃甲胄（`weapon_armor`）**：`weapon` / `armor` 双佩带槽位，佩带实加武艺/兵略及 1v1 气势/破势战力，卸下或换装采用可逆差值零漂移；
       - **兵书秘谱（`manual_scroll`）**：点选「灯下研习」直接跃迁对应修为或顿悟解封 1v1 秘技札；
       - **珍玩军符（`curio_talisman`）**：支持按相性赠予人物、向军府上缴军符换功勋、或于坊市变卖换贯文；
       - **药石干粮（`medicine_ration`）**：随时服用回复气力并为下场对决提供气势整备加成；
     - 聚落坊市/牙行/茶马司/市舶司开放「入铺选购名物」与收售柜台，打通「战斗/行商赚贯文 ➔ 买宝自用或赠礼 ➔ 升级/升阶解锁」循环。
  3. **人物「相性」与五阶递进关系体系**：
     - 保持 `CHRONICLE_CHARACTERS` 40 人基线不变，为全部 40 位具名人物配置 `0–99` 环状相性码（`affinityCode`）与 2 项宝物偏好类目（`favoriteTastes`）；
     - 实时计算主角与目标的 0–99 环状距离并映射为地道宋语评语：**`莫逆相投` / `气味相投` / `尚称融洽` / `志趣相左` / `冰炭难容`**（严禁向玩家展示数学不等式 `>=`/`<=` 或策划算法参数）；
     - **废除好感 `>= 80` 一刀切解锁**（同步修订 `scripts/tests/spec_102.test.mjs` 对齐新口径），重铸为五阶递进关系：**`未逢(0) ➔ 初识(1) ➔ 相熟(2) ➔ 知交(3) ➔ 莫逆(4) ➔ 亲爱(5·顶阶)`**，以点亮式器物灯印（`● ● ○ ○ ○`）呈现；
     - 聚落堂内人物与营帐常驻同袍支持直开锦囊挑宝相赠，按「相性契合 × 投其所好 × 器物品阶」换算关系增幅与差异化回应，保留「向清流行贿金银反遭斥责降情分」与派系连锁涟漪。
  4. **《群英宝鉴》宋刻收藏卡逐级点亮 + 满阶「亲爱」金印启封新主角**：
     - `meta_profile_store.js` 新增跨周目持久化字段 `cardTierByChar: Record<string, 0|1|2|3|4|5>`（100% 向后兼容既有 `metaProfile.unlockedCards`）；
     - 《群英宝鉴》40 席人物收藏卡随关系 `0/5 ➔ 5/5` 逐级点亮灯印：1 阶显名号与相性评语、2 阶微显立绘并揭偏好志趣、3 阶显色并揭平生列传与志向、4 阶全彩并揭前三绝艺、5 阶全亮金印加盖「主人公札」；
     - 首次升至顶阶 **`亲爱（5/5 全亮）`** 时弹出仪式感「金印启封 · 获赠主人公札」卷轴，永久解锁该角色于《群雄自由行》/新周目作为可选主角；
     - 选角画轴（`#stage-induction` 第二屏）同步展示当世未满阶角色的当前灯印进度与距启封尚差阶数，满阶启封角色可真实化身开局游玩。
- **不包含（Out of Scope）**：
  - 严禁触碰并行活跃轨道 `SPEC-109 [In Progress]` 独占锁定的 3 个文件：`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`；
  - 不增删 `CHRONICLE_CHARACTERS` 40 人总数与 30.0% 女性群像比例；
  - 不新增外部 npm 依赖，不引入 `<svg>` 图标或现代网页表单控件。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/song_treasures_and_affinity.js`
- `TREASURE_CATEGORIES`：`weapon_armor`（兵刃甲胄）、`manual_scroll`（兵书秘谱）、`curio_talisman`（珍玩军符）、`medicine_ration`（药石干粮）。
- `TASTE_LABELS_ZH`：`military_arms`（兵戈军符）、`classics_books`（经史墨宝）、`tea_wine`（名茶佳酿）、`jade_curio`（金石古玩）、`silk_incense`（锦绣名香）、`medicinal_herb`（奇药本草）、`bribe_gold`（金银重礼）。
- `SONG_TREASURES`（≥ 24 件考据宋代实体器物）及 `TREASURE_BY_ID`、旧文本映射表 `LEGACY_HEIRLOOM_TO_ITEM_ID`：
  - 单件契约：`{ id, name, category, slot?: 'weapon'|'armor', rarity: 'common'|'fine'|'rare'|'peerless', sealChar, artSrc, priceGuan, sellGuan, meritValue?, tasteTag, statBonuses?, duelBonuses?: { maxResolve?, power?, posture? }, studyRewards?: { skills, unlockCardId?, trialId? }, consumeEffects?: { stamina?, nextDuelResolve? }, nonSellable?, description }`。
  - 所有 `artSrc` 严格复用实盘已存在的宋画卡牌/序章器物图（零 404，零改动 `art_manifest.json`）。
- `MARKET_STOCK_BY_REGION`：按据点风土配置坊市可购宋代宝物清单（涵盖汴京/临安/盱眙/鄂州/相州/襄阳等 15 节点默认与地域特产）。
- `RELATION_TIERS`（6 级常量 `0..5`）：
  - `0`: `未逢`（阈值 `0`，需谋面方可入 1 阶）
  - `1`: `初识`（阈值 `15`）
  - `2`: `相熟`（阈值 `35`）
  - `3`: `知交`（阈值 `60`）
  - `4`: `莫逆`（阈值 `85`）
  - `5`: `亲爱`（阈值 `100`，顶阶金印启封主人公札）
- `CHARACTER_AFFINITY_PROFILES`：覆盖全部 40 位 `CHRONICLE_CHARACTERS` 的 `{ affinityCode: 0..99, favoriteTastes: [tasteA, tasteB] }`（同时挂载于 `src/data/chronicle_characters.js` 每位人物对象上，保持 40 人基线）。
- `COMPATIBILITY_BANDS`：基于 0–99 环状距离 `min(|a-b|, 100-|a-b|)`（范围 `0..50`）：
  - `0..10` → `{ id: 'soulmate', label: '莫逆相投', mult: 1.35 }`
  - `11..20` → `{ id: 'kindred', label: '气味相投', mult: 1.15 }`
  - `21..32` → `{ id: 'cordial', label: '尚称融洽', mult: 1.0 }`
  - `33..42` → `{ id: 'divergent', label: '志趣相左', mult: 0.8 }`
  - `43..50` → `{ id: 'opposed', label: '冰炭难容', mult: 0.6 }`

### 2.2 `src/engine/pouch_and_affinity_engine.js`
- `ensurePouchState(gameState)`：初始化或从旧 `heirlooms` 字符串数组无损迁移为：
  ```js
  {
    items: [{ uid, itemId, qty, acquiredDay, source, studied: false, customName? }],
    equipped: { weapon: null, armor: null },
    appliedEquipBonuses: { weapon: {}, armor: {} },
    unseenCount: 0,
    nextDuelResolveBonus: 0
  }
  ```
  并保持 `gameState.heirlooms` 名称列表同步，确保既有代码与薪火传承无缝兼容。
- `addTreasureToPouch(gameState, itemId, { qty = 1, source = '', markUnseen = true })`：入囊叠放或新增实体项，`unseenCount += qty`，同步刷新 `heirlooms`。
- `markPouchSeen(gameState)`：归零 `unseenCount`。
- `computeEquipmentCombatBonuses(gameState)`：聚合已佩带兵刃/甲胄提供的 1v1 `{ maxResolveBonus, powerBonus, postureBonus }`。
- `equipTreasure(gameState, itemId)` / `unequipTreasure(gameState, slot)`：以 `appliedEquipBonuses[slot]` 可逆增减主角 `skills`，杜绝任何换装数值漂移，返回 `{ ok, slot, transitions, narrative }`。
- `studyManualTreasure(gameState, itemId)`：研习兵书秘谱，扣减 1 卷并提升对应修为，若含秘技则接入顿悟解锁，返回 `{ ok, transitions, unlockedCardId, narrative }`。
- `consumeMedicineTreasure(gameState, itemId)`：服用药石干粮，扣减 1 份并恢复气力/叠入下场战前气势，返回 `{ ok, transitions, narrative }`。
- `turnInTalismanForMerit(gameState, itemId)` / `sellTreasureAtMarket(gameState, itemId)` / `getMarketTreasureStock(gameState, nodeId)` / `buyTreasureAtMarket(gameState, nodeId, itemId)`：完整经济与献功闭环。
- `computeCircularAffinityDistance(codeA, codeB)` & `evaluateCharacterCompatibility(actorChar, targetChar)`：返回 `{ distance, bandId, label, mult }`。
- `ensureCharacterRelationState(charObj)` & `resolveRelationTierFromPoints(bondPoints, met)`：计算五阶关系 `0..5` 与 `tierLabel`。
- `advanceCharacterRelation(gameState, targetId, rawDelta, { reason, allowGoldenUnlock = true, storage = null })`：推进目标情分与阶位、同步调用 `recordCharacterCardTier(storage, targetId, tier)`、若首次升至 `5`（亲爱）返回 `goldenSealUnlocked: true` 并永久解锁主人公札。
- `giftTreasureToCharacter(gameState, targetId, itemId, { storage = null })`：
  - 校验「送礼分人」：`bribe_gold` 赠予 `northern_expedition` / `protect_people` 清流必遭拒收降情分；
  - 其余实物按 `baseRarityGain × compatibility.mult × (isFavoriteTaste ? 1.5 : 1.0)` 实算增幅，返回 `{ ok, accepted, itemName, compatibilityLabel, isFavorite, oldTier, newTier, tierUp, goldenSealUnlocked, bondBefore, bondAfter, reactionLine, narrative }`。

### 2.3 `src/data/duel_cards_and_fields.js` & `src/engine/duel_card_engine.js` & `src/engine/tactical_fast_battle.js`
- `JURCHEN_MARTIAL_CARDS`（7 张女真/金军骑战招式，并入 `CARD_BY_ID`，不污染宋军玩家 `DUEL_CARDS` 21 张牌库结构）：
  - 猛攻：`jin_wolf_charge`「狼突铁骑」、`jin_curved_saber`「弯刀裂甲」、`jin_iron_flail`「骨朵重砸」；
  - 稳守：`jin_iron_shield_wall`「铁甲合围」、`jin_horse_brace`「控鞍横槊」；
  - 虚招：`jin_parthian_shot`「拐子回射」、`jin_steppe_feint`「佯败诱马」。
- `isJurchenOpponent(opponent)` & `resolveOpponentDeckForFighter(opponent, mode, fallbackDeck)`：`createDuelSession` 对金军/女真武斗对手自动切换女真骑战牌匣。
- `playDuelExchange`：
  - 决胜回合（主角一击令对手气势归零）：对手气势归零落败，当合 `damageToPlayer = 0`，不再触发败者反扣血与“回敬”文本；若对手先击溃主角亦然；
  - 生成无括号、无 MUD 数值的凝练单句 `finishingInscription`（胜败题记）与洁净 `summary`，`getActiveTelegraph().telegraphText` 同步移除括号机制标签；
  - 佩带兵刃甲胄的 `duelBonuses` 与服用药石的 `nextDuelResolveBonus` 在 `createDuelSession` 中真实生效。
- `settleDuelSpoils(gameState, session)`：
  - 面向 `resolutionMode === 'spoils'` 与 `'story'` 全量统一幂等结算（按 `session.spoilsContext` 定制掉落宝物、钱财/功勋与修为跃迁，避免与剧情回调重复记账）；
  - 真实调用 `attemptEnlightenmentUnlock`（如低血险境反杀触发 `xiaoshang_brink_awakening`、朝堂舌战触发 `court_debate_awakening` 等）及检测修为破十门槛（70/80/90/100）写入 `unlockNotes`；
  - 返回结构新增 `lootItems: [{ itemId, name, categoryLabel, sealChar, rarity, summary }]`、`enlightenedCards` 与 `breakthroughs`。
- `settleBattleSpoils(gameState, battle)`：沙场战棋胜后同步发放战利宝物入锦囊（如 `tiefutu_heavy_plate` / `jin_officer_seal` / `zongze_sunzi_notes`）与贯文赏银，并返回 `lootItems` 供 `tactical_hex_12x8_view.js` 展卷呈现。

### 2.4 `src/engine/meta_profile_store.js` & `src/engine/character_career_and_ledger.js`
- `metaProfile` 扩展字段 `cardTierByChar: { [charId]: 0..5 }`；旧存档/旧元档案读取时自动将既有 `unlockedCards` 同步为 `5` 阶，`cardTierByChar[id] === 5` 自动并入 `unlockedCards`。
- 新增导出：`recordCharacterCardTier(explicitStorage, charId, tier)`、`getCharacterCardProgress(metaProfile, charId)`、`resolveProtagonistRosterForScenario(scenarioId, metaProfile)`。
- `extractSerializableRunSnapshot` & `restoreGameStateFromSnapshot`：完整持久化并无损还原 `pouch`（含 `items`、`equipped`、`appliedEquipBonuses`、`unseenCount`、`nextDuelResolveBonus`）与 `relationByChar`（含 `{ bondPoints, relationTier, met }`），总存档体积仍严格 `< 500 KB`。
- `interactWithCharacter`：复用 `pouch_and_affinity_engine` 五阶关系进度，彻底废除 `affinity >= 80` 一刀切解锁，唯升至 `5` 阶（亲爱）且非行贿时发放 `unlockedCardId` 并标记 `goldenSealUnlocked: true`。

### 2.5 UI 视图契约
- `index.html`：顶栏新增 `#btn-pouch-toggle`（「锦囊」按钮 + `#pouch-unseen-dot` 朱砂微光点），乌木书匣新增 `data-tab="pouch"`（「随身锦囊」页签）。
- `src/ui/pouch_and_gift_view.js`：
  - `renderPouchModalHtml(gameState, options)` / `renderPouchCabinetHtml(gameState)`：佩带槽位 + 四类宝物过滤牌匾 + 器物牌匾陈列 + 详情操作栏（佩带/卸下/灯下研习/服用/上缴换功/坊市变卖/择宝相赠）；
  - `renderMarketShopModalHtml(gameState, nodeId)`：宋坊名物铺（选购宋代名物 + 出售锦囊珍玩，纯牌匾点选零数字框）；
  - `renderGoldenSealUnlockModalHtml(charObj, manifestIndex, ageContext)`：满阶亲爱 5/5「金印启封 · 获赠主人公札」仪式卷轴。
- `src/ui/song_fuda_duel_view.js`：决胜中场展示凝练单句 `finishingInscription`（零 MUD 日志、零括号机制标签）；底部不论 `story` 或 `spoils` 均渲染统一宋刻「三件套收获展卷」（`.duel-spoils-showcase`，剧情战叠加 `.duel-story-aftermath-bar` 保持主按钮无缝衔接战后剧情）。
- `src/ui/settlement_and_duel_views.js`：堂内人物与营帐同袍展示相性宋语评语、5 枚器物灯印（`relationTier/5`）与「解囊赠宝」动作；坊市增加「入铺选购名物」。
- `src/ui/taikou_induction_and_dossier_view.js`：
  - `renderCompendiumModalHtml(metaProfile, manifestIndex, { playerAffinityCode, filter })`：40 席逐级点亮宋刻收藏卡（0/5..5/5 灯印与逐阶揭秘内容）；
  - `renderInductionScrollView`：第二屏择人画轴同步显示当世未满阶角色的当前灯印进度与差几阶启封，已满阶解锁角色立即可选并真实开局。

## 3. 硬性不变量（不变量）

1. **并行锁与 40 人基线红线**：零触碰 `assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`；`CHRONICLE_CHARACTERS.length === 40` 且女性占比严格保持 `30.0%`；`src/ui/**` 零 `playerId === 'yue_fei'` 剧情硬编码。
2. **决胜洁净与文化语汇纯净铁律**：
   - 1v1 决胜画面严禁出现 `击敌 \d+`、`回敬 \d+` 或 `（猛攻）`/`（稳守）`/`（虚招）` 括号机制标签；
   - 对手气势归零落败的一合，`damageToPlayer === 0` 且日志零“回敬”字样；
   - 所有金军/女真武斗对手 100% 使用 `JURCHEN_MARTIAL_CARDS`，严禁出现「不动如山」「沥泉点钢」「挑滑车」「梨花横扫」「小商河突刺」「回马虚枪」。
3. **装备零漂移与全战斗幂等结算铁律**：任意次数佩带/卸下/更换兵刃甲胄后卸空，角色基础七艺修为必须与初始完全一致；`settleDuelSpoils` 与 `settleBattleSpoils` 对同一战局多次调用严格幂等（不重复掉宝、不重复加属性/钱财）。
4. **向后兼容与 `<500 KB` SaveV1 红线**：旧存档仅有 `heirlooms` 字符串无 `pouch`、或旧 `metaProfile` 仅有 `unlockedCards` 无 `cardTierByChar` 时必须零报错自动兼容迁移；完整 SaveV1 序列化体积严格 `< 512000` 字节。
5. **人类视觉与去后台表单红线**：锦囊、名物铺、赠礼、收获展卷、群英宝鉴与选角画轴全程采用宋式暗金牌匾点选、器物灯印与 `旧值 ➔ 新值` 跃迁呈现，严禁 `<select>`、`<input type="number">`、数学不等式（`≥`/`≤`/`>=`/`<=`）、`<svg>`、`font-style: italic` 与 `SPEC-110` 违禁元语言；在 `1280×720` 与 `860×720` 双视口零压盖、零溢出、零滚动条、零破图。

## 4. 异常与边界场景（边界）

- **剧情战惜败**：仍展示战果回顾展卷（给予少量实战磨砺心得、无大件战利宝物），主按钮照常衔接惜败承接剧情，绝不黑屏或断戏。
- **已满级/已习得秘技的兵书研习**：若兵书附带的秘技札已在主角牌库中，研习自动折算为额外对应修为精进，绝不空耗白烧。
- **向清流人物赠送 `bribe_gold` 金银重礼**：触发「拂袖拒收」且反扣情分，严禁靠砸金锭强买岳飞/宗泽/李清照/李纲的亲爱满阶卡；清流须靠名茶/古籍/雅器投其所好、或战场/朝堂实事逐步升至亲爱。
- **满阶亲爱角色跨年代过滤**：在 `1134_shaoxing` 将 `yue_yun`（1131 登场）升至 5/5 亲爱启封后，切换至 `1126_jingkang` 选角画轴仍严守生卒年铁律不穿越出场；切换至 `1134_shaoxing` 则立即亮金印可选并真实化身该角色开局。
- **旧存档/无 `localStorage` 环境**：Node 自动化测试与隐私模式无缝回退内存存储，`pouch` 与 `cardTierByChar` 均安全初始化无 `undefined` 异常。

## 5. 可执行验收标准（验收）

- [x] `AC-141-01`: 决胜演出重铸与金军招式隔离闭环：1v1 决胜回合对手气势归零时 `damageToPlayer === 0` 且零「回敬」尾句，决胜与回合提示彻底清除双行 MUD 数值日志及 `（猛攻）/（稳守）/（虚招）` 括号标签改为凝练单句破招题记；完颜游奕百户、金骑斥候、完颜宗弼等金军武斗对手 100% 使用女真骑战招式（零「不动如山」及汉家枪法）；全战斗（含 `story` 剧情战、自由切磋/舌战、`12×8` 战棋）胜后幂等结算并展示「入囊宝物 + 钱财/功勋 + 修为 `旧值 ➔ 新值`」三件套收获展卷，真实接通 `attemptEnlightenmentUnlock` 且剧情战主按钮无缝衔接战后剧情。
- [x] `AC-141-02`: 随身「锦囊」实体宝物系统与坊市循环闭环：顶栏与书匣常驻「锦囊」入口并具备新物朱砂微光点；四类宋代实物（兵刃甲胄佩带实加修为及 1v1 战力且换卸零漂移、兵书秘谱研习实涨修为/顿悟秘技、珍玩军符赠礼/献功/变卖、药石干粮服用复气力）全部实装；聚落坊市可购卖名物；旧 `heirlooms` 与薪火传承无缝迁移兼容，且 SaveV1 存档/读档 100% 还原 `pouch` 物品、佩带槽位与未阅状态（体积 `<500 KB`）。
- [x] `AC-141-03`: 40 位具名人物 `0–99` 环状相性与五阶关系闭环：全部 40 人配齐 `affinityCode` 与 `favoriteTastes`（40 人基线不变），环状相性算法准确输出五档宋语评语（零数学不等式）；废除 `>= 80` 一刀切解锁，重铸为 `未逢(0) ➔ 初识(1) ➔ 相熟(2) ➔ 知交(3) ➔ 莫逆(4) ➔ 亲爱(5)` 五阶灯印体系；聚落与营帐支持开锦囊赠宝，相性契合 × 投其所好真实影响关系增幅，清流拒收金银重礼且 SaveV1 完整还原五阶关系。
- [x] `AC-141-04`: 《群英宝鉴》逐级点亮收藏卡与满阶亲爱解锁新主角闭环：`meta_profile_store.js` 跨周目持久化 `cardTierByChar (0..5)` 并兼容既有 `metaProfile`；《群英宝鉴》收藏卡按 `0/5..5/5` 逐阶点亮灯印并逐步揭开名号相性、偏好志趣、立绘彩墨、列传与绝艺；任意未启封人物升至 `5/5 亲爱` 触发「金印启封 · 获赠主人公札」仪式并永久解锁，在《群雄自由行》选角画轴既可查看未满阶角色实时点亮进度，亦可真实选择已启封角色初始化开局游玩（严守年代生卒年过滤）。
- [x] `AC-141-05`: 视觉工艺与架构门禁守护：锦囊、坊市名物铺、赠礼、三件套收获展卷、群英宝鉴收藏卡、金印启封卷轴与选角进度画轴全程严守暗金宋画统一设计语言（牌匾点选、器物灯印、`旧值 ➔ 新值`），零 `<select>`、零 `<input type="number">`、零 `<svg>`、零中文伪斜体、零数学不等式、零 `SPEC-110` 词禁、零 `src/ui/**` 角色硬编码、零触碰 `SPEC-109` 锁定 3 文件。
- [x] `AC-141-06`: `node ./scripts/sdd_cli.mjs lint` 0 errors、并行轨道零冲突、`node ./scripts/verify_full_suite.mjs` 全量 100% PASS，且经 `http://127.0.0.1:5179/` 禁缓存强制硬刷新，在 `1280×720` 与 `860×720` 双视口逐屏截屏目视验收：① 1v1 决胜画面、金军招式与全战斗三件套收获展卷（含剧情战）、② 随身「锦囊」佩带/研习/服用/变卖与坊市名物铺、③ 人物相性评语与锦囊赠礼升阶灯印、④ 《群英宝鉴》收藏卡逐级点亮与 5/5 亲爱金印启封、⑤ 选角画轴未满阶进度展示及已启封新主角实机开局，全程零报错、零压盖、零溢出、零滚动条、零破图。
