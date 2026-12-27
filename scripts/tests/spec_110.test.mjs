/**
 * SPEC-110 反假接线与世界内叙事门禁验收测试（AC-110-01 .. AC-110-04）
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  CORRIDOR_15_NODES,
  NODE_TYPES,
  PROSPERITY_STATES,
  PROSPERITY_POETIC_NOTES
} from '../../src/data/corridor_15_nodes.js';
import {
  CHRONICLE_CHARACTERS,
  SCENARIO_DEFS,
  resolveCharacterForScenario
} from '../../src/data/chronicle_characters.js';
import { resolveNodeVisualProfile } from '../../src/ui/world_scroll_canvas.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export async function runTests({ pass }) {
  // AC-110-01: 共享枚举 + 15 节点 × 3 兴衰态真实精灵映射全覆盖 + 零常驻解释标签
  const isoSprites = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'assets', 'map', 'song_corridor_sprites_hd.json'), 'utf8')
  );
  const validNodeTypes = new Set(Object.values(NODE_TYPES));
  const usedSprites = new Set();

  for (const node of CORRIDOR_15_NODES) {
    assert.ok(validNodeTypes.has(node.nodeType), `${node.id} 的 nodeType=${node.nodeType} 不在共享枚举 NODE_TYPES 中`);
    for (const prosperity of PROSPERITY_STATES) {
      assert.ok(PROSPERITY_POETIC_NOTES[prosperity], `缺少兴衰风物白描: ${prosperity}`);
      const profile = resolveNodeVisualProfile(node, { ...node, prosperity }, { visibility: 'fog' });
      assert.ok(isoSprites[profile.spriteKey], `${node.id}/${prosperity} 映射的精灵不存在: ${profile.spriteKey}`);
      usedSprites.add(profile.spriteKey);
      assert.equal(profile.showProsperitySubLabel, false, '大地图常驻铭牌严禁再贴第二行兴衰解释文字');
      assert.equal(profile.nameplateText.includes('·雾'), false, '迷雾据点靠水墨云雾遮隐，严禁在城名后拼·雾');
      assert.equal(profile.visualTreatment.fogVeil, true);

      if (node.nodeType === NODE_TYPES.BORDER_MARKET) {
        assert.equal(profile.spriteKey, 'suburb_market', '榷场必须映射为 suburb_market');
      } else if (node.nodeType === NODE_TYPES.STRONGHOLD_BANDIT) {
        assert.equal(profile.spriteKey, 'lm_stronghold', '山寨/水寨必须映射为 lm_stronghold');
      } else if (node.nodeType === NODE_TYPES.STRATEGIC_PASS) {
        assert.ok(profile.spriteKey === 'lm_port' || profile.spriteKey === 'lm_pass', '雄关津渡必须映射为 lm_port/lm_pass');
      } else if (node.nodeType === NODE_TYPES.PREFECTURE && prosperity === 'military_colony') {
        assert.equal(profile.spriteKey, 'city_military', '军管屯垦州镇必须映射为 city_military');
        assert.equal(profile.suburbSpriteKey, 'suburb_farm_green', '军管屯垦须配军屯绿田地景');
      } else if (node.nodeType === NODE_TYPES.PREFECTURE && prosperity === 'prosperous') {
        assert.equal(profile.spriteKey, 'city_metropolis', '太平繁华州镇必须映射为 city_metropolis');
        assert.equal(profile.suburbSpriteKey, 'suburb_farm_gold', '太平繁华须配金穗郊野地景');
      }
      if (prosperity === 'scorched') {
        assert.equal(profile.visualTreatment.isScorched, true, '焦土废墟态必须启用暗炭残烟视觉处理');
      }
    }
  }
  assert.ok(usedSprites.size >= 6, `15 节点三态应命中至少 6 种差异化等距精灵，实际=${usedSprites.size}`);
  pass(
    '共享枚举与 15×3 视觉语义真实分化校验',
    `实盘命中 ${usedSprites.size} 种差异化等距城塞精灵，零城名下解释文字与·雾后缀`,
    ['AC-110-01']
  );

  // AC-110-02: 世界内叙事零元语言门禁（Diegetic-Only 自动化词禁扫描）
  const uiFiles = [
    'index.html',
    'src/ui/world_scroll_canvas.js',
    'src/ui/settlement_and_duel_views.js',
    'src/ui/tactical_hex_12x8_view.js',
    'src/ui/lacquer_cabinet_app.js'
  ];
  const forbiddenMetaCopy = [
    '两宋入世',
    '2026 宋代立志传',
    '黄金垂直切片',
    '15 节点',
    '男女 100% 制度平权',
    '男女 100% 平权',
    '零职业隔离墙',
    '打破身死黑屏',
    '彻底淘汰机械刷手速打工',
    '3 通用底座',
    '地域独占槽',
    '封顶 ',
    '三层众创',
    '第一层 ·',
    '第二层 ·',
    '第三层 ·',
    '零依赖',
    'v1.0 存档',
    '<500 KB',
    '&lt;500 KB',
    '校验和 JSON',
    '归位肉身',
    '涌现称号',
    '体验昼夜抓包',
    '演替兴衰三态',
    '朝堂舌战同构',
    '12×8 真·正六角',
    '5-8 分钟',
    '身在此',
    '（男）',
    '（女）',
    '点览邸报迷雾',
    '点览军情行脚',
    '己盟辖区明牌'
  ];

  for (const rel of uiFiles) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    for (const term of forbiddenMetaCopy) {
      assert.equal(
        clean.includes(term),
        false,
        `玩家可见 UI 违禁词泄露：${rel} 仍包含内部/解释性元语言「${term}」`
      );
    }
  }
  const appClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  assert.equal(appClean.includes('${b.playerRankTier}'), false, '兵权提示 Toast 不得直接泄露裸英文 playerRankTier');
  const battleClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/tactical_hex_12x8_view.js'), 'utf8'));
  assert.equal(battleClean.includes('(${selectedUnit.col}, ${selectedUnit.row})'), false, '战棋侧栏严禁向玩家展示矩阵坐标 (col, row)');
  assert.equal(battleClean.includes('(${battle.battleOrder.targetHex.col},${battle.battleOrder.targetHex.row})'), false, '军令提示严禁暴露原始格坐标');
  pass(
    '世界内叙事词禁与去冗余标签自动化门禁',
    `扫描 ${uiFiles.length} 个前端文件，零 PRD/工程元语言、零裸英文枚举、零冗余解释标签`,
    ['AC-110-02']
  );

  // AC-110-03: 1126/1134 编年史动态年号印与真实官职驻地 + 全员姓名零括号备注
  assert.equal(SCENARIO_DEFS['1126_jingkang'].eraSeal, '靖康');
  assert.equal(SCENARIO_DEFS['1134_shaoxing'].eraSeal, '绍兴');
  assert.ok(SCENARIO_DEFS['1126_jingkang'].bannerTitle && SCENARIO_DEFS['1134_shaoxing'].bannerTitle);

  const yueBase = CHRONICLE_CHARACTERS.find((c) => c.id === 'yue_fei');
  const yue1126 = resolveCharacterForScenario(yueBase, '1126_jingkang');
  const yue1134 = resolveCharacterForScenario(yueBase, '1134_shaoxing');
  assert.notEqual(yue1126.initialPost.postTitle, yue1134.initialPost.postTitle, '1126 与 1134 岳飞官职必须随年代真实变化');
  assert.equal(yue1126.initialPost.postTitle.includes('制置使'), false, '1126 靖康元年岳飞绝不得挂 1134 制置使官职');
  assert.equal(yue1126.homeNodeId, 'xiangzhou', '1126 岳飞初始驻地应为相州汤阴');

  const liangBase = CHRONICLE_CHARACTERS.find((c) => c.id === 'liang_hongyu');
  const liang1126 = resolveCharacterForScenario(liangBase, '1126_jingkang');
  assert.equal(liang1126.initialPost.postTitle.includes('扬国夫人'), false, '1126 梁红玉尚未封扬国夫人');

  for (const ch of CHRONICLE_CHARACTERS) {
    assert.equal(/[（()]/.test(ch.name), false, `人物姓名夹带策划括号备注: ${ch.name}`);
  }
  pass(
    '1126/1134 编年史动态官职与全员纯净姓名校验',
    `1126 岳飞=${yue1126.initialPost.postTitle}，1134 岳飞=${yue1134.initialPost.postTitle}，40 人零括号备注`,
    ['AC-110-03']
  );

  // AC-110-04: 正式路径与 ?dev=1 双轨物理隔离 + 移除作弊瞬移斩旗
  assert.ok(appClean.includes('isDevMode') && appClean.includes("get('dev') === '1'"), '必须实现 ?dev=1 研发双轨检测');
  assert.equal(
    appClean.includes('rider.col = Math.max(0, flag.col - 1)'),
    false,
    '正式战棋严禁保留作弊瞬移骑兵到敌帅面前的演示代码'
  );
  const viewsClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/settlement_and_duel_views.js'), 'utf8'));
  assert.equal(viewsClean.includes('data-act="prosperity-cycle"'), false, '正式城内界面严禁出现手动轮切三态的调试按钮');
  pass(
    '正式主循环与 ?dev=1 研发双轨物理隔离校验',
    '已清除作弊瞬移斩旗与城内手动切三态调试按钮，全部自检入口收敛至 ?dev=1',
    ['AC-110-04']
  );
}
