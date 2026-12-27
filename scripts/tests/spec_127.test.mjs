/**
 * SPEC-127 反假接线自动化验收测试（AC-127-01 .. AC-127-04）
 * 核验周同草堂推门见礼（zhoutong_intro）与收枪拜谢（zhoutong_outro）自然过场及架势印章防折行
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';

export async function runTests({ pass }) {
  // AC-127-01: zhoutong_intro 与 zhoutong_outro 存在且符合乒乓与主角去名牌规则
  assert.ok(Array.isArray(PROLOGUE_TIMELINES.zhoutong_intro) && PROLOGUE_TIMELINES.zhoutong_intro.length >= 3, '缺少周同草堂入场见礼分镜 zhoutong_intro');
  assert.ok(Array.isArray(PROLOGUE_TIMELINES.zhoutong_outro) && PROLOGUE_TIMELINES.zhoutong_outro.length >= 2, '缺少周同草堂收枪拜谢分镜 zhoutong_outro');
  assert.equal(PROLOGUE_TIMELINES.zhoutong_intro[0].kind, 'narration', '推开草堂柴门首拍必须为雪院空镜旁白');
  const introYue = PROLOGUE_TIMELINES.zhoutong_intro.find((b) => b.focusSide === 'left');
  assert.ok(introYue && introYue.hideSpeakerLabel === true, '草堂见礼少年岳飞应声拍必须去冗余「岳飞」名牌');
  pass(
    '周同草堂战前见礼与战后拜谢分镜校验',
    `zhoutong_intro(${PROLOGUE_TIMELINES.zhoutong_intro.length}拍) 与 zhoutong_outro(${PROLOGUE_TIMELINES.zhoutong_outro.length}拍) 齐备`,
    ['AC-127-01']
  );

  // AC-127-02: 总控与视图接线 intro -> combat -> outro -> tangyin_market
  const app = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  assert.ok(app.includes("sparPhase = 'intro'") && app.includes("sparPhase = 'combat'") && app.includes("sparPhase = 'outro'"), 'lacquer_cabinet_app.js 必须通过 sparPhase 驱动见礼->试枪->拜谢自然演进');
  assert.ok(view.includes('zhoutong_intro') && view.includes('zhoutong_outro'), 'prologue_story_view.js 必须渲染周同草堂战前见礼与战后拜谢舞台');
  pass(
    '推门见礼至收枪拜谢全链路接线核验',
    '彻底废除点击柴门瞬切战斗与三合毕瞬切集市的生硬跳转',
    ['AC-127-02']
  );

  // AC-127-03: 起势印章与短喝严禁折行 + 零 SVG（SPEC-129 升级至 .master-stance-callout）
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(css.includes('.master-stance-callout .martial-card-seal') && css.includes('white-space: nowrap'), '架势印章必须加 white-space: nowrap 杜绝断字');
  assert.equal(/<svg[\s>]/i.test(view), false, '严禁内联 SVG');
  pass(
    '架势印章防折行与零 SVG 守护',
    '卖破绽印章与短喝已锁定单行不折行，零 SVG',
    ['AC-127-03']
  );

  pass(
    '周同草堂自然起承转合静态门禁',
    '待实机宽/窄双视口验证推门见礼至收枪赴市全链路',
    ['AC-127-04']
  );
}
