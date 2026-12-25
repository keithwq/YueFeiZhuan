/**
 * 《岳飞传：千里江山 × 三国志14》delta 存档序列化与 localStorage 存储协议（SPEC-004）
 * 严格约束：schemaVersion='4.6.0'，UTF-8 序列化体积严格 < 500 KB，拒绝冗余静态底表落盘
 */

export const SAVE_SCHEMA_VERSION = '4.6.0';
export const MAX_SAVE_BYTES = 500 * 1024;
export const DEFAULT_SAVE_SLOT_KEY = 'yuefei_san14_save_v460';

const REQUIRED_ROOT_KEYS = [
  'schemaVersion',
  'worldCalendar',
  'playerProfile',
  'officerRelations',
  'cities',
  'officers',
  'triggeredEvents',
  'eventOutcomes'
];

const MUTABLE_CITY_KEYS = [
  'faction',
  'garrison',
  'grain',
  'gold',
  'devFarm',
  'devTrade',
  'defense',
  'governorId',
  'facilities'
];

/**
 * 计算 UTF-8 字节长度（兼容 Node.js 与现代浏览器）
 */
export function getUtf8ByteLength(str) {
  const s = String(str ?? '');
  if (typeof Buffer !== 'undefined' && typeof Buffer.byteLength === 'function') {
    return Buffer.byteLength(s, 'utf8');
  }
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(s).byteLength;
  }
  return s.length * 3;
}

function compactCityMutableState(rawCity) {
  const out = {};
  for (const key of MUTABLE_CITY_KEYS) {
    if (key === 'facilities') {
      const f = rawCity?.facilities || {};
      out.facilities = {
        workshop: f.workshop ?? 1,
        clinic: f.clinic ?? 1,
        dojo: f.dojo ?? 1,
        dock: f.dock ?? 1
      };
    } else if (key === 'governorId') {
      out.governorId = rawCity?.governorId ?? null;
    } else {
      out[key] = rawCity?.[key];
    }
  }
  return out;
}

/**
 * 序列化战略运行态为紧凑 UTF-8 JSON 字符串（严格 < 500 KB）
 * @throws {Error} 体积超限或状态缺失必要节点时抛出
 */
export function serializeGameSave(state) {
  if (!state || typeof state !== 'object') {
    throw new Error('存档失败：战略状态无效');
  }

  const compactCities = {};
  if (state.cities && typeof state.cities === 'object') {
    for (const [cityId, cityData] of Object.entries(state.cities)) {
      compactCities[cityId] = compactCityMutableState(cityData);
    }
  }

  const cal = state.worldCalendar || {
    turnIndex: state.turnIndex ?? 0,
    year: state.currentYear ?? 1134,
    month: 3,
    season: state.season ?? 'spring',
    day: 1
  };

  const payload = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    worldCalendar: {
      turnIndex: cal.turnIndex,
      year: cal.year,
      month: cal.month,
      season: cal.season,
      day: cal.day
    },
    turnIndex: cal.turnIndex,
    currentYear: cal.year,
    season: cal.season,
    eraLabel: state.eraLabel || '',
    nextBattleSeq: state.nextBattleSeq ?? 1,
    playerProfile: state.playerProfile ? {
      officerId: state.playerProfile.officerId,
      rankId: state.playerProfile.rankId,
      rankTitle: state.playerProfile.rankTitle,
      merit: state.playerProfile.merit ?? 0,
      personalGold: state.playerProfile.personalGold ?? 0,
      locationCityId: state.playerProfile.locationCityId,
      homeCityId: state.playerProfile.homeCityId,
      learnedCardIds: Array.isArray(state.playerProfile.learnedCardIds)
        ? [...state.playerProfile.learnedCardIds]
        : [],
      activeMandate: state.playerProfile.activeMandate
        ? { ...state.playerProfile.activeMandate }
        : null
    } : null,
    officerRelations: state.officerRelations || {},
    cities: compactCities,
    officers: state.officers || {},
    activeBattle: state.activeBattle ?? null,
    triggeredEvents: Array.isArray(state.triggeredEvents) ? [...state.triggeredEvents] : [],
    eventOutcomes: state.eventOutcomes ? { ...state.eventOutcomes } : {},
    chronicle: Array.isArray(state.chronicle) ? state.chronicle.slice(-200) : []
  };

  const jsonStr = JSON.stringify(payload);
  const byteLength = getUtf8ByteLength(jsonStr);
  if (byteLength >= MAX_SAVE_BYTES) {
    throw new Error(`存档体积超限：${byteLength} bytes >= ${MAX_SAVE_BYTES} bytes (500 KB)`);
  }
  return jsonStr;
}

/**
 * 反序列化并严格校验存档 JSON（版本不匹配或缺失关键字段时拒绝并给出明确原因）
 * @returns {{ ok: boolean, state?: object, error?: string }}
 */
export function deserializeGameSave(jsonStr) {
  if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
    return { ok: false, error: '读档失败：存档字符串为空' };
  }

  const byteLength = getUtf8ByteLength(jsonStr);
  if (byteLength >= MAX_SAVE_BYTES) {
    return {
      ok: false,
      error: `读档失败：存档体积超限 (${byteLength} bytes >= ${MAX_SAVE_BYTES} bytes)`
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    return { ok: false, error: `读档失败：JSON 解析异常 (${err.message})` };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '读档失败：根节点必须为 JSON 对象' };
  }

  if (parsed.schemaVersion !== SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `读档失败：schemaVersion 版本不匹配（期望 ${SAVE_SCHEMA_VERSION}，实际 ${String(parsed.schemaVersion)}）`
    };
  }

  for (const key of REQUIRED_ROOT_KEYS) {
    if (!(key in parsed) || parsed[key] === null || parsed[key] === undefined) {
      return { ok: false, error: `读档失败：缺失必要字段 ${key}` };
    }
  }

  if (typeof parsed.worldCalendar !== 'object' || typeof parsed.worldCalendar.turnIndex !== 'number') {
    return { ok: false, error: '读档失败：缺失或非法的 worldCalendar.turnIndex 字段' };
  }
  if (typeof parsed.playerProfile !== 'object' || typeof parsed.playerProfile.officerId !== 'string') {
    return { ok: false, error: '读档失败：缺失或非法的 playerProfile.officerId 字段' };
  }
  if (typeof parsed.cities !== 'object' || Array.isArray(parsed.cities)) {
    return { ok: false, error: '读档失败：cities 必须为字典对象' };
  }
  if (typeof parsed.officerRelations !== 'object' || Array.isArray(parsed.officerRelations)) {
    return { ok: false, error: '读档失败：officerRelations 必须为字典对象' };
  }
  if (typeof parsed.officers !== 'object' || Array.isArray(parsed.officers)) {
    return { ok: false, error: '读档失败：officers 必须为字典对象' };
  }
  if (!Array.isArray(parsed.triggeredEvents)) {
    return { ok: false, error: '读档失败：triggeredEvents 必须为数组' };
  }
  if (typeof parsed.eventOutcomes !== 'object' || Array.isArray(parsed.eventOutcomes)) {
    return { ok: false, error: '读档失败：eventOutcomes 必须为字典对象' };
  }

  const cal = parsed.worldCalendar;
  const restored = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    worldCalendar: {
      turnIndex: cal.turnIndex,
      year: cal.year ?? 1134,
      month: cal.month ?? 3,
      season: cal.season ?? 'spring',
      day: cal.day ?? 1
    },
    turnIndex: cal.turnIndex,
    currentYear: cal.year ?? 1134,
    season: cal.season ?? 'spring',
    eraLabel: parsed.eraLabel || '',
    nextBattleSeq: parsed.nextBattleSeq ?? 1,
    playerProfile: {
      officerId: parsed.playerProfile.officerId,
      rankId: parsed.playerProfile.rankId || 'bingyilang',
      rankTitle: parsed.playerProfile.rankTitle || '从七品 · 秉义郎',
      merit: parsed.playerProfile.merit ?? 0,
      personalGold: parsed.playerProfile.personalGold ?? 0,
      locationCityId: parsed.playerProfile.locationCityId || 'city_48',
      homeCityId: parsed.playerProfile.homeCityId || 'city_48',
      learnedCardIds: Array.isArray(parsed.playerProfile.learnedCardIds)
        ? [...parsed.playerProfile.learnedCardIds]
        : [],
      activeMandate: parsed.playerProfile.activeMandate
        ? { ...parsed.playerProfile.activeMandate }
        : null
    },
    officerRelations: parsed.officerRelations,
    cities: parsed.cities,
    officers: parsed.officers,
    activeBattle: parsed.activeBattle ?? null,
    triggeredEvents: [...parsed.triggeredEvents],
    eventOutcomes: { ...parsed.eventOutcomes },
    chronicle: Array.isArray(parsed.chronicle) ? [...parsed.chronicle] : [],
    lastError: null
  };

  return { ok: true, state: restored };
}

/**
 * 写入 localStorage（支持测试注入 storage 实现）
 */
export function saveToLocalStorage(state, slotKey = DEFAULT_SAVE_SLOT_KEY, storage = globalThis.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, error: '当前环境不支持 localStorage' };
  }
  try {
    const jsonStr = serializeGameSave(state);
    storage.setItem(slotKey, jsonStr);
    return { ok: true, byteLength: getUtf8ByteLength(jsonStr) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * 从 localStorage 读取并校验存档
 */
export function loadFromLocalStorage(slotKey = DEFAULT_SAVE_SLOT_KEY, storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { ok: false, error: '当前环境不支持 localStorage' };
  }
  const raw = storage.getItem(slotKey);
  if (raw === null || raw === undefined) {
    return { ok: false, error: `未找到存档槽位: ${slotKey}` };
  }
  return deserializeGameSave(raw);
}
