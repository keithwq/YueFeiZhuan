# 多进程并行轨道看板（specs/WORKSTREAMS_BOARD.md）

> 由 **光荣游戏总监（Director）** 独占维护。任何并行 Worker 会话启动前必须确认自己所属轨道处于 `Approved` 且无文件锁冲突（运行 `node ./scripts/sdd_cli.mjs tracks`）。

## 中央总线文件锁（仅 Director 可改）

- **Owner**: `Director Session`
- **Locked Paths**: `AGENTS.md`, `specs/README.md`, `specs/WORKSTREAMS_BOARD.md`, `specs/DIRECTOR_*.md`, `index.html`, `src/ui/app_main.js`, `src/ui/styles.css`, `src/ui/sandbox_map_canvas.js`, `src/ui/tactical_board_16x12.js`, `scripts/verify_full_suite.mjs`, `scripts/sdd_cli.mjs`

## 并行开发轨道状态板

| 轨道 | Spec | 责任会话 | 锁状态 | 专属 `Code Targets` | 独立测试脚本 | Gate 进度 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Track A | [SPEC-004](./SPEC-004-grand-strategy-domestic-and-save.md) | Worker A + Director | `Closed (Implemented)` | `src/engine/grand_strategy.js`, `src/data/historical_events.js`, `src/engine/save_store.js` | `scripts/tests/spec_004.test.mjs` | G1 ✅ / G2 ✅ / G3 ✅ / G4 ✅ / G5 ✅ |
| Track B | [SPEC-005](./SPEC-005-koei-visual-layout-and-vfx.md) | Worker B + Director | `Closed (Implemented)` | `src/ui/map_label_layout.js`, `src/ui/tactical_vfx_renderer.js` | `scripts/tests/spec_005.test.mjs` | G1 ✅ / G2 ✅ / G3 ✅ / G4 ✅ / G5 ✅ |
| Track C | [SPEC-006](./SPEC-006-officer-bonds-and-song-audio.md) | Worker C + Director | `Closed (Implemented)` | `src/data/officer_bonds_and_tactics.js`, `src/ui/song_audio_synth.js` | `scripts/tests/spec_006.test.mjs` | G1 ✅ / G2 ✅ / G3 ✅ / G4 ✅ / G5 ✅ |

## 已合入基线（Implemented）

- `SPEC-001`（2.5D 斜视大沙盘与无缝大小地图镜头）— 4/4 AC 100% 通过
- `SPEC-002`（16×12 奇偶错行正六角涂色与四重平衡兵站引擎）— 7/7 AC 100% 通过
- `SPEC-003`（史实数据层、八大兵种与宋画工笔 SVG 立绘）— 2/2 AC 100% 通过
- `SPEC-004`（大战略回合演进、内政百业、历史事件与 `<500 KB` 存档协议）— 5/5 AC 100% 通过
- `SPEC-005`（光荣级大地图浮标避让、LOD 排版与战术特效增强）— 3/3 AC 100% 通过
- `SPEC-006`（宋金名将羁绊、战法演义与雅乐战鼓合成音效）— 4/4 AC 100% 通过

## 独立美术资产生产轨道（Art Production Track）

| 轨道 | 规范文档 | 责任会话 | 锁状态 | 独占资产路径 | 生产工具 | 当前阶段 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Art Track | [ART_BIBLE_AND_ASSET_PIPELINE.md](./ART_BIBLE_AND_ASSET_PIPELINE.md) | 独立美术会话（待启动） | `Isolated (Assets Only)` | `assets/_raw_flow/**`, `assets/portraits/**`, `assets/events/**`, `assets/scenes/**`, `assets/cards/**`, `assets/ui/**`, `assets/art_manifest.json` | 优先消耗 `https://flow.google.com`（Ultra 20x 免费额度） | Stage 1 & Wave 1 待启动（严禁修改 `src/` / `index.html` / `scripts/`） |
