/**
 * SPEC-104: 临安朝堂猜忌动态天平（北伐军威 vs 帝心猜忌 / 秦党权势）与三大支线出口
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createCourtBalanceState(scenarioId = '1134_shaoxing') {
  const is1126 = scenarioId === '1126_jingkang';
  return {
    scenarioId,
    northernMight: is1126 ? 38 : 56,
    imperialSuspicion: is1126 ? 24 : 42,
    qinFactionPower: is1126 ? 20 : 52,
    goldPlaqueCount: 0,
    history: []
  };
}

export function applyCourtShift(courtState, eventType, deltaSpec = {}) {
  courtState.northernMight = clamp(courtState.northernMight + (deltaSpec.might || 0), 0, 100);
  courtState.imperialSuspicion = clamp(courtState.imperialSuspicion + (deltaSpec.suspicion || 0), 0, 100);
  courtState.qinFactionPower = clamp(courtState.qinFactionPower + (deltaSpec.qinPower || 0), 0, 100);
  courtState.goldPlaqueCount = clamp(courtState.goldPlaqueCount + (deltaSpec.goldPlaques || 0), 0, 12);

  courtState.history.push({
    eventType,
    deltaSpec,
    snapshot: {
      northernMight: courtState.northernMight,
      imperialSuspicion: courtState.imperialSuspicion,
      qinFactionPower: courtState.qinFactionPower,
      goldPlaqueCount: courtState.goldPlaqueCount
    }
  });
  return courtState;
}

export function evaluateCourtBranches(courtState, playerState = {}) {
  const cleanseUnlocked =
    courtState.qinFactionPower <= 35 &&
    ((playerState.debateWins || 0) >= 2 || Boolean(playerState.hasCleanseCoalition));

  const burnPlaquesUnlocked =
    courtState.northernMight >= 75 &&
    (courtState.goldPlaqueCount >= 12 || courtState.imperialSuspicion >= 80);

  const retireUnlocked =
    Boolean(playerState.retiredWish) ||
    (courtState.imperialSuspicion >= 70 && courtState.northernMight >= 60);

  return {
    cleanse_court_by_debate: {
      unlocked: cleanseUnlocked,
      title: '文武同心 · 紫宸殿舌战清君侧',
      requirement: '压制秦党权势 ≤ 35，且联结主战清流或赢得朝堂舌战'
    },
    burn_gold_plaques_north: {
      unlocked: burnPlaquesUnlocked,
      title: '朱仙镇焚金牌 · 抗命渡河直捣黄龙',
      requirement: '北伐军威 ≥ 75 且遭遇十二道金牌或帝心猜忌 ≥ 80'
    },
    retire_to_jianghu: {
      unlocked: retireUnlocked,
      title: '急流勇退 · 泛舟西湖江湖',
      requirement: '功成身退或主动归隐江湖'
    }
  };
}
