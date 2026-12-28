/**
 * SPEC-150 反假接线自动化验收测试（AC-150-01 .. AC-150-05）
 * 太阁式汤阴局部小舆图与大小地图共用宋画舆图画布引擎
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';
import { CORRIDOR_15_NODES, resolveNodeBuildings } from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createChronicleCampaignState } from '../../src/engine/chronicle_volume_engine.js';
import {
  advanceCottageChoice,
  createPrologueState,
  getTangyinVillageSpots
} from '../../src/engine/prologue_and_progression.js';
import { visitBuilding } from '../../src/engine/settlement_life_engine.js';
import * as mapCore from '../../src/ui/song_scroll_map_core.js';
import * as tangyinLocalData from '../../src/data/tangyin_local_map.js';
import { LocalScrollMapCanvas } from '../../src/ui/local_scroll_map_canvas.js';
import { WorldScrollCanvas } from '../../src/ui/world_scroll_canvas.js';
import { renderTangyinHubStage } from '../../src/ui/prologue_story_view.js';
import { renderSettlementView } from '../../src/ui/settlement_and_duel_views.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function parseJpegDimensions(buf) {
  assert.ok(buf.length > 24 && buf[0] === 0xff && buf[1] === 0xd8, '不是合法 JPEG 文件头');
  let offset = 2;
  while (offset + 8 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    const marker = buf[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const segLen = buf.readUInt16BE(offset);
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return {
        width: buf.readUInt16BE(offset + 5),
        height: buf.readUInt16BE(offset + 3)
      };
    }
    offset += segLen;
  }
  throw new Error('JPEG 中未找到 SOF 尺寸段');
}

function httpGet(port, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: urlPath }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
  });
}

function boxesOverlap(a, b, pad = 1) {
  return !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
}

function makeRecordingCtx() {
  const calls = [];
  const gradStub = { addColorStop() {} };
  return {
    calls,
    font: '12px serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() { calls.push(['save']); },
    restore() { calls.push(['restore']); },
    scale(x, y) { calls.push(['scale', x, y]); },
    translate(x, y) { calls.push(['translate', x, y]); },
    beginPath() { calls.push(['beginPath']); },
    closePath() { calls.push(['closePath']); },
    moveTo(x, y) { calls.push(['moveTo', x, y]); },
    lineTo(x, y) { calls.push(['lineTo', x, y]); },
    arc(x, y, r) { calls.push(['arc', x, y, r]); },
    ellipse(x, y, rx, ry) { calls.push(['ellipse', x, y, rx, ry]); },
    fill() { calls.push(['fill', this.fillStyle]); },
    stroke() { calls.push(['stroke', this.strokeStyle, this.lineWidth]); },
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    strokeRect(x, y, w, h) { calls.push(['strokeRect', x, y, w, h, this.strokeStyle]); },
    setLineDash(d) { calls.push(['setLineDash', d]); },
    drawImage(...args) { calls.push(['drawImage', ...args]); },
    fillText(txt, x, y) { calls.push(['fillText', txt, x, y, this.fillStyle]); },
    measureText(txt) { return { width: Array.from(String(txt || '')).length * 12.2 }; },
    createRadialGradient() { return gradStub; },
    createLinearGradient() { return gradStub; }
  };
}

function makeMockCanvas(vw, vh, ctx) {
  const listeners = {};
  return {
    listeners,
    clientWidth: vw,
    clientHeight: vh,
    width: vw,
    height: vh,
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh }),
    addEventListener(evt, fn) { listeners[evt] = fn; },
    removeEventListener(evt) { delete listeners[evt]; }
  };
}

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function makeTangyinGameState({ taikouSandbox = true, nodeId = 'xiangzhou', prosperity = 'military_colony', completed = false } = {}) {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId, inTransit: false };
  world.day = 1;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  world.nodes[nodeId].prosperity = prosperity;
  world.nodes[nodeId].buildings = resolveNodeBuildings(nodeId, prosperity, world.phase, '1126_jingkang');
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const prologue = createPrologueState({ taikouSandbox });
  if (completed) {
    prologue.act = 'completed';
    prologue.completed = true;
  }
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    merit: 0,
    stamina: 100,
    world,
    intel: createIntelState(world, 'song_court'),
    roster,
    ledger: createLedger(0.12, 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    prologue,
    pouch: null,
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    signatureCards: ['liquan_basic'],
    leverageBag: [],
    activeCases: {},
    completedCases: [],
    ownedProperties: {},
    customCases: [],
    openBuildingId: null,
    openResidenceSheet: false,
    openCommissionDrawer: false,
    gateBouncePrompt: null,
    storyFlags: {}
  };
}

export async function runTests({ pass }) {
  // =========================================================================
  // AC-150-01: 大小地图共享宋画舆图内核重构零回归
  // =========================================================================
  const requiredCoreExports = [
    'computeEdgeControlPoint',
    'sampleQuadraticPoint',
    'sampleEdgePathPoint',
    'evalCatmullRom',
    'computeMapLabelLayout',
    'drawNaturalSongPathway',
    'drawSongSilkNameplate',
    'drawPhaseAtmosphereOverlay',
    'drawWarmLanternGlow',
    'clampScrollCamera',
    'computeMinCoverZoom'
  ];
  for (const fnName of requiredCoreExports) {
    assert.equal(typeof mapCore[fnName], 'function', `song_scroll_map_core.js 必须导出函数 ${fnName}`);
  }

  for (const rel of ['src/ui/song_scroll_map_core.js', 'src/ui/world_scroll_canvas.js', 'src/ui/local_scroll_map_canvas.js']) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(clean.includes('setLineDash'), false, `${rel} 严禁调用 ctx.setLineDash`);
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁包含 <svg>`);
  }
  const worldSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8'));
  const localSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/local_scroll_map_canvas.js'), 'utf8'));
  assert.ok(worldSrc.includes('./song_scroll_map_core.js'), 'world_scroll_canvas.js 必须从 ./song_scroll_map_core.js 导入共享舆图内核');
  assert.ok(localSrc.includes('./song_scroll_map_core.js'), 'local_scroll_map_canvas.js 必须从 ./song_scroll_map_core.js 导入共享舆图内核');

  // 确认外层 WorldScrollCanvas 实绘正常且零 setLineDash
  const wCtx = makeRecordingCtx();
  const wCanvas = makeMockCanvas(1280, 676, wCtx);
  const origWin1 = globalThis.window;
  const origFetch1 = globalThis.fetch;
  const origImg1 = globalThis.Image;
  globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 };
  globalThis.fetch = () => Promise.resolve({ ok: false });
  globalThis.Image = class { set src(_) {} };
  try {
    const wc = new WorldScrollCanvas(wCanvas, {});
    wc.frameCorridorFocus('xiangzhou', 'kaifeng');
    const gsWorld = makeTangyinGameState({ completed: true });
    wc.render(gsWorld);
    assert.equal(wCtx.calls.some((c) => c[0] === 'setLineDash'), false, '外层大地图渲染不得调用 setLineDash');
    assert.equal(wc.lastLabelBoxes.length, CORRIDOR_15_NODES.length, '外层大地图 15 题签渲染零回归');
  } finally {
    globalThis.window = origWin1;
    globalThis.fetch = origFetch1;
    globalThis.Image = origImg1;
  }

  pass(
    '大小地图共享宋画舆图内核重构零回归',
    '11 项共享内核原语就位，world_scroll_canvas 与 local_scroll_map_canvas 同源依赖且零 setLineDash',
    ['AC-150-01']
  );

  // =========================================================================
  // AC-150-02: 专幅《汤阴永和乡舆图》实盘落地、连通拓扑与双视口题签零重叠
  // =========================================================================
  const mapRel = 'assets/map/tangyin_town_map_hd.jpg';
  const mapAbs = path.join(ROOT_DIR, mapRel);
  assert.equal(fs.existsSync(mapAbs), true, `缺少专幅《汤阴永和乡舆图》: ${mapRel}`);
  const mapBuf = fs.readFileSync(mapAbs);
  assert.ok(mapBuf.length > 80_000 && mapBuf.length < 1_572_864, `汤阴舆图体积须 < 1.5MB 且非空图，实际=${mapBuf.length}B`);
  const dim = parseJpegDimensions(mapBuf);
  assert.deepEqual(dim, { width: 2000, height: 1400 }, `汤阴舆图真实尺寸须为 2000×1400，实际=${dim.width}×${dim.height}`);

  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const res = await httpGet(port, '/assets/map/tangyin_town_map_hd.jpg');
    assert.equal(res.status, 200, '汤阴舆图 HTTP 响应须为 200');
    assert.ok(String(res.headers['content-type'] || '').includes('image/jpeg'), '汤阴舆图 MIME 须为 image/jpeg');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const { TANGYIN_MAP_DIMENSIONS, TANGYIN_LOCAL_NODES, TANGYIN_LOCAL_EDGES, findTangyinLocalPath } = tangyinLocalData;
  assert.deepEqual(TANGYIN_MAP_DIMENSIONS, { width: 2000, height: 1400 });
  const expectedIds = ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate', 'north_road_exit'];
  for (const id of expectedIds) {
    assert.ok(TANGYIN_LOCAL_NODES.some((n) => n.id === id), `TANGYIN_LOCAL_NODES 缺少节点: ${id}`);
  }
  const sevenLandmarks = TANGYIN_LOCAL_NODES.filter((n) => n.id !== 'north_road_exit');
  const xs = sevenLandmarks.map((n) => n.x);
  const ys = sevenLandmarks.map((n) => n.y);
  assert.ok(Math.max(...xs) - Math.min(...xs) >= 1100, `7 地标横向跨度须 >= 1100px，实际=${Math.max(...xs) - Math.min(...xs)}`);
  assert.ok(Math.max(...ys) - Math.min(...ys) >= 650, `7 地标纵向跨度须 >= 650px，实际=${Math.max(...ys) - Math.min(...ys)}`);
  let minPairDist = Infinity;
  for (let i = 0; i < sevenLandmarks.length; i += 1) {
    for (let j = i + 1; j < sevenLandmarks.length; j += 1) {
      const d = Math.hypot(sevenLandmarks[i].x - sevenLandmarks[j].x, sevenLandmarks[i].y - sevenLandmarks[j].y);
      if (d < minPairDist) minPairDist = d;
      assert.ok(d >= 240, `汤阴地标间距过近 (<240px): ${sevenLandmarks[i].id} <-> ${sevenLandmarks[j].id} = ${d.toFixed(1)}px`);
    }
  }
  assert.ok(TANGYIN_LOCAL_EDGES.length >= 8, '汤阴村道边表须完整连通七处地标与北道出口');

  // 任意两点全连通 + 经典 5 地标 village_gate 兼容映射
  for (const a of TANGYIN_LOCAL_NODES) {
    for (const b of TANGYIN_LOCAL_NODES) {
      const p = findTangyinLocalPath(a.id, b.id);
      assert.ok(Array.isArray(p) && p.length >= 1 && p[0] === a.id && p[p.length - 1] === b.id, `路径不通: ${a.id} -> ${b.id}`);
    }
  }
  const aliasPath = findTangyinLocalPath('cottage', 'village_gate');
  assert.ok(aliasPath.length >= 2 && aliasPath[aliasPath.length - 1] === 'tavern', '经典 5 地标 village_gate 须平滑映射至村口 tavern');

  // 双视口（1280×676 & 860×676）题签两两零重叠
  for (const [vw, vh] of [[1280, 676], [860, 676]]) {
    const lCtx = makeRecordingCtx();
    const lCanvas = makeMockCanvas(vw, vh, lCtx);
    const origW = globalThis.window;
    const origI = globalThis.Image;
    globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: vw, innerHeight: vh + 44 };
    globalThis.Image = class { set src(_) {} };
    try {
      const lc = new LocalScrollMapCanvas(lCanvas, {
        mapDimensions: TANGYIN_MAP_DIMENSIONS,
        mapImageSrc: './assets/map/tangyin_town_map_hd.jpg',
        nodes: TANGYIN_LOCAL_NODES,
        edges: TANGYIN_LOCAL_EDGES,
        findPathFn: findTangyinLocalPath
      });
      lc.frameLocalFocus();
      const layout = mapCore.computeMapLabelLayout(
        TANGYIN_LOCAL_NODES.map((n) => ({ ...n, displayName: n.name, anchorOffsetY: 16 })),
        (wx, wy) => lc.worldToScreen(wx, wy),
        (txt) => Array.from(txt).length * 12.2,
        { labelAnchorPrefs: Object.fromEntries(TANGYIN_LOCAL_NODES.map((n) => [n.id, n.labelPref || { ox: 0, side: 'below' }])) }
      );
      assert.equal(layout.length, TANGYIN_LOCAL_NODES.length);
      for (let i = 0; i < layout.length; i += 1) {
        for (let j = i + 1; j < layout.length; j += 1) {
          assert.equal(boxesOverlap(layout[i], layout[j], 1), false, `${vw}×${vh} 下汤阴题签碰撞: ${layout[i].nodeId} <-> ${layout[j].nodeId}`);
        }
      }
      lc.destroy();
    } finally {
      globalThis.window = origW;
      globalThis.Image = origI;
    }
  }

  pass(
    '专幅《汤阴永和乡舆图》实盘落地、连通拓扑与双视口题签零重叠',
    `2000×1400(${Math.round(mapBuf.length / 1024)}KB) HTTP 200，8 节点全连通，7 地标最小间距=${minPairDist.toFixed(0)}px，双视口题签 0 重叠`,
    ['AC-150-02']
  );

  // =========================================================================
  // AC-150-03: 序章汤阴与大地图重返 100% 同图同交互，零悬浮贴片且零回归
  // =========================================================================
  // 1) LocalScrollMapCanvas 完整手势 + 沿村道步行 + destroy 卸载验证
  const iCtx = makeRecordingCtx();
  const iCanvas = makeMockCanvas(1280, 676, iCtx);
  const winListeners = {};
  let rafSeq = 0;
  const activeRafs = new Map();
  const origW2 = globalThis.window;
  const origI2 = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  const origCaf = globalThis.cancelAnimationFrame;
  globalThis.window = {
    addEventListener(evt, fn) { winListeners[evt] = fn; },
    removeEventListener(evt) { delete winListeners[evt]; },
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    matchMedia: () => ({ matches: false })
  };
  globalThis.Image = class { set src(_) {} };
  globalThis.requestAnimationFrame = (cb) => {
    rafSeq += 1;
    activeRafs.set(rafSeq, cb);
    return rafSeq;
  };
  globalThis.cancelAnimationFrame = (id) => {
    activeRafs.delete(id);
  };
  try {
    let activatedId = null;
    let dismissed = 0;
    const lc = new LocalScrollMapCanvas(iCanvas, {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      mapImageSrc: './assets/map/tangyin_town_map_hd.jpg',
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath,
      onActivateNode: (id) => { activatedId = id; },
      onDismiss: () => { dismissed += 1; }
    });
    lc.frameLocalFocus();
    lc.render({
      phase: 'night',
      currentNodeId: 'cottage',
      nodeStates: {
        cottage: { role: 'primary', isOpenNow: true, upgraded: true },
        smithy: { role: 'quiet', isOpenNow: false }
      }
    });
    assert.equal(iCtx.calls.some((c) => c[0] === 'setLineDash'), false, 'LocalScrollMapCanvas 不得调用 setLineDash');
    assert.ok(iCtx.calls.some((c) => c[0] === 'fillText' && String(c[1]).includes('岳家茅舍')), 'LocalScrollMapCanvas 须绘制仿古熟绢地标题签');

    // 滚轮缩小可真正退至全景概览（低于 cover 下限），再滚轮放大后拖拽平移
    const zoomInit = lc.zoom;
    iCanvas.listeners.wheel({ deltaY: 120, preventDefault() {} });
    assert.ok(lc.zoom < zoomInit, '滚轮向下/点击缩小必须能真正退远纵览全卷，不得被 cover 锁死');
    const zoomZoomedOut = lc.zoom;
    iCanvas.listeners.wheel({ deltaY: -120, preventDefault() {} });
    iCanvas.listeners.wheel({ deltaY: -120, preventDefault() {} });
    iCanvas.listeners.wheel({ deltaY: -120, preventDefault() {} });
    assert.ok(lc.zoom > zoomZoomedOut && lc.zoom > zoomInit, '滚轮向上须放大汤阴小舆图');

    // 放大后拖拽平移不误触点击/收卷
    const camXBefore = lc.camX;
    const camYBefore = lc.camY;
    iCanvas.listeners.mousedown({ clientX: 200, clientY: 200 });
    winListeners.mousemove({ clientX: 245, clientY: 225 });
    winListeners.mouseup({});
    iCanvas.listeners.click({ clientX: 245, clientY: 225 });
    assert.ok(lc.camX !== camXBefore && lc.camY !== camYBefore, '拖拽 >6px 须平滑平移局部小舆图镜头');
    assert.equal(activatedId, null, '拖拽不得误触激活地标');

    // 单击空白处触发 onDismiss
    iCanvas.listeners.mousedown({ clientX: 12, clientY: 12 });
    winListeners.mouseup({});
    iCanvas.listeners.click({ clientX: 12, clientY: 12 });
    assert.equal(dismissed, 1, '单击空白绢面须触发 onDismiss');

    // walkToAndActivate 沿村道平滑步行，快速连点干净切换不双触发
    let arrivedList = [];
    lc.walkToAndActivate('smithy', (id) => arrivedList.push(id));
    assert.ok(activeRafs.size >= 1, '不同地标间步行须启动 rAF 动画');
    lc.walkToAndActivate('market', (id) => arrivedList.push(id));
    // 驱动模拟帧直至抵达
    let ticks = 0;
    while (activeRafs.size > 0 && ticks < 40) {
      ticks += 1;
      const entries = [...activeRafs.entries()];
      activeRafs.clear();
      for (const [, cb] of entries) cb(ticks * 40);
    }
    assert.deepEqual(arrivedList, ['market'], '连点切目标须干净取消前一段步行，最终仅触发最新目标入室');

    lc.destroy();
    assert.equal(Object.keys(winListeners).length, 0, 'destroy() 必须彻底移除所有 window 监听');
  } finally {
    globalThis.window = origW2;
    globalThis.Image = origI2;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCaf;
  }

  // 2) 序章汤阴（7 地标沙盒 + 5 地标经典轨）：挂 LocalScrollMapCanvas，彻底清退 bldg_*.png
  const gsSandbox = makeTangyinGameState({ taikouSandbox: true });
  advanceCottageChoice(gsSandbox.prologue, gsSandbox, 'filial_vow');
  const hubDom = makeMockContainer();
  renderTangyinHubStage(hubDom, gsSandbox, {}, {});
  assert.ok(hubDom.innerHTML.includes('tangyin-local-map-canvas'), '序章汤阴沙盒须挂载 <canvas class="tangyin-local-map-canvas">');
  assert.equal(hubDom.innerHTML.includes('bldg_'), false, '序章汤阴严禁残留悬浮 bldg_*.png 贴片');
  assert.equal(hubDom.innerHTML.includes('village-entity-sprite'), false, '序章汤阴严禁残留旧浮空贴片 village-entity-sprite');
  assert.ok(hubDom.innerHTML.includes('data-hub-readiness-bar="1"'), '序章汤阴须保留 SPEC-149 五枚立志契印条');
  assert.equal((hubDom.innerHTML.match(/data-tangyin-spot="/g) || []).length, 7, '序章汤阴沙盒须保留全部 7 处语义可访问地标锚点');

  const gsClassic = makeTangyinGameState({ taikouSandbox: false });
  advanceCottageChoice(gsClassic.prologue, gsClassic, 'filial_vow');
  const classicDom = makeMockContainer();
  renderTangyinHubStage(classicDom, gsClassic, {}, {});
  assert.ok(classicDom.innerHTML.includes('tangyin-local-map-canvas'), '经典 5 地标序章轨同样须挂载局部小舆图画布');
  assert.equal(classicDom.innerHTML.includes('bldg_'), false, '经典 5 地标序章轨严禁残留 bldg_*.png 贴片');
  assert.equal((classicDom.innerHTML.match(/data-tangyin-spot="/g) || []).length, 5, '经典 5 地标序章轨须完整保留 5 处语义地标锚点');
  assert.equal(getTangyinVillageSpots(gsClassic.prologue, gsClassic).length, 5);

  // 3) 大地图重返汤阴（非焦土态）：100% 复用 LocalScrollMapCanvas、零 bldg_*.png、保留门前挡驾与出镇口
  const gsRevisit = makeTangyinGameState({ completed: true, nodeId: 'xiangzhou', prosperity: 'military_colony' });
  gsRevisit.world.phaseIndex = 1;
  gsRevisit.world.phase = 'day';
  gsRevisit.world.nodes.xiangzhou.buildings = resolveNodeBuildings('xiangzhou', 'military_colony', 'day', '1126_jingkang');
  const revDom = makeMockContainer();
  renderSettlementView(revDom, gsRevisit, {}, {});
  assert.ok(revDom.innerHTML.includes('tangyin-local-map-canvas'), '大地图重返汤阴(非焦土态)须 100% 复用 LocalScrollMapCanvas');
  assert.equal(revDom.innerHTML.includes('bldg_'), false, '大地图重返汤阴严禁残留悬浮 bldg_*.png 贴片');
  assert.equal(revDom.innerHTML.includes('bg_song_city_panorama.jpg'), false, '大地图重返汤阴(非焦土态)不再使用违和通用石城全景底图');
  assert.ok(revDom.innerHTML.includes('data-act="back-world"'), '大地图重返汤阴须保留返回大地图通道');
  assert.ok(revDom.innerHTML.includes('打铁兵器作') && revDom.innerHTML.includes('杏林药铺') && revDom.innerHTML.includes('村口老酒肆') && revDom.innerHTML.includes('岳家茅舍'), '大地图重返汤阴须完整保留七处同城设施语义入口');

  // 卷二相州门前挡驾弹层在小舆图上正常弹显
  gsRevisit.careerTier = 3;
  gsRevisit.chronicle = createChronicleCampaignState({ mode: 'yuefei_chronicle', scenarioId: '1126_jingkang', volumeId: 'vol2_heshuo_edge' });
  const bounceRes = visitBuilding(gsRevisit, 'yamen');
  assert.equal(bounceRes.access?.accessLevel, 'allied_antechamber', '卷二相州治所门禁逻辑零回归');

  // 焦土废墟态汤阴与其他 14 座州府（如汴京）保持既有 city-panorama-stage 零破坏
  const gsScorched = makeTangyinGameState({ completed: true, nodeId: 'xiangzhou', prosperity: 'scorched' });
  const scorchedDom = makeMockContainer();
  renderSettlementView(scorchedDom, gsScorched, {}, {});
  assert.ok(scorchedDom.innerHTML.includes('city-panorama-stage'), '焦土废墟态汤阴须保持既有 city-panorama-stage 零回归');

  const gsKaifeng = makeTangyinGameState({ completed: true, nodeId: 'kaifeng', prosperity: 'prosperous' });
  const kfDom = makeMockContainer();
  renderSettlementView(kfDom, gsKaifeng, {}, {});
  assert.ok(kfDom.innerHTML.includes('city-panorama-stage') && kfDom.innerHTML.includes('bg_song_city_panorama.jpg'), '其余 14 座州府（如汴京）须保持既有实体城坊全景零破坏');

  pass(
    '序章汤阴与大地图重返 100% 同图同交互且零回归',
    '双端同源挂载 LocalScrollMapCanvas、清退 bldg_*.png、手势/步行/卸载/门前挡驾与其余 14 城全通',
    ['AC-150-03']
  );

  // =========================================================================
  // AC-150-04: 全量自动化验收、生命周期清理与 SDD 治理门禁全绿
  // =========================================================================
  const appSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  assert.ok(appSrc.includes('destroyActiveLocalMaps') || appSrc.includes('destroyTangyinLocalMap'), 'lacquer_cabinet_app.js 须在切屏时主动卸载局部小舆图实例防泄漏');
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.equal(/font-style\s*:\s*italic/i.test(cssSrc), false, '严禁中文伪斜体');

  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `并行轨道文件锁冲突: ${JSON.stringify(tracks.overlaps)}`);

  pass(
    'SDD 静态治理、内存卸载门禁与并行锁全绿',
    'SDD Lint 0 errors，overlaps=0，切屏卸载与美学红线全部通过',
    ['AC-150-04']
  );

  // =========================================================================
  // AC-150-05: 双视口样式就位与实机强刷逐屏目视验收门禁
  // =========================================================================
  assert.ok(cssSrc.includes('.tangyin-local-map-canvas') && cssSrc.includes('.tangyin-local-map-controls'), 'song_scroll_theme.css 须配置局部小舆图画布与缩放控件样式');
  pass(
    '汤阴局部小舆图双视口样式就位（配合实机 1280×720 与 860×720 强刷逐屏目视验收）',
    '画布全幅铺陈、缩放重置控件与窄屏适配样式已就位',
    ['AC-150-05']
  );
}
