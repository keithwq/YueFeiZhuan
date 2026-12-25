/**
 * 《岳飞传：千里江山 × 三国志14》生成脚本：
 * 从 seed_data/cities_254_wgs84.json 输出纯 ESM 模块 src/data/world_geography.js
 */
import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('seed_data/cities_254_wgs84.json', 'utf8'));

const code = `/**
 * 《岳飞传：千里江山 × 三国志14》2400×2000 世界坐标系地理数据与 254 座史实城池
 * 与 assets/map/san11_shanhe_relief_hd.jpg 零像素误差对齐
 */

export const MAP_WORLD_W = ${raw.MAP_WORLD_W};
export const MAP_WORLD_H = ${raw.MAP_WORLD_H};
export const PROJ_PAD = ${raw.PROJ_PAD};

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

export const RAW_CITIES_DATA = ${JSON.stringify(raw.CITIES_DATA)};

export const MOUNTAIN_RIDGES = ${JSON.stringify(raw.MOUNTAIN_RIDGES || [])};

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
    id: \`city_\${idx + 1}\`,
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
`;

fs.writeFileSync('src/data/world_geography.js', code, 'utf8');
console.log('Wrote src/data/world_geography.js with', raw.CITIES_DATA.length, 'cities');
