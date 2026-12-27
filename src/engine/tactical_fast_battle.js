/**
 * SPEC-105: 5-8 分钟 12×8 紧凑山水快战棋（阶梯兵权、军令抢功、四大山水活机关、孤骑冲阵 1v1 斩帅旗）
 * 彻底废除旧 v0 涂色铺地兵站逻辑
 */
import { BOARD_COLS, BOARD_ROWS, hexDistance, inBounds } from './hex_math_12x8.js';
import { DUEL_CARDS, resolveOpponentDeckForFighter } from '../data/duel_cards_and_fields.js';
import { TREASURE_BY_ID, TREASURE_CATEGORIES } from '../data/song_treasures_and_affinity.js';
import { formatSongCurrency, roundSongGuan } from './character_career_and_ledger.js';
import { addTreasureToPouch } from './pouch_and_affinity_engine.js';
import { createDuelSession } from './duel_card_engine.js';

export const BATTLE_TEMPLATES = Object.freeze({
  frozen_yellow_river: {
    id: 'frozen_yellow_river',
    title: '黄河坚冰 · 破铁浮屠',
    backdrop: 'assets/map/tac_bg_frozen_river_hd.jpg',
    fieldId: 'snow_yellow_river_ice',
    mechanisms: ['thunderbolt_ice_crack', 'war_drum_surge'],
    defaultTerrain: (c, r) => (c >= 4 && c <= 7 ? 'frozen_river' : 'plain')
  },
  huangtiandang_river: {
    id: 'huangtiandang_river',
    title: '黄天荡 · 桴鼓锁大江',
    backdrop: 'assets/map/tac_bg_river_crossing_hd.jpg',
    fieldId: 'storm_xiaoshang_mud',
    mechanisms: ['river_fireship', 'war_drum_surge'],
    defaultTerrain: (_c, r) => (r >= 2 && r <= 5 ? 'river' : 'bank')
  },
  xianren_mountain_pass: {
    id: 'xianren_mountain_pass',
    title: '仙人关 · 叠山破金骑',
    backdrop: 'assets/map/tac_bg_mountain_pass_hd.jpg',
    fieldId: 'neutral_arena',
    mechanisms: ['mountain_rockfall', 'war_drum_surge'],
    defaultTerrain: (c, r) => ((c === 5 || c === 6) && r !== 3 && r !== 4 ? 'mountain' : 'plain')
  },
  xiangyang_siege: {
    id: 'xiangyang_siege',
    title: '襄阳城防 · 北伐首捷',
    backdrop: 'assets/map/tac_bg_walled_siege_hd.jpg',
    fieldId: 'neutral_arena',
    mechanisms: ['war_drum_surge', 'mountain_rockfall'],
    defaultTerrain: (c, _r) => (c === 7 ? 'rampart' : 'plain')
  }
});

export function createFastBattle({
  templateId = 'frozen_yellow_river',
  playerRankTier = 'junior_officer', // 'junior_officer' | 'commander' | 'marshal'
  playerRegiments = [],
  enemyRegiments = [],
  battleOrder = null
}) {
  const tpl = BATTLE_TEMPLATES[templateId] || BATTLE_TEMPLATES.frozen_yellow_river;
  const terrainGrid = {};
  for (let r = 0; r < BOARD_ROWS; r += 1) {
    for (let c = 0; c < BOARD_COLS; c += 1) {
      terrainGrid[`${c},${r}`] = tpl.defaultTerrain(c, r);
    }
  }

  const units = [];
  playerRegiments.forEach((reg, idx) => {
    const canControl =
      playerRankTier === 'marshal'
        ? true
        : playerRankTier === 'commander'
          ? idx < 2 || Boolean(reg.isPlayerUnit)
          : Boolean(reg.isPlayerUnit) || idx === 0;
    units.push({
      ...reg,
      side: 'player',
      playerControlled: canControl,
      actedThisTurn: false
    });
  });

  enemyRegiments.forEach((reg) => {
    units.push({
      ...reg,
      side: 'enemy',
      playerControlled: false,
      actedThisTurn: false
    });
  });

  return {
    templateId: tpl.id,
    title: tpl.title,
    backdrop: tpl.backdrop,
    fieldId: tpl.fieldId,
    cols: BOARD_COLS,
    rows: BOARD_ROWS,
    turn: 1,
    maxTurns: 8,
    status: 'active',
    winner: null,
    playerRankTier,
    meritEarned: 0,
    terrainGrid,
    availableMechanisms: [...tpl.mechanisms],
    usedMechanisms: [],
    battleOrder: battleOrder ? { ...battleOrder, completed: false } : null,
    units,
    log: [`战局展开：「${tpl.title}」（限 ${8} 回合决胜，兵权层级=${playerRankTier}）`]
  };
}

function assertUnitControllable(battle, unitId) {
  const u = battle.units.find((x) => x.id === unitId);
  if (!u) throw new Error(`战场单位不存在: ${unitId}`);
  if (u.side !== 'player' || !u.playerControlled) {
    throw new Error(`兵权不足：${battle.playerRankTier} 仅可操控本麾下建制营，无权操控 ${u.name}`);
  }
  if (u.hp <= 0) throw new Error(`${u.name} 已溃散，不可行动`);
  return u;
}

export function moveUnit(battle, unitId, toHex) {
  if (battle.status !== 'active') throw new Error('战局已结束');
  const u = assertUnitControllable(battle, unitId);
  if (!inBounds(toHex.col, toHex.row)) throw new Error('目标六角格越界');

  const terrain = battle.terrainGrid[`${toHex.col},${toHex.row}`];
  if (terrain === 'deep_water' && u.unitType !== 'paigan_warship') {
    throw new Error('震裂冰河深水格不可供陆军踏入');
  }

  const dist = hexDistance({ col: u.col, row: u.row }, toHex);
  if (dist > (u.move || 3)) {
    throw new Error(`超出机动力上限：距离 ${dist} > 机动 ${u.move || 3}`);
  }
  const occupied = battle.units.some((x) => x.hp > 0 && x.id !== u.id && x.col === toHex.col && x.row === toHex.row);
  if (occupied) throw new Error('目标六角格已有其他营伍驻守');

  u.col = toHex.col;
  u.row = toHex.row;
  u.actedThisTurn = true;
  battle.log.push(`${u.name} 进抵六角格 (${u.col}, ${u.row})（真立方距离 ${dist}）`);

  // 军令抢功校验
  if (
    battle.battleOrder &&
    !battle.battleOrder.completed &&
    battle.battleOrder.type === 'capture_hex' &&
    battle.turn <= battle.battleOrder.turnLimit &&
    u.col === battle.battleOrder.targetHex.col &&
    u.row === battle.battleOrder.targetHex.row
  ) {
    battle.battleOrder.completed = true;
    battle.meritEarned += battle.battleOrder.meritReward || 500;
    u.morale = Math.min(100, u.morale + 15);
    battle.log.push(`【军令抢头功！】${u.name} 率先夺占军令旗标，斩获功勋 +${battle.battleOrder.meritReward || 500}！`);
  }

  return { ok: true, unit: u, distance: dist };
}

export function attackUnit(battle, attackerId, defenderId) {
  if (battle.status !== 'active') throw new Error('战局已结束');
  const atk = assertUnitControllable(battle, attackerId);
  const def = battle.units.find((x) => x.id === defenderId && x.side === 'enemy' && x.hp > 0);
  if (!def) throw new Error(`敌方目标无效: ${defenderId}`);
  const dist = hexDistance(atk, def);
  const range = atk.unitType === 'shenbigong_crossbow' ? 3 : 1;
  if (dist > range) throw new Error(`超出攻击射程：距离 ${dist} > 射程 ${range}`);

  const dmg = Math.round(28 + (atk.morale || 80) * 0.2);
  def.hp = Math.max(0, def.hp - dmg);
  def.morale = Math.max(0, def.morale - 14);
  atk.actedThisTurn = true;
  battle.log.push(`${atk.name} 击破 ${def.name} 造成 ${dmg} 战损！`);

  if (battle.units.filter((x) => x.side === 'enemy' && x.hp > 0).length === 0) {
    battle.status = 'finished';
    battle.winner = 'player';
  }
  return { ok: true, damage: dmg, targetHp: def.hp };
}

export const BATTLE_MECHANISM_VISUALS = Object.freeze({
  thunderbolt_ice_crack: {
    id: 'thunderbolt_ice_crack',
    seal: '裂冰',
    title: '霹雳炮 · 裂冰沉骑',
    tagline: '火雷震彻大河坚冰，金军重骑尽堕寒涛',
    tone: 'tone-cinnabar',
    cutInArtSrc: './assets/cards/card_trump_twin_hammer.jpg'
  },
  river_fireship: {
    id: 'river_fireship',
    seal: '火攻',
    title: '顺流火船 · 焚锁大江',
    tagline: '乘江风纵火艨艟，赤焰连天断敌退路',
    tone: 'tone-cinnabar',
    cutInArtSrc: './assets/events/evt_huangtiandang.webp'
  },
  mountain_rockfall: {
    id: 'mountain_rockfall',
    seal: '断隘',
    title: '滚木礌石 · 封关破锋',
    tagline: '绝壁乱石轰然倾泻，铁骑前锋寸步难行',
    tone: 'tone-gold',
    cutInArtSrc: './assets/cards/card_martial_heavy.jpg'
  },
  war_drum_surge: {
    id: 'war_drum_surge',
    seal: '擂鼓',
    title: '战鼓激昂 · 三军连动',
    tagline: '桴鼓震江士气如虹，诸营将士再起锋芒',
    tone: 'tone-gold',
    cutInArtSrc: './assets/cards/card_special_favor.jpg'
  }
});

/**
 * 触发四大山水活机关（顺流火船 / 霹雳炮裂冰沉重骑 / 隘口滚木 / 战鼓激昂连动）
 */
export function triggerTerrainMechanism(battle, unitId, mechId, targetSpec = {}) {
  if (battle.status !== 'active') throw new Error('战局已结束');
  const actor = assertUnitControllable(battle, unitId);

  if (mechId === 'thunderbolt_ice_crack') {
    const col = targetSpec.col ?? 5;
    const row = targetSpec.row ?? 3;
    battle.terrainGrid[`${col},${row}`] = 'deep_water';
    const hitUnits = [];
    for (const u of battle.units) {
      if (u.hp > 0 && u.col === col && u.row === row) {
        const sinkDmg = u.unitType === 'jin_tiefutu' ? 75 : 45;
        u.hp = Math.max(0, u.hp - sinkDmg);
        u.morale = Math.max(0, u.morale - 35);
        hitUnits.push({ id: u.id, name: u.name, sinkDmg });
      }
    }
    battle.usedMechanisms.push(mechId);
    battle.log.push(`【霹雳炮裂冰】震裂 (${col},${row}) 冰河为深水，重创冰上重骑！`);
    return { ok: true, mechId, crackedHex: { col, row }, hitUnits };
  }

  if (mechId === 'river_fireship') {
    const row = targetSpec.row ?? actor.row;
    const burned = [];
    for (const u of battle.units) {
      if (u.side === 'enemy' && u.hp > 0 && u.row === row) {
        u.hp = Math.max(0, u.hp - 50);
        u.morale = Math.max(0, u.morale - 25);
        burned.push({ id: u.id, name: u.name, damage: 50 });
      }
    }
    battle.usedMechanisms.push(mechId);
    battle.log.push(`【顺流火船】借江风纵火船横扫第 ${row} 水道，灼伤敌舰 ${burned.length} 支！`);
    return { ok: true, mechId, burned };
  }

  if (mechId === 'mountain_rockfall') {
    const col = targetSpec.col ?? 5;
    const row = targetSpec.row ?? 3;
    const crushed = [];
    for (const u of battle.units) {
      if (u.side === 'enemy' && u.hp > 0 && hexDistance(u, { col, row }) <= 1) {
        u.hp = Math.max(0, u.hp - 36);
        u.morale = Math.max(0, u.morale - 20);
        crushed.push(u.id);
      }
    }
    battle.usedMechanisms.push(mechId);
    battle.log.push('【滚木礌石】隘口巨石齐下，迟滞敌军前锋！');
    return { ok: true, mechId, crushed };
  }

  if (mechId === 'war_drum_surge') {
    for (const u of battle.units) {
      if (u.side === 'player' && u.hp > 0) {
        u.morale = Math.min(100, u.morale + 18);
        u.actedThisTurn = false;
      }
    }
    battle.usedMechanisms.push(mechId);
    battle.log.push('【战鼓激昂】鼓声震江，己方营伍士气暴涨并获连动机会！');
    return { ok: true, mechId };
  }

  throw new Error(`未知山水活机关: ${mechId}`);
}

/**
 * 匹夫破万军：哪怕仅控 1 营，贴身敌帅本阵（距离 <= 1）即可强行拉起 SPEC-104 1v1 斩帅旗决斗
 */
export function attemptLoneRiderFlagCharge(battle, riderUnitId, leverageCards = []) {
  if (battle.status !== 'active') throw new Error('战局已结束');
  const rider = assertUnitControllable(battle, riderUnitId);
  const enemyFlag = battle.units.find((u) => u.side === 'enemy' && u.isGeneralFlag && u.hp > 0);
  if (!enemyFlag) throw new Error('敌军帅旗已倒或不存在');

  const dist = hexDistance(rider, enemyFlag);
  if (dist > 1) {
    return { ok: false, reason: `尚未突入敌帅本阵贴身范围（当前距离 ${dist}，需 <= 1）` };
  }

  const martialRegular = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  const martialTrump = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'trump').slice(0, 2).map((c) => c.id);

  const jinFlagOpp = { id: 'wanyan_zongbi', name: enemyFlag.name, faction: 'jin_yanjing', stat: 90 };
  const duelSession = createDuelSession({
    mode: 'martial',
    fieldId: battle.fieldId,
    player: { id: 'yue_fei', name: rider.name, stat: 95 },
    opponent: jinFlagOpp,
    playerDeck: { regular: martialRegular, trump: martialTrump },
    opponentDeck: resolveOpponentDeckForFighter(jinFlagOpp, 'martial'),
    spoilsContext: {
      lootItemId: 'jin_officer_seal',
      meritGain: 120,
      purseGuanGain: 0.8,
      skillKey: 'martial',
      skillGain: 4
    },
    leverageCards
  });

  battle.pendingFlagDuel = { riderUnitId, enemyFlagId: enemyFlag.id };
  battle.log.push(`【孤骑冲阵斩帅旗！】${rider.name} 直插 ${enemyFlag.name}，强行触发 1v1 斩旗决斗！`);
  return { ok: true, duelSession };
}

export function resolveFlagChargeOutcome(battle, duelResult) {
  if (duelResult?.winner === 'player') {
    for (const u of battle.units) {
      if (u.side === 'enemy') {
        u.morale = 0;
        if (u.isGeneralFlag) u.hp = 0;
      }
    }
    battle.status = 'finished';
    battle.winner = 'player';
    battle.meritEarned += 1000;
    battle.log.push('【斩落帅旗！】敌帅大纛折断，全线金兵士气雪崩溃散，我军大胜！');
    return { battleEnded: true, winner: 'player', moraleCollapse: true };
  }

  const riderId = battle.pendingFlagDuel?.riderUnitId;
  const rider = battle.units.find((u) => u.id === riderId);
  if (rider) {
    rider.hp = Math.max(10, rider.hp - 45);
    rider.actedThisTurn = true;
  }
  battle.pendingFlagDuel = null;
  battle.log.push('孤骑斩旗失手，亲卫负伤退回本阵，战局继续！');
  return { battleEnded: false, winner: null, moraleCollapse: false };
}

export function endBattleTurn(battle) {
  if (battle.status !== 'active') return battle;
  // 敌军简单确定性 AI 反击推进
  const playerTarget = battle.units.find((u) => u.side === 'player' && u.hp > 0);
  if (playerTarget) {
    for (const e of battle.units) {
      if (e.side !== 'enemy' || e.hp <= 0) continue;
      if (hexDistance(e, playerTarget) <= 1) {
        playerTarget.hp = Math.max(0, playerTarget.hp - 14);
      } else if (e.col > playerTarget.col && inBounds(e.col - 1, e.row)) {
        const t = battle.terrainGrid[`${e.col - 1},${e.row}`];
        const busy = battle.units.some((x) => x.hp > 0 && x.col === e.col - 1 && x.row === e.row);
        if (t !== 'deep_water' && !busy) e.col -= 1;
      }
    }
  }

  battle.turn += 1;
  for (const u of battle.units) u.actedThisTurn = false;

  if (battle.turn > battle.maxTurns) {
    battle.status = 'finished';
    const pScore = battle.units.filter((u) => u.side === 'player').reduce((s, u) => s + u.hp, 0) + (battle.battleOrder?.completed ? 60 : 0);
    const eScore = battle.units.filter((u) => u.side === 'enemy').reduce((s, u) => s + u.hp, 0);
    battle.winner = pScore >= eScore ? 'player' : 'enemy';
    battle.log.push(`满 ${battle.maxTurns} 回合鸣金收兵：${battle.winner === 'player' ? '我军以战功略胜' : '敌军稳住阵脚'}`);
  }
  return battle;
}

/**
 * SPEC-105: 沙场战棋终战幂等战果与收获实算结算（功勋、兵略、粮秣/战马/重械缴获、老兵经验跃迁）
 */
export function settleBattleSpoils(gameState, battle) {
  if (!battle) return null;
  if (battle.spoilsResult) return battle.spoilsResult;

  const won = battle.winner === 'player';
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const transitions = [];
  const highlights = [];

  const defeatedEnemies = (battle.units || []).filter((u) => u.side === 'enemy' && (u.hp <= 0 || u.morale <= 0)).length;
  const baseMerit = won ? 180 + defeatedEnemies * 60 : 40;
  const totalMeritGain = baseMerit + (Number(battle.meritEarned) || 0);

  const oldMerit = Number(gameState?.merit) || 0;
  if (gameState) {
    gameState.merit = oldMerit + totalMeritGain;
    transitions.push({ label: '沙场战功', before: `${oldMerit}`, after: `${gameState.merit}`, tone: 'gold' });
  }

  if (player?.skills) {
    const oldStrat = player.skills.strategy ?? 62;
    const deltaStrat = won ? 4 : 2;
    player.skills.strategy = Math.min(120, oldStrat + deltaStrat);
    transitions.push({ label: '统御兵略', before: `${oldStrat}`, after: `${player.skills.strategy}`, tone: 'jade' });
  }

  if (won && gameState?.supplies) {
    const oldGrain = gameState.supplies.grain ?? 0;
    const oldHorses = gameState.supplies.warhorses ?? 0;
    const grainGain = 180 + defeatedEnemies * 80;
    const horseGain = 8 + defeatedEnemies * 4;
    gameState.supplies.grain = oldGrain + grainGain;
    gameState.supplies.warhorses = oldHorses + horseGain;
    transitions.push({ label: '缴获粮秣', before: `${oldGrain}石`, after: `${gameState.supplies.grain}石`, tone: 'amber' });
    transitions.push({ label: '缴获战马', before: `${oldHorses}匹`, after: `${gameState.supplies.warhorses}匹`, tone: 'cinnabar' });
  }

  const leadReg = gameState?.regiments?.[0];
  if (leadReg) {
    const oldVet = leadReg.veterancy ?? 30;
    leadReg.veterancy = Math.min(100, oldVet + (won ? 12 : 5));
    transitions.push({ label: `${leadReg.name.split('·').pop()}历战`, before: `${oldVet}`, after: `${leadReg.veterancy}`, tone: 'jade' });
  }

  // SPEC-141: 沙场战棋胜后同步入账犒赏贯文与缴获宝物入随身锦囊
  const lootItems = [];
  if (won && gameState?.ledger) {
    const oldPurse = gameState.ledger.personalPurse || 0;
    const silverGain = roundSongGuan(1.2 + defeatedEnemies * 0.45);
    gameState.ledger.personalPurse = roundSongGuan(oldPurse + silverGain);
    transitions.push({
      label: '凯旋犒赏',
      before: formatSongCurrency(oldPurse),
      after: formatSongCurrency(gameState.ledger.personalPurse),
      tone: 'amber'
    });
  }
  if (won && gameState) {
    const lootByTemplate = {
      frozen_yellow_river: 'tiefutu_heavy_plate',
      huangtiandang_river: 'jin_officer_seal',
      xianren_mountain_pass: 'wujing_zongyao_fragment',
      xiangyang_siege: 'zongze_sunzi_notes'
    };
    const lootId = lootByTemplate[battle.templateId] || 'jin_officer_seal';
    const def = TREASURE_BY_ID[lootId];
    if (def) {
      addTreasureToPouch(gameState, def.id, { qty: 1, source: battle.title || '沙场缴获', markUnseen: true });
      lootItems.push({
        itemId: def.id,
        name: def.name,
        categoryLabel: TREASURE_CATEGORIES[def.category]?.label || '战利宝物',
        sealChar: def.sealChar,
        rarity: def.rarity,
        artSrc: def.artSrc,
        summary: def.description
      });
    }
  }

  if (battle.battleOrder?.completed) highlights.push('限回合夺占「令」印要冲 · 荣膺头功');
  if (battle.units?.some((u) => u.side === 'enemy' && u.isGeneralFlag && u.hp <= 0)) {
    highlights.push('孤骑冲阵挑落敌帅大纛 · 敌军全线溃散');
  }

  const result = {
    won,
    verdictSeal: won ? '大捷' : '收兵',
    verdictTitle: won ? `${battle.title} · 阵前克敌大捷` : `${battle.title} · 鸣金整阵再图`,
    summaryLine: won
      ? '三军得胜凯旋，战利宝物已入随身锦囊，军功、粮马与营伍历战俱已实录在册。'
      : '虽未尽歼敌阵，却摸清了敌军地形部署，营伍历战与兵略仍有长进。',
    transitions,
    lootItems,
    highlights
  };
  battle.spoilsResult = result;
  return result;
}
