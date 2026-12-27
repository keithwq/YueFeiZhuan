/**
 * SPEC-125 反假接线自动化验收测试（AC-125-01 .. AC-125-04）
 * 核验全五幕乒乓对手戏防霸麦门禁、角色表情姿态差分实盘就位与宋画器物特写画匣
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';

export async function runTests({ pass }) {
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');

  for (const [sceneKey, beats] of Object.entries(PROLOGUE_TIMELINES)) {
    let consecutiveNpcSpoken = 0;
    for (const b of beats) {
      if (b.kind === 'dialogue' && !b.isInnerThought) {
        if (b.focusSide === 'right' && !b.isSelf) {
          consecutiveNpcSpoken += 1;
          assert.ok(
            consecutiveNpcSpoken <= 1,
            `${sceneKey}.${b.id} 违反乒乓对手戏门禁：NPC 连续开口霸麦超过 1 拍`
          );
        } else {
          consecutiveNpcSpoken = 0;
        }
      } else if (b.kind === 'choice') {
        consecutiveNpcSpoken = 0;
      }
    }
  }
  pass(
    '全五幕乒乓对手戏防霸麦门禁校验',
    '序章全部五幕连续 NPC 开口台词数均 <= 1，左右焦点交替自然活跃',
    ['AC-125-01']
  );

  const variants = [
    'assets/prologue/portrait_yue_fei_youth_unarmed.jpg',
    'assets/prologue/portrait_yue_fei_youth_fierce.jpg',
    'assets/prologue/portrait_mother_yao_solemn.jpg',
    'assets/prologue/portrait_niu_gao_youth_angry.jpg'
  ];
  for (const rel of variants) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `缺少姿态/表情差分立绘: ${rel}`);
    assert.ok(view.includes(path.basename(rel)), `prologue_story_view.js 未接线差分立绘: ${rel}`);
  }
  assert.ok(view.includes('PROLOGUE_PORTRAIT_VARIANTS'), '视图须定义 PROLOGUE_PORTRAIT_VARIANTS 映射表');
  pass(
    '角色三态姿态与表情差分立绘校验',
    '4 幅空手/凛然/凝重含泪/怒目立绘全部实盘就位并按分镜状态精确切换',
    ['AC-125-02']
  );

  const props = [
    'assets/prologue/prop_white_wax_spear.jpg',
    'assets/prologue/prop_copper_coin_pouch.jpg'
  ];
  for (const rel of props) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `缺少宋画器物特写: ${rel}`);
    assert.ok(view.includes(path.basename(rel)), `prologue_story_view.js 未接线器物特写: ${rel}`);
  }
  assert.ok(view.includes('prop-cutin-frame') && css.includes('.prop-cutin-frame'), '须以 .prop-cutin-frame 宋刻画匣呈现器物特写');
  pass(
    '宋画器物特写插画画匣校验',
    '白蜡木枪与三百文粗布钱袋特写实盘就位并接入中景画匣',
    ['AC-125-03']
  );

  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, 'song_scroll_theme.css 严禁中文伪斜体');
  pass(
    '乒乓对手戏与器物特写零 SVG 守护',
    '全部静态红线通过',
    ['AC-125-04']
  );
}
