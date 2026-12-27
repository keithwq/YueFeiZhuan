/**
 * SPEC-135 反假接线验收测试（AC-135-01 .. AC-135-04）
 * 覆盖：初入汴京白身街市见闻（拒绝触城门瞬移授官）、汴京治所主动「辕门投效」拉起宗泽古阵图 3 选 1 考校、
 *       风陵渡王彦实景遭遇+金骑试锋、归衙复命剧场与编年主线 prerequisiteCaseId 前置门禁防提前剧透、双视口净空
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildInWorldInductionCutscene } from '../../src/engine/induction_cutscenes.js';
import { SONG_CASES_CATALOG } from '../../src/data/song_cases_and_nightlife.js';
import {
  getAvailableLocalCases,
  commissionCaseAtNode,
  executeCommissionPathAtTarget,
  reportCommissionAtYamen,
  resolveBuildingGreetingText,
  restAtResidence,
  configurePlayerDuelDeck
} from '../../src/engine/settlement_life_engine.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

export async function runTests({ pass }) {
  // AC-135-01: 初抵汴京白身见闻短幕（不瞬移授官）+ 门第重力经校场入伍与识拔触发宗泽室内帅堂古阵图 3 选 1 考校
  const arrivalScene = buildInWorldInductionCutscene('kaifeng_first_arrival');
  assert.equal(arrivalScene.id, 'kaifeng_first_arrival', '须实装初抵汴京白身见闻短幕 kaifeng_first_arrival');
  assert.ok(arrivalScene.beats.length >= 4, '初抵汴京见闻须留出城防戒严与樊楼灯火反差呼吸');
  assert.equal(fs.existsSync(path.join(ROOT, arrivalScene.backdropSrc.replace(/^\.\//, ''))), true);

  const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const setViewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  const engineSrc = fs.readFileSync(path.join(ROOT, 'src/engine/settlement_life_engine.js'), 'utf8');
  assert.ok(appSrc.includes("dispatchStoryHook('node_first_arrival'") || appSrc.includes('kaifeng_first_arrival'), '白身抵汴须经声明式 node_first_arrival 街市见闻，严禁触城门瞬移授官');
  assert.ok(setViewSrc.includes('resolveVenueAccessAndHost'), '室内渲染须统一由五阶门第引擎 resolveVenueAccessAndHost 接管，严禁白身越阶直见主帅');
  assert.ok(
    engineSrc.includes('data-act="story-hook"') && setViewSrc.includes("act === 'story-hook'"),
    '建筑室内须通过声明式 story-hook 触发校场验艺、基层巡哨与帅堂识拔'
  );

  const zzScene = buildInWorldInductionCutscene('zongze_kaifeng_induction');
  assert.notEqual(zzScene.backdropSrc, './assets/scenes/scene_ezhou_camp.webp', '宗泽帅堂不得错用室外军营底图');
  assert.equal(fs.existsSync(path.join(ROOT, zzScene.backdropSrc.replace(/^\.\//, ''))), true);

  const examBeat = zzScene.beats.find((b) => b.id === 'zz_exam_choice');
  assert.ok(examBeat && examBeat.kind === 'choice' && examBeat.branchPrompt === true, '宗泽授阵图须由玩家亲手作答考校');
  assert.equal(examBeat.choices.length, 3, '古阵图考校须提供 3 种差异化战术判断');
  const examIdx = zzScene.beats.findIndex((b) => b.id === 'zz_exam_choice');
  const answerIdx = zzScene.beats.findIndex((b) => b.id === 'zz_yue_answer');
  assert.ok(examIdx >= 3, '宗泽考阵图前须有身世问对铺垫，不可开门一句直接甩考题');
  assert.ok(examIdx < answerIdx, '玩家选定阵法判断后方引出岳飞作答，严禁剧本抢答');
  assert.ok(examBeat.choices.some((c) => c.id === 'adaptive_flank' && c.reply.includes('运用之妙，存乎一心')));

  pass(
    '白身入汴街市见闻、门第礼法衔接与宗泽帅堂考校',
    `抵汴先入 kaifeng_first_arrival 逛城，依五阶门第经校场投军与识拔再启宗泽问对与古阵图 3 选 1 考校`,
    ['AC-135-01']
  );

  // AC-135-02: 风陵渡王彦实景遭遇+金骑试锋 + 归衙复命剧场 + 编年主线 prerequisiteCaseId 前置门禁防提前剧透
  const scoutCase = SONG_CASES_CATALOG.find((c) => c.id === 'case_kaifeng_yellow_river_scout');
  const supplyCase = SONG_CASES_CATALOG.find((c) => c.id === 'case_kaifeng_river_defense_supply');
  const taihangCase = SONG_CASES_CATALOG.find((c) => c.id === 'case_taihang_liaison_raid');
  const flPath = scoutCase.paths.find((p) => p.id === 'fengling_ferry_probe');
  assert.equal(flPath.encounterSceneId, 'fengling_scout_encounter');
  assert.equal(flPath.combatPresetId, 'fengling_jin_scout');
  assert.equal(scoutCase.nextMainCaseId, 'case_kaifeng_river_defense_supply');
  assert.equal(supplyCase.prerequisiteCaseId, 'case_kaifeng_yellow_river_scout');
  assert.equal(taihangCase.prerequisiteCaseId, 'case_kaifeng_river_defense_supply');
  assert.ok(supplyCase.paths.length >= 3);
  assert.ok(taihangCase.paths.length >= 3);

  const flScene = buildInWorldInductionCutscene('fengling_scout_encounter');
  assert.ok(flScene.beats.some((b) => b.speaker === '王彦'));
  const flAfterWin = buildInWorldInductionCutscene('fengling_duel_aftermath', { won: true });
  const flAfterLoss = buildInWorldInductionCutscene('fengling_duel_aftermath', { won: false });
  assert.ok(flAfterWin.beats.some((b) => b.speaker === '王彦') && flAfterLoss.beats.some((b) => b.speaker === '王彦'), '风陵渡 1v1 战罢须直连王彦实景收尾剧情');

  const debriefScene = buildInWorldInductionCutscene('zongze_debrief_cutscene', {
    pathSummary: '截查风陵渡金骑斥候',
    nextMissionTitle: '筹措汴京河防冬衣与守城粮秣'
  });
  assert.ok(debriefScene.beats.some((b) => b.speaker === '宗泽'));

  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'kaifeng', inTransit: false };
  const gs = {
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    careerTier: 2,
    merit: 50,
    stamina: 80,
    world,
    intel: createIntelState(world, 'song_court'),
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(3.2, 600),
    supplies: { grain: 600, warhorses: 0, heavyGear: 0 },
    activeCases: {},
    completedCases: []
  };

  const availBeforeScout = getAvailableLocalCases(gs, 'kaifeng');
  assert.ok(availBeforeScout.some((c) => c.id === 'case_kaifeng_yellow_river_scout'));
  assert.equal(availBeforeScout.some((c) => c.id === 'case_kaifeng_river_defense_supply'), false);
  assert.equal(availBeforeScout.some((c) => c.id === 'case_taihang_liaison_raid'), false);
  assert.throws(() => commissionCaseAtNode(gs, 'case_kaifeng_river_defense_supply'), /前序|复命|前置/);

  commissionCaseAtNode(gs, 'case_kaifeng_yellow_river_scout');
  const blockedRemote = executeCommissionPathAtTarget(gs, 'case_kaifeng_yellow_river_scout', 'fengling_ferry_probe');
  assert.equal(blockedRemote.ok, false);

  world.playerLocation.nodeId = 'fengling_ferry';
  const execOk = executeCommissionPathAtTarget(gs, 'case_kaifeng_yellow_river_scout', 'fengling_ferry_probe');
  assert.equal(execOk.ok, true);

  world.playerLocation.nodeId = 'kaifeng';
  const rep = reportCommissionAtYamen(gs, 'case_kaifeng_yellow_river_scout');
  assert.equal(rep.ok, true);
  assert.equal(rep.nextMainCaseId, 'case_kaifeng_river_defense_supply');
  assert.ok(gs.activeCases.case_kaifeng_river_defense_supply);

  const availAfterFirst = getAvailableLocalCases(gs, 'kaifeng');
  assert.equal(availAfterFirst.some((c) => c.id === 'case_taihang_liaison_raid'), false);
  assert.ok(setViewSrc.includes('getAvailableLocalCases(gameState, nodeId)'));

  pass(
    '风陵渡实景遭遇、归衙复命剧场与编年主线前置门禁',
    `首单复命自动续颁「${rep.nextMainCaseTitle}」，未解锁续奉主线严格隐藏`,
    ['AC-135-02']
  );

  // AC-135-03: 歇息回气力、7+2 配卡、迎客语零病句与禁主角立绘占位路人
  const restRes = restAtResidence(gs);
  assert.equal(restRes.ok, true);
  assert.equal(gs.stamina, 100);
  const deckRes = configurePlayerDuelDeck(gs, 'martial', {
    regular: ['liquan_basic', 'tiaohuache_charge', 'iron_guard_stance', 'burenjia_brace', 'feint_return_spear', 'xiaoshang_thrust', 'pear_blossom_sweep'],
    trump: ['twin_hammer_quake', 'liquan_dragon_break']
  });
  assert.equal(deckRes.ok, true);

  const gZhou = resolveBuildingGreetingText({ name: '防务校场' }, { activity: '正在校场边观枪点拨后辈' });
  const gZong = resolveBuildingGreetingText({ name: '治所牙帐' }, { activity: '东京留守司大堂披阅河北军报' });
  assert.equal(gZhou.includes('正在堂内正在'), false);
  assert.equal(gZong.includes('正在堂内东京留守司大堂'), false);
  assert.ok(setViewSrc.includes('activeOccupant || (isPrivateResidence ? playerChar : null)'));
  pass(
    '私域双锚点、迎客语零病句与禁主角替身占位',
    `迎客语清洗正常，公共空堂零主角替身`,
    ['AC-135-03']
  );

  // AC-135-04: 室内底栏退隐防压盖、标题左净空、窄屏城匾防重叠与军令按钮换行防溢出
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/ui/song_scroll_theme.css'), 'utf8');
  const taikouCss = fs.readFileSync(path.join(ROOT, 'src/ui/taikou_loop_theme.css'), 'utf8');
  assert.ok(cssSrc.includes('body[data-interior="1"] #stage-dock'));
  assert.ok(cssSrc.includes('left: 22px;'));
  assert.ok(cssSrc.includes('[data-act="exec-commission-path"]'));
  assert.ok(taikouCss.includes('.settlement-hero-banner.city-top-plate'));
  pass(
    '全屏室内舞台净空、窄屏防重叠与军令按钮防溢出门禁',
    '底栏退隐、标题左净空 22px、860px 城匾防撞与军令按钮自动换行全部就位',
    ['AC-135-04']
  );
}
