/**
 * SPEC-140: 声明式历史纪传弧（卷一《靖康雪 · 初入辕门》七段大河剧 + 通用晋身钩子）
 * 剧情专名配角池（不改动 CHRONICLE_CHARACTERS 40 人宝鉴基线）与 5 类荒野微建筑四通道实景短剧
 */
import { NODE_MAP, resolveNodeMapName } from './corridor_15_nodes.js';
import { buildInWorldInductionCutscene } from '../engine/induction_cutscenes.js';
import { buildFirstGrandCouncilSceneSpec } from '../engine/retinue_and_council_engine.js';

/**
 * 剧情专名配角与门第值守角色（全部绑定 assets/art_manifest.json 已入库宋画立绘，零缺图零破图）
 */
export const STORY_SUPPORTING_CAST = Object.freeze({
  du_chong: {
    id: 'du_chong',
    name: '杜充',
    courtesy: '公美',
    title: '东京副留守',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_civil_minister',
    role: '宗泽幕下副留守，阴鸷刻薄，自进城首日便与岳飞屡结深怨'
  },
  old_drillmaster: {
    id: 'old_drillmaster',
    name: '老教头',
    courtesy: '前军教头',
    title: '城西校场点验老教头',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_martial_grandmaster',
    role: '傲慢严苛的前军枪棒教头，奉刘浩之命当场实枪点验应募壮士'
  },
  granary_clerk: {
    id: 'granary_clerk',
    name: '王仓吏',
    courtesy: '杜充亲信',
    title: '城南军粮仓主簿',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_inquisitor_spymaster',
    role: '杜充安插于城南粮仓的亲信，以陈年霉米克扣前军与城外义勇口粮'
  },
  jin_night_spy: {
    id: 'jin_night_spy',
    name: '金军夜探',
    courtesy: '伪装货郎',
    title: '潜伏汴京金军细作',
    faction: 'jin_yanjing',
    gender: 'M',
    portraitId: 'arch_inquisitor_spymaster',
    role: '严冬三更伪装货郎于酸枣门暗举赤灯接应北岸金骑'
  },
  yao_mother_home: {
    id: 'yao_mother_home',
    name: '母亲姚氏',
    courtesy: '汤阴慈母',
    title: '相州汤阴岳母',
    faction: 'song_court',
    gender: 'F',
    portraitId: 'hero_song_wusao',
    role: '独守汤阴茅舍豆灯，日夜牵挂游子征衣安危'
  },
  liu_hao: {
    id: 'liu_hao',
    name: '刘浩',
    courtesy: '前军统制',
    title: '东京留守司前军统制',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '坐镇东京城西招军校场，严苛多疑却重真功夫，点验河北投军壮士'
  },
  ji_qian: {
    id: 'ji_qian',
    name: '吉倩',
    courtesy: '河朔义豪',
    title: '磁相三百八十义众首领',
    faction: 'loyalist_band',
    gender: 'M',
    portraitId: 'arch_greenwood_overlord',
    role: '聚河朔流亡健儿三百八十众据磁相古道，轻骑随岳飞入汴常驻营帐'
  },
  kaifeng_gatekeeper: {
    id: 'kaifeng_gatekeeper',
    name: '杜府门官',
    courtesy: '辕门押司',
    title: '东京留守司杜充亲信门官',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_inquisitor_spymaster',
    role: '依仗副留守杜充势焰把持辕门，冷眼羞辱无阶白身'
  },
  jin_patrol_centurion: {
    id: 'jin_patrol_centurion',
    name: '完颜游奕百户',
    courtesy: '金军前锋',
    title: '金军滑州游奕百户',
    faction: 'jin_yanjing',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '率铁骑渡黄河南岸掳掠南逃河北妇孺'
  },
  yamen_gatekeeper: {
    id: 'yamen_gatekeeper',
    name: '州衙值守门官',
    courtesy: '辕门押司',
    title: '州府衙门值守门官',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_civil_minister',
    role: '严守宋代府衙门第礼法，非有官阶或荐书不得径入正堂'
  },
  yamen_clerk: {
    id: 'yamen_clerk',
    name: '府衙签判官',
    courtesy: '案牍主簿',
    title: '治所签判官',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_civil_minister',
    role: '接洽基层效用卯簿文书，核验统制保举功状'
  },
  recruit_captain: {
    id: 'recruit_captain',
    name: '招军校尉',
    courtesy: '校场点卯',
    title: '防务校场招军校尉',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '于军营校场点验应募乡勇枪棒武艺'
  },
  hostile_sentry: {
    id: 'hostile_sentry',
    name: '敌衙值守甲士',
    courtesy: '刀戟森严',
    title: '敌占城衙值守甲士',
    faction: 'jin_yanjing',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '重兵严守敌占州府衙署，盘查过往行客'
  },
  court_martial_bailiff: {
    id: 'court_martial_bailiff',
    name: '留守司军法押官',
    courtesy: '辕门执法',
    title: '东京留守司军法押官',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_inquisitor_spymaster',
    role: '押解违令将校跪候辕门听审'
  },
  fanlou_doorkeeper: {
    id: 'fanlou_doorkeeper',
    name: '樊楼知客管事',
    courtesy: '豪阁知客',
    title: '一楼散座与梯口知客',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_merchant_tycoon',
    role: '照应一楼市井散座并把守二楼瑞鹤雅阁雕花梯口，非三阶将官或二贯席银绝不放登雅阁'
  },
  granary_guard: {
    id: 'granary_guard',
    name: '官仓值守军士',
    courtesy: '守仓执戟',
    title: '城南军粮官仓守卒',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '持矛把守留守司军粮官仓，非奉军令勘合严禁闲人入内'
  },
  market_rice_broker: {
    id: 'market_rice_broker',
    name: '张牙侩',
    courtesy: '东街米牙',
    title: '复合坊市粮行牙人',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_merchant_tycoon',
    role: '替城南王仓吏私下倒卖前军新漕白粳官米，麻袋尚留半刮官仓朱印'
  },
  teahouse_master: {
    id: 'teahouse_master',
    name: '瓦舍茶博士',
    courtesy: '夜茶听风',
    title: '勾栏瓦舍点茶博士',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_master_artisan',
    role: '执长嘴铜壶走遍勾栏夜席，熟记南北脚夫口音与买油纸灯罩的可疑生客'
  },
  wild_veteran_knight: {
    id: 'wild_veteran_knight',
    name: '卸甲老骑',
    courtesy: '河朔旧卒',
    title: '风雪野驿退伍老骑',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_frontier_marshal',
    role: '火塘温酒，熟知北岸金骑动向'
  },
  wild_weaponsmith: {
    id: 'wild_weaponsmith',
    name: '流亡军器匠',
    courtesy: '作院神匠',
    title: '军器作院逃难老匠',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_master_artisan',
    role: '怀揣步人甲与神臂弓锻造图谱'
  },
  wild_ferryman: {
    id: 'wild_ferryman',
    name: '黄河船老大',
    courtesy: '老渡客',
    title: '黄河野渡老船户',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_merchant_tycoon',
    role: '熟谙大河冰凌水情与粮船渡期'
  },
  wild_old_scholar: {
    id: 'wild_old_scholar',
    name: '致仕老儒',
    courtesy: '山中宿儒',
    title: '乡间村塾宿儒',
    faction: 'song_court',
    gender: 'M',
    portraitId: 'arch_literary_master',
    role: '隐居村塾教书，门生故吏遍及州县'
  },
  wild_innkeeper: {
    id: 'wild_innkeeper',
    name: '十字坡庄客',
    courtesy: '江湖悍客',
    title: '十字坡黑店掌柜',
    faction: 'loyalist_band',
    gender: 'M',
    portraitId: 'arch_greenwood_overlord',
    role: '孤灯酒坛藏蒙汗药，专伺落单行旅'
  }
});

const ZONGZE_EXAM_CHOICES = Object.freeze([
  {
    id: 'adaptive_flank',
    seal: '奇变',
    tone: 'cinnabar',
    intentTitle: '弃死阵、因势奇变',
    subNote: '依河滩地形轻骑侧击断其归路',
    reply: '「阵而后战，兵法之常；运用之妙，存乎一心！古图乃死物，借河滩险阻出奇侧击，方破铁骑！」',
    followup: '「好个『运用之妙，存乎一心』！老夫阅将无数，唯你一眼看穿死阵之弊——破格拔你为留守司准统制，赐大帐议事席位，拨军资六百贯，吉倩、牛皋并张宪悉数编入你先锋亲随营！」'
  },
  {
    id: 'lure_ambush',
    seal: '设伏',
    tone: 'gold',
    intentTitle: '示弱诱敌合围',
    subNote: '佯退引金骑入隘口再伏弩截杀',
    reply: '「金骑锐在初锋，与其在平川列死阵硬撼，不如示弱诱其深入河曲隘口，再伏弩断其后队！」',
    followup: '「虽未拘古法却深得诡道精髓！老夫破格拔你为留守司准统制，赐大帐议事席位，拨军资六百贯，次月初一五鼓便随诸将同列正堂！」'
  },
  {
    id: 'hold_classic_array',
    seal: '固守',
    tone: 'celadon',
    intentTitle: '严守八阵成法',
    subNote: '依古阵法结车阵长枪稳扎稳打',
    reply: '「古之名将立阵必有法度，不如依图结车阵拒马，以长枪强弩节节抵御金骑冲阵。」',
    followup: '「稳重有余，然金骑来去如风，死守古阵恐失战机。且赐你留守司准统制与大帐议事席位、拨军资六百贯，日后上阵便懂变通之妙了！」'
  }
]);

/**
 * 5 类荒野微建筑四通道实景短剧模板
 */
export const WILDERNESS_DRAMA_TEMPLATES = Object.freeze({
  snowy_posthouse: {
    siteId: 'snowy_posthouse',
    eraSeal: '野驿',
    locationSub: '古道孤站 · 风雪夜泊',
    locationTitle: '风雪野驿 · 火塘问策',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    actor: STORY_SUPPORTING_CAST.wild_veteran_knight,
    narration: '朔风卷雪拍打残破驿门，屋内炭盆微红。一名卸甲老骑正倚柱温酒，案上摊着半张濡湿的急递铺残报。',
    dialogue: '「客官也避雪来了？这鬼天气连急递铺马都冻折了腿，方才北边逃下的溃卒说——黄河渡口铁骑又添了两千人。」',
    playerReply: '「老哥曾是边军旧骑？不知北岸金骑过冰通常挑哪一时辰试水？」',
    npcRejoinder: '「嘿，你倒问到点子上了！烤烤火罢，要听老卒掰扯几句，还是看看这半张急递残页，悉听尊便。」',
    choices: [
      {
        id: 'discuss_strategy',
        intentTitle: '添炭温酒共论河防',
        subNote: '倾听老骑一线边关见闻',
        effect: { skillKey: 'strategy', skillDelta: 3, staminaDelta: 22, toast: '火塘夜话洞悉北岸骑阵习性，兵略 +3，围炉歇马气力渐复。' }
      },
      {
        id: 'buy_dispatch_slip',
        intentTitle: '出五十文换急递残报',
        subNote: '暗查附近敌境军情动向',
        effect: { silverDelta: -0.05, revealHostile: true, staminaDelta: 16, toast: '得急递铺军报残页，已照亮前线敌境虚实！' }
      },
      {
        id: 'rest_by_fire',
        intentTitle: '烤火歇马养足气力',
        subNote: '静候风雪稍歇再启程',
        effect: { staminaDelta: 32, toast: '在风雪野驿围炉安歇半晌，鞍马精神复振，整装续行。' }
      }
    ]
  },
  ruined_temple: {
    siteId: 'ruined_temple',
    eraSeal: '古刹',
    locationSub: '荒山破庙 · 檐雨避风',
    locationTitle: '荒山古刹 · 偶遇神匠',
    backdropSrc: './assets/prologue/bg_yue_cottage_dawn.jpg',
    actor: STORY_SUPPORTING_CAST.wild_weaponsmith,
    narration: '残佛断香，檐雨如注。柴堆后蜷着一名满手老茧的匠人，怀中紧抱着油布包裹的铁甲样图。',
    dialogue: '「壮士莫动手！老汉原是河东军器作院的甲匠，金兵破城时拼死带出几页步人甲扎片图谱，只怕落在半道乱兵手里……」',
    playerReply: '「老人家莫怕，我并非乱兵。这般军国良材，怎敢叫它流落在荒山野庙里？」',
    npcRejoinder: '「听壮士口音是个实诚人……外头雨还未停，老汉这副老骨头正愁走不出山坳。」',
    choices: [
      {
        id: 'escort_weaponsmith',
        intentTitle: '护送神匠出险境',
        subNote: '收存甲胄图谱并报备记功',
        effect: { heavyGearDelta: 15, meritDelta: 30, staminaDelta: 16, toast: '护送作院神匠脱险，获赠精甲扎片图谱（重械 +15，功勋 +30）。' }
      },
      {
        id: 'read_stele_enlighten',
        intentTitle: '借雨观残碑题诗悟势',
        subNote: '沉心静气体悟武艺词心',
        effect: { skillKey: 'martial', skillDelta: 3, secondarySkillKey: 'arts', secondarySkillDelta: 2, staminaDelta: 20, toast: '古刹观碑心境澄明，武艺 +3、风雅 +2。' }
      },
      {
        id: 'shelter_rain_rest',
        intentTitle: '添柴避雨稍歇续行',
        subNote: '照料坐骑待雨势减缓',
        effect: { staminaDelta: 32, toast: '待山雨渐歇，向老匠拱手道别，上马续赴前程。' }
      }
    ]
  },
  yellow_river_tavern: {
    siteId: 'yellow_river_tavern',
    eraSeal: '野渡',
    locationSub: '黄河渡口 · 芦棚酒旗',
    locationTitle: '黄河野渡 · 酒旗探风',
    backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    actor: STORY_SUPPORTING_CAST.wild_ferryman,
    narration: '大河冰凌撞岸，芦棚酒旗猎猎作响。几名满脸霜尘的渡船汉子正低声数着北岸夜航火把。',
    dialogue: '「客官要过河还是打尖？这几天北岸胡骑夜里常催船过粮，老汉跑了一辈子黄河，哪处浅滩能涉马一清二楚。」',
    playerReply: '「老人家辛苦。这般冻河时节，金军粮船都借哪一道暗湾靠岸？」',
    npcRejoinder: '「客官打听得真细！来，先坐下暖暖手，咱一边喝热酒一边慢说。」',
    choices: [
      {
        id: 'probe_grain_ferry',
        intentTitle: '沽酒套探敌军渡口',
        subNote: '摸清北岸浅滩与粮船行迹',
        effect: { skillKey: 'rhetoric', skillDelta: 3, revealHostile: true, staminaDelta: 18, toast: '从船老大口中套出黄河渡口暗滩与敌哨轮值！' }
      },
      {
        id: 'survey_river_ice',
        intentTitle: '随船户踏勘冰凌地形',
        subNote: '暗记黄河冰岸水势险要',
        effect: { skillKey: 'strategy', skillDelta: 2, staminaDelta: 20, toast: '亲勘大河冰层厚薄，心中已备渡河奇计（兵略 +2）。' }
      },
      {
        id: 'warm_wine_continue',
        intentTitle: '饮碗热酒驱寒即行',
        subNote: '暖身复气不误行程',
        effect: { staminaDelta: 28, toast: '热酒下肚驱散河风寒气，翻身上马续行。' }
      }
    ]
  },
  village_school: {
    siteId: 'village_school',
    eraSeal: '村塾',
    locationSub: '青瓦竹篱 · 乡间书声',
    locationTitle: '乡间村塾 · 拜谒宿儒',
    backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
    actor: STORY_SUPPORTING_CAST.wild_old_scholar,
    narration: '青瓦竹篱间忽闻琅琅书声，一名致仕老儒正立于门廊下，将一卷手书乡约递给村中少年。',
    dialogue: '「乱世尚有人肯持枪护乡里，老朽这厢有礼了。观君气度非凡，不知对今日州县守御有何高见？」',
    playerReply: '「先生过誉了。兵荒马乱之时，州县若只闭门自保而不结乡社，城墙再高也难独存。」',
    npcRejoinder: '「说得切中肯綮！难得行客之中还有这等明理之人，不如进院吃盏粗茶，再叙数言？」',
    choices: [
      {
        id: 'discuss_statecraft',
        intentTitle: '拱手论政乞赐荐书',
        subNote: '以实务方略折服隐逸宿儒',
        effect: { skillKey: 'governance', skillDelta: 3, secondarySkillKey: 'arts', secondarySkillDelta: 2, grantRecommendation: 'scholar_letter', heirloom: '宿儒手书荐贤帖', staminaDelta: 20, toast: '宿儒击节赞叹，亲书【宿儒手书荐贤帖】相赠，可凭此赴州衙投刺！' }
      },
      {
        id: 'copy_village_oath',
        intentTitle: '助抄乡约激励乡勇',
        subNote: '宣讲守望相助保家之义',
        effect: { meritDelta: 35, staminaDelta: 18, toast: '乡邻闻言士气大振，感念君义（功勋 +35）。' }
      },
      {
        id: 'tea_and_depart',
        intentTitle: '借茶歇脚辞别启程',
        subNote: '清茶解乏养足精神',
        effect: { staminaDelta: 28, toast: '饮罢清茶向老儒拱手辞别，再踏驿路。' }
      }
    ]
  },
  crossroad_inn: {
    siteId: 'crossroad_inn',
    eraSeal: '荒店',
    locationSub: '孤灯古道 · 十字坡野店',
    locationTitle: '十字坡野店 · 暗识锋芒',
    backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
    actor: STORY_SUPPORTING_CAST.wild_innkeeper,
    narration: '孤灯映门，酒坛沉香却隐隐夹着一股微苦草药味。柜后庄客眼神游移，暗按腰间短刀。',
    dialogue: '「客官远道而来辛苦了！这碗自家酿的暖胃浊酒趁热喝了，歇足精神明日好赶路！」',
    playerReply: '「店家好意心领了。只是这浊酒里泛着一股曼陀罗苦腥，寻常客栈可不兴这么待客。」',
    npcRejoinder: '「……哟，碰上走南闯北的硬茬子了？那客官倒说说，今夜是想怎么了结？」',
    choices: [
      {
        id: 'expose_drugged_wine',
        intentTitle: '掀桌识破蒙汗药制悍客',
        subNote: '挺身震慑黑店夺回赃银',
        effect: { skillKey: 'martial', skillDelta: 4, silverDelta: 0.25, staminaDelta: 16, toast: '一脚踢翻药酒制伏黑店庄客，缴获不义之财 250 文（武艺 +4）！' }
      },
      {
        id: 'intimidate_with_righteousness',
        intentTitle: '亮名号斥以大义化敌',
        subNote: '以豪侠气度折服绿林草莽',
        effect: { skillKey: 'rhetoric', skillDelta: 3, staminaDelta: 24, toast: '店中好汉闻君威名当场撤去药酒，奉上好茶干粮相送。' }
      },
      {
        id: 'leave_inn_alert',
        intentTitle: '警觉辞店避林歇马',
        subNote: '不贪安逸稳妥脱身',
        effect: { staminaDelta: 16, toast: '察觉酒气有异果断离店，避过暗算安然续行。' }
      }
    ]
  }
});

/**
 * 声明式历史纪传弧与通用晋身钩子注册表（按 priority 降序匹配，src/ui/** 零角色硬编码）
 */
export const CHRONICLE_STORY_ARCS = Object.freeze([
  // =========================================================================
  // 卷一第 1 段：磁相道雪隘结义吉倩（三百八十弟兄暂屯城外破窑，吉倩轻骑随行探汴）
  // =========================================================================
  {
    id: 'yue_1126_cixiang_ji_qian',
    hookType: 'road_midpoint',
    priority: 100,
    onceFlag: 'yue_1126_cixiang_ji_qian',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      edgePair: ['xiangzhou', 'kaifeng'],
      maxCareerTier: 1
    },
    buildSceneSpec({ playerChar }) {
      return {
        id: 'yue_1126_cixiang_ji_qian',
        eraSeal: '靖康',
        locationSub: '磁相古驿道 · 枯松险隘',
        locationTitle: '磁相道遇群盗吉倩',
        backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.ji_qian,
        beats: [
          {
            id: 'jq_1',
            kind: 'narration',
            paceProfile: 'impact',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '离相州南赴东京第二日，朔风卷着残雪扑过磁相枯松隘口。一声尖厉竹哨撕破雪雾，数十杆削尖竹枪与缺口钢刀瞬间横截官道，坡后荒林里影影绰绰竟站满三百来号精壮汉子。'
          },
          {
            id: 'jq_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: '「背白蜡枪的后生，勒住缰绳！此路是我吉倩弟兄们挣命的地界——想安生过去，把身上银钱干粮留下，马也别骑了！」'
          },
          {
            id: 'jq_3',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「慢着。你这口音带着河北磁州腔，坡上那些弟兄站的是乡兵三叠步，手里的刀口全是崩在铁甲上的豁口——你们不是剪径响马，是河北退下来的义勇？」'
          },
          {
            id: 'jq_4',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: '「……好毒的眼力！金狗铁骑一夜把俺们七个村子烧成白地，官军早跑没影了，俺吉倩带着三百八十条没处去的活命汉子钻进老林子。不抢，弟兄们饿死在雪地里吗？少废话，你到底是官还是民！」'
          },
          {
            id: 'jq_5',
            kind: 'thought',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '眼底尽是家破人亡的焦火，并非丧尽天良的悍匪。可三百多号饿红了眼的汉子围在雪隘，单凭三言两语未必压得住这股戾气……'
          },
          {
            id: 'jq_choice',
            kind: 'choice',
            choicePromptText: '面对三百八十名失土河朔汉子，择一破局之法',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'subdue_by_spear',
                intentTitle: '横枪下马 · 以枪会豪杰',
                subNote: '先在雪地里实枪拆招压住阵前戾气，再谈家国去路'
              },
              {
                id: 'persuade_alone',
                intentTitle: '卸枪入营 · 坦诚相谈',
                subNote: '孤身弃械走进三百人围阵，以河北血仇直叩吉倩心门'
              },
              {
                id: 'leave_coin_pass',
                intentTitle: '解囊分粮 · 拱手暂别',
                subNote: '分赠少许干粮铜钱济困，不结血仇独骑南下东京'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 2 段：初抵危城汴京 + 留守司遭杜充亲信门官冷眼羞辱（初结杜充深怨）
  // =========================================================================
  {
    id: 'yue_1126_kaifeng_arrival',
    hookType: 'node_first_arrival',
    priority: 100,
    onceFlag: 'kaifeng_first_arrival',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      nodeId: 'kaifeng',
      maxCareerTier: 1
    },
    buildSceneSpec({ playerChar }) {
      return buildInWorldInductionCutscene('kaifeng_first_arrival', { playerChar });
    }
  },

  {
    id: 'yue_1126_duchong_gate_snub',
    hookType: 'venue_threshold',
    priority: 105,
    onceFlag: 'yue_1126_duchong_gate_snub',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      buildingId: 'yamen',
      maxCareerTier: 1
    },
    buildSceneSpec({ playerChar, gameState }) {
      const hasJiQian = Boolean(gameState?.retinue?.members?.ji_qian || (gameState?.storyFlags?.recommendations || []).includes('ji_qian_roster'));
      return {
        id: 'yue_1126_duchong_gate_snub',
        eraSeal: '靖康',
        locationSub: '东京留守司辕门 · 阶前冷雪',
        locationTitle: '初叩辕门 · 杜充冷眼',
        backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.kaifeng_gatekeeper,
        beats: [
          {
            id: 'dcg_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: hasJiQian
              ? '你携吉倩轻骑抵至东京留守司朱漆大门前，三百八十名河北弟兄尚在城外破砖窑啃雪候信。你整衣递上名刺，值守门官却只斜睨了一眼，嗤笑出声。'
              : '你风尘仆仆抵至东京留守司朱漆大门前，整衣递上名刺求见宗留守，值守门官却上下打量你一身粗布旧袄，嗤笑出声。'
          },
          {
            id: 'dcg_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.kaifeng_gatekeeper,
            speaker: '杜府门官',
            text: hasJiQian
              ? '「哟，相州来的白身村夫，揣卷不知打哪儿拼凑的贼寇名册也敢求见宗留守？副留守杜大人早有严谕：河北流民一概按流匪盘查，滚去城西校场搬石锁罢！」'
              : '「相州来的白身村夫？副留守杜大人早有严谕，无官无籍之辈一概不准登阶扰乱军政——滚去城西校场搬石锁罢！」'
          },
          {
            id: 'dcg_3',
            kind: 'narration',
            paceProfile: 'impact',
            focusSide: 'none',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.ji_qian,
            text: hasJiQian
              ? '身旁吉倩听得「贼寇」二字顿时双目充血，右手猛地按住腰间刀柄，你反手死死按住他虎口，抬眼望向正踏步下阶的紫袍高官。'
              : '阶上青铜暖炉轻烟袅袅，一名身着紫绯官袍、神色阴冷的高官恰好携随从迈出门槛，居高临下扫了你一眼。'
          },
          {
            id: 'dcg_4',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.du_chong,
            isSelf: true,
            hideSpeakerLabel: true,
            text: hasJiQian
              ? '「这位门官请慎言。城外三百八十人皆是家破人亡、愿死战报国的河北义民，绝非贼寇！既要验艺入伍，我们去城西校场便是。」'
              : '「在下虽是相州寒门，然北岸胡骑叩关在即，投军杀敌何分贵贱？既需先赴校场验艺，岳飞循礼前去便是。」'
          },
          {
            id: 'dcg_5',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.du_chong,
            speaker: '杜充',
            text: '「哼，牙尖嘴利。本官杜充，暂摄留守司军政。东京城里最不缺拿杆木枪吹牛的莽夫——想吃朝廷一粒官米，先让前军刘浩验验你的骨头硬不硬再说！」'
          },
          {
            id: 'dcg_6',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.du_chong,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「原来是杜副留守。岳飞记住今日这番话了——枪棒真假，城西校场见分晓便是。」'
          },
          {
            id: 'dcg_choice',
            kind: 'choice',
            choicePromptText: '遭副留守杜充当阶轻蔑，择一回应',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.du_chong,
            choices: [
              {
                id: 'swallow_insult_go_barracks',
                intentTitle: '按住吉倩冷眼记下',
                subNote: '咽下世态炎凉，转身赴城西校场验艺'
              },
              {
                id: 'rebuke_duchong_calmly',
                intentTitle: '直视杜充沉声相告',
                subNote: '不卑不亢亮明锋芒，誓凭实功登堂'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 3 段：城西校场实打 1v1 老教头点验（补末等什长）+ 牛皋千里重逢入帐
  // =========================================================================
  {
    id: 'yue_1126_liu_hao_enlist',
    hookType: 'venue_threshold',
    priority: 100,
    onceFlag: 'yue_1126_liu_hao_enlist',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      buildingId: 'barracks',
      maxCareerTier: 1
    },
    buildSceneSpec({ playerChar, gameState }) {
      const hasRoster = (gameState?.storyFlags?.recommendations || []).includes('ji_qian_roster');
      return {
        id: 'yue_1126_liu_hao_enlist',
        eraSeal: '靖康',
        locationSub: '东京城西军营 · 招军校场',
        locationTitle: '投前军统制刘浩 · 实枪点验',
        backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.liu_hao,
        beats: [
          {
            id: 'lh_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '东京城西军营画角低沉，积雪被新募壮丁踩成泥浆。前军统制刘浩披甲立于将台，旁边站着抱臂冷笑的老教头。'
          },
          {
            id: 'lh_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.liu_hao,
            speaker: '刘浩',
            text: hasRoster
              ? '「你便是磁相道上带着三百八十号人名册来投军的岳飞？杜副留守方才差人传话，疑心城外那批人是流匪细作——这卷名册我先扣下，粮饷暂时一粒不批！」'
              : '「相州汤阴来的白身？杜副留守刚叮嘱我严筛新兵，东京前军只认手底下的真枪棒，不认乡野虚名。」'
          },
          {
            id: 'lh_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.liu_hao,
            isSelf: true,
            hideSpeakerLabel: true,
            text: hasRoster
              ? '「统制明鉴！城外三百八十位弟兄皆是河朔忠良，绝无半分歹意。既要验艺才信得过岳飞，请统制即刻点将下场！」'
              : '「草民岳飞不敢虚言。校场上有铁枪硬弓，请统制当场点验，若敌不过营中老卒，岳飞扭头便走！」'
          },
          {
            id: 'lh_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.old_drillmaster,
            speaker: '老教头',
            text: '「哈哈，口气倒不小！毛都没长齐的庄稼汉也敢在前军校场撒野？统制不用劳神，老夫下场十合之内就把他木枪挑飞！」'
          },
          {
            id: 'lh_5',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.old_drillmaster,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「老前辈请赐教！晚辈师承汤阴周同，今日便以这杆白蜡木枪讨教几合！」'
          },
          {
            id: 'lh_6',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.liu_hao,
            speaker: '刘浩',
            text: '「行！你若能赢过老教头，本统制先赏你一块末等效用什长的木牌——城外那些人的粮籍，等你替前军办妥实差再议！上场罢！」'
          },
          {
            id: 'lh_choice',
            kind: 'choice',
            choicePromptText: '面对傲慢老教头与严苛统制，上场实枪点验',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.old_drillmaster,
            choices: [
              {
                id: 'step_up_drillmaster_duel',
                intentTitle: '提枪跃入雪场验艺',
                subNote: '与老教头实枪较量，争补前军什长'
              },
              {
                id: 'draw_bow_then_duel',
                intentTitle: '先挽三百斤硬弓震场',
                subNote: '三箭穿红心先折锐气，再战老教头'
              }
            ]
          }
        ]
      };
    }
  },

  {
    id: 'yue_1126_niugao_reunion',
    hookType: 'niugao_reunion',
    priority: 100,
    onceFlag: 'yue_1126_niugao_reunion',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      minCareerTier: 2
    },
    buildSceneSpec({ playerChar, gameState }) {
      const niuGao = gameState?.roster?.characters?.niu_gao || { id: 'niu_gao', name: '牛皋', portraitId: null };
      const vUpgrades = new Set(gameState?.prologue?.villageUpgrades || []);
      const vLevel = gameState?.prologue?.villageLevel || 1;
      const villageMemory = vUpgrades.has('village_watch_porridge')
        ? '「你走后大伙儿天天夸你修的暖灯冬灶、公秤茶市和村口保甲木栅义粥棚！连姚伯母都在灯下笑说咱汤阴总算有了靠山！」'
        : vUpgrades.has('cottage_hearth') || vUpgrades.has('market_scale_shed') || vLevel >= 2
          ? '「汤阴集市上你重立的公秤茶市可神气了，你修好的暖灯冬灶烧得滚烫，姚伯母身子硬朗得很，就是夜里总盯着大门念叨你！」'
          : '「姚伯母身子还算硬朗，临走前托俺给你捎了两双千层底新布鞋，叮嘱你在东京千万护好身子！」';

      return {
        id: 'yue_1126_niugao_reunion',
        eraSeal: '故交',
        locationSub: '东京城西坊市 · 雪夜酒摊',
        locationTitle: '千里寻兄 · 发小牛皋重逢',
        endCueLabel: '同回效用营帐',
        backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
        leftChar: playerChar,
        rightChar: niuGao,
        beats: [
          {
            id: 'ng_r1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '刚领了末等什长木牌安顿在城西通铺，你出门给营中杂卒买炭火，忽听坊市酒摊前一声震耳大嗓门撞破雪幕——'
          },
          {
            id: 'ng_r2',
            kind: 'dialogue',
            paceProfile: 'impact',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '牛皋',
            text: '「鹏举哥！真是你小子！俺找遍汴京七八座城门，连家里那头瘦骡子都卖了换路费，总算让俺摸到城西大营来啦！」'
          },
          {
            id: 'ng_r3',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「伯远？！大雪封路你怎地一个人摸到东京来了？汤阴家里安稳么，俺娘近来身子可好？」'
          },
          {
            id: 'ng_r4',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '牛皋',
            text: villageMemory
          },
          {
            id: 'ng_r5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「听见娘安好，我心里石头便落了半块……只是眼下我才熬上个末等什长，上头又有杜充那帮人处处卡着粮饷，怕要连累你跟着吃苦。」'
          },
          {
            id: 'ng_r6',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '牛皋',
            text: '「放屁！咱哥俩打小在汤阴一块儿掏鸟窝、练拳脚，什么时候怕过吃苦？来来来，老板先烫两碗村酒——鹏举哥，今后俺老牛便赖在你这营帐里不走了！」'
          },
          {
            id: 'ng_r_choice',
            kind: 'choice',
            choicePromptText: '发小万里投军相随，择一相迎',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'drink_and_bunk_together',
                intentTitle: '共饮浊酒同住营帐',
                subNote: '邀牛皋留驻营中，日后共赴风雪'
              },
              {
                id: 'introduce_ji_qian_camp',
                intentTitle: '引见吉倩结为同心',
                subNote: '邀牛皋入帐，与河朔弟兄携手并肩'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 4 段：底层双案苦熬（城南粮仓霉米案三解 + 酸枣门雪夜分工擒金探 + 汤阴探亲彩蛋）
  // =========================================================================
  {
    id: 'yue_1126_granary_mold_case',
    hookType: 'grassroots_duty',
    priority: 110,
    onceFlag: 'yue_1126_granary_mold_case',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStage: 'granary',
      requireGranaryNotDone: true
    },
    buildSceneSpec({ playerChar, gameState }) {
      const hasMarketSeal = Boolean(gameState?.storyFlags?.granaryInvestigation?.marketSealFound);
      if (hasMarketSeal) {
        return {
          id: 'yue_1126_granary_mold_case',
          eraSeal: '靖康',
          locationSub: '汴京城南 · 官办军粮仓',
          locationTitle: '拍证核账 · 城南粮仓质辩',
          backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
          leftChar: playerChar,
          rightChar: STORY_SUPPORTING_CAST.granary_clerk,
          beats: [
            {
              id: 'gmp_1',
              kind: 'narration',
              paceProfile: 'natural',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '携东街米行截获的刮印官仓麻袋与水脚私账重返城南官仓，王仓吏正倚在廊下剔牙，见麻袋封条拍上案几，脸色骤然煞白。'
            },
            {
              id: 'gmp_2',
              kind: 'dialogue',
              paceProfile: 'brisk',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              speaker: '王仓吏',
              text: '「岳、岳什长，你怎又跑回来了？那些市井破麻袋与本官何干，休要在此胡搅蛮缠！」'
            },
            {
              id: 'gmp_3',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「主簿且看清袋角这半枚城南甲字廒朱印，还有东街张牙侩画押的昨夜出仓水脚单！新漕白粳既未入前军大营，怎会连夜进了私家米行？」'
            },
            {
              id: 'gmp_4',
              kind: 'dialogue',
              paceProfile: 'brisk',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              speaker: '王仓吏',
              text: '「胡说八道！那、那是按例汰换的旧袋！你想逼本官开甲字新廒，先在算盘账册上辩赢本主簿再说！」'
            },
            {
              id: 'gmp_5',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「好！今日便当着满仓军卒与漕司原簿，逐笔核清这五十石新漕粳米的去向！」'
            },
            {
              id: 'gmp_choice',
              kind: 'choice',
              choicePromptText: '铁证在握，当堂质辩王仓吏',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              choices: [
                {
                  id: 'granary_debate_clerk',
                  intentTitle: '拍出官封当堂核账舌战',
                  subNote: '凭米行刮印封条逐笔质辩，逼开甲字新廒'
                },
                {
                  id: 'granary_hold_back',
                  intentTitle: '暂收封条另谋他途',
                  subNote: '留存铁证，先退出官仓再作计较'
                }
              ]
            }
          ]
        };
      }
      return {
        id: 'yue_1126_granary_mold_case',
        eraSeal: '靖康',
        locationSub: '汴京城南 · 官办军粮仓',
        locationTitle: '底层苦差 · 城南粮仓霉米案',
        backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.granary_clerk,
        beats: [
          {
            id: 'gm_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '持刘浩前军勘合赴城南粮仓验领冬粮。一掀开麻袋，刺鼻霉酸直扑面门——整车军米竟全是发黑结块的陈年霉谷，而仓院青石板上却留着昨夜新套白粳洒出的雪亮米粒！'
          },
          {
            id: 'gm_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '王仓吏',
            text: '「哟，这不是前军新补的岳什长么？杜副留守亲口嘱过，城西新募杂卒就配领乙等陈米——爱领不领，误了点卯可别怪本主簿上报军法司！」'
          },
          {
            id: 'gm_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「主簿睁眼瞧瞧，这米抓一把都能捏出霉粉！青石车辙上分明洒着今年新漕白粳，前军的新米叫你们连夜倒腾去哪儿了？」'
          },
          {
            id: 'gm_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '王仓吏',
            text: '「放肆！区区一个末等什长，既没抓着市面销赃的官仓封条，又没拿到上头大人的原票字据，空口白牙拿什么让本官开新廒？来人，送客！」'
          },
          {
            id: 'gm_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「好一句没凭没据！车辙朝东直通复合坊市米行，樊楼酒肆亦有胥吏风声，哪怕回校场寻正直同袍周转救急，我也绝不叫弟兄们咽这口黑心霉谷！」'
          },
          {
            id: 'gm_choice',
            kind: 'choice',
            choicePromptText: '空手难压奸吏，须亲自出仓入城寻取破局凭据',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'granary_seek_market_proof',
                intentTitle: '循车辙赴复合坊市查赃',
                subNote: '亲赴坊市米行揪出刮印官袋，再返仓拍证舌战'
              },
              {
                id: 'granary_seek_other_way',
                intentTitle: '退出官仓另访樊楼或校场',
                subNote: '赴樊楼打探原票风声，或返校场寻同袍借粮救急'
              }
            ]
          }
        ]
      };
    }
  },

  {
    id: 'yue_1126_granary_market_clue',
    hookType: 'grassroots_duty',
    priority: 112,
    onceFlag: 'yue_1126_granary_market_clue',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStage: 'granary_market_clue',
      requireGranaryInspected: true
    },
    buildSceneSpec({ playerChar }) {
      return {
        id: 'yue_1126_granary_market_clue',
        eraSeal: '查赃',
        locationSub: '东京东十字街 · 复合坊市米行',
        locationTitle: '循辙查赃 · 截获刮印官仓袋',
        backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.market_rice_broker,
        beats: [
          {
            id: 'gmc_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '循着官仓独轮重车压出的深辙摸到复合坊市后巷，米行张牙侩正指挥脚夫将雪亮白粳倒换进民用粗麻袋，角落堆着十几只刚刮去朱印的官仓麻袋。'
          },
          {
            id: 'gmc_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '张牙侩',
            text: '「这位军爷有话好说！小的不过替城南王主簿代销几十石余粮，这儿有散碎茶钱，军爷高抬贵手莫声张！」'
          },
          {
            id: 'gmc_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「前线将士顶风冒雪守黄河，你们却把前军救命口粮拉来坊市倒卖！袋角这半颗城南甲字廒官印还没刮干净呢！」'
          },
          {
            id: 'gmc_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '张牙侩',
            text: '「军爷饶命！小的只是赚点脚力钱，昨夜王主簿批条出廒的水脚底单全在柜上，小的这就双手奉上，千万别拿小的去见宗留守！」'
          },
          {
            id: 'gmc_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「你若老实画押作证，我只拿首恶王仓吏问罪！把刮印官袋与出仓水脚单交出来，随我回城南官仓对质！」'
          },
          {
            id: 'gmc_choice',
            kind: 'choice',
            choicePromptText: '赃袋与水脚底单俱已到手，即刻处置',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'seize_scraped_sack_seal',
                intentTitle: '封存刮印官袋与水脚单',
                subNote: '铁证入怀，即刻重返城南官仓当堂拍证舌战'
              },
              {
                id: 'warn_broker_and_seize',
                intentTitle: '勒令牙侩画押封存赃证',
                subNote: '收妥画押供状与官袋封条，返城南官仓拿人核账'
              }
            ]
          }
        ]
      };
    }
  },

  {
    id: 'yue_1126_granary_fanlou_vip',
    hookType: 'grassroots_duty',
    priority: 112,
    onceFlag: 'yue_1126_granary_fanlou_vip',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStage: 'granary_fanlou_vip',
      requireGranaryInspected: true,
      requireMinPurseGuan: 2
    },
    buildSceneSpec({ playerChar, gameState }) {
      const liShishi = gameState?.roster?.characters?.li_shishi || { id: 'li_shishi', name: '李师师', portraitId: 'hero_li_shishi' };
      return {
        id: 'yue_1126_granary_fanlou_vip',
        eraSeal: '瑞鹤',
        locationSub: '汴京樊楼 · 二楼珠帘雅阁',
        locationTitle: '雅阁暗访 · 屏风截获倒粮原票',
        backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
        leftChar: playerChar,
        rightChar: liShishi,
        beats: [
          {
            id: 'gfv_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '押足二贯席银登临樊楼二楼瑞鹤雅阁，隔壁泥金屏风后恰传来杜充幕僚与王仓吏分赃醉语；珠帘轻挑，李师师执茶盏敛衽相迎。'
          },
          {
            id: 'gfv_2',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '李师师',
            text: '「将军一身霜雪甲胄气，原不是为听曲而来。方才隔壁席上醉酒掉落的那张城南甲字廒倒米原票，妾身已教侍儿悄悄拾在案上了。」'
          },
          {
            id: 'gfv_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「多谢娘子深明大义！城外三百八十河朔义勇正等米下锅，有了这纸原票铁证，王仓吏与杜幕僚再不敢扣我前军一粒新米！」'
          },
          {
            id: 'gfv_4',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '李师师',
            text: '「国难当头，汴梁风月场亦知谁是真守河山之人。妾身另备了三十石私庄净米直送城西义营，这纸原票将军尽管揣好护身！」'
          },
          {
            id: 'gfv_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「娘子高义，岳某铭记在心！待北门战云稍定，定以清茶谢今日雪中送炭之情！」'
          },
          {
            id: 'gfv_choice',
            kind: 'choice',
            choicePromptText: '倒粮原票与救急净米皆已齐备',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'accept_shishi_voucher_help',
                intentTitle: '收妥倒粮原票回营复命',
                subNote: '入袋杜充亲信贪墨把柄牌，解城外义勇断粮之危'
              },
              {
                id: 'pledge_protect_kaifeng',
                intentTitle: '揖谢娘子高义携证归营',
                subNote: '立誓死守汴梁城阙，持原票逼官仓补齐足额冬粮'
              }
            ]
          }
        ]
      };
    }
  },

  {
    id: 'yue_1126_granary_zhang_xian',
    hookType: 'grassroots_duty',
    priority: 112,
    onceFlag: 'yue_1126_granary_zhang_xian',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStage: 'granary_zhang_xian',
      requireGranaryInspected: true
    },
    buildSceneSpec({ playerChar, gameState }) {
      const zhangXian = gameState?.roster?.characters?.zhang_xian || { id: 'zhang_xian', name: '张宪', portraitId: 'hero_zhang_xian' };
      return {
        id: 'yue_1126_granary_zhang_xian',
        eraSeal: '同袍',
        locationSub: '东京城西大营 · 后校场粮台',
        locationTitle: '以枪会友 · 后校场寻访张宪',
        backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
        leftChar: playerChar,
        rightChar: zhangXian,
        beats: [
          {
            id: 'gzx_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '自城南官仓愤然归营，行至后校场，忽见一名英挺青年队将正持长枪独自演练破骑攒刺，枪风凛冽不染半分暮气。'
          },
          {
            id: 'gzx_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '张宪',
            text: '「来者莫非便是磁相道单骑收吉倩的岳鹏举？瞧你眉宇含怒，可是去城南官仓撞上王主簿那车陈年霉米了？」'
          },
          {
            id: 'gzx_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「正是岳某！王仓吏仗势欺压新募弟兄，城外三百八十义勇眼看断炊，不知兄台有何门路可解燃眉之急？」'
          },
          {
            id: 'gzx_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '张宪',
            text: '「在下张宪！我掌管中军备荒净粮，早看不惯杜充爪牙克扣壮士。久闻岳兄沥泉枪法神妙，你我痛快过上三合，我便签押先拨四十石净米与你救急！」'
          },
          {
            id: 'gzx_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「张兄快人快语，岳某正想领教兄台枪法，请赐教！」'
          },
          {
            id: 'gzx_choice',
            kind: 'choice',
            choicePromptText: '良将相逢，执枪演武定交',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'spar_zhang_xian_for_grain',
                intentTitle: '执枪与张宪演武三合',
                subNote: '以武会友结生死之交，借调中军净米救急'
              },
              {
                id: 'salute_and_spar_zhang_xian',
                intentTitle: '抱拳见礼同试破骑枪势',
                subNote: '切磋枪艺折服同袍，共押中军粮车压服官仓'
              }
            ]
          }
        ]
      };
    }
  },

  // 勾栏瓦舍茶坊踩点摸清北门金探三更赤灯切口（SPEC-146 赋活第 6 栋建筑主线职能）
  {
    id: 'yue_1126_wall_patrol_teahouse_scout',
    hookType: 'grassroots_duty',
    priority: 108,
    onceFlag: 'yue_1126_wall_patrol_teahouse_scout',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStage: 'wall_patrol_scout',
      requireWallPatrolNotDone: true
    },
    buildSceneSpec({ playerChar }) {
      return {
        id: 'yue_1126_wall_patrol_teahouse_scout',
        eraSeal: '听风',
        locationSub: '东京城内 · 勾栏瓦舍茶坊',
        locationTitle: '夜茶踩点 · 暗察北门赤灯切口',
        backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.teahouse_master,
        beats: [
          {
            id: 'wts_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '卸去外罩铁甲换上寻常青布短褐步入勾栏瓦舍茶坊，说书醒木声正急，茶博士提着长嘴铜壶穿梭席间。'
          },
          {
            id: 'wts_2',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '瓦舍茶博士',
            text: '「客官眼生得很呐！点碗热茶暖暖手？今儿天冷，偏有两个北方口音的挑担货郎连买三盏防风赤油纸灯，倒不卖货，净盯着北城更鼓听。」'
          },
          {
            id: 'wts_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「老丈好眼力！不瞒你说，我是前军巡城什长。那两个货郎往哪座城门去了，临走可曾留下什么接头时辰的话头？」'
          },
          {
            id: 'wts_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '瓦舍茶博士',
            text: '「原来是守城的自家军爷！小的适才添水听见他俩低声咬耳朵——约在三更头梆刚落，酸枣门东角楼下朝护城河外连晃三下赤灯，城北暗巷与城门酒肆都有退路！」'
          },
          {
            id: 'wts_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「三更头梆、东角楼三晃赤灯……连退路都摸清了！多谢老丈指路，今夜定教这伙金探插翅难飞！」'
          },
          {
            id: 'wts_choice',
            kind: 'choice',
            choicePromptText: '金探接头时辰与赤灯切口俱已摸清',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'lock_red_lantern_signal',
                intentTitle: '熟记三更赤灯切口回营布防',
                subNote: '可回行辕营帐委派吉倩牛皋卡死退路，再赴酸枣门收网'
              },
              {
                id: 'reward_tea_copper_and_leave',
                intentTitle: '留二十文茶钱致谢速回校场',
                subNote: '嘱茶博士莫露风声，即刻准备三更伏击'
              }
            ]
          }
        ]
      };
    }
  },

  // 酸枣门风雪夜防（支持卷一双案阶段 dutyStage='wall_patrol' 踩点前置，及向后兼容 SPEC-114 dutyStage='second'）
  {
    id: 'yue_1126_kaifeng_wall_patrol',
    hookType: 'grassroots_duty',
    priority: 102,
    onceFlag: 'yue_1126_kaifeng_wall_patrol',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStageAny: ['wall_patrol', 'second']
    },
    buildSceneSpec({ playerChar, gameState, payload }) {
      const hasJiQian = Boolean(gameState?.retinue?.members?.ji_qian);
      const hasNiuGao = Boolean(gameState?.retinue?.members?.niu_gao);
      const isVol1Chron = Boolean(
        gameState?.chronicle?.mode === 'yuefei_chronicle' &&
        gameState?.chronicle?.volumeId === 'vol1_jingkang_snow' &&
        payload?.dutyStage !== 'second'
      );
      const signalScouted = Boolean(gameState?.storyFlags?.wallPatrolInvestigation?.teahouseSignalScouted);
      if (isVol1Chron && !signalScouted) {
        const companion = hasJiQian ? STORY_SUPPORTING_CAST.ji_qian : STORY_SUPPORTING_CAST.liu_hao;
        const compName = hasJiQian ? '吉倩' : '刘浩';
        return {
          id: 'yue_1126_kaifeng_wall_patrol',
          eraSeal: '惊蛇',
          locationSub: '东京外城 · 酸枣门雪巷',
          locationTitle: '盲巡扑空 · 细作灭灯遁走',
          backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
          leftChar: playerChar,
          rightChar: companion,
          beats: [
            {
              id: 'kwb_1',
              kind: 'narration',
              paceProfile: 'natural',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '顶风冒雪披甲带队巡至酸枣门马道，铁甲碰撞声刚传出半条街，远处城根一道黑影猛然吹灭手中灯火，眨眼钻进通往勾栏瓦舍方向的九曲暗巷！'
            },
            {
              id: 'kwb_2',
              kind: 'dialogue',
              paceProfile: 'brisk',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              speaker: compName,
              text: '「糟了！这伙金军夜探滑溜如泥鳅，还没等咱们摸近城墙，听见巡城甲叶响便灭灯溜得没影了！」'
            },
            {
              id: 'kwb_3',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「是我鲁莽了。不知他们几更天在何处举灯接头，光靠披甲大队明火执仗硬巡，走十趟也只会打草惊蛇。」'
            },
            {
              id: 'kwb_4',
              kind: 'dialogue',
              paceProfile: 'natural',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              speaker: compName,
              text: '「看那黑影逃窜的方向直奔城东勾栏瓦舍茶坊！城里三教九流夜里都在瓦舍歇脚买灯油，不如先便衣去茶坊摸清他们的接头时辰，再回营帐分派弟兄卡死暗巷！」'
            },
            {
              id: 'kwb_5',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「言之有理！先收队撤回城内，我去勾栏瓦舍茶坊问清夜茶风声，摸准切口再行收网！」'
            },
            {
              id: 'kwb_choice',
              kind: 'choice',
              choicePromptText: '细作闻风遁入暗巷，须先入城踩点摸清接头暗号',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              choices: [
                {
                  id: 'wall_patrol_go_teahouse',
                  intentTitle: '收队转赴勾栏瓦舍茶坊踩点',
                  subNote: '换便衣向瓦舍茶博士打探北门货郎灯号切口'
                },
                {
                  id: 'wall_patrol_return_camp',
                  intentTitle: '暂返城内整顿同袍哨位',
                  subNote: '先赴瓦舍摸清时辰，并于行辕营帐委派吉倩牛皋协防'
                }
              ]
            }
          ]
        };
      }
      const comradeNote = hasJiQian && hasNiuGao
        ? '行前你已按瓦舍探得的三更赤灯切口，将吉倩暗伏北城暗巷、牛皋扮作醉客坐镇城门酒肆。'
        : '依瓦舍探知的三更赤灯切口，你率十余精锐卸铃衔枚隐于酸枣门东角楼阴影之中。';
      return {
        id: 'yue_1126_kaifeng_wall_patrol',
        eraSeal: '靖康',
        locationSub: '东京外城 · 酸枣门风雪夜防',
        locationTitle: '酸枣门夜巡 · 擒拿金探',
        backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
        leftChar: playerChar,
        rightChar: hasJiQian ? STORY_SUPPORTING_CAST.ji_qian : STORY_SUPPORTING_CAST.liu_hao,
        beats: [
          {
            id: 'kw_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: `三更雪雾压低了酸枣门城垛。${comradeNote}角楼阴影下忽有两道伪作货郎的黑影鬼祟停步，举起一盏遮风赤灯朝护城河外连晃三下！`
          },
          {
            id: 'kw_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: hasJiQian ? '吉倩' : '刘浩',
            text: hasJiQian
              ? '「嘘，压低身子！岳大哥，瞧见角楼下那盏赤灯没有？北巷口已经被俺弟兄卡死，牛皋那夯货也盯着酒肆后门呢！」'
              : '「嘘，压低身子！岳小校，瞧见角楼下那盏赤灯没有？城外金骑夜哨怕是已经摸到护城河边了！」'
          },
          {
            id: 'kw_3',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「看清了。那两人挑担步幅沉稳、腰间鼓囊，绝非寻常脚夫，贴身衣襟里多半揣着滑州渡冰密信与城防暗号。」'
          },
          {
            id: 'kw_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: hasJiQian ? '吉倩' : '刘浩',
            text: hasJiQian
              ? '「今夜这一网全听岳大哥号令——是让俺和牛皋两头夹击悄悄活捉，还是先熄赤灯诱城外接应进瓮？」'
              : '「今夜这桩抓细作的差事由你拿主意——是悄悄抄后路活捉，还是先灭灯鸣锣惊走城外接应？」'
          },
          {
            id: 'kw_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「别打草惊蛇，待那赤灯晃过第三下，听我口哨齐动——绝不能叫怀里那封密信滑出城门！」'
          },
          {
            id: 'kw_choice',
            kind: 'choice',
            choicePromptText: '酸枣门外敌哨逼近，择一缉捕方略',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'assign_comrades_ambush',
                intentTitle: '合围暗巷酒肆擒金探',
                subNote: '凭同袍协防生擒细作，截获滑州密信'
              },
              {
                id: 'capture_quietly',
                intentTitle: '先熄赤灯飞枪制货郎',
                subNote: '断其城外接应，不伤一卒缴获暗号'
              }
            ]
          }
        ]
      };
    }
  },

  // 卷一自由呼吸探亲彩蛋：回相州汤阴探望母亲姚氏
  {
    id: 'yue_1126_tangyin_homecoming',
    hookType: 'tangyin_homecoming',
    priority: 100,
    onceFlag: 'yue_1126_tangyin_homecoming',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'xiangzhou'
    },
    buildSceneSpec({ playerChar, gameState }) {
      const vLevel = gameState?.prologue?.villageLevel || 1;
      const hearthNote = vLevel >= 2
        ? '你亲手修缮过的冬灶正冒着暖白炊烟，门口新立的竹篱挡住了大半朔风。'
        : '冬风仍穿过残旧柴扉，屋里豆灯亮得格外暖人。';
      return {
        id: 'yue_1126_tangyin_homecoming',
        eraSeal: '探亲',
        locationSub: '相州汤阴 · 岳家茅舍',
        locationTitle: '雪途归省 · 豆灯母子话',
        endCueLabel: '辞母再赴前线',
        backdropSrc: './assets/prologue/bg_yue_cottage_dawn.jpg',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.yao_mother_home,
        beats: [
          {
            id: 'th_1',
            kind: 'narration',
            paceProfile: 'solemn',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: `趁军务间隙单骑回转相州汤阴。${hearthNote}推开柴扉，姚氏正低头纳着一双厚棉鞋，抬头看见风霜满面的你，针线险些落了地。`
          },
          {
            id: 'th_2',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '母亲姚氏',
            text: '「鹏举？外头风雪这么大，怎地突然回来了？快进屋烤火——瞧你脸瘦了这许多，东京营里可吃得饱穿得暖？」'
          },
          {
            id: 'th_3',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「娘放心，孩儿在东京已立住脚跟，牛皋和一众河北义勇弟兄都在营里互相照应。顺路回来看看娘的身子，顺便添些过冬柴炭。」'
          },
          {
            id: 'th_4',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '母亲姚氏',
            text: '「有伯远陪着你，娘便安心多了。只是前日听过路行商说北岸金骑又闹得凶……鹏举，你在营里受了委屈可别藏在肚里。」'
          },
          {
            id: 'th_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「娘亲放心，背上四字孩儿日夜不敢忘。这点风雪委屈算不得什么，定把河北安稳挣回来给娘养老。」'
          },
          {
            id: 'th_choice',
            kind: 'choice',
            choicePromptText: '面对慈母灯下叮嘱，轻声应答',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'reassure_mother',
                intentTitle: '笑言军中皆是好汉',
                subNote: '饮罢母亲热姜汤，宽慰慈母放心保重'
              },
              {
                id: 'leave_stipend_coin',
                intentTitle: '留半贯薪饷奉母尽孝',
                subNote: '将薪银压在灶台碗下，叩首再返东京'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 5 段：滑州枯苇滩 · 死令与民命（同袍牛皋/吉倩身侧争执 + 抗令/守纪双分支）
  // =========================================================================
  {
    id: 'yue_1126_huazhou_patrol',
    hookType: 'grassroots_duty',
    priority: 100,
    onceFlag: 'yue_1126_huazhou_patrol',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      dutyStageAny: ['huazhou', 'first'],
      requireTwinCasesIfChronicle: true
    },
    buildSceneSpec({ playerChar, gameState }) {
      const niuGao = gameState?.roster?.characters?.niu_gao || { id: 'niu_gao', name: '牛皋', portraitId: null };
      const hasComrades = Boolean(gameState?.retinue?.members?.niu_gao || gameState?.retinue?.members?.ji_qian);
      return {
        id: 'yue_1126_huazhou_patrol',
        eraSeal: '靖康',
        locationSub: '黄河南岸 · 滑州枯苇津渡',
        locationTitle: '滑州河滩 · 死令与民命',
        backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.jin_patrol_centurion,
        beats: [
          {
            id: 'hz_1',
            kind: 'narration',
            paceProfile: 'impact',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '杜充以「莫坏朝廷议和」施压前军，刘浩被迫立下斩首死令——只许在滑州枯苇伏冰瞭望，绝不许擅战！可刚潜伏冰堤，对岸便冲来三十余名金军游奕铁骑，挥刀砍向涉冰南逃的百余河北妇孺，哭号声里竟夹着熟悉的相州口音！'
          },
          {
            id: 'hz_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.jin_patrol_centurion,
            speaker: '完颜游奕百户',
            text: '「哈哈！东京宋狗缩在城墙后连屁都不敢放！把这群逃难的两脚羊统统赶回北岸，走不动的就地宰了！」'
          },
          {
            id: 'hz_3',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: hasComrades ? niuGao : STORY_SUPPORTING_CAST.jin_patrol_centurion,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「……备马。把我的枪递过来。」'
          },
          {
            id: 'hz_4',
            kind: 'dialogue',
            paceProfile: 'impact',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: hasComrades ? niuGao : STORY_SUPPORTING_CAST.ji_qian,
            speaker: hasComrades ? '牛皋' : '哨卒老兵',
            text: hasComrades
              ? '「鹏举哥，别犹豫啦！那群娃子喊的是相州汤阴乡音啊！老子双锏早就按不住了，管他什么狗屁死令，咱冲出去宰了那金狗百户！」'
              : '「岳队将，使不得！杜充和刘统制立了斩首死令，咱只有二十骑，擅自出苇救人，回营必掉脑袋啊！」'
          },
          {
            id: 'hz_5',
            kind: 'narration',
            paceProfile: 'solemn',
            focusSide: 'none',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.ji_qian,
            text: hasComrades
              ? '吉倩双目赤红却死死扯住牛皋臂膀，压低嗓音嘶声提醒：「牛兄弟冷静！杜充正瞪圆了眼等着拿岳大哥的人头立威，这一冲出去，回城便是死罪！」'
              : '冰滩上孩童的哭号撕心裂肺，就像当年真定逃到汤阴村口的乡亲。'
          },
          {
            id: 'hz_6',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.ji_qian,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「我都听清了……杜充的刀悬在头顶，可冰滩上都是咱们河北父老妇孺。今日这一枪出与不出，全由我岳飞一人担着！」'
          },
          {
            id: 'hz_choice',
            kind: 'choice',
            choicePromptText: '军令如山，民命如天——择一决断',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: STORY_SUPPORTING_CAST.jin_patrol_centurion,
            choices: [
              {
                id: 'defy_order_save_civilians',
                intentTitle: '抗死令挺枪救下父老',
                subNote: '携牛皋与吉倩破围斩敌，归城甘受辕门军法'
              },
              {
                id: 'obey_order_record_intel',
                intentTitle: '咬牙守令详绘敌骑旗号',
                subNote: '护散民归报，再星夜驰赴风陵渡另寻铁证'
              }
            ]
          }
        ]
      };
    }
  },

  // 分支 B 专属续篇：守纪遭杜充压功，星夜赴风陵渡前哨初遇王彦补取铁证
  {
    id: 'yue_1126_fengling_branch_b',
    hookType: 'grassroots_duty',
    priority: 108,
    onceFlag: 'yue_1126_fengling_branch_b',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'fengling_ferry',
      careerTier: 2,
      dutyStage: 'fengling_branch_b',
      requireBranch: 'obey_order'
    },
    buildSceneSpec({ playerChar, gameState }) {
      const wangYan = gameState?.roster?.characters?.wang_yan || { id: 'wang_yan', name: '王彦', portraitId: 'arch_frontier_marshal' };
      return {
        id: 'yue_1126_fengling_branch_b',
        eraSeal: '靖康',
        locationSub: '黄河风陵渡 · 冰岸前哨',
        locationTitle: '星夜赴渡 · 初遇八字军王彦',
        backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
        leftChar: playerChar,
        rightChar: wangYan,
        beats: [
          {
            id: 'flb_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '滑州守令归报反遭杜充故意压功刁难，刘浩怒极之下亲书密札，遣你星夜绕太行北道驰赴风陵渡前哨，联手八字军统制王彦截查金骑渡冰铁证！'
          },
          {
            id: 'flb_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '王彦',
            text: '「来者便是刘浩兄密札里力荐的相州岳飞？哼，杜充那老滑头竟敢压下前线军功，老夫最瞧不惯这种坐吃空饷的朝堂蛀虫！」'
          },
          {
            id: 'flb_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「末将岳飞拜见王统制！滑州冰滩已见金骑大股探冰，此番奉密札赶来，愿助八字军生擒渡口敌酋，拿实据回汴京呈与宗老帅！」'
          },
          {
            id: 'flb_4',
            kind: 'dialogue',
            paceProfile: 'impact',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '王彦',
            text: '「痛快！对岸那队白马金哨恰好踩冰摸过来了——我率八字军封住苇荡两翼，迎头那名敌百户交你亲手拿下，事成我亲笔替你写保举书直呈宗老帅！」'
          },
          {
            id: 'flb_5',
            kind: 'dialogue',
            paceProfile: 'impact',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「正合我意！王统制只管押住两翼退路，白马金酋交由岳飞枪下生擒！」'
          },
          {
            id: 'flb_choice',
            kind: 'choice',
            choicePromptText: '金骑斥候已踏冰逼近，择一协同破敌',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'ambush_jin_patrol_with_wang',
                intentTitle: '纵马冲冰与王彦夹击',
                subNote: '截杀金军游骑百户，夺取渡口铁证与保书'
              },
              {
                id: 'lure_jin_into_reeds',
                intentTitle: '示弱诱敌入枯苇伏圈',
                subNote: '引金骑踏入八字军埋伏，出枪擒杀敌首'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 6 段：辕门惊变（宗泽 × 杜充 × 刘浩 × 岳飞四方交锋，甩血指印陈情状怒斥杜充 + 古阵图考校）
  // =========================================================================
  {
    id: 'yue_1126_zongze_recognition',
    hookType: 'marshal_recognition',
    priority: 100,
    onceFlag: 'yue_1126_zongze_recognition',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      careerTier: 2,
      requireRecognitionTrigger: true
    },
    buildSceneSpec({ playerChar, gameState }) {
      const zongZe = gameState?.roster?.characters?.zong_ze || { id: 'zong_ze', name: '宗泽', portraitId: 'hero_zong_ze' };
      const isCourtMartial = Boolean(gameState?.storyFlags?.pendingCourtMartial);
      const duelWon = gameState?.storyFlags?.grassrootsDuty?.duelWon !== false;

      const openingBeats = isCourtMartial
        ? [
            {
              id: 'zzm_1',
              kind: 'narration',
              paceProfile: 'solemn',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '东京留守司辕门外朔风如刀，刀斧手分列青石阶前。你被反绑双臂昂首跪立雪地，副留守杜充居高临下冷笑，抬手正要掷下猩红斩签！'
            },
            {
              id: 'zzm_dc',
              kind: 'dialogue',
              paceProfile: 'brisk',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              rightChar: STORY_SUPPORTING_CAST.du_chong,
              speaker: '杜充',
              text: '「岳飞违抗滑州死令、擅动刀兵惊扰议和大局，军法难容！来人，斩签既落，即刻行刑！」'
            },
            {
              id: 'zzm_1b',
              kind: 'narration',
              paceProfile: 'impact',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '鬼头刀寒光刚举过顶，正堂厚重锦帘轰然被人一掌掀飞！满头银发的东京留守宗泽大步踏雪而出，手中紧紧攥着一卷按满百余枚猩红血指印的粗布陈情状！'
            },
            {
              id: 'zzm_2',
              kind: 'dialogue',
              paceProfile: 'impact',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              speaker: '宗泽',
              text: duelWon
                ? '「刀下留人！统统退下！杜充，你睁大眼睛看看老夫手里这份百余名滑州逃生妇孺泣血按印的陈情状——岳飞孤骑斩敌百户救我大宋百姓，你竟敢背着老夫急着杀人灭口？！」'
                : '「刀下留人！统统退下！杜充，你睁大眼睛看看老夫手里这份百余名滑州百姓泣血按印的陈情状——岳飞血战负伤死护父老脱险，你竟敢背着老夫私掷斩签？！」'
            },
            {
              id: 'zzm_3',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「末将擅违刘统制死令，按军法甘领一死！只是眼见大宋父老妇孺惨死胡刀之下，岳飞宁可掉脑袋，也绝不能缩在苇子里袖手旁观！」'
            },
            {
              id: 'zzm_3b',
              kind: 'narration',
              paceProfile: 'impact',
              focusSide: 'none',
              leftVisible: true,
              rightVisible: true,
              rightChar: STORY_SUPPORTING_CAST.du_chong,
              text: '宗泽反手将那卷血指印陈情状狠狠甩在杜充脚前，震得满阶将校凛然屏息；杜充面如死灰却仍强辩军纪，刘浩大步出列单膝跪地替你作保！'
            },
            {
              id: 'zzm_4',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              speaker: '宗泽',
              text: '「住口！满朝诸将闻金骑色变，唯他一身虎胆敢护民血战——『此将材也！』速与岳飞松绑！随老夫进烛火帅堂，老夫有一幅古阵图要亲考于你！」'
            },
            {
              id: 'zzm_4b',
              kind: 'narration',
              paceProfile: 'natural',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '老帅亲手替你解去麻绳，留杜充铁青着脸僵立雪中。你随白发老帅迈入烛火通明的东京留守司正堂。'
            },
            {
              id: 'zzm_4c',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「末将蒙老帅明察不杀之恩，敢不倾尽平生所学以对。请老帅展图赐考。」'
            }
          ]
        : [
            {
              id: 'zzm_1',
              kind: 'narration',
              paceProfile: 'natural',
              focusSide: 'none',
              leftVisible: false,
              rightVisible: false,
              text: '前军统制刘浩持滑州详图、酸枣门细作口供与风陵渡王彦亲笔保书，力排杜充百般阻挠，亲引你跨过东京留守司高槛步入烛火帅堂。'
            },
            {
              id: 'zzm_2',
              kind: 'dialogue',
              paceProfile: 'natural',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              speaker: '宗泽',
              text: '「杜充先前还跟老夫说你不过一介乡野村夫——可刘统制与王彦双双具状保举：你破粮仓霉弊、擒酸枣门金探、更在风陵渡截获金骑实据！真是难得的好将材！」'
            },
            {
              id: 'zzm_3',
              kind: 'dialogue',
              paceProfile: 'solemn',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「末将出身相州汤阴寒门，全赖同袍相扶与刘、王二位统制公道举荐！唯愿随老帅北渡黄河、收复河朔失土！」'
            },
            {
              id: 'zzm_4',
              kind: 'dialogue',
              paceProfile: 'natural',
              focusSide: 'right',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              speaker: '宗泽',
              text: '「好志气！既欲独当一面坐进老夫的留守司大帐，光靠听命行事还不够——过来，近前瞧瞧案上这幅古人留下的兵阵！」'
            },
            {
              id: 'zzm_4c',
              kind: 'dialogue',
              paceProfile: 'natural',
              focusSide: 'left',
              leftVisible: true,
              rightVisible: true,
              rightChar: zongZe,
              isSelf: true,
              hideSpeakerLabel: true,
              text: '「末将遵命。这幅古图线条繁密，似是前朝平川步骑八阵成法。」'
            }
          ];

      return {
        id: 'yue_1126_zongze_recognition',
        eraSeal: '靖康',
        locationSub: isCourtMartial ? '东京留守司辕门 · 烛火帅堂' : '东京留守司 · 烛火帅堂',
        locationTitle: isCourtMartial ? '辕门斥杜充 · 宗泽识将材' : '统制保举 · 宗泽授阵图',
        backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
        leftChar: playerChar,
        rightChar: zongZe,
        beats: [
          ...openingBeats,
          {
            id: 'zzm_5',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: zongZe,
            speaker: '宗泽',
            text: '「正是！如今金骑万余踏冰南下，若依这古法列方阵硬顶，你以为当如何破之？」'
          },
          {
            id: 'zz_exam_choice',
            kind: 'choice',
            choicePromptText: '烛火帅堂古阵图前，道出你的破敌之策',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: zongZe,
            branchPrompt: true,
            choices: ZONGZE_EXAM_CHOICES
          },
          {
            id: 'zz_yue_answer',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: zongZe,
            isSelf: true,
            hideSpeakerLabel: true,
            dynamicText: 'reply',
            text: '「运用之妙，存乎一心！」'
          },
          {
            id: 'zz_mentor_verdict',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            rightChar: zongZe,
            speaker: '宗泽',
            dynamicText: 'followup',
            text: '「老夫破格拔你为留守司准统制，赐大帐议事席位，拨军资六百贯！」'
          },
          {
            id: 'zz_final_order',
            kind: 'choice',
            choicePromptText: '已获赐东京留守司大帐议事席位，择一时辰赴会',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            rightChar: zongZe,
            choices: [
              {
                id: 'attend_first_council_now',
                intentTitle: '换袍径赴留守司大帐',
                subNote: '身披铁甲官袍，首次与诸将同席议北伐'
              },
              {
                id: 'prepare_for_council_first',
                intentTitle: '先回先锋营与同袍共贺',
                subNote: '与吉倩、牛皋、张宪叙旧后再赴留守司'
              }
            ]
          }
        ]
      };
    }
  },

  // =========================================================================
  // 卷一第 7 段终章：《首次列席东京留守司大帐》
  // =========================================================================
  {
    id: 'yue_1126_first_grand_council',
    hookType: 'first_grand_council',
    priority: 120,
    onceFlag: 'yue_1126_first_grand_council',
    matchPredicateDescriptor: {
      scenarioId: '1126_jingkang',
      playerId: 'yue_fei',
      nodeId: 'kaifeng',
      minCareerTier: 3
    },
    buildSceneSpec({ gameState }) {
      return buildFirstGrandCouncilSceneSpec(gameState);
    }
  },

  // =========================================================================
  // 全群像通用钩子（自由模式 / 自创宋人 / 非岳飞白身 100% 共享）
  // =========================================================================
  {
    id: 'generic_commoner_barracks_enlist',
    hookType: 'venue_threshold',
    priority: 10,
    onceFlag: null,
    matchPredicateDescriptor: {
      buildingId: 'barracks',
      maxCareerTier: 1
    },
    buildSceneSpec({ playerChar, nodeId, gameState }) {
      const nodeDef = NODE_MAP[nodeId] || gameState?.world?.nodes?.[nodeId];
      const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || nodeDef?.name || '本镇';
      const hasRec = (gameState?.storyFlags?.recommendations || []).length > 0;
      return {
        id: 'generic_commoner_barracks_enlist',
        eraSeal: gameState?.scenarioId === '1126_jingkang' ? '靖康' : '绍兴',
        locationSub: `${nodeName} · 防务校场`,
        locationTitle: '校场应募 · 验艺入伍',
        endCueLabel: '收牌入伍',
        backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.recruit_captain,
        beats: [
          {
            id: 'ge_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: `${nodeName}防务校场鼓声阵阵，招军校尉按刀立于点将台前，逐一打量着前来应募的男女豪杰。`
          },
          {
            id: 'ge_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '招军校尉',
            text: hasRec
              ? `「名刺与荐书我瞧过了——只是${nodeName}军营不养吃闲饭的清客，${playerChar.name}，敢不敢当场拉弓演枪给我看看？」`
              : `「不论男女出身，只要能拉硬弓、明兵势，大宋军营皆敞开大门！${playerChar.name}，你凭什么来应募？」`
          },
          {
            id: 'ge_3',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「乱世安敢虚度？我既来投军，便不惧校场硬试——请校尉赐弓赐枪，当场点验！」'
          },
          {
            id: 'ge_4',
            kind: 'narration',
            paceProfile: 'impact',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '校场上弦响箭发、枪影翻飞，几番试演下来步法沉稳不乱，周围老卒纷纷点头称善。'
          },
          {
            id: 'ge_5',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '招军校尉',
            text: '「好身手，也有股不服输的劲头！这块本镇效用小校的腰牌交给你——入伍之后，你图的是护一方安宁，还是沙场挣一番功名？」'
          },
          {
            id: 'ge_choice',
            kind: 'choice',
            choicePromptText: '接过腰牌之际，道出你的入伍初衷',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            branchPrompt: true,
            choices: [
              {
                id: 'enlist_confirm',
                intentTitle: '拱手接牌誓护一方',
                subNote: `补入${nodeName}营伍任效用小校，领命巡哨`,
                reply: '「不敢妄谈高官厚禄，只愿凭手中艺业护住这方百姓烟火，待有实功再谈升迁。」',
                followup: '「说得踏实！先去熟悉营伍，随时来领第一桩基层巡哨差遣罢！」'
              },
              {
                id: 'enlist_ambitious',
                intentTitle: '立誓沙场凭真功进身',
                subNote: `补入${nodeName}营伍效力，以战功叩开帅堂`,
                reply: '「好男儿巾帼生于乱世，自当在沙场拼出一番真功名！请校尉放心派险差给我便是。」',
                followup: '「好志气！既然不怕吃苦，稍后便领基层巡哨出去见见真章！」'
              }
            ]
          },
          {
            id: 'ge_reply',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            dynamicText: 'reply',
            text: '「愿凭手中艺业护一方安宁！」'
          },
          {
            id: 'ge_followup',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '招军校尉',
            dynamicText: 'followup',
            text: '「好，随时来领基层巡哨差遣罢！」'
          }
        ]
      };
    }
  },

  {
    id: 'generic_grassroots_patrol_duty',
    hookType: 'grassroots_duty',
    priority: 10,
    onceFlag: null,
    matchPredicateDescriptor: {
      careerTier: 2,
      dutyStageAny: ['first', 'generic']
    },
    buildSceneSpec({ playerChar, nodeId, gameState }) {
      const nodeDef = NODE_MAP[nodeId] || gameState?.world?.nodes?.[nodeId];
      const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || nodeDef?.name || '本镇';
      return {
        id: 'generic_grassroots_patrol_duty',
        eraSeal: gameState?.scenarioId === '1126_jingkang' ? '靖康' : '绍兴',
        locationSub: `${nodeName}城郊 · 基层巡哨`,
        locationTitle: '巡哨缉盗 · 基层立功',
        backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
        leftChar: playerChar,
        rightChar: STORY_SUPPORTING_CAST.recruit_captain,
        beats: [
          {
            id: 'gd_1',
            kind: 'narration',
            paceProfile: 'impact',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: `你奉命率一队基层哨兵巡查${nodeName}外围官道与津渡，忽见林间窜出一伙伪装溃兵的暗探，正挥刀逼停官仓运粮车。`
          },
          {
            id: 'gd_2',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '招军校尉',
            text: '「不好，那帮人奔着粮车火油去的！咱们人手不多，正面抢过去还是先截后路？」'
          },
          {
            id: 'gd_3',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「校尉莫慌！他们不过二十来人，队尾那两个牵马的显然是领头细作，绝不能放跑了活口。」'
          },
          {
            id: 'gd_4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '招军校尉',
            text: '「行，今儿这一仗我把哨队交给你指挥——你下令罢，怎么打都听你的！」'
          },
          {
            id: 'gd_choice',
            kind: 'choice',
            choicePromptText: '粮车危在旦夕，择一破敌方略',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            choices: [
              {
                id: 'duty_bold',
                intentTitle: '身先士卒截杀乱兵护粮',
                subNote: '立下首功击退匪徒，凭功状觐见本镇主官'
              },
              {
                id: 'duty_tactical',
                intentTitle: '分兵断其退路一网成擒',
                subNote: '智擒敌探护全粮队，凭功状觐见本镇主官'
              }
            ]
          }
        ]
      };
    }
  },

  {
    id: 'generic_marshal_recognition',
    hookType: 'marshal_recognition',
    priority: 10,
    onceFlag: null,
    matchPredicateDescriptor: {
      careerTier: 2,
      requireRecognitionTrigger: true
    },
    buildSceneSpec({ playerChar, nodeId, gameState }) {
      const node = gameState?.world?.nodes?.[nodeId];
      const nodeDef = NODE_MAP[nodeId] || node;
      const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || nodeDef?.name || '本镇';
      const govChar = (node?.governorId && gameState?.roster?.characters?.[node.governorId]) || STORY_SUPPORTING_CAST.yamen_clerk;
      return {
        id: 'generic_marshal_recognition',
        eraSeal: gameState?.scenarioId === '1126_jingkang' ? '靖康' : '绍兴',
        locationSub: `${nodeName}治所 · 烛火正堂`,
        locationTitle: '主官识拔 · 破格升堂',
        endCueLabel: '升堂受职',
        backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
        leftChar: playerChar,
        rightChar: govChar,
        beats: [
          {
            id: 'gr_1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: `凭校场保举功状步入${nodeName}治所正堂，烛火映照案头山川舆图，镇守主官${govChar.name}离座相迎。`
          },
          {
            id: 'gr_2',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: govChar.name,
            text: `「校场递来的保举功状我细读了两遍——${playerChar.name}从白身起步，验艺、巡哨护粮皆见真章，果真没有辱没举荐。」`
          },
          {
            id: 'gr_3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「不敢居功，此皆赖同袍协力。如今前线风声日紧，末将愿尽绵薄之力为大人分忧。」'
          },
          {
            id: 'gr_4',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: govChar.name,
            text: `「正值用人之际，老夫岂肯埋没良才？今日便破格拔你为${nodeName}偏将统制，拨公库军资六百贯——往后这正堂议政与出征重任，你打算先从何处着力？」`
          },
          {
            id: 'gr_choice',
            kind: 'choice',
            choicePromptText: '主官破格识拔，表白你的担纲之志',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            branchPrompt: true,
            choices: [
              {
                id: 'recog_accept',
                intentTitle: '拜谢知遇请领前线险差',
                subNote: `领${nodeName}偏将统制印信，共议出征筹粮`,
                reply: '「谢大人知遇之恩！军资一文不敢私用，末将愿整顿先锋营伍，但有前线军令即刻请缨出征！」',
                followup: `「好个爽利将材！自今日起，${nodeName}正堂议政、公库筹粮与校场出征皆向你敞开！」`
              },
              {
                id: 'recog_humble',
                intentTitle: '谨守本分先固防务粮道',
                subNote: `领${nodeName}偏将统制之职，稳守防务立根基`,
                reply: '「大人厚爱，末将铭记于心。愿先协理本镇防务与粮秣调运，把根基扎稳再图进取。」',
                followup: `「沉稳持重，亦是良将之风！自今日起，${nodeName}正堂全权皆准你参议！」`
              }
            ]
          },
          {
            id: 'gr_reply',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            dynamicText: 'reply',
            text: '「谢大人知遇之恩，敢不竭诚效命！」'
          },
          {
            id: 'gr_followup',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: govChar.name,
            dynamicText: 'followup',
            text: `「自今日起，${nodeName}正堂议政皆向你敞开！」`
          }
        ]
      };
    }
  }
]);
