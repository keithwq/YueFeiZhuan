/**
 * SPEC-112 反假接线自动化验收测试（AC-112-01 .. AC-112-04）
 * 验证全屏宋画演出舞台、Canvas 水墨交锋 VFX 引擎、打击感动作序列与零表单/零 SVG 合规
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  ATMOSPHERE_MODES,
  createStageVfxDirector,
  triggerScreenShake
} from '../../src/ui/combat_vfx_stage.js';

export async function runTests({ pass }) {
  // AC-112-01: Canvas2D 氛围粒子与三架势水墨交锋 VFX 导演内核（Node 无 DOM 下安全可测）
  assert.ok(Array.isArray(ATMOSPHERE_MODES) && ATMOSPHERE_MODES.length >= 5, '必须提供至少 5 种氛围粒子模式');
  const director = createStageVfxDirector(null, { atmosphereMode: 'snow_frost' });
  assert.equal(typeof director.start, 'function');
  assert.equal(typeof director.stop, 'function');
  assert.equal(typeof director.triggerClash, 'function');
  const clashRes = director.triggerClash({
    attackerSide: 'left',
    stanceTag: 'fierce',
    moveName: '直刺',
    countered: true,
    impactText: '破势！'
  });
  assert.equal(clashRes.triggered, true);
  assert.ok(clashRes.durationMs >= 350 && clashRes.durationMs <= 900);
  director.stop();
  assert.equal(typeof triggerScreenShake, 'function');
  pass(
    'Canvas2D 氛围粒子与水墨枪风交锋特效引擎校验',
    `支持 ${ATMOSPHERE_MODES.length} 种气候氛围与三架势交锋 VFX，无 DOM 环境安全降级`,
    ['AC-112-01']
  );

  // AC-112-02: 周同寒霜试枪 & 1v1 案桌对弈升级为全屏双人大立绘对峙舞台 + 打击动画
  const prologueView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');
  const duelView = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const appCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');

  const unifiedDuel = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.ok(prologueView.includes('renderSongFudaDuelStage') && unifiedDuel.includes('clash-arena-stage'), '周同试枪已由 SPEC-132 统一复用全屏双人对峙演武舞台 .clash-arena-stage');
  assert.ok(unifiedDuel.includes('vfx-clash-canvas'), '统一演武舞台必须挂载中场 Canvas 特效层');
  assert.ok(duelView.includes('renderSongFudaDuelStage') && unifiedDuel.includes('formal-fuda-group') && unifiedDuel.includes('trump-group'), '正式 1v1 对决统一复用双人大立绘对峙、VFX 层与 7+2 秘技札双区');
  assert.ok(css.includes('@keyframes fighterLungeRight') && css.includes('@keyframes fighterRecoil') && css.includes('@keyframes stageShake'), 'CSS 必须包含立绘突进、受击后仰与屏震动效');
  assert.ok(appCode.includes('createStageVfxDirector') && appCode.includes('triggerClash'), '总控应用必须真实驱动交锋 VFX 节拍');
  pass(
    '双人大立绘电影对峙舞台与打击反馈核验',
    '周同试枪与 1v1 对弈均已挂载大立绘对峙、突进/后仰/屏震与 Canvas 泼墨枪风',
    ['AC-112-02']
  );

  // AC-112-03: 序章 6 幕彻底废除居中白纸表单卡片，升级为全屏宋画剧场 + 逐字晕墨刺字，零 SVG
  assert.equal(prologueView.includes('story-card-layout'), false, '序章必须彻底废除旧居中白纸表单框 .story-card-layout');
  assert.ok(prologueView.includes('theatrical-stage') && prologueView.includes('theatrical-subtitle-bar'), '序章必须采用全屏宋画场景 + 底部水墨字幕栏');
  assert.ok(css.includes('@keyframes tattooInkBloom'), '岳母刺字必须包含逐字朱墨晕染仪式动效');
  for (const rel of ['src/ui/combat_vfx_stage.js', 'src/ui/prologue_story_view.js', 'src/ui/settlement_and_duel_views.js', 'src/ui/lacquer_cabinet_app.js']) {
    const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(/<svg[\s>]/i.test(content), false, `${rel} 严禁内联几何小人 SVG`);
  }
  pass(
    '全屏宋画剧场与岳母刺字晕墨仪式核验',
    '旧居中白纸问卷框已彻底废除，全屏底图/氛围粒子/底部字幕栏与零 SVG 全项达标',
    ['AC-112-03']
  );

  // AC-112-04: 场景底图真实存在校验（确保全屏剧场绝无 404 破图）
  const usedBackdrops = [
    'assets/scenes/scene_ezhou_camp.webp',
    'assets/scenes/scene_washe_teahouse.webp',
    'assets/scenes/scene_fanlou_pavilion.webp',
    'assets/scenes/scene_xuyi_reed_ferry.webp',
    'assets/map/tac_bg_frozen_river_hd.jpg',
    'assets/map/tac_bg_mountain_pass_hd.jpg',
    'assets/map/tac_bg_walled_siege_hd.jpg'
  ];
  for (const rel of usedBackdrops) {
    assert.equal(fs.existsSync(path.join(ROOT_DIR, rel)), true, `全屏剧场引用底图缺失: ${rel}`);
  }
  pass(
    '全屏剧场宋画底图资产实盘完整性校验',
    `共核验 ${usedBackdrops.length} 席全屏宋画底图 100% 实盘就位`,
    ['AC-112-04']
  );
}
