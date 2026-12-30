/**
 * SPEC-141: 随身「锦囊」实体宝物状态机、坊市名物购销、人物环状相性五阶关系与按相性赠礼引擎
 */
import {
  COMPATIBILITY_BANDS,
  LEGACY_HEIRLOOM_TO_ITEM_ID,
  MARKET_STOCK_BY_NODE,
  RARITY_META,
  RELATION_TIERS,
  SONG_TREASURES,
  TASTE_LABELS_ZH,
  TREASURE_BY_ID,
  TREASURE_CATEGORIES,
  computeCircularAffinityDistance,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveCharacterAffinityCode,
  resolveCharacterFavoriteTastes,
  resolveRelationTierFromPoints
} from '../data/song_treasures_and_affinity.js';
import { CARD_BY_ID } from '../data/duel_cards_and_fields.js';
import {
  formatSongCurrency,
  gainCultivation,
  roundSongGuan
} from './character_career_and_ledger.js';
import { recordCharacterCardTier } from './meta_profile_store.js';

export {
  computeCircularAffinityDistance,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveCharacterAffinityCode,
  resolveCharacterFavoriteTastes,
  resolveRelationTierFromPoints
};

const SKILL_ZH_SHORT = Object.freeze({
  strategy: '兵略',
  martial: '武艺',
  governance: '政事',
  rhetoric: '辩才',
  commerce: '商算',
  craftMed: '医工',
  arts: '风雅',
  espionage: '谍略'
});

const CLIQUE_RIVALS = Object.freeze({
  war_hawks: 'peace_appeasers',
  peace_appeasers: 'war_hawks',
  northern_court: 'war_hawks'
});

const TREASURE_ID_BY_NAME = Object.freeze(
  Object.fromEntries(SONG_TREASURES.map((t) => [t.name, t.id]))
);

function syncHeirloomsFromPouch(gameState) {
  if (!gameState?.pouch) return;
  const names = [];
  for (const entry of gameState.pouch.items || []) {
    const def = TREASURE_BY_ID[entry.itemId];
    const label = entry.customName || def?.name || entry.itemId;
    if (label && !names.includes(label)) names.push(label);
  }
  gameState.heirlooms = names;
}

/**
 * 初始化或从旧纯文本 heirlooms 无损迁移至结构化随身锦囊 gameState.pouch
 */
export function ensurePouchState(gameState) {
  if (!gameState) return null;
  if (!gameState.pouch || typeof gameState.pouch !== 'object') {
    gameState.pouch = {
      items: [],
      equipped: { weapon: null, armor: null },
      appliedEquipBonuses: { weapon: {}, armor: {} },
      unseenCount: 0,
      nextDuelResolveBonus: 0
    };
  }
  const p = gameState.pouch;
  if (!Array.isArray(p.items)) p.items = [];
  if (!p.equipped || typeof p.equipped !== 'object') p.equipped = { weapon: null, armor: null };
  if (!p.appliedEquipBonuses || typeof p.appliedEquipBonuses !== 'object') {
    p.appliedEquipBonuses = { weapon: {}, armor: {} };
  }
  if (!p.appliedEquipBonuses.weapon) p.appliedEquipBonuses.weapon = {};
  if (!p.appliedEquipBonuses.armor) p.appliedEquipBonuses.armor = {};
  if (!Number.isFinite(p.unseenCount)) p.unseenCount = 0;
  if (!Number.isFinite(p.nextDuelResolveBonus)) p.nextDuelResolveBonus = 0;

  // 兼容旧纯文本 heirlooms：未入囊的旧文本信物自动转为结构化实体（同源名绝不重复派生 legacy_* 幽灵条目）
  if (Array.isArray(gameState.heirlooms) && gameState.heirlooms.length > 0) {
    for (const rawName of gameState.heirlooms) {
      if (!rawName || typeof rawName !== 'string') continue;
      const mappedId = LEGACY_HEIRLOOM_TO_ITEM_ID[rawName] || TREASURE_ID_BY_NAME[rawName];
      if (mappedId && TREASURE_BY_ID[mappedId]) {
        if (!p.items.some((x) => x.itemId === mappedId)) {
          p.items.push({
            uid: `itm_${mappedId}_legacy`,
            itemId: mappedId,
            qty: 1,
            acquiredDay: gameState.world?.totalDaysElapsed || 0,
            source: '旧卷随身信物',
            studied: false
          });
        }
      } else {
        const customId = `legacy_${rawName}`;
        if (!p.items.some((x) => x.itemId === customId || x.customName === rawName)) {
          p.items.push({
            uid: `itm_${Date.now()}_${p.items.length}`,
            itemId: customId,
            customName: rawName,
            qty: 1,
            acquiredDay: gameState.world?.totalDaysElapsed || 0,
            source: '随身信物',
            studied: false
          });
        }
      }
    }
  }
  syncHeirloomsFromPouch(gameState);
  return p;
}

export function resolveTreasureDefinition(entryOrId) {
  const id = typeof entryOrId === 'string' ? entryOrId : entryOrId?.itemId;
  if (id && TREASURE_BY_ID[id]) return TREASURE_BY_ID[id];
  const customName = typeof entryOrId === 'object' ? entryOrId?.customName : id;
  const fallbackArt = String(customName || '').includes('钱袋')
    ? './assets/items/item_supply_coin.webp'
    : (String(customName || '').includes('干粮') ? './assets/items/item_dried_ration.webp' : './assets/items/item_spy_cipher.webp');
  return {
    id: id || 'unknown_curio',
    name: customName || '旧藏信物',
    category: 'curio_talisman',
    rarity: 'common',
    sealChar: '物',
    artSrc: fallbackArt,
    priceGuan: 0.4,
    sellGuan: 0.2,
    tasteTag: 'jade_curio',
    description: '昔年行旅留存之随身信物。'
  };
}

export function addTreasureToPouch(gameState, itemId, { qty = 1, source = '', markUnseen = true, customName = '', unique = false } = {}) {
  const pouch = ensurePouchState(gameState);
  if (!pouch) return null;
  const count = Math.max(1, Math.floor(Number(qty) || 1));
  const def = TREASURE_BY_ID[itemId];
  const existing = pouch.items.find((x) => x.itemId === itemId);
  if (existing) {
    if (!unique) {
      existing.qty = (existing.qty || 1) + count;
    }
    if (source) existing.source = source;
  } else {
    pouch.items.push({
      uid: `itm_${itemId}_${Date.now()}_${pouch.items.length + 1}`,
      itemId,
      customName: def ? undefined : (customName || itemId),
      qty: count,
      acquiredDay: gameState.world?.totalDaysElapsed || 0,
      source: source || '行旅所得',
      studied: false
    });
  }
  if (markUnseen && (!existing || !unique)) {
    pouch.unseenCount = (pouch.unseenCount || 0) + count;
  }
  syncHeirloomsFromPouch(gameState);
  return {
    itemId,
    name: def?.name || customName || itemId,
    qty: count,
    def: resolveTreasureDefinition(itemId)
  };
}

function removeTreasureQuantity(gameState, itemId, qty = 1) {
  const pouch = ensurePouchState(gameState);
  const idx = pouch.items.findIndex((x) => x.itemId === itemId);
  if (idx < 0) return false;
  const entry = pouch.items[idx];
  const nextQty = (entry.qty || 1) - qty;
  if (nextQty <= 0) {
    if (pouch.equipped.weapon === itemId) unequipTreasure(gameState, 'weapon');
    if (pouch.equipped.armor === itemId) unequipTreasure(gameState, 'armor');
    pouch.items.splice(idx, 1);
  } else {
    entry.qty = nextQty;
  }
  syncHeirloomsFromPouch(gameState);
  return true;
}

export function markPouchSeen(gameState) {
  const pouch = ensurePouchState(gameState);
  if (pouch) pouch.unseenCount = 0;
}

/**
 * 汇总已佩带兵刃甲胄提供的 1v1 实战增益（气势上限 / 威力 / 破势）
 */
export function computeEquipmentCombatBonuses(gameState) {
  const pouch = ensurePouchState(gameState);
  const out = { maxResolveBonus: 0, powerBonus: 0, postureBonus: 0 };
  if (!pouch) return out;
  for (const slot of ['weapon', 'armor']) {
    const itemId = pouch.equipped?.[slot];
    if (!itemId) continue;
    const def = TREASURE_BY_ID[itemId];
    if (!def?.duelBonuses) continue;
    out.maxResolveBonus += Number(def.duelBonuses.maxResolve) || 0;
    out.powerBonus += Number(def.duelBonuses.power) || 0;
    out.postureBonus += Number(def.duelBonuses.posture) || 0;
  }
  return out;
}

/**
 * 佩带兵刃/甲胄：采用 appliedEquipBonuses[slot] 可逆差值增减主角七艺，任意换装/卸空零漂移
 */
export function equipTreasure(gameState, itemId) {
  const pouch = ensurePouchState(gameState);
  const def = TREASURE_BY_ID[itemId];
  if (!def || def.category !== 'weapon_armor' || !def.slot) {
    return { ok: false, reason: '此物并非可佩带之兵刃或甲胄' };
  }
  if (!pouch.items.some((x) => x.itemId === itemId)) {
    return { ok: false, reason: '锦囊中尚未藏有此器物' };
  }
  const slot = def.slot;
  const player = gameState.roster?.characters?.[gameState.playerId];
  const transitions = [];

  if (pouch.equipped[slot] === itemId) {
    return { ok: true, slot, alreadyEquipped: true, transitions: [], narrative: `已佩带「${def.name}」。` };
  }

  // 先撤回旧佩带槽位的精确差值
  const prevApplied = pouch.appliedEquipBonuses[slot] || {};
  if (player?.skills) {
    for (const [sk, delta] of Object.entries(prevApplied)) {
      if (typeof player.skills[sk] === 'number') {
        player.skills[sk] = Math.max(0, player.skills[sk] - Number(delta || 0));
      }
    }
  }

  // 再叠加新佩带槽位的精确差值并记录
  const nextApplied = {};
  if (player?.skills && def.statBonuses) {
    for (const [sk, delta] of Object.entries(def.statBonuses)) {
      if (typeof player.skills[sk] === 'number' && delta) {
        const before = player.skills[sk];
        const actual = Math.min(120, before + delta) - before;
        player.skills[sk] = before + actual;
        nextApplied[sk] = actual;
        transitions.push({
          label: SKILL_ZH_SHORT[sk] || sk,
          before: `${before}`,
          after: `${player.skills[sk]}`,
          tone: 'gold'
        });
      }
    }
  }

  pouch.equipped[slot] = itemId;
  pouch.appliedEquipBonuses[slot] = nextApplied;

  const bonusSummary = transitions.map((t) => `${t.label} ${t.before} ➔ ${t.after}`).join(' · ');
  return {
    ok: true,
    slot,
    itemId,
    transitions,
    narrative: `已佩带「${def.name}」${bonusSummary ? `（${bonusSummary}）` : ''}！`
  };
}

export function unequipTreasure(gameState, slot) {
  const pouch = ensurePouchState(gameState);
  if (slot !== 'weapon' && slot !== 'armor') {
    return { ok: false, reason: '未知佩带槽位' };
  }
  const curId = pouch.equipped[slot];
  if (!curId) return { ok: true, slot, transitions: [], narrative: '该槽位本未佩带器物。' };

  const def = TREASURE_BY_ID[curId];
  const player = gameState.roster?.characters?.[gameState.playerId];
  const prevApplied = pouch.appliedEquipBonuses[slot] || {};
  const transitions = [];

  if (player?.skills) {
    for (const [sk, delta] of Object.entries(prevApplied)) {
      if (typeof player.skills[sk] === 'number' && delta) {
        const before = player.skills[sk];
        player.skills[sk] = Math.max(0, before - Number(delta));
        transitions.push({
          label: SKILL_ZH_SHORT[sk] || sk,
          before: `${before}`,
          after: `${player.skills[sk]}`,
          tone: 'amber'
        });
      }
    }
  }

  pouch.equipped[slot] = null;
  pouch.appliedEquipBonuses[slot] = {};
  return {
    ok: true,
    slot,
    transitions,
    narrative: `已卸下「${def?.name || curId}」收归锦囊。`
  };
}

/**
 * 灯下研习兵书秘谱：真实跃迁七艺修为或顿悟解封秘技札
 */
export function studyManualTreasure(gameState, itemId) {
  const pouch = ensurePouchState(gameState);
  const def = TREASURE_BY_ID[itemId];
  if (!def || def.category !== 'manual_scroll') {
    return { ok: false, reason: '此物非可研习之兵书秘谱' };
  }
  if (!pouch.items.some((x) => x.itemId === itemId)) {
    return { ok: false, reason: '锦囊中未藏此书卷' };
  }
  const player = gameState.roster?.characters?.[gameState.playerId];
  if (!player) return { ok: false, reason: '主角状态缺失' };

  const transitions = [];
  const rewards = def.studyRewards || {};
  let unlockedCardId = null;

  if (rewards.skills) {
    for (const [sk, delta] of Object.entries(rewards.skills)) {
      const before = player.skills[sk] ?? 60;
      const after = gainCultivation(player, sk, delta, `灯下研习「${def.name}」`);
      transitions.push({ label: SKILL_ZH_SHORT[sk] || sk, before: `${before}`, after: `${after}`, tone: 'gold' });
    }
  }

  if (rewards.unlockCardId && CARD_BY_ID[rewards.unlockCardId]) {
    const cid = rewards.unlockCardId;
    const bag = gameState.unlockedCards;
    const hasInGame = bag instanceof Set ? bag.has(cid) : Array.isArray(bag) && bag.includes(cid);
    const hasOnPlayer = player.unlockedDuelCards instanceof Set
      ? player.unlockedDuelCards.has(cid)
      : Array.isArray(player.unlockedDuelCards) && player.unlockedDuelCards.includes(cid);
    if (!hasInGame || !hasOnPlayer) {
      unlockedCardId = cid;
      if (bag instanceof Set) bag.add(cid);
      else if (Array.isArray(bag) && !bag.includes(cid)) bag.push(cid);
      if (player.unlockedDuelCards instanceof Set) player.unlockedDuelCards.add(cid);
      else {
        player.unlockedDuelCards = new Set([...(player.unlockedDuelCards || []), cid]);
      }
      transitions.push({ label: '秘技顿悟', before: '未启', after: CARD_BY_ID[cid].name, tone: 'cinnabar' });
    } else if (rewards.fallbackSkillBonus) {
      for (const [sk, delta] of Object.entries(rewards.fallbackSkillBonus)) {
        const before = player.skills[sk] ?? 60;
        const after = gainCultivation(player, sk, delta, `温故重研「${def.name}」`);
        transitions.push({ label: SKILL_ZH_SHORT[sk] || sk, before: `${before}`, after: `${after}`, tone: 'jade' });
      }
    }
  }

  removeTreasureQuantity(gameState, itemId, 1);
  const summary = transitions.map((t) => `${t.label} ${t.before} ➔ ${t.after}`).join(' · ');
  return {
    ok: true,
    itemId,
    unlockedCardId,
    transitions,
    narrative: `灯下研透「${def.name}」：${summary}！`
  };
}

/**
 * 随时服用药石干粮：回复气力并可为下场 1v1 整备气势
 */
export function consumeMedicineTreasure(gameState, itemId) {
  const pouch = ensurePouchState(gameState);
  const def = TREASURE_BY_ID[itemId];
  if (!def || def.category !== 'medicine_ration') {
    return { ok: false, reason: '此物非可服用之药石干粮' };
  }
  if (!pouch.items.some((x) => x.itemId === itemId)) {
    return { ok: false, reason: '锦囊中已无此药石干粮' };
  }

  const eff = def.consumeEffects || {};
  const transitions = [];
  if (eff.stamina) {
    const before = gameState.stamina ?? 60;
    gameState.stamina = Math.min(100, before + eff.stamina);
    transitions.push({ label: '气力', before: `${before}`, after: `${gameState.stamina}`, tone: 'jade' });
  }
  if (eff.nextDuelResolve) {
    const beforeBonus = pouch.nextDuelResolveBonus || 0;
    pouch.nextDuelResolveBonus = Math.min(30, beforeBonus + eff.nextDuelResolve);
    transitions.push({ label: '战前气势', before: `+${beforeBonus}`, after: `+${pouch.nextDuelResolveBonus}`, tone: 'gold' });
  }

  removeTreasureQuantity(gameState, itemId, 1);
  const summary = transitions.map((t) => `${t.label} ${t.before} ➔ ${t.after}`).join(' · ');
  return {
    ok: true,
    itemId,
    transitions,
    narrative: `服用「${def.name}」，精神振奋（${summary}）！`
  };
}

/**
 * 上缴军符/敌印换取军府功勋
 */
export function turnInTalismanForMerit(gameState, itemId) {
  const pouch = ensurePouchState(gameState);
  const def = TREASURE_BY_ID[itemId];
  if (!def || !def.meritValue) {
    return { ok: false, reason: '此物非军府受缴换功之敌符军印' };
  }
  if (!pouch.items.some((x) => x.itemId === itemId)) {
    return { ok: false, reason: '锦囊中并无此军符' };
  }
  const before = Number(gameState.merit) || 0;
  gameState.merit = before + def.meritValue;
  removeTreasureQuantity(gameState, itemId, 1);
  const transitions = [{ label: '军门功勋', before: `${before}`, after: `${gameState.merit}`, tone: 'gold' }];
  return {
    ok: true,
    itemId,
    meritGain: def.meritValue,
    transitions,
    narrative: `将「${def.name}」呈缴军府勘验，录功勋 ${before} ➔ ${gameState.merit}！`
  };
}

/**
 * 于坊市变卖宝物换取贯文
 */
export function sellTreasureAtMarket(gameState, itemId) {
  const pouch = ensurePouchState(gameState);
  const entry = pouch.items.find((x) => x.itemId === itemId);
  if (!entry) return { ok: false, reason: '锦囊中未藏此物' };
  const def = resolveTreasureDefinition(entry);
  if (def.nonSellable || !def.sellGuan) {
    return { ok: false, reason: `「${def.name}」乃随身重物，不可市井售卖` };
  }
  const before = gameState.ledger?.personalPurse || 0;
  const gain = roundSongGuan(def.sellGuan);
  if (gameState.ledger) {
    gameState.ledger.personalPurse = roundSongGuan(before + gain);
  }
  removeTreasureQuantity(gameState, itemId, 1);
  const after = gameState.ledger?.personalPurse || gain;
  const transitions = [{ label: '私囊盘缠', before: formatSongCurrency(before), after: formatSongCurrency(after), tone: 'amber' }];
  return {
    ok: true,
    itemId,
    gainGuan: gain,
    transitions,
    narrative: `于坊市牙行售出「${def.name}」，入账 ${formatSongCurrency(gain)}（${formatSongCurrency(before)} ➔ ${formatSongCurrency(after)}）。`
  };
}

export function getMarketTreasureStock(gameState, nodeId = null) {
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  const ids = MARKET_STOCK_BY_NODE[nid] || MARKET_STOCK_BY_NODE.default;
  return ids.map((id) => TREASURE_BY_ID[id]).filter(Boolean);
}

export function buyTreasureAtMarket(gameState, nodeId, itemId) {
  const stock = getMarketTreasureStock(gameState, nodeId);
  const def = stock.find((t) => t.id === itemId) || TREASURE_BY_ID[itemId];
  if (!def || !def.priceGuan) {
    return { ok: false, reason: '此铺暂未陈列该件名物' };
  }
  const purse = gameState.ledger?.personalPurse || 0;
  if (purse < def.priceGuan) {
    return {
      ok: false,
      reason: `私囊盘缠尚缺（需 ${formatSongCurrency(def.priceGuan)}，现有 ${formatSongCurrency(purse)}）`
    };
  }
  const before = purse;
  gameState.ledger.personalPurse = roundSongGuan(purse - def.priceGuan);
  addTreasureToPouch(gameState, def.id, { qty: 1, source: '坊市购得', markUnseen: true });
  const transitions = [
    { label: '私囊盘缠', before: formatSongCurrency(before), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'amber' }
  ];
  return {
    ok: true,
    itemId: def.id,
    item: def,
    transitions,
    narrative: `购入「${def.name}」收入随身锦囊（花费 ${formatSongCurrency(def.priceGuan)}）。`
  };
}

/**
 * 确保人物具备完整的五阶关系与环状相性状态
 */
export function ensureCharacterRelationState(charObj) {
  if (!charObj) return { bondPoints: 0, relationTier: 0, met: false, affinityCode: 20, favoriteTastes: ['tea_wine', 'classics_books'] };
  if (!Number.isInteger(charObj.affinityCode)) {
    charObj.affinityCode = resolveCharacterAffinityCode(charObj);
  }
  if (!Array.isArray(charObj.favoriteTastes) || charObj.favoriteTastes.length === 0) {
    charObj.favoriteTastes = [...resolveCharacterFavoriteTastes(charObj)];
  }
  if (!Number.isFinite(charObj.bondPoints)) {
    charObj.bondPoints = Number.isFinite(charObj.affinity) ? charObj.affinity : 30;
  }
  if (typeof charObj.met !== 'boolean') {
    charObj.met = Boolean((charObj.relationTier || 0) > 0);
  }
  charObj.relationTier = resolveRelationTierFromPoints(charObj.bondPoints, charObj.met);
  return {
    bondPoints: charObj.bondPoints,
    relationTier: charObj.relationTier,
    tierLabel: getRelationTierMeta(charObj.relationTier).label,
    met: charObj.met,
    affinityCode: charObj.affinityCode,
    favoriteTastes: charObj.favoriteTastes
  };
}

/**
 * 推进指定人物的五阶关系并同步跨周目《群英宝鉴》逐级点亮阶位；首次升至 5 阶「亲爱」金印启封主人公札
 */
export function advanceCharacterRelation(
  gameState,
  targetId,
  rawDelta,
  { reason = '', allowGoldenUnlock = true, applyCliqueRipple = false, storage = null } = {}
) {
  const target = gameState?.roster?.characters?.[targetId];
  if (!target) {
    // 支持非 40 人表内的常驻亲随（如吉倩）
    const retMember = gameState?.retinue?.members?.[targetId];
    if (retMember) {
      const prevL = Number(retMember.loyalty) || 80;
      const oldTier = resolveRelationTierFromPoints(prevL, true);
      retMember.loyalty = Math.max(0, Math.min(100, prevL + Math.round(rawDelta)));
      const newTier = resolveRelationTierFromPoints(retMember.loyalty, true);
      return {
        ok: true,
        targetId,
        isRetinueOnly: true,
        bondBefore: prevL,
        bondAfter: retMember.loyalty,
        oldTier,
        newTier,
        oldTierLabel: getRelationTierMeta(oldTier).label,
        newTierLabel: getRelationTierMeta(newTier).label,
        tierLabel: getRelationTierMeta(newTier).label,
        tierUp: newTier > oldTier,
        goldenSealUnlocked: false,
        unlockedCardId: null
      };
    }
    return { ok: false, reason: `未在花名册中找到人物: ${targetId}` };
  }

  ensureCharacterRelationState(target);
  const bondBefore = target.bondPoints;
  const oldTier = target.relationTier;
  target.met = true;
  target.bondPoints = Math.max(0, Math.min(100, bondBefore + Math.round(rawDelta)));
  target.affinity = target.bondPoints;
  const newTier = resolveRelationTierFromPoints(target.bondPoints, true);
  target.relationTier = newTier;

  if (applyCliqueRipple && rawDelta > 0) {
    const rival = CLIQUE_RIVALS[target.factionClique];
    for (const other of Object.values(gameState.roster.characters)) {
      if (other.id === target.id) continue;
      if (other.factionClique === target.factionClique) {
        other.bondPoints = Math.min(100, (other.bondPoints ?? other.affinity ?? 30) + 4);
        other.affinity = other.bondPoints;
        if (other.met) other.relationTier = resolveRelationTierFromPoints(other.bondPoints, true);
      } else if (rival && other.factionClique === rival) {
        other.bondPoints = Math.max(0, (other.bondPoints ?? other.affinity ?? 30) - 3);
        other.affinity = other.bondPoints;
        if (other.met) other.relationTier = resolveRelationTierFromPoints(other.bondPoints, true);
      }
    }
  }

  // 同步跨周目《群英宝鉴》逐级点亮（若允许金印启封且达 5 阶则永久解锁新主角）
  const recordTier = allowGoldenUnlock ? newTier : Math.min(4, newTier);
  const metaStep = recordCharacterCardTier(storage, targetId, recordTier);
  let goldenSealUnlocked = false;
  let unlockedCardId = null;

  if (allowGoldenUnlock && newTier >= 5) {
    unlockedCardId = targetId;
    const hadInRun = gameState.unlockedCards instanceof Set
      ? gameState.unlockedCards.has(targetId)
      : Array.isArray(gameState.unlockedCards) && gameState.unlockedCards.includes(targetId);
    if (!hadInRun) {
      if (gameState.unlockedCards instanceof Set) gameState.unlockedCards.add(targetId);
      else if (Array.isArray(gameState.unlockedCards)) gameState.unlockedCards.push(targetId);
    }
    if (metaStep.newlyUnlockedProtagonist || !hadInRun) {
      goldenSealUnlocked = true;
    }
  }

  return {
    ok: true,
    targetId,
    bondBefore,
    bondAfter: target.bondPoints,
    oldTier,
    newTier,
    oldTierLabel: getRelationTierMeta(oldTier).label,
    newTierLabel: getRelationTierMeta(newTier).label,
    tierLabel: getRelationTierMeta(newTier).label,
    tierUp: newTier > oldTier,
    cardUpgraded: metaStep.upgraded,
    goldenSealUnlocked,
    unlockedCardId,
    reason
  };
}

/**
 * 随身锦囊按相性挑宝相赠：结合「送礼分人 × 环状相性倍率 × 投其所好倍率 × 器物品阶」逐阶升至「亲爱 5/5」
 */
export function giftTreasureToCharacter(gameState, targetId, itemId, { storage = null } = {}) {
  const pouch = ensurePouchState(gameState);
  const entry = pouch.items.find((x) => x.itemId === itemId);
  if (!entry) return { ok: false, reason: '锦囊中未藏有该宝物' };
  const def = resolveTreasureDefinition(entry);
  if (def.nonGiftable) {
    return { ok: false, reason: `「${def.name}」乃军中契据重物，不可作私礼相赠` };
  }

  const player = gameState.roster?.characters?.[gameState.playerId];
  const target = gameState.roster?.characters?.[targetId] || gameState.retinue?.members?.[targetId];
  if (!target) return { ok: false, reason: `未寻见受礼人物: ${targetId}` };

  const compat = evaluateCharacterCompatibility(player, target);
  const favorites = resolveCharacterFavoriteTastes(target);
  const isFavorite = favorites.includes(def.tasteTag);
  const isCleanIntegrity = target.aspiration === 'northern_expedition' || target.aspiration === 'protect_people';

  // 铁律：送礼分人 —— 向北伐清流/恤民忠臣赠送金银重礼（bribe_gold）必遭拂袖斥退并扣情分
  if (def.tasteTag === 'bribe_gold' && isCleanIntegrity) {
    const rel = advanceCharacterRelation(gameState, targetId, -15, {
      reason: `以「${def.name}」行贿遭拒`,
      allowGoldenUnlock: false,
      storage
    });
    return {
      ok: true,
      accepted: false,
      itemId,
      itemName: def.name,
      targetId,
      targetName: target.name,
      compatibility: compat,
      isFavorite: false,
      oldTier: rel.oldTier,
      newTier: rel.newTier,
      tierLabel: rel.tierLabel,
      tierUp: false,
      goldenSealUnlocked: false,
      bondBefore: rel.bondBefore,
      bondAfter: rel.bondAfter,
      reactionLine: `「国难当头，岂可以阿堵物污我？请速速收回！」`,
      narrative: `${target.name}拂袖拒收「${def.name}」，神色微愠（清流不受金银重礼）。`
    };
  }

  const rarityInfo = RARITY_META[def.rarity] || RARITY_META.common;
  const tasteMult = isFavorite ? 1.5 : 1.0;
  const gain = Math.max(6, Math.round(rarityInfo.giftBase * compat.mult * tasteMult));

  removeTreasureQuantity(gameState, itemId, 1);
  const allowGolden = def.tasteTag !== 'bribe_gold';
  const rel = advanceCharacterRelation(gameState, targetId, gain, {
    reason: `赠宝「${def.name}」`,
    allowGoldenUnlock: allowGolden,
    applyCliqueRipple: isFavorite && gain >= 22,
    storage
  });

  const tasteLabel = TASTE_LABELS_ZH[def.tasteTag] || '雅物';
  const reactionLine = isFavorite
    ? `「竟是${def.name}！你竟深知我平生最爱${tasteLabel}，此情厚重，铭记肺腑！」`
    : compat.bandId === 'soulmate' || compat.bandId === 'kindred'
      ? `「君与我${compat.label}，承蒙惠赠${def.name}，谨拜领珍藏。」`
      : `「多谢厚意，这件${def.name}便先收下了。」`;

  const tierNote = rel.goldenSealUnlocked
    ? `关系登顶「亲爱」，金印启封获赠${target.name}主人公札！`
    : rel.tierUp
      ? `情谊升阶：${getRelationTierMeta(rel.oldTier).label} ➔ ${rel.tierLabel}！`
      : `当前关系：${rel.tierLabel}（${rel.newTier}/5）`;

  return {
    ok: true,
    accepted: true,
    itemId,
    itemName: def.name,
    targetId,
    targetName: target.name,
    compatibility: compat,
    isFavorite,
    gain,
    oldTier: rel.oldTier,
    newTier: rel.newTier,
    tierLabel: rel.tierLabel,
    tierUp: rel.tierUp,
    goldenSealUnlocked: rel.goldenSealUnlocked,
    unlockedCardId: rel.unlockedCardId,
    bondBefore: rel.bondBefore,
    bondAfter: rel.bondAfter,
    reactionLine,
    narrative: `赠予${target.name}「${def.name}」${isFavorite ? '（投其所好）' : ''}，${tierNote}`
  };
}
