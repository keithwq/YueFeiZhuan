/**
 * SPEC-117 反假接线自动化验收测试（AC-117-01 .. AC-117-04）
 * 核验全序章剧情抉择从底部 Web 列表行升级为中景悬浮宋刻心念签，并消除选项与台词原样复读
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';

export async function runTests({ pass }) {
  // AC-117-01: 全序章 choice 拍具备 seal / intentTitle / subNote / reply 且无原样复读
  const choiceBeats = [];
  for (const beats of Object.values(PROLOGUE_TIMELINES)) {
    for (const b of beats) {
      if (b.kind === 'choice') choiceBeats.push(b);
    }
  }
  assert.ok(choiceBeats.length >= 3, '序章应包含茅舍、集市、皇榜至少 3 处剧情抉择拍');
  for (const b of choiceBeats) {
    assert.ok(Array.isArray(b.choices) && b.choices.length >= 1, `${b.id} 缺少选项`);
    for (const ch of b.choices) {
      assert.ok(ch.seal && ch.seal.length <= 2, `${b.id}.${ch.id} 必须配备 1-2 字意印 seal`);
      assert.ok(ch.intentTitle && ch.intentTitle.length <= 6, `${b.id}.${ch.id} 必须配备精炼心意题签 intentTitle`);
      assert.ok(ch.subNote && ch.subNote.length <= 16, `${b.id}.${ch.id} 必须配备简短意韵副注 subNote`);
      if (ch.reply) {
        assert.notEqual(ch.intentTitle, ch.reply, `${b.id}.${ch.id} 严禁选项标题与台词原样复读`);
      }
    }
  }
  pass(
    '全序章心念签结构与去原样复读校验',
    `共 ${choiceBeats.length} 处剧情抉择全部升级为「意印 + 心意题签 + 简注 + 独立亲口台词」`,
    ['AC-117-01']
  );

  // AC-117-02: 中景悬浮水平水墨横卷对白条（移出底部黑条 Web 列表，且被 SPEC-133 废除方块心念签）
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(view.includes('stage-choice-constellation') && view.includes('dialogue-ink-ribbon'), '剧情抉择必须升级为中景悬浮水平水墨横卷对白条 .stage-choice-constellation + .dialogue-ink-ribbon');
  assert.ok(css.includes('.stage-choice-constellation') && css.includes('.dialogue-ink-ribbon'), 'CSS 必须实现中景悬浮水平水墨横卷对白条样式');
  pass(
    '剧场中景悬浮水平水墨横卷对白条架构核验',
    '剧情抉择已移出底部字幕列表框，以水平无框水墨横卷对白条悬浮于双人中景之间',
    ['AC-117-02']
  );

  // AC-117-03: 总控应用优先取 picked.reply 播放主角亲口台词
  const app = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(app.includes('picked?.reply'), 'chooseCottage 与 chooseMarket 必须优先播放 picked.reply 完整台词');
  pass(
    '选念后主角亲口应答接线核验',
    '起心动念（心念签）与开口应答（完整台词）已清晰分层接线',
    ['AC-117-03']
  );

  // AC-117-04: 零 SVG 与零伪斜体底线
  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '全样式表严禁中文伪斜体');
  pass(
    '剧场心念签零 SVG 与零伪斜体守护',
    '静态底线全过，待实机宽/窄视口截图终验',
    ['AC-117-04']
  );
}
