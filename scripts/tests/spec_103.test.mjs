/**
 * SPEC-103 反假接线自动化验收测试（AC-103-01 .. AC-103-04）
 */
import assert from 'node:assert/strict';
import { createWorldState, advancePhase } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState, getNodeIntelView } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import {
  NPC_DAILY_SCHEDULES,
  SONG_CASES_CATALOG,
  NIGHTLIFE_ACTIVITIES
} from '../../src/data/song_cases_and_nightlife.js';
import {
  getSettlementPresence,
  visitBuilding,
  runNightlifeAction,
  acquirePropertyOrOffice,
  upgradeSettlementBuilding,
  collectPassiveTavernIntel,
  acceptSongCase,
  resolveSongCasePath
} from '../../src/engine/settlement_life_engine.js';
import {
  createYijianUgcState,
  postWallNote,
  endorseWallNote,
  exportInspirationSlip,
  invokeStorytellerAdapter,
  injectStoryPackIntoWorld,
  encodeStorySeedCode,
  decodeStorySeedCode,
  setHistoryMode
} from '../../src/engine/yijian_storyteller_ugc.js';

export async function runTests({ pass }) {
  const world = createWorldState('1134_shaoxing');
  const intel = createIntelState(world, 'song_yue');
  const roster = buildActiveRosterForScenario('1134_shaoxing', 1134);
  const ledger = createLedger(5000, 12000);
  const gameState = {
    world,
    intel,
    roster,
    ledger,
    playerId: 'yue_fei',
    leverageBag: [],
    ownedProperties: {},
    activeCases: {},
    completedCases: [],
    supplies: { grain: 2000, warhorses: 80, heavyGear: 120 },
    customNpcs: [],
    customCases: [],
    customCards: [],
    ugc: createYijianUgcState()
  };

  // AC-103-01: 朝昼暮夜四时辰建筑开放与 1-4 活人流动 + 子夜撞破道学御史吃花酒/受贿捕获把柄牌
  world.playerLocation = { nodeId: 'linan', inTransit: false };
  world.phaseIndex = 1;
  world.phase = 'day';
  const dayPresence = getSettlementPresence(world, roster, 'linan');
  assert.ok(dayPresence.people.length >= 1 && dayPresence.people.length <= 4, '过客入城须呈 1-4 位在场活人牌席');
  assert.ok(NPC_DAILY_SCHEDULES.moqi_xie, '必须含道学御史万俟卨昼夜反差作息');

  // 推进至子夜（night）并探访丰乐楼撞破万俟卨吃花酒收金贿
  world.phaseIndex = 3;
  world.phase = 'night';
  const nightPresence = getSettlementPresence(world, roster, 'linan');
  assert.notEqual(
    JSON.stringify(dayPresence.byBuilding.pleasure_pavilion || []),
    JSON.stringify(nightPresence.byBuilding.pleasure_pavilion || []),
    '昼夜建筑内活人必须真实流动'
  );
  const visitRes = visitBuilding(gameState, 'pleasure_pavilion');
  assert.ok(visitRes.capturedLeverage, '子夜撞破万俟卨花酒受贿必须真实捕获【阴私实证把柄牌】');
  assert.equal(visitRes.capturedLeverage.targetId, 'moqi_xie');
  assert.ok(visitRes.capturedLeverage.deterrencePower > 0 && visitRes.capturedLeverage.consumed === false);
  assert.ok(gameState.leverageBag.some((c) => c.id === visitRes.capturedLeverage.id));
  pass(
    '无宵禁昼夜人流与现场撞破抓把柄',
    `子夜丰乐楼撞破 ${visitRes.capturedLeverage.targetId}，捕获把柄「${visitRes.capturedLeverage.evidenceText}」`,
    ['AC-103-01']
  );

  // AC-103-02: 过客无法改造 -> 盘下酒楼成东家 -> 改造升级 + 全自动暗桩监听照亮迷雾 + 花酒窃密 + 盱眙黑渡走私
  assert.throws(
    () => upgradeSettlementBuilding(gameState, 'linan', 'pleasure_pavilion'),
    /过客|东家|主官/,
    '行脚过客期严禁改造聚落建筑'
  );
  const buyRes = acquirePropertyOrOffice(gameState, 'linan', 'pleasure_pavilion');
  assert.equal(buyRes.ok, true);
  const upgRes = upgradeSettlementBuilding(gameState, 'linan', 'pleasure_pavilion');
  assert.equal(upgRes.level, 2, '成为大东家后应解锁酒楼改造升级');

  const eavesdropRes = runNightlifeAction(gameState, 'fanlou_eavesdrop', { targetNodeId: 'kaifeng' });
  assert.equal(eavesdropRes.ok, true);
  assert.equal(getNodeIntelView(world, intel, 'kaifeng').visibility, 'revealed', '樊楼/丰乐楼屏风窃密须真实照亮敌境迷雾');

  // 跨月自动暗桩监听照亮临安深宫密折
  advancePhase(world, 4, intel);
  const passiveIntel = collectPassiveTavernIntel(gameState);
  assert.ok(passiveIntel.intercepted.length >= 1, '自家酒楼暗桩须每月自动截获过境权贵细作情报');
  assert.equal(getNodeIntelView(world, intel, 'linan').visibility, 'revealed');

  // 移步盱眙榷场子夜走私黑渡
  world.playerLocation = { nodeId: 'xuyi_market', inTransit: false };
  world.phaseIndex = 3;
  world.phase = 'night';
  const horsesBefore = gameState.supplies.warhorses;
  const smuggleRes = runNightlifeAction(gameState, 'reed_black_smuggle', {});
  assert.equal(smuggleRes.ok, true);
  assert.ok(gameState.supplies.warhorses > horsesBefore, '芦苇荡黑渡走私须真实获得战马/重械暴利');
  assert.ok(NIGHTLIFE_ACTIVITIES.length >= 5);
  pass(
    '过客/东家分层、暗桩监听网、花酒窃密与黑渡走私',
    `盘下酒楼升至 Lv.${upgRes.level}，暗桩截获 ${passiveIntel.intercepted.length} 份秘闻，黑渡增战马 ${gameState.supplies.warhorses - horsesBefore}`,
    ['AC-103-02']
  );

  // AC-103-03: 至少 6 桩一案多解宋代公案（每桩 >= 3 解），不同解法真实产生差异后果
  assert.ok(SONG_CASES_CATALOG.length >= 6, `宋代公案须 >= 6 桩，当前 ${SONG_CASES_CATALOG.length}`);
  for (const c of SONG_CASES_CATALOG) {
    assert.ok(c.paths.length >= 3, `公案 ${c.id} 必须至少有 3 种不同解法`);
  }
  const xiangyangCase = SONG_CASES_CATALOG.find((c) => c.id === 'case_xiangyang_grain');
  assert.ok(xiangyangCase.paths.length >= 4, '襄阳筹粮公案须含 4 解');

  acceptSongCase(gameState, 'case_xiangyang_grain');
  const grainBefore = gameState.supplies.grain;
  const artsBefore = roster.characters.yue_fei.skills.arts;
  const resPath = resolveSongCasePath(gameState, 'case_xiangyang_grain', 'poetry_charity_banquet');
  assert.equal(resPath.ok, true);
  assert.ok(gameState.supplies.grain > grainBefore, '词会募义粟须真实增粮');
  assert.ok(roster.characters.yue_fei.skills.arts >= artsBefore, '词会解法须真实影响修为/人情债');
  assert.ok(resPath.consequence.favorDebt || resPath.consequence.politicalRipple);
  pass(
    '6+ 桩一案多解宋代世情公案（零打工小游戏）',
    `共 ${SONG_CASES_CATALOG.length} 桩公案，襄阳筹粮「${resPath.pathTitle}」实算增粮 ${gameState.supplies.grain - grainBefore} 石`,
    ['AC-103-03']
  );

  // AC-103-04: 瓦舍茶肆《夷坚志》三层众创（粉壁题墨 + AI 说书人洪迈编译注入 + 零依赖 YJ1 种子码 + 正野史开关）
  const note = postWallNote(gameState.ugc, {
    authorName: '江南游侠',
    nodeId: 'linan',
    text: '听说洞庭湖底藏着前朝神弩图纸，有位白发渔翁只在暴雨夜现身卖酒。',
    tags: ['野史', '神弩']
  });
  endorseWallNote(gameState.ugc, note.id);
  const slip = exportInspirationSlip(note);
  assert.ok(slip.includes('宋笺灵感签') && slip.includes(note.text));

  // 第二层：离线回退/可选 BYOK 说书人编译严格 Schema 并当场注入当前存档
  const compiled = await invokeStorytellerAdapter(note.text, { mode: 'offline_fallback' });
  assert.equal(compiled.ok, true);
  const injected = injectStoryPackIntoWorld(gameState, compiled.pack);
  assert.equal(injected.ok, true);
  assert.ok(gameState.customNpcs.some((n) => n.id === compiled.pack.npc.id));
  assert.ok(gameState.customCases.some((c) => c.id === compiled.pack.caseEvent.id));
  assert.ok(gameState.customCards.some((k) => k.id === compiled.pack.signatureCard.id));

  // 第三层：零依赖「宋刻话本种子码」编解码 + 校验和防篡改 + 正野史开关
  const seedCode = encodeStorySeedCode(compiled.pack);
  assert.ok(seedCode.startsWith('YJ1:'), '话本种子码必须以 YJ1: 开头');
  const decoded = decodeStorySeedCode(seedCode);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.pack.npc.name, compiled.pack.npc.name);
  assert.equal(decodeStorySeedCode(`${seedCode}TAMPERED`).ok, false, '篡改校验和的种子码必须拒收');

  setHistoryMode(gameState.ugc, 'official_history');
  assert.equal(gameState.ugc.historyMode, 'official_history');
  assert.equal(gameState.ugc.wallNotes.length, 1, '切回官修正史不得删除粉壁题墨');
  setHistoryMode(gameState.ugc, 'teahouse_folklore');
  assert.equal(gameState.ugc.historyMode, 'teahouse_folklore');
  pass(
    '瓦舍茶肆《夷坚志》三层众创与话本种子码',
    `种子码长度=${seedCode.length} 字符，Schema 编译注入与正野史热切 100% 闭环`,
    ['AC-103-04']
  );
}
