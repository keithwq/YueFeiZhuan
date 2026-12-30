/**
 * SPEC-142 / SPEC-151: 汝窑青瓷「八方玉盘 · 八艺星盘」（纯 Canvas 2D 高清 DPR 绘制，零 <svg>）
 * 顺时针自正北 12 点位起算 8 轴对称排布：
 * 兵略(北) · 武艺(东北) · 谍略(东) · 商算(东南) · 医工(南) · 风雅(西南) · 辩才(西) · 政事(西北)
 */
import { EIGHT_ARTS_META, ensureEightArtsSkills } from '../data/chronicle_characters.js';
import { escapeHtml } from './asset_resolver.js';

/**
 * SPEC-157: 清洗八艺详注中的现代电竞术语（清零 1v1），统一地道北宋武略语境
 */
function formatArtRoleHint(rawHint) {
  return String(rawHint || '').replace(/\b1v1\s*/gi, '单骑对决 · ');
}

const JADE_PLATE_SRC = './assets/ui/ui_jade_octagon_plate.png';
const jadePlateCache = {
  img: null,
  loaded: false,
  listeners: new Set()
};

function ensureJadePlateLoaded(onReady) {
  if (jadePlateCache.loaded) return;
  if (typeof onReady === 'function') jadePlateCache.listeners.add(onReady);
  if (jadePlateCache.img || typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    jadePlateCache.loaded = true;
    for (const cb of jadePlateCache.listeners) cb();
    jadePlateCache.listeners.clear();
  };
  img.src = JADE_PLATE_SRC;
  jadePlateCache.img = img;
}

/**
 * 纯数学顶点计算（供 Canvas 2D 绘制与 Node 自动化单测共享）
 */
export function computeEightArtsPolygonVertices(rawSkills, cx, cy, radius, maxVal = 100) {
  const skills = ensureEightArtsSkills(rawSkills);
  const count = EIGHT_ARTS_META.length;
  return EIGHT_ARTS_META.map((meta, idx) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / count;
    const val = Number(skills[meta.key]) || 0;
    const ratio = Math.max(0.12, Math.min(1.08, val / maxVal));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      ...meta,
      index: idx,
      value: Math.round(val),
      angle,
      ratio,
      axisX: cx + cos * radius,
      axisY: cy + sin * radius,
      pointX: cx + cos * radius * ratio,
      pointY: cy + sin * radius * ratio,
      labelX: cx + cos * (radius + 26),
      labelY: cy + sin * (radius + 23)
    };
  });
}

/**
 * 输出八方玉盘星盘容器 HTML（含高清 Canvas 与底部顶点详注条）
 */
export function renderEightArtsRadarMarkup(rawSkills, {
  canvasId = 'cabinet-eight-arts-radar',
  activeKey = null
} = {}) {
  const skills = ensureEightArtsSkills(rawSkills);
  // 默认高亮人物最高修为的一艺
  let topArt = EIGHT_ARTS_META[0];
  let bestVal = -1;
  for (const m of EIGHT_ARTS_META) {
    const v = Number(skills[m.key]) || 0;
    if (v > bestVal) {
      bestVal = v;
      topArt = m;
    }
  }
  const picked = EIGHT_ARTS_META.find((m) => m.key === activeKey) || topArt;
  const pickedVal = Math.round(Number(skills[picked.key]) || 0);

  return `
    <div class="eight-arts-radar-card" data-radar-wrap="${escapeHtml(canvasId)}">
      <div class="eight-arts-radar-head">
        <strong class="eight-arts-radar-title">八方玉盘 · 八艺修为</strong>
        <span class="eight-arts-radar-top">长于 ${escapeHtml(topArt.shortLabel)} ${Math.round(bestVal)}</span>
      </div>
      <div class="eight-arts-canvas-stage">
        <canvas id="${escapeHtml(canvasId)}" class="eight-arts-radar-canvas" width="316" height="248" aria-label="人物八艺修为八边形星盘"></canvas>
      </div>
      <div class="eight-arts-radar-caption" data-radar-caption="${escapeHtml(canvasId)}">
        <span class="radar-cap-seal">${escapeHtml(picked.shortLabel)}</span>
        <strong class="radar-cap-val">${pickedVal}</strong>
        <span class="radar-cap-hint">${escapeHtml(formatArtRoleHint(picked.roleHint))}</span>
      </div>
    </div>
  `;
}

function drawPolygonPath(ctx, cx, cy, r, sides) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * 挂载并交互绘制 Canvas 2D 八方玉盘星盘
 */
export function mountEightArtsRadarCanvas(container, rawSkills, {
  canvasId = 'cabinet-eight-arts-radar',
  maxVal = 100,
  onSelectKey = null
} = {}) {
  if (!container || typeof container.querySelector !== 'function') return null;
  const canvas = container.querySelector(`#${canvasId}`);
  const captionEl = container.querySelector(`[data-radar-caption="${canvasId}"]`);
  if (!canvas || typeof canvas.getContext !== 'function') return null;

  const skills = ensureEightArtsSkills(rawSkills);
  const cssW = Math.max(260, Math.round(canvas.clientWidth || 316));
  const cssH = 248;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  const cx = cssW / 2;
  const cy = cssH / 2 + 2;
  const radius = Math.min(cssW * 0.275, cssH * 0.34);

  let hoveredIndex = -1;
  let selectedIndex = 0;
  let bestVal = -1;
  EIGHT_ARTS_META.forEach((m, idx) => {
    const v = Number(skills[m.key]) || 0;
    if (v > bestVal) {
      bestVal = v;
      selectedIndex = idx;
    }
  });

  const renderFrame = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const verts = computeEightArtsPolygonVertices(skills, cx, cy, radius, maxVal);
    const activeIdx = hoveredIndex >= 0 ? hoveredIndex : selectedIndex;

    // 1. 优先绘制北宋手绘汝窑天青开片正八边形玉盘实绘底图（无图环境优雅回退青瓷玉底晕）
    const plateImg = jadePlateCache.img;
    const hasJadePlate = Boolean(
      jadePlateCache.loaded &&
      plateImg &&
      plateImg.naturalWidth > 0 &&
      typeof ctx.drawImage === 'function'
    );
    if (hasJadePlate) {
      const plateSize = radius * 2.18;
      ctx.drawImage(plateImg, cx - plateSize / 2, cy - plateSize / 2, plateSize, plateSize);
      // 仅对当前高亮轴轻描单缕青釉光引
      const actV = verts[activeIdx];
      if (actV) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(actV.axisX, actV.axisY);
        ctx.strokeStyle = 'rgba(57, 88, 83, 0.56)';
        ctx.lineWidth = 1.35;
        ctx.stroke();
      }
    } else {
      const bgGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, radius * 1.18);
      bgGrad.addColorStop(0, 'rgba(221, 231, 228, 0.88)');
      bgGrad.addColorStop(0.66, 'rgba(182, 206, 200, 0.36)');
      bgGrad.addColorStop(1, 'rgba(77, 112, 106, 0.04)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      [0.25, 0.5, 0.75, 1.0].forEach((scale, ringIdx) => {
        drawPolygonPath(ctx, cx, cy, radius * scale, 8);
        ctx.strokeStyle = ringIdx === 3
          ? 'rgba(77, 112, 106, 0.56)'
          : 'rgba(92, 72, 48, 0.24)';
        ctx.lineWidth = ringIdx === 3 ? 1.35 : 0.85;
        ctx.stroke();
      });

      verts.forEach((v, idx) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(v.axisX, v.axisY);
        ctx.strokeStyle = idx === activeIdx ? '#395853' : 'rgba(92, 72, 48, 0.24)';
        ctx.lineWidth = idx === activeIdx ? 1.35 : 0.8;
        ctx.stroke();
      });
    }

    // 4. 石青 / 朱砂修为能力多边形面
    ctx.beginPath();
    verts.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.pointX, v.pointY);
      else ctx.lineTo(v.pointX, v.pointY);
    });
    ctx.closePath();
    const fillGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    fillGrad.addColorStop(0, 'rgba(166, 50, 38, 0.22)');
    fillGrad.addColorStop(0.55, 'rgba(46, 94, 110, 0.34)');
    fillGrad.addColorStop(1, 'rgba(77, 112, 106, 0.48)');
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.strokeStyle = '#2e5e6e';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // 5. 八枚玉珠顶点 + 外侧松烟墨清晰艺名与数值
    verts.forEach((v, idx) => {
      const isAct = idx === activeIdx;
      const isPeak = v.value >= 90;

      // 顶点青瓷/朱砂玉珠
      ctx.beginPath();
      ctx.arc(v.pointX, v.pointY, isAct ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isPeak ? '#a63226' : (isAct ? '#395853' : '#2e5e6e');
      ctx.fill();
      ctx.strokeStyle = '#f3ece0';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // 顶点外侧标签坐标微调，避免上下左右贴边裁切
      const cos = Math.cos(v.angle);
      const sin = Math.sin(v.angle);
      const lx = cx + cos * (radius + 25);
      const ly = cy + sin * (radius + 20);
      let align = 'center';
      if (cos > 0.35) align = 'left';
      else if (cos < -0.35) align = 'right';

      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      const labelOffX = align === 'left' ? -6 : (align === 'right' ? 6 : 0);

      // 艺名（松烟墨 #2a231c / 选中天青深釉 #395853）
      ctx.font = `${isAct ? '700 ' : '600 '}12px "Noto Serif SC", "Songti SC", "SimSun", serif`;
      ctx.fillStyle = isAct ? '#395853' : '#2a231c';
      ctx.fillText(v.shortLabel, lx + labelOffX, ly - 6);

      // 数值（巅峰朱砂 #a63226 / 常态松烟墨 #473c31）
      ctx.font = `700 11.5px "Noto Serif SC", "Songti SC", serif`;
      ctx.fillStyle = isPeak ? '#a63226' : (isAct ? '#2e5e6e' : '#473c31');
      ctx.fillText(String(v.value), lx + labelOffX, ly + 8);
    });

    // 中心朱砂篆点
    ctx.beginPath();
    ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#a63226';
    ctx.fill();

    ctx.restore();
  };

  const syncCaption = (idx) => {
    if (!captionEl) return;
    const m = EIGHT_ARTS_META[idx] || EIGHT_ARTS_META[0];
    const val = Math.round(Number(skills[m.key]) || 0);
    captionEl.innerHTML = `
      <span class="radar-cap-seal">${escapeHtml(m.shortLabel)}</span>
      <strong class="radar-cap-val">${val}</strong>
      <span class="radar-cap-hint">${escapeHtml(formatArtRoleHint(m.roleHint))}</span>
    `;
  };

  const hitVertexIndex = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left;
    const py = ev.clientY - rect.top;
    const verts = computeEightArtsPolygonVertices(skills, cx, cy, radius, maxVal);
    let best = -1;
    let bestDist = 34;
    verts.forEach((v, idx) => {
      const dAxis = Math.hypot(px - v.labelX, py - v.labelY);
      const dPt = Math.hypot(px - v.pointX, py - v.pointY);
      const d = Math.min(dAxis, dPt);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    });
    return best;
  };

  canvas.addEventListener('pointermove', (ev) => {
    const idx = hitVertexIndex(ev);
    if (idx !== hoveredIndex) {
      hoveredIndex = idx;
      canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
      renderFrame();
      syncCaption(idx >= 0 ? idx : selectedIndex);
    }
  });
  canvas.addEventListener('pointerleave', () => {
    if (hoveredIndex !== -1) {
      hoveredIndex = -1;
      canvas.style.cursor = 'default';
      renderFrame();
      syncCaption(selectedIndex);
    }
  });
  canvas.addEventListener('click', (ev) => {
    const idx = hitVertexIndex(ev);
    if (idx >= 0) {
      selectedIndex = idx;
      renderFrame();
      syncCaption(selectedIndex);
      onSelectKey?.(EIGHT_ARTS_META[idx].key);
    }
  });

  ensureJadePlateLoaded(() => {
    if (typeof document === 'undefined' || document.body?.contains?.(canvas)) {
      renderFrame();
    }
  });
  renderFrame();
  syncCaption(selectedIndex);
  return { renderFrame };
}
