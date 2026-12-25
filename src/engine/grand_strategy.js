/**
 * 《岳飞传：千里江山 × 三国志14》大战略回合演进、城池内政百业与命名空间桥接引擎（SPEC-004）
 * 零外部依赖纯 ESM；严禁修改只读 CITIES_254 底表；全流程确定性无 Date.now()/Math.random()
 */
import { CITIES_254 } from '../data/world_geography.js';
import { CORE_HERO_OFFICERS, PERSONAGES_BY_ID } from '../data/personages_combat.js';
import { applyHistoricalEventChoice } from '../data/historical_events.js';

export const SCHEMA_VERSION = '4.6.0';
export const FACILITY_KEYS = ['workshop', 'clinic', 'dojo', 'dock'];
export const FACILITY_MAX_LEVEL = 5;

/**
 * 宋制武阶晋升表（从七品秉义郎 → 从一品太尉）
 */
export const SONG_OFFICIAL_RANKS = [
  { rankId: 'bingyilang', rankTitle: '从七品 · 秉义郎', minMerit: 0, salaryGold: 120 },
  { rankId: 'chengxuanshi', rankTitle: '正五品 · 承宣使', minMerit: 200, salaryGold: 260 },
  { rankId: 'jiedushi', rankTitle: '从二品 · 节度使', minMerit: 600, salaryGold: 520 },
  { rankId: 'xuanfushi', rankTitle: '正二品 · 宣抚使', minMerit: 1200, salaryGold: 850 },
  { rankId: 'shumifushi', rankTitle: '从一品 · 枢密副使', minMerit: 2000, salaryGold: 1200 },
  { rankId: 'taiwei', rankTitle: '从一品 · 太尉', minMerit: 2800, salaryGold: 1600 }
];

/**
 * 全量 256 个历史人物语义 cityId slug → CITIES_254 标准城名映射表
 */
const SLUG_TO_CITY_NAME = {
  binzhou_qin: '邠州', binzhou_sd: '滨州', bozhou: '亳州', buir_tatar: '捕鱼儿海塔塔儿牙帐',
  caizhou: '蔡州', cangzhou: '沧州', caozhou: '曹州', changzhou: '常州', chaozhou: '潮州',
  chengdu: '成都府', chengzhou_long: '成州', chenzhou_xiang: '郴州', chenzhou_yu: '陈州',
  chizhou: '池州', chuzhou_huai: '楚州', chuzhou_zhe: '处州', cizhou: '磁州', dading: '大定府',
  daizhou: '代州', dali: '大理府（阳苴咩城）', daming: '大名府', daozhou: '道州', datong: '大同府',
  dean: '德安府', dengzhou_sd: '登州', dengzhou_yu: '邓州', deshun: '德顺州', dingzhou_chang: '鼎州',
  dongping: '东平府', enzhou: '恩州', ezhou: '鄂州', fangzhou: '房州', fangzhou_shan: '坊州',
  fengxiang: '凤翔府', fengzhou_qin: '凤州', fengzhou_yun: '丰州', fenzhou: '汾州',
  fuzhou_gan: '抚州', fuzhou_jing: '复州（竟陵）', fuzhou_kui: '涪州', fuzhou_liao: '复州（辽东）',
  fuzhou_min: '福州', fuzhou_shan: '鄜州', gaizhou: '盖州', ganzhou_hx: '甘州', ganzhou_qian: '赣州',
  gaoyou: '高邮军', gongzhou: '恭州（重庆）', gongzhou_long: '巩州', guangde: '广德军',
  guangzhou_huai: '光州', guangzhou_yue: '广州', guazhou_hx: '瓜州', guide: '归德府',
  guizhou_sanxia: '归州', guozhou: '果州', haizhou: '海州', hanzhou_liao: '韩州', haozhou: '濠州',
  hejian: '河间府', hengzhou: '衡州', hezhong: '河中府', hezhou: '和州', hezhou_chuan: '合州',
  hezhou_long: '河州', hongzhou: '洪州', huaizhou: '怀州', huanglong: '隆州（黄龙府）',
  huangzhou: '黄州', huanzhou: '环州', huazhou_bai: '滑州', huazhou_qin: '华州',
  huichuan: '会川府', huining: '上京会宁府', huizhou_long: '会州', huizhou_wan: '徽州',
  huizhou_yue: '惠州', huligai: '胡里改（五国城）', huzhou: '湖州', jianchang: '建昌军',
  jiangling: '江陵府', jiangzhou: '江州', jiangzhou_hd: '绛州', jiankang: '建康府',
  jianzhou: '建州', jianzhou_shu: '剑州', jiazhou: '嘉州', jie_zhou: '解州', jiezhou_long: '阶州',
  jinan: '济南府', jingjiang: '静江府', jingzhao: '京兆府（长安）', jingzhou_gs: '泾州',
  jinzhou_liao: '锦州', jinzhou_shan: '金州', jizhou_gan: '吉州', jizhou_hb: '冀州',
  jizhou_sd: '济州', jizhou_yan: '蓟州', junzhou: '均州', kaifeng: '开封府', kaizhou_chan: '开州（澶州）',
  keraite_court: '土拉河克烈王庭', kerulen_mongol: '胪朐河蒙兀王庭', kuizhou: '夔州', laizhou: '莱州',
  langzhou: '阆州', lanzhou_gs: '兰州', lanzhou_hd: '岚州', liangzhou: '凉州', lianzhou_gx: '廉州',
  liaoyang: '辽阳府', linan: '临安府', lingzhou: '西平府（灵州）', linhuang: '临潢府',
  lintao: '临洮府（熙州）', lizhou_chuan: '利州', lizhou_hu: '澧州', lizhou_shu: '黎州',
  longzhou_qin: '陇州', luanzhou: '滦州', luoyang: '河南府（洛阳）', luzhou_chuan: '泸州',
  luzhou_hd: '潞州', luzhou_huai: '庐州', meizhou: '眉州', mianzhou: '绵州', mingshazhou: '鸣沙州',
  mingzhou: '明州', mingzhou_hb: '洺州', minzhou_xihe: '岷州（西和）', mizhou: '密州',
  moutong: '谋统府（丽江）', nanan_jun: '南安军', nanjian: '南剑州', nanxiong: '南雄州',
  orkhon_naiman: '鄂尔浑河乃蛮王庭', pingjiang: '平江府', pingliang: '平凉府', pingyang: '平阳府',
  pingzhou: '平州', qianzhou_kui: '黔州', qianzhou_qin: '乾州', qingyang: '庆阳府',
  qingzhou_hb: '清州', qinzhou_gx: '钦州', qinzhou_long: '秦州', qiongzhou: '琼州',
  qizhou: '蕲州', quanzhou_min: '泉州', quanzhou_xiang: '全州', quzhou: '衢州', raozhou: '饶州',
  rongzhou_gx: '容州', ruzhou: '汝州', shangjing: '上京会宁府', shangzhou: '商州',
  shanshan: '善阐府（昆明）', shanzhou_sd: '单州', shanzhou_yu: '陕州', shaowu_jun: '邵武军',
  shaoxing: '绍兴府', shaozhou_xiang: '邵州', shaozhou_yue: '韶州', shazhou: '沙州（敦煌）',
  shenzhou_hb: '深州', shenzhou_liao: '沈州', shizhou_hd: '石州', shizhou_kui: '施州',
  shouzhou: '寿州', shunzhou_yan: '顺州', shuozhou: '朔州', shuzhou_chuan: '蜀州',
  shuzhou_huai: '舒州', sizhou: '泗州', suide: '绥德州', suining: '遂宁府', suizhou: '随州',
  suzhou_bian: '宿州', suzhou_hx: '肃州', taipingzhou: '太平州', taiyuan: '太原府',
  taizhou_huai: '泰州', taizhou_zhe: '台州', tangzhou: '唐州', tanzhou: '潭州', tingzhou: '汀州',
  tongchuan: '潼川府', tongzhou_huai: '通州（静海）', tongzhou_qin: '同州', tongzhou_yan: '通州（潞县）',
  wanzhou_kui: '万州', weichu: '威楚府', weizhou_hb: '卫州', weizhou_sd: '潍州', wenzhou: '温州',
  wuzhou: '婺州', wuzhou_gx: '梧州', xiangyang: '襄阳府', xiangzhou_tangyin: '相州',
  xianping: '咸平府', xiazhou_sanxia: '峡州', xiazhou_xia: '夏州', xinghua_jun: '兴化军',
  xingqing: '兴庆府', xingyuan: '兴元府', xingzhong: '兴中府', xingzhou: '兴州',
  xingzhou_hb: '邢州', xingzhou_shu: '兴州', xining: '西宁州（青唐）', xinzhou_gan: '信州',
  xinzhou_hd: '忻州', xiongzhou: '雄州', xiuzhou: '秀州', xuanzhou: '宣州', xupin: '恤品路城',
  xuzhou_chuan: '叙州', xuzhou_peng: '徐州', yanan: '延安府', yangzhou: '扬州',
  yanjing: '燕京（析津府）', yanzhou_sd: '兖州', yanzhou_xia: '盐州', yanzhou_zhe: '严州',
  yaozhou: '耀州', yazhou: '雅州', yidu: '益都府（青州）', yingchang: '颍昌府', yingde: '英德府',
  yingzhou_bian: '颍州', yingzhou_datong: '应州', yingzhou_jing: '郢州', yinzhou_xia: '银州',
  yizhou_gx: '宜州', yizhou_sd: '沂州', yizhou_yan: '易州', yongchang: '永昌府', yongzhou: '永州',
  yongzhou_gx: '邕州', youzhou_xia: '宥州', yuanzhou: '袁州', yuanzhou_gy: '原州（固原）',
  yuezhou: '岳州', yunneizhou: '云内州', yuzhou_yan: '蔚州', zezhou: '泽州', zhangzhou: '漳州',
  zhaoqing: '肇庆府', zhaozhou_jin: '肇州', zhending: '真定府', zhengzhou: '郑州',
  zhenjiang: '镇江府', zhenzhou_huai: '真州', zhongshan: '中山府', zhuozhou: '涿州'
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function deterministicHash(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 构建语义 slug → city_1..city_254 确定性映射表（纯函数）
 */
export function buildCitySlugMap(cities = CITIES_254) {
  const list = Array.isArray(cities) && cities.length > 0 ? cities : CITIES_254;
  const byName = new Map();
  for (const c of list) {
    if (c && c.name && c.id) {
      byName.set(c.name, c.id);
    }
  }
  const fallbackId = byName.get('临安府') || list[0]?.id || 'city_1';
  const result = {};
  for (const [slug, cityName] of Object.entries(SLUG_TO_CITY_NAME)) {
    result[slug] = byName.get(cityName) || fallbackId;
  }
  return result;
}

const DEFAULT_CITY_SLUG_MAP = buildCitySlugMap(CITIES_254);

/**
 * 将人物 semantic cityId slug 解析为有效的 city_1..city_254 ID
 * 未知/越界边疆 slug 具备确定性兜底归属，绝不返回 undefined 或抛异常
 */
export function resolveCityIdFromSlug(citySlug, cities = CITIES_254) {
  const list = Array.isArray(cities) && cities.length > 0 ? cities : CITIES_254;
  const validIds = new Set(list.map((c) => c.id));
  const fallbackId = validIds.has('city_1') ? 'city_1' : (list[0]?.id || 'city_1');

  if (typeof citySlug !== 'string' || !citySlug.trim()) {
    return fallbackId;
  }
  const key = citySlug.trim();
  if (validIds.has(key)) {
    return key;
  }

  const map = list === CITIES_254 ? DEFAULT_CITY_SLUG_MAP : buildCitySlugMap(list);
  if (map[key] && validIds.has(map[key])) {
    return map[key];
  }

  // 支持直接传城名匹配
  const exactName = list.find((c) => c.name === key || c.name.includes(key));
  if (exactName && validIds.has(exactName.id)) {
    return exactName.id;
  }

  // 越界边疆 slug 的确定性哈希兜底，保证零 undefined、零异常、可复现
  const idx = deterministicHash(key) % list.length;
  return list[idx]?.id || fallbackId;
}

/**
 * 由 turnIndex 与序列号确定性生成 battleId（严禁使用 Date.now()）
 */
export function generateDeterministicBattleId(turnIndex = 0, seq = 1) {
  const t = Math.max(0, Math.floor(turnIndex));
  const s = Math.max(1, Math.floor(seq));
  return `battle_t${t}_s${String(s).padStart(4, '0')}`;
}

/**
 * 按功勋计算对应宋制官阶
 */
export function resolveRankForMerit(merit = 0) {
  let chosen = SONG_OFFICIAL_RANKS[0];
  for (const r of SONG_OFFICIAL_RANKS) {
    if (merit >= r.minMerit) {
      chosen = r;
    }
  }
  return chosen;
}

function seasonFromMonth(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

const SEASON_CN = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬'
};

const SEASON_GRAIN_MULT = {
  spring: 1.0,
  summer: 1.1,
  autumn: 1.45,
  winter: 0.72
};

function formatEraLabel(year, season) {
  const shaoxingYear = year - 1130;
  const reign = shaoxingYear >= 1 ? `绍兴${shaoxingYear}年` : `建炎${year - 1126}年`;
  return `${reign} · ${year}年${SEASON_CN[season] || '春'}`;
}

function advanceCalendarByOneXun(cal) {
  let day = cal.day + 10;
  let month = cal.month;
  let year = cal.year;
  if (day > 21) {
    day = 1;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  const season = seasonFromMonth(month);
  return {
    turnIndex: cal.turnIndex + 1,
    year,
    month,
    season,
    day
  };
}

function appendChronicleBounded(chronicle, entry, maxEntries = 200) {
  const list = Array.isArray(chronicle) ? chronicle.slice() : [];
  list.push(entry);
  return list.length > maxEntries ? list.slice(list.length - maxEntries) : list;
}

/**
 * 无副作用初始化大战略运行态（schemaVersion='4.6.0'，严禁修改 CITIES_254）
 */
export function createInitialStrategyState({ playerOfficerId = 'hero_yue_fei' } = {}) {
  const governorByCityId = new Map();
  for (const hero of CORE_HERO_OFFICERS) {
    const cid = resolveCityIdFromSlug(hero.cityId, CITIES_254);
    if (!governorByCityId.has(cid)) {
      governorByCityId.set(cid, hero.id);
    }
  }

  const cities = {};
  for (const base of CITIES_254) {
    const tier = base.tier || 1;
    cities[base.id] = {
      faction: base.faction,
      garrison: base.garrison,
      grain: base.grain,
      gold: base.gold,
      devFarm: tier >= 3 ? 72 : tier === 2 ? 58 : 44,
      devTrade: tier >= 3 ? 70 : tier === 2 ? 55 : 40,
      defense: tier >= 3 ? 74 : tier === 2 ? 58 : 45,
      governorId: governorByCityId.get(base.id) || null,
      facilities: {
        workshop: tier >= 3 ? 2 : 1,
        clinic: tier >= 3 ? 2 : 1,
        dojo: tier >= 3 ? 2 : 1,
        dock: tier >= 2 ? 2 : 1
      }
    };
  }

  const hero = PERSONAGES_BY_ID[playerOfficerId] || CORE_HERO_OFFICERS[0];
  const homeCityId = resolveCityIdFromSlug(hero?.cityId || 'ezhou', CITIES_254);
  const startRank = SONG_OFFICIAL_RANKS[0];
  const worldCalendar = {
    turnIndex: 0,
    year: 1134,
    month: 3,
    season: 'spring',
    day: 1
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    worldCalendar,
    turnIndex: worldCalendar.turnIndex,
    currentYear: worldCalendar.year,
    season: worldCalendar.season,
    eraLabel: formatEraLabel(worldCalendar.year, worldCalendar.season),
    nextBattleSeq: 1,
    playerProfile: {
      officerId: hero?.id || playerOfficerId,
      rankId: startRank.rankId,
      rankTitle: startRank.rankTitle,
      merit: 0,
      personalGold: 500,
      locationCityId: homeCityId,
      homeCityId,
      learnedCardIds: [],
      activeMandate: null
    },
    officerRelations: {},
    cities,
    officers: {},
    activeBattle: null,
    triggeredEvents: [],
    eventOutcomes: {},
    chronicle: [
      {
        turnIndex: 0,
        year: 1134,
        month: 3,
        day: 1,
        text: `绍兴四年春，${hero?.name || '岳飞'}整顿军备，北望中原山河。`
      }
    ],
    lastError: null
  };
}

function rejectAction(state, error) {
  return { ...state, lastError: error };
}

/**
 * 单向战略状态调度器（纯函数返回新状态，不污染只读 CITIES_254）
 */
export function dispatchStrategyAction(state, action) {
  if (!action || typeof action.type !== 'string') {
    return rejectAction(state, '无效战略指令');
  }
  const { type, payload = {} } = action;
  const cal = state.worldCalendar || {
    turnIndex: state.turnIndex ?? 0,
    year: state.currentYear ?? 1134,
    month: 3,
    season: state.season ?? 'spring',
    day: 1
  };

  switch (type) {
    case 'ADVANCE_TURN': {
      const nextCal = advanceCalendarByOneXun(cal);
      const grainMult = SEASON_GRAIN_MULT[nextCal.season] ?? 1.0;
      const nextCities = {};
      for (const [cityId, c] of Object.entries(state.cities)) {
        const workshopLvl = c.facilities?.workshop ?? 1;
        const dockLvl = c.facilities?.dock ?? 1;
        const grainIncome = Math.floor((c.devFarm * 18 + workshopLvl * 240) * grainMult);
        const grainUpkeep = Math.floor(c.garrison * 0.045);
        const goldIncome = Math.floor(c.devTrade * 12 + dockLvl * 180);
        const goldUpkeep = Math.floor(c.garrison * 0.015);
        nextCities[cityId] = {
          ...c,
          grain: Math.max(0, c.grain + grainIncome - grainUpkeep),
          gold: Math.max(0, c.gold + goldIncome - goldUpkeep)
        };
      }
      const nextEra = formatEraLabel(nextCal.year, nextCal.season);
      const nextChronicle = appendChronicleBounded(state.chronicle, {
        turnIndex: nextCal.turnIndex,
        year: nextCal.year,
        month: nextCal.month,
        day: nextCal.day,
        text: `旬期推进至 ${nextCal.year}年${nextCal.month}月${nextCal.day}日，完成 254 城粮饷征收。`
      });
      return {
        ...state,
        worldCalendar: nextCal,
        turnIndex: nextCal.turnIndex,
        currentYear: nextCal.year,
        season: nextCal.season,
        eraLabel: nextEra,
        cities: nextCities,
        chronicle: nextChronicle,
        lastError: null
      };
    }

    case 'DEVELOP_FARM':
    case 'DEVELOP_TRADE':
    case 'FORTIFY_DEFENSE': {
      const cityId = resolveCityIdFromSlug(payload.cityId, CITIES_254);
      const city = state.cities[cityId];
      if (!city) return rejectAction(state, `未找到城池: ${cityId}`);
      const costGold = Math.max(0, Math.floor(payload.costGold ?? (type === 'FORTIFY_DEFENSE' ? 500 : 400)));
      const costGrain = Math.max(0, Math.floor(payload.costGrain ?? (type === 'FORTIFY_DEFENSE' ? 400 : 0)));
      const amount = Math.max(1, Math.floor(payload.amount ?? 8));

      if (city.gold < costGold) {
        return rejectAction(state, `城池 ${cityId} 资金不足（需 ${costGold}，当前 ${city.gold}）`);
      }
      if (city.grain < costGrain) {
        return rejectAction(state, `城池 ${cityId} 粮储不足（需 ${costGrain}，当前 ${city.grain}）`);
      }

      const field = type === 'DEVELOP_FARM' ? 'devFarm' : type === 'DEVELOP_TRADE' ? 'devTrade' : 'defense';
      const nextCity = {
        ...city,
        gold: city.gold - costGold,
        grain: city.grain - costGrain,
        [field]: clamp((city[field] ?? 0) + amount, 0, 100)
      };
      const label = type === 'DEVELOP_FARM' ? '劝课农桑' : type === 'DEVELOP_TRADE' ? '通商惠工' : '修筑城防';
      return {
        ...state,
        cities: { ...state.cities, [cityId]: nextCity },
        chronicle: appendChronicleBounded(state.chronicle, {
          turnIndex: cal.turnIndex,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          text: `${cityId} 执行【${label}】，${field} 提升至 ${nextCity[field]}。`
        }),
        lastError: null
      };
    }

    case 'RECRUIT_TROOPS': {
      const cityId = resolveCityIdFromSlug(payload.cityId, CITIES_254);
      const city = state.cities[cityId];
      if (!city) return rejectAction(state, `未找到城池: ${cityId}`);
      const troops = Math.max(1, Math.floor(payload.troops ?? 2000));
      const costGold = Math.max(0, Math.floor(payload.costGold ?? 600));
      const costGrain = Math.max(0, Math.floor(payload.costGrain ?? 1200));

      if (city.gold < costGold) {
        return rejectAction(state, `城池 ${cityId} 募兵资金不足（需 ${costGold}，当前 ${city.gold}）`);
      }
      if (city.grain < costGrain) {
        return rejectAction(state, `城池 ${cityId} 募兵粮储不足（需 ${costGrain}，当前 ${city.grain}）`);
      }

      const nextCity = {
        ...city,
        gold: city.gold - costGold,
        grain: city.grain - costGrain,
        garrison: city.garrison + troops
      };
      return {
        ...state,
        cities: { ...state.cities, [cityId]: nextCity },
        chronicle: appendChronicleBounded(state.chronicle, {
          turnIndex: cal.turnIndex,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          text: `${cityId} 招募新兵 ${troops}，守军增至 ${nextCity.garrison}。`
        }),
        lastError: null
      };
    }

    case 'UPGRADE_FACILITY': {
      const cityId = resolveCityIdFromSlug(payload.cityId, CITIES_254);
      const city = state.cities[cityId];
      if (!city) return rejectAction(state, `未找到城池: ${cityId}`);
      const facilityKey = payload.facilityKey;
      if (!FACILITY_KEYS.includes(facilityKey)) {
        return rejectAction(state, `未知设施类型: ${String(facilityKey)}`);
      }
      const currLevel = city.facilities?.[facilityKey] ?? 1;
      if (currLevel >= FACILITY_MAX_LEVEL) {
        return rejectAction(state, `设施 ${facilityKey} 已达最高等级 (${FACILITY_MAX_LEVEL})`);
      }
      const costGold = Math.max(0, Math.floor(payload.costGold ?? 800));
      if (city.gold < costGold) {
        return rejectAction(state, `城池 ${cityId} 扩建设施资金不足（需 ${costGold}，当前 ${city.gold}）`);
      }
      const nextCity = {
        ...city,
        gold: city.gold - costGold,
        facilities: {
          ...city.facilities,
          [facilityKey]: currLevel + 1
        }
      };
      return {
        ...state,
        cities: { ...state.cities, [cityId]: nextCity },
        chronicle: appendChronicleBounded(state.chronicle, {
          turnIndex: cal.turnIndex,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          text: `${cityId} 扩建 ${facilityKey} 至 Lv.${currLevel + 1}。`
        }),
        lastError: null
      };
    }

    case 'TRANSFER_OFFICER': {
      const { officerId, toCityId, loyaltyDelta = 0, injuredTurns, faction } = payload;
      if (!officerId) return rejectAction(state, '调防缺少 officerId');
      const targetCityId = resolveCityIdFromSlug(toCityId, CITIES_254);
      const prev = state.officers[officerId] || {};
      const baseOfficer = PERSONAGES_BY_ID[officerId];
      const nextEntry = {
        faction: faction || prev.faction || baseOfficer?.faction || 'song_yue',
        cityId: targetCityId,
        loyalty: clamp((prev.loyalty ?? 85) + loyaltyDelta, 0, 100),
        injuredTurns: injuredTurns ?? prev.injuredTurns ?? 0
      };
      return {
        ...state,
        officers: { ...state.officers, [officerId]: nextEntry },
        chronicle: appendChronicleBounded(state.chronicle, {
          turnIndex: cal.turnIndex,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          text: `人物 ${baseOfficer?.name || officerId} 调防至 ${targetCityId}。`
        }),
        lastError: null
      };
    }

    case 'UPDATE_RELATION': {
      const { officerId, affinityDelta = 0, sworn, masterOf } = payload;
      if (!officerId) return rejectAction(state, '关系更新缺少 officerId');
      const prev = state.officerRelations[officerId] || {
        affinityScore: 0,
        sworn: false,
        masterOf: null,
        lastMetTurn: cal.turnIndex
      };
      const nextRel = {
        affinityScore: clamp((prev.affinityScore || 0) + affinityDelta, -100, 100),
        sworn: typeof sworn === 'boolean' ? sworn : prev.sworn,
        masterOf: masterOf !== undefined ? masterOf : prev.masterOf,
        lastMetTurn: cal.turnIndex
      };
      return {
        ...state,
        officerRelations: { ...state.officerRelations, [officerId]: nextRel },
        lastError: null
      };
    }

    case 'LEARN_CARD': {
      const { cardId } = payload;
      if (!cardId) return rejectAction(state, '习得秘技札缺少 cardId');
      const existing = state.playerProfile.learnedCardIds || [];
      if (existing.includes(cardId)) return { ...state, lastError: null };
      return {
        ...state,
        playerProfile: {
          ...state.playerProfile,
          learnedCardIds: [...existing, cardId]
        },
        lastError: null
      };
    }

    case 'SET_MANDATE': {
      const { id, title, deadlineTurn, targetCityId, rewardMerit = 200 } = payload;
      if (!id || !title) return rejectAction(state, '主命缺少 id 或 title');
      return {
        ...state,
        playerProfile: {
          ...state.playerProfile,
          activeMandate: {
            id,
            title,
            deadlineTurn: deadlineTurn ?? cal.turnIndex + 12,
            targetCityId: targetCityId ? resolveCityIdFromSlug(targetCityId, CITIES_254) : null,
            rewardMerit
          }
        },
        lastError: null
      };
    }

    case 'START_TACTICAL_BATTLE': {
      const seq = state.nextBattleSeq ?? 1;
      const battleId = generateDeterministicBattleId(cal.turnIndex, seq);
      const cityId = payload.cityId ? resolveCityIdFromSlug(payload.cityId, CITIES_254) : null;
      return {
        ...state,
        nextBattleSeq: seq + 1,
        activeBattle: {
          battleId,
          scenarioKey: payload.scenarioKey || 'xianrenguan_pass',
          cityId,
          attackerFaction: payload.attackerFaction || 'song_yue',
          defenderFaction: payload.defenderFaction || 'jin_yanjing',
          startedTurn: cal.turnIndex,
          battleSnapshot: payload.battleSnapshot || null
        },
        lastError: null
      };
    }

    case 'COMMIT_TACTICAL_BATTLE_RESULT': {
      const {
        battleId,
        cityId: rawCityId,
        winnerFaction,
        attackerRemainingTroops,
        defenderRemainingTroops,
        playerWon = false,
        meritGain,
        goldReward = 0,
        grainReward = 0
      } = payload;
      const cityId = rawCityId ? resolveCityIdFromSlug(rawCityId, CITIES_254) : state.activeBattle?.cityId;
      const nextCities = { ...state.cities };
      if (cityId && nextCities[cityId]) {
        const prevCity = nextCities[cityId];
        const remaining = typeof attackerRemainingTroops === 'number' && playerWon
          ? attackerRemainingTroops
          : (typeof defenderRemainingTroops === 'number' && !playerWon ? defenderRemainingTroops : prevCity.garrison);
        nextCities[cityId] = {
          ...prevCity,
          faction: winnerFaction || prevCity.faction,
          garrison: Math.max(0, Math.floor(remaining)),
          grain: Math.max(0, prevCity.grain + Math.max(0, Math.floor(grainReward)))
        };
      }

      const prevProfile = state.playerProfile;
      let earnedMerit = typeof meritGain === 'number' ? Math.max(0, Math.floor(meritGain)) : (playerWon ? 120 : 20);
      let nextMandate = prevProfile.activeMandate;
      const logs = [];
      if (playerWon && nextMandate && (!nextMandate.targetCityId || nextMandate.targetCityId === cityId)) {
        earnedMerit += nextMandate.rewardMerit || 0;
        logs.push(`完成主命【${nextMandate.title}】，额外获功勋 ${nextMandate.rewardMerit || 0}。`);
        nextMandate = null;
      }

      const nextMerit = (prevProfile.merit || 0) + earnedMerit;
      const nextRank = resolveRankForMerit(nextMerit);
      const promoted = nextRank.rankId !== prevProfile.rankId;
      if (promoted) {
        logs.push(`因功晋升为【${nextRank.rankTitle}】！`);
      }

      const clearBattle = !battleId || !state.activeBattle || state.activeBattle.battleId === battleId;
      const nextProfile = {
        ...prevProfile,
        merit: nextMerit,
        personalGold: Math.max(0, (prevProfile.personalGold || 0) + Math.max(0, Math.floor(goldReward))),
        rankId: nextRank.rankId,
        rankTitle: nextRank.rankTitle,
        activeMandate: nextMandate
      };

      const mainLog = `战果核销：${cityId || '未知战场'} 由 ${winnerFaction || '未知势力'} 掌控，获功勋 +${earnedMerit}${logs.length ? '；' + logs.join('') : ''}`;
      return {
        ...state,
        cities: nextCities,
        playerProfile: nextProfile,
        activeBattle: clearBattle ? null : state.activeBattle,
        chronicle: appendChronicleBounded(state.chronicle, {
          turnIndex: cal.turnIndex,
          year: cal.year,
          month: cal.month,
          day: cal.day,
          text: mainLog
        }),
        lastError: null
      };
    }

    case 'APPLY_HISTORICAL_EVENT_CHOICE': {
      const res = applyHistoricalEventChoice(state, payload.eventId, payload.choiceId);
      if (!res.ok) {
        return rejectAction(state, res.error);
      }
      return res.state;
    }

    default:
      return rejectAction(state, `未支持的战略指令类型: ${type}`);
  }
}
