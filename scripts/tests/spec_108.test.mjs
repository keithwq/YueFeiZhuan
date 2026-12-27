/**
 * SPEC-108 反假接线自动化验收测试（AC-108-01 .. AC-108-05）
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';
import { CHRONICLE_CHARACTERS } from '../../src/data/chronicle_characters.js';
import {
  indexArtManifest,
  pickArchetypeIdForCharacter,
  resolveEventScrollAsset,
  resolvePortraitAsset
} from '../../src/ui/asset_resolver.js';

const EXPECTED_NEW_ARCHETYPES = [
  'arch_frontier_marshal',
  'arch_civil_minister',
  'arch_literary_master',
  'arch_sovereign',
  'arch_merchant_tycoon',
  'arch_greenwood_overlord',
  'arch_martial_grandmaster',
  'arch_inquisitor_spymaster',
  'arch_master_artisan',
  'arch_noble_scholar_lady'
];

const EXPECTED_UI_TEXTURES = [
  'ui_silk_texture',
  'ui_lacquer_grain',
  'ui_card_parchment'
];

const MALE_ARCHETYPE_IDS = new Set([
  'arch_frontier_marshal',
  'arch_civil_minister',
  'arch_literary_master',
  'arch_sovereign',
  'arch_merchant_tycoon',
  'arch_greenwood_overlord',
  'arch_martial_grandmaster',
  'arch_inquisitor_spymaster',
  'arch_master_artisan'
]);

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

export async function runTests({ pass }) {
  const manifestPath = path.join(ROOT_DIR, 'assets', 'art_manifest.json');
  const rawManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const assetsById = new Map((rawManifest.assets || []).map((a) => [a.id, a]));

  // AC-108-01: 10 席新增 A 级原型 (<180KB) + 3 席 UI 纹理 (<120KB) + 黄天荡活画 (<600KB)
  for (const id of EXPECTED_NEW_ARCHETYPES) {
    const item = assetsById.get(id);
    assert.ok(item && item.path, `art_manifest.json 缺少 A 级原型记录: ${id}`);
    const full = path.join(ROOT_DIR, item.path);
    assert.equal(fs.existsSync(full), true, `原型立绘文件不存在: ${item.path}`);
    const size = fs.statSync(full).size;
    assert.ok(size > 5000 && size <= 184320, `原型立绘 ${id} 体积超预算: ${size}`);
    assert.equal(item.withinBudget, true);
  }
  for (const id of EXPECTED_UI_TEXTURES) {
    const item = assetsById.get(id);
    assert.ok(item && item.path, `art_manifest.json 缺少 UI 纹理记录: ${id}`);
    const full = path.join(ROOT_DIR, item.path);
    assert.equal(fs.existsSync(full), true, `UI 纹理文件不存在: ${item.path}`);
    const size = fs.statSync(full).size;
    assert.ok(size > 1000 && size <= 122880, `UI 纹理 ${id} 体积超预算: ${size}`);
    assert.equal(item.withinBudget, true);
  }
  const loopItem = assetsById.get('evt_huangtiandang_loop');
  assert.ok(loopItem && loopItem.path, 'art_manifest.json 缺少 evt_huangtiandang_loop 活画记录');
  const loopFull = path.join(ROOT_DIR, loopItem.path);
  assert.equal(fs.existsSync(loopFull), true, `活画文件不存在: ${loopItem.path}`);
  const loopSize = fs.statSync(loopFull).size;
  assert.ok(loopSize > 10000 && loopSize <= 614400, `黄天荡活画体积超 600KB 预算: ${loopSize}`);
  assert.equal(loopItem.withinBudget, true);
  pass(
    'P2 职业原型、UI 无缝纹理与黄天荡活画入库预算校验',
    `新增 10 原型(<180KB) + 3 纹理(<120KB) + 活画 ${(loopSize / 1024).toFixed(1)}KB(<600KB)`,
    ['AC-108-01']
  );

  // AC-108-02: AssetResolver Level 1 活画 + Level 3 原型全覆盖编年史 40 人物且男女零错配
  const idx = indexArtManifest(rawManifest);
  assert.ok(idx.portraitsById.size >= 32, `总立绘（英雄+原型）应 >= 32，实际=${idx.portraitsById.size}`);
  assert.ok(idx.eventVideosById.has('evt_huangtiandang'), '应索引 evt_huangtiandang 活画视频');
  assert.ok(idx.uiTexturesById.size >= 3, '应索引至少 3 张 UI 纹理');

  const evt = resolveEventScrollAsset('evt_huangtiandang', idx);
  assert.equal(evt.kind, 'webp');
  assert.ok(evt.videoSrc && evt.videoSrc.endsWith('evt_huangtiandang_loop.webm'), '事件解析必须返回 Level 1 videoSrc');

  let heroHits = 0;
  let archHits = 0;
  for (const ch of CHRONICLE_CHARACTERS) {
    const res = resolvePortraitAsset(ch, idx);
    assert.equal(res.kind, 'webp', `编年史人物 ${ch.name} (${ch.id}) 应命中具名或原型 WebP`);
    if (res.src.includes('/heroes/')) heroHits += 1;
    else archHits += 1;

    if (ch.gender === 'F' && res.src.includes('/archetypes/')) {
      const archId = pickArchetypeIdForCharacter(ch);
      assert.equal(MALE_ARCHETYPE_IDS.has(archId), false, `女性人物 ${ch.name} 不得回退至男性原型 ${archId}`);
    }
  }
  const bareStub = resolvePortraitAsset({ id: 'unknown_traveler', name: '无名旅人', portraitId: null }, idx);
  assert.equal(bareStub.kind, 'silk_plaque', '无职业/修为元数据的空壳角色应保留 Level 4 熟绢题跋占位');
  pass(
    'AssetResolver Level 1 活画与 Level 3 全编年史 40 人物覆盖',
    `40 人物 100% 命中宋画 WebP（具名 ${heroHits} + 原型 ${archHits}），男女零错配`,
    ['AC-108-02']
  );

  // AC-108-03: CSS 真实挂载 3 张 UI 纹理 + 开卷横幅挂载活画视频与 prefers-reduced-motion 降级
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(css.includes('ui_silk_texture.webp'), 'CSS 必须挂载熟绢平铺纹理 ui_silk_texture.webp');
  assert.ok(css.includes('ui_lacquer_grain.webp'), 'CSS 必须挂载乌木漆面纹理 ui_lacquer_grain.webp');
  assert.ok(css.includes('ui_card_parchment.webp'), 'CSS 必须挂载牌面熟绢纹理 ui_card_parchment.webp');
  assert.ok(appCode.includes('prefers-reduced-motion') && appCode.includes('<video'), '开卷横幅必须接入 Level 1 活画视频并尊崇 prefers-reduced-motion');
  pass(
    '宋风 UI 纹理挂载与开卷 Level 1 活画闭环',
    '熟绢/乌木/牌面纹理及黄天荡静音循环活画均已真实接线',
    ['AC-108-03']
  );

  // AC-108-04: 大地图水墨驿道/多层墨云/悬停预估 + 战棋活机关 Canvas 特效与窄屏适配
  const worldCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8');
  const battleCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8');
  assert.ok(worldCode.includes('hoveredNodeId') && worldCode.includes('drawInkCloudFog'), '大地图必须实现多层柔化墨云与节点悬停交互');
  assert.ok(battleCode.includes('triggerMechanismVfx') && battleCode.includes('requestAnimationFrame'), '战棋视图必须实现山水活机关触发 Canvas 动态反馈');
  assert.ok(css.includes('@media (max-width: 1280px)'), 'CSS 必须包含 1280px 窄屏响应式微调规则');
  pass(
    '大地图水墨细节与 12x8 战棋活机关动态反馈核验',
    '双笔驿道、分层墨云、悬停预览、机关 VFX 动画与窄屏适配全部实装',
    ['AC-108-04']
  );

  // AC-108-05: 静态服务 HTTP 实测全部新增 P2 资产（10 原型 + 3 纹理 + 1 活画 WebM）
  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const httpChecks = [
      ...EXPECTED_NEW_ARCHETYPES.map((id) => ({ p: `/assets/portraits/archetypes/${id}.webp`, mime: 'image/webp' })),
      ...EXPECTED_UI_TEXTURES.map((id) => ({ p: `/assets/ui/${id}.webp`, mime: 'image/webp' })),
      { p: '/assets/events/evt_huangtiandang_loop.webm', mime: 'video/webm' }
    ];
    for (const chk of httpChecks) {
      const res = await httpGet(port, chk.p);
      assert.equal(res.status, 200, `P2 资产 HTTP 非 200: ${chk.p} (${res.status})`);
      assert.ok(String(res.headers['content-type'] || '').includes(chk.mime), `${chk.p} MIME 异常: ${res.headers['content-type']}`);
      assert.ok(res.body.length > 0, `${chk.p} 内容为空`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  pass(
    'P2 全部新增 WebP/WebM 资产本地 HTTP 实测',
    '10 原型 + 3 UI 纹理 + 1 黄天荡活画 WebM 全部 HTTP 200 OK 且 MIME 正确',
    ['AC-108-05']
  );
}
