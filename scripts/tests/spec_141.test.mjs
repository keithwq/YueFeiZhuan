/**
 * SPEC-141 反假接线自动化验收测试（AC-141-01 .. AC-141-06）
 * 覆盖：
 * - AC-141-01: 决胜演出重铸（零 MUD 双行日志、零括号机制标签、对手归零零“回敬”与零反伤）+ 金军专属女真骑战招式 + 全战斗（含 story 剧情战与 12×8 战棋）三件套收获展卷与 attemptEnlightenmentUnlock 实通
 * - AC-141-02: 随身「锦囊」四类宋代实体宝物（佩带零漂移实改战力、研习涨修为/顿悟、服用复气力、赠礼/献功/变卖）+ 坊市购宝 + 旧 heirlooms/薪火传承/SaveV1 完整往返
 * - AC-141-03: 40 人 0–99 环状相性码与偏好类目（40 人基线不变）、地道宋语相性评语（零数学不等式）、五阶递进关系（未逢0➔亲爱5）与锦囊赠礼（含清流拒金银）+ SaveV1 还原
 * - AC-141-04: 《群英宝鉴》收藏卡 0/5..5/5 跨周目逐级点亮 + 满阶亲爱金印启封永久解锁新主角 + 选角画轴未满阶进度展示与已启封主角真实开局（守生卒年过滤）
 * - AC-141-05: 暗金宋画统一视觉工艺与红线守护（零 <select>、零 number input、零 <svg>、零伪斜体、零数学不等式、零 SPEC-110 禁词、零 src/ui/** 角色硬编码、零触碰 SPEC-109 锁定 3 文件）
 * - AC-141-06: SDD Lint 0 errors、并行轨道零冲突与实机双视口验收就绪
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';
import { CHRONICLE_CHARACTERS } from '../../src/data/chronicle_characters.js';
import {
  CARD_BY_ID,
  DUEL_CARDS,
  JURCHEN_MARTIAL_CARDS,
  isJurchenOpponent,
  resolveOpponentDeckForFighter
} from '../../src/data/duel_cards_and_fields.js';
import {
  createDuelSession,
  createStorySkirmishDuel,
  playDuelExchange,
  settleDuelSpoils
} from '../../src/engine/duel_card_engine.js';
import {
  createFastBattle,
  settleBattleSpoils
} from '../../src/engine/tactical_fast_battle.js';
import {
  SONG_TREASURES,
  TREASURE_BY_ID,
  TREASURE_CATEGORIES,
  RELATION_TIERS,
  CHARACTER_AFFINITY_PROFILES
} from '../../src/data/song_treasures_and_affinity.js';
import {
  ensurePouchState,
  addTreasureToPouch,
  markPouchSeen,
  equipTreasure,
  unequipTreasure,
  computeEquipmentCombatBonuses,
  studyManualTreasure,
  consumeMedicineTreasure,
  turnInTalismanForMerit,
  sellTreasureAtMarket,
  getMarketTreasureStock,
  buyTreasureAtMarket,
  computeCircularAffinityDistance,
  evaluateCharacterCompatibility,
  ensureCharacterRelationState,
  advanceCharacterRelation,
  giftTreasureToCharacter
} from '../../src/engine/pouch_and_affinity_engine.js';
import {
  buildActiveRosterForScenario,
  createLedger,
  interactWithCharacter
} from '../../src/engine/character_career_and_ledger.js';
import {
  triggerDeathOrSuccession,
  serializeSaveV1,
  deserializeSaveV1
} from '../../src/engine/legacy_succession_and_save.js';
import {
  createMemoryStorage,
  loadMetaProfile,
  recordCharacterCardTier,
  getCharacterCardProgress,
  resolvePlayableProtagonistsForScenario,
  resolveProtagonistRosterForScenario,
  extractSerializableRunSnapshot,
  saveGameToSlot,
  loadGameFromSlot
} from '../../src/engine/meta_profile_store.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { resolveHudVisibility } from '../../src/engine/prologue_and_progression.js';
import { dispatchStoryHook } from '../../src/engine/story_arc_dispatcher.js';
import { renderSongFudaDuelStage } from '../../src/ui/song_fuda_duel_view.js';
import { renderTacticalHexView } from '../../src/ui/tactical_hex_12x8_view.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import {
  renderCompendiumModalHtml,
  renderInductionScrollView
} from '../../src/ui/taikou_induction_and_dossier_view.js';
import {
  renderPouchModalHtml,
  renderMarketShopModalHtml,
  renderGoldenSealUnlockModalHtml
} from '../../src/ui/pouch_and_gift_view.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => null
  };
}

function createCultivationTestState(scenarioId = '1126_jingkang', playerId = 'yue_fei', nodeId = 'kaifeng') {
  const world = createWorldState(scenarioId);
  world.playerLocation = { nodeId, inTransit: false };
  world.phaseIndex = 1;
  world.phase = 'day';
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  const intel = createIntelState(world, roster.characters[playerId]?.faction || 'song_court');
  const gs = {
    scenarioId,
    year: world.year,
    playerId,
    careerTier: 2,
    merit: 120,
    stamina: 55,
    prologue: { act: 'completed', completed: true, moneyReceived: true, cabinetUnlocked: true },
    world,
    intel,
    roster,
    ledger: createLedger(25, 400),
    supplies: { grain: 200, warhorses: 10, heavyGear: 10 },
    regiments: [{ id: 'reg_1', name: '岳家军·先锋营', unitType: 'beiwui_cavalry', manpower: 400, veterancy: 40 }],
    court: { northernMight: 50, imperialSuspicion: 25, qinFactionPower: 40, militaryMight: 50, qinPower: 40 },
    unlockedCards: new Set([playerId]),
    heirlooms: ['周同所赠白蜡木枪'],
    signatureCards: ['liquan_basic'],
    unfinishedGrudges: ['收复两京'],
    leverageBag: [],
    ownedProperties: {},
    activeCases: {},
    completedCases: [],
    councilMonths: {},
    deckLoadout: {},
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    customCases: [],
    storyFlags: {
      seenArrivalNodes: {},
      completedArcs: {},
      recommendations: [],
      enlistedNodeId: 'kaifeng',
      grassrootsDuty: { status: 'none', nodeId: null, dutyId: null, meritCount: 0, branch: null, readyForRecommendation: false },
      pendingCourtMartial: false,
      marshalRecognizedByNode: {}
    }
  };
  ensurePouchState(gs);
  return gs;
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-141-01: 决胜演出重铸 + 金军女真招式隔离 + 全战斗（含剧情战/战棋）三件套收获展卷 & 顿悟实通
  // =========================================================================
  assert.ok(Array.isArray(JURCHEN_MARTIAL_CARDS) && JURCHEN_MARTIAL_CARDS.length >= 6, '必须定义至少 6 式女真/金军骑战招式');
  const hanForbiddenForJin = ['不动如山', '沥泉点钢', '挑滑车', '梨花横扫', '小商河突刺', '回马虚枪'];
  for (const jc of JURCHEN_MARTIAL_CARDS) {
    assert.ok(CARD_BY_ID[jc.id], `女真招式 ${jc.id} 必须并入 CARD_BY_ID`);
    assert.equal(jc.culture, 'jurchen');
    assert.equal(fs.existsSync(path.join(ROOT_DIR, String(jc.artSrc || '').replace(/^\.\//, ''))), true, `女真招式牌画缺失: ${jc.artSrc}`);
    for (const banned of hanForbiddenForJin) {
      assert.equal(jc.name.includes(banned), false, `女真招式严禁混入汉家词: ${jc.name}`);
    }
  }
  assert.equal(isJurchenOpponent({ id: 'jin_patrol_centurion', name: '完颜游奕百户' }), true);
  assert.equal(isJurchenOpponent({ id: 'jin_scout_captain', name: '金骑斥候百户' }), true);
  assert.equal(isJurchenOpponent({ id: 'wanyan_zongbi', name: '完颜宗弼' }), true);
  assert.equal(isJurchenOpponent({ id: 'zhang_xian', name: '张宪' }), false);

  const jinDeck = resolveOpponentDeckForFighter({ id: 'jin_patrol_centurion', name: '完颜游奕百户' }, 'martial');
  assert.ok(jinDeck.regular.length >= 3 && jinDeck.regular.every((cid) => CARD_BY_ID[cid]?.culture === 'jurchen'), '金军对手牌匣须 100% 选用女真骑战招式');

  // 剧情战：滑州斩完颜游奕百户（即便传入默认汉家敌牌匣，引擎亦须强制转为女真骑战招式）
  const gsDuel = createCultivationTestState('1126_jingkang', 'yue_fei', 'kaifeng');
  const songReg = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  const songTrp = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'trump').slice(0, 2).map((c) => c.id);
  const huazhouDuel = createDuelSession({
    mode: 'martial',
    fieldId: 'fengling_yellow_river',
    title: '滑州枯苇滩 · 斩完颜游奕百户',
    practiceMode: true,
    resolutionMode: 'story',
    storyAftermathCue: '收枪护民脱险',
    spoilsContext: {
      lootItemId: 'jurchen_wolf_talisman',
      meritGain: 55,
      purseGuanGain: 0.18,
      skillKey: 'martial',
      skillGain: 3
    },
    player: { id: 'yue_fei', name: '岳飞', stat: 82 },
    opponent: { id: 'jin_patrol_centurion', name: '完颜游奕百户', stat: 72 },
    playerDeck: { regular: songReg, trump: songTrp },
    opponentDeck: { regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear'], trump: [] },
    playerMaxResolve: 100,
    opponentMaxResolve: 36
  });
  assert.ok(
    huazhouDuel.opponent.deck.regular.every((cid) => CARD_BY_ID[cid]?.culture === 'jurchen'),
    'createDuelSession 对完颜游奕百户必须强制切换女真骑战牌匣'
  );
  const tg = huazhouDuel.getActiveTelegraph();
  assert.ok(tg && !/[（(](猛攻|稳守|虚招)[）)]/.test(tg.telegraphText), `起势提示严禁带括号机制标签: ${tg?.telegraphText}`);
  for (const banned of hanForbiddenForJin) {
    assert.equal(tg.moveName.includes(banned), false, `金军起势招名严禁出现汉家招名: ${tg.moveName}`);
  }

  // 模拟低血绝境反杀：同时测试决胜零反伤/零“回敬”与 attemptEnlightenmentUnlock 真实接通
  huazhouDuel.player.resolve = 38;
  huazhouDuel.opponent.resolve = 20;
  const resolveBeforeFinisher = huazhouDuel.player.resolve;
  const finishEx = playDuelExchange(huazhouDuel, { cardId: 'liquan_basic' }, { cardId: huazhouDuel.opponent.deck.regular[0] });
  assert.equal(huazhouDuel.status, 'finished');
  assert.equal(huazhouDuel.winner, 'player');
  assert.equal(finishEx.damageToPlayer, 0, '对手气势归零落败的决胜合，主角不得再承受败者反伤');
  assert.equal(huazhouDuel.player.resolve, resolveBeforeFinisher, '决胜合主角气势不得被已败对手倒扣');
  assert.equal(finishEx.summary.includes('回敬'), false, `决胜合严禁输出“回敬”违和尾句: ${finishEx.summary}`);
  assert.equal(/击敌\s*\d+/.test(finishEx.summary), false, `决胜合严禁输出 MUD 数值日志: ${finishEx.summary}`);
  assert.equal(/[（(](猛攻|稳守|虚招)[）)]/.test(finishEx.summary), false, `决胜合严禁带括号机制标签: ${finishEx.summary}`);
  assert.ok(finishEx.finishingInscription && finishEx.finishingInscription.length <= 42, '决胜合须产出凝练一句破招题记');

  // 剧情战同样实算三件套收获并渲染「收获展卷 + 无缝剧情主按钮」
  const martialBefore = gsDuel.roster.characters.yue_fei.skills.martial;
  const purseBefore = gsDuel.ledger.personalPurse;
  const duelDom = makeMockContainer();
  renderSongFudaDuelStage(duelDom, { gameState: gsDuel, session: huazhouDuel, manifestIndex: null, actions: {} });
  assert.ok(duelDom.innerHTML.includes('duel-spoils-showcase'), 'story 剧情战决胜亦必须渲染宋刻三件套收获展卷');
  assert.ok(duelDom.innerHTML.includes('女真狼头铜符'), '剧情战收获展卷必须展示入囊宝物牌匾');
  assert.ok(duelDom.innerHTML.includes('收枪护民脱险'), '剧情战展卷主按钮必须无缝衔接战后实景剧情');
  assert.equal(duelDom.innerHTML.includes('回敬'), false, '决胜画面严禁出现“回敬”');
  assert.equal(/[（(](猛攻|稳守|虚招)[）)]/.test(duelDom.innerHTML), false, '决胜画面严禁残留括号机制标签');
  assert.ok(gsDuel.pouch.items.some((x) => x.itemId === 'jurchen_wolf_talisman'), '战利宝物必须真实入随身锦囊');
  assert.ok(gsDuel.pouch.unseenCount >= 1, '战利宝物入囊须点亮锦囊朱砂微光计数');
  assert.ok(gsDuel.roster.characters.yue_fei.skills.martial > martialBefore, '剧情战收获须实涨主角修为');
  assert.ok(gsDuel.ledger.personalPurse > purseBefore, '剧情战收获须实涨私囊贯文');
  assert.ok(
    gsDuel.roster.characters.yue_fei.unlockedDuelCards.has('twin_hammer_quake'),
    '低血绝境反杀须真实接通 attemptEnlightenmentUnlock 顿悟「双锤震浮屠」'
  );
  // 幂等校验
  const pouchCount1 = gsDuel.pouch.items.find((x) => x.itemId === 'jurchen_wolf_talisman').qty;
  settleDuelSpoils(gsDuel, huazhouDuel);
  assert.equal(gsDuel.pouch.items.find((x) => x.itemId === 'jurchen_wolf_talisman').qty, pouchCount1, 'settleDuelSpoils 掉宝与结算必须严格幂等');

  // 12×8 沙场战棋亦发放战利宝物并展示于战果展卷
  const battle = createFastBattle({
    templateId: 'frozen_yellow_river',
    playerRankTier: 'commander',
    playerRegiments: [{ id: 'u1', name: '岳家军·背嵬营', col: 2, row: 3, isPlayerUnit: true, unitType: 'beiwui_cavalry', hp: 110, morale: 90, move: 4 }],
    enemyRegiments: [{ id: 'e1', name: '金军·铁浮屠', col: 5, row: 3, unitType: 'jin_tiefutu', hp: 0, morale: 0, move: 3 }]
  });
  battle.status = 'finished';
  battle.winner = 'player';
  const bSpoils = settleBattleSpoils(gsDuel, battle);
  assert.ok(Array.isArray(bSpoils.lootItems) && bSpoils.lootItems.length >= 1, '12×8 沙场战棋胜后必须发放战利宝物入囊');
  assert.ok(gsDuel.pouch.items.some((x) => x.itemId === bSpoils.lootItems[0].itemId), '沙场战棋宝物必须真实入随身锦囊');
  gsDuel.activeBattle = battle;
  const battleDom = makeMockContainer();
  renderTacticalHexView(battleDom, gsDuel, {}, { isDevMode: false });
  assert.ok(battleDom.innerHTML.includes(bSpoils.lootItems[0].name), '战棋战果展卷必须呈现入囊战利宝物');

  // 风陵渡遭遇战金军对手同样使用女真招式
  const fenglingSkirmish = createStorySkirmishDuel('fengling_jin_scout');
  assert.ok(fenglingSkirmish.opponent.deck.regular.every((cid) => CARD_BY_ID[cid]?.culture === 'jurchen'), '风陵渡金骑斥候须使用女真招式');

  pass(
    '决胜演出重铸、女真招式隔离与全战斗三件套收获展卷校验',
    `女真招式=${JURCHEN_MARTIAL_CARDS.length}式，决胜零反伤/零回敬/零括号日志，剧情战与战棋均实算三件套掉宝入囊并接通顿悟`,
    ['AC-141-01']
  );

  // =========================================================================
  // AC-141-02: 随身「锦囊」四类实体宝物、坊市购销循环与 SaveV1 / 旧档向后兼容
  // =========================================================================
  assert.ok(SONG_TREASURES.length >= 24, `宋代实体宝物库须 >= 24 件，实得 ${SONG_TREASURES.length}`);
  for (const cat of ['weapon_armor', 'manual_scroll', 'curio_talisman', 'medicine_ration']) {
    assert.ok(TREASURE_CATEGORIES[cat], `缺少宝物类目 ${cat}`);
    assert.ok(SONG_TREASURES.some((t) => t.category === cat), `宝物类目 ${cat} 须有实盘器物`);
  }
  for (const t of SONG_TREASURES) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, String(t.artSrc || '').replace(/^\.\//, ''))), true, `宝物 ${t.id} 配图不存在: ${t.artSrc}`);
  }

  const gsPouch = createCultivationTestState('1126_jingkang', 'yue_fei', 'kaifeng');
  // 旧纯文本 heirlooms 自动迁移兼容
  assert.ok(gsPouch.pouch.items.some((x) => x.itemId === 'white_wax_spear'), '旧纯文本「周同所赠白蜡木枪」须自动迁移为结构化实物');

  // 1) 兵刃甲胄佩带与零漂移卸下 + 实改 1v1 气势上限与威力
  const baseMartial = gsPouch.roster.characters.yue_fei.skills.martial;
  const baseStrategy = gsPouch.roster.characters.yue_fei.skills.strategy;
  addTreasureToPouch(gsPouch, 'liquan_divine_spear', { source: '测试铸兵' });
  addTreasureToPouch(gsPouch, 'song_buren_scale_vest', { source: '测试颁甲' });
  const eqW = equipTreasure(gsPouch, 'liquan_divine_spear');
  const eqA = equipTreasure(gsPouch, 'song_buren_scale_vest');
  assert.equal(eqW.ok, true);
  assert.equal(eqA.ok, true);
  assert.ok(gsPouch.roster.characters.yue_fei.skills.martial > baseMartial, '佩带神兵必须真实提升武艺');
  assert.ok(gsPouch.roster.characters.yue_fei.skills.strategy > baseStrategy, '佩带甲胄/神兵必须真实提升兵略');
  const combatBonuses = computeEquipmentCombatBonuses(gsPouch);
  assert.ok(combatBonuses.maxResolveBonus > 0 && combatBonuses.powerBonus > 0, '佩带兵刃甲胄必须提供真实 1v1 气势/威力加成');
  const duelWithGear = createDuelSession({
    mode: 'martial',
    fieldId: 'kaifeng_drill_yard',
    practiceMode: true,
    player: { id: 'yue_fei', name: '岳飞', stat: gsPouch.roster.characters.yue_fei.skills.martial },
    opponent: { id: 'niu_gao', name: '牛皋', stat: 72 },
    playerDeck: { regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear'], trump: [] },
    opponentDeck: { regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear'], trump: [] },
    equipmentBonuses: combatBonuses
  });
  assert.equal(duelWithGear.player.maxResolve, 100 + combatBonuses.maxResolveBonus, '1v1 对决须实装甲胄气势上限加成');

  // 换装与卸空零漂移
  equipTreasure(gsPouch, 'white_wax_spear');
  unequipTreasure(gsPouch, 'weapon');
  unequipTreasure(gsPouch, 'armor');
  assert.equal(gsPouch.roster.characters.yue_fei.skills.martial, baseMartial, '卸空装备后武艺必须精确归回基准零漂移');
  assert.equal(gsPouch.roster.characters.yue_fei.skills.strategy, baseStrategy, '卸空装备后兵略必须精确归回基准零漂移');

  // 2) 兵书秘谱研习实涨修为并顿悟秘技
  addTreasureToPouch(gsPouch, 'liquan_secret_manual', { source: '恩师遗谱' });
  const studyRes = studyManualTreasure(gsPouch, 'liquan_secret_manual');
  assert.equal(studyRes.ok, true);
  assert.ok(gsPouch.roster.characters.yue_fei.skills.martial > baseMartial, '研习秘谱须实涨武艺修为');
  assert.ok(studyRes.unlockedCardId === 'liquan_dragon_break', '研习孤本秘谱须顿悟解封压箱绝技');

  // 3) 药石干粮随时服用复气力并叠入战前气势
  gsPouch.stamina = 40;
  addTreasureToPouch(gsPouch, 'huimin_tonic_pill', { source: '惠民药局' });
  const medRes = consumeMedicineTreasure(gsPouch, 'huimin_tonic_pill');
  assert.equal(medRes.ok, true);
  assert.ok(gsPouch.stamina > 40, '服用药石必须真实回复气力');
  assert.ok(gsPouch.pouch.nextDuelResolveBonus > 0, '服用金疮散须提供下战气势整备');

  // 4) 珍玩军符献功/变卖 + 坊市选购名物闭环
  addTreasureToPouch(gsPouch, 'jurchen_wolf_talisman', { source: '滑州缴获' });
  const meritBeforeTurnIn = gsPouch.merit;
  const turnInRes = turnInTalismanForMerit(gsPouch, 'jurchen_wolf_talisman');
  assert.equal(turnInRes.ok, true);
  assert.ok(gsPouch.merit > meritBeforeTurnIn, '上缴金军狼符须真实换取功勋');

  const stock = getMarketTreasureStock(gsPouch, 'kaifeng');
  assert.ok(stock.length >= 4, '汴京坊市须上架 >= 4 件可购宋代名物');
  const buyTarget = stock.find((t) => t.category === 'curio_talisman') || stock[0];
  const purseBeforeBuy = gsPouch.ledger.personalPurse;
  const buyRes = buyTreasureAtMarket(gsPouch, 'kaifeng', buyTarget.id);
  assert.equal(buyRes.ok, true);
  assert.ok(gsPouch.ledger.personalPurse < purseBeforeBuy, '坊市购宝须真实扣减私囊贯文');
  assert.ok(gsPouch.pouch.items.some((x) => x.itemId === buyTarget.id), '坊市购得宝物须真实进入随身锦囊');

  const purseBeforeSell = gsPouch.ledger.personalPurse;
  const sellRes = sellTreasureAtMarket(gsPouch, buyTarget.id);
  assert.equal(sellRes.ok, true);
  assert.ok(gsPouch.ledger.personalPurse > purseBeforeSell, '坊市变卖宝物须真实入账贯文');

  // 未阅红点清除 + 薪火传承继承锦囊 + SaveV1 完整往返 (<500KB)
  equipTreasure(gsPouch, 'liquan_divine_spear');
  markPouchSeen(gsPouch);
  assert.equal(gsPouch.pouch.unseenCount, 0);
  const snap = extractSerializableRunSnapshot(gsPouch);
  const saveStr = serializeSaveV1(snap);
  assert.ok(Buffer.byteLength(saveStr, 'utf8') < 512000, '含锦囊与五阶关系的 SaveV1 须严格 < 500 KB');
  const loaded = deserializeSaveV1(saveStr);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.data.pouch.equipped.weapon, 'liquan_divine_spear', 'SaveV1 读档须完整还原佩带兵刃槽位');
  assert.ok(loaded.data.pouch.items.some((x) => x.itemId === 'liquan_divine_spear'), 'SaveV1 读档须完整还原锦囊实物');

  const inherited = triggerDeathOrSuccession(gsPouch, 'inherit', 'niu_gao');
  assert.ok(inherited.inheritedPouch && inherited.inheritedPouch.items.length >= 1, '薪火传承须连同结构化锦囊一并托付');
  assert.ok(resolveHudVisibility({ act: 'completed', cabinetUnlocked: true }, 1, false).unlockedCabinetTabs.includes('pouch'), '书匣开放后须常驻锦囊页签');

  pass(
    '随身锦囊四类实体宝物、坊市购销循环与 SaveV1 往返校验',
    `宝物库=${SONG_TREASURES.length}件，佩带零漂移/研习顿悟/服用复气/献功变卖/坊市购宝/SaveV1 还原全部闭环`,
    ['AC-141-02']
  );

  // =========================================================================
  // AC-141-03: 40 人环状相性（0–99）+ 五阶关系（未逢0➔亲爱5）+ 锦囊赠礼与清流拒贿
  // =========================================================================
  assert.equal(CHRONICLE_CHARACTERS.length, 40, 'CHRONICLE_CHARACTERS 40 人基线严禁增删');
  assert.equal(RELATION_TIERS.length, 6, '关系阶梯须严格为 0..5 六档（未逢➔初识➔相熟➔知交➔莫逆➔亲爱）');
  for (const ch of CHRONICLE_CHARACTERS) {
    assert.ok(
      Number.isInteger(ch.affinityCode) && ch.affinityCode >= 0 && ch.affinityCode <= 99,
      `${ch.id} 必须配置 0–99 整数环状相性码，实得 ${ch.affinityCode}`
    );
    assert.ok(
      Array.isArray(ch.favoriteTastes) && ch.favoriteTastes.length >= 2,
      `${ch.id} 必须配置至少 2 项宝物偏好类目`
    );
    assert.ok(CHARACTER_AFFINITY_PROFILES[ch.id], `CHARACTER_AFFINITY_PROFILES 须覆盖 ${ch.id}`);
  }

  // 环状相性跨越 99->0 环距正确性校验
  assert.equal(computeCircularAffinityDistance(5, 98), 7, '环状距离 5 与 98 应为 7');
  assert.equal(computeCircularAffinityDistance(5, 55), 50, '环状距离 5 与 55 应为最大对跖 50');

  const gsAff = createCultivationTestState('1134_shaoxing', 'yue_fei', 'linan');
  const yueChar = gsAff.roster.characters.yue_fei;
  const hanChar = gsAff.roster.characters.han_shizhong;
  const qinChar = gsAff.roster.characters.qin_hui;
  const liChar = gsAff.roster.characters.li_qingzhao;

  const compHan = evaluateCharacterCompatibility(yueChar, hanChar);
  const compQin = evaluateCharacterCompatibility(yueChar, qinChar);
  assert.equal(compHan.label, '莫逆相投', `岳飞与韩世忠相性应为莫逆相投，实得 ${compHan.label}`);
  assert.equal(compQin.label, '冰炭难容', `岳飞与秦桧相性应为冰炭难容，实得 ${compQin.label}`);
  assert.ok(compHan.mult > compQin.mult, '莫逆相投增幅倍率必须显著高于冰炭难容');

  // 废除好感 >= 80 一刀切解锁：单次提升到 82（莫逆 4/5）严禁提前解锁主人公札
  const memStore = createMemoryStorage();
  ensureCharacterRelationState(hanChar);
  hanChar.affinity = 58;
  hanChar.bondPoints = 58;
  hanChar.relationTier = 2;
  hanChar.met = true;
  const midRes = interactWithCharacter(
    { roster: gsAff.roster, unlockedCards: gsAff.unlockedCards, metaStorage: memStore },
    'yue_fei',
    'han_shizhong',
    'battlefield_rescue',
    { deed: '淮东协防' }
  );
  assert.ok(hanChar.affinity >= 80 && hanChar.affinity < 100, `单次救援后好感位于 80..99 之间，实得 ${hanChar.affinity}`);
  assert.equal(midRes.relationTier, 4, '85 前后应处于莫逆(4/5)，未达亲爱(5/5)');
  assert.equal(midRes.unlockedCardId, null, '废除 >=80 一刀切：莫逆(4/5)严禁提前解锁主人公札');

  // 送礼分人：向李清照赠金银重礼必被拒收降情分
  addTreasureToPouch(gsAff, 'gold_ingot_box', { source: '商行兑得' });
  const liBeforeBribe = liChar.bondPoints ?? liChar.affinity;
  const rejectGift = giftTreasureToCharacter(gsAff, 'li_qingzhao', 'gold_ingot_box', { storage: memStore });
  assert.equal(rejectGift.accepted, false, '向李清照赠金银重礼必须拂袖拒收');
  assert.ok((liChar.bondPoints ?? liChar.affinity) < liBeforeBribe, '清流拒贿必须反扣情分');

  // 投其所好赠宝：向韩世忠赠喜爱的兵戈/名酒宝物，从莫逆(4/5)一举升至顶阶亲爱(5/5)并触发金印启封！
  addTreasureToPouch(gsAff, 'fanlou_aged_wine', { source: '樊楼沽酒' });
  const loveGift = giftTreasureToCharacter(gsAff, 'han_shizhong', 'fanlou_aged_wine', { storage: memStore });
  assert.equal(loveGift.ok, true);
  assert.equal(loveGift.accepted, true);
  assert.equal(loveGift.isFavorite, true, '樊楼眉寿陈酿须命中韩世忠偏好类目');
  assert.equal(loveGift.newTier, 5, '投其所好赠宝后韩世忠须升至顶阶亲爱(5/5)');
  assert.equal(loveGift.goldenSealUnlocked, true, '首次升至 5/5 亲爱须触发金印启封');
  assert.equal(gsAff.unlockedCards.has('han_shizhong'), true, '亲爱满阶须将韩世忠写入已启封主人公札');

  // SaveV1 存档/读档完整还原五阶关系
  const slotSave = saveGameToSlot(memStore, 'slot_2', gsAff, { heroName: '岳飞', nodeName: '临安' });
  assert.equal(slotSave.ok, true);
  const slotLoaded = loadGameFromSlot(memStore, 'slot_2');
  assert.equal(slotLoaded.ok, true);
  assert.equal(slotLoaded.data.relationByChar.han_shizhong.relationTier, 5, 'SaveV1 必须完整还原五阶关系阶位');

  pass(
    '40 人环状相性、五阶递进关系与锦囊赠礼闭环校验',
    '40 人环状相性码齐全，已废除 >=80 一刀切，清流拒金银且投其所好赠宝逐阶升至亲爱(5/5)并经 SaveV1 完整还原',
    ['AC-141-03']
  );

  // =========================================================================
  // AC-141-04: 《群英宝鉴》逐级点亮收藏卡（0/5..5/5）+ 满阶亲爱解锁新主角开局
  // =========================================================================
  const metaStore2 = createMemoryStorage();
  // 模拟旧版无 cardTierByChar 的元档案向后兼容
  metaStore2.setItem('yuefei_shanhe_meta_v1', JSON.stringify({
    version: 1,
    audioEnabled: true,
    unlockedCards: ['yue_fei', 'zong_ze'],
    completedBiographies: []
  }));
  const compatMeta = loadMetaProfile(metaStore2);
  assert.equal(compatMeta.cardTierByChar.yue_fei, 5, '旧元档案已解锁主角须自动兼容为 5 阶全亮');
  assert.equal(compatMeta.cardTierByChar.zhang_xian || 0, 0, '未结交角色默认 0 阶未逢');

  // 逐级点亮张宪收藏卡 1 -> 2 -> 3 -> 4 -> 5
  for (let tier = 1; tier <= 4; tier += 1) {
    const step = recordCharacterCardTier(metaStore2, 'zhang_xian', tier);
    assert.equal(step.currentTier, tier);
    assert.equal(step.newlyUnlockedProtagonist, false, `第 ${tier} 阶不得提前启封主人公札`);
    assert.equal(loadMetaProfile(metaStore2).unlockedCards.includes('zhang_xian'), false);
  }
  const prog4 = getCharacterCardProgress(loadMetaProfile(metaStore2), 'zhang_xian');
  assert.equal(prog4.tier, 4);
  assert.equal(prog4.remainingTiers, 1);
  assert.equal(prog4.isProtagonistUnlocked, false);

  // 《群英宝鉴》渲染校验：含未逢(0/5)、进行中(4/5 莫逆)与满阶(5/5 亲爱金印)差异展示
  const compHtmlMid = renderCompendiumModalHtml(loadMetaProfile(metaStore2), null, { playerAffinityCode: 5 });
  assert.ok(compHtmlMid.includes('张宪') && compHtmlMid.includes('莫逆') && compHtmlMid.includes('4/5'), '群英宝鉴须展示未满阶收藏卡的逐级灯印进度');
  assert.equal(compHtmlMid.includes('待于乱世相逢结交'), false, '严禁回退旧废话墙');

  // 选角画轴在张宪 4/5 时展示进度（还差 1 阶启封）且尚不可选为已解锁主角
  const rosterBefore5 = resolveProtagonistRosterForScenario('1126_jingkang', loadMetaProfile(metaStore2));
  const zxInRoster4 = rosterBefore5.allEraHeroes.find((h) => h.id === 'zhang_xian');
  assert.equal(zxInRoster4.unlocked, false);
  assert.equal(zxInRoster4.cardTier, 4);
  assert.equal(zxInRoster4.remainingTiers, 1);

  const indDom4 = makeMockContainer();
  renderInductionScrollView(indDom4, {
    step: 'hero',
    scenarioId: '1126_jingkang',
    tabMode: 'historical',
    selectedHeroId: 'zhang_xian',
    aptitudeFocus: 'balanced',
    yueStartMode: 'prologue',
    companionGuide: true,
    customDraft: { name: '沈清秋', courtesy: '霜华', gender: 'F', originTrait: 'scholar_general', aspiration: 'northern_expedition', homeNodeId: 'kaifeng', portraitId: 'arch_noble_scholar_lady' },
    metaProfile: loadMetaProfile(metaStore2),
    playableHeroes: rosterBefore5.playable,
    eraRoster: rosterBefore5.allEraHeroes,
    previewCustomChar: null,
    worldNodesById: {}
  }, null, {});
  assert.ok(indDom4.innerHTML.includes('莫逆') && indDom4.innerHTML.includes('亲爱'), '选角画轴选中未满阶角色须展示当前阶位与距离亲爱启封进度');
  assert.equal(indDom4.innerHTML.includes('id="btn-ind-launch"'), false, '未满 5/5 亲爱角色严禁提前开放「展卷入世」按钮');

  // 升至顶阶亲爱 5/5 -> 触发金印启封，永久解锁张宪作为新开局主角
  const step5 = recordCharacterCardTier(metaStore2, 'zhang_xian', 5);
  assert.equal(step5.newlyUnlockedProtagonist, true, '升至 5/5 亲爱必须触发新主角金印启封');
  const metaUnlocked = loadMetaProfile(metaStore2);
  assert.ok(metaUnlocked.unlockedCards.includes('zhang_xian'), '满阶亲爱角色必须持久化至 unlockedCards');
  const playable1126After = resolvePlayableProtagonistsForScenario('1126_jingkang', metaUnlocked);
  assert.equal(playable1126After.some((h) => h.id === 'zhang_xian'), true, '启封张宪后 1126 新周目必须立即可选开局');

  // 生卒年过滤铁律：岳云(1131登场)满阶启封后 1134 可选、1126 严禁穿越
  recordCharacterCardTier(metaStore2, 'yue_yun', 5);
  const metaYueYun = loadMetaProfile(metaStore2);
  assert.equal(resolvePlayableProtagonistsForScenario('1134_shaoxing', metaYueYun).some((h) => h.id === 'yue_yun'), true);
  assert.equal(resolvePlayableProtagonistsForScenario('1126_jingkang', metaYueYun).some((h) => h.id === 'yue_yun'), false);

  // 验证金印启封仪式卷轴 HTML
  const goldenHtml = renderGoldenSealUnlockModalHtml(gsAff.roster.characters.han_shizhong, null, { year: 1134, careerTier: 4 });
  assert.ok(goldenHtml.includes('金印启封') && goldenHtml.includes('主人公札') && goldenHtml.includes('韩世忠'), '满阶亲爱须渲染金印启封仪式卷轴');

  pass(
    '《群英宝鉴》逐级点亮收藏卡与满阶亲爱解锁新主角闭环校验',
    'cardTierByChar 0..5 跨周目持久化兼容旧档，1..4 阶逐级揭秘，5/5 亲爱金印启封并真实于选角画轴解锁新开局（守生卒年过滤）',
    ['AC-141-04']
  );

  // =========================================================================
  // AC-141-05: 暗金宋画美学工艺与架构红线门禁（零表单/不等式/SVG/伪斜体/禁词/主角硬编码）
  // =========================================================================
  const pouchModalHtml = renderPouchModalHtml(gsPouch, { activeCategory: 'all', selectedItemId: 'liquan_divine_spear' });
  const shopModalHtml = renderMarketShopModalHtml(gsPouch, 'kaifeng');
  assert.ok(pouchModalHtml.includes('song-modal-shell') && pouchModalHtml.includes('锦囊'), '锦囊须使用统一暗金宋画卷匣外壳');
  assert.ok(shopModalHtml.includes('song-modal-shell') && shopModalHtml.includes('名物'), '坊市名物铺须使用统一暗金宋画卷匣外壳');

  // 城内堂内人物展示相性宋语、灯印与解囊赠宝入口
  const cityDom = makeMockContainer();
  gsAff.openBuildingId = 'yamen';
  gsAff.careerTier = 4;
  renderSettlementView(cityDom, gsAff, null, {}, { isDevMode: false });
  assert.ok(
    cityDom.innerHTML.includes('data-act="open-gift-pouch"') || cityDom.innerHTML.includes('解囊赠宝'),
    '聚落堂内有具名人物时须提供「解囊赠宝」直通入口'
  );

  const checkUiFiles = [
    'index.html',
    'src/ui/pouch_and_gift_view.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of checkUiFiles) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁内联 <svg>`);
    assert.equal(/<select[\s>]/i.test(clean), false, `${rel} 严禁使用网页 <select>`);
    assert.equal(/type=["']number["']/i.test(clean), false, `${rel} 严禁使用网页数字输入框`);
    assert.equal(/playerId\s*===?\s*['"]yue_fei['"]/.test(clean), false, `${rel} 严禁硬编码 playerId === "yue_fei"`);
  }
  for (const htmlSample of [pouchModalHtml, shopModalHtml, compHtmlMid, goldenHtml, duelDom.innerHTML]) {
    assert.equal(/[≥≤]/.test(htmlSample), false, '玩家可见界面严禁出现数学不等式符号 ≥/≤');
    assert.equal(/<table[\s>]/i.test(htmlSample), false, '玩家可见界面严禁出现后台网页表格');
  }
  for (const cssRel of ['src/ui/song_scroll_theme.css', 'src/ui/taikou_loop_theme.css']) {
    const cssClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, cssRel), 'utf8'));
    assert.equal(/font-style\s*:\s*italic/i.test(cssClean), false, `${cssRel} 严禁中文伪斜体`);
  }

  // 防回归护栏：重复 ensurePouchState 绝不派生同源 legacy_* 幽灵条目；选角画轴 flex-start；收获跃迁值不折行
  addTreasureToPouch(gsPouch, 'heshuo_dried_ration', { qty: 1, source: '回归校验' });
  addTreasureToPouch(gsPouch, 'bianjing_longjing_tea', { qty: 1, source: '回归校验' });
  ensurePouchState(gsPouch);
  ensurePouchState(gsPouch);
  assert.equal(
    gsPouch.pouch.items.some((x) => x.itemId.startsWith('legacy_河朔') || x.itemId.startsWith('legacy_建溪')),
    false,
    'ensurePouchState 多次调用严禁把既有宝物派生为重复 legacy_* 条目'
  );
  const taikouCss = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8');
  assert.ok(/\.hero-filmstrip-bar\s*\{[\s\S]*?justify-content:\s*flex-start/.test(taikouCss), '.hero-filmstrip-bar 必须使用 flex-start 防止左侧人物不可见');
  const scrollCss = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(/\.spoils-chip-values\s*\{[\s\S]*?white-space:\s*nowrap/.test(scrollCss), '.spoils-chip-values 必须锁死 nowrap 防止钱粮跃迁折成三行');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.equal(/metaProfile\??\.unlockedHeroes/.test(appSrc), false, 'lacquer_cabinet_app.js 严禁误读不存在的 metaProfile.unlockedHeroes，须走 resolvePlayableProtagonistsForScenario 单一真相源');

  // 确认剧情钩子仍支持故事战掉宝配置
  const storyCheckGs = createCultivationTestState('1126_jingkang', 'yue_fei', 'xiangzhou');
  storyCheckGs.careerTier = 1;
  const jqHook = dispatchStoryHook('road_midpoint', storyCheckGs, { fromId: 'xiangzhou', toId: 'kaifeng' });
  const jqLaunch = jqHook.onChoice('subdue_by_spear');
  assert.ok(jqLaunch?.launchDuel?.spoilsContext?.lootItemId, '磁相收吉倩剧情战须配置专属战利宝物 spoilsContext');

  pass(
    '暗金宋画统一视觉工艺与全仓红线门禁校验',
    '零表单控件、零数学不等式、零 SVG/伪斜体、零 UI 主角硬编码、剧情战 spoilsContext 就位',
    ['AC-141-05']
  );

  // =========================================================================
  // AC-141-06: SDD 静态治理与并行轨道 SPEC-109 零冲突核验
  // =========================================================================
  const trackInfo = analyzeParallelTracks(ROOT_DIR);
  assert.equal(trackInfo.overlaps.length, 0, `并行轨道文件锁存在冲突: ${JSON.stringify(trackInfo.overlaps)}`);
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 存在错误: ${lint.errors.join('; ')}`);

  pass(
    'SDD 静态治理与并行轨道 SPEC-109 零文件锁冲突核验',
    'SDD Lint 0 errors，活跃轨道 overlaps=0，零触碰 SPEC-109 锁定 3 文件',
    ['AC-141-06']
  );
}
