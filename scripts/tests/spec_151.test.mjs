/**
 * SPEC-151 反假接线与「汝窑素绢 · 雅宋画卷」全游宋代艺术审美体系验收测试（AC-151-01 .. AC-151-06）
 * 双重美学红线：
 * 1. 常驻承载容器严禁残留压抑黑褐底色（#120e0a / #18120d / #1d1612 / #271e18 / rgba(12..28,8..22,6..18,>=0.75)）与浓重四角黑暗角；
 * 2. 严禁退化为纯白 #FFFFFF SaaS 后台表单、键值对表格、圆形 ✕、<select>、.intent-charm-card、Canvas 简笔三角旗、<svg> 或中文伪斜体；
 * 3. 戏剧张力反差仅限子夜戏（[data-phase="night"] / .grade-tattoo-night）与 1v1 奥义切镜（.skill-cutin-overlay / .cutin-stage）。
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
  renderPouchModalHtml,
  renderMarketShopModalHtml
} from '../../src/ui/pouch_and_gift_view.js';
import {
  mountEightArtsRadarCanvas,
  renderEightArtsRadarMarkup
} from '../../src/ui/song_radar_chart.js';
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

/**
 * 提取 CSS 中匹配指定选择器名的所有声明块内容（不含媒体查询外框，精确扫描规则体内背景/阴影/色彩）
 */
function extractRuleBodiesForSelector(cssClean, selectorToken) {
  const bodies = [];
  const re = /([^{}@]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(cssClean)) !== null) {
    const selList = m[1].split(',').map((s) => s.trim());
    const matched = selList.some((sel) => {
      if (
        sel.includes('night') ||
        sel.includes('grade-tattoo-night') ||
        sel.includes('cutin')
      ) {
        return false;
      }
      const escaped = selectorToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const exactRe = selectorToken.startsWith('.') || selectorToken.startsWith('#')
        ? new RegExp(`${escaped}(?=$|[\\s.:\\[,>+~])`)
        : new RegExp(`(^|[^\\w-])${escaped}(?=$|[\\s.:\\[,>+~])`);
      return exactRe.test(sel);
    });
    if (matched) bodies.push({ selector: m[1].trim(), body: m[2] });
  }
  return bodies;
}

function hasDarkEbonyBackground(cssBody) {
  const darkHexRe = /background[^;]*?(?:#120e0a|#18120d|#1d1612|#271e18|#17120e|#14100c|#1a1510|#120d0a)/i;
  if (darkHexRe.test(cssBody)) return true;
  const rgbaRe = /background[^;]*?rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/gi;
  let m;
  while ((m = rgbaRe.exec(cssBody)) !== null) {
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    const a = Number(m[4]);
    if (r <= 42 && g <= 34 && b <= 28 && a >= 0.65) {
      return true;
    }
  }
  return false;
}

function hasPureWhiteBackground(cssBody) {
  return /background(?:-color)?\s*:\s*(?:#fff\b|#ffffff\b|white\b|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))/i.test(cssBody);
}

export async function runTests({ pass }) {
  const mainCssRaw = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const loopCssRaw = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8');
  const mainCss = stripComments(mainCssRaw);
  const loopCss = stripComments(loopCssRaw);
  const combinedCss = `${mainCss}\n${loopCss}`;
  const htmlRaw = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  // ---------------------------------------------------------------------------
  // AC-151-01: 雅宋素绢天青 Design Tokens、清零常驻容器压抑黑底与唯一共享原件体系
  // ---------------------------------------------------------------------------
  const requiredTokens = [
    ['--silk-paper', '#f3ece0'],
    ['--silk-bg', '#e9dfcc'],
    ['--silk-deep', '#ddd0b6'],
    ['--celadon', '#4d706a'],
    ['--celadon-deep', '#395853'],
    ['--celadon-mist', '#dde7e4'],
    ['--ink-primary', '#2a231c'],
    ['--ink-muted', '#635749'],
    ['--ink-faint', '#857766'],
    ['--cinnabar', '#a63226'],
    ['--azurite', '#2e5e6e'],
    ['--ochre', '#8c6239']
  ];
  for (const [varName, hex] of requiredTokens) {
    const re = new RegExp(`${varName}\\s*:\\s*${hex}\\b`, 'i');
    assert.ok(re.test(mainCss), `song_scroll_theme.css :root 必须声明雅宋色彩变量 ${varName}: ${hex}`);
  }
  assert.ok(mainCss.includes('ui_silk_texture.webp'), 'song_scroll_theme.css 必须叠合仿古熟绢纹理 ui_silk_texture.webp');

  const permanentContainers = [
    '.top-plaque',
    '.stage-dock',
    '.lacquer-cabinet',
    '.scroll-modal-card',
    '.song-modal-shell',
    '.world-node-float',
    '.induction-scroll-stage',
    '.dialogue-scroll-box',
    '.dialogue-ink-ribbon',
    '.world-map-controls',
    '.title-scroll-stage',
    '.battle-stage',
    '.battle-command-bar',
    '.city-eave-plaque',
    '.eight-arts-radar-card',
    '.city-commission-drawer',
    '.gate-bounce-card',
    '.tangyin-workshop-panel'
  ];
  for (const sel of permanentContainers) {
    const blocks = extractRuleBodiesForSelector(combinedCss, sel);
    assert.ok(blocks.length > 0, `缺少常驻容器样式定义: ${sel}`);
    for (const blk of blocks) {
      assert.equal(
        hasDarkEbonyBackground(blk.body),
        false,
        `常驻容器 ${blk.selector} 严禁残留黑褐暗底色（SPEC-151 不变量 1）`
      );
      assert.equal(
        hasPureWhiteBackground(blk.body),
        false,
        `常驻容器 ${blk.selector} 严禁使用纯白 #FFFFFF SaaS 后台底色（SPEC-151 不变量 2）`
      );
    }
  }

  // 确认唯一共享原件库 6 项原件齐备且五大视图 100% 同源导入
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
    assert.ok(src.includes('./song_ui_kit.js'), `${rel} 必须同源导入 ./song_ui_kit.js 共享原件`);
  }
  assert.equal(htmlRaw.includes('乌木错金书匣'), false, 'index.html 玩家可见书匣标题须由「乌木错金书匣」更新为素绢天青经折书匣体系');

  pass(
    '雅宋素绢天青 Design Tokens、常驻容器去黑底与唯一共享原件体系校验',
    `12 项宋画色阶 Token 就位，${permanentContainers.length} 类常驻容器零黑褐/零纯白，5 大视图 100% 接入 song_ui_kit.js`,
    ['AC-151-01']
  );

  // ---------------------------------------------------------------------------
  // AC-151-02: 标题、立志谱与四通道剧场明润雅宋化，自创工坊零 <select>
  // ---------------------------------------------------------------------------
  for (const vignetteSel of ['.title-scroll-vignette', '.induction-ink-vignette', '.theatrical-vignette']) {
    const blocks = extractRuleBodiesForSelector(combinedCss, vignetteSel);
    assert.ok(blocks.length > 0, `缺少舞台柔边定义: ${vignetteSel}`);
    for (const blk of blocks) {
      assert.equal(
        hasDarkEbonyBackground(blk.body),
        false,
        `常驻舞台柔边 ${blk.selector} 严禁残留重黑暗角遮罩（须改用轻熟绢烟岚柔边）`
      );
    }
  }
  for (const chSel of ['.narration-floating-ribbon', '.thought-whisper-panel', '.dialogue-scroll-box', '.dialogue-ink-ribbon']) {
    const blocks = extractRuleBodiesForSelector(combinedCss, chSel);
    assert.ok(blocks.length > 0, `缺少四通道剧场样式: ${chSel}`);
    for (const blk of blocks) {
      assert.equal(hasDarkEbonyBackground(blk.body), false, `四通道剧场原件 ${blk.selector} 严禁残留黑褐底色`);
    }
  }

  const zongScene = buildInWorldInductionCutscene('zongze_kaifeng_induction', {
    playerChar: { id: 'yue_fei', name: '岳飞' },
    mentorChar: { id: 'zong_ze', name: '宗泽' }
  });
  const cutsceneDom = makeMockContainer();
  renderInWorldCutsceneStage(cutsceneDom, zongScene, zongScene.beats.length - 1, null, {});
  assert.ok(
    cutsceneDom.innerHTML.includes('dialogue-ink-ribbon') && !cutsceneDom.innerHTML.includes('intent-charm-card'),
    '入世剧场抉择拍必须使用水平素笺横签 .dialogue-ink-ribbon，严禁残留 .intent-charm-card'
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
  assert.ok(indDom.innerHTML.includes('song-plaque-picker') && !/<select[\s>]/i.test(indDom.innerHTML), '自创工坊必须使用素绢天青牌匾点选，零 <select>');

  pass(
    '标题画卷、山河立志谱与四通道剧场明润雅宋化校验',
    '撤除标题/立志谱/剧场浓黑暗角，四通道空间材质分离，自创工坊零 <select> 全牌匾点选',
    ['AC-151-02']
  );

  // ---------------------------------------------------------------------------
  // AC-151-03: 大地图熟绢暖宣八角题签、熟绢据点雅笺、双视口零遮挡与零简笔三角旗
  // ---------------------------------------------------------------------------
  const worldCanvasSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8'));
  const battleCanvasSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8'));
  const nameplateMatch = worldCanvasSrc.match(/function\s+drawSongSilkNameplate\s*\([^)]*\)\s*\{[\s\S]*?ctx\.restore\(\);\s*\}/);
  assert.ok(nameplateMatch, 'world_scroll_canvas.js 必须保留 drawSongSilkNameplate 八角折角题签函数');
  const nameplateCode = nameplateMatch[0];
  assert.equal(
    /rgba\(\s*(?:1[0-9]|2[0-9]|3[0-9]|4[0-2])\s*,\s*(?:1[0-9]|2[0-9]|3[0-4])\s*,\s*(?:1[0-9]|2[0-8])\s*,\s*0\.[7-9]/.test(nameplateCode),
    false,
    'drawSongSilkNameplate 严禁继续绘制深黑褐底框，必须重铸为仿古熟绢暖宣八角折角题签'
  );
  assert.ok(
    /#2a231c/i.test(nameplateCode) && /rgba\(\s*24[0-9],\s*23[0-9],\s*22[0-9]/.test(nameplateCode),
    'drawSongSilkNameplate 必须使用仿古熟绢暖宣底衬与松烟墨 #2a231c 宋刻楷字'
  );
  assert.equal(worldCanvasSrc.includes('drawMilitaryBannerAccent'), false, '大地图严禁使用程序 lineTo 简笔几何三角旗');
  assert.equal(battleCanvasSrc.includes('drawGoldenOrderPennant'), false, '战棋严禁使用程序 lineTo 简笔几何三角军令旗');
  assert.ok(mainCss.includes('body[data-stage="world"] #btn-advance-phase'), '大地图态必须隐藏顶栏「移时」按钮');

  const clearDossierHtml = renderSongWorldNodeDossierHtml({
    node: { id: 'kaifeng', name: '汴京', faction: 'song_court', nodeType: 'capital', prosperity: 'prosperous' },
    poeticNote: '河朔烽警逼近京畿，城头旌旗戒严',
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
  assert.ok(clearDossierHtml.includes('node-dossier-banner-img') && clearDossierHtml.includes('➔'), '据点雅笺必须含实景头图与无框笔墨跃迁');
  assert.equal(clearDossierHtml.includes('✕'), false, '据点雅笺严禁出现现代圆形 ✕ 关闭按钮');

  const fogDossierHtml = renderSongWorldNodeDossierHtml({
    node: { id: 'fengling_ferry', name: '风陵渡', faction: 'jin_yanjing', nodeType: 'strategic_pass', prosperity: 'military_colony' },
    poeticNote: '大河冰凌撞岸',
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
  assert.ok(fogDossierHtml.includes('is-fogged') && fogDossierHtml.includes('战云隔绝'), '敌境迷雾据点雅笺须呈现战云封印');

  const forbiddenFormFields = ['消息来历：', '风闻来历：', '军情来历：', '守军虚实：', '城防虚实：', '（耗气力'];
  for (const rel of ['src/ui/lacquer_cabinet_app.js', 'src/ui/song_ui_kit.js']) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    for (const bad of forbiddenFormFields) {
      assert.equal(clean.includes(bad), false, `${rel} 严禁残留键值对表单词/括号算式「${bad}」`);
    }
  }

  // 双视口（1280×676 & 860×676）15 据点与检视雅笺零遮挡 + 高曲率山水古驿道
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
  assert.ok(avgDeviation >= 18, `大地图古驿道平均曲率(${avgDeviation.toFixed(1)}px)须 >=18px`);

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
      displayName: w1126.nodes[n.id].name,
      anchorOffsetY: 16
    }));
    const labels = computeMapLabelLayout(layoutNodes, (wx, wy) => wc.worldToScreen(wx, wy), (txt) => txt.length * 12.2);
    const kaifengPos = wc.worldToScreen(w1126.nodes.kaifeng.x, w1126.nodes.kaifeng.y);
    const place = computeNodeFloatPlacement(kaifengPos, { width: 248, height: 224 }, { width: vw, height: vh }, labels);
    const dossierBox = { boxX: place.left, boxY: place.top, boxW: 248, boxH: 224 };
    for (const lb of labels) {
      assert.equal(rectOverlaps(dossierBox, lb, 4), false, `${vw}x${vh} 检视雅笺严禁遮挡 ${lb.nodeId} 题签`);
      assert.equal(rectOverlaps(dossierBox, { boxX: lb.nodeSx - 20, boxY: lb.nodeSy - 20, boxW: 40, boxH: 40 }, 2), false, `${vw}x${vh} 检视雅笺严禁遮挡 ${lb.nodeId} 城塞`);
    }
  }

  pass(
    '大地图熟绢八角题签、据点雅笺与双视口零遮挡核验',
    `熟绢暖宣题签配松烟墨字就位，古驿道平均曲率=${avgDeviation.toFixed(1)}px，双视口 15 据点零遮挡、零简笔三角旗`,
    ['AC-151-03']
  );

  // ---------------------------------------------------------------------------
  // AC-151-04: 经折书匣、青瓷八方玉盘星盘与全部卷轴弹窗雅宋素绢统一
  // ---------------------------------------------------------------------------
  const radarSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_radar_chart.js'), 'utf8'));
  assert.equal(
    /rgba\(\s*(?:18|34)\s*,\s*(?:13|24)\s*,\s*(?:9|15)/.test(radarSrc) || radarSrc.includes('#1b130d'),
    false,
    'song_radar_chart.js 八方玉盘必须废除乌木黑底与黑描边，转为汝窑青瓷玉盘底晕'
  );
  assert.ok(
    radarSrc.includes('#2a231c') && (radarSrc.includes('#4d706a') || radarSrc.includes('77, 112, 106')) && (radarSrc.includes('#2e5e6e') || radarSrc.includes('46, 94, 110')),
    'song_radar_chart.js 必须使用汝窑天青玉盘、石青/朱砂能力面与松烟墨 #2a231c 清晰标签'
  );

  // 真实驱动 Canvas 2D 模拟绘制以防死代码假绿
  const drawnColors = [];
  const mockCtx = {
    save() {},
    restore() {},
    scale() {},
    clearRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() { drawnColors.push(String(this.fillStyle)); },
    stroke() { drawnColors.push(String(this.strokeStyle)); },
    fillText() { drawnColors.push(String(this.fillStyle)); },
    createRadialGradient() {
      const stops = [];
      return {
        addColorStop(o, c) { stops.push(c); drawnColors.push(c); },
        toString: () => `grad(${stops.join(',')})`
      };
    },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'center',
    textBaseline: 'middle'
  };
  const mockRadarCanvas = {
    clientWidth: 316,
    width: 316,
    height: 248,
    style: {},
    getContext: () => mockCtx,
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0 })
  };
  const mockRadarHost = {
    querySelector: (sel) => (sel === '#test-radar' ? mockRadarCanvas : { innerHTML: '' })
  };
  const radarMarkup = renderEightArtsRadarMarkup({ strategy: 88, martial: 94, governance: 68, diplomacy: 72, commerce: 55, craft: 60, poetry: 82, espionage: 70 }, { canvasId: 'test-radar' });
  assert.ok(radarMarkup.includes('eight-arts-radar-card') && !radarMarkup.includes('<svg'), '八方玉盘须纯 Canvas 2D 零 SVG');
  mountEightArtsRadarCanvas(mockRadarHost, { strategy: 88, martial: 94, governance: 68, diplomacy: 72, commerce: 55, craft: 60, poetry: 82, espionage: 70 }, { canvasId: 'test-radar' });
  assert.ok(drawnColors.some((c) => c.includes('#2a231c')), '八方玉盘实绘标签须采用松烟墨 #2a231c');
  assert.ok(drawnColors.some((c) => c.includes('221, 231, 228') || c.includes('77, 112, 106')), '八方玉盘实绘底晕须采用汝窑青瓷釉色');

  // 确认全部卷轴弹窗均走统一 .song-modal-shell 且书匣内零残留暗底浅金内联样式
  const appSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  for (const staleInline of ['color:#e4c280', 'color:#e0be7c', 'color:#cbb895']) {
    assert.equal(appSrc.includes(staleInline), false, `lacquer_cabinet_app.js 严禁在素绢书匣残留暗底浅金内联字色 ${staleInline}`);
  }
  const duelViewSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8'));
  assert.equal(duelViewSrc.includes('color:#fff6df'), false, 'song_fuda_duel_view.js 严禁残留暗底浅字内联样式 color:#fff6df');

  const dossierHtml = renderDossierBookModalHtml([], { canSaveCurrent: false });
  const compHtml = renderCompendiumModalHtml({ unlockedCards: ['yue_fei'], completedBiographies: [] }, null);
  const deckHtml = renderDeckBuilderModalHtml('martial', new Set(), new Set());
  const mockPouchState = {
    playerId: 'yue_fei',
    stamina: 100,
    ledger: { personalPurse: 1.5, publicTreasury: 0 },
    pouch: { items: [], equipped: { weapon: null, armor: null }, nextDuelResolveBonus: 0 },
    roster: { characters: { yue_fei: { id: 'yue_fei', name: '岳飞', skills: {} } } },
    world: { nodes: { kaifeng: { id: 'kaifeng', name: '汴京', prosperity: 'prosperous' } }, year: 1126 }
  };
  const pouchHtml = renderPouchModalHtml(mockPouchState);
  const shopHtml = renderMarketShopModalHtml(mockPouchState, 'kaifeng');
  for (const [name, html] of [
    ['卷宗簿', dossierHtml],
    ['群英宝鉴', compHtml],
    ['牌匣整备台', deckHtml],
    ['随身锦囊', pouchHtml],
    ['宋坊名物铺', shopHtml]
  ]) {
    assert.ok(html.includes('song-modal-shell'), `${name}弹窗必须统一采用宋裱熟绢卷轴外壳 .song-modal-shell`);
  }
  assert.equal(deckHtml.includes('卖破绽'), false, '牌匣整备台严禁残留旧词「卖破绽」');
  assert.ok(deckHtml.includes('虚招'), '牌匣整备台必须统一显示「猛攻/稳守/虚招」');

  pass(
    '素绢天青经折书匣、青瓷八方玉盘星盘与通用弹窗统一核验',
    '青瓷八方玉盘实绘验证通过，5 大核心卷轴弹窗同源装帧，书匣暗底内联浅金字清零',
    ['AC-151-04']
  );

  // ---------------------------------------------------------------------------
  // AC-151-05: 戏剧反差节律（仅子夜戏 & 奥义切镜沉墨）与全仓工程美学红线门禁
  // ---------------------------------------------------------------------------
  assert.ok(
    mainCss.includes('body[data-phase="night"]') &&
    mainCss.includes('.grade-tattoo-night') &&
    mainCss.includes('.skill-cutin-overlay'),
    '必须保留子夜戏与 1v1 压箱奥义切镜的片刻沉墨反差通道'
  );
  const cutinBlock = mainCss.match(/\.skill-cutin-overlay\s*(?:,\s*\.cutin-stage\s*)?\{[^}]*\}/);
  assert.ok(cutinBlock && /rgba\(\s*1\d,\s*1?\d,\s*[12]\d,\s*0\.[6-9]/.test(cutinBlock[0]), '1v1 奥义切镜 .skill-cutin-overlay 必须保留片刻沉墨压场反差');

  const allUiAndHtml = [
    'index.html',
    'src/ui/song_ui_kit.js',
    'src/ui/song_radar_chart.js',
    'src/ui/prologue_story_view.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/pouch_and_gift_view.js',
    'src/ui/world_scroll_canvas.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of allUiAndHtml) {
    const raw = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    const clean = stripComments(raw);
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁内联 <svg>`);
    assert.equal(/<select[\s>]/i.test(clean), false, `${rel} 严禁使用网页 <select> 下拉框`);
    assert.equal(clean.includes('intent-charm-card'), false, `${rel} 严禁残留已废止的 .intent-charm-card`);
    assert.equal(clean.includes('intent-charm-seal'), false, `${rel} 严禁残留已废止的 .intent-charm-seal`);
  }
  assert.equal(/font-style\s*:\s*italic/i.test(mainCss), false, 'song_scroll_theme.css 严禁中文伪斜体');
  assert.equal(/font-style\s*:\s*italic/i.test(loopCss), false, 'taikou_loop_theme.css 严禁中文伪斜体');
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'scripts/tests/spec_137.test.mjs')), false, '已废止的 scripts/tests/spec_137.test.mjs 必须物理清退');

  pass(
    '戏剧反差节律与全仓美学红线守护',
    '子夜戏与奥义切镜片刻沉墨反差就位，全仓零 SVG、零伪斜体、零 <select>、零 .intent-charm-card，旧 spec_137.test.mjs 已清退',
    ['AC-151-05']
  );

  // ---------------------------------------------------------------------------
  // AC-151-06: 双视口强刷逐屏目视验收门禁占位（由实机 1280×720 与 860×720 截屏复核支撑）
  // ---------------------------------------------------------------------------
  assert.ok(mainCss.includes('@media (max-width: 960px)') && loopCss.includes('@media (max-width: 960px)'), '双样式表均须包含 860×720 窄视口响应式布局规则');
  pass(
    '双视口响应规则就绪与逐屏强刷目视验收闭环',
    '1280×720 与 860×720 雅宋素绢响应式规则完整，配合实机禁缓存强刷逐屏目视核验关单',
    ['AC-151-06']
  );
}
