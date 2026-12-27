# SPEC-113: 宋刻字体排版体系与去网页化笔墨交互重铸

- **Spec ID**: `SPEC-113`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-26`
- **Depends On**: `SPEC-111`, `SPEC-112`
- **Code Targets**: `src/ui/prologue_story_view.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_113.test.mjs`

## 1. 范围与目标（Scope）

彻底消除「背景是宋画、前景文字与交互控件却是 Web 表单盒子与粗糙排版（油水分离）」的观感割裂：
- **包含**：
  - **三层宋刻字形与去伪斜体排版体系（根治图 3、图 4）**：建立 `--font-display`（宋刻厚重题签体）、`--font-body`（清晰正文宋刻体）、`--font-kai`（楷体旁白/独白体）三层字体规范；全站 CSS 彻底清零中文 `font-style: italic`；将时空坐标从拥挤的底部字幕堆叠中解放，升级为画面左上角**宋画题跋式卷首铭牌（`.scene-location-plate` + 朱砂年号方印）**；将对话区重构为**说话人漆签 + 渐隐金线分隔 + 清晰大字对白 + 独立楷体旁白条**三层舞台排版。
  - **去塑料框水墨交互重铸（根治图 1、图 2）**：
    - 标题画卷主菜单废除红/黑/土黄实心圆角框按钮（`.song-btn-cinnabar` / `.song-btn-gold`），重铸为**无硬边框羽化淡墨长带（`.title-ink-item`）+ 朱砂微印落款 + 细金丝渐隐线 + 悬停墨韵金光横扫**；
    - 序章剧情选项废除「土黄主 CTA vs 暗灰次按钮」表单分化，重铸为**同等雅致的羽化墨签长条（`.ink-choice-slip`）+ 左侧朱砂菱印笔锋**。
  - **宋式雕木酒招路牌与平视村巷底图（根治图 5）**：
    - 霜晨村巷（`tangyin_village`）废除俯视战术山图 `tac_bg_mountain_pass_hd.jpg`，改用平视宋画寒江村落底图 `scene_xuyi_reed_ferry.webp`（周同草堂演武场对应 `scene_ezhou_camp.webp` 霜雪校场）；
    - 村巷地点选择废除半透明黑盒子 + 1px CSS 红方框，重铸为**乌木漆纹雕框木匾（`.plaque-wood-sign`，叠加 `ui_lacquer_grain.webp` 与内凹双线木框 + 实心朱砂篆印）**，未开放态采用**实底霜雾闭户木牌**，杜绝 `opacity: 0.52` 透出背景杂物的廉价感。
- **不包含**：不修改并行 `SPEC-109` 锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/song_scroll_theme.css`
- 字体变量契约：
  - `--font-display`: 优先 `Source Han Serif SC Heavy` / `Noto Serif SC` / `Songti SC` / `STZhongsong` / `KaiTi`
  - `--font-body`: 优先 `Noto Serif SC` / `Source Han Serif SC` / `Songti SC` / `STSong` / `FangSong`
  - `--font-kai`: 优先 `STKaiti` / `KaiTi` / `Kaiti SC` / `FangSong` / `Noto Serif SC`
- 严禁全样式表出现任何 `font-style: italic`。
- 新增去网页化笔墨交互类：`.title-ink-menu` / `.title-ink-item`、`.ink-choice-list` / `.ink-choice-slip`、`.scene-location-plate`、`.subtitle-speaker-row` / `.subtitle-narration-aside`、`.plaque-wood-sign` / `.plaque-wood-sign.shuttered`。

### 2.2 `src/ui/prologue_story_view.js`
- `renderTitleScroll` 保留 `#btn-title-new`、`#btn-title-continue`、`#btn-title-era` 节点与事件接线，改用 `.title-ink-item` 无框水墨菜单项。
- `renderPrologueStage` 全部剧情幕采用左上角 `.scene-location-plate` 宋画题跋铭牌、独立楷体旁白区 `.subtitle-narration-aside`、同等雅致的 `.ink-choice-slip` 对话长签，以及 Act 2 平视村巷与 `.plaque-wood-sign` 雕木路牌。

## 3. 硬性不变量（不变量）

1. **零中文伪斜体**：全站 `song_scroll_theme.css` 不允许出现 `font-style: italic`。
2. **零塑料实心表单按钮污染叙事**：标题主菜单与序章剧情选项严禁使用 `.song-btn-cinnabar` / `.song-btn-gold` 实心圆角矩形按钮。
3. **零俯视地图冒充平视村巷 & 零廉价半透禁用卡片**：村巷场景使用平视宋画底图，未开放木牌保持不透明霜木质感。
4. **既有契约零退化**：全仓零 `<svg>`，与并行 `SPEC-109` 零锁冲突，11 份既有 Spec 全绿通过。

## 4. 异常与边界场景（边界）

- **低分辨率 / 窄屏回退**：`<= 760px` 视口下左上角 `.scene-location-plate` 与底部 `.theatrical-subtitle-bar` 自动收缩边距，确保不遮挡立绘头部与木牌交互区。
- **减弱动效无障碍**：`prefers-reduced-motion: reduce` 下禁用文字淡入位移与悬停扫光过渡。

## 5. 可执行验收标准（验收）

- [x] `AC-113-01`: `src/ui/song_scroll_theme.css` 定义 `--font-display`/`--font-body`/`--font-kai` 三层宋刻字形变量且全文件零 `font-style: italic`；`src/ui/prologue_story_view.js` 启用左上角 `.scene-location-plate` 宋画题跋与独立楷体旁白 `.subtitle-narration-aside`。
- [x] `AC-113-02`: 标题画卷主菜单升级为无硬边框羽化水墨长带 `.title-ink-item`（严禁实心 `.song-btn-cinnabar`/`.song-btn-gold` 矩形块），保留 `#btn-title-new`/`#btn-title-continue`/`#btn-title-era` 全链路接线。
- [x] `AC-113-03`: 序章剧情选项升级为同等地位的羽化墨签 `.ink-choice-slip`（严禁主黄次黑表单按钮分化），保持全部 `data-p-act` 交互闭环。
- [x] `AC-113-04`: 霜晨村巷切换为平视宋画 `scene_xuyi_reed_ferry.webp` 并重铸为雕框乌木漆纹木匾 `.plaque-wood-sign`（未开放态 `.shuttered` 不透明霜木质感，无 `opacity: 0.52`），实机浏览器 `1280×720` 全五处对比图验收零报错、零裁切、零 `<svg>`。
