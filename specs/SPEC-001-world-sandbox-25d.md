# SPEC-001: 2.5D 斜视大沙盘与无缝大小地图镜头

- **Spec ID**: `SPEC-001`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-003`
- **Code Targets**: `src/data/world_geography.js`, `src/ui/sandbox_map_canvas.js`, `src/ui/app_main.js`, `index.html`, `src/ui/styles.css`

## 1. 范围与目标（Scope）

定义《岳飞传：千里江山 × 三国志14》的 2.5D 战略大沙盘渲染、交互操控、顶栏与全画幅战术舞台同屏叠合布局，以及大小地图滚轮无缝切换契约。

## 2. 接口与数据契约（契约）

- **世界坐标系**：`MAP_WORLD_W = 2400`，`MAP_WORLD_H = 2000`，`PROJ_PAD = 80`，与 `./assets/map/san11_shanhe_relief_hd.jpg` 零像素误差对齐。
- **城池与热点**：
  - `CITIES_254` 包含 254 座城池（`{ id, index, name, x, y, tier, faction, spriteKey, population, garrison, grain, gold, isCapital }`），涵盖 10 大势力 `FACTIONS`。
  - `BATTLE_SCENARIOS` 固定提供 4 处剧本热点：`xianrenguan_pass`（仙人关山隘战）、`huangtiandang_river`（黄天荡江河渡战）、`huanghe_frozen`（冬腊黄河冰河战）、`kaifeng_siege`（开封府州城攻坚战）。
- **DOM 舞台契约**：
  - 顶栏 `#top-bar` 固定 `50px`，含 4 个剧本快捷切战按钮、`#btn-restore-battle` 重返按钮、纪年 `#era-clock` 与城池/粮道态势 `#hud-cities` / `#hud-supply`。
  - 主舞台 `#workspace` 与战术容器 `#tactical-modal.modal-backdrop` 均全画幅停靠 `inset: 50px 0 0 0`（无黑底居中弹窗）。
- **镜头与逆投影接口**（`SandboxMapController`）：
  - 默认 `pitchDeg = 26`，范围 `[0, 45]`，默认 `scale = 1.08`，远山烟岚渐变防黑边。
  - `screenToWorld(sx, sy)` 必须以 `wy = centerY + (sy - h * 0.5) / (scale * Math.cos(pitchRad))` 计算逆投影；`worldToScreen(wx, wy)` 为其严格逆函数。
  - `setMinimizedBattleSession(session)` 控制后台挂起合战的脉冲信标显示。
- **操控映射**：
  - 全局拦截 `contextmenu`（`preventDefault()`）。
  - 鼠标右键（及左键拖拽）平滑平移视角；按住 `Shift + 右键` 上下拖动在 `0°–45°` 无级调节 `pitchDeg`。
  - 在交战热点或挂起合战信标处滚轮放大 `scale >= 2.65`（或双击信标）自动俯冲切入 16×12 战场；在战场内滚轮缩小 `< 0.76x` 调用 `minimizeToWorldMap()` 无缝退回大沙盘并保留后台合战。
- **调试句柄**：挂载 `window.__YUEFEI_APP__`（含 `state`, `sandboxCtrl`, `tacticalCtrl`, `launchScenario`, `dispatchPlayerAction`）。

## 3. 硬性不变量（不变量）

- **反向竖直立牌补偿（Upright Billboarding）**：地表层施加纵向斜视压缩 `ctx.scale(scale, scale * pitchCos)`，而 `_drawSan11WalledCity`、`_drawStrategicLandmark`、`_drawMarchingArmyBanner`、`_drawHotspotBeacon` 内部必须局部乘回 `ctx.scale(1, 1 / pitchCos)`，保证 3D 宋城（+20% 放大）与微缩军阵垂直矗立。
- **高清资产完整性**：`san11_shanhe_relief_hd.jpg`、`san11_iso_sprites_hd.png/.json`、`san11_tactical_sprites_hd.png/.json` 及 4 张 `tac_bg_*_hd.jpg` 共 9 份资产在浏览器中 `naturalWidth > 0`。
- **零外部运行时依赖**：仅使用原生 HTML/CSS/Canvas/ESM 与 `scripts/serve_web_sandbox.mjs`（默认监听 `127.0.0.1:5179`）。

## 4. 异常与边界场景（边界）

- 镜头缩放严格钳制在 `[0.55, 3.15]`、俯仰角钳制在 `[0°, 45°]`、中心点钳制在 `[120, MAP_WORLD_W - 120]` / `[120, MAP_WORLD_H - 120]`，防止移出画幅黑屏。
- 图像加载失败时不抛未捕获异常，保留渐变/几何兜底绘制。

## 5. 可执行验收标准（验收）

- [x] `AC-001-01`: `world_geography.js` 严格维护 `2400×2000` 世界坐标系与 254 座城池完整数据。
- [x] `AC-001-02`: `assets/map/` 全部 9 份超采样图集与 JSON 就位并在浏览器内成功解码（`naturalWidth > 0`）。
- [x] `AC-001-03`: 屏蔽右键菜单，右键拖拽平滑平移视角，`Shift+右键` 在 `0°–45°` 无级调节 2.5D 俯仰角。
- [x] `AC-001-04`: 大地图交战热点滚轮放大 `>= 2.65x` 无缝俯冲切入 16×12 战场，战场内滚轮缩小 `< 0.76x` 拉升退回并置 `minimizedToWorldMap = true`，再次推近热点重返原战局。
