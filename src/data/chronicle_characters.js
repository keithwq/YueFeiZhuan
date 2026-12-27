/**
 * SPEC-102 / SPEC-141: 1126/1134 双史实剧本编年史人物池（男女 100% 平权 · 25%-35% 高厚度女性群像）
 * 核心活跃池共 40 位具名人物（其中女性 12 位 = 30.0%，严格落于 25%-35% 宪章区间），全员配备 0–99 环状相性码与宝物偏好类目
 */
import { CHARACTER_AFFINITY_PROFILES } from './song_treasures_and_affinity.js';

export const ASPIRATIONS = Object.freeze([
  'northern_expedition', // 誓死北伐
  'protect_people',      // 保境恤民
  'appease_peace',       // 苟安主和
  'wealth_power',        // 逐利慕权
  'chivalrous_freedom'   // 快意恩仇
]);

export const SOCIAL_POSITIONS = Object.freeze([
  'commoner',            // 在野布衣
  'court_commission',    // 朝廷差遣（官/职/差遣分离）
  'bandit_chief',        // 忠义山河寨主
  'merchant_owner',      // 商号/酒楼大东家
  'envoy_spy'            // 使节密探
]);

export const SKILL_KEYS = Object.freeze([
  'strategy',   // 兵略
  'martial',    // 武艺
  'governance', // 政事理财
  'rhetoric',   // 纵横辩才
  'commerce',   // 市舶商算
  'craftMed',   // 营造医道
  'arts',       // 诗词金石风雅
  'espionage'   // 谍略机变
]);

/**
 * SPEC-142: 「八方玉盘 · 八艺」对称顺时针八轴元数据（自正北 12 点位起算，四组对称轴）
 */
export const EIGHT_ARTS_META = Object.freeze([
  { key: 'strategy', shortLabel: '兵略', fullLabel: '兵略统帅', roleHint: '沙场布阵、军令运筹与统率三军' },
  { key: 'martial', shortLabel: '武艺', fullLabel: '阵前武艺', roleHint: '1v1 枪棒交锋与孤骑冲阵斩旗' },
  { key: 'espionage', shortLabel: '谍略', fullLabel: '谍略机变', roleHint: '暗桩监听、夜访抓把柄与反间侦缉' },
  { key: 'commerce', shortLabel: '商算', fullLabel: '市舶商算', roleHint: '南北行商、茶马市易与筹措军饷' },
  { key: 'craftMed', shortLabel: '医工', fullLabel: '营造医道', roleHint: '城防军械营造与惠民药局救伤' },
  { key: 'arts', shortLabel: '风雅', fullLabel: '诗词风雅', roleHint: '雅集填词、金石鉴藏与文士结交' },
  { key: 'rhetoric', shortLabel: '辩才', fullLabel: '纵横辩才', roleHint: '朝堂舌战、公堂核账与纵横游说' },
  { key: 'governance', shortLabel: '政事', fullLabel: '政事理财', roleHint: '州县治政、抚民屯田与清肃吏治' }
]);

export const SKILL_LABEL_EIGHT_ZH = Object.freeze({
  strategy: '兵略',
  martial: '武艺',
  governance: '政事理财',
  rhetoric: '纵横辩才',
  commerce: '市舶商算',
  craftMed: '营造医道',
  arts: '诗词风雅',
  espionage: '谍略机变'
});

/**
 * 40 位具名人物史实第 8 维「谍略机变」基数（独立字典保持既有 40 人表简洁零错行）
 */
const CHARACTER_ESPIONAGE_BASE = Object.freeze({
  yue_fei: 78,
  liang_hongyu: 88,
  han_shizhong: 76,
  li_qingzhao: 74,
  zong_ze: 82,
  yue_yun: 64,
  zhang_xian: 76,
  yang_zaixing: 62,
  gao_chong: 56,
  wu_jie: 80,
  niu_gao: 68,
  wang_gui: 70,
  li_gang: 78,
  zhao_ding: 80,
  hu_anguo: 66,
  zhou_tong: 72,
  xin_qiji: 86,
  yang_miaozhen: 80,
  yue_yinping: 76,
  yan_rui: 88,
  tang_wan: 70,
  xiao_tabuyan: 85,
  song_wusao: 86,
  li_shishi: 92,
  li_wa_er: 90,
  xu_miaoyun: 72,
  lin_su_qing: 84,
  wanyan_zongbi: 84,
  wanyan_loushi: 86,
  liu_yu: 74,
  li_cheng: 68,
  qin_hui: 94,
  zhao_gou: 82,
  zhang_jun: 78,
  moqi_xie: 89,
  liang_xing: 88,
  yang_yao: 82,
  han_chang: 74,
  shen_wan: 87,
  wang_yan: 80
});

/**
 * 为任意人物或旧存档技能对象安全补全八艺（特别是第 8 维 espionage）
 */
export function ensureEightArtsSkills(rawSkills = {}, fallbackChar = null) {
  const s = rawSkills && typeof rawSkills === 'object' ? rawSkills : {};
  const strategy = Number.isFinite(s.strategy) ? s.strategy : 65;
  const martial = Number.isFinite(s.martial) ? s.martial : 65;
  const governance = Number.isFinite(s.governance) ? s.governance : 65;
  const rhetoric = Number.isFinite(s.rhetoric) ? s.rhetoric : 65;
  const commerce = Number.isFinite(s.commerce) ? s.commerce : 65;
  const craftMed = Number.isFinite(s.craftMed) ? s.craftMed : 65;
  const arts = Number.isFinite(s.arts) ? s.arts : 65;
  const fallbackEsp = fallbackChar?.id && Number.isFinite(CHARACTER_ESPIONAGE_BASE[fallbackChar.id])
    ? CHARACTER_ESPIONAGE_BASE[fallbackChar.id]
    : Math.round((strategy + rhetoric) / 2);
  const espionage = Number.isFinite(s.espionage) ? s.espionage : fallbackEsp;
  return { strategy, martial, governance, rhetoric, commerce, craftMed, arts, espionage };
}

export const SCENARIO_DEFS = Object.freeze({
  '1126_jingkang': {
    id: '1126_jingkang',
    title: '靖康元年 · 潜龙在渊',
    eraSeal: '靖康',
    bannerTitle: '靖康元年 · 汴京风云',
    year: 1126,
    subtitle: '铁骑渡河逼东京，老帅宗泽力挽危局；岳飞以相州小校投军效命，山河生死系于一念。',
    starterProtagonists: ['yue_fei', 'zong_ze', 'liang_hongyu', 'li_qingzhao', 'wanyan_zongbi', 'song_wusao']
  },
  '1134_shaoxing': {
    id: '1134_shaoxing',
    title: '绍兴四年 · 气吞襄汉',
    eraSeal: '绍兴',
    bannerTitle: '绍兴四年 · 襄汉北伐',
    year: 1134,
    subtitle: '岳飞开府鄂州，厉兵背嵬誓复襄阳六郡；临安行在暗流渐起，前线与朝堂双线博弈。',
    starterProtagonists: ['yue_fei', 'liang_hongyu', 'wanyan_zongbi', 'li_qingzhao', 'song_wusao', 'liang_xing']
  }
});

/**
 * 跨年代核心人物的真实编年史官职与驻地覆盖（1126 靖康 vs 1134 绍兴，绝不穿帮）
 */
export const SCENARIO_CHARACTER_OVERRIDES = Object.freeze({
  '1126_jingkang': {
    yue_fei: {
      homeNodeId: 'xiangzhou',
      faction: 'song_court',
      initialPost: { type: 'commoner', nodeId: 'xiangzhou', postTitle: '相州汤阴 · 白身庄客', exclusive: false },
      skills: {
        strategy: 62,
        martial: 72,
        governance: 52,
        rhetoric: 56,
        commerce: 48,
        craftMed: 50,
        arts: 64,
        espionage: 60
      },
      traits: ['天生神力', '白蜡木枪', '汤阴寒门']
    },
    liang_hongyu: {
      homeNodeId: 'kaifeng',
      faction: 'song_court',
      initialPost: { type: 'commoner', nodeId: 'kaifeng', postTitle: '京口随军 · 韩府巾帼', exclusive: false }
    },
    li_qingzhao: {
      homeNodeId: 'kaifeng',
      faction: 'song_court',
      initialPost: { type: 'commoner', nodeId: 'kaifeng', postTitle: '汴京词宗 · 金石藏家', exclusive: false }
    },
    wanyan_zongbi: {
      homeNodeId: 'xiangzhou',
      faction: 'jin_yanjing',
      initialPost: { type: 'court_commission', nodeId: 'xiangzhou', postTitle: '金军南下先锋统帅', exclusive: true }
    },
    song_wusao: {
      homeNodeId: 'kaifeng',
      faction: 'song_court',
      initialPost: { type: 'merchant_owner', nodeId: 'kaifeng', postTitle: '汴京樊楼外坊酒肆东家', exclusive: false }
    }
  },
  '1134_shaoxing': {}
});

export function resolveCharacterForScenario(char, scenarioId = '1134_shaoxing') {
  if (!char) return char;
  const ov = SCENARIO_CHARACTER_OVERRIDES[scenarioId]?.[char.id];
  if (!ov) return char;
  return {
    ...char,
    homeNodeId: ov.homeNodeId || char.homeNodeId,
    faction: ov.faction || char.faction,
    initialPost: ov.initialPost ? { ...ov.initialPost } : { ...char.initialPost },
    skills: ov.skills ? { ...char.skills, ...ov.skills } : { ...char.skills },
    traits: Array.isArray(ov.traits) ? [...ov.traits] : [...(char.traits || [])]
  };
}

function mkChar(
  id, name, courtesy, gender, faction, homeNodeId, appearYear, deathYear,
  initialPost, aspiration, factionClique, skills, traits, portraitId, unlockCardBio
) {
  const [strategy, martial, governance, rhetoric, commerce, craftMed, arts] = skills;
  const espionage = Number.isFinite(CHARACTER_ESPIONAGE_BASE[id])
    ? CHARACTER_ESPIONAGE_BASE[id]
    : Math.round((strategy + rhetoric) / 2);
  const affProfile = CHARACTER_AFFINITY_PROFILES[id] || { affinityCode: 20, favoriteTastes: ['tea_wine', 'classics_books'] };
  return {
    id,
    name,
    courtesy,
    gender,
    faction,
    homeNodeId,
    appearYear,
    deathYear,
    initialPost,
    aspiration,
    factionClique,
    affinityCode: affProfile.affinityCode,
    favoriteTastes: [...affProfile.favoriteTastes],
    skills: { strategy, martial, governance, rhetoric, commerce, craftMed, arts, espionage },
    traits,
    portraitId,
    unlockCardBio
  };
}

/**
 * 40 位具名核心人物（28 男 + 12 女 = 30.0% 高厚度女性群像）
 */
export const CHRONICLE_CHARACTERS = Object.freeze([
  // --- 核心名将与主战清流 ---
  mkChar('yue_fei', '岳飞', '鹏举', 'M', 'song_yue', 'ezhou', 1122, 1142,
    { type: 'court_commission', nodeId: 'ezhou', postTitle: '荆湖南北襄阳府路制置使', exclusive: true },
    'northern_expedition', 'war_hawks', [97, 96, 86, 82, 74, 72, 91],
    ['尽忠报国', '背嵬统帅', '满江红词宗'], 'hero_yue_fei', '三十功名尘与土，八千里路云和月。'),

  mkChar('liang_hongyu', '梁红玉', '安国夫人', 'F', 'song_han', 'huangtiandang', 1121, 1153,
    { type: 'court_commission', nodeId: 'huangtiandang', postTitle: '扬国夫人·江防桴鼓主将', exclusive: true },
    'northern_expedition', 'war_hawks', [92, 87, 81, 88, 76, 68, 84],
    ['桴鼓震江', '巾帼挂帅', '明辨风月'], 'hero_liang_hongyu', '亲执桴鼓阻金师四十八日，巾帼亦定山河。'),

  mkChar('han_shizhong', '韩世忠', '良臣', 'M', 'song_han', 'chuzhou', 1120, 1151,
    { type: 'court_commission', nodeId: 'chuzhou', postTitle: '淮东宣抚使', exclusive: true },
    'northern_expedition', 'war_hawks', [93, 95, 76, 80, 72, 74, 73],
    ['泼韩五', '克敌弓', '清流硬汉'], 'hero_han_shizhong', '莫须有三字，何以服天下！'),

  mkChar('li_qingzhao', '李清照', '易安居士', 'F', 'song_court', 'linan', 1105, 1155,
    { type: 'commoner', nodeId: 'linan', postTitle: '临安词宗·金石鉴藏家', exclusive: false },
    'protect_people', 'war_hawks', [64, 42, 82, 95, 79, 76, 99],
    ['千古词宗', '金石考据', '直笔骂奸'], 'hero_li_qingzhao', '生当作人杰，死亦为鬼雄。至今思项羽，不肯过江东。'),

  mkChar('zong_ze', '宗泽', '汝霖', 'M', 'song_court', 'kaifeng', 1100, 1128,
    { type: 'court_commission', nodeId: 'kaifeng', postTitle: '东京留守', exclusive: true },
    'northern_expedition', 'war_hawks', [94, 76, 92, 90, 78, 75, 86],
    ['三呼渡河', '宗爷爷', '识拔岳飞'], 'hero_zong_ze', '出师未捷身先死，三呼过河壮汴京。'),

  mkChar('yue_yun', '岳云', '应祥', 'M', 'song_yue', 'ezhou', 1131, 1142,
    { type: 'court_commission', nodeId: 'ezhou', postTitle: '赢官人·背嵬先锋将', exclusive: false },
    'northern_expedition', 'war_hawks', [82, 96, 65, 68, 60, 62, 66],
    ['双锤破阵', '少年无双'], 'hero_yue_yun', '年十二从军，双锤八十斤，战功居首。'),

  mkChar('zhang_xian', '张宪', '子刚', 'M', 'song_yue', 'ezhou', 1125, 1142,
    { type: 'court_commission', nodeId: 'ezhou', postTitle: '岳家军前军统制', exclusive: false },
    'northern_expedition', 'war_hawks', [89, 91, 82, 76, 74, 70, 72],
    ['铁血副帅', '代管军务'], 'hero_zhang_xian', '岳家军第一副帅，严刑拷掠终不屈诬。'),

  mkChar('yang_zaixing', '杨再兴', '继武', 'M', 'song_yue', 'ezhou', 1126, 1140,
    { type: 'court_commission', nodeId: 'ezhou', postTitle: '踏白军猛将', exclusive: false },
    'chivalrous_freedom', 'war_hawks', [78, 98, 52, 60, 50, 58, 55],
    ['小商河魂', '单骑冲阵'], 'hero_yang_zaixing', '三百骑冲金十万众，焚尸得箭镞二升。'),

  mkChar('gao_chong', '高宠', '玄霸', 'M', 'song_yue', 'kaifeng', 1124, 1135,
    { type: 'court_commission', nodeId: 'kaifeng', postTitle: '虎头湛金枪先锋', exclusive: false },
    'chivalrous_freedom', 'war_hawks', [76, 99, 54, 58, 50, 56, 60],
    ['挑滑车', '绝世神力'], 'hero_gao_chong', '连挑十一辆铁滑车，演义第一神枪猛将。'),

  mkChar('wu_jie', '吴玠', '晋卿', 'M', 'song_court', 'xiangyang', 1124, 1139,
    { type: 'court_commission', nodeId: 'xiangyang', postTitle: '川陕宣抚副使', exclusive: false },
    'protect_people', 'war_hawks', [93, 88, 83, 78, 74, 82, 74],
    ['仙人关神弩', '茶马通衢'], 'hero_wu_jie', '和尚原、仙人关大破金兀术，保蜀地平安。'),

  mkChar('niu_gao', '牛皋', '伯远', 'M', 'song_yue', 'ezhou', 1125, 1147,
    { type: 'court_commission', nodeId: 'ezhou', postTitle: '左军统制', exclusive: false },
    'chivalrous_freedom', 'war_hawks', [79, 90, 62, 78, 65, 64, 62],
    ['气死金兀术', '忠义同袍'], null, '豪爽直率，始终与岳飞患难相随。'),

  mkChar('wang_gui', '王贵', '君玉', 'M', 'song_yue', 'jiangling', 1125, 1153,
    { type: 'court_commission', nodeId: 'jiangling', postTitle: '中军统制', exclusive: true },
    'protect_people', 'war_hawks', [83, 84, 75, 70, 68, 66, 62],
    ['老成持重'], null, '岳飞同乡发小，长期统御中军。'),

  mkChar('li_gang', '李纲', '伯纪', 'M', 'song_court', 'xiangyang', 1112, 1140,
    { type: 'court_commission', nodeId: 'xiangyang', postTitle: '主战宰执·资政殿大学士', exclusive: false },
    'northern_expedition', 'war_hawks', [88, 64, 94, 95, 80, 74, 89],
    ['铁血宰相', '清流砥柱'], null, '靖康力守汴京，南渡倡北伐十事。'),

  mkChar('zhao_ding', '赵鼎', '元镇', 'M', 'song_court', 'linan', 1118, 1147,
    { type: 'court_commission', nodeId: 'linan', postTitle: '尚书右仆射兼枢密使', exclusive: false },
    'protect_people', 'war_hawks', [82, 50, 93, 91, 82, 70, 88],
    ['中兴贤相'], null, '力保岳飞、张浚，宁贬崖州不附秦桧。'),

  mkChar('hu_anguo', '胡安国', '康侯', 'M', 'song_court', 'jiangling', 1110, 1138,
    { type: 'commoner', nodeId: 'jiangling', postTitle: '春秋大家·荆湘大儒', exclusive: false },
    'protect_people', 'war_hawks', [72, 40, 86, 92, 65, 68, 93],
    ['春秋大义'], null, '著《春秋传》，以尊王攘夷激励士气。'),

  mkChar('zhou_tong', '周同', '', 'M', 'loyalist_band', 'xiangzhou', 1090, 1127,
    { type: 'commoner', nodeId: 'xiangzhou', postTitle: '铁臂神射宗师', exclusive: false },
    'chivalrous_freedom', 'jianghu', [76, 94, 58, 72, 55, 70, 74],
    ['沥泉授艺', '三百斤硬弓'], null, '岳飞恩师，尽传射艺与枪法绝学。'),

  mkChar('xin_qiji', '辛弃疾', '幼安', 'M', 'loyalist_band', 'linan', 1158, 1207,
    { type: 'commoner', nodeId: 'linan', postTitle: '少年义军豪杰（衣钵接棒）', exclusive: false },
    'northern_expedition', 'war_hawks', [92, 91, 88, 93, 82, 72, 99],
    ['铁骑擒叛', '飞虎词宗', '衣钵传人'], null, '五十骑直闯五万金营擒叛贼，文武词宗跨界典范。'),

  // --- 高厚度女性群像（含上面梁红玉、李清照，共计 12 位 = 30.0%） ---
  mkChar('yang_miaozhen', '杨妙真', '四娘子', 'F', 'loyalist_band', 'chuzhou', 1126, 1170,
    { type: 'bandit_chief', nodeId: 'chuzhou', postTitle: '梨花枪红袄军统领', exclusive: false },
    'chivalrous_freedom', 'jianghu', [84, 94, 72, 81, 74, 65, 70],
    ['二十年梨花枪', '巾帼寨主'], null, '二十年梨花枪天下无敌手，独统义军纵横淮海。'),

  mkChar('yue_yinping', '岳银瓶', '孝娥', 'F', 'song_yue', 'ezhou', 1128, 1142,
    { type: 'commoner', nodeId: 'ezhou', postTitle: '岳府军帐女英', exclusive: false },
    'northern_expedition', 'war_hawks', [78, 82, 76, 85, 72, 70, 84],
    ['家学枪法', '击鼓鸣冤'], null, '承岳飞风骨，能骑射知兵书，勇赴风波亭鸣冤。'),

  mkChar('yan_rui', '严蕊', '幼芳', 'F', 'song_court', 'linan', 1126, 1188,
    { type: 'commoner', nodeId: 'linan', postTitle: '临安丰乐楼行首才女', exclusive: false },
    'chivalrous_freedom', 'jianghu', [55, 45, 72, 92, 84, 70, 95],
    ['宁死不诬', '风月暗线', '琴棋词宗'], null, '善琴弈诗词，身陷囹圄犹不屈诬士大夫，骨气胜须眉。'),

  mkChar('tang_wan', '唐琬', '蕙仙', 'F', 'song_court', 'linan', 1126, 1156,
    { type: 'commoner', nodeId: 'linan', postTitle: '越中才女·诗社主盟', exclusive: false },
    'protect_people', 'jianghu', [52, 38, 76, 88, 75, 74, 96],
    ['钗头凤', '江南雅集'], null, '才华横溢，主持江南士林诗会，能聚天下清流舆情。'),

  mkChar('xiao_tabuyan', '萧塔不烟', '感天皇后', 'F', 'jin_yanjing', 'fengling_ferry', 1124, 1150,
    { type: 'court_commission', nodeId: 'fengling_ferry', postTitle: '西辽摄政女帅（北境特使）', exclusive: false },
    'protect_people', 'northern_court', [91, 80, 92, 89, 84, 70, 82],
    ['称制临朝', '骑射铁腕'], null, '契丹杰出女政治家与统帅，代夫执政威震漠北西域。'),

  mkChar('song_wusao', '宋五嫂', '汴京渔家', 'F', 'song_court', 'xuyi_market', 1122, 1180,
    { type: 'merchant_owner', nodeId: 'xuyi_market', postTitle: '江淮酒楼大东家', exclusive: false },
    'wealth_power', 'merchants', [65, 52, 85, 88, 95, 86, 78],
    ['南渡商魁', '酒楼耳目', '宋嫂鱼羹'], null, '自汴京南渡的白手起家女商魁，酒楼暗桩遍及临安盱眙。'),

  mkChar('li_shishi', '李师师', '', 'F', 'song_court', 'kaifeng', 1110, 1145,
    { type: 'envoy_spy', nodeId: 'kaifeng', postTitle: '樊楼头牌行首·风月耳目', exclusive: false },
    'chivalrous_freedom', 'jianghu', [66, 48, 78, 94, 86, 68, 96],
    ['樊楼花魁', '倾听九重', '毁家纾难'], null, '靖康之变散尽家财助河北义军，深谙汴京权贵阴私。'),

  mkChar('li_wa_er', '李娃', '', 'F', 'song_han', 'xuyi_market', 1125, 1168,
    { type: 'merchant_owner', nodeId: 'xuyi_market', postTitle: '盱眙盐茶黑渡女掌柜', exclusive: false },
    'wealth_power', 'merchants', [72, 66, 80, 86, 93, 74, 76],
    ['榷场精算', '黑渡熟路'], null, '通晓宋金两界盐引行情与芦苇荡暗道，胆略过人。'),

  mkChar('xu_miaoyun', '徐妙云', '济世女医', 'F', 'song_yue', 'xiangyang', 1124, 1172,
    { type: 'commoner', nodeId: 'xiangyang', postTitle: '军营外伤圣手·惠民局主事', exclusive: false },
    'protect_people', 'war_hawks', [64, 58, 80, 78, 72, 96, 80],
    ['金疮妙手', '瘟疫防疫'], 'arch_medical_saint', '随军救治襄汉伤卒，精通宋代《太平惠民和剂局方》。'),

  mkChar('lin_su_qing', '林素卿', '台谏女直', 'F', 'song_court', 'linan', 1126, 1165,
    { type: 'court_commission', nodeId: 'linan', postTitle: '临安转运判官', exclusive: false },
    'protect_people', 'war_hawks', [74, 52, 91, 89, 88, 72, 85],
    ['漕运精明', '铁面核账'], null, '南宋理财干练女官代表，专核军饷贪墨与江淮漕粮。'),

  // --- 金国、伪齐与朝堂权奸 / 江湖势力 ---
  mkChar('wanyan_zongbi', '完颜宗弼', '兀术', 'M', 'jin_yanjing', 'xiangzhou', 1124, 1148,
    { type: 'court_commission', nodeId: 'xiangzhou', postTitle: '金国都元帅·四太子', exclusive: true },
    'wealth_power', 'northern_court', [94, 93, 86, 82, 74, 74, 72],
    ['铁浮屠', '拐子马', '搜山检海'], 'hero_wanyan_zongbi', '金国头号猛帅，屡与岳飞韩世忠决战中原。'),

  mkChar('wanyan_loushi', '完颜娄室', '斡里衍', 'M', 'jin_yanjing', 'fengling_ferry', 1114, 1136,
    { type: 'court_commission', nodeId: 'fengling_ferry', postTitle: '金西路老帅', exclusive: true },
    'wealth_power', 'northern_court', [95, 89, 78, 76, 65, 68, 60],
    ['老辣绝伦', '黄龙宿将'], 'hero_wanyan_loushi', '金国第一老将，长于关中河朔奇袭。'),

  mkChar('liu_yu', '刘豫', '彦游', 'M', 'wei_qi', 'kaifeng', 1120, 1146,
    { type: 'court_commission', nodeId: 'kaifeng', postTitle: '伪齐皇帝', exclusive: true },
    'wealth_power', 'peace_appeasers', [62, 46, 70, 76, 80, 58, 64],
    ['降金傀儡', '聚敛重税'], 'hero_liu_yu', '降金受封伪齐，横征暴敛，民怨沸腾。'),

  mkChar('li_cheng', '李成', '伯友', 'M', 'wei_qi', 'xiangyang', 1124, 1152,
    { type: 'court_commission', nodeId: 'xiangyang', postTitle: '伪齐襄汉招抚使', exclusive: true },
    'wealth_power', 'peace_appeasers', [76, 84, 58, 64, 66, 56, 50],
    ['反覆悍将'], null, '流寇降伪齐，盘踞襄阳六郡，后被岳飞一战逐走。'),

  mkChar('qin_hui', '秦桧', '会之', 'M', 'song_court', 'linan', 1120, 1155,
    { type: 'court_commission', nodeId: 'linan', postTitle: '参知政事·主和派魁首', exclusive: true },
    'appease_peace', 'peace_appeasers', [74, 34, 90, 96, 84, 60, 85],
    ['阴鸷权相', '揣摩帝心', '密使通金'], null, '把持南宋中枢十九年，罗织莫须有大狱。'),

  mkChar('zhao_gou', '赵构', '德基', 'M', 'song_court', 'linan', 1125, 1187,
    { type: 'court_commission', nodeId: 'linan', postTitle: '康王 / 宋高宗', exclusive: false },
    'appease_peace', 'imperial_court', [66, 62, 78, 86, 75, 64, 94],
    ['帝心猜忌', '书法名家'], null, '偏安江南，既倚岳韩保命又深忌武将拥兵迎回二圣。'),

  mkChar('zhang_jun', '张俊', '伯英', 'M', 'song_court', 'linan', 1122, 1154,
    { type: 'court_commission', nodeId: 'linan', postTitle: '枢密使·江东大帅', exclusive: false },
    'wealth_power', 'peace_appeasers', [78, 80, 72, 74, 91, 62, 60],
    ['岁收租米百万斛', '附秦害岳'], null, '南宋四大将中贪敛置田最甚者，配合秦桧构陷岳飞。'),

  mkChar('moqi_xie', '万俟卨', '元忠', 'M', 'song_court', 'linan', 1125, 1157,
    { type: 'court_commission', nodeId: 'linan', postTitle: '右正言·道学御史', exclusive: false },
    'wealth_power', 'peace_appeasers', [52, 35, 76, 88, 72, 55, 74],
    ['昼弹夜宴', '酷吏诏狱'], null, '白昼在紫宸殿慷慨弹劾清流，子夜却潜赴樊楼吃花酒受贿。'),

  mkChar('liang_xing', '梁兴', '太行义帅', 'M', 'loyalist_band', 'taihang_camp', 1126, 1155,
    { type: 'bandit_chief', nodeId: 'taihang_camp', postTitle: '太行忠义社大寨主', exclusive: true },
    'northern_expedition', 'jianghu', [84, 86, 72, 78, 70, 68, 66],
    ['太行忠义', '敌后破袭'], null, '率太行忠义军渡河接应岳家军，令金兵首尾难顾。'),

  mkChar('yang_yao', '杨幺', '大圣天王', 'M', 'dongting_rebels', 'yuezhou_water', 1126, 1135,
    { type: 'bandit_chief', nodeId: 'yuezhou_water', postTitle: '洞庭水寨大寨主', exclusive: true },
    'chivalrous_freedom', 'jianghu', [82, 85, 74, 80, 72, 88, 64],
    ['拍竿车船', '洞庭水霸'], null, '造二十四轮大车船横行洞庭，后水师技术尽归岳家军。'),

  mkChar('han_chang', '韩常', '乌林答', 'M', 'wei_qi', 'yingchang', 1125, 1152,
    { type: 'court_commission', nodeId: 'yingchang', postTitle: '金国龙虎大王前锋', exclusive: true },
    'wealth_power', 'northern_court', [84, 87, 68, 66, 62, 64, 58],
    ['中原宿将'], null, '驻守颍昌许州一带的金军猛将。'),

  mkChar('shen_wan', '沈万', '通海', 'M', 'song_han', 'xuyi_market', 1124, 1170,
    { type: 'merchant_owner', nodeId: 'xuyi_market', postTitle: '盱眙榷场总牙人', exclusive: true },
    'wealth_power', 'merchants', [60, 45, 82, 86, 94, 72, 74],
    ['盐引巨贾', '两界通吃'], null, '执掌淮上盐茶官牙，亦深知黑渡战马门路。'),

  mkChar('wang_yan', '王彦', '子才', 'M', 'song_court', 'fengling_ferry', 1125, 1139,
    { type: 'court_commission', nodeId: 'fengling_ferry', postTitle: '八字军统制', exclusive: false },
    'northern_expedition', 'war_hawks', [86, 85, 80, 76, 68, 70, 72],
    ['赤心报国八字军'], null, '面上刺“赤心报国，誓杀金贼”八字，威震太行河东。')
]);
