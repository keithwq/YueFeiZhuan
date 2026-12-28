# 《岳飞传：千里江山》新会话执行启动口令（`SPEC-151` 汝窑素绢 · 雅宋画卷全游美学重铸）

## 直接复制粘贴的开局口令

```text
接手工作区 d:\games\岳飞传（本地预览服务 http://127.0.0.1:5179，Windows PowerShell 5.1 环境：禁用 `&&` 与 `||`，使用 `;` 并检查 `$LASTEXITCODE`）。

【背景与当前授权】
1. 依据 ADR-006，全游统一采用「汝窑素绢 · 雅宋画卷（融合青绿点染）」为唯一视觉设计语言，并由 `SPEC-151` 定义全游宋风材质、原件与验收门禁。
2. 先完整阅读以下最高单一事实来源与本次执行规范（严禁未读先写）：
   - AGENTS.md
   - specs/MASTER_DESIGN_CHARTER.md
   - specs/ART_BIBLE_AND_ASSET_PIPELINE.md
   - specs/adr/ADR-006-ru-celadon-song-silk-aesthetics.md
   - specs/SPEC-151-ru-celadon-song-silk-ui-system.md
   - specs/WORKSTREAMS_BOARD.md
3. 我在此正式批准 `SPEC-151` 通过 Gate 2（由 `Draft` 转为 `Approved` -> `In Progress`），请严格按 5-Gate SDD 流程端到端执行直至 Gate 5 实机强刷验收关单（`Implemented`）。严禁打单点换色补丁，必须从材质、留白、去暗角、宋裱细线与画布题签/星盘整体重塑。

【SPEC-151 端到端必达硬指标】
1. Gate 3 先写反假接线测试：
   - 将 `SPEC-151` 状态更新为 `In Progress`（同步更新 `specs/README.md` 与 `specs/WORKSTREAMS_BOARD.md`）；
   - 新建 `scripts/tests/spec_151.test.mjs` 并在 `scripts/verify_full_suite.mjs` 注册绑定 `AC-151-01..06`（清理旧 `spec_137.test.mjs` 对浅色熟绢的过时禁用断言）。
2. 全游样式与画布重塑：
   - 重写 `src/ui/song_scroll_theme.css`、`src/ui/taikou_loop_theme.css`、`src/ui/song_ui_kit.js`：贯彻熟绢暖宣（`#F3ECE0`/`#E9DFCC` + 绢纹）、汝窑天青（`#4D706A`/`#395853`）、松烟墨（`#2A231C`/`#635749`）、1px 淡赭墨宋裱细双线与朱砂篆印（`#A63226`），清退常驻容器黑褐暗底与浓重四角暗角；
   - 重铸 `src/ui/world_scroll_canvas.js` 城池题签为仿古熟绢八角折角题签与松烟墨宋刻楷字；
   - 重铸 `src/ui/song_radar_chart.js` 八方玉盘为汝窑青瓷玉底 + 石青/朱砂修为能力面；
   - 保留子夜戏与 1v1 压箱奥义切镜片刻沉墨戏剧反差，退出零残留。
3. Gate 5 强刷逐屏目视验收：
   - 确保 `node ./scripts/sdd_cli.mjs lint` 0 errors 与 `node ./scripts/verify_full_suite.mjs` 100% PASS；
   - 强制硬刷新 `http://127.0.0.1:5179/`，于 `1280×720` 与 `860×720` 双视口逐屏截屏并目视复核标题、立志谱、序章四通道、汤阴城镇、大地图题签与画笺、城内全景与室内、经折书匣与青瓷八方玉盘、1v1 对决与 12×8 战棋、各类弹窗，全部清雅通透、零报错、零压盖后关单。
```
