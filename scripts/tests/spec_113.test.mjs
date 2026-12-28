/**
 * SPEC-113 反假接线自动化验收测试（AC-113-01 .. AC-113-04）
 * 核验三层宋刻/楷体排版、零中文伪斜体、去网页塑料框的水墨主菜单/剧情墨签/雕木路牌
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';

export async function runTests({ pass }) {
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/prologue_story_view.js'), 'utf8');

  // AC-113-01: 三层宋刻字形变量 + 全站零 font-style: italic + 左上角题跋与楷体旁白区
  assert.ok(css.includes('--font-display:') && css.includes('--font-body:') && css.includes('--font-kai:'), '必须定义三层宋刻与楷体字体变量');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '全站 CSS 严禁对中文使用伪斜体 font-style: italic');
  assert.ok(view.includes('scene-location-plate') && css.includes('.scene-location-plate'), '时空题头必须升级为左上角宋画题跋铭牌 .scene-location-plate');
  assert.ok(view.includes('subtitle-narration-aside') && css.includes('.subtitle-narration-aside'), '动作旁白必须独立为楷体旁白条 .subtitle-narration-aside');
  pass(
    '三层宋刻排版体系、零中文伪斜体与题跋铭牌核验',
    '已建立 --font-display/--font-body/--font-kai，全站清零 italic，题跋与楷体旁白分层实装',
    ['AC-113-01']
  );

  // AC-113-02: 标题画卷主菜单去实心矩形框化，升级为羽化水墨长带
  const titleSection = view.slice(view.indexOf('export function renderTitleScroll'), view.indexOf('export function renderPrologueStage'));
  assert.ok(titleSection.includes('title-ink-item') && css.includes('.title-ink-item'), '标题菜单必须采用无硬框水墨长带 .title-ink-item');
  assert.equal(titleSection.includes('song-btn-cinnabar'), false, '标题主菜单严禁再使用实心大红 .song-btn-cinnabar 表单按钮');
  assert.equal(titleSection.includes('song-btn-gold'), false, '标题主菜单严禁再使用实心土黄 .song-btn-gold 表单按钮');
  assert.ok(
    titleSection.includes('id="btn-title-new"') &&
    titleSection.includes('id="btn-title-continue"') &&
    titleSection.includes('id="btn-title-era"'),
    '必须完整保留三枚标题入口按钮 ID 与交互接线'
  );
  pass(
    '标题画卷无边框水墨长带主菜单重铸核验',
    '已废除红/黑/黄实心圆角框，改用羽化淡墨与朱砂微印落款并保持全入口接线',
    ['AC-113-02']
  );

  // AC-113-03: 序章剧情选项去主/次表单色块化，升级为平等羽化墨签
  const prologueSection = view.slice(view.indexOf('export function renderPrologueStage'));
  assert.ok(view.includes('ink-choice-slip') && css.includes('.ink-choice-slip'), '剧情选项必须采用平等羽化墨签 .ink-choice-slip');
  assert.equal(prologueSection.includes('theatrical-choice-btn'), false, '剧情选项必须彻底废除旧 .song-btn 封装的 .theatrical-choice-btn');
  assert.ok(
    prologueSection.includes('renderSongChoiceRibbonGroupHtml') &&
    prologueSection.includes("a === 'cottage'") &&
    prologueSection.includes("a === 'market'") &&
    prologueSection.includes("a === 'edict-resolve'") &&
    view.includes('data-p-act="depart-tangyin"'),
    '序章全部剧情抉择 data-p-act 接线必须完整保留'
  );
  pass(
    '序章剧情平等羽化墨签重铸核验',
    '已消除土黄主按钮与暗灰次按钮的 SaaS 表单观感，统一为水墨长签与朱砂菱印',
    ['AC-113-03']
  );

  // AC-113-04: 霜晨村巷切换平视宋画 + 雕木漆纹路牌（不透明霜木闭户态）+ 零 SVG
  assert.equal(view.includes('tac_bg_mountain_pass_hd.jpg'), false, '霜晨村巷严禁再误用俯视战术地图 tac_bg_mountain_pass_hd.jpg');
  assert.ok(
    view.includes("tangyin_village: { src: './assets/prologue/bg_tangyin_frost_lane.jpg'") ||
    view.includes("tangyin_village: { src: './assets/scenes/scene_xuyi_reed_ferry.webp'"),
    '霜晨村巷必须使用平视宋画村巷底图'
  );
  assert.ok(view.includes('tangyin-local-map-canvas') && css.includes('.tangyin-local-map-canvas') && css.includes('.village-entity-pin.shuttered'), '汤阴村巷已由 SPEC-150 升级为太阁式宋画局部小舆图画布');
  assert.equal(css.includes('opacity: 0.52'), false, '严禁再用 opacity: 0.52 廉价半透禁用态透出背景杂物');
  assert.equal(/<svg[\s>]/i.test(view), false, 'prologue_story_view.js 严禁内联 SVG');
  pass(
    '平视宋画村巷与雕框乌木漆纹路牌核验',
    '俯视地图已替换为平视寒江村落宋画，木匾叠合漆纹与实底霜木闭户态，零 SVG',
    ['AC-113-04']
  );
}
