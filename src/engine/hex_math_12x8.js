/**
 * SPEC-105: 12×8 奇偶错行（odd-r）↔ 立方坐标（Cube Coordinates）真·正六角数学内核
 * 彻底杜绝曼哈顿伪六角距离缺陷
 */

export const BOARD_COLS = 12;
export const BOARD_ROWS = 8;

const CUBE_DIRECTIONS = Object.freeze([
  { q: +1, r: 0, s: -1 },
  { q: +1, r: -1, s: 0 },
  { q: 0, r: -1, s: +1 },
  { q: -1, r: 0, s: +1 },
  { q: -1, r: +1, s: 0 },
  { q: 0, r: +1, s: -1 }
]);

export function inBounds(col, row) {
  return Number.isInteger(col) && Number.isInteger(row) && col >= 0 && col < BOARD_COLS && row >= 0 && row < BOARD_ROWS;
}

/**
 * odd-r 奇偶错行转立方坐标 (q, r, s)，恒满足 q + r + s === 0
 */
export function offsetToCube(col, row) {
  const q = col - ((row - (row & 1)) >> 1);
  const r = row;
  const s = -q - r;
  return { q, r, s };
}

/**
 * 立方坐标精确逆变换回 odd-r (col, row)
 */
export function cubeToOffset(q, r, s) {
  if (q + r + s !== 0) {
    throw new Error(`非法立方坐标: (${q}, ${r}, ${s}) 不满足 q+r+s=0`);
  }
  const col = q + ((r - (r & 1)) >> 1);
  const row = r;
  return { col, row };
}

/**
 * 真·正六角立方距离：max(|dq|, |dr|, |ds|)
 */
export function hexDistance(a, b) {
  const ca = offsetToCube(a.col, a.row);
  const cb = offsetToCube(b.col, b.row);
  return Math.max(Math.abs(ca.q - cb.q), Math.abs(ca.r - cb.r), Math.abs(ca.s - cb.s));
}

export function getHexNeighbors(col, row) {
  const c = offsetToCube(col, row);
  const out = [];
  for (const d of CUBE_DIRECTIONS) {
    const off = cubeToOffset(c.q + d.q, c.r + d.r, c.s + d.s);
    if (inBounds(off.col, off.row)) {
      out.push(off);
    }
  }
  return out;
}

export function findHexPath(start, goal, isPassableFn = () => true, costFn = () => 1) {
  const key = (h) => `${h.col},${h.row}`;
  const startKey = key(start);
  const goalKey = key(goal);
  if (startKey === goalKey) return [{ col: start.col, row: start.row }];

  const open = [{ ...start, g: 0, f: hexDistance(start, goal) }];
  const cameFrom = new Map();
  const gScore = new Map([[startKey, 0]]);
  const closed = new Set();

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    const curKey = key(cur);
    if (curKey === goalKey) {
      const path = [];
      let k = goalKey;
      while (k) {
        const [c, r] = k.split(',').map(Number);
        path.unshift({ col: c, row: r });
        k = cameFrom.get(k);
      }
      return path;
    }
    closed.add(curKey);

    for (const nb of getHexNeighbors(cur.col, cur.row)) {
      const nbKey = key(nb);
      if (closed.has(nbKey)) continue;
      if (nbKey !== goalKey && !isPassableFn(nb)) continue;
      const tentativeG = (gScore.get(curKey) ?? Infinity) + costFn(nb);
      if (tentativeG < (gScore.get(nbKey) ?? Infinity)) {
        cameFrom.set(nbKey, curKey);
        gScore.set(nbKey, tentativeG);
        const f = tentativeG + hexDistance(nb, goal);
        const existing = open.find((x) => x.col === nb.col && x.row === nb.row);
        if (existing) {
          existing.g = tentativeG;
          existing.f = f;
        } else {
          open.push({ ...nb, g: tentativeG, f });
        }
      }
    }
  }
  return [];
}
