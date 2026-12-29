/**
 * SPEC-150: 通用数据驱动《太阁立志传》式局部小舆图画布引擎（LocalScrollMapCanvas）
 * - 与外层 WorldScrollCanvas 100% 共享 song_scroll_map_core.js 几何/飞白路网/熟绢题签/天光/镜头边界
 * - 支持左键拖拽平移、滚轮缩放、空白绢面单击回调、悬停路线暖金高亮、点击地标沿村道平滑步行入室
 * - 严格管理事件与 rAF 生命周期，提供 destroy() 杜绝切屏泄漏
 */
import {
  clampScrollCamera,
  computeMapLabelLayout,
  computeMinCoverZoom,
  computeMinOverviewZoom,
  drawNaturalSongPathway,
  drawPhaseAtmosphereOverlay,
  drawSongScrollMountBorder,
  drawSongSilkNameplate,
  drawWarmLanternGlow,
  sampleEdgePathPoint
} from './song_scroll_map_core.js';

function drawTravelerFootMarker(ctx, sx, sy, { walking = false, bobPhase = 0, headingX = 1, spriteImg = null } = {}) {
  const bob = walking ? Math.abs(Math.sin(bobPhase)) * 4.2 : 0;
  ctx.save();

  if (walking) {
    for (let i = 1; i <= 2; i += 1) {
      const dx = sx - headingX * (10 + i * 7);
      const dy = sy + 8 - (i % 2) * 1.4;
      const r = Math.max(2.6, 5.8 - i * 1.2);
      const g = ctx.createRadialGradient(dx, dy, 0.5, dx, dy, r);
      g.addColorStop(0, `rgba(128, 102, 66, ${(0.30 - i * 0.08).toFixed(2)})`);
      g.addColorStop(1, 'rgba(128, 102, 66, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(dx - r, dy - r, r * 2, r * 2);
    }
  }

  // 柔和熟绢泥金接地墨晕（彻底废除生硬红描边椭圆圈与红圆圈文字假冒图标）
  const footGrad = ctx.createRadialGradient(sx, sy + 8, 2, sx, sy + 8, 22);
  footGrad.addColorStop(0, 'rgba(104, 78, 46, 0.34)');
  footGrad.addColorStop(0.55, 'rgba(208, 166, 86, 0.20)');
  footGrad.addColorStop(1, 'rgba(208, 166, 86, 0)');
  ctx.fillStyle = footGrad;
  ctx.fillRect(sx - 22, sy - 14, 44, 44);

  if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
    const drawH = 66;
    const drawW = Math.round((spriteImg.naturalWidth / Math.max(1, spriteImg.naturalHeight)) * drawH);
    ctx.translate(sx, sy + 10 - bob);
    ctx.scale(headingX < 0 ? -1 : 1, 1);
    ctx.shadowColor = 'rgba(42, 35, 28, 0.42)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(spriteImg, -drawW * 0.5, -drawH, drawW, drawH);
  }
  ctx.restore();
}

export class LocalScrollMapCanvas {
  constructor(
    canvas,
    {
      mapDimensions = { width: 2000, height: 1400 },
      mapImageSrc = './assets/map/tangyin_town_map_hd.jpg',
      nodes = [],
      edges = [],
      findPathFn = null,
      onActivateNode = null,
      onHoverNode = null,
      onDismiss = null,
      onCameraChange = null
    } = {}
  ) {
    this.canvas = canvas;
    this.ctx = canvas?.getContext ? canvas.getContext('2d') : null;
    this.mapDimensions = mapDimensions;
    this.nodes = nodes;
    this.nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
    this.edges = edges;
    this.findPathFn = findPathFn || ((a, b) => (a === b ? [a] : [a, b]));
    this.onActivateNode = onActivateNode;
    this.onHoverNode = onHoverNode;
    this.onDismiss = onDismiss;
    this.onCameraChange = onCameraChange;

    this.mapLoaded = false;
    this.mapImg = null;
    this.travelerImg = null;
    if (typeof Image !== 'undefined') {
      if (mapImageSrc) {
        this.mapImg = new Image();
        this.mapImg.onload = () => {
          this.mapLoaded = true;
          if (this.lastViewModel) this.render(this.lastViewModel);
        };
        this.mapImg.src = mapImageSrc;
      }
      this.travelerImg = new Image();
      this.travelerImg.onload = () => {
        if (this.lastViewModel) this.render(this.lastViewModel);
      };
      this.travelerImg.src = './assets/map/sprite_song_traveler.png';
    }

    this.camX = mapDimensions.width / 2;
    this.camY = mapDimensions.height / 2;
    this.zoom = 0.68;
    this.currentNodeId = nodes[0]?.id || 'cottage';
    this.hoveredNodeId = null;
    this.selectedNodeId = null;
    this.highlightedRoute = [];
    this.lastLabelBoxes = [];
    this.lastViewModel = null;

    this._walkRafId = null;
    this._walkMarker = null;
    this._dragging = false;
    this._dragStart = null;
    this._moved = false;
    this._destroyed = false;

    this._onMouseDown = (e) => this._handleMouseDown(e);
    this._onMouseMove = (e) => this._handleMouseMove(e);
    this._onMouseUp = () => this._handleMouseUp();
    this._onClick = (e) => this._handleClick(e);
    this._onWheel = (e) => this._handleWheel(e);

    this._bindEvents();
  }

  _viewportSize() {
    const w = Math.max(
      360,
      this.canvas?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280)
    );
    const h = Math.max(
      280,
      this.canvas?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 44 : 676)
    );
    return { w, h };
  }

  _minCoverZoom() {
    const { w, h } = this._viewportSize();
    return computeMinCoverZoom(w, h, this.mapDimensions.width, this.mapDimensions.height, 0.45);
  }

  _minOverviewZoom() {
    const { w, h } = this._viewportSize();
    return computeMinOverviewZoom(w, h, this.mapDimensions.width, this.mapDimensions.height, 0.34);
  }

  _clampCamera() {
    const { w, h } = this._viewportSize();
    const clamped = clampScrollCamera(
      this.camX,
      this.camY,
      this.zoom,
      w,
      h,
      this.mapDimensions.width,
      this.mapDimensions.height
    );
    this.camX = clamped.camX;
    this.camY = clamped.camY;
  }

  worldToScreen(wx, wy) {
    const { w, h } = this._viewportSize();
    return {
      sx: (wx - this.camX) * this.zoom + w / 2,
      sy: (wy - this.camY) * this.zoom + h / 2
    };
  }

  screenToWorld(sx, sy) {
    const { w, h } = this._viewportSize();
    return {
      wx: (sx - w / 2) / this.zoom + this.camX,
      wy: (sy - h / 2) / this.zoom + this.camY
    };
  }

  _visibleNodes(viewModel = this.lastViewModel) {
    const allow = viewModel?.visibleNodeIds;
    if (Array.isArray(allow) && allow.length > 0) {
      const set = new Set(allow);
      return this.nodes.filter((n) => set.has(n.id));
    }
    return this.nodes;
  }

  _hitTestNode(sx, sy) {
    const vis = this._visibleNodes();
    const visSet = new Set(vis.map((n) => n.id));

    // 先命中题签文字框（方便玩家直点题签即入室）
    for (const lb of this.lastLabelBoxes || []) {
      if (!visSet.has(lb.nodeId)) continue;
      if (
        sx >= lb.boxX - 4 &&
        sx <= lb.boxX + lb.boxW + 4 &&
        sy >= lb.boxY - 4 &&
        sy <= lb.boxY + lb.boxH + 4
      ) {
        return this.nodeMap[lb.nodeId] || null;
      }
    }

    // 再命中院落本体半径
    const { wx, wy } = this.screenToWorld(sx, sy);
    let nearest = null;
    let bestDist = Infinity;
    for (const n of vis) {
      const hitR = Math.max(n.hitRadius || 76, 52 / Math.max(0.35, this.zoom));
      const d = Math.hypot(n.x - wx, n.y - wy);
      if (d <= hitR && d < bestDist) {
        bestDist = d;
        nearest = n;
      }
    }
    return nearest;
  }

  _bindEvents() {
    if (!this.canvas?.addEventListener) return;
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    this.canvas.addEventListener('click', this._onClick);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('mouseup', this._onMouseUp);
    }
  }

  _handleMouseDown(e) {
    if (this._destroyed) return;
    this._dragging = true;
    this._moved = false;
    this._dragStart = { x: e.clientX, y: e.clientY, camX: this.camX, camY: this.camY };
  }

  _handleMouseMove(e) {
    if (this._destroyed) return;
    if (this._dragging && this._dragStart) {
      const dx = e.clientX - this._dragStart.x;
      const dy = e.clientY - this._dragStart.y;
      if (Math.hypot(dx, dy) > 6) this._moved = true;
      if (this._moved) {
        this.camX = this._dragStart.camX - dx / this.zoom;
        this.camY = this._dragStart.camY - dy / this.zoom;
        this._clampCamera();
        if (this.lastViewModel) this.render(this.lastViewModel);
        this.onCameraChange?.();
      }
      return;
    }

    if (!this.lastViewModel || !this.canvas?.getBoundingClientRect) return;
    const rect = this.canvas.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      if (this.hoveredNodeId) {
        this.hoveredNodeId = null;
        if (!this._walkRafId) this.highlightedRoute = [];
        if (this.canvas.style) this.canvas.style.cursor = 'grab';
        this.onHoverNode?.(null);
        this.render(this.lastViewModel);
      }
      return;
    }

    const hit = this._hitTestNode(e.clientX - rect.left, e.clientY - rect.top);
    const nextId = hit ? hit.id : null;
    if (nextId !== this.hoveredNodeId) {
      this.hoveredNodeId = nextId;
      if (!this._walkRafId) {
        this.highlightedRoute = nextId ? this.findPathFn(this.currentNodeId, nextId) : [];
      }
      if (this.canvas.style) this.canvas.style.cursor = nextId ? 'pointer' : 'grab';
      this.onHoverNode?.(nextId);
      this.render(this.lastViewModel);
    }
  }

  _handleMouseUp() {
    this._dragging = false;
  }

  _handleClick(e) {
    if (this._destroyed || this._moved) return;
    const rect = this.canvas?.getBoundingClientRect
      ? this.canvas.getBoundingClientRect()
      : { left: 0, top: 0 };
    const hit = this._hitTestNode(e.clientX - rect.left, e.clientY - rect.top);
    if (hit) {
      this.selectedNodeId = hit.id;
      this.walkToAndActivate(hit.id, (arrivedId) => {
        this.onActivateNode?.(arrivedId);
      });
    } else {
      this.selectedNodeId = null;
      if (!this._walkRafId) this.highlightedRoute = [];
      this.onDismiss?.();
      if (this.lastViewModel) this.render(this.lastViewModel);
    }
  }

  _handleWheel(e) {
    if (this._destroyed) return;
    e.preventDefault?.();
    this.adjustZoom(e.deltaY < 0 ? 0.14 : -0.14);
  }

  adjustZoom(delta) {
    const minZ = this._minOverviewZoom();
    this.zoom = Math.max(minZ, Math.min(1.85, Number((this.zoom + delta).toFixed(3))));
    this._clampCamera();
    if (this.lastViewModel) this.render(this.lastViewModel);
    this.onCameraChange?.();
  }

  /**
   * 双视口（1280×720 & 860×720）自适应居中取景：
   * 默认即舒适纵览全镇七大院落与汤河远山，且保留充足向下缩放空间（点击「缩小」可进一步收拢全卷）
   */
  frameLocalFocus(focusNodeId = null) {
    const { w, h } = this._viewportSize();
    const minOverview = this._minOverviewZoom();
    const vis = this._visibleNodes();
    if (!vis.length) {
      this.zoom = minOverview;
      this.camX = this.mapDimensions.width / 2;
      this.camY = this.mapDimensions.height / 2;
      this._clampCamera();
      return;
    }
    const xs = vis.map((n) => n.x);
    const ys = vis.map((n) => n.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const hasNorthExit = vis.some((n) => n.isWorldExit);

    const spanX = Math.max(920, maxX - minX + 360);
    const spanY = Math.max(760, maxY - minY + 300);
    const fitZoom = Math.min((w - 44) / spanX, (h - 76) / spanY);
    this.zoom = Number(Math.max(minOverview, Math.min(0.84, fitZoom)).toFixed(3));

    const midX = (minX + maxX) / 2;
    const bottomReserveBias = hasNorthExit ? 12 : 20;
    const midY = (minY + maxY) / 2 + bottomReserveBias;
    const focusNode = focusNodeId ? this.nodeMap[focusNodeId] : null;
    this.camX = focusNode ? Math.round(midX * 0.94 + focusNode.x * 0.06) : Math.round(midX);
    this.camY = Math.round(midY);
    this._clampCamera();
    if (this.lastViewModel) this.render(this.lastViewModel);
    this.onCameraChange?.();
  }

  centerOnNode(nodeId) {
    const n = this.nodeMap[nodeId];
    if (!n) return;
    this.camX = n.x;
    this.camY = n.y;
    this._clampCamera();
    if (this.lastViewModel) this.render(this.lastViewModel);
    this.onCameraChange?.();
  }

  cancelWalk() {
    if (this._walkRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._walkRafId);
    }
    this._walkRafId = null;
    this._walkMarker = null;
  }

  /**
   * 沿村道样条执行短促平滑步行（260–420ms），抵达门口立即回调推门入室；连点新目标自动取消前程
   */
  walkToAndActivate(targetId, onArrived) {
    if (this._destroyed) return;
    this.cancelWalk();

    const path = this.findPathFn(this.currentNodeId, targetId) || [targetId];
    const resolvedTarget = path[path.length - 1] || targetId;

    const prefersReduced = Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    if (
      path.length <= 1 ||
      prefersReduced ||
      typeof requestAnimationFrame !== 'function'
    ) {
      this.currentNodeId = resolvedTarget;
      this.highlightedRoute = [];
      if (this.lastViewModel) {
        this.lastViewModel = { ...this.lastViewModel, currentNodeId: resolvedTarget };
        this.render(this.lastViewModel);
      }
      onArrived?.(resolvedTarget);
      return;
    }

    this.highlightedRoute = path;
    const segments = [];
    for (let i = 0; i < path.length - 1; i += 1) {
      const a = this.nodeMap[path[i]];
      const b = this.nodeMap[path[i + 1]];
      if (!a || !b) continue;
      const edge = this.edges.find(
        (e) => (e.from === a.id && e.to === b.id) || (e.from === b.id && e.to === a.id)
      ) || null;
      segments.push({ a, b, edge });
    }
    if (!segments.length) {
      this.currentNodeId = resolvedTarget;
      onArrived?.(resolvedTarget);
      return;
    }

    const durationMs = Math.min(420, Math.max(260, segments.length * 170));
    let startTs = null;

    const step = (ts) => {
      if (this._destroyed) return;
      if (startTs === null) startTs = ts;
      const elapsed = Math.max(0, ts - startTs);
      const ratio = Math.min(1, elapsed / durationMs);
      // 平滑缓入缓出
      const eased = ratio < 0.5
        ? 2 * ratio * ratio
        : 1 - Math.pow(-2 * ratio + 2, 2) / 2;

      const scaled = eased * segments.length;
      const segIdx = Math.min(segments.length - 1, Math.floor(scaled));
      const localT = Math.min(1, Math.max(0, scaled - segIdx));
      const seg = segments[segIdx];
      const pt = sampleEdgePathPoint(seg.a, seg.b, seg.edge, localT);
      const headingX = seg.b.x < seg.a.x ? -1 : 1;

      this._walkMarker = {
        wx: pt.x,
        wy: pt.y,
        headingX,
        bobPhase: ratio * Math.PI * 5.5
      };

      if (this.lastViewModel) this.render(this.lastViewModel);

      if (ratio >= 1) {
        this._walkRafId = null;
        this._walkMarker = null;
        this.currentNodeId = resolvedTarget;
        this.highlightedRoute = [];
        if (this.lastViewModel) {
          this.lastViewModel = { ...this.lastViewModel, currentNodeId: resolvedTarget };
          this.render(this.lastViewModel);
        }
        onArrived?.(resolvedTarget);
        return;
      }

      this._walkRafId = requestAnimationFrame(step);
    };

    this._walkRafId = requestAnimationFrame(step);
  }

  render(viewModel = {}) {
    if (this._destroyed || !this.ctx || !this.canvas) return;
    this.lastViewModel = viewModel;
    if (viewModel.currentNodeId && !this._walkRafId) {
      this.currentNodeId = viewModel.currentNodeId;
    }

    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const { w, h } = this._viewportSize();
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }

    this._clampCamera();
    const ctx = this.ctx;
    const phase = viewModel.phase || 'dawn';
    const nodeStates = viewModel.nodeStates || {};
    const visNodes = this._visibleNodes(viewModel);
    const visSet = new Set(visNodes.map((n) => n.id));

    ctx.save();
    ctx.scale(dpr, dpr);

    // 温润古绢绫边底色（缩小纵览全卷或资产解码前均呈宋裱素绢质感，零黑边）
    ctx.fillStyle = '#e2d6bc';
    ctx.fillRect(0, 0, w, h);

    if (this.mapLoaded && this.mapImg) {
      const origin = this.worldToScreen(0, 0);
      const drawW = this.mapDimensions.width * this.zoom;
      const drawH = this.mapDimensions.height * this.zoom;
      ctx.drawImage(this.mapImg, origin.sx, origin.sy, drawW, drawH);
      drawSongScrollMountBorder(ctx, origin.sx, origin.sy, drawW, drawH, w, h);
    }

    // 四时辰统一天光叠层
    drawPhaseAtmosphereOverlay(ctx, w, h, phase);

    // 仅在鼠标悬停预览路线或主角步行途中轻描单缕飞白行路笔迹（常态不画僵硬拓扑蛛网线，保留整幅宋画街巷呼吸感）
    if (this.highlightedRoute.length >= 2) {
      for (const edge of this.edges) {
        const a = this.nodeMap[edge.from];
        const b = this.nodeMap[edge.to];
        if (!a || !b) continue;
        if (!visSet.has(a.id) && !visSet.has(b.id)) continue;

        const onRoute = this.highlightedRoute.some(
          (id, idx) =>
            (id === edge.from && this.highlightedRoute[idx + 1] === edge.to) ||
            (id === edge.to && this.highlightedRoute[idx + 1] === edge.from)
        );
        if (onRoute) {
          drawNaturalSongPathway(ctx, a, b, edge, (wx, wy) => this.worldToScreen(wx, wy), true);
        }
      }
    }

    const labelNodes = [];
    const zoomScale = Math.min(1.25, Math.max(0.75, 0.55 + this.zoom * 0.55));

    // 地标状态光晕、改造暖灯、子夜闭户态与门禁标识
    for (const n of visNodes) {
      const st = nodeStates[n.id] || {};
      const pos = this.worldToScreen(n.x, n.y);
      const isPrimary = st.role === 'primary';
      const isOptional = st.role === 'optional';
      const isClosed = st.isOpenNow === false;
      const isHovered = this.hoveredNodeId === n.id;
      const isSelected = this.selectedNodeId === n.id;
      const isUpgraded = Boolean(st.upgraded);
      const isGateLocked = Boolean(st.isGateLocked);
      const isWorldExit = Boolean(n.isWorldExit || st.isWorldExit);

      // 暖金灯火与悬停柔晕（彻底废除压在屋顶上的机械几何椭圆红圈，改以自然光晕 + 熟绢朱砂/天青题签传达状态）
      if (!isClosed && (isUpgraded || isPrimary || isHovered || st.hasPeople || (phase === 'night' && !isWorldExit))) {
        const lOff = n.lanternOffset || { dx: 0, dy: -16 };
        const glowRadius = (isHovered ? 56 : isPrimary || isUpgraded ? 50 : 38) * zoomScale;
        drawWarmLanternGlow(
          ctx,
          pos.sx + lOff.dx * this.zoom,
          pos.sy + lOff.dy * this.zoom,
          (isHovered || isPrimary) ? 'dusk' : phase,
          glowRadius
        );
      }

      if (isHovered && !isClosed) {
        ctx.save();
        const hoverGlow = ctx.createRadialGradient(pos.sx, pos.sy + 6 * zoomScale, 4, pos.sx, pos.sy + 6 * zoomScale, 48 * zoomScale);
        hoverGlow.addColorStop(0, 'rgba(77, 112, 106, 0.22)');
        hoverGlow.addColorStop(0.65, 'rgba(77, 112, 106, 0.08)');
        hoverGlow.addColorStop(1, 'rgba(77, 112, 106, 0)');
        ctx.fillStyle = hoverGlow;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy + 6 * zoomScale, 48 * zoomScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 子夜闭户轻暮雾
      if (isClosed) {
        ctx.save();
        const g = ctx.createRadialGradient(pos.sx, pos.sy, 6, pos.sx, pos.sy, 54 * zoomScale);
        g.addColorStop(0, 'rgba(34, 40, 48, 0.34)');
        g.addColorStop(1, 'rgba(34, 40, 48, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, 54 * zoomScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const displayName = st.displayName || n.name;
      const fullLabel = isClosed
        ? `${displayName} · 歇`
        : isGateLocked
          ? `${displayName} · 门禁`
          : isUpgraded
            ? `${displayName} · 兴`
            : displayName;

      labelNodes.push({
        ...n,
        displayName: fullLabel,
        anchorOffsetY: Math.min(24, Math.max(15, Math.round(22 * zoomScale))),
        isSelected,
        isHovered,
        isPrimary,
        isClosed,
        isWorldExit
      });
    }

    // 零碰撞仿古熟绢暖宣八角折角题签
    ctx.font = 'bold 12.5px "Songti SC", "Noto Serif SC", serif';
    const labelAnchorPrefs = Object.fromEntries(visNodes.map((n) => [n.id, n.labelPref || { ox: 0, side: 'below' }]));
    const labelBoxes = computeMapLabelLayout(
      labelNodes,
      (wx, wy) => this.worldToScreen(wx, wy),
      (txt) => ctx.measureText(txt).width,
      { labelAnchorPrefs, maxAnchorDist: 44, boxH: 22, minBoxW: 54 }
    );
    this.lastLabelBoxes = labelBoxes;

    const metaById = Object.fromEntries(labelNodes.map((m) => [m.id, m]));
    for (const lb of labelBoxes) {
      const m = metaById[lb.nodeId] || {};
      drawSongSilkNameplate(ctx, lb, {
        isSelected: m.isSelected,
        isHovered: m.isHovered,
        isPrimary: m.isPrimary,
        isClosed: m.isClosed,
        isWorldExit: m.isWorldExit
      });
    }

    // 主角当前驻点手绘行客精灵 / 步行途中行客精灵（绘制于题签之后并立于院门前方空地，杜绝被屋顶与题签压盖）
    if (this._walkMarker) {
      const wp = this.worldToScreen(this._walkMarker.wx, this._walkMarker.wy);
      drawTravelerFootMarker(ctx, wp.sx, wp.sy, {
        walking: true,
        bobPhase: this._walkMarker.bobPhase,
        headingX: this._walkMarker.headingX,
        spriteImg: this.travelerImg
      });
    } else if (this.currentNodeId && this.nodeMap[this.currentNodeId]) {
      const curNode = this.nodeMap[this.currentNodeId];
      const cp = this.worldToScreen(curNode.x, curNode.y);
      const standOx = curNode.id === 'cottage' ? 46 : -38;
      const standOy = curNode.id === 'cottage' ? 28 : 16;
      drawTravelerFootMarker(ctx, cp.sx + standOx * zoomScale, cp.sy + standOy * zoomScale, {
        walking: false,
        spriteImg: this.travelerImg
      });
    }

    ctx.restore();
  }

  destroy() {
    this._destroyed = true;
    this.cancelWalk();
    if (this.canvas?.removeEventListener) {
      this.canvas.removeEventListener('mousedown', this._onMouseDown);
      this.canvas.removeEventListener('click', this._onClick);
      this.canvas.removeEventListener('wheel', this._onWheel);
    }
    if (typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('mousemove', this._onMouseMove);
      window.removeEventListener('mouseup', this._onMouseUp);
    }
    this.lastViewModel = null;
  }
}
