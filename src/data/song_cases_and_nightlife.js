/**
 * SPEC-103 / SPEC-126: 无宵禁昼夜 NPC 作息、一案多解宋代公案（7 桩，含空间目标据点）与樊楼/黑渡夜生活数据层
 */

/**
 * NPC 四时辰跨建筑真实流动表（含白昼正经弹劾 ↔ 子夜吃花酒/受贿反差抓把柄）
 */
export const NPC_DAILY_SCHEDULES = Object.freeze({
  zong_ze: {
    nodeId: 'kaifeng',
    byPhase: {
      dawn: { buildingId: 'yamen', activity: '东京留守司大堂披阅河北军报', catchableOffense: null },
      day: { buildingId: 'yamen', activity: '升堂召诸将议黄河防务与粮道', catchableOffense: null },
      dusk: { buildingId: 'yamen', activity: '留守司正堂核查各路募兵名册', catchableOffense: null },
      night: { buildingId: 'yamen', activity: '秉烛批改渡河方略，望北长叹', catchableOffense: null }
    }
  },
  moqi_xie: {
    nodeId: 'linan',
    byPhase: {
      dawn: { buildingId: 'yamen', activity: '紫宸殿外起草弹劾主战派奏折', catchableOffense: null },
      day: { buildingId: 'yamen', activity: '御史台高谈道学清廉', catchableOffense: null },
      dusk: { buildingId: 'yijian_teahouse', activity: '茶坊暗听士林动静', catchableOffense: null },
      night: {
        buildingId: 'pleasure_pavilion',
        activity: '卸下官帽潜入丰乐楼雅间吃花酒并密收金使重金',
        catchableOffense: {
          offenseType: 'night_bribe_and_debauchery',
          evidenceText: '右正言万俟卨子夜于丰乐楼屏风后吃花酒并收受金使五百两黄金实证',
          deterrencePower: 32
        }
      }
    }
  },
  qin_hui: {
    nodeId: 'linan',
    byPhase: {
      dawn: { buildingId: 'yamen', activity: '早朝侍立高宗左右', catchableOffense: null },
      day: { buildingId: 'imperial_secret_office', activity: '皇城司暗衙阅览各地密报', catchableOffense: null },
      dusk: { buildingId: 'yamen', activity: '相府议和密谈', catchableOffense: null },
      night: {
        buildingId: 'imperial_secret_office',
        activity: '子夜官邸后门密晤北方信使',
        catchableOffense: {
          offenseType: 'collusion_with_jin',
          evidenceText: '秦桧子夜于皇城司后门交接金国议和密书手迹',
          deterrencePower: 38
        }
      }
    }
  },
  li_qingzhao: {
    nodeId: 'linan',
    byPhase: {
      dawn: { buildingId: 'market_ward', activity: '清早寻访古碑拓片与金石旧书', catchableOffense: null },
      day: { buildingId: 'yijian_teahouse', activity: '瓦舍茶坊品茗评词', catchableOffense: null },
      dusk: { buildingId: 'pleasure_pavilion', activity: '丰乐楼观西湖暮色填词', catchableOffense: null },
      night: { buildingId: 'yijian_teahouse', activity: '灯下校订《金石录》残卷', catchableOffense: null }
    }
  },
  yan_rui: {
    nodeId: 'linan',
    byPhase: {
      dawn: { buildingId: 'market_ward', activity: '坊市挑琴弦买笔墨', catchableOffense: null },
      day: { buildingId: 'yijian_teahouse', activity: '茶坊听书谱新曲', catchableOffense: null },
      dusk: { buildingId: 'pleasure_pavilion', activity: '丰乐楼试妆调筝', catchableOffense: null },
      night: { buildingId: 'pleasure_pavilion', activity: '丰乐楼头牌夜宴唱词（屏风后尽知权贵秘闻）', catchableOffense: null }
    }
  },
  li_shishi: {
    nodeId: 'kaifeng',
    byPhase: {
      dawn: { buildingId: 'pleasure_pavilion', activity: '樊楼深阁清晨焚香理琴，谢绝生客', catchableOffense: null },
      day: { buildingId: 'pleasure_pavilion', activity: '樊楼抚琴待客', catchableOffense: null },
      dusk: { buildingId: 'pleasure_pavilion', activity: '樊楼高阁设词宴', catchableOffense: null },
      night: { buildingId: 'pleasure_pavilion', activity: '樊楼灯火通宵夜宴，暗递河朔义军密信', catchableOffense: null }
    }
  },
  zhang_jun: {
    nodeId: 'linan',
    byPhase: {
      dawn: { buildingId: 'barracks', activity: '点卯禁军账册', catchableOffense: null },
      day: { buildingId: 'market_ward', activity: '巡视名下临安酒库田庄', catchableOffense: null },
      dusk: { buildingId: 'pleasure_pavilion', activity: '丰乐楼豪宴置田', catchableOffense: null },
      night: {
        buildingId: 'market_ward',
        activity: '三更鬼市变卖克扣军粮私单',
        catchableOffense: {
          offenseType: 'embezzlement',
          evidenceText: '张俊克扣军饷倒卖官米三千石私账原票',
          deterrencePower: 30
        }
      }
    }
  },
  song_wusao: {
    nodeId: 'xuyi_market',
    byPhase: {
      dawn: { buildingId: 'official_brokerage', activity: '牙行核对盐茶牌价', catchableOffense: null },
      day: { buildingId: 'market_ward', activity: '酒楼掌勺迎南北巨贾', catchableOffense: null },
      dusk: { buildingId: 'yijian_teahouse', activity: '茶坊打探金宋边界风声', catchableOffense: null },
      night: { buildingId: 'reed_smuggler_pier', activity: '芦苇荡黑渡押运北马精铁', catchableOffense: null }
    }
  },
  yue_fei: {
    nodeId: 'ezhou',
    byPhase: {
      dawn: { buildingId: 'barracks', activity: '卯时校场亲演沥泉枪法', catchableOffense: null },
      day: { buildingId: 'yamen', activity: '帅司大帐筹划襄汉北伐', catchableOffense: null },
      dusk: { buildingId: 'arsenal_workshop', activity: '检视步人甲与神臂弓成色', catchableOffense: null },
      night: { buildingId: 'yamen', activity: '挑灯读《左传》写北伐军策', catchableOffense: null }
    }
  }
});

/**
 * 7 桩「一案多解」宋代世情公案（含东京留守司首单军令与真实目标州府空间绑定）
 */
export const SONG_CASES_CATALOG = Object.freeze([
  {
    id: 'case_kaifeng_yellow_river_scout',
    title: '奉东京留守军令：探明黄河渡口金骑虚实',
    nodeId: 'kaifeng',
    deadlineDays: 18,
    nextMainCaseId: 'case_kaifeng_river_defense_supply',
    summary: '金军前锋压境，留守宗泽令限期查清黄河渡口兵力动向或筹备守城粮秣，办妥归衙复命。',
    paths: [
      {
        id: 'fengling_ferry_probe',
        title: '驰赴黄河风陵渡协同王彦截查金骑哨探',
        targetNodeId: 'fengling_ferry',
        encounterSceneId: 'fengling_scout_encounter',
        combatPresetId: 'fengling_jin_scout',
        skillKey: 'strategy',
        minSkill: 55,
        rewards: { revealNodeId: 'xiangzhou', merit: 260, skillGain: 6 },
        consequence: { favorDebt: '与八字军王彦结为前线臂助', politicalRipple: '东京留守司洞悉北岸虚实' }
      },
      {
        id: 'taihang_loyalist_signal',
        title: '深入太行忠义寨联结梁兴夜袭金营马场',
        targetNodeId: 'taihang_camp',
        skillKey: 'martial',
        minSkill: 58,
        rewards: { warhorses: 32, merit: 270, skillGain: 6 },
        consequence: { favorDebt: '太行忠义社倾心相交', politicalRipple: '金军南下先锋受挫迟滞' }
      },
      {
        id: 'kaifeng_fanlou_envoy_trap',
        title: '于汴京樊楼设宴套出密使军情并募义粮',
        targetNodeId: 'kaifeng',
        skillKey: 'rhetoric',
        minSkill: 54,
        rewards: { grain: 900, revealNodeId: 'fengling_ferry', merit: 220, skillGain: 5 },
        consequence: { favorDebt: '李师师暗助传递屏风密语', politicalRipple: '汴京士民守城之心大振' }
      }
    ]
  },
  {
    id: 'case_kaifeng_river_defense_supply',
    title: '续奉留守军令：筹措汴京河防冬衣与守城粮秣',
    nodeId: 'kaifeng',
    deadlineDays: 22,
    prerequisiteCaseId: 'case_kaifeng_yellow_river_scout',
    nextMainCaseId: 'case_taihang_liaison_raid',
    summary: '黄河冰封愈厚，东京城防亟需大批粮秣与过冬军械，宗泽命你统筹南粮北运或赴商津采买。',
    paths: [
      {
        id: 'dengzhou_grain_convoy',
        title: '亲赴邓州商津督运官粮北上驰援汴京',
        targetNodeId: 'dengzhou_market',
        skillKey: 'commerce',
        minSkill: 52,
        rewards: { grain: 1600, merit: 280, skillGain: 6 },
        consequence: { favorDebt: '京西转运属吏感念共患难', politicalRipple: '汴京冬防粮仓充盈' }
      },
      {
        id: 'yingchang_garrison_levy',
        title: '赴颍昌征集乡勇义粟与守城滚木礌石',
        targetNodeId: 'yingchang',
        skillKey: 'governance',
        minSkill: 54,
        rewards: { grain: 1200, heavyGear: 24, merit: 260, skillGain: 6 },
        consequence: { favorDebt: '颍昌父老赠冬衣百领', politicalRipple: '中路防线人心大定' }
      },
      {
        id: 'kaifeng_gentry_relief_banquet',
        title: '于汴京集士绅商贾筹募过冬棉甲与义粟',
        targetNodeId: 'kaifeng',
        skillKey: 'rhetoric',
        minSkill: 54,
        rewards: { grain: 1300, heavyGear: 20, merit: 250, skillGain: 6 },
        consequence: { favorDebt: '开封行商感义捐助冬衣军粮', politicalRipple: '京师军民同仇敌忾' }
      }
    ]
  },
  {
    id: 'case_taihang_liaison_raid',
    title: '续奉留守军令：密赴太行联络义军断金骑粮道',
    nodeId: 'kaifeng',
    deadlineDays: 24,
    prerequisiteCaseId: 'case_kaifeng_river_defense_supply',
    summary: '金军围汴日紧，宗泽欲与太行山忠义社内外夹击，须遣干将潜行联络梁兴并袭扰敌后辎重。',
    paths: [
      {
        id: 'taihang_night_liaison',
        title: '赴太行忠义寨与梁兴定约夜焚金军草料场',
        targetNodeId: 'taihang_camp',
        combatPresetId: 'fengling_jin_scout',
        skillKey: 'martial',
        minSkill: 64,
        rewards: { warhorses: 40, merit: 340, skillGain: 7 },
        consequence: { favorDebt: '太行义军推岳飞为河朔知己', politicalRipple: '金军围城粮草告急' }
      },
      {
        id: 'luoyang_supply_ambush',
        title: '潜出洛阳旧道截杀金营押粮游骑',
        targetNodeId: 'luoyang',
        combatPresetId: 'fengling_jin_scout',
        skillKey: 'strategy',
        minSkill: 62,
        rewards: { grain: 1400, merit: 320, skillGain: 7 },
        consequence: { favorDebt: '河洛遗民纷纷响应抗金', politicalRipple: '西京敌军后路受震' }
      },
      {
        id: 'xiangzhou_river_supply_burn',
        title: '潜回相州故里纠合乡勇夜烧金军渡船粮车',
        targetNodeId: 'xiangzhou',
        skillKey: 'governance',
        minSkill: 60,
        rewards: { grain: 1100, warhorses: 28, merit: 310, skillGain: 7 },
        consequence: { favorDebt: '汤阴乡勇响应截断北岸辎重', politicalRipple: '相州金营大骇退守' }
      }
    ]
  },
  {
    id: 'case_xiangyang_grain',
    title: '限期三十日筹措襄阳北伐军粮五千石',
    nodeId: 'xiangyang',
    deadlineDays: 30,
    summary: '襄汉北伐大军将发，转运司卡饷拖延，须在三十日内凑齐五千石军粮归衙交割。',
    paths: [
      {
        id: 'xuyi_salt_tea_trade',
        title: '赴盱眙榷场倒卖盐茶赚买军粮',
        targetNodeId: 'xuyi_market',
        skillKey: 'commerce',
        minSkill: 65,
        rewards: { grain: 5200, personalDelta: 300, merit: 240, skillGain: 6 },
        consequence: { favorDebt: '欠盱眙盐商沈万一份通关人情', politicalRipple: '商帮敬服' }
      },
      {
        id: 'transport_office_debate',
        title: '赴临安转运司舌战官僚强批漕粮',
        targetNodeId: 'linan',
        skillKey: 'rhetoric',
        minSkill: 70,
        rewards: { grain: 5000, merit: 260, skillGain: 6 },
        consequence: { favorDebt: '林素卿力保核销漕单', politicalRipple: '得罪秦党理财官僚' }
      },
      {
        id: 'yellow_river_ambush_grain',
        title: '赴黄河风陵渡伏击伪齐押粮队',
        targetNodeId: 'fengling_ferry',
        skillKey: 'martial',
        minSkill: 72,
        rewards: { grain: 5600, warhorses: 20, merit: 280, skillGain: 6 },
        consequence: { favorDebt: '与太行梁兴结下过命交情', politicalRipple: '伪齐刘豫震怒悬赏' }
      },
      {
        id: 'poetry_charity_banquet',
        title: '于襄阳望江楼开雅集填词募江南义粟',
        targetNodeId: 'xiangyang',
        skillKey: 'arts',
        minSkill: 70,
        rewards: { grain: 5100, reputation: 18, merit: 230, skillGain: 8 },
        consequence: { favorDebt: '李清照、唐琬携士林联名义捐', politicalRipple: '江南清流声望暴涨' }
      }
    ]
  },
  {
    id: 'case_xuyi_horses',
    title: '为背嵬重骑筹措三百匹战马与步人甲铁料',
    nodeId: 'ezhou',
    deadlineDays: 25,
    summary: '背嵬成军在即，南宋缺马少良铁，须寻非常之法配齐马匹重械归鄂州复命。',
    paths: [
      {
        id: 'black_pier_smuggle',
        title: '夜赴盱眙芦苇荡黑渡走私北马精铁',
        targetNodeId: 'xuyi_market',
        skillKey: 'commerce',
        minSkill: 60,
        rewards: { warhorses: 70, heavyGear: 55, merit: 250, skillGain: 5 },
        consequence: { favorDebt: '欠宋五嫂暗渡人情', politicalRipple: '留下边关稽查隐患' }
      },
      {
        id: 'taihang_raid_stud',
        title: '赴太行忠义寨合纵夜袭金军马场',
        targetNodeId: 'taihang_camp',
        skillKey: 'strategy',
        minSkill: 74,
        rewards: { warhorses: 90, heavyGear: 35, merit: 280, skillGain: 7 },
        consequence: { favorDebt: '太行义军声势大振', politicalRipple: '金国完颜宗弼记恨' }
      },
      {
        id: 'court_arsenal_requisition',
        title: '赴临安军器监上书核拨精甲铁料',
        targetNodeId: 'linan',
        skillKey: 'governance',
        minSkill: 72,
        rewards: { warhorses: 45, heavyGear: 80, merit: 240, skillGain: 6 },
        consequence: { favorDebt: '赵鼎批复特准调拨', politicalRipple: '张俊妒忌军械分流' }
      }
    ]
  },
  {
    id: 'case_court_impeachment',
    title: '化解临安御史台暗箭弹劾',
    nodeId: 'linan',
    deadlineDays: 15,
    summary: '御史万俟卨受秦党指使拟就弹劾密折，欲扣克军饷并削夺兵权。',
    paths: [
      {
        id: 'night_catch_leverage',
        title: '子夜丰乐楼撞破受贿抓实证把柄反杀',
        targetNodeId: 'linan',
        skillKey: 'rhetoric',
        minSkill: 60,
        rewards: { merit: 260, skillGain: 6 },
        consequence: { favorDebt: '严蕊屏风后暗中通风报信', politicalRipple: '万俟卨颜面扫地退撤弹章' }
      },
      {
        id: 'hawks_joint_memorial',
        title: '赴楚州联络韩世忠与清流联名抗疏',
        targetNodeId: 'chuzhou',
        skillKey: 'governance',
        minSkill: 68,
        rewards: { merit: 240, reputation: 15, skillGain: 5 },
        consequence: { favorDebt: '韩世忠当庭拍案力保', politicalRipple: '帝心略有戒备但不敢轻动' }
      },
      {
        id: 'bribe_broker_delay',
        title: '动用私囊于临安坊市打通关节暂缓风波',
        targetNodeId: 'linan',
        skillKey: 'commerce',
        minSkill: 55,
        rewards: { personalDelta: -400, merit: 140, skillGain: 4 },
        consequence: { favorDebt: '欠临安内侍一份隐秘人情', politicalRipple: '清流微词但暂保兵权' }
      }
    ]
  },
  {
    id: 'case_luoyang_refugees',
    title: '安置洛阳焦土万余流民与收编溃卒',
    nodeId: 'luoyang',
    deadlineDays: 20,
    summary: '兵燹之后的洛阳十室九空，流民聚啸待赈，稍有不慎便成巨寇。',
    paths: [
      {
        id: 'military_colony_reclaim',
        title: '于洛阳推行军屯营田授犁安民',
        targetNodeId: 'luoyang',
        skillKey: 'governance',
        minSkill: 66,
        rewards: { grain: 1800, merit: 280, skillGain: 7 },
        consequence: { favorDebt: '河洛百姓立生祠颂德', politicalRipple: '洛阳由焦土转入军管屯垦' }
      },
      {
        id: 'personal_porridge_relief',
        title: '倾私囊于洛阳设粥棚并亲诊伤卒',
        targetNodeId: 'luoyang',
        skillKey: 'craftMed',
        minSkill: 62,
        rewards: { personalDelta: -300, reputation: 22, merit: 250, skillGain: 7 },
        consequence: { favorDebt: '医者徐妙云携门徒入营效力', politicalRipple: '三千溃卒感义投奔' }
      },
      {
        id: 'dongting_borrow_grain',
        title: '驰赴岳州洞庭水寨借粮兼招抚水军',
        targetNodeId: 'yuezhou_water',
        skillKey: 'rhetoric',
        minSkill: 68,
        rewards: { grain: 2400, heavyGear: 25, merit: 270, skillGain: 6 },
        consequence: { favorDebt: '与洞庭水军结盟', politicalRipple: '荆襄水运畅通' }
      }
    ]
  },
  {
    id: 'case_huangtiandang_intel',
    title: '探明完颜宗弼江南渡江虚实',
    nodeId: 'huangtiandang',
    deadlineDays: 12,
    summary: '金军沿江雾气弥漫，真假渡口难辨，须在决战前照亮完颜宗弼主力所在。',
    paths: [
      {
        id: 'pavilion_wine_spy',
        title: '赴临安丰乐楼灌酒套话金国密使',
        targetNodeId: 'linan',
        skillKey: 'arts',
        minSkill: 64,
        rewards: { revealNodeId: 'kaifeng', merit: 230, skillGain: 6 },
        consequence: { favorDebt: '严蕊暗记金使酒后失言', politicalRipple: '提前洞悉金骑渡江点' }
      },
      {
        id: 'checkpoint_interception',
        title: '驻守黄天荡验引关城截查细作过所',
        targetNodeId: 'huangtiandang',
        skillKey: 'strategy',
        minSkill: 66,
        rewards: { revealNodeId: 'xiangzhou', merit: 250, skillGain: 6 },
        consequence: { favorDebt: '梁红玉嘉许江防严密', politicalRipple: '金军前锋渡江计破' }
      },
      {
        id: 'owned_tavern_wiretap',
        title: '赴盱眙榷场调阅暗桩月度密报',
        targetNodeId: 'xuyi_market',
        skillKey: 'commerce',
        minSkill: 58,
        rewards: { revealNodeId: 'yingchang', merit: 220, skillGain: 5 },
        consequence: { favorDebt: '自家伙计封赏有功', politicalRipple: '不露声色掌握金军粮道' }
      }
    ]
  },
  {
    id: 'case_fanlou_poetry',
    title: '汴京樊楼花魁风波与词名动京师',
    nodeId: 'kaifeng',
    deadlineDays: 18,
    summary: '权贵逼迫名伎献艺兼暗藏通金书信，一席风月夜宴暗流汹涌。',
    paths: [
      {
        id: 'compose_lyrics_win_hall',
        title: '于樊楼柳永式填词捧角折服满座权贵',
        targetNodeId: 'kaifeng',
        skillKey: 'arts',
        minSkill: 68,
        rewards: { reputation: 25, merit: 220, skillGain: 8 },
        consequence: { favorDebt: '行首花魁引为红颜知己', politicalRipple: '新词传唱两京瓦舍' }
      },
      {
        id: 'ransom_for_freedom',
        title: '出私囊替行首赎身并赠自由籍契',
        targetNodeId: 'kaifeng',
        skillKey: 'commerce',
        minSkill: 60,
        rewards: { personalDelta: -500, reputation: 28, merit: 240, skillGain: 6 },
        consequence: { favorDebt: '行首独立掌茶坊并成忠实暗线', politicalRipple: '江湖称颂仁义' }
      },
      {
        id: 'steal_secret_letter',
        title: '借雅集喧闹潜入屏风后窃取通金私信',
        targetNodeId: 'kaifeng',
        skillKey: 'martial',
        minSkill: 66,
        rewards: { merit: 250, revealNodeId: 'kaifeng', skillGain: 6 },
        consequence: { favorDebt: '获权贵暗通金国密证线索', politicalRipple: '临安主和派震动' }
      }
    ]
  }
]);

export const NIGHTLIFE_ACTIVITIES = Object.freeze([
  { id: 'fanlou_banquet', name: '花酒夜宴与点唱行首', buildingId: 'pleasure_pavilion', allowedPhases: ['dusk', 'night'], costSilver: 120 },
  { id: 'fanlou_lyrics_boost', name: '柳永式填词捧角', buildingId: 'pleasure_pavilion', allowedPhases: ['day', 'dusk', 'night'], costSilver: 60 },
  { id: 'fanlou_eavesdrop', name: '屏风后灌酒套话窃密', buildingId: 'pleasure_pavilion', allowedPhases: ['dusk', 'night'], costSilver: 160 },
  { id: 'ghost_market_deal', name: '三更鬼市觅黑货/伪证', buildingId: 'market_ward', allowedPhases: ['night'], costSilver: 200 },
  { id: 'reed_black_smuggle', name: '芦苇荡走私黑渡（十倍暴利战马精铁）', buildingId: 'reed_smuggler_pier', allowedPhases: ['dusk', 'night'], costSilver: 260 }
]);
