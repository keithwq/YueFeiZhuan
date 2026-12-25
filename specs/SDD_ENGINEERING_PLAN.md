# 《岳飞传：千里江山 × 三国志14》Spec 驱动开发（SDD）工程方案

本方案定义本仓库从需求提出、契约评审、测试先行、最小实现到自动化验收关单的完整工程体系，确保零外部依赖、高可追溯、无契约漂移。

## 1. 工程拓扑与工件职责

| 工件路径 | 角色定位 | 维护规则 |
| :--- | :--- | :--- |
| [AGENTS.md](../AGENTS.md) | 仓库级强制执行宪法 | 定义四步闭环、命令行门禁与不可破坏不变量 |
| [specs/README.md](./README.md) | 规范总索引与状态注册表 | 与各 `SPEC-*.md` 的 `Status` 必须 100% 同步 |
| [specs/SDD_ENGINEERING_PLAN.md](./SDD_ENGINEERING_PLAN.md) | 本工程方案总纲 | 定义状态机、五道门禁、追溯与回归策略 |
| [specs/templates/SPEC_TEMPLATE.md](./templates/SPEC_TEMPLATE.md) | 标准 Spec 编写模板 | `sdd_cli.mjs new` 自动以此模板创建新草案 |
| [specs/adr/README.md](./adr/README.md) | 架构决策记录（ADR）索引 | 记录跨模块技术选型、取舍与不可逆约束 |
| `specs/SPEC-XXX-*.md` | 单一事实来源（SSOT） | 每份 Spec 声明 `Code Targets` 与编号 `AC-XXX-NN` |
| [scripts/sdd_cli.mjs](../scripts/sdd_cli.mjs) | 零依赖 SDD 治理 CLI | 提供 `status` / `lint` / `new` / `impact` 自动化检查 |
| [scripts/verify_full_suite.mjs](../scripts/verify_full_suite.mjs) | 可执行验收门禁 | 将全部 `Implemented` Spec 的 `AC-XXX-NN` 运行时核验至 100% |

## 2. Spec 生命周期状态机

```mermaid
stateDiagram-v2
    [*] --> Draft: sdd_cli.mjs new
    Draft --> Approved: 评审通过（用户确认）
    Approved --> InProgress: 开始编写验收断言
    InProgress --> Implemented: 全部 AC 通过 & lint 零错误
    Implemented --> Approved: 需求变更/扩展新 AC
    Implemented --> Deprecated: 被新 Spec 正式替代
    Draft --> Deprecated: 方案废弃
```

- 状态值统一使用精确字符串：`` `Draft` ``、`` `Approved` ``、`` `In Progress` ``、`` `Implemented` ``、`` `Deprecated` ``。
- **硬性禁令**：处于 `Draft` 状态的 Spec 不得修改生产代码，也不得出现已勾选的 `- [x] \`AC-...\`` 条目；处于 `Implemented` 状态的 Spec 不得存在未勾选的 `- [ ] \`AC-...\`` 条目。

## 3. 五道强制交付门禁（5-Gate Delivery Pipeline）

1. **Gate 1 — 规范起草（Spec Authoring）**
   - 运行 `node ./scripts/sdd_cli.mjs new <NNN> <slug> "<标题>"` 生成 `specs/SPEC-<NNN>-<slug>.md`（初始 `Draft`）。
   - 补齐范围、接口与数据契约、硬性不变量、异常与边界场景，并为每条验收标准分配唯一编号 `AC-<NNN>-01`、`AC-<NNN>-02`...
   - 在 `specs/README.md` 索引表中登记对应条目。
2. **Gate 2 — 评审批准锁（Approval Lock）**
   - 涉及核心玩法、存档 Schema、公共接口或跨模块架构变更的 `Draft` Spec，必须经用户显式确认后将 `Status` 改为 `Approved`（并同步 `specs/README.md`）。
   - 如涉及跨模块设计取舍，同步新增 `specs/adr/ADR-XXX-*.md`。
3. **Gate 3 — 测试先行追溯（Test-First Traceability）**
   - 将状态推进至 `In Progress`，先把该 Spec 的全部 `AC-XXX-NN` 编写进 `scripts/verify_full_suite.mjs` 的断言中，并通过 `pass(label, detail, ['AC-XXX-NN'])` 绑定运行时追踪 ID。
4. **Gate 4 — 最小范围实现（Minimal Scoped Implementation）**
   - 修改任意文件前，先运行 `node ./scripts/sdd_cli.mjs impact <file...>` 确认受影响的 Spec 与 `AC-*` 不变量。
   - 仅修改当前 Spec `Code Targets` 明确授权的文件，禁止顺带重构无关模块或破坏既有契约锁。
5. **Gate 5 — 自动化核验与关单（Automated Verification & Close）**
   - 运行 `node ./scripts/sdd_cli.mjs lint` 与 `node ./scripts/verify_full_suite.mjs`，确认：
     - 治理校验零错误（`README.md` 状态零漂移、`Code Targets` 文件全存在、静态 AC 引用全覆盖）；
     - 全部 `Implemented` Spec 的 `AC-XXX-NN` 运行时覆盖率 **100%**；
     - 涉及 UI/交互变动时，完成 `127.0.0.1:5179` 浏览器实机核验（零报错、零破图）。
   - 将对应 Spec 勾选为 `[x]`、状态更新为 `Implemented`，同步更新 `specs/README.md`。

## 4. 变更影响分析与回归策略

- **改动前查影响**：
  ```powershell
  node ./scripts/sdd_cli.mjs impact src/engine/tactical_battle_16x12.js
  ```
  自动列出所有以该文件为 `Code Targets` 的 Spec 及全部相关 `AC-*` 验收项。
- **改动后全量门禁**：无论改动多小，必须运行 `node ./scripts/verify_full_suite.mjs`，确保 `Suite 0`（SDD 治理）至 `Suite 4`（无头 Chrome 端到端）全绿且 `AC` 运行时覆盖率维持 `100%`。
- **增量契约演进**：若需修改已 `Implemented` 的模块契约，先在对应 Spec 中新增 `AC-XXX-NN`（或新建新编号 Spec）并将状态回退至 `Approved`，再按五道门禁推进。

## 5. 治理工具常用命令速查

```powershell
# 查看全部 Spec 状态与 AC 覆盖率总览
node ./scripts/sdd_cli.mjs status

# 执行规范库静态治理 lint（零漂移、文件存在、AC 追溯闭环）
node ./scripts/sdd_cli.mjs lint

# 从模板新建 Draft Spec
node ./scripts/sdd_cli.mjs new 005 map-label-layout "大地图热点浮标避让与铭牌排版优化"

# 查询修改某个源码文件会影响哪些 Spec 与 AC
node ./scripts/sdd_cli.mjs impact src/ui/sandbox_map_canvas.js

# 运行全量回归 + AC 运行时覆盖率门禁
node ./scripts/verify_full_suite.mjs
```

## 6. 当前 Spec 队列与后续演进路线

| 阶段 | Spec 编号 | 主题 | 当前状态 | 准入条件 |
| :--- | :--- | :--- | :--- | :--- |
| 基线已交付 | `SPEC-001` | 2.5D 斜视大沙盘与无缝大小地图镜头 | `Implemented` | 4/4 AC 100% 通过 |
| 基线已交付 | `SPEC-002` | 16×12 奇偶错行正六角涂色与四重平衡兵站引擎 | `Implemented` | 7/7 AC 100% 通过 |
| 基线已交付 | `SPEC-003` | 史实数据层、八大兵种与宋画工笔 SVG 立绘 | `Implemented` | 2/2 AC 100% 通过 |
| 下一阶段草案 | `SPEC-004` | 大战略回合演进、内政百业、历史事件与 `<500 KB` 存档协议 | `Draft` | 待用户评审批准转 `Approved` |
| 候选体验优化 | `SPEC-005`（待建） | 大地图热点浮标避让与第 6 行关塞标签间距优化 | 待创建 | 需先运行 `sdd_cli.mjs new 005 ...` |
