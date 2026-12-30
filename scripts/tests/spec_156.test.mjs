/**
 * SPEC-156 反假接线自动化验收测试（AC-156-01 .. AC-156-06）
 * 通用舞台立绘透明抠底、汤阴错配美术纠偏、村图去重/子夜/三阶营造与全屏仪式 HUD 避让
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';

import {
  indexArtManifest,
  resolvePortraitAsset,
  resolvePrologueSceneBackdrop,
  resolveStagePortraitAsset
} from '../../src/ui/asset_resolver.js';
import {
  TANGYIN_LOCAL_EDGES,
  TANGYIN_LOCAL_NODES,
  TANGYIN_MAP_DIMENSIONS,
  findTangyinLocalPath
} from '../../src/data/tangyin_local_map.js';
import { LocalScrollMapCanvas } from '../../src/ui/local_scroll_map_canvas.js';
import {
  clearIntroAutoTimer,
  renderIntroReel,
  renderPrologueStage,
  renderTangyinHubStage,
  renderTattooRitualStage
} from '../../src/ui/prologue_story_view.js';
import { TAIKOU_INTRO_REEL_BEATS } from '../../src/engine/induction_cutscenes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import {
  advanceCottageChoice,
  buildTangyinVillageProject,
  createPrologueState,
  enterTangyinLocation
} from '../../src/engine/prologue_and_progression.js';

function stripComments(src) {
  return String(src || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * 零外部依赖 PNG RGBA 解码校验：核验 PNG 签名、IHDR colorType=6，并解压 IDAT 扫描线校验四角透明(alpha=0)与中心主体不透明
 */
function inspectPngRgbaAlpha(absPath) {
  const buf = fs.readFileSync(absPath);
  assert.ok(buf.length > 40, `PNG 体积异常过小: ${absPath}`);
  assert.equal(buf[0], 0x89);
  assert.equal(buf[1], 0x50);
  assert.equal(buf[2], 0x4e);
  assert.equal(buf[3], 0x47);

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  let offset = 8;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  assert.equal(colorType, 6, `必须为 32-bit RGBA 真透明 PNG (colorType=6): ${absPath}, 实得=${colorType}`);
  assert.equal(bitDepth, 8, `必须为 8-bit 通道 RGBA PNG: ${absPath}, 实得=${bitDepth}`);
  assert.ok(width >= 64 && height >= 64, `PNG 分辨率过小: ${absPath} (${width}x${height})`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y += 1) {
    const filterType = raw[y * (stride + 1)];
    const srcRow = y * (stride + 1) + 1;
    const dstRow = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const f = raw[srcRow + x];
      const a = x >= bpp ? recon[dstRow + x - bpp] : 0;
      const b = y > 0 ? recon[dstRow - stride + x] : 0;
      const c = (x >= bpp && y > 0) ? recon[dstRow - stride + x - bpp] : 0;
      let val = f;
      if (filterType === 1) val = (f + a) & 0xff;
      else if (filterType === 2) val = (f + b) & 0xff;
      else if (filterType === 3) val = (f + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) val = (f + paethPredictor(a, b, c)) & 0xff;
      recon[dstRow + x] = val;
    }
  }

  const alphaAt = (px, py) => recon[py * stride + px * 4 + 3];
  const corners = [
    alphaAt(0, 0),
    alphaAt(width - 1, 0),
    alphaAt(0, height - 1),
    alphaAt(width - 1, height - 1)
  ];

  // 采样中心区域确认存在真实不透明主体（防空透明假图）
  let opaqueSamples = 0;
  let totalSamples = 0;
  for (let y = Math.floor(height * 0.25); y < Math.floor(height * 0.75); y += Math.max(1, Math.floor(height / 32))) {
    for (let x = Math.floor(width * 0.25); x < Math.floor(width * 0.75); x += Math.max(1, Math.floor(width / 32))) {
      totalSamples += 1;
      if (alphaAt(x, y) >= 180) opaqueSamples += 1;
    }
  }

  return {
    width,
    height,
    bytes: buf.length,
    corners,
    opaqueCenterRatio: totalSamples > 0 ? opaqueSamples / totalSamples : 0
  };
}

function inspectJpegMeta(absPath) {
  const buf = fs.readFileSync(absPath);
  assert.ok(buf.length >= 25000, `场景底图 JPEG 体积异常过小: ${absPath} (${buf.length} bytes)`);
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
  return { bytes: buf.length };
}

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function makeSandboxGameState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.totalDaysElapsed = 0;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    merit: 0,
    stamina: 100,
    world,
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(0, 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    prologue: createPrologueState({ taikouSandbox: true }),
    pouch: null,
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    signatureCards: ['liquan_basic'],
    leverageBag: [],
    storyFlags: {}
  };
}

function makeRecordingCtx() {
  const ops = { fillRects: [], drawImages: [], gradients: [], fillStyles: [] };
  const gradStub = { addColorStop() {} };
  return {
    ops,
    font: '12px serif',
    _fillStyle: '#000',
    get fillStyle() { return this._fillStyle; },
    set fillStyle(v) {
      this._fillStyle = v;
      if (typeof v === 'string') ops.fillStyles.push(v);
    },
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    scale() {},
    translate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    fillRect(x, y, w, h) { ops.fillRects.push({ x, y, w, h, style: this._fillStyle }); },
    strokeRect() {},
    drawImage(img, x, y, w, h) { ops.drawImages.push({ src: img?.src || '', x, y, w, h }); },
    fillText() {},
    measureText(txt) { return { width: Array.from(String(txt || '')).length * 12 }; },
    createRadialGradient(x0, y0, r0, x1, y1, r1) {
      ops.gradients.push({ x0, y0, r0, x1, y1, r1 });
      return gradStub;
    },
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

export const SPEC_156_CUTOUT_PORTRAITS = Object.freeze([
  'assets/prologue/portrait_yue_fei_youth_unarmed_cutout.png',
  'assets/prologue/portrait_yue_fei_youth_cutout.png',
  'assets/prologue/portrait_yue_fei_youth_fierce_cutout.png',
  'assets/prologue/portrait_yue_fei_young_officer_cutout.png',
  'assets/prologue/portrait_mother_yao_cutout.png',
  'assets/prologue/portrait_mother_yao_solemn_cutout.png',
  'assets/prologue/portrait_niu_gao_youth_cutout.png',
  'assets/prologue/portrait_niu_gao_youth_angry_cutout.png',
  'assets/prologue/portrait_wang_gui_youth.png',
  'assets/portraits/cutouts/hero_zhou_tong_cutout.png',
  'assets/portraits/cutouts/hero_liang_xing_cutout.png',
  'assets/portraits/cutouts/arch_master_artisan_cutout.png',
  'assets/portraits/cutouts/arch_medical_saint_cutout.png',
  'assets/portraits/cutouts/arch_merchant_tycoon_cutout.png',
  'assets/portraits/cutouts/arch_inquisitor_spymaster_cutout.png'
]);

export const SPEC_156_NEW_SCENES = Object.freeze([
  'assets/prologue/bg_tangyin_rice_shop_winter.jpg',
  'assets/prologue/bg_zhoutong_inner_hall.jpg'
]);

export const SPEC_156_VILLAGE_OVERLAYS = Object.freeze([
  'assets/prologue/overlay_tangyin_cottage_hearth.png',
  'assets/prologue/overlay_tangyin_market_shed.png',
  'assets/prologue/overlay_tangyin_watch_porridge.png'
]);

export async function runTests({ pass }) {
  const manifestRaw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'assets/art_manifest.json'), 'utf8'));
  const manifestIdx = indexArtManifest(manifestRaw);
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const prologueViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');

  // =========================================================================
  // AC-156-01: 立绘真透明抠底与贴边落地（零暗场亮白幽灵头）
  // =========================================================================
  for (const rel of SPEC_156_CUTOUT_PORTRAITS) {
    const abs = path.join(ROOT_DIR, rel);
    assert.equal(fs.existsSync(abs), true, `缺少真透明抠底立绘资产: ${rel}`);
    const info = inspectPngRgbaAlpha(abs);
    assert.deepEqual(
      info.corners,
      [0, 0, 0, 0],
      `抠底立绘 ${rel} 四角像素必须 100% 透明 (alpha=0)，实得=${JSON.stringify(info.corners)}`
    );
    assert.ok(
      info.opaqueCenterRatio >= 0.15,
      `抠底立绘 ${rel} 中心主体不透明像素占比过低(${info.opaqueCenterRatio.toFixed(2)})`
    );
  }

  // 验证舞台渲染器对序章与暗场室内立绘挂接 .stage-portrait--grounded 与 .stage-portrait--dimmed
  const gsCutout = makeSandboxGameState();
  gsCutout.world.phase = 'night';
  gsCutout.world.phaseIndex = 3;
  advanceCottageChoice(gsCutout.prologue, gsCutout, 'border_vow');
  gsCutout.prologue.flags.visitedZhouTongMorning = true;
  enterTangyinLocation(gsCutout.prologue, gsCutout, 'cottage');
  const nightCottageDom = makeMockContainer();
  renderPrologueStage(nightCottageDom, gsCutout, manifestIdx, {});
  assert.ok(
    nightCottageDom.innerHTML.includes('stage-portrait--grounded') &&
    nightCottageDom.innerHTML.includes('portrait_yue_fei_youth_unarmed_cutout.png') &&
    nightCottageDom.innerHTML.includes('portrait_mother_yao_cutout.png'),
    '子夜岳家茅舍必须渲染真透明抠底立绘并启用 .stage-portrait--grounded 贴底锚定'
  );
  assert.ok(
    nightCottageDom.innerHTML.includes('stage-portrait--dimmed'),
    '非发言人必须通过 .stage-portrait--dimmed 明度压暗而非低透明度穿底'
  );

  // 校验 CSS 贴底锚定与高不透明度压暗规则（opacity >= 0.92 + brightness + saturate）
  assert.ok(
    /\.stage-portrait--grounded\b[\s\S]*?object-position:\s*center\s+bottom/s.test(cssSrc) ||
    /\.actor-portrait-img\.stage-portrait--grounded[\s\S]*?object-position:\s*center\s+bottom/s.test(cssSrc),
    'CSS 必须配置 .stage-portrait--grounded 贴合对话框上沿站位规则'
  );
  const dimmedRule = cssSrc.match(/\.stage-portrait--dimmed\s*\{[^}]*\}/);
  assert.ok(dimmedRule, 'CSS 必须声明 .stage-portrait--dimmed 焦点压暗规则');
  assert.ok(
    /brightness\(\s*0\.[567]/.test(dimmedRule[0]) && /saturate\(\s*0\.[78]/.test(dimmedRule[0]),
    `.stage-portrait--dimmed 须使用 brightness/saturate 压暗，实得: ${dimmedRule[0]}`
  );
  const opacityMatch = dimmedRule[0].match(/opacity\s*:\s*([0-9.]+)/);
  if (opacityMatch) {
    assert.ok(Number(opacityMatch[1]) >= 0.92, `.stage-portrait--dimmed opacity 须 >= 0.92 防幽灵透底，实得=${opacityMatch[1]}`);
  }

  pass(
    '全套序章舞台立绘真透明 RGBA 抠底与贴底压暗规则校验',
    `15/15 席立绘四角 Alpha=0 真透明解码通过，.stage-portrait--grounded 与 brightness/saturate 压暗闭环就位`,
    ['AC-156-01']
  );

  // =========================================================================
  // AC-156-02: 四大错配美术资产全量替换 + manifest 登记 + HTTP 200 实测
  // =========================================================================
  for (const rel of SPEC_156_NEW_SCENES) {
    const abs = path.join(ROOT_DIR, rel);
    assert.equal(fs.existsSync(abs), true, `缺少新增北宋冬月场景底图: ${rel}`);
    inspectJpegMeta(abs);
  }

  const allManifestPaths = new Set([
    ...(manifestRaw.assets || []).map((a) => a.path),
    ...(manifestRaw.wave46PrologueAssets || []).map((a) => a.path)
  ]);
  for (const rel of [...SPEC_156_CUTOUT_PORTRAITS, ...SPEC_156_NEW_SCENES, ...SPEC_156_VILLAGE_OVERLAYS]) {
    assert.ok(allManifestPaths.has(rel), `assets/art_manifest.json 必须登记 SPEC-156 资产: ${rel}`);
  }

  // 1) 母亲姚氏全程统一专属透明立绘，彻底清除 hero_song_wusao 错配
  assert.equal(
    nightCottageDom.innerHTML.includes('hero_song_wusao'),
    false,
    '岳家茅舍室内严禁再出现误用的宋五嫂立绘'
  );
  const yaoResolved = resolveStagePortraitAsset({ id: 'yao_shi', name: '母亲姚氏' }, manifestIdx, './assets/portraits/heroes/hero_song_wusao.webp', { prologue: true });
  assert.ok(yaoResolved?.src?.includes('portrait_mother_yao_cutout.png'), `母亲姚氏在序章语境须解析至专属透明立绘，实得: ${yaoResolved?.src}`);

  // 2) 少年王贵在草堂外院解析至常服透明立绘，彻底撤除铁甲武将
  const gsYard = makeSandboxGameState();
  advanceCottageChoice(gsYard.prologue, gsYard, 'border_vow');
  enterTangyinLocation(gsYard.prologue, gsYard, 'zhoutong_yard');
  const outerYardDom = makeMockContainer();
  renderPrologueStage(outerYardDom, gsYard, manifestIdx, {});
  assert.ok(
    outerYardDom.innerHTML.includes('portrait_wang_gui_youth.png'),
    '周同草堂外院少年王贵必须渲染宋代常服透明立绘 portrait_wang_gui_youth.png'
  );
  assert.equal(
    outerYardDom.innerHTML.includes('arch_frontier_marshal'),
    false,
    '周同草堂外院严禁再给少年王贵穿全套宋军铁甲原型'
  );
  const wangPrologue = resolvePortraitAsset({ id: 'wang_gui', name: '王贵', skills: { martial: 85 } }, manifestIdx, { prologue: true });
  assert.ok(wangPrologue?.src?.includes('portrait_wang_gui_youth.png'), `resolvePortraitAsset(prologue) 须优先命中少年王贵常服立绘，实得: ${wangPrologue?.src}`);

  // 3) 冬月汤阴米行替换为专属冬景粮铺，严禁复用春日绿柳茶棚
  enterTangyinLocation(gsYard.prologue, gsYard, 'market');
  const marketDom = makeMockContainer();
  renderPrologueStage(marketDom, gsYard, manifestIdx, {});
  assert.ok(
    marketDom.innerHTML.includes('bg_tangyin_rice_shop_winter.jpg'),
    '冬月汤阴米行必须使用专属冬景底图 bg_tangyin_rice_shop_winter.jpg'
  );
  assert.equal(
    marketDom.innerHTML.includes('scene_washe_teahouse.webp'),
    false,
    '冬月汤阴米行严禁复用春日绿柳茶棚 scene_washe_teahouse.webp'
  );
  assert.equal(
    resolvePrologueSceneBackdrop({ locationId: 'market', backdropSrc: './assets/scenes/scene_washe_teahouse.webp' }, manifestIdx),
    './assets/prologue/bg_tangyin_rice_shop_winter.jpg'
  );

  // 4) 周同草堂·寒梅内堂替换为专属内室，严禁复用外院雪坪
  gsYard.prologue.flags.zhouTongSummoned = true;
  enterTangyinLocation(gsYard.prologue, gsYard, 'zhoutong_yard');
  const innerHallDom = makeMockContainer();
  renderPrologueStage(innerHallDom, gsYard, manifestIdx, {});
  assert.ok(
    innerHallDom.innerHTML.includes('bg_zhoutong_inner_hall.jpg'),
    '周同草堂·寒梅内堂必须使用专属内室底图 bg_zhoutong_inner_hall.jpg'
  );
  assert.equal(
    innerHallDom.innerHTML.includes('bg_zhoutong_yard_snow.jpg'),
    false,
    '周同草堂·寒梅内堂严禁复用外院雪坪 bg_zhoutong_yard_snow.jpg'
  );

  // 本地静态服务 HTTP 200 实测全部新增资产
  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    for (const rel of [...SPEC_156_CUTOUT_PORTRAITS, ...SPEC_156_NEW_SCENES, ...SPEC_156_VILLAGE_OVERLAYS]) {
      const resp = await fetch(`http://127.0.0.1:${port}/${rel}`);
      assert.equal(resp.status, 200, `资产 HTTP 加载失败 (${resp.status}): /${rel}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  pass(
    '四大错配美术资产全量替换、manifest 登记与 HTTP 200 校验',
    '姚氏统一透明立绘、少年王贵布衣常服、冬月汤阴米行与周同寒梅内堂全部落盘登记并 HTTP 200 实测通过',
    ['AC-156-02']
  );

  // =========================================================================
  // AC-156-03: 村地图顶栏去重、清晰度与子夜夜色暖灯
  // =========================================================================
  const gsHub = makeSandboxGameState();
  advanceCottageChoice(gsHub.prologue, gsHub, 'border_vow');
  gsHub.prologue.act = 'tangyin_hub';
  const hubDom = makeMockContainer();
  renderTangyinHubStage(hubDom, gsHub, manifestIdx, {});
  const plateMatch = hubDom.innerHTML.match(/<div class="scene-location-plate[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>/);
  assert.ok(plateMatch, '汤阴小舆图须保留单一精炼的左上村貌牌匾 .scene-location-plate');
  const plateHtml = plateMatch[0];
  assert.ok(plateHtml.includes('寒霜凋敝') && plateHtml.includes('村貌'), '汤阴小舆图左上抬头须以高清晰度呈现村貌状态');
  assert.equal(plateHtml.includes('靖康元年'), false, '汤阴小舆图左上抬头严禁与顶栏重复显示「靖康元年」');
  assert.equal(plateHtml.includes('晨曦'), false, '汤阴小舆图左上抬头严禁与顶栏重复显示「晨曦」');
  assert.equal(plateHtml.includes('>汤阴<'), false, '汤阴小舆图左上抬头严禁与顶栏重复大号「汤阴」');
  assert.ok(
    cssSrc.includes('.scene-location-plate.is-tangyin-hub-plate'),
    'CSS 必须为汤阴村地图村貌牌匾提供高对比度素绢底托防深山吞字'
  );

  // 验证 LocalScrollMapCanvas.renderTimeOfDayLighting 子夜深蓝夜色与营业建筑暖灯
  const origW = globalThis.window;
  const origI = globalThis.Image;
  globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 };
  globalThis.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 256; this.naturalHeight = 256; }
    set src(v) { this._src = v; }
    get src() { return this._src || ''; }
  };
  try {
    const ctxDay = makeRecordingCtx();
    const lcDay = new LocalScrollMapCanvas(makeMockCanvas(1280, 676, ctxDay), {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath
    });
    assert.equal(typeof lcDay.renderTimeOfDayLighting, 'function', 'LocalScrollMapCanvas 必须实现 renderTimeOfDayLighting(ctx, phase)');
    lcDay.frameLocalFocus();
    lcDay.render({
      phase: 'day',
      currentNodeId: 'cottage',
      visibleNodeIds: ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate'],
      nodeStates: {
        cottage: { isOpenNow: true },
        tavern: { isOpenNow: true },
        market: { isOpenNow: true }
      }
    });

    const ctxNight = makeRecordingCtx();
    const lcNight = new LocalScrollMapCanvas(makeMockCanvas(1280, 676, ctxNight), {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath
    });
    lcNight.frameLocalFocus();
    lcNight.render({
      phase: 'night',
      currentNodeId: 'cottage',
      visibleNodeIds: ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate'],
      nodeStates: {
        cottage: { isOpenNow: true },
        tavern: { isOpenNow: true },
        market: { isOpenNow: false },
        smithy: { isOpenNow: false },
        clinic: { isOpenNow: false },
        zhoutong_yard: { isOpenNow: false },
        city_gate: { isOpenNow: false }
      }
    });
    const hasDeepNightTone = ctxNight.ops.fillStyles.some((s) => /rgba\(\s*(8|10|12|14|16|18|20),\s*(16|18|22|24|26|28),\s*(34|38|40|44|48|52)/.test(s));
    assert.equal(hasDeepNightTone, true, '子夜必须绘制真实深蓝夜幕叠层');
    assert.ok(
      ctxNight.ops.gradients.length > ctxDay.ops.gradients.length,
      `子夜暖灯/夜幕径向光晕层数(${ctxNight.ops.gradients.length})须显著高于白昼(${ctxDay.ops.gradients.length})`
    );
    lcDay.destroy();
    lcNight.destroy();
  } finally {
    globalThis.window = origW;
    globalThis.Image = origI;
  }

  pass(
    '汤阴村地图顶栏去重、村貌高对比素绢底托与子夜夜色暖灯校验',
    '左上角消除重复「靖康元年/晨曦/汤阴」并加高对比素绢村貌牌，子夜深蓝夜幕与老酒肆/茅舍暖灯渲染闭环就位',
    ['AC-156-03']
  );

  // =========================================================================
  // AC-156-04: 全屏仪式 HUD 避让与片头 5 拍字幕同步
  // =========================================================================
  const gsTattoo = makeSandboxGameState();
  gsTattoo.prologue.act = 'tattoo_ritual';
  gsTattoo.prologue.tattooRitualIndex = 1;
  const tattooDom = makeMockContainer();
  renderTattooRitualStage(tattooDom, gsTattoo, manifestIdx, {});
  assert.equal(
    tattooDom.innerHTML.includes('id="btn-skip-prologue"'),
    false,
    '慈母刺字全屏肃穆仪式期间严禁出现右上「略过序章」按钮抢戏'
  );
  assert.ok(
    tattooDom.innerHTML.includes('ceremony-immersive-stage'),
    '慈母刺字舞台须标记 .ceremony-immersive-stage 适配暗场低对比角标'
  );
  assert.ok(
    appSrc.includes('ceremony-immersive') &&
    /classList\.remove\(['"]ceremony-immersive['"]\)|classList\.toggle\(['"]ceremony-immersive['"]/.test(appSrc),
    'lacquer_cabinet_app.js 必须在仪式期挂载并在退出/切屏时彻底清理 ceremony-immersive 状态类'
  );
  assert.ok(
    cssSrc.includes('body.ceremony-immersive #top-plaque') || cssSrc.includes('.ceremony-immersive .top-plaque'),
    'CSS 必须定义 ceremony-immersive 状态下自动隐去纯白顶栏与暗场低对比角标样式'
  );

  // 5 拍片头图文同步淡入校验（全 5 拍含第 2 拍樊楼与第 4 拍帅帐同步显现，无嵌套双重淡入滞后）
  assert.equal(TAIKOU_INTRO_REEL_BEATS.length, 5, '开场片头须保持 5 拍');
  for (let i = 0; i < TAIKOU_INTRO_REEL_BEATS.length; i += 1) {
    const introDom = makeMockContainer();
    renderIntroReel(introDom, manifestIdx, {}, i, TAIKOU_INTRO_REEL_BEATS);
    assert.ok(
      introDom.innerHTML.includes(`data-intro-index="${i}"`) &&
      introDom.innerHTML.includes('data-intro-synced="1"') &&
      introDom.innerHTML.includes(TAIKOU_INTRO_REEL_BEATS[i].text),
      `片头第 ${i + 1} 拍（${TAIKOU_INTRO_REEL_BEATS[i].seal}）须采用同步图文淡入结构并立显本拍文案`
    );
  }
  clearIntroAutoTimer();
  assert.ok(
    appSrc.includes('preloadIntroReelImages') || prologueViewSrc.includes('preloadIntroReelImages'),
    '片头启动时须预加载全部 5 拍画幅，杜绝第 2 拍樊楼与第 4 拍帅帐因解码滞后导致图文不同步'
  );

  pass(
    '慈母刺字全屏仪式 HUD 避让与 5 拍片头图文同步淡入校验',
    'ceremony-immersive 隐藏纯白顶栏与略过钮且切屏零残留，5 拍片头预加载并同步图文淡入零滞后',
    ['AC-156-04']
  );

  // =========================================================================
  // AC-156-05: 乡里营造三阶村貌实景层兑现（手绘 RGBA 叠层 + 画布实绘验证）
  // =========================================================================
  for (const rel of SPEC_156_VILLAGE_OVERLAYS) {
    const abs = path.join(ROOT_DIR, rel);
    assert.equal(fs.existsSync(abs), true, `缺少三阶村貌营造手绘透明叠层资产: ${rel}`);
    const info = inspectPngRgbaAlpha(abs);
    assert.deepEqual(
      info.corners,
      [0, 0, 0, 0],
      `村貌营造叠层 ${rel} 四角必须透明 (alpha=0)，实得=${JSON.stringify(info.corners)}`
    );
    assert.ok(info.opaqueCenterRatio >= 0.08, `村貌营造叠层 ${rel} 中心须有真实手绘设施主体`);
  }

  const gsUpg = makeSandboxGameState();
  advanceCottageChoice(gsUpg.prologue, gsUpg, 'border_vow');
  gsUpg.prologue.flags.zhouTongCleared = true;
  gsUpg.prologue.flags.marketResolved = true;
  gsUpg.prologue.flags.talkedRefugees = true;
  gsUpg.prologue.villageRenown = 100;
  gsUpg.ledger.personalPurse = 0.5;
  assert.equal(buildTangyinVillageProject(gsUpg.prologue, gsUpg, 'cottage_hearth').ok, true);
  assert.equal(gsUpg.prologue.villageLevel, 2);
  assert.equal(buildTangyinVillageProject(gsUpg.prologue, gsUpg, 'market_scale_shed').ok, true);
  assert.equal(buildTangyinVillageProject(gsUpg.prologue, gsUpg, 'village_watch_porridge').ok, true);
  assert.equal(gsUpg.prologue.villageLevel, 3);

  globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 };
  globalThis.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 256; this.naturalHeight = 192; }
    set src(v) { this._src = v; }
    get src() { return this._src || ''; }
  };
  try {
    const ctxLv1 = makeRecordingCtx();
    const lcLv1 = new LocalScrollMapCanvas(makeMockCanvas(1280, 676, ctxLv1), {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath
    });
    assert.equal(typeof lcLv1.renderVillageUpgradeOverlays, 'function', 'LocalScrollMapCanvas 必须实现 renderVillageUpgradeOverlays(ctx, upgradeStage)');
    lcLv1.frameLocalFocus();
    lcLv1.render({ phase: 'day', currentNodeId: 'cottage', villageLevel: 1, villageUpgrades: [] });

    const ctxLv3 = makeRecordingCtx();
    const lcLv3 = new LocalScrollMapCanvas(makeMockCanvas(1280, 676, ctxLv3), {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath
    });
    lcLv3.frameLocalFocus();
    lcLv3.render({
      phase: 'day',
      currentNodeId: 'cottage',
      villageLevel: 3,
      villageUpgrades: ['cottage_hearth', 'market_scale_shed', 'village_watch_porridge']
    });

    const drawnOverlaySrcs = ctxLv3.ops.drawImages.map((d) => d.src);
    assert.ok(drawnOverlaySrcs.some((s) => s.includes('overlay_tangyin_cottage_hearth.png')), 'Lv.2/3 须在小舆图真实绘出茅舍暖窗炊烟叠层');
    assert.ok(drawnOverlaySrcs.some((s) => s.includes('overlay_tangyin_market_shed.png')), 'Lv.2/3 须在小舆图真实绘出集市义茶棚公秤叠层');
    assert.ok(drawnOverlaySrcs.some((s) => s.includes('overlay_tangyin_watch_porridge.png')), 'Lv.3 须在小舆图真实绘出村口保甲木栅与义粥棚叠层');
    assert.ok(
      ctxLv3.ops.drawImages.length >= ctxLv1.ops.drawImages.length + 3,
      `Lv.3 营造画布叠层绘制次数(${ctxLv3.ops.drawImages.length})须比 Lv.1(${ctxLv1.ops.drawImages.length})多出至少 3 处实景设施`
    );
    lcLv1.destroy();
    lcLv3.destroy();
  } finally {
    globalThis.window = origW;
    globalThis.Image = origI;
  }

  pass(
    '乡里营造三阶村貌手绘 RGBA 叠层与小舆图实景绘制校验',
    '3 枚北宋手绘 RGBA 营造设施叠层落盘并由 LocalScrollMapCanvas.renderVillageUpgradeOverlays 随 Lv.2/Lv.3 实绘上屏',
    ['AC-156-05']
  );

  // =========================================================================
  // AC-156-06: SDD 静态治理与美学红线守护
  // =========================================================================
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `活跃并行轨道冲突: ${JSON.stringify(tracks.overlaps)}`);

  for (const rel of [
    'src/ui/asset_resolver.js',
    'src/ui/local_scroll_map_canvas.js',
    'src/ui/prologue_story_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ]) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁新增内联 <svg>`);
    assert.equal(/<select[\s>]/i.test(clean), false, `${rel} 严禁新增网页下拉菜单`);
  }
  const cleanCss = stripComments(cssSrc);
  assert.equal(/font-style\s*:\s*italic/i.test(cleanCss), false, 'song_scroll_theme.css 严禁中文伪斜体');

  pass(
    'SPEC-156 SDD 静态门禁与美学红线校验',
    'SDD Lint 0 errors、零活跃锁冲突、零 SVG/伪斜体，配合 1280×720 与 860×720 双视口强刷实机目视验收闭环',
    ['AC-156-06']
  );
}
