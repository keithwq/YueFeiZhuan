# SPEC-153: 开篇乱世叩问母子戏、无框水墨直语抉择与全仓去横幅列表重铸

- **Spec ID**: `SPEC-153`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-29`
- **Depends On**: `SPEC-114`, `SPEC-115`, `SPEC-118`, `SPEC-119`, `SPEC-149`, `SPEC-151`, `SPEC-152`
- **Code Targets**: `index.html`, `src/engine/cutscene_timeline.js`, `src/engine/prologue_and_progression.js`, `src/ui/song_ui_kit.js`, `src/ui/prologue_story_view.js`, `src/ui/taikou_induction_and_dossier_view.js`, `src/ui/settlement_and_duel_views.js`, `src/ui/lacquer_cabinet_app.js`, `src/ui/song_scroll_theme.css`, `scripts/verify_full_suite.mjs`, `scripts/tests/spec_152.test.mjs`, `scripts/tests/spec_153.test.mjs`

## 1. 范围与目标（Scope）

彻底根除全游四处剧场与室内选项残留的「宽横幅撕纸条 + 截断单字方印 + 双行策划标签」网页列表形态，并按「乱世叩问流」全面重铸开篇母子寒晨戏及实机破沉浸视觉缺陷：

1. **全仓选项 UI 按语义分家重铸（零横幅撕纸条、零截断方印、零第三人称对话菜单）**：
   - **剧场对白抉择（`variant: 'dialogue'`）**：供 `prologue_story_view.js` 与 `taikou_induction_and_dossier_view.js` 全部剧情对白抉择共用。彻底废除 `ui_choice_scroll_slip.png` 撕纸横幅贴图、废除左侧方框印章、废除「四字分类标题 + 灰副标题」双行卡，改以**无框水墨羽化轻带 + 第一人称原话直出（`spokenLine || reply || intentTitle`）**呈现在人物之间中下留白区；左侧仅配 `14px` 手绘青瓷/朱砂宋式微标，悬停时水墨轻晕舒展。
   - **对白抉择拍留存对方原问**：剧情进入 `choice` 拍时，若存在 `promptText`（或紧邻上一拍对方发问），底部古绢手卷对话匣继续保留对方发问与名牌，不再把对话清空换成隐入泥地的低对比度 `择一心念应答`。
   - **建筑室内堂席行动（`variant: 'interior'`）**：供汤阴七坊室内（`prologue_story_view.js`）与大地图各城建筑室内（`settlement_and_duel_views.js`）共用。彻底废除撕纸横幅贴图，改用紧凑收束的**宋式素绢轻墨堂务行**（左右羽化渐隐 + 细墨分栏线），仅主线急务保留精巧单字朱砂石印，其余日常行动统一用细腻手绘青瓷微标，绝不压盖屋景与人物。
2. **开篇母子寒晨戏重铸（「乱世叩问流」实机沉浸）**：
   - 靖康元年冬，开门见山由昨夜三更河北流民南逃、金骑逼近相州北境切入，删除「看图说话」式空洞寒暄及与汤阴七坊脱节的「挑米换盐姜」「牛皋定在村口候着」穿帮文案。
   - 母亲姚氏直击要害发问「真到了山河倾覆那天，这根木枪你是打算留着看家，还是提着出乡？」，给出三项性格与立志鲜明的第一人称少年回话：`border_vow`（提枪北上迎敌，武艺 `+2`）、`filial_vow`（练枪护母守乡，心志坚定 `arts +2`）、`provide_vow`（谋生探明世局，商算 `+2`），母亲对应给出刚毅有风骨的差异化回响，自然衔接到周同草堂与汤阴七坊立身。
3. **清零开篇实机 4 处破沉浸视觉缺陷**：
   - **全剧终前闭锁顶栏与数值奖牌**：`resolveHudVisibility` 在 `act === 'cottage_dawn'` 全程返回 `showTopPlaque: false`，且 `cottage_dawn` 期间不渲染 `.stage-outcome-ribbon`，杜绝对话未完顶栏突弹把画面顶移 40px 及白底奖励标签盖场；推门步入 `tangyin_hub` 后再自然显现顶栏与入囊回响。
   - **去白底拍立得器物特写卡**：`.prop-cutin-frame` 重铸为无白框、四向径向水墨羽化的宋画小品浮影，彻底移除不透明方框边框、红底单字方印徽章与粗笨说明区，不再盖死桌面已绘豆灯钱袋。
   - **去左竖条、去双枪重影与抑立绘白晕**：彻底清除 `.thought-whisper-panel` 与 `.scene-location-plate` 残留的 `border-left: 2.5px` 竖线；茅舍对话全程保持少年未拔枪态（`leftPose: 'unarmed'`），杜绝手握木枪与身后柱旁木枪双枪重影；收紧人物立绘径向羽化遮罩并调和茅舍暖暗光影，弱化头周惨白光环；主角自身对白匣挂载 `.is-self-line` 消除上方空栏失衡。

## 2. 接口与数据契约（契约）

### 2.1 `src/ui/song_ui_kit.js`
- `renderSongChoiceRibbonGroupHtml(choices, opts)` 支持 `variant: 'dialogue' | 'interior'`（默认 `'interior'` 兼容旧调用方显式/隐式行为；剧场对白视图显式传 `variant: 'dialogue'`，室内堂席显式传 `variant: 'interior'`）：
  - `variant === 'dialogue'`：外层附加 `.song-dialogue-choice-list`，按钮附加 `.is-dialogue-spoken`；优先展示 `ch.spokenLine || ch.reply || ch.intentTitle` 单行原话，不渲染截断单字方印 `.dialogue-ribbon-seal`，不渲染双行灰副标题 `.dialogue-ribbon-sub`，仅在左侧渲染 `14px` 手绘微标 `.dialogue-ribbon-diamond`（主项挂载 `.is-priority-pip`）。
  - `variant === 'interior'`：外层附加 `.song-interior-action-list`，按钮附加 `.is-interior-action`；仅当 `isPrimary && ch.seal` 时渲染精巧朱砂单字印 `.dialogue-ribbon-seal.is-cinnabar-seal`，其余统一渲染手绘青瓷微标 `.dialogue-ribbon-diamond`，彻底杜绝 `宽慰→宽` / `添衣→添` 类截断方印。

### 2.2 `src/engine/cutscene_timeline.js` & `src/engine/prologue_and_progression.js`
- `DIALOGUE_SCENES.cottage_dawn`：
  - 严格保持 `SPEC-114` / `SPEC-115` / `SPEC-118` / `SPEC-149` 契约：首拍 `curtain`、`buildup -> self -> mother` 五段结构、全单句 `<= 36` 字、零 NPC 连续霸麦、`mother_stitch_coins` 第一人称「我」且沙盒轨统一「一百二十文」/非沙盒轨「三百文」。
  - `cottage_choice` 提供 `promptSpeaker: '母亲'`、`promptText` 留驻底栏原问，以及 `border_vow` / `filial_vow` / `provide_vow` 三项带 `spokenLine`、`reply`、`followup`、`intentTitle` 的第一人称抉择。
  - `cottage_yue_reply` 与 `cottage_mother_sendoff` 保持 `leftPose: 'unarmed'` 避免与背景柱旁木枪重影。
- `resolveHudVisibility(prologueState, careerTier, isDevMode)`：当 `act === 'cottage_dawn'` 时，无论 `moneyReceived` 真假，一律返回 `showTopPlaque: false`。
- `advanceCottageChoice(prologueState, gameState, choiceId)`：支持 `'border_vow'`（`martial +2`）、`'filial_vow'`（`arts +2`）、`'provide_vow'`（`commerce +2`），返回真实结构化 `outcomes`。

## 3. 硬性不变量（不变量）

1. **全仓选项 UI 零撕纸横幅贴图与零截断双字印**：`song_scroll_theme.css` 不再在 `.ink-choice-slip` / `.dialogue-ink-ribbon` 上拉伸 `ui_choice_scroll_slip.png` 撕纸贴图；对白抉择严禁渲染方框印章与双行灰副标。
2. **全仓零 `border-left` 网页竖条残余**：`song_scroll_theme.css` 中 `.thought-whisper-panel` 与 `.scene-location-plate` 不再使用 `border-left: 2.5px solid`。
3. **开篇母子戏全过程零顶栏闪弹、零数值白签打断、零穿帮台词与零双枪重影**：`cottage_dawn` 绝不出现「挑米换些盐姜」「牛皋定在村口候着」，不中途弹出顶栏与 `.stage-outcome-ribbon`，不在茅舍内切换 `leftPose: 'spear'`。
4. **对白抉择不丢原问**：凡 `choice` 拍具备 `promptText`（或紧接 NPC 发问），底栏古绢对话匣完整保留该问句，高对比度清晰可读。

## 4. 异常与边界场景（边界）

- **历史存档/测试兼容**：既有测试仍可能以 `filial_vow` 或 `provide_vow` 调用 `advanceCottageChoice`，两项 ID、铜钱数额（沙盒 120 文 / 经典 300 文）及属性收益（`arts +2` / `commerce +2`）完全兼容。
- **单选项边界**：若某特殊场景仅有 1 个选项，不渲染「择一心念应答」误导语；若多选项且无 `promptText`，底栏提示带具备高对比暖绢羽化底衬。
- **双视口锁死**：`1280×720` 与 `860×720` 下，开篇三句第一人称长台词抉择行、羽化器物小品、室内堂务行均零滚动条、零压盖立绘脸部、零文字截断。

## 5. 可执行验收标准（验收）

- [x] `AC-153-01`: **全仓选项 UI 语义分家与去撕纸横幅列表重铸**：`renderSongChoiceRibbonGroupHtml` 区分 `variant: 'dialogue'`（无框羽化第一人称直语行、无方印、无灰副标）与 `variant: 'interior'`（紧凑宋式轻墨堂务行、仅主线急务配朱砂单字印），4 处调用方全量接入，CSS 清零 `.dialogue-ink-ribbon` 对 `ui_choice_scroll_slip.png` 的横幅拉伸及 `.thought-whisper-panel`/`.scene-location-plate` 残余 `border-left: 2.5px`。
- [x] `AC-153-02`: **开篇「乱世叩问流」母子对话与三分支立志闭环**：`DIALOGUE_SCENES.cottage_dawn` 以靖康元年冬河北流民南逃与金骑逼近相州切入，清零「挑米换盐姜」「牛皋定在村口候着」穿帮；提供 `border_vow` / `filial_vow` / `provide_vow` 三项第一人称原话抉择与差异化姚氏回响，并实算 `martial +2` / `arts +2` / `commerce +2` 成长。
- [x] `AC-153-03`: **抉择拍原问留驻底栏与全屏沉浸零跳动**：`cottage_choice` 渲染时底部古绢手卷保留母亲发问；`resolveHudVisibility` 在 `cottage_dawn` 全程保持 `showTopPlaque: false`，且 `cottage_dawn` 期间不渲染 `.stage-outcome-ribbon`，步入 `tangyin_hub` 后再显现顶栏与收获回响。
- [x] `AC-153-04`: **无白框水墨羽化器物小品、零双枪重影与自白对白匣平衡**：`.prop-cutin-frame` 移除不透明白框与红底方印改为四向羽化水墨小品；`cottage_dawn` 茅舍全段保持 `leftPose: 'unarmed'` 杜绝双枪重影；主角自身对白匣挂载 `.is-self-line` 消除顶部留白失衡。
- [x] `AC-153-05`: **SDD 规范全量门禁绿灯**：`node ./scripts/sdd_cli.mjs lint` 0 errors，`node ./scripts/verify_full_suite.mjs` 100% PASS 且全部 AC 100% 追溯覆盖。
- [x] `AC-153-06`: **双视口强制刷新逐屏目视验收**：在 `http://127.0.0.1:5186/` 禁缓存强刷后，于 `1280×720` 与 `860×720` 逐屏截屏目视复核开篇旁白、羽化木枪/钱袋小品、母子乱世叩问、三行无框水墨直语抉择（留驻底栏原问）、抉择后零顶栏闪弹与零双枪重影、推门入汤阴以及汤阴室内堂务行，确认零报错、零破图、零滚动条。
