/**
 * 《岳飞传：千里江山 × 三国志14》光荣式 2.5D 斜视大沙盘控制器
 * - 加载 san11_shanhe_relief_hd.jpg (2400×2000 世界坐标) 与 san11_iso_sprites_hd.png/.json
 * - 默认 26° 2.5D 斜视俯仰（1.08x 远山烟岚防黑边），254 座 +20% 放大版 3D 宋城与五人微缩军阵反向竖直立牌补偿
 * - screenToWorld 加入 wy / Math.cos(pitchRad) 逆投影补偿实现 0.00px 精准拾取
 * - 全局屏蔽右键菜单：右键拖拽平移，Shift+右键 0°~45° 调俯仰，滚轮放大 ≥2.65x 无缝俯冲进 16×12 六角战场
 */
import {
  MAP_WORLD_W,
  MAP_WORLD_H,
  FACTIONS,
  CITIES_254,
  STRATEGIC_LANDMARKS,
  BATTLE_SCENARIOS,
  WORLD_ROAD_LINKS,
  WORLD_ARMY_TOKENS,
  getCityByName
} from '../data/world_geography.js';
import {
  resolveScreenLabelLayout,
  computeCityLabelLod,
  LABEL_PRIORITY
} from './map_label_layout.js';

export class SandboxMapController {
  constructor({ canvas, onSelectCity, onDiveToBattle, onReadoutChange }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelectCity = onSelectCity;
    this.onDiveToBattle = onDiveToBattle;
    this.onReadoutChange = onReadoutChange;

    // 2.5D 斜视镜头状态
    this.pitchDeg = 26;
    this.scale = 1.08;
    this.centerX = 1280;
    this.centerY = 1040;
    this.selectedCityId = CITIES_254[0]?.id || null;
    this.minimizedSession = null;
    this.cityStateOverrides = null;
    this._lastLabelLayout = [];

    this._reliefImg = null;
    this._reliefReady = false;
    this._spriteImg = null;
    this._spriteReady = false;
    this._spriteManifest = {};
    this._assetsPromise = null;

    this._dragging = false;
    this._dragButton = -1;
    this._dragMoved = false;
    this._lastX = 0;
    this._lastY = 0;
    this._animFrame = null;
    this._lastTs = 0;
    this._pulsePhase = 0;

    this._loadAssets();
    this._resize();
    this._bindEvents();
    this._startLoop();
  }

  _loadAssets() {
    if (this._assetsPromise) return this._assetsPromise;
    const tasks = [];

    const relief = new Image();
    relief.decoding = 'async';
    tasks.push(new Promise((resolve) => {
      relief.onload = () => {
        this._reliefImg = relief;
        this._reliefReady = true;
        resolve(true);
      };
      relief.onerror = () => resolve(false);
    }));
    relief.src = './assets/map/san11_shanhe_relief_hd.jpg';

    const sp = new Image();
    sp.decoding = 'async';
    tasks.push(new Promise((resolve) => {
      sp.onload = () => {
        this._spriteImg = sp;
        this._spriteReady = true;
        resolve(true);
      };
      sp.onerror = () => resolve(false);
    }));
    sp.src = './assets/map/san11_iso_sprites_hd.png';

    tasks.push(
      fetch('./assets/map/san11_iso_sprites_hd.json')
        .then((r) => r.json())
        .then((data) => {
          this._spriteManifest = data || {};
          return true;
        })
        .catch(() => false)
    );

    this._assetsPromise = Promise.all(tasks);
    return this._assetsPromise;
  }

  whenAssetsReady() {
    return this._loadAssets();
  }

  getPitchCos() {
    return Math.max(0.42, Math.cos((this.pitchDeg * Math.PI) / 180));
  }

  resetCamera() {
    this.pitchDeg = 26;
    this.scale = 1.08;
    this.centerX = 1280;
    this.centerY = 1040;
    this._emitReadout();
  }

  centerOnWorld(wx, wy, targetScale = this.scale) {
    this.centerX = Math.max(200, Math.min(MAP_WORLD_W - 200, wx));
    this.centerY = Math.max(180, Math.min(MAP_WORLD_H - 180, wy));
    this.scale = Math.max(0.55, Math.min(3.2, targetScale));
    this._emitReadout();
  }

  setMinimizedBattleSession(session) {
    this.minimizedSession = session || null;
  }

  screenToWorld(sx, sy) {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.canvas.clientWidth || 1280;
    const h = rect.height || this.canvas.clientHeight || 720;
    const pitchCos = this.getPitchCos();
    const wx = this.centerX + (sx - w * 0.5) / this.scale;
    const wy = this.centerY + (sy - h * 0.5) / (this.scale * pitchCos);
    return { wx, wy };
  }

  worldToScreen(wx, wy) {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.canvas.clientWidth || 1280;
    const h = rect.height || this.canvas.clientHeight || 720;
    const pitchCos = this.getPitchCos();
    return {
      sx: w * 0.5 + (wx - this.centerX) * this.scale,
      sy: h * 0.5 + (wy - this.centerY) * this.scale * pitchCos
    };
  }

  _resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent?.clientWidth || window.innerWidth);
    const h = Math.max(240, parent?.clientHeight || (window.innerHeight - 50));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this._viewW = w;
    this._viewH = h;
    this._dpr = dpr;
  }

  _emitReadout() {
    if (typeof this.onReadoutChange === 'function') {
      this.onReadoutChange({
        pitchDeg: this.pitchDeg,
        scale: this.scale,
        centerX: this.centerX,
        centerY: this.centerY
      });
    }
  }

  _findNearestHotspot(wx, wy, maxRadius = 115) {
    // 若有后台挂起合战，优先命中该战局热点
    if (this.minimizedSession?.projection) {
      const mx = this.minimizedSession.projection.worldX;
      const my = this.minimizedSession.projection.worldY;
      if (Math.hypot(wx - mx, wy - my) <= maxRadius * 1.4) {
        return {
          scenarioKey: this.minimizedSession.scenarioKey,
          restoreOnly: true,
          worldX: mx,
          worldY: my
        };
      }
    }
    let best = null;
    let bestDist = maxRadius;
    for (const sc of BATTLE_SCENARIOS) {
      const d = Math.hypot(wx - sc.worldX, wy - sc.worldY);
      if (d <= bestDist) {
        bestDist = d;
        best = { scenarioKey: sc.key, restoreOnly: false, worldX: sc.worldX, worldY: sc.worldY };
      }
    }
    return best;
  }

  _findCityAt(wx, wy) {
    let best = null;
    let bestD = 34 / Math.max(0.7, this.scale * 0.75);
    for (const c of CITIES_254) {
      const d = Math.hypot(wx - c.x, wy - c.y);
      if (d <= bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2 || e.button === 0 || e.button === 1) {
        this._dragging = true;
        this._dragButton = e.button;
        this._dragMoved = false;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
        this.canvas.classList.add('is-dragging');
        if (e.button === 2) e.preventDefault();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) this._dragMoved = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;

      if (this._dragButton === 2 && e.shiftKey) {
        this.pitchDeg = Math.max(0, Math.min(45, this.pitchDeg - dy * 0.25));
      } else {
        const pitchCos = this.getPitchCos();
        this.centerX = Math.max(120, Math.min(MAP_WORLD_W - 120, this.centerX - dx / this.scale));
        this.centerY = Math.max(120, Math.min(MAP_WORLD_H - 120, this.centerY - dy / (this.scale * pitchCos)));
      }
      this._emitReadout();
    });

    window.addEventListener('mouseup', (e) => {
      if (!this._dragging) return;
      const wasLeftClick = this._dragButton === 0 && !this._dragMoved;
      this._dragging = false;
      this._dragButton = -1;
      this.canvas.classList.remove('is-dragging');

      if (wasLeftClick) {
        const rect = this.canvas.getBoundingClientRect();
        const { wx, wy } = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const city = this._findCityAt(wx, wy);
        if (city) {
          this.selectedCityId = city.id;
          if (typeof this.onSelectCity === 'function') this.onSelectCity(city);
        }
      }
    });

    this.canvas.addEventListener('dblclick', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const { wx, wy } = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const hot = this._findNearestHotspot(wx, wy, 130);
      if (hot && typeof this.onDiveToBattle === 'function') {
        this.onDiveToBattle(hot);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = this.screenToWorld(sx, sy);

      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      const nextScale = Math.max(0.55, Math.min(3.15, this.scale * factor));
      this.scale = nextScale;

      const pitchCos = this.getPitchCos();
      this.centerX = Math.max(120, Math.min(MAP_WORLD_W - 120, before.wx - (sx - (rect.width || this._viewW) * 0.5) / this.scale));
      this.centerY = Math.max(120, Math.min(MAP_WORLD_H - 120, before.wy - (sy - (rect.height || this._viewH) * 0.5) / (this.scale * pitchCos)));
      this._emitReadout();

      if (e.deltaY < 0 && this.scale >= 2.65) {
        const hot = this._findNearestHotspot(before.wx, before.wy, 180)
          || this._findNearestHotspot(this.centerX, this.centerY, 220);
        if (hot && typeof this.onDiveToBattle === 'function') {
          this.onDiveToBattle(hot);
        }
      }
    }, { passive: false });
  }

  _startLoop() {
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - (this._lastTs || ts)) / 1000);
      this._lastTs = ts;
      this._pulsePhase += dt * 3.1;
      this.render();
      this._animFrame = requestAnimationFrame(tick);
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _drawIsoSprite(ctx, spriteKey, wx, wy, drawW, drawH, anchorY = 0.78) {
    const f = this._spriteManifest[spriteKey];
    if (!f || !this._spriteReady || !this._spriteImg) return false;
    ctx.drawImage(
      this._spriteImg,
      f.x, f.y, f.w, f.h,
      wx - drawW * 0.5,
      wy - drawH * anchorY,
      drawW,
      drawH
    );
    return true;
  }

  _getCityFaction(city) {
    return this.cityStateOverrides?.[city?.id]?.faction || city?.faction || 'song_court';
  }

  setCityStateOverrides(cityMap) {
    this.cityStateOverrides = cityMap || null;
  }

  getLastLabelLayoutSummary() {
    const list = this._lastLabelLayout || [];
    let visibleCount = 0;
    let leaderLineCount = 0;
    for (const item of list) {
      if (item.visible) visibleCount += 1;
      if (item.leaderLine) leaderLineCount += 1;
    }
    return {
      total: list.length,
      visibleCount,
      leaderLineCount
    };
  }

  _drawSan11WalledCity(ctx, city, pitchCos) {
    const faction = FACTIONS[this._getCityFaction(city)] || FACTIONS.song_court;
    const isSel = city.id === this.selectedCityId;
    const scaleBoost = 1.20; // +20% 放大版 3D 宋城
    const baseW = (city.tier >= 3 ? 66 : city.tier === 2 ? 48 : 34) * scaleBoost;
    const baseH = baseW * 0.75;

    ctx.save();
    ctx.translate(city.x, city.y);
    ctx.scale(1, 1 / pitchCos); // 反向竖直立牌补偿 (Upright Billboarding)

    // 城底轻阴影
    ctx.fillStyle = 'rgba(10, 16, 22, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 2, baseW * 0.36, baseW * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!this._drawIsoSprite(ctx, city.spriteKey, 0, 4, baseW, baseH, 0.76)) {
      ctx.fillStyle = faction.color;
      ctx.fillRect(-10, -14, 20, 14);
    }

    if (isSel) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, baseW * 0.42, baseW * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawStrategicLandmark(ctx, lm, pitchCos) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.scale(1, 1 / pitchCos);
    this._drawIsoSprite(ctx, lm.spriteKey, 0, 2, 54, 42, 0.78);
    ctx.restore();
  }

  _drawMarchingArmyBanner(ctx, army, pitchCos) {
    const bob = Math.sin(this._pulsePhase * 0.9 + army.x * 0.02) * 2.2;
    ctx.save();
    ctx.translate(army.x, army.y + bob);
    ctx.scale(1, 1 / pitchCos);
    this._drawIsoSprite(ctx, army.spriteKey, 0, 0, 46, 46, 0.80);
    ctx.restore();
  }

  _drawHotspotBeacon(ctx, x, y, _title, isActiveMinimized, pitchCos) {
    const pulse = 0.5 + 0.5 * Math.sin(this._pulsePhase);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1 / pitchCos);

    const ringR = (isActiveMinimized ? 26 : 18) + pulse * 14;
    ctx.strokeStyle = isActiveMinimized
      ? `rgba(255, 198, 68, ${0.95 - pulse * 0.55})`
      : `rgba(255, 92, 68, ${0.88 - pulse * 0.55})`;
    ctx.lineWidth = isActiveMinimized ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.arc(0, -10, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _renderScreenLabels(ctx, w, h) {
    const items = [];
    const metaById = new Map();

    // 1. 交战热点与后台合战脉冲信标（最高优先级）
    for (const sc of BATTLE_SCENARIOS) {
      const isMin = this.minimizedSession?.scenarioKey === sc.key;
      const pos = this.worldToScreen(sc.worldX, sc.worldY);
      const text = isMin
        ? '★ 合战进行中（滚轮推近重返战场）'
        : `⚔ ${sc.shortLabel}（双击/滚轮切入）`;
      ctx.font = isMin ? '700 11.5px "Microsoft YaHei", sans-serif' : '700 10.5px "Microsoft YaHei", sans-serif';
      const width = Math.ceil(ctx.measureText(text).width + 14);
      const height = 18;
      const id = `hotspot:${sc.key}`;
      items.push({
        id,
        anchorX: pos.sx,
        anchorY: pos.sy,
        width,
        height,
        priority: isMin ? LABEL_PRIORITY.minimized_beacon : LABEL_PRIORITY.hotspot,
        preferredOffsetY: isMin ? -64 : -48
      });
      metaById.set(id, { kind: 'hotspot', text, isMin, priority: isMin ? LABEL_PRIORITY.minimized_beacon : LABEL_PRIORITY.hotspot });
    }

    // 2. 254 座城池按 LOD 排版避让
    for (const city of CITIES_254) {
      const isSel = city.id === this.selectedCityId;
      const lod = computeCityLabelLod(city, this.scale, isSel);
      if (lod === 'hidden') continue;
      const pos = this.worldToScreen(city.x, city.y);
      if (pos.sx < -120 || pos.sx > w + 120 || pos.sy < -80 || pos.sy > h + 80) continue;

      const faction = FACTIONS[this._getCityFaction(city)] || FACTIONS.song_court;
      const fullLabel = city.name;
      const label = lod === 'compact' ? fullLabel.replace(/（[^）]*）/g, '').replace(/[府州军]$/, '').slice(0, 4) : fullLabel;
      const isTier3 = city.tier >= 3;
      ctx.font = isTier3 ? '700 11px "Microsoft YaHei", sans-serif' : '600 9.5px "Microsoft YaHei", sans-serif';
      const tw = ctx.measureText(label).width;
      const pillW = Math.ceil(tw + (lod === 'compact' ? 14 : 22));
      const pillH = isTier3 ? 17 : 15;
      const priority = isSel
        ? LABEL_PRIORITY.hotspot - 1
        : city.isCapital
          ? LABEL_PRIORITY.capital
          : isTier3
            ? LABEL_PRIORITY.metropolis
            : city.tier === 2
              ? LABEL_PRIORITY.prefecture
              : LABEL_PRIORITY.city;
      const baseH = (isTier3 ? 66 : city.tier === 2 ? 48 : 34) * 1.2 * 0.75;
      const id = `city:${city.id}`;
      items.push({
        id,
        anchorX: pos.sx,
        anchorY: pos.sy,
        width: pillW,
        height: pillH,
        priority,
        preferredOffsetY: -Math.min(46, Math.max(18, baseH * 0.56))
      });
      metaById.set(id, { kind: 'city', label, faction, isSel, isTier3, lod, priority });
    }

    // 3. 5 支微缩军阵
    for (const army of WORLD_ARMY_TOKENS) {
      const bob = Math.sin(this._pulsePhase * 0.9 + army.x * 0.02) * 2.2;
      const pos = this.worldToScreen(army.x, army.y + bob);
      const faction = FACTIONS[army.faction] || FACTIONS.song_yue;
      const tag = `${army.commander} ${(army.troops / 1000).toFixed(0)}k`;
      ctx.font = '700 9.5px "Microsoft YaHei", sans-serif';
      const tw = Math.ceil(ctx.measureText(tag).width + 10);
      const id = `army:${army.id || army.commander}`;
      items.push({
        id,
        anchorX: pos.sx,
        anchorY: pos.sy,
        width: tw,
        height: 14,
        priority: LABEL_PRIORITY.army,
        preferredOffsetY: -45
      });
      metaById.set(id, { kind: 'army', text: tag, faction, priority: LABEL_PRIORITY.army });
    }

    // 4. 8 处战略地标（scale >= 0.85 时呈现）
    if (this.scale >= 0.85) {
      for (const lm of STRATEGIC_LANDMARKS) {
        const pos = this.worldToScreen(lm.x, lm.y);
        if (pos.sx < -100 || pos.sx > w + 100 || pos.sy < -60 || pos.sy > h + 60) continue;
        const text = lm.name;
        ctx.font = '600 9.5px "Microsoft YaHei", sans-serif';
        const tw = Math.ceil(ctx.measureText(text).width + 12);
        const id = `lm:${lm.id || lm.name}`;
        items.push({
          id,
          anchorX: pos.sx,
          anchorY: pos.sy,
          width: tw,
          height: 14,
          priority: LABEL_PRIORITY.landmark,
          preferredOffsetY: -28
        });
        metaById.set(id, { kind: 'landmark', text, priority: LABEL_PRIORITY.landmark });
      }
    }

    const layout = resolveScreenLabelLayout(items, { viewportW: w, viewportH: h, padding: 4 });
    const itemById = new Map(items.map((it) => [it.id, it]));
    this._lastLabelLayout = layout;

    // 先绘制牵引线（leaderLine）
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 132, 0.58)';
    ctx.lineWidth = 1;
    for (const placed of layout) {
      if (!placed.visible || !placed.leaderLine) continue;
      ctx.beginPath();
      ctx.moveTo(placed.leaderLine.x1, placed.leaderLine.y1);
      ctx.lineTo(placed.leaderLine.x2, placed.leaderLine.y2);
      ctx.stroke();
    }
    ctx.restore();

    // 再按优先级升序绘制可见铭牌（确保高优压在最上层）
    const visiblePlaced = layout
      .filter((p) => p.visible)
      .sort((a, b) => (metaById.get(a.id)?.priority || 0) - (metaById.get(b.id)?.priority || 0));

    for (const placed of visiblePlaced) {
      const meta = metaById.get(placed.id);
      const orig = itemById.get(placed.id);
      if (!meta || !orig) continue;
      const { x, y } = placed;
      const { width, height } = orig;

      if (meta.kind === 'hotspot') {
        ctx.font = meta.isMin ? '700 11.5px "Microsoft YaHei", sans-serif' : '700 10.5px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = meta.isMin ? 'rgba(136, 22, 18, 0.94)' : 'rgba(20, 30, 38, 0.90)';
        ctx.strokeStyle = meta.isMin ? '#ffe066' : 'rgba(255, 166, 98, 0.94)';
        ctx.lineWidth = 1.4;
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);
        ctx.fillStyle = meta.isMin ? '#fff2b8' : '#ffd8b0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.text, x + width * 0.5, y + height * 0.5 + 0.5);
      } else if (meta.kind === 'army') {
        ctx.font = '700 9.5px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = meta.faction.bg;
        ctx.strokeStyle = meta.faction.accent;
        ctx.lineWidth = 1;
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);
        ctx.fillStyle = '#fff8e2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.text, x + width * 0.5, y + height * 0.5 + 0.5);
      } else if (meta.kind === 'landmark') {
        ctx.font = '600 9.5px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = 'rgba(20, 52, 58, 0.86)';
        ctx.strokeStyle = 'rgba(126, 214, 206, 0.82)';
        ctx.lineWidth = 0.9;
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);
        ctx.fillStyle = '#dffcf8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.text, x + width * 0.5, y + height * 0.5 + 0.5);
      } else {
        ctx.fillStyle = 'rgba(14, 22, 28, 0.86)';
        ctx.strokeStyle = meta.isSel ? '#ffe066' : meta.faction.accent;
        ctx.lineWidth = meta.isSel ? 1.5 : 0.9;
        ctx.fillRect(x, y, width, height);
        ctx.strokeRect(x, y, width, height);

        if (meta.lod === 'full') {
          ctx.fillStyle = meta.faction.color;
          ctx.fillRect(x + 1, y + 1, 14, height - 2);
          ctx.fillStyle = '#fff5d6';
          ctx.font = '700 9px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(meta.faction.shortName.slice(0, 1), x + 8, y + height * 0.5 + 0.5);

          ctx.fillStyle = '#fff6e0';
          ctx.font = meta.isTier3 ? '700 11px "Microsoft YaHei", sans-serif' : '600 9.5px "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(meta.label, x + 18, y + height * 0.5 + 0.5);
        } else {
          ctx.fillStyle = meta.faction.color;
          ctx.fillRect(x + 1, y + 1, 3, height - 2);
          ctx.fillStyle = '#f2e8cc';
          ctx.font = '600 9.5px "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(meta.label, x + 7, y + height * 0.5 + 0.5);
        }
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this._viewW || 1280;
    const h = this._viewH || 720;
    const dpr = this._dpr || 1;
    const pitchCos = this.getPitchCos();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 宋青绿远山烟岚底色防黑边
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#22424f');
    bgGrad.addColorStop(0.55, '#162b35');
    bgGrad.addColorStop(1, '#0e1920');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(this.scale, this.scale * pitchCos);
    ctx.translate(-this.centerX, -this.centerY);

    // 1. 千里江山高清浮雕底图（2400×2000 世界坐标系，零误差对齐）
    if (this._reliefReady && this._reliefImg) {
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this._reliefImg, 0, 0, MAP_WORLD_W, MAP_WORLD_H);
    }

    // 2. 干线漕运与驿道
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(255, 224, 146, 0.36)';
    ctx.lineWidth = 2.0;
    for (const [n1, n2] of WORLD_ROAD_LINKS) {
      const c1 = getCityByName(n1);
      const c2 = getCityByName(n2);
      if (!c1 || !c2) continue;
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 深度排序渲染 254 座城池、地标与五人微缩军阵（反向竖直立牌补偿）
    const drawItems = [];
    for (const c of CITIES_254) drawItems.push({ y: c.y, kind: 'city', data: c });
    for (const lm of STRATEGIC_LANDMARKS) drawItems.push({ y: lm.y + 1, kind: 'lm', data: lm });
    for (const army of WORLD_ARMY_TOKENS) drawItems.push({ y: army.y + 2, kind: 'army', data: army });
    drawItems.sort((a, b) => a.y - b.y);

    for (const item of drawItems) {
      if (item.kind === 'city') this._drawSan11WalledCity(ctx, item.data, pitchCos);
      else if (item.kind === 'lm') this._drawStrategicLandmark(ctx, item.data, pitchCos);
      else this._drawMarchingArmyBanner(ctx, item.data, pitchCos);
    }

    // 4. 交战热点脉冲光圈
    for (const sc of BATTLE_SCENARIOS) {
      const isMin = this.minimizedSession?.scenarioKey === sc.key;
      this._drawHotspotBeacon(ctx, sc.worldX, sc.worldY, sc.shortLabel, isMin, pitchCos);
    }

    ctx.restore();

    // 5. 屏幕空间标签避让与 LOD 排版 Pass（仍保持 dpr 坐标系）
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._renderScreenLabels(ctx, w, h);
    ctx.restore();
  }
}
