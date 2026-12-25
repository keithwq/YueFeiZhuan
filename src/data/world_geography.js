/**
 * 《岳飞传：千里江山 × 三国志14》2400×2000 世界坐标系地理数据与 254 座史实城池
 * 与 assets/map/san11_shanhe_relief_hd.jpg 零像素误差对齐
 */

export const MAP_WORLD_W = 2400;
export const MAP_WORLD_H = 2000;
export const PROJ_PAD = 80;

export const FACTIONS = {
  song_court: {
    id: 'song_court',
    name: '南宋朝廷',
    shortName: '宋廷',
    side: 'song',
    color: '#c83c32',
    accent: '#ffd87a',
    bg: 'rgba(180, 44, 34, 0.85)',
    ruler: '赵构'
  },
  song_yue: {
    id: 'song_yue',
    name: '岳家军',
    shortName: '岳',
    side: 'song',
    color: '#b82420',
    accent: '#ffe078',
    bg: 'rgba(168, 32, 24, 0.92)',
    ruler: '岳飞'
  },
  song_han: {
    id: 'song_han',
    name: '韩家军',
    shortName: '韩',
    side: 'song',
    color: '#d45a28',
    accent: '#ffe59c',
    bg: 'rgba(196, 78, 32, 0.90)',
    ruler: '韩世忠'
  },
  song_wu: {
    id: 'song_wu',
    name: '川陕吴军',
    shortName: '吴',
    side: 'song',
    color: '#2e8878',
    accent: '#d8fff0',
    bg: 'rgba(42, 124, 108, 0.90)',
    ruler: '吴玠'
  },
  song_zhang: {
    id: 'song_zhang',
    name: '江东张军',
    shortName: '张',
    side: 'song',
    color: '#a84c3c',
    accent: '#f6d8b4',
    bg: 'rgba(156, 66, 52, 0.88)',
    ruler: '张俊'
  },
  wei_qi: {
    id: 'wei_qi',
    name: '伪齐政权',
    shortName: '齐',
    side: 'enemy',
    color: '#6b7236',
    accent: '#e2e69c',
    bg: 'rgba(92, 98, 44, 0.88)',
    ruler: '刘豫'
  },
  jin_yanjing: {
    id: 'jin_yanjing',
    name: '金国燕京路',
    shortName: '金',
    side: 'enemy',
    color: '#226ea8',
    accent: '#a8deff',
    bg: 'rgba(28, 92, 148, 0.92)',
    ruler: '完颜宗弼'
  },
  jin_shangjing: {
    id: 'jin_shangjing',
    name: '金国上京中枢',
    shortName: '金',
    side: 'enemy',
    color: '#1b4f82',
    accent: '#90ccf6',
    bg: 'rgba(22, 66, 112, 0.92)',
    ruler: '完颜晟'
  },
  western_xia: {
    id: 'western_xia',
    name: '西夏王国',
    shortName: '夏',
    side: 'neutral',
    color: '#7a4b94',
    accent: '#e4c2ff',
    bg: 'rgba(104, 62, 128, 0.88)',
    ruler: '李乾顺'
  },
  frontier_dali_steppe: {
    id: 'frontier_dali_steppe',
    name: '大理与塞北诸部',
    shortName: '边',
    side: 'neutral',
    color: '#52786a',
    accent: '#c4e8da',
    bg: 'rgba(68, 98, 86, 0.86)',
    ruler: '段和誉'
  }
};

export const RAW_CITIES_DATA = [[1601,1241,3,"song_court","临安府"],[1627,1177,2,"song_court","平江府"],[1561,1124,2,"song_han","镇江府"],[1590,1147,1,"song_court","常州"],[1597,1203,1,"song_court","湖州"],[1634,1211,1,"song_court","秀州"],[1563,1284,1,"song_court","严州"],[1624,1256,2,"song_court","绍兴府"],[1679,1264,2,"song_court","明州"],[1630,1377,1,"song_court","温州"],[1655,1326,1,"song_court","台州"],[1572,1312,1,"song_court","婺州"],[1529,1319,1,"song_court","衢州"],[1588,1350,1,"song_court","处州"],[1524,1133,3,"song_zhang","建康府"],[1508,1162,1,"song_zhang","太平州"],[1451,1217,1,"song_zhang","池州"],[1522,1199,1,"song_court","宣州"],[1504,1264,1,"song_court","徽州"],[1406,1317,2,"song_court","饶州"],[1478,1350,1,"song_court","信州"],[1560,1203,1,"song_court","广德军"],[1362,1336,2,"song_court","洪州"],[1367,1274,2,"song_yue","江州"],[1311,1431,1,"song_court","吉州"],[1388,1380,1,"song_court","抚州"],[1278,1389,1,"song_court","袁州"],[1308,1507,2,"song_court","赣州"],[1403,1404,1,"song_court","建昌军"],[1276,1534,1,"song_court","南安军"],[1559,1112,2,"song_han","扬州"],[1544,1045,2,"song_han","楚州"],[1545,981,1,"song_han","海州"],[1588,1108,1,"song_han","泰州"],[1642,1137,1,"song_han","通州（静海）"],[1561,1089,1,"song_han","高邮军"],[1506,1075,1,"song_han","泗州"],[1546,1119,1,"song_han","真州"],[1440,1144,2,"song_zhang","庐州"],[1412,1101,2,"song_zhang","寿州"],[1427,1224,1,"song_zhang","舒州"],[1336,1243,1,"song_yue","蕲州"],[1305,1229,1,"song_yue","黄州"],[1315,1128,1,"song_yue","光州"],[1500,1153,1,"song_zhang","和州"],[1455,1082,1,"song_zhang","濠州"],[1155,1235,2,"song_yue","江陵府"],[1273,1224,3,"song_yue","鄂州"],[1239,1180,1,"song_yue","德安府"],[1206,1294,1,"song_yue","岳州"],[1127,1314,1,"song_court","鼎州"],[1130,1279,1,"song_court","澧州"],[1104,1214,1,"song_yue","峡州"],[1086,1197,1,"song_wu","归州"],[1210,1217,1,"song_yue","复州（竟陵）"],[1199,1366,2,"song_court","潭州"],[1178,1444,1,"song_court","衡州"],[1122,1472,1,"song_court","永州"],[1202,1511,1,"song_court","郴州"],[1114,1423,1,"song_court","邵州"],[1122,1526,1,"song_court","道州"],[1092,1502,1,"song_court","全州"],[1553,1493,2,"song_court","福州"],[1498,1435,2,"song_court","建州"],[1513,1563,3,"song_court","泉州"],[1460,1588,1,"song_court","漳州"],[1388,1508,1,"song_court","汀州"],[1490,1459,1,"song_court","南剑州"],[1537,1532,1,"song_court","兴化军"],[1451,1417,1,"song_court","邵武军"],[1152,1135,3,"wei_qi","襄阳府"],[1149,1094,2,"wei_qi","邓州"],[1190,1095,1,"wei_qi","唐州"],[1221,1154,1,"wei_qi","随州"],[1176,1186,1,"wei_qi","郢州"],[1117,1103,1,"song_yue","均州"],[1073,1133,1,"song_wu","房州"],[699,1216,3,"song_wu","成都府"],[688,1252,1,"song_wu","眉州"],[678,1218,1,"song_wu","蜀州"],[737,1168,1,"song_wu","绵州"],[683,1284,1,"song_wu","嘉州"],[640,1258,1,"song_wu","雅州"],[621,1294,1,"song_wu","黎州"],[757,1190,2,"song_wu","潼川府"],[785,1224,1,"song_wu","遂宁府"],[777,1325,2,"song_wu","泸州"],[732,1332,1,"song_wu","叙州"],[824,1258,1,"song_wu","合州"],[814,1206,1,"song_wu","果州"],[866,1071,3,"song_wu","兴元府"],[799,1110,2,"song_wu","利州"],[806,1162,1,"song_wu","阆州"],[781,1135,1,"song_wu","剑州"],[816,1056,2,"song_wu","兴州"],[978,1095,1,"song_wu","金州"],[748,1052,1,"song_wu","阶州"],[793,1031,1,"song_wu","成州"],[769,1014,1,"song_wu","岷州（西和）"],[837,1021,1,"song_wu","凤州"],[1005,1195,2,"song_wu","夔州"],[839,1283,2,"song_wu","恭州（重庆）"],[886,1274,1,"song_wu","涪州"],[941,1208,1,"song_wu","万州"],[930,1299,1,"song_wu","黔州"],[1003,1239,1,"song_wu","施州"],[1215,1671,3,"song_court","广州"],[1233,1569,2,"song_court","韶州"],[1279,1672,1,"song_court","惠州"],[1403,1639,1,"song_court","潮州"],[1170,1676,1,"song_court","肇庆府"],[1222,1608,1,"song_court","英德府"],[1273,1551,1,"song_court","南雄州"],[1048,1542,2,"song_court","静江府"],[938,1690,2,"song_court","邕州"],[955,1741,1,"song_court","钦州"],[983,1759,1,"song_court","廉州"],[1063,1687,1,"song_court","容州"],[1103,1650,1,"song_court","梧州"],[956,1589,1,"song_court","宜州"],[1052,1860,1,"song_court","琼州"],[1276,967,3,"wei_qi","开封府"],[1169,978,3,"wei_qi","河南府（洛阳）"],[1348,989,2,"wei_qi","归德府"],[1248,1013,2,"wei_qi","颍昌府"],[1236,969,1,"wei_qi","郑州"],[1292,1031,1,"wei_qi","陈州"],[1276,1077,2,"wei_qi","蔡州"],[1356,1023,1,"wei_qi","亳州"],[1357,1081,1,"wei_qi","颍州"],[1423,1037,1,"wei_qi","宿州"],[1191,1005,1,"wei_qi","汝州"],[1094,972,1,"wei_qi","陕州"],[1507,852,2,"wei_qi","益都府（青州）"],[1424,854,2,"wei_qi","济南府"],[1589,823,1,"wei_qi","莱州"],[1634,785,2,"wei_qi","登州"],[1558,895,1,"wei_qi","密州"],[1542,852,1,"wei_qi","潍州"],[1481,811,1,"wei_qi","滨州"],[1394,900,2,"wei_qi","东平府"],[1414,922,2,"wei_qi","兖州"],[1434,999,2,"wei_qi","徐州"],[1401,930,1,"wei_qi","济州"],[1500,951,1,"wei_qi","沂州"],[1339,940,1,"wei_qi","曹州"],[1372,967,1,"wei_qi","单州"],[1320,878,3,"wei_qi","大名府"],[1313,909,2,"wei_qi","开州（澶州）"],[1384,825,1,"wei_qi","恩州"],[1373,747,2,"jin_yanjing","河间府"],[1416,755,2,"jin_shangjing","沧州"],[1343,800,1,"jin_yanjing","冀州"],[1343,773,1,"jin_yanjing","深州"],[1413,739,1,"jin_yanjing","清州"],[1288,765,3,"jin_yanjing","真定府"],[1312,743,2,"jin_yanjing","中山府"],[1284,830,1,"jin_yanjing","邢州"],[1296,852,1,"jin_yanjing","洺州"],[1277,873,1,"jin_yanjing","磁州"],[1276,888,2,"jin_yanjing","相州"],[1259,929,1,"jin_yanjing","卫州"],[1197,949,2,"jin_yanjing","怀州"],[1285,920,1,"jin_yanjing","滑州"],[1175,782,3,"jin_yanjing","太原府"],[1198,709,2,"jin_yanjing","代州"],[1185,748,1,"jin_yanjing","忻州"],[1132,818,1,"jin_yanjing","汾州"],[1096,803,1,"jin_yanjing","石州"],[1126,757,1,"jin_yanjing","岚州"],[1117,889,2,"jin_yanjing","平阳府"],[1046,962,2,"jin_yanjing","河中府"],[1082,960,1,"jin_yanjing","解州"],[1100,918,1,"jin_yanjing","绛州"],[1192,925,1,"jin_yanjing","泽州"],[1206,883,2,"jin_yanjing","潞州"],[973,999,3,"jin_yanjing","京兆府（长安）"],[1021,967,1,"jin_yanjing","同州"],[1019,984,1,"jin_yanjing","华州"],[975,960,1,"jin_yanjing","耀州"],[933,983,1,"jin_yanjing","乾州"],[1029,1023,1,"jin_yanjing","商州"],[886,984,2,"jin_yanjing","凤翔府"],[845,922,2,"jin_yanjing","平凉府"],[792,980,2,"jin_yanjing","秦州"],[856,961,1,"jin_yanjing","陇州"],[794,941,1,"jin_yanjing","德顺州"],[1003,859,2,"jin_yanjing","延安府"],[997,895,1,"jin_yanjing","鄜州"],[983,920,1,"jin_yanjing","坊州"],[1047,804,1,"jin_yanjing","绥德州"],[913,894,2,"jin_yanjing","庆阳府"],[824,894,1,"jin_yanjing","原州（固原）"],[881,935,1,"jin_yanjing","泾州"],[881,860,1,"jin_yanjing","环州"],[924,952,1,"jin_yanjing","邠州"],[688,932,2,"jin_yanjing","临洮府（熙州）"],[731,955,1,"jin_yanjing","巩州"],[652,919,1,"jin_yanjing","河州"],[686,891,2,"jin_yanjing","兰州"],[734,861,1,"jin_yanjing","会州"],[1388,659,3,"jin_yanjing","燕京（析津府）"],[1366,684,2,"jin_yanjing","涿州"],[1339,692,1,"jin_yanjing","易州"],[1446,650,1,"jin_yanjing","蓟州"],[1405,659,1,"jin_yanjing","通州（潞县）"],[1404,645,1,"jin_yanjing","顺州"],[1530,669,2,"jin_yanjing","平州"],[1522,671,1,"jin_yanjing","滦州"],[1374,713,1,"jin_yanjing","雄州"],[1217,648,3,"jin_yanjing","大同府"],[1211,680,1,"jin_yanjing","应州"],[1168,694,1,"jin_yanjing","朔州"],[1288,663,1,"jin_yanjing","蔚州"],[1096,620,1,"jin_yanjing","云内州"],[1130,604,1,"jin_yanjing","丰州"],[1770,576,3,"jin_shangjing","辽阳府"],[1784,545,2,"jin_shangjing","沈州"],[1724,629,1,"jin_shangjing","盖州"],[1687,675,1,"jin_shangjing","复州（辽东）"],[1818,499,2,"jin_shangjing","咸平府"],[1822,454,1,"jin_shangjing","韩州"],[1553,558,2,"jin_shangjing","大定府"],[1557,413,2,"jin_shangjing","临潢府"],[1617,558,1,"jin_shangjing","兴中府"],[1655,586,2,"jin_shangjing","锦州"],[1982,319,3,"jin_shangjing","上京会宁府"],[1882,386,3,"jin_shangjing","隆州（黄龙府）"],[1886,318,1,"jin_shangjing","肇州"],[2127,272,1,"jin_shangjing","胡里改（五国城）"],[2257,424,1,"jin_shangjing","恤品路城"],[823,745,3,"western_xia","兴庆府"],[826,768,2,"western_xia","西平府（灵州）"],[794,801,1,"western_xia","鸣沙州"],[964,775,2,"western_xia","夏州"],[917,783,1,"western_xia","宥州"],[886,787,1,"western_xia","盐州"],[1018,781,1,"western_xia","银州"],[620,778,2,"western_xia","凉州"],[497,718,2,"western_xia","甘州"],[389,669,1,"western_xia","肃州"],[236,622,1,"western_xia","瓜州"],[173,645,2,"western_xia","沙州（敦煌）"],[572,857,1,"western_xia","西宁州（青唐）"],[481,1516,1,"frontier_dali_steppe","大理府（阳苴咩城）"],[624,1556,2,"frontier_dali_steppe","善阐府（昆明）"],[558,1556,1,"frontier_dali_steppe","威楚府"],[425,1551,1,"frontier_dali_steppe","永昌府"],[598,1458,1,"frontier_dali_steppe","会川府"],[485,1445,1,"frontier_dali_steppe","谋统府（丽江）"],[1228,167,1,"frontier_dali_steppe","胪朐河蒙兀王庭"],[864,183,1,"frontier_dali_steppe","土拉河克烈王庭"],[1463,183,1,"frontier_dali_steppe","捕鱼儿海塔塔儿牙帐"],[629,219,1,"frontier_dali_steppe","鄂尔浑河乃蛮王庭"]];

export const MOUNTAIN_RIDGES = [[93,35.5,102,33.2,0.72,3.2],[93,30.5,101.6,29.8,0.7,3],[98.2,32.5,99.8,25.2,0.66,1.9],[102.8,33.4,103.4,29.8,0.58,0.9],[95.2,39.4,102.8,37.2,0.68,1.25],[105.6,39.4,105.9,37.6,0.5,0.55],[106.1,36.6,106.6,34.8,0.46,0.65],[104.5,33.7,112.4,33.8,0.64,0.85],[106.8,32.4,111,31.6,0.56,0.8],[113.2,35.2,114.4,40,0.58,0.78],[110.9,35.8,111.8,39.2,0.52,0.75],[107.2,41.2,113.5,41.2,0.48,0.88],[114.4,40.4,119.6,40.5,0.54,0.76],[118,42.2,121.8,47.8,0.48,1.5],[124.5,41,129.8,43.8,0.58,1.3],[128.8,44.5,131.8,47.2,0.44,1.3],[117,36.3,119,35.7,0.46,0.68],[114.4,31.5,116.5,30.9,0.5,0.68],[113.8,29,118.4,29.9,0.48,0.78],[117.2,26.2,119.6,28.4,0.54,0.85],[110.4,25.2,115.6,25.4,0.5,0.88],[101.2,24.5,107.5,26.8,0.52,1.65],[111.2,33.8,113.3,33.5,0.44,0.52],[119.8,28.5,121.4,29.7,0.44,0.55],[113.6,26,114.3,28.4,0.45,0.54],[109.2,28,111.4,29.6,0.48,0.66],[127.4,35.6,128.9,39.8,0.48,0.62],[120.8,22.8,121.3,24.6,0.54,0.34],[109.4,18.8,110.1,19.3,0.42,0.36]];

const CAPITAL_NAMES = new Set(['临安府', '开封府', '上京会宁府', '燕京（析津府）', '兴庆府']);

function resolveCitySpriteKey(tier, name) {
  if (tier >= 3 && CAPITAL_NAMES.has(name)) return 'city_capital';
  if (tier >= 3) return 'city_metropolis';
  if (tier === 2) return 'city_prefecture';
  return 'city_military';
}

export const CITIES_254 = RAW_CITIES_DATA.map((entry, idx) => {
  const [x, y, tier, faction, name] = entry;
  const spriteKey = resolveCitySpriteKey(tier, name);
  const population = tier >= 3 ? 180000 + (idx % 9) * 18000 : tier === 2 ? 75000 + (idx % 7) * 9000 : 28000 + (idx % 5) * 4500;
  const garrison = tier >= 3 ? 32000 + (idx % 5) * 4000 : tier === 2 ? 16000 + (idx % 4) * 2000 : 7500 + (idx % 3) * 1500;
  const grain = tier >= 3 ? 120000 : tier === 2 ? 62000 : 28000;
  const gold = tier >= 3 ? 48000 : tier === 2 ? 22000 : 9500;
  return {
    id: `city_${idx + 1}`,
    index: idx,
    name,
    x,
    y,
    tier,
    faction,
    spriteKey,
    population,
    garrison,
    grain,
    gold,
    isCapital: CAPITAL_NAMES.has(name)
  };
});

export function getCityByName(name) {
  return CITIES_254.find((c) => c.name === name || c.name.includes(name)) || null;
}

export const STRATEGIC_LANDMARKS = [
  {
    id: 'lm_xianrenguan',
    name: '仙人关',
    kind: 'pass',
    spriteKey: 'lm_pass',
    x: 826,
    y: 1036,
    faction: 'song_wu',
    scenarioKey: 'xianrenguan_pass',
    subtitle: '川陕第一雄关 · 五槽立体防线'
  },
  {
    id: 'lm_huangtiandang',
    name: '黄天荡',
    kind: 'port',
    spriteKey: 'lm_port',
    x: 1543,
    y: 1126,
    faction: 'song_han',
    scenarioKey: 'huangtiandang_river',
    subtitle: '长江锁钥水寨 · 大车船控江'
  },
  {
    id: 'lm_huanghe_ice',
    name: '滑州黄河冰渡',
    kind: 'pass',
    spriteKey: 'lm_stronghold',
    x: 1282,
    y: 938,
    faction: 'jin_yanjing',
    scenarioKey: 'huanghe_frozen',
    subtitle: '冬腊坚冰渡口 · 霹雳炮破冰'
  },
  {
    id: 'lm_linan_port',
    name: '临安漕港',
    kind: 'port',
    spriteKey: 'lm_port',
    x: 1622,
    y: 1252,
    faction: 'song_court',
    subtitle: '江南水路转运总枢'
  },
  {
    id: 'lm_ezhou_camp',
    name: '鄂州岳家军大营',
    kind: 'stronghold',
    spriteKey: 'lm_stronghold',
    x: 1294,
    y: 1212,
    faction: 'song_yue',
    subtitle: '背嵬军与麻扎刀训演中军'
  },
  {
    id: 'lm_huai_granary',
    name: '镇江北固粮仓',
    kind: 'granary',
    spriteKey: 'lm_granary',
    x: 1574,
    y: 1106,
    faction: 'song_han',
    subtitle: '两淮前线兵站总仓'
  },
  {
    id: 'lm_dasanguan',
    name: '大散关',
    kind: 'pass',
    spriteKey: 'lm_pass',
    x: 862,
    y: 1002,
    faction: 'song_wu',
    subtitle: '秦岭咽喉关隘'
  },
  {
    id: 'lm_zhuxianzhen',
    name: '朱仙镇',
    kind: 'stronghold',
    spriteKey: 'lm_stronghold',
    x: 1266,
    y: 984,
    faction: 'song_yue',
    scenarioKey: 'kaifeng_siege',
    subtitle: '直指汴梁 · 岳家军北伐前哨'
  }
];

export const BATTLE_SCENARIOS = [
  {
    key: 'xianrenguan_pass',
    title: '仙人关山隘战',
    shortLabel: '仙人关山隘',
    battlefieldType: 'mountain_pass_fortress_16x12',
    locationName: '仙人关绝壁雄关',
    worldX: 826,
    worldY: 1036,
    playerSide: 'defender',
    yearLabel: '绍兴四年 · 春',
    summary: '吴玠、吴璘依托五槽立体关塞（羊马城/神臂弩楼/军乐台/铁蒺藜/九龙猛火油暗道），迎击完颜宗弼与完颜娄室铁浮屠猛攻。',
    hotspotRadius: 88
  },
  {
    key: 'huangtiandang_river',
    title: '黄天荡江河渡战',
    shortLabel: '黄天荡渡战',
    battlefieldType: 'river_crossing_16x12',
    locationName: '黄天荡长江渡口',
    worldX: 1543,
    worldY: 1126,
    playerSide: 'defender',
    yearLabel: '建炎四年 · 春',
    summary: '韩世忠与梁红玉擂鼓助战，拍竿大车船在江河格水路自给（永不断粮），迎战完颜宗弼渡江重骑。',
    hotspotRadius: 88
  },
  {
    key: 'huanghe_frozen',
    title: '冬腊黄河冰河战',
    shortLabel: '黄河冰河战',
    battlefieldType: 'frozen_river_16x12',
    locationName: '滑州黄河冰河',
    worldX: 1282,
    worldY: 938,
    playerSide: 'defender',
    yearLabel: '绍兴十年 · 冬',
    summary: '岳飞、杨再兴、高宠布阵南岸，利用霹雳火炮轰裂第5–8排江心厚冰，令金军铁浮屠与漠北游骑坠冰覆没。',
    hotspotRadius: 88
  },
  {
    key: 'kaifeng_siege',
    title: '开封府州城攻坚战',
    shortLabel: '开封攻坚战',
    battlefieldType: 'walled_prefecture_siege_16x12',
    locationName: '开封府外郭瓮城',
    worldX: 1276,
    worldY: 967,
    playerSide: 'attacker',
    yearLabel: '绍兴十年 · 秋',
    summary: '岳飞、岳云统帅背嵬重骑与麻扎刀营北伐收复汴京，突破瓮城城门与敌方粮道，以【因粮于敌】反哺三军！',
    hotspotRadius: 96
  }
];

export const WORLD_ROAD_LINKS = [
  ['临安府', '平江府'],
  ['平江府', '常州'],
  ['常州', '镇江府'],
  ['镇江府', '建康府'],
  ['镇江府', '扬州'],
  ['扬州', '楚州'],
  ['建康府', '江陵府'],
  ['鄂州', '襄阳府'],
  ['襄阳府', '河南府（洛阳）'],
  ['河南府（洛阳）', '开封府'],
  ['开封府', '郑州'],
  ['开封府', '滑州'],
  ['滑州', '相州'],
  ['滑州', '大名府'],
  ['大名府', '燕京（析津府）'],
  ['燕京（析津府）', '上京会宁府'],
  ['兴元府', '兴州'],
  ['兴州', '凤州'],
  ['凤州', '凤翔府'],
  ['鄂州', '临安府']
];

export const WORLD_ARMY_TOKENS = [
  { id: 'army_yue', name: '岳家军北伐前锋', faction: 'song_yue', x: 1276, y: 1004, spriteKey: 'army_cavalry', commander: '岳飞', troops: 38000, scenarioKey: 'kaifeng_siege' },
  { id: 'army_han', name: '韩家军水师主力', faction: 'song_han', x: 1554, y: 1126, spriteKey: 'army_infantry', commander: '韩世忠', troops: 24000, scenarioKey: 'huangtiandang_river' },
  { id: 'army_wu', name: '川陕镇关营', faction: 'song_wu', x: 826, y: 1044, spriteKey: 'army_infantry', commander: '吴玠', troops: 28000, scenarioKey: 'xianrenguan_pass' },
  { id: 'army_jin_wushu', name: '四太子铁浮屠', faction: 'jin_yanjing', x: 1286, y: 924, spriteKey: 'army_cavalry', commander: '完颜宗弼', troops: 42000, scenarioKey: 'huanghe_frozen' },
  { id: 'army_jin_west', name: '西路金军主力', faction: 'jin_yanjing', x: 848, y: 1014, spriteKey: 'army_cavalry', commander: '完颜娄室', troops: 31000, scenarioKey: 'xianrenguan_pass' }
];
