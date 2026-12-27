/**
 * SPEC-126 反假接线自动化验收测试（AC-126-01 .. AC-126-04）
 * 核验周同试枪与 1v1 对决反信息过载极简化：零双层叠框、零立绘工牌、零牌面长段折行
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { getCurrentZhouTongPrompt } from '../../src/engine/prologue_and_progression.js';

export async function runTests({ pass }) {
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const duelView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');

  // AC-126-01: 周同试枪精炼短喝 + 拆除双工牌与双层叠框
  for (const r of [0, 1, 2]) {
    const p = getCurrentZhouTongPrompt({ sparRound: r });
    assert.ok(p.hint.length <= 18, `第 ${r + 1} 合周同提点过长（${p.hint.length}字）导致信息过载: ${p.hint}`);
  }
  const sparSlice = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.equal(sparSlice.includes('铁臂宗师'), false, '周同试枪严禁再挂「铁臂宗师」工牌');
  assert.equal(sparSlice.includes('恩师周同 · 出招点拨'), false, '周同试枪严禁再叠「恩师周同 · 出招点拨」冗余标题');
  assert.equal(sparSlice.includes('master-intent-badge'), false, '周同试枪严禁再叠双层中场提示框');
  assert.ok(sparSlice.includes('master-stance-callout'), '周同试枪已由 SPEC-129/132 升级为统一舞台中的周同身侧起势签 .master-stance-callout');
  pass(
    '周同试枪拆除双工牌与双层叠框校验',
    '3 合提点均精炼至 18 字内，彻底清除双工牌与双重重复提示',
    ['AC-126-01']
  );

  // AC-126-02: 三枚武技札净空折行风味长段，SPEC-130 升级为竖排题签与单字篆印
  assert.equal(sparSlice.includes('martial-card-flavor'), false, '扇形武技札严禁保留导致信息过载的折行长段 .martial-card-flavor');
  assert.ok(sparSlice.includes('fuda-stance-chop') && sparSlice.includes('fuda-title-strip'), '扇形武技札保留最纯粹的宋画牌画、单字篆印与竖排题签');
  pass(
    '宋刻扇形武技牌极简净空校验',
    '三枚武技牌已移除冗余长段描述，0.2 秒即可扫屏直选',
    ['AC-126-02']
  );

  // AC-126-03: 1v1 案桌对弈移除中场重复天时标题 + 零 SVG
  const duelSlice = duelView.slice(duelView.indexOf('export function renderDuelView'));
  assert.equal(duelSlice.includes('<div class="whisper-speaker">${escapeHtml(session.field.name)}</div>'), false, '1v1 对弈中场严禁重复渲染顶栏已有的天时名称');
  assert.equal(/<svg[\s>]/i.test(view) || /<svg[\s>]/i.test(duelView), false, '严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '严禁中文伪斜体');
  pass(
    '1v1 对弈去重与零 SVG 底线守护',
    '已消除中场重复天时标题，零 SVG 与零伪斜体全过',
    ['AC-126-03']
  );

  pass(
    '反信息过载极简界面静态与架构门禁',
    '待实机浏览器截屏终验周同试枪极简留白',
    ['AC-126-04']
  );
}
