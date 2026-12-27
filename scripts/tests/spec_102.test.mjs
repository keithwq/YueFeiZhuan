/**
 * SPEC-102 反假接线自动化验收测试（AC-102-01 .. AC-102-04）
 */
import assert from 'node:assert/strict';
import {
  SCENARIO_DEFS,
  CHRONICLE_CHARACTERS,
  SOCIAL_POSITIONS
} from '../../src/data/chronicle_characters.js';
import {
  buildActiveRosterForScenario,
  createCustomCharacter,
  assignSocialPosition,
  gainCultivation,
  computeEmergentTitle,
  interactWithCharacter,
  createLedger,
  transferLedgerFunds,
  delegateSteward,
  settleDelegatedIncome
} from '../../src/engine/character_career_and_ledger.js';
import {
  triggerDeathOrSuccession,
  serializeSaveV1,
  deserializeSaveV1
} from '../../src/engine/legacy_succession_and_save.js';

export async function runTests({ pass }) {
  // AC-102-01: 双剧本编年史过滤 + 全局一人一职锁 + 女性占比 25%-35% + 男女100%平权
  assert.ok(SCENARIO_DEFS['1126_jingkang'] && SCENARIO_DEFS['1134_shaoxing']);
  const totalChars = CHRONICLE_CHARACTERS.length;
  const femaleCount = CHRONICLE_CHARACTERS.filter((c) => c.gender === 'F').length;
  const femaleRatio = femaleCount / totalChars;
  assert.ok(totalChars >= 40, `核心活跃人物池须 >= 40，当前 ${totalChars}`);
  assert.ok(
    femaleRatio >= 0.25 && femaleRatio <= 0.35,
    `女性群像占比须在 25%-35%，当前 ${(femaleRatio * 100).toFixed(1)}%`
  );

  const roster1126 = buildActiveRosterForScenario('1126_jingkang', 1126);
  const roster1134 = buildActiveRosterForScenario('1134_shaoxing', 1134);
  assert.ok(roster1126.characters.zong_ze, '1126 剧本宗泽应在世在场');
  assert.equal(roster1134.characters.zong_ze, undefined, '1134 剧本宗泽(1128卒)绝不得复活');
  assert.equal(roster1134.characters.xin_qiji, undefined, '1134 剧本辛弃疾(1140生)不得提前出场');

  // 1126 靖康白身岳飞真实成长起点校验（严禁早产 1134 满级数值与后期称号）
  const yue1126 = roster1126.characters.yue_fei;
  assert.ok(yue1126.skills.strategy < 70, `1126 白身岳飞兵略须 < 70，实际=${yue1126.skills.strategy}`);
  assert.ok(yue1126.skills.martial < 78, `1126 白身岳飞武艺须 < 78，实际=${yue1126.skills.martial}`);
  assert.ok(yue1126.skills.arts < 75, `1126 白身岳飞诗词须 < 75，实际=${yue1126.skills.arts}`);
  assert.equal(yue1126.traits.includes('背嵬统帅'), false, '1126 白身岳飞不得早产「背嵬统帅」');
  assert.equal(yue1126.traits.includes('满江红词宗'), false, '1126 白身岳飞不得早产「满江红词宗」');

  // 全局一人一职唯一锁：重复占据第二岗位必须抛出冲突
  assert.throws(
    () => assignSocialPosition(roster1134, 'yue_fei', {
      type: 'court_commission',
      nodeId: 'linan',
      postTitle: '临安知府',
      exclusiveDuplicateTest: true
    }),
    /一人一职|唯一在场/,
    '同一人物不可同时分身兼任两地独占主官职'
  );

  // 男女 100% 制度平权校验：自创女主可科举入仕、开府挂帅、执掌商帮、山寨寨主
  const femaleHero = createCustomCharacter({
    name: '沈清秋',
    courtesy: '霜华',
    gender: 'F',
    originTrait: 'scholar_general',
    homeNodeId: 'linan'
  });
  const maleHero = createCustomCharacter({
    name: '沈青云',
    courtesy: '霜华',
    gender: 'M',
    originTrait: 'scholar_general',
    homeNodeId: 'linan'
  });
  assert.deepEqual(femaleHero.skills, maleHero.skills, '男女自创初始修为必须 100% 等权');
  roster1134.characters[femaleHero.id] = femaleHero;
  for (const pos of SOCIAL_POSITIONS) {
    const res = assignSocialPosition(roster1134, femaleHero.id, {
      type: pos,
      nodeId: 'linan',
      postTitle: `测试_${pos}`
    });
    assert.equal(res.ok, true, `女性角色必须无障碍就任 ${pos}`);
  }
  pass(
    '双剧本编年史、一人一职锁与男女 100% 平权',
    `人物池=${totalChars}（女性 ${(femaleRatio * 100).toFixed(1)}%），1134 宗泽未复活且全差遣零性别锁`,
    ['AC-102-01']
  );

  // AC-102-02: 无职业墙跨界修为 + 涌现称号 + 送礼分人 + 派系涟漪 + 人物札解锁
  const yue = roster1134.characters.yue_fei;
  gainCultivation(yue, 'arts', 30, '岳阳楼填词');
  gainCultivation(yue, 'strategy', 10, '襄汉筹策');
  gainCultivation(yue, 'commerce', 25, '鄂州军屯市易');
  const title = computeEmergentTitle(yue);
  assert.ok(title.includes('儒帅') || title.includes('词宗'), `高武略+高诗词应涌现儒帅/词宗称号，实际=${title}`);

  const worldSim = {
    roster: roster1134,
    unlockedCards: new Set(['yue_fei']),
    evidencePool: []
  };
  const affinityBeforeBribe = roster1134.characters.li_qingzhao.affinity;
  const bribeClean = interactWithCharacter(worldSim, 'yue_fei', 'li_qingzhao', 'bribe_gold', { amount: 500 });
  assert.equal(bribeClean.accepted, false, '向李清照行贿金银必须遭到斥责');
  assert.ok(roster1134.characters.li_qingzhao.affinity < affinityBeforeBribe, '向清流行贿反降好感');

  const qinBefore = roster1134.characters.qin_hui.affinity;
  const bribeCorrupt = interactWithCharacter(worldSim, 'yue_fei', 'qin_hui', 'bribe_gold', { amount: 500 });
  assert.equal(bribeCorrupt.accepted, true, '向秦桧行贿收买可生效');
  assert.ok(roster1134.characters.qin_hui.affinity > qinBefore);

  // 派系涟漪 + SPEC-141 五阶渐进结交至「亲爱（5/5）」方可永久启封人物札
  const hanBefore = roster1134.characters.han_shizhong.affinity;
  const qinBefore2 = roster1134.characters.qin_hui.affinity;
  let bondRes = interactWithCharacter(worldSim, 'yue_fei', 'liang_hongyu', 'battlefield_rescue', {
    deed: '黄天荡援护脱险'
  });
  assert.ok(roster1134.characters.han_shizhong.affinity > hanBefore, '救助主战派产生正向派系涟漪');
  assert.ok(roster1134.characters.qin_hui.affinity < qinBefore2, '对立主和派同步产生负向涟漪');
  assert.equal(bondRes.unlockedCardId, null, '未升至顶阶「亲爱（5/5）」前不得一刀切提前启封人物札');
  for (let i = 0; i < 4 && (roster1134.characters.liang_hongyu.relationTier || 0) < 5; i += 1) {
    bondRes = interactWithCharacter(worldSim, 'yue_fei', 'liang_hongyu', 'battlefield_rescue', {
      deed: `江淮共抗金军第${i + 2}回`
    });
  }
  assert.equal(roster1134.characters.liang_hongyu.relationTier, 5, '屡次并肩共患难须升至顶阶「亲爱（5/5）」');
  assert.ok(bondRes.unlockedCardId === 'liang_hongyu' && worldSim.unlockedCards.has('liang_hongyu'), '升至顶阶「亲爱」应永久解锁人物札');
  pass(
    '无界修为涌现称号、送礼分人与派系涟漪',
    `涌现称号=${title}，清流拒贿/贪官受贿与人物札永久解锁均闭环`,
    ['AC-102-02']
  );

  // AC-102-03: 公私两本账（倾私囊贴军/幕僚代管 vs 贪墨生成实证把柄牌）
  const ledger = createLedger(2000, 10000);
  const evidencePool = [];
  const sub = transferLedgerFunds(ledger, 'subsidize_army', 600, {
    actorId: 'yue_fei',
    nodeId: 'ezhou',
    date: '1134-06-12',
    evidencePool
  });
  assert.equal(ledger.personalPurse, 1400);
  assert.equal(ledger.publicTreasury, 10600);
  assert.ok(sub.armyLoyaltyDelta > 0, '倾私囊贴军必须提升三军死战忠诚');
  assert.equal(evidencePool.length, 0, '倾私囊贴军不应产生贪墨把柄');

  delegateSteward(ledger, 'zhang_xian', { monthlyTradeNet: 320, monthlyFarmGrain: 450 });
  const autoIncome = settleDelegatedIncome(ledger);
  assert.equal(autoIncome.personalDelta, 320);
  assert.equal(ledger.personalPurse, 1720);

  transferLedgerFunds(ledger, 'embezzle_public', 800, {
    actorId: 'zhang_jun',
    nodeId: 'linan',
    date: '1134-07-01',
    evidencePool
  });
  assert.equal(ledger.personalPurse, 2520);
  assert.equal(ledger.publicTreasury, 10250);
  assert.equal(evidencePool.length, 1, '贪墨公款必须必然生成 1 张贪墨实证把柄牌');
  assert.equal(evidencePool[0].targetId, 'zhang_jun');
  assert.equal(evidencePool[0].offenseType, 'embezzlement');
  assert.equal(evidencePool[0].consumed, false);
  pass(
    '公私分账、幕僚代管与贪墨必生实证把柄',
    '私囊贴军+幕僚自动结算正常，贪墨 800 贯立即入库可查获实证把柄',
    ['AC-102-03']
  );

  // AC-102-04: 临终托孤薪火传承 + 《宋史·列传》结算 + <500KB 存档往返
  const runState = {
    scenarioId: '1134_shaoxing',
    year: 1161,
    playerId: 'yue_fei',
    roster: roster1134,
    ledger,
    unlockedCards: [...worldSim.unlockedCards],
    signatureCards: ['liquan_spear_thrust', 'manjianghong_oath'],
    heirlooms: ['沥泉神枪', '《金石录》残卷'],
    unfinishedGrudges: ['风波亭雪恨', '光复汴京']
  };
  // 跨代接棒 21 岁青年辛弃疾
  const inherited = triggerDeathOrSuccession(runState, 'inherit', 'xin_qiji');
  assert.equal(inherited.mode, 'inherit');
  assert.equal(inherited.newPlayerId, 'xin_qiji');
  assert.ok(inherited.inheritedCards.includes('liquan_spear_thrust'), '必须传承本命秘技牌');
  assert.ok(inherited.inheritedHeirlooms.includes('沥泉神枪'), '必须传承神兵信物');
  assert.ok(inherited.inheritedGrudges.includes('光复汴京'), '必须传承未了恩仇');

  const chronicle = triggerDeathOrSuccession({ ...runState, scenarioId: '1126_jingkang', metaUnlockedCount: 8 }, 'chronicle_ending');
  assert.equal(chronicle.mode, 'chronicle_ending');
  assert.ok(chronicle.biographyScroll.includes('宋史·列传'), '盖棺定论须生成《宋史·列传》评价画卷');
  assert.equal(chronicle.biographyScroll.includes('1126_jingkang'), false, '《宋史·列传》严禁裸露内部剧本 ID 1126_jingkang');
  assert.ok(chronicle.biographyScroll.includes('靖康元年'), '《宋史·列传》须呈现可读中文纪年');
  assert.ok(chronicle.biographyScroll.includes('8 席'), '《宋史·列传》人物札计数须与元宝鉴口径一致');

  const savedJson = serializeSaveV1(runState);
  assert.ok(Buffer.byteLength(savedJson, 'utf8') < 512000, '存档体积必须严格 < 500 KB');
  const restored = deserializeSaveV1(savedJson);
  assert.equal(restored.ok, true);
  assert.equal(restored.data.playerId, runState.playerId);
  assert.ok(restored.data.unlockedCards.includes('liang_hongyu'));
  assert.equal(deserializeSaveV1('{"bad":true').ok, false, '损坏存档必须安全拒收');
  pass(
    '薪火衣钵传承、《宋史·列传》与 <500KB 存档协议',
    `已无缝接棒青年辛弃疾，存档=${Buffer.byteLength(savedJson, 'utf8')}B (<500KB)`,
    ['AC-102-04']
  );
}
