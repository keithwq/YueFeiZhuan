# SPEC-003: 史实数据层、八大兵种与宋画工笔 SVG 立绘

- **Spec ID**: `SPEC-003`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `none`
- **Code Targets**: `src/data/seed_officers_2030.js`, `src/data/personages_combat.js`, `src/data/economy_logistics.js`, `src/ui/song_portrait_and_relic_svg.js`

## 1. 范围与目标（Scope）

定义从 `seed_data/cities_254_wgs84.json` 与 `seed_data/yuefei_verified_officers_2030.json` 衍生的纯 ESM 数据模块契约，以及面向阵型横牌、侧栏与战法特写的宋画工笔 SVG 半身立绘生成器契约。

## 2. 接口与数据契约（契约）

- **`src/data/personages_combat.js`**：
  - `TROOP_TYPES_16X12`：必须精确包含 8 大兵种键（`buren_heavy_infantry`, `mazha_shock_infantry`, `shenbi_crossbowmen`, `beiwei_heavy_cavalry`, `jurchen_tiefutu_cavalry`, `xixia_tieyaozi_cavalry`, `steppe_light_cavalry`, `paddle_wheel_navy`），与 `assets/map/san11_tactical_sprites_hd.json` 键名对齐。
  - `PASS_FORTIFICATION_SLOTS`：精确导出 5 槽关塞工事（`yangma_fortress`, `shenbi_crossbow_tower`, `fierce_fire_oil_trap`, `military_music_terrace`, `caltrop_abatis`）。
  - `CORE_HERO_OFFICERS` / `ALL_PERSONAGES` / `PERSONAGES_BY_ID` / `getPersonageById(idOrObj)` / `getPersonageByName(name)`：合并核心名将（岳飞、岳云、韩世忠、梁红玉、吴玠、吴璘、杨再兴、高宠、宗泽、完颜宗弼、完颜娄室等）与 `VERIFIED_OFFICERS_2030` 全量 2,030 条史实记录（去重后 `>= 2,030` 人，当前 `2,049` 人）。
- **`src/data/economy_logistics.js`**：
  - 导出 `SAN14_SUPPLY_RULES`、`SCENARIO_STARTING_ROSTERS`（四大剧本开局双方编组）与 `computeWorldLogisticsOverview(cities, activeSession)`。
- **`src/ui/song_portrait_and_relic_svg.js`**：
  - `resolvePersonagePortraitSpec(personageRef, { state, forceCombatAttire })` -> 必须返回非空 `personageId`, `name`, `gender`, `faction`, `cultureLabel`, `attireLabel`, `ageLabel`。
  - `generatePersonagePortraitSvg(personageRef, { state, forceCombatAttire, size, showSeal })` -> 返回完整自包含 `<svg ...>...</svg>` 字符串，同时兼容 string ID 与内联 `{ id, name, stats }` 对象。

## 3. 硬性不变量（不变量）

- 数据模块必须为纯 ESM（无 `import ... assert { type: 'json' }`），以便在 Node.js 与主流浏览器中无需构建器直载。
- 立绘 SVG 必须按阵营（大宋 / 女真金军 / 西夏 / 伪齐 / 塞北）、性别（男将 / 女将如梁红玉、李清照）、职类（战甲 / 幞头文官）及年龄段（少年 / 壮年 / 中坚 / 宿将）稳定哈希生成，重复调用同人物结果一致且不依赖外链图片。

## 4. 异常与边界场景（边界）

- 未知人物 ID 或仅含 `{ id, name }` 的内联对象必须平滑回退至默认宋军兜鍪立绘，不得抛异常或返回空字符串。

## 5. 可执行验收标准（验收）

- [x] `AC-003-01`: 10 大核心名将、`>= 2,030` 总史实人物、8 大兵种 `TROOP_TYPES_16X12` 与 5 槽 `PASS_FORTIFICATION_SLOTS` 全部完整导出。
- [x] `AC-003-02`: `resolvePersonagePortraitSpec` 与 `generatePersonagePortraitSvg` 对核心名将 ID 与内联对象均稳定直出完整 `<svg>...</svg>`。
