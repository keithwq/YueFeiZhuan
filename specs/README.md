# 《岳飞传：千里江山 × 三国志14》规范索引（specs/README.md）

本目录是项目持续迭代的 **单一事实来源（Single Source of Truth）**。完整工程方案见 [SDD_ENGINEERING_PLAN.md](./SDD_ENGINEERING_PLAN.md)，多进程总监统筹规范见 [DIRECTOR_ORCHESTRATION_SPEC.md](./DIRECTOR_ORCHESTRATION_SPEC.md)，实时并行轨道看板见 [WORKSTREAMS_BOARD.md](./WORKSTREAMS_BOARD.md)，总监新会话启动口令见 [DIRECTOR_STARTUP_PROMPT.md](./DIRECTOR_STARTUP_PROMPT.md)，全局视觉圣经与 Flow 美术管线见 [ART_BIBLE_AND_ASSET_PIPELINE.md](./ART_BIBLE_AND_ASSET_PIPELINE.md)，新建模板见 [templates/SPEC_TEMPLATE.md](./templates/SPEC_TEMPLATE.md)，架构决策见 [adr/README.md](./adr/README.md)。原始冷启动交付规范归档于根目录 [EMPTY_DIR_BOOTSTRAP_SPEC.md](../EMPTY_DIR_BOOTSTRAP_SPEC.md) 与 [ANTIGRAVITY_HANDOFF_SPEC.md](../ANTIGRAVITY_HANDOFF_SPEC.md)。

## 规范注册表

| ID | 标题 | Status | 关联代码模块 | AC 范围 | 回归验证覆盖 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [SPEC-001](./SPEC-001-world-sandbox-25d.md) | 2.5D 斜视大沙盘与无缝大小地图镜头 | `Implemented` | `src/data/world_geography.js`, `src/ui/sandbox_map_canvas.js`, `src/ui/app_main.js`, `index.html`, `src/ui/styles.css` | `AC-001-01`..`AC-001-04` | Suite 1, Suite 2, Suite 4 |
| [SPEC-002](./SPEC-002-tactical-hex-supply-16x12.md) | 16×12 奇偶错行正六角涂色与四重平衡兵站引擎 | `Implemented` | `src/engine/tactical_battle_16x12.js`, `src/ui/tactical_board_16x12.js` | `AC-002-01`..`AC-002-07` | Suite 3, Suite 4 |
| [SPEC-003](./SPEC-003-historical-data-and-portraits.md) | 史实数据层、八大兵种与宋画工笔 SVG 立绘 | `Implemented` | `src/data/seed_officers_2030.js`, `src/data/personages_combat.js`, `src/data/economy_logistics.js`, `src/ui/song_portrait_and_relic_svg.js` | `AC-003-01`..`AC-003-02` | Suite 2 |
| [SPEC-004](./SPEC-004-grand-strategy-domestic-and-save.md) | 大战略回合演进、内政百业、历史事件与 `<500 KB` 存档协议 | `Implemented` | Track A：`grand_strategy.js`, `historical_events.js`, `save_store.js` | `AC-004-01`..`AC-004-05` | Suite 4, Suite 5 |
| [SPEC-005](./SPEC-005-koei-visual-layout-and-vfx.md) | 光荣级大地图浮标避让、LOD 排版与战术特效增强 | `Implemented` | Track B：`map_label_layout.js`, `tactical_vfx_renderer.js` | `AC-005-01`..`AC-005-03` | Suite 4, Suite 6 |
| [SPEC-006](./SPEC-006-officer-bonds-and-song-audio.md) | 宋金名将羁绊、战法演义与雅乐战鼓合成音效 | `Implemented` | Track C：`officer_bonds_and_tactics.js`, `song_audio_synth.js` | `AC-006-01`..`AC-006-04` | Suite 4, Suite 7 |

## 生命周期状态

- `Draft`：草案阶段，待总监/用户评审确认；**不得**提前改动生产代码或勾选 `AC-*`。
- `Approved`：契约与验收标准已确认，可派发并行 Worker 进入测试先行开发。
- `In Progress`：正在按 Spec 编写断言与最小化实现。
- `Implemented`：代码已合入、`sdd_cli.mjs lint` 零错误且 `scripts/verify_full_suite.mjs` 全部 `AC-*` 运行时 100% 通过。
- `Deprecated`：已被新 Spec 取代，仅保留审计记录。

## 治理 CLI 快捷命令

```powershell
node ./scripts/sdd_cli.mjs status
node ./scripts/sdd_cli.mjs tracks
node ./scripts/sdd_cli.mjs lint
node ./scripts/sdd_cli.mjs new 007 <slug> "<标题>"
node ./scripts/sdd_cli.mjs impact <filePath...>
```
