/**
 * SPEC-104 / SPEC-132: 全游戏统一「1v1 宋刻秘技札对决」唯一子游戏内核
 * - 覆盖：序章周同授艺试枪、集市慑恶差、磁相道收吉倩、滑州斩金骑、风陵渡斥候、校场切磋、阵前斩旗、朝堂舌战
 * - 含【差异化招式与压箱特技切镜载荷】+【把柄被动威慑/拍案核销】+【胜局二分流实算结算 settleDuelSpoils】
 */
import {
  CARD_BY_ID,
  DUEL_CARDS,
  ENLIGHTENMENT_TRIALS,
  FIELD_MODIFIERS,
  SPECIAL_MOVE_VISUALS,
  UNIFIED_STANCES,
  isJurchenOpponent,
  resolveOpponentDeckForFighter
} from '../data/duel_cards_and_fields.js';
import { TREASURE_BY_ID, TREASURE_CATEGORIES } from '../data/song_treasures_and_affinity.js';
import { formatSongCurrency, roundSongGuan } from './character_career_and_ledger.js';
import { addTreasureToPouch, ensurePouchState } from './pouch_and_affinity_engine.js';

// 统一三势相克：猛攻克稳守，稳守克虚招，虚招克猛攻
export const STANCE_COUNTER = Object.freeze({
  fierce: 'steady',
  steady: 'feint',
  feint: 'fierce'
});

export function validateDeckLoadout(regularCardIds, trumpCardIds, mode, { practiceMode = false } = {}) {
  if (!Array.isArray(regularCardIds) || !Array.isArray(trumpCardIds)) {
    return { ok: false, error: '牌匣必须提供常驻牌与底牌数组' };
  }
  if (!practiceMode && regularCardIds.length !== 7) {
    return { ok: false, error: `常驻招式/辩词牌必须严格为 7 张，当前 ${regularCardIds.length} 张` };
  }
  if (practiceMode && (regularCardIds.length < 1 || regularCardIds.length > 7)) {
    return { ok: false, error: `演武手牌须为 1–7 张，当前 ${regularCardIds.length} 张` };
  }
  if (trumpCardIds.length > 2) {
    return { ok: false, error: `底牌上限为 2 张，当前 ${trumpCardIds.length} 张` };
  }
  for (const id of regularCardIds) {
    const c = CARD_BY_ID[id];
    const allowedTier = practiceMode ? (c?.tier === 'starter' || c?.tier === 'regular') : c?.tier === 'regular';
    if (!c || c.mode !== mode || !allowedTier) {
      return { ok: false, error: `非法常驻牌: ${id}` };
    }
  }
  for (const id of trumpCardIds) {
    const c = CARD_BY_ID[id];
    if (!c || c.mode !== mode || c.tier !== 'trump') {
      return { ok: false, error: `非法底牌: ${id}` };
    }
  }
  return { ok: true };
}

/**
 * 把柄双态（态一 · 揣怀持续被动拿捏威慑）：不消耗卡片，持续压低目标架势与抵抗意愿
 */
export function computePassiveDeterrence(leverageBag = [], targetId) {
  const active = (leverageBag || []).filter((c) => !c.consumed && c.targetId === targetId);
  const posturePenalty = Math.min(60, active.reduce((sum, c) => sum + (Number(c.deterrencePower) || 15), 0));
  return {
    activeCount: active.length,
    posturePenalty,
    intimidationRatio: Number((posturePenalty / 100).toFixed(2)),
    activeIds: active.map((c) => c.id)
  };
}

export function createDuelSession({
  mode = 'martial',
  fieldId = 'neutral_arena',
  title = '',
  practiceMode = false,
  mentorSteps = null,
  resolutionMode = 'spoils',
  storyAftermathCue = '',
  spoilsContext = null,
  equipmentBonuses = null,
  preDuelResolveBonus = 0,
  player,
  opponent,
  playerDeck,
  opponentDeck,
  leverageCards = [],
  favorCards = [],
  playerMaxResolve = 100,
  opponentMaxResolve = 100
}) {
  const validP = validateDeckLoadout(playerDeck.regular, playerDeck.trump || [], mode, { practiceMode });
  if (!validP.ok) throw new Error(`主角牌匣构筑非法: ${validP.error}`);

  // SPEC-141: 金军/女真武斗对手自动强制挂载女真骑战牌匣，严禁混入汉家枪法或「不动如山」
  const resolvedOppDeck = isJurchenOpponent(opponent) && mode === 'martial'
    ? resolveOpponentDeckForFighter(opponent, mode, opponentDeck)
    : opponentDeck;
  const validO = validateDeckLoadout(resolvedOppDeck.regular, resolvedOppDeck.trump || [], mode, { practiceMode });
  if (!validO.ok) throw new Error(`对手牌匣构筑非法: ${validO.error}`);

  const field = FIELD_MODIFIERS[fieldId] || FIELD_MODIFIERS.neutral_arena;
  const deterrence = computePassiveDeterrence(leverageCards, opponent.id);
  const eqBonus = {
    maxResolveBonus: Number(equipmentBonuses?.maxResolveBonus) || 0,
    powerBonus: Number(equipmentBonuses?.powerBonus) || 0,
    postureBonus: Number(equipmentBonuses?.postureBonus) || 0
  };
  const extraResolve = eqBonus.maxResolveBonus + Math.max(0, Number(preDuelResolveBonus) || 0);
  const finalPlayerMaxResolve = playerMaxResolve + extraResolve;

  const session = {
    mode,
    title: title || (mode === 'martial' ? '阵前武艺对决' : '朝堂奏对论政'),
    field,
    practiceMode: Boolean(practiceMode),
    resolutionMode: resolutionMode === 'story' ? 'story' : 'spoils',
    storyAftermathCue: storyAftermathCue || '',
    spoilsContext: spoilsContext || null,
    spoilsResult: null,
    spoilsSettled: false,
    mentorSteps: Array.isArray(mentorSteps) ? mentorSteps.map((s) => ({ ...s, unlockedCardIds: [...(s.unlockedCardIds || [])] })) : null,
    mentorStepIndex: 0,
    mentorMissCountOnStep: 0,
    pendingExchange: null,
    round: 0,
    status: 'active',
    winner: null,
    leverageDetonatedText: '',
    player: {
      id: player.id,
      name: player.name,
      stat: player.stat || 72,
      maxResolve: finalPlayerMaxResolve,
      resolve: finalPlayerMaxResolve,
      posture: 100,
      exposed: false,
      lastStance: null,
      equipmentBonuses: eqBonus,
      deck: { regular: [...playerDeck.regular], trump: [...(playerDeck.trump || [])] },
      usedTrumps: new Set()
    },
    opponent: {
      id: opponent.id,
      name: opponent.name,
      faction: opponent.faction || null,
      stat: opponent.stat || 80,
      maxResolve: opponentMaxResolve,
      resolve: opponentMaxResolve,
      posture: Math.max(20, 100 - deterrence.posturePenalty),
      exposed: deterrence.posturePenalty >= 40,
      lastStance: null,
      deck: { regular: [...resolvedOppDeck.regular], trump: [...(resolvedOppDeck.trump || [])] },
      usedTrumps: new Set()
    },
    deterrence,
    leverageCards,
    favorCards,
    log: [],
    getCurrentMentorStep() {
      if (!this.mentorSteps || this.mentorSteps.length === 0) return null;
      return this.mentorSteps[Math.min(this.mentorSteps.length - 1, this.mentorStepIndex)];
    },
    getUnlockedCardIds() {
      const step = this.getCurrentMentorStep();
      if (!step) return [...this.player.deck.regular, ...this.player.deck.trump];
      return [...step.unlockedCardIds];
    },
    getActiveTelegraph() {
      if (this.status !== 'active' || this.pendingExchange) return null;
      const step = this.getCurrentMentorStep();
      if (step) {
        const oCard = CARD_BY_ID[step.opponentCardId] || DUEL_CARDS[0];
        const oStance = UNIFIED_STANCES[oCard.stanceTag] || UNIFIED_STANCES.fierce;
        return {
          side: 'right',
          cardId: oCard.id,
          stanceTag: oStance.tag,
          stanceLabel: oStance.label,
          moveName: step.opponentMoveName || oCard.name,
          telegraphText: step.telegraphText || ''
        };
      }
      const oppReg = this.opponent.deck.regular || [];
      if (oppReg.length === 0) return null;
      const nextCardId = oppReg[this.round % oppReg.length];
      const oCard = CARD_BY_ID[nextCardId] || DUEL_CARDS[0];
      const oStance = UNIFIED_STANCES[oCard.stanceTag] || UNIFIED_STANCES.fierce;
      return {
        side: 'right',
        cardId: oCard.id,
        stanceTag: oStance.tag,
        stanceLabel: oStance.label,
        moveName: oCard.name,
        telegraphText: `${this.opponent.name}蓄势起手：${oCard.name}`
      };
    }
  };
  return session;
}

/**
 * SPEC-131: 周同拜师试枪
 */
export function createZhouTongMentorDuel(
  player = { id: 'yue_fei', name: '岳飞', stat: 72 },
  mentor = { id: 'zhou_tong', name: '周同', stat: 94 },
  { teachSignatureTrump = false } = {}
) {
  const starterDeck = { regular: ['wood_thrust', 'wood_guard', 'wood_feint'], trump: [] };
  const session = createDuelSession({
    mode: 'martial',
    fieldId: 'zhoutong_snow_yard',
    title: '周同草堂 · 寒霜试枪',
    practiceMode: true,
    resolutionMode: 'story',
    storyAftermathCue: '收枪拜谢恩师',
    player,
    opponent: mentor,
    playerDeck: starterDeck,
    opponentDeck: starterDeck,
    playerMaxResolve: 100,
    opponentMaxResolve: 160,
    mentorSteps: [
      {
        stepNumber: 1,
        phase: 'lesson_setback',
        unlockedCardIds: ['wood_thrust'],
        opponentCardId: 'wood_feint',
        opponentMoveName: '灵蛇引枪',
        telegraphText: '「先递你最拿手的一记直刺，让老夫看看你下盘稳不稳！」',
        praise: '「见了罢？只知猛攻直刺必落虚招圈套！今日传你『立定』与『虚晃』两式——再接老夫这一枪！」',
        coachOnMiss: '「先出直刺试手，亲身领会何谓空门！」',
        hideCounterCrib: false
      },
      {
        stepNumber: 2,
        phase: 'guided_counter',
        unlockedCardIds: ['wood_thrust', 'wood_guard', 'wood_feint'],
        opponentCardId: 'wood_thrust',
        opponentMoveName: '力贯中路',
        telegraphText: teachSignatureTrump
          ? '「力贯中路，势沉如山——绝技留待破铁壁，先以寻常招效借力化之！」'
          : '「力贯中路，势沉如山——细观下方三札招效，如何借力化之？」',
        praise: '「妙极！借力引偏，你竟一合便悟透了以虚破攻的巧劲！」',
        coachOnMiss: '「来势太沉不可硬架，细观三札招效——唯有虚招佯退方能借力破猛攻！」',
        hideCounterCrib: false
      },
      {
        stepNumber: 3,
        phase: 'independent_test',
        unlockedCardIds: ['wood_thrust', 'wood_guard', 'wood_feint'],
        opponentCardId: 'wood_guard',
        opponentMoveName: '铁壁固守',
        telegraphText: teachSignatureTrump
          ? '「老夫铁壁固守、门户森严——试以方才亲传的师门绝技贯破此关！」'
          : '「老夫铁壁固守、门户森严——莫看口诀，自己破开这一枪！」',
        praise: teachSignatureTrump
          ? '「好一记沥泉龙吟！盘龙抖杆直破重防，老夫这路压箱枪诀总算后继有人！」'
          : '「好小子！一枪震开门户，三招枪意已通，今日留课好生温习！」',
        praiseRegular: '「好一记直刺猛攻，果然破开了老夫铁壁固守！方才亲传的『沥泉龙吟斩旗』同为猛攻破守绝技，日后遇重甲强敌记得出鞘一试！」',
        coachOnMiss: '「门户既死守，稳守与虚招皆难入内——再试刚猛破甲之招！」',
        hideCounterCrib: true
      }
    ]
  });
  session.teachSignatureTrump = Boolean(teachSignatureTrump);
  return session;
}

/**
 * 剧情实景遭遇 1v1 紧凑战（汤阴集市震慑恶差 / 风陵渡截查金骑斥候）
 * 若主角已在序章淬炼解封压箱特技，自动装入底牌匣让玩家实战施放！
 */
export function createStorySkirmishDuel(
  presetId,
  player = { id: 'yue_fei', name: '岳飞', stat: 74 },
  { unlockedTrumps = [] } = {}
) {
  const validTrumps = (unlockedTrumps || [])
    .filter((id) => CARD_BY_ID[id]?.mode === 'martial' && CARD_BY_ID[id]?.tier === 'trump')
    .slice(0, 2);

  const starterDeck = {
    regular: ['wood_thrust', 'wood_guard', 'wood_feint'],
    trump: validTrumps
  };
  if (presetId === 'market_bailiff') {
    return createDuelSession({
      mode: 'martial',
      fieldId: 'tangyin_market_square',
      title: '汤阴集市 · 执枪慑恶差',
      practiceMode: true,
      resolutionMode: 'story',
      storyAftermathCue: '收枪回望街坊',
      spoilsContext: {
        lootItemId: 'heshuo_dried_ration',
        meritGain: 15,
        purseGuanGain: 0.06,
        skillKey: 'martial',
        skillGain: 2
      },
      player,
      opponent: { id: 'county_bailiff', name: '县衙恶差', stat: 56 },
      playerDeck: starterDeck,
      opponentDeck: { regular: ['wood_thrust', 'wood_feint', 'wood_guard'], trump: [] },
      playerMaxResolve: 100,
      opponentMaxResolve: 45
    });
  }
  const fenglingTrumps = validTrumps.length ? validTrumps : ['liquan_dragon_break'];
  const jinOpp = { id: 'jin_scout_captain', name: '金骑斥候百户', faction: 'jin_yanjing', stat: 76 };
  return createDuelSession({
    mode: 'martial',
    fieldId: 'fengling_yellow_river',
    title: '黄河风陵渡 · 截查金骑斥候',
    practiceMode: true,
    resolutionMode: 'story',
    storyAftermathCue: '会合王彦查验密报',
    spoilsContext: {
      lootItemId: 'jurchen_wolf_talisman',
      meritGain: 60,
      purseGuanGain: 0.25,
      skillKey: 'martial',
      skillGain: 3
    },
    player,
    opponent: jinOpp,
    playerDeck: {
      regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear', 'tiaohuache_charge', 'pear_blossom_sweep'],
      trump: fenglingTrumps
    },
    opponentDeck: resolveOpponentDeckForFighter(jinOpp, 'martial'),
    playerMaxResolve: 100,
    opponentMaxResolve: 72
  });
}

/**
 * 结算单回合 1v1 心理博弈（序章授艺 / 校场比武 / 阵前决胜 / 朝堂舌战全同构）
 */
export function playDuelExchange(session, playerMove, opponentMove = null) {
  if (session.status !== 'active') {
    throw new Error('该场 1v1 博弈已结束，不可继续出牌');
  }

  // 师父授艺考校模式
  if (session.mentorSteps) {
    const step = session.getCurrentMentorStep();
    const unlockedIds = session.getUnlockedCardIds();
    const pCard = CARD_BY_ID[playerMove?.cardId];
    if (!pCard) throw new Error(`未知秘技札: ${playerMove?.cardId}`);
    const isAllowedMentorTrump = Boolean(
      session.teachSignatureTrump &&
      Array.isArray(session.player.deck.trump) &&
      session.player.deck.trump.includes(pCard.id) &&
      !session.player.usedTrumps.has(pCard.id)
    );
    if (!unlockedIds.includes(pCard.id) && !isAllowedMentorTrump) {
      throw new Error(`此秘技札「${pCard.name}」尚未习得，暂不可打出`);
    }

    const oCard = CARD_BY_ID[opponentMove?.cardId || step.opponentCardId];
    const pStance = UNIFIED_STANCES[pCard.stanceTag];
    const oStance = UNIFIED_STANCES[oCard.stanceTag];
    const isSetbackLesson = step.phase === 'lesson_setback';
    const isTrumpStrike = isAllowedMentorTrump && pCard.tier === 'trump';
    // SPEC-155: 严守统一三势相克，绝技《沥泉龙吟斩旗》为猛攻(fierce/破守)，第 2 合对猛攻不得越权破招且保留至第 3 合
    const countered = !isSetbackLesson && STANCE_COUNTER[pCard.stanceTag] === oCard.stanceTag;

    const pResolveBefore = session.player.resolve;
    const pPostureBefore = session.player.posture;
    const oResolveBefore = session.opponent.resolve;
    const oPostureBefore = session.opponent.posture;

    session.round += 1;
    const outcomes = [];
    let damageToOpponent = 0;
    let damageToPlayer = 0;
    let retryRequired = false;
    let signatureTaughtCardId = null;

    if (isSetbackLesson) {
      session.player.posture = Math.max(20, session.player.posture - 26);
      session.player.resolve = Math.max(40, session.player.resolve - 14);
      damageToPlayer = Math.max(0, pResolveBefore - session.player.resolve);
      const lostPosture = Math.max(0, pPostureBefore - session.player.posture);
      outcomes.push({ label: `直刺落空 · 己方架势 -${lostPosture}`, tone: 'cinnabar' });
      if (session.teachSignatureTrump) {
        signatureTaughtCardId = 'liquan_dragon_break';
        if (!session.player.deck.trump.includes('liquan_dragon_break')) {
          session.player.deck.trump.push('liquan_dragon_break');
        }
        outcomes.push({ label: '亲传绝技《沥泉龙吟斩旗》', tone: 'gold' });
      } else {
        outcomes.push({ label: '习得「立定」「虚晃」', tone: 'gold' });
      }
      session.mentorStepIndex += 1;
      session.mentorMissCountOnStep = 0;
    } else if (countered) {
      if (isTrumpStrike) {
        session.player.usedTrumps.add(pCard.id);
      }
      const rawDmg = isTrumpStrike ? 46 : (step.stepNumber >= 3 ? 38 : 34);
      session.opponent.posture = Math.max(16, session.opponent.posture - (isTrumpStrike ? 44 : 34));
      session.opponent.resolve = Math.max(58, session.opponent.resolve - rawDmg);
      session.player.posture = Math.min(100, session.player.posture + 18);
      damageToOpponent = Math.max(0, oResolveBefore - session.opponent.resolve);
      outcomes.push({ label: `震退师父 · 气势 -${damageToOpponent}`, tone: 'gold' });
      outcomes.push({ label: isTrumpStrike ? '绝技贯通 · 武艺 +4' : '武艺 +3', tone: 'jade' });
      session.mentorStepIndex += 1;
      session.mentorMissCountOnStep = 0;
      if (session.mentorStepIndex >= session.mentorSteps.length) {
        session.status = 'finished';
        session.winner = 'player';
      }
    } else {
      retryRequired = true;
      session.mentorMissCountOnStep = (session.mentorMissCountOnStep || 0) + 1;
      session.player.posture = Math.max(20, session.player.posture - 22);
      session.player.resolve = Math.max(30, session.player.resolve - 14);
      damageToPlayer = Math.max(0, pResolveBefore - session.player.resolve);
      const lostPosture = Math.max(0, pPostureBefore - session.player.posture);
      outcomes.push({ label: `己方气势 -${damageToPlayer} · 架势 -${lostPosture}`, tone: 'cinnabar' });
    }

    const playerResolveDelta = session.player.resolve - pResolveBefore;
    const playerPostureDelta = session.player.posture - pPostureBefore;
    const opponentResolveDelta = session.opponent.resolve - oResolveBefore;
    const opponentPostureDelta = session.opponent.posture - oPostureBefore;

    session.opponent.exposed = session.opponent.posture <= 25;
    session.player.exposed = session.player.posture <= 25;
    session.player.lastStance = pCard.stanceTag;
    session.opponent.lastStance = oCard.stanceTag;

    const coachLine = isSetbackLesson
      ? (signatureTaughtCardId
        ? '「见了罢？寻常平刺难破百战重防！今日为师亲传猛攻破守绝技『沥泉龙吟斩旗』，并点透『立定』『虚晃』两式——拜领入匣，再拆为师两枪！」'
        : step.praise)
      : countered
        ? (step.stepNumber >= 3 && session.teachSignatureTrump && !isTrumpStrike
          ? (step.praiseRegular || '「好一记直刺猛攻，破开了老夫铁壁固守！方才亲传的『沥泉龙吟斩旗』留待阵前遇重甲强敌再显神威！」')
          : step.praise)
        : (isTrumpStrike && step.stepNumber === 2
          ? '「『沥泉龙吟斩旗』乃猛攻破守绝技，留待老夫铁壁固守时再施！眼下力贯中路势沉，须以普通『虚晃（虚 · 破攻）』借力化之！」'
          : (session.mentorMissCountOnStep >= 2
            ? `${step.coachOnMiss}（记准：攻破守、守破虚、虚破攻。）`
            : step.coachOnMiss));

    const activeCard = countered ? pCard : oCard;
    const entry = {
      round: session.round,
      stepNumber: step.stepNumber,
      lessonSetback: isSetbackLesson,
      signatureTaughtCardId,
      playerCardId: pCard.id,
      playerCard: pCard.name,
      playerStanceLabel: pStance.label,
      opponentCardId: oCard.id,
      opponentCard: step.opponentMoveName || oCard.name,
      opponentStanceTag: oCard.stanceTag,
      opponentStanceLabel: oStance.label,
      countered,
      retryRequired,
      completed: session.status === 'finished',
      damageToOpponent,
      damageToPlayer,
      playerResolve: session.player.resolve,
      opponentResolve: session.opponent.resolve,
      playerResolveDelta,
      playerPostureDelta,
      opponentResolveDelta,
      opponentPostureDelta,
      postureDelta: { player: playerPostureDelta, opponent: opponentPostureDelta },
      moraleDelta: { player: playerResolveDelta, opponent: opponentResolveDelta },
      coachLine,
      outcomes,
      clashVisual: {
        attackerSide: countered ? 'left' : 'right',
        defenderSide: countered ? 'right' : 'left',
        cardId: activeCard.id,
        stanceTag: activeCard.stanceTag,
        vfxProfile: activeCard.vfxProfile || 'spear_pierce',
        artSrc: activeCard.artSrc,
        cutInArtSrc: (countered && isTrumpStrike) ? pCard.artSrc : null,
        cutInSeal: (countered && isTrumpStrike) ? '师门绝技' : null,
        cutInTagline: (countered && isTrumpStrike) ? '铁臂亲传 · 盘龙一击贯重甲' : null,
        isSignature: Boolean(countered && isTrumpStrike),
        moveName: countered ? pCard.name : (step.opponentMoveName || oCard.name),
        heavyImpact: Boolean(session.status === 'finished' || !countered || isTrumpStrike),
        impactText: isSetbackLesson ? '被荡开！' : (isTrumpStrike && countered ? '绝技破防！' : (countered ? '破招！' : '被破势！'))
      },
      summary: isSetbackLesson
        ? `${pCard.name}（${pStance.label}）被周同「${step.opponentMoveName}（${oStance.label}）」借力荡开`
        : `${pCard.name}（${pStance.label}）${countered ? '破' : '落入'}${step.opponentMoveName || oCard.name}（${oStance.label}）`
    };
    session.log.push(entry);
    return entry;
  }

  session.round += 1;

  // 态二：拍桌亮出【阴私把柄牌】 -> 当庭/当场实证秒杀并触发专属铁证切镜
  if (playerMove?.leverageCardId) {
    const card = (session.leverageCards || []).find((c) => c.id === playerMove.leverageCardId);
    if (!card) throw new Error(`未持有把柄牌: ${playerMove.leverageCardId}`);
    if (card.consumed) throw new Error(`把柄牌已核销，不可重复引爆: ${card.id}`);
    if (card.targetId !== session.opponent.id) {
      throw new Error(`目标不匹配（张冠李戴）：该把柄指向 ${card.targetId}，而非当前对手 ${session.opponent.id}`);
    }
    const oResBefore = session.opponent.resolve;
    const oPosBefore = session.opponent.posture;
    card.consumed = true;
    session.leverageDetonatedText = card.evidenceText;
    session.opponent.posture = 0;
    session.opponent.resolve = 0;
    session.status = 'finished';
    session.winner = 'player';
    const opponentResolveDelta = session.opponent.resolve - oResBefore;
    const opponentPostureDelta = session.opponent.posture - oPosBefore;
    const spVis = SPECIAL_MOVE_VISUALS.leverage_iron_proof;
    const entry = {
      round: session.round,
      leverageDetonated: true,
      evidenceText: card.evidenceText,
      countered: true,
      playerResolveDelta: 0,
      playerPostureDelta: 0,
      opponentResolveDelta,
      opponentPostureDelta,
      postureDelta: { player: 0, opponent: opponentPostureDelta },
      moraleDelta: { player: 0, opponent: opponentResolveDelta },
      clashVisual: {
        attackerSide: 'left',
        defenderSide: 'right',
        cardId: spVis.id,
        stanceTag: spVis.stanceTag,
        vfxProfile: spVis.vfxProfile,
        artSrc: spVis.cutInArtSrc,
        cutInArtSrc: spVis.cutInArtSrc,
        cutInSeal: spVis.cutInSeal,
        cutInTagline: spVis.cutInTagline,
        isSignature: true,
        moveName: '铁证如山',
        heavyImpact: true,
        impactText: '实证绝杀！'
      },
      outcomes: [{ label: '实证绝杀 · 对手崩盘', tone: 'gold' }],
      finishingInscription: `拍案亮出铁证如山，${session.opponent.name}当庭失色崩盘`,
      summary: `${session.player.name}拍案亮出铁证，${session.opponent.name}面如土色当场崩盘`
    };
    session.log.push(entry);
    return entry;
  }

  // 【人情援护牌】：一击绝杀重创并触发专属援军切镜
  if (playerMove?.favorCardId) {
    const favor = (session.favorCards || []).find((f) => f.id === playerMove.favorCardId);
    if (!favor || favor.consumed) throw new Error(`人情援护牌不可用: ${playerMove.favorCardId}`);
    const oResBefore = session.opponent.resolve;
    const oPosBefore = session.opponent.posture;
    favor.consumed = true;
    const dmg = favor.power || 110;
    session.opponent.resolve = Math.max(0, session.opponent.resolve - dmg);
    session.opponent.posture = 0;
    if (session.opponent.resolve <= 0) {
      session.status = 'finished';
      session.winner = 'player';
    }
    const opponentResolveDelta = session.opponent.resolve - oResBefore;
    const opponentPostureDelta = session.opponent.posture - oPosBefore;
    const spVis = SPECIAL_MOVE_VISUALS.ally_favor_strike;
    const entry = {
      round: session.round,
      favorTriggered: true,
      countered: true,
      damageToOpponent: Math.abs(opponentResolveDelta),
      damageToPlayer: 0,
      playerResolveDelta: 0,
      playerPostureDelta: 0,
      opponentResolveDelta,
      opponentPostureDelta,
      postureDelta: { player: 0, opponent: opponentPostureDelta },
      moraleDelta: { player: 0, opponent: opponentResolveDelta },
      clashVisual: {
        attackerSide: 'left',
        defenderSide: 'right',
        cardId: spVis.id,
        stanceTag: spVis.stanceTag,
        vfxProfile: spVis.vfxProfile,
        artSrc: spVis.cutInArtSrc,
        cutInArtSrc: spVis.cutInArtSrc,
        cutInSeal: spVis.cutInSeal,
        cutInTagline: spVis.cutInTagline,
        isSignature: true,
        moveName: favor.label || '故交援护',
        heavyImpact: true,
        impactText: `故交援护 -${dmg}`
      },
      outcomes: [{ label: `故交援护 · 气势 -${dmg}`, tone: 'gold' }],
      finishingInscription: `${favor.label || '袍泽驰援'}破围而出，${session.opponent.name}气势溃散`,
      summary: `${favor.label || '故交援护'}雷霆破阵，重创${session.opponent.name}`
    };
    session.log.push(entry);
    return entry;
  }

  const pCard = CARD_BY_ID[playerMove.cardId];
  const oCard = CARD_BY_ID[opponentMove.cardId];
  if (!pCard || pCard.mode !== session.mode) throw new Error(`主角出牌非法: ${playerMove.cardId}`);
  if (!oCard || oCard.mode !== session.mode) throw new Error(`对手出牌非法: ${opponentMove.cardId}`);

  if (pCard.tier === 'trump') {
    if (session.player.usedTrumps.has(pCard.id)) throw new Error(`底牌不可重复打出: ${pCard.id}`);
    session.player.usedTrumps.add(pCard.id);
  }

  const pResolveBefore = session.player.resolve;
  const pPostureBefore = session.player.posture;
  const oResolveBefore = session.opponent.resolve;
  const oPostureBefore = session.opponent.posture;

  const field = session.field;
  const pFieldMult = field.stanceMultipliers[pCard.stanceTag] || 1;
  const oFieldMult = field.stanceMultipliers[oCard.stanceTag] || 1;

  const pCounter = STANCE_COUNTER[pCard.stanceTag] === oCard.stanceTag ? 1.3 : 1.0;
  const oCounter = STANCE_COUNTER[oCard.stanceTag] === pCard.stanceTag ? 1.3 : 1.0;

  const pCombo = pCard.comboFrom && session.player.lastStance === pCard.comboFrom ? 1.25 : 1.0;
  const oCombo = oCard.comboFrom && session.opponent.lastStance === oCard.comboFrom ? 1.25 : 1.0;

  const pSynergy = pCard.fieldSynergy === field.id ? 1.15 : 1.0;
  const oSynergy = oCard.fieldSynergy === field.id ? 1.15 : 1.0;

  const pExposedMult = session.opponent.exposed ? 1.35 : 1.0;
  const oExposedMult = session.player.exposed ? 1.35 : 1.0;

  const statRatioP = 0.7 + (session.player.stat / 100) * 0.5;
  const statRatioO = 0.7 + (session.opponent.stat / 100) * 0.5;
  const eqPower = session.mode === 'martial' ? (Number(session.player.equipmentBonuses?.powerBonus) || 0) : 0;
  const eqPosture = session.mode === 'martial' ? (Number(session.player.equipmentBonuses?.postureBonus) || 0) : 0;

  const damageToOpponent = Math.round((pCard.basePower + eqPower) * statRatioP * pFieldMult * pCounter * pCombo * pSynergy * pExposedMult);
  const rawDamageToPlayer = Math.round(oCard.basePower * statRatioO * oFieldMult * oCounter * oCombo * oSynergy * oExposedMult);

  session.opponent.posture = Math.max(0, session.opponent.posture - Math.round((pCard.postureDamage + eqPosture) * pCounter));
  session.opponent.exposed = session.opponent.posture <= 25;

  // SPEC-141: 决胜合单边终结铁律——对手气势归零落败的一合，不再承受败者反伤与“回敬”日志割裂
  let damageToPlayer = rawDamageToPlayer;
  session.opponent.resolve = Math.max(0, session.opponent.resolve - damageToOpponent);
  if (session.opponent.resolve <= 0) {
    damageToPlayer = 0;
    session.status = 'finished';
    session.winner = 'player';
  } else {
    session.player.posture = Math.max(0, session.player.posture - Math.round(oCard.postureDamage * oCounter));
    session.player.exposed = session.player.posture <= 25;
    session.player.resolve = Math.max(0, session.player.resolve - damageToPlayer);
    if (session.player.resolve <= 0) {
      session.status = 'finished';
      session.winner = 'opponent';
    }
  }

  const playerResolveDelta = session.player.resolve - pResolveBefore;
  const playerPostureDelta = session.player.posture - pPostureBefore;
  const opponentResolveDelta = session.opponent.resolve - oResolveBefore;
  const opponentPostureDelta = session.opponent.posture - oPostureBefore;

  session.player.lastStance = pCard.stanceTag;
  session.opponent.lastStance = oCard.stanceTag;

  const pStance = UNIFIED_STANCES[pCard.stanceTag];
  const oStance = UNIFIED_STANCES[oCard.stanceTag];
  const playerIsSig = Boolean(pCard.isSignature || pCard.tier === 'trump');
  const oppDominated = session.winner !== 'player' && !playerIsSig && Boolean(oCounter > 1 || damageToPlayer > damageToOpponent);
  const actingCard = oppDominated ? oCard : pCard;

  let finishingInscription = '';
  let cleanSummary = '';
  if (session.status === 'finished') {
    if (session.winner === 'player') {
      if (playerIsSig) {
        finishingInscription = `压箱绝艺「${pCard.name}」雷霆落势，${session.opponent.name}气势尽溃`;
      } else if (session.mode === 'debate') {
        finishingInscription = `一语「${pCard.name}」直折「${oCard.name}」，${session.opponent.name}词穷失色`;
      } else {
        finishingInscription = `一式「${pCard.name}」破开「${oCard.name}」，${session.opponent.name}兵锋折服`;
      }
    } else {
      finishingInscription = session.mode === 'debate'
        ? `${session.opponent.name}「${oCard.name}」攻心极骤，暂退整理辞锋`
        : `${session.opponent.name}「${oCard.name}」来势极骤，暂且收枪整阵`;
    }
    cleanSummary = finishingInscription;
  } else {
    cleanSummary = pCounter > 1
      ? `第 ${session.round} 合：「${pCard.name}」破开「${oCard.name}」，占得上风`
      : oCounter > 1
        ? `第 ${session.round} 合：「${oCard.name}」压制「${pCard.name}」，敌势占先`
        : `第 ${session.round} 合：「${pCard.name}」对「${oCard.name}」，双锋硬撼`;
  }

  const entry = {
    round: session.round,
    playerCard: pCard.name,
    playerCardId: pCard.id,
    playerStanceLabel: pStance.label,
    opponentCardId: oCard.id,
    opponentCard: oCard.name,
    opponentStanceTag: oCard.stanceTag,
    opponentStanceLabel: oStance.label,
    countered: pCounter > 1,
    opponentCountered: oCounter > 1 && damageToPlayer > 0,
    damageToOpponent,
    damageToPlayer,
    playerResolve: session.player.resolve,
    opponentResolve: session.opponent.resolve,
    playerResolveDelta,
    playerPostureDelta,
    opponentResolveDelta,
    opponentPostureDelta,
    postureDelta: { player: playerPostureDelta, opponent: opponentPostureDelta },
    moraleDelta: { player: playerResolveDelta, opponent: opponentResolveDelta },
    suspicionDelta: pCard.stanceTag === 'fierce' ? (field.suspicionPenaltyOnFierce || 0) : 0,
    clashVisual: {
      attackerSide: oppDominated ? 'right' : 'left',
      defenderSide: oppDominated ? 'left' : 'right',
      cardId: actingCard.id,
      stanceTag: actingCard.stanceTag,
      vfxProfile: actingCard.vfxProfile || (session.mode === 'debate' ? 'debate_decree' : 'spear_pierce'),
      artSrc: actingCard.artSrc,
      cutInArtSrc: actingCard.cutInArtSrc || null,
      cutInSeal: actingCard.cutInSeal || (playerIsSig ? '绝技' : ''),
      cutInTagline: actingCard.cutInTagline || '',
      isSignature: Boolean(actingCard.isSignature || actingCard.tier === 'trump'),
      moveName: actingCard.name,
      heavyImpact: Boolean(playerIsSig || oppDominated || pCounter > 1 || damageToOpponent >= 32 || session.status === 'finished'),
      impactText: oppDominated
        ? `我方气势 -${damageToPlayer}`
        : (playerIsSig ? `绝技重创 -${damageToOpponent}` : `气势 -${damageToOpponent}`)
    },
    outcomes: damageToPlayer > 0
      ? [
          { label: `敌气势 -${damageToOpponent}`, tone: pCounter > 1 || playerIsSig ? 'gold' : 'jade' },
          { label: `己气势 -${damageToPlayer}`, tone: oCounter > 1 ? 'cinnabar' : 'amber' }
        ]
      : [{ label: `一击定胜 · 敌势归零`, tone: 'gold' }],
    finishingInscription,
    summary: cleanSummary
  };
  session.log.push(entry);
  return entry;
}

function pickDefaultDuelLootId(session) {
  if (session?.spoilsContext?.lootItemId && TREASURE_BY_ID[session.spoilsContext.lootItemId]) {
    return session.spoilsContext.lootItemId;
  }
  if (session?.mode === 'debate') {
    if ((session.opponent?.stat || 70) >= 82) return 'chunqiu_zhuan_copy';
    return 'granary_abacus_book';
  }
  if (isJurchenOpponent(session?.opponent)) {
    return (session.opponent?.stat || 70) >= 84 ? 'jin_officer_seal' : 'jurchen_wolf_talisman';
  }
  if ((session?.opponent?.stat || 70) >= 82) return 'iron_piercer_spearhead';
  return 'drill_spear_manual';
}

function detectSkillBreakthrough(label, before, after) {
  for (const milestone of [70, 80, 90, 100]) {
    if (before < milestone && after >= milestone) {
      const zhNum = { 70: '七十', 80: '八十', 90: '九十', 100: '百艺圆满' }[milestone];
      return `${label}破${zhNum} · 境遇豁然精进`;
    }
  }
  return null;
}

/**
 * SPEC-132 / SPEC-141: 全战斗（自由切磋/朝堂舌战/story 剧情战）统一幂等战果与三件套收获结算
 * 三件套：入囊宝物 + 钱财/功勋 + 修为跃迁（旧值➔新值），并真实接通 attemptEnlightenmentUnlock 与破境反馈
 */
export function settleDuelSpoils(gameState, session) {
  if (!session) return null;
  if (session.spoilsResult) return session.spoilsResult;

  const won = session.winner === 'player';
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const ctx = session.spoilsContext || {};
  const transitions = [];
  const unlockNotes = [];
  const lootItems = [];
  const enlightenedCards = [];
  const breakthroughs = [];

  if (gameState) ensurePouchState(gameState);

  if (session.mode === 'debate') {
    const skKey = ctx.skillKey || 'rhetoric';
    const oldRhet = player?.skills?.[skKey] ?? 60;
    const deltaRhet = Number.isFinite(ctx.skillGain)
      ? (won ? ctx.skillGain : Math.max(1, Math.floor(ctx.skillGain / 2)))
      : (won ? ((session.opponent?.stat || 70) >= 82 ? 4 : 3) : 1);
    if (player?.skills) {
      player.skills[skKey] = Math.min(120, oldRhet + deltaRhet);
      transitions.push({ label: '纵横辩才', before: `${oldRhet}`, after: `${player.skills[skKey]}`, tone: 'gold' });
      const bt = detectSkillBreakthrough('辩才', oldRhet, player.skills[skKey]);
      if (bt) {
        breakthroughs.push(bt);
        unlockNotes.push(bt);
      }
    }

    const oldMerit = Number(gameState?.merit) || 0;
    const deltaMerit = Number.isFinite(ctx.meritGain) ? (won ? ctx.meritGain : Math.max(8, Math.round(ctx.meritGain * 0.3))) : (won ? 40 : 10);
    if (gameState) {
      gameState.merit = oldMerit + deltaMerit;
      transitions.push({ label: '朝野清望', before: `${oldMerit}`, after: `${gameState.merit}`, tone: 'jade' });
    }

    if (won && gameState?.ledger) {
      const oldPurse = gameState.ledger.personalPurse || 0;
      const bonus = Number.isFinite(ctx.purseGuanGain) ? ctx.purseGuanGain : 0.2;
      if (bonus > 0) {
        gameState.ledger.personalPurse = roundSongGuan(oldPurse + bonus);
        transitions.push({
          label: '赏赐盘缠',
          before: formatSongCurrency(oldPurse),
          after: formatSongCurrency(gameState.ledger.personalPurse),
          tone: 'amber'
        });
      }
    }

    if (won && gameState?.court) {
      const oldMight = gameState.court.militaryMight ?? gameState.court.northernMight ?? 50;
      const oldQin = gameState.court.qinPower ?? gameState.court.qinFactionPower ?? 40;
      gameState.court.militaryMight = Math.min(100, oldMight + 6);
      gameState.court.northernMight = Math.min(100, (gameState.court.northernMight ?? oldMight) + 6);
      gameState.court.qinPower = Math.max(0, oldQin - 12);
      gameState.court.qinFactionPower = Math.max(0, (gameState.court.qinFactionPower ?? oldQin) - 12);
      transitions.push({ label: '主战声势', before: `${oldMight}`, after: `${gameState.court.militaryMight}`, tone: 'cinnabar' });
    }

    if (session.leverageDetonatedText) {
      unlockNotes.push(`当庭核销铁证：「${session.leverageDetonatedText.slice(0, 18)}」`);
    }

    // 真实接通 attemptEnlightenmentUnlock：朝堂辩胜顿悟压箱绝疏
    if (won && player) {
      const hadCleanse = player.unlockedDuelCards instanceof Set
        ? player.unlockedDuelCards.has('cleanse_court_edict')
        : Array.isArray(player.unlockedDuelCards) && player.unlockedDuelCards.includes('cleanse_court_edict');
      if (!hadCleanse) {
        const enl = attemptEnlightenmentUnlock(player, 'court_debate_awakening', {
          debateWon: true,
          leverageUsed: Boolean(session.leverageDetonatedText),
          rhetoricSkill: player.skills?.rhetoric || 0
        });
        if (enl.unlocked) {
          enlightenedCards.push(enl.cardId);
          if (gameState?.unlockedCards instanceof Set) gameState.unlockedCards.add(enl.cardId);
          else if (Array.isArray(gameState?.unlockedCards) && !gameState.unlockedCards.includes(enl.cardId)) gameState.unlockedCards.push(enl.cardId);
          unlockNotes.push(`慷慨抗疏顿悟压箱绝疏：「${CARD_BY_ID[enl.cardId]?.name || enl.cardId}」`);
        }
      }
      if ((player.skills?.rhetoric || 0) >= 74) {
        const unlocked = gameState?.unlockedCards;
        const hasCard = unlocked instanceof Set ? unlocked.has('manjianghong_oath') : Array.isArray(unlocked) && unlocked.includes('manjianghong_oath');
        if (unlocked && !hasCard) {
          if (unlocked instanceof Set) unlocked.add('manjianghong_oath');
          else unlocked.push('manjianghong_oath');
          enlightenedCards.push('manjianghong_oath');
          unlockNotes.push('朝堂论辩激昂顿悟压箱绝唱：「满江红·泣血抗疏」');
        }
      }
    }
  } else {
    const skKey = ctx.skillKey || 'martial';
    const oldMartial = player?.skills?.[skKey] ?? 70;
    const deltaMartial = Number.isFinite(ctx.skillGain)
      ? (won ? ctx.skillGain : Math.max(1, Math.floor(ctx.skillGain / 2)))
      : (won ? ((session.opponent?.stat || 70) >= 82 ? 4 : 3) : 1);
    if (player?.skills) {
      player.skills[skKey] = Math.min(120, oldMartial + deltaMartial);
      transitions.push({ label: '武艺修为', before: `${oldMartial}`, after: `${player.skills[skKey]}`, tone: 'gold' });
      const bt = detectSkillBreakthrough('武艺', oldMartial, player.skills[skKey]);
      if (bt) {
        breakthroughs.push(bt);
        unlockNotes.push(bt);
      }
    }

    const oldMerit = Number(gameState?.merit) || 0;
    const deltaMerit = Number.isFinite(ctx.meritGain)
      ? (won ? ctx.meritGain : Math.max(8, Math.round(ctx.meritGain * 0.3)))
      : (won ? ((session.opponent?.stat || 70) >= 82 ? 50 : 35) : 8);
    if (gameState) {
      gameState.merit = oldMerit + deltaMerit;
      transitions.push({ label: '军门功勋', before: `${oldMerit}`, after: `${gameState.merit}`, tone: 'jade' });
    }

    if (won && gameState?.ledger) {
      const oldPurse = gameState.ledger.personalPurse || 0;
      const bonus = Number.isFinite(ctx.purseGuanGain)
        ? ctx.purseGuanGain
        : ((session.opponent?.stat || 70) >= 82 ? 0.35 : 0.18);
      if (bonus > 0) {
        gameState.ledger.personalPurse = roundSongGuan(oldPurse + bonus);
        transitions.push({
          label: session.resolutionMode === 'story' ? '战后缴获' : '校场赏银',
          before: formatSongCurrency(oldPurse),
          after: formatSongCurrency(gameState.ledger.personalPurse),
          tone: 'amber'
        });
      }
    }

    // 真实接通 attemptEnlightenmentUnlock：低血险境反杀顿悟「双锤震浮屠」+ 枪势贯通顿悟「沥泉龙吟斩旗」
    if (won && player) {
      const hadHammer = player.unlockedDuelCards instanceof Set
        ? player.unlockedDuelCards.has('twin_hammer_quake')
        : Array.isArray(player.unlockedDuelCards) && player.unlockedDuelCards.includes('twin_hammer_quake');
      if (!hadHammer && session.player.resolve <= 45) {
        const enlBrink = attemptEnlightenmentUnlock(player, 'xiaoshang_brink_awakening', {
          survivedLowHp: true,
          inBattle: true
        });
        if (enlBrink.unlocked) {
          enlightenedCards.push(enlBrink.cardId);
          if (gameState?.unlockedCards instanceof Set) gameState.unlockedCards.add(enlBrink.cardId);
          else if (Array.isArray(gameState?.unlockedCards) && !gameState.unlockedCards.includes(enlBrink.cardId)) gameState.unlockedCards.push(enlBrink.cardId);
          unlockNotes.push(`生死险境逆转顿悟压箱绝技：「${CARD_BY_ID[enlBrink.cardId]?.name || enlBrink.cardId}」`);
        }
      }
      if ((player.skills?.martial || 0) >= 78) {
        const hadDragon = gameState?.unlockedCards instanceof Set
          ? gameState.unlockedCards.has('liquan_dragon_break')
          : Array.isArray(gameState?.unlockedCards) && gameState.unlockedCards.includes('liquan_dragon_break');
        if (!hadDragon) {
          const enlSpear = attemptEnlightenmentUnlock(player, 'zhou_tong_spear_trial', {
            mentorPresent: true,
            duelWon: true
          });
          if (enlSpear.unlocked) {
            enlightenedCards.push(enlSpear.cardId);
            if (gameState?.unlockedCards instanceof Set) gameState.unlockedCards.add(enlSpear.cardId);
            else if (Array.isArray(gameState?.unlockedCards) && !gameState.unlockedCards.includes(enlSpear.cardId)) gameState.unlockedCards.push(enlSpear.cardId);
            unlockNotes.push('临阵枪势贯通，顿悟压箱奥义：「沥泉龙吟斩旗」');
          }
        }
      }
    }
  }

  // 三件套核心之一：胜后战利宝物真实入随身锦囊
  if (won && gameState) {
    const lootId = pickDefaultDuelLootId(session);
    const lootDef = TREASURE_BY_ID[lootId];
    if (lootDef) {
      addTreasureToPouch(gameState, lootDef.id, {
        qty: 1,
        source: session.title || '阵前缴获',
        markUnseen: true
      });
      lootItems.push({
        itemId: lootDef.id,
        name: lootDef.name,
        categoryLabel: TREASURE_CATEGORIES[lootDef.category]?.label || '随身器物',
        sealChar: lootDef.sealChar,
        rarity: lootDef.rarity,
        artSrc: lootDef.artSrc,
        summary: lootDef.description
      });
    }
  }

  const isStory = session.resolutionMode === 'story';
  const result = {
    won,
    mode: session.mode,
    resolutionMode: session.resolutionMode,
    verdictSeal: won ? (session.round <= 3 ? '大胜' : '胜') : '惜败',
    verdictTitle: won
      ? (session.mode === 'debate' ? `殿前折服${session.opponent.name}` : `阵前折服${session.opponent.name}`)
      : `与${session.opponent.name}激战惜败`,
    summaryLine: won
      ? (lootItems.length
        ? `战利器物已入随身锦囊，修为、功勋与盘缠俱已实录在册。`
        : '一番交锋大获全胜，修为、功勋与盘缠俱已实录在册。')
      : '虽一时落入下风，却摸清了对手起势套路，略增实战心得。',
    transitions,
    lootItems,
    enlightenedCards,
    breakthroughs,
    unlockNotes,
    exitLabel: isStory
      ? (session.storyAftermathCue || (won ? '收枪听其分说' : '强撑起身迎后事'))
      : (session.mode === 'debate' ? '退朝回城' : '收枪归城')
  };

  session.spoilsResult = result;
  session.spoilsSettled = true;
  return result;
}

/**
 * 名师问对 / 生死险境 / 名胜游历顿悟解锁秘技（零空点修业读条）
 */
export function attemptEnlightenmentUnlock(charState, trialId, context = {}) {
  const trial = ENLIGHTENMENT_TRIALS.find((t) => t.id === trialId);
  if (!trial) throw new Error(`未知顿悟试炼: ${trialId}`);
  const passed = trial.check(context);
  if (!passed) {
    return { unlocked: false, trialId, reason: `尚未达成「${trial.title}」顿悟条件` };
  }
  if (!charState.unlockedDuelCards) charState.unlockedDuelCards = new Set();
  if (charState.unlockedDuelCards instanceof Set) {
    charState.unlockedDuelCards.add(trial.unlockCardId);
  } else if (!charState.unlockedDuelCards.includes(trial.unlockCardId)) {
    charState.unlockedDuelCards.push(trial.unlockCardId);
  }
  return {
    unlocked: true,
    trialId,
    cardId: trial.unlockCardId,
    message: `历经「${trial.title}」，豁然顿悟秘技 ${trial.unlockCardId}！`
  };
}
