# SPEC-114: 全游戏活人对话引擎、舒缓呼吸节拍、潜台词演出与四字刺字仪式

- **Spec ID**: `SPEC-114`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `SPEC-111`, `SPEC-112`, `SPEC-113`, `SPEC-119`, `SPEC-135`, `SPEC-140`
- **Code Targets**: `src/engine/cutscene_timeline.js`, `src/data/chronicle_story_arcs.js`, `src/engine/story_arc_dispatcher.js`, `src/engine/induction_cutscenes.js`, `src/ui/prologue_story_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/song_scroll_theme.css`, `src/ui/lacquer_cabinet_app.js`, `scripts/tests/spec_114.test.mjs`

## 1. 范围与目标（Scope）

构建覆盖**全游戏所有实景剧场**（相州汤阴序章 `DIALOGUE_SCENES` + 声明式纪传弧 `CHRONICLE_STORY_ARCS` + 战后/劝降收尾剧场 `story_arc_dispatcher.js` + 入世/军令剧场 `induction_cutscenes.js` + 5 类荒野实景短剧）的统一活人对话与演出导演规范，彻底根除“一句话光速投诚”“任务简报体压缩句”“NPC 霸麦连播”和“单选项伪抉择”：

- **全游戏活人潜台词与情绪转折（拒绝简报体与光速投诚）**：
  - 序章对话按多日进程模块化组织（寒晨茅舍、第一日村口牛皋闲话、周同初试见礼与留课、集市恶差与街坊余韵、第一日暮色提盐姜归家热汤夜话、河北流民南逃、周同赠枪托付、相州土城门贴榜与两难沉默、子夜柴扉徘徊与母子豆灯不言自明）；
  - 入世后所有重大转折、人物收服、战后收尾、入伍验艺、军法冲突、帅堂识拔与军令复命剧场（如磁相道吉倩拦路/战后收服/单骑劝降、初入东京、刘浩校场验枪、滑州河滩与战后受缚、酸枣门夜防、宗泽识将材、风陵渡遭遇与战后、宗泽复命及通用入伍/巡哨/识拔）一律遵循同等活人对手戏标准：**严禁“1 句旁白 + 1 句 NPC 光速投诚/发任务”**，必须通过主角与对方的多拍言语交锋、迟疑试探与情感转向自然落定；
  - 严禁 NPC 在口语台词中堆砌「世界观背景 + 危机警报 + 攻略式路线指令」三合一任务简报，严禁口语台词中裸露系统方括号道具/官职标签（如 `【义勇投名状】`、`【前军效用队将】`）；
  - 全游戏实景剧场严格保持第一人称「我」、主角发言隐藏冗余自身名牌（`isSelf: true`），且严格执行**乒乓对手戏铁律（任意剧场中 NPC 连续开口均不得超过 1 拍）**。
- **彻底废止单选项伪抉择（`choices.length >= 2`）**：
  - 全游戏任意 `kind === 'choice'` 拍必须提供 `>= 2` 个具有真实态度/意图差分的水平羽化抉择条（且具 `reply` 时 `intentTitle !== reply`）；
  - 无分支自然收束的战后/见闻/复命剧场直接在最后一拍台词或旁白点击续拍离场，严禁为关窗而强塞孤立的单选项假抉择按钮；重大立场表态可采用 `branchPrompt: true` 的双选项活人回应，演完主角作答与对方接话后再自然收尾。
- **全剧场统一舒缓呼吸感节拍变速系统（Human-Paced Dynamic Profiles）**：
  - 序章舞台（`prologue_story_view.js`）与入世/驿路/军令实景剧场（`taikou_induction_and_dossier_view.js`）共享同一套 `PACE_PROFILES` 与 `startBeatTypewriter` 呼吸感变速吐字：
    - `brisk`（急切/交锋/争执：`22ms/字`，`postDelayMs: 120`）；
    - `natural`（日常/家常对话：`34ms/字`，`postDelayMs: 240`）；
    - `solemn`（肃穆/犹豫/家国/辞别：`56ms/字`，`postDelayMs: 560` 明显呼吸留白）；
    - `impact`（重音/惊闻战报/决胜瞬间：`18ms/字`，`postDelayMs: 420` 整句停顿）。
  - 吐字期间点击或按空格/回车立即补全当句，补全后再点击推进；`prefers-reduced-motion` 下平滑直出整句。
- **开屏电影画卷、姿态表情差分、器物特写与「慈母刺字」四步落针仪式**：
  - 五镜北宋群像片头单镜停留 `>= 3600ms`，支持轻触切镜与跳过；
  - 精确驱动人物差分立绘与宋画器物特写；
  - 「慈母刺字」归家前必经柴扉外雪地徘徊与母亲递热汤道破数夜摩枪声的克制铺垫，再进入四步玩家亲手落针仪式（`尽 → 忠 → 报 → 国`）。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/cutscene_timeline.js`
- `PACE_PROFILES = { brisk: { charMs: 22, postDelayMs: 120 }, natural: { charMs: 34, postDelayMs: 240 }, solemn: { charMs: 56, postDelayMs: 560 }, impact: { charMs: 18, postDelayMs: 420 } }`
- `DIALOGUE_SCENES`：涵盖序章完整多日情感场景。
- `TATTOO_RITUAL_STEPS`：包含 `尽`、`忠`、`报`、`国` 四步结构化仪式数据。
- `createDialogueCursor` / `getCurrentBeat` / `advanceDialogueBeat` / `selectDialogueChoice`：纯函数状态推进接口。

### 2.2 `src/data/chronicle_story_arcs.js`, `src/engine/story_arc_dispatcher.js` & `src/engine/induction_cutscenes.js`
- 所有纪传弧、战后收尾剧场（含吉倩 1v1 胜/惜败/单骑劝降、滑州战后、风陵渡战后）、入世与复命剧场及 5 类荒野短剧的每一拍均遵循统一分镜 Schema（`paceProfile`、`isSelf`、`hideSpeakerLabel`、零连续 NPC 霸麦、重大转折具真实多轮双向对手戏、`choices.length >= 2`、口语无系统方括号标签）。
- `resolveArcOutcome` 可为战后/劝降剧场返回 `aftermathSceneSpec` 与可选 `onAftermathChoice(choiceId)`，确保单骑劝降与战后收服均通过完整对话舞台推进并真实结算玩家在对话中立下的态度选择。

### 2.3 `src/ui/prologue_story_view.js`, `src/ui/taikou_induction_and_dossier_view.js` & `src/ui/lacquer_cabinet_app.js`
- `startBeatTypewriter(textEl, fullText, onDone, paceProfile)` / `finishActiveTypewriter()` / `clearBeatTypewriter()`：供序章舞台与 `renderInWorldCutsceneStage` 共同调用，实现全游戏实景剧场一致的舒缓吐字与点按补全交互。
- `renderInWorldCutsceneStage` 与 `lacquer_cabinet_app.js` 支持 `branchPrompt` 后的自然终拍收束（无须单选项假按钮）并将所选分支 `choiceId` 透传至 `onComplete` / `onAftermathChoice`。

## 3. 硬性不变量（不变量）

1. **全游戏零 NPC 连续霸麦**：无论是序章 `DIALOGUE_SCENES`，还是入世/驿路/战后/军令/荒野的任意实景剧场，NPC 连续开口台词拍数硬上限为 `1`。
2. **重大转折必具双向活人对话（封杀光速投诚）**：吉倩拦路/战后收服/单骑劝降/惜败、刘浩验枪、滑州河滩与战后、酸枣门夜防、宗泽识拔、风陵渡遭遇与战后、宗泽复命及通用入伍/识拔剧场，均须具备主角与对手的真实多轮对话往来（至少 `>= 2` 拍主角开口/表态或内在心理折转且 `>= 2` 拍 NPC 开口，绝不允许 1 句 NPC 光速投诚或发任务简报）。
3. **全游戏零单选项伪抉择、零口语系统标签**：全游戏任意 `kind === 'choice'` 拍的选项数必须 `>= 2`；口语对白中严禁出现 `【...】` 游戏道具/官职方括号标签。
4. **全剧场统一呼吸感变速与主角去名牌**：`PACE_PROFILES.natural.charMs >= 32`、`solemn.charMs >= 52`、`solemn.postDelayMs >= 500`；`renderInWorldCutsceneStage` 接入 `startBeatTypewriter` 与 `finishActiveTypewriter`；主角拍隐藏自身冗余名牌且采用第一人称「我」，有 `reply` 的抉择必满足 `intentTitle !== reply`。
5. **序章多日情感闭环与四步交互刺字完备**：`cottage_deliver_salt`、`zhoutong_spear_entrust`、`tattoo_night`（`>= 6` 拍柴扉徘徊与潜台词爬坡）及 `尽 / 忠 / 报 / 国` 四步落针仪式全部就位；零 `<svg>`、零中文伪斜体、全实盘资产 HTTP 200。

## 4. 异常与边界场景（边界）

- **快速连点、跳过与无障碍降级**：任意非仪式拍吐字期间点击或按空格/回车瞬时补全、二次点按翻拍；点击「略过前情」若后续尚有抉择拍则跳至首个未选抉择拍，无抉择则直接收束；切换舞台时立即清理打字机定时器，零泄漏；`prefers-reduced-motion` 直出文字但保留四步刺字与真实抉择。

## 5. 可执行验收标准（验收）

- [x] `AC-114-01`: `PACE_PROFILES` 舒缓呼吸节拍（`natural >= 32ms`、`solemn >= 52ms / hold >= 500ms`）与全游戏实景剧场活人对话门禁全面生效：序章 `DIALOGUE_SCENES` 与入世后 `CHRONICLE_STORY_ARCS`、`story_arc_dispatcher.js`（吉倩战后/惜败/单骑劝降、滑州战后）、`induction_cutscenes.js` 及 5 类荒野短剧全部通过零 NPC 连续霸麦、重大转折双向多轮对手戏（封杀光速投诚）、零单选项伪抉择（`choices.length >= 2`）、零口语 `【】` 系统标签及 `intentTitle !== reply` 自动化校验。
- [x] `AC-114-02`: 角色差分立绘与宋画器物特写精准触发，五镜片头单镜 `>= 3600ms` 且支持点按推进与随时跳过；`renderInWorldCutsceneStage` 与序章统一复用 `startBeatTypewriter` / `finishActiveTypewriter` 呼吸感打字机与键盘推进。
- [x] `AC-114-03`: 「慈母刺字」四步亲手落针仪式（`尽 / 忠 / 报 / 国`）由充分情绪铺垫自然导入，玩家逐字确认落墨。
- [x] `AC-114-04`: 实机浏览器在 `1280×720` 与 `860×720` 下验证序章舒缓呼吸与四步刺字，以及入世后吉倩拦路 → 1v1 战后多轮对话立约收服 → 东京初入与帅堂识拔全链路零光速投诚、零报错、零破图、零遮挡。
