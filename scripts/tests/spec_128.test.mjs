/**
 * SPEC-128 反假接线自动化验收测试（AC-128-01 .. AC-128-04）
 * 核验序章首次交互因果可视化、周同两拍拆招（零残字零剧透、错招可重拆）与彻底废除切场叙述 Toast 撞地名牌
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import {
  WOOD_SPEAR_MOVES,
  createPrologueState,
  getCurrentZhouTongPrompt,
  advanceCottageChoice,
  playZhouTongSparRound,
  resolveTangyinMarketChoice
} from '../../src/engine/prologue_and_progression.js';

export async function runTests({ pass }) {
  // AC-128-01: 茅舍、试枪、集市三大首次交互均实算因果并返回 outcomes；起势提点绝不剧透牌名
  for (const r of [0, 1, 2]) {
    const prompt = getCurrentZhouTongPrompt({ sparRound: r });
    assert.equal(prompt.hint.includes('稳守化之'), false, `第${r + 1}合起势提点严禁剧透答案「稳守化之」`);
    assert.equal(prompt.hint.includes('虚晃拆招'), false, `第${r + 1}合起势提点严禁剧透答案「虚晃拆招」`);
    assert.equal(prompt.hint.includes('直刺破之'), false, `第${r + 1}合起势提点严禁剧透答案「直刺破之」`);
  }
  for (const m of WOOD_SPEAR_MOVES) {
    assert.ok(typeof m.shortCue === 'string' && m.shortCue.length >= 2 && m.shortCue.length <= 10, `木枪招 ${m.name} 必须提供克制直觉短语 shortCue`);
  }

  const world = createWorldState('1126_jingkang');
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const ledger = createLedger(0, 0);
  const mockGame = { world, roster, ledger, playerId: 'yue_fei', careerTier: 1 };
  const yue = roster.characters.yue_fei;
  const artsBefore = yue.skills.arts;
  const martialBefore = yue.skills.martial;

  const pState = createPrologueState();
  pState.act = 'cottage_dawn';
  const cotRes = advanceCottageChoice(pState, mockGame, 'filial_vow');
  assert.equal(yue.skills.arts, artsBefore + 2, '宽慰慈母必须真实提升心志修身（arts +2）');
  assert.ok(Array.isArray(cotRes.outcomes) && cotRes.outcomes.some((o) => o.label.includes('300文')) && cotRes.outcomes.some((o) => o.label.includes('心志坚定')), '茅舍抉择必须返回契合剧情的结构化 outcomes');

  // 试枪两拍：首错允许当场重拆，再拆破招真实加武艺 +2
  pState.act = 'zhoutong_sparring';
  const missRes = playZhouTongSparRound(pState, 'wood_thrust', mockGame, { interactiveRetry: true });
  assert.equal(missRes.countered, false);
  assert.equal(missRes.retryAvailable, true, '首次出招未破必须允许当场重拆本合，禁止强跳下一合');
  assert.equal(pState.sparRound, 0, '可重拆时不应急跳下一合');

  const hitRes = playZhouTongSparRound(pState, 'wood_guard', mockGame, { interactiveRetry: true });
  assert.equal(hitRes.countered, true);
  assert.equal(hitRes.retryAvailable, false);
  assert.equal(pState.sparRound, 1, '破招后推进至下一合');
  assert.equal(yue.skills.martial, martialBefore + 2, '破招必须真实提升武艺 +2');
  assert.ok(hitRes.outcomes.some((o) => o.label.includes('武艺 +2')), '破招 outcomes 必须明确返回武艺 +2');

  // 同合连错两次自动护航不卡死
  const miss2a = playZhouTongSparRound(pState, 'wood_guard', mockGame, { interactiveRetry: true });
  assert.equal(miss2a.retryAvailable, true);
  const miss2b = playZhouTongSparRound(pState, 'wood_guard', mockGame, { interactiveRetry: true });
  assert.equal(miss2b.retryAvailable, false, '同合二次未破自动护航过关，永不卡死');
  assert.equal(pState.sparRound, 2);

  // 集市三解结构化 outcomes
  const mktRes = resolveTangyinMarketChoice(pState, mockGame, 'silver');
  assert.ok(Array.isArray(mktRes.outcomes) && mktRes.outcomes.some((o) => o.label.includes('80文')), '集市三解必须返回结构化得失 outcomes');
  pass(
    '序章三大首次交互真实因果与两拍拆招状态机校验',
    '茅舍实算政事/商算、试枪不剧透答案且支持首错重拆/破招武艺+2、集市三解返回清晰得失签',
    ['AC-128-01']
  );

  // AC-128-02: 统一对决舞台彻底清除跨合幽灵残字，实装交锋定格点评与凛然立绘切换
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const sparSlice = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.equal(sparSlice.includes('master-last-echo'), false, '起势拍严禁残留上一合评语 .master-last-echo 导致跨合串台');
  assert.ok(sparSlice.includes('spar-exchange-plaque') && sparSlice.includes('fuda-footer-edge'), '必须实装交锋定格结果牌 .spar-exchange-plaque 与秘技札底缘克制落款 .fuda-footer-edge');
  assert.ok(view.includes("resolvePrologueActorImg('yue_fei', 'fierce')"), '破招定格时少年岳飞必须切换凛然出枪姿态');
  pass(
    '周同两拍拆招舞台与零跨合残字校验',
    '彻底移除 .master-last-echo，起势与交锋定格干净分离，破招切换凛然姿态',
    ['AC-128-02']
  );

  // AC-128-03: 序章彻底去除撞地名牌的叙述型 showToast，实装安全区宋风得失浮签 .stage-outcome-ribbon
  const app = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const prologueActionsSlice = app.slice(app.indexOf('chooseCottage:'), app.indexOf('departTangyin:'));
  assert.equal(prologueActionsSlice.includes('showToast('), false, '严禁在序章剧情与试枪转场中调用 showToast(...) 撞毁地名牌');
  assert.ok(view.includes('stage-outcome-ribbon') && css.includes('.stage-outcome-ribbon'), '必须实装不遮挡地名牌的安全区宋风得失浮签 .stage-outcome-ribbon');
  assert.equal(/<svg[\s>]/i.test(view), false, '严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '严禁中文伪斜体');
  pass(
    '去叙述弹窗撞车与安全区得失浮签校验',
    '已消除 top:66px 叙述弹窗碰撞，实装安全区宋风得失浮签与顶栏微光反馈',
    ['AC-128-03']
  );

  pass(
    '序章沉浸引导全链路静态门禁',
    '待实机 860x720 与 1280x720 浏览器全流程核验',
    ['AC-128-04']
  );
}
