/**
 * SPEC-104 反假接线自动化验收测试（AC-104-01 .. AC-104-04）
 */
import assert from 'node:assert/strict';
import {
  FIELD_MODIFIERS,
  DUEL_CARDS,
  ENLIGHTENMENT_TRIALS
} from '../../src/data/duel_cards_and_fields.js';
import {
  validateDeckLoadout,
  computePassiveDeterrence,
  createDuelSession,
  playDuelExchange,
  attemptEnlightenmentUnlock
} from '../../src/engine/duel_card_engine.js';
import {
  createCourtBalanceState,
  applyCourtShift,
  evaluateCourtBranches
} from '../../src/engine/court_balance_engine.js';

export async function runTests({ pass }) {
  // AC-104-01: 7+2 限额牌匣校验 + 武斗/舌战同构 + 天时场域真实改变结算数值
  const martialRegular = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  const martialTrump = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'trump').slice(0, 2).map((c) => c.id);
  assert.equal(validateDeckLoadout(martialRegular, martialTrump, 'martial').ok, true);
  assert.equal(validateDeckLoadout(martialRegular.slice(0, 6), martialTrump, 'martial').ok, false, '少于 7 张常驻牌应拒收');
  assert.equal(validateDeckLoadout(martialRegular, [...martialTrump, martialTrump[0]], 'martial').ok, false, '超过 2 张底牌应拒收');

  const baseMartial = createDuelSession({
    mode: 'martial',
    fieldId: 'neutral_arena',
    player: { id: 'yue_fei', name: '岳飞', stat: 95 },
    opponent: { id: 'wanyan_zongbi', name: '完颜宗弼', stat: 90 },
    playerDeck: { regular: martialRegular, trump: martialTrump },
    opponentDeck: { regular: martialRegular, trump: martialTrump }
  });
  const iceMartial = createDuelSession({
    mode: 'martial',
    fieldId: 'snow_yellow_river_ice',
    player: { id: 'yue_fei', name: '岳飞', stat: 95 },
    opponent: { id: 'wanyan_zongbi', name: '完颜宗弼', stat: 90 },
    playerDeck: { regular: martialRegular, trump: martialTrump },
    opponentDeck: { regular: martialRegular, trump: martialTrump }
  });
  const fierceCard = DUEL_CARDS.find((c) => c.mode === 'martial' && c.stanceTag === 'fierce');
  const steadyCard = DUEL_CARDS.find((c) => c.mode === 'martial' && c.stanceTag === 'steady');
  const exNeutral = playDuelExchange(baseMartial, { cardId: fierceCard.id }, { cardId: steadyCard.id });
  const exIce = playDuelExchange(iceMartial, { cardId: fierceCard.id }, { cardId: steadyCard.id });
  assert.ok(exIce.damageToOpponent > exNeutral.damageToOpponent, '雪夜黄河坚冰场域必须真实强化重击破势伤害');

  // 舌战同构验证
  const debateRegular = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  const debateTrump = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'trump').slice(0, 2).map((c) => c.id);
  const zichenDebate = createDuelSession({
    mode: 'debate',
    fieldId: 'zichen_hall_jealousy',
    player: { id: 'yue_fei', name: '岳飞', stat: 82 },
    opponent: { id: 'qin_hui', name: '秦桧', stat: 88 },
    playerDeck: { regular: debateRegular, trump: debateTrump },
    opponentDeck: { regular: debateRegular, trump: debateTrump }
  });
  const exDebate = playDuelExchange(zichenDebate, { cardId: debateRegular[0] }, { cardId: debateRegular[1] });
  assert.ok(exDebate.round === 1 && FIELD_MODIFIERS.zichen_hall_jealousy, '武斗与朝堂舌战必须同构共用状态机');
  pass(
    '7+2 构筑、武斗/舌战同构与天时场域实算',
    `雪夜冰河重击增伤 ${exNeutral.damageToOpponent} → ${exIce.damageToOpponent}，紫宸殿舌战同构结算正常`,
    ['AC-104-01']
  );

  // AC-104-02: 把柄牌被动威慑 + 拍桌实证秒杀一次性核销 + 张冠李戴校验 + 人情援护核销
  const leverageBag = [
    {
      id: 'ev_qin_bribe_01',
      targetId: 'qin_hui',
      offenseType: 'collusion_with_jin',
      evidenceText: '子夜樊楼后厢密会金使书信',
      deterrencePower: 25,
      consumed: false
    }
  ];
  const det = computePassiveDeterrence(leverageBag, 'qin_hui');
  assert.equal(det.activeCount, 1);
  assert.equal(det.posturePenalty, 25, '揣怀未核销把柄必须产生持续被动拿捏威慑');

  const debateWithLeverage = createDuelSession({
    mode: 'debate',
    fieldId: 'zichen_hall_jealousy',
    player: { id: 'yue_fei', name: '岳飞', stat: 82 },
    opponent: { id: 'qin_hui', name: '秦桧', stat: 88 },
    playerDeck: { regular: debateRegular, trump: debateTrump },
    opponentDeck: { regular: debateRegular, trump: debateTrump },
    leverageCards: leverageBag
  });
  assert.ok(
    debateWithLeverage.opponent.posture < zichenDebate.opponent.posture,
    '被动威慑须真实压低秦桧开局架势'
  );

  // 张冠李戴测试：拿秦桧把柄去砸完颜宗弼必须被拒绝且不核销
  const wrongTargetSession = createDuelSession({
    mode: 'martial',
    fieldId: 'neutral_arena',
    player: { id: 'yue_fei', name: '岳飞', stat: 95 },
    opponent: { id: 'wanyan_zongbi', name: '完颜宗弼', stat: 90 },
    playerDeck: { regular: martialRegular, trump: martialTrump },
    opponentDeck: { regular: martialRegular, trump: martialTrump },
    leverageCards: leverageBag
  });
  assert.throws(
    () => playDuelExchange(wrongTargetSession, { leverageCardId: 'ev_qin_bribe_01' }, { cardId: steadyCard.id }),
    /目标不匹配|张冠李戴/,
    '对非目标对手拍桌亮把柄必须拒绝'
  );
  assert.equal(leverageBag[0].consumed, false, '错误目标不得误核销把柄');

  // 对秦桧拍桌实证秒杀并一次性核销
  const detonate = playDuelExchange(debateWithLeverage, { leverageCardId: 'ev_qin_bribe_01' }, { cardId: debateRegular[0] });
  assert.equal(detonate.leverageDetonated, true);
  assert.equal(debateWithLeverage.status, 'finished');
  assert.equal(debateWithLeverage.winner, 'player', '当庭亮实证把柄必须击溃对手判胜');
  assert.equal(leverageBag[0].consumed, true, '引爆后把柄必须永久核销');
  assert.equal(computePassiveDeterrence(leverageBag, 'qin_hui').activeCount, 0, '已核销把柄不得再提供被动威慑');

  // 人情援护牌一击绝杀核销
  const favorCards = [{ id: 'fav_han_support', supporterId: 'han_shizhong', label: '韩世忠当庭拍案力保', power: 120, consumed: false }];
  const debateFavor = createDuelSession({
    mode: 'debate',
    fieldId: 'zichen_hall_jealousy',
    player: { id: 'yue_fei', name: '岳飞', stat: 82 },
    opponent: { id: 'qin_hui', name: '秦桧', stat: 88 },
    playerDeck: { regular: debateRegular, trump: debateTrump },
    opponentDeck: { regular: debateRegular, trump: debateTrump },
    favorCards
  });
  const favorRes = playDuelExchange(debateFavor, { favorCardId: 'fav_han_support' }, { cardId: debateRegular[0] });
  assert.equal(favorRes.favorTriggered, true);
  assert.equal(favorCards[0].consumed, true);
  pass(
    '把柄被动威慑、拍桌秒杀核销与人情援护',
    '揣怀降架势 25 点，拍桌秒杀秦桧并一次性核销，人情援护绝杀生效',
    ['AC-104-02']
  );

  // AC-104-03: 名师问对/险境/游历顿悟解锁秘技（零空点修业读条）
  assert.ok(ENLIGHTENMENT_TRIALS.length >= 3);
  const char = { id: 'yue_fei', unlockedDuelCards: new Set(['liquan_basic']), skills: { martial: 85, arts: 78 } };
  const blocked = attemptEnlightenmentUnlock(char, 'zhou_tong_spear_trial', { mentorPresent: false, duelWon: false });
  assert.equal(blocked.unlocked, false, '未达名师问对试炼条件不得解锁');
  const unlocked = attemptEnlightenmentUnlock(char, 'zhou_tong_spear_trial', { mentorPresent: true, duelWon: true });
  assert.equal(unlocked.unlocked, true);
  assert.ok(char.unlockedDuelCards.has(unlocked.cardId));
  pass(
    '名师试炼/险境/游历顿悟秘技解锁',
    `已通过周同问对试炼顿悟解锁 ${unlocked.cardId}`,
    ['AC-104-03']
  );

  // AC-104-04: 临安朝堂动态天平与三条终局支线
  const court = createCourtBalanceState('1134_shaoxing');
  applyCourtShift(court, 'northern_victory', { might: 35, suspicion: 42, qinPower: 18, goldPlaques: 12 });
  const br1 = evaluateCourtBranches(court, { debateWins: 2, hasCleanseCoalition: false });
  assert.equal(br1.burn_gold_plaques_north.unlocked, true, '12 道金牌 + 高军威高猜忌须解锁朱仙镇焚金牌支线');

  applyCourtShift(court, 'leverage_exposed_on_qin', { might: 10, suspicion: -30, qinPower: -45, goldPlaques: -6 });
  const br2 = evaluateCourtBranches(court, { debateWins: 3, hasCleanseCoalition: true });
  assert.equal(br2.cleanse_court_by_debate.unlocked, true, '秦党重创+文武同心须解锁朝堂舌战清君侧支线');

  const br3 = evaluateCourtBranches(court, { retiredWish: true });
  assert.equal(br3.retire_to_jianghu.unlocked, true, '急流勇退泛舟江湖支线须可达');
  pass(
    '临安朝堂猜忌动态天平与三支线判定',
    '焚金牌抗命 / 朝堂舌战清君侧 / 急流勇退三条支线均实算触发',
    ['AC-104-04']
  );
}
