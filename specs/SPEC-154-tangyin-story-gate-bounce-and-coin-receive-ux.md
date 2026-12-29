# SPEC-154: 太阁 3 式汤阴剧情门禁挡驾与慈母赠钱亲手入囊动效重铸

- **Spec ID**: `SPEC-154`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-29`
- **Depends On**: `SPEC-114`, `SPEC-143`, `SPEC-148`, `SPEC-149`, `SPEC-150`, `SPEC-153`
- **Code Targets**: `src/engine/cutscene_timeline.js`, `src/engine/prologue_and_progression.js`, `src/ui/song_audio_synth.js`, `src/ui/prologue_story_view.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_148.test.mjs`, `scripts/tests/spec_149.test.mjs`, `scripts/tests/spec_154.test.mjs`

## 1. 范围与目标（Scope）

补齐汤阴开篇故事线骨架与收钱交互感官反馈，彻底落实《太阁立志传 3》式「剧情主线锁门禁 + 实景人物门前劝返」与「亲手接钱入囊可见可听」体验闭环：

1. **《太阁立志传 3》式汤阴三重门前挡驾机制（`evaluateTangyinGateAccess` + `.gate-bounce-overlay`）**：
   - **第一重剧情门禁（初出茅舍 · 先赴周同草堂点卯）**：寒晨母子对话三条分支全部落点于先赴周同草堂向恩师与师门报到；玩家首次步入汤阴小舆图、尚未踏入周同草堂（`!flags.visitedZhouTongMorning`）前，若执意点击其余 6 处建筑（打铁兵器作、杏林药铺、汤阴米行、村口老酒肆、永和私塾·戍楼、岳家茅舍），引擎绝不放行跳过剧情，而是返回结构化门前挡驾载荷 `gateBounce`，在汤阴实景上弹出统一宋式 `.gate-bounce-overlay`（人物立绘 + 朱砂「止」印 + 各铺掌柜/发小牛皋/慈母地道劝返台词 + 一键「先赴周同草堂」与「退回村巷」）。玩家步入 `周同草堂` 见礼王贵后置位 `flags.visitedZhouTongMorning = true`，汤阴其余六坊自然全面开放。
   - **第二重剧情门禁（揭榜待刺字 · 豆灯待归）**：五印齐备且已揭《大宋募敢战士榜》（`flags.edictRead && !flags.tattooCompleted`）后，若试图再逛其他铺面，门前挡驾弹出劝归，附一键「速归岳家茅舍」直入子夜刺字终章。
   - **第三重时辰作息门禁（子夜掩门打烊）**：子夜访问 5 处日间歇业设施（`zhoutong_yard`/`market`/`smithy`/`clinic`/`city_gate`）保留 `closedAtNight: true` 并同步升级为统一 `.gate-bounce-overlay` 门前挡驾弹出（附「归岳家茅舍安歇」/「退回村巷」），取代转瞬即逝的单行 Toast。
2. **慈母赠钱「双手接过钱袋」真实互动动效与入囊反馈（`receiveMotherCoins`）**：
   - `cottage_dawn` 第 6 拍（`mother_stitch_coins`）由被动点字升级为真实互动节点（`interactiveProp: 'receive_coins'`）：中景羽化铜钱袋带暖金微光与明确交互按钮「双手接过钱袋」，右上安全区同步显影轻巧素绢私囊匣（`私囊 · 0文`），未接钱前禁止误触空白跳过。
   - 玩家亲手点击「双手接过钱袋」（或点击钱袋本身）时：
     1. 引擎调用幂等结算 `receiveMotherCoins(prologueState, gameState)`，实时写入 `ledger.personalPurse`（沙盒 `0.12` 贯 = `120文` / 经典 `0.3` 贯 = `300文`）与 `flags.receivedCoins = true`；
     2. Web Audio 合成器播放新增北宋青铜方孔钱清脆落袋声 `copper_coin_clink`（同步补齐 `gong_deny` 挡驾低鸣）；
     3. 舞台播放 7 枚北宋方孔铜钱沿弧线由钱袋飞入右上角私囊匣的流畅动画，私囊数值随铜钱落袋顺滑滚动跃迁（`0文 ➔ 120文` / `0文 ➔ 300文`）并亮起「已收入私囊」淡金印记；
     4. 动效落定后自动切入第 7 拍母亲开口，且 `cottage_dawn` 后续对白期间右上角保留这枚轻巧不顶移画面的「`私囊 120文/300文`」浮印，直至推门步入汤阴主图无缝交接给顶栏 `铜钱`。

## 2. 接口与数据契约（契约）

### 2.1 `src/engine/prologue_and_progression.js`
- `receiveMotherCoins(prologueState, gameState)`：幂等发放母亲起步铜钱（沙盒 `0.12` 贯 = `120文`；经典 `0.3` 贯 = `300文`），置位 `moneyReceived = true`、`flags.receivedCoins = true`，返回 `{ ok, alreadyReceived, amountGuan, amountWen, formattedAmount }`。
- `evaluateTangyinGateAccess(prologueState, gameState, locationId)`：按优先级判定汤阴三大门禁（`story_tattoo_return` > `night_closed` > `story_zhoutong_first`），放行返回 `{ allowed: true }`，拦驾返回 `{ allowed: false, bounced: true, gateType, closedAtNight, targetSpotId, targetActionLabel, title, badgeText, sealChar, speakerName, speakerChar, customImg, quote, reason }`。
- `enterTangyinLocation(prologueState, gameState, locationId)`：沙盒模式先经 `evaluateTangyinGateAccess` 门禁校验；被拦时返回 `{ ok: false, bounced: true, closedAtNight, gateType, locationId, gateBounce, reason }`；放行步入 `zhoutong_yard` 时置位 `flags.visitedZhouTongMorning = true`。

### 2.2 `src/engine/cutscene_timeline.js`
- `DIALOGUE_SCENES.cottage_dawn`：
  - `mother_stitch_coins` 挂载 `interactiveProp: 'receive_coins'`；
  - `cottage_choice` 全部三条分支（`border_vow` / `filial_vow` / `provide_vow`）母亲回响统一落点先赴周同草堂点卯练桩；
  - `isAutoAdvanceableBeat(beat, context = null)`：当 `beat.interactiveProp === 'receive_coins'` 且显式传入 `context && !context.coinsReceived` 时返回 `false`，阻断跳过接钱动作。

### 2.3 `src/ui/song_audio_synth.js`
- `SUPPORTED_AUDIO_CUES` 新增 `'copper_coin_clink'`（北宋方孔铜钱落袋清脆金属连音）与 `'gong_deny'`（门前挡驾低沉木梆铜鸣）。

### 2.4 `src/ui/prologue_story_view.js` & `src/ui/lacquer_cabinet_app.js`
- `renderPrologueStage`：在 `mother_stitch_coins` 渲染可点钱袋小品 +「双手接过钱袋」按钮 + 右上角 `.coin-receive-purse-dock`（`私囊 · 0文` -> 飞钱动画与滚动计数 -> `120文`/`300文`）；在 `cottage_dawn` 已接钱后的后续拍保持轻巧 `.coin-receive-purse-dock.is-settled` 浮印；在 `renderTangyinHubStage` 挂载 `p.tangyinGateBounce` 渲染统一 `.gate-bounce-overlay` 并绑定 `data-tangyin-bounce-goto` 与 `data-tangyin-bounce-dismiss`。

## 3. 硬性不变量（不变量）

1. **开篇必先赴周同草堂的故事骨架不可绕过**：汤阴沙盒初出茅舍且 `!flags.visitedZhouTongMorning` 时，点击其余 6 处建筑必返回 `bounced: true` 与带人物立绘和地道台词的 `gateBounce`，严禁无阻挡直接放行进室内。
2. **接钱动作真实入账且绝不顶移布局**：未点击接钱前 `cottage_dawn` 第 6 拍不可凭空白点击越过；点击后必须真实写入 `ledger.personalPurse`、播放飞钱粒子与数值滚动跃迁，且全程不触发 40px 顶栏突弹。
3. **零 SVG、零中文伪斜体、双视口零滚动条**：飞钱粒子、私囊浮印与汤阴门前挡驾弹出均严禁内联 `<svg>` 或中文 `font-style: italic`，`1280×720` 与 `860×720` 双视口零压盖零溢出。

## 4. 异常与边界场景（边界）

- **多次点击「双手接过钱袋」幂等保护**：按钮触发后立刻禁用防连点，引擎 `receiveMotherCoins` 检查 `flags.receivedCoins` 保证绝不重复发钱。
- **减弱动效环境（`prefers-reduced-motion`）与无 DOM Node 测试环境**：动效完成后有兜底定时切入下一拍，Node 环境下状态机可纯同步执行不依赖浏览器动画帧。
- **直接选择 `advanceCottageChoice` 的既有单元测试兼容**：`advanceCottageChoice` 若检测到尚未调用 `receiveMotherCoins`，仍幂等补齐起步铜钱，保证旧单元测试零回归。

## 5. 可执行验收标准（验收）

- [x] `AC-154-01`: **汤阴初出茅舍「先赴周同草堂」剧情门禁与六筑差异化挡驾台词**：未访 `zhoutong_yard` 前点击其余 6 处设施均返回 `{ ok: false, bounced: true, gateType: 'story_zhoutong_first', gateBounce }`，各自返回专属拦驾人物与人话劝返文案；步入 `zhoutong_yard` 后置位 `visitedZhouTongMorning = true` 并解锁全镇六坊。
- [x] `AC-154-02`: **揭榜待刺字与子夜打烊统一门前挡驾弹出**：`edictRead && !tattooCompleted` 拦逛镇劝归茅舍；子夜 5 处歇业建筑保持 `closedAtNight: true` 并返回 `bounced: true` 与 `gateBounce`；`renderTangyinHubStage` 真实渲染 `.gate-bounce-overlay` 与「先赴周同草堂 / 速归岳家茅舍 / 退回村巷」交互钮。
- [x] `AC-154-03`: **慈母赠钱互动节点、幂等入账与飞钱入囊视觉反馈**：`mother_stitch_coins` 挂载 `interactiveProp: 'receive_coins'`，未接钱前 `isAutoAdvanceableBeat(beat, { coinsReceived: false }) === false`；UI 渲染「双手接过钱袋」按钮与右上 `.coin-receive-purse-dock`，点击触发 `receiveMotherCoins` 真实幂等入账、飞钱粒子 `.flying-song-coin` 与数值滚动跃迁，且后续拍留驻轻巧私囊浮印不顶移顶栏。
- [x] `AC-154-04`: **Web Audio 铜钱落袋与门禁挡驾音效实装**：`SongAudioSynth` 支持并合成 `'copper_coin_clink'` 与 `'gong_deny'` 两类新 Cue，零外部音频依赖。
- [x] `AC-154-05`: **全量 SDD 规范门禁与零回归绿灯**：`node ./scripts/sdd_cli.mjs lint` 0 errors，`node ./scripts/verify_full_suite.mjs` 100% PASS 且全部 AC 100% 追溯。
- [x] `AC-154-06`: **双视口强制刷新逐屏目视验收**：在 `http://127.0.0.1:5186/` 禁缓存强刷，于 `1280×720` 与 `860×720` 实机截屏目视复核：(1) 第 6 拍待接钱态（发光钱袋 +「双手接过钱袋」+ 右上 `私囊 0文`）；(2) 接钱飞币动效中/落袋态（`私囊 120文 · 已收入私囊`）；(3) 初入汤阴点击「打铁兵器作」触发太阁 3 式鲁老铁匠门前挡驾弹出；(4) 点击「先赴周同草堂」顺利步入并解锁全镇；全程零控制台报错、零破图、零滚动条。
