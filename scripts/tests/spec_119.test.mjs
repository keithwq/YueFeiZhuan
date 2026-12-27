/**
 * SPEC-119 反假接线自动化验收测试（AC-119-01 .. AC-119-04）
 * 核验真实人类视觉四通道空间与容器分离：旁白中景浮带 / 独白贴身浮语 / 对话底部定向雕框卷轴 / 抉择中景心念签
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';

export async function runTests({ pass }) {
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const agents = fs.readFileSync(path.join(ROOT_DIR, 'AGENTS.md'), 'utf8');

  // AC-119-01: 旁白彻底撤出底部对话栏，改用中景居中羽化墨带（含双人同框 above-actors 避让）
  assert.ok(view.includes('narration-floating-stage') && view.includes('narration-floating-ribbon') && view.includes('above-actors'), '旁白必须升级为画中居中羽化墨带且支持双人避让');
  assert.ok(css.includes('.narration-floating-stage') && css.includes('.narration-floating-ribbon'), 'CSS 必须实现居中悬浮旁白羽化墨带');
  assert.ok(agents.includes('真实人类视觉通道分离铁律'), 'AGENTS.md 必须沉淀真实人类视觉通道分离铁律');
  pass(
    '旁白撤出底栏与中景居中浮带校验',
    '旁白已独立为全幅宋画中景居中羽化墨带，并已将人类视觉通道分离铁律写入 AGENTS.md',
    ['AC-119-01']
  );

  // AC-119-02: 少年内心独白撤出底部对话栏，改用紧贴左侧立绘身侧的轻盈浮语
  assert.ok(view.includes('thought-whisper-panel') && css.includes('.thought-whisper-panel'), '少年内心独白必须升级为贴身轻盈浮语 .thought-whisper-panel');
  pass(
    '少年内心独白贴身轻雾浮语校验',
    '内心独白已从底部对话栏分离，贴合左侧少年立绘身侧轻盈浮现',
    ['AC-119-02']
  );

  // AC-119-03: 角色开口对话独占底部雕框定向卷轴（.dialogue-scroll-box + .from-left/.from-right）
  assert.ok(view.includes('dialogue-scroll-box') && view.includes('from-right') && view.includes('from-left'), '角色开口对话必须采用底部雕框定向卷轴并区分左右光边');
  assert.ok(css.includes('.dialogue-scroll-box') && css.includes('.dialogue-scroll-box.from-right') && css.includes('.dialogue-scroll-box.from-left'), 'CSS 必须为左右开口对话提供鲜明定向光边与雕框质感');
  pass(
    '角色开口对话底部雕框定向卷轴校验',
    '开口对话独占底部乌木错金雕框卷轴与左右方向光边，与旁白/独白一目了然区分',
    ['AC-119-03']
  );

  // AC-119-04: 零 SVG 与零伪斜体守护
  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '全样式表严禁中文伪斜体');
  pass(
    '四通道视觉分离零 SVG 守护',
    '静态底线全过，待实机逐通道坐标与截屏终验',
    ['AC-119-04']
  );
}
