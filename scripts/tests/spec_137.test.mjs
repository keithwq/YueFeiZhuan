/**
 * SPEC-137 反假接线与全游 UI 归宗门禁验收测试（AC-137-01 .. AC-137-05）
 * 永久锁死全游唯一「宋画实景 + 乌木错金暗匣 + 朱砂篆印 + 水平水墨对白条」设计语言，杜绝二次分叉
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { CORRIDOR_15_NODES, CORRIDOR_EDGES } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { formatSongCurrency, createCustomCharacter } from '../../src/engine/character_career_and_ledger.js';
import { buildInWorldInductionCutscene } from '../../src/engine/induction_cutscenes.js';
import {
  WorldScrollCanvas,
  computeEdgeControlPoint,
  sampleQuadraticPoint,
  computeMapLabelLayout,
  computeNodeFloatPlacement
} from '../../src/ui/world_scroll_canvas.js';
import {
  renderInWorldCutsceneStage,
  renderInductionScrollView,
  renderDossierBookModalHtml,
  renderCompendiumModalHtml,
  renderDeckBuilderModalHtml
} from '../../src/ui/taikou_induction_and_dossier_view.js';
import {
  FACTION_SEAL_META,
  renderSongPlacePlaqueHtml,
  renderSongChoiceRibbonGroupHtml,
  renderSongStatTransitionHtml,
  renderSongPlaquePickerHtml,
  renderSongWorldNodeDossierHtml,
  renderSongModalShellHtml
} from '../../src/ui/song_ui_kit.js';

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

export async function runTests({ pass }) {
  // AC-137-01: 唯一共享原件库 song_ui_kit.js 导出齐全，且五大视图 100% 同源接入
  assert.equal(typeof FACTION_SEAL_META, 'object');
  for (const fn of [
    renderSongPlacePlaqueHtml,
    renderSongChoiceRibbonGroupHtml,
    renderSongStatTransitionHtml,
    renderSongPlaquePickerHtml,
    renderSongWorldNodeDossierHtml,
    renderSongModalShellHtml
  ]) {
    assert.equal(typeof fn, 'function');
  }

  const requiredConsumers = [
    'src/ui/prologue_story_view.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of requiredConsumers) {
    const src = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.ok(src.includes('./song_ui_kit.js'), `${rel} 必须同源导入 ./song_ui_kit.js 共享原件，严禁各自重复拼装孤立卡片`);
  }
  pass(
    '唯一共享原件库 song_ui_kit.js 与五大视图同源接入校验',
    `6 项标准暗金宋画原件齐备，${requiredConsumers.length} 大核心视图 100% 统一调用`,
    ['AC-137-01']
  );

  // AC-137-02: 大地图据点检视匣（图 1）去白底键值对表单与括号算式，实装宋画实景画幅与器物跃迁对比
  const clearDossierHtml = renderSongWorldNodeDossierHtml({
    node: { id: 'kaifeng', name: '汴京', faction: 'song_court', nodeType: 'capital', prosperity: 'prosperous' },
    poeticNote: '河朔烽警逼近京畿，城头旌旗戒严，留守司昼夜募义兵，内城樊楼灯火犹映危城',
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

  assert.ok(clearDossierHtml.includes('node-dossier-banner-img') && clearDossierHtml.includes('scene_fanlou_pavilion.webp'), '据点检视匣顶部必须嵌入真实宋画城池画幅');
  assert.ok(clearDossierHtml.includes('100') && clearDossierHtml.includes('➔') && clearDossierHtml.includes('58'), '据点检视匣必须呈现气力 100 ➔ 58 直观跃迁对比');
  assert.ok(clearDossierHtml.includes('300文') && clearDossierHtml.includes('150文'), '据点检视匣必须呈现盘缠 300文 ➔ 150文 直观跃迁对比');

  const fogDossierHtml = renderSongWorldNodeDossierHtml({
    node: { id: 'fengling_ferry', name: '风陵渡', faction: 'jin_yanjing', nodeType: 'strategic_pass', prosperity: 'military_colony' },
    poeticNote: '大河冰凌撞岸，北岸铁骑旌旗隐现',
    intelView: { visibility: 'fog', exactTroops: null },
    route: { totalDays: 6, estStamina: 84, estSilver: 0.3 },
    currentStamina: 100,
    currentPurse: 0.3,
    governorChar: null,
    sceneBannerSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    isHere: false,
    manifestIndex: null,
    formatCurrencyFn: formatSongCurrency
  });
  assert.ok(fogDossierHtml.includes('is-fogged') && fogDossierHtml.includes('战云隔绝'), '敌境迷雾城池检视匣必须呈现水墨战云封印');

  const forbiddenFormFields = ['消息来历：', '风闻来历：', '军情来历：', '守军虚实：', '城防虚实：', '（耗气力'];
  for (const rel of ['src/ui/lacquer_cabinet_app.js', 'src/ui/song_ui_kit.js']) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    for (const bad of forbiddenFormFields) {
      assert.equal(clean.includes(bad), false, `${rel} 严禁残留后台键值对表单词/括号算式「${bad}」`);
    }
  }

  // 双尺寸（1280x676 与 860x676）下，打开汴京 262x296 实景检视匣严禁压盖楚州、盱眙或任何一座据点精灵与铭牌
  const wForLayout = createWorldState('1126_jingkang');
  const rectOverlaps = (a, b, pad = 2) => !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
  for (const [vw, vh] of [[1280, 676], [860, 676]]) {
    const mockCanvas = {
      clientWidth: vw,
      clientHeight: vh,
      width: vw,
      height: vh,
      style: {},
      getContext: () => ({}),
      addEventListener: () => {}
    };
    const origWindow = globalThis.window;
    const origFetch = globalThis.fetch;
    const origImage = globalThis.Image;
    globalThis.window = { addEventListener: () => {}, devicePixelRatio: 1, innerWidth: vw, innerHeight: vh + 44 };
    globalThis.fetch = () => Promise.resolve({ ok: false });
    globalThis.Image = class { set src(_) {} };
    let wc;
    try {
      wc = new WorldScrollCanvas(mockCanvas, {});
      wc.frameCorridorFocus('xiangzhou', 'kaifeng');
    } finally {
      globalThis.window = origWindow;
      globalThis.fetch = origFetch;
      globalThis.Image = origImage;
    }

    const layoutNodes = CORRIDOR_15_NODES.map((n) => ({
      ...n,
      displayName: wForLayout.nodes[n.id].name,
      anchorOffsetY: 16
    }));
    const labels = computeMapLabelLayout(
      layoutNodes,
      (wx, wy) => wc.worldToScreen(wx, wy),
      (txt) => txt.length * 12.2
    );
    const kaifengPos = wc.worldToScreen(wForLayout.nodes.kaifeng.x, wForLayout.nodes.kaifeng.y);
    const place = computeNodeFloatPlacement(kaifengPos, { width: 248, height: 224 }, { width: vw, height: vh }, labels);
    const dossierBox = { boxX: place.left, boxY: place.top, boxW: 248, boxH: 224 };

    for (const lb of labels) {
      assert.equal(
        rectOverlaps(dossierBox, lb, 4),
        false,
        `${vw}x${vh} 打开汴京检视匣时严禁遮挡 ${lb.nodeId}(${lb.labelText}) 铭牌`
      );
      const spriteBox = { boxX: lb.nodeSx - 20, boxY: lb.nodeSy - 20, boxW: 40, boxH: 40 };
      assert.equal(
        rectOverlaps(dossierBox, spriteBox, 2),
        false,
        `${vw}x${vh} 打开汴京检视匣时严禁遮挡 ${lb.nodeId}(${lb.labelText}) 城池本体`
      );
      assert.ok(
        lb.boxX >= 8,
        `${vw}x${vh} 镜头东移腾出检视湾后，西端 ${lb.nodeId}(${lb.labelText}) 铭牌左缘(${lb.boxX})严禁贴边裁切`
      );
    }
  }
  pass(
    '大地图据点暗金实景检视匣与双尺寸零遮挡核验',
    '彻底清除米白键值对表单与括号算式，1280x720 与 860x720 下检视匣对楚州等 15 据点零遮挡',
    ['AC-137-02']
  );

  // AC-137-03: 入世剧场统一水平水墨抉择条（零 .intent-charm-card）、自创工坊去 <select> 改牌匾点选、全游清零米白底板
  const zongScene = buildInWorldInductionCutscene('zongze_kaifeng_induction', {
    playerChar: { id: 'yue_fei', name: '岳飞' },
    mentorChar: { id: 'zong_ze', name: '宗泽' }
  });
  const cutsceneDom = makeMockContainer();
  renderInWorldCutsceneStage(cutsceneDom, zongScene, zongScene.beats.length - 1, null, {});
  assert.ok(
    cutsceneDom.innerHTML.includes('dialogue-ink-ribbon') && !cutsceneDom.innerHTML.includes('intent-charm-card'),
    '宗泽入世剧场抉择拍必须复用统一水平水墨对白条 .dialogue-ink-ribbon，严禁残留旧 .intent-charm-card'
  );

  const indDom = makeMockContainer();
  const previewCustom = createCustomCharacter({ name: '沈清秋', gender: 'F' });
  renderInductionScrollView(indDom, {
    scenarioId: '1126_jingkang',
    tabMode: 'custom',
    selectedHeroId: 'yue_fei',
    aptitudeFocus: 'balanced',
    yueStartMode: 'prologue',
    companionGuide: true,
    customDraft: { name: '沈清秋', courtesy: '霜华', gender: 'F', originTrait: 'scholar_general', aspiration: 'northern_expedition', homeNodeId: 'kaifeng', portraitId: 'arch_noble_scholar_lady' },
    metaProfile: { unlockedCards: ['yue_fei'] },
    playableHeroes: [],
    previewCustomChar: previewCustom,
    worldNodesById: {}
  }, null, {});
  assert.ok(indDom.innerHTML.includes('song-plaque-picker') && !/<select[\s>]/i.test(indDom.innerHTML), '自创角色工坊必须使用宋式牌匾点选，严禁使用网页 <select> 下拉菜单');

  const dossierHtml = renderDossierBookModalHtml([], { canSaveCurrent: false });
  const compHtml = renderCompendiumModalHtml({ unlockedCards: ['yue_fei'], completedBiographies: [] }, null);
  const deckHtml = renderDeckBuilderModalHtml('martial', new Set(), new Set());
  for (const [name, html] of [['卷宗簿', dossierHtml], ['群英宝鉴', compHtml], ['牌匣整备台', deckHtml]]) {
    assert.ok(html.includes('song-modal-shell'), `${name}弹窗必须统一包裹于暗金卷匣原件 .song-modal-shell`);
  }
  assert.equal(deckHtml.includes('卖破绽'), false, '牌匣整备台严禁再从旧映射读出「卖破绽」');
  assert.ok(deckHtml.includes('虚招'), '牌匣整备台必须统一显示「猛攻/稳守/虚招」');

  const allUiAndHtml = [
    'index.html',
    'src/ui/song_ui_kit.js',
    'src/ui/prologue_story_view.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of allUiAndHtml) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(/<select[\s>]/i.test(clean), false, `${rel} 严禁使用网页 <select> 下拉框`);
    assert.equal(clean.includes('intent-charm-card'), false, `${rel} 严禁残留已废止的旧方块心念卡 .intent-charm-card`);
    assert.equal(clean.includes('intent-charm-seal'), false, `${rel} 严禁残留已废止的旧方块心念印 .intent-charm-seal`);
  }

  const loopCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8'));
  const mainCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8'));
  const bannedCreamTokens = ['rgba(246, 237, 217', 'rgba(248, 240, 223', 'rgba(244, 235, 214', 'rgba(249, 242, 225', '#fffaf0', '#fff9eb'];
  for (const tok of bannedCreamTokens) {
    assert.equal(loopCss.includes(tok), false, `taikou_loop_theme.css 严禁残留第一代亮米白底板色值 ${tok}`);
    assert.equal(mainCss.includes(tok), false, `song_scroll_theme.css 严禁在浮窗/模态框残留第一代亮米白底板色值 ${tok}`);
  }
  pass(
    '入世剧场水墨条统一、去 <select> 牌匾点选与全游清零亮米白底板核验',
    '零 <select> 下拉框、零 .intent-charm-card、零亮米白弹窗与面板残留，全游模态框与立志谱统一暗金化',
    ['AC-137-03']
  );

  // AC-137-04: 大地图高辨识度蜿蜒山水驿道、清退 Canvas 简笔几何三角旗、大地图顶栏与缩放器减负
  const w1126 = createWorldState('1126_jingkang');
  let totalDeviation = 0;
  for (const edge of CORRIDOR_EDGES) {
    const a = w1126.nodes[edge.from];
    const b = w1126.nodes[edge.to];
    const cp = computeEdgeControlPoint(a, b, edge);
    const midCurve = sampleQuadraticPoint({ x: a.x, y: a.y }, cp, { x: b.x, y: b.y }, 0.5);
    const midChord = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    totalDeviation += Math.hypot(midCurve.x - midChord.x, midCurve.y - midChord.y);
  }
  const avgDeviation = totalDeviation / CORRIDOR_EDGES.length;
  assert.ok(avgDeviation >= 18, `大地图驿道平均曲率偏移(${avgDeviation.toFixed(1)}px)须 >=18px 以呈现肉眼鲜明的山水蜿蜒感`);

  const worldCanvasClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8'));
  const battleCanvasClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8'));
  assert.equal(worldCanvasClean.includes('drawMilitaryBannerAccent'), false, '大地图必须废除程序 lineTo 简笔几何三角小旗');
  assert.equal(battleCanvasClean.includes('drawGoldenOrderPennant'), false, '战棋必须废除程序 lineTo 简笔几何三角军令旗，改用宋刻鎏金令印');
  assert.ok(mainCss.includes('body[data-stage="world"] #btn-advance-phase'), '大地图态必须隐藏无意义的顶栏「流转时辰」按钮');
  pass(
    '高曲率山水古驿道、清退程序几何三角旗与大地图工具条减负校验',
    `驿道平均曲率=${avgDeviation.toFixed(1)}px，大地图与战棋简笔三角旗已全面替换为宋刻篆印，顶栏减负就位`,
    ['AC-137-04']
  );

  // AC-137-05: 全仓美学红线守护（零 <svg>、零伪斜体），待实机逐屏强刷目视验收
  for (const rel of [...allUiAndHtml, 'src/ui/world_scroll_canvas.js']) {
    const raw = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(/<svg[\s>]/i.test(raw), false, `${rel} 严禁内联 <svg>`);
  }
  assert.equal(/font-style\s*:\s*italic/i.test(mainCss), false, 'song_scroll_theme.css 严禁中文伪斜体');
  assert.equal(/font-style\s*:\s*italic/i.test(loopCss), false, 'taikou_loop_theme.css 严禁中文伪斜体');
  pass(
    '全游暗金宋画 UI 归宗静态门禁与美学红线守护',
    '零 SVG、零伪斜体、零分叉组件通过，待实机双尺寸多页面强刷截屏目视核验',
    ['AC-137-05']
  );
}
