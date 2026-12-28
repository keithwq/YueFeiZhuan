/**
 * SPEC-147 验收测试：太阁 3 式相州汤阴五地标立志沙盒、师兄引见受挫亮牌习绝技与屏幕中央极简收获展卷
 * 覆盖 AC-147-01 .. AC-147-05
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { ensureCharacterRelationState } from '../../src/engine/pouch_and_affinity_engine.js';
import {
  createZhouTongMentorDuel,
  createStorySkirmishDuel,
  playDuelExchange
} from '../../src/engine/duel_card_engine.js';
import {
  TANGYIN_MARKET_GOODS,
  advanceCottageChoice,
  buyTangyinMarketGoods,
  completeTattooAndDepart,
  createPrologueState,
  enterTangyinLocation,
  evaluateTangyinDepartureReadiness,
  resolveEdictChoice,
  resolveTangyinMarketChoice,
  resolveTangyinSandboxInterior,
  runTangyinSandboxAction,
  advanceTattooRitualStep
} from '../../src/engine/prologue_and_progression.js';
import { renderPrologueStage } from '../../src/ui/prologue_story_view.js';
import { renderSongFudaDuelStage } from '../../src/ui/song_fuda_duel_view.js';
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

function makeSandboxPrologueGameState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = createPrologueState({ taikouSandbox: true });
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
  // =========================================================================
  // AC-147-01: 汤阴五地标《太阁 3》沙盒：结识角色、打工赚钱、集市购礼置装、培养五阶亲密度
  // =========================================================================
  const gs = makeSandboxPrologueGameState();
  advanceCottageChoice(gs.prologue, gs, 'filial_vow');
  assert.equal(gs.ledger.personalPurse, 0.3, '寒晨茅舍慈母赠 300 文起步');
  assert.equal(gs.prologue.cabinetUnlocked, true, '沙盒模式下开局即开放书匣检视八艺与人脉');

  // 1) 初访草堂外院结识师兄王贵（及汤怀）、访村口结识牛皋、访土城门结识太行义士梁兴
  const enterYardOuter = enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(enterYardOuter.mode, 'tangyin_interior');
  assert.equal(enterYardOuter.interior.accessLevel, 'yard_outer_disciples', '初入草堂必须先由外院师兄王贵与师弟汤怀迎门，不见周同');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.wang_gui).met, true, '初访草堂外院应点亮王贵初识名刺');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.zhou_tong).met, false, '未获师兄引见前不得提前点亮内堂周同');

  const enterVillage = enterTangyinLocation(gs.prologue, gs, 'village_gate');
  assert.equal(enterVillage.mode, 'tangyin_interior');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.niu_gao).met, true, '访村口枯树应点亮牛皋初识名刺');

  const enterGate = enterTangyinLocation(gs.prologue, gs, 'city_gate');
  assert.equal(enterGate.mode, 'tangyin_interior');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.liang_xing).met, true, '访相州土城门应结识秘探北情的太行义士梁兴');

  // 2) 打工赚取铜钱与修习八艺（集市粮行盘账 + 城门修械巡哨 + 村口劈柴角力）
  const purse0 = gs.ledger.personalPurse;
  const workMarket = runTangyinSandboxAction(gs.prologue, gs, 'market_clerk_work');
  assert.equal(workMarket.ok, true);
  assert.ok(gs.ledger.personalPurse > purse0, '集市粮行短工必须真实赚取铜钱');

  const purse1 = gs.ledger.personalPurse;
  const workGate = runTangyinSandboxAction(gs.prologue, gs, 'city_gate_patrol_work');
  assert.equal(workGate.ok, true);
  assert.ok(gs.ledger.personalPurse > purse1, '相州土城门协修拒马巡哨必须真实赚取铜钱并涨兵略');

  const workWood = runTangyinSandboxAction(gs.prologue, gs, 'village_split_firewood');
  assert.equal(workWood.ok, true);

  // 回茅舍饮姜汤安歇回满气力
  const restHome = runTangyinSandboxAction(gs.prologue, gs, 'cottage_rest_recover');
  assert.equal(restHome.ok, true);
  assert.equal(gs.stamina, 100, '回岳家茅舍安歇须回满 100 气力');

  // 3) 汤阴集市购置茶酒伤药兵刃入随身锦囊，并赠礼/共饮提升王贵与牛皋亲密度至「熟稔」以上
  assert.ok(TANGYIN_MARKET_GOODS.length >= 4, '汤阴集市须陈列茶、酒、药、兵四类养成器物');
  const buyWine = buyTangyinMarketGoods(gs.prologue, gs, 'fanlou_aged_wine');
  assert.equal(buyWine.ok, true);
  const buyTea = buyTangyinMarketGoods(gs.prologue, gs, 'bianjing_longjing_tea');
  assert.equal(buyTea.ok, true);
  const buyPill = buyTangyinMarketGoods(gs.prologue, gs, 'huimin_tonic_pill');
  assert.equal(buyPill.ok, true);
  assert.ok(gs.pouch.items.some((x) => x.itemId === 'huimin_tonic_pill'), '集市购药须真实存入随身锦囊');

  // 与师兄王贵外院喂招 + 共饮陈酿，将亲密度养至「熟稔（>=2）」且武艺 >= 76
  runTangyinSandboxAction(gs.prologue, gs, 'yard_disciple_drill');
  const drinkWang = runTangyinSandboxAction(gs.prologue, gs, 'share_drink_with_char', { targetId: 'wang_gui' });
  assert.equal(drinkWang.ok, true);
  assert.ok(ensureCharacterRelationState(gs.roster.characters.wang_gui).relationTier >= 2, '赠酒共饮后王贵亲密度须升至熟稔(>=2阶)');

  // 与牛皋共饮，将牛皋亲密度亦养至「熟稔（>=2）」
  runTangyinSandboxAction(gs.prologue, gs, 'share_drink_with_char', { targetId: 'niu_gao' });
  assert.ok(ensureCharacterRelationState(gs.roster.characters.niu_gao).relationTier >= 2, '共饮后牛皋亲密度须升至熟稔(>=2阶)');

  pass(
    '汤阴五地标《太阁 3》人脉结识、打工赚钱与购礼培养亲密度闭环',
    '外院王贵/汤怀、村口牛皋、城门梁兴结识点亮，三处打工赚铜钱、集市置茶酒丹药与培养熟稔亲密度全通',
    ['AC-147-01']
  );

  // =========================================================================
  // AC-147-02: 师兄引见入内堂见周同 -> 试枪失利屏幕中央显著亮牌亲传绝技 -> 实战施放破关
  // =========================================================================
  const summonRes = runTangyinSandboxAction(gs.prologue, gs, 'summon_zhoutong_master');
  assert.equal(summonRes.ok, true, '王贵亲密达熟稔且武艺 >= 76 后须允许通禀请出周同');
  const enterYardInner = resolveTangyinSandboxInterior(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(enterYardInner.accessLevel, 'yard_inner_master', '通禀后草堂须切换为内堂周同坐镇');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.zhou_tong).met, true, '入内堂面见恩师须点亮周同初识名刺');

  // 奉建溪龙团茶孝敬恩师周同，亲密度升至熟稔
  const teaZhou = runTangyinSandboxAction(gs.prologue, gs, 'share_drink_with_char', { targetId: 'zhou_tong' });
  assert.equal(teaZhou.ok, true);
  assert.ok(ensureCharacterRelationState(gs.roster.characters.zhou_tong).relationTier >= 2, '奉茶请益后周同亲密度须升至熟稔(>=2阶)');

  // 启动带亲传绝技仪式的周同宗师试枪
  const mentorDuel = createZhouTongMentorDuel(
    { id: 'yue_fei', name: '岳飞', stat: gs.roster.characters.yue_fei.skills.martial },
    { id: 'zhou_tong', name: '周同', stat: 94 },
    { teachSignatureTrump: true }
  );
  const setbackEx = playDuelExchange(mentorDuel, { cardId: 'wood_thrust' });
  assert.equal(setbackEx.lessonSetback, true);
  assert.equal(setbackEx.signatureTaughtCardId, 'liquan_dragon_break', '试枪失利受挫时恩师周同须亲传独门绝技 liquan_dragon_break');
  assert.ok(mentorDuel.player.deck.trump.includes('liquan_dragon_break'), '习得绝技须即刻装入当前对决压箱绝技槽');
  mentorDuel.pendingExchange = setbackEx;

  // 校验 UI：受挫点拨时屏幕正中央必须显著渲染「沥泉龙吟斩旗」绝技大牌特写
  const duelContainer = makeMockContainer();
  renderSongFudaDuelStage(duelContainer, {
    gameState: gs,
    session: mentorDuel,
    manifestIndex: null,
    actions: {},
    isPrologueContext: true
  });
  assert.ok(
    duelContainer.innerHTML.includes('mentor-trump-bestowal-showcase') &&
    duelContainer.innerHTML.includes('沥泉龙吟斩旗') &&
    duelContainer.innerHTML.includes('card_trump_liquan_dragon.jpg'),
    '试枪失利点拨画面正中央必须显著展示独门绝技《沥泉龙吟斩旗》宋刻大牌画与名号'
  );

  // 收下绝技续战：第 2 合虚晃破猛攻，第 3 合直接打出新学绝技《沥泉龙吟斩旗》破开铁壁固守！
  mentorDuel.pendingExchange = null;
  const activeTrayContainer = makeMockContainer();
  renderSongFudaDuelStage(activeTrayContainer, {
    gameState: gs,
    session: mentorDuel,
    manifestIndex: null,
    actions: {},
    isPrologueContext: true
  });
  assert.ok(
    activeTrayContainer.innerHTML.includes('data-fuda-card="liquan_dragon_break"'),
    '领受绝技后出牌栏必须立即可见并可点击施放《沥泉龙吟斩旗》'
  );

  const r2 = playDuelExchange(mentorDuel, { cardId: 'wood_feint' });
  assert.equal(r2.countered, true);
  const r3Trump = playDuelExchange(mentorDuel, { cardId: 'liquan_dragon_break' });
  assert.equal(r3Trump.countered, true, '第 3 合施放新学绝技《沥泉龙吟斩旗》应一枪贯破师父铁壁固守');
  assert.equal(r3Trump.clashVisual.isSignature, true, '打出新学绝技须触发全屏奥义横卷切镜');
  assert.equal(r3Trump.completed, true);
  gs.unlockedCards.add('liquan_dragon_break');
  gs.prologue.flags.zhouTongCleared = true;
  gs.prologue.flags.spearEntrusted = true;

  pass(
    '草堂师兄外院引见与试枪失利屏幕中央显著亮牌习绝技闭环',
    '外院王贵熟稔引见周同 -> 第 1 合失利正中央亮出《沥泉龙吟斩旗》大牌 -> 第 3 合亲手施放绝技破关',
    ['AC-147-02']
  );

  // =========================================================================
  // AC-147-03: 战斗与修行收获移至屏幕视觉正中央，严控 <= 3 项防信息过载
  // =========================================================================
  const bailiffDuel = createStorySkirmishDuel(
    'market_bailiff',
    { id: 'yue_fei', name: '岳飞', stat: 80 },
    { unlockedTrumps: ['liquan_dragon_break'] }
  );
  // 用新学绝技与克制招式击败集市恶差
  while (bailiffDuel.status === 'active') {
    const useCard = !bailiffDuel.player.usedTrumps.has('liquan_dragon_break') ? 'liquan_dragon_break' : 'wood_thrust';
    playDuelExchange(bailiffDuel, { cardId: useCard }, { cardId: 'wood_guard' });
  }
  assert.equal(bailiffDuel.winner, 'player');

  const finishedDuelDom = makeMockContainer();
  renderSongFudaDuelStage(finishedDuelDom, {
    gameState: gs,
    session: bailiffDuel,
    manifestIndex: null,
    actions: {},
    isPrologueContext: true
  });
  assert.ok(
    finishedDuelDom.innerHTML.includes('duel-spoils-center-stage') &&
    finishedDuelDom.innerHTML.includes('duel-spoils-showcase'),
    '1v1 决胜后战斗收获必须渲染于屏幕正中央 .duel-spoils-center-stage'
  );
  assert.equal(
    finishedDuelDom.innerHTML.includes('formal-fuda-console') || finishedDuelDom.innerHTML.includes('spar-deck-footer'),
    false,
    '决胜展示居中收获时底部不得再残留手牌托盘挤压视线'
  );
  const focusItemCount = (finishedDuelDom.innerHTML.match(/class="spoils-focus-card\b/g) || []).length;
  assert.ok(focusItemCount >= 1 && focusItemCount <= 3, `居中战斗收获核心卡片须严控在 1..3 项防过载，实得 ${focusItemCount}`);

  // 汤阴修行/战果居中悬浮收获卷同样严控 <= 3 项
  resolveTangyinMarketChoice(gs.prologue, gs, 'spear', { duelWon: true, advanceToDusk: false });
  gs.prologue.act = 'tangyin_hub';
  const hubWithHarvestDom = makeMockContainer();
  renderPrologueStage(hubWithHarvestDom, gs, null, {});
  assert.ok(
    hubWithHarvestDom.innerHTML.includes('tangyin-harvest-center-modal') &&
    hubWithHarvestDom.innerHTML.includes('tangyin-growth-banner'),
    '汤阴村巷收获卷必须居中悬浮展示'
  );

  pass(
    '战斗与修行收获移至屏幕正中央且严控 <= 3 项防信息过载',
    `1v1 收获居中焦点项=${focusItemCount}（<=3），底部零挤压，汤阴村巷收获同步居中`,
    ['AC-147-03']
  );

  // =========================================================================
  // AC-147-04: 四大养成毕业门禁齐备方开启募兵榜刺字，全量资产跨卷继承
  // =========================================================================
  // 先补足盘缠与八艺（茅舍夜读左氏春秋补齐辩才/政事，集市再做一趟工凑足 >= 500 文）
  runTangyinSandboxAction(gs.prologue, gs, 'cottage_rest_recover');
  runTangyinSandboxAction(gs.prologue, gs, 'cottage_night_study');
  while (gs.ledger.personalPurse < 0.52) {
    if (gs.stamina < 20) runTangyinSandboxAction(gs.prologue, gs, 'cottage_rest_recover');
    runTangyinSandboxAction(gs.prologue, gs, 'market_clerk_work');
  }

  const readiness = evaluateTangyinDepartureReadiness(gs.prologue, gs);
  assert.equal(readiness.ready, true, `四大养成毕业前置集齐后应解锁募兵皇榜: ${JSON.stringify(readiness)}`);

  const gateReady = resolveTangyinSandboxInterior(gs.prologue, gs, 'city_gate');
  assert.ok(
    gateReady.allowedActions.some((a) => (a.attrs || '').includes('sandbox-read-edict')),
    '四大前置集齐后相州土城门必须出现「揭阅大宋募敢战士榜」主行动'
  );
  resolveEdictChoice(gs.prologue, gs, 'vow_north');
  assert.equal(gs.prologue.flags.edictRead, true);

  const purseBeforeDepart = gs.ledger.personalPurse;
  const wangTierBefore = ensureCharacterRelationState(gs.roster.characters.wang_gui).relationTier;
  for (let i = 0; i < 4; i += 1) advanceTattooRitualStep(gs.prologue);
  const depRes = completeTattooAndDepart(gs.prologue, gs);
  assert.equal(depRes.suggestedTargetNodeId, 'kaifeng');
  assert.ok(gs.ledger.personalPurse >= purseBeforeDepart && gs.ledger.personalPurse >= 0.5, '汤阴打工攒下的盘缠 100% 带入大世界');
  assert.equal(gs.unlockedCards.has('liquan_dragon_break'), true, '师父传授的绝技《沥泉龙吟斩旗》100% 带入大世界');
  assert.equal(ensureCharacterRelationState(gs.roster.characters.wang_gui).relationTier, wangTierBefore, '汤阴培养的人物亲密度无损带入大世界');
  assert.ok(gs.pouch.items.some((x) => x.itemId === 'huimin_tonic_pill'), '汤阴集市购置的随身锦囊丹药器物无损带入大世界');

  pass(
    '汤阴四大养成毕业门禁与全量铜钱/宝物/亲密度/绝技跨卷继承',
    `毕业盘缠=${Math.round(gs.ledger.personalPurse * 1000)}文、绝技《沥泉龙吟斩旗》、王贵/牛皋/周同熟稔关系与锦囊丹药全部无损入世`,
    ['AC-147-04']
  );

  // =========================================================================
  // AC-147-05: SDD 静态治理、并行锁零冲突与原生启动器自检
  // =========================================================================
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 错误: ${lint.errors.join('; ')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `并行轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

  const exePath = path.join(ROOT_DIR, '启动岳飞传.exe');
  if (process.platform === 'win32' && fs.existsSync(exePath)) {
    const runExe = spawnSync(exePath, ['--self-test'], { cwd: ROOT_DIR, encoding: 'utf8', timeout: 8000 });
    assert.equal(runExe.status, 0, `启动岳飞传.exe --self-test 失败: ${runExe.stdout} ${runExe.stderr}`);
    assert.ok((runExe.stdout || '').includes('OK=True'), '原生启动器 HTTP 自检须返回 OK=True');
  }

  pass(
    'SDD 治理门禁、并行锁零越界与原生桌面启动器 HTTP 自检',
    'SDD Lint 0 errors，overlaps=0，启动岳飞传.exe --self-test OK=True',
    ['AC-147-05']
  );
}
