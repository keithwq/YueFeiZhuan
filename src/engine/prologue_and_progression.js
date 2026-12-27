/**
 * SPEC-111 / SPEC-131: 相州汤阴 RPG 新手村自主开篇状态机与五阶成长引擎
 * - 开局 <= 3 拍即交还行动权，开放 5 处实景地标自由往来生活
 * - 靖康危机从村口流民、集市借军需盘剥层层渗入，时辰严格按 晨曦 -> 午时 -> 暮色 -> 子夜 演进
 * - 全周期遵循 1 贯 = 1000 文真实账本（300文 = 0.3贯，80文 = 0.08贯）
 */

import { addTreasureToPouch } from './pouch_and_affinity_engine.js';

export const PROLOGUE_ACTS = Object.freeze([
  'title',
  'cottage_dawn',
  'tangyin_hub',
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

export function createPrologueState() {
  return {
    act: 'title',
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
    cabinetUnlocked: false,
    marketDone: false,
    marketChoice: null,
    tattooStep: 'edict',
    tattooRitualIndex: 0,
    villageRenown: 0,
    villageLevel: 1,
    villageUpgrades: [],
    claimedSelfUpgrades: [],
    pendingGrowthScroll: null,
    completed: false,
    flags: {
      receivedCoins: false,
      chattedVillageDay1: false,
      zhouTongCleared: false,
      marketResolved: false,
      marketPath: null,
      deliveredSalt: false,
      talkedRefugees: false,
      spearEntrusted: false,
      edictRead: false,
      edictResolve: null,
      bailiffGrudge: false,
      tattooCompleted: false
    }
  };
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
  return spots.map((sp) => {
    const proj = TANGYIN_VILLAGE_PROJECTS.find((p) => p.spotId === sp.id && doneSet.has(p.id));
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
    d4_dusk: { seal: '家', badge: '暮烟静候', note: '残阳斜照柴扉，先往相州土城门看清官榜再归家禀明' },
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
    d4_dusk: { seal: '市', badge: '街坊奔走', note: '街市百姓纷纷往相州土城门涌去，听说官府刚贴了急榜' },
    d4_night: { seal: '市', badge: '夜市早歇', note: '寒夜风紧，汤阴街市早已落锁熄灯，唯余风卷残叶' }
  }[stageKey];

  const cityGateMeta = {
    d1_dawn: { seal: '城', badge: '晨关盘查', note: '相州土城门霜气凝重，守卒拄枪打盹，榜墙空空尚无新牒' },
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
      name: '相州土城门',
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
 * 玩家在汤阴新手村自主步入实景地标，按多日生活进度返回契合当下心境的场景
 */
export function enterTangyinLocation(prologueState, gameState, locationId) {
  if (!TANGYIN_LOCATIONS.includes(locationId)) {
    throw new Error(`未知汤阴地标: ${locationId}`);
  }
  const f = prologueState.flags || (prologueState.flags = {});
  prologueState.currentLocation = locationId;
  prologueState.activeOutcomes = [];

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
      if (gameState?.world && (gameState.world.phaseIndex || 0) < 2) {
        gameState.world.phaseIndex = 2;
        gameState.world.phase = 'dusk';
      }
      prologueState.activeSceneKey = 'edict_dusk';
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
      unlockedCabinetTabs: []
    };
  }

  if (act === 'cottage_dawn' && !prologueState.moneyReceived) {
    return {
      showTopPlaque: false,
      showPublicTreasury: false,
      showCabinetButton: false,
      showWorldMap: false,
      showStageDock: false,
      unlockedCabinetTabs: []
    };
  }

  const isInPrologue = act !== 'completed';
  const showCabinetButton = Boolean(prologueState?.cabinetUnlocked || !isInPrologue || isDevMode);
  const showWorldMap = !isInPrologue;
  const showStageDock = !isInPrologue;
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
    unlockedCabinetTabs
  };
}

/**
 * 开篇寒晨茅舍：收下慈母三百文青铜钱袋，立即交还行动权步入相州汤阴新手村
 */
export function advanceCottageChoice(prologueState, gameState, choiceId = 'filial_vow') {
  prologueState.cottageDone = true;
  prologueState.moneyReceived = true;
  prologueState.cottageChoice = choiceId;
  prologueState.flags = prologueState.flags || {};
  prologueState.flags.receivedCoins = true;
  prologueState.act = 'tangyin_hub';

  if (gameState?.ledger) {
    gameState.ledger.personalPurse = 0.3; // 真实三百文足陌青铜钱（0.300 贯）
    gameState.ledger.publicTreasury = 0;
  }
  if (gameState?.world) {
    gameState.world.phaseIndex = 0;
    gameState.world.phase = 'dawn';
  }

  const player = gameState?.roster?.characters?.[gameState.playerId];
  const outcomes = [{ label: '铜钱 +300文', tone: 'gold' }];
  if (choiceId === 'provide_vow') {
    if (player?.skills) player.skills.commerce = Math.min(120, (player.skills.commerce || 48) + 2);
    outcomes.push({ label: '商算 +2', tone: 'jade' });
  } else {
    if (player?.skills) player.skills.arts = Math.min(120, (player.skills.arts || 64) + 2);
    outcomes.push({ label: '心志坚定', tone: 'jade' });
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;

  return {
    ok: true,
    nextAct: 'tangyin_hub',
    outcomes,
    narrative: '慈母将三百文青铜钱袋系在我腰间，推开柴扉，相州汤阴的霜晨与乱世风声扑面而来。'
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
  outcomes.push({ label: `乡望 +${renownGain}`, tone: 'gold' });
  prologueState.pendingGrowthScroll = {
    title: pathId === 'spear' ? '集市慑退恶差 · 乡望大振' : '汤阴集市平息 · 收获入卷',
    subtitle: '乡亲纷纷称赞你的担当，所得乡望与修为现可于「乡里营造 · 淬艺」重立官民公秤茶棚或修缮村舍。',
    transitions: [
      pathId === 'spear'
        ? { label: '武艺修为', before: `${Math.max(68, (player?.skills?.martial || 76) - 4)}`, after: `${player?.skills?.martial || 76}`, tone: 'cinnabar' }
        : (pathId === 'reason'
          ? { label: '纵横辩才', before: `${Math.max(52, (player?.skills?.rhetoric || 60) - 4)}`, after: `${player?.skills?.rhetoric || 60}`, tone: 'jade' }
          : { label: '恤民治政', before: `${Math.max(50, (player?.skills?.governance || 54) - 2)}`, after: `${player?.skills?.governance || 54}`, tone: 'jade' }),
      { label: '汤阴乡望', before: `${oldRenown}`, after: `${prologueState.villageRenown}`, tone: 'gold' }
    ]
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
 * 相州土城门阅榜立志：记录真实表态差异并返回汤阴村巷，自然沉入子夜（night）准备归家刺字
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
  if (gameState?.world && options.advanceToNight !== false && f.spearEntrusted) {
    gameState.world.phaseIndex = 3;
    gameState.world.phase = 'night';
  }
  prologueState.lastOutcomes = outcomes;
  prologueState.activeOutcomes = outcomes;
  return { ok: true, resolveId, outcomes };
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
  if (prologueState.claimedSelfUpgrades.includes(upgradeId)) {
    return { ok: false, reason: `「${def.title}」已然修成，无需重复淬炼。` };
  }
  if (!def.unlockCheck(prologueState)) {
    return { ok: false, reason: def.unlockHint || '尚未契机成熟。' };
  }
  const curRenown = prologueState.villageRenown || 0;
  if (curRenown < def.costRenown) {
    return { ok: false, reason: `乡望尚欠（需 ${def.costRenown}，当前 ${curRenown}），多历村中世事与对局即可积攒。` };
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
    return { ok: false, reason: `乡望尚欠（需 ${proj.costRenown}，当前 ${curRenown}），完成对局或助邻即可积攒。` };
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
      gameState.world.day += 1;
    }
  }

  return {
    ok: true,
    suggestedTargetNodeId: 'kaifeng',
    narrative: vLevel >= 2
      ? `晨曦微露，焕然一新的汤阴村口人声暖热，王贵与牛皋带着乡亲凑齐的干粮送行。前路直指南方汴京——东京留守司老帅宗泽正望北长叹。`
      : '晨曦微露，王贵与牛皋带着乡亲凑齐的干粮候在村口。前路直指南方汴京——东京留守司老帅宗泽正望北长叹。'
  };
}

/**
 * 老玩家随时轻巧「略过序章」直入相州汤阴大地图
 */
export function skipPrologueToWorld(prologueState, gameState) {
  if (gameState?.ledger && gameState.ledger.personalPurse <= 0) {
    gameState.ledger.personalPurse = 0.3;
  }
  return completeTattooAndDepart(prologueState, gameState);
}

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
