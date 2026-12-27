/**
 * SPEC-140 / ADR-005: 《太阁立志传 3》式四卷编年大河剧架构与分卷锁图数据层
 * - 双模式物理分家：yuefei_chronicle（默认主线《岳飞传 · 本传》）vs free_sandbox（独立副模式《群雄自由行》）
 * - 卷一《靖康雪 · 初入辕门》物理收束北岸 4 核心据点，南方 11 城云雾封卷待后卷启封
 */

export const CAMPAIGN_MODES = Object.freeze({
  YUEFEI_CHRONICLE: 'yuefei_chronicle',
  FREE_SANDBOX: 'free_sandbox'
});

export const VOL1_STAGES = Object.freeze([
  {
    id: 'road_ji_qian',
    order: 1,
    shortLabel: '雪隘结义',
    title: '雪隘结义 · 轻骑探汴',
    cue: '自相州赴汴京，途经磁相古道收服河朔义众'
  },
  {
    id: 'kaifeng_gate_snub',
    order: 2,
    shortLabel: '危城冷眼',
    title: '危城冷眼 · 杜充初怨',
    cue: '初抵东京危城，赴留守司投刺探明军门门径'
  },
  {
    id: 'barracks_enlist_niugao',
    order: 3,
    shortLabel: '校场入伍',
    title: '校场演武 · 末等什长与牛皋重逢',
    cue: '赴城西防务校场见刘浩验枪补缺，静候故交重逢'
  },
  {
    id: 'grassroots_twin_cases',
    order: 4,
    shortLabel: '底层双案',
    title: '底层双案 · 粮仓霉米与酸枣门夜防',
    cue: '破城南粮仓霉米案、协防酸枣门夜巡，替城外弟兄挣来粮籍'
  },
  {
    id: 'huazhou_dilemma',
    order: 5,
    shortLabel: '滑州死令',
    title: '滑州枯苇 · 死令与民命',
    cue: '奉前军严令巡哨滑州冰滩，于军法与民命之间作生死决断'
  },
  {
    id: 'yamen_trial_array',
    order: 6,
    shortLabel: '辕门识拔',
    title: '辕门惊变 · 宗泽斥杜充与古阵图',
    cue: '赴东京留守司正堂直面军法公案与烛火古阵图考校'
  },
  {
    id: 'first_grand_council',
    order: 7,
    shortLabel: '列席大帐',
    title: '卷一终章 · 首次列席留守司大帐',
    cue: '朔日五鼓换袍唱名，首次跨入留守司正堂列席诸将评定'
  }
]);

export const VOL1_STAGE_BY_ID = Object.freeze(
  Object.fromEntries(VOL1_STAGES.map((s) => [s.id, s]))
);

export const ALL_15_CORRIDOR_NODE_IDS = Object.freeze([
  'xiangzhou',
  'kaifeng',
  'taihang_camp',
  'fengling_ferry',
  'luoyang',
  'yingchang',
  'dengzhou_market',
  'xiangyang',
  'ezhou',
  'jiangling',
  'yuezhou_water',
  'xuyi_market',
  'chuzhou',
  'huangtiandang',
  'linan'
]);

export const CHRONICLE_VOLUMES = Object.freeze([
  {
    id: 'vol1_jingkang_snow',
    index: 1,
    seal: '卷一',
    shortTitle: '靖康雪 · 初入辕门',
    title: '卷一 · 靖康雪：初入辕门',
    eraSpan: '1126 冬 — 1127 春',
    climaxTitle: '首次列席东京留守司大帐',
    summary: '从相州汤阴白身起步，历经磁相结义、杜充门官受辱、校场演武补末等什长、粮仓与酸枣门双案苦熬，直至辕门识拔、首次跨入留守司正堂列席大帐！',
    unlockedNodes: Object.freeze(['xiangzhou', 'kaifeng', 'taihang_camp', 'fengling_ferry']),
    cameraFocus: Object.freeze({ primary: 'kaifeng', secondary: 'xiangzhou' }),
    monthlyCouncilEnabled: false,
    stages: VOL1_STAGES
  },
  {
    id: 'vol2_heshuo_edge',
    index: 2,
    seal: '卷二',
    shortTitle: '河朔锋芒 · 三呼过河',
    title: '卷二 · 河朔锋芒：三呼过河',
    eraSpan: '1127 春 — 1128 秋',
    climaxTitle: '月度大帐评定 · 风陵渡与汴京决战',
    summary: '正式开启留守司月度大帐评定与三十日军令状，启封洛阳、颍昌前线，会师王彦血战黄河津渡，护佑老帅宗泽北伐壮志。',
    unlockedNodes: Object.freeze(['xiangzhou', 'kaifeng', 'taihang_camp', 'fengling_ferry', 'luoyang', 'yingchang']),
    cameraFocus: Object.freeze({ primary: 'kaifeng', secondary: 'fengling_ferry' }),
    monthlyCouncilEnabled: true,
    stages: Object.freeze([
      {
        id: 'vol2_monthly_council',
        order: 1,
        shortLabel: '河朔锋芒',
        title: '留守司月度评定 · 驰援黄河前线',
        cue: '每三十日赴留守司大帐评定领军令，赴风陵渡会王彦、决战中原'
      }
    ])
  },
  {
    id: 'vol3_jianyan_crossing',
    index: 3,
    seal: '卷三',
    shortTitle: '建炎渡江 · 独擎东南',
    title: '卷三 · 建炎渡江：独擎东南',
    eraSpan: '1129 — 1131',
    climaxTitle: '淮南江防 · 建康与黄天荡',
    summary: '杜充弃汴南逃，江淮战火延绵；启封盱眙、楚州、黄天荡与杭州临安东南战区，独擎江南半壁。',
    unlockedNodes: Object.freeze([
      'xiangzhou', 'kaifeng', 'taihang_camp', 'fengling_ferry',
      'luoyang', 'yingchang',
      'xuyi_market', 'chuzhou', 'huangtiandang', 'linan'
    ]),
    cameraFocus: Object.freeze({ primary: 'huangtiandang', secondary: 'linan' }),
    monthlyCouncilEnabled: true,
    stages: Object.freeze([])
  },
  {
    id: 'vol4_shaoxing_expedition',
    index: 4,
    seal: '卷四',
    shortTitle: '绍兴北伐 · 满江红',
    title: '卷四 · 绍兴北伐：满江红',
    eraSpan: '1134 — 1140',
    climaxTitle: '开府鄂州 · 朱仙镇与十二道金牌',
    summary: '开府鄂州全面启封十五城千里江山，背嵬重骑成军北伐，直面行在朝堂十二道金牌终局。',
    unlockedNodes: ALL_15_CORRIDOR_NODE_IDS,
    cameraFocus: Object.freeze({ primary: 'ezhou', secondary: 'xiangyang' }),
    monthlyCouncilEnabled: true,
    stages: Object.freeze([])
  }
]);

export const CHRONICLE_VOLUME_BY_ID = Object.freeze(
  Object.fromEntries(CHRONICLE_VOLUMES.map((v) => [v.id, v]))
);
