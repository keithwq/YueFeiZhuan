# ADR-001: 零外部依赖原生 ESM 架构、战术视图契约锁与四重平衡兵站红线

- **Status**: `Superseded by ADR-002`
- **Date**: 2026-12-25
- **Related Specs**: `SPEC-001`, `SPEC-002`, `SPEC-003`

## 背景（Context）

本项目基于离线交付包 `yuefei_empty_dir_bootstrap_pack.zip` 在全新空目录冷启动，需在无外部构建器与无 npm 运行时依赖的环境中直接可玩、可校验，并与既有成品视图 `src/ui/tactical_board_16x12.js` 及 9 份超采样高清图集保持严格兼容。

## 决策（Decision）

1. **零外部运行时依赖**：前端统一使用原生 HTML5 + CSS3 + Canvas2D + ES Modules（无 `import ... assert { type: 'json' }`），数据层由离线脚本转译为纯 ESM 导出；静态服务器与 SDD 治理/校验脚本均仅依赖 Node.js 标准库（`node:*` 与内置 `WebSocket`）。
2. **既有战术视图契约锁**：`src/ui/tactical_board_16x12.js` 的导入符号、8 类 `dispatchPlayerAction` 载荷及 `#tactical-modal` / `#tactical-grid-16x12` / `#tactical-sidebar` DOM 嵌套结构视作冻结契约，只允许由上游引擎或新 Spec 显式扩展适配。
3. **2400×2000 零误差坐标对齐**：254 座城池坐标统一维护在 `src/data/world_geography.js`，渲染层与拾取层必须互为逆投影（`wy / Math.cos(pitchRad)`）并对立牌实施反向缩放（`1 / pitchCos`）。
4. **四重平衡兵站反挫败红线**：断粮机制坚持“防 `<35%` 偷格 → `fieldRations` 满战力缓冲 → 零强制混乱仅 `-20%` 攻软乏粮 → 【因粮于敌】正向翻盘”，严禁通过剥夺玩家操作权来惩罚断粮。

## 后果（Consequences）

- **正向**：任意安装 Node v24 的环境可直接零安装启动 `127.0.0.1:5179` 并跑通含无头 Chrome CDP 在内的全量验收；后续 SDD 治理 CLI 与测试套件均可离线秒级运行。
- **约束**：新增复杂 UI 或状态层时不得引入 Vite/React/npm 运行时依赖，静态数据体量较大时（如 2,049 史实人物）在存档协议中必须采用 delta 序列化（见 `SPEC-004`）。
