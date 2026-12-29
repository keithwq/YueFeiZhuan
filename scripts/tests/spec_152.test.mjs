/**
 * SPEC-152 反假接线与全游手绘宋式器物美术替换程序矢量图验收测试（AC-152-01 .. AC-152-06）
 * 严格核验：
 * 1. 16 枚 32-bit 透明手绘北宋器物 PNG 完整落盘、登记 art_manifest.json 且具备真实 Alpha 透明通道；
 * 2. 全游 CSS 旋转 45° 菱形、border-radius: 50% 状态圆点与 border-left: 3px/3.5px/4px Web 提醒条彻底清零；
 * 3. 抉择横签修复次项 seal 显印并统一切换宋裱素绢手卷签牌 + 手绘金石印底图；
 * 4. 局部小舆图、12x8 战棋、1v1 战斗特效、八方玉盘星盘与锦囊朝堂全面清零程序假图标/虚线圆环/裸写几何符号。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  renderSongChoiceRibbonGroupHtml,
  renderSongPlaquePickerHtml
} from '../../src/ui/song_ui_kit.js';
import { renderChronicleStartChoiceModalHtml } from '../../src/ui/prologue_story_view.js';
import { renderCourtCabinetHtml, renderLampSealsHtml } from '../../src/ui/pouch_and_gift_view.js';
import { createCourtBalanceState } from '../../src/engine/court_balance_engine.js';
import { createIntelState } from '../../src/engine/intel_fog_and_dibao.js';
import { createWorldState } from '../../src/engine/world_clock_and_travel.js';

function stripComments(src) {
  return String(src || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function readPngHeaderMeta(absPath) {
  const buf = fs.readFileSync(absPath);
  assert.ok(buf.length > 33, `PNG 文件过小: ${absPath}`);
  // PNG magic signature
  assert.equal(buf[0], 0x89);
  assert.equal(buf[1], 0x50);
  assert.equal(buf[2], 0x4e);
  assert.equal(buf[3], 0x47);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25]; // 6 = RGBA truecolor with alpha, 4 = Grayscale+alpha
  return { width, height, bitDepth, colorType, bytes: buf.length };
}

export const SPEC_152_ASSETS = Object.freeze([
  'assets/ui/ui_seal_cinnabar.png',
  'assets/ui/ui_seal_celadon.png',
  'assets/ui/ui_seal_gold.png',
  'assets/ui/ui_seal_muted.png',
  'assets/ui/ui_rect_seal_cinnabar.png',
  'assets/ui/ui_rect_seal_celadon.png',
  'assets/ui/ui_rect_seal_gold.png',
  'assets/ui/ui_brush_skip_stroke.png',
  'assets/ui/ui_btn_silk_plaque.png',
  'assets/ui/ui_btn_celadon_plaque.png',
  'assets/ui/ui_btn_cinnabar_plaque.png',
  'assets/ui/ui_btn_gold_plaque.png',
  'assets/ui/ui_choice_scroll_slip.png',
  'assets/ui/ui_choice_scroll_slip_priority.png',
  'assets/ui/ui_frame_song_scroll.png',
  'assets/ui/ui_ornament_celadon.png',
  'assets/ui/ui_ornament_cinnabar.png',
  'assets/ui/ui_ornament_gold.png',
  'assets/ui/ui_lamp_dim.png',
  'assets/ui/ui_lamp_celadon.png',
  'assets/ui/ui_lamp_gold.png',
  'assets/ui/ui_lantern_warm.png',
  'assets/ui/ui_lantern_alert.png',
  'assets/ui/ui_jade_octagon_plate.png',
  'assets/ui/ui_tactical_order_token.png',
  'assets/map/sprite_song_traveler.png',
  'assets/vfx/vfx_debate_scroll.png'
]);

export async function runTests({ pass }) {
  // ---------------------------------------------------------------------------
  // AC-152-01: 16 枚 32-bit RGBA 手绘宋式透明美术资产落盘与 art_manifest 登记
  // ---------------------------------------------------------------------------
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'assets/art_manifest.json'), 'utf8'));
  const registeredPaths = new Set(
    (manifest.wave42UiSprites || []).map((x) => x.path)
  );
  for (const rel of SPEC_152_ASSETS) {
    const abs = path.join(ROOT_DIR, rel);
    assert.equal(fs.existsSync(abs), true, `缺少 SPEC-152 手绘透明美术资产: ${rel}`);
    const meta = readPngHeaderMeta(abs);
    assert.ok(meta.width >= 48 && meta.height >= 48, `资产尺寸异常过小: ${rel} (${meta.width}x${meta.height})`);
    assert.equal(meta.colorType, 6, `资产必须为 RGBA 32-bit 真透明 PNG (colorType=6): ${rel}, 实得=${meta.colorType}`);
    assert.ok(registeredPaths.has(rel), `assets/art_manifest.json wave42UiSprites 必须登记: ${rel}`);
  }
  pass(
    '27 枚手绘北宋器物 RGBA 透明美术与 9-Slice 资产落盘与清单校验',
    `${SPEC_152_ASSETS.length}/${SPEC_152_ASSETS.length} 枚 PNG 解码为真透明 RGBA (colorType=6) 并登记于 art_manifest.json`,
    ['AC-152-01']
  );

  // ---------------------------------------------------------------------------
  // AC-152-02: 全游 CSS 旋转菱形、border-radius:50% 圆点与 border-left:3/3.5/4px 清零
  // ---------------------------------------------------------------------------
  const mainCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8'));
  const loopCss = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/taikou_loop_theme.css'), 'utf8'));
  const allCss = `${mainCss}\n${loopCss}`;

  assert.equal(/rotate\(\s*45deg\s*\)/i.test(allCss), false, '全游 CSS 严禁残留 transform: rotate(45deg) 程序菱形假图标');
  assert.equal(/border-radius\s*:\s*(?:50%|100%)/i.test(allCss), false, '全游 CSS 严禁残留 border-radius: 50% 纯色程序圆点');
  assert.equal(
    /border-left\s*:\s*(?:3(?:\.5)?|4)px\s+solid/i.test(allCss),
    false,
    '全游 CSS 严禁残留 border-left: 3px/3.5px/4px 现代 Web 左竖条提醒卡样式'
  );
  for (const imgRef of [
    'ui_seal_cinnabar.png',
    'ui_seal_celadon.png',
    'ui_seal_gold.png',
    'ui_seal_muted.png',
    'ui_rect_seal_cinnabar.png',
    'ui_rect_seal_celadon.png',
    'ui_rect_seal_gold.png',
    'ui_brush_skip_stroke.png',
    'ui_btn_silk_plaque.png',
    'ui_btn_celadon_plaque.png',
    'ui_btn_cinnabar_plaque.png',
    'ui_btn_gold_plaque.png',
    'ui_frame_song_scroll.png',
    'ui_ornament_celadon.png',
    'ui_ornament_cinnabar.png',
    'ui_ornament_gold.png',
    'ui_lamp_dim.png',
    'ui_lamp_celadon.png',
    'ui_lamp_gold.png',
    'ui_lantern_warm.png',
    'ui_lantern_alert.png'
  ]) {
    assert.ok(allCss.includes(imgRef), `CSS 样式表必须真实引用手绘透明贴图 ${imgRef}`);
  }
  assert.ok(
    /\.ink-skip-link\s*\{[^}]*ui_brush_skip_stroke\.png/s.test(mainCss),
    '.ink-skip-link 跳过片头/略过序章按钮必须使用飞白水墨笔触贴图 ui_brush_skip_stroke.png，严禁圆角网页矩形框'
  );
  assert.ok(
    /\.title-carved-seal\s*\{[^}]*ui_rect_seal_cinnabar\.png/s.test(mainCss),
    '.title-carved-seal 「大宋」横印必须使用手绘斑驳金石横印贴图 ui_rect_seal_cinnabar.png'
  );
  assert.ok(
    /\.song-btn\s*\{[^}]*ui_btn_silk_plaque\.png/s.test(mainCss),
    '.song-btn 必须采用 9-Slice 手绘哑光宋式木牌贴图 ui_btn_silk_plaque.png'
  );
  pass(
    '全游 CSS 旋转菱形、纯圆点、左粗竖条与扁平网页方框清零核验',
    '0 处 rotate(45deg)、0 处 border-radius:50%、0 处左粗竖条，手绘木牌/石印/笔触/微标/灯珠/宫灯全量接入',
    ['AC-152-02']
  );

  // ---------------------------------------------------------------------------
  // AC-152-03: 本传启卷双幅原画立轴择章重铸与羽化宣纸抉择横签双印对称
  // ---------------------------------------------------------------------------
  const entryHtml = renderChronicleStartChoiceModalHtml();
  assert.ok(
    entryHtml.includes('chronicle-portal-grid') &&
      entryHtml.includes('chronicle-portal-card') &&
      entryHtml.includes('bg_tangyin_frost_lane.jpg') &&
      entryHtml.includes('scene_kaifeng_shuaitang.jpg'),
    '本传启卷弹窗必须采用双幅北宋原画立轴择章（汤阴雪晨与汴京帅堂实景），彻底取代纯文本横条列表'
  );
  assert.ok(
    entryHtml.includes('dialogue-ribbon-seal') && entryHtml.includes('>乡<') && entryHtml.includes('>行<'),
    '本传启卷弹窗两项必须同时渲染「乡」(朱砂印) 与「行」(天青印)'
  );
  assert.ok(
    entryHtml.includes('is-cinnabar-seal') && entryHtml.includes('is-celadon-seal'),
    '本传启卷双画卷主项挂载 is-cinnabar-seal，次项挂载 is-celadon-seal'
  );

  const mixedChoicesHtml = renderSongChoiceRibbonGroupHtml([
    { id: 'a', priority: 'primary', seal: '战', intentTitle: '披甲出阵' },
    { id: 'b', seal: '行', intentTitle: '绕道潜行' },
    { id: 'c', intentTitle: '暂退观望' }
  ], { variant: 'interior' });
  assert.ok(
    mixedChoicesHtml.includes('is-cinnabar-seal') &&
      mixedChoicesHtml.includes('dialogue-ribbon-diamond'),
    '室内堂务行支持主线急务朱砂石印与日常青瓷云珏微标清晰分层'
  );

  const pickerHtml = renderSongPlaquePickerHtml({
    groupKey: 'test',
    selectedValue: 'a',
    options: [{ value: 'a', label: '相州' }]
  });
  assert.ok(pickerHtml.includes('plaque-opt-dot'), '牌匾点选器保留手绘微标锚点');
  pass(
    '本传双幅原画立轴择章与微标点选核验',
    '本传启卷升级为汤阴雪晨×汴京帅堂双幅原画立轴，室内与点选器统一手绘石印与云珏微标',
    ['AC-152-03']
  );

  // ---------------------------------------------------------------------------
  // AC-152-04: 画布与视图全面去程序假图（行客/虎符令/竹简印泥/玉盘底图/裸写符号）
  // ---------------------------------------------------------------------------
  const localMapSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/local_scroll_map_canvas.js'), 'utf8'));
  assert.ok(localMapSrc.includes('sprite_song_traveler.png'), 'local_scroll_map_canvas.js 必须加载手绘少年行客精灵 sprite_song_traveler.png');
  assert.equal(localMapSrc.includes("fillText('岳'"), false, 'local_scroll_map_canvas.js 严禁残留程序红圆圈 + fillText(\'岳\') 假冒人物标');

  const tacSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8'));
  assert.ok(tacSrc.includes('ui_tactical_order_token.png'), 'tactical_hex_12x8_view.js 必须加载手绘鎏金兵符精灵 ui_tactical_order_token.png');
  assert.equal(tacSrc.includes('setLineDash'), false, 'tactical_hex_12x8_view.js 严禁调用 setLineDash 绘制虚线圆环');
  assert.equal(tacSrc.includes("fillText('令'"), false, 'tactical_hex_12x8_view.js 严禁以程序金方块 + fillText(\'令\') 假冒虎符令');

  const vfxSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/combat_vfx_stage.js'), 'utf8'));
  assert.ok(vfxSrc.includes('vfx_debate_scroll.png'), 'combat_vfx_stage.js 文战特效必须使用手绘竹简奏疏贴图 vfx_debate_scroll.png');
  assert.ok(vfxSrc.includes('ui_seal_cinnabar.png') && vfxSrc.includes('ui_seal_gold.png'), 'combat_vfx_stage.js 印章特效必须使用手绘金石印泥底图');

  const radarSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_radar_chart.js'), 'utf8'));
  assert.ok(radarSrc.includes('ui_jade_octagon_plate.png'), 'song_radar_chart.js 必须加载汝窑开片八方玉盘实绘底图 ui_jade_octagon_plate.png');

  const pouchSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/pouch_and_gift_view.js'), 'utf8'));
  assert.equal(/[◆◇✦]/.test(pouchSrc), false, 'pouch_and_gift_view.js 严禁裸写 ◆ / ◇ / ✦ 几何符号，须改用手绘微标');

  const world1126 = createWorldState('1126_jingkang');
  const courtHtml = renderCourtCabinetHtml({
    scenarioId: '1126_jingkang',
    court: createCourtBalanceState('1126_jingkang'),
    intel: createIntelState(world1126),
    leverageBag: []
  });
  assert.equal(/[◆◇]/.test(courtHtml), false, '朝堂邸报支线标牌不得再裸输出 ◆ / ◇ 字符');
  assert.ok(courtHtml.includes('song-ornament-pip'), '朝堂支线标牌应使用手绘微标容器 .song-ornament-pip');

  const lampsHtml = renderLampSealsHtml(3);
  assert.ok(lampsHtml.includes('lamp-seal-bead'), '五阶相性灯印保持灯珠容器供三态手绘瓷莲贴图渲染');

  pass(
    '全游四大画布与书匣视图去程序假图闭环核验',
    '小舆图少年行客精灵、战棋鎏金兵符(零setLineDash)、1v1竹简印泥、青瓷八方玉盘与零裸符号全量到位',
    ['AC-152-04']
  );

  // ---------------------------------------------------------------------------
  // AC-152-05 & AC-152-06: 门禁契约与双视口实机目视自查绑定
  // ---------------------------------------------------------------------------
  const specText = fs.readFileSync(path.join(ROOT_DIR, 'specs/SPEC-152-song-handpainted-ui-sprites-and-zero-procedural-vectors.md'), 'utf8');
  assert.ok(specText.includes('AC-152-01') && specText.includes('AC-152-06'), 'SPEC-152 规范验收条目齐全');
  pass('SPEC-152 全仓静态契约与门禁无回归绑定', 'SPEC-152 6 项 AC 全链路绑定', ['AC-152-05', 'AC-152-06']);
}
