/**
 * 《岳飞传：千里江山 × 三国志14》独立战术特效演出控制器
 * 兼容 src/ui/tactical_board_16x12.js 的 vfxCtrl 接口契约：
 *   - spawnFloatingText
 *   - spawnTacticalMeleeSlash
 *   - spawnTacticalArrowVolley
 *   - spawnTacticalFireOilRipple
 *   - spawnTacticalPilipaoIceFracture
 *
 * 在浏览器 DOM 中渲染非纯文字的 SVG 刀光弧 / 箭雨抛物轨迹 / 九龙猛火扩散波纹 / 霹雳炮冰裂碎片演出层；
 * 在无 DOM / Node.js 桩环境中安全返回完整结构化演出描述符与 SVG 标记，零异常。
 */

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function gridToPct(row, col) {
  const r = finiteOr(row, 6);
  const c = finiteOr(col, 8);
  // 与 16×12 奇偶错行正六角格对齐（偶行右移 0.5 格，总宽 16.5 格）
  const shift = Math.round(r) % 2 === 0 ? 0.5 : 0;
  return {
    leftPct: round2(((c - 0.5 + shift) / 16.5) * 100),
    topPct: round2(((r - 0.5) / 12) * 100)
  };
}

/**
 * 计算关塞/城门/火海标签相对默认底缘的竖直避让偏移（px，负值表示上移）
 * 第 6 行雄关主防线标签上提以避开第 7 行顶缘坐标 `.tac-coord`；有军阵驻格时再上提避开阵型横牌与行粮芯片。
 */
export function computeFortTagOffsetY(row, col, hasUnit = false) {
  const r = Math.round(finiteOr(row, 6));
  const _c = finiteOr(col, 8);
  if (Number.isNaN(_c)) return -8;

  if (hasUnit) {
    return r === 6 ? -32 : -28;
  }
  if (r === 6) return -14;
  if (r === 12) return -12;
  if (r % 2 === 0) return -8;
  return -6;
}

function resolveSlashAngleDeg(arcName, attackerRow, attackerCol, row, col) {
  if (Number.isFinite(attackerRow) && Number.isFinite(attackerCol)) {
    const p1 = gridToPct(attackerRow, attackerCol);
    const p2 = gridToPct(row, col);
    const dx = p2.leftPct - p1.leftPct;
    const dy = p2.topPct - p1.topPct;
    if (Math.hypot(dx, dy) > 0.01) {
      return round2((Math.atan2(dy, dx) * 180) / Math.PI);
    }
  }
  if (arcName === 'rear') return -18;
  if (arcName === 'flank') return 26;
  return -36;
}

function buildSlashSvgMarkup({ xPct, yPct, angleDeg, radiusPct, arcName, color, accent }) {
  const cx = round2(xPct * 10);
  const cy = round2(yPct * 6.24);
  const r = round2(Math.max(24, radiusPct * 10));
  const rad = (angleDeg * Math.PI) / 180;
  const xStart = round2(cx - Math.cos(rad) * r);
  const yStart = round2(cy - Math.sin(rad) * r * 0.65);
  const xEnd = round2(cx + Math.cos(rad) * r);
  const yEnd = round2(cy + Math.sin(rad) * r * 0.65);
  const nx = -Math.sin(rad);
  const ny = Math.cos(rad);
  const bend = arcName === 'rear' ? 32 : 24;
  const qx = round2(cx + nx * bend);
  const qy = round2(cy + ny * bend * 0.72);
  const qxInner = round2(cx + nx * (bend * 0.42));
  const qyInner = round2(cy + ny * (bend * 0.42) * 0.72);

  const sparks = [];
  const sparkCount = arcName === 'rear' ? 7 : 5;
  for (let i = 0; i < sparkCount; i += 1) {
    const a = rad + ((i - (sparkCount - 1) * 0.5) * 0.55);
    const len = 18 + (i % 3) * 9;
    const sx2 = round2(cx + Math.cos(a) * len);
    const sy2 = round2(cy + Math.sin(a) * len * 0.75);
    sparks.push(`<line x1="${cx}" y1="${cy}" x2="${sx2}" y2="${sy2}" stroke="${accent}" stroke-width="${i % 2 === 0 ? 2.4 : 1.5}" stroke-linecap="round" opacity="0.92"/>`);
  }

  return `<svg class="tac-vfx-svg tac-vfx-slash" viewBox="0 0 1000 624" preserveAspectRatio="none" aria-hidden="true">`
    + `<path d="M ${xStart} ${yStart} Q ${qx} ${qy} ${xEnd} ${yEnd} Q ${qxInner} ${qyInner} ${xStart} ${yStart} Z" fill="${color}" stroke="${accent}" stroke-width="2" opacity="0.94"/>`
    + `<path d="M ${xStart} ${yStart} Q ${qx} ${qy} ${xEnd} ${yEnd}" fill="none" stroke="#fff7d6" stroke-width="2.6" stroke-linecap="round" opacity="0.88"/>`
    + sparks.join('')
    + `<circle cx="${cx}" cy="${cy}" r="14" fill="none" stroke="${accent}" stroke-width="2" opacity="0.65"/>`
    + `</svg>`;
}

function buildArrowVolleySvgMarkup(arrows, toPct) {
  const paths = arrows.map((a) => {
    const x1 = round2(a.x1Pct * 10);
    const y1 = round2(a.y1Pct * 6.24);
    const cx = round2(a.cxPct * 10);
    const cy = round2(a.cyPct * 6.24);
    const x2 = round2(a.x2Pct * 10);
    const y2 = round2(a.y2Pct * 6.24);
    const tx = x2 - cx;
    const ty = y2 - cy;
    const len = Math.max(1, Math.hypot(tx, ty));
    const ux = tx / len;
    const uy = ty / len;
    const headBaseX = round2(x2 - ux * 11);
    const headBaseY = round2(y2 - uy * 11);
    const lx = round2(headBaseX - uy * 4.5);
    const ly = round2(headBaseY + ux * 4.5);
    const rx = round2(headBaseX + uy * 4.5);
    const ry = round2(headBaseY - ux * 4.5);
    return `<path d="M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#ffe49c" stroke-width="2" stroke-dasharray="10 4" opacity="0.9"/>`
      + `<polygon points="${x2},${y2} ${lx},${ly} ${rx},${ry}" fill="#fff3c6" stroke="#8a3a18" stroke-width="0.9"/>`;
  });

  const tx = round2(toPct.leftPct * 10);
  const ty = round2(toPct.topPct * 6.24);
  return `<svg class="tac-vfx-svg tac-vfx-arrows" viewBox="0 0 1000 624" preserveAspectRatio="none" aria-hidden="true">`
    + paths.join('')
    + `<circle cx="${tx}" cy="${ty}" r="22" fill="none" stroke="#ffd878" stroke-width="2" opacity="0.72"/>`
    + `</svg>`;
}

function buildFireOilSvgMarkup(centerPct, rings, embers) {
  const cx = round2(centerPct.leftPct * 10);
  const cy = round2(centerPct.topPct * 6.24);
  const ringNodes = rings.map(
    (ring) => `<circle cx="${cx}" cy="${cy}" r="${round2(ring.radiusPct * 10)}" fill="none" stroke="${ring.color}" stroke-width="${ring.strokeWidth}" opacity="${ring.opacity}"/>`
  );
  const emberNodes = embers.map((e) => {
    const ex = round2((centerPct.leftPct + e.dxPct) * 10);
    const ey = round2((centerPct.topPct + e.dyPct) * 6.24);
    return `<circle cx="${ex}" cy="${ey}" r="${e.sizePx}" fill="${e.color}" opacity="0.92"/>`;
  });

  return `<svg class="tac-vfx-svg tac-vfx-fire" viewBox="0 0 1000 624" preserveAspectRatio="none" aria-hidden="true">`
    + `<circle cx="${cx}" cy="${cy}" r="30" fill="rgba(255,96,24,0.34)" stroke="#ffae42" stroke-width="2.4"/>`
    + ringNodes.join('')
    + emberNodes.join('')
    + `</svg>`;
}

function buildIceFractureSvgMarkup(centerPct, cracks, shards, splashRings) {
  const cx = round2(centerPct.leftPct * 10);
  const cy = round2(centerPct.topPct * 6.24);
  const ringNodes = splashRings.map(
    (ring) => `<circle cx="${cx}" cy="${cy}" r="${round2(ring.radiusPct * 10)}" fill="none" stroke="${ring.color}" stroke-width="2.2" stroke-dasharray="9 6" opacity="${ring.opacity}"/>`
  );
  const crackNodes = cracks.map((cr) => {
    const pts = cr.points.map((p) => `${round2(p.xPct * 10)},${round2(p.yPct * 6.24)}`).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="#e4fbff" stroke-width="${cr.width}" stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>`;
  });
  const shardNodes = shards.map((s) => {
    const rad = (s.angleDeg * Math.PI) / 180;
    const sx = round2((centerPct.leftPct + Math.cos(rad) * s.distPct) * 10);
    const sy = round2((centerPct.topPct + Math.sin(rad) * s.distPct * 0.78) * 6.24);
    const sz = s.sizePx;
    const p1 = `${sx},${round2(sy - sz)}`;
    const p2 = `${round2(sx + sz * 0.75)},${round2(sy + sz * 0.45)}`;
    const p3 = `${round2(sx - sz * 0.55)},${round2(sy + sz * 0.75)}`;
    return `<polygon points="${p1} ${p2} ${p3}" fill="#a4ecff" stroke="#184e68" stroke-width="1" opacity="0.92"/>`;
  });

  return `<svg class="tac-vfx-svg tac-vfx-ice" viewBox="0 0 1000 624" preserveAspectRatio="none" aria-hidden="true">`
    + `<circle cx="${cx}" cy="${cy}" r="28" fill="rgba(16,66,94,0.48)" stroke="#88e2ff" stroke-width="2"/>`
    + ringNodes.join('')
    + crackNodes.join('')
    + shardNodes.join('')
    + `</svg>`;
}

export class TacticalVfxRenderer {
  constructor(layerEl = null, options = {}) {
    this.layerEl = layerEl || null;
    this.autoRemove = options.autoRemove !== undefined ? Boolean(options.autoRemove) : true;
    this._createElement = typeof options.createElement === 'function' ? options.createElement : null;
    this._activeNodes = new Set();
    this._timers = new Set();
  }

  static computeFortTagOffsetY = computeFortTagOffsetY;

  computeFortTagOffsetY(row, col, hasUnit = false) {
    return computeFortTagOffsetY(row, col, hasUnit);
  }

  _gridToPct(row, col) {
    return gridToPct(row, col);
  }

  _makeNode(tag = 'div') {
    if (this._createElement) return this._createElement(tag);
    const ownerDoc = this.layerEl?.ownerDocument;
    if (ownerDoc && typeof ownerDoc.createElement === 'function') {
      return ownerDoc.createElement(tag);
    }
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      return document.createElement(tag);
    }
    return null;
  }

  _mountNode(node, durationMs) {
    if (!this.layerEl || !node || typeof this.layerEl.appendChild !== 'function') {
      return null;
    }
    this.layerEl.appendChild(node);
    this._activeNodes.add(node);

    if (this.autoRemove && durationMs > 0 && typeof setTimeout === 'function') {
      const timer = setTimeout(() => {
        this._timers.delete(timer);
        this._activeNodes.delete(node);
        if (typeof node.remove === 'function') node.remove();
      }, durationMs);
      if (timer && typeof timer.unref === 'function') timer.unref();
      this._timers.add(timer);
    }
    return node;
  }

  clear() {
    for (const timer of this._timers) {
      if (typeof clearTimeout === 'function') clearTimeout(timer);
    }
    this._timers.clear();
    for (const node of this._activeNodes) {
      if (node && typeof node.remove === 'function') node.remove();
    }
    this._activeNodes.clear();
  }

  spawnFloatingText({ surface = 'tactical', leftPct, topPct, text, kind = 'normal' } = {}) {
    const xPct = round2(finiteOr(leftPct, 50));
    const yPct = round2(finiteOr(topPct, 50));
    const safeText = String(text ?? '');
    const durationMs = 1350;

    let node = null;
    const el = this._makeNode('div');
    if (el) {
      el.className = `vfx-floating-text kind-${kind}`;
      if (el.style) {
        el.style.left = `${xPct}%`;
        el.style.top = `${yPct}%`;
      }
      el.textContent = safeText;
      node = this._mountNode(el, durationMs);
    }

    return {
      vfxType: 'floating_text',
      kind: 'floating_text',
      surface,
      leftPct: xPct,
      topPct: yPct,
      text: safeText,
      styleKind: kind,
      durationMs,
      layers: [{ type: 'text_banner', leftPct: xPct, topPct: yPct, text: safeText, kind }],
      node
    };
  }

  spawnTacticalMeleeSlash({
    row,
    col,
    arcName = 'front',
    arcMultiplier = 1,
    lossToDefender = 0,
    counterLoss = 0,
    attackerRow = null,
    attackerCol = null,
    customBanner = null
  } = {}) {
    const p = this._gridToPct(row, col);
    const mult = finiteOr(arcMultiplier, 1);
    const loss = Math.max(0, Math.round(finiteOr(lossToDefender, 0)));
    const counter = Math.max(0, Math.round(finiteOr(counterLoss, 0)));
    const angleDeg = resolveSlashAngleDeg(arcName, attackerRow, attackerCol, row, col);
    const radiusPct = arcName === 'rear' ? 5.6 : arcName === 'flank' ? 4.9 : 4.2;
    const color = arcName === 'rear' ? 'rgba(255, 84, 52, 0.88)' : 'rgba(255, 198, 72, 0.86)';
    const accent = arcName === 'rear' ? '#ffe078' : '#fff2cc';
    const banner = customBanner || `⚔ -${loss} (${mult}x)`;
    const durationMs = 1150;

    const svgMarkup = buildSlashSvgMarkup({
      xPct: p.leftPct,
      yPct: p.topPct,
      angleDeg,
      radiusPct,
      arcName,
      color,
      accent
    });

    const layers = [
      {
        type: 'slash_arc',
        xPct: p.leftPct,
        yPct: p.topPct,
        angleDeg,
        radiusPct,
        arcName,
        color,
        accent,
        durationMs: 420
      },
      {
        type: 'impact_burst',
        xPct: p.leftPct,
        yPct: p.topPct,
        sparkCount: arcName === 'rear' ? 7 : 5,
        color: accent,
        counterLoss: counter,
        durationMs: 520
      },
      {
        type: 'text_banner',
        leftPct: p.leftPct,
        topPct: round2(p.topPct - 3.5),
        text: banner,
        kind: 'fire',
        durationMs
      }
    ];

    let node = null;
    const wrap = this._makeNode('div');
    if (wrap) {
      wrap.className = `vfx-effect-group vfx-melee-slash arc-${arcName}`;
      wrap.innerHTML = `${svgMarkup}<div class="vfx-floating-text kind-fire" style="left:${p.leftPct}%;top:${round2(p.topPct - 3.5)}%">${escapeHtml(banner)}</div>`;
      node = this._mountNode(wrap, durationMs);
    }

    return {
      vfxType: 'melee_slash',
      centerPct: p,
      arcName,
      arcMultiplier: mult,
      angleDeg,
      lossToDefender: loss,
      counterLoss: counter,
      banner,
      durationMs,
      svgMarkup,
      layers,
      node
    };
  }

  spawnTacticalArrowVolley({
    fromRow,
    fromCol,
    toRow,
    toCol,
    lossToDefender = 0,
    arcMultiplier = 1
  } = {}) {
    const fromPct = this._gridToPct(fromRow, fromCol);
    const toPct = this._gridToPct(toRow, toCol);
    const loss = Math.max(0, Math.round(finiteOr(lossToDefender, 0)));
    const mult = finiteOr(arcMultiplier, 1);
    const arrowCount = 5;
    const arrows = [];

    for (let i = 0; i < arrowCount; i += 1) {
      const spread = i - (arrowCount - 1) * 0.5;
      const x1Pct = round2(fromPct.leftPct + spread * 0.65);
      const y1Pct = round2(fromPct.topPct + Math.abs(spread) * 0.35);
      const x2Pct = round2(toPct.leftPct + spread * 0.9);
      const y2Pct = round2(toPct.topPct + (i % 2 === 0 ? -0.7 : 0.7));
      const arcLift = 10 + Math.abs(spread) * 2.2;
      const cxPct = round2((x1Pct + x2Pct) * 0.5);
      const cyPct = round2(Math.min(y1Pct, y2Pct) - arcLift);
      arrows.push({
        x1Pct,
        y1Pct,
        cxPct,
        cyPct,
        x2Pct,
        y2Pct,
        delayMs: i * 45
      });
    }

    const banner = `➶ -${loss} (${mult}x)`;
    const durationMs = 1280;
    const svgMarkup = buildArrowVolleySvgMarkup(arrows, toPct);
    const layers = [
      {
        type: 'arrow_trajectory',
        fromPct,
        toPct,
        arrowCount,
        arrows,
        durationMs: 650
      },
      {
        type: 'impact_burst',
        xPct: toPct.leftPct,
        yPct: toPct.topPct,
        radiusPct: 2.2,
        color: '#ffd878',
        durationMs: 420
      },
      {
        type: 'text_banner',
        leftPct: toPct.leftPct,
        topPct: round2(toPct.topPct - 3.5),
        text: banner,
        kind: 'normal',
        durationMs
      }
    ];

    let node = null;
    const wrap = this._makeNode('div');
    if (wrap) {
      wrap.className = 'vfx-effect-group vfx-arrow-volley';
      wrap.innerHTML = `${svgMarkup}<div class="vfx-floating-text kind-normal" style="left:${toPct.leftPct}%;top:${round2(toPct.topPct - 3.5)}%">${escapeHtml(banner)}</div>`;
      node = this._mountNode(wrap, durationMs);
    }

    return {
      vfxType: 'arrow_volley',
      fromPct,
      toPct,
      arrows,
      lossToDefender: loss,
      arcMultiplier: mult,
      banner,
      durationMs,
      svgMarkup,
      layers,
      node
    };
  }

  spawnTacticalFireOilRipple({ row, col, burnDamage = 0, bannerText = null } = {}) {
    const centerPct = this._gridToPct(row, col);
    const dmg = Math.max(0, Math.round(finiteOr(burnDamage, 0)));
    const banner = bannerText || `🔥 焚伤 -${dmg}`;
    const durationMs = 1400;

    const rings = [
      { radiusPct: 3.4, strokeWidth: 4.0, color: '#ff6e24', opacity: 0.92, delayMs: 0 },
      { radiusPct: 5.8, strokeWidth: 3.0, color: '#ffae38', opacity: 0.72, delayMs: 90 },
      { radiusPct: 8.2, strokeWidth: 2.0, color: '#ffe078', opacity: 0.48, delayMs: 180 }
    ];

    const embers = [];
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2 + 0.25;
      const dist = 2.6 + (i % 3) * 1.4;
      embers.push({
        dxPct: round2(Math.cos(ang) * dist),
        dyPct: round2(Math.sin(ang) * dist * 0.85 - 1.2),
        sizePx: i % 2 === 0 ? 4.5 : 3.2,
        color: i % 3 === 0 ? '#fff098' : '#ff8c38',
        delayMs: i * 40
      });
    }

    const svgMarkup = buildFireOilSvgMarkup(centerPct, rings, embers);
    const layers = [
      {
        type: 'fire_ripple',
        xPct: centerPct.leftPct,
        yPct: centerPct.topPct,
        rings,
        durationMs: 900
      },
      {
        type: 'flame_embers',
        xPct: centerPct.leftPct,
        yPct: centerPct.topPct,
        embers,
        durationMs: 980
      },
      {
        type: 'text_banner',
        leftPct: centerPct.leftPct,
        topPct: round2(centerPct.topPct - 4.0),
        text: banner,
        kind: 'fire',
        durationMs
      }
    ];

    let node = null;
    const wrap = this._makeNode('div');
    if (wrap) {
      wrap.className = 'vfx-effect-group vfx-fire-oil-ripple';
      wrap.innerHTML = `${svgMarkup}<div class="vfx-floating-text kind-fire" style="left:${centerPct.leftPct}%;top:${round2(centerPct.topPct - 4.0)}%">${escapeHtml(banner)}</div>`;
      node = this._mountNode(wrap, durationMs);
    }

    return {
      vfxType: 'fire_oil_ripple',
      centerPct,
      burnDamage: dmg,
      rings,
      embers,
      banner,
      durationMs,
      svgMarkup,
      layers,
      node
    };
  }

  spawnTacticalPilipaoIceFracture({ row, col, drownedTroops = 0, shatteredTilesCount = 0 } = {}) {
    const centerPct = this._gridToPct(row, col);
    const drowned = Math.max(0, Math.round(finiteOr(drownedTroops, 0)));
    const tileCount = Math.max(1, Math.round(finiteOr(shatteredTilesCount, 3)));
    const banner = `❄ 冰裂溺毙 -${drowned}`;
    const durationMs = 1480;

    const crackCount = Math.min(8, Math.max(5, tileCount + 2));
    const cracks = [];
    for (let i = 0; i < crackCount; i += 1) {
      const baseAng = (i / crackCount) * Math.PI * 2;
      const midDist = 2.6 + (i % 2) * 0.9;
      const endDist = 5.4 + (i % 3) * 1.1;
      const kink = i % 2 === 0 ? 0.22 : -0.22;
      cracks.push({
        width: i % 2 === 0 ? 2.4 : 1.7,
        points: [
          { xPct: centerPct.leftPct, yPct: centerPct.topPct },
          {
            xPct: round2(centerPct.leftPct + Math.cos(baseAng + kink) * midDist),
            yPct: round2(centerPct.topPct + Math.sin(baseAng + kink) * midDist * 0.8)
          },
          {
            xPct: round2(centerPct.leftPct + Math.cos(baseAng) * endDist),
            yPct: round2(centerPct.topPct + Math.sin(baseAng) * endDist * 0.8)
          }
        ]
      });
    }

    const shardCount = Math.min(10, Math.max(6, tileCount + 3));
    const shards = [];
    for (let i = 0; i < shardCount; i += 1) {
      shards.push({
        angleDeg: round2((i / shardCount) * 360 + 18),
        distPct: round2(2.8 + (i % 3) * 1.6),
        sizePx: i % 2 === 0 ? 8 : 6,
        rotationDeg: (i * 47) % 360,
        delayMs: i * 35
      });
    }

    const splashRings = [
      { radiusPct: 4.0, color: '#68d2ff', opacity: 0.82 },
      { radiusPct: 6.8, color: '#b4f2ff', opacity: 0.48 }
    ];

    const svgMarkup = buildIceFractureSvgMarkup(centerPct, cracks, shards, splashRings);
    const layers = [
      {
        type: 'water_splash_ring',
        xPct: centerPct.leftPct,
        yPct: centerPct.topPct,
        splashRings,
        durationMs: 920
      },
      {
        type: 'ice_crack_web',
        xPct: centerPct.leftPct,
        yPct: centerPct.topPct,
        cracks,
        durationMs: 1120
      },
      {
        type: 'ice_shards',
        xPct: centerPct.leftPct,
        yPct: centerPct.topPct,
        shards,
        durationMs: 880
      },
      {
        type: 'text_banner',
        leftPct: centerPct.leftPct,
        topPct: round2(centerPct.topPct - 4.0),
        text: banner,
        kind: 'ice',
        durationMs
      }
    ];

    let node = null;
    const wrap = this._makeNode('div');
    if (wrap) {
      wrap.className = 'vfx-effect-group vfx-pilipao-ice-fracture';
      wrap.innerHTML = `${svgMarkup}<div class="vfx-floating-text kind-ice" style="left:${centerPct.leftPct}%;top:${round2(centerPct.topPct - 4.0)}%">${escapeHtml(banner)}</div>`;
      node = this._mountNode(wrap, durationMs);
    }

    return {
      vfxType: 'pilipao_ice_fracture',
      centerPct,
      drownedTroops: drowned,
      shatteredTilesCount: tileCount,
      cracks,
      shards,
      splashRings,
      banner,
      durationMs,
      svgMarkup,
      layers,
      node
    };
  }
}
