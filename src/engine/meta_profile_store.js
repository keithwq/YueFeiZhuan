/**
 * SPEC-120: 跨周目元宝鉴（人物札收集册 / 《宋史·列传》归档 / 雅乐记忆）与五槽位《行旅卷宗簿》
 * 零外部依赖，兼容浏览器 localStorage 与 Node 进程内内存回退存储
 */
import { CHRONICLE_CHARACTERS, SCENARIO_DEFS, resolveCharacterForScenario } from '../data/chronicle_characters.js';
import { NODE_MAP, resolveNodeMapName } from '../data/corridor_15_nodes.js';
import { getRelationTierMeta } from '../data/song_treasures_and_affinity.js';
import { deserializeSaveV1, serializeSaveV1 } from './legacy_succession_and_save.js';

export const META_STORAGE_KEY = 'yuefei_shanhe_meta_v1';
export const SAVE_SLOT_PREFIX = 'yuefei_shanhe_slot_v1:';
export const SAVE_SLOT_IDS = Object.freeze(['auto', 'slot_1', 'slot_2', 'slot_3', 'slot_4']);

export const SAVE_SLOT_LABELS = Object.freeze({
  auto: '自动封存卷',
  slot_1: '甲字第一卷',
  slot_2: '乙字第二卷',
  slot_3: '丙字第三卷',
  slot_4: '丁字第四卷'
});

/**
 * 对标《太阁 V》渐进式时代画卷：双首发史实剧本即开即玩，远期时代明示集札启封奔头
 */
export const ERA_PROGRESSION_SCROLLS = Object.freeze([
  {
    id: '1126_jingkang',
    seal: '靖康',
    year: 1126,
    title: '靖康元年 · 潜龙在渊',
    tagline: '金骑南窥东京，老帅宗泽坐镇危城；寒门白身与天下豪杰初入乱世。',
    playableNow: true,
    requiredCards: 0
  },
  {
    id: '1134_shaoxing',
    seal: '绍兴',
    year: 1134,
    title: '绍兴四年 · 气吞襄汉',
    tagline: '鄂州开府厉兵背嵬，前线北伐与行在朝局双线博弈。',
    playableNow: true,
    requiredCards: 0
  },
  {
    id: '1130_jianyan',
    seal: '建炎',
    year: 1130,
    title: '建炎四年 · 桴鼓锁江',
    tagline: '搜山检海危局未解，黄天荡桴鼓震江四十八日。',
    playableNow: false,
    requiredCards: 12
  },
  {
    id: '1140_yancheng',
    seal: '郾城',
    year: 1140,
    title: '绍兴十年 · 朱仙雷动',
    tagline: '背嵬铁骑大破拐子马，直面十二道金牌生死抉择。',
    playableNow: false,
    requiredCards: 20
  },
  {
    id: 'all_stars_shanhe',
    seal: '群英',
    year: 1136,
    title: '千里江山 · 群英同卷',
    tagline: '跨越生卒藩篱，宗泽、岳飞、李清照、辛弃疾共聚一堂。',
    playableNow: false,
    requiredCards: 30
  }
]);

const DEFAULT_STARTER_CARDS = Object.freeze([
  'yue_fei',
  'zong_ze',
  'liang_hongyu',
  'li_qingzhao',
  'wanyan_zongbi',
  'song_wusao',
  'liang_xing',
  'zhou_tong'
]);

const fallbackMemoryStore = createMemoryStorage();

export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    }
  };
}

export function resolveActiveStorage(explicitStorage = null) {
  if (explicitStorage && typeof explicitStorage.getItem === 'function') return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const probeKey = '__yf_probe__';
      globalThis.localStorage.setItem(probeKey, '1');
      globalThis.localStorage.removeItem(probeKey);
      return globalThis.localStorage;
    }
  } catch {
    // 隐私模式或 Node 环境自动回退进程内存储
  }
  return fallbackMemoryStore;
}

export function loadMetaProfile(explicitStorage = null) {
  const store = resolveActiveStorage(explicitStorage);
  let parsed = null;
  try {
    const raw = store.getItem(META_STORAGE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  const hasExplicitTierMap = Boolean(parsed && parsed.cardTierByChar && typeof parsed.cardTierByChar === 'object');
  const rawTiers = hasExplicitTierMap ? parsed.cardTierByChar : {};
  const cardTierByChar = {};
  for (const [cid, t] of Object.entries(rawTiers)) {
    if (!cid || String(cid).startsWith('custom_')) continue;
    cardTierByChar[cid] = Math.max(0, Math.min(5, Math.floor(Number(t) || 0)));
  }

  const savedUnlocked = Array.isArray(parsed?.unlockedCards) ? parsed.unlockedCards : [];
  const unlockedSet = new Set([
    ...DEFAULT_STARTER_CARDS,
    ...savedUnlocked
  ]);
  for (const [cid, t] of Object.entries(cardTierByChar)) {
    if (t >= 5) unlockedSet.add(cid);
  }
  // SPEC-155: 保留旧版无 cardTierByChar 存档的无损迁移，但严禁把 DEFAULT_STARTER_CARDS 强行伪造成满阶「亲爱 5/5」
  if (parsed && !hasExplicitTierMap) {
    for (const cid of savedUnlocked) {
      if (cid && !String(cid).startsWith('custom_')) {
        cardTierByChar[cid] = 5;
      }
    }
  } else {
    for (const cid of savedUnlocked) {
      if (cid && !String(cid).startsWith('custom_') && !DEFAULT_STARTER_CARDS.includes(cid)) {
        cardTierByChar[cid] = 5;
      }
    }
  }

  return {
    version: 1,
    audioEnabled: typeof parsed?.audioEnabled === 'boolean' ? parsed.audioEnabled : true,
    unlockedCards: [...unlockedSet],
    cardTierByChar,
    completedBiographies: Array.isArray(parsed?.completedBiographies) ? parsed.completedBiographies : [],
    lastPlayedSlotId: parsed?.lastPlayedSlotId || null
  };
}

export function saveMetaProfile(profile, explicitStorage = null) {
  const store = resolveActiveStorage(explicitStorage);
  const rawTiers = profile?.cardTierByChar && typeof profile.cardTierByChar === 'object' ? profile.cardTierByChar : {};
  const cardTierByChar = {};
  for (const [cid, t] of Object.entries(rawTiers)) {
    if (!cid || String(cid).startsWith('custom_')) continue;
    cardTierByChar[cid] = Math.max(0, Math.min(5, Math.floor(Number(t) || 0)));
  }
  const unlockedSet = new Set([...DEFAULT_STARTER_CARDS, ...(profile?.unlockedCards || [])]);
  for (const [cid, t] of Object.entries(cardTierByChar)) {
    if (t >= 5) unlockedSet.add(cid);
  }
  for (const cid of profile?.unlockedCards || []) {
    if (cid && !String(cid).startsWith('custom_') && !DEFAULT_STARTER_CARDS.includes(cid)) {
      cardTierByChar[cid] = 5;
    }
  }

  const normalized = {
    version: 1,
    audioEnabled: typeof profile?.audioEnabled === 'boolean' ? profile.audioEnabled : true,
    unlockedCards: [...unlockedSet],
    cardTierByChar,
    completedBiographies: Array.isArray(profile?.completedBiographies) ? profile.completedBiographies.slice(0, 24) : [],
    lastPlayedSlotId: profile?.lastPlayedSlotId || null
  };
  store.setItem(META_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function recordUnlockedCard(explicitStorage, charId) {
  if (!charId || String(charId).startsWith('custom_')) return loadMetaProfile(explicitStorage);
  const meta = loadMetaProfile(explicitStorage);
  meta.cardTierByChar = meta.cardTierByChar || {};
  const changed = !meta.unlockedCards.includes(charId) || (meta.cardTierByChar[charId] || 0) < 5;
  if (changed) {
    if (!meta.unlockedCards.includes(charId)) meta.unlockedCards.push(charId);
    meta.cardTierByChar[charId] = 5;
    return saveMetaProfile(meta, explicitStorage);
  }
  return meta;
}

/**
 * SPEC-141: 跨周目逐级点亮《群英宝鉴》收藏卡（0..5 阶），首次升至 5 阶（亲爱）自动永久启封主人公札
 */
export function recordCharacterCardTier(explicitStorage, charId, tier) {
  const meta = loadMetaProfile(explicitStorage);
  if (!charId || String(charId).startsWith('custom_')) {
    return { meta, upgraded: false, newlyUnlockedProtagonist: false, previousTier: 0, currentTier: 0 };
  }
  const clamped = Math.max(0, Math.min(5, Math.floor(Number(tier) || 0)));
  const prev = Math.max(0, Math.min(5, Number(meta.cardTierByChar?.[charId]) || 0));
  const next = Math.max(prev, clamped);
  const wasUnlocked = meta.unlockedCards.includes(charId);
  let newlyUnlockedProtagonist = false;

  if (next > prev || (next >= 5 && !wasUnlocked)) {
    meta.cardTierByChar = meta.cardTierByChar || {};
    meta.cardTierByChar[charId] = next;
    if (next >= 5 && !wasUnlocked) {
      meta.unlockedCards.push(charId);
      newlyUnlockedProtagonist = true;
    }
    const saved = saveMetaProfile(meta, explicitStorage);
    return {
      meta: saved,
      upgraded: next > prev,
      newlyUnlockedProtagonist,
      previousTier: prev,
      currentTier: next
    };
  }
  return {
    meta,
    upgraded: false,
    newlyUnlockedProtagonist: false,
    previousTier: prev,
    currentTier: prev
  };
}

export function getCharacterCardProgress(metaProfile, charId) {
  const meta = metaProfile || loadMetaProfile();
  const isStarter = DEFAULT_STARTER_CARDS.includes(charId);
  const inUnlocked = Array.isArray(meta.unlockedCards) && meta.unlockedCards.includes(charId);
  const rawTier = Math.max(0, Math.min(5, Number(meta.cardTierByChar?.[charId]) || 0));
  const tier = (inUnlocked && !isStarter) ? 5 : rawTier;
  const tierMeta = getRelationTierMeta(tier);
  return {
    charId,
    tier,
    tierLabel: tierMeta.label,
    isStarterProtagonist: isStarter,
    isProtagonistUnlocked: Boolean(isStarter || inUnlocked || tier >= 5),
    remainingTiers: Math.max(0, 5 - tier)
  };
}

export function recordBiographyEnding(explicitStorage, entry = {}) {
  const meta = loadMetaProfile(explicitStorage);
  meta.completedBiographies.unshift({
    heroName: entry.heroName || '无名豪杰',
    title: entry.title || '山河游侠',
    scenarioId: entry.scenarioId || '1126_jingkang',
    year: entry.year || 1126,
    recordedAt: new Date().toISOString()
  });
  return saveMetaProfile(meta, explicitStorage);
}

export function setAudioPreference(explicitStorage, enabled) {
  const meta = loadMetaProfile(explicitStorage);
  meta.audioEnabled = Boolean(enabled);
  return saveMetaProfile(meta, explicitStorage);
}

/**
 * 合并剧本推荐主角与跨周目已解锁人物札，并严格执行该年代生卒在世过滤
 */
export function resolvePlayableProtagonistsForScenario(scenarioId = '1126_jingkang', metaProfile = null) {
  const scDef = SCENARIO_DEFS[scenarioId] || SCENARIO_DEFS['1126_jingkang'];
  const year = scDef.year;
  const meta = metaProfile || loadMetaProfile();
  const starterSet = new Set(scDef.starterProtagonists || []);
  const unlockedSet = new Set([...starterSet, ...(meta.unlockedCards || [])]);

  const orderedIds = [
    ...starterSet,
    ...[...unlockedSet].filter((id) => !starterSet.has(id))
  ];

  const list = [];
  for (const cid of orderedIds) {
    const base = CHRONICLE_CHARACTERS.find((c) => c.id === cid);
    if (!base) continue;
    if (year < base.appearYear || year > base.deathYear) continue;
    const resolved = resolveCharacterForScenario(base, scenarioId);
    list.push({
      ...resolved,
      isRecommendedStarter: starterSet.has(cid),
      isCrossRunUnlocked: !starterSet.has(cid)
    });
  }
  return list;
}

/**
 * SPEC-141: 返回某年代当世全部群英（含已启封主角与未满阶正在点亮的角色进度），严守生卒年过滤
 */
export function resolveProtagonistRosterForScenario(scenarioId = '1126_jingkang', metaProfile = null) {
  const scDef = SCENARIO_DEFS[scenarioId] || SCENARIO_DEFS['1126_jingkang'];
  const year = scDef.year;
  const meta = metaProfile || loadMetaProfile();
  const starterSet = new Set(scDef.starterProtagonists || []);
  const unlockedSet = new Set([...starterSet, ...(meta.unlockedCards || [])]);

  const eraAll = [];
  for (const base of CHRONICLE_CHARACTERS) {
    if (year < base.appearYear || year > base.deathYear) continue;
    const resolved = resolveCharacterForScenario(base, scenarioId);
    const prog = getCharacterCardProgress(
      { ...meta, unlockedCards: [...unlockedSet] },
      base.id
    );
    eraAll.push({
      ...resolved,
      isRecommendedStarter: starterSet.has(base.id),
      isCrossRunUnlocked: prog.isProtagonistUnlocked && !starterSet.has(base.id),
      unlocked: prog.isProtagonistUnlocked,
      cardTier: prog.tier,
      tierLabel: prog.tierLabel,
      remainingTiers: prog.remainingTiers
    });
  }

  eraAll.sort((a, b) => {
    if (a.isRecommendedStarter !== b.isRecommendedStarter) return a.isRecommendedStarter ? -1 : 1;
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    if (b.cardTier !== a.cardTier) return b.cardTier - a.cardTier;
    return 0;
  });

  return {
    playable: eraAll.filter((h) => h.unlocked),
    lockedInProgress: eraAll.filter((h) => !h.unlocked),
    allEraHeroes: eraAll
  };
}

/**
 * 构建用于卷宗持久化的完整可还原快照（控制在 <500 KB SaveV1 协议内）
 */
export function extractSerializableRunSnapshot(gameState) {
  const playerChar = gameState.roster?.characters?.[gameState.playerId] || null;
  const customHeroSnapshot = playerChar && String(gameState.playerId).startsWith('custom_')
    ? { ...playerChar, unlockedDuelCards: [...(playerChar.unlockedDuelCards || [])] }
    : null;

  const affinityByChar = {};
  const relationByChar = {};
  const positionsByChar = {};
  if (gameState.roster?.characters) {
    for (const [cid, ch] of Object.entries(gameState.roster.characters)) {
      affinityByChar[cid] = ch.affinity;
      relationByChar[cid] = {
        bondPoints: Number.isFinite(ch.bondPoints) ? ch.bondPoints : (Number(ch.affinity) || 30),
        relationTier: Number(ch.relationTier) || 0,
        met: Boolean(ch.met)
      };
      positionsByChar[cid] = ch.positions;
    }
  }

  return {
    scenarioId: gameState.scenarioId || '1126_jingkang',
    year: gameState.year || gameState.world?.year || 1126,
    playerId: gameState.playerId || 'yue_fei',
    customHeroSnapshot,
    playerSkills: playerChar?.skills ? { ...playerChar.skills } : null,
    careerTier: gameState.careerTier || 1,
    merit: gameState.merit || 0,
    stamina: gameState.stamina ?? 100,
    prologue: gameState.prologue ? { ...gameState.prologue } : { act: 'completed', completed: true, moneyReceived: true, cabinetUnlocked: true },
    world: gameState.world
      ? {
          year: gameState.world.year,
          month: gameState.world.month,
          day: gameState.world.day,
          totalDaysElapsed: gameState.world.totalDaysElapsed || 0,
          phaseIndex: gameState.world.phaseIndex ?? 1,
          phase: gameState.world.phase || 'day',
          weather: gameState.world.weather || 'clear',
          playerLocation: { ...(gameState.world.playerLocation || { nodeId: 'kaifeng', inTransit: false }) },
          nodeProsperityById: gameState.world.nodes
            ? Object.fromEntries(Object.entries(gameState.world.nodes).map(([k, v]) => [k, v.prosperity]))
            : {}
        }
      : null,
    ledger: gameState.ledger,
    supplies: gameState.supplies,
    regiments: gameState.regiments || [],
    court: gameState.court || null,
    leverageBag: gameState.leverageBag || [],
    ownedProperties: gameState.ownedProperties || {},
    activeCases: gameState.activeCases || {},
    completedCases: gameState.completedCases || [],
    heirlooms: gameState.heirlooms || [],
    pouch: gameState.pouch
      ? {
          items: (gameState.pouch.items || []).map((it) => ({ ...it })),
          equipped: { ...(gameState.pouch.equipped || { weapon: null, armor: null }) },
          appliedEquipBonuses: {
            weapon: { ...(gameState.pouch.appliedEquipBonuses?.weapon || {}) },
            armor: { ...(gameState.pouch.appliedEquipBonuses?.armor || {}) }
          },
          unseenCount: Number(gameState.pouch.unseenCount) || 0,
          nextDuelResolveBonus: Number(gameState.pouch.nextDuelResolveBonus) || 0
        }
      : null,
    signatureCards: gameState.signatureCards || [],
    deckLoadout: gameState.deckLoadout || null,
    unlockedCards: gameState.unlockedCards instanceof Set ? [...gameState.unlockedCards] : (gameState.unlockedCards || []),
    affinityByChar,
    relationByChar,
    positionsByChar,
    customNpcs: gameState.customNpcs || [],
    customCases: gameState.customCases || [],
    customCards: gameState.customCards || [],
    ugc: gameState.ugc || null,
    debateWins: gameState.debateWins || 0
  };
}

export function saveGameToSlot(explicitStorage, slotId, gameState, summaryMeta = {}) {
  if (!SAVE_SLOT_IDS.includes(slotId)) {
    throw new Error(`非法卷宗槽位: ${slotId}`);
  }
  const store = resolveActiveStorage(explicitStorage);
  const snapshot = extractSerializableRunSnapshot(gameState);
  const saveEnvelopeStr = serializeSaveV1(snapshot);

  const scDef = SCENARIO_DEFS[snapshot.scenarioId] || SCENARIO_DEFS['1126_jingkang'];
  const inPrologue = Boolean(snapshot.prologue && snapshot.prologue.act !== 'completed');
  const locId = snapshot.world?.playerLocation?.nodeId || (inPrologue ? 'xiangzhou' : 'kaifeng');
  const resolvedLocName = inPrologue
    ? '汤阴'
    : (NODE_MAP[locId] ? resolveNodeMapName(NODE_MAP[locId], snapshot.scenarioId) : locId);
  const record = {
    slotId,
    slotLabel: SAVE_SLOT_LABELS[slotId] || slotId,
    savedAt: new Date().toISOString(),
    summary: {
      heroName: summaryMeta.heroName || snapshot.playerId,
      postTitle: summaryMeta.postTitle || '行脚入世',
      nodeName: inPrologue ? '汤阴' : (summaryMeta.nodeName || resolvedLocName || '中原'),
      eraDateLabel: summaryMeta.eraDateLabel || `${snapshot.year}年`,
      scenarioTitle: scDef.title,
      careerTier: snapshot.careerTier
    },
    envelope: saveEnvelopeStr
  };

  store.setItem(`${SAVE_SLOT_PREFIX}${slotId}`, JSON.stringify(record));
  const meta = loadMetaProfile(store);
  for (const cid of snapshot.unlockedCards || []) {
    if (cid && !String(cid).startsWith('custom_') && !meta.unlockedCards.includes(cid)) {
      meta.unlockedCards.push(cid);
    }
  }
  meta.lastPlayedSlotId = slotId;
  saveMetaProfile(meta, store);

  return { ok: true, slotId, summary: record.summary, envelope: saveEnvelopeStr };
}

export function loadGameFromSlot(explicitStorage, slotId) {
  if (!SAVE_SLOT_IDS.includes(slotId)) {
    return { ok: false, error: `未知卷宗槽位: ${slotId}` };
  }
  const store = resolveActiveStorage(explicitStorage);
  const raw = store.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
  if (!raw) {
    return { ok: false, error: '该卷宗槽位尚无封存记录' };
  }
  try {
    const record = JSON.parse(raw);
    const res = deserializeSaveV1(record.envelope);
    if (!res.ok) return res;
    return {
      ok: true,
      slotId,
      summary: record.summary,
      savedAt: record.savedAt,
      data: res.data
    };
  } catch (err) {
    return { ok: false, error: `读取卷宗失败: ${err.message}` };
  }
}

export function listSaveSlots(explicitStorage = null) {
  const store = resolveActiveStorage(explicitStorage);
  return SAVE_SLOT_IDS.map((slotId) => {
    const raw = store.getItem(`${SAVE_SLOT_PREFIX}${slotId}`);
    if (!raw) {
      return {
        slotId,
        slotLabel: SAVE_SLOT_LABELS[slotId],
        occupied: false,
        savedAt: null,
        summary: null
      };
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        slotId,
        slotLabel: SAVE_SLOT_LABELS[slotId],
        occupied: true,
        savedAt: parsed.savedAt,
        summary: parsed.summary
      };
    } catch {
      return {
        slotId,
        slotLabel: SAVE_SLOT_LABELS[slotId],
        occupied: false,
        savedAt: null,
        summary: null
      };
    }
  });
}
