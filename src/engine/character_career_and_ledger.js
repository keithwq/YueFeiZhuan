/**
 * SPEC-102: 编年史花名册、全局一人一职锁、无界修为差遣、志向派系涟漪与公私两本账引擎
 */
import {
  CHRONICLE_CHARACTERS,
  SCENARIO_DEFS,
  SKILL_KEYS,
  SOCIAL_POSITIONS,
  resolveCharacterForScenario
} from '../data/chronicle_characters.js';
import {
  DEFAULT_AFFINITY_BY_ASPIRATION,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveCharacterAffinityCode,
  resolveCharacterFavoriteTastes,
  resolveRelationTierFromPoints
} from '../data/song_treasures_and_affinity.js';

const CLIQUE_RIVALS = Object.freeze({
  war_hawks: 'peace_appeasers',
  peace_appeasers: 'war_hawks',
  northern_court: 'war_hawks'
});

/**
 * 严格按 appearYear <= currentYear <= deathYear 过滤在世人物并建立全局一人一职锁
 */
export function buildActiveRosterForScenario(scenarioId, currentYear) {
  const def = SCENARIO_DEFS[scenarioId];
  if (!def) throw new Error(`未知剧本: ${scenarioId}`);
  const year = Number(currentYear || def.year);

  const characters = {};
  const exclusiveAssignments = new Map(); // charId -> `${nodeId}:${postTitle}`

  for (const rawBase of CHRONICLE_CHARACTERS) {
    if (year < rawBase.appearYear || year > rawBase.deathYear) continue;
    const base = resolveCharacterForScenario(rawBase, scenarioId);
    const baseAffinity = base.factionClique === 'war_hawks' ? 42 : base.factionClique === 'peace_appeasers' ? 22 : 30;
    const clone = {
      ...base,
      affinityCode: resolveCharacterAffinityCode(base),
      favoriteTastes: [...resolveCharacterFavoriteTastes(base)],
      skills: { ...base.skills },
      traits: [...(base.traits || [])],
      positions: [{ ...base.initialPost }],
      affinity: baseAffinity,
      bondPoints: baseAffinity,
      relationTier: 0,
      met: false,
      unlockedDuelCards: new Set(['liquan_basic', 'court_memorial_basic']),
      deeds: []
    };
    if (base.initialPost?.exclusive) {
      exclusiveAssignments.set(base.id, `${base.initialPost.nodeId}:${base.initialPost.postTitle}`);
    }
    characters[base.id] = clone;
  }

  return {
    scenarioId,
    year,
    characters,
    exclusiveAssignments
  };
}

/**
 * 太阁 3 式开局立志心性/修为倾向（不传或选 balanced 时保持原始基准值 100% 不变）
 */
export const APTITUDE_FOCUSES = Object.freeze({
  balanced: {
    id: 'balanced',
    label: '文武兼修',
    note: '诸艺均衡，从容应对世变',
    deltas: {}
  },
  spear_vanguard: {
    id: 'spear_vanguard',
    label: '枪意凛然',
    note: '专精枪马冲阵，武艺与兵略拔萃',
    deltas: { martial: 6, strategy: 3 }
  },
  grand_strategist: {
    id: 'grand_strategist',
    label: '熟读韬略',
    note: '深研春秋兵法，兵略与政事见长',
    deltas: { strategy: 6, governance: 3 }
  },
  eloquent_scholar: {
    id: 'eloquent_scholar',
    label: '清议词宗',
    note: '舌灿莲花，辩才与风雅冠绝同侪',
    deltas: { rhetoric: 5, arts: 5 }
  },
  wealth_steward: {
    id: 'wealth_steward',
    label: '经世商算',
    note: '洞悉盐引漕粮，商算与营造兼通',
    deltas: { commerce: 6, craftMed: 3 }
  }
});

/**
 * 男女 100% 制度平权自创角色（零性别门禁、零能力减益，支持立志容貌原型/志向/修为倾向）
 */
export function createCustomCharacter({
  name,
  courtesy = '无字',
  gender = 'F',
  originTrait = 'scholar_general',
  homeNodeId = 'linan',
  aspiration = 'northern_expedition',
  portraitId = null,
  aptitudeFocus = 'balanced',
  bonusTraits = []
}) {
  if (!name || !String(name).trim()) {
    throw new Error('自创角色必须填写姓名');
  }
  const normalizedGender = gender === 'M' ? 'M' : 'F';
  const presetSkills = {
    scholar_general: { strategy: 74, martial: 72, governance: 70, rhetoric: 74, commerce: 64, craftMed: 62, arts: 78, espionage: 70 },
    merchant_tycoon: { strategy: 60, martial: 58, governance: 76, rhetoric: 80, commerce: 86, craftMed: 68, arts: 70, espionage: 82 },
    jianghu_hero: { strategy: 68, martial: 84, governance: 58, rhetoric: 70, commerce: 66, craftMed: 68, arts: 66, espionage: 78 }
  }[originTrait] || { strategy: 70, martial: 70, governance: 70, rhetoric: 70, commerce: 70, craftMed: 70, arts: 70, espionage: 70 };

  const skills = { ...presetSkills };
  const focusSpec = APTITUDE_FOCUSES[aptitudeFocus];
  if (focusSpec?.deltas) {
    for (const [k, delta] of Object.entries(focusSpec.deltas)) {
      if (typeof skills[k] === 'number') {
        skills[k] = Math.min(100, skills[k] + delta);
      }
    }
  }
  const cliqueByAspiration = {
    northern_expedition: 'war_hawks',
    protect_people: 'war_hawks',
    appease_peace: 'peace_appeasers',
    wealth_power: 'merchants',
    chivalrous_freedom: 'jianghu'
  };

  const customAsp = cliqueByAspiration[aspiration] ? aspiration : 'northern_expedition';
  const affPreset = DEFAULT_AFFINITY_BY_ASPIRATION[customAsp] || DEFAULT_AFFINITY_BY_ASPIRATION.northern_expedition;

  return {
    id: `custom_${normalizedGender.toLowerCase()}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: String(name).trim(),
    courtesy: String(courtesy || '无字').trim() || '无字',
    gender: normalizedGender,
    faction: 'song_court',
    homeNodeId,
    appearYear: 1100,
    deathYear: 1200,
    initialPost: { type: 'commoner', nodeId: homeNodeId, postTitle: '在野布衣', exclusive: false },
    positions: [{ type: 'commoner', nodeId: homeNodeId, postTitle: '在野布衣', exclusive: false }],
    aspiration: customAsp,
    factionClique: cliqueByAspiration[aspiration] || 'war_hawks',
    affinityCode: affPreset.affinityCode,
    favoriteTastes: [...affPreset.favoriteTastes],
    skills,
    traits: ['自创入世', ...(focusSpec && focusSpec.id !== 'balanced' ? [focusSpec.label] : []), ...bonusTraits],
    portraitId: portraitId || null,
    affinity: 100,
    bondPoints: 100,
    relationTier: 5,
    met: true,
    unlockedDuelCards: new Set(['liquan_basic', 'court_memorial_basic']),
    deeds: []
  };
}

/**
 * 社会位置差遣流转与跨界兼领（零职业墙、零性别歧视锁、严守全局一人一职唯一在场锁）
 */
export function assignSocialPosition(rosterState, charId, positionSpec) {
  const char = rosterState.characters[charId];
  if (!char) throw new Error(`人物不在当前编年史在世花名册中: ${charId}`);
  if (!SOCIAL_POSITIONS.includes(positionSpec.type)) {
    throw new Error(`非法社会位置差遣类型: ${positionSpec.type}`);
  }

  const existingExclusive = rosterState.exclusiveAssignments.get(charId);
  const targetKey = `${positionSpec.nodeId}:${positionSpec.postTitle}`;
  if (
    existingExclusive &&
    existingExclusive !== targetKey &&
    (positionSpec.exclusive || positionSpec.exclusiveDuplicateTest)
  ) {
    throw new Error(
      `违反全局一人一职唯一在场锁：${char.name} 已独占 ${existingExclusive}，不得同时分身就任 ${targetKey}`
    );
  }

  const nextPos = {
    type: positionSpec.type,
    nodeId: positionSpec.nodeId,
    postTitle: positionSpec.postTitle,
    exclusive: Boolean(positionSpec.exclusive)
  };
  // 非互斥跨界兼领：保留其他社会身份，同类型则更新
  char.positions = char.positions.filter((p) => p.type !== nextPos.type);
  char.positions.push(nextPos);
  char.homeNodeId = nextPos.nodeId;
  if (nextPos.exclusive) {
    rosterState.exclusiveAssignments.set(charId, targetKey);
  }
  return { ok: true, charId, positions: char.positions };
}

export function gainCultivation(charState, skillKey, delta, source = '') {
  if (!SKILL_KEYS.includes(skillKey)) {
    throw new Error(`未知修为维度: ${skillKey}`);
  }
  charState.skills[skillKey] = Math.max(0, Math.min(120, (charState.skills[skillKey] || 0) + Number(delta)));
  if (source) {
    charState.deeds = charState.deeds || [];
    charState.deeds.push({ skillKey, delta, source });
  }
  return charState.skills[skillKey];
}

export function computeEmergentTitle(charState) {
  const s = charState.skills;
  if (s.strategy >= 90 && s.arts >= 90) return '词宗儒帅';
  if (s.governance >= 85 && s.commerce >= 85) return '富国枢密';
  if (s.martial >= 95 && s.strategy >= 85) return '绝世名帅';
  if (s.rhetoric >= 90 && s.arts >= 90) return '清流文宗';
  if (s.commerce >= 90) return '江淮大贾';
  if (s.martial >= 90) return '万夫不当';
  return '山河游侠';
}

/**
 * SPEC-102 / SPEC-141: 志向共鸣、送礼分人、环状相性加成、派系连锁涟漪与五阶递进关系（升至顶阶「亲爱 5/5」启封主人公札）
 */
export function interactWithCharacter(worldSim, actorId, targetId, actionType, payload = {}) {
  const target = worldSim.roster.characters[targetId];
  if (!target) throw new Error(`目标人物不在当前在世花名册中: ${targetId}`);
  const actor = worldSim.roster.characters[actorId] || null;
  const compat = evaluateCharacterCompatibility(actor, target);

  const prevPoints = Number.isFinite(target.bondPoints) ? target.bondPoints : (Number(target.affinity) || 30);
  const oldTier = target.met ? resolveRelationTierFromPoints(prevPoints, true) : (Number(target.relationTier) || 0);

  let accepted = true;
  let affinityDelta = 0;
  let unlockedCardId = null;
  let goldenSealUnlocked = false;
  let message = '';

  if (actionType === 'bribe_gold') {
    if (target.aspiration === 'northern_expedition' || target.aspiration === 'protect_people') {
      accepted = false;
      affinityDelta = -18;
      message = `${target.name}拂袖斥责：“国难当头，岂可以阿堵物污我！”`;
    } else {
      accepted = true;
      affinityDelta = +16;
      message = `${target.name}笑纳交子 ${payload.amount || 300} 贯，暗允行方便。`;
    }
  } else if (actionType === 'battlefield_rescue' || actionType === 'court_support' || actionType === 'poetry_resonance') {
    accepted = true;
    affinityDelta = Math.round(22 * compat.mult);
    message = `因「${payload.deed || '事上见真章'}」（${compat.label}），与${target.name}情谊日笃。`;
  } else {
    affinityDelta = Math.round(10 * compat.mult);
    message = `与${target.name}论世情风月（${compat.label}）。`;
  }

  const nextPoints = Math.max(0, Math.min(100, prevPoints + affinityDelta));
  target.met = true;
  target.bondPoints = nextPoints;
  target.affinity = nextPoints;
  const newTier = resolveRelationTierFromPoints(nextPoints, true);
  target.relationTier = newTier;
  const tierMeta = getRelationTierMeta(newTier);

  // 派系涟漪：救助/声援主战清流则同派系同敬、对立主和派同步警觉降好感
  if (actionType === 'battlefield_rescue' || actionType === 'court_support') {
    const rivalClique = CLIQUE_RIVALS[target.factionClique];
    for (const other of Object.values(worldSim.roster.characters)) {
      if (other.id === target.id) continue;
      if (other.factionClique === target.factionClique) {
        other.affinity = Math.min(100, (other.affinity || 30) + 6);
        other.bondPoints = Math.min(100, (other.bondPoints ?? other.affinity) + 6);
        if (other.met) other.relationTier = resolveRelationTierFromPoints(other.bondPoints, true);
      } else if (rivalClique && other.factionClique === rivalClique) {
        other.affinity = Math.max(0, (other.affinity || 30) - 5);
        other.bondPoints = Math.max(0, (other.bondPoints ?? other.affinity) - 5);
        if (other.met) other.relationTier = resolveRelationTierFromPoints(other.bondPoints, true);
      }
    }
  }

  // SPEC-141: 废除 >= 80 一刀切，唯有升至顶阶「亲爱（5/5 全亮）」且非行贿，方可永久金印启封主人公札
  if (newTier >= 5 && actionType !== 'bribe_gold') {
    unlockedCardId = target.id;
    const alreadyUnlocked = worldSim.unlockedCards instanceof Set
      ? worldSim.unlockedCards.has(target.id)
      : Array.isArray(worldSim.unlockedCards) && worldSim.unlockedCards.includes(target.id);
    if (!alreadyUnlocked) {
      goldenSealUnlocked = true;
      if (worldSim.unlockedCards instanceof Set) {
        worldSim.unlockedCards.add(target.id);
      } else if (Array.isArray(worldSim.unlockedCards)) {
        worldSim.unlockedCards.push(target.id);
      }
    }
  }

  return {
    accepted,
    targetId,
    affinity: target.affinity,
    bondPoints: target.bondPoints,
    affinityDelta,
    compatibility: compat,
    oldTier,
    relationTier: newTier,
    relationLabel: tierMeta.label,
    tierUp: newTier > oldTier,
    goldenSealUnlocked,
    unlockedCardId,
    message
  };
}

/**
 * 贯文同尺精确修约（1.000 贯 = 1000 文青铜足陌钱）
 */
export function roundSongGuan(value) {
  return Math.round((Number(value) || 0) * 1000) / 1000;
}

/**
 * 宋代真实贯文同尺货币显示（<1 贯自动以文呈现，>=1 贯按贯/贯文呈现，终结 100 倍伪汇率跳变）
 */
export function formatSongCurrency(guanValue, { preferGuanWhenZero = false } = {}) {
  const totalWen = Math.max(0, Math.round((Number(guanValue) || 0) * 1000));
  if (totalWen === 0) return preferGuanWhenZero ? '0贯' : '0文';
  if (totalWen < 1000) return `${totalWen}文`;
  const guan = Math.floor(totalWen / 1000);
  const remWen = totalWen % 1000;
  if (remWen === 0 || guan >= 10) return `${Math.round(totalWen / 1000)}贯`;
  return `${guan}贯${remWen}文`;
}

/**
 * 公私两本账与幕僚委任代管
 */
export function createLedger(initialPersonal = 1200, initialPublic = 8000) {
  return {
    personalPurse: roundSongGuan(initialPersonal),
    publicTreasury: roundSongGuan(initialPublic),
    armyLoyalty: 70,
    steward: null,
    transactions: []
  };
}

export function transferLedgerFunds(ledger, action, amount, meta = {}) {
  const amt = Math.max(0, Number(amount) || 0);
  if (amt <= 0) throw new Error('账目金额必须大于 0');

  if (action === 'subsidize_army') {
    if (ledger.personalPurse < amt) throw new Error('私囊交子不足，无法贴补三军');
    ledger.personalPurse -= amt;
    ledger.publicTreasury += amt;
    const loyaltyDelta = Math.min(25, Math.max(3, Math.round(amt / 80)));
    ledger.armyLoyalty = Math.min(100, ledger.armyLoyalty + loyaltyDelta);
    ledger.transactions.push({ action, amt, date: meta.date || '', note: '倾私囊贴补三军' });
    return { ok: true, armyLoyaltyDelta: loyaltyDelta, evidenceCreated: null };
  }

  if (action === 'embezzle_public') {
    if (ledger.publicTreasury < amt) throw new Error('公库军饷不足');
    ledger.publicTreasury -= amt;
    ledger.personalPurse += amt;
    ledger.armyLoyalty = Math.max(0, ledger.armyLoyalty - Math.min(20, Math.max(2, Math.round(amt / 100))));

    // 铁律：贪墨必在世间埋下一张真实可查获的【贪墨实证把柄牌】
    const evidence = {
      id: `ev_embezzle_${Date.now()}_${ledger.transactions.length + 1}`,
      targetId: meta.actorId || 'unknown_official',
      offenseType: 'embezzlement',
      nodeId: meta.nodeId || 'linan',
      date: meta.date || '1134-06-01',
      amount: amt,
      evidenceText: `${meta.date || '近日'}于${meta.nodeId || '帅司'}挪用公库军饷 ${amt} 贯入私囊账册原件`,
      deterrencePower: Math.min(40, Math.max(15, Math.round(amt / 30))),
      consumed: false
    };
    if (Array.isArray(meta.evidencePool)) {
      meta.evidencePool.push(evidence);
    }
    ledger.transactions.push({ action, amt, date: meta.date || '', note: '挪公款入私囊（已留实证）' });
    return { ok: true, armyLoyaltyDelta: -5, evidenceCreated: evidence };
  }

  throw new Error(`未知账目动作: ${action}`);
}

export function delegateSteward(ledger, stewardId, { monthlyTradeNet = 240, monthlyFarmGrain = 300 } = {}) {
  ledger.steward = { stewardId, monthlyTradeNet, monthlyFarmGrain };
  return ledger.steward;
}

export function settleDelegatedIncome(ledger) {
  if (!ledger.steward) return { personalDelta: 0, publicDelta: 0 };
  const personalDelta = ledger.steward.monthlyTradeNet;
  const publicDelta = ledger.steward.monthlyFarmGrain;
  ledger.personalPurse += personalDelta;
  ledger.publicTreasury += publicDelta;
  ledger.transactions.push({
    action: 'steward_auto_settle',
    amt: personalDelta + publicDelta,
    note: `幕僚 ${ledger.steward.stewardId} 代管商队与军屯结算`
  });
  return { personalDelta, publicDelta };
}
