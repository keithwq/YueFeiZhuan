/**
 * SPEC-115 反假接线自动化验收测试（AC-115-01 .. AC-115-04）
 * 核验单句逐字演播、去主角「岳飞」名牌、片头-选择页-铺垫-自我-母亲五段结构、少年布衣岳飞与功能性宋画底图
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  INTRO_REEL_BEATS,
  PROLOGUE_TIMELINES,
  createTimelineCursor,
  getCurrentBeat,
  advanceTimelineBeat
} from '../../src/engine/cutscene_timeline.js';

function countSentences(text = '') {
  const cleaned = String(text).replace(/[「」『』]/g, '').trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(/[。！？]/).filter((s) => s.trim().length > 0);
  return parts.length;
}

export async function runTests({ pass }) {
  // AC-115-01: 全量分镜严格单句短拍（无多句长段落）+ 视图具备逐字演播控制
  assert.ok(Array.isArray(INTRO_REEL_BEATS) && INTRO_REEL_BEATS.length >= 3, '片头序幕至少包含 3 拍单句');
  for (const b of INTRO_REEL_BEATS) {
    assert.ok(countSentences(b.text) <= 1, `片头拍 ${b.id} 超出单句限制: ${b.text}`);
  }
  for (const [sceneKey, beats] of Object.entries(PROLOGUE_TIMELINES)) {
    for (const b of beats) {
      if (b.text) {
        assert.ok(countSentences(b.text) <= 1, `${sceneKey}.${b.id} 必须严格一句话一出，当前包含多句: ${b.text}`);
        assert.ok(b.text.length <= 36, `${sceneKey}.${b.id} 单句过长（${b.text.length}字）: ${b.text}`);
      }
    }
  }
  const viewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  assert.ok(viewSrc.includes('startBeatTypewriter') && viewSrc.includes('finishActiveTypewriter'), '视图必须实现逐字演播与轻触补全当句节拍');
  pass(
    '全量单句短拍与逐字水墨吐字演播校验',
    `片头 ${INTRO_REEL_BEATS.length} 拍 + 序章全 5 幕均严格单句精炼呈现并支持逐字吐字`,
    ['AC-115-01']
  );

  // AC-115-02: 主角本人独白/抉择/应答彻底隐藏「岳飞」名牌
  const cottageBeats = PROLOGUE_TIMELINES.cottage_dawn;
  const selfBeats = cottageBeats.filter((b) => b.isSelf);
  assert.ok(selfBeats.length >= 4, '岳家茅舍幕必须包含少年自我独白、抉择与应答等 isSelf 拍');
  for (const b of selfBeats) {
    assert.equal(b.hideSpeakerLabel, true, `主角自身拍 ${b.id} 必须隐藏冗余的「岳飞」铭牌`);
    assert.equal(b.focusSide, 'left', `主角自身拍 ${b.id} 焦点应锁定左侧少年立绘`);
  }
  assert.ok(viewSrc.includes('beat.hideSpeakerLabel') || viewSrc.includes('beat.isSelf'), '视图必须依据 isSelf/hideSpeakerLabel 省略主角姓名栏');
  pass(
    '主角视角去冗余「岳飞」铭牌校验',
    `共 ${selfBeats.length} 拍主角独白/抉择/应答均免除多余「岳飞」标签，纯靠左立绘聚焦表达`,
    ['AC-115-02']
  );

  // AC-115-03: 严格五段起承：片头(intro_reel) -> 选择页(title) -> 铺垫(buildup) -> 自我(self) -> 母亲(mother)
  const phases = cottageBeats.map((b) => b.stagePhase).filter(Boolean);
  const firstBuildup = phases.indexOf('buildup');
  const firstSelf = phases.indexOf('self');
  const firstMother = phases.indexOf('mother');
  assert.ok(firstBuildup >= 0 && firstSelf > firstBuildup && firstMother > firstSelf, `五段起承顺序错误: ${phases.join(' -> ')}`);

  // 验证自我阶段只有左侧少年岳飞入画（母亲尚未出场）
  const selfIntroBeat = cottageBeats.find((b) => b.stagePhase === 'self');
  assert.equal(selfIntroBeat.leftVisible, true, '自我阶段必须由少年岳飞独自入画');
  assert.equal(selfIntroBeat.rightVisible, false, '自我阶段母亲尚未入画，严禁提前并排站桩');

  // 验证铺垫阶段包含背景功能切镜（外景 -> 茅舍内景）
  const buildupBackdrops = new Set(cottageBeats.filter((b) => b.stagePhase === 'buildup' && b.backdropOverride).map((b) => b.backdropOverride));
  assert.ok(buildupBackdrops.size >= 2, '铺垫阶段必须通过不同功能性背景切镜建立时空（外景雪村 -> 暖灯茅舍）');

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(viewSrc.includes('export function renderIntroReel') && appSrc.includes("activeStage === 'intro'") && appSrc.includes('renderIntroReel'), '总控与视图必须先进入片头(intro)再切入选择页(title)');
  pass(
    '片头-选择页-铺垫-自我-母亲五段式剧作结构核验',
    '首屏片头序幕 -> 选择页 -> 外景切入内景铺垫 -> 少年独自自我独白 -> 母亲入画对白闭环成立',
    ['AC-115-03']
  );

  // AC-115-04: 少年布衣岳飞与三幅功能宋画底图实盘存在且已接线
  const bespokeAssets = [
    'assets/prologue/portrait_yue_fei_youth.jpg',
    'assets/prologue/bg_yue_cottage_dawn.jpg',
    'assets/prologue/bg_tangyin_frost_lane.jpg',
    'assets/prologue/bg_zhoutong_yard_snow.jpg'
  ];
  for (const rel of bespokeAssets) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `缺少 SPEC-115 专属宋画资产: ${rel}`);
    assert.ok(viewSrc.includes(path.basename(rel)), `prologue_story_view.js 未接线专属资产: ${rel}`);
  }
  pass(
    '少年布衣岳飞立绘与三幅功能性宋画场景底图校验',
    '4 幅专属宋画资产实盘就位并全部实装至序章舞台，彻底替换成年铁甲与茶馆穿帮',
    ['AC-115-04']
  );
}
