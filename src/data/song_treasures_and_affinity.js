/**
 * SPEC-141 / SPEC-142: 随身「锦囊」宋代实体宝物库、独立宋代实物器物图标库（assets/items/*.webp）、
 * 坊市名物货单、40 人 0–99 环状相性表与五阶关系阶梯（零 404，零触碰 SPEC-109 锁定文件）
 */

export const SUPPLY_ICON_MAP = Object.freeze({
  coin: './assets/items/item_supply_coin.webp',
  silver: './assets/items/item_gold_ingot.webp',
  grain: './assets/items/item_supply_grain.webp',
  warhorse: './assets/items/item_supply_horse.webp',
  heavyGear: './assets/items/item_supply_gear.webp',
  goldPlaque: './assets/items/item_gold_plaque.webp',
  leverage: './assets/items/item_spy_cipher.webp'
});

export const TREASURE_CATEGORIES = Object.freeze({
  weapon_armor: {
    id: 'weapon_armor',
    label: '兵刃甲胄',
    seal: '器',
    verbLabel: '佩带生效'
  },
  manual_scroll: {
    id: 'manual_scroll',
    label: '兵书秘谱',
    seal: '谱',
    verbLabel: '研习升级'
  },
  curio_talisman: {
    id: 'curio_talisman',
    label: '珍玩军符',
    seal: '珍',
    verbLabel: '赠礼献功'
  },
  medicine_ration: {
    id: 'medicine_ration',
    label: '药石干粮',
    seal: '药',
    verbLabel: '随时服用'
  }
});

export const RARITY_META = Object.freeze({
  common: { id: 'common', label: '凡品', tone: 'bronze', giftBase: 10 },
  fine: { id: 'fine', label: '良品', tone: 'jade', giftBase: 16 },
  rare: { id: 'rare', label: '名品', tone: 'gold', giftBase: 24 },
  peerless: { id: 'peerless', label: '绝品', tone: 'cinnabar', giftBase: 34 }
});

export const TASTE_LABELS_ZH = Object.freeze({
  military_arms: '兵戈军符',
  classics_books: '经史墨宝',
  tea_wine: '名茶佳酿',
  jade_curio: '金石古玩',
  silk_incense: '锦绣名香',
  medicinal_herb: '奇药本草',
  bribe_gold: '金银重礼'
});

/**
 * 宋代四类实体宝物库（共 26 件考据实物）
 * 价格遵循贯文同尺（1.000 贯 = 1000 文）
 */
export const SONG_TREASURES = Object.freeze([
  // ==================== 1. 兵刃甲胄（佩带生效） ====================
  {
    id: 'white_wax_spear',
    name: '周同所赠白蜡木枪',
    category: 'weapon_armor',
    slot: 'weapon',
    rarity: 'fine',
    sealChar: '枪',
    artSrc: './assets/items/item_white_wax_spear.webp',
    priceGuan: 0.6,
    sellGuan: 0.25,
    tasteTag: 'military_arms',
    statBonuses: { martial: 2 },
    duelBonuses: { power: 3, posture: 3 },
    nonSellable: true,
    description: '恩师周同亲授白蜡木枪，枪杆柔韧沉手，出枪直取中门。'
  },
  {
    id: 'heshuo_steel_blade',
    name: '河朔百炼横刀',
    category: 'weapon_armor',
    slot: 'weapon',
    rarity: 'fine',
    sealChar: '刀',
    artSrc: './assets/items/item_steel_blade.webp',
    priceGuan: 0.85,
    sellGuan: 0.42,
    tasteTag: 'military_arms',
    statBonuses: { martial: 3 },
    duelBonuses: { power: 4, posture: 4 },
    description: '河朔义军百炼精钢环首横刀，劈斩铁甲寒光凛冽。'
  },
  {
    id: 'iron_piercer_spearhead',
    name: '破甲精钢枪头',
    category: 'weapon_armor',
    slot: 'weapon',
    rarity: 'rare',
    sealChar: '锋',
    artSrc: './assets/items/item_spearhead.webp',
    priceGuan: 2.4,
    sellGuan: 1.2,
    tasteTag: 'military_arms',
    statBonuses: { martial: 4, strategy: 1 },
    duelBonuses: { power: 5, posture: 6 },
    description: '军器作院冷锻三棱破甲枪簇，专破金军铁浮屠重铠。'
  },
  {
    id: 'liquan_divine_spear',
    name: '沥泉神枪',
    category: 'weapon_armor',
    slot: 'weapon',
    rarity: 'peerless',
    sealChar: '神',
    artSrc: './assets/items/item_liquan_spear.webp',
    priceGuan: 12.0,
    sellGuan: 6.0,
    tasteTag: 'military_arms',
    statBonuses: { martial: 6, strategy: 2 },
    duelBonuses: { power: 8, posture: 8 },
    nonSellable: true,
    description: '丈八点钢沥泉神枪，枪缨如血，阵前横扫千军无匹。'
  },
  {
    id: 'song_buren_scale_vest',
    name: '步人甲玄铁护心镜',
    category: 'weapon_armor',
    slot: 'armor',
    rarity: 'fine',
    sealChar: '甲',
    artSrc: './assets/items/item_buren_armor.webp',
    priceGuan: 1.4,
    sellGuan: 0.7,
    tasteTag: 'military_arms',
    statBonuses: { strategy: 2, martial: 1 },
    duelBonuses: { maxResolve: 14, posture: 4 },
    description: '北宋步人甲精锻护心镜，冷箭重锤难透，立阵稳如磐石。'
  },
  {
    id: 'shanwen_silk_cuirass',
    name: '山文锁子轻铠',
    category: 'weapon_armor',
    slot: 'armor',
    rarity: 'rare',
    sealChar: '铠',
    artSrc: './assets/items/item_shanwen_armor.webp',
    priceGuan: 3.6,
    sellGuan: 1.8,
    tasteTag: 'military_arms',
    statBonuses: { martial: 3, strategy: 2 },
    duelBonuses: { maxResolve: 18, posture: 6 },
    description: '双面织锦衬山文铁甲片，轻便透气而御锋极佳，名将常备。'
  },
  {
    id: 'tiefutu_heavy_plate',
    name: '铁浮屠玄铁札甲',
    category: 'weapon_armor',
    slot: 'armor',
    rarity: 'peerless',
    sealChar: '重',
    artSrc: './assets/items/item_tiefutu_armor.webp',
    priceGuan: 8.5,
    sellGuan: 4.2,
    tasteTag: 'military_arms',
    statBonuses: { martial: 4, strategy: 3 },
    duelBonuses: { maxResolve: 24, posture: 8 },
    description: '沙场缴获金军铁浮屠重铁连环札甲，经改制后如铜墙铁壁。'
  },

  // ==================== 2. 兵书秘谱（研习升级 / 顿悟秘技） ====================
  {
    id: 'drill_spear_manual',
    name: '前军枪棒图谱',
    category: 'manual_scroll',
    rarity: 'fine',
    sealChar: '谱',
    artSrc: './assets/items/item_spear_manual.webp',
    priceGuan: 0.9,
    sellGuan: 0.45,
    tasteTag: 'military_arms',
    studyRewards: { skills: { martial: 4 } },
    description: '东京前军校场老教头秘藏枪棒演练图解，灯下细研颇长实功。'
  },
  {
    id: 'granary_abacus_book',
    name: '转运司核账筹算录',
    category: 'manual_scroll',
    rarity: 'fine',
    sealChar: '算',
    artSrc: './assets/items/item_classics_scroll.webp',
    priceGuan: 1.1,
    sellGuan: 0.55,
    tasteTag: 'classics_books',
    studyRewards: { skills: { commerce: 4, rhetoric: 3 } },
    description: '详载两宋漕粮斗斛核查与盐引拆算之法，研之可洞悉官商弊窦。'
  },
  {
    id: 'zhang_xian_spear_note',
    name: '张宪演武心得札',
    category: 'manual_scroll',
    rarity: 'fine',
    sealChar: '札',
    artSrc: './assets/items/item_spear_manual.webp',
    priceGuan: 1.2,
    sellGuan: 0.6,
    tasteTag: 'military_arms',
    studyRewards: { skills: { martial: 3, strategy: 3 } },
    description: '张宪校场演武手录破骑枪架与行阵呼应心法，字字出于实战。'
  },
  {
    id: 'zongze_sunzi_notes',
    name: '宗泽手批《孙子兵法》',
    category: 'manual_scroll',
    rarity: 'rare',
    sealChar: '兵',
    artSrc: './assets/items/item_war_treatise.webp',
    priceGuan: 3.2,
    sellGuan: 1.6,
    tasteTag: 'classics_books',
    studyRewards: { skills: { strategy: 5, martial: 2 } },
    description: '东京留守宗泽朱笔眉批河朔用兵方略，读毕兵略大进。'
  },
  {
    id: 'wujing_zongyao_fragment',
    name: '《武经总要》火器残卷',
    category: 'manual_scroll',
    rarity: 'rare',
    sealChar: '火',
    artSrc: './assets/items/item_war_treatise.webp',
    priceGuan: 2.8,
    sellGuan: 1.4,
    tasteTag: 'military_arms',
    studyRewards: { skills: { strategy: 4, craftMed: 4 } },
    description: '仁宗朝官修兵书珍本残页，载霹雳炮、火药与守城机括之法。'
  },
  {
    id: 'jinshi_lu_scroll',
    name: '《金石录》残卷',
    category: 'manual_scroll',
    rarity: 'rare',
    sealChar: '墨',
    artSrc: './assets/items/item_classics_scroll.webp',
    priceGuan: 3.0,
    sellGuan: 1.5,
    tasteTag: 'classics_books',
    studyRewards: { skills: { arts: 5, rhetoric: 3 } },
    description: '赵明诚、李清照夫妇毕生考订钟鼎碑帖手录，研之风雅大增。'
  },
  {
    id: 'chunqiu_zhuan_copy',
    name: '胡安国《春秋传》抄本',
    category: 'manual_scroll',
    rarity: 'rare',
    sealChar: '经',
    artSrc: './assets/items/item_classics_scroll.webp',
    priceGuan: 2.6,
    sellGuan: 1.3,
    tasteTag: 'classics_books',
    studyRewards: { skills: { rhetoric: 5, governance: 3 } },
    description: '荆湘大儒阐发尊王攘夷大义之作，朝堂抗疏论政如持利刃。'
  },
  {
    id: 'liquan_secret_manual',
    name: '周同枪谱孤本',
    category: 'manual_scroll',
    rarity: 'peerless',
    sealChar: '绝',
    artSrc: './assets/items/item_spear_manual.webp',
    priceGuan: 6.0,
    sellGuan: 3.0,
    tasteTag: 'military_arms',
    studyRewards: { skills: { martial: 4 }, unlockCardId: 'liquan_dragon_break', fallbackSkillBonus: { martial: 4 } },
    description: '铁臂老宗师压箱孤本枪谱，研透可顿悟绝艺「沥泉龙吟斩旗」。'
  },
  {
    id: 'huiji_medical_manual',
    name: '《太平惠民和剂局方》',
    category: 'manual_scroll',
    rarity: 'fine',
    sealChar: '医',
    artSrc: './assets/items/item_medical_book.webp',
    priceGuan: 1.5,
    sellGuan: 0.75,
    tasteTag: 'medicinal_herb',
    studyRewards: { skills: { craftMed: 5, governance: 2 } },
    description: '宋朝太医局官颁成药方典，军营救治金疮防疫不可或缺。'
  },
  {
    id: 'huangcheng_cipher_manual',
    name: '《皇城司密探录》',
    category: 'manual_scroll',
    rarity: 'rare',
    sealChar: '谍',
    artSrc: './assets/items/item_spy_cipher.webp',
    priceGuan: 2.2,
    sellGuan: 1.1,
    tasteTag: 'military_arms',
    studyRewards: { skills: { espionage: 5, rhetoric: 2 } },
    description: '详录汴京皇城司暗桩联络、夜察屏风与截获金谍密语之术，研之谍略大进。'
  },

  // ==================== 3. 珍玩军符（赠礼 / 献功 / 变卖） ====================
  {
    id: 'ji_qian_roster_scroll',
    name: '【河朔三百八十义勇投名状】',
    category: 'curio_talisman',
    rarity: 'rare',
    sealChar: '名',
    artSrc: './assets/items/item_spy_cipher.webp',
    priceGuan: 0,
    sellGuan: 0,
    tasteTag: 'military_arms',
    nonSellable: true,
    nonGiftable: true,
    description: '磁相古道三百八十名河朔忠义壮士亲署血印名册，沉重如山。'
  },
  {
    id: 'jurchen_wolf_talisman',
    name: '女真狼头铜符',
    category: 'curio_talisman',
    rarity: 'fine',
    sealChar: '符',
    artSrc: './assets/items/item_wolf_talisman.webp',
    priceGuan: 1.6,
    sellGuan: 0.9,
    meritValue: 65,
    tasteTag: 'military_arms',
    description: '金军游奕百户腰间调兵狼头铜符，可上缴留守司换功勋，亦为武将所重。'
  },
  {
    id: 'jin_officer_seal',
    name: '金军千户铜印',
    category: 'curio_talisman',
    rarity: 'rare',
    sealChar: '印',
    artSrc: './assets/items/item_officer_seal.webp',
    priceGuan: 3.4,
    sellGuan: 1.8,
    meritValue: 115,
    tasteTag: 'military_arms',
    description: '阵前缴获女真谋克千户官印，呈缴帅府可记大功，或赠边将佐酒。'
  },
  {
    id: 'bianjing_longjing_tea',
    name: '建溪龙团凤饼茶',
    category: 'curio_talisman',
    rarity: 'fine',
    sealChar: '茶',
    artSrc: './assets/items/item_dragon_tea.webp',
    priceGuan: 0.75,
    sellGuan: 0.4,
    tasteTag: 'tea_wine',
    description: '北苑贡焙龙团小片茶，清芳雅正，文臣名士与词宗尤爱点茶清谈。'
  },
  {
    id: 'fanlou_aged_wine',
    name: '樊楼眉寿陈酿',
    category: 'curio_talisman',
    rarity: 'fine',
    sealChar: '酒',
    artSrc: './assets/items/item_aged_wine.webp',
    priceGuan: 0.65,
    sellGuan: 0.35,
    tasteTag: 'tea_wine',
    description: '东京樊楼地窖十载封泥陈酒，醇厚烈香，武将豪侠把盏最解豪情。'
  },
  {
    id: 'ru_kiln_celadon_cup',
    name: '汝窑天青釉茶盏',
    category: 'curio_talisman',
    rarity: 'rare',
    sealChar: '瓷',
    artSrc: './assets/items/item_ru_celadon.webp',
    priceGuan: 2.2,
    sellGuan: 1.25,
    tasteTag: 'jade_curio',
    description: '雨过天青云破处，北宋官窑秘色绝品，金石藏家与雅士皆视若拱璧。'
  },
  {
    id: 'duanxi_inkstone',
    name: '端溪紫云名砚',
    category: 'curio_talisman',
    rarity: 'rare',
    sealChar: '砚',
    artSrc: './assets/items/item_duanxi_inkstone.webp',
    priceGuan: 1.9,
    sellGuan: 1.05,
    tasteTag: 'classics_books',
    description: '岭南端州老坑青花石砚，发墨如油，士林大儒与词人见之欣喜。'
  },
  {
    id: 'suzhou_cloud_brocade',
    name: '江南云纹绫锦',
    category: 'curio_talisman',
    rarity: 'fine',
    sealChar: '锦',
    artSrc: './assets/items/item_cloud_brocade.webp',
    priceGuan: 1.35,
    sellGuan: 0.75,
    tasteTag: 'silk_incense',
    description: '姑苏官织流云暗纹罗锦，轻若烟霞，勾栏才女与江南商魁颇为倾心。'
  },
  {
    id: 'gold_ingot_box',
    name: '赤金花押银铤匣',
    category: 'curio_talisman',
    rarity: 'rare',
    sealChar: '金',
    artSrc: './assets/items/item_gold_ingot.webp',
    priceGuan: 2.5,
    sellGuan: 2.0,
    tasteTag: 'bribe_gold',
    description: '沉甸甸足色官铸金银铤匣，唯逐利权奸欣然笑纳，忠义清流见之必怒斥。'
  },

  // ==================== 4. 药石干粮（随时服用） ====================
  {
    id: 'heshuo_dried_ration',
    name: '河朔行军干粮肉脯',
    category: 'medicine_ration',
    rarity: 'common',
    sealChar: '粮',
    artSrc: './assets/items/item_dried_ration.webp',
    priceGuan: 0.18,
    sellGuan: 0.08,
    tasteTag: 'tea_wine',
    consumeEffects: { stamina: 35 },
    description: '风干牛羊脯配麦饼，驿路奔波随时充饥，立复行脚气力。'
  },
  {
    id: 'huimin_tonic_pill',
    name: '惠民局活血金疮散',
    category: 'medicine_ration',
    rarity: 'fine',
    sealChar: '散',
    artSrc: './assets/items/item_medicine_gourd.webp',
    priceGuan: 0.45,
    sellGuan: 0.22,
    tasteTag: 'medicinal_herb',
    consumeEffects: { stamina: 45, nextDuelResolve: 10 },
    description: '太医局秘配行军散药，服之舒筋活血，更令下场阵前气势盈满。'
  },
  {
    id: 'ginseng_vital_elixir',
    name: '长白老山参丸',
    category: 'medicine_ration',
    rarity: 'rare',
    sealChar: '参',
    artSrc: './assets/items/item_ginseng_elixir.webp',
    priceGuan: 1.25,
    sellGuan: 0.6,
    tasteTag: 'medicinal_herb',
    consumeEffects: { stamina: 70, nextDuelResolve: 18 },
    description: '辽东榷场流入的百年野山参蜜丸，大补元气，生死硬仗前服用奇效。'
  }
]);

export const TREASURE_BY_ID = Object.freeze(Object.fromEntries(SONG_TREASURES.map((t) => [t.id, t])));

/**
 * 旧纯文本 heirlooms 向结构化实物 ID 的无损兼容映射
 */
export const LEGACY_HEIRLOOM_TO_ITEM_ID = Object.freeze({
  '周同所赠白蜡木枪': 'white_wax_spear',
  '沥泉神枪': 'liquan_divine_spear',
  '《金石录》残卷': 'jinshi_lu_scroll',
  '【河朔三百八十义勇投名状】': 'ji_qian_roster_scroll',
  '宿儒手书荐贤帖': 'chunqiu_zhuan_copy'
});

/**
 * 各聚落坊市可购名物货单（兼顾低价实用药石、相性赠礼与进阶兵刃秘谱）
 */
export const MARKET_STOCK_BY_NODE = Object.freeze({
  kaifeng: ['heshuo_dried_ration', 'huimin_tonic_pill', 'fanlou_aged_wine', 'bianjing_longjing_tea', 'ru_kiln_celadon_cup', 'drill_spear_manual', 'huangcheng_cipher_manual', 'song_buren_scale_vest', 'gold_ingot_box'],
  xiangzhou: ['heshuo_dried_ration', 'huimin_tonic_pill', 'heshuo_steel_blade', 'fanlou_aged_wine', 'drill_spear_manual'],
  taihang_camp: ['heshuo_dried_ration', 'heshuo_steel_blade', 'fanlou_aged_wine', 'huimin_tonic_pill', 'iron_piercer_spearhead'],
  fengling_ferry: ['heshuo_dried_ration', 'ginseng_vital_elixir', 'iron_piercer_spearhead', 'jurchen_wolf_talisman', 'fanlou_aged_wine'],
  linan: ['huimin_tonic_pill', 'bianjing_longjing_tea', 'suzhou_cloud_brocade', 'duanxi_inkstone', 'ru_kiln_celadon_cup', 'chunqiu_zhuan_copy', 'huangcheng_cipher_manual', 'shanwen_silk_cuirass', 'gold_ingot_box'],
  xuyi_market: ['heshuo_dried_ration', 'ginseng_vital_elixir', 'suzhou_cloud_brocade', 'granary_abacus_book', 'iron_piercer_spearhead', 'gold_ingot_box'],
  ezhou: ['heshuo_dried_ration', 'huimin_tonic_pill', 'song_buren_scale_vest', 'shanwen_silk_cuirass', 'wujing_zongyao_fragment', 'fanlou_aged_wine', 'bianjing_longjing_tea'],
  xiangyang: ['heshuo_dried_ration', 'huimin_tonic_pill', 'huiji_medical_manual', 'iron_piercer_spearhead', 'duanxi_inkstone', 'zongze_sunzi_notes'],
  default: ['heshuo_dried_ration', 'huimin_tonic_pill', 'bianjing_longjing_tea', 'fanlou_aged_wine', 'duanxi_inkstone', 'song_buren_scale_vest', 'drill_spear_manual']
});

/**
 * 五阶递进关系阶梯（废除好感 >= 80 一刀切解锁，以点亮式灯印 0/5 ➔ 5/5 逐级升温）
 */
export const RELATION_TIERS = Object.freeze([
  { tier: 0, id: 'unmet', label: '未逢', minPoints: 0, revealDesc: '素昧平生，尚待乱世相逢。' },
  { tier: 1, id: 'acquainted', label: '初识', minPoints: 15, revealDesc: '一面之缘，渐知姓字与志趣相性。' },
  { tier: 2, id: 'familiar', label: '相熟', minPoints: 35, revealDesc: '常有往来，洞悉其平生器物偏好。' },
  { tier: 3, id: 'confidant', label: '知交', minPoints: 60, revealDesc: '引为知音，悉闻生平志向与行藏。' },
  { tier: 4, id: 'sworn', label: '莫逆', minPoints: 85, revealDesc: '肝胆相照，窥得毕生绝艺底蕴。' },
  { tier: 5, id: 'beloved', label: '亲爱', minPoints: 100, revealDesc: '生死契阔，金印启封获赠主人公札！' }
]);

/**
 * 0–99 环状相性距离（0..50）对应的地道宋语评语与增幅倍率（严禁向玩家展示数学不等式）
 */
export const COMPATIBILITY_BANDS = Object.freeze([
  { id: 'soulmate', maxDist: 10, label: '莫逆相投', tone: 'gold', mult: 1.35 },
  { id: 'kindred', maxDist: 20, label: '气味相投', tone: 'jade', mult: 1.15 },
  { id: 'cordial', maxDist: 32, label: '尚称融洽', tone: 'amber', mult: 1.0 },
  { id: 'divergent', maxDist: 42, label: '志趣相左', tone: 'slate', mult: 0.8 },
  { id: 'opposed', maxDist: 50, label: '冰炭难容', tone: 'cinnabar', mult: 0.6 }
]);

/**
 * 自创主角按核心志向推导默认环状相性码与偏好
 */
export const DEFAULT_AFFINITY_BY_ASPIRATION = Object.freeze({
  northern_expedition: { affinityCode: 6, favoriteTastes: ['military_arms', 'classics_books'] },
  protect_people: { affinityCode: 94, favoriteTastes: ['classics_books', 'tea_wine'] },
  chivalrous_freedom: { affinityCode: 22, favoriteTastes: ['tea_wine', 'military_arms'] },
  wealth_power: { affinityCode: 38, favoriteTastes: ['jade_curio', 'silk_incense'] },
  appease_peace: { affinityCode: 54, favoriteTastes: ['jade_curio', 'bribe_gold'] }
});

/**
 * 全 40 位具名人物（+ 常驻同袍吉倩）的 0–99 环状相性码与偏好宝物类目
 * 环形排布：0..14 & 92..99 北伐忠义清流圈 <-> 对跖 46..64 主和权奸与伪齐；16..39 江湖风雅与商贾；68..80 北境金辽猛将
 */
export const CHARACTER_AFFINITY_PROFILES = Object.freeze({
  yue_fei: { affinityCode: 5, favoriteTastes: ['military_arms', 'classics_books'] },
  liang_hongyu: { affinityCode: 2, favoriteTastes: ['military_arms', 'tea_wine'] },
  han_shizhong: { affinityCode: 1, favoriteTastes: ['military_arms', 'tea_wine'] },
  li_qingzhao: { affinityCode: 88, favoriteTastes: ['classics_books', 'jade_curio'] },
  zong_ze: { affinityCode: 6, favoriteTastes: ['classics_books', 'military_arms'] },
  yue_yun: { affinityCode: 4, favoriteTastes: ['military_arms', 'medicinal_herb'] },
  zhang_xian: { affinityCode: 7, favoriteTastes: ['military_arms', 'classics_books'] },
  yang_zaixing: { affinityCode: 12, favoriteTastes: ['military_arms', 'tea_wine'] },
  gao_chong: { affinityCode: 11, favoriteTastes: ['military_arms', 'tea_wine'] },
  wu_jie: { affinityCode: 98, favoriteTastes: ['military_arms', 'medicinal_herb'] },
  niu_gao: { affinityCode: 9, favoriteTastes: ['tea_wine', 'military_arms'] },
  wang_gui: { affinityCode: 11, favoriteTastes: ['military_arms', 'tea_wine'] },
  li_gang: { affinityCode: 96, favoriteTastes: ['classics_books', 'tea_wine'] },
  zhao_ding: { affinityCode: 94, favoriteTastes: ['classics_books', 'tea_wine'] },
  hu_anguo: { affinityCode: 93, favoriteTastes: ['classics_books', 'jade_curio'] },
  zhou_tong: { affinityCode: 3, favoriteTastes: ['military_arms', 'tea_wine'] },
  xin_qiji: { affinityCode: 5, favoriteTastes: ['military_arms', 'classics_books'] },
  yang_miaozhen: { affinityCode: 19, favoriteTastes: ['military_arms', 'silk_incense'] },
  yue_yinping: { affinityCode: 6, favoriteTastes: ['classics_books', 'military_arms'] },
  yan_rui: { affinityCode: 24, favoriteTastes: ['silk_incense', 'classics_books'] },
  tang_wan: { affinityCode: 85, favoriteTastes: ['classics_books', 'tea_wine'] },
  xiao_tabuyan: { affinityCode: 76, favoriteTastes: ['military_arms', 'jade_curio'] },
  song_wusao: { affinityCode: 32, favoriteTastes: ['tea_wine', 'silk_incense'] },
  li_shishi: { affinityCode: 22, favoriteTastes: ['silk_incense', 'jade_curio'] },
  li_wa_er: { affinityCode: 35, favoriteTastes: ['silk_incense', 'bribe_gold'] },
  xu_miaoyun: { affinityCode: 99, favoriteTastes: ['medicinal_herb', 'classics_books'] },
  lin_su_qing: { affinityCode: 95, favoriteTastes: ['classics_books', 'tea_wine'] },
  wanyan_zongbi: { affinityCode: 70, favoriteTastes: ['military_arms', 'jade_curio'] },
  wanyan_loushi: { affinityCode: 72, favoriteTastes: ['military_arms', 'tea_wine'] },
  liu_yu: { affinityCode: 60, favoriteTastes: ['bribe_gold', 'jade_curio'] },
  li_cheng: { affinityCode: 63, favoriteTastes: ['bribe_gold', 'tea_wine'] },
  qin_hui: { affinityCode: 55, favoriteTastes: ['bribe_gold', 'jade_curio'] },
  zhao_gou: { affinityCode: 46, favoriteTastes: ['classics_books', 'jade_curio'] },
  zhang_jun: { affinityCode: 49, favoriteTastes: ['bribe_gold', 'silk_incense'] },
  moqi_xie: { affinityCode: 53, favoriteTastes: ['bribe_gold', 'tea_wine'] },
  liang_xing: { affinityCode: 16, favoriteTastes: ['military_arms', 'tea_wine'] },
  yang_yao: { affinityCode: 29, favoriteTastes: ['military_arms', 'tea_wine'] },
  han_chang: { affinityCode: 68, favoriteTastes: ['military_arms', 'bribe_gold'] },
  shen_wan: { affinityCode: 39, favoriteTastes: ['jade_curio', 'bribe_gold'] },
  wang_yan: { affinityCode: 8, favoriteTastes: ['military_arms', 'medicinal_herb'] },
  // 卷一常驻亲随非宝鉴角色兼容相性
  ji_qian: { affinityCode: 14, favoriteTastes: ['tea_wine', 'military_arms'] }
});

/**
 * 0–99 环状相性最小弧距（范围 0..50）
 */
export function computeCircularAffinityDistance(codeA, codeB) {
  const a = ((Number(codeA) || 0) % 100 + 100) % 100;
  const b = ((Number(codeB) || 0) % 100 + 100) % 100;
  const diff = Math.abs(a - b);
  return Math.min(diff, 100 - diff);
}

export function resolveCharacterAffinityCode(charObj) {
  if (!charObj) return 5;
  if (Number.isInteger(charObj.affinityCode)) return charObj.affinityCode;
  if (charObj.id && CHARACTER_AFFINITY_PROFILES[charObj.id]) {
    return CHARACTER_AFFINITY_PROFILES[charObj.id].affinityCode;
  }
  const asp = DEFAULT_AFFINITY_BY_ASPIRATION[charObj.aspiration];
  return asp ? asp.affinityCode : 18;
}

export function resolveCharacterFavoriteTastes(charObj) {
  if (Array.isArray(charObj?.favoriteTastes) && charObj.favoriteTastes.length) {
    return charObj.favoriteTastes;
  }
  if (charObj?.id && CHARACTER_AFFINITY_PROFILES[charObj.id]) {
    return CHARACTER_AFFINITY_PROFILES[charObj.id].favoriteTastes;
  }
  const asp = DEFAULT_AFFINITY_BY_ASPIRATION[charObj?.aspiration];
  return asp ? asp.favoriteTastes : ['tea_wine', 'classics_books'];
}

export function evaluateCharacterCompatibility(actorChar, targetChar) {
  const codeA = resolveCharacterAffinityCode(actorChar);
  const codeB = resolveCharacterAffinityCode(targetChar);
  const distance = computeCircularAffinityDistance(codeA, codeB);
  const band = COMPATIBILITY_BANDS.find((b) => distance <= b.maxDist) || COMPATIBILITY_BANDS[COMPATIBILITY_BANDS.length - 1];
  return {
    distance,
    bandId: band.id,
    label: band.label,
    tone: band.tone,
    mult: band.mult
  };
}

export function resolveRelationTierFromPoints(bondPoints, met = true) {
  if (!met) return 0;
  const pts = Math.max(0, Math.min(100, Number(bondPoints) || 0));
  let matched = 1;
  for (const row of RELATION_TIERS) {
    if (row.tier === 0) continue;
    if (pts >= row.minPoints) matched = row.tier;
  }
  return matched;
}

export function getRelationTierMeta(tier) {
  const clamped = Math.max(0, Math.min(5, Number(tier) || 0));
  return RELATION_TIERS[clamped] || RELATION_TIERS[0];
}
