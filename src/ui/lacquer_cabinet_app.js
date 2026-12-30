/**
 * SPEC-106 .. SPEC-126: 《岳飞传：千里江山》前端总控应用
 * 五镜群像片头首触启乐 + 全屏太阁式立志入世长卷 + 入世首幕四通道剧场（宗泽授阵图/各主角立志戏）
 * + 大地图按天可视行脚 + 自宅/客舍歇息与 7+2 牌匣整备台 + 推门室内席 + 领差->异地破局->归衙复命闭环
 */
import {
  CORRIDOR_EDGES,
  NODE_MAP,
  PHASE_LABELS,
  PROSPERITY_POETIC_NOTES,
  PROSPERITY_STATES,
  resolveNodeAdminTitle,
  resolveNodeBuildings,
  resolveNodeEntryLabels,
  resolveNodeMapName,
  resolveNodePoeticNote
} from '../data/corridor_15_nodes.js';
import {
  advancePhase,
  createWorldState,
  planShortestRoute,
  stepTravelOneDay,
  transitionNodeProsperity
} from '../engine/world_clock_and_travel.js';
import {
  applySeasonalTide,
  createIntelState,
  getNodeIntelView,
  publishMonthlyDibao
} from '../engine/intel_fog_and_dibao.js';
import {
  CHRONICLE_CHARACTERS,
  ensureEightArtsSkills,
  resolveCharacterForScenario,
  SCENARIO_DEFS,
  SOCIAL_POSITIONS
} from '../data/chronicle_characters.js';
import {
  APTITUDE_FOCUSES,
  assignSocialPosition,
  buildActiveRosterForScenario,
  computeEmergentTitle,
  createCustomCharacter,
  createLedger,
  delegateSteward,
  formatSongCurrency,
  interactWithCharacter,
  roundSongGuan,
  settleDelegatedIncome,
  transferLedgerFunds
} from '../engine/character_career_and_ledger.js';
import { deserializeSaveV1, serializeSaveV1, triggerDeathOrSuccession } from '../engine/legacy_succession_and_save.js';
import {
  loadGameFromSlot,
  loadMetaProfile,
  listSaveSlots,
  recordBiographyEnding,
  recordCharacterCardTier,
  recordUnlockedCard,
  resolvePlayableProtagonistsForScenario,
  resolveProtagonistRosterForScenario,
  saveGameToSlot,
  setAudioPreference
} from '../engine/meta_profile_store.js';
import {
  addTreasureToPouch,
  buyTreasureAtMarket,
  computeEquipmentCombatBonuses,
  consumeMedicineTreasure,
  ensureCharacterRelationState,
  ensurePouchState,
  equipTreasure,
  giftTreasureToCharacter,
  markPouchSeen,
  resolveCharacterAffinityCode,
  sellTreasureAtMarket,
  studyManualTreasure,
  turnInTalismanForMerit,
  unequipTreasure
} from '../engine/pouch_and_affinity_engine.js';
import {
  acceptSongCase,
  acquireHostileInfiltrationPass,
  acquirePropertyOrOffice,
  attendYamenCouncil,
  collectPassiveTavernIntel,
  commissionCaseAtNode,
  conductMarketTrade,
  configurePlayerDuelDeck,
  coordinateAlliedJointDefense,
  drinkTavernGroundWine,
  earnAlliedBarracksEndorsement,
  ensureStoryFlags,
  executeCommissionPathAtTarget,
  presentTokenAtYamenGate,
  reportCommissionAtYamen,
  resolveSongCasePath,
  restAtResidence,
  runNightlifeAction,
  runTangyinHometownFacilityAction,
  sabotageHostileCampWithPass,
  scoutHostileNode,
  tryAscendLuxuryUpperFloor,
  upgradeSettlementBuilding,
  visitBuilding
} from '../engine/settlement_life_engine.js';
import { dispatchStoryHook, hasPendingRoadMidpointArc } from '../engine/story_arc_dispatcher.js';
import {
  advanceChronicleClock,
  createChronicleCampaignState,
  ensureChronicleState,
  getChronicleStatusSummary,
  isNodeUnlockedInCampaign,
  reliefOutskirtsWithPersonalPurse
} from '../engine/chronicle_volume_engine.js';
import {
  RETINUE_ROSTER_DEFS,
  assignRetinueAssistance,
  buildActiveRetinueFavorCards,
  buildMonthlyCouncilSceneSpec,
  ensureRetinueState,
  getRetinueDialogueForCurrentStage,
  resolveMonthlyCouncilOutcome
} from '../engine/retinue_and_council_engine.js';
import {
  createYijianUgcState,
  decodeStorySeedCode,
  encodeStorySeedCode,
  endorseWallNote,
  exportInspirationSlip,
  injectStoryPackIntoWorld,
  invokeStorytellerAdapter,
  postWallNote,
  setHistoryMode
} from '../engine/yijian_storyteller_ugc.js';
import { CARD_BY_ID, DUEL_CARDS, resolveDebatePresetForScenario, resolveOpponentDeckForFighter } from '../data/duel_cards_and_fields.js';
import { createDuelSession, createStorySkirmishDuel, createZhouTongMentorDuel, playDuelExchange, settleDuelSpoils } from '../engine/duel_card_engine.js';
import { SONG_CASES_CATALOG } from '../data/song_cases_and_nightlife.js';
import { applyCourtShift, createCourtBalanceState, evaluateCourtBranches } from '../engine/court_balance_engine.js';
import { hexDistance } from '../engine/hex_math_12x8.js';
import {
  attackUnit,
  attemptLoneRiderFlagCharge,
  createFastBattle,
  endBattleTurn,
  moveUnit,
  resolveFlagChargeOutcome,
  settleBattleSpoils,
  triggerTerrainMechanism
} from '../engine/tactical_fast_battle.js';
import { createNamedRegiment, createSupplyLedger, promoteRegiment, REGIMENT_TIERS } from '../engine/regiment_and_supplies.js';
import {
  advanceCottageChoice,
  advanceTattooRitualStep,
  applyPrologueSelfUpgrade,
  buildTangyinVillageProject,
  buyTangyinMarketGoods,
  CAREER_TIERS,
  completeMotherSaltReply,
  completePrologueToChapterOne,
  completeSaltDeliveryAndSleep,
  completeSpearEntrustment,
  completeTattooAndDepart,
  createPrologueState,
  enterTangyinLocation,
  finishTattooAndStartFarewell,
  playZhouTongSparRound,
  promoteCareerTier,
  receiveMotherCoins,
  resolveCottageInteraction,
  resolveEdictChoice,
  resolveHudVisibility,
  resolveRefugeeTalk,
  resolveTangyinCommissionChoice,
  resolveTangyinMarketChoice,
  resolveVillageDay1Chat,
  runTangyinSandboxAction,
  skipPrologueToWorld,
  startEdictReading
} from '../engine/prologue_and_progression.js';
import {
  PROLOGUE_TIMELINES,
  TATTOO_RITUAL_STEPS,
  createTimelineCursor,
  getCurrentBeat,
  advanceTimelineBeat,
  selectTimelineChoice,
  isAutoAdvanceableBeat
} from '../engine/cutscene_timeline.js';
import {
  TAIKOU_INTRO_REEL_BEATS,
  buildInWorldInductionCutscene
} from '../engine/induction_cutscenes.js';
import {
  attachSilkFallbackHandlers,
  escapeHtml,
  loadArtManifest,
  RANK_TIER_LABEL_ZH,
  renderPortraitHtml,
  resolveEventScrollAsset,
  SKILL_LABEL_ZH
} from './asset_resolver.js';
import {
  WorldScrollCanvas,
  computeContinuousTravelPoint,
  computeEdgeControlPoint,
  computeNodeFloatPlacement,
  sampleEdgePathPoint,
  sampleQuadraticPoint
} from './world_scroll_canvas.js';
import {
  renderCabinetEquipmentAndIconGridHtml,
  renderCourtCabinetHtml,
  renderGoldenSealUnlockModalHtml,
  renderLedgerCabinetHtml,
  renderMarketShopModalHtml,
  renderPouchCabinetHtml,
  renderPouchModalHtml
} from './pouch_and_gift_view.js';
import {
  mountEightArtsRadarCanvas,
  renderEightArtsRadarMarkup
} from './song_radar_chart.js';
import {
  destroySettlementLocalMap,
  renderDuelView,
  renderSettlementView,
  resizeSettlementLocalMap
} from './settlement_and_duel_views.js';
import { triggerSkillCutInBanner } from './song_fuda_duel_view.js';
import { renderTacticalHexView } from './tactical_hex_12x8_view.js';
import {
  clearBeatTypewriter,
  clearIntroAutoTimer,
  destroyPrologueLocalMap,
  finishActiveTypewriter,
  preloadIntroReelImages,
  renderChronicleStartChoiceModalHtml,
  renderIntroReel,
  renderPrologueStage,
  renderTitleScroll,
  resizePrologueLocalMap
} from './prologue_story_view.js';
import {
  clearTaikouIntroTimer,
  renderCompendiumModalHtml,
  renderDeckBuilderModalHtml,
  renderDossierBookModalHtml,
  renderInductionScrollView,
  renderInWorldCutsceneStage,
  renderTaikouIntroReel,
  renderVolumeCompletionScrollHtml
} from './taikou_induction_and_dossier_view.js';
import { createStageVfxDirector, triggerScreenShake } from './combat_vfx_stage.js';
import { SongAudioSynth } from './song_audio_synth.js';
import {
  renderAgeAwarePortraitHtml,
  renderSongModalShellHtml,
  renderSongWorldNodeDossierHtml,
  resolveNodeSceneBannerSrc
} from './song_ui_kit.js';

const isDevMode =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('dev') === '1';

let metaProfile = loadMetaProfile();
const audio = new SongAudioSynth({ muted: false, bgmEnabled: Boolean(metaProfile.audioEnabled) });
let hasAwakenedAudioOnce = false;
let manifestIndex = null;
let worldCanvas = null;
let gameState = null;
let activeStage = 'title';
let activeCabinetTab = 'character';
let selectedCabinetPouchItemId = null;
let toastTimer = null;
let activeVfxDirector = null;
let isAnimatingClash = false;
let tattooNeedleLocked = false;
let tattooNeedleTimer = null;
let introReelIndex = 0;
let prologueTimeline = createTimelineCursor('cottage_dawn');
let pendingActCommit = null;
let activeCutsceneSession = null; // { sceneSpec, beatIndex, onComplete }
let activeTravelRafId = null;
let activeTravelTimeoutId = null;
let activeTravelSession = null;

const inductionDraftState = {
  step: 'era',
  scenarioId: '1126_jingkang',
  tabMode: 'historical',
  selectedHeroId: 'yue_fei',
  aptitudeFocus: 'balanced',
  yueStartMode: 'prologue',
  companionGuide: true,
  customDraft: {
    name: '沈清秋',
    courtesy: '霜华',
    gender: 'F',
    originTrait: 'scholar_general',
    aspiration: 'northern_expedition',
    homeNodeId: 'kaifeng',
    portraitId: 'arch_noble_scholar_lady'
  }
};

function clearActiveTravelTimer(destroySession = true) {
  if (activeTravelRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(activeTravelRafId);
    activeTravelRafId = null;
  }
  if (activeTravelTimeoutId !== null) {
    clearTimeout(activeTravelTimeoutId);
    activeTravelTimeoutId = null;
  }
  document.getElementById('world-travel-banner')?.remove();
  if (destroySession) {
    if (activeTravelSession) activeTravelSession.destroyed = true;
    activeTravelSession = null;
    worldCanvas?.setTravelProgressMarker(null);
  }
}

function syncAudioToggleLabel() {
  const btn = document.getElementById('btn-audio-toggle');
  if (btn) {
    const on = audio.isBgmEnabled();
    btn.textContent = on ? '乐' : '静';
    btn.classList.toggle('is-muted', !on);
  }
}

function ensureAmbientAudioAwakened() {
  if (hasAwakenedAudioOnce) return;
  metaProfile = loadMetaProfile();
  if (!metaProfile.audioEnabled) {
    hasAwakenedAudioOnce = true;
    syncAudioToggleLabel();
    return;
  }
  const res = audio.unlock();
  audio.setBgmEnabled(true);
  const started = audio.startAmbientBgm(activeStage === 'battle' ? 'battle' : 'world');
  if (res.unlocked || started.played) {
    hasAwakenedAudioOnce = true;
  }
  syncAudioToggleLabel();
}

function resolvePrologueSceneKey() {
  const p = gameState?.prologue;
  if (!p) return 'cottage_dawn';
  if (p.act === 'scene_active' && p.activeSceneKey) return p.activeSceneKey;
  if (p.act === 'edict_and_tattoo') return p.tattooStep === 'tattoo' ? 'tattoo_night' : 'edict_dusk';
  if (p.act === 'zhoutong_sparring' && p.sparPhase === 'intro') return 'zhoutong_intro';
  if (p.act === 'zhoutong_sparring' && p.sparPhase === 'outro') return 'zhoutong_outro';
  return p.act;
}

function syncPrologueTimeline(sceneKey, forceReset = false) {
  if (!PROLOGUE_TIMELINES[sceneKey]) return;
  if (forceReset || !prologueTimeline || prologueTimeline.sceneKey !== sceneKey) {
    prologueTimeline = createTimelineCursor(sceneKey);
  }
}

function advancePrologueBeatAction() {
  if (activeStage !== 'prologue') return;
  const p = gameState.prologue;
  if (p.act === 'tangyin_hub' || p.act === 'tattoo_ritual' || p.act === 'market_duel') return;
  const sceneKey = resolvePrologueSceneKey();
  if (!PROLOGUE_TIMELINES[sceneKey]) return;
  syncPrologueTimeline(sceneKey);

  const currentBeat = getCurrentBeat(prologueTimeline);
  if (!isAutoAdvanceableBeat(currentBeat, { coinsReceived: Boolean(p.flags?.receivedCoins) })) return;

  playCue('bamboo_slip_tick');
  const step = advanceTimelineBeat(prologueTimeline);
  prologueTimeline = step.cursor;

  if (step.finished) {
    if (pendingActCommit) {
      const commitFn = pendingActCommit;
      pendingActCommit = null;
      commitFn();
    } else if (sceneKey === 'tattoo_night') {
      p.act = 'tattoo_ritual';
      p.tattooRitualIndex = 0;
      p.activeSceneKey = null;
    } else if (p.flags?.receivedCoins) {
      p.act = 'tangyin_hub';
      p.activeSceneKey = null;
    }
    const nextKey = resolvePrologueSceneKey();
    syncPrologueTimeline(nextKey, true);
  }
  renderCurrentStage();
}

function stopActiveStageVfx() {
  if (activeVfxDirector) {
    activeVfxDirector.stop();
    activeVfxDirector = null;
  }
}

function mountStageVfx(canvas, atmosphereMode) {
  stopActiveStageVfx();
  if (!canvas) return;
  activeVfxDirector = createStageVfxDirector(canvas, { atmosphereMode });
  activeVfxDirector.start();
}

function playCue(cue) {
  ensureAmbientAudioAwakened();
  audio.unlock();
  audio.play(cue, { userGesture: true });
}

function showToast(msg) {
  const el = document.getElementById('chronicle-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function pulseHudElement(elId, cls = 'hud-delta-pulse') {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 1800);
}

function formatEraYear(year) {
  if (year <= 1126) return '靖康元年';
  if (year === 1127) return '建炎元年';
  if (year >= 1131 && year <= 1162) return `绍兴${year - 1130}年`;
  return `${year}年`;
}

function buildLiveSaveSummary(state = gameState) {
  const player = state?.roster?.characters?.[state.playerId];
  const locId = state?.world?.playerLocation?.nodeId || 'xiangzhou';
  const node = state?.world?.nodes?.[locId];
  const inPrologue = Boolean(state?.prologue && state.prologue.act !== 'completed');
  const locDef = NODE_MAP[locId] || node;
  const resolvedNodeName = inPrologue
    ? '汤阴'
    : (locDef ? resolveNodeMapName(locDef, state.scenarioId) : (node?.name || '中原'));
  const postTitle = player?.positions?.[player.positions.length - 1]?.postTitle || player?.initialPost?.postTitle || '行脚布衣';
  return {
    heroName: player?.name || '无名行客',
    postTitle,
    nodeName: resolvedNodeName,
    eraDateLabel: state?.world
      ? `${formatEraYear(state.world.year)} ${state.world.month}月${state.world.day}日 · ${PHASE_LABELS[state.world.phase] || '晨曦'}`
      : '靖康元年'
  };
}

function triggerAutoSave() {
  if (!gameState) return;
  try {
    saveGameToSlot(null, 'auto', gameState, buildLiveSaveSummary(gameState));
  } catch {
    // ignore
  }
}

function createInitialGameState(
  scenarioId = '1126_jingkang',
  heroId = 'yue_fei',
  customHero = null,
  {
    startInPrologue = false,
    aptitudeFocus = 'balanced',
    startAtKaifengDirect = false,
    campaignMode = 'yuefei_chronicle',
    volumeId = 'vol1_jingkang_snow'
  } = {}
) {
  metaProfile = loadMetaProfile();
  const world = createWorldState(scenarioId);
  const resolvedMode = campaignMode === 'free_sandbox' ? 'free_sandbox' : 'yuefei_chronicle';
  const chronicle = createChronicleCampaignState(resolvedMode, volumeId);
  world._campaign = chronicle;
  const roster = buildActiveRosterForScenario(scenarioId, world.year);

  for (const [, ch] of Object.entries(roster.characters)) {
    const resolved = resolveCharacterForScenario(ch, scenarioId);
    if (resolved !== ch) {
      ch.homeNodeId = resolved.homeNodeId;
      ch.faction = resolved.faction;
      ch.initialPost = { ...resolved.initialPost };
      ch.positions = [{ ...resolved.initialPost }];
    }
  }

  let playerId = heroId;
  if (customHero) {
    roster.characters[customHero.id] = customHero;
    playerId = customHero.id;
    world.playerLocation = { nodeId: customHero.homeNodeId || 'linan', inTransit: false };
  } else if (roster.characters[heroId]) {
    world.playerLocation = { nodeId: roster.characters[heroId].homeNodeId || world.playerLocation.nodeId, inTransit: false };
  } else {
    playerId = 'yue_fei';
  }

  const playerChar = roster.characters[playerId];
  if (!customHero && playerChar && APTITUDE_FOCUSES[aptitudeFocus]?.deltas) {
    for (const [k, d] of Object.entries(APTITUDE_FOCUSES[aptitudeFocus].deltas)) {
      if (typeof playerChar.skills[k] === 'number') {
        playerChar.skills[k] = Math.min(108, playerChar.skills[k] + d);
      }
    }
  }

  // 1126 跳过寒村直赴汴京：保留 1 阶白身身份，严守门官挡驾 -> 校场投刘浩晋身礼法
  if (startAtKaifengDirect && !startInPrologue && !customHero && scenarioId === '1126_jingkang') {
    world.playerLocation = { nodeId: 'kaifeng', inTransit: false };
    if (playerChar) {
      playerChar.homeNodeId = 'kaifeng';
      playerChar.initialPost = { type: 'commoner', nodeId: 'kaifeng', postTitle: '相州赴京义士', exclusive: false };
      playerChar.positions = [{ ...playerChar.initialPost }];
    }
  }

  if (startInPrologue) {
    world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
    world.phaseIndex = 0;
    world.phase = 'dawn';
    if (playerChar) {
      playerChar.initialPost = { type: 'commoner', nodeId: 'xiangzhou', postTitle: '相州汤阴 · 白身庄客', exclusive: false };
      playerChar.positions = [{ ...playerChar.initialPost }];
    }
  }

  const intel = createIntelState(world, playerChar?.faction || 'song_yue');
  publishMonthlyDibao(world, intel);

  const isCommonerStart = Boolean(startInPrologue || playerChar?.initialPost?.type === 'commoner');
  const isMerchantStart = !isCommonerStart && playerChar?.initialPost?.type === 'merchant_owner';
  const careerTier = isCommonerStart ? 1 : (scenarioId === '1134_shaoxing' ? 4 : 2);
  const ledger = startInPrologue
    ? createLedger(0, 0)
    : isCommonerStart
      ? createLedger(180, 0)
      : isMerchantStart
        ? createLedger(1800, 0)
        : createLedger(1200, scenarioId === '1134_shaoxing' ? 10000 : 1200);

  const prologue = createPrologueState({ taikouSandbox: Boolean(startInPrologue) });
  prologue.act = startInPrologue ? 'cottage_dawn' : 'completed';
  prologue.completed = !startInPrologue;
  prologue.moneyReceived = !startInPrologue;
  prologue.cabinetUnlocked = true;

  const supplies = (isCommonerStart || isMerchantStart)
    ? createSupplyLedger({ grain: 0, warhorses: 0, heavyGear: 0 })
    : createSupplyLedger({ grain: 2200, warhorses: 75, heavyGear: 65 });

  const regiments = (isCommonerStart || isMerchantStart)
    ? []
    : [
        createNamedRegiment({
          name: scenarioId === '1126_jingkang' ? `${playerChar?.name || '先锋'}·效用前营` : '岳家军·背嵬预备营',
          commanderId: playerId,
          viceCommanderId: 'zhang_xian',
          unitType: 'xiangjun_infantry',
          manpower: scenarioId === '1126_jingkang' ? 400 : 800,
          veterancy: 72
        })
      ];

  const ugc = createYijianUgcState();
  postWallNote(ugc, {
    authorName: '临安老茶客',
    nodeId: 'linan',
    text: '闻说钱塘江夜潮时，有白衣女剑客于丰乐楼檐上听秦党密谋，怀揣半卷《武穆遗书》。',
    tags: ['临安奇闻', '瓦舍野史']
  });

  const initialGs = {
    scenarioId,
    year: world.year,
    playerId,
    careerTier,
    merit: isCommonerStart ? 0 : (careerTier >= 4 ? 900 : 120),
    prologue,
    chronicle,
    retinue: { members: {}, assignments: {}, favorReadyByMember: {} },
    stamina: 100,
    world,
    intel,
    roster,
    ledger,
    supplies,
    regiments,
    court: createCourtBalanceState(scenarioId),
    ugc,
    unlockedCards: new Set([playerId, ...(metaProfile.unlockedCards || [])]),
    signatureCards: ['liquan_basic'],
    heirlooms: isCommonerStart ? [] : ['沥泉神枪', '《金石录》残卷'],
    pouch: null,
    unfinishedGrudges: ['收复两京', '还我河山'],
    leverageBag: [],
    ownedProperties: {},
    activeCases: {},
    completedCases: [],
    councilMonths: {},
    deckLoadout: {},
    openBuildingId: null,
    customNpcs: [],
    customCases: [],
    customCards: [],
    activeDuel: null,
    activeBattle: null,
    selectedBattleUnitId: null,
    lastSeedCode: '',
    debateWins: 0,
    storyFlags: {
      seenArrivalNodes: {},
      completedArcs: {},
      recommendations: [],
      enlistedNodeId: null,
      grassrootsDuty: {
        status: 'none',
        nodeId: null,
        dutyId: null,
        meritCount: 0,
        branch: null,
        readyForRecommendation: false
      },
      pendingCourtMartial: false,
      marshalRecognizedByNode: {}
    }
  };
  ensurePouchState(initialGs);
  if (!startInPrologue) {
    if (isCommonerStart) {
      addTreasureToPouch(initialGs, 'white_wax_spear', { qty: 1, source: '随身木枪', markUnseen: false, unique: true });
      addTreasureToPouch(initialGs, 'heshuo_dried_ration', { qty: 2, source: '行旅干粮', markUnseen: false });
      addTreasureToPouch(initialGs, 'bianjing_longjing_tea', { qty: 1, source: '随身雅礼', markUnseen: false });
    } else {
      addTreasureToPouch(initialGs, 'huimin_tonic_pill', { qty: 2, source: '营中常备药石', markUnseen: false });
      addTreasureToPouch(initialGs, 'fanlou_aged_wine', { qty: 1, source: '随身雅礼', markUnseen: false });
      addTreasureToPouch(initialGs, 'bianjing_longjing_tea', { qty: 1, source: '随身雅礼', markUnseen: false });
    }
    initialGs.pouch.unseenCount = 0;
  }
  return initialGs;
}

function restoreGameStateFromSnapshot(data) {
  const customHero = data.customHeroSnapshot
    ? {
        ...data.customHeroSnapshot,
        unlockedDuelCards: new Set(data.customHeroSnapshot.unlockedDuelCards || ['liquan_basic'])
      }
    : null;

  const restored = createInitialGameState(
    data.scenarioId || '1126_jingkang',
    data.playerId || 'yue_fei',
    customHero,
    { startInPrologue: false }
  );

  restored.year = data.year || restored.year;
  restored.careerTier = data.careerTier || restored.careerTier;
  restored.merit = data.merit ?? restored.merit;
  restored.stamina = data.stamina ?? 100;
  if (data.prologue) restored.prologue = { ...restored.prologue, ...data.prologue };

  if (data.world) {
    restored.world.year = data.world.year ?? restored.world.year;
    restored.world.month = data.world.month ?? restored.world.month;
    restored.world.day = data.world.day ?? restored.world.day;
    restored.world.totalDaysElapsed = data.world.totalDaysElapsed ?? 0;
    restored.world.phaseIndex = data.world.phaseIndex ?? restored.world.phaseIndex;
    restored.world.phase = data.world.phase || restored.world.phase;
    restored.world.weather = data.world.weather || restored.world.weather;
    if (data.world.playerLocation) {
      restored.world.playerLocation = { ...data.world.playerLocation };
    }
    if (data.world.nodeProsperityById) {
      for (const [nid, pros] of Object.entries(data.world.nodeProsperityById)) {
        if (restored.world.nodes[nid]) {
          restored.world.nodes[nid].prosperity = pros;
          restored.world.nodes[nid].buildings = resolveNodeBuildings(nid, pros, restored.world.phase, restored.scenarioId);
        }
      }
    }
  }

  if (data.playerSkills && restored.roster.characters[restored.playerId]) {
    const pObj = restored.roster.characters[restored.playerId];
    pObj.skills = ensureEightArtsSkills(data.playerSkills, pObj);
  }
  if (data.affinityByChar) {
    for (const [cid, aff] of Object.entries(data.affinityByChar)) {
      if (restored.roster.characters[cid]) {
        restored.roster.characters[cid].affinity = aff;
        restored.roster.characters[cid].bondPoints = aff;
      }
    }
  }
  if (data.relationByChar) {
    for (const [cid, rel] of Object.entries(data.relationByChar)) {
      const ch = restored.roster.characters[cid];
      if (!ch || !rel) continue;
      ch.bondPoints = Number.isFinite(rel.bondPoints) ? rel.bondPoints : (ch.affinity || 30);
      ch.affinity = ch.bondPoints;
      ch.relationTier = Number(rel.relationTier) || 0;
      ch.met = Boolean(rel.met || ch.relationTier > 0);
    }
  }
  if (data.positionsByChar) {
    for (const [cid, pos] of Object.entries(data.positionsByChar)) {
      if (restored.roster.characters[cid] && Array.isArray(pos)) restored.roster.characters[cid].positions = pos;
    }
  }

  if (data.ledger) restored.ledger = data.ledger;
  if (data.supplies) restored.supplies = data.supplies;
  if (Array.isArray(data.regiments)) restored.regiments = data.regiments;
  if (data.court) restored.court = data.court;
  restored.leverageBag = data.leverageBag || [];
  restored.ownedProperties = data.ownedProperties || {};
  restored.activeCases = data.activeCases || {};
  restored.completedCases = data.completedCases || [];
  restored.heirlooms = data.heirlooms || restored.heirlooms;
  if (data.pouch) {
    restored.pouch = {
      items: (data.pouch.items || []).map((it) => ({ ...it })),
      equipped: { ...(data.pouch.equipped || { weapon: null, armor: null }) },
      appliedEquipBonuses: {
        weapon: { ...(data.pouch.appliedEquipBonuses?.weapon || {}) },
        armor: { ...(data.pouch.appliedEquipBonuses?.armor || {}) }
      },
      unseenCount: Number(data.pouch.unseenCount) || 0,
      nextDuelResolveBonus: Number(data.pouch.nextDuelResolveBonus) || 0
    };
  }
  ensurePouchState(restored);
  restored.signatureCards = data.signatureCards || restored.signatureCards;
  restored.deckLoadout = data.deckLoadout || {};
  restored.customNpcs = data.customNpcs || [];
  restored.customCases = data.customCases || [];
  restored.customCards = data.customCards || [];
  if (data.ugc) restored.ugc = data.ugc;
  restored.debateWins = data.debateWins || 0;
  restored.unlockedCards = new Set([...(data.unlockedCards || []), ...(loadMetaProfile().unlockedCards || [])]);
  if (data.storyFlags) {
    restored.storyFlags = { ...restored.storyFlags, ...data.storyFlags };
  }
  if (data.chronicle) {
    restored.chronicle = { ...restored.chronicle, ...data.chronicle };
  }
  ensureChronicleState(restored);
  if (data.retinue) {
    restored.retinue = { ...restored.retinue, ...data.retinue };
  }
  ensureRetinueState(restored);
  ensureStoryFlags(restored);

  return restored;
}

function tickLivingChronicleDays(daysDelta = 1) {
  if (!gameState) return;
  const tickRes = advanceChronicleClock(gameState, daysDelta);
  if (tickRes?.events?.length) {
    showToast(tickRes.events[0].message);
  }
}

function openVolumeCompletionScrollModal(summary) {
  if (!summary) return;
  openModal(renderVolumeCompletionScrollHtml(summary, manifestIndex));
  const card = document.getElementById('scroll-modal-card');
  card?.querySelector('#btn-enter-volume-two')?.addEventListener('click', () => {
    document.getElementById('scroll-modal-backdrop')?.classList.add('hidden');
    playCue('war_drum_muster');
    worldCanvas?.frameVolumeFocus(gameState);
    renderCurrentStage();
    showToast('卷二《河朔锋芒》启封！洛阳、颍昌云雾散去，留守司朔日大帐评定正式开启。');
  });
}

function renderWorldChronicleStrip() {
  const stageWorldEl = document.getElementById('stage-world');
  if (!stageWorldEl || !gameState) return;
  let stripEl = document.getElementById('world-chronicle-strip');
  const chronSummary = getChronicleStatusSummary(gameState);
  if (!chronSummary || activeStage !== 'world') {
    if (stripEl) stripEl.remove();
    return;
  }
  if (!stripEl) {
    stripEl = document.createElement('div');
    stripEl.id = 'world-chronicle-strip';
    stripEl.className = 'vol-chronicle-strip world-vol-strip';
    stageWorldEl.appendChild(stripEl);
  }
  const sealScope = chronSummary.volumeId === 'vol1_jingkang_snow'
    ? '北岸四城已启 · 南方云雾封卷'
    : '卷二已启洛阳颍昌 · 朔日大帐轮转';
  stripEl.innerHTML = `
    <span class="vol-strip-seal">${escapeHtml(chronSummary.volumeShortTitle)}</span>
    <span class="vol-strip-stage">${escapeHtml(chronSummary.stageShortLabel)}</span>
    <span class="vol-strip-sep" aria-hidden="true">·</span>
    <span class="vol-strip-metric ${chronSummary.jinPressure >= 65 ? 'is-urgent' : ''}">金骑压力 ${chronSummary.jinPressure}</span>
    ${chronSummary.outskirtsActive ? `
      <span class="vol-strip-sep" aria-hidden="true">·</span>
      <span class="vol-strip-metric ${chronSummary.outskirtsRationDays <= 3 ? 'is-urgent' : ''}">城外弟兄余粮 ${chronSummary.outskirtsRationDays}日</span>
    ` : ''}
    <span class="vol-strip-sep world-scope-sep" aria-hidden="true">·</span>
    <span class="vol-strip-scope">${escapeHtml(sealScope)}</span>
  `;
}

function applyProgressiveHudVisibility() {
  const hideAll = activeStage === 'title' || activeStage === 'intro' || activeStage === 'induction';
  const isImmersiveCeremony = Boolean(
    activeStage === 'prologue' &&
    (gameState?.prologue?.act === 'tattoo_ritual' || resolvePrologueSceneKey() === 'tattoo_night')
  );
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('ceremony-immersive', isImmersiveCeremony);
  }
  const effectivePrologue = (hideAll || isImmersiveCeremony) ? { act: 'title' } : gameState.prologue;
  const vis = resolveHudVisibility(effectivePrologue, gameState.careerTier, isDevMode);

  document.getElementById('top-plaque')?.classList.toggle('hidden', !vis.showTopPlaque || isImmersiveCeremony);
  if (isImmersiveCeremony) {
    const cabEl = document.getElementById('lacquer-cabinet');
    if (cabEl && !cabEl.classList.contains('collapsed')) {
      cabEl.classList.add('collapsed');
      const toggleBtn = document.getElementById('btn-cabinet-toggle');
      if (toggleBtn) toggleBtn.textContent = '书匣';
    }
  }
  document.getElementById('btn-advance-phase')?.classList.toggle('hidden', !vis.showAdvancePhaseButton);
  document.getElementById('btn-pouch-toggle')?.classList.toggle('hidden', !vis.showCabinetButton);
  document.getElementById('btn-cabinet-toggle')?.classList.toggle('hidden', !vis.showCabinetButton);
  document.getElementById('stage-dock')?.classList.toggle('hidden', !vis.showStageDock);

  const duelTab = document.querySelector('.dock-tab[data-stage="duel"]');
  const battleTab = document.querySelector('.dock-tab[data-stage="battle"]');
  if (duelTab) duelTab.classList.toggle('hidden', !vis.showStageDock || (!isDevMode && !gameState.activeDuel));
  if (battleTab) battleTab.classList.toggle('hidden', !vis.showStageDock || (!isDevMode && !gameState.activeBattle));

  const unlockedSet = new Set(vis.unlockedCabinetTabs);
  document.querySelectorAll('.cab-tab').forEach((tab) => {
    const key = tab.dataset.tab;
    tab.classList.toggle('hidden', !unlockedSet.has(key));
  });
  if (unlockedSet.size > 0 && !unlockedSet.has(activeCabinetTab)) {
    activeCabinetTab = vis.unlockedCabinetTabs[0];
  }
  document.querySelectorAll('.cab-tab').forEach((tab) => {
    const isAct = tab.dataset.tab === activeCabinetTab;
    tab.classList.toggle('active', isAct);
    tab.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });
  return vis;
}

function updateTopPlaque() {
  applyProgressiveHudVisibility();
  const loc = gameState.world.nodes[gameState.world.playerLocation.nodeId];
  const scDef = SCENARIO_DEFS[gameState.scenarioId] || SCENARIO_DEFS['1126_jingkang'];
  document.body.dataset.phase = gameState.world.phase;

  const sealEl = document.getElementById('hud-era-seal');
  if (sealEl) sealEl.textContent = scDef.eraSeal ? scDef.eraSeal[0] : '宋';

  document.getElementById('hud-date-phase').textContent =
    `${formatEraYear(gameState.world.year)} ${gameState.world.month}月${gameState.world.day}日 · ${PHASE_LABELS[gameState.world.phase]}`;
  const locDef = NODE_MAP[loc.id] || loc;
  document.getElementById('hud-location').textContent = resolveNodeMapName(locDef, gameState.scenarioId);
  const settlementDockBtn = document.querySelector('#stage-dock .dock-tab[data-stage="settlement"]');
  if (settlementDockBtn) {
    settlementDockBtn.textContent = resolveNodeEntryLabels(locDef).dockLabel;
  }
  const inPrologue = gameState.prologue && gameState.prologue.act !== 'completed';
  const purseText = formatSongCurrency(gameState.ledger.personalPurse);
  document.getElementById('hud-ledger').textContent = inPrologue
    ? `铜钱 ${purseText}`
    : `盘缠 ${purseText}`;
  document.getElementById('hud-stamina').textContent = `气力 ${gameState.stamina}`;
  const unseenDot = document.getElementById('pouch-unseen-dot');
  if (unseenDot) {
    const unseen = Number(gameState?.pouch?.unseenCount) || 0;
    unseenDot.classList.toggle('hidden', unseen <= 0);
  }
  syncAudioToggleLabel();
}

function destroyActiveLocalMaps() {
  destroyPrologueLocalMap();
  destroySettlementLocalMap();
}

function switchStage(stageName) {
  clearBeatTypewriter();
  clearIntroAutoTimer();
  clearTaikouIntroTimer();
  destroyActiveLocalMaps();
  if (stageName !== 'world') {
    const keepPausedRoadTrip = Boolean(activeTravelSession?.paused && (stageName === 'induction' || stageName === 'duel'));
    clearActiveTravelTimer(!keepPausedRoadTrip);
  }
  stopActiveStageVfx();
  isAnimatingClash = false;
  if (gameState) gameState.gateBouncePrompt = null;
  activeStage = stageName;
  const cabEl = typeof document !== 'undefined' ? document.getElementById('lacquer-cabinet') : null;
  if (cabEl && !cabEl.classList.contains('collapsed')) {
    cabEl.classList.add('collapsed');
    const toggleBtn = document.getElementById('btn-cabinet-toggle');
    if (toggleBtn) toggleBtn.textContent = '书匣';
  }
  if (typeof document !== 'undefined' && document.body) {
    document.body.dataset.stage = stageName;
    if (stageName !== 'prologue') document.body.classList.remove('ceremony-immersive');
    if (stageName !== 'settlement') document.body.dataset.interior = '0';
  }
  if (stageName !== 'title' && stageName !== 'intro') playCue('bamboo_slip_tick');
  document.querySelectorAll('.stage-pane').forEach((p) => p.classList.remove('active'));
  const paneId = stageName === 'intro' ? 'stage-title' : `stage-${stageName}`;
  document.getElementById(paneId)?.classList.add('active');
  document.querySelectorAll('.dock-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.stage === stageName);
  });
  renderCurrentStage();
}

function launchInWorldCutscene(sceneSpec, onComplete) {
  activeCutsceneSession = {
    sceneSpec,
    beatIndex: 0,
    onComplete
  };
  switchStage('induction');
}

function getUnlockedMartialTrumps(state) {
  const bag = state?.unlockedCards;
  const list = bag instanceof Set ? [...bag] : (Array.isArray(bag) ? bag : []);
  return list
    .filter((id) => CARD_BY_ID[id]?.mode === 'martial' && CARD_BY_ID[id]?.tier === 'trump')
    .slice(0, 2);
}

function createStoryDuelSession(duelSpec) {
  const isDebate = duelSpec.mode === 'debate';
  const player = gameState.roster.characters[gameState.playerId] || { id: gameState.playerId, name: '行客', skills: { martial: 72, rhetoric: 68 } };
  const isStarterTier = (gameState.careerTier || 1) <= 1;
  const savedLoadout = gameState.deckLoadout?.[isDebate ? 'debate' : 'martial'];
  const unlockedTrumps = getUnlockedMartialTrumps(gameState);

  let playerDeck;
  let opponentDeck;
  if (isDebate) {
    const defaultDebateReg = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
    const defaultDebateTrp = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'trump').slice(0, 2).map((c) => c.id);
    playerDeck = savedLoadout?.regular?.length === 7
      ? savedLoadout
      : { regular: defaultDebateReg, trump: defaultDebateTrp };
    opponentDeck = { regular: defaultDebateReg.slice(0, 5), trump: [] };
  } else {
    playerDeck = isStarterTier
      ? { regular: ['wood_thrust', 'wood_guard', 'wood_feint'], trump: unlockedTrumps }
      : (savedLoadout?.regular?.length === 7
          ? savedLoadout
          : {
              regular: ['liquan_basic', 'iron_guard_stance', 'feint_return_spear', 'tiaohuache_charge', 'pear_blossom_sweep'],
              trump: unlockedTrumps.length ? unlockedTrumps : ['liquan_dragon_break']
            });
    opponentDeck = isStarterTier
      ? { regular: ['wood_thrust', 'wood_feint', 'wood_guard'], trump: [] }
      : { regular: ['liquan_basic', 'feint_return_spear', 'iron_guard_stance'], trump: [] };
  }
  opponentDeck = resolveOpponentDeckForFighter(duelSpec.opponent, isDebate ? 'debate' : 'martial', opponentDeck);

  const eqBonuses = computeEquipmentCombatBonuses(gameState);
  const preResolveBonus = Number(gameState?.pouch?.nextDuelResolveBonus) || 0;
  if (gameState?.pouch && preResolveBonus > 0) gameState.pouch.nextDuelResolveBonus = 0;

  const session = createDuelSession({
    mode: isDebate ? 'debate' : 'martial',
    fieldId: duelSpec.fieldId || (isDebate ? 'kaifeng_granary_court' : 'zhoutong_snow_yard'),
    title: duelSpec.title || (isDebate ? '公堂对簿' : '阵前交锋'),
    practiceMode: true,
    resolutionMode: 'story',
    storyAftermathCue: duelSpec.storyAftermathCue || (isDebate ? '收卷呈堂' : '收枪听其分说'),
    spoilsContext: duelSpec.spoilsContext || null,
    equipmentBonuses: eqBonuses,
    preDuelResolveBonus: preResolveBonus,
    player: {
      id: player.id,
      name: player.name,
      stat: isDebate ? (player.skills?.rhetoric || 68) : (player.skills?.martial || 74)
    },
    opponent: {
      id: duelSpec.opponent.id,
      name: duelSpec.opponent.name,
      faction: duelSpec.opponent.faction || null,
      stat: duelSpec.opponent.stat || 70
    },
    playerDeck,
    opponentDeck,
    leverageCards: isDebate ? (gameState.leverageBag || []) : [],
    favorCards: Array.isArray(duelSpec.favorCards) ? duelSpec.favorCards : [],
    playerMaxResolve: 100,
    opponentMaxResolve: duelSpec.opponentMaxResolve || 68
  });
  session.opponent.portraitId = duelSpec.opponent.portraitId || (isDebate ? 'arch_civil_minister' : 'arch_frontier_marshal');
  if (duelSpec.fieldOverride) {
    session.field = { ...session.field, ...duelSpec.fieldOverride };
  }
  return session;
}

function handleStoryHookOutcome(res, afterCallback = null) {
  if (!res) {
    afterCallback?.(null);
    return;
  }
  triggerAutoSave();
  if (res.aftermathSceneSpec) {
    const aftermathSpec = {
      ...res.aftermathSceneSpec,
      ageContext: {
        year: gameState.world.year,
        scenarioId: gameState.scenarioId,
        careerTier: gameState.careerTier
      }
    };
    playCue('bronze_zheng_gong');
    launchInWorldCutscene(aftermathSpec, (afterChoiceId, afterExamId) => {
      activeCutsceneSession = null;
      let nextRes = { ...res, aftermathSceneSpec: null, onAftermathChoice: null };
      if (typeof res.onAftermathChoice === 'function') {
        const delta = res.onAftermathChoice(afterChoiceId, afterExamId);
        if (delta && typeof delta === 'object') {
          nextRes = { ...nextRes, ...delta, aftermathSceneSpec: null, onAftermathChoice: null };
        }
      }
      handleStoryHookOutcome(nextRes, afterCallback);
    });
    return;
  }
  if (res.toast) showToast(res.toast);

  if (res.chainHook) {
    const chained = runStoryHookFlow(res.chainHook, res.chainPayload || {}, afterCallback);
    if (chained) return;
  }

  if (res.resumeTravel && typeof afterCallback === 'function') {
    afterCallback(res);
    return;
  }

  if (res.openBuildingId !== undefined) {
    gameState.openBuildingId = res.openBuildingId;
  }
  if (res.nextStage) {
    switchStage(res.nextStage);
  }
  if (res.volumeCompletionScroll) {
    openVolumeCompletionScrollModal(res.volumeCompletionScroll);
  }
  afterCallback?.(res);
}

function executeMatchedStoryHook(hook, afterCallback = null) {
  const sceneSpec = {
    ...hook.sceneSpec,
    ageContext: {
      year: gameState.world.year,
      scenarioId: gameState.scenarioId,
      careerTier: gameState.careerTier
    }
  };
  playCue('bronze_zheng_gong');
  launchInWorldCutscene(sceneSpec, (choiceId, examChoiceId) => {
    activeCutsceneSession = null;
    const res = hook.onChoice(choiceId, examChoiceId);
    if (res?.launchDuel) {
      gameState.pendingStoryDuel = {
        onDuelComplete: res.onDuelComplete,
        afterCallback
      };
      gameState.activeDuel = createStoryDuelSession(res.launchDuel);
      playCue('war_drum_muster');
      switchStage('duel');
      return;
    }
    handleStoryHookOutcome(res, afterCallback);
  });
}

function runStoryHookFlow(hookType, payload = {}, afterCallback = null) {
  const hook = dispatchStoryHook(hookType, gameState, payload);
  if (!hook?.matched) {
    afterCallback?.(null);
    return false;
  }
  executeMatchedStoryHook(hook, afterCallback);
  return true;
}

function openDeckBuilderModal(initialMode = 'martial') {
  let draftMode = initialMode === 'debate' ? 'debate' : 'martial';

  const getInitialSets = (m) => {
    const saved = gameState.deckLoadout?.[m];
    const defaultReg = DUEL_CARDS.filter((c) => c.mode === m && c.tier === 'regular').slice(0, 7).map((c) => c.id);
    const defaultTrp = DUEL_CARDS.filter((c) => c.mode === m && c.tier === 'trump').slice(0, 2).map((c) => c.id);
    return {
      regSet: new Set(saved?.regular?.length === 7 ? saved.regular : defaultReg),
      trpSet: new Set(saved?.trump?.length === 2 ? saved.trump : defaultTrp)
    };
  };

  let { regSet, trpSet } = getInitialSets(draftMode);

  const renderDeckModal = () => {
    openModal(renderDeckBuilderModalHtml(draftMode, regSet, trpSet));
    const card = document.getElementById('scroll-modal-card');

    card.querySelectorAll('[data-deck-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftMode = btn.dataset.deckMode;
        ({ regSet, trpSet } = getInitialSets(draftMode));
        renderDeckModal();
      });
    });

    card.querySelectorAll('[data-toggle-reg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.toggleReg;
        if (regSet.has(cid)) regSet.delete(cid);
        else if (regSet.size < 7) regSet.add(cid);
        else showToast('常备招式上限为七式，请先卸下一式再选。');
        renderDeckModal();
      });
    });

    card.querySelectorAll('[data-toggle-trp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.toggleTrp;
        if (trpSet.has(cid)) trpSet.delete(cid);
        else if (trpSet.size < 2) trpSet.add(cid);
        else showToast('压箱绝技上限为二式，请先卸下一式再选。');
        renderDeckModal();
      });
    });

    card.querySelector('#btn-save-deck-loadout')?.addEventListener('click', () => {
      const res = configurePlayerDuelDeck(gameState, draftMode, {
        regular: [...regSet],
        trump: [...trpSet]
      });
      if (!res.ok) return showToast(res.reason);
      triggerAutoSave();
      playCue('bamboo_slip_tick');
      document.getElementById('scroll-modal-backdrop').classList.add('hidden');
      showToast(res.narrative);
      if (activeStage === 'duel') renderCurrentStage();
    });
  };

  renderDeckModal();
}

function syncCabinetScrollHint() {
  const cab = typeof document !== 'undefined' ? document.getElementById('lacquer-cabinet') : null;
  const body = typeof document !== 'undefined' ? document.getElementById('cabinet-body') : null;
  if (!cab || !body) return;
  const hasMore = body.scrollHeight - body.scrollTop - body.clientHeight > 8;
  cab.classList.toggle('has-more-below', hasMore);
}

function openCabinetTab(tabName) {
  if (!gameState) return;
  const vis = resolveHudVisibility(gameState.prologue, gameState.careerTier, isDevMode);
  const allowed = vis.unlockedCabinetTabs.length ? vis.unlockedCabinetTabs : ['character', 'pouch', 'save'];
  activeCabinetTab = allowed.includes(tabName) ? tabName : allowed[0];

  const cab = document.getElementById('lacquer-cabinet');
  if (cab) cab.classList.remove('collapsed');
  const toggleBtn = document.getElementById('btn-cabinet-toggle');
  if (toggleBtn) toggleBtn.textContent = '合匣';
  document.querySelectorAll('.cab-tab').forEach((t) => {
    const isAct = t.dataset.tab === activeCabinetTab;
    t.classList.toggle('active', isAct);
    t.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });
  const body = document.getElementById('cabinet-body');
  if (body) body.scrollTop = 0;
  playCue('bamboo_slip_tick');
  renderCabinetBody();
}

function showGoldenSealUnlockModal(charId) {
  const ch = gameState?.roster?.characters?.[charId]
    || CHRONICLE_CHARACTERS.find((c) => c.id === charId);
  if (!ch) return;
  playCue('bronze_zheng_gong');
  openModal(renderGoldenSealUnlockModalHtml(ch, manifestIndex, {
    year: gameState?.world?.year || 1126,
    scenarioId: gameState?.scenarioId || '1126_jingkang',
    careerTier: gameState?.careerTier || 2
  }));
}

function openPouchModal({
  initialCategory = 'all',
  selectedItemId = null,
  giftTargetId = null
} = {}) {
  if (!gameState) return;
  ensurePouchState(gameState);
  markPouchSeen(gameState);
  updateTopPlaque();

  let activeCat = initialCategory;
  let pickedId = selectedItemId;

  const renderPouchModal = () => {
    const giftTargetChar = giftTargetId
      ? (gameState.roster?.characters?.[giftTargetId] || gameState.retinue?.members?.[giftTargetId] || null)
      : null;
    openModal(renderPouchModalHtml(gameState, {
      activeCategory: activeCat,
      selectedItemId: pickedId,
      giftTargetChar,
      manifestIndex,
      ageContext: { year: gameState.world.year, scenarioId: gameState.scenarioId, careerTier: gameState.careerTier }
    }));
    const card = document.getElementById('scroll-modal-card');
    if (!card) return;

    card.querySelectorAll('[data-pouch-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        activeCat = b.dataset.pouchCat;
        pickedId = null;
        playCue('bamboo_slip_tick');
        renderPouchModal();
      });
    });
    card.querySelectorAll('[data-pouch-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        pickedId = b.dataset.pouchPick;
        playCue('bamboo_slip_tick');
        renderPouchModal();
      });
    });
    card.querySelectorAll('[data-pouch-equip]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = equipTreasure(gameState, b.dataset.pouchEquip);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        triggerAutoSave();
        updateTopPlaque();
        renderPouchModal();
        if (!document.getElementById('lacquer-cabinet')?.classList.contains('collapsed')) renderCabinetBody();
      });
    });
    card.querySelectorAll('[data-pouch-unequip]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = unequipTreasure(gameState, b.dataset.pouchUnequip);
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        triggerAutoSave();
        renderPouchModal();
        if (!document.getElementById('lacquer-cabinet')?.classList.contains('collapsed')) renderCabinetBody();
      });
    });
    card.querySelectorAll('[data-pouch-study]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = studyManualTreasure(gameState, b.dataset.pouchStudy);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        pickedId = null;
        triggerAutoSave();
        renderPouchModal();
        if (!document.getElementById('lacquer-cabinet')?.classList.contains('collapsed')) renderCabinetBody();
      });
    });
    card.querySelectorAll('[data-pouch-consume]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = consumeMedicineTreasure(gameState, b.dataset.pouchConsume);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        pickedId = null;
        triggerAutoSave();
        updateTopPlaque();
        renderPouchModal();
      });
    });
    card.querySelectorAll('[data-pouch-turnin]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = turnInTalismanForMerit(gameState, b.dataset.pouchTurnin);
        playCue(res.ok ? 'war_drum_muster' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        pickedId = null;
        triggerAutoSave();
        renderPouchModal();
      });
    });
    card.querySelectorAll('[data-pouch-sell]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = sellTreasureAtMarket(gameState, b.dataset.pouchSell);
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        pickedId = null;
        triggerAutoSave();
        updateTopPlaque();
        pulseHudElement('hud-ledger', 'hud-delta-pulse');
        renderPouchModal();
      });
    });
    card.querySelectorAll('[data-pouch-gift]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = giftTreasureToCharacter(gameState, giftTargetId, b.dataset.pouchGift);
        if (!res.ok) return showToast(res.reason);
        metaProfile = loadMetaProfile();
        triggerAutoSave();
        playCue(res.accepted ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(`${res.narrative} ${res.reactionLine || ''}`);
        pickedId = null;
        if (res.goldenSealUnlocked) {
          showGoldenSealUnlockModal(giftTargetId);
        } else {
          renderPouchModal();
        }
        if (activeStage === 'settlement') renderCurrentStage();
      });
    });
  };

  renderPouchModal();
}

function openGiftPouchModal(targetId) {
  openPouchModal({ initialCategory: 'all', giftTargetId: targetId });
}

function openMarketShopModal({ mode = 'buy', selectedItemId = null } = {}) {
  if (!gameState) return;
  let shopMode = mode;
  let pickedId = selectedItemId;
  const nodeId = gameState.world?.playerLocation?.nodeId || 'kaifeng';

  const renderShopModal = () => {
    openModal(renderMarketShopModalHtml(gameState, nodeId, { mode: shopMode, selectedItemId: pickedId }));
    const card = document.getElementById('scroll-modal-card');
    if (!card) return;

    card.querySelectorAll('[data-shop-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        shopMode = b.dataset.shopMode;
        pickedId = null;
        playCue('bamboo_slip_tick');
        renderShopModal();
      });
    });
    card.querySelectorAll('[data-shop-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        pickedId = b.dataset.shopPick;
        playCue('bamboo_slip_tick');
        renderShopModal();
      });
    });
    card.querySelectorAll('[data-shop-buy]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = buyTreasureAtMarket(gameState, nodeId, b.dataset.shopBuy);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        triggerAutoSave();
        updateTopPlaque();
        pulseHudElement('hud-ledger', 'hud-delta-pulse');
        renderShopModal();
      });
    });
    card.querySelectorAll('[data-shop-sell]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = sellTreasureAtMarket(gameState, b.dataset.shopSell);
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        pickedId = null;
        triggerAutoSave();
        updateTopPlaque();
        pulseHudElement('hud-ledger', 'hud-delta-pulse');
        renderShopModal();
      });
    });
  };

  renderShopModal();
}

function openCompendiumModal(initialFilter = 'all') {
  let activeFilter = initialFilter;
  const renderCompModal = () => {
    metaProfile = loadMetaProfile();
    const isRunActive = Boolean(
      gameState &&
      activeStage !== 'title' &&
      activeStage !== 'intro' &&
      activeStage !== 'induction'
    );
    const playerChar = isRunActive ? (gameState?.roster?.characters?.[gameState.playerId] || null) : null;
    const playerCode = playerChar ? resolveCharacterAffinityCode(playerChar) : 5;
    openModal(renderCompendiumModalHtml(metaProfile, manifestIndex, {
      playerAffinityCode: playerCode,
      filter: activeFilter,
      runCharacters: isRunActive ? (gameState?.roster?.characters || null) : null,
      playerId: isRunActive ? gameState.playerId : null
    }));
    const card = document.getElementById('scroll-modal-card');
    card?.querySelectorAll('[data-comp-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        activeFilter = b.dataset.compFilter;
        playCue('bamboo_slip_tick');
        renderCompModal();
      });
    });
  };
  renderCompModal();
}

function openDossierModal({ canSaveCurrent = false } = {}) {
  let currentBackupStr = '';
  if (canSaveCurrent && gameState) {
    try {
      const savedAuto = saveGameToSlot(null, 'auto', gameState, buildLiveSaveSummary(gameState));
      currentBackupStr = savedAuto.envelope;
    } catch {
      currentBackupStr = '';
    }
  }
  openModal(renderDossierBookModalHtml(listSaveSlots(), { canSaveCurrent, currentBackupStr }));

  const card = document.getElementById('scroll-modal-card');
  card.querySelectorAll('[data-slot-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slotId = btn.dataset.slotSave;
      saveGameToSlot(null, slotId, gameState, buildLiveSaveSummary(gameState));
      playCue('bamboo_slip_tick');
      showToast('当前行旅已封存入卷。');
      openDossierModal({ canSaveCurrent });
    });
  });

  card.querySelectorAll('[data-slot-load]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = loadGameFromSlot(null, btn.dataset.slotLoad);
      if (!res.ok) return showToast(res.error);
      gameState = restoreGameStateFromSnapshot(res.data);
      document.getElementById('scroll-modal-backdrop').classList.add('hidden');
      document.getElementById('lacquer-cabinet').classList.add('collapsed');
      worldCanvas.centerOnNode(gameState.world.playerLocation.nodeId);
      const nextStage = gameState.prologue && gameState.prologue.act !== 'completed' && gameState.prologue.act !== 'title'
        ? 'prologue'
        : 'settlement';
      switchStage(nextStage);
      playCue('bronze_zheng_gong');
      showToast(`已展卷续玩：${res.summary?.heroName || ''}驻于${res.summary?.nodeName || '州府'}。`);
    });
  });

  card.querySelector('#btn-dossier-raw-load')?.addEventListener('click', () => {
    const raw = card.querySelector('#dossier-raw-textarea')?.value || '';
    const res = deserializeSaveV1(raw);
    if (!res.ok) return showToast(res.error);
    gameState = restoreGameStateFromSnapshot(res.data);
    document.getElementById('scroll-modal-backdrop').classList.add('hidden');
    worldCanvas.centerOnNode(gameState.world.playerLocation.nodeId);
    switchStage('settlement');
    showToast('拓本卷宗已无损载入。');
  });
}

function dismissNodeFloatCard() {
  const card = document.getElementById('world-node-float');
  if (card) card.classList.add('hidden');
  if (worldCanvas) {
    worldCanvas.selectedNodeId = null;
    worldCanvas.setHighlightedRoute([]);
  }
}

function positionNodeFloatNearNode(nodeId) {
  const card = document.getElementById('world-node-float');
  if (!card || card.classList.contains('hidden') || !nodeId || !worldCanvas || !gameState) return;
  const node = gameState.world.nodes[nodeId];
  if (!node) return;
  const stageEl = document.getElementById('stage-world');
  const vw = stageEl?.clientWidth || window.innerWidth || 1280;
  const vh = stageEl?.clientHeight || (window.innerHeight - 44) || 676;
  const screenPos = worldCanvas.worldToScreen(node.x, node.y);
  const cardW = card.offsetWidth || 248;
  const cardH = card.offsetHeight || 224;
  const place = computeNodeFloatPlacement(
    screenPos,
    { width: cardW, height: cardH },
    { width: vw, height: vh },
    worldCanvas.lastLabelBoxes
  );
  card.style.left = `${place.left}px`;
  card.style.top = `${place.top}px`;
  card.style.right = 'auto';
}

function renderNodeFloatCard(nodeId) {
  const card = document.getElementById('world-node-float');
  if (!nodeId) {
    dismissNodeFloatCard();
    return;
  }
  const node = gameState.world.nodes[nodeId];
  const nodeDef = NODE_MAP[nodeId] || node;
  const hereId = gameState.world.playerLocation.nodeId;
  const lockInfo = isNodeUnlockedInCampaign(gameState, nodeId);
  if (!lockInfo.unlocked) {
    worldCanvas.selectedNodeId = nodeId;
    worldCanvas.setHighlightedRoute([]);
    const pureName = resolveNodeMapName(nodeDef, gameState.scenarioId) || node.name;
    const subAdmin = resolveNodeAdminTitle(nodeDef, gameState.scenarioId);
    const banner = resolveNodeSceneBannerSrc(node, manifestIndex);
    card.classList.remove('hidden');
    card.innerHTML = `
      <div class="node-dossier-card is-fogged is-sealed-volume">
        <div class="node-dossier-banner">
          <img class="node-dossier-banner-img" src="${escapeHtml(banner)}" alt="${escapeHtml(pureName)}" />
          <div class="node-dossier-scrim"></div>
          <span class="node-fog-seal">云雾封卷</span>
          <div class="node-dossier-head">
            <span class="node-faction-chop" style="background:#6c7573;">封</span>
            <div class="node-dossier-titles">
              <strong class="node-dossier-title">${escapeHtml(pureName)}</strong>
              ${subAdmin ? `<span class="node-dossier-admin">${escapeHtml(subAdmin)}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="node-dossier-body">
          <p class="node-dossier-poetic">此城归属「<strong>${escapeHtml(lockInfo.requiredVolumeTitle || '后卷疆域')}</strong>」，待本卷大戏尘埃落定后云开启封。</p>
          <div class="node-dossier-actions">
            <button type="button" class="song-btn song-btn-sm node-dossier-cta" id="btn-dismiss-sealed-node">合笺</button>
          </div>
        </div>
      </div>
    `;
    attachSilkFallbackHandlers(card);
    positionNodeFloatNearNode(nodeId);
    card.querySelector('#btn-dismiss-sealed-node')?.addEventListener('click', () => dismissNodeFloatCard());
    return;
  }

  const intelView = getNodeIntelView(gameState.world, gameState.intel, nodeId, {
    careerTier: gameState.careerTier,
    playerNodeId: hereId
  });
  const isHere = hereId === nodeId;
  const route = isHere ? null : planShortestRoute(hereId, nodeId, gameState.world, gameState.chronicle);
  worldCanvas.selectedNodeId = nodeId;
  worldCanvas.setHighlightedRoute(route ? route.path : []);
  const poetic = resolveNodePoeticNote(nodeDef, gameState.scenarioId, node.prosperity);
  const governorChar = intelView.visibility !== 'fog' && node.governorId
    ? (gameState.roster?.characters?.[node.governorId] || null)
    : null;

  card.classList.remove('hidden');
  card.innerHTML = renderSongWorldNodeDossierHtml({
    node,
    adminTitle: resolveNodeAdminTitle(nodeDef, gameState.scenarioId),
    scenarioId: gameState.scenarioId,
    poeticNote: poetic,
    intelView,
    route,
    currentStamina: gameState.stamina,
    currentPurse: gameState.ledger.personalPurse,
    governorChar,
    sceneBannerSrc: resolveNodeSceneBannerSrc(node, manifestIndex),
    isHere,
    manifestIndex,
    formatCurrencyFn: formatSongCurrency
  });
  attachSilkFallbackHandlers(card);

  positionNodeFloatNearNode(nodeId);

  if (isHere) {
    card.querySelector('#btn-enter-node')?.addEventListener('click', () => {
      gameState.openBuildingId = null;
      switchStage('settlement');
    });
  } else {
    card.querySelector('#btn-travel-node')?.addEventListener('click', () => runTravelToNode(nodeId));
  }
}

/**
 * SPEC-140: 大地图 requestAnimationFrame 连续样条策马行脚与路途实景剧场
 * - 常态单日 ~1050ms，快马疾行 ~320ms（倍速仅加速奔行，绝不跳过正史路途锚点）
 * - 命中正史锚点（road_midpoint）或 5 类荒野奇遇（wilderness_encounter）即于当前坐标勒马切入全屏四通道实景舞台，演毕归原位续行余程
 */
function runTravelToNode(targetNodeId) {
  clearActiveTravelTimer(true);
  const lockInfo = isNodeUnlockedInCampaign(gameState, targetNodeId);
  if (!lockInfo.unlocked) {
    showToast(`此城尚在云雾封卷之中，须至「${lockInfo.requiredVolumeTitle || '后卷'}」方可启程前往。`);
    return;
  }
  const fromId = gameState.world.playerLocation.nodeId;
  const route = planShortestRoute(fromId, targetNodeId, gameState.world, gameState.chronicle);
  if (!route.path || route.path.length < 2) return;

  document.getElementById('world-node-float')?.classList.add('hidden');
  document.getElementById('chronicle-toast')?.classList.add('hidden');
  worldCanvas.setHighlightedRoute(route.path);
  gameState.world.playerLocation.inTransit = true;

  const NORMAL_DAY_MS = 1050;
  const FAST_DAY_MS = 320;
  const ARRIVAL_PAUSE_MS = 360;
  const firstSegTotalDays = Math.max(1, route.segments[0]?.days || 1);

  const travelState = {
    active: true,
    route: route.path,
    segmentIndex: 0,
    segmentTotalDays: firstSegTotalDays,
    daysRemainingInSegment: firstSegTotalDays,
    stamina: gameState.stamina,
    silver: gameState.ledger.personalPurse,
    maxEncounters: 1,
    encounterCount: 0
  };

  const session = {
    targetNodeId,
    route,
    travelState,
    segIndex: 0,
    dayInSeg: 0,
    dayProgress: 0,
    elapsedDays: 0,
    basePhaseIndex: gameState.world.phaseIndex || 0,
    isFastGallop: false,
    bobPhase: 0,
    lastFrameTs: 0,
    midpointCheckedBySeg: {},
    encounterTriggeredOnTrip: false,
    paused: false,
    destroyed: false
  };
  activeTravelSession = session;

  const mountOrUpdateBanner = () => {
    const stageWorldEl = document.getElementById('stage-world');
    if (!stageWorldEl) return;
    let bannerEl = document.getElementById('world-travel-banner');
    if (!bannerEl) {
      bannerEl = document.createElement('div');
      bannerEl.id = 'world-travel-banner';
      bannerEl.className = 'world-travel-banner';
      stageWorldEl.appendChild(bannerEl);
    }
    const destDef = NODE_MAP[targetNodeId] || gameState.world.nodes[targetNodeId];
    const destName = resolveNodeMapName(destDef, gameState.scenarioId) || gameState.world.nodes[targetNodeId]?.name || targetNodeId;
    bannerEl.innerHTML = `
      <span>驿路策马赴 <strong>${escapeHtml(destName)}</strong> · 第 ${Math.min(route.totalDays, session.elapsedDays + 1)} / ${route.totalDays} 日</span>
      <button class="song-btn song-btn-gold song-btn-sm" id="btn-fast-finish-travel">${session.isFastGallop ? '缓辔而行' : '快马疾行'}</button>
    `;
    bannerEl.querySelector('#btn-fast-finish-travel')?.addEventListener('click', () => {
      session.isFastGallop = !session.isFastGallop;
      playCue('bamboo_slip_tick');
      mountOrUpdateBanner();
    });
  };

  const finalizeArrival = () => {
    if (session.destroyed) return;
    clearActiveTravelTimer(true);
    gameState.openBuildingId = null;
    gameState.stamina = Math.max(20, travelState.stamina);
    gameState.ledger.personalPurse = roundSongGuan(travelState.silver);
    gameState.year = gameState.world.year;
    gameState.world.playerLocation.nodeId = targetNodeId;
    gameState.world.playerLocation.inTransit = false;

    worldCanvas.centerOnNode(targetNodeId);
    updateTopPlaque();
    worldCanvas.render(gameState);

    const arrivalHook = dispatchStoryHook('node_first_arrival', gameState, { nodeId: targetNodeId });
    if (arrivalHook?.matched) {
      executeMatchedStoryHook(arrivalHook);
      return;
    }

    triggerAutoSave();
    renderNodeFloatCard(targetNodeId);
    playCue('bamboo_slip_tick');
    showToast(`经 ${Math.max(1, session.elapsedDays)} 日驿路跋涉，已抵 ${gameState.world.nodes[targetNodeId].name}。`);
    switchStage('settlement');
  };

  const resumeFromRoadDrama = () => {
    if (session.destroyed) return;
    travelState.silver = roundSongGuan(gameState.ledger.personalPurse);
    travelState.stamina = Math.max(15, gameState.stamina);
    gameState.world.playerLocation.inTransit = true;
    switchStage('world');
    worldCanvas.setHighlightedRoute(route.path);
    const segDays = Math.max(1, route.segments[session.segIndex]?.days || 1);
    const curRatio = Math.min(1, (session.dayInSeg + session.dayProgress) / segDays);
    const curPt = computeContinuousTravelPoint(route.path, route.segments, session.segIndex, curRatio);
    worldCanvas.setTravelProgressMarker({ ...curPt, bobPhase: session.bobPhase });
    mountOrUpdateBanner();
    session.paused = false;
    session.lastFrameTs = 0;
    if (travelState.active) {
      activeTravelRafId = requestAnimationFrame(tick);
    } else {
      activeTravelTimeoutId = setTimeout(finalizeArrival, ARRIVAL_PAUSE_MS);
    }
  };

  const tick = (ts) => {
    if (session.destroyed || session.paused || activeStage !== 'world') {
      activeTravelRafId = null;
      return;
    }
    const dt = session.lastFrameTs ? Math.min(64, Math.max(8, ts - session.lastFrameTs)) : 16;
    session.lastFrameTs = ts;

    const segDays = Math.max(1, route.segments[session.segIndex]?.days || 1);
    const dayDurationMs = session.isFastGallop ? FAST_DAY_MS : NORMAL_DAY_MS;
    session.dayProgress += dt / dayDurationMs;
    session.bobPhase += dt * (session.isFastGallop ? 0.028 : 0.015);

    const clampedDayFrac = Math.min(1, session.dayProgress);
    const intraSegRatio = Math.min(1, (session.dayInSeg + clampedDayFrac) / segDays);
    const pt = computeContinuousTravelPoint(route.path, route.segments, session.segIndex, intraSegRatio);

    // 时辰随策马里程平滑流转（晨曦 -> 午时 -> 暮色 -> 子夜）
    const visualPhaseIdx = Math.min(3, Math.floor(Math.min(0.999, clampedDayFrac) * 4));
    if (gameState.world.phaseIndex !== visualPhaseIdx) {
      gameState.world.phaseIndex = visualPhaseIdx;
      gameState.world.phase = ['dawn', 'day', 'dusk', 'night'][visualPhaseIdx];
      updateTopPlaque();
    }

    worldCanvas.gentleFollowWorldPoint(pt.wx, pt.wy, 0.055);
    worldCanvas.setTravelProgressMarker({ ...pt, bobPhase: session.bobPhase });

    // 半程确定性编年史路途锚点（如 1126 磁相道吉倩三百八十众拦路，倍速不可跳过）
    if (intraSegRatio >= 0.5 && !session.midpointCheckedBySeg[session.segIndex]) {
      session.midpointCheckedBySeg[session.segIndex] = true;
      const midHook = dispatchStoryHook('road_midpoint', gameState, {
        fromId: pt.fromId,
        toId: pt.toId,
        segIndex: session.segIndex,
        intraSegRatio,
        route
      });
      if (midHook?.matched) {
        session.paused = true;
        session.encounterTriggeredOnTrip = true;
        travelState.maxEncounters = 0;
        activeTravelRafId = null;
        document.getElementById('world-travel-banner')?.remove();
        executeMatchedStoryHook(midHook, () => resumeFromRoadDrama());
        return;
      }
    }

    // 完结一日真实消耗与日程结算
    if (session.dayProgress >= 1) {
      session.dayProgress = 0;
      session.elapsedDays += 1;
      gameState.world.phaseIndex = session.basePhaseIndex;
      gameState.world.phase = ['dawn', 'day', 'dusk', 'night'][session.basePhaseIndex];
      const segIdxBefore = travelState.segmentIndex || 0;
      const hasUpcomingMidpoint = hasPendingRoadMidpointArc(
        gameState,
        travelState.route[segIdxBefore],
        travelState.route[Math.min(travelState.route.length - 1, segIdxBefore + 1)]
      );
      travelState.maxEncounters = (session.encounterTriggeredOnTrip || hasUpcomingMidpoint) ? 0 : 1;
      const res = stepTravelOneDay(gameState.world, travelState, Math.random, gameState.intel);
      session.basePhaseIndex = gameState.world.phaseIndex;
      gameState.stamina = Math.max(10, travelState.stamina);
      gameState.ledger.personalPurse = roundSongGuan(travelState.silver);
      tickLivingChronicleDays(1);
      renderWorldChronicleStrip();
      playCue('bamboo_slip_tick');
      updateTopPlaque();

      if (res.microSiteEncounter) {
        session.paused = true;
        session.encounterTriggeredOnTrip = true;
        activeTravelRafId = null;
        document.getElementById('world-travel-banner')?.remove();
        if (travelState.segmentIndex > segIdxBefore) {
          session.segIndex = travelState.segmentIndex;
          session.dayInSeg = 0;
        } else {
          session.dayInSeg = Math.min(segDays - 1, session.dayInSeg + 1);
        }
        const remDays = Math.max(1, route.totalDays - session.elapsedDays);
        const wildHook = dispatchStoryHook('wilderness_encounter', gameState, {
          encounter: res.microSiteEncounter,
          fromId: pt.fromId,
          toId: targetNodeId,
          remainingDays: remDays
        });
        if (wildHook?.matched) {
          executeMatchedStoryHook(wildHook, () => {
            if (res.pausedForRest) {
              gameState.stamina = Math.min(100, Math.max(gameState.stamina, travelState.stamina + 35));
            }
            resumeFromRoadDrama();
          });
          return;
        }
      }

      if (!travelState.active || res.arrived) {
        const endPt = computeContinuousTravelPoint(route.path, route.segments, route.path.length - 2, 1);
        worldCanvas.setTravelProgressMarker({ ...endPt, bobPhase: 0 });
        mountOrUpdateBanner();
        activeTravelRafId = null;
        activeTravelTimeoutId = setTimeout(finalizeArrival, ARRIVAL_PAUSE_MS);
        return;
      }

      if (travelState.segmentIndex > segIdxBefore) {
        session.segIndex = travelState.segmentIndex;
        session.dayInSeg = 0;
      } else {
        session.dayInSeg += 1;
      }
      mountOrUpdateBanner();
    }

    activeTravelRafId = requestAnimationFrame(tick);
  };

  const startPt = computeContinuousTravelPoint(route.path, route.segments, 0, 0);
  worldCanvas.setTravelProgressMarker({ ...startPt, bobPhase: 0 });
  mountOrUpdateBanner();
  activeTravelRafId = requestAnimationFrame(tick);
}

function pickContextualBattleTemplate(nodeId) {
  if (nodeId === 'huangtiandang' || nodeId === 'yuezhou_water') return 'huangtiandang_river';
  if (nodeId === 'xiangyang' || nodeId === 'luoyang') return 'xiangyang_siege';
  if (nodeId === 'taihang_camp') return 'xianren_mountain_pass';
  return 'frozen_yellow_river';
}

function pickContextualDuelPreset(nodeId) {
  if (nodeId === 'linan') {
    const hasMoqi = (gameState.leverageBag || []).some((c) => !c.consumed && c.targetId === 'moqi_xie');
    return hasMoqi ? 'debate_moqi' : 'debate_qin';
  }
  return 'martial_ice';
}

function buildInductionRenderState() {
  metaProfile = loadMetaProfile();
  const rosterPack = resolveProtagonistRosterForScenario(inductionDraftState.scenarioId, metaProfile);
  const playableHeroes = rosterPack.playable;
  const eraRoster = rosterPack.allEraHeroes;
  if (!eraRoster.some((h) => h.id === inductionDraftState.selectedHeroId)) {
    inductionDraftState.selectedHeroId = playableHeroes[0]?.id || 'yue_fei';
  }
  const previewCustomChar = createCustomCharacter({
    name: inductionDraftState.customDraft.name || '沈清秋',
    courtesy: inductionDraftState.customDraft.courtesy || '霜华',
    gender: inductionDraftState.customDraft.gender,
    originTrait: inductionDraftState.customDraft.originTrait,
    aspiration: inductionDraftState.customDraft.aspiration,
    homeNodeId: inductionDraftState.customDraft.homeNodeId,
    portraitId: inductionDraftState.customDraft.portraitId,
    aptitudeFocus: inductionDraftState.aptitudeFocus
  });
  return {
    ...inductionDraftState,
    metaProfile,
    playableHeroes,
    eraRoster,
    previewCustomChar,
    worldNodesById: gameState?.world?.nodes || {}
  };
}

function renderCurrentStage() {
  updateTopPlaque();
  const liveCabEl = typeof document !== 'undefined' ? document.getElementById('lacquer-cabinet') : null;
  if (liveCabEl && !liveCabEl.classList.contains('collapsed') && gameState) {
    renderCabinetBody();
  }
  if (activeStage === 'intro') {
    const introBeats = TAIKOU_INTRO_REEL_BEATS.length >= 5 ? TAIKOU_INTRO_REEL_BEATS : null;
    preloadIntroReelImages(introBeats || undefined);
    renderIntroReel(document.getElementById('stage-title'), manifestIndex, {
      advanceIntro: () => {
        if (activeStage !== 'intro') return;
        const total = introBeats ? introBeats.length : 1;
        if (introReelIndex + 1 < total) {
          introReelIndex += 1;
          renderCurrentStage();
        } else {
          switchStage('title');
        }
      },
      skipIntro: () => {
        clearIntroAutoTimer();
        clearTaikouIntroTimer();
        switchStage('title');
      }
    }, introReelIndex, introBeats);
  } else if (activeStage === 'title') {
    const launchFullTangyinPrologue = () => {
      activeCutsceneSession = null;
      gameState = createInitialGameState('1126_jingkang', 'yue_fei', null, {
        startInPrologue: true,
        campaignMode: 'yuefei_chronicle',
        volumeId: 'vol1_jingkang_snow'
      });
      pendingActCommit = null;
      syncPrologueTimeline('cottage_dawn', true);
      worldCanvas.centerOnNode('xiangzhou');
      switchStage('prologue');
    };
    const openChronicleStartChoiceModal = () => {
      openModal(renderChronicleStartChoiceModalHtml());
      const card = document.getElementById('scroll-modal-card');
      const closeBackdrop = () => document.getElementById('scroll-modal-backdrop')?.classList.add('hidden');
      card?.querySelector('[data-close-chronicle-entry]')?.addEventListener('click', () => {
        playCue('bamboo_slip_tick');
        closeBackdrop();
      });
      card?.querySelectorAll('[data-chronicle-entry]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.chronicleEntry;
          closeBackdrop();
          playCue('bronze_zheng_gong');
          if (mode === 'vol1_direct') {
            startVolumeOneDirectAction();
          } else {
            launchFullTangyinPrologue();
          }
        });
      });
    };
    renderTitleScroll(document.getElementById('stage-title'), manifestIndex, {
      startStoryPrologue: () => {
        ensureAmbientAudioAwakened();
        playCue('bamboo_slip_tick');
        openChronicleStartChoiceModal();
      },
      openSaveLoadModal: () => {
        ensureAmbientAudioAwakened();
        openDossierModal({ canSaveCurrent: false });
      },
      openEraSelectModal: () => {
        ensureAmbientAudioAwakened();
        activeCutsceneSession = null;
        openScenarioStartModal();
      }
    });

    const menuEl = document.querySelector('#stage-title .title-ink-menu');
    if (menuEl && !menuEl.querySelector('#btn-title-compendium')) {
      metaProfile = loadMetaProfile();
      const compBtn = document.createElement('button');
      compBtn.className = 'title-ink-item';
      compBtn.id = 'btn-title-compendium';
      compBtn.innerHTML = `<span class="ink-item-dot"></span><span class="ink-item-label">群英宝鉴</span>`;
      compBtn.addEventListener('click', () => {
        ensureAmbientAudioAwakened();
        openCompendiumModal();
      });
      menuEl.appendChild(compBtn);
    }
  } else if (activeStage === 'induction') {
    if (activeCutsceneSession) {
      renderInWorldCutsceneStage(
        document.getElementById('stage-induction'),
        activeCutsceneSession.sceneSpec,
        activeCutsceneSession.beatIndex,
        manifestIndex,
        {
          nextBeat: () => {
            if (!activeCutsceneSession) return;
            playCue('bamboo_slip_tick');
            if (activeCutsceneSession.beatIndex + 1 < activeCutsceneSession.sceneSpec.beats.length) {
              activeCutsceneSession.beatIndex += 1;
              renderCurrentStage();
            } else {
              const curSpec = activeCutsceneSession.sceneSpec;
              const done = activeCutsceneSession.onComplete;
              activeCutsceneSession = null;
              done?.(curSpec?._branchChoiceId || 'default', curSpec?._examChoiceId || null);
            }
          },
          finishCutscene: (choiceId) => {
            if (!activeCutsceneSession) return;
            const curSpec = activeCutsceneSession.sceneSpec;
            const curBeat = curSpec?.beats?.[activeCutsceneSession.beatIndex];
            if (choiceId === 'default' && curBeat?.kind !== 'choice') {
              const nextChoiceIdx = (curSpec?.beats || []).findIndex(
                (b, bi) => bi >= activeCutsceneSession.beatIndex && b.kind === 'choice'
              );
              if (nextChoiceIdx > activeCutsceneSession.beatIndex) {
                activeCutsceneSession.beatIndex = nextChoiceIdx;
                playCue('bamboo_slip_tick');
                renderCurrentStage();
                return;
              }
            }
            if (curBeat?.branchPrompt) {
              const picked = (curBeat.choices || []).find((c) => c.id === choiceId);
              curSpec._branchChoiceId = choiceId;
              curSpec._examChoiceId = choiceId;
              curSpec._branchReply = picked?.reply || '';
              curSpec._branchFollowup = picked?.followup || '';
              activeCutsceneSession.beatIndex = Math.min(curSpec.beats.length - 1, activeCutsceneSession.beatIndex + 1);
              playCue('bamboo_slip_tick');
              renderCurrentStage();
              return;
            }
            const resolvedChoice = choiceId === 'default' ? (curSpec?._branchChoiceId || 'default') : choiceId;
            const examId = curSpec?._examChoiceId || null;
            const done = activeCutsceneSession.onComplete;
            activeCutsceneSession = null;
            playCue('war_drum_muster');
            done?.(resolvedChoice, examId);
          }
        }
      );
      return;
    }

    renderInductionScrollView(document.getElementById('stage-induction'), buildInductionRenderState(), manifestIndex, {
      backToTitle: () => switchStage('title'),
      backToEraStep: () => {
        inductionDraftState.step = 'era';
        inductionDraftState.tabMode = 'historical';
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      openCompendium: () => openCompendiumModal(),
      selectEra: (scId) => {
        inductionDraftState.scenarioId = scId;
        inductionDraftState.customDraft.homeNodeId = scId === '1126_jingkang' ? 'kaifeng' : 'linan';
        inductionDraftState.step = 'hero';
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      selectTab: (tab) => {
        inductionDraftState.tabMode = tab;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      selectHero: (heroId) => {
        inductionDraftState.selectedHeroId = heroId;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      selectFocus: (focusId) => {
        inductionDraftState.aptitudeFocus = focusId;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      selectYueStart: (mode) => {
        inductionDraftState.yueStartMode = mode;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      toggleCompanionGuide: () => {
        inductionDraftState.companionGuide = !inductionDraftState.companionGuide;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      updateCustomDraft: (patch) => {
        Object.assign(inductionDraftState.customDraft, patch);
        renderCurrentStage();
      },
      launchSelectedCareer: (latestName, latestCourtesy) => {
        if (typeof latestName === 'string' && latestName.trim()) {
          inductionDraftState.customDraft.name = latestName.trim();
        }
        if (typeof latestCourtesy === 'string' && latestCourtesy.trim()) {
          inductionDraftState.customDraft.courtesy = latestCourtesy.trim();
        }

        const isCustom = inductionDraftState.tabMode === 'custom';
        if (!isCustom) {
          const playableNow = resolvePlayableProtagonistsForScenario(inductionDraftState.scenarioId, metaProfile);
          const unlockedSet = new Set(playableNow.map((h) => h.id));
          if (!unlockedSet.has(inductionDraftState.selectedHeroId)) {
            playCue('gong_deny');
            showToast('此人物尚未于《群英宝鉴》升至「亲爱」金印启封，暂不可化身开局。', 'warn');
            return;
          }
        }
        const isPrologueHero1126 = !isCustom && inductionDraftState.scenarioId === '1126_jingkang' && inductionDraftState.selectedHeroId === 'yue_fei';
        const isStartPrologue = isPrologueHero1126 && inductionDraftState.yueStartMode === 'prologue';
        const isKaifengDirect = isPrologueHero1126 && inductionDraftState.yueStartMode === 'kaifeng_direct';

        let customHero = null;
        if (isCustom) {
          customHero = createCustomCharacter({
            ...inductionDraftState.customDraft,
            aptitudeFocus: inductionDraftState.aptitudeFocus
          });
        }

        gameState = createInitialGameState(
          inductionDraftState.scenarioId,
          inductionDraftState.selectedHeroId,
          customHero,
          {
            startInPrologue: isStartPrologue,
            aptitudeFocus: inductionDraftState.aptitudeFocus,
            startAtKaifengDirect: isKaifengDirect,
            campaignMode: 'free_sandbox'
          }
        );

        triggerAutoSave();
        worldCanvas.centerOnNode(gameState.world.playerLocation.nodeId);

        if (isStartPrologue) {
          pendingActCommit = null;
          syncPrologueTimeline('cottage_dawn', true);
          switchStage('prologue');
          return;
        }

        // 统一走声明式 node_first_arrival 钩子（含直赴汴京白身街市见闻，零硬编码特判）
        const startNodeId = gameState.world.playerLocation.nodeId;
        if (isKaifengDirect && runStoryHookFlow('node_first_arrival', { nodeId: startNodeId })) {
          return;
        }

        // 其他主角或自创角色开启入世首幕剧场（绝不再冰冷空投大地图）
        const playerChar = gameState.roster.characters[gameState.playerId];
        const homeNode = gameState.world.nodes[gameState.world.playerLocation.nodeId];
        const scDef = SCENARIO_DEFS[gameState.scenarioId] || SCENARIO_DEFS['1126_jingkang'];
        if (inductionDraftState.companionGuide) {
          const starterScene = buildInWorldInductionCutscene('starter_career_opening', {
            playerChar,
            nodeName: homeNode?.name || '汴京',
            eraSeal: scDef.eraSeal
          });
          launchInWorldCutscene(starterScene, () => {
            activeCutsceneSession = null;
            switchStage('settlement');
            const homeEntry = resolveNodeEntryLabels(NODE_MAP[homeNode?.id] || homeNode);
            showToast(`${formatEraYear(gameState.world.year)}，${playerChar.name}${homeEntry.enterVerb}入驻${homeNode?.name || '州府'}。`);
          });
        } else {
          playCue('war_drum_muster');
          switchStage('settlement');
          showToast(`${formatEraYear(gameState.world.year)}，${playerChar.name}驻足于${homeNode?.name || '州府'}。`);
        }
      }
    });
  } else if (activeStage === 'prologue') {
    const currentSceneKey = resolvePrologueSceneKey();
    syncPrologueTimeline(currentSceneKey);
    renderPrologueStage(document.getElementById('stage-prologue'), gameState, manifestIndex, {
      mountStageVfx,
      triggerStanceTelegraph: (payload) => {
        activeVfxDirector?.triggerStanceTelegraph?.(payload);
      },
      advanceBeat: () => advancePrologueBeatAction(),
      returnToTangyinHub: () => {
        pendingActCommit = null;
        gameState.prologue.act = 'tangyin_hub';
        gameState.prologue.activeSceneKey = null;
        gameState.prologue.activeOutcomes = [];
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      enterTangyinSpot: (spotId) => {
        pendingActCommit = null;
        const prevLoc = gameState?.prologue?.currentLocation || 'cottage';
        const entered = enterTangyinLocation(gameState.prologue, gameState, spotId);
        if (!entered?.ok) {
          playCue('gong_deny');
          if (entered?.bounced && entered?.gateBounce) {
            gameState.prologue.tangyinGateBounce = entered.gateBounce;
            gameState.prologue.currentLocation = spotId;
            renderCurrentStage();
            return;
          }
          gameState.prologue.currentLocation = prevLoc;
          if (entered?.reason) showToast(entered.reason, 'warn');
          return;
        }
        gameState.prologue.tangyinGateBounce = null;
        if (entered.mode === 'tangyin_interior') {
          playCue('bamboo_slip_tick');
          updateTopPlaque();
          renderCurrentStage();
          return;
        }
        if (entered.mode === 'zhoutong_intro') {
          const yue = gameState.roster.characters[gameState.playerId] || { id: 'yue_fei', name: '岳飞', skills: { martial: 72 } };
          const zhou = gameState.roster.characters.zhou_tong || { id: 'zhou_tong', name: '周同', skills: { martial: 94 } };
          syncPrologueTimeline('zhoutong_intro', true);
          pendingActCommit = () => {
            gameState.prologue.sparPhase = 'combat';
            gameState.activeDuel = createZhouTongMentorDuel(
              { id: yue.id, name: yue.name, stat: yue.skills?.martial || 72 },
              { id: zhou.id, name: zhou.name, stat: zhou.skills?.martial || 94 },
              { teachSignatureTrump: true }
            );
          };
        } else {
          syncPrologueTimeline(entered.sceneKey, true);
          if (entered.returnToInterior) {
            pendingActCommit = () => {
              gameState.prologue.act = 'tangyin_interior';
              gameState.prologue.currentLocation = entered.returnToInterior;
              gameState.prologue.activeSceneKey = null;
              gameState.prologue.activeOutcomes = [];
              triggerAutoSave();
            };
          }
        }
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      dismissTangyinGateBounce: () => {
        if (gameState?.prologue) {
          gameState.prologue.tangyinGateBounce = null;
        }
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      gotoTangyinGateTarget: (targetSpotId) => {
        if (!gameState?.prologue || !targetSpotId) return;
        gameState.prologue.tangyinGateBounce = null;
        const entered = enterTangyinLocation(gameState.prologue, gameState, targetSpotId);
        if (entered?.ok) {
          playCue('bamboo_slip_tick');
          updateTopPlaque();
          renderCurrentStage();
        } else {
          playCue('gong_deny');
          renderCurrentStage();
        }
      },
      receiveMotherCoins: () => {
        const res = receiveMotherCoins(gameState.prologue, gameState);
        playCue('copper_coin_clink');
        updateTopPlaque();
        return res;
      },
      advanceBeatAfterCoins: () => {
        const currentBeat = getCurrentBeat(prologueTimeline);
        if (currentBeat?.id === 'mother_stitch_coins') {
          const step = advanceTimelineBeat(prologueTimeline);
          prologueTimeline = step.cursor;
          renderCurrentStage();
        }
      },
      buyTangyinGood: (itemId) => {
        const res = buyTangyinMarketGoods(gameState.prologue, gameState, itemId);
        playCue(res.ok ? 'bronze_zheng_gong' : 'gong_deny');
        if (!res.ok) showToast(res.reason, 'warn');
        else triggerAutoSave();
        updateTopPlaque();
        renderCurrentStage();
      },
      handleTangyinSandboxAct: (actId, meta = {}) => {
        const p = gameState.prologue;
        if (actId === 'leave-tangyin-bldg') {
          p.openMarketShelf = false;
          p.act = 'tangyin_hub';
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'toggle-tangyin-shelf') {
          p.openMarketShelf = !p.openMarketShelf;
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'close-tangyin-shelf') {
          p.openMarketShelf = false;
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'open-tangyin-gift' && meta.charId) {
          openGiftPouchModal(meta.charId);
          return;
        }
        if (actId === 'start-zhoutong-trial') {
          const hero = gameState.roster.characters[gameState.playerId] || { id: 'yue_fei', name: '岳飞', skills: { martial: 76 } };
          const zhou = gameState.roster.characters.zhou_tong || { id: 'zhou_tong', name: '周同', skills: { martial: 94 } };
          p.act = 'zhoutong_sparring';
          p.sparPhase = 'intro';
          p.activeSceneKey = 'zhoutong_intro';
          syncPrologueTimeline('zhoutong_intro', true);
          pendingActCommit = () => {
            p.sparPhase = 'combat';
            gameState.activeDuel = createZhouTongMentorDuel(
              { id: hero.id, name: hero.name, stat: hero.skills?.martial || 76 },
              { id: zhou.id, name: zhou.name, stat: zhou.skills?.martial || 94 },
              { teachSignatureTrump: true }
            );
          };
          playCue('war_drum_muster');
          renderCurrentStage();
          return;
        }
        if (actId === 'entrust-white-wax-spear') {
          p.act = 'scene_active';
          p.activeSceneKey = 'zhoutong_spear_entrust';
          syncPrologueTimeline('zhoutong_spear_entrust', true);
          playCue('bronze_zheng_gong');
          renderCurrentStage();
          return;
        }
        if (actId === 'start-market-incident') {
          p.openMarketShelf = false;
          p.act = 'scene_active';
          p.activeSceneKey = 'tangyin_market';
          syncPrologueTimeline('tangyin_market', true);
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'start-coal-escort' || actId === 'smithy_charcoal_commission') {
          if (p.flags?.smithyCommissionDone || p.flags?.coalEscortDone) {
            playCue('gong_deny');
            showToast('太行押运硬焦炭委办已经办妥。', 'warn');
            return;
          }
          if ((Number(gameState.stamina) || 0) < 18) {
            playCue('gong_deny');
            showToast('气力已乏，请先回岳家茅舍饮热姜汤安歇，或往杏林药铺煎药调理。', 'warn');
            return;
          }
          p.openMarketShelf = false;
          p.act = 'scene_active';
          p.activeSceneKey = 'tangyin_coal_escort';
          syncPrologueTimeline('tangyin_coal_escort', true);
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'start-herb-gather' || actId === 'clinic_herb_commission') {
          if (p.flags?.clinicCommissionDone || p.flags?.herbGatherDone) {
            playCue('gong_deny');
            showToast('雪坡采掘柴胡寒草委办已经办妥。', 'warn');
            return;
          }
          if ((Number(gameState.stamina) || 0) < 16) {
            playCue('gong_deny');
            showToast('气力已乏，请先回岳家茅舍饮热姜汤安歇，或往杏林药铺煎药调理。', 'warn');
            return;
          }
          p.openMarketShelf = false;
          p.act = 'scene_active';
          p.activeSceneKey = 'tangyin_herb_gather';
          syncPrologueTimeline('tangyin_herb_gather', true);
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (actId === 'sandbox-read-edict') {
          startEdictReading(p, gameState);
          syncPrologueTimeline('edict_dusk', true);
          playCue('bronze_zheng_gong');
          updateTopPlaque();
          renderCurrentStage();
          return;
        }
        if (actId === 'sandbox-start-tattoo') {
          p.act = 'scene_active';
          p.activeSceneKey = 'tattoo_night';
          p.tattooStep = 'tattoo';
          if (gameState.world) {
            gameState.world.phaseIndex = 3;
            gameState.world.phase = 'night';
            gameState.world.timeOfDay = 'night';
          }
          syncPrologueTimeline('tattoo_night', true);
          playCue('bronze_zheng_gong');
          updateTopPlaque();
          renderCurrentStage();
          return;
        }
        const res = runTangyinSandboxAction(p, gameState, actId, meta);
        playCue(res.ok ? 'bronze_zheng_gong' : 'gong_deny');
        if (!res.ok) {
          showToast(res.reason, 'warn');
        } else {
          triggerAutoSave();
          if (
            gameState.world?.phase === 'night' &&
            p.currentLocation &&
            p.currentLocation !== 'cottage' &&
            p.currentLocation !== 'tavern'
          ) {
            p.openMarketShelf = false;
            p.act = 'tangyin_hub';
            showToast('暮鼓敲罢、天色已入子夜，铺面打烊；且往老酒肆听风声或回岳家茅舍安歇。');
          }
        }
        updateTopPlaque();
        renderCurrentStage();
      },
      chooseCottage: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = advanceCottageChoice(gameState.prologue, gameState, choiceId);
        gameState.prologue.act = 'cottage_dawn';
        gameState.prologue.activeSceneKey = 'cottage_dawn';
        gameState.prologue.activeOutcomes = [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '「黄河若破，汤阴哪还有安稳灶台——我练枪，先护住娘和这方乡邻。」',
          picked?.followup || '「护家与护国原是一回事，去周老先生草堂把下盘扎稳，莫负这身力气。」'
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = res.outcomes || [];
          triggerAutoSave();
        };
        playCue('bamboo_slip_tick');
        renderCurrentStage();
        if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      },
      chooseCottageVisit: (choiceId) => {
        const res = resolveCottageInteraction(gameState.prologue, gameState, choiceId);
        gameState.prologue.act = res.nextAct || 'tangyin_hub';
        gameState.prologue.activeSceneKey = res.sceneKey || null;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      chooseVillageDay1: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = resolveVillageDay1Chat(gameState.prologue, gameState, choiceId);
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(prologueTimeline, choiceId, picked?.reply || '', '');
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
        };
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      chooseSaltSleep: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = completeSaltDeliveryAndSleep(gameState.prologue, gameState, choiceId, { advanceDays: false });
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '',
          picked?.followup || '「这碗热汤喝完便早些歇下罢。」'
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (gameState.world) {
            gameState.world.day = Math.max(4, (gameState.world.day || 1) + 3);
            gameState.world.totalDaysElapsed = (gameState.world.totalDaysElapsed || 0) + 3;
            gameState.world.phaseIndex = 0;
            gameState.world.phase = 'dawn';
          }
        };
        playCue('bronze_zheng_gong');
        renderCurrentStage();
      },
      chooseSpearEntrust: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = completeSpearEntrustment(gameState.prologue, gameState, choiceId, { advanceToDusk: false });
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '',
          picked?.followup || '「枪可护一家，亦可护一国。去城门看看风色罢。」'
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (gameState.world) {
            gameState.world.phaseIndex = 2;
            gameState.world.phase = 'dusk';
          }
        };
        playCue('bronze_zheng_gong');
        renderCurrentStage();
      },
      chooseRefugee: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = resolveRefugeeTalk(gameState.prologue, gameState, choiceId, { advanceToNoon: false });
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(prologueTimeline, choiceId, picked?.reply || '', '');
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (gameState.world && gameState.prologue.flags?.deliveredSalt) {
            gameState.world.phaseIndex = 1;
            gameState.world.phase = 'day';
          }
        };
        playCue('bamboo_slip_tick');
        renderCurrentStage();
        if (choiceId === 'share_coins') pulseHudElement('hud-ledger', 'hud-delta-pulse');
      },
      playSparMove: (move, meta = {}) => {
        const duel = gameState.activeDuel;
        if (!duel || duel.status !== 'active' || isAnimatingClash || duel.pendingExchange) return;
        let ex = null;
        try {
          isAnimatingClash = true;
          const oppPick = duel.mentorSteps
            ? null
            : { cardId: duel.opponent.deck.regular[duel.round % duel.opponent.deck.regular.length] };
          ex = playDuelExchange(duel, move, oppPick);
        } catch {
          isAnimatingClash = false;
          return;
        }
        if (ex.countered && duel.mentorSteps) {
          const player = gameState.roster.characters[gameState.playerId];
          if (player?.skills) player.skills.martial = Math.min(120, (player.skills.martial || 72) + 3);
        }
        playCue(ex.completed ? 'bronze_zheng_gong' : 'blade_cavalry_clash');

        const stageEl = document.getElementById('zhoutong-clash-stage');
        const leftEl = document.getElementById('fighter-left');
        const rightEl = document.getElementById('fighter-right');
        const cv = ex.clashVisual || {
          attackerSide: ex.countered ? 'left' : 'right',
          stanceTag: ex.countered ? (meta.stanceTag || 'fierce') : (ex.opponentStanceTag || 'fierce'),
          moveName: ex.countered ? (meta.moveName || ex.playerCard) : (ex.opponentCard || '反击'),
          heavyImpact: Boolean(ex.completed || !ex.countered),
          impactText: ex.countered ? '破招！' : '被破势！'
        };
        const idleClasses = ['actor-breathe', 'fighter-telegraph-fierce', 'fighter-telegraph-steady', 'fighter-telegraph-feint'];
        leftEl?.classList.remove(...idleClasses);
        rightEl?.classList.remove(...idleClasses);
        void leftEl?.offsetWidth;
        if (cv.attackerSide === 'left') {
          leftEl?.classList.add('fighter-lunge-right');
          rightEl?.classList.add('fighter-recoil');
        } else {
          rightEl?.classList.add('fighter-lunge-left');
          leftEl?.classList.add('fighter-recoil-left');
        }
        triggerScreenShake(stageEl, cv.isSignature || cv.heavyImpact ? 'heavy' : 'light');
        if (cv.isSignature) {
          playCue('bronze_zheng_gong');
          triggerSkillCutInBanner(stageEl, cv);
        }
        activeVfxDirector?.triggerClash({
          attackerSide: cv.attackerSide,
          stanceTag: cv.stanceTag,
          vfxProfile: cv.vfxProfile,
          artSrc: cv.artSrc,
          isSignature: Boolean(cv.isSignature),
          moveName: cv.moveName,
          countered: ex.countered,
          heavyImpact: cv.heavyImpact,
          impactText: cv.impactText
        });

        setTimeout(() => {
          isAnimatingClash = false;
          if (duel.mentorSteps) duel.pendingExchange = ex;
          renderCurrentStage();
        }, cv.isSignature ? 1120 : 660);
      },
      continueSparExchange: () => {
        const duel = gameState.activeDuel;
        const ex = duel?.pendingExchange;
        if (!duel || !ex) return;
        const playerChar = gameState.roster.characters[gameState.playerId];
        if (ex.signatureTaughtCardId) {
          if (gameState.unlockedCards instanceof Set) gameState.unlockedCards.add(ex.signatureTaughtCardId);
          else if (Array.isArray(gameState.unlockedCards) && !gameState.unlockedCards.includes(ex.signatureTaughtCardId)) {
            gameState.unlockedCards.push(ex.signatureTaughtCardId);
          }
          if (playerChar) {
            if (playerChar.unlockedDuelCards instanceof Set) playerChar.unlockedDuelCards.add(ex.signatureTaughtCardId);
            else playerChar.unlockedDuelCards = new Set([...(playerChar.unlockedDuelCards || []), ex.signatureTaughtCardId]);
          }
        }
        duel.pendingExchange = null;
        if (ex.completed) {
          const taughtTrump = Boolean(duel.teachSignatureTrump);
          gameState.activeDuel = null;
          gameState.prologue.cabinetUnlocked = true;
          gameState.prologue.flags = gameState.prologue.flags || {};
          gameState.prologue.flags.zhouTongCleared = true;
          const oldRenown = gameState.prologue.villageRenown || 0;
          gameState.prologue.villageRenown = oldRenown + 25;
          const curMartial = playerChar?.skills?.martial || 78;
          gameState.prologue.pendingGrowthScroll = {
            title: taughtTrump ? '宗师亲传绝技 · 试枪破关' : '草堂试枪既毕 · 收获入卷',
            subtitle: '',
            transitions: [
              { label: '师门绝技', before: '白蜡初式', after: taughtTrump ? '《沥泉龙吟斩旗》' : '三势贯通', tone: 'cinnabar' },
              { label: '武艺修为', before: `${Math.max(66, curMartial - 6)}`, after: `${curMartial}`, tone: 'gold' },
              { label: '汤阴乡望', before: `${oldRenown}`, after: `${gameState.prologue.villageRenown}`, tone: 'jade' }
            ]
          };
          gameState.prologue.act = 'zhoutong_sparring';
          gameState.prologue.sparPhase = 'outro';
          gameState.prologue.activeSceneKey = 'zhoutong_outro';
          gameState.prologue.activeOutcomes = [
            { label: taughtTrump ? '习得绝技《沥泉龙吟斩旗》' : '悟得三招枪意', tone: 'gold' },
            { label: '乡望 +25 · 书匣已启', tone: 'jade' }
          ];
          syncPrologueTimeline('zhoutong_outro', true);
          pendingActCommit = () => {
            gameState.prologue.sparPhase = 'done';
            gameState.prologue.act = 'tangyin_hub';
            gameState.prologue.activeSceneKey = null;
            gameState.prologue.activeOutcomes = [];
            if (!gameState.prologue.taikouSandbox && gameState.world && (gameState.world.phaseIndex || 0) < 1) {
              gameState.world.phaseIndex = 1;
              gameState.world.phase = 'day';
            }
            triggerAutoSave();
          };
          playCue('bronze_zheng_gong');
          renderCurrentStage();
          pulseHudElement('btn-cabinet-toggle', 'hud-unlock-pulse');
        } else {
          playCue('bamboo_slip_tick');
          renderCurrentStage();
        }
      },
      chooseMarket: (pathId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === pathId);
        if (pathId === 'reason') {
          gameState.prologue.act = 'scene_active';
          gameState.prologue.activeSceneKey = 'market_reason_inspect';
          syncPrologueTimeline('market_reason_inspect', true);
          playCue('bamboo_slip_tick');
          renderCurrentStage();
          return;
        }
        if (pathId === 'spear') {
          const yue = gameState.roster.characters.yue_fei || { id: 'yue_fei', name: '岳飞', skills: { martial: 72 } };
          gameState.prologue.act = 'market_duel';
          gameState.prologue.activeSceneKey = null;
          gameState.activeDuel = createStorySkirmishDuel('market_bailiff', {
            id: yue.id,
            name: yue.name,
            stat: yue.skills?.martial || 72
          }, { unlockedTrumps: getUnlockedMartialTrumps(gameState) });
          playCue('war_drum_muster');
          renderCurrentStage();
          return;
        }
        const res = resolveTangyinMarketChoice(gameState.prologue, gameState, pathId, { advanceToDusk: false });
        gameState.prologue.act = 'scene_active';
        gameState.prologue.activeSceneKey = 'tangyin_market';
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          pathId,
          picked?.reply || '',
          res.summary
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (!gameState.prologue.taikouSandbox && gameState.world) {
            gameState.world.phaseIndex = 2;
            gameState.world.phase = 'dusk';
          }
        };
        playCue('bamboo_slip_tick');
        renderCurrentStage();
        if (pathId === 'silver') pulseHudElement('hud-ledger', 'hud-delta-pulse');
      },
      chooseMarketProof: (proofId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === proofId);
        const res = resolveTangyinMarketChoice(gameState.prologue, gameState, 'reason', { proofId, advanceToDusk: false });
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(prologueTimeline, proofId, picked?.reply || '', res.summary);
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (!gameState.prologue.taikouSandbox && gameState.world) {
            gameState.world.phaseIndex = 2;
            gameState.world.phase = 'dusk';
          }
        };
        playCue('bronze_zheng_gong');
        updateTopPlaque();
        renderCurrentStage();
      },
      finishMarketDuel: () => {
        const won = gameState.activeDuel?.winner === 'player';
        gameState.activeDuel = null;
        const res = resolveTangyinMarketChoice(gameState.prologue, gameState, 'spear', { duelWon: won, advanceToDusk: false });
        const aftermathKey = won ? 'market_duel_aftermath_win' : 'market_duel_aftermath_loss';
        gameState.prologue.act = 'scene_active';
        gameState.prologue.activeSceneKey = aftermathKey;
        gameState.prologue.activeOutcomes = res.outcomes || [];
        syncPrologueTimeline(aftermathKey, true);
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (!gameState.prologue.taikouSandbox && gameState.world) {
            gameState.world.phaseIndex = 2;
            gameState.world.phase = 'dusk';
          }
        };
        playCue('bronze_zheng_gong');
        updateTopPlaque();
        renderCurrentStage();
      },
      toggleTangyinWorkshop: (open) => {
        gameState.prologue.workshopOpen = Boolean(open);
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      dismissGrowthScroll: () => {
        gameState.prologue.pendingGrowthScroll = null;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      applyPrologueUpgrade: (upgradeId) => {
        const res = applyPrologueSelfUpgrade(gameState.prologue, gameState, upgradeId);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.ok ? res.summary : res.reason);
        renderCurrentStage();
      },
      buildVillageProject: (projectId) => {
        const res = buildTangyinVillageProject(gameState.prologue, gameState, projectId);
        playCue(res.ok ? 'war_drum_muster' : 'bamboo_slip_tick');
        showToast(res.ok ? res.summary : res.reason);
        renderCurrentStage();
      },
      exitPrologueDuel: () => {
        gameState.activeDuel = null;
        gameState.prologue.act = 'tangyin_hub';
        gameState.prologue.activeSceneKey = null;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      chooseEdictResolve: (resolveId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === resolveId);
        const res = resolveEdictChoice(gameState.prologue, gameState, resolveId, { advanceToNight: false });
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(prologueTimeline, resolveId, picked?.reply || '', '');
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          if (gameState.world) {
            gameState.world.phaseIndex = 3;
            gameState.world.phase = 'night';
            gameState.world.timeOfDay = 'night';
          }
          triggerAutoSave();
          updateTopPlaque();
        };
        playCue('bronze_zheng_gong');
        updateTopPlaque();
        renderCurrentStage();
      },
      chooseCoalEscort: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = resolveTangyinCommissionChoice(gameState.prologue, gameState, 'smithy_charcoal_commission', choiceId);
        if (!res.ok) {
          playCue('gong_deny');
          showToast(res.reason, 'warn');
          return;
        }
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '',
          picked?.followup || ''
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          triggerAutoSave();
          if (gameState.world?.phase === 'night') {
            showToast('暮鼓敲罢、天色已入子夜，铺面打烊；且往老酒肆听风声或回岳家茅舍安歇。');
          }
        };
        playCue('bronze_zheng_gong');
        updateTopPlaque();
        renderCurrentStage();
      },
      chooseHerbGather: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = resolveTangyinCommissionChoice(gameState.prologue, gameState, 'clinic_herb_commission', choiceId);
        if (!res.ok) {
          playCue('gong_deny');
          showToast(res.reason, 'warn');
          return;
        }
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '',
          picked?.followup || ''
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_hub';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          triggerAutoSave();
          if (gameState.world?.phase === 'night') {
            showToast('暮鼓敲罢、天色已入子夜，铺面打烊；且往老酒肆听风声或回岳家茅舍安歇。');
          }
        };
        playCue('bronze_zheng_gong');
        updateTopPlaque();
        renderCurrentStage();
      },
      chooseMotherSaltReply: (choiceId) => {
        const beat = getCurrentBeat(prologueTimeline);
        const picked = (beat?.choices || []).find((c) => c.id === choiceId);
        const res = completeMotherSaltReply(gameState.prologue, gameState, choiceId);
        gameState.prologue.activeOutcomes = res.outcomes || [];
        const chosen = selectTimelineChoice(
          prologueTimeline,
          choiceId,
          picked?.reply || '',
          picked?.followup || ''
        );
        prologueTimeline = chosen.cursor;
        pendingActCommit = () => {
          gameState.prologue.act = 'tangyin_interior';
          gameState.prologue.currentLocation = 'cottage';
          gameState.prologue.activeSceneKey = null;
          gameState.prologue.activeOutcomes = [];
          triggerAutoSave();
        };
        playCue('bamboo_slip_tick');
        updateTopPlaque();
        renderCurrentStage();
      },
      inscribeTattooStep: () => {
        if (tattooNeedleLocked) return;
        const prevIdx = gameState.prologue.tattooRitualIndex || 0;
        if (prevIdx >= 4) return;
        tattooNeedleLocked = true;
        if (tattooNeedleTimer) clearTimeout(tattooNeedleTimer);
        tattooNeedleTimer = setTimeout(() => {
          tattooNeedleLocked = false;
          tattooNeedleTimer = null;
        }, 420);
        const stepMeta = TATTOO_RITUAL_STEPS[prevIdx] || TATTOO_RITUAL_STEPS[0];
        advanceTattooRitualStep(gameState.prologue);
        playCue(stepMeta.sfxCue || 'bamboo_slip_tick');
        triggerScreenShake(document.getElementById('stage-prologue'), prevIdx === 3 ? 'heavy' : 'light');
        renderCurrentStage();
      },
      departTangyin: () => {
        pendingActCommit = null;
        tattooNeedleLocked = false;
        if (tattooNeedleTimer) {
          clearTimeout(tattooNeedleTimer);
          tattooNeedleTimer = null;
        }
        finishTattooAndStartFarewell(gameState.prologue, gameState);
        syncPrologueTimeline('tangyin_dawn_farewell', true);
        pendingActCommit = () => {
          const res = completePrologueToChapterOne(gameState.prologue, gameState);
          triggerAutoSave();
          playCue('war_drum_muster');
          switchStage('world');
          worldCanvas.frameVolumeFocus(gameState);
          worldCanvas.setHighlightedRoute(['xiangzhou', res.suggestedTargetNodeId]);
          renderNodeFloatCard(res.suggestedTargetNodeId);
          showToast(res.narrative);
        };
        playCue('bamboo_slip_tick');
        updateTopPlaque();
        renderCurrentStage();
      },
      skipPrologue: () => {
        pendingActCommit = null;
        gameState.activeDuel = null;
        const res = skipPrologueToWorld(gameState.prologue, gameState);
        triggerAutoSave();
        playCue('war_drum_muster');
        switchStage('world');
        worldCanvas.frameVolumeFocus(gameState);
        worldCanvas.setHighlightedRoute(['xiangzhou', res.suggestedTargetNodeId]);
        renderNodeFloatCard(res.suggestedTargetNodeId);
        showToast('已别相州汤阴，前方汴京东京留守司正待投效。');
      }
    }, prologueTimeline);
  } else if (activeStage === 'world') {
    worldCanvas.render(gameState);
    renderWorldChronicleStrip();
  } else if (activeStage === 'settlement') {
    renderSettlementView(document.getElementById('stage-settlement'), gameState, manifestIndex, {
      advancePhase: () => {
        const evts = advancePhase(gameState.world, 1, gameState.intel);
        if (evts.some((e) => e.type === 'day_rolled')) {
          tickLivingChronicleDays(1);
        }
        if (evts.some((e) => e.type === 'month_rolled')) {
          publishMonthlyDibao(gameState.world, gameState.intel);
          applySeasonalTide(gameState.world);
          settleDelegatedIncome(gameState.ledger);
        }
        playCue('bamboo_slip_tick');
        renderCurrentStage();
        showToast(`光阴流转，已是${PHASE_LABELS[gameState.world.phase]}。`);
      },
      restResidence: () => {
        const res = restAtResidence(gameState);
        tickLivingChronicleDays(1);
        triggerAutoSave();
        playCue('bronze_zheng_gong');
        renderCurrentStage();
        showToast(res.narrative);
      },
      retinueTalk: (memberId) => {
        const dlgSpec = getRetinueDialogueForCurrentStage(gameState, memberId);
        if (!dlgSpec) {
          showToast('该同袍暂未归帐。');
          return;
        }
        const memberRec = gameState.retinue?.members?.[memberId];
        if (memberRec) {
          memberRec.talkCount = (memberRec.talkCount || 0) + 1;
          memberRec.loyalty = Math.min(100, (memberRec.loyalty || 80) + 2);
        }
        playCue('bamboo_slip_tick');
        launchInWorldCutscene({
          ...dlgSpec,
          ageContext: {
            year: gameState.world.year,
            scenarioId: gameState.scenarioId,
            careerTier: gameState.careerTier
          }
        }, () => {
          activeCutsceneSession = null;
          triggerAutoSave();
          switchStage('settlement');
        });
      },
      retinueSpar: (memberId) => {
        const def = RETINUE_ROSTER_DEFS[memberId];
        if (!def) return;
        const player = gameState.roster.characters[gameState.playerId];
        const saved = gameState.deckLoadout?.martial;
        const reg = saved?.regular?.length === 7
          ? saved.regular
          : DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'regular').slice(0, 7).map((c) => c.id);
        const trp = saved?.trump?.length === 2
          ? saved.trump
          : DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'trump').slice(0, 2).map((c) => c.id);
        gameState.activeDuel = createDuelSession({
          mode: 'martial',
          fieldId: 'kaifeng_drill_yard',
          title: `同袍校场切磋 · ${def.name}`,
          resolutionMode: 'spoils',
          player: { id: player.id, name: player.name, stat: player.skills?.martial || 74 },
          opponent: { id: def.id, name: def.name, stat: def.sparStat || 74 },
          playerDeck: { regular: reg, trump: trp },
          opponentDeck: { regular: reg.slice(0, 5), trump: [] }
        });
        if (def.portraitId) gameState.activeDuel.opponent.portraitId = def.portraitId;
        playCue('war_drum_muster');
        switchStage('duel');
      },
      retinueAssign: (memberId, taskId) => {
        const res = assignRetinueAssistance(gameState, memberId, taskId);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      reliefOutskirts: () => {
        const res = reliefOutskirtsWithPersonalPurse(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        if (res.ok) pulseHudElement('hud-ledger', 'hud-delta-pulse');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      openMonthlyCouncil: () => {
        const councilSpec = buildMonthlyCouncilSceneSpec(gameState);
        if (!councilSpec) {
          showToast('距下一次朔日大帐评定尚有数日。');
          return;
        }
        playCue('war_drum_muster');
        launchInWorldCutscene({
          ...councilSpec,
          ageContext: {
            year: gameState.world.year,
            scenarioId: gameState.scenarioId,
            careerTier: gameState.careerTier
          }
        }, (choiceId) => {
          activeCutsceneSession = null;
          const res = resolveMonthlyCouncilOutcome(gameState, choiceId);
          triggerAutoSave();
          showToast(res.narrative || '朔日大帐军令已领受！');
          if (res.launchBattleTemplate) {
            startBattlePreset(res.launchBattleTemplate);
            switchStage('battle');
          } else {
            switchStage('settlement');
          }
        });
      },
      openDeckBuilder: () => openDeckBuilderModal('martial'),
      openDossier: () => openDossierModal({ canSaveCurrent: true }),
      devCycleNodeProsperity: () => {
        if (!isDevMode) return;
        const nid = gameState.world.playerLocation.nodeId;
        const cur = gameState.world.nodes[nid].prosperity;
        const next = PROSPERITY_STATES[(PROSPERITY_STATES.indexOf(cur) + 1) % PROSPERITY_STATES.length];
        transitionNodeProsperity(gameState.world, nid, next, '研发调试切换');
        renderCurrentStage();
        showToast(`${gameState.world.nodes[nid].name} 气象已变：${PROSPERITY_POETIC_NOTES[next]}`);
      },
      enterContextualBattle: () => {
        const nid = gameState.world.playerLocation.nodeId;
        startBattlePreset(pickContextualBattleTemplate(nid));
        switchStage('battle');
      },
      enterRoomMartialSpar: () => {
        startDuelPreset('drill_spar');
        switchStage('duel');
      },
      enterRoomDebate: () => {
        const nid = gameState.world.playerLocation.nodeId;
        const debateMeta = resolveDebatePresetForScenario(gameState.scenarioId, nid);
        startDuelPreset(debateMeta.presetId);
        switchStage('duel');
      },
      openCabinetTab,
      switchStage,
      visitBuilding: (bldgId) => {
        gameState.gateBouncePrompt = null;
        const res = visitBuilding(gameState, bldgId);
        if (res.bounced) {
          gameState.openBuildingId = null;
          if (res.entryBehavior === 'trigger_story_then_bounce' && res.gateStoryHook) {
            playCue('bronze_zheng_gong');
            const fired = runStoryHookFlow(res.gateStoryHook.hookType, {
              nodeId: gameState.world.playerLocation.nodeId,
              ...(res.gateStoryHook.payload || {})
            });
            if (fired) return;
          }
          gameState.gateBouncePrompt = {
            building: res.building,
            access: res.access
          };
          playCue('gong_deny');
          renderCurrentStage();
          return;
        }
        if (res.ok) {
          gameState.openBuildingId = bldgId;
          if (res.interiorStoryHook?.hookType) {
            playCue('bronze_zheng_gong');
            const fired = runStoryHookFlow(res.interiorStoryHook.hookType, {
              nodeId: gameState.world.playerLocation.nodeId,
              buildingId: bldgId,
              ...(res.interiorStoryHook.payload || {})
            });
            if (fired) return;
          }
        }
        playCue(res.capturedLeverage ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        if (!res.ok || res.capturedLeverage) {
          showToast(res.narrative || res.reason);
        }
        renderCurrentStage();
        if (!document.getElementById('lacquer-cabinet').classList.contains('collapsed')) renderCabinetBody();
      },
      leaveBuilding: () => {
        gameState.openBuildingId = null;
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      triggerStoryHook: (hookType, payload = {}) => {
        gameState.openBuildingId = null;
        const matched = runStoryHookFlow(hookType, {
          nodeId: gameState.world.playerLocation.nodeId,
          ...payload
        });
        if (!matched) {
          showToast('此时尚无须触发之专程大戏。');
          renderCurrentStage();
        }
      },
      drinkGroundWine: () => {
        const res = drinkTavernGroundWine(gameState);
        playCue('bamboo_slip_tick');
        showToast(res.narrative);
        updateTopPlaque();
        renderCurrentStage();
      },
      tryAscendUpperFloor: () => {
        const res = tryAscendLuxuryUpperFloor(gameState);
        if (res.bouncedAtStairs) {
          gameState.openBuildingId = null;
          gameState.gateBouncePrompt = {
            building: { id: 'pleasure_pavilion', name: '二楼珠帘雅阁' },
            access: res.access
          };
          playCue('gong_deny');
          showToast(res.narrative);
          renderCurrentStage();
          return;
        }
        playCue('bamboo_slip_tick');
        showToast(res.narrative);
        renderCurrentStage();
      },
      presentGateToken: () => {
        gameState.gateBouncePrompt = null;
        const res = presentTokenAtYamenGate(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        if (res.ok) {
          gameState.openBuildingId = 'barracks';
        }
        renderCurrentStage();
      },
      inquireVenue: () => {
        playCue('bamboo_slip_tick');
        const tier = gameState.careerTier || 1;
        showToast(
          tier <= 1
            ? '值守押司低声提醒：「白身欲入行伍，城西防务校场日夜招军验艺；若结交名士或有讨贼功状，更受统制器重。」'
            : '幕僚奉茶言道：「须先在军营完成本管统制分派的巡哨实务，立功方得主帅破格召见。」'
        );
      },
      scoutHostile: () => {
        const res = scoutHostileNode(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      alliedBarracksEndorse: () => {
        const res = earnAlliedBarracksEndorsement(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        updateTopPlaque();
        renderCurrentStage();
      },
      alliedJointDefense: () => {
        const res = coordinateAlliedJointDefense(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        updateTopPlaque();
        renderCurrentStage();
      },
      // SPEC-148: 大地图重返汤阴故里设施交互（data-act="tangyin-hometown-act"）
      tangyinHometownAct: (hact) => {
        const res = runTangyinHometownFacilityAction(gameState, hact);
        playCue(res.ok ? 'bronze_zheng_gong' : 'gong_deny');
        showToast(res.narrative || res.reason, res.ok ? 'info' : 'warn');
        updateTopPlaque();
        renderCurrentStage();
      },
      acquireInfiltrationPass: () => {
        const res = acquireHostileInfiltrationPass(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        updateTopPlaque();
        renderCurrentStage();
      },
      sabotageHostileCamp: () => {
        const res = sabotageHostileCampWithPass(gameState);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        if (res.ok) {
          gameState.openBuildingId = null;
        }
        updateTopPlaque();
        renderCurrentStage();
      },
      attendCouncil: (topic) => {
        const res = attendYamenCouncil(gameState, topic);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      conductTrade: (tradeKind) => {
        const res = conductMarketTrade(gameState, tradeKind);
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      openMarketShop: () => openMarketShopModal({ mode: 'buy' }),
      openGiftPouch: (cid) => openGiftPouchModal(cid),
      runNightlife: (nlId) => {
        const res = runNightlifeAction(gameState, nlId, { targetNodeId: 'kaifeng' });
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      buyTavern: () => {
        const res = acquirePropertyOrOffice(gameState, gameState.world.playerLocation.nodeId, 'pleasure_pavilion', 1200);
        showToast(res.ok ? '已盘下酒楼，此后客商与权贵风声尽归耳目。' : res.reason);
        renderCurrentStage();
      },
      upgradeTavern: () => {
        const res = upgradeSettlementBuilding(gameState, gameState.world.playerLocation.nodeId, 'pleasure_pavilion');
        showToast(`酒楼修缮一新（第 ${res.level} 阶），往来豪客更众。`);
        renderCurrentStage();
      },
      collectWiretap: () => {
        const res = collectPassiveTavernIntel(gameState);
        showToast(res.intercepted.length ? res.intercepted[0].note : '近来酒肆平静，尚无异闻。');
        renderCurrentStage();
      },
      interactChar: (cid, actType) => {
        const res = interactWithCharacter(
          { roster: gameState.roster, unlockedCards: gameState.unlockedCards },
          gameState.playerId,
          cid,
          actType,
          { amount: 400, deed: '城中仗义援手' }
        );
        if (res.accepted && res.relationTier) {
          const cardStep = recordCharacterCardTier(null, cid, actType === 'bribe_gold' ? Math.min(4, res.relationTier) : res.relationTier);
          metaProfile = cardStep.meta;
          if (cardStep.newlyUnlockedProtagonist || res.goldenSealUnlocked) {
            showGoldenSealUnlockModal(cid);
          }
        }
        const tierSuffix = res.tierUp ? `（关系升阶：${res.relationLabel} · ${res.relationTier}/5）` : `（当前${res.relationLabel} · ${res.relationTier}/5）`;
        showToast(`${res.message}${tierSuffix}`);
        renderCurrentStage();
      },
      commissionCase: (cid) => {
        try {
          const rec = commissionCaseAtNode(gameState, cid);
          triggerAutoSave();
          playCue('bamboo_slip_tick');
          showToast(`已领受差遣文书：「${rec.title}」，请按破局门路亲赴目标州府办理。`);
          renderCurrentStage();
        } catch (err) {
          showToast(err.message);
        }
      },
      execCommissionPath: (cid, pid) => {
        const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
        const cDef = allCases.find((c) => c.id === cid);
        const pDef = cDef?.paths?.find((p) => p.id === pid);
        const hereId = gameState.world.playerLocation.nodeId;
        if (pDef && pDef.encounterSceneId === 'fengling_scout_encounter' && hereId === pDef.targetNodeId) {
          const playerChar = gameState.roster.characters[gameState.playerId];
          const wangChar = gameState.roster.characters.wang_yan || { id: 'wang_yan', name: '王彦', portraitId: 'hero_wang_yan' };
          const encScene = buildInWorldInductionCutscene('fengling_scout_encounter', {
            playerChar,
            allyChar: wangChar
          });
          gameState.openCommissionDrawer = false;
          launchInWorldCutscene(encScene, () => {
            activeCutsceneSession = null;
            gameState.pendingCommissionDuel = { caseId: cid, pathId: pid };
            gameState.activeDuel = createStorySkirmishDuel(pDef.combatPresetId || 'fengling_jin_scout', {
              id: playerChar.id,
              name: playerChar.name,
              stat: playerChar.skills?.martial || 74
            }, { unlockedTrumps: getUnlockedMartialTrumps(gameState) });
            switchStage('duel');
          });
          return;
        }
        const res = executeCommissionPathAtTarget(gameState, cid, pid);
        if (res.ok) triggerAutoSave();
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      reportCommission: (cid) => {
        const res = reportCommissionAtYamen(gameState, cid);
        if (res.ok) {
          triggerAutoSave();
          const hereId = gameState.world.playerLocation.nodeId;
          if (cid === 'case_kaifeng_yellow_river_scout' && hereId === 'kaifeng') {
            const playerChar = gameState.roster.characters[gameState.playerId];
            const zongChar = gameState.roster.characters.zong_ze || { id: 'zong_ze', name: '宗泽', portraitId: 'hero_zong_ze' };
            const debriefScene = buildInWorldInductionCutscene('zongze_debrief_cutscene', {
              playerChar,
              mentorChar: zongChar,
              pathSummary: res.resolvedPathTitle || '探明黄河津渡金骑动向',
              nextMissionTitle: res.nextMainCaseTitle || '筹措汴京河防冬衣与守城粮秣'
            });
            gameState.openBuildingId = null;
            gameState.openCommissionDrawer = false;
            playCue('war_drum_muster');
            launchInWorldCutscene(debriefScene, () => {
              activeCutsceneSession = null;
              switchStage('settlement');
              showToast(res.narrative);
            });
            return;
          }
        }
        playCue(res.ok ? 'war_drum_muster' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCurrentStage();
      },
      focusMapTarget: (targetNodeId) => {
        const hereId = gameState.world.playerLocation.nodeId;
        const locked = !isNodeUnlockedInCampaign(gameState, targetNodeId).unlocked;
        const route = (hereId === targetNodeId || locked) ? [targetNodeId] : planShortestRoute(hereId, targetNodeId, gameState.world, gameState.chronicle).path;
        switchStage('world');
        worldCanvas.centerOnNode(targetNodeId);
        worldCanvas.setHighlightedRoute(locked ? [] : route);
        renderNodeFloatCard(targetNodeId);
      },
      resolveCase: (cid, pid) => {
        acceptSongCase(gameState, cid);
        const res = resolveSongCasePath(gameState, cid, pid);
        showToast(res.ok ? res.pathTitle : res.reason);
        renderCurrentStage();
      }
    }, { isDevMode });
  } else if (activeStage === 'duel') {
    renderDuelView(document.getElementById('stage-duel'), gameState, manifestIndex, {
      mountStageVfx,
      triggerStanceTelegraph: (payload) => {
        activeVfxDirector?.triggerStanceTelegraph?.(payload);
      },
      switchStage,
      exitDuel: () => {
        if (gameState.pendingStoryDuel) {
          const pending = gameState.pendingStoryDuel;
          const winner = gameState.activeDuel?.winner || 'opponent';
          gameState.pendingStoryDuel = null;
          gameState.activeDuel = null;
          const post = pending.onDuelComplete?.({ winner });
          handleStoryHookOutcome(post, pending.afterCallback);
          return;
        }
        gameState.activeDuel = null;
        gameState.pendingCommissionDuel = null;
        gameState.openBuildingId = null;
        switchStage('settlement');
      },
      openDeckBuilder: () => openDeckBuilderModal(gameState.activeDuel?.mode || 'martial'),
      startDuelPreset: (preset) => startDuelPreset(preset),
      playDuelMove: (move, meta = {}) => {
        const s = gameState.activeDuel;
        if (!s || s.status !== 'active' || isAnimatingClash) return;
        const oppCards = s.opponent.deck.regular;
        const oppPick = oppCards[s.round % oppCards.length];
        try {
          isAnimatingClash = true;
          const ex = playDuelExchange(s, move, { cardId: oppPick });
          playCue(ex.leverageDetonated || ex.favorTriggered ? 'bronze_zheng_gong' : 'blade_cavalry_clash');

          const stageEl = document.getElementById('formal-clash-stage');
          const dLeft = document.getElementById('duel-fighter-left');
          const dRight = document.getElementById('duel-fighter-right');
          const idleClasses = ['actor-breathe', 'fighter-telegraph-fierce', 'fighter-telegraph-steady', 'fighter-telegraph-feint'];
          dLeft?.classList.remove(...idleClasses);
          dRight?.classList.remove(...idleClasses);
          void dLeft?.offsetWidth;
          const cv = ex.clashVisual || {
            attackerSide: ex.opponentCountered ? 'right' : 'left',
            stanceTag: ex.opponentCountered ? (ex.opponentStanceTag || 'fierce') : (meta.stanceTag || 'fierce'),
            moveName: ex.opponentCountered ? (ex.opponentCard || '敌势反击') : (meta.moveName || ex.playerCard || '出招'),
            heavyImpact: Boolean(ex.leverageDetonated || ex.favorTriggered || meta.heavyImpact),
            impactText: ex.leverageDetonated ? '铁证击溃！' : (ex.damageToOpponent ? `气势 -${ex.damageToOpponent}` : '')
          };
          if (cv.attackerSide === 'right') {
            dRight?.classList.add('fighter-lunge-left');
            dLeft?.classList.add('fighter-recoil-left');
          } else {
            dLeft?.classList.add('fighter-lunge-right');
            dRight?.classList.add('fighter-recoil');
          }
          const isSig = Boolean(ex.leverageDetonated || ex.favorTriggered || cv.isSignature);
          triggerScreenShake(stageEl, isSig || cv.heavyImpact ? 'heavy' : 'light');
          if (isSig) {
            playCue('bronze_zheng_gong');
            triggerSkillCutInBanner(stageEl, cv);
          }
          activeVfxDirector?.triggerClash({
            attackerSide: cv.attackerSide,
            stanceTag: cv.stanceTag,
            vfxProfile: cv.vfxProfile,
            artSrc: cv.artSrc,
            isSignature: isSig,
            moveName: cv.moveName,
            countered: cv.attackerSide === 'left' && (ex.damageToOpponent || 0) >= 32,
            heavyImpact: Boolean(isSig || cv.heavyImpact),
            impactText: ex.leverageDetonated ? '铁证击溃！' : cv.impactText
          });

          if (s.status === 'finished' && s.mode === 'debate' && s.winner === 'player') {
            gameState.debateWins += 1;
            applyCourtShift(gameState.court, 'debate_victory', { qinPower: -18, suspicion: -10, might: 6 });
          }
          setTimeout(() => {
            isAnimatingClash = false;
            renderCurrentStage();
          }, isSig ? 1120 : 660);
        } catch (err) {
          isAnimatingClash = false;
          showToast(err.message);
        }
      },
      finishDuel: () => {
        const s = gameState.activeDuel;
        if (s) settleDuelSpoils(gameState, s);
        updateTopPlaque();
        if (gameState.pendingStoryDuel) {
          const pending = gameState.pendingStoryDuel;
          gameState.pendingStoryDuel = null;
          gameState.activeDuel = null;
          const post = pending.onDuelComplete?.({
            winner: s?.winner || 'opponent',
            spoilsSettled: Boolean(s?.spoilsSettled)
          });
          handleStoryHookOutcome(post, pending.afterCallback);
          return;
        }
        if (gameState.pendingCommissionDuel) {
          const { caseId, pathId } = gameState.pendingCommissionDuel;
          const won = s?.winner === 'player';
          gameState.pendingCommissionDuel = null;
          gameState.activeDuel = null;
          const res = executeCommissionPathAtTarget(gameState, caseId, pathId);
          triggerAutoSave();
          const playerChar = gameState.roster.characters[gameState.playerId];
          const wangChar = gameState.roster.characters.wang_yan || { id: 'wang_yan', name: '王彦', portraitId: 'hero_wang_yan' };
          const aftermath = buildInWorldInductionCutscene('fengling_duel_aftermath', {
            playerChar,
            allyChar: wangChar,
            won
          });
          playCue('bronze_zheng_gong');
          launchInWorldCutscene(aftermath, () => {
            activeCutsceneSession = null;
            switchStage('settlement');
            showToast(res.narrative || '黄河渡口军情密报已入袋，速归汴京留守司复命！');
          });
          return;
        }
        if (gameState.activeBattle?.pendingFlagDuel) {
          resolveFlagChargeOutcome(gameState.activeBattle, { winner: s.winner });
          gameState.activeDuel = null;
          switchStage('battle');
          showToast(s.winner === 'player' ? '孤骑挑落敌帅大纛，敌军全线溃散！' : '孤骑负伤退回本阵。');
          return;
        }
        if (s) settleDuelSpoils(gameState, s);
        triggerAutoSave();
        gameState.activeDuel = null;
        switchStage('settlement');
      }
    }, { isDevMode });
  } else if (activeStage === 'battle') {
    if (!gameState.activeBattle && isDevMode) startBattlePreset('frozen_yellow_river');
    renderTacticalHexView(document.getElementById('stage-battle'), gameState, {
      switchStage,
      finishBattle: () => {
        if (gameState.activeBattle) settleBattleSpoils(gameState, gameState.activeBattle);
        gameState.activeBattle = null;
        triggerAutoSave();
        playCue('bronze_zheng_gong');
        switchStage('settlement');
      },
      startBattleTemplate: (tpl) => {
        startBattlePreset(tpl);
        renderCurrentStage();
      },
      triggerBattleMech: (mechId) => {
        const b = gameState.activeBattle;
        const uid = gameState.selectedBattleUnitId || b.units.find((u) => u.playerControlled && u.hp > 0)?.id;
        try {
          const enemyOnIce = b.units.find((u) => u.side === 'enemy' && u.hp > 0);
          triggerTerrainMechanism(b, uid, mechId, enemyOnIce ? { col: enemyOnIce.col, row: enemyOnIce.row } : {});
          const cueMap = {
            thunderbolt_ice_crack: 'pilipao_ice_shatter',
            river_fireship: 'fire_oil_roar',
            war_drum_surge: 'war_drum_muster',
            mountain_rockfall: 'blade_cavalry_clash'
          };
          playCue(cueMap[mechId] || 'war_drum_muster');
          renderCurrentStage();
        } catch (err) {
          showToast(err.message);
        }
      },
      launchLoneRiderCharge: () => {
        const b = gameState.activeBattle;
        const rider = b.units.find((u) => u.playerControlled && u.hp > 0);
        const flag = b.units.find((u) => u.side === 'enemy' && u.isGeneralFlag && u.hp > 0);
        if (!rider || !flag) return;
        const dist = hexDistance(rider, flag);
        if (dist > 1) {
          showToast(`距敌帅大纛尚有 ${dist} 步，须先纵马突进至敌帅身侧方可斩旗！`);
          return;
        }
        const charge = attemptLoneRiderFlagCharge(b, rider.id, gameState.leverageBag);
        if (charge.ok) {
          charge.duelSession.resolutionMode = 'story';
          charge.duelSession.storyAftermathCue = '返阵号令全军';
          gameState.activeDuel = charge.duelSession;
          playCue('war_drum_muster');
          switchStage('duel');
          showToast('孤骑突入敌帅本阵！阵前决胜挑落帅旗！');
        } else {
          showToast(charge.reason);
        }
      },
      endBattleTurn: () => {
        endBattleTurn(gameState.activeBattle);
        playCue('bamboo_slip_tick');
        renderCurrentStage();
      },
      clickBattleHex: (hex) => {
        const b = gameState.activeBattle;
        const clickedUnit = b.units.find((u) => u.hp > 0 && u.col === hex.col && u.row === hex.row);
        if (clickedUnit && clickedUnit.side === 'player') {
          if (!clickedUnit.playerControlled) {
            const rankZh = (RANK_TIER_LABEL_ZH[b.playerRankTier] || '当前职衔').split('（')[0];
            showToast(`${rankZh}仅能节制本营，暂不可越权调遣友军 ${clickedUnit.name}。`);
            return;
          }
          gameState.selectedBattleUnitId = clickedUnit.id;
          renderCurrentStage();
          return;
        }
        const selId = gameState.selectedBattleUnitId || b.units.find((u) => u.playerControlled && u.hp > 0)?.id;
        if (!selId) return;
        try {
          if (clickedUnit && clickedUnit.side === 'enemy') {
            attackUnit(b, selId, clickedUnit.id);
            playCue('blade_cavalry_clash');
          } else {
            moveUnit(b, selId, hex);
            playCue('bamboo_slip_tick');
          }
          renderCurrentStage();
        } catch (err) {
          showToast(err.message);
        }
      }
    }, { isDevMode });
  }
}

function startDuelPreset(preset) {
  const player = gameState.roster.characters[gameState.playerId];
  const isDrill = preset === 'drill_spar';
  const isMartial = preset === 'martial_ice' || isDrill;
  const mode = isMartial ? 'martial' : 'debate';
  const customLoadout = gameState.deckLoadout?.[mode];
  const reg = customLoadout?.regular?.length === 7
    ? customLoadout.regular
    : DUEL_CARDS.filter((c) => c.mode === mode && c.tier === 'regular').slice(0, 7).map((c) => c.id);
  const trp = customLoadout?.trump?.length === 2
    ? customLoadout.trump
    : DUEL_CARDS.filter((c) => c.mode === mode && c.tier === 'trump').slice(0, 2).map((c) => c.id);

  let fieldId = 'kaifeng_drill_yard';
  let title = '校场演武切磋';
  let opponent = { id: 'niu_gao', name: '牛皋', stat: 76 };

  if (preset === 'martial_ice') {
    fieldId = 'snow_yellow_river_ice';
    title = '阵前武艺对决';
    opponent = { id: 'wanyan_zongbi', name: '完颜宗弼', stat: 90 };
  } else if (preset === 'debate_1126_kaifeng') {
    const meta = resolveDebatePresetForScenario('1126_jingkang', 'kaifeng');
    fieldId = meta.fieldId;
    title = meta.title;
    opponent = meta.opponent;
  } else if (preset === 'debate_moqi') {
    fieldId = 'zichen_hall_jealousy';
    title = '临安紫宸殿 · 弹劾辨奸';
    opponent = { id: 'moqi_xie', name: '万俟卨', stat: 82 };
  } else if (!isDrill) {
    const meta = resolveDebatePresetForScenario(gameState.scenarioId, gameState.world?.playerLocation?.nodeId);
    fieldId = meta.fieldId;
    title = meta.title;
    opponent = meta.opponent;
  }

  const eqBonuses = computeEquipmentCombatBonuses(gameState);
  const preResolveBonus = Number(gameState?.pouch?.nextDuelResolveBonus) || 0;
  if (gameState?.pouch && preResolveBonus > 0) gameState.pouch.nextDuelResolveBonus = 0;

  gameState.activeDuel = createDuelSession({
    mode,
    fieldId,
    title,
    resolutionMode: 'spoils',
    equipmentBonuses: eqBonuses,
    preDuelResolveBonus: preResolveBonus,
    player: { id: player.id, name: player.name, stat: isMartial ? player.skills.martial : player.skills.rhetoric },
    opponent,
    playerDeck: { regular: reg, trump: trp },
    opponentDeck: resolveOpponentDeckForFighter(opponent, mode, { regular: reg, trump: trp }),
    leverageCards: gameState.leverageBag,
    favorCards: isDrill || preset === 'debate_1126_kaifeng'
      ? []
      : [{ id: 'fav_han_court', supporterId: 'han_shizhong', label: '韩世忠当庭拍案力保', power: 110, consumed: false }]
  });
  playCue('war_drum_muster');
  renderCurrentStage();
}

function startBattlePreset(templateId) {
  const player = gameState.roster.characters[gameState.playerId];
  const rankTier = gameState.careerTier >= 4 ? 'commander' : 'junior_officer';
  gameState.activeBattle = createFastBattle({
    templateId,
    playerRankTier: rankTier,
    playerRegiments: [
      { id: 'u_p1', name: `${player.name}·前锋营`, col: 2, row: 3, isPlayerUnit: true, unitType: 'beiwui_cavalry', hp: 110, morale: 88, move: 4 },
      { id: 'u_p2', name: '友军·神臂弩营', col: 1, row: 5, isPlayerUnit: false, unitType: 'shenbigong_crossbow', hp: 100, morale: 82, move: 3 }
    ],
    enemyRegiments: [
      { id: 'e_1', name: '金军·铁浮屠重骑', col: 5, row: 3, unitType: 'jin_tiefutu', hp: 120, morale: 85, move: 3 },
      { id: 'e_flag', name: '完颜宗弼本阵帅旗', col: 8, row: 3, isGeneralFlag: true, unitType: 'jin_general', hp: 130, morale: 90, move: 2 }
    ],
    battleOrder: { type: 'capture_hex', targetHex: { col: 4, row: 3 }, turnLimit: 3, meritReward: 500 }
  });
  gameState.selectedBattleUnitId = 'u_p1';
  playCue('war_drum_muster');
}

function renderEventBannerHtml() {
  const evtBanner = resolveEventScrollAsset('evt_huangtiandang', manifestIndex);
  const prefersReducedMotion = Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  if (evtBanner.kind === 'webp' && evtBanner.videoSrc && !prefersReducedMotion) {
    return `<video class="opening-banner-img" autoplay loop muted playsinline poster="${escapeHtml(evtBanner.src)}"><source src="${escapeHtml(evtBanner.videoSrc)}" type="video/webm" /></video>`;
  }
  return evtBanner.kind === 'webp'
    ? `<img class="opening-banner-img" src="${escapeHtml(evtBanner.src)}" alt="${escapeHtml(evtBanner.alt)}" />`
    : '';
}

function renderCabinetBody() {
  const body = document.getElementById('cabinet-body');
  const player = gameState.roster.characters[gameState.playerId];
  const tierInfo = CAREER_TIERS[gameState.careerTier || 1];

  if (activeCabinetTab === 'character') {
    const posNames = {
      commoner: '在野布衣',
      court_commission: '朝廷差遣',
      bandit_chief: '忠义寨主',
      merchant_owner: '商号东家',
      envoy_spy: '使节暗探'
    };
    const safeSkills = ensureEightArtsSkills(player.skills, player);
    player.skills = safeSkills;
    body.innerHTML = `
      <div class="lacquer-card">
        <div class="cab-hero-row">
          <div class="cab-hero-portrait-wrap">${renderAgeAwarePortraitHtml(player, manifestIndex, 'portrait-img', {
            year: gameState.world.year,
            scenarioId: gameState.scenarioId,
            careerTier: gameState.careerTier
          })}</div>
          <div>
            <strong class="cab-hero-name">${escapeHtml(player.name)}</strong>
            <div>身世阶位：${escapeHtml(tierInfo.title)}（功勋 ${gameState.merit || 0}）</div>
            <div>历任差遣：${player.positions.map((p) => escapeHtml(p.postTitle)).join(' / ')}</div>
            <div class="cab-meta-sub">结交人物札：${gameState.unlockedCards.size} 席</div>
          </div>
        </div>
      </div>

      ${renderEightArtsRadarMarkup(safeSkills, { canvasId: 'cabinet-eight-arts-radar' })}

      ${renderCabinetEquipmentAndIconGridHtml(gameState, { compactLimit: 8 })}

      <div class="lacquer-card">
        <div class="cab-card-heading">青史纪传与秘技整备</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="song-btn song-btn-sm" id="btn-cab-deck">整备牌匣</button>
          <button class="song-btn song-btn-sm" id="btn-succ-scroll">展阅《宋史·列传》</button>
          <button class="song-btn song-btn-celadon song-btn-sm" id="btn-cab-compendium">群英宝鉴</button>
          ${isDevMode ? '<button class="song-btn song-btn-cinnabar song-btn-sm" id="btn-succ-inherit">研发模拟：临终托孤接棒</button>' : ''}
        </div>
      </div>

      ${isDevMode ? `
        <div class="lacquer-card">
          <div class="cab-card-heading">研发调试：兼领差遣</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            ${SOCIAL_POSITIONS.map((pos) => `<button class="song-btn song-btn-sm" data-cab-pos="${pos}">兼领·${posNames[pos]}</button>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
    attachSilkFallbackHandlers(body);
    mountEightArtsRadarCanvas(body, safeSkills, {
      canvasId: 'cabinet-eight-arts-radar',
      onSelectKey: (artKey) => {
        const label = SKILL_LABEL_ZH[artKey] || '谍略机变';
        if (label) playCue('bamboo_slip_tick');
      }
    });
    body.querySelector('#btn-char-open-pouch')?.addEventListener('click', () => openPouchModal());
    body.querySelectorAll('[data-char-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickedId = btn.dataset.charRelic || null;
        openPouchModal({ selectedItemId: pickedId });
      });
    });
    body.querySelector('#btn-cab-deck')?.addEventListener('click', () => openDeckBuilderModal('martial'));
    body.querySelector('#btn-cab-compendium')?.addEventListener('click', () => openCompendiumModal());
    body.querySelectorAll('[data-cab-pos]').forEach((b) => {
      b.addEventListener('click', () => {
        assignSocialPosition(gameState.roster, gameState.playerId, {
          type: b.dataset.cabPos,
          nodeId: gameState.world.playerLocation.nodeId,
          postTitle: `${gameState.world.nodes[gameState.world.playerLocation.nodeId].name}·${b.textContent.replace('兼领·', '')}`
        });
        showToast(`已兼领：${b.textContent.replace('兼领·', '')}`);
        renderCabinetBody();
        updateTopPlaque();
      });
    });
    const inheritBtn = body.querySelector('#btn-succ-inherit');
    if (inheritBtn) {
      inheritBtn.addEventListener('click', () => {
        gameState.year = Math.max(gameState.year, 1161);
        const res = triggerDeathOrSuccession(gameState, 'inherit', 'xin_qiji');
        showToast(res.message);
        renderCabinetBody();
        updateTopPlaque();
      });
    }
    body.querySelector('#btn-succ-scroll').addEventListener('click', () => {
      const res = triggerDeathOrSuccession(
        { ...gameState, metaUnlockedCount: loadMetaProfile().unlockedCards.length },
        'chronicle_ending'
      );
      recordBiographyEnding(null, {
        heroName: player.name,
        title: computeEmergentTitle(player),
        scenarioId: gameState.scenarioId,
        year: gameState.world.year
      });
      openModal(renderSongModalShellHtml({
        seal: '史',
        title: '《宋史 · 列传》青史长卷',
        bodyHtml: `
          <div class="opening-scroll-banner" style="height:86px;margin-bottom:10px;">${renderEventBannerHtml()}<div class="opening-banner-scrim"></div></div>
          <pre class="chronicle-ending-pre">${escapeHtml(res.biographyScroll)}</pre>
        `,
        footerHtml: '<button class="song-btn song-btn-gold" id="btn-modal-ok">合卷归档</button>'
      }));
    });
  } else if (activeCabinetTab === 'pouch') {
    markPouchSeen(gameState);
    updateTopPlaque();
    body.innerHTML = renderPouchCabinetHtml(gameState, { selectedItemId: selectedCabinetPouchItemId });
    attachSilkFallbackHandlers(body);
    body.querySelector('#btn-cab-open-pouch')?.addEventListener('click', () => openPouchModal({ selectedItemId: selectedCabinetPouchItemId }));
    body.querySelectorAll('[data-char-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pickedId = btn.dataset.charRelic || null;
        if (pickedId) {
          selectedCabinetPouchItemId = pickedId;
          playCue('bamboo_slip_tick');
          renderCabinetBody();
        } else {
          openPouchModal();
        }
      });
    });
    body.querySelectorAll('[data-cab-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCabinetPouchItemId = btn.dataset.cabPick;
        playCue('bamboo_slip_tick');
        renderCabinetBody();
      });
    });
    body.querySelectorAll('[data-cab-open-item]').forEach((btn) => {
      btn.addEventListener('click', () => openPouchModal({ selectedItemId: btn.dataset.cabOpenItem }));
    });
    body.querySelectorAll('[data-cab-equip]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = equipTreasure(gameState, b.dataset.cabEquip);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCabinetBody();
        updateTopPlaque();
      });
    });
    body.querySelectorAll('[data-cab-unequip]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = unequipTreasure(gameState, b.dataset.cabUnequip);
        playCue('bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCabinetBody();
      });
    });
    body.querySelectorAll('[data-cab-study]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = studyManualTreasure(gameState, b.dataset.cabStudy);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCabinetBody();
      });
    });
    body.querySelectorAll('[data-cab-consume]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = consumeMedicineTreasure(gameState, b.dataset.cabConsume);
        playCue(res.ok ? 'bronze_zheng_gong' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCabinetBody();
        updateTopPlaque();
      });
    });
    body.querySelectorAll('[data-cab-turnin]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = turnInTalismanForMerit(gameState, b.dataset.cabTurnin);
        playCue(res.ok ? 'war_drum_muster' : 'bamboo_slip_tick');
        showToast(res.narrative || res.reason);
        renderCabinetBody();
      });
    });
  } else if (activeCabinetTab === 'ledger') {
    const reg = gameState.regiments[0];
    body.innerHTML = renderLedgerCabinetHtml(gameState);
    body.querySelector('#btn-sub-army').addEventListener('click', () => {
      try {
        transferLedgerFunds(gameState.ledger, 'subsidize_army', 400, { actorId: gameState.playerId });
        showToast('倾私囊贴补三军，将士归心！');
        renderCabinetBody();
        updateTopPlaque();
      } catch (e) { showToast(e.message); }
    });
    body.querySelector('#btn-embezzle').addEventListener('click', () => {
      try {
        const res = transferLedgerFunds(gameState.ledger, 'embezzle_public', 500, {
          actorId: gameState.playerId,
          nodeId: gameState.world.playerLocation.nodeId,
          date: `${gameState.world.year}-${gameState.world.month}-${gameState.world.day}`,
          evidencePool: gameState.leverageBag
        });
        showToast(`公库挪支已落账，私账原票恐为政敌所察：${res.evidenceCreated.evidenceText}`);
        renderCabinetBody();
        updateTopPlaque();
      } catch (e) { showToast(e.message); }
    });
    body.querySelector('#btn-delegate').addEventListener('click', () => {
      delegateSteward(gameState.ledger, 'zhang_xian', { monthlyTradeNet: 320, monthlyFarmGrain: 420 });
      const inc = settleDelegatedIncome(gameState.ledger);
      showToast(`幕僚张宪已接掌商队与军屯，结入私囊 +${inc.personalDelta}、公库 +${inc.publicDelta}。`);
      renderCabinetBody();
      updateTopPlaque();
    });
    if (reg) {
      body.querySelectorAll('[data-promo]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = promoteRegiment(reg, gameState.supplies, b.dataset.promo);
          showToast(res.ok ? res.message : res.reason);
          renderCabinetBody();
        });
      });
    }
  } else if (activeCabinetTab === 'court') {
    body.innerHTML = renderCourtCabinetHtml(gameState, { debateWins: gameState.debateWins });
  } else if (activeCabinetTab === 'yijian') {
    const ugc = gameState.ugc;
    body.innerHTML = `
      <div class="lacquer-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong class="cab-card-heading" style="margin-bottom:0;">《夷坚志》瓦舍茶坊</strong>
          <button class="song-btn song-btn-sm" id="btn-toggle-hist">
            ${ugc.historyMode === 'teahouse_folklore' ? '瓦舍野史' : '官修正史'}
          </button>
        </div>
        <textarea id="wall-note-input" class="song-textarea" rows="2" placeholder="执笔在茶肆粉壁题下一段江湖奇闻或野史异想…"></textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="song-btn song-btn-gold song-btn-sm" id="btn-post-wall">粉壁题墨</button>
          <button class="song-btn song-btn-celadon song-btn-sm" id="btn-compile-hongmai">请洪迈演成话本</button>
        </div>
      </div>

      <div class="lacquer-card">
        <div class="cab-card-heading">宋刻话本拓印</div>
        <textarea id="seed-code-box" class="song-textarea" rows="3" placeholder="粘贴同好传抄的宋刻话本码，即可携奇人奇案入卷">${escapeHtml(gameState.lastSeedCode)}</textarea>
        <button class="song-btn song-btn-sm" id="btn-import-seed">载入话本</button>
      </div>

      <div class="lacquer-card">
        <div class="cab-card-heading">粉壁墨迹（${ugc.wallNotes.length} 则）</div>
        ${ugc.wallNotes.slice(0, 4).map((n) => `
          <div class="cab-wall-note">
            <div>「${escapeHtml(n.text)}」</div>
            <div class="cab-wall-meta">
              <span>${escapeHtml(n.authorName)} · 附议 ${n.endorsements}</span>
              <span>
                <button class="song-btn song-btn-sm" data-endorse="${escapeHtml(n.id)}">附议</button>
                <button class="song-btn song-btn-sm" data-slip="${escapeHtml(n.id)}">拓笺</button>
              </span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    body.querySelector('#btn-toggle-hist').addEventListener('click', () => {
      setHistoryMode(ugc, ugc.historyMode === 'teahouse_folklore' ? 'official_history' : 'teahouse_folklore');
      renderCabinetBody();
    });
    body.querySelector('#btn-post-wall').addEventListener('click', () => {
      const txt = body.querySelector('#wall-note-input').value.trim();
      if (!txt) return showToast('请先写下一句粉壁奇闻');
      postWallNote(ugc, { authorName: gameState.roster.characters[gameState.playerId].name, nodeId: gameState.world.playerLocation.nodeId, text: txt, tags: ['瓦舍题墨'] });
      showToast('粉壁留墨已成！');
      renderCabinetBody();
    });
    body.querySelector('#btn-compile-hongmai').addEventListener('click', async () => {
      const txt = body.querySelector('#wall-note-input').value.trim() || ugc.wallNotes[0]?.text;
      if (!txt) return showToast('请先题下一句奇闻');
      const compiled = await invokeStorytellerAdapter(txt, { mode: 'offline_fallback', worldContext: { year: gameState.world.year } });
      if (compiled.ok) {
        injectStoryPackIntoWorld(gameState, compiled.pack);
        gameState.lastSeedCode = encodeStorySeedCode(compiled.pack);
        showToast(`洪迈演述已成！奇人「${compiled.pack.npc.name}」与公案已入江湖，并拓成话本。`);
        renderCabinetBody();
      }
    });
    body.querySelector('#btn-import-seed').addEventListener('click', () => {
      const raw = body.querySelector('#seed-code-box').value.trim();
      const dec = decodeStorySeedCode(raw);
      if (!dec.ok) return showToast(dec.error);
      injectStoryPackIntoWorld(gameState, dec.pack);
      showToast(`话本「${dec.pack.title}」已收入卷中！`);
      renderCabinetBody();
    });
    body.querySelectorAll('[data-endorse]').forEach((b) => {
      b.addEventListener('click', () => { endorseWallNote(ugc, b.dataset.endorse); renderCabinetBody(); });
    });
    body.querySelectorAll('[data-slip]').forEach((b) => {
      b.addEventListener('click', () => {
        const note = ugc.wallNotes.find((x) => x.id === b.dataset.slip);
        if (note) openModal(`<pre style="white-space:pre-wrap;font-family:inherit;">${escapeHtml(exportInspirationSlip(note))}</pre><div style="text-align:right;"><button class="song-btn song-btn-gold" id="btn-modal-ok">收存宋笺</button></div>`);
      });
    });
  } else if (activeCabinetTab === 'save') {
    const slots = listSaveSlots();
    body.innerHTML = `
      <div class="lacquer-card">
        <div class="cab-card-heading">行囊卷宗簿（五卷）</div>
        <div class="cab-save-slot-list">
          ${slots.map((s) => `
            <div class="cab-save-slot-row">
              <span><strong>${escapeHtml(s.slotLabel)}</strong>：${s.occupied ? `${escapeHtml(s.summary.heroName)} · ${escapeHtml(s.summary.nodeName)}` : '空卷'}</span>
              <span style="display:flex;gap:4px;">
                ${s.slotId !== 'auto' ? `<button class="song-btn song-btn-celadon song-btn-sm" data-cab-save="${escapeHtml(s.slotId)}">封存</button>` : ''}
                ${s.occupied ? `<button class="song-btn song-btn-sm" data-cab-load="${escapeHtml(s.slotId)}">读取</button>` : ''}
              </span>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="song-btn song-btn-gold song-btn-sm" id="btn-open-full-dossier">展阅《行旅卷宗簿》</button>
          <button class="song-btn song-btn-cinnabar song-btn-sm" id="btn-reopen-start">返回标题画卷</button>
        </div>
      </div>
    `;
    body.querySelectorAll('[data-cab-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveGameToSlot(null, btn.dataset.cabSave, gameState, buildLiveSaveSummary(gameState));
        playCue('bamboo_slip_tick');
        showToast('当前行旅已封存入卷。');
        renderCabinetBody();
      });
    });
    body.querySelectorAll('[data-cab-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = loadGameFromSlot(null, btn.dataset.cabLoad);
        if (!res.ok) return showToast(res.error);
        gameState = restoreGameStateFromSnapshot(res.data);
        worldCanvas.centerOnNode(gameState.world.playerLocation.nodeId);
        switchStage('settlement');
        renderCabinetBody();
        showToast('旧日卷宗已无损载入。');
      });
    });
    body.querySelector('#btn-open-full-dossier')?.addEventListener('click', () => openDossierModal({ canSaveCurrent: true }));
    body.querySelector('#btn-reopen-start').addEventListener('click', () => {
      document.getElementById('lacquer-cabinet').classList.add('collapsed');
      activeCutsceneSession = null;
      gameState.prologue.act = 'title';
      switchStage('title');
    });
  }
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => syncCabinetScrollHint());
  } else {
    syncCabinetScrollHint();
  }
}

function openModal(html, onOk = null) {
  const backdrop = document.getElementById('scroll-modal-backdrop');
  const card = document.getElementById('scroll-modal-card');
  card.innerHTML = html;
  backdrop.classList.remove('hidden');
  card.querySelectorAll('img').forEach((img) => {
    img.loading = 'eager';
    img.decoding = 'sync';
  });
  attachSilkFallbackHandlers(card);
  const ok = card.querySelector('#btn-modal-ok');
  if (ok) {
    ok.addEventListener('click', () => {
      backdrop.classList.add('hidden');
      onOk?.();
    });
  }
}

function startVolumeOneDirectAction() {
  activeCutsceneSession = null;
  pendingActCommit = null;
  gameState = createInitialGameState('1126_jingkang', 'yue_fei', null, {
    startInPrologue: false,
    campaignMode: 'yuefei_chronicle',
    volumeId: 'vol1_jingkang_snow'
  });
  gameState.world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  gameState.careerTier = 1;
  gameState.ledger = createLedger(0.3, 0);
  gameState.regiments = [];
  const pChar = gameState.roster?.characters?.[gameState.playerId];
  if (pChar) {
    pChar.initialPost = { type: 'commoner', nodeId: 'xiangzhou', postTitle: '相州赴京白身', exclusive: false };
    pChar.positions = [{ ...pChar.initialPost }];
  }
  triggerAutoSave();
  playCue('war_drum_muster');
  switchStage('world');
  worldCanvas.frameVolumeFocus(gameState);
  worldCanvas.setHighlightedRoute(['xiangzhou', 'kaifeng']);
  renderNodeFloatCard('kaifeng');
  showToast('卷一《靖康雪 · 初入辕门》已启，轻骑南下磁相道赴汴京投效！');
}

function openScenarioStartModal() {
  activeCutsceneSession = null;
  inductionDraftState.step = 'era';
  inductionDraftState.tabMode = 'historical';
  switchStage('induction');
}

async function boot() {
  manifestIndex = await loadArtManifest('./assets/art_manifest.json');
  for (const preloadSrc of [
    './assets/scenes/scene_fanlou_pavilion.webp',
    './assets/scenes/scene_xuyi_reed_ferry.webp',
    './assets/scenes/scene_washe_teahouse.webp',
    './assets/scenes/scene_ezhou_camp.webp',
    './assets/city/bg_song_city_panorama.jpg'
  ]) {
    const preImg = new Image();
    preImg.src = preloadSrc;
  }
  gameState = createInitialGameState('1126_jingkang', 'yue_fei', null, { startInPrologue: true });
  gameState.prologue.act = 'title';

  worldCanvas = new WorldScrollCanvas(document.getElementById('world-scroll-canvas'), {
    onSelectNode: (nodeId) => renderNodeFloatCard(nodeId),
    onDismissNode: () => dismissNodeFloatCard(),
    onCameraChange: () => {
      if (worldCanvas?.selectedNodeId) {
        positionNodeFloatNearNode(worldCanvas.selectedNodeId);
      }
    }
  });
  worldCanvas.frameCorridorFocus('xiangzhou', 'kaifeng');

  const onFirstGesture = () => {
    ensureAmbientAudioAwakened();
  };
  window.addEventListener('pointerdown', onFirstGesture, { once: true });
  window.addEventListener('keydown', onFirstGesture, { once: true });

  document.getElementById('btn-advance-phase').addEventListener('click', () => {
    const evts = advancePhase(gameState.world, 1, gameState.intel);
    if (evts.some((e) => e.type === 'day_rolled')) {
      tickLivingChronicleDays(1);
    }
    if (evts.some((e) => e.type === 'month_rolled')) {
      publishMonthlyDibao(gameState.world, gameState.intel);
      applySeasonalTide(gameState.world);
    }
    playCue('bamboo_slip_tick');
    renderCurrentStage();
    if (!document.getElementById('lacquer-cabinet').classList.contains('collapsed')) renderCabinetBody();
  });

  document.getElementById('btn-audio-toggle').addEventListener('click', (e) => {
    hasAwakenedAudioOnce = true;
    audio.unlock();
    const next = !audio.isBgmEnabled();
    audio.setBgmEnabled(next);
    metaProfile = setAudioPreference(null, next);
    if (next) audio.startAmbientBgm(activeStage === 'battle' ? 'battle' : 'world');
    e.currentTarget.textContent = next ? '雅乐：开' : '雅乐：关';
  });

  document.getElementById('btn-pouch-toggle')?.addEventListener('click', () => {
    playCue('bamboo_slip_tick');
    openPouchModal();
  });

  const cab = document.getElementById('lacquer-cabinet');
  const toggleBtn = document.getElementById('btn-cabinet-toggle');
  const cabBodyEl = document.getElementById('cabinet-body');
  cabBodyEl?.addEventListener('scroll', () => syncCabinetScrollHint(), { passive: true });
  const syncCabinetBtn = () => {
    const collapsed = cab.classList.contains('collapsed');
    toggleBtn.textContent = collapsed ? '书匣' : '合匣';
    if (!collapsed) {
      applyProgressiveHudVisibility();
      renderCabinetBody();
    }
  };
  toggleBtn.addEventListener('click', () => {
    cab.classList.toggle('collapsed');
    playCue('bamboo_slip_tick');
    syncCabinetBtn();
  });
  document.getElementById('btn-cabinet-close').addEventListener('click', () => {
    cab.classList.add('collapsed');
    syncCabinetBtn();
  });

  document.querySelectorAll('.cab-tab').forEach((t) => {
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      openCabinetTab(t.dataset.tab);
    });
  });
  document.querySelectorAll('.dock-tab').forEach((t) => {
    t.addEventListener('click', () => {
      if (t.dataset.stage === 'settlement' && gameState?.world?.playerLocation?.inTransit) {
        const curDef = NODE_MAP[gameState.world.playerLocation.nodeId];
        const curDock = resolveNodeEntryLabels(curDef).dockLabel;
        showToast(`鞍马尚在驿路行脚途中，抵埠后方可步入${curDock}。`);
        return;
      }
      switchStage(t.dataset.stage);
    });
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => worldCanvas.adjustZoom(0.18));
  document.getElementById('btn-zoom-out').addEventListener('click', () => worldCanvas.adjustZoom(-0.18));
  document.getElementById('btn-center-player').addEventListener('click', () => {
    worldCanvas.centerOnNode(gameState.world.playerLocation.nodeId);
    renderNodeFloatCard(gameState.world.playerLocation.nodeId);
  });

  window.addEventListener('resize', () => {
    if (activeStage === 'world') {
      worldCanvas.render(gameState);
      if (worldCanvas.selectedNodeId) positionNodeFloatNearNode(worldCanvas.selectedNodeId);
    } else if (activeStage === 'prologue') {
      resizePrologueLocalMap();
    } else if (activeStage === 'settlement') {
      resizeSettlementLocalMap();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (activeStage === 'world' && e.key === 'Escape') {
      const floatEl = document.getElementById('world-node-float');
      if (floatEl && !floatEl.classList.contains('hidden')) {
        e.preventDefault();
        dismissNodeFloatCard();
        return;
      }
    }
    const isSpaceOrEnter = e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter';
    if (activeStage === 'intro' && (e.key === 'Escape' || isSpaceOrEnter)) {
      e.preventDefault();
      clearIntroAutoTimer();
      clearTaikouIntroTimer();
      switchStage('title');
      return;
    }
    if (!isSpaceOrEnter) return;

    // 弹窗/抽屉/挡驾遮罩打开时屏蔽底层剧情空格推进，严防误触
    const modalOpen = Boolean(
      (document.getElementById('scroll-modal-backdrop') && !document.getElementById('scroll-modal-backdrop').classList.contains('hidden')) ||
      document.getElementById('tangyin-harvest-backdrop') ||
      document.getElementById('tangyin-market-shelf-backdrop') ||
      document.getElementById('tangyin-workshop-backdrop') ||
      document.querySelector('.gate-bounce-overlay') ||
      (document.getElementById('lacquer-cabinet') && !document.getElementById('lacquer-cabinet').classList.contains('collapsed'))
    );
    if (modalOpen) return;

    const targetEl = e.target;
    const tag = (targetEl?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    // 若焦点正位于可见交互按钮（如抉择项/接钱按钮/跳过按钮），交由按钮原生点击处理避免双触发
    if ((tag === 'button' || tag === 'a' || targetEl?.getAttribute?.('role') === 'button') && document.body.contains(targetEl)) {
      return;
    }

    if (activeStage === 'induction' && activeCutsceneSession) {
      const curBeat = activeCutsceneSession.sceneSpec.beats[activeCutsceneSession.beatIndex];
      if (curBeat && curBeat.kind !== 'choice') {
        e.preventDefault();
        if (finishActiveTypewriter()) return;
        playCue('bamboo_slip_tick');
        if (activeCutsceneSession.beatIndex + 1 < activeCutsceneSession.sceneSpec.beats.length) {
          activeCutsceneSession.beatIndex += 1;
          renderCurrentStage();
        } else {
          const curSpec = activeCutsceneSession.sceneSpec;
          const done = activeCutsceneSession.onComplete;
          activeCutsceneSession = null;
          done?.(curSpec?._branchChoiceId || 'default', curSpec?._examChoiceId || null);
        }
      }
      return;
    }

    if (activeStage !== 'prologue') return;
    const p = gameState?.prologue;
    if (!p) return;

    // SPEC-158: 慈母刺字全屏四针仪式支持键盘 Space / Enter 流畅承针与拜别出乡
    if (p.act === 'tattoo_ritual') {
      e.preventDefault();
      if (finishActiveTypewriter()) return;
      if (tattooNeedleLocked) return;
      const stepBtn = document.getElementById('btn-tattoo-step');
      if (stepBtn && !stepBtn.disabled) {
        stepBtn.click();
        return;
      }
      const depBtn = document.getElementById('btn-tattoo-depart');
      if (depBtn && !depBtn.disabled && depBtn.dataset.departReady !== '0') {
        depBtn.click();
      }
      return;
    }

    // 周同试枪交锋结算对白拍支持 Space / Enter 推进
    if (p.act === 'zhoutong_sparring' && gameState?.activeDuel?.pendingExchange) {
      e.preventDefault();
      if (finishActiveTypewriter()) return;
      document.getElementById('btn-spar-continue')?.click();
      return;
    }

    const inDialogueBeat =
      p.act === 'cottage_dawn' ||
      p.act === 'scene_active' ||
      (p.act === 'zhoutong_sparring' && (p.sparPhase === 'intro' || p.sparPhase === 'outro'));
    if (!inDialogueBeat) return;

    const beat = getCurrentBeat(prologueTimeline);
    if (isAutoAdvanceableBeat(beat, { coinsReceived: Boolean(p.flags?.receivedCoins) })) {
      e.preventDefault();
      if (finishActiveTypewriter()) return;
      advancePrologueBeatAction();
    }
  });

  introReelIndex = 0;
  switchStage('intro');

  window.__YUEFEI_V1__ = {
    getState: () => gameState,
    isDevMode,
    openScenarioStartModal,
    openDossierModal,
    openCompendiumModal,
    openPouchModal,
    openMarketShopModal,
    openGiftPouchModal,
    showGoldenSealUnlockModal,
    openDeckBuilderModal,
    startVolumeOneDirect: startVolumeOneDirectAction,
    runStoryHookFlow,
    openVolumeCompletionScroll: openVolumeCompletionScrollModal,
    renderNodeFloatCard,
    frameVolumeFocus: () => worldCanvas?.frameVolumeFocus(gameState),
    switchStage,
    openCabinetTab,
    runTravelToNode
  };
}

boot();
