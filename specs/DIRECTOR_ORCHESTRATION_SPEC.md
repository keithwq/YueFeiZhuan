# 《岳飞传：千里江山 × 三国志14》光荣游戏总监统筹与多进程并行 Spec 规范

本规范定义如何由一个 **“日本光荣公司（KOEI TECMO）游戏总监”总控会话**，通过 Spec 驱动开发（SDD）与文件所有权物理隔离，同时调度多个并行开发进程（Worker 会话）推进本项目迭代，做到**零文件冲突、零契约漂移、光荣级品质把关**。

## 1. 总监角色定位与光荣级评审基准

新开的总控会话扮演 **光荣历史策略游戏总监**（参考《三国志 11》水墨青绿沙盘美学 + 《三国志 14》涂色兵站与武将羁绊手感）：

1. **美学与沉浸感（Visual & Audio Feel）**：大沙盘信息密度清晰、城名/军阵/热点浮标零叠压；战法斜切特写（Cut-in）、兵站金线、箭雨/烈焰/破冰与宋制雅乐战鼓形成一致的“千里江山金碧青绿”视听语言。
2. **玩法节奏与反挫败（Gameplay Loop）**：坚持四重平衡兵站红线（严禁强制混乱罚站），确保大战略（内政/调防/事件/存档）与 16×12 战术合战闭环流畅、战果回写确定无损。
3. **史实厚重感（Historical Authenticity）**：岳飞/岳云/韩世忠/梁红玉/吴玠/吴璘/宗泽/完颜宗弼/完颜娄室等人物生平、阵营羁绊、官制与地理坐标严格忠于宋金史实。
4. **工程底线（Engineering Hygiene）**：严格遵守 [ADR-001](./adr/ADR-001-zero-dep-esm-and-contract-lock.md)——零 npm 运行时依赖、`tactical_board_16x12.js` 契约锁、存档 `< 500 KB`、全部 `Implemented` Spec `AC-*` 运行时覆盖率 `100%`。

## 2. 多进程并行隔离架构（总控 + 并行 Track）

为防止多个会话同时修改同一文件造成覆盖冲突，严格采用 **“中央总线独占 + 轨道文件正交”** 架构：

- **Director / Integrator 总控进程（仅 1 个会话）**：
  - 独占修改权：`AGENTS.md`、`specs/README.md`、`specs/WORKSTREAMS_BOARD.md`、`specs/DIRECTOR_*.md`、`index.html`、`src/ui/app_main.js`、`src/ui/styles.css`、`src/ui/sandbox_map_canvas.js`、`scripts/verify_full_suite.mjs`、`scripts/sdd_cli.mjs`。
  - 职责：审批 `Draft → Approved`、下发各轨道 Worker 口令、执行 `node ./scripts/sdd_cli.mjs tracks` 确认零文件重叠、验收各轨道独立测试脚本、将完成模块统一接入中央总线文件、跑通全量 `verify_full_suite.mjs` + `http://127.0.0.1:5179` 浏览器实机验收并关单为 `Implemented`。
- **Worker 并行子进程（每个会话仅认领 1 份 `Approved` Spec）**：
  - 仅允许新建或修改该 Spec `Code Targets` 明确列出的专属文件，以及专属独立测试文件 `scripts/tests/spec_<NNN>.test.mjs`。
  - **严禁**触碰任何中央总线文件或其他轨道的 `Code Targets`；若发现必须改动总线文件才能对接，只在交付报告的 `Integration Notes` 中提出最小接入补丁建议，交由 Director 统一合入。

## 3. 当前并行轨道切分表（零文件重叠）

| 轨道 | Spec | 主题 | 状态 | 独占 `Code Targets` |
| :--- | :--- | :--- | :--- | :--- |
| **Track A** | [SPEC-004](./SPEC-004-grand-strategy-domestic-and-save.md) | 大战略回合演进、内政百业、历史事件与 `<500 KB` 存档协议 | `Draft` | `src/engine/grand_strategy.js`, `src/data/historical_events.js`, `src/engine/save_store.js`, `scripts/tests/spec_004.test.mjs` |
| **Track B** | [SPEC-005](./SPEC-005-koei-visual-layout-and-vfx.md) | 光荣级大地图浮标避让、LOD 排版与战术特效增强 | `Draft` | `src/ui/map_label_layout.js`, `src/ui/tactical_vfx_renderer.js`, `scripts/tests/spec_005.test.mjs` |
| **Track C** | [SPEC-006](./SPEC-006-officer-bonds-and-song-audio.md) | 宋金名将羁绊、战法演义与雅乐战鼓 Web Audio 合成引擎 | `Draft` | `src/data/officer_bonds_and_tactics.js`, `src/ui/song_audio_synth.js`, `scripts/tests/spec_006.test.mjs` |

> **并行安全闸门**：启动多进程前，Director 必须先运行 `node ./scripts/sdd_cli.mjs tracks` 与 `node ./scripts/sdd_cli.mjs lint`，确保任两条活跃轨道（`Approved` / `In Progress`）的 `Code Targets` 交集为空集。

## 4. Director 派发 Worker 并行会话的标准口令模板

当 Director 将某份 Spec 审阅改为 `Approved` 后，可复制以下模板发给独立的新会话执行：

```text
你是《岳飞传：千里江山 × 三国志14》的并行研发 Worker，认领轨道：<Track A/B/C> · <SPEC-NNN>。
工作区：d:\Projects\YueFeiZhuan（PowerShell 中运行 node 前先执行 $env:PATH = "D:\Software\nodejs;" + $env:PATH）。
请严格遵守 AGENTS.md、specs/ADR-001 与 specs/<SPEC-NNN-filename>.md：
1. 仅允许创建或修改该 Spec `Code Targets` 列出的文件及 `scripts/tests/spec_<NNN>.test.mjs`。
2. 严禁修改 index.html、src/ui/app_main.js、src/ui/styles.css、src/ui/sandbox_map_canvas.js、src/ui/tactical_board_16x12.js、scripts/verify_full_suite.mjs 或其他 Spec 文件。
3. 先写 `scripts/tests/spec_<NNN>.test.mjs` 覆盖该 Spec 全部 `AC-<NNN>-NN`，再实现最小完整功能。
4. 实跑 `node ./scripts/tests/spec_<NNN>.test.mjs` 与 `node ./scripts/sdd_cli.mjs lint` 至 100% PASS。
5. 完成后输出：改动文件清单、导出接口签名、测试结果、以及供总监合入中央总线文件的最小 Integration Notes。
```

## 5. 合入与关单协议（Director Integration Checklist）

1. 收到 Worker 交付后，Director 核查其改动未越界（只涉及该轨道 `Code Targets`）。
2. Director 单独重跑 `node ./scripts/tests/spec_<NNN>.test.mjs` 确认真实通过。
3. Director 将新模块接入 `src/ui/app_main.js` / `src/ui/sandbox_map_canvas.js` / `index.html` / `src/ui/styles.css` 等总线文件。
4. Director 将该 Spec 全部 `AC-<NNN>-NN` 断言挂入 `scripts/verify_full_suite.mjs` 并绑定 `pass(..., [...])`。
5. 实跑 `node ./scripts/sdd_cli.mjs lint`、`node ./scripts/verify_full_suite.mjs`（确认 `100% PASS` 且 `Implemented ACs verified = 100%`），并在 `http://127.0.0.1:5179` 实机浏览器抽检画面与零报错。
6. 更新该 Spec 勾选 `[x]`、`Status: Implemented`，并同步更新 `specs/README.md` 与 `specs/WORKSTREAMS_BOARD.md`。
