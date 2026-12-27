# 《岳飞传：千里江山》新会话执行启动口令（Wave 29 · `SPEC-140` 五阶门第、连续驿路与声明式纪传引擎重构）

- **推荐模型与推理档位**：
  - **最稳单模型**：**`Gemini Carbon (High)`** 或 **`Gemini Neon (XHigh / Extra)`**（跨 16 文件状态机解耦、宋代历史台词质感、`rAF` 连续策马暂停恢复与实机截图挑刺最稳）；
  - **高性价比主力**：**`Gemini Neon (High)`**（在 `ADR-004` 与 `SPEC-140` 契约已定稿前提下完全可胜任，务必保留下方口令中的反假接线与逐屏 `read_file` 肉眼验图硬约束）。

---

## 直接复制粘贴的开局口令

```text
接手工作区 d:\games\岳飞传（本地预览服务 http://127.0.0.1:5179，Windows PowerShell 5.1 环境：禁用 `&&` 与 `||`，使用 `;` 并检查 `$LASTEXITCODE`；若默认 PATH 无 node，先执行 `$env:PATH = "D:\Software\nodejs;" + $env:PATH`）。

【背景与当前授权】
1. 千里江山工笔舆图与地道宋语重铸（`SPEC-139`）已收工关单（当前 25 份 Implemented Spec，108 项 AC 全绿）。
2. 先完整阅读以下最高单一事实来源与本次执行规范（严禁未读先写）：
   - AGENTS.md
   - specs/MASTER_DESIGN_CHARTER.md
   - specs/adr/ADR-004-social-gravity-road-stage-and-declarative-chronicle-engine.md
   - specs/SPEC-140-social-gravity-road-stage-and-chronicle-engine.md
   - specs/WORKSTREAMS_BOARD.md
3. 我在此正式批准 `SPEC-140` 通过 Gate 2（由 `Draft` 转为 `Approved` -> `In Progress`），请严格按 5-Gate SDD 流程端到端执行直至 Gate 5 实机强刷验收关单（`Implemented`）。严禁打单点补丁，必须按 `ADR-004` 与 `SPEC-140` 完成系统级重构。
4. 并行锁红线：`SPEC-109 [In Progress]` 独占锁定 `assets/art_manifest.json`、`src/ui/asset_resolver.js`、`scripts/tests/spec_109.test.mjs`，全程严禁触碰这 3 个文件（运行 `node ./scripts/sdd_cli.mjs tracks` 确认零冲突，且保持 `CHRONICLE_CHARACTERS` 40 人宝鉴基线不变，剧情配角入 `STORY_SUPPORTING_CAST`）。

【SPEC-140 端到端必达硬指标】
1. Gate 3 先写反假接线测试：
   - 将 `SPEC-140` 状态更新为 `In Progress`（同步更新 `specs/README.md` 与 `specs/WORKSTREAMS_BOARD.md`）；
   - 创建 `scripts/tests/spec_140.test.mjs` 并在 `scripts/verify_full_suite.mjs` 注册绑定 `AC-140-01..06`，同步按新门第契约更新 `scripts/tests/spec_135.test.mjs`（断言必须验证真实状态流、全图 15 据点门禁、UI 源码零 `playerId === 'yue_fei'` 剧情硬编码及连续行脚插值，严禁静态常量假绿测试）。
2. 实装全游戏通用的「宋代五阶门第重力与主客阵营礼法引擎」（`AC-140-01`）：
   - 实现 `resolveJurisdictionRelation` 与 `resolveVenueAccessAndHost(gameState, nodeId, building, occupants)` 并全面接管 `settlement_and_duel_views.js` 室内渲染；
   - `Tier 1` 白身在全图任意 15 据点进入 `yamen`（治所/留守司）100% 由值守门官/押司挡驾（主帅/知州绝不越阶坐堂，物理屏蔽 `升堂献策`、`殿堂奏对`、`领主线军令`），指引赴军营招军校场入伍或持有效荐书/功状干谒；在 `barracks` 物理屏蔽 `拔营奉令出征`；在 `market_ward` 物理屏蔽动用公库的 `官籴军粮五百石`；
   - 严格隔离 `allied_guest`（客将过境友军州府仅客礼拜会/切磋，禁操控他城政务公库）与 `hostile_infiltration`（潜入敌占聚落敌衙森严把守，禁升堂献策）。
3. 实装「驿路即舞台」连续样条策马跋涉与路途实景剧场（`AC-140-03`）：
   - 重构 `world_scroll_canvas.js` 与 `lacquer_cabinet_app.js` 的 `runTravelToNode`：废除 `240ms` 瞬闪跳帧，改用 `requestAnimationFrame` 沿 `CORRIDOR_EDGES` 多折点样条曲径连续平滑策马行进（常态单日 `~1050ms`，快马疾行 `~320ms`，镜头柔和微随、马蹄轻颠、顶栏纪年与四时辰实时流转，抵门停驻留白后再入城）；
   - 彻底废除路途单句提示弹窗（`.encounter-modal-note`）：行脚途中命中正史路途锚点或 5 类荒野微建筑奇遇时，鞍马在当前 `segProgress` 坐标勒马停驻（快马疾行亦不可跳过正史锚点），切入全屏四通道无框立绘实景剧场（直接复用唯一 `1v1 宋刻秘技札对决` 子游戏与水平羽化水墨抉择条），演毕返回大地图原进度点继续策马走完余程与开销。
4. 实装声明式纪传引擎与 1126 岳飞《宋史》全正史晋身链（`AC-140-02`、`AC-140-04`）：
   - 新建 `src/data/chronicle_story_arcs.js` 与 `src/engine/story_arc_dispatcher.js`（五大钩子：`road_midpoint`、`node_first_arrival`、`venue_threshold`、`grassroots_duty`、`marshal_recognition`），彻底清零 `src/ui/**` 中 `playerId === 'yue_fei'` 剧情硬编码；
   - 完整打通 1126 岳飞正史弧：① 相州赴汴京半途勒马触发《宋史·岳飞传》「磁相群盗吉倩三百八十众拦路」（支持 `1v1` 挺枪立威收服 / 单骑入营劝降 / 留资独行，收服得【河朔三百八十义勇投名状】后继续策马抵汴）→ ② 初抵东京街市见闻后白身入城，赴留守司吃门官闭门羹 → ③ 赴城西军营投前军统制 **刘浩** 验枪呈功状补 `Tier 2` 基层武官，领首单基层军务「巡哨滑州黄河南岸津渡（死令勿擅战）」→ ④ 河滩遇金骑屠掠渡河妇孺两难抉择：分支 A「抗死令挺枪救民斩金军百户（`1v1`）→ 绑赴留守司辕门《宋史·宗泽传》『犯法将刑，宗泽一见奇之』喝止刀斧手松绑入堂」与分支 B「守纪护哨记功 + 城防协巡满两功由刘浩具状保举」双分支 100% 畅通 → ⑤ 烛火帅堂古阵图 3 选 1 考校晋 `Tier 3` 解锁留守司正堂与风陵渡王彦军令；
   - 非岳飞与自创白身主角 100% 走通通用门官挡驾 → 校场招军入伍 → 基层巡哨立功 → 本镇主帅识拔召见实景闭环（同时兼容「直赴汴京」开局与 `1v1` 惜败不死档兜底）。
5. 横扫消除室内与剧场立绘浅米白圆角卡片框底（`AC-140-05`）：
   - 统一对 `.interior-room-shell` 与 `.theatrical-actor` 人物立绘施加无框四周渐隐羽化遮罩与暖暗烛火融合，彻底消灭浅色圆角矩形底卡浮于暗堂的割裂感。
6. Gate 5 强刷逐屏目视验收（`AC-140-06`）：
   - 确保 `node ./scripts/sdd_cli.mjs lint` 0 errors，除外部 `SPEC-109` 外全量 `verify_full_suite.mjs` 100% PASS；
   - 确认本地 `http://127.0.0.1:5179/` 在线（若未启动则后台拉起 `node ./scripts/serve_web_sandbox.mjs`），调用 `browser` 子代理禁用缓存强制硬刷新，在 `1280×720` 与 `860×720` 双视口逐一抵达、截屏并亲自用 `read_file` 目视复核：① 相州赴汴京驿道中途策马奔行画面、② 半途吉倩拦路实景舞台与 1v1 对决、③ 初入汴京推开留守司由门官挡驾（验证无宗泽越阶坐堂、无升堂献策按钮、立绘无米白圆角框底）、④ 军营刘浩验枪入伍与滑州河滩两难抉择、⑤ 留守司辕门「犯法将刑·宗泽识将材」及无白框烛火帅堂授阵图，全部零瑕疵后勾选 `AC-140-01..06` 并将 `SPEC-140` 关单为 `Implemented` 汇报。
```
