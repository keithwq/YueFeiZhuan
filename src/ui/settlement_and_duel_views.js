/**
 * SPEC-133 / SPEC-135 / SPEC-138:
 * - 纯净「北宋实体建筑城内全景」（撤除压在画面底部的常驻人物卡片横栏，一屏只看六栋宋城建筑）
 * - 推门直入「全屏宋画室内立绘舞台」（与序章/入世剧场 100% 视觉同构：全幅室内宋画 + 无框人物大立绘 + 单句迎客辞 + 水平羽化水墨对白条）
 */
import {
  NODE_MAP,
  PHASE_LABELS,
  resolveNodeAdminTitle,
  resolveNodeEntryLabels,
  resolveNodeMapName,
  resolveNodePoeticNote
} from '../data/corridor_15_nodes.js';
import { SONG_CASES_CATALOG } from '../data/song_cases_and_nightlife.js';
import { formatSongCurrency } from '../engine/character_career_and_ledger.js';
import {
  getAvailableLocalCases,
  getSettlementPresence,
  resolveBuildingGreetingText,
  resolveResidenceProfile,
  resolveVenueAccessAndHost
} from '../engine/settlement_life_engine.js';
import { getChronicleStatusSummary } from '../engine/chronicle_volume_engine.js';
import { getRecruitedRetinueList } from '../engine/retinue_and_council_engine.js';
import {
  ensureCharacterRelationState,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveRelationTierFromPoints
} from '../engine/pouch_and_affinity_engine.js';
import {
  attachSilkFallbackHandlers,
  escapeHtml,
  renderPortraitHtml,
  SKILL_LABEL_ZH
} from './asset_resolver.js';
import { renderLampSealsHtml } from './pouch_and_gift_view.js';
import { renderSongFudaDuelStage } from './song_fuda_duel_view.js';
import {
  renderAgeAwarePortraitHtml,
  renderSongChoiceRibbonGroupHtml,
  renderSongPlacePlaqueHtml
} from './song_ui_kit.js';
import {
  TANGYIN_BUILDING_TO_LOCAL_ID,
  TANGYIN_LOCAL_EDGES,
  TANGYIN_LOCAL_NODES,
  TANGYIN_MAP_DIMENSIONS,
  findTangyinLocalPath
} from '../data/tangyin_local_map.js';
import { LocalScrollMapCanvas } from './local_scroll_map_canvas.js';

let activeSettlementLocalMap = null;

export function destroySettlementLocalMap() {
  if (activeSettlementLocalMap) {
    activeSettlementLocalMap.destroy();
    activeSettlementLocalMap = null;
  }
}

export function resizeSettlementLocalMap() {
  if (activeSettlementLocalMap && activeSettlementLocalMap.lastViewModel) {
    activeSettlementLocalMap.frameLocalFocus(activeSettlementLocalMap.currentNodeId);
  }
}

function getBuildingSealChar(b) {
  const id = b?.id || '';
  const name = b?.name || '';
  if (id === 'tangyin_smithy' || name.includes('打铁') || name.includes('兵器作')) return '锻';
  if (id === 'tangyin_clinic' || name.includes('药铺') || name.includes('杏林')) return '医';
  if (id === 'tangyin_tavern' || name.includes('老酒肆')) return '酒';
  if (name.includes('私塾') || name.includes('戍楼')) return '学';
  if (name.includes('草堂')) return '武';
  if (name.includes('米行')) return '市';
  if (name.includes('治所') || name.includes('牙帐')) return '治';
  if (name.includes('校场') || name.includes('营')) return '武';
  if (name.includes('坊市') || name.includes('榷') || name.includes('牙行') || name.includes('茶马')) return '市';
  if (name.includes('楼') || name.includes('酒')) return '宴';
  if (name.includes('瓦舍') || name.includes('茶')) return '茶';
  if (name.includes('仓')) return '仓';
  if (name.includes('渡') || name.includes('芦')) return '渡';
  if (name.includes('作院') || name.includes('屯')) return '屯';
  return '坊';
}

function resolveEntityBuildingSprite(b) {
  const id = b?.id || '';
  const name = b?.name || '';
  if (id === 'tangyin_smithy' || name.includes('打铁')) return './assets/city/bldg_farm.png';
  if (id === 'tangyin_clinic' || name.includes('药铺')) return './assets/city/bldg_cottage.png';
  if (id === 'tangyin_tavern' || name.includes('老酒肆')) return './assets/city/bldg_pavilion.png';
  if (id === 'yamen' || id === 'imperial_secret_office' || name.includes('治所') || name.includes('牙帐') || name.includes('帅司') || name.includes('私塾')) {
    return './assets/city/bldg_yamen.png';
  }
  if (id === 'barracks' || id === 'meng_an_hunting' || id === 'ruined_camp' || name.includes('校场') || name.includes('大营') || name.includes('军营') || name.includes('草堂')) {
    return './assets/city/bldg_barracks.png';
  }
  if (id === 'pleasure_pavilion' || id === 'nabo_wine_tent' || id === 'yijian_teahouse' || name.includes('樊楼') || name.includes('酒楼') || name.includes('瓦舍')) {
    return './assets/city/bldg_pavilion.png';
  }
  if (name.includes('屯') || name.includes('田') || name.includes('仓') || name.includes('作院') || name.includes('渡')) {
    return './assets/city/bldg_farm.png';
  }
  if (id === 'market_ward' || id === 'official_brokerage' || id === 'tea_horse_agency' || id === 'maritime_bureau' || name.includes('坊市') || name.includes('市') || name.includes('榷') || name.includes('米行')) {
    return './assets/city/bldg_market.png';
  }
  return './assets/city/bldg_cottage.png';
}

function resolveBuildingInteriorBackdrop(b) {
  const id = b?.id || '';
  const name = b?.name || '';
  if (id === 'tangyin_smithy') return './assets/prologue/bg_tangyin_smithy.jpg';
  if (id === 'tangyin_clinic') return './assets/prologue/bg_tangyin_clinic.jpg';
  if (id === 'tangyin_tavern') return './assets/prologue/bg_tangyin_tavern.jpg';
  if (name.includes('私塾') || name.includes('戍楼')) return './assets/prologue/bg_tangyin_academy_gate.jpg';
  if (name.includes('草堂')) return './assets/prologue/bg_zhoutong_yard_snow.jpg';
  if (id === 'yamen' || id === 'imperial_secret_office' || name.includes('治所') || name.includes('牙帐')) {
    return './assets/scenes/scene_kaifeng_shuaitang.jpg';
  }
  if (id === 'residence') return './assets/prologue/bg_yue_cottage_dawn.jpg';
  if (id === 'barracks' || id === 'meng_an_hunting' || id === 'ruined_camp' || name.includes('校场') || name.includes('草堂')) {
    return './assets/prologue/bg_zhoutong_yard_snow.jpg';
  }
  if (id === 'pleasure_pavilion' || id === 'nabo_wine_tent' || name.includes('樊楼') || name.includes('酒楼')) {
    return './assets/scenes/scene_fanlou_pavilion.webp';
  }
  if (id === 'reed_smuggler_pier' || name.includes('渡') || name.includes('屯')) {
    return './assets/scenes/scene_xuyi_reed_ferry.webp';
  }
  if (id === 'market_ward' || id === 'yijian_teahouse' || id === 'official_brokerage' || id === 'tea_horse_agency' || id === 'maritime_bureau') {
    return './assets/scenes/scene_washe_teahouse.webp';
  }
  return './assets/scenes/scene_ezhou_camp.webp';
}

const CITY_PLAZA_SLOTS = Object.freeze([
  { key: 'north_left', left: '21%', top: '31%', width: '18.5%', z: 11 },
  { key: 'north_center', left: '50%', top: '26%', width: '19%', z: 10 },
  { key: 'north_right', left: '80%', top: '32%', width: '18%', z: 12 },
  { key: 'mid_left', left: '18%', top: '56%', width: '18%', z: 17 },
  { key: 'mid_center', left: '47%', top: '52%', width: '19%', z: 16 },
  { key: 'mid_right', left: '77%', top: '56%', width: '18.5%', z: 18 },
  { key: 'south_right', left: '63%', top: '75%', width: '18.5%', z: 22 }
]);

function assignBuildingPlazaSlots(buildings) {
  const slots = [];
  const remainingSlots = [0, 1, 2, 3, 4, 5];
  const used = new Set();

  const pickPreferred = (b) => {
    const id = b.id || '';
    const name = b.name || '';
    if ((id === 'yamen' || name.includes('治所') || name.includes('牙帐') || name.includes('私塾')) && !used.has(0)) return 0;
    if ((id === 'barracks' || id === 'conscript_camp' || name.includes('校场') || name.includes('签军') || name.includes('草堂')) && !used.has(1)) return 1;
    if ((id === 'pleasure_pavilion' || id === 'nabo_wine_tent' || id === 'tangyin_tavern' || name.includes('樊楼') || name.includes('丰乐楼') || name.includes('酒')) && !used.has(2)) return 2;
    if ((id === 'yijian_teahouse' || id === 'tangyin_clinic' || name.includes('瓦舍') || name.includes('茶坊') || name.includes('药铺')) && !used.has(3)) return 3;
    if ((id === 'market_ward' || id === 'official_brokerage' || id === 'tea_horse_agency' || id === 'maritime_bureau' || name.includes('坊市') || name.includes('榷') || name.includes('市舶') || name.includes('米行')) && !used.has(4)) return 4;
    if ((id === 'capital_granary' || id === 'imperial_secret_office' || id === 'tangyin_smithy' || name.includes('仓') || name.includes('皇城司') || name.includes('屯') || name.includes('田') || name.includes('作院') || name.includes('暗桩') || name.includes('打铁')) && !used.has(5)) return 5;
    return remainingSlots.find((idx) => !used.has(idx));
  };

  for (const b of (buildings || []).slice(0, 6)) {
    const slotIdx = pickPreferred(b);
    if (slotIdx === undefined) continue;
    used.add(slotIdx);
    slots.push({ building: b, slot: CITY_PLAZA_SLOTS[slotIdx] });
  }
  return slots;
}

/**
 * 全屏宋画室内立绘舞台（彻底取代原先模糊背景居中按钮小弹窗）
 */
function renderFullInteriorStageHtml({
  seal,
  title,
  badge = '',
  backdropSrc,
  leaveAct = 'leave-bldg',
  leaveLabel = '迈步出堂',
  occupants = [],
  activeOccupant = null,
  playerChar = null,
  isPrivateResidence = false,
  greetingText = '',
  choices = [],
  extraAboveSubtitleHtml = '',
  manifestIndex = null,
  ageContext = {},
  interiorKey = '',
  skipFadeIn = false
}) {
  const hostChar = activeOccupant || (isPrivateResidence ? playerChar : null);
  const isNpcHost = Boolean(activeOccupant);
  const npcRelationHtml = isNpcHost && activeOccupant?.charId && playerChar
    ? (() => {
        const compat = evaluateCharacterCompatibility(playerChar, activeOccupant);
        const rel = ensureCharacterRelationState(activeOccupant);
        return `
          <div class="interior-relation-ribbon" aria-label="人物相性与关系阶位">
            <span class="compat-badge tone-${escapeHtml(compat.tone)}">${escapeHtml(compat.label)}</span>
            ${renderLampSealsHtml(rel.relationTier, { compact: true })}
            <span class="relation-tier-caption">${escapeHtml(rel.tierLabel)} · ${rel.relationTier}/5</span>
          </div>
        `;
      })()
    : '';

  return `
    <div class="interior-room-shell interior-fullscreen-stage theatrical-stage ${skipFadeIn ? '' : 'stage-ink-fade-in'}" data-interior-key="${escapeHtml(interiorKey)}">
      <img class="interior-stage-backdrop theatrical-backdrop-img" src="${escapeHtml(backdropSrc)}" alt="${escapeHtml(title)}" />
      <div class="theatrical-vignette"></div>

      <div class="prologue-skip-bar">
        <button type="button" class="ink-skip-link" data-act="${escapeHtml(leaveAct)}">${escapeHtml(leaveLabel)}</button>
      </div>

      ${renderSongPlacePlaqueHtml({
        seal,
        title,
        badge,
        extraClass: 'interior-place-plaque'
      })}

      ${npcRelationHtml}

      ${occupants.length > 1 ? `
        <div class="interior-guest-switcher" aria-label="同堂在座人物">
          ${occupants.map((occ) => `
            <button
              type="button"
              class="interior-guest-tab ${activeOccupant?.charId === occ.charId ? 'active' : ''}"
              data-act="focus-occupant"
              data-cid="${escapeHtml(occ.charId)}"
            >
              ${escapeHtml(occ.name)}
            </button>
          `).join('')}
        </div>
      ` : ''}

      <div class="theatrical-actors-layer choice-theater-layout interior-actors-layer">
        ${hostChar ? `
          <div class="theatrical-actor actor-left actor-speaking">
            ${renderAgeAwarePortraitHtml(hostChar, manifestIndex, 'actor-portrait-img', ageContext)}
          </div>
        ` : '<div class="actor-slot-spacer"></div>'}

        ${renderSongChoiceRibbonGroupHtml(choices, {
          ariaLabel: `${title}要务`,
          variant: 'interior',
          buttonAttrsFn: (ch) => ch.attrs || ''
        })}

        <div class="actor-slot-spacer"></div>
      </div>

      ${extraAboveSubtitleHtml}

      <div class="theatrical-subtitle-bar dialogue-scroll-panel">
        <div class="dialogue-scroll-box from-left">
          ${isNpcHost ? `
            <div class="subtitle-speaker-row speaker-align-left">
              <span class="subtitle-speaker">${escapeHtml(activeOccupant.name)}</span>
              <span class="subtitle-speaker-rule"></span>
            </div>
          ` : ''}
          <p class="subtitle-text spoken-dialogue-text">${escapeHtml(greetingText)}</p>
        </div>
      </div>
    </div>
  `;
}

function buildBuildingInteriorChoicesAndStage(building, occupants, gameState, manifestIndex, skipFadeIn = false) {
  const nodeId = gameState.world.playerLocation.nodeId;
  const playerChar = gameState.roster.characters[gameState.playerId];
  const access = resolveVenueAccessAndHost(gameState, nodeId, building, occupants);
  const restrictedLevels = new Set([
    'gatekeeper_blocked',
    'hostile_blocked',
    'marshal_recognition_pending',
    'clerk_reception',
    'recruit_camp',
    'grassroots_barracks',
    'tavern_ground_hall',
    'allied_antechamber',
    'hostile_infiltrated_camp'
  ]);
  const visibleOccupants = restrictedLevels.has(access.accessLevel) ? [] : occupants;

  return renderFullInteriorStageHtml({
    seal: getBuildingSealChar(building),
    title: building.name,
    badge: access.badgeText || '',
    backdropSrc: resolveBuildingInteriorBackdrop(building),
    leaveAct: 'leave-bldg',
    leaveLabel: '迈步出堂',
    occupants: visibleOccupants,
    activeOccupant: access.hostActor || null,
    playerChar,
    isPrivateResidence: false,
    greetingText: access.greetingText,
    choices: (access.allowedActions || []).slice(0, 4),
    manifestIndex,
    ageContext: { year: gameState.world.year, scenarioId: gameState.scenarioId, careerTier: gameState.careerTier },
    interiorKey: building.id,
    skipFadeIn
  });
}

export function renderSettlementView(container, gameState, manifestIndex, actions, options = {}) {
  destroySettlementLocalMap();
  const isDevMode = Boolean(options.isDevMode);
  const nodeId = gameState.world.playerLocation.nodeId;
  const node = gameState.world.nodes[nodeId];
  const nodeDef = NODE_MAP[nodeId] || node;
  const pureNodeName = resolveNodeMapName(nodeDef, gameState.scenarioId) || node.name;
  const adminTitle = resolveNodeAdminTitle(nodeDef, gameState.scenarioId);
  const entryLabels = resolveNodeEntryLabels(nodeDef);
  gameState.world._activeGameState = gameState;
  const presence = getSettlementPresence(gameState.world, gameState.roster, nodeId, gameState.playerId);
  delete gameState.world._activeGameState;
  const residence = resolveResidenceProfile(gameState, nodeId);
  const ownedKey = `${nodeId}:pleasure_pavilion`;
  const ownedTavern = gameState.ownedProperties?.[ownedKey];
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const phase = gameState.world.phase;
  const poeticNote = resolveNodePoeticNote(nodeDef, gameState.scenarioId, node.prosperity);

  const openBuilding = gameState.openBuildingId
    ? presence.buildings.find((b) => b.id === gameState.openBuildingId && b.isOpenNow)
    : null;
  const openResidenceModal = Boolean(gameState.openResidenceSheet);
  const openCommissionDrawer = Boolean(gameState.openCommissionDrawer);
  if (typeof document !== 'undefined' && document.body) {
    document.body.dataset.interior = (openBuilding || openResidenceModal) ? '1' : '0';
  }

  // 推门入堂：直接切换为全屏宋画室内立绘舞台（一屏一事，绝不叠在城内建筑之上）
  if (openBuilding) {
    const sameOpen = Boolean(container.querySelector?.(`[data-interior-key="${openBuilding.id}"]`));
    container.innerHTML = buildBuildingInteriorChoicesAndStage(
      openBuilding,
      presence.byBuilding[openBuilding.id] || [],
      gameState,
      manifestIndex,
      sameOpen
    );
    attachSilkFallbackHandlers(container);
    bindSettlementActions(container, gameState, manifestIndex, actions, options);
    return;
  }

  // 推门入自宅 / 行辕客舍：直接切换为全屏豆灯室内舞台（含常驻亲随营帐席）
  if (openResidenceModal) {
    const playerChar = gameState.roster.characters[gameState.playerId];
    const chronSummary = getChronicleStatusSummary(gameState);
    const retinueList = getRecruitedRetinueList(gameState);
    const ageCtx = { year: gameState.world.year, scenarioId: gameState.scenarioId, careerTier: gameState.careerTier };
    const resChoices = [
      {
        intentTitle: '卸鞍歇息过夜',
        subNote: `养足气力至次日晨曦${residence.restCost ? `，宿资 ${formatSongCurrency(residence.restCost)}` : '，故里免宿资'}`,
        attrs: 'data-act="rest-residence"'
      },
      {
        intentTitle: '灯下整备秘技牌匣',
        subNote: '调配出阵常备与压箱绝技',
        attrs: 'data-act="open-deck-builder"'
      },
      {
        intentTitle: '封存行旅卷宗',
        subNote: '手录今日行止归入卷宗簿',
        attrs: 'data-act="open-dossier"'
      }
    ];
    if (chronSummary?.outskirtsActive && !chronSummary.outskirtsSettled) {
      resChoices.unshift({
        priority: 'primary',
        seal: '急',
        intentTitle: '购糙米急送城外破窑',
        subNote: `三百八十弟兄余粮 ${chronSummary.outskirtsRationDays} 日，出百文延五日`,
        attrs: 'data-act="relief-outskirts"'
      });
    } else if (
      nodeId === 'xiangzhou' &&
      chronSummary?.volumeId === 'vol1_jingkang_snow' &&
      !gameState.storyFlags?.completedArcs?.yue_1126_tangyin_homecoming &&
      gameState.storyFlags?.seenArrivalNodes?.kaifeng
    ) {
      resChoices.unshift({
        priority: 'primary',
        seal: '亲',
        intentTitle: '归省母亲姚氏',
        subNote: '回汤阴茅舍报一声汴京平安',
        attrs: 'data-act="story-hook" data-hook="tangyin_homecoming"'
      });
    } else if (chronSummary?.monthlyCouncilDue) {
      resChoices.unshift({
        priority: 'primary',
        seal: '朝',
        intentTitle: '赴留守司朔日大帐评定',
        subNote: '月度军政已至，宗帅点卯诸将议事',
        attrs: 'data-act="open-monthly-council"'
      });
    }

    const canAssignTwin = chronSummary?.stageId === 'grassroots_twin_cases';
    const retinueStripHtml = retinueList.length > 0 ? `
      <div class="retinue-camp-strip" aria-label="常驻亲随营帐席">
        <div class="retinue-strip-kicker">营帐同袍</div>
        <div class="retinue-strip-cards">
          ${retinueList.map((m) => {
            const assignedHere = gameState.retinue?.assignments?.wall_patrol_alley === m.id;
            const rosterChar = gameState.roster?.characters?.[m.id] || null;
            const relTier = rosterChar
              ? ensureCharacterRelationState(rosterChar).relationTier
              : resolveRelationTierFromPoints(m.loyalty || 80, true);
            const relLabel = getRelationTierMeta(relTier).label;
            const compat = evaluateCharacterCompatibility(playerChar, rosterChar || m);
            return `
              <div class="retinue-camp-card" data-retinue-id="${escapeHtml(m.id)}">
                <div class="retinue-card-avatar">
                  ${renderAgeAwarePortraitHtml(
                    { id: m.id, name: m.name, portraitId: m.portraitId },
                    manifestIndex,
                    'portrait-img',
                    ageCtx
                  )}
                </div>
                <div class="retinue-card-info">
                  <div class="retinue-card-head">
                    <strong>${escapeHtml(m.name)}</strong>
                    <span class="retinue-card-title">${escapeHtml(compat.label)} · ${escapeHtml(relLabel)}</span>
                    ${renderLampSealsHtml(relTier, { compact: true })}
                  </div>
                  <div class="retinue-card-actions">
                    <button type="button" class="retinue-act-btn" data-act="retinue-talk" data-mid="${escapeHtml(m.id)}">对饮闲谈</button>
                    <button type="button" class="retinue-act-btn" data-act="retinue-spar" data-mid="${escapeHtml(m.id)}">校场切磋</button>
                    <button type="button" class="retinue-act-btn is-gold" data-act="open-gift-pouch" data-cid="${escapeHtml(m.id)}">解囊赠宝</button>
                    ${canAssignTwin ? `<button type="button" class="retinue-act-btn is-gold" data-act="retinue-assign" data-mid="${escapeHtml(m.id)}" data-task="wall_patrol_alley">${assignedHere ? '已派暗哨' : '委派协办'}</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    container.innerHTML = renderFullInteriorStageHtml({
      seal: '宿',
      title: retinueList.length > 0 ? `${residence.title.split('（')[0]} · 亲随营帐` : residence.title.split('（')[0],
      badge: `气力 ${gameState.stamina}/100`,
      backdropSrc: resolveBuildingInteriorBackdrop({ id: 'residence' }),
      leaveAct: 'close-residence',
      leaveLabel: '步出院门',
      occupants: [],
      isPrivateResidence: true,
      activeOccupant: null,
      playerChar,
      greetingText: retinueList.length > 0
        ? `烛火微明，${retinueList.map((m) => m.name).join('、')}${retinueList.length > 1 ? '皆' : '正'}在帐下听候调遣，可对饮叙旧、切磋枪法或整备秘技。`
        : (residence.subtitle || '烛火微明，卸下鞍马风霜，可静坐整备武谱或安歇待旦。'),
      choices: resChoices.slice(0, 4),
      extraAboveSubtitleHtml: retinueStripHtml,
      manifestIndex,
      ageContext: ageCtx
    });
    attachSilkFallbackHandlers(container);
    bindSettlementActions(container, gameState, manifestIndex, actions, options);
    return;
  }

  const activeCommissionRecords = Object.values(gameState.activeCases || {})
    .filter((r) => r.status === 'accepted' || r.status === 'ready_to_report');
  const localAvailableCases = getAvailableLocalCases(gameState, nodeId);
  const totalCommissionBadge = activeCommissionRecords.length + localAvailableCases.length;
  if (totalCommissionBadge === 0 && gameState.openCommissionDrawer) {
    gameState.openCommissionDrawer = false;
  }
  const showCommissionDrawer = Boolean(openCommissionDrawer && totalCommissionBadge > 0);

  const placedBuildings = assignBuildingPlazaSlots(presence.buildings);
  const usedKeys = new Set(placedBuildings.map((x) => x.slot.key));
  const residenceSlot = !usedKeys.has('south_right')
    ? CITY_PLAZA_SLOTS[6]
    : (CITY_PLAZA_SLOTS.find((s) => !usedKeys.has(s.key)) || CITY_PLAZA_SLOTS[6]);
  const chronSummary = getChronicleStatusSummary(gameState);

  const gateBounceHtml = gameState.gateBouncePrompt ? (() => {
    const bp = gameState.gateBouncePrompt;
    const guard = bp.access?.hostActor || null;
    const bounceActs = (bp.access?.allowedActions || []).slice(0, 2);
    return `
      <div class="gate-bounce-overlay" role="dialog" aria-label="${escapeHtml(bp.access?.bounceTitle || '门前挡驾')}">
        <div class="gate-bounce-stage">
          ${guard ? `
            <div class="gate-bounce-actor">
              ${renderAgeAwarePortraitHtml(guard, manifestIndex, 'actor-portrait-img', {
                year: gameState.world.year,
                scenarioId: gameState.scenarioId,
                careerTier: gameState.careerTier
              })}
            </div>
          ` : ''}
          <div class="gate-bounce-card">
            <div class="gate-bounce-head">
              <span class="gate-bounce-seal">止</span>
              <div class="gate-bounce-titles">
                <strong>${escapeHtml(bp.access?.bounceTitle || `${bp.building?.name || '重地'}门前挡驾`)}</strong>
                <span>${escapeHtml(guard?.name || '值守门卫')} · ${escapeHtml(bp.access?.badgeText || '挡驾禁入')}</span>
              </div>
            </div>
            <p class="gate-bounce-quote">${escapeHtml(bp.access?.greetingText || '此地重门深锁，闲人不得擅入！')}</p>
            <div class="gate-bounce-actions">
              ${bounceActs.map((a) => `
                <button type="button" class="song-btn song-btn-gold song-btn-sm" ${a.attrs || ''}>${escapeHtml(a.intentTitle)}</button>
              `).join('')}
              <button type="button" class="song-btn song-btn-cinnabar song-btn-sm" data-act="dismiss-gate-bounce">退回街市</button>
            </div>
          </div>
        </div>
      </div>
    `;
  })() : '';

  const commissionDrawerHtml = showCommissionDrawer ? `
    <aside class="city-commission-drawer" aria-label="在身军令与本城差遣">
      <div class="drawer-head">
        <strong>军令与差遣 · 功勋 ${gameState.merit || 0}</strong>
        <button class="song-btn song-btn-sm" data-act="toggle-commissions">合卷</button>
      </div>
      <div class="drawer-scroll-body">
        ${activeCommissionRecords.length > 0 ? activeCommissionRecords.map((rec) => {
          const def = allCases.find((c) => c.id === rec.caseId);
          if (!def) return '';
          const daysLeft = Math.max(0, rec.deadlineDay - (gameState.world.totalDaysElapsed || 0));
          const issuerName = NODE_MAP[rec.issuerNodeId]?.name || rec.issuerNodeId;

          if (rec.status === 'ready_to_report') {
            const atIssuer = rec.issuerNodeId === nodeId;
            return `
              <div class="dark-case-card ready">
                <div class="dark-case-head">
                  <strong>${escapeHtml(def.title)}</strong>
                  <span class="city-affinity-pill">待复命</span>
                </div>
                <div class="dark-case-sub">已办妥「${escapeHtml(rec.resolvedPathTitle)}」，请归 ${escapeHtml(issuerName)} 治所复命。</div>
                ${atIssuer
                  ? `<button class="song-btn song-btn-celadon song-btn-sm" data-act="report-commission" data-cid="${escapeHtml(rec.caseId)}">当堂复命交差</button>`
                  : `<button class="song-btn song-btn-gold song-btn-sm" data-act="focus-map-node" data-target="${escapeHtml(rec.issuerNodeId)}">展图归返${escapeHtml(issuerName)}</button>`}
              </div>
            `;
          }

          return `
            <div class="dark-case-card active">
              <div class="dark-case-head">
                <strong>${escapeHtml(def.title)}</strong>
                <span class="city-affinity-pill">余 ${daysLeft} 日</span>
              </div>
              <div class="dark-case-sub">${escapeHtml(def.summary)}</div>
              <div class="dark-case-paths">
                ${def.paths.map((path) => {
                  const zhSkill = SKILL_LABEL_ZH[path.skillKey] || path.skillKey;
                  const reqNode = path.targetNodeId || def.nodeId;
                  const reqNodeName = NODE_MAP[reqNode]?.name || reqNode;
                  const isAtTarget = reqNode === nodeId;
                  return isAtTarget
                    ? `
                      <button class="song-btn song-btn-cinnabar song-btn-sm case-path-btn" data-act="exec-commission-path" data-cid="${escapeHtml(def.id)}" data-pid="${escapeHtml(path.id)}">
                        <span>当场施策：${escapeHtml(path.title)}（${escapeHtml(zhSkill)} ${path.minSkill}）</span>
                      </button>
                    `
                    : `
                      <button class="song-btn song-btn-sm case-path-btn" data-act="focus-map-node" data-target="${escapeHtml(reqNode)}">
                        <span>赴 ${escapeHtml(reqNodeName)} · ${escapeHtml(path.title)}</span>
                      </button>
                    `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('') : `<div class="interior-empty-note">怀中尚无在身军令，可揭取下方本府差遣。</div>`}

        ${localAvailableCases.length > 0 ? `
          <div class="interior-section-label">本府待领差遣</div>
          ${localAvailableCases.map((c) => `
            <div class="dark-case-card">
              <div class="dark-case-head">
                <strong>${escapeHtml(c.title)}</strong>
                <span class="city-affinity-pill">限 ${c.deadlineDays || 20} 日</span>
              </div>
              <div class="dark-case-sub">${escapeHtml(c.summary)}</div>
              <button class="song-btn song-btn-gold song-btn-sm" data-act="commission-case" data-cid="${escapeHtml(c.id)}">领受差遣文书</button>
            </div>
          `).join('')}
        ` : ''}
      </div>
    </aside>
  ` : '';

  // SPEC-150: 大地图重返汤阴（非焦土态）100% 复用与序章同源的 LocalScrollMapCanvas 局部小舆图
  const useTangyinLocalMap = Boolean(
    nodeId === 'xiangzhou' &&
    node.prosperity !== 'scorched' &&
    (gameState.scenarioId === '1126_jingkang' || nodeDef?.cultureTemplate === 'tangyin_hometown')
  );

  if (useTangyinLocalMap) {
    const defaultWhisper = `重返故里${pureNodeName}（${PHASE_LABELS[phase]}）：拖拽平移、滚轮缩放，轻点七处院落沿村道步入，或点北道官道出镇归大舆图。`;
    const localNodeStates = {};
    const bldgByLocalId = {};
    const upgradeSet = new Set(gameState.storyFlags?.tangyinLegacy?.upgrades || gameState.prologue?.villageUpgrades || []);

    for (const b of presence.buildings || []) {
      const lid = TANGYIN_BUILDING_TO_LOCAL_ID[b.id];
      if (!lid) continue;
      bldgByLocalId[lid] = b;
      const occs = presence.byBuilding[b.id] || [];
      const venuePreview = resolveVenueAccessAndHost(gameState, nodeId, b, occs);
      const isGateBlocked = venuePreview.entryBehavior !== 'enter_interior';
      const hasWarmCue = Boolean(occs.length > 0 || venuePreview.hasStoryPresenceCue);
      localNodeStates[lid] = {
        displayName: b.name,
        seal: getBuildingSealChar(b),
        role: (b.isOpenNow && !isGateBlocked && hasWarmCue) ? 'optional' : 'quiet',
        isOpenNow: Boolean(b.isOpenNow),
        isGateLocked: Boolean(b.isOpenNow && isGateBlocked),
        hasPeople: Boolean(b.isOpenNow && !isGateBlocked && hasWarmCue),
        upgraded: (lid === 'market' && upgradeSet.has('market_scale_shed')) || (lid === 'tavern' && upgradeSet.has('village_watch_porridge')),
        note: !b.isOpenNow
          ? '门扉落锁 · 歇业打烊'
          : (isGateBlocked ? `${venuePreview.badgeText || '门禁森严'} · 叩门问询` : (venuePreview.hostActor?.name ? `${venuePreview.hostActor.name}在堂 · 推门入内` : `${b.role || '汤阴设施'} · 推门入内`))
      };
    }

    localNodeStates.cottage = {
      displayName: residence.title.split('（')[0] || '岳家茅舍',
      seal: '宿',
      role: 'optional',
      isOpenNow: true,
      hasPeople: true,
      upgraded: upgradeSet.has('cottage_hearth'),
      note: `气力 ${gameState.stamina}/100 · 歇宿、整备武谱与亲随营帐`
    };
    localNodeStates.north_road_exit = {
      displayName: '北道官道',
      seal: '行',
      role: 'quiet',
      isOpenNow: true,
      isWorldExit: true,
      note: '出镇踏上磁相北道，归返《千里江山》大舆图'
    };

    const currentLocalId = gameState._tangyinLocalNodeId || 'north_road_exit';

    container.innerHTML = `
      <div class="tangyin-local-map-stage tangyin-settlement-map-stage phase-${escapeHtml(phase)}" data-phase="${escapeHtml(phase)}" data-tangyin-local-map="1">
        <canvas class="tangyin-local-map-canvas" id="settlement-local-map-canvas" aria-label="${escapeHtml(pureNodeName)}局部小舆图"></canvas>
        <div class="tangyin-local-map-controls" aria-label="汤阴小舆图镜头控制">
          <button type="button" class="world-lens-btn" id="btn-settle-local-zoom-in" title="放大汤阴舆图">放大</button>
          <span class="world-lens-sep" aria-hidden="true"></span>
          <button type="button" class="world-lens-btn" id="btn-settle-local-zoom-out" title="缩小汤阴舆图">缩小</button>
          <span class="world-lens-sep" aria-hidden="true"></span>
          <button type="button" class="world-lens-btn" id="btn-settle-local-center" title="居中全览汤阴">全览</button>
        </div>

        ${renderSongPlacePlaqueHtml({
          seal: entryLabels.dockLabel[0] || '城',
          title: pureNodeName,
          badge: `${adminTitle} · ${PHASE_LABELS[phase]}`,
          note: poeticNote,
          extraClass: 'settlement-hero-banner'
        })}

        ${chronSummary ? `
          <div class="vol-chronicle-strip" aria-label="本传卷章态势">
            <span class="vol-strip-seal">${escapeHtml(chronSummary.volumeShortTitle)}</span>
            <span class="vol-strip-stage">${escapeHtml(chronSummary.stageShortLabel)}</span>
            <span class="vol-strip-sep" aria-hidden="true">·</span>
            <span class="vol-strip-metric ${chronSummary.jinPressure >= 65 ? 'is-urgent' : ''}">金骑压力 ${chronSummary.jinPressure}</span>
            ${chronSummary.outskirtsActive ? `
              <span class="vol-strip-sep" aria-hidden="true">·</span>
              <span class="vol-strip-metric ${chronSummary.outskirtsRationDays <= 3 ? 'is-urgent' : ''}">城外弟兄余粮 ${chronSummary.outskirtsRationDays}日</span>
            ` : ''}
            ${chronSummary.monthlyCouncilDue ? `
              <button type="button" class="vol-strip-action" data-act="open-monthly-council">朔日大帐评定</button>
            ` : ''}
          </div>
        ` : ''}

        <div class="city-top-actions">
          ${totalCommissionBadge > 0 ? `
            <button class="song-btn song-btn-gold song-btn-sm" data-act="toggle-commissions">
              军令差遣 · ${totalCommissionBadge}
            </button>
          ` : ''}
          <button class="song-btn song-btn-cinnabar song-btn-sm" data-act="back-world">出城行脚</button>
        </div>

        ${isDevMode ? `
          <div class="city-dev-bar">
            <button class="song-btn song-btn-sm" data-dev-act="dev-prosperity">切换兴衰</button>
            <button class="song-btn song-btn-sm" data-dev-act="dev-duel">直通对决</button>
            <button class="song-btn song-btn-sm" data-dev-act="dev-battle">直通战棋</button>
          </div>
        ` : ''}

        <nav class="tangyin-map-a11y-list sr-only" aria-label="汤阴镇内设施快捷入口">
          ${(presence.buildings || []).map((b) => `
            <button type="button" data-act="visit-bldg" data-bldg="${escapeHtml(b.id)}" ${b.isOpenNow ? '' : 'disabled'}>${escapeHtml(b.name)}</button>
          `).join('')}
          <button type="button" data-act="toggle-residence">${escapeHtml(residence.title.split('（')[0] || '岳家茅舍')}</button>
          <button type="button" data-act="back-world">北道官道</button>
        </nav>

        ${gateBounceHtml}
        ${commissionDrawerHtml}

        <div class="tangyin-map-hover-pill hidden" id="settlement-local-hover-pill" aria-live="polite">
          <span class="tangyin-map-hover-text" id="settlement-local-whisper-text">${escapeHtml(defaultWhisper)}</span>
        </div>
      </div>
    `;

    attachSilkFallbackHandlers(container);
    const hoverPillEl = container.querySelector('#settlement-local-hover-pill');
    const whisperEl = container.querySelector('#settlement-local-whisper-text');
    const localCanvasEl = container.querySelector('#settlement-local-map-canvas');
    if (localCanvasEl) {
      activeSettlementLocalMap = new LocalScrollMapCanvas(localCanvasEl, {
        mapDimensions: TANGYIN_MAP_DIMENSIONS,
        mapImageSrc: './assets/map/tangyin_town_map_hd.jpg',
        nodes: TANGYIN_LOCAL_NODES,
        edges: TANGYIN_LOCAL_EDGES,
        findPathFn: findTangyinLocalPath,
        onHoverNode: (hoveredLocalId) => {
          if (!whisperEl || !hoverPillEl) return;
          const st = hoveredLocalId ? localNodeStates[hoveredLocalId] : null;
          if (st) {
            whisperEl.textContent = `${st.displayName} — ${st.note}`;
            hoverPillEl.classList.remove('hidden');
          } else {
            whisperEl.textContent = defaultWhisper;
            hoverPillEl.classList.add('hidden');
          }
        },
        onActivateNode: (arrivedLocalId) => {
          gameState._tangyinLocalNodeId = arrivedLocalId;
          if (arrivedLocalId === 'north_road_exit') {
            actions.switchStage?.('world');
            return;
          }
          if (arrivedLocalId === 'cottage') {
            gameState.openResidenceSheet = true;
            gameState.openBuildingId = null;
            gameState.openCommissionDrawer = false;
            renderSettlementView(container, gameState, manifestIndex, actions, options);
            return;
          }
          const targetBldg = bldgByLocalId[arrivedLocalId];
          if (!targetBldg) return;
          if (!targetBldg.isOpenNow) {
            if (whisperEl && hoverPillEl) {
              whisperEl.textContent = `${targetBldg.name}入夜已门扉落锁，明日天明再来罢。`;
              hoverPillEl.classList.remove('hidden');
            }
            return;
          }
          gameState.openResidenceSheet = false;
          gameState.openCommissionDrawer = false;
          gameState.selectedInteriorOccupantId = null;
          actions.visitBuilding?.(targetBldg.id);
        },
        onDismiss: () => {
          if (gameState.openCommissionDrawer) {
            gameState.openCommissionDrawer = false;
            renderSettlementView(container, gameState, manifestIndex, actions, options);
            return;
          }
          if (whisperEl && hoverPillEl) {
            whisperEl.textContent = defaultWhisper;
            hoverPillEl.classList.add('hidden');
          }
        }
      });
      activeSettlementLocalMap.currentNodeId = currentLocalId;
      activeSettlementLocalMap.lastViewModel = {
        phase,
        currentNodeId: currentLocalId,
        visibleNodeIds: TANGYIN_LOCAL_NODES.map((n) => n.id),
        nodeStates: localNodeStates
      };
      activeSettlementLocalMap.frameLocalFocus(currentLocalId);
      activeSettlementLocalMap.render(activeSettlementLocalMap.lastViewModel);

      container.querySelector('#btn-settle-local-zoom-in')?.addEventListener('click', (e) => {
        e.stopPropagation();
        activeSettlementLocalMap?.adjustZoom(0.16);
      });
      container.querySelector('#btn-settle-local-zoom-out')?.addEventListener('click', (e) => {
        e.stopPropagation();
        activeSettlementLocalMap?.adjustZoom(-0.16);
      });
      container.querySelector('#btn-settle-local-center')?.addEventListener('click', (e) => {
        e.stopPropagation();
        activeSettlementLocalMap?.frameLocalFocus();
      });
    }

    bindSettlementActions(container, gameState, manifestIndex, actions, options);
    return;
  }

  container.innerHTML = `
    <div class="city-panorama-stage phase-${escapeHtml(phase)}" data-phase="${escapeHtml(phase)}">
      <img class="city-panorama-bg" src="./assets/city/bg_song_city_panorama.jpg" alt="${escapeHtml(node.name)}城内全景" />
      <div class="city-panorama-atmosphere"></div>

      ${renderSongPlacePlaqueHtml({
        seal: entryLabels.dockLabel[0] || '城',
        title: pureNodeName,
        badge: `${adminTitle} · ${PHASE_LABELS[phase]}`,
        note: poeticNote,
        extraClass: 'settlement-hero-banner'
      })}

      ${chronSummary ? `
        <div class="vol-chronicle-strip" aria-label="本传卷章态势">
          <span class="vol-strip-seal">${escapeHtml(chronSummary.volumeShortTitle)}</span>
          <span class="vol-strip-stage">${escapeHtml(chronSummary.stageShortLabel)}</span>
          <span class="vol-strip-sep" aria-hidden="true">·</span>
          <span class="vol-strip-metric ${chronSummary.jinPressure >= 65 ? 'is-urgent' : ''}">金骑压力 ${chronSummary.jinPressure}</span>
          ${chronSummary.outskirtsActive ? `
            <span class="vol-strip-sep" aria-hidden="true">·</span>
            <span class="vol-strip-metric ${chronSummary.outskirtsRationDays <= 3 ? 'is-urgent' : ''}">城外弟兄余粮 ${chronSummary.outskirtsRationDays}日</span>
          ` : ''}
          ${chronSummary.monthlyCouncilDue ? `
            <button type="button" class="vol-strip-action" data-act="open-monthly-council">朔日大帐评定</button>
          ` : ''}
        </div>
      ` : ''}

      <div class="city-top-actions">
        ${totalCommissionBadge > 0 ? `
          <button class="song-btn song-btn-gold song-btn-sm" data-act="toggle-commissions">
            军令差遣 · ${totalCommissionBadge}
          </button>
        ` : ''}
        <button class="song-btn song-btn-cinnabar song-btn-sm" data-act="back-world">出城行脚</button>
      </div>

      ${isDevMode ? `
        <div class="city-dev-bar">
          <button class="song-btn song-btn-sm" data-dev-act="dev-prosperity">切换兴衰</button>
          <button class="song-btn song-btn-sm" data-dev-act="dev-duel">直通对决</button>
          <button class="song-btn song-btn-sm" data-dev-act="dev-battle">直通战棋</button>
        </div>
      ` : ''}

      <!-- 纯净 2.5D 北宋实体建筑全景（在城人物归入各自堂内，底部零卡片墙遮挡） -->
      <div class="city-entities-layer" aria-label="城中实体建筑">
        ${placedBuildings.map(({ building, slot }) => {
          const occs = presence.byBuilding[building.id] || [];
          const hasSuspicious = occs.some((o) => o.hasCatchableOffense);
          const sealChar = getBuildingSealChar(building);
          const spriteSrc = resolveEntityBuildingSprite(building);
          const venuePreview = resolveVenueAccessAndHost(gameState, nodeId, building, occs);
          const isGateBlocked = venuePreview.entryBehavior !== 'enter_interior';
          const hasWarmCue = Boolean(occs.length > 0 || venuePreview.hasStoryPresenceCue);
          const occSummary = isGateBlocked
            ? escapeHtml(venuePreview.badgeText || '门禁森严')
            : venuePreview.storyPresenceLabel
              ? escapeHtml(venuePreview.storyPresenceLabel)
              : (venuePreview.hostActor?.name ? `${escapeHtml(venuePreview.hostActor.name)} 在堂` : '');
          const classes = [
            'city-entity-building',
            building.isOpenNow ? 'is-open' : 'is-closed',
            isGateBlocked ? 'is-gate-locked' : '',
            building.isOpenNow && !isGateBlocked && hasSuspicious ? 'has-plot' : '',
            building.isOpenNow && !isGateBlocked && (hasWarmCue || venuePreview.accessLevel === 'recruit_camp' || venuePreview.accessLevel === 'marshal_recognition_pending') ? 'has-people' : ''
          ].filter(Boolean).join(' ');

          return `
            <button
              class="${classes}"
              style="left:${slot.left};top:${slot.top};width:${slot.width};z-index:${slot.z};"
              data-act="visit-bldg"
              data-bldg="${escapeHtml(building.id)}"
              aria-label="${escapeHtml(building.name)} · ${building.isOpenNow ? (isGateBlocked ? '叩门问询' : '推门入内') : '门扉落锁'}"
              ${building.isOpenNow ? '' : 'disabled'}
            >
              <span class="city-eave-plaque">
                <span class="city-eave-seal">${sealChar}</span>
                <span class="city-eave-name">${escapeHtml(building.name)}</span>
                ${!building.isOpenNow ? '<span class="city-eave-lock">闭户</span>' : (isGateBlocked ? '<span class="city-eave-ward">门禁</span>' : (hasSuspicious ? '<span class="city-lantern-dot alert"></span>' : hasWarmCue ? '<span class="city-lantern-dot warm"></span>' : ''))}
              </span>
              <img class="city-entity-img" src="${escapeHtml(spriteSrc)}" alt="${escapeHtml(building.name)}" />
              <span class="city-entity-tooltip">
                ${occSummary ? `<span class="city-tip-occ">${occSummary}</span>` : `<span>${escapeHtml(building.role)}</span>`}
                <span class="city-tip-action">${building.isOpenNow ? (isGateBlocked ? '叩门问询' : '推门入内') : '门扉落锁'}</span>
              </span>
            </button>
          `;
        }).join('')}

        <button
          class="city-entity-building is-open is-residence residence-anchor-card"
          style="left:${residenceSlot.left};top:${residenceSlot.top};width:${residenceSlot.width};z-index:${residenceSlot.z};"
          data-act="toggle-residence"
          aria-label="${escapeHtml(residence.title)}"
        >
          <span class="city-eave-plaque residence-plaque">
            <span class="city-eave-seal res">宿</span>
            <span class="city-eave-name">${escapeHtml(residence.title.split('（')[0])}</span>
            <span class="city-lantern-dot warm"></span>
          </span>
          <img class="city-entity-img" src="./assets/city/bldg_cottage.png" alt="${escapeHtml(residence.title)}" />
          <span class="city-entity-tooltip">
            <span>气力 ${gameState.stamina}/100 · 歇宿 · 武谱 · 卷宗</span>
            <span class="city-tip-action">推门入舍</span>
          </span>
        </button>
      </div>

      ${gateBounceHtml}
      ${commissionDrawerHtml}
    </div>
  `;

  attachSilkFallbackHandlers(container);
  bindSettlementActions(container, gameState, manifestIndex, actions, options);
}

function bindSettlementActions(container, gameState, manifestIndex, actions, options) {
  const isDevMode = Boolean(options?.isDevMode);
  container.querySelectorAll('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'open-yijian') actions.openCabinetTab?.('yijian');
      if (act === 'back-world') actions.switchStage?.('world');
      if (act === 'focus-occupant') {
        gameState.selectedInteriorOccupantId = btn.dataset.cid;
        renderSettlementView(container, gameState, manifestIndex, actions, options);
      }
      if (act === 'toggle-residence') {
        gameState.openResidenceSheet = !gameState.openResidenceSheet;
        gameState.openBuildingId = null;
        gameState.openCommissionDrawer = false;
        renderSettlementView(container, gameState, manifestIndex, actions, options);
      }
      if (act === 'close-residence') {
        gameState.openResidenceSheet = false;
        renderSettlementView(container, gameState, manifestIndex, actions, options);
      }
      if (act === 'toggle-commissions') {
        gameState.openCommissionDrawer = !gameState.openCommissionDrawer;
        gameState.openResidenceSheet = false;
        renderSettlementView(container, gameState, manifestIndex, actions, options);
      }
      if (act === 'rest-residence') {
        gameState.openResidenceSheet = false;
        actions.restResidence?.();
      }
      if (act === 'retinue-talk') {
        gameState.openResidenceSheet = false;
        actions.retinueTalk?.(btn.dataset.mid);
      }
      if (act === 'retinue-spar') {
        gameState.openResidenceSheet = false;
        actions.retinueSpar?.(btn.dataset.mid);
      }
      if (act === 'retinue-assign') {
        actions.retinueAssign?.(btn.dataset.mid, btn.dataset.task);
      }
      if (act === 'relief-outskirts') {
        actions.reliefOutskirts?.();
      }
      if (act === 'open-monthly-council') {
        gameState.openResidenceSheet = false;
        gameState.openBuildingId = null;
        actions.openMonthlyCouncil?.();
      }
      if (act === 'open-deck-builder') actions.openDeckBuilder?.();
      if (act === 'open-dossier') actions.openDossier?.();
      if (act === 'visit-bldg') {
        gameState.openResidenceSheet = false;
        gameState.openCommissionDrawer = false;
        gameState.selectedInteriorOccupantId = null;
        actions.visitBuilding?.(btn.dataset.bldg);
      }
      if (act === 'leave-bldg') {
        gameState.selectedInteriorOccupantId = null;
        actions.leaveBuilding?.();
      }
      if (act === 'story-hook') {
        actions.triggerStoryHook?.(btn.dataset.hook, {
          buildingId: btn.dataset.bldg || gameState.openBuildingId,
          dutyStage: btn.dataset.dutyStage || null
        });
      }
      if (act === 'dismiss-gate-bounce') {
        gameState.gateBouncePrompt = null;
        renderSettlementView(container, gameState, manifestIndex, actions, options);
      }
      if (act === 'goto-barracks-recruit') {
        gameState.gateBouncePrompt = null;
        gameState.selectedInteriorOccupantId = null;
        actions.visitBuilding?.('barracks');
      }
      if (act === 'goto-market-ward') {
        gameState.gateBouncePrompt = null;
        gameState.selectedInteriorOccupantId = null;
        actions.visitBuilding?.('market_ward');
      }
      if (act === 'goto-yamen-hall') {
        gameState.gateBouncePrompt = null;
        gameState.selectedInteriorOccupantId = null;
        actions.visitBuilding?.('yamen');
      }
      if (act === 'goto-capital-granary') {
        gameState.gateBouncePrompt = null;
        gameState.selectedInteriorOccupantId = null;
        actions.visitBuilding?.('capital_granary');
      }
      if (act === 'fanlou-ground-drink') actions.drinkGroundWine?.();
      if (act === 'fanlou-try-upstairs') actions.tryAscendUpperFloor?.();
      if (act === 'gatekeeper-present-token') actions.presentGateToken?.();
      if (act === 'gatekeeper-inquire') actions.inquireVenue?.();
      if (act === 'hostile-scout') actions.scoutHostile?.();
      if (act === 'allied-barracks-endorse') actions.alliedBarracksEndorse?.();
      if (act === 'allied-joint-defense') actions.alliedJointDefense?.();
      if (act === 'tangyin-hometown-act') actions.tangyinHometownAct?.(btn.dataset.hact);
      if (act === 'acquire-infiltration-pass') actions.acquireInfiltrationPass?.();
      if (act === 'sabotage-hostile-camp') actions.sabotageHostileCamp?.();
      if (act === 'yamen-council') actions.attendCouncil?.(btn.dataset.topic);
      if (act === 'room-debate') actions.enterRoomDebate?.();
      if (act === 'room-martial-spar') actions.enterRoomMartialSpar?.();
      if (act === 'room-expedition-battle') actions.enterContextualBattle?.();
      if (act === 'market-trade') actions.conductTrade?.(btn.dataset.trade);
      if (act === 'open-market-shop') actions.openMarketShop?.();
      if (act === 'open-gift-pouch') actions.openGiftPouch?.(btn.dataset.cid);
      if (act === 'nightlife') actions.runNightlife?.(btn.dataset.nl);
      if (act === 'buy-tavern') actions.buyTavern?.();
      if (act === 'upgrade-tavern') actions.upgradeTavern?.();
      if (act === 'collect-wiretap') actions.collectWiretap?.();
      if (act === 'char-rescue') actions.interactChar?.(btn.dataset.cid, 'battlefield_rescue');
      if (act === 'char-bribe') actions.interactChar?.(btn.dataset.cid, 'bribe_gold');
      if (act === 'commission-case') actions.commissionCase?.(btn.dataset.cid);
      if (act === 'exec-commission-path') actions.execCommissionPath?.(btn.dataset.cid, btn.dataset.pid);
      if (act === 'report-commission') actions.reportCommission?.(btn.dataset.cid);
      if (act === 'focus-map-node') {
        gameState.openCommissionDrawer = false;
        actions.focusMapTarget?.(btn.dataset.target);
      }
    });
  });

  if (isDevMode) {
    container.querySelectorAll('[data-dev-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.devAct === 'dev-prosperity') actions.devCycleNodeProsperity?.();
        if (btn.dataset.devAct === 'dev-duel') actions.switchStage?.('duel');
        if (btn.dataset.devAct === 'dev-battle') actions.switchStage?.('battle');
      });
    });
  }
}

export function renderDuelView(container, gameState, manifestIndex, actions, options = {}) {
  renderSongFudaDuelStage(container, {
    gameState,
    session: gameState.activeDuel,
    manifestIndex,
    actions,
    isDevMode: Boolean(options.isDevMode),
    isPrologueContext: false
  });
}
