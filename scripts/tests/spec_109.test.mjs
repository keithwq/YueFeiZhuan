/**
 * SPEC-109 反假接线自动化验收测试（AC-109-01 .. AC-109-03）
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';
import { CHRONICLE_CHARACTERS } from '../../src/data/chronicle_characters.js';
import { indexArtManifest, resolvePortraitAsset } from '../../src/ui/asset_resolver.js';

const WAVE4_HERO_CHAR_IDS = [
  'zhao_gou',
  'xin_qiji',
  'niu_gao',
  'xu_miaoyun',
  'xiao_tabuyan',
  'yue_yinping',
  'zhou_tong',
  'li_gang',
  'zhao_ding',
  'zhang_jun',
  'yang_yao'
];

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

  // AC-109-01: 11 张新增专属 WebP (<180 KB) 实盘落地 & 清单登记
  for (const cid of WAVE4_HERO_CHAR_IDS) {
    const id = `hero_${cid}`;
    const item = assetsById.get(id);
    assert.ok(item && item.path, `art_manifest.json 缺少 Wave 4 具名立绘: ${id}`);
    const full = path.join(ROOT_DIR, item.path);
    assert.equal(fs.existsSync(full), true, `Wave 4 具名立绘不存在: ${item.path}`);
    const size = fs.statSync(full).size;
    assert.ok(size > 5000 && size <= 184320, `${id} 体积超预算: ${size} bytes`);
    assert.equal(item.withinBudget, true);
  }
  const totalHeroes = (rawManifest.assets || []).filter((a) => a.domain === 'portrait_hero' && a.path).length;
  assert.ok(totalHeroes >= 32, `清单总具名英雄立绘应 >= 32，实际=${totalHeroes}`);
  pass(
    'Wave 4 11 位核心人物专属 WebP 入库与预算校验',
    `新增 11 席专属立绘全部 <180KB，清单具名英雄总计 ${totalHeroes} 席`,
    ['AC-109-01']
  );

  // AC-109-02: AssetResolver 具名优先解析（含 xu_miaoyun 优先覆盖 arch_medical_saint）
  const idx = indexArtManifest(rawManifest);
  for (const cid of WAVE4_HERO_CHAR_IDS) {
    const ch = CHRONICLE_CHARACTERS.find((c) => c.id === cid);
    assert.ok(ch, `编年史中未找到角色: ${cid}`);
    const resolved = resolvePortraitAsset(ch, idx);
    assert.equal(resolved.kind, 'webp', `${ch.name} 应解析为 WebP`);
    assert.ok(
      resolved.src.endsWith(`/hero_${cid}.webp`),
      `${ch.name} (${cid}) 应优先命中专属立绘 hero_${cid}.webp，实际=${resolved.src}`
    );
  }
  pass(
    'AssetResolver 具名优先解析校验（含徐妙云覆盖原型）',
    '赵构/辛弃疾/牛皋/徐妙云/萧塔不烟等 11 位核心人物 100% 直出专属英雄立绘',
    ['AC-109-02']
  );

  // AC-109-03: 静态服务 HTTP 实测全部 11 张新增 WebP 200 OK
  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    for (const cid of WAVE4_HERO_CHAR_IDS) {
      const p = `/assets/portraits/heroes/hero_${cid}.webp`;
      const res = await httpGet(port, p);
      assert.equal(res.status, 200, `HTTP 返回非 200: ${p} (${res.status})`);
      assert.ok(String(res.headers['content-type'] || '').includes('image/webp'), `${p} MIME 异常`);
      assert.ok(res.body.length > 0);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  pass(
    'Wave 4 11 张专属 WebP 本地 HTTP 实测',
    '全部 11 张新增立绘 HTTP 200 OK 且 MIME=image/webp',
    ['AC-109-03']
  );
}
