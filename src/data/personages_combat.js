/**
 * 《岳飞传：千里江山 × 三国志14》史实人物、八大兵种与五槽关塞工事数据层
 * 整合 CORE_HERO_OFFICERS 核心名将与 2,030+ 史实人物库
 */
import { VERIFIED_OFFICERS_2030 } from './seed_officers_2030.js';

export const TROOP_TYPES_16X12 = {
  buren_heavy_infantry: {
    id: 'buren_heavy_infantry',
    name: '步人甲重步',
    formationName: '方圆',
    category: 'infantry',
    move: 3,
    range: 1,
    atk: 64,
    def: 92,
    armor: 0.72,
    maxFieldRations: 2,
    waterSelfSufficient: false,
    description: '宋军铁甲重步，方圆阵稳守涂色格，防线砥柱。'
  },
  mazha_shock_infantry: {
    id: 'mazha_shock_infantry',
    name: '麻扎刀敢死营',
    formationName: '鱼鳞',
    category: 'infantry',
    move: 3,
    range: 1,
    atk: 88,
    def: 70,
    armor: 0.45,
    maxFieldRations: 2,
    waterSelfSufficient: false,
    antiCavalryPierce: true,
    description: '岳家军破骑利刃，斩马足无视重骑六成甲胄并定身一回合。'
  },
  shenbi_crossbowmen: {
    id: 'shenbi_crossbowmen',
    name: '神臂弓弩营',
    formationName: '雁行',
    category: 'ranged',
    move: 3,
    range: 3,
    atk: 82,
    def: 54,
    armor: 0.30,
    maxFieldRations: 2,
    waterSelfSufficient: false,
    description: '宋军远程主力，射程 3 格，可配合猛火油火箭焚阵。'
  },
  beiwei_heavy_cavalry: {
    id: 'beiwei_heavy_cavalry',
    name: '背嵬重骑',
    formationName: '锋矢',
    category: 'cavalry',
    move: 5,
    range: 1,
    atk: 98,
    def: 84,
    armor: 0.68,
    maxFieldRations: 3,
    waterSelfSufficient: false,
    description: '岳飞亲卫王牌，初始 3 珠行粮，助跑冲锋破阵摧枯拉朽。'
  },
  jurchen_tiefutu_cavalry: {
    id: 'jurchen_tiefutu_cavalry',
    name: '金军铁浮屠',
    formationName: '铁浮屠',
    category: 'cavalry',
    move: 4,
    range: 1,
    atk: 94,
    def: 90,
    armor: 0.78,
    maxFieldRations: 2,
    waterSelfSufficient: false,
    description: '女真具装连环重骑，甲厚势猛，忌麻扎刀斫马足与破冰沉江。'
  },
  xixia_tieyaozi_cavalry: {
    id: 'xixia_tieyaozi_cavalry',
    name: '西夏铁鹞子',
    formationName: '钩行',
    category: 'cavalry',
    move: 5,
    range: 1,
    atk: 90,
    def: 76,
    armor: 0.62,
    maxFieldRations: 3,
    waterSelfSufficient: false,
    description: '西夏劲骑，钩行阵机动突击，随军行粮 3 珠。'
  },
  steppe_light_cavalry: {
    id: 'steppe_light_cavalry',
    name: '漠北游骑',
    formationName: '长蛇',
    category: 'cavalry',
    move: 6,
    range: 1,
    atk: 72,
    def: 52,
    armor: 0.28,
    maxFieldRations: 2,
    waterSelfSufficient: false,
    description: '长蛇阵轻骑机动最远，擅侧背迂回涂色袭扰。'
  },
  paddle_wheel_navy: {
    id: 'paddle_wheel_navy',
    name: '拍竿大车船',
    formationName: '楼船',
    category: 'navy',
    move: 4,
    range: 2,
    atk: 90,
    def: 82,
    armor: 0.64,
    maxFieldRations: 3,
    waterSelfSufficient: true,
    description: '长江水师巨舰，江河格水路漕运自给永不断粮，拍竿碎敌浮筏。'
  }
};

export const PASS_FORTIFICATION_SLOTS = [
  {
    slotIndex: 1,
    fortId: 'yangma_fortress',
    name: '羊马城堡',
    maxDurability: 420,
    atk: 0,
    range: 0,
    isSupplyAnchor: true,
    description: '外郭石垒兵站锚点，连通本阵粮道并庇护守军。'
  },
  {
    slotIndex: 2,
    fortId: 'shenbi_crossbow_tower',
    name: '神臂弩楼',
    maxDurability: 340,
    atk: 76,
    range: 3,
    isSupplyAnchor: false,
    description: '高耸木石弩台，每回合自动攒射 3 格内敌军。'
  },
  {
    slotIndex: 3,
    fortId: 'fierce_fire_oil_trap',
    name: '九龙猛火油暗道',
    maxDurability: 260,
    atk: 120,
    range: 2,
    isSupplyAnchor: false,
    description: '地下石脂油管伏阵，可主动引爆化关前 7 格为烈焰火海。'
  },
  {
    slotIndex: 4,
    fortId: 'military_music_terrace',
    name: '军乐高台',
    maxDurability: 280,
    atk: 0,
    range: 3,
    isSupplyAnchor: false,
    description: '鸣金击鼓激励三军，每回合令 3 格内友军士气额外 +6。'
  },
  {
    slotIndex: 5,
    fortId: 'caltrop_abatis',
    name: '铁蒺藜鹿角',
    maxDurability: 300,
    atk: 24,
    range: 1,
    isSupplyAnchor: false,
    description: '阻滞骑兵突进之险障，敌骑踏邻受刺损兵减速。'
  }
];

export const CORE_HERO_OFFICERS = [
  {
    id: 'hero_yue_fei',
    name: '岳飞',
    courtesy: '鹏举',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1103,
    gender: 'M',
    stats: { command: 99, martial: 96, intellect: 88, politics: 79, charisma: 98 },
    affinity: 25,
    trait: 'beiwei_jingzhong',
    role: 'frontier_marshal',
    bio: '字鹏举，相州汤阴人，精忠报国，统率岳家军百战百胜。'
  },
  {
    id: 'hero_yue_yun',
    name: '岳云',
    courtesy: '应祥',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1119,
    gender: 'M',
    stats: { command: 88, martial: 95, intellect: 68, politics: 56, charisma: 86 },
    affinity: 25,
    trait: 'shuangchui_xianzhen',
    role: 'martial_grandmaster',
    bio: '岳飞长子，十二岁从军，手挥八十斤铁椎冲锋在前，屡破金兵铁浮屠。'
  },
  {
    id: 'hero_han_shizhong',
    name: '韩世忠',
    courtesy: '良臣',
    tier: 'song_military',
    faction: 'song_han',
    cityId: 'zhenjiang',
    birthYear: 1089,
    gender: 'M',
    stats: { command: 94, martial: 92, intellect: 82, politics: 68, charisma: 90 },
    affinity: 28,
    trait: 'huangtiandang_shuizhan',
    role: 'frontier_marshal',
    bio: '字良臣，延安人，黄天荡以八千水师扼守四太子十万归路。'
  },
  {
    id: 'hero_liang_hongyu',
    name: '梁红玉',
    courtesy: '无瑕',
    tier: 'song_military',
    faction: 'song_han',
    cityId: 'zhenjiang',
    birthYear: 1102,
    gender: 'F',
    stats: { command: 87, martial: 82, intellect: 86, politics: 74, charisma: 94 },
    affinity: 28,
    trait: 'leigu_zhuzhan',
    role: 'frontier_marshal',
    bio: '韩世忠夫人，黄天荡之战亲执桴鼓指挥水军，震慑金师。'
  },
  {
    id: 'hero_wu_jie',
    name: '吴玠',
    courtesy: '晋卿',
    tier: 'song_military',
    faction: 'song_wu',
    cityId: 'xingzhou',
    birthYear: 1093,
    gender: 'M',
    stats: { command: 95, martial: 86, intellect: 89, politics: 82, charisma: 91 },
    affinity: 30,
    trait: 'xianrenguan_shouyu',
    role: 'frontier_marshal',
    bio: '字晋卿，德顺军陇干人，和尚原、仙人关大破完颜宗弼，保全川陕。'
  },
  {
    id: 'hero_wu_lin',
    name: '吴璘',
    courtesy: '唐卿',
    tier: 'song_military',
    faction: 'song_wu',
    cityId: 'xingzhou',
    birthYear: 1102,
    gender: 'M',
    stats: { command: 91, martial: 84, intellect: 87, politics: 78, charisma: 88 },
    affinity: 30,
    trait: 'diezhen_lianfa',
    role: 'frontier_marshal',
    bio: '吴玠之弟，创叠阵法以强弩长枪轮番出击，屡克金军重骑。'
  },
  {
    id: 'hero_yang_zaixing',
    name: '杨再兴',
    courtesy: '再兴',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1104,
    gender: 'M',
    stats: { command: 82, martial: 97, intellect: 65, politics: 48, charisma: 84 },
    affinity: 25,
    trait: 'xiaoshangqiao_siwei',
    role: 'martial_grandmaster',
    bio: '岳家军第一猛将，小商河单骑冲阵，身中数十箭仍杀敌数百。'
  },
  {
    id: 'hero_gao_chong',
    name: '高宠',
    courtesy: '虎臣',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1108,
    gender: 'M',
    stats: { command: 84, martial: 99, intellect: 62, politics: 45, charisma: 82 },
    affinity: 25,
    trait: 'tiao_huache',
    role: 'martial_grandmaster',
    bio: '南宋开平王高怀德之后，勇冠三军，连挑金军铁滑车，威震河朔。'
  },
  {
    id: 'hero_zong_ze',
    name: '宗泽',
    courtesy: '汝霖',
    tier: 'song_military',
    faction: 'song_court',
    cityId: 'kaifeng',
    birthYear: 1060,
    gender: 'M',
    stats: { command: 93, martial: 70, intellect: 92, politics: 94, charisma: 97 },
    affinity: 25,
    trait: 'guo_he_sandu',
    role: 'civil_minister',
    bio: '字汝霖，东京留守，临终犹高呼“过河！过河！过河！”提拔岳飞于行伍。'
  },
  {
    id: 'hero_zhang_xian',
    name: '张宪',
    courtesy: '宪之',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1101,
    gender: 'M',
    stats: { command: 90, martial: 88, intellect: 80, politics: 74, charisma: 86 },
    affinity: 25,
    trait: 'beiwei_fushuai',
    role: 'frontier_marshal',
    bio: '岳家军前军副统制，岳飞左膀右臂，忠肝义胆誓死不渝。'
  },
  {
    id: 'hero_niu_gao',
    name: '牛皋',
    courtesy: '伯远',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1087,
    gender: 'M',
    stats: { command: 81, martial: 91, intellect: 64, politics: 52, charisma: 80 },
    affinity: 25,
    trait: 'podi_qibing',
    role: 'martial_grandmaster',
    bio: '字伯远，汝州鲁山人，勇猛豪爽，屡随岳飞破伪齐、击金军。'
  },
  {
    id: 'hero_wang_gui',
    name: '王贵',
    courtesy: '贵之',
    tier: 'song_military',
    faction: 'song_yue',
    cityId: 'ezhou',
    birthYear: 1098,
    gender: 'M',
    stats: { command: 85, martial: 82, intellect: 76, politics: 70, charisma: 78 },
    affinity: 25,
    trait: 'zhongjun_wenjian',
    role: 'frontier_marshal',
    bio: '岳家军中军统制，随岳飞转战江南中原，颍昌之战大捷。'
  },
  {
    id: 'hero_zhang_jun',
    name: '张俊',
    courtesy: '伯英',
    tier: 'song_military',
    faction: 'song_zhang',
    cityId: 'jiankang',
    birthYear: 1086,
    gender: 'M',
    stats: { command: 80, martial: 75, intellect: 76, politics: 72, charisma: 68 },
    affinity: 48,
    trait: 'jiangdong_fangwei',
    role: 'frontier_marshal',
    bio: '南宋中兴四将之一，镇守建康府，惜其畏敌保身。'
  },
  {
    id: 'hero_li_qingzhao',
    name: '李清照',
    courtesy: '易安',
    tier: 'song_literati_artisan',
    faction: 'song_court',
    cityId: 'linan',
    birthYear: 1084,
    gender: 'F',
    stats: { command: 38, martial: 30, intellect: 96, politics: 78, charisma: 97 },
    affinity: 26,
    trait: 'qilv_wenxin',
    role: 'literary_master',
    bio: '号易安居士，千古第一才女，词风婉约亦具“生当作人杰”豪气。'
  },
  {
    id: 'hero_wanyan_zongbi',
    name: '完颜宗弼',
    courtesy: '兀术',
    tier: 'jurchen_royalty',
    faction: 'jin_yanjing',
    cityId: 'yanjing',
    birthYear: 1100,
    gender: 'M',
    stats: { command: 95, martial: 91, intellect: 86, politics: 83, charisma: 92 },
    affinity: 128,
    trait: 'tiefutu_duzhen',
    role: 'frontier_marshal',
    bio: '金太祖第四子，汉名宗弼，人称四太子，统帅铁浮屠与拐子马纵横中原。'
  },
  {
    id: 'hero_wanyan_loushi',
    name: '完颜娄室',
    courtesy: '斡里衍',
    tier: 'jurchen_royalty',
    faction: 'jin_yanjing',
    cityId: 'yanan',
    birthYear: 1078,
    gender: 'M',
    stats: { command: 94, martial: 89, intellect: 88, politics: 76, charisma: 89 },
    affinity: 129,
    trait: 'guanshan_benxi',
    role: 'frontier_marshal',
    bio: '金国名将，灭辽平陕战功卓著，与吴玠、宗泽对垒。'
  },
  {
    id: 'hero_wanyan_salihe',
    name: '完颜撒离喝',
    courtesy: '杲',
    tier: 'jurchen_royalty',
    faction: 'jin_yanjing',
    cityId: 'fengxiang',
    birthYear: 1096,
    gender: 'M',
    stats: { command: 86, martial: 84, intellect: 78, politics: 70, charisma: 79 },
    affinity: 130,
    trait: 'guanshan_benxi',
    role: 'frontier_marshal',
    bio: '金军西路主将之一，屡攻仙人关与川陕要道。'
  },
  {
    id: 'hero_wanyan_chang',
    name: '完颜昌',
    courtesy: '挞懒',
    tier: 'jurchen_royalty',
    faction: 'jin_shangjing',
    cityId: 'huining',
    birthYear: 1082,
    gender: 'M',
    stats: { command: 82, martial: 74, intellect: 85, politics: 84, charisma: 76 },
    affinity: 132,
    trait: 'beihai_jujian',
    role: 'civil_minister',
    bio: '金国宗室重臣，曾主议和与扶持伪齐政权。'
  },
  {
    id: 'hero_liu_yu',
    name: '刘豫',
    courtesy: '彦游',
    tier: 'northern_han_warlord',
    faction: 'wei_qi',
    cityId: 'kaifeng',
    birthYear: 1073,
    gender: 'M',
    stats: { command: 62, martial: 48, intellect: 74, politics: 68, charisma: 45 },
    affinity: 112,
    trait: 'licai',
    role: 'sovereign',
    bio: '伪齐皇帝，金人所立傀儡，据守开封与大名府。'
  }
];

function normalizeSeedOfficer(row) {
  const [id, name, courtesy, tier, faction, cityId, activeYear, statArr, affinity, trait, role, _extra, bio] = row;
  const [command = 65, martial = 60, intellect = 65, politics = 65, charisma = 65] = Array.isArray(statArr) ? statArr : [];
  const gender = /夫人|娘|姬|后|公主|红玉|清照/.test(`${name} ${courtesy || ''}`) ? 'F' : 'M';
  return {
    id,
    name,
    courtesy: courtesy || name,
    tier,
    faction,
    cityId,
    birthYear: Math.max(1040, (activeYear || 1134) - 34),
    gender,
    stats: { command, martial, intellect, politics, charisma },
    affinity: affinity ?? 60,
    trait: trait || 'anmin',
    role: role || 'civil_minister',
    bio: bio || `${name}，宋金时期史实人物。`
  };
}

const mergedMap = new Map();
const usedNames = new Set();

for (const hero of CORE_HERO_OFFICERS) {
  mergedMap.set(hero.id, hero);
  usedNames.add(hero.name);
}

for (const rawRow of VERIFIED_OFFICERS_2030) {
  const normalized = normalizeSeedOfficer(rawRow);
  if (usedNames.has(normalized.name) && (normalized.name === '宗泽' || normalized.name === '完颜娄室')) {
    mergedMap.set(normalized.id, {
      ...normalized,
      stats: { ...normalized.stats }
    });
    continue;
  }
  if (!mergedMap.has(normalized.id)) {
    mergedMap.set(normalized.id, normalized);
    usedNames.add(normalized.name);
  }
}

export const ALL_PERSONAGES = Array.from(mergedMap.values());
export const PERSONAGES_BY_ID = Object.fromEntries(ALL_PERSONAGES.map((p) => [p.id, p]));

const PERSONAGES_BY_NAME = new Map();
for (const p of ALL_PERSONAGES) {
  if (!PERSONAGES_BY_NAME.has(p.name)) PERSONAGES_BY_NAME.set(p.name, p);
}

export function getPersonageById(idOrObj) {
  if (!idOrObj) return null;
  if (typeof idOrObj === 'object') {
    if (idOrObj.id && PERSONAGES_BY_ID[idOrObj.id]) {
      return { ...PERSONAGES_BY_ID[idOrObj.id], ...idOrObj };
    }
    if (idOrObj.name && PERSONAGES_BY_NAME.has(idOrObj.name)) {
      return { ...PERSONAGES_BY_NAME.get(idOrObj.name), ...idOrObj };
    }
    return idOrObj;
  }
  if (PERSONAGES_BY_ID[idOrObj]) return PERSONAGES_BY_ID[idOrObj];
  if (PERSONAGES_BY_NAME.has(idOrObj)) return PERSONAGES_BY_NAME.get(idOrObj);
  return null;
}

export function getPersonageByName(name) {
  return PERSONAGES_BY_NAME.get(name) || null;
}
