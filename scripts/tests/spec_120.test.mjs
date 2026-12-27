/**
 * SPEC-120 反假接线自动化验收测试（AC-120-01 .. AC-120-04）
 * 核验五镜群像立志片头与雅乐记忆、跨周目群英宝鉴与五槽位卷宗簿、全屏立志入世长卷及白身数据净空
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { TAIKOU_INTRO_REEL_BEATS as INTRO_REEL_BEATS } from '../../src/engine/induction_cutscenes.js';
import { CORRIDOR_15_NODES } from '../../src/data/corridor_15_nodes.js';
import {
  APTITUDE_FOCUSES,
  createCustomCharacter
} from '../../src/engine/character_career_and_ledger.js';
import {
  SAVE_SLOT_IDS,
  ERA_PROGRESSION_SCROLLS,
  createMemoryStorage,
  loadMetaProfile,
  recordUnlockedCard,
  recordBiographyEnding,
  setAudioPreference,
  saveGameToSlot,
  loadGameFromSlot,
  listSaveSlots,
  resolvePlayableProtagonistsForScenario
} from '../../src/engine/meta_profile_store.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export async function runTests({ pass }) {
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const indViewSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_induction_and_dossier_view.js'), 'utf8');
  const loopCss = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  // AC-120-01: 五镜大宋百态立志片头 + 首触雅乐唤醒与偏好持久化
  assert.equal(INTRO_REEL_BEATS.length, 5, '片头应升级为 5 镜大宋百态立志群像长卷');
  const distinctBgs = new Set(INTRO_REEL_BEATS.map((b) => b.backdropSrc));
  assert.ok(distinctBgs.size >= 4, '五镜片头须覆盖至少 4 幅不同实盘宋画场景');
  for (const beat of INTRO_REEL_BEATS) {
    assert.ok(beat.text.length > 0 && beat.text.length <= 36, `片头单拍字数须 <=36: ${beat.text}`);
    assert.equal(fs.existsSync(path.join(ROOT_DIR, beat.backdropSrc.replace(/^\.\//, ''))), true, `片头底图缺失: ${beat.backdropSrc}`);
  }
  const memStore = createMemoryStorage();
  assert.equal(loadMetaProfile(memStore).audioEnabled, true, '元档案默认启用雅乐意向，首触即可鸣响');
  setAudioPreference(memStore, false);
  assert.equal(loadMetaProfile(memStore).audioEnabled, false, '雅乐开关偏好必须持久化');
  assert.ok(appSrc.includes('ensureAmbientAudioAwakened') && appSrc.includes('setAudioPreference'), '总控必须接线首触雅乐唤醒与元档案同步');
  pass(
    '五镜大宋群像立志片头与首触雅乐唤醒校验',
    `5 镜实盘宋画单句流播，首触自动解锁雅乐并支持偏好持久化`,
    ['AC-120-01']
  );

  // AC-120-02: 跨周目群英宝鉴人物札持久化 + 5 槽位《行旅卷宗簿》完整存取闭环
  assert.deepEqual(SAVE_SLOT_IDS, ['auto', 'slot_1', 'slot_2', 'slot_3', 'slot_4']);
  const store = createMemoryStorage();

  // 初始可玩池不含韩世忠与岳云；局内解锁韩世忠与岳云后，1134 二周目两者均可选，1126 二周目仅韩世忠可选（岳云 1131 始登场）
  const before1134 = resolvePlayableProtagonistsForScenario('1134_shaoxing', loadMetaProfile(store));
  assert.equal(before1134.some((c) => c.id === 'han_shizhong'), false, '未获人物札前韩世忠不在初始可选席');

  recordUnlockedCard(store, 'han_shizhong');
  recordUnlockedCard(store, 'yue_yun');
  recordBiographyEnding(store, { heroName: '岳飞', title: '词宗儒帅', scenarioId: '1126_jingkang', year: 1142 });

  const metaAfter = loadMetaProfile(store);
  assert.ok(metaAfter.unlockedCards.includes('han_shizhong') && metaAfter.unlockedCards.includes('yue_yun'));
  assert.equal(metaAfter.completedBiographies.length, 1);

  const after1134 = resolvePlayableProtagonistsForScenario('1134_shaoxing', metaAfter);
  const after1126 = resolvePlayableProtagonistsForScenario('1126_jingkang', metaAfter);
  assert.equal(after1134.some((c) => c.id === 'han_shizhong'), true, '获赠韩世忠人物札后 1134 新周目必须立即可选');
  assert.equal(after1134.some((c) => c.id === 'yue_yun'), true, '获赠岳云人物札后 1134 新周目必须立即可选');
  assert.equal(after1126.some((c) => c.id === 'han_shizhong'), true, '韩世忠在 1126 已登场，跨周目应可选');
  assert.equal(after1126.some((c) => c.id === 'yue_yun'), false, '岳云 1131 始登场，1126 严守编年史过滤不穿越');

  // 5 槽位卷宗完整往返核验
  const sampleRun = {
    scenarioId: '1126_jingkang',
    year: 1126,
    playerId: 'yue_fei',
    careerTier: 2,
    stamina: 82,
    prologue: { act: 'completed', completed: true, moneyReceived: true, cabinetUnlocked: true },
    world: { year: 1126, month: 11, day: 14, phaseIndex: 2, phase: 'dusk', playerLocation: { nodeId: 'kaifeng', inTransit: false } },
    ledger: { personalPurse: 420, publicTreasury: 600, armyLoyalty: 76, steward: null, transactions: [] },
    supplies: { grain: 300, warhorses: 10, heavyGear: 10 },
    regiments: [],
    leverageBag: [{ id: 'ev_1', targetId: 'moqi_xie', evidenceText: '密证', consumed: false }],
    activeCases: { case_fanlou_poetry: { caseId: 'case_fanlou_poetry', status: 'active', deadlineDay: 25 } },
    completedCases: [],
    unlockedCards: new Set(['yue_fei', 'han_shizhong'])
  };
  const savedSlot = saveGameToSlot(store, 'slot_1', sampleRun, {
    heroName: '岳飞',
    postTitle: '东京留守司 · 效用小校',
    nodeName: '汴京',
    eraDateLabel: '靖康元年 11月14日 · 暮色'
  });
  assert.equal(savedSlot.ok, true);

  const slots = listSaveSlots(store);
  assert.equal(slots.length, 5);
  assert.equal(slots.find((s) => s.slotId === 'slot_1')?.occupied, true);
  assert.equal(slots.find((s) => s.slotId === 'slot_1')?.summary.heroName, '岳飞');

  const loadedSlot = loadGameFromSlot(store, 'slot_1');
  assert.equal(loadedSlot.ok, true);
  assert.equal(loadedSlot.data.world.playerLocation.nodeId, 'kaifeng');
  assert.equal(loadedSlot.data.careerTier, 2);
  assert.equal(loadedSlot.data.activeCases.case_fanlou_poetry.status, 'active');
  assert.ok(appSrc.includes('btn-title-compendium') && indViewSrc.includes('renderDossierBookModalHtml') && indViewSrc.includes('renderCompendiumModalHtml'));
  pass(
    '跨周目群英宝鉴与五槽位《行旅卷宗簿》闭环校验',
    '人物札跨周目持久化与生卒年过滤准确，5 槽位卷宗完整往返驻地/差遣/公案/账册',
    ['AC-120-02']
  );

  // AC-120-03: 全屏太阁式「立志入世长卷」+ 时代渐进预告 + 自创容貌/志向/修为倾向主权
  assert.ok(ERA_PROGRESSION_SCROLLS.length >= 5, '时代画卷应完整展示 4+1 时代长卷与启封奔头');
  assert.ok(ERA_PROGRESSION_SCROLLS.filter((e) => !e.playableNow).every((e) => e.requiredCards >= 12), '待启封时代须标明人物札收集目标');
  assert.ok(Object.keys(APTITUDE_FOCUSES).length >= 4, '须提供至少 4 种开局立志修为倾向');

  const customSpearLady = createCustomCharacter({
    name: '林昭华',
    courtesy: '清徽',
    gender: 'F',
    originTrait: 'scholar_general',
    homeNodeId: 'kaifeng',
    aspiration: 'chivalrous_freedom',
    portraitId: 'arch_noble_scholar_lady',
    aptitudeFocus: 'spear_vanguard'
  });
  const customDefaultLady = createCustomCharacter({
    name: '林昭华',
    gender: 'F',
    originTrait: 'scholar_general',
    homeNodeId: 'kaifeng'
  });
  assert.equal(customSpearLady.courtesy, '清徽');
  assert.equal(customSpearLady.aspiration, 'chivalrous_freedom');
  assert.equal(customSpearLady.portraitId, 'arch_noble_scholar_lady');
  assert.ok(customSpearLady.skills.martial > customDefaultLady.skills.martial, '枪意凛然倾向须真实提升武艺修为');

  assert.ok(html.includes('id="stage-induction"'), 'index.html 必须挂载全屏立志入世舞台 #stage-induction');
  assert.ok(html.includes('taikou_loop_theme.css'), 'index.html 必须引入独立样式表 taikou_loop_theme.css');
  assert.ok(indViewSrc.includes('renderInductionScrollView') && appSrc.includes('renderInductionScrollView'), '总控必须真实挂载全屏立志入世长卷');
  pass(
    '全屏太阁式立志入世长卷与自创/倾向主权核验',
    '4+1 时代画卷、跨周目人物札席、七艺修为详览与自创宋人工坊全链路接线完成',
    ['AC-120-03']
  );

  // AC-120-04: 白身开局数据净空 + 修正 1126 相州主官穿帮 + 零 SVG / 零伪斜体 / 零元语言词禁
  const xiangzhouDef = CORRIDOR_15_NODES.find((n) => n.id === 'xiangzhou');
  assert.notEqual(
    xiangzhouDef.initialByScenario['1126_jingkang'].governorId,
    'yue_fei',
    '1126 相州汤阴主官不得预置为 18 岁白身少年岳飞'
  );
  assert.ok(
    appSrc.includes('isCommonerStart') && appSrc.includes('grain: 0, warhorses: 0, heavyGear: 0'),
    '白身/布衣开局必须严格净空官仓粮马重械与正规军建制营'
  );

  const forbiddenTerms = ['两宋入世', '2026 宋代立志传', '黄金垂直切片', '15 节点', '零依赖', 'v1.0 存档', '<500 KB', '新手教程', '教学提示'];
  for (const [label, src] of [
    ['taikou_induction_and_dossier_view.js', indViewSrc],
    ['lacquer_cabinet_app.js', appSrc],
    ['index.html', html]
  ]) {
    const clean = stripComments(src);
    assert.equal(/<svg[\s>]/i.test(clean), false, `${label} 严禁内联 SVG`);
    for (const term of forbiddenTerms) {
      assert.equal(clean.includes(term), false, `${label} 严禁泄露元语言违禁词「${term}」`);
    }
  }
  assert.equal(/font-style\s*:\s*italic/i.test(loopCss), false, 'taikou_loop_theme.css 严禁中文伪斜体');
  pass(
    '白身开局净空、史实相州守臣修正与零 SVG 词禁守护',
    `1126 相州守臣=${xiangzhouDef.initialByScenario['1126_jingkang'].governorId}，白身零兵马粮草净空且全文件零 SVG/零伪斜体`,
    ['AC-120-04']
  );
}
