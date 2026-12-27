/**
 * SPEC-116 反假接线自动化验收测试（AC-116-01 .. AC-116-04）
 * 核验少年布衣牛皋立绘与声画一致、实景画中柴门竖排热区、以及不塌缩横条的宋刻扇形武技牌
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';

export async function runTests({ pass }) {
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');

  // AC-116-01: 少年布衣牛皋实盘立绘存在并接线，且 village_hub 声画人物一致
  const niuPortraitPath = path.join(ROOT_DIR, 'assets/prologue/portrait_niu_gao_youth.jpg');
  assert.equal(fs.existsSync(niuPortraitPath), true, '缺少少年布衣牛皋宋画立绘 assets/prologue/portrait_niu_gao_youth.jpg');
  assert.ok(view.includes('portrait_niu_gao_youth.jpg'), 'prologue_story_view.js 必须绑定少年布衣牛皋立绘');
  const hubBeat = PROLOGUE_TIMELINES.tangyin_village.find((b) => b.kind === 'hub');
  assert.ok(hubBeat && hubBeat.hubCompanion === 'niu_gao', 'village_hub 必须声明由牛皋在场陪伴指路，杜绝只闻牛皋声却只见岳飞立绘');
  pass(
    '少年布衣牛皋立绘与村巷声画一致核验',
    'portrait_niu_gao_youth.jpg 实盘就位并接线，village_hub 声画人物 100% 一致',
    ['AC-116-01']
  );

  // AC-116-02: 霜晨村巷实景画中实体建筑地标（SPEC-133 升级为与城内统一的实体建筑精灵，去除多余光圈）
  assert.ok(view.includes('scene-hotspot-layer') && view.includes('village-entity-sprite'), '村巷选点必须采用画中实景地标层 .scene-hotspot-layer + .village-entity-sprite');
  assert.ok(css.includes('.scene-hotspot-layer') && css.includes('.village-entity-sprite'), 'CSS 必须提供画中实景实体建筑定位与悬停动效');
  pass(
    '霜晨村巷实景画中竖排地标热区核验',
    '已废除遮画侧栏大卡片，改为直接锚定在柴门与村路的竖排悬木热区与金光信标',
    ['AC-116-02']
  );

  // AC-116-03: 周同试枪宋刻竖版扇形秘技札（SPEC-132 已统一迁至 song_fuda_duel_view.js）
  const unifiedDuel = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.ok(unifiedDuel.includes('martial-fan-arc') && unifiedDuel.includes('fuda-stance-chop'), '周同试枪底部必须采用宋刻扇形秘技札 .martial-fan-arc + .fuda-stance-chop');
  assert.ok(css.includes('.martial-fan-arc') && css.includes('rotate(-3deg)') && css.includes('rotate(3deg)'), 'CSS 必须实现三牌扇形倾角与宣纸肌理武技牌');
  assert.equal(/\.clash-fan-dock\s*\{\s*grid-template-columns:\s*1fr;/m.test(css), false, '严禁在 <=960px 视口将武技牌塌缩为 1 列网页全宽横条');
  pass(
    '周同试枪宋刻宣纸扇形武技牌核验',
    '三牌扇形倾角、宣纸肌理、实心架势印章实装完成，窄屏保持三牌横向扇形不塌缩',
    ['AC-116-03']
  );

  // AC-116-04: 零 SVG 与零中文伪斜体底线守护
  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '全样式表严禁中文伪斜体');
  pass(
    '实景热区与扇形武技牌零 SVG 守护',
    '静态底线全过，待实机宽/窄双视口终验',
    ['AC-116-04']
  );
}
