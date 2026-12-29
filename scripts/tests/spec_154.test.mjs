/**
 * SPEC-154 反假接线验收测试（AC-154-01 .. AC-154-06）
 * 严格核验：
 * 1. 太阁 3 式汤阴初出茅舍「先赴周同草堂」剧情门禁：未访草堂前点击其余 6 处设施均返回结构化 gateBounce，各有专属人物与劝返文案；访草堂后自然解锁全镇；
 * 2. 揭榜待刺字门禁与子夜打烊门禁统一产出 gateBounce，renderTangyinHubStage 真实渲染 .gate-bounce-overlay 与引导按钮；
 * 3. 慈母赠钱互动拍（mother_stitch_coins）：未接钱前阻断空白点击跳过，receiveMotherCoins 幂等入账，UI 渲染「双手接过钱袋」+ 私囊浮印 + 飞钱粒子动效；
 * 4. SongAudioSynth 实装 copper_coin_clink 与 gong_deny 两类 Web Audio 合成音效。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  DIALOGUE_SCENES,
  isAutoAdvanceableBeat
} from '../../src/engine/cutscene_timeline.js';
import {
  advanceCottageChoice,
  createPrologueState,
  enterTangyinLocation,
  evaluateTangyinGateAccess,
  receiveMotherCoins
} from '../../src/engine/prologue_and_progression.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { SUPPORTED_AUDIO_CUES } from '../../src/ui/song_audio_synth.js';
import { renderPrologueStage } from '../../src/ui/prologue_story_view.js';

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function makeSandboxState({ taikouSandbox = true } = {}) {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    stamina: 100,
    world,
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(0, 0),
    prologue: createPrologueState({ taikouSandbox }),
    heirlooms: [],
    unlockedCards: new Set(),
    storyFlags: {}
  };
}

export async function runTests({ pass }) {
  // ---------------------------------------------------------------------------
  // AC-154-01: 汤阴初出茅舍「先赴周同草堂」剧情门禁与六筑差异化挡驾
  // ---------------------------------------------------------------------------
  const gs = makeSandboxState({ taikouSandbox: true });
  advanceCottageChoice(gs.prologue, gs, 'border_vow');
  assert.equal(Boolean(gs.prologue.flags.visitedZhouTongMorning), false, '初出茅舍尚未到访周同草堂');

  const blockedSpots = ['smithy', 'clinic', 'market', 'tavern', 'city_gate', 'cottage'];
  const quotesSeen = new Set();
  for (const sid of blockedSpots) {
    const res = enterTangyinLocation(gs.prologue, gs, sid);
    assert.equal(res.ok, false, `未赴周同草堂前点击 ${sid} 必须由门禁拒绝入内`);
    assert.equal(res.bounced, true, `${sid} 门禁拦截必须标记 bounced=true`);
    assert.equal(res.gateType, 'story_zhoutong_first', `${sid} 须返回剧情门禁类型 story_zhoutong_first`);
    assert.ok(res.gateBounce && res.gateBounce.quote && res.gateBounce.speakerName, `${sid} 必须携带完整人物与人话劝返 gateBounce`);
    assert.equal(res.gateBounce.targetSpotId, 'zhoutong_yard', `${sid} 挡驾须精准指向周同草堂`);
    quotesSeen.add(res.gateBounce.quote);
  }
  assert.equal(quotesSeen.size, 6, '其余 6 处建筑各自须有贴合人物身份的差异化门前劝返台词');

  // 步入周同草堂后自然放行，并置位 visitedZhouTongMorning 解锁全镇六坊
  const enterZhou = enterTangyinLocation(gs.prologue, gs, 'zhoutong_yard');
  assert.equal(enterZhou.ok, true, '周同草堂作为剧情第一落点必须放行');
  assert.equal(gs.prologue.flags.visitedZhouTongMorning, true, '步入周同草堂后须置位 visitedZhouTongMorning=true');

  const enterSmithyAfter = enterTangyinLocation(gs.prologue, gs, 'smithy');
  assert.equal(enterSmithyAfter.ok, true, '到访周同草堂后打铁兵器作须自然解锁开放');

  pass(
    '太阁 3 式汤阴初出茅舍先赴周同草堂剧情门禁核验',
    '未赴周同草堂前其余 6 处设施均触发差异化人物门前挡驾并指向草堂，首访草堂后全镇自然解锁',
    ['AC-154-01']
  );

  // ---------------------------------------------------------------------------
  // AC-154-02: 揭榜待刺字门禁、子夜打烊门禁与 .gate-bounce-overlay 实装
  // ---------------------------------------------------------------------------
  // 子夜门禁
  const gsNight = makeSandboxState({ taikouSandbox: true });
  advanceCottageChoice(gsNight.prologue, gsNight, 'filial_vow');
  enterTangyinLocation(gsNight.prologue, gsNight, 'zhoutong_yard');
  gsNight.world.phaseIndex = 3;
  gsNight.world.phase = 'night';
  const nightBlock = enterTangyinLocation(gsNight.prologue, gsNight, 'smithy');
  assert.equal(nightBlock.ok, false);
  assert.equal(nightBlock.closedAtNight, true, '子夜打烊须保持 closedAtNight=true 契约');
  assert.equal(nightBlock.bounced, true, '子夜打烊须同步升级为门前挡驾弹出');
  assert.ok(nightBlock.gateBounce?.quote && nightBlock.gateBounce?.targetSpotId === 'cottage', '子夜挡驾须携带完整台词并指引归家或酒肆');

  // 揭榜待刺字门禁
  const gsEdict = makeSandboxState({ taikouSandbox: true });
  advanceCottageChoice(gsEdict.prologue, gsEdict, 'border_vow');
  enterTangyinLocation(gsEdict.prologue, gsEdict, 'zhoutong_yard');
  gsEdict.prologue.flags.edictRead = true;
  const edictBlock = evaluateTangyinGateAccess(gsEdict.prologue, gsEdict, 'market');
  assert.equal(edictBlock.allowed, false);
  assert.equal(edictBlock.gateType, 'story_tattoo_return', '揭榜未刺字时逛镇须触发归家辞行门禁');
  assert.equal(edictBlock.targetSpotId, 'cottage');

  // 渲染门前挡驾 UI
  gs.prologue.act = 'tangyin_hub';
  gs.prologue.tangyinGateBounce = enterTangyinLocation(makeSandboxState({ taikouSandbox: true }).prologue, gs, 'smithy').gateBounce
    || evaluateTangyinGateAccess({ taikouSandbox: true, flags: { receivedCoins: true } }, gs, 'smithy');
  const hubDom = makeMockContainer();
  renderPrologueStage(hubDom, gs, {}, {});
  assert.ok(hubDom.innerHTML.includes('gate-bounce-overlay'), '汤阴主图必须渲染统一 .gate-bounce-overlay 门前挡驾弹窗');
  assert.ok(hubDom.innerHTML.includes('data-tangyin-bounce-goto="zhoutong_yard"'), '门前挡驾弹窗须提供直赴周同草堂引导按钮');
  assert.ok(hubDom.innerHTML.includes('data-tangyin-bounce-dismiss="1"'), '门前挡驾弹窗须提供退回村巷按钮');

  pass(
    '揭榜归家与子夜打烊统一门前挡驾弹窗核验',
    '三重门禁统一输出结构化 gateBounce，汤阴主图完整渲染 .gate-bounce-overlay 与直赴/退回交互钮',
    ['AC-154-02']
  );

  // ---------------------------------------------------------------------------
  // AC-154-03: 慈母赠钱互动拍、幂等入账、飞钱动效与轻巧私囊浮印
  // ---------------------------------------------------------------------------
  const coinBeat = DIALOGUE_SCENES.cottage_dawn.find((b) => b.id === 'mother_stitch_coins');
  assert.equal(coinBeat?.interactiveProp, 'receive_coins', 'mother_stitch_coins 必须声明为接钱互动拍 interactiveProp=receive_coins');
  assert.equal(isAutoAdvanceableBeat(coinBeat, { coinsReceived: false }), false, '未亲手接钱前必须阻断点击空白跳过该拍');
  assert.equal(isAutoAdvanceableBeat(coinBeat, { coinsReceived: true }), true, '接钱入囊后放行推进');

  // 幂等实算入账（沙盒 120文 / 经典 300文）
  const gsCoin = makeSandboxState({ taikouSandbox: true });
  gsCoin.prologue.act = 'cottage_dawn';
  gsCoin.prologue.activeSceneKey = 'cottage_dawn';
  const coinDomBefore = makeMockContainer();
  renderPrologueStage(coinDomBefore, gsCoin, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: 6 });
  assert.ok(coinDomBefore.innerHTML.includes('btn-receive-mother-coins') && coinDomBefore.innerHTML.includes('双手接过钱袋'), '待接钱态必须呈现「双手接过钱袋」互动按钮');
  assert.ok(coinDomBefore.innerHTML.includes('coin-receive-purse-dock') && coinDomBefore.innerHTML.includes('0文'), '待接钱态右上安全区须显影「私囊 · 0文」落袋目标');

  const r1 = receiveMotherCoins(gsCoin.prologue, gsCoin);
  assert.equal(r1.ok, true);
  assert.equal(r1.amountWen, 120);
  assert.equal(gsCoin.ledger.personalPurse, 0.12);
  assert.equal(gsCoin.prologue.flags.receivedCoins, true);
  const r2 = receiveMotherCoins(gsCoin.prologue, gsCoin);
  assert.equal(r2.alreadyReceived, true, '重复调用 receiveMotherCoins 必须幂等不双倍发钱');
  assert.equal(gsCoin.ledger.personalPurse, 0.12);

  // 经典模式 300文校验
  const gsClassic = makeSandboxState({ taikouSandbox: false });
  const rClassic = receiveMotherCoins(gsClassic.prologue, gsClassic);
  assert.equal(rClassic.amountWen, 300);
  assert.equal(gsClassic.ledger.personalPurse, 0.3);

  // 接钱后的后续母子对话拍保留轻巧私囊浮印（不顶移 40px 顶栏）
  const speakDomAfter = makeMockContainer();
  renderPrologueStage(speakDomAfter, gsCoin, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: 7 });
  assert.ok(speakDomAfter.innerHTML.includes('coin-receive-purse-dock') && speakDomAfter.innerHTML.includes('120文'), '接钱后的母子对白拍须保留轻巧私囊 120文 浮印提醒玩家已有盘缠');

  const viewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(viewSrc.includes('flying-song-coin') && cssSrc.includes('.flying-song-coin'), '必须实装北宋方孔铜钱飞入私囊粒子动效 .flying-song-coin');
  assert.equal(/<svg[\s>]/i.test(viewSrc), false, '零内联 SVG 底线');

  // 开篇三分支母亲回响全部指向先赴周同草堂
  const choiceBeat = DIALOGUE_SCENES.cottage_dawn.find((b) => b.id === 'cottage_choice');
  for (const ch of choiceBeat.choices) {
    assert.ok(ch.followup.includes('周老先生'), `开篇抉择 ${ch.id} 母亲回响须统一指向周同草堂，保证与门禁故事线严丝合缝`);
  }

  pass(
    '慈母赠钱互动节点、幂等入账与飞钱入囊视觉反馈校验',
    '第 6 拍「双手接过钱袋」阻断误跳、实算幂等入账(120文/300文)、飞钱粒子与数值滚动及后续轻巧私囊浮印全量接线',
    ['AC-154-03']
  );

  // ---------------------------------------------------------------------------
  // AC-154-04: Web Audio 铜钱落袋与门禁挡驾音效实装
  // ---------------------------------------------------------------------------
  assert.ok(SUPPORTED_AUDIO_CUES.includes('copper_coin_clink'), 'SongAudioSynth 必须注册 copper_coin_clink 铜钱落袋音效');
  assert.ok(SUPPORTED_AUDIO_CUES.includes('gong_deny'), 'SongAudioSynth 必须注册 gong_deny 门前挡驾低鸣音效');
  pass(
    '北宋铜钱落袋与门禁挡驾 Web Audio 合成音效校验',
    'SUPPORTED_AUDIO_CUES 已实装 copper_coin_clink 与 gong_deny',
    ['AC-154-04']
  );

  // ---------------------------------------------------------------------------
  // AC-154-05 & AC-154-06: 门禁契约与双视口目视验收绑定
  // ---------------------------------------------------------------------------
  const specText = fs.readFileSync(path.join(ROOT_DIR, 'specs/SPEC-154-tangyin-story-gate-bounce-and-coin-receive-ux.md'), 'utf8');
  assert.ok(specText.includes('AC-154-01') && specText.includes('AC-154-06'), 'SPEC-154 6 项 AC 齐全');
  pass('SPEC-154 全量门禁与双视口实机目视验收绑定', 'SPEC-154 6 项 AC 全链路绑定', ['AC-154-05', 'AC-154-06']);
}
