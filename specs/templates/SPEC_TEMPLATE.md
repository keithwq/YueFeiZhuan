# SPEC-XXX: <简明中文标题>

- **Spec ID**: `SPEC-XXX`
- **Status**: `Draft`
- **Owner / Updated**: `<YYYY-MM-DD>`
- **Depends On**: `none`（或 `SPEC-001, SPEC-002`）
- **Code Targets**: `<path/to/file1.js>`, `<path/to/file2.js>`

## 1. 范围与目标（Scope）

简明说明本规范要解决的问题、包含范围及明确不包含（Out of Scope）的内容。

## 2. 接口与数据契约（契约）

列出所有新增/修改的模块导出签名、数据结构字段、DOM 容器或事件载荷契约。

## 3. 硬性不变量（不变量）

列出在任何情况下都不得被破坏的规则或约束（数值范围、性能/体积上限、向后兼容性红线）。

## 4. 异常与边界场景（边界）

说明非法输入、极端数值、资源缺失或状态冲突时的确定性行为。

## 5. 可执行验收标准（验收）

每条验收标准必须分配唯一编号 `AC-XXX-NN`，并在 `scripts/verify_full_suite.mjs` 中以同名 ID 绑定断言。

- [ ] `AC-XXX-01`: <可客观判定的验收断言 1>
- [ ] `AC-XXX-02`: <可客观判定的验收断言 2>
