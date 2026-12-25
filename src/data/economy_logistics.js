/**
 * 《岳飞传：千里江山 × 三国志14》兵站粮道参数与四大剧本开局编组
 */

export const SAN14_SUPPLY_RULES = {
  raiderBlockMinTroops: 1500,
  raiderBlockRatio: 0.35,
  raiderManhattanRadius: 2,
  defaultMaxFieldRations: 2,
  eliteMaxFieldRations: 3,
  exhaustedAttackMultiplier: 0.80,
  exhaustedMoraleDrainPerRound: 12,
  exhaustedMoraleFloor: 35,
  suppliedPaintedDefenseMultiplier: 1.10,
  suppliedMoraleRegenPerRound: 5,
  forageRationBonus: 2,
  forageMoraleBonus: 18
};

export const SCENARIO_STARTING_ROSTERS = {
  xianrenguan_pass: {
    defender: [
      {
        id: 'u_def_wujie',
        name: '吴玠镇关主营',
        troopTypeId: 'buren_heavy_infantry',
        commanderId: 'hero_wu_jie',
        strategistId: 'hero_wu_lin',
        vanguardId: 'hero_gao_chong',
        troops: 6800,
        row: 8,
        col: 8,
        facing: 'N'
      },
      {
        id: 'u_def_wulin',
        name: '吴璘神臂叠阵',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_wu_lin',
        strategistId: 'hero_wu_jie',
        vanguardId: 'hero_yang_zaixing',
        troops: 5200,
        row: 9,
        col: 6,
        facing: 'N'
      },
      {
        id: 'u_def_mazha',
        name: '麻扎刀敢死营',
        troopTypeId: 'mazha_shock_infantry',
        commanderId: 'hero_yang_zaixing',
        strategistId: 'hero_wu_lin',
        vanguardId: 'hero_yang_zaixing',
        troops: 5600,
        row: 8,
        col: 10,
        facing: 'N'
      },
      {
        id: 'u_def_beiwei',
        name: '岳家军援川背嵬',
        troopTypeId: 'beiwei_heavy_cavalry',
        commanderId: 'hero_yue_yun',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_yue_yun',
        troops: 5400,
        row: 10,
        col: 10,
        facing: 'N'
      }
    ],
    attacker: [
      {
        id: 'u_atk_zongbi',
        name: '四太子铁浮屠',
        troopTypeId: 'jurchen_tiefutu_cavalry',
        commanderId: 'hero_wanyan_zongbi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_zongbi',
        troops: 7400,
        row: 4,
        col: 8,
        facing: 'S'
      },
      {
        id: 'u_atk_loushi',
        name: '娄室西路铁骑',
        troopTypeId: 'xixia_tieyaozi_cavalry',
        commanderId: 'hero_wanyan_loushi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_loushi',
        troops: 5800,
        row: 3,
        col: 6,
        facing: 'S'
      },
      {
        id: 'u_atk_salihe',
        name: '撒离喝游骑营',
        troopTypeId: 'steppe_light_cavalry',
        commanderId: 'hero_wanyan_salihe',
        strategistId: 'hero_wanyan_loushi',
        vanguardId: 'hero_wanyan_salihe',
        troops: 4600,
        row: 3,
        col: 11,
        facing: 'S'
      },
      {
        id: 'u_atk_qi_crossbow',
        name: '伪齐协从弩营',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_liu_yu',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_salihe',
        troops: 4800,
        row: 2,
        col: 9,
        facing: 'S'
      }
    ]
  },

  huangtiandang_river: {
    defender: [
      {
        id: 'u_def_han_flag',
        name: '韩世忠楼船帅营',
        troopTypeId: 'paddle_wheel_navy',
        commanderId: 'hero_han_shizhong',
        strategistId: 'hero_liang_hongyu',
        vanguardId: 'hero_han_shizhong',
        troops: 6600,
        row: 7,
        col: 7,
        facing: 'N'
      },
      {
        id: 'u_def_liang_drum',
        name: '梁红玉击鼓车船',
        troopTypeId: 'paddle_wheel_navy',
        commanderId: 'hero_liang_hongyu',
        strategistId: 'hero_liang_hongyu',
        vanguardId: 'hero_han_shizhong',
        troops: 5400,
        row: 7,
        col: 10,
        facing: 'N'
      },
      {
        id: 'u_def_crossbow',
        name: '南岸神臂弓营',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_wu_lin',
        strategistId: 'hero_liang_hongyu',
        vanguardId: 'hero_niu_gao',
        troops: 5200,
        row: 10,
        col: 8,
        facing: 'N'
      },
      {
        id: 'u_def_buren',
        name: '镇江步人甲营',
        troopTypeId: 'buren_heavy_infantry',
        commanderId: 'hero_wang_gui',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_niu_gao',
        troops: 6000,
        row: 10,
        col: 5,
        facing: 'N'
      }
    ],
    attacker: [
      {
        id: 'u_atk_zongbi_river',
        name: '完颜宗弼浮筏营',
        troopTypeId: 'jurchen_tiefutu_cavalry',
        commanderId: 'hero_wanyan_zongbi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_zongbi',
        troops: 7000,
        row: 5,
        col: 8,
        facing: 'S'
      },
      {
        id: 'u_atk_raider_river',
        name: '漠北轻骑渡江队',
        troopTypeId: 'steppe_light_cavalry',
        commanderId: 'hero_wanyan_salihe',
        strategistId: 'hero_wanyan_loushi',
        vanguardId: 'hero_wanyan_salihe',
        troops: 4600,
        row: 3,
        col: 11,
        facing: 'S'
      },
      {
        id: 'u_atk_jin_navy',
        name: '金军蒙冲水寨',
        troopTypeId: 'paddle_wheel_navy',
        commanderId: 'hero_wanyan_loushi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_loushi',
        troops: 5000,
        row: 6,
        col: 5,
        facing: 'S'
      }
    ]
  },

  huanghe_frozen: {
    defender: [
      {
        id: 'u_def_yue_ice',
        name: '岳飞中军背嵬',
        troopTypeId: 'beiwei_heavy_cavalry',
        commanderId: 'hero_yue_fei',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_gao_chong',
        troops: 7200,
        row: 10,
        col: 8,
        facing: 'N'
      },
      {
        id: 'u_def_gao_ice',
        name: '高宠破阵麻扎营',
        troopTypeId: 'mazha_shock_infantry',
        commanderId: 'hero_gao_chong',
        strategistId: 'hero_zhang_xian',
        vanguardId: 'hero_gao_chong',
        troops: 5800,
        row: 9,
        col: 6,
        facing: 'N'
      },
      {
        id: 'u_def_yang_ice',
        name: '杨再兴前锋营',
        troopTypeId: 'buren_heavy_infantry',
        commanderId: 'hero_yang_zaixing',
        strategistId: 'hero_wang_gui',
        vanguardId: 'hero_yang_zaixing',
        troops: 6000,
        row: 9,
        col: 10,
        facing: 'N'
      },
      {
        id: 'u_def_bow_ice',
        name: '霹雳火炮弩营',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_zhang_xian',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_yue_yun',
        troops: 5200,
        row: 11,
        col: 7,
        facing: 'N'
      }
    ],
    attacker: [
      {
        id: 'u_atk_iron_ice_1',
        name: '金军铁浮屠左翼',
        troopTypeId: 'jurchen_tiefutu_cavalry',
        commanderId: 'hero_wanyan_zongbi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_zongbi',
        troops: 7200,
        row: 6,
        col: 7,
        facing: 'S'
      },
      {
        id: 'u_atk_iron_ice_2',
        name: '西夏铁鹞子右翼',
        troopTypeId: 'xixia_tieyaozi_cavalry',
        commanderId: 'hero_wanyan_loushi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_loushi',
        troops: 5800,
        row: 6,
        col: 10,
        facing: 'S'
      },
      {
        id: 'u_atk_steppe_ice',
        name: '漠北游骑前哨',
        troopTypeId: 'steppe_light_cavalry',
        commanderId: 'hero_wanyan_salihe',
        strategistId: 'hero_wanyan_loushi',
        vanguardId: 'hero_wanyan_salihe',
        troops: 4500,
        row: 5,
        col: 4,
        facing: 'S'
      }
    ]
  },

  kaifeng_siege: {
    attacker: [
      {
        id: 'u_atk_yue_main',
        name: '岳飞背嵬帅营',
        troopTypeId: 'beiwei_heavy_cavalry',
        commanderId: 'hero_yue_fei',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_yue_yun',
        troops: 7600,
        row: 3,
        col: 8,
        facing: 'S'
      },
      {
        id: 'u_atk_yueyun',
        name: '岳云铁椎前锋',
        troopTypeId: 'mazha_shock_infantry',
        commanderId: 'hero_yue_yun',
        strategistId: 'hero_zhang_xian',
        vanguardId: 'hero_yue_yun',
        troops: 6000,
        row: 4,
        col: 6,
        facing: 'S'
      },
      {
        id: 'u_atk_yang',
        name: '杨再兴突骑营',
        troopTypeId: 'beiwei_heavy_cavalry',
        commanderId: 'hero_yang_zaixing',
        strategistId: 'hero_wang_gui',
        vanguardId: 'hero_yang_zaixing',
        troops: 5400,
        row: 4,
        col: 10,
        facing: 'S'
      },
      {
        id: 'u_atk_shenbi',
        name: '神臂破城弩营',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_zhang_xian',
        strategistId: 'hero_zong_ze',
        vanguardId: 'hero_niu_gao',
        troops: 5200,
        row: 2,
        col: 10,
        facing: 'S'
      }
    ],
    defender: [
      {
        id: 'u_def_zongbi_kf',
        name: '四太子汴京留守',
        troopTypeId: 'jurchen_tiefutu_cavalry',
        commanderId: 'hero_wanyan_zongbi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_zongbi',
        troops: 6800,
        row: 10,
        col: 8,
        facing: 'N'
      },
      {
        id: 'u_def_liuyu_kf',
        name: '伪齐御林步甲',
        troopTypeId: 'buren_heavy_infantry',
        commanderId: 'hero_liu_yu',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_salihe',
        troops: 5800,
        row: 10,
        col: 6,
        facing: 'N'
      },
      {
        id: 'u_def_loushi_kf',
        name: '完颜娄室游骑',
        troopTypeId: 'steppe_light_cavalry',
        commanderId: 'hero_wanyan_loushi',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_loushi',
        troops: 4800,
        row: 11,
        col: 11,
        facing: 'N'
      },
      {
        id: 'u_def_kf_bow',
        name: '城头强弩守营',
        troopTypeId: 'shenbi_crossbowmen',
        commanderId: 'hero_wanyan_salihe',
        strategistId: 'hero_wanyan_chang',
        vanguardId: 'hero_wanyan_salihe',
        troops: 4600,
        row: 11,
        col: 5,
        facing: 'N'
      }
    ]
  }
};

export function computeWorldLogisticsOverview(cities = [], activeSession = null) {
  let songCities = 0;
  let enemyCities = 0;
  let totalSongGrain = 0;
  let totalEnemyGrain = 0;

  for (const c of cities) {
    if (c.faction.startsWith('song_')) {
      songCities += 1;
      totalSongGrain += c.grain || 0;
    } else if (c.faction === 'jin_yanjing' || c.faction === 'jin_shangjing' || c.faction === 'wei_qi') {
      enemyCities += 1;
      totalEnemyGrain += c.grain || 0;
    }
  }

  let suppliedUnits = 0;
  let bufferUnits = 0;
  let harassedUnits = 0;
  let exhaustedUnits = 0;
  if (activeSession?.units) {
    for (const u of activeSession.units) {
      if (u.eliminated || u.troops <= 0) continue;
      if (u.supplyStatus === 'supplied' || u.supplyStatus === 'water_self_sufficient') suppliedUnits += 1;
      else if (u.supplyStatus === 'harassed_unbroken') harassedUnits += 1;
      else if (u.supplyStatus === 'ration_buffer') bufferUnits += 1;
      else if (u.supplyStatus === 'exhausted') exhaustedUnits += 1;
    }
  }

  return {
    songCities,
    enemyCities,
    totalCities: cities.length,
    totalSongGrain,
    totalEnemyGrain,
    suppliedUnits,
    harassedUnits,
    bufferUnits,
    exhaustedUnits
  };
}
