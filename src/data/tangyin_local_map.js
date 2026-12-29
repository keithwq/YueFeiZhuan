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
    x: 345,
    y: 1145,
    hitRadius: 88,
    labelPref: { ox: 0, side: 'above' },
    lanternOffset: { dx: 0, dy: -16 }
  },
  {
    id: 'zhoutong_yard',
    settlementBuildingId: 'barracks',
    name: '周同草堂',
    seal: '武',
    x: 450,
    y: 425,
    hitRadius: 88,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: -20, dy: -18 }
  },
  {
    id: 'market',
    settlementBuildingId: 'market_ward',
    name: '汤阴米行',
    seal: '市',
    x: 1045,
    y: 745,
    hitRadius: 96,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -14 }
  },
  {
    id: 'tavern',
    settlementBuildingId: 'tangyin_tavern',
    name: '村口老酒肆',
    seal: '酒',
    x: 880,
    y: 1125,
    hitRadius: 84,
    labelPref: { ox: 0, side: 'above' },
    lanternOffset: { dx: 0, dy: -20 }
  },
  {
    id: 'clinic',
    settlementBuildingId: 'tangyin_clinic',
    name: '杏林药铺',
    seal: '医',
    x: 1155,
    y: 1215,
    hitRadius: 86,
    labelPref: { ox: 0, side: 'above' },
    lanternOffset: { dx: 10, dy: -24 }
  },
  {
    id: 'smithy',
    settlementBuildingId: 'tangyin_smithy',
    name: '打铁兵器作',
    seal: '锻',
    x: 1775,
    y: 675,
    hitRadius: 88,
    labelPref: { ox: -10, side: 'below' },
    lanternOffset: { dx: 12, dy: -18 }
  },
  {
    id: 'city_gate',
    settlementBuildingId: 'yamen',
    name: '永和私塾 · 戍楼',
    seal: '学',
    x: 1365,
    y: 450,
    hitRadius: 96,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 50, dy: -24 }
  },
  {
    id: 'north_road_exit',
    settlementBuildingId: null,
    isWorldExit: true,
    name: '北道官道',
    seal: '行',
    x: 1750,
    y: 250,
    hitRadius: 78,
    labelPref: { ox: 0, side: 'below' },
    lanternOffset: { dx: 0, dy: -10 }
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
    to: 'tavern',
    terrain: 'lane',
    waypoints: [[560, 1190], [720, 1125]]
  },
  {
    from: 'tavern',
    to: 'clinic',
    terrain: 'lane',
    waypoints: [[955, 1230], [1055, 1255]]
  },
  {
    from: 'tavern',
    to: 'market',
    terrain: 'lane',
    waypoints: [[765, 1025], [890, 905], [995, 840]]
  },
  {
    from: 'market',
    to: 'zhoutong_yard',
    terrain: 'lane',
    waypoints: [[865, 625], [755, 555], [610, 505]]
  },
  {
    from: 'market',
    to: 'city_gate',
    terrain: 'lane',
    waypoints: [[1210, 660], [1345, 545]]
  },
  {
    from: 'market',
    to: 'smithy',
    terrain: 'lane',
    waypoints: [[1340, 735], [1565, 735]]
  },
  {
    from: 'city_gate',
    to: 'smithy',
    terrain: 'lane',
    waypoints: [[1545, 520], [1650, 610]]
  },
  {
    from: 'clinic',
    to: 'smithy',
    terrain: 'lane',
    waypoints: [[1480, 1145], [1765, 1005], [1710, 940], [1615, 795]]
  },
  {
    from: 'city_gate',
    to: 'north_road_exit',
    terrain: 'lane',
    waypoints: [[1485, 445], [1665, 385], [1720, 325]]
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
