/**
 * SPEC-118 反假接线自动化验收测试（AC-118-01 .. AC-118-04）
 * 核验片头全自动高亮电影流播（零轻触继续、零黑屏糊图）与北宋三百文铜钱、第一人称史实修正
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { INTRO_REEL_BEATS, PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';

export async function runTests({ pass }) {
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const timelineSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/engine/cutscene_timeline.js'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/engine/prologue_and_progression.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');

  // AC-118-01: 片头三镜各配独立明亮宋画 + 自动计时推进，彻底移除「轻触继续」与压黑滤镜
  assert.ok(INTRO_REEL_BEATS.length >= 3);
  const introBackdrops = new Set(INTRO_REEL_BEATS.map((b) => b.backdropSrc).filter(Boolean));
  assert.ok(introBackdrops.size >= 3, '片头三镜必须各自配备不同北宋宋画长卷，严禁一图糊到底');
  for (const b of INTRO_REEL_BEATS) {
    assert.ok(b.durationMs >= 1800 && b.durationMs <= 4500, `片头镜 ${b.id} 必须设置合理自动流播时长`);
    const abs = path.join(ROOT_DIR, b.backdropSrc.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(abs), true, `片头宋画资产缺失: ${b.backdropSrc}`);
  }
  assert.equal(view.includes('轻触继续'), false, '片头是电影自动流播，严禁再要求玩家「轻触继续」');
  assert.equal(css.includes('brightness(0.42)'), false, '片头背景严禁再用 brightness(0.42) 压成黑屏');
  assert.ok(view.includes('clearIntroAutoTimer') && appSrc.includes('clearIntroAutoTimer'), '片头必须具备自动流播计时与跳过清理机制');
  pass(
    '电影自动流播高亮片头与三镜实盘宋画核验',
    `三镜独立明亮宋画自动流播，彻底移除「轻触继续」与压黑滤镜`,
    ['AC-118-01']
  );

  // AC-118-02: 彻底消灭三十贯缝衣襟、八贯碎钱与宣和末年天下承平硬伤
  for (const [name, src] of [['cutscene_timeline.js', timelineSrc], ['prologue_and_progression.js', progSrc]]) {
    assert.equal(src.includes('三十贯'), false, `${name} 严禁再出现荒唐的「三十贯」缝衣襟文案`);
    assert.equal(src.includes('缝进'), false, `${name} 严禁再写把成百上千铜钱「缝进」衣襟`);
    assert.equal(src.includes('八贯'), false, `${name} 序章农家散钱严禁写「八贯」`);
    assert.equal(src.includes('天下承平已久'), false, `${name} 严禁出现「宣和末年天下承平已久」史实硬伤`);
  }
  assert.ok(timelineSrc.includes('三百文') && progSrc.includes('三百文'), '序章应采用真实北宋农家「三百文铜钱」尺度');
  pass(
    '北宋铜钱尺度与宣和初年史实考据修正校验',
    '已彻底清除三十贯缝衣襟/八贯碎钱/宣和末年天下承平硬伤，统一为三百文/八十文铜钱',
    ['AC-118-02']
  );

  // AC-118-03: 序章旁白统一第一人称「我」+ 顶栏序章私囊按「文」呈现
  const motherCoinBeat = PROLOGUE_TIMELINES.cottage_dawn.find((b) => b.id === 'mother_stitch_coins');
  assert.ok(motherCoinBeat && motherCoinBeat.text.includes('我') && !motherCoinBeat.text.includes('你'), '茅舍递钱拍必须统一第一人称「我」，绝不突变成「你」');
  assert.ok(appSrc.includes('铜钱') && appSrc.includes('文'), '序章农家阶段顶栏应以真实「文」呈现私囊铜钱');
  pass(
    '序章第一人称视角统一与农家铜钱顶栏尺度校验',
    '茅舍旁白与顶栏全面对齐第一人称与北宋文钱尺度',
    ['AC-118-03']
  );

  // AC-118-04: 零 SVG 与零伪斜体守护
  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '全样式表严禁中文伪斜体');
  pass(
    '自动片头与史实修正零 SVG 守护',
    '全部底线通过，待实机浏览器核验自动流播片头亮度与修正后茅舍文案',
    ['AC-118-04']
  );
}
