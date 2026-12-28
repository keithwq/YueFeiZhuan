/**
 * SPEC-103 / SPEC-126:
 * - 无宵禁昼夜聚落人流、抓把柄、过客/东家分层
 * - 太阁式私域锚点「自宅 / 行辕客舍 / 帅府书斋」歇息回气力与战前 7+2 秘技牌匣构筑
 * - 坊市特产行商生利 + 治所升堂献策 + 本城领差 -> 异地驻场破局 -> 归衙当堂复命晋阶全闭环
 */
import { NODE_MAP, resolveNodeMapName } from '../data/corridor_15_nodes.js';
import { STORY_SUPPORTING_CAST } from '../data/chronicle_story_arcs.js';
import { CARD_BY_ID } from '../data/duel_cards_and_fields.js';
import { advancePhase, assertPlayerPresentAtNode } from './world_clock_and_travel.js';
import { revealIntel } from './intel_fog_and_dibao.js';
import { formatSongCurrency, gainCultivation, roundSongGuan } from './character_career_and_ledger.js';
import {
  addTreasureToPouch,
  ensureCharacterRelationState,
  equipTreasure,
  evaluateCharacterCompatibility
} from './pouch_and_affinity_engine.js';
import { promoteCareerTier } from './prologue_and_progression.js';
import { hasMatchingStoryHook } from './story_arc_dispatcher.js';
import {
  NIGHTLIFE_ACTIVITIES,
  NPC_DAILY_SCHEDULES,
  SONG_CASES_CATALOG
} from '../data/song_cases_and_nightlife.js';

const SONG_ALLIED_FACTIONS = new Set([
  'song_court',
  'song_yue',
  'song_han',
  'song_wu',
  'song_zhang',
  'loyalist_band'
]);
const NORTHERN_JIN_FACTIONS = new Set(['jin_yanjing', 'jin_shangjing', 'wei_qi', 'puppet_qi']);

function getCampGroup(faction) {
  if (SONG_ALLIED_FACTIONS.has(faction)) return 'song_allies';
  if (NORTHERN_JIN_FACTIONS.has(faction)) return 'northern_jin';
  return faction || 'neutral';
}

export function ensureStoryFlags(gameState) {
  if (!gameState.storyFlags || typeof gameState.storyFlags !== 'object') {
    gameState.storyFlags = {};
  }
  const sf = gameState.storyFlags;
  if (!sf.seenArrivalNodes || typeof sf.seenArrivalNodes !== 'object') sf.seenArrivalNodes = {};
  if (!sf.completedArcs || typeof sf.completedArcs !== 'object') sf.completedArcs = {};
  if (!Array.isArray(sf.recommendations)) sf.recommendations = [];
  if (!sf.grassrootsDuty || typeof sf.grassrootsDuty !== 'object') {
    sf.grassrootsDuty = {
      status: 'none',
      nodeId: null,
      dutyId: null,
      meritCount: 0,
      branch: null,
      readyForRecommendation: false
    };
  }
  if (!sf.marshalRecognizedByNode || typeof sf.marshalRecognizedByNode !== 'object') {
    sf.marshalRecognizedByNode = {};
  }
  if (typeof sf.pendingCourtMartial !== 'boolean') sf.pendingCourtMartial = false;
  return sf;
}

/**
 * SPEC-140: 解析主角与目标聚落的主客阵营与管辖关系
 * 返回：'own_seat' | 'same_camp_subordinate' | 'allied_guest' | 'civilian_or_vagrant' | 'hostile_infiltration'
 */
export function resolveJurisdictionRelation(gameState, nodeId) {
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId;
  const node = gameState?.world?.nodes?.[nid];
  if (!node) return 'civilian_or_vagrant';

  const player = gameState?.roster?.characters?.[gameState.playerId];
  const playerFaction = player?.faction || 'song_court';
  const nodeFaction = node.faction || 'song_court';
  const careerTier = Math.max(1, Number(gameState?.careerTier) || 1);
  const sf = ensureStoryFlags(gameState);

  // 1. 敌我阵营隔离优先于一切阶位
  if (getCampGroup(playerFaction) !== getCampGroup(nodeFaction)) {
    return 'hostile_infiltration';
  }

  const positions = Array.isArray(player?.positions) && player.positions.length
    ? player.positions
    : (player?.initialPost ? [player.initialPost] : []);
  const hasOfficialPostHere = positions.some((p) => p.nodeId === nid && p.type === 'court_commission');
  const isBanditChiefHere = positions.some((p) => p.nodeId === nid && p.type === 'bandit_chief');

  // 2. 本镇主官 / 寨主 / 开府统帅直辖地
  if (
    node.governorId === gameState.playerId ||
    (isBanditChiefHere && node.nodeType === 'stronghold_bandit') ||
    (careerTier >= 4 && hasOfficialPostHere)
  ) {
    return 'own_seat';
  }

  // 3. 白身布衣或无官阶行商游侠
  const commissionedPosts = positions.filter((p) => p.type === 'court_commission' || p.type === 'bandit_chief');
  const chronicleSeatId = gameState?.chronicle?.mode === 'yuefei_chronicle'
    ? (gameState.scenarioId === '1126_jingkang' ? 'kaifeng' : 'ezhou')
    : null;
  const effectiveEnlistedNodeId = sf.enlistedNodeId || (careerTier >= 2 ? chronicleSeatId : null);
  const hasAnyMilitaryOrCourtPost = commissionedPosts.length > 0 || Boolean(effectiveEnlistedNodeId);
  if (careerTier <= 1 || !hasAnyMilitaryOrCourtPost) {
    return 'civilian_or_vagrant';
  }

  // 4. 本阵营驻地属官（在此镇入伍/任职/获本镇主帅识拔；若已隶他镇军籍则赴故里州府按客将礼法分流）
  const hasPostElsewhere = Boolean(
    commissionedPosts.some((p) => p.nodeId && p.nodeId !== nid) ||
    (effectiveEnlistedNodeId && effectiveEnlistedNodeId !== nid)
  );
  const isPostedHere = Boolean(
    hasOfficialPostHere ||
    effectiveEnlistedNodeId === nid ||
    sf.marshalRecognizedByNode?.[nid] ||
    (!hasPostElsewhere && playerFaction === nodeFaction && player?.homeNodeId === nid)
  );
  if (isPostedHere) {
    return 'same_camp_subordinate';
  }

  // 5. 同阵营友军客将过境他城
  return 'allied_guest';
}

function findActiveMissionPathsForNode(gameState, nodeId) {
  const allCases = [...SONG_CASES_CATALOG, ...(gameState?.customCases || [])];
  const out = [];
  for (const rec of Object.values(gameState?.activeCases || {})) {
    if (rec.status !== 'accepted') continue;
    const def = allCases.find((c) => c.id === rec.caseId);
    if (!def) continue;
    for (const p of def.paths || []) {
      if ((p.targetNodeId || def.nodeId) === nodeId) {
        out.push({ caseDef: def, pathDef: p });
      }
    }
  }
  return out;
}

/**
 * SPEC-140: 宋代五阶门第重力与主客阵营礼法唯一准入矩阵
 * 依据 (careerTier 1..5 × 社会位置 × 阵营主客关系) 决定任意建筑的出面接待人、迎客辞与合法动作集合
 */
export function resolveVenueAccessAndHost(gameState, nodeId, building, occupants = []) {
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId;
  const node = gameState?.world?.nodes?.[nid];
  const nodeDef = NODE_MAP[nid] || node || { id: nid, name: nid };
  const nodeName = resolveNodeMapName(nodeDef, gameState?.scenarioId) || node?.name || nid;
  const bid = building?.id || '';
  const careerTier = Math.max(1, Number(gameState?.careerTier) || 1);
  const jurisdiction = resolveJurisdictionRelation(gameState, nid);
  const sf = ensureStoryFlags(gameState);

  const activeOccEntry = occupants.find((o) => o.charId === gameState?.selectedInteriorOccupantId) || occupants[0] || null;
  const activeOccupant = activeOccEntry ? (gameState?.roster?.characters?.[activeOccEntry.charId] || activeOccEntry) : null;
  const resolvedOccupantHost = activeOccupant
    ? { ...activeOccupant, id: activeOccEntry.charId, charId: activeOccEntry.charId, name: activeOccEntry.name }
    : null;

  const isKaifeng1126 = nid === 'kaifeng' && gameState?.scenarioId === '1126_jingkang';
  const readyToReportHere = Object.values(gameState?.activeCases || {}).filter(
    (r) => r.status === 'ready_to_report' && r.issuerNodeId === nid
  );
  const activeMissionPathsHere = findActiveMissionPathsForNode(gameState, nid);
  const ownedTavern = Boolean(gameState?.ownedProperties?.[`${nid}:pleasure_pavilion`]);

  // ========== 1. 治所牙帐 / 留守司 / 皇城司暗衙 ==========
  if (bid === 'yamen' || bid === 'imperial_secret_office') {
    if (jurisdiction === 'hostile_infiltration') {
      const actions = [];
      const chron = gameState?.chronicle;
      if (
        nid === 'fengling_ferry' &&
        careerTier === 2 &&
        chron?.mode === 'yuefei_chronicle' &&
        chron.huazhouBranch === 'obey_order' &&
        !chron.wangYanMetInVol1
      ) {
        actions.push({
          id: 'fengling_branch_b_wangyan',
          priority: 'primary',
          seal: '令',
          intentTitle: '星夜会合八字军王彦',
          subNote: '持刘浩密札联手截查金骑铁证',
          attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="fengling_branch_b"'
        });
      }
      for (const item of activeMissionPathsHere.slice(0, 1)) {
        actions.push({
          id: `mission_${item.pathDef.id}`,
          priority: 'primary',
          seal: '令',
          intentTitle: item.pathDef.title.slice(0, 12),
          subNote: '趁夜色潜行完成在身军令',
          attrs: `data-act="exec-commission-path" data-cid="${item.caseDef.id}" data-pid="${item.pathDef.id}"`
        });
      }
      actions.push({
        id: 'hostile_scout',
        intentTitle: '潜伏辕门暗探敌情',
        subNote: '混入往来民夫窥探守军虚实',
        attrs: 'data-act="hostile-scout"'
      });
      return {
        accessLevel: 'hostile_blocked',
        entryBehavior: (actions.length > 1) ? 'enter_interior' : 'bounce_at_gate',
        bounceTitle: `${nodeName}敌衙森严 · 甲士挡驾`,
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.hostile_sentry,
        badgeText: '敌衙森严 · 严禁近前',
        greetingText: `${nodeName}现为敌军重兵据守，大衙阶前甲士林立、刀戟森然，但有异动立遭盘查缉拿。`,
        allowedActions: actions,
        blockedReason: '潜入敌占聚落，敌衙森严把守严禁升堂献策'
      };
    }

    // Tier 1 白身布衣：全图 15 据点 100% 门官挡驾弹出（太阁 3 式被弹回街景，主帅绝不越阶坐堂）
    if (careerTier <= 1) {
      const gatekeeper = isKaifeng1126
        ? STORY_SUPPORTING_CAST.kaifeng_gatekeeper
        : { ...STORY_SUPPORTING_CAST.yamen_gatekeeper, name: `${nodeName}衙门门官` };
      const hasRoster = sf.recommendations.includes('ji_qian_roster');
      const hasAnyToken = sf.recommendations.length > 0;
      const isVol1SnubPending = isKaifeng1126 && gameState?.chronicle?.mode === 'yuefei_chronicle' && !sf.completedArcs?.yue_1126_duchong_gate_snub;
      const actions = [];
      if (isVol1SnubPending) {
        actions.push({
          id: 'knock_yamen_duchong_snub',
          priority: 'primary',
          seal: '禀',
          intentTitle: '递刺求见宗留守',
          subNote: '上前向值守门官问明投军门径',
          attrs: 'data-act="story-hook" data-hook="venue_threshold" data-bldg="yamen"'
        });
      }
      if (hasAnyToken) {
        actions.push({
          id: 'present_token',
          priority: 'primary',
          seal: '帖',
          intentTitle: hasRoster ? '呈递河朔义勇投名状' : '呈递名士荐书通传',
          subNote: hasRoster
            ? '请门官核验名册出具转帖直赴校场'
            : '请门官查验荐书出具引荐手帖',
          attrs: 'data-act="gatekeeper-present-token"'
        });
      }
      actions.push({
        id: 'read_recruit_notice',
        priority: isVol1SnubPending || hasAnyToken ? 'secondary' : 'primary',
        seal: isVol1SnubPending || hasAnyToken ? '' : '募',
        intentTitle: isKaifeng1126 ? '赴城西校场投刘浩' : '赴防务校场应募',
        subNote: isKaifeng1126
          ? '依门官所指前往城西校场验枪点验'
          : '依军门礼法先赴本镇校场验艺入伍',
        attrs: 'data-act="goto-barracks-recruit"'
      });
      return {
        accessLevel: 'gatekeeper_blocked',
        entryBehavior: isVol1SnubPending ? 'trigger_story_then_bounce' : 'bounce_at_gate',
        gateStoryHook: isVol1SnubPending ? { hookType: 'venue_threshold', payload: { buildingId: 'yamen' } } : null,
        bounceTitle: isKaifeng1126 ? '留守司辕门挡驾' : `${nodeName}府衙门官挡驾`,
        jurisdiction,
        hostActor: gatekeeper,
        badgeText: isKaifeng1126 ? '杜府门官把守 · 白身止步' : '白身止步 · 门官挡驾',
        greetingText: isKaifeng1126
          ? '「止步！此乃东京留守司大衙，副留守杜大人早有严谕：无阶白身岂敢擅闯帅堂？欲投军，速去城西防务校场寻刘统制搬石锁验枪！」'
          : `「止步！${nodeName}府衙重地岂容白身布衣径入正堂？欲从军立功，先赴防务校场应募验艺；若怀名士荐书或奇功状，亦可递刺听候转帖。」`,
        allowedActions: actions.slice(0, 3),
        blockedReason: '白身布衣门第未达，值守门官挡驾禁入正堂'
      };
    }

    // Tier 2 辕门候审（犯法将刑，宗泽一见奇之）
    if (careerTier === 2 && sf.pendingCourtMartial && (sf.enlistedNodeId === nid || isKaifeng1126)) {
      return {
        accessLevel: 'marshal_recognition_pending',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.court_martial_bailiff,
        badgeText: '辕门候审 · 军法待决',
        greetingText: '「押赴留守司辕门！你擅违刘统制死令在滑州河滩接战，按军法当斩——且昂首跪候宗留守亲临发落！」',
        allowedActions: [
          {
            id: 'face_marshal_trial',
            priority: 'primary',
            seal: '审',
            intentTitle: '昂首跪候辕门听审',
            subNote: '直面军法大案，静候宗老帅亲临发落',
            attrs: 'data-act="story-hook" data-hook="marshal_recognition"'
          }
        ],
        blockedReason: null
      };
    }

    // Tier 2 基层立功获保举召见主帅
    if (
      careerTier === 2 &&
      sf.grassrootsDuty?.readyForRecommendation &&
      sf.grassrootsDuty?.nodeId === nid &&
      !sf.marshalRecognizedByNode?.[nid]
    ) {
      return {
        accessLevel: 'marshal_recognition_pending',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: isKaifeng1126 ? STORY_SUPPORTING_CAST.liu_hao : STORY_SUPPORTING_CAST.yamen_clerk,
        badgeText: '统制保举 · 帅堂召见',
        greetingText: isKaifeng1126
          ? '「岳小校，你滑州守令探清敌情、酸枣门又擒城中细作，本统制已亲署保举状！宗留守特准你入烛火帅堂觐见考校！」'
          : `「你基层巡哨立功卓著，校场已递上保举功状，${nodeName}主官特准入正堂召见拔擢！」`,
        allowedActions: [
          {
            id: 'enter_marshal_audience',
            priority: 'primary',
            seal: '觐',
            intentTitle: '持保举状入帅堂觐见',
            subNote: '步入烛火帅堂拜见主帅并受阵图考校',
            attrs: 'data-act="story-hook" data-hook="marshal_recognition"'
          }
        ],
        blockedReason: null
      };
    }

    // 友军客将过境（SPEC-146 太阁 3 式「客馆偏厅 vs 内堂帅帐」二重门）：无虎符/无校场引荐停步偏厅，达标开内堂联防
    if (jurisdiction === 'allied_guest') {
      const canInnerHall = hasCrossPrefectureWarHallAccess(gameState, nid) || activeMissionPathsHere.length > 0;
      if (!canInnerHall) {
        return {
          accessLevel: 'allied_antechamber',
          entryBehavior: 'enter_interior',
          gateStoryHook: null,
          jurisdiction,
          hostActor: STORY_SUPPORTING_CAST.yamen_clerk,
          storyPresenceLabel: '偏厅知客',
          badgeText: '客馆偏厅 · 幕僚奉茶',
          greetingText: `「将军远来辛苦，且于${nodeName}偏厅奉茶歇脚！我家主帅正在内堂推演防务，非持留守司协防军令虎符、或先于本镇防务校场演武立威获驻军引荐，恕难直入内堂议兵！」`,
          allowedActions: [
            {
              id: 'antechamber_goto_barracks',
              priority: 'primary',
              seal: '武',
              intentTitle: '转赴本镇校场演武立威',
              subNote: '以枪艺折服驻军校尉，获引荐叩开内堂帅帐',
              attrs: 'data-act="goto-barracks-recruit"'
            },
            {
              id: 'guest_inquire',
              intentTitle: '客堂奉茶探问边报',
              subNote: '与签判幕僚交流河朔军情风声',
              attrs: 'data-act="gatekeeper-inquire"'
            }
          ],
          blockedReason: '未持协防虎符且尚未获本镇校场引荐，暂于客馆偏厅候见'
        };
      }
      const govFallback = node?.governorId && gameState?.roster?.characters?.[node.governorId]
        ? { ...gameState.roster.characters[node.governorId], charId: node.governorId }
        : STORY_SUPPORTING_CAST.yamen_clerk;
      const host = resolvedOccupantHost || govFallback;
      const actions = [];
      for (const item of activeMissionPathsHere.slice(0, 1)) {
        actions.push({
          id: `mission_${item.pathDef.id}`,
          priority: 'primary',
          seal: '令',
          intentTitle: item.pathDef.title.slice(0, 12),
          subNote: '依在身军令当堂办理交割',
          attrs: `data-act="exec-commission-path" data-cid="${item.caseDef.id}" data-pid="${item.pathDef.id}"`
        });
      }
      actions.push({
        id: 'allied_joint_defense',
        priority: 'primary',
        seal: '盟',
        intentTitle: '共议河防联兵策应',
        subNote: '合订烽燧互援章程，协同压制金骑并互通军粮',
        attrs: 'data-act="allied-joint-defense"'
      });
      if (host?.charId && gameState?.roster?.characters?.[host.charId]) {
        const playerObj = gameState?.roster?.characters?.[gameState.playerId];
        const compat = evaluateCharacterCompatibility(playerObj, host);
        const rel = ensureCharacterRelationState(gameState.roster.characters[host.charId]);
        actions.push({
          id: 'guest_courtesy',
          intentTitle: `客礼拜会${host.name}`,
          subNote: `${compat.label} · 如今关系为${rel.tierLabel}`,
          attrs: `data-act="char-rescue" data-cid="${host.charId}"`
        });
        actions.push({
          id: 'guest_gift_pouch',
          intentTitle: `解囊赠宝予${host.name}`,
          subNote: '自随身锦囊挑雅物相赠以增情谊',
          attrs: `data-act="open-gift-pouch" data-cid="${host.charId}"`
        });
      }
      const hasTargetLeverage = (gameState?.leverageBag || []).some(
        (ev) => !ev.consumed && host?.id && ev.targetId === host.id
      );
      if (careerTier >= 3 && (nid === 'linan' || hasTargetLeverage)) {
        actions.push({
          id: 'guest_court_debate',
          priority: hasTargetLeverage ? 'primary' : 'secondary',
          seal: hasTargetLeverage ? '证' : '',
          intentTitle: hasTargetLeverage ? '携铁证殿前质辩' : '入殿奏对论政',
          subNote: '与朝堂权贵言辞交锋辩明国策',
          attrs: 'data-act="room-debate"'
        });
      }
      return {
        accessLevel: 'allied_inner_hall',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: host,
        badgeText: '内堂帅帐 · 联防议兵',
        greetingText: activeOccEntry
          ? resolveBuildingGreetingText(building, activeOccEntry)
          : `「久仰将军威名！${nodeName}内堂帅帐正待良将共商河防联兵大计！」`,
        allowedActions: actions.slice(0, 4),
        blockedReason: '客将过境友军州府，严禁操控他城内政与公库'
      };
    }

    // Tier 2 刚入伍尚未获本镇主帅识拔：若无待复命差遣，签判官门前挡驾弹回街景并指回校场立功
    if (careerTier === 2 && !sf.marshalRecognizedByNode?.[nid]) {
      const actions = [];
      for (const r of readyToReportHere.slice(0, 1)) {
        actions.push({
          id: `report_${r.caseId}`,
          priority: 'primary',
          seal: '复',
          intentTitle: '当堂复命交差',
          subNote: `呈缴「${r.title.slice(0, 10)}」文书`,
          attrs: `data-act="report-commission" data-cid="${r.caseId}"`
        });
      }
      actions.push(
        {
          id: 'goto_barracks_duty',
          priority: 'primary',
          seal: '令',
          intentTitle: '赴军营听从统制差遣',
          subNote: isKaifeng1126
            ? '前往城西校场向刘浩领受前军实差'
            : '前往防务校场领受本镇巡哨实务',
          attrs: 'data-act="goto-barracks-recruit"'
        }
      );
      return {
        accessLevel: 'clerk_reception',
        entryBehavior: readyToReportHere.length > 0 ? 'enter_interior' : 'bounce_at_gate',
        bounceTitle: '无召不得入帅堂',
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.yamen_clerk,
        badgeText: '基层效用 · 无召止步',
        greetingText: '「新补小校无帅令不得擅入内堂！大帅军务繁重，须先回城西校场办妥统制分派的基层巡哨立功，待保举状递上，方得引见帅堂。」',
        allowedActions: actions.slice(0, 3),
        blockedReason: '基层效用尚未获本镇主帅破格识拔，暂不可升堂献策或殿堂奏对'
      };
    }

    // Tier 3..5（或已获主帅识拔之属官）：完整帅堂议政 + 卷一终章《首次列席大帐》/ 卷二月度大帐评定
    const fullActions = [];
    const chron = gameState?.chronicle;
    const isFirstCouncilReady = Boolean(
      isKaifeng1126 &&
      chron?.mode === 'yuefei_chronicle' &&
      chron.volumeId === 'vol1_jingkang_snow' &&
      chron.stageId === 'first_grand_council' &&
      !chron.volumeOneCompleted
    );
    const isMonthlyCouncilReady = Boolean(
      isKaifeng1126 &&
      chron?.mode === 'yuefei_chronicle' &&
      chron.monthlyCouncil?.enabled &&
      chron.monthlyCouncil?.due
    );
    if (isFirstCouncilReady) {
      fullActions.push({
        id: 'first_grand_council_entry',
        priority: 'primary',
        seal: '朝',
        intentTitle: '换袍唱名 · 首次列席大帐',
        subNote: '与宗泽、王彦、刘浩、杜充同堂议北伐',
        attrs: 'data-act="story-hook" data-hook="first_grand_council"'
      });
    } else if (isMonthlyCouncilReady) {
      fullActions.push({
        id: 'monthly_grand_council_entry',
        priority: 'primary',
        seal: '朝',
        intentTitle: '赴朔日留守司大帐评定',
        subNote: '交割上月功绩，领受新一轮军令',
        attrs: 'data-act="open-monthly-council"'
      });
    }
    for (const r of readyToReportHere.slice(0, 1)) {
      fullActions.push({
        id: `report_${r.caseId}`,
        priority: 'primary',
        seal: '复',
        intentTitle: '当堂复命交差',
        subNote: `呈缴「${r.title.slice(0, 10)}」文书`,
        attrs: `data-act="report-commission" data-cid="${r.caseId}"`
      });
    }
    fullActions.push({
      id: 'council_scout',
      intentTitle: '升堂献策 · 河防',
      subNote: '条陈沿河斥候巡防方略',
      attrs: 'data-act="yamen-council" data-topic="scout"'
    });
    if (careerTier >= 3) {
      fullActions.push(
        {
          id: 'council_grain',
          intentTitle: '升堂献策 · 军粮',
          subNote: '筹措大军粮秣转运之策',
          attrs: 'data-act="yamen-council" data-topic="grain"'
        },
        {
          id: 'room_debate',
          intentTitle: '殿堂奏对论政',
          subNote: '与同僚言辞交锋辩明大计',
          attrs: 'data-act="room-debate"'
        }
      );
    }
    if (activeOccEntry) {
      const playerObj = gameState?.roster?.characters?.[gameState.playerId];
      const compat = evaluateCharacterCompatibility(playerObj, activeOccupant);
      const rel = ensureCharacterRelationState(activeOccupant);
      fullActions.push({
        id: 'char_gift_pouch',
        intentTitle: `解囊赠宝予${activeOccEntry.name}`,
        subNote: `${compat.label} · 当前${rel.tierLabel}`,
        attrs: `data-act="open-gift-pouch" data-cid="${activeOccEntry.charId}"`
      });
      fullActions.push({
        id: 'char_rescue',
        intentTitle: `与${activeOccEntry.name}叙旧结交`,
        subNote: '论世事倾心相助以厚情分',
        attrs: `data-act="char-rescue" data-cid="${activeOccEntry.charId}"`
      });
    }
    const hallGov = node?.governorId && gameState?.roster?.characters?.[node.governorId]
      ? { ...gameState.roster.characters[node.governorId], charId: node.governorId }
      : null;
    const hostActor = resolvedOccupantHost || hallGov;
    return {
      accessLevel: careerTier >= 3 ? 'full_hall' : 'recognized_subordinate',
      entryBehavior: 'enter_interior',
      gateStoryHook: null,
      jurisdiction,
      hostActor,
      badgeText: hostActor ? `${hostActor.name}坐堂` : '正堂议事',
      greetingText: resolveBuildingGreetingText(building, activeOccEntry || (hostActor ? { name: hostActor.name, activity: '正堂案前披阅军报' } : null)),
      allowedActions: fullActions.slice(0, 4),
      blockedReason: null
    };
  }

  // ========== 2. 防务校场 / 军营 ==========
  if (bid === 'barracks' || bid === 'meng_an_hunting' || bid === 'ruined_camp') {
    if (jurisdiction === 'hostile_infiltration') {
      const actions = [];
      const chron = gameState?.chronicle;
      const hasCovertPass = Boolean(sf.hostileInfiltrationPass?.[nid]);
      if (
        nid === 'fengling_ferry' &&
        careerTier === 2 &&
        chron?.mode === 'yuefei_chronicle' &&
        chron.huazhouBranch === 'obey_order' &&
        !chron.wangYanMetInVol1
      ) {
        actions.push({
          id: 'fengling_branch_b_wangyan',
          priority: 'primary',
          seal: '令',
          intentTitle: '星夜会合八字军王彦',
          subNote: '持刘浩密札联手截查金骑铁证',
          attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="fengling_branch_b"'
        });
      }
      for (const item of activeMissionPathsHere.slice(0, 1)) {
        actions.push({
          id: `mission_${item.pathDef.id}`,
          priority: 'primary',
          seal: '令',
          intentTitle: item.pathDef.title.slice(0, 12),
          subNote: '依在身军令突袭敌营要害',
          attrs: `data-act="exec-commission-path" data-cid="${item.caseDef.id}" data-pid="${item.pathDef.id}"`
        });
      }
      if (hasCovertPass) {
        actions.push({
          id: 'sabotage_hostile_camp',
          priority: 'primary',
          seal: '焚',
          intentTitle: '持伪牌夜袭焚毁敌军粮草',
          subNote: '借河洛义士夜行伪牌混入内营焚粮夺马（单次核销）',
          attrs: 'data-act="sabotage-hostile-camp"'
        });
      }
      actions.push({
        id: 'hostile_scout',
        intentTitle: '潜伏营外刺探虚实',
        subNote: hasCovertPass ? '暗记敌营换防死角' : '可先赴城中忠义社暗桩或坊市取夜行伪牌再潜袭',
        attrs: 'data-act="hostile-scout"'
      });
      return {
        accessLevel: hasCovertPass ? 'hostile_infiltrated_camp' : 'hostile_blocked',
        entryBehavior: (actions.length > 1) ? 'enter_interior' : 'bounce_at_gate',
        bounceTitle: '敌军大营 · 刀戟挡驾',
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.hostile_sentry,
        badgeText: hasCovertPass ? '伪牌混入 · 敌营腹地' : '敌军大营 · 刀戟林立',
        greetingText: hasCovertPass
          ? '哨卒验过你腰间伪造的夜行木牌挥手放行，后营粮垛与马厩近在咫尺！'
          : '「站住！军营重地无夜行腰牌休想靠近半步！」（可先赴城中忠义社暗桩或复合坊市接洽义士取伪牌）',
        allowedActions: actions,
        blockedReason: '敌军大营戒备森严，严禁拔营调兵'
      };
    }

    if (careerTier <= 1) {
      const campHost = isKaifeng1126 ? STORY_SUPPORTING_CAST.liu_hao : STORY_SUPPORTING_CAST.recruit_captain;
      const hasRoster = sf.recommendations.includes('ji_qian_roster');
      return {
        accessLevel: 'recruit_camp',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: campHost,
        badgeText: isKaifeng1126 ? '前军统制刘浩 · 校场招军' : '招军校场 · 应募验艺',
        greetingText: isKaifeng1126
          ? (hasRoster
            ? '「听说你在磁相道上单骑服了吉倩三百八十义勇？好胆色！且上校场亮两手枪棒，本统制刘浩这就为你录籍补缺！」'
            : '「河北来的白身壮士？本统制刘浩在此招补前军效用，不论出身只看枪棒真本事——敢不敢上场验艺？」')
          : `「${nodeName}校场正在点验新募义勇！既欲投军立身，且上场亮几手真功夫与本官过目！」`,
        allowedActions: [
          {
            id: 'enlist_barracks',
            priority: 'primary',
            seal: '募',
            intentTitle: isKaifeng1126 ? '应募投军 · 请刘浩验枪' : '应募投军 · 校场验艺',
            subNote: '上场点验枪棒，补入行伍领效用木牌',
            attrs: 'data-act="story-hook" data-hook="venue_threshold" data-bldg="barracks"'
          },
          {
            id: 'room_martial_spar',
            intentTitle: '校场演武试枪',
            subNote: '与营中教头切磋枪棒',
            attrs: 'data-act="room-martial-spar"'
          },
          {
            id: 'open_deck',
            intentTitle: '整备秘技牌匣',
            subNote: '调配出阵常备与压箱绝技',
            attrs: 'data-act="open-deck-builder"'
          }
        ],
        blockedReason: '白身尚未入伍，不可拔营出征'
      };
    }

    if (jurisdiction === 'allied_guest') {
      const endorsedHere = Boolean(sf.alliedEndorsements?.[nid]);
      const actions = [];
      if (!endorsedHere && !hasCrossPrefectureWarHallAccess(gameState, nid)) {
        actions.push({
          id: 'allied_barracks_endorse',
          priority: 'primary',
          seal: '荐',
          intentTitle: '客将演武立威求引荐',
          subNote: '展示沥泉枪艺折服驻军校尉，获引荐入内堂见主帅',
          attrs: 'data-act="allied-barracks-endorse"'
        });
      }
      actions.push(
        {
          id: 'room_martial_spar',
          intentTitle: '客将切磋枪棒',
          subNote: '以武会友校场演练',
          attrs: 'data-act="room-martial-spar"'
        },
        {
          id: 'open_deck',
          intentTitle: '整备秘技牌匣',
          subNote: '调配随身出阵武谱',
          attrs: 'data-act="open-deck-builder"'
        }
      );
      return {
        accessLevel: 'allied_guest',
        entryBehavior: 'enter_interior',
        jurisdiction,
        hostActor: resolvedOccupantHost || STORY_SUPPORTING_CAST.recruit_captain,
        badgeText: endorsedHere ? '校场折服 · 已具引荐' : '客将访营 · 以武会友',
        greetingText: activeOccEntry
          ? resolveBuildingGreetingText(building, activeOccEntry)
          : `${nodeName}防务校场旗帜整肃，友军将校邀你下场演武试枪（折服校场诸将即可获引荐直入内堂帅帐）。`,
        allowedActions: actions,
        blockedReason: '客将过境不可越权调动他镇兵马拔营出征'
      };
    }

    // Tier 2 基层武官未获主帅识拔：领受并执行基层巡哨实务（本传卷一先走城南粮仓 + 酸枣门双底层苦差）
    if (careerTier === 2 && !sf.marshalRecognizedByNode?.[nid]) {
      const campHost = isKaifeng1126 ? STORY_SUPPORTING_CAST.liu_hao : STORY_SUPPORTING_CAST.recruit_captain;
      const chron = gameState?.chronicle;
      const isChronVol1Kaifeng = Boolean(isKaifeng1126 && chron?.mode === 'yuefei_chronicle' && chron.volumeId === 'vol1_jingkang_snow');
      const actions = [];
      let greetingText = '';

      if (sf.pendingCourtMartial) {
        greetingText = '「杜充已亲带军法司押官将你违令之案押赴东京留守司辕门！速往治所直面公案，唯望宗留守明察！」';
        actions.push({
          id: 'goto_yamen_trial',
          priority: 'primary',
          seal: '审',
          intentTitle: '赴留守司辕门听审',
          subNote: '直面违令救民公案，静候宗老帅明断',
          attrs: 'data-act="goto-yamen-hall"'
        });
      } else if (sf.grassrootsDuty?.readyForRecommendation) {
        greetingText = '「功状与铁证皆已备齐，杜充再也压不住你的军功！速赴留守司正堂觐见宗老帅！」';
        actions.push({
          id: 'goto_yamen_recog',
          priority: 'primary',
          seal: '觐',
          intentTitle: '持保举状赴治所觐见',
          subNote: '入烛火帅堂受阵图考校，请赐大帐席位',
          attrs: 'data-act="story-hook" data-hook="marshal_recognition"'
        });
      } else if (isChronVol1Kaifeng && (!chron.twinCasesDone?.granary || !chron.twinCasesDone?.wallPatrol)) {
        const granaryDone = Boolean(chron.twinCasesDone?.granary);
        const wallDone = Boolean(chron.twinCasesDone?.wallPatrol);
        const granaryInspected = Boolean(sf.granaryInvestigation?.inspectedGranary);
        greetingText = !granaryDone && !granaryInspected
          ? '「岳什长，想替城外那三百八十号人讨来正经粮籍，先持这纸前军勘合亲自去趟城南官仓验领冬粮，三更再去酸枣门巡防抓金探！」'
          : !granaryDone && granaryInspected
            ? '「王仓吏那厮竟拿发黑霉谷糊弄前军？后校场粮台有个掌备荒净粮的年轻队将张宪最是嫉恶如仇，你可去会会他，或去坊市、樊楼揪王仓吏的狐狸尾巴！」'
            : '「城南粮仓的霉米风波总算摆平了！今夜三更酸枣门外风声吃紧，带上你帐里同袍把那桩夜防差事也办妥罢！」';
        if (!granaryDone) {
          if (!granaryInspected) {
            actions.push({
              id: 'vol1_goto_granary',
              priority: 'primary',
              seal: '勘',
              intentTitle: '持前军勘合赴城南官仓验粮',
              subNote: '亲赴城南官仓开袋查验前军冬粮',
              attrs: 'data-act="goto-capital-granary"'
            });
          } else {
            actions.push({
              id: 'vol1_granary_zhang_xian',
              priority: 'primary',
              seal: '枪',
              intentTitle: '寻后营队将张宪切磋借粮',
              subNote: '以武会友折服张宪，借调中军净米救急',
              attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="granary_zhang_xian"'
            });
          }
        }
        if (!wallDone) {
          actions.push({
            id: 'vol1_wall_patrol',
            priority: 'primary',
            seal: '令',
            intentTitle: '酸枣门风雪夜防',
            subNote: '携吉倩与牛皋合围金军夜探，了却粮籍之约',
            attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="wall_patrol"'
          });
        }
      } else if (isChronVol1Kaifeng && chron.huazhouBranch === 'obey_order' && !chron.wangYanMetInVol1) {
        greetingText = '「杜充那老贼硬压下你的滑州哨功！我已亲书密札，速循太行北道星夜驰赴风陵渡会合八字军王彦补取渡口铁证！」';
        actions.push({
          id: 'goto_fengling_map',
          priority: 'primary',
          seal: '令',
          intentTitle: '驰赴风陵渡会合王彦',
          subNote: '绕道北岸截查金骑，携保书破杜充阻挠',
          attrs: 'data-act="focus-map-node" data-target="fengling_ferry"'
        });
      } else if (!isChronVol1Kaifeng && sf.grassrootsDuty?.status === 'completed_obedient') {
        greetingText = '「滑州探报详实，本统制已为你记下首功。今夜酸枣门城防吃紧，你再协巡一趟拿获细作，满两功我便具状保举你见宗老帅！」';
        actions.push({
          id: 'second_duty',
          priority: 'primary',
          seal: '令',
          intentTitle: '协巡京城四门夜防',
          subNote: '再立城防实功，由刘浩具状保举见宗泽',
          attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="second"'
        });
      } else {
        greetingText = isKaifeng1126
          ? '「城外三百八十弟兄我已照约编籍发粮！只是杜副留守刚借朝廷议和施压前军——今夜你带二十哨骑伏守滑州枯苇滩瞭望金骑，切记死令：绝不许擅战，违令者斩！」'
          : `「新补效用须从基层实务建功！且领一队哨骑巡查${nodeName}外围官道津渡，立功归营本官为你保举主帅！」`;
        actions.push({
          id: 'first_duty',
          priority: 'primary',
          seal: '令',
          intentTitle: isKaifeng1126 ? '奉死令巡哨滑州枯苇滩' : '领受本镇巡哨军务',
          subNote: isKaifeng1126
            ? '杜充施压立斩首死令，仅许伏苇瞭望莫擅战'
            : '巡查官道津渡缉盗安民，积攒军功',
          attrs: `data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="${isChronVol1Kaifeng ? 'huazhou' : 'first'}"`
        });
      }

      actions.push(
        {
          id: 'room_martial_spar',
          intentTitle: '校场演武试枪',
          subNote: '与帐下将校切磋枪棒',
          attrs: 'data-act="room-martial-spar"'
        },
        {
          id: 'open_deck',
          intentTitle: '整备秘技牌匣',
          subNote: '调配出阵常备与压箱绝技',
          attrs: 'data-act="open-deck-builder"'
        }
      );

      return {
        accessLevel: 'grassroots_barracks',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: campHost,
        badgeText: isKaifeng1126 ? '前军大营 · 刘浩帐下' : '防务校场 · 基层实务',
        greetingText,
        allowedActions: actions.slice(0, 4),
        blockedReason: '基层效用尚无独立拔营出征兵权'
      };
    }

    // Tier 3..5 本阵营统制/主官
    const fullBarracksActions = [
      {
        id: 'room_expedition',
        priority: 'primary',
        seal: '战',
        intentTitle: '拔营奉令出征',
        subNote: '点齐本部兵马奔赴阵前',
        attrs: 'data-act="room-expedition-battle"'
      },
      {
        id: 'room_martial_spar',
        intentTitle: '校场演武试枪',
        subNote: '与帐下猛士切磋枪棒',
        attrs: 'data-act="room-martial-spar"'
      },
      {
        id: 'open_deck',
        intentTitle: '整备秘技牌匣',
        subNote: '调配出阵常备与压箱绝技',
        attrs: 'data-act="open-deck-builder"'
      }
    ];
    if (activeOccEntry) {
      const playerObj = gameState?.roster?.characters?.[gameState.playerId];
      const compat = evaluateCharacterCompatibility(playerObj, activeOccupant);
      const rel = ensureCharacterRelationState(activeOccupant);
      fullBarracksActions.push({
        id: 'char_gift_pouch',
        intentTitle: `解囊赠宝予${activeOccEntry.name}`,
        subNote: `${compat.label} · 当前${rel.tierLabel}`,
        attrs: `data-act="open-gift-pouch" data-cid="${activeOccEntry.charId}"`
      });
    }
    return {
      accessLevel: 'full_barracks',
      entryBehavior: 'enter_interior',
      gateStoryHook: null,
      jurisdiction,
      hostActor: resolvedOccupantHost,
      badgeText: activeOccEntry ? `${activeOccEntry.name}在营` : '防务校场',
      greetingText: resolveBuildingGreetingText(building, activeOccEntry),
      allowedActions: fullBarracksActions.slice(0, 4),
      blockedReason: null
    };
  }

  // ========== 3. 复合坊市 / 牙行 / 榷场 / 市舶 ==========
  if (
    bid === 'market_ward' ||
    bid === 'official_brokerage' ||
    bid === 'tea_horse_agency' ||
    bid === 'maritime_bureau'
  ) {
    const canBuyArmyGrain =
      careerTier >= 3 && (jurisdiction === 'own_seat' || jurisdiction === 'same_camp_subordinate');
    const actions = [
      {
        id: 'market_treasure_shop',
        priority: 'primary',
        seal: '宝',
        intentTitle: '入铺选购名物',
        subNote: '采买兵刃秘谱雅礼，亦可出脱锦囊珍玩',
        attrs: 'data-act="open-market-shop"'
      },
      {
        id: 'specialty_arbitrage',
        intentTitle: '贩运地方风物',
        subNote: '察看南北行市赚取交子差价',
        attrs: 'data-act="market-trade" data-trade="specialty_arbitrage"'
      }
    ];
    if (canBuyArmyGrain) {
      actions.push({
        id: 'buy_army_grain',
        intentTitle: '官籴军粮五百石',
        subNote: '拨付公库一百二十贯充实军仓',
        attrs: 'data-act="market-trade" data-trade="buy_army_grain"'
      });
    }
    actions.push({
      id: 'clinic_recuperate',
      intentTitle: '惠民药局艾灸',
      subNote: '汤药调息舒缓行脚困乏',
      attrs: 'data-act="market-trade" data-trade="clinic_recuperate"'
    });
    if (activeOccEntry && jurisdiction !== 'hostile_infiltration') {
      const playerObj = gameState?.roster?.characters?.[gameState.playerId];
      const compat = evaluateCharacterCompatibility(playerObj, activeOccupant);
      const rel = ensureCharacterRelationState(activeOccupant);
      actions.push({
        id: 'char_gift_pouch',
        intentTitle: `解囊赠宝予${activeOccEntry.name}`,
        subNote: `${compat.label} · 当前${rel.tierLabel}`,
        attrs: `data-act="open-gift-pouch" data-cid="${activeOccEntry.charId}"`
      });
    }
    if (jurisdiction === 'hostile_infiltration' && !sf.hostileInfiltrationPass?.[nid]) {
      actions.unshift({
        id: 'market_hostile_pass',
        priority: 'primary',
        seal: '密',
        intentTitle: '密接河洛义士取夜行伪牌',
        subNote: '联络潜伏义商换取单次敌营夜行木牌',
        attrs: 'data-act="acquire-infiltration-pass"'
      });
    }
    const hasPendingMarketReunion =
      bid === 'market_ward' &&
      hasMatchingStoryHook('niugao_reunion', gameState, { nodeId: nid, buildingId: bid });
    const hasGranaryMarketClue =
      bid === 'market_ward' &&
      hasMatchingStoryHook('grassroots_duty', gameState, { nodeId: nid, buildingId: bid, dutyStage: 'granary_market_clue' });
    if (hasGranaryMarketClue) {
      actions.unshift({
        id: 'market_granary_clue',
        priority: 'primary',
        seal: '赃',
        intentTitle: '查访米行新漕官袋暗记',
        subNote: '循官仓重车车辙查验东街米行半刮官印麻袋',
        attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="granary_market_clue"'
      });
    }
    const marketCueLabel = hasPendingMarketReunion
      ? '坊市酒摊喧声'
      : hasGranaryMarketClue
        ? '米行私卸新漕'
        : null;
    return {
      accessLevel: canBuyArmyGrain ? 'full_market' : 'civilian_market',
      entryBehavior: 'enter_interior',
      gateStoryHook: null,
      pendingInteriorStoryHook: hasPendingMarketReunion
        ? { hookType: 'niugao_reunion', payload: { nodeId: nid, buildingId: bid } }
        : null,
      hasStoryPresenceCue: Boolean(marketCueLabel),
      storyPresenceLabel: marketCueLabel,
      jurisdiction,
      hostActor: hasGranaryMarketClue ? STORY_SUPPORTING_CAST.market_rice_broker : resolvedOccupantHost,
      badgeText: marketCueLabel
        ? marketCueLabel
        : activeOccEntry
          ? `${activeOccEntry.name}在市`
          : (canBuyArmyGrain ? '官民通市' : '市井坊肆'),
      greetingText: hasGranaryMarketClue
        ? '「客官买米？咱这铺里刚到一批雪亮白粳，只是后巷堆的旧麻袋莫乱翻——有话好商量！」'
        : resolveBuildingGreetingText(building, activeOccEntry),
      allowedActions: actions.slice(0, 4),
      blockedReason: canBuyArmyGrain ? null : '无本镇官阶兵权，严禁动用公库官籴军粮'
    };
  }

  // ========== 3.5 城南官仓 / 栈道军仓 / 暗桩 / 签军营（太阁 3 式军政禁地门前挡驾弹出） ==========
  if (bid === 'capital_granary' || bid === 'plank_granary') {
    const chron = gameState?.chronicle;
    const isGranaryCaseActive = Boolean(
      isKaifeng1126 &&
      careerTier >= 2 &&
      chron?.stageId === 'grassroots_twin_cases' &&
      !chron?.twinCasesDone?.granary
    );
    const canEnterGranary = Boolean(
      careerTier >= 3 || isGranaryCaseActive || activeMissionPathsHere.length > 0
    );
    if (!canEnterGranary) {
      return {
        accessLevel: 'granary_blocked',
        entryBehavior: 'bounce_at_gate',
        bounceTitle: `${building.name} · 执戟止步`,
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.granary_guard,
        badgeText: '官仓重地 · 无票止步',
        greetingText: `「止步！此乃${nodeName}军粮官仓重地，岂容闲杂布衣擅闯粮垛？非持留守司核账勘合或军令文书，一概不得入仓半步！」`,
        allowedActions: [
          {
            id: 'granary_goto_barracks',
            intentTitle: isKaifeng1126 ? '转赴城西防务校场' : '转赴防务校场',
            subNote: '先投效军伍领受差遣勘合，方可验仓查账',
            attrs: 'data-act="goto-barracks-recruit"'
          }
        ],
        blockedReason: '官仓重地无军令勘合，守卒执矛挡驾禁入'
      };
    }
    const granaryActions = [];
    const hasMarketSeal = Boolean(sf.granaryInvestigation?.marketSealFound);
    if (isGranaryCaseActive) {
      granaryActions.push({
        id: 'granary_case_direct',
        priority: 'primary',
        seal: hasMarketSeal ? '证' : '验',
        intentTitle: hasMarketSeal ? '拍出米行官封当堂质辩王仓吏' : '持前军勘合查验前军冬粮',
        subNote: hasMarketSeal
          ? '刮印官仓袋与水脚底单在手，逼开甲字新廒'
          : '开袋查验前军冬粮成色，当面质询王仓吏',
        attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="granary"'
      });
    }
    granaryActions.push({
      id: 'granary_inspect',
      intentTitle: '核验官仓斗斛粮储',
      subNote: '巡查军仓存粮与防潮苫布',
      attrs: 'data-act="market-trade" data-trade="clinic_recuperate"'
    });
    return {
      accessLevel: 'open_granary',
      entryBehavior: 'enter_interior',
      gateStoryHook: null,
      jurisdiction,
      hostActor: isGranaryCaseActive ? STORY_SUPPORTING_CAST.granary_clerk : STORY_SUPPORTING_CAST.granary_guard,
      badgeText: isGranaryCaseActive ? (hasMarketSeal ? '铁证在握 · 待质辩' : '奉差验仓 · 霉米疑案') : '军粮官仓',
      greetingText: isGranaryCaseActive
        ? (hasMarketSeal
            ? '「你、你手里提的那只破麻袋是哪儿捡来的？休拿外头野账来讹本主簿！」'
            : '「哟，前军来的新补小校？这仓里堆的俱是按例拨下的陈米，没凭没据休想叫本主簿开新廒！」')
        : '仓门敞开，兵丁正肩扛粮袋入廒，账房先生在廊下拨弄算盘。',
      allowedActions: granaryActions,
      blockedReason: null
    };
  }

  if ((bid === 'loyalist_cell' || bid === 'conscript_camp') && careerTier <= 1 && jurisdiction !== 'hostile_infiltration') {
    return {
      accessLevel: 'gatekeeper_blocked',
      entryBehavior: 'bounce_at_gate',
      bounceTitle: `${building.name} · 暗哨盘查止步`,
      gateStoryHook: null,
      jurisdiction,
      hostActor: STORY_SUPPORTING_CAST.yamen_gatekeeper,
      badgeText: '重地盘查 · 生客止步',
      greetingText: '「哪里来的生面孔？此处乃军务密地，无切口令牌速速离去，休在此处张望！」',
      allowedActions: [
        {
          id: 'cell_goto_barracks',
          intentTitle: '退回转赴防务校场',
          subNote: '先投军正途立身',
          attrs: 'data-act="goto-barracks-recruit"'
        }
      ],
      blockedReason: '无切口令牌不得擅入暗桩重地'
    };
  }

  // ========== 4. 歌馆酒楼（SPEC-145 太阁 3 式一楼散座/二楼雅阁双重门） / 瓦舍茶坊 / 其他风土建筑 ==========
  if (bid === 'pleasure_pavilion' || bid === 'nabo_wine_tent') {
    const canUpper = canAscendLuxuryUpperFloor(gameState, nid) || activeMissionPathsHere.length > 0;
    if (!canUpper) {
      const investigatingGranary = Boolean(
        isKaifeng1126 && sf.granaryInvestigation?.inspectedGranary && !gameState?.chronicle?.twinCasesDone?.granary
      );
      return {
        accessLevel: 'tavern_ground_hall',
        entryBehavior: 'enter_interior',
        gateStoryHook: null,
        jurisdiction,
        hostActor: STORY_SUPPORTING_CAST.fanlou_doorkeeper,
        badgeText: '一楼市井散座 · 雅阁限登',
        greetingText: investigatingGranary
          ? '「客官一楼散座请！方才几个城南仓吏喝醉了直嚷东街复合坊市张牙侩替他们出了新米，二楼瑞鹤雅阁里还有大人物押着原票呢——只是登二楼须得三阶官身或押足二贯席银！」'
          : `「客官里边一楼散座请！${building.name}一楼备有粗茶村酒供行客歇脚；二楼珠帘雅阁乃三阶以上将官或押足二贯席银贵客清谈之所，寻常客官莫往梯口闯。」`,
        allowedActions: [
          {
            id: 'fanlou_ground_drink',
            priority: 'primary',
            seal: '酒',
            intentTitle: '散座烫碗浊酒歇脚',
            subNote: '耗三十文暖身复气，细听堂内酒客市井风声',
            attrs: 'data-act="fanlou-ground-drink"'
          },
          {
            id: 'fanlou_try_upstairs',
            intentTitle: '欲登二楼珠帘雅阁',
            subNote: '叩问雕花梯口知客登楼规矩',
            attrs: 'data-act="fanlou-try-upstairs"'
          },
          {
            id: 'luxury_goto_market',
            intentTitle: '转赴复合坊市行商筹资',
            subNote: '贩运南北风物或变卖珍玩，攒足二贯再登雅阁',
            attrs: 'data-act="goto-market-ward"'
          }
        ],
        blockedReason: '未满三阶官身且盘缠不足二贯，仅可于一楼散座饮酒，不得登二楼雅阁'
      };
    }
  }

  const actions = [];
  if (bid === 'pleasure_pavilion' || bid === 'nabo_wine_tent') {
    const hasFanlouVipCase =
      bid === 'pleasure_pavilion' &&
      hasMatchingStoryHook('grassroots_duty', gameState, { nodeId: nid, buildingId: bid, dutyStage: 'granary_fanlou_vip' });
    if (hasFanlouVipCase) {
      actions.push({
        id: 'fanlou_vip_granary',
        priority: 'primary',
        seal: '票',
        intentTitle: '暗访李师师查倒粮原票',
        subNote: '登临二楼瑞鹤雅阁，截获杜充幕僚屏风倒粮铁证',
        attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="granary_fanlou_vip"'
      });
    }
    actions.push(
      { id: 'nl_eavesdrop', intentTitle: '屏风后套话窃密', subNote: '借酒宴微醺探听权贵隐私', attrs: 'data-act="nightlife" data-nl="fanlou_eavesdrop"' },
      { id: 'nl_lyrics', intentTitle: '席间填词捧角', subNote: '挥毫题词扬名勾栏风月场', attrs: 'data-act="nightlife" data-nl="fanlou_lyrics_boost"' }
    );
    if (jurisdiction !== 'hostile_infiltration') {
      if (ownedTavern) {
        actions.push({ id: 'wiretap', intentTitle: '收阅暗桩密报', subNote: '检视酒肆耳目截获之风声', attrs: 'data-act="collect-wiretap"' });
      } else if (careerTier >= 3 || (Number(gameState?.ledger?.personalPurse) || 0) >= 100) {
        actions.push({ id: 'buy_tavern', intentTitle: '盘下此座酒楼', subNote: '耗资一千二百贯置为暗线耳目', attrs: 'data-act="buy-tavern"' });
      }
    }
  } else if (bid === 'yijian_teahouse') {
    const hasWallPatrolScout = hasMatchingStoryHook('grassroots_duty', gameState, {
      nodeId: nid,
      buildingId: bid,
      dutyStage: 'wall_patrol_scout'
    });
    if (hasWallPatrolScout) {
      actions.push({
        id: 'teahouse_wall_patrol_scout',
        priority: 'primary',
        seal: '茶',
        intentTitle: '茶座暗察北门货郎切口',
        subNote: '向瓦舍茶博士探问买防风赤灯的北地生客',
        attrs: 'data-act="story-hook" data-hook="grassroots_duty" data-duty-stage="wall_patrol_scout"'
      });
    }
    actions.push({ id: 'open_yijian', intentTitle: '粉壁题墨听书', subNote: '展阅《夷坚志》瓦舍奇闻话本', attrs: 'data-act="open-yijian"' });
  } else if (bid === 'reed_smuggler_pier') {
    actions.push({ id: 'nl_smuggle', intentTitle: '子夜芦苇黑渡', subNote: '暗购北地战马与精铁重械', attrs: 'data-act="nightlife" data-nl="reed_black_smuggle"' });
  } else if (bid === 'tangyin_smithy') {
    actions.push(
      {
        id: 'smithy_revisit_temper',
        priority: 'primary',
        seal: '锻',
        intentTitle: '请鲁老铁匠淬炼枪锋甲叶',
        subNote: '备八十文炭火工钱，借旺炉重淬锋芒并长匠艺',
        attrs: 'data-act="tangyin-hometown-act" data-hact="smithy_revisit_temper"'
      },
      {
        id: 'smithy_revisit_forge_blade',
        intentTitle: '精锻河朔精钢短刃入随身锦囊',
        subNote: '备二百六十文工料，随身佩带可添阵前锋锐',
        attrs: 'data-act="tangyin-hometown-act" data-hact="smithy_revisit_forge_blade"'
      }
    );
  } else if (bid === 'tangyin_clinic') {
    actions.push(
      {
        id: 'clinic_revisit_tonic',
        priority: 'primary',
        seal: '医',
        intentTitle: '请孙郎中煎帖回气调理汤药',
        subNote: '备六十文诊资，饮温补汤剂复气力并谙医理',
        attrs: 'data-act="tangyin-hometown-act" data-hact="clinic_revisit_tonic"'
      },
      {
        id: 'clinic_revisit_buy_pill',
        intentTitle: '配购惠民和剂金疮丸入锦囊',
        subNote: '备一百二十文药资，阵前随时服用复气振势',
        attrs: 'data-act="tangyin-hometown-act" data-hact="clinic_revisit_buy_pill"'
      }
    );
  } else if (bid === 'tangyin_tavern') {
    actions.push(
      {
        id: 'tavern_revisit_rumor',
        priority: 'primary',
        seal: '闻',
        intentTitle: '温壶浊酒听河朔过客风声',
        subNote: '备四十文酒钱，细探太行与河朔前线最新动向',
        attrs: 'data-act="tangyin-hometown-act" data-hact="tavern_revisit_rumor"'
      },
      {
        id: 'tavern_revisit_buy_wine',
        intentTitle: '沽取樊楼陈酿入随身锦囊',
        subNote: '备一百二十文酒资，赠与军中袍泽厚结情分',
        attrs: 'data-act="tangyin-hometown-act" data-hact="tavern_revisit_buy_wine"'
      }
    );
  } else {
    if ((bid === 'loyalist_cell' || jurisdiction === 'hostile_infiltration') && !sf.hostileInfiltrationPass?.[nid]) {
      actions.push({
        id: 'cell_hostile_pass',
        priority: 'primary',
        seal: '密',
        intentTitle: '密接河洛义士取夜行伪牌',
        subNote: '获取单次敌营夜行木牌，潜袭敌军大营粮马',
        attrs: 'data-act="acquire-infiltration-pass"'
      });
    }
    actions.push(
      { id: 'clinic', intentTitle: '巡抚营田调息', subNote: '安抚屯丁并调养随身气力', attrs: 'data-act="market-trade" data-trade="clinic_recuperate"' },
      { id: 'spar', intentTitle: '与守军切磋枪棒', subNote: '演练阵前搏杀招式', attrs: 'data-act="room-martial-spar"' }
    );
  }

  if (activeOccEntry && jurisdiction !== 'hostile_infiltration') {
    const playerObj = gameState?.roster?.characters?.[gameState.playerId];
    const compat = evaluateCharacterCompatibility(playerObj, activeOccupant);
    const rel = ensureCharacterRelationState(activeOccupant);
    actions.push({
      id: 'char_gift_pouch',
      intentTitle: `解囊赠宝予${activeOccEntry.name}`,
      subNote: `${compat.label} · 当前${rel.tierLabel}`,
      attrs: `data-act="open-gift-pouch" data-cid="${activeOccEntry.charId}"`
    });
    actions.push({
      id: 'char_rescue',
      intentTitle: `与${activeOccEntry.name}肝胆相交`,
      subNote: '倾心相助以厚情分',
      attrs: `data-act="char-rescue" data-cid="${activeOccEntry.charId}"`
    });
  }

  const tangyinHosts = {
    tangyin_smithy: {
      actor: { id: 'tangyin_blacksmith', name: '鲁老铁匠', title: '汤阴老锻匠', portraitId: 'arch_master_artisan' },
      badge: '炉火通红 · 锻兵淬刃',
      greeting: '「哟，回汤阴啦！炉里焦炭烧得正旺，枪锋要淬火还是新打口趁手精钢短刃，俺随时替你开炉！」'
    },
    tangyin_clinic: {
      actor: { id: 'tangyin_apothecary', name: '孙郎中', title: '杏林老药师', portraitId: 'arch_medical_saint' },
      badge: '百草生香 · 济世施药',
      greeting: '「出门在外刀剑无眼，回乡便先诊诊脉气！店里新炮好的惠民金疮丸与回气汤剂，随时备着呢。」'
    },
    tangyin_tavern: {
      actor: { id: 'tangyin_innkeeper', name: '酒肆老掌柜', title: '汤阴老酒家', portraitId: 'arch_merchant_tycoon' },
      badge: '灯火长明 · 河朔风声',
      greeting: '「快请里边坐！咱村口老酒肆昼夜不熄灯，北边过路的镖客流民都在这儿歇脚，温壶热酒听听河朔最新风声吧！」'
    }
  };
  const hometownMeta = tangyinHosts[bid] || null;

  const isTeahouseScoutCue = Boolean(
    bid === 'yijian_teahouse' &&
    hasMatchingStoryHook('grassroots_duty', gameState, { nodeId: nid, buildingId: bid, dutyStage: 'wall_patrol_scout' })
  );
  const isLuxuryUpper = bid === 'pleasure_pavilion' || bid === 'nabo_wine_tent';
  return {
    accessLevel: 'open_venue',
    entryBehavior: 'enter_interior',
    gateStoryHook: null,
    hasStoryPresenceCue: isTeahouseScoutCue,
    storyPresenceLabel: isTeahouseScoutCue ? '瓦舍夜茶切口' : null,
    jurisdiction,
    hostActor: isTeahouseScoutCue
      ? STORY_SUPPORTING_CAST.teahouse_master
      : (activeOccEntry ? resolvedOccupantHost : (hometownMeta?.actor || resolvedOccupantHost)),
    badgeText: isTeahouseScoutCue
      ? '瓦舍夜茶切口'
      : isLuxuryUpper
        ? (activeOccEntry ? `二楼珠帘雅阁 · ${activeOccEntry.name}在座` : '二楼珠帘雅阁')
        : (hometownMeta ? (activeOccEntry ? `${hometownMeta.badge} · ${activeOccEntry.name}在座` : hometownMeta.badge) : (activeOccEntry ? `${activeOccEntry.name}在座` : '')),
    greetingText: isTeahouseScoutCue
      ? '「客官来碗热点茶？今夜北城风紧，刚有两个买赤油纸灯罩的北地货郎打听三更更鼓呢！」'
      : (activeOccEntry ? resolveBuildingGreetingText(building, activeOccEntry) : (hometownMeta?.greeting || resolveBuildingGreetingText(building, activeOccEntry))),
    allowedActions: actions.slice(0, 4),
    blockedReason: null
  };
}

/**
 * 潜入敌占聚落时的暗探行动（严禁升堂议政，仅可潜伏探听守军虚实）
 */
export function scoutHostileNode(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  const node = gameState.world.nodes[nid];
  if ((gameState.stamina ?? 100) < 10) {
    return { ok: false, reason: '气力不足，难以避开敌军巡哨暗探虚实' };
  }
  gameState.stamina = Math.max(5, (gameState.stamina ?? 100) - 10);
  advancePhase(gameState.world, 1, gameState.intel);
  revealIntel(gameState.intel, nid, 'hostile_covert_scout', 8, {
    note: `亲身潜伏${node.name}城中探明敌军布防与守军兵额`
  });
  return {
    ok: true,
    nodeId: nid,
    narrative: `借暮色人群掩护避开敌军盘查，成功探明${node.name}守军虚实与城防布势（迷雾照亮 8 日）！`
  };
}

/**
 * Tier 1 白身于州府大门呈递奇功状/名士荐书，由门官核验出具转帖指引赴军营优先录籍
 */
export function presentTokenAtYamenGate(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  const sf = ensureStoryFlags(gameState);
  if (!sf.recommendations.length) {
    return { ok: false, reason: '怀中尚无名士荐书或讨贼奇功状可呈' };
  }
  sf.gateReferralIssued = true;
  const hasRoster = sf.recommendations.includes('ji_qian_roster');
  return {
    ok: true,
    narrative: hasRoster
      ? '门官细阅【河朔三百八十义勇投名状】大惊失色，当即亲书转帖盖印：「壮士快持此帖径赴城西防务校场，前军统制刘浩必破格录籍！」'
      : '门官验过名士荐书手迹，恭敬出具引荐转帖：「请携此帖往防务校场验艺，校尉必优礼录籍！」'
  };
}

/**
 * SPEC-145: 判定当前主角是否具备登临歌馆酒楼（汴京樊楼 / 临安丰乐楼）二楼珠帘雅阁之门第或资财
 * - 须三阶以上统领官身（careerTier >= 3）、或私囊满二贯（personalPurse >= 2）、或已置为自家产业
 */
export function canAscendLuxuryUpperFloor(gameState, nodeId = null) {
  if (!gameState) return true;
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  const rawTier = Number(gameState?.careerTier);
  const effectiveTier = Number.isFinite(rawTier) && rawTier > 0 ? rawTier : 4;
  const purseNow = Number(gameState?.ledger?.personalPurse) || 0;
  const ownedTavern = Boolean(gameState?.ownedProperties?.[`${nid}:pleasure_pavilion`]);
  return Boolean(effectiveTier >= 3 || purseNow >= 2 || ownedTavern);
}

export function drinkTavernGroundWine(gameState) {
  const sf = ensureStoryFlags(gameState);
  const purse = Number(gameState?.ledger?.personalPurse) || 0;
  const paid = purse >= 0.03;
  if (paid && gameState.ledger) {
    gameState.ledger.personalPurse = roundSongGuan(Math.max(0, purse - 0.03));
  }
  gameState.stamina = Math.min(100, (Number(gameState.stamina) || 60) + 15);
  const nodeId = gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  const investigatingGranary = Boolean(
    nodeId === 'kaifeng' &&
    gameState?.scenarioId === '1126_jingkang' &&
    sf.granaryInvestigation?.inspectedGranary &&
    !gameState?.chronicle?.twinCasesDone?.granary
  );
  if (investigatingGranary) {
    sf.granaryInvestigation.fanlouRumorHeard = true;
    return {
      ok: true,
      paid,
      narrative: '烫下一碗三十文浊酒（气力 +15），邻桌微醺胥吏正低声嚼舌：「城南王主簿扣下的前军新米，早教东街复合坊市张牙侩换袋散卖了；倒粮原票还在二楼瑞鹤雅阁杜幕僚袖里呢！」'
    };
  }
  return {
    ok: true,
    paid,
    narrative: paid
      ? '散座饮下一碗三十文热浊酒（气力 +15），堂内行商正议论南北粮价与河防风声。'
      : '酒保见你囊中羞涩，免费添了一碗热姜茶（气力 +15），嘱你去复合坊市寻些营生。'
  };
}

export function tryAscendLuxuryUpperFloor(gameState) {
  const nodeId = gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  if (canAscendLuxuryUpperFloor(gameState, nodeId)) {
    return { ok: true, bouncedAtStairs: false, narrative: '知客躬身挑帘，引你登临二楼珠帘雅阁。' };
  }
  const bldgName = nodeId === 'kaifeng' ? '樊楼' : '酒楼';
  return {
    ok: false,
    bouncedAtStairs: true,
    access: {
      bounceTitle: `${bldgName}雕花梯口 · 雅阁限登`,
      badgeText: '须三阶官身或二贯席银',
      hostActor: STORY_SUPPORTING_CAST.fanlou_doorkeeper,
      greetingText: '「客官留步！二楼珠帘雅阁乃三阶统领以上将官或押足二贯席银贵客清谈之所。客官且在一楼散座吃酒听风，或赴复合坊市行商筹足二贯再来登楼！」',
      allowedActions: [
        {
          id: 'stair_goto_market',
          intentTitle: '转赴复合坊市行商筹资',
          subNote: '贩运地方风物或变卖珍玩，攒足二贯再登雅阁',
          attrs: 'data-act="goto-market-ward"'
        }
      ]
    },
    narrative: '樊楼知客于雕花梯口拱手拦阻：须三阶统领官身或囊中满二贯银钱，方可登临二楼珠帘雅阁！'
  };
}

/**
 * SPEC-146: 判定客将过境友军他镇（allied_guest）是否具备跨入内堂帅帐面见主帅之凭证
 * - 四阶以上节镇大帅免拦；三阶及以下客将须持留守司月度大帐虎符、或获本镇校场演武引荐、或与主帅私交达三阶「敬慕」以上
 */
export function hasCrossPrefectureWarHallAccess(gameState, nodeId = null) {
  if (!gameState) return true;
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId || 'kaifeng';
  const rawTier = Number(gameState?.careerTier);
  const effectiveTier = Number.isFinite(rawTier) && rawTier > 0 ? rawTier : 4;
  if (effectiveTier >= 4) return true;
  const sf = ensureStoryFlags(gameState);
  if (sf.alliedEndorsements?.[nid]) return true;
  if (gameState?.chronicle?.monthlyCouncil?.activeMandateKey) return true;
  const node = gameState?.world?.nodes?.[nid];
  const govChar = node?.governorId ? gameState?.roster?.characters?.[node.governorId] : null;
  if (govChar && ensureCharacterRelationState(govChar).tier >= 3) return true;
  return false;
}

export function earnAlliedBarracksEndorsement(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  const sf = ensureStoryFlags(gameState);
  sf.alliedEndorsements = sf.alliedEndorsements || {};
  sf.alliedEndorsements[nid] = true;
  gameState.stamina = Math.max(10, (Number(gameState.stamina) || 70) - 10);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player) gainCultivation(player, 'martial', 2, '友军校场演武立威获引荐');
  const nodeName = gameState.world.nodes[nid]?.name || nid;
  return {
    ok: true,
    nodeId: nid,
    narrative: `于${nodeName}校场一枪挑落三面靶旗（武艺 +2）！驻军校尉抚掌叹服，亲具名帖引你直入府衙内堂面见主帅！`
  };
}

export function coordinateAlliedJointDefense(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  if (!hasCrossPrefectureWarHallAccess(gameState, nid)) {
    return { ok: false, reason: '尚未获本镇内堂准入凭证，不可越礼议定联防' };
  }
  const sf = ensureStoryFlags(gameState);
  sf.alliedJointDefenseClaimed = sf.alliedJointDefenseClaimed || {};
  const sessionTag = `${nid}:${gameState?.chronicle?.monthlyCouncil?.sessionCount || 0}`;
  const firstClaimThisSession = !sf.alliedJointDefenseClaimed[sessionTag];
  sf.alliedJointDefenseClaimed[sessionTag] = true;

  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player) gainCultivation(player, 'strategy', 2, '跨州府内堂合订河防联兵策应');
  if (gameState.chronicle && typeof gameState.chronicle.jinPressure === 'number') {
    gameState.chronicle.jinPressure = Math.max(12, gameState.chronicle.jinPressure - 10);
  }
  if (firstClaimThisSession) {
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.grain += 240;
    gameState.merit = (gameState.merit || 0) + 45;
  }
  if (gameState.intel && gameState.world?.nodes) {
    for (const n of Object.values(gameState.world.nodes)) {
      if (n.faction === 'jin_yanjing' || n.faction === 'wei_qi') {
        revealIntel(gameState.intel, n.id, `allied_joint_${nid}`, 8, { note: '友军联防烽燧互通敌情' });
        break;
      }
    }
  }
  const nodeName = gameState.world.nodes[nid]?.name || nid;
  return {
    ok: true,
    nodeId: nid,
    grainAdded: firstClaimThisSession ? 240 : 0,
    narrative: firstClaimThisSession
      ? `与${nodeName}主帅合订黄河烽燧联防章程（兵略 +2，金骑压力 -10，友军协拨军粮 +240 石）！`
      : `与${nodeName}主帅复核沿河烽燧联防部署（兵略 +2，金骑压力回落）！`
  };
}

export function acquireHostileInfiltrationPass(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  if ((Number(gameState.stamina) || 60) < 12) {
    return { ok: false, reason: '气力不足，难以掩人耳目潜行接洽义士' };
  }
  const sf = ensureStoryFlags(gameState);
  sf.hostileInfiltrationPass = sf.hostileInfiltrationPass || {};
  sf.hostileInfiltrationPass[nid] = true;
  gameState.stamina = Math.max(8, (Number(gameState.stamina) || 60) - 12);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player) gainCultivation(player, 'espionage', 2, '敌占城接洽忠义内应取夜行伪牌');
  if (gameState.intel) {
    revealIntel(gameState.intel, nid, 'loyalist_night_pass', 10, { note: '河洛义士密供守军换防口令' });
  }
  const nodeName = gameState.world.nodes[nid]?.name || nid;
  return {
    ok: true,
    nodeId: nid,
    narrative: `河洛潜伏义士低声对上暗号，塞入一枚单次【${nodeName}守军夜行伪牌】（谍略 +2）！现可混入敌军大营夜袭焚粮！`
  };
}

export function sabotageHostileCampWithPass(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nid);
  const sf = ensureStoryFlags(gameState);
  if (!sf.hostileInfiltrationPass?.[nid]) {
    return { ok: false, reason: '怀中尚无本城夜行伪牌，无法混入敌营腹地' };
  }
  sf.hostileInfiltrationPass[nid] = false;
  gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
  gameState.supplies.grain += 180;
  gameState.supplies.warhorses += 8;
  gameState.merit = (gameState.merit || 0) + 65;
  if (gameState.chronicle && typeof gameState.chronicle.jinPressure === 'number') {
    gameState.chronicle.jinPressure = Math.max(10, gameState.chronicle.jinPressure - 12);
  }
  const player = gameState?.roster?.characters?.[gameState.playerId];
  if (player) gainCultivation(player, 'espionage', 3, '持伪牌夜袭焚毁敌军粮草');
  advancePhase(gameState.world, 1, gameState.intel);
  const nodeName = gameState.world.nodes[nid]?.name || nid;
  return {
    ok: true,
    nodeId: nid,
    narrative: `借夜行伪牌混入${nodeName}敌营纵火焚毁草料场，乘乱夺获军粮 +180 石、北地战马 +8 匹（金骑压力 -12，功勋 +65，伪牌已核销）！`
  };
}

/**
 * 获取某聚落此时此地按建筑分组的 1-4 位在场活人牌席 + 即时事态
 * SPEC-143 / SPEC-145 / SPEC-146: 严格过滤主角本人，并按一二楼门槛、跨州府偏厅与卷章屏蔽未解锁人物
 */
export function getSettlementPresence(worldState, rosterState, nodeId, excludeCharId = null, gameState = null) {
  const activeGs = gameState || worldState?._activeGameState || null;
  const node = worldState.nodes[nodeId];
  if (!node) throw new Error(`未知聚落节点: ${nodeId}`);
  const phase = worldState.phase;
  const openBuildingIds = new Set(node.buildings.filter((b) => b.isOpenNow).map((b) => b.id));

  const tier = activeGs ? Math.max(1, Number(activeGs.careerTier) || 1) : 4;
  const sf = activeGs?.storyFlags || {};
  const recognizedHere = Boolean(sf.marshalRecognizedByNode?.[nodeId]);
  const jurisdictionHere = activeGs ? resolveJurisdictionRelation(activeGs, nodeId) : 'own_seat';
  const canAlliedInnerHall = activeGs
    ? (jurisdictionHere !== 'allied_guest' || hasCrossPrefectureWarHallAccess(activeGs, nodeId))
    : true;
  const isVol1Kaifeng = Boolean(
    activeGs &&
    nodeId === 'kaifeng' &&
    activeGs.scenarioId === '1126_jingkang' &&
    activeGs.chronicle?.mode === 'yuefei_chronicle' &&
    !activeGs.chronicle?.volumeOneCompleted
  );
  const canUpperPavilion = activeGs ? canAscendLuxuryUpperFloor(activeGs, nodeId) : true;
  const vol1BlockedCameos = new Set(['liang_hongyu', 'gao_chong', 'liu_yu', 'li_qingzhao', 'song_wusao', 'zhang_xian']);

  const isHiddenByStoryGate = (charId, targetBldgId) => {
    if (!activeGs) return false;
    if (charId === node.governorId && tier < 3 && !recognizedHere) {
      return true;
    }
    if (charId === node.governorId && !canAlliedInnerHall) {
      return true;
    }
    if (charId === 'li_shishi' && !canUpperPavilion) {
      return true;
    }
    if (isVol1Kaifeng && vol1BlockedCameos.has(charId)) {
      return true;
    }
    if (charId === 'zong_ze' && !recognizedHere && tier < 3) {
      return true;
    }
    if ((targetBldgId === 'pleasure_pavilion' || targetBldgId === 'nabo_wine_tent') && !canUpperPavilion) {
      return true;
    }
    return false;
  };

  const byBuilding = {};
  const people = [];

  for (const [charId, sched] of Object.entries(NPC_DAILY_SCHEDULES)) {
    if (excludeCharId && charId === excludeCharId) continue;
    if (sched.nodeId !== nodeId) continue;
    const char = rosterState?.characters?.[charId];
    if (!char) continue;
    const slot = sched.byPhase[phase];
    if (!slot) continue;
    const targetBldg = openBuildingIds.has(slot.buildingId)
      ? slot.buildingId
      : (node.buildings[0]?.id || slot.buildingId);
    if (isHiddenByStoryGate(charId, targetBldg)) continue;

    const entry = {
      charId,
      name: char.name,
      courtesy: char.courtesy,
      portraitId: char.portraitId,
      buildingId: targetBldg,
      activity: slot.activity,
      hasCatchableOffense: Boolean(slot.catchableOffense),
      catchableOffense: slot.catchableOffense || null
    };
    people.push(entry);
    if (!byBuilding[targetBldg]) byBuilding[targetBldg] = [];
    byBuilding[targetBldg].push(entry);
    if (people.length >= 4) break;
  }

  // 若该聚落无预设作息名士，自动从当地在世花名册补足 1-2 位在场活人（严格排除主角、敌对统帅与受门禁隔离的剧情大人物）
  if (people.length === 0 && rosterState?.characters) {
    const nodeIsJin = node.ownerFaction === 'jin_yanjing' || node.ownerFaction === 'puppet_qi';
    const locals = Object.values(rosterState.characters)
      .filter((c) => {
        if (c.homeNodeId !== nodeId) return false;
        if (excludeCharId && c.id === excludeCharId) return false;
        const charIsJin = c.faction === 'jin_yanjing' || c.faction === 'puppet_qi';
        if (nodeIsJin !== charIsJin) return false;
        if (isHiddenByStoryGate(c.id, 'market_ward')) return false;
        return true;
      })
      .slice(0, 2);
    const barracksBldg = node.buildings.find((b) => b.id === 'barracks' || b.name.includes('校场'));
    const marketBldg = node.buildings.find((b) => b.id === 'market_ward' || b.name.includes('坊市'));
    const yamenBldg = node.buildings[0];
    for (const c of locals) {
      const isMartialFolk = c.id === 'zhou_tong' || c.initialPost?.type === 'commoner' || c.archetype === 'jianghu';
      const chosenBldg = isMartialFolk
        ? (barracksBldg || marketBldg || yamenBldg)
        : (yamenBldg || marketBldg);
      const targetBldgId = chosenBldg?.id || 'yamen';
      if (isHiddenByStoryGate(c.id, targetBldgId)) continue;
      const activityText = c.id === 'zhou_tong'
        ? '校场边观枪点拨后辈'
        : isMartialFolk
          ? `${chosenBldg?.name || '街肆'}驻足观风`
          : `${chosenBldg?.name || '衙署'}巡查理事`;
      const entry = {
        charId: c.id,
        name: c.name,
        courtesy: c.courtesy,
        portraitId: c.portraitId,
        buildingId: targetBldgId,
        activity: activityText,
        hasCatchableOffense: false,
        catchableOffense: null
      };
      people.push(entry);
      if (!byBuilding[targetBldgId]) byBuilding[targetBldgId] = [];
      byBuilding[targetBldgId].push(entry);
    }
  }

  return {
    nodeId,
    nodeName: node.name,
    phase,
    prosperity: node.prosperity,
    buildings: node.buildings,
    people: people.slice(0, 4),
    byBuilding
  };
}

/**
 * 规范化室内迎客语（彻底消除「正在堂内正在校场边」「正在堂内东京留守司大堂」等重复语病）
 */
export function resolveBuildingGreetingText(building, activeOccEntry) {
  if (!activeOccEntry) {
    return `步入${building?.name || '堂中'}，案卷器物井然，可径办要务。`;
  }
  let cleanAct = String(activeOccEntry.activity || '').trim();
  cleanAct = cleanAct.replace(/^正在/, '').replace(/^堂内/, '').trim();
  const hasVenueNoun = /(大堂|堂内|校场|酒楼|茶坊|牙行|帅司|营田|坊间|街肆|黑渡|后巷)/.test(cleanAct);
  const lead = hasVenueNoun ? '方才正于' : '正在堂内';
  return `${lead}${cleanAct}，见你推门入席，遂搁下手头事务颔首致意。`;
}

/**
 * 解析当前聚落的太阁式私域锚点（汤阴岳家茅舍 / 帅府书斋 / 行辕客舍）
 */
export function resolveResidenceProfile(gameState, nodeId = null) {
  const nid = nodeId || gameState.world.playerLocation.nodeId;
  const node = gameState.world.nodes[nid];
  const isYueHome = nid === 'xiangzhou' && gameState.playerId === 'yue_fei';
  const isGovernorOrMarshal = node?.governorId === gameState.playerId || (gameState.careerTier >= 4 && nid === 'ezhou');

  if (isYueHome) {
    return {
      kind: 'home_cottage',
      title: '岳家茅舍（故里自宅）',
      subtitle: '慈母姚氏灯下缝衣，热粥温榻随时迎游子归家歇脚、整备枪谱。',
      restCost: 0
    };
  }
  if (isGovernorOrMarshal) {
    return {
      kind: 'marshal_study',
      title: '帅府书斋（本镇私邸）',
      subtitle: '案陈舆图兵书，可安寝蓄养气力、封存卷宗、精挑出阵秘技牌匣。',
      restCost: 0
    };
  }
  return {
    kind: 'post_inn',
    title: '行辕客舍（歇脚卧房）',
    subtitle: '卸鞍投宿一宵可复满气力至次日晨曦，亦可静坐灯下整备随身牌匣与卷宗。',
    restCost: 0.08
  };
}

/**
 * 在自宅/客舍歇息过夜：推进至次日晨曦、气力回满 100，若盘缠不足客舍亦赠草席热汤绝不卡死
 */
export function restAtResidence(gameState) {
  const nodeId = gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const profile = resolveResidenceProfile(gameState, nodeId);

  let paidCost = 0;
  let charityRest = false;
  if (profile.restCost > 0) {
    if (gameState.ledger.personalPurse >= profile.restCost) {
      gameState.ledger.personalPurse = roundSongGuan(gameState.ledger.personalPurse - profile.restCost);
      paidCost = profile.restCost;
    } else {
      charityRest = true;
    }
  }

  const stepsToNextDawn = Math.max(1, 4 - (gameState.world.phaseIndex || 0));
  advancePhase(gameState.world, stepsToNextDawn, gameState.intel);
  gameState.stamina = 100;

  // 检查同城是否有高好感至交（>=75）夜间来访论心
  let visitorName = null;
  const player = gameState.roster?.characters?.[gameState.playerId];
  if (gameState.roster?.characters) {
    const friend = Object.values(gameState.roster.characters).find(
      (c) => c.id !== gameState.playerId && c.homeNodeId === nodeId && (c.affinity || 0) >= 75
    );
    if (friend) {
      visitorName = friend.name;
      if (player) gainCultivation(player, 'strategy', 2, `客舍与${friend.name}秉烛夜谈`);
    }
  }

  const baseMsg = profile.kind === 'home_cottage'
    ? '于岳家茅舍饮罢慈母热粥安寝一宿，次日晨曦神完气足（气力回满 100）。'
    : charityRest
      ? '囊中羞涩，客舍掌柜感念忠义赠热汤草席歇宿一宵，次日晨曦气力已复满 100。'
      : `于${profile.title.split('（')[0]}安歇一宿${paidCost ? `（付宿资 ${formatSongCurrency(paidCost)}）` : ''}，次日晨曦气力充盈（100）。`;

  return {
    ok: true,
    residence: profile,
    stepsAdvanced: stepsToNextDawn,
    paidCost,
    visitorName,
    narrative: visitorName ? `${baseMsg} 夜间故交${visitorName}携酒来访，畅谈兵事（兵略 +2）。` : baseMsg
  };
}

/**
 * 战前自主构筑 7 常备 + 2 压箱秘技牌匣
 */
export function configurePlayerDuelDeck(gameState, mode, { regular = [], trump = [] } = {}) {
  if (mode !== 'martial' && mode !== 'debate') {
    return { ok: false, reason: `未知对弈牌匣类别: ${mode}` };
  }
  const uniqReg = [...new Set(regular)];
  const uniqTrp = [...new Set(trump)];
  if (uniqReg.length !== 7) {
    return { ok: false, reason: '须精确挑选 7 张常备招式或辩词牌' };
  }
  if (uniqTrp.length !== 2) {
    return { ok: false, reason: '须精确挑选 2 张压箱绝技底牌' };
  }
  for (const cid of uniqReg) {
    const c = CARD_BY_ID[cid];
    if (!c || c.mode !== mode || c.tier !== 'regular') {
      return { ok: false, reason: `常备牌 ${cid} 与当前流派不符` };
    }
  }
  for (const cid of uniqTrp) {
    const c = CARD_BY_ID[cid];
    if (!c || c.mode !== mode || c.tier !== 'trump') {
      return { ok: false, reason: `压箱底牌 ${cid} 与当前流派不符` };
    }
  }

  gameState.deckLoadout = gameState.deckLoadout || {};
  gameState.deckLoadout[mode] = { regular: uniqReg, trump: uniqTrp };
  return {
    ok: true,
    mode,
    loadout: gameState.deckLoadout[mode],
    narrative: `${mode === 'martial' ? '武艺交锋' : '朝堂论辩'}牌匣已重整妥当（七招常备、二式绝技）。`
  };
}

/**
 * 复合坊市/牙行真实市易与惠民医局调养（对标太阁买针跑商与町内医馆）
 */
export function conductMarketTrade(gameState, tradeKind = 'specialty_arbitrage') {
  const nodeId = gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const node = gameState.world.nodes[nodeId];
  const player = gameState.roster?.characters?.[gameState.playerId];

  if (tradeKind === 'clinic_recuperate') {
    const fee = gameState.ledger.personalPurse >= 12 ? 12 : 0;
    gameState.ledger.personalPurse -= fee;
    gameState.stamina = Math.min(100, (gameState.stamina || 50) + 45);
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      tradeKind,
      narrative: `于惠民药局艾灸饮汤调理一时辰，气力恢复至 ${gameState.stamina}。`
    };
  }

  if (tradeKind === 'buy_army_grain') {
    const jurisdiction = resolveJurisdictionRelation(gameState, nodeId);
    const tier = Math.max(1, Number(gameState?.careerTier) || 1);
    if (tier < 3 || (jurisdiction !== 'own_seat' && jurisdiction !== 'same_camp_subordinate')) {
      return {
        ok: false,
        reason: '无本镇官阶军权或身处客镇/敌境，严禁动用公库官籴军粮'
      };
    }
    const cost = 120;
    if (gameState.ledger.publicTreasury >= cost) {
      gameState.ledger.publicTreasury -= cost;
    } else if (gameState.ledger.personalPurse >= cost) {
      gameState.ledger.personalPurse -= cost;
    } else {
      return { ok: false, reason: '公库与私囊均不足 120 贯，难以批量采买军粮' };
    }
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.grain += 500;
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      tradeKind,
      narrative: `于${node.name}粮行交割官籴，军粮入库 +500 石！`
    };
  }

  // specialty_arbitrage: 倒卖当地风物赚差价（类太阁清州买针）
  if ((gameState.stamina ?? 100) < 15) {
    return { ok: false, reason: '气力疲乏，宜先回客舍歇息再行商奔走' };
  }
  const capital = Math.min(100, Math.max(20, gameState.ledger.personalPurse));
  if (gameState.ledger.personalPurse < 20) {
    return { ok: false, reason: '私囊不足 20 贯本钱，难以贩运风物' };
  }
  const commerceSkill = player?.skills?.commerce ?? 68;
  const netProfit = Math.round(55 + (commerceSkill * 0.9) + (capital * 0.35));
  gameState.ledger.personalPurse += netProfit;
  gameState.stamina = Math.max(10, (gameState.stamina ?? 100) - 12);
  if (player) gainCultivation(player, 'commerce', 3, `${node.name}坊市贩运地方风物`);
  advancePhase(gameState.world, 1, gameState.intel);

  const specialtyByRegion = {
    kaifeng: '汴绣与官窑青瓷',
    xuyi_market: '淮南盐引与北地皮货',
    linan: '西湖龙井与杭绸',
    xiangzhou: '太行潞铁农具'
  };
  const goods = specialtyByRegion[nodeId] || '南北盐茶百货';
  return {
    ok: true,
    tradeKind,
    netProfit,
    narrative: `于${node.name}坊市低买高卖「${goods}」，净赚差价 +${netProfit} 贯（商算修为 +3）。`
  };
}

/**
 * 推门进入建筑：先校验太阁 3 式门禁（门第/资财未达者直接门前挡驾弹出，绝不放进内堂），放行后再捕获现场把柄
 */
export function visitBuilding(gameState, buildingId) {
  const nodeId = gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const node = gameState.world.nodes[nodeId];
  const building = node.buildings.find((b) => b.id === buildingId);
  if (!building) {
    return { ok: false, reason: `${node.name}当前状态（${node.prosperity}）并无建筑 ${buildingId}（可能因战火焦土未复业）` };
  }
  if (!building.isOpenNow) {
    return { ok: false, reason: `${building.name}在当前时辰（${gameState.world.phase}）未开市` };
  }

  const presence = getSettlementPresence(gameState.world, gameState.roster, nodeId, gameState.playerId, gameState);
  const occupants = presence.byBuilding[buildingId] || [];
  const access = resolveVenueAccessAndHost(gameState, nodeId, building, occupants);

  if (access.entryBehavior && access.entryBehavior !== 'enter_interior') {
    return {
      ok: true,
      bounced: true,
      entryBehavior: access.entryBehavior,
      gateStoryHook: access.gateStoryHook || null,
      interiorStoryHook: null,
      access,
      building,
      occupants: [],
      capturedLeverage: null,
      narrative: access.greetingText
    };
  }

  let capturedLeverage = null;
  if (access.accessLevel !== 'tavern_ground_hall') {
    for (const occ of occupants) {
      if (occ.catchableOffense) {
      const alreadyCaught = (gameState.leverageBag || []).some(
        (c) => !c.consumed && c.targetId === occ.charId && c.offenseType === occ.catchableOffense.offenseType
      );
      if (!alreadyCaught) {
        capturedLeverage = {
          id: `ev_caught_${occ.charId}_${Date.now()}`,
          targetId: occ.charId,
          targetName: occ.name,
          offenseType: occ.catchableOffense.offenseType,
          nodeId,
          evidenceText: occ.catchableOffense.evidenceText,
          deterrencePower: occ.catchableOffense.deterrencePower,
          consumed: false
        };
        gameState.leverageBag = gameState.leverageBag || [];
        gameState.leverageBag.push(capturedLeverage);
        break;
      }
      }
    }
  }

  return {
    ok: true,
    bounced: false,
    entryBehavior: 'enter_interior',
    interiorStoryHook: access.pendingInteriorStoryHook || null,
    access,
    building,
    occupants,
    capturedLeverage,
    narrative: capturedLeverage
      ? `推门撞个正着！当场抓获【${capturedLeverage.evidenceText}】把柄铁证！`
      : `步入${building.name}，堂内见 ${occupants.map((o) => o.name).join('、') || '往来市井行人'}。`
  };
}

/**
 * 治所牙帐月初升堂议事献策（对标太阁 V 评定会议积极发言赚 50 功勋）
 */
export function attendYamenCouncil(gameState, proposalTopic = 'scout') {
  const nodeId = gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const jurisdiction = resolveJurisdictionRelation(gameState, nodeId);
  const tier = Math.max(1, Number(gameState?.careerTier) || 1);
  const sf = ensureStoryFlags(gameState);
  if (jurisdiction === 'hostile_infiltration') {
    return { ok: false, reason: '潜入敌占聚落，敌衙重兵把守严禁升堂献策' };
  }
  if (jurisdiction === 'allied_guest') {
    return { ok: false, reason: '客将过境友军州府，仅可行客礼拜会，不可参议他城政务公库' };
  }
  if (tier <= 1 || (tier === 2 && !sf.marshalRecognizedByNode?.[nodeId])) {
    return { ok: false, reason: '门第阶位未达，须先赴军营验艺入伍并经基层立功获主帅识拔方得升堂献策' };
  }
  gameState.councilMonths = gameState.councilMonths || {};
  const monthKey = `${nodeId}:${gameState.world.year}-${gameState.world.month}`;
  if (gameState.councilMonths[monthKey]) {
    return { ok: false, reason: '本月已在此府衙堂参议献策，且待下月朔日升堂或先办妥手头差遣' };
  }

  gameState.councilMonths[monthKey] = proposalTopic;
  const meritGain = 45;
  const stipend = 300;
  gameState.merit = (gameState.merit || 0) + meritGain;
  gameState.ledger.publicTreasury += stipend;
  advancePhase(gameState.world, 1, gameState.intel);

  const topicLabels = {
    scout: '遣精骑分探沿河津渡敌情',
    grain: '广籴江淮漕粟充实本镇军仓',
    armament: '督造步人甲与神臂弓备战'
  };

  return {
    ok: true,
    meritGain,
    stipend,
    narrative: `升堂进言「${topicLabels[proposalTopic] || topicLabels.scout}」获主官击节采纳！录功勋 +${meritGain}，拨付公差经费 +${stipend} 贯。`
  };
}

/**
 * 获取当前州府可领受的差遣列表（严格执行白身与卷一识拔门禁 + prerequisiteCaseId 前置门禁，杜绝白身在抽屉偷领留守军令）
 */
export function getAvailableLocalCases(gameState, nodeId = null) {
  const nid = nodeId || gameState?.world?.playerLocation?.nodeId;
  const rawTier = Number(gameState?.careerTier);
  const sf = gameState?.storyFlags || {};
  // 白身布衣绝不可凭空领受朝廷军令差遣
  if (rawTier === 1) return [];
  // 本传卷一未获本镇主帅识拔前，严禁提前在抽屉里揭取宗泽大帐军令
  if (
    gameState?.chronicle?.mode === 'yuefei_chronicle' &&
    gameState?.chronicle?.volumeId === 'vol1_jingkang_snow' &&
    !sf.marshalRecognizedByNode?.[nid]
  ) {
    return [];
  }
  const allCases = [...SONG_CASES_CATALOG, ...(gameState?.customCases || [])];
  const completedIds = new Set((gameState?.completedCases || []).map((x) => x.caseId));

  return allCases.filter((c) => {
    if (c.nodeId && c.nodeId !== nid) return false;
    if (completedIds.has(c.id)) return false;
    const rec = gameState?.activeCases?.[c.id];
    if (rec && rec.status && rec.status !== 'none') return false;
    if (c.prerequisiteCaseId && !completedIds.has(c.prerequisiteCaseId)) return false;
    return true;
  });
}

/**
 * 太阁式三段差遣第一段：在本城治所或悬榜处当面领受差遣（禁止跨城隔空领单与越阶领受未解锁主线）
 */
export function commissionCaseAtNode(gameState, caseId) {
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const def = allCases.find((c) => c.id === caseId);
  if (!def) throw new Error(`未知宋代公案: ${caseId}`);
  const issueNode = def.nodeId || gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, issueNode);

  if (def.prerequisiteCaseId) {
    const completedIds = new Set((gameState.completedCases || []).map((x) => x.caseId));
    if (!completedIds.has(def.prerequisiteCaseId)) {
      throw new Error(`前序军令（${def.prerequisiteCaseId}）尚未复命交差，暂不可越阶领受此令`);
    }
  }

  gameState.activeCases = gameState.activeCases || {};
  if (gameState.activeCases[caseId] && gameState.activeCases[caseId].status !== 'reported') {
    return gameState.activeCases[caseId];
  }

  const rec = {
    caseId,
    title: def.title,
    issuerNodeId: issueNode,
    acceptedDay: gameState.world.totalDaysElapsed,
    deadlineDay: gameState.world.totalDaysElapsed + (def.deadlineDays || 20),
    status: 'accepted'
  };
  gameState.activeCases[caseId] = rec;
  return rec;
}

/**
 * 太阁式三段差遣第二段：肉身亲赴目标州府执行破局方案，完成后转为 ready_to_report（待归衙复命）
 */
export function executeCommissionPathAtTarget(gameState, caseId, pathId) {
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const def = allCases.find((c) => c.id === caseId);
  if (!def) throw new Error(`未知宋代公案: ${caseId}`);
  const path = def.paths.find((p) => p.id === pathId);
  if (!path) throw new Error(`公案 ${caseId} 不存在解法 ${pathId}`);

  const rec = gameState.activeCases?.[caseId];
  if (!rec || rec.status !== 'accepted') {
    return { ok: false, reason: '须先在发令州府领受此桩差遣文书' };
  }

  const requiredNodeId = path.targetNodeId || def.nodeId;
  const hereId = gameState.world.playerLocation.nodeId;
  if (hereId !== requiredNodeId) {
    const targetName = NODE_MAP[requiredNodeId]?.name || requiredNodeId;
    return {
      ok: false,
      requiredNodeId,
      reason: `此策须亲赴「${targetName}」方可施为（当前身在${NODE_MAP[hereId]?.name || hereId}）`
    };
  }

  const player = gameState.roster.characters[gameState.playerId];
  const skillVal = player?.skills?.[path.skillKey] ?? 70;
  if (skillVal + 18 < path.minSkill) {
    return { ok: false, reason: `当前修为（${skillVal}）距此策门槛（${path.minSkill}）尚有不足` };
  }

  gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
  const r = path.rewards || {};
  if (r.grain) gameState.supplies.grain += r.grain;
  if (r.warhorses) gameState.supplies.warhorses += r.warhorses;
  if (r.heavyGear) gameState.supplies.heavyGear += r.heavyGear;
  if (r.personalDelta) gameState.ledger.personalPurse = Math.max(0, gameState.ledger.personalPurse + r.personalDelta);
  if (r.revealNodeId) revealIntel(gameState.intel, r.revealNodeId, `case_${caseId}`, 14, { note: `差遣「${def.title}」破局军情` });
  if (player && r.skillGain) gainCultivation(player, path.skillKey, r.skillGain, `办妥差遣「${path.title}」`);

  advancePhase(gameState.world, 2, gameState.intel);

  rec.status = 'ready_to_report';
  rec.resolvedPathId = pathId;
  rec.resolvedPathTitle = path.title;
  rec.pendingMerit = r.merit || 220;
  rec.consequence = path.consequence;

  const issuerName = NODE_MAP[rec.issuerNodeId]?.name || rec.issuerNodeId;
  return {
    ok: true,
    caseId,
    pathId,
    pathTitle: path.title,
    issuerNodeId: rec.issuerNodeId,
    narrative: `「${path.title}」已圆满办妥！速赶在限期前归返「${issuerName}」治所牙帐当堂复命！`
  };
}

/**
 * 太阁式三段差遣第三段：归返发令州府治所牙帐当堂复命交差，核销结案、结算功勋并触发五阶晋升
 */
export function reportCommissionAtYamen(gameState, caseId) {
  const rec = gameState.activeCases?.[caseId];
  if (!rec || rec.status !== 'ready_to_report') {
    return { ok: false, reason: '该差遣尚未办妥，无从复命' };
  }
  const hereId = gameState.world.playerLocation.nodeId;
  if (hereId !== rec.issuerNodeId) {
    const issuerName = NODE_MAP[rec.issuerNodeId]?.name || rec.issuerNodeId;
    return {
      ok: false,
      issuerNodeId: rec.issuerNodeId,
      reason: `须亲返发令地「${issuerName}」治所牙帐当堂复命`
    };
  }

  const onTime = (gameState.world.totalDaysElapsed || 0) <= rec.deadlineDay;
  const meritGain = (rec.pendingMerit || 220) + (onTime ? 40 : 0);
  const silverReward = onTime ? 140 : 70;

  gameState.merit = (gameState.merit || 0) + meritGain;
  gameState.ledger.personalPurse += silverReward;
  rec.status = 'reported';

  gameState.completedCases = gameState.completedCases || [];
  gameState.completedCases.push({
    caseId,
    pathId: rec.resolvedPathId,
    pathTitle: rec.resolvedPathTitle,
    consequence: rec.consequence
  });

  if (caseId === 'case_luoyang_refugees' && rec.resolvedPathId === 'military_colony_reclaim' && gameState.world.nodes.luoyang) {
    gameState.world.nodes.luoyang.prosperity = 'military_colony';
  }

  // 按累计功勋阶梯触发五阶人生身份晋升
  const m = gameState.merit;
  let targetTier = gameState.careerTier || 1;
  if (m >= 1250) targetTier = Math.max(targetTier, 5);
  else if (m >= 860) targetTier = Math.max(targetTier, 4);
  else if (m >= 520) targetTier = Math.max(targetTier, 3);
  else if (m >= 220) targetTier = Math.max(targetTier, 2);

  const promo = promoteCareerTier(gameState, targetTier, `复命交差「${rec.title}」功勋卓著`);

  // 编年主线军令自动衔接（消除首单交差后军令空卷断档）
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const finishedDef = allCases.find((c) => c.id === caseId);
  let nextMainCase = null;
  if (finishedDef?.nextMainCaseId) {
    const nextId = finishedDef.nextMainCaseId;
    const alreadyDone = (gameState.completedCases || []).some((x) => x.caseId === nextId);
    const alreadyActive = Boolean(gameState.activeCases?.[nextId]);
    if (!alreadyDone && !alreadyActive) {
      const nextDef = allCases.find((c) => c.id === nextId);
      if (nextDef && (nextDef.nodeId === hereId || !nextDef.nodeId)) {
        nextMainCase = commissionCaseAtNode(gameState, nextId);
      }
    }
  }

  return {
    ok: true,
    caseId,
    resolvedPathTitle: rec.resolvedPathTitle,
    onTime,
    meritGain,
    silverReward,
    promoted: promo.promoted,
    newTierInfo: promo.tierInfo || null,
    consequence: rec.consequence,
    nextMainCaseId: nextMainCase?.caseId || null,
    nextMainCaseTitle: nextMainCase?.title || null,
    narrative: `当堂复命「${rec.resolvedPathTitle}」！获录功勋 +${meritGain}、赏银 +${silverReward} 贯${promo.promoted ? `，并晋阶为【${promo.tierInfo.title}】！` : '。'}${nextMainCase ? ` 续颁新令：「${nextMainCase.title}」。` : ''}`
  };
}

/**
 * 执行无宵禁成人风月与暗流交互（樊楼花酒窃密 / 填词捧角 / 芦苇荡走私黑渡 / 三更鬼市）
 */
export function runNightlifeAction(gameState, actionId, options = {}) {
  const nodeId = gameState.world.playerLocation.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const node = gameState.world.nodes[nodeId];
  if (node.prosperity === 'scorched') {
    return { ok: false, reason: `${node.name}战火焦土未复业，歌馆夜市均已关停` };
  }

  const act = NIGHTLIFE_ACTIVITIES.find((a) => a.id === actionId);
  if (!act) throw new Error(`未知风月/暗流交互: ${actionId}`);
  if (!act.allowedPhases.includes(gameState.world.phase)) {
    return { ok: false, reason: `「${act.name}」仅在 ${act.allowedPhases.join('/')} 时辰开启` };
  }
  if (gameState.ledger.personalPurse < act.costSilver) {
    return { ok: false, reason: `私囊交子不足（需 ${act.costSilver} 贯）` };
  }

  gameState.ledger.personalPurse -= act.costSilver;
  const player = gameState.roster.characters[gameState.playerId];

  if (actionId === 'fanlou_eavesdrop') {
    const targetNodeId = options.targetNodeId || 'kaifeng';
    const espSkill = player?.skills?.espionage ?? 70;
    const revealDays = espSkill >= 80 ? 14 : 10;
    if (player) gainCultivation(player, 'espionage', 3, `${node.name}屏风后套话窃密`);
    revealIntel(gameState.intel, targetNodeId, 'fanlou_eavesdrop', revealDays, {
      note: `${node.name}花酒屏风后灌醉密使，套出 ${targetNodeId} 实时兵力与密折风声`,
      secretPlots: ['主和派密使于三更换文书']
    });
    return { ok: true, actionId, revealedNodeId: targetNodeId, narrative: `屏风后灌酒套话得手，谍略精进，成功照亮 ${targetNodeId} 情报迷雾 ${revealDays} 日！` };
  }

  if (actionId === 'fanlou_lyrics_boost') {
    if (player) gainCultivation(player, 'arts', 5, `${node.name}填词捧角名动京师`);
    return { ok: true, actionId, narrative: '填就一阕新词交行首传唱，风雅修为 +5，两京瓦舍盛传君名！' };
  }

  if (actionId === 'reed_black_smuggle') {
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.warhorses += 35;
    gameState.supplies.heavyGear += 25;
    gameState.ledger.personalPurse += 480;
    return { ok: true, actionId, narrative: '子夜芦苇荡黑渡成交！购得战马 +35、精铁重械 +25，兼获倒卖差价 480 贯。' };
  }

  if (actionId === 'ghost_market_deal') {
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.heavyGear += 18;
    return { ok: true, actionId, narrative: '三更鬼市暗购一批精钢弩机与密牒（重械 +18）。' };
  }

  return { ok: true, actionId, narrative: `于${node.name}把酒听曲，体察风月世情，气力舒畅。` };
}

export function acquirePropertyOrOffice(gameState, nodeId, propertyId, costSilver = 1200) {
  assertPlayerPresentAtNode(gameState.world, nodeId);
  if (gameState.ledger.personalPurse < costSilver) {
    return { ok: false, reason: `盘下产业需私囊 ${costSilver} 贯` };
  }
  gameState.ledger.personalPurse -= costSilver;
  gameState.ownedProperties = gameState.ownedProperties || {};
  const key = `${nodeId}:${propertyId}`;
  gameState.ownedProperties[key] = {
    nodeId,
    propertyId,
    level: 1,
    wiretapEnabled: propertyId === 'pleasure_pavilion' || propertyId === 'yijian_teahouse'
  };
  return { ok: true, property: gameState.ownedProperties[key] };
}

export function upgradeSettlementBuilding(gameState, nodeId, buildingId) {
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const key = `${nodeId}:${buildingId}`;
  const prop = gameState.ownedProperties?.[key];
  const isGovernor = gameState.world.nodes[nodeId]?.governorId === gameState.playerId;
  if (!prop && !isGovernor) {
    throw new Error('行脚过客期无权改造聚落建筑：须先成为当地主官或盘下该酒楼/柜坊成为大东家');
  }
  const target = prop || (gameState.ownedProperties[key] = { nodeId, propertyId: buildingId, level: 1, wiretapEnabled: true });
  target.level += 1;
  return { ok: true, level: target.level, nodeId, buildingId };
}

export function collectPassiveTavernIntel(gameState) {
  const intercepted = [];
  const props = Object.values(gameState.ownedProperties || {}).filter((p) => p.wiretapEnabled);
  for (const p of props) {
    const targetNode = p.nodeId === 'linan' ? 'linan' : 'kaifeng';
    const note = `自家${p.nodeId}酒楼暗桩截获：权贵幕僚酒后吐露 ${targetNode} 密折与兵力调动`;
    revealIntel(gameState.intel, targetNode, 'owned_tavern_wiretap', 12, {
      note,
      secretPlots: [`暗桩监听密闻：${note}`]
    });
    intercepted.push({ fromProperty: `${p.nodeId}:${p.propertyId}`, targetNode, note });
  }
  return { intercepted };
}

/**
 * 向后兼容 SPEC-103 单元测试的公案直调函数
 */
export function acceptSongCase(gameState, caseId) {
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const def = allCases.find((c) => c.id === caseId);
  if (!def) throw new Error(`未知宋代公案: ${caseId}`);
  gameState.activeCases = gameState.activeCases || {};
  gameState.activeCases[caseId] = {
    caseId,
    title: def.title,
    issuerNodeId: def.nodeId || gameState.world?.playerLocation?.nodeId || 'kaifeng',
    acceptedDay: gameState.world.totalDaysElapsed,
    deadlineDay: gameState.world.totalDaysElapsed + (def.deadlineDays || 20),
    status: 'active'
  };
  return gameState.activeCases[caseId];
}

export function resolveSongCasePath(gameState, caseId, pathId) {
  const allCases = [...SONG_CASES_CATALOG, ...(gameState.customCases || [])];
  const def = allCases.find((c) => c.id === caseId);
  if (!def) throw new Error(`未知宋代公案: ${caseId}`);
  const path = def.paths.find((p) => p.id === pathId);
  if (!path) throw new Error(`公案 ${caseId} 不存在解法 ${pathId}`);

  const player = gameState.roster.characters[gameState.playerId];
  const skillVal = player?.skills?.[path.skillKey] ?? 70;
  if (skillVal + 15 < path.minSkill) {
    return { ok: false, reason: `修为 ${path.skillKey} (${skillVal}) 距此解法门槛 (${path.minSkill}) 差距过大` };
  }

  gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
  const r = path.rewards || {};
  if (r.grain) gameState.supplies.grain += r.grain;
  if (r.warhorses) gameState.supplies.warhorses += r.warhorses;
  if (r.heavyGear) gameState.supplies.heavyGear += r.heavyGear;
  if (r.personalDelta) gameState.ledger.personalPurse = Math.max(0, gameState.ledger.personalPurse + r.personalDelta);
  if (r.revealNodeId) revealIntel(gameState.intel, r.revealNodeId, `case_${caseId}`, 14, { note: `公案「${def.title}」破局线索` });
  if (player && r.skillGain) gainCultivation(player, path.skillKey, r.skillGain, `破局公案「${def.title}」`);

  if (gameState.activeCases?.[caseId]) {
    gameState.activeCases[caseId].status = 'completed';
    gameState.activeCases[caseId].resolvedPathId = pathId;
  }
  gameState.completedCases = gameState.completedCases || [];
  gameState.completedCases.push({ caseId, pathId, pathTitle: path.title, consequence: path.consequence });

  return {
    ok: true,
    caseId,
    pathId,
    pathTitle: path.title,
    rewards: r,
    consequence: path.consequence
  };
}

/**
 * SPEC-148: 大地图重返汤阴故里（打铁兵器作 / 杏林药铺 / 村口老酒肆）实操引擎
 */
export function runTangyinHometownFacilityAction(gameState, actionId) {
  const nodeId = gameState?.world?.playerLocation?.nodeId;
  assertPlayerPresentAtNode(gameState.world, nodeId);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const purse = Number(gameState?.ledger?.personalPurse) || 0;

  if (actionId === 'smithy_revisit_temper') {
    if (purse < 0.08) return { ok: false, reason: '随身不足八十文炭火工钱，难以开炉淬刃' };
    if ((gameState.stamina ?? 100) < 12) return { ok: false, reason: '气力不足十二，请先回岳家茅舍歇息' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.08);
    gameState.stamina = Math.max(0, (gameState.stamina ?? 100) - 12);
    if (player) {
      gainCultivation(player, 'martial', 2, '汤阴打铁兵器作淬刃');
      gainCultivation(player, 'craftMed', 1, '汤阴打铁兵器作观火候');
    }
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      actionId,
      narrative: '鲁老铁匠拉风箱重淬枪锋甲叶，寒芒大盛！武艺 +2、医工匠艺 +1（耗八十文，推进一时辰）。'
    };
  }

  if (actionId === 'smithy_revisit_forge_blade') {
    if (purse < 0.26) return { ok: false, reason: '随身不足二百六十文，难以置办精钢短刃' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.26);
    const added = addTreasureToPouch(gameState, 'heshuo_steel_blade', { qty: 1, source: '汤阴打铁兵器作精锻', markUnseen: true });
    if (added?.entry?.uid && !gameState.pouch?.equipped?.weapon) {
      equipTreasure(gameState, added.entry.uid);
    }
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      actionId,
      narrative: '炉火出锋！鲁老铁匠亲锻【河朔精钢短刃】入随身锦囊（耗二百六十文）。'
    };
  }

  if (actionId === 'clinic_revisit_tonic') {
    if (purse < 0.06) return { ok: false, reason: '随身不足六十文抓药钱' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.06);
    gameState.stamina = Math.min(100, (gameState.stamina ?? 60) + 45);
    if (player) gainCultivation(player, 'craftMed', 2, '汤阴杏林药铺煎药调理');
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      actionId,
      narrative: '饮罢孙郎中亲煎的温补汤药，通体舒泰！气力 +45、医工 +2（耗六十文，推进一时辰）。'
    };
  }

  if (actionId === 'clinic_revisit_buy_pill') {
    if (purse < 0.12) return { ok: false, reason: '随身不足一百二十文，难以配购金疮丸' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.12);
    addTreasureToPouch(gameState, 'huimin_tonic_pill', { qty: 1, source: '汤阴杏林药铺配购', markUnseen: true });
    return {
      ok: true,
      actionId,
      narrative: '配得【惠民和剂金疮丸】一匣存入随身锦囊（耗一百二十文）。'
    };
  }

  if (actionId === 'tavern_revisit_rumor') {
    if (purse < 0.04) return { ok: false, reason: '随身不足四十文酒钱' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.04);
    if (player) gainCultivation(player, 'espionage', 2, '汤阴村口老酒肆听河朔风声');
    if (gameState.intel) {
      revealIntel(gameState.intel, 'taihang_camp', 'tangyin_tavern_rumor', 5, {
        note: '汤阴老酒肆过客风声：太行义军与北道金骑近日动向'
      });
    }
    advancePhase(gameState.world, 1, gameState.intel);
    return {
      ok: true,
      actionId,
      narrative: '与过路镖客温酒细谈，摸清河朔与太行山前最新动向！谍略 +2（耗四十文，推进一时辰）。'
    };
  }

  if (actionId === 'tavern_revisit_buy_wine') {
    if (purse < 0.12) return { ok: false, reason: '随身不足一百二十文酒资' };
    gameState.ledger.personalPurse = roundSongGuan(purse - 0.12);
    addTreasureToPouch(gameState, 'fanlou_aged_wine', { qty: 1, source: '汤阴村口老酒肆沽酒', markUnseen: true });
    return {
      ok: true,
      actionId,
      narrative: '沽得【樊楼陈酿】一坛收入随身锦囊（耗一百二十文）。'
    };
  }

  return { ok: false, reason: `未知汤阴故里设施动作: ${actionId}` };
}

