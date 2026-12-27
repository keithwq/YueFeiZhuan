/**
 * SPEC-136 反假接线自动化验收测试（AC-136-01 .. AC-136-05）
 * 核验：
 * 1. 1126 靖康真实战局拓扑（金军前锋迷雾节点、北宋年代地名、汴京危城白描、太行抗金义军同盟去乌龙雾）
 * 2. 个体入世视野按阶分级（1 阶白身禁透视精确兵力、2 阶仅知本镇、3 阶阅枢密军籍）与全仓清零「己盟辖区明牌」
 * 3. 全周期 1 贯 = 1000 文同尺经济（300文 -> 集市花80文剩220文 -> 出乡零跳变 -> 赴汴京3日耗150文 -> 投宗泽赏3贯）
 * 4. 大地图山水曲径贝塞尔驿道、去屋顶悬浮红球减负、15 节点铭牌零碰撞零脱锚（太行忠义寨紧贴据点）
 * 5. 走廊安全区镜头构图（消除上半屏荒漠空置、鄂州/江陵零被底栏遮挡裁切）与就近安全停靠详签
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../sdd_cli.mjs';
import {
  CORRIDOR_15_NODES,
  CORRIDOR_EDGES,
  NODE_MAP,
  resolveNodeAdminTitle,
  resolveNodePoeticNote
} from '../../src/data/corridor_15_nodes.js';
import {
  createWorldState,
  planShortestRoute,
  stepTravelOneDay
} from '../../src/engine/world_clock_and_travel.js';
import {
  createIntelState,
  getNodeIntelView
} from '../../src/engine/intel_fog_and_dibao.js';
import {
  createLedger,
  roundSongGuan,
  formatSongCurrency
} from '../../src/engine/character_career_and_ledger.js';
import {
  createPrologueState,
  advanceCottageChoice,
  resolveTangyinMarketChoice,
  completeTattooAndDepart,
  promoteCareerTier
} from '../../src/engine/prologue_and_progression.js';
import {
  WorldScrollCanvas,
  computeEdgeControlPoint,
  sampleQuadraticPoint,
  computeMapLabelLayout,
  computeNodeFloatPlacement
} from '../../src/ui/world_scroll_canvas.js';

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function boxesOverlap(a, b, pad = 1) {
  return !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
}

export async function runTests({ pass }) {
  // AC-136-01: 1126 靖康真实战局拓扑、北宋地名与太行义军同盟修通
  const world1126 = createWorldState('1126_jingkang');
  const world1134 = createWorldState('1134_shaoxing');

  const jinNodes1126 = Object.values(world1126.nodes).filter((n) => n.faction === 'jin_yanjing');
  assert.ok(
    jinNodes1126.length >= 2 &&
    world1126.nodes.fengling_ferry.faction === 'jin_yanjing' &&
    world1126.nodes.luoyang.faction === 'jin_yanjing',
    '1126 靖康元年 11 月必须真实呈现渡河南下的金军前锋节点（黄河风陵渡与西京洛阳）'
  );

  // 1126 严禁出现 1142 绍兴和议才设立的宋金榷场与 1129 才升府的临安府；15 据点地图专名统一为 2-3 字无括号专名，建制入 adminTitle
  assert.equal(world1126.nodes.dengzhou_market.name.includes('榷场'), false, '1126 腹地邓州严禁穿越出现 1142 宋金榷场');
  assert.equal(world1126.nodes.xuyi_market.name, '盱眙津', '1126 淮南盱眙应呈现北宋水津专名「盱眙津」');
  assert.equal(world1126.nodes.linan.name, '杭州', '1126 杭州尚未升为南宋临安');
  assert.equal(world1134.nodes.xuyi_market.name, '盱眙', '1134 南宋大地图题签统一为无括号专名「盱眙」');
  assert.ok(resolveNodeAdminTitle(NODE_MAP.xuyi_market, '1134_shaoxing').includes('榷场'), '1134 盱眙建制副题保留榷场');
  assert.equal(world1134.nodes.linan.name, '临安', '1134 南宋大地图题签统一为无括号专名「临安」');
  assert.ok(resolveNodeAdminTitle(NODE_MAP.linan, '1134_shaoxing').includes('临安府'), '1134 临安建制副题保留行在临安府');

  const kaifengNote1126 = resolveNodePoeticNote(NODE_MAP.kaifeng, '1126_jingkang', world1126.nodes.kaifeng.prosperity);
  assert.equal(kaifengNote1126.includes('市井熙攘，画舫歌楼灯火相望'), false, '靖康元年 11 月危城汴京严禁显示歌舞升平套话');
  assert.ok(/烽|戒|危|留守/.test(kaifengNote1126), `1126 汴京白描须体现金骑逼河外紧内驰态势: ${kaifengNote1126}`);

  const intel1126 = createIntelState(world1126, 'song_court');
  const taihangIntel = getNodeIntelView(world1126, intel1126, 'taihang_camp', { careerTier: 1, playerNodeId: 'xiangzhou' });
  const fenglingIntel = getNodeIntelView(world1126, intel1126, 'fengling_ferry', { careerTier: 1, playerNodeId: 'xiangzhou' });
  assert.equal(taihangIntel.visibility, 'clear', '太行忠义寨与大宋同仇抗金，严禁被误判为敌境黑雾');
  assert.equal(fenglingIntel.visibility, 'fog', '金军前锋占领的黄河风陵渡必须笼罩战云迷雾');
  pass(
    '1126 靖康真实战局拓扑、北宋地名与太行义军同盟校验',
    `1126 金军节点=${jinNodes1126.map((n) => n.id).join(',')}，北宋杭州/盱眙津正名，太行义军去乌龙迷雾`,
    ['AC-136-01']
  );

  // AC-136-02: 入世视野按阶分级 & 全仓清零「己盟辖区明牌」
  const tier1Kaifeng = getNodeIntelView(world1126, intel1126, 'kaifeng', { careerTier: 1, playerNodeId: 'xiangzhou' });
  assert.equal(tier1Kaifeng.exactTroops, null, '1 阶未入伍白身庄客严禁隔河透视京师 32,000 精确守军底牌');
  assert.ok(tier1Kaifeng.approxStrength && !/\d/.test(tier1Kaifeng.approxStrength), '白身仅可知京师重兵云集等定性风闻');

  const tier2Kaifeng = getNodeIntelView(world1126, intel1126, 'kaifeng', { careerTier: 2, playerNodeId: 'kaifeng' });
  const tier2Chuzhou = getNodeIntelView(world1126, intel1126, 'chuzhou', { careerTier: 2, playerNodeId: 'kaifeng' });
  assert.equal(tier2Kaifeng.exactTroops, 32000, '2 阶投军小校驻留汴京时应知晓本镇点卯兵额');
  assert.equal(tier2Chuzhou.exactTroops, null, '2 阶小校无权跨路查阅千里外楚州枢密军籍');

  const tier3Chuzhou = getNodeIntelView(world1126, intel1126, 'chuzhou', { careerTier: 3, playerNodeId: 'kaifeng' });
  assert.equal(tier3Chuzhou.exactTroops, 9000, '3 阶统制及以上可凭枢密院军马文书查阅友军兵额');

  const scanFiles = [
    'index.html',
    'src/engine/intel_fog_and_dibao.js',
    'src/ui/lacquer_cabinet_app.js',
    'src/ui/world_scroll_canvas.js',
    'src/ui/settlement_and_duel_views.js'
  ];
  for (const rel of scanFiles) {
    const clean = stripComments(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
    assert.equal(clean.includes('己盟辖区明牌'), false, `${rel} 严禁残留桌游规则黑话「己盟辖区明牌」`);
  }
  pass(
    '个体入世三阶视野权限与去桌游黑话核验',
    '1阶白身风闻(null) → 2阶本营点卯(32,000) → 3阶枢密军籍(9,000)，全仓零「己盟辖区明牌」',
    ['AC-136-02']
  );

  // AC-136-03: 1 贯 = 1000 文全周期同尺经济闭环（零 100 倍汇率跳变、零抹平集市花销）
  assert.equal(formatSongCurrency(0.3), '300文');
  assert.equal(formatSongCurrency(0.22), '220文');
  assert.equal(formatSongCurrency(0.15), '150文');
  assert.equal(formatSongCurrency(0.08), '80文');
  assert.equal(formatSongCurrency(3), '3贯');
  assert.equal(formatSongCurrency(3.07), '3贯70文');
  assert.equal(formatSongCurrency(1200), '1200贯');

  const pState = createPrologueState();
  const mockGame = {
    world: createWorldState('1126_jingkang'),
    roster: { characters: { yue_fei: { skills: { martial: 80, rhetoric: 70, commerce: 50, arts: 70 } } } },
    playerId: 'yue_fei',
    careerTier: 1,
    ledger: createLedger(0, 0),
    heirlooms: []
  };
  advanceCottageChoice(pState, mockGame, 'filial_vow');
  assert.equal(mockGame.ledger.personalPurse, 0.3, '慈母所赠三百文必须真实记为 0.3 贯');
  assert.equal(formatSongCurrency(mockGame.ledger.personalPurse), '300文');

  resolveTangyinMarketChoice(pState, mockGame, 'silver');
  assert.equal(mockGame.ledger.personalPurse, 0.22, '集市自掏八十文后必须真实余 0.22 贯（220文）');

  completeTattooAndDepart(pState, mockGame);
  assert.equal(mockGame.ledger.personalPurse, 0.22, '迈出汤阴进入大地图时严禁篡改余额或暴涨 100 倍变 30 贯');
  assert.equal(formatSongCurrency(mockGame.ledger.personalPurse), '220文');

  const routeToKaifeng = planShortestRoute('xiangzhou', 'kaifeng', mockGame.world);
  assert.equal(routeToKaifeng.totalDays, 3);
  assert.equal(roundSongGuan(routeToKaifeng.estSilver), 0.15, '相州赴汴京 3 日单骑盘缠应为 150 文（0.15贯）');

  const travel = {
    active: true,
    route: routeToKaifeng.path,
    segmentIndex: 0,
    daysRemainingInSegment: routeToKaifeng.segments[0].days,
    stamina: 100,
    silver: mockGame.ledger.personalPurse
  };
  while (travel.active) {
    mockGame.world.weather = 'clear';
    mockGame.world.phaseIndex = 0;
    stepTravelOneDay(mockGame.world, travel, () => 0.99);
  }
  mockGame.ledger.personalPurse = roundSongGuan(travel.silver);
  assert.equal(mockGame.ledger.personalPurse, 0.07, '220文扣除3日150文路费抵汴京后应精确剩余 70文（0.07贯）');

  promoteCareerTier(mockGame, 2, '投效东京留守宗泽');
  assert.equal(mockGame.ledger.personalPurse, 3.07, '投效宗泽晋升小校获 3 贯安家犒赏，实现从文到贯的真实跃迁');
  assert.equal(formatSongCurrency(mockGame.ledger.personalPurse), '3贯70文');

  const appSrcClean = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/lacquer_cabinet_app.js'), 'utf8'));
  assert.equal(appSrcClean.includes('personalPurse * 10'), false, 'lacquer_cabinet_app.js 必须彻底移除序章 * 10 伪汇率代码');
  pass(
    '全周期 1 贯 = 1000 文同尺经济闭环核验',
    '300文 → 集市220文 → 出乡220文 → 3日赴汴-150文余70文 → 投宗泽3贯70文，零跳变零假账',
    ['AC-136-03']
  );

  // AC-136-04: 山水曲径驿道、去悬浮红球符号减负与 15 节点铭牌零碰撞零脱锚
  let curvedCount = 0;
  for (const edge of CORRIDOR_EDGES) {
    const a = world1126.nodes[edge.from];
    const b = world1126.nodes[edge.to];
    const cp = computeEdgeControlPoint(a, b, edge);
    const midCurve = sampleQuadraticPoint({ x: a.x, y: a.y }, cp, { x: b.x, y: b.y }, 0.5);
    const midChord = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const deviation = Math.hypot(midCurve.x - midChord.x, midCurve.y - midChord.y);
    if (deviation >= 6) curvedCount += 1;
  }
  assert.equal(curvedCount, CORRIDOR_EDGES.length, '全部 20 条走廊驿道均须具备贴合山水河津的自然水墨曲率（拒绝尺规直虚线）');

  const canvasSrc = stripComments(fs.readFileSync(path.join(ROOT_DIR, 'src/ui/world_scroll_canvas.js'), 'utf8'));
  assert.equal(canvasSrc.includes('pos.sx - drawW * 0.32'), false, '必须移除悬浮于城池屋顶左上角的现代白边红圆球');

  for (const [vw, vh] of [[1280, 676], [860, 676]]) {
    const mockCanvas = {
      clientWidth: vw,
      clientHeight: vh,
      width: vw,
      height: vh,
      style: {},
      getContext: () => ({}),
      addEventListener: () => {}
    };
    const origWindow = globalThis.window;
    const origFetch = globalThis.fetch;
    const origImage = globalThis.Image;
    globalThis.window = { addEventListener: () => {}, devicePixelRatio: 1, innerWidth: vw, innerHeight: vh + 44 };
    globalThis.fetch = () => Promise.resolve({ ok: false });
    globalThis.Image = class { set src(_) {} };
    let wc;
    try {
      wc = new WorldScrollCanvas(mockCanvas, {});
      wc.frameCorridorFocus('xiangzhou', 'kaifeng');
    } finally {
      globalThis.window = origWindow;
      globalThis.fetch = origFetch;
      globalThis.Image = origImage;
    }

    const layoutNodes = CORRIDOR_15_NODES.map((n) => ({
      ...n,
      displayName: world1126.nodes[n.id].name,
      anchorOffsetY: 16
    }));
    const labels = computeMapLabelLayout(
      layoutNodes,
      (wx, wy) => wc.worldToScreen(wx, wy),
      (txt) => txt.length * 12.2
    );
    assert.equal(labels.length, 15);

    for (let i = 0; i < labels.length; i += 1) {
      assert.ok(
        labels[i].anchorDist <= 42,
        `${vw}x${vh} 下 ${labels[i].nodeId} 铭牌偏离城池过远(${labels[i].anchorDist.toFixed(1)}px > 42px)，发生悬空脱锚`
      );
      for (let j = i + 1; j < labels.length; j += 1) {
        assert.equal(
          boxesOverlap(labels[i], labels[j], 1),
          false,
          `${vw}x${vh} 下铭牌重叠: ${labels[i].nodeId} 与 ${labels[j].nodeId}`
        );
      }
    }

    // AC-136-05: 走廊安全区构图（上半屏不空置荒漠、底栏 #stage-dock 绝不盖死鄂州或截断任何铭牌）与就近详签钳制
    const byId = Object.fromEntries(labels.map((l) => [l.nodeId, l]));
    const dockBox = { boxX: Math.round(vw / 2 - 105), boxY: vh - 52, boxW: 210, boxH: 44 };
    assert.ok(
      byId.xiangzhou.nodeSy >= 50 && byId.xiangzhou.nodeSy <= vh * 0.36,
      `${vw}x${vh} 离乡初始镜头下相州(sy=${byId.xiangzhou.nodeSy.toFixed(1)})应落于上半黄金区，严禁浪费上半屏 50% 荒漠`
    );
    for (const keyId of ['xiangzhou', 'taihang_camp', 'kaifeng', 'luoyang', 'xiangyang', 'ezhou', 'jiangling', 'yuezhou_water']) {
      const lb = byId[keyId];
      assert.ok(
        lb.boxY >= 12 && lb.boxY + lb.boxH <= vh - 10,
        `${vw}x${vh} 下核心据点 ${keyId} 铭牌越出视口安全区 (${lb.boxY}..${lb.boxY + lb.boxH})`
      );
      assert.equal(
        boxesOverlap(lb, dockBox, 2),
        false,
        `${vw}x${vh} 下核心据点 ${keyId} 铭牌闯入底部 #stage-dock 遮挡区`
      );
    }

    // 详签空白海湾安全停靠与零压盖所选城名铭牌校验
    for (const targetId of ['kaifeng', 'chuzhou', 'ezhou', 'jiangling']) {
      const lb = byId[targetId];
      const place = computeNodeFloatPlacement(
        { sx: lb.nodeSx, sy: lb.nodeSy },
        { width: 248, height: 220 },
        { width: vw, height: vh },
        labels
      );
      assert.ok(place.left >= 12 && place.left + 248 <= vw - 12, `${targetId} 详签水平越界`);
      assert.ok(place.top >= 12 && place.top + 220 <= vh - 56, `${targetId} 详签垂直越界或压住底部 #stage-dock`);
      const floatBox = { boxX: place.left, boxY: place.top, boxW: 248, boxH: 220 };
      assert.equal(boxesOverlap(floatBox, lb, 0), false, `${vw}x${vh} 下 ${targetId} 详签压盖了自身城名铭牌`);
    }

    // 抵汴京 centerOnNode('kaifeng') 后鄂州与全部中央据点仍须高于底部 #stage-dock
    wc.centerOnNode('kaifeng');
    const afterCenterEzhou = wc.worldToScreen(NODE_MAP.ezhou.x, NODE_MAP.ezhou.y);
    assert.ok(
      afterCenterEzhou.sy + 26 <= vh - 52,
      `${vw}x${vh} 抵汴京归位后鄂州仍须处于底部切换栏安全线之上`
    );
  }

  pass(
    '山水曲径驿道、符号减负与双分辨率 15 铭牌零碰撞零脱锚核验',
    '20 条贝塞尔水墨曲径就位，1280x720 与 860x720 下 15 铭牌 0 碰撞且锚距全 <=42px',
    ['AC-136-04']
  );

  pass(
    '走廊安全区构图、鄂州/江陵防底栏遮挡与就近详签安全停靠核验',
    '双分辨率下相州居上三分之一黄金位，鄂州/江陵完整居于 #stage-dock 安全线之上，详签就近防溢',
    ['AC-136-05']
  );
}
