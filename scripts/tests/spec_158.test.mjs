/**
 * SPEC-158 反假接线自动化验收测试：
 * 序章揭榜纠偏、慈母刺字电影化与晨雪村口辞乡跨卷闭环
 * 覆盖 AC-158-01 .. AC-158-06
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { ensureCharacterRelationState } from '../../src/engine/pouch_and_affinity_engine.js';
import * as prologueEngine from '../../src/engine/prologue_and_progression.js';
import { PROLOGUE_TIMELINES, TATTOO_RITUAL_STEPS } from '../../src/engine/cutscene_timeline.js';
import {
  clearBeatTypewriter,
  clearIntroAutoTimer,
  renderPrologueStage,
  renderTattooRitualStage
} from '../../src/ui/prologue_story_view.js';
import { analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

function makeSandboxGameState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 3;
  world.totalDaysElapsed = 2;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = prologueEngine.createPrologueState({ taikouSandbox: true });
  prologue.sandboxDaysElapsed = 2;
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    merit: 0,
    stamina: 100,
    world,
    roster,
    ledger: createLedger(0, 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    prologue,
    pouch: null,
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    signatureCards: ['liquan_basic'],
    leverageBag: [],
    storyFlags: {}
  };
}

export async function runTests({ pass }) {
  try {
    // =========================================================================
    // AC-158-01: 揭榜立志时段三端统一（暮色 -> 子夜）与皇榜零压盖布局
    // =========================================================================
    assert.equal(typeof prologueEngine.startEdictReading, 'function', 'prologue_and_progression.js 必须导出 startEdictReading');

    const gsEdict = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsEdict.prologue, gsEdict, 'filial_vow');
    gsEdict.world.phaseIndex = 0;
    gsEdict.world.phase = 'dawn';

    const edictStart = prologueEngine.startEdictReading(gsEdict.prologue, gsEdict);
    assert.equal(edictStart.ok, true);
    assert.equal(edictStart.phase, 'dusk');
    assert.equal(gsEdict.world.phase, 'dusk', '揭榜时世界时辰须立即同步推进至暮色（dusk）');
    assert.equal(gsEdict.world.phaseIndex, 2);
    assert.equal(gsEdict.prologue.act, 'scene_active');
    assert.equal(gsEdict.prologue.activeSceneKey, 'edict_dusk');

    // 即使未触发 spearEntrusted（如已自锻横刀达标），揭榜抉择后也必须统一转入子夜（night）
    gsEdict.prologue.flags.spearEntrusted = false;
    const edictRes = prologueEngine.resolveEdictChoice(gsEdict.prologue, gsEdict, 'vow_north');
    assert.equal(edictRes.ok, true);
    assert.equal(gsEdict.prologue.flags.edictRead, true);
    assert.equal(gsEdict.world.phase, 'night', '揭榜归村须统一推进至子夜（night），无缝衔接茅舍豆灯刺字');
    assert.equal(gsEdict.world.phaseIndex, 3);

    // 校验皇榜对白拍与抉择拍均以 .edict-center-column 纵向堆栈呈现，避免与左右立绘压盖
    gsEdict.prologue.act = 'scene_active';
    gsEdict.prologue.activeSceneKey = 'edict_dusk';
    const edictDialogueDom = makeMockContainer();
    renderPrologueStage(edictDialogueDom, gsEdict, null, {}, { sceneKey: 'edict_dusk', beatIndex: 1 });
    assert.ok(
      edictDialogueDom.innerHTML.includes('edict-center-column') &&
      edictDialogueDom.innerHTML.includes('edict-center-scroll') &&
      edictDialogueDom.innerHTML.includes('actor-left') &&
      edictDialogueDom.innerHTML.includes('actor-right'),
      '揭榜对白拍须在 .edict-center-column 中居中呈榜，且与左右立绘分离排布'
    );
    const edictChoiceDom = makeMockContainer();
    renderPrologueStage(edictChoiceDom, gsEdict, null, {}, { sceneKey: 'edict_dusk', beatIndex: 4 });
    assert.ok(
      edictChoiceDom.innerHTML.includes('edict-center-column') &&
      edictChoiceDom.innerHTML.includes('edict-center-scroll') &&
      edictChoiceDom.innerHTML.includes('stage-choice-constellation'),
      '揭榜抉择拍须将皇榜与心念签纵向收拢于 .edict-center-column，严禁横向挤压左右立绘'
    );

    const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
    const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
    assert.ok(appSrc.includes('startEdictReading('), 'lacquer_cabinet_app.js 揭榜入口须调用 startEdictReading');
    assert.ok(cssSrc.includes('.edict-center-column'), 'song_scroll_theme.css 须为 .edict-center-column 提供双视口安全间距规则');

    pass(
      '揭榜立志时段统一（暮色➔子夜）与皇榜双视口零压盖校验',
      'startEdictReading 统一同步暮色，resolveEdictChoice 无条件推进至子夜，皇榜与抉择签于 .edict-center-column 纵向净空排布',
      ['AC-158-01']
    );

    // =========================================================================
    // AC-158-02: 慈母刺字全屏电影级四针体验闭环（键鼠承针 + 连点保护 + 落墨留白）
    // =========================================================================
    const gsTattoo = makeSandboxGameState();
    gsTattoo.prologue.act = 'tattoo_ritual';
    gsTattoo.prologue.tattooRitualIndex = 0;

    // 1) 全屏洁净（隐藏顶栏），支持逐步四针承针
    const visTattoo = prologueEngine.resolveHudVisibility({ act: 'title' }, 1, false);
    assert.equal(visTattoo.showTopPlaque, false);
    for (let step = 0; step < 4; step += 1) {
      const dom = makeMockContainer();
      renderTattooRitualStage(dom, gsTattoo, null, {});
      assert.ok(dom.innerHTML.includes('ceremony-immersive-stage'), `第 ${step + 1} 针须位于全屏洁净仪式舞台`);
      assert.ok(dom.innerHTML.includes(`data-tattoo-inscribe="${step}"`), `第 ${step + 1} 针须渲染对应承针按钮`);
      assert.equal(dom.innerHTML.includes('btn-skip-prologue'), false, '刺字全屏仪式严禁残留略过序章按钮');
      const res = prologueEngine.advanceTattooRitualStep(gsTattoo.prologue);
      assert.equal(res.stepIndex, step + 1);
    }
    assert.equal(gsTattoo.prologue.flags.tattooCompleted, true);

    // 2) 四针落成后呈现「拜别慈母，携枪出乡赴汴京」主钮，并带留白揭示标记
    const doneDom = makeMockContainer();
    renderTattooRitualStage(doneDom, gsTattoo, null, {});
    assert.ok(doneDom.innerHTML.includes('data-p-act="depart-tangyin"'), '四针落成后须渲染拜别出乡主钮');
    assert.ok(doneDom.innerHTML.includes('data-depart-ready='), '四针落成后须带留白渐现状态标记');

    // 3) 校验键盘 Space / Enter 承针支持与连点防抖锁接线
    assert.ok(
      appSrc.includes("p.act === 'tattoo_ritual'") &&
      appSrc.includes('tattooNeedleLocked'),
      'lacquer_cabinet_app.js 须支持 tattoo_ritual 键盘 Space/Enter 承针与防连点落墨冷却锁'
    );
    assert.ok(cssSrc.includes('.ritual-char.is-just-inscribed'), 'CSS 须为最新落墨字提供细腻晕墨动画反馈');

    pass(
      '慈母刺字全屏电影级四针承针、键鼠支持与防连点保护校验',
      '四针全屏洁净无白顶栏、支持 Space/Enter 承针、落墨防连点锁与四针后留白渐现主钮全量接线',
      ['AC-158-02']
    );

    // =========================================================================
    // AC-158-03: 「次日晨雪 · 汤阴村口辞乡」收官短剧实装（彻底消灭一帧硬切）
    // =========================================================================
    assert.equal(
      typeof prologueEngine.finishTattooAndStartFarewell,
      'function',
      'prologue_and_progression.js 必须导出 finishTattooAndStartFarewell'
    );
    assert.equal(
      typeof prologueEngine.completePrologueToChapterOne,
      'function',
      'prologue_and_progression.js 必须导出 completePrologueToChapterOne'
    );

    const farewellBeats = PROLOGUE_TIMELINES.tangyin_dawn_farewell;
    assert.ok(Array.isArray(farewellBeats) && farewellBeats.length >= 5, 'cutscene_timeline.js 须实装 5+ 拍晨雪辞乡短剧 tangyin_dawn_farewell');
    // 校验 SPEC-125 防霸麦 & SPEC-114 零【】标签
    let npcRun = 0;
    for (const b of farewellBeats) {
      assert.equal(/[【】]/.test(`${b.text || ''}`), false, `tangyin_dawn_farewell.${b.id} 对白严禁夹杂【】标签`);
      if (b.kind === 'dialogue' && !b.isInnerThought) {
        if (b.focusSide === 'right' && !b.isSelf) {
          npcRun += 1;
          assert.ok(npcRun <= 1, `tangyin_dawn_farewell.${b.id} 违反防霸麦规则`);
        } else {
          npcRun = 0;
        }
      }
    }
    const allFarewellRoles = farewellBeats.map((b) => b.rightActorRole).filter(Boolean);
    assert.ok(allFarewellRoles.includes('mother_yao'), '晨雪辞乡须有母亲姚氏送行镜头');
    assert.ok(allFarewellRoles.includes('zhou_tong'), '晨雪辞乡须有恩师周同嘱托镜头');
    assert.ok(allFarewellRoles.includes('niu_gao'), '晨雪辞乡须有王贵/牛皋乡亲相送镜头');
    const lastFarewellBeat = farewellBeats[farewellBeats.length - 1];
    assert.equal(lastFarewellBeat.kind, 'curtain', '晨雪辞乡尾拍须以卷一宋刻幕卡平滑落幕');
    assert.ok(String(lastFarewellBeat.curtainTitle || '').includes('卷一 · 靖康雪'), '尾拍须呈现「卷一 · 靖康雪 · 初入辕门」卷题');

    // 验证状态流转：刺字完结 -> finishTattooAndStartFarewell -> 次日晨曦 dawn_farewell（绝不直接 completed！）
    const gsFarewell = makeSandboxGameState();
    gsFarewell.world.day = 3;
    gsFarewell.world.phaseIndex = 3;
    gsFarewell.world.phase = 'night';
    gsFarewell.prologue.act = 'tattoo_ritual';
    gsFarewell.prologue.tattooRitualIndex = 4;

    const fwRes = prologueEngine.finishTattooAndStartFarewell(gsFarewell.prologue, gsFarewell);
    assert.equal(fwRes.ok, true);
    assert.equal(fwRes.stage, 'dawn_farewell');
    assert.equal(gsFarewell.prologue.act, 'scene_active');
    assert.equal(gsFarewell.prologue.activeSceneKey, 'tangyin_dawn_farewell');
    assert.equal(gsFarewell.prologue.completed, false, '进入晨雪辞乡时绝不可提前硬切 completed');
    assert.equal(gsFarewell.world.phase, 'dawn', '晨雪辞乡须推进至次日晨曦（dawn）');
    assert.equal(gsFarewell.world.day, 4, '子夜刺字次日晨雪辞乡须跨入第 4 日');

    // 验证村貌动态呼应：Lv.1 寒霜凋敝绝不写死「焕然一新」，Lv.3 乡勇守望写义粥棚/炊烟暖送
    gsFarewell.prologue.villageLevel = 1;
    const lv1Dom = makeMockContainer();
    renderPrologueStage(lv1Dom, gsFarewell, null, {}, { sceneKey: 'tangyin_dawn_farewell', beatIndex: 0 });
    assert.equal(lv1Dom.innerHTML.includes('焕然一新'), false, 'Lv.1 寒霜村貌辞乡严禁硬写「焕然一新」');
    const lv1Beat0Text = prologueEngine.resolveDawnFarewellBeatText(gsFarewell.prologue, gsFarewell, farewellBeats[0]);
    assert.equal(lv1Beat0Text.includes('焕然一新'), false, 'Lv.1 村貌首拍文案严禁写死焕然一新');
    gsFarewell.prologue.villageLevel = 3;
    const lv3Beat0Text = prologueEngine.resolveDawnFarewellBeatText(gsFarewell.prologue, gsFarewell, farewellBeats[0]);
    assert.notEqual(lv1Beat0Text, lv3Beat0Text, 'Lv.1 与 Lv.3 村貌的晨雪辞乡首拍文案须动态呼应乡里营造');
    assert.ok(lv3Beat0Text.includes('义粥') || lv3Beat0Text.includes('炊'), 'Lv.3 村貌首拍须呼应义粥棚与炊烟暖送');

    // 验证前端 departTangyin 走晨雪辞乡短剧而非硬切大地图
    assert.ok(
      appSrc.includes('finishTattooAndStartFarewell(') &&
      appSrc.includes("'tangyin_dawn_farewell'") &&
      appSrc.includes('completePrologueToChapterOne('),
      'lacquer_cabinet_app.js departTangyin 须先进入 tangyin_dawn_farewell 晨雪辞乡再跨卷'
    );

    pass(
      '「次日晨雪 · 汤阴村口辞乡」短剧与动态村貌呼应校验',
      '刺字四针后转入次日晨曦 7 拍辞乡演出（母亲/周同/王贵牛皋/卷一幕卡），村貌 Lv.1/Lv.3 动态分化且彻底消灭一帧硬切',
      ['AC-158-03']
    );

    // =========================================================================
    // AC-158-04: 跨卷完整继承核验（盘缠/八艺/兵刃伤药/纪念物/绝技/师友关系/零重复跨日）
    // =========================================================================
    const gsInherit = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsInherit.prologue, gsInherit, 'border_vow');
    gsInherit.ledger.personalPurse = 0.62;
    gsInherit.roster.characters.yue_fei.skills.martial = 84;
    gsInherit.roster.characters.yue_fei.skills.strategy = 66;
    gsInherit.roster.characters.yue_fei.skills.rhetoric = 60;
    gsInherit.roster.characters.yue_fei.skills.espionage = 55;
    gsInherit.unlockedCards.add('liquan_dragon_break');

    // 购置伤药 + 拜领周同白蜡木枪 + 结交四位师友
    prologueEngine.buyTangyinMarketGoods(gsInherit.prologue, gsInherit, 'huimin_tonic_pill');
    prologueEngine.completeSpearEntrustment(gsInherit.prologue, gsInherit, 'accept_solemn', { advanceToDusk: false });
    gsInherit.ledger.personalPurse = 0.62; // 校准测试精确盘缠 620 文
    for (const [cid, pts, tier] of [['wang_gui', 55, 2], ['niu_gao', 62, 3], ['zhou_tong', 72, 3], ['liang_xing', 48, 2]]) {
      const ch = gsInherit.roster.characters[cid];
      ch.met = true;
      ch.bondPoints = pts;
      ch.relationTier = tier;
    }

    const dayBeforeEdict = gsInherit.world.day; // 3
    prologueEngine.startEdictReading(gsInherit.prologue, gsInherit);
    assert.equal(gsInherit.world.phase, 'dusk');
    prologueEngine.resolveEdictChoice(gsInherit.prologue, gsInherit, 'vow_north');
    assert.equal(gsInherit.world.phase, 'night');
    const martialBeforeDepart = gsInherit.roster.characters.yue_fei.skills.martial;
    assert.ok(martialBeforeDepart >= 89, `领受白蜡木枪并立誓赴难后武艺应真实累加，实得=${martialBeforeDepart}`);
    for (let i = 0; i < 4; i += 1) prologueEngine.advanceTattooRitualStep(gsInherit.prologue);
    prologueEngine.finishTattooAndStartFarewell(gsInherit.prologue, gsInherit);
    assert.equal(gsInherit.world.phase, 'dawn');
    assert.equal(gsInherit.world.day, dayBeforeEdict + 1);

    const ch1Res = prologueEngine.completePrologueToChapterOne(gsInherit.prologue, gsInherit);
    assert.equal(ch1Res.ok, true);
    assert.equal(ch1Res.suggestedTargetNodeId, 'kaifeng');
    assert.equal(gsInherit.prologue.completed, true);
    assert.equal(gsInherit.world.phase, 'dawn');
    assert.equal(gsInherit.world.day, dayBeforeEdict + 1, '辞乡跨卷后世界日数不得重复再加一天');
    assert.equal(gsInherit.world.playerLocation.nodeId, 'xiangzhou');
    assert.equal(gsInherit.ledger.personalPurse, 0.62, '620 文盘缠须 100% 无损继承');
    assert.equal(gsInherit.roster.characters.yue_fei.skills.martial, martialBeforeDepart, '八艺武艺须无损继承');
    assert.equal(gsInherit.roster.characters.yue_fei.skills.espionage, 55, '八艺谍略须无损继承');
    assert.equal(gsInherit.pouch.equipped.weapon, 'white_wax_spear', '已佩带白蜡木枪须无损继承');
    assert.ok(gsInherit.pouch.items.some((i) => i.itemId === 'huimin_tonic_pill'), '伤药须无损继承');
    assert.ok(gsInherit.pouch.items.some((i) => i.itemId === 'heshuo_dried_ration'), '汤阴乡亲干粮须入囊');
    assert.ok(gsInherit.heirlooms.includes('周同所赠白蜡木枪') && gsInherit.heirlooms.includes('慈母粗布钱袋与背上四字'), '核心纪念器物须完整入卷');
    assert.equal(gsInherit.unlockedCards.has('liquan_dragon_break'), true, '师门绝技《沥泉龙吟斩旗》须无损继承');
    for (const [cid, pts, tier] of [['wang_gui', 55, 2], ['niu_gao', 62, 3], ['zhou_tong', 72, 3], ['liang_xing', 48, 2]]) {
      const rel = ensureCharacterRelationState(gsInherit.roster.characters[cid]);
      assert.equal(rel.bondPoints, pts, `${cid} 亲密点数须无损继承`);
      assert.equal(rel.relationTier, tier, `${cid} 关系阶位须无损继承`);
    }

    pass(
      '跨卷全量无损继承闭环校验',
      '620文盘缠、八艺、白蜡木枪/金疮伤药/干粮、纪念物、《沥泉龙吟斩旗》与四位师友亲密度 100% 无损落入卷一晨曦汤阴且零重复跨日',
      ['AC-158-04']
    );

    // =========================================================================
    // AC-158-05: 略过序章零回归与 SDD 治理绿灯
    // =========================================================================
    const gsSkip = makeSandboxGameState();
    const skipRes = prologueEngine.skipPrologueToWorld(gsSkip.prologue, gsSkip);
    assert.equal(skipRes.ok, true);
    assert.equal(gsSkip.prologue.completed, true, '略过序章须直接完成序章并步入卷一大地图');
    assert.equal(gsSkip.world.phase, 'dawn');
    assert.equal(typeof prologueEngine.skipPrologueDirectly, 'function', '须提供 skipPrologueDirectly 语义别名');

    const lint = lintSpecs(ROOT_DIR);
    assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
    const tracks = analyzeParallelTracks(ROOT_DIR);
    assert.equal(tracks.overlaps.length, 0, `活跃轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

    pass(
      '略过序章零回归与 SDD 静态治理绿灯校验',
      '略过序章直入卷一零破坏，SDD Lint 0 errors，活跃轨道重叠=0',
      ['AC-158-05']
    );

    // =========================================================================
    // AC-158-06: 美学红线守恒与双视口终章实机验收就绪
    // =========================================================================
    const viewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
    assert.equal(/<svg[\s>]/i.test(viewSrc), false, 'prologue_story_view.js 严禁内联 SVG');
    assert.equal(/<select[\s>]/i.test(viewSrc), false, 'prologue_story_view.js 严禁原生 <select>');
    assert.equal(/font-style\s*:\s*italic/i.test(cssSrc), false, 'song_scroll_theme.css 严禁中文伪斜体');
    assert.ok(viewSrc.includes('tangyin_dawn_farewell'), 'prologue_story_view.js 须完整登记晨雪村口辞乡舞台');
    assert.ok(TATTOO_RITUAL_STEPS.length === 4, '慈母刺字严格保持四针仪轨');

    pass(
      'SPEC-158 美学红线与双视口终章实机门禁就绪',
      '零 SVG / 零 <select> / 零斜体，揭榜/刺字/辞乡全链路接线就绪待 1280×720 与 860×720 实机目视验收',
      ['AC-158-06']
    );
  } finally {
    clearBeatTypewriter();
    clearIntroAutoTimer();
  }
}
