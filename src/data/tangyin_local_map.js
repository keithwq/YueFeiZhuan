/**
 * SPEC-150: 相州汤阴 · 永和乡局部小舆图拓扑数据（2000×1400）
 * - 精准对齐 assets/map/tangyin_town_map_hd.jpg 实绘七大北宋院落、汤河木桥与北道官道出口
 * - 序章 7 地标沙盒、经典 5 地标兼容轨（village_gate -> tavern）与大地图重返汤阴 100% 同源共用
 */

export const TANGYIN_MAP_DIMENSIONS = Object.freeze({
  width: 2000,
  height: 1400
});

export const TANGYIN_LOCAL_NODES = Object.freeze([
  {
    id: 'cottage',
    settlementBuildingId: 'residence',
    name: '岳家茅舍',
    seal: '家',
    x: 445,
    y: 955,
    hitRadius: 80,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -16 }
  },
  {
    id: 'zhoutong_yard',
    settlementBuildingId: 'barracks',
    name: '周同草堂',
    seal: '武',
    x: 495,
    y: 455,
    hitRadius: 84,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -18 }
  },
  {
    id: 'market',
    settlementBuildingId: 'market_ward',
    name: '汤阴米行',
    seal: '市',
    x: 995,
    y: 630,
    hitRadius: 86,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -18 }
  },
  {
    id: 'tavern',
    settlementBuildingId: 'tangyin_tavern',
    name: '村口老酒肆',
    seal: '酒',
    x: 955,
    y: 1020,
    hitRadius: 84,
    labelPref: { ox: 0, side: 'above' },
    lanternOffset: { dx: 0, dy: -22 }
  },
  {
    id: 'clinic',
    settlementBuildingId: 'tangyin_clinic',
    name: '杏林药铺',
    seal: '医',
    x: 1435,
    y: 950,
    hitRadius: 80,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -14 }
  },
  {
    id: 'smithy',
    settlementBuildingId: 'tangyin_smithy',
    name: '打铁兵器作',
    seal: '锻',
    x: 1545,
    y: 575,
    hitRadius: 82,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 8, dy: -20 }
  },
  {
    id: 'city_gate',
    settlementBuildingId: 'yamen',
    name: '永和私塾 · 戍楼',
    seal: '学',
    x: 1085,
    y: 345,
    hitRadius: 86,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -22 }
  },
  {
    id: 'north_road_exit',
    settlementBuildingId: null,
    isWorldExit: true,
    name: '北道官道',
    seal: '行',
    x: 1480,
    y: 215,
    hitRadius: 74,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -14 }
  }
]);

export const TANGYIN_LOCAL_NODE_MAP = Object.freeze(
  Object.fromEntries(TANGYIN_LOCAL_NODES.map((n) => [n.id, n]))
);

export const TANGYIN_BUILDING_TO_LOCAL_ID = Object.freeze(
  Object.fromEntries(
    TANGYIN_LOCAL_NODES
      .filter((n) => n.settlementBuildingId)
      .map((n) => [n.settlementBuildingId, n.id])
  )
);

/**
 * 将序章经典 5 地标（village_gate）或大地图城镇建筑 ID 统一解析为汤阴局部小舆图节点 ID
 */
export function resolveTangyinLocalNodeId(rawId) {
  if (!rawId) return 'cottage';
  if (rawId === 'village_gate') return 'tavern';
  if (TANGYIN_LOCAL_NODE_MAP[rawId]) return rawId;
  if (TANGYIN_BUILDING_TO_LOCAL_ID[rawId]) return TANGYIN_BUILDING_TO_LOCAL_ID[rawId];
  return 'cottage';
}

export const TANGYIN_LOCAL_EDGES = Object.freeze([
  {
    from: 'cottage',
    to: 'zhoutong_yard',
    terrain: 'lane',
    waypoints: [[455, 705]]
  },
  {
    from: 'cottage',
    to: 'tavern',
    terrain: 'lane',
    waypoints: [[695, 1020]]
  },
  {
    from: 'zhoutong_yard',
    to: 'market',
    terrain: 'lane',
    waypoints: [[745, 535]]
  },
  {
    from: 'zhoutong_yard',
    to: 'city_gate',
    terrain: 'lane',
    waypoints: [[790, 385]]
  },
  {
    from: 'market',
    to: 'tavern',
    terrain: 'lane',
    waypoints: [[975, 825]]
  },
  {
    from: 'market',
    to: 'city_gate',
    terrain: 'lane',
    waypoints: [[1040, 488]]
  },
  {
    from: 'market',
    to: 'smithy',
    terrain: 'lane',
    waypoints: [[1270, 608]]
  },
  {
    from: 'tavern',
    to: 'clinic',
    terrain: 'lane',
    waypoints: [[1195, 995]]
  },
  {
    from: 'clinic',
    to: 'smithy',
    terrain: 'lane',
    waypoints: [[1500, 778]]
  },
  {
    from: 'city_gate',
    to: 'north_road_exit',
    terrain: 'lane',
    waypoints: [[1285, 280]]
  }
]);

const ADJACENCY = (() => {
  const map = {};
  for (const n of TANGYIN_LOCAL_NODES) map[n.id] = [];
  for (const e of TANGYIN_LOCAL_EDGES) {
    if (map[e.from]) map[e.from].push(e.to);
    if (map[e.to]) map[e.to].push(e.from);
  }
  return map;
})();

/**
 * 最短村道寻路（BFS），返回汤阴局部小舆图节点 ID 序列（供步行动画与路径高亮共用）
 */
export function findTangyinLocalPath(fromNodeId, toNodeId) {
  const start = resolveTangyinLocalNodeId(fromNodeId);
  const goal = resolveTangyinLocalNodeId(toNodeId);
  if (start === goal) return [start];

  const queue = [[start]];
  const visited = new Set([start]);

  while (queue.length > 0) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    for (const nxt of ADJACENCY[cur] || []) {
      if (visited.has(nxt)) continue;
      const nextPath = [...path, nxt];
      if (nxt === goal) return nextPath;
      visited.add(nxt);
      queue.push(nextPath);
    }
  }
  return [start, goal];
}
