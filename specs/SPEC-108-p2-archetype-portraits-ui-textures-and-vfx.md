# SPEC-108: P2 职业原型全覆盖、宋风材质贴图与战棋/大地图细部质感打磨

- **Spec ID**: `SPEC-108`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-107`
- **Code Targets**: `assets/art_manifest.json`, `src/ui/song_scroll_theme.css`, `src/ui/asset_resolver.js`, `src/ui/world_scroll_canvas.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_108.test.mjs`

## 1. 范围与目标（Scope）

完成画风圣经与设计宪章的 P2 收口打磨，令全编年史 40 位具名人物与自创/众创角色获得完整宋画厚涂原型覆盖，同时补齐无缝熟绢/木纹/宣纸宋风 UI 材质、黄天荡活画循环与大地图/战棋的细部动态质感：
- **A 级职业原型母版全补齐（新增 10 席，连同既有 `arch_medical_saint` 共 11 席，单张 `< 180 KB`）**：
  - `arch_frontier_marshal`（边帅/武将）、`arch_civil_minister`（朝廷文臣）、`arch_literary_master`（文豪/大儒）、`arch_sovereign`（君主/宗室）、`arch_merchant_tycoon`（盐铁巨贾）、`arch_greenwood_overlord`（绿林/水寨头领）、`arch_martial_grandmaster`（武林宗师）、`arch_inquisitor_spymaster`（密探/台谏）、`arch_master_artisan`（军器巨匠）、`arch_noble_scholar_lady`（宋代才女/女官，确保女性 NPC 绝不回退至男性胡须立绘）。
- **宋风 UI 无缝平铺纹理（`assets/ui/`，单张 `< 120 KB`）**：
  - `ui_silk_texture.webp`（仿古熟绢平铺底纹）、`ui_lacquer_grain.webp`（宋式细木纹点缀底纹）、`ui_card_parchment.webp`（秘技牌匣熟绢牌面肌理）。
- **活画循环视频（Level 1 Living Scroll）**：
  - `assets/events/evt_huangtiandang_loop.webm`（静音无缝 4 秒 720p VP9 活画，严格 `< 600 KB`，严守「90% 静止工笔 + 10% 极克制微动态」江雾水光微动，自动尊崇 `prefers-reduced-motion` 回退至 `evt_huangtiandang.webp`）。
- **前端细部质感打磨**：
  - `AssetResolver` 完整补通 Level 1（`evt_huangtiandang_loop.webm`）与 Level 3（基于性别、差遣与修为特征自动匹配 11 席 A 级职业原型 WebP，对无职介元数据对象仍优雅回退 Level 4 熟绢题跋篆印）；
  - `world_scroll_canvas.js` 绘制贴合地形的赭石车辙古驿道与石青水脉航道（自然毛笔浓淡收笔，严禁 `setLineDash` 几何均分虚线）、分层柔化墨云迷雾与据点悬停高亮/行脚预估提示浮签；
  - `tactical_hex_12x8_view.js` 补全四大山水活机关触发瞬时 Canvas 特效（震裂冰环、火海余烬波、战鼓金波、礌石烟尘）并精调 `1280×720` 与 `860×720` 响应式排版；
  - `song_scroll_theme.css` 与 `lacquer_cabinet_app.js` 挂载真实宋风熟绢/牌面纹理与开卷活画视频。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/asset_resolver.js`
- `indexArtManifest(manifestJson)`：除既有 `portraitsById`、`eventsById`、`scenesById` 外，索引 `eventVideosById`（`domain === 'event_living_loop'`）与 `uiTexturesById`（`domain === 'ui_texture'`）。
- `pickArchetypeIdForCharacter(character)`：依据 `character.gender`、`initialPost`/`positions`、`skills` 稳定推断最匹配的 A 级原型 ID；当入参缺少职业/修为元数据时返回 `null` 以保留 Level 4 熟绢题跋降级契约。
- `resolvePortraitAsset(character, manifestIndex)`：严格执行 ① 显式 `portraitId` → ② `hero_${id}` → ③ `pickArchetypeIdForCharacter` 对应 A 级原型 WebP → ④ 熟绢题跋篆印占位。
- `resolveEventScrollAsset(eventId, manifestIndex)`：在返回静帧 `src` 的同时附带 `videoSrc`（当清单已就位 `evt_<id>_loop.webm` 时），由前端按 `prefers-reduced-motion` 决定渲染 `<video>` 活画或静帧 `<img>`。

## 3. 硬性不变量（不变量）

1. **全量体积预算硬约束**：全部 10 席新增 A 级原型 WebP 严格 `< 180 KB`、3 席 UI 纹理严格 `< 120 KB`、`evt_huangtiandang_loop.webm` 严格 `< 600 KB`，100% 登记于 `assets/art_manifest.json`。
2. **全编年史 40 人物 100% 宋画厚涂覆盖且男女零错配**：40 位 `CHRONICLE_CHARACTERS` 经 `resolvePortraitAsset` 均命中高水准宋画 WebP（具名英雄或对应性别/职介原型），且所有女性人物绝不命中男性胡须原型。
3. **零回归与美学红线**：严禁引入 `<svg>` 小人、`setLineDash` 地图流程图虚线或外部 npm 依赖，默认主舞台占比维持 `>= 85%`。

## 4. 异常与边界场景（边界）

- **用户开启系统减弱动态效果（`prefers-reduced-motion: reduce`）或视频解码受限**：开卷横幅自动渲染 `evt_huangtiandang.webp` 静帧，不产生错误日志。
- **小视口（`1280×720` / `860×720`）**：顶部水墨题跋单行收敛、战棋与城内全景不产生横向溢出或裁切。

## 5. 可执行验收标准（验收）

- [x] `AC-108-01`: 补齐 10 席新增 A 级职业原型 WebP（全 `< 180 KB`）、3 席宋风无缝 UI 纹理（全 `< 120 KB`）与 `evt_huangtiandang_loop.webm` 活画（`< 600 KB`），全部入库并登记于 `assets/art_manifest.json`。
- [x] `AC-108-02`: `AssetResolver` 打通 Level 1 活画视频字段与 Level 3 原型智能解析，编年史 40 位具名人物 100% 命中宋画 WebP 且男女原型零错配，无元数据占位仍保持 Level 4 熟绢题跋零 SVG 回退。
- [x] `AC-108-03`: `song_scroll_theme.css` 与 `lacquer_cabinet_app.js` 真实挂载宋风熟绢/木纹/牌面三张 UI 纹理及开卷活画视频（含 `prefers-reduced-motion` 降级保护）。
- [x] `AC-108-04`: `world_scroll_canvas.js` 实现自然毛笔水陆古驿道、多层柔化墨云与节点悬停预估浮签，`tactical_hex_12x8_view.js` 实现四大活机关触发 Canvas 动态反馈并优化窄屏响应式。
- [x] `AC-108-05`: `node ./scripts/sdd_cli.mjs lint`、`node ./scripts/verify_full_suite.mjs` 100% PASS，且 `http://127.0.0.1:5179` 实机浏览器在 `1280×720` 与 `860×720` 下零报错、零破图、零横向溢出、主舞台占比 ≥ 85%。
