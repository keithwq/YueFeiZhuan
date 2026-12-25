# 《岳飞传：山河百业志》Antigravity 接力实装任务单（V4.6 三国志一体化满屏 2.5D 斜视无缝镜头 × 千里江山六角涂色平衡兵站系统）

## 一、 已随包交付的成品资产与源码清单（解压 `yuefei_antigravity_handoff_pack.zip` 即可直接覆盖）
1. **`assets/map/`（共 9 份 4 倍超采样高清资产，直接拷入项目 `D:\games\岳飞传\assets\map\`）**
   - 大地图 V4.5 真 2.5D 千里江山资产：`san11_shanhe_relief_hd.jpg` (`3000×2500`)、`san11_iso_sprites_hd.png` (`1280×640`, +20% 放大版 3D 宋城/梯田/五人军阵)、`san11_iso_sprites_hd.json`。
   - 局部 `16×12` 战术战场高清资产：
     - `san11_tactical_sprites_hd.png` + `san11_tactical_sprites_hd.json`（`1920×560`，12列×4行每帧 `160×140`，含八大历史兵种宋/敌双色×南/北三维视角共 32 枚多人微缩军阵 + 五槽雄关 3D 工事 + 完好/破门瓮城谯楼 + 竹木浮筏 + FBM 烈焰火海 + 霹雳炮破冰寒渊共 43 枚零黑晕 3D 模型）；
     - 四态真 2.5D《千里江山图》战场底图（`1600×1200`）：`tac_bg_mountain_pass_hd.jpg`、`tac_bg_river_crossing_hd.jpg`、`tac_bg_frozen_river_hd.jpg`、`tac_bg_walled_siege_hd.jpg`。
2. **`staged_src/ui/tactical_board_16x12.js`** -> 直接覆盖 `src/ui/tactical_board_16x12.js`（已内置错行正六角 Canvas 涂色、金色兵站虚线、宋画 SVG 立绘阵型横牌、`●●●` 行粮珠、右上角斜切战法特写 Cut-in、`32°` 满屏 2.5D 斜视镜头、右键拖拽平移、`Shift+右键` 调俯仰角及滚轮 `<0.76x` 无缝拉升回大沙盘）。
3. **`staged_src/ui/tactical_san14_25d_patch.css`** -> 追加合并至 `src/ui/styles.css` 末尾（废除黑底居中弹窗、全屏贴合主地图舞台、`perspective(1280px)` 2.5D 斜视与反向立牌补偿样式）。

## 二、 Antigravity 需核对并补齐的 3 项代码衔接点
### 1. `src/engine/tactical_battle_16x12.js`（核对若新电脑尚未同步四重平衡兵站引擎则按以下契约实装）
导出并接入 `tactical_board_16x12.js` 已调用的 5 个接口：
- `TROOP_SAN14_FORMATION_MAP`：`{ buren_heavy_infantry: '方圆', mazha_shock_infantry: '鱼鳞', shenbi_crossbowmen: '雁行', beiwei_heavy_cavalry: '锋矢', jurchen_tiefutu_cavalry: '铁浮屠', xixia_tieyaozi_cavalry: '钩行', steppe_light_cavalry: '长蛇', paddle_wheel_navy: '楼船' }`。
- `getHexNeighborAtEdge16x12(row, col, edgeIndex)` / `getHexNeighbors16x12(row, col)`：奇偶行错位半格（偶行右移 `+0.5`）的 6 邻格拓扑（边序 `0..5` 对应 `SE, SW, W, NW, NE, E`：偶行 `[[1,1],[1,0],[0,-1],[-1,0],[-1,1],[0,1]]`，奇行 `[[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[0,1]]`）。
- `paintHexTerritoryAround(session, side, row, col, paintNeighbors)` & `getTerritoryControlSummary(session)`：开战时初始化攻方 `1..2` 行、守方 `11..12` 行及驻军周边涂色；`moveTacticalUnit` 沿 `dest.path` 实时涂色并返回 `paintedCount` 与 `newlyCutEnemyCount`。
- `evaluateSan14SupplyLines(session)`（**四重兵站体感平衡定案**）：
  1. **防老鼠骑偷格**：六角 BFS 回连本阵底行或友方羊马塞/城门时，若敌涂色截断格周边 2 格敌军总兵力 `< Math.max(1500, Math.round(unit.troops * 0.35))`，判定为 `supplyStatus = 'harassed_unbroken'`（保留补给线，不断粮！）；车船在江河格恒为 `'water_self_sufficient'`。
  2. **随军行粮缓冲（`●●●`）**：常规兵种 `maxFieldRations = 2`，背嵬重骑/西夏铁鹞子/大车船 `maxFieldRations = 3`；重兵真正截断后先进入 `'ration_buffer'`，在 `advanceTacticalRound` 每回合仅扣 `1` 珠，期间 **100% 满战力零减益**。
  3. **禁强制混乱罚站**：行粮归零进入 `'exhausted'`，**绝不写入 `disordered` 或 `immobilizedTurns`**（玩家 100% 保有走位与出招权），仅 `executeTacticalAttack` 攻击乘 `0.80`（`-20%`）、`advanceTacticalRound` 每回合士气 `-12`（保底 `35`）且暂停 `+5` 自然回气；反之 `'supplied'` / `'water_self_sufficient'` 且驻己方涂色格防守时 `rawDef *= 1.10`（`+10%` 涂色协防）。
  4. **【因粮于敌】反哺**：在 `executeTacticalAttack`（击溃敌营）、`attackFortificationOrGate`（摧毁工事或破城门）、`executeVanguardDuel`（阵前斩将获胜）时调用 `triggerForageFromEnemy`，当场回补 `fieldRations = Math.min(maxFieldRations, fieldRations + 2)`、士气 `+18`、反涂周边六角格并返回 `foragedFromEnemy: true`。

### 2. `src/ui/sandbox_map_canvas.js` & `src/ui/app_main.js`（大沙盘 2.5D 斜视、右键拖视角与大小地图滚轮无缝联动）
- **屏蔽右键白框并启用右键拖拽 + `Shift+右键` 调 2.5D 俯仰角**：
  - 在 `SandboxMapController._bindEvents()` 中绑定 `this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())`；
  - `mousedown` 同时支持右键（`e.button === 2`）与左键拖拽平移视角；按住 `Shift + 右键` 上下拖动实时调节大沙盘 `this.pitchDeg`（默认 `26°`，范围 `0°–38°`，`pitchCos = Math.cos(this.pitchDeg * Math.PI / 180)`）；
  - 在 `render()` 中地表图层施加纵向斜视压缩 `ctx.scale(this.scale, this.scale * pitchCos)`，而 `_drawSan11WalledCity`、`_drawStrategicLandmark`、`_drawMarchingArmyBanner` 内部局部乘回 `ctx.scale(1, 1 / pitchCos)` 实现 **立牌垂直矗立（Upright Billboarding）**；同步在 `screenToWorld()` 与 `centerOnCity()` 将 `wy` 除以 `pitchCos` 确保鼠标拾取 `0.00px` 零误差。
- **大小地图滚轮无缝推拉切换**：
  - 当 `tacticalCtrl.minimizedToWorldMap === true`（玩家从局部合战滚轮后拉缩回大沙盘）时，大沙盘在对应交战城池/关隘上方绘制闪烁金红交战信标 `★ 合战进行中（滚轮推近重返战场）`；
  - 在 `SandboxMapController` 的 `wheel` 放大事件中，若鼠标对着该交战热点（或前线可开战城关）推近至 `this.scale >= 2.65`，自动调用 `app.tacticalCtrl.restoreFromWorldMap()` 平滑潜入局部 2.5D 六角战场！

### 3. 回归测试与实机验收
1. 在 `scripts/verify_web_ui.mjs` 新增 `[Suite 15]` 校验：错行正六角坐标几何、`<35%` 防游骑偷格不断粮、`●●●` 行粮缓冲零减益、行粮耗尽不强制混乱仅软减益、【因粮于敌】补粮 `+2` 反涂，以及 `TacticalBoard16x12Controller` 2.5D 镜头/斜切特写挂载。
2. 运行 `node ./scripts/verify_full_suite.mjs` 确保全套套件 **100% PASS** 且存档峰值 `< 500 KB`。
3. 启动 `node ./scripts/serve_web_sandbox.mjs`（端口 `127.0.0.1:5179`）唤起浏览器实机体验。
