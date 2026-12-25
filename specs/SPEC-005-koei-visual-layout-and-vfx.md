# SPEC-005: 光荣级大地图浮标避让、LOD 排版与战术特效增强

- **Spec ID**: `SPEC-005`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-001, SPEC-002`
- **Code Targets**: `src/ui/map_label_layout.js`, `src/ui/tactical_vfx_renderer.js`, `scripts/tests/spec_005.test.mjs`

## 1. 范围与目标（Scope）

以光荣《三国志 11 / 14》沙盘可读性为标准，消除当前实机核验中发现的“大地图交战热点浮标/军阵铭牌与邻近城名叠压”以及“第 6 行关塞耐久标签贴合”问题，并将战术特效升级为独立可复用的纯模块（`tactical_vfx_renderer.js`），在不破坏 `tactical_board_16x12.js` 契约锁的前提下提升打击感与千里江山墨彩氛围。

> **说明**：本 Spec 已完成合入、自动化回归与实机浏览器验收（`Implemented`）。

## 2. 接口与数据契约（契约）

- **`src/ui/map_label_layout.js`（纯函数布局避让引擎，可在 Node.js 无 DOM 环境下单测）**：
  - `resolveScreenLabelLayout(items, { viewportW, viewportH, padding = 4 })` -> 输入 `{ id, anchorX, anchorY, width, height, priority, preferredOffsetY }` 数组，输出无重叠或最小代价偏移后的 `{ id, x, y, visible, offsetY, leaderLine }[]`；高优先级顺序：**挂起合战信标 > 交战热点 > 首都/都会 > 军阵 > 战略地标（`STRATEGIC_LANDMARKS`：关隘/漕港/水寨/粮仓，支撑后续太阁式据点交互） > 普通州城**。
  - `computeCityLabelLod(city, scale, isSelected)` -> 返回 `'full' | 'compact' | 'hidden'`，保证缩小时清爽、放大时详尽。
- **`src/ui/tactical_vfx_renderer.js`（独立战术演出控制器，兼容 `tactical_board_16x12.js` 的 `vfxCtrl` 接口）**：
  - 实现并导出 `TacticalVfxRenderer` 类，完整兼容 `spawnFloatingText`、`spawnTacticalMeleeSlash`、`spawnTacticalArrowVolley`、`spawnTacticalFireOilRipple`、`spawnTacticalPilipaoIceFracture`。
  - 除文字提示外，上述特效方法必须生成对应的视觉演出层节点或结构化演出描述符（刀光弧/箭矢飞行轨迹/烈焰扩散波纹/冰面裂纹碎片），严禁退化为纯文字飘字。
  - 提供 `computeFortTagOffsetY(row, col, hasUnit)` 建议值（第 6 行关塞标签避开底部坐标）。

## 3. 硬性不变量（不变量）

- **不破坏既有契约**：`tactical_board_16x12.js` 的全部 `import`、8 类 `dispatchPlayerAction` 载荷与 DOM 嵌套结构保持原样。
- **纯算法无外部依赖**：`map_label_layout.js` 不得依赖 DOM/Canvas/npm 包，确保在 Node.js 单元测试中可确定性执行。
- **性能预算**：254 座城池 + 5 支军阵 + 8 处战略地标 + 4 个热点浮标（271+ 项）的单帧避让计算耗时 `< 4ms`。

## 4. 异常与边界场景（边界）

- 多个热点极近重叠（如 `huanghe_frozen` 与 `kaifeng_siege`、`huangtiandang_river` 与镇江/建康及邻近 `STRATEGIC_LANDMARKS`）时，高优先级信标必须保持完全可见且返回 `leaderLine` 指向原锚点。
- 输入空数组或极端缩放值（`scale <= 0`）不得抛异常或产生 `NaN`。

## 5. 可执行验收标准（验收）

- [x] `AC-005-01`: `resolveScreenLabelLayout` 对 `huanghe_frozen` / `kaifeng_siege` / 临近城名与 `STRATEGIC_LANDMARKS` 簇计算后，高优先级信标之间两两 AABB 零重叠、返回有效 `leaderLine` 且坐标无 `NaN`。
- [x] `AC-005-02`: `computeCityLabelLod` 按 `scale` 与城池等级返回确定性 LOD 结果，且 271+ 项（254 城 + 5 军阵 + 8 地标 + 4 热点）单次布局计算耗时 `< 4ms`。
- [x] `AC-005-03`: `TacticalVfxRenderer` 完整实现 `tactical_board_16x12.js` 调用的 5 个 VFX 方法签名，在无 DOM 桩环境中安全返回非纯文字的结构化特效/图层演出描述且无异常。
