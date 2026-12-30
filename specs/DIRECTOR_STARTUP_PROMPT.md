# 《岳飞传：千里江山》新会话执行启动口令（序章四波次垂直改造：`SPEC-155` → `SPEC-158`）

> 严格按顺序每波次新开一个干净会话执行；上一波次关单 `Implemented` 后再启下一波次（避免多进程 `Code Targets` 文件锁冲突）。
> 本地预览服务命令：`node ./scripts/serve_web_sandbox.mjs`（默认监听 `http://127.0.0.1:5186`）。

---

## 会话 1 启动口令（Wave 45 · `SPEC-155` 底层真源同步与 P0/P1 止血 —— 立即可执行）

```text
接手工作区 d:\games\岳飞传（本地预览服务运行 `node ./scripts/serve_web_sandbox.mjs` 监听 http://127.0.0.1:5186，Windows PowerShell 5.1 环境：禁用 `&&` 与 `||`，使用 `;` 并检查 `$LASTEXITCODE`）。

【背景与当前授权】
1. 依据《太阁立志传 3》出品人真人实机验收结论，序章采用「四波次垂直改造（SPEC-155 → SPEC-158）」推进。本会话负责第 1 波次 `SPEC-155`（已获批准 `Approved`），专注底层真源同步、试枪绝技口径统一与 P0/P1 功能数值止血（不改美术底图，不改 5 日大节奏）。
2. 先完整阅读以下 SSOT 与本次规范（严禁未读先写）：
   - AGENTS.md
   - specs/README.md
   - specs/WORKSTREAMS_BOARD.md
   - specs/SPEC-155-prologue-truth-sync-and-p0-fixes.md
3. 请严格按 5-Gate SDD 流程执行（将 `SPEC-155` 转为 `In Progress` 并同步 `specs/README.md` 与 `specs/WORKSTREAMS_BOARD.md` → Gate 3 先写反假接线测试 `scripts/tests/spec_155.test.mjs` 并绑定 `AC-155-01..06` → Gate 4 运行 `sdd_cli.mjs impact` 后仅在授权 `Code Targets` 最小化实现 → Gate 5 全量 lint/测试 + 双视口强刷实机目视验收并关单 `Implemented`）。

【SPEC-155 端到端必达硬指标】
1. 周同试枪《沥泉龙吟斩旗》唯一定义为 `fierce`（攻/猛攻/破守），与传功卡及第三合破「铁壁固守」台词完全一致并按实出牌分支回应；三合 `架势` 飘字与血条实扣 100% 相等、牌底脚标一致、起势卡右侧归属清晰、清零传功卡/台词/结算卡溢框。
2. 序章全程 `书匣 → 人物生平` 实时同步最新八艺、已佩带兵刃与随身器物数；修通 `书匣` 内 `随身锦囊` 页签切换与双视口底部滚动可见；序章自动存档地名据实显示 `汤阴`；新开本传进卷一 `群英宝鉴` 未谋面人物不预置 `亲爱 5/5`。
3. 铁匠铺锻造名实完全一致且 `sellValueWen < costWen` 防套利；全汤阴付费动作（含酒肆痛饮、周同奉茶等）按钮明码标出铜钱耗费，零静默暗扣。
4. 好感结算弹窗与抬头/按钮阶位同步无滞后；周同初始关系符合恩师称谓；统一村地图、茅舍与晨闻 `已历日数` 单源口径，消除第 5 日卡 `4/5` 的 off-by-one。
5. 汤阴 7 处地标点击字牌与建筑本体均稳定步行入室；剧情对白支持 `Space`/`Enter` 补全打字与推进；奖励胶囊自动淡出；`立志契印` 改为游戏内点击/悬停宋式浮签替代原生 `title`。
6. Gate 5：`node ./scripts/sdd_cli.mjs lint` 0 errors、`node ./scripts/verify_full_suite.mjs` 100% PASS，在 `http://127.0.0.1:5186/` 强刷并于 `1280×720` 与 `860×720` 逐项实机截屏目视核验后关单。
```

---

## 会话 2 启动口令（Wave 46 · `SPEC-156` 舞台立绘透明抠底与错配美术纠偏 —— 待 `SPEC-155` 关单后执行）

```text
接手工作区 d:\games\岳飞传（本地预览服务 `node ./scripts/serve_web_sandbox.mjs` 监听 http://127.0.0.1:5186，Windows PowerShell 5.1 环境）。

【背景与当前授权】
1. 确认前置 `SPEC-155` 已为 `Implemented`；我在此正式批准 `SPEC-156` 通过 Gate 2（由 `Draft` 转为 `Approved` -> `In Progress`），请按 5-Gate SDD 流程端到端执行直至 Gate 5 实机强刷验收关单。
2. 先完整阅读：
   - AGENTS.md
   - specs/ART_BIBLE_AND_ASSET_PIPELINE.md
   - specs/adr/ADR-006-ru-celadon-song-silk-aesthetics.md
   - specs/SPEC-156-prologue-stage-cutout-and-assets.md
   - specs/WORKSTREAMS_BOARD.md

【SPEC-156 端到端必达硬指标】
1. 立绘真透明抠底与贴边落地：序章及常用舞台立绘全部处理为真 Alpha 透明底并贴合对话框上沿落地，非发言人改用低明度压暗而非半透明透底，彻底根治 `子夜` 茅舍/老酒肆“亮白幽灵头”。
2. 替换四大错配资产：母亲姚氏全程统一端庄专属立绘（撤除 `宋五嫂`）；少年王贵换为草堂武生常服立绘（撤除铁甲护心镜）；补冬月 `汤阴米行` 专属内景（撤除春日说书茶棚）与 `周同草堂 · 寒梅内堂` 专属内室图。
3. 汤阴小舆图左上角合并为单一去重抬头且 `村貌` 清晰零吞字；强化 `子夜` 真实夜色与老酒肆/茅舍暖灯；`乡里营造` 升至 2/3 阶时地图真实叠绘可见的暖窗炊烟、义茶棚、木栅粥棚贴图。
4. `慈母刺字` 全屏仪式自动隐去纯白顶栏与 `略过序章` 且退出零残留；修复开场 5 拍片头第 2、4 拍字幕延迟 1.5–2 秒问题。
5. Gate 3 先写 `scripts/tests/spec_156.test.mjs` 绑定 `AC-156-01..06`；Gate 5 `lint` 0 errors、全量测试 100% PASS，强刷 `1280×720` 与 `860×720` 逐屏目视验收暗场茅舍/酒肆、新内景、新立绘、营造演进与刺字仪式后关单。
```

---

## 会话 3 启动口令（Wave 47 · `SPEC-157` 太阁 3 式三日精炼节奏、委办小戏与地道宋语 —— 待 `SPEC-156` 关单后执行）

```text
接手工作区 d:\games\岳飞传（本地预览服务 `node ./scripts/serve_web_sandbox.mjs` 监听 http://127.0.0.1:5186，Windows PowerShell 5.1 环境）。

【背景与当前授权】
1. 确认前置 `SPEC-155`、`SPEC-156` 均已为 `Implemented`；我在此正式批准 `SPEC-157` 通过 Gate 2（由 `Draft` 转为 `Approved` -> `In Progress`），请按 5-Gate SDD 流程端到端执行直至 Gate 5 实机强刷验收关单。
2. 先完整阅读：
   - AGENTS.md
   - specs/SPEC-148-taikou3-tangyin-seven-facilities-and-slow-pacing.md
   - specs/SPEC-157-taikou3-prologue-3day-vignettes-and-idiom.md
   - specs/WORKSTREAMS_BOARD.md

【SPEC-157 端到端必达硬指标】
1. 按 SDD 唯一口径重写原则同步更新 `SPEC-148` 冲突旧条款（及 `spec_148.test.mjs`、`spec_149.test.mjs`），将汤阴序章从“5 日 + 800 文 + 四维打卡”重铸为「3 日三大人生节点（拜师习绝、至少 2 桩乡里实事与同袍定交、450 文盘缠与随身备装）」。
2. `太行押运硬焦炭` 与 `雪坡采掘柴胡寒草` 彻底废除一键瞬结弹窗，升级为 2–3 拍风雪实景对白 + 两难抉择的微型互动切片。
3. 次日 `河朔晨闻` 改为状态驱动动态播报（已办结委办不再重复催办）；补齐米行平恶差尾声牛皋立绘与归家茅舍母亲姚氏对盐姜/平恶差的专属温情回应；理顺开场旧木枪与周同赠枪/装备栏的一致性。
4. 全仓清零 `町屋`（改 `坊铺`/`市肆`）、`1v1`（改 `单骑对决`/`枪棒交锋`）、`五阶同门情谊`、`推进一时辰` 及所有 NPC 口播系统数值（如 `（当前 73）`、`须修行满 5 日`），全部洗稿为地道北宋人话。
5. Gate 3 先写 `scripts/tests/spec_157.test.mjs` 绑定 `AC-157-01..06`；Gate 5 `lint` 0 errors、全量测试 100% PASS，在 `1280×720` 与 `860×720` 强刷实机完整走通 3 日汤阴立志流程目视验收后关单。
```

---

## 会话 4 启动口令（Wave 48 · `SPEC-158` 揭榜纠偏、慈母刺字电影化与晨雪辞乡闭环 —— 待 `SPEC-157` 关单后执行）

```text
接手工作区 d:\games\岳飞传（本地预览服务 `node ./scripts/serve_web_sandbox.mjs` 监听 http://127.0.0.1:5186，Windows PowerShell 5.1 环境）。

【背景与当前授权】
1. 确认前置 `SPEC-156`、`SPEC-157` 均已为 `Implemented`；我在此正式批准 `SPEC-158` 通过 Gate 2（由 `Draft` 转为 `Approved` -> `In Progress`），请按 5-Gate SDD 流程端到端执行直至 Gate 5 实机强刷验收关单。
2. 先完整阅读：
   - AGENTS.md
   - specs/SPEC-114-cutscene-timeline-director-and-speaker-focus.md
   - specs/SPEC-158-prologue-climax-and-dawn-farewell-closure.md
   - specs/WORKSTREAMS_BOARD.md

【SPEC-158 端到端必达硬指标】
1. 修正 `揭榜立志` 时段三端统一为 `暮色`（归村入 `子夜` 刺字），调整《大宋募敢战士榜》构图消除对岳飞立绘边缘的压盖。
2. 精修 `慈母刺字` 全屏暗场四针仪式（键鼠流畅承针、防连点跳字、细腻墨晕/震颤反馈、四针落定后自然留白再显拜别钮）。
3. 实装 4–5 拍「次日晨雪 · 汤阴村口辞乡」收官短剧（按当前 `村貌` 动态分支，含母亲姚氏系干粮、周同嘱枪法、王贵牛皋雪中相送），彻底消灭一帧硬切，平滑落入卷一《靖康雪 · 初入辕门》大地图。
4. 核验经晨雪辞乡跨入卷一后的盘缠、八艺、装备、绝技与同袍关系 100% 无损继承，且两条「略过序章」路径零回归。
5. Gate 3 先写 `scripts/tests/spec_158.test.mjs` 绑定 `AC-158-01..06`；Gate 5 `lint` 0 errors、全量测试 100% PASS，在 `1280×720` 与 `860×720` 强刷实机完整走通 `揭榜 → 刺字 → 晨雪辞乡 → 卷一大地图` 逐屏截屏目视验收后关单。
```
