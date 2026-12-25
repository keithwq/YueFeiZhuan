/**
 * SPEC-004 独立单元测试与验收断言（AC-004-01 .. AC-004-05）
 * 运行：node ./scripts/tests/spec_004.test.mjs
 */
import assert from 'node:assert/strict';
import { CITIES_254 } from '../../src/data/world_geography.js';
import { CORE_HERO_OFFICERS, ALL_PERSONAGES } from '../../src/data/personages_combat.js';
import {
  SCHEMA_VERSION,
  SONG_OFFICIAL_RANKS,
  buildCitySlugMap,
  resolveCityIdFromSlug,
  generateDeterministicBattleId,
  createInitialStrategyState,
  dispatchStrategyAction
} from '../../src/engine/grand_strategy.js';
import {
  HISTORICAL_EVENTS,
  evaluateHistoricalEvents,
  applyHistoricalEventChoice
} from '../../src/data/historical_events.js';
import {
  SAVE_SCHEMA_VERSION,
  MAX_SAVE_BYTES,
  getUtf8ByteLength,
  serializeGameSave,
  deserializeGameSave,
  saveToLocalStorage,
  loadFromLocalStorage
} from '../../src/engine/save_store.js';

const results = [];
function test(acIds, label, fn) {
  try {
    fn();
    results.push({ ok: true, acIds, label });
    console.log(`  [PASS] (${acIds.join(',')}) ${label}`);
  } catch (err) {
    results.push({ ok: false, acIds, label, err });
    console.error(`  [FAIL] (${acIds.join(',')}) ${label}`);
    console.error(`         ${err && err.stack ? err.stack.split('\n').slice(0, 4).join('\n         ') : err}`);
  }
}

// 拍摄只读底表深快照，验证全程零污染
const CITIES_254_SNAPSHOT = JSON.stringify(CITIES_254);

console.log('=== SPEC-004 大战略回合演进、内政百业、历史事件与 <500 KB 存档测试 ===');

test(['AC-004-01'], '初始化状态 schemaVersion=4.6.0，包含全部根节点字段与 254 城可变状态', () => {
  const s = createInitialStrategyState({ playerOfficerId: 'hero_yue_fei' });
  assert.equal(s.schemaVersion, '4.6.0');
  assert.equal(SCHEMA_VERSION, '4.6.0');
  assert.equal(SAVE_SCHEMA_VERSION, '4.6.0');
  assert.equal(Object.keys(s.cities).length, 254);
  assert.equal(s.worldCalendar.turnIndex, 0);
  assert.equal(s.worldCalendar.year, 1134);
  assert.equal(s.turnIndex, 0);
  assert.equal(s.currentYear, 1134);
  assert.equal(s.season, s.worldCalendar.season);
  assert.equal(s.playerProfile.officerId, 'hero_yue_fei');
  assert.ok(Array.isArray(s.playerProfile.learnedCardIds));
  assert.deepEqual(s.officerRelations, {});
  assert.deepEqual(s.officers, {});
  assert.deepEqual(s.triggeredEvents, []);
  assert.deepEqual(s.eventOutcomes, {});
  // 验证 cities 仅含可变字段，不冗余落盘静态字段 x/y/name/population/spriteKey
  const sampleCity = s.cities.city_1;
  assert.ok('faction' in sampleCity);
  assert.ok('garrison' in sampleCity);
  assert.ok('grain' in sampleCity);
  assert.ok('gold' in sampleCity);
  assert.ok('devFarm' in sampleCity);
  assert.ok('devTrade' in sampleCity);
  assert.ok('defense' in sampleCity);
  assert.ok('governorId' in sampleCity);
  assert.ok('facilities' in sampleCity);
  for (const key of ['workshop', 'clinic', 'dojo', 'dock']) {
    assert.equal(typeof sampleCity.facilities[key], 'number');
  }
  assert.equal('x' in sampleCity, false);
  assert.equal('y' in sampleCity, false);
  assert.equal('spriteKey' in sampleCity, false);
});

test(['AC-004-01'], '战略回合推进结算 254 城粮饷产销与旬/月/季/年变更且确定性可复现', () => {
  let s1 = createInitialStrategyState();
  let s2 = createInitialStrategyState();
  const initialGrainSum = Object.values(s1.cities).reduce((acc, c) => acc + c.grain, 0);
  const initialGoldSum = Object.values(s1.cities).reduce((acc, c) => acc + c.gold, 0);

  // 推进 36 旬（恰好一整年 = 12 个月）
  for (let i = 0; i < 36; i += 1) {
    s1 = dispatchStrategyAction(s1, { type: 'ADVANCE_TURN' });
    s2 = dispatchStrategyAction(s2, { type: 'ADVANCE_TURN' });
  }

  assert.equal(s1.worldCalendar.turnIndex, 36);
  assert.equal(s1.turnIndex, 36);
  assert.equal(s1.worldCalendar.year, 1135);
  assert.equal(s1.currentYear, 1135);
  assert.equal(s1.worldCalendar.month, 3);
  assert.equal(s1.worldCalendar.day, 1);
  assert.equal(s1.worldCalendar.season, 'spring');

  const endGrainSum = Object.values(s1.cities).reduce((acc, c) => acc + c.grain, 0);
  const endGoldSum = Object.values(s1.cities).reduce((acc, c) => acc + c.gold, 0);
  assert.notEqual(endGrainSum, initialGrainSum, '回合推进后粮储总额应发生变化');
  assert.notEqual(endGoldSum, initialGoldSum, '回合推进后资金总额应发生变化');
  for (const c of Object.values(s1.cities)) {
    assert.ok(c.grain >= 0, '粮储不得为负');
    assert.ok(c.gold >= 0, '资金不得为负');
  }

  // 完全确定性可复现
  assert.deepEqual(s1, s2, '相同操作序列必须产出完全一致的战略状态');
});

test(['AC-004-02'], 'buildCitySlugMap / resolveCityIdFromSlug 全量覆盖核心名将与 2,049 史实人物（零 undefined）', () => {
  const validIds = new Set(CITIES_254.map((c) => c.id));
  const slugMap = buildCitySlugMap(CITIES_254);
  assert.ok(Object.keys(slugMap).length >= 250);

  for (const hero of CORE_HERO_OFFICERS) {
    const resolved = resolveCityIdFromSlug(hero.cityId, CITIES_254);
    assert.ok(resolved, `核心名将 ${hero.name}(${hero.cityId}) 映射为空`);
    assert.ok(validIds.has(resolved), `核心名将 ${hero.name}(${hero.cityId}) 映射越界: ${resolved}`);
  }

  // 验证几个关键语义锚点映射精准
  assert.equal(resolveCityIdFromSlug('ezhou', CITIES_254), 'city_48');
  assert.equal(resolveCityIdFromSlug('linan', CITIES_254), 'city_1');
  assert.equal(resolveCityIdFromSlug('kaifeng', CITIES_254), 'city_122');
  assert.equal(resolveCityIdFromSlug('zhenjiang', CITIES_254), 'city_3');
  assert.equal(resolveCityIdFromSlug('xingzhou', CITIES_254), 'city_95');
  assert.equal(resolveCityIdFromSlug('yanjing', CITIES_254), 'city_202');
  assert.equal(resolveCityIdFromSlug('huining', CITIES_254), 'city_227');

  // 已是有效 city_N 直接原样返回
  assert.equal(resolveCityIdFromSlug('city_48', CITIES_254), 'city_48');

  // 全量 2,049 史实人物无一 undefined 或越界
  for (const p of ALL_PERSONAGES) {
    const resolved = resolveCityIdFromSlug(p.cityId, CITIES_254);
    assert.ok(resolved && validIds.has(resolved), `人物 ${p.id}/${p.name}(${p.cityId}) 映射失败: ${resolved}`);
  }

  // 未知/越界边疆 slug 具备确定性兜底归属，绝不抛异常或返回 undefined
  const fb1 = resolveCityIdFromSlug('unknown_frontier_outer_999', CITIES_254);
  const fb2 = resolveCityIdFromSlug('unknown_frontier_outer_999', CITIES_254);
  assert.ok(validIds.has(fb1));
  assert.equal(fb1, fb2);
  assert.ok(validIds.has(resolveCityIdFromSlug('', CITIES_254)));
  assert.ok(validIds.has(resolveCityIdFromSlug(null, CITIES_254)));
});

test(['AC-004-02'], '城池内政百业指令正确变更农桑/商贸/城防/兵力/设施并在资源不足时原子回滚', () => {
  let s = createInitialStrategyState();
  const cid = 'city_48'; // 鄂州
  const before = structuredClone(s.cities[cid]);

  s = dispatchStrategyAction(s, { type: 'DEVELOP_FARM', payload: { cityId: cid, costGold: 400, amount: 8 } });
  assert.equal(s.lastError, null);
  assert.equal(s.cities[cid].devFarm, Math.min(100, before.devFarm + 8));
  assert.equal(s.cities[cid].gold, before.gold - 400);

  const afterFarm = structuredClone(s.cities[cid]);
  s = dispatchStrategyAction(s, { type: 'DEVELOP_TRADE', payload: { cityId: cid, costGold: 400, amount: 6 } });
  assert.equal(s.cities[cid].devTrade, Math.min(100, afterFarm.devTrade + 6));
  assert.equal(s.cities[cid].gold, afterFarm.gold - 400);

  const afterTrade = structuredClone(s.cities[cid]);
  s = dispatchStrategyAction(s, { type: 'FORTIFY_DEFENSE', payload: { cityId: cid, costGold: 500, costGrain: 400, amount: 7 } });
  assert.equal(s.cities[cid].defense, Math.min(100, afterTrade.defense + 7));
  assert.equal(s.cities[cid].gold, afterTrade.gold - 500);
  assert.equal(s.cities[cid].grain, afterTrade.grain - 400);

  const afterDef = structuredClone(s.cities[cid]);
  s = dispatchStrategyAction(s, { type: 'RECRUIT_TROOPS', payload: { cityId: cid, troops: 2000, costGold: 600, costGrain: 1200 } });
  assert.equal(s.cities[cid].garrison, afterDef.garrison + 2000);
  assert.equal(s.cities[cid].gold, afterDef.gold - 600);
  assert.equal(s.cities[cid].grain, afterDef.grain - 1200);

  const afterRecruit = structuredClone(s.cities[cid]);
  s = dispatchStrategyAction(s, { type: 'UPGRADE_FACILITY', payload: { cityId: cid, facilityKey: 'dojo', costGold: 800 } });
  assert.equal(s.cities[cid].facilities.dojo, Math.min(5, afterRecruit.facilities.dojo + 1));
  assert.equal(s.cities[cid].gold, afterRecruit.gold - 800);

  // 透支拒绝：原子回滚，零负值
  const snapshotBeforeOverdraw = structuredClone(s.cities[cid]);
  s = dispatchStrategyAction(s, { type: 'DEVELOP_FARM', payload: { cityId: cid, costGold: 99999999, amount: 10 } });
  assert.ok(s.lastError, '资金不足应给出明确错误原因');
  assert.deepEqual(s.cities[cid], snapshotBeforeOverdraw, '资金不足必须原子回滚不得修改城池数值');

  s = dispatchStrategyAction(s, { type: 'RECRUIT_TROOPS', payload: { cityId: cid, troops: 5000, costGold: 10, costGrain: 99999999 } });
  assert.ok(s.lastError, '粮储不足应给出明确错误原因');
  assert.deepEqual(s.cities[cid], snapshotBeforeOverdraw, '粮储不足必须原子回滚不得产生负值');

  // 人物调防与关系增量（使用 slug 自动桥接）
  s = dispatchStrategyAction(s, { type: 'TRANSFER_OFFICER', payload: { officerId: 'hero_yue_yun', toCityId: 'kaifeng', loyaltyDelta: 5 } });
  assert.equal(s.officers.hero_yue_yun.cityId, 'city_122');
  s = dispatchStrategyAction(s, { type: 'UPDATE_RELATION', payload: { officerId: 'hero_zhang_xian', affinityDelta: 35, sworn: true } });
  assert.equal(s.officerRelations.hero_zhang_xian.affinityScore, 35);
  assert.equal(s.officerRelations.hero_zhang_xian.sworn, true);
});

test(['AC-004-03'], '多分支历史事件精确触发、防重复触发、十二道金牌 IF 门控与确定性 battleId', () => {
  assert.ok(HISTORICAL_EVENTS.length >= 4);
  const multiChoiceEvents = HISTORICAL_EVENTS.filter((e) => Array.isArray(e.choices) && e.choices.length >= 2);
  assert.ok(multiChoiceEvents.length >= 2, '至少 2 组历史事件须包含多分支 choices[]');

  const titles = HISTORICAL_EVENTS.map((e) => e.title);
  for (const requiredTitle of ['黄天荡阻击', '仙人关大捷', '绍兴北伐', '十二道金牌']) {
    assert.ok(titles.some((t) => t.includes(requiredTitle)), `缺少历史事件: ${requiredTitle}`);
  }

  const twelveEvent = HISTORICAL_EVENTS.find((e) => e.title.includes('十二道金牌'));
  assert.ok(twelveEvent);
  const ifBranch = twelveEvent.choices.find((c) => c.unlockIfBranch === true);
  const obeyBranch = twelveEvent.choices.find((c) => !c.unlockIfBranch);
  assert.ok(ifBranch && obeyBranch, '十二道金牌须包含顺从分支与抗命 IF 分支');

  // 推进 6 回合使事件具备触发条件
  let s = createInitialStrategyState();
  for (let i = 0; i < 6; i += 1) {
    s = dispatchStrategyAction(s, { type: 'ADVANCE_TURN' });
  }
  const eligible = evaluateHistoricalEvents(s);
  assert.ok(eligible.some((e) => e.id === 'evt_huangtiandang'));
  assert.ok(eligible.some((e) => e.id === 'evt_xianrenguan'));

  // 触发黄天荡后不再重复触发
  const htdRes = applyHistoricalEventChoice(s, 'evt_huangtiandang', 'burn_fleet');
  assert.equal(htdRes.ok, true);
  s = htdRes.state;
  assert.equal(s.eventOutcomes.evt_huangtiandang, 'burn_fleet');
  assert.ok(s.triggeredEvents.includes('evt_huangtiandang'));
  assert.equal(evaluateHistoricalEvents(s).some((e) => e.id === 'evt_huangtiandang'), false);
  const dupRes = applyHistoricalEventChoice(s, 'evt_huangtiandang', 'block_river');
  assert.equal(dupRes.ok, false, '已触发历史事件禁止重复执行');

  // 十二道金牌 IF 分支未满足条件时必须拒绝且不污染 eventOutcomes / triggeredEvents
  const deniedRes = applyHistoricalEventChoice(s, twelveEvent.id, ifBranch.id);
  assert.equal(deniedRes.ok, false, '未满足 requirements 必须拒绝 IF 分支');
  assert.ok(deniedRes.error);
  assert.equal(deniedRes.state.eventOutcomes[twelveEvent.id], undefined);
  assert.equal(deniedRes.state.triggeredEvents.includes(twelveEvent.id), false);

  // 满足条件（高功勋 + 收复开封府）后成功解锁“拒金牌·直捣黄龙”IF 分支
  let ifState = structuredClone(s);
  ifState = dispatchStrategyAction(ifState, {
    type: 'COMMIT_TACTICAL_BATTLE_RESULT',
    payload: {
      cityId: 'city_122',
      winnerFaction: 'song_yue',
      loserFaction: 'wei_qi',
      attackerRemainingTroops: 24000,
      defenderRemainingTroops: 0,
      playerWon: true,
      meritGain: 500
    }
  });
  const allowedIfRes = applyHistoricalEventChoice(ifState, twelveEvent.id, ifBranch.id);
  assert.equal(allowedIfRes.ok, true, '满足条件后应解锁拒金牌 IF 分支');
  assert.equal(allowedIfRes.state.eventOutcomes[twelveEvent.id], ifBranch.id);
  assert.ok(allowedIfRes.state.triggeredEvents.includes(twelveEvent.id));

  // 另开一局测试顺从分支
  const obeyRes = applyHistoricalEventChoice(s, twelveEvent.id, obeyBranch.id);
  assert.equal(obeyRes.ok, true);
  assert.equal(obeyRes.state.eventOutcomes[twelveEvent.id], obeyBranch.id);

  // 确定性 battleId 生成（不含 Date.now() 漂移）
  const idA = generateDeterministicBattleId(6, 1);
  const idB = generateDeterministicBattleId(6, 1);
  assert.equal(idA, idB);
  assert.match(idA, /^battle_t6_s0001$/);
  const bs1 = dispatchStrategyAction(s, {
    type: 'START_TACTICAL_BATTLE',
    payload: { scenarioKey: 'kaifeng_siege', cityId: 'city_122', attackerFaction: 'song_yue', defenderFaction: 'wei_qi' }
  });
  const bs2 = dispatchStrategyAction(s, {
    type: 'START_TACTICAL_BATTLE',
    payload: { scenarioKey: 'kaifeng_siege', cityId: 'city_122', attackerFaction: 'song_yue', defenderFaction: 'wei_qi' }
  });
  assert.equal(bs1.activeBattle.battleId, bs2.activeBattle.battleId);
  assert.equal(bs1.activeBattle.battleId, 'battle_t6_s0001');
});

test(['AC-004-04'], '存档往返无损、包含全部核心节点、严格 <500 KB 且拒绝损坏/版本不匹配', () => {
  let s = createInitialStrategyState();
  s = dispatchStrategyAction(s, { type: 'ADVANCE_TURN' });
  s = dispatchStrategyAction(s, { type: 'ADVANCE_TURN' });
  s = dispatchStrategyAction(s, { type: 'LEARN_CARD', payload: { cardId: 'card_beiwei_charge' } });
  s = dispatchStrategyAction(s, { type: 'SET_MANDATE', payload: { id: 'mandate_kaifeng', title: '收复汴京', deadlineTurn: 20, targetCityId: 'city_122', rewardMerit: 300 } });
  s = dispatchStrategyAction(s, { type: 'UPDATE_RELATION', payload: { officerId: 'hero_wu_jie', affinityDelta: 42, sworn: false, masterOf: null } });
  s = dispatchStrategyAction(s, { type: 'TRANSFER_OFFICER', payload: { officerId: 'hero_yang_zaixing', toCityId: 'xiangyang', loyaltyDelta: 4 } });
  s = dispatchStrategyAction(s, {
    type: 'START_TACTICAL_BATTLE',
    payload: { scenarioKey: 'kaifeng_siege', cityId: 'city_122', attackerFaction: 'song_yue', defenderFaction: 'wei_qi' }
  });
  const ev = applyHistoricalEventChoice(s, 'evt_huangtiandang', 'block_river');
  if (ev.ok) s = ev.state;

  const jsonStr = serializeGameSave(s);
  const bytes = getUtf8ByteLength(jsonStr);
  console.log(`         [INFO] 序列化存档体积: ${(bytes / 1024).toFixed(2)} KB (${bytes} bytes) / 上限 500 KB`);
  assert.ok(bytes > 0 && bytes < MAX_SAVE_BYTES, `存档体积 ${bytes} bytes 必须严格 < ${MAX_SAVE_BYTES}`);

  const loaded = deserializeGameSave(jsonStr);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.schemaVersion, '4.6.0');
  assert.deepEqual(loaded.state.playerProfile, s.playerProfile);
  assert.deepEqual(loaded.state.officerRelations, s.officerRelations);
  assert.deepEqual(loaded.state.eventOutcomes, s.eventOutcomes);
  assert.deepEqual(loaded.state.triggeredEvents, s.triggeredEvents);
  assert.deepEqual(loaded.state.officers, s.officers);
  assert.deepEqual(loaded.state.worldCalendar, s.worldCalendar);
  assert.deepEqual(loaded.state.activeBattle, s.activeBattle);
  assert.deepEqual(loaded.state.cities.city_48, s.cities.city_48);

  // 版本不匹配与缺失字段必须拒绝并返回明确错误原因
  const badJson = deserializeGameSave('{broken');
  assert.equal(badJson.ok, false);
  assert.ok(badJson.error);

  const wrongVer = deserializeGameSave(jsonStr.replace('"4.6.0"', '"3.0.0"'));
  assert.equal(wrongVer.ok, false);
  assert.match(wrongVer.error, /schemaVersion|版本/);

  const missingObj = JSON.parse(jsonStr);
  delete missingObj.playerProfile;
  const missingField = deserializeGameSave(JSON.stringify(missingObj));
  assert.equal(missingField.ok, false);
  assert.match(missingField.error, /playerProfile|缺失/);

  // 注入模拟 localStorage 读写校验
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };
  const sv = saveToLocalStorage(s, 'test_slot', mockStorage);
  assert.equal(sv.ok, true);
  const ld = loadFromLocalStorage('test_slot', mockStorage);
  assert.equal(ld.ok, true);
  assert.deepEqual(ld.state.playerProfile, s.playerProfile);
});

test(['AC-004-05'], 'COMMIT_TACTICAL_BATTLE_RESULT 结算功勋、自动官阶晋升并严禁污染 CITIES_254', () => {
  assert.ok(SONG_OFFICIAL_RANKS.length >= 5);
  let s = createInitialStrategyState({ playerOfficerId: 'hero_yue_fei' });
  const initRank = s.playerProfile.rankId;
  s = dispatchStrategyAction(s, {
    type: 'SET_MANDATE',
    payload: { id: 'm_kf', title: '光复开封', deadlineTurn: 12, targetCityId: 'city_122', rewardMerit: 250 }
  });
  s = dispatchStrategyAction(s, {
    type: 'START_TACTICAL_BATTLE',
    payload: { scenarioKey: 'kaifeng_siege', cityId: 'city_122', attackerFaction: 'song_yue', defenderFaction: 'wei_qi' }
  });
  const bid = s.activeBattle.battleId;

  s = dispatchStrategyAction(s, {
    type: 'COMMIT_TACTICAL_BATTLE_RESULT',
    payload: {
      battleId: bid,
      cityId: 'city_122',
      winnerFaction: 'song_yue',
      loserFaction: 'wei_qi',
      attackerRemainingTroops: 26500,
      defenderRemainingTroops: 0,
      playerWon: true,
      meritGain: 450,
      goldReward: 1200
    }
  });

  // 战果回写城池归属与守军、清除挂起战局、完成主命
  assert.equal(s.cities.city_122.faction, 'song_yue');
  assert.equal(s.cities.city_122.garrison, 26500);
  assert.equal(s.activeBattle, null);
  assert.equal(s.playerProfile.activeMandate, null);
  assert.ok(s.playerProfile.merit >= 700, `功勋应累计主命奖励，当前 ${s.playerProfile.merit}`);
  assert.notEqual(s.playerProfile.rankId, initRank, '累计功勋后应自动触发宋制官阶晋升');

  // 持续立功升至最高阶（从一品枢密副使/太尉）
  s = dispatchStrategyAction(s, {
    type: 'COMMIT_TACTICAL_BATTLE_RESULT',
    payload: {
      cityId: 'city_202',
      winnerFaction: 'song_yue',
      loserFaction: 'jin_yanjing',
      attackerRemainingTroops: 31000,
      defenderRemainingTroops: 0,
      playerWon: true,
      meritGain: 2500
    }
  });
  const topRank = SONG_OFFICIAL_RANKS[SONG_OFFICIAL_RANKS.length - 1];
  assert.equal(s.playerProfile.rankId, topRank.rankId);
  assert.equal(s.playerProfile.rankTitle, topRank.rankTitle);

  // 只读底表零污染硬断言
  assert.equal(JSON.stringify(CITIES_254), CITIES_254_SNAPSHOT, '严禁修改只读 CITIES_254 底表！');
});

const failed = results.filter((r) => !r.ok);
console.log(`\nSPEC-004 测试汇总: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length > 0) {
  process.exit(1);
}
