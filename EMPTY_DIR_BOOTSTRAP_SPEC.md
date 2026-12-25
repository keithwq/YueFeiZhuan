# 《岳飞传：千里江山 × 三国志14》新电脑空目录冷启动 & 原仓迁移双模规范

## 模式说明
1. **模式 A（已从旧电脑拷入原 `D:\games\岳飞传` V2.0 底盘后叠加）**：
   - 将 `assets/map/*` 覆盖至 `assets/map/`；
   - 将 `staged_src/ui/tactical_board_16x12.js` 覆盖至 `src/ui/tactical_board_16x12.js`；
   - 将 `staged_src/ui/tactical_san14_25d_patch.css` 合入 `src/ui/styles.css`；
   - 按 `ANTIGRAVITY_HANDOFF_SPEC.md` 核对 `src/engine/tactical_battle_16x12.js` 四重平衡兵站、`src/ui/sandbox_map_canvas.js` 与 `src/ui/app_main.js` 大小地图滚轮无缝切换 + 2.5D 斜视 + 右键拖视角，跑通 `node ./scripts/verify_full_suite.mjs` 并启动 `127.0.0.1:5179`。

2. **模式 B（旧电脑不在手边，直接在空目录从零构建完整可玩工程）**：
   - 直接基于包内已就绪的 `assets/map/*`（9 份 4× 超采样千里江山大地图与 16×12 战术高清图集）、`seed_data/cities_254_wgs84.json`（与 `3000×2500` 底图零像素误差对齐的 254 座宋金西夏大理草原城池坐标与阵营分级）、`seed_data/yuefei_verified_officers_2030.json`（2,030+ 史实武将五维、相性、特技与列传）以及 `staged_src/ui/tactical_board_16x12.js`（已完整写好的 16×12 千里江山×三国志14六角涂色与 2.5D 斜视战术视图器）：
   - 构建标准模块化目录：
     - `index.html` + `src/ui/styles.css`（全画幅 `#workspace` + 无弹窗全屏停靠 `#tactical-modal` `inset: 50px 0 0 0`）
     - `src/data/personages_combat.js` & `src/data/economy_logistics.js` & `src/data/world_geography.js`（导出 `TROOP_TYPES_16X12` 八大史实兵种、`PASS_FORTIFICATION_SLOTS` 五大关塞工事、254 城拓扑与岳飞/韩世忠/吴玠/宗泽/完颜宗弼等核心名将 + 2,030 史实人物库）
     - `src/ui/song_portrait_and_relic_svg.js`（程序化生成宋画工笔 SVG 武将半身立绘，供 `tactical_board_16x12.js` 的三14阵型横牌与战法斜切特写直接调用）
     - `src/engine/tactical_battle_16x12.js`（完整实现奇偶错行 16×12 正六角领地涂色 + 四重平衡兵站法则：<35% 防游骑偷格、`fieldRations` 2~3 颗行粮珠零减益缓冲、零强制混乱仅 `-20%` 攻软乏粮、【因粮于敌】击溃/破塞/单挑回 `+2` 珠 `+18` 士气反涂 7 格）
     - `src/ui/sandbox_map_canvas.js` & `src/ui/app_main.js`（26° 2.5D 斜视 `3000×2500` 千里江山大沙盘 + 254 座 +20% 放大版 3D 宋城/五人军阵反向竖直立牌 + 0.00px 逆投影拾取 + 按住鼠标右键拖拽平移 / `Shift+右键` 0°~45° 调俯仰 + 滚轮放大交战热点 `>=2.65x` 无缝俯冲切入 16×12 六角战场、战场滚轮缩小 `<0.76x` `minimizeToWorldMap()` 无缝拉回大地图）
     - `scripts/serve_web_sandbox.mjs`（零外部依赖 Node HTTP 静态服务器，监听 `127.0.0.1:5179`）与 `scripts/verify_full_suite.mjs`（自动化回归校验套件）。
