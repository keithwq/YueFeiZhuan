# SPEC-119: 真实人类视觉四通道空间分离：旁白浮景、独白贴身与对话定向卷轴

- **Spec ID**: `SPEC-119`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-26`
- **Depends On**: `SPEC-114`
- **Code Targets**: `src/ui/prologue_story_view.js`, `src/ui/song_scroll_theme.css`, `scripts/tests/spec_119.test.mjs`

## 1. 范围与目标（Scope）

彻底根除「旁白、内心独白与角色对话全挤在同一个底部黑栏里导致人类视觉混淆」的单槽位堆砌问题，依据已写入 `AGENTS.md` 的**「真实人类视觉通道分离铁律」**，建立 0.2 秒扫屏即可直观分辨的四通道空间与视觉形态分离：
1. **通道 A · 旁白（Narration）**：彻底撤出底部对话黑栏，改为**悬浮于宋画中景/上中景的居中羽化墨带诗行（`.narration-floating-stage` + `.narration-floating-ribbon`）**，底部全幅透出宋画，居中大字距清雅楷体，一眼即辨“镜头在交代环境与过渡”。
2. **通道 B · 少年内心独白（Inner Thought）**：同样撤出底部对话黑栏，改为**紧贴左侧少年岳飞立绘身侧中景浮现的轻盈心念浮语（`.thought-whisper-panel`）**，柔和淡墨雾底、无硬边框、无引号，一眼即辨“少年心里的念头”。
3. **通道 C · 角色开口对话（Spoken Dialogue）**：独占底部**雕框乌木错金定向对话卷（`.dialogue-scroll-box`）**，依据左右发言人分别点亮左青金（`.from-left`）或右暖朱（`.from-right`）方向光边与明晰象牙白宋刻正文，一眼即辨“某侧活人正在开口说话”。
4. **通道 D · 互动抉择（Choice）**：居中悬浮水平羽化水墨对白条（`.stage-choice-constellation` + `.dialogue-ink-ribbon`）。

- **不包含**：不触碰并行 `SPEC-109` 锁定的 `assets/art_manifest.json`、`src/ui/asset_resolver.js` 与 `scripts/tests/spec_109.test.mjs`。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/prologue_story_view.js`
- `beat.kind === 'narration'`：不渲染 `.theatrical-subtitle-bar`，改在中景渲染 `.narration-floating-stage`（有立绘在场时自动上移 `.above-actors` 避让立绘，无立绘时居中悬浮）。
- `beat.kind === 'dialogue' && beat.isInnerThought`：不渲染 `.theatrical-subtitle-bar`，改在 `.theatrical-actors-layer` 中紧邻少年立绘右侧渲染 `.thought-whisper-panel`。
- `beat.kind === 'dialogue' && !beat.isInnerThought`（及 `beat.kind === 'hub'`）：在底部渲染 `.theatrical-subtitle-bar.dialogue-scroll-panel` 内嵌雕框 `.dialogue-scroll-box`（附带 `.from-left` / `.from-right` 方向光边）。

### 2.2 `src/ui/song_scroll_theme.css`
- 新增 `.narration-floating-stage` / `.narration-floating-ribbon`、`.thought-whisper-panel`、`.dialogue-scroll-box`（`.from-left` / `.from-right`），三者在屏幕垂直坐标、容器几何边框、文本对齐与色温上形成鲜明前注意视觉区分。

## 3. 硬性不变量（不变量）

1. **旁白与对话绝不同槽**：`narration` 拍与 `isInnerThought` 拍严禁渲染 `.theatrical-subtitle-bar` 底部黑栏。
2. **三者视觉一目了然**：旁白居中悬浮无框羽化带、内心独白贴身轻雾无框浮语、角色对话底部雕框定向卷轴，三者空间位置与容器形态完全不同。
3. **既有契约零退化**：零 `<svg>`、零中文伪斜体、与并行 `SPEC-109` 零锁冲突、全部 17 份既有 Spec 保持 100% PASS。

## 4. 异常与边界场景（边界）

- **双人同框时的动作旁白（如 `mother_stitch_coins`）**：`.narration-floating-stage.above-actors` 自动悬浮于画面上方开阔区域（`top: 15%`），与左右立绘及桌案保持清晰距离零遮挡。

## 5. 可执行验收标准（验收）

- [x] `AC-119-01`: `narration` 拍彻底撤出底部对话栏，改在画面中景/上中景渲染居中羽化墨带 `.narration-floating-stage` + `.narration-floating-ribbon`（含双人同框时的 `.above-actors` 避让）。
- [x] `AC-119-02`: `isInnerThought` 少年内心独白拍彻底撤出底部对话栏，改在左侧少年立绘身侧渲染轻盈心念浮语 `.thought-whisper-panel`。
- [x] `AC-119-03`: 角色开口对话独占底部雕框定向对话卷 `.dialogue-scroll-box`（`.from-left` / `.from-right` 方向光边），与旁白/独白形成截然不同的空间与器物区分。
- [x] `AC-119-04`: `http://127.0.0.1:5179/` 实机 `1280×720` 逐通道实测旁白、内心独白与母亲开口对话三帧坐标与视觉容器完全分离，零遮挡、零报错、零 `<svg>`。
