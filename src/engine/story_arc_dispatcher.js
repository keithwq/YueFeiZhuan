/**
 * SPEC-140: 声明式历史纪传与通用晋身钩子调度引擎（Zero-Hardcode Chronicle Dispatcher）
 * 统一承接卷一《靖康雪 · 初入辕门》七段大河剧 + 五大通用生命周期钩子 + 荒野实景短剧
 */
import { NODE_MAP, resolveNodeMapName } from '../data/corridor_15_nodes.js';
import {
  CHRONICLE_STORY_ARCS,
  STORY_SUPPORTING_CAST,
  WILDERNESS_DRAMA_TEMPLATES
} from '../data/chronicle_story_arcs.js';
import {
  assignSocialPosition,
  gainCultivation,
  roundSongGuan
} from './character_career_and_ledger.js';
import { revealIntel } from './intel_fog_and_dibao.js';
import { promoteCareerTier } from './prologue_and_progression.js';
import { createNamedRegiment } from './regiment_and_supplies.js';
import {
  commissionCaseAtNode,
  ensureStoryFlags
} from './settlement_life_engine.js';
import { advancePhase } from './world_clock_and_travel.js';
import {
  activateOutskirtsCamp,
  completeVolumeOneAndEnterVolumeTwo,
  ensureChronicleState,
  setVolumeOneStage
} from './chronicle_volume_engine.js';
import {
  assignRetinueAssistance,
  buildActiveRetinueFavorCards,
  recruitRetinueMember
} from './retinue_and_council_engine.js';
import { addTreasureToPouch, advanceCharacterRelation } from './pouch_and_affinity_engine.js';

function edgeMatchesPair(fromId, toId, pair) {
  if (!Array.isArray(pair) || pair.length !== 2) return true;
  return (fromId === pair[0] && toId === pair[1]) || (fromId === pair[1] && toId === pair[0]);
}

function matchesArcPredicate(arc, gameState, payload = {}) {
  const sf = ensureStoryFlags(gameState);
  if (arc.onceFlag && sf.completedArcs[arc.onceFlag]) return false;

  const pred = arc.matchPredicateDescriptor || {};
  const tier = Math.max(1, Number(gameState?.careerTier) || 1);
  const nodeId = payload.nodeId || gameState?.world?.playerLocation?.nodeId;
  const chron = gameState?.chronicle || null;

  if (pred.scenarioId && gameState?.scenarioId !== pred.scenarioId) return false;
  if (pred.playerId && gameState?.playerId !== pred.playerId) return false;
  if (pred.nodeId && nodeId !== pred.nodeId) return false;
  if (pred.buildingId && payload.buildingId !== pred.buildingId) return false;
  if (pred.edgePair && !edgeMatchesPair(payload.fromId, payload.toId, pred.edgePair)) return false;
  if (pred.maxCareerTier !== undefined && tier > pred.maxCareerTier) return false;
  if (pred.minCareerTier !== undefined && tier < pred.minCareerTier) return false;
  if (pred.careerTier !== undefined && tier !== pred.careerTier) return false;

  if (pred.requireTwinCasesIfChronicle && chron?.mode === 'yuefei_chronicle' && chron.volumeId === 'vol1_jingkang_snow') {
    if (!chron.twinCasesDone?.granary || !chron.twinCasesDone?.wallPatrol) {
      return false;
    }
  }

  if (pred.dutyStage || pred.dutyStageAny) {
    const requestedStage = payload.dutyStage || (sf.grassrootsDuty?.status === 'completed_obedient' ? 'second' : 'first');
    if (pred.dutyStage && requestedStage !== pred.dutyStage) return false;
    if (Array.isArray(pred.dutyStageAny) && !pred.dutyStageAny.includes(requestedStage)) return false;
  }
  if (pred.requireBranch && sf.grassrootsDuty?.branch !== pred.requireBranch && chron?.huazhouBranch !== pred.requireBranch) {
    return false;
  }

  if (pred.requireGranaryNotDone && chron?.twinCasesDone?.granary) {
    return false;
  }
  if (pred.requireWallPatrolNotDone && chron?.twinCasesDone?.wallPatrol) {
    return false;
  }
  if (pred.requireGranaryInspected) {
    if (!sf.granaryInvestigation?.inspectedGranary || chron?.twinCasesDone?.granary) {
      return false;
    }
  }
  if (pred.requireMinPurseGuan !== undefined) {
    const purseNow = Number(gameState?.ledger?.personalPurse) || 0;
    const ownedTavern = Boolean(gameState?.ownedProperties?.[`${nodeId}:pleasure_pavilion`]);
    if (tier < 3 && purseNow < pred.requireMinPurseGuan && !ownedTavern) {
      return false;
    }
  }

  if (pred.requireRecognitionTrigger) {
    const hasTrigger = Boolean(
      sf.pendingCourtMartial ||
      (sf.grassrootsDuty?.readyForRecommendation && (!sf.grassrootsDuty.nodeId || sf.grassrootsDuty.nodeId === nodeId))
    );
    if (!hasTrigger) return false;
  }

  return true;
}

/**
 * 检查卷一双底层苦差（城南粮仓霉米案 + 酸枣门风雪夜防）是否俱成：
 * 俱成后刘浩松口收编城外三百八十义勇批粮，晋升前军效用队将，解锁第 5 段滑州两难
 */
function checkAndFinalizeTwinCases(gameState) {
  const c = ensureChronicleState(gameState);
  if (!c || c.mode !== 'yuefei_chronicle' || c.volumeId !== 'vol1_jingkang_snow') return false;
  if (c.twinCasesDone?.granary && c.twinCasesDone?.wallPatrol && !c.outskirtsSettled) {
    c.outskirtsSettled = true;
    c.barracksMusterCountdown = 0;
    c.liuHaoRespect = Math.min(100, (c.liuHaoRespect || 20) + 18);
    c.jinPressure = Math.max(15, (c.jinPressure || 35) - 10);
    setVolumeOneStage(gameState, 'huazhou_dilemma');
    assignSocialPosition(gameState.roster, gameState.playerId, {
      type: 'court_commission',
      nodeId: 'kaifeng',
      postTitle: '前军统制刘浩帐下 · 效用队将（领二十哨骑）'
    });
    return true;
  }
  return false;
}

/**
 * 推进并结算 Tier 2 基层巡哨差遣状态流转
 */
export function executeGrassrootsPatrolDuty(gameState, options = {}) {
  const sf = ensureStoryFlags(gameState);
  const c = ensureChronicleState(gameState);
  const nodeId = options.nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const branch = options.branch || 'obey_order';
  const stage = options.stage || 'first';

  sf.grassrootsDuty.nodeId = nodeId;
  sf.grassrootsDuty.dutyId = options.dutyId || sf.grassrootsDuty.dutyId || 'grassroots_patrol';

  if (branch === 'defy_order') {
    const duelWon = options.duelWon !== false;
    sf.grassrootsDuty.status = 'completed_rebel';
    sf.grassrootsDuty.branch = 'defy_order';
    sf.grassrootsDuty.duelWon = duelWon;
    sf.grassrootsDuty.meritCount = Math.max(1, (sf.grassrootsDuty.meritCount || 0) + 1);
    sf.pendingCourtMartial = true;
    sf.completedArcs.yue_1126_huazhou_patrol = true;

    if (c && c.mode === 'yuefei_chronicle') {
      c.huazhouBranch = 'defy_order';
      c.duChongHostility = Math.min(100, (c.duChongHostility || 30) + 20);
      setVolumeOneStage(gameState, 'yamen_trial_array');
    }

    if (!options.skipRewards) {
      if (player) {
        gainCultivation(player, 'martial', duelWon ? 4 : 2, '滑州河滩挺枪救民血战金骑');
      }
      gameState.merit = (gameState.merit || 0) + (duelWon ? 90 : 50);
    }
    if (gameState.world) advancePhase(gameState.world, 1, gameState.intel);

    return {
      ok: true,
      branch: 'defy_order',
      duelWon,
      pendingCourtMartial: true,
      grassrootsMeritCount: sf.grassrootsDuty.meritCount,
      narrative: duelWon
        ? '你一枪挑落金军游奕百户救下百余河北妇孺！归城却遭杜充亲带军法虞候堵门拿下，押赴东京留守司辕门听候发落！'
        : '虽枪杆震裂险象环生，你仍死护百余妇孺逃入苇林！归城遭杜充亲带军法虞候绑缚押赴东京留守司辕门！'
    };
  }

  if (branch === 'obey_order' && stage === 'first') {
    sf.grassrootsDuty.status = 'completed_obedient';
    sf.grassrootsDuty.branch = 'obey_order';
    sf.grassrootsDuty.meritCount = Math.max(1, (sf.grassrootsDuty.meritCount || 0) + 1);
    sf.grassrootsDuty.readyForRecommendation = false;
    sf.pendingCourtMartial = false;
    sf.completedArcs.yue_1126_huazhou_patrol = true;

    if (c && c.mode === 'yuefei_chronicle') {
      c.huazhouBranch = 'obey_order';
      c.duChongHostility = Math.min(100, (c.duChongHostility || 30) + 12);
    }

    if (player) {
      gainCultivation(player, 'strategy', 4, '滑州河滩隐忍侦察详绘金骑虚实');
    }
    gameState.merit = (gameState.merit || 0) + 65;
    if (gameState.intel) {
      revealIntel(gameState.intel, 'fengling_ferry', 'huazhou_patrol_report', 12, {
        note: '滑州巡哨详绘黄河渡口金军游奕旗号与兵力'
      });
    }
    if (gameState.world) advancePhase(gameState.world, 1, gameState.intel);

    const isChronVol1 = c?.mode === 'yuefei_chronicle' && c.volumeId === 'vol1_jingkang_snow';
    return {
      ok: true,
      branch: 'obey_order',
      stage: 'first',
      grassrootsMeritCount: sf.grassrootsDuty.meritCount,
      readyForRecommendation: false,
      narrative: isChronVol1
        ? '你咬牙守令详绘金骑虚实归报，却遭杜充故意压功刁难！刘浩怒书密札，嘱你星夜赶赴风陵渡会合八字军王彦补取渡口铁证，方能压倒杜充举荐入帅堂！'
        : '你咬牙守令详绘渡口金骑番号并暗护老弱归城。刘浩嘉许令行禁止，记基层首功（1/2），嘱你再协巡京城夜防满两功即具状保举见宗留守！'
    };
  }

  sf.grassrootsDuty.status = 'patrol_done';
  sf.grassrootsDuty.meritCount = Math.max(2, (sf.grassrootsDuty.meritCount || 0) + 1);
  sf.grassrootsDuty.readyForRecommendation = true;
  if (options.arcId) sf.completedArcs[options.arcId] = true;

  if (player) {
    gainCultivation(player, options.skillKey || 'strategy', 3, '基层巡哨立功获统制保举');
  }
  gameState.merit = (gameState.merit || 0) + 70;
  if (gameState.world) advancePhase(gameState.world, 1, gameState.intel);

  return {
    ok: true,
    branch,
    stage: 'second',
    grassrootsMeritCount: sf.grassrootsDuty.meritCount,
    readyForRecommendation: true,
    narrative: '基层实功俱已坐实！保举功状已直呈主帅，速赴治所牙帐觐见本镇主帅！'
  };
}

function buildWildernessSceneSpec(template, { playerChar, remainingDays = 1, destName = '前路' }) {
  const daysNote = remainingDays > 0 ? `（距${destName}尚余约 ${remainingDays} 日程）` : '';
  const beats = [
    {
      id: `wd_${template.siteId}_1`,
      kind: 'narration',
      paceProfile: 'natural',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: `${template.narration}${daysNote}`
    },
    {
      id: `wd_${template.siteId}_2`,
      kind: 'dialogue',
      paceProfile: 'natural',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      speaker: template.actor.name,
      text: template.dialogue
    },
    {
      id: `wd_${template.siteId}_3`,
      kind: 'dialogue',
      paceProfile: 'natural',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      isSelf: true,
      hideSpeakerLabel: true,
      text: template.playerReply || '「乱世途穷，难得在此相逢，请细说端详。」'
    }
  ];
  if (template.npcRejoinder) {
    beats.push({
      id: `wd_${template.siteId}_4`,
      kind: 'dialogue',
      paceProfile: 'natural',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      speaker: template.actor.name,
      text: template.npcRejoinder
    });
  }
  beats.push({
    id: `wd_${template.siteId}_choice`,
    kind: 'choice',
    choicePromptText: '驿路萍水相逢，择一应对',
    focusSide: 'left',
    leftVisible: true,
    rightVisible: true,
    choices: template.choices.map((c) => ({
      id: c.id,
      intentTitle: c.intentTitle,
      subNote: c.subNote
    }))
  });
  return {
    id: `wilderness_${template.siteId}`,
    eraSeal: template.eraSeal,
    locationSub: template.locationSub,
    locationTitle: template.locationTitle,
    backdropSrc: template.backdropSrc,
    leftChar: playerChar,
    rightChar: template.actor,
    beats
  };
}

// =========================================================================
// 卷一各战后与转折实景承接剧场（100% SPEC-114 乒乓、无方括号、双项以上抉择）
// =========================================================================
const JI_QIAN_OATH_CHOICES = Object.freeze([
  {
    id: 'accept_as_comrades',
    seal: '同袍',
    tone: 'gold',
    intentTitle: '不收降书，只结生死同袍',
    subNote: '弟兄暂屯城外破窑，吉倩单骑随行入京',
    reply: '「什么降不降的——我不是官，你们也不是贼。只是东京门禁森严，三百八十人带兵刃进城必遭猜忌。请众弟兄先在城外破窑安营守候，吉大哥单骑随我揣名册进城，替大家把正经粮饷名分挣出来！」',
    followup: '「想得周全！俺们带刀硬闯城门只会被那帮官老爷当乱匪剿了！弟兄们听着——先随老二去汴京城外破窑扎营待命，俺吉倩单骑随岳兄弟进京探路！」'
  },
  {
    id: 'set_strict_discipline',
    seal: '军约',
    tone: 'cinnabar',
    intentTitle: '先立不扰民之约，轻骑探汴',
    subNote: '约法三章秋毫无犯，城外候命静待录籍',
    reply: '「要跟我进东京投军可以，先立一桩死约：众弟兄暂歇城外破窑，冻死不拆民房、饿死不抢一粒民粮。吉大哥随我单骑进城，我在军营立住脚跟便保你们全体入籍！」',
    followup: '「好个严明章法！俺们本就是庄稼汉出身，谁乐意抢自家乡亲？弟兄们，全按岳兄弟军约在城外破窑静候，俺单骑跟他进京闯这龙潭虎穴！」'
  }
]);

function buildJiQianWinAftermathScene(player) {
  return {
    id: 'ji_qian_duel_aftermath_win',
    eraSeal: '靖康',
    locationSub: '磁相古驿道 · 枯松险隘',
    locationTitle: '雪隘收枪 · 轻骑探汴之约',
    endCueLabel: '携吉倩续赴东京',
    backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.ji_qian,
    beats: [
      {
        id: 'jq_aw_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '白蜡木枪抖出一记回马挑花，当啷一声磕飞吉倩手中钢刀。刀身斜插进三步外的积雪，枪尖稳稳停在他咽喉前半寸，却未再递进半分。'
      },
      {
        id: 'jq_aw_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「……怎么不扎下来？胜王败寇，要杀便杀！只求壮士看在同是河北人的份上，别去相州官府报信拿俺这三百多号弟兄顶罪！」'
      },
      {
        id: 'jq_aw_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「我若真要拿你们去领赏，方才那一枪就不会改用枪背。我叫岳飞，相州汤阴人，离磁州不过百里——我手里的枪，只刺南下的金骑，不沾大宋自家弟兄的血。」'
      },
      {
        id: 'jq_aw_4',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「汤阴岳飞……你一个人背杆木枪往南走，莫非是去东京投军？哼，东京那帮坐轿子的大官早把河北丢给金人了！咱们这种没户籍、没靠山的草莽去了，人家肯收吗？」'
      },
      {
        id: 'jq_aw_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「朝中有人想逃，可东京还有死守城门不肯退半步的老帅。你们三百八十条好汉窝在这枯松雪隘里，开春金骑扫山又能活下几个？真要替磁州父老讨血债，就得拧成军阵杀回北岸！」'
      },
      {
        id: 'jq_aw_6',
        kind: 'narration',
        paceProfile: 'solemn',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '雪隘死寂了一瞬，唯有北风卷着枯松枝呼啸。坡上几名满脸霜痕的河北汉子咬紧牙关，缓缓垂下了竹枪。吉倩盯了你半晌，长叹一声从贴身棉袄里摸出一卷皱巴巴的粗布名册。'
      },
      {
        id: 'jq_aw_7',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「……你说得对。窝在山沟里当强盗，俺死后都没脸见磁州老坟里的爹娘。这里头记着三百八十个弟兄的真名实姓——岳兄弟，可眼下城防戒严，咱们这么多人总不能硬闯京城，你打算怎么带俺们走？」'
      },
      {
        id: 'jq_aw_choice',
        kind: 'choice',
        choicePromptText: '面对吉倩郑重托付，定下入京安置之策',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        branchPrompt: true,
        choices: JI_QIAN_OATH_CHOICES
      },
      {
        id: 'jq_aw_reply',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「众弟兄暂歇城外破窑，吉大哥单骑随我入京讨粮籍！」'
      },
      {
        id: 'jq_aw_followup',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        dynamicText: 'followup',
        text: '「痛快！俺单骑随你进京探路！」'
      },
      {
        id: 'jq_aw_end',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '三百八十名河朔健儿潜往汴京城外破窑隐蔽待命，吉倩自此单骑相随、成为你首位常驻营帐同袍。两人并辔迎雪，继续南赴东京。'
      }
    ]
  };
}

function buildJiQianLossAftermathScene(player) {
  return {
    id: 'ji_qian_duel_aftermath_loss',
    eraSeal: '靖康',
    locationSub: '磁相古驿道 · 枯松险隘',
    locationTitle: '血战不退 · 义士相托',
    endCueLabel: '策马续赴东京',
    backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.ji_qian,
    beats: [
      {
        id: 'jq_al_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '激战数合，白蜡木枪杆猛然迸出一道裂纹，你虎口渗血却仍死立雪隘当中寸步不退。吉倩手中钢刀停在半空，眉头紧锁。'
      },
      {
        id: 'jq_al_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「喂，你小子身上拢共没几吊铜钱，木枪都快劈裂了，怎么还死撑着不肯退半步？」'
      },
      {
        id: 'jq_al_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「这杆木枪是恩师临终所托，要我带去东京杀金人的。盘缠我可以分给饿肚子的乡亲，可枪和骨头，绝不能折在自家同胞手里。」'
      },
      {
        id: 'jq_al_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「……妈的，竟碰上这么条铁骨硬汉！行，俺吉倩今天服你这股宁折不弯的硬骨头！三百八十弟兄先往汴京城外破窑落脚，俺单骑跟你去瞧瞧，东京城里到底容不容得下真好汉！」'
      },
      {
        id: 'jq_al_5',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「吉大哥重义！既肯托付这卷名册，岳飞拼了性命也会在东京给众弟兄谋一条正经抗金的活路！」'
      },
      {
        id: 'jq_al_6',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '你用麻布缠紧木枪裂痕，与吉倩并辔南下东京，三百八十名河北健儿则分批悄然潜往汴京城外破窑待命。'
      }
    ]
  };
}

function buildJiQianPersuadeScene(player) {
  return {
    id: 'ji_qian_persuade_scene',
    eraSeal: '靖康',
    locationSub: '磁相古驿道 · 枯松险隘',
    locationTitle: '孤身入阵 · 轻骑探汴之约',
    endCueLabel: '携吉倩续赴东京',
    backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.ji_qian,
    beats: [
      {
        id: 'jq_ps_1',
        kind: 'narration',
        paceProfile: 'solemn',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '你将白蜡木枪倒插在官道雪堆里，空着双手径直迈进枯松林。三百余名汉子瞬间哗然合围，雪亮钢刀齐齐抵上你的胸口。'
      },
      {
        id: 'jq_ps_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「你小子是活腻了，还是拿俺吉倩当泥捏的？孤身一人扔了枪往刀口上撞，真以为俺不敢剁你？」'
      },
      {
        id: 'jq_ps_3',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「你要真想剁我，方才在道口早就放冷箭了。我瞧见你左臂棉袄上有火燎过的焦洞，身旁好几位弟兄也裹着旧血布——你们是从磁州北面杀出来的，对不对？」'
      },
      {
        id: 'jq_ps_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「……闭嘴！腊月初三夜里金骑破了磁州村堡，俺娘和妹子都在火里没了！官军跑得比兔子还快，俺带着三百八十个没家的光棍钻进山里，除了自己抢一口饭吃，还能指望谁？」'
      },
      {
        id: 'jq_ps_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「我叫岳飞，相州汤阴人，家就在磁州南边百里。吉大哥，抢过路百姓的干粮能解今日之饿，可能报磁州那夜的血海深仇吗？东京城里还有不肯逃的老帅在招兵死守——把三百八十把刀留给金骑，别留给自家同胞！」'
      },
      {
        id: 'jq_ps_6',
        kind: 'narration',
        paceProfile: 'solemn',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '林间鸦雀无声，几名年轻汉子眼眶通红，默默垂下了刀尖。吉倩握刀的指节发白，许久才重重吐出一口白气，归刀入鞘，从怀里捧出一卷粗布名册。'
      },
      {
        id: 'jq_ps_7',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        text: '「……活了三十来年，头一回叫个白衣后生说得哑口无言。这卷粗布册子里记着三百八十个弟兄的姓名籍贯——可京城戒严，咱们这么多人带着刀枪总不好硬闯，你打算怎么安置？」'
      },
      {
        id: 'jq_ps_choice',
        kind: 'choice',
        choicePromptText: '既已叩开吉倩心门，定下入京安置之策',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        branchPrompt: true,
        choices: JI_QIAN_OATH_CHOICES
      },
      {
        id: 'jq_ps_reply',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「众弟兄暂歇城外破窑，吉大哥单骑随我入京讨粮籍！」'
      },
      {
        id: 'jq_ps_followup',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '吉倩',
        dynamicText: 'followup',
        text: '「痛快！俺单骑随你进京探路！」'
      },
      {
        id: 'jq_ps_end',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '你拔起雪中木枪，收妥名册，与轻骑随行的吉倩并辔南赴东京，三百八十弟兄暂屯城外破窑候信。'
      }
    ]
  };
}

function buildLiuHaoDrillmasterAftermathScene(player, won, hasRoster) {
  return {
    id: 'liu_hao_drillmaster_aftermath',
    eraSeal: '靖康',
    locationSub: '东京城西军营 · 招军校场',
    locationTitle: won ? '枪折老教头 · 补末等什长' : '硬撼不退 · 勉补末等什长',
    endCueLabel: '收木牌入营',
    backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.liu_hao,
    beats: [
      {
        id: 'lha_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: won
          ? '最后一合枪尖倒转挑落老教头红缨铁枪，满场新募壮丁哗然喝彩！老教头涨红了老脸退下校台，刘浩眼中终于掠过一丝讶色。'
          : '虽被老教头老辣套路震得虎口发麻，你硬咬牙接下数记重枪寸步未退。校场四周老卒纷纷点头，刘浩微哼一声止住比试。'
      },
      {
        id: 'lha_2',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '刘浩',
        text: won
          ? '「好一杆实打实的周同枪法！难怪敢接老教头的招。行，这副身手装不了假——来人，发给他一块前军效用什长的木牌，领十余名杂役哨卒！」'
          : '「下盘还算扎得死，虽未胜过老教头，倒比城里那帮花架子强出百倍。先赏你一块末等效用什长的木牌，去领十余名杂役哨卒！」'
      },
      {
        id: 'lha_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: hasRoster
          ? '「谢统制收录！只是城外破窑里还候着三百八十名河北义勇，天寒缺粮，恳请统制早日准予编籍发饷！」'
          : '「谢统制收录！末将既领了什长木牌，敢问眼下营中哪桩差事最紧，岳飞即刻去办！」'
      },
      {
        id: 'lha_4',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '刘浩',
        text: '「急什么？杜副留守正盯着前军花名册呢！想替城外那帮人讨正经粮饷，你先老老实实替我办妥两桩底层实差——头一桩去城南粮仓领回前军冬粮，第二桩三更去酸枣门夜巡防细作！十二日内办妥点卯，本统制再替你议那三百八十人的军籍！」'
      },
      {
        id: 'lha_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「末将明白！城南粮仓与酸枣门夜防两桩差遣，岳飞定办得妥妥当当，绝不叫统制为难！」'
      }
    ]
  };
}

function buildGranaryDebateAftermathScene(player, won) {
  return {
    id: 'granary_debate_aftermath',
    eraSeal: '靖康',
    locationSub: '汴京城南 · 官办军粮仓',
    locationTitle: won ? '核账拆穿 · 迫开新仓' : '封门据争 · 夺回半仓新米',
    endCueLabel: '押粮归营',
    backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.granary_clerk,
    beats: [
      {
        id: 'gda_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: won
          ? '你逐页核对转运司朱印米簿，句句直戳虚报损耗要害，围观押粮老卒一片哗然！王仓吏冷汗涔涔，眼见遮掩不住只得颤巍巍掏出新仓铜钥。'
          : '王仓吏搬出杜充官威百般狡辩，牛皋却顺手抢过一册夹带私账的旧簿高声宣读，逼得仓吏心虚让步，勉强开了半座新米仓补足前营口粮。'
      },
      {
        id: 'gda_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '王仓吏',
        text: won
          ? '「够了够了！算你岳什长嘴利眼毒……这批今秋新漕粳米全数照额拨你拉走！可你记住，今天驳的不是我的面子，是杜副留守的颜面！」'
          : '「哼，仗着牛皋那莽夫耍横算什么本事！这半仓新米先给你拉回前营交差——今日这笔账，本主簿定一字不差回禀杜大人！」'
      },
      {
        id: 'gda_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「朝廷拨下的救命军粮，一粒也不许拿霉谷充数。杜副留守若要问罪，岳飞在城西军营候着便是！」'
      },
      {
        id: 'gda_4',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.ji_qian,
        speaker: '吉倩',
        text: '「痛快！岳大哥真把足额新米给抠出来了！俺这就挑两车粗米趁夜送去城外破窑，弟兄们这回再不会挨饿了！」'
      },
      {
        id: 'gda_5',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.ji_qian,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「快去快回，路上避开杜充耳目。城南粮仓这桩差事既已办妥，咱们还须抓紧去办酸枣门夜防！」'
      }
    ]
  };
}

function buildGranaryFanlouScene(player, liShishi) {
  return {
    id: 'granary_fanlou_leverage_scene',
    eraSeal: '樊楼',
    locationSub: '汴京樊楼 · 二阁丝竹屏风后',
    locationTitle: '樊楼暗访 · 屏风窃实证',
    endCueLabel: '携铁证归营',
    backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
    leftChar: player,
    rightChar: liShishi,
    beats: [
      {
        id: 'gfl_1',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '暮色压低樊楼画檐，管弦暖香间暗流涌动。你经由熟识行商引见，在后阁屏风旁见到了散财济助河北义军的樊楼头牌李师师。'
      },
      {
        id: 'gfl_2',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '李师师',
        text: '「听闻岳什长是为城外三百八十位河北弟兄救急粮而来？巧了——隔着这扇山水屏风，杜副留守的粮仓心腹正醉醺醺跟粮商对账倒卖新漕官米呢。」'
      },
      {
        id: 'gfl_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「果真如此！难怪城南官仓里全是发黑霉谷，原来新米全被他们偷偷倒卖进了私号。姑娘大义，不知这屏风后的私账单据可否设法拿到手？」'
      },
      {
        id: 'gfl_4',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '李师师',
        text: '「方才小丫鬟斟酒时，已替将军把那张盖着王仓吏私印的倒粮回执抄录并换出原票了。外头我还备了二十车私米送往城外窑口——只是这张把柄，将军打算何时亮剑？」'
      },
      {
        id: 'gfl_choice',
        kind: 'choice',
        choicePromptText: '既得杜充亲信倒粮铁证，择一处置之策',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        branchPrompt: true,
        choices: [
          {
            id: 'keep_evidence_for_council',
            intentTitle: '秘藏铁证，留待大帐一击',
            subNote: '以抄本逼交新米，原票留作他日对峙筹码',
            reply: '「今日拿抄件便足以吓破王仓吏的胆、逼他吐出前军新米；这张原票铁证我贴身收好，留到日后正堂直指杜充！」',
            followup: '「将军果然沉得住气！师师敬你一杯清茶，盼将军早日直登东京帅堂、肃清这满城蠹虫！」'
          },
          {
            id: 'threaten_clerk_now',
            intentTitle: '即刻携铁证回仓拍案逼粮',
            subNote: '当场震慑王仓吏交出双倍新米救急',
            reply: '「我这就携铁证杀回城南粮仓拍案问罪，叫那帮贪官知道前军小校也不是任人揉捏的软柿子！」',
            followup: '「好一副凌云锐气！只是杜充势大，将军千万护好自身，往后若有京师暗风，樊楼随时替将军留一盏灯。」'
          }
        ]
      },
      {
        id: 'gfl_reply',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「这张铁证我贴身收好，绝不辜负姑娘大义！」'
      },
      {
        id: 'gfl_follow',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '李师师',
        dynamicText: 'followup',
        text: '「盼将军早日直登东京帅堂！」'
      }
    ]
  };
}

function buildZhangXianSparAftermathScene(player, zhangXian, won) {
  return {
    id: 'zhang_xian_spar_aftermath',
    eraSeal: '校场',
    locationSub: '东京城西校场 · 枪影相惜',
    locationTitle: won ? '枪法折服张宪 · 匀粮结交' : '惺惺相惜 · 张宪义助余粮',
    endCueLabel: '并肩回营',
    backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
    leftChar: player,
    rightChar: zhangXian,
    beats: [
      {
        id: 'zxs_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: won
          ? '双枪交错迸出几点寒星，你顺势一记虚晃收杆，枪尾稳稳点住张宪护心甲寸前。张宪怔了一瞬，随即收枪朗声大笑。'
          : '数十合枪来枪往旗鼓相当，虽差半招未夺先机，你收放自如的枪意已令素来眼高于顶的张宪肃然拱手。'
      },
      {
        id: 'zxs_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '张宪',
        text: won
          ? '「好精妙的枪路！张宪在京营操练多年，头一回见人把刚柔三势使得如此浑然天成——岳兄这般本事，竟屈居一个末等什长？」'
          : '「好沉稳的枪架！若非你连日为军粮奔波倦乏，今日胜负尚未可知。杜充那帮仓吏欺人太甚，连你这等真将材也敢拿霉米敷衍！」'
      },
      {
        id: 'zxs_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「张兄过誉了。我自身受些冷眼无妨，唯独城外三百八十名河北义勇缺粮断炊，不得不想法子先替他们换一批干净糙米。」'
      },
      {
        id: 'zxs_4',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '张宪',
        text: '「这事包在宪身上！我所管那队正好余下十车冬储新粮，先匀给你押回前营并接济城外弟兄。岳兄，他日若真能在宗留守帐下自立营头，可别忘了招呼张宪一声！」'
      },
      {
        id: 'zxs_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「雪中送炭之谊，岳飞铭记肺腑！他日若有独当一面之机，定邀子刚同掌中军、共赴河朔！」'
      }
    ]
  };
}

function buildWallPatrolAftermathScene(player, bothTwinDone, hasComrades) {
  return {
    id: 'wall_patrol_aftermath',
    eraSeal: '靖康',
    locationSub: bothTwinDone ? '东京城西大营 · 复命批粮' : '东京外城 · 酸枣门角楼',
    locationTitle: bothTwinDone ? '双差俱毕 · 义勇编籍批粮' : '活捉金探 · 缴滑州密信',
    endCueLabel: bothTwinDone ? '领队将腰牌' : '押犯归营',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.liu_hao,
    beats: [
      {
        id: 'wpa_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: hasComrades
          ? '哨声刚落，吉倩自北城暗巷横刀封路、牛皋掀翻酒肆桌案堵死后门，你纵身点翻赤灯，将两名伪装货郎的金军夜探生擒活捉，自衣襟夹层搜出一封漆封滑州渡冰密信！'
          : '你率哨卒借雪雾无声合围，飞枪挑落赤灯生擒两名伪装货郎的金军夜探，自其贴身衣襟搜出一封滑州渡冰密信！'
      },
      {
        id: 'wpa_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '刘浩',
        text: bothTwinDone
          ? '「好家伙！先破城南粮仓霉米之弊，今夜又在酸枣门抓了金军活口、缴出滑州渡冰密信——你这相州后生倒真不是嘴上功夫！」'
          : '「干得漂亮！这封滑州渡冰密信关乎北岸安危，先替你记下首功！等你把城南粮仓那桩差事一并办妥，本统制自有重赏！」'
      },
      {
        id: 'wpa_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: bothTwinDone
          ? '「两桩实差岳飞俱已如期办妥！恳请统制兑现前约，准城外破窑三百八十名河北义勇编入前军、补发冬粮！」'
          : '「谢统制嘉许！末将这就把城南粮仓之事也办得水落石出，绝不误点卯期限！」'
      },
      {
        id: 'wpa_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '刘浩',
        text: bothTwinDone
          ? '「男子汉一言既出！我这就签印把吉倩那三百八十条好汉编入前军外哨、照额发粮，再拔你为前军效用队将领二十哨骑！只是刚得密报——杜副留守逼我立严令，你休整片刻便去滑州枯苇滩瞭望金骑，切记只许看、不许擅战！」'
          : '「去罢！杜充那帮人眼睛毒得很，城南粮仓千万别落了把柄！」'
      },
      {
        id: 'wpa_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: bothTwinDone
          ? '「三百八十弟兄终于有了安身报国之所！谢统制！末将整顿兵马后即赴滑州津渡巡哨！」'
          : '「末将省得，这就前去处置！」'
      }
    ]
  };
}

function buildHuazhouAftermathScene(player, won) {
  return {
    id: 'huazhou_duel_aftermath',
    eraSeal: '靖康',
    locationSub: '滑州河滩 ➔ 东京留守司辕门',
    locationTitle: '救民违死令 · 杜充亲拿赴辕门',
    endCueLabel: '昂首赴辕门',
    backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    leftChar: player,
    rightChar: STORY_SUPPORTING_CAST.du_chong,
    beats: [
      {
        id: 'hz_after_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: won
          ? '一枪挑落金军百户，溃逃游骑惊散北去。百余名南渡河北妇孺哭拜于冰滩，趁隙互相搀扶着逃入南岸苇林生还。'
          : '血战虽艰、虎口渗血，你仍横枪死死拦住游骑马头，硬生生替百余名南渡妇孺挣出了逃入苇林的生路。'
      },
      {
        id: 'hz_after_2',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '还不等归营包扎伤口，汴京西门外已列满军法司黑旗虞候。紫袍副留守杜充按剑立于马前，嘴角挂着一丝等了许久的冷笑。'
      },
      {
        id: 'hz_after_3',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.du_chong,
        speaker: '杜充',
        text: '「哈哈，岳飞！本官早料到你这河北莽夫管不住手里那杆枪——前军三令五申滑州不许擅战，你竟敢公然违令坏朝廷议和大局！来人，卸他兵刃锁上重枷，押赴留守司辕门即刻问斩！」'
      },
      {
        id: 'hz_after_4',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.ji_qian,
        text: '身后牛皋怒吼着拔出双锏、吉倩也按住刀柄便要拼命，你猛地横臂将两位同袍死死拦在身后，声如洪钟喝止众人。'
      },
      {
        id: 'hz_after_5',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.du_chong,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「伯远、吉大哥退后！绝不可替我反了营伍连累三百八十弟兄！杜大人，枪我可以卸，手我也可以让你绑——只要冰滩上那百余名大宋妇孺都活下来了，我岳飞这一颗头，拿去便是！」'
      },
      {
        id: 'hz_after_6',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.du_chong,
        speaker: '杜充',
        text: '「好个死到临头还嘴硬的狂徒！押往留守司辕门——老夫倒要瞧瞧，这回还有谁保得住你的项上人头！」'
      },
      {
        id: 'hz_after_7',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: STORY_SUPPORTING_CAST.du_chong,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「带路罢！公道自在人心，我随你去辕门见宗留守！」'
      }
    ]
  };
}

function buildFenglingBranchBAftermathScene(player, wangYan, won) {
  return {
    id: 'fengling_branch_b_aftermath',
    eraSeal: '靖康',
    locationSub: '黄河风陵渡 · 冰岸前哨',
    locationTitle: won ? '生擒敌酋 · 王彦亲署保书' : '血战夺簿 · 王彦亲署保书',
    endCueLabel: '携保书星夜返汴',
    backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    leftChar: player,
    rightChar: wangYan,
    beats: [
      {
        id: 'flba_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: won
          ? '数合之间你一枪挑落白马金酋，八字军伏兵一拥而上，自敌酋箭囊里搜出完颜主力渡冰兵簿！'
          : '险象环生之际王彦亲率八字军两翼合围击退金骑，与你联手自冰滩夺下半卷漆封渡口兵簿！'
      },
      {
        id: 'flba_2',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '王彦',
        text: '「哈哈，果然名不虚传！杜充那厮敢在后方压你的滑州军功，我看他这回怎么压得住完颜渡冰兵簿和老夫这封亲笔保书！」'
      },
      {
        id: 'flba_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「多谢王统制仗义执言！此地冰面渐厚，金军大队随时可能强渡，王统制切记保重！」'
      },
      {
        id: 'flba_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '王彦',
        text: '「放心，风陵渡有俺八字军用命顶着！你快携兵簿与保书星夜回汴京交与刘浩，直入留守司大堂面见宗老帅！」'
      },
      {
        id: 'flba_5',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「末将遵命！他日东京大帐再会！」'
      }
    ]
  };
}

function resolveArcOutcome(arcId, choiceId, examChoiceId, gameState, payload = {}) {
  const sf = ensureStoryFlags(gameState);
  const c = ensureChronicleState(gameState);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const nodeId = payload.nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';

  // ---- 1. 磁相驿道收服吉倩（弟兄暂屯城外破窑，吉倩轻骑入汴常驻营帐） ----
  if (arcId === 'yue_1126_cixiang_ji_qian') {
    const enrollJiQianOutskirts = () => {
      if (!sf.recommendations.includes('ji_qian_roster')) {
        sf.recommendations.push('ji_qian_roster');
      }
      gameState.heirlooms = gameState.heirlooms || [];
      if (!gameState.heirlooms.includes('【河朔三百八十义勇投名状】')) {
        gameState.heirlooms.push('【河朔三百八十义勇投名状】');
      }
      addTreasureToPouch(gameState, 'ji_qian_roster_scroll', { qty: 1, source: '磁相古道吉倩托付', markUnseen: true });
      recruitRetinueMember(gameState, 'ji_qian', { stage: 'road_ji_qian', initialLoyalty: 82 });
      activateOutskirtsCamp(gameState, 12);
      setVolumeOneStage(gameState, 'kaifeng_gate_snub');
    };

    if (choiceId === 'subdue_by_spear') {
      return {
        launchDuel: {
          presetId: 'ji_qian_cixiang',
          title: '磁相古道 · 挺枪折服吉倩',
          storyAftermathCue: '收枪听吉倩分说',
          fieldId: 'zhoutong_snow_yard',
          fieldOverride: {
            name: '磁相古道 · 枯松雪隘',
            backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
            description: '磁相古道朔风卷雪，以攻守虚三势单骑挑落吉倩钢刀。'
          },
          spoilsContext: {
            lootItemId: 'heshuo_steel_blade',
            meritGain: 45,
            purseGuanGain: 0.16,
            skillKey: 'martial',
            skillGain: 4
          },
          opponent: {
            id: STORY_SUPPORTING_CAST.ji_qian.id,
            name: STORY_SUPPORTING_CAST.ji_qian.name,
            portraitId: STORY_SUPPORTING_CAST.ji_qian.portraitId,
            stat: 70
          },
          opponentMaxResolve: 68
        },
        onDuelComplete: (duelResult = {}) => {
          const won = duelResult.winner === 'player';
          sf.completedArcs.yue_1126_cixiang_ji_qian = true;
          enrollJiQianOutskirts();
          if (won) {
            if (!duelResult.spoilsSettled) {
              if (player) gainCultivation(player, 'martial', 4, '磁相古道一枪折服群盗吉倩');
              gameState.merit = (gameState.merit || 0) + 45;
            }
            return {
              ok: true,
              won: true,
              resumeTravel: true,
              aftermathSceneSpec: buildJiQianWinAftermathScene(player),
              onAftermathChoice: (afterChoiceId) => {
                if (afterChoiceId === 'set_strict_discipline') {
                  if (player) gainCultivation(player, 'governance', 2, '磁相道约法三章整编河朔义勇');
                  return {
                    toast: '三百八十弟兄暂屯城外破窑候粮，吉倩轻骑入帐随你南赴汴京（武艺 +4 · 政事 +2）！'
                  };
                }
                if (player) gainCultivation(player, 'rhetoric', 2, '磁相道以同袍之义结交吉倩众部');
                return {
                  toast: '三百八十弟兄暂屯城外破窑候粮，吉倩轻骑入帐随你南赴汴京（武艺 +4 · 辩才 +2）！'
                };
              },
              toast: '雪隘收枪结义吉倩！三百八十弟兄暂屯汴京城外破窑，吉倩单骑随你赴京探路！'
            };
          }
          if (player) gainCultivation(player, 'martial', 2, '磁相古道血战吉倩不退');
          return {
            ok: true,
            won: false,
            resumeTravel: true,
            aftermathSceneSpec: buildJiQianLossAftermathScene(player),
            toast: '寸步不退的硬骨头令吉倩折服相随！三百八十弟兄暂屯城外破窑，二人并辔南赴东京！'
          };
        }
      };
    }

    sf.completedArcs.yue_1126_cixiang_ji_qian = true;
    if (choiceId === 'persuade_alone') {
      enrollJiQianOutskirts();
      if (player) {
        gainCultivation(player, 'rhetoric', 4, '单骑入营晓以家国大义收服吉倩');
        gainCultivation(player, 'strategy', 2, '磁相道整编河朔义勇');
      }
      gameState.merit = (gameState.merit || 0) + 40;
      return {
        ok: true,
        resumeTravel: true,
        aftermathSceneSpec: buildJiQianPersuadeScene(player),
        onAftermathChoice: (afterChoiceId) => {
          if (afterChoiceId === 'set_strict_discipline') {
            if (player) gainCultivation(player, 'governance', 2, '磁相道约法三章整编河朔义勇');
            return {
              toast: '孤身入营立约，三百八十弟兄暂屯城外破窑，吉倩单骑随你续赴东京！'
            };
          }
          return {
            toast: '以河朔血仇感召吉倩！三百八十弟兄暂屯城外破窑，吉倩单骑随你入京探路！'
          };
        },
        toast: '孤身弃械感召吉倩！三百八十弟兄暂屯城外破窑，吉倩轻骑随行续赴东京！'
      };
    }

    // leave_coin_pass
    if (gameState?.ledger) {
      const share = Math.min(0.03, gameState.ledger.personalPurse || 0);
      gameState.ledger.personalPurse = roundSongGuan((gameState.ledger.personalPurse || 0) - share);
    }
    if (player) gainCultivation(player, 'governance', 2, '磁相道济困流亡乡勇');
    setVolumeOneStage(gameState, 'kaifeng_gate_snub');
    return {
      ok: true,
      resumeTravel: true,
      toast: '留些许铜钱干粮济困河朔流亡壮士，吉倩抱拳让路，你单骑南下续赴东京。'
    };
  }

  // ---- 2. 1126 初抵东京街市见闻 + 留守司杜充门官冷眼羞辱 ----
  if (arcId === 'yue_1126_kaifeng_arrival') {
    sf.completedArcs.kaifeng_first_arrival = true;
    sf.seenArrivalNodes.kaifeng = true;
    gameState.seenKaifengArrival = true;
    setVolumeOneStage(gameState, 'kaifeng_gate_snub');
    return {
      ok: true,
      nextStage: 'settlement',
      toast: '初抵危城汴京！可赴「治所牙帐」叩留守司辕门，或径往城西「防务校场」寻刘浩验枪。'
    };
  }

  if (arcId === 'yue_1126_duchong_gate_snub') {
    sf.completedArcs.yue_1126_duchong_gate_snub = true;
    if (c) {
      c.duChongHostility = Math.min(100, (c.duChongHostility || 12) + (choiceId === 'rebuke_duchong_calmly' ? 18 : 12));
    }
    if (choiceId === 'rebuke_duchong_calmly' && player) {
      gainCultivation(player, 'rhetoric', 2, '东京留守司阶前直面杜充不卑不亢');
    }
    setVolumeOneStage(gameState, 'barracks_enlist_niugao');
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: null,
      toast: '在留守司阶前遭杜充与门官冷眼弹回街市！请径往城西「防务校场」寻前军统制刘浩验枪投军！'
    };
  }

  // ---- 3. 1126 城西校场投刘浩（必实打 1v1 老教头点验，仅补末等什长）+ 牛皋千里重逢 ----
  if (arcId === 'yue_1126_liu_hao_enlist') {
    const hasRoster = sf.recommendations.includes('ji_qian_roster');
    if (choiceId === 'draw_bow_then_duel' && player) {
      gainCultivation(player, 'martial', 1, '校场挽三百斤硬弓三箭穿红心');
    }
    return {
      launchDuel: {
        presetId: 'liu_hao_drillmaster_test',
        title: '城西校场 · 实枪点验老教头',
        storyAftermathCue: '收枪听刘浩发落',
        fieldId: 'zhoutong_snow_yard',
        fieldOverride: {
          name: '东京城西大营 · 招军校场',
          backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
          description: '城西校场霜雪泥泞，以攻守虚三势实枪折服傲慢老教头！'
        },
        spoilsContext: {
          lootItemId: 'drill_spear_manual',
          meritGain: 40,
          purseGuanGain: 0.15,
          skillKey: 'martial',
          skillGain: 3
        },
        opponent: {
          id: STORY_SUPPORTING_CAST.old_drillmaster.id,
          name: STORY_SUPPORTING_CAST.old_drillmaster.name,
          portraitId: STORY_SUPPORTING_CAST.old_drillmaster.portraitId,
          stat: choiceId === 'draw_bow_then_duel' ? 62 : 66
        },
        opponentMaxResolve: choiceId === 'draw_bow_then_duel' ? 56 : 62
      },
      onDuelComplete: (duelResult = {}) => {
        const won = duelResult.winner === 'player';
        sf.completedArcs.yue_1126_liu_hao_enlist = true;
        sf.enlistedNodeId = 'kaifeng';
        promoteCareerTier(gameState, 2, '东京城西校场实枪点验补末等效用什长');
        assignSocialPosition(gameState.roster, gameState.playerId, {
          type: 'court_commission',
          nodeId: 'kaifeng',
          postTitle: '前军统制刘浩帐下 · 效用什长'
        });
        if (gameState.ledger) {
          gameState.ledger.publicTreasury = 0; // 末等什长严禁空降 600 贯公库
        }
        gameState.regiments = []; // 末等什长尚无正规建制大营
        if (!duelResult.spoilsSettled) {
          gameState.merit = (gameState.merit || 0) + (won ? 40 : 20);
          if (player) gainCultivation(player, 'martial', won ? 3 : 1, '城西校场与老教头实枪点验');
        }
        if (c) {
          c.barracksMusterCountdown = 12;
          c.liuHaoRespect = Math.min(100, (c.liuHaoRespect || 10) + (won ? 18 : 10));
          setVolumeOneStage(gameState, 'grassroots_twin_cases');
        }
        sf.grassrootsDuty = {
          status: 'assigned',
          nodeId: 'kaifeng',
          dutyId: 'vol1_twin_cases',
          meritCount: 0,
          branch: null,
          readyForRecommendation: false
        };
        return {
          ok: true,
          won,
          aftermathSceneSpec: buildLiuHaoDrillmasterAftermathScene(player, won, hasRoster),
          toast: '通过校场实枪点验，仅补末等「前军效用什长」（二阶）！坊市酒摊似有故人喧声，亦可领办城南粮仓与酸枣门双差！'
        };
      }
    };
  }

  if (arcId === 'yue_1126_niugao_reunion') {
    sf.completedArcs.yue_1126_niugao_reunion = true;
    recruitRetinueMember(gameState, 'niu_gao', {
      stage: 'barracks_enlist_niugao',
      initialLoyalty: choiceId === 'introduce_ji_qian_camp' ? 95 : 92
    });
    if (gameState.roster?.characters?.niu_gao) {
      advanceCharacterRelation(gameState, 'niu_gao', 18, { reason: '千里寻兄重逢入帐' });
    }
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'market_ward',
      toast: '汤阴发小牛皋于坊市酒摊重逢，已正式常驻随行营帐！'
    };
  }

  // ---- 4a. 底层差遣一：《城南粮仓霉米案》（SPEC-145 四筑联动三解太阁闭环） ----
  const finishGranaryCase = (pathKey, extraToast) => {
    sf.completedArcs.yue_1126_granary_mold_case = true;
    if (c) {
      c.twinCasesDone.granary = true;
      c.granaryResolutionPath = pathKey;
      if (c.outskirtsActive && !c.outskirtsSettled) {
        c.outskirtsRationDays = Math.min(20, (c.outskirtsRationDays || 6) + 8);
      }
    }
    const settledNow = checkAndFinalizeTwinCases(gameState);
    return {
      settledNow,
      toast: settledNow
        ? `${extraToast} 双底层苦差俱已办妥！刘浩松口将城外三百八十义勇编籍批粮，拔你为前军效用队将！`
        : extraToast
    };
  };

  if (arcId === 'yue_1126_granary_mold_case') {
    const hasMarketSeal = Boolean(sf.granaryInvestigation?.marketSealFound);
    if (!hasMarketSeal || choiceId === 'granary_seek_market_proof' || choiceId === 'granary_seek_other_way') {
      sf.granaryInvestigation = { ...(sf.granaryInvestigation || {}), inspectedGranary: true };
      return {
        ok: true,
        inspectedOnly: true,
        nextStage: 'settlement',
        openBuildingId: null,
        toast: '王仓吏仗无实据拒不开廒！可赴复合坊市米行查赃、筹足二贯登樊楼二楼查原票，或返校场寻同袍借粮救急！'
      };
    }
    if (choiceId === 'granary_hold_back') {
      return {
        ok: true,
        nextStage: 'settlement',
        openBuildingId: 'capital_granary',
        toast: '已暂收刮印封条，随时可于官仓当堂拍证质辩王仓吏。'
      };
    }
    return {
      launchDuel: {
        mode: 'debate',
        presetId: 'granary_clerk_debate',
        title: '城南粮仓 · 拍出官封舌战王仓吏',
        storyAftermathCue: '押领新米归营',
        fieldId: 'yanhe_hall_defense',
        fieldOverride: {
          name: '汴京城南官仓 · 拍证质辩',
          backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
          description: '拍出复合坊市截获之刮印官仓袋与水脚底单，以攻守虚三势文战驳倒王仓吏！'
        },
        spoilsContext: {
          lootItemId: 'granary_abacus_book',
          meritGain: 55,
          purseGuanGain: 0.2,
          skillKey: 'rhetoric',
          skillGain: 3
        },
        opponent: {
          id: STORY_SUPPORTING_CAST.granary_clerk.id,
          name: STORY_SUPPORTING_CAST.granary_clerk.name,
          portraitId: STORY_SUPPORTING_CAST.granary_clerk.portraitId,
          stat: 64
        },
        opponentMaxResolve: 62
      },
      onDuelComplete: (duelResult = {}) => {
        const won = duelResult.winner === 'player';
        if (!duelResult.spoilsSettled) {
          if (player) gainCultivation(player, 'rhetoric', won ? 3 : 2, '城南粮仓拍出官袋封条舌战奸吏');
          gameState.merit = (gameState.merit || 0) + (won ? 55 : 35);
        }
        if (c) {
          c.duChongHostility = Math.min(100, (c.duChongHostility || 20) + 14);
          c.liuHaoRespect = Math.min(100, (c.liuHaoRespect || 20) + 10);
        }
        const done = finishGranaryCase('debate_clerk', '拍出米行刮印官封当堂驳倒王仓吏，夺回足额新米稳住城外弟兄（辩才 +3）！');
        return {
          ok: true,
          won,
          nextStage: 'settlement',
          openBuildingId: 'barracks',
          aftermathSceneSpec: buildGranaryDebateAftermathScene(player, won),
          toast: done.toast
        };
      }
    };
  }

  if (arcId === 'yue_1126_granary_market_clue') {
    sf.completedArcs.yue_1126_granary_market_clue = true;
    sf.granaryInvestigation = { ...(sf.granaryInvestigation || {}), inspectedGranary: true, marketSealFound: true };
    if (player) gainCultivation(player, 'espionage', 2, '复合坊市米行截获刮印官仓袋');
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'market_ward',
      toast: '截获米行【刮印城南官仓麻袋与出廒水脚单】（谍略 +2）！速返城南官仓当堂拍证舌战王仓吏！'
    };
  }

  if (arcId === 'yue_1126_granary_fanlou_vip') {
    sf.completedArcs.yue_1126_granary_fanlou_vip = true;
    gameState.leverageBag = gameState.leverageBag || [];
    if (!gameState.leverageBag.some((ev) => ev.id === 'ev_duchong_granary_embezzle')) {
      gameState.leverageBag.push({
        id: 'ev_duchong_granary_embezzle',
        targetId: 'du_chong',
        targetName: '杜充亲信仓吏',
        offenseType: 'granary_embezzlement',
        nodeId: 'kaifeng',
        evidenceText: '杜充亲信王仓吏于樊楼屏风后倒卖前军新漕官米原票铁证',
        deterrencePower: 34,
        consumed: false
      });
    }
    if (player) {
      gainCultivation(player, 'commerce', 3, '樊楼二楼雅阁筹措私米救急');
      gainCultivation(player, 'arts', 2, '汴京樊楼结交李师师');
    }
    if (gameState.roster?.characters?.li_shishi) {
      advanceCharacterRelation(gameState, 'li_shishi', 15, { reason: '樊楼瑞鹤雅阁赠票义助' });
    }
    if (c) c.duChongHostility = Math.min(100, (c.duChongHostility || 20) + 10);
    gameState.merit = (gameState.merit || 0) + 50;
    const done = finishGranaryCase('fanlou_leverage', '樊楼二楼雅阁获李师师义助净米，并入袋【杜充亲信倒卖军粮实证把柄牌】！');
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'barracks',
      toast: done.toast
    };
  }

  if (arcId === 'yue_1126_granary_zhang_xian') {
    sf.completedArcs.yue_1126_granary_zhang_xian = true;
    const zhangXian = gameState?.roster?.characters?.zhang_xian || { id: 'zhang_xian', name: '张宪', portraitId: 'hero_zhang_xian' };
    return {
      launchDuel: {
        mode: 'martial',
        presetId: 'zhang_xian_barracks_spar',
        title: '城西校场 · 与张宪切磋枪法',
        storyAftermathCue: '收枪与张宪叙旧',
        fieldId: 'kaifeng_drill_yard',
        fieldOverride: {
          name: '东京城西校场 · 枪法会友',
          backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
          description: '与正直年轻将校张宪以枪会友，切磋攻守虚三势！'
        },
        spoilsContext: {
          lootItemId: 'zhang_xian_spear_note',
          meritGain: 50,
          purseGuanGain: 0.18,
          skillKey: 'martial',
          skillGain: 3
        },
        opponent: {
          id: zhangXian.id,
          name: zhangXian.name,
          portraitId: zhangXian.portraitId || 'hero_zhang_xian',
          stat: 72
        },
        opponentMaxResolve: 68
      },
      onDuelComplete: (duelResult = {}) => {
        const won = duelResult.winner === 'player';
        sf.zhangXianBefriended = true;
        if (gameState.roster?.characters?.zhang_xian) {
          advanceCharacterRelation(gameState, 'zhang_xian', 22, { reason: '城西校场枪法相惜' });
        }
        if (!duelResult.spoilsSettled) {
          if (player) gainCultivation(player, 'martial', won ? 3 : 2, '城西校场与张宪切磋枪法相惜');
          gameState.merit = (gameState.merit || 0) + 50;
        }
        const done = finishGranaryCase('zhang_xian_spar', '后校场以枪法结交正直将校张宪，慷慨拨借中军净米解城外之困！');
        return {
          ok: true,
          won,
          nextStage: 'settlement',
          openBuildingId: 'barracks',
          aftermathSceneSpec: buildZhangXianSparAftermathScene(player, zhangXian, won),
          toast: done.toast
        };
      }
    };
  }

  // ---- 4b. 底层差遣二：《酸枣门风雪夜防》（SPEC-146 勾栏瓦舍踩点前置 + 同袍布防加成，及兼容 dutyStage='second'） ----
  if (arcId === 'yue_1126_wall_patrol_teahouse_scout') {
    sf.completedArcs.yue_1126_wall_patrol_teahouse_scout = true;
    sf.wallPatrolInvestigation = {
      ...(sf.wallPatrolInvestigation || {}),
      teahouseSignalScouted: true
    };
    if (choiceId === 'reward_tea_copper_and_leave' && gameState.ledger && (gameState.ledger.personalPurse || 0) >= 0.02) {
      gameState.ledger.personalPurse = roundSongGuan(gameState.ledger.personalPurse - 0.02);
    }
    if (player) gainCultivation(player, 'espionage', 2, '勾栏瓦舍茶坊摸清北门金探赤灯切口');
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'yijian_teahouse',
      toast: '已自瓦舍茶博士处摸清【三更头梆 · 酸枣门东角楼三晃赤灯】切口（谍略 +2）！可回行辕委派吉倩牛皋卡死退路，再赴校场收网！'
    };
  }

  if (arcId === 'yue_1126_kaifeng_wall_patrol') {
    const isChronVol1 = c?.mode === 'yuefei_chronicle' && c.volumeId === 'vol1_jingkang_snow' && payload?.dutyStage !== 'second';
    const signalScouted = Boolean(sf.wallPatrolInvestigation?.teahouseSignalScouted);
    if (isChronVol1 && !signalScouted) {
      sf.wallPatrolInvestigation = {
        ...(sf.wallPatrolInvestigation || {}),
        patrolAttempted: true
      };
      return {
        ok: true,
        scoutRequired: true,
        nextStage: 'settlement',
        openBuildingId: null,
        toast: '金军夜探听闻巡城甲叶声灭灯遁入瓦舍暗巷！须先赴「勾栏瓦舍茶坊」暗察接头时辰与赤灯切口，方能精准收网！'
      };
    }
    sf.completedArcs.yue_1126_kaifeng_wall_patrol = true;
    if (isChronVol1) {
      const preDeployed = Boolean(
        gameState.retinue?.assignments?.wall_patrol_alley ||
        gameState.retinue?.assignments?.wall_patrol_tavern ||
        c.wallPatrolAssignments?.ji_qian ||
        c.wallPatrolAssignments?.niu_gao
      );
      if (gameState.retinue?.members?.ji_qian) assignRetinueAssistance(gameState, 'ji_qian', 'wall_patrol_alley');
      if (gameState.retinue?.members?.niu_gao) assignRetinueAssistance(gameState, 'niu_gao', 'wall_patrol_tavern');
      c.twinCasesDone.wallPatrol = true;
      c.jinPressure = Math.max(15, (c.jinPressure || 35) - 12);
      if (player) gainCultivation(player, choiceId === 'assign_comrades_ambush' ? 'strategy' : 'martial', preDeployed ? 5 : 3, '酸枣门风雪夜防擒金军夜探');
      if (preDeployed && gameState.ledger) {
        gameState.ledger.personalPurse = roundSongGuan((gameState.ledger.personalPurse || 0) + 0.25);
      }
      gameState.merit = (gameState.merit || 0) + (preDeployed ? 85 : 60);
      const settledNow = checkAndFinalizeTwinCases(gameState);
      const hasComrades = Boolean(gameState.retinue?.members?.ji_qian || gameState.retinue?.members?.niu_gao);
      const bonusTag = preDeployed ? '（同袍布防缴获细作密银 +250文）' : '';
      return {
        ok: true,
        preDeployedBonus: preDeployed,
        nextStage: 'settlement',
        openBuildingId: 'barracks',
        aftermathSceneSpec: buildWallPatrolAftermathScene(player, settledNow, hasComrades),
        toast: settledNow
          ? `酸枣门三更收网生擒金探${bonusTag}！双底层苦差俱成，刘浩终于将城外三百八十义勇编籍批粮，拔你为前军效用队将！`
          : `酸枣门三更收网活捉金探缴获滑州密信${bonusTag}！再破城南粮仓霉米案即可替城外弟兄挣来粮籍！`
      };
    }

    // 自由模式/旧分支 B 兼容：第二功完成直接开启保举
    executeGrassrootsPatrolDuty(gameState, {
      nodeId: 'kaifeng',
      branch: 'obey_order',
      stage: 'second',
      arcId: 'yue_1126_kaifeng_wall_patrol',
      skillKey: choiceId === 'capture_quietly' ? 'strategy' : 'martial'
    });
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'yamen',
      toast: '酸枣门夜防成功拿获敌探凑满基层两功！刘浩已亲递保举状，请入留守司觐见宗泽老帅！'
    };
  }

  // ---- 4c. 卷一相州汤阴探亲彩蛋 ----
  if (arcId === 'yue_1126_tangyin_homecoming') {
    sf.completedArcs.yue_1126_tangyin_homecoming = true;
    gameState.stamina = 100;
    if (choiceId === 'leave_stipend_coin' && gameState.ledger) {
      const gift = Math.min(0.5, gameState.ledger.personalPurse || 0);
      gameState.ledger.personalPurse = roundSongGuan((gameState.ledger.personalPurse || 0) - gift);
      if (player) gainCultivation(player, 'governance', 2, '归省汤阴奉母留薪');
    } else if (player) {
      gainCultivation(player, 'arts', 2, '雪夜汤阴豆灯母子话');
    }
    return {
      ok: true,
      nextStage: 'settlement',
      toast: '归家饮罢慈母热姜汤，气力复满 100，怀着故土牵挂再返前线！'
    };
  }

  // ---- 5. 滑州枯苇滩生死军纪两难 ----
  if (arcId === 'yue_1126_huazhou_patrol') {
    if (choiceId === 'defy_order_save_civilians') {
      const retinueFavors = buildActiveRetinueFavorCards(gameState, ['niu_gao', 'ji_qian']);
      return {
        launchDuel: {
          presetId: 'huazhou_jin_centurion',
          title: '滑州河滩 · 单骑斩金军百户',
          storyAftermathCue: '护送妇孺入林 · 静候军法发落',
          fieldId: 'fengling_yellow_river',
          fieldOverride: {
            name: '滑州黄河南岸 · 枯苇津渡',
            backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
            description: '黄河南岸胡骑纵掠，以攻守虚三势与同袍援护单骑斩落敌酋护民。'
          },
          spoilsContext: {
            lootItemId: 'jurchen_wolf_talisman',
            meritGain: 90,
            purseGuanGain: 0.25,
            skillKey: 'martial',
            skillGain: 4
          },
          opponent: {
            id: STORY_SUPPORTING_CAST.jin_patrol_centurion.id,
            name: STORY_SUPPORTING_CAST.jin_patrol_centurion.name,
            faction: 'jin_yanjing',
            portraitId: STORY_SUPPORTING_CAST.jin_patrol_centurion.portraitId,
            stat: 72
          },
          favorCards: retinueFavors,
          opponentMaxResolve: 68
        },
        onDuelComplete: (duelResult = {}) => {
          const won = duelResult.winner === 'player';
          const dutyRes = executeGrassrootsPatrolDuty(gameState, {
            nodeId: 'kaifeng',
            branch: 'defy_order',
            duelWon: won,
            skipRewards: Boolean(duelResult.spoilsSettled)
          });
          return {
            ok: true,
            nextStage: 'settlement',
            openBuildingId: 'yamen',
            aftermathSceneSpec: buildHuazhouAftermathScene(player, won),
            toast: dutyRes.narrative
          };
        }
      };
    }

    const dutyRes = executeGrassrootsPatrolDuty(gameState, {
      nodeId: 'kaifeng',
      branch: 'obey_order',
      stage: 'first'
    });
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'barracks',
      toast: dutyRes.narrative
    };
  }

  // ---- 5b. 分支 B 赴风陵渡初遇王彦补取铁证 ----
  if (arcId === 'yue_1126_fengling_branch_b') {
    const wangYan = gameState?.roster?.characters?.wang_yan || { id: 'wang_yan', name: '王彦', portraitId: 'arch_frontier_marshal' };
    const retinueFavors = buildActiveRetinueFavorCards(gameState, ['niu_gao', 'ji_qian']);
    return {
      launchDuel: {
        presetId: 'fengling_branch_b_jin_scout',
        title: '黄河风陵渡 · 联手王彦擒敌酋',
        storyAftermathCue: '会合王彦查验兵簿',
        fieldId: 'fengling_yellow_river',
        spoilsContext: {
          lootItemId: 'jin_officer_seal',
          meritGain: 80,
          purseGuanGain: 0.3,
          skillKey: 'martial',
          skillGain: 3
        },
        opponent: {
          id: STORY_SUPPORTING_CAST.jin_patrol_centurion.id,
          name: '金军渡口白马百户',
          faction: 'jin_yanjing',
          portraitId: STORY_SUPPORTING_CAST.jin_patrol_centurion.portraitId,
          stat: 72
        },
        favorCards: retinueFavors,
        opponentMaxResolve: 68
      },
      onDuelComplete: (duelResult = {}) => {
        const won = duelResult.winner === 'player';
        sf.completedArcs.yue_1126_fengling_branch_b = true;
        sf.grassrootsDuty.nodeId = 'kaifeng';
        sf.grassrootsDuty.status = 'patrol_done';
        sf.grassrootsDuty.meritCount = Math.max(2, (sf.grassrootsDuty.meritCount || 1) + 1);
        sf.grassrootsDuty.readyForRecommendation = true;
        if (c) {
          c.wangYanMetInVol1 = true;
          c.liuHaoRespect = Math.min(100, (c.liuHaoRespect || 30) + 15);
          setVolumeOneStage(gameState, 'yamen_trial_array');
        }
        if (!duelResult.spoilsSettled) {
          if (player) gainCultivation(player, won ? 'martial' : 'strategy', 3, '风陵渡联手八字军王彦截查金骑');
          gameState.merit = (gameState.merit || 0) + 80;
        }
        return {
          ok: true,
          won,
          nextStage: 'settlement',
          openBuildingId: null,
          aftermathSceneSpec: buildFenglingBranchBAftermathScene(player, wangYan, won),
          toast: '获王彦亲笔保书与金军渡冰铁证！速返汴京留守司，刘浩与王彦联名破杜充阻挠引见宗老帅！'
        };
      }
    };
  }

  // ---- 6. 宗泽破格识拔（甩血书斥杜充 + 古阵图考校 + 赐大帐席位 + 张宪入帐） ----
  if (arcId === 'yue_1126_zongze_recognition') {
    sf.completedArcs.yue_1126_zongze_recognition = true;
    sf.pendingCourtMartial = false;
    sf.marshalRecognizedByNode.kaifeng = true;
    sf.grassrootsDuty.status = 'recognized';
    sf.grassrootsDuty.readyForRecommendation = false;

    promoteCareerTier(gameState, 3, '东京留守宗泽破格识拔亲授古阵图并赐大帐席位');
    assignSocialPosition(gameState.roster, gameState.playerId, {
      type: 'court_commission',
      nodeId: 'kaifeng',
      postTitle: '东京留守司 · 准统制（列席大帐）'
    });
    if (gameState?.ledger) {
      gameState.ledger.publicTreasury = roundSongGuan(Math.max(600, (gameState.ledger.publicTreasury || 0) + 600));
    }
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.grain += 600;
    if (!Array.isArray(gameState.regiments)) gameState.regiments = [];
    if (gameState.regiments.length === 0) {
      gameState.regiments.push(createNamedRegiment({
        name: '东京留守司·先锋亲随营',
        commanderId: gameState.playerId,
        viceCommanderId: 'zhang_xian',
        unitType: 'xiangjun_infantry',
        manpower: 480,
        veterancy: 65
      }));
    }

    // 张宪欣然请调入岳飞先锋亲随营（若玩家直赴汴京未收吉倩/牛皋，确保班底齐全）
    recruitRetinueMember(gameState, 'zhang_xian', { stage: 'yamen_trial_array', initialLoyalty: sf.zhangXianBefriended ? 90 : 82 });

    const examBonus = examChoiceId === 'adaptive_flank' ? 60 : examChoiceId === 'lure_ambush' ? 45 : 30;
    if (player?.skills) {
      player.skills.strategy = Math.min(120, (player.skills.strategy || 62) + (examChoiceId === 'adaptive_flank' ? 4 : 2));
    }
    gameState.merit = (gameState.merit || 0) + examBonus;
    if (c) {
      c.zongzeTrust = Math.min(100, (c.zongzeTrust || 25) + 30);
      c.duChongHostility = Math.min(100, (c.duChongHostility || 40) + 15);
      setVolumeOneStage(gameState, 'first_grand_council');
    }

    // 本传模式：衔接卷一终章《首次列席东京留守司大帐》
    if (choiceId === 'attend_first_council_now') {
      return {
        ok: true,
        chainHook: 'first_grand_council',
        chainPayload: { nodeId: 'kaifeng' },
        toast: '宗泽破格拔你为留守司准统制（三阶，拨军资 600 贯），张宪请调入帐！即赴朔日首次列席大帐！'
      };
    }

    if (choiceId === 'scout_yellow_river') {
      commissionCaseAtNode(gameState, 'case_kaifeng_yellow_river_scout');
      return {
        ok: true,
        nextStage: 'settlement',
        openBuildingId: null,
        toast: '宗泽破格拔你为留守司准统制（三阶，拨军资 600 贯），已领受风陵渡会王彦主线军令！'
      };
    }

    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: null,
      toast: '宗泽破格拔你为留守司准统制（三阶，拨军资 600 贯），张宪入帐！可先回营共贺，再赴留守司开启《首次列席大帐》！'
    };
  }

  // ---- 7. 卷一终章《首次列席东京留守司大帐》 -> 宋刻结卷展卷并无缝启封卷二 ----
  if (arcId === 'yue_1126_first_grand_council') {
    sf.completedArcs.yue_1126_first_grand_council = true;
    const stanceId = examChoiceId || choiceId || 'cross_river_vanguard';
    const summary = completeVolumeOneAndEnterVolumeTwo(gameState, stanceId);
    try {
      if (!gameState.activeCases?.case_kaifeng_yellow_river_scout && !(gameState.completedCases || []).some((x) => x.caseId === 'case_kaifeng_yellow_river_scout')) {
        commissionCaseAtNode(gameState, 'case_kaifeng_yellow_river_scout');
      }
    } catch {
      // ignore if node differs in unit test
    }
    return {
      ok: true,
      volumeCompletionScroll: summary,
      nextStage: 'settlement',
      openBuildingId: null,
      toast: '卷一《靖康雪 · 初入辕门》圆满结卷！已无缝展启卷二《河朔锋芒 · 三呼过河》！'
    };
  }

  // ---- 8. 通用非岳飞/自创主角校场应募入伍（Tier 1 -> Tier 2） ----
  if (arcId === 'generic_commoner_barracks_enlist') {
    const nodeDef = NODE_MAP[nodeId] || gameState?.world?.nodes?.[nodeId];
    const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || nodeDef?.name || '本镇';
    sf.enlistedNodeId = nodeId;
    promoteCareerTier(gameState, 2, `${nodeName}校场应募入伍`);
    assignSocialPosition(gameState.roster, gameState.playerId, {
      type: 'court_commission',
      nodeId,
      postTitle: `${nodeName}军营 · 效用小校`
    });
    sf.grassrootsDuty = {
      status: 'assigned',
      nodeId,
      dutyId: 'generic_local_patrol',
      meritCount: 0,
      branch: null,
      readyForRecommendation: false
    };
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'barracks',
      toast: `已于${nodeName}校场验艺入伍，补为二阶效用小校！速领基层巡哨立功以获主帅识拔。`
    };
  }

  if (arcId === 'generic_grassroots_patrol_duty') {
    const res = executeGrassrootsPatrolDuty(gameState, {
      nodeId,
      branch: 'generic_patrol',
      stage: 'second',
      skillKey: choiceId === 'duty_bold' ? 'martial' : 'strategy'
    });
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'yamen',
      toast: res.narrative
    };
  }

  if (arcId === 'generic_marshal_recognition') {
    const nodeDef = NODE_MAP[nodeId] || gameState?.world?.nodes?.[nodeId];
    const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || nodeDef?.name || '本镇';
    sf.pendingCourtMartial = false;
    sf.marshalRecognizedByNode[nodeId] = true;
    sf.grassrootsDuty.status = 'recognized';
    sf.grassrootsDuty.readyForRecommendation = false;

    promoteCareerTier(gameState, 3, `${nodeName}主官识拔升堂`);
    assignSocialPosition(gameState.roster, gameState.playerId, {
      type: 'court_commission',
      nodeId,
      postTitle: `${nodeName} · 偏将统制`
    });
    if (gameState?.ledger) {
      gameState.ledger.publicTreasury = roundSongGuan(Math.max(600, (gameState.ledger.publicTreasury || 0) + 600));
    }
    if (!Array.isArray(gameState.regiments)) gameState.regiments = [];
    if (gameState.regiments.length === 0) {
      gameState.regiments.push(createNamedRegiment({
        name: `${player?.name || '本镇'}·先锋营`,
        commanderId: gameState.playerId,
        viceCommanderId: 'zhang_xian',
        unitType: 'xiangjun_infantry',
        manpower: 400,
        veterancy: 60
      }));
    }
    return {
      ok: true,
      nextStage: 'settlement',
      openBuildingId: 'yamen',
      toast: `已获${nodeName}主官破格识拔晋升偏将统制（三阶），治所正堂与公库筹粮全面解锁！`
    };
  }

  return { ok: true };
}

export function hasPendingRoadMidpointArc(gameState, fromId, toId) {
  if (!gameState || !fromId || !toId) return false;
  return CHRONICLE_STORY_ARCS.some(
    (arc) => arc.hookType === 'road_midpoint' && matchesArcPredicate(arc, gameState, { fromId, toId })
  );
}

export function hasMatchingStoryHook(hookType, gameState, payload = {}) {
  if (!gameState || !hookType) return false;
  return CHRONICLE_STORY_ARCS.some(
    (arc) => arc.hookType === hookType && matchesArcPredicate(arc, gameState, payload)
  );
}

export function dispatchStoryHook(hookType, gameState, payload = {}) {
  if (!gameState) return { matched: false };
  const sf = ensureStoryFlags(gameState);
  const playerChar = gameState?.roster?.characters?.[gameState.playerId] || {
    id: gameState.playerId || 'player',
    name: '行客'
  };

  if (hookType === 'wilderness_encounter') {
    const siteId = payload?.encounter?.site?.id || payload?.siteId || 'snowy_posthouse';
    const tpl = WILDERNESS_DRAMA_TEMPLATES[siteId] || WILDERNESS_DRAMA_TEMPLATES.snowy_posthouse;
    const destDef = payload?.toId ? NODE_MAP[payload.toId] : null;
    const destName = destDef ? resolveNodeMapName(destDef, gameState.scenarioId) : '前路重镇';
    const sceneSpec = buildWildernessSceneSpec(tpl, {
      playerChar,
      remainingDays: payload?.remainingDays ?? 1,
      destName
    });
    return {
      matched: true,
      arcId: `wilderness_${tpl.siteId}`,
      sceneSpec,
      onChoice: (choiceId) => {
        const picked = tpl.choices.find((c) => c.id === choiceId) || tpl.choices[tpl.choices.length - 1];
        const eff = picked?.effect || {};
        if (eff.staminaDelta) {
          gameState.stamina = Math.max(10, Math.min(100, (gameState.stamina ?? 60) + eff.staminaDelta));
        }
        if (eff.silverDelta && gameState.ledger) {
          gameState.ledger.personalPurse = Math.max(0, roundSongGuan((gameState.ledger.personalPurse || 0) + eff.silverDelta));
        }
        if (eff.skillKey && eff.skillDelta && playerChar) {
          gainCultivation(playerChar, eff.skillKey, eff.skillDelta, tpl.locationTitle);
        }
        if (eff.secondarySkillKey && eff.secondarySkillDelta && playerChar) {
          gainCultivation(playerChar, eff.secondarySkillKey, eff.secondarySkillDelta, tpl.locationTitle);
        }
        if (eff.heavyGearDelta) {
          gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
          gameState.supplies.heavyGear += eff.heavyGearDelta;
        }
        if (eff.meritDelta) {
          gameState.merit = (gameState.merit || 0) + eff.meritDelta;
        }
        if (eff.grantRecommendation && !sf.recommendations.includes(eff.grantRecommendation)) {
          sf.recommendations.push(eff.grantRecommendation);
        }
        if (eff.heirloom) {
          gameState.heirlooms = gameState.heirlooms || [];
          if (!gameState.heirlooms.includes(eff.heirloom)) gameState.heirlooms.push(eff.heirloom);
        }
        if (eff.revealHostile && gameState.intel && gameState.world?.nodes) {
          const hostileNode = Object.values(gameState.world.nodes).find(
            (n) => n.faction === 'jin_yanjing' || n.faction === 'wei_qi'
          );
          if (hostileNode) {
            revealIntel(gameState.intel, hostileNode.id, `wilderness_${tpl.siteId}`, 10, {
              note: `途经${tpl.locationTitle}探得敌军虚实`
            });
          }
        }
        return {
          ok: true,
          resumeTravel: true,
          staminaDelta: eff.staminaDelta || 18,
          toast: eff.toast || '荒野歇马已毕，整装续行前程。'
        };
      }
    };
  }

  const candidates = CHRONICLE_STORY_ARCS
    .filter((arc) => arc.hookType === hookType)
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));

  for (const arc of candidates) {
    if (!matchesArcPredicate(arc, gameState, payload)) continue;
    const nodeId = payload.nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';
    const sceneSpec = arc.buildSceneSpec({
      gameState,
      playerChar,
      nodeId,
      payload
    });
    return {
      matched: true,
      arcId: arc.id,
      sceneSpec,
      onChoice: (choiceId, examChoiceId = null) =>
        resolveArcOutcome(arc.id, choiceId, examChoiceId, gameState, { ...payload, nodeId })
    };
  }

  return { matched: false };
}
