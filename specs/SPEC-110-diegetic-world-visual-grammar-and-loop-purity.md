# SPEC-110: 世界内叙事重塑、视觉语义修通与正式/研发双轨净化

- **Spec ID**: `SPEC-110`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-106`, `SPEC-107`, `SPEC-108`
- **Code Targets**: `src/data/corridor_15_nodes.js`, `src/data/chronicle_characters.js`, `index.html`, `src/ui/song_scroll_theme.css`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_110.test.mjs`

## 1. 范围与目标（Scope）

从架构根因上彻底解决「表现层泄露内部 PRD/工程元语言与 AI 缝合生造词」「常驻地图滥贴解释性状态标签与括号消歧名」「等距城塞精灵枚举错配」「1126/1134 选角官职穿帮」及「研发演示按钮混入正式玩家主循环」五大系统性问题：
- **包含**：共享据点/三态枚举契约与可单测视觉语义函数 `resolveNodeVisualProfile`、大地图手绘北宋城塞与五方旌旗精灵真分化 + 三态环境视觉（繁华金穗灯晕 / 军管帅垒绿畴 / 焦土暗炭残烟）、全仓玩家可见 UI 去元语言/去 AI 生造词（严禁 `坊署`、`步入坊署`、`城中坊署`、`己盟辖区明牌`）/去冗余解释标签（Diegetic-Only & Show-Don't-Tell）、1126/1134 编年史动态官职与年号印开卷、以及 `?dev=1` 物理双轨隔离（默认纯净玩家循环，严禁作弊瞬移斩旗）。
- **不包含**：不修改 `SPEC-109` 锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`（保证多会话零文件锁冲突）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/corridor_15_nodes.js`
- 导出强约束枚举 `NODE_TYPES = { CAPITAL: 'capital', PREFECTURE: 'prefecture', BORDER_MARKET: 'border_market', STRONGHOLD_BANDIT: 'stronghold_bandit', STRATEGIC_PASS: 'strategic_pass' }`。
- 导出 `PROSPERITY_POETIC_NOTES`（供点击据点后的画笺展示典雅宋式风物白描，不用于大地图常驻贴字）。

### 2.2 `src/ui/world_scroll_canvas.js`
- 导出纯函数 `resolveNodeVisualProfile(nodeDef, stateNode, intelView)`：
  - 基于共享枚举返回 `{ spriteKey, suburbSpriteKey, bannerSpriteKey, visualTreatment: { isScorched, isProsperous, isMilitary, fogVeil }, nameplateText, showProsperitySubLabel: false }`；
  - 精准映射特化形制：`border_market → suburb_market`、`stronghold_bandit → lm_stronghold`、`strategic_pass → lm_port/lm_pass`、`military_colony → city_military`、`prosperous → city_metropolis/city_imperial`；
  - 大地图常驻宋画题签严格采用单行 2–3 字无括号纯净历史专名（`showProsperitySubLabel: false`，零括号 `（...）`、绝不拼 `·雾`、不画 `身在此` 与悬停操作说教字）。

### 2.3 `src/data/chronicle_characters.js`
- `SCENARIO_DEFS['1126_jingkang']` 与 `SCENARIO_DEFS['1134_shaoxing']` 包含 `eraSeal`（`靖康` / `绍兴`）、`bannerTitle`、`prologue`、`starterProtagonists`（1126 包含宗泽在世语境，按年代过滤）。
- 导出 `resolveCharacterForScenario(char, scenarioId)`：兼容保留 `initialPost`，支持 `scenarioOverrides` 动态返回 1126 vs 1134 当年真实官职与驻地；全部人物姓名零括号策划备注（`李娃`、`徐妙云`、`沈万`）。

### 2.4 双轨隔离（`src/ui/lacquer_cabinet_app.js` / `settlement_and_duel_views.js` / `tactical_hex_12x8_view.js`）
- 通过 `new URLSearchParams(window.location.search).get('dev') === '1'` 判定 `isDevMode`。
- 默认模式（`isDevMode === false`）：严禁渲染「演替兴衰三态」手动切换按钮、底栏预设战棋/舌战直通按钮、一键测试托孤与零门槛改身份测试按钮；`launchLoneRiderCharge` 严格校验真六角距离 `<= 1`，严禁作弊瞬移。
- 开发模式（`?dev=1`）：在独立开发者抽屉内按需提供三态演替、快捷演武/战棋、托孤自检入口，零污染正式体验。

## 3. 硬性不变量（不变量）

1. **视觉语义 100% 映射无静默回退**：15 个节点 × 3 种兴衰态经 `resolveNodeVisualProfile` 解析后，全部 `spriteKey` 必须真实存在于大地图北宋手绘城塞旌旗精灵清单 JSON 中，且 4 类特化据点与军管/繁华/焦土三态均呈现明确差异。
2. **世界内叙事零元语言与零 AI 生造词门禁（Diegetic-Only）**：`index.html` 与 `src/ui/**` 玩家可见模板中严禁出现 PRD/Spec 黑名单词（如 `两宋入世`、`2026 宋代立志传`、`黄金垂直切片`、`制度平权`、`零职业隔离墙`、`打破身死黑屏`、`彻底淘汰`、`通用底座`、`封顶`、`三层众创`、`第一层/第二层/第三层`、`零依赖`、`v1.0 存档`、`500 KB`、`JSON`、`归位肉身`、`涌现称号`、`演替兴衰三态`、`己盟辖区明牌`、`（男）`、`（女）`）、AI 缝合生造词（`坊署`、`步入坊署`、`城中坊署`）以及裸英文枚举键。
3. **编年史选角零穿帮与零备注姓名**：1126 剧本岳飞绝不得显示 1134 制置使官职，全部 40 位人物姓名与大地图常驻题签均不得包含括号备注。
4. **既有契约零退化**：与 `SPEC-109` 零文件锁冲突。

## 4. 异常与边界场景（边界）

- **移除常驻标签后的可读性兜底**：点击任意据点后，画笺以宋式风物白描与建制副题清晰交代城垣兴衰与军情；战棋点击远距敌帅发起斩旗时，给出明确步距提示引导先纵马突阵。
- **非浏览器环境导入**：`world_scroll_canvas.js` 导出纯函数 `resolveNodeVisualProfile` 在 Node.js 单元测试中零 DOM 依赖可直接执行。

## 5. 可执行验收标准（验收）

- [x] `AC-110-01`: `resolveNodeVisualProfile` 对全部 15 节点 × 3 兴衰态映射均命中真实存在的手绘城塞精灵（`border_market/stronghold_bandit/strategic_pass/military_colony/prosperous` 全部实盘分化，`scorched` 激活焦土残烟处理），且常驻题签严禁输出括号消歧、`军管屯垦` 第二行与 `·雾` 后缀。
- [x] `AC-110-02`: 自动化世界内叙事词禁扫描通过：`index.html` 与 `src/ui/**` 玩家可见文本中零 PRD/工程元语言、零 AI 生造词 `坊署`、零裸英文枚举（含兵权 Toast）、零体检式 `（男）/（女）` 与矩阵坐标 `(c,r)` 泄露。
- [x] `AC-110-03`: 1126 与 1134 开卷动态切换年号印（`靖康`/`绍兴`）与史实官职驻地（1126 岳飞为相州从七品小校而非鄂州制置使），且全表 40 位人物姓名零括号策划备注。
- [x] `AC-110-04`: 默认玩家路径与 `?dev=1` 研发调试抽屉物理双轨隔离，正式模式零手动切三态与零作弊瞬移斩旗，且回归测试与 `http://127.0.0.1:5179` 实机浏览器核验 100% 通过。
