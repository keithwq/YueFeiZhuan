# SPEC-126: 周同试枪与 1v1 对决界面反信息过载极简化

- **Spec ID**: `SPEC-126`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-112`, `SPEC-114`, `SPEC-119`
- **Code Targets**: `src/engine/prologue_and_progression.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_126.test.mjs`

## 1. 范围与目标（Scope）

践行「**绝不信息过载**」原则，大幅削减周同寒霜试枪与 1v1 案桌对弈画面的冗余文本与重复标签（周同试枪同屏字数由 ~130 字精简至 ~30 字以内）：
1. **拆除试枪双立绘下方的冗余工牌**：移除 `少年岳飞 | 白蜡木枪` 与 `周同 | 铁臂宗师` 两个重复铭牌，双人立绘直接呼吸对峙于雪院之中。
2. **合并中场双层重叠提示为唯一精炼提点**：彻底删除重复的 `.master-intent-badge` 与 `恩师周同 · 出招点拨` 标题栏以及冗余上合复读日志，仅保留**单枚架势色印 + 10 字以内短喝**（如 `[卖破绽] 「横扫下盘——稳守化之！」`）。
3. **净空底部三枚宋刻扇形武技牌**：移除牌面底部容易断字换行的长段风味说明（`弓步前挺，白蜡枪尖直取中/门`），每牌仅留**实心架势印章（猛攻/稳守/卖破绽）+ 巨幅宋刻书名（直刺/立定/虚晃）**，0.2 秒扫一眼即决。
4. **同步净化 1v1 案桌对弈中场重复天时标题**：顶栏已示天时场域名称，中场不再重复叠印第二遍标题。

## 2. 接口与数据契约（契约）

- `src/engine/prologue_and_progression.js`: `ZHOU_TONG_ROUNDS` 每合 `hint` 精炼至 `<= 16` 字短喝，保持 `playZhouTongSparRound` 与 `WOOD_SPEAR_MOVES` 返回契约 100% 兼容。
- `src/ui/prologue_story_view.js`: `zhoutong_sparring` 渲染单层极简 `.master-cue-pill` + 无风味长段的 `.martial-fan-card` + 无底部工牌的双人立绘。
- `src/ui/settlement_and_duel_views.js`: `renderDuelView` 中场移除与顶栏重复的 `.whisper-speaker` 天时名。

## 3. 硬性不变量（不变量）

1. **周同试枪零三处重复人名**：同屏严禁同时出现「周同」「周同起势」「恩师周同 · 出招点拨」三层叠床架屋。
2. **招式牌零断字长段落**：底部三牌仅保留架势印章与招名，无折行小字说明。
3. **零 `<svg>`、零中文伪斜体、零锁冲突**。

## 4. 异常与边界场景（边界）

- 窄屏（`860×720`）与标准屏（`1280×720`）下三枚极简扇形武技牌更紧凑轻盈，不遮挡雪院建筑主景。

## 5. 可执行验收标准（验收）

- [x] `AC-126-01`: `ZHOU_TONG_ROUNDS` 全部 3 合提点短喝精炼至 `<= 18` 字；`zhoutong_sparring` 彻底移除双立绘工牌（`少年岳飞`/`铁臂宗师`）与双重中场叠框（`.master-intent-badge` + `恩师周同 · 出招点拨`）。
- [x] `AC-126-02`: 底部三枚宋刻扇形武技牌彻底移除折行风味长段（`.martial-card-flavor`），仅留架势印章与大字招名。
- [x] `AC-126-03`: 1v1 案桌对弈移除中场与顶栏重复的天时名称；全文件零 `<svg>`、零伪斜体。
- [x] `AC-126-04`: `http://127.0.0.1:5179/` 实机 `1280×720` 截屏核验周同试枪极简通透构图、零信息过载、零报错。
