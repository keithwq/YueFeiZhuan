# SPEC-147: 太阁 3 式相州汤阴五地标立志沙盒、师弟引见受挫亮牌习绝技与屏幕中央极简收获展卷

- **Spec ID**: `SPEC-147`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-28`
- **Depends On**: `SPEC-111`, `SPEC-114`, `SPEC-131`, `SPEC-132`, `SPEC-141`, `SPEC-142`, `SPEC-144`
- **Code Targets**: `src/engine/prologue_and_progression.js`, `src/engine/duel_card_engine.js`, `src/ui/prologue_story_view.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/serve_web_sandbox.mjs`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_147.test.mjs`

## 1. 范围与目标（Scope）

对照《太阁立志传 3》木下藤吉郎清洲城新手生态，将相州汤阴序章从单线过场重铸为**「结识具名人物 -> 打工赚取铜钱 -> 集市买礼置装 -> 培养五阶亲密度 -> 师兄外院引见周同 -> 试枪失利屏幕中央显著亮牌亲传绝技 -> 四大养成前置齐备方揭榜刺字出村」**的活态五地标微型沙盒，并将全游戏 1v1 对决与汤阴修行的**战斗收获**统一从画面底部迁移至**屏幕正中央黄金视觉区**（同屏严控 `<= 3` 项核心果实，杜绝信息过载）：

- **包含**：
  1. **汤阴五地标《太阁 3》四轮驱动活态沙盒（`prologue.taikouSandbox = true`，本传正式开局默认启用）**：
     - **结识具名角色**：草堂外院结识同门师兄 `王贵`（及小师弟 `汤怀`）、草堂内堂结识恩师 `周同`、村口枯树结识发小 `牛皋`、相州土城门结识太行义士 `梁兴`，初见即点亮《群英宝鉴》「初识（1/5）」名刺；
     - **打工获取金钱与修习八艺**：汤阴集市 `粮行盘账短工`（`+180文`、`商算 +3`、`辩才 +2`）、相州土城门 `协修拒马巡哨`（`+160文`、`兵略 +3`、`谍略 +2`）、村口枯树 `搭手劈柴角力`（`+120文`、`武艺 +2`）、岳家茅舍 `灯下温读左氏春秋`（`辩才 +3`、`政事 +2`）及 `饮姜汤安歇待旦`（回满气力 `100` 并推进时辰）；
     - **集市购礼置装与培养亲密度**：汤阴集市支持用赚取的铜钱购置 `建溪龙团茶`、`樊楼陈酿`、`惠民和剂金疮药`、`河朔精钢短刃` 真实入随身锦囊；向 `王贵`、`牛皋`、`梁兴`、`周同` 共饮或赠礼可提升五阶亲密度（达「熟稔」解锁 1v1 同袍援护牌并继承至正篇）。
  2. **周同草堂「外院师兄迎门 -> 内堂宗师考校 -> 失利点拨居中亮牌习得绝技」二重门**：
     - 未与师兄 `王贵` 达「熟稔（2/5）」或 `武艺 < 76` 时，入 `周同草堂` 停步**外院雪坪**（`yard_outer_disciples`），由王贵与小师弟汤怀陪练桩步、叙话饮酒，不见内堂周同；
     - 亲密度与武艺达标后，经王贵通禀开启**草堂内堂**（`yard_inner_master`）拜见 `周同`；
     - 宗师试枪（`createZhouTongMentorDuel(..., { teachSignatureTrump: true })`）第 1 合直刺受挫失利后，周同当场点拨破绽，**屏幕正中央弹出「师门绝技亲传」高排面大牌特写（`.mentor-trump-bestowal-showcase`）**，显式展示独门绝技 **《沥泉龙吟斩旗》（`liquan_dragon_break`）** 竖版宋刻大牌、朱砂「绝」印与破甲招效；拜领后即刻装入当前对决 `trump` 牌槽与 `gameState.unlockedCards`，下一合即可在实战中亲手打出绝技破关。
  3. **战斗与修行收获移至屏幕正中央，严控 `<= 3` 项防信息过载**：
     - `src/ui/song_fuda_duel_view.js`：`session.status === 'finished'` 时撤空底部 `bottomDeckHtml`，将 `.duel-spoils-showcase` 移入舞台正中央（`.duel-spoils-center-stage`），同屏最多聚焦 `3` 项高价值大字牌匾（战利宝物/新悟绝技、核心修为精进、铜钱/功勋），砍除琐碎多行流水账；
     - `src/ui/prologue_story_view.js`：汤阴战果与修行收获统一居中悬浮展示（`.tangyin-harvest-center-modal.tangyin-growth-banner`），最多 `3` 项核心增量。
  4. **四大养成毕业门禁齐备方开启募兵榜与刺字离村**：
     - `evaluateTangyinDepartureReadiness(prologueState, gameState)` 校验：① 结识王贵/牛皋/周同且周同与至少一位同袍达「熟稔（`>= 2` 阶）」；② 经周同点拨习得绝技 `liquan_dragon_break`；③ 平定汤阴集市恶差且随身盘缠 `>= 500 文`（`0.5 贯`）；④ 八艺根基达 `武艺 >= 78`、`兵略 >= 65`、`辩才 >= 59`。未齐备前村内自由养成不催赶，齐备后土城门贴出募兵皇榜 -> 归家四步刺字出征，全量养成资产 100% 带入大地图。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 锁定的 3 个文件（`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`）。

## 2. 硬性不变量（不变量）

1. **草堂外院师兄前置铁律**：沙盒模式下未满足 `王贵 tier >= 2` 且 `武艺 >= 76` 前，步入 `zhoutong_yard` 绝不直接拉起周同本人对战。
2. **受挫亮牌与实战施放铁律**：周同试枪失利受挫时必须在屏幕中央显著渲染 `liquan_dragon_break` 绝技大牌，且领受后当场进入 `session.player.deck.trump` 可在试枪决胜合直接打出。
3. **收获居中与三项上限铁律**：1v1 战后收获 `.duel-spoils-showcase` 必须位于舞台中央容器而非底部牌托，单次展示核心收获项严格 `<= 3`。
4. **向后兼容与红线铁律**：默认无参 `createPrologueState()` 保持 `SPEC-111` / `SPEC-131` / `SPEC-144` 既有测试契约 100% 零回归；零 `<svg>`、零 `font-style: italic`、零 `src/ui/**` 主角硬编码。

## 3. 可执行验收标准（验收）

- [x] `AC-147-01`: 汤阴五地标《太阁 3》沙盒循环：可自由进出五地标结识王贵（及汤怀）、牛皋、梁兴、周同点亮初识名刺，通过集市/城门/村口差事赚取铜钱，在集市购置茶酒丹药兵刃并赠礼共饮提升人物亲密度阶位。
- [x] `AC-147-02`: 周同草堂二重门与受挫亮牌习绝技：初访草堂由外院师兄王贵与师弟汤怀接待；王贵亲密度达熟稔且武艺达标后引见内堂周同；试枪第 1 合失利后屏幕中央显著渲染《沥泉龙吟斩旗》绝技大牌特写（`.mentor-trump-bestowal-showcase`），拜领入匣后可在实战中直接施放破关。
- [x] `AC-147-03`: 战斗与修行收获屏幕正中央极简呈现：1v1 决胜后 `.duel-spoils-showcase` 渲染于舞台正中央（底部 `bottomDeckHtml` 清空）且核心收获项 `<= 3`；汤阴战果/修行收获同样居中极简呈现零过载。
- [x] `AC-147-04`: 汤阴四大养成毕业门禁与跨卷继承：人脉亲密、师门绝技、盘缠除恶（`>= 500文`）、文武八艺（武艺/兵略/辩才）四项未齐备前不提前贴榜催离；齐备后解锁土城门募兵榜与慈母刺字，全量铜钱、宝物、亲密度与绝技无损带入大世界。
- [x] `AC-147-05`: SDD 治理门禁全绿（`sdd_cli.mjs lint` 0 errors）、历史已实装规范零回归、零触碰 `SPEC-109` 锁定文件，且原生启动器 `启动岳飞传.exe --self-test` 自检通过。
