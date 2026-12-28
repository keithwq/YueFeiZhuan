/**
 * SPEC-140 反假接线自动化验收测试（AC-140-01 .. AC-140-06）
 * 覆盖《太阁立志传 3》式四卷锁图大河剧、卷一《靖康雪 · 初入辕门》（白身熬炼至首次列席大帐）全链路闭环：
 * 1. AC-140-01: 双模式物理分家（岳飞传 · 本传 vs 群雄自由行）、四卷锁图引擎（卷一锁闭南方 11 城仅开北岸 4 城并硬阻跨卷行脚）与全图 15 据点五阶门第主客隔离
 * 2. AC-140-02: 活历史压迫时钟（金军压力 / 城外弟兄存粮余日与倾囊救急兜底 / 点卯期限 / 卷二月度大帐评定）、杜充政敌全卷因果与 src/ui/** 零 playerId === 'yue_fei' 硬编码
 * 3. AC-140-03: 常驻活人亲随营帐（吉倩、牛皋、张宪动态分阶段对谈、1v1 切磋、差遣分工与 1v1 人情援护）+ rAF 连续策马样条 + 5 类荒野实景短剧
 * 4. AC-140-04: 卷一七段大河剧完整状态机（吉倩轻骑入汴 → 杜充门官受辱 → 校场实打老教头入末等什长 + 牛皋重逢 → 城南粮仓三解 + 酸枣门分工夜防编籍批粮 → 滑州两难双分支 → 辕门宗泽甩血书斥杜充 + 古阵图考校 → 终章首次列席大帐 3 选 1 + 八百里加急结卷无缝启封卷二）与 100% SPEC-114 活人对话门禁
 * 5. AC-140-05: 无框四向羽化立绘、亲随营帐与卷一态势条、宋刻结卷展卷、零 <svg>、零伪斜体、零词禁
 * 6. AC-140-06: SDD Lint 0 errors 与并行轨道 SPEC-109 100% 零文件锁冲突
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';
import { CORRIDOR_15_NODES, WILDERNESS_MICRO_SITES } from '../../src/data/corridor_15_nodes.js';
import { CHRONICLE_CHARACTERS } from '../../src/data/chronicle_characters.js';
import {
  CAMPAIGN_MODES,
  CHRONICLE_VOLUMES,
  CHRONICLE_VOLUME_BY_ID
} from '../../src/data/chronicle_volumes.js';
import {
  advanceChronicleClock,
  completeVolumeOneAndEnterVolumeTwo,
  createChronicleCampaignState,
  isNodeUnlockedInCampaign,
  reliefOutskirtsWithPersonalPurse
} from '../../src/engine/chronicle_volume_engine.js';
import {
  RETINUE_ROSTER_DEFS,
  assignRetinueAssistance,
  buildActiveRetinueFavorCards,
  buildFirstGrandCouncilSceneSpec,
  buildMonthlyCouncilSceneSpec,
  getRecruitedRetinueList,
  getRetinueDialogueForCurrentStage,
  recruitRetinueMember,
  resolveMonthlyCouncilOutcome
} from '../../src/engine/retinue_and_council_engine.js';
import {
  CHRONICLE_STORY_ARCS,
  STORY_SUPPORTING_CAST,
  WILDERNESS_DRAMA_TEMPLATES
} from '../../src/data/chronicle_story_arcs.js';
import {
  dispatchStoryHook,
  executeGrassrootsPatrolDuty
} from '../../src/engine/story_arc_dispatcher.js';
import { createWorldState, planShortestRoute } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import {
  buildActiveRosterForScenario,
  createCustomCharacter,
  createLedger
} from '../../src/engine/character_career_and_ledger.js';
import { createDuelSession, playDuelExchange } from '../../src/engine/duel_card_engine.js';
import {
  attendYamenCouncil,
  conductMarketTrade,
  getSettlementPresence,
  resolveJurisdictionRelation,
  resolveVenueAccessAndHost
} from '../../src/engine/settlement_life_engine.js';
import { computeContinuousTravelPoint } from '../../src/ui/world_scroll_canvas.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { renderTitleScroll } from '../../src/ui/prologue_story_view.js';
import { renderVolumeCompletionScrollHtml } from '../../src/ui/taikou_induction_and_dossier_view.js';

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

function auditSpec114Scene(sceneLabel, sceneSpec, {
  minNpcSpoken = 2,
  minPlayerSpoken = 1,
  requireChoice = false,
  requireBranchPrompt = false
} = {}) {
  assert.ok(sceneSpec && Array.isArray(sceneSpec.beats) && sceneSpec.beats.length >= 3, `${sceneLabel} 剧场拍数不足`);
  let consecutiveNpc = 0;
  let npcSpoken = 0;
  let playerSpoken = 0;
  let choiceCount = 0;
  let branchPromptCount = 0;

  for (const beat of sceneSpec.beats) {
    const isNpc = beat.kind === 'dialogue' && !beat.isSelf && !beat.isInnerThought;
    if (isNpc) {
      consecutiveNpc += 1;
      npcSpoken += 1;
      assert.ok(consecutiveNpc <= 1, `${sceneLabel}/${beat.id} 违反 SPEC-114 乒乓防霸麦（连续 NPC=${consecutiveNpc}）`);
    } else {
      consecutiveNpc = 0;
    }

    if (beat.isSelf) {
      assert.equal(beat.hideSpeakerLabel, true, `${sceneLabel}/${beat.id} 主角拍须隐藏冗余自身名牌`);
      if (beat.kind === 'dialogue') playerSpoken += 1;
    }

    if (beat.kind === 'dialogue') {
      assert.equal(/[【】]/.test(String(beat.text || '')), false, `${sceneLabel}/${beat.id} 口语严禁系统方括号标签: ${beat.text}`);
    }

    if (beat.kind === 'choice') {
      choiceCount += 1;
      assert.ok((beat.choices || []).length >= 2, `${sceneLabel}/${beat.id} 严禁单选项伪抉择`);
      if (beat.branchPrompt) branchPromptCount += 1;
      for (const ch of beat.choices) {
        assert.ok(ch.intentTitle, `${sceneLabel}/${ch.id} 缺 intentTitle`);
        if (ch.reply) {
          assert.notEqual(ch.intentTitle, ch.reply, `${sceneLabel}/${ch.id} 题签不得与回复复读`);
          assert.equal(/[【】]/.test(ch.reply), false, `${sceneLabel}/${ch.id} reply 严禁方括号标签`);
        }
        if (ch.followup) {
          assert.equal(/[【】]/.test(ch.followup), false, `${sceneLabel}/${ch.id} followup 严禁方括号标签`);
        }
      }
    }
  }

  assert.ok(npcSpoken >= minNpcSpoken, `${sceneLabel} NPC 开口不足 (${npcSpoken} < ${minNpcSpoken})`);
  assert.ok(playerSpoken >= minPlayerSpoken, `${sceneLabel} 主角开口不足 (${playerSpoken} < ${minPlayerSpoken})`);
  if (requireChoice) assert.ok(choiceCount >= 1, `${sceneLabel} 须含至少 1 处真实多选项抉择`);
  if (requireBranchPrompt) assert.ok(branchPromptCount >= 1, `${sceneLabel} 须含 branchPrompt 态度差分抉择`);
}

function createTestGameState({
  scenarioId = '1126_jingkang',
  playerId = 'yue_fei',
  nodeId = 'kaifeng',
  careerTier = 1,
  customHero = null,
  campaignMode = 'yuefei_chronicle',
  volumeId = 'vol1_jingkang_snow',
  villageLevel = 2,
  villageUpgrades = ['cottage_hearth', 'market_scale_shed']
} = {}) {
  const world = createWorldState(scenarioId);
  world.playerLocation = { nodeId, inTransit: false };
  world.phaseIndex = 1;
  world.phase = 'day';
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  let activeId = playerId;
  if (customHero) {
    roster.characters[customHero.id] = customHero;
    activeId = customHero.id;
  }
  const pChar = roster.characters[activeId];
  if (pChar && careerTier === 1) {
    pChar.initialPost = { type: 'commoner', nodeId, postTitle: '白身布衣', exclusive: false };
    pChar.positions = [{ ...pChar.initialPost }];
  }
  const intel = createIntelState(world, pChar?.faction || 'song_court');
  const chronicle = createChronicleCampaignState(campaignMode, volumeId);
  world._campaign = chronicle;
  return {
    scenarioId,
    year: world.year,
    playerId: activeId,
    careerTier,
    merit: careerTier === 1 ? 0 : 120,
    stamina: 90,
    prologue: {
      act: 'completed',
      completed: true,
      villageLevel,
      villageUpgrades: [...villageUpgrades]
    },
    chronicle,
    retinue: { members: {}, assignments: {}, favorReadyByMember: {} },
    world,
    intel,
    roster,
    ledger: createLedger(1.5, careerTier >= 3 ? 600 : 0),
    supplies: { grain: 200, warhorses: 0, heavyGear: 0 },
    regiments: [],
    activeCases: {},
    completedCases: [],
    councilMonths: {},
    deckLoadout: {},
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    leverageBag: [],
    ownedProperties: {},
    customCases: [],
    heirlooms: [],
    unlockedCards: new Set([activeId]),
    storyFlags: {
      seenArrivalNodes: {},
      completedArcs: {},
      recommendations: [],
      enlistedNodeId: null,
      grassrootsDuty: { status: 'none', nodeId: null, dutyId: null, meritCount: 0, branch: null, readyForRecommendation: false },
      pendingCourtMartial: false,
      marshalRecognizedByNode: {}
    }
  };
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-140-01: 双模式物理分家、四卷锁图引擎与全图 15 据点五阶门第主客隔离
  // =========================================================================
  assert.equal(CHRONICLE_VOLUMES.length, 4, '本传必须定义四卷编年架构');
  assert.deepEqual(
    CHRONICLE_VOLUMES.map((v) => v.id),
    ['vol1_jingkang_snow', 'vol2_heshuo_edge', 'vol3_jianyan_crossing', 'vol4_shaoxing_expedition']
  );
  assert.equal(CAMPAIGN_MODES.YUEFEI_CHRONICLE, 'yuefei_chronicle');
  assert.equal(CAMPAIGN_MODES.FREE_SANDBOX, 'free_sandbox');
  assert.deepEqual(
    CHRONICLE_VOLUME_BY_ID.vol1_jingkang_snow.unlockedNodes,
    ['xiangzhou', 'kaifeng', 'taihang_camp', 'fengling_ferry'],
    '卷一活跃舞台必须严格收束为北岸 4 核心据点'
  );

  // 标题屏双模式物理分家检查
  const titleDom = makeMockContainer();
  renderTitleScroll(titleDom, null, {});
  assert.ok(titleDom.innerHTML.includes('岳飞传 · 本传'), '标题屏默认主入口必须呈现「岳飞传 · 本传」');
  assert.ok(titleDom.innerHTML.includes('群雄自由行'), '标题屏必须物理分流独立入口「群雄自由行」');

  // 卷一锁闭南方 11 城且硬阻断跨卷行脚，同时北岸 4 城互通
  const vol1Gs = createTestGameState({
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    nodeId: 'kaifeng',
    careerTier: 1,
    campaignMode: 'yuefei_chronicle',
    volumeId: 'vol1_jingkang_snow'
  });
  const north4 = new Set(['xiangzhou', 'kaifeng', 'taihang_camp', 'fengling_ferry']);
  for (const nodeDef of CORRIDOR_15_NODES) {
    const chk = isNodeUnlockedInCampaign(vol1Gs, nodeDef.id);
    if (north4.has(nodeDef.id)) {
      assert.equal(chk.unlocked, true, `卷一北岸核心据点 ${nodeDef.id} 必须开放`);
    } else {
      assert.equal(chk.unlocked, false, `卷一南方据点 ${nodeDef.id} 必须物理锁闭`);
      assert.ok(chk.requiredVolumeTitle, `锁闭据点 ${nodeDef.id} 须标明后卷启封卷名`);
      assert.throws(
        () => planShortestRoute('kaifeng', nodeDef.id, vol1Gs.world, vol1Gs.chronicle),
        /封卷|启封|未开放/,
        `引擎必须硬阻断卷一向未启封据点 ${nodeDef.id} 规划行脚`
      );
    }
  }
  const northRoute = planShortestRoute('kaifeng', 'fengling_ferry', vol1Gs.world, vol1Gs.chronicle);
  assert.ok(
    northRoute.path.length >= 2 && northRoute.path.every((id) => north4.has(id)),
    '卷一北岸 4 城之间必须绕开封卷洛阳保持畅通可达'
  );

  // 群雄自由行保持全 15 城开放与 40 人宝鉴基线
  assert.equal(CHRONICLE_CHARACTERS.length, 40, 'CHRONICLE_CHARACTERS 40 人基线必须不变');
  const freeGs = createTestGameState({
    scenarioId: '1126_jingkang',
    playerId: 'li_qingzhao',
    nodeId: 'kaifeng',
    careerTier: 1,
    campaignMode: 'free_sandbox'
  });
  for (const nodeDef of CORRIDOR_15_NODES) {
    assert.equal(isNodeUnlockedInCampaign(freeGs, nodeDef.id).unlocked, true, `自由模式 ${nodeDef.id} 必须开放`);
  }
  const freeRoute = planShortestRoute('kaifeng', 'linan', freeGs.world, freeGs.chronicle);
  assert.ok(freeRoute.path.length >= 2 && freeRoute.totalDays > 0, '自由模式全 15 城畅行无阻');

  // 全图 15 据点五阶门第重力与主客隔离
  const tier1Gs = createTestGameState({
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    nodeId: 'kaifeng',
    careerTier: 1,
    campaignMode: 'free_sandbox'
  });
  for (const nodeDef of CORRIDOR_15_NODES) {
    tier1Gs.world.playerLocation.nodeId = nodeDef.id;
    const node = tier1Gs.world.nodes[nodeDef.id];
    const presence = getSettlementPresence(tier1Gs.world, tier1Gs.roster, nodeDef.id, tier1Gs.playerId);
    const yamenAccess = resolveVenueAccessAndHost(tier1Gs, nodeDef.id, { id: 'yamen', name: '治所牙帐' }, presence.byBuilding.yamen || []);
    assert.ok(yamenAccess.hostActor, `${nodeDef.id} 治所必须返回门官/守卫`);
    assert.notEqual(yamenAccess.hostActor.id, node.governorId, `Tier 1 入 ${nodeDef.id} 严禁越阶见主帅`);
    const yamenActs = yamenAccess.allowedActions.map((a) => a.attrs || '').join(' ');
    assert.equal(yamenActs.includes('data-act="yamen-council"'), false);
    assert.equal(yamenActs.includes('data-act="room-debate"'), false);
  }
  tier1Gs.world.playerLocation.nodeId = 'kaifeng';
  assert.equal(attendYamenCouncil(tier1Gs, 'scout').ok, false);
  assert.equal(conductMarketTrade(tier1Gs, 'buy_army_grain').ok, false);

  const guestGs = createTestGameState({ scenarioId: '1134_shaoxing', playerId: 'yue_fei', nodeId: 'chuzhou', careerTier: 4, campaignMode: 'free_sandbox' });
  assert.equal(resolveJurisdictionRelation(guestGs, 'chuzhou'), 'allied_guest');
  assert.equal(attendYamenCouncil(guestGs, 'scout').ok, false);

  const hostileGs = createTestGameState({ scenarioId: '1126_jingkang', playerId: 'yue_fei', nodeId: 'luoyang', careerTier: 3, campaignMode: 'free_sandbox' });
  assert.equal(resolveJurisdictionRelation(hostileGs, 'luoyang'), 'hostile_infiltration');
  assert.equal(attendYamenCouncil(hostileGs, 'scout').ok, false);

  pass(
    '双模式物理分家、四卷锁图与全图 15 据点五阶门第隔离校验',
    '卷一物理封卷南方 11 城仅开北岸 4 城且硬阻跨卷行脚，自由模式全 15 城开放，15 据点五阶门第与主客隔离 100% 生效',
    ['AC-140-01']
  );

  // =========================================================================
  // AC-140-02: 活历史压迫时钟、杜充常驻政敌生态与 src/ui/** 零 yue_fei 硬编码
  // =========================================================================
  const clockGs = createTestGameState({ campaignMode: 'yuefei_chronicle', volumeId: 'vol1_jingkang_snow', careerTier: 2 });
  clockGs.chronicle.outskirtsActive = true;
  clockGs.chronicle.outskirtsRationDays = 5;
  clockGs.chronicle.barracksMusterCountdown = 3;
  clockGs.chronicle.stageId = 'grassroots_twin_cases';
  const pressure0 = clockGs.chronicle.jinPressure;

  const tick1 = advanceChronicleClock(clockGs, 3);
  assert.ok(clockGs.chronicle.jinPressure > pressure0, 'advanceChronicleClock 必须真实推进金军逼近压力');
  assert.equal(clockGs.chronicle.outskirtsRationDays, 2, '城外弟兄未编籍前存粮余日须逐日真实递减');
  assert.ok(tick1.events.some((e) => e.type === 'outskirts_ration_critical'), '城外存粮 <=2 日必须发出紧急告警');
  assert.ok(tick1.events.some((e) => e.type === 'muster_overdue'), '前军点卯逾限必须触发杜充发难事件');

  // 存粮告急兜底：倾私囊暂购糙米延缓 5 日绝不软锁
  const reliefRes = reliefOutskirtsWithPersonalPurse(clockGs);
  assert.equal(reliefRes.ok, true);
  assert.equal(clockGs.chronicle.outskirtsRationDays, 7, '倾私囊救急须真实延缓城外存粮 5 日');

  // 卷二月度大帐评定发条验证
  const vol2Gs = createTestGameState({ campaignMode: 'yuefei_chronicle', volumeId: 'vol2_heshuo_edge', careerTier: 3 });
  const tickVol2 = advanceChronicleClock(vol2Gs, 30);
  assert.equal(vol2Gs.chronicle.monthlyCouncil.due, true, '卷二满 30 日必须自动拉响留守司月度大帐评定');
  assert.ok(tickVol2.events.some((e) => e.type === 'monthly_council_due'));
  const monthlyScene = buildMonthlyCouncilSceneSpec(vol2Gs);
  auditSpec114Scene('council:monthly', monthlyScene, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true, requireBranchPrompt: true });
  const monthlyOutcome = resolveMonthlyCouncilOutcome(vol2Gs, 'scout_yellow_river_mandate');
  assert.equal(monthlyOutcome.ok, true);
  assert.equal(vol2Gs.chronicle.monthlyCouncil.due, false);
  assert.equal(vol2Gs.chronicle.monthlyCouncil.daysUntilNext, 30);

  // 校验新增剧情配角全部绑定 art_manifest.json 有效立绘
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'assets/art_manifest.json'), 'utf8'));
  const manifestPortraits = new Map(
    (manifest.assets || [])
      .filter((a) => a.domain === 'portrait_hero' || a.domain === 'portrait_archetype')
      .map((a) => [a.id, a.path])
  );
  for (const key of ['du_chong', 'old_drillmaster', 'granary_clerk', 'jin_night_spy', 'liu_hao', 'ji_qian', 'kaifeng_gatekeeper', 'jin_patrol_centurion', 'yao_mother_home']) {
    const actor = STORY_SUPPORTING_CAST[key];
    assert.ok(actor && actor.name && actor.portraitId, `STORY_SUPPORTING_CAST 缺少 ${key}`);
    const rel = manifestPortraits.get(actor.portraitId);
    assert.ok(rel && fs.existsSync(path.join(ROOT_DIR, rel)), `配角 ${key} 立绘 ${actor.portraitId} 无效`);
  }

  // 全量扫描 src/ui/** 严禁出现 playerId === 'yue_fei' 硬编码
  const uiDir = path.join(ROOT_DIR, 'src/ui');
  for (const file of fs.readdirSync(uiDir).filter((f) => f.endsWith('.js'))) {
    const clean = stripComments(fs.readFileSync(path.join(uiDir, file), 'utf8'));
    assert.equal(/playerId\s*===?\s*['"]yue_fei['"]/.test(clean), false, `src/ui/${file} 严禁硬编码 playerId === "yue_fei"`);
  }

  // 自由模式自创白身通用晋身闭环保持完好
  const customHero = createCustomCharacter({
    name: '沈清秋',
    courtesy: '霜华',
    gender: 'F',
    originTrait: 'scholar_general',
    aspiration: 'northern_expedition',
    homeNodeId: 'linan'
  });
  const customGs = createTestGameState({ scenarioId: '1126_jingkang', nodeId: 'linan', careerTier: 1, customHero, campaignMode: 'free_sandbox' });
  const cEnlist = dispatchStoryHook('venue_threshold', customGs, { nodeId: 'linan', buildingId: 'barracks' });
  assert.equal(cEnlist.matched, true);
  cEnlist.onChoice('enlist_confirm');
  assert.equal(customGs.careerTier, 2);
  const cDuty = dispatchStoryHook('grassroots_duty', customGs, { nodeId: 'linan', dutyStage: 'first' });
  cDuty.onChoice('duty_bold');
  const cRecog = dispatchStoryHook('marshal_recognition', customGs, { nodeId: 'linan' });
  cRecog.onChoice('recog_accept');
  assert.equal(customGs.careerTier, 3);

  pass(
    '活历史压迫时钟、卷二月度大帐评定与 UI 零角色特判校验',
    '金军压力/城外存粮/点卯/月度大帐真实推进，全套新配角立绘实盘有效，src/ui/** 0 处 yue_fei 剧情硬编码',
    ['AC-140-02']
  );

  // =========================================================================
  // AC-140-03: 常驻活人亲随营帐班底（吉倩/牛皋/张宪）、rAF 策马样条与 5 类荒野短剧
  // =========================================================================
  assert.ok(RETINUE_ROSTER_DEFS.ji_qian && RETINUE_ROSTER_DEFS.niu_gao && RETINUE_ROSTER_DEFS.zhang_xian);
  const retGs = createTestGameState({ campaignMode: 'yuefei_chronicle', volumeId: 'vol1_jingkang_snow', careerTier: 2 });
  recruitRetinueMember(retGs, 'ji_qian', { stage: 'road_ji_qian' });
  recruitRetinueMember(retGs, 'niu_gao', { stage: 'barracks_enlist_niugao' });
  recruitRetinueMember(retGs, 'zhang_xian', { stage: 'yamen_trial_array' });
  assert.equal(getRecruitedRetinueList(retGs).length, 3, '三位常驻同袍必须均成功入驻营帐');

  // 随卷一阶段动态换台词并 100% 通过 SPEC-114 门禁
  retGs.chronicle.stageId = 'grassroots_twin_cases';
  const jqDlgTwin = getRetinueDialogueForCurrentStage(retGs, 'ji_qian');
  const ngDlgTwin = getRetinueDialogueForCurrentStage(retGs, 'niu_gao');
  const zxDlgTwin = getRetinueDialogueForCurrentStage(retGs, 'zhang_xian');
  auditSpec114Scene('retinue:ji_qian(twin)', jqDlgTwin, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true, requireBranchPrompt: true });
  auditSpec114Scene('retinue:niu_gao(twin)', ngDlgTwin, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true, requireBranchPrompt: true });
  auditSpec114Scene('retinue:zhang_xian(twin)', zxDlgTwin, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true, requireBranchPrompt: true });

  retGs.chronicle.stageId = 'first_grand_council';
  const jqDlgCouncil = getRetinueDialogueForCurrentStage(retGs, 'ji_qian');
  auditSpec114Scene('retinue:ji_qian(council)', jqDlgCouncil, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true, requireBranchPrompt: true });
  assert.notEqual(
    jqDlgTwin.beats.map((b) => b.text).join(''),
    jqDlgCouncil.beats.map((b) => b.text).join(''),
    '常驻亲随对谈必须随卷章阶段真实演进换词'
  );

  // 委派分工协办与 1v1 人情援护实战生效
  const assignRes = assignRetinueAssistance(retGs, 'ji_qian', 'wall_patrol_alley');
  assert.equal(assignRes.ok, true);
  assert.equal(retGs.retinue.assignments.wall_patrol_alley, 'ji_qian');

  const favors = buildActiveRetinueFavorCards(retGs, ['niu_gao', 'ji_qian']);
  assert.equal(favors.length, 2, '常驻同袍须生成真实 1v1 人情援护牌');
  const favorDuel = createDuelSession({
    mode: 'martial',
    fieldId: 'fengling_yellow_river',
    practiceMode: true,
    player: { id: 'yue_fei', name: '岳飞', stat: 76 },
    opponent: { id: 'jin_patrol_centurion', name: '完颜游奕百户', stat: 72 },
    playerDeck: { regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear'], trump: [] },
    opponentDeck: { regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear'], trump: [] },
    favorCards: favors
  });
  const favorEx = playDuelExchange(favorDuel, { favorCardId: favors[0].id }, { cardId: 'liquan_basic' });
  assert.equal(favorEx.favorTriggered, true);
  assert.ok(favorEx.damageToOpponent >= 50, '同袍人情援护必须在 1v1 实战中真实重创敌将');

  // 连续 rAF 策马与 5 类荒野短剧保持完好
  const samples = [0, 0.25, 0.5, 0.75, 1].map((r) => computeContinuousTravelPoint(['xiangzhou', 'kaifeng'], null, 0, r));
  for (let i = 1; i < samples.length; i += 1) {
    assert.ok(Math.hypot(samples[i].wx - samples[i - 1].wx, samples[i].wy - samples[i - 1].wy) > 30);
  }
  const appClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  assert.ok(appClean.includes('requestAnimationFrame') && !appClean.includes('encounter-modal-note'));
  assert.equal(Object.keys(WILDERNESS_DRAMA_TEMPLATES).length, WILDERNESS_MICRO_SITES.length);

  pass(
    '常驻亲随营帐动态对谈/协办/1v1 援护与连续策马荒野剧场校验',
    '吉倩/牛皋/张宪三同袍常驻营帐、跨阶段换词全过 SPEC-114、分工协办与 1v1 人情援护实算生效',
    ['AC-140-03']
  );

  // =========================================================================
  // AC-140-04: 卷一《靖康雪 · 初入辕门》七段大河剧全链路实测（含双分支、三解粮仓、惜败兜底与 SPEC-114 全检）
  // =========================================================================
  const yueA = createTestGameState({
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    nodeId: 'xiangzhou',
    careerTier: 1,
    campaignMode: 'yuefei_chronicle',
    volumeId: 'vol1_jingkang_snow'
  });

  // 第 1 段：磁相道雪隘结义吉倩（三百八十弟兄暂屯城外破窑，吉倩轻骑随行）
  const jqHook = dispatchStoryHook('road_midpoint', yueA, { fromId: 'xiangzhou', toId: 'kaifeng' });
  assert.equal(jqHook.matched, true);
  assert.equal(jqHook.arcId, 'yue_1126_cixiang_ji_qian');
  auditSpec114Scene('vol1:s1_ji_qian', jqHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 1, requireChoice: true });
  const jqWin = jqHook.onChoice('subdue_by_spear').onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s1_ji_qian_win', jqWin.aftermathSceneSpec, { minNpcSpoken: 3, minPlayerSpoken: 3, requireBranchPrompt: true });
  jqWin.onAftermathChoice?.('accept_as_comrades');
  assert.equal(Boolean(yueA.retinue.members.ji_qian), true, '收服吉倩后须常驻入帐');
  assert.equal(yueA.chronicle.outskirtsActive, true, '三百八十弟兄须暂屯城外破窑并启动存粮牵挂');
  assert.equal(yueA.chronicle.outskirtsSettled, false);

  // 第 2 段：初抵危城汴京 + 留守司遭杜充门官冷眼羞辱结怨
  yueA.world.playerLocation.nodeId = 'kaifeng';
  const arrHook = dispatchStoryHook('node_first_arrival', yueA, { nodeId: 'kaifeng' });
  assert.equal(arrHook.matched, true);
  auditSpec114Scene('vol1:s2_kaifeng_arrival', arrHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 1 });
  arrHook.onChoice('default');
  assert.equal(yueA.careerTier, 1);

  const gateSnubHook = dispatchStoryHook('venue_threshold', yueA, { nodeId: 'kaifeng', buildingId: 'yamen' });
  assert.equal(gateSnubHook.matched, true, '白身首叩留守司须命中杜充门官冷眼受辱大戏');
  assert.equal(gateSnubHook.arcId, 'yue_1126_duchong_gate_snub');
  auditSpec114Scene('vol1:s2_duchong_gate_snub', gateSnubHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const hostBeforeSnub = yueA.chronicle.duChongHostility;
  gateSnubHook.onChoice('swallow_insult_go_barracks');
  assert.ok(yueA.chronicle.duChongHostility > hostBeforeSnub, '遭杜充门官羞辱后必须真实结下政敌梁子');

  // 第 3 段：城西校场投刘浩（必先实打 1v1 老教头点验，仅补末等效用什长、无 600 贯公库）+ 牛皋千里重逢
  const liuHook = dispatchStoryHook('venue_threshold', yueA, { nodeId: 'kaifeng', buildingId: 'barracks' });
  assert.equal(liuHook.matched, true);
  assert.equal(liuHook.arcId, 'yue_1126_liu_hao_enlist');
  auditSpec114Scene('vol1:s3_liu_hao_enlist', liuHook.sceneSpec, { minNpcSpoken: 3, minPlayerSpoken: 2, requireChoice: true });
  const drillAction = liuHook.onChoice('step_up_drillmaster_duel');
  assert.ok(drillAction.launchDuel && drillAction.launchDuel.opponent.id === 'old_drillmaster', '投刘浩必须实打 1v1 老教头枪法点验，严禁白拿官位');
  const drillAfter = drillAction.onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s3_liu_hao_aftermath', drillAfter.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.equal(yueA.careerTier, 2, '点验通过补为二阶末等什长');
  assert.equal(yueA.ledger.publicTreasury, 0, '末等什长起步严禁空降 600 贯公库');
  assert.equal(yueA.regiments.length, 0, '末等什长起步严禁空降正规大营');
  assert.equal(yueA.chronicle.outskirtsSettled, false, '刘浩扣下名册未批粮，须先办妥双底层苦差');

  // 发小牛皋千里寻兄重逢（真实回响序章汤阴村庄改造并常驻入帐）
  const ngHook = dispatchStoryHook('niugao_reunion', yueA, { nodeId: 'kaifeng' });
  assert.equal(ngHook.matched, true);
  assert.equal(ngHook.arcId, 'yue_1126_niugao_reunion');
  auditSpec114Scene('vol1:s3_niugao_reunion', ngHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  assert.ok(
    ngHook.sceneSpec.beats.some((b) => /暖灯|冬灶|公秤|茶市/.test(String(b.text || ''))),
    '牛皋重逢必须真实回响玩家在序章改造过的汤阴村庄'
  );
  ngHook.onChoice('drink_and_bunk_together');
  assert.equal(Boolean(yueA.retinue.members.niu_gao), true, '牛皋重逢后须永久入驻亲随营帐');

  // 严禁跳过底层双案直接触发滑州死令！
  const prematureHuazhou = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'huazhou' });
  assert.equal(prematureHuazhou.matched, false, '双底层苦差未完结前严禁跳过直入滑州大案');

  // 第 4 段：底层双案（城南粮仓霉米案四筑联动三解验证 + 酸枣门雪夜分工擒金探 + 汤阴探亲彩蛋）
  // 4a-1: 城南粮仓霉米案（首探官仓无证碰壁 -> 复合坊市查获刮印官袋封条 -> 重返官仓 1v1 舌战王仓吏）
  const granaryInspect = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'granary' });
  assert.equal(granaryInspect.matched, true);
  assert.equal(granaryInspect.arcId, 'yue_1126_granary_mold_case');
  auditSpec114Scene('vol1:s4_granary_unproven', granaryInspect.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const inspectRes = granaryInspect.onChoice('granary_seek_market_proof');
  assert.equal(inspectRes.inspectedOnly, true);
  assert.equal(yueA.chronicle.twinCasesDone.granary, false);

  const marketClue = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'granary_market_clue' });
  assert.equal(marketClue.matched, true);
  auditSpec114Scene('vol1:s4_granary_market_clue', marketClue.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  marketClue.onChoice('seize_scraped_sack_seal');

  const granaryHook1 = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'granary' });
  auditSpec114Scene('vol1:s4_granary_proven', granaryHook1.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const debateAct = granaryHook1.onChoice('granary_debate_clerk');
  assert.ok(debateAct.launchDuel && debateAct.launchDuel.mode === 'debate' && debateAct.launchDuel.opponent.id === 'granary_clerk', '查账舌战须拉起真 1v1 文战对决');
  const debateAfter = debateAct.onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s4_granary_debate_after', debateAfter.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.equal(yueA.chronicle.twinCasesDone.granary, true);

  // 4a-2 & 4a-3: 独立核验解法 2（验仓后筹足二贯登樊楼二楼暗访李师师窃把柄）与解法 3（验仓后返校场 1v1 切磋张宪借粮）
  const yueGranary2 = createTestGameState({ campaignMode: 'yuefei_chronicle', careerTier: 2 });
  yueGranary2.chronicle.stageId = 'grassroots_twin_cases';
  dispatchStoryHook('grassroots_duty', yueGranary2, { nodeId: 'kaifeng', dutyStage: 'granary' }).onChoice('granary_seek_other_way');
  yueGranary2.ledger.personalPurse = 2.4;
  const gHook2 = dispatchStoryHook('grassroots_duty', yueGranary2, { nodeId: 'kaifeng', dutyStage: 'granary_fanlou_vip' });
  assert.equal(gHook2.matched, true);
  auditSpec114Scene('vol1:s4_granary_fanlou', gHook2.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  gHook2.onChoice('accept_shishi_voucher_help');
  assert.equal(yueGranary2.chronicle.twinCasesDone.granary, true);
  assert.ok(yueGranary2.leverageBag.some((ev) => /杜充/.test(ev.evidenceText)), '樊楼暗访须捕获首张【杜充亲信倒卖军粮实证把柄牌】');

  const yueGranary3 = createTestGameState({ campaignMode: 'yuefei_chronicle', careerTier: 2 });
  yueGranary3.chronicle.stageId = 'grassroots_twin_cases';
  dispatchStoryHook('grassroots_duty', yueGranary3, { nodeId: 'kaifeng', dutyStage: 'granary' }).onChoice('granary_seek_other_way');
  const gHook3 = dispatchStoryHook('grassroots_duty', yueGranary3, { nodeId: 'kaifeng', dutyStage: 'granary_zhang_xian' });
  assert.equal(gHook3.matched, true);
  auditSpec114Scene('vol1:s4_granary_zhang_xian_intro', gHook3.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const gDuel3 = gHook3.onChoice('spar_zhang_xian_for_grain');
  assert.ok(gDuel3.launchDuel && gDuel3.launchDuel.opponent.id === 'zhang_xian', '校场会友须拉起与张宪 1v1 切磋');
  const gAfter3 = gDuel3.onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s4_granary_zhang_xian', gAfter3.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.equal(yueGranary3.chronicle.twinCasesDone.granary, true);
  assert.equal(yueGranary3.storyFlags.zhangXianBefriended, true, '与张宪切磋相惜须记下生死交情');

  // 4b: 酸枣门风雪夜防（先盲巡惊蛇 -> 赴勾栏瓦舍茶坊摸清三更赤灯切口 -> 委派吉倩/牛皋分工蹲守擒金探，双案俱成方编籍批粮）
  const wallBlind = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'wall_patrol' });
  assert.equal(wallBlind.matched, true);
  auditSpec114Scene('vol1:s4_wall_patrol_blind', wallBlind.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const wallBlindRes = wallBlind.onChoice('wall_patrol_go_teahouse');
  assert.equal(wallBlindRes.scoutRequired, true);
  assert.equal(yueA.chronicle.twinCasesDone.wallPatrol, false);

  const wallScout = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'wall_patrol_scout' });
  assert.equal(wallScout.matched, true);
  auditSpec114Scene('vol1:s4_wall_patrol_scout', wallScout.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  wallScout.onChoice('lock_red_lantern_signal');

  const wallHook = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'wall_patrol' });
  assert.equal(wallHook.matched, true);
  assert.equal(wallHook.arcId, 'yue_1126_kaifeng_wall_patrol');
  auditSpec114Scene('vol1:s4_wall_patrol', wallHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const wallRes = wallHook.onChoice('assign_comrades_ambush');
  auditSpec114Scene('vol1:s4_wall_patrol_after', wallRes.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.equal(yueA.chronicle.twinCasesDone.wallPatrol, true);
  assert.equal(yueA.chronicle.outskirtsSettled, true, '双底层苦差俱毕，刘浩须松口将城外三百八十义勇编籍批粮');
  assert.equal(yueA.chronicle.stageId, 'huazhou_dilemma');

  // 探亲彩蛋：卷一期间回相州汤阴探望母亲姚氏
  yueA.world.playerLocation.nodeId = 'xiangzhou';
  const homeHook = dispatchStoryHook('tangyin_homecoming', yueA, { nodeId: 'xiangzhou' });
  assert.equal(homeHook.matched, true);
  auditSpec114Scene('vol1:tangyin_homecoming', homeHook.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  homeHook.onChoice('reassure_mother');
  yueA.world.playerLocation.nodeId = 'kaifeng';

  // 第 5 段：滑州枯苇滩死令两难（分支 A：抗死令挺枪救民获同袍人情援护，归城杜充亲自带人拿下）
  const hzHookA = dispatchStoryHook('grassroots_duty', yueA, { nodeId: 'kaifeng', dutyStage: 'huazhou' });
  assert.equal(hzHookA.matched, true);
  assert.equal(hzHookA.arcId, 'yue_1126_huazhou_patrol');
  auditSpec114Scene('vol1:s5_huazhou', hzHookA.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const hzDuelA = hzHookA.onChoice('defy_order_save_civilians');
  assert.ok(hzDuelA.launchDuel && Array.isArray(hzDuelA.launchDuel.favorCards) && hzDuelA.launchDuel.favorCards.length >= 1, '滑州抗令实战必须携带常驻同袍人情援护牌');
  const hzAfterA = hzDuelA.onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s5_huazhou_after_duchong', hzAfterA.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.ok(hzAfterA.aftermathSceneSpec.beats.some((b) => /杜充/.test(String(b.speaker || b.text || ''))), '滑州归城须由杜充亲带军法虞候堵门拿下');
  assert.equal(yueA.storyFlags.pendingCourtMartial, true);

  // 第 6 段：辕门惊变（宗泽 × 杜充 × 刘浩 × 岳飞四方交锋，甩血指印陈情状怒斥杜充 + 古阵图 3 选 1 考校 + 赐大帐席位）
  const zzHookA = dispatchStoryHook('marshal_recognition', yueA, { nodeId: 'kaifeng' });
  assert.equal(zzHookA.matched, true);
  assert.equal(zzHookA.arcId, 'yue_1126_zongze_recognition');
  auditSpec114Scene('vol1:s6_zongze_vs_duchong', zzHookA.sceneSpec, { minNpcSpoken: 4, minPlayerSpoken: 3, requireBranchPrompt: true });
  const zzText = zzHookA.sceneSpec.beats.map((b) => `${b.speaker || ''}${b.text || ''}`).join('');
  assert.ok(zzText.includes('杜充') && zzText.includes('血') && zzText.includes('此将材也'), '辕门大戏须包含宗泽甩血书怒斥杜充与「此将材也」名句');
  const zzResA = zzHookA.onChoice('attend_first_council_now', 'adaptive_flank');
  assert.equal(yueA.careerTier, 3, '古阵图考校后晋升三阶留守司准统制');
  assert.ok(yueA.ledger.publicTreasury >= 600, '获宗泽拔擢须拨军资六百贯');
  assert.equal(Boolean(yueA.retinue.members.zhang_xian), true, '获赐先锋营后张宪须正式入驻亲随营帐');
  assert.equal(yueA.chronicle.stageId, 'first_grand_council');
  assert.equal(zzResA.chainHook, 'first_grand_council');

  // 第 7 段：卷一终章《首次列席东京留守司大帐》3 选 1 大帐首言 + 八百里加急军报 + 无缝启封卷二
  const councilHook = dispatchStoryHook('first_grand_council', yueA, { nodeId: 'kaifeng' });
  assert.equal(councilHook.matched, true);
  assert.equal(councilHook.arcId, 'yue_1126_first_grand_council');
  auditSpec114Scene('vol1:s7_first_grand_council', councilHook.sceneSpec, { minNpcSpoken: 4, minPlayerSpoken: 4, requireBranchPrompt: true });
  const councilJoined = councilHook.sceneSpec.beats.map((b) => `${b.speaker || ''}${b.text || ''}`).join('');
  assert.ok(
    councilJoined.includes('宗泽') && councilJoined.includes('王彦') && councilJoined.includes('刘浩') && councilJoined.includes('杜充') && councilJoined.includes('八百里'),
    '卷一终章须汇聚宗泽/王彦/刘浩/杜充群像与八百里加急军报悬念'
  );
  const councilChoice = councilHook.sceneSpec.beats.find((b) => b.kind === 'choice');
  assert.equal(councilChoice.choices.length, 3, '首次列席大帐须提供 3 选 1 战略表态');
  const councilRes = councilHook.onChoice('impeach_grain_corrupt', 'impeach_grain_corrupt');
  assert.ok(councilRes.volumeCompletionScroll, '卷一终章演毕须生成宋刻卷一结卷画卷摘要');
  assert.equal(yueA.chronicle.volumeOneCompleted, true);
  assert.equal(yueA.chronicle.volumeId, 'vol2_heshuo_edge', '卷一通关须无缝切入卷二 vol2_heshuo_edge');
  assert.equal(yueA.chronicle.monthlyCouncil.enabled, true, '步入卷二须正式启用月度大帐评定');
  assert.equal(isNodeUnlockedInCampaign(yueA, 'luoyang').unlocked, true, '卷二须自动启封洛阳');
  assert.equal(isNodeUnlockedInCampaign(yueA, 'yingchang').unlocked, true, '卷二须自动启封颍昌');
  assert.equal(isNodeUnlockedInCampaign(yueA, 'linan').unlocked, false, '卷二东南临安仍待卷三启封');
  assert.equal(getRecruitedRetinueList(yueA).length, 3, '步入卷二必须 100% 保留吉倩/牛皋/张宪三同袍班底');

  // 分支 B（守纪支路）：滑州守令遭杜充压功 -> 星夜赴风陵渡初遇王彦 1v1 补铁证 -> 刘浩+王彦保举入帅堂
  const yueB = createTestGameState({
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    nodeId: 'kaifeng',
    careerTier: 2,
    campaignMode: 'yuefei_chronicle',
    volumeId: 'vol1_jingkang_snow'
  });
  yueB.chronicle.stageId = 'huazhou_dilemma';
  yueB.chronicle.twinCasesDone = { granary: true, wallPatrol: true };
  yueB.chronicle.outskirtsSettled = true;
  const hzHookB = dispatchStoryHook('grassroots_duty', yueB, { nodeId: 'kaifeng', dutyStage: 'huazhou' });
  const hzResB = hzHookB.onChoice('obey_order_record_intel');
  assert.equal(yueB.storyFlags.pendingCourtMartial, false);
  assert.equal(yueB.chronicle.huazhouBranch, 'obey_order');
  assert.ok(hzResB.toast.includes('风陵渡'), '守纪支路遭杜充压功须指引赴风陵渡会王彦补取铁证');

  yueB.world.playerLocation.nodeId = 'fengling_ferry';
  const flBranchB = dispatchStoryHook('grassroots_duty', yueB, { nodeId: 'fengling_ferry', dutyStage: 'fengling_branch_b' });
  assert.equal(flBranchB.matched, true, '守纪支路抵风陵渡须命中初遇王彦截查金骑大戏');
  auditSpec114Scene('vol1:s5b_fengling_wang_yan', flBranchB.sceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2, requireChoice: true });
  const flDuelB = flBranchB.onChoice('ambush_jin_patrol_with_wang');
  const flAfterB = flDuelB.onDuelComplete({ winner: 'player' });
  auditSpec114Scene('vol1:s5b_fengling_after', flAfterB.aftermathSceneSpec, { minNpcSpoken: 2, minPlayerSpoken: 2 });
  assert.equal(yueB.storyFlags.grassrootsDuty.readyForRecommendation, true);
  assert.equal(yueB.chronicle.wangYanMetInVol1, true);

  yueB.world.playerLocation.nodeId = 'kaifeng';
  const zzHookB = dispatchStoryHook('marshal_recognition', yueB, { nodeId: 'kaifeng' });
  assert.equal(zzHookB.matched, true);
  auditSpec114Scene('vol1:s6b_zongze_recommend', zzHookB.sceneSpec, { minNpcSpoken: 4, minPlayerSpoken: 3, requireBranchPrompt: true });
  zzHookB.onChoice('prepare_for_council_first', 'lure_ambush');
  assert.equal(yueB.careerTier, 3);
  assert.equal(yueB.chronicle.stageId, 'first_grand_council');

  assert.equal(typeof executeGrassrootsPatrolDuty, 'function');
  assert.equal(typeof buildFirstGrandCouncilSceneSpec, 'function');
  assert.equal(typeof completeVolumeOneAndEnterVolumeTwo, 'function');

  pass(
    '卷一《靖康雪 · 初入辕门》七段大河剧双分支与 SPEC-114 全量对话门禁闭环校验',
    '磁相吉倩→杜充受辱→校场实打老教头+牛皋重逢→粮仓三解+酸枣门分工→滑州双分支(含风陵渡王彦)→宗泽斥杜充古阵图→首次列席大帐结卷启卷二 100% 闭环且全过 SPEC-114',
    ['AC-140-04']
  );

  // =========================================================================
  // AC-140-05: 无框羽化立绘、亲随营帐渲染、卷一态势条、结卷画卷与红线守护
  // =========================================================================
  const campDom = makeMockContainer();
  retGs.openResidenceSheet = true;
  renderSettlementView(campDom, retGs, null, {}, { isDevMode: false });
  assert.ok(campDom.innerHTML.includes('吉倩') && campDom.innerHTML.includes('牛皋') && campDom.innerHTML.includes('张宪'), '自宅/营帐必须渲染常驻亲随互动席');
  assert.ok(campDom.innerHTML.includes('data-act="retinue-talk"') && campDom.innerHTML.includes('data-act="retinue-spar"'), '亲随营帐须提供对饮闲谈与校场 1v1 切磋入口');

  const cityStatusDom = makeMockContainer();
  retGs.openResidenceSheet = false;
  retGs.chronicle.stageId = 'grassroots_twin_cases';
  retGs.chronicle.outskirtsActive = true;
  retGs.chronicle.outskirtsSettled = false;
  renderSettlementView(cityStatusDom, retGs, null, {}, { isDevMode: false });
  assert.ok(cityStatusDom.innerHTML.includes('vol-chronicle-strip') && cityStatusDom.innerHTML.includes('靖康雪'), '城内舞台须呈现极简卷一态势条');

  const finaleHtml = renderVolumeCompletionScrollHtml(yueA.chronicle.volumeOneSummary, null);
  assert.ok(finaleHtml.includes('靖康雪') && finaleHtml.includes('展启卷二') && finaleHtml.includes('吉倩') && finaleHtml.includes('牛皋') && finaleHtml.includes('张宪'), '宋刻卷一结卷画卷须呈现历程班底与启封卷二入口');

  const mainCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8'));
  const loopCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8'));
  assert.ok(/\.theatrical-actor\s+\.actor-portrait-img[\s\S]*?radial-gradient/s.test(mainCss), '须保持四向径向羽化遮罩');
  assert.equal(/font-style\s*:\s*italic/i.test(mainCss), false, 'song_scroll_theme.css 严禁中文伪斜体');
  assert.equal(/font-style\s*:\s*italic/i.test(loopCss), false, 'taikou_loop_theme.css 严禁中文伪斜体');

  // 选项墨签防溢出与主次分层门禁：统一左对齐纵向双行、主线急务朱砂印、全游选项零策划编号/斜杠/裸英文/数值剧透
  const barracksDom = makeMockContainer();
  retGs.openResidenceSheet = false;
  retGs.careerTier = 2;
  retGs.world.playerLocation.nodeId = 'kaifeng';
  retGs.chronicle.stageId = 'grassroots_twin_cases';
  retGs.chronicle.twinCasesDone = { granary: true, wallPatrol: false };
  retGs.openBuildingId = 'barracks';
  renderSettlementView(barracksDom, retGs, null, {}, { isDevMode: false });
  assert.ok(
    barracksDom.innerHTML.includes('is-priority-ribbon') &&
    barracksDom.innerHTML.includes('dialogue-ribbon-seal') &&
    barracksDom.innerHTML.includes('dialogue-ribbon-body'),
    '校场急务选项必须呈现主次分层朱砂篆印与左对齐双行墨签结构'
  );
  assert.ok(
    /\.ink-choice-slip\.dialogue-ink-ribbon[\s\S]*?justify-content:\s*flex-start/s.test(mainCss) &&
    /\.dialogue-ribbon-title[\s\S]*?white-space:\s*normal/s.test(mainCss),
    '选项墨签必须左对齐且允许安全折行，严禁 nowrap 横向撑爆底条'
  );
  const choiceAuditFiles = [
    'src/engine/settlement_life_engine.js',
    'src/data/chronicle_story_arcs.js',
    'src/engine/induction_cutscenes.js',
    'src/engine/cutscene_timeline.js',
    'src/engine/retinue_and_council_engine.js',
    'src/engine/story_arc_dispatcher.js',
    'src/ui/settlement_and_duel_views.js'
  ];
  const badChoicePattern = /办差[一二三]|1v1|12×8|\/|[【】]|[\+\-]\d+|触发卷|终章大戏/;
  for (const rel of choiceAuditFiles) {
    const srcLines = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').split(/\r?\n/);
    srcLines.forEach((line, idx) => {
      const m = line.match(/(intentTitle|subNote)\s*:\s*(['"`])(.+?)\2/);
      if (!m) return;
      assert.equal(
        badChoicePattern.test(m[3]),
        false,
        `${rel}:${idx + 1} 选项文案不得含策划编号、斜杠、裸英文或数值剧透: ${m[3]}`
      );
    });
  }

  const redlineFiles = [
    'src/data/chronicle_volumes.js',
    'src/engine/chronicle_volume_engine.js',
    'src/engine/retinue_and_council_engine.js',
    'src/data/chronicle_story_arcs.js',
    'src/engine/story_arc_dispatcher.js',
    'src/engine/settlement_life_engine.js',
    'src/engine/induction_cutscenes.js',
    'src/ui/world_scroll_canvas.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/prologue_story_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of redlineFiles) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁内联 <svg>`);
    assert.equal(clean.includes('坊署'), false, `${rel} 严禁残留词禁「坊署」`);
  }

  pass(
    '无框羽化立绘、亲随营帐、卷一态势条、宋刻结卷展卷与美学红线核验',
    '亲随营帐对谈/切磋、卷一态势条、宋刻卷一结卷画卷、四向羽化立绘与零 SVG/伪斜体/禁词全部就位',
    ['AC-140-05']
  );

  // =========================================================================
  // AC-140-06: SDD Lint 0 errors 与并行轨道 SPEC-109 100% 零文件锁冲突
  // =========================================================================
  const trackInfo = analyzeParallelTracks(ROOT_DIR);
  assert.equal(trackInfo.overlaps.length, 0, `并行轨道文件锁存在冲突: ${JSON.stringify(trackInfo.overlaps)}`);
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 存在错误: ${lint.errors.join('; ')}`);

  pass(
    'SDD 静态治理与并行轨道 SPEC-109 零文件锁冲突核验',
    'SDD Lint 0 errors，活跃轨道 overlaps=0，零触碰 SPEC-109 锁定 3 文件',
    ['AC-140-06']
  );
}
