/**
 * SPEC-101 / SPEC-136 / SPEC-139:
 * 「两京一江汉—淮海江南」15 节点风土拓扑、2–3 字无括号地图专名、建制副题、形制动态动词、兴衰三态与荒野微建筑数据层
 * 所有坐标均锚定 assets/map/qianli_jiangshan_corridor_hd.jpg (2400x2000) 走廊专幅青绿绢本舆图
 */

export const MAP_DIMENSIONS = Object.freeze({ width: 2400, height: 2000 });

export const NODE_TYPES = Object.freeze({
  CAPITAL: 'capital',
  PREFECTURE: 'prefecture',
  BORDER_MARKET: 'border_market',
  STRONGHOLD_BANDIT: 'stronghold_bandit',
  STRATEGIC_PASS: 'strategic_pass'
});

export const PHASES_OF_DAY = Object.freeze(['dawn', 'day', 'dusk', 'night']);
export const PHASE_LABELS = Object.freeze({
  dawn: '晨曦',
  day: '午时',
  dusk: '暮色',
  night: '子夜'
});

export const PROSPERITY_STATES = Object.freeze(['scorched', 'military_colony', 'prosperous']);
export const PROSPERITY_LABELS = Object.freeze({
  scorched: '焦土废墟',
  military_colony: '军管屯垦',
  prosperous: '太平繁华'
});

export const PROSPERITY_POETIC_NOTES = Object.freeze({
  scorched: '兵燹初过，断垣尚余焦烟，流民待赈',
  military_colony: '画角连营，军屯营田与军器作院昼夜不息',
  prosperous: '市井熙攘，画舫歌楼灯火相望'
});

/**
 * 解析当前剧本下的 2–3 字无括号大地图历史专名（绝不夹带括号百科后缀）
 */
export function resolveNodeMapName(nodeDef, scenarioId = '1134_shaoxing') {
  if (!nodeDef) return '';
  return (
    nodeDef.mapNameByScenario?.[scenarioId] ||
    nodeDef.mapName ||
    nodeDef.nameByScenario?.[scenarioId] ||
    nodeDef.name ||
    ''
  );
}

/**
 * 解析当前剧本下的行政建制或地理形胜副题（仅用于检视画笺与城内副题，绝不拼入大地图题签）
 */
export function resolveNodeAdminTitle(nodeDef, scenarioId = '1134_shaoxing') {
  if (!nodeDef) return '';
  return (
    nodeDef.adminTitleByScenario?.[scenarioId] ||
    nodeDef.adminTitle ||
    nodeDef.region ||
    ''
  );
}

/**
 * 按据点地理形制与水陆属性解析地道宋代驻入主令动词与底栏页签（彻底清退 AI 缝合词「坊署」）
 */
export function resolveNodeEntryLabels(nodeDef) {
  const nt = nodeDef?.nodeType || NODE_TYPES.PREFECTURE;
  if (nt === NODE_TYPES.STRONGHOLD_BANDIT) {
    return { enterVerb: '入寨', dockLabel: '寨内' };
  }
  if (nt === NODE_TYPES.BORDER_MARKET) {
    return { enterVerb: '入市', dockLabel: '津市' };
  }
  if (nt === NODE_TYPES.STRATEGIC_PASS) {
    const isRiver = nodeDef?.isRiverCrossing !== undefined
      ? Boolean(nodeDef.isRiverCrossing)
      : /(ferry|huangtiandang|津|渡|荡|江|口)/.test(`${nodeDef?.id || ''}${nodeDef?.mapName || ''}${nodeDef?.name || ''}`);
    return isRiver
      ? { enterVerb: '登津', dockLabel: '津内' }
      : { enterVerb: '入关', dockLabel: '关内' };
  }
  return { enterVerb: '入城', dockLabel: '城内' };
}

/**
 * 解析贴合剧本时代战局与兴衰三态的宋式风物白描（消除 1126 靖康危城汴京歌舞升平穿帮）
 */
export function resolveNodePoeticNote(nodeDef, scenarioId = '1134_shaoxing', prosperityState = 'prosperous') {
  const customByScenario = nodeDef?.poeticNoteByScenario?.[scenarioId];
  if (customByScenario) {
    if (typeof customByScenario === 'string') return customByScenario;
    if (customByScenario[prosperityState]) return customByScenario[prosperityState];
  }
  return PROSPERITY_POETIC_NOTES[prosperityState] || PROSPERITY_POETIC_NOTES.prosperous;
}

export const UNIVERSAL_BASE_BUILDINGS = Object.freeze([
  { id: 'yamen', name: '治所牙帐', role: '领差、奏对、断案', openPhases: ['dawn', 'day', 'dusk'] },
  { id: 'barracks', name: '防务校场', role: '点兵、赌射夺职、整训', openPhases: ['dawn', 'day', 'dusk', 'night'] },
  { id: 'market_ward', name: '复合坊市', role: '商行交子、盐引匠作、医局', openPhases: ['dawn', 'day', 'dusk', 'night'] }
]);

export const SCORCHED_BUILDINGS = Object.freeze([
  { id: 'ruined_camp', name: '残破营垒', role: '收编溃卒、剿匪设防', openPhases: ['dawn', 'day', 'dusk', 'night'] },
  { id: 'refugee_porridge', name: '流民粥棚', role: '倾囊赈灾、聚民心', openPhases: ['dawn', 'day', 'dusk'] },
  { id: 'wounded_hospice', name: '伤兵义庄', role: '救治老兵、打听战况', openPhases: ['dawn', 'day', 'dusk', 'night'] }
]);

export const MILITARY_COLONY_EXTRAS = Object.freeze([
  { id: 'military_farm', name: '军屯营田', role: '以战养战、屯粮垦荒', openPhases: ['dawn', 'day', 'dusk'] },
  { id: 'arsenal_workshop', name: '军器作院', role: '锻造步人甲、神臂弓、拍竿重械', openPhases: ['dawn', 'day', 'dusk', 'night'] }
]);

/**
 * 五大风土文明 + 三类特化据点独占建筑槽模版（v1.0 + v1.1 扩展统一契约）
 */
export const REGIONAL_CULTURE_TEMPLATES = Object.freeze({
  jiangnan_wealth: {
    label: '江南富庶带',
    slots: [
      { id: 'pleasure_pavilion', name: '歌馆花酒楼', role: '宴饮花酒、填词捧角、屏风窃密', openPhases: ['day', 'dusk', 'night'] },
      { id: 'yijian_teahouse', name: '勾栏瓦舍茶坊', role: '粉壁题墨、夷坚志说书众创、清议打探', openPhases: ['dawn', 'day', 'dusk', 'night'] },
      { id: 'imperial_secret_office', name: '皇城司暗衙', role: '诏狱探密、弹劾奏折、暗线交易', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  southeast_maritime: {
    label: '东南海贸带',
    slots: [
      { id: 'maritime_bureau', name: '市舶番坊', role: '海贸香料、大食猛火器与番舶行情', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'yijian_teahouse', name: '瓦舍海客茶肆', role: '海外奇闻粉壁众创与水手募兵', openPhases: ['day', 'dusk', 'night'] }
    ]
  },
  chuan_shan_tea_horse: {
    label: '川陕秦岭带',
    slots: [
      { id: 'tea_horse_agency', name: '茶马互市司', role: '以川茶换吐蕃西夏战马', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'plank_granary', name: '栈道军仓', role: '蜀道转运粮秣、守关囤械', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  central_plains_jin: {
    label: '中原河朔金占带',
    slots: [
      { id: 'loyalist_cell', name: '忠义社暗桩', role: '联络太行河朔义军、刺探金伪虚实', openPhases: ['dusk', 'night'] },
      { id: 'conscript_camp', name: '签军劳役营', role: '策反汉儿签军、劫粮救民', openPhases: ['dawn', 'day', 'dusk', 'night'] },
      { id: 'pleasure_pavilion', name: '汴京樊楼', role: '宋金权贵夜宴、花酒套话与词会', openPhases: ['day', 'dusk', 'night'] }
    ]
  },
  northern_song_capital: {
    label: '北宋东京京师带',
    slots: [
      { id: 'pleasure_pavilion', name: '汴京樊楼', role: '东京七十二正店之首，贵客词宴风月', openPhases: ['day', 'dusk', 'night'] },
      { id: 'capital_granary', name: '城南官仓', role: '东京留守司军粮官仓重地', openPhases: ['dawn', 'day', 'dusk', 'night'] },
      { id: 'yijian_teahouse', name: '勾栏瓦舍茶坊', role: '粉壁题墨、夷坚志说书与市井风声', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  tangyin_hometown: {
    label: '河北西路汤阴故里',
    slots: [
      { id: 'tangyin_smithy', name: '打铁兵器作', role: '锻铁打刃、淬炼随身枪锋与护甲', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'tangyin_clinic', name: '杏林药铺', role: '炮制草药、习医购药与跌打调理', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'tangyin_tavern', name: '村口老酒肆', role: '温酒结交、打听河朔军情与夜灯小酌', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  northern_jurchen: {
    label: '女真北方带',
    slots: [
      { id: 'meng_an_hunting', name: '猛安谋克射猎场', role: '校射骑阵、结交北将', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'nabo_wine_tent', name: '北国捺钵胡酒帐', role: '炙肉胡酒、议和密谈', openPhases: ['dusk', 'night'] }
    ]
  },
  western_xia_silk: {
    label: '西夏河西带',
    slots: [
      { id: 'translation_temple', name: '译经大寺', role: '典籍秘传、西夏朝堂脉络', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'camel_caravan', name: '丝路驼驿', role: '铁鹞精钢与河西良马交易', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  border_market: {
    label: '宋金榷场商埠',
    slots: [
      { id: 'official_brokerage', name: '官办牙行', role: '盐茶马匹公贸、行情交割', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'reed_smuggler_pier', name: '芦苇荡走私黑渡', role: '子夜十倍暴利走私精铁战马、偷渡钦犯', openPhases: ['dusk', 'night'] }
    ]
  },
  stronghold_bandit: {
    label: '江湖忠义山寨',
    slots: [
      { id: 'oath_hall', name: '聚义分金堂', role: '结义分金、聚兵举义、共议劫粮', openPhases: ['dawn', 'day', 'dusk', 'night'] },
      { id: 'water_dungeon', name: '水牢肉票营', role: '押解权贵金将、勒索军饷或策反', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  },
  strategic_pass: {
    label: '天下雄关津渡',
    slots: [
      { id: 'pass_checkpoint', name: '验引关城', role: '盘查细作、伪造过所文牒潜入敌境', openPhases: ['dawn', 'day', 'dusk', 'night'] }
    ]
  }
});

/**
 * 15 个「两京一江汉—淮海江南」黄金走廊异质据点
 * 坐标舒展锚定 2400×2000 走廊专幅青绿绢本舆图（横向跨度 1440px，纵向跨度 1210px，最小相邻间距 >= 220px）
 */
export const CORRIDOR_15_NODES = Object.freeze([
  {
    id: 'linan',
    mapName: '临安',
    mapNameByScenario: {
      '1126_jingkang': '杭州',
      '1134_shaoxing': '临安'
    },
    name: '临安',
    nameByScenario: {
      '1126_jingkang': '杭州',
      '1134_shaoxing': '临安'
    },
    adminTitle: '行在临安府',
    adminTitleByScenario: {
      '1126_jingkang': '两浙西路余杭',
      '1134_shaoxing': '行在临安府'
    },
    region: '江淮临安轴',
    nodeType: 'capital',
    culture: 'jiangnan_wealth',
    maxBuildings: 6,
    x: 2045,
    y: 1565,
    pavilionName: '丰乐楼',
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 14000, governorId: 'zhao_gou' },
      '1134_shaoxing': { faction: 'song_court', prosperity: 'prosperous', troops: 28000, governorId: 'qin_hui' }
    }
  },
  {
    id: 'kaifeng',
    mapName: '汴京',
    name: '汴京',
    adminTitle: '东京开封府',
    region: '中原两京轴',
    nodeType: 'capital',
    culture: 'central_plains_jin',
    cultureByScenario: {
      '1126_jingkang': 'northern_song_capital',
      '1134_shaoxing': 'central_plains_jin'
    },
    maxBuildings: 6,
    x: 1145,
    y: 875,
    pavilionName: '樊楼',
    poeticNoteByScenario: {
      '1126_jingkang': {
        prosperous: '河朔烽警逼近京畿，城头旌旗戒严，留守司昼夜募义兵，内城樊楼灯火犹映危城'
      }
    },
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 32000, governorId: 'zong_ze' },
      '1134_shaoxing': { faction: 'wei_qi', prosperity: 'military_colony', troops: 26000, governorId: 'liu_yu' }
    }
  },
  {
    id: 'xiangzhou',
    mapName: '汤阴',
    name: '汤阴',
    adminTitle: '河北西路相州',
    adminTitleByScenario: {
      '1126_jingkang': '河北西路相州',
      '1134_shaoxing': '金占相州汤阴'
    },
    region: '中原两京轴',
    nodeType: 'prefecture',
    culture: 'tangyin_hometown',
    cultureByScenario: {
      '1126_jingkang': 'tangyin_hometown',
      '1134_shaoxing': 'central_plains_jin'
    },
    maxBuildings: 6,
    x: 1060,
    y: 565,
    poeticNoteByScenario: {
      '1126_jingkang': '汤阴霜晨炊烟袅袅，铁匠药铺与周同草堂犹存故里烟火，北望漳河烽警日紧'
    },
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'military_colony', troops: 6500, governorId: 'wang_yan' },
      '1134_shaoxing': { faction: 'jin_yanjing', prosperity: 'military_colony', troops: 12000, governorId: 'wanyan_zongbi' }
    }
  },
  {
    id: 'taihang_camp',
    mapName: '太行寨',
    name: '太行寨',
    adminTitle: '太行八陉忠义寨',
    region: '中原两京轴',
    nodeType: 'stronghold_bandit',
    culture: 'stronghold_bandit',
    maxBuildings: 3,
    x: 710,
    y: 492,
    initialByScenario: {
      '1126_jingkang': { faction: 'loyalist_band', prosperity: 'military_colony', troops: 5500, governorId: 'liang_xing' },
      '1134_shaoxing': { faction: 'loyalist_band', prosperity: 'military_colony', troops: 8000, governorId: 'liang_xing' }
    }
  },
  {
    id: 'fengling_ferry',
    mapName: '风陵渡',
    name: '风陵渡',
    adminTitle: '黄河天险津渡',
    isRiverCrossing: true,
    region: '中原两京轴',
    nodeType: 'strategic_pass',
    culture: 'strategic_pass',
    maxBuildings: 3,
    x: 345,
    y: 885,
    initialByScenario: {
      '1126_jingkang': { faction: 'jin_yanjing', prosperity: 'military_colony', troops: 14500, governorId: 'wanyan_loushi' },
      '1134_shaoxing': { faction: 'jin_yanjing', prosperity: 'military_colony', troops: 11000, governorId: 'wanyan_loushi' }
    }
  },
  {
    id: 'luoyang',
    mapName: '洛阳',
    name: '洛阳',
    adminTitle: '西京河南府',
    region: '中原两京轴',
    nodeType: 'prefecture',
    culture: 'central_plains_jin',
    maxBuildings: 4,
    x: 740,
    y: 895,
    initialByScenario: {
      '1126_jingkang': { faction: 'jin_yanjing', prosperity: 'scorched', troops: 16000, governorId: 'wanyan_zongbi' },
      '1134_shaoxing': { faction: 'wei_qi', prosperity: 'scorched', troops: 8500, governorId: 'li_cheng' }
    }
  },
  {
    id: 'yingchang',
    mapName: '颍昌',
    name: '颍昌',
    adminTitle: '京西北路朱仙重镇',
    region: '中原两京轴',
    nodeType: 'prefecture',
    culture: 'central_plains_jin',
    maxBuildings: 4,
    x: 1115,
    y: 1105,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 8000, governorId: 'zhang_suo' },
      '1134_shaoxing': { faction: 'wei_qi', prosperity: 'military_colony', troops: 14000, governorId: 'han_chang' }
    }
  },
  {
    id: 'xiangyang',
    mapName: '襄阳',
    name: '襄阳',
    adminTitle: '京西南路襄阳府',
    region: '江汉北伐轴',
    nodeType: 'prefecture',
    culture: 'jiangnan_wealth',
    maxBuildings: 5,
    x: 710,
    y: 1395,
    pavilionName: '汉水望江楼',
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 11000, governorId: 'li_gang' },
      '1134_shaoxing': { faction: 'wei_qi', prosperity: 'scorched', troops: 15000, governorId: 'li_cheng' }
    }
  },
  {
    id: 'dengzhou_market',
    mapName: '邓州',
    name: '邓州',
    adminTitle: '南阳邓州榷场',
    adminTitleByScenario: {
      '1126_jingkang': '京西南路邓州商津',
      '1134_shaoxing': '南阳邓州榷场'
    },
    region: '江汉北伐轴',
    nodeType: 'border_market',
    culture: 'border_market',
    maxBuildings: 4,
    x: 765,
    y: 1155,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 6000, governorId: 'fan_zhi' },
      '1134_shaoxing': { faction: 'wei_qi', prosperity: 'military_colony', troops: 9000, governorId: 'liu_lin' }
    }
  },
  {
    id: 'ezhou',
    mapName: '鄂州',
    name: '鄂州',
    adminTitle: '荆湖北路武昌军',
    adminTitleByScenario: {
      '1126_jingkang': '荆湖北路鄂州江夏',
      '1134_shaoxing': '鄂州岳家军行辕'
    },
    region: '江汉北伐轴',
    nodeType: 'prefecture',
    culture: 'jiangnan_wealth',
    maxBuildings: 5,
    x: 1285,
    y: 1538,
    pavilionName: '黄鹤酒楼',
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 10000, governorId: 'zhao_ding' },
      '1134_shaoxing': { faction: 'song_yue', prosperity: 'military_colony', troops: 34000, governorId: 'yue_fei' }
    }
  },
  {
    id: 'jiangling',
    mapName: '江陵',
    name: '江陵',
    adminTitle: '荆南江陵府',
    region: '江汉北伐轴',
    nodeType: 'prefecture',
    culture: 'jiangnan_wealth',
    maxBuildings: 4,
    x: 640,
    y: 1655,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 8500, governorId: 'hu_anguo' },
      '1134_shaoxing': { faction: 'song_yue', prosperity: 'military_colony', troops: 12500, governorId: 'wang_gui' }
    }
  },
  {
    id: 'yuezhou_water',
    mapName: '岳州',
    name: '岳州',
    adminTitle: '八百里洞庭水寨',
    region: '江汉北伐轴',
    nodeType: 'stronghold_bandit',
    culture: 'stronghold_bandit',
    maxBuildings: 3,
    x: 865,
    y: 1692,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 6000, governorId: 'yang_yao' },
      '1134_shaoxing': { faction: 'dongting_rebels', prosperity: 'military_colony', troops: 16000, governorId: 'yang_yao' }
    }
  },
  {
    id: 'xuyi_market',
    mapName: '盱眙',
    mapNameByScenario: {
      '1126_jingkang': '盱眙津',
      '1134_shaoxing': '盱眙'
    },
    name: '盱眙',
    nameByScenario: {
      '1126_jingkang': '盱眙津',
      '1134_shaoxing': '盱眙'
    },
    adminTitle: '淮南盱眙榷场',
    adminTitleByScenario: {
      '1126_jingkang': '淮南东路泗州水津',
      '1134_shaoxing': '淮南盱眙榷场'
    },
    region: '江淮临安轴',
    nodeType: 'border_market',
    culture: 'border_market',
    maxBuildings: 5,
    x: 1665,
    y: 1215,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 5500, governorId: 'song_wusao' },
      '1134_shaoxing': { faction: 'song_han', prosperity: 'prosperous', troops: 9500, governorId: 'shen_wan' }
    }
  },
  {
    id: 'chuzhou',
    mapName: '楚州',
    name: '楚州',
    adminTitle: '淮南东路山阳重镇',
    region: '江淮临安轴',
    nodeType: 'prefecture',
    culture: 'jiangnan_wealth',
    maxBuildings: 4,
    x: 1775,
    y: 1015,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'prosperous', troops: 9000, governorId: 'han_shizhong' },
      '1134_shaoxing': { faction: 'song_han', prosperity: 'military_colony', troops: 24000, governorId: 'han_shizhong' }
    }
  },
  {
    id: 'huangtiandang',
    mapName: '黄天荡',
    mapNameByScenario: {
      '1126_jingkang': '京口',
      '1134_shaoxing': '黄天荡'
    },
    name: '黄天荡',
    nameByScenario: {
      '1126_jingkang': '京口',
      '1134_shaoxing': '黄天荡'
    },
    adminTitle: '镇江黄天荡江防',
    adminTitleByScenario: {
      '1126_jingkang': '润州京口江津',
      '1134_shaoxing': '镇江黄天荡江防'
    },
    isRiverCrossing: true,
    region: '江淮临安轴',
    nodeType: 'strategic_pass',
    culture: 'strategic_pass',
    maxBuildings: 3,
    x: 1915,
    y: 1305,
    initialByScenario: {
      '1126_jingkang': { faction: 'song_court', prosperity: 'military_colony', troops: 7500, governorId: 'liang_hongyu' },
      '1134_shaoxing': { faction: 'song_han', prosperity: 'military_colony', troops: 13000, governorId: 'liang_hongyu' }
    }
  }
]);

export const NODE_MAP = Object.freeze(Object.fromEntries(CORRIDOR_15_NODES.map((n) => [n.id, n])));

/**
 * 15 节点无向加权路网（单连通、真实河山行脚天数 + 贴合太行山陉/黄河渡口/淮泗大江的水墨山水曲径控制偏置）
 */
export const CORRIDOR_EDGES = Object.freeze([
  { from: 'xiangzhou', to: 'taihang_camp', days: 2, terrain: 'mountain', weatherRisk: 0.35, curveOffset: { dx: 18, dy: -48 }, waypoints: [[965, 502], [825, 462]] },
  { from: 'xiangzhou', to: 'kaifeng', days: 3, terrain: 'plain', weatherRisk: 0.2, curveOffset: { dx: 46, dy: -10 }, waypoints: [[1125, 705]] },
  { from: 'taihang_camp', to: 'fengling_ferry', days: 2, terrain: 'mountain', weatherRisk: 0.36, curveOffset: { dx: -44, dy: -36 }, waypoints: [[565, 595], [445, 735]] },
  { from: 'taihang_camp', to: 'luoyang', days: 3, terrain: 'mountain', weatherRisk: 0.38, curveOffset: { dx: -32, dy: -12 }, waypoints: [[702, 625], [718, 780]] },
  { from: 'fengling_ferry', to: 'luoyang', days: 3, terrain: 'river', weatherRisk: 0.32, curveOffset: { dx: 12, dy: -28 }, waypoints: [[475, 878], [610, 868]] },
  { from: 'luoyang', to: 'kaifeng', days: 3, terrain: 'plain', weatherRisk: 0.2, curveOffset: { dx: 10, dy: -26 }, waypoints: [[935, 862]] },
  { from: 'luoyang', to: 'dengzhou_market', days: 4, terrain: 'mountain', weatherRisk: 0.3, curveOffset: { dx: 52, dy: 12 }, waypoints: [[835, 985], [825, 1075]] },
  { from: 'kaifeng', to: 'yingchang', days: 2, terrain: 'plain', weatherRisk: 0.18, curveOffset: { dx: 36, dy: 10 }, waypoints: [[1155, 990]] },
  { from: 'yingchang', to: 'dengzhou_market', days: 3, terrain: 'plain', weatherRisk: 0.22, curveOffset: { dx: 18, dy: 42 }, waypoints: [[955, 1155]] },
  { from: 'yingchang', to: 'xuyi_market', days: 5, terrain: 'plain', weatherRisk: 0.24, curveOffset: { dx: 38, dy: -46 }, waypoints: [[1365, 1135], [1520, 1185]] },
  { from: 'dengzhou_market', to: 'xiangyang', days: 2, terrain: 'plain', weatherRisk: 0.2, curveOffset: { dx: -34, dy: 10 }, waypoints: [[715, 1275]] },
  { from: 'xiangyang', to: 'jiangling', days: 3, terrain: 'river', weatherRisk: 0.25, curveOffset: { dx: -36, dy: -10 }, waypoints: [[652, 1525]] },
  { from: 'xiangyang', to: 'ezhou', days: 4, terrain: 'river', weatherRisk: 0.26, curveOffset: { dx: -24, dy: 46 }, waypoints: [[835, 1495], [1035, 1515], [1170, 1542]] },
  { from: 'jiangling', to: 'yuezhou_water', days: 2, terrain: 'marsh', weatherRisk: 0.32, curveOffset: { dx: -22, dy: 38 }, waypoints: [[738, 1718]] },
  { from: 'yuezhou_water', to: 'ezhou', days: 2, terrain: 'river', weatherRisk: 0.28, curveOffset: { dx: 28, dy: -36 }, waypoints: [[1035, 1630], [1168, 1585]] },
  { from: 'ezhou', to: 'huangtiandang', days: 5, terrain: 'river', weatherRisk: 0.25, curveOffset: { dx: 32, dy: -48 }, waypoints: [[1465, 1495], [1635, 1395], [1775, 1310]] },
  { from: 'ezhou', to: 'xuyi_market', days: 5, terrain: 'plain', weatherRisk: 0.22, curveOffset: { dx: -44, dy: -38 }, waypoints: [[1445, 1425], [1545, 1305]] },
  { from: 'xuyi_market', to: 'chuzhou', days: 2, terrain: 'marsh', weatherRisk: 0.26, curveOffset: { dx: -28, dy: -26 }, waypoints: [[1725, 1115]] },
  { from: 'xuyi_market', to: 'huangtiandang', days: 2, terrain: 'river', weatherRisk: 0.24, curveOffset: { dx: 18, dy: -28 }, waypoints: [[1805, 1242]] },
  { from: 'chuzhou', to: 'huangtiandang', days: 2, terrain: 'river', weatherRisk: 0.22, curveOffset: { dx: 28, dy: -16 }, waypoints: [[1838, 1158]] },
  { from: 'huangtiandang', to: 'linan', days: 3, terrain: 'river', weatherRisk: 0.18, curveOffset: { dx: 58, dy: -24 }, waypoints: [[2048, 1380], [2078, 1475]] }
]);

/**
 * 路途 5 类荒野单栋微建筑
 */
export const WILDERNESS_MICRO_SITES = Object.freeze([
  {
    id: 'snowy_posthouse',
    name: '风雪野驿',
    triggers: ['blizzard', 'night_camp'],
    atmosphere: '风雪拍窗，炭盆微红，几名卸甲骑士正温酒低语。',
    encounters: ['微服名将火塘问策', '截获急递铺军报残页']
  },
  {
    id: 'ruined_temple',
    name: '荒山古刹',
    triggers: ['rainstorm', 'night_camp', 'exhausted'],
    atmosphere: '残佛断香，檐雨如注，柴堆旁藏着逃难军器神匠。',
    encounters: ['护送逃难神匠得重械图谱', '古碑题诗顿悟心境']
  },
  {
    id: 'yellow_river_tavern',
    name: '黄河野渡酒旗',
    triggers: ['quest_track', 'river'],
    atmosphere: '大河冰凌撞岸，芦棚酒旗猎猎，伪齐押粮校尉正在吃酒。',
    encounters: ['探知伪齐粮队渡河时刻', '收买船老大偷渡北岸']
  },
  {
    id: 'village_school',
    name: '乡间村塾',
    triggers: ['quest_track', 'rainstorm'],
    atmosphere: '青瓦竹篱书声琅琅，致仕老儒隐居于此。',
    encounters: ['拜谒隐世大儒论政事', '代抄乡约募得义勇']
  },
  {
    id: 'crossroad_inn',
    name: '十字坡黑店',
    triggers: ['night_camp', 'exhausted', 'quest_track'],
    atmosphere: '孤灯映门，酒坛沉香暗藏蒙汗药，梁上隐有刀光。',
    encounters: ['识破蒙汗药反擒山贼得密信', '以豪侠气度收服江湖好汉']
  }
]);

/**
 * 解析某聚落在指定兴衰三态与时辰下的真实可用建筑（硬不变量：3 <= count <= 6）
 */
export function resolveNodeBuildings(nodeId, prosperityState, phaseOfDay = 'day', scenarioId = null) {
  const node = NODE_MAP[nodeId];
  if (!node) throw new Error(`未知聚落节点: ${nodeId}`);
  if (!PROSPERITY_STATES.includes(prosperityState)) {
    throw new Error(`非法聚落兴衰三态: ${prosperityState}`);
  }
  if (!PHASES_OF_DAY.includes(phaseOfDay)) {
    throw new Error(`非法时辰: ${phaseOfDay}`);
  }
  const activeCulture = (scenarioId && node.cultureByScenario?.[scenarioId]) || node.culture;

  // 焦土废墟态：歌馆钱庄尽毁，强制仅存灾后 3 栋
  if (prosperityState === 'scorched') {
    return SCORCHED_BUILDINGS.map((b) => ({
      ...b,
      isOpenNow: b.openPhases.includes(phaseOfDay),
      stateTag: 'scorched'
    }));
  }

  const cap = Math.min(6, Math.max(3, node.maxBuildings || 4));
  let pool = [];

  if (node.nodeType === 'stronghold_bandit') {
    const banditSlots = REGIONAL_CULTURE_TEMPLATES.stronghold_bandit.slots;
    pool = [
      banditSlots[0],
      UNIVERSAL_BASE_BUILDINGS[1],
      banditSlots[1]
    ];
  } else if (node.nodeType === 'strategic_pass') {
    const passSlots = REGIONAL_CULTURE_TEMPLATES.strategic_pass.slots;
    pool = [
      passSlots[0],
      UNIVERSAL_BASE_BUILDINGS[1],
      UNIVERSAL_BASE_BUILDINGS[2]
    ];
  } else if (activeCulture === 'tangyin_hometown') {
    const hometownSlots = REGIONAL_CULTURE_TEMPLATES.tangyin_hometown?.slots || [];
    pool = [
      { id: 'yamen', name: '永和私塾 · 戍楼', role: '读《左氏春秋》、戍楼巡哨与相州军务', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'barracks', name: '周同草堂', role: '寒梅演武、同门喂招与相州校场切磋', openPhases: ['dawn', 'day', 'dusk'] },
      { id: 'market_ward', name: '汤阴米行', role: '粮行盘账、茶酒百货与乡市货殖', openPhases: ['dawn', 'day', 'dusk'] },
      ...hometownSlots
    ];
  } else {
    pool = [...UNIVERSAL_BASE_BUILDINGS];
    if (prosperityState === 'military_colony') {
      pool.push(...MILITARY_COLONY_EXTRAS);
      const cultureTpl = REGIONAL_CULTURE_TEMPLATES[activeCulture];
      if (cultureTpl?.slots?.length) {
        pool.push(cultureTpl.slots[0]);
      }
    } else {
      // prosperous 太平繁华态：通用 3 底座 + 风土独占槽
      const cultureTpl = REGIONAL_CULTURE_TEMPLATES[activeCulture];
      if (cultureTpl?.slots?.length) {
        pool.push(...cultureTpl.slots);
      }
      if (node.nodeType === 'border_market') {
        pool.push({
          id: 'yijian_teahouse',
          name: '榷场客栈茶坊',
          role: '南来北往客商奇闻与粉壁众创',
          openPhases: ['dawn', 'day', 'dusk', 'night']
        });
      }
    }
  }

  // 去重并按单聚落上限截断（硬不变量 3..6）
  const deduped = [];
  const seen = new Set();
  for (const b of pool) {
    if (seen.has(b.id)) continue;
    seen.add(b.id);
    const customName = b.id === 'pleasure_pavilion' && node.pavilionName ? node.pavilionName : b.name;
    deduped.push({
      ...b,
      name: customName,
      isOpenNow: b.openPhases.includes(phaseOfDay),
      stateTag: prosperityState
    });
    if (deduped.length >= cap) break;
  }
  return deduped;
}
