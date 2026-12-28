/**
 * SPEC-150 / SPEC-151:
 * 大小地图共享宋画舆图内核（供外层《千里江山》WorldScrollCanvas 与内层町镇 LocalScrollMapCanvas 100% 同源复用）
 * - 纯函数几何样条、零碰撞熟绢题签布局、单笔飞白古道（零 setLineDash）、四时辰天光、暖金灯火与边界锁镜
 */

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

export function buildEdgeSplineAnchorsWorld(nodeA, nodeB, edge = null) {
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

export function evalCatmullRom(p0, p1, p2, p3, t) {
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
 * 沿贴合山谷/河脉/村道的多折点平滑样条采样 t ∈ [0, 1] 世界坐标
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

export function rectsOverlap(a, b, pad = 2) {
  return !(
    a.boxX + a.boxW + pad <= b.boxX ||
    b.boxX + b.boxW + pad <= a.boxX ||
    a.boxY + a.boxH + pad <= b.boxY ||
    b.boxY + b.boxH + pad <= a.boxY
  );
}

/**
 * 确定性宋画熟绢题签零碰撞布局：方位锚定消除碰撞，同时严格约束题签紧贴基座（杜绝悬空脱锚）
 */
export function computeMapLabelLayout(nodes, worldToScreenFn, measureTextWidthFn, options = {}) {
  const placed = [];
  const boxH = Number(options.boxH) || 20;
  const minBoxW = Number(options.minBoxW) || 48;
  const padX = Number(options.padX) || 20;
  const maxAnchorDist = Number(options.maxAnchorDist) || 41.5;
  const labelAnchorPrefs = options.labelAnchorPrefs || {};
  const fallbackNameFn = typeof options.resolveDisplayName === 'function'
    ? options.resolveDisplayName
    : (n) => n.displayName || n.name || n.id;

  for (const n of nodes) {
    const pos = worldToScreenFn(n.x, n.y);
    const labelText = fallbackNameFn(n);
    const boxW = Math.max(Math.ceil(measureTextWidthFn(labelText)) + padX, minBoxW);
    const anchorY = Math.min(24, Math.max(11, n.anchorOffsetY || 15));
    const pref = n.labelPref || labelAnchorPrefs[n.id] || { ox: 0, side: 'below' };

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

    const rawCandidates = [
      buildCandidate(pref.ox || 0, pref.side || 'below', 0),
      buildCandidate(0, 'below', 0),
      buildCandidate(0, 'above', 0),
      buildCandidate(-16, 'below', 0),
      buildCandidate(16, 'below', 0),
      buildCandidate(-16, 'above', 0),
      buildCandidate(16, 'above', 0),
      buildCandidate(pref.ox || 0, (pref.side || 'below') === 'above' ? 'below' : 'above', 2)
    ];
    const candidates = rawCandidates.filter((c) => c.anchorDist <= maxAnchorDist);
    const pool = candidates.length > 0 ? candidates : rawCandidates;

    let chosen = pool[0];
    for (const cand of pool) {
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
 * 绘制宋画级细笔飞白水陆古道 / 村道（严禁 ctx.setLineDash）
 */
export function drawNaturalSongPathway(ctx, nodeA, nodeB, edge, worldToScreenFn, highlighted = false) {
  const isWaterway = edge?.terrain === 'river' || edge?.terrain === 'marsh';
  const steps = 32;
  const trimStart = Number(edge?.trimStart ?? 0.09);
  const trimEnd = Number(edge?.trimEnd ?? 0.91);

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

  if (highlighted) {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const taper = Math.sin(Math.PI * ((p0.u + p1.u) * 0.5));
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(214, 174, 96, ${(0.20 + 0.36 * taper).toFixed(2)})`;
      ctx.lineWidth = 2.6 + 2.8 * taper;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = isWaterway
        ? `rgba(42, 98, 112, ${(0.36 + 0.56 * taper).toFixed(2)})`
        : `rgba(166, 50, 38, ${(0.40 + 0.54 * taper).toFixed(2)})`;
      ctx.lineWidth = 1.05 + 1.2 * taper;
      ctx.stroke();
    }
  } else if (isWaterway) {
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
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midU = (p0.u + p1.u) * 0.5;
      const taper = Math.sin(Math.PI * midU);
      const brushBreath = 0.85 + 0.2 * Math.sin(midU * Math.PI * 7);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = `rgba(82, 62, 38, ${(0.10 + 0.34 * taper).toFixed(2)})`;
      ctx.lineWidth = (0.75 + 0.65 * taper) * brushBreath;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function traceSongOctagonPlaque(ctx, x, y, w, h, cut = 4) {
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
 * 绘制宋画仿古熟绢暖宣八角折角题签 + 松烟墨宋刻楷字（SPEC-150 / SPEC-151 共享原件）
 */
export function drawSongSilkNameplate(
  ctx,
  lb,
  {
    isSelected = false,
    isHovered = false,
    isPrimary = false,
    isScorched = false,
    isClosed = false,
    fogVeil = false,
    isVolumeSealed = false,
    isWorldExit = false
  } = {}
) {
  ctx.save();
  if (isVolumeSealed || isClosed) ctx.globalAlpha = 0.72;
  else if (fogVeil) ctx.globalAlpha = 0.90;

  if (lb.anchorDist > 26) {
    ctx.beginPath();
    ctx.moveTo(lb.nodeSx, lb.nodeSy + 4);
    ctx.lineTo(lb.boxX + lb.boxW / 2, lb.boxY + lb.boxH / 2);
    ctx.strokeStyle = (isVolumeSealed || isClosed) ? 'rgba(116, 108, 96, 0.30)' : 'rgba(92, 72, 48, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  const grad = ctx.createLinearGradient(lb.boxX, lb.boxY, lb.boxX, lb.boxY + lb.boxH);
  if (isVolumeSealed || isClosed) {
    grad.addColorStop(0, 'rgba(234, 229, 219, 0.86)');
    grad.addColorStop(1, 'rgba(221, 215, 203, 0.88)');
  } else if (isSelected || isHovered || isWorldExit) {
    grad.addColorStop(0, 'rgba(248, 244, 236, 0.98)');
    grad.addColorStop(1, 'rgba(221, 231, 228, 0.97)');
  } else if (isPrimary) {
    grad.addColorStop(0, 'rgba(250, 244, 232, 0.98)');
    grad.addColorStop(1, 'rgba(240, 226, 202, 0.97)');
  } else if (isScorched) {
    grad.addColorStop(0, 'rgba(238, 226, 210, 0.94)');
    grad.addColorStop(1, 'rgba(222, 207, 186, 0.95)');
  } else if (fogVeil) {
    grad.addColorStop(0, 'rgba(237, 232, 222, 0.90)');
    grad.addColorStop(1, 'rgba(224, 218, 206, 0.92)');
  } else {
    grad.addColorStop(0, 'rgba(246, 239, 226, 0.95)');
    grad.addColorStop(1, 'rgba(233, 223, 204, 0.96)');
  }

  traceSongOctagonPlaque(ctx, lb.boxX, lb.boxY, lb.boxW, lb.boxH, 4);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = (isVolumeSealed || isClosed)
    ? 'rgba(118, 110, 98, 0.46)'
    : isSelected || isHovered
      ? '#395853'
      : isPrimary
        ? '#a63226'
        : isWorldExit
          ? '#4d706a'
          : isScorched
            ? 'rgba(166, 50, 38, 0.62)'
            : 'rgba(116, 86, 52, 0.66)';
  ctx.lineWidth = (isSelected || isHovered || isPrimary) ? 1.45 : 0.95;
  ctx.stroke();

  // 上下极细淡赭墨宋裱托线
  ctx.beginPath();
  ctx.moveTo(lb.boxX + 6, lb.boxY + 2.2);
  ctx.lineTo(lb.boxX + lb.boxW - 6, lb.boxY + 2.2);
  ctx.moveTo(lb.boxX + 6, lb.boxY + lb.boxH - 2.2);
  ctx.lineTo(lb.boxX + lb.boxW - 6, lb.boxY + lb.boxH - 2.2);
  ctx.strokeStyle = (isVolumeSealed || isClosed)
    ? 'rgba(124, 116, 104, 0.22)'
    : (isSelected || isHovered || isPrimary)
      ? 'rgba(166, 50, 38, 0.48)'
      : 'rgba(140, 98, 57, 0.30)';
  ctx.lineWidth = 0.65;
  ctx.stroke();

  ctx.fillStyle = (isVolumeSealed || isClosed)
    ? '#5c554b'
    : (isSelected || isHovered || isWorldExit)
      ? '#213733'
      : isPrimary
        ? '#5b1f18'
        : isScorched
          ? '#4a2820'
          : fogVeil
            ? '#4b453c'
            : '#2a231c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lb.labelText, lb.textX, lb.textY);
  ctx.restore();
}

/**
 * 晨曦 / 午时 / 暮色 / 子夜四时辰统一天光叠层
 */
export function drawPhaseAtmosphereOverlay(ctx, width, height, phase) {
  const overlay = {
    dawn: 'rgba(232, 198, 146, 0.10)',
    day: 'rgba(255, 250, 238, 0.02)',
    dusk: 'rgba(182, 88, 42, 0.20)',
    night: 'rgba(16, 24, 40, 0.40)'
  }[phase] || 'transparent';
  if (overlay === 'transparent') return;
  ctx.save();
  ctx.fillStyle = overlay;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/**
 * 暖金灯火光晕（用于太平繁华、子夜营业屋宇、主焦点与村貌改造点亮）
 */
export function drawWarmLanternGlow(ctx, cx, cy, phase, radius = 34) {
  const intensity = phase === 'night' ? 0.42 : phase === 'dusk' ? 0.26 : 0.14;
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy - 4, Math.max(4, radius * 0.14), cx, cy - 4, radius);
  g.addColorStop(0, `rgba(242, 194, 98, ${intensity})`);
  g.addColorStop(0.58, `rgba(224, 158, 66, ${(intensity * 0.45).toFixed(2)})`);
  g.addColorStop(1, 'rgba(224, 158, 66, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function computeMinCoverZoom(viewW, viewH, mapW, mapH, floorZoom = 0.45) {
  const w = Math.max(360, Number(viewW) || 1280);
  const h = Math.max(280, Number(viewH) || 676);
  const mw = Math.max(1, Number(mapW) || 2000);
  const mh = Math.max(1, Number(mapH) || 1400);
  return Math.ceil(Math.max(floorZoom, w / mw, h / mh) * 1000) / 1000;
}

/**
 * 全景缩小下限（contain 含宋裱绫边留白）：
 * 允许玩家在 1280×720 / 1920×1080 等任意宽屏下真正缩小纵览全幅宋画手卷，不再被 cover 锁死在偏大倍率
 */
export function computeMinOverviewZoom(viewW, viewH, mapW, mapH, floorZoom = 0.28) {
  const w = Math.max(360, Number(viewW) || 1280);
  const h = Math.max(280, Number(viewH) || 676);
  const mw = Math.max(1, Number(mapW) || 2000);
  const mh = Math.max(1, Number(mapH) || 1400);
  const contain = Math.min(w / mw, h / mh) * 0.88;
  return Math.max(floorZoom, Math.floor(contain * 1000) / 1000);
}

/**
 * 缩至全景纵览露出画卷边缘时，绘制仿古宋裱素绢双细线边框（如置画卷于古案，绝不露黑边）
 */
export function drawSongScrollMountBorder(ctx, originSx, originSy, drawW, drawH, viewW, viewH) {
  if (originSx <= 0 && originSy <= 0 && originSx + drawW >= viewW && originSy + drawH >= viewH) {
    return;
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(116, 86, 52, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(originSx - 0.5, originSy - 0.5, drawW + 1, drawH + 1);
  ctx.strokeStyle = 'rgba(140, 98, 57, 0.28)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(originSx - 5.5, originSy - 5.5, drawW + 11, drawH + 11);
  ctx.restore();
}

export function clampScrollCamera(camX, camY, zoom, viewW, viewH, mapW, mapH) {
  const w = Math.max(360, Number(viewW) || 1280);
  const h = Math.max(280, Number(viewH) || 676);
  const z = Math.max(0.2, Number(zoom) || 0.6);
  const mw = Math.max(1, Number(mapW) || 2000);
  const mh = Math.max(1, Number(mapH) || 1400);
  const halfVisW = (w / 2) / z;
  const halfVisH = (h / 2) / z;

  const clampedX = halfVisW * 2 >= mw
    ? mw / 2
    : Math.max(halfVisW, Math.min(mw - halfVisW, Number(camX) || mw / 2));
  const clampedY = halfVisH * 2 >= mh
    ? mh / 2
    : Math.max(halfVisH, Math.min(mh - halfVisH, Number(camY) || mh / 2));

  return { camX: clampedX, camY: clampedY };
}
