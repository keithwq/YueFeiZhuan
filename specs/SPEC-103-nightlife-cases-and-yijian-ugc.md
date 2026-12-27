# SPEC-103: 无宵禁昼夜风俗长卷、抓把柄窃密、一案多解公案与《夷坚志》众创

- **Spec ID**: `SPEC-103`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-101`, `SPEC-102`
- **Code Targets**: `src/data/song_cases_and_nightlife.js`, `src/engine/settlement_life_engine.js`, `src/engine/yijian_storyteller_ugc.js`, `scripts/tests/spec_103.test.mjs`

## 1. 范围与目标（Scope）

打造两宋独有的「无宵禁市井风月 × 权力暗流 × 一案多解公案 × 活体《夷坚志》茶肆众创」交互内核，彻底淘汰旧时代接水滴/拼方块打工小游戏与自动售货机式送礼吐卡：
- **包含**：朝·昼·暮·夜无宵禁聚落 NPC 动态作息流动与现场撞破抓把柄、过客（1–4 活人牌席）vs 主官/东家（盘下酒楼/柜坊改造升级 + 全自动暗桩监听网）分层权限、樊楼/丰乐楼吃花酒/填词捧角/屏风窃密与盱眙/邓州夜间芦苇荡走私黑渡、≥ 6 桩「一案三解/多解」宋代世情公案、瓦舍茶肆《夷坚志》三层众创系统（离线粉壁题墨 + 可选 BYOK/本地 AI 说书人洪迈接口 + 零依赖「宋刻话本种子码」编解码与正野史开关）。
- **不包含**：1v1 秘技卡牌与朝堂舌战结算引擎（由 `SPEC-104` 提供）、城内风俗长卷前端画面（归 `SPEC-106`）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/song_cases_and_nightlife.js`
- `NPC_DAILY_SCHEDULES`：定义关键人物在 `dawn/day/dusk/night` 的跨建筑流转与暗中行为（含可抓包黑料触发器，例如某道学御史白昼在治所弹劾主战派，子夜潜入樊楼花酒雅间或官邸后门收受金使贿赂）。
- `SONG_CASES_CATALOG`（至少 6 桩完整「一案多解」公案，零无脑打工小游戏）：
  1. `case_xiangyang_grain`：限期 30 日筹措襄阳北伐军粮五千石（4 解：盱眙榷场倒卖盐茶商算 / 转运司舌战批漕 / 黄河津渡伏击伪齐粮队 / 丰乐楼雅集填词募江南义粟）
  2. `case_xuyi_horses`：为背嵬军筹措三百匹战马与步人甲铁料（3 解：邓州/盱眙黑渡走私 / 太行山寨合纵夺金马场 / 临安市易借势核拨）
  3. `case_court_impeachment`：化解临安御史台暗箭弹劾（3 解：子夜樊楼撞破抓把柄反杀 / 联名主战清流抗疏 / 私囊买通权贵缓兵）
  4. `case_luoyang_refugees`：安置洛阳焦土万余流民与收编溃卒（3 解：军屯营田安民 / 倾私囊设粥棚立威 / 赴洞庭水寨借粮赈济）
  5. `case_huangtiandang_intel`：探明完颜宗弼江南渡江虚实（3 解：丰乐楼灌酒套话金使 / 黄天荡水关截查细作 / 自家酒楼暗桩自动截获）
  6. `case_fanlou_poetry`：汴京/临安花魁赎身与词名动京师风波（3 解：填词捧角折服满座 / 赎身赠自由并结知己 / 借雅集暗查秦党私信）
- `NIGHTLIFE_ACTIVITIES`：樊楼/丰乐楼吃花酒、点唱花魁（李师师/严蕊等）、填词捧角、屏风后灌酒套话、三更鬼市黑货、官邸后门夜探、芦苇荡走私黑渡（十倍暴利但伴巡检稽查风险）。

### 2.2 `src/engine/settlement_life_engine.js`
- `getSettlementPresence(worldState, rosterState, nodeId)`：返回当前所在聚落此时此地按建筑分组的 **1–4 位在场活人牌席** + 当地即时事态。
- `visitBuilding(gameState, buildingId)`：执行入内探索交互（堂内出面接待人与可执行军政动词受 `SPEC-140` 五阶门第与主客阵营礼法矩阵约束）；若在市肆、歌馆或暗衙恰与正在密谋/受贿/吃花酒的 NPC 同场撞破，立即捕获真实的 `【阴私实证把柄牌】`（`{ id, targetId, offenseType, evidenceText, deterrencePower, consumed: false }`）存入主角怀中。
- `runNightlifeAction(gameState, actionId, options)`：执行花酒窃密（调用 `SPEC-101` `revealIntel` 照亮敌情/奏折）、填词捧角（涨风雅修为与京师声望）或黑渡走私（获取战马/重械/高额私囊）。
- `acquirePropertyOrOffice(gameState, nodeId, propertyId)`：盘下酒楼/柜坊成为大东家或出任当地主官，解锁 `upgradeSettlementBuilding` 与**酒楼全自动暗桩监听网**（`collectPassiveTavernIntel`，每月自动截获过境权贵细作秘闻）。
- `acceptSongCase(gameState, caseId)` & `resolveSongCasePath(gameState, caseId, pathId)`：按玩家修为/人脉/资金/战力检定一案多解路线，真实发放差遣功勋、财物、人情债与政敌因果。

### 2.3 `src/engine/yijian_storyteller_ugc.js`
- **第一层（100% 离线零依赖粉壁题墨）**：
  - `postWallNote(ugcState, { authorName, nodeId, text, tags })`：随手拍下白话脑洞、野史狂想或设计吐槽，无需填死板表单；支持 `endorseWallNote(ugcState, noteId)` 附议与 `exportInspirationSlip(note)` 导出宋笺灵感签。
- **第二层（可选唤醒“AI 说书人洪迈”BYOK / 本地接口）**：
  - `buildStorytellerPrompt(noteText, worldContext)` & `invokeStorytellerAdapter(noteText, adapterConfig, fetchImpl)`：支持自定义 OpenAI-compatible/Gemini/本地 Ollama endpoint 或离线确定性内置编译回退；将白话脑洞严格校验编译为 `{ npc, caseEvent, signatureCard }` 合法 Schema 后，经 `injectStoryPackIntoWorld(gameState, pack)` 当场注入当前存档。
- **第三层（零依赖「宋刻话本种子码」与正野史开关）**：
  - `encodeStorySeedCode(pack)` / `decodeStorySeedCode(seedCode)`：纯文本带前缀 `YJ1:` 与校验和的零依赖编解码，未配置 AI 的玩家粘贴即可 100% 离线游玩。
  - `setHistoryMode(ugcState, mode)`：在 `'official_history'`（官修正史，屏蔽野史事件）与 `'teahouse_folklore'`（瓦舍野史，启用所有众创话本）之间即时切换。

## 3. 硬性不变量（不变量）

1. **零打工小游戏**：全模块不得包含任何重复点击进度条、接水滴或拼方块式的机械打工接口。
2. **肉身在场与过客/东家隔离**：只能与当前所在聚落此时此地的在场人物交互；未取得主官差遣或大东家产权前，调用聚落建筑改造或暗桩监听必须被拒绝。
3. **把柄真实流转**：撞破现场捕获的把柄牌必须同时具备 `targetId`、`deterrencePower > 0` 与 `consumed: false`，可直接无缝送入 `SPEC-104` 牌匣系统。
4. **众创 Schema 安全护栏**：无论来自 AI 说书人还是话本种子码，注入前必须经 `validateStoryPackSchema` 严格校验，非法载荷或篡改校验和的种子码必须被安全拒收且不破坏原存档。

## 4. 异常与边界场景（边界）

- **网络离线/未配置 AI Key**：调用说书人转化时未配置外部 Key 或网络失败，系统不得报错崩溃，必须平滑提示或回退至离线模板演化，并保证粉壁题墨与话本种子码 100% 可用。
- **焦土态城内限制**：处于 `scorched` 态的聚落中，花酒楼与瓦舍茶坊关闭，调用对应夜生活接口必须返回明确“战火焦土未复业”状态。
- **正野史开关热切**：切回 `official_history` 后，野史众创事件立即停止触发，但不删除玩家已保存的粉壁题墨与话本库。

## 5. 可执行验收标准（验收）

- [x] `AC-103-01`: 同一聚落在朝·昼·暮·夜四时辰下真实呈现差异化建筑开放与 1–4 位在场活人流动；子夜撞破道学御史吃花酒/受贿可真实捕获带载荷的【阴私实证把柄牌】。
- [x] `AC-103-02`: 过客期无法改造聚落建筑；盘下酒楼成为大东家后解锁改造升级与全自动暗桩监听网，跨月真实截获过境权贵/金使情报并照亮 `SPEC-101` 迷雾；樊楼花酒窃密与盱眙黑渡走私产生真实情报/资源因果。
- [x] `AC-103-03`: 至少 6 桩宋代公案均支持 3 种以上完全不同的修为/路线解法（如襄阳筹粮 4 解），不同解法真实产生不同人情债、财物与政敌派系后果。
- [x] `AC-103-04`: 瓦舍茶肆《夷坚志》三层众创全闭环——离线粉壁题墨可导出宋笺、AI 说书人适配层（含 Mock/离线回退）可将白话编译并安全注入合法 NPC+公案+秘技牌、「宋刻话本种子码」(`YJ1:...`) 零依赖编解码往返无损且支持正野史阀门即时切换。
