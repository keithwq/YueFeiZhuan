/**
 * SPEC-106 / SPEC-107 / SPEC-108 / SPEC-110: 沙场兵阵视图
 * 零涂色兵站 · 43 枚宋金兵种/冰窟/火海精灵 · 纯视觉金环/蓝环兵权区分 · 零矩阵坐标与解释文字牌
 */
import { BOARD_COLS, BOARD_ROWS, hexDistance } from '../engine/hex_math_12x8.js';
import { BATTLE_MECHANISM_VISUALS, settleBattleSpoils } from '../engine/tactical_fast_battle.js';
import {
  escapeHtml,
  formatFieldDescriptionZh,
  RANK_TIER_LABEL_ZH,
  resolveBattleBackdrop
} from './asset_resolver.js';
import { renderSongPlacePlaqueHtml } from './song_ui_kit.js';

const CANVAS_W = 820;
const CANVAS_H = 456;
const HEX_R = 31;
const HEX_W = Math.sqrt(3) * HEX_R;
const HEX_H = HEX_R * 2;
const ORIGIN_X = Math.round((CANVAS_W - 12.5 * HEX_W) / 2 + HEX_W / 2);
const ORIGIN_Y = 50;

const tacticalAtlas = {
  img: null,
  frames: null,
  loaded: false,
  listeners: new Set()
};

let activeMechVfx = null;

export function triggerMechanismVfx(mechId, targetHex = null) {
  activeMechVfx = {
    mechId,
    targetHex,
    startedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
    durationMs: 920
  };
}

function showBattleMechanismCutIn(stageEl, mechId) {
  const overlay = stageEl?.querySelector?.('#battle-mech-cutin');
  const vis = BATTLE_MECHANISM_VISUALS[mechId];
  if (!overlay || !vis) return;
  overlay.innerHTML = `
    <div class="skill-cutin-banner ${escapeHtml(vis.tone || 'tone-gold')}">
      <img class="skill-cutin-art" src="${escapeHtml(vis.cutInArtSrc)}" alt="${escapeHtml(vis.title)}" />
      <div class="skill-cutin-scrim"></div>
      <div class="skill-cutin-caption">
        <span class="skill-cutin-seal">${escapeHtml(vis.seal)}</span>
        <div class="skill-cutin-text">
          <div class="skill-cutin-title">${escapeHtml(vis.title)}</div>
          <div class="skill-cutin-sub">${escapeHtml(vis.tagline)}</div>
        </div>
      </div>
    </div>
  `;
  overlay.classList.remove('is-active');
  void overlay.offsetWidth;
  overlay.classList.add('is-active');
  overlay.setAttribute('aria-hidden', 'false');
  clearTimeout(overlay._hideTimer);
  overlay._hideTimer = setTimeout(() => {
    overlay.classList.remove('is-active');
    overlay.setAttribute('aria-hidden', 'true');
  }, 980);
}

function ensureTacticalAtlasLoaded(onReady) {
  if (tacticalAtlas.loaded && tacticalAtlas.frames) return;
  if (onReady) tacticalAtlas.listeners.add(onReady);
  if (tacticalAtlas.img) return;

  tacticalAtlas.img = new Image();
  tacticalAtlas.img.onload = () => {
    tacticalAtlas.loaded = true;
    for (const cb of tacticalAtlas.listeners) cb();
  };
  tacticalAtlas.img.src = './assets/map/san11_tactical_sprites_hd.png';

  fetch('./assets/map/san11_tactical_sprites_hd.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((json) => {
      if (json) {
        tacticalAtlas.frames = json;
        for (const cb of tacticalAtlas.listeners) cb();
      }
    })
    .catch(() => {});
}

function pickUnitSpriteKey(u) {
  const sideKey = u.side === 'player' ? 'song' : 'enemy';
  const dir = u.side === 'player' ? 'N' : 'S';
  const ut = u.unitType || '';
  if (ut.includes('beiwui') || ut.includes('cavalry')) return `beiwei_heavy_cavalry__${sideKey}__${dir}`;
  if (ut.includes('crossbow') || ut.includes('shenbi')) return `shenbi_crossbowmen__${sideKey}__${dir}`;
  if (ut.includes('tiefutu') || ut.includes('jin_general')) return `jurchen_tiefutu_cavalry__${sideKey}__${dir}`;
  if (ut.includes('ship') || ut.includes('navy')) return `paddle_wheel_navy__${sideKey}__${dir}`;
  if (ut.includes('buren')) return `buren_heavy_infantry__${sideKey}__${dir}`;
  return u.side === 'player' ? 'buren_heavy_infantry__song__N' : 'jurchen_tiefutu_cavalry__enemy__S';
}

function formatUnitShortLabel(u) {
  if (u.isGeneralFlag) return '敌帅旗';
  const raw = String(u.name || '营伍');
  const afterDot = raw.includes('·') ? raw.split('·').pop() : raw;
  return afterDot.length <= 5 ? afterDot : afterDot.slice(0, 5);
}

function shortRankTitle(tier) {
  const full = RANK_TIER_LABEL_ZH[tier] || '统兵校尉';
  return full.split('（')[0];
}

function hexToPixel(col, row) {
  const x = ORIGIN_X + col * HEX_W + (row % 2 === 1 ? HEX_W / 2 : 0);
  const y = ORIGIN_Y + row * (HEX_H * 0.75);
  return { x, y };
}

function drawHexPoly(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const ang = (Math.PI / 180) * (60 * i - 30);
    const px = cx + r * Math.cos(ang);
    const py = cy + r * Math.sin(ang);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawGoldenOrderChop(ctx, cx, cy) {
  // 宋刻鎏金「令」字军令方印标识要冲（彻底废除程序 lineTo 简笔三角旗）
  const size = 18;
  const rx = Math.round(cx - size / 2);
  const ry = Math.round(cy - 18);
  ctx.save();
  ctx.fillStyle = '#c88d2a';
  ctx.fillRect(rx, ry, size, size);
  ctx.strokeStyle = '#fff1c1';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(rx + 0.5, ry + 0.5, size - 1, size - 1);
  ctx.fillStyle = '#1d140d';
  ctx.font = 'bold 11px "Songti SC", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('令', cx, ry + size / 2 + 0.5);
  ctx.restore();
}

function drawMechanismVfxOverlay(ctx, battle, vfx, progress) {
  const alpha = Math.max(0, 1 - progress);
  const centerHex = vfx.targetHex || { col: 5, row: 3 };
  const center = hexToPixel(centerHex.col, centerHex.row);

  ctx.save();
  if (vfx.mechId === 'war_drum_surge') {
    for (const u of battle.units.filter((x) => x.side === 'player' && x.hp > 0)) {
      const p = hexToPixel(u.col, u.row);
      const rad = 18 + progress * 58;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 204, 102, ${alpha * 0.88})`;
      ctx.lineWidth = 3.2 * alpha + 0.8;
      ctx.stroke();
    }
  } else if (vfx.mechId === 'thunderbolt_ice_crack') {
    const rad = 22 + progress * 76;
    ctx.beginPath();
    ctx.arc(center.x, center.y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(176, 232, 248, ${alpha * 0.92})`;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const ang = (Math.PI / 3) * i + 0.35;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(center.x + Math.cos(ang) * rad * 0.95, center.y + Math.sin(ang) * rad * 0.95);
      ctx.strokeStyle = `rgba(232, 248, 255, ${alpha * 0.8})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  } else if (vfx.mechId === 'river_fireship') {
    const grad = ctx.createRadialGradient(center.x, center.y, 10, center.x, center.y, 35 + progress * 85);
    grad.addColorStop(0, `rgba(255, 178, 72, ${alpha * 0.65})`);
    grad.addColorStop(0.55, `rgba(208, 62, 28, ${alpha * 0.4})`);
    grad.addColorStop(1, 'rgba(180, 42, 18, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(center.x, center.y, 35 + progress * 85, 0, Math.PI * 2);
    ctx.fill();
  } else if (vfx.mechId === 'mountain_rockfall') {
    const rad = 16 + progress * 64;
    ctx.beginPath();
    ctx.arc(center.x, center.y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(204, 168, 114, ${alpha * 0.85})`;
    ctx.lineWidth = 4 * alpha + 1;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function renderTacticalHexView(container, gameState, actions, options = {}) {
  const isDevMode = Boolean(options.isDevMode);
  const battle = gameState.activeBattle;
  const selectedId = gameState.selectedBattleUnitId || battle?.units?.find((u) => u.playerControlled && u.hp > 0)?.id;
  const selectedUnit = battle?.units?.find((u) => u.id === selectedId);
  const rankLabel = battle ? shortRankTitle(battle.playerRankTier) : '';

  const backdropUrl = battle ? resolveBattleBackdrop(battle.templateId) : './assets/map/tac_bg_frozen_river_hd.jpg';
  const orderSummary = battle?.battleOrder
    ? (battle.battleOrder.completed ? '已夺令旗头功' : `${battle.battleOrder.turnLimit}合内夺占「令」印要冲`)
    : '直捣敌帅大纛';
  const unitBrief = selectedUnit ? ` · ${selectedUnit.name.split('·').pop()}（战力${selectedUnit.hp}）` : '';
  const latestLog = battle?.log?.length
    ? formatFieldDescriptionZh(battle.log[battle.log.length - 1]).replace(/，?兵权层级=/g, ' · ')
    : '';

  const battleFinished = Boolean(battle && battle.status !== 'active');
  const battleSpoils = battleFinished ? settleBattleSpoils(gameState, battle) : null;

  container.innerHTML = `
    <div class="battle-stage" id="battle-stage-root">
      <img class="battle-backdrop-blur" src="${escapeHtml(backdropUrl)}" alt="" aria-hidden="true" />
      <div class="skill-cutin-overlay" id="battle-mech-cutin" aria-hidden="true"></div>
      <div class="battle-topbar">
        ${renderSongPlacePlaqueHtml({
          seal: '阵',
          title: battle ? battle.title : '沙场兵阵',
          badge: battle ? (battleFinished ? (battleSpoils?.verdictSeal || '战毕') : `第 ${battle.turn}/${battle.maxTurns} 合`) : '',
          note: battle ? `${rankLabel} · ${orderSummary}${unitBrief}` : '待升帐点兵',
          extraClass: 'battle-top-plaque'
        })}
        <div class="battle-top-actions">
          ${isDevMode ? `
            <button class="song-btn song-btn-sm ${battle?.templateId === 'frozen_yellow_river' ? 'song-btn-gold' : ''}" data-b-tpl="frozen_yellow_river">黄河冰河</button>
            <button class="song-btn song-btn-sm ${battle?.templateId === 'huangtiandang_river' ? 'song-btn-gold' : ''}" data-b-tpl="huangtiandang_river">黄天荡水战</button>
            <button class="song-btn song-btn-sm ${battle?.templateId === 'xianren_mountain_pass' ? 'song-btn-gold' : ''}" data-b-tpl="xianren_mountain_pass">仙人关</button>
            <button class="song-btn song-btn-sm ${battle?.templateId === 'xiangyang_siege' ? 'song-btn-gold' : ''}" data-b-tpl="xiangyang_siege">襄阳城防</button>
          ` : ''}
          ${!battleFinished ? `<button class="ink-skip-link" data-b-back="1">鸣金回城</button>` : ''}
        </div>
      </div>

      ${!battle ? '<div class="lacquer-card">尚无战事展开，可于城中校场升帐出兵。</div>' : `
        <div class="battle-fullbleed-arena">
          <div class="battle-canvas-wrap">
            <canvas id="tactical-hex-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          </div>
          ${battleFinished && battleSpoils ? `
            <div class="duel-spoils-showcase battle-spoils-showcase">
              <div class="spoils-head-row">
                <span class="duel-aftermath-seal ${battleSpoils.won ? 'is-win' : 'is-loss'}">${escapeHtml(battleSpoils.verdictSeal)}</span>
                <div class="spoils-title-group">
                  <strong class="spoils-verdict-title">${escapeHtml(battleSpoils.verdictTitle)}</strong>
                  <span class="spoils-summary-line">${escapeHtml(battleSpoils.summaryLine)}</span>
                </div>
                <button type="button" class="song-btn song-btn-gold" data-b-finish="1">班师回城</button>
              </div>
              <div class="spoils-body-row">
                ${battleSpoils.lootItems?.length ? `
                  <div class="spoils-loot-strip" aria-label="入囊战利宝物">
                    ${battleSpoils.lootItems.map((it) => `
                      <div class="spoils-loot-plaque rarity-${escapeHtml(it.rarity || 'rare')}">
                        <span class="spoils-loot-thumb">
                          <img src="${escapeHtml(it.artSrc)}" alt="${escapeHtml(it.name)}" />
                          <span class="spoils-loot-seal">${escapeHtml(it.sealChar || '宝')}</span>
                        </span>
                        <span class="spoils-loot-info">
                          <strong>${escapeHtml(it.name)}</strong>
                          <span>${escapeHtml(it.categoryLabel)} · 已入锦囊</span>
                        </span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
                <div class="spoils-transitions-row">
                  ${(battleSpoils.transitions || []).map((tr) => `
                    <div class="spoils-transition-chip tone-${escapeHtml(tr.tone || 'gold')}">
                      <span class="spoils-chip-label">${escapeHtml(tr.label)}</span>
                      <span class="spoils-chip-values">
                        <em>${escapeHtml(tr.before)}</em>
                        <span class="spoils-arrow">➔</span>
                        <strong>${escapeHtml(tr.after)}</strong>
                      </span>
                    </div>
                  `).join('')}
                </div>
              </div>
              ${battleSpoils.highlights?.length ? `
                <div class="spoils-unlock-strip">
                  ${battleSpoils.highlights.map((h) => `<span class="spoils-unlock-note">✦ ${escapeHtml(h)}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          ` : `
            <div class="battle-command-bar" role="toolbar" aria-label="虎符军令栏">
              ${latestLog ? `<span class="battle-whisper-log">${escapeHtml(latestLog)}</span>` : ''}
              <div class="battle-tally-group">
                ${battle.availableMechanisms.includes('thunderbolt_ice_crack')
                  ? '<button class="song-btn song-btn-cinnabar song-btn-sm" data-b-mech="thunderbolt_ice_crack">霹雳裂冰</button>' : ''}
                ${battle.availableMechanisms.includes('river_fireship')
                  ? '<button class="song-btn song-btn-cinnabar song-btn-sm" data-b-mech="river_fireship">火船焚舰</button>' : ''}
                ${battle.availableMechanisms.includes('mountain_rockfall')
                  ? '<button class="song-btn song-btn-sm" data-b-mech="mountain_rockfall">滚木断路</button>' : ''}
                <button class="song-btn song-btn-gold song-btn-sm" data-b-mech="war_drum_surge">擂鼓连动</button>
                <button class="song-btn song-btn-cinnabar song-btn-sm" data-b-charge="1">孤骑斩旗</button>
                <button class="song-btn song-btn-celadon song-btn-sm" data-b-endturn="1">结束本合</button>
              </div>
            </div>
          `}
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-b-tpl]').forEach((b) => {
    b.addEventListener('click', () => actions.startBattleTemplate(b.dataset.bTpl));
  });
  const backBtn = container.querySelector('[data-b-back]');
  if (backBtn) backBtn.addEventListener('click', () => actions.switchStage('settlement'));
  container.querySelector('[data-b-finish]')?.addEventListener('click', () => {
    if (typeof actions.finishBattle === 'function') actions.finishBattle();
    else actions.switchStage('settlement');
  });
  container.querySelectorAll('[data-b-mech]').forEach((b) => {
    b.addEventListener('click', () => {
      const enemy = battle?.units?.find((u) => u.side === 'enemy' && u.hp > 0);
      triggerMechanismVfx(b.dataset.bMech, enemy ? { col: enemy.col, row: enemy.row } : { col: 5, row: 3 });
      showBattleMechanismCutIn(container.querySelector('#battle-stage-root'), b.dataset.bMech);
      setTimeout(() => actions.triggerBattleMech(b.dataset.bMech), 540);
    });
  });
  const chargeBtn = container.querySelector('[data-b-charge]');
  if (chargeBtn) chargeBtn.addEventListener('click', () => actions.launchLoneRiderCharge());
  const endBtn = container.querySelector('[data-b-endturn]');
  if (endBtn) endBtn.addEventListener('click', () => actions.endBattleTurn());

  if (!battle) return;
  const canvas = container.querySelector('#tactical-hex-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const bgImg = new Image();
  let rafId = 0;

  const drawBoard = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(243, 236, 224, 0.10)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#ddd0b6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const atlasReady = tacticalAtlas.loaded && tacticalAtlas.frames;

    for (let r = 0; r < BOARD_ROWS; r += 1) {
      for (let c = 0; c < BOARD_COLS; c += 1) {
        const { x, y } = hexToPixel(c, r);
        const terrain = battle.terrainGrid[`${c},${r}`];
        drawHexPoly(ctx, x, y, HEX_R - 1.5);

        if (terrain === 'deep_water') {
          ctx.fillStyle = 'rgba(18, 56, 94, 0.72)';
        } else if (terrain === 'frozen_river') {
          ctx.fillStyle = 'rgba(188, 218, 232, 0.28)';
        } else if (terrain === 'river') {
          ctx.fillStyle = 'rgba(42, 108, 128, 0.36)';
        } else if (terrain === 'fire') {
          ctx.fillStyle = 'rgba(188, 66, 28, 0.36)';
        } else {
          ctx.fillStyle = 'rgba(242, 232, 206, 0.09)';
        }
        ctx.fill();

        const isOrderHex =
          battle.battleOrder &&
          battle.battleOrder.targetHex.col === c &&
          battle.battleOrder.targetHex.row === r;
        const canMoveHere =
          selectedUnit &&
          battle.status === 'active' &&
          !selectedUnit.actedThisTurn &&
          terrain !== 'deep_water' &&
          hexDistance(selectedUnit, { col: c, row: r }) <= (selectedUnit.move || 3) &&
          hexDistance(selectedUnit, { col: c, row: r }) >= 1;

        ctx.strokeStyle = isOrderHex
          ? '#ffd468'
          : canMoveHere
            ? 'rgba(130, 232, 198, 0.75)'
            : 'rgba(244, 230, 198, 0.28)';
        ctx.lineWidth = isOrderHex ? 2.6 : canMoveHere ? 1.4 : 1;
        ctx.stroke();

        if (atlasReady && terrain === 'deep_water' && tacticalAtlas.frames.broken_ice_hole) {
          const f = tacticalAtlas.frames.broken_ice_hole;
          ctx.drawImage(tacticalAtlas.img, f.x, f.y, f.w, f.h, x - 24, y - 21, 48, 42);
        } else if (atlasReady && terrain === 'fire' && tacticalAtlas.frames.fire_sea_patch) {
          const f = tacticalAtlas.frames.fire_sea_patch;
          ctx.drawImage(tacticalAtlas.img, f.x, f.y, f.w, f.h, x - 24, y - 21, 48, 42);
        }

        if (isOrderHex) {
          if (atlasReady && tacticalAtlas.frames.fort_military_music_terrace) {
            const f = tacticalAtlas.frames.fort_military_music_terrace;
            ctx.globalAlpha = 0.88;
            ctx.drawImage(tacticalAtlas.img, f.x, f.y, f.w, f.h, x - 22, y - 22, 44, 38);
            ctx.globalAlpha = 1;
          }
          drawGoldenOrderChop(ctx, x, y);
        }
      }
    }

    for (const u of battle.units) {
      if (u.hp <= 0) continue;
      const { x, y } = hexToPixel(u.col, u.row);
      const isSel = u.id === selectedId;
      const badgeColor = u.side === 'player'
        ? (u.playerControlled ? '#1f705b' : '#355c70')
        : (u.isGeneralFlag ? '#a8261c' : '#735329');

      // 兵权纯视觉编码：可指挥营伍脚下为鎏金环，不可越权友军为淡青蓝暗环
      if (u.side === 'player') {
        ctx.beginPath();
        ctx.ellipse(x, y + 6, isSel ? 24 : 20, isSel ? 13.5 : 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = isSel
          ? 'rgba(255, 224, 130, 0.3)'
          : u.playerControlled
            ? 'rgba(232, 188, 92, 0.14)'
            : 'rgba(112, 152, 178, 0.14)';
        ctx.fill();
        ctx.strokeStyle = isSel
          ? '#ffe082'
          : u.playerControlled
            ? 'rgba(232, 188, 92, 0.72)'
            : 'rgba(130, 168, 194, 0.5)';
        ctx.lineWidth = isSel ? 2.4 : 1.3;
        ctx.stroke();
      }

      const spriteKey = pickUnitSpriteKey(u);
      const frame = atlasReady ? tacticalAtlas.frames[spriteKey] : null;
      if (frame) {
        ctx.drawImage(tacticalAtlas.img, frame.x, frame.y, frame.w, frame.h, x - 28, y - 34, 56, 49);
      } else {
        ctx.beginPath();
        ctx.arc(x, y - 4, 16, 0, Math.PI * 2);
        ctx.fillStyle = badgeColor;
        ctx.fill();
        ctx.lineWidth = isSel ? 2.6 : 1.5;
        ctx.strokeStyle = isSel ? '#ffe082' : '#f7edd5';
        ctx.stroke();
      }

      const label = formatUnitShortLabel(u);
      ctx.font = 'bold 10px "Songti SC", "Noto Serif SC", serif';
      const pillW = Math.max(48, ctx.measureText(label).width + 14);
      const pillX = x - pillW / 2;
      const pillY = y + 8;

      ctx.fillStyle = 'rgba(243, 236, 224, 0.94)';
      ctx.fillRect(pillX, pillY, pillW, 18);
      ctx.fillStyle = badgeColor;
      ctx.fillRect(pillX, pillY, 3.5, 18);
      ctx.strokeStyle = isSel ? '#395853' : 'rgba(116, 86, 52, 0.62)';
      ctx.lineWidth = isSel ? 1.4 : 1;
      ctx.strokeRect(pillX, pillY, pillW, 18);

      ctx.fillStyle = '#2a231c';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + 1, pillY + 11);

      const hpRatio = Math.max(0, Math.min(1, u.hp / 130));
      ctx.fillStyle = 'rgba(92, 72, 48, 0.18)';
      ctx.fillRect(pillX + 5, pillY + 13.5, pillW - 8, 2.8);
      ctx.fillStyle = u.side === 'player' ? '#395853' : '#a63226';
      ctx.fillRect(pillX + 5, pillY + 13.5, (pillW - 8) * hpRatio, 2.8);
    }

    if (activeMechVfx) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const progress = (now - activeMechVfx.startedAt) / activeMechVfx.durationMs;
      if (progress >= 0 && progress < 1) {
        drawMechanismVfxOverlay(ctx, battle, activeMechVfx, progress);
        if (typeof requestAnimationFrame === 'function' && !rafId) {
          rafId = requestAnimationFrame(() => {
            rafId = 0;
            if (document.body.contains(canvas)) drawBoard();
          });
        }
      } else {
        activeMechVfx = null;
      }
    }
  };

  bgImg.onload = drawBoard;
  bgImg.src = resolveBattleBackdrop(battle.templateId);
  ensureTacticalAtlasLoaded(drawBoard);
  drawBoard();

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let hit = null;
    let bestD = HEX_R;
    for (let r = 0; r < BOARD_ROWS; r += 1) {
      for (let c = 0; c < BOARD_COLS; c += 1) {
        const { x, y } = hexToPixel(c, r);
        const d = Math.hypot(mx - x, my - y);
        if (d < bestD) {
          bestD = d;
          hit = { col: c, row: r };
        }
      }
    }
    if (hit) actions.clickBattleHex(hit);
  });
}
