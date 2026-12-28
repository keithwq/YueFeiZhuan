# 《岳飞传：千里江山》2026 宋代立志传 · 总制作人统筹与多进程并行 Spec 规范

本规范定义如何由 **首席游戏架构师与总制作人（Director）** 总控会话，通过严格 Spec 驱动开发（SDD）与文件所有权物理隔离，统筹多条并行研发轨道，确保**零文件冲突、零契约漂移、零旧壳污染与实机品质把关**。

> **最高设计宪法**：[MASTER_DESIGN_CHARTER.md](./MASTER_DESIGN_CHARTER.md) · [ADR-002](./adr/ADR-002-clean-slate-2026-song-taikou-overhaul.md) · [ADR-004](./adr/ADR-004-social-gravity-road-stage-and-declarative-chronicle-engine.md) · [ADR-005](./adr/ADR-005-taikou3-chapter-locked-yuefei-chronicle.md) · [ADR-006](./adr/ADR-006-ru-celadon-song-silk-aesthetics.md)。

## 1. 总制作人评审基准

1. **汝窑素绢雅宋美学与去网页化工艺（Visual & Audio Feel）**：保持 85% 干净明润的宋画长卷舞台 + 收纳式素绢天青经折书匣 UI（仿古熟绢暖宣 + 汝窑天青 + 松烟墨 + 朱砂篆印；子夜戏与奥义切镜片刻沉墨），坚持四通道视觉分离、无框羽化立绘、竖版水墨秘技札、枯笔飞白交锋动效与五声音阶宋调雅乐。
2. **太阁 3 式大河剧节奏与一屏一事（Gameplay Loop）**：坚守本传四卷锁图与群雄自由行物理分家、五阶门第重力、多重门空间纵深、活人乒乓对话（`SPEC-114`）与屏幕中央极简收获（`≤ 3` 项）。
3. **两宋史实与地道宋语（Historical Authenticity）**：人物生卒年、官制差遣、契丹/女真左衽与大宋右衽服饰考据、贯文同尺经济与无括号历史专名严守考据红线。
4. **工程底线（Engineering Hygiene）**：全栈零 npm 运行时依赖、全量 `Implemented` Spec `AC-*` 运行时覆盖率 100%、`sdd_cli.mjs lint` 0 errors、实机强刷逐屏目视验收零报错零遮挡。

## 2. 多进程并行隔离架构（中央总线独占 + 轨道文件正交）

- **Director / Integrator 总控进程（仅 1 个会话）**：
  - 独占修改权：`AGENTS.md`、`specs/README.md`、`specs/WORKSTREAMS_BOARD.md`、`specs/DIRECTOR_*.md`、`index.html`、`src/ui/lacquer_cabinet_app.js`、`src/ui/song_scroll_theme.css`、`src/ui/taikou_loop_theme.css`、`src/ui/world_scroll_canvas.js`、`scripts/verify_full_suite.mjs`、`scripts/sdd_cli.mjs`。
  - 职责：审批 `Draft → Approved`、下发各轨道 Worker 口令、执行 `node ./scripts/sdd_cli.mjs tracks` 确认零文件重叠、验收各轨道独立测试、合入总线并跑通全量验证与实机浏览器终验后关单。
- **Worker 并行子进程（每个会话仅认领 1 份 `Approved` / `In Progress` Spec）**：
  - 仅允许新建或修改该 Spec `Code Targets` 明确列出的专属文件，以及专属独立测试文件 `scripts/tests/spec_<NNN>.test.mjs`。
  - **严禁**触碰任何中央总线文件或其他活跃轨道的 `Code Targets`；若需接入总线，仅在交付报告 `Integration Notes` 中提供最小接线建议交 Director 统一合入。

## 3. 并行安全闸门

启动任何多进程并行前，Director 必须运行：

```powershell
node ./scripts/sdd_cli.mjs tracks
node ./scripts/sdd_cli.mjs lint
```

确保任意两条活跃轨道（`Approved` / `In Progress`）的 `Code Targets` 交集为空集（`overlaps = 0`）。当前轨道实时状态统一以 [WORKSTREAMS_BOARD.md](./WORKSTREAMS_BOARD.md) 为准。

## 4. 合入与关单协议（Director Integration Checklist）

1. 核查 Worker 改动未越界（仅覆盖该轨道 `Code Targets`）。
2. 运行 `node ./scripts/sdd_cli.mjs lint` 与 `node ./scripts/verify_full_suite.mjs`，确认 **100% PASS** 且 `Implemented` AC 覆盖率 **100%**。
3. 启动本地静态服务并在实机浏览器强刷逐屏目视复核每一处改动（零控制台报错、零破图、零遮挡、零裁切）。
4. 勾选该 Spec 全部 `[x] AC-*`、将 `Status` 更新为 `Implemented`，并同步刷新 [specs/README.md](./README.md) 与 [specs/WORKSTREAMS_BOARD.md](./WORKSTREAMS_BOARD.md)。
