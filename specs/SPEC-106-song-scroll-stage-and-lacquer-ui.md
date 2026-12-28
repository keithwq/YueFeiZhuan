# SPEC-106: 85% 宋画长卷舞台、收纳式素绢天青经折书匣 UI 与四级 `AssetResolver`

- **Spec ID**: `SPEC-106`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-101`, `SPEC-102`, `SPEC-103`, `SPEC-104`, `SPEC-105`
- **Code Targets**: `index.html`, `src/ui/song_scroll_theme.css`, `src/ui/asset_resolver.js`, `src/ui/world_scroll_canvas.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/tactical_hex_12x8_view.js`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_106.test.mjs`

## 1. 范围与目标（Scope）

以北宋院体宋画美学重铸前端呈现层，打通 `http://127.0.0.1:5179` 完整可玩闭环：
- **包含**：85% 干净宋画活画长卷主视野 + 按需展开的收纳式素绢天青经折书匣面板、`AssetResolver` 四级资产解析器（直出 `assets/art_manifest.json` 的具名英雄 WebP、原型母版 WebP、`evt_huangtiandang.webp`、`2400×2000` 走廊专幅《千里江山》青绿绢本舆图及 4 张 `tac_bg_*` 战场山水图）、缺图统一「仿古熟绢底纹 + 宋刻楷书/瘦金题跋 + 朱砂篆印」高雅占位、四大场景舞台无缝切换（走廊山河行脚卷 ↔ 北宋实体建筑城坊与室内舞台 ↔ `7+2` 竖版秘技札对决舞台 ↔ `12×8` 真六角山水战棋盘）、瓦舍茶肆众创粉壁/种子码卷匣、两步一屏一事立志入世开局流程、以及复用 [song_audio_synth.js](file:///d:/games/岳飞传/src/ui/song_audio_synth.js) 的五声音阶宋调雅乐/战鼓触发。
- **不包含**：新增 npm 依赖或后端服务（全栈零运行时依赖，继续通过 `scripts/serve_web_sandbox.mjs` 提供本地服务）。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/asset_resolver.js`
- `loadArtManifest(manifestUrl = './assets/art_manifest.json')`：加载并索引全部已产出 WebP 与地图底图资源。
- `resolvePortraitAsset(character, manifest)`：严格执行四级解析：
  1. 具名英雄 WebP（如 `hero_yue_fei.webp`、`hero_liang_hongyu.webp`、`hero_li_qingzhao.webp`、`hero_wanyan_zongbi.webp` 等）；
  2. 职业/身份原型 WebP（如 `arch_medical_saint.webp`）；
  3. 服饰母卡参考映射提示（不直接暴露未裁切母图）；
  4. **高雅熟绢题跋占位**（返回 `{ kind: 'silk_plaque', title, courtesy, sealText, factionTint }`，由 CSS/DOM 渲染「仿古熟绢 + 宋刻题跋 + 朱砂篆印」，**永久零几何小人 SVG**）。
- `resolveEventScrollAsset(eventId, manifest)` & `resolveBattleBackdrop(templateId)`：直出 `evt_huangtiandang.webp` 与 `assets/map/tac_bg_*_hd.jpg`，缺失时回退熟绢题跋横幅。

### 2.2 舞台视图与收纳书匣组件
- `index.html` & `src/ui/song_scroll_theme.css`：
  - 主舞台容器 `#song-stage-viewport` 默认占据 **>= 85% 视口面积**（顶条极简半透古绢水墨时空/位置/盘缠气力题跋 + 右侧收纳式素绢天青经折书匣抽屉，平时收拢不遮挡画卷；底部切换签随当前据点形制显示 `山河行脚` 与 `城内 / 寨内 / 关内 / 津内 / 津市`）。
  - 严格禁用现代科技感暗蓝渐变、纯白 SaaS 网页表单卡片、压抑黑底框、霓虹边框与任何几何火柴人/小人 `<svg>`。
- `src/ui/world_scroll_canvas.js`：`2400×2000` 走廊专幅《千里江山》青绿绢本舆图拖拽/缩放、15 节点手绘北宋城塞与五方旌旗精灵、无括号纯净宋画题签避让、战云水墨迷雾遮罩、主角行辕旗标与按天水陆古道行脚动画。
- `src/ui/settlement_and_duel_views.js`：
  - 昼夜四时辰色温流转的北宋 2.5D 实体建筑城坊全景与全屏宋画室内立绘舞台；
  - 瓦舍茶肆众创粉壁、AI 说书人可选配置抽屉与 `YJ1:` 话本种子码粘贴/拓印面板；
  - `7+2` 竖版秘技札对决与把柄被动威慑/当庭引爆交互。
- `src/ui/tactical_hex_12x8_view.js`：`12×8` 真·正六角山水快战棋 Canvas/底部军令条（挂载 `tac_bg_*_hd.jpg` 战场底图、六角格高亮、军令印、山水活机关触发与孤骑斩旗入口）。
- `src/ui/lacquer_cabinet_app.js`：前端总控应用（双剧本立志入世开局、书匣抽屉切换、存档导出/导入、临终托孤传承弹窗与 `song_audio_synth.js` 音效联动）。

## 3. 硬性不变量（不变量）

1. **85% 干净宋画舞台占比**：在默认大地图与城内浏览态（书匣收纳时），常驻 HUD 遮挡面积不得超过视口 `15%`，且 `1280×720` 与 `860×720` 视口下零裁切、零外层滚动条溢出。
2. **零廉价几何小人 SVG**：全前端代码与 DOM 中严禁出现任何几何矢量人物肖像 SVG；缺图一律走熟绢题跋篆印占位。
3. **零死链与零控制台报错**：本地服务 `http://127.0.0.1:5179` 打开首屏并走完开局 → 行脚 → 入城/入寨/登津昼夜 → 茶肆众创 → 1v1 博弈 → `12×8` 快战棋链路，控制台 `console.error` 与 `pageerror` 为 0，图片 `naturalWidth === 0` 破图数为 0。
4. **真接线前端（Anti-Dead-Wiring）**：页面上每一个交互动作均须真实调用 `SPEC-101..105` 引擎并即时反映状态变更，严禁空壳 Toast。

## 4. 异常与边界场景（边界）

- **静态清单加载延迟/单图 404**：任意图片加载失败触发 `onerror` 时，立即无闪烁降级为熟绢题跋篆印占位，不留浏览器裂图图标。
- **浏览器音频自动播放策略**：`song_audio_synth.js` 仅在首次用户点击交互后解锁 `AudioContext`，静默捕获浏览器策略拒绝而不抛未捕获异常。
- **窄屏/小窗口缩放**：`860×720` 以上视口下书匣自动收起为单列抽屉，不压扁六角战棋或遮死操作按钮。

## 5. 可执行验收标准（验收）

- [x] `AC-106-01`: `AssetResolver` 正确索引 `assets/art_manifest.json` 并在实机界面直出至少 9 张英雄 WebP 立绘与 `evt_huangtiandang.webp`、`2400×2000` 走廊山河舆图；缺图人物/建筑 100% 渲染为「仿古熟绢 + 宋刻题跋 + 朱砂篆印」占位且全仓零几何小人 SVG。
- [x] `AC-106-02`: 默认浏览态主画卷舞台占比 ≥ 85%，收纳式素绢天青经折书匣可流畅展开/收起（人脉/修为/公私账/邸报/茶肆众创/存档），在 `1280×720` 下零布局裁切。
- [x] `AC-106-03`: 实机打通 1126/1134 双剧本与男女自创开局 → 大地图按天行脚 → 昼夜进出聚落抓把柄与公案 → 瓦舍茶肆粉壁与话本种子码 → 7+2 卡牌把柄引爆 → `12×8` 活机关与孤骑斩旗 → 薪火传承完整交互闭环，且均真接线至底层引擎。
- [x] `AC-106-04`: `http://127.0.0.1:5179` 静态服务（含 `.webp/.webm` MIME）与真实浏览器实机验收零 `console.error`、零 `pageerror`、零破图，且 `song_audio_synth.js` 正常挂载响应。
