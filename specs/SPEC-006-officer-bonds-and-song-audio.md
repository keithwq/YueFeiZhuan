# SPEC-006: 宋金名将羁绊、战法演义与雅乐战鼓合成音效

- **Spec ID**: `SPEC-006`
- **Status**: `Implemented`
- **Owner / Updated**: `2026-12-25`
- **Depends On**: `SPEC-002, SPEC-003`
- **Code Targets**: `src/data/officer_bonds_and_tactics.js`, `src/ui/song_audio_synth.js`, `scripts/tests/spec_006.test.mjs`

## 1. 范围与目标（Scope）

注入光荣《三国志 14》与《太阁立志传 V》灵魂的“人物关系羁绊 × 秘技札收藏 × 专属战法演义 × 宋制雅乐战鼓音效”，让岳飞、岳云、韩世忠、梁红玉、吴玠、吴璘、完颜宗弼、完颜娄室等核心名将及 2,000+ 史实江湖人物具备鲜明历史叙事、拜师传授体系与听觉反馈。

> **说明**：本 Spec 已完成合入、自动化回归与实机浏览器验收（`Implemented`）。

## 2. 接口与数据契约（契约）

- **`src/data/officer_bonds_and_tactics.js`**：
  - 导出 `OFFICER_BONDS` 数组，每项 `{ id, name, members: string[], bonusLabel, atkPct, defPct, moraleBonus, chronicle }`，至少涵盖：
    - `岳家军·背嵬同心`（岳飞 / 岳云 / 张宪 / 杨再兴 / 高宠）
    - `黄天荡·击鼓连心`（韩世忠 / 梁红玉）
    - `川陕·吴氏叠阵`（吴玠 / 吴璘）
    - `东京留守·薪火过河`（宗泽 / 岳飞）
    - `女真双璧·铁马南下`（完颜宗弼 / 完颜娄室）
  - 导出 `SIGNATURE_TACTICS` 映射表（`heroId -> { title, subtitle, theme: 'crimson'|'cyan'|'gold', powerMultiplier }`）。
  - 导出 `SECRET_SCROLL_CARDS`（太阁式秘技札/兵法卡收藏契约），每项 `{ id, name, category: 'tactics'|'duel'|'domestic'|'medical'|'artisan', masterOfficerId, requiredAffinity, powerDesc, effectKey }`，覆盖全部 5 大类别并真实绑定 `PERSONAGES_BY_ID` 中已存在的军将与多元江湖职业导师（如 `hero_yue_fei`、`hero_wu_lin`、`hero_han_shizhong`、`hero_gao_chong`、`p_jin_wang_zhe` / `p_jin_qiu_chuji` 医圣、`p_js_97_416` 焦旭 / `p_js_89_342` 梁肃 巨匠、`p_ss_374_91` 李迨 商贾、`p_ss_363_67` 张所 绿林寨主等）。
  - 导出纯函数 `resolveActiveBondsForUnit(unit, nearbyAllyUnits)` -> 返回激活的羁绊列表及汇总增益：同时支持同队三将（`commanderId` / `strategistId` / `vanguardId`）内部与邻近友军跨队激活史实羁绊（同 ID 羁绊去重不叠爆），并基于 `affinity`（`|a.affinity - b.affinity| <= 12`）提供轻量“同袍默契”协同结果，盘活 2,049 史实人物库。
- **`src/ui/song_audio_synth.js`（零外部音频文件依赖，纯 Web Audio API 合成）**：
  - 导出 `SongAudioSynth` 类与 `SUPPORTED_AUDIO_CUES` 常量，完整实现 `tactical_board_16x12.js` 的全部 7 类音效 Cue：
    `war_drum_muster`、`bronze_zheng_gong`、`bamboo_slip_tick`、`blade_cavalry_clash`、`shenbi_crossbow_volley`、`fire_oil_roar`、`pilipao_ice_shatter`。
  - 提供 `play(cueName, opts)` 与 `setMuted(bool)` 方法，并预留可选 `setBgmEnabled(bool)` / `startAmbientBgm(mode: 'world'|'battle')` / `stopAmbientBgm()` 五声音阶宋制雅乐程序化氛围循环接口（默认关闭、严格遵守手势解锁、含峰值限幅防削波）；在 Node.js、静音模式或用户尚未手势解锁 `AudioContext` 时安全静默返回 `{ played: false, reason }`，绝不抛错。

## 3. 硬性不变量（不变量）

- **史实一致性**：`OFFICER_BONDS` 中的所有 `members` ID 以及 `SECRET_SCROLL_CARDS` 中的所有 `masterOfficerId` 必须真实存在于 `src/data/personages_combat.js` 的 `PERSONAGES_BY_ID` 中。
- **零外链零二进制音频包**：全部打击乐（大鼓、铜钲、竹简、弓弦、火油、裂冰）与可选氛围雅乐均通过 Web Audio 振荡器/噪声包络实时合成，静音开关与 BGM 开关可随时关闭。
- **安全降级**：无 `AudioContext` 环境（如无头测试或 Node.js）调用 `play()` 与 BGM 启停方法不得抛出任何异常。

## 4. 异常与边界场景（边界）

- 未知 `cueName` 返回 `{ played: false, reason: 'unknown_cue' }` 而不报错。
- 友军列表为空或距离超出羁绊协同范围且同队无羁绊/相性协同时，`resolveActiveBondsForUnit` 返回 `{ bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 }`。

## 5. 可执行验收标准（验收）

- [x] `AC-006-01`: `OFFICER_BONDS` 全部成员 ID 均可在 `PERSONAGES_BY_ID` 中解析，`resolveActiveBondsForUnit` 对岳飞+岳云邻近协同准确激活 `岳家军·背嵬同心`（同羁绊去重）且支持基于 `affinity` 的轻量同袍默契判定。
- [x] `AC-006-02`: `SIGNATURE_TACTICS` 覆盖全部核心名将（岳飞、岳云、韩世忠、梁红玉、吴玠、杨再兴、高宠、宗泽、完颜宗弼、完颜娄室）且字段合法。
- [x] `AC-006-03`: `SongAudioSynth` 完整支持 7 类 `tactical_board_16x12.js` 音效 Cue 及可选 BGM 启停开关，在静音模式与无 `AudioContext` 环境中均安全无异常返回。
- [x] `AC-006-04`: `SECRET_SCROLL_CARDS` 覆盖 `tactics`、`duel`、`domestic`、`medical`、`artisan` 全部 5 类太阁系秘技札，且全部 `masterOfficerId` 均可在 `PERSONAGES_BY_ID` 中解析。
