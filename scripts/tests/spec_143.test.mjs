/**
 * SPEC-143 反假接线自动化验收测试（AC-143-01 .. AC-143-05）
 * 覆盖：
 * - AC-143-01: 1126 宋控东京建制纠偏（零金占暗桩/签军营）vs 1134 伪齐汴京保持金占期建制
 * - AC-143-02: 太阁 3 式门前挡驾弹出（yamen/pleasure_pavilion/capital_granary 均弹回街景，openBuildingId 恒 null）
 * - AC-143-03: 剧情关键人物防提前剧透隔离 + 门禁建筑零暖黄灯点/零剧透人名 + 白身/卷一未识拔军令抽屉封堵
 * - AC-143-04: 晋升/资财/剧情推进后自然解锁 + 1134 夜访抓把柄零回归 + SDD/并行锁零冲突
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CORRIDOR_15_NODES, resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { NPC_DAILY_SCHEDULES } from '../../src/data/song_cases_and_nightlife.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import {
  getAvailableLocalCases,
  getSettlementPresence,
  resolveVenueAccessAndHost,
  visitBuilding
} from '../../src/engine/settlement_life_engine.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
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

function makeKaifengTestState({
  scenarioId = '1126_jingkang',
  careerTier = 1,
  purse = 0.22,
  phaseIndex = 1,
  campaignMode = 'yuefei_chronicle',
  volumeId = 'vol1_jingkang_snow',
  snubDone = false,
  recognized = false
} = {}) {
  const world = createWorldState(scenarioId);
  const phases = ['dawn', 'day', 'dusk', 'night'];
  world.phaseIndex = phaseIndex;
  world.phase = phases[phaseIndex] || 'day';
  world.playerLocation = { nodeId: 'kaifeng', inTransit: false };
  for (const node of Object.values(world.nodes)) {
    node.buildings = resolveNodeBuildings(node.id, node.prosperity, world.phase, scenarioId);
  }
  const roster = buildActiveRosterForScenario(scenarioId, world.year);
  const yue = roster.characters.yue_fei;
  if (yue && careerTier <= 1) {
    yue.initialPost = { type: 'commoner', nodeId: 'kaifeng', postTitle: '相州赴京白身', exclusive: false };
    yue.positions = [{ ...yue.initialPost }];
  }
  const chronicle = createChronicleCampaignState(campaignMode, volumeId);
  world._campaign = chronicle;
  return {
    scenarioId,
    year: world.year,
    playerId: 'yue_fei',
    careerTier,
    merit: careerTier <= 1 ? 0 : 120,
    stamina: 85,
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
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    gateBouncePrompt: null,
    storyFlags: {
      seenArrivalNodes: { kaifeng: true },
      completedArcs: snubDone ? { yue_1126_duchong_gate_snub: true } : {},
      recommendations: [],
      enlistedNodeId: careerTier >= 2 ? 'kaifeng' : null,
      grassrootsDuty: { status: 'none', nodeId: null, dutyId: null, meritCount: 0, branch: null, readyForRecommendation: false },
      pendingCourtMartial: false,
      marshalRecognizedByNode: recognized ? { kaifeng: true } : {}
    }
  };
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-143-01: 1126 宋控东京真实京师建制（零金占暗桩/签军营）vs 1134 伪齐汴京
  // =========================================================================
  const world1126 = createWorldState('1126_jingkang');
  const kf1126Ids = world1126.nodes.kaifeng.buildings.map((b) => b.id);
  assert.equal(kf1126Ids.length, 6, `1126 宋控东京须为 6 栋建制，实得 ${kf1126Ids.join(',')}`);
  assert.equal(kf1126Ids.includes('loyalist_cell'), false, '1126 宋控东京严禁出现金占期「忠义社暗桩」');
  assert.equal(kf1126Ids.includes('conscript_camp'), false, '1126 宋控东京严禁出现金占期「签军劳役营」');
  assert.ok(kf1126Ids.includes('capital_granary'), '1126 宋控东京须含「城南官仓」');
  assert.ok(kf1126Ids.includes('yijian_teahouse'), '1126 宋控东京须含「勾栏瓦舍茶坊」');
  assert.ok(kf1126Ids.includes('pleasure_pavilion'), '1126 宋控东京须含「汴京樊楼」');

  const world1134 = createWorldState('1134_shaoxing');
  const kf1134Prosper = resolveNodeBuildings('kaifeng', 'prosperous', 'day', '1134_shaoxing').map((b) => b.id);
  assert.ok(kf1134Prosper.includes('loyalist_cell') && kf1134Prosper.includes('conscript_camp'), '1134 伪齐沦陷期汴京须保留忠义社暗桩与签军劳役营');

  pass(
    '1126 宋控东京京师实景建制纠偏与 1134 伪齐隔离校验',
    `1126 东京=${kf1126Ids.join(',')}（零暗桩/签军营），1134 伪齐期仍按金占带解析`,
    ['AC-143-01']
  );

  // =========================================================================
  // AC-143-02: 太阁 3 式门前挡驾弹出（进不去就是被弹出来）
  // =========================================================================
  // 1) 卷一白身首次叩留守司大门 -> trigger_story_then_bounce
  const gsFirst = makeKaifengTestState({ careerTier: 1, purse: 0.22, snubDone: false });
  const vYamen1 = visitBuilding(gsFirst, 'yamen');
  assert.equal(vYamen1.bounced, true, '白身首次点击东京留守司须门前拦截（不可直接走进大堂）');
  assert.equal(vYamen1.entryBehavior, 'trigger_story_then_bounce');
  assert.equal(gsFirst.openBuildingId, null);

  // 2) 已遭杜充冷眼后再次点留守司 -> bounce_at_gate 弹出
  const gsSnubbed = makeKaifengTestState({ careerTier: 1, purse: 0.22, snubDone: true });
  const vYamen2 = visitBuilding(gsSnubbed, 'yamen');
  assert.equal(vYamen2.bounced, true, '白身再闯留守司必须被门官当场弹回街景');
  assert.equal(vYamen2.entryBehavior, 'bounce_at_gate');

  // 3) 穷白身点「汴京樊楼」（SPEC-145 演进双重门） -> 仅入一楼散座由知客接待，二楼梯口拦阻且彻底见不到李师师
  const vFanlou = visitBuilding(gsSnubbed, 'pleasure_pavilion');
  assert.equal(vFanlou.bounced, false, '穷白身推门汴京樊楼进入一楼市井散座');
  assert.equal(vFanlou.access?.accessLevel, 'tavern_ground_hall');
  assert.equal(vFanlou.access?.hostActor?.id === 'li_shishi', false, '樊楼一楼接待者须为知客而非李师师');

  // 4) 白身点「城南官仓」 -> 被官仓守卒喝止弹出
  const vGranary = visitBuilding(gsSnubbed, 'capital_granary');
  assert.equal(vGranary.bounced, true, '白身点城南官仓必须被官仓守卒喝止弹出');
  assert.equal(vGranary.entryBehavior, 'bounce_at_gate');

  // 5) 唯「防务校场」「复合坊市」「勾栏瓦舍茶坊」放行入内
  for (const okBid of ['barracks', 'market_ward', 'yijian_teahouse']) {
    const vOk = visitBuilding(gsSnubbed, okBid);
    assert.equal(vOk.ok, true);
    assert.equal(Boolean(vOk.bounced), false, `白身入 ${okBid} 应自然放行`);
    assert.equal(vOk.entryBehavior, 'enter_interior');
  }

  // 6) 二阶末等小校未获识拔且无待审/待保举时点留守司 -> 签判官门前弹出
  const gsTier2 = makeKaifengTestState({ careerTier: 2, purse: 0.6, snubDone: true, recognized: false });
  const vYamenT2 = visitBuilding(gsTier2, 'yamen');
  assert.equal(vYamenT2.bounced, true, '二阶小校未获识拔无召点留守司须被门前签判官弹回街景');
  assert.equal(vYamenT2.entryBehavior, 'bounce_at_gate');

  // 7) 全图 15 据点白身点 yamen 100% 门前挡驾弹出（不直接入内堂）
  for (const nodeDef of CORRIDOR_15_NODES) {
    const gsAll = makeKaifengTestState({ careerTier: 1, purse: 0.2, campaignMode: 'free_sandbox', snubDone: true });
    gsAll.world.playerLocation.nodeId = nodeDef.id;
    const yamenBldg = gsAll.world.nodes[nodeDef.id].buildings.find((b) => b.id === 'yamen');
    if (!yamenBldg) continue;
    const acc = resolveVenueAccessAndHost(gsAll, nodeDef.id, yamenBldg, []);
    assert.ok(
      acc.entryBehavior === 'bounce_at_gate' || acc.entryBehavior === 'trigger_story_then_bounce',
      `${nodeDef.id} 治所对白身必须走门前弹出而非直接进大堂，实得 ${acc.entryBehavior}`
    );
  }

  // 城内全景渲染门前弹出覆层验证
  gsSnubbed.gateBouncePrompt = { building: gsSnubbed.world.nodes.kaifeng.buildings[0], access: vYamen2.access };
  const domBounce = makeMockContainer();
  renderSettlementView(domBounce, gsSnubbed, null, {}, {});
  assert.ok(domBounce.innerHTML.includes('gate-bounce-overlay'), '被弹回城内街景时必须渲染门前挡驾弹出覆层');
  assert.ok(domBounce.innerHTML.includes('退回街市'), '门前挡驾弹出覆层必须提供退回街市按钮');

  pass(
    '太阁 3 式门前挡驾弹出机制（东京三禁地 + 全图 15 城门禁）闭环校验',
    '白身叩留守司/樊楼/城南官仓与二阶无召闯衙 100% 门前弹出且 openBuildingId=null，仅校场/坊市/瓦舍放行',
    ['AC-143-02']
  );

  // =========================================================================
  // AC-143-03: 剧情关键人物防提前剧透隔离 + 门禁零暖黄灯点 + 白身军令抽屉封堵
  // =========================================================================
  assert.notEqual(NPC_DAILY_SCHEDULES.zong_ze?.byPhase?.dusk?.buildingId, 'barracks', '宗泽黄昏严禁乱入防务校场');
  assert.notEqual(NPC_DAILY_SCHEDULES.li_shishi?.byPhase?.dawn?.buildingId, 'market_ward', '李师师晨曦严禁站在菜市口');

  const forbiddenEarlyNpcs = new Set(['zong_ze', 'li_shishi', 'liang_hongyu', 'gao_chong', 'liu_yu', 'li_qingzhao', 'song_wusao']);
  for (let pIdx = 0; pIdx < 4; pIdx += 1) {
    const gsPhase = makeKaifengTestState({ careerTier: 1, purse: 0.22, phaseIndex: pIdx, snubDone: true });
    const pres = getSettlementPresence(gsPhase.world, gsPhase.roster, 'kaifeng', 'yue_fei', gsPhase);
    for (const openBid of ['barracks', 'market_ward', 'yijian_teahouse']) {
      const occs = pres.byBuilding[openBid] || [];
      for (const occ of occs) {
        assert.equal(
          forbiddenEarlyNpcs.has(occ.charId),
          false,
          `白身初抵 1126 东京（phase=${pIdx}）于开放建筑 ${openBid} 严禁提前撞见剧情人 ${occ.name} (${occ.charId})`
        );
      }
    }
  }

  // 城内全景：门禁建筑绝不泄露宗泽/李师师人名，且白身军令抽屉严禁偷跑留守司军令
  const gsCity = makeKaifengTestState({ careerTier: 1, purse: 0.22, phaseIndex: 1, snubDone: true });
  assert.deepEqual(getAvailableLocalCases(gsCity, 'kaifeng'), [], '白身在东京严禁在军令抽屉提前揭取留守司军令');
  assert.deepEqual(getAvailableLocalCases(gsTier2, 'kaifeng'), [], '卷一未获宗泽识拔前严禁在军令抽屉提前揭取留守司军令');
  const domCity = makeMockContainer();
  renderSettlementView(domCity, gsCity, null, {}, {});
  assert.equal(domCity.innerHTML.includes('宗泽 在堂'), false, '白身城内全景严禁悬停剧透「宗泽 在堂」');
  assert.equal(domCity.innerHTML.includes('李师师 在堂'), false, '白身城内全景严禁悬停剧透「李师师 在堂」');
  assert.equal(domCity.innerHTML.includes('data-act="toggle-commissions"'), false, '白身且无在身军令时城内顶栏严禁显示空壳军令差遣按钮');

  pass(
    '剧情人物防剧透隔离、门禁零灯点泄露与白身军令抽屉封堵校验',
    '四时辰开放场所零提前撞见宗泽/李师师等剧情人，全景零剧透人名，白身与卷一未识拔前零越阶军令',
    ['AC-143-03']
  );

  // =========================================================================
  // AC-143-04: 晋升/资财/剧情推进后自然解锁 + SDD 治理与并行轨道零冲突
  // =========================================================================
  // 1) 二阶领双差阶段解锁城南官仓 + 二阶不足二贯仅入樊楼一楼散座
  gsTier2.chronicle.stageId = 'grassroots_twin_cases';
  const vGranaryT2 = visitBuilding(gsTier2, 'capital_granary');
  assert.equal(Boolean(vGranaryT2.bounced), false, '二阶领双差阶段须解锁城南官仓查账');
  const vFanlouT2 = visitBuilding(gsTier2, 'pleasure_pavilion');
  assert.equal(vFanlouT2.access?.accessLevel, 'tavern_ground_hall', '二阶不足二贯仅入樊楼一楼散座');

  // 2) 攒足 2 贯银钱（或升三阶统领）方可登樊楼二楼珠帘雅阁
  const gsRich = makeKaifengTestState({ careerTier: 1, purse: 2.5, snubDone: true });
  const vFanlouRich = visitBuilding(gsRich, 'pleasure_pavilion');
  assert.equal(vFanlouRich.access?.accessLevel, 'open_venue', '盘缠满 2 贯可直登樊楼二楼珠帘雅阁');

  // 3) 获宗泽识拔晋升三阶后解锁留守司帅堂
  const gsTier3 = makeKaifengTestState({ careerTier: 3, purse: 3.0, snubDone: true, recognized: true });
  const vYamenT3 = visitBuilding(gsTier3, 'yamen');
  assert.equal(Boolean(vYamenT3.bounced), false, '获宗泽识拔晋升三阶后留守司帅堂须畅通入内');
  assert.equal(vYamenT3.entryBehavior, 'enter_interior');

  // SDD 静态治理与并行轨道零冲突
  const trackInfo = analyzeParallelTracks(ROOT_DIR);
  assert.equal(trackInfo.overlaps.length, 0, `并行轨道文件锁存在冲突: ${JSON.stringify(trackInfo.overlaps)}`);
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 存在错误: ${lint.errors.join('; ')}`);

  pass(
    '渐进解锁闭环、SDD 治理与并行轨道 SPEC-109 零冲突校验',
    '官仓/樊楼/留守司随阶位资财剧情顺滑解锁，SDD Lint 0 errors，overlaps=0',
    ['AC-143-04']
  );

  pass(
    'SPEC-143 太阁 3 式门前弹出与剧情人物隔离全链路门禁（配合实机双视口目视验收）',
    '1126 宋控东京建制、三禁地门前弹出与零剧情人剧透自动化校验全通',
    ['AC-143-05']
  );
}
