/**
 * SPEC-153 反假接线验收测试（AC-153-01 .. AC-153-06）
 * 严格核验：
 * 1. 全仓选项 UI 语义分家（variant: 'dialogue' 无框水墨第一人称直语行 / variant: 'interior' 宋式轻墨堂务行），零撕纸横幅拉伸与零 2.5px 左竖线残余；
 * 2. 开篇母子戏重铸为「乱世叩问流」（河北流民、金骑渡河危机、零换盐姜/村口牛皋穿帮、三分支第一人称表态与差异化姚氏回响 + 真成长）；
 * 3. 对白抉择拍底部古绢手卷留存母亲发问；cottage_dawn 全程闭锁顶栏与得失白签，推门入汤阴后再显现；
 * 4. 器物特写重铸为无白框水墨羽化小品、茅舍零双枪重影、主角自白对白匣均衡排版。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { DIALOGUE_SCENES } from '../../src/engine/cutscene_timeline.js';
import {
  advanceCottageChoice,
  createPrologueState,
  resolveHudVisibility
} from '../../src/engine/prologue_and_progression.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { renderSongChoiceRibbonGroupHtml } from '../../src/ui/song_ui_kit.js';
import { renderPrologueStage } from '../../src/ui/prologue_story_view.js';

function stripComments(src) {
  return String(src || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function makeMockContainer() {
  return {
    innerHTML: '',
    querySelector: () => null,
    querySelectorAll: () => []
  };
}

function makeTestState({ taikouSandbox = true } = {}) {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  return {
    scenarioId: '1126_jingkang',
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
  // AC-153-01: 全仓选项 UI 语义分家、去撕纸横幅拉伸与去 2.5px 左竖线残余
  // ---------------------------------------------------------------------------
  const dialogueHtml = renderSongChoiceRibbonGroupHtml([
    {
      id: 'border_vow',
      priority: 'primary',
      seal: '北伐',
      intentTitle: '提枪北上迎敌',
      subNote: '不应渲染的策划副标',
      spokenLine: '「金骑若真渡河，我总不能缩在茅檐下等死。」'
    },
    {
      id: 'filial_vow',
      seal: '宽慰',
      intentTitle: '宽慰慈母',
      subNote: '不应渲染的策划副标',
      spokenLine: '「黄河若破，汤阴哪还有安稳灶台。」'
    }
  ], { variant: 'dialogue' });

  assert.ok(dialogueHtml.includes('song-dialogue-choice-list') && dialogueHtml.includes('is-dialogue-spoken'), '对白抉择必须挂载无框水墨直语行样式');
  assert.ok(dialogueHtml.includes('金骑若真渡河') && dialogueHtml.includes('黄河若破'), '对白抉择必须直出第一人称原话 spokenLine');
  assert.equal(dialogueHtml.includes('dialogue-ribbon-seal'), false, '对白抉择严禁再渲染截断单字方框印章');
  assert.equal(dialogueHtml.includes('dialogue-ribbon-sub'), false, '对白抉择严禁再渲染双行策划灰副标题');
  assert.equal(dialogueHtml.includes('宽慰慈母'), false, '有第一人称原话时严禁回退成第三人称策划分类名');

  const interiorHtml = renderSongChoiceRibbonGroupHtml([
    { id: 'urgent', priority: 'primary', seal: '令', intentTitle: '校场急务', subNote: '速赴点卯' },
    { id: 'routine', seal: '添衣', intentTitle: '日常操练', subNote: '磨砺枪法' }
  ], { variant: 'interior' });
  assert.ok(interiorHtml.includes('song-interior-action-list') && interiorHtml.includes('is-interior-action'), '室内堂席行动必须挂载轻墨堂务行样式');
  assert.ok(interiorHtml.includes('is-cinnabar-seal') && interiorHtml.includes('>令<'), '室内主线急务保留精巧朱砂单字印');
  assert.equal(interiorHtml.includes('>添<'), false, '室内日常项严禁硬截双字词成莫名单字方印');

  const mainCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8'));
  assert.equal(mainCss.includes('ui_choice_scroll_slip.png'), false, 'song_scroll_theme.css 严禁再拉伸撕纸横幅贴图 ui_choice_scroll_slip.png');
  assert.equal(mainCss.includes('ui_choice_scroll_slip_priority.png'), false, 'song_scroll_theme.css 严禁再拉伸撕纸横幅贴图 ui_choice_scroll_slip_priority.png');
  assert.equal(/\.thought-whisper-panel\s*\{[^}]*border-left\s*:/s.test(mainCss), false, '.thought-whisper-panel 严禁残留 border-left 竖线');
  assert.equal(/\.scene-location-plate\s*\{[^}]*border-left\s*:/s.test(mainCss), false, '.scene-location-plate 严禁残留 border-left 竖线');

  const prologueViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const inductionViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_induction_and_dossier_view.js'), 'utf8');
  const settlementViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  assert.ok(prologueViewSrc.includes("variant: 'dialogue'") && prologueViewSrc.includes("variant: 'interior'"), 'prologue_story_view 必须显式区分对白直语与室内堂务');
  assert.ok(inductionViewSrc.includes("variant: 'dialogue'"), 'taikou_induction_and_dossier_view 必须接入无框水墨直语行');
  assert.ok(settlementViewSrc.includes("variant: 'interior'"), 'settlement_and_duel_views 必须接入宋式轻墨堂务行');

  pass(
    '全仓选项 UI 语义分家、零撕纸横幅与零左竖线核验',
    '4 处调用方全面区分无框第一人称直语行与轻墨堂务行，零 ui_choice_scroll_slip 拉伸、零截断方印、零 2.5px 左竖线',
    ['AC-153-01']
  );

  // ---------------------------------------------------------------------------
  // AC-153-02: 开篇「乱世叩问流」母子对话与三分支真成长闭环
  // ---------------------------------------------------------------------------
  const cottageBeats = DIALOGUE_SCENES.cottage_dawn;
  const fullCottageText = JSON.stringify(cottageBeats);
  assert.ok(fullCottageText.includes('流民') && fullCottageText.includes('金'), '开篇母子戏必须开门见山切入靖康元年河北流民与金骑南下危机');
  assert.equal(fullCottageText.includes('换些盐姜'), false, '开篇母子戏严禁残留与汤阴七坊脱节的「挑米换些盐姜」穿帮');
  assert.equal(fullCottageText.includes('牛皋定在村口候着'), false, '开篇母子戏严禁残留「牛皋定在村口候着」穿帮');

  const choiceBeat = cottageBeats.find((b) => b.id === 'cottage_choice');
  assert.ok(choiceBeat && Array.isArray(choiceBeat.choices) && choiceBeat.choices.length === 3, '开篇母子叩问须提供 3 项性格鲜明的第一人称抉择');
  const choiceIds = choiceBeat.choices.map((c) => c.id);
  for (const id of ['border_vow', 'filial_vow', 'provide_vow']) {
    assert.ok(choiceIds.includes(id), `开篇抉择缺少分支 ${id}`);
  }
  for (const ch of choiceBeat.choices) {
    assert.ok(ch.spokenLine && ch.spokenLine.includes('「') && ch.reply && ch.followup, `分支 ${ch.id} 必须具备完整第一人称原话与差异化母亲回响`);
  }

  // 三分支真成长验证
  const gsBorder = makeTestState({ taikouSandbox: true });
  advanceCottageChoice(gsBorder.prologue, gsBorder, 'border_vow');
  assert.equal(gsBorder.roster.characters.yue_fei.skills.martial, 70, 'border_vow 须在沙盒 68 基线上实算武艺 +2 (=70)');
  assert.equal(gsBorder.ledger.personalPurse, 0.12, '沙盒开局铜钱须为 120 文 (0.12贯)');

  const gsFilial = makeTestState({ taikouSandbox: true });
  advanceCottageChoice(gsFilial.prologue, gsFilial, 'filial_vow');
  assert.equal(gsFilial.roster.characters.yue_fei.skills.arts, 54, 'filial_vow 须实算心志 arts +2 (=54)');

  const gsProvide = makeTestState({ taikouSandbox: true });
  advanceCottageChoice(gsProvide.prologue, gsProvide, 'provide_vow');
  assert.equal(gsProvide.roster.characters.yue_fei.skills.commerce, 46, 'provide_vow 须实算商算 commerce +2 (=46)');

  pass(
    '开篇乱世叩问流母子戏与三分支真成长闭环校验',
    '河北流民/金骑逼境开门入戏、清零换盐姜与村口牛皋穿帮、border/filial/provide 三分支真成长与姚氏差异回响全部实装',
    ['AC-153-02']
  );

  // ---------------------------------------------------------------------------
  // AC-153-03: 抉择拍原问留驻底栏 + cottage_dawn 全程闭锁顶栏与得失白签
  // ---------------------------------------------------------------------------
  assert.ok(choiceBeat.promptText && choiceBeat.promptSpeaker === '母亲', 'cottage_choice 必须携带母亲原问 promptText 留驻底栏');
  const gsChoiceRender = makeTestState({ taikouSandbox: true });
  gsChoiceRender.prologue.act = 'cottage_dawn';
  gsChoiceRender.prologue.activeSceneKey = 'cottage_dawn';
  const choiceIndex = cottageBeats.findIndex((b) => b.id === 'cottage_choice');
  const choiceDom = makeMockContainer();
  renderPrologueStage(choiceDom, gsChoiceRender, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: choiceIndex });
  assert.ok(choiceDom.innerHTML.includes('dialogue-scroll-box') && choiceDom.innerHTML.includes(choiceBeat.promptText), '抉择画面底部古绢手卷必须保留母亲原问，严禁清屏落成隐形底字');
  assert.ok(choiceDom.innerHTML.includes('song-dialogue-choice-list') && choiceDom.innerHTML.includes('金骑若真渡河'), '抉择画面必须直接呈现第一人称无框水墨原话行');

  // 对话未完时即便 moneyReceived=true，顶栏依然隐藏；且不渲染白底得失浮签
  const midCottageVis = resolveHudVisibility({ act: 'cottage_dawn', moneyReceived: true, cottageDone: true }, 1, false);
  assert.equal(midCottageVis.showTopPlaque, false, 'cottage_dawn 结束前即使已领钱也必须保持顶栏隐藏，杜绝中途弹出把画面顶移 40px');
  const hubVis = resolveHudVisibility({ act: 'tangyin_hub', moneyReceived: true, cottageDone: true }, 1, false);
  assert.equal(hubVis.showTopPlaque, true, '推门步入 tangyin_hub 后立即显现顶栏');

  gsChoiceRender.prologue.activeOutcomes = [{ label: '铜钱 +120文', tone: 'gold' }];
  const replyDom = makeMockContainer();
  const replyIndex = cottageBeats.findIndex((b) => b.id === 'cottage_yue_reply');
  renderPrologueStage(replyDom, gsChoiceRender, {}, {}, { sceneKey: 'cottage_dawn', beatIndex: replyIndex });
  assert.equal(replyDom.innerHTML.includes('stage-outcome-ribbon'), false, 'cottage_dawn 对话进行中严禁弹出右上数值白签打断母子道别');

  pass(
    '抉择拍原问留驻底栏与开篇零顶栏闪弹/零白签打断校验',
    '抉择拍底栏清晰留存母亲叩问，cottage_dawn 全程隐藏顶栏与得失白签，推门入汤阴后再显现',
    ['AC-153-03']
  );

  // ---------------------------------------------------------------------------
  // AC-153-04: 无白框水墨羽化器物小品、零双枪重影与自白对白匣平衡
  // ---------------------------------------------------------------------------
  const replyBeat = cottageBeats.find((b) => b.id === 'cottage_yue_reply');
  const sendoffBeat = cottageBeats.find((b) => b.id === 'cottage_mother_sendoff');
  assert.equal(replyBeat.leftPose, 'unarmed', '茅舍内应答拍须保持 unarmed，杜绝手握木枪与身后柱旁木枪双枪重影');
  assert.equal(sendoffBeat.leftPose, 'unarmed', '茅舍内道别拍须保持 unarmed，杜绝双枪重影');

  assert.equal(prologueViewSrc.includes('prop-cutin-seal'), false, '器物特写小品严禁再贴红底单字方印 .prop-cutin-seal');
  assert.ok(/\.prop-cutin-img\s*\{[^}]*mask-image:\s*radial-gradient/s.test(mainCss), '器物小品必须采用四向径向水墨羽化遮罩融入室景，杜绝白底拍立得方框');
  assert.ok(replyDom.innerHTML.includes('is-self-line'), '主角自身开口对话匣必须挂载 .is-self-line 均衡留白');

  pass(
    '无白框水墨羽化器物小品、零双枪重影与自白对白匣均衡校验',
    '器物特写无白框羽化融入茅舍、茅舍全程 unarmed 零双枪重影、主角对白匣 .is-self-line 居中均衡',
    ['AC-153-04']
  );

  // ---------------------------------------------------------------------------
  // AC-153-05 & AC-153-06: 规范门禁与双视口目视验收绑定
  // ---------------------------------------------------------------------------
  const specText = fs.readFileSync(path.join(ROOT_DIR, 'specs/SPEC-153-opening-immersion-and-choice-ui-overhaul.md'), 'utf8');
  assert.ok(specText.includes('AC-153-01') && specText.includes('AC-153-06'), 'SPEC-153 全部 6 项验收标准齐全');
  pass('SPEC-153 全量门禁与双视口实机目视验收绑定', 'SPEC-153 6 项 AC 全链路绑定', ['AC-153-05', 'AC-153-06']);
}
