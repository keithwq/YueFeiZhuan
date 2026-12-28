# SPEC-130: 太阁级宋刻武谱竖版秘技札重铸（北宋水墨枪势牌画 + 竖排题签 + 单字古篆势印）

- **Spec ID**: `SPEC-130`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-126`
- **Code Targets**: `assets/cards/card_spear_thrust.jpg`, `assets/cards/card_spear_guard.jpg`, `assets/cards/card_spear_feint.jpg`, `src/engine/prologue_and_progression.js`, `src/ui/prologue_story_view.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_130.test.mjs`

## 1. 范围与目标（Scope）

以《太阁立志传》出品人与美术总监标准，彻底砸毁周同试枪底部的 3 个纯 CSS 横扁方框按钮，立起全游戏第一套真正的**「宋刻武谱竖版秘技札」**母版：
1. **三幅专属北宋 2:3 竖版枪势牌画实盘入库**：
   - `assets/cards/card_spear_thrust.jpg`（直刺 · 破风红缨白蜡枪直刺）
   - `assets/cards/card_spear_guard.jpg`（立定 · 苍松磐石横枪稳守）
   - `assets/cards/card_spear_feint.jpg`（虚晃 · 寒梅残雪回马游龙）
2. **彻底重构为 2:3 瘦长竖版秘技札形制（靠画认招、去网页胶囊与居中三行字）**：
   - 全幅北宋枪势插画铺满札面主体（>= 75% 视觉比重），人眼 0.2 秒凭画直觉认招。
   - **左上古籍竖排宣纸题签（`.fuda-title-strip`）**：`writing-mode: vertical-rl` 竖写招名（`直刺` / `立定` / `虚晃`），彻底废除居中大号 HTML 标题。
   - **右上单字古篆势印（`.fuda-stance-chop`）**：朱砂 `攻` / 青玉 `守` / 鎏金 `虚` 迷你方印，彻底废除 Bootstrap 彩色圆角胶囊。
   - **底缘极简淡墨赭金落款（`.fuda-footer-edge`）**：仅以克制淡墨赭金小字落款 `破守` / `破虚` / `破攻`，零冗长副标题，悬停如古籍秘技札从案头轻轻抽起生辉。

## 2. 接口与数据契约（契约）

- `WOOD_SPEAR_MOVES` 每项新增：`artSrc`（指向 `assets/cards/card_spear_*.jpg`）、`sealChar`（`攻` / `守` / `虚`）、`counterWord`（`破守` / `破虚` / `破攻`），保留 `stanceTag` / `stanceLabel` / `shortCue` 向后兼容。
- `prologue_story_view.js` 使用 `.song-fuda-card` + `.fuda-art-img` + `.fuda-title-strip` + `.fuda-stance-chop` + `.fuda-footer-edge` 渲染竖版宋画秘技札。

## 3. 硬性不变量（不变量）

1. **真牌画占主体**：每张秘技札必须加载真实 `<img>` 北宋枪势牌画（实盘文件存在、`naturalWidth > 0`），严禁退回纯色 CSS 空框。
2. **竖版古籍比例与竖排题签**：牌面实测高度必须严格大于宽度（`height > width * 1.25`），招名采用竖排题签（`writing-mode: vertical-rl`）。
3. **零旧底线回退**：零 `<svg>`、零中文伪斜体、零 `卖破绽`、宽/窄双视口（`1280×720` 与 `860×720`）三札完整入画零裁切零重叠。

## 4. 异常与边界场景（边界）

- `860×720` 窄屏下三张竖版秘技札仍并排优雅呈扇形展开，不裁底边、不挡人物气势条、不遮周同起势签。

## 5. 可执行验收标准（验收）

- [x] `AC-130-01`: 三幅专属北宋竖版枪势牌画（`card_spear_thrust.jpg` / `card_spear_guard.jpg` / `card_spear_feint.jpg`）实盘就位并完整绑定至 `WOOD_SPEAR_MOVES`。
- [x] `AC-130-02`: 周同试枪底部彻底废除横扁纯色三行居中卡片，升级为竖版全画幅宋刻秘技札（`.song-fuda-card` + `.fuda-art-img` + 竖排题签 `.fuda-title-strip` + 单字篆印 `.fuda-stance-chop` + 底缘 `破守/破虚/破攻`）。
- [x] `AC-130-03`: 零 `<svg>`、零中文伪斜体、零 `卖破绽`，与现有 25 份 Spec 全量兼容。
- [x] `AC-130-04`: `http://127.0.0.1:5179/` 实机 `1280×720` 与 `860×720` 验收三张竖版秘技札实测纵横比 `height > width * 1.25`、三幅牌画零破图、悬停不重叠，并高分截屏复核。
