/**
 * SPEC-106 / SPEC-107 / SPEC-110 / SPEC-136 / SPEC-139:
 * 2400×2000《千里江山》走廊专幅青绿绢本舆图与手绘北宋城塞牙旗渲染器
 * - 挂载 qianli_jiangshan_corridor_hd.jpg 与 32-bit 透明手绘 song_corridor_sprites_hd 图集
 * - 彻底废除 ctx.setLineDash 几何虚线：陆路绘柔化赭石双辙古驿道（自然毛笔飞白收尾），江淮汉水绘石青淡墨水波航道
 * - 彻底废除 Web 左红竖条 + 亮黄框 + 屋顶「辕/戍」汉字方块：实装宋画墨玉熟绢八角折角题签与插立城侧的手绘宋金五方牙旗、行辕大纛
 * - 支持原地点按空白绢面（位移 <= 6px）自然收合据点检视画笺
 */
import {
  CORRIDOR_15_NODES,
  CORRIDOR_EDGES,
  MAP_DIMENSIONS,
  NODE_MAP,
  NODE_TYPES,
  resolveNodeMapName
} from '../data/corridor_15_nodes.js';
import { getNodeIntelView } from '../engine/intel_fog_and_dibao.js';
import {
  getUnlockedNodeIdsForCampaign,
  isNodeUnlockedInCampaign
} from '../engine/chronicle_volume_engine.js';

const FACTION_COLORS = Object.freeze({
  song_yue: '#1e6e5c',
  song_han: '#255e82',
  song_court: '#a82d22',
  jin_yanjing: '#27547d',
  wei_qi: '#8a6f3e',
  loyalist_band: '#9a431f',
  dongting_rebels: '#4c5f4e'
});

const FACTION_BANNER_SPRITES = Object.freeze({
  song_yue: 'banner_yue',
  song_court: 'banner_song',
  song_han: 'banner_song',
  jin_yanjing: 'banner_jin',
  wei_qi: 'banner_qi',
  loyalist_band: 'banner_loyalist',
  dongting_rebels: 'banner_loyalist'
});

const LABEL_ANCHOR_PREFS = Object.freeze({
  xiangzhou: { ox: 8, side: 'below' },
  taihang_camp: { ox: -6, side: 'below' },
  kaifeng: { ox: 8, side: 'below' },
  luoyang: { ox: -4, side: 'below' },
  fengling_ferry: { ox: 0, side: 'below' },
  yingchang: { ox: 0, side: 'below' },
  dengzhou_market: { ox: -6, side: 'below' },
  xiangyang: { ox: -6, side: 'below' },
  chuzhou: { ox: 6, side: 'below' },
  xuyi_market: { ox: -8, side: 'below' },
  huangtiandang: { ox: 6, side: 'below' },
  ezhou: { ox: 4, side: 'above' },
  jiangling: { ox: -8, side: 'above' },
  yuezhou_water: { ox: -14, side: 'above' },
  linan: { ox: 0, side: 'above' }
});

/**
 * 计算连接两据点的山水曲径二次贝塞尔控制点（对无向边 A<->B 完全对称不变）
 */
export function computeEdgeControlPoint(nodeA, nodeB, edge = null) {
  const midX = (nodeA.x + nodeB.x) / 2;
  const midY = (nodeA.y + nodeB.y) / 2;
  if (edge?.curveOffset && (edge.curveOffset.dx || edge.curveOffset.dy)) {
    return {
      x: midX + (edge.curveOffset.dx || 0),
      y: midY + (edge.curveOffset.dy || 0)
    };
  }
  const [first, second] = nodeA.id <= nodeB.id ? [nodeA, nodeB] : [nodeB, nodeA];
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  return {
    x: midX + (-dy / len) * 24,
    y: midY + (dx / len) * 24
  };
}

/**
 * 在二次贝塞尔曲径上采样 t ∈ [0, 1] 的精确坐标
 */
export function sampleQuadraticPoint(p0, cp, p1, t) {
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  const mt = 1 - clamped;
  return {
    x: mt * mt * p0.x + 2 * mt * clamped * cp.x + clamped * clamped * p1.x,
    y: mt * mt * p0.y + 2 * mt * clamped * cp.y + clamped * clamped * p1.y
  };
}

function buildEdgeSplineAnchorsWorld(nodeA, nodeB, edge = null) {
  if (edge?.waypoints?.length) {
    const forward = edge.from === nodeA.id;
    const mids = (forward ? edge.waypoints : [...edge.waypoints].reverse()).map(([x, y]) => ({ x, y }));
    return [{ x: nodeA.x, y: nodeA.y }, ...mids, { x: nodeB.x, y: nodeB.y }];
  }
  const cp = computeEdgeControlPoint(nodeA, nodeB, edge);
  return [
    { x: nodeA.x, y: nodeA.y },
    sampleQuadraticPoint({ x: nodeA.x, y: nodeA.y }, cp, { x: nodeB.x, y: nodeB.y }, 0.5),
    { x: nodeB.x, y: nodeB.y }
  ];
}

function evalCatmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (
      (2 * p1.x) +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
    ),
    y: 0.5 * (
      (2 * p1.y) +
      (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
    )
  };
}

/**
 * 沿贴合山谷/河脉的多折点平滑样条采样 t ∈ [0, 1] 世界坐标（供行脚骑兵微标与古道渲染同源调用）
 */
export function sampleEdgePathPoint(nodeA, nodeB, edge, t) {
  const anchors = buildEdgeSplineAnchorsWorld(nodeA, nodeB, edge);
  const clamped = Math.max(0, Math.min(1, Number(t) || 0));
  const segCount = anchors.length - 1;
  if (segCount <= 0) return { x: nodeA.x, y: nodeA.y };
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const p0 = anchors[Math.max(0, idx - 1)];
  const p1 = anchors[idx];
  const p2 = anchors[idx + 1];
  const p3 = anchors[Math.min(anchors.length - 1, idx + 2)];
  return evalCatmullRom(p0, p1, p2, p3, localT);
}

/**
 * SPEC-140: 计算连续行脚沿多折点样条曲线的实时世界坐标与骑乘朝向（headingX: 1 朝东 / -1 朝西）
 */
export function computeContinuousTravelPoint(routeNodes, segments = null, segIndex = 0, intraSegRatio = 0) {
  if (!Array.isArray(routeNodes) || routeNodes.length < 2) {
    const single = Array.isArray(routeNodes) && routeNodes[0]
      ? (typeof routeNodes[0] === 'string' ? NODE_MAP[routeNodes[0]] : routeNodes[0])
      : null;
    return {
      wx: single?.x ?? 1145,
      wy: single?.y ?? 875,
      headingX: 1,
      segIndex: 0,
      intraSegRatio: 0,
      fromId: single?.id || null,
      toId: single?.id || null
    };
  }
  const safeSeg = Math.max(0, Math.min(routeNodes.length - 2, Number(segIndex) || 0));
  const clamped = Math.max(0, Math.min(1, Number(intraSegRatio) || 0));
  const rawA = routeNodes[safeSeg];
  const rawB = routeNodes[safeSeg + 1];
  const nodeA = typeof rawA === 'string' ? NODE_MAP[rawA] : rawA;
  const nodeB = typeof rawB === 'string' ? NODE_MAP[rawB] : rawB;
  if (!nodeA || !nodeB) {
    return {
      wx: 1145,
      wy: 875,
      headingX: 1,
      segIndex: safeSeg,
      intraSegRatio: clamped,
      fromId: null,
      toId: null
    };
  }

  const edge = CORRIDOR_EDGES.find(
    (e) => (e.from === nodeA.id && e.to === nodeB.id) || (e.from === nodeB.id && e.to === nodeA.id)
  ) || null;
  const pt = edge
    ? sampleEdgePathPoint(nodeA, nodeB, edge, clamped)
    : sampleQuadraticPoint(
        { x: nodeA.x, y: nodeA.y },
        computeEdgeControlPoint(nodeA, nodeB, null),
        { x: nodeB.x, y: nodeB.y },
        clamped
      );

  const probeT = clamped < 0.96 ? clamped + 0.03 : Math.max(0, clamped - 0.03);
  const probePt = edge
    ? sampleEdgePathPoint(nodeA, nodeB, edge, probeT)
    : sampleQuadraticPoint(
        { x: nodeA.x, y: nodeA.y },
        computeEdgeControlPoint(nodeA, nodeB, null),
        { x: nodeB.x, y: nodeB.y },
        probeT
      );
  const dx = clamped < 0.96 ? (probePt.x - pt.x) : (pt.x - probePt.x);
  const headingX = dx < -0.4 ? -1 : 1;

  return {
    wx: pt.x,
    wy: pt.y,
    headingX,
    segIndex: safeSeg,
    intraSegRatio: clamped,
    fromId: nodeA.id,
    toId: nodeB.id
  };
}

function rectsOverlap(a, b, pad = 2) {
  return !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
}

/**
 * 确定性 15 节点宋画熟绢题签布局：方位锚定消除碰撞，同时严格约束题签中心距城基 <= 41.5px（杜绝悬空脱锚）
 */
export function computeMapLabelLayout(nodes, worldToScreenFn, measureTextWidthFn) {
  const placed = [];
  const boxH = 20;

  for (const n of nodes) {
    const pos = worldToScreenFn(n.x, n.y);
    const labelText = n.displayName || resolveNodeMapName(n);
    const boxW = Math.max(Math.ceil(measureTextWidthFn(labelText)) + 20, 48);
    const anchorY = Math.min(20, Math.max(11, n.anchorOffsetY || 15));
    const pref = LABEL_ANCHOR_PREFS[n.id] || { ox: 0, side: 'below' };

    const buildCandidate = (ox, side, extraY = 0) => {
      const cy = side === 'above'
        ? pos.sy - anchorY - 9 - extraY
        : pos.sy + anchorY + 10 + extraY;
      const cx = pos.sx + ox;
      const boxX = Math.round(cx - boxW / 2);
      const boxY = Math.round(cy - boxH / 2);
      const anchorDist = Math.hypot((boxX + boxW / 2) - pos.sx, (boxY + boxH / 2) - pos.sy);
      return {
        nodeId: n.id,
        labelText,
        nodeSx: pos.sx,
        nodeSy: pos.sy,
        boxX,
        boxY,
        boxW,
        boxH,
        textX: Math.round(boxX + boxW / 2),
        textY: Math.round(boxY + boxH / 2 + 0.5),
        anchorDist
      };
    };

    const candidates = [
      buildCandidate(pref.ox, pref.side, 0),
      buildCandidate(0, 'below', 0),
      buildCandidate(0, 'above', 0),
      buildCandidate(-16, 'below', 0),
      buildCandidate(16, 'below', 0),
      buildCandidate(-16, 'above', 0),
      buildCandidate(16, 'above', 0),
      buildCandidate(pref.ox, pref.side === 'above' ? 'below' : 'above', 2)
    ].filter((c) => c.anchorDist <= 41.5);

    let chosen = candidates[0];
    for (const cand of candidates) {
      if (!placed.some((p) => rectsOverlap(cand, p, 2))) {
        chosen = cand;
        break;
      }
    }
    placed.push(chosen);
  }

  return placed;
}

/**
 * 计算据点检视宋画笺的安全停靠位置：
 * 优先停靠于右上东海云涛空白湾（零城塞遮挡），若任何可见城塞或题签落入该区域，则自动择优切换至左上/左下/右下空白海山湾，绝不压邻城或底部 #stage-dock
 */
export function computeNodeFloatPlacement(
  nodeScreenPos,
  cardSize = { width: 248, height: 224 },
  viewportSize = { width: 1280, height: 676 },
  visibleLabels = null
) {
  const cardW = cardSize.width || 248;
  const cardH = cardSize.height || 224;
  const vw = Math.max(360, viewportSize.width || 1280);
  const vh = Math.max(280, viewportSize.height || 676);
  const sidePad = 14;
  const topPad = 12;
  const bottomSafe = 58;
  const maxTop = Math.max(topPad, vh - cardH - bottomSafe);

  const candidateBays = [
    { left: Math.max(sidePad, vw - cardW - sidePad), top: topPad },
    { left: sidePad, top: Math.min(maxTop, 48) },
    { left: Math.max(sidePad, vw - cardW - sidePad), top: maxTop },
    { left: sidePad, top: maxTop }
  ];

  const countCollisions = (bay) => {
    const fBox = { boxX: bay.left, boxY: bay.top, boxW: cardW, boxH: cardH };
    let score = 0;
    const selBox = { boxX: nodeScreenPos.sx - 28, boxY: nodeScreenPos.sy - 28, boxW: 56, boxH: 64 };
    if (rectsOverlap(fBox, selBox, 6)) score += 100;

    if (Array.isArray(visibleLabels)) {
      for (const lb of visibleLabels) {
        if (lb.nodeSx < 12 || lb.nodeSx > vw - 12 || lb.nodeSy < 12 || lb.nodeSy > vh - 50) continue;
        if (rectsOverlap(fBox, lb, 4)) score += 10;
        const cBox = { boxX: lb.nodeSx - 18, boxY: lb.nodeSy - 18, boxW: 36, boxH: 36 };
        if (rectsOverlap(fBox, cBox, 4)) score += 10;
      }
    }
    return score;
  };

  let bestBay = candidateBays[0];
  let bestScore = countCollisions(bestBay);
  for (let i = 1; i < candidateBays.length; i += 1) {
    if (bestScore === 0) break;
    const sc = countCollisions(candidateBays[i]);
    if (sc < bestScore) {
      bestScore = sc;
      bestBay = candidateBays[i];
    }
  }

  return {
    left: Math.max(sidePad, Math.min(vw - cardW - sidePad, bestBay.left)),
    top: Math.max(topPad, Math.min(maxTop, bestBay.top))
  };
}

/**
 * 声明式共享枚举视觉语义映射（可独立单测，绑定 32-bit 透明手绘城塞、郊野与五方牙旗切片）
 */
export function resolveNodeVisualProfile(
  nodeDef,
  stateNode,
  intelView = { visibility: 'clear' },
  scenarioId = '1134_shaoxing'
) {
  const prosperity = stateNode?.prosperity || 'prosperous';
  const isScorched = prosperity === 'scorched';
  const isMilitary = prosperity === 'military_colony';
  const isProsperous = prosperity === 'prosperous';
  const fogVeil = intelView?.visibility === 'fog';

  let spriteKey = 'city_prefecture';
  let suburbSpriteKey = null;

  if (nodeDef.nodeType === NODE_TYPES.CAPITAL) {
    spriteKey = isScorched ? 'city_ruin' : 'city_imperial';
    suburbSpriteKey = isProsperous ? 'suburb_farm_gold' : isMilitary ? 'suburb_farm_green' : null;
  } else if (nodeDef.nodeType === NODE_TYPES.BORDER_MARKET) {
    spriteKey = 'suburb_market';
    suburbSpriteKey = isScorched ? null : 'suburb_farm_gold';
  } else if (nodeDef.nodeType === NODE_TYPES.STRONGHOLD_BANDIT) {
    spriteKey = 'lm_stronghold';
  } else if (nodeDef.nodeType === NODE_TYPES.STRATEGIC_PASS) {
    spriteKey = (nodeDef.isRiverCrossing || nodeDef.id === 'fengling_ferry' || nodeDef.id === 'huangtiandang')
      ? 'lm_port'
      : 'lm_pass';
  } else if (isScorched) {
    spriteKey = 'city_ruin';
    suburbSpriteKey = null;
  } else if (isMilitary) {
    spriteKey = 'city_military';
    suburbSpriteKey = 'suburb_farm_green';
  } else if (isProsperous) {
    spriteKey = 'city_metropolis';
    suburbSpriteKey = 'suburb_farm_gold';
  }

  const effectiveFaction = stateNode?.faction || intelView?.faction || 'song_court';
  const bannerSpriteKey = FACTION_BANNER_SPRITES[effectiveFaction] || 'banner_song';

  return {
    spriteKey,
    suburbSpriteKey,
    bannerSpriteKey,
    visualTreatment: {
      isScorched,
      isMilitary,
      isProsperous,
      fogVeil
    },
    nameplateText: resolveNodeMapName(nodeDef, scenarioId),
    showProsperitySubLabel: false
  };
}

/**
 * 绘制宋画级细笔飞白水陆路径（零 setLineDash、零悬空塑料双轨条、零横切山头蓝管）：
 * - 严格循多折点 waypoints 绕行太行山坳与真实河脉河床
 * - 常态：单缕温润细墨飞白驿径 / 极淡石青水脉细丝，两端留白渐隐入云，绝不喧宾夺主
 * - 选路高亮（onRoute）：泥金柔晕衬底 + 朱砂松烟行军笔迹
 */
function drawNaturalSongPathway(ctx, nodeA, nodeB, edge, worldToScreenFn, onRoute) {
  const isWaterway = edge.terrain === 'river' || edge.terrain === 'marsh';
  const steps = 32;
  const trimStart = 0.09;
  const trimEnd = 0.91;

  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = trimStart + ((trimEnd - trimStart) * i) / steps;
    const wPt = sampleEdgePathPoint(nodeA, nodeB, edge, t);
    const sPt = worldToScreenFn(wPt.x, wPt.y);
    pts.push({ u: i / steps, x: sPt.sx, y: sPt.sy });
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (onRoute) {
    // 选路状态：底层泥金暖晕 + 上层朱砂/石青行军墨线（两端自然收尖）
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const taper = Math.sin(Math.PI * ((p0.u + p1.u) * 0.5));
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(214, 174, 96, ${(0.18 + 0.34 * taper).toFixed(2)})`;
      ctx.lineWidth = 2.4 + 2.6 * taper;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = isWaterway
        ? `rgba(42, 98, 112, ${(0.35 + 0.55 * taper).toFixed(2)})`
        : `rgba(168, 44, 30, ${(0.38 + 0.56 * taper).toFixed(2)})`;
      ctx.lineWidth = 1.0 + 1.15 * taper;
      ctx.stroke();
    }
  } else if (isWaterway) {
    // 常态水路：底图已有工笔细勾河岸，仅沿河心轻描一缕极淡石青水脉游丝
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midU = (p0.u + p1.u) * 0.5;
      const taper = Math.sin(Math.PI * midU);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(48, 92, 104, ${(0.06 + 0.22 * taper).toFixed(2)})`;
      ctx.lineWidth = 0.7 + 0.65 * taper;
      ctx.stroke();
    }
  } else {
    // 常态陆路：工笔舆图单缕赭墨飞白细山径（随笔压微有粗细呼吸，两端渐隐入绢，彻底废除粗底条与双轨平行线）
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midU = (p0.u + p1.u) * 0.5;
      const taper = Math.sin(Math.PI * midU);
      const brushBreath = 0.85 + 0.2 * Math.sin(midU * Math.PI * 7);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(82, 62, 38, ${(0.1 + 0.34 * taper).toFixed(2)})`;
      ctx.lineWidth = (0.75 + 0.65 * taper) * brushBreath;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function traceSongOctagonPlaque(ctx, x, y, w, h, cut = 4) {
  const c = Math.min(cut, w * 0.22, h * 0.35);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

/**
 * 绘制宋画墨玉熟绢八角折角题签（零左侧彩色提醒竖条、零刺眼亮黄框）
 */
function drawSongSilkNameplate(ctx, lb, { isSelected, isHovered, isScorched, fogVeil, isVolumeSealed = false }) {
  ctx.save();
  if (isVolumeSealed) ctx.globalAlpha = 0.62;
  else if (fogVeil) ctx.globalAlpha = 0.84;

  if (lb.anchorDist > 26) {
    ctx.beginPath();
    ctx.moveTo(lb.nodeSx, lb.nodeSy + 4);
    ctx.lineTo(lb.boxX + lb.boxW / 2, lb.boxY + lb.boxH / 2);
    ctx.strokeStyle = isVolumeSealed ? 'rgba(136, 130, 118, 0.24)' : 'rgba(201, 164, 97, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  const grad = ctx.createLinearGradient(lb.boxX, lb.boxY, lb.boxX, lb.boxY + lb.boxH);
  if (isVolumeSealed) {
    grad.addColorStop(0, 'rgba(26, 26, 28, 0.78)');
    grad.addColorStop(1, 'rgba(16, 16, 18, 0.82)');
  } else if (isSelected || isHovered) {
    grad.addColorStop(0, 'rgba(42, 31, 21, 0.95)');
    grad.addColorStop(1, 'rgba(23, 17, 12, 0.96)');
  } else if (isScorched) {
    grad.addColorStop(0, 'rgba(34, 24, 20, 0.9)');
    grad.addColorStop(1, 'rgba(20, 14, 12, 0.92)');
  } else {
    grad.addColorStop(0, 'rgba(29, 24, 19, 0.88)');
    grad.addColorStop(1, 'rgba(18, 15, 12, 0.92)');
  }

  traceSongOctagonPlaque(ctx, lb.boxX, lb.boxY, lb.boxW, lb.boxH, 4);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = isVolumeSealed
    ? 'rgba(142, 136, 124, 0.38)'
    : isSelected || isHovered
      ? 'rgba(218, 180, 108, 0.92)'
      : isScorched
        ? 'rgba(166, 94, 72, 0.62)'
        : 'rgba(201, 164, 97, 0.52)';
  ctx.lineWidth = isSelected || isHovered ? 1.35 : 0.95;
  ctx.stroke();

  // 上下极细泥金暗纹托线
  ctx.beginPath();
  ctx.moveTo(lb.boxX + 6, lb.boxY + 2.2);
  ctx.lineTo(lb.boxX + lb.boxW - 6, lb.boxY + 2.2);
  ctx.moveTo(lb.boxX + 6, lb.boxY + lb.boxH - 2.2);
  ctx.lineTo(lb.boxX + lb.boxW - 6, lb.boxY + lb.boxH - 2.2);
  ctx.strokeStyle = isVolumeSealed
    ? 'rgba(148, 142, 130, 0.16)'
    : isSelected || isHovered
      ? 'rgba(226, 189, 118, 0.46)'
      : 'rgba(201, 164, 97, 0.24)';
  ctx.lineWidth = 0.65;
  ctx.stroke();

  ctx.fillStyle = isVolumeSealed ? '#a89f8f' : (fogVeil ? '#d8ceb9' : '#f4ead2');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lb.labelText, lb.textX, lb.textY);
  ctx.restore();
}

function drawSealedVolumeCloud(ctx, cx, cy, zoomScale = 1) {
  const puffs = [
    { ox: 0, oy: -4, r: 54 * zoomScale, a: 0.56 },
    { ox: -28 * zoomScale, oy: -10 * zoomScale, r: 38 * zoomScale, a: 0.46 },
    { ox: 28 * zoomScale, oy: -6 * zoomScale, r: 40 * zoomScale, a: 0.44 },
    { ox: 6 * zoomScale, oy: 12 * zoomScale, r: 36 * zoomScale, a: 0.38 }
  ];
  for (const p of puffs) {
    const grad = ctx.createRadialGradient(cx + p.ox, cy + p.oy, 4, cx + p.ox, cy + p.oy, p.r);
    grad.addColorStop(0, `rgba(216, 208, 190, ${p.a})`);
    grad.addColorStop(0.55, `rgba(176, 170, 154, ${(p.a * 0.58).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(176, 170, 154, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx + p.ox, cy + p.oy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawInkCloudFog(ctx, cx, cy) {
  const puffs = [
    { ox: 0, oy: -4, r: 44, a: 0.44 },
    { ox: -19, oy: -9, r: 30, a: 0.34 },
    { ox: 20, oy: -6, r: 32, a: 0.32 },
    { ox: 5, oy: 10, r: 28, a: 0.28 }
  ];
  for (const p of puffs) {
    const grad = ctx.createRadialGradient(cx + p.ox, cy + p.oy, 4, cx + p.ox, cy + p.oy, p.r);
    grad.addColorStop(0, `rgba(25, 29, 31, ${p.a})`);
    grad.addColorStop(0.58, `rgba(36, 42, 46, ${p.a * 0.46})`);
    grad.addColorStop(1, 'rgba(25, 29, 31, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx + p.ox, cy + p.oy, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScorchedSmokeAndEmbers(ctx, cx, cy) {
  const plumes = [
    { ox: -10, oy: -22, r: 16, a: 0.42 },
    { ox: -3, oy: -34, r: 13, a: 0.3 },
    { ox: 11, oy: -20, r: 14, a: 0.32 }
  ];
  for (const s of plumes) {
    const g = ctx.createRadialGradient(cx + s.ox, cy + s.oy, 2, cx + s.ox, cy + s.oy, s.r);
    g.addColorStop(0, `rgba(34, 26, 22, ${s.a})`);
    g.addColorStop(1, 'rgba(34, 26, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + s.ox, cy + s.oy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const embers = [
    { ox: -8, oy: -8 },
    { ox: 7, oy: -12 },
    { ox: 1, oy: -4 }
  ];
  ctx.fillStyle = 'rgba(218, 92, 40, 0.76)';
  for (const e of embers) {
    ctx.beginPath();
    ctx.arc(cx + e.ox, cy + e.oy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProsperousLanternGlow(ctx, cx, cy, phase) {
  const intensity = phase === 'night' ? 0.34 : phase === 'dusk' ? 0.24 : 0.12;
  const g = ctx.createRadialGradient(cx, cy - 4, 5, cx, cy - 4, 34);
  g.addColorStop(0, `rgba(242, 194, 98, ${intensity})`);
  g.addColorStop(0.6, `rgba(224, 158, 66, ${intensity * 0.45})`);
  g.addColorStop(1, 'rgba(224, 158, 66, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayerHeadquartersAndRider(ctx, cx, cy, drawW, drawH, zoomScale, atlasReady, isoImg, isoFrames) {
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, Math.max(22, drawW * 0.46), Math.max(10, drawH * 0.2), 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(208, 162, 78, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(184, 52, 36, 0.82)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (atlasReady && isoFrames?.banner_headquarters) {
    const hq = isoFrames.banner_headquarters;
    const hqH = Math.round(40 * zoomScale);
    const hqW = Math.round((hq.w / Math.max(1, hq.h)) * hqH);
    ctx.drawImage(
      isoImg,
      hq.x, hq.y, hq.w, hq.h,
      cx - drawW * 0.48 - hqW * 0.45,
      cy - drawH * 0.34 - hqH * 0.72,
      hqW,
      hqH
    );
  }

  if (atlasReady && isoFrames?.unit_player_cavalry) {
    const cav = isoFrames.unit_player_cavalry;
    const cavSize = Math.round(28 * zoomScale);
    ctx.drawImage(
      isoImg,
      cav.x, cav.y, cav.w, cav.h,
      cx - drawW * 0.56 - cavSize * 0.2,
      cy - cavSize * 0.45,
      cavSize,
      cavSize
    );
  }
}

function drawTransitRiderMarker(ctx, sx, sy, atlasReady, isoImg, isoFrames, marker = {}) {
  const bobPhase = Number(marker?.bobPhase) || 0;
  const headingX = marker?.headingX === -1 ? -1 : 1;
  const bobOffset = Math.abs(Math.sin(bobPhase)) * 3.6;

  // 马蹄轻扬的水墨烟尘尾迹
  ctx.save();
  for (let i = 1; i <= 3; i += 1) {
    const dustX = sx - headingX * (9 + i * 7.5);
    const dustY = sy + 6 - (i % 2) * 1.8;
    const dustR = Math.max(2.2, 6.2 - i * 1.3);
    const g = ctx.createRadialGradient(dustX, dustY, 0.5, dustX, dustY, dustR);
    g.addColorStop(0, `rgba(116, 94, 62, ${(0.34 - i * 0.08).toFixed(2)})`);
    g.addColorStop(1, 'rgba(116, 94, 62, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(dustX, dustY, dustR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(sx, sy + 7.5, 17, 7.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(218, 174, 92, 0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 36, 28, 0.88)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (atlasReady && isoFrames?.unit_player_cavalry) {
    const f = isoFrames.unit_player_cavalry;
    ctx.save();
    ctx.translate(sx, sy - bobOffset);
    ctx.scale(headingX, 1);
    ctx.drawImage(isoImg, f.x, f.y, f.w, f.h, -20, -25, 40, 40);
    ctx.restore();
  }
  ctx.restore();
}

export class WorldScrollCanvas {
  constructor(canvas, { onSelectNode, onDismissNode, onCameraChange } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelectNode = onSelectNode;
    this.onDismissNode = onDismissNode;
    this.onCameraChange = onCameraChange;

    this.mapImg = new Image();
    this.mapLoaded = false;
    this.mapImg.onload = () => {
      this.mapLoaded = true;
      if (this.lastState) this.render(this.lastState);
    };
    this.mapImg.src = './assets/map/qianli_jiangshan_corridor_hd.jpg';

    this.isoAtlasImg = new Image();
    this.isoAtlasLoaded = false;
    this.isoFrames = null;
    this.isoAtlasImg.onload = () => {
      this.isoAtlasLoaded = true;
      if (this.lastState) this.render(this.lastState);
    };
    this.isoAtlasImg.src = './assets/map/song_corridor_sprites_hd.png';
    fetch('./assets/map/song_corridor_sprites_hd.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) {
          this.isoFrames = json;
          if (this.lastState) this.render(this.lastState);
        }
      })
      .catch(() => {});

    this.camX = 1240;
    this.camY = 1085;
    this.zoom = 0.54;
    this.selectedNodeId = null;
    this.hoveredNodeId = null;
    this.highlightedRoute = [];
    this.travelProgressMarker = null;
    this.lastLabelBoxes = [];
    this.lastState = null;

    this._dragging = false;
    this._dragStart = null;
    this._moved = false;
    this._bindEvents();
  }

  _minCoverZoom() {
    const w = Math.max(360, this.canvas?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    const h = Math.max(280, this.canvas?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676));
    return Math.ceil(Math.max(0.45, w / MAP_DIMENSIONS.width, h / MAP_DIMENSIONS.height) * 1000) / 1000;
  }

  _clampCamera() {
    const w = Math.max(360, this.canvas?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    const h = Math.max(280, this.canvas?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676));
    const halfVisW = (w / 2) / this.zoom;
    const halfVisH = (h / 2) / this.zoom;
    if (halfVisW * 2 >= MAP_DIMENSIONS.width) {
      this.camX = MAP_DIMENSIONS.width / 2;
    } else {
      this.camX = Math.max(halfVisW, Math.min(MAP_DIMENSIONS.width - halfVisW, this.camX));
    }
    if (halfVisH * 2 >= MAP_DIMENSIONS.height) {
      this.camY = MAP_DIMENSIONS.height / 2;
    } else {
      this.camY = Math.max(halfVisH, Math.min(MAP_DIMENSIONS.height - halfVisH, this.camY));
    }
  }

  _hitTestNode(sx, sy) {
    const { wx, wy } = this.screenToWorld(sx, sy);
    let nearest = null;
    let bestDist = Math.max(38, 36 / this.zoom);
    for (const n of CORRIDOR_15_NODES) {
      const d = Math.hypot(n.x - wx, n.y - wy);
      if (d < bestDist) {
        bestDist = d;
        nearest = n;
      }
    }
    return nearest;
  }

  _bindEvents() {
    this.canvas.addEventListener('mousedown', (e) => {
      this._dragging = true;
      this._moved = false;
      this._dragStart = { x: e.clientX, y: e.clientY, camX: this.camX, camY: this.camY };
    });

    window.addEventListener('mousemove', (e) => {
      if (this._dragging && this._dragStart) {
        const dx = e.clientX - this._dragStart.x;
        const dy = e.clientY - this._dragStart.y;
        if (Math.hypot(dx, dy) > 6) this._moved = true;
        if (this._moved) {
          this.camX = this._dragStart.camX - dx / this.zoom;
          this.camY = this._dragStart.camY - dy / this.zoom;
          this._clampCamera();
          if (this.lastState) this.render(this.lastState);
          this.onCameraChange?.();
        }
        return;
      }

      if (!this.lastState) return;
      const rect = this.canvas.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        if (this.hoveredNodeId) {
          this.hoveredNodeId = null;
          this.canvas.style.cursor = 'grab';
          this.render(this.lastState);
        }
        return;
      }
      const hit = this._hitTestNode(e.clientX - rect.left, e.clientY - rect.top);
      const nextId = hit ? hit.id : null;
      if (nextId !== this.hoveredNodeId) {
        this.hoveredNodeId = nextId;
        this.canvas.style.cursor = nextId ? 'pointer' : 'grab';
        this.render(this.lastState);
      }
    });

    window.addEventListener('mouseup', () => {
      this._dragging = false;
    });

    this.canvas.addEventListener('click', (e) => {
      if (this._moved || !this.lastState) return;
      const rect = this.canvas.getBoundingClientRect();
      const nearest = this._hitTestNode(e.clientX - rect.left, e.clientY - rect.top);
      if (nearest) {
        this.selectedNodeId = nearest.id;
        this.onSelectNode?.(nearest.id);
        this.render(this.lastState);
      } else if (this.selectedNodeId) {
        this.selectedNodeId = null;
        this.highlightedRoute = [];
        this.onDismissNode?.();
        this.render(this.lastState);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.adjustZoom(e.deltaY < 0 ? 0.14 : -0.14);
    }, { passive: false });
  }

  adjustZoom(delta) {
    const minZ = this._minCoverZoom();
    this.zoom = Math.max(minZ, Math.min(2.1, Number((this.zoom + delta).toFixed(3))));
    this._clampCamera();
    if (this.lastState) this.render(this.lastState);
    this.onCameraChange?.();
  }

  /**
   * 按当前视口尺寸对焦整个「两京一江汉—淮海江南」15 据点走廊全景，同时为右上检视画笺留出东海云涛空白湾
   */
  frameCorridorFocus(primaryNodeId = 'xiangzhou', secondaryNodeId = 'kaifeng') {
    const w = Math.max(360, this.canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    const h = Math.max(320, this.canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676));

    const xs = CORRIDOR_15_NODES.map((n) => n.x);
    const ys = CORRIDOR_15_NODES.map((n) => n.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const isNarrowViewport = w < 1080;
    const minCover = this._minCoverZoom();
    const fitZoomX = (w - (isNarrowViewport ? 120 : 220)) / Math.max(1, maxX - minX);
    const fitZoomY = (h - (isNarrowViewport ? 116 : 34)) / Math.max(1, maxY - minY);
    this.zoom = Number(Math.max(minCover, Math.min(1.05, fitZoomX, fitZoomY)).toFixed(3));

    const pNode = CORRIDOR_15_NODES.find((n) => n.id === primaryNodeId);
    const sNode = CORRIDOR_15_NODES.find((n) => n.id === secondaryNodeId);
    const baseMidX = (minX + maxX) / 2;
    const baseMidY = (minY + maxY) / 2 + (isNarrowViewport ? 10 : -6);

    if (pNode && !isNarrowViewport) {
      const focusX = sNode ? (pNode.x + sNode.x) / 2 : pNode.x;
      this.camX = Math.round(baseMidX * 0.92 + focusX * 0.08);
    } else {
      this.camX = Math.round(baseMidX);
    }
    this.camY = Math.round(baseMidY);
    this._clampCamera();

    if (this.lastState) this.render(this.lastState);
    this.onCameraChange?.();
  }

  /**
   * SPEC-140: 本传分卷聚焦（卷一居中特写北岸 4 核心据点，同时下方自然露出云雾封卷的洛阳/颍昌）
   */
  frameVolumeFocus(gameState) {
    const unlockedIds = getUnlockedNodeIdsForCampaign(gameState);
    if (!unlockedIds.length || unlockedIds.length >= CORRIDOR_15_NODES.length) {
      this.frameCorridorFocus('xiangzhou', 'kaifeng');
      return;
    }
    const unlockedNodes = CORRIDOR_15_NODES.filter((n) => unlockedIds.includes(n.id));
    const w = Math.max(360, this.canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    const h = Math.max(320, this.canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676));
    const minX = Math.min(...unlockedNodes.map((n) => n.x));
    const maxX = Math.max(...unlockedNodes.map((n) => n.x));
    const minY = Math.min(...unlockedNodes.map((n) => n.y));
    const maxY = Math.max(...unlockedNodes.map((n) => n.y));
    const spanX = Math.max(520, maxX - minX + 340);
    const spanY = Math.max(460, maxY - minY + 340);
    const minCover = this._minCoverZoom();
    this.zoom = Number(Math.max(minCover, Math.min(0.92, (w - 180) / spanX, (h - 120) / spanY)).toFixed(3));
    this.camX = Math.round((minX + maxX) / 2 + (w >= 1080 ? 90 : 20));
    this.camY = Math.round((minY + maxY) / 2 + 85);
    this._clampCamera();
    if (this.lastState) this.render(this.lastState);
    this.onCameraChange?.();
  }

  centerOnNode(nodeId) {
    const n = CORRIDOR_15_NODES.find((x) => x.id === nodeId);
    if (!n) return;
    if (this.zoom <= 0.62) {
      this.camX = Math.round(1280 * 0.82 + n.x * 0.18);
      this.camY = Math.max(1085, Math.round(1085 * 0.85 + n.y * 0.15));
    } else {
      this.camX = n.x;
      this.camY = n.y + 18;
    }
    this._clampCamera();
    if (this.lastState) this.render(this.lastState);
    this.onCameraChange?.();
  }

  setHighlightedRoute(pathIds = []) {
    this.highlightedRoute = pathIds;
    if (this.lastState) this.render(this.lastState);
  }

  setTravelProgressMarker(marker = null) {
    this.travelProgressMarker = marker;
    if (this.lastState) this.render(this.lastState);
  }

  gentleFollowWorldPoint(wx, wy, lerpFactor = 0.06) {
    const k = Math.max(0.01, Math.min(0.25, Number(lerpFactor) || 0.06));
    this.camX += (wx - this.camX) * k;
    this.camY += (wy - this.camY) * k;
    this._clampCamera();
  }

  worldToScreen(wx, wy) {
    const w = this.canvas.clientWidth || 1280;
    const h = this.canvas.clientHeight || 676;
    return {
      sx: (wx - this.camX) * this.zoom + w / 2,
      sy: (wy - this.camY) * this.zoom + h / 2
    };
  }

  screenToWorld(sx, sy) {
    const w = this.canvas.clientWidth || 1280;
    const h = this.canvas.clientHeight || 676;
    return {
      wx: (sx - w / 2) / this.zoom + this.camX,
      wy: (sy - h / 2) / this.zoom + this.camY
    };
  }

  render(gameState) {
    this.lastState = gameState;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const w = Math.max(300, this.canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280));
    const h = Math.max(240, this.canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }

    this._clampCamera();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#e7d9bc';
    ctx.fillRect(0, 0, w, h);

    if (this.mapLoaded) {
      const origin = this.worldToScreen(0, 0);
      ctx.drawImage(
        this.mapImg,
        origin.sx,
        origin.sy,
        MAP_DIMENSIONS.width * this.zoom,
        MAP_DIMENSIONS.height * this.zoom
      );
    }

    const phaseOverlay = {
      dawn: 'rgba(232, 198, 146, 0.1)',
      day: 'rgba(255, 250, 238, 0.02)',
      dusk: 'rgba(182, 88, 42, 0.2)',
      night: 'rgba(16, 24, 40, 0.4)'
    }[gameState.world.phase] || 'transparent';
    ctx.fillStyle = phaseOverlay;
    ctx.fillRect(0, 0, w, h);

    // 第一层（L1）：循山谷河脉多折点蜿蜒的细笔赭墨飞白驿径与石青水脉游丝（零 setLineDash）
    for (const e of CORRIDOR_EDGES) {
      const a = gameState.world.nodes[e.from];
      const b = gameState.world.nodes[e.to];
      if (!a || !b) continue;
      const edgeSealed = !isNodeUnlockedInCampaign(gameState, e.from).unlocked || !isNodeUnlockedInCampaign(gameState, e.to).unlocked;

      const onRoute =
        !edgeSealed &&
        this.highlightedRoute.length >= 2 &&
        this.highlightedRoute.some((id, idx) =>
          (id === e.from && this.highlightedRoute[idx + 1] === e.to) ||
          (id === e.to && this.highlightedRoute[idx + 1] === e.from)
        );

      if (edgeSealed) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        drawNaturalSongPathway(ctx, a, b, e, (wx, wy) => this.worldToScreen(wx, wy), false);
        ctx.restore();
      } else {
        drawNaturalSongPathway(ctx, a, b, e, (wx, wy) => this.worldToScreen(wx, wy), onRoute);
      }
    }

    const spriteReady = this.isoAtlasLoaded && this.isoFrames;
    const zoomScale = Math.min(1.42, Math.max(0.76, 0.56 + this.zoom * 0.48));
    const scenarioId = gameState.scenarioId || gameState.world?.scenarioId || '1134_shaoxing';
    const renderedNodeMeta = [];

    // 第二层（L2）：手绘北宋立体城塞、郊野、插立五方牙旗与行辕大纛
    for (const n of CORRIDOR_15_NODES) {
      const stateNode = gameState.world.nodes[n.id];
      const lockInfo = isNodeUnlockedInCampaign(gameState, n.id);
      const isVolumeSealed = !lockInfo.unlocked;
      const intelView = getNodeIntelView(gameState.world, gameState.intel, n.id, {
        careerTier: gameState.careerTier,
        playerNodeId: gameState.world.playerLocation.nodeId
      });
      const profile = resolveNodeVisualProfile(n, stateNode, intelView, scenarioId);
      const pos = this.worldToScreen(n.x, n.y);
      const isPlayerHere = gameState.world.playerLocation.nodeId === n.id;
      const isSelected = this.selectedNodeId === n.id;
      const isHovered = this.hoveredNodeId === n.id;
      const factionColor = FACTION_COLORS[stateNode.faction] || '#5b4d3c';

      if (!isVolumeSealed && profile.visualTreatment.isProsperous && !profile.visualTreatment.fogVeil) {
        drawProsperousLanternGlow(ctx, pos.sx, pos.sy, gameState.world.phase);
      }

      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.ellipse(pos.sx, pos.sy + 5, isSelected ? 28 : 24, isSelected ? 12 : 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = isVolumeSealed
          ? 'rgba(168, 162, 148, 0.22)'
          : (isSelected ? 'rgba(218, 176, 98, 0.28)' : 'rgba(226, 196, 136, 0.18)');
        ctx.fill();
        ctx.strokeStyle = isVolumeSealed
          ? 'rgba(182, 174, 158, 0.65)'
          : (isSelected ? 'rgba(222, 184, 112, 0.92)' : 'rgba(216, 180, 114, 0.68)');
        ctx.lineWidth = isSelected ? 1.8 : 1.2;
        ctx.stroke();
      }

      // 仅在近景放大 (>=1.0x) 时于城外平畴退后轻绘农田地景，杜绝远景小菱形叠压城墙
      if (!isVolumeSealed && this.zoom >= 1.0 && spriteReady && profile.suburbSpriteKey && this.isoFrames[profile.suburbSpriteKey]) {
        const sf = this.isoFrames[profile.suburbSpriteKey];
        const targetSubW = 36 * zoomScale;
        const targetSubH = (sf.h / Math.max(1, sf.w)) * targetSubW;
        ctx.save();
        ctx.globalAlpha = profile.visualTreatment.fogVeil ? 0.38 : 0.74;
        ctx.drawImage(
          this.isoAtlasImg,
          sf.x, sf.y, sf.w, sf.h,
          pos.sx - targetSubW * 1.18,
          pos.sy + targetSubH * 0.04,
          targetSubW,
          targetSubH
        );
        ctx.restore();
      }

      const frame = spriteReady ? this.isoFrames[profile.spriteKey] : null;
      let anchorOffsetY = 14;
      let drawW = 48 * zoomScale;
      let drawH = 38 * zoomScale;

      if (frame) {
        const baseTargetW = n.nodeType === NODE_TYPES.CAPITAL ? 64 : 52;
        drawW = baseTargetW * zoomScale;
        drawH = (frame.h / Math.max(1, frame.w)) * drawW;

        // 熟绢山岚/泥土柔和接地底晕（让城塞与古绢山河自然生长融合，消除贴纸切边感）
        const baseGrad = ctx.createRadialGradient(
          pos.sx, pos.sy + drawH * 0.1, drawW * 0.08,
          pos.sx, pos.sy + drawH * 0.1, drawW * 0.56
        );
        baseGrad.addColorStop(0, 'rgba(84, 68, 42, 0.32)');
        baseGrad.addColorStop(0.58, 'rgba(132, 114, 78, 0.16)');
        baseGrad.addColorStop(1, 'rgba(164, 148, 108, 0)');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.ellipse(pos.sx, pos.sy + drawH * 0.12, drawW * 0.54, drawH * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        if (isVolumeSealed) {
          ctx.globalAlpha = 0.34;
        } else if (profile.visualTreatment.fogVeil) {
          ctx.globalAlpha = 0.74;
        }
        ctx.drawImage(
          this.isoAtlasImg,
          frame.x, frame.y, frame.w, frame.h,
          pos.sx - drawW / 2,
          pos.sy - drawH * 0.58,
          drawW,
          drawH
        );
        ctx.restore();

        // 山寨与江津基座轻笼一缕古绢山岚水雾，掩去底部切边
        if (n.nodeType === NODE_TYPES.STRONGHOLD_BANDIT || n.nodeType === NODE_TYPES.STRATEGIC_PASS) {
          const mistGrad = ctx.createRadialGradient(
            pos.sx - drawW * 0.12, pos.sy + drawH * 0.2, 2,
            pos.sx, pos.sy + drawH * 0.2, drawW * 0.5
          );
          mistGrad.addColorStop(0, 'rgba(196, 186, 148, 0.28)');
          mistGrad.addColorStop(0.65, 'rgba(192, 182, 144, 0.12)');
          mistGrad.addColorStop(1, 'rgba(192, 182, 144, 0)');
          ctx.fillStyle = mistGrad;
          ctx.beginPath();
          ctx.ellipse(pos.sx, pos.sy + drawH * 0.2, drawW * 0.48, drawH * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        anchorOffsetY = Math.min(20, Math.max(12, Math.round(drawH * 0.26)));
      } else {
        const radius = n.nodeType === NODE_TYPES.CAPITAL ? 11 : 8.5;
        ctx.save();
        if (isVolumeSealed) ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = profile.visualTreatment.isScorched ? '#4b3f37' : factionColor;
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.2 : 1.4;
        ctx.strokeStyle = '#e8d7b4';
        ctx.stroke();
        ctx.restore();
        anchorOffsetY = radius + 4;
      }

      // 城侧插立手绘阵营牙旗（替代旧左红竖条与屋顶汉字贴片）
      if (!isVolumeSealed && spriteReady && profile.bannerSpriteKey && this.isoFrames[profile.bannerSpriteKey]) {
        const bf = this.isoFrames[profile.bannerSpriteKey];
        const bH = Math.round((n.nodeType === NODE_TYPES.CAPITAL ? 36 : 32) * zoomScale);
        const bW = Math.round((bf.w / Math.max(1, bf.h)) * bH);
        ctx.save();
        if (profile.visualTreatment.fogVeil) ctx.globalAlpha = 0.62;
        ctx.drawImage(
          this.isoAtlasImg,
          bf.x, bf.y, bf.w, bf.h,
          pos.sx + drawW * 0.28,
          pos.sy - drawH * 0.36 - bH * 0.72,
          bW,
          bH
        );
        ctx.restore();
      }

      if (!isVolumeSealed && isPlayerHere && !this.travelProgressMarker) {
        drawPlayerHeadquartersAndRider(ctx, pos.sx, pos.sy, drawW, drawH, zoomScale, spriteReady, this.isoAtlasImg, this.isoFrames);
      }

      if (!isVolumeSealed && profile.visualTreatment.isScorched) {
        drawScorchedSmokeAndEmbers(ctx, pos.sx, pos.sy);
      }

      if (isVolumeSealed) {
        drawSealedVolumeCloud(ctx, pos.sx, pos.sy, zoomScale);
      } else if (profile.visualTreatment.fogVeil) {
        drawInkCloudFog(ctx, pos.sx, pos.sy);
      }

      renderedNodeMeta.push({
        ...n,
        displayName: profile.nameplateText,
        anchorOffsetY,
        profile,
        isSelected,
        isHovered,
        isVolumeSealed
      });
    }

    // 第三层：零碰撞、紧贴城基的宋画墨玉熟绢八角折角题签
    ctx.font = 'bold 12.5px "Songti SC", "Noto Serif SC", serif';
    const labelBoxes = computeMapLabelLayout(
      renderedNodeMeta,
      (wx, wy) => this.worldToScreen(wx, wy),
      (txt) => ctx.measureText(txt).width
    );
    this.lastLabelBoxes = labelBoxes;

    const metaById = Object.fromEntries(renderedNodeMeta.map((m) => [m.id, m]));
    for (const lb of labelBoxes) {
      const m = metaById[lb.nodeId];
      drawSongSilkNameplate(ctx, lb, {
        isSelected: m.isSelected,
        isHovered: m.isHovered,
        isScorched: m.profile.visualTreatment.isScorched,
        fogVeil: m.profile.visualTreatment.fogVeil,
        isVolumeSealed: m.isVolumeSealed
      });
    }

    if (this.travelProgressMarker) {
      const tp = this.worldToScreen(this.travelProgressMarker.wx, this.travelProgressMarker.wy);
      drawTransitRiderMarker(ctx, tp.sx, tp.sy, spriteReady, this.isoAtlasImg, this.isoFrames, this.travelProgressMarker);
    }

    ctx.restore();
  }
}
