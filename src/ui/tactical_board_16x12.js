/**
 * 《岳飞传：山河百业志》V2.0 16×12 水陆关塞回合制战术战棋交互视图控制器
 * （src/ui/tactical_board_16x12.js — 《千里江山图》2.5D 青绿金碧立体底图 × 《三国志 14》正六角蜂窝涂色·四重平衡兵站行粮珠·宋画立绘阵型横牌与斜切战法特写版）
 *
 * 100% 单向状态流绑定 game_runtime.js -> dispatchPlayerAction：
 * - TACTICAL_MOVE_UNIT / TACTICAL_ATTACK_UNIT / TACTICAL_BREACH_STRUCTURE
 * - TACTICAL_DETONATE_FIRE_OIL_TRAP / TACTICAL_PILIPAO_ICE_BOMBARD / TACTICAL_TRIGGER_VANGUARD_DUEL
 * - TACTICAL_RUN_AI_AND_END_ROUND / COMMIT_TACTICAL_BATTLE_RESULT
 */

import {
  TROOP_SAN14_FORMATION_MAP,
  computeReachableGrids,
  computeRelativeAttackArc,
  evaluateSan14SupplyLines,
  getActiveFortAt,
  getHexNeighborAtEdge16x12,
  getLivingUnits,
  getTerritoryControlSummary,
  getTile,
  getUnitAt,
  getUnitEffectiveRange,
  manhattanDist
} from '../engine/tactical_battle_16x12.js';
import {
  generatePersonagePortraitSvg,
  resolvePersonagePortraitSpec
} from './song_portrait_and_relic_svg.js';

const FACING_ARROW = { N: '▲北', S: '▼南', E: '▶东', W: '◀西' };

const TERRAIN_LABELS = {
  plain: '平川',
  high_ground: '高坡',
  pass_ridge: '绝壁山脊',
  pass_fort_slot: '关塞工事',
  city_wall: '州府城垣',
  city_gate: '瓮城城门',
  shallow_river: '江河浅滩',
  deep_river: '大江深水',
  frozen_ice_shallow: '浅滩冰面',
  frozen_ice_deep: '江心厚冰',
  broken_water: '破冰深渊'
};

const SUPPLY_STATUS_LABELS = {
  supplied: '兵站直通（涂色协防+10%）',
  water_self_sufficient: '水路漕运自给（永不断粮）',
  harassed_unbroken: '游骑袭扰（敌<35%兵力·未断道）',
  ration_buffer: '随军行粮维持（100%满战力）',
  exhausted: '匮粮疲敝（攻-20%/士气-12·可操控）'
};

const TACTICAL_BG_URLS = {
  mountain_pass_fortress_16x12: './assets/map/tac_bg_mountain_pass_hd.jpg',
  river_crossing_16x12: './assets/map/tac_bg_river_crossing_hd.jpg',
  frozen_river_16x12: './assets/map/tac_bg_frozen_river_hd.jpg',
  walled_prefecture_siege_16x12: './assets/map/tac_bg_walled_siege_hd.jpg'
};

const TACTICAL_SPRITE_ATLAS_URL = './assets/map/san11_tactical_sprites_hd.png';

const TACTICAL_SPRITE_MANIFEST = {
  buren_heavy_infantry__song__S: { x: 0, y: 0, w: 160, h: 140 },
  buren_heavy_infantry__song__N: { x: 160, y: 0, w: 160, h: 140 },
  buren_heavy_infantry__enemy__S: { x: 320, y: 0, w: 160, h: 140 },
  buren_heavy_infantry__enemy__N: { x: 480, y: 0, w: 160, h: 140 },
  mazha_shock_infantry__song__S: { x: 640, y: 0, w: 160, h: 140 },
  mazha_shock_infantry__song__N: { x: 800, y: 0, w: 160, h: 140 },
  mazha_shock_infantry__enemy__S: { x: 960, y: 0, w: 160, h: 140 },
  mazha_shock_infantry__enemy__N: { x: 1120, y: 0, w: 160, h: 140 },
  shenbi_crossbowmen__song__S: { x: 1280, y: 0, w: 160, h: 140 },
  shenbi_crossbowmen__song__N: { x: 1440, y: 0, w: 160, h: 140 },
  shenbi_crossbowmen__enemy__S: { x: 1600, y: 0, w: 160, h: 140 },
  shenbi_crossbowmen__enemy__N: { x: 1760, y: 0, w: 160, h: 140 },
  beiwei_heavy_cavalry__song__S: { x: 0, y: 140, w: 160, h: 140 },
  beiwei_heavy_cavalry__song__N: { x: 160, y: 140, w: 160, h: 140 },
  beiwei_heavy_cavalry__enemy__S: { x: 320, y: 140, w: 160, h: 140 },
  beiwei_heavy_cavalry__enemy__N: { x: 480, y: 140, w: 160, h: 140 },
  jurchen_tiefutu_cavalry__song__S: { x: 640, y: 140, w: 160, h: 140 },
  jurchen_tiefutu_cavalry__song__N: { x: 800, y: 140, w: 160, h: 140 },
  jurchen_tiefutu_cavalry__enemy__S: { x: 960, y: 140, w: 160, h: 140 },
  jurchen_tiefutu_cavalry__enemy__N: { x: 1120, y: 140, w: 160, h: 140 },
  xixia_tieyaozi_cavalry__song__S: { x: 1280, y: 140, w: 160, h: 140 },
  xixia_tieyaozi_cavalry__song__N: { x: 1440, y: 140, w: 160, h: 140 },
  xixia_tieyaozi_cavalry__enemy__S: { x: 1600, y: 140, w: 160, h: 140 },
  xixia_tieyaozi_cavalry__enemy__N: { x: 1760, y: 140, w: 160, h: 140 },
  steppe_light_cavalry__song__S: { x: 0, y: 280, w: 160, h: 140 },
  steppe_light_cavalry__song__N: { x: 160, y: 280, w: 160, h: 140 },
  steppe_light_cavalry__enemy__S: { x: 320, y: 280, w: 160, h: 140 },
  steppe_light_cavalry__enemy__N: { x: 480, y: 280, w: 160, h: 140 },
  paddle_wheel_navy__song__S: { x: 640, y: 280, w: 160, h: 140 },
  paddle_wheel_navy__song__N: { x: 800, y: 280, w: 160, h: 140 },
  paddle_wheel_navy__enemy__S: { x: 960, y: 280, w: 160, h: 140 },
  paddle_wheel_navy__enemy__N: { x: 1120, y: 280, w: 160, h: 140 },
  fort_yangma_fortress: { x: 1280, y: 280, w: 160, h: 140 },
  fort_shenbi_crossbow_tower: { x: 1440, y: 280, w: 160, h: 140 },
  fort_military_music_terrace: { x: 1600, y: 280, w: 160, h: 140 },
  fort_caltrop_abatis: { x: 1760, y: 280, w: 160, h: 140 },
  fort_fierce_fire_oil_trap: { x: 0, y: 420, w: 160, h: 140 },
  fort_ruin: { x: 160, y: 420, w: 160, h: 140 },
  city_gate_intact: { x: 320, y: 420, w: 160, h: 140 },
  city_gate_breached: { x: 480, y: 420, w: 160, h: 140 },
  bamboo_raft: { x: 640, y: 420, w: 160, h: 140 },
  fire_sea_patch: { x: 800, y: 420, w: 160, h: 140 },
  broken_ice_hole: { x: 960, y: 420, w: 160, h: 140 }
};

const PROCEDURAL_TERRAIN_FILL = {
  plain: '#648550',
  high_ground: '#4a8e6c',
  pass_ridge: '#2c6878',
  pass_fort_slot: '#7c6a4c',
  city_wall: '#686e78',
  city_gate: '#8a6848',
  shallow_river: '#489894',
  deep_river: '#164256',
  frozen_ice_shallow: '#9ed0dc',
  frozen_ice_deep: '#72aec6',
  broken_water: '#0e283c'
};

/**
 * 计算 16×12 错行尖顶正六角格（Pointy-Top Offset Hex）像素中心与六顶点
 * 奇偶行错位 0.5 * hexDx，与 .tac-cell DOM (padding-right: 1/33, 偶行 translateX(50%)) 0.00px 严丝合缝对齐
 */
export function computeOffsetHexGeometry(row, col, cssW, cssH, insetPx = 0) {
  const hexDx = cssW / 16.5;
  const hexDy = cssH / 12.0;
  const shiftX = (row % 2 === 0) ? 0.5 * hexDx : 0;
  const cx = (col - 0.5) * hexDx + shiftX;
  const cy = (row - 0.5) * hexDy;
  const hw = Math.max(4, hexDx * 0.5 - insetPx);
  const apexH = Math.max(4, (hexDy * 2) / 3 - insetPx * 1.08);
  const shoulderH = apexH * 0.5;
  // 顶点顺序与 getHexNeighborAtEdge16x12(r, c, edgeIndex 0..5) 一一对应：
  // V0: 右下肩 -> V1: 下尖 -> V2: 左下肩 -> V3: 左上肩 -> V4: 上尖 -> V5: 右上肩
  // Edge 0(V0->V1): SE | Edge 1(V1->V2): SW | Edge 2(V2->V3): W | Edge 3(V3->V4): NW | Edge 4(V4->V5): NE | Edge 5(V5->V0): E
  const vertices = [
    { x: cx + hw, y: cy + shoulderH },
    { x: cx, y: cy + apexH },
    { x: cx - hw, y: cy + shoulderH },
    { x: cx - hw, y: cy - shoulderH },
    { x: cx, y: cy - apexH },
    { x: cx + hw, y: cy - shoulderH }
  ];
  return { cx, cy, hexDx, hexDy, vertices };
}

export class TacticalBoard16x12Controller {
  constructor({ modalEl, gridEl, sidebarEl, titleEl, onDispatchAction, onNotify, onBattleCommitted, onPlayCue = null, vfxCtrl = null, onSeamlessZoomOutToWorld = null }) {
    this.modalEl = modalEl;
    this.gridEl = gridEl;
    this.sidebarEl = sidebarEl;
    this.titleEl = titleEl;
    this.onDispatchAction = onDispatchAction;
    this.onNotify = onNotify;
    this.onBattleCommitted = onBattleCommitted;
    this.onPlayCue = onPlayCue;
    this.vfxCtrl = vfxCtrl;
    this.onSeamlessZoomOutToWorld = onSeamlessZoomOutToWorld;

    // 光荣《三国志》一体化满屏 2.5D 斜视镜头与右键拖拽参数
    this.camZoom = 1.08;
    this.camPanX = 0;
    this.camPanY = 0;
    this.camPitchDeg = 32;
    this.minimizedToWorldMap = false;
    this._camEventsBound = false;
    this._rmbDragging = false;
    this._rmbLastX = 0;
    this._rmbLastY = 0;

    this.state = null;
    this.selectedUnitId = null;
    this.preferredFacing = null;
    this.useFireOilArrow = false;
    this.iceBombardMode = false;

    this._backdropCanvas = null;
    this._cutinEl = null;
    this._cutinTimer = null;
    this._miniPortraitCache = new Map();
    this._spriteImg = null;
    this._spriteReady = false;
    this._bgImages = {};
    this._bgReady = {};
    this._hdLoadPromise = null;
    this._lastVisualMetrics = {
      battlefieldType: null,
      hexHoneycombActive: true,
      hdBackdropActive: false,
      hdTroopSpritesActive: false,
      renderedSquadCount: 0,
      renderedFortCount: 0,
      paintedHexCount: 0,
      activeSupplyLinesCount: 0
    };
  }

  _playCue(cueName, opts = {}) {
    if (typeof this.onPlayCue === 'function') {
      this.onPlayCue(cueName, opts);
    }
  }

  getLastTacticalVisualMetrics() {
    return { ...this._lastVisualMetrics };
  }

  whenHdAssetsReady() {
    this._ensureHdTacticalAssets();
    return this._hdLoadPromise || Promise.resolve(true);
  }

  _getMiniCommanderPortraitSvg(unit) {
    const cacheKey = `${unit.commanderId || unit.commanderName}__24`;
    if (this._miniPortraitCache.has(cacheKey)) {
      return this._miniPortraitCache.get(cacheKey);
    }
    const cmdRef = unit.commanderId || {
      id: `cmd_${unit.id}`,
      name: unit.commanderName,
      stats: unit.commanderStats
    };
    const svg = generatePersonagePortraitSvg(cmdRef, {
      state: this.state,
      forceCombatAttire: true,
      size: 24,
      showSeal: false
    });
    this._miniPortraitCache.set(cacheKey, svg);
    return svg;
  }

  _ensureHdTacticalAssets() {
    if (this._hdLoadPromise || typeof Image === 'undefined') {
      return;
    }
    const tasks = [];

    const spImg = new Image();
    spImg.decoding = 'async';
    tasks.push(new Promise((resolve) => {
      spImg.onload = () => {
        this._spriteImg = spImg;
        this._spriteReady = true;
        this._repaintCanvasIfOpen();
        resolve(true);
      };
      spImg.onerror = () => resolve(false);
    }));
    spImg.src = TACTICAL_SPRITE_ATLAS_URL;

    for (const [bType, url] of Object.entries(TACTICAL_BG_URLS)) {
      const bg = new Image();
      bg.decoding = 'async';
      tasks.push(new Promise((resolve) => {
        bg.onload = () => {
          this._bgImages[bType] = bg;
          this._bgReady[bType] = true;
          this._repaintCanvasIfOpen();
          resolve(true);
        };
        bg.onerror = () => resolve(false);
      }));
      bg.src = url;
    }

    this._hdLoadPromise = Promise.all(tasks);
  }

  _repaintCanvasIfOpen() {
    const ctx = this.state?.activeModalContext;
    if (ctx?.modalType === 'tactical_battle_16x12' && ctx?.tacticalSession && this.modalEl?.classList?.contains?.('open')) {
      const sess = ctx.tacticalSession;
      const selectedUnit = sess.units.find((u) => u.id === this.selectedUnitId && !u.eliminated && u.troops > 0) || null;
      this._bindStageCameraControls();
    this._applyCameraTransform();
    this._paintTacticalBackdropCanvas(sess, selectedUnit);
    }
  }


  _applyCameraTransform() {
    const stage = this.gridEl?.parentElement;
    if (!stage || !stage.style) return;
    stage.style.setProperty('--tac-pitch', `${this.camPitchDeg.toFixed(1)}deg`);
    stage.style.setProperty('--tac-neg-pitch', `${(-this.camPitchDeg).toFixed(1)}deg`);
    stage.style.transform = `perspective(1280px) translate3d(${this.camPanX.toFixed(1)}px, ${this.camPanY.toFixed(1)}px, 0) scale(${this.camZoom.toFixed(3)}) rotateX(${this.camPitchDeg.toFixed(1)}deg)`;
    if (this._camHudEl) {
      this._camHudEl.querySelector('.tac-cam-readout').textContent =
        `2.5D斜视 ${Math.round(this.camPitchDeg)}° · 缩放 ${this.camZoom.toFixed(2)}x（右键拖视角 / Shift+右键调斜度 / 滚轮后拉回大沙盘）`;
    }
  }

  resetCameraView() {
    this.camZoom = 1.08;
    this.camPanX = 0;
    this.camPanY = 0;
    this.camPitchDeg = 32;
    this._applyCameraTransform();
  }

  minimizeToWorldMap() {
    const sess = this.state?.activeModalContext?.tacticalSession;
    if (!sess) return;
    this.minimizedToWorldMap = true;
    this.modalEl?.classList?.remove('open');
    if (typeof this.onSeamlessZoomOutToWorld === 'function') {
      this.onSeamlessZoomOutToWorld(sess);
    } else if (typeof this.onNotify === 'function') {
      this.onNotify(`已无缝拉升回全域大沙盘（【${sess.projection?.locationName || '前线'}】合战后台保留，滚轮推近城关即可重返）`);
    }
  }

  restoreFromWorldMap() {
    if (!this.state?.activeModalContext?.tacticalSession) return;
    this.minimizedToWorldMap = false;
    this.camZoom = Math.max(1.04, this.camZoom);
    this.modalEl?.classList?.add('open');
    this._applyCameraTransform();
    this.render();
  }

  _bindStageCameraControls() {
    if (this._camEventsBound || typeof window === 'undefined') return;
    const stage = this.gridEl?.parentElement;
    const wrap = stage?.parentElement;
    if (!stage || !wrap || typeof wrap.addEventListener !== 'function') return;
    this._camEventsBound = true;

    if (typeof document?.createElement === 'function' && !this._camHudEl) {
      const hud = document.createElement('div');
      hud.className = 'tac-seamless-cam-hud';
      hud.innerHTML = `
        <button type="button" class="btn-sm btn-gold tac-btn-pullout">🔍 缩回大沙盘 (保留战局)</button>
        <span class="tac-cam-readout">2.5D斜视 32° · 缩放 1.08x（右键拖视角 / Shift+右键调斜度 / 滚轮后拉回大沙盘）</span>
        <button type="button" class="btn-sm tac-btn-cam-reset">复位视角</button>
      `;
      wrap.appendChild(hud);
      this._camHudEl = hud;
      hud.querySelector('.tac-btn-pullout')?.addEventListener('click', () => this.minimizeToWorldMap());
      hud.querySelector('.tac-btn-cam-reset')?.addEventListener('click', () => this.resetCameraView());
    }

    wrap.addEventListener('contextmenu', (e) => e.preventDefault());

    wrap.addEventListener('mousedown', (e) => {
      if (e.button === 2 || e.button === 1) {
        e.preventDefault();
        this._rmbDragging = true;
        this._rmbLastX = e.clientX;
        this._rmbLastY = e.clientY;
        wrap.classList?.add('is-rmb-dragging');
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this._rmbDragging) return;
      const dx = e.clientX - this._rmbLastX;
      const dy = e.clientY - this._rmbLastY;
      this._rmbLastX = e.clientX;
      this._rmbLastY = e.clientY;
      if (e.shiftKey) {
        this.camPitchDeg = Math.max(0, Math.min(45, this.camPitchDeg - dy * 0.25));
      } else {
        this.camPanX = Math.max(-420, Math.min(420, this.camPanX + dx));
        this.camPanY = Math.max(-280, Math.min(280, this.camPanY + dy));
      }
      this._applyCameraTransform();
    });

    window.addEventListener('mouseup', (e) => {
      if (this._rmbDragging && (e.button === 2 || e.button === 1)) {
        this._rmbDragging = false;
        wrap.classList?.remove('is-rmb-dragging');
      }
    });

    wrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.10 : 0.90;
      const nextZoom = this.camZoom * factor;
      if (e.deltaY > 0 && nextZoom < 0.76 && this.state?.activeModalContext?.tacticalSession?.status === 'ongoing') {
        this.minimizeToWorldMap();
        return;
      }
      this.camZoom = Math.max(0.76, Math.min(1.95, nextZoom));
      this._applyCameraTransform();
    }, { passive: false });
  }

  _ensureStageOverlayElements() {
    const parent = this.gridEl?.parentElement;
    if (!parent || typeof document === 'undefined' || typeof document.createElement !== 'function' || typeof parent.insertBefore !== 'function') {
      return null;
    }
    if (!this._backdropCanvas) {
      const cv = document.createElement('canvas');
      if (cv && typeof cv.getContext === 'function') {
        cv.id = 'tactical-backdrop-canvas';
        cv.className = 'tactical-backdrop-canvas';
        parent.insertBefore(cv, this.gridEl);
        this._backdropCanvas = cv;
      }
    }
    if (!this._cutinEl && typeof parent.appendChild === 'function') {
      const cut = document.createElement('div');
      cut.id = 'tactical-san14-cutin';
      cut.className = 'tac-san14-cutin';
      parent.appendChild(cut);
      this._cutinEl = cut;
    }
    return this._backdropCanvas;
  }

  /**
   * 触发《三国志 14》斜切金边宋画武将立绘战法特写横幅（Cut-in）
   */
  triggerSan14TacticCutIn({ unit, tacticTitle, subtitle, theme = 'crimson' }) {
    this._ensureStageOverlayElements();
    if (!this._cutinEl || !unit) return;

    const cmdRef = unit.commanderId || {
      id: `cmd_${unit.id}`,
      name: unit.commanderName,
      stats: unit.commanderStats
    };
    const portraitSvg = generatePersonagePortraitSvg(cmdRef, {
      state: this.state,
      forceCombatAttire: true,
      size: 62,
      showSeal: false
    });
    const formName = TROOP_SAN14_FORMATION_MAP[unit.troopTypeId] || '军阵';

    this._cutinEl.className = `tac-san14-cutin theme-${theme} show`;
    this._cutinEl.innerHTML = `
      <div class="tac-cutin-portrait">${portraitSvg}</div>
      <div class="tac-cutin-texts">
        <div class="tac-cutin-title">${tacticTitle}</div>
        <div class="tac-cutin-sub">${unit.commanderName}【${formName}阵】 · ${subtitle}</div>
      </div>
      <div class="tac-cutin-seal">战法<br>发动</div>
    `;

    if (this._cutinTimer) clearTimeout(this._cutinTimer);
    this._cutinTimer = setTimeout(() => {
      if (this._cutinEl) this._cutinEl.classList.remove('show');
    }, 2450);
  }

  _drawAtlasSprite(ctx, spriteKey, cx, cy, destW, destH, flipX = false, alpha = 1.0) {
    const frame = TACTICAL_SPRITE_MANIFEST[spriteKey];
    if (!frame || !this._spriteReady || !this._spriteImg) return false;
    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(
      this._spriteImg,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      -destW * 0.5,
      -destH * 0.5,
      destW,
      destH
    );
    ctx.restore();
    return true;
  }

  _resolveUnitPaletteKey(sess, unit) {
    if (unit.troopTypeId === 'jurchen_tiefutu_cavalry' || unit.troopTypeId === 'xixia_tieyaozi_cavalry') {
      return 'enemy';
    }
    return unit.side === sess.playerSide ? 'song' : 'enemy';
  }

  /**
   * 按 16×12 奇偶错行正六角格水平偏移绘制《千里江山图》2.5D 高清立体底图，
   * 确保第6行绝壁关口与第9行瓮城双桥 0.00px 对齐至对应六角格中心
   */
  _drawHexAlignedShanheBackdrop(ctx, bgImg, cssW, cssH) {
    const hexDx = cssW / 16.5;
    const destRowW = 16.0 * hexDx;
    const srcW = bgImg.naturalWidth || 1600;
    const srcH = bgImg.naturalHeight || 1200;
    const strips = 96; // 每行 8 条平滑余弦插值扫描带，山脊与河岸丝滑连续无折痕
    const dyCss = cssH / strips;
    const dySrc = srcH / strips;

    for (let s = 0; s < strips; s += 1) {
      const yMid = (s + 0.5) * dyCss;
      const rowFloat = (yMid / (cssH / 12.0)) + 0.5; // 1.0 at row 1 center, 2.0 at row 2 center...
      // row 1,3,5,7,9,11 -> evenWeight = 0; row 2,4,6,8,10,12 -> evenWeight = 1
      const evenWeight = 0.5 - 0.5 * Math.cos((rowFloat - 1.0) * Math.PI);
      const shiftX = evenWeight * 0.5 * hexDx;
      const sy = s * dySrc;
      const dy = s * dyCss;

      // 左缘与右缘无缝延展补齐 0.5 * hexDx 错行边角
      if (shiftX > 0.5) {
        ctx.drawImage(bgImg, 0, sy, 14, dySrc + 0.6, 0, dy, shiftX + 1, dyCss + 0.6);
      }
      ctx.drawImage(bgImg, 0, sy, srcW, dySrc + 0.6, shiftX, dy, destRowW, dyCss + 0.6);
      const rightGap = cssW - (shiftX + destRowW);
      if (rightGap > 0.5) {
        ctx.drawImage(bgImg, srcW - 14, sy, 14, dySrc + 0.6, shiftX + destRowW - 1, dy, rightGap + 1.5, dyCss + 0.6);
      }
    }
  }

  _traceHexPath(ctx, vertices) {
    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < 6; i += 1) {
      ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
  }

  _paintTacticalBackdropCanvas(sess, selectedUnit) {
    const cv = this._ensureStageOverlayElements();
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    evaluateSan14SupplyLines(sess);

    const rect = typeof this.gridEl.getBoundingClientRect === 'function'
      ? this.gridEl.getBoundingClientRect()
      : { width: 990, height: 616 };
    const cssW = Math.max(660, Math.round(rect.width || 990));
    const cssH = Math.max(440, Math.round(rect.height || 616));
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (cv.width !== targetW || cv.height !== targetH) {
      cv.width = targetW;
      cv.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

    const bType = sess.projection?.battlefieldType || 'walled_prefecture_siege_16x12';
    const bgImg = this._bgReady[bType] ? this._bgImages[bType] : null;

    if (bgImg) {
      this._drawHexAlignedShanheBackdrop(ctx, bgImg, cssW, cssH);
    } else {
      ctx.fillStyle = '#1b2824';
      ctx.fillRect(0, 0, cssW, cssH);
      for (let r = 1; r <= 12; r += 1) {
        for (let c = 1; c <= 16; c += 1) {
          const tile = getTile(sess, r, c);
          const g = computeOffsetHexGeometry(r, c, cssW, cssH, 0.3);
          this._traceHexPath(ctx, g.vertices);
          ctx.fillStyle = PROCEDURAL_TERRAIN_FILL[tile?.terrain] || '#648550';
          ctx.fill();
        }
      }
    }

    // 1. 《三国志 14》正六角蜂窝土地涂色层 + 集团外轮廓高光疆界线
    const hexTerritory = sess.hexTerritory || {};
    const exhaustedUnitHexes = new Set(
      getLivingUnits(sess)
        .filter((u) => u.supplyStatus === 'exhausted')
        .map((u) => `${u.row},${u.col}`)
    );

    let paintedHexCount = 0;
    for (let r = 1; r <= 12; r += 1) {
      for (let c = 1; c <= 16; c += 1) {
        const key = `${r},${c}`;
        const tile = getTile(sess, r, c);
        if (!tile || tile.terrain === 'pass_ridge' || tile.terrain === 'city_wall') continue;

        const owner = hexTerritory[key] || null;
        const g = computeOffsetHexGeometry(r, c, cssW, cssH, 0.6);
        this._traceHexPath(ctx, g.vertices);

        if (owner) {
          paintedHexCount += 1;
          const isPlayerSide = owner === sess.playerSide;
          const isExhaustedCell = exhaustedUnitHexes.has(key);
          if (isExhaustedCell) {
            ctx.fillStyle = 'rgba(148, 48, 192, 0.28)';
          } else if (isPlayerSide) {
            ctx.fillStyle = 'rgba(198, 44, 34, 0.22)';
          } else {
            ctx.fillStyle = 'rgba(34, 114, 178, 0.23)';
          }
          ctx.fill();
          ctx.strokeStyle = isPlayerSide ? 'rgba(255, 196, 146, 0.22)' : 'rgba(148, 212, 255, 0.22)';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // 仅在涂色集团外沿边线绘制《三国志 14》标志性高光疆界带
          const borderG = computeOffsetHexGeometry(r, c, cssW, cssH, 1.4);
          ctx.strokeStyle = isExhaustedCell
            ? 'rgba(228, 142, 255, 0.90)'
            : (isPlayerSide ? 'rgba(255, 142, 92, 0.88)' : 'rgba(112, 204, 255, 0.88)');
          ctx.lineWidth = 2.4;
          for (let ek = 0; ek < 6; ek += 1) {
            const nb = getHexNeighborAtEdge16x12(r, c, ek);
            const nbTile = nb ? getTile(sess, nb.row, nb.col) : null;
            const nbBlocked = !nb || !nbTile || nbTile.terrain === 'pass_ridge' || nbTile.terrain === 'city_wall';
            const nbOwner = (!nbBlocked && nb) ? (hexTerritory[`${nb.row},${nb.col}`] || null) : null;
            if (nbOwner !== owner) {
              const p1 = borderG.vertices[ek];
              const p2 = borderG.vertices[(ek + 1) % 6];
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        } else {
          // 中立未涂色格：宋锦细金蜂窝丝线
          ctx.strokeStyle = 'rgba(248, 234, 194, 0.17)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
    }

    // 2. 四重平衡兵站补给虚线（直通金/青线 · 游骑袭扰银琥珀线 · 截断警示符号）
    let activeSupplyLinesCount = 0;
    for (const unit of getLivingUnits(sess)) {
      const path = unit.supplyPath;
      if (Array.isArray(path) && path.length >= 2) {
        activeSupplyLinesCount += 1;
        const isPlayerSide = unit.side === sess.playerSide;
        const isHarassed = unit.supplyStatus === 'harassed_unbroken';
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < path.length; i += 1) {
          const pt = computeOffsetHexGeometry(path[i].row, path[i].col, cssW, cssH, 0);
          if (i === 0) ctx.moveTo(pt.cx, pt.cy);
          else ctx.lineTo(pt.cx, pt.cy);
        }
        ctx.strokeStyle = isHarassed
          ? 'rgba(255, 206, 98, 0.48)'
          : (isPlayerSide ? 'rgba(255, 190, 62, 0.42)' : 'rgba(84, 194, 255, 0.40)');
        ctx.lineWidth = 4.2;
        ctx.stroke();

        ctx.strokeStyle = isHarassed
          ? 'rgba(255, 240, 178, 0.90)'
          : (isPlayerSide ? 'rgba(255, 242, 162, 0.88)' : 'rgba(196, 240, 255, 0.85)');
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    const hexDx = cssW / 16.5;
    const hexDy = cssH / 12.0;

    // 3. 动态可破坏地形层（破冰深渊 / 州府完好或已轰破瓮城谯楼）
    for (let r = 1; r <= 12; r += 1) {
      for (let c = 1; c <= 16; c += 1) {
        const tile = getTile(sess, r, c);
        if (!tile) continue;
        const { cx, cy } = computeOffsetHexGeometry(r, c, cssW, cssH, 0);

        if (tile.terrain === 'broken_water') {
          if (!this._drawAtlasSprite(ctx, 'broken_ice_hole', cx, cy, hexDx * 1.12, hexDy * 1.16)) {
            ctx.fillStyle = '#0c273b';
            ctx.beginPath();
            ctx.ellipse(cx, cy, hexDx * 0.40, hexDy * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tile.terrain === 'city_gate') {
          const gateKey = tile.gateDurability > 0 ? 'city_gate_intact' : 'city_gate_breached';
          this._drawAtlasSprite(ctx, gateKey, cx, cy - hexDy * 0.10, hexDx * 1.22, hexDy * 1.26);
        }
      }
    }

    // 4. 五槽雄关 3D 工事模型
    let fortCount = 0;
    for (const fort of sess.fortifications || []) {
      const fr = fort.row || fort.gridRow || 6;
      const fc = fort.col || fort.gridCol || 8;
      const { cx, cy } = computeOffsetHexGeometry(fr, fc, cssW, cssH, 0);
      const spKey = (fort.destroyed || fort.detonated || fort.durability <= 0)
        ? 'fort_ruin'
        : (`fort_${fort.fortId}` in TACTICAL_SPRITE_MANIFEST ? `fort_${fort.fortId}` : 'fort_yangma_fortress');
      if (this._drawAtlasSprite(ctx, spKey, cx, cy - hexDy * 0.08, hexDx * 1.06, hexDy * 1.10)) {
        fortCount += 1;
      }
    }

    // 5. 九龙猛火油烈焰火海动态图层
    for (let r = 1; r <= 12; r += 1) {
      for (let c = 1; c <= 16; c += 1) {
        const tile = getTile(sess, r, c);
        if (tile?.hazard === 'fire_sea') {
          const { cx, cy } = computeOffsetHexGeometry(r, c, cssW, cssH, 0);
          this._drawAtlasSprite(ctx, 'fire_sea_patch', cx, cy - hexDy * 0.08, hexDx * 1.12, hexDy * 1.16, false, 0.94);
        }
      }
    }

    // 6. 选中建制营 3D 朝向罗盘光环与兵站缓冲状态环
    for (const unit of getLivingUnits(sess)) {
      const { cx, cy } = computeOffsetHexGeometry(unit.row, unit.col, cssW, cssH, 0);
      if (unit.supplyStatus === 'ration_buffer') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 206, 86, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + hexDy * 0.08, hexDx * 0.42, hexDy * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (unit.supplyStatus === 'exhausted') {
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 128, 255, 0.88)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + hexDy * 0.08, hexDx * 0.43, hexDy * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (selectedUnit && !selectedUnit.eliminated && selectedUnit.troops > 0) {
      const { cx: scx, cy: scy } = computeOffsetHexGeometry(selectedUnit.row, selectedUnit.col, cssW, cssH, 0);
      const baseCy = scy + hexDy * 0.06;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 226, 108, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(scx, baseCy, hexDx * 0.42, hexDy * 0.27, 0, 0, Math.PI * 2);
      ctx.stroke();

      const angMap = { E: 0, S: Math.PI * 0.5, W: Math.PI, N: -Math.PI * 0.5 };
      const fang = angMap[selectedUnit.facing] ?? -Math.PI * 0.5;
      ctx.fillStyle = 'rgba(255, 218, 86, 0.36)';
      ctx.beginPath();
      ctx.moveTo(scx, baseCy);
      ctx.arc(scx, baseCy, hexDx * 0.46, fang - 0.46, fang + 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 7. 八大历史兵种 4 倍超采样 3D 多人微缩军阵
    const livingUnits = getLivingUnits(sess).sort((a, b) => (a.row - b.row) || (a.col - b.col));
    let squadCount = 0;
    for (const unit of livingUnits) {
      const tile = getTile(sess, unit.row, unit.col);
      const { cx, cy } = computeOffsetHexGeometry(unit.row, unit.col, cssW, cssH, 0);
      const actedDone = Boolean(unit.hasMoved && unit.hasActed);
      const alpha = actedDone ? 0.72 : 1.0;

      const onLiquidRiver = tile && (tile.terrain === 'shallow_river' || tile.terrain === 'deep_river');
      if (onLiquidRiver && unit.troopTypeId !== 'paddle_wheel_navy') {
        this._drawAtlasSprite(ctx, 'bamboo_raft', cx, cy + hexDy * 0.12, hexDx * 1.02, hexDy * 0.94, false, alpha);
      }

      const palKey = this._resolveUnitPaletteKey(sess, unit);
      const fdir = unit.facing || 'N';
      const baseDir = (fdir === 'S' || fdir === 'W') ? 'S' : 'N';
      const flipX = (fdir === 'W' || fdir === 'E');
      const spKey = `${unit.troopTypeId}__${palKey}__${baseDir}`;
      const fallbackKey = `buren_heavy_infantry__${palKey}__${baseDir}`;

      const drawn = this._drawAtlasSprite(
        ctx,
        spKey in TACTICAL_SPRITE_MANIFEST ? spKey : fallbackKey,
        cx,
        cy - hexDy * 0.04,
        hexDx * 1.12,
        hexDy * 1.14,
        flipX,
        alpha
      );
      if (drawn) squadCount += 1;
    }

    ctx.restore();

    this._lastVisualMetrics = {
      battlefieldType: bType,
      hexHoneycombActive: true,
      hdBackdropActive: Boolean(bgImg),
      hdTroopSpritesActive: Boolean(this._spriteReady && this._spriteImg),
      renderedSquadCount: squadCount,
      renderedFortCount: fortCount,
      paintedHexCount,
      activeSupplyLinesCount
    };
  }

  syncWithState(state) {
    this.state = state;
    const ctx = state?.activeModalContext;
    if (!ctx || ctx.modalType !== 'tactical_battle_16x12' || !ctx.tacticalSession) {
      this.minimizedToWorldMap = false;
      this._lastBattleId = null;
      this.modalEl.classList.remove('open');
      this.selectedUnitId = null;
      this.iceBombardMode = false;
      return;
    }

    this._ensureHdTacticalAssets();
    if (this.minimizedToWorldMap && this._lastBattleId === ctx.tacticalSession.battleId) {
      return;
    }
    if (this._lastBattleId !== ctx.tacticalSession.battleId) {
      this._lastBattleId = ctx.tacticalSession.battleId;
      this.minimizedToWorldMap = false;
      this.camZoom = 1.08;
      this.camPanX = 0;
      this.camPanY = 0;
    }
    this.modalEl.classList.add('open');
    const sess = ctx.tacticalSession;
    evaluateSan14SupplyLines(sess);

    const curSel = sess.units.find((u) => u.id === this.selectedUnitId && !u.eliminated && u.troops > 0);
    if (!curSel) {
      const firstReady = getLivingUnits(sess, sess.playerSide).find((u) => u.controllableByPlayer && (!u.hasMoved || !u.hasActed))
        || getLivingUnits(sess, sess.playerSide)[0]
        || null;
      this.selectedUnitId = firstReady ? firstReady.id : null;
    }

    this.render();
  }

  render() {
    const ctx = this.state?.activeModalContext;
    const sess = ctx?.tacticalSession;
    if (!sess) return;

    evaluateSan14SupplyLines(sess);
    const terrSummary = getTerritoryControlSummary(sess);
    const proj = sess.projection || {};
    this.titleEl.textContent = `【${proj.locationName || '前线战场'}】16×12 六角涂色兵站合战 · 第 ${sess.turn}/${sess.maxTurns} 回合 · 涂色战线：守方 ${terrSummary.defenderPct}% vs 攻方 ${terrSummary.attackerPct}% · 统兵：${sess.commandAuthority?.label || sess.playerCommandRank}`;

    const selectedUnit = sess.units.find((u) => u.id === this.selectedUnitId && !u.eliminated && u.troops > 0) || null;
    const canControlSelected = Boolean(
      selectedUnit &&
      selectedUnit.side === sess.playerSide &&
      selectedUnit.controllableByPlayer &&
      sess.status === 'ongoing'
    );

    const reachableMap = canControlSelected && !selectedUnit.hasMoved
      ? computeReachableGrids(sess, selectedUnit.id)
      : new Map();

    const maxRange = canControlSelected && !selectedUnit.hasActed
      ? getUnitEffectiveRange(sess, selectedUnit)
      : 0;

    this.gridEl.innerHTML = '';

    for (let r = 1; r <= 12; r += 1) {
      for (let c = 1; c <= 16; c += 1) {
        const key = `${r},${c}`;
        const tile = getTile(sess, r, c);
        const unit = getUnitAt(sess, r, c);
        const fort = getActiveFortAt(sess, r, c);
        const hexOwner = sess.hexTerritory?.[key] || '';

        const cell = document.createElement('div');
        cell.className = `tac-cell tac-hex-cell ${r % 2 === 0 ? 'hex-row-even' : 'hex-row-odd'} terrain-${tile.terrain}`;
        if (hexOwner) cell.classList.add(`hex-painted-${hexOwner}`);
        if (tile.hazard) cell.classList.add(`hazard-${tile.hazard}`);
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);

        const isSelectedCell = selectedUnit && selectedUnit.row === r && selectedUnit.col === c;
        if (isSelectedCell) cell.classList.add('selected-unit');

        const reachInfo = reachableMap.get(key);
        const isReachableMove = Boolean(reachInfo && !(r === selectedUnit.row && c === selectedUnit.col) && !unit);
        if (isReachableMove) cell.classList.add('move-reachable');

        const distFromSel = selectedUnit ? manhattanDist(selectedUnit.row, selectedUnit.col, r, c) : Infinity;
        const isEnemyUnitTarget = Boolean(
          canControlSelected && !selectedUnit.hasActed && unit && unit.side !== selectedUnit.side && distFromSel <= maxRange
        );
        const isEnemyStructTarget = Boolean(
          canControlSelected &&
          !selectedUnit.hasActed &&
          !unit &&
          distFromSel <= maxRange &&
          ((fort && fort.side !== selectedUnit.side) || (tile.terrain === 'city_gate' && tile.gateDurability > 0 && selectedUnit.side === 'attacker'))
        );

        if (isEnemyUnitTarget || isEnemyStructTarget || (this.iceBombardMode && ['frozen_ice_shallow', 'frozen_ice_deep'].includes(tile.terrain))) {
          cell.classList.add('attack-targetable');
        }

        let innerHtml = `<span class="tac-hex-frame"></span><span class="tac-coord">${r},${c}</span>`;
        if (fort && !unit) {
          innerHtml += `<span class="tac-fort-tag">${fort.name.slice(0, 3)}:${fort.durability}</span>`;
        } else if (tile.terrain === 'city_gate' && !unit) {
          innerHtml += `<span class="tac-fort-tag">${tile.gateDurability > 0 ? `城门:${tile.gateDurability}` : '已破门'}</span>`;
        } else if (tile.hazard === 'fire_sea' && !unit) {
          innerHtml += `<span class="tac-fort-tag tac-fire-tag">烈焰(${tile.hazardTurns})</span>`;
        }

        if (unit) {
          const actedDone = unit.hasMoved && unit.hasActed;
          const statusBadge = unit.status === 'disordered'
            ? '乱'
            : unit.immobilizedTurns > 0
              ? '定'
              : unit.supplyStatus === 'exhausted'
                ? '匮'
                : '';
          const ctrlStar = unit.side === sess.playerSide && unit.controllableByPlayer ? '★' : '';
          const hpPct = Math.max(6, Math.min(100, Math.round((unit.troops / Math.max(1, unit.maxTroops || 5000)) * 100)));
          const formLabel = TROOP_SAN14_FORMATION_MAP[unit.troopTypeId] || '军阵';
          const maxRations = unit.maxFieldRations || 2;
          const curRations = unit.fieldRations ?? maxRations;
          let pipsHtml = '';
          for (let p = 0; p < maxRations; p += 1) {
            pipsHtml += `<i class="tac-ration-pip ${p < curRations ? 'full' : 'empty'}"></i>`;
          }
          const miniSvg = this._getMiniCommanderPortraitSvg(unit);
          const supLabel = SUPPLY_STATUS_LABELS[unit.supplyStatus] || '兵站正常';

          let supplyCallout = '';
          if (unit.supplyStatus === 'exhausted') {
            supplyCallout = '<span class="tac-supply-chip chip-exhausted">匮粮-20%</span>';
          } else if (unit.supplyStatus === 'ration_buffer') {
            supplyCallout = `<span class="tac-supply-chip chip-buffer">行粮余${curRations}</span>`;
          } else if (unit.supplyStatus === 'harassed_unbroken') {
            supplyCallout = '<span class="tac-supply-chip chip-harassed">袭扰未断</span>';
          }

          innerHtml += `
            <div class="tac-unit-token side-${unit.side} supply-${unit.supplyStatus || 'supplied'} ${actedDone ? 'acted' : ''}" data-troop-type="${unit.troopTypeId}" title="${unit.name} [${formLabel}阵] | 兵力:${unit.troops} | 士气:${unit.morale} | 行粮:${curRations}/${maxRations} (${supLabel}) | 朝向:${unit.facing}">
              <div class="tac-san14-plaque">
                <div class="tac-plaque-avatar">${miniSvg}</div>
                <div class="tac-plaque-main">
                  <div class="tac-plaque-top">
                    <span class="tac-unit-name">${ctrlStar}${unit.commanderName.slice(0, 3)}</span>
                    <span class="tac-formation-tag">${formLabel}</span>
                  </div>
                  <div class="tac-plaque-bot">
                    <span class="tac-ration-pips" title="随军行粮珠 ${curRations}/${maxRations}">${pipsHtml}</span>
                    <span class="tac-unit-hp-bar"><i style="width:${hpPct}%"></i></span>
                    <span class="tac-unit-troops">${unit.troops}</span>
                  </div>
                </div>
              </div>
              <span class="tac-facing-badge">${FACING_ARROW[unit.facing] || unit.facing}${statusBadge ? `·${statusBadge}` : ''}</span>
              ${supplyCallout}
            </div>
          `;
        }

        cell.innerHTML = innerHtml;
        cell.addEventListener('click', () => this._onCellClick(sess, r, c, {
          unit,
          fort,
          tile,
          selectedUnit,
          isReachableMove,
          isEnemyUnitTarget,
          isEnemyStructTarget
        }));
        this.gridEl.appendChild(cell);
      }
    }

    this._bindStageCameraControls();
    this._applyCameraTransform();
    this._paintTacticalBackdropCanvas(sess, selectedUnit);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this._paintTacticalBackdropCanvas(sess, selectedUnit));
    }

    this._renderSidebar(sess, selectedUnit, maxRange, terrSummary);
  }

  _onCellClick(sess, r, c, info) {
    try {
      // 1. 霹雳火炮破冰定点轰击模式
      if (this.iceBombardMode) {
        if (!['frozen_ice_shallow', 'frozen_ice_deep'].includes(info.tile.terrain)) {
          this.onNotify('请选择第 5–8 排结冰河面格执行霹雳炮破冰轰击！', true);
          return;
        }
        const actorForCutin = info.selectedUnit || getLivingUnits(sess, sess.playerSide)[0];
        this.iceBombardMode = false;
        const rep = this.onDispatchAction({
          type: 'TACTICAL_PILIPAO_ICE_BOMBARD',
          payload: { side: sess.playerSide, centerRow: r, centerCol: c }
        });
        this._playCue('pilipao_ice_shatter');
        this.vfxCtrl?.spawnTacticalPilipaoIceFracture({
          row: r,
          col: c,
          drownedTroops: rep.totalDrownedTroops || 0,
          shatteredTilesCount: rep.brokenTiles?.length || rep.brokenIceTilesCount || 0
        });
        this.triggerSan14TacticCutIn({
          unit: actorForCutin,
          tacticTitle: '霹雳火炮 · 轰裂冰河',
          subtitle: `震碎江心厚冰 · 敌重骑坠江淹毙 ${rep.totalDrownedTroops || 0} 人！`,
          theme: 'cyan'
        });
        this.onNotify(`【霹雳火炮破冰】轰碎(${r},${c})冰河，敌军坠冰淹毙 ${rep.totalDrownedTroops || 0} 人！`);
        return;
      }

      // 2. 点击敌方单位并在射程内 -> 发起战术攻击
      if (info.isEnemyUnitTarget && info.selectedUnit && info.unit) {
        const attackerRef = info.selectedUnit;
        const atkRow = attackerRef.row;
        const atkCol = attackerRef.col;
        const dist = manhattanDist(atkRow, atkCol, r, c);
        const isRangedVolley = attackerRef.troopTypeId === 'shenbi_crossbowmen' || dist > 1;
        const usedFireArrow = this.useFireOilArrow;
        const arc = computeRelativeAttackArc(attackerRef, info.unit);
        const rep = this.onDispatchAction({
          type: 'TACTICAL_ATTACK_UNIT',
          payload: {
            attackerId: attackerRef.id,
            targetUnitId: info.unit.id,
            useFireOilArrow: usedFireArrow
          }
        });
        if (usedFireArrow) {
          this._playCue('fire_oil_roar');
          if (isRangedVolley) {
            this.vfxCtrl?.spawnTacticalArrowVolley({
              fromRow: atkRow,
              fromCol: atkCol,
              toRow: r,
              toCol: c,
              lossToDefender: rep.totalLossToDefender || 0,
              arcMultiplier: rep.arcMultiplier || 1.0
            });
          }
          this.vfxCtrl?.spawnTacticalFireOilRipple({
            row: r,
            col: c,
            burnDamage: rep.totalLossToDefender || 0,
            bannerText: `🔥 猛火火箭 ${rep.arcMultiplier || 1}x!`
          });
        } else if (isRangedVolley) {
          this._playCue('shenbi_crossbow_volley');
          this.vfxCtrl?.spawnTacticalArrowVolley({
            fromRow: atkRow,
            fromCol: atkCol,
            toRow: r,
            toCol: c,
            lossToDefender: rep.totalLossToDefender || 0,
            arcMultiplier: rep.arcMultiplier || 1.0
          });
        } else {
          this._playCue('blade_cavalry_clash');
          this.vfxCtrl?.spawnTacticalMeleeSlash({
            row: r,
            col: c,
            arcName: arc.arc,
            arcMultiplier: rep.arcMultiplier || 1.0,
            lossToDefender: rep.totalLossToDefender || 0,
            counterLoss: rep.counterDamageToAttacker || 0,
            attackerRow: atkRow,
            attackerCol: atkCol
          });
        }

        // 检定是否触发《三国志 14》斜切金边立绘战法特写（因粮于敌 / 斫马足 / 拍竿碎舟 / 铁骑冲锋 / 猛火齐射 / 侧背奇袭）
        const fx = rep.specialEffects || [];
        if (rep.foragedFromEnemy) {
          this.triggerSan14TacticCutIn({
            unit: attackerRef,
            tacticTitle: '因粮于敌 · 破阵夺粮',
            subtitle: `击溃敌营补满行粮 +2 珠 · 士气 +18 反涂周边战线！`,
            theme: 'gold'
          });
        } else if (fx.includes('mazha_chop_horse_legs_armor_pierce_and_pin')) {
          this.triggerSan14TacticCutIn({
            unit: attackerRef,
            tacticTitle: '麻扎破甲 · 斫马足',
            subtitle: `无视重骑六成铁甲并斩断马足定身 · 杀伤 ${rep.totalLossToDefender} 人！`,
            theme: 'crimson'
          });
        } else if (fx.some((s) => s.startsWith('paddle_wheel_ram_drown'))) {
          this.triggerSan14TacticCutIn({
            unit: attackerRef,
            tacticTitle: '楼船拍竿 · 碎舟制江',
            subtitle: `巨锤轰碎敌渡江浮筏 · 杀伤淹毙 ${rep.totalLossToDefender} 人！`,
            theme: 'cyan'
          });
        } else if (fx.includes('cavalry_full_runup_charge') || usedFireArrow || arc.arc === 'rear') {
          this.triggerSan14TacticCutIn({
            unit: attackerRef,
            tacticTitle: usedFireArrow ? '神臂猛火 · 烈焰攒射' : (arc.arc === 'rear' ? '奇兵绕背 · 雷霆合击' : '背嵬锋矢 · 铁骑破阵'),
            subtitle: `${arc.arc.toUpperCase()} ${rep.arcMultiplier}x 重创敌营 ${rep.totalLossToDefender} 人！`,
            theme: 'crimson'
          });
        }

        this.onNotify(`【${arc.arc.toUpperCase()} ${rep.arcMultiplier}x 交锋】杀伤敌军 ${rep.totalLossToDefender} 人（反击损 ${rep.counterDamageToAttacker}）`);
        return;
      }

      // 3. 点击射程内敌方关塞五槽工事或州府城门 -> 破塞攻坚
      if (info.isEnemyStructTarget && info.selectedUnit) {
        const attackerRef = info.selectedUnit;
        const rep = this.onDispatchAction({
          type: 'TACTICAL_BREACH_STRUCTURE',
          payload: { attackerId: attackerRef.id, targetRow: r, targetCol: c }
        });
        this._playCue('blade_cavalry_clash');
        this.vfxCtrl?.spawnTacticalMeleeSlash({
          row: r,
          col: c,
          arcName: 'front',
          arcMultiplier: 1.0,
          lossToDefender: rep.structDamage || 0,
          customBanner: '🔨 攻坚破塞!'
        });
        if (rep.destroyed || rep.breached || rep.foragedFromEnemy) {
          this.triggerSan14TacticCutIn({
            unit: attackerRef,
            tacticTitle: rep.foragedFromEnemy ? '破关夺粮 · 因粮于敌' : '先锋陷阵 · 轰破坚城',
            subtitle: `摧毁敌方关城防线 · 随军行粮回补 +2 珠！`,
            theme: 'gold'
          });
        }
        this.onNotify(`【攻坚破塞】造成构造破坏 ${rep.structDamage}，余耐久 ${rep.remainingDurability}`);
        return;
      }

      // 4. 点击可达六角格 -> 走格实时涂色并重算双方兵站线
      if (info.isReachableMove && info.selectedUnit) {
        const moverRef = info.selectedUnit;
        const rep = this.onDispatchAction({
          type: 'TACTICAL_MOVE_UNIT',
          payload: {
            unitId: moverRef.id,
            toRow: r,
            toCol: c,
            newFacing: this.preferredFacing || null
          }
        });
        this.preferredFacing = null;
        this._playCue('bamboo_slip_tick');
        if ((rep.runupGrids || 0) >= 2 && this.vfxCtrl) {
          const pos = { leftPct: ((c - 0.5) / 16) * 100, topPct: ((r - 0.5) / 12) * 100 };
          this.vfxCtrl.spawnFloatingText({
            surface: 'tactical',
            leftPct: pos.leftPct,
            topPct: pos.topPct,
            text: `🏇 涂色突进 +${rep.paintedCount || 1}格`,
            kind: 'heal'
          });
        }
        if (rep.newlyCutEnemyCount > 0) {
          this.triggerSan14TacticCutIn({
            unit: moverRef,
            tacticTitle: '铁骑涂色 · 截断兵站',
            subtitle: `迂回切断 ${rep.newlyCutEnemyCount} 支敌营粮道 · 迫其消耗随军行粮！`,
            theme: 'gold'
          });
        }
        this.onNotify(`${moverRef.name} 涂色机动至 (${r},${c})，助跑 ${rep.runupGrids} 格 · 朝向 ${rep.facing}`);
        return;
      }

      // 5. 点击任意存活建制营 -> 切换检视/操控对象
      if (info.unit) {
        this.selectedUnitId = info.unit.id;
        this._playCue('bamboo_slip_tick');
        this.render();
      }
    } catch (err) {
      this.onNotify(err.message || String(err), true);
    }
  }

  _renderSidebar(sess, selectedUnit, maxRange, terrSummary) {
    const atkUnits = getLivingUnits(sess, 'attacker');
    const defUnits = getLivingUnits(sess, 'defender');
    const atkTotal = atkUnits.reduce((s, u) => s + u.troops, 0);
    const defTotal = defUnits.reduce((s, u) => s + u.troops, 0);

    let duelTargetEnemy = null;
    if (selectedUnit && selectedUnit.side === sess.playerSide && selectedUnit.controllableByPlayer && !selectedUnit.vanguardDefeated && sess.status === 'ongoing') {
      const enemies = getLivingUnits(sess, sess.playerSide === 'attacker' ? 'defender' : 'attacker');
      duelTargetEnemy = enemies.find((e) => !e.vanguardDefeated && manhattanDist(selectedUnit.row, selectedUnit.col, e.row, e.col) <= 2) || null;
    }

    const fireTrapFort = (sess.fortifications || []).find(
      (f) => !f.destroyed && !f.detonated && f.side === sess.playerSide && f.fortId === 'fierce_fire_oil_trap'
    );

    const hasFrozenTiles = Object.values(sess.tiles || {}).some((t) =>
      ['frozen_ice_shallow', 'frozen_ice_deep'].includes(t.terrain)
    );
    const canBombardIce = hasFrozenTiles && sess.status === 'ongoing' && (
      (sess.playerSide === 'defender' && sess.flags?.defenderHasPilipaoBlueprint) ||
      (sess.playerSide === 'attacker' && sess.flags?.attackerHasPilipaoBlueprint) ||
      true
    );

    let unitDetailHtml = '<div style="color:var(--ink-muted)">点击棋盘任意六角军阵查看三职统属、涂色阵型与随军行粮</div>';
    if (selectedUnit) {
      const tile = getTile(sess, selectedUnit.row, selectedUnit.col);
      const cmdRef = selectedUnit.commanderId || { id: `cmd_${selectedUnit.id}`, name: selectedUnit.commanderName, stats: selectedUnit.commanderStats };
      const stratRef = selectedUnit.strategistId || { id: `str_${selectedUnit.id}`, name: selectedUnit.strategistName, primaryCareerArchetype: 'civil_minister' };
      const vanRef = selectedUnit.vanguardId || { id: `van_${selectedUnit.id}`, name: selectedUnit.vanguardName, primaryCareerArchetype: 'martial_grandmaster' };
      const cmdSpec = resolvePersonagePortraitSpec(cmdRef, { state: this.state, forceCombatAttire: true });
      const cmdPortraitSvg = generatePersonagePortraitSvg(cmdRef, { state: this.state, forceCombatAttire: true, size: 68 });
      const stratPortraitSvg = generatePersonagePortraitSvg(stratRef, { state: this.state, forceCombatAttire: false, size: 32, showSeal: false });
      const vanPortraitSvg = generatePersonagePortraitSvg(vanRef, { state: this.state, forceCombatAttire: true, size: 32, showSeal: false });
      const formLabel = TROOP_SAN14_FORMATION_MAP[selectedUnit.troopTypeId] || '军阵';
      const curRat = selectedUnit.fieldRations ?? 2;
      const maxRat = selectedUnit.maxFieldRations ?? 2;
      const supDesc = SUPPLY_STATUS_LABELS[selectedUnit.supplyStatus] || '兵站畅通';

      unitDetailHtml = `
        <div class="tac-commander-hero-box" data-commander-id="${cmdSpec.personageId}">
          ${cmdPortraitSvg}
          <div style="flex:1;min-width:0">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
              <b style="color:#ffd884;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${selectedUnit.name}</b>
              <span class="badge ${selectedUnit.side === 'attacker' ? 'badge-red' : 'badge-cyan'}">${formLabel}阵 · ${selectedUnit.side === 'attacker' ? '攻' : '守'}</span>
            </div>
            <div style="font-size:12px;color:#fff7e6;margin-top:3px">主将：<b>${selectedUnit.commanderName}</b>（统 ${selectedUnit.commanderStats.command}）</div>
            <div class="song-portrait-tags">
              <span class="song-portrait-pill">${cmdSpec.cultureLabel}</span>
              <span class="song-portrait-pill">${cmdSpec.attireLabel}</span>
              <span class="song-portrait-pill">${cmdSpec.ageLabel}</span>
            </div>
          </div>
        </div>
        <div class="tac-sub-officers-strip">
          <div class="tac-sub-officer-chip">
            ${stratPortraitSvg}
            <div>
              <div style="font-size:10px;color:var(--ink-muted)">随营军师 (智${selectedUnit.strategistIntellect})</div>
              <div style="font-size:11.5px;font-weight:700;color:#d6f5ff">${selectedUnit.strategistName}</div>
            </div>
          </div>
          <div class="tac-sub-officer-chip">
            ${vanPortraitSvg}
            <div>
              <div style="font-size:10px;color:var(--ink-muted)">破阵先锋 (武${selectedUnit.vanguardMartial})</div>
              <div style="font-size:11.5px;font-weight:700;color:#ffd4c2">${selectedUnit.vanguardName}${selectedUnit.vanguardDefeated ? '·已败' : ''}</div>
            </div>
          </div>
        </div>
        <div class="kv-grid" style="margin-top:6px">
          <div class="kv-cell"><div class="k">兵种 / 射程</div><div class="v">${selectedUnit.troopName.slice(0, 6)} (${maxRange || getUnitEffectiveRange(sess, selectedUnit)}格)</div></div>
          <div class="kv-cell"><div class="k">兵力 / 士气</div><div class="v">${selectedUnit.troops} / 士${selectedUnit.morale}</div></div>
          <div class="kv-cell"><div class="k">随军行粮珠</div><div class="v" style="color:#ffd875">${'●'.repeat(curRat)}${'○'.repeat(Math.max(0, maxRat - curRat))} (${curRat}/${maxRat})</div></div>
          <div class="kv-cell"><div class="k">驻格地形 / 朝向</div><div class="v">${TERRAIN_LABELS[tile?.terrain] || tile?.terrain} · ${FACING_ARROW[selectedUnit.facing]}</div></div>
        </div>
        <div style="margin-top:5px;font-size:11px;color:#e6dec8;background:rgba(12,18,24,0.65);padding:4px 7px;border-radius:2px;border-left:2px solid #eab949">
          兵站状态：<b>${supDesc}</b>
        </div>
        ${selectedUnit.side === sess.playerSide && selectedUnit.controllableByPlayer && sess.status === 'ongoing' ? `
          <div class="form-row" style="margin-top:8px">
            <span style="font-size:11px;color:var(--ink-muted)">走位落定朝向：</span>
            ${['N', 'S', 'E', 'W'].map((dir) => `
              <button class="btn-sm tac-face-btn ${this.preferredFacing === dir ? 'btn-gold' : ''}" data-face="${dir}">${FACING_ARROW[dir]}</button>
            `).join('')}
          </div>
          <div class="form-row">
            <button id="btn-tac-fire-arrow" class="btn-sm ${this.useFireOilArrow ? 'btn-primary' : ''}">
              🔥 猛火油火箭：${this.useFireOilArrow ? '已开启(-20气)' : '关闭'}
            </button>
            ${duelTargetEnemy ? `
              <button id="btn-tac-vanguard-duel" class="btn-sm btn-gold">
                ⚔ 先锋斩将 vs ${duelTargetEnemy.vanguardName}
              </button>
            ` : ''}
          </div>
        ` : ''}
      `;
    }

    const logsHtml = (sess.battleLog || []).slice(-10).reverse().map((line) =>
      `<div class="chronicle-entry">${line}</div>`
    ).join('');

    this.sidebarEl.innerHTML = `
      <div class="panel-card">
        <div class="panel-card-title">
          <span>六角涂色战线总览</span>
          <span class="badge ${sess.status === 'ongoing' ? 'badge-gold' : 'badge-green'}">${sess.status === 'ongoing' ? '交战正酣' : `胜负已分: ${sess.winnerSide}`}</span>
        </div>
        <div class="kv-grid">
          <div class="kv-cell" style="border-left-color:#cc3b39"><div class="k">攻方 (${atkUnits.length}营 · 涂${terrSummary.attackerPct}%)</div><div class="v">${atkTotal.toLocaleString()} 人</div></div>
          <div class="kv-cell" style="border-left-color:#2ca0ad"><div class="k">守方 (${defUnits.length}营 · 涂${terrSummary.defenderPct}%)</div><div class="v">${defTotal.toLocaleString()} 人</div></div>
        </div>
        <div class="form-row" style="margin-top:8px">
          ${sess.status === 'ongoing' ? `
            <button id="btn-tac-end-round" class="btn-celadon" style="flex:1">结束本方行动 · 推演下回合</button>
            <button id="btn-tac-auto-finish" class="btn-gold">AI 快进决胜</button>
          ` : `
            <button id="btn-tac-commit" class="btn-primary" style="flex:1">凯旋核销战果 · 返回大沙盘</button>
          `}
        </div>
        ${sess.status === 'ongoing' && (fireTrapFort || canBombardIce) ? `
          <div class="form-row">
            ${fireTrapFort ? `<button id="btn-tac-detonate-trap" class="btn-sm btn-primary">💥 引爆第${fireTrapFort.slotIndex}槽猛火油暗道</button>` : ''}
            ${canBombardIce ? `<button id="btn-tac-ice-bombard" class="btn-sm ${this.iceBombardMode ? 'btn-primary' : 'btn-celadon'}">🧊 ${this.iceBombardMode ? '请点击冰河目标格...' : '霹雳火炮破冰'}</button>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="panel-card">
        <div class="panel-card-title">当前选中建制营（正面1.0x / 侧翼1.35x / 背后1.65x）</div>
        ${unitDetailHtml}
      </div>

      <div class="panel-card" style="flex:1;display:flex;flex-direction:column;min-height:170px">
        <div class="panel-card-title">16×12 涂色兵站军情实录</div>
        <div class="chronicle-list" style="flex:1">${logsHtml}</div>
      </div>
    `;

    this.sidebarEl.querySelectorAll('.tac-face-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.face;
        this.preferredFacing = this.preferredFacing === dir ? null : dir;
        this.render();
      });
    });

    const fireBtn = this.sidebarEl.querySelector('#btn-tac-fire-arrow');
    if (fireBtn) {
      fireBtn.addEventListener('click', () => {
        this.useFireOilArrow = !this.useFireOilArrow;
        this.render();
      });
    }

    const duelBtn = this.sidebarEl.querySelector('#btn-tac-vanguard-duel');
    if (duelBtn && duelTargetEnemy && selectedUnit) {
      duelBtn.addEventListener('click', () => {
        try {
          const challengerRef = selectedUnit;
          const enemyRow = duelTargetEnemy.row;
          const enemyCol = duelTargetEnemy.col;
          const rep = this.onDispatchAction({
            type: 'TACTICAL_TRIGGER_VANGUARD_DUEL',
            payload: { challengerUnitId: challengerRef.id, targetUnitId: duelTargetEnemy.id }
          });
          this._playCue('war_drum_muster');
          const won = rep.winnerSide === challengerRef.side || rep.winnerUnitId === challengerRef.id;
          this.vfxCtrl?.spawnTacticalMeleeSlash({
            row: enemyRow,
            col: enemyCol,
            arcName: 'rear',
            arcMultiplier: 1.65,
            lossToDefender: rep.troopLoss || 0,
            customBanner: won ? '⚔ 先锋斩将夺旗! 士气-35' : '⚔ 阵前先锋交锋!'
          });
          if (won) {
            this.triggerSan14TacticCutIn({
              unit: challengerRef,
              tacticTitle: '阵前斩将 · 因粮夺旗',
              subtitle: `${challengerRef.vanguardName}挑落敌将 · 行粮+2珠 敌营士气-35！`,
              theme: 'gold'
            });
          }
          this.onNotify(`【阵前60s先锋斩将】${won ? '我方先锋斩将夺旗，敌营士气-35混乱且我军因粮补给！' : '敌方先锋悍勇占优！'}`);
        } catch (err) {
          this.onNotify(err.message, true);
        }
      });
    }

    const trapBtn = this.sidebarEl.querySelector('#btn-tac-detonate-trap');
    if (trapBtn && fireTrapFort) {
      trapBtn.addEventListener('click', () => {
        try {
          const trapRow = fireTrapFort.row || fireTrapFort.gridRow || 6;
          const trapCol = fireTrapFort.col || fireTrapFort.gridCol || 8;
          const actorForCutin = selectedUnit || getLivingUnits(sess, sess.playerSide)[0];
          const rep = this.onDispatchAction({
            type: 'TACTICAL_DETONATE_FIRE_OIL_TRAP',
            payload: { slotIndex: fireTrapFort.slotIndex }
          });
          this._playCue('fire_oil_roar');
          this.vfxCtrl?.spawnTacticalFireOilRipple({
            row: trapRow,
            col: trapCol,
            burnDamage: rep.totalBurnDamage || 0,
            bannerText: `💥 第${fireTrapFort.slotIndex}槽九龙猛火喷发!`
          });
          this.triggerSan14TacticCutIn({
            unit: actorForCutin,
            tacticTitle: '九龙暗道 · 猛火焚关',
            subtitle: `石脂烈焰席卷关前 ${rep.affectedTileCount || 6} 格 · 焚毁重甲敌阵！`,
            theme: 'crimson'
          });
          this.onNotify(`【九龙猛火油暗道喷发】关前化作火海，焚伤敌军 ${rep.totalBurnDamage || 0} 人！`);
        } catch (err) {
          this.onNotify(err.message, true);
        }
      });
    }

    const iceBtn = this.sidebarEl.querySelector('#btn-tac-ice-bombard');
    if (iceBtn) {
      iceBtn.addEventListener('click', () => {
        this.iceBombardMode = !this.iceBombardMode;
        this._playCue('bamboo_slip_tick');
        this.render();
      });
    }

    const endRoundBtn = this.sidebarEl.querySelector('#btn-tac-end-round');
    if (endRoundBtn) {
      endRoundBtn.addEventListener('click', () => {
        this._playCue('war_drum_muster');
        this.onDispatchAction({ type: 'TACTICAL_RUN_AI_AND_END_ROUND' });
      });
    }

    const autoFinishBtn = this.sidebarEl.querySelector('#btn-tac-auto-finish');
    if (autoFinishBtn) {
      autoFinishBtn.addEventListener('click', () => {
        let guard = 0;
        while (this.state?.activeModalContext?.tacticalSession?.status === 'ongoing' && guard < 25) {
          const s = this.state.activeModalContext.tacticalSession;
          for (const u of getLivingUnits(s, s.playerSide)) u.controllableByPlayer = false;
          this.onDispatchAction({ type: 'TACTICAL_RUN_AI_AND_END_ROUND' });
          guard += 1;
        }
        this._playCue('bronze_zheng_gong');
      });
    }

    const commitBtn = this.sidebarEl.querySelector('#btn-tac-commit');
    if (commitBtn) {
      commitBtn.addEventListener('click', () => {
        this._playCue('bronze_zheng_gong');
        const res = this.onDispatchAction({ type: 'COMMIT_TACTICAL_BATTLE_RESULT' });
        if (this.onBattleCommitted) this.onBattleCommitted(res);
      });
    }
  }
}
