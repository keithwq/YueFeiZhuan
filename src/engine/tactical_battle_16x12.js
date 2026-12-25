/**
 * 《岳飞传：千里江山 × 三国志14》16×12 奇偶错行正六角涂色 + 四重平衡兵站引擎
 *
 * 完整对齐 src/ui/tactical_board_16x12.js 全部 import 接口与状态契约：
 *  1. 防游骑偷格 <35% 阈值：敌方涂色格仅在曼哈顿距离 <=2 内有存活敌军且总兵力 >= max(1500, round(troops*0.35)) 时才真正断粮，否则为 harassed_unbroken（不断粮）
 *  2. 随军行粮珠缓冲 fieldRations：步人甲/麻扎刀/神臂弓/铁浮屠/漠北游骑初始 2 珠，背嵬重骑/西夏铁鹞子/拍竿大车船初始 3 珠（大车船江河格 water_self_sufficient）；真断粮先入 ration_buffer 每回合耗 1 珠，期间 100% 满战力零减益
 *  3. 零强制混乱 · 柔和乏粮 exhausted：行粮归零后保留玩家 100% 走位/转向/攻击控制权，严禁强制混乱罚站；仅攻击 -20%、每回合士气 -12（保底 35）、暂停 +5 自然回气；己方供粮涂色格防御 +10%
 *  4. 【因粮于敌】正向翻盘：击溃敌队、摧毁关塞工事、攻破城门或单挑获胜立即 +2 行粮珠、+18 士气，反涂周围 7 枚六角格并返回 foragedFromEnemy: true
 */
import {
  TROOP_TYPES_16X12,
  PASS_FORTIFICATION_SLOTS,
  getPersonageById
} from '../data/personages_combat.js';
import {
  SAN14_SUPPLY_RULES,
  SCENARIO_STARTING_ROSTERS
} from '../data/economy_logistics.js';
import { BATTLE_SCENARIOS } from '../data/world_geography.js';

export const GRID_ROWS = 12;
export const GRID_COLS = 16;

export const TROOP_SAN14_FORMATION_MAP = {
  buren_heavy_infantry: '方圆',
  mazha_shock_infantry: '鱼鳞',
  shenbi_crossbowmen: '雁行',
  beiwei_heavy_cavalry: '锋矢',
  jurchen_tiefutu_cavalry: '铁浮屠',
  xixia_tieyaozi_cavalry: '钩行',
  steppe_light_cavalry: '长蛇',
  paddle_wheel_navy: '楼船'
};

// 边序 0..5 对应 SE, SW, W, NW, NE, E（1-indexed 奇偶错行：偶行右移 +0.5）
const HEX_DELTAS_EVEN = [
  [1, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1]
];
const HEX_DELTAS_ODD = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [0, 1]
];

export function manhattanDist(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
}

export function isValidHex(row, col) {
  return row >= 1 && row <= GRID_ROWS && col >= 1 && col <= GRID_COLS;
}

export function hexKey(row, col) {
  return `${row},${col}`;
}

export function hexPaintIndex(row, col) {
  return (row - 1) * GRID_COLS + (col - 1);
}

export function getHexNeighborAtEdge16x12(row, col, edgeIndex) {
  const deltas = row % 2 === 0 ? HEX_DELTAS_EVEN : HEX_DELTAS_ODD;
  const d = deltas[((edgeIndex % 6) + 6) % 6];
  const nr = row + d[0];
  const nc = col + d[1];
  return isValidHex(nr, nc) ? { row: nr, col: nc } : null;
}

export function getHexNeighbors16x12(row, col) {
  const out = [];
  for (let e = 0; e < 6; e += 1) {
    const nb = getHexNeighborAtEdge16x12(row, col, e);
    if (nb) out.push(nb);
  }
  return out;
}

export function getTile(session, row, col) {
  if (!session?.tiles) return null;
  return session.tiles[hexKey(row, col)] || null;
}

export function getLivingUnits(session, side = null) {
  if (!session?.units) return [];
  return session.units.filter((u) => !u.eliminated && u.troops > 0 && (!side || u.side === side));
}

export function getUnitAt(session, row, col) {
  if (!session?.units) return null;
  return session.units.find((u) => !u.eliminated && u.troops > 0 && u.row === row && u.col === col) || null;
}

export function getActiveFortAt(session, row, col) {
  if (!session?.fortifications) return null;
  return (
    session.fortifications.find(
      (f) =>
        !f.destroyed &&
        !f.detonated &&
        f.durability > 0 &&
        (f.row ?? f.gridRow) === row &&
        (f.col ?? f.gridCol) === col
    ) || null
  );
}

export function getUnitEffectiveRange(session, unit) {
  const def = TROOP_TYPES_16X12[unit?.troopTypeId];
  let base = def?.range || 1;
  const tile = getTile(session, unit.row, unit.col);
  if (tile?.terrain === 'high_ground' && base >= 2) base += 1;
  return base;
}

function isTerrainPaintable(tile) {
  if (!tile) return false;
  return tile.terrain !== 'pass_ridge' && tile.terrain !== 'city_wall';
}

function syncHexPaintArray(session) {
  if (!Array.isArray(session.hexPaint) || session.hexPaint.length !== GRID_ROWS * GRID_COLS) {
    session.hexPaint = new Array(GRID_ROWS * GRID_COLS).fill(null);
  }
  for (let r = 1; r <= GRID_ROWS; r += 1) {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      session.hexPaint[hexPaintIndex(r, c)] = session.hexTerritory[hexKey(r, c)] || null;
    }
  }
}

export function paintHexTerritoryAround(session, side, row, col, paintNeighbors = true) {
  if (!session.hexTerritory) session.hexTerritory = {};
  let painted = 0;
  const targets = [{ row, col }];
  if (paintNeighbors) {
    for (const nb of getHexNeighbors16x12(row, col)) targets.push(nb);
  }
  for (const pt of targets) {
    const tile = getTile(session, pt.row, pt.col);
    if (!isTerrainPaintable(tile)) continue;
    const k = hexKey(pt.row, pt.col);
    if (session.hexTerritory[k] !== side) {
      session.hexTerritory[k] = side;
      painted += 1;
    }
  }
  syncHexPaintArray(session);
  return painted;
}

export function getTerritoryControlSummary(session) {
  let attackerCount = 0;
  let defenderCount = 0;
  let neutralCount = 0;
  let totalPaintable = 0;

  for (let r = 1; r <= GRID_ROWS; r += 1) {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      const tile = getTile(session, r, c);
      if (!isTerrainPaintable(tile)) continue;
      totalPaintable += 1;
      const owner = session?.hexTerritory?.[hexKey(r, c)] || null;
      if (owner === 'attacker') attackerCount += 1;
      else if (owner === 'defender') defenderCount += 1;
      else neutralCount += 1;
    }
  }

  const denom = Math.max(1, totalPaintable);
  return {
    attackerCount,
    defenderCount,
    neutralCount,
    totalPaintable,
    attackerPct: Math.round((attackerCount / denom) * 100),
    defenderPct: Math.round((defenderCount / denom) * 100)
  };
}

function getMoveStepCost(tile, unit) {
  if (!tile) return Infinity;
  if (tile.terrain === 'pass_ridge' || tile.terrain === 'city_wall') return Infinity;
  if (tile.terrain === 'city_gate' && tile.gateDurability > 0 && unit.side === 'attacker') return Infinity;
  if (tile.terrain === 'broken_water') {
    return unit.troopTypeId === 'paddle_wheel_navy' ? 1 : Infinity;
  }
  if (unit.troopTypeId === 'paddle_wheel_navy') {
    if (tile.terrain === 'deep_river' || tile.terrain === 'shallow_river') return 1;
    if (tile.terrain === 'frozen_ice_shallow') return 2;
    return Infinity;
  }
  switch (tile.terrain) {
    case 'plain':
    case 'pass_fort_slot':
    case 'city_gate':
      return 1;
    case 'high_ground':
    case 'frozen_ice_shallow':
      return 1.5;
    case 'frozen_ice_deep':
      return 1.5;
    case 'shallow_river':
      return 2;
    case 'deep_river':
      return 2.5; // 陆军乘竹木浮筏缓渡
    default:
      return 1;
  }
}

export function computeReachableGrids(session, unitId) {
  const result = new Map();
  const unit = session?.units?.find((u) => u.id === unitId && !u.eliminated && u.troops > 0);
  if (!unit || unit.immobilizedTurns > 0) return result;

  const def = TROOP_TYPES_16X12[unit.troopTypeId];
  const budget = def?.move || 4;
  const startKey = hexKey(unit.row, unit.col);
  const startPath = [{ row: unit.row, col: unit.col }];
  result.set(startKey, { row: unit.row, col: unit.col, cost: 0, path: startPath });

  const frontier = [{ row: unit.row, col: unit.col, cost: 0, path: startPath }];
  while (frontier.length > 0) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const nb of getHexNeighbors16x12(cur.row, cur.col)) {
      const tile = getTile(session, nb.row, nb.col);
      if (!tile) continue;
      const occ = getUnitAt(session, nb.row, nb.col);
      if (occ && occ.side !== unit.side) continue;
      const fort = getActiveFortAt(session, nb.row, nb.col);
      if (fort && fort.side !== unit.side) continue;

      const step = getMoveStepCost(tile, unit);
      if (!Number.isFinite(step)) continue;
      const nextCost = cur.cost + step;
      if (nextCost > budget + 1e-6) continue;

      const nk = hexKey(nb.row, nb.col);
      const prev = result.get(nk);
      if (!prev || nextCost < prev.cost - 1e-6) {
        const nextPath = [...cur.path, { row: nb.row, col: nb.col }];
        result.set(nk, { row: nb.row, col: nb.col, cost: nextCost, path: nextPath });
        frontier.push({ row: nb.row, col: nb.col, cost: nextCost, path: nextPath });
      }
    }
  }

  return result;
}

function directionBetween(r1, c1, r2, c2) {
  const dr = r2 - r1;
  const dc = c2 - c1;
  if (Math.abs(dr) >= Math.abs(dc)) return dr < 0 ? 'N' : 'S';
  return dc < 0 ? 'W' : 'E';
}

const OPPOSITE_DIR = { N: 'S', S: 'N', E: 'W', W: 'E' };

export function computeRelativeAttackArc(attacker, defender) {
  const incomingDir = directionBetween(attacker.row, attacker.col, defender.row, defender.col);
  const defFacing = defender.facing || 'N';
  if (incomingDir === defFacing) {
    return { arc: 'rear', multiplier: 1.65 };
  }
  if (incomingDir === OPPOSITE_DIR[defFacing]) {
    return { arc: 'front', multiplier: 1.0 };
  }
  return { arc: 'flank', multiplier: 1.35 };
}

function getEnemyTroopsNearHex(session, enemySide, row, col, radius = SAN14_SUPPLY_RULES.raiderManhattanRadius) {
  let total = 0;
  for (const e of getLivingUnits(session, enemySide)) {
    if (manhattanDist(e.row, e.col, row, col) <= radius) {
      total += e.troops;
    }
  }
  return total;
}

function collectSupplyAnchors(session, side) {
  const anchors = new Set();
  const baseRow = side === 'attacker' ? 1 : GRID_ROWS;
  for (let c = 1; c <= GRID_COLS; c += 1) {
    const t = getTile(session, baseRow, c);
    if (isTerrainPaintable(t)) anchors.add(hexKey(baseRow, c));
  }
  for (const fort of session.fortifications || []) {
    if (fort.destroyed || fort.durability <= 0) continue;
    if (fort.side === side && fort.fortId === 'yangma_fortress') {
      anchors.add(hexKey(fort.row ?? fort.gridRow, fort.col ?? fort.gridCol));
    }
  }
  for (let r = 1; r <= GRID_ROWS; r += 1) {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      const t = getTile(session, r, c);
      if (t?.terrain === 'city_gate' && session.hexTerritory?.[hexKey(r, c)] === side) {
        anchors.add(hexKey(r, c));
      }
    }
  }
  return anchors;
}

/**
 * 《三国志14》四重平衡兵站线实时评估：
 * - 车船在江河格 => water_self_sufficient
 * - 敌方涂色格周边 2 格敌军总兵力 >= max(1500, round(unit.troops * 0.35)) 才真正阻断
 * - 否则仅视作游骑袭扰 harassed_unbroken（不断粮）
 * - 真断粮时若有 fieldRations > 0 => ration_buffer（100% 满战力零减益）
 * - fieldRations === 0 => exhausted（不强制混乱，仅攻-20%、每回合士气-12保底35、暂停回气）
 */
export function evaluateSan14SupplyLines(session) {
  if (!session) return session;
  if (!session.hexTerritory) session.hexTerritory = {};
  syncHexPaintArray(session);

  const anchorsCache = {
    attacker: collectSupplyAnchors(session, 'attacker'),
    defender: collectSupplyAnchors(session, 'defender')
  };

  for (const unit of getLivingUnits(session)) {
    const tile = getTile(session, unit.row, unit.col);
    const enemySide = unit.side === 'attacker' ? 'defender' : 'attacker';
    const isWaterTile = tile && (tile.terrain === 'shallow_river' || tile.terrain === 'deep_river' || tile.terrain === 'broken_water');

    if (unit.troopTypeId === 'paddle_wheel_navy' && isWaterTile) {
      unit.supplyStatus = 'water_self_sufficient';
      unit.supplyPath = [{ row: unit.row, col: unit.col }];
      unit.supplyHarassedBy = 0;
      continue;
    }

    const anchors = anchorsCache[unit.side] || new Set();
    const blockThreshold = Math.max(
      SAN14_SUPPLY_RULES.raiderBlockMinTroops,
      Math.round(unit.troops * SAN14_SUPPLY_RULES.raiderBlockRatio)
    );

    const startKey = hexKey(unit.row, unit.col);
    const visited = new Map(); // key -> { harassed, parent }
    const queue = [{ row: unit.row, col: unit.col, harassed: false }];
    visited.set(startKey, { harassed: false, parent: null });

    let foundKey = null;
    let foundHarassed = false;

    while (queue.length > 0) {
      const cur = queue.shift();
      const ck = hexKey(cur.row, cur.col);
      if (anchors.has(ck)) {
        foundKey = ck;
        foundHarassed = cur.harassed;
        break;
      }

      for (const nb of getHexNeighbors16x12(cur.row, cur.col)) {
        const nk = hexKey(nb.row, nb.col);
        const nt = getTile(session, nb.row, nb.col);
        if (!isTerrainPaintable(nt)) continue;

        const owner = session.hexTerritory[nk] || null;
        let stepHarassed = cur.harassed;

        if (owner === enemySide) {
          const enemyStrength = getEnemyTroopsNearHex(session, enemySide, nb.row, nb.col);
          if (enemyStrength >= blockThreshold) {
            continue; // 重兵驻守的敌方涂色格真正断粮
          }
          stepHarassed = true; // 游骑偷格 <35% 阈值，仅袭扰不断粮
        }

        const prev = visited.get(nk);
        if (!prev || (prev.harassed && !stepHarassed)) {
          visited.set(nk, { harassed: stepHarassed, parent: ck });
          if (!stepHarassed) {
            queue.unshift({ row: nb.row, col: nb.col, harassed: false });
          } else {
            queue.push({ row: nb.row, col: nb.col, harassed: true });
          }
        }
      }
    }

    if (foundKey) {
      const path = [];
      let trace = foundKey;
      while (trace) {
        const [r, c] = trace.split(',').map(Number);
        path.push({ row: r, col: c });
        trace = visited.get(trace)?.parent || null;
      }
      path.reverse();
      unit.supplyPath = path;
      unit.supplyStatus = foundHarassed ? 'harassed_unbroken' : 'supplied';
      unit.supplyHarassedBy = foundHarassed ? 1 : 0;
    } else {
      unit.supplyPath = [];
      unit.supplyStatus = (unit.fieldRations ?? 0) > 0 ? 'ration_buffer' : 'exhausted';
    }
  }

  return session;
}

export function triggerForageFromEnemy(session, unit, targetRow, targetCol, reasonLabel = '因粮于敌') {
  if (!unit || unit.eliminated) return { foragedFromEnemy: false, paintedCount: 0 };
  const maxR = unit.maxFieldRations || 2;
  unit.fieldRations = Math.min(maxR, (unit.fieldRations ?? 0) + SAN14_SUPPLY_RULES.forageRationBonus);
  unit.morale = Math.min(100, (unit.morale ?? 80) + SAN14_SUPPLY_RULES.forageMoraleBonus);
  const paintedCount = paintHexTerritoryAround(session, unit.side, targetRow, targetCol, true);
  evaluateSan14SupplyLines(session);
  pushBattleLog(
    session,
    `【${reasonLabel}】${unit.commanderName}（${unit.name}）回补行粮 +${SAN14_SUPPLY_RULES.forageRationBonus} 珠（当前 ${unit.fieldRations}/${maxR}）、士气 +${SAN14_SUPPLY_RULES.forageMoraleBonus}，反涂周边 ${paintedCount} 枚六角格！`
  );
  return { foragedFromEnemy: true, paintedCount, fieldRations: unit.fieldRations, morale: unit.morale };
}

function pushBattleLog(session, text) {
  if (!Array.isArray(session.battleLog)) session.battleLog = [];
  session.battleLog.push(`第${session.turn}回合：${text}`);
  if (session.battleLog.length > 60) session.battleLog.splice(0, session.battleLog.length - 60);
}

function buildTerrainTiles(battlefieldType) {
  const tiles = {};
  for (let r = 1; r <= GRID_ROWS; r += 1) {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      tiles[hexKey(r, c)] = {
        row: r,
        col: c,
        terrain: 'plain',
        hazard: null,
        hazardTurns: 0,
        gateDurability: 0
      };
    }
  }

  const fortifications = [];

  if (battlefieldType === 'mountain_pass_fortress_16x12') {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      if (c <= 4 || c >= 13) {
        tiles[hexKey(6, c)].terrain = 'pass_ridge';
      } else if (c === 5 || c === 7 || c === 8 || c === 10 || c === 11) {
        tiles[hexKey(6, c)].terrain = 'pass_fort_slot';
      } else {
        tiles[hexKey(6, c)].terrain = 'high_ground';
      }
      if (c <= 3 || c >= 14) {
        tiles[hexKey(5, c)].terrain = 'high_ground';
        tiles[hexKey(7, c)].terrain = 'high_ground';
      }
    }
    const slotCols = [5, 7, 8, 10, 11];
    PASS_FORTIFICATION_SLOTS.forEach((slotDef, idx) => {
      fortifications.push({
        slotIndex: slotDef.slotIndex,
        fortId: slotDef.fortId,
        name: slotDef.name,
        side: 'defender',
        row: 6,
        col: slotCols[idx],
        gridRow: 6,
        gridCol: slotCols[idx],
        durability: slotDef.maxDurability,
        maxDurability: slotDef.maxDurability,
        atk: slotDef.atk,
        range: slotDef.range,
        destroyed: false,
        detonated: false
      });
    });
  } else if (battlefieldType === 'river_crossing_16x12') {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      tiles[hexKey(5, c)].terrain = c >= 7 && c <= 10 ? 'shallow_river' : 'deep_river';
      tiles[hexKey(6, c)].terrain = 'deep_river';
      tiles[hexKey(7, c)].terrain = 'deep_river';
      tiles[hexKey(8, c)].terrain = c >= 6 && c <= 11 ? 'shallow_river' : 'deep_river';
    }
    tiles[hexKey(9, 7)].terrain = 'high_ground';
    tiles[hexKey(9, 10)].terrain = 'high_ground';
  } else if (battlefieldType === 'frozen_river_16x12') {
    for (let c = 1; c <= GRID_COLS; c += 1) {
      tiles[hexKey(5, c)].terrain = 'frozen_ice_shallow';
      tiles[hexKey(6, c)].terrain = 'frozen_ice_deep';
      tiles[hexKey(7, c)].terrain = 'frozen_ice_deep';
      tiles[hexKey(8, c)].terrain = 'frozen_ice_shallow';
    }
    tiles[hexKey(10, 5)].terrain = 'high_ground';
    tiles[hexKey(10, 11)].terrain = 'high_ground';
  } else {
    // walled_prefecture_siege_16x12
    for (let c = 1; c <= GRID_COLS; c += 1) {
      if (c === 7 || c === 8 || c === 9) {
        tiles[hexKey(8, c)].terrain = 'city_gate';
        tiles[hexKey(8, c)].gateDurability = 360;
      } else {
        tiles[hexKey(8, c)].terrain = 'city_wall';
      }
      if (c === 4 || c === 13) {
        tiles[hexKey(7, c)].terrain = 'high_ground';
      }
    }
    fortifications.push({
      slotIndex: 1,
      fortId: 'yangma_fortress',
      name: '外郭羊马塞',
      side: 'defender',
      row: 9,
      col: 5,
      gridRow: 9,
      gridCol: 5,
      durability: 380,
      maxDurability: 380,
      atk: 0,
      range: 0,
      destroyed: false,
      detonated: false
    });
    fortifications.push({
      slotIndex: 2,
      fortId: 'shenbi_crossbow_tower',
      name: '角楼强弩台',
      side: 'defender',
      row: 9,
      col: 12,
      gridRow: 9,
      gridCol: 12,
      durability: 320,
      maxDurability: 320,
      atk: 72,
      range: 3,
      destroyed: false,
      detonated: false
    });
  }

  return { tiles, fortifications };
}

function hydrateUnit(spec, side, playerSide) {
  const def = TROOP_TYPES_16X12[spec.troopTypeId] || TROOP_TYPES_16X12.buren_heavy_infantry;
  const cmd = getPersonageById(spec.commanderId) || { id: spec.commanderId, name: spec.commanderName || '主将', stats: { command: 84, martial: 82, intellect: 76 } };
  const strat = getPersonageById(spec.strategistId) || { id: spec.strategistId, name: '随营军师', stats: { intellect: 78 } };
  const van = getPersonageById(spec.vanguardId) || { id: spec.vanguardId, name: cmd.name, stats: { martial: 86 } };
  const maxFieldRations = def.maxFieldRations || SAN14_SUPPLY_RULES.defaultMaxFieldRations;

  return {
    id: spec.id,
    name: spec.name,
    side,
    troopTypeId: def.id,
    troopName: def.name,
    commanderId: cmd.id,
    commanderName: cmd.name,
    commanderStats: {
      command: cmd.stats?.command ?? 84,
      martial: cmd.stats?.martial ?? 82,
      intellect: cmd.stats?.intellect ?? 76,
      politics: cmd.stats?.politics ?? 70,
      charisma: cmd.stats?.charisma ?? 80
    },
    strategistId: strat.id,
    strategistName: strat.name,
    strategistIntellect: strat.stats?.intellect ?? 78,
    vanguardId: van.id,
    vanguardName: van.name,
    vanguardMartial: van.stats?.martial ?? 85,
    vanguardDefeated: false,
    row: spec.row,
    col: spec.col,
    facing: spec.facing || (side === 'attacker' ? 'S' : 'N'),
    troops: spec.troops || 5500,
    maxTroops: spec.troops || 5500,
    morale: spec.morale ?? 92,
    fieldRations: maxFieldRations,
    maxFieldRations,
    supplyStatus: 'supplied',
    supplyPath: [],
    supplyHarassedBy: 0,
    hasMoved: false,
    hasActed: false,
    runupGrids: 0,
    status: 'normal',
    immobilizedTurns: 0,
    eliminated: false,
    controllableByPlayer: side === playerSide
  };
}

export function createTacticalBattleSession(scenarioKeyOrOpts = 'xianrenguan_pass') {
  const key = typeof scenarioKeyOrOpts === 'string'
    ? scenarioKeyOrOpts
    : (scenarioKeyOrOpts?.scenarioKey || 'xianrenguan_pass');
  const scenario = BATTLE_SCENARIOS.find((s) => s.key === key) || BATTLE_SCENARIOS[0];
  const battlefieldType = (typeof scenarioKeyOrOpts === 'object' && scenarioKeyOrOpts.battlefieldType)
    ? scenarioKeyOrOpts.battlefieldType
    : scenario.battlefieldType;
  const playerSide = (typeof scenarioKeyOrOpts === 'object' && scenarioKeyOrOpts.playerSide)
    ? scenarioKeyOrOpts.playerSide
    : scenario.playerSide;

  const { tiles, fortifications } = buildTerrainTiles(battlefieldType);
  const roster = SCENARIO_STARTING_ROSTERS[scenario.key] || SCENARIO_STARTING_ROSTERS.xianrenguan_pass;

  const units = [
    ...roster.defender.map((u) => hydrateUnit(u, 'defender', playerSide)),
    ...roster.attacker.map((u) => hydrateUnit(u, 'attacker', playerSide))
  ];

  const session = {
    battleId: `bat_${scenario.key}_${Date.now()}`,
    scenarioKey: scenario.key,
    turn: 1,
    maxTurns: 20,
    status: 'ongoing',
    winnerSide: null,
    playerSide,
    playerCommandRank: '正二品 · 宣抚使',
    commandAuthority: { label: '节制全军（直辖四营）' },
    projection: {
      locationName: scenario.locationName,
      title: scenario.title,
      battlefieldType,
      worldX: scenario.worldX,
      worldY: scenario.worldY,
      yearLabel: scenario.yearLabel
    },
    flags: {
      defenderHasPilipaoBlueprint: true,
      attackerHasPilipaoBlueprint: false
    },
    tiles,
    fortifications,
    hexTerritory: {},
    hexPaint: new Array(GRID_ROWS * GRID_COLS).fill(null),
    units,
    battleLog: []
  };

  // 初始化攻方 1..2 行、守方 11..12 行及主阵周边连通涂色，确保开局粮道畅通
  for (let c = 1; c <= GRID_COLS; c += 1) {
    for (let r = 1; r <= 2; r += 1) {
      if (isTerrainPaintable(getTile(session, r, c))) session.hexTerritory[hexKey(r, c)] = 'attacker';
    }
    for (let r = 11; r <= 12; r += 1) {
      if (isTerrainPaintable(getTile(session, r, c))) session.hexTerritory[hexKey(r, c)] = 'defender';
    }
  }
  for (const fort of fortifications) {
    paintHexTerritoryAround(session, fort.side, fort.row, fort.col, true);
  }
  for (const u of units) {
    // 沿本阵至单位连线初步涂色，避免开局因山隘隔断直接误报断粮
    const anchorRow = u.side === 'attacker' ? 2 : 11;
    const step = u.row >= anchorRow ? 1 : -1;
    for (let rr = anchorRow; rr !== u.row; rr += step) {
      const t = getTile(session, rr, u.col);
      if (isTerrainPaintable(t)) session.hexTerritory[hexKey(rr, u.col)] = u.side;
    }
    paintHexTerritoryAround(session, u.side, u.row, u.col, true);
  }
  // 若攻守涂色相邻覆盖关门，守方保留门内控权
  if (battlefieldType === 'walled_prefecture_siege_16x12') {
    for (const c of [7, 8, 9]) {
      session.hexTerritory[hexKey(8, c)] = 'defender';
    }
  }

  evaluateSan14SupplyLines(session);
  pushBattleLog(session, `【${scenario.title}】开战！${scenario.summary}`);
  return session;
}

export function moveTacticalUnit(session, { unitId, toRow, toCol, newFacing = null }) {
  const unit = session.units.find((u) => u.id === unitId && !u.eliminated && u.troops > 0);
  if (!unit) throw new Error('未找到存活的行动建制营');
  if (unit.hasMoved) throw new Error(`${unit.name} 本回合已机动过`);
  if (unit.immobilizedTurns > 0) throw new Error(`${unit.name} 被斩断马足定身，无法移动`);
  if (getUnitAt(session, toRow, toCol)) throw new Error('目标六角格已有部队驻守');

  const reachable = computeReachableGrids(session, unitId);
  const dest = reachable.get(hexKey(toRow, toCol));
  if (!dest) throw new Error(`目标格 (${toRow},${toCol}) 超出本营机动范围`);

  const beforeCut = new Set(
    getLivingUnits(session, unit.side === 'attacker' ? 'defender' : 'attacker')
      .filter((e) => e.supplyStatus === 'ration_buffer' || e.supplyStatus === 'exhausted')
      .map((e) => e.id)
  );

  const prevRow = unit.row;
  const prevCol = unit.col;
  let paintedCount = 0;
  for (const step of dest.path) {
    paintedCount += paintHexTerritoryAround(session, unit.side, step.row, step.col, false);
  }
  paintedCount += paintHexTerritoryAround(session, unit.side, toRow, toCol, true);

  unit.row = toRow;
  unit.col = toCol;
  unit.runupGrids = Math.max(0, dest.path.length - 1);
  unit.facing = newFacing || directionBetween(prevRow, prevCol, toRow, toCol);
  unit.hasMoved = true;

  evaluateSan14SupplyLines(session);

  const enemySide = unit.side === 'attacker' ? 'defender' : 'attacker';
  let newlyCutEnemyCount = 0;
  for (const e of getLivingUnits(session, enemySide)) {
    if (!beforeCut.has(e.id) && (e.supplyStatus === 'ration_buffer' || e.supplyStatus === 'exhausted')) {
      newlyCutEnemyCount += 1;
    }
  }

  pushBattleLog(
    session,
    `${unit.commanderName}（${unit.name}）机动至 (${toRow},${toCol})，助跑 ${unit.runupGrids} 格，涂色 +${paintedCount} 格${newlyCutEnemyCount > 0 ? `，截断 ${newlyCutEnemyCount} 支敌营粮道！` : '。'}`
  );

  return {
    unitId: unit.id,
    row: toRow,
    col: toCol,
    facing: unit.facing,
    runupGrids: unit.runupGrids,
    paintedCount,
    newlyCutEnemyCount
  };
}

function checkBattleVictory(session) {
  const atkAlive = getLivingUnits(session, 'attacker').length;
  const defAlive = getLivingUnits(session, 'defender').length;
  if (atkAlive === 0) {
    session.status = 'finished';
    session.winnerSide = 'defender';
    pushBattleLog(session, '守方全歼进犯之敌，大获全胜！');
  } else if (defAlive === 0) {
    session.status = 'finished';
    session.winnerSide = 'attacker';
    pushBattleLog(session, '攻方破阵克敌，大获全胜！');
  } else if (session.turn > session.maxTurns) {
    session.status = 'finished';
    const atkTroops = getLivingUnits(session, 'attacker').reduce((s, u) => s + u.troops, 0);
    const defTroops = getLivingUnits(session, 'defender').reduce((s, u) => s + u.troops, 0);
    session.winnerSide = defTroops >= atkTroops ? 'defender' : 'attacker';
    pushBattleLog(session, `二十回合已满，按兵力胜负判定：${session.winnerSide === 'defender' ? '守方' : '攻方'}胜！`);
  }
}

export function executeTacticalAttack(session, { attackerId, targetUnitId, useFireOilArrow = false }) {
  const attacker = session.units.find((u) => u.id === attackerId && !u.eliminated && u.troops > 0);
  const defender = session.units.find((u) => u.id === targetUnitId && !u.eliminated && u.troops > 0);
  if (!attacker || !defender) throw new Error('攻击或受击建制营无效');
  if (attacker.hasActed) throw new Error(`${attacker.name} 本回合已发动过攻击`);

  const dist = manhattanDist(attacker.row, attacker.col, defender.row, defender.col);
  const maxRange = getUnitEffectiveRange(session, attacker);
  if (dist > maxRange) throw new Error(`超出射程（当前距离 ${dist}，最大射程 ${maxRange}）`);

  evaluateSan14SupplyLines(session);

  const atkDef = TROOP_TYPES_16X12[attacker.troopTypeId] || TROOP_TYPES_16X12.buren_heavy_infantry;
  const defDef = TROOP_TYPES_16X12[defender.troopTypeId] || TROOP_TYPES_16X12.buren_heavy_infantry;
  const arc = computeRelativeAttackArc(attacker, defender);
  const defTile = getTile(session, defender.row, defender.col);
  const specialEffects = [];

  attacker.facing = directionBetween(attacker.row, attacker.col, defender.row, defender.col);

  let rawAtk =
    (atkDef.atk + (attacker.commanderStats.command * 0.42 + attacker.commanderStats.martial * 0.25)) *
    (0.65 + 0.35 * (attacker.morale / 100)) *
    Math.pow(attacker.troops / 5000, 0.45);

  // 乏粮柔和减益（仅 -20%，绝不混乱罚站）
  if (attacker.supplyStatus === 'exhausted') {
    rawAtk *= SAN14_SUPPLY_RULES.exhaustedAttackMultiplier;
    specialEffects.push('exhausted_soft_penalty_minus_20pct');
  }

  let effectiveArmor = defDef.armor || 0.4;
  if (atkDef.antiCavalryPierce && defDef.category === 'cavalry') {
    effectiveArmor *= 0.40;
    defender.immobilizedTurns = Math.max(defender.immobilizedTurns, 1);
    rawAtk *= 1.28;
    specialEffects.push('mazha_chop_horse_legs_armor_pierce_and_pin');
  }

  if (atkDef.category === 'cavalry' && (attacker.runupGrids || 0) >= 2) {
    rawAtk *= 1.26;
    specialEffects.push('cavalry_full_runup_charge');
  }

  if (attacker.troopTypeId === 'paddle_wheel_navy' && (defTile?.terrain === 'shallow_river' || defTile?.terrain === 'deep_river')) {
    rawAtk *= 1.38;
    specialEffects.push(`paddle_wheel_ram_drown_${defender.troopTypeId}`);
  }

  if (useFireOilArrow) {
    rawAtk *= 1.28;
    attacker.morale = Math.max(10, attacker.morale - 20);
    if (defTile) {
      defTile.hazard = 'fire_sea';
      defTile.hazardTurns = 2;
    }
    specialEffects.push('fire_oil_arrow');
  }

  let rawDef = defDef.def + defender.commanderStats.command * 0.30 + effectiveArmor * 36;
  // 己方供粮涂色格防御 +10%
  const defOnOwnPaint = session.hexTerritory?.[hexKey(defender.row, defender.col)] === defender.side;
  const defSupplied = defender.supplyStatus === 'supplied' || defender.supplyStatus === 'water_self_sufficient';
  if (defOnOwnPaint && defSupplied) {
    rawDef *= SAN14_SUPPLY_RULES.suppliedPaintedDefenseMultiplier;
    specialEffects.push('supplied_painted_hex_def_plus_10pct');
  }

  const totalLossToDefender = Math.max(
    180,
    Math.min(defender.troops, Math.round((rawAtk / Math.max(42, rawDef)) * 860 * arc.multiplier))
  );

  let counterDamageToAttacker = 0;
  if (dist === 1 && defender.troops - totalLossToDefender > 0 && defender.status !== 'disordered') {
    counterDamageToAttacker = Math.max(80, Math.round(totalLossToDefender * 0.24));
    attacker.troops = Math.max(1, attacker.troops - counterDamageToAttacker);
  }

  defender.troops = Math.max(0, defender.troops - totalLossToDefender);
  defender.morale = Math.max(15, defender.morale - Math.round(arc.multiplier * 7));
  attacker.hasActed = true;

  let foragedFromEnemy = false;
  if (defender.troops <= 0) {
    defender.eliminated = true;
    const fRes = triggerForageFromEnemy(session, attacker, defender.row, defender.col, '因粮于敌·击溃敌营');
    foragedFromEnemy = fRes.foragedFromEnemy;
  }

  pushBattleLog(
    session,
    `${attacker.commanderName} 攻击 ${defender.commanderName}（${arc.arc.toUpperCase()} ${arc.multiplier}x），斩获 ${totalLossToDefender} 人（反伤 ${counterDamageToAttacker}）。`
  );

  checkBattleVictory(session);

  return {
    attackerId: attacker.id,
    targetUnitId: defender.id,
    arc: arc.arc,
    arcMultiplier: arc.multiplier,
    totalLossToDefender,
    counterDamageToAttacker,
    specialEffects,
    foragedFromEnemy,
    targetEliminated: defender.eliminated
  };
}

export function attackFortificationOrGate(session, { attackerId, targetRow, targetCol }) {
  const attacker = session.units.find((u) => u.id === attackerId && !u.eliminated && u.troops > 0);
  if (!attacker) throw new Error('未找到攻城建制营');
  if (attacker.hasActed) throw new Error(`${attacker.name} 本回合已行动`);

  const tile = getTile(session, targetRow, targetCol);
  const fort = getActiveFortAt(session, targetRow, targetCol);
  if (!fort && !(tile?.terrain === 'city_gate' && tile.gateDurability > 0)) {
    throw new Error('目标格没有可破坏的敌方工事或城门');
  }

  const atkDef = TROOP_TYPES_16X12[attacker.troopTypeId] || TROOP_TYPES_16X12.buren_heavy_infantry;
  let structDamage = Math.round(115 + atkDef.atk * 0.9 + attacker.commanderStats.martial * 0.7);
  if (attacker.supplyStatus === 'exhausted') structDamage = Math.round(structDamage * SAN14_SUPPLY_RULES.exhaustedAttackMultiplier);

  attacker.hasActed = true;
  let remainingDurability = 0;
  let destroyed = false;
  let breached = false;
  let foragedFromEnemy = false;

  if (fort) {
    fort.durability = Math.max(0, fort.durability - structDamage);
    remainingDurability = fort.durability;
    if (fort.durability <= 0) {
      fort.destroyed = true;
      destroyed = true;
      const fRes = triggerForageFromEnemy(session, attacker, targetRow, targetCol, `破塞夺粮·${fort.name}`);
      foragedFromEnemy = fRes.foragedFromEnemy;
    }
  } else if (tile?.terrain === 'city_gate') {
    tile.gateDurability = Math.max(0, tile.gateDurability - structDamage);
    remainingDurability = tile.gateDurability;
    if (tile.gateDurability <= 0) {
      breached = true;
      const fRes = triggerForageFromEnemy(session, attacker, targetRow, targetCol, '破门夺粮·州城瓮门');
      foragedFromEnemy = fRes.foragedFromEnemy;
    }
  }

  pushBattleLog(session, `${attacker.commanderName} 攻坚 (${targetRow},${targetCol}) 造成 ${structDamage} 破坏，余耐久 ${remainingDurability}。`);
  return { structDamage, remainingDurability, destroyed, breached, foragedFromEnemy };
}

export function detonateFireOilTrap(session, { slotIndex }) {
  const fort = (session.fortifications || []).find((f) => f.slotIndex === slotIndex && !f.destroyed && !f.detonated);
  if (!fort) throw new Error('九龙猛火油暗道不可用或已引爆');

  fort.detonated = true;
  fort.destroyed = true;
  fort.durability = 0;

  const fr = fort.row ?? fort.gridRow;
  const fc = fort.col ?? fort.gridCol;
  const impacted = [{ row: fr, col: fc }, ...getHexNeighbors16x12(fr, fc)];
  let totalBurnDamage = 0;

  for (const pt of impacted) {
    const t = getTile(session, pt.row, pt.col);
    if (t) {
      t.hazard = 'fire_sea';
      t.hazardTurns = 3;
    }
    const u = getUnitAt(session, pt.row, pt.col);
    if (u && u.side !== fort.side) {
      const dmg = Math.min(u.troops, 1600);
      u.troops -= dmg;
      u.morale = Math.max(20, u.morale - 18);
      totalBurnDamage += dmg;
      if (u.troops <= 0) u.eliminated = true;
    }
  }

  pushBattleLog(session, `第${slotIndex}槽【九龙猛火油暗道】引爆！${impacted.length} 格化为火海，焚伤敌军 ${totalBurnDamage} 人！`);
  checkBattleVictory(session);
  return { affectedTileCount: impacted.length, totalBurnDamage };
}

export function executePilipaoIceBombard(session, { centerRow, centerCol }) {
  const target = getTile(session, centerRow, centerCol);
  if (!target || !['frozen_ice_shallow', 'frozen_ice_deep'].includes(target.terrain)) {
    throw new Error('请选择结冰河面格执行霹雳炮破冰轰击');
  }

  const group = [{ row: centerRow, col: centerCol }, ...getHexNeighbors16x12(centerRow, centerCol)];
  const brokenTiles = [];
  let totalDrownedTroops = 0;

  for (const pt of group) {
    const t = getTile(session, pt.row, pt.col);
    if (!t || !['frozen_ice_shallow', 'frozen_ice_deep'].includes(t.terrain)) continue;
    t.terrain = 'broken_water';
    brokenTiles.push({ row: pt.row, col: pt.col });
    const u = getUnitAt(session, pt.row, pt.col);
    if (u && u.troopTypeId !== 'paddle_wheel_navy') {
      const drown = Math.min(u.troops, Math.round(u.troops * 0.55) + 900);
      u.troops -= drown;
      u.morale = Math.max(20, u.morale - 22);
      totalDrownedTroops += drown;
      if (u.troops <= 0) u.eliminated = true;
    }
  }

  evaluateSan14SupplyLines(session);
  pushBattleLog(session, `霹雳火炮轰裂 (${centerRow},${centerCol}) 冰河共 ${brokenTiles.length} 格，坠冰淹毙 ${totalDrownedTroops} 人！`);
  checkBattleVictory(session);
  return { brokenTiles, brokenIceTilesCount: brokenTiles.length, totalDrownedTroops };
}

export function executeVanguardDuel(session, { challengerUnitId, targetUnitId }) {
  const ch = session.units.find((u) => u.id === challengerUnitId && !u.eliminated && u.troops > 0);
  const tg = session.units.find((u) => u.id === targetUnitId && !u.eliminated && u.troops > 0);
  if (!ch || !tg) throw new Error('单挑双方单位无效');

  const chScore = (ch.vanguardMartial || 80) + (ch.morale * 0.12) + 8;
  const tgScore = (tg.vanguardMartial || 80) + (tg.morale * 0.12);
  const winner = chScore >= tgScore ? ch : tg;
  const loser = winner === ch ? tg : ch;

  loser.vanguardDefeated = true;
  loser.morale = Math.max(15, loser.morale - 35);
  loser.status = 'disordered';
  const troopLoss = Math.min(loser.troops - 1, Math.round(loser.troops * 0.18));
  loser.troops = Math.max(1, loser.troops - troopLoss);

  const fRes = triggerForageFromEnemy(session, winner, loser.row, loser.col, '阵前斩将·因粮夺旗');
  pushBattleLog(session, `【60s 阵前单挑】${winner.vanguardName} 击败 ${loser.vanguardName}！敌军士气 -35 混乱，折损 ${troopLoss} 人！`);
  return {
    winnerSide: winner.side,
    winnerUnitId: winner.id,
    loserUnitId: loser.id,
    troopLoss,
    foragedFromEnemy: fRes.foragedFromEnemy
  };
}

function runAiForSide(session, side) {
  const enemiesSide = side === 'attacker' ? 'defender' : 'attacker';
  for (const unit of getLivingUnits(session, side)) {
    if (session.status !== 'ongoing') break;
    if (unit.controllableByPlayer && side === session.playerSide) continue;
    if (unit.status === 'disordered') {
      unit.status = 'normal';
      continue;
    }

    const targets = getLivingUnits(session, enemiesSide);
    if (targets.length === 0) break;
    targets.sort((a, b) => manhattanDist(unit.row, unit.col, a.row, a.col) - manhattanDist(unit.row, unit.col, b.row, b.col));
    const nearest = targets[0];
    const range = getUnitEffectiveRange(session, unit);

    if (!unit.hasMoved && manhattanDist(unit.row, unit.col, nearest.row, nearest.col) > range) {
      const reachable = computeReachableGrids(session, unit.id);
      let best = null;
      let bestDist = manhattanDist(unit.row, unit.col, nearest.row, nearest.col);
      for (const [, info] of reachable.entries()) {
        if (info.row === unit.row && info.col === unit.col) continue;
        if (getUnitAt(session, info.row, info.col)) continue;
        const d = manhattanDist(info.row, info.col, nearest.row, nearest.col);
        if (d < bestDist) {
          bestDist = d;
          best = info;
        }
      }
      if (best) {
        try {
          moveTacticalUnit(session, { unitId: unit.id, toRow: best.row, toCol: best.col });
        } catch {}
      }
    }

    if (!unit.hasActed && manhattanDist(unit.row, unit.col, nearest.row, nearest.col) <= range) {
      try {
        executeTacticalAttack(session, { attackerId: unit.id, targetUnitId: nearest.id });
      } catch {}
    }
  }
}

export function advanceTacticalRound(session) {
  if (!session || session.status !== 'ongoing') return session;

  // 1. 工事自动效应（神臂弩楼自动射击 / 军乐台鼓舞）
  for (const fort of session.fortifications || []) {
    if (fort.destroyed || fort.durability <= 0) continue;
    const fr = fort.row ?? fort.gridRow;
    const fc = fort.col ?? fort.gridCol;
    if (fort.fortId === 'shenbi_crossbow_tower') {
      const enemy = getLivingUnits(session, fort.side === 'attacker' ? 'defender' : 'attacker')
        .find((u) => manhattanDist(fr, fc, u.row, u.col) <= (fort.range || 3));
      if (enemy) {
        const dmg = Math.min(enemy.troops, 360);
        enemy.troops -= dmg;
        if (enemy.troops <= 0) enemy.eliminated = true;
      }
    } else if (fort.fortId === 'military_music_terrace') {
      for (const ally of getLivingUnits(session, fort.side)) {
        if (manhattanDist(fr, fc, ally.row, ally.col) <= (fort.range || 3)) {
          ally.morale = Math.min(100, ally.morale + 6);
        }
      }
    }
  }

  // 2. 猛火海持续灼烧
  for (const tile of Object.values(session.tiles || {})) {
    if (tile.hazard === 'fire_sea') {
      const u = getUnitAt(session, tile.row, tile.col);
      if (u) {
        const burn = Math.min(u.troops, 320);
        u.troops -= burn;
        u.morale = Math.max(25, u.morale - 6);
        if (u.troops <= 0) u.eliminated = true;
      }
      tile.hazardTurns = Math.max(0, (tile.hazardTurns || 1) - 1);
      if (tile.hazardTurns <= 0) tile.hazard = null;
    }
  }

  // 3. 四重平衡兵站回合结算（严禁强制混乱罚站！）
  evaluateSan14SupplyLines(session);
  for (const u of getLivingUnits(session)) {
    if (u.supplyStatus === 'supplied' || u.supplyStatus === 'water_self_sufficient') {
      u.fieldRations = Math.min(u.maxFieldRations || 2, (u.fieldRations ?? 0) + 1);
      u.morale = Math.min(100, u.morale + SAN14_SUPPLY_RULES.suppliedMoraleRegenPerRound);
    } else if (u.supplyStatus === 'harassed_unbroken') {
      u.morale = Math.min(100, u.morale + 2);
    } else if (u.supplyStatus === 'ration_buffer') {
      u.fieldRations = Math.max(0, (u.fieldRations ?? 1) - 1);
      if (u.fieldRations <= 0) {
        u.supplyStatus = 'exhausted';
        pushBattleLog(session, `【行粮告罄】${u.commanderName}（${u.name}）随军行粮归零，进入柔和乏粮状态（攻-20%，仍可正常操控）！`);
      } else {
        pushBattleLog(session, `【行粮缓冲】${u.commanderName} 消耗 1 珠行粮（余 ${u.fieldRations}/${u.maxFieldRations}），维持 100% 满战力！`);
      }
    } else if (u.supplyStatus === 'exhausted') {
      u.morale = Math.max(
        SAN14_SUPPLY_RULES.exhaustedMoraleFloor,
        u.morale - SAN14_SUPPLY_RULES.exhaustedMoraleDrainPerRound
      );
      // 严禁写入 disordered 或 immobilizedTurns：保留玩家 100% 操控权
    }

    u.hasMoved = false;
    u.hasActed = false;
    u.runupGrids = 0;
    if (u.immobilizedTurns > 0) u.immobilizedTurns -= 1;
  }

  session.turn += 1;
  evaluateSan14SupplyLines(session);
  checkBattleVictory(session);
  return session;
}

export function runTacticalAiAndAdvanceRound(session) {
  if (!session || session.status !== 'ongoing') return session;
  const enemySide = session.playerSide === 'attacker' ? 'defender' : 'attacker';
  runAiForSide(session, session.playerSide); // 快进托管时为玩家不可控部队执行 AI
  runAiForSide(session, enemySide);
  return advanceTacticalRound(session);
}
