/**
 * 《岳飞传：千里江山》2026 宋代立志传（v1.0「两京一江汉」）
 * 零外部依赖反假接线全量验收套件（scripts/verify_full_suite.mjs）
 *
 * 门禁契约（AGENTS.md Gate 3 & Gate 5）：
 * - 任何进入 In Progress / Implemented 的 SPEC-1NN，其全部 AC-1NN-NN 必须在此套件中
 *   通过 pass(label, detail, ['AC-1NN-NN']) 绑定真实状态流闭环断言，严禁静态假绿测试。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintSpecs, parseAllSpecs, ROOT_DIR } from './sdd_cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const results = [];
const passedAcIds = new Set();

export function pass(label, detail = '', acIds = []) {
  results.push({ ok: true, label, detail, acIds });
  for (const id of acIds) passedAcIds.add(id);
  const tag = acIds.length ? ` [${acIds.join(', ')}]` : '';
  console.log(`  [PASS] ${label}${tag}${detail ? ` — ${detail}` : ''}`);
}

export function fail(label, err) {
  results.push({ ok: false, label, detail: err?.message || String(err), acIds: [] });
  console.error(`  [FAIL] ${label} — ${err?.stack || err}`);
}

async function runPhase0AndGovernanceChecks() {
  console.log('\n=== 1. Phase 0 净空基线与 SDD 治理核验 ===');

  // 确认保留资产 100% 完好
  const mustPreserve = [
    'assets/art_manifest.json',
    'assets/map/qianli_jiangshan_corridor_hd.jpg',
    'assets/map/song_corridor_sprites_hd.png',
    'assets/map/song_corridor_sprites_hd.json',
    'assets/events/evt_huangtiandang.webp',
    'assets/portraits/heroes/hero_yue_fei.webp',
    'seed_data/cities_254_wgs84.json',
    'seed_data/yuefei_verified_officers_2030.json',
    'src/ui/song_audio_synth.js',
    'scripts/serve_web_sandbox.mjs',
    'scripts/sdd_cli.mjs'
  ];
  for (const rel of mustPreserve) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `保留资产缺失: ${rel}`);
  }
  pass('Salvage 保留资产完整性', `共核验 ${mustPreserve.length} 项核心保留资产完好`);

  // 确认 v0 旧壳物理清退完毕（无残留）
  const mustBePurged = [
    'specs/SPEC-001-world-sandbox-25d.md',
    'specs/SPEC-002-tactical-hex-supply-16x12.md',
    'src/engine/tactical_battle_16x12.js',
    'src/ui/tactical_board_16x12.js',
    'src/ui/song_portrait_and_relic_svg.js',
    'staged_src',
    'EMPTY_DIR_BOOTSTRAP_SPEC.md',
    'ANTIGRAVITY_HANDOFF_SPEC.md'
  ];
  for (const rel of mustBePurged) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), false, `旧 v0 废弃文件未清退: ${rel}`);
  }
  pass('Phase 0 旧壳物理净空', '零旧 SPEC-001..006 / 16x12 涂色引擎 / 几何小人 SVG 残留');

  // 确认静态服务器已支持 WebP / WebM
  const serverSrc = fs.readFileSync(path.join(ROOT_DIR, 'scripts', 'serve_web_sandbox.mjs'), 'utf8');
  assert.ok(serverSrc.includes("'.webp': 'image/webp'"), 'serve_web_sandbox.mjs 缺少 .webp MIME');
  assert.ok(serverSrc.includes("'.webm': 'video/webm'"), 'serve_web_sandbox.mjs 缺少 .webm MIME');
  pass('静态服务器 WebP/WebM MIME 支持', 'serve_web_sandbox.mjs 已支持现代宋画资产格式');

  // 执行 SDD Lint
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
  pass('SDD 规范库静态治理校验', `Specs=${lint.summary.totalSpecs}, 0 errors`);
}

async function runActiveSpecSuites() {
  console.log('\n=== 2. SPEC-101..151 反假接线自动化测试挂载 ===');
  const specs = parseAllSpecs(ROOT_DIR);
  const specModules = [
    { id: 'SPEC-101', rel: './tests/spec_101.test.mjs', acs: ['AC-101-01', 'AC-101-02', 'AC-101-03', 'AC-101-04'] },
    { id: 'SPEC-102', rel: './tests/spec_102.test.mjs', acs: ['AC-102-01', 'AC-102-02', 'AC-102-03', 'AC-102-04'] },
    { id: 'SPEC-103', rel: './tests/spec_103.test.mjs', acs: ['AC-103-01', 'AC-103-02', 'AC-103-03', 'AC-103-04'] },
    { id: 'SPEC-104', rel: './tests/spec_104.test.mjs', acs: ['AC-104-01', 'AC-104-02', 'AC-104-03', 'AC-104-04'] },
    { id: 'SPEC-105', rel: './tests/spec_105.test.mjs', acs: ['AC-105-01', 'AC-105-02', 'AC-105-03', 'AC-105-04'] },
    { id: 'SPEC-106', rel: './tests/spec_106.test.mjs', acs: ['AC-106-01', 'AC-106-02', 'AC-106-03', 'AC-106-04'] },
    { id: 'SPEC-107', rel: './tests/spec_107.test.mjs', acs: ['AC-107-01', 'AC-107-02', 'AC-107-03', 'AC-107-04', 'AC-107-05'] },
    { id: 'SPEC-108', rel: './tests/spec_108.test.mjs', acs: ['AC-108-01', 'AC-108-02', 'AC-108-03', 'AC-108-04', 'AC-108-05'] },
    { id: 'SPEC-109', rel: './tests/spec_109.test.mjs', acs: ['AC-109-01', 'AC-109-02', 'AC-109-03'] },
    { id: 'SPEC-110', rel: './tests/spec_110.test.mjs', acs: ['AC-110-01', 'AC-110-02', 'AC-110-03', 'AC-110-04'] },
    { id: 'SPEC-111', rel: './tests/spec_111.test.mjs', acs: ['AC-111-01', 'AC-111-02', 'AC-111-03', 'AC-111-04'] },
    { id: 'SPEC-112', rel: './tests/spec_112.test.mjs', acs: ['AC-112-01', 'AC-112-02', 'AC-112-03', 'AC-112-04'] },
    { id: 'SPEC-113', rel: './tests/spec_113.test.mjs', acs: ['AC-113-01', 'AC-113-02', 'AC-113-03', 'AC-113-04'] },
    { id: 'SPEC-114', rel: './tests/spec_114.test.mjs', acs: ['AC-114-01', 'AC-114-02', 'AC-114-03', 'AC-114-04'] },
    { id: 'SPEC-119', rel: './tests/spec_119.test.mjs', acs: ['AC-119-01', 'AC-119-02', 'AC-119-03', 'AC-119-04'] },
    { id: 'SPEC-120', rel: './tests/spec_120.test.mjs', acs: ['AC-120-01', 'AC-120-02', 'AC-120-03', 'AC-120-04'] },
    { id: 'SPEC-126', rel: './tests/spec_126.test.mjs', acs: ['AC-126-01', 'AC-126-02', 'AC-126-03', 'AC-126-04'] },
    { id: 'SPEC-130', rel: './tests/spec_130.test.mjs', acs: ['AC-130-01', 'AC-130-02', 'AC-130-03', 'AC-130-04'] },
    { id: 'SPEC-131', rel: './tests/spec_131.test.mjs', acs: ['AC-131-01', 'AC-131-02', 'AC-131-03', 'AC-131-04'] },
    { id: 'SPEC-132', rel: './tests/spec_132.test.mjs', acs: ['AC-132-01', 'AC-132-02', 'AC-132-03', 'AC-132-04', 'AC-132-05'] },
    { id: 'SPEC-133', rel: './tests/spec_133.test.mjs', acs: ['AC-133-01', 'AC-133-02', 'AC-133-03', 'AC-133-04'] },
    { id: 'SPEC-135', rel: './tests/spec_135.test.mjs', acs: ['AC-135-01', 'AC-135-02', 'AC-135-03', 'AC-135-04'] },
    { id: 'SPEC-136', rel: './tests/spec_136.test.mjs', acs: ['AC-136-01', 'AC-136-02', 'AC-136-03', 'AC-136-04', 'AC-136-05'] },
    { id: 'SPEC-138', rel: './tests/spec_138.test.mjs', acs: ['AC-138-01', 'AC-138-02', 'AC-138-03', 'AC-138-04', 'AC-138-05', 'AC-138-06'] },
    { id: 'SPEC-139', rel: './tests/spec_139.test.mjs', acs: ['AC-139-01', 'AC-139-02', 'AC-139-03', 'AC-139-04', 'AC-139-05'] },
    { id: 'SPEC-140', rel: './tests/spec_140.test.mjs', acs: ['AC-140-01', 'AC-140-02', 'AC-140-03', 'AC-140-04', 'AC-140-05', 'AC-140-06'] },
    { id: 'SPEC-141', rel: './tests/spec_141.test.mjs', acs: ['AC-141-01', 'AC-141-02', 'AC-141-03', 'AC-141-04', 'AC-141-05', 'AC-141-06'] },
    { id: 'SPEC-142', rel: './tests/spec_142.test.mjs', acs: ['AC-142-01', 'AC-142-02', 'AC-142-03', 'AC-142-04', 'AC-142-05', 'AC-142-06'] },
    { id: 'SPEC-143', rel: './tests/spec_143.test.mjs', acs: ['AC-143-01', 'AC-143-02', 'AC-143-03', 'AC-143-04', 'AC-143-05'] },
    { id: 'SPEC-144', rel: './tests/spec_144.test.mjs', acs: ['AC-144-01', 'AC-144-02', 'AC-144-03', 'AC-144-04', 'AC-144-05'] },
    { id: 'SPEC-145', rel: './tests/spec_145.test.mjs', acs: ['AC-145-01', 'AC-145-02', 'AC-145-03', 'AC-145-04', 'AC-145-05'] },
    { id: 'SPEC-146', rel: './tests/spec_146.test.mjs', acs: ['AC-146-01', 'AC-146-02', 'AC-146-03', 'AC-146-04', 'AC-146-05'] },
    { id: 'SPEC-147', rel: './tests/spec_147.test.mjs', acs: ['AC-147-01', 'AC-147-02', 'AC-147-03', 'AC-147-04', 'AC-147-05'] },
    { id: 'SPEC-148', rel: './tests/spec_148.test.mjs', acs: ['AC-148-01', 'AC-148-02', 'AC-148-03', 'AC-148-04', 'AC-148-05', 'AC-148-06'] },
    { id: 'SPEC-149', rel: './tests/spec_149.test.mjs', acs: ['AC-149-01', 'AC-149-02', 'AC-149-03', 'AC-149-04', 'AC-149-05'] },
    { id: 'SPEC-150', rel: './tests/spec_150.test.mjs', acs: ['AC-150-01', 'AC-150-02', 'AC-150-03', 'AC-150-04', 'AC-150-05'] },
    { id: 'SPEC-151', rel: './tests/spec_151.test.mjs', acs: ['AC-151-01', 'AC-151-02', 'AC-151-03', 'AC-151-04', 'AC-151-05', 'AC-151-06'] },
    { id: 'SPEC-152', rel: './tests/spec_152.test.mjs', acs: ['AC-152-01', 'AC-152-02', 'AC-152-03', 'AC-152-04', 'AC-152-05', 'AC-152-06'] },
    { id: 'SPEC-153', rel: './tests/spec_153.test.mjs', acs: ['AC-153-01', 'AC-153-02', 'AC-153-03', 'AC-153-04', 'AC-153-05', 'AC-153-06'] },
    { id: 'SPEC-154', rel: './tests/spec_154.test.mjs', acs: ['AC-154-01', 'AC-154-02', 'AC-154-03', 'AC-154-04', 'AC-154-05', 'AC-154-06'] },
    { id: 'SPEC-155', rel: './tests/spec_155.test.mjs', acs: ['AC-155-01', 'AC-155-02', 'AC-155-03', 'AC-155-04', 'AC-155-05', 'AC-155-06'] },
    { id: 'SPEC-156', rel: './tests/spec_156.test.mjs', acs: ['AC-156-01', 'AC-156-02', 'AC-156-03', 'AC-156-04', 'AC-156-05', 'AC-156-06'] },
    { id: 'SPEC-157', rel: './tests/spec_157.test.mjs', acs: ['AC-157-01', 'AC-157-02', 'AC-157-03', 'AC-157-04', 'AC-157-05', 'AC-157-06'] },
    { id: 'SPEC-158', rel: './tests/spec_158.test.mjs', acs: ['AC-158-01', 'AC-158-02', 'AC-158-03', 'AC-158-04', 'AC-158-05', 'AC-158-06'] }
  ];

  for (const entry of specModules) {
    const spec = specs.find((s) => s.specId === entry.id);
    const fullTestPath = path.join(__dirname, entry.rel);
    if (!spec || spec.status === 'Draft' || spec.status === 'Approved') {
      console.log(`  [SKIP] ${entry.id} 当前为 ${spec?.status || 'Unknown'} 状态（尚未进入 In Progress）`);
      continue;
    }
    try {
      assert.equal(
        fs.existsSync(fullTestPath),
        true,
        `${entry.id} (${spec.status}) 缺少对应测试脚本: scripts/${entry.rel.replace(/^\.\//, '')}`
      );
      const mod = await import(entry.rel);
      assert.equal(typeof mod.runTests, 'function', `${entry.rel} 必须导出 async function runTests({ pass })`);
      await mod.runTests({ pass });
      for (const acId of entry.acs) {
        assert.ok(passedAcIds.has(acId), `${entry.id} 测试未覆盖声明验收项 ${acId}`);
      }
    } catch (err) {
      fail(`${entry.id} (${spec.status})`, err);
    }
  }
}

async function main() {
  try {
    await runPhase0AndGovernanceChecks();
    await runActiveSpecSuites();
  } catch (err) {
    fail('验收套件运行异常', err);
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n=== 验收汇总 === PASS=${results.length - failed.length} | FAIL=${failed.length} | 已覆盖 AC=${passedAcIds.size}`);
  if (failed.length > 0) process.exit(1);
}

main();
