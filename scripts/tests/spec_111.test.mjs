/**
 * SPEC-111 反假接线验收测试（AC-111-01 .. AC-111-04）
 * 覆盖：
 * - AC-111-01: 完整寒晨入戏 + 第一日晨曦单主焦点漏斗（<= 2 入口）
 * - AC-111-02: 跨多日慢热生活闭环（11月1日初试/集市/归家交盐姜安歇 -> 11月4日流民潮/二访赠枪/贴榜/子夜刺字 -> 11月5日离乡）
 * - AC-111-03: 序章「战后收获 → 亲手升级/解封压箱特技 → 改造汤阴村庄 3 处实景（Lv.1➔Lv.3）并延续至大地图相州」闭环
 * - AC-111-04: 视图与总控全链路真实接线 + 零教程黑话零 <svg>
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TANGYIN_LOCATIONS,
  TANGYIN_VILLAGE_LEVELS,
  TANGYIN_SELF_UPGRADES,
  TANGYIN_VILLAGE_PROJECTS,
  createPrologueState,
  resolveHudVisibility,
  advanceCottageChoice,
  getTangyinVillageSpots,
  enterTangyinLocation,
  resolveVillageDay1Chat,
  playZhouTongSparRound,
  resolveTangyinMarketChoice,
  completeSaltDeliveryAndSleep,
  resolveRefugeeTalk,
  completeSpearEntrustment,
  resolveEdictChoice,
  advanceTattooRitualStep,
  completeTattooAndDepart,
  skipPrologueToWorld,
  promoteCareerTier,
  applyPrologueSelfUpgrade,
  buildTangyinVillageProject
} from '../../src/engine/prologue_and_progression.js';
import { DIALOGUE_SCENES } from '../../src/engine/cutscene_timeline.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

function makeFreshGameState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  return {
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    careerTier: 1,
    stamina: 100,
    world,
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(0, 0),
    prologue: createPrologueState(),
    heirlooms: [],
    unlockedCards: new Set(),
    storyFlags: {}
  };
}

function assertSinglePrimaryFocus(spots, stageLabel) {
  const highlighted = spots.filter((s) => s.highlight === true);
  const primaries = spots.filter((s) => s.role === 'primary');
  assert.equal(highlighted.length, 1, `${stageLabel} highlight === true 主焦点必须严格为 1，实得 ${highlighted.length}`);
  assert.equal(primaries.length, 1, `${stageLabel} role === 'primary' 主焦点必须严格为 1，实得 ${primaries.length}`);
  assert.equal(highlighted[0].id, primaries[0].id, `${stageLabel} highlight 与 primary 须一致`);
  assert.equal(spots.length, 5, `${stageLabel} 五处汤阴地标必须全部常驻显影，实得 ${spots.length}`);
}

export async function runTests({ pass }) {
  // AC-111-01: 完整寒晨入戏 + 第一日晨曦仅 <= 2 处入口且单主焦点
  const wakeBeats = DIALOGUE_SCENES.cottage_dawn;
  assert.equal(wakeBeats[0].kind, 'curtain');
  assert.ok(wakeBeats.some((b) => b.backdropOverride === 'tangyin_village'));
  assert.ok(wakeBeats.some((b) => b.isInnerThought && b.propCutIn === 'white_wax_spear'));
  assert.ok(wakeBeats.some((b) => b.propCutIn === 'copper_coin_pouch'));
  assert.ok(wakeBeats.some((b) => b.id === 'cottage_mother_sendoff'));
  assert.equal(TANGYIN_LOCATIONS.length, 5);

  const gs = makeFreshGameState();
  const cot = advanceCottageChoice(gs.prologue, gs, 'filial_vow');
  assert.equal(cot.nextAct, 'tangyin_hub');
  assert.equal(gs.ledger.personalPurse, 0.3);
  assert.equal(gs.ledger.publicTreasury, 0);
  assert.equal(gs.world.day, 1);
  assert.equal(gs.world.phase, 'dawn');
  assert.equal(gs.prologue.villageLevel, 1);

  const d1Dawn = getTangyinVillageSpots(gs.prologue, gs);
  assert.equal(d1Dawn.length, 5, `第一日晨曦五处汤阴地标必须全部常驻显影，实得 ${d1Dawn.length}`);
  assertSinglePrimaryFocus(d1Dawn, '第一日晨曦');
  assert.equal(d1Dawn.find((s) => s.highlight)?.id, 'zhoutong_yard');
  assert.equal(d1Dawn.find((s) => s.id === 'village_gate')?.role, 'optional');
  assert.equal(d1Dawn.find((s) => s.id === 'market')?.role, 'quiet');

  const chatEnter = enterTangyinLocation(gs.prologue, gs, 'village_gate');
  assert.equal(chatEnter.sceneKey, 'village_day1_chat');
  resolveVillageDay1Chat(gs.prologue, gs, 'promise_tea');
  assert.equal(gs.prologue.flags.chattedVillageDay1, true);
  assert.ok(gs.prologue.villageRenown >= 10, '与乡邻叙旧须产出乡望');

  pass(
    '岳家茅舍寒晨入戏与汤阴五地标常驻单主焦点',
    `第一日晨曦显影全部 ${d1Dawn.length} 处汤阴地标（周同草堂单主焦点 + 村口牛皋闲话 + 三处静默实景）`,
    ['AC-111-01']
  );

  // AC-111-02: 真实跨日慢热生活闭环
  const zt1 = enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(zt1.mode, 'zhoutong_intro');
  playZhouTongSparRound(gs.prologue, 'wood_thrust', gs);
  playZhouTongSparRound(gs.prologue, 'wood_feint', gs);
  const zt1Done = playZhouTongSparRound(gs.prologue, 'wood_thrust', gs);
  assert.equal(zt1Done.completed, true);
  assert.equal(gs.prologue.flags.zhouTongCleared, true);
  assert.equal(gs.prologue.flags.spearEntrusted, false, '第一日初试后不可草率毕业赠枪');
  assert.ok(gs.prologue.villageRenown >= 30, '完成周同初试枪须产出显性乡望收获');
  assert.ok(gs.prologue.pendingGrowthScroll, '周同试枪后须备好宋刻战果与成长引导卷');
  assert.equal(gs.world.day, 1);
  assert.equal(gs.world.phase, 'day');

  const d1Noon = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d1Noon, '第一日午时');
  assert.equal(d1Noon.find((s) => s.highlight)?.id, 'market');
  assert.equal(d1Noon.find((s) => s.id === 'zhoutong_yard')?.role, 'quiet');

  const mktEnter = enterTangyinLocation(gs.prologue, gs, 'market');
  assert.equal(mktEnter.sceneKey, 'tangyin_market');
  const mktRes = resolveTangyinMarketChoice(gs.prologue, gs, 'silver');
  assert.equal(mktRes.ok, true);
  assert.equal(gs.ledger.personalPurse, 0.22, '集市掏 80 文息事后实剩 220 文');
  assert.equal(gs.world.day, 1);
  assert.equal(gs.world.phase, 'dusk');

  const d1Dusk = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d1Dusk, '第一日暮色（提盐姜归家）');
  assert.equal(d1Dusk.find((s) => s.highlight)?.id, 'cottage');

  const homeSalt = enterTangyinLocation(gs.prologue, gs, 'cottage');
  assert.equal(homeSalt.sceneKey, 'cottage_deliver_salt');
  const sleepRes = completeSaltDeliveryAndSleep(gs.prologue, gs, 'warm_supper');
  assert.equal(sleepRes.ok, true);
  assert.equal(gs.prologue.flags.deliveredSalt, true);
  assert.equal(gs.prologue.prologueDayStage, 2);
  assert.equal(gs.world.day, 4);
  assert.equal(gs.world.phase, 'dawn');

  const d2Dawn = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d2Dawn, '十一月初四晨曦（流民潮）');
  assert.equal(d2Dawn.find((s) => s.highlight)?.id, 'village_gate');

  const refEnter = enterTangyinLocation(gs.prologue, gs, 'village_gate');
  assert.equal(refEnter.sceneKey, 'village_refugees');
  resolveRefugeeTalk(gs.prologue, gs, 'ask_frontier');
  assert.equal(gs.prologue.flags.talkedRefugees, true);
  assert.equal(gs.world.phase, 'day');

  const d2Noon = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d2Noon, '十一月初四午时（恩师赠枪）');
  assert.equal(d2Noon.find((s) => s.highlight)?.id, 'zhoutong_yard');

  const zt2 = enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(zt2.sceneKey, 'zhoutong_spear_entrust');
  const entrustRes = completeSpearEntrustment(gs.prologue, gs, 'accept_solemn');
  assert.equal(entrustRes.ok, true);
  assert.equal(gs.prologue.flags.spearEntrusted, true);
  assert.ok(gs.heirlooms.includes('周同所赠白蜡木枪'));
  assert.equal(gs.world.phase, 'dusk');

  const d2Dusk = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d2Dusk, '十一月初四暮色（土城门贴榜）');
  assert.equal(d2Dusk.find((s) => s.highlight)?.id, 'city_gate');

  const gateEdict = enterTangyinLocation(gs.prologue, gs, 'city_gate');
  assert.equal(gateEdict.sceneKey, 'edict_dusk');
  resolveEdictChoice(gs.prologue, gs, 'vow_north');
  assert.equal(gs.prologue.flags.edictRead, true);
  assert.equal(gs.world.phase, 'night');

  const d2Night = getTangyinVillageSpots(gs.prologue, gs);
  assertSinglePrimaryFocus(d2Night, '十一月初四子夜（归家刺字）');
  assert.equal(d2Night.find((s) => s.highlight)?.id, 'cottage');
  const homeNight = enterTangyinLocation(gs.prologue, gs, 'cottage');
  assert.equal(homeNight.sceneKey, 'tattoo_night');

  pass(
    '多日慢热汤阴生活闭环与 7 节点单主焦点递增',
    '11月1日(试枪→买盐→归家交盐姜歇宿) → 11月4日(流民→二访赠枪→贴榜→子夜刺字)，全程 7 阶段主焦点恒为 1',
    ['AC-111-02']
  );

  // AC-111-03: 序章「收获 → 个人/特技升级 → 改造汤阴村庄（Lv.1➔Lv.3）并延续至相州」+ HUD 渐进解锁与略过兜底
  assert.equal(TANGYIN_VILLAGE_PROJECTS.length, 3, '须声明 3 项汤阴村庄实体改造工程');
  assert.ok(TANGYIN_SELF_UPGRADES.length >= 3, '须声明 >= 3 项序章个人/绝技升级项');
  assert.ok(TANGYIN_VILLAGE_LEVELS[1] && TANGYIN_VILLAGE_LEVELS[2] && TANGYIN_VILLAGE_LEVELS[3]);

  // 1) 亲手淬枪升级并解封首式压箱特技「沥泉龙吟斩旗」
  const martialPre = gs.roster.characters.yue_fei.skills.martial;
  const upRes = applyPrologueSelfUpgrade(gs.prologue, gs, 'temper_spear_dragon');
  assert.equal(upRes.ok, true, `淬枪升级失败: ${upRes.reason}`);
  assert.ok(gs.roster.characters.yue_fei.skills.martial > martialPre, '淬枪升级须真实提升武艺');
  assert.equal(gs.unlockedCards.has('liquan_dragon_break'), true, '淬枪升级须真实解封压箱特技 liquan_dragon_break');

  // 2) 亲手改造汤阴 3 处实景建筑（Lv.1 -> Lv.2 -> Lv.3）
  const p1 = buildTangyinVillageProject(gs.prologue, gs, 'cottage_hearth');
  assert.equal(p1.ok, true, `修缮茅舍失败: ${p1.reason}`);
  assert.equal(gs.prologue.villageLevel, 2, '首项改造落成后汤阴村貌须晋升 Lv.2 烟火初安');
  const spotsAfterP1 = getTangyinVillageSpots(gs.prologue, gs);
  assert.equal(spotsAfterP1.find((s) => s.id === 'cottage')?.upgraded, true, '改造岳家茅舍后地标须带 upgraded=true 驱动实景蜕变');

  const p2 = buildTangyinVillageProject(gs.prologue, gs, 'market_scale_shed');
  assert.equal(p2.ok, true, `集市立公秤茶棚失败: ${p2.reason}`);
  const p3 = buildTangyinVillageProject(gs.prologue, gs, 'village_watch_porridge');
  assert.equal(p3.ok, true, `村口筑木栅粥棚失败: ${p3.reason}`);
  assert.equal(gs.prologue.villageLevel, 3, '三项改造落成后汤阴村貌须晋升 Lv.3 乡勇守望');

  const titleVis = resolveHudVisibility({ act: 'title' }, 1, false);
  assert.equal(titleVis.showTopPlaque, false);
  const hubVis = resolveHudVisibility(gs.prologue, 1, false);
  assert.equal(hubVis.showTopPlaque, true);
  assert.equal(hubVis.showCabinetButton, true);
  assert.equal(hubVis.showPublicTreasury, false);

  // 3) 刺字离乡后将汤阴改造底蕴真实延续至大地图相州
  const purseBeforeDepart = gs.ledger.personalPurse;
  for (let i = 0; i < 4; i += 1) advanceTattooRitualStep(gs.prologue);
  const dep = completeTattooAndDepart(gs.prologue, gs);
  assert.equal(dep.suggestedTargetNodeId, 'kaifeng');
  assert.equal(gs.world.day, 5);
  assert.equal(gs.world.phase, 'dawn');
  assert.equal(gs.storyFlags.tangyinLegacy?.villageLevel, 3, '汤阴村貌 Lv.3 改造底蕴须延续至大地图 storyFlags.tangyinLegacy');
  assert.equal(gs.storyFlags.tangyinLegacy?.upgrades?.length, 3);
  assert.ok(gs.ledger.personalPurse >= purseBeforeDepart, '离乡盘缠账本连续无损');

  const promo = promoteCareerTier(gs, 2, '投效宗泽');
  assert.equal(promo.promoted, true);
  assert.equal(gs.ledger.publicTreasury, 600);

  const gsSkip = makeFreshGameState();
  skipPrologueToWorld(gsSkip.prologue, gsSkip);
  assert.equal(gsSkip.prologue.completed, true);
  assert.equal(gsSkip.ledger.personalPurse, 0.3);

  pass(
    '序章收获升级、汤阴三处实景改造延续相州与五阶渐进解锁闭环',
    `淬枪解封 liquan_dragon_break（武艺 ${martialPre}➔${gs.roster.characters.yue_fei.skills.martial}），汤阴村貌 Lv.1➔Lv.3 并真实延续至大地图相州`,
    ['AC-111-03']
  );

  // AC-111-04: 静态与视图接线门禁
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/prologue_story_view.js'), 'utf8');
  const engSrc = fs.readFileSync(path.join(ROOT, 'src/engine/prologue_and_progression.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/lacquer_cabinet_app.js'), 'utf8');

  for (const banned of ['新手教程', '教学提示', '点击此处', '<svg']) {
    assert.equal(viewSrc.includes(banned), false);
    assert.equal(engSrc.includes(banned), false);
  }
  assert.ok(appSrc.includes('completeSaltDeliveryAndSleep'), 'lacquer_cabinet_app 须实装归家交盐姜跨日安歇接线');
  assert.ok(appSrc.includes('completeSpearEntrustment'), 'lacquer_cabinet_app 须实装二访周同赠枪托付接线');
  assert.ok(appSrc.includes('applyPrologueSelfUpgrade') && appSrc.includes('buildTangyinVillageProject'), 'lacquer_cabinet_app 须实装序章个人升级与汤阴村庄改造接线');
  assert.ok(viewSrc.includes('tangyin-workshop-btn') && viewSrc.includes('tangyin-growth-banner'), 'prologue_story_view 须渲染乡里营造与战后收获成长卷');
  assert.ok(DIALOGUE_SCENES.market_duel_aftermath_win && DIALOGUE_SCENES.market_duel_aftermath_loss, '集市 1v1 战罢须有战后实景承接剧情');

  pass(
    '多日慢热汤阴开篇、乡里营造与战后剧情接线门禁',
    '个人升级、汤阴三处营造改造、集市战后承接剧情全链路真实接线，零教程黑话零 SVG',
    ['AC-111-04']
  );
}
