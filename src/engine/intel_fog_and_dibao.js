/**
 * SPEC-101: 《朝廷邸报》滞后视野、真实情报迷雾与宏观季节潮汐引擎
 */

const ALLIED_GROUPS = Object.freeze({
  song_yue: new Set(['song_yue', 'song_han', 'song_court', 'loyalist_band']),
  song_han: new Set(['song_han', 'song_yue', 'song_court', 'loyalist_band']),
  song_court: new Set(['song_court', 'song_yue', 'song_han', 'loyalist_band']),
  jin_yanjing: new Set(['jin_yanjing', 'wei_qi']),
  wei_qi: new Set(['wei_qi', 'jin_yanjing']),
  loyalist_band: new Set(['loyalist_band', 'song_yue', 'song_han', 'song_court'])
});

export function isFriendlyFaction(playerFaction, nodeFaction) {
  if (playerFaction === nodeFaction) return true;
  const allies = ALLIED_GROUPS[playerFaction];
  return Boolean(allies && allies.has(nodeFaction));
}

function describeQualitativeGarrison(node, tier) {
  if (node.nodeType === 'capital') {
    return tier === 1 ? '京师重兵云集（白身莫知确数）' : '禁卫重兵镇守（非本司莫窥）';
  }
  if (node.troops >= 20000) return '大军云集，旌旗连营';
  if (node.troops >= 10000) return '重镇屯兵逾万（实数未详）';
  return '州县守御兵马（实数未详）';
}

export function createIntelState(worldState, playerFaction = 'song_yue') {
  const lastDibaoSnapshot = {};
  for (const [nid, node] of Object.entries(worldState.nodes)) {
    lastDibaoSnapshot[nid] = {
      faction: node.faction,
      prosperity: node.prosperity,
      approxStrength: node.troops >= 20000 ? '重兵云集' : node.troops >= 10000 ? '屯兵万余' : '守卒数千',
      reportedDate: `${worldState.year}-${String(worldState.month).padStart(2, '0')}-01`
    };
  }
  return {
    playerFaction,
    revealedByNode: {},
    dibaoArchive: [],
    lastDibaoSnapshot
  };
}

/**
 * 读取某据点视野：
 * - 敌境/未照亮节点笼罩战云迷雾，严禁泄漏 exactTroops 与 secretPlots
 * - 友方辖区按个体入世阶位（careerTier）严格分级：1阶在野白身仅闻风声，2阶小校仅知驻地本营，3阶统制以上始阅枢密军马文书
 */
export function getNodeIntelView(worldState, intelState, nodeId, context = {}) {
  const node = worldState.nodes[nodeId];
  if (!node) throw new Error(`未知聚落节点: ${nodeId}`);

  const friendly = isFriendlyFaction(intelState.playerFaction, node.faction);
  const revealed = intelState.revealedByNode[nodeId];
  const effectiveTier = Number(context?.careerTier ?? intelState?.careerTier ?? 3);
  const playerNodeId = context?.playerNodeId ?? worldState?.playerLocation?.nodeId ?? null;
  const isAtThisNode = Boolean(playerNodeId && playerNodeId === nodeId);

  if (revealed && revealed.remainingDays > 0) {
    return {
      nodeId,
      name: node.name,
      visibility: 'revealed',
      faction: node.faction,
      prosperity: node.prosperity,
      exactTroops: node.troops,
      governorId: node.governorId,
      secretPlots: [...(node.secretPlots || []), ...(revealed.payload?.secretPlots || [])],
      intelSource: revealed.source,
      intelNote: revealed.payload?.note || '',
      remainingDays: revealed.remainingDays
    };
  }

  if (friendly) {
    const canReadExactGarrison = effectiveTier >= 3 || (effectiveTier === 2 && isAtThisNode);
    const isImperialCourt = nodeId === 'linan' && worldState.scenarioId !== '1126_jingkang';

    let intelSource = '枢密院军马文书';
    if (effectiveTier <= 1) {
      intelSource = isAtThisNode ? '乡里街坊耳闻' : '行商邸报风闻';
    } else if (effectiveTier === 2) {
      intelSource = isAtThisNode ? '本营校场点卯所见' : '沿途驿传风闻';
    } else if (isImperialCourt) {
      intelSource = '行在明面城防（深宫章奏未明）';
    } else if (isAtThisNode) {
      intelSource = '本镇帅司军籍';
    }

    return {
      nodeId,
      name: node.name,
      visibility: 'clear',
      faction: node.faction,
      prosperity: node.prosperity,
      exactTroops: canReadExactGarrison ? node.troops : null,
      approxStrength: canReadExactGarrison ? null : describeQualitativeGarrison(node, effectiveTier),
      governorId: node.governorId,
      secretPlots: isImperialCourt || nodeId === 'linan' ? null : [],
      intelSource
    };
  }

  // 严格脱敏的敌境战云迷雾视图
  const snap = intelState.lastDibaoSnapshot[nodeId] || {};
  return {
    nodeId,
    name: node.name,
    visibility: 'fog',
    faction: snap.faction || node.faction,
    prosperity: snap.prosperity || 'unknown',
    exactTroops: null,
    governorId: null,
    secretPlots: null,
    approxStrength: '战云隔绝，兵力莫辨（待斥候探明）',
    reportedDate: snap.reportedDate || '旧报失考',
    intelSource: '《朝廷邸报》滞后边报'
  };
}

/**
 * 每月刊行滞后 15-30 天的公开《朝廷邸报》
 */
export function publishMonthlyDibao(worldState, intelState) {
  const lagDays = 15 + ((worldState.month * 7 + worldState.day) % 16); // [15, 30]
  const issueNo = intelState.dibaoArchive.length + 1;
  const headlines = [];

  for (const node of Object.values(worldState.nodes)) {
    intelState.lastDibaoSnapshot[node.id] = {
      faction: node.faction,
      prosperity: node.prosperity,
      approxStrength: node.troops >= 20000 ? '重兵云集' : node.troops >= 10000 ? '屯兵万余' : '守卒数千',
      reportedDate: `${worldState.year}-${String(worldState.month).padStart(2, '0')}-${String(worldState.day).padStart(2, '0')}`
    };
    if (node.prosperity === 'scorched') {
      headlines.push(`【边讯】${node.name}兵燹焦土，流民待赈（据报滞后 ${lagDays} 日）`);
    }
  }

  if (worldState.season === 'autumn') {
    headlines.push('【枢密院通告】秋高马肥，女真铁骑疑于河北集结南窥');
  } else if (worldState.season === 'spring') {
    headlines.push('【江防邸报】春汛江涨，沿江水师加紧巡弋黄天荡与鄂渚');
  } else {
    headlines.push(`【朝廷邸报】${worldState.year} 年 ${worldState.month} 月江淮榷场盐茶照旧通市，临安议政未决`);
  }

  const issue = {
    issueNo,
    date: `${worldState.year}-${String(worldState.month).padStart(2, '0')}-${String(worldState.day).padStart(2, '0')}`,
    lagDays,
    headlines: headlines.slice(0, 5)
  };
  intelState.dibaoArchive.unshift(issue);
  return issue;
}

/**
 * 由斥候、歌馆花酒套话、关津盘查或自家酒楼暗桩照亮指定目标
 */
export function revealIntel(intelState, targetNodeId, source, ttlDays = 7, payload = {}) {
  const days = Math.max(1, Number(ttlDays) || 7);
  intelState.revealedByNode[targetNodeId] = {
    targetNodeId,
    source,
    remainingDays: days,
    payload
  };
  return intelState.revealedByNode[targetNodeId];
}

/**
 * 宏观季节潮汐推演（秋高金骑叩关 / 春汛水师控江 / 蝴蝶效应扰动）
 */
export function applySeasonalTide(worldState) {
  const changes = [];
  const p = worldState.frontierPressure;
  if (worldState.season === 'autumn' || worldState.season === 'winter') {
    p.jinSouthPush = Math.min(100, p.jinSouthPush + 6);
    if (worldState.nodes.yingchang) worldState.nodes.yingchang.troops += 800;
    changes.push({ target: 'jinSouthPush', delta: +6, note: '秋高寒霜，金骑牧马南压中原' });
  } else if (worldState.season === 'spring' || worldState.season === 'summer') {
    p.yangtzeDefense = Math.min(100, p.yangtzeDefense + 5);
    p.songNorthMomentum = Math.min(100, p.songNorthMomentum + 4);
    if (worldState.nodes.ezhou) worldState.nodes.ezhou.troops += 600;
    changes.push({ target: 'yangtzeDefense', delta: +5, note: '春汛水涨，大宋水师江防稳固、襄汉蓄势' });
  }
  return {
    season: worldState.season,
    frontierPressure: { ...p },
    pressureChanges: changes
  };
}
