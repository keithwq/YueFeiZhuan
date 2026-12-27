/**
 * SPEC-139 反假接线自动化验收测试（AC-139-01 .. AC-139-05）
 * 核验：
 * 1. 全仓清零「坊署/步入坊署/城中坊署」与大地图括号消歧名；15 据点 2–3 字无括号历史专名 + 形制动态动词页签 + 画笺移除 ✕ 与 · 字段串
 * 2. 2400×2000 走廊专幅《千里江山》青绿绢本舆图 (<1.8 MB) 与 32-bit 真透明北宋手绘城塞/五方牙旗精灵图集实盘解码与高舒展坐标拓扑
 * 3. 大地图、片头、标题与入世剧场全面切换新舆图与手绘精灵，清退 san11_shanhe_relief_hd / san11_iso_sprites_hd / setLineDash / 左色条黄框 / 辕戍贴片
 * 4. 1280×720 与 860×720 双视口 15 题签零重叠紧贴城基、画笺零遮挡邻城、空白绢面点按收合与拖拽防误触
 * 5. SDD 治理零漂移、与并行轨道 SPEC-109 100% 零文件锁冲突
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';
import * as corridorMod from '../../src/data/corridor_15_nodes.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { createIntelState, getNodeIntelView } from '../../src/engine/intel_fog_and_dibao.js';
import { formatSongCurrency } from '../../src/engine/character_career_and_ledger.js';
import { INTRO_REEL_BEATS } from '../../src/engine/cutscene_timeline.js';
import { TAIKOU_INTRO_REEL_BEATS } from '../../src/engine/induction_cutscenes.js';
import {
  WorldScrollCanvas,
  computeMapLabelLayout,
  computeNodeFloatPlacement,
  resolveNodeVisualProfile
} from '../../src/ui/world_scroll_canvas.js';
import { renderSongWorldNodeDossierHtml } from '../../src/ui/song_ui_kit.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function collectFilesRecursive(dirAbs, exts = ['.js', '.mjs', '.html', '.css']) {
  const out = [];
  for (const ent of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const full = path.join(dirAbs, ent.name);
    if (ent.isDirectory()) {
      out.push(...collectFilesRecursive(full, exts));
    } else if (exts.some((ext) => ent.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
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
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    offset += segLen;
  }
  throw new Error('JPEG 中未找到 SOF 尺寸段');
}

function decodePngRgba(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(sig), '不是合法 PNG 文件头');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }

  assert.equal(bitDepth, 8, `PNG bitDepth 必须为 8，实际=${bitDepth}`);
  assert.equal(colorType, 6, `PNG colorType 必须为 6 (32-bit 真 RGBA)，实际=${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * bpp);

  function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const srcRowStart = y * (stride + 1) + 1;
    const dstRowStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const rawByte = raw[srcRowStart + x];
      const left = x >= bpp ? pixels[dstRowStart + x - bpp] : 0;
      const up = y > 0 ? pixels[dstRowStart - stride + x] : 0;
      const upLeft = (y > 0 && x >= bpp) ? pixels[dstRowStart - stride + x - bpp] : 0;
      let val = rawByte;
      if (filter === 1) val = (rawByte + left) & 0xff;
      else if (filter === 2) val = (rawByte + up) & 0xff;
      else if (filter === 3) val = (rawByte + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) val = (rawByte + paeth(left, up, upLeft)) & 0xff;
      pixels[dstRowStart + x] = val;
    }
  }

  return { width, height, bitDepth, colorType, pixels };
}

function boxesOverlap(a, b, pad = 1) {
  return !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
}

function makeRecordingContext2D() {
  const calls = [];
  const gradientStub = { addColorStop: () => {} };
  return {
    calls,
    font: '12px serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    filter: 'none',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() { calls.push(['save']); },
    restore() { calls.push(['restore']); },
    scale(x, y) { calls.push(['scale', x, y]); },
    beginPath() { calls.push(['beginPath']); },
    closePath() { calls.push(['closePath']); },
    moveTo(x, y) { calls.push(['moveTo', x, y]); },
    lineTo(x, y) { calls.push(['lineTo', x, y]); },
    quadraticCurveTo(cpx, cpy, x, y) { calls.push(['quadraticCurveTo', cpx, cpy, x, y]); },
    arc(x, y, r, s, e) { calls.push(['arc', x, y, r, s, e]); },
    ellipse(x, y, rx, ry) { calls.push(['ellipse', x, y, rx, ry]); },
    fill() { calls.push(['fill', this.fillStyle]); },
    stroke() { calls.push(['stroke', this.strokeStyle, this.lineWidth]); },
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    strokeRect(x, y, w, h) { calls.push(['strokeRect', x, y, w, h, this.strokeStyle]); },
    setLineDash(d) { calls.push(['setLineDash', d]); },
    drawImage(...args) { calls.push(['drawImage', ...args]); },
    fillText(txt, x, y) { calls.push(['fillText', txt, x, y]); },
    measureText(txt) { return { width: Array.from(String(txt || '')).length * 12.4 }; },
    createRadialGradient() { return gradientStub; },
    createLinearGradient() { return gradientStub; }
  };
}

export async function runTests({ pass }) {
  const {
    CORRIDOR_15_NODES,
    MAP_DIMENSIONS,
    NODE_MAP,
    PROSPERITY_STATES,
    resolveNodeMapName,
    resolveNodeAdminTitle,
    resolveNodeEntryLabels
  } = corridorMod;

  // =========================================================================
  // AC-139-01: 零「坊署」、零括号 2–3 字地图专名、形制动态动词页签与无 ✕ 纯净画笺
  // =========================================================================
  assert.equal(typeof resolveNodeMapName, 'function', 'corridor_15_nodes.js 必须导出 resolveNodeMapName');
  assert.equal(typeof resolveNodeAdminTitle, 'function', 'corridor_15_nodes.js 必须导出 resolveNodeAdminTitle');
  assert.equal(typeof resolveNodeEntryLabels, 'function', 'corridor_15_nodes.js 必须导出 resolveNodeEntryLabels');

  const diegeticScanFiles = [
    path.join(ROOT_DIR, 'index.html'),
    ...collectFilesRecursive(path.join(ROOT_DIR, 'src'))
  ];
  for (const abs of diegeticScanFiles) {
    const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/');
    const clean = stripComments(fs.readFileSync(abs, 'utf8'));
    assert.equal(clean.includes('坊署'), false, `${rel} 严禁残留 AI 缝合生造词「坊署」`);
  }

  for (const scId of ['1126_jingkang', '1134_shaoxing']) {
    const w = createWorldState(scId);
    for (const nodeDef of CORRIDOR_15_NODES) {
      const mName = resolveNodeMapName(nodeDef, scId);
      const aTitle = resolveNodeAdminTitle(nodeDef, scId);
      const chars = Array.from(mName);
      assert.ok(chars.length >= 2 && chars.length <= 3, `${scId} 下 ${nodeDef.id} 专名「${mName}」字数须为 2..3 字`);
      assert.equal(/[（）()]/.test(mName), false, `${scId} 下 ${nodeDef.id} 专名「${mName}」严禁包含括号`);
      assert.equal(/[（）()]/.test(w.nodes[nodeDef.id].name), false, `${scId} 运行态节点 name「${w.nodes[nodeDef.id].name}」严禁带括号`);
      assert.ok(aTitle && aTitle.length >= 4 && !/[（）()]/.test(aTitle), `${scId} 下 ${nodeDef.id} 须具备无括号建制副题: ${aTitle}`);
    }
  }
  assert.equal(resolveNodeMapName(NODE_MAP.linan, '1126_jingkang'), '杭州');
  assert.equal(resolveNodeMapName(NODE_MAP.linan, '1134_shaoxing'), '临安');
  assert.equal(resolveNodeMapName(NODE_MAP.xuyi_market, '1126_jingkang'), '盱眙津');
  assert.equal(resolveNodeMapName(NODE_MAP.xuyi_market, '1134_shaoxing'), '盱眙');
  assert.equal(resolveNodeMapName(NODE_MAP.huangtiandang, '1126_jingkang'), '京口');
  assert.equal(resolveNodeMapName(NODE_MAP.huangtiandang, '1134_shaoxing'), '黄天荡');

  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.kaifeng), { enterVerb: '入城', dockLabel: '城内' });
  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.xiangzhou), { enterVerb: '入城', dockLabel: '城内' });
  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.taihang_camp), { enterVerb: '入寨', dockLabel: '寨内' });
  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.fengling_ferry), { enterVerb: '登津', dockLabel: '津内' });
  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.huangtiandang), { enterVerb: '登津', dockLabel: '津内' });
  assert.deepEqual(resolveNodeEntryLabels({ id: 'xianren_pass', nodeType: 'strategic_pass', isRiverCrossing: false, mapName: '仙人关' }), { enterVerb: '入关', dockLabel: '关内' });
  assert.deepEqual(resolveNodeEntryLabels(NODE_MAP.xuyi_market), { enterVerb: '入市', dockLabel: '津市' });

  for (const [nid, expectBtn] of [
    ['kaifeng', '入城'],
    ['taihang_camp', '入寨'],
    ['fengling_ferry', '登津'],
    ['xuyi_market', '入市']
  ]) {
    const nDef = NODE_MAP[nid];
    const htmlHere = renderSongWorldNodeDossierHtml({
      node: { ...nDef, name: resolveNodeMapName(nDef, '1126_jingkang'), faction: 'song_court', prosperity: 'prosperous' },
      adminTitle: resolveNodeAdminTitle(nDef, '1126_jingkang'),
      poeticNote: '城头旌旗严整，市井灯火犹明',
      intelView: { visibility: 'clear', exactTroops: 12000 },
      route: null,
      currentStamina: 88,
      currentPurse: 0.3,
      governorChar: { id: 'zong_ze', name: '宗泽' },
      isHere: true,
      formatCurrencyFn: formatSongCurrency
    });
    assert.equal(htmlHere.includes('✕'), false, `${nid} 据点画笺严禁渲染圆形 ✕ 关闭钮`);
    assert.equal(htmlHere.includes('btn-close-node-float'), false, `${nid} 据点画笺严禁保留 #btn-close-node-float`);
    assert.equal(htmlHere.includes('气力'), false, `${nid} 驻此态画笺严禁重复显示顶栏已有的气力行`);
    assert.equal(/坐镇[^<]*·/.test(htmlHere), false, `${nid} 据点画笺正文严禁用 · 拼接数据库字段串`);
    assert.ok(htmlHere.includes(`>${expectBtn}<`), `${nid} 驻此主令按钮应为「${expectBtn}」`);
  }

  const htmlRemote = renderSongWorldNodeDossierHtml({
    node: { ...NODE_MAP.kaifeng, name: '汴京', faction: 'song_court', prosperity: 'prosperous' },
    adminTitle: '东京开封府',
    poeticNote: '河朔烽警逼近京畿，城头旌旗戒严',
    intelView: { visibility: 'clear', exactTroops: null },
    route: { totalDays: 3, estStamina: 42, estSilver: 0.15 },
    currentStamina: 100,
    currentPurse: 0.3,
    governorChar: { id: 'zong_ze', name: '宗泽' },
    isHere: false,
    formatCurrencyFn: formatSongCurrency
  });
  assert.ok(htmlRemote.includes('>启程前往<'), '异地据点主令按钮应为「启程前往」');
  assert.ok(htmlRemote.includes('东京开封府'), '画笺头图应呈现低对比建制副题');

  const appCodeClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  assert.ok(
    appCodeClean.includes('resolveNodeEntryLabels') && appCodeClean.includes("e.key === 'Escape'"),
    'lacquer_cabinet_app.js 必须动态同步 #stage-dock 形制页签并支持 Esc 收合画笺'
  );
  pass(
    '全仓清零「坊署」、15 据点无括号专名、形制动态页签与去 ✕ 画笺核验',
    '全仓 0 坊署、双剧本 15 据点 100% 2–3 字零括号、城/寨/关/津/市五态动词就位、画笺零 ✕ 零字段串',
    ['AC-139-01']
  );

  // =========================================================================
  // AC-139-02: 2400×2000 走廊专幅青绿绢本舆图、32-bit 真透明手绘城塞旌旗图集与舒展坐标
  // =========================================================================
  assert.deepEqual(MAP_DIMENSIONS, { width: 2400, height: 2000 });
  const mapRel = 'assets/map/qianli_jiangshan_corridor_hd.jpg';
  const atlasPngRel = 'assets/map/song_corridor_sprites_hd.png';
  const atlasJsonRel = 'assets/map/song_corridor_sprites_hd.json';

  const mapAbs = path.join(ROOT_DIR, mapRel);
  const atlasPngAbs = path.join(ROOT_DIR, atlasPngRel);
  const atlasJsonAbs = path.join(ROOT_DIR, atlasJsonRel);

  assert.equal(fs.existsSync(mapAbs), true, `缺少走廊专幅舆图: ${mapRel}`);
  assert.equal(fs.existsSync(atlasPngAbs), true, `缺少手绘城塞牙旗精灵图集 PNG: ${atlasPngRel}`);
  assert.equal(fs.existsSync(atlasJsonAbs), true, `缺少手绘城塞牙旗精灵图集 JSON: ${atlasJsonRel}`);

  const mapBuf = fs.readFileSync(mapAbs);
  assert.ok(mapBuf.length > 150_000 && mapBuf.length < 1_887_436, `走廊舆图体积须在 150KB..1.8MB 之间，实际=${mapBuf.length}`);
  const jpgDim = parseJpegDimensions(mapBuf);
  assert.deepEqual(jpgDim, { width: 2400, height: 2000 }, `走廊舆图真实像素尺寸必须为 2400×2000，实际=${jpgDim.width}×${jpgDim.height}`);

  const atlasFrames = JSON.parse(fs.readFileSync(atlasJsonAbs, 'utf8'));
  const requiredSpriteKeys = [
    'city_imperial',
    'city_metropolis',
    'city_prefecture',
    'city_military',
    'city_ruin',
    'lm_pass',
    'lm_port',
    'lm_stronghold',
    'suburb_market',
    'suburb_farm_gold',
    'suburb_farm_green',
    'banner_song',
    'banner_yue',
    'banner_jin',
    'banner_qi',
    'banner_loyalist',
    'banner_headquarters',
    'unit_player_cavalry'
  ];

  const pngDecoded = decodePngRgba(fs.readFileSync(atlasPngAbs));
  for (const key of requiredSpriteKeys) {
    const f = atlasFrames[key];
    assert.ok(f && f.w >= 48 && f.h >= 48, `图集缺少切片或尺寸过小: ${key}`);
    assert.ok(f.x >= 0 && f.y >= 0 && f.x + f.w <= pngDecoded.width && f.y + f.h <= pngDecoded.height, `切片越界: ${key}`);

    let opaquePixels = 0;
    let transparentPixels = 0;
    for (let py = f.y; py < f.y + f.h; py += 2) {
      for (let px = f.x; px < f.x + f.w; px += 2) {
        const a = pngDecoded.pixels[(py * pngDecoded.width + px) * 4 + 3];
        if (a >= 180) opaquePixels += 1;
        else if (a <= 8) transparentPixels += 1;
      }
    }
    assert.ok(opaquePixels >= 60, `切片 ${key} 缺少有效手绘实体像素 (${opaquePixels})`);
    assert.ok(transparentPixels >= 80, `切片 ${key} 并非真透明镂空背景 (transparent=${transparentPixels})`);
  }

  const xs = CORRIDOR_15_NODES.map((n) => n.x);
  const ys = CORRIDOR_15_NODES.map((n) => n.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  assert.ok(Math.min(...xs) >= 320 && Math.max(...xs) <= 2080, `据点 X 坐标须在 [320, 2080] 安全区内: [${Math.min(...xs)}, ${Math.max(...xs)}]`);
  assert.ok(Math.min(...ys) >= 220 && Math.max(...ys) <= 1800, `据点 Y 坐标须在 [220, 1800] 安全区内: [${Math.min(...ys)}, ${Math.max(...ys)}]`);
  assert.ok(spanX >= 1400, `15 据点横向跨度须 >= 1400px，实际=${spanX}`);
  assert.ok(spanY >= 1200, `15 据点纵向跨度须 >= 1200px，实际=${spanY}`);

  let minPairDist = Infinity;
  for (let i = 0; i < CORRIDOR_15_NODES.length; i += 1) {
    for (let j = i + 1; j < CORRIDOR_15_NODES.length; j += 1) {
      const a = CORRIDOR_15_NODES[i];
      const b = CORRIDOR_15_NODES[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < minPairDist) minPairDist = d;
      assert.ok(d >= 180, `据点间距过近 (<180px): ${a.id} <-> ${b.id} = ${d.toFixed(1)}px`);
    }
  }

  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    for (const [urlPath, mime] of [
      ['/assets/map/qianli_jiangshan_corridor_hd.jpg', 'image/jpeg'],
      ['/assets/map/song_corridor_sprites_hd.png', 'image/png'],
      ['/assets/map/song_corridor_sprites_hd.json', 'application/json']
    ]) {
      const res = await httpGet(port, urlPath);
      assert.equal(res.status, 200, `${urlPath} HTTP 状态非 200`);
      assert.ok(String(res.headers['content-type'] || '').includes(mime), `${urlPath} MIME 错误`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  pass(
    '2400×2000 走廊专幅舆图、32-bit 透明手绘城塞旌旗图集与高舒展拓扑校验',
    `舆图=${jpgDim.width}×${jpgDim.height}(${Math.round(mapBuf.length / 1024)}KB)，18 枚真透明切片，跨度=${spanX}×${spanY}px，最小间距=${minPairDist.toFixed(0)}px`,
    ['AC-139-02']
  );

  // =========================================================================
  // AC-139-03: 新舆图与图集全链路挂载，清退旧高程图/多边形积木/虚线/左色条黄框/屋顶方块字
  // =========================================================================
  const lockedBy109 = new Set([
    'src/ui/asset_resolver.js',
    'scripts/tests/spec_109.test.mjs'
  ]);
  const legacyScanFiles = [
    path.join(ROOT_DIR, 'index.html'),
    ...collectFilesRecursive(path.join(ROOT_DIR, 'src')),
    path.join(ROOT_DIR, 'scripts/verify_full_suite.mjs'),
    ...collectFilesRecursive(path.join(ROOT_DIR, 'scripts/tests'))
  ];
  for (const abs of legacyScanFiles) {
    const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/');
    if (lockedBy109.has(rel)) continue;
    // 跳过已由 ADR-003 归并停用的旧孤立测试文件（若未被 verify_full_suite 挂载）
    if (/spec_(115|116|117|118|125|127|128|129)\.test\.mjs$/.test(rel)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    if (rel !== 'scripts/tests/spec_139.test.mjs') {
      assert.equal(raw.includes('san11_shanhe_relief_hd'), false, `${rel} 仍残留旧东亚塑料浮雕图引用 san11_shanhe_relief_hd`);
      assert.equal(raw.includes('san11_iso_sprites_hd'), false, `${rel} 仍残留旧程序多边形精灵引用 san11_iso_sprites_hd`);
    }
  }

  assert.equal(INTRO_REEL_BEATS[0].backdropSrc, './assets/map/qianli_jiangshan_corridor_hd.jpg');
  assert.equal(TAIKOU_INTRO_REEL_BEATS[0].backdropSrc, './assets/map/qianli_jiangshan_corridor_hd.jpg');
  const prologueViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  assert.ok(prologueViewSrc.includes('./assets/map/qianli_jiangshan_corridor_hd.jpg'), '标题页与片头兜底须切换至新千里江山走廊舆图');

  const worldCanvasRaw = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8');
  const worldCanvasClean = stripComments(worldCanvasRaw);
  assert.ok(worldCanvasClean.includes('qianli_jiangshan_corridor_hd.jpg'), 'world_scroll_canvas.js 必须挂载新走廊舆图');
  assert.ok(worldCanvasClean.includes('song_corridor_sprites_hd.png') && worldCanvasClean.includes('song_corridor_sprites_hd.json'), 'world_scroll_canvas.js 必须挂载新手绘城塞旌旗图集');
  assert.equal(worldCanvasClean.includes('setLineDash'), false, 'world_scroll_canvas.js 严禁调用 setLineDash 绘制几何流程图虚线');
  assert.equal(worldCanvasClean.includes('drawSongGarrisonSeal'), false, 'world_scroll_canvas.js 必须废除屋顶方块汉字印贴片');
  assert.equal(/['"]辕['"]|['"]戍['"]/.test(worldCanvasClean), false, 'world_scroll_canvas.js 严禁在城顶绘制「辕/戍」汉字贴片');
  assert.equal(worldCanvasClean.includes('4.5, lb.boxH'), false, 'world_scroll_canvas.js 必须废除左侧 4.5px Web 提醒竖条');
  assert.equal(worldCanvasClean.includes('#ffd573'), false, 'world_scroll_canvas.js 必须废除刺眼亮黄线框 #ffd573');

  for (const nodeDef of CORRIDOR_15_NODES) {
    for (const prosperity of PROSPERITY_STATES) {
      const init = nodeDef.initialByScenario['1134_shaoxing'];
      const pClear = resolveNodeVisualProfile(
        nodeDef,
        { ...nodeDef, faction: init.faction, prosperity },
        { visibility: 'clear' },
        '1134_shaoxing'
      );
      assert.ok(atlasFrames[pClear.spriteKey], `未知城塞切片: ${pClear.spriteKey}`);
      if (pClear.suburbSpriteKey) assert.ok(atlasFrames[pClear.suburbSpriteKey], `未知郊野切片: ${pClear.suburbSpriteKey}`);
      assert.ok(pClear.bannerSpriteKey && atlasFrames[pClear.bannerSpriteKey], `${nodeDef.id} 明视野必须配置有效手绘阵营牙旗切片: ${pClear.bannerSpriteKey}`);
      assert.equal(/[（）()]/.test(pClear.nameplateText), false, `题签严禁含括号: ${pClear.nameplateText}`);
      assert.equal(pClear.showProsperitySubLabel, false);
    }
  }
  pass(
    '新千里江山舆图与手绘城塞牙旗挂载、清退几何虚线与 Web 左红条黄框核验',
    '全链路零旧图集残留、零 setLineDash、零左红条亮黄框、零屋顶辕戍方块，15×3 城塞牙旗切片 100% 映射',
    ['AC-139-03']
  );

  // =========================================================================
  // AC-139-04: 双尺寸 15 题签零碰撞紧贴城基、画笺零遮挡邻城与空白绢面轻触收卷
  // =========================================================================
  const w1126 = createWorldState('1126_jingkang');
  w1126.intel = createIntelState(w1126, 'song_court');

  for (const [vw, vh] of [[1280, 676], [860, 676]]) {
    const recCtx = makeRecordingContext2D();
    const listeners = {};
    const mockCanvas = {
      clientWidth: vw,
      clientHeight: vh,
      width: vw,
      height: vh,
      style: {},
      getContext: () => recCtx,
      getBoundingClientRect: () => ({ left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh }),
      addEventListener: (evt, fn) => { listeners[evt] = fn; }
    };
    const winListeners = {};
    const origWindow = globalThis.window;
    const origFetch = globalThis.fetch;
    const origImage = globalThis.Image;
    globalThis.window = {
      addEventListener: (evt, fn) => { winListeners[evt] = fn; },
      devicePixelRatio: 1,
      innerWidth: vw,
      innerHeight: vh + 44
    };
    globalThis.fetch = () => Promise.resolve({ ok: false });
    globalThis.Image = class { set src(_) {} };

    let dismissedCount = 0;
    let selectedId = null;
    let wc;
    try {
      wc = new WorldScrollCanvas(mockCanvas, {
        onSelectNode: (nid) => { selectedId = nid; },
        onDismissNode: () => { dismissedCount += 1; }
      });
      wc.isoFrames = atlasFrames;
      wc.isoAtlasLoaded = true;
      wc.isoAtlasImg = { width: pngDecoded.width, height: pngDecoded.height };
      wc.frameCorridorFocus('xiangzhou', 'kaifeng');

      const gameMock = {
        scenarioId: '1126_jingkang',
        careerTier: 1,
        world: w1126,
        intel: w1126.intel
      };
      wc.render(gameMock);

      assert.equal(recCtx.calls.some((c) => c[0] === 'setLineDash'), false, '实机渲染过程严禁调用 setLineDash');
      assert.ok(recCtx.calls.filter((c) => c[0] === 'drawImage').length >= 20, '实机渲染必须真实绘制城塞与手绘牙旗精灵');

      // 验证全部 15 节点题签在全景视野下两两零重叠且紧贴城基 (<=42px)
      const layoutNodes = CORRIDOR_15_NODES.map((n) => ({
        ...n,
        displayName: resolveNodeMapName(n, '1126_jingkang'),
        anchorOffsetY: 16
      }));
      const labels = computeMapLabelLayout(
        layoutNodes,
        (wx, wy) => wc.worldToScreen(wx, wy),
        (txt) => Array.from(txt).length * 12.4
      );
      assert.equal(labels.length, 15);
      for (let i = 0; i < labels.length; i += 1) {
        assert.ok(labels[i].anchorDist <= 42, `${vw}×${vh} 下 ${labels[i].nodeId} 题签脱锚 (${labels[i].anchorDist.toFixed(1)}px)`);
        for (let j = i + 1; j < labels.length; j += 1) {
          assert.equal(
            boxesOverlap(labels[i], labels[j], 1),
            false,
            `${vw}×${vh} 下题签碰撞: ${labels[i].nodeId} <-> ${labels[j].nodeId}`
          );
        }
      }

      // 验证点开汴京等核心据点画笺时，停靠区不越界、不压底栏、不遮挡视口内任何据点题签与城塞本体
      const byId = Object.fromEntries(labels.map((l) => [l.nodeId, l]));
      for (const checkId of ['kaifeng', 'xiangzhou', 'luoyang']) {
        const targetLb = byId[checkId];
        const cardW = 248;
        const cardH = 228;
        const place = computeNodeFloatPlacement(
          { sx: targetLb.nodeSx, sy: targetLb.nodeSy },
          { width: cardW, height: cardH },
          { width: vw, height: vh },
          labels
        );
        assert.ok(place.left >= 10 && place.left + cardW <= vw - 10, `${vw}×${vh} ${checkId} 画笺水平越界`);
        assert.ok(place.top >= 10 && place.top + cardH <= vh - 56, `${vw}×${vh} ${checkId} 画笺压住底部 #stage-dock`);
        const floatBox = { boxX: place.left, boxY: place.top, boxW: cardW, boxH: cardH };
        for (const lb of labels) {
          const visibleInViewport = lb.nodeSx >= 16 && lb.nodeSx <= vw - 16 && lb.nodeSy >= 16 && lb.nodeSy <= vh - 54;
          if (!visibleInViewport) continue;
          assert.equal(
            boxesOverlap(floatBox, lb, 2),
            false,
            `${vw}×${vh} 打开 ${checkId} 画笺遮挡了可见据点 ${lb.nodeId}(${lb.labelText}) 题签`
          );
          const cityCoreBox = { boxX: lb.nodeSx - 16, boxY: lb.nodeSy - 16, boxW: 32, boxH: 32 };
          assert.equal(
            boxesOverlap(floatBox, cityCoreBox, 2),
            false,
            `${vw}×${vh} 打开 ${checkId} 画笺遮挡了可见据点 ${lb.nodeId} 城塞本体`
          );
        }
      }

      // 验证空白绢面原地点按 (位移 <= 6px) 触发 onDismissNode，而拖拽 (> 6px) 不误触收卷
      wc.selectedNodeId = 'kaifeng';
      listeners.mousedown({ clientX: 24, clientY: 24 });
      winListeners.mousemove({ clientX: 27, clientY: 26 }); // 位移 3.6px <= 6px
      winListeners.mouseup({});
      listeners.click({ clientX: 27, clientY: 26 });
      assert.equal(dismissedCount, 1, '原地点按空白绢面 (<=6px) 必须触发 onDismissNode 收合画笺');

      wc.selectedNodeId = 'kaifeng';
      listeners.mousedown({ clientX: 120, clientY: 120 });
      winListeners.mousemove({ clientX: 145, clientY: 138 }); // 位移 > 6px 拖拽平移
      winListeners.mouseup({});
      listeners.click({ clientX: 145, clientY: 138 });
      assert.equal(dismissedCount, 1, '拖拽平移画卷 (>6px) 严禁误触收合画笺');
      assert.equal(selectedId, null);
    } finally {
      globalThis.window = origWindow;
      globalThis.fetch = origFetch;
      globalThis.Image = origImage;
    }
  }
  pass(
    '双视口 15 题签零重叠紧贴城基、画笺零遮挡邻城与轻触收笺防误触核验',
    '1280×720 与 860×720 下 15 题签 0 重叠、画笺对可见据点 0 遮挡，<=6px 点按空白收卷且 >6px 拖拽不误触',
    ['AC-139-04']
  );

  // =========================================================================
  // AC-139-05: SDD Lint 零错误与并行 SPEC-109 100% 零文件锁冲突
  // =========================================================================
  const trackInfo = analyzeParallelTracks(ROOT_DIR);
  assert.equal(trackInfo.overlaps.length, 0, `存在多进程并行文件锁冲突: ${JSON.stringify(trackInfo.overlaps)}`);
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 存在错误: ${lint.errors.join('; ')}`);
  pass(
    'SDD 治理零漂移与并行轨道 SPEC-109 零锁冲突核验',
    `SDD Lint 0 errors，活跃轨道 overlaps=0，待双视口实机强刷截屏终验`,
    ['AC-139-05']
  );
}
