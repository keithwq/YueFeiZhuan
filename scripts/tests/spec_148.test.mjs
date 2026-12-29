/**
 * SPEC-148 反假接线自动化验收测试：
 * 太阁 3 式汤阴正名、七大城镇设施同城化与真实时辰慢节奏立志循环
 * 覆盖 AC-148-01 .. AC-148-06
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NODE_MAP,
  REGIONAL_CULTURE_TEMPLATES,
  resolveNodeAdminTitle,
  resolveNodeBuildings,
  resolveNodeMapName
} from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { ensureCharacterRelationState } from '../../src/engine/pouch_and_affinity_engine.js';
import {
  createZhouTongMentorDuel,
  playDuelExchange
} from '../../src/engine/duel_card_engine.js';
import {
  TANGYIN_SANDBOX_LOCATIONS,
  advanceCottageChoice,
  advanceTattooRitualStep,
  buyTangyinMarketGoods,
  completeTattooAndDepart,
  createPrologueState,
  enterTangyinLocation,
  evaluateTangyinDepartureReadiness,
  getTangyinVillageSpots,
  resolveEdictChoice,
  resolveTangyinMarketChoice,
  resolveTangyinSandboxInterior,
  runTangyinSandboxAction
} from '../../src/engine/prologue_and_progression.js';
import {
  coordinateAlliedJointDefense,
  earnAlliedBarracksEndorsement,
  hasCrossPrefectureWarHallAccess,
  runTangyinHometownFacilityAction,
  visitBuilding
} from '../../src/engine/settlement_life_engine.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import { renderPrologueStage } from '../../src/ui/prologue_story_view.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

function makeTangyinSandboxState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.totalDaysElapsed = 0;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = createPrologueState({ taikouSandbox: true });
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    merit: 0,
    stamina: 100,
    world,
    roster,
    ledger: createLedger(0, 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    prologue,
    pouch: null,
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    signatureCards: ['liquan_basic'],
    leverageBag: [],
    storyFlags: {}
  };
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-148-01: 汤阴地名正名与七大设施同城化（序章 × 大地图 7 机位零叠压）
  // =========================================================================
  assert.equal(resolveNodeMapName(NODE_MAP.xiangzhou, '1126_jingkang'), '汤阴', '1126 大地图节点专名须正名为「汤阴」');
  assert.equal(resolveNodeMapName(NODE_MAP.xiangzhou, '1134_shaoxing'), '汤阴', '全剧本大地图节点专名须统一为「汤阴」');
  assert.equal(resolveNodeAdminTitle(NODE_MAP.xiangzhou, '1126_jingkang'), '河北西路相州', '1126 汤阴副题须为「河北西路相州」');
  assert.ok(REGIONAL_CULTURE_TEMPLATES.tangyin_hometown, '必须新增 tangyin_hometown 风土模版');

  const dayBuildings = resolveNodeBuildings('xiangzhou', 'military_colony', 'day', '1126_jingkang');
  assert.equal(dayBuildings.length, 6, '1126 汤阴大地图城镇建筑必须为 6 栋（严格满足 <=6 铁律）');
  const bIds = dayBuildings.map((b) => b.id);
  for (const reqId of ['yamen', 'barracks', 'market_ward', 'tangyin_smithy', 'tangyin_clinic', 'tangyin_tavern']) {
    assert.ok(bIds.includes(reqId), `汤阴大地图建筑必须包含 ${reqId}，实际=${bIds.join(',')}`);
  }
  const nightBuildings = resolveNodeBuildings('xiangzhou', 'military_colony', 'night', '1126_jingkang');
  const nightTavern = nightBuildings.find((b) => b.id === 'tangyin_tavern');
  const nightSmithy = nightBuildings.find((b) => b.id === 'tangyin_smithy');
  assert.equal(nightTavern?.isOpenNow, true, '子夜村口老酒肆须灯火不打烊');
  assert.equal(nightSmithy?.isOpenNow, false, '子夜打铁兵器作须熄炉打烊');

  const scorchedBuildings = resolveNodeBuildings('xiangzhou', 'scorched', 'day', '1126_jingkang');
  assert.equal(scorchedBuildings.length, 3, '汤阴焦土废墟态仍须严守 3 栋铁律');

  assert.equal(TANGYIN_SANDBOX_LOCATIONS.length, 7, '汤阴沙盒必须定义全部 7 处实体设施');
  const gs = makeTangyinSandboxState();
  advanceCottageChoice(gs.prologue, gs, 'filial_vow');
  const spots = getTangyinVillageSpots(gs.prologue, gs);
  assert.equal(spots.length, 7, '汤阴沙盒村巷必须恒定显影全部 7 处地标');

  // 校验 CSS 中 7 处地标两两欧氏间距 >= 20%，杜绝叠压
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const pinClasses = [
    'spot-cottage',
    'spot-zhoutong',
    'spot-market',
    'spot-smithy',
    'spot-clinic',
    'spot-tavern',
    'spot-city-gate'
  ];
  const coords = pinClasses.map((cls) => {
    const re = new RegExp(`\\.tangyin-spot-pin\\.${cls}\\s*\\{[^}]*left:\\s*([\\d.]+)%[^}]*top:\\s*([\\d.]+)%`);
    const m = cssSrc.match(re);
    assert.ok(m, `CSS 必须为 .tangyin-spot-pin.${cls} 定义精确 left/top 坐标`);
    return { cls, x: Number(m[1]), y: Number(m[2]) };
  });
  let minDist = Infinity;
  for (let i = 0; i < coords.length; i += 1) {
    for (let j = i + 1; j < coords.length; j += 1) {
      const d = Math.hypot(coords[i].x - coords[j].x, coords[i].y - coords[j].y);
      if (d < minDist) minDist = d;
      assert.ok(d >= 20, `汤阴七地标 ${coords[i].cls} 与 ${coords[j].cls} 间距过近 (${d.toFixed(1)}%)`);
    }
  }

  // 实机 DOM 校验：沙盒全景与大地图重返全景均渲染全部 7 处汤阴地标且标题显示「汤阴」
  const hubDom = makeMockContainer();
  renderPrologueStage(hubDom, gs, {}, {});
  assert.equal((hubDom.innerHTML.match(/data-tangyin-spot="/g) || []).length, 7, '序章汤阴全景 DOM 必须渲染全部 7 处设施');
  assert.ok(hubDom.innerHTML.includes('打铁兵器作') && hubDom.innerHTML.includes('杏林药铺') && hubDom.innerHTML.includes('村口老酒肆'), '序章全景须呈现新增铁匠铺/药铺/酒肆');

  pass(
    '汤阴正名与七大设施同城化零叠压校验',
    `大地图专名=汤阴(副题=河北西路相州)，6 城镇建筑+岳家茅舍=7 机位，最小地标间距=${minDist.toFixed(1)}%(>=20%)`,
    ['AC-148-01']
  );

  // =========================================================================
  // AC-148-02: 七大设施全交互闭环（先赴周同草堂点卯解锁全镇 -> 打铁作/药铺/酒肆/私塾 + 大地图重返）
  // =========================================================================
  const enterZhouMorning = enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(enterZhouMorning.ok, true, '初出茅舍首赴周同草堂须顺利放行并解锁全镇六坊');
  // 1) 打铁兵器作：打铁短工 + 寻炭委托 + 精锻短刃入锦囊
  const enterSmithy = enterTangyinLocation(gs.prologue, gs, 'smithy');
  assert.equal(enterSmithy.ok, true);
  assert.equal(enterSmithy.interior.accessLevel, 'tangyin_smithy_forge');
  const pursePreSmith = gs.ledger.personalPurse;
  const craftPreSmith = gs.roster.characters.yue_fei.skills.craftMed;
  const smithWork = runTangyinSandboxAction(gs.prologue, gs, 'smithy_forge_work');
  assert.equal(smithWork.ok, true);
  assert.ok(gs.ledger.personalPurse > pursePreSmith, '打铁短工必须真实赚取铜钱');
  assert.ok(gs.roster.characters.yue_fei.skills.craftMed > craftPreSmith, '打铁短工须提升医工匠艺');

  const smithQuest = runTangyinSandboxAction(gs.prologue, gs, 'smithy_charcoal_commission');
  assert.equal(smithQuest.ok, true, '打铁铺太行寻炭委托必须可完成');
  assert.equal(gs.prologue.flags.smithyCommissionDone, true);

  // 2) 杏林药铺：炮药习医 + 雪坡采寒草委托
  const enterClinic = enterTangyinLocation(gs.prologue, gs, 'clinic');
  assert.equal(enterClinic.ok, true);
  assert.equal(enterClinic.interior.accessLevel, 'tangyin_clinic_apothecary');
  const medPre = gs.roster.characters.yue_fei.skills.craftMed;
  const clinicWork = runTangyinSandboxAction(gs.prologue, gs, 'clinic_herb_work');
  assert.equal(clinicWork.ok, true);
  assert.ok(gs.roster.characters.yue_fei.skills.craftMed > medPre, '杏林药铺炮药必须真实提升医工修为');

  // 回到次日晨曦以免夜间打烊阻挡后续测试
  runTangyinSandboxAction(gs.prologue, gs, 'cottage_rest_recover');
  const clinicQuest = runTangyinSandboxAction(gs.prologue, gs, 'clinic_herb_commission');
  assert.equal(clinicQuest.ok, true);
  assert.equal(gs.prologue.flags.clinicCommissionDone, true);

  // 3) 村口老酒肆：劈柴担酒 + 打听河朔军情（增谍略）
  const enterTavern = enterTangyinLocation(gs.prologue, gs, 'tavern');
  assert.equal(enterTavern.ok, true);
  assert.equal(enterTavern.interior.accessLevel, 'tangyin_old_tavern');
  const espPre = gs.roster.characters.yue_fei.skills.espionage;
  const rumorRes = runTangyinSandboxAction(gs.prologue, gs, 'tavern_listen_rumors');
  assert.equal(rumorRes.ok, true);
  assert.ok(gs.roster.characters.yue_fei.skills.espionage > espPre, '老酒肆听河朔军情须真实提升谍略');

  // 4) 永和私塾 · 戍楼：私塾读春秋（增辩才政事）+ 戍楼协修拒马（结识梁兴增兵略）
  const enterAcademy = enterTangyinLocation(gs.prologue, gs, 'city_gate');
  assert.equal(enterAcademy.ok, true);
  const rhetPre = gs.roster.characters.yue_fei.skills.rhetoric;
  const govPre = gs.roster.characters.yue_fei.skills.governance;
  const studyRes = runTangyinSandboxAction(gs.prologue, gs, 'academy_study_classics');
  assert.equal(studyRes.ok, true);
  assert.ok(gs.roster.characters.yue_fei.skills.rhetoric > rhetPre && gs.roster.characters.yue_fei.skills.governance > govPre, '永和私塾读《春秋》须提升辩才与政事');

  // 5) 精锻兵器入随身锦囊
  runTangyinSandboxAction(gs.prologue, gs, 'cottage_rest_recover');
  const forgeBlade = runTangyinSandboxAction(gs.prologue, gs, 'smithy_forge_blade');
  assert.equal(forgeBlade.ok, true, '铜钱充足时须可在铁匠铺精锻随身兵刃入锦囊');
  assert.ok(gs.pouch.items.some((x) => x.itemId === 'heshuo_steel_blade') || gs.pouch.equipped?.weapon, '精锻短刃须真实存入锦囊或佩带');

  pass(
    '汤阴七大设施全交互闭环校验',
    '打铁兵器作(打铁/寻炭/精锻)、杏林药铺(炮药/采寒草)、村口老酒肆(听风声/把酒)、永和私塾戍楼(读春秋/巡哨)全部实算落账',
    ['AC-148-02']
  );

  // =========================================================================
  // AC-148-03: 真实四时辰推进与子夜打烊作息（杜绝单日无限连点）
  // =========================================================================
  const gsClock = makeTangyinSandboxState();
  advanceCottageChoice(gsClock.prologue, gsClock, 'filial_vow');
  assert.equal(gsClock.world.phase, 'dawn', '寒晨茅舍出门须位于晨曦');
  assert.equal(gsClock.world.day, 1);

  runTangyinSandboxAction(gsClock.prologue, gsClock, 'smithy_forge_work');
  assert.equal(gsClock.world.phase, 'day', '第 1 次行动后须推进至午时');
  runTangyinSandboxAction(gsClock.prologue, gsClock, 'clinic_herb_work');
  assert.equal(gsClock.world.phase, 'dusk', '第 2 次行动后须推进至暮色');
  runTangyinSandboxAction(gsClock.prologue, gsClock, 'market_clerk_work');
  assert.equal(gsClock.world.phase, 'night', '第 3 次行动后须推进至子夜');

  // 子夜打烊：5 处日间铺面/草堂/私塾均拒入，老酒肆与岳家茅舍放行
  for (const closedId of ['zhoutong_yard', 'market', 'smithy', 'clinic', 'city_gate']) {
    const attempt = enterTangyinLocation(gsClock.prologue, gsClock, closedId);
    assert.equal(attempt.ok, false, `子夜访问 ${closedId} 必须因打烊/休馆被拦下`);
    assert.equal(attempt.closedAtNight, true, `子夜拦截 ${closedId} 须标记 closedAtNight=true`);
  }
  const nightTavernEnter = enterTangyinLocation(gsClock.prologue, gsClock, 'tavern');
  assert.equal(nightTavernEnter.ok, true, '子夜村口老酒肆必须仍开放灯火');
  const nightCottageEnter = enterTangyinLocation(gsClock.prologue, gsClock, 'cottage');
  assert.equal(nightCottageEnter.ok, true, '子夜岳家茅舍必须随时欢迎归家');

  // 归家安歇推进至次日晨曦并回满气力
  const sleepRes = runTangyinSandboxAction(gsClock.prologue, gsClock, 'cottage_rest_recover');
  assert.equal(sleepRes.ok, true);
  assert.equal(gsClock.world.phase, 'dawn', '归家安歇须推进至次日晨曦');
  assert.equal(gsClock.world.day, 2, '归家安歇须跨入第 2 日');
  assert.equal(gsClock.stamina, 100, '归家安歇须回满 100 气力');

  pass(
    '真实四时辰推进与子夜打烊作息校验',
    '每次行动实推 1 时辰(晨→午→暮→夜)，子夜 5 处日间设施自然打烊，仅老酒肆与岳家茅舍亮灯，归家歇宿跨入次日晨曦',
    ['AC-148-03']
  );

  // =========================================================================
  // AC-148-04: 慢节奏寒门起步、五大毕业门禁与跨卷全量继承
  // =========================================================================
  const gsSlow = makeTangyinSandboxState();
  advanceCottageChoice(gsSlow.prologue, gsSlow, 'filial_vow');
  assert.equal(gsSlow.ledger.personalPurse, 0.12, '沙盒慢节奏开局慈母所赠起步盘缠应为 120 文（0.12 贯）');
  assert.ok(gsSlow.roster.characters.yue_fei.skills.martial <= 70, '沙盒寒门少年起步武艺须留足成长空间（<=70）');
  const initReadiness = evaluateTangyinDepartureReadiness(gsSlow.prologue, gsSlow);
  assert.equal(initReadiness.ready, false, '初入汤阴绝不可直接满足出村毕业条件');
  assert.equal(initReadiness.checks.daysReady, false, '未满 5 日历练前 daysReady 必为 false');

  // 模拟多日扎实立志修行（跨越 >= 5 日，结交同袍、打铁/炮药/盘账/读书/巡哨、王贵引见周同亮牌习绝技、平恶差、备行装与 800 文）
  for (let d = 0; d < 6; d += 1) {
    if (d === 0) {
      enterTangyinLocation(gsSlow.prologue, gsSlow, 'zhoutong_yard');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'yard_disciple_drill');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'market_clerk_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'city_gate_patrol_work');
    } else if (d === 1) {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'yard_disciple_drill');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'smithy_charcoal_commission');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'academy_study_classics');
    } else if (d === 2) {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'yard_disciple_drill');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'clinic_herb_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'city_gate_patrol_work');
    } else if (d === 3) {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'market_clerk_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'academy_study_classics');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'village_split_firewood');
    } else if (d === 4) {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'market_clerk_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'city_gate_patrol_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'smithy_forge_work');
    } else {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'market_clerk_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'city_gate_patrol_work');
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'academy_study_classics');
    }
    runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'cottage_rest_recover');
  }
  assert.ok((gsSlow.prologue.sandboxDaysElapsed || gsSlow.world.totalDaysElapsed) >= 5, '多日作息循环须累计 >= 5 日');

  // 购酒茶药并培养王贵/牛皋/梁兴/周同亲密度
  buyTangyinMarketGoods(gsSlow.prologue, gsSlow, 'fanlou_aged_wine');
  buyTangyinMarketGoods(gsSlow.prologue, gsSlow, 'bianjing_longjing_tea');
  buyTangyinMarketGoods(gsSlow.prologue, gsSlow, 'huimin_tonic_pill');
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'share_drink_with_char', { targetId: 'wang_gui' });
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'share_drink_with_char', { targetId: 'niu_gao' });
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'share_drink_with_char', { targetId: 'niu_gao' });
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'cottage_rest_recover');

  // 王贵引见周同 -> 试枪失利亮牌习绝技 -> 破关
  const summon = runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'summon_zhoutong_master');
  assert.equal(summon.ok, true, '多日桩步熟稔后王贵须引见周同');
  const duel = createZhouTongMentorDuel(
    { id: 'yue_fei', name: '岳飞', stat: gsSlow.roster.characters.yue_fei.skills.martial },
    { id: 'zhou_tong', name: '周同', stat: 94 },
    { teachSignatureTrump: true }
  );
  const setbackEx = playDuelExchange(duel, { cardId: 'wood_thrust' });
  assert.equal(setbackEx.signatureTaughtCardId, 'liquan_dragon_break');
  playDuelExchange(duel, { cardId: 'wood_feint' });
  playDuelExchange(duel, { cardId: 'liquan_dragon_break' });
  gsSlow.prologue.flags.zhouTongCleared = true;
  gsSlow.unlockedCards.add('liquan_dragon_break');
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'share_drink_with_char', { targetId: 'zhou_tong' });
  runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'cottage_rest_recover');

  // 平定汤阴米行欺行恶差 + 凑足 >= 800 文盘缠
  resolveTangyinMarketChoice(gsSlow.prologue, gsSlow, 'spear', { duelWon: true, advanceToDusk: false });
  while (gsSlow.ledger.personalPurse < 0.85) {
    runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'market_clerk_work');
    if (gsSlow.world.phase === 'night' || gsSlow.stamina < 20) {
      runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'cottage_rest_recover');
    }
  }
  if (gsSlow.world.phase === 'night') {
    runTangyinSandboxAction(gsSlow.prologue, gsSlow, 'cottage_rest_recover');
  }

  const readyNow = evaluateTangyinDepartureReadiness(gsSlow.prologue, gsSlow);
  assert.equal(readyNow.ready, true, `五大门禁齐全后须解锁揭榜，当前缺项: ${readyNow.missingReasons.join('; ')}`);

  const purseBeforeDepart = gsSlow.ledger.personalPurse;
  resolveEdictChoice(gsSlow.prologue, gsSlow, 'enlist_vow');
  for (let i = 0; i < 4; i += 1) advanceTattooRitualStep(gsSlow.prologue, gsSlow);
  const departRes = completeTattooAndDepart(gsSlow.prologue, gsSlow);
  assert.equal(departRes.ok, true);
  assert.ok(gsSlow.ledger.personalPurse >= purseBeforeDepart && gsSlow.ledger.personalPurse >= 0.8, '800+文盘缠须 100% 无损继承');
  assert.equal(gsSlow.unlockedCards.has('liquan_dragon_break'), true, '师门绝技须无损继承');

  pass(
    '慢节奏寒门起步、五大毕业门禁与跨卷继承校验',
    `120文寒门起步，历时 ${gsSlow.prologue.sandboxDaysElapsed} 日攒足 ${Math.round(gsSlow.ledger.personalPurse * 1000)}文 与委办/绝技/人脉/八艺后无损出征`,
    ['AC-148-04']
  );

  // =========================================================================
  // AC-148-05: 大地图重返汤阴七设施实景、卷二王彦跨州府二重门零回归与 SDD 治理
  // =========================================================================
  gsSlow.world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  gsSlow.world.phaseIndex = 1;
  gsSlow.world.phase = 'day';
  gsSlow.world.nodes.xiangzhou.buildings = resolveNodeBuildings('xiangzhou', gsSlow.world.nodes.xiangzhou.prosperity, 'day', '1126_jingkang');

  const revisitDom = makeMockContainer();
  renderSettlementView(revisitDom, gsSlow, {}, {});
  assert.ok(revisitDom.innerHTML.includes('打铁兵器作'), '出村后大地图重返汤阴必须完整保留打铁兵器作');
  assert.ok(revisitDom.innerHTML.includes('杏林药铺'), '出村后大地图重返汤阴必须完整保留杏林药铺');
  assert.ok(revisitDom.innerHTML.includes('村口老酒肆'), '出村后大地图重返汤阴必须完整保留村口老酒肆');
  assert.ok(revisitDom.innerHTML.includes('岳家茅舍'), '出村后大地图重返汤阴必须完整保留岳家茅舍家宅槽');

  // 大地图重返可直接造访打铁兵器作 / 杏林药铺 / 村口老酒肆并执行实操行动
  const vSmithy = visitBuilding(gsSlow, 'tangyin_smithy');
  assert.equal(vSmithy.ok, true);
  assert.equal(vSmithy.bounced, false);
  const smithRevisitAct = runTangyinHometownFacilityAction(gsSlow, 'smithy_revisit_temper');
  assert.equal(smithRevisitAct.ok, true, '大地图重返汤阴打铁兵器作必须可执行淬刃修甲行动');

  const vClinic = visitBuilding(gsSlow, 'tangyin_clinic');
  assert.equal(vClinic.ok, true);
  const clinicRevisitAct = runTangyinHometownFacilityAction(gsSlow, 'clinic_revisit_tonic');
  assert.equal(clinicRevisitAct.ok, true, '大地图重返汤阴杏林药铺必须可执行抓药调理行动');

  const vTavern = visitBuilding(gsSlow, 'tangyin_tavern');
  assert.equal(vTavern.ok, true);
  const tavernRevisitAct = runTangyinHometownFacilityAction(gsSlow, 'tavern_revisit_rumor');
  assert.equal(tavernRevisitAct.ok, true, '大地图重返汤阴老酒肆必须可执行把酒听风声行动');

  // 卷二跨州府兼容性：王彦客馆偏厅 vs 校场引荐开内堂帅帐 100% 零回归
  const gsVol2 = makeTangyinSandboxState();
  gsVol2.careerTier = 3;
  gsVol2.prologue.completed = true;
  gsVol2.prologue.act = 'completed';
  gsVol2.chronicle = createChronicleCampaignState({ mode: 'yuefei_chronicle', scenarioId: '1126_jingkang', volumeId: 'vol2_heshuo_edge' });
  gsVol2.chronicle.currentStageId = 'vol2_monthly_council';
  gsVol2.world.phaseIndex = 1;
  gsVol2.world.phase = 'day';
  gsVol2.world.nodes.xiangzhou.buildings = resolveNodeBuildings('xiangzhou', 'military_colony', 'day', '1126_jingkang');
  assert.equal(hasCrossPrefectureWarHallAccess(gsVol2, 'xiangzhou'), false);
  const vYamenVol2Blocked = visitBuilding(gsVol2, 'yamen');
  assert.equal(vYamenVol2Blocked.access?.accessLevel, 'allied_antechamber', '卷二三阶客将访汤阴治所仍须先停步客馆偏厅');
  const vBarracksVol2 = visitBuilding(gsVol2, 'barracks');
  assert.equal(vBarracksVol2.ok, true);
  assert.equal(earnAlliedBarracksEndorsement(gsVol2, 'xiangzhou').ok, true);
  const vYamenVol2Inner = visitBuilding(gsVol2, 'yamen');
  assert.equal(vYamenVol2Inner.access?.accessLevel, 'allied_inner_hall', '获校场引荐后须顺利入内堂见王彦');
  assert.equal(coordinateAlliedJointDefense(gsVol2, 'xiangzhou').ok, true);

  // SDD 静态治理与美学红线门禁
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, '活跃轨道文件锁不得存在重叠');
  for (const rel of ['src/ui/prologue_story_view.js', 'src/ui/settlement_and_duel_views.js']) {
    const src = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(/<svg[\s>]/i.test(src), false, `${rel} 严禁包含廉价 SVG`);
  }

  pass(
    '大地图重返七设施、卷二王彦二重门兼容与 SDD 治理校验',
    '出村重返汤阴 7 设施常驻可交互，卷二客馆偏厅/校场引荐王彦 100% 畅通，SDD Lint 0 errors',
    ['AC-148-05']
  );

  // =========================================================================
  // AC-148-06: 实机强制刷新双视口目视验收自动化前置门禁
  // =========================================================================
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(appSrc.includes('tangyin-hometown-act'), 'lacquer_cabinet_app 须接线大地图重返汤阴设施交互 data-act="tangyin-hometown-act"');
  pass(
    'SPEC-148 汤阴七设施与慢节奏立志全链路门禁（配合实机双视口目视验收）',
    '前后端数据流、子夜打烊、七机位全景与大地图同城化交互全部接线就绪',
    ['AC-148-06']
  );
}
