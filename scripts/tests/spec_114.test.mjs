/**
 * SPEC-114 反假接线验收测试（AC-114-01 .. AC-114-04）
 * 覆盖全游戏所有实景剧场（序章 DIALOGUE_SCENES + 声明式纪传 CHRONICLE_STORY_ARCS + 战后/劝降剧场 + 入世/军令剧场 + 5 类荒野短剧）：
 * 1. 舒缓呼吸感 PACE_PROFILES（序章与入世剧场共享）
 * 2. 全游戏零 NPC 连续霸麦（consecutiveNpc <= 1）
 * 3. 全游戏零单选项伪抉择（choices.length >= 2）与零口语系统方括号标签【】
 * 4. 重大转折与收服剧场（含吉倩战后/惜败/单骑劝降、刘浩、滑州、宗泽、风陵渡、通用晋身）必具多轮活人乒乓对话，彻底封杀光速投诚与简报体
 * 5. 四步亲手落针刺字仪式、五镜片头 >= 3600ms 与全实盘资产核验
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DIALOGUE_SCENES,
  INTRO_REEL_BEATS,
  PACE_PROFILES,
  TATTOO_RITUAL_STEPS,
  createDialogueCursor,
  getCurrentBeat,
  advanceDialogueBeat,
  selectDialogueChoice
} from '../../src/engine/cutscene_timeline.js';
import {
  TAIKOU_INTRO_REEL_BEATS,
  buildInWorldInductionCutscene
} from '../../src/engine/induction_cutscenes.js';
import { advanceTattooRitualStep, createPrologueState } from '../../src/engine/prologue_and_progression.js';
import { WILDERNESS_MICRO_SITES } from '../../src/data/corridor_15_nodes.js';
import { dispatchStoryHook } from '../../src/engine/story_arc_dispatcher.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import {
  buildActiveRosterForScenario,
  createCustomCharacter,
  createLedger
} from '../../src/engine/character_career_and_ledger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

function makeAuditGameState({
  scenarioId = '1126_jingkang',
  playerId = 'yue_fei',
  nodeId = 'kaifeng',
  careerTier = 1,
  customHero = null
} = {}) {
  const world = createWorldState(scenarioId);
  world.playerLocation = { nodeId, inTransit: false };
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  let activeId = playerId;
  if (customHero) {
    roster.characters[customHero.id] = customHero;
    activeId = customHero.id;
  }
  const pChar = roster.characters[activeId];
  return {
    scenarioId,
    year: world.year,
    playerId: activeId,
    careerTier,
    merit: 0,
    stamina: 90,
    world,
    intel: createIntelState(world, pChar?.faction || 'song_court'),
    roster,
    ledger: createLedger(1.5, 0),
    supplies: { grain: 200, warhorses: 0, heavyGear: 0 },
    regiments: [],
    activeCases: {},
    completedCases: [],
    heirlooms: [],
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

function auditCutsceneBeats(sceneLabel, beats, {
  minBeats = 2,
  requirePingPong = false,
  minPlayerBeats = 0,
  minPlayerSpoken = 0,
  minNpcSpoken = 0,
  requireBranchChoice = false,
  checkHideSpeakerFlag = false
} = {}) {
  assert.ok(Array.isArray(beats) && beats.length >= minBeats, `${sceneLabel} 剧场拍数不足（实得 ${beats?.length || 0}，须 >= ${minBeats}）`);
  let consecutiveNpc = 0;
  let npcSpokenCount = 0;
  let playerTotalBeats = 0;
  let playerSpokenCount = 0;
  let branchChoiceCount = 0;

  for (const beat of beats) {
    const isNpcSpoken = beat.kind === 'dialogue' && !beat.isSelf && !beat.isInnerThought;
    if (isNpcSpoken) {
      consecutiveNpc += 1;
      npcSpokenCount += 1;
      assert.ok(
        consecutiveNpc <= 1,
        `${sceneLabel}/${beat.id} 违反全游戏乒乓防霸麦门禁（连续 NPC 开口 ${consecutiveNpc} 拍）`
      );
    } else {
      consecutiveNpc = 0;
    }

    if (beat.isSelf) {
      playerTotalBeats += 1;
      if (beat.kind === 'dialogue') playerSpokenCount += 1;
      if (checkHideSpeakerFlag) {
        assert.equal(beat.hideSpeakerLabel, true, `${sceneLabel}/${beat.id} 主角拍必须隐藏冗余自身名牌`);
      }
    }

    if (beat.kind === 'dialogue') {
      const txt = String(beat.text || '');
      assert.equal(
        /[【】]/.test(txt),
        false,
        `${sceneLabel}/${beat.id} 活人口语台词严禁裸露系统方括号道具/官职标签: ${txt}`
      );
    }

    if (beat.kind === 'choice') {
      assert.ok(
        (beat.choices || []).length >= 2,
        `${sceneLabel}/${beat.id} 严禁单选项伪抉择（当前选项数=${(beat.choices || []).length}）`
      );
      if (beat.branchPrompt) branchChoiceCount += 1;
      for (const ch of beat.choices) {
        assert.ok(ch.intentTitle, `${sceneLabel}/${ch.id} 缺少选项题签 intentTitle`);
        if (ch.reply) {
          assert.notEqual(ch.intentTitle, ch.reply, `${sceneLabel}/${ch.id} 选项题签不得与回复原样复读`);
          assert.equal(/[【】]/.test(ch.reply), false, `${sceneLabel}/${ch.id} reply 严禁出现系统方括号标签`);
        }
        if (ch.followup) {
          assert.equal(/[【】]/.test(ch.followup), false, `${sceneLabel}/${ch.id} followup 严禁出现系统方括号标签`);
        }
      }
    }
  }

  if (requirePingPong) {
    assert.ok(
      npcSpokenCount >= minNpcSpoken,
      `${sceneLabel} 对手开口拍数不足（实得 ${npcSpokenCount}，须 >= ${minNpcSpoken}，严禁一句话光速投诚/简报）`
    );
    assert.ok(
      playerTotalBeats >= minPlayerBeats,
      `${sceneLabel} 主角参与拍数不足（实得 ${playerTotalBeats}，须 >= ${minPlayerBeats}，严禁主角哑巴听简报）`
    );
    assert.ok(
      playerSpokenCount >= minPlayerSpoken,
      `${sceneLabel} 主角开口对白拍数不足（实得 ${playerSpokenCount}，须 >= ${minPlayerSpoken}）`
    );
  }
  if (requireBranchChoice) {
    assert.ok(branchChoiceCount >= 1, `${sceneLabel} 须包含带真实态度差分的 branchPrompt 双项以上活人回应抉择`);
  }
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-114-01: 舒缓呼吸节拍 + 全游戏所有实景剧场统一活人对话门禁（序章 + 纪传 + 战后 + 入世 + 荒野）
  // =========================================================================
  assert.ok(PACE_PROFILES.natural.charMs >= 32, `natural 语速须舒缓 >= 32ms，当前=${PACE_PROFILES.natural.charMs}`);
  assert.ok(PACE_PROFILES.solemn.charMs >= 52, `solemn 语速须沉稳 >= 52ms，当前=${PACE_PROFILES.solemn.charMs}`);
  assert.ok(PACE_PROFILES.solemn.postDelayMs >= 500, `solemn 拍须具备 >= 500ms 呼吸留白，当前=${PACE_PROFILES.solemn.postDelayMs}`);
  assert.ok(PACE_PROFILES.brisk.charMs < PACE_PROFILES.natural.charMs, 'brisk 语速须快于 natural');
  assert.ok(PACE_PROFILES.solemn.charMs > PACE_PROFILES.natural.charMs, 'solemn 语速须慢于 natural');

  // 1) 序章 DIALOGUE_SCENES 完整慢热场景校验
  assert.ok(Array.isArray(DIALOGUE_SCENES.village_day1_chat) && DIALOGUE_SCENES.village_day1_chat.length >= 4, '须含第一日村口牛皋日常闲话');
  assert.ok(Array.isArray(DIALOGUE_SCENES.cottage_deliver_salt) && DIALOGUE_SCENES.cottage_deliver_salt.length >= 6, '须含第一日暮色提盐姜归家喝热汤安歇');
  assert.ok(Array.isArray(DIALOGUE_SCENES.zhoutong_spear_entrust) && DIALOGUE_SCENES.zhoutong_spear_entrust.length >= 6, '须含数日后二次赴草堂周同郑重赠枪托付');
  assert.ok(Array.isArray(DIALOGUE_SCENES.tattoo_night) && DIALOGUE_SCENES.tattoo_night.length >= 6, '子夜刺字前须有至少 6 拍柴扉徘徊与潜台词情感爬坡');
  assert.ok(
    DIALOGUE_SCENES.tattoo_night.some((b) => b.backdropOverride === 'tangyin_village'),
    'tattoo_night 须含柴扉外雪地徘徊镜头'
  );

  const usedProfiles = new Set();
  for (const [sceneKey, beats] of Object.entries(DIALOGUE_SCENES)) {
    for (const b of beats) {
      if (b.paceProfile) usedProfiles.add(b.paceProfile);
    }
    auditCutsceneBeats(`prologue:${sceneKey}`, beats, {
      minBeats: /revisit|visit|early|after_edict/.test(sceneKey) ? 1 : 2,
      checkHideSpeakerFlag: true
    });
  }
  assert.ok(usedProfiles.has('brisk') && usedProfiles.has('natural') && usedProfiles.has('solemn'), '必须覆盖 brisk / natural / solemn 三档以上变速');

  let cur = createDialogueCursor('cottage_deliver_salt');
  while (getCurrentBeat(cur).kind !== 'choice') {
    cur = advanceDialogueBeat(cur).cursor;
  }
  const sel = selectDialogueChoice(cur, 'warm_supper', '「娘宽心，往后柴米盐姜都不叫娘再操劳。」', '「喝完热汤便早些歇下罢。」');
  assert.equal(sel.beat.text, '「娘宽心，往后柴米盐姜都不叫娘再操劳。」');

  // 2) 全量入世 / 军令剧场（src/engine/induction_cutscenes.js）
  const inductionAuditList = [
    {
      label: 'induction:kaifeng_first_arrival',
      scene: buildInWorldInductionCutscene('kaifeng_first_arrival'),
      opts: { requirePingPong: true, minNpcSpoken: 2, minPlayerBeats: 2, minPlayerSpoken: 1 }
    },
    {
      label: 'induction:zongze_kaifeng_induction',
      scene: buildInWorldInductionCutscene('zongze_kaifeng_induction'),
      opts: { requirePingPong: true, minNpcSpoken: 3, minPlayerBeats: 2, minPlayerSpoken: 2, requireBranchChoice: true }
    },
    {
      label: 'induction:fengling_scout_encounter',
      scene: buildInWorldInductionCutscene('fengling_scout_encounter'),
      opts: { requirePingPong: true, minNpcSpoken: 2, minPlayerBeats: 2, minPlayerSpoken: 2 }
    },
    {
      label: 'induction:fengling_duel_aftermath_win',
      scene: buildInWorldInductionCutscene('fengling_duel_aftermath', { won: true }),
      opts: { requirePingPong: true, minNpcSpoken: 2, minPlayerBeats: 2, minPlayerSpoken: 2 }
    },
    {
      label: 'induction:fengling_duel_aftermath_loss',
      scene: buildInWorldInductionCutscene('fengling_duel_aftermath', { won: false }),
      opts: { requirePingPong: true, minNpcSpoken: 2, minPlayerBeats: 2, minPlayerSpoken: 2 }
    },
    {
      label: 'induction:zongze_debrief_cutscene',
      scene: buildInWorldInductionCutscene('zongze_debrief_cutscene', {
        pathSummary: '截查风陵渡金骑斥候',
        nextMissionTitle: '筹措汴京河防冬衣与守城粮秣'
      }),
      opts: { requirePingPong: true, minNpcSpoken: 2, minPlayerBeats: 2, minPlayerSpoken: 2 }
    },
    {
      label: 'induction:starter_career_opening',
      scene: buildInWorldInductionCutscene('starter_career_opening', { nodeName: '汴京', eraSeal: '靖康' }),
      opts: { requirePingPong: false }
    }
  ];
  for (const item of inductionAuditList) {
    auditCutsceneBeats(item.label, item.scene.beats, item.opts);
  }
  // 初入汴京严禁路人/旁白直接口播任务攻略路线
  const kfArrivalJoined = buildInWorldInductionCutscene('kaifeng_first_arrival').beats.map((b) => b.text || '').join('');
  assert.equal(
    kfArrivalJoined.includes('得先去城西防务校场投前军统制刘浩验枪入伍'),
    false,
    'kaifeng_first_arrival 严禁由旁白或无名路人口播直白任务攻略指令'
  );

  // 3) 全量声明式纪传弧与战后/劝降剧场（chronicle_story_arcs.js + story_arc_dispatcher.js）
  // 3a. 磁相道吉倩：开场 + 1v1 胜后收服 + 1v1 惜败放行 + 单骑入营劝降
  const jqGs1 = makeAuditGameState({ nodeId: 'xiangzhou', careerTier: 1 });
  const jqHook1 = dispatchStoryHook('road_midpoint', jqGs1, { fromId: 'xiangzhou', toId: 'kaifeng' });
  assert.equal(jqHook1.matched, true);
  auditCutsceneBeats('arc:yue_1126_cixiang_ji_qian', jqHook1.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 2,
    minPlayerSpoken: 1
  });

  const jqWinAfter = jqHook1.onChoice('subdue_by_spear').onDuelComplete({ winner: 'player' });
  assert.ok(jqWinAfter.aftermathSceneSpec, '吉倩 1v1 胜后必须有完整实景对话剧场');
  auditCutsceneBeats('aftermath:ji_qian_duel_aftermath_win', jqWinAfter.aftermathSceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 3,
    minPlayerBeats: 3,
    minPlayerSpoken: 3,
    requireBranchChoice: true
  });

  const jqGs2 = makeAuditGameState({ nodeId: 'xiangzhou', careerTier: 1 });
  const jqHook2 = dispatchStoryHook('road_midpoint', jqGs2, { fromId: 'xiangzhou', toId: 'kaifeng' });
  const jqLossAfter = jqHook2.onChoice('subdue_by_spear').onDuelComplete({ winner: 'opponent' });
  assert.ok(jqLossAfter.aftermathSceneSpec, '吉倩 1v1 惜败后必须有完整实景对话剧场');
  auditCutsceneBeats('aftermath:ji_qian_duel_aftermath_loss', jqLossAfter.aftermathSceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 2,
    minPlayerSpoken: 2
  });

  const jqGs3 = makeAuditGameState({ nodeId: 'xiangzhou', careerTier: 1 });
  const jqHook3 = dispatchStoryHook('road_midpoint', jqGs3, { fromId: 'xiangzhou', toId: 'kaifeng' });
  const jqPersuadeRes = jqHook3.onChoice('persuade_alone');
  assert.ok(
    jqPersuadeRes.aftermathSceneSpec && Array.isArray(jqPersuadeRes.aftermathSceneSpec.beats),
    '选择「单骑入营劝降」严禁仅飘 toast 跳过，必须演出真实的多轮入营劝降对手戏'
  );
  auditCutsceneBeats('aftermath:ji_qian_persuade_scene', jqPersuadeRes.aftermathSceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 3,
    minPlayerBeats: 3,
    minPlayerSpoken: 3,
    requireBranchChoice: true
  });

  // 3b. 刘浩校场验枪（有投名状 / 无投名状）
  for (const hasRoster of [true, false]) {
    const lhGs = makeAuditGameState({ nodeId: 'kaifeng', careerTier: 1 });
    if (hasRoster) lhGs.storyFlags.recommendations.push('ji_qian_roster');
    const lhHook = dispatchStoryHook('venue_threshold', lhGs, { nodeId: 'kaifeng', buildingId: 'barracks' });
    assert.equal(lhHook.matched, true);
    auditCutsceneBeats(`arc:yue_1126_liu_hao_enlist(roster=${hasRoster})`, lhHook.sceneSpec.beats, {
      requirePingPong: true,
      minNpcSpoken: 3,
      minPlayerBeats: 2,
      minPlayerSpoken: 2
    });
  }

  // 3c. 滑州河滩巡哨 + 战后受缚（胜/败）
  const hzGs = makeAuditGameState({ nodeId: 'kaifeng', careerTier: 2 });
  const hzHook = dispatchStoryHook('grassroots_duty', hzGs, { nodeId: 'kaifeng', dutyStage: 'first' });
  auditCutsceneBeats('arc:yue_1126_huazhou_patrol', hzHook.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 1,
    minPlayerBeats: 2,
    minPlayerSpoken: 1
  });
  for (const duelWon of [true, false]) {
    const hzAfterGs = makeAuditGameState({ nodeId: 'kaifeng', careerTier: 2 });
    const hzAfterHook = dispatchStoryHook('grassroots_duty', hzAfterGs, { nodeId: 'kaifeng', dutyStage: 'first' });
    const hzAfter = hzAfterHook.onChoice('defy_order_save_civilians').onDuelComplete({ winner: duelWon ? 'player' : 'opponent' });
    auditCutsceneBeats(`aftermath:huazhou_duel_aftermath(won=${duelWon})`, hzAfter.aftermathSceneSpec.beats, {
      requirePingPong: true,
      minNpcSpoken: 2,
      minPlayerBeats: 2,
      minPlayerSpoken: 2
    });
  }

  // 3d. 酸枣门夜防（分支 B 第二功）
  const wallGs = makeAuditGameState({ nodeId: 'kaifeng', careerTier: 2 });
  wallGs.storyFlags.grassrootsDuty.status = 'completed_obedient';
  wallGs.storyFlags.grassrootsDuty.branch = 'obey_order';
  const wallHook = dispatchStoryHook('grassroots_duty', wallGs, { nodeId: 'kaifeng', dutyStage: 'second' });
  auditCutsceneBeats('arc:yue_1126_kaifeng_wall_patrol', wallHook.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 1,
    minPlayerSpoken: 1
  });

  // 3e. 宗泽破格识拔（辕门犯法将刑 & 刘浩保举双分支，重点严查零 NPC 连续霸麦！）
  for (const isCourtMartial of [true, false]) {
    const zzGs = makeAuditGameState({ nodeId: 'kaifeng', careerTier: 2 });
    zzGs.storyFlags.pendingCourtMartial = isCourtMartial;
    zzGs.storyFlags.grassrootsDuty.readyForRecommendation = !isCourtMartial;
    zzGs.storyFlags.grassrootsDuty.nodeId = 'kaifeng';
    const zzHook = dispatchStoryHook('marshal_recognition', zzGs, { nodeId: 'kaifeng' });
    assert.equal(zzHook.matched, true);
    auditCutsceneBeats(`arc:yue_1126_zongze_recognition(martial=${isCourtMartial})`, zzHook.sceneSpec.beats, {
      requirePingPong: true,
      minNpcSpoken: 4,
      minPlayerBeats: 3,
      minPlayerSpoken: 3,
      requireBranchChoice: true
    });
  }

  // 3f. 通用自创/非岳飞白身晋身 3 幕
  const customHero = createCustomCharacter({
    name: '沈清秋',
    courtesy: '霜华',
    gender: 'F',
    originTrait: 'scholar_general',
    aspiration: 'northern_expedition',
    homeNodeId: 'linan'
  });
  const genGs = makeAuditGameState({ nodeId: 'linan', careerTier: 1, customHero });
  const genEnlist = dispatchStoryHook('venue_threshold', genGs, { nodeId: 'linan', buildingId: 'barracks' });
  auditCutsceneBeats('arc:generic_commoner_barracks_enlist', genEnlist.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 2,
    minPlayerSpoken: 2,
    requireBranchChoice: true
  });
  genEnlist.onChoice('enlist_confirm');

  const genDuty = dispatchStoryHook('grassroots_duty', genGs, { nodeId: 'linan', dutyStage: 'first' });
  auditCutsceneBeats('arc:generic_grassroots_patrol_duty', genDuty.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 1,
    minPlayerSpoken: 1
  });
  genDuty.onChoice('duty_bold');

  const genRecog = dispatchStoryHook('marshal_recognition', genGs, { nodeId: 'linan' });
  auditCutsceneBeats('arc:generic_marshal_recognition', genRecog.sceneSpec.beats, {
    requirePingPong: true,
    minNpcSpoken: 2,
    minPlayerBeats: 2,
    minPlayerSpoken: 2,
    requireBranchChoice: true
  });

  // 3g. 全 5 类荒野微建筑短剧
  const wildGs = makeAuditGameState({ nodeId: 'xiangzhou', careerTier: 2 });
  for (const site of WILDERNESS_MICRO_SITES) {
    const wHook = dispatchStoryHook('wilderness_encounter', wildGs, {
      encounter: { site },
      remainingDays: 2,
      toId: 'kaifeng'
    });
    auditCutsceneBeats(`wilderness:${site.id}`, wHook.sceneSpec.beats, {
      requirePingPong: true,
      minNpcSpoken: 1,
      minPlayerBeats: 1,
      minPlayerSpoken: 1
    });
  }

  pass(
    '全游戏实景剧场活人对话、防霸麦与反光速投诚门禁',
    `序章 ${Object.keys(DIALOGUE_SCENES).length} 幕 + 入世/纪传/战后/劝降/通用/荒野共 24 组剧场 100% 通过零 NPC 霸麦、零单选项伪抉择、零口语系统标签与多轮乒乓对手戏校验`,
    ['AC-114-01']
  );

  // =========================================================================
  // AC-114-02: 差分立绘、器物特写、五镜片头与入世剧场统一呼吸感打字机接线
  // =========================================================================
  for (const rel of [
    'assets/prologue/portrait_yue_fei_youth.jpg',
    'assets/prologue/portrait_yue_fei_youth_unarmed.jpg',
    'assets/prologue/portrait_yue_fei_youth_fierce.jpg',
    'assets/prologue/portrait_mother_yao_solemn.jpg',
    'assets/prologue/portrait_niu_gao_youth.jpg',
    'assets/prologue/portrait_niu_gao_youth_angry.jpg',
    'assets/prologue/prop_white_wax_spear.jpg',
    'assets/prologue/prop_copper_coin_pouch.jpg'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `实盘资产缺失: ${rel}`);
  }
  for (const b of [...INTRO_REEL_BEATS, ...TAIKOU_INTRO_REEL_BEATS]) {
    assert.ok(b.durationMs >= 3600, `片头 ${b.id} 停留时长须 >= 3600ms，当前=${b.durationMs}`);
  }

  const indViewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/taikou_induction_and_dossier_view.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(
    indViewSrc.includes('startBeatTypewriter') && indViewSrc.includes('finishActiveTypewriter') && indViewSrc.includes('clearBeatTypewriter'),
    'renderInWorldCutsceneStage 必须复用全游戏统一的呼吸感打字机 startBeatTypewriter / finishActiveTypewriter'
  );
  assert.ok(
    appSrc.includes('onAftermathChoice'),
    'lacquer_cabinet_app.js 必须透传战后/劝降实景剧场的 onAftermathChoice 玩家态度抉择回调'
  );

  pass(
    '差分立绘、器物特写、五镜片头与全剧场统一呼吸感打字机接线',
    '8 件立绘/器物实盘就位，序章与入世/驿路/战后剧场共享呼吸感打字机与点按补全机制',
    ['AC-114-02']
  );

  // =========================================================================
  // AC-114-03: 「慈母刺字」四步玩家亲手落针交互仪式（尽/忠/报/国）
  // =========================================================================
  assert.deepEqual(TATTOO_RITUAL_STEPS.map((s) => s.char), ['尽', '忠', '报', '国']);
  const p = createPrologueState();
  for (let i = 0; i < 4; i += 1) {
    const r = advanceTattooRitualStep(p);
    assert.equal(r.stepIndex, i + 1);
    assert.equal(r.completed, i === 3);
  }
  assert.equal(p.flags.tattooCompleted, true);
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/prologue_story_view.js'), 'utf8');
  assert.ok(viewSrc.includes('renderTattooRitualStage') && viewSrc.includes('data-tattoo-inscribe'), '必须实装四步交互刺字按钮');
  assert.equal(viewSrc.includes('--ink-delay: 1.15s'), false, '必须彻底移除 1.15s 自动弹字过场');
  pass(
    '「慈母刺字」四步亲手落针仪式闭环',
    '尽/忠/报/国四字逐拍确认落墨，由 8 拍柴扉徘徊与母子潜台词自然导入',
    ['AC-114-03']
  );

  // =========================================================================
  // AC-114-04: 样式表与动态变速渲染门禁
  // =========================================================================
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(cssSrc.includes('.tattoo-brush-char.ritual-char.is-inscribed'), '缺少刺字仪式逐字状态样式');
  assert.equal(cssSrc.includes('font-style: italic'), false, '严禁中文伪斜体');
  assert.ok(viewSrc.includes('cottage_deliver_salt') && viewSrc.includes('zhoutong_spear_entrust'), 'prologue_story_view 须挂载多日新场景舞台配置');
  pass(
    '场景对话与四步仪式样式门禁',
    '舒缓呼吸变速、全剧场活人对话护栏与无伪斜体底线全部就位',
    ['AC-114-04']
  );
}
