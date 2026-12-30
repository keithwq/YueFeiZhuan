/**
 * SPEC-104 / SPEC-129 / SPEC-132:
 * 全游戏统一「1v1 宋刻秘技札对决」牌库、攻守虚三势元数据、差异化北宋牌画/特技奥义切镜与天时场域词条
 */

export const UNIFIED_STANCES = Object.freeze({
  fierce: {
    tag: 'fierce',
    label: '猛攻',
    chop: '攻',
    counterWord: '破守',
    counters: 'steady',
    artFallback: './assets/cards/card_spear_thrust.jpg'
  },
  steady: {
    tag: 'steady',
    label: '稳守',
    chop: '守',
    counterWord: '破虚',
    counters: 'feint',
    artFallback: './assets/cards/card_spear_guard.jpg'
  },
  feint: {
    tag: 'feint',
    label: '虚招',
    chop: '虚',
    counterWord: '破攻',
    counters: 'fierce',
    artFallback: './assets/cards/card_spear_feint.jpg'
  }
});

export const SPECIAL_MOVE_VISUALS = Object.freeze({
  leverage_iron_proof: {
    id: 'leverage_iron_proof',
    name: '拍案亮证 · 铁证如山',
    stanceTag: 'fierce',
    vfxProfile: 'special_iron_evidence',
    isSignature: true,
    cutInArtSrc: './assets/cards/card_special_leverage.jpg',
    cutInSeal: '铁证',
    cutInTagline: '暗室密证拍案亮出，当庭震溃对手心神'
  },
  ally_favor_strike: {
    id: 'ally_favor_strike',
    name: '故交援护 · 袍泽破围',
    stanceTag: 'steady',
    vfxProfile: 'special_ally_favor',
    isSignature: true,
    cutInArtSrc: './assets/cards/card_special_favor.jpg',
    cutInSeal: '援军',
    cutInTagline: '金鼓齐鸣袍泽驰援，雷霆之势横扫顽敌'
  }
});

export const FIELD_MODIFIERS = Object.freeze({
  neutral_arena: {
    id: 'neutral_arena',
    name: '校场演武 / 平常殿议',
    description: '天时平和，全凭攻守虚三势相克与谋略见高低。',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    atmosphereMode: 'day_warm',
    stanceMultipliers: { fierce: 1.0, steady: 1.0, feint: 1.0 },
    suspicionPenaltyOnFierce: 0
  },
  zhoutong_snow_yard: {
    id: 'zhoutong_snow_yard',
    name: '周同草堂 · 寒霜雪院',
    description: '雪地湿滑，全凭攻破守、守破虚、虚破攻立稳下盘。',
    backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
    atmosphereMode: 'snow_frost',
    stanceMultipliers: { fierce: 1.0, steady: 1.0, feint: 1.0 },
    suspicionPenaltyOnFierce: 0
  },
  kaifeng_drill_yard: {
    id: 'kaifeng_drill_yard',
    name: '东京留守司 · 防务校场',
    description: '军中校场切磋，三势破招与架势攻防见真章。',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    atmosphereMode: 'day_warm',
    stanceMultipliers: { fierce: 1.05, steady: 1.05, feint: 1.0 },
    suspicionPenaltyOnFierce: 0
  },
  snow_yellow_river_ice: {
    id: 'snow_yellow_river_ice',
    name: '雪夜黄河坚冰',
    description: '冰面难行闪避受限，猛攻重击破势大增，虚招闪避略减。',
    backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
    atmosphereMode: 'snow_frost',
    stanceMultipliers: { fierce: 1.35, steady: 1.05, feint: 0.85 },
    suspicionPenaltyOnFierce: 0
  },
  storm_xiaoshang_mud: {
    id: 'storm_xiaoshang_mud',
    name: '暴雨小商河泥淖',
    description: '泥泞陷马步履维艰，虚招诱敌突刺大增，稳守略显滞涩。',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    atmosphereMode: 'rain_mist',
    stanceMultipliers: { fierce: 1.05, steady: 0.9, feint: 1.3 },
    suspicionPenaltyOnFierce: 0
  },
  tangyin_market_square: {
    id: 'tangyin_market_square',
    name: '汤阴集市 · 粮行茶棚外',
    description: '街坊围观，持枪立威以三势相克压服横行恶差。',
    backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
    atmosphereMode: 'day_warm',
    stanceMultipliers: { fierce: 1.05, steady: 1.0, feint: 1.0 },
    suspicionPenaltyOnFierce: 0
  },
  fengling_yellow_river: {
    id: 'fengling_yellow_river',
    name: '黄河风陵渡 · 冰岸前哨',
    description: '朔风卷雪，截杀金骑斥候须防其快马猛攻与回马虚招。',
    backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    atmosphereMode: 'snow_frost',
    stanceMultipliers: { fierce: 1.1, steady: 1.0, feint: 1.15 },
    suspicionPenaltyOnFierce: 0
  },
  yanhe_hall_defense: {
    id: 'yanhe_hall_defense',
    name: '汴京延和殿 · 战守之议',
    description: '靖康元年朝堂战和交锋，慷慨陈辞与引经据典皆可震慑主和廷臣。',
    backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
    atmosphereMode: 'court_incense',
    stanceMultipliers: { fierce: 1.15, steady: 1.15, feint: 1.0 },
    suspicionPenaltyOnFierce: 0
  },
  zichen_hall_jealousy: {
    id: 'zichen_hall_jealousy',
    name: '临安紫宸殿 · 帝心忌武',
    description: '高宗深忌武将邀功，稳守引经据典占优，猛攻强谏反易惹帝心猜忌。',
    backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
    atmosphereMode: 'court_incense',
    stanceMultipliers: { fierce: 0.9, steady: 1.3, feint: 1.15 },
    suspicionPenaltyOnFierce: 8
  },
  fanlou_banquet_duel: {
    id: 'fanlou_banquet_duel',
    name: '樊楼醉饮争锋',
    description: '丝竹喧嚣暗流涌动，攻心机辩与虚招反制格外犀利。',
    backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
    atmosphereMode: 'night_candle',
    stanceMultipliers: { fierce: 0.95, steady: 1.0, feint: 1.25 },
    suspicionPenaltyOnFierce: 0
  }
});

export const DUEL_CARDS = Object.freeze([
  // --- 入门基础木枪秘技札（starter） ---
  {
    id: 'wood_thrust',
    name: '直刺',
    mode: 'martial',
    tier: 'starter',
    stanceTag: 'fierce',
    basePower: 22,
    postureDamage: 24,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_thrust.jpg',
    vfxProfile: 'spear_pierce',
    isSignature: false,
    roleSummary: '猛攻直取中门，专破稳守，重创敌方气势与架势'
  },
  {
    id: 'wood_guard',
    name: '立定',
    mode: 'martial',
    tier: 'starter',
    stanceTag: 'steady',
    basePower: 18,
    postureDamage: 20,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_guard.jpg',
    vfxProfile: 'steady_bastion',
    isSignature: false,
    roleSummary: '稳守沉腰扎马，专破虚招，回稳己方架势并反震敌势'
  },
  {
    id: 'wood_feint',
    name: '虚晃',
    mode: 'martial',
    tier: 'starter',
    stanceTag: 'feint',
    basePower: 20,
    postureDamage: 22,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_feint.jpg',
    vfxProfile: 'coiling_return',
    isSignature: false,
    roleSummary: '虚招佯退引偏，专破猛攻，卸去来势并震散敌方强攻'
  },

  // --- 武艺比武（martial）：7 常驻（差异化初式/重挑/横扫/回马牌画与笔势） + 2 压箱特技 ---
  {
    id: 'liquan_basic',
    name: '沥泉点钢',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'fierce',
    basePower: 22,
    postureDamage: 18,
    comboFrom: null,
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_spear_thrust.jpg',
    vfxProfile: 'spear_pierce',
    isSignature: false,
    roleSummary: '点钢枪尖直刺破守，势沉力猛'
  },
  {
    id: 'tiaohuache_charge',
    name: '挑滑车·破岳',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'fierce',
    basePower: 26,
    postureDamage: 24,
    comboFrom: 'feint',
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_martial_heavy.jpg',
    vfxProfile: 'heavy_cleave',
    isSignature: false,
    roleSummary: '借虚招衔接重枪挑击，破稳守奇效'
  },
  {
    id: 'iron_guard_stance',
    name: '不动如山',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 16,
    postureDamage: 12,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_guard.jpg',
    vfxProfile: 'steady_bastion',
    isSignature: false,
    roleSummary: '横枪立定稳固门户，克制敌方虚招'
  },
  {
    id: 'burenjia_brace',
    name: '重甲锁门',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 18,
    postureDamage: 15,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_martial_sweep.jpg',
    vfxProfile: 'steady_bastion',
    isSignature: false,
    roleSummary: '固守反制诱招，稳扎稳打削敌架势'
  },
  {
    id: 'feint_return_spear',
    name: '回马虚枪',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'feint',
    basePower: 20,
    postureDamage: 22,
    comboFrom: 'steady',
    fieldSynergy: 'storm_xiaoshang_mud',
    artSrc: './assets/cards/card_martial_return.jpg',
    vfxProfile: 'coiling_return',
    isSignature: false,
    roleSummary: '佯退回马点刺，专破敌方猛攻强袭'
  },
  {
    id: 'xiaoshang_thrust',
    name: '小商河突刺',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'feint',
    basePower: 23,
    postureDamage: 20,
    comboFrom: null,
    fieldSynergy: 'storm_xiaoshang_mud',
    artSrc: './assets/cards/card_spear_feint.jpg',
    vfxProfile: 'coiling_return',
    isSignature: false,
    roleSummary: '诡道奇袭破猛攻，泥淖场域威力倍增'
  },
  {
    id: 'pear_blossom_sweep',
    name: '梨花横扫',
    mode: 'martial',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 19,
    postureDamage: 16,
    comboFrom: 'fierce',
    fieldSynergy: null,
    artSrc: './assets/cards/card_martial_sweep.jpg',
    vfxProfile: 'wide_sweep',
    isSignature: false,
    roleSummary: '接猛攻后转横扫稳守，破虚护身'
  },
  {
    id: 'twin_hammer_quake',
    name: '双锤震浮屠',
    mode: 'martial',
    tier: 'trump',
    stanceTag: 'fierce',
    basePower: 38,
    postureDamage: 34,
    comboFrom: 'feint',
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_trump_twin_hammer.jpg',
    cutInArtSrc: './assets/cards/card_trump_twin_hammer.jpg',
    vfxProfile: 'ultimate_twin_hammer',
    isSignature: true,
    cutInSeal: '绝技',
    cutInTagline: '八棱双锤崩坚冰，铁浮屠阵尽摧折',
    roleSummary: '压箱猛攻绝技，一击崩碎铁壁稳守（每场限施一次）'
  },
  {
    id: 'liquan_dragon_break',
    name: '沥泉龙吟斩旗',
    mode: 'martial',
    tier: 'trump',
    stanceTag: 'fierce',
    basePower: 40,
    postureDamage: 36,
    comboFrom: 'steady',
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_trump_liquan_dragon.jpg',
    cutInArtSrc: './assets/cards/card_trump_liquan_dragon.jpg',
    vfxProfile: 'ultimate_dragon_flag',
    isSignature: true,
    cutInSeal: '奥义',
    cutInTagline: '沥泉青龙卷寒雪，孤枪直斩敌帅旗',
    roleSummary: '压箱猛攻绝技，盘龙抖杆直破铁壁稳守（每场限施一次）'
  },

  // --- 朝堂舌战（debate）：专属文战三势牌画与墨浪/经卷/算筹动效 + 2 压箱文战绝唱 ---
  {
    id: 'court_memorial_basic',
    name: '直陈利害',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'fierce',
    basePower: 21,
    postureDamage: 18,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_debate_fierce.jpg',
    vfxProfile: 'debate_decree',
    isSignature: false,
    roleSummary: '慷慨陈词破对方稳守推诿，直击要害'
  },
  {
    id: 'chushibiao_righteous',
    name: '出师表大义',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 20,
    postureDamage: 16,
    comboFrom: null,
    fieldSynergy: 'zichen_hall_jealousy',
    artSrc: './assets/cards/card_debate_steady.jpg',
    vfxProfile: 'debate_canon',
    isSignature: false,
    roleSummary: '引经据典稳守大义，专破奸佞虚言诡辩'
  },
  {
    id: 'classic_precedent',
    name: '借古讽今',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 18,
    postureDamage: 15,
    comboFrom: null,
    fieldSynergy: 'zichen_hall_jealousy',
    artSrc: './assets/cards/card_debate_steady.jpg',
    vfxProfile: 'debate_canon',
    isSignature: false,
    roleSummary: '援引祖宗成法稳守立论，化虚为实'
  },
  {
    id: 'retreat_to_advance',
    name: '以退为进',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'feint',
    basePower: 22,
    postureDamage: 22,
    comboFrom: 'steady',
    fieldSynergy: 'fanlou_banquet_duel',
    artSrc: './assets/cards/card_debate_feint.jpg',
    vfxProfile: 'debate_abacus',
    isSignature: false,
    roleSummary: '顺势设套引蛇出洞，专破对方强硬猛攻'
  },
  {
    id: 'public_opinion_wave',
    name: '太学清议',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'fierce',
    basePower: 24,
    postureDamage: 20,
    comboFrom: 'feint',
    fieldSynergy: null,
    artSrc: './assets/cards/card_debate_fierce.jpg',
    vfxProfile: 'debate_decree',
    isSignature: false,
    roleSummary: '挟满朝公论步步紧逼，破稳守僵局'
  },
  {
    id: 'ledger_cross_exam',
    name: '核账诘问',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'feint',
    basePower: 23,
    postureDamage: 24,
    comboFrom: null,
    fieldSynergy: 'zichen_hall_jealousy',
    artSrc: './assets/cards/card_debate_feint.jpg',
    vfxProfile: 'debate_abacus',
    isSignature: false,
    roleSummary: '冷眼追查账目破绽，反制对方疾言厉色'
  },
  {
    id: 'poetry_shame_foe',
    name: '赋词折辱',
    mode: 'debate',
    tier: 'regular',
    stanceTag: 'steady',
    basePower: 19,
    postureDamage: 17,
    comboFrom: 'fierce',
    fieldSynergy: 'fanlou_banquet_duel',
    artSrc: './assets/cards/card_debate_steady.jpg',
    vfxProfile: 'debate_canon',
    isSignature: false,
    roleSummary: '风雅词章以静制动，破席间浮虚挑衅'
  },
  {
    id: 'manjianghong_oath',
    name: '满江红·泣血抗疏',
    mode: 'debate',
    tier: 'trump',
    stanceTag: 'steady',
    basePower: 38,
    postureDamage: 32,
    comboFrom: 'feint',
    fieldSynergy: 'zichen_hall_jealousy',
    artSrc: './assets/cards/card_trump_manjianghong.jpg',
    cutInArtSrc: './assets/cards/card_trump_manjianghong.jpg',
    vfxProfile: 'ultimate_crimson_poem',
    isSignature: true,
    cutInSeal: '绝唱',
    cutInTagline: '壮怀激烈泣血书，满朝主和尽失色',
    roleSummary: '压箱稳守绝唱，以家国血泪压垮一切奸佞虚辞'
  },
  {
    id: 'cleanse_court_edict',
    name: '清君侧·百官联名',
    mode: 'debate',
    tier: 'trump',
    stanceTag: 'fierce',
    basePower: 40,
    postureDamage: 36,
    comboFrom: 'steady',
    fieldSynergy: null,
    artSrc: './assets/cards/card_trump_cleanse_court.jpg',
    cutInArtSrc: './assets/cards/card_trump_cleanse_court.jpg',
    vfxProfile: 'ultimate_court_edicts',
    isSignature: true,
    cutInSeal: '清流',
    cutInTagline: '百官联署朱印落，奸佞伪策无遁形',
    roleSummary: '压箱猛攻绝疏，百官共署直破朝堂顽固守势'
  }
]);

/**
 * SPEC-141: 女真/金军专属骑战招式库（彻底剥离金军敌将使用「不动如山」或汉家枪法）
 * 并入 CARD_BY_ID 供引擎统一结算，不污染宋军玩家 21 张 DUEL_CARDS 牌匣结构
 */
export const JURCHEN_MARTIAL_CARDS = Object.freeze([
  {
    id: 'jin_wolf_charge',
    name: '狼突铁骑',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'fierce',
    basePower: 23,
    postureDamage: 20,
    comboFrom: null,
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_martial_heavy.jpg',
    vfxProfile: 'heavy_cleave',
    isSignature: false,
    roleSummary: '女真重骑纵马猛冲，势沉力烈专破稳守'
  },
  {
    id: 'jin_curved_saber',
    name: '弯刀裂甲',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'fierce',
    basePower: 22,
    postureDamage: 19,
    comboFrom: 'feint',
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_thrust.jpg',
    vfxProfile: 'spear_pierce',
    isSignature: false,
    roleSummary: '借马速挥胡刀斜劈，凌厉猛攻破开守势'
  },
  {
    id: 'jin_iron_flail',
    name: '骨朵重砸',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'fierce',
    basePower: 25,
    postureDamage: 23,
    comboFrom: null,
    fieldSynergy: 'snow_yellow_river_ice',
    artSrc: './assets/cards/card_martial_heavy.jpg',
    vfxProfile: 'heavy_cleave',
    isSignature: false,
    roleSummary: '北地铁骨朵当头猛砸，重压敌手架势'
  },
  {
    id: 'jin_iron_shield_wall',
    name: '铁甲合围',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'steady',
    basePower: 18,
    postureDamage: 15,
    comboFrom: null,
    fieldSynergy: null,
    artSrc: './assets/cards/card_martial_sweep.jpg',
    vfxProfile: 'steady_bastion',
    isSignature: false,
    roleSummary: '金兵重铠列圆稳守，反制敌方轻巧虚招'
  },
  {
    id: 'jin_horse_brace',
    name: '控鞍横槊',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'steady',
    basePower: 17,
    postureDamage: 14,
    comboFrom: 'fierce',
    fieldSynergy: null,
    artSrc: './assets/cards/card_spear_guard.jpg',
    vfxProfile: 'steady_bastion',
    isSignature: false,
    roleSummary: '勒马横槊护住马前空门，稳守破虚'
  },
  {
    id: 'jin_parthian_shot',
    name: '拐子回射',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'feint',
    basePower: 21,
    postureDamage: 22,
    comboFrom: 'steady',
    fieldSynergy: 'fengling_yellow_river',
    artSrc: './assets/cards/card_martial_return.jpg',
    vfxProfile: 'coiling_return',
    isSignature: false,
    roleSummary: '侧翼骑射佯撤回箭，虚招专破正面猛攻'
  },
  {
    id: 'jin_steppe_feint',
    name: '佯败诱马',
    mode: 'martial',
    tier: 'regular',
    culture: 'jurchen',
    stanceTag: 'feint',
    basePower: 20,
    postureDamage: 20,
    comboFrom: null,
    fieldSynergy: 'fengling_yellow_river',
    artSrc: './assets/cards/card_spear_feint.jpg',
    vfxProfile: 'coiling_return',
    isSignature: false,
    roleSummary: '朔漠骑兵虚晃诱敌深入，反制重锋强攻'
  }
]);

export const CARD_BY_ID = Object.freeze(
  Object.fromEntries([...DUEL_CARDS, ...JURCHEN_MARTIAL_CARDS].map((c) => [c.id, c]))
);

const JURCHEN_OPPONENT_IDS = new Set([
  'wanyan_zongbi',
  'wanyan_loushi',
  'han_chang',
  'jin_patrol_centurion',
  'jin_scout_captain',
  'jin_night_spy',
  'hostile_sentry'
]);

export function isJurchenOpponent(opponent) {
  if (!opponent) return false;
  if (opponent.faction === 'jin_yanjing' || opponent.faction === 'jin_shangjing') return true;
  if (opponent.id && JURCHEN_OPPONENT_IDS.has(opponent.id)) return true;
  const nm = String(opponent.name || '');
  return /完颜|金军|金骑|女真|铁浮屠|兀术|娄室/.test(nm);
}

export function resolveOpponentDeckForFighter(opponent, mode = 'martial', fallbackDeck = null) {
  if (mode === 'martial' && isJurchenOpponent(opponent)) {
    const regularIds = JURCHEN_MARTIAL_CARDS.map((c) => c.id);
    return { regular: regularIds, trump: [] };
  }
  if (fallbackDeck && Array.isArray(fallbackDeck.regular) && fallbackDeck.regular.length > 0) {
    return {
      regular: [...fallbackDeck.regular],
      trump: [...(fallbackDeck.trump || [])]
    };
  }
  const regular = DUEL_CARDS.filter((c) => c.mode === mode && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  return { regular, trump: [] };
}

/**
 * SPEC-132: 时代史实场域隔离——1126 北宋钦宗朝汴京论政绝不早产南宋高宗/秦桧紫宸殿
 */
export function resolveDebatePresetForScenario(scenarioId = '1126_jingkang', nodeId = 'kaifeng') {
  if (scenarioId === '1126_jingkang' && nodeId !== 'linan') {
    return {
      presetId: 'debate_1126_kaifeng',
      fieldId: 'yanhe_hall_defense',
      title: '汴京延和殿 · 战守之议',
      opponent: {
        id: 'geng_nanzhong',
        name: '耿南仲',
        courtesy: '主和廷臣',
        portraitId: 'arch_civil_minister',
        stat: 76
      }
    };
  }
  return {
    presetId: 'debate_qin',
    fieldId: 'zichen_hall_jealousy',
    title: '临安紫宸殿 · 帝心忌武',
    opponent: {
      id: 'qin_hui',
      name: '秦桧',
      courtesy: '会之',
      portraitId: 'hero_qin_hui',
      stat: 86
    }
  };
}

/**
 * 废除空点修业读条：仅通过名师问对、生死险境、名胜游历顿悟解锁秘技
 */
export const ENLIGHTENMENT_TRIALS = Object.freeze([
  {
    id: 'zhou_tong_spear_trial',
    type: 'mentor_trial',
    title: '相州周同问对授艺',
    unlockCardId: 'liquan_dragon_break',
    check: (ctx) => Boolean(ctx.mentorPresent && ctx.duelWon)
  },
  {
    id: 'xiaoshang_brink_awakening',
    type: 'life_death_brink',
    title: '小商河生死绝境顿悟',
    unlockCardId: 'twin_hammer_quake',
    check: (ctx) => Boolean(ctx.survivedLowHp && ctx.inBattle)
  },
  {
    id: 'yueyang_tower_enlightenment',
    type: 'scenic_pilgrimage',
    title: '岳阳楼登临感怀顿悟',
    unlockCardId: 'manjianghong_oath',
    check: (ctx) => Boolean(ctx.visitedLandmark === 'yuezhou_water' && (ctx.artsSkill || 0) >= 75)
  },
  {
    id: 'court_debate_awakening',
    type: 'court_trial',
    title: '殿堂慷慨抗疏顿悟',
    unlockCardId: 'cleanse_court_edict',
    check: (ctx) => Boolean(ctx.debateWon && (ctx.leverageUsed || (ctx.rhetoricSkill || 0) >= 76))
  }
]);
