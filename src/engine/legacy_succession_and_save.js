/**
 * SPEC-102: 薪火衣钵传承（临终托孤 / 《宋史·列传》结算）与 <500 KB v1.0 存档协议
 */
import { CHRONICLE_CHARACTERS, SCENARIO_DEFS } from '../data/chronicle_characters.js';
import { computeEmergentTitle } from './character_career_and_ledger.js';

const MAX_SAVE_BYTES = 512000; // 500 KB 红线

function utf8ByteLength(str) {
  return new TextEncoder().encode(str).length;
}

function simpleChecksum(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * 打破“主角身死即黑屏 Game Over”：支持临终托孤无缝接棒或结算《宋史·列传》
 */
export function triggerDeathOrSuccession(runState, choice = 'inherit', heirId = null) {
  const prevChar = runState.roster?.characters?.[runState.playerId] || {
    id: runState.playerId,
    name: '无名侠士',
    skills: { strategy: 70, martial: 70, governance: 70, rhetoric: 70, commerce: 70, craftMed: 70, arts: 70, espionage: 70 }
  };
  const emergentTitle = computeEmergentTitle(prevChar);

  if (choice === 'chronicle_ending') {
    const scMeta = SCENARIO_DEFS[runState.scenarioId];
    const eraLabel = scMeta?.title || (runState.scenarioId === '1126_jingkang' ? '靖康元年 · 潜龙在渊' : '绍兴四年 · 气吞襄汉');
    const unlockedCount = Math.max(
      Array.isArray(runState.unlockedCards) ? runState.unlockedCards.length : (runState.unlockedCards?.size || 0),
      Number(runState.metaUnlockedCount) || 0,
      1
    );
    const scroll = [
      `《宋史·列传》—— ${prevChar.name}传`,
      `世号「${emergentTitle}」，起于${eraLabel}，至 ${runState.year || 1142} 年盖棺定论。`,
      `生平留传秘技 ${runState.signatureCards?.length || 0} 卷、神兵信物 ${(runState.heirlooms || []).join('、') || '无'}，`,
      `结交天下群英人物札 ${unlockedCount} 席，青史长存。`
    ].join('\n');
    return {
      mode: 'chronicle_ending',
      emergentTitle,
      biographyScroll: scroll
    };
  }

  // 临终托孤：优先匹配指定继承人（支持跨代接棒成年青年辛弃疾），不可用则自动回退存活后继者
  const candidateIds = [heirId, 'yue_yun', 'niu_gao', 'zhang_xian', 'xin_qiji'].filter(Boolean);
  let chosen = null;
  for (const cid of candidateIds) {
    if (runState.roster?.characters?.[cid]) {
      chosen = runState.roster.characters[cid];
      break;
    }
    const base = CHRONICLE_CHARACTERS.find((c) => c.id === cid);
    if (base && (runState.year || 1142) >= base.appearYear && (runState.year || 1142) <= base.deathYear) {
      chosen = {
        ...base,
        skills: { ...base.skills },
        positions: [{ ...base.initialPost }],
        affinity: 100,
        unlockedDuelCards: new Set(),
        deeds: []
      };
      if (runState.roster?.characters) {
        runState.roster.characters[cid] = chosen;
      }
      break;
    }
  }

  if (!chosen) {
    chosen = Object.values(runState.roster?.characters || {}).find((c) => c.id !== runState.playerId) || prevChar;
  }

  const inheritedCards = [...(runState.signatureCards || [])];
  const inheritedHeirlooms = [...(runState.heirlooms || [])];
  const inheritedGrudges = [...(runState.unfinishedGrudges || [])];
  const inheritedPouch = runState.pouch
    ? {
        items: (runState.pouch.items || []).map((it) => ({ ...it })),
        equipped: { ...(runState.pouch.equipped || { weapon: null, armor: null }) },
        appliedEquipBonuses: { weapon: {}, armor: {} },
        unseenCount: 0,
        nextDuelResolveBonus: 0
      }
    : null;

  runState.playerId = chosen.id;
  runState.successionCount = (runState.successionCount || 0) + 1;
  runState.previousHeroScroll = `${prevChar.name}（${emergentTitle}）临终托孤予 ${chosen.name}`;
  if (inheritedPouch) {
    runState.pouch = inheritedPouch;
  }

  return {
    mode: 'inherit',
    previousPlayerId: prevChar.id,
    newPlayerId: chosen.id,
    newPlayerName: chosen.name,
    inheritedCards,
    inheritedHeirlooms,
    inheritedPouch,
    inheritedGrudges,
    message: `${prevChar.name}将平生本命秘技、${inheritedHeirlooms.join('、') || '随身锦囊宝物'}与未了山河夙愿托付予 ${chosen.name}，薪火不灭！`
  };
}

function sanitizeForJson(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_key, value) => {
      if (value instanceof Set) return [...value];
      if (value instanceof Map) return Object.fromEntries(value.entries());
      return value;
    })
  );
}

export function serializeSaveV1(runState) {
  const payload = sanitizeForJson(runState);
  const bodyStr = JSON.stringify(payload);
  const envelope = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    checksum: simpleChecksum(bodyStr),
    data: payload
  };
  const out = JSON.stringify(envelope);
  const bytes = utf8ByteLength(out);
  if (bytes >= MAX_SAVE_BYTES) {
    throw new Error(`存档体积超标: ${bytes} bytes >= ${MAX_SAVE_BYTES} bytes`);
  }
  return out;
}

export function deserializeSaveV1(jsonStr) {
  try {
    if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
      return { ok: false, error: '存档字符串为空' };
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || parsed.schemaVersion !== 1 || !parsed.data) {
      return { ok: false, error: '不支持的存档 Schema 版本' };
    }
    const expected = simpleChecksum(JSON.stringify(parsed.data));
    if (parsed.checksum !== expected) {
      return { ok: false, error: '存档校验和损毁' };
    }
    return { ok: true, data: parsed.data, savedAt: parsed.savedAt };
  } catch (err) {
    return { ok: false, error: `存档 JSON 解析失败: ${err.message}` };
  }
}
