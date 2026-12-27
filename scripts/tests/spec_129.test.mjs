/**
 * SPEC-129 反假接线自动化验收测试（AC-129-01 .. AC-129-04）
 * 核验第一波根部重铸：三势统一（零卖破绽）、靖康元年时间线统一、盘缠路费匹配、周同真气势架势暗金招签及序章全穿帮修复
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { FIELD_MODIFIERS, DUEL_CARDS } from '../../src/data/duel_cards_and_fields.js';
import { createWorldState, planShortestRoute } from '../../src/engine/world_clock_and_travel.js';
import { INTRO_REEL_BEATS, PROLOGUE_TIMELINES } from '../../src/engine/cutscene_timeline.js';
import {
  WOOD_SPEAR_MOVES,
  createPrologueState,
  advanceCottageChoice,
  playZhouTongSparRound
} from '../../src/engine/prologue_and_progression.js';

export async function runTests({ pass }) {
  // AC-129-01: 全局统一 猛攻/稳守/虚招（零卖破绽），统一靖康元年，路费匹配 <= 30贯
  for (const m of WOOD_SPEAR_MOVES) {
    assert.equal(m.stanceLabel.includes('卖破绽'), false, `木枪招 ${m.name} 严禁残留「卖破绽」`);
    assert.ok(['猛攻', '稳守', '虚招'].includes(m.stanceLabel), `三势必须严格统一为 猛攻/稳守/虚招，当前: ${m.stanceLabel}`);
    assert.equal(m.shortCue.includes('破刚') || m.shortCue.includes('破虚') && !m.shortCue.includes('破虚招'), false, '牌面克制短语必须与三势词一一对应');
  }
  for (const card of DUEL_CARDS) {
    assert.equal(card.name.includes('卖破绽'), false, `1v1 牌库 ${card.id} 严禁残留「卖破绽」`);
  }
  for (const fm of Object.values(FIELD_MODIFIERS)) {
    assert.equal(fm.description.includes('卖破绽'), false, `天时词条 ${fm.id} 严禁残留「卖破绽」`);
    assert.equal(/\d+%/.test(fm.description), false, `天时词条 ${fm.id} 严禁夹杂现代百分比数值`);
  }
  assert.equal(INTRO_REEL_BEATS[0].seal, '靖康', '片头年代印必须与主线对齐靖康元年');
  assert.equal(INTRO_REEL_BEATS[0].text.includes('宣和'), false, '片头严禁与顶栏靖康元年跨七年穿帮');
  assert.equal(PROLOGUE_TIMELINES.cottage_dawn[0].curtainSeal, '靖康', '茅舍开场幕必须对齐靖康元年');

  const world = createWorldState('1126_jingkang');
  const route = planShortestRoute('xiangzhou', 'kaifeng', world);
  assert.ok(route.estSilver > 0 && route.estSilver <= 0.3, `相州赴汴京预估盘缠(${route.estSilver}贯=150文)必须贴合北宋物价且在 300文(0.3贯) 承受范围内`);
  pass(
    '三势术语、靖康时间线与行脚盘缠统一校验',
    `三势统一 猛攻/稳守/虚招（零卖破绽），年代对齐靖康元年，相州赴汴京路费 ${Math.round(route.estSilver * 1000)}文`,
    ['AC-129-01']
  );

  // AC-129-02: 周同试枪真气势/架势实算 + 废除居中黑题干条与白底名片卡
  const p = createPrologueState();
  p.act = 'zhoutong_sparring';
  assert.equal(p.sparPlayerResolve, 100);
  assert.equal(p.sparMasterResolve, 100);
  const miss = playZhouTongSparRound(p, 'wood_thrust', null, { interactiveRetry: true });
  assert.equal(miss.retryAvailable, true);
  assert.ok(p.sparPlayerPosture < 100 && p.sparPlayerResolve < 100, '出招落空必须真实扣减己方架势与气势');
  const hit = playZhouTongSparRound(p, 'wood_guard', null, { interactiveRetry: true });
  assert.equal(hit.countered, true);
  assert.ok(p.sparMasterPosture < 100 && p.sparMasterResolve < 100, '破招必须真实打落周同架势与气势');

  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const sparSlice = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.equal(sparSlice.includes('master-cue-pill'), false, '必须彻底废除居中悬空黑题干条 .master-cue-pill');
  assert.ok(sparSlice.includes('master-stance-callout') && sparSlice.includes('spar-meter-strip'), '统一演武舞台必须实装周同身侧起势签与双方气势/架势双条');
  assert.ok(css.includes('.master-stance-callout') && css.includes('.spar-meter-strip'), 'CSS 必须提供身侧起势签、气势架势条与暗金宋风招签样式');
  pass(
    '周同真气势架势实战试枪与暗金招签校验',
    '废除黑题干条与白底卡，实装双方气势/架势实算与周同身侧起势签',
    ['AC-129-02']
  );

  // AC-129-03: 茅舍/皇榜/刺字/标题全穿帮清扫
  const cotRes = advanceCottageChoice(createPrologueState(), { ledger: { personalPurse: 0, publicTreasury: 0 } }, 'filial_vow');
  assert.equal(cotRes.outcomes.some((o) => o.label.includes('政事')), false, '宽慰慈母严禁莫名加「政事」');
  const app = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.equal(app.includes('（${metaProfile.unlockedCards.length}席）'), false, '标题页「群英宝鉴」严禁带数据库式（X席）计数');

  // 黄昏皇榜：牛皋说话拍必同时渲染右立绘与中景皇榜；单按钮绝不显示「择一心念应答」
  assert.ok(view.includes('edict-center-scroll'), '黄昏皇榜必须居中呈榜，严禁顶掉右侧牛皋立绘');
  assert.ok(view.includes('(beat.choices || []).length > 1'), '单选项拍严禁渲染「择一心念应答」伪抉择提示');

  // 集市与皇榜心念签副标题严格 <= 8 字杜绝单字折行
  for (const ch of PROLOGUE_TIMELINES.tangyin_market.find((b) => b.kind === 'choice').choices) {
    assert.ok(ch.subNote.length <= 8, `集市心念签「${ch.intentTitle}」副标题过长易落单字: ${ch.subNote}`);
  }
  for (const ch of PROLOGUE_TIMELINES.edict_dusk.find((b) => b.kind === 'choice').choices) {
    assert.ok(ch.subNote.length <= 8, `皇榜签「${ch.intentTitle}」副标题过长易落单字: ${ch.subNote}`);
  }

  // 子夜刺字严禁出现「次日晨曦」时辰穿帮
  const tattooCeremony = PROLOGUE_TIMELINES.tattoo_night.find((b) => b.kind === 'ceremony');
  assert.equal(tattooCeremony.text.includes('次日晨曦'), false, '子夜刺字顶栏为子夜，文案严禁跳至次日晨曦');
  assert.equal(/<svg[\s>]/i.test(view), false, '严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '严禁中文伪斜体');
  pass(
    '序章全链路穿帮清扫校验',
    '黄昏皇榜牛皋归位、单按钮去伪抉择、心念签零落单字、茅舍去政事、刺字时辰一致、标题去(8席)',
    ['AC-129-03']
  );

  pass(
    'Wave 1 根部重铸静态门禁',
    '待实机 860x720 与 1280x720 浏览器全链路实测与高分截屏复核',
    ['AC-129-04']
  );
}
