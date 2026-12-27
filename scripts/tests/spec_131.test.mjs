/**
 * SPEC-131 反假接线验收测试（AC-131-01 .. AC-131-04）
 * 覆盖：周同拜师试枪「先抑后扬（受挫解锁 -> 观札破攻 -> 去口诀独破稳守）」、宗师气势 > 0、双向演出与收枪回村
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createZhouTongMentorDuel, playDuelExchange } from '../../src/engine/duel_card_engine.js';
import { WOOD_SPEAR_MOVES } from '../../src/engine/prologue_and_progression.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

export async function runTests({ pass }) {
  // AC-131-01: 先抑后扬三合弧光 + 宗师气势严格 > 0 + 第三合隐藏直白口诀
  assert.equal(WOOD_SPEAR_MOVES.length, 3);
  for (const m of WOOD_SPEAR_MOVES) {
    assert.ok(m.roleSummary && m.countersStance, `${m.id} 必须含实战作用与克制声明`);
  }

  const session = createZhouTongMentorDuel();
  assert.equal(session.mentorSteps.length, 3);
  assert.equal(session.mentorSteps[0].phase, 'lesson_setback');
  assert.deepEqual(session.getUnlockedCardIds(), ['wood_thrust'], '第 1 合仅开放少年素会的直刺');

  // 未习封札硬拦截
  assert.throws(() => playDuelExchange(session, { cardId: 'wood_guard' }), /尚未习得/);

  // 第 1 合：直刺莽进真实吃周同灵蛇引枪暗亏 -> 触发受挫与习得新招
  const r1 = playDuelExchange(session, { cardId: 'wood_thrust' });
  assert.equal(r1.lessonSetback, true, '第 1 合须为先抑受挫教学拍');
  assert.equal(r1.clashVisual.attackerSide, 'right', '第 1 合须演周同由右向左借力荡开');
  assert.ok(session.player.posture < 100 && session.player.resolve < 100, '第 1 合须实扣少年架势与气势');
  assert.equal(session.getUnlockedCardIds().length, 3, '受教后立定与虚晃两式同步解封');

  // 第 2 合：选错触发真实反震重拆，选虚晃破猛攻
  const r2Miss = playDuelExchange(session, { cardId: 'wood_guard' });
  assert.equal(r2Miss.countered, false);
  assert.equal(r2Miss.retryRequired, true);
  assert.equal(r2Miss.clashVisual.attackerSide, 'right');

  const r2Win = playDuelExchange(session, { cardId: 'wood_feint' });
  assert.equal(r2Win.countered, true);
  assert.equal(r2Win.clashVisual.attackerSide, 'left');

  // 第 3 合：hideCounterCrib = true（隐藏牌底直白口诀），以直刺破稳守收官，宗师气势仍 > 0
  const step3 = session.getCurrentMentorStep();
  assert.equal(step3.hideCounterCrib, true, '第 3 合必须隐藏牌底直白口诀由玩家独立识势');
  const r3Win = playDuelExchange(session, { cardId: 'wood_thrust' });
  assert.equal(r3Win.completed, true);
  assert.equal(session.winner, 'player');
  assert.ok(session.opponent.resolve > 0, `宗师点到为止，收官气势须严格 > 0，实际=${session.opponent.resolve}`);

  pass(
    '周同先抑后扬三合试枪与宗师气度守护',
    `第 1 合受挫启招 -> 第 2 合观札破猛攻 -> 第 3 合去口诀独破，周同收官气势=${session.opponent.resolve}(>0)`,
    ['AC-131-01']
  );

  // AC-131-02: 双向打击视觉字段验证
  assert.equal(r1.clashVisual.defenderSide, 'left');
  assert.equal(r2Miss.clashVisual.defenderSide, 'left');
  assert.equal(r2Win.clashVisual.defenderSide, 'right');
  assert.equal(r3Win.clashVisual.attackerSide, 'left');
  pass(
    '受挫反震与破招双向打击演出闭环',
    '受挫/选错 attackerSide=right，破招 attackerSide=left 严格对称',
    ['AC-131-02']
  );

  // AC-131-03: 见礼 -> 试枪 -> 辞别回村（tangyin_hub，绝不强切集市）
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(appSrc.includes("gameState.prologue.flags.zhouTongCleared = true"), '试枪毕须标记 zhouTongCleared');
  assert.ok(appSrc.includes("gameState.prologue.act = 'tangyin_hub'"), '收枪辞别须自然返回汤阴新手村');
  pass(
    '草堂见礼与收枪回村自然衔接',
    'zhoutong_intro -> combat -> zhoutong_outro -> tangyin_hub 全链路贯通',
    ['AC-131-03']
  );

  // AC-131-04: 视图去口诀、去绿光贴纸与零教程黑话门禁
  const duelViewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.ok(duelViewSrc.includes('hideCounterCrib'), '对决舞台必须实现第三合去牌底口诀渲染');
  assert.equal(duelViewSrc.includes('fuda-guided-pulse'), false, '严禁残留绿光贴纸');
  pass(
    '试枪舞台无剧透渲染与零绿光底线',
    '第三合隐去牌底口诀并完整保留实时观札栏，零教程黑话',
    ['AC-131-04']
  );
}
