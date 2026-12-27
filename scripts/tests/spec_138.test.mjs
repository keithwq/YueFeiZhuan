/**
 * SPEC-138 反信息过载与「一屏一事、去方框去胶囊、真室内实景与真竖札」自动化门禁验收测试（AC-138-01 .. AC-138-05）
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import {
  buildActiveRosterForScenario,
  createCustomCharacter,
  createLedger,
  formatSongCurrency
} from '../../src/engine/character_career_and_ledger.js';
import { createFastBattle } from '../../src/engine/tactical_fast_battle.js';
import { resolvePlayableProtagonistsForScenario } from '../../src/engine/meta_profile_store.js';
import * as uiKitMod from '../../src/ui/song_ui_kit.js';
import { renderSongWorldNodeDossierHtml } from '../../src/ui/song_ui_kit.js';
import * as duelViewMod from '../../src/ui/song_fuda_duel_view.js';
import {
  renderInductionScrollView,
  renderCompendiumModalHtml,
  renderDeckBuilderModalHtml
} from '../../src/ui/taikou_induction_and_dossier_view.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';
import { renderTacticalHexView } from '../../src/ui/tactical_hex_12x8_view.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: () => null
  };
}

function buildCityTestState(nodeId = 'kaifeng') {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId, inTransit: false };
  const roster = buildActiveRosterForScenario('1126_jingkang', world.year);
  const intel = createIntelState(world, 'song_court');
  return {
    scenarioId: '1126_jingkang',
    year: world.year,
    playerId: 'yue_fei',
    careerTier: 2,
    merit: 180,
    stamina: 82,
    world,
    intel,
    roster,
    ledger: createLedger(3.15, 600),
    supplies: { grain: 200, warhorses: 10, heavyGear: 5 },
    activeCases: {},
    completedCases: [],
    councilMonths: {},
    deckLoadout: {},
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    leverageBag: [],
    ownedProperties: {},
    customCases: []
  };
}

export async function runTests({ pass }) {
  const htmlClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8'));
  const appClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  const mainCssClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8'));

  // AC-138-01: 全局顶栏去胶囊方框化、清退常驻主角名牌与公库长串、窄屏强制 nowrap 防折行刺穿
  assert.equal(htmlClean.includes('class="hud-chip"'), false, 'index.html 顶栏必须拆掉带边框的 .hud-chip 胶囊盒子');
  assert.equal(htmlClean.includes('id="hud-hero"'), false, 'index.html 顶栏必须移除冗余主角名牌盒子 #hud-hero');
  assert.equal(appClean.includes('公库 ${publicText}'), false, '顶栏严禁常驻拼接冗长「公库 XXX贯」（公库归入书匣与治所，防窄屏挤压崩裂）');
  assert.ok(
    /\.song-btn\s*\{[^}]*white-space\s*:\s*nowrap/s.test(mainCssClean),
    'song_scroll_theme.css .song-btn 必须锁死 white-space: nowrap，严禁在 860x720 窄屏被挤成一字一行竖条'
  );
  pass(
    '全局顶栏去胶囊方框化与窄屏防折行崩裂校验',
    '顶栏已化为单行无框水墨题跋，移除 .hud-chip / #hud-hero / 常驻公库串，.song-btn 锁死 nowrap',
    ['AC-138-01']
  );

  // AC-138-02: 山河立志谱拆分为「择世画卷 -> 择人舞台」两步一屏一事，废除 7 条进度条后台网格
  const heroes1126 = resolvePlayableProtagonistsForScenario('1126_jingkang', { unlockedCards: ['yue_fei'] });
  const previewCustom = createCustomCharacter({ name: '沈清秋', courtesy: '霜华', gender: 'F' });
  const baseIndState = {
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
    },
    metaProfile: { unlockedCards: ['yue_fei'] },
    playableHeroes: heroes1126,
    previewCustomChar: previewCustom,
    worldNodesById: {}
  };

  const eraDom = makeMockContainer();
  renderInductionScrollView(eraDom, { ...baseIndState, step: 'era' }, null, {});
  assert.ok(eraDom.innerHTML.includes('data-ind-era='), '第一屏「择世」必须渲染立轴时代画卷');
  assert.equal(eraDom.innerHTML.includes('data-ind-hero='), false, '第一屏「择世」严禁同时堆叠第二屏的人物选角网格（一屏一事）');
  assert.equal(eraDom.innerHTML.includes('meter-bar'), false, '第一屏严禁出现进度条');

  const heroDom = makeMockContainer();
  renderInductionScrollView(heroDom, { ...baseIndState, step: 'hero' }, null, {});
  assert.ok(heroDom.innerHTML.includes('data-ind-hero=') && heroDom.innerHTML.includes('btn-ind-launch'), '第二屏「择人」必须渲染人物聚光舞台与展卷入世主令');
  assert.equal(heroDom.innerHTML.includes('data-ind-era='), false, '第二屏「择人」严禁同时重复渲染顶部 5 个时代方框（一屏一事）');
  assert.equal(heroDom.innerHTML.includes('meter-bar'), false, '第二屏「择人」必须废除 7 根黄色后台进度条，改为前三绝艺印记');
  assert.ok(heroDom.innerHTML.includes('hero-top-talent'), '第二屏「择人」须以精炼书法印记呈现前三项绝艺特长');
  pass(
    '山河立志谱「择世 -> 择人」两步一屏一事重塑核验',
    '彻底废除单屏 30 框双栏网格与 7 根进度条，实现择世画卷与择人聚光舞台物理分屏',
    ['AC-138-02']
  );

  // AC-138-03: 大地图据点画笺极简化（拆掉内部子框与 3 枚彩色胶囊，只留三层留白画笺）
  const kaifengSlip = renderSongWorldNodeDossierHtml({
    node: { id: 'kaifeng', name: '汴京', faction: 'song_court', nodeType: 'capital', prosperity: 'prosperous' },
    poeticNote: '河朔烽警逼近京畿，城头旌旗戒严，留守司昼夜募义兵',
    intelView: { visibility: 'clear', exactTroops: null, approxStrength: '重兵云集' },
    route: { totalDays: 3, estStamina: 42, estSilver: 0.15 },
    currentStamina: 100,
    currentPurse: 0.3,
    governorChar: { id: 'zong_ze', name: '宗泽', portraitId: 'hero_zong_ze' },
    sceneBannerSrc: './assets/scenes/scene_fanlou_pavilion.webp',
    isHere: false,
    manifestIndex: null,
    formatCurrencyFn: formatSongCurrency
  });
  assert.ok(kaifengSlip.includes('node-dossier-banner-img'), '极简画笺须保留大画幅城池宋画头图');
  assert.ok(kaifengSlip.includes('宗泽') && kaifengSlip.includes('100') && kaifengSlip.includes('➔') && kaifengSlip.includes('58') && kaifengSlip.includes('150文'));
  for (const bloatedToken of ['node-garrison-strip', 'node-garrison-pill', 'song-transition-chip', '镇守主官', '城防建制']) {
    assert.equal(kaifengSlip.includes(bloatedToken), false, `大地图据点画笺必须清退嵌套盒子/胶囊/表单词「${bloatedToken}」`);
  }
  pass(
    '大地图据点三层留白画笺减负校验',
    '拆掉内部带框头像条与 3 枚彩色胶囊，收敛为宋画渐隐头图 + 单句镇守态势 + 单行笔墨路程跃迁',
    ['AC-138-03']
  );

  // AC-138-04: 城内全景去底部人物卡栏 + 推门直入全屏室内实景立绘舞台（废除模糊背景小按钮弹窗）
  const cityState = buildCityTestState('kaifeng');
  const cityDom = makeMockContainer();
  renderSettlementView(cityDom, cityState, null, {}, { isDevMode: false });
  assert.equal(cityDom.innerHTML.includes('city-people-strip'), false, '城内全景必须移除压在画面底部的常驻人物卡片横栏');

  cityState.openBuildingId = 'yamen';
  const yamenDom = makeMockContainer();
  renderSettlementView(yamenDom, cityState, null, {}, { isDevMode: false });
  assert.ok(
    yamenDom.innerHTML.includes('interior-room-shell') &&
    yamenDom.innerHTML.includes('interior-fullscreen-stage') &&
    yamenDom.innerHTML.includes('interior-stage-backdrop') &&
    yamenDom.innerHTML.includes('dialogue-ink-ribbon'),
    '推门步入治所必须切入全屏宋画室内实景舞台并以水平羽化水墨条交互'
  );
  assert.equal(yamenDom.innerHTML.includes('interior-action-row'), false, '室内舞台严禁再退化为居中弹窗里的一排小方按钮 .interior-action-row');

  cityState.openBuildingId = null;
  cityState.openResidenceSheet = true;
  const resDom = makeMockContainer();
  renderSettlementView(resDom, cityState, null, {}, { isDevMode: false });
  assert.ok(
    resDom.innerHTML.includes('interior-fullscreen-stage') && resDom.innerHTML.includes('dialogue-ink-ribbon'),
    '推门步入自宅/客舍同样必须切入全屏室内豆灯实景舞台与水墨条交互'
  );
  pass(
    '纯净城内全景与全屏宋画室内立绘舞台重塑校验',
    '移除城内底部人物卡片墙，治所/坊市/酒楼/自宅客舍全面升级为全幅室内实景 + 水墨对白条舞台',
    ['AC-138-04']
  );

  // AC-138-05: 剧场立绘去金边相框、配卡台换回真 2:3 竖版水墨秘技札、宝鉴减负、12x8 战棋去右侧三层卡片栏
  assert.equal(typeof duelViewMod.renderSingleFudaCardHtml, 'function', 'song_fuda_duel_view.js 必须导出 renderSingleFudaCardHtml 供配卡台同源复用真竖札');

  const deckHtml = renderDeckBuilderModalHtml('martial', new Set(['liquan_basic']), new Set());
  assert.ok(deckHtml.includes('song-fuda-card') && deckHtml.includes('fuda-art-img'), '秘技牌匣整备台必须渲染带水墨画幅的 2:3 竖版宋刻秘技札实卡');
  assert.equal(deckHtml.includes('deck-pick-item'), false, '秘技牌匣整备台必须彻底清退纯文字红方框 .deck-pick-item');

  const compHtml = renderCompendiumModalHtml({ unlockedCards: ['yue_fei'], completedBiographies: [] }, null);
  assert.equal(compHtml.includes('待于乱世相逢结交'), false, '群英宝鉴必须清退重复刷 32 遍的「待于乱世相逢结交」废话墙');

  const battleState = buildCityTestState('kaifeng');
  battleState.activeBattle = createFastBattle({
    templateId: 'frozen_yellow_river',
    playerRankTier: 'junior_officer',
    playerRegiments: [{ id: 'u_p1', name: '岳飞·前锋营', col: 2, row: 3, isPlayerUnit: true, unitType: 'beiwui_cavalry', hp: 110, morale: 88, move: 4 }],
    enemyRegiments: [{ id: 'e_flag', name: '完颜宗弼本阵帅旗', col: 8, row: 3, isGeneralFlag: true, unitType: 'jin_general', hp: 130, morale: 90, move: 2 }],
    battleOrder: { type: 'capture_hex', targetHex: { col: 4, row: 3 }, turnLimit: 3, meritReward: 500 }
  });
  const battleDom = makeMockContainer();
  renderTacticalHexView(battleDom, battleState, {}, { isDevMode: false });
  assert.equal(battleDom.innerHTML.includes('battle-sidebar'), false, '12x8 战棋必须撤掉右侧三层后台卡片栏 .battle-sidebar');
  assert.ok(battleDom.innerHTML.includes('battle-command-bar'), '12x8 战棋必须改用底部单行虎符军令签条 .battle-command-bar');

  assert.equal(
    /\.actor-portrait-img\s*\{[^}]*border\s*:\s*2px\s+solid/s.test(mainCssClean),
    false,
    '剧场角色立绘 .actor-portrait-img 必须彻底去除 2px 金边证件照方框'
  );
  pass(
    '剧场无框立绘、配卡真竖札、宝鉴减负与战棋去侧栏核验',
    '无框羽化立绘、2:3 竖版水墨配卡、精简宝鉴名签与全幅战棋底部虎符栏静态契约通过',
    ['AC-138-05']
  );

  // AC-138-06: 1v1 对决动效去矢量几何圆环/粗管线（实装 4 幅手绘飞白泼墨贴图去底合成）+ 岳飞少年->青年小校->中年统帅三阶容貌连续性
  const requiredArtFiles = [
    'assets/prologue/portrait_yue_fei_young_officer.jpg',
    'assets/vfx/vfx_brush_fierce_spear.png',
    'assets/vfx/vfx_brush_steady_ward.png',
    'assets/vfx/vfx_brush_feint_coiling.png',
    'assets/vfx/vfx_brush_impact_burst.png'
  ];
  for (const rel of requiredArtFiles) {
    const abs = path.join(ROOT_DIR, rel);
    assert.equal(fs.existsSync(abs), true, `缺少手绘宋画/水墨特效资产: ${rel}`);
    assert.ok(fs.statSync(abs).size > 12000, `${rel} 文件体积异常过小，严禁伪造空占位图`);
  }

  const vfxClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/combat_vfx_stage.js'), 'utf8'));
  assert.ok(
    vfxClean.includes('vfx_brush_fierce_spear.png') &&
    vfxClean.includes('vfx_brush_steady_ward.png') &&
    vfxClean.includes('vfx_brush_feint_coiling.png') &&
    vfxClean.includes('vfx_brush_impact_burst.png') &&
    vfxClean.includes('extractInkPaperAlpha'),
    'combat_vfx_stage.js 必须加载 4 幅手绘飞白水墨贴图并执行宣纸 Color-to-Alpha 真透明笔触提取'
  );
  assert.equal(vfxClean.includes('ctx.stroke()'), false, 'combat_vfx_stage.js 严禁使用 ctx.stroke() 绘制廉价矢量几何圆环、十字直线或矢量光管');
  assert.equal(vfxClean.includes('quadraticCurveTo'), false, 'combat_vfx_stage.js 严禁使用二次贝塞尔矢量线条模拟枪风');

  assert.equal(typeof uiKitMod.renderAgeAwarePortraitHtml, 'function', 'song_ui_kit.js 必须导出 renderAgeAwarePortraitHtml');
  const yueChar = { id: 'yue_fei', name: '岳飞', portraitId: 'hero_yue_fei' };
  const yueYouthHtml = uiKitMod.renderAgeAwarePortraitHtml(yueChar, null, 'portrait-img', { year: 1126, careerTier: 1 });
  const yueYoungOfficerHtml = uiKitMod.renderAgeAwarePortraitHtml(yueChar, null, 'portrait-img', { year: 1126, careerTier: 2 });
  const yueMarshalHtml = uiKitMod.renderAgeAwarePortraitHtml(yueChar, null, 'portrait-img', { year: 1134, careerTier: 4 });
  assert.ok(yueYouthHtml.includes('portrait_yue_fei_youth.jpg'), '1126 白身第 1 阶岳飞必须呈现少年布衣立绘');
  assert.ok(yueYoungOfficerHtml.includes('portrait_yue_fei_young_officer.jpg'), '1126 初投军第 2~3 阶 23 岁岳飞必须呈现无须青年戎装小校立绘，严禁突变中年蓄须老帅');
  assert.equal(yueYoungOfficerHtml.includes('hero_yue_fei.webp'), false, '1126 青年小校期严禁早产中年蓄须山文甲立绘');
  assert.ok(yueMarshalHtml.includes('hero_yue_fei.webp') || yueMarshalHtml.includes('岳飞'), '1134 绍兴统帅期应演进至中年蓄须统帅立绘');

  for (const rel of [
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ]) {
    const src = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.ok(src.includes('renderAgeAwarePortraitHtml'), `${rel} 必须统一调用 renderAgeAwarePortraitHtml 以保证岳飞/牛皋年龄容貌全界面一致`);
  }
  pass(
    '1v1 手绘飞白水墨动效去矢量化与岳飞三阶年龄容貌连续演进核验',
    'combat_vfx_stage 零 ctx.stroke() 矢量线条 + 4 幅飞白泼墨贴图合成；1126 少年布衣 -> 23岁无须小校 -> 1134 蓄须统帅全游贯通',
    ['AC-138-06']
  );
}
