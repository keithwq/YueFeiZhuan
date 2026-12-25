# 《岳飞传：千里江山 × 三国志14》Spec 驱动开发规范（AGENTS.md）

本仓库采用严格的 **Spec-Driven Development（SDD，规范驱动开发）** 工程体系推进所有后续迭代。完整方案见 [specs/SDD_ENGINEERING_PLAN.md](./specs/SDD_ENGINEERING_PLAN.md)，规范索引见 [specs/README.md](./specs/README.md)。

## 1. 五道强制开发门禁

1. **Gate 1 — 先写 Spec（Spec First）**
   - 运行 `node ./scripts/sdd_cli.mjs new <NNN> <slug> "<标题>"` 在 `specs/` 下生成 `SPEC-<NNN>-<slug>.md`（初始 `Draft`），并在 `specs/README.md` 登记。
   - 明确 Scope、接口与数据契约、硬性不变量、边界场景及唯一编号的 `AC-<NNN>-NN` 验收标准。
2. **Gate 2 — 评审批准锁（Approval Lock）**
   - 涉及核心玩法、存档 Schema 或公共接口变更的 `Draft` Spec 必须经用户确认转为 `Approved` 后再进入开发。
   - `Draft` Spec 严禁修改生产代码或提前勾选 `AC-*`。
3. **Gate 3 — 先写验收断言（Test First）**
   - 将状态改为 `In Progress`，将全部 `AC-<NNN>-NN` 写入 `scripts/verify_full_suite.mjs` 并通过 `pass(label, detail, ['AC-<NNN>-NN'])` 绑定运行时追踪。
4. **Gate 4 — 最小化实现（Implement）**
   - 改代码前先运行 `node ./scripts/sdd_cli.mjs impact <file...>` 检查受影响的 Spec 与 `AC-*`。
   - 仅编写满足当前 Spec `Code Targets` 契约所需的最小改动，严禁擅自修改未授权接口或资产。
5. **Gate 5 — 全量核验并关单（Verify & Close）**
   - 运行 `node ./scripts/sdd_cli.mjs lint` 与 `node ./scripts/verify_full_suite.mjs`，确保 **100% PASS** 且全部 `Implemented` Spec 的 `AC-*` 运行时覆盖率 **100%**；涉及界面与交互变动时，核验 `127.0.0.1:5179` 浏览器实机无报错、无破图。
   - 核验通过后将对应 Spec 的 `AC-*` 勾选为 `[x]`、`Status` 更新为 `Implemented`，并同步更新 `specs/README.md`。

## 2. 不可破坏的架构不变量（详见 [ADR-001](./specs/adr/ADR-001-zero-dep-esm-and-contract-lock.md)）

- **战术视图契约锁**：不得破坏 `src/ui/tactical_board_16x12.js` 的既有 `import` 签名、8 类 `dispatchPlayerAction` 载荷及 `#tactical-modal` / `#tactical-grid-16x12` / `#tactical-sidebar` DOM 结构。
- **地理坐标零误差对齐**：`src/data/world_geography.js` 中 254 座城池必须维持 `2400×2000` 世界坐标系与 `assets/map/san11_shanhe_relief_hd.jpg` 零像素误差对齐。
- **四重平衡兵站红线**：严禁因断粮对单位写入 `disordered` 或 `immobilizedTurns` 强制罚站；保留玩家 100% 走位、转向与攻击控制权。
- **零外部依赖静态服务**：`scripts/serve_web_sandbox.mjs`、`scripts/sdd_cli.mjs` 与前端原生 ESM 代码保持零 npm 运行时依赖，直接可在浏览器与 Node.js 下运行。
- **历史规范留痕**：根目录 `EMPTY_DIR_BOOTSTRAP_SPEC.md` 与 `ANTIGRAVITY_HANDOFF_SPEC.md` 作为冷启动原始基线归档保留，日常迭代以 `specs/SPEC-*.md` 为单一事实来源（Single Source of Truth）。
