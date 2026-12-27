# SPEC-137: 全游暗金宋画 UI 归宗收口与唯一共享原件体系

- **Spec ID**: `SPEC-137`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-106`, `SPEC-119`, `SPEC-120`, `SPEC-132`, `SPEC-133`, `SPEC-135`, `SPEC-136`
- **Code Targets**: `src/ui/song_ui_kit.js`, `src/data/corridor_15_nodes.js`, `src/ui/world_scroll_canvas.js`, `src/ui/prologue_story_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `index.html`, `scripts/tests/spec_137.test.mjs`

## 1. 范围与目标（Scope）

以**「全幅宋画实景舞台 + 半透乌木错金暗匣 + 朱砂篆印 + 水平羽化水墨对白条」**为全游戏唯一视觉母体，沉淀代码级强制复用的唯一共享原件库 `src/ui/song_ui_kit.js`：
1. **建立全游戏唯一共享 UI 原件模块 `src/ui/song_ui_kit.js`**：
   - `renderSongChoiceRibbonGroupHtml`: 全游唯一的剧情中景抉择原件（`.stage-choice-constellation` + `.ink-choice-slip.dialogue-ink-ribbon`），强制序章（`prologue_story_view.js`）、入世首幕剧场（`taikou_induction_and_dossier_view.js`）与城内室内舞台同源调用；
   - `renderSongPlacePlaqueHtml`: 全游统一的左上场所纪年乌木横匾；
   - `renderSongStatTransitionHtml`: 全游统一的器物化数值跃迁签（如 `三日程` · `气力 100 ➔ 58` · `盘缠 300文 ➔ 150文`）；
   - `renderSongWorldNodeDossierHtml`: 大地图据点检视画笺，顶部嵌入宋画城池实景头图（迷雾城覆水墨战云封卷），配纯粹历史专名与建制副题、单句镇守态势、器物数值跃迁条与随据点形制变化的地道入驻主令（`入城 / 入寨 / 入关 / 登津 / 入市` 或 `启程前往`），严禁出现圆形 `✕` 关闭按钮与键值对后台表单；
   - `renderSongModalShellHtml` & `renderSongPlaquePickerHtml`: 统一收编《行旅卷宗簿》《群英宝鉴》《秘技牌匣整备台》《宋史·列传》及立志入世自创工坊，全部采用宋式乌木牌匾点选器（零网页 `<select>` 下拉框）。
2. **大地图与 `12×8` 战棋视觉语言同源化**：
   - 大地图（`world_scroll_canvas.js` & `corridor_15_nodes.js`）：采用山水蜿蜒古驿道与石青水脉，清退程序 `lineTo` 简笔几何红三角小旗与方块字贴片，改用手绘宋金五方牙旗、行辕大纛与轻骑精灵；大地图态隐藏顶栏 `流转时辰` 按钮并收敛左上缩放签为单枚暗金卷匣条；
   - 沙场战棋（`tactical_hex_12x8_view.js`）：清退 `lineTo` 简笔三角军令旗（改绘宋刻鎏金 `令` 印），战棋外框统一接入全幅暗金山水背景 + `renderSongPlacePlaqueHtml` 场所匾 + 底部乌木错金军令条。
3. **防皮肤分叉 CSS 锁**：
   - `taikou_loop_theme.css` 与 `song_scroll_theme.css` 中的 `#world-node-float`、`#scroll-modal-card` 全面锁死乌木错金暗匣色系，零亮米白底板、零 `.intent-charm-card`、零 `<select>` 网页下拉框。

- **不包含**：严禁触碰并行 `SPEC-109` 独占锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/song_ui_kit.js`（全游戏唯一共享 UI 原件库）
- `FACTION_SEAL_META`: 统一各阵营单字篆印与宋画印泥色值。
- `renderSongPlacePlaqueHtml({ seal, title, badge, note, extraClass })`
- `renderSongChoiceRibbonGroupHtml(choices, { ariaLabel, buttonAttrsFn })`
- `renderSongStatTransitionHtml(items)`
- `renderSongPlaquePickerHtml({ groupKey, options, selectedValue })`
- `renderSongWorldNodeDossierHtml(params)`
- `renderSongModalShellHtml({ seal, title, subtitle, actionsHtml, bodyHtml, footerHtml })`

### 2.2 全视图强制接入契约
- `prologue_story_view.js`、`taikou_induction_and_dossier_view.js`、`settlement_and_duel_views.js`、`tactical_hex_12x8_view.js`、`lacquer_cabinet_app.js` 必须全部导入并调用 `song_ui_kit.js`，禁止各自复制孤立卡片模板。

## 3. 硬性不变量（不变量）

1. **全游零网页 `<select>` 下拉框与零旧方块心念卡**：`index.html` 与 `src/ui/**` 中严禁出现 `<select` 标签，严禁出现 `.intent-charm-card` 或 `.intent-charm-seal`。
2. **全游零亮米白网页卡片残留**：`#world-node-float`、`#scroll-modal-card` 与 `taikou_loop_theme.css` 全面统一至乌木错金暗匣色系（`--lacquer-dark` / `--lacquer-panel` / `--gold-leaf`），严禁出现亮米白底板（`rgba(248, 241, 224`、`rgba(246, 237, 217`、`#fffaf0`、`#fff9eb`）。
3. **据点检视画笺零键值对表单、零括号算式与零圆形 `✕` 关闭钮**：严禁输出 `消息来历：`、`风闻来历：`、`守军虚实：`、`城防虚实：`、`（耗气力` 等后台字段表，必须呈现宋画实景画幅、自然宋语态势与 `➔` 数值跃迁对比。
4. **零程序简笔几何三角旗、零 `<svg>`、零中文伪斜体**：`world_scroll_canvas.js` 与 `tactical_hex_12x8_view.js` 严禁绘制程序 `lineTo` 几何三角旗，全仓零 `<svg>`、零 `font-style: italic`。

## 4. 异常与边界场景（边界）

- **敌境迷雾据点检视**：当点击 `visibility === 'fog'` 的金占据点（如 `风陵渡`、`洛阳`）时，`renderSongWorldNodeDossierHtml` 头图自动叠覆水墨战云遮罩与 `战云隔绝` 朱砂封印，隐藏敌方守将与兵额，同时照常显示行军日程与 `气力 / 盘缠` 跃迁对比。
- **自创角色牌匾点选实时联动**：自创工坊点击性别、出身、志向、落脚州府牌匾时，保留当前已输入的姓名与表字不丢失，实时刷新立绘与绝艺预览。

## 5. 可执行验收标准（验收）

- [x] `AC-137-01`: `src/ui/song_ui_kit.js` 导出统一宋画暗金原件族，且 `prologue_story_view.js`、`taikou_induction_and_dossier_view.js`、`settlement_and_duel_views.js`、`tactical_hex_12x8_view.js`、`lacquer_cabinet_app.js` 五大视图 100% 同源接入。
- [x] `AC-137-02`: 大地图据点检视画笺彻底消除亮米白键值对表单与括号算式，实装宋画城池实景画幅（含迷雾封卷态）、纯粹专名与 `气力 X ➔ Y` / `盘缠 X ➔ Y` 器物跃迁对比，且双尺寸对邻城零遮挡。
- [x] `AC-137-03`: 宗泽授阵图等入世剧场统一为 `.dialogue-ink-ribbon` 水平水墨条；立志入世工坊清零全部 `<select>` 网页下拉框改为宋式牌匾点选；卷宗/宝鉴/配卡弹窗与 `taikou_loop_theme.css` 全面统一为乌木错金暗匣（零亮米白底板）。
- [x] `AC-137-04`: 大地图驿道采用高辨识度山水蜿蜒古道，大地图与 `12×8` 战棋全面清退 Canvas `lineTo` 简笔几何三角旗，大地图态隐藏顶栏 `流转时辰` 并收敛缩放控件。
- [x] `AC-137-05`: 实机浏览器强制刷新逐屏截屏目视验收「大地图据点暗金实景画笺（友城与迷雾敌城）、宗泽入世水墨抉择剧场、立志入世暗金长卷（含牌匾点选）、城内全景与配卡/宝鉴暗金弹窗」五大界面视觉 100% 同源统一、双尺寸零遮挡零报错。
