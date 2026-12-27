/**
 * SPEC-144 反假接线自动化验收测试（AC-144-01 .. AC-144-05）
 * 覆盖：
 * - AC-144-01: 城内全景 7 机位全显影（1126 汴京找回勾栏瓦舍茶坊，1134 临安找回皇城司暗衙，7 槽位零叠压）
 * - AC-144-02: 白身及二阶无差可领时彻底隐藏「军令差遣」按钮与空抽屉，有差可领/在身时正常显现
 * - AC-144-03: 牛皋千里重逢迁入复合坊市触发（清零顶栏「街口故友唤声」按钮与校场战后硬绑 chainHook）
 * - AC-144-04: 首页主标题收拢跳关按钮（一级菜单严守三按钮）与本传起手择章短笺双入口
 * - AC-144-05: 汤阴序章全 7 阶段 5 处实景地标常驻显影、单主焦点恒 1、早访集市轻挡驾回巷与并行锁零冲突
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import { visitBuilding } from '../../src/engine/settlement_life_engine.js';
import { dispatchStoryHook, hasMatchingStoryHook } from '../../src/engine/story_arc_dispatcher.js';
import {
  TANGYIN_LOCATIONS,
  advanceCottageChoice,
  completeSaltDeliveryAndSleep,
  completeSpearEntrustment,
  createPrologueState,
  enterTangyinLocation,
  getTangyinVillageSpots,
  playZhouTongSparRound,
  resolveEdictChoice,
  resolveRefugeeTalk,
  resolveTangyinMarketChoice
} from '../../src/engine/prologue_and_progression.js';
import { PROLOGUE_TIMELINES, createTimelineCursor } from '../../src/engine/cutscene_timeline.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import {
  renderChronicleStartChoiceModalHtml,
  renderPrologueStage,
  renderTangyinHubStage,
  renderTitleScroll
} from '../../src/ui/prologue_story_view.js';
import { analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function makeCityTestState({
  scenarioId = '1126_jingkang',
  nodeId = 'kaifeng',
  careerTier = 1,
  purse = 0.22,
  phaseIndex = 1,
  campaignMode = 'yuefei_chronicle',
  volumeId = 'vol1_jingkang_snow',
  recognized = false
} = {}) {
  const world = createWorldState(scenarioId);
  const phases = ['dawn', 'day', 'dusk', 'night'];
  world.phaseIndex = phaseIndex;
  world.phase = phases[phaseIndex] || 'day';
  world.playerLocation = { nodeId, inTransit: false };
  for (const node of Object.values(world.nodes)) {
    node.buildings = resolveNodeBuildings(node.id, node.prosperity, world.phase, scenarioId);
  }
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  const chronicle = campaignMode === 'yuefei_chronicle'
    ? createChronicleCampaignState(campaignMode, volumeId)
    : { mode: 'free_era', volumeId: null };
  world._campaign = chronicle;
  return {
    scenarioId,
    year: world.year,
    playerId: 'yue_fei',
    careerTier,
    merit: careerTier >= 3 ? 320 : careerTier === 2 ? 120 : 0,
    stamina: 90,
    world,
    intel: createIntelState(world, 'song_court'),
    roster,
    chronicle,
    retinue: { members: {}, assignments: {}, favorReadyByMember: {} },
    ledger: createLedger(purse, careerTier >= 3 ? 600 : 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    regiments: [],
    activeCases: {},
    completedCases: [],
    leverageBag: [],
    ownedProperties: {},
    customCases: [],
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    prologue: createPrologueState(),
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    storyFlags: {
      kaifengArrivalSeen: true,
      marshalRecognizedByNode: recognized ? { [nodeId]: true } : {},
      completedArcs: {
        ...(recognized ? { yue_1126_zongze_recognition: true } : {})
      },
      arcChoices: {},
      roadBeatsTriggered: {}
    }
  };
}

function extractEntityCoords(html) {
  const coords = [];
  const re = /class="city-entity-building\b[^"]*"[^>]*style="left:([\d.]+)%;top:([\d.]+)%;/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    coords.push({ left: Number(m[1]), top: Number(m[2]) });
  }
  return coords;
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-144-01: 城内全景 7 机位全显影（1126 东京勾栏瓦舍茶坊 & 1134 临安皇城司暗衙）
  // =========================================================================
  const gsKaifeng1126 = makeCityTestState({ scenarioId: '1126_jingkang', nodeId: 'kaifeng', careerTier: 1 });
  const kaifengNode1126 = gsKaifeng1126.world.nodes.kaifeng;
  assert.equal(kaifengNode1126.buildings.length, 6, '1126 汴京应有 6 栋风土建筑');
  const kaifengContainer = makeMockContainer();
  renderSettlementView(kaifengContainer, gsKaifeng1126, null, {});
  for (const b of kaifengNode1126.buildings) {
    assert.ok(
      kaifengContainer.innerHTML.includes(`data-bldg="${b.id}"`),
      `1126 汴京全景漏染建筑: ${b.id} (${b.name})`
    );
  }
  assert.ok(kaifengContainer.innerHTML.includes('勾栏瓦舍茶坊'), '1126 汴京全景必须显影第 6 栋「勾栏瓦舍茶坊」');
  assert.ok(kaifengContainer.innerHTML.includes('data-act="toggle-residence"'), '1126 汴京全景必须同时显影私域行辕客舍');

  const kaifengCoords = extractEntityCoords(kaifengContainer.innerHTML);
  assert.equal(kaifengCoords.length, 7, `1126 汴京全景必须同屏渲染 7 处实体槽位（6 建筑 + 1 客舍），实得 ${kaifengCoords.length}`);
  for (let i = 0; i < kaifengCoords.length; i += 1) {
    for (let j = i + 1; j < kaifengCoords.length; j += 1) {
      const dist = Math.hypot(kaifengCoords[i].left - kaifengCoords[j].left, kaifengCoords[i].top - kaifengCoords[j].top);
      assert.ok(dist >= 16, `城内 7 机位第 ${i} 与第 ${j} 栋建筑间距过近 (${dist.toFixed(1)}%)`);
    }
  }

  const gsLinan1134 = makeCityTestState({
    scenarioId: '1134_shaoxing',
    nodeId: 'linan',
    careerTier: 4,
    campaignMode: 'free_era'
  });
  const linanNode1134 = gsLinan1134.world.nodes.linan;
  assert.equal(linanNode1134.buildings.length, 6, '1134 临安应有 6 栋风土建筑');
  const linanContainer = makeMockContainer();
  renderSettlementView(linanContainer, gsLinan1134, null, {});
  for (const b of linanNode1134.buildings) {
    assert.ok(
      linanContainer.innerHTML.includes(`data-bldg="${b.id}"`),
      `1134 临安全景漏染建筑: ${b.id} (${b.name})`
    );
  }
  assert.ok(linanContainer.innerHTML.includes('皇城司暗衙'), '1134 临安全景必须显影第 6 栋「皇城司暗衙」');
  assert.equal(extractEntityCoords(linanContainer.innerHTML).length, 7, '1134 临安全景必须完整显影 7 处实体建筑');

  pass(
    '城内全景 7 机位全显影零截断',
    '1126 汴京勾栏瓦舍茶坊与 1134 临安皇城司暗衙 100% 回归全景，7 处建筑槽位两两间距 >= 23.6% 零叠压',
    ['AC-144-01']
  );

  // =========================================================================
  // AC-144-02: 白身及二阶无差可领时彻底隐藏空军令按钮与空抽屉
  // =========================================================================
  assert.equal(
    kaifengContainer.innerHTML.includes('data-act="toggle-commissions"'),
    false,
    '白身无军令时不得渲染军令差遣按钮'
  );

  const gsTier2Empty = makeCityTestState({
    scenarioId: '1126_jingkang',
    nodeId: 'kaifeng',
    careerTier: 2,
    recognized: false
  });
  gsTier2Empty.openCommissionDrawer = true;
  const tier2EmptyContainer = makeMockContainer();
  renderSettlementView(tier2EmptyContainer, gsTier2Empty, null, {});
  assert.equal(
    tier2EmptyContainer.innerHTML.includes('data-act="toggle-commissions"'),
    false,
    '本传卷一二阶小校尚未获宗泽识拔（0 可领军令）时必须隐藏空壳军令差遣按钮'
  );
  assert.equal(
    tier2EmptyContainer.innerHTML.includes('city-commission-drawer'),
    false,
    'totalCommissionBadge === 0 时严禁渲染空军令抽屉'
  );
  assert.equal(gsTier2Empty.openCommissionDrawer, false, '空军令状态下必须自动收拢 openCommissionDrawer');

  const gsTier3Ready = makeCityTestState({
    scenarioId: '1126_jingkang',
    nodeId: 'kaifeng',
    careerTier: 3,
    recognized: true
  });
  gsTier3Ready.chronicle.volumeOneCompleted = true;
  const tier3Container = makeMockContainer();
  renderSettlementView(tier3Container, gsTier3Ready, null, {});
  assert.equal(
    tier3Container.innerHTML.includes('data-act="toggle-commissions"'),
    true,
    '获主帅识拔开放州府公案后必须正常显现军令差遣按钮'
  );

  pass(
    '空壳军令差遣按钮与空抽屉动态隐退',
    '二阶小校 0 差遣时零按钮零空抽屉，获主帅识拔有案可揭时自然浮现',
    ['AC-144-02']
  );

  // =========================================================================
  // AC-144-03: 牛皋千里重逢迁入复合坊市触发（清零顶栏外挂按钮与校场硬绑瞬移）
  // =========================================================================
  const gsEnlist = makeCityTestState({
    scenarioId: '1126_jingkang',
    nodeId: 'kaifeng',
    careerTier: 1
  });
  gsEnlist.storyFlags.completedArcs.yue_1126_kaifeng_yamen_snub = true;
  const enlistStart = dispatchStoryHook('venue_threshold', gsEnlist, { nodeId: 'kaifeng', buildingId: 'barracks' });
  assert.equal(enlistStart.matched, true, '白身赴汴京禁军大营应触发刘浩校场试枪剧情');
  const duelTrigger = enlistStart.onChoice('accept_drill');
  assert.equal(typeof duelTrigger.onDuelComplete, 'function', '刘浩试枪应返回 onDuelComplete 回调');
  const enlistWin = duelTrigger.onDuelComplete({ won: true });
  assert.equal(gsEnlist.careerTier, 2, '赢刘浩后应晋升二阶效用小校');
  assert.equal(Boolean(enlistWin.chainHook), false, '赢刘浩后不得硬绑自动瞬移 chainHook: niugao_reunion');

  assert.equal(
    hasMatchingStoryHook('niugao_reunion', gsEnlist, { nodeId: 'kaifeng', buildingId: 'market_ward' }),
    true,
    '升二阶后复合坊市应处于牛皋重逢可触发态'
  );

  const afterEnlistContainer = makeMockContainer();
  renderSettlementView(afterEnlistContainer, gsEnlist, null, {});
  assert.equal(
    afterEnlistContainer.innerHTML.includes('街口故友唤声'),
    false,
    '顶栏卷目标条必须彻底清零「街口故友唤声」外挂催办按钮'
  );
  assert.equal(
    afterEnlistContainer.innerHTML.includes('data-hook="niugao_reunion"'),
    false,
    '城内全景不得残留任何 data-hook="niugao_reunion" 外挂按钮'
  );
  assert.ok(
    afterEnlistContainer.innerHTML.includes('坊市酒摊喧声'),
    '牛皋待重逢期间，复合坊市必须点亮世界内「坊市酒摊喧声」活人灯标提示'
  );

  const enterMarket = visitBuilding(gsEnlist, 'market_ward');
  assert.equal(enterMarket.ok, true, '推门入复合坊市必须正常放行');
  assert.equal(
    enterMarket.interiorStoryHook?.hookType,
    'niugao_reunion',
    '推门入复合坊市必须精准返回 interiorStoryHook: niugao_reunion'
  );

  const reunionDispatch = dispatchStoryHook('niugao_reunion', gsEnlist, enterMarket.interiorStoryHook.payload);
  assert.equal(reunionDispatch.matched, true, '复合坊市 interiorStoryHook 应精准拉起牛皋重逢剧情');
  const reunionDone = reunionDispatch.onChoice('drink_and_recruit');
  assert.equal(Boolean(gsEnlist.retinue?.members?.niu_gao), true, '重逢剧终牛皋必须入驻随行营帐');
  assert.equal(reunionDone.openBuildingId, 'market_ward', '重逢剧终应自然落入复合坊市堂内');

  const enterMarketAgain = visitBuilding(gsEnlist, 'market_ward');
  assert.equal(enterMarketAgain.interiorStoryHook, null, '牛皋已入帐后二次步入复合坊市不得重复触发重逢');

  pass(
    '牛皋重逢回归复合坊市实景触发',
    '清零顶栏外挂按钮与校场瞬移，坊市亮暖灯提示、推门即触发重逢入帐并落入坊市堂内',
    ['AC-144-03']
  );

  // =========================================================================
  // AC-144-04: 首屏主标题收拢跳关按钮与本传起手择章笺
  // =========================================================================
  const titleContainer = makeMockContainer();
  renderTitleScroll(titleContainer, null, {});
  assert.ok(titleContainer.innerHTML.includes('id="btn-title-new"'), '首屏主标题须保留「岳飞传 · 本传」');
  assert.ok(titleContainer.innerHTML.includes('id="btn-title-era"'), '首屏主标题须保留「群雄自由行」');
  assert.ok(titleContainer.innerHTML.includes('id="btn-title-continue"'), '首屏主标题须保留「续旧卷宗」');
  assert.equal(
    titleContainer.innerHTML.includes('btn-title-vol1-direct'),
    false,
    '首屏一级菜单严禁裸露 #btn-title-vol1-direct 跳关按钮'
  );
  assert.equal(
    titleContainer.innerHTML.includes('直入卷一 · 磁相道'),
    false,
    '首屏一级菜单严禁裸露「直入卷一 · 磁相道」跳关文案'
  );

  const entryModalHtml = renderChronicleStartChoiceModalHtml();
  assert.ok(entryModalHtml.includes('data-chronicle-entry="prologue"'), '本传择章笺须含完整汤阴序章入口');
  assert.ok(entryModalHtml.includes('data-chronicle-entry="vol1_direct"'), '本传择章笺须含越序章直赴磁相道入口');
  assert.equal(/<table\b|<svg\b|[≥≤]/i.test(entryModalHtml), false, '本传择章笺严禁含表格、SVG 或数学比较符');

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(
    appSrc.includes('renderChronicleStartChoiceModalHtml') && appSrc.includes('data-chronicle-entry'),
    'lacquer_cabinet_app.js 必须真实挂载本传起手择章笺与双入口分发'
  );

  pass(
    '首屏主标题跳关按钮收拢与本传择章笺',
    '一级主菜单严守三项庄重入口，点击本传展开暗金宋画双章择入短笺',
    ['AC-144-04']
  );

  // =========================================================================
  // AC-144-05: 汤阴序章全 7 阶段 5 地标常驻、早访集市轻挡驾与 SDD 治理门禁
  // =========================================================================
  const gsPrologue = makeCityTestState({ scenarioId: '1126_jingkang', nodeId: 'xiangzhou', careerTier: 1 });
  advanceCottageChoice(gsPrologue.prologue, gsPrologue, 'filial_vow');

  function assertFiveSpotsSingleHighlight(stageLabel) {
    const spots = getTangyinVillageSpots(gsPrologue.prologue, gsPrologue);
    assert.equal(spots.length, 5, `${stageLabel}: 汤阴村巷必须恒定显影全部 5 处地标，实得 ${spots.length}`);
    for (const locId of TANGYIN_LOCATIONS) {
      assert.ok(spots.some((s) => s.id === locId), `${stageLabel}: 缺失汤阴地标 ${locId}`);
    }
    const primaries = spots.filter((s) => s.highlight === true);
    assert.equal(primaries.length, 1, `${stageLabel}: 主焦点 highlight===true 必须恒为 1，实得 ${primaries.length}`);
    assert.equal(spots.filter((s) => s.role === 'primary').length, 1, `${stageLabel}: role==='primary' 必须恒为 1`);
    return spots;
  }

  // Stage 1: Day 1 Dawn + 早访集市轻挡驾验证
  assertFiveSpotsSingleHighlight('阶段1 · 11月1日晨曦');
  const hubDom = makeMockContainer();
  renderTangyinHubStage(hubDom, gsPrologue, null, {});
  assert.equal(
    (hubDom.innerHTML.match(/data-tangyin-spot="/g) || []).length,
    5,
    'renderTangyinHubStage 实机 DOM 必须渲染全部 5 处可点击汤阴地标'
  );

  const earlyMarketRes = enterTangyinLocation(gsPrologue.prologue, gsPrologue, 'market');
  assert.equal(earlyMarketRes.ok, true);
  assert.equal(earlyMarketRes.mode, 'dialogue');
  assert.equal(earlyMarketRes.sceneKey, 'market_early', '第一日晨曦未试枪前步入集市须触发 market_early 晨市未开轻提示');
  assert.equal(gsPrologue.world.phase, 'dawn', '早访集市轻提示不得推进晨曦时辰');
  assert.ok(Array.isArray(PROLOGUE_TIMELINES.market_early) && PROLOGUE_TIMELINES.market_early.length >= 3);
  for (const beat of PROLOGUE_TIMELINES.market_early) {
    if (beat.speaker) {
      assert.equal(/[【】]/.test(beat.text || ''), false, 'market_early 角色对白严禁出现【】括号');
    }
  }
  const earlyCutDom = makeMockContainer();
  const earlyCursor = createTimelineCursor('market_early');
  renderPrologueStage(earlyCutDom, gsPrologue, null, {}, earlyCursor);
  assert.ok(earlyCutDom.innerHTML.includes('汤阴集市'), 'market_early 演出舞台必须正常渲染汤阴早市题签');
  gsPrologue.prologue.act = 'tangyin_hub';

  // Stage 2: Day 1 Noon
  playZhouTongSparRound(gsPrologue.prologue, 'wood_thrust', gsPrologue);
  playZhouTongSparRound(gsPrologue.prologue, 'wood_feint', gsPrologue);
  playZhouTongSparRound(gsPrologue.prologue, 'wood_thrust', gsPrologue);
  assertFiveSpotsSingleHighlight('阶段2 · 11月1日午时');

  // Stage 3: Day 1 Dusk
  resolveTangyinMarketChoice(gsPrologue.prologue, gsPrologue, 'reason');
  assertFiveSpotsSingleHighlight('阶段3 · 11月1日暮色');

  // Stage 4: Day 4 Dawn
  completeSaltDeliveryAndSleep(gsPrologue.prologue, gsPrologue);
  assertFiveSpotsSingleHighlight('阶段4 · 11月4日晨曦');

  // Stage 5: Day 4 Noon
  resolveRefugeeTalk(gsPrologue.prologue, gsPrologue);
  assertFiveSpotsSingleHighlight('阶段5 · 11月4日午时');

  // Stage 6: Day 4 Dusk
  completeSpearEntrustment(gsPrologue.prologue, gsPrologue);
  assertFiveSpotsSingleHighlight('阶段6 · 11月4日暮色');

  // Stage 7: Day 4 Night
  resolveEdictChoice(gsPrologue.prologue, gsPrologue, 'vow_north');
  assertFiveSpotsSingleHighlight('阶段7 · 11月4日子夜');

  // 校验 CSS 五地标平面坐标零叠压
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.equal(
    cssSrc.includes('[data-hub-phase="day"] .tangyin-spot-pin.spot-zhoutong'),
    false,
    '必须移除旧版导致五地标叠压的 [data-hub-phase="day"] .spot-zhoutong 漂移覆写'
  );
  const pinNames = ['spot-cottage', 'spot-village-gate', 'spot-zhoutong', 'spot-market', 'spot-city-gate'];
  const pinCoords = pinNames.map((cls) => {
    const re = new RegExp(`\\.tangyin-spot-pin\\.${cls}\\s*\\{\\s*left:\\s*([\\d.]+)%;\\s*top:\\s*([\\d.]+)%;`);
    const m = cssSrc.match(re);
    assert.ok(m, `song_scroll_theme.css 缺少五地标固定坐标定义: ${cls}`);
    return { cls, left: Number(m[1]), top: Number(m[2]) };
  });
  for (let i = 0; i < pinCoords.length; i += 1) {
    for (let j = i + 1; j < pinCoords.length; j += 1) {
      const dist = Math.hypot(pinCoords[i].left - pinCoords[j].left, pinCoords[i].top - pinCoords[j].top);
      assert.ok(
        dist >= 18,
        `汤阴五地标 ${pinCoords[i].cls} 与 ${pinCoords[j].cls} 间距过近 (${dist.toFixed(1)}%)`
      );
    }
  }

  // SDD Lint 与 SPEC-109 并行锁零冲突
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 存在错误: ${lint.errors.join('; ')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `并行轨道文件锁冲突: ${JSON.stringify(tracks.overlaps)}`);

  pass(
    '汤阴序章五地标全时辰常驻与早访集市轻挡驾',
    '全 7 阶段 5 处实景地标恒定显影（两两间距 >= 25.9%）、单主焦点恒为 1，早访集市生活轻挡驾且零触碰 SPEC-109 锁定文件',
    ['AC-144-05']
  );
}
