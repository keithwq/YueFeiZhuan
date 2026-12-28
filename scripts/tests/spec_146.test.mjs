/**
 * SPEC-146 反假接线自动化验收测试（AC-146-01 .. AC-146-05）
 */
import assert from 'node:assert/strict';

import { resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import {
  assignRetinueAssistance,
  recruitRetinueMember,
  resolveMonthlyCouncilOutcome
} from '../../src/engine/retinue_and_council_engine.js';
import {
  acquireHostileInfiltrationPass,
  coordinateAlliedJointDefense,
  earnAlliedBarracksEndorsement,
  hasCrossPrefectureWarHallAccess,
  sabotageHostileCampWithPass,
  visitBuilding
} from '../../src/engine/settlement_life_engine.js';
import { dispatchStoryHook } from '../../src/engine/story_arc_dispatcher.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { analyzeParallelTracks, lintSpecs, ROOT_DIR } from '../sdd_cli.mjs';

function makeMockContainer() {
  return { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
}

function makePrefectureState({
  scenarioId = '1126_jingkang',
  nodeId = 'kaifeng',
  careerTier = 2,
  purse = 0.8,
  phaseIndex = 2,
  campaignMode = 'yuefei_chronicle',
  volumeId = 'vol1_jingkang_snow',
  stageId = 'grassroots_twin_cases'
} = {}) {
  const world = createWorldState(scenarioId);
  const phases = ['dawn', 'day', 'dusk', 'night'];
  world.phaseIndex = phaseIndex;
  world.phase = phases[phaseIndex] || 'dusk';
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
    merit: careerTier >= 3 ? 320 : 120,
    stamina: 85,
    world,
    intel: createIntelState(world, 'song_court'),
    roster,
    chronicle,
    retinue: { members: {}, assignments: {}, favorReadyByMember: {} },
    ledger: createLedger(purse, careerTier >= 3 ? 600 : 0),
    supplies: { grain: 200, warhorses: 10, heavyGear: 10 },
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
  // AC-146-01: 酸枣门夜防第一重门（未赴勾栏瓦舍踩点前盲巡漏网碰壁）
  const gsPatrol = makePrefectureState({ nodeId: 'kaifeng', careerTier: 2, stageId: 'grassroots_twin_cases' });
  recruitRetinueMember(gsPatrol, 'ji_qian');
  recruitRetinueMember(gsPatrol, 'niu_gao');

  const blindHook = dispatchStoryHook('grassroots_duty', gsPatrol, { nodeId: 'kaifeng', dutyStage: 'wall_patrol' });
  assert.equal(blindHook.matched, true);
  assertSpec114Compliance('酸枣门盲巡惊蛇碰壁戏', blindHook.sceneSpec);
  const blindRes = blindHook.onChoice('wall_patrol_go_teahouse');
  assert.equal(blindRes.scoutRequired, true, '未踩点前出巡不得凭空抓获细作');
  assert.equal(Boolean(gsPatrol.storyFlags?.wallPatrolInvestigation?.patrolAttempted), true);
  assert.equal(Boolean(gsPatrol.chronicle?.twinCasesDone?.wallPatrol), false, '盲巡漏网后 wallPatrol 必须保持 false');

  pass('酸枣门夜防第一重门（盲巡惊蛇漏网碰壁）', '未赴瓦舍摸清赤灯切口前盲巡必扑空，引导玩家进入城内踩点', ['AC-146-01']);

  // AC-146-02: 勾栏瓦舍茶坊摸清三更赤灯切口 + 同袍布防协同收网
  const teahouseVisit = visitBuilding(gsPatrol, 'yijian_teahouse');
  assert.equal(teahouseVisit.ok, true);
  assert.equal(teahouseVisit.access?.hasStoryPresenceCue, true, '夜防待踩点时勾栏瓦舍茶坊须点亮暖黄线索灯点');
  assert.ok(
    teahouseVisit.access.allowedActions.some((a) => (a.attrs || '').includes('wall_patrol_scout')),
    '勾栏瓦舍茶坊须提供「茶座暗察北门货郎切口」主行动'
  );

  const scoutHook = dispatchStoryHook('grassroots_duty', gsPatrol, { nodeId: 'kaifeng', dutyStage: 'wall_patrol_scout' });
  assert.equal(scoutHook.matched, true);
  assertSpec114Compliance('勾栏瓦舍茶博士踩点戏', scoutHook.sceneSpec);
  scoutHook.onChoice('lock_red_lantern_signal');
  assert.equal(Boolean(gsPatrol.storyFlags?.wallPatrolInvestigation?.teahouseSignalScouted), true);

  // 行辕营帐预先委派吉倩与牛皋协防暗巷酒肆，收网享额外密银与兵略加成
  assignRetinueAssistance(gsPatrol, 'ji_qian', 'wall_patrol_alley');
  assignRetinueAssistance(gsPatrol, 'niu_gao', 'wall_patrol_tavern');
  const purseBeforeAmbush = gsPatrol.ledger.personalPurse;

  const ambushHook = dispatchStoryHook('grassroots_duty', gsPatrol, { nodeId: 'kaifeng', dutyStage: 'wall_patrol' });
  assert.equal(ambushHook.matched, true);
  assertSpec114Compliance('酸枣门三更收网擒金探戏', ambushHook.sceneSpec);
  const ambushRes = ambushHook.onChoice('assign_comrades_ambush');
  assertSpec114Compliance('酸枣门擒探余韵戏', ambushRes.aftermathSceneSpec);
  assert.equal(gsPatrol.chronicle.twinCasesDone.wallPatrol, true, '踩点后三更收网必须正式完结酸枣门夜防');
  assert.ok(gsPatrol.ledger.personalPurse > purseBeforeAmbush, '同袍预先布防收网应缴获细作密银加成');

  pass('勾栏瓦舍茶坊踩点摸切口与同袍协同收网', '第 6 栋勾栏瓦舍茶坊正式承担主线踩点职能，摸清三更赤灯切口后收网擒探闭环', ['AC-146-02']);

  // AC-146-03: 卷二友军他镇「客馆偏厅 vs 内堂帅帐」太阁 3 二重门
  const gsVol2Allied = makePrefectureState({
    nodeId: 'xiangzhou',
    careerTier: 3,
    volumeId: 'vol2_heshuo_edge',
    stageId: 'vol2_monthly_council'
  });
  assert.equal(hasCrossPrefectureWarHallAccess(gsVol2Allied, 'xiangzhou'), false, '三阶客将无虎符无引荐时不得直闯他镇帅帐');

  const panoAllied = makeMockContainer();
  renderSettlementView(panoAllied, gsVol2Allied, null, {});
  assert.equal(panoAllied.innerHTML.includes('王彦 在堂'), false, '未获他镇内堂准入前全景不得剧透「王彦 在堂」');

  const vYamenBlocked = visitBuilding(gsVol2Allied, 'yamen');
  assert.equal(vYamenBlocked.access?.accessLevel, 'allied_antechamber', '无虎符无引荐须停步客馆偏厅');
  assert.notEqual(vYamenBlocked.access?.hostActor?.id, 'wang_yan', '客馆偏厅由签判知客奉茶，不见本镇主帅王彦');

  // 路径 A：赴本镇防务校场演武立威获驻军引荐 -> 开启内堂帅帐见王彦共议河防
  const vBarracksAllied = visitBuilding(gsVol2Allied, 'barracks');
  assert.ok(vBarracksAllied.access.allowedActions.some((a) => (a.attrs || '').includes('allied-barracks-endorse')));
  const endorseRes = earnAlliedBarracksEndorsement(gsVol2Allied, 'xiangzhou');
  assert.equal(endorseRes.ok, true);
  assert.equal(hasCrossPrefectureWarHallAccess(gsVol2Allied, 'xiangzhou'), true);

  const vYamenInner = visitBuilding(gsVol2Allied, 'yamen');
  assert.equal(vYamenInner.access?.accessLevel, 'allied_inner_hall');
  assert.equal(vYamenInner.access?.hostActor?.id, 'wang_yan', '获校场引荐后应直入内堂见相州主帅王彦');
  const grainBefore = gsVol2Allied.supplies.grain;
  const jointRes = coordinateAlliedJointDefense(gsVol2Allied, 'xiangzhou');
  assert.equal(jointRes.ok, true);
  assert.ok(gsVol2Allied.supplies.grain > grainBefore, '共议河防联兵策应须真实获友军协拨军粮');

  // 路径 B：持东京留守司月度大帐军令虎符赴他镇（如太行山寨）直接开堂
  const gsVol2Mandate = makePrefectureState({
    nodeId: 'taihang_camp',
    careerTier: 3,
    volumeId: 'vol2_heshuo_edge',
    stageId: 'vol2_monthly_council'
  });
  assert.equal(hasCrossPrefectureWarHallAccess(gsVol2Mandate, 'taihang_camp'), false);
  resolveMonthlyCouncilOutcome(gsVol2Mandate, 'scout_yellow_river_mandate');
  assert.equal(hasCrossPrefectureWarHallAccess(gsVol2Mandate, 'taihang_camp'), true, '持留守司月度军令虎符应直接通行友军内堂帅帐');

  pass('卷二友军他镇「客馆偏厅 vs 内堂帅帐」二重门', '无凭证停步偏厅不见主帅，凭本镇校场演武立威或留守司虎符叩开内堂共议联防', ['AC-146-03']);

  // AC-146-04: 卷二敌占前沿（洛阳残破营垒 / 风陵渡防务校场）潜入二重门
  const gsHostile = makePrefectureState({
    nodeId: 'luoyang',
    careerTier: 3,
    phaseIndex: 3,
    volumeId: 'vol2_heshuo_edge',
    stageId: 'vol2_monthly_council'
  });
  const luoyangCampId = gsHostile.world.nodes.luoyang.buildings.find((b) =>
    ['barracks', 'ruined_camp', 'meng_an_hunting'].includes(b.id)
  )?.id || 'ruined_camp';
  const bounceCamp = visitBuilding(gsHostile, luoyangCampId);
  assert.equal(bounceCamp.bounced, true, '无夜行伪牌硬闯洛阳敌军大营必须门前挡驾弹出');

  // 赴洛阳忠义社暗桩 / 伤兵义庄密接河洛义士取得单次夜行伪牌
  const cellId = gsHostile.world.nodes.luoyang.buildings.find((b) =>
    ['loyalist_cell', 'wounded_hospice', 'market_ward'].includes(b.id) && b.isOpenNow
  )?.id || 'wounded_hospice';
  const cellVisit = visitBuilding(gsHostile, cellId);
  assert.ok(cellVisit.access.allowedActions.some((a) => (a.attrs || '').includes('acquire-infiltration-pass')));
  const passRes = acquireHostileInfiltrationPass(gsHostile, 'luoyang');
  assert.equal(passRes.ok, true);
  assert.equal(Boolean(gsHostile.storyFlags?.hostileInfiltrationPass?.luoyang), true);

  // 持伪牌潜入敌军大营夜袭焚粮，且核销单次伪牌
  const enterEnemyCamp = visitBuilding(gsHostile, luoyangCampId);
  assert.ok(!enterEnemyCamp.bounced, '持夜行伪牌应成功潜入敌营内部');
  assert.equal(enterEnemyCamp.access?.accessLevel, 'hostile_infiltrated_camp');
  const pressureBeforeRaid = gsHostile.chronicle.jinPressure;
  const horsesBeforeRaid = gsHostile.supplies.warhorses;
  const raidRes = sabotageHostileCampWithPass(gsHostile, 'luoyang');
  assert.equal(raidRes.ok, true);
  assert.ok(gsHostile.chronicle.jinPressure < pressureBeforeRaid && gsHostile.supplies.warhorses > horsesBeforeRaid);
  assert.equal(Boolean(gsHostile.storyFlags?.hostileInfiltrationPass?.luoyang), false, '夜袭焚粮后单次伪牌必须立即核销');
  assert.equal(visitBuilding(gsHostile, luoyangCampId).bounced, true, '伪牌核销后再闯敌营恢复门前挡驾弹出');

  // 风陵渡（军管屯垦敌营 barracks + 复合坊市 market_ward）同构潜入闭环校验
  const gsFengling = makePrefectureState({
    nodeId: 'fengling_ferry',
    careerTier: 3,
    phaseIndex: 3,
    volumeId: 'vol2_heshuo_edge',
    stageId: 'vol2_monthly_council'
  });
  assert.equal(visitBuilding(gsFengling, 'barracks').bounced, true, '无伪牌闯风陵渡金营须门前弹出');
  assert.equal(acquireHostileInfiltrationPass(gsFengling, 'fengling_ferry').ok, true);
  assert.equal(visitBuilding(gsFengling, 'barracks').access?.accessLevel, 'hostile_infiltrated_camp');

  pass('卷二敌占前沿潜入二重门（暗桩取伪牌 -> 潜入敌营夜袭焚粮）', '洛阳/风陵渡无伪牌门前弹出，取河洛义士单次伪牌潜袭焚粮夺马并自动核销防刷', ['AC-146-04']);

  // AC-146-05: SDD Lint 0 errors 与 SPEC-109 并行锁零冲突
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 错误: ${lint.errors.join('; ')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `并行轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

  pass('SPEC-114 活人对话门禁、全量回归与并行锁守护', '新增瓦舍踩点与盲巡剧场全过乒乓门禁，SDD Lint 0 errors，零触碰 SPEC-109', ['AC-146-05']);
}
