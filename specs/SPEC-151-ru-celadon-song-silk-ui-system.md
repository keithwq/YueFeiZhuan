# SPEC-151: 「汝窑素绢 · 雅宋画卷」全游宋代艺术审美体系与唯一共享 UI 原件重铸

- **Spec ID**: `SPEC-151`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-28`
- **Depends On**: `SPEC-106`, `SPEC-119`, `SPEC-120`, `SPEC-132`, `SPEC-133`, `SPEC-135`, `SPEC-136`, `SPEC-138`, `SPEC-139`, `SPEC-142`
- **Code Targets**: `index.html`, `src/ui/song_ui_kit.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `src/ui/world_scroll_canvas.js`, `src/ui/song_radar_chart.js`, `src/ui/prologue_story_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/pouch_and_gift_view.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_151.test.mjs`

## 1. 范围与目标（Scope）

依据 [ADR-006](./adr/ADR-006-ru-celadon-song-silk-aesthetics.md)，将全游戏视觉设计语言彻底重铸为 **「汝窑素绢 · 雅宋画卷（融合青绿点染）」**，同时作为全游戏唯一共享 UI 原件库（`src/ui/song_ui_kit.js`）与去后台表单门禁的最高现行规范：

1. **四色宋画器物材质体系（Design Tokens）**：
   - **熟绢暖宣承载面**：主底面 `#F3ECE0`（`--silk-paper`）、次底面 `#E9DFCC`（`--silk-bg`）、深绢折面 `#DDD0B6`（`--silk-deep`），叠加 `assets/ui/ui_silk_texture.webp` 经纬肌理与轻云母透光，严禁刺眼纯白 `#FFFFFF` 与压抑死黑 `#120e0a` / `#18120d`；
   - **汝窑天青主雅色**：天青釉 `#4D706A`（`--celadon`）、深青瓷 `#395853`（`--celadon-deep`）、浅青釉晕 `#DDE7E4`（`--celadon-mist`），辅以《千里江山》石青 `#2E5E6E`（`--azurite`）与淡赭木 `#8C6239`（`--ochre`）；
   - **松烟墨文字层级**：正文 `#2A231C`（`--ink-primary`）、次注 `#635749`（`--ink-muted`）、淡题跋 `#857766`（`--ink-faint`），禁用刺眼纯黑 `#000000`；
   - **宋裱装帧与朱砂点睛**：主焦点与铁血军令统一以单字朱砂篆印 `#A63226`（`--cinnabar`）点题，容器外廓采用 **1px 淡赭墨双细线（`rgba(92, 72, 48, 0.28)`）+ 宋式书画装裱天地边 + 极轻暖灰柔影**，撤除粗重黑影与大面积黑褐遮罩。
2. **全游逐屏明润化重塑（一屏一事 × 留白透气 × 宋画主体）**：
   - **标题画卷 & 山河立志谱（`taikou_loop_theme.css`）**：撤除全屏黑底与浓重四角黑暗角，改以极淡熟绢烟岚柔边让宋画原景明亮展卷；时代立轴采用米绢天头地脚与天青细线装裱挂轴；择人单人舞台人物无框羽化浮于温润素雅云烟之上；自创工坊全面采用宋式素绢天青牌匾点选（零 `<select>`）。
   - **顶栏题跋（`#top-plaque`）& 底栏签条（`#stage-dock`）**：转为半透古绢磨砂题跋栏（`rgba(243, 236, 224, 0.90)` + 淡赭墨细底线 + 朱砂年号小印 + 松烟墨题字），大地图态隐藏无意义的顶栏「移时」按钮并收敛左上缩放签为单枚素绢卷条。
   - **四通道剧场视觉分离（旁白 / 独白 / 对话 / 抉择）**：
     - 旁白：悬浮于画面中景淡云岚留白之上，松烟墨楷体 + 柔光宣纸微衬；
     - 少年内心独白：紧贴人物立绘身侧的轻盈云雾浮语，无硬边框；
     - 角色开口对话：独占底部**古绢手卷定向对话匣**（暖宣底 + 宋裱上下细墨卷边 + 左右发言人天青/朱砂定向色线与名签）；
     - 互动抉择：全游唯一的水平羽化**素笺宣纸横签**（`.dialogue-ink-ribbon`，左侧朱砂主印或天青菱印，悬停泛淡天青釉光，绝不倾斜方块卡）。
   - **大地图 & 局部舆图题签与据点检视画笺**：
     - `world_scroll_canvas.js` 城池题签由重黑框重铸为**仿古熟绢暖宣八角折角题签**（暖宣渐变底 + 淡赭金双细线 + 松烟墨宋刻楷字，迷雾/封卷态柔和退淡），清退全部 `lineTo` 简笔几何三角旗；
     - `#world-node-float` 保留顶部宋画城池实景头图（迷雾城覆轻墨战云封卷与朱砂封印），下半部转为熟绢雅笺、自然宋语单句态势、无框笔墨 `旧值 ➔ 新值` 跃迁与朱砂/天青入驻主令键，零圆形 `✕` 钮与键值对后台表。
   - **城内全景、室内舞台与 1v1 / 12×8 战棋**：
     - 城内实体建筑屋檐小匾转为温润素绢细边签牌；全屏室内立绘无框柔化融入实景，零硬框底卡；
     - 1v1 宋刻秘技札托台与 `12×8` 战棋底部军令条采用暖宣熟绢与淡赭木托框（清退战棋 `lineTo` 三角军令旗改绘宋刻鎏金令印）；
     - **戏剧张力反差节律**：平日白昼/晨曦/暮色一概明润清透；仅在**子夜戏（慈母刺字、三更鬼市、夜探）**施加柔和青墨夜色微敛，以及在 **1v1 压箱奥义切镜（Cut-in）** 触发短时沉墨顿帧压场。
   - **右侧经折书匣、八方青瓷玉盘星盘与通用卷轴弹窗**：
     - 收纳式书匣（`#lacquer-cabinet` 容器 ID 保持兼容）视觉重铸为**「素绢天青经折书匣」**（仿古熟绢内页 + 汝窑天青页签 + 淡赭墨分隔细线）；
     - `song_radar_chart.js` 八方玉盘星盘重铸为**汝窑天青玉盘底晕 + 淡墨正八边形蛛网 + 石青/朱砂修为能力面 + 松烟墨清晰艺名数值**；
     - 通用卷轴弹窗（`#scroll-modal-card` / `.song-modal-shell`：《行旅卷宗簿》《群英宝鉴》《秘技牌匣整备台》《随身锦囊》《宋坊名物铺》《宋史·列传》）全面统一为宋裱熟绢雅卷。
3. **唯一共享 UI 原件库收口（`src/ui/song_ui_kit.js`）**：
   - `prologue_story_view.js`、`taikou_induction_and_dossier_view.js`、`settlement_and_duel_views.js`、`tactical_hex_12x8_view.js`、`lacquer_cabinet_app.js` 五大视图 100% 同源导入并调用 `song_ui_kit.js` 导出原件，杜绝分叉皮肤。

- **不包含（Out of Scope）**：不改动底层玩法规则、数值公式、剧情分支或 SaveV1 存档结构；不重命名已有 DOM ID（如 `#lacquer-cabinet`、`#world-node-float`）与模块文件名（如 `lacquer_cabinet_app.js`）以保障零回归。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/song_ui_kit.js`（全游唯一共享雅宋 UI 原件库）
- `FACTION_SEAL_META`: 统一各阵营单字篆印与宋画矿物印泥色值。
- `renderSongPlacePlaqueHtml({ seal, title, badge, note, extraClass })`: 全游统一的左上场所纪年熟绢横匾。
- `renderSongChoiceRibbonGroupHtml(choices, { ariaLabel, groupClass, itemClass, buttonAttrsFn })`: 全游唯一的剧场中景水平素笺宣纸抉择组（`.stage-choice-constellation` + `.ink-choice-slip.dialogue-ink-ribbon`）。
- `renderSongStatTransitionHtml(items)`: 全游统一的器物化无框笔墨数值跃迁条（`旧值 ➔ 新值`）。
- `renderSongPlaquePickerHtml({ groupKey, options, selectedValue })`: 全游统一的宋式素绢天青牌匾点选器（彻底取代 `<select>`）。
- `renderSongWorldNodeDossierHtml(params)`: 大地图据点三层留白宋画雅笺（实景头图 + 单句态势 + 笔墨跃迁 + 随形制主令键）。
- `renderSongModalShellHtml({ seal, title, subtitle, actionsHtml, bodyHtml, footerHtml })`: 宋裱熟绢通用卷轴弹窗外壳。

### 2.2 样式与画布视觉 Token 契约
- `src/ui/song_scroll_theme.css` `:root` 必须声明并贯彻以下唯一宋画审美变量族：
  - 熟绢面：`--silk-paper: #f3ece0`、`--silk-bg: #e9dfcc`、`--silk-deep: #ddd0b6`
  - 天青釉：`--celadon: #4d706a`、`--celadon-deep: #395853`、`--celadon-mist: #dde7e4`
  - 松烟墨：`--ink-primary: #2a231c`、`--ink-muted: #635749`、`--ink-faint: #857766`
  - 点睛色：`--cinnabar: #a63226`、`--azurite: #2e5e6e`、`--ochre: #8c6239`、`--border-ink: rgba(92, 72, 48, 0.28)`
- `src/ui/world_scroll_canvas.js`：大地图题签使用暖宣熟绢渐变底衬与松烟墨宋刻楷字，保持 `>= 4.5:1` 文本对比度与双视口零重叠避让。
- `src/ui/song_radar_chart.js`：八方玉盘星盘采用汝窑青瓷玉底、淡墨八角蛛网与石青/朱砂能力面，纯 Canvas 2D 高清 DPR 绘制（零 `<svg>`）。

## 3. 硬性不变量（不变量）

1. **全游清退压抑黑底与浓黑暗角铁律**：`song_scroll_theme.css` 与 `taikou_loop_theme.css` 的常驻承载容器（`.top-plaque`、`.stage-dock`、`.lacquer-cabinet`、`.scroll-modal-card`、`.song-modal-shell`、`.world-node-float`、`.induction-scroll-stage`、`.dialogue-scroll-box`、`.dialogue-ink-ribbon`）严禁使用黑褐暗底（`#120e0a`、`#18120d`、`#1d1612`、`#271e18`、`rgba(12..28, 8..22, 6..18, >=0.75)`），常驻舞台严禁覆盖重黑四角暗角；短时沉墨仅允许作用于 `[data-phase="night"]` 子夜氛围层与 `.cutin-stage` 奥义切镜。
2. **防“白底网页后台”铁律**：承载面一律使用带经纬绢纹肌理的暖宣熟绢与汝窑天青釉，严禁使用纯白 `#ffffff` 背景配系统默认灰框或键值对后台表单（`消息来历：`、`守军虚实：`、`（耗气力` 等），严禁出现圆形 `✕` 关闭按钮、网页 `<select>` 下拉框与 `.intent-charm-card`。
3. **可读性与无障碍对比度铁律**：所有熟绢/宣纸面上的松烟墨正文与次注、天青/朱砂印钮上的玉宣字均须保证清晰易读（正文对比度 `>= 4.5:1`），背景复杂实景处通过半透云母宣纸柔衬托举文字，严禁文字直接裸贴亮斑失读。
4. **工艺与工程红线**：五大核心视图 100% 导入 `song_ui_kit.js`；大地图与战棋零 `lineTo` 简笔几何三角旗；全仓零 `<svg>`、零 `font-style: italic`；`1280×720` 与 `860×720` 双视口零压盖、零裁切、零外层滚动条。

## 4. 异常与边界场景（边界）

- **明暗跨度较大的背景实景（如雪院/灯火樊楼）**：对话匣、旁白云带与素笺抉择条采用高通透度暖宣磨砂底（`0.86–0.92` alpha）加 1px 淡赭细线，确保在雪白场景与暖黄烛火场景下均清晰锐利。
- **子夜戏与奥义切镜切换**：进入子夜戏（如慈母刺字）或触发 1v1 压箱特技切镜时，沉墨氛围仅覆盖当前戏剧镜头并在退出后即时归零，严禁泄漏污染后续白昼舞台与书匣。
- **迷雾敌城检视画笺**：敌境迷雾据点头图叠加清雅淡墨战云薄雾与朱砂「战云隔绝」封印，下半部仍保持熟绢雅笺清晰可读。

## 5. 可执行验收标准（验收）

- [x] `AC-151-01`: **雅宋素绢天青 Design Tokens 与唯一共享原件体系**：`song_scroll_theme.css` 建立完整熟绢/天青/松烟墨/朱砂变量体系，常驻容器（顶栏/底栏/书匣/弹窗/据点画笺/立志谱/对话卷/抉择条）清零压抑黑褐底色与重黑暗角；`song_ui_kit.js` 6 项共享原件齐全且五大视图 100% 同源接入。
- [x] `AC-151-02`: **标题、立志谱与四通道剧场明润雅宋化**：标题画卷与山河立志谱撤除黑底重暗角改用宋裱挂轴与浅宣云烟；旁白浮景、独白贴身、底部古绢手卷对话匣与水平素笺宣纸抉择条四通道空间与材质分离清晰；自创工坊零 `<select>` 全量使用素绢天青牌匾点选。
- [x] `AC-151-03`: **大地图熟绢题签、雅笺与双视口零遮挡**：`world_scroll_canvas.js` 城池题签全面转为仿古熟绢八角折角题签配松烟墨字；`#world-node-float` 下半部转为熟绢雅笺（含迷雾封卷态、零键值对表单、零圆形 `✕` 钮）；`1280×720` 与 `860×720` 下 15 据点与检视画笺零遮挡；大地图与战棋零 `lineTo` 简笔几何三角旗。
- [x] `AC-151-04`: **经折书匣、青瓷八方玉盘星盘与通用弹窗素绢统一**：右侧书匣四页签、八方玉盘 Canvas 2D 星盘（青瓷玉底 + 石青/朱砂能力面）以及卷宗簿、群英宝鉴、牌匣整备台、随身锦囊、宋坊名物铺全部转为雅宋素绢天青装帧，零纯白 SaaS 表单感、零暗黑沉闷框。
- [x] `AC-151-05`: **戏剧反差节律与全仓红线门禁**：白昼/晨曦/暮色全游明润通透，子夜戏与 1v1 奥义切镜保留片刻沉墨张力且退出零残留；全仓零 `<svg>`、零中文伪斜体、零 `.intent-charm-card`、`node ./scripts/sdd_cli.mjs lint` 0 errors 且 `verify_full_suite.mjs` 全量 100% PASS。
- [x] `AC-151-06`: **双视口强制刷新逐屏目视验收**：在 `http://127.0.0.1:5179/` 禁缓存强刷后，于 `1280×720` 与 `860×720` 双视口逐屏截屏目视核验：① 标题画卷与山河立志谱（择世/择人/自创牌匾）、② 序章四通道剧场与汤阴设施、③ 大地图熟绢题签与据点雅笺（友城与迷雾敌城）、④ 城内全景与全屏室内舞台、⑤ 素绢天青经折书匣与青瓷八方玉盘星盘、⑥ 1v1 秘技札对决（含奥义切镜反差）与 `12×8` 战棋、⑦ 卷宗/宝鉴/锦囊弹窗，全部清雅通透、零报错、零破图、零压盖、零滚动条。
