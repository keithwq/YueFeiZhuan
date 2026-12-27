# SPEC-132: 固定「1v1 宋刻秘技札对决」单一子游戏机制（差异化牌画 · 特技切镜动效 · 胜局二分流 · 时代隔离）

- **Spec ID**: `SPEC-132`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-104`, `SPEC-112`, `SPEC-130`, `SPEC-131`, `SPEC-138`
- **Code Targets**: `assets/cards/card_martial_heavy.jpg`, `assets/cards/card_martial_sweep.jpg`, `assets/cards/card_martial_return.jpg`, `assets/cards/card_debate_fierce.jpg`, `assets/cards/card_debate_steady.jpg`, `assets/cards/card_debate_feint.jpg`, `assets/cards/card_trump_liquan_dragon.jpg`, `assets/cards/card_trump_twin_hammer.jpg`, `assets/cards/card_trump_manjianghong.jpg`, `assets/cards/card_trump_cleanse_court.jpg`, `assets/cards/card_special_leverage.jpg`, `assets/cards/card_special_favor.jpg`, `src/data/duel_cards_and_fields.js`, `src/engine/duel_card_engine.js`, `src/ui/combat_vfx_stage.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `index.html`, `scripts/tests/spec_132.test.mjs`

## 1. 范围与目标（Scope）

将 **「1v1 宋刻秘技札对决」** 固定为全游戏唯一一等子游戏子系统，统一承接周同草堂拜师试枪、汤阴集市持枪震慑、磁相道收服吉倩、滑州河滩斩金骑、风陵渡金骑斥候试锋、校场演武切磋、阵前孤骑斩旗与朝堂论政舌战：

### 1.1 差异化北宋水墨牌画与专属特技奥义插画（彻底终结全库撞图）
- **武艺重招与初式区分**：保留三式入门白蜡木枪牌画（`card_spear_thrust/guard/feint.jpg`），并新增武艺进阶牌画（`card_martial_heavy.jpg` 挑滑车重劈、`card_martial_sweep.jpg` 梨花横扫铁壁、`card_martial_return.jpg` 回马突刺奇袭），使 7 张常驻武艺牌各有视觉辨识度。
- **朝堂舌战专属文战牌画**：彻底剥离朝堂舌战对舞枪牌画的误用，配齐文战三势牌画（`card_debate_fierce.jpg` 慷慨直陈奏疏、`card_debate_steady.jpg` 经史大义竹简、`card_debate_feint.jpg` 算筹清议纵横）。
- **压箱特技与特殊绝杀专属奥义插画**：为全部 4 张压箱底牌（`liquan_dragon_break` 沥泉龙吟斩旗、`twin_hammer_quake` 双锤震浮屠、`manjianghong_oath` 满江红·泣血抗疏、`cleanse_court_edict` 清君侧·百官联名）以及「拍案亮证」「故交援护」分别绘制独立宋画原画，既作牌面插画又作施放时的**特技奥义横卷切镜（Cut-in）**。

### 1.2 四拍状态驱动、文武分轨动效与特技全屏奥义切镜（Cut-in）
每一回合严格流经四拍：
1. **第一拍 · 起势蓄力（Telegraph & Persistent Aura）**：由引擎 `session.getActiveTelegraph()` 驱动对手起势意图，舞台触发瞬时掠锋、持续手绘气场与对手蓄势姿态；气场锚定于立绘安全半径内，严禁遮挡中场起势文本或双方数值。
2. **第二拍 · 观札择招（Read & Commit）**：全游戏统一 2:3 竖版宋画秘技札，三势克制口径全仓唯一为 **`猛攻破稳守 · 稳守破虚招 · 虚招破猛攻`**，双视口零横向溢出裁切。
3. **第三拍 · 差异化双向交锋与特技奥义切镜（Skill VFX & Ultimate Cut-In）**：
   - `playDuelExchange` 输出结构化 `clashVisual = { attackerSide, defenderSide, stanceTag, moveName, cardId, vfxProfile, artSrc, cutInArtSrc, isSignature, heavyImpact, impactText }`；
   - **普通招式分轨动效**：
     - 武斗按 `vfxProfile` 分化为 `spear_pierce`（笔直焦墨红缨穿锋）、`heavy_cleave`（高弧重劈落震）、`wide_sweep`（石青半月梨花横扫护弧）、`coiling_return`（双段折返游龙虚锋），同步在笔势中掠现该招牌画；
     - 朝堂舌战彻底不舞枪，按 `debate_decree`（朱砂奏疏镇压与墨浪前推）、`debate_canon`（青玉经卷华光稳御）、`debate_abacus`（金墨算筹与飞白词句连袭）演出；
   - **压箱特技 / 拍案亮证 / 故交援护专属演出（`isSignature: true`）**：触发**全屏暗场聚光顿帧 + 专属特技宋画奥义横卷切镜（`.skill-cutin-banner`，以专属原画撕开画卷斜掠展开 + 书法大篆招名与朱砂印款）+ 专属多段 Canvas 特效**（`ultimate_dragon_flag` 青金盘龙裂旗飞绸、`ultimate_twin_hammer` 双金锤裂地双震环与金砂、`ultimate_crimson_poem` 满江红血墨狂草飞字与巨篆、`ultimate_court_edicts` 百官朱砂连印镇压、`special_iron_evidence` 惊堂木震屏与朱砂「铁证」大印、`special_ally_favor` 援军金鼓声波横扫），播足 `~1150ms` 完整重击后才切入定格。
4. **第四拍 · 余韵定格与胜局严格二分流（Two-Branch Victory/Defeat Resolution）**：
   - 回合中采用无框泼墨破招印与血条旁轻飘数值；
   - **决胜瞬间彻底废除空壳「胜局收匣 / 暂退再图」小按钮与底部残置死牌匣**：
     - **分支一 · 剧情战（`resolutionMode === 'story'`）**：对决末击定格后撤除底部牌匣，在战场呈现简练的战果篆印与单句入戏推进词（如 `听其分说` / `收枪入局` / `押赴辕门`），点击即无缝切入战后实景剧情承接（如吉倩跪献三百八十义勇投名状、汤阴街坊围拢拜谢、滑州流民哭拜引出军法司押赴辕门、风陵渡王彦伏兵接应截获密报）；
     - **分支二 · 切磋 / 舌战 / 演武战（`resolutionMode === 'spoils'`）**：对决末击定格后撤除底部牌匣，原地展开**宋刻战果与收获展卷（`.duel-spoils-showcase`）**，通过引擎 `settleDuelSpoils(gameState, session)` 真实结算并发放本次收获（如 `武艺 72 ➔ 75`、`辩才 66 ➔ 70`、`功勋 +35`、`铜钱/乡望`、朝局天平变动、把柄核销实证或秘技顿悟），以清晰的 `旧值 ➔ 新值` 器物跃迁呈现，玩家阅毕单键收枪归城或进入升级。

### 1.3 时代史实场域隔离与资产零 404
- `1126_jingkang` 汴京论政匹配北宋「汴京延和殿 · 战守之议（耿南仲）」，`1134_shaoxing` 临安论政匹配南宋「临安紫宸殿 · 帝心忌武（秦桧）」。
- 全部 `FIELD_MODIFIERS` 底图与全部 `DUEL_CARDS` 牌画/特技切镜图 100% 实盘存在（零 404），不触碰 `SPEC-109` 锁定的 3 个文件。

## 2. 接口与数据契约（契约）

1. **`DUEL_CARDS` & `SPECIAL_MOVE_VISUALS`**（`src/data/duel_cards_and_fields.js`）：
   - 每张牌必须声明 `artSrc`（按武艺初式/进阶、舌战文战、4 大压箱特技区分，禁止舌战牌或特技牌复用 `card_spear_*.jpg`）、`vfxProfile`、`isSignature`（`tier === 'trump'` 为 `true`）及可选 `cutInArtSrc` / `cutInSeal` / `cutInTagline`；
   - `SPECIAL_MOVE_VISUALS` 声明 `leverage_iron_proof`（拍案亮证）与 `ally_favor_strike`（故交援护）的专属原画与动效配置。
2. **`createDuelSession` & `playDuelExchange` & `settleDuelSpoils`**（`src/engine/duel_card_engine.js`）：
   - `session` 维护 `resolutionMode`（`'story' | 'spoils'`）、`storyAftermathCue`、`spoilsSettled`；
   - `playDuelExchange` 返回完整 `clashVisual`（含 `cardId`, `vfxProfile`, `artSrc`, `cutInArtSrc`, `isSignature`, `cutInSeal`, `cutInTagline`）；
   - `settleDuelSpoils(gameState, session)` 为幂等纯结算函数，真实写回修为、功勋/乡望、盘缠/朝局与秘技顿悟并返回结构化跃迁清单 `transitions: [{ label, before, after, tone }]`、`unlocks`、`verdictTitle`。
3. **`createStageVfxDirector`**（`src/ui/combat_vfx_stage.js`）：
   - `triggerClash` 依 `vfxProfile` 与 `isSignature` 执行分轨手绘飞白/文战墨浪/压箱特技专属多段特效（零 `ctx.stroke()` 几何矢量圆环与粗线）；
   - `song_fuda_duel_view.js` 挂载特技奥义切镜浮层（`.skill-cutin-overlay`）与决胜二分流收束面板（剧情承接卷 / 宋刻收获展卷）。

## 3. 硬性不变量（不变量）

1. **牌画与特技零撞图铁律**：9 张朝堂舌战牌严禁使用 `card_spear_*.jpg`；4 张压箱特技牌必须拥有 4 张互不相同的专属原画；拍案亮证与故交援护各具独立专属原画；所有图片 100% 实盘存在且 HTTP 200。
2. **特技必有专属切镜与差异化动效铁律**：`playDuelExchange` 对所有 `trump` 特技、把柄拍案、故交援护必须返回 `clashVisual.isSignature === true` 与各自专属 `vfxProfile` + `cutInArtSrc`；`combat_vfx_stage.js` 严格禁止 `ctx.stroke()` 几何矢量线条。
3. **胜局二分流与零「胜局收匣」空壳铁律**：`song_fuda_duel_view.js` 严禁残留「胜局收匣」文字与决胜后死挂灰置牌匣；`resolutionMode === 'story'` 必衔接战后剧情，`resolutionMode === 'spoils'` 必通过 `settleDuelSpoils` 真实结算并渲染 `旧值 ➔ 新值` 收获跃迁。
4. **年代史实零穿越、双尺寸零溢出、零 `<svg>`**：1126 延和殿与 1134 紫宸殿严格隔离；`1280×720` 与 `860×720` 双视口零裁切零滚动条。

## 4. 异常与边界场景（边界）

- **惜败兜底**：剧情战惜败时走差异化战后承接剧情（不死档、不黑屏）；非剧情切磋/舌战惜败时同样展开战果回顾卷（给予少量实战磨砺心得与改进提示，绝不静默闪退）。
- **无障碍减速偏好**：`prefers-reduced-motion: reduce` 下切镜插画以静帧清晰展示而不闪烁晃动。

## 5. 可执行验收标准（验收）

- [x] `AC-132-01`: `DUEL_CARDS` 与 `SPECIAL_MOVE_VISUALS` 配齐全部武艺进阶、朝堂文战、4 大压箱特技及拍案亮证/故交援护专属实盘宋画原画（零 404、舌战与特技零复用初始木枪图）；`resolveDebatePresetForScenario` 严格隔离 1126 延和殿与 1134 紫宸殿。
- [x] `AC-132-02`: 全仓三势克制说明 100% 统一为 `猛攻破稳守 · 稳守破虚招 · 虚招破猛攻`；普通武技分轨笔势、朝堂文战墨浪/朱批/算筹动效、以及压箱特技/拍案亮证/故交援护的专属全屏暗场奥义切镜（Cut-in）+ 独立多段动效全部实装且零 `ctx.stroke()` 几何线条。
- [x] `AC-132-03`: 彻底废除空壳「胜局收匣」与决胜残置死牌匣；`resolutionMode === 'story'` 直连战后剧情承接，`resolutionMode === 'spoils'` 经 `settleDuelSpoils` 真实入账并展示 `旧值 ➔ 新值` 宋刻收获展卷。
- [x] `AC-132-04`: 四拍状态机双向对称演出、7+2 牌匣在 `1280×720` 与 `860×720` 下零横向溢出、退出对决干净回收挂起状态、零 `<svg>` 零伪斜体。
- [x] `AC-132-05`: 实机浏览器双视口强刷逐屏目视验收：压箱特技施放切镜与专属动效、朝堂舌战专属文战牌画与墨浪动效、剧情战直进战后剧情与切磋/舌战宋刻收获展卷，全程零报错、零 404、零遮挡溢出。
