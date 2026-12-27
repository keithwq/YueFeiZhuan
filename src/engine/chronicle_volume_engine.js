/**
 * SPEC-140: 四卷分卷锁图引擎、活历史压迫时钟与卷一终章结卷无缝承接卷二
 * - 卷一《靖康雪 · 初入辕门》物理锁闭南方 11 城仅开放北岸 4 城
 * - 实时追踪金军渡河逼近压力、城外吉倩三百八十义勇存粮余日与前军点卯/卷二月度大帐评定发条
 */
import {
  ALL_15_CORRIDOR_NODE_IDS,
  CAMPAIGN_MODES,
  CHRONICLE_VOLUMES,
  CHRONICLE_VOLUME_BY_ID,
  VOL1_STAGES,
  VOL1_STAGE_BY_ID
} from '../data/chronicle_volumes.js';
import { gainCultivation, roundSongGuan } from './character_career_and_ledger.js';

export function createChronicleCampaignState(
  mode = CAMPAIGN_MODES.YUEFEI_CHRONICLE,
  volumeId = 'vol1_jingkang_snow'
) {
  const safeMode = mode === CAMPAIGN_MODES.FREE_SANDBOX
    ? CAMPAIGN_MODES.FREE_SANDBOX
    : CAMPAIGN_MODES.YUEFEI_CHRONICLE;
  const resolvedVolId = safeMode === CAMPAIGN_MODES.FREE_SANDBOX
    ? 'vol4_shaoxing_expedition'
    : (CHRONICLE_VOLUME_BY_ID[volumeId] ? volumeId : 'vol1_jingkang_snow');
  const volDef = CHRONICLE_VOLUME_BY_ID[resolvedVolId];

  return {
    mode: safeMode,
    volumeId: resolvedVolId,
    stageId: resolvedVolId === 'vol1_jingkang_snow' ? 'road_ji_qian' : 'vol2_monthly_council',
    jinPressure: resolvedVolId === 'vol1_jingkang_snow' ? 26 : 48,
    outskirtsActive: false,
    outskirtsRationDays: 14,
    outskirtsSettled: false,
    outskirtsEmergencyUsed: 0,
    barracksMusterCountdown: 0,
    duChongHostility: 12,
    zongzeTrust: 15,
    liuHaoRespect: 10,
    twinCasesDone: {
      granary: false,
      wallPatrol: false
    },
    granaryResolutionPath: null,
    wallPatrolAssignments: {},
    huazhouBranch: null,
    wangYanMetInVol1: false,
    firstCouncilStanceId: null,
    volumeOneCompleted: resolvedVolId !== 'vol1_jingkang_snow',
    volumeOneSummary: null,
    monthlyCouncil: {
      enabled: Boolean(volDef?.monthlyCouncilEnabled),
      intervalDays: 30,
      daysUntilNext: 30,
      due: false,
      sessionCount: 0,
      activeMandate: null
    },
    clockLog: []
  };
}

export function ensureChronicleState(gameState) {
  if (!gameState) return null;
  if (!gameState.chronicle) {
    gameState.chronicle = createChronicleCampaignState(CAMPAIGN_MODES.FREE_SANDBOX);
  }
  const c = gameState.chronicle;
  if (!c.twinCasesDone || typeof c.twinCasesDone !== 'object') {
    c.twinCasesDone = { granary: false, wallPatrol: false };
  }
  if (!c.wallPatrolAssignments || typeof c.wallPatrolAssignments !== 'object') {
    c.wallPatrolAssignments = {};
  }
  if (!c.monthlyCouncil || typeof c.monthlyCouncil !== 'object') {
    c.monthlyCouncil = {
      enabled: c.volumeId !== 'vol1_jingkang_snow',
      intervalDays: 30,
      daysUntilNext: 30,
      due: false,
      sessionCount: 0,
      activeMandate: null
    };
  }
  if (!Array.isArray(c.clockLog)) c.clockLog = [];
  if (gameState.world) {
    gameState.world._campaign = c;
  }
  return c;
}

/**
 * 检查目标据点在当前模式与卷章下是否已启封
 */
export function isNodeUnlockedInCampaign(gameStateOrCampaign, nodeId) {
  const campaign = gameStateOrCampaign?.chronicle || (gameStateOrCampaign?.mode ? gameStateOrCampaign : null);
  if (!campaign || campaign.mode === CAMPAIGN_MODES.FREE_SANDBOX) {
    return {
      unlocked: true,
      mode: CAMPAIGN_MODES.FREE_SANDBOX,
      volumeId: 'vol4_shaoxing_expedition',
      requiredVolumeId: null,
      requiredVolumeTitle: null,
      sealNote: ''
    };
  }
  const curVol = CHRONICLE_VOLUME_BY_ID[campaign.volumeId] || CHRONICLE_VOLUME_BY_ID.vol1_jingkang_snow;
  if (curVol.unlockedNodes.includes(nodeId)) {
    return {
      unlocked: true,
      mode: CAMPAIGN_MODES.YUEFEI_CHRONICLE,
      volumeId: curVol.id,
      requiredVolumeId: null,
      requiredVolumeTitle: null,
      sealNote: ''
    };
  }
  const reqVol = CHRONICLE_VOLUMES.find((v) => v.unlockedNodes.includes(nodeId)) || CHRONICLE_VOLUME_BY_ID.vol4_shaoxing_expedition;
  return {
    unlocked: false,
    mode: CAMPAIGN_MODES.YUEFEI_CHRONICLE,
    volumeId: curVol.id,
    requiredVolumeId: reqVol.id,
    requiredVolumeTitle: reqVol.title,
    sealNote: '云雾封卷 · 后卷启封'
  };
}

export function getUnlockedNodeIdsForCampaign(gameStateOrCampaign) {
  const campaign = gameStateOrCampaign?.chronicle || (gameStateOrCampaign?.mode ? gameStateOrCampaign : null);
  if (!campaign || campaign.mode === CAMPAIGN_MODES.FREE_SANDBOX) {
    return [...ALL_15_CORRIDOR_NODE_IDS];
  }
  const curVol = CHRONICLE_VOLUME_BY_ID[campaign.volumeId] || CHRONICLE_VOLUME_BY_ID.vol1_jingkang_snow;
  return [...curVol.unlockedNodes];
}

export function setVolumeOneStage(gameState, nextStageId) {
  const c = ensureChronicleState(gameState);
  if (!c || c.mode !== CAMPAIGN_MODES.YUEFEI_CHRONICLE || c.volumeId !== 'vol1_jingkang_snow') return c;
  const curOrder = VOL1_STAGE_BY_ID[c.stageId]?.order || 0;
  const nextOrder = VOL1_STAGE_BY_ID[nextStageId]?.order || 0;
  if (nextOrder > curOrder) {
    c.stageId = nextStageId;
  }
  return c;
}

export function activateOutskirtsCamp(gameState, rationDays = 12) {
  const c = ensureChronicleState(gameState);
  if (!c) return;
  c.outskirtsActive = true;
  c.outskirtsSettled = false;
  c.outskirtsRationDays = Math.max(5, Number(rationDays) || 12);
}

/**
 * 城外三百八十弟兄存粮告急兜底：倾私囊暂购糙米救急延缓 5 日，绝不软锁主线
 */
export function reliefOutskirtsWithPersonalPurse(gameState) {
  const c = ensureChronicleState(gameState);
  if (!c || !c.outskirtsActive || c.outskirtsSettled) {
    return { ok: false, reason: '城外弟兄已编籍领饷，无须另筹救急糙米' };
  }
  const cost = 0.15; // 150 文购置粗米救急
  let paid = 0;
  if (gameState?.ledger && (gameState.ledger.personalPurse || 0) >= cost) {
    gameState.ledger.personalPurse = roundSongGuan(gameState.ledger.personalPurse - cost);
    paid = cost;
  } else if (gameState?.ledger && (gameState.ledger.personalPurse || 0) > 0) {
    paid = roundSongGuan(gameState.ledger.personalPurse);
    gameState.ledger.personalPurse = 0;
  }
  c.outskirtsRationDays = Math.min(20, (c.outskirtsRationDays || 0) + 5);
  c.outskirtsEmergencyUsed = (c.outskirtsEmergencyUsed || 0) + 1;
  return {
    ok: true,
    paid,
    outskirtsRationDays: c.outskirtsRationDays,
    narrative: paid > 0
      ? `倾私囊购得一批糙米夜送城外破窑，吉倩与三百八十弟兄暂可再撑五日（余粮 ${c.outskirtsRationDays} 日）。`
      : `与吉倩变卖随身旧氅换得粗米送往破窑，众弟兄暂缓燃眉之急（余粮 ${c.outskirtsRationDays} 日）。`
  };
}

/**
 * 推进卷一/卷二活历史压迫时钟（杜绝原地休眠天下静止的死世界）
 */
export function advanceChronicleClock(gameState, daysDelta = 1) {
  const c = ensureChronicleState(gameState);
  const days = Math.max(0, Math.floor(Number(daysDelta) || 0));
  if (!c || c.mode !== CAMPAIGN_MODES.YUEFEI_CHRONICLE || days === 0) {
    return {
      events: [],
      jinPressure: c?.jinPressure ?? 0,
      outskirtsRationDays: c?.outskirtsRationDays ?? 0,
      barracksMusterCountdown: c?.barracksMusterCountdown ?? 0,
      monthlyCouncilDue: Boolean(c?.monthlyCouncil?.due)
    };
  }

  const events = [];
  const prevPressure = c.jinPressure || 0;
  const dailyPressureGain = c.twinCasesDone?.wallPatrol ? 1 : 2;
  c.jinPressure = Math.min(100, prevPressure + days * dailyPressureGain);
  if (prevPressure < 70 && c.jinPressure >= 70) {
    events.push({
      type: 'jin_pressure_high',
      value: c.jinPressure,
      message: '北岸金骑渡河愈频，黄河烽火已逼近京畿！'
    });
  } else if (prevPressure < 90 && c.jinPressure >= 90) {
    events.push({
      type: 'jin_pressure_critical',
      value: c.jinPressure,
      message: '完颜宗弼铁骑前锋抵近风陵渡，东京危在旦夕！'
    });
  }

  // 城外三百八十弟兄存粮余日流逝
  if (c.outskirtsActive && !c.outskirtsSettled) {
    const prevRation = c.outskirtsRationDays ?? 12;
    c.outskirtsRationDays = Math.max(0, prevRation - days);
    if (c.outskirtsRationDays <= 2) {
      events.push({
        type: 'outskirts_ration_critical',
        remainingDays: c.outskirtsRationDays,
        message: c.outskirtsRationDays === 0
          ? '城外破窑三百八十弟兄断粮在即！速回营帐倾囊救急或即破城南粮仓霉米案！'
          : `城外破窑三百八十弟兄存粮仅余 ${c.outskirtsRationDays} 日！吉倩焦急盼你速解粮仓之困！`
      });
    }
  }

  // 前军点卯期限倒计时
  if (c.barracksMusterCountdown > 0 && c.volumeId === 'vol1_jingkang_snow') {
    c.barracksMusterCountdown = Math.max(0, c.barracksMusterCountdown - days);
    const twinComplete = Boolean(c.twinCasesDone?.granary && c.twinCasesDone?.wallPatrol);
    if (c.barracksMusterCountdown === 0 && !twinComplete) {
      gameState.merit = Math.max(0, (gameState.merit || 0) - 15);
      c.duChongHostility = Math.min(100, (c.duChongHostility || 10) + 6);
      c.barracksMusterCountdown = 8;
      events.push({
        type: 'muster_overdue',
        message: '前军点卯逾限！杜充一系借题发难扣录功勋（-15），须速办妥粮仓与酸枣门双差！'
      });
    }
  }

  // 卷二起每 30 日留守司月度大帐评定发条
  if (c.monthlyCouncil?.enabled) {
    c.monthlyCouncil.daysUntilNext = Math.max(0, (c.monthlyCouncil.daysUntilNext ?? 30) - days);
    if (c.monthlyCouncil.daysUntilNext <= 0 && !c.monthlyCouncil.due) {
      c.monthlyCouncil.due = true;
      events.push({
        type: 'monthly_council_due',
        message: '朔日五鼓已响，东京留守司月度大帐评定召诸将议事！'
      });
    }
  }

  if (events.length > 0) {
    c.clockLog = [...events.map((e) => e.message), ...(c.clockLog || [])].slice(0, 16);
  }

  return {
    events,
    jinPressure: c.jinPressure,
    outskirtsRationDays: c.outskirtsRationDays,
    barracksMusterCountdown: c.barracksMusterCountdown,
    monthlyCouncilDue: Boolean(c.monthlyCouncil?.due)
  };
}

const COUNCIL_STANCE_EFFECTS = Object.freeze({
  cross_river_vanguard: {
    label: '力主主动渡河试锋',
    zongzeTrust: 15,
    liuHaoRespect: 8,
    duChongHostility: 12,
    merit: 80,
    skillKey: 'martial',
    skillDelta: 3,
    secondarySkillKey: 'strategy',
    secondarySkillDelta: 3,
    grainDelta: 0,
    epilogueLine: '诸将闻言摩拳擦掌，宗泽抚须大笑，王彦朗声称快，唯杜充面色铁青拂袖冷笑。'
  },
  fortify_river_supply: {
    label: '先固沿河堡垒与粮道',
    zongzeTrust: 10,
    liuHaoRespect: 12,
    duChongHostility: 4,
    merit: 70,
    skillKey: 'governance',
    skillDelta: 4,
    secondarySkillKey: 'strategy',
    secondarySkillDelta: 2,
    grainDelta: 400,
    epilogueLine: '刘浩微微颔首彻底折服，宗泽即刻下令增拨四百石沿河军粮交你督运。'
  },
  impeach_grain_corrupt: {
    label: '当堂弹劾军粮蠹虫直指杜充',
    zongzeTrust: 14,
    liuHaoRespect: 6,
    duChongHostility: 24,
    merit: 95,
    skillKey: 'rhetoric',
    skillDelta: 4,
    secondarySkillKey: 'governance',
    secondarySkillDelta: 3,
    grainDelta: 200,
    epilogueLine: '满堂屏息！杜充当场拍案色变，宗泽冷声命查粮司旧账，京师清流自此尽知岳飞铁骨。'
  }
});

/**
 * 结算卷一终章《首次列席东京留守司大帐》并无缝启封卷二《河朔锋芒 · 三呼过河》
 * 100% 保留玩家全部修为、银钱、牌匣、营伍、把柄与吉倩/牛皋/张宪三同袍班底
 */
export function completeVolumeOneAndEnterVolumeTwo(gameState, councilStanceId = 'cross_river_vanguard') {
  const c = ensureChronicleState(gameState);
  if (c.volumeOneCompleted && c.volumeOneSummary) {
    return c.volumeOneSummary;
  }

  const stanceKey = COUNCIL_STANCE_EFFECTS[councilStanceId] ? councilStanceId : 'cross_river_vanguard';
  const eff = COUNCIL_STANCE_EFFECTS[stanceKey];
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const beforeMerit = Number(gameState?.merit) || 0;
  const skillNamesZh = { martial: '武艺修为', strategy: '兵略修为', governance: '政事修为', rhetoric: '辩才修为' };
  const beforePrimarySkill = player?.skills?.[eff.skillKey] ?? 70;
  const beforeSecondarySkill = eff.secondarySkillKey ? (player?.skills?.[eff.secondarySkillKey] ?? 65) : null;

  if (player) {
    gainCultivation(player, eff.skillKey, eff.skillDelta, '首次列席东京留守司大帐建言');
    if (eff.secondarySkillKey) {
      gainCultivation(player, eff.secondarySkillKey, eff.secondarySkillDelta, '大帐议事论河朔方略');
    }
  }
  gameState.merit = beforeMerit + eff.merit;
  if (eff.grainDelta && gameState.supplies) {
    gameState.supplies.grain = (gameState.supplies.grain || 0) + eff.grainDelta;
  }

  c.zongzeTrust = Math.min(100, (c.zongzeTrust || 20) + eff.zongzeTrust);
  c.liuHaoRespect = Math.min(100, (c.liuHaoRespect || 15) + eff.liuHaoRespect);
  c.duChongHostility = Math.min(100, (c.duChongHostility || 20) + eff.duChongHostility);
  c.firstCouncilStanceId = stanceKey;

  const retinueNames = Object.values(gameState?.retinue?.members || {}).map((m) => m.name);
  const summary = {
    completedVolumeId: 'vol1_jingkang_snow',
    completedVolumeTitle: '卷一 · 靖康雪：初入辕门',
    eraSpan: '靖康元年冬 — 靖康二年春',
    heroName: player?.name || '岳飞',
    stanceId: stanceKey,
    stanceLabel: eff.label,
    epilogueLine: eff.epilogueLine,
    urgentDispatchText: '八百里加急马蹄撕破雪幕——金军完颜宗弼铁骑前锋已逼近黄河风陵渡，沿河烽火连天！',
    journeyMilestones: [
      '相州汤阴辞母北望，磁相雪隘结义吉倩与三百八十河朔健儿',
      '东京留守司初遭杜充门官冷眼，城西校场实枪力克老教头入末等什长',
      '发小牛皋卖骡千里重逢，破城南粮仓霉米案、协防酸枣门夜擒金探',
      c.huazhouBranch === 'obey_order'
        ? '滑州忍痛守令详绘金骑虚实，星夜奔赴风陵渡会王彦补铁证破杜充阻挠'
        : '滑州冰滩抗死令挺枪救民，辕门刀斧悬颈之际宗泽甩血书怒斥杜充识将材',
      '烛火帅堂道破古阵图奇变，朔日五鼓换袍唱名——首次列席东京留守司大帐！'
    ],
    retinueMembers: retinueNames.length ? retinueNames : ['吉倩', '牛皋', '张宪'],
    transitions: [
      { label: '军门身位', before: '白身庄客', after: '留守司准统制', tone: 'cinnabar' },
      { label: skillNamesZh[eff.skillKey] || '武艺修为', before: `${beforePrimarySkill}`, after: `${player?.skills?.[eff.skillKey] ?? beforePrimarySkill}`, tone: 'gold' },
      ...(eff.secondarySkillKey
        ? [{ label: skillNamesZh[eff.secondarySkillKey] || '兵略修为', before: `${beforeSecondarySkill}`, after: `${player?.skills?.[eff.secondarySkillKey] ?? beforeSecondarySkill}`, tone: 'gold' }]
        : []),
      { label: '军门功勋', before: `${beforeMerit}`, after: `${gameState.merit}`, tone: 'jade' },
      { label: '杜充忌恨', before: '初结怨隙', after: `${c.duChongHostility} · 同堂对峙`, tone: 'cinnabar' }
    ],
    nextVolumeId: 'vol2_heshuo_edge',
    nextVolumeTitle: '卷二 · 河朔锋芒：三呼过河',
    newlyUnlockedNodes: ['luoyang', 'yingchang'],
    newlyUnlockedLabels: ['西京洛阳', '中原颍昌', '留守司月度大帐评定']
  };

  c.volumeOneCompleted = true;
  c.volumeOneSummary = summary;
  c.volumeId = 'vol2_heshuo_edge';
  c.stageId = 'vol2_monthly_council';
  c.monthlyCouncil = {
    enabled: true,
    intervalDays: 30,
    daysUntilNext: 30,
    due: false,
    sessionCount: 1,
    activeMandate: '风陵渡截查金骑前锋'
  };
  if (gameState.world) {
    gameState.world._campaign = c;
  }

  return summary;
}

/**
 * 获取供顶栏/城内/大地图展示的极简卷幕与活历史态势摘要
 */
export function getChronicleStatusSummary(gameState) {
  const c = gameState?.chronicle;
  if (!c || c.mode !== CAMPAIGN_MODES.YUEFEI_CHRONICLE) return null;
  const volDef = CHRONICLE_VOLUME_BY_ID[c.volumeId] || CHRONICLE_VOLUME_BY_ID.vol1_jingkang_snow;
  const stageDef = VOL1_STAGE_BY_ID[c.stageId] || volDef.stages?.[0] || null;
  return {
    volumeId: volDef.id,
    seal: volDef.seal,
    volumeShortTitle: volDef.shortTitle,
    stageId: c.stageId,
    stageShortLabel: stageDef?.shortLabel || volDef.shortTitle,
    stageCue: stageDef?.cue || volDef.climaxTitle,
    jinPressure: c.jinPressure ?? 26,
    outskirtsActive: Boolean(c.outskirtsActive && !c.outskirtsSettled),
    outskirtsSettled: Boolean(c.outskirtsSettled),
    outskirtsRationDays: c.outskirtsRationDays ?? 0,
    barracksMusterCountdown: c.barracksMusterCountdown ?? 0,
    duChongHostility: c.duChongHostility ?? 0,
    monthlyCouncilEnabled: Boolean(c.monthlyCouncil?.enabled),
    monthlyCouncilDue: Boolean(c.monthlyCouncil?.due),
    monthlyCouncilDaysLeft: c.monthlyCouncil?.daysUntilNext ?? 30
  };
}
