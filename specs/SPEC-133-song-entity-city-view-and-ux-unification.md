# SPEC-133: 网页版三国志式「北宋实体建筑城内全景」子系统与全游戏 UX 语言统一

- **Spec ID**: `SPEC-133`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-103`, `SPEC-107`, `SPEC-132`, `SPEC-135`
- **Code Targets**: `assets/city/bg_song_city_panorama.jpg`, `assets/city/bldg_yamen.png`, `assets/city/bldg_barracks.png`, `assets/city/bldg_market.png`, `assets/city/bldg_farm.png`, `assets/city/bldg_pavilion.png`, `assets/city/bldg_cottage.png`, `src/data/chronicle_characters.js`, `src/engine/settlement_life_engine.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_133.test.mjs`

## 1. 范围与目标（Scope）

固定全游戏第二大复用子系统——**「网页版三国志式 · 北宋实体建筑城坊全景」**，并统一全游戏对话抉择、村巷建筑与交锋反馈的视觉语言：
1. **固定「北宋实体建筑城坊全景」子系统**：
   - 实装北宋城内 2.5D 斜俯视鸟瞰全景底图 + 6 栋独立北宋实体建筑精灵图（`治所牙帐`、`防务校场`、`复合坊市`、`军屯营田`、`樊楼瓦舍`、`草堂茅舍/行辕`）。
   - 城内主视野（`stage-settlement`）以**全幅北宋城池全景画卷 + 错落坐落其上的可点击实体建筑**呈现（屋檐悬精炼素绢小匾，悬停时整栋实体建筑微光浮起，直接点击建筑实体推门切入全屏宋画室内立绘舞台；右侧轻悬可折叠军令匣，零底栏遮挡）。
   - 序章村巷（`tangyin_village`）同步统一为同一套**无浮空光圈、实体建筑锚点**样式。
2. **清零城内在场逻辑与人物称谓穿帮**：
   - `getSettlementPresence` 严格过滤 `playerId` 与敌方阵营将领，确保主角永不作为 NPC 出现在城内建筑名录中。
   - 校准 `周同`（民间铁臂宗师驻草堂/校场，零伪造表字）与 `李师师`（名号不作表字渲染）。
   - 城内保持纯净单匾与地道目标地名（如 `赴汴京`），零重复时辰按钮与机械复读标签。
3. **统一水平水墨横卷对白条与无框交锋反馈**：
   - 对话抉择统一采用与底部对话卷同源的**水平羽化水墨横卷对白条（`.dialogue-ink-ribbon`）**，单行居中排布「菱印 + 主句 · 简注」。
   - 交锋反馈由**双方气势/架势条旁轻飘数值（`.spar-meter-delta`）+ 中景无框墨印一句**承接。

## 2. 接口与数据契约（契约）

- `getSettlementPresence(worldState, rosterState, nodeId, excludeCharId?)`：过滤掉玩家自身 `excludeCharId` 与敌对阵营人员，确保主角永不作为 NPC 出现在 `byBuilding` 或 `people` 中。
- `assets/city/bg_song_city_panorama.jpg` 与 6 栋透明背景 `assets/city/bldg_*.png` 实盘落盘并映射至所有 15 节点建筑与故里自宅/客舍。

## 3. 硬性不变量（不变量）

1. **主角永不偶遇自己**：`getSettlementPresence(..., gameState.playerId)` 返回的 `people` 与 `byBuilding` 严禁包含 `gameState.playerId`。
2. **实体建筑点击即入堂**：城内主视野以全幅全景 + 独立 `<img>` 实体建筑呈现，零后台管理表单卡片、零底栏遮挡按钮。
3. **全游同一套雅宋素绢天青语言**：抉择条采用水平羽化素笺宣纸横签、村巷去浮空光圈、交锋采用无框墨印，零 `<svg>`、零中文伪斜体。

## 4. 异常与边界场景（边界）

- `1280×720` 与 `860×720` 下城内全景、3–6 栋实体建筑、右上军令签与 `.stage-dock` 严格分层零遮挡、零横向溢出。

## 5. 可执行验收标准（验收）

- [x] `AC-133-01`: 城内鸟瞰全景与 6 栋北宋 2.5D 实体建筑实盘就位，`getSettlementPresence` 彻底过滤玩家自身与敌国阵营将领，并修复周同/李师师人设穿帮。
- [x] `AC-133-02`: 正式城内重构为网页版三国志式全幅北宋实体建筑全景（点建筑实体推门入室内舞台、2.5D 画家算法层序零遮挡、零重复流转时辰、零底栏遮挡）。
- [x] `AC-133-03`: 对话抉择统一为水平羽化水墨横卷对白条、村巷去浮空光圈与城内统一、交锋采用条旁飘字+无框墨印，零 `<svg>`、零伪斜体。
- [x] `AC-133-04`: `http://127.0.0.1:5179/` 实机 `1280×720` 与 `860×720` 验收抉择笺、村巷实体建筑、无框交锋反馈与相州实体建筑城内全景零报错零遮挡，并高分截屏复核。
