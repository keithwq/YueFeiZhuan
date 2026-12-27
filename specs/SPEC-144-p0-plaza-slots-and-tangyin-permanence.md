# SPEC-144: 太阁 3 出品人 P0 界面与空间止血：城内七机位全显影、空抽屉与外挂按钮清零、首屏跳关收拢与汤阴五地标常驻

- **Spec ID**: `SPEC-144`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-111`, `SPEC-114`, `SPEC-133`, `SPEC-138`, `SPEC-140`, `SPEC-143`
- **Code Targets**: `src/engine/prologue_and_progression.js`, `src/engine/cutscene_timeline.js`, `src/engine/story_arc_dispatcher.js`, `src/engine/settlement_life_engine.js`, `src/ui/prologue_story_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_111.test.mjs`, `scripts/tests/spec_144.test.mjs`

## 1. 范围与目标（Scope）

彻底根除《太阁立志传 3》出品人实机评测检出的五大 P0 空间截断与界面违和病灶：

- **包含**：
  1. **城内全景「6 栋风土建筑 + 1 处私域客舍」7 机位全显影（消灭第 6 栋建筑截断蒸发）**：
     - 扩充 `CITY_PLAZA_SLOTS` 为 7 处由北向南错落排布的画家算法机位，`assignBuildingPlazaSlots(buildings)` 完整承接全部 `<= 6` 栋风土建筑（废除 `.slice(0, 5)` 截断），并将私域客舍/自宅锚点独立落于第 7 处剩余机位；
     - 确保 `1126_jingkang` 东京汴京第 6 栋「`勾栏瓦舍茶坊`（`yijian_teahouse`）」与 `1134_shaoxing` 行在临安第 6 栋「`皇城司暗衙`（`imperial_secret_office`）」100% 实机显影可交互。
  2. **二阶小校及无差可领时彻底隐藏空壳「军令差遣」按钮与空抽屉**：
     - 城内顶栏仅在 `totalCommissionBadge > 0`（怀中有在身/待复命军令，或当前州府确有可揭取差遣）时渲染 `军令差遣` 按钮；当 `totalCommissionBadge === 0` 时，自动收拢 `openCommissionDrawer` 且严禁渲染空抽屉死胡同。
  3. **牛皋千里重逢回归「复合坊市」实景触发（清零顶栏「街口故友唤声」外挂按钮与校场战后硬绑瞬移）**：
     - 移除 `yue_1126_liu_hao_enlist` 战后自动瞬移 `chainHook: 'niugao_reunion'`，移除城内 `.vol-chronicle-strip` 顶栏外挂催办按钮 `街口故友唤声`；
     - `story_arc_dispatcher.js` 导出纯声明式探测 `hasMatchingStoryHook(hookType, gameState, payload)`；当本传卷一汴京二阶以上尚未完成 `yue_1126_niugao_reunion` 时，`复合坊市`（`market_ward`）亮起暖黄活人灯点与「坊市酒摊喧声」提示，玩家推门步入 `复合坊市`（`visitBuilding(gameState, 'market_ward')`）即返回 `interiorStoryHook` 拉起坊市酒摊重逢大戏，剧终落入坊市堂内且牛皋永久入驻营帐。
  4. **首屏主标题画卷收拢跳关按钮**：
     - `renderTitleScroll` 一级主菜单严守三项庄重入口（`岳飞传 · 本传`、`群雄自由行`、`续旧卷宗`），彻底移除一级菜单裸露的 `#btn-title-vol1-direct`（`直入卷一 · 磁相道`）；
     - 点击 `岳飞传 · 本传` 展开暗金宋画「本传起手择章」短笺（`自汤阴寒晨启卷 · 完整序章` vs `越序章直赴磁相道 · 直入卷一`），兼顾初见仪式感与老玩家重开效率。
  5. **恢复相州汤阴序章 5 处实景地标全时辰常驻（废除“全村建筑消失术”）**：
     - `getTangyinVillageSpots(prologueState, gameState)` 在序章全 7 阶段恒定返回全部 **5 处**汤阴实景地标（`岳家茅舍`、`村口枯树`、`周同草堂`、`汤阴集市`、`相州土城门`），同时严格保持每阶段 `highlight === true`（`role === 'primary'`）主焦点恒为 **1 处**；
     - 补齐 `PROLOGUE_TIMELINES.market_early`（晨雾早市未开秤生活轻提示，`100%` 符合 `SPEC-114` 规范），使第一日晨曦未完成周同试枪前推门入 `汤阴集市` 播放生活化轻挡驾回巷而不跳关；重排 `.tangyin-spot-pin` 五地标平面坐标确保五建筑同屏零叠压。
- **不包含（Out of Scope）**：
  - 严禁触碰并行轨道 `SPEC-109 [In Progress]` 锁定的 3 个文件（`assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`）；
  - 不在本 Spec 内改动樊楼一二楼拆分与粮仓案三解前置重做（留归 P1 专项 Spec）。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/settlement_and_duel_views.js`
- `CITY_PLAZA_SLOTS` 扩充至 **7** 个错落槽位；`assignBuildingPlazaSlots(buildings)` 遍历 `(buildings || []).slice(0, 6)` 为每栋建筑分配唯一槽位，私域 `residence` 选用剩余未使用槽位，同屏最多平稳承载 `6 + 1 = 7` 栋实体建筑。
- `city-top-actions` 中 `toggle-commissions` 按钮仅在 `totalCommissionBadge > 0` 时渲染；`vol-chronicle-strip` 彻底移除 `data-hook="niugao_reunion"` 按钮。

### 2.2 `src/engine/story_arc_dispatcher.js` & `src/engine/settlement_life_engine.js`
- `hasMatchingStoryHook(hookType, gameState, payload = {})`: 纯只读谓词探测，返回是否存在当前可触发之剧情弧。
- `resolveVenueAccessAndHost` 对 `market_ward` 检测 `hasMatchingStoryHook('niugao_reunion', gameState, { nodeId: nid, buildingId: 'market_ward' })`：若命中且处于本传卷一，标记 `pendingInteriorStoryHook: { hookType: 'niugao_reunion', payload: { nodeId: nid, buildingId: 'market_ward' } }` 与 `hasStoryPresenceCue: true`。
- `visitBuilding(gameState, buildingId)` 放行入内时透传 `interiorStoryHook: access.pendingInteriorStoryHook || null`；`lacquer_cabinet_app.js` 捕获 `interiorStoryHook` 即刻拉起实景剧情，剧终牛皋入驻营帐并开启 `market_ward` 堂内舞台。

### 2.3 `src/ui/prologue_story_view.js` & `src/ui/lacquer_cabinet_app.js`
- `renderTitleScroll` 仅渲染 `#btn-title-new`、`#btn-title-era`、`#btn-title-continue` 三枚主入口按钮（零 `#btn-title-vol1-direct`）。
- `openChronicleStartChoiceModal()`：由 `#btn-title-new` 唤起，提供 `[data-chronicle-entry="prologue"]` 与 `[data-chronicle-entry="vol1_direct"]` 两项水平水墨择章入口。

### 2.4 `src/engine/prologue_and_progression.js` & `src/engine/cutscene_timeline.js`
- `getTangyinVillageSpots(prologueState, gameState)` 在全部 7 阶段均返回 `length === 5` 的完整五地标列表，且 `spots.filter((s) => s.highlight).length === 1`。
- `enterTangyinLocation(prologueState, gameState, 'market')`：当 `!f.zhouTongCleared` 时返回 `{ ok: true, mode: 'dialogue', sceneKey: 'market_early', locationId: 'market' }`，不推进时辰、不越序开启买盐冲突。

## 3. 硬性不变量（不变量）

1. **全城建筑零丢漏铁律**：任意聚落在任意剧本下 `node.buildings`（`3..6` 栋）必须 **100% 全部渲染**于 `.city-entities-layer` 中，严禁截断第 6 栋建筑。
2. **零空壳抽屉与零顶栏催办按钮铁律**：`totalCommissionBadge === 0` 时城内严禁出现 `toggle-commissions` 按钮或空军令抽屉；`.vol-chronicle-strip` 严禁出现 `街口故友唤声` 按钮。
3. **汤阴五地标常驻且单主焦点铁律**：序章 7 阶段 `getTangyinVillageSpots` 返回长度恒为 `5`，其中 `highlight === true` 恒为 `1`，非主焦点地标 100% 可点击进入对应生活场景且零破序跳关。
4. **并行锁与美学红线**：零触碰 `SPEC-109` 锁定 3 文件；`src/ui/**` 零 `playerId === 'yue_fei'` 硬编码、零 SVG、零中文伪斜体。

## 4. 可执行验收标准（验收）

- [x] `AC-144-01`: 城内全景 7 机位全显影：`1126_jingkang` 汴京 6 栋风土建筑（含 `yijian_teahouse` 勾栏瓦舍茶坊）+ `行辕客舍` 共 7 处实体建筑全部渲染于 DOM；`1134_shaoxing` 临安 6 栋风土建筑（含 `imperial_secret_office` 皇城司暗衙）+ `行辕客舍` 共 7 处全部渲染于 DOM，且槽位坐标两两互不重叠。
- [x] `AC-144-02`: 二阶空军令抽屉清零：白身（`careerTier=1`）及本传卷一未获主帅识拔的二阶小校（`careerTier=2` 且 `totalCommissionBadge=0`）城内顶栏均隐藏 `toggle-commissions` 按钮且不渲染空抽屉；获宗泽识拔（`careerTier=3`）或怀有在身军令（`totalCommissionBadge>0`）时正常显现。
- [x] `AC-144-03`: 牛皋重逢迁入复合坊市触发：校场赢老教头升二阶后不硬绑瞬移 `chainHook`，城内顶栏零 `街口故友唤声` 按钮；此时 `复合坊市` 亮起暖黄灯点，调用 `visitBuilding(gs, 'market_ward')` 精准返回 `interiorStoryHook.hookType === 'niugao_reunion'`，执行完抉择后牛皋入驻营帐且二次入坊市不再重复触发。
- [x] `AC-144-04`: 首页主标题跳关按钮收拢与本传择章笺：`renderTitleScroll` 一级菜单仅含 `岳飞传 · 本传`、`群雄自由行`、`续旧卷宗` 三按钮（零 `btn-title-vol1-direct`），本传起手择章支持完整汤阴序章与直入卷一磁相道双入口。
- [x] `AC-144-05`: 汤阴序章五地标全时辰常驻与早访集市轻挡驾：序章全 7 阶段 `getTangyinVillageSpots` 恒返回 5 处地标且单主焦点恒为 1；第一日晨曦未试枪前步入 `market` 命中符合 `SPEC-114` 的 `market_early` 场景且时辰保持 `dawn`，全量规范 `sdd_cli.mjs lint` 0 errors 且零触碰 `SPEC-109` 锁定 3 文件。
