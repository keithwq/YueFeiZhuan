/**
 * SPEC-157 反假接线自动化验收测试：
 * 太阁 3 式序章三日精炼节奏、委办轻互动切片与地道宋语一体化重铸
 * 覆盖 AC-157-01 .. AC-157-06
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { ensureCharacterRelationState } from '../../src/engine/pouch_and_affinity_engine.js';
import { EIGHT_ARTS_META } from '../../src/data/chronicle_characters.js';
import * as prologueEngine from '../../src/engine/prologue_and_progression.js';
import { PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';
import { runTangyinHometownFacilityAction } from '../../src/engine/settlement_life_engine.js';
import {
  clearBeatTypewriter,
  clearIntroAutoTimer,
  renderPrologueStage
} from '../../src/ui/prologue_story_view.js';
import { renderEightArtsRadarMarkup } from '../../src/ui/song_radar_chart.js';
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
  world.day = 1;
  world.totalDaysElapsed = 0;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = prologueEngine.createPrologueState({ taikouSandbox: true });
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

function assertCleanSongCopy(text, contextLabel) {
  const s = String(text || '');
  assert.equal(s.includes('町屋'), false, `${contextLabel} 严禁残留日式词「町屋」: ${s}`);
  assert.equal(/\b1v1\b/i.test(s), false, `${contextLabel} 严禁残留电竞词「1v1」: ${s}`);
  assert.equal(s.includes('（当前'), false, `${contextLabel} 严禁残留 NPC/界面口播数值「（当前…」: ${s}`);
  assert.equal(s.includes('五阶'), false, `${contextLabel} 严禁残留内部系统词「五阶」: ${s}`);
  assert.equal(s.includes('推进一时辰') || s.includes('皆推一时辰'), false, `${contextLabel} 严禁残留失真时制「推进一时辰」: ${s}`);
}

export async function runTests({ pass }) {
  try {
    // =========================================================================
    // AC-157-01: 三日精炼毕业节奏落地（>=3日、绝技、2桩乡里实事、师友深交、>=450文+备装，零四维打卡）
    // =========================================================================
    const gs3 = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gs3.prologue, gs3, 'filial_vow');
    prologueEngine.enterTangyinLocation(gs3.prologue, gs3, 'zhoutong_yard');

    // 模拟 3 日精炼节点（刻意保留偏低八艺 74/56/52/42/44，验证不再存在四维细碎打卡门槛）
    gs3.roster.characters.yue_fei.skills.martial = 74;
    gs3.roster.characters.yue_fei.skills.strategy = 56;
    gs3.roster.characters.yue_fei.skills.rhetoric = 52;
    gs3.roster.characters.yue_fei.skills.craftMed = 42;
    gs3.roster.characters.yue_fei.skills.commerce = 44;

    // 师门绝技已习
    gs3.prologue.flags.zhouTongSummoned = true;
    gs3.prologue.flags.zhouTongCleared = true;
    gs3.unlockedCards.add('liquan_dragon_break');

    // 恩师周同 + 两位同袍（王贵、牛皋）达相熟（>=2阶）
    for (const cid of ['zhou_tong', 'wang_gui', 'niu_gao']) {
      const ch = gs3.roster.characters[cid];
      ch.met = true;
      ch.bondPoints = 46;
      ch.relationTier = 2;
    }

    // 仅完成 1 桩乡里实事时不得毕业
    gs3.prologue.flags.marketResolved = true;
    gs3.ledger.personalPurse = 0.48; // 480 文 >= 450 文
    prologueEngine.buyTangyinMarketGoods(gs3.prologue, gs3, 'huimin_tonic_pill');
    gs3.ledger.personalPurse = 0.46; // 保持 >= 450 文

    // 第 2 日不得提前毕业（daysReady 须为 false）
    prologueEngine.runTangyinSandboxAction(gs3.prologue, gs3, 'cottage_rest_recover');
    assert.equal(prologueEngine.getTangyinElapsedDays(gs3.prologue, gs3), 2);
    const rdDay2 = prologueEngine.evaluateTangyinDepartureReadiness(gs3.prologue, gs3);
    assert.equal(rdDay2.checks.daysReady, false, '第 2 日未满三日时 daysReady 必为 false');
    assert.equal(rdDay2.ready, false, '第 2 日且仅 1 桩乡里实事不得毕业');

    // 安歇进入第 3 日，仅 1 桩乡里实事仍不可毕业
    prologueEngine.runTangyinSandboxAction(gs3.prologue, gs3, 'cottage_rest_recover');
    assert.equal(prologueEngine.getTangyinElapsedDays(gs3.prologue, gs3), 3);
    const rdOneDeed = prologueEngine.evaluateTangyinDepartureReadiness(gs3.prologue, gs3);
    assert.equal(rdOneDeed.checks.daysReady, true, '第 3 日寒暑历印须即时点亮');
    assert.equal(rdOneDeed.checks.deedsReady, false, '仅完成 1 桩乡里实事时 deedsReady 必为 false');
    assert.equal(rdOneDeed.ready, false);

    // 补齐第 2 桩乡里实事（押炭），盘缠 460 文 + 伤药，第 3 日直接解锁毕业（零四维卡点）
    gs3.prologue.flags.smithyCommissionDone = true;
    const rdDay3Ready = prologueEngine.evaluateTangyinDepartureReadiness(gs3.prologue, gs3);
    assert.equal(rdDay3Ready.ready, true, `第 3 日核心人生节点齐全后须直接解锁揭榜，缺项=${rdDay3Ready.missingReasons.join(';')}`);
    assert.equal(rdDay3Ready.sealItems.length, 5, '立志契印保持单排五印（历/绝/事/谊/资）');
    assert.equal(rdDay3Ready.sealItems.some((s) => s.id === 'arts'), false, '严禁保留逼迫刷菜单的四维打卡印「艺」');
    const daySeal = rdDay3Ready.sealItems.find((s) => s.id === 'days');
    assert.equal(daySeal?.progressText, '3/3日', `第 3 日历印文案应为 3/3日，实得=${daySeal?.progressText}`);

    // 440 文不足 450 文门槛时 purseReady 须为 false
    gs3.ledger.personalPurse = 0.44;
    const rdLowPurse = prologueEngine.evaluateTangyinDepartureReadiness(gs3.prologue, gs3);
    assert.equal(rdLowPurse.checks.purseReady, false, '盘缠不足 450 文时资印必为 false');
    assert.equal(rdLowPurse.ready, false);

    // 旧版 >= 5 日高盘缠存档天然向下兼容
    gs3.ledger.personalPurse = 0.92;
    gs3.world.day = 5;
    gs3.world.totalDaysElapsed = 4;
    gs3.prologue.sandboxDaysElapsed = 4;
    const rdLegacySave = prologueEngine.evaluateTangyinDepartureReadiness(gs3.prologue, gs3);
    assert.equal(rdLegacySave.ready, true, '旧版 5 日高盘缠存档须向下兼容直接毕业');

    pass(
      '三日精炼毕业节奏与零四维打卡门禁校验',
      '第 3 日历印 3/3日、2/2 乡里实事、绝技、师友深交、450 文+行装即解锁揭榜，彻底去除四维卡点并向下兼容旧档',
      ['AC-157-01']
    );

    // =========================================================================
    // AC-157-02: 两大乡里委办微型互动切片实装（押焦炭 + 采寒草两难抉择与分支差异）
    // =========================================================================
    assert.equal(
      typeof prologueEngine.resolveTangyinCommissionChoice,
      'function',
      'prologue_and_progression.js 必须导出 resolveTangyinCommissionChoice'
    );
    for (const sceneKey of ['tangyin_coal_escort', 'tangyin_herb_gather']) {
      const beats = PROLOGUE_TIMELINES[sceneKey];
      assert.ok(Array.isArray(beats) && beats.length >= 4, `cutscene_timeline.js 须包含完整互动切片 ${sceneKey}`);
      const choiceBeat = beats.find((b) => b.kind === 'choice');
      assert.ok(choiceBeat && Array.isArray(choiceBeat.choices) && choiceBeat.choices.length >= 2, `${sceneKey} 须具备至少 2 项真实两难抉择`);
      // 校验 SPEC-125 乒乓防霸麦
      let npcRun = 0;
      for (const b of beats) {
        if (b.kind === 'dialogue' && !b.isInnerThought) {
          if (b.focusSide === 'right' && !b.isSelf) {
            npcRun += 1;
            assert.ok(npcRun <= 1, `${sceneKey}.${b.id} 违反防霸麦规则`);
          } else {
            npcRun = 0;
          }
        } else if (b.kind === 'choice') {
          npcRun = 0;
        }
      }
    }

    // 校验铁匠铺与药铺界面按钮触发实景切片而非一键瞬结
    const gsUiCheck = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsUiCheck.prologue, gsUiCheck, 'filial_vow');
    prologueEngine.enterTangyinLocation(gsUiCheck.prologue, gsUiCheck, 'zhoutong_yard');
    const smithyView = prologueEngine.resolveTangyinSandboxInterior(gsUiCheck.prologue, gsUiCheck, 'smithy');
    const clinicView = prologueEngine.resolveTangyinSandboxInterior(gsUiCheck.prologue, gsUiCheck, 'clinic');
    const coalBtn = smithyView.allowedActions.find((a) => a.id === 'smithy_charcoal_commission');
    const herbBtn = clinicView.allowedActions.find((a) => a.id === 'clinic_herb_commission');
    assert.ok(coalBtn && coalBtn.attrs.includes('start-coal-escort'), `押炭委办按钮须导向互动切片 start-coal-escort，实得=${coalBtn?.attrs}`);
    assert.ok(herbBtn && herbBtn.attrs.includes('start-herb-gather'), `采药委办按钮须导向互动切片 start-herb-gather，实得=${herbBtn?.attrs}`);

    const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
    assert.ok(
      appSrc.includes("'start-coal-escort'") && appSrc.includes("'tangyin_coal_escort'") &&
      appSrc.includes("'start-herb-gather'") && appSrc.includes("'tangyin_herb_gather'") &&
      appSrc.includes('resolveTangyinCommissionChoice'),
      'lacquer_cabinet_app.js 须真实接入押炭与采药实景互动切片及分支结算'
    );

    // 实测押炭两分支产生差异化状态反馈（分炭济民 vs 疾行全车）
    const gsCoalA = makeSandboxGameState();
    const gsCoalB = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsCoalA.prologue, gsCoalA, 'filial_vow');
    prologueEngine.advanceCottageChoice(gsCoalB.prologue, gsCoalB, 'filial_vow');
    const resCoalA = prologueEngine.resolveTangyinCommissionChoice(gsCoalA.prologue, gsCoalA, 'smithy_charcoal_commission', 'share_refugees');
    const resCoalB = prologueEngine.resolveTangyinCommissionChoice(gsCoalB.prologue, gsCoalB, 'smithy_charcoal_commission', 'rush_forge');
    assert.equal(resCoalA.ok, true);
    assert.equal(resCoalB.ok, true);
    assert.equal(gsCoalA.prologue.flags.smithyCommissionDone, true);
    assert.equal(gsCoalB.prologue.flags.smithyCommissionDone, true);
    assert.ok(gsCoalA.roster.characters.yue_fei.skills.governance > gsCoalB.roster.characters.yue_fei.skills.governance, '雪道分炭济民须额外增长政事');
    assert.ok(gsCoalA.prologue.villageRenown > gsCoalB.prologue.villageRenown, '雪道分炭济民须获更高乡望口碑');
    assert.ok(gsCoalB.ledger.personalPurse > gsCoalA.ledger.personalPurse, '疾行全车交炉须获更高铜钱重谢');
    assert.ok(gsCoalB.roster.characters.yue_fei.skills.martial > gsCoalA.roster.characters.yue_fei.skills.martial, '疾行全车须获更高押运武艺');

    // 实测采药两分支产生差异化状态反馈（暗记金探蹄印 vs 绕坡多采寒草）
    const gsHerbA = makeSandboxGameState();
    const gsHerbB = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsHerbA.prologue, gsHerbA, 'filial_vow');
    prologueEngine.advanceCottageChoice(gsHerbB.prologue, gsHerbB, 'filial_vow');
    const resHerbA = prologueEngine.resolveTangyinCommissionChoice(gsHerbA.prologue, gsHerbA, 'clinic_herb_commission', 'scout_tracks');
    const resHerbB = prologueEngine.resolveTangyinCommissionChoice(gsHerbB.prologue, gsHerbB, 'clinic_herb_commission', 'gather_extra_herbs');
    assert.equal(resHerbA.ok, true);
    assert.equal(resHerbB.ok, true);
    assert.equal(gsHerbA.prologue.flags.clinicCommissionDone, true);
    assert.equal(gsHerbB.prologue.flags.clinicCommissionDone, true);
    assert.ok(gsHerbA.roster.characters.yue_fei.skills.espionage > gsHerbB.roster.characters.yue_fei.skills.espionage, '暗记金探踪迹须显著增长谍略');
    assert.ok(
      ensureCharacterRelationState(gsHerbA.roster.characters.liang_xing).bondPoints >
      ensureCharacterRelationState(gsHerbB.roster.characters.liang_xing).bondPoints,
      '向梁兴报送金探蹄印须增进梁兴交谊'
    );
    assert.ok(gsHerbB.roster.characters.yue_fei.skills.craftMed > gsHerbA.roster.characters.yue_fei.skills.craftMed, '多采寒草须显著增长医工');
    assert.ok(gsHerbB.prologue.villageRenown > gsHerbA.prologue.villageRenown, '多采寒草济贫须获更高乡望');

    // 验证选择慷慨分支（分炭 140文 + 报信 150文）加上起步 120文 + 任意 1 次短工即可轻松越过 450文
    const gsBudget = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsBudget.prologue, gsBudget, 'filial_vow');
    prologueEngine.resolveTangyinCommissionChoice(gsBudget.prologue, gsBudget, 'smithy_charcoal_commission', 'share_refugees');
    prologueEngine.resolveTangyinCommissionChoice(gsBudget.prologue, gsBudget, 'clinic_herb_commission', 'scout_tracks');
    prologueEngine.runTangyinSandboxAction(gsBudget.prologue, gsBudget, 'market_clerk_work');
    assert.ok(gsBudget.ledger.personalPurse >= 0.45, `慷慨分支 2 委办+1短工须轻松越过 450 文，实得=${Math.round(gsBudget.ledger.personalPurse * 1000)}文`);

    pass(
      '押焦炭与采寒草两大乡里委办互动切片与分支结算校验',
      '双委办升级为带实景对白与两难抉择短剧，分炭/疾行与记蹄印/多采草均产出真实差异反馈',
      ['AC-157-02']
    );

    // =========================================================================
    // AC-157-03: 状态驱动动态晨闻、牛皋立绘、母亲盐姜回应与白蜡木枪时间线缝合
    // =========================================================================
    assert.equal(
      typeof prologueEngine.buildMorningNewsForDay,
      'function',
      'prologue_and_progression.js 必须导出 buildMorningNewsForDay'
    );
    assert.equal(
      typeof prologueEngine.completeMotherSaltReply,
      'function',
      'prologue_and_progression.js 必须导出 completeMotherSaltReply'
    );

    // 1) 动态晨闻：第 1 日即完成押炭 -> 第 2 日晨闻绝不再催办缺炭！
    const gsNews = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsNews.prologue, gsNews, 'filial_vow');
    prologueEngine.resolveTangyinCommissionChoice(gsNews.prologue, gsNews, 'smithy_charcoal_commission', 'share_refugees');
    const sleepDay2 = prologueEngine.runTangyinSandboxAction(gsNews.prologue, gsNews, 'cottage_rest_recover');
    assert.equal(sleepDay2.ok, true);
    const newsDay2 = sleepDay2.morningChronicle;
    assert.equal(/急缺硬焦炭|焦炭告急|太行雪封炭道/.test(`${newsDay2.headline} ${newsDay2.body}`), false, `已完成押炭后第 2 日晨闻严禁再催炭: ${JSON.stringify(newsDay2)}`);

    // 第 2 日完成采药 -> 第 3 日晨闻绝不再催办采寒草！
    prologueEngine.resolveTangyinCommissionChoice(gsNews.prologue, gsNews, 'clinic_herb_commission', 'scout_tracks');
    const sleepDay3 = prologueEngine.runTangyinSandboxAction(gsNews.prologue, gsNews, 'cottage_rest_recover');
    assert.equal(sleepDay3.ok, true);
    const newsDay3 = sleepDay3.morningChronicle;
    assert.equal(/急寻柴胡|急缺柴胡/.test(`${newsDay3.headline} ${newsDay3.body}`), false, `已完成采药后第 3 日晨闻严禁再催采药: ${JSON.stringify(newsDay3)}`);

    // 2) 米行平恶差各分支尾声，牛皋台词均真实挂载少年牛皋抠底立绘
    const marketNiuChecks = [
      { sceneKey: 'market_duel_aftermath_win', beatIndex: 1 },
      { sceneKey: 'market_duel_aftermath_loss', beatIndex: 1 },
      { sceneKey: 'market_reason_inspect', beatIndex: 4 },
      { sceneKey: 'tangyin_market', beatIndex: 7 }
    ];
    for (const chk of marketNiuChecks) {
      const gsNiu = makeSandboxGameState();
      gsNiu.prologue.act = 'scene_active';
      gsNiu.prologue.activeSceneKey = chk.sceneKey;
      const dom = makeMockContainer();
      renderPrologueStage(dom, gsNiu, null, {}, { sceneKey: chk.sceneKey, beatIndex: chk.beatIndex });
      assert.ok(
        dom.innerHTML.includes('actor-right') &&
        dom.innerHTML.includes('portrait_niu_gao_youth') &&
        dom.innerHTML.includes('data-cutout="1"'),
        `${chk.sceneKey}[${chk.beatIndex}] 牛皋助阵台词必须正确挂载牛皋抠底立绘`
      );
    }

    // 3) 盐姜归家缝合：沙盒平恶差后归返岳家茅舍，必触发母亲姚氏专属回应短剧 cottage_mother_salt_reply
    assert.ok(Array.isArray(PROLOGUE_TIMELINES.cottage_mother_salt_reply) && PROLOGUE_TIMELINES.cottage_mother_salt_reply.length >= 4, '须新增母亲盐姜回应剧场 cottage_mother_salt_reply');
    const gsSalt = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsSalt.prologue, gsSalt, 'filial_vow');
    prologueEngine.enterTangyinLocation(gsSalt.prologue, gsSalt, 'zhoutong_yard');
    prologueEngine.resolveTangyinMarketChoice(gsSalt.prologue, gsSalt, 'spear', { duelWon: true, advanceToDusk: false });
    const homeReturn = prologueEngine.enterTangyinLocation(gsSalt.prologue, gsSalt, 'cottage');
    assert.equal(homeReturn.ok, true);
    assert.equal(homeReturn.mode, 'dialogue', '米行平恶差后首次归家须触发母亲姚氏专属温情短剧');
    assert.equal(homeReturn.sceneKey, 'cottage_mother_salt_reply');
    const saltDom = makeMockContainer();
    renderPrologueStage(saltDom, gsSalt, null, {}, { sceneKey: 'cottage_mother_salt_reply', beatIndex: 1 });
    assert.ok(saltDom.innerHTML.includes('portrait_mother_yao_cutout.png'), '盐姜归家回应须正确挂载慈母姚氏透明立绘');
    const saltDone = prologueEngine.completeMotherSaltReply(gsSalt.prologue, gsSalt, 'reassure_mother');
    assert.equal(saltDone.ok, true);
    assert.equal(gsSalt.prologue.flags.motherRepliedSalt, true);
    assert.equal(gsSalt.prologue.flags.deliveredSalt, true);
    // 再次归家不再重复触发，自然进入茅舍室内
    const homeSecond = prologueEngine.enterTangyinLocation(gsSalt.prologue, gsSalt, 'cottage');
    assert.equal(homeSecond.ok, true);
    assert.equal(homeSecond.mode, 'tangyin_interior', '已回应盐姜后再次归家应自然进入茅舍室内');

    // 4) 白蜡木枪时间线前后自洽：开场为自削练功旧木杆，周同授枪方正式获赠并佩带「周同所赠白蜡木枪」
    const cottageDawnTexts = PROLOGUE_TIMELINES.cottage_dawn.map((b) => `${b.text || ''} ${b.promptText || ''}`).join(' ');
    assert.equal(cottageDawnTexts.includes('白蜡木枪'), false, '开篇寒晨尚未受师父赠枪，严禁与后期白蜡木枪授枪时间线冲突');
    const mktWinText = PROLOGUE_TIMELINES.market_duel_aftermath_win.map((b) => b.text || '').join(' ');
    assert.equal(mktWinText.includes('白蜡木枪'), false, '米行战后可在授枪前触发，严禁提前错写白蜡木枪');
    const entrustText = PROLOGUE_TIMELINES.zhoutong_spear_entrust.map((b) => b.text || '').join(' ');
    assert.ok(entrustText.includes('旧木杆') && entrustText.includes('白蜡木枪'), '周同赠枪台词须清晰承接旧木杆与恩师白蜡木枪');
    const gsSpear = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsSpear.prologue, gsSpear, 'filial_vow');
    assert.equal(gsSpear.pouch.equipped.weapon, null, '初出茅舍仅持旧练功木杆，兵刃栏未佩正式名器');
    prologueEngine.completeSpearEntrustment(gsSpear.prologue, gsSpear, 'accept_solemn', { advanceToDusk: false });
    assert.equal(gsSpear.pouch.equipped.weapon, 'white_wax_spear', '领受恩师赠枪后随身兵刃须实时佩带周同所赠白蜡木枪');

    pass(
      '动态晨闻、牛皋立绘、母亲盐姜回应与白蜡木枪时间线缝合校验',
      '已完成押炭/采药绝不再现次日晨闻，米行尾声四轨皆显牛皋抠底立绘，归家必播母亲盐姜温情戏且木杆/白蜡木枪时间线自洽',
      ['AC-157-03']
    );

    // =========================================================================
    // AC-157-04: 北宋地道语境全量洗稿（清零 町屋 / 1v1 / （当前 / 五阶 / 推进一时辰）
    // =========================================================================
    const gsIdiom = makeSandboxGameState();
    prologueEngine.advanceCottageChoice(gsIdiom.prologue, gsIdiom, 'filial_vow');
    prologueEngine.enterTangyinLocation(gsIdiom.prologue, gsIdiom, 'zhoutong_yard');

    // 扫描全部 7 处室内（4 个时辰 + 草堂外院/内堂）
    for (const phase of ['dawn', 'day', 'dusk', 'night']) {
      gsIdiom.world.phase = phase;
      gsIdiom.world.phaseIndex = ['dawn', 'day', 'dusk', 'night'].indexOf(phase);
      gsIdiom.prologue.act = 'tangyin_hub';
      const hubDom = makeMockContainer();
      renderPrologueStage(hubDom, gsIdiom, null, {});
      assertCleanSongCopy(hubDom.innerHTML, `tangyin_hub(${phase})`);

      for (const locId of ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate']) {
        const view = prologueEngine.resolveTangyinSandboxInterior(gsIdiom.prologue, gsIdiom, locId);
        assertCleanSongCopy(`${view.title} ${view.badgeText} ${view.greetingText}`, `${locId}(${phase}) interior`);
        for (const act of view.allowedActions) {
          assertCleanSongCopy(`${act.intentTitle} ${act.subNote}`, `${locId}.${act.id}(${phase})`);
        }
      }
    }
    // 扫周同内堂态
    gsIdiom.prologue.flags.zhouTongSummoned = true;
    const innerZhou = prologueEngine.resolveTangyinSandboxInterior(gsIdiom.prologue, gsIdiom, 'zhoutong_yard');
    assertCleanSongCopy(`${innerZhou.title} ${innerZhou.badgeText} ${innerZhou.greetingText}`, 'zhoutong_inner');
    for (const act of innerZhou.allowedActions) {
      assertCleanSongCopy(`${act.intentTitle} ${act.subNote}`, `zhoutong_inner.${act.id}`);
    }

    // 扫全部立志契印、缺项说明与第 2..6 日晨闻
    const rdIdiom = prologueEngine.evaluateTangyinDepartureReadiness(gsIdiom.prologue, gsIdiom);
    for (const r of rdIdiom.missingReasons) assertCleanSongCopy(r, 'readiness.missingReasons');
    for (const s of rdIdiom.sealItems) assertCleanSongCopy(`${s.shortTitle} ${s.progressText} ${s.detail}`, `seal.${s.id}`);
    for (let d = 2; d <= 6; d += 1) {
      const ch = prologueEngine.buildMorningNewsForDay(gsIdiom.prologue, gsIdiom, d);
      assertCleanSongCopy(`${ch.headline} ${ch.body}`, `morningNews(day=${d})`);
    }

    // 扫全部八方玉盘八艺详注（含 martial，清零 1v1）
    for (const art of EIGHT_ARTS_META) {
      const html = renderEightArtsRadarMarkup(gsIdiom.roster.characters.yue_fei.skills, { activeKey: art.key });
      assertCleanSongCopy(html, `eightArtsRadar(${art.key})`);
    }
    const radarSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_radar_chart.js'), 'utf8');
    assert.ok(radarSrc.includes('formatArtRoleHint'), 'song_radar_chart.js 须对初始与悬停 caption 统一清洗 roleHint 中的 1v1');

    // 扫全部序章剧本台词与大地图重返汤阴设施反馈文案
    for (const [sceneKey, beats] of Object.entries(PROLOGUE_TIMELINES)) {
      for (const b of beats) {
        assertCleanSongCopy(`${b.text || ''} ${b.promptText || ''}`, `timeline.${sceneKey}.${b.id}`);
        for (const c of (b.choices || [])) {
          assertCleanSongCopy(`${c.intentTitle || ''} ${c.subNote || ''} ${c.reply || ''} ${c.followup || ''}`, `timeline.${sceneKey}.${b.id}.${c.id}`);
        }
      }
    }
    const gsRevisit = makeSandboxGameState();
    gsRevisit.ledger.personalPurse = 1.0;
    for (const hAct of ['smithy_revisit_temper', 'clinic_revisit_tonic', 'tavern_revisit_rumor']) {
      const r = runTangyinHometownFacilityAction(gsRevisit, hAct);
      assert.equal(r.ok, true);
      assertCleanSongCopy(r.narrative, `revisit.${hAct}`);
    }

    pass(
      '北宋地道语境全量洗稿校验',
      '全序章 7 坊铺、NPC 对白、八方玉盘星盘、晨闻与大地图重返文案中 町屋/1v1/（当前/五阶/推进一时辰 全部清零',
      ['AC-157-04']
    );

    // =========================================================================
    // AC-157-05: 历史 Spec 唯一口径同步（SPEC-148）与 SDD 治理绿灯
    // =========================================================================
    const spec148Text = fs.readFileSync(path.join(ROOT_DIR, 'specs/SPEC-148-taikou3-tangyin-seven-facilities-and-slow-pacing.md'), 'utf8');
    assert.equal(spec148Text.includes('町屋'), false, 'SPEC-148 须按唯一口径重写清除旧词「町屋」');
    assert.equal(spec148Text.includes('800 文'), false, 'SPEC-148 须按唯一口径重写清除旧阈值「800 文」');
    assert.equal(spec148Text.includes('武艺 >= 78'), false, 'SPEC-148 须按唯一口径重写清除旧四维打卡条款');
    assert.ok(spec148Text.includes('450 文') && spec148Text.includes('至少 3 日'), 'SPEC-148 须明确对齐 3 日与 450 文唯一口径');

    const lint = lintSpecs(ROOT_DIR);
    assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
    const tracks = analyzeParallelTracks(ROOT_DIR);
    assert.equal(tracks.overlaps.length, 0, `活跃并行轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

    pass(
      'SPEC-148 唯一口径重写与 SDD 治理零冲突校验',
      `SPEC-148 对齐 3 日/450 文/坊铺口径，SDD Lint 0 errors，活跃轨道重叠=0`,
      ['AC-157-05']
    );

    // =========================================================================
    // AC-157-06: 审美红线守恒与双视口全链路实机验收就绪
    // =========================================================================
    const viewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
    const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
    assert.equal(/<svg[\s>]/i.test(viewSrc), false, 'prologue_story_view.js 严禁内联 SVG');
    assert.equal(/<select[\s>]/i.test(viewSrc), false, 'prologue_story_view.js 严禁原生 <select>');
    assert.equal(/font-style\s*:\s*italic/i.test(cssSrc), false, 'song_scroll_theme.css 严禁中文伪斜体');
    assert.ok(
      viewSrc.includes('tangyin_coal_escort') &&
      viewSrc.includes('tangyin_herb_gather') &&
      viewSrc.includes('cottage_mother_salt_reply'),
      'prologue_story_view.js 须完整登记押炭、采药与母亲盐姜回应三幕实景舞台'
    );

    pass(
      'SPEC-157 审美红线与双视口三日通玩实机门禁就绪',
      '零 SVG / 零 <select> / 零斜体，三幕新实景切片完整接线待双视口实机目视复核',
      ['AC-157-06']
    );
  } finally {
    clearBeatTypewriter();
    clearIntroAutoTimer();
  }
}
