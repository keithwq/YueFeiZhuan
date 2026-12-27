/**
 * SPEC-145 反假接线自动化验收测试（AC-145-01 .. AC-145-05）
 */
import assert from 'node:assert/strict';

import { resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import {
  canAscendLuxuryUpperFloor,
  drinkTavernGroundWine,
  tryAscendLuxuryUpperFloor,
  visitBuilding
} from '../../src/engine/settlement_life_engine.js';
import { dispatchStoryHook } from '../../src/engine/story_arc_dispatcher.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { analyzeParallelTracks, lintSpecs, ROOT_DIR } from '../sdd_cli.mjs';

function makeMockContainer() {
  return { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
}

function makeKaifengState({
  scenarioId = '1126_jingkang',
  nodeId = 'kaifeng',
  careerTier = 1,
  purse = 0.22,
  phaseIndex = 1,
  campaignMode = 'yuefei_chronicle',
  volumeId = 'vol1_jingkang_snow',
  stageId = 'kaifeng_arrival'
} = {}) {
  const world = createWorldState(scenarioId);
  const phases = ['dawn', 'day', 'dusk', 'night'];
  world.phaseIndex = phaseIndex;
  world.phase = phases[phaseIndex] || 'day';
  world.playerLocation = { nodeId, inTransit: false };
  for (const node of Object.values(world.nodes)) {
    node.buildings = resolveNodeBuildings(node.id, node.prosperity, world.phase, scenarioId);
  }
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  const chronicle = campaignMode === 'yuefei_chronicle'
    ? createChronicleCampaignState(campaignMode, volumeId)
    : { mode: 'free_era', volumeId: null };
  if (chronicle && stageId) chronicle.stageId = stageId;
  world._campaign = chronicle;
  return {
    scenarioId,
    year: world.year,
    playerId: 'yue_fei',
    careerTier,
    merit: careerTier >= 3 ? 320 : careerTier === 2 ? 120 : 0,
    stamina: 70,
    world,
    intel: createIntelState(world, 'song_court'),
    roster,
    chronicle,
    retinue: { members: {}, assignments: {}, favorReadyByMember: {} },
    ledger: createLedger(purse, careerTier >= 3 ? 600 : 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    regiments: [],
    activeCases: {},
    completedCases: [],
    leverageBag: [],
    ownedProperties: {},
    customCases: [],
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    storyFlags: {
      kaifengArrivalSeen: true,
      completedArcs: { yue_1126_kaifeng_yamen_snub: true },
      arcChoices: {},
      roadBeatsTriggered: {}
    }
  };
}

function assertSpec114Compliance(label, sceneSpec) {
  assert.ok(sceneSpec && Array.isArray(sceneSpec.beats) && sceneSpec.beats.length >= 3, `${label}: 缺少 beats`);
  let streakSide = null;
  let streakCount = 0;
  for (const beat of sceneSpec.beats) {
    if (beat.kind === 'dialogue' && !beat.isInnerThought) {
      assert.equal(/[【】]/.test(beat.text || ''), false, `${label}: 口语严禁含【】`);
      const side = beat.isSelf ? 'self' : (beat.speaker || 'npc');
      streakCount = side === streakSide ? streakCount + 1 : 1;
      streakSide = side;
      assert.ok(streakCount <= 2, `${label}: 单方连续开口 ${streakCount} 拍`);
    }
    if (beat.kind === 'choice') {
      assert.ok(Array.isArray(beat.choices) && beat.choices.length >= 2, `${label}: choice 至少 2 项`);
    }
  }
}

export async function runTests({ pass }) {
  // AC-145-01: 樊楼一楼散座 vs 二楼雅阁双重门
  const gsPoorT1 = makeKaifengState({ careerTier: 1, purse: 0.22, phaseIndex: 3 });
  assert.equal(canAscendLuxuryUpperFloor(gsPoorT1, 'kaifeng'), false);
  const vT1 = visitBuilding(gsPoorT1, 'pleasure_pavilion');
  assert.equal(vT1.ok, true);
  assert.equal(vT1.bounced, false);
  assert.equal(vT1.access?.accessLevel, 'tavern_ground_hall');
  assert.notEqual(vT1.access?.hostActor?.id, 'li_shishi');
  assert.equal(vT1.capturedLeverage, null);

  const gsPoorT2 = makeKaifengState({ careerTier: 2, purse: 0.35, phaseIndex: 3, stageId: 'grassroots_twin_cases' });
  assert.equal(canAscendLuxuryUpperFloor(gsPoorT2, 'kaifeng'), false);
  const panoDom = makeMockContainer();
  renderSettlementView(panoDom, gsPoorT2, null, {});
  assert.equal(panoDom.innerHTML.includes('李师师 在堂'), false);

  gsPoorT2.openBuildingId = 'pleasure_pavilion';
  const hallDom = makeMockContainer();
  renderSettlementView(hallDom, gsPoorT2, null, {});
  assert.ok(hallDom.innerHTML.includes('一楼市井散座'));
  assert.equal(hallDom.innerHTML.includes('李师师'), false);
  assert.equal(hallDom.innerHTML.includes('data-act="buy-tavern"'), false);

  const stamBefore = gsPoorT2.stamina;
  const purseBefore = gsPoorT2.ledger.personalPurse;
  const drinkRes = drinkTavernGroundWine(gsPoorT2);
  assert.equal(drinkRes.ok, true);
  assert.ok(gsPoorT2.stamina > stamBefore && gsPoorT2.ledger.personalPurse < purseBefore);

  const stairBlock = tryAscendLuxuryUpperFloor(gsPoorT2);
  assert.equal(stairBlock.bouncedAtStairs, true);
  assert.ok(/二贯/.test(stairBlock.narrative));

  const gsRichT2 = makeKaifengState({ careerTier: 2, purse: 2.4, phaseIndex: 3, stageId: 'grassroots_twin_cases' });
  assert.equal(canAscendLuxuryUpperFloor(gsRichT2, 'kaifeng'), true);
  assert.equal(visitBuilding(gsRichT2, 'pleasure_pavilion').access?.accessLevel, 'open_venue');

  pass('歌馆酒楼一楼散座与二楼雅阁双重门', '<2贯入一楼散座饮酒听风声且梯口拦阻不见李师师，>=2贯或三阶直登二楼雅阁', ['AC-145-01']);

  // AC-145-02: 城南粮仓第一重门（校场引导亲赴官仓，无证验米遭顶回）
  const gsCase = makeKaifengState({ careerTier: 2, purse: 0.45, phaseIndex: 1, stageId: 'grassroots_twin_cases' });
  const bBefore = visitBuilding(gsCase, 'barracks');
  assert.ok(bBefore.access.allowedActions.some((a) => (a.attrs || '').includes('goto-capital-granary')));
  const mBefore = visitBuilding(gsCase, 'market_ward');
  assert.equal(mBefore.access.allowedActions.some((a) => (a.attrs || '').includes('granary_market_clue')), false);

  const unprovHook = dispatchStoryHook('grassroots_duty', gsCase, { nodeId: 'kaifeng', dutyStage: 'granary' });
  assert.equal(unprovHook.matched, true);
  assertSpec114Compliance('粮仓无证碰壁戏', unprovHook.sceneSpec);
  const unprovRes = unprovHook.onChoice('granary_seek_market_proof');
  assert.equal(unprovRes.inspectedOnly, true);
  assert.equal(Boolean(gsCase.storyFlags?.granaryInvestigation?.inspectedGranary), true);
  assert.equal(Boolean(gsCase.chronicle?.twinCasesDone?.granary), false);

  const rumorDrink = drinkTavernGroundWine(gsCase);
  assert.ok(/复合坊市|张牙侩/.test(rumorDrink.narrative) && /二楼/.test(rumorDrink.narrative));

  pass('城南粮仓第一重门（亲验霉米无证驳回与酒肆双线索风声）', '校场不再原地结案，首探官仓无证被顶回并激活全城查赃线索链', ['AC-145-02']);

  // AC-145-03: 解法一（复合坊市查获刮印官封 -> 返城南官仓拍证 1v1 舌战王仓吏）
  const mAfter = visitBuilding(gsCase, 'market_ward');
  assert.equal(mAfter.access?.hasStoryPresenceCue, true);
  assert.ok(mAfter.access.allowedActions.some((a) => (a.attrs || '').includes('granary_market_clue')));

  const clueHook = dispatchStoryHook('grassroots_duty', gsCase, { nodeId: 'kaifeng', dutyStage: 'granary_market_clue' });
  assert.equal(clueHook.matched, true);
  assertSpec114Compliance('复合坊市查赃戏', clueHook.sceneSpec);
  clueHook.onChoice('seize_scraped_sack_seal');
  assert.equal(Boolean(gsCase.storyFlags?.granaryInvestigation?.marketSealFound), true);

  const gWithProof = dispatchStoryHook('grassroots_duty', gsCase, { nodeId: 'kaifeng', dutyStage: 'granary' });
  assertSpec114Compliance('携封条重返官仓质辩戏', gWithProof.sceneSpec);
  const debateAct = gWithProof.onChoice('granary_debate_clerk');
  assert.ok(debateAct.launchDuel && debateAct.launchDuel.mode === 'debate');
  const debateAfter = debateAct.onDuelComplete({ winner: 'player' });
  assertSpec114Compliance('舌战王仓吏余韵', debateAfter.aftermathSceneSpec);
  assert.equal(gsCase.chronicle.twinCasesDone.granary, true);

  pass('解法一：复合坊市查获刮印官封 -> 返城南官仓拍证舌战破案', '官仓碰壁 -> 坊市抓刮印麻袋 -> 返官仓 1v1 文战王仓吏夺回新米', ['AC-145-03']);

  // AC-145-04: 解法二（攒足二贯登樊楼二楼获李师师原票把柄）与解法三（返校场试枪张宪借粮）
  const gsPath2 = makeKaifengState({ careerTier: 2, purse: 0.5, phaseIndex: 3, stageId: 'grassroots_twin_cases' });
  dispatchStoryHook('grassroots_duty', gsPath2, { nodeId: 'kaifeng', dutyStage: 'granary' }).onChoice('granary_seek_other_way');
  assert.equal(
    visitBuilding(gsPath2, 'pleasure_pavilion').access.allowedActions.some((a) => (a.attrs || '').includes('granary_fanlou_vip')),
    false
  );
  assert.equal(dispatchStoryHook('grassroots_duty', gsPath2, { nodeId: 'kaifeng', dutyStage: 'granary_fanlou_vip' }).matched, false);

  gsPath2.ledger.personalPurse = 2.2;
  assert.ok(
    visitBuilding(gsPath2, 'pleasure_pavilion').access.allowedActions.some((a) => (a.attrs || '').includes('granary_fanlou_vip'))
  );
  const vipHook = dispatchStoryHook('grassroots_duty', gsPath2, { nodeId: 'kaifeng', dutyStage: 'granary_fanlou_vip' });
  assert.equal(vipHook.matched, true);
  assertSpec114Compliance('樊楼二楼李师师查倒粮原票戏', vipHook.sceneSpec);
  vipHook.onChoice('accept_shishi_voucher_help');
  assert.equal(gsPath2.chronicle.twinCasesDone.granary, true);
  assert.ok(gsPath2.leverageBag.some((ev) => ev.id === 'ev_duchong_granary_embezzle'));

  const gsPath3 = makeKaifengState({ careerTier: 2, purse: 0.3, phaseIndex: 1, stageId: 'grassroots_twin_cases' });
  assert.equal(dispatchStoryHook('grassroots_duty', gsPath3, { nodeId: 'kaifeng', dutyStage: 'granary_zhang_xian' }).matched, false);
  dispatchStoryHook('grassroots_duty', gsPath3, { nodeId: 'kaifeng', dutyStage: 'granary' }).onChoice('granary_seek_other_way');
  assert.ok(visitBuilding(gsPath3, 'barracks').access.allowedActions.some((a) => (a.attrs || '').includes('granary_zhang_xian')));
  const zxHook = dispatchStoryHook('grassroots_duty', gsPath3, { nodeId: 'kaifeng', dutyStage: 'granary_zhang_xian' });
  assert.equal(zxHook.matched, true);
  assertSpec114Compliance('后校场寻张宪切磋借粮戏', zxHook.sceneSpec);
  const zxDuel = zxHook.onChoice('spar_zhang_xian_for_grain');
  assert.ok(zxDuel.launchDuel && zxDuel.launchDuel.opponent.id === 'zhang_xian');
  const zxAfter = zxDuel.onDuelComplete({ winner: 'player' });
  assertSpec114Compliance('张宪切磋相惜拨粮余韵', zxAfter.aftermathSceneSpec);
  assert.equal(gsPath3.chronicle.twinCasesDone.granary, true);
  assert.equal(gsPath3.storyFlags.zhangXianBefriended, true);

  pass('解法二（二贯登樊楼雅阁获原票）与解法三（返校场试枪张宪借粮）闭环', '三条破局路线均须先经官仓验米碰壁并跑通真实空间前置', ['AC-145-04']);

  // AC-145-05: 1134 临安夜访抓把柄零回归、SDD Lint 0 errors 与 SPEC-109 零锁冲突
  const gsLinan1134 = makeKaifengState({
    scenarioId: '1134_shaoxing',
    nodeId: 'linan',
    careerTier: 4,
    purse: 12,
    phaseIndex: 3,
    campaignMode: 'free_era'
  });
  const linanVisit = visitBuilding(gsLinan1134, 'pleasure_pavilion');
  assert.equal(linanVisit.access?.accessLevel, 'open_venue');
  assert.ok(linanVisit.capturedLeverage);

  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 错误: ${lint.errors.join('; ')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `并行轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

  pass('SPEC-114 活人对话门禁、1134 丰乐楼夜访零回归与并行锁守护', '全四幕新编剧场全过乒乓门禁，1134 子夜抓把柄完好，SDD Lint 0 errors', ['AC-145-05']);
}
