/**
 * SPEC-111 / SPEC-131: 相州汤阴 RPG 新手村自主开篇状态机与五阶成长引擎
 * - 开局 <= 3 拍即交还行动权，开放 5 处实景地标自由往来生活
 * - 靖康危机从村口流民、集市借军需盘剥层层渗入，时辰严格按 晨曦 -> 午时 -> 暮色 -> 子夜 演进
 * - 全周期遵循 1 贯 = 1000 文真实账本（300文 = 0.3贯，80文 = 0.08贯）
 */

import { TREASURE_BY_ID } from '../data/song_treasures_and_affinity.js';
import { formatSongCurrency, roundSongGuan } from './character_career_and_ledger.js';
import {
  addTreasureToPouch,
  advanceCharacterRelation,
  ensureCharacterRelationState,
  ensurePouchState,
  equipTreasure
} from './pouch_and_affinity_engine.js';

export const PROLOGUE_ACTS = Object.freeze([
  'title',
  'cottage_dawn',
  'tangyin_hub',
  'tangyin_interior',
  'scene_active',
  'zhoutong_sparring',
  'market_duel',
  'tattoo_ritual',
  'completed'
]);

export const TANGYIN_LOCATIONS = Object.freeze([
  'cottage',
  'village_gate',
  'zhoutong_yard',
  'market',
  'city_gate'
]);

export const TANGYIN_SANDBOX_LOCATIONS = Object.freeze([
  'cottage',
  'zhoutong_yard',
  'market',
  'smithy',
  'clinic',
  'tavern',
  'city_gate'
]);

export const TANGYIN_NIGHT_OPEN_LOCATIONS = Object.freeze([
  'cottage',
  'tavern'
]);

export function normalizeTangyinLocationId(locationId, isSandbox = false) {
  if (isSandbox && locationId === 'village_gate') return 'tavern';
  return locationId;
}

export const CAREER_TIERS = Object.freeze({
  1: { tier: 1, title: '白身庄客', desc: '相州汤阴农家子，无官无兵，唯怀一腔血性。' },
  2: { tier: 2, title: '效用小校', desc: '投效东京留守司，领小额公差，麾下初聚亲随一队。' },
  3: { tier: 3, title: '偏将统制', desc: '独当一面，可编练精锐营伍、暗探敌情、筹谋江淮。' },
  4: { tier: 4, title: '开府节度使', desc: '开府一方，执掌大军军需，直面行在朝局暗流。' },
  5: { tier: 5, title: '宣抚大帅', desc: '节制诸军北伐中原，一念定山河气运。' }
});

export const TANGYIN_VILLAGE_LEVELS = Object.freeze({
  1: { level: 1, title: '寒霜凋敝', note: '冬风透篱、恶差横行，乡亲各顾饥寒' },
  2: { level: 2, title: '烟火初安', note: '茅舍暖灯、公秤立威，邻里渐有靠山' },
  3: { level: 3, title: '乡勇守望', note: '粥棚施温、木栅齐心，乱世中守住一方故土' }
});

export const TANGYIN_SELF_UPGRADES = Object.freeze([
  {
    id: 'temper_spear_dragon',
    title: '淬枪破锋 · 解封奥义「沥泉龙吟斩旗」',
    beforeLabel: '白蜡初式三招',
    afterLabel: '压箱奥义入匣 · 武艺 +3',
    costRenown: 15,
    costCopper: 0,
    unlockCheck: (p) => Boolean(p?.flags?.zhouTongCleared),
    unlockHint: '赴周同草堂初试三合枪法后启封',
    unlockedCardId: 'liquan_dragon_break'
  },
  {
    id: 'drill_martial_tier',
    title: '草堂桩功 · 劲力精进',
    beforeLabel: '初窥下盘',
    afterLabel: '武艺 +4 · 气力回满',
    costRenown: 15,
    costCopper: 0,
    unlockCheck: (p) => Boolean(p?.flags?.zhouTongCleared),
    unlockHint: '完成周同初试后可于桩前淬炼'
  },
  {
    id: 'study_tactics_scroll',
    title: '灯下研阵 · 兵略与辩才精进',
    beforeLabel: '乡野浅见',
    afterLabel: '兵略 +4 · 辩才 +2',
    costRenown: 15,
    costCopper: 0,
    unlockCheck: (p) => Boolean(p?.flags?.marketResolved),
    unlockHint: '平息汤阴集市风波后可于灯下研读'
  }
]);

export const TANGYIN_VILLAGE_PROJECTS = Object.freeze([
  {
    id: 'cottage_hearth',
    spotId: 'cottage',
    title: '修缮岳家茅舍与冬灶',
    beforeState: '漏风茅檐',
    afterState: '暖灯炊烟',
    upgradedSpotBadge: '暖灯冬灶 · 已修缮',
    costRenown: 15,
    costCopper: 0.04,
    unlockCheck: (p) => Boolean(p?.flags?.zhouTongCleared),
    unlockHint: '初试枪法获乡望后可动手修缮',
    rewardSummary: '风雅 +3 · 恤民 +2 · 茅舍亮起暖灯炊烟'
  },
  {
    id: 'market_scale_shed',
    spotId: 'market',
    title: '集市重立官民公秤与义茶棚',
    beforeState: '恶差横行',
    afterState: '公平茶市',
    upgradedSpotBadge: '公秤茶市 · 已立威',
    costRenown: 20,
    costCopper: 0,
    unlockCheck: (p) => Boolean(p?.flags?.marketResolved),
    unlockHint: '平息汤阴集市风波后可亲手重立公秤',
    rewardSummary: '商算 +4 · 辩才 +3 · 乡邻赠备 60 文盘缠'
  },
  {
    id: 'village_watch_porridge',
    spotId: 'village_gate',
    title: '村口筑保甲木栅与流民义粥棚',
    beforeState: '荒雪枯树',
    afterState: '粥棚守望',
    upgradedSpotBadge: '义粥木栅 · 乡勇守望',
    costRenown: 20,
    costCopper: 0,
    unlockCheck: (p) => Boolean(p?.flags?.talkedRefugees || (p?.flags?.zhouTongCleared && p?.flags?.marketResolved)),
    unlockHint: '集市安稳或流民南逃至村口后可筑栅施粥',
    rewardSummary: '兵略 +3 · 恤民 +4 · 牛皋交谊 +6 · 汤阴晋升乡勇守望'
  }
]);

/**
 * 基础木枪三式秘技札（全游统一 猛攻 / 稳守 / 虚招 三势与 攻破守 · 守破虚 · 虚破攻）
 */
export const WOOD_SPEAR_MOVES = Object.freeze([
  {
    id: 'wood_thrust',
    name: '直刺',
    stanceTag: 'fierce',
    stanceLabel: '猛攻',
    sealChar: '攻',
    countersStance: 'steady',
    counterWord: '破守',
    shortCue: '破稳守 · 震架势',
    roleSummary: '猛攻直取中门，专破稳守，重创敌方气势与架势',
    artSrc: './assets/cards/card_spear_thrust.jpg',
    flavor: '弓步前挺，白蜡枪尖直取中门'
  },
  {
    id: 'wood_guard',
    name: '立定',
    stanceTag: 'steady',
    stanceLabel: '稳守',
    sealChar: '守',
    countersStance: 'feint',
    counterWord: '破虚',
    shortCue: '破虚招 · 稳下盘',
    roleSummary: '稳守沉腰扎马，专破虚招，回稳己方架势并反震敌势',
    artSrc: './assets/cards/card_spear_guard.jpg',
    flavor: '沉腰扎马，横杆守住下盘虚实'
  },
  {
    id: 'wood_feint',
    name: '虚晃',
    stanceTag: 'feint',
    stanceLabel: '虚招',
    sealChar: '虚',
    countersStance: 'fierce',
    counterWord: '破攻',
    shortCue: '破猛攻 · 借力化',
    roleSummary: '虚招佯退引偏，专破猛攻，卸去来势并震散敌方强攻',
    artSrc: './assets/cards/card_spear_feint.jpg',
    flavor: '佯退半步，借敌势回枪点拨'
  }
]);

const ZHOU_TONG_ROUNDS = Object.freeze([
  {
    round: 1,
    guideLevel: 'setback',
    masterStanceTag: 'feint',
    hint: '「先递直刺，让老夫试你下盘！」',
    expectedMoveId: 'wood_thrust',
    masterStanceLabel: '虚招',
    masterMoveName: '灵蛇引枪',
    praise: '「只知硬刺必落空门！今日传你立定破虚、虚晃破攻！」',
    gentleTip: '「先出直刺试手，亲身领会何谓空门！」'
  },
  {
    round: 2,
    guideLevel: 'inspect',
    masterStanceTag: 'fierce',
    hint: '「力贯中路——观札之用，如何化之？」',
    expectedMoveId: 'wood_feint',
    masterStanceLabel: '猛攻',
    masterMoveName: '力贯中路',
    praise: '「妙极！借力引偏，老夫这猛攻竟落了空！」',
    gentleTip: '「来势太沉切忌硬架，佯退虚招才好借力破猛攻！」'
  },
  {
    round: 3,
    guideLevel: 'independent',
    masterStanceTag: 'steady',
    hint: '「铁壁固守，莫看口诀——亲自破之！」',
    expectedMoveId: 'wood_thrust',
    masterStanceLabel: '稳守',
    masterMoveName: '铁壁固守',
    praise: '「好小子！一枪破门，枪意已通，此枪老夫赠你了！」',
    gentleTip: '「门户既死守，唯有直刺猛攻方能一枪穿透！」'
  }
]);

export function createPrologueState({ taikouSandbox = false } = {}) {
  return {
    act: 'title',
    taikouSandbox: Boolean(taikouSandbox),
    openMarketShelf: false,
    sandboxDaysElapsed: 0,
    currentLocation: 'cottage',
    activeSceneKey: null,
    prologueDayStage: 1,
    cottageDone: false,
    moneyReceived: false,
    sparRound: 0,
    sparRetryCount: 0,
    sparPlayerResolve: 100,
    sparPlayerPosture: 100,
    sparMasterResolve: 160,
    sparMasterPosture: 100,
    sparExchangeResult: null,
    sparLog: [],
    lastOutcomes: [],
    activeOutcomes: [],
    cabinetUnlocked: Boolean(taikouSandbox),
    marketDone: false,
    marketChoice: null,
    tattooStep: 'edict',
    tattooRitualIndex: 0,
    villageRenown: 0,
    villageLevel: 1,
    villageUpgrades: [],
    claimedSelfUpgrades: [],
    unlockedComradeFavors: [],
    pendingGrowthScroll: null,
    completed: false,
    flags: {
      receivedCoins: false,
      chattedVillageDay1: false,
      zhouTongSummoned: false,
      zhouTongCleared: false,
      marketResolved: false,
      marketPath: null,
      deliveredSalt: false,
      talkedRefugees: false,
      spearEntrusted: false,
      edictRead: false,
      edictResolve: null,
      bailiffGrudge: false,
      tattooCompleted: false,
      smithyCommissionDone: false,
      clinicCommissionDone: false,
      tavernRumorCount: 0
    }
  };
}

const TANGYIN_PHASES = Object.freeze(['dawn', 'day', 'dusk', 'night']);

export function advanceTangyinClock(prologueState, gameState, steps = 1) {
  if (!gameState?.world) return { phase: 'dawn', dayRolled: false };
  let dayRolled = false;
  for (let i = 0; i < steps; i += 1) {
    const nextIdx = ((Number(gameState.world.phaseIndex) || 0) + 1) % 4;
    gameState.world.phaseIndex = nextIdx;
    gameState.world.phase = TANGYIN_PHASES[nextIdx];
    if (nextIdx === 0) {
      gameState.world.day = (Number(gameState.world.day) || 1) + 1;
      gameState.world.totalDaysElapsed = (Number(gameState.world.totalDaysElapsed) || 0) + 1;
      if (prologueState) {
        prologueState.sandboxDaysElapsed = (Number(prologueState.sandboxDaysElapsed) || 0) + 1;
      }
      dayRolled = true;
    }
  }
  return { phase: gameState.world.phase, day: gameState.world.day, dayRolled };
}

function sleepToNextDawn(prologueState, gameState) {
  if (!gameState?.world) return { day: 2, phase: 'dawn' };
  const curIdx = Number(gameState.world.phaseIndex) || 0;
  const steps = Math.max(1, 4 - curIdx);
  return advanceTangyinClock(prologueState, gameState, steps);
}

export function getCurrentZhouTongPrompt(prologueState) {
  const idx = Math.min(ZHOU_TONG_ROUNDS.length - 1, Math.max(0, prologueState?.sparRound || 0));
  return ZHOU_TONG_ROUNDS[idx];
}

/**
 * 获取汤阴新手村多日慢热 7 阶段五地标常驻实景（SPEC-144 收口）：
 * - 全流程 7 阶段恒定返回全部 5 处汤阴实景地标（拒绝建筑凭空消失）
 * - 任一阶段 highlight === true / role === 'primary' 主焦点严格 === 1
 */
function decorateSpotsWithUpgrades(spots, prologueState) {
  const doneSet = new Set(prologueState?.villageUpgrades || []);
  const isSandbox = Boolean(prologueState?.taikouSandbox);
  return spots.map((sp) => {
    const proj = TANGYIN_VILLAGE_PROJECTS.find(
      (p) => doneSet.has(p.id) && (p.spotId === sp.id || (isSandbox && p.spotId === 'village_gate' && sp.id === 'tavern'))
    );
    if (!proj) return { ...sp, upgraded: false, upgradedTitle: '' };
    return {
      ...sp,
      upgraded: true,
      upgradedTitle: proj.afterState,
      badge: sp.role === 'primary' ? `${sp.badge} · ${proj.afterState}` : proj.upgradedSpotBadge
    };
  });
}

export function getTangyinVillageSpots(prologueState, gameState = null) {
  const f = prologueState?.flags || {};

  if (prologueState?.taikouSandbox) {
    const phase = gameState?.world?.phase || 'dawn';
    const isNight = phase === 'night';
    const rd = gameState ? evaluateTangyinDepartureReadiness(prologueState, gameState) : { ready: false, checks: {} };
    let primaryId = 'zhoutong_yard';
    if (rd.ready && f.edictRead) primaryId = 'cottage';
    else if (isNight) primaryId = 'cottage';
    else if (rd.ready && !f.edictRead) primaryId = 'city_gate';
    else if ((gameState?.stamina ?? 100) < 20) primaryId = 'cottage';
    else if (!f.zhouTongCleared) primaryId = 'zhoutong_yard';
    else if (!f.marketResolved) primaryId = 'market';
    else if (!f.smithyCommissionDone && !f.clinicCommissionDone) primaryId = 'smithy';
    else if (!rd.checks?.purseAndMarketReady) primaryId = 'market';
    else if (!rd.checks?.artsReady) primaryId = 'city_gate';
    else primaryId = 'tavern';

    const sandboxSpots = [
      {
        id: 'cottage',
        seal: '家',
        name: '岳家茅舍',
        spriteSrc: './assets/city/bldg_cottage.png',
        posClass: 'spot-cottage',
        badge: rd.ready && f.edictRead ? '豆灯待归 · 刺字' : (isNight ? '寒灯未熄 · 安歇' : '慈母暖灶'),
        note: '岳家寒舍，随时可归家饮热姜汤安歇跨入次日晨曦'
      },
      {
        id: 'zhoutong_yard',
        seal: '武',
        name: '周同草堂',
        spriteSrc: './assets/city/bldg_barracks.png',
        posClass: 'spot-zhoutong',
        badge: isNight
          ? '入夜休馆'
          : (!f.visitedZhouTongMorning
            ? '首赴草堂 · 点卯'
            : (f.zhouTongCleared ? '绝技已传 · 温桩' : (f.zhouTongSummoned ? '恩师内堂考校' : '外院王贵喂招'))),
        note: '外院同门喂招结交，相熟达标后王贵通禀入内堂拜见周同'
      },
      {
        id: 'market',
        seal: '市',
        name: '汤阴米行',
        spriteSrc: './assets/city/bldg_market.png',
        posClass: 'spot-market',
        badge: isNight ? '入夜打烊' : (f.marketResolved ? '公平茶市 · 盘账' : '恶差横行 · 招工'),
        note: '粮行张掌柜招短工盘账赚铜钱，并售茶酒丹药与乡市百货'
      },
      {
        id: 'smithy',
        seal: '锻',
        name: '打铁兵器作',
        spriteSrc: './assets/city/bldg_farm.png',
        posClass: 'spot-smithy',
        badge: isNight ? '入夜熄炉' : (f.smithyCommissionDone ? '炉火淬锋 · 锻刃' : '鲁匠招徒 · 寻炭'),
        note: '鲁老铁匠拉风箱打铁挣铜钱、接太行寻炭委托并精锻《河朔百炼横刀》'
      },
      {
        id: 'clinic',
        seal: '医',
        name: '杏林药铺',
        spriteSrc: './assets/city/bldg_cottage.png',
        posClass: 'spot-clinic',
        badge: isNight ? '入夜掩门' : (f.clinicCommissionDone ? '百草生香 · 抓药' : '炮药习医 · 采草'),
        note: '孙郎中招工炮药长医工、接雪坡采寒草委托并配购惠民金疮丸'
      },
      {
        id: 'tavern',
        seal: '酒',
        name: '村口老酒肆',
        spriteSrc: './assets/city/bldg_pavilion.png',
        posClass: 'spot-tavern',
        badge: isNight ? '夜灯不歇 · 听风声' : '牛皋把酒 · 劈柴',
        note: '发小牛皋常聚于此，昼夜亮灯可劈柴挣酒钱、痛饮结交并打听河朔军情'
      },
      {
        id: 'city_gate',
        seal: rd.ready ? '榜' : '学',
        name: '永和私塾 · 戍楼',
        spriteSrc: './assets/city/bldg_yamen.png',
        posClass: 'spot-city-gate',
        badge: isNight ? '入夜闭门' : (rd.ready ? '风雪贴募兵榜' : '读春秋 · 梁兴戍楼'),
        note: '晨午私塾读《左氏春秋》长辩才政事，北道戍楼协修拒马结识太行梁兴'
      }
    ].map((sp) => {
      const isClosedNow = Boolean(isNight && !TANGYIN_NIGHT_OPEN_LOCATIONS.includes(sp.id));
      const isPrimary = sp.id === primaryId;
      const isOptional = !isPrimary && !isClosedNow && (sp.id === 'tavern' || sp.id === 'smithy' || sp.id === 'clinic');
      return {
        ...sp,
        isClosedNow,
        role: isPrimary ? 'primary' : isOptional ? 'optional' : 'quiet',
        highlight: isPrimary
      };
    });

    return decorateSpotsWithUpgrades(sandboxSpots, prologueState);
  }

  let stageKey = 'd1_dawn';
  if (f.spearEntrusted && f.edictRead) {
    stageKey = 'd4_night';
  } else if (f.spearEntrusted && !f.edictRead) {
    stageKey = 'd4_dusk';
  } else if (f.deliveredSalt && f.talkedRefugees && !f.spearEntrusted) {
    stageKey = 'd4_noon';
  } else if (f.deliveredSalt && !f.talkedRefugees) {
    stageKey = 'd4_dawn';
  } else if (f.zhouTongCleared && f.marketResolved && !f.deliveredSalt) {
    stageKey = 'd1_dusk';
  } else if (f.zhouTongCleared && !f.marketResolved) {
    stageKey = 'd1_noon';
  }

  const primaryByStage = {
    d1_dawn: 'zhoutong_yard',
    d1_noon: 'market',
    d1_dusk: 'cottage',
    d4_dawn: 'village_gate',
    d4_noon: 'zhoutong_yard',
    d4_dusk: 'city_gate',
    d4_night: 'cottage'
  };
  const primaryId = primaryByStage[stageKey];

  const cottageMeta = {
    d1_dawn: { seal: '家', badge: '慈母纺线', note: '茅檐下纺车轻响，娘亲嘱你先往草堂向周老先生晨课习枪' },
    d1_noon: { seal: '家', badge: '灶火待盐', note: '灶上米汤微滚，娘亲正候你去午市兑些粗盐老姜回来' },
    d1_dusk: { seal: '家', badge: '提盐姜归家', note: '炊烟渐起，把买妥的粗盐老姜提回家交与娘亲，趁热喝碗姜汤' },
    d4_dawn: { seal: '家', badge: '寒门晨烟', note: '三日后北风愈紧，茅舍灶火尚温，村口却传来车辙喧声' },
    d4_noon: { seal: '家', badge: '慈母缝衣', note: '娘亲在窗下细密缝补冬衣，嘱你快去草堂听周老先生训示' },
    d4_dusk: { seal: '家', badge: '暮烟静候', note: '残阳斜照柴扉，先往北道土城门看清官榜再归家禀明' },
    d4_night: { seal: '家', badge: '豆灯未熄 · 归家辞母', note: '豆灯未熄，慈母正候着游子归家禀明从军之志' }
  }[stageKey];

  const isDay1 = stageKey === 'd1_dawn' || stageKey === 'd1_noon';
  const villageOptional = isDay1 && !f.chattedVillageDay1;
  const villageMeta = stageKey === 'd4_dawn'
    ? { seal: '闻', badge: '河北流民南逃', note: '三日后晨雾未散，真定南逃的河北父老瘫坐在村口雪地' }
    : stageKey === 'd4_noon' || stageKey === 'd4_dusk' || stageKey === 'd4_night'
      ? { seal: '栅', badge: '流民歇脚', note: '南逃乡亲在枯树背风处歇脚烤火，皆道北边兵祸已近漳河' }
      : f.chattedVillageDay1
        ? { seal: '友', badge: '约好茶棚见', note: '牛皋已捆好干柴，先往集市茶棚去占座了' }
        : { seal: '友', badge: '牛皋打柴叙旧', note: '牛皋正在村口老枯树下打柴哈白气，顺路可打声招呼' };

  const zhoutongMeta = {
    d1_dawn: { seal: '武', badge: '恩师雪院候徒', note: '枯松寒梅下，青衫长者负手雪地，正候你推门试枪' },
    d1_noon: { seal: '武', badge: '初试已毕', note: '周老先生嘱你先温习三势，趁午市替家里把粗盐买回' },
    d1_dusk: { seal: '武', badge: '雪院收桩', note: '草堂木桩覆上一层暮雪，老先生已在堂内静养茶息' },
    d4_dawn: { seal: '武', badge: '梅院静候', note: '草堂柴门虚掩，村口流民喧动，不妨先去问明北来军情' },
    d4_noon: { seal: '武', badge: '恩师相召 · 托付', note: '河朔烽火骤起，想起三日前周老先生说另有话要托付' },
    d4_dusk: { seal: '武', badge: '赠枪已托', note: '白蜡木枪握在掌心沉甸温热，老先生独立院门目送你远去' },
    d4_night: { seal: '武', badge: '寒梅孤灯', note: '草堂灯影幽微，恩师一生绝学与山河重托尽在枪尖' }
  }[stageKey];

  const marketMeta = {
    d1_dawn: { seal: '市', badge: '早雾未开秤', note: '晨雾锁街，粮行盐铺门板半掩尚未挂秤，午时方才开市' },
    d1_noon: { seal: '市', badge: '粮行喧哗 · 买盐', note: '日头正高，趁午市替娘挑米换些粗盐老姜' },
    d1_dusk: { seal: '市', badge: '暮市散摊', note: '集市风波已平，街坊收摊归家，手头盐姜快提回茅舍吧' },
    d4_dawn: { seal: '市', badge: '盐米渐紧', note: '受河北风声牵连，早市米盐铺面冷清，掌柜皆面带忧色' },
    d4_noon: { seal: '市', badge: '行商议兵', note: '茶棚行商低声议论真定军情，人心浮动' },
    d4_dusk: { seal: '市', badge: '街坊奔走', note: '街市百姓纷纷往汤阴北道城门涌去，听说官府刚贴了急榜' },
    d4_night: { seal: '市', badge: '夜市早歇', note: '寒夜风紧，汤阴街市早已落锁熄灯，唯余风卷残叶' }
  }[stageKey];

  const cityGateMeta = {
    d1_dawn: { seal: '城', badge: '晨关盘查', note: '汤阴北道土城门霜气凝重，守卒拄枪打盹，榜墙空空尚无新牒' },
    d1_noon: { seal: '城', badge: '乡民往来', note: '挑担乡民出入城门，驿道北望一片枯黄冬野' },
    d1_dusk: { seal: '城', badge: '暮鼓将落', note: '城头暮鼓低沉将闭城门，早些提盐姜回永和乡茅舍' },
    d4_dawn: { seal: '城', badge: '北骑传警', note: '城头守卒添了双岗，远远可见北来烟尘与逃难车马' },
    d4_noon: { seal: '城', badge: '驿马频驰', note: '急脚递快马刚入相州州衙，似有军前榜文将出' },
    d4_dusk: { seal: '榜', badge: '风雪贴募兵榜', note: '残阳下风雪驿卒疾驰贴榜，城门下乡亲围观喧动' },
    d4_night: { seal: '榜', badge: '风雪募兵榜', note: '残烛映照城墙募兵皇榜，男儿去留只待今夜向慈母剖白' }
  }[stageKey];

  const rawSpots = [
    {
      id: 'cottage',
      seal: cottageMeta.seal,
      name: '岳家茅舍',
      spriteSrc: './assets/city/bldg_cottage.png',
      posClass: 'spot-cottage',
      badge: cottageMeta.badge,
      note: cottageMeta.note
    },
    {
      id: 'village_gate',
      seal: villageMeta.seal,
      name: '村口枯树',
      spriteSrc: './assets/city/bldg_farm.png',
      posClass: 'spot-village-gate',
      badge: villageMeta.badge,
      note: villageMeta.note
    },
    {
      id: 'zhoutong_yard',
      seal: zhoutongMeta.seal,
      name: '周同草堂',
      spriteSrc: './assets/city/bldg_barracks.png',
      posClass: 'spot-zhoutong',
      badge: zhoutongMeta.badge,
      note: zhoutongMeta.note
    },
    {
      id: 'market',
      seal: marketMeta.seal,
      name: '汤阴集市',
      spriteSrc: './assets/city/bldg_market.png',
      posClass: 'spot-market',
      badge: marketMeta.badge,
      note: marketMeta.note
    },
    {
      id: 'city_gate',
      seal: cityGateMeta.seal,
      name: '汤阴北道城门',
      spriteSrc: './assets/city/bldg_yamen.png',
      posClass: 'spot-city-gate',
      badge: cityGateMeta.badge,
      note: cityGateMeta.note
    }
  ].map((sp) => {
    const isPrimary = sp.id === primaryId;
    const isOptional = !isPrimary && sp.id === 'village_gate' && villageOptional;
    return {
      ...sp,
      role: isPrimary ? 'primary' : isOptional ? 'optional' : 'quiet',
      highlight: isPrimary
    };
  });

  return decorateSpotsWithUpgrades(rawSpots, prologueState);
}

/**
 * SPEC-154: 太阁 3 式汤阴三重剧情/作息门前挡驾判定
 * 1. 揭榜未刺字（edictRead && !tattooCompleted）-> 拦逛镇劝归岳家茅舍
 * 2. 子夜打烊（phase === 'night'）-> 5 处日间设施门前挡驾劝归或赴老酒肆
 * 3. 初出茅舍未赴周同草堂点卯（!visitedZhouTongMorning）-> 其余 6 处设施人物立绘门前挡驾劝先赴周同草堂
 */
export function evaluateTangyinGateAccess(prologueState, gameState, rawLocationId) {
  const isSandbox = Boolean(prologueState?.taikouSandbox);
  const normId = normalizeTangyinLocationId(rawLocationId, isSandbox);
  if (!isSandbox) return { allowed: true };

  const f = prologueState?.flags || {};
  const phase = gameState?.world?.phase || 'dawn';
  const chars = gameState?.roster?.characters || {};

  // 1) 揭榜后待归茅舍刺字：不可再流连镇市
  if (f.edictRead && !f.tattooCompleted && normId !== 'cottage') {
    return {
      allowed: false,
      bounced: true,
      closedAtNight: false,
      gateType: 'story_tattoo_return',
      locationId: normId,
      sealChar: '止',
      title: '募兵皇榜已揭 · 慈母豆灯待归',
      badgeText: '临行辞母 · 切莫耽搁',
      speakerName: '岳飞',
      speakerChar: chars[gameState?.playerId || 'yue_fei'] || { id: 'yue_fei', name: '岳飞' },
      customImg: './assets/prologue/portrait_yue_fei_youth.jpg',
      quote: '「募兵皇榜既已揭下，母亲还在岳家茅舍豆灯下等我辞行，此刻怎能再去镇上流连？」',
      reason: '募兵皇榜既已揭下，母亲还在岳家茅舍豆灯下等你辞行，先归茅舍辞母刺字吧。',
      targetSpotId: 'cottage',
      targetActionLabel: '速归岳家茅舍'
    };
  }

  // 2) 子夜掩门打烊门禁
  if (phase === 'night' && !TANGYIN_NIGHT_OPEN_LOCATIONS.includes(normId)) {
    const nightGates = {
      zhoutong_yard: {
        title: '周同草堂 · 入夜落门',
        badgeText: '外院休馆 · 明日再练',
        speakerName: '王贵',
        speakerChar: chars.wang_gui || { id: 'wang_gui', name: '王贵', title: '同门二师兄' },
        quote: '「鹏举，天都黑透了！师父早已安歇，外院雪坪也收桩落锁了，先回茅舍睡一宿，明早天亮再来喂招！」',
        reason: '周同草堂子夜已落门休馆，明日晨曦再来练桩吧'
      },
      market: {
        title: '汤阴米行 · 卸秤打烊',
        badgeText: '粮肆熄灯 · 晨市再开',
        speakerName: '粮行张掌柜',
        speakerChar: { id: 'tangyin_merchant', name: '粮行张掌柜', portraitId: 'arch_merchant_tycoon' },
        quote: '「小哥，铺板早上了插销啦！入夜街市不挂秤，要么往村口老酒肆烤火喝盅酒，要么回茅舍安歇吧。」',
        reason: '汤阴米行入夜已卸秤打烊，且往村口老酒肆小酌或回茅舍安歇'
      },
      smithy: {
        title: '打铁兵器作 · 熄炉收锤',
        badgeText: '炭炉封灰 · 天明开锻',
        speakerName: '鲁老铁匠',
        speakerChar: { id: 'tangyin_blacksmith', name: '鲁老铁匠', portraitId: 'arch_master_artisan' },
        quote: '「子夜封炉啦，炭火都压了灰！黑灯瞎火打铁易伤手，快回岳家茅舍歇足气力，明早再来拉风箱！」',
        reason: '打铁兵器作子夜已熄炉收锤，明日天明再来打铁锻刃吧'
      },
      clinic: {
        title: '杏林药铺 · 掩门歇业',
        badgeText: '药堂熄烛 · 明日抓药',
        speakerName: '孙郎中',
        speakerChar: { id: 'tangyin_apothecary', name: '孙郎中', portraitId: 'arch_medical_saint' },
        quote: '「夜寒露重，药柜已落锁熄烛。若非急症跌打，先回茅舍饮碗热姜汤安歇，明日晨曦再来炮药习医。」',
        reason: '杏林药铺入夜掩门歇业，明日晨曦再来抓药习医吧'
      },
      city_gate: {
        title: '永和私塾 · 宵禁换岗',
        badgeText: '学堂下学 · 戍楼戒严',
        speakerName: '梁兴',
        speakerChar: chars.liang_xing || { id: 'liang_xing', name: '梁兴', title: '太行义士' },
        quote: '「私塾早已下学，北道戍楼入夜也改了双岗宵禁。今夜风紧，不妨去村口老酒肆听听过客风声，或先归家歇宿。」',
        reason: '永和私塾已下学、北道戍楼宵禁换岗，明日天明再来读经巡哨吧'
      }
    };
    const meta = nightGates[normId] || nightGates.market;
    return {
      allowed: false,
      bounced: true,
      closedAtNight: true,
      gateType: 'night_closed',
      locationId: normId,
      sealChar: '闭',
      title: meta.title,
      badgeText: meta.badgeText,
      speakerName: meta.speakerName,
      speakerChar: meta.speakerChar,
      customImg: meta.customImg || null,
      quote: meta.quote,
      reason: meta.reason,
      targetSpotId: 'cottage',
      targetActionLabel: '归岳家茅舍安歇'
    };
  }

  // 3) 第一重主线剧情门禁：初出茅舍（日间）尚未赴周同草堂点卯前，其余 6 处设施皆由人物门前劝返
  if (phase !== 'night' && f.receivedCoins && !f.visitedZhouTongMorning && normId !== 'zhoutong_yard') {
    const morningGates = {
      smithy: {
        title: '打铁兵器作 · 炉火未透',
        badgeText: '鲁老铁匠门前拦驾',
        speakerName: '鲁老铁匠',
        speakerChar: { id: 'tangyin_blacksmith', name: '鲁老铁匠', portraitId: 'arch_master_artisan' },
        quote: '「这大清早才刚生炉，风箱还没拉热呢——你不是跟周老先生习枪么？先去草堂点卯练完晨桩，回头再来帮俺锻铁！」'
      },
      clinic: {
        title: '杏林药铺 · 晨露初启',
        badgeText: '孙郎中门前相劝',
        speakerName: '孙郎中',
        speakerChar: { id: 'tangyin_apothecary', name: '孙郎中', portraitId: 'arch_medical_saint' },
        quote: '「药帘才刚掀开，晨露未散。鹏举既是周老先生门下，先往草堂把晨课报了到，午后再来帮老夫分拣草药。」'
      },
      market: {
        title: '汤阴米行 · 尚未挂秤',
        badgeText: '张掌柜门前婉拒',
        speakerName: '粮行张掌柜',
        speakerChar: { id: 'tangyin_merchant', name: '粮行张掌柜', portraitId: 'arch_merchant_tycoon' },
        quote: '「早市还没开秤呢，铺板才卸到一半！周老先生院里规矩最严，你先去草堂走一趟，回头再来米行盘账不迟。」'
      },
      tavern: {
        title: '村口老酒肆 · 发小拦驾',
        badgeText: '牛皋笑拦柴门前',
        speakerName: '牛皋',
        speakerChar: chars.niu_gao || { id: 'niu_gao', name: '牛皋', title: '汤阴结义发小' },
        customImg: './assets/prologue/portrait_niu_gao_youth.jpg',
        quote: '「好小子，天刚亮就往酒肆里钻？王贵师兄准在周同草堂雪坪上候着你呢，先去报完晨卯，回头哥俩再痛饮！」'
      },
      city_gate: {
        title: '永和私塾 · 未鸣晨钟',
        badgeText: '梁兴倚枪提醒',
        speakerName: '梁兴',
        speakerChar: chars.liang_xing || { id: 'liang_xing', name: '梁兴', title: '太行义士' },
        quote: '「私塾尚未鸣钟，北道也刚换过早岗。你先去周同草堂向师门露个面，稍后再来读经巡哨、探听北情。」'
      },
      cottage: {
        title: '岳家茅舍 · 慈母催行',
        badgeText: '母亲姚氏隔窗叮嘱',
        speakerName: '母亲',
        speakerChar: { id: 'yao_shi', name: '母亲', courtesy: '姚氏' },
        customImg: './assets/portraits/heroes/hero_song_wusao.webp',
        quote: '「才刚出门怎么又折回来了？莫让周老先生和王贵师兄久等，先去草堂点过晨卯，家里有娘照应着。」'
      }
    };
    const meta = morningGates[normId] || morningGates.market;
    return {
      allowed: false,
      bounced: true,
      closedAtNight: false,
      gateType: 'story_zhoutong_first',
      locationId: normId,
      sealChar: '止',
      title: meta.title,
      badgeText: meta.badgeText,
      speakerName: meta.speakerName,
      speakerChar: meta.speakerChar,
      customImg: meta.customImg || null,
      quote: meta.quote,
      reason: meta.quote.replace(/[「」]/g, ''),
      targetSpotId: 'zhoutong_yard',
      targetActionLabel: '先赴周同草堂'
    };
  }

  return { allowed: true };
}

/**
 * 玩家在汤阴新手村自主步入实景地标，按多日生活进度、剧情门禁与真实时辰作息返回契合当下心境的场景
 */
export function enterTangyinLocation(prologueState, gameState, locationId) {
  const isSandbox = Boolean(prologueState?.taikouSandbox);
  const normId = normalizeTangyinLocationId(locationId, isSandbox);
  if (!TANGYIN_LOCATIONS.includes(normId) && !TANGYIN_SANDBOX_LOCATIONS.includes(normId)) {
    throw new Error(`未知汤阴地标: ${locationId}`);
  }
  const f = prologueState.flags || (prologueState.flags = {});
  prologueState.activeOutcomes = [];
  prologueState.openMarketShelf = false;

  if (isSandbox && f.receivedCoins) {
    const gate = evaluateTangyinGateAccess(prologueState, gameState, normId);
    if (!gate.allowed) {
      prologueState.tangyinGateBounce = gate;
      return {
        ok: false,
        bounced: true,
        closedAtNight: Boolean(gate.closedAtNight),
        gateType: gate.gateType,
        locationId: normId,
        gateBounce: gate,
        reason: gate.reason
      };
    }
    prologueState.tangyinGateBounce = null;
    if (normId === 'zhoutong_yard') {
      f.visitedZhouTongMorning = true;
    }
    prologueState.currentLocation = normId;
    if (normId === 'cottage' && f.marketResolved && !f.motherRepliedSalt) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'cottage_mother_salt_reply';
      return {
        ok: true,
        mode: 'dialogue',
        sceneKey: 'cottage_mother_salt_reply',
        locationId: normId,
        returnToInterior: 'cottage'
      };
    }
    const interior = resolveTangyinSandboxInterior(prologueState, gameState, normId);
    prologueState.act = 'tangyin_interior';
    prologueState.activeSceneKey = null;
    return { ok: true, mode: 'tangyin_interior', locationId: normId, interior };
  }

  prologueState.currentLocation = normId;

  if (locationId === 'cottage') {
    if (f.spearEntrusted && f.edictRead) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'tattoo_night';
      prologueState.tattooStep = 'tattoo';
      if (gameState?.world) {
        gameState.world.phaseIndex = 3;
        gameState.world.phase = 'night';
      }
      return { ok: true, mode: 'dialogue', sceneKey: 'tattoo_night', locationId };
    }
    if (!f.receivedCoins) {
      prologueState.act = 'cottage_dawn';
      prologueState.activeSceneKey = 'cottage_dawn';
      return { ok: true, mode: 'dialogue', sceneKey: 'cottage_dawn', locationId };
    }
    if (f.marketResolved && !f.deliveredSalt) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'cottage_deliver_salt';
      return { ok: true, mode: 'dialogue', sceneKey: 'cottage_deliver_salt', locationId };
    }
    prologueState.act = 'scene_active';
    prologueState.activeSceneKey = 'cottage_visit';
    return { ok: true, mode: 'dialogue', sceneKey: 'cottage_visit', locationId };
  }

  if (locationId === 'village_gate') {
    prologueState.act = 'scene_active';
    if (f.deliveredSalt && !f.talkedRefugees) {
      prologueState.activeSceneKey = 'village_refugees';
      return { ok: true, mode: 'dialogue', sceneKey: 'village_refugees', locationId };
    }
    const sceneKey = f.chattedVillageDay1 ? 'village_gate_revisit' : 'village_day1_chat';
    prologueState.activeSceneKey = sceneKey;
    return { ok: true, mode: 'dialogue', sceneKey, locationId };
  }

  if (locationId === 'zhoutong_yard') {
    if (!f.zhouTongCleared) {
      prologueState.act = 'zhoutong_sparring';
      prologueState.sparPhase = 'intro';
      prologueState.activeSceneKey = 'zhoutong_intro';
      return { ok: true, mode: 'zhoutong_intro', sceneKey: 'zhoutong_intro', locationId };
    }
    if (f.talkedRefugees && !f.spearEntrusted) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'zhoutong_spear_entrust';
      return { ok: true, mode: 'dialogue', sceneKey: 'zhoutong_spear_entrust', locationId };
    }
    prologueState.act = 'scene_active';
    prologueState.activeSceneKey = 'zhoutong_revisit';
    return { ok: true, mode: 'dialogue', sceneKey: 'zhoutong_revisit', locationId };
  }

  if (locationId === 'market') {
    if (!f.zhouTongCleared) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'market_early';
      return { ok: true, mode: 'dialogue', sceneKey: 'market_early', locationId };
    }
    if (f.marketResolved) {
      prologueState.act = 'scene_active';
      prologueState.activeSceneKey = 'market_revisit';
      return { ok: true, mode: 'dialogue', sceneKey: 'market_revisit', locationId };
    }
    if (gameState?.world && (gameState.world.phaseIndex || 0) < 1) {
      gameState.world.phaseIndex = 1;
      gameState.world.phase = 'day';
    }
    prologueState.act = 'scene_active';
    prologueState.activeSceneKey = 'tangyin_market';
    return { ok: true, mode: 'dialogue', sceneKey: 'tangyin_market', locationId };
  }

  if (locationId === 'city_gate') {
    prologueState.act = 'scene_active';
    if (f.spearEntrusted && !f.edictRead) {
      startEdictReading(prologueState, gameState);
      return { ok: true, mode: 'dialogue', sceneKey: 'edict_dusk', locationId };
    }
    const sceneKey = f.edictRead ? 'city_gate_after_edict' : 'city_gate_early';
    prologueState.activeSceneKey = sceneKey;
    return { ok: true, mode: 'dialogue', sceneKey, locationId };
  }

  return { ok: false };
}

/**
 * UI 随剧情与五阶身份润物细无声生长的核心可见度契约
 */
export function resolveHudVisibility(prologueState, careerTier = 1, isDevMode = false) {
  const act = prologueState?.act || 'completed';
  const tier = Math.max(1, Math.min(5, Number(careerTier) || 1));

  if (act === 'title') {
    return {
      showTopPlaque: false,
      showPublicTreasury: false,
      showCabinetButton: false,
      showWorldMap: false,
      showStageDock: false,
      showAdvancePhaseButton: false,
      unlockedCabinetTabs: []
    };
  }

  if (act === 'cottage_dawn') {
    return {
      showTopPlaque: false,
      showPublicTreasury: false,
      showCabinetButton: false,
      showWorldMap: false,
      showStageDock: false,
      showAdvancePhaseButton: false,
      unlockedCabinetTabs: []
    };
  }

  const isInPrologue = act !== 'completed';
  const showCabinetButton = Boolean(prologueState?.cabinetUnlocked || !isInPrologue || isDevMode);
  const showWorldMap = !isInPrologue;
  const showStageDock = !isInPrologue;
  const showAdvancePhaseButton = !isInPrologue || isDevMode;
  const showPublicTreasury = (!isInPrologue && tier >= 2) || isDevMode;

  let unlockedCabinetTabs = ['character', 'pouch', 'save'];
  if (isDevMode || tier >= 4) {
    unlockedCabinetTabs = ['character', 'pouch', 'ledger', 'court', 'yijian', 'save'];
  } else if (tier >= 2) {
    unlockedCabinetTabs = ['character', 'pouch', 'ledger', 'yijian', 'save'];
  }

  return {
    showTopPlaque: true,
    showPublicTreasury,
    showCabinetButton,
    showWorldMap,
    showStageDock,
    showAdvancePhaseButton,
    unlockedCabinetTabs
  };
}

/**
 * SPEC-154: 寒晨茅舍亲手接过慈母铜钱袋（幂等真实入账，支撑飞钱入囊互动动效）
 */
export function receiveMotherCoins(prologueState, gameState) {
  prologueState.flags = prologueState.flags || {};
  const isSandbox = Boolean(prologueState.taikouSandbox);
  const amountGuan = isSandbox ? 0.12 : 0.3;
  const amountWen = isSandbox ? 120 : 300;
  const formattedAmount = formatSongCurrency(amountGuan);
  if (prologueState.flags.receivedCoins && prologueState.moneyReceived) {
    return {
      ok: true,
      alreadyReceived: true,
      amountGuan,
      amountWen,
      formattedAmount
    };
  }
  prologueState.moneyReceived = true;
  prologueState.flags.receivedCoins = true;
  if (isSandbox && gameState) {
    prologueState.cabinetUnlocked = true;
    prologueState.sandboxDaysElapsed = Number(prologueState.sandboxDaysElapsed) || 0;
    ensurePouchState(gameState);
  }
  if (gameState?.ledger) {
    gameState.ledger.personalPurse = amountGuan;
    gameState.ledger.publicTreasury = 0;
  }
  return {
    ok: true,
    alreadyReceived: false,
    amountGuan,
    amountWen,
    formattedAmount
  };
}

/**
 * 开篇寒晨茅舍：收下慈母起步铜钱袋，完成母子深谈后交还行动权步入相州汤阴新手村
 */
export function advanceCottageChoice(prologueState, gameState, choiceId = 'filial_vow') {
  receiveMotherCoins(prologueState, gameState);
  prologueState.cottageDone = true;
  prologueState.cottageChoice = choiceId;
  const isSandbox = Boolean(prologueState.taikouSandbox);
  prologueState.act = 'tangyin_hub';
  if (gameState?.world) {
    gameState.world.phaseIndex = 0;
    gameState.world.phase = 'dawn';
  }

  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (isSandbox && player?.skills && !prologueState.flags.sandboxSkillsCalibrated) {
    prologueState.flags.sandboxSkillsCalibrated = true;
    player.skills.martial = Math.min(player.skills.martial || 68, 68);
    player.skills.strategy = Math.min(player.skills.strategy || 56, 56);
    player.skills.rhetoric = Math.min(player.skills.rhetoric || 52, 52);
    player.skills.commerce = Math.min(player.skills.commerce || 44, 44);
    player.skills.craftMed = Math.min(player.skills.craftMed || 42, 42);
    player.skills.governance = Math.min(player.skills.governance || 46, 46);
    player.skills.arts = Math.min(player.skills.arts || 52, 52);
    player.skills.espionage = Math.min(player.skills.espionage || 46, 46);
  }
  const outcomes = [{ label: isSandbox ? '铜钱 +120文' : '铜钱 +300文', tone: 'gold' }];
  if (choiceId === 'border_vow') {
    if (player?.skills) player.skills.martial = Math.min(120, (player.skills.martial || 68) + 2);
    outcomes.push({ label: '锋芒初露 · 武艺 +2', tone: 'jade' });
  } else if (choiceId === 'provide_vow') {
    if (player?.skills) player.skills.commerce = Math.min(120, (player.skills.commerce || 44) + 2);
    outcomes.push({ label: '商算 +2', tone: 'jade' });
  } else {
    if (player?.skills) player.skills.arts = Math.min(120, (player.skills.arts || 52) + 2);
    outcomes.push({ label: '心志坚定', tone: 'jade' });
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;

  return {
    ok: true,
    nextAct: 'tangyin_hub',
    outcomes,
    narrative: isSandbox
      ? '慈母将一百二十文青铜钱袋系在我腰间，推开柴扉，汤阴镇的霜晨炊烟与乱世风声扑面而来。'
      : '慈母将三百文青铜钱袋系在我腰间，推开柴扉，相州汤阴的霜晨与乱世风声扑面而来。'
  };
}

/**
 * 茅舍日常互动（归家送盐姜、观枪或直接启程）
 */
export function resolveCottageInteraction(prologueState, gameState, actionId) {
  const f = prologueState.flags || (prologueState.flags = {});
  const outcomes = [];
  if (actionId === 'deliver_salt' && f.marketResolved && !f.deliveredSalt) {
    f.deliveredSalt = true;
    const player = gameState?.roster?.characters?.[gameState.playerId];
    if (player?.skills) player.skills.arts = Math.min(120, (player.skills.arts || 64) + 2);
    outcomes.push({ label: '盐姜入灶 · 慈母宽慰', tone: 'jade' });
  } else if (actionId === 'start_tattoo' && f.zhouTongCleared && f.marketResolved && f.edictRead) {
    prologueState.act = 'scene_active';
    prologueState.activeSceneKey = 'tattoo_night';
    prologueState.tattooStep = 'tattoo';
    if (gameState?.world) {
      gameState.world.phaseIndex = 3;
      gameState.world.phase = 'night';
    }
    return { ok: true, nextAct: 'scene_active', sceneKey: 'tattoo_night', outcomes };
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, nextAct: 'tangyin_hub', outcomes };
}

/**
 * 第一日晨曦村口发小闲话（日常故土情谊）
 */
export function resolveVillageDay1Chat(prologueState, gameState, choiceId = 'promise_tea') {
  const f = prologueState.flags || (prologueState.flags = {});
  f.chattedVillageDay1 = true;
  const niu = gameState?.roster?.characters?.niu_gao;
  if (niu) niu.affinity = Math.min(100, (niu.affinity || 65) + 4);
  prologueState.villageRenown = (prologueState.villageRenown || 0) + 10;
  const outcomes = [
    { label: '牛皋交谊 +4', tone: 'jade' },
    { label: '乡望 +10', tone: 'gold' }
  ];
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, choiceId, outcomes };
}

/**
 * 第一日暮色：提盐姜归家交母喝热汤安歇，真实跨入三日之后（11月4日晨曦）
 */
export function completeSaltDeliveryAndSleep(prologueState, gameState, choiceId = 'warm_supper', options = {}) {
  const f = prologueState.flags || (prologueState.flags = {});
  f.deliveredSalt = true;
  prologueState.prologueDayStage = 2;
  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player?.skills) {
    player.skills.arts = Math.min(120, (player.skills.arts || 64) + 2);
  }
  if (gameState?.world && options.advanceDays !== false) {
    gameState.world.day = (gameState.world.day || 1) + 3;
    gameState.world.totalDaysElapsed = (gameState.world.totalDaysElapsed || 0) + 3;
    gameState.world.phaseIndex = 0;
    gameState.world.phase = 'dawn';
  }
  if (gameState) gameState.stamina = 100;
  const outcomes = [
    { label: '盐姜入灶 · 慈母宽慰', tone: 'jade' },
    { label: '三日后 · 北风骤紧', tone: 'amber' }
  ];
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, choiceId, nextAct: 'tangyin_hub', outcomes };
}

/**
 * 十一月初四午时：二访周同草堂，闻河朔烽火后恩师郑重赠枪托付并推进至暮色
 */
export function completeSpearEntrustment(prologueState, gameState, choiceId = 'accept_solemn', options = {}) {
  const f = prologueState.flags || (prologueState.flags = {});
  f.spearEntrusted = true;
  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player?.skills) {
    player.skills.martial = Math.min(120, (player.skills.martial || 72) + 3);
  }
  if (gameState) {
    gameState.heirlooms = gameState.heirlooms || [];
    if (!gameState.heirlooms.includes('周同所赠白蜡木枪')) {
      gameState.heirlooms.push('周同所赠白蜡木枪');
    }
    addTreasureToPouch(gameState, 'white_wax_spear', { qty: 1, source: '恩师周同赠枪', markUnseen: true, unique: true });
    if (!gameState.pouch?.equipped?.weapon) {
      equipTreasure(gameState, 'white_wax_spear');
    }
    if (gameState.world && options.advanceToDusk !== false) {
      gameState.world.phaseIndex = 2;
      gameState.world.phase = 'dusk';
    }
  }
  const outcomes = [
    { label: '获赠 · 白蜡木枪', tone: 'gold' },
    { label: '武艺 +3', tone: 'cinnabar' }
  ];
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, choiceId, nextAct: 'tangyin_hub', outcomes };
}

/**
 * 十一月初四晨曦村口枯树与河北流民交互：国难压境并自然推进至午时
 */
export function resolveRefugeeTalk(prologueState, gameState, choiceId = 'ask_frontier', options = {}) {
  const f = prologueState.flags || (prologueState.flags = {});
  f.talkedRefugees = true;
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const outcomes = [];
  if (choiceId === 'share_coins' && gameState?.ledger && gameState.ledger.personalPurse >= 0.03) {
    gameState.ledger.personalPurse = Math.round((gameState.ledger.personalPurse - 0.03) * 1000) / 1000;
    if (player?.skills) player.skills.governance = Math.min(120, (player.skills.governance || 52) + 3);
    prologueState.villageRenown = (prologueState.villageRenown || 0) + 20;
    outcomes.push({ label: '施钱 -30文 · 恤民 +3 · 乡望 +20', tone: 'jade' });
  } else {
    if (player?.skills) player.skills.strategy = Math.min(120, (player.skills.strategy || 62) + 3);
    prologueState.villageRenown = (prologueState.villageRenown || 0) + 15;
    outcomes.push({ label: '洞悉河朔军情 · 兵略 +3 · 乡望 +15', tone: 'gold' });
  }
  if (gameState?.world && options.advanceToNoon !== false && f.deliveredSalt) {
    gameState.world.phaseIndex = 1;
    gameState.world.phase = 'day';
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, outcomes };
}

/**
 * 周同草堂试枪单合纯函数（保持向后兼容，核心对战经由 SPEC-132 唯一 duel_card_engine）
 */
export function playZhouTongSparRound(prologueState, moveId, gameState = null, options = {}) {
  const move = WOOD_SPEAR_MOVES.find((m) => m.id === moveId);
  if (!move) throw new Error(`未知木枪招式: ${moveId}`);

  const spec = getCurrentZhouTongPrompt(prologueState);
  const isSetbackRound = spec.round === 1;
  const countered = !isSetbackRound && move.id === spec.expectedMoveId;
  const masterComment = isSetbackRound ? spec.praise : (countered ? spec.praise : spec.gentleTip);
  const interactiveRetry = Boolean(options?.interactiveRetry);
  const currentRetries = prologueState.sparRetryCount || 0;
  const retryAvailable = !isSetbackRound && interactiveRetry && !countered && currentRetries < 2;

  const outcomes = [];
  if (typeof prologueState.sparPlayerResolve !== 'number') prologueState.sparPlayerResolve = 100;
  if (typeof prologueState.sparPlayerPosture !== 'number') prologueState.sparPlayerPosture = 100;
  if (typeof prologueState.sparMasterResolve !== 'number') prologueState.sparMasterResolve = 160;
  if (typeof prologueState.sparMasterPosture !== 'number') prologueState.sparMasterPosture = 100;

  if (isSetbackRound) {
    prologueState.sparPlayerPosture = Math.max(20, prologueState.sparPlayerPosture - 26);
    prologueState.sparPlayerResolve = Math.max(40, prologueState.sparPlayerResolve - 14);
    outcomes.push({ label: '直刺落空 · 领悟下盘三势', tone: 'amber' });
  } else if (countered) {
    const player = gameState?.roster?.characters?.[gameState.playerId];
    if (player?.skills) {
      player.skills.martial = Math.min(120, (player.skills.martial || 72) + 3);
    }
    prologueState.sparMasterPosture = Math.max(20, prologueState.sparMasterPosture - 32);
    prologueState.sparMasterResolve = Math.max(60, prologueState.sparMasterResolve - 34);
    prologueState.sparPlayerPosture = Math.min(100, prologueState.sparPlayerPosture + 18);
    outcomes.push({ label: '破招得势 · 武艺 +3', tone: 'gold' });
  } else {
    prologueState.sparPlayerPosture = Math.max(20, prologueState.sparPlayerPosture - 22);
    prologueState.sparPlayerResolve = Math.max(30, prologueState.sparPlayerResolve - 14);
    outcomes.push({ label: '己方气势 -14 · 架势 -22', tone: 'cinnabar' });
  }

  prologueState.sparLog.push({
    round: spec.round,
    playerMove: move.name,
    playerStanceLabel: move.stanceLabel,
    masterMove: spec.masterMoveName,
    masterStanceLabel: spec.masterStanceLabel,
    countered,
    retryAvailable,
    comment: masterComment
  });

  if (retryAvailable) {
    prologueState.sparRetryCount = currentRetries + 1;
  } else {
    prologueState.sparRetryCount = 0;
    prologueState.sparRound += 1;
  }

  const completed = !retryAvailable && prologueState.sparRound >= ZHOU_TONG_ROUNDS.length;
  if (completed) {
    const oldRenown = prologueState.villageRenown || 0;
    prologueState.villageRenown = oldRenown + 25;
    prologueState.cabinetUnlocked = true;
    prologueState.flags = prologueState.flags || {};
    prologueState.flags.zhouTongCleared = true;
    const player = gameState?.roster?.characters?.[gameState.playerId];
    const curMartial = player?.skills?.martial || 78;
    prologueState.pendingGrowthScroll = {
      title: '草堂试枪既毕 · 收获入卷',
      subtitle: '对局所学化为实打实的武艺与乡望，现可亲手淬炼解封压箱奥义，或动工修缮汤阴村舍。',
      transitions: [
        { label: '武艺修为', before: `${Math.max(66, curMartial - 6)}`, after: `${curMartial}`, tone: 'gold' },
        { label: '汤阴乡望', before: `${oldRenown}`, after: `${prologueState.villageRenown}`, tone: 'jade' },
        { label: '枪势秘技', before: '仅会直刺', after: '三势贯通', tone: 'cinnabar' }
      ]
    };
    prologueState.act = 'tangyin_hub';
    if (gameState?.world && (gameState.world.phaseIndex || 0) < 1) {
      gameState.world.phaseIndex = 1;
      gameState.world.phase = 'day';
    }
  }

  return {
    round: spec.round,
    playerMoveId: move.id,
    playerMoveName: move.name,
    playerStanceLabel: move.stanceLabel,
    masterMoveName: spec.masterMoveName,
    masterStanceLabel: spec.masterStanceLabel,
    countered,
    retryAvailable,
    outcomes,
    masterComment,
    completed,
    nextAct: prologueState.act
  };
}

/**
 * 汤阴集市风波结算：支持拆秤舌辩、持枪实打一合、自掏八十文护邻，离市后严守 午时 -> 暮色 演进
 */
export function resolveTangyinMarketChoice(prologueState, gameState, pathId, options = {}) {
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const f = prologueState.flags || (prologueState.flags = {});
  let summary = '';
  let outcomes = [];

  if (pathId === 'reason') {
    const exposedLead = options.proofId !== 'price_argue';
    const delta = exposedLead ? 4 : 2;
    if (player?.skills) player.skills.rhetoric = Math.min(120, (player.skills.rhetoric || 56) + delta);
    summary = exposedLead
      ? '我当众掀翻官斗露出底铅，满座乡亲哗然喝彩，粮贩与恶差无言以对，只得照市价称足粗盐姜枣。'
      : '我据理质问军需公文漏洞，恶差心虚退让，虽未抄出夹铅，仍保住了半斗糙米换足盐姜。';
    outcomes = [
      { label: `辩才 +${delta}`, tone: 'jade' },
      { label: '盐姜换足', tone: 'gold' }
    ];
  } else if (pathId === 'spear') {
    const duelWon = options.duelWon !== false;
    const delta = duelWon ? 4 : 2;
    if (player?.skills) player.skills.martial = Math.min(120, (player.skills.martial || 72) + delta);
    f.bailiffGrudge = true;
    summary = duelWon
      ? '一杆木枪震开恶差铁尺，街坊齐声叫好；那县衙恶吏狼狈逃离，临走却阴狠记下了我的相貌。'
      : '虽在乱战中擦伤肩头，我仍寸步不退守住糙米袋，牛皋赶来喝退恶差，换回了粗盐姜枣。';
    outcomes = [
      { label: `武艺 +${delta}`, tone: 'cinnabar' },
      { label: '恶吏怀恨', tone: 'amber' }
    ];
  } else if (pathId === 'silver') {
    if (gameState?.ledger) {
      gameState.ledger.personalPurse = Math.max(0, Math.round((gameState.ledger.personalPurse - 0.08) * 1000) / 1000);
    }
    if (player?.skills) player.skills.governance = Math.min(120, (player.skills.governance || 52) + 2);
    summary = '我不愿恶差迁怒茶棚街坊，自出八十文铜钱按市价换足盐姜；牛皋在旁闷哼一声，暗替我抱屈。';
    outcomes = [
      { label: '铜钱 -80文', tone: 'amber' },
      { label: '乡邻无恙', tone: 'jade' }
    ];
  } else {
    throw new Error(`未知集市抉择: ${pathId}`);
  }

  prologueState.marketDone = true;
  prologueState.marketChoice = pathId;
  f.marketResolved = true;
  f.marketPath = pathId;
  const oldRenown = prologueState.villageRenown || 0;
  const renownGain = pathId === 'spear' ? 28 : 25;
  prologueState.villageRenown = oldRenown + renownGain;
  const sandboxBountyEarned = Boolean(
    prologueState.taikouSandbox &&
    gameState?.ledger &&
    (pathId === 'reason' || (pathId === 'spear' && options.duelWon !== false))
  );
  let beforeBountyPurse = Number(gameState?.ledger?.personalPurse) || 0;
  if (sandboxBountyEarned) {
    gameState.ledger.personalPurse = roundSongGuan(beforeBountyPurse + 0.18);
    outcomes.push({ label: '街坊谢礼 +180文', tone: 'gold' });
  }
  outcomes.push({ label: `乡望 +${renownGain}`, tone: 'gold' });
  const marketTransitions = [
    pathId === 'spear'
      ? { label: '武艺修为', before: `${Math.max(68, (player?.skills?.martial || 76) - 4)}`, after: `${player?.skills?.martial || 76}`, tone: 'cinnabar' }
      : (pathId === 'reason'
        ? { label: '纵横辩才', before: `${Math.max(52, (player?.skills?.rhetoric || 60) - 4)}`, after: `${player?.skills?.rhetoric || 60}`, tone: 'jade' }
        : { label: '恤民治政', before: `${Math.max(50, (player?.skills?.governance || 54) - 2)}`, after: `${player?.skills?.governance || 54}`, tone: 'jade' }),
    ...(sandboxBountyEarned
      ? [{ label: '街坊谢礼盘缠', before: formatSongCurrency(beforeBountyPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' }]
      : []),
    { label: '汤阴乡望', before: `${oldRenown}`, after: `${prologueState.villageRenown}`, tone: 'gold' }
  ];
  prologueState.pendingGrowthScroll = {
    title: pathId === 'spear' ? '集市慑退恶差 · 乡望大振' : '汤阴集市平息 · 收获入卷',
    subtitle: sandboxBountyEarned
      ? '汤阴粮行街坊凑出百八十文薄礼相谢，乡望与修为俱增。'
      : '乡亲纷纷称赞你的担当，所得乡望与修为现可于「乡里营造 · 淬艺」重立官民公秤茶棚或修缮村舍。',
    transitions: marketTransitions.slice(0, 3)
  };
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;

  // 严守时空顺序：集市结算推进至「暮色（dusk）」，绝不提前跳「子夜（night）」
  if (gameState?.world && options.advanceToDusk !== false) {
    gameState.world.phaseIndex = 2;
    gameState.world.phase = 'dusk';
  }

  return { ok: true, pathId, summary, outcomes, nextAct: 'tangyin_hub' };
}

export const resolveTangyinMarketOutcome = resolveTangyinMarketChoice;

/**
 * SPEC-158: 统一进入「揭阅《大宋募敢战士榜》」并强制同步世界时辰至暮色（残阳烽烟）
 */
export function startEdictReading(prologueState, gameState) {
  prologueState.openMarketShelf = false;
  prologueState.activeOutcomes = [];
  prologueState.act = 'scene_active';
  prologueState.activeSceneKey = 'edict_dusk';
  if (gameState?.world) {
    gameState.world.phaseIndex = 2;
    gameState.world.phase = 'dusk';
    gameState.world.timeOfDay = 'dusk';
  }
  return { ok: true, sceneKey: 'edict_dusk', phase: 'dusk' };
}

/**
 * 相州土城门阅榜立志：记录真实表态差异并返回汤阴村巷，统一沉入子夜（night）无缝衔接茅舍刺字
 */
export function resolveEdictChoice(prologueState, gameState, resolveId = 'vow_north', options = {}) {
  const f = prologueState.flags || (prologueState.flags = {});
  f.edictRead = true;
  f.edictResolve = resolveId;
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const outcomes = [];
  if (resolveId === 'vow_north') {
    if (player?.skills) player.skills.martial = Math.min(120, (player.skills.martial || 72) + 2);
    outcomes.push({ label: '血性赴难 · 武艺 +2', tone: 'cinnabar' });
  } else {
    if (player?.skills) player.skills.arts = Math.min(120, (player.skills.arts || 64) + 2);
    outcomes.push({ label: '忠孝系心 · 心境 +2', tone: 'jade' });
  }
  if (gameState?.world && options.advanceToNight !== false) {
    gameState.world.phaseIndex = 3;
    gameState.world.phase = 'night';
    gameState.world.timeOfDay = 'night';
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, resolveId, outcomes };
}

/**
 * SPEC-158: 四针落定后推进至次日晨曦，转入「次日晨雪 · 汤阴村口辞乡」收官短剧（彻底消灭一帧硬切）
 */
export function finishTattooAndStartFarewell(prologueState, gameState) {
  const f = prologueState.flags || (prologueState.flags = {});
  f.tattooCompleted = true;
  prologueState.tattooRitualIndex = 4;
  prologueState.stage = 'dawn_farewell';
  prologueState.act = 'scene_active';
  prologueState.activeSceneKey = 'tangyin_dawn_farewell';
  prologueState.activeOutcomes = [];
  if (gameState?.world) {
    if (!f.farewellDayAdvanced) {
      gameState.world.day = (Number(gameState.world.day) || 1) + 1;
      gameState.world.totalDaysElapsed = (Number(gameState.world.totalDaysElapsed) || 0) + 1;
      f.farewellDayAdvanced = true;
    }
    gameState.world.phaseIndex = 0;
    gameState.world.phase = 'dawn';
    gameState.world.timeOfDay = 'dawn';
  }
  return {
    ok: true,
    stage: 'dawn_farewell',
    sceneKey: 'tangyin_dawn_farewell',
    villageLevel: prologueState.villageLevel || 1,
    phase: 'dawn'
  };
}

/**
 * SPEC-158: 按玩家实际「乡里营造」村貌与师友结交状态动态解析晨雪辞乡文案（绝不写死“焕然一新”）
 */
export function resolveDawnFarewellBeatText(prologueState, gameState, beat) {
  if (!beat) return '';
  const vLevel = Number(prologueState?.villageLevel) || 1;
  if (beat.id === 'farewell_dawn_bridge') {
    if (vLevel >= 3) {
      return '次日晨雾初散，汤阴村口石桥积雪映着早炊与义粥棚的腾腾热气，乡勇守望的木栅旁已站满了来送行的街坊。';
    }
    if (vLevel === 2) {
      return '次日晨雾初散，汤阴村口石桥积雪映着修缮一新的屋檐炊烟，三两乡邻拢着袖口站在雪道旁目送远行。';
    }
    return '次日晨雾初散，汤阴村口石桥覆着一层薄雪，冷清的雪道尽头几缕孤烟缓缓升起，风里满是故乡盼归的寂静。';
  }
  if (beat.id === 'farewell_comrades_sendoff') {
    const liangMet = Boolean(gameState?.roster?.characters?.liang_xing?.met);
    if (liangMet) {
      return '「鹏举，王贵师兄、梁兴兄弟与乡亲们凑足了干粮！你先一步赴东京留守司投效，等我安顿妥当、太行义众整好，咱们在汴京与河朔前线再会！」';
    }
    return '「鹏举，王贵师兄与乡亲们凑足了干粮！你先一步赴东京留守司投效，等我安顿妥当，咱们兄弟定在汴京与河朔前线再会！」';
  }
  return beat.text || '';
}

/**
 * 推进四步交互式「慈母刺字」仪式（0->1 尽, 1->2 忠, 2->3 报, 3->4 国）
 */
export function advanceTattooRitualStep(prologueState) {
  const cur = Math.max(0, Number(prologueState.tattooRitualIndex) || 0);
  const next = Math.min(4, cur + 1);
  prologueState.tattooRitualIndex = next;
  const completed = next >= 4;
  if (completed) {
    prologueState.flags = prologueState.flags || {};
    prologueState.flags.tattooCompleted = true;
  }
  return { stepIndex: next, completed };
}

/**
 * SPEC-111: 序章个人修为与压箱特技亲手升级（让玩家在序章立见「有收获、可升级」）
 */
export function applyPrologueSelfUpgrade(prologueState, gameState, upgradeId) {
  const def = TANGYIN_SELF_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, reason: `未知淬艺升级项: ${upgradeId}` };
  prologueState.claimedSelfUpgrades = prologueState.claimedSelfUpgrades || [];
  const unlockedBag = gameState?.unlockedCards;
  const alreadyLearnedCard = Boolean(
    def.unlockedCardId &&
    (unlockedBag instanceof Set ? unlockedBag.has(def.unlockedCardId) : Array.isArray(unlockedBag) && unlockedBag.includes(def.unlockedCardId))
  );
  if (prologueState.claimedSelfUpgrades.includes(upgradeId) || (prologueState.taikouSandbox && alreadyLearnedCard)) {
    return { ok: false, reason: `「${def.title}」已然修成，无需重复淬炼。` };
  }
  if (!def.unlockCheck(prologueState)) {
    return { ok: false, reason: def.unlockHint || '尚未契机成熟。' };
  }
  const curRenown = prologueState.villageRenown || 0;
  if (curRenown < def.costRenown) {
    return { ok: false, reason: `乡望尚欠（需 ${def.costRenown}，现积 ${curRenown}），多历村中世事与对局即可积攒。` };
  }
  const curPurse = gameState?.ledger?.personalPurse || 0;
  if (def.costCopper > 0 && curPurse < def.costCopper) {
    return { ok: false, reason: `随身铜钱不足，暂不可动用此项淬炼。` };
  }

  prologueState.villageRenown = curRenown - def.costRenown;
  if (def.costCopper > 0 && gameState?.ledger) {
    gameState.ledger.personalPurse = Math.round((curPurse - def.costCopper) * 1000) / 1000;
  }
  prologueState.claimedSelfUpgrades.push(upgradeId);

  const player = gameState?.roster?.characters?.[gameState.playerId];
  const outcomes = [];
  let beforeVal = 0;
  let afterVal = 0;

  if (upgradeId === 'temper_spear_dragon') {
    beforeVal = player?.skills?.martial || 72;
    if (player?.skills) player.skills.martial = Math.min(120, beforeVal + 3);
    afterVal = player?.skills?.martial || beforeVal + 3;
    if (gameState) {
      if (!gameState.unlockedCards) gameState.unlockedCards = new Set();
      if (gameState.unlockedCards instanceof Set) gameState.unlockedCards.add('liquan_dragon_break');
      else if (!gameState.unlockedCards.includes('liquan_dragon_break')) gameState.unlockedCards.push('liquan_dragon_break');
    }
    outcomes.push({ label: `武艺 ${beforeVal} ➔ ${afterVal}`, tone: 'gold' });
    outcomes.push({ label: '奥义「沥泉龙吟斩旗」入匣', tone: 'cinnabar' });
  } else if (upgradeId === 'drill_martial_tier') {
    beforeVal = player?.skills?.martial || 72;
    if (player?.skills) player.skills.martial = Math.min(120, beforeVal + 4);
    afterVal = player?.skills?.martial || beforeVal + 4;
    if (gameState) gameState.stamina = 100;
    outcomes.push({ label: `武艺 ${beforeVal} ➔ ${afterVal}`, tone: 'gold' });
  } else if (upgradeId === 'study_tactics_scroll') {
    beforeVal = player?.skills?.strategy || 62;
    if (player?.skills) {
      player.skills.strategy = Math.min(120, beforeVal + 4);
      player.skills.rhetoric = Math.min(120, (player.skills.rhetoric || 56) + 2);
    }
    afterVal = player?.skills?.strategy || beforeVal + 4;
    outcomes.push({ label: `兵略 ${beforeVal} ➔ ${afterVal} · 辩才 +2`, tone: 'jade' });
  }

  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return {
    ok: true,
    upgradeId,
    beforeVal,
    afterVal,
    unlockedCardId: def.unlockedCardId || null,
    summary: `淬艺有成：「${def.title}」已然修成！`,
    outcomes
  };
}

/**
 * SPEC-111: 亲手改造汤阴村庄实体建筑（肉眼可见风貌从寒霜凋敝 Lv.1 ➔ 烟火初安 Lv.2 ➔ 乡勇守望 Lv.3）
 */
export function buildTangyinVillageProject(prologueState, gameState, projectId) {
  const proj = TANGYIN_VILLAGE_PROJECTS.find((p) => p.id === projectId);
  if (!proj) return { ok: false, reason: `未知汤阴营造工程: ${projectId}` };
  prologueState.villageUpgrades = prologueState.villageUpgrades || [];
  if (prologueState.villageUpgrades.includes(projectId)) {
    return { ok: false, reason: `「${proj.title}」已然落成，汤阴气象日新。` };
  }
  if (!proj.unlockCheck(prologueState)) {
    return { ok: false, reason: proj.unlockHint || '尚待时机成熟。' };
  }
  const curRenown = prologueState.villageRenown || 0;
  if (curRenown < proj.costRenown) {
    return { ok: false, reason: `乡望尚欠（需 ${proj.costRenown}，现积 ${curRenown}），完成对局或助邻即可积攒。` };
  }
  const curPurse = gameState?.ledger?.personalPurse || 0;
  if (proj.costCopper > 0 && curPurse < proj.costCopper) {
    return { ok: false, reason: `随身铜钱不足（需 ${Math.round(proj.costCopper * 1000)} 文），暂无法采买木料。` };
  }

  prologueState.villageRenown = curRenown - proj.costRenown;
  if (proj.costCopper > 0 && gameState?.ledger) {
    gameState.ledger.personalPurse = Math.round((curPurse - proj.costCopper) * 1000) / 1000;
  }
  prologueState.villageUpgrades.push(projectId);
  const doneCount = prologueState.villageUpgrades.length;
  const prevLevel = prologueState.villageLevel || 1;
  prologueState.villageLevel = doneCount >= 3 ? 3 : (doneCount >= 1 ? 2 : 1);

  const player = gameState?.roster?.characters?.[gameState.playerId];
  const outcomes = [{ label: `${proj.beforeState} ➔ ${proj.afterState}`, tone: 'gold' }];

  if (projectId === 'cottage_hearth') {
    if (player?.skills) {
      player.skills.arts = Math.min(120, (player.skills.arts || 64) + 3);
      player.skills.governance = Math.min(120, (player.skills.governance || 52) + 2);
    }
    if (gameState) gameState.stamina = 100;
    outcomes.push({ label: '风雅 +3 · 恤民 +2', tone: 'jade' });
  } else if (projectId === 'market_scale_shed') {
    if (player?.skills) {
      player.skills.commerce = Math.min(120, (player.skills.commerce || 48) + 4);
      player.skills.rhetoric = Math.min(120, (player.skills.rhetoric || 56) + 3);
    }
    if (gameState?.ledger) {
      gameState.ledger.personalPurse = Math.round(((gameState.ledger.personalPurse || 0) + 0.06) * 1000) / 1000;
    }
    outcomes.push({ label: '商算 +4 · 乡邻赠盘缠 +60文', tone: 'jade' });
  } else if (projectId === 'village_watch_porridge') {
    if (player?.skills) {
      player.skills.strategy = Math.min(120, (player.skills.strategy || 62) + 3);
      player.skills.governance = Math.min(120, (player.skills.governance || 52) + 4);
    }
    const niu = gameState?.roster?.characters?.niu_gao;
    if (niu) niu.affinity = Math.min(100, (niu.affinity || 65) + 6);
    outcomes.push({ label: '兵略 +3 · 恤民 +4 · 乡勇守望', tone: 'cinnabar' });
  }

  if (prologueState.villageLevel > prevLevel) {
    const lvMeta = TANGYIN_VILLAGE_LEVELS[prologueState.villageLevel];
    outcomes.push({ label: `汤阴村貌 ➔ ${lvMeta.title}`, tone: 'gold' });
  }

  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return {
    ok: true,
    projectId,
    project: proj,
    villageLevel: prologueState.villageLevel,
    levelMeta: TANGYIN_VILLAGE_LEVELS[prologueState.villageLevel],
    summary: `乡里营造落成：「${proj.title}」（${proj.beforeState} ➔ ${proj.afterState}）！`,
    outcomes
  };
}

/**
 * 四字刺字后携枪出乡，正式拉开《千里江山》大地图并指向汴京（真实继承汤阴改造底蕴至相州）
 */
export function completeTattooAndDepart(prologueState, gameState) {
  prologueState.act = 'completed';
  prologueState.completed = true;
  prologueState.moneyReceived = true;
  prologueState.cabinetUnlocked = true;
  prologueState.pendingGrowthScroll = null;
  prologueState.flags = prologueState.flags || {};
  prologueState.flags.receivedCoins = true;
  prologueState.flags.tattooCompleted = true;

  const vLevel = prologueState.villageLevel || 1;
  const vUpgrades = [...(prologueState.villageUpgrades || [])];

  if (gameState) {
    gameState.careerTier = Math.max(1, gameState.careerTier || 1);
    gameState.heirlooms = gameState.heirlooms || [];
    if (!gameState.heirlooms.includes('周同所赠白蜡木枪')) {
      gameState.heirlooms.push('周同所赠白蜡木枪');
    }
    if (!gameState.heirlooms.includes('慈母粗布钱袋与背上四字')) {
      gameState.heirlooms.push('慈母粗布钱袋与背上四字');
    }
    addTreasureToPouch(gameState, 'white_wax_spear', { qty: 1, source: '恩师周同赠枪', markUnseen: false, unique: true });
    if (!gameState.pouch?.equipped?.weapon) {
      equipTreasure(gameState, 'white_wax_spear');
    }
    addTreasureToPouch(gameState, 'heshuo_dried_ration', { qty: 2, source: '汤阴乡亲送行干粮', markUnseen: true });
    if (vUpgrades.length > 0 && !gameState.heirlooms.includes('汤阴乡亲同心干粮与乡望')) {
      gameState.heirlooms.push('汤阴乡亲同心干粮与乡望');
    }
    if (gameState.ledger && (!prologueState.cottageDone && gameState.ledger.personalPurse <= 0)) {
      gameState.ledger.personalPurse = 0.3;
    }
    gameState.storyFlags = gameState.storyFlags || {};
    gameState.storyFlags.tangyinLegacy = {
      villageLevel: vLevel,
      levelTitle: TANGYIN_VILLAGE_LEVELS[vLevel]?.title || '寒霜凋敝',
      upgrades: vUpgrades,
      renownRemaining: prologueState.villageRenown || 0
    };
    if (gameState.world?.nodes?.xiangzhou) {
      gameState.world.nodes.xiangzhou.tangyinLegacyLevel = vLevel;
      if (vLevel >= 3) {
        gameState.world.nodes.xiangzhou.prosperity = 'prosperous';
      }
    }
    if (gameState.world) {
      gameState.world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
      gameState.world.phaseIndex = 0;
      gameState.world.phase = 'dawn';
      gameState.world.timeOfDay = 'dawn';
      if (!prologueState.flags.farewellDayAdvanced) {
        gameState.world.day += 1;
        prologueState.flags.farewellDayAdvanced = true;
      }
    }
  }

  return {
    ok: true,
    suggestedTargetNodeId: 'kaifeng',
    narrative: vLevel >= 2
      ? '晨雪初霁，暖烟萦绕的汤阴村口石桥仍在身后；王贵与牛皋带着乡亲干粮相送，前路直指南方汴京东京留守司。'
      : '晨雪初霁，汤阴村口石桥渐渐远去；背上四字温热犹存，前路直指南方汴京东京留守司。'
  };
}

export const completePrologueToChapterOne = completeTattooAndDepart;

/**
 * 老玩家随时轻巧「略过序章」直入相州汤阴大地图
 */
export function skipPrologueToWorld(prologueState, gameState) {
  if (gameState?.ledger && gameState.ledger.personalPurse <= 0) {
    gameState.ledger.personalPurse = 0.3;
  }
  return completeTattooAndDepart(prologueState, gameState);
}

export const skipPrologueDirectly = skipPrologueToWorld;

/**
 * 随真实事功晋升五阶人生身份（白身初入行伍获授 3 贯安家犒赏与公差军费）
 */
export function promoteCareerTier(gameState, nextTier, reason = '') {
  const clamped = Math.max(1, Math.min(5, Number(nextTier) || 1));
  const prev = gameState.careerTier || 1;
  if (clamped <= prev) return { promoted: false, careerTier: prev };

  gameState.careerTier = clamped;
  if (prev === 1 && clamped >= 2 && gameState.ledger) {
    gameState.ledger.personalPurse = Math.round(((gameState.ledger.personalPurse || 0) + 3) * 1000) / 1000;
  }
  if (clamped >= 2 && gameState.ledger && gameState.ledger.publicTreasury === 0) {
    gameState.ledger.publicTreasury = 600;
  }
  const player = gameState.roster?.characters?.[gameState.playerId];
  if (player && clamped >= 2) {
    player.initialPost = {
      type: 'court_commission',
      nodeId: gameState.world?.playerLocation?.nodeId || 'kaifeng',
      postTitle: clamped >= 3 ? '东京留守司 · 偏将统制' : '东京留守司 · 效用小校',
      exclusive: false
    };
  }
  return {
    promoted: true,
    careerTier: clamped,
    tierInfo: CAREER_TIERS[clamped],
    reason
  };
}

export const TANGYIN_MARKET_GOODS = Object.freeze([
  {
    itemId: 'bianjing_longjing_tea',
    villagePriceGuan: 0.14,
    pitch: '奉茶孝敬恩师周同最合心意（大幅提亲密度）'
  },
  {
    itemId: 'fanlou_aged_wine',
    villagePriceGuan: 0.12,
    pitch: '请师兄王贵、发小牛皋或义士梁兴痛饮（大幅提亲密度）'
  },
  {
    itemId: 'huimin_tonic_pill',
    villagePriceGuan: 0.12,
    pitch: '入随身锦囊，服用立复气力并助战前气势'
  },
  {
    itemId: 'heshuo_steel_blade',
    villagePriceGuan: 0.26,
    pitch: '入随身锦囊佩带，永久增益实战武艺'
  }
]);

export const TANGYIN_ACTION_COSTS_WEN = Object.freeze({
  smithy_forge_blade: 240,
  clinic_buy_tonic: 120,
  clinic_rest_brew: 50,
  share_drink_with_char: 80
});

/**
 * SPEC-155: 汤阴行动费用单一真相源（UI 按钮副题与扣款实算 100% 消费同一元数据，杜绝静默暗扣）
 */
export function getTangyinActionMeta(actionId, { gameState = null, targetId = null } = {}) {
  if (actionId === 'share_drink_with_char') {
    const preferItemId = targetId === 'zhou_tong' ? 'bianjing_longjing_tea' : 'fanlou_aged_wine';
    const preferItemName = targetId === 'zhou_tong' ? '龙团茶' : '陈酿';
    const pouch = gameState ? ensurePouchState(gameState) : null;
    const hasPreferItem = Boolean(pouch?.items?.some((x) => x.itemId === preferItemId && (x.qty || 0) > 0));
    const baseWen = TANGYIN_ACTION_COSTS_WEN.share_drink_with_char;
    const costWen = hasPreferItem ? 0 : baseWen;
    return {
      actionId,
      targetId,
      preferItemId,
      preferItemName,
      usesPouchItem: hasPreferItem,
      baseCostWen: baseWen,
      costWen,
      costGuan: roundSongGuan(costWen / 1000),
      costLabel: hasPreferItem ? `奉${preferItemName}×1（免 ${baseWen} 文）` : `耗 ${baseWen} 文`
    };
  }
  const costWen = Number(TANGYIN_ACTION_COSTS_WEN[actionId]) || 0;
  return {
    actionId,
    targetId,
    preferItemId: null,
    preferItemName: '',
    usesPouchItem: false,
    baseCostWen: costWen,
    costWen,
    costGuan: roundSongGuan(costWen / 1000),
    costLabel: costWen > 0 ? `耗 ${costWen} 文` : ''
  };
}

/**
 * SPEC-155: 汤阴序章「已历日数」唯一计算口径（村地图、茅舍抬头、立志契印、晨闻共用，根治第 5 日卡 4/5 off-by-one）
 */
export function getTangyinElapsedDays(prologueState, gameState) {
  const worldDay = Math.max(1, Number(gameState?.world?.day) || 1);
  const sandboxDay = (Number(prologueState?.sandboxDaysElapsed) || 0) + 1;
  const totalDay = (Number(gameState?.world?.totalDaysElapsed) || 0) + 1;
  return Math.max(worldDay, sandboxDay, totalDay);
}

/**
 * SPEC-155: 师门/乡里关系称谓格式化（恩师周同绝不标为冷冰冰的「初识」）
 */
export function formatTangyinRelationLabel(charId, rel) {
  const tier = Number(rel?.relationTier) || 0;
  if (charId === 'zhou_tong') {
    if (tier >= 5) return '恩师 · 衣钵亲传';
    if (tier >= 4) return '恩师 · 情同父子';
    if (tier >= 3) return '授业恩师 · 知交';
    return '授业恩师 · 相熟';
  }
  return rel?.tierLabel || '初识';
}

function buildRelationTransition(label, relRes, charId = null) {
  const beforeLabel = charId === 'zhou_tong'
    ? formatTangyinRelationLabel(charId, { relationTier: relRes.oldTier, tierLabel: relRes.oldTierLabel })
    : (relRes.oldTierLabel || '初识');
  const afterLabel = charId === 'zhou_tong'
    ? formatTangyinRelationLabel(charId, { relationTier: relRes.newTier, tierLabel: relRes.newTierLabel })
    : (relRes.newTierLabel || relRes.tierLabel || '初识');
  if (relRes.newTier > relRes.oldTier) {
    return { label, before: beforeLabel, after: afterLabel, tone: 'jade' };
  }
  if (Number.isFinite(relRes.bondBefore) && Number.isFinite(relRes.bondAfter) && relRes.bondAfter !== relRes.bondBefore) {
    return {
      label,
      before: `${beforeLabel} ${relRes.bondBefore}`,
      after: `${afterLabel} ${relRes.bondAfter}`,
      tone: 'jade'
    };
  }
  return { label, before: beforeLabel, after: `${afterLabel} · 情谊渐厚`, tone: 'jade' };
}

function touchTangyinAcquaintance(gameState, charId) {
  const ch = gameState?.roster?.characters?.[charId];
  if (!ch) return null;
  const rel = ensureCharacterRelationState(ch);
  if (!rel.met) {
    ch.met = true;
    // SPEC-155: 恩师周同与少年岳飞素有师徒之谊，入内堂拜见即立于师门「相熟」(40点)，不再冷标「初识」
    const minInitBond = charId === 'zhou_tong' ? 40 : 22;
    ch.bondPoints = Math.max(minInitBond, Number(ch.bondPoints) || minInitBond);
    advanceCharacterRelation(gameState, charId, 0, {
      reason: charId === 'zhou_tong' ? '师门授业之谊' : '汤阴乡里初识',
      allowGoldenUnlock: false
    });
  }
  return ensureCharacterRelationState(ch);
}

function setCenterHarvestScroll(prologueState, title, transitions, subtitle = '') {
  const capped = (transitions || []).slice(0, 3);
  prologueState.pendingGrowthScroll = {
    title,
    subtitle: subtitle || '',
    transitions: capped
  };
}

export const TANGYIN_DAILY_CHRONICLES = Object.freeze({
  2: {
    seal: '炭荒',
    headline: '十一月初二 · 太行雪封炭道',
    body: '昨夜大雪封住太行炭窑，打铁兵器作鲁老铁匠急缺硬焦炭；村口亦有河北行商言道北边军情渐紧。'
  },
  3: {
    seal: '流民',
    headline: '十一月初三 · 真定乡亲南逃',
    body: '寒暑已历三日，河北真定一带南逃的百姓陆续经过汤阴北道；杏林药铺孙郎中急寻柴胡寒草济贫，相州州衙亦传出募兵风声。'
  },
  4: {
    seal: '驿警',
    headline: '十一月初四 · 急脚递驰过相州',
    body: '寅时已有相州急脚递快马冲雪过境，传闻宗泽老帅正急赴东京留守司；北道戍楼已添设木栅拒马。'
  },
  5: {
    seal: '将榜',
    headline: '十一月初五 · 募兵鼓角逼河朔',
    body: '北道风雪渐急，相州州衙募兵文书已传遍永和乡——备齐师门绝技、乡里实事、同袍情谊与行装盘缠，便可赴北道戍楼揭榜！'
  }
});

function formatNextPhaseCue(phase) {
  if (phase === 'dawn') return '转入午时';
  if (phase === 'day') return '转入暮色';
  if (phase === 'dusk') return '转入子夜';
  return '转入次晨';
}

function buildVernacularReadinessHint(readiness) {
  const ck = readiness?.checks || {};
  if (!ck.trumpReady) return '可先赴周同草堂练桩求师，把师门枪绝学成傍身';
  if (!ck.deedsReady) return '不妨多替乡里办妥实事，攒下口碑再图远行';
  if (!ck.socialReady) return '多往草堂、酒肆与戍楼走动，与恩师同袍处熟照应';
  if (!ck.purseReady) return '还须攒足远行盘缠，并备好趁手兵刃或金疮伤药';
  return '寒暑历练将满，不妨打点行囊静候募兵皇榜';
}

function buildLiangXingCounselLine(readiness) {
  const ck = readiness?.checks || {};
  if (!ck.trumpReady) {
    return '「在下太行梁兴，常借永和私塾书斋与北道戍楼探看河朔军情。听闻你师从周老先生，上阵杀敌须有压箱绝艺傍身，快先往草堂把师门枪法学透罢。」';
  }
  if (!ck.deedsReady) {
    return '「在下太行梁兴。乱世带兵先得民心，镇上米行恶差、鲁匠缺炭、孙郎中采药都是乡亲急难——你且先替乡里办妥两桩实事，声望立住了再谈揭榜。」';
  }
  if (!ck.socialReady) {
    return '「在下太行梁兴。单丝不成线，出乡投军最忌孤身寡援——多往草堂、老酒肆与戍楼走动，同恩师与众家兄弟处熟了，日后沙场方有照应。」';
  }
  if (!ck.purseReady) {
    return '「在下太行梁兴。千里赴汴京盘缠药石万不可缺，先去坊铺攒足路费、配口趁手兵刃或金疮伤药，莫叫自己空手上路。」';
  }
  return '「在下太行梁兴。募兵文书已在相州递送途中，不日便要张贴戍楼——你且趁这几日把身手与乡里俗务再打点妥当。」';
}

/**
 * SPEC-157: 状态驱动动态河朔晨闻（严禁重复播报已完成委办）
 */
export function buildMorningNewsForDay(prologueState, gameState, explicitDay = null) {
  const d = Math.max(1, Number(explicitDay) || getTangyinElapsedDays(prologueState, gameState));
  const f = prologueState?.flags || {};
  const coalDone = Boolean(f.smithyCommissionDone || f.coalEscortDone);
  const herbDone = Boolean(f.clinicCommissionDone || f.herbGatherDone);
  const marketDone = Boolean(f.marketResolved || f.marketBailiffDone);
  const rd = gameState ? evaluateTangyinDepartureReadiness(prologueState, gameState) : null;
  const zhDays = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  const dStr = zhDays[Math.min(30, d)] || `${d}日`;

  if (d === 2) {
    if (!coalDone) {
      return {
        day: 2,
        seal: '炭荒',
        headline: '十一月初二 · 太行雪封炭道',
        body: '昨夜大雪封住太行炭窑，打铁兵器作鲁老铁匠急缺硬焦炭；村口亦有河北行商言道北边军情渐紧。'
      };
    }
    if (f.coalEscortChoice === 'share_refugees') {
      return {
        day: 2,
        seal: '口碑',
        headline: '十一月初二 · 雪道分炭传街巷',
        body: !herbDone
          ? '鲁氏炉坊一早红炉冲天，街坊都在称赞你太行雪道分炭暖流民的义举；北道南逃百姓渐多，杏林药铺孙郎中正愁缺些柴胡寒草煎药。'
          : '鲁氏炉坊炉火正旺、孙氏药堂寒草也已入库，满街都在夸岳家少年古道热肠；昨夜北道行商急传，金骑前锋已逼近真定外围。'
      };
    }
    return {
      day: 2,
      seal: '炉旺',
      headline: '十一月初二 · 鲁坊炉旺北风紧',
      body: !herbDone
        ? '鲁老铁匠得了满车太行硬焦炭，五更便叮当开炉锻兵；北道南逃乡亲渐多，杏林药铺孙郎中正愁寻些柴胡寒草济贫。'
        : '鲁氏炉坊炉旺炭足、孙氏药堂寒草满架，乡邻皆赞你办事沉稳；北道过客低声相告，河朔军情已比昨日更紧。'
    };
  }

  if (d === 3) {
    if (rd?.ready) {
      return {
        day: 3,
        seal: '皇榜',
        headline: '十一月初三 · 戍楼募兵榜已贴',
        body: '寒暑已历三日，师门绝技、乡里实事、同袍情谊与远行资装悉数齐备——北道戍楼刚贴出《大宋募敢战士榜》，正待你前去揭榜立志！'
      };
    }
    if (!herbDone) {
      return {
        day: 3,
        seal: '流民',
        headline: '十一月初三 · 真定乡亲南逃',
        body: '寒暑已历三日，河北真定一带南逃的百姓陆续经过汤阴北道；杏林药铺孙郎中急寻柴胡寒草济贫，相州州衙亦传出将贴募兵皇榜的风声。'
      };
    }
    if (f.herbGatherChoice === 'scout_tracks') {
      return {
        day: 3,
        seal: '警报',
        headline: '十一月初三 · 北坡蹄印惊戍楼',
        body: `寒暑已历三日，你在雪坡暗记的金探游骑去向已传至北道戍楼，孙郎中也借寒草熬药稳住了流民病势；相州募兵风声渐近，${buildVernacularReadinessHint(rd)}。`
      };
    }
    return {
      day: 3,
      seal: '义声',
      headline: '十一月初三 · 汤阴义声闻四乡',
      body: `寒暑已历三日，孙氏药堂煎出的柴胡汤药救下不少真定逃难父老，满镇都在传扬你的仁义；相州募兵风声日近，${buildVernacularReadinessHint(rd)}。`
    };
  }

  if (d === 4) {
    if (rd?.ready) {
      return {
        day: 4,
        seal: '皇榜',
        headline: '十一月初四 · 急脚递至募榜高悬',
        body: '相州急脚递快马冲雪过境，传闻宗泽老帅正急赴东京留守司；你从军诸事已然周全，北道戍楼募兵榜下正候你揭榜赴难！'
      };
    }
    const localEcho = marketDone
      ? '街坊犹在感念你米行平恶差的担当，'
      : '汤阴米行近日常有恶差借军需克扣乡邻，';
    return {
      day: 4,
      seal: '驿警',
      headline: '十一月初四 · 急脚递驰过相州',
      body: `寅时已有相州急脚递快马冲雪过境，传闻宗泽老帅正急赴东京留守司；${localEcho}${buildVernacularReadinessHint(rd)}。`
    };
  }

  if (rd?.ready) {
    return {
      day: d,
      seal: '皇榜',
      headline: `十一月${dStr} · 戍楼募兵榜已贴`,
      body: '立志诸般根基悉数齐备，北道戍楼下已聚满观榜乡亲，正待你前去揭榜立志。'
    };
  }
  return {
    day: d,
    seal: d === 5 ? '将榜' : '霜警',
    headline: d === 5 ? '十一月初五 · 募兵鼓角逼河朔' : `十一月${dStr} · 河朔北风愈紧`,
    body: `北道风雪日急，州衙募兵令已遍传永和乡，出乡前${buildVernacularReadinessHint(rd)}。`
  };
}

export function getTangyinMorningChronicle(day, prologueState, gameState) {
  return buildMorningNewsForDay(prologueState, gameState, day);
}

export function evaluateTangyinDepartureReadiness(prologueState, gameState) {
  const f = prologueState?.flags || {};
  const chars = gameState?.roster?.characters || {};
  const wangRel = ensureCharacterRelationState(chars.wang_gui);
  const niuRel = ensureCharacterRelationState(chars.niu_gao);
  const liangRel = ensureCharacterRelationState(chars.liang_xing);
  const zhouRel = ensureCharacterRelationState(chars.zhou_tong);
  const pouch = ensurePouchState(gameState);

  const daysElapsed = getTangyinElapsedDays(prologueState, gameState);
  const daysReady = daysElapsed >= 3;

  const comradeFamiliarCount = [wangRel, niuRel, liangRel].filter((r) => (r?.relationTier || 0) >= 2).length;
  const socialReady = Boolean(
    zhouRel.met &&
    zhouRel.relationTier >= 2 &&
    comradeFamiliarCount >= 2
  );
  const bag = gameState?.unlockedCards;
  const hasLiquanTrump = bag instanceof Set
    ? bag.has('liquan_dragon_break')
    : (Array.isArray(bag) && bag.includes('liquan_dragon_break'));
  const trumpReady = Boolean(f.zhouTongCleared && hasLiquanTrump);

  const marketDone = Boolean(f.marketResolved || f.marketBailiffDone);
  const coalDone = Boolean(f.smithyCommissionDone || f.coalEscortDone);
  const herbDone = Boolean(f.clinicCommissionDone || f.herbGatherDone);
  const deedsDoneCount = [marketDone, coalDone, herbDone].filter(Boolean).length;
  const deedsReady = deedsDoneCount >= 2;
  const commissionReady = Boolean(coalDone || herbDone);

  const purse = Number(gameState?.ledger?.personalPurse) || 0;
  const hasGearOrMed = Boolean(
    pouch?.equipped?.weapon ||
    pouch?.equipped?.armor ||
    (pouch?.items || []).some((it) => {
      if (!it || (it.qty || 0) <= 0) return false;
      const cat = TREASURE_BY_ID[it.itemId]?.category;
      return cat === 'weapon_armor' || cat === 'medicine_ration' || cat === 'consumable';
    })
  );
  const purseReady = Boolean(purse >= 0.45 && hasGearOrMed);
  const purseAndMarketReady = Boolean(purseReady && deedsReady);

  const missingReasons = [];
  if (!daysReady) missingReasons.push('在汤阴寒暑历练满三日');
  if (!trumpReady) missingReasons.push('拜入周同寒梅内堂习得师门绝技《沥泉龙吟斩旗》');
  if (!deedsReady) missingReasons.push('办妥至少两桩汤阴乡里实事（米行平恶差、太行押焦炭、雪坡采寒草三选二）');
  if (!socialReady) missingReasons.push('与恩师周同及至少两位乡里同袍结下深厚交情');
  if (!purseReady) missingReasons.push('备齐四百五十文远行盘缠与一件随身兵刃或金疮伤药');

  const zhouStatusText = zhouRel.met ? formatTangyinRelationLabel('zhou_tong', zhouRel) : '待入内堂拜见';
  const sealItems = [
    {
      id: 'days',
      sealChar: '历',
      shortTitle: '寒暑三日',
      ok: daysReady,
      progressText: `${Math.min(3, daysElapsed)}/3日`,
      detail: `寒暑历练：已在汤阴历练 ${daysElapsed}/3 日`
    },
    {
      id: 'trump',
      sealChar: '绝',
      shortTitle: '拜师习绝',
      ok: trumpReady,
      progressText: trumpReady ? '已传' : '待传',
      detail: trumpReady ? '已获周同亲传《沥泉龙吟斩旗》' : '往草堂外院切磋请师兄引见，入寒梅内堂领悟《沥泉龙吟斩旗》'
    },
    {
      id: 'deeds',
      sealChar: '事',
      shortTitle: '乡里实事',
      ok: deedsReady,
      progressText: `${Math.min(2, deedsDoneCount)}/2桩`,
      detail: `乡里实事（三选二）：米行平恶差${marketDone ? '已成' : '待办'} · 太行押焦炭${coalDone ? '已成' : '待办'} · 雪坡采寒草${herbDone ? '已成' : '待办'}`
    },
    {
      id: 'social',
      sealChar: '谊',
      shortTitle: '同袍定交',
      ok: socialReady,
      progressText: socialReady ? '已熟' : `${comradeFamiliarCount}/2同袍`,
      detail: `师友深交：恩师周同(${zhouStatusText}) · 同袍相熟 ${comradeFamiliarCount}/2（王贵/牛皋/梁兴）`
    },
    {
      id: 'purse',
      sealChar: '资',
      shortTitle: '行装盘缠',
      ok: purseReady,
      progressText: purseReady ? '已齐' : formatSongCurrency(purse),
      detail: `远行资装：盘缠 ${formatSongCurrency(purse)}/450文 · ${hasGearOrMed ? '兵刃或伤药已备' : '待备兵刃或金疮伤药'}`
    }
  ];

  return {
    ready: Boolean(daysReady && trumpReady && deedsReady && socialReady && purseReady),
    daysElapsed,
    litCount: sealItems.filter((s) => s.ok).length,
    sealItems,
    checks: {
      daysReady,
      trumpReady,
      deedsReady,
      deedsDoneCount,
      socialReady,
      purseReady,
      purseAndMarketReady,
      commissionReady,
      hasGearOrMed,
      targetDays: 3,
      targetPurseWen: 450
    },
    missingReasons
  };
}

/**
 * SPEC-157: 押运焦炭 / 雪坡采寒草微型互动切片抉择结算（双分支差异化回响）
 */
export function resolveTangyinCommissionChoice(prologueState, gameState, commissionId, choiceId = null) {
  const f = prologueState.flags || (prologueState.flags = {});
  const chars = gameState?.roster?.characters || {};
  const player = chars[gameState?.playerId || 'yue_fei'];
  const curStamina = Number(gameState?.stamina) || 0;

  if (commissionId === 'smithy_charcoal_commission' || commissionId === 'coal_escort') {
    if (f.smithyCommissionDone || f.coalEscortDone) {
      return { ok: false, reason: '太行押运硬焦炭委办已经办妥。' };
    }
    if (curStamina < 18) {
      return { ok: false, reason: '气力已乏，请先回岳家茅舍饮热姜汤安歇，或往杏林药铺煎药调理。' };
    }
    gameState.stamina = Math.max(0, curStamina - 18);
    const branch = choiceId === 'share_refugees' ? 'share_refugees' : 'rush_forge';
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bMart = player.skills.martial || 68;
    const bStrat = player.skills.strategy || 56;
    const bGov = player.skills.governance || 46;
    const bRenown = prologueState.villageRenown || 0;

    f.smithyCommissionDone = true;
    f.coalEscortDone = true;
    f.coalEscortChoice = branch;
    advanceTangyinClock(prologueState, gameState, 1);

    if (branch === 'share_refugees') {
      gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.14);
      player.skills.governance = Math.min(120, bGov + 3);
      player.skills.martial = Math.min(120, bMart + 1);
      prologueState.villageRenown = bRenown + 20;
      const transitions = [
        { label: '鲁匠酬资', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
        { label: '恤民政事', before: `${bGov}`, after: `${player.skills.governance}`, tone: 'jade' },
        { label: '汤阴乡望', before: `${bRenown}`, after: `${prologueState.villageRenown}`, tone: 'gold' }
      ];
      setCenterHarvestScroll(prologueState, '太行雪道分炭济民 · 乡里委办告成', transitions, '破庙流民围火得暖，鲁老铁匠听明原委深赞你的义气。');
      const outcomes = [
        { label: '铜钱 +140文', tone: 'gold' },
        { label: '政事 +3 · 乡望 +20', tone: 'jade' }
      ];
      prologueState.lastOutcomes = outcomes;
      prologueState.activeOutcomes = outcomes;
      return { ok: true, commissionId: 'smithy_charcoal_commission', choiceId: branch, transitions, outcomes };
    }

    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.19);
    player.skills.martial = Math.min(120, bMart + 3);
    player.skills.strategy = Math.min(120, bStrat + 2);
    prologueState.villageRenown = bRenown + 12;
    const transitions = [
      { label: '鲁匠重谢', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '押运武艺', before: `${bMart}`, after: `${player.skills.martial}`, tone: 'cinnabar' },
      { label: '行军兵略', before: `${bStrat}`, after: `${player.skills.strategy}`, tone: 'jade' }
    ];
    setCenterHarvestScroll(prologueState, '太行疾行交炭保炉 · 乡里委办告成', transitions, '满车硬焦炭如期入炉，鲁氏炉坊红火重燃。');
    const outcomes = [
      { label: '铜钱 +190文', tone: 'gold' },
      { label: '武艺 +3 · 兵略 +2', tone: 'cinnabar' }
    ];
    prologueState.lastOutcomes = outcomes;
    prologueState.activeOutcomes = outcomes;
    return { ok: true, commissionId: 'smithy_charcoal_commission', choiceId: branch, transitions, outcomes };
  }

  if (commissionId === 'clinic_herb_commission' || commissionId === 'herb_gather') {
    if (f.clinicCommissionDone || f.herbGatherDone) {
      return { ok: false, reason: '雪坡采掘柴胡寒草委办已经办妥。' };
    }
    if (curStamina < 16) {
      return { ok: false, reason: '气力已乏，请先回岳家茅舍饮热姜汤安歇，或往杏林药铺煎药调理。' };
    }
    gameState.stamina = Math.max(0, curStamina - 16);
    const branch = choiceId === 'scout_tracks' ? 'scout_tracks' : 'gather_extra_herbs';
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bMed = player.skills.craftMed || 42;
    const bGov = player.skills.governance || 46;
    const bEsp = player.skills.espionage || 46;
    const bStrat = player.skills.strategy || 56;
    const bRenown = prologueState.villageRenown || 0;

    f.clinicCommissionDone = true;
    f.herbGatherDone = true;
    f.herbGatherChoice = branch;
    advanceTangyinClock(prologueState, gameState, 1);

    if (branch === 'scout_tracks') {
      touchTangyinAcquaintance(gameState, 'liang_xing');
      gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.15);
      player.skills.espionage = Math.min(120, bEsp + 3);
      player.skills.strategy = Math.min(120, bStrat + 2);
      player.skills.craftMed = Math.min(120, bMed + 2);
      prologueState.villageRenown = bRenown + 14;
      const liangRelRes = advanceCharacterRelation(gameState, 'liang_xing', 10, {
        reason: '雪坡报送金探游骑蹄印',
        allowGoldenUnlock: false
      });
      const transitions = [
        { label: '药堂酬谢', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
        { label: '斥候谍略', before: `${bEsp}`, after: `${player.skills.espionage}`, tone: 'cinnabar' },
        buildRelationTransition('梁兴交谊', liangRelRes, 'liang_xing')
      ];
      setCenterHarvestScroll(prologueState, '雪坡采草识破金探 · 乡里委办告成', transitions, '柴胡寒草如约交与孙郎中，金探蹄印亦已密报北道戍楼梁兴。');
      const outcomes = [
        { label: '铜钱 +150文', tone: 'gold' },
        { label: '谍略 +3 · 梁兴交谊增进', tone: 'cinnabar' }
      ];
      prologueState.lastOutcomes = outcomes;
      prologueState.activeOutcomes = outcomes;
      return { ok: true, commissionId: 'clinic_herb_commission', choiceId: branch, transitions, outcomes };
    }

    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.17);
    player.skills.craftMed = Math.min(120, bMed + 4);
    player.skills.governance = Math.min(120, bGov + 3);
    prologueState.villageRenown = bRenown + 20;
    const transitions = [
      { label: '药堂厚谢', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '岐黄医工', before: `${bMed}`, after: `${player.skills.craftMed}`, tone: 'jade' },
      { label: '恤民政事', before: `${bGov}`, after: `${player.skills.governance}`, tone: 'gold' }
    ];
    setCenterHarvestScroll(prologueState, '雪坡满篓寒草济贫 · 乡里委办告成', transitions, '两大篓肥厚柴胡入锅煎药，救下数十口南逃风寒百姓。');
    const outcomes = [
      { label: '铜钱 +170文', tone: 'gold' },
      { label: '医工 +4 · 政事 +3 · 乡望 +20', tone: 'jade' }
    ];
    prologueState.lastOutcomes = outcomes;
    prologueState.activeOutcomes = outcomes;
    return { ok: true, commissionId: 'clinic_herb_commission', choiceId: branch, transitions, outcomes };
  }

  return { ok: false, reason: `未知乡里委办: ${commissionId}` };
}

/**
 * SPEC-157: 缝合米行平恶差后归家盐姜回应（母亲姚氏专属温情回响）
 */
export function completeMotherSaltReply(prologueState, gameState, choiceId = 'reassure_mother') {
  const f = prologueState.flags || (prologueState.flags = {});
  f.motherRepliedSalt = true;
  f.deliveredSalt = true;
  const player = gameState?.roster?.characters?.[gameState?.playerId || 'yue_fei'];
  const outcomes = [];
  if (choiceId === 'vow_protect') {
    if (player?.skills) player.skills.governance = Math.min(120, (player.skills.governance || 46) + 2);
    outcomes.push({ label: '护乡担当 · 政事 +2', tone: 'gold' });
  } else {
    if (player?.skills) player.skills.arts = Math.min(120, (player.skills.arts || 52) + 2);
    outcomes.push({ label: '盐姜入灶 · 慈母宽慰', tone: 'jade' });
  }
  if (gameState) {
    gameState.stamina = Math.min(100, (Number(gameState.stamina) || 0) + 15);
    outcomes.push({ label: '热姜汤暖身 · 气力 +15', tone: 'jade' });
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, choiceId, outcomes };
}

export function buyTangyinMarketGoods(prologueState, gameState, itemId) {
  const offer = TANGYIN_MARKET_GOODS.find((g) => g.itemId === itemId);
  const def = TREASURE_BY_ID[itemId];
  if (!offer || !def) return { ok: false, reason: '汤阴乡市暂未摆卖此物' };
  const purse = Number(gameState?.ledger?.personalPurse) || 0;
  if (purse < offer.villagePriceGuan) {
    return { ok: false, reason: `随身铜钱不足（需 ${formatSongCurrency(offer.villagePriceGuan)}，可先在米行、铁匠作、药铺或戍楼做工赚取）` };
  }
  const beforePurse = purse;
  gameState.ledger.personalPurse = roundSongGuan(purse - offer.villagePriceGuan);
  const added = addTreasureToPouch(gameState, itemId, { qty: 1, source: '汤阴乡市购置', markUnseen: true });
  const transitions = [
    { label: '购入随身行囊', before: '空置', after: def.name, artSrc: def.artSrc, tone: 'gold' },
    { label: '随身盘缠', before: formatSongCurrency(beforePurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'amber' }
  ];
  if (def.category === 'weapon_armor' && def.slot && !gameState.pouch?.equipped?.[def.slot]) {
    const eq = equipTreasure(gameState, def.id);
    if (eq.ok && eq.transitions?.[0]) transitions.push(eq.transitions[0]);
  }
  setCenterHarvestScroll(prologueState, `置办乡市器物 · ${def.name}`, transitions);
  return { ok: true, itemId, item: def, transitions };
}

export function resolveTangyinSandboxInterior(prologueState, gameState, rawLocationId) {
  const locationId = normalizeTangyinLocationId(rawLocationId, true);
  const f = prologueState.flags || (prologueState.flags = {});
  const chars = gameState?.roster?.characters || {};
  const player = chars[gameState?.playerId || 'yue_fei'];
  const phase = gameState?.world?.phase || 'dawn';
  const phaseStepCue = formatNextPhaseCue(phase);
  const readiness = evaluateTangyinDepartureReadiness(prologueState, gameState);

  if (locationId === 'zhoutong_yard') {
    const yardGrade = phase === 'dusk' ? 'grade-dusk-wall' : 'grade-frost-arena';
    if (!f.zhouTongSummoned) {
      const wangRel = touchTangyinAcquaintance(gameState, 'wang_gui');
      const martial = Number(player?.skills?.martial) || 68;
      const canSummon = Boolean(wangRel?.relationTier >= 2 && martial >= 74);
      const actions = [];
      if (canSummon) {
        actions.push({
          id: 'summon_zhoutong_master',
          priority: 'primary',
          seal: '禀',
          intentTitle: '请王贵师兄入堂通禀恩师周同',
          subNote: '桩步已稳、师门情谊已熟，可入寒梅内堂受宗师考校',
          attrs: 'data-sandbox-act="summon_zhoutong_master"'
        });
      }
      const wangDrinkMeta = getTangyinActionMeta('share_drink_with_char', { gameState, targetId: 'wang_gui' });
      actions.push(
        {
          id: 'yard_disciple_drill',
          priority: canSummon ? 'secondary' : 'primary',
          seal: canSummon ? '' : '武',
          costWen: 0,
          intentTitle: '与王贵、汤怀对练外院桩步',
          subNote: `耗气力 16 · ${phaseStepCue} · 武艺 +3 · 增进师兄情谊`,
          attrs: 'data-sandbox-act="yard_disciple_drill"'
        },
        {
          id: 'drink_wang_gui',
          costWen: wangDrinkMeta.costWen,
          intentTitle: '与王贵、小师弟汤怀温酒叙话',
          subNote: `${wangDrinkMeta.costLabel} · ${phaseStepCue} · 师兄情谊：${wangRel?.tierLabel || '初识'}`,
          attrs: 'data-sandbox-act="share_drink_with_char" data-target="wang_gui"'
        },
        {
          id: 'gift_wang_gui',
          costWen: 0,
          intentTitle: '自随身锦囊挑雅礼赠王贵',
          subNote: '投其所好可厚结同门情谊',
          attrs: 'data-sandbox-act="open-tangyin-gift" data-cid="wang_gui"'
        }
      );
      const outerGreeting = canSummon
        ? '「鹏举，小师弟汤怀刚扫净内院梅雪！你如今下盘扎得极稳，俺这就进去请师父老人家出堂考校你！」'
        : phase === 'dusk'
          ? '「暮色将沉，再喂几趟桩便要收杆了！师父规矩严，你且先把下盘桩功扎稳、同俺和汤怀喝熟络了，俺便替你入堂通禀！」'
          : '「鹏举来啦！小师弟汤怀正在雪地练桩，师父在里屋静养——老人家规矩严，你先多来外院跟俺喂几天桩把下盘扎牢、师兄弟喝盅热酒熟络了，俺便替你入堂通禀！」';
      return {
        locationId,
        accessLevel: 'yard_outer_disciples',
        seal: '院',
        title: '周同草堂 · 外院雪坪',
        badgeText: `师兄王贵 · ${wangRel?.tierLabel || '初识'}`,
        backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
        atmosphereMode: 'snow_frost',
        gradeClass: yardGrade,
        hostActor: chars.wang_gui || { id: 'wang_gui', name: '王贵', title: '同门二师兄' },
        greetingText: outerGreeting,
        allowedActions: actions.slice(0, 4)
      };
    }

    const zhouRel = touchTangyinAcquaintance(gameState, 'zhou_tong');
    const zhouLabel = formatTangyinRelationLabel('zhou_tong', zhouRel);
    const zhouTeaMeta = getTangyinActionMeta('share_drink_with_char', { gameState, targetId: 'zhou_tong' });
    const actions = [];
    if (!f.zhouTongCleared) {
      actions.push({
        id: 'start_zhoutong_trial',
        priority: 'primary',
        seal: '绝',
        costWen: 0,
        intentTitle: '禀请恩师考校枪法',
        subNote: '雪院拆招领悟破防真谛，获传压箱绝技《沥泉龙吟斩旗》',
        attrs: 'data-sandbox-act="start-zhoutong-trial"'
      });
    } else if (!f.spearEntrusted) {
      actions.push({
        id: 'entrust_spear',
        priority: 'primary',
        seal: '枪',
        costWen: 0,
        intentTitle: '拜受恩师白蜡木枪重托',
        subNote: '领受周老先生毕生珍藏白蜡木枪入囊',
        attrs: 'data-sandbox-act="entrust-white-wax-spear"'
      });
    }
    actions.push(
      {
        id: 'tea_zhou_tong',
        priority: f.zhouTongCleared && zhouRel.relationTier < 3 ? 'primary' : 'secondary',
        seal: f.zhouTongCleared && zhouRel.relationTier < 3 ? '茶' : '',
        costWen: zhouTeaMeta.costWen,
        intentTitle: '奉清茶向恩师请益兵法枪理',
        subNote: `${zhouTeaMeta.costLabel} · ${phaseStepCue} · 师徒情谊：${zhouLabel}`,
        attrs: 'data-sandbox-act="share_drink_with_char" data-target="zhou_tong"'
      },
      {
        id: 'gift_zhou_tong',
        costWen: 0,
        intentTitle: '自随身锦囊奉雅物孝敬周同',
        subNote: '恩师雅好香茗兵书，情深则倾囊相授',
        attrs: 'data-sandbox-act="open-tangyin-gift" data-cid="zhou_tong"'
      }
    );
    return {
      locationId,
      accessLevel: 'yard_inner_master',
      seal: '师',
      title: '周同草堂 · 寒梅内堂',
      badgeText: `铁臂宗师周同 · ${zhouLabel}`,
      backdropSrc: './assets/prologue/bg_zhoutong_yard_snow.jpg',
      atmosphereMode: 'snow_frost',
      gradeClass: yardGrade,
      hostActor: chars.zhou_tong || { id: 'zhou_tong', name: '周同', title: '铁臂神射宗师' },
      greetingText: !f.zhouTongCleared
        ? '「王贵说你近日桩功大进。北边金骑铁浮屠甲厚如墙，寻常直刺难伤分毫——拿起木枪，让为师当面试试你的斤两！」'
        : '「那记『沥泉龙吟斩旗』须在阵前千锤百炼。坐下喝盏热茶，为师再与你讲讲河朔山川形胜。」',
      allowedActions: actions.slice(0, 4)
    };
  }

  if (locationId === 'smithy') {
    const actions = [
      {
        id: 'smithy_forge_work',
        priority: f.smithyCommissionDone ? 'primary' : 'secondary',
        seal: '锻',
        intentTitle: '帮鲁老铁匠拉风箱锻铁',
        subNote: `耗气力 16 · ${phaseStepCue} · +90文 · 武艺 +2 · 医工匠艺 +2`,
        attrs: 'data-sandbox-act="smithy_forge_work"'
      }
    ];
    if (!f.smithyCommissionDone) {
      actions.unshift({
        id: 'smithy_charcoal_commission',
        priority: 'primary',
        seal: '委',
        intentTitle: '接办委办：协赴太行麓押运硬焦炭',
        subNote: `耗气力 18 · ${phaseStepCue} · 太行雪道风雪同行，择义而行`,
        attrs: 'data-sandbox-act="start-coal-escort"'
      });
    }
    const forgeBladeDef = TREASURE_BY_ID.heshuo_steel_blade;
    const forgeBladeName = forgeBladeDef?.name || '河朔百炼横刀';
    const forgeMeta = getTangyinActionMeta('smithy_forge_blade', { gameState });
    actions.push({
      id: 'smithy_forge_blade',
      seal: '刃',
      costWen: forgeMeta.costWen,
      intentTitle: `开炉精锻《${forgeBladeName}》`,
      subNote: `${forgeMeta.costLabel} · ${phaseStepCue} · 随身佩带永久增实战武艺`,
      attrs: 'data-sandbox-act="smithy_forge_blade"'
    });
    const smithyGreeting = f.smithyCommissionDone
      ? (phase === 'dusk'
        ? `「天色快暗了，趁炉火还旺再打最后一锤！攒够二百四十文俺亲手给你锻口${forgeBladeName}！」`
        : `「多亏鹏举替俺把太行硬焦炭押运回来！随时来拉风箱打铁挣工钱，攒够二百四十文俺亲手给你锻口${forgeBladeName}！」`)
      : (phase === 'dawn'
        ? '「一早刚生炉，大雪封了太行炭窑，炉里焦炭告急！鹏举若有空替俺押一趟炭车，重谢工钱，平时打铁锤炼筋骨也随你来！」'
        : '「大雪封了太行炭窑，炉里焦炭告急！鹏举若有空替俺押一趟炭车，重谢工钱，平时打铁锤炼筋骨也随你来！」');
    return {
      locationId,
      accessLevel: 'tangyin_smithy_forge',
      seal: '锻',
      title: '打铁兵器作 · 鲁氏炉坊',
      badgeText: f.smithyCommissionDone ? '焦炭已足 · 炉火正旺' : '鲁匠缺炭 · 招徒打铁',
      backdropSrc: './assets/prologue/bg_tangyin_smithy.jpg',
      atmosphereMode: 'dusk_embers',
      gradeClass: phase === 'dusk' ? 'grade-dusk-wall' : 'grade-cottage-dawn',
      hostActor: { id: 'tangyin_blacksmith', name: '鲁老铁匠', title: '汤阴老锻匠', portraitId: 'arch_master_artisan' },
      greetingText: smithyGreeting,
      allowedActions: actions.slice(0, 4)
    };
  }

  if (locationId === 'clinic') {
    const actions = [
      {
        id: 'clinic_herb_work',
        priority: f.clinicCommissionDone ? 'primary' : 'secondary',
        seal: '药',
        intentTitle: '帮孙郎中炮制分拣草药',
        subNote: `耗气力 14 · ${phaseStepCue} · +95文 · 医工 +3`,
        attrs: 'data-sandbox-act="clinic_herb_work"'
      }
    ];
    if (!f.clinicCommissionDone) {
      actions.unshift({
        id: 'clinic_herb_commission',
        priority: 'primary',
        seal: '委',
        intentTitle: '接办委办：雪坡采掘柴胡寒草济贫',
        subNote: `耗气力 16 · ${phaseStepCue} · 寒坡踏雪采药，留心北道异动`,
        attrs: 'data-sandbox-act="start-herb-gather"'
      });
    }
    const tonicMeta = getTangyinActionMeta('clinic_buy_tonic', { gameState });
    const brewMeta = getTangyinActionMeta('clinic_rest_brew', { gameState });
    actions.push(
      {
        id: 'clinic_buy_tonic',
        seal: '丸',
        costWen: tonicMeta.costWen,
        intentTitle: `配购《${TREASURE_BY_ID.huimin_tonic_pill?.name || '惠民局活血金疮散'}》`,
        subNote: `${tonicMeta.costLabel} · 存入锦囊，战前服用立复气力振军心`,
        attrs: 'data-sandbox-act="clinic_buy_tonic"'
      },
      {
        id: 'clinic_rest_brew',
        costWen: brewMeta.costWen,
        intentTitle: '饮温补活血汤药调养筋骨',
        subNote: `${brewMeta.costLabel} · ${phaseStepCue} · 气力 +50 · 医工 +1`,
        attrs: 'data-sandbox-act="clinic_rest_brew"'
      }
    );
    const clinicGreeting = f.clinicCommissionDone
      ? (phase === 'dusk'
        ? '「暮色霜寒，药炉尚温。鹏举采回的柴胡救了不少河北流民，要抓金疮丸还是饮帖活血汤药？」'
        : '「鹏举采回的柴胡救了不少受寒的河北流民！往后习武跌打随时来抓金疮丸，帮铺里炮药还能长些医工见识。」')
      : '「北边流民南下，风寒伤药紧缺。小哥若愿上雪坡帮老夫采些柴胡寒草，或留堂炮制分拣药材，诊金工钱绝不亏待！」';
    return {
      locationId,
      accessLevel: 'tangyin_clinic_apothecary',
      seal: '医',
      title: '杏林药铺 · 孙氏药堂',
      badgeText: f.clinicCommissionDone ? '寒草入库 · 药香满堂' : '冬疫待药 · 招工炮药',
      backdropSrc: './assets/prologue/bg_tangyin_clinic.jpg',
      atmosphereMode: 'night_candle',
      gradeClass: 'grade-cottage-dawn',
      hostActor: { id: 'tangyin_apothecary', name: '孙郎中', title: '汤阴老药师', portraitId: 'arch_medical_saint' },
      greetingText: clinicGreeting,
      allowedActions: actions.slice(0, 4)
    };
  }

  if (locationId === 'tavern') {
    const niuRel = touchTangyinAcquaintance(gameState, 'niu_gao');
    const niuDrinkMeta = getTangyinActionMeta('share_drink_with_char', { gameState, targetId: 'niu_gao' });
    const niuFavorUnlocked = Boolean(
      (niuRel?.relationTier || 0) >= 2 ||
      (prologueState.unlockedComradeFavors || []).includes('niu_gao')
    );
    const tavernGreeting = phase === 'night'
      ? '「鹏举哥哥！镇上铺子都落锁了，就咱村口老酒肆灯还亮着！快坐下温壶浊酒，听过路镖客聊聊北边金骑的动静！」'
      : phase === 'dawn'
        ? '「鹏举起得真早！柴场刚卸了一车冻榆木，咱哥俩搭手劈柴挣些铜钱，午后再温壶热酒！」'
        : '「鹏举哥哥！这村口老酒肆天黑也不熄灯！白天搭手劈柴担酒挣铜钱，晚间咱哥俩还能听过路镖客唠叨河朔金骑的动静！」';
    return {
      locationId,
      accessLevel: 'tangyin_old_tavern',
      seal: '酒',
      title: '村口老酒肆 · 柴场酒旗',
      badgeText: `发小牛皋 · ${niuRel?.tierLabel || '初识'} · 昼夜亮灯`,
      backdropSrc: './assets/prologue/bg_tangyin_tavern.jpg',
      atmosphereMode: phase === 'night' || phase === 'dusk' ? 'night_candle' : 'day_warm',
      gradeClass: phase === 'night' ? 'grade-tattoo-night' : (phase === 'dusk' ? 'grade-dusk-wall' : 'grade-cottage-dawn'),
      hostActor: chars.niu_gao || { id: 'niu_gao', name: '牛皋', title: '汤阴结义发小' },
      customHostImg: './assets/prologue/portrait_niu_gao_youth.jpg',
      greetingText: tavernGreeting,
      allowedActions: [
        {
          id: 'village_split_firewood',
          priority: 'primary',
          seal: '力',
          costWen: 0,
          intentTitle: '搭手劈柴担酒切磋角力',
          subNote: `耗气力 16 · ${phaseStepCue} · +80文 · 武艺 +2 · 增进牛皋情谊`,
          attrs: 'data-sandbox-act="village_split_firewood"'
        },
        {
          id: 'tavern_listen_rumors',
          seal: '闻',
          costWen: 0,
          intentTitle: '温酒细听过客河朔军情风声',
          subNote: `耗气力 10 · ${phaseStepCue} · 谍略 +2 · 兵略 +1`,
          attrs: 'data-sandbox-act="tavern_listen_rumors"'
        },
        {
          id: 'drink_niu_gao',
          costWen: niuDrinkMeta.costWen,
          intentTitle: '提酒与牛皋灯下痛饮叙旧',
          subNote: `${niuDrinkMeta.costLabel} · ${phaseStepCue} · 发小情谊：${niuRel?.tierLabel || '初识'}（${niuFavorUnlocked ? '已解锁牛皋实战援护' : '升至「相熟」解锁实战援护'}）`,
          attrs: 'data-sandbox-act="share_drink_with_char" data-target="niu_gao"'
        },
        {
          id: 'gift_niu_gao',
          costWen: 0,
          intentTitle: '自随身锦囊挑礼赠牛皋',
          subNote: '好酒兵刃最投皋弟脾胃',
          attrs: 'data-sandbox-act="open-tangyin-gift" data-cid="niu_gao"'
        }
      ]
    };
  }

  if (locationId === 'market') {
    const actions = [
      {
        id: 'market_clerk_work',
        priority: f.marketResolved ? 'primary' : 'secondary',
        seal: '钱',
        intentTitle: '帮汤阴米行盘账押脚',
        subNote: `耗气力 16 · ${phaseStepCue} · +110文 · 商算 +2 · 辩才 +1`,
        attrs: 'data-sandbox-act="market_clerk_work"'
      },
      {
        id: 'toggle_tangyin_shelf',
        priority: 'secondary',
        seal: '购',
        intentTitle: '选购乡市茶酒伤药兵刃',
        subNote: '置办龙团茶、陈酿赠师友，购金疮丸与精钢刃防身',
        attrs: 'data-sandbox-act="toggle-tangyin-shelf"'
      }
    ];
    if (!f.marketResolved) {
      actions.unshift({
        id: 'start_market_incident',
        priority: 'primary',
        seal: '义',
        intentTitle: '仗义平定欺行县衙恶差',
        subNote: '以枪法或辩才折服恶吏，获街坊悬赏谢礼 +180文',
        attrs: 'data-sandbox-act="start-market-incident"'
      });
    }
    const marketGreeting = f.marketResolved
      ? (phase === 'dusk'
        ? '「暮市快收摊了，鹏举小哥来得正好！要盘完今日最后一笔粮账，还是挑些茶酒伤药带走？」'
        : '「多亏鹏举小哥替街坊镇住那恶差！铺里天天有盘账押脚的活计，柜上龙团茶、陈酒与伤药齐全，尽管挑选！」')
      : '「唉，县衙恶差借催办军需强压斗秤！小哥若想攒盘缠，可先在铺里帮工盘账，等枪法练成了替街坊出口恶气！」';
    return {
      locationId,
      accessLevel: 'tangyin_market_street',
      seal: '市',
      title: '汤阴米行 · 粮肆百货',
      badgeText: f.marketResolved ? '公平茶市 · 货殖兴旺' : '恶差横行 · 米行招工',
      backdropSrc: './assets/scenes/scene_washe_teahouse.webp',
      atmosphereMode: phase === 'dusk' ? 'dusk_embers' : 'day_warm',
      gradeClass: phase === 'dusk' ? 'grade-dusk-wall' : 'grade-market-noon',
      hostActor: { id: 'tangyin_merchant', name: '粮行张掌柜', title: '汤阴老牙人', portraitId: 'arch_merchant_tycoon' },
      greetingText: marketGreeting,
      allowedActions: actions.slice(0, 4)
    };
  }

  if (locationId === 'city_gate') {
    const liangRel = touchTangyinAcquaintance(gameState, 'liang_xing');
    const liangDrinkMeta = getTangyinActionMeta('share_drink_with_char', { gameState, targetId: 'liang_xing' });
    const actions = [];
    if (readiness.ready && !f.edictRead) {
      actions.push({
        id: 'sandbox_read_edict',
        priority: 'primary',
        seal: '榜',
        costWen: 0,
        intentTitle: '揭阅《大宋募敢战士榜》立誓从军',
        subNote: '立志契印已齐，揭榜回茅舍禀明慈母出征',
        attrs: 'data-sandbox-act="sandbox-read-edict"'
      });
    }
    actions.push(
      {
        id: 'academy_study_classics',
        priority: 'secondary',
        seal: '学',
        costWen: 0,
        intentTitle: '于永和私塾研读《左氏春秋》与兵策',
        subNote: `耗气力 14 · ${phaseStepCue} · 辩才 +3 · 政事 +2`,
        attrs: 'data-sandbox-act="academy_study_classics"'
      },
      {
        id: 'city_gate_patrol_work',
        seal: '戍',
        costWen: 0,
        intentTitle: '赴北道戍楼协修拒马巡哨',
        subNote: `耗气力 16 · ${phaseStepCue} · +100文 · 兵略 +2 · 谍略 +2`,
        attrs: 'data-sandbox-act="city_gate_patrol_work"'
      },
      {
        id: 'drink_liang_xing',
        costWen: liangDrinkMeta.costWen,
        intentTitle: '与太行义士梁兴温酒论河朔军势',
        subNote: `${liangDrinkMeta.costLabel} · ${phaseStepCue} · 故交情谊：${liangRel?.tierLabel || '初识'}（结下太行忠义人脉）`,
        attrs: 'data-sandbox-act="share_drink_with_char" data-target="liang_xing"'
      }
    );
    return {
      locationId,
      accessLevel: 'tangyin_academy_gate',
      seal: readiness.ready ? '榜' : '学',
      title: '永和私塾 · 北道戍楼',
      badgeText: readiness.ready ? '风雪募兵皇榜已贴' : `太行义士梁兴 · ${liangRel?.tierLabel || '初识'}`,
      backdropSrc: './assets/prologue/bg_tangyin_academy_gate.jpg',
      atmosphereMode: phase === 'dusk' ? 'dusk_embers' : 'snow_frost',
      gradeClass: phase === 'dusk' ? 'grade-dusk-wall' : (phase === 'day' ? 'grade-market-noon' : 'grade-frost-morning'),
      hostActor: chars.liang_xing || { id: 'liang_xing', name: '梁兴', title: '太行忠义豪杰' },
      greetingText: readiness.ready
        ? '「鹏举兄弟！你历经寒暑磨砺，师门绝技、乡里实事、同袍情谊与远行资装皆已齐备——东京留守司刚快马贴出《募敢战士榜》，正是男儿提枪报国之时！」'
        : buildLiangXingCounselLine(readiness),
      allowedActions: actions.slice(0, 4)
    };
  }

  // cottage
  const actions = [];
  if (readiness.ready && f.edictRead) {
    actions.push({
      id: 'sandbox_start_tattoo',
      priority: 'primary',
      seal: '忠',
      intentTitle: '跪禀慈母 · 尽忠报国刺字出征',
      subNote: '豆灯映背四字入骨，携汤阴多日积累踏上千里江山',
      attrs: 'data-sandbox-act="sandbox-start-tattoo"'
    });
  }
  actions.push(
    {
      id: 'cottage_rest_recover',
      priority: ((gameState?.stamina ?? 100) <= 35 || phase === 'night') ? 'primary' : 'secondary',
      seal: '歇',
      intentTitle: '饮热姜汤安歇至次日晨曦',
      subNote: `气力 ${gameState?.stamina ?? 100}/100 · 回满气力并迎次日河朔晨闻`,
      attrs: 'data-sandbox-act="cottage_rest_recover"'
    },
    {
      id: 'cottage_night_study',
      intentTitle: '豆灯下温读《左氏春秋》',
      subNote: `耗气力 14 · ${phaseStepCue} · 辩才 +2 · 政事 +2`,
      attrs: 'data-sandbox-act="cottage_night_study"'
    }
  );
  const cottageGreeting = readiness.ready && f.edictRead
    ? '「戍楼贴了募兵皇榜，娘看你眼神便知你心意已决。过来灯下跪好，娘有四个字要替你刻在脊梁上。」'
    : phase === 'night'
      ? '「外头霜雪寒重，镇上铺子入夜都打烊了。做工练枪乏了便喝碗热姜汤睡一宿，明日天明再慢慢筹谋。」'
      : phase === 'dusk'
        ? (f.motherRepliedSalt
          ? '「灶上用你提回的姜枣熬了浓姜汤，快坐下趁热喝一碗，早些歇息莫着凉。」'
          : '「残阳西斜，镇上铺子快要卸板打烊了。若无要紧事，早些回来喝碗热姜汤安歇罢。」')
        : phase === 'day'
          ? (f.motherRepliedSalt
            ? '「午间风紧，你提回来的粗盐老姜娘都收妥了。在镇上办事练枪莫要逞强，乏了便回家歇歇脚。」'
            : '「午间日头稍暖，外头北风却紧。你练枪做工莫要逞强，乏了便回家喝口热茶歇歇脚。」')
          : (f.motherRepliedSalt
            ? '「晨霜刚落，灶上用你换回的粗盐老姜煨着热粥。今日打算先往周老先生草堂练桩，还是去镇上坊铺走走？」'
            : '「晨霜刚落，灶上还温着糙米粥。今日打算先往周老先生草堂练桩，还是去镇上米行、炉坊帮工攒些盘缠？」');
  return {
    locationId: 'cottage',
    accessLevel: 'yue_family_cottage',
    seal: '家',
    title: '岳家茅舍 · 慈母寒灯',
    badgeText: readiness.ready && f.edictRead ? '豆灯未熄 · 辞母出征' : `气力 ${gameState?.stamina ?? 100}/100 · 已历 ${readiness.daysElapsed} 日`,
    backdropSrc: './assets/prologue/bg_yue_cottage_dawn.jpg',
    atmosphereMode: 'night_candle',
    gradeClass: phase === 'night' ? 'grade-tattoo-night' : 'grade-cottage-dawn',
    hostActor: { id: 'yao_shi', name: '母亲姚氏', title: '寒门慈母' },
    customHostImg: './assets/portraits/heroes/hero_song_wusao.webp',
    greetingText: cottageGreeting,
    allowedActions: actions.slice(0, 4)
  };
}

export function runTangyinSandboxAction(prologueState, gameState, actionId, payload = {}) {
  const f = prologueState.flags || (prologueState.flags = {});
  const chars = gameState?.roster?.characters || {};
  const player = chars[gameState?.playerId || 'yue_fei'];
  const pouch = ensurePouchState(gameState);

  const requireStamina = (cost) => {
    const cur = Number(gameState.stamina) || 0;
    if (cur < cost) {
      return { ok: false, reason: '气力已乏，请先回岳家茅舍饮热姜汤安歇，或往杏林药铺煎药调理。' };
    }
    gameState.stamina = Math.max(0, cur - cost);
    return null;
  };

  if (actionId === 'market_clerk_work') {
    const blocked = requireStamina(16);
    if (blocked) return blocked;
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bCom = player.skills.commerce || 44;
    const bRhet = player.skills.rhetoric || 52;
    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.11);
    player.skills.commerce = Math.min(120, bCom + 2);
    player.skills.rhetoric = Math.min(120, bRhet + 1);
    prologueState.villageRenown = (prologueState.villageRenown || 0) + 5;
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '米行工钱', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '商算修为', before: `${bCom}`, after: `${player.skills.commerce}`, tone: 'jade' },
      { label: '纵横辩才', before: `${bRhet}`, after: `${player.skills.rhetoric}`, tone: 'jade' }
    ];
    setCenterHarvestScroll(prologueState, '汤阴米行盘账 · 收获入囊', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'smithy_forge_work') {
    const blocked = requireStamina(16);
    if (blocked) return blocked;
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bMart = player.skills.martial || 68;
    const bCraft = player.skills.craftMed || 42;
    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.09);
    player.skills.martial = Math.min(120, bMart + 2);
    player.skills.craftMed = Math.min(120, bCraft + 2);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '打铁工钱', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '臂力武艺', before: `${bMart}`, after: `${player.skills.martial}`, tone: 'cinnabar' },
      { label: '医工匠艺', before: `${bCraft}`, after: `${player.skills.craftMed}`, tone: 'jade' }
    ];
    setCenterHarvestScroll(prologueState, '打铁兵器作锻工 · 收获入囊', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'smithy_charcoal_commission') {
    return resolveTangyinCommissionChoice(prologueState, gameState, 'smithy_charcoal_commission', payload.choiceId || 'rush_forge');
  }

  if (actionId === 'smithy_forge_blade') {
    const forgeMeta = getTangyinActionMeta('smithy_forge_blade', { gameState });
    const purse = Number(gameState.ledger.personalPurse) || 0;
    if (purse < forgeMeta.costGuan) return { ok: false, reason: `随身铜钱不足 ${forgeMeta.costWen} 文，请先打铁或盘账攒足工料费。` };
    const bPurse = purse;
    gameState.ledger.personalPurse = roundSongGuan(purse - forgeMeta.costGuan);
    const def = TREASURE_BY_ID.heshuo_steel_blade;
    const prevWeaponDef = gameState.pouch?.equipped?.weapon ? TREASURE_BY_ID[gameState.pouch.equipped.weapon] : null;
    addTreasureToPouch(gameState, 'heshuo_steel_blade', { qty: 1, source: '汤阴打铁兵器作精锻', markUnseen: true });
    if (!gameState.pouch?.equipped?.weapon) {
      equipTreasure(gameState, 'heshuo_steel_blade');
    }
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '炉火精锻', before: prevWeaponDef?.name || '未佩兵刃', after: def?.name || '河朔百炼横刀', artSrc: def?.artSrc, tone: 'gold' },
      { label: '随身盘缠', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'amber' }
    ];
    setCenterHarvestScroll(prologueState, `鲁老铁匠开炉精锻 · ${def?.name || '河朔百炼横刀'}入囊`, transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'clinic_herb_work') {
    const blocked = requireStamina(14);
    if (blocked) return blocked;
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bMed = player.skills.craftMed || 42;
    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.095);
    player.skills.craftMed = Math.min(120, bMed + 3);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '药铺工钱', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '岐黄医工', before: `${bMed}`, after: `${player.skills.craftMed}`, tone: 'jade' }
    ];
    setCenterHarvestScroll(prologueState, '杏林药铺炮药 · 收获入囊', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'clinic_herb_commission') {
    return resolveTangyinCommissionChoice(prologueState, gameState, 'clinic_herb_commission', payload.choiceId || 'gather_extra_herbs');
  }

  if (actionId === 'clinic_buy_tonic') {
    const res = buyTangyinMarketGoods(prologueState, gameState, 'huimin_tonic_pill');
    return res;
  }

  if (actionId === 'clinic_rest_brew') {
    const brewMeta = getTangyinActionMeta('clinic_rest_brew', { gameState });
    const purse = Number(gameState.ledger.personalPurse) || 0;
    if (purse < brewMeta.costGuan) return { ok: false, reason: `随身不足 ${brewMeta.costWen} 文汤药钱。` };
    const bStam = Number(gameState.stamina) || 0;
    const bMed = player.skills.craftMed || 42;
    gameState.ledger.personalPurse = roundSongGuan(purse - brewMeta.costGuan);
    gameState.stamina = Math.min(100, bStam + 50);
    player.skills.craftMed = Math.min(120, bMed + 1);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '气力恢复', before: `${bStam}`, after: `${gameState.stamina}`, tone: 'jade' },
      { label: '识药医工', before: `${bMed}`, after: `${player.skills.craftMed}`, tone: 'gold' }
    ];
    setCenterHarvestScroll(prologueState, '饮温补汤药 · 筋骨舒泰', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'tavern_listen_rumors') {
    const blocked = requireStamina(10);
    if (blocked) return blocked;
    const bEsp = player.skills.espionage || 46;
    const bStrat = player.skills.strategy || 56;
    player.skills.espionage = Math.min(120, bEsp + 2);
    player.skills.strategy = Math.min(120, bStrat + 1);
    f.tavernRumorCount = (Number(f.tavernRumorCount) || 0) + 1;
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '斥候谍略', before: `${bEsp}`, after: `${player.skills.espionage}`, tone: 'jade' },
      { label: '河朔兵略', before: `${bStrat}`, after: `${player.skills.strategy}`, tone: 'cinnabar' }
    ];
    setCenterHarvestScroll(prologueState, '老酒肆听河朔军情 · 洞悉局势', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'academy_study_classics') {
    const blocked = requireStamina(14);
    if (blocked) return blocked;
    const bRhet = player.skills.rhetoric || 52;
    const bGov = player.skills.governance || 46;
    player.skills.rhetoric = Math.min(120, bRhet + 3);
    player.skills.governance = Math.min(120, bGov + 2);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '春秋辩才', before: `${bRhet}`, after: `${player.skills.rhetoric}`, tone: 'jade' },
      { label: '治政胸襟', before: `${bGov}`, after: `${player.skills.governance}`, tone: 'gold' }
    ];
    setCenterHarvestScroll(prologueState, '永和私塾研读《春秋》 · 文韬精进', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'city_gate_patrol_work') {
    const blocked = requireStamina(16);
    if (blocked) return blocked;
    touchTangyinAcquaintance(gameState, 'liang_xing');
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bStrat = player.skills.strategy || 56;
    const bEsp = player.skills.espionage || 46;
    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.1);
    player.skills.strategy = Math.min(120, bStrat + 2);
    player.skills.espionage = Math.min(120, bEsp + 2);
    advanceCharacterRelation(gameState, 'liang_xing', 8, { reason: '北道戍楼协修拒马', allowGoldenUnlock: false });
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '戍门津贴', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '行军兵略', before: `${bStrat}`, after: `${player.skills.strategy}`, tone: 'cinnabar' },
      { label: '斥候谍略', before: `${bEsp}`, after: `${player.skills.espionage}`, tone: 'jade' }
    ];
    setCenterHarvestScroll(prologueState, '北道戍楼协防巡哨 · 收获入囊', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'village_split_firewood') {
    const blocked = requireStamina(16);
    if (blocked) return blocked;
    touchTangyinAcquaintance(gameState, 'niu_gao');
    const bPurse = Number(gameState.ledger.personalPurse) || 0;
    const bMart = player.skills.martial || 68;
    gameState.ledger.personalPurse = roundSongGuan(bPurse + 0.08);
    player.skills.martial = Math.min(120, bMart + 2);
    const relRes = advanceCharacterRelation(gameState, 'niu_gao', 12, { reason: '酒肆柴场劈柴角力', allowGoldenUnlock: false });
    if (relRes.newTier >= 2) {
      prologueState.unlockedComradeFavors = prologueState.unlockedComradeFavors || [];
      if (!prologueState.unlockedComradeFavors.includes('niu_gao')) {
        prologueState.unlockedComradeFavors.push('niu_gao');
      }
    }
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '劈柴分钱', before: formatSongCurrency(bPurse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'gold' },
      { label: '武艺筋骨', before: `${bMart}`, after: `${player.skills.martial}`, tone: 'cinnabar' },
      buildRelationTransition('牛皋情谊', relRes, 'niu_gao')
    ];
    setCenterHarvestScroll(prologueState, '村口酒肆劈柴角力 · 收获入囊', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'yard_disciple_drill') {
    const blocked = requireStamina(16);
    if (blocked) return blocked;
    touchTangyinAcquaintance(gameState, 'wang_gui');
    const bMart = player.skills.martial || 68;
    player.skills.martial = Math.min(120, bMart + 3);
    const relRes = advanceCharacterRelation(gameState, 'wang_gui', 14, { reason: '外院对练桩步', allowGoldenUnlock: false });
    if (relRes.newTier >= 2) {
      prologueState.unlockedComradeFavors = prologueState.unlockedComradeFavors || [];
      if (!prologueState.unlockedComradeFavors.includes('wang_gui')) {
        prologueState.unlockedComradeFavors.push('wang_gui');
      }
    }
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '枪桩武艺', before: `${bMart}`, after: `${player.skills.martial}`, tone: 'cinnabar' },
      buildRelationTransition('王贵情谊', relRes, 'wang_gui')
    ];
    setCenterHarvestScroll(prologueState, '草堂外院喂招 · 桩功精进', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'cottage_night_study') {
    const blocked = requireStamina(14);
    if (blocked) return blocked;
    const bRhet = player.skills.rhetoric || 52;
    const bGov = player.skills.governance || 46;
    player.skills.rhetoric = Math.min(120, bRhet + 2);
    player.skills.governance = Math.min(120, bGov + 2);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      { label: '春秋辩才', before: `${bRhet}`, after: `${player.skills.rhetoric}`, tone: 'jade' },
      { label: '治政胸襟', before: `${bGov}`, after: `${player.skills.governance}`, tone: 'gold' }
    ];
    setCenterHarvestScroll(prologueState, '寒灯温读《春秋》 · 文韬精进', transitions);
    return { ok: true, actionId, transitions };
  }

  if (actionId === 'cottage_rest_recover') {
    const bStam = Number(gameState.stamina) || 0;
    const bDay = Number(gameState?.world?.day) || 1;
    gameState.stamina = 100;
    sleepToNextDawn(prologueState, gameState);
    const nextDay = Number(gameState?.world?.day) || bDay + 1;
    const morningChronicle = getTangyinMorningChronicle(nextDay, prologueState, gameState);
    prologueState.latestMorningChronicle = morningChronicle;
    const transitions = [
      { label: '充沛气力', before: `${bStam}`, after: '100', tone: 'jade' },
      { label: '寒暑历练', before: `第 ${bDay} 日`, after: `第 ${nextDay} 日晨曦`, tone: 'gold' }
    ];
    setCenterHarvestScroll(prologueState, morningChronicle.headline, transitions, morningChronicle.body);
    return { ok: true, actionId, transitions, morningChronicle };
  }

  if (actionId === 'share_drink_with_char') {
    const targetId = payload.targetId || 'wang_gui';
    touchTangyinAcquaintance(gameState, targetId);
    const target = chars[targetId];
    const drinkMeta = getTangyinActionMeta('share_drink_with_char', { gameState, targetId });
    const preferItemId = drinkMeta.preferItemId;
    const pouchEntry = pouch?.items?.find((x) => x.itemId === preferItemId && x.qty > 0);
    let delta = 16;
    let costNote = null;
    if (pouchEntry) {
      pouchEntry.qty -= 1;
      if (pouchEntry.qty <= 0) {
        pouch.items = pouch.items.filter((x) => x !== pouchEntry);
      }
      delta = 26;
      costNote = { label: '奉出雅物', before: TREASURE_BY_ID[preferItemId]?.name || '茶酒', after: '尽欢而散', tone: 'gold' };
    } else {
      const purse = Number(gameState?.ledger?.personalPurse) || 0;
      if (purse < drinkMeta.costGuan) {
        return { ok: false, reason: `锦囊无茶酒且随身不足 ${drinkMeta.costWen} 文，请先去米行、铁匠作或药铺做工赚取铜钱。` };
      }
      gameState.ledger.personalPurse = roundSongGuan(purse - drinkMeta.costGuan);
      costNote = { label: '茶酒花费', before: formatSongCurrency(purse), after: formatSongCurrency(gameState.ledger.personalPurse), tone: 'amber' };
    }

    const relRes = advanceCharacterRelation(gameState, targetId, delta, {
      reason: targetId === 'zhou_tong' ? '草堂奉茶请益' : '乡里把酒言欢',
      allowGoldenUnlock: true
    });
    const afterRel = ensureCharacterRelationState(target);
    advanceTangyinClock(prologueState, gameState, 1);
    const transitions = [
      buildRelationTransition(`${target?.name || '故交'}亲密`, relRes, targetId),
      costNote
    ].filter(Boolean);

    if (targetId === 'zhou_tong') {
      const bStrat = player.skills.strategy || 56;
      player.skills.strategy = Math.min(120, bStrat + 1);
      transitions.push({ label: '兵略点拨', before: `${bStrat}`, after: `${player.skills.strategy}`, tone: 'gold' });
    } else if (afterRel.relationTier >= 2) {
      prologueState.unlockedComradeFavors = prologueState.unlockedComradeFavors || [];
      if (!prologueState.unlockedComradeFavors.includes(targetId)) {
        prologueState.unlockedComradeFavors.push(targetId);
        transitions.push({ label: '同袍默契', before: '泛交', after: `${target?.name}援护就绪`, tone: 'cinnabar' });
      }
    }
    setCenterHarvestScroll(prologueState, `与${target?.name || '师友'}叙谊深交`, transitions);
    return { ok: true, actionId, targetId, relationTier: afterRel.relationTier, transitions };
  }

  if (actionId === 'summon_zhoutong_master') {
    const wangRel = touchTangyinAcquaintance(gameState, 'wang_gui');
    const martial = Number(player?.skills?.martial) || 68;
    if ((wangRel?.relationTier || 0) < 2 || martial < 74) {
      return { ok: false, reason: '尚须与王贵师兄处熟并多练几趟外院桩功，师兄方可替你入堂通禀。' };
    }
    f.zhouTongSummoned = true;
    touchTangyinAcquaintance(gameState, 'zhou_tong');
    return { ok: true, actionId, accessLevel: 'yard_inner_master' };
  }

  if (actionId === 'entrust_white_wax_spear') {
    return completeSpearEntrustment(prologueState, gameState, 'accept_solemn', { advanceToDusk: false });
  }

  return { ok: false, reason: `未知汤阴沙盒动作: ${actionId}` };
}
