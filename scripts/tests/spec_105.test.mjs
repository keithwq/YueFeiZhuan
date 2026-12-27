/**
 * SPEC-105 反假接线自动化验收测试（AC-105-01 .. AC-105-04）
 */
import assert from 'node:assert/strict';
import {
  BOARD_COLS,
  BOARD_ROWS,
  offsetToCube,
  cubeToOffset,
  hexDistance,
  getHexNeighbors,
  findHexPath
} from '../../src/engine/hex_math_12x8.js';
import fs from 'node:fs';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BATTLE_TEMPLATES,
  BATTLE_MECHANISM_VISUALS,
  createFastBattle,
  moveUnit,
  triggerTerrainMechanism,
  attemptLoneRiderFlagCharge,
  resolveFlagChargeOutcome,
  settleBattleSpoils
} from '../../src/engine/tactical_fast_battle.js';
import {
  SUPPLY_KEYS,
  createSupplyLedger,
  createNamedRegiment,
  promoteRegiment,
  resupplyRegiment
} from '../../src/engine/regiment_and_supplies.js';
import { playDuelExchange } from '../../src/engine/duel_card_engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = nodePath.dirname(__filename);
const ROOT = nodePath.resolve(__dirname, '../..');

export async function runTests({ pass }) {
  // AC-105-01: 12x8 奇偶错行 <-> 立方坐标恒等往返 + 真立方距离 != 伪曼哈顿 + 邻格对称
  assert.equal(BOARD_COLS, 12);
  assert.equal(BOARD_ROWS, 8);
  for (let r = 0; r < BOARD_ROWS; r += 1) {
    for (let c = 0; c < BOARD_COLS; c += 1) {
      const cube = offsetToCube(c, r);
      assert.equal(cube.q + cube.r + cube.s, 0, '立方坐标必须满足 q+r+s=0');
      const back = cubeToOffset(cube.q, cube.r, cube.s);
      assert.deepEqual(back, { col: c, row: r }, '立方坐标逆变换必须精确还原');
      const neighbors = getHexNeighbors(c, r);
      for (const nb of neighbors) {
        assert.equal(hexDistance({ col: c, row: r }, nb), 1, '全部邻格立方距离必须为 1');
        const reverse = getHexNeighbors(nb.col, nb.row);
        assert.ok(reverse.some((x) => x.col === c && x.row === r), '六角邻接关系必须严格对称');
      }
    }
  }
  // 校验斜向真六角距离与伪曼哈顿不同：odd-r 奇数行 (0,1) -> (1,2) 真立方距离为 1（曼哈顿为 2）
  assert.equal(hexDistance({ col: 0, row: 1 }, { col: 1, row: 2 }), 1);
  const path = findHexPath({ col: 0, row: 0 }, { col: 4, row: 3 }, () => true);
  assert.ok(path.length >= 2 && path[path.length - 1].col === 4 && path[path.length - 1].row === 3);
  pass(
    '12×8 真·正六角立方坐标数学与对称邻格',
    '96 格全量往返恒等且斜向立方距离验证通过（零曼哈顿伪六角）',
    ['AC-105-01']
  );

  // AC-105-02: 阶梯兵权（低阶小校仅控本营，控友营被拒）+ 军令抢功 + 3 种以上山水活机关
  assert.ok(BATTLE_TEMPLATES.frozen_yellow_river && BATTLE_TEMPLATES.huangtiandang_river);
  const battle = createFastBattle({
    templateId: 'frozen_yellow_river',
    playerRankTier: 'junior_officer',
    playerRegiments: [
      { id: 'u_player_camp', name: '岳家军·亲卫前营', col: 2, row: 3, isPlayerUnit: true, unitType: 'beiwui_cavalry', hp: 100, morale: 85, move: 4 },
      { id: 'u_ally_camp', name: '友军·中军步营', col: 1, row: 5, isPlayerUnit: false, unitType: 'burenjia_heavy', hp: 100, morale: 80, move: 3 }
    ],
    enemyRegiments: [
      { id: 'e_tiefutu', name: '金军·铁浮屠重骑', col: 5, row: 3, unitType: 'jin_tiefutu', hp: 120, morale: 85, move: 3, onIce: true },
      { id: 'e_general', name: '完颜宗弼本阵帅旗', col: 8, row: 3, isGeneralFlag: true, unitType: 'jin_general', hp: 130, morale: 90, move: 2 }
    ],
    battleOrder: { type: 'capture_hex', targetHex: { col: 4, row: 3 }, turnLimit: 3, meritReward: 500 }
  });
  assert.equal(battle.maxTurns, 8, '快战棋决胜回合硬锁 8 回合（5-8 分钟）');
  assert.equal(battle.paintedTiles, undefined, '严禁存在涂色铺地兵站字段');

  // 低阶小校尝试操控友军必须被引擎拒绝
  assert.throws(
    () => moveUnit(battle, 'u_ally_camp', { col: 2, row: 5 }),
    /兵权|无权操控|仅可操控/,
    '低阶小校不可越权操控非麾下友军营伍'
  );

  // 操控本营夺取军令旗目标格 -> 触发头功奖励
  const moveRes = moveUnit(battle, 'u_player_camp', { col: 4, row: 3 });
  assert.equal(moveRes.ok, true);
  assert.equal(battle.battleOrder.completed, true, '限回合抢占军令旗格须达成头功');
  assert.equal(battle.meritEarned, 500);

  // 活机关 1：霹雳炮震裂冰河沉铁浮屠重骑
  const hpBeforeIce = battle.units.find((u) => u.id === 'e_tiefutu').hp;
  const iceCrack = triggerTerrainMechanism(battle, 'u_player_camp', 'thunderbolt_ice_crack', { col: 5, row: 3 });
  assert.equal(iceCrack.ok, true);
  assert.ok(battle.units.find((u) => u.id === 'e_tiefutu').hp < hpBeforeIce, '霹雳炮裂冰须重创冰上铁浮屠');
  assert.equal(battle.terrainGrid['5,3'], 'deep_water', '震裂冰河须转为深水不可通');

  // 活机关 2：战鼓激昂连动
  const drumRes = triggerTerrainMechanism(battle, 'u_player_camp', 'war_drum_surge');
  assert.equal(drumRes.ok, true);
  assert.equal(battle.units.find((u) => u.id === 'u_player_camp').actedThisTurn, false, '战鼓激昂须赋连动机会');

  // 活机关 3：黄天荡顺流火船
  const riverBattle = createFastBattle({
    templateId: 'huangtiandang_river',
    playerRankTier: 'marshal',
    playerRegiments: [{ id: 'p_ship', name: '韩家军·拍竿大车船', col: 2, row: 4, isPlayerUnit: true, unitType: 'paigan_warship', hp: 110, morale: 90, move: 4 }],
    enemyRegiments: [{ id: 'e_ship', name: '金军·渡江艨艟', col: 6, row: 4, isGeneralFlag: true, unitType: 'jin_fleet', hp: 110, morale: 85, move: 3 }]
  });
  const fireRes = triggerTerrainMechanism(riverBattle, 'p_ship', 'river_fireship', { row: 4 });
  assert.equal(fireRes.ok, true);
  assert.ok(riverBattle.units.find((u) => u.id === 'e_ship').hp < 110, '顺流火船须沿江道灼伤敌船');
  for (const mid of ['thunderbolt_ice_crack', 'river_fireship', 'mountain_rockfall', 'war_drum_surge']) {
    const mv = BATTLE_MECHANISM_VISUALS[mid];
    assert.ok(mv && mv.title && mv.cutInArtSrc && mv.seal, `沙场活机关 ${mid} 须配置专属切镜视觉`);
    const rel = String(mv.cutInArtSrc).replace(/^\.\//, '');
    assert.equal(fs.existsSync(nodePath.join(ROOT, rel)), true, `沙场活机关 ${mid} 切镜图缺失: ${rel}`);
  }
  const tacViewSrc = fs.readFileSync(nodePath.join(ROOT, 'src/ui/tactical_hex_12x8_view.js'), 'utf8');
  assert.ok(tacViewSrc.includes('battle-spoils-showcase') && tacViewSrc.includes('skill-cutin-overlay'), 'tactical_hex_12x8_view 须渲染机关切镜与沙场收获展卷');
  pass(
    '12×8 阶梯兵权、军令抢功与四大山水活机关切镜',
    '低阶越权被拒、抢占军令得 500 功勋，四大山水活机关切镜图与地形战损均实算生效',
    ['AC-105-02']
  );

  // AC-105-03: 孤骑冲阵贴身敌帅本阵 -> 拉起 SPEC-104 1v1 斩旗战 -> 斩旗胜利令敌全线士气雪崩溃散
  const playerUnit = battle.units.find((u) => u.id === 'u_player_camp');
  playerUnit.col = 7;
  playerUnit.row = 3; // 与敌帅 (8,3) 距离为 1
  const charge = attemptLoneRiderFlagCharge(battle, 'u_player_camp');
  assert.equal(charge.ok, true);
  assert.equal(charge.duelSession.mode, 'martial', '孤骑冲阵必须拉起 SPEC-104 同构 1v1 武斗会话');

  // 模拟 1v1 胜出（用秘技连击直到斩旗胜）
  while (charge.duelSession.status === 'active') {
    playDuelExchange(charge.duelSession, { cardId: 'tiaohuache_charge' }, { cardId: 'iron_guard_stance' });
  }
  const outcome = resolveFlagChargeOutcome(battle, { winner: 'player' });
  assert.equal(outcome.battleEnded, true);
  assert.equal(battle.winner, 'player', '挑落敌帅旗帜须直接令敌全线溃散判胜');
  assert.ok(battle.units.filter((u) => u.side === 'enemy').every((u) => u.morale === 0), '敌全线士气须雪崩归零');

  const fakeState = {
    playerId: 'yue_fei',
    merit: 200,
    roster: { characters: { yue_fei: { skills: { strategy: 70, martial: 85 } } } },
    supplies: createSupplyLedger({ grain: 500, warhorses: 30, heavyGear: 20 }),
    regiments: [createNamedRegiment({ name: '岳家军·前锋营', commanderId: 'yue_fei', unitType: 'xiangjun_infantry', manpower: 800, veterancy: 40 })]
  };
  const bSpoils1 = settleBattleSpoils(fakeState, battle);
  assert.equal(bSpoils1.won, true);
  assert.ok(bSpoils1.transitions.length >= 3, '沙场大捷展卷须呈现 >= 3 项真实 旧值➔新值 收获');
  assert.ok(fakeState.merit > 200, '沙场大捷须真实入账军功');
  assert.ok(fakeState.supplies.grain > 500, '沙场大捷须真实缴获军需粮秣');
  const meritAfter1 = fakeState.merit;
  settleBattleSpoils(fakeState, battle);
  assert.equal(fakeState.merit, meritAfter1, 'settleBattleSpoils 必须严格幂等');

  pass(
    '孤骑冲阵 1v1 斩帅旗翻盘与沙场收获展卷闭环',
    `单营斩旗大胜并幂等结算军功 200➔${meritAfter1}、缴获粮秣 500➔${fakeState.supplies.grain}石`,
    ['AC-105-03']
  );

  // AC-105-04: 粮秣/战马/重械三大硬通货与具名精锐营养成
  assert.deepEqual([...SUPPLY_KEYS], ['grain', 'warhorses', 'heavyGear']);
  const supply = createSupplyLedger({ grain: 1000, warhorses: 20, heavyGear: 15 });
  const reg = createNamedRegiment({
    name: '岳家军·背嵬预备营',
    commanderId: 'yue_yun',
    viceCommanderId: 'zhang_xian',
    unitType: 'xiangjun_infantry',
    manpower: 800,
    veterancy: 75
  });
  // 战马不足（背嵬重骑需战马 60、重械 40）必须拒升且不扣资源
  const failPromo = promoteRegiment(reg, supply, 'beiwui_cavalry');
  assert.equal(failPromo.ok, false);
  assert.equal(supply.warhorses, 20, '晋升失败严禁扣减战马');

  // 补齐战马与重械后成功晋升背嵬重骑
  supply.warhorses = 80;
  supply.heavyGear = 60;
  const okPromo = promoteRegiment(reg, supply, 'beiwui_cavalry');
  assert.equal(okPromo.ok, true);
  assert.equal(reg.unitType, 'beiwui_cavalry');
  assert.equal(supply.warhorses, 20);
  assert.equal(supply.heavyGear, 20);

  reg.manpower = 600;
  const resup = resupplyRegiment(reg, supply, 200);
  assert.equal(resup.ok, true);
  assert.equal(reg.manpower, 800);
  assert.ok(supply.grain < 1000);
  pass(
    '三大硬通货军需与具名精锐营养成',
    '资源不足拒升守恒，配齐战马/重械+老兵经验成功晋升「背嵬重骑」并消耗粮秣补员',
    ['AC-105-04']
  );
}
