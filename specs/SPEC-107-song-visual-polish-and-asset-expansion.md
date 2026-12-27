# SPEC-107: 宋画视觉精修、手绘城塞战棋精灵挂载与 v1.0 核心资产补全

- **Spec ID**: `SPEC-107`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-106`
- **Code Targets**: `assets/art_manifest.json`, `index.html`, `src/ui/song_scroll_theme.css`, `src/ui/asset_resolver.js`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_107.test.mjs`

## 1. 范围与目标（Scope）

对 v1.0「两京一江汉」实施核心人物/场景资产补产与五大核心画面视觉精修：
- **美术资产域（P0 + P1 共 16 件 WebP 资产）**：
  - 补齐 Wave 2 剩余 5 将：`hero_zong_ze`（宗泽）、`hero_yang_zaixing`（杨再兴）、`hero_wanyan_loushi`（完颜娄室）、`hero_liu_yu`（刘豫）、`hero_wu_lin`（吴璘）；
  - 补齐首屏引路主角与舌战核心人物 4 位：`hero_song_wusao`（宋五嫂）、`hero_liang_xing`（梁兴）、`hero_qin_hui`（秦桧）、`hero_moqi_xie`（万俟卨）；
  - 补齐 v1.0 高频女性群像 3 位：`hero_yan_rui`（严蕊）、`hero_li_shishi`（李师师）、`hero_yang_miaozhen`（杨妙真）；
  - 补产 4 张 16:9 城内风俗横卷场景底图：`scene_fanlou_pavilion`（汴京樊楼/临安丰乐楼）、`scene_washe_teahouse`（瓦舍茶肆粉壁）、`scene_xuyi_reed_ferry`（盱眙芦苇荡黑渡）、`scene_ezhou_camp`（鄂州帅司校场）。
  - 所有立绘严格 `768×1024` WebP `< 180 KB`（`184320` 字节），所有横卷场景严格 `1280×720` WebP `< 350 KB`（`358400` 字节），全部登记于 `assets/art_manifest.json` 并保持 100% 宋画厚涂熟绢母卡统一性。
- **游戏界面与舞台视觉精修**：
  - 升级 `AssetResolver`：按 `character.id` 自动匹配 `hero_<id>.webp` 与城内风俗横卷 `resolveSettlementSceneAsset(node, manifestIndex)`，保留四级熟绢篆印零破图回退；
  - 挂载大地图与战棋精灵图集：`world_scroll_canvas.js` 挂载北宋院体手绘等距城塞/关津/山寨/五方旌旗精灵图集并渲染宋画熟绢题签；`tactical_hex_12x8_view.js` 挂载 `assets/map/san11_tactical_sprites_hd.png/.json` 兵种/冰窟/火海精灵、居中 `12×8` 六角棋盘并彻底消除营伍名截断；
  - 全前端去英文代码键：汉化 7 维无界修为、公案技能门槛、兵权层级与天时词条展示；
  - 消除底部 `#stage-dock` 遮挡，引入对应风俗横卷画幅与戏剧化「朝·昼·暮·夜」光影色温变化；
  - 重排 `7+2` 秘技博弈区为「7 常驻秘技札 + 2 压箱底牌特匣」，消除 8+1 孤牌断行。
- **不包含**：引入任何 npm 外部依赖。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/asset_resolver.js`
- `indexArtManifest(manifestJson)`：除既有 `portraitsById`、`eventsById` 外，索引 `scenesById`（`domain === 'scene_scroll'`）。
- `resolvePortraitAsset(character, manifestIndex)`：解析顺序为 ① 显式 `character.portraitId` → ② 按 `hero_${character.id}` 自动索引 → ③ 原型回退 → ④「仿古熟绢 + 宋刻题跋 + 朱砂篆印」高雅占位。
- `resolveSettlementSceneAsset(node, manifestIndex)`：按聚落 ID/区域/兴衰态返回对应城内风俗横卷 WebP（临安/开封 → `scene_fanlou_pavilion` / `scene_washe_teahouse`；盱眙/邓州 → `scene_xuyi_reed_ferry`；鄂州/襄阳/关寨军管态 → `scene_ezhou_camp`），缺失时降级熟绢题跋横幅。
- 表现层中文映射导出：`SKILL_LABEL_ZH`、`RANK_TIER_LABEL_ZH`、`STANCE_LABEL_ZH`，供全前端统一调用以消除英文键名裸露。

### 2.2 既有 DOM 与舞台布局契约
- 严格保留 `#song-stage-viewport`、`#lacquer-cabinet`、`#world-scroll-canvas`、`#tactical-hex-canvas`、`#stage-world`、`#stage-settlement`、`#stage-duel`、`#stage-battle`、`#stage-dock`、`#scroll-modal-backdrop` 等关键 DOM ID 与所有底层引擎回调接线。

## 3. 硬性不变量（不变量）

1. **预算与画风统一铁律**：全部新增立绘严格 `< 180 KB`、城内横卷严格 `< 350 KB`，全部注册于 `assets/art_manifest.json`，零破图、零几何小人 `<svg>`、零程序低多边形地图积木。
2. **85% 干净舞台与零遮挡**：默认浏览态 `#song-stage-viewport` 占比维持 `>= 85%`，任何交互区不被 `#stage-dock` 压盖。
3. **零英文代码键泄露**：前端界面中严禁向玩家裸露 `strategy`、`martial`、`governance`、`rhetoric`、`commerce`、`craftMed`、`arts`、`commander`、`junior_officer`、`（fierce）` 等原始代码标识。
4. **零外部依赖与拓扑精准**：全栈零 npm 外部依赖，`2400×2000` 走廊山河舆图与 4 张 `tac_bg_*` 战场坐标精准对齐。

## 4. 异常与边界场景（边界）

- **精灵图集未加载完成或加载失败**：`world_scroll_canvas.js` 与 `tactical_hex_12x8_view.js` 在精灵图加载前/失败时平滑回退为宋式水墨旗印绘法（Canvas2D），不抛异常且不卡顿。
- **任意场景横卷 404**：`resolveSettlementSceneAsset` 与 `attachSilkFallbackHandlers` 无闪烁降级为仿古熟绢横幅，绝不出现裂图图标。
- **`1280×720` 与 `860×720` 视口适配**：所有核心画面均保持零横向溢出、零按钮遮挡、零棋子文字截断。

## 5. 可执行验收标准（验收）

- [x] `AC-107-01`: 补齐 P0+P1 全部 12 张新增人物立绘（WebP `< 180 KB`）与 4 张城内风俗横卷（WebP `< 350 KB`），全部入库并同步登记于 `assets/art_manifest.json`，总立绘资产 ≥ 22 席、场景横卷 ≥ 4 席且 100% 在预算内。
- [x] `AC-107-02`: `AssetResolver` 为 6 位开卷引路主角（含宋五嫂、梁兴）与三大舌战预设对手（含秦桧、万俟卨）全部直出宋画 WebP，并支持 `resolveSettlementSceneAsset` 解析 4 张城内风俗长卷，且全仓维持零几何小人 `<svg>`。
- [x] `AC-107-03`: 表现层全面清除裸露英文代码键（7 维修为、公案门槛、兵权层级、场域词条），消除底部遮挡并将 `7+2` 牌匣分离为 7 常驻 + 2 底牌特匣。
- [x] `AC-107-04`: `world_scroll_canvas.js` 与 `tactical_hex_12x8_view.js` 成功挂载大地图手绘城塞旌旗精灵图集与 `san11_tactical_sprites_hd.png/.json` 战棋精灵图集，`12×8` 棋盘水平居中且营伍名称清晰无乱截断。
- [x] `AC-107-05`: `node ./scripts/sdd_cli.mjs lint` 与 `node ./scripts/verify_full_suite.mjs` 100% PASS，且 `http://127.0.0.1:5179` 实机浏览器巡检五大核心画面零报错、零破图、零遮挡、主舞台占比 ≥ 85%。
