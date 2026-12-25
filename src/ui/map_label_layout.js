/**
 * 光荣《三国志 11 / 14》级大地图浮标避让与 LOD 排版纯函数引擎
 * 零外部依赖 · 零 DOM / Canvas 依赖 · Node.js 确定性可单测
 *
 * 优先级顺序（高 -> 低）：
 * 挂起合战信标 > 交战热点 > 首都/都会 > 军阵 > 战略地标（STRATEGIC_LANDMARKS） > 普通州城
 */

export const LABEL_PRIORITY = Object.freeze({
  minimized_beacon: 100,
  hotspot: 80,
  capital: 65,
  metropolis: 58,
  army: 50,
  landmark: 40,
  prefecture: 25,
  city: 15
});

export const HIGH_PRIORITY_THRESHOLD = LABEL_PRIORITY.landmark;

const CELL_W = 128;
const CELL_H = 40;
const GRID_STRIDE = 8192;
const GRID_BIAS = 4096;

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value, min, max) {
  if (min > max) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function cellKey(cx, cy) {
  return (cy + GRID_BIAS) * GRID_STRIDE + (cx + GRID_BIAS);
}

/**
 * 确定性 2D 空间哈希碰撞器（AABB 零重叠检测）
 */
function createSpatialIndex() {
  const x1s = [];
  const y1s = [];
  const x2s = [];
  const y2s = [];
  const buckets = new Map();

  function hasOverlap(ax1, ay1, ax2, ay2, gap) {
    const qx1 = ax1 - gap;
    const qy1 = ay1 - gap;
    const qx2 = ax2 + gap;
    const qy2 = ay2 + gap;
    const cMinX = Math.floor(qx1 / CELL_W);
    const cMaxX = Math.floor(qx2 / CELL_W);
    const cMinY = Math.floor(qy1 / CELL_H);
    const cMaxY = Math.floor(qy2 / CELL_H);

    for (let cy = cMinY; cy <= cMaxY; cy += 1) {
      for (let cx = cMinX; cx <= cMaxX; cx += 1) {
        const list = buckets.get(cellKey(cx, cy));
        if (!list) continue;
        for (let i = 0; i < list.length; i += 1) {
          const idx = list[i];
          if (qx1 < x2s[idx] && qx2 > x1s[idx] && qy1 < y2s[idx] && qy2 > y1s[idx]) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function insert(ax1, ay1, ax2, ay2) {
    const idx = x1s.length;
    x1s.push(ax1);
    y1s.push(ay1);
    x2s.push(ax2);
    y2s.push(ay2);

    const cMinX = Math.floor(ax1 / CELL_W);
    const cMaxX = Math.floor(ax2 / CELL_W);
    const cMinY = Math.floor(ay1 / CELL_H);
    const cMaxY = Math.floor(ay2 / CELL_H);

    for (let cy = cMinY; cy <= cMaxY; cy += 1) {
      for (let cx = cMinX; cx <= cMaxX; cx += 1) {
        const key = cellKey(cx, cy);
        let list = buckets.get(key);
        if (!list) {
          list = [];
          buckets.set(key, list);
        }
        list.push(idx);
      }
    }
  }

  return { hasOverlap, insert };
}

function buildCandidateBox(anchorX, anchorY, preferredOffsetY, width, height, dx, dy, vpW, vpH, pad) {
  const rawX = anchorX + dx - width * 0.5;
  const rawY = anchorY + preferredOffsetY + dy - height * 0.5;
  const maxX = Math.max(pad, vpW - width - pad);
  const maxY = Math.max(pad, vpH - height - pad);
  const x = clamp(rawX, pad, maxX);
  const y = clamp(rawY, pad, maxY);
  return { x, y };
}

function computeLeaderLine(anchorX, anchorY, boxX, boxY, width, height, preferredOffsetY) {
  const centerX = boxX + width * 0.5;
  const centerY = boxY + height * 0.5;
  const disp = Math.hypot(centerX - anchorX, centerY - (anchorY + preferredOffsetY));
  if (disp <= 1.0) return null;

  return {
    x1: anchorX,
    y1: anchorY,
    x2: clamp(anchorX, boxX, boxX + width),
    y2: clamp(anchorY, boxY, boxY + height)
  };
}

/**
 * 计算屏幕空间标签无重叠布局。
 *
 * 坐标约定：
 * - 返回的 `(x, y)` 为标签矩形左上角像素坐标（可直接用于 `ctx.fillRect(x, y, width, height)`）
 * - `offsetY` 为标签中心相对 `anchorY` 的竖直偏移量（`y + height * 0.5 - anchorY`）
 * - `leaderLine` 在发生避让偏移时返回 `{ x1, y1, x2, y2 }`，其中 `(x1, y1)` 为原始锚点 `(anchorX, anchorY)`，`(x2, y2)` 贴合标签外框最近边沿
 */
export function resolveScreenLabelLayout(items, options = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const vpW = Math.max(1, finiteOr(options?.viewportW, 1280));
  const vpH = Math.max(1, finiteOr(options?.viewportH, 720));
  const padding = Math.max(0, finiteOr(options?.padding, 4));
  const gap = padding;

  const normalized = items.map((raw, origIdx) => {
    const width = Math.max(4, finiteOr(raw?.width, 60));
    const height = Math.max(4, finiteOr(raw?.height, 16));
    const anchorX = finiteOr(raw?.anchorX, vpW * 0.5);
    const anchorY = finiteOr(raw?.anchorY, vpH * 0.5);
    const priority = finiteOr(raw?.priority, LABEL_PRIORITY.city);
    const preferredOffsetY = finiteOr(raw?.preferredOffsetY, -24);
    const id = typeof raw?.id === 'string' ? raw.id : String(raw?.id ?? origIdx);
    return {
      origIdx,
      id,
      anchorX,
      anchorY,
      width,
      height,
      priority,
      preferredOffsetY,
      isHigh: priority >= HIGH_PRIORITY_THRESHOLD
    };
  });

  // 按优先级降序、优选偏移与 id 稳定排序，确保完全确定性
  const ordered = normalized.slice().sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.preferredOffsetY !== b.preferredOffsetY) return a.preferredOffsetY - b.preferredOffsetY;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  const spatial = createSpatialIndex();
  const out = new Array(items.length);

  for (let i = 0; i < ordered.length; i += 1) {
    const item = ordered[i];
    const { origIdx, id, anchorX, anchorY, width, height, preferredOffsetY, isHigh } = item;

    // 视口外远距低优先级标签直接剔除，节省检测开销
    const prefRawX = anchorX - width * 0.5;
    const prefRawY = anchorY + preferredOffsetY - height * 0.5;
    const offscreenMargin = Math.max(width, height) + 64;
    const isFarOffscreen =
      prefRawX + width < -offscreenMargin ||
      prefRawX > vpW + offscreenMargin ||
      prefRawY + height < -offscreenMargin ||
      prefRawY > vpH + offscreenMargin;

    if (!isHigh && isFarOffscreen) {
      const clamped = buildCandidateBox(anchorX, anchorY, preferredOffsetY, width, height, 0, 0, vpW, vpH, padding);
      out[origIdx] = {
        id,
        x: clamped.x,
        y: clamped.y,
        visible: false,
        offsetY: clamped.y + height * 0.5 - anchorY,
        leaderLine: null
      };
      continue;
    }

    // 0) 优选原位 O(1) 快路径
    let placed = null;
    const pref = buildCandidateBox(anchorX, anchorY, preferredOffsetY, width, height, 0, 0, vpW, vpH, padding);
    if (!spatial.hasOverlap(pref.x, pref.y, pref.x + width, pref.y + height, gap)) {
      placed = pref;
    }

    // 1) 紧凑环形搜索（上下优先，其次对角与左右翼）
    if (!placed) {
      const stepY = height + Math.max(2, gap);
      const stepX = Math.max(28, width * 0.52 + gap);
      const maxRings = isHigh ? 6 : 2;

      for (let ring = 1; ring <= maxRings && !placed; ring += 1) {
        const dy = ring * stepY;
        const dx = ring * stepX;
        const offsets = [
          [0, -dy],
          [0, dy],
          [-dx, 0],
          [dx, 0],
          [-dx * 0.72, -dy],
          [dx * 0.72, -dy],
          [-dx * 0.72, dy],
          [dx * 0.72, dy]
        ];
        for (let k = 0; k < offsets.length; k += 1) {
          const cand = buildCandidateBox(
            anchorX,
            anchorY,
            preferredOffsetY,
            width,
            height,
            offsets[k][0],
            offsets[k][1],
            vpW,
            vpH,
            padding
          );
          if (!spatial.hasOverlap(cand.x, cand.y, cand.x + width, cand.y + height, gap)) {
            placed = cand;
            break;
          }
        }
      }
    }

    // 2) 高优先级保底零重叠搜索：先降间距至 0 再在锚点邻域扫描空槽
    if (!placed && isHigh) {
      const stepY = height + 2;
      const stepX = Math.max(24, width * 0.38);
      for (let ring = 1; ring <= 10 && !placed; ring += 1) {
        const dy = ring * stepY;
        const dx = ring * stepX;
        const offsets = [
          [0, -dy],
          [0, dy],
          [-dx, -dy * 0.5],
          [dx, -dy * 0.5],
          [-dx, dy * 0.5],
          [dx, dy * 0.5],
          [-dx, 0],
          [dx, 0]
        ];
        for (let k = 0; k < offsets.length; k += 1) {
          const cand = buildCandidateBox(
            anchorX,
            anchorY,
            preferredOffsetY,
            width,
            height,
            offsets[k][0],
            offsets[k][1],
            vpW,
            vpH,
            padding
          );
          if (!spatial.hasOverlap(cand.x, cand.y, cand.x + width, cand.y + height, 0)) {
            placed = cand;
            break;
          }
        }
      }
    }

    if (!placed && isHigh) {
      // 极端密集视口下的最终确定性扫描
      const maxX = Math.max(padding, vpW - width - padding);
      const maxY = Math.max(padding, vpH - height - padding);
      const scanStepX = Math.max(12, Math.floor(width * 0.5));
      const scanStepY = Math.max(8, height + 1);
      for (let y = padding; y <= maxY && !placed; y += scanStepY) {
        for (let x = padding; x <= maxX && !placed; x += scanStepX) {
          if (!spatial.hasOverlap(x, y, x + width, y + height, 0)) {
            placed = { x, y };
          }
        }
      }
    }

    if (placed) {
      spatial.insert(placed.x, placed.y, placed.x + width, placed.y + height);
      out[origIdx] = {
        id,
        x: placed.x,
        y: placed.y,
        visible: true,
        offsetY: placed.y + height * 0.5 - anchorY,
        leaderLine: computeLeaderLine(anchorX, anchorY, placed.x, placed.y, width, height, preferredOffsetY)
      };
    } else {
      out[origIdx] = {
        id,
        x: pref.x,
        y: pref.y,
        visible: isHigh,
        offsetY: pref.y + height * 0.5 - anchorY,
        leaderLine: isHigh ? computeLeaderLine(anchorX, anchorY, pref.x, pref.y, width, height, preferredOffsetY) : null
      };
    }
  }

  return out;
}

/**
 * 城池铭牌缩放级别 LOD 判定
 * @returns {'full' | 'compact' | 'hidden'}
 */
export function computeCityLabelLod(city, scale, isSelected = false) {
  if (!city || typeof city !== 'object') return 'hidden';
  const safeScale = Number.isFinite(scale) ? scale : 0;
  if (safeScale <= 0) return 'hidden';
  if (isSelected) return 'full';

  const tier = Number.isFinite(city.tier) ? city.tier : 1;
  const isCapital = Boolean(city.isCapital);

  if (isCapital) {
    return safeScale >= 0.75 ? 'full' : 'compact';
  }
  if (tier >= 3) {
    if (safeScale >= 0.95) return 'full';
    if (safeScale >= 0.55) return 'compact';
    return 'hidden';
  }
  if (tier === 2) {
    if (safeScale >= 1.25) return 'full';
    if (safeScale >= 0.85) return 'compact';
    return 'hidden';
  }
  if (safeScale >= 1.75) return 'full';
  if (safeScale >= 1.25) return 'compact';
  return 'hidden';
}
