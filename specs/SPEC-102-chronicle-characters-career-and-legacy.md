# SPEC-102: 1126/1134 双剧本编年史人物池、无界修为差遣、公私分账与薪火传承

- **Spec ID**: `SPEC-102`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-27`
- **Depends On**: `none`
- **Code Targets**: `src/data/chronicle_characters.js`, `src/engine/character_career_and_ledger.js`, `src/engine/legacy_succession_and_save.js`, `scripts/tests/spec_102.test.mjs`

## 1. 范围与目标（Scope）

构建 2026 宋代立志传的个体角色生命史底座，彻底废除日本战国 `4+4` 僵死职业隔离墙与“主角战死即黑屏 Game Over”旧范式：
- **包含**：`1126 靖康前夜·潜龙在渊` 与 `1134 绍兴开府·气吞襄汉` 双史实剧本编年史人物池（严格 `appearYear/deathYear` 与全局一人一职唯一在场锁）、100% 制度级男女平权与 25%–35% 高厚度女性群像、自创角色与「人物札」永久解锁库、两宋「社会位置差遣 × 无界修为光谱」与涌现式终局称号、志向共鸣/送礼分人/派系涟漪、公私两本账（私囊交子 vs 公库军饷，含贪墨把柄生成与幕僚代管）、临终托孤「薪火衣钵传承」及 `<500 KB` v1.0 存档协议。
- **不包含**：城内具体昼夜行踪与抓把柄场景事件（归 `SPEC-103`）、1v1 卡牌与朝堂天平运算（归 `SPEC-104`）。

## 2. 接口与数据契约（契约）

### 2.1 `src/data/chronicle_characters.js`
- `SCENARIO_DEFS`：包含 `1126_jingkang`（岳飞白身起步赴汴京投宗泽）与 `1134_shaoxing`（岳飞开府鄂州经略襄汉）两套完整初始剧本配置及 6 位首局可选引导主角（岳飞、宗泽/韩世忠、梁红玉、李清照、完颜宗弼、宋五嫂/梁兴）。
- `SCENARIO_CHARACTER_OVERRIDES`：按剧本年代精准覆写核心人物的驻地、官职、**初始七艺修为与年代相符词条**。在 `1126_jingkang` 剧本下，少年/青年岳飞必须以真实成长起点开局（如 `martial` 处于初成区间 `66–72`、`strategy` 处于兵法初读区间 `58–64`、`governance/rhetoric/commerce` 处于布衣区间 `45–60`），词条为 `['天生神力', '白蜡木枪', '汤阴寒门']`，严禁早产 1134 绍兴时期的满级统帅数值（`97/96/91`）及「背嵬统帅」「满江红词宗」等后期终局称号；这些高阶修为与称号随拜师、集市历练、汴京军功与北伐事功在局内真实成长解锁。
- `CHRONICLE_CHARACTERS`（精选并考据清洗自 `seed_data/yuefei_verified_officers_2030.json` + 扩充高厚度女性群像，v1.0 走廊核心活跃池 ≥ 40 位具名人物）：
  - 每位人物字段：`{ id, name, courtesy, gender: 'M'|'F', faction, homeNodeId, appearYear, deathYear, initialPost, aspiration, factionClique, skills: { strategy, martial, governance, rhetoric, commerce, craftMed, arts }, traits, portraitId, unlockCardBio }`
  - **高厚度女性群像（占比严格 25%–35%）**：梁红玉、李清照、杨妙真、岳银瓶、严蕊、唐琬、萧塔不烟、宋五嫂、李师师、王氏（宗泽/岳府义女线或江南女商东家）等独立有官职/产业/志向人物，无挂件化设定。
- `ASPIRATIONS = ['northern_expedition', 'protect_people', 'appease_peace', 'wealth_power', 'chivalrous_freedom']`
- `SOCIAL_POSITIONS = ['commoner', 'court_commission', 'bandit_chief', 'merchant_owner', 'envoy_spy']`（可自由流转/兼领，无互斥职业锁）。

### 2.2 `src/engine/character_career_and_ledger.js`
- `buildActiveRosterForScenario(scenarioId, currentYear)`：严格按 `appearYear <= currentYear && currentYear <= deathYear` 过滤在世人物，并强制执行**全局一人一职唯一在场锁**（若同一 `characterId` 被重复分配至两个岗位或节点，抛出冲突异常并阻断）。
- `createCustomCharacter(profile)`：支持男女 100% 同权自创角色（零性别能力减益、零官职/商帮/寨主/挂帅资格限制），可消费已解锁人物札稀有出身词条。
- `assignSocialPosition(rosterState, charId, positionSpec)`：实现宋代「官、职、差遣」分离与跨界兼领（如文臣挂帅、统帅兼营市易），彻底无职业墙阻断。
- `gainCultivation(charState, skillKey, delta, source)`：提升 7 维无界修为并动态计算涌现称号 `computeEmergentTitle(charState)`（如“词宗儒帅”“富国枢密”）。
- `interactWithCharacter(state, actorId, targetId, actionType, payload)`：
  - **送礼分人**：对 `northern_expedition` / `protect_people` 志向清流（岳飞/宗泽/李纲/李清照等）行贿金银反降好感并记入厌恶；对 `wealth_power` / `appease_peace`（秦桧党/张俊等）行贿则增好感但留把柄线索。
  - **派系涟漪**：救助/声援或弹劾某派系核心人物时，同派系与对立派系好感产生真实连锁增减。
  - **结交赠「人物札」**：好感达至交阈值且完成事上见真章事件后，发放该人物的 `unlockCardId` 写入永久解锁库。
- `createLedger(initialPersonal, initialPublic)` & `transferLedgerFunds(ledger, action, amount, meta)`：
  - 区分 `personalPurse`（私囊交子、酒楼分红）与 `publicTreasury`（公库/帅司军饷）。
  - `subsidize_army`：倾私囊贴补公库/三军 → 军队死战忠诚上升；支持 `delegateSteward(ledger, stewardId)` 委任幕僚代管商队/军屯自动结算。
  - `embezzle_public`：挪用公款入私囊 → 资金转移生效，同时**必然生成一张带真实金额、日期与经手节点的 `【贪墨实证把柄牌】`** 写入世间证据池（可被政敌查获）。

### 2.3 `src/engine/legacy_succession_and_save.js`
- `triggerDeathOrSuccession(runState, choice, heirId)`：
  - 支持两种无强制 Game Over 出口：
    1. `'inherit'`（临终托孤）：将本命秘技牌、随身神兵信物（如沥泉枪、《金石录》残卷）、人物札与未了恩仇继承予指定子嗣（岳云/岳霖）、同袍（牛皋）或后起门生（青年辛弃疾），在同一演进世界中无缝续玩；
    2. `'chronicle_ending'`（盖棺定论）：生成本世《宋史·列传》评价画卷与涌现称号结算。
- `serializeSaveV1(runState)` / `deserializeSaveV1(jsonStr)`：含 `schemaVersion: 1`、校验和、已解锁人物札持久化，体积严格 `< 500 KB`。

## 3. 硬性不变量（不变量）

1. **编年史与一人一职唯一锁**：任意剧本年份 `Y` 下，在场人物均满足 `appearYear <= Y <= deathYear`，且不存在同一 `characterId` 同时占据两个职务或两个地点的分身状态。
2. **100% 制度平权与女性群像配比**：女性角色在 `CHRONICLE_CHARACTERS` 核心群像中占比严格落在 `[25%, 35%]`；科举入仕、开府挂帅、执掌商帮、山寨寨主与自创角色校验函数严禁读取 `gender` 作为权限门禁。
3. **无职业隔离墙**：任何角色随时可提升全部 7 维修为并跨界转换或兼领社会差遣。
4. **贪墨必留实证**：任何公款私挪（`embezzle_public`）调用完成后，世间证据池的把柄数量必须严格 `+1` 且包含可追溯实证载荷。
5. **存档体积红线**：`Buffer.byteLength(serializeSaveV1(state), 'utf8') < 512000`（500 KB）。
6. **年代成长起点真实性铁律**：`1126_jingkang` 剧本下岳飞开局七艺修为不得提前具备 1134 绍兴统帅数值（`strategy < 70`、`martial < 78`、`arts < 75`），初始词条严禁包含「背嵬统帅」「满江红词宗」；《宋史·列传》结算界面必须使用人类可读的中文纪年名称（如 `靖康元年`），严禁裸露内部剧本 ID（如 `1126_jingkang`），且结交人物札计数须与人物生平口径一致。

## 4. 异常与边界场景（边界）

- **1126 vs 1134 死亡/未登场角色**：例如宗泽（1128 卒）在 1126 剧本在场，但在 1134 默认史实剧本中不得复活出场；辛弃疾（1140 生）在早期剧本不得作为成年将领出现，仅可在衣钵传承跨代时间线到达其成年后接棒。
- **继承人已故/不可用**：若玩家临终托孤选定的继承人已阵亡，引擎必须自动回退列出存活候选继承人或提供门生接棒，不得卡死黑屏。
- **损坏存档导入**：版本号不匹配或 JSON 畸形时返回结构化错误 `{ ok: false, error }`，不得污染当前运行态。

## 5. 可执行验收标准（验收）

- [x] `AC-102-01`: 1126 与 1134 双剧本严格按 `appearYear/deathYear` 过滤在世人物并强校验全局一人一职唯一在场锁；`1126_jingkang` 剧本准确覆写岳飞真实起步修为（`strategy < 70`、`martial < 78`）与素身词条（零「背嵬统帅」「满江红词宗」早产）；核心人物池女性占比在 25%–35%，男女角色 100% 零性别歧视锁。
- [x] `AC-102-02`: 角色可在无互斥职业墙下跨界流转社会位置差遣并同步修炼 7 维无界修为，达成条件自动涌现对应历史称号（如“词宗儒帅”）；送礼分人（向清流行贿反降好感）与派系好感涟漪真实生效。
- [x] `AC-102-03`: 公私两本账严格分离——倾私囊贴军提升死战忠诚并支持幕僚代管自动结算；挪用公款吃空饷立即在世间证据池生成可查获的【贪墨实证把柄牌】。
- [x] `AC-102-04`: 主角身死后可无黑屏触发「临终托孤」薪火传承，也可结算《宋史·列传》（严禁裸露 `1126_jingkang` 等内部 ID 且群英结交计数口径一致）；人物札永久解锁与 `<500 KB` v1.0 存档往返序列化 100% 无损。
