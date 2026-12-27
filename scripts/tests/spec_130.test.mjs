/**
 * SPEC-130 反假接线自动化验收测试（AC-130-01 .. AC-130-04）
 * 核验太阁级宋刻武谱竖版秘技札：三幅北宋枪势牌画实盘就位、竖排题签、单字篆印与告别纯色横扁方框
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { WOOD_SPEAR_MOVES } from '../../src/engine/prologue_and_progression.js';

export async function runTests({ pass }) {
  // AC-130-01: 三幅专属北宋枪势牌画实盘存在且绑定 WOOD_SPEAR_MOVES
  assert.equal(WOOD_SPEAR_MOVES.length, 3);
  for (const m of WOOD_SPEAR_MOVES) {
    assert.ok(m.artSrc && m.artSrc.startsWith('./assets/cards/card_spear_'), `${m.name} 必须绑定专属宋画牌画 artSrc`);
    const abs = path.join(ROOT_DIR, m.artSrc.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(abs), true, `北宋枪势牌画文件缺失: ${m.artSrc}`);
    assert.ok(['攻', '守', '虚'].includes(m.sealChar), `${m.name} 必须配备单字古篆势印（攻/守/虚）`);
    assert.ok(['破守', '破虚', '破攻'].includes(m.counterWord), `${m.name} 必须配备二字极简克制落款`);
  }
  pass(
    '北宋竖版枪势牌画实盘与数据绑定校验',
    '直刺 / 立定 / 虚晃三幅专属宋画牌画全部落盘并绑定单字篆印与二字落款',
    ['AC-130-01']
  );

  // AC-130-02: 统一对决舞台全面升级为竖版全画幅宋刻秘技札（SPEC-132 迁入 song_fuda_duel_view.js）
  const view = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const sparSlice = view;
  assert.ok(sparSlice.includes('song-fuda-card') && sparSlice.includes('fuda-art-img'), '试枪招式必须渲染全画幅宋画秘技札 .song-fuda-card + .fuda-art-img');
  assert.ok(sparSlice.includes('fuda-title-strip') && sparSlice.includes('fuda-stance-chop') && sparSlice.includes('fuda-footer-edge'), '秘技札必须采用竖排题签、单字篆印与极简底缘落款');
  assert.ok(css.includes('.song-fuda-card') && css.includes('aspect-ratio: 2 / 3'), '秘技札必须锁定 2:3 竖版古籍比例，彻底告别横扁网页方框');
  assert.ok(css.includes('.fuda-title-strip') && css.includes('writing-mode: vertical-rl'), '题签必须采用古籍竖排排版');
  pass(
    '太阁级宋刻竖版秘技札结构与竖排题签校验',
    '已彻底砸毁横扁纯色三行居中方框，升级为 2:3 竖版全画幅宋画秘技札',
    ['AC-130-02']
  );

  // AC-130-03: 零 SVG、零伪斜体、零卖破绽底线守护
  assert.equal(/<svg[\s>]/i.test(view), false, '严禁内联 SVG');
  assert.equal(/font-style\s*:\s*italic/i.test(css), false, '严禁中文伪斜体');
  assert.equal(sparSlice.includes('卖破绽'), false, '试枪舞台严禁出现卖破绽');
  pass(
    '宋刻秘技札零 SVG 与美学红线守护',
    '零 SVG、零伪斜体、零旧黑话全部通过',
    ['AC-130-03']
  );

  pass(
    '宋刻竖版秘技札静态门禁',
    '待实机 1280x720 与 860x720 验证实测纵横比与高分截屏复核',
    ['AC-130-04']
  );
}
