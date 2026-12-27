/**
 * SPEC-101: 时空时钟（年月日+朝昼暮夜四时辰）、按天肉身行脚与聚落三态演替引擎
 */
import {
  CORRIDOR_15_NODES,
  CORRIDOR_EDGES,
  NODE_MAP,
  PHASES_OF_DAY,
  PROSPERITY_STATES,
  WILDERNESS_MICRO_SITES,
  resolveNodeBuildings
} from '../data/corridor_15_nodes.js';
import { isNodeUnlockedInCampaign } from './chronicle_volume_engine.js';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const WEATHER_BY_SEASON = {
  spring: ['clear', 'rainstorm', 'clear', 'mist'],
  summer: ['clear', 'rainstorm', 'clear', 'clear'],
  autumn: ['clear', 'clear', 'windy', 'rainstorm'],
  winter: ['clear', 'blizzard', 'snow', 'blizzard']
};

export function getSeasonForMonth(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function createWorldState(scenarioId = '1134_shaoxing') {
  const is1126 = scenarioId === '1126_jingkang';
  const year = is1126 ? 1126 : 1134;
  const month = is1126 ? 11 : 5;
  const day = 1;

  const nodes = {};
  for (const n of CORRIDOR_15_NODES) {
    const init = n.initialByScenario[scenarioId] || n.initialByScenario['1134_shaoxing'];
    const scenarioName = n.nameByScenario?.[scenarioId] || n.name;
    nodes[n.id] = {
      id: n.id,
      name: scenarioName,
      region: n.region,
      nodeType: n.nodeType,
      culture: n.cultureByScenario?.[scenarioId] || n.culture,
      x: n.x,
      y: n.y,
      faction: init.faction,
      prosperity: init.prosperity,
      troops: init.troops,
      governorId: init.governorId,
      secretPlots: n.id === 'kaifeng' || n.id === 'linan'
        ? [`${scenarioName}深宫密议：暗查主战派兵权动向`]
        : [],
      buildings: resolveNodeBuildings(n.id, init.prosperity, 'day', scenarioId),
      prosperityHistory: []
    };
  }

  return {
    scenarioId,
    year,
    month,
    day,
    totalDaysElapsed: 0,
    phaseIndex: 1, // 0:dawn 1:day 2:dusk 3:night
    phase: PHASES_OF_DAY[1],
    season: getSeasonForMonth(month),
    weather: 'clear',
    playerLocation: {
      nodeId: is1126 ? 'kaifeng' : 'ezhou',
      inTransit: false
    },
    nodes,
    frontierPressure: {
      jinSouthPush: is1126 ? 78 : 62,
      songNorthMomentum: is1126 ? 35 : 54,
      yangtzeDefense: 66
    },
    butterflyEffects: []
  };
}

export function assertPlayerPresentAtNode(worldState, targetNodeId) {
  if (!NODE_MAP[targetNodeId]) {
    throw new Error(`非法聚落节点: ${targetNodeId}`);
  }
  if (worldState.playerLocation.inTransit) {
    throw new Error('肉身正在行脚途中，不可跨城远程操作聚落设施');
  }
  if (worldState.playerLocation.nodeId !== targetNodeId) {
    throw new Error(
      `肉身当前位于 ${worldState.playerLocation.nodeId}，不在当前聚落 ${targetNodeId}，严禁跨城上帝视角操作`
    );
  }
  return true;
}

export function advancePhase(worldState, steps = 1, intelState = null) {
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    worldState.phaseIndex += 1;
    if (worldState.phaseIndex >= PHASES_OF_DAY.length) {
      worldState.phaseIndex = 0;
      worldState.day += 1;
      worldState.totalDaysElapsed += 1;

      // 衰减定时情报有效期
      if (intelState?.revealedByNode) {
        for (const [nid, rec] of Object.entries(intelState.revealedByNode)) {
          rec.remainingDays -= 1;
          if (rec.remainingDays <= 0) {
            delete intelState.revealedByNode[nid];
            events.push({ type: 'intel_expired', nodeId: nid });
          }
        }
      }

      if (worldState.day > 30) {
        worldState.day = 1;
        worldState.month += 1;
        if (worldState.month > 12) {
          worldState.month = 1;
          worldState.year += 1;
        }
        worldState.season = getSeasonForMonth(worldState.month);
        events.push({ type: 'month_rolled', year: worldState.year, month: worldState.month });
      }
      const weatherPool = WEATHER_BY_SEASON[worldState.season] || ['clear'];
      worldState.weather = weatherPool[(worldState.day + worldState.month) % weatherPool.length];
    }
    worldState.phase = PHASES_OF_DAY[worldState.phaseIndex];
  }

  // 刷新全走廊建筑当前时辰开放标记
  for (const node of Object.values(worldState.nodes)) {
    node.buildings = resolveNodeBuildings(node.id, node.prosperity, worldState.phase, worldState.scenarioId);
  }
  return events;
}

export function planShortestRoute(fromNodeId, toNodeId, worldState = null, campaignState = null) {
  if (!NODE_MAP[fromNodeId] || !NODE_MAP[toNodeId]) {
    throw new Error(`路径规划存在未知节点: ${fromNodeId} -> ${toNodeId}`);
  }
  const activeCampaign = campaignState || worldState?._campaign || null;
  if (activeCampaign) {
    const destLock = isNodeUnlockedInCampaign(activeCampaign, toNodeId);
    if (!destLock.unlocked) {
      throw new Error(`据点 ${toNodeId} 当前云雾封卷尚未启封（需进入${destLock.requiredVolumeTitle || '后卷'}）`);
    }
  }
  if (fromNodeId === toNodeId) {
    return { path: [fromNodeId], segments: [], totalDays: 0, estStamina: 0, estSilver: 0 };
  }

  const adj = new Map(CORRIDOR_15_NODES.map((n) => [n.id, []]));
  for (const e of CORRIDOR_EDGES) {
    if (activeCampaign) {
      if (!isNodeUnlockedInCampaign(activeCampaign, e.from).unlocked || !isNodeUnlockedInCampaign(activeCampaign, e.to).unlocked) {
        continue;
      }
    }
    adj.get(e.from).push({ to: e.to, edge: e });
    adj.get(e.to).push({ to: e.from, edge: e });
  }

  const dist = new Map([[fromNodeId, 0]]);
  const prev = new Map();
  const visited = new Set();

  while (visited.size < CORRIDOR_15_NODES.length) {
    let best = null;
    let bestDist = Infinity;
    for (const [nid, d] of dist.entries()) {
      if (!visited.has(nid) && d < bestDist) {
        best = nid;
        bestDist = d;
      }
    }
    if (!best || best === toNodeId) break;
    visited.add(best);

    for (const { to, edge } of adj.get(best)) {
      const weatherPenalty = worldState?.weather === 'blizzard' ? 1 : 0;
      const nd = bestDist + edge.days + weatherPenalty;
      if (nd < (dist.get(to) ?? Infinity)) {
        dist.set(to, nd);
        prev.set(to, { from: best, edge });
      }
    }
  }

  if (!prev.has(toNodeId)) {
    throw new Error(`节点 ${fromNodeId} 与 ${toNodeId} 不可达`);
  }

  const path = [];
  const segments = [];
  let cur = toNodeId;
  while (cur !== fromNodeId) {
    path.unshift(cur);
    const p = prev.get(cur);
    segments.unshift({ from: p.from, to: cur, days: p.edge.days, terrain: p.edge.terrain, weatherRisk: p.edge.weatherRisk });
    cur = p.from;
  }
  path.unshift(fromNodeId);

  const totalDays = segments.reduce((s, seg) => s + seg.days, 0);
  const dailyRoadGuan = 0.05; // 北宋单骑打尖宿店一日约 50 文（0.05 贯）
  return {
    path,
    segments,
    totalDays,
    estStamina: totalDays * 14,
    estSilver: Math.round(totalDays * dailyRoadGuan * 1000) / 1000
  };
}

function pickMicroSite(triggerType, terrain, rng) {
  const candidates = WILDERNESS_MICRO_SITES.filter(
    (s) => s.triggers.includes(triggerType) || s.triggers.includes(terrain)
  );
  const pool = candidates.length ? candidates : WILDERNESS_MICRO_SITES;
  const idx = Math.floor(rng() * pool.length) % pool.length;
  const site = pool[idx];
  const encIdx = Math.floor(rng() * site.encounters.length) % site.encounters.length;
  return {
    triggerType,
    site,
    encounterTitle: site.encounters[encIdx]
  };
}

/**
 * 肉身按天行脚推进一步：严格消耗体力与盘缠，绝不瞬移；满足三条件之一则推门进入荒野微建筑
 */
export function stepTravelOneDay(worldState, travelState, rng = Math.random, intelState = null) {
  if (!travelState?.active || !Array.isArray(travelState.route) || travelState.route.length < 2) {
    return { arrived: true, microSiteEncounter: null, pausedForRest: false };
  }

  worldState.playerLocation.inTransit = true;
  const segIdx = travelState.segmentIndex || 0;
  const fromId = travelState.route[segIdx];
  const toId = travelState.route[segIdx + 1];
  const edge = CORRIDOR_EDGES.find(
    (e) => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)
  ) || { days: 2, terrain: 'plain', weatherRisk: 0.2 };

  // 体力或盘缠耗尽（不足一日 50 文打尖宿资）：禁止瞬移，强制就地野宿触发荒野微建筑
  const dailySilverCost = 0.05;
  if (travelState.stamina <= 0 || travelState.silver < dailySilverCost) {
    advancePhase(worldState, 2, intelState);
    const micro = pickMicroSite('exhausted', edge.terrain, rng);
    return {
      arrived: false,
      pausedForRest: true,
      reason: travelState.stamina <= 0 ? '体力耗尽，就地投宿' : '盘缠见底，沿途打尖',
      microSiteEncounter: micro
    };
  }

  // 消耗一日行脚开销（贯文同尺：50 文 = 0.05 贯）
  const staminaCost = edge.terrain === 'mountain' ? 18 : 14;
  travelState.stamina = Math.max(0, travelState.stamina - staminaCost);
  travelState.silver = Math.max(0, Math.round((travelState.silver - dailySilverCost) * 1000) / 1000);

  const weatherBefore = worldState.weather;
  const phaseBefore = worldState.phaseIndex;
  // 推进一日（4 时辰）
  advancePhase(worldState, 4, intelState);

  // 检查三大荒野微建筑触发条件：1) 暴雪/大雨封路 2) 天黑宿营 3) 奇遇追踪
  let trigger = null;
  if (weatherBefore === 'blizzard' || weatherBefore === 'rainstorm') {
    trigger = weatherBefore;
  } else if (phaseBefore === 3 || rng() < 0.25) {
    trigger = 'night_camp';
  } else if (travelState.trackingQuest || rng() < edge.weatherRisk) {
    trigger = 'quest_track';
  }

  travelState.daysRemainingInSegment = Math.max(0, (travelState.daysRemainingInSegment ?? edge.days) - 1);

  const isFinalArrivalStep = travelState.daysRemainingInSegment <= 0 && segIdx >= travelState.route.length - 2;
  const maxEncountersPerTrip = travelState.maxEncounters ?? 1;
  const alreadyEncountered = (travelState.encounterCount || 0) >= maxEncountersPerTrip;
  if (trigger && !isFinalArrivalStep && !alreadyEncountered) {
    travelState.encounterCount = (travelState.encounterCount || 0) + 1;
    if (travelState.daysRemainingInSegment <= 0 && segIdx < travelState.route.length - 2) {
      travelState.segmentIndex = segIdx + 1;
      worldState.playerLocation.nodeId = toId;
      const nextFrom = travelState.route[travelState.segmentIndex];
      const nextTo = travelState.route[travelState.segmentIndex + 1];
      const nextEdge = CORRIDOR_EDGES.find(
        (e) => (e.from === nextFrom && e.to === nextTo) || (e.from === nextTo && e.to === nextFrom)
      );
      travelState.daysRemainingInSegment = nextEdge ? nextEdge.days : 2;
    }
    const micro = pickMicroSite(trigger, edge.terrain, rng);
    return {
      arrived: false,
      pausedForRest: false,
      currentSegment: { fromId, toId, terrain: edge.terrain },
      microSiteEncounter: micro
    };
  }

  if (travelState.daysRemainingInSegment <= 0) {
    travelState.segmentIndex = segIdx + 1;
    worldState.playerLocation.nodeId = toId;
    if (travelState.segmentIndex >= travelState.route.length - 1) {
      travelState.active = false;
      worldState.playerLocation.inTransit = false;
      return { arrived: true, arrivedNodeId: toId, microSiteEncounter: null, pausedForRest: false };
    }
    const nextFrom = travelState.route[travelState.segmentIndex];
    const nextTo = travelState.route[travelState.segmentIndex + 1];
    const nextEdge = CORRIDOR_EDGES.find(
      (e) => (e.from === nextFrom && e.to === nextTo) || (e.from === nextTo && e.to === nextFrom)
    );
    travelState.daysRemainingInSegment = nextEdge ? nextEdge.days : 2;
  }

  return {
    arrived: false,
    pausedForRest: false,
    currentSegment: { fromId, toId, terrain: edge.terrain },
    microSiteEncounter: null
  };
}

export function transitionNodeProsperity(worldState, nodeId, nextState, reason = '') {
  const node = worldState.nodes[nodeId];
  if (!node) throw new Error(`未知聚落节点: ${nodeId}`);
  if (!PROSPERITY_STATES.includes(nextState)) {
    throw new Error(`非法聚落三态值: ${nextState}`);
  }
  const prevState = node.prosperity;
  node.prosperity = nextState;
  node.buildings = resolveNodeBuildings(nodeId, nextState, worldState.phase, worldState.scenarioId);
  node.prosperityHistory.push({
    date: `${worldState.year}-${String(worldState.month).padStart(2, '0')}-${String(worldState.day).padStart(2, '0')}`,
    from: prevState,
    to: nextState,
    reason
  });
  return node;
}
