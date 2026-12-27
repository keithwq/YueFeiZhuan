# SPEC-138: 全游反信息过载重塑：一屏一事、去方框去胶囊、全屏室内实景、手绘飞白动效与三阶容貌演进

- **Spec ID**: `SPEC-138`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-120`, `SPEC-132`, `SPEC-133`, `SPEC-135`, `SPEC-136`, `SPEC-137`
- **Code Targets**: `index.html`, `assets/prologue/portrait_yue_fei_young_officer.jpg`, `assets/vfx/vfx_brush_fierce_spear.png`, `assets/vfx/vfx_brush_steady_ward.png`, `assets/vfx/vfx_brush_feint_coiling.png`, `assets/vfx/vfx_brush_impact_burst.png`, `src/ui/combat_vfx_stage.js`, `src/ui/world_scroll_canvas.js`, `src/ui/song_ui_kit.js`, `src/ui/song_fuda_duel_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `src/ui/taikou_loop_theme.css`, `scripts/tests/spec_138.test.mjs`

## 1. 范围与目标（Scope）

全面落地**「一屏一事、以画代框、手绘飞白动效与人物年龄连续性」**：
1. **全局顶栏去胶囊方框化与窄屏防崩裂（`#top-plaque` & `#chronicle-toast`）**：
   - 顶栏化为单行无框水墨题跋（`[靖] 靖康元年 11月2日 · 晨曦 · 相州` ｜ `盘缠 300文 · 气力 100` + `乐 / 书匣`），清退带边框 `.hud-chip` 胶囊盒子、冗余主角名牌与公库长串数字，强制单行 `nowrap`，确保 `860×720` 窄屏零折行崩裂。
   - 纪事提示（`#chronicle-toast`）采用顶部居中无框羽化水墨轻语自动消隐。
2. **「山河立志谱」拆为两步独立全屏画卷（一屏一事）**：
   - **第一屏 · 择世**：全幅时代宋画随焦点切换，仅陈列立轴时代画卷签，点击即入择人屏。
   - **第二屏 · 择人**：零后台进度条与满屏胶囊，主画面仅展示单人无框大立绘、一句平生志与**前三绝艺题字**，底部单行人物画轴切换角色（含 `自创宋人`）。
3. **大地图据点画笺三层留白极简化**：
   - `#world-node-float` 精炼为 `104px` 宋画渐隐头图（含无括号纯净专名与建制小注）+ 单句自然宋语镇守态势（零 `·` 堆砌字段串、零重复气力行、零圆形 `✕` 网页关闭钮）+ 单行无框笔墨路程跃迁或驻节状态 + 单枚随据点形制变化的入驻/启程主令键（点击空白绢面或拖动画卷自然收笺）。
4. **城内全景去底栏堆叠 + 推门直入全屏室内实景立绘舞台**：
   - 城内全景不设底部常驻人物卡片横栏；点击官署、市肆屋宇或自宅/客舍直接切入全幅宋画室内舞台（堂内人物无框大立绘 + 单句迎客辞 + 水平羽化水墨对白条，室内态自动收隐底部 `#stage-dock`）。
5. **剧场立绘去金边证件框、配卡采用真 `2:3` 竖版水墨秘技札、宝鉴减负、`12×8` 战棋收敛为底部单条军令栏**。
6. **1v1 对决动效去矢量几何化（手绘飞白泼墨与特技切镜合成）与岳飞三阶段年龄立绘无缝演进**：
   - `src/ui/combat_vfx_stage.js` 零 `ctx.stroke()` 几何圆环、十字线与矢量粗管线；以北宋枯笔飞白/泼墨交锋贴图（`assets/vfx/vfx_brush_*.png`，经 `extractInkPaperAlpha` 宣纸去底保留黑墨、朱砂、石青与赭金真透明笔触）配合 `SPEC-132` 技能/特技专属原画切镜驱动文武分轨交锋与压箱绝技演出。
   - 配备与少年岳飞同五官的 23 岁无须轻甲「青年效用小校岳飞」立绘（`assets/prologue/portrait_yue_fei_young_officer.jpg`），由 `renderAgeAwarePortraitHtml` 统一按年代与阶位驱动「少年布衣（1126 白身）➔ 23 岁无须青年小校（1126 初投军第 2~3 阶）➔ 绍兴蓄须统帅（1134 或第 4~5 阶开府）」全界面无缝过渡（同步保持 1126 青年牛皋容貌连续性）。

- **不包含**：严禁触碰并行 `SPEC-109` 独占锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

- `src/ui/song_ui_kit.js`: 导出 `resolveAgeAwarePortraitSrc(character, ageContext)` 与 `renderAgeAwarePortraitHtml(character, manifestIndex, imgClass, ageContext)`。
- `src/ui/combat_vfx_stage.js`: 导出 `extractInkPaperAlpha(imageData)` 纯函数供无头测试与浏览器离屏画布同源去底，全面以手绘飞白笔触贴图渲染起势与交锋特效。
- `src/ui/song_fuda_duel_view.js`: 导出 `renderSingleFudaCardHtml` 供对决与《秘技牌匣整备台》同源渲染真竖札。

## 3. 硬性不变量（不变量）

1. **零几何矢量线条动效**：`src/ui/combat_vfx_stage.js` 严禁调用 `ctx.stroke()` 或 `quadraticCurveTo` 绘制程序几何圆环、十字线与粗管线。
2. **年龄容貌严禁早产突变**：1126 靖康剧本下第 1 阶白身岳飞必为少年布衣，第 2~3 阶青年军官岳飞（`< 1132` 年）必为 23 岁无须轻甲立绘，严禁早产 38 岁蓄须山文甲立绘。
3. **一屏一事与双尺寸零崩裂**：`山河立志谱` 择世与择人物理分屏；城内全景零底部人物卡墙；战棋零右侧三层卡片栏；顶栏双尺寸零折行溢出、全屏零外层滚动条。

## 4. 异常与边界场景（边界）

- **Node 无头测试环境或贴图加载首帧**：`combat_vfx_stage.js` 在 `Image` 未就绪时使用柔化径向水墨晕染云团兜底，绝不绘制 `ctx.stroke()` 硬边几何矢量线圆。

## 5. 可执行验收标准（验收）

- [x] `AC-138-01`: 全局顶栏去胶囊方框化并强制单行防崩裂，`1280×720` 与 `860×720` 全场景顶栏零折行溢出、全屏零外层滚动条。
- [x] `AC-138-02`: `山河立志谱` 拆分为「择世画卷 → 择人舞台」两步一屏一事流程，废除 7 条进度条后台网格与满屏胶囊。
- [x] `AC-138-03`: 大地图据点检视画笺拆掉内部嵌套子框与彩色胶囊，精炼为三层留白画笺（含迷雾封卷态）。
- [x] `AC-138-04`: 城内全景移除底部常驻人物卡片栏；推门进入官署市肆屋宇与自宅/客舍全面升级为全幅宋画室内立绘舞台与水平水墨条交互。
- [x] `AC-138-05`: 剧场立绘去除金边证件照相框融入画面，《秘技牌匣整备台》全面换用 `2:3` 竖版水墨宋刻秘技札实卡，《群英宝鉴》与 `12×8` 战棋同步减负去后台侧栏。
- [x] `AC-138-06`: 1v1 对决动效彻底清退几何矢量圆环与矢量粗线光束，实装 4 幅手绘飞白泼墨贴图去底合成；岳飞立绘按年代与阶位实现「少年布衣 ➔ 23 岁无须青年小校 ➔ 绍兴蓄须统帅」全界面无缝演进，并完成双尺寸实机强刷逐屏目视验收。
