/**
 * 《岳飞传：千里江山 × 三国志14》主入口与单向状态调度器
 * 已合入 Track A（SPEC-004 大战略/内政/事件/存档）、Track B（SPEC-005 排版/SVG VFX）、Track C（SPEC-006 羁绊/秘技札/雅乐音效）
 */
import {
  FACTIONS,
  CITIES_254,
  BATTLE_SCENARIOS
} from '../data/world_geography.js';
import { computeWorldLogisticsOverview } from '../data/economy_logistics.js';
import {
  createTacticalBattleSession,
  moveTacticalUnit,
  executeTacticalAttack,
  attackFortificationOrGate,
  detonateFireOilTrap,
  executePilipaoIceBombard,
  executeVanguardDuel,
  runTacticalAiAndAdvanceRound
} from '../engine/tactical_battle_16x12.js';
import {
  createInitialStrategyState,
  dispatchStrategyAction,
  resolveCityIdFromSlug
} from '../engine/grand_strategy.js';
import {
  evaluateHistoricalEvents,
  checkChoiceRequirements
} from '../data/historical_events.js';
import {
  saveToLocalStorage,
  loadFromLocalStorage
} from '../engine/save_store.js';
import {
  OFFICER_BONDS,
  SIGNATURE_TACTICS,
  SECRET_SCROLL_CARDS,
  resolveActiveBondsForUnit
} from '../data/officer_bonds_and_tactics.js';
import { SandboxMapController } from './sandbox_map_canvas.js';
import { TacticalBoard16x12Controller } from './tactical_board_16x12.js';
import { TacticalVfxRenderer } from './tactical_vfx_renderer.js';
import { SongAudioSynth } from './song_audio_synth.js';

const SCENARIO_CITY_SLUG = {
  xianrenguan_pass: 'xingzhou',
  huangtiandang_river: 'zhenjiang',
  huanghe_frozen: 'huazhou_bai',
  kaifeng_siege: 'kaifeng'
};

const initialStrategy = createInitialStrategyState({ playerOfficerId: 'hero_yue_fei' });

const appState = {
  currentYear: initialStrategy.currentYear,
  eraLabel: initialStrategy.eraLabel,
  cities: CITIES_254,
  strategy: initialStrategy,
  activeModalContext: null,
  lastToast: ''
};

let toastTimer = null;
function showToast(msg, isError = false) {
  appState.lastToast = msg;
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast-banner show${isError ? ' error' : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

const sandboxCanvas = document.getElementById('sandbox-map-canvas');
const camReadoutEl = document.getElementById('sandbox-cam-readout');
const eraClockEl = document.getElementById('era-clock');
const hudCitiesEl = document.getElementById('hud-cities');
const hudSupplyEl = document.getElementById('hud-supply');
const hudPlayerRankEl = document.getElementById('hud-player-rank');
const btnRestoreBattle = document.getElementById('btn-restore-battle');
const btnToggleAudio = document.getElementById('btn-toggle-audio');
const btnToggleBgm = document.getElementById('btn-toggle-bgm');
const histEvtModal = document.getElementById('historical-event-modal');
const histEvtTitle = document.getElementById('hist-evt-title');
const histEvtChronicle = document.getElementById('hist-evt-chronicle');
const histEvtChoices = document.getElementById('hist-evt-choices');
const vfxLayerEl = document.getElementById('tactical-vfx-layer');

const vfxCtrl = new TacticalVfxRenderer(vfxLayerEl);
const audioSynth = new SongAudioSynth();

let audioUnlockedOnce = false;
function handleFirstGestureUnlock() {
  if (audioUnlockedOnce) return;
  audioUnlockedOnce = true;
  audioSynth.unlock();
  if (audioSynth.isBgmEnabled() && !audioSynth.isMuted()) {
    const mode = appState.activeModalContext?.tacticalSession && !tacticalCtrl.minimizedToWorldMap
      ? 'battle'
      : 'world';
    audioSynth.startAmbientBgm(mode);
  }
}
window.addEventListener('pointerdown', handleFirstGestureUnlock, { passive: true });
window.addEventListener('keydown', handleFirstGestureUnlock, { passive: true });

function getMergedCitiesView() {
  const overrides = appState.strategy?.cities || {};
  return CITIES_254.map((c) => {
    const o = overrides[c.id];
    if (!o) return c;
    return {
      ...c,
      faction: o.faction ?? c.faction,
      garrison: o.garrison ?? c.garrison,
      grain: o.grain ?? c.grain,
      gold: o.gold ?? c.gold
    };
  });
}

function getSelectedCityObj() {
  const selId = sandboxCtrl.selectedCityId || CITIES_254[0]?.id;
  return CITIES_254.find((c) => c.id === selId) || CITIES_254[0];
}

function syncAudioBgmMode() {
  if (!audioSynth.isBgmEnabled() || audioSynth.isMuted()) return;
  const inBattle = Boolean(appState.activeModalContext?.tacticalSession && !tacticalCtrl.minimizedToWorldMap);
  audioSynth.startAmbientBgm(inBattle ? 'battle' : 'world');
}

function updateTopHud() {
  const sess = appState.activeModalContext?.tacticalSession || null;
  const ov = computeWorldLogisticsOverview(getMergedCitiesView(), sess);
  const strat = appState.strategy;
  if (strat) {
    appState.currentYear = strat.currentYear;
    if (!sess) appState.eraLabel = strat.eraLabel;
  }
  if (eraClockEl) {
    const cal = strat?.worldCalendar;
    const calTag = cal ? `${cal.month}月${cal.day}日` : '';
    eraClockEl.textContent = `${appState.eraLabel}${calTag ? ` · ${calTag}` : ''} · 三国志14 2.5D 涂色兵站`;
  }
  if (hudCitiesEl) hudCitiesEl.textContent = `宋 ${ov.songCities} / 金齐 ${ov.enemyCities}（共${ov.totalCities}城）`;
  if (hudSupplyEl) {
    if (sess) {
      hudSupplyEl.textContent = `直通${ov.suppliedUnits} · 袭扰${ov.harassedUnits} · 行粮缓冲${ov.bufferUnits} · 乏粮${ov.exhaustedUnits}`;
    } else {
      hudSupplyEl.textContent = '兵站粮道直通';
    }
  }
  if (hudPlayerRankEl && strat?.playerProfile) {
    hudPlayerRankEl.textContent = `${strat.playerProfile.rankTitle} · 功勋 ${strat.playerProfile.merit}`;
  }
  if (btnRestoreBattle) {
    btnRestoreBattle.classList.toggle('hidden', !tacticalCtrl.minimizedToWorldMap);
  }
  if (btnToggleAudio) {
    btnToggleAudio.textContent = audioSynth.isMuted() ? '音效: 关' : '音效: 开';
  }
  if (btnToggleBgm) {
    btnToggleBgm.textContent = audioSynth.isBgmEnabled() ? '雅乐: 开' : '雅乐: 关';
  }
  sandboxCtrl.setCityStateOverrides(strat?.cities || null);
}

function updateScenarioActiveButton(key) {
  document.querySelectorAll('.scenario-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.scenario === key);
  });
}

function renderCityInspector(city) {
  const nameEl = document.getElementById('insp-name');
  const facEl = document.getElementById('insp-faction');
  const bodyEl = document.getElementById('insp-body');
  const actionsEl = document.getElementById('insp-actions');
  if (!city || !nameEl || !facEl || !bodyEl) return;

  const dyn = appState.strategy?.cities?.[city.id];
  const factionKey = dyn?.faction || city.faction;
  const fac = FACTIONS[factionKey] || FACTIONS.song_court;
  const garrison = dyn?.garrison ?? city.garrison;
  const grain = dyn?.grain ?? city.grain;
  const gold = dyn?.gold ?? city.gold;
  const devFarm = dyn?.devFarm ?? 50;
  const devTrade = dyn?.devTrade ?? 50;
  const defense = dyn?.defense ?? 50;

  nameEl.textContent = city.name;
  facEl.textContent = fac.name;
  facEl.style.background = fac.bg;
  bodyEl.innerHTML = `
    <div>等第：<b>${city.tier >= 3 ? '州府都会' : city.tier === 2 ? '重镇州城' : '军事要塞'}</b> · 守军 <b>${garrison.toLocaleString()}</b></div>
    <div>坐标：(${city.x}, ${city.y}) · 人口 ${city.population.toLocaleString()}</div>
    <div>粮储：<b>${grain.toLocaleString()} 石</b> · 府库 ${gold.toLocaleString()} 贯</div>
    <div>农桑 <b>${devFarm}</b> · 商贸 <b>${devTrade}</b> · 城防 <b>${defense}</b></div>
  `;

  if (actionsEl) {
    actionsEl.innerHTML = `
      <button type="button" class="btn-sm" data-domestic="DEVELOP_FARM">劝农</button>
      <button type="button" class="btn-sm" data-domestic="DEVELOP_TRADE">通商</button>
      <button type="button" class="btn-sm" data-domestic="FORTIFY_DEFENSE">修防</button>
      <button type="button" class="btn-sm" data-domestic="RECRUIT_TROOPS">募兵</button>
    `;
    actionsEl.querySelectorAll('[data-domestic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.domestic;
        const next = dispatchStrategy({ type, payload: { cityId: city.id } });
        if (next.lastError) {
          showToast(next.lastError, true);
        } else {
          const labels = {
            DEVELOP_FARM: '劝课农桑',
            DEVELOP_TRADE: '通商惠工',
            FORTIFY_DEFENSE: '修筑城防',
            RECRUIT_TROOPS: '招募新兵'
          };
          showToast(`【${city.name}】已完成 ${labels[type] || type}`);
        }
      });
    });
  }
}

function showPendingHistoricalEventModal(evt) {
  if (!histEvtModal || !histEvtTitle || !histEvtChronicle || !histEvtChoices || !evt) return;
  histEvtTitle.textContent = evt.title;
  histEvtChronicle.textContent = evt.chronicle;
  histEvtChoices.innerHTML = '';

  for (const ch of evt.choices || []) {
    const req = checkChoiceRequirements(appState.strategy, ch);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `hist-evt-choice-btn${ch.unlockIfBranch ? ' is-if-branch' : ''}`;
    btn.disabled = !req.allowed;
    btn.textContent = req.allowed
      ? `${ch.unlockIfBranch ? '★ ' : ''}${ch.label}`
      : `${ch.label}（未满足：${req.reason}）`;
    btn.addEventListener('click', () => {
      const next = dispatchStrategy({
        type: 'APPLY_HISTORICAL_EVENT_CHOICE',
        payload: { eventId: evt.id, choiceId: ch.id }
      });
      if (next.lastError) {
        showToast(next.lastError, true);
        return;
      }
      histEvtModal.classList.add('hidden');
      audioSynth.play('war_drum_muster', { userGesture: true });
      showToast(`【${evt.title}】已抉择：${ch.label}`);
      checkAndPromptHistoricalEvents();
    });
    histEvtChoices.appendChild(btn);
  }
  histEvtModal.classList.remove('hidden');
}

function checkAndPromptHistoricalEvents() {
  const pending = evaluateHistoricalEvents(appState.strategy);
  if (pending.length > 0) {
    showPendingHistoricalEventModal(pending[0]);
  }
}

function dispatchStrategy(action) {
  const next = dispatchStrategyAction(appState.strategy, action);
  appState.strategy = next;
  if (!next.lastError) {
    updateTopHud();
    renderCityInspector(getSelectedCityObj());
  }
  return next;
}

const sandboxCtrl = new SandboxMapController({
  canvas: sandboxCanvas,
  onSelectCity: (city) => renderCityInspector(city),
  onDiveToBattle: ({ scenarioKey, restoreOnly }) => {
    if (restoreOnly && tacticalCtrl.minimizedToWorldMap && appState.activeModalContext?.tacticalSession) {
      tacticalCtrl.restoreFromWorldMap();
      sandboxCtrl.setMinimizedBattleSession(null);
      updateTopHud();
      syncAudioBgmMode();
      showToast('已无缝俯冲重返 16×12 六角涂色战场！');
      return;
    }
    launchScenario(scenarioKey);
  },
  onReadoutChange: ({ pitchDeg, scale }) => {
    if (camReadoutEl) {
      camReadoutEl.textContent =
        `2.5D斜视 ${Math.round(pitchDeg)}° · 缩放 ${scale.toFixed(2)}x（右键拖视角 / Shift+右键调俯仰 / 滚轮放大交战热点≥2.65x切入合战）`;
    }
  }
});

function dispatchPlayerAction({ type, payload = {} }) {
  const sess = appState.activeModalContext?.tacticalSession;
  if (!sess) throw new Error('当前无进行中的战术战局');
  let rep = {};
  switch (type) {
    case 'TACTICAL_MOVE_UNIT':
      rep = moveTacticalUnit(sess, payload);
      break;
    case 'TACTICAL_ATTACK_UNIT': {
      rep = executeTacticalAttack(sess, payload);
      const attacker = sess.units?.find((u) => u.id === payload.attackerId);
      if (attacker) {
        const allies = (sess.units || []).filter((u) => u.side === attacker.side && u.id !== attacker.id);
        const bondRes = resolveActiveBondsForUnit(attacker, allies);
        if (bondRes.bonds.length > 0) {
          const bondNames = bondRes.bonds.map((b) => b.name).join('、');
          showToast(`羁绊协同触发：${bondNames}（攻+${bondRes.atkPct}% 防+${bondRes.defPct}%）`);
        }
      }
      break;
    }
    case 'TACTICAL_BREACH_STRUCTURE':
      rep = attackFortificationOrGate(sess, payload);
      break;
    case 'TACTICAL_DETONATE_FIRE_OIL_TRAP':
      rep = detonateFireOilTrap(sess, payload);
      break;
    case 'TACTICAL_PILIPAO_ICE_BOMBARD':
      rep = executePilipaoIceBombard(sess, payload);
      break;
    case 'TACTICAL_TRIGGER_VANGUARD_DUEL':
      rep = executeVanguardDuel(sess, payload);
      break;
    case 'TACTICAL_RUN_AI_AND_END_ROUND':
      runTacticalAiAndAdvanceRound(sess);
      break;
    case 'COMMIT_TACTICAL_BATTLE_RESULT': {
      const winnerSide = sess.winnerSide || 'defender';
      const playerWon = winnerSide === (sess.playerSide || 'defender');
      const slug = SCENARIO_CITY_SLUG[sess.scenarioKey] || 'ezhou';
      const cityId = resolveCityIdFromSlug(slug, CITIES_254);
      const defenderTroops = (sess.units || [])
        .filter((u) => u.side === 'defender' && !u.eliminated && u.troops > 0)
        .reduce((acc, u) => acc + u.troops, 0);
      const attackerTroops = (sess.units || [])
        .filter((u) => u.side === 'attacker' && !u.eliminated && u.troops > 0)
        .reduce((acc, u) => acc + u.troops, 0);
      const prevCityFaction = appState.strategy.cities?.[cityId]?.faction || 'song_yue';
      const winnerFaction = playerWon
        ? (prevCityFaction.startsWith('song') ? prevCityFaction : 'song_yue')
        : 'jin_yanjing';

      dispatchStrategy({
        type: 'COMMIT_TACTICAL_BATTLE_RESULT',
        payload: {
          battleId: appState.strategy.activeBattle?.battleId,
          cityId,
          winnerFaction,
          attackerRemainingTroops: attackerTroops,
          defenderRemainingTroops: defenderTroops,
          playerWon,
          goldReward: playerWon ? 450 : 80,
          grainReward: playerWon ? 2400 : 0
        }
      });

      rep = { winnerSide, scenarioKey: sess.scenarioKey, cityId, playerWon };
      appState.activeModalContext = null;
      sandboxCtrl.setMinimizedBattleSession(null);
      updateScenarioActiveButton('');
      syncAudioBgmMode();
      showToast(`战局结算完成（胜方：${winnerSide === 'defender' ? '守方' : '攻方'}），功勋与城池已核销！`);
      checkAndPromptHistoricalEvents();
      break;
    }
    default:
      throw new Error(`未知战术指令: ${type}`);
  }
  tacticalCtrl.syncWithState(appState);
  updateTopHud();
  return rep;
}

const tacticalCtrl = new TacticalBoard16x12Controller({
  modalEl: document.getElementById('tactical-modal'),
  gridEl: document.getElementById('tactical-grid-16x12'),
  sidebarEl: document.getElementById('tactical-sidebar'),
  titleEl: document.getElementById('tactical-modal-title'),
  onDispatchAction: dispatchPlayerAction,
  onNotify: showToast,
  onBattleCommitted: () => {
    tacticalCtrl.syncWithState(appState);
    updateTopHud();
  },
  onPlayCue: (cueName, opts) => audioSynth.play(cueName, { ...opts, userGesture: true }),
  vfxCtrl,
  onSeamlessZoomOutToWorld: (sess) => {
    sandboxCtrl.setMinimizedBattleSession(sess);
    if (sess.projection?.worldX && sess.projection?.worldY) {
      sandboxCtrl.centerOnWorld(sess.projection.worldX, sess.projection.worldY, 1.38);
    }
    updateTopHud();
    syncAudioBgmMode();
    showToast(`已无缝拉升回千里江山大沙盘（【${sess.projection?.locationName || '前线'}】合战后台保留，滚轮推近即可重返）`);
  }
});

function launchScenario(scenarioKey) {
  const sc = BATTLE_SCENARIOS.find((s) => s.key === scenarioKey) || BATTLE_SCENARIOS[0];
  const session = createTacticalBattleSession(sc.key);
  const citySlug = SCENARIO_CITY_SLUG[sc.key] || 'ezhou';
  const cityId = resolveCityIdFromSlug(citySlug, CITIES_254);

  dispatchStrategy({
    type: 'START_TACTICAL_BATTLE',
    payload: {
      scenarioKey: sc.key,
      cityId,
      attackerFaction: 'jin_yanjing',
      defenderFaction: appState.strategy.cities?.[cityId]?.faction || 'song_yue'
    }
  });

  appState.eraLabel = sc.yearLabel;
  appState.currentYear = sc.yearLabel.includes('建炎') ? 1130 : sc.yearLabel.includes('十年') ? 1140 : 1134;
  appState.activeModalContext = {
    modalType: 'tactical_battle_16x12',
    tacticalSession: session
  };
  sandboxCtrl.setMinimizedBattleSession(null);
  updateScenarioActiveButton(sc.key);
  tacticalCtrl.syncWithState(appState);
  updateTopHud();
  syncAudioBgmMode();
  showToast(`已切入【${sc.title}】· 16×12 六角涂色兵站合战`);
}

// 顶栏与策略条按钮事件绑定
document.querySelectorAll('.scenario-btn').forEach((btn) => {
  btn.addEventListener('click', () => launchScenario(btn.dataset.scenario));
});

document.getElementById('btn-sandbox-reset')?.addEventListener('click', () => {
  sandboxCtrl.resetCamera();
  showToast('已复位 2.5D 千里江山大沙盘视角');
});

document.getElementById('btn-modal-pullout')?.addEventListener('click', () => {
  tacticalCtrl.minimizeToWorldMap();
});

btnRestoreBattle?.addEventListener('click', () => {
  if (appState.activeModalContext?.tacticalSession) {
    tacticalCtrl.restoreFromWorldMap();
    sandboxCtrl.setMinimizedBattleSession(null);
    updateTopHud();
    syncAudioBgmMode();
  }
});

document.getElementById('btn-advance-turn')?.addEventListener('click', () => {
  audioSynth.play('bamboo_slip_tick', { userGesture: true });
  dispatchStrategy({ type: 'ADVANCE_TURN' });
  const cal = appState.strategy.worldCalendar;
  showToast(`旬期推进至 ${cal.year}年${cal.month}月${cal.day}日，已完成 254 城粮饷征收`);
  checkAndPromptHistoricalEvents();
});

document.getElementById('btn-save-game')?.addEventListener('click', () => {
  const res = saveToLocalStorage(appState.strategy);
  if (res.ok) {
    showToast(`存档成功（${(res.byteLength / 1024).toFixed(1)} KB）`);
  } else {
    showToast(res.error || '存档失败', true);
  }
});

document.getElementById('btn-load-game')?.addEventListener('click', () => {
  const res = loadFromLocalStorage();
  if (!res.ok) {
    showToast(res.error || '读档失败', true);
    return;
  }
  appState.strategy = res.state;
  appState.currentYear = res.state.currentYear;
  appState.eraLabel = res.state.eraLabel;
  updateTopHud();
  renderCityInspector(getSelectedCityObj());
  showToast(`读档成功：已恢复至第 ${res.state.worldCalendar.turnIndex} 旬`);
});

btnToggleAudio?.addEventListener('click', () => {
  audioSynth.unlock();
  const nextMuted = !audioSynth.isMuted();
  audioSynth.setMuted(nextMuted);
  updateTopHud();
  showToast(nextMuted ? '已静音全部战场音效' : '已开启宋制雅乐战鼓音效');
});

btnToggleBgm?.addEventListener('click', () => {
  audioSynth.unlock();
  const nextEnabled = !audioSynth.isBgmEnabled();
  audioSynth.setBgmEnabled(nextEnabled);
  if (nextEnabled && !audioSynth.isMuted()) {
    syncAudioBgmMode();
  }
  updateTopHud();
  showToast(nextEnabled ? '已开启五声音阶宋调雅乐' : '已关闭背景雅乐循环');
});

// 初始化默认选中临安府与 UI 状态
renderCityInspector(CITIES_254[0]);
updateTopHud();

// 预加载战术高清资产
tacticalCtrl.whenHdAssetsReady();

// 暴露调试与自动化回归句柄
window.__YUEFEI_APP__ = {
  state: appState,
  sandboxCtrl,
  tacticalCtrl,
  vfxCtrl,
  audioSynth,
  launchScenario,
  dispatchPlayerAction,
  dispatchStrategy,
  resolveActiveBondsForUnit,
  OFFICER_BONDS,
  SIGNATURE_TACTICS,
  SECRET_SCROLL_CARDS
};
