/**
 * SPEC-101 反假接线自动化验收测试（AC-101-01 .. AC-101-04）
 */
import assert from 'node:assert/strict';
import {
  MAP_DIMENSIONS,
  PHASES_OF_DAY,
  PROSPERITY_STATES,
  REGIONAL_CULTURE_TEMPLATES,
  CORRIDOR_15_NODES,
  CORRIDOR_EDGES,
  WILDERNESS_MICRO_SITES,
  resolveNodeBuildings
} from '../../src/data/corridor_15_nodes.js';
import {
  createWorldState,
  advancePhase,
  planShortestRoute,
  stepTravelOneDay,
  transitionNodeProsperity,
  assertPlayerPresentAtNode
} from '../../src/engine/world_clock_and_travel.js';
import {
  createIntelState,
  getNodeIntelView,
  publishMonthlyDibao,
  revealIntel,
  applySeasonalTide
} from '../../src/engine/intel_fog_and_dibao.js';

export async function runTests({ pass }) {
  // AC-101-01: 15 节点坐标在 2400x2000 内、单连通、三态四时辰均严格满足 3 <= count <= 6
  assert.equal(MAP_DIMENSIONS.width, 2400);
  assert.equal(MAP_DIMENSIONS.height, 2000);
  assert.equal(CORRIDOR_15_NODES.length, 15, '黄金走廊必须精确为 15 个正式据点');
  assert.ok(Object.keys(REGIONAL_CULTURE_TEMPLATES).length >= 6, '必须涵盖五大地域风土与特化模版');

  const nodeIds = new Set(CORRIDOR_15_NODES.map((n) => n.id));
  for (const node of CORRIDOR_15_NODES) {
    assert.ok(node.x >= 0 && node.x <= 2400 && node.y >= 0 && node.y <= 2000, `${node.id} 坐标越界`);
    for (const state of PROSPERITY_STATES) {
      for (const phase of PHASES_OF_DAY) {
        const bldgs = resolveNodeBuildings(node.id, state, phase);
        assert.ok(
          bldgs.length >= 3 && bldgs.length <= 6,
          `${node.id} (${state}/${phase}) 建筑数=${bldgs.length} 违反 3..6 封顶铁律`
        );
        if (state === 'scorched') {
          assert.equal(bldgs.length, 3, `${node.id} 焦土态必须仅存灾后 3 栋`);
        }
      }
    }
  }
  // BFS 验证全图单连通
  const adj = new Map([...nodeIds].map((id) => [id, []]));
  for (const e of CORRIDOR_EDGES) {
    assert.ok(nodeIds.has(e.from) && nodeIds.has(e.to), `边端点非法: ${e.from}-${e.to}`);
    adj.get(e.from).push(e.to);
    adj.get(e.to).push(e.from);
  }
  const visited = new Set(['linan']);
  const q = ['linan'];
  while (q.length) {
    const cur = q.shift();
    for (const nxt of adj.get(cur)) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        q.push(nxt);
      }
    }
  }
  assert.equal(visited.size, 15, '15 节点路网必须全图单连通');
  pass(
    '15 节点风土拓扑与单城封顶 6 栋校验',
    '15 节点均锚定 2400x2000 且单连通，三态四时辰建筑严格 3..6 栋',
    ['AC-101-01']
  );

  // AC-101-02: 肉身按天行脚推进时空、扣体力/盘缠，三条件之一触发荒野单栋微建筑
  const world = createWorldState('1126_jingkang');
  const startDay = world.day;
  const startNode = world.playerLocation.nodeId;
  const targetNode = startNode === 'kaifeng' ? 'xiangyang' : 'kaifeng';
  const route = planShortestRoute(startNode, targetNode, world);
  assert.ok(route.path.length >= 2 && route.totalDays >= 1, '最短路径规划必须有效');

  const travelState = {
    active: true,
    route: route.path,
    segmentIndex: 0,
    daysRemainingInSegment: route.segments[0].days,
    stamina: 100,
    silver: 500
  };
  // 强制暴雪封路/天黑触发荒野微建筑
  world.weather = 'blizzard';
  world.phaseIndex = 3; // night
  const step1 = stepTravelOneDay(world, travelState, () => 0.12);
  assert.ok(travelState.stamina < 100 && travelState.silver < 500, '行脚必须真实扣除体力与盘缠');
  assert.ok(world.day > startDay || world.month > 1, '按天行脚必须推进日期');
  assert.ok(step1.microSiteEncounter, '暴雪夜行必须触发荒野单栋微建筑');
  assert.ok(
    WILDERNESS_MICRO_SITES.some((s) => s.id === step1.microSiteEncounter.site.id),
    '微建筑必须属于 5 类法定荒野微建筑之一'
  );
  // 荒野奇遇绝不瞬移跳程：6 日长途第 1 日遇奇遇后仍须走完剩余日程
  const longWorld = createWorldState('1126_jingkang');
  longWorld.playerLocation = { nodeId: 'kaifeng', inTransit: false };
  const longRoute = planShortestRoute('kaifeng', 'fengling_ferry', longWorld);
  assert.ok(longRoute.totalDays >= 4, '汴京至风陵渡须为多日长途');
  const longTravel = {
    active: true,
    route: longRoute.path,
    segmentIndex: 0,
    daysRemainingInSegment: longRoute.segments[0].days,
    stamina: 100,
    silver: 5
  };
  longWorld.weather = 'blizzard';
  const day1Enc = stepTravelOneDay(longWorld, longTravel, () => 0.1);
  assert.equal(day1Enc.arrived, false, '第 1 日触发荒野奇遇绝不得瞬移抵达终点');
  assert.equal(longTravel.active, true, '触发奇遇后行脚状态须保持激活以继续余程');
  assert.ok(day1Enc.microSiteEncounter, '暴雪首日应触发荒野微建筑');
  let totalSteps = 1;
  longWorld.weather = 'clear';
  while (longTravel.active && totalSteps < 20) {
    if (longTravel.stamina < 20) longTravel.stamina = 60;
    const nxt = stepTravelOneDay(longWorld, longTravel, () => 0.99);
    totalSteps += 1;
    if (nxt.arrived) break;
  }
  assert.equal(longWorld.playerLocation.nodeId, 'fengling_ferry', '走完剩余日程后方抵达风陵渡');
  assert.equal(totalSteps, longRoute.totalDays, `含奇遇全程天数应等于路线规划天数(${longRoute.totalDays})，实际=${totalSteps}`);

  // 体力归零边界不得瞬移
  travelState.stamina = 0;
  const stepExhaust = stepTravelOneDay(world, travelState, () => 0.5);
  assert.ok(stepExhaust.microSiteEncounter && stepExhaust.pausedForRest, '体力耗尽必须就地触发野宿微建筑，严禁瞬移');
  pass(
    '按天肉身行脚与荒野微建筑不瞬移触发',
    `触发微建筑=${step1.microSiteEncounter.site.name}，长途遇奇遇后仍真实走完 ${totalSteps} 日`,
    ['AC-101-02']
  );

  // AC-101-03: 情报迷雾遮蔽敌情 + 跨月《朝廷邸报》 + 斥候/暗桩限时照亮后重回迷雾
  const world1134 = createWorldState('1134_shaoxing');
  const intel = createIntelState(world1134, 'song_yue');
  const fogView = getNodeIntelView(world1134, intel, 'kaifeng');
  assert.equal(fogView.visibility, 'fog', '1134 金伪占领开封对岳飞应为迷雾态');
  assert.equal(fogView.exactTroops, null, '迷雾态严禁泄漏真实敌军兵力');
  assert.equal(fogView.secretPlots, null, '迷雾态严禁泄漏深宫/敌营密谋');

  const clearView = getNodeIntelView(world1134, intel, 'ezhou');
  assert.equal(clearView.visibility, 'clear', '己方鄂州帅司应明牌可见');
  assert.ok(typeof clearView.exactTroops === 'number' && clearView.exactTroops > 0);

  const issue = publishMonthlyDibao(world1134, intel);
  assert.ok(issue.lagDays >= 15 && issue.lagDays <= 30 && issue.headlines.length > 0, '邸报须滞后 15-30 天并含真实头条');

  revealIntel(intel, 'kaifeng', 'fanlou_eavesdrop', 5, {
    note: '伪齐粮队三日后经黄河津渡南运',
    secretPlots: ['秦党密使联络完颜宗弼']
  });
  const litView = getNodeIntelView(world1134, intel, 'kaifeng');
  assert.equal(litView.visibility, 'revealed', '经窃密照亮后应可读出真实敌情');
  assert.ok(typeof litView.exactTroops === 'number' && litView.secretPlots.length > 0);

  // 推进 6 天（24 时辰）后情报过期重新笼罩迷雾
  advancePhase(world1134, 24, intel);
  const expiredView = getNodeIntelView(world1134, intel, 'kaifeng');
  assert.equal(expiredView.visibility, 'fog', '情报过期后必须重新笼罩迷雾');
  pass(
    '《朝廷邸报》滞后与情报迷雾生命周期',
    `滞后=${issue.lagDays}天，照亮后精准显露并在过期后自动恢复迷雾`,
    ['AC-101-03']
  );

  // AC-101-04: 聚落兴衰三态演替 + 季节潮汐 + 严禁跨城远程操作
  const xyBefore = resolveNodeBuildings('xiangyang', world1134.nodes.xiangyang.prosperity, 'night');
  transitionNodeProsperity(world1134, 'xiangyang', 'scorched', '金兵南下焚城');
  const xyScorched = resolveNodeBuildings('xiangyang', world1134.nodes.xiangyang.prosperity, 'night');
  assert.equal(xyScorched.length, 3, '焦土态仅剩 3 栋灾后设施');
  transitionNodeProsperity(world1134, 'xiangyang', 'military_colony', '岳家军收复屯垦');
  const xyMilitary = resolveNodeBuildings('xiangyang', world1134.nodes.xiangyang.prosperity, 'day');
  assert.ok(xyMilitary.some((b) => b.id === 'arsenal_workshop' || b.id === 'military_farm'), '军管屯垦态须长出军屯/军器作院');
  transitionNodeProsperity(world1134, 'xiangyang', 'prosperous', '江汉太平重燃灯火');
  const xyProsperous = resolveNodeBuildings('xiangyang', world1134.nodes.xiangyang.prosperity, 'night');
  assert.ok(xyProsperous.length >= 5 && xyProsperous.length <= 6 && xyBefore.length >= 3);

  const tideReport = applySeasonalTide(world1134);
  assert.ok(tideReport.season && tideReport.pressureChanges.length > 0, '季节潮汐必须真实改变边防态势');

  // 肉身位置铁律：主角在鄂州时禁止跨城操作开封
  world1134.playerLocation = { nodeId: 'ezhou', inTransit: false };
  assert.throws(
    () => assertPlayerPresentAtNode(world1134, 'kaifeng'),
    /肉身|不在当前聚落|跨城/,
    '必须阻断跨城上帝视角操作'
  );
  pass(
    '兴衰三态演替、季节潮汐与肉身在场铁律',
    '襄阳三态建筑实时演替，跨城上帝视角操作被引擎硬拒绝',
    ['AC-101-04']
  );
}
