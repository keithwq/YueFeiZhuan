/**
 * 《岳飞传：千里江山 × 三国志14》宋金名将羁绊、专属战法演义与太阁秘技札数据层
 * 严格遵循 SPEC-006 与 ADR-001（零外部依赖原生 ESM，全部人物 ID 真实绑定 PERSONAGES_BY_ID）
 */
import { PERSONAGES_BY_ID } from './personages_combat.js';

export const DEFAULT_BOND_SYNERGY_DISTANCE = 2;
export const AFFINITY_SYNERGY_THRESHOLD = 12;

export const OFFICER_BONDS = Object.freeze([
  {
    id: 'bond_yue_beiwei',
    name: '岳家军·背嵬同心',
    members: ['hero_yue_fei', 'hero_yue_yun', 'hero_zhang_xian', 'hero_yang_zaixing', 'hero_gao_chong'],
    bonusLabel: '攻+12% 防+10% 士气+10',
    atkPct: 12,
    defPct: 10,
    moraleBonus: 10,
    chronicle: '绍兴十年郾城、颍昌之战，岳飞率背嵬军与岳云、张宪、杨再兴等诸将同心破金军铁浮屠，撼山易，撼岳家军难。'
  },
  {
    id: 'bond_huangtiandang_drum',
    name: '黄天荡·击鼓连心',
    members: ['hero_han_shizhong', 'hero_liang_hongyu'],
    bonusLabel: '攻+10% 防+12% 士气+12',
    atkPct: 10,
    defPct: 12,
    moraleBonus: 12,
    chronicle: '建炎四年黄天荡之战，韩世忠率八千水师扼守大江，梁红玉亲执桴鼓指挥战船进退，阻完颜宗弼十万金师四十八日。'
  },
  {
    id: 'bond_wu_diezhen',
    name: '川陕·吴氏叠阵',
    members: ['hero_wu_jie', 'hero_wu_lin'],
    bonusLabel: '攻+8% 防+14% 士气+8',
    atkPct: 8,
    defPct: 14,
    moraleBonus: 8,
    chronicle: '吴玠、吴璘兄弟扼守和尚原与仙人关，首创长枪、强弩、神臂弓轮番迭进之“叠阵法”，以步制骑保全蜀道。'
  },
  {
    id: 'bond_zongze_yuefei',
    name: '东京留守·薪火过河',
    members: ['hero_zong_ze', 'hero_yue_fei'],
    bonusLabel: '攻+9% 防+9% 士气+14',
    atkPct: 9,
    defPct: 9,
    moraleBonus: 14,
    chronicle: '宗泽识岳飞于行伍，授以兵法并言“尔勇智才艺，古良将不能过”。临终连呼三声“过河”，北伐之志薪火相传。'
  },
  {
    id: 'bond_jin_twin_spears',
    name: '女真双璧·铁马南下',
    members: ['hero_wanyan_zongbi', 'hero_wanyan_loushi'],
    bonusLabel: '攻+13% 防+8% 士气+9',
    atkPct: 13,
    defPct: 8,
    moraleBonus: 9,
    chronicle: '完颜宗弼与完颜娄室乃金军南北两路股肱，铁浮屠具装重骑配西路猛攻，曾令中原州府震动一时。'
  },
  {
    id: 'bond_yingchang_vanguards',
    name: '颍昌先锋·豪胆破虏',
    members: ['hero_niu_gao', 'hero_wang_gui'],
    bonusLabel: '攻+8% 防+6% 士气+8',
    atkPct: 8,
    defPct: 6,
    moraleBonus: 8,
    chronicle: '牛皋豪勇破敌，王贵稳持中军，随岳家军转战江淮中原，屡挫伪齐与金军锐气。'
  }
]);

export const SIGNATURE_TACTICS = Object.freeze({
  hero_yue_fei: {
    title: '满江红·背嵬突阵',
    subtitle: '三十功名尘与土，全军锐气暴涨破敌前锋',
    theme: 'crimson',
    powerMultiplier: 1.48
  },
  hero_yue_yun: {
    title: '双铁椎·破甲冲锋',
    subtitle: '八十斤擂鼓瓮金锤震碎铁浮屠具装重甲',
    theme: 'crimson',
    powerMultiplier: 1.42
  },
  hero_han_shizhong: {
    title: '黄天荡·扼江锁链',
    subtitle: '大车船横锁江面，水陆截击断敌归路',
    theme: 'cyan',
    powerMultiplier: 1.38
  },
  hero_liang_hongyu: {
    title: '擂鼓战·三军振奋',
    subtitle: '亲执桴鼓连击不息，大幅提振友军防线与士气',
    theme: 'gold',
    powerMultiplier: 1.32
  },
  hero_wu_jie: {
    title: '仙人关·铁壁固守',
    subtitle: '依托险隘布设强弩阵地，重挫强敌冲势',
    theme: 'gold',
    powerMultiplier: 1.36
  },
  hero_wu_lin: {
    title: '叠阵法·连环弩雨',
    subtitle: '长枪强弩三叠轮替，克制重骑连环压制',
    theme: 'cyan',
    powerMultiplier: 1.34
  },
  hero_yang_zaixing: {
    title: '小商河·单骑死战',
    subtitle: '纵横血战誓不后退，绝境爆发惊天杀伤',
    theme: 'crimson',
    powerMultiplier: 1.46
  },
  hero_gao_chong: {
    title: '挑铁滑·万夫莫当',
    subtitle: '长枪连挑重装铁滑车，正面强行撕裂敌阵',
    theme: 'crimson',
    powerMultiplier: 1.50
  },
  hero_zong_ze: {
    title: '三呼过河·军心归一',
    subtitle: '老帅遗志激荡三军，号令诸部协力北伐',
    theme: 'gold',
    powerMultiplier: 1.35
  },
  hero_zhang_xian: {
    title: '前军副帅·忠勇协击',
    subtitle: '严整阵脚策应主帅，攻守兼备稳推进攻',
    theme: 'cyan',
    powerMultiplier: 1.30
  },
  hero_niu_gao: {
    title: '鲁山虎啸·破骑突进',
    subtitle: '豪猛冲杀震慑敌胆，扰乱敌军后阵粮道',
    theme: 'crimson',
    powerMultiplier: 1.28
  },
  hero_wang_gui: {
    title: '中军砥柱·稳守反击',
    subtitle: '厚阵稳步推进，守中带攻稳固涂色战线',
    theme: 'gold',
    powerMultiplier: 1.26
  },
  hero_wanyan_zongbi: {
    title: '铁浮屠·连环重碾',
    subtitle: '具装铁骑三骑相连，倾泻排山倒海之势',
    theme: 'crimson',
    powerMultiplier: 1.45
  },
  hero_wanyan_loushi: {
    title: '关山奔袭·疾风合围',
    subtitle: '西路铁骑千里穿插，断绝敌军侧翼驰援',
    theme: 'cyan',
    powerMultiplier: 1.40
  }
});

export const SECRET_SCROLL_CARDS = Object.freeze([
  {
    id: 'scroll_tactics_beiwei',
    name: '背嵬骑阵真传',
    category: 'tactics',
    masterOfficerId: 'hero_yue_fei',
    requiredAffinity: 60,
    powerDesc: '重骑冲锋助跑额外增伤，并强化己方涂色格协防士气。',
    effectKey: 'tactic_beiwei_charge'
  },
  {
    id: 'scroll_tactics_diezhen',
    name: '川陕叠阵谱',
    category: 'tactics',
    masterOfficerId: 'hero_wu_lin',
    requiredAffinity: 50,
    powerDesc: '强弩与长枪轮替出击，大幅提高守关阵地抗骑能力。',
    effectKey: 'tactic_diezhen_volley'
  },
  {
    id: 'scroll_tactics_river_blockade',
    name: '江淮水战策',
    category: 'tactics',
    masterOfficerId: 'hero_han_shizhong',
    requiredAffinity: 55,
    powerDesc: '拍竿大车船在水路格行动更灵便，破筏伤害提升。',
    effectKey: 'tactic_river_blockade'
  },
  {
    id: 'scroll_duel_huache',
    name: '霸王挑车式',
    category: 'duel',
    masterOfficerId: 'hero_gao_chong',
    requiredAffinity: 55,
    powerDesc: '单挑首回合气势暴涨，可强行震开重装敌将兵器。',
    effectKey: 'duel_iron_cart_lift'
  },
  {
    id: 'scroll_duel_xiaoshang',
    name: '血战枪魂诀',
    category: 'duel',
    masterOfficerId: 'hero_yang_zaixing',
    requiredAffinity: 60,
    powerDesc: '兵力低于半数时单挑与白刃攻击威力逆势飙升。',
    effectKey: 'duel_last_stand_spear'
  },
  {
    id: 'scroll_duel_twin_maces',
    name: '擂鼓双锤法',
    category: 'duel',
    masterOfficerId: 'hero_yue_yun',
    requiredAffinity: 50,
    powerDesc: '近身搏杀附带破甲震荡，削弱重甲步骑防御。',
    effectKey: 'duel_twin_mace_smash'
  },
  {
    id: 'scroll_domestic_commerce',
    name: '漕运生财略',
    category: 'domestic',
    masterOfficerId: 'p_ss_374_91',
    requiredAffinity: 45,
    powerDesc: '州府季度商税与漕运粮草收益提升，缓解前线军费。',
    effectKey: 'domestic_grain_tax_boost'
  },
  {
    id: 'scroll_domestic_militia',
    name: '保境团练书',
    category: 'domestic',
    masterOfficerId: 'p_ss_363_67',
    requiredAffinity: 40,
    powerDesc: '安抚河朔流民编成义勇，城防恢复与兵源补募加快。',
    effectKey: 'domestic_militia_muster'
  },
  {
    id: 'scroll_medical_quanzhen',
    name: '金丹活血方',
    category: 'medical',
    masterOfficerId: 'p_jin_wang_zhe',
    requiredAffinity: 45,
    powerDesc: '战后伤兵转化恢复比率提高，缓解大军连续征战折损。',
    effectKey: 'medical_field_recovery'
  },
  {
    id: 'scroll_medical_herbal',
    name: '清心解疫录',
    category: 'medical',
    masterOfficerId: 'p_jin_qiu_chuji',
    requiredAffinity: 45,
    powerDesc: '降低军营瘟疫与行粮匮乏引起的士气滑落速度。',
    effectKey: 'medical_morale_preserve'
  },
  {
    id: 'scroll_artisan_mechanics',
    name: '神臂机巧图',
    category: 'artisan',
    masterOfficerId: 'p_js_97_416',
    requiredAffinity: 50,
    powerDesc: '改良神臂弩楼与霹雳炮射具，强化关塞守城火力。',
    effectKey: 'artisan_siege_upgrade'
  },
  {
    id: 'scroll_artisan_fire_oil',
    name: '九龙油火录',
    category: 'artisan',
    masterOfficerId: 'p_js_89_342',
    requiredAffinity: 55,
    powerDesc: '优化猛火油暗道与火箭配比，扩大火海焚阵威慑。',
    effectKey: 'artisan_fire_oil_mastery'
  }
]);

function extractUnitOfficerIds(unit) {
  if (!unit || typeof unit !== 'object') return [];
  const raw = [unit.commanderId, unit.strategistId, unit.vanguardId, unit.officerId];
  const seen = new Set();
  const out = [];
  for (const id of raw) {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function isLivingAllyUnit(unit, ally, maxDistance) {
  if (!ally || typeof ally !== 'object' || ally === unit) return false;
  if (ally.id && unit.id && ally.id === unit.id) return false;
  if (ally.eliminated === true) return false;
  if (typeof ally.troops === 'number' && ally.troops <= 0) return false;
  if (unit.side && ally.side && unit.side !== ally.side) return false;

  const hasUnitCoords = Number.isFinite(unit.row) && Number.isFinite(unit.col);
  const hasAllyCoords = Number.isFinite(ally.row) && Number.isFinite(ally.col);
  if (hasUnitCoords && hasAllyCoords) {
    const dist = Math.abs(unit.row - ally.row) + Math.abs(unit.col - ally.col);
    if (dist > maxDistance) return false;
  }
  return true;
}

function makePairKey(idA, idB) {
  return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
}

/**
 * 解析单个部队激活的史实羁绊与轻量同袍默契协同
 * - 同时支持同队三将（commanderId/strategistId/vanguardId）内部与邻近友军跨队触发
 * - 同一羁绊 ID 严格去重，不叠爆数值
 * - 对无共同史实羁绊但 |a.affinity - b.affinity| <= 12 的史实人物提供轻量“同袍默契”协同
 * - 无羁绊且无相性协同时严格返回 { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 }
 */
export function resolveActiveBondsForUnit(unit, nearbyAllyUnits = [], options = {}) {
  const emptyResult = { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 };
  if (!unit || typeof unit !== 'object') return emptyResult;

  const maxDistance = Number.isFinite(options.maxDistance)
    ? options.maxDistance
    : DEFAULT_BOND_SYNERGY_DISTANCE;
  const affinityThreshold = Number.isFinite(options.affinityThreshold)
    ? options.affinityThreshold
    : AFFINITY_SYNERGY_THRESHOLD;

  const unitOfficerIds = extractUnitOfficerIds(unit);
  if (unitOfficerIds.length === 0) return emptyResult;

  const unitOfficerSet = new Set(unitOfficerIds);
  const partnerOfficerSet = new Set(unitOfficerIds);
  const allyList = Array.isArray(nearbyAllyUnits) ? nearbyAllyUnits : [];

  for (const ally of allyList) {
    if (!isLivingAllyUnit(unit, ally, maxDistance)) continue;
    for (const id of extractUnitOfficerIds(ally)) {
      partnerOfficerSet.add(id);
    }
  }

  // 若既无同队多将也无有效邻近友军，无法构成任何两人协同
  if (partnerOfficerSet.size < 2) return emptyResult;

  const bonds = [];
  const activatedBondIds = new Set();
  const bondedPairKeys = new Set();

  for (const bond of OFFICER_BONDS) {
    if (activatedBondIds.has(bond.id)) continue;
    const matchedMembers = bond.members.filter((mId) => partnerOfficerSet.has(mId));
    const unitHasMember = matchedMembers.some((mId) => unitOfficerSet.has(mId));
    if (unitHasMember && matchedMembers.length >= 2) {
      activatedBondIds.add(bond.id);
      bonds.push({
        id: bond.id,
        name: bond.name,
        members: bond.members,
        matchedMembers,
        bonusLabel: bond.bonusLabel,
        atkPct: bond.atkPct,
        defPct: bond.defPct,
        moraleBonus: bond.moraleBonus,
        chronicle: bond.chronicle,
        source: 'historical'
      });
      for (let i = 0; i < matchedMembers.length; i += 1) {
        for (let j = i + 1; j < matchedMembers.length; j += 1) {
          bondedPairKeys.add(makePairKey(matchedMembers[i], matchedMembers[j]));
        }
      }
    }
  }

  // 基于 affinity 差值 <= 12 的轻量“同袍默契”（仅盘活尚未由史实羁绊覆盖的人物对，最多计 1 条）
  let bestRapport = null;
  for (const selfId of unitOfficerIds) {
    const selfObj = PERSONAGES_BY_ID[selfId];
    if (!selfObj || !Number.isFinite(selfObj.affinity)) continue;
    for (const otherId of partnerOfficerSet) {
      if (otherId === selfId) continue;
      const pk = makePairKey(selfId, otherId);
      if (bondedPairKeys.has(pk)) continue;
      const otherObj = PERSONAGES_BY_ID[otherId];
      if (!otherObj || !Number.isFinite(otherObj.affinity)) continue;
      const diff = Math.abs(selfObj.affinity - otherObj.affinity);
      if (diff <= affinityThreshold) {
        if (!bestRapport || diff < bestRapport.affinityDiff) {
          bestRapport = {
            id: 'bond_affinity_rapport',
            name: '同袍默契',
            members: [selfId, otherId],
            matchedMembers: [selfId, otherId],
            affinityDiff: diff,
            bonusLabel: '攻+3% 防+3% 士气+4',
            atkPct: 3,
            defPct: 3,
            moraleBonus: 4,
            chronicle: `${selfObj.name}与${otherObj.name}志趣相近、进退呼应，成同袍默契之势。`,
            source: 'affinity'
          };
        }
      }
    }
  }

  if (bestRapport) {
    bonds.push(bestRapport);
  }

  if (bonds.length === 0) return emptyResult;

  let atkPct = 0;
  let defPct = 0;
  let moraleBonus = 0;
  for (const b of bonds) {
    atkPct += b.atkPct || 0;
    defPct += b.defPct || 0;
    moraleBonus += b.moraleBonus || 0;
  }

  return { bonds, atkPct, defPct, moraleBonus };
}
