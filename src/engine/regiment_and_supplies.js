/**
 * SPEC-105: 「粮秣 / 战马 / 重械」三大硬通货军需与具名精锐营养成体系
 */

export const SUPPLY_KEYS = Object.freeze(['grain', 'warhorses', 'heavyGear']);

export const REGIMENT_TIERS = Object.freeze({
  xiangjun_infantry: {
    id: 'xiangjun_infantry',
    name: '地方厢军',
    tier: 'base',
    req: { warhorses: 0, heavyGear: 0, veterancy: 0 },
    power: 45,
    move: 3
  },
  militia_braves: {
    id: 'militia_braves',
    name: '忠义乡勇',
    tier: 'base',
    req: { warhorses: 0, heavyGear: 0, veterancy: 0 },
    power: 50,
    move: 3
  },
  burenjia_heavy: {
    id: 'burenjia_heavy',
    name: '步人甲重步',
    tier: 'elite',
    req: { warhorses: 0, heavyGear: 45, veterancy: 40 },
    power: 84,
    move: 3
  },
  shenbigong_crossbow: {
    id: 'shenbigong_crossbow',
    name: '神臂弓弩营',
    tier: 'elite',
    req: { warhorses: 0, heavyGear: 40, veterancy: 35 },
    power: 82,
    move: 3
  },
  paigan_warship: {
    id: 'paigan_warship',
    name: '拍竿大车船',
    tier: 'elite',
    req: { warhorses: 0, heavyGear: 55, veterancy: 50 },
    power: 88,
    move: 4
  },
  beiwui_cavalry: {
    id: 'beiwui_cavalry',
    name: '背嵬重骑',
    tier: 'ace',
    req: { warhorses: 60, heavyGear: 40, veterancy: 65 },
    power: 98,
    move: 4
  }
});

export function createSupplyLedger({ grain = 1500, warhorses = 30, heavyGear = 30 } = {}) {
  return { grain, warhorses, heavyGear };
}

export function createNamedRegiment({
  name,
  commanderId,
  viceCommanderId = null,
  unitType = 'xiangjun_infantry',
  manpower = 800,
  veterancy = 20
}) {
  if (!REGIMENT_TIERS[unitType]) throw new Error(`未知营伍编制类型: ${unitType}`);
  return {
    id: `reg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name,
    commanderId,
    viceCommanderId,
    unitType,
    manpower,
    maxManpower: manpower,
    veterancy,
    morale: 80
  };
}

/**
 * 晋升精锐王牌营：严格校验战马、重械与老兵经验，任一不足必须拒绝且不扣减账目
 */
export function promoteRegiment(regiment, supplyLedger, targetUnitType) {
  const target = REGIMENT_TIERS[targetUnitType];
  if (!target) throw new Error(`未知目标精锐编制: ${targetUnitType}`);

  const { warhorses, heavyGear, veterancy } = target.req;
  if (regiment.veterancy < veterancy) {
    return { ok: false, reason: `老兵经验不足（需 ${veterancy}，当前 ${regiment.veterancy}）` };
  }
  if ((supplyLedger.warhorses || 0) < warhorses) {
    return { ok: false, reason: `战马不足（需 ${warhorses}，当前 ${supplyLedger.warhorses || 0}）` };
  }
  if ((supplyLedger.heavyGear || 0) < heavyGear) {
    return { ok: false, reason: `重械不足（需 ${heavyGear}，当前 ${supplyLedger.heavyGear || 0}）` };
  }

  supplyLedger.warhorses -= warhorses;
  supplyLedger.heavyGear -= heavyGear;
  regiment.unitType = targetUnitType;
  regiment.morale = Math.min(100, regiment.morale + 15);
  return {
    ok: true,
    regiment,
    consumed: { warhorses, heavyGear },
    message: `「${regiment.name}」配齐军需完成历练，正式晋升为王牌【${target.name}】！`
  };
}

export function resupplyRegiment(regiment, supplyLedger, addManpower = 200) {
  const needed = Math.min(addManpower, Math.max(0, (regiment.maxManpower || 800) - regiment.manpower));
  const grainCost = Math.max(10, Math.round(needed * 0.8));
  if ((supplyLedger.grain || 0) < grainCost) {
    return { ok: false, reason: `粮秣不足（需 ${grainCost} 石，当前 ${supplyLedger.grain || 0} 石）` };
  }
  supplyLedger.grain -= grainCost;
  regiment.manpower += needed;
  regiment.morale = Math.min(100, regiment.morale + 8);
  return { ok: true, added: needed, grainCost };
}
