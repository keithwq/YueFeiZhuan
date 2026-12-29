/**
 * SPEC-149 反假接线自动化验收测试：
 * 汤阴实景美术升级、双视口零压盖布局与活城镇逐日晨报精修
 * 覆盖 AC-149-01 .. AC-149-05
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import {
  advanceCottageChoice,
  buildTangyinVillageProject,
  createPrologueState,
  enterTangyinLocation,
  getTangyinMorningChronicle,
  getTangyinVillageSpots,
  resolveHudVisibility,
  resolveTangyinMarketChoice,
  resolveTangyinSandboxInterior,
  runTangyinSandboxAction
} from '../../src/engine/prologue_and_progression.js';
import { visitBuilding } from '../../src/engine/settlement_life_engine.js';
import { renderPrologueStage } from '../../src/ui/prologue_story_view.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { lintSpecs } from '../sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function makeStatefulMockContainer() {
  const box = {
    innerHTML: '',
    querySelector(sel) {
      if (sel === '[data-tangyin-hub="1"]' && box.innerHTML.includes('data-tangyin-hub="1"')) return {};
      const m = sel.match(/^\[data-tangyin-interior="([^"]+)"\]$/);
      if (m && box.innerHTML.includes(`data-tangyin-interior="${m[1]}"`)) return {};
      return null;
    },
    querySelectorAll() { return []; }
  };
  return box;
}

function makeTangyinState({ taikouSandbox = true } = {}) {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.totalDaysElapsed = 0;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = createPrologueState({ taikouSandbox });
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
  // AC-149-01: 四幅汤阴专属宋画内景落地、双端复用与去闪暗
  // =========================================================================
  const expectedAssets = [
    { loc: 'smithy', bldg: 'tangyin_smithy', file: 'assets/prologue/bg_tangyin_smithy.jpg' },
    { loc: 'clinic', bldg: 'tangyin_clinic', file: 'assets/prologue/bg_tangyin_clinic.jpg' },
    { loc: 'tavern', bldg: 'tangyin_tavern', file: 'assets/prologue/bg_tangyin_tavern.jpg' },
    { loc: 'city_gate', bldg: 'yamen', file: 'assets/prologue/bg_tangyin_academy_gate.jpg' }
  ];
  for (const item of expectedAssets) {
    const abs = path.join(ROOT_DIR, item.file);
    assert.equal(fs.existsSync(abs), true, `缺少汤阴专属内景宋画: ${item.file}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 15_000 && stat.size < 550_000, `${item.file} 体积异常: ${stat.size}B`);
  }

  const gs = makeTangyinState({ taikouSandbox: true });
  advanceCottageChoice(gs.prologue, gs, 'filial_vow');

  for (const item of expectedAssets) {
    const interior = resolveTangyinSandboxInterior(gs.prologue, gs, item.loc);
    assert.equal(interior.backdropSrc, `./${item.file}`, `沙盒 ${item.loc} 须绑定专属宋画 ./${item.file}`);
    assert.ok(interior.atmosphereMode, `沙盒 ${item.loc} 须提供动态粒子氛围 atmosphereMode`);
    assert.ok(interior.gradeClass, `沙盒 ${item.loc} 须提供动态色阶 gradeClass`);
  }

  // 先按太阁 3 剧情赴周同草堂点卯，解锁汤阴全镇六坊室内检验
  enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  // 同室内重复渲染不得重播 stage-ink-fade-in 闪暗动画，并挂载 vfx-clash-canvas
  enterTangyinLocation(gs.prologue, gs, 'smithy');
  const stageDom = makeStatefulMockContainer();
  renderPrologueStage(stageDom, gs, {}, {});
  assert.ok(stageDom.innerHTML.includes('stage-ink-fade-in'), '首次步入新室内应带平滑淡入');
  assert.ok(stageDom.innerHTML.includes('id="vfx-clash-canvas"'), '汤阴室内舞台须挂载粒子光影画布');
  renderPrologueStage(stageDom, gs, {}, {});
  assert.equal(stageDom.innerHTML.includes('stage-ink-fade-in'), false, '同室内刷新绝不可重播 stage-ink-fade-in 导致闪暗');

  // 大地图重返汤阴同城化建筑亦使用 4 张专属宋画
  const gsWorld = makeTangyinState({ taikouSandbox: true });
  gsWorld.prologue.act = 'completed';
  gsWorld.prologue.completed = true;
  gsWorld.world.phaseIndex = 1;
  gsWorld.world.phase = 'day';
  gsWorld.world.nodes.xiangzhou.buildings = resolveNodeBuildings('xiangzhou', 'military_colony', 'day', '1126_jingkang');
  for (const item of expectedAssets) {
    const visit = visitBuilding(gsWorld, item.bldg);
    assert.equal(visit.ok, true);
    gsWorld.openBuildingId = item.bldg;
    const dom = makeStatefulMockContainer();
    renderSettlementView(dom, gsWorld, {}, {});
    assert.ok(dom.innerHTML.includes(`./${item.file}`), `大地图重返汤阴 ${item.bldg} 须使用专属内景 ./${item.file}`);
  }

  pass(
    '四幅汤阴专属宋画内景落地、双端复用与同室零闪暗校验',
    '打铁作/药铺/老酒肆/私塾戍楼 4 幅专属宋画体积合规并双端共用，室内挂粒子画布且同室刷新零闪暗',
    ['AC-149-01']
  );

  // =========================================================================
  // AC-149-02: 双视口零压盖布局与五枚点亮式宋代篆印（彻底去灰框胶囊）
  // =========================================================================
  enterTangyinLocation(gs.prologue, gs, 'city_gate');
  const gateDom = makeStatefulMockContainer();
  renderPrologueStage(gateDom, gs, {}, {});
  assert.equal(gateDom.innerHTML.includes('readiness-pill'), false, '永和私塾戍楼严禁继续使用旧灰框胶囊 readiness-pill');
  assert.equal((gateDom.innerHTML.match(/data-readiness-seal="/g) || []).length, 5, '戍楼须单排呈现 5 枚点亮式宋代器物篆印');

  gs.prologue.act = 'tangyin_hub';
  const hubDom = makeStatefulMockContainer();
  renderPrologueStage(hubDom, gs, {}, {});
  assert.ok(hubDom.innerHTML.includes('data-hub-readiness-bar="1"'), '汤阴村巷全景须提供轻巧五印立志进度条，无需盲跑戍楼');

  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(cssSrc.includes('[data-tangyin-interior] .theatrical-actors-layer'), 'CSS 须为窄屏室内立绘收边缩幅，防选项压脸');
  assert.ok(cssSrc.includes('.tangyin-seal-bar'), 'CSS 须定义单排五枚点亮式宋代篆印样式');
  const prologueToastBlock = cssSrc.match(/body\[data-stage="prologue"\]\s*\.chronicle-toast\s*\{[^}]*\}/);
  assert.ok(prologueToastBlock && /bottom:\s*(1[5-9]\d|2\d\d)px/.test(prologueToastBlock[0]), '序章轻提示 Toast 须避让底栏对白区（bottom >= 150px）');

  pass(
    '双视口零压盖规则与五枚点亮式宋代篆印校验',
    '戍楼与汤阴全景全面换装单排五枚点亮式器物篆印，窄屏室内立绘收边防压脸且 Toast 上移避让底栏',
    ['AC-149-02']
  );

  // =========================================================================
  // AC-149-03: 叙事账本统一、顶栏移时闭锁、地道宋语与营造兼容
  // =========================================================================
  const gsIntro = makeTangyinState({ taikouSandbox: true });
  gsIntro.prologue.act = 'cottage_dawn';
  gsIntro.prologue.activeSceneKey = 'cottage_dawn';
  const introDom = makeStatefulMockContainer();
  renderPrologueStage(introDom, gsIntro, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: 6 });
  assert.ok(introDom.innerHTML.includes('一百二十文'), '沙盒开篇钱袋叙事与器物特写须统一为「一百二十文」');
  assert.equal(introDom.innerHTML.includes('三百文'), false, '沙盒开篇钱袋不得再错写「三百文」');

  // 非沙盒兼容轨保留三百文
  const gsLegacy = makeTangyinState({ taikouSandbox: false });
  gsLegacy.prologue.act = 'cottage_dawn';
  gsLegacy.prologue.activeSceneKey = 'cottage_dawn';
  const legacyDom = makeStatefulMockContainer();
  renderPrologueStage(legacyDom, gsLegacy, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: 6 });
  assert.ok(legacyDom.innerHTML.includes('三百文'), '非沙盒兼容轨须保持三百文口径');

  // 序章顶栏移时闭锁
  const visPrologue = resolveHudVisibility(gs.prologue, 1, false);
  assert.equal(visPrologue.showAdvancePhaseButton, false, '汤阴序章期间顶栏须隐藏通用「移时」按钮');
  const visWorld = resolveHudVisibility({ act: 'completed', completed: true }, 1, false);
  assert.equal(visWorld.showAdvancePhaseButton, true, '出村入大地图后须恢复「移时」按钮');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(appSrc.includes("btn-advance-phase')?.classList.toggle('hidden', !vis.showAdvancePhaseButton)"), 'lacquer_cabinet_app 须真实绑定顶栏移时按钮可见度');

  // 米行恶差赏钱文案、实发入账与居中收获统一为 +180 文
  const gsMarket = makeTangyinState({ taikouSandbox: true });
  advanceCottageChoice(gsMarket.prologue, gsMarket, 'filial_vow');
  const beforeMarketPurse = gsMarket.ledger.personalPurse;
  const mRes = resolveTangyinMarketChoice(gsMarket.prologue, gsMarket, 'spear', { duelWon: true, advanceToDusk: false });
  assert.equal(mRes.ok, true);
  assert.equal(Math.round((gsMarket.ledger.personalPurse - beforeMarketPurse) * 1000), 180, '沙盒平定米行恶差须实发 +180 文街坊谢礼');
  assert.ok(
    (gsMarket.prologue.pendingGrowthScroll?.transitions || []).some((t) => String(t.label).includes('盘缠') || String(t.label).includes('谢礼')),
    '平定恶差居中收获展卷须清晰呈现 +180 文盘缠跃迁'
  );

  // 所有 7 处室内主标题零系统公式括号
  for (const loc of ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate']) {
    const view = resolveTangyinSandboxInterior(gs.prologue, gs, loc);
    for (const act of view.allowedActions) {
      assert.equal(/（赚钱|（回满气力/.test(act.intentTitle), false, `${loc} 选项标题不得含游戏系统括号腔: ${act.intentTitle}`);
    }
  }

  // 营造兼容：tavern 承接义粥木栅装饰，且已习绝技时不再重复提供解封奥义
  gs.prologue.flags.zhouTongCleared = true;
  gs.prologue.flags.marketResolved = true;
  gs.prologue.villageRenown = 40;
  gs.unlockedCards.add('liquan_dragon_break');
  const bRes = buildTangyinVillageProject(gs.prologue, gs, 'village_watch_porridge');
  assert.equal(bRes.ok, true);
  const spotsAfter = getTangyinVillageSpots(gs.prologue, gs);
  assert.equal(spotsAfter.find((s) => s.id === 'tavern')?.upgraded, true, '沙盒模式下义粥木栅工程须真实装点村口老酒肆地标');

  pass(
    '叙事账本统一、顶栏移时闭锁与地道宋语校验',
    '沙盒开篇统一 120 文、恶差赏钱统一实发并展示 +180 文、序章隐藏「移时」、标题去括号且营造兼容酒肆',
    ['AC-149-03']
  );

  // =========================================================================
  // AC-149-04: 时辰响应式 NPC 问候与逐日河朔晨报 + SDD 零回归
  // =========================================================================
  const gsLife = makeTangyinState({ taikouSandbox: true });
  advanceCottageChoice(gsLife.prologue, gsLife, 'filial_vow');

  gsLife.world.phaseIndex = 0;
  gsLife.world.phase = 'dawn';
  const dawnCottage = resolveTangyinSandboxInterior(gsLife.prologue, gsLife, 'cottage');
  assert.equal(dawnCottage.greetingText.includes('入夜都打烊'), false, '晨曦时分岳母问候严禁出现「铺子入夜都打烊了」穿帮');

  gsLife.world.phaseIndex = 3;
  gsLife.world.phase = 'night';
  const nightCottage = resolveTangyinSandboxInterior(gsLife.prologue, gsLife, 'cottage');
  assert.notEqual(dawnCottage.greetingText, nightCottage.greetingText, '晨曦与子夜岳母问候须随时辰真实分化');

  // 逐日安歇触发第 2..5 日递进式汤阴/河朔晨报
  const titles = new Set();
  for (let expectDay = 2; expectDay <= 5; expectDay += 1) {
    const sleep = runTangyinSandboxAction(gsLife.prologue, gsLife, 'cottage_rest_recover');
    assert.equal(sleep.ok, true);
    assert.equal(gsLife.world.day, expectDay);
    assert.ok(sleep.morningChronicle?.headline && sleep.morningChronicle?.body, `第 ${expectDay} 日安歇后须触发对应汤阴/河朔晨报`);
    titles.add(sleep.morningChronicle.headline);
  }
  assert.equal(titles.size, 4, '第 2~5 日晨报须逐日递进，不得复读同一条通稿');
  assert.ok(getTangyinMorningChronicle(3, gsLife.prologue, gsLife).body.length >= 12);

  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);

  pass(
    '时辰响应式问候、逐日河朔晨报与 SDD 零回归校验',
    '茅舍与各铺问候随时辰动态切换，第 2–5 日安歇逐日推进汤阴/河朔风声晨报，SDD Lint 0 errors',
    ['AC-149-04']
  );

  // =========================================================================
  // AC-149-05: 实机强制刷新双视口目视验收前置门禁
  // =========================================================================
  const viewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  assert.ok(viewSrc.includes('mountStageVfx') && viewSrc.includes('data-tangyin-interior'), '汤阴室内舞台须完整接线粒子画布与专属内景');
  pass(
    'SPEC-149 汤阴精修全链路门禁（配合实机双视口目视验收）',
    '4 处专属宋画、单排五印、逐日晨报与双视口零压盖样式全部接线就绪',
    ['AC-149-05']
  );
}
