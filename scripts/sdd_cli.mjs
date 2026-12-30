/**
 * 《岳飞传：千里江山 × 三国志14》零外部依赖 Spec 驱动开发（SDD）治理 CLI
 *
 * 子命令：
 *   node ./scripts/sdd_cli.mjs status                     查看全部 Spec 状态与 AC 覆盖率总览
 *   node ./scripts/sdd_cli.mjs tracks                     查看多进程并行轨道与文件锁冲突检测
 *   node ./scripts/sdd_cli.mjs lint                       执行静态治理校验（漂移/路径/冲突/AC 追溯）
 *   node ./scripts/sdd_cli.mjs new <num> <slug> "<标题>"   从模板新建 Draft Spec
 *   node ./scripts/sdd_cli.mjs impact <filePath...>       查询修改源码文件影响的 Spec 与 AC
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
export const SPECS_DIR = path.join(ROOT_DIR, 'specs');
export const SUITE_PATH = path.join(ROOT_DIR, 'scripts', 'verify_full_suite.mjs');

const VALID_STATUSES = new Set(['Draft', 'Approved', 'In Progress', 'Implemented', 'Deprecated']);
const REQUIRED_FILES = [
  'AGENTS.md',
  'specs/README.md',
  'specs/SDD_ENGINEERING_PLAN.md',
  'specs/DIRECTOR_ORCHESTRATION_SPEC.md',
  'specs/WORKSTREAMS_BOARD.md',
  'specs/templates/SPEC_TEMPLATE.md',
  'specs/adr/README.md'
];

function normRelPath(p) {
  return String(p || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

function parseMetaField(content, fieldName) {
  const re = new RegExp(`^-\\s*\\*\\*${fieldName}\\*\\*:\\s*(.+)$`, 'm');
  const m = content.match(re);
  return m ? m[1].trim() : null;
}

function extractBacktickTokens(raw) {
  if (!raw) return [];
  const out = [];
  const re = /`([^`]+)`/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    out.push(m[1].trim());
  }
  return out;
}

export function parseAllSpecs(rootDir = ROOT_DIR) {
  const specsDir = path.join(rootDir, 'specs');
  if (!fs.existsSync(specsDir)) return [];
  const files = fs.readdirSync(specsDir)
    .filter((f) => /^SPEC-\d+.*\.md$/.test(f))
    .sort();

  return files.map((file) => {
    const fullPath = path.join(specsDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const rawSpecId = parseMetaField(content, 'Spec ID');
    const rawStatus = parseMetaField(content, 'Status');
    const rawTargets = parseMetaField(content, 'Code Targets');
    const rawDepends = parseMetaField(content, 'Depends On');

    const specIdTokens = extractBacktickTokens(rawSpecId);
    const statusTokens = extractBacktickTokens(rawStatus);
    const codeTargets = extractBacktickTokens(rawTargets).map(normRelPath);
    const dependsOn = rawDepends && rawDepends.includes('none')
      ? []
      : (rawDepends ? rawDepends.replace(/`/g, '').split(/[,\s]+/).filter((x) => /^SPEC-\d+$/.test(x)) : []);

    const acItems = [];
    const acRe = /^-\s*\[([ xX])\]\s*`(AC-\d+-\d+)`:\s*(.+)$/gm;
    let am;
    while ((am = acRe.exec(content)) !== null) {
      acItems.push({
        id: am[2],
        checked: am[1].toLowerCase() === 'x',
        text: am[3].trim()
      });
    }

    return {
      file,
      fullPath,
      title: titleMatch ? titleMatch[1].trim() : file,
      specId: specIdTokens[0] || (file.match(/^(SPEC-\d+)/)?.[1] || null),
      hasExplicitSpecId: specIdTokens.length > 0,
      status: statusTokens[0] || null,
      codeTargets,
      dependsOn,
      acItems,
      content
    };
  });
}

function parseReadmeRegistry(readmeContent) {
  const map = new Map();
  const rowRe = /^\|\s*\[(SPEC-\d+)\]\(\.\/([^)]+)\)\s*\|[^|]*\|\s*`([^`]+)`\s*\|/gm;
  let m;
  while ((m = rowRe.exec(readmeContent)) !== null) {
    map.set(m[2], { specId: m[1], status: m[3].trim() });
  }
  return map;
}

export function lintSpecs(rootDir = ROOT_DIR) {
  const errors = [];
  const warnings = [];

  for (const rel of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(rootDir, rel))) {
      errors.push(`缺少必需 SDD 治理文件: ${rel}`);
    }
  }

  const readmePath = path.join(rootDir, 'specs', 'README.md');
  const readmeContent = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
  const registry = parseReadmeRegistry(readmeContent);

  const suitePath = path.join(rootDir, 'scripts', 'verify_full_suite.mjs');
  const suiteContent = fs.existsSync(suitePath) ? fs.readFileSync(suitePath, 'utf8') : '';

  const specs = parseAllSpecs(rootDir);
  if (specs.length === 0) {
    errors.push('specs/ 下未找到任何 SPEC-*.md 文档');
  }

  const seenAcIds = new Set();
  const implementedAcIds = [];
  const referencedInSuiteAcIds = [];

  for (const spec of specs) {
    if (!spec.hasExplicitSpecId) {
      errors.push(`${spec.file} 缺少 **Spec ID**: \`SPEC-XXX\` 元数据`);
    }
    if (!spec.status || !VALID_STATUSES.has(spec.status)) {
      errors.push(`${spec.file} Status 非法或缺失: ${spec.status}`);
    }
    if (spec.status !== 'Draft' && spec.codeTargets.length === 0) {
      errors.push(`${spec.file} (${spec.status}) 缺少有效的 **Code Targets** 列表`);
    }
    for (const sec of ['契约', '不变量', '验收']) {
      if (!spec.content.includes(sec)) {
        errors.push(`${spec.file} 缺少必需章节关键词: ${sec}`);
      }
    }

    // 校验 README 注册表同步（零漂移）
    const regEntry = registry.get(spec.file);
    if (!regEntry) {
      errors.push(`specs/README.md 注册表未登记: ${spec.file}`);
    } else if (regEntry.status !== spec.status) {
      errors.push(`状态漂移: ${spec.file} 文件内 Status=\`${spec.status}\`，但 specs/README.md 为 \`${regEntry.status}\``);
    }

    // 校验 Implemented Spec 的 Code Targets 均存在
    if (spec.status === 'Implemented') {
      for (const target of spec.codeTargets) {
        if (!fs.existsSync(path.join(rootDir, target))) {
          errors.push(`${spec.file} 声明的 Code Target 不存在: ${target}`);
        }
      }
    }

    // 校验 AC 编号唯一性、勾选一致性与测试追溯
    if (spec.acItems.length === 0) {
      errors.push(`${spec.file} 未声明任何可追溯验收项 (- [ ] \`AC-XXX-NN\`: ...)`);
    }
    for (const ac of spec.acItems) {
      if (seenAcIds.has(ac.id)) {
        errors.push(`重复的验收编号: ${ac.id} (${spec.file})`);
      }
      seenAcIds.add(ac.id);

      const inSuite = suiteContent.includes(ac.id);
      if (spec.status === 'Implemented') {
        implementedAcIds.push(ac.id);
        if (!ac.checked) {
          errors.push(`${spec.file} 状态为 Implemented，但验收项 ${ac.id} 尚未勾选 [x]`);
        }
        if (!inSuite) {
          errors.push(`${spec.file} 的已实现验收项 ${ac.id} 未在 scripts/verify_full_suite.mjs 中引用追溯`);
        } else {
          referencedInSuiteAcIds.push(ac.id);
        }
      } else if (spec.status === 'Draft') {
        if (ac.checked) {
          errors.push(`${spec.file} 状态为 Draft，不得提前勾选验收项 ${ac.id}`);
        }
      } else if (spec.status === 'Approved' || spec.status === 'In Progress') {
        if (!inSuite) {
          warnings.push(`${spec.file} (${spec.status}) 的 ${ac.id} 尚未写入 verify_full_suite.mjs`);
        }
      }
    }
  }

  // 多进程并行轨道 Code Targets 互斥锁校验（防止 Approved / In Progress 并行写冲突）
  const activeParallel = specs.filter((s) => s.status === 'Approved' || s.status === 'In Progress');
  for (let i = 0; i < activeParallel.length; i += 1) {
    for (let j = i + 1; j < activeParallel.length; j += 1) {
      const a = activeParallel[i];
      const b = activeParallel[j];
      const overlap = a.codeTargets.filter((t) => b.codeTargets.includes(t));
      if (overlap.length > 0) {
        errors.push(`多进程文件锁冲突: ${a.specId} 与 ${b.specId} 同时声明了共享 Code Targets: ${overlap.join(', ')}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      totalSpecs: specs.length,
      implementedSpecs: specs.filter((s) => s.status === 'Implemented').length,
      draftSpecs: specs.filter((s) => s.status === 'Draft').length,
      activeParallelSpecs: activeParallel.length,
      implementedAcTotal: implementedAcIds.length,
      implementedAcTraced: referencedInSuiteAcIds.length
    }
  };
}

export function analyzeParallelTracks(rootDir = ROOT_DIR) {
  const allNonClosed = parseAllSpecs(rootDir).filter((s) =>
    s.status === 'Draft' || s.status === 'Approved' || s.status === 'In Progress'
  );
  // 与 lintSpecs 保持唯一口径：仅 Approved / In Progress 活跃并发轨道计入文件锁冲突；排队中的 Draft 仅列示不误报并发冲突
  const activeTracks = allNonClosed.filter((s) => s.status === 'Approved' || s.status === 'In Progress');
  const overlaps = [];
  for (let i = 0; i < activeTracks.length; i += 1) {
    for (let j = i + 1; j < activeTracks.length; j += 1) {
      const hit = activeTracks[i].codeTargets.filter((t) => activeTracks[j].codeTargets.includes(t));
      if (hit.length > 0) {
        overlaps.push({ a: activeTracks[i].specId, b: activeTracks[j].specId, files: hit });
      }
    }
  }
  return { tracks: allNonClosed, activeTracks, overlaps };
}

export function printTracks(rootDir = ROOT_DIR) {
  const { tracks, overlaps } = analyzeParallelTracks(rootDir);
  console.log('\n=== 多进程并行轨道与独占文件清单 ===');
  for (const t of tracks) {
    console.log(`- ${t.specId} [${t.status}] ${t.title.replace(/^SPEC-\d+:\s*/, '')}`);
    console.log(`  独占文件: ${t.codeTargets.length ? t.codeTargets.join(', ') : '(未指定)'}`);
    console.log(`  验收项数: ${t.acItems.length} (${t.acItems.map((a) => a.id).join(', ')})`);
  }
  if (overlaps.length === 0) {
    console.log('\n轨道文件锁检查: 零重叠（可安全多进程并行推进）\n');
  } else {
    console.log('\n⚠️ 检测到轨道文件重叠:');
    for (const o of overlaps) {
      console.log(`  - ${o.a} <-> ${o.b}: ${o.files.join(', ')}`);
    }
    console.log('');
  }
}

export function impactForPaths(inputPaths, rootDir = ROOT_DIR) {
  const normalizedInputs = inputPaths.map(normRelPath).filter(Boolean);
  const specs = parseAllSpecs(rootDir);
  const matches = [];

  for (const spec of specs) {
    const hitTargets = spec.codeTargets.filter((target) =>
      normalizedInputs.some((inp) => inp === target || inp.endsWith(`/${target}`) || target.endsWith(`/${inp}`))
    );
    if (hitTargets.length > 0) {
      matches.push({
        specId: spec.specId,
        file: spec.file,
        status: spec.status,
        hitTargets,
        acIds: spec.acItems.map((a) => a.id)
      });
    }
  }
  return matches;
}

export function scaffoldSpec(numArg, slugArg, titleArg, rootDir = ROOT_DIR) {
  const num = String(numArg || '').padStart(3, '0');
  if (!/^\d{3}$/.test(num)) {
    throw new Error(`Spec 编号必须为 3 位数字，收到: ${numArg}`);
  }
  const slug = String(slugArg || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) {
    throw new Error('slug 必须包含小写字母/数字/连字符');
  }
  const title = String(titleArg || '').trim();
  if (!title) {
    throw new Error('必须提供 Spec 中文标题');
  }

  const outFile = `SPEC-${num}-${slug}.md`;
  const outPath = path.join(rootDir, 'specs', outFile);
  if (fs.existsSync(outPath)) {
    throw new Error(`目标 Spec 已存在，拒绝覆盖: specs/${outFile}`);
  }

  const tplPath = path.join(rootDir, 'specs', 'templates', 'SPEC_TEMPLATE.md');
  const today = new Date().toISOString().slice(0, 10);
  const tpl = fs.readFileSync(tplPath, 'utf8');
  const rendered = tpl
    .replaceAll('SPEC-XXX', `SPEC-${num}`)
    .replaceAll('AC-XXX-', `AC-${num}-`)
    .replace('<简明中文标题>', title)
    .replace('<YYYY-MM-DD>', today);

  fs.writeFileSync(outPath, rendered, 'utf8');
  return { file: outFile, fullPath: outPath };
}

export function printStatus(rootDir = ROOT_DIR) {
  const specs = parseAllSpecs(rootDir);
  const suitePath = path.join(rootDir, 'scripts', 'verify_full_suite.mjs');
  const suiteContent = fs.existsSync(suitePath) ? fs.readFileSync(suitePath, 'utf8') : '';
  const adrDir = path.join(rootDir, 'specs', 'adr');
  const adrCount = fs.existsSync(adrDir)
    ? fs.readdirSync(adrDir).filter((f) => /^ADR-\d+.*\.md$/.test(f)).length
    : 0;

  console.log('\n=== SDD 规范库状态总览 ===');
  console.log('ID       | Status      | Targets | AC(已引用/总数) | 覆盖率 | 文件');
  console.log('---------+-------------+---------+-----------------+--------+-------------------------------------------');
  for (const s of specs) {
    const total = s.acItems.length;
    const traced = s.acItems.filter((a) => suiteContent.includes(a.id)).length;
    const pct = total > 0 ? `${Math.round((traced / total) * 100)}%` : '0%';
    console.log(
      `${(s.specId || '?').padEnd(8)} | ${(s.status || '?').padEnd(11)} | ${String(s.codeTargets.length).padEnd(7)} | ${`${traced}/${total}`.padEnd(15)} | ${pct.padEnd(6)} | ${s.file}`
    );
  }
  console.log(`ADR 记录数: ${adrCount}\n`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const [cmd, ...args] = process.argv.slice(2);
  try {
    if (!cmd || cmd === 'status') {
      printStatus(ROOT_DIR);
    } else if (cmd === 'tracks') {
      printTracks(ROOT_DIR);
    } else if (cmd === 'lint') {
      const res = lintSpecs(ROOT_DIR);
      console.log('SDD Lint Summary:', JSON.stringify(res.summary));
      for (const w of res.warnings) console.warn(`  [WARN] ${w}`);
      for (const e of res.errors) console.error(`  [ERROR] ${e}`);
      if (!res.ok) process.exit(1);
      console.log('SDD Lint PASS (0 errors)');
    } else if (cmd === 'new') {
      const [num, slug, ...titleParts] = args;
      const created = scaffoldSpec(num, slug, titleParts.join(' '), ROOT_DIR);
      console.log(`已创建 Draft Spec: specs/${created.file}`);
      console.log('提示: 请补充契约/不变量/AC 编号，并在 specs/README.md 中登记。');
    } else if (cmd === 'impact') {
      if (args.length === 0) throw new Error('请传入至少一个文件路径，例如: node ./scripts/sdd_cli.mjs impact src/engine/tactical_battle_16x12.js');
      const matches = impactForPaths(args, ROOT_DIR);
      if (matches.length === 0) {
        console.log('未命中已登记的 Spec Code Targets:', args.join(', '));
      } else {
        console.log('受影响的 Spec 与验收项:');
        for (const m of matches) {
          console.log(`  - ${m.specId} (${m.status}) [${m.file}]`);
          console.log(`    命中文件: ${m.hitTargets.join(', ')}`);
          console.log(`    关联 AC:  ${m.acIds.join(', ')}`);
        }
      }
    } else {
      throw new Error(`未知子命令: ${cmd}（支持 status | lint | new | impact）`);
    }
  } catch (err) {
    console.error('[sdd_cli ERROR]', err.message || err);
    process.exit(1);
  }
}
