# SPEC-120: 太阁式群像立志入世长卷、跨周目群英宝鉴与多槽位卷宗簿

- **Spec ID**: `SPEC-120`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-26`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-106`, `SPEC-110`, `SPEC-111`, `SPEC-114`
- **Code Targets**: `src/engine/meta_profile_store.js`, `src/engine/induction_cutscenes.js`, `src/data/corridor_15_nodes.js`, `src/engine/character_career_and_ledger.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/taikou_loop_theme.css`, `index.html`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_120.test.mjs`

## 1. 范围与目标（Scope）

对标《太阁立志传 III / IV / V》从开机第 0 秒到选定人生道路立志入世的黄金全流程，彻底根除本项目此前「前 3 分钟静音哑剧、片头仅悲情空镜无立志群像、主菜单人物札跨周目失忆、手贴 JSON 读档、选代选角屈居简陋弹窗且无属性列传预览、18 岁白身岳飞自带 800 正规军与相州主官印」四大断层：
- **包含**：
  1. **五镜大宋百态立志片头与首触雅乐唤醒**：将自动流播片头升级为 5 镜涵盖山河大势、樊楼词商、江淮豪侠、帅帐铁骑与寒村摩枪的明亮宋画群像分镜；首次交互即解锁 `SongAudioSynth` 淡入宋调雅乐并与元档案记忆同步。
  2. **跨周目元宝鉴与五槽位《行旅卷宗簿》（`src/engine/meta_profile_store.js`）**：持久化保存全局已获赠的「人物札」、《宋史·列传》归档与雅乐偏好；实装 `auto` 自动封存槽 + 4 册手录卷宗槽的一键封存/一键续玩（保留折叠拓印码备份）；标题菜单增设水墨落款 `群英宝鉴` 检阅 40 位宋金群像收集进度。
  3. **全屏「太阁式立志入世长卷」（`#stage-induction`）**：统一时代画卷（含带集札启封进度的远期时代封签展示长期奔头）、六路推荐主角 + 跨周目已解锁当世人物札全席、右侧立绘/七艺修为谱/核心志向/题跋详览、全屏自创宋人工坊（支持容貌原型、表字、出身、核心志向与立志修为倾向定制）及开局立志契约（`1126` 岳飞可选相州汤阴 RPG 自主开篇或直赴汴京留守司，并可择早年心性倾向）。
  4. **白身开局数据严格净空**：修正 `1126_jingkang` 相州汤阴初始主官穿帮（由 `'yue_fei'` 修正为河北守将 `'wang_yan'`）；白身/在野布衣起手强制零正规军营（`regiments = []`）、零官仓军需（`supplies = 0`）、零公库（`publicTreasury = 0`）。
- **不包含**：绝不触碰并行活跃轨道 `SPEC-109`（`assets/art_manifest.json`, `src/ui/asset_resolver.js`, `scripts/tests/spec_109.test.mjs`）与 `SPEC-119`（`src/ui/prologue_story_view.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_119.test.mjs`）的任何锁定文件。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/meta_profile_store.js`
- `SAVE_SLOT_IDS = ['auto', 'slot_1', 'slot_2', 'slot_3', 'slot_4']`
- `ERA_PROGRESSION_SCROLLS`：声明 `1126_jingkang`、`1134_shaoxing` 即开即玩，及 `1130_jianyan`（12 札）、`1140_yancheng`（20 札）、`all_stars_shanhe`（30 札）远期时代集札启封条件。
- `createMemoryStorage()` / `loadMetaProfile(storage)` / `recordUnlockedCard(storage, charId)` / `recordBiographyEnding(storage, entry)` / `setAudioPreference(storage, enabled)`
- `saveGameToSlot(storage, slotId, gameState, summaryMeta)` / `loadGameFromSlot(storage, slotId)` / `listSaveSlots(storage)`：底层严格经 `serializeSaveV1` / `deserializeSaveV1` 校验和与 `<500 KB` 门禁封装。
- `resolvePlayableProtagonistsForScenario(scenarioId, metaProfile)`：将剧本推荐主角与跨周目已解锁且符合该剧本生卒年（`appearYear <= year <= deathYear`）的人物札合并去重返回。

### 2.2 `src/engine/character_career_and_ledger.js` & `src/data/corridor_15_nodes.js`
- `APTITUDE_FOCUSES`：定义太阁 3 式开局立志修为倾向（`balanced` 均衡、`spear_vanguard` 枪意凛然、`grand_strategist` 熟读韬略、`eloquent_scholar` 清议词宗、`wealth_steward` 经世理财），在不传 `aptitudeFocus` 时 100% 保持原预设数值与男女完全同权；支持可选 `aspiration` 与 `portraitId` 原型指定。
- `CORRIDOR_15_NODES` 中 `xiangzhou.initialByScenario['1126_jingkang'].governorId` 设为 `'wang_yan'`。

### 2.3 `src/ui/taikou_induction_and_dossier_view.js` & `src/ui/taikou_loop_theme.css`
- `renderInductionScrollView(container, state, manifestIndex, actions)`：渲染全屏宋画立志入世长卷（时代横卷 + 主角札席/自创宋人卷 + 右侧七艺修为与志向详览 + 开局立志契约）。
- `renderDossierBookModalHtml(slots, mode)`：渲染五槽位宋刻《行旅卷宗簿》及折叠备份码抽屉。
- `renderCompendiumModalHtml(metaProfile, manifestIndex)`：渲染 40 席《群英宝鉴》人物札收集册与历代《宋史·列传》归档。

## 3. 硬性不变量（不变量）

1. **并行轨道零冲突**：与 `SPEC-109` 及 `SPEC-119` 的 `Code Targets` 交集严格为空集。
2. **白身净空铁律**：白身/布衣开局初始 `regiments.length === 0`、`supplies.grain === 0`、`supplies.warhorses === 0`、`supplies.heavyGear === 0`、`ledger.publicTreasury === 0`。
3. **跨周目人物札真闭环**：局内结交解锁的人物札必须真实持久化至 `MetaProfile`，并在下一周目符合生卒年的剧本中立即可选扮演。
4. **美学与词禁底线**：全量新增 UI/CSS 满足 `SPEC-110` 世界内叙事词禁、零内联 `<svg>`、零 `font-style: italic`、片头每拍严格单句 `<=36` 字且配备实盘宋画底图。

## 4. 异常与边界场景（边界）

- **无 `window.localStorage`（Node 测试或隐私禁用）**：`meta_profile_store.js` 自动无缝降级至进程内内存存储，零抛错。
- **跨时代人物札生卒年过滤**：即便玩家在 1134 周目解锁了岳云（`appearYear: 1131`），切到 `1126` 剧本时 `resolvePlayableProtagonistsForScenario('1126_jingkang', meta)` 亦严守编年史铁律不让未登场人物穿越。

## 5. 可执行验收标准（验收）

- [x] `AC-120-01`: `INTRO_REEL_BEATS` 升级为 5 镜大宋百态立志群像单句分镜（全部 `<=36` 字且绑定实盘宋画底图），总控实装首次交互自动解锁 `SongAudioSynth` 雅乐并与元档案偏好持久化同步。
- [x] `AC-120-02`: `meta_profile_store.js` 实装跨周目人物札/列传持久化与 5 槽位（`auto` + 4 手动槽）《行旅卷宗簿》存取（底层经 `SaveV1` 校验和保护且完整还原位置、公案、差遣与账册），局内获赠人物札在次局对应年代真实可选，标题菜单挂载 `群英宝鉴`。
- [x] `AC-120-03`: `#stage-induction` 全屏立志入世长卷取代旧简陋选代弹窗，完整提供时代画卷（含集札启封预告章）、六路立志札与已集人物札席、右侧七艺修为/志向/题跋详览、支持容貌原型与修为倾向定制的全屏自创工坊及开局契约。
- [x] `AC-120-04`: `1126_jingkang` 相州主官穿帮已修正且白身/布衣开局严格零正规军、零官仓军资、零公库；全量新增代码通过 `SPEC-110` 词禁、零 `<svg>`、零中文伪斜体校验且不破坏既有测试。
