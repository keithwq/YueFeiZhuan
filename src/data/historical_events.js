/**
 * 《岳飞传：千里江山 × 三国志14》宋金历史事件与多分支选择支数据及判定引擎（SPEC-004）
 * 零外部依赖纯 ESM；纯函数判定、防重复触发、严格校验 IF 分支前置条件
 */

const SONG_FACTIONS = new Set(['song_court', 'song_yue', 'song_han', 'song_wu', 'song_zhang']);

function isCityOwnedBySide(cityState, side) {
  if (!cityState || !side) return false;
  if (side === 'song') return SONG_FACTIONS.has(cityState.faction);
  if (side === 'enemy') {
    return cityState.faction === 'jin_yanjing'
      || cityState.faction === 'jin_shangjing'
      || cityState.faction === 'wei_qi';
  }
  return cityState.faction === side;
}

function countSongCities(state) {
  const cities = state?.cities || {};
  let count = 0;
  for (const c of Object.values(cities)) {
    if (SONG_FACTIONS.has(c?.faction)) count += 1;
  }
  return count;
}

export const HISTORICAL_EVENTS = [
  {
    id: 'evt_huangtiandang',
    title: '黄天荡阻击',
    conditions: {
      minTurn: 1,
      minYear: 1134,
      requiredCityId: 'city_3', // 镇江府
      requiredCitySide: 'song'
    },
    chronicle: '完颜宗弼铁骑渡江南掠北归，韩世忠、梁红玉统八千水师扼守镇江黄天荡，金军十万困守江心。',
    choices: [
      {
        id: 'block_river',
        label: '锁江久困 · 绝其归路',
        effects: {
          cityDeltas: {
            city_3: { defense: 10, garrison: 2000, grain: 3500 }
          },
          playerMerit: 80,
          personalGold: 300,
          chronicleNote: '韩家军楼船连环锁江四十八日，镇江江防固若金汤，水师声威大振。'
        }
      },
      {
        id: 'burn_fleet',
        label: '拍竿火攻 · 破敌浮筏',
        effects: {
          cityDeltas: {
            city_3: { gold: 1800, grain: 2500, garrison: 1200 }
          },
          playerMerit: 110,
          personalGold: 450,
          chronicleNote: '猛火油箭焚毁金军浮筏，缴获战马粮械无数，完颜宗弼狼狈凿渠北遁。'
        }
      }
    ]
  },
  {
    id: 'evt_xianrenguan',
    title: '仙人关大捷',
    conditions: {
      minTurn: 2,
      minYear: 1134,
      requiredCityId: 'city_95', // 兴州
      requiredCitySide: 'song'
    },
    chronicle: '完颜宗弼合西路铁骑再叩蜀门，吴玠、吴璘依托仙人关五槽立体防线与神臂叠阵迎战十万金兵。',
    choices: [
      {
        id: 'hold_fortress',
        label: '依关固守 · 叠阵消耗',
        effects: {
          cityDeltas: {
            city_95: { defense: 12, garrison: 2500 }
          },
          playerMerit: 90,
          personalGold: 260,
          chronicleNote: '神臂强弩轮番攒射，金军折损精锐无功而返，川陕门户稳如磐石。'
        }
      },
      {
        id: 'counter_attack',
        label: '乘胜出关 · 奇袭凤翔',
        effects: {
          cityDeltas: {
            city_95: { grain: 4000, gold: 1200 },
            city_183: { garrisonDelta: -3000 }
          },
          playerMerit: 130,
          personalGold: 400,
          chronicleNote: '吴军夜袭杀入敌营，金军西路主力溃散，凤翔防务动摇。'
        }
      }
    ]
  },
  {
    id: 'evt_shaoxing_north',
    title: '绍兴北伐',
    conditions: {
      minTurn: 3,
      minYear: 1134,
      minSongCities: 90
    },
    chronicle: '中原义军揭竿响应，岳家军旌旗北指，群将请示北伐进军方略。',
    choices: [
      {
        id: 'main_road_kaifeng',
        label: '中路直取 · 兵指汴京',
        effects: {
          cityDeltas: {
            city_48: { garrison: 3000, grain: 5000 }
          },
          playerMerit: 100,
          personalGold: 350,
          chronicleNote: '岳飞传檄中原，背嵬重骑自鄂州北进，直指旧都开封府。'
        }
      },
      {
        id: 'flank_xiangyang',
        label: '襄汉侧击 · 先取洛阳',
        effects: {
          cityDeltas: {
            city_48: { devFarm: 6, gold: 2200, grain: 4000 }
          },
          playerMerit: 85,
          personalGold: 300,
          chronicleNote: '先固襄汉粮道，结连河朔太行忠义，稳扎稳打光复西京。'
        }
      }
    ]
  },
  {
    id: 'evt_twelve_gold_plaques',
    title: '十二道金牌',
    conditions: {
      minTurn: 5,
      minYear: 1134
    },
    chronicle: '前线大捷、直抵朱仙镇之际，朝廷秦桧主和，一日之内连发十二道金字牌急诏班师！',
    choices: [
      {
        id: 'obey_recall',
        label: '奉诏班师 · 留待后图',
        effects: {
          cityDeltas: {
            city_48: { grain: 3000, defense: 5 }
          },
          playerMerit: 40,
          personalGold: 200,
          chronicleNote: '岳飞长叹“十年之功，废于一旦”，洒泪挥师暂回鄂州整军待机。'
        }
      },
      {
        id: 'defy_plaques_huanglong',
        label: '拒金牌 · 直捣黄龙',
        unlockIfBranch: true,
        requirements: {
          minMerit: 300,
          requiredCityId: 'city_122', // 开封府已收复
          requiredCitySide: 'song'
        },
        effects: {
          cityDeltas: {
            city_122: { defense: 15, garrison: 6000, grain: 8000, gold: 4000 }
          },
          playerMerit: 280,
          personalGold: 1200,
          chronicleNote: '【逆天改命】将士山呼愿随元帅渡河！岳飞抗命拒诏，誓师北伐直捣黄龙府！'
        }
      }
    ]
  }
];

/**
 * 校验单条历史事件是否满足触发条件
 */
function matchesEventConditions(state, evt) {
  if (!state || !evt) return false;
  const triggered = Array.isArray(state.triggeredEvents) ? state.triggeredEvents : [];
  if (triggered.includes(evt.id)) return false;

  const cond = evt.conditions || {};
  const cal = state.worldCalendar || {
    turnIndex: state.turnIndex ?? 0,
    year: state.currentYear ?? 1134
  };

  if (typeof cond.minTurn === 'number' && (cal.turnIndex ?? 0) < cond.minTurn) return false;
  if (typeof cond.minYear === 'number' && (cal.year ?? 0) < cond.minYear) return false;
  if (typeof cond.minSongCities === 'number' && countSongCities(state) < cond.minSongCities) return false;
  if (cond.requiredCityId) {
    const cityState = state.cities?.[cond.requiredCityId];
    if (cond.requiredCitySide && !isCityOwnedBySide(cityState, cond.requiredCitySide)) {
      return false;
    }
    if (cond.requiredCityFaction && cityState?.faction !== cond.requiredCityFaction) {
      return false;
    }
  }
  return true;
}

/**
 * 校验选择支前置条件（如“拒金牌 · 直捣黄龙”IF 分支）
 * @returns {{ allowed: boolean, reason: string | null }}
 */
export function checkChoiceRequirements(state, choice) {
  if (!choice) return { allowed: false, reason: '选择支不存在' };
  const req = choice.requirements;
  if (!req) return { allowed: true, reason: null };

  const merit = state?.playerProfile?.merit ?? 0;
  if (typeof req.minMerit === 'number' && merit < req.minMerit) {
    return {
      allowed: false,
      reason: `功勋不足：需要 ${req.minMerit}，当前仅 ${merit}`
    };
  }
  if (typeof req.minSongCities === 'number' && countSongCities(state) < req.minSongCities) {
    return {
      allowed: false,
      reason: `南宋辖城不足：需要至少 ${req.minSongCities} 城`
    };
  }
  if (req.requiredCityId) {
    const cityState = state?.cities?.[req.requiredCityId];
    if (req.requiredCitySide && !isCityOwnedBySide(cityState, req.requiredCitySide)) {
      return {
        allowed: false,
        reason: `关键城池 ${req.requiredCityId} 尚未光复`
      };
    }
    if (req.requiredCityFaction && cityState?.faction !== req.requiredCityFaction) {
      return {
        allowed: false,
        reason: `城池 ${req.requiredCityId} 归属不满足要求`
      };
    }
  }
  return { allowed: true, reason: null };
}

/**
 * 评估当前战略状态下所有可触发且尚未触发的历史事件
 */
export function evaluateHistoricalEvents(state) {
  return HISTORICAL_EVENTS.filter((evt) => matchesEventConditions(state, evt));
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function appendChronicleBounded(chronicle, entry, maxEntries = 200) {
  const list = Array.isArray(chronicle) ? chronicle.slice() : [];
  list.push(entry);
  return list.length > maxEntries ? list.slice(list.length - maxEntries) : list;
}

/**
 * 执行历史事件分支选择（纯函数返回新状态，失败时不污染 eventOutcomes / triggeredEvents）
 * @returns {{ ok: boolean, state: object, event?: object, choice?: object, error?: string }}
 */
export function applyHistoricalEventChoice(state, eventId, choiceId) {
  const evt = HISTORICAL_EVENTS.find((e) => e.id === eventId);
  if (!evt) {
    return { ok: false, state, error: `未知历史事件: ${eventId}` };
  }
  const triggered = Array.isArray(state?.triggeredEvents) ? state.triggeredEvents : [];
  if (triggered.includes(eventId)) {
    return { ok: false, state, error: `历史事件已触发，禁止重复执行: ${eventId}` };
  }
  if (!matchesEventConditions(state, evt)) {
    return { ok: false, state, error: `历史事件尚未满足触发条件: ${eventId}` };
  }
  const choice = (evt.choices || []).find((c) => c.id === choiceId);
  if (!choice) {
    return { ok: false, state, error: `事件 ${eventId} 不存在选择支: ${choiceId}` };
  }
  const reqCheck = checkChoiceRequirements(state, choice);
  if (!reqCheck.allowed) {
    return { ok: false, state, error: `未满足分支条件: ${reqCheck.reason}` };
  }

  const nextCities = { ...state.cities };
  const effects = choice.effects || {};
  if (effects.cityDeltas) {
    for (const [cityId, delta] of Object.entries(effects.cityDeltas)) {
      const prev = nextCities[cityId];
      if (!prev) continue;
      nextCities[cityId] = {
        ...prev,
        faction: delta.setFaction || prev.faction,
        garrison: Math.max(0, prev.garrison + (delta.garrison || 0) + (delta.garrisonDelta || 0)),
        grain: Math.max(0, prev.grain + (delta.grain || 0)),
        gold: Math.max(0, prev.gold + (delta.gold || 0)),
        devFarm: clamp(prev.devFarm + (delta.devFarm || 0), 0, 100),
        devTrade: clamp(prev.devTrade + (delta.devTrade || 0), 0, 100),
        defense: clamp(prev.defense + (delta.defense || 0), 0, 100)
      };
    }
  }

  const prevProfile = state.playerProfile || {};
  const nextPlayerProfile = {
    ...prevProfile,
    merit: Math.max(0, (prevProfile.merit || 0) + (effects.playerMerit || 0)),
    personalGold: Math.max(0, (prevProfile.personalGold || 0) + (effects.personalGold || 0))
  };

  const cal = state.worldCalendar || { turnIndex: state.turnIndex || 0, year: state.currentYear || 1134, month: 3, day: 1 };
  const nextChronicle = appendChronicleBounded(state.chronicle, {
    turnIndex: cal.turnIndex,
    year: cal.year,
    month: cal.month,
    day: cal.day,
    eventId: evt.id,
    choiceId: choice.id,
    text: `【${evt.title} · ${choice.label}】${effects.chronicleNote || evt.chronicle}`
  });

  const nextState = {
    ...state,
    cities: nextCities,
    playerProfile: nextPlayerProfile,
    triggeredEvents: [...triggered, evt.id],
    eventOutcomes: {
      ...(state.eventOutcomes || {}),
      [evt.id]: choice.id
    },
    chronicle: nextChronicle,
    lastError: null
  };

  return { ok: true, state: nextState, event: evt, choice };
}
