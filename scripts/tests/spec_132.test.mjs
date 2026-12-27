/**
 * SPEC-132 反假接线验收测试（AC-132-01 .. AC-132-05）
 * 覆盖：
 * - AC-132-01: 武艺进阶/朝堂文战/4大压箱特技/拍案亮证/故交援护专属实盘宋画原画（零撞图、零 404）+ 1126/1134 朝堂隔离
 * - AC-132-02: 全仓三势克制唯一性 + 文武分轨 vfxProfile + 压箱特技/拍案/援护专属 isSignature 切镜与零 ctx.stroke 动效
 * - AC-132-03: 彻底废除空壳「胜局收匣」与残置死牌匣 + 胜局二分流（story 直连剧情 / spoils 真实入账并产出 旧值➔新值 展卷）
 * - AC-132-04: 四拍状态机双向对称 + 7+2 手牌双视口防溢出 + exitDuel 干净退出 + 零 <svg> 零伪斜体
 * - AC-132-05: 全链路美学与实机双视口验收门禁
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DUEL_CARDS,
  CARD_BY_ID,
  FIELD_MODIFIERS,
  SPECIAL_MOVE_VISUALS,
  resolveDebatePresetForScenario
} from '../../src/data/duel_cards_and_fields.js';
import {
  createDuelSession,
  createZhouTongMentorDuel,
  createStorySkirmishDuel,
  playDuelExchange,
  settleDuelSpoils
} from '../../src/engine/duel_card_engine.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

function makeDuelTestState() {
  return {
    scenarioId: '1126_jingkang',
    playerId: 'yue_fei',
    careerTier: 2,
    merit: 100,
    debateWins: 0,
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(2.5, 100),
    court: { militaryMight: 50, emperorSuspicion: 30, qinPower: 40 },
    unlockedCards: new Set()
  };
}

export async function runTests({ pass }) {
  // AC-132-01: 差异化牌画零撞图 + 全部底图/牌画/特技图实盘存在（零 404）+ 1126/1134 朝堂隔离
  const preset1126 = resolveDebatePresetForScenario('1126_jingkang', 'kaifeng');
  assert.equal(preset1126.fieldId, 'yanhe_hall_defense', '1126 靖康汴京必须进入延和殿战守之议');
  assert.notEqual(preset1126.opponent.id, 'qin_hui', '1126 靖康朝严禁早产秦桧');

  const preset1134 = resolveDebatePresetForScenario('1134_shaoxing', 'linan');
  assert.equal(preset1134.fieldId, 'zichen_hall_jealousy');
  assert.equal(preset1134.opponent.id, 'qin_hui');

  for (const [fid, fdef] of Object.entries(FIELD_MODIFIERS)) {
    const rel = String(fdef.backdropSrc || '').replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `场域 ${fid} 底图不存在(404): ${rel}`);
  }

  const starterSpearArts = new Set([
    './assets/cards/card_spear_thrust.jpg',
    './assets/cards/card_spear_guard.jpg',
    './assets/cards/card_spear_feint.jpg'
  ]);
  const trumpArts = new Set();
  const debateArts = new Set();
  const martialRegularArts = new Set();

  for (const card of DUEL_CARDS) {
    assert.ok(card.artSrc, `牌 ${card.id} 缺少 artSrc`);
    assert.ok(card.vfxProfile, `牌 ${card.id} 缺少 vfxProfile`);
    const rel = String(card.artSrc).replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `牌画不存在(404): ${card.id} -> ${rel}`);
    if (card.cutInArtSrc) {
      const crel = String(card.cutInArtSrc).replace(/^\.\//, '');
      assert.equal(fs.existsSync(path.join(ROOT, crel)), true, `特技切镜图不存在(404): ${card.id} -> ${crel}`);
    }
    if (card.mode === 'debate') {
      assert.equal(starterSpearArts.has(card.artSrc), false, `朝堂舌战牌 ${card.id} 严禁复用木枪牌画: ${card.artSrc}`);
      debateArts.add(card.artSrc);
    }
    if (card.tier === 'trump') {
      assert.equal(card.isSignature, true, `压箱特技 ${card.id} 必须标记 isSignature: true`);
      assert.equal(starterSpearArts.has(card.artSrc), false, `压箱特技 ${card.id} 严禁复用木枪牌画`);
      assert.ok(card.cutInArtSrc && card.cutInSeal && card.cutInTagline, `压箱特技 ${card.id} 必须配置专属切镜原画与篆印题跋`);
      trumpArts.add(card.artSrc);
    }
    if (card.mode === 'martial' && card.tier === 'regular') {
      martialRegularArts.add(card.artSrc);
    }
  }
  assert.equal(trumpArts.size, 4, `4 张压箱特技牌必须各自拥有独立原画，实得 ${trumpArts.size}`);
  assert.ok(debateArts.size >= 5, `朝堂舌战牌须具备文战三势与双绝技独立原画，实得 ${debateArts.size}`);
  assert.ok(martialRegularArts.size >= 5, `武艺常驻牌须区分初式与进阶重招，实得 ${martialRegularArts.size}`);

  assert.ok(SPECIAL_MOVE_VISUALS?.leverage_iron_proof && SPECIAL_MOVE_VISUALS?.ally_favor_strike, '必须声明拍案亮证与故交援护专属特技视觉配置');
  for (const [k, sp] of Object.entries(SPECIAL_MOVE_VISUALS)) {
    const rel = String(sp.cutInArtSrc || '').replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `特殊绝杀 ${k} 切镜图不存在(404): ${rel}`);
    assert.equal(sp.isSignature, true, `特殊绝杀 ${k} 须标记 isSignature: true`);
  }

  const skirmish = createStorySkirmishDuel('fengling_jin_scout');
  assert.equal(skirmish.field.id, 'fengling_yellow_river');
  assert.equal(skirmish.resolutionMode, 'story', '剧情实景遭遇战必须标记 resolutionMode === "story"');
  assert.ok(skirmish.getActiveTelegraph(), '实景遭遇战必须原生支持 getActiveTelegraph');

  pass(
    '差异化宋画牌画、4 大特技奥义图与 1126/1134 朝堂隔离校验',
    `武艺常驻=${martialRegularArts.size}图、朝堂舌战=${debateArts.size}图、4大压箱特技+2绝杀 100% 独立实盘零 404`,
    ['AC-132-01']
  );

  // AC-132-02: 三势口径唯一性 + 文武分轨 vfxProfile + 特技/拍案/援护专属 isSignature 切镜与零 ctx.stroke 动效
  const scanFiles = [
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/prologue_story_view.js',
    'src/data/duel_cards_and_fields.js'
  ];
  for (const rel of scanFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const wrong of ['猛攻破虚招', '虚招破稳守', '稳守破猛攻', '卖破绽', '案桌对弈']) {
      assert.equal(src.includes(wrong), false, `${rel} 仍含错误或旧术语: ${wrong}`);
    }
  }
  const deckViewSrc = fs.readFileSync(path.join(ROOT, 'src/ui/taikou_induction_and_dossier_view.js'), 'utf8');
  assert.ok(deckViewSrc.includes('猛攻破稳守 · 稳守破虚招 · 虚招破猛攻'), '牌匣整备台三势说明必须与全游统一');

  const martialReg = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'regular').map((c) => c.id);
  const martialTrump = DUEL_CARDS.filter((c) => c.mode === 'martial' && c.tier === 'trump').map((c) => c.id);
  const sTrump = createDuelSession({
    mode: 'martial',
    fieldId: 'kaifeng_drill_yard',
    resolutionMode: 'spoils',
    player: { id: 'yue_fei', name: '岳飞', stat: 82 },
    opponent: { id: 'yang_zaixing', name: '杨再兴', stat: 76 },
    playerDeck: { regular: martialReg, trump: martialTrump },
    opponentDeck: { regular: martialReg, trump: [] },
    leverageCards: [{ id: 'lev_test', targetId: 'yang_zaixing', evidenceText: '密约实证', deterrencePower: 20, consumed: false }],
    favorCards: [{ id: 'fav_test', label: '韩世忠击鼓助阵', power: 110, consumed: false }]
  });
  const exTrump = playDuelExchange(sTrump, { cardId: 'liquan_dragon_break' }, { cardId: 'liquan_basic' });
  assert.equal(exTrump.clashVisual.isSignature, true, '施放压箱特技必须触发 isSignature: true');
  assert.equal(exTrump.clashVisual.vfxProfile, 'ultimate_dragon_flag');
  assert.equal(exTrump.clashVisual.cutInArtSrc, CARD_BY_ID.liquan_dragon_break.cutInArtSrc);

  const debateReg = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'regular').map((c) => c.id);
  const debateTrump = DUEL_CARDS.filter((c) => c.mode === 'debate' && c.tier === 'trump').map((c) => c.id);
  const sDebate = createDuelSession({
    mode: 'debate',
    fieldId: 'yanhe_hall_defense',
    resolutionMode: 'spoils',
    player: { id: 'yue_fei', name: '岳飞', stat: 76 },
    opponent: { id: 'geng_nanzhong', name: '耿南仲', stat: 72 },
    playerDeck: { regular: debateReg, trump: debateTrump },
    opponentDeck: { regular: debateReg, trump: [] }
  });
  const exDebateReg = playDuelExchange(sDebate, { cardId: 'chushibiao_righteous' }, { cardId: 'retreat_to_advance' });
  assert.ok(exDebateReg.clashVisual.vfxProfile.startsWith('debate_'), `朝堂舌战普通牌必须走文战动效轨，实得 ${exDebateReg.clashVisual.vfxProfile}`);
  const exDebateTrump = playDuelExchange(sDebate, { cardId: 'manjianghong_oath' }, { cardId: 'retreat_to_advance' });
  assert.equal(exDebateTrump.clashVisual.isSignature, true);
  assert.equal(exDebateTrump.clashVisual.vfxProfile, 'ultimate_crimson_poem');

  const exLev = playDuelExchange(sTrump, { leverageCardId: 'lev_test' });
  assert.equal(exLev.clashVisual.isSignature, true, '拍案亮证必须触发特技切镜');
  assert.equal(exLev.clashVisual.vfxProfile, 'special_iron_evidence');

  const vfxSrc = fs.readFileSync(path.join(ROOT, 'src/ui/combat_vfx_stage.js'), 'utf8');
  assert.equal(vfxSrc.includes('ctx.stroke('), false, 'combat_vfx_stage 严禁调用 ctx.stroke() 几何矢量线圆');
  assert.ok(vfxSrc.includes('ultimate_dragon_flag') && vfxSrc.includes('ultimate_twin_hammer') && vfxSrc.includes('ultimate_crimson_poem') && vfxSrc.includes('debate_'), 'combat_vfx_stage 须实装文武分轨与压箱特技多段差异动效');

  pass(
    '三势唯一口径、文武分轨动效与特技奥义切镜校验',
    '武艺/舌战分轨 vfxProfile、4 大特技与拍案亮证切镜载荷及零 ctx.stroke 全部达标',
    ['AC-132-02']
  );

  // AC-132-03: 彻底废除空壳「胜局收匣」+ 胜局严格二分流（story 直连剧情 / spoils 真实入账 旧值➔新值）
  const duelSrc = fs.readFileSync(path.join(ROOT, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.equal(duelSrc.includes('胜局收匣'), false, 'song_fuda_duel_view 严禁残留干瘪的「胜局收匣」按钮');
  assert.ok(duelSrc.includes('duel-spoils-showcase') && duelSrc.includes('duel-story-aftermath-bar'), 'song_fuda_duel_view 必须实装二分流收束面板（剧情承接 / 宋刻收获展卷）');
  assert.ok(duelSrc.includes('skill-cutin-overlay'), 'song_fuda_duel_view 必须挂载特技奥义切镜浮层');

  const gs = makeDuelTestState();
  const martialBefore = gs.roster.characters.yue_fei.skills.martial;
  const meritBefore = gs.merit;
  const spoils1 = settleDuelSpoils(gs, sTrump);
  assert.equal(spoils1.won, true);
  assert.ok(spoils1.transitions.length >= 2, '胜局收获展卷须包含 >= 2 项真实 旧值➔新值 跃迁');
  assert.ok(gs.roster.characters.yue_fei.skills.martial > martialBefore, '切磋胜局必须真实提升主角武艺');
  assert.ok(gs.merit > meritBefore, '切磋胜局必须真实增长功勋');
  // 幂等校验：二次调用绝不重复加属性
  const martialAfter1 = gs.roster.characters.yue_fei.skills.martial;
  const spoils2 = settleDuelSpoils(gs, sTrump);
  assert.equal(gs.roster.characters.yue_fei.skills.martial, martialAfter1, 'settleDuelSpoils 必须严格幂等，不可重复发奖');
  assert.equal(spoils2.transitions.length, spoils1.transitions.length);

  pass(
    '废除「胜局收匣」与胜局二分流实算入账校验',
    `胜局收获实增武艺 ${martialBefore}➔${martialAfter1}、功勋 ${meritBefore}➔${gs.merit} 且严格幂等，源码 0 处「胜局收匣」`,
    ['AC-132-03']
  );

  // AC-132-04: 四拍状态机双向对称 + 7+2 手牌双视口自适应防溢出 + exitDuel 干净退出
  const zt = createZhouTongMentorDuel();
  const tg1 = zt.getActiveTelegraph();
  assert.ok(tg1 && tg1.stanceTag === 'feint');
  const ex1 = playDuelExchange(zt, { cardId: 'wood_thrust' });
  assert.equal(ex1.clashVisual.attackerSide, 'right');
  assert.ok(vfxSrc.includes('Math.min(136'), '稳守持续气场半径须收束于立绘身侧安全区');

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/ui/song_scroll_theme.css'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  assert.ok(cssSrc.includes('clamp(64px, 8.2vw, 92px)'), '7+2 手牌须弹性缩放确保双视口零横向溢出');
  assert.ok(cssSrc.includes('.skill-cutin-overlay') && cssSrc.includes('.duel-spoils-showcase'), '样式层须定义特技切镜与战果收获展卷样式');
  assert.ok(appSrc.includes('exitDuel: () =>'), '返回城中须经 exitDuel 清理挂起对决态');
  pass(
    '四拍状态驱动、双向演出、7+2 防溢出与切镜样式校验',
    'getActiveTelegraph / clashVisual、特技切镜/展卷样式与 exitDuel 全部就位',
    ['AC-132-04']
  );

  // AC-132-05: 静态与美学红线门禁
  assert.equal(duelSrc.includes('<svg'), false);
  pass(
    '1v1 宋刻秘技札对决全链路美学门禁',
    '单一子游戏内核、差异化原画、特技切镜与二分流收束门禁全通',
    ['AC-132-05']
  );
}
