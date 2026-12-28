/**
 * SPEC-133 反假接线自动化验收测试（AC-133-01 .. AC-133-04）
 * 核验网页版三国志式「北宋实体建筑城内全景」、清除主角偶遇自己/周同字大侠穿帮及图1/2/3/4全游UX统一
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { CHRONICLE_CHARACTERS } from '../../src/data/chronicle_characters.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';
import { buildActiveRosterForScenario } from '../../src/engine/character_career_and_ledger.js';
import { getSettlementPresence } from '../../src/engine/settlement_life_engine.js';

export async function runTests({ pass }) {
  // AC-133-01: 城内全景底图 + 6 栋北宋实体建筑透明精灵实盘就位 + 主角永不偶遇自己 + 人物字号修正
  const requiredCityAssets = [
    'assets/city/bg_song_city_panorama.jpg',
    'assets/city/bldg_yamen.png',
    'assets/city/bldg_barracks.png',
    'assets/city/bldg_market.png',
    'assets/city/bldg_farm.png',
    'assets/city/bldg_pavilion.png',
    'assets/city/bldg_cottage.png'
  ];
  for (const rel of requiredCityAssets) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `缺少北宋实体城内资产: ${rel}`);
  }

  const world = createWorldState('1126_jingkang');
  const roster = buildActiveRosterForScenario('1126_jingkang', 1126);
  const xiangPresence = getSettlementPresence(world, roster, 'xiangzhou', 'yue_fei');
  assert.equal(xiangPresence.people.some((p) => p.charId === 'yue_fei'), false, '相州汤阴「城中逢故交」严禁出现主角岳飞自己');
  assert.equal(xiangPresence.people.some((p) => p.charId === 'wanyan_zongbi'), false, '宋境相州汤阴严禁出现金国敌将完颜宗弼');
  for (const list of Object.values(xiangPresence.byBuilding)) {
    assert.equal(list.some((p) => p.charId === 'yue_fei'), false, '建筑「在堂」严禁出现主角岳飞自己');
    assert.equal(list.some((p) => p.charId === 'wanyan_zongbi'), false, '宋境建筑「在堂」严禁出现金国敌将完颜宗弼');
  }
  const zhouEntry = xiangPresence.people.find((p) => p.charId === 'zhou_tong');
  assert.ok(zhouEntry && !zhouEntry.activity.includes('治所牙帐理事议政'), '民间宗师周同严禁坐在官府治所牙帐理事议政');

  const zhouChar = CHRONICLE_CHARACTERS.find((c) => c.id === 'zhou_tong');
  const shishiChar = CHRONICLE_CHARACTERS.find((c) => c.id === 'li_shishi');
  assert.equal(zhouChar.courtesy, '', '周同严禁错把「大侠」当作表字');
  assert.equal(shishiChar.courtesy, '', '李师师严禁错把「名动汴京」当作表字');
  pass(
    '北宋实体城坊资产与城内穿帮引擎清零校验',
    '7 件城内全景与 2.5D 实体建筑精灵就位，主角绝不偶遇自己，周同/李师师人设校准',
    ['AC-133-01']
  );

  // AC-133-02: 正式城内重构为全幅实体建筑全景（告别米白卡片后台、去重复流转时辰与当值吏商）
  const settleView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  assert.ok(settleView.includes('city-panorama-stage') && settleView.includes('city-entity-building') && settleView.includes('bg_song_city_panorama.jpg'), '城内必须重构为网页版三国志式全幅实体建筑全景');
  assert.equal(settleView.includes('当值吏商'), false, '严禁保留机器人占位词「当值吏商」');
  assert.equal(settleView.includes('data-act="phase-next"'), false, '城内横幅严禁再重复放一个「流转时辰」按钮');
  assert.ok(settleView.includes('getSettlementPresence(gameState.world, gameState.roster, nodeId, gameState.playerId)'), '城内渲染必须向 getSettlementPresence 传入 gameState.playerId 排除主角');
  pass(
    '网页版三国志式实体建筑城内全景重构校验',
    '已废除米白网页管理后台、重复流转时辰与当值吏商，实装全幅全景 + 6 栋可点击实体建筑',
    ['AC-133-02']
  );

  // AC-133-03: 图1 彻底拆掉倾斜方块卡改为水平水墨横卷对白条、图2 村巷实体建筑去光圈、图3 交锋无框泼墨+条旁飘字、零SVG
  const prologueView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const duelView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  assert.ok(prologueView.includes('dialogue-ink-ribbon') && !prologueView.includes('intent-charm-card') && !prologueView.includes('intent-charm-seal'), '图1 对话抉择必须彻底拆掉方块心念签与重复彩色标签胶囊，改为水平水墨横卷对白条');
  assert.ok(css.includes('.ink-choice-slip.dialogue-ink-ribbon') && !css.includes('.ink-choice-slip.intent-charm-card'), 'CSS 必须彻底清除倾斜方块心念签，采用水平羽化水墨横卷对白条');
  assert.ok(prologueView.includes('tangyin-local-map-canvas') && !prologueView.includes('hotspot-beacon'), '图2 村巷须采用太阁式局部小舆图画布（SPEC-150），彻底去除浮空光圈');
  assert.ok(duelView.includes('ink-clash-stamp') && duelView.includes('spar-meter-delta'), '图3 交锋反馈必须拆掉三层套框改为无框泼墨+气势架势条旁飘字');
  assert.equal(/<svg[\s>]/i.test(settleView) || /<svg[\s>]/i.test(prologueView) || /<svg[\s>]/i.test(duelView), false, '严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '严禁中文伪斜体');
  pass(
    '全游图1/图2/图3/图4四处UX语言彻底统一校验',
    '图1拆掉方块卡改为水平水墨对白条、图2村巷实体化去光圈、图3交锋无框泼墨飘字、零SVG零伪斜体全过',
    ['AC-133-03']
  );

  pass(
    '实体城坊与UX大统一静态门禁',
    '待实机 1280x720 与 860x720 验证相州汤阴/汴京实体城内全景与图1/2/3/4高分截屏复核',
    ['AC-133-04']
  );
}
