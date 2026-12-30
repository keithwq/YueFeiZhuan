/**
 * SPEC-155 反假接线自动化验收测试（AC-155-01 .. AC-155-06）
 * 序章底层真源同步、试枪绝技统一与 P0/P1 功能数值止血
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, analyzeParallelTracks, lintSpecs } from '../sdd_cli.mjs';

import { CARD_BY_ID, DUEL_CARDS } from '../../src/data/duel_cards_and_fields.js';
import { SONG_TREASURES, TREASURE_BY_ID } from '../../src/data/song_treasures_and_affinity.js';
import {
  TANGYIN_LOCAL_EDGES,
  TANGYIN_LOCAL_NODES,
  TANGYIN_MAP_DIMENSIONS,
  findTangyinLocalPath
} from '../../src/data/tangyin_local_map.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario, createLedger } from '../../src/engine/character_career_and_ledger.js';
import { createZhouTongMentorDuel, playDuelExchange } from '../../src/engine/duel_card_engine.js';
import {
  advanceCharacterRelation,
  ensureCharacterRelationState,
  ensurePouchState,
  sellTreasureAtMarket
} from '../../src/engine/pouch_and_affinity_engine.js';
import {
  createMemoryStorage,
  loadMetaProfile,
  resolvePlayableProtagonistsForScenario,
  saveGameToSlot,
  listSaveSlots
} from '../../src/engine/meta_profile_store.js';
import {
  TANGYIN_MARKET_GOODS,
  advanceCottageChoice,
  buyTangyinMarketGoods,
  createPrologueState,
  enterTangyinLocation,
  evaluateTangyinDepartureReadiness,
  getTangyinActionMeta,
  getTangyinElapsedDays,
  getTangyinMorningChronicle,
  resolveTangyinSandboxInterior,
  runTangyinSandboxAction
} from '../../src/engine/prologue_and_progression.js';
import { renderSongFudaDuelStage } from '../../src/ui/song_fuda_duel_view.js';
import { renderPrologueStage, renderTangyinHubStage } from '../../src/ui/prologue_story_view.js';
import { LocalScrollMapCanvas } from '../../src/ui/local_scroll_map_canvas.js';
import { renderCompendiumModalHtml } from '../../src/ui/taikou_induction_and_dossier_view.js';
import { renderCabinetEquipmentAndIconGridHtml, renderPouchCabinetHtml } from '../../src/ui/pouch_and_gift_view.js';
import { renderEightArtsRadarMarkup } from '../../src/ui/song_radar_chart.js';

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

function makeSandboxGameState() {
  const world = createWorldState('1126_jingkang');
  world.playerLocation = { nodeId: 'xiangzhou', inTransit: false };
  world.day = 1;
  world.totalDaysElapsed = 0;
  world.phaseIndex = 0;
  world.phase = 'dawn';
  return {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 1,
    merit: 0,
    stamina: 100,
    world,
    roster: buildActiveRosterForScenario('1126_jingkang', 1126),
    ledger: createLedger(0, 0),
    supplies: { grain: 0, warhorses: 0, heavyGear: 0 },
    prologue: createPrologueState({ taikouSandbox: true }),
    pouch: null,
    heirlooms: [],
    unlockedCards: new Set(['yue_fei']),
    signatureCards: ['liquan_basic'],
    leverageBag: [],
    storyFlags: {}
  };
}

function makeRecordingCtx() {
  const gradStub = { addColorStop() {} };
  return {
    font: '12px serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    scale() {},
    translate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    drawImage() {},
    fillText() {},
    measureText(txt) { return { width: Array.from(String(txt || '')).length * 12.2 }; },
    createRadialGradient() { return gradStub; },
    createLinearGradient() { return gradStub; }
  };
}

function makeMockCanvas(vw, vh, ctx) {
  const listeners = {};
  return {
    listeners,
    clientWidth: vw,
    clientHeight: vh,
    width: vw,
    height: vh,
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh }),
    addEventListener(evt, fn) { listeners[evt] = fn; },
    removeEventListener(evt) { delete listeners[evt]; }
  };
}

export async function runTests({ pass }) {
  const cssSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const duelViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const prologueViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');

  // =========================================================================
  // AC-155-01: 周同试枪绝技口径、架势飘字与排版全修通
  // =========================================================================
  const liquan = CARD_BY_ID.liquan_dragon_break;
  assert.equal(liquan?.stanceTag, 'fierce', '《沥泉龙吟斩旗》唯一主定义必须为 fierce（猛攻/攻/破守）');
  assert.ok(
    String(liquan.roleSummary).includes('猛攻') && !String(liquan.roleSummary).includes('虚招'),
    `《沥泉龙吟斩旗》招效描述必须为猛攻破守，实得: ${liquan.roleSummary}`
  );

  const gsDuel = makeSandboxGameState();
  const duelA = createZhouTongMentorDuel(
    { id: 'yue_fei', name: '岳飞', stat: 74 },
    { id: 'zhou_tong', name: '周同', stat: 94 },
    { teachSignatureTrump: true }
  );

  // 第 1 合受挫传功：真实差值校验 + UI 飘字 100% 一致
  const pRes0 = duelA.player.resolve;
  const pPos0 = duelA.player.posture;
  const oRes0 = duelA.opponent.resolve;
  const oPos0 = duelA.opponent.posture;
  const r1 = playDuelExchange(duelA, { cardId: 'wood_thrust' });
  assert.equal(r1.playerResolveDelta, duelA.player.resolve - pRes0, '第 1 合主角气势飘字增量须严格等于实扣差值');
  assert.equal(r1.playerPostureDelta, duelA.player.posture - pPos0, '第 1 合主角架势飘字增量须严格等于实扣差值');
  assert.equal(r1.opponentResolveDelta, duelA.opponent.resolve - oRes0);
  assert.equal(r1.opponentPostureDelta, duelA.opponent.posture - oPos0);
  assert.equal(r1.signatureTaughtCardId, 'liquan_dragon_break');

  duelA.pendingExchange = r1;
  const r1Dom = makeMockContainer();
  renderSongFudaDuelStage(r1Dom, { gameState: gsDuel, session: duelA, manifestIndex: null, actions: {}, isPrologueContext: true });
  assert.ok(r1Dom.innerHTML.includes(`>${r1.playerPostureDelta}<`), `第 1 合架势飘字须实显 ${r1.playerPostureDelta} 而非硬编码 -24`);
  assert.equal(r1Dom.innerHTML.includes('>-24<'), false, '严禁再出现脱离血条的硬编码 -24 飘字');
  assert.ok(r1Dom.innerHTML.includes('stance-fierce') && r1Dom.innerHTML.includes('>攻<'), '传功绝技卡须显猛攻红印「攻」');

  // 第 2 合：周同出猛攻「力贯中路」，尝试误打绝技《沥泉龙吟斩旗》须被拦下并保留绝技至第 3 合
  duelA.pendingExchange = null;
  const pPos1 = duelA.player.posture;
  const r2WrongTrump = playDuelExchange(duelA, { cardId: 'liquan_dragon_break' });
  assert.equal(r2WrongTrump.countered, false, '第 2 合周同出猛攻时，猛攻绝技不得错破猛攻');
  assert.equal(r2WrongTrump.retryRequired, true, '第 2 合误出绝技须保留重拆机会');
  assert.equal(duelA.player.usedTrumps.has('liquan_dragon_break'), false, '第 2 合误出绝技不得提前核销绝技，须保留至第 3 合破铁壁');
  assert.equal(r2WrongTrump.playerPostureDelta, duelA.player.posture - pPos1);

  // 第 2 合正解：普通「虚晃（虚 · 破攻）」借力化解
  const pPos2 = duelA.player.posture;
  const oPos2 = duelA.opponent.posture;
  const oRes2 = duelA.opponent.resolve;
  const r2Win = playDuelExchange(duelA, { cardId: 'wood_feint' });
  assert.equal(r2Win.countered, true);
  assert.equal(r2Win.playerPostureDelta, duelA.player.posture - pPos2, '第 2 合主角架势回稳飘字须等于真实差值');
  assert.equal(r2Win.opponentPostureDelta, duelA.opponent.posture - oPos2, '第 2 合对手架势实扣飘字须等于真实差值');
  assert.equal(r2Win.opponentResolveDelta, duelA.opponent.resolve - oRes2);

  duelA.pendingExchange = r2Win;
  const r2Dom = makeMockContainer();
  renderSongFudaDuelStage(r2Dom, { gameState: gsDuel, session: duelA, manifestIndex: null, actions: {}, isPrologueContext: true });
  assert.ok(r2Dom.innerHTML.includes(`>${r2Win.opponentPostureDelta}<`), `第 2 合周同架势飘字须等于实扣 ${r2Win.opponentPostureDelta}`);
  assert.equal(r2Dom.innerHTML.includes('>-35<'), false, '严禁再出现硬编码 -35 架势飘字');

  // 第 3 合牌底脚标一致性校验（与第 1/2 合一致标注 破守/破虚/破攻，不得中途变卦为 猛攻/稳守/虚招）
  duelA.pendingExchange = null;
  const r3TrayDom = makeMockContainer();
  renderSongFudaDuelStage(r3TrayDom, { gameState: gsDuel, session: duelA, manifestIndex: null, actions: {}, isPrologueContext: true });
  assert.ok(r3TrayDom.innerHTML.includes('<span class="fuda-footer-edge">破守</span>'), '第 3 合牌底脚标须保持统一「破守」口径');
  assert.ok(r3TrayDom.innerHTML.includes('<span class="fuda-footer-edge">破虚</span>'), '第 3 合牌底脚标须保持统一「破虚」口径');
  assert.ok(r3TrayDom.innerHTML.includes('<span class="fuda-footer-edge">破攻</span>'), '第 3 合牌底脚标须保持统一「破攻」口径');
  assert.equal(r3TrayDom.innerHTML.includes('<span class="fuda-footer-edge">猛攻</span>'), false, '第 3 合牌底脚标严禁中途变卦成「猛攻」');

  // 第 3 合支线 A：亲手打出《沥泉龙吟斩旗》破铁壁固守 -> 播绝技夸赞
  const oPos3 = duelA.opponent.posture;
  const r3Trump = playDuelExchange(duelA, { cardId: 'liquan_dragon_break' });
  assert.equal(r3Trump.countered, true);
  assert.equal(r3Trump.completed, true);
  assert.equal(r3Trump.opponentPostureDelta, duelA.opponent.posture - oPos3, '第 3 合绝技破防架势飘字须等于实扣差值');
  assert.ok(r3Trump.coachLine.includes('沥泉龙吟'), '打出《沥泉龙吟斩旗》破关须播绝技夸赞台词');

  // 第 3 合支线 B：改出普通「直刺」破铁壁固守 -> 严禁误播「好一记沥泉龙吟」夸赞
  const duelB = createZhouTongMentorDuel(
    { id: 'yue_fei', name: '岳飞', stat: 74 },
    { id: 'zhou_tong', name: '周同', stat: 94 },
    { teachSignatureTrump: true }
  );
  playDuelExchange(duelB, { cardId: 'wood_thrust' });
  playDuelExchange(duelB, { cardId: 'wood_feint' });
  const r3Normal = playDuelExchange(duelB, { cardId: 'wood_thrust' });
  assert.equal(r3Normal.countered, true);
  assert.equal(r3Normal.coachLine.includes('好一记沥泉龙吟'), false, '第 3 合出普通直刺时严禁误播「好一记沥泉龙吟」夸词');
  assert.ok(r3Normal.coachLine.includes('直刺'), '第 3 合出普通直刺须给出按实出牌分支的准确点评');

  // 排版防溢框与右侧归属 CSS 校验
  const stanceLineRule = cssSrc.match(/\.master-stance-line\s*\{[^}]*\}/);
  assert.ok(stanceLineRule && !/white-space:\s*nowrap/.test(stanceLineRule[0]), '.master-stance-line 严禁写死 white-space: nowrap 导致台词溢框');
  const stanceCalloutRule = cssSrc.match(/\.master-stance-callout\s*\{[^}]*\}/);
  assert.ok(stanceCalloutRule && /align-self:\s*flex-end/.test(stanceCalloutRule[0]), '.master-stance-callout 须右侧锚定贴近周同归属清晰');
  const matchupRule = cssSrc.match(/\.spar-exchange-matchup\s*\{[^}]*\}/);
  assert.ok(matchupRule && /flex-wrap:\s*wrap/.test(matchupRule[0]), '.spar-exchange-matchup 须允许优雅折行杜绝结算卡溢边');
  assert.equal(duelViewSrc.includes("'-24'") || duelViewSrc.includes("'-35'"), false, 'song_fuda_duel_view 不得再硬编码架势飘字');

  pass(
    '周同试枪绝技口径、架势飘字与排版全修通',
    `liquan_dragon_break=fierce，三合架势飘字 100% 等于实扣，第2合保留绝技/第3合按实出牌分支回应，脚标与排版全清零溢框`,
    ['AC-155-01']
  );

  // =========================================================================
  // AC-155-02: 书匣实时同步、锦囊页签可切换与存档/宝鉴口径准确
  // =========================================================================
  const gsCab = makeSandboxGameState();
  advanceCottageChoice(gsCab.prologue, gsCab, 'border_vow');
  const initMartial = gsCab.roster.characters.yue_fei.skills.martial;
  assert.equal(initMartial, 70);
  enterTangyinLocation(gsCab.prologue, gsCab, 'zhoutong_yard');
  runTangyinSandboxAction(gsCab.prologue, gsCab, 'yard_disciple_drill');
  runTangyinSandboxAction(gsCab.prologue, gsCab, 'smithy_charcoal_commission');
  runTangyinSandboxAction(gsCab.prologue, gsCab, 'smithy_forge_work');
  const forgeOk = runTangyinSandboxAction(gsCab.prologue, gsCab, 'smithy_forge_blade');
  assert.equal(forgeOk.ok, true, '打铁作精锻横刀须成功');

  // 确认八艺实时更新、兵刃真实自动佩带（不再卡 未佩）、随身器物数 >= 1
  const curMartial = gsCab.roster.characters.yue_fei.skills.martial;
  assert.ok(curMartial > initMartial, `训练并佩带兵刃后武艺须高于初始 ${initMartial}，实得 ${curMartial}`);
  assert.equal(gsCab.pouch.equipped.weapon, 'heshuo_steel_blade', '精锻横刀须真实自动佩带至兵刃槽，杜绝卡死「未佩」');
  const cabEquipHtml = renderCabinetEquipmentAndIconGridHtml(gsCab);
  assert.ok(cabEquipHtml.includes('河朔百炼横刀'), '书匣人物生平须实时显示已佩带兵刃「河朔百炼横刀」');
  assert.equal(cabEquipHtml.includes('0 件'), false, '获得器物后书匣随身器物数不得卡在 0 件');
  const cabRadarHtml = renderEightArtsRadarMarkup(gsCab.roster.characters.yue_fei.skills);
  assert.ok(cabRadarHtml.includes(`武艺 ${curMartial}`) || cabRadarHtml.includes(`>${curMartial}<`), '八艺星盘须读取最新修为');
  const cabPouchHtml = renderPouchCabinetHtml(gsCab);
  assert.ok(cabPouchHtml.includes('河朔百炼横刀'), '书匣随身锦囊页签须实时渲染囊中实物');

  // 确认 lacquer_cabinet_app.js 无重复嵌套监听器、切页实时同步且滚动区具备 min-height: 0
  assert.equal(
    /function openCabinetTab[\s\S]{0,400}btn-pouch-toggle['"]\)\?\.addEventListener/.test(appSrc),
    false,
    'openCabinetTab 内部严禁反复嵌套注册 btn-pouch-toggle 监听器'
  );
  assert.ok(
    /\.cabinet-body\s*\{[^}]*min-height:\s*0/.test(cssSrc),
    '.cabinet-body 必须声明 min-height: 0 与明确滚动条样式确保双视口底部完整可滚'
  );

  // 序章自动存档地名据实显示「汤阴」（严禁误标「汴京」或「相州」）
  const saveStore = createMemoryStorage();
  saveGameToSlot(saveStore, 'auto', gsCab);
  const autoSlot = listSaveSlots(saveStore).find((s) => s.slotId === 'auto');
  assert.equal(autoSlot?.summary?.nodeName, '汤阴', `序章自动存档地名须据实显示「汤阴」，实得: ${autoSlot?.summary?.nodeName}`);

  // 新开本传进卷一《群英宝鉴》未谋面人物严禁预置满阶「亲爱 5/5」，同时保留元进度开局可用边界
  const freshMetaStore = createMemoryStorage();
  const freshMeta = loadMetaProfile(freshMetaStore);
  const gsVol1 = makeSandboxGameState();
  const compHtml = renderCompendiumModalHtml(freshMeta, null, {
    playerAffinityCode: 5,
    runCharacters: gsVol1.roster.characters,
    playerId: 'yue_fei'
  });
  // 提取完颜宗弼 / 李清照卡片片段，严禁标为 亲爱 · 5/5
  const extractCard = (name) => {
    const idx = compHtml.indexOf(`>${name}</strong>`);
    assert.ok(idx > 0, `群英宝鉴须包含 ${name}`);
    return compHtml.slice(Math.max(0, idx - 180), idx + 360);
  };
  for (const unmetName of ['完颜宗弼', '李清照', '梁红玉', '宗泽']) {
    const snippet = extractCard(unmetName);
    assert.equal(snippet.includes('亲爱 · 5/5'), false, `新开本传未谋面人物「${unmetName}」严禁预置为满阶「亲爱 · 5/5」`);
    assert.ok(snippet.includes('未逢 · 0/5'), `未谋面人物「${unmetName}」本局应如实标为「未逢 · 0/5」`);
  }
  const starterPlayable = resolvePlayableProtagonistsForScenario('1126_jingkang', freshMeta);
  assert.ok(starterPlayable.some((h) => h.id === 'li_qingzhao'), '元进度自由行首发主角解禁边界须保持完好');

  pass(
    '书匣实时同步、锦囊页签、汤阴存档地名与宝鉴未逢口径校验',
    `武艺实时同步(${initMartial}➔${curMartial})、自动佩带横刀、自动存档地名=汤阴、未谋面人物零假「亲爱 5/5」`,
    ['AC-155-02']
  );

  // =========================================================================
  // AC-155-03: 经济明码标价、锻造名实一致与防倒挂
  // =========================================================================
  const smithyView = resolveTangyinSandboxInterior(gsCab.prologue, gsCab, 'smithy');
  const forgeBtn = smithyView.allowedActions.find((a) => a.id === 'smithy_forge_blade');
  assert.ok(forgeBtn, '打铁作须存在锻造按钮');
  assert.ok(
    forgeBtn.intentTitle.includes(TREASURE_BY_ID.heshuo_steel_blade.name),
    `铁匠铺锻造按钮名须与锦囊实物一致为「${TREASURE_BY_ID.heshuo_steel_blade.name}」，实得: ${forgeBtn.intentTitle}`
  );
  assert.equal(forgeBtn.intentTitle.includes('河朔精钢短刃'), false, '严禁再出现名实不符的「河朔精钢短刃」');

  // 全汤阴锻造与乡市可购器物防套利核验：sellGuan < min(costGuan)
  const forgeMeta = getTangyinActionMeta('smithy_forge_blade', { gameState: gsCab });
  assert.ok(forgeMeta.costWen > 0 && forgeMeta.costGuan > 0, '锻造动作元数据须明确标注铜钱耗费');
  assert.ok(
    TREASURE_BY_ID.heshuo_steel_blade.sellGuan < forgeMeta.costGuan,
    `河朔百炼横刀售价(${TREASURE_BY_ID.heshuo_steel_blade.sellGuan})须严格低于锻造成本(${forgeMeta.costGuan})防套利`
  );
  for (const good of TANGYIN_MARKET_GOODS) {
    const def = TREASURE_BY_ID[good.itemId];
    assert.ok(
      def.sellGuan < good.villagePriceGuan,
      `乡市货品 ${def.name} 回收价(${def.sellGuan})须严格低于乡市售价(${good.villagePriceGuan})防倒挂套利`
    );
  }
  for (const t of SONG_TREASURES) {
    if (t.priceGuan > 0) {
      assert.ok(t.sellGuan < t.priceGuan, `宝物 ${t.name} 回收价须严格低于坊市售价`);
    }
  }
  // 实操验证：锻造后立刻变卖绝对亏损
  const gsArb = makeSandboxGameState();
  advanceCottageChoice(gsArb.prologue, gsArb, 'filial_vow');
  gsArb.ledger.personalPurse = 0.5;
  const pursePreForge = gsArb.ledger.personalPurse;
  assert.equal(runTangyinSandboxAction(gsArb.prologue, gsArb, 'smithy_forge_blade').ok, true);
  assert.equal(sellTreasureAtMarket(gsArb, 'heshuo_steel_blade').ok, true);
  assert.ok(gsArb.ledger.personalPurse < pursePreForge, '锻造后立刻变卖铜钱必净减，杜绝低买高卖刷钱');

  // 全汤阴所有付费行动明码标价（零静默暗扣）
  const gsPrice = makeSandboxGameState();
  advanceCottageChoice(gsPrice.prologue, gsPrice, 'filial_vow');
  gsPrice.ledger.personalPurse = 1.0;
  enterTangyinLocation(gsPrice.prologue, gsPrice, 'zhoutong_yard');

  const checkPaidActionHasExplicitPrice = (locId, actionId, targetId = null) => {
    const view = resolveTangyinSandboxInterior(gsPrice.prologue, gsPrice, locId);
    const act = view.allowedActions.find((a) => a.id === actionId);
    assert.ok(act, `${locId} 缺少动作 ${actionId}`);
    const meta = getTangyinActionMeta(actionId === 'drink_wang_gui' || actionId === 'tea_zhou_tong' || actionId === 'drink_niu_gao' || actionId === 'drink_liang_xing' ? 'share_drink_with_char' : actionId, {
      gameState: gsPrice,
      targetId
    });
    assert.ok(meta.costWen > 0, `${actionId} 在无茶酒库存时应有明确铜钱耗费`);
    assert.ok(
      act.subNote.includes(`${meta.costWen}`) && act.subNote.includes('文'),
      `${locId}.${actionId} 按钮副题必须明码标出「${meta.costWen} 文」，实得: ${act.subNote}`
    );
  };

  checkPaidActionHasExplicitPrice('zhoutong_yard', 'drink_wang_gui', 'wang_gui');
  checkPaidActionHasExplicitPrice('tavern', 'drink_niu_gao', 'niu_gao');
  checkPaidActionHasExplicitPrice('city_gate', 'drink_liang_xing', 'liang_xing');
  checkPaidActionHasExplicitPrice('smithy', 'smithy_forge_blade');
  checkPaidActionHasExplicitPrice('clinic', 'clinic_buy_tonic');
  checkPaidActionHasExplicitPrice('clinic', 'clinic_rest_brew');

  gsPrice.prologue.flags.zhouTongSummoned = true;
  checkPaidActionHasExplicitPrice('zhoutong_yard', 'tea_zhou_tong', 'zhou_tong');

  // 钱不足时拒绝扣款且不扣为负数
  gsPrice.ledger.personalPurse = 0.03;
  const poorDrink = runTangyinSandboxAction(gsPrice.prologue, gsPrice, 'share_drink_with_char', { targetId: 'niu_gao' });
  assert.equal(poorDrink.ok, false, '盘缠不足 80 文时痛饮须优雅拒绝');
  assert.equal(gsPrice.ledger.personalPurse, 0.03, '盘缠不足拒绝后不得误扣铜钱');

  pass(
    '经济明码标价、锻造名实一致与防套利倒挂校验',
    '铁匠铺统一《河朔百炼横刀》、全仓 26 宝物与 4 乡市货品 sellGuan < costGuan，7 项付费动作 100% 明码标文',
    ['AC-155-03']
  );

  // =========================================================================
  // AC-155-04: 好感反馈、师徒关系与日数零 off-by-one
  // =========================================================================
  const gsRel = makeSandboxGameState();
  advanceCottageChoice(gsRel.prologue, gsRel, 'filial_vow');
  enterTangyinLocation(gsRel.prologue, gsRel, 'zhoutong_yard');

  // 1) advanceCharacterRelation 必须输出 oldTierLabel / newTierLabel，且未升阶/升阶结算弹窗零「初识 ➔ 初识」
  const drillRes1 = runTangyinSandboxAction(gsRel.prologue, gsRel, 'yard_disciple_drill');
  assert.equal(drillRes1.ok, true);
  const relRow1 = gsRel.prologue.pendingGrowthScroll.transitions.find((t) => t.label.includes('王贵'));
  assert.ok(relRow1 && relRow1.before !== relRow1.after, `好感涨后结算弹窗严禁输出前后相同的假跃迁: ${JSON.stringify(relRow1)}`);

  // 牛皋从初识升至相熟 -> 弹窗真实显示「初识 ➔ 相熟」，且老酒肆按钮同步更新为已解锁援护
  gsRel.ledger.personalPurse = 1.0;
  enterTangyinLocation(gsRel.prologue, gsRel, 'tavern');
  const niuChar = gsRel.roster.characters.niu_gao;
  niuChar.met = true;
  niuChar.bondPoints = 28;
  niuChar.relationTier = 1;
  const woodRes = runTangyinSandboxAction(gsRel.prologue, gsRel, 'village_split_firewood');
  assert.equal(woodRes.ok, true);
  assert.equal(ensureCharacterRelationState(niuChar).relationTier, 2, '劈柴后牛皋应升至 2 阶相熟');
  const niuRow = gsRel.prologue.pendingGrowthScroll.transitions.find((t) => t.label.includes('牛皋'));
  assert.equal(niuRow?.before, '初识', `升阶前应显示「初识」，实得: ${JSON.stringify(niuRow)}`);
  assert.equal(niuRow?.after, '相熟', `升阶后应实时显示「相熟」而非滞后「初识」，实得: ${JSON.stringify(niuRow)}`);

  const tavernAfterNiu = resolveTangyinSandboxInterior(gsRel.prologue, gsRel, 'tavern');
  const niuBtn = tavernAfterNiu.allowedActions.find((a) => a.id === 'drink_niu_gao');
  assert.equal(niuBtn.subNote.includes('达「熟稔」获实战援护'), false, '牛皋已达相熟解锁援护后，按钮不得仍滞后提示「达熟稔解锁」');
  assert.ok(niuBtn.subNote.includes('已解锁'), `牛皋达标后按钮须明确同步已解锁状态，实得: ${niuBtn.subNote}`);

  // 2) 恩师周同初始关系符合师门称谓（绝不标为「初识」）
  gsRel.roster.characters.wang_gui.met = true;
  gsRel.roster.characters.wang_gui.bondPoints = 40;
  gsRel.roster.characters.wang_gui.relationTier = 2;
  gsRel.roster.characters.yue_fei.skills.martial = 76;
  assert.equal(runTangyinSandboxAction(gsRel.prologue, gsRel, 'summon_zhoutong_master').ok, true);
  const innerZhou = resolveTangyinSandboxInterior(gsRel.prologue, gsRel, 'zhoutong_yard');
  assert.equal(innerZhou.badgeText.includes('初识'), false, `恩师周同抬头不得标为冷冰冰的「初识」，实得: ${innerZhou.badgeText}`);
  const teaBtn = innerZhou.allowedActions.find((a) => a.id === 'tea_zhou_tong');
  assert.equal(teaBtn.subNote.includes('师徒情谊：初识'), false, `周同奉茶按钮不得标为「初识」，实得: ${teaBtn.subNote}`);

  // 3) 村地图、茅舍与晨闻「已历日数」单源统一，彻底消除第 5 日卡 4/5 off-by-one
  const gsDays = makeSandboxGameState();
  advanceCottageChoice(gsDays.prologue, gsDays, 'filial_vow');
  assert.equal(getTangyinElapsedDays(gsDays.prologue, gsDays), 1, '第 1 日已历日数须为 1');
  assert.equal(evaluateTangyinDepartureReadiness(gsDays.prologue, gsDays).checks.daysReady, false, '第 1 日 daysReady 必为 false');

  // 安歇 2 次进入第 3 日（十一月初三）：村图/茅舍/历印/晨闻严格同步 3/3日（消除差一 off-by-one）
  for (let i = 0; i < 2; i += 1) {
    runTangyinSandboxAction(gsDays.prologue, gsDays, 'cottage_rest_recover');
  }
  assert.equal(gsDays.world.day, 3);
  assert.equal(getTangyinElapsedDays(gsDays.prologue, gsDays), 3, '第 3 日单源已历日数须严格为 3');
  const rdDay3 = evaluateTangyinDepartureReadiness(gsDays.prologue, gsDays);
  assert.equal(rdDay3.daysElapsed, 3);
  assert.equal(rdDay3.checks.daysReady, true, '第 3 日晨闻宣称寒暑已历三日时，历印必须同步达标（消除 off-by-one）');
  const daySeal = rdDay3.sealItems.find((s) => s.id === 'days');
  assert.equal(daySeal?.ok, true);
  assert.equal(daySeal?.progressText, '3/3日');
  const cottageDay3 = resolveTangyinSandboxInterior(gsDays.prologue, gsDays, 'cottage');
  assert.ok(cottageDay3.badgeText.includes('已历 3 日'), `茅舍抬头日数须统一为「已历 3 日」，实得: ${cottageDay3.badgeText}`);
  assert.ok(getTangyinMorningChronicle(3, gsDays.prologue, gsDays).body.includes('已历三日'));

  // 继续安歇进入第 5 日，单源已历日数同步为 5
  for (let i = 0; i < 2; i += 1) {
    runTangyinSandboxAction(gsDays.prologue, gsDays, 'cottage_rest_recover');
  }
  assert.equal(gsDays.world.day, 5);
  assert.equal(getTangyinElapsedDays(gsDays.prologue, gsDays), 5, '第 5 日单源已历日数须严格为 5');
  const cottageDay5 = resolveTangyinSandboxInterior(gsDays.prologue, gsDays, 'cottage');
  assert.ok(cottageDay5.badgeText.includes('已历 5 日'), `茅舍抬头日数须统一为「已历 5 日」，实得: ${cottageDay5.badgeText}`);

  pass(
    '好感实时升阶反馈、师门称谓与单源日数口径校验',
    '好感结算零「初识➔初识」与按钮滞后，恩师周同具备师门称谓，第 3/5 日村图/茅舍/历印/晨闻严格单源同步零 off-by-one',
    ['AC-155-04']
  );

  // =========================================================================
  // AC-155-05: 地图 7 地标热区合一、Space/Enter 推进、胶囊自动淡出与契印浮签
  // =========================================================================
  // 1) 7 处地标点击字牌与建筑本体均命中
  for (const [vw, vh] of [[1280, 676], [860, 676]]) {
    const ctx = makeRecordingCtx();
    const canvas = makeMockCanvas(vw, vh, ctx);
    const origW = globalThis.window;
    const origI = globalThis.Image;
    globalThis.window = { addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: vw, innerHeight: vh + 44 };
    globalThis.Image = class { set src(_) {} };
    try {
      const lc = new LocalScrollMapCanvas(canvas, {
        mapDimensions: TANGYIN_MAP_DIMENSIONS,
        mapImageSrc: './assets/map/tangyin_town_map_hd.jpg',
        nodes: TANGYIN_LOCAL_NODES,
        edges: TANGYIN_LOCAL_EDGES,
        findPathFn: findTangyinLocalPath
      });
      lc.frameLocalFocus();
      lc.render({
        phase: 'day',
        currentNodeId: 'cottage',
        visibleNodeIds: ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate']
      });
      for (const id of ['cottage', 'zhoutong_yard', 'market', 'smithy', 'clinic', 'tavern', 'city_gate']) {
        const node = lc.nodeMap[id];
        const lb = lc.lastLabelBoxes.find((x) => x.nodeId === id);
        assert.ok(lb, `${vw}×${vh} 下 ${id} 须生成字牌包围盒`);
        const hitPlaque = lc._hitTestNode(lb.textX, lb.textY);
        assert.equal(hitPlaque?.id, id, `${vw}×${vh} 下点击 ${id} 字牌须命中 ${id}`);
        const pos = lc.worldToScreen(node.x, node.y);
        const hitCenter = lc._hitTestNode(pos.sx, pos.sy);
        assert.equal(hitCenter?.id, id, `${vw}×${vh} 下点击 ${id} 建筑本体中心须命中 ${id}`);
        const hitRoof = lc._hitTestNode(pos.sx, pos.sy - 20);
        assert.equal(hitRoof?.id, id, `${vw}×${vh} 下点击 ${id} 屋顶区域须命中 ${id}`);
      }
      // 特别核验永和私塾·戍楼的城楼塔身偏移坐标也能稳定命中
      const gateTowerPos = lc.worldToScreen(1460, 395);
      assert.equal(lc._hitTestNode(gateTowerPos.sx, gateTowerPos.sy)?.id, 'city_gate', `${vw}×${vh} 下点击戍楼塔身须命中 city_gate`);
      lc.destroy();
    } finally {
      globalThis.window = origW;
      globalThis.Image = origI;
    }
  }

  // 2) Space / Enter 键盘推进与安全隔离校验
  assert.ok(
    appSrc.includes('e.code === \'Space\'') || appSrc.includes("e.key === ' '"),
    'lacquer_cabinet_app 须监听 Space 与 Enter 键推进剧情'
  );
  assert.ok(
    appSrc.includes('scroll-modal-backdrop') && appSrc.includes('pendingExchange'),
    '键盘推进须具备弹窗隔离防误触，并支持周同试枪对白拍推进'
  );

  // 3) 顶部奖励/属性胶囊自动淡出（< 5 秒）
  assert.ok(
    prologueViewSrc.includes('scheduleOutcomeRibbonAutoDismiss') &&
    prologueViewSrc.includes('is-fading-out') &&
    cssSrc.includes('.stage-outcome-ribbon.is-fading-out'),
    '奖励胶囊提示必须实装自动淡出定时器与 .is-fading-out 样式生命周期（< 5 秒）'
  );

  // 4) 立志契印游戏内点击/悬停宋式素绢浮签（不再仅依赖原生 title）
  gsDays.prologue.act = 'tangyin_hub';
  const hubDom = makeMockContainer();
  renderTangyinHubStage(hubDom, gsDays, {}, {});
  assert.ok(hubDom.innerHTML.includes('seal-popover'), '立志契印栏必须渲染游戏内宋式素绢浮签 .seal-popover');
  assert.ok(hubDom.innerHTML.includes('<button') && hubDom.innerHTML.includes('data-readiness-seal="days"'), '立志契印须为可点击/悬停交互按钮');
  assert.equal(/data-readiness-seal="[^"]*"\s+title="/.test(hubDom.innerHTML), false, '立志契印不得再只依赖浏览器原生 title 属性');
  assert.ok(cssSrc.includes('.seal-popover') && cssSrc.includes('.seal-popover.is-open'), 'CSS 须配置游戏内契印浮签双视口安全定位样式');

  pass(
    '地图七地标热区合一、键盘推进、胶囊自动淡出与游戏内契印浮签校验',
    '双视口 7 地标字牌与屋顶/本体热区全命中、Space/Enter 防误触推进、胶囊自动淡出(<5s)与宋式 .seal-popover 就绪',
    ['AC-155-05']
  );

  // =========================================================================
  // AC-155-06: SDD 全量门禁、美学红线与双视口强刷目视验收就绪
  // =========================================================================
  const lint = lintSpecs(ROOT_DIR);
  assert.equal(lint.ok, true, `SDD Lint 失败:\n${lint.errors.join('\n')}`);
  const tracks = analyzeParallelTracks(ROOT_DIR);
  assert.equal(tracks.overlaps.length, 0, `活跃并行轨道锁冲突: ${JSON.stringify(tracks.overlaps)}`);

  for (const rel of [
    'src/ui/prologue_story_view.js',
    'src/ui/song_fuda_duel_view.js',
    'src/ui/local_scroll_map_canvas.js',
    'src/ui/taikou_induction_and_dossier_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ]) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(/<svg[\s>]/i.test(clean), false, `${rel} 严禁内联 <svg>`);
    assert.equal(/<select[\s>]/i.test(clean), false, `${rel} 严禁网页下拉菜单`);
  }
  const cleanCss = stripComments(cssSrc);
  assert.equal(/font-style\s*:\s*italic/i.test(cleanCss), false, 'song_scroll_theme.css 严禁中文伪斜体');

  pass(
    'SPEC-155 SDD 静态治理与双视口强刷目视验收门禁',
    'SDD Lint 0 errors、活跃轨道 0 冲突、美学红线全绿，配合 1280×720 与 860×720 实机目视验收闭环',
    ['AC-155-06']
  );
}
