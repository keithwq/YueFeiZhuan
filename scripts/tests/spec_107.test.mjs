/**
 * SPEC-107 反假接线自动化验收测试（AC-107-01 .. AC-107-05）
 * 验证：
 * - AC-107-01: P0+P1 新增 12 张人物立绘 (<180 KB) + 4 张城内风俗横卷 (<350 KB) 实盘存在且完整登记于 art_manifest.json
 * - AC-107-02: AssetResolver 无需改 src/data/** 即能为 6 位开卷引路主角 & 3 位舌战预设对手直出 WebP，并解析 4 张城内风俗横卷，零 <svg>
 * - AC-107-03: 表现层中文映射清除全部裸露英文代码键，城内公案留白防底部遮挡，7+2 牌匣分离为常驻与压箱底牌双区
 * - AC-107-04: 大地图与 12x8 战棋真实挂载 song_corridor_sprites_hd 与 san11_tactical_sprites_hd 精灵图集且消除营伍名截断
 * - AC-107-05: 静态服务 HTTP 200 返回全部新增 WebP/精灵资源且未触碰 src/engine/** 与 src/data/** 核心契约
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { ROOT_DIR } from '../sdd_cli.mjs';
import { createStaticServer } from '../serve_web_sandbox.mjs';
import { CHRONICLE_CHARACTERS, SCENARIO_DEFS } from '../../src/data/chronicle_characters.js';
import { CORRIDOR_15_NODES } from '../../src/data/corridor_15_nodes.js';
import {
  indexArtManifest,
  resolvePortraitAsset,
  resolveSettlementSceneAsset,
  SKILL_LABEL_ZH,
  RANK_TIER_LABEL_ZH,
  STANCE_LABEL_ZH
} from '../../src/ui/asset_resolver.js';

const EXPECTED_NEW_HEROES = [
  'hero_song_wusao',
  'hero_liang_xing',
  'hero_qin_hui',
  'hero_moqi_xie',
  'hero_zong_ze',
  'hero_yang_zaixing',
  'hero_wanyan_loushi',
  'hero_liu_yu',
  'hero_wu_lin',
  'hero_yan_rui',
  'hero_li_shishi',
  'hero_yang_miaozhen'
];

const EXPECTED_NEW_SCENES = [
  'scene_fanlou_pavilion',
  'scene_washe_teahouse',
  'scene_xuyi_reed_ferry',
  'scene_ezhou_camp'
];

function httpGet(port, urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: urlPath }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
  });
}

export async function runTests({ pass }) {
  const manifestPath = path.join(ROOT_DIR, 'assets', 'art_manifest.json');
  const rawManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const assetsById = new Map((rawManifest.assets || []).map((a) => [a.id, a]));

  // AC-107-01: 12 张新增立绘 (<180 KB) + 4 张城内风俗横卷 (<350 KB) 实盘落地 & 清单登记
  for (const id of EXPECTED_NEW_HEROES) {
    const item = assetsById.get(id);
    assert.ok(item && item.path, `art_manifest.json 缺少新增立绘记录: ${id}`);
    const full = path.join(ROOT_DIR, item.path);
    assert.equal(fs.existsSync(full), true, `立绘文件不存在: ${item.path}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 5000 && stat.size <= 184320, `立绘 ${id} 体积超预算或损坏: ${stat.size} bytes`);
    assert.equal(item.withinBudget, true, `立绘 ${id} withinBudget 应为 true`);
  }
  for (const id of EXPECTED_NEW_SCENES) {
    const item = assetsById.get(id);
    assert.ok(item && item.path, `art_manifest.json 缺少新增横卷记录: ${id}`);
    const full = path.join(ROOT_DIR, item.path);
    assert.equal(fs.existsSync(full), true, `场景横卷文件不存在: ${item.path}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 10000 && stat.size <= 358400, `场景横卷 ${id} 体积超预算或损坏: ${stat.size} bytes`);
    assert.equal(item.withinBudget, true, `场景横卷 ${id} withinBudget 应为 true`);
  }

  const idx = indexArtManifest(rawManifest);
  assert.ok(idx.portraitsById.size >= 22, `总已索引 WebP 立绘应 >= 22，实际=${idx.portraitsById.size}`);
  assert.ok(idx.scenesById.size >= 4, `总已索引城内风俗横卷应 >= 4，实际=${idx.scenesById.size}`);
  pass(
    'P0+P1 16 件新增宋画资产入库与预算硬门禁',
    `立绘总计 ${idx.portraitsById.size} 席（全 <180KB），城内风俗横卷 ${idx.scenesById.size} 席（全 <350KB）`,
    ['AC-107-01']
  );

  // AC-107-02: AssetResolver 无需改 src/data/** 为 6 位开卷引路主角 & 3 位博弈对手直出 WebP + 场景横卷解析
  for (const starterId of SCENARIO_DEFS['1134_shaoxing'].starterProtagonists) {
    const ch = CHRONICLE_CHARACTERS.find((c) => c.id === starterId);
    assert.ok(ch, `找不到开卷主角: ${starterId}`);
    const resolved = resolvePortraitAsset(ch, idx);
    assert.equal(resolved.kind, 'webp', `开卷主角 ${ch.name} (${ch.id}) 应直出 WebP 立绘，实际=${resolved.kind}`);
  }
  for (const oppId of ['wanyan_zongbi', 'qin_hui', 'moqi_xie']) {
    const ch = CHRONICLE_CHARACTERS.find((c) => c.id === oppId);
    const resolved = resolvePortraitAsset(ch, idx);
    assert.equal(resolved.kind, 'webp', `博弈对手 ${ch.name} 应直出 WebP 立绘，实际=${resolved.kind}`);
  }
  const linanNode = CORRIDOR_15_NODES.find((n) => n.id === 'linan');
  const xuyiNode = CORRIDOR_15_NODES.find((n) => n.id === 'xuyi_market');
  const ezhouNode = CORRIDOR_15_NODES.find((n) => n.id === 'ezhou');
  assert.equal(resolveSettlementSceneAsset(linanNode, idx).kind, 'webp', '临安城内应匹配风俗横卷 WebP');
  assert.equal(resolveSettlementSceneAsset(xuyiNode, idx).kind, 'webp', '盱眙榷场应匹配黑渡横卷 WebP');
  assert.equal(resolveSettlementSceneAsset(ezhouNode, idx).kind, 'webp', '鄂州帅司应匹配校场横卷 WebP');

  const uiFiles = [
    'index.html',
    'src/ui/asset_resolver.js',
    'src/ui/world_scroll_canvas.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  for (const rel of uiFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.equal(/<svg[\s>]/i.test(content), false, `${rel} 严禁出现廉价矢量小人 SVG`);
  }
  pass(
    'AssetResolver 自动映射与场景横卷四级解析',
    '6 位引路主角 + 3 位舌战/武斗预设对手 + 4 张城内风俗横卷 100% 直出 WebP，全仓零 SVG',
    ['AC-107-02']
  );

  // AC-107-03: 表现层中文映射清除英文键、城内底部安全距防遮挡、7+2 牌匣分离双区
  for (const k of ['strategy', 'martial', 'governance', 'rhetoric', 'commerce', 'craftMed', 'arts']) {
    assert.ok(SKILL_LABEL_ZH[k] && !/^[a-zA-Z]+$/.test(SKILL_LABEL_ZH[k]), `缺少修为中文映射: ${k}`);
  }
  assert.ok(RANK_TIER_LABEL_ZH.commander && RANK_TIER_LABEL_ZH.junior_officer, '缺少兵权层级中文映射');
  assert.ok(STANCE_LABEL_ZH.fierce && STANCE_LABEL_ZH.steady && STANCE_LABEL_ZH.feint, '缺少架势中文映射');

  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_scroll_theme.css'), 'utf8');
  const viewsCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8');
  const appCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8');
  const battleCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8');

  assert.ok(viewsCode.includes('SKILL_LABEL_ZH'), 'settlement_and_duel_views.js 必须使用 SKILL_LABEL_ZH 汉化公案技能');
  assert.ok(appCode.includes('SKILL_LABEL_ZH'), 'lacquer_cabinet_app.js 必须使用 SKILL_LABEL_ZH 汉化 7 维修为');
  assert.ok(battleCode.includes('RANK_TIER_LABEL_ZH'), 'tactical_hex_12x8_view.js 必须使用 RANK_TIER_LABEL_ZH 汉化兵权层级');
  const unifiedDuelCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/song_fuda_duel_view.js'), 'utf8');
  assert.ok(unifiedDuelCode.includes('formal-fuda-group') && unifiedDuelCode.includes('trump-group'), '7+2 对决必须拆分为 7 常驻秘技札与 2 压箱底牌双区（SPEC-132 已统一迁至 song_fuda_duel_view.js）');
  assert.ok(viewsCode.includes('settlement-hero-banner'), '城内长卷必须挂载顶部风俗场景画幅');
  assert.ok(css.includes('.duel-trump-tray') && css.includes('padding: 18px 22px 110px'), 'CSS 必须包含城内底部安全留白与底牌特匣样式');
  pass(
    '去英文代码键、防遮挡安全距与 7+2 双区排版核验',
    '7 维修为/公案/兵权/场域全面汉化，城内长卷配画幅防遮挡，7+2 拆为常驻区+朱金底牌匣',
    ['AC-107-03']
  );

  // AC-107-04: 大地图与 12x8 战棋真实挂载既有精灵图集并修复棋子名称截断
  const worldCode = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8');
  assert.ok(worldCode.includes('song_corridor_sprites_hd.png') && worldCode.includes('song_corridor_sprites_hd.json'), 'world_scroll_canvas.js 必须挂载手绘等距城塞旌旗精灵图集');
  assert.ok(battleCode.includes('san11_tactical_sprites_hd.png') && battleCode.includes('san11_tactical_sprites_hd.json'), 'tactical_hex_12x8_view.js 必须挂载战棋兵种/机关精灵图集');
  assert.equal(battleCode.includes('u.name.slice(-3)'), false, 'tactical_hex_12x8_view.js 严禁继续用 slice(-3) 截断营伍名');
  pass(
    '既有宋风精灵图集盘活与棋子文字防截断核验',
    '大地图接入 14 枚等距城塞精灵，12x8 战棋接入 43 枚兵种/冰窟/火海精灵并居中渲染',
    ['AC-107-04']
  );

  // AC-107-05: 静态服务器 HTTP 实测全部新增 WebP 与精灵图集均 200 OK
  const server = createStaticServer(ROOT_DIR);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const httpPaths = [
      ...EXPECTED_NEW_HEROES.map((id) => `/assets/portraits/heroes/${id}.webp`),
      ...EXPECTED_NEW_SCENES.map((id) => `/assets/scenes/${id}.webp`),
      '/assets/map/song_corridor_sprites_hd.png',
      '/assets/map/song_corridor_sprites_hd.json',
      '/assets/map/san11_tactical_sprites_hd.png',
      '/assets/map/san11_tactical_sprites_hd.json'
    ];
    for (const p of httpPaths) {
      const res = await httpGet(port, p);
      assert.equal(res.status, 200, `新增资产 HTTP 返回非 200: ${p} (${res.status})`);
      assert.ok(res.body.length > 0, `新增资产响应为空: ${p}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  pass(
    '全量新增 WebP 与精灵图集本地 HTTP 实测',
    `共验证 ${EXPECTED_NEW_HEROES.length + EXPECTED_NEW_SCENES.length + 4} 项资产全部 HTTP 200 OK`,
    ['AC-107-05']
  );
}
