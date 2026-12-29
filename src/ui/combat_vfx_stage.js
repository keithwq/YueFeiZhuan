/**
 * SPEC-112 / SPEC-132 / SPEC-138:
 * 北宋手绘枯笔飞白、文武分轨与压箱特技多段演出导演引擎（彻底废除几何矢量圆环与粗线描边）
 * - 加载 4 幅实盘手绘飞白/泼墨笔触贴图（assets/vfx/vfx_brush_*.png）并支持普通招式牌画轻掠缓存
 * - 按 vfxProfile 分轨渲染：
 *   * 武艺常规：spear_pierce（直刺穿锋）/ heavy_cleave（重劈震落）/ wide_sweep（梨花横扫）/ steady_bastion（磐石稳守）/ coiling_return（回马双段折锋）
 *   * 朝堂文战：debate_decree（朱批墨浪）/ debate_canon（青玉经卷华光）/ debate_abacus（金墨算筹纵横）
 *   * 压箱特技与特殊绝杀：ultimate_dragon_flag（青金盘龙撕旗）/ ultimate_twin_hammer（双锤裂地双震环）/ ultimate_crimson_poem（满江红血墨狂草）/ ultimate_court_edicts（百官朱砂连印）/ special_iron_evidence（惊堂木铁证大印）/ special_ally_favor（金鼓援军横扫）
 */

export const ATMOSPHERE_MODES = Object.freeze([
  'snow_frost',
  'day_warm',
  'dusk_embers',
  'night_candle',
  'ice_storm',
  'court_incense',
  'rain_mist'
]);

const VFX_BRUSH_PATHS = Object.freeze({
  fierce: './assets/vfx/vfx_brush_fierce_spear.png',
  steady: './assets/vfx/vfx_brush_steady_ward.png',
  feint: './assets/vfx/vfx_brush_feint_coiling.png',
  impact: './assets/vfx/vfx_brush_impact_burst.png'
});

const VFX_ALPHA_SPRITE_PATHS = Object.freeze({
  sealCinnabar: './assets/ui/ui_seal_cinnabar.png',
  sealGold: './assets/ui/ui_seal_gold.png',
  debateScroll: './assets/vfx/vfx_debate_scroll.png'
});

/**
 * Color-to-Alpha 宣纸无损去底纯函数
 */
export function extractInkPaperAlpha(imageData) {
  if (!imageData?.data) return imageData;
  const d = imageData.data;
  if (d.length >= 16 && d[3] === 0 && d[d.length - 1] === 0) {
    return imageData;
  }
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const origA = d[i + 3] / 255;
    if (origA <= 0.01) {
      d[i + 3] = 0;
      continue;
    }
    const minChannel = Math.min(r, g, b);
    if (minChannel >= 244) {
      d[i + 3] = 0;
      continue;
    }
    const paperLift = Math.min(1, Math.pow((244 - minChannel) / 184, 0.84));
    const outA = Math.max(0, Math.min(1, paperLift * origA));
    if (outA <= 0.02) {
      d[i + 3] = 0;
      continue;
    }
    const whiteShare = 246 * (1 - paperLift);
    d[i] = Math.max(0, Math.min(255, Math.round((r - whiteShare) / Math.max(0.14, paperLift))));
    d[i + 1] = Math.max(0, Math.min(255, Math.round((g - whiteShare) / Math.max(0.14, paperLift))));
    d[i + 2] = Math.max(0, Math.min(255, Math.round((b - whiteShare) / Math.max(0.14, paperLift))));
    d[i + 3] = Math.round(outA * 255);
  }
  return imageData;
}

const brushSpriteCache = {
  started: false,
  canvases: {},
  alphaSprites: {},
  skillArtImgs: {}
};

function ensureBrushSpritesLoaded() {
  if (brushSpriteCache.started || typeof Image === 'undefined' || typeof document === 'undefined') return;
  brushSpriteCache.started = true;

  for (const [key, src] of Object.entries(VFX_BRUSH_PATHS)) {
    const img = new Image();
    img.onload = () => {
      try {
        const off = document.createElement('canvas');
        off.width = img.naturalWidth || 512;
        off.height = img.naturalHeight || 512;
        const octx = off.getContext('2d');
        octx.drawImage(img, 0, 0);
        const imgData = octx.getImageData(0, 0, off.width, off.height);
        extractInkPaperAlpha(imgData);
        octx.putImageData(imgData, 0, 0);
        brushSpriteCache.canvases[key] = off;
      } catch {
        brushSpriteCache.canvases[key] = img;
      }
    };
    img.src = src;
  }

  for (const [key, src] of Object.entries(VFX_ALPHA_SPRITE_PATHS)) {
    const img = new Image();
    img.onload = () => {
      brushSpriteCache.alphaSprites[key] = img;
    };
    img.src = src;
  }
}

function getCachedSkillArt(src) {
  if (!src || typeof Image === 'undefined') return null;
  let img = brushSpriteCache.skillArtImgs[src];
  if (!img) {
    img = new Image();
    img.src = src;
    brushSpriteCache.skillArtImgs[src] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function triggerScreenShake(targetEl, intensity = 'medium') {
  if (!targetEl || prefersReducedMotion()) return;
  const cls = intensity === 'heavy' ? 'stage-shake-heavy' : 'stage-shake-light';
  targetEl.classList.remove('stage-shake-light', 'stage-shake-heavy');
  void targetEl.offsetWidth;
  targetEl.classList.add(cls);
  setTimeout(() => targetEl.classList.remove(cls), 380);
}

function seedAmbientParticles(mode, w, h) {
  const count = mode === 'ice_storm' ? 58 : mode === 'snow_frost' || mode === 'rain_mist' ? 42 : 28;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: mode === 'court_incense' ? 10 + Math.random() * 18 : 1.6 + Math.random() * 2.8,
      vx: mode === 'ice_storm' ? -2.0 - Math.random() * 2.1
        : mode === 'snow_frost' || mode === 'rain_mist' ? -0.45 - Math.random() * 0.55
          : (Math.random() - 0.5) * 0.35,
      vy: mode === 'night_candle' || mode === 'dusk_embers' || mode === 'court_incense'
        ? -(0.32 + Math.random() * 0.68)
        : 0.42 + Math.random() * 1.15,
      alpha: 0.22 + Math.random() * 0.52,
      tilt: (Math.random() - 0.5) * 0.9,
      phase: Math.random() * Math.PI * 2
    });
  }
  return out;
}

function fillSoftInkMist(ctx, cx, cy, radius, r, g, b, alpha) {
  if (alpha <= 0.005 || radius <= 1) return;
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.06, cx, cy, radius);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
  grad.addColorStop(0.52, `rgba(${r}, ${g}, ${b}, ${alpha * 0.42})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

function fillRingShockwave(ctx, cx, cy, radius, bandWidth, r, g, b, alpha) {
  if (alpha <= 0.008 || radius <= 4) return;
  const wardSprite = brushSpriteCache.canvases.steady || brushSpriteCache.canvases.impact;
  if (wardSprite && typeof ctx.drawImage === 'function') {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.72));
    ctx.translate(cx, cy);
    ctx.rotate(radius * 0.012);
    const sz = radius * 2.1;
    ctx.drawImage(wardSprite, -sz * 0.5, -sz * 0.5, sz, sz);
    ctx.restore();
  }
  const outer = radius + bandWidth * 0.55;
  const grad = ctx.createRadialGradient(cx, cy, Math.max(2, radius * 0.25), cx, cy, outer);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.34).toFixed(2)})`);
  grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.18).toFixed(2)})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(cx - outer, cy - outer, outer * 2, outer * 2);
}

function fillOrganicInkDrop(ctx, x, y, angle, len, thickness, fillStyle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(1.2, len), Math.max(0.8, thickness), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fillCarvedSealStamp(ctx, cx, cy, size, text, alpha, rot = 0, bgRgba = 'rgba(176, 36, 26, 0.92)') {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const half = size * 0.5;
  const isGoldTone = /182|176,\s*124|196,\s*148/.test(String(bgRgba));
  const sealSprite = isGoldTone
    ? (brushSpriteCache.alphaSprites.sealGold || brushSpriteCache.alphaSprites.sealCinnabar)
    : brushSpriteCache.alphaSprites.sealCinnabar;
  if (sealSprite && sealSprite.complete && sealSprite.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
    ctx.drawImage(sealSprite, -half, -half, size, size);
  } else {
    fillSoftInkMist(ctx, 0, 0, half * 1.1, isGoldTone ? 178 : 166, isGoldTone ? 128 : 50, isGoldTone ? 46 : 38, 0.78);
  }
  ctx.fillStyle = '#fff5df';
  ctx.font = `bold ${Math.round(size * (text.length > 1 ? 0.34 : 0.52))}px "STKaiti", "KaiTi", "Songti SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawDirectionalBrushSprite(ctx, sprite, {
  fromX,
  fromY,
  toX,
  toY,
  revealRatio = 1,
  thickness = 180,
  alpha = 1
}) {
  if (!sprite || alpha <= 0.01) return false;
  const dx = toX - fromX;
  const dy = toY - fromY;
  const span = Math.max(40, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const sw = sprite.width || sprite.naturalWidth || 512;
  const sh = sprite.height || sprite.naturalHeight || 288;
  const revealW = Math.max(0.08, Math.min(1, revealRatio));

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(fromX, fromY);
  ctx.rotate(angle);
  if (dx < 0) ctx.scale(1, -1);
  ctx.drawImage(
    sprite,
    0, 0, sw * revealW, sh,
    -span * 0.06, -thickness * 0.5, span * 1.12 * revealW, thickness
  );
  ctx.restore();
  return true;
}

/**
 * 普通技能施放时，在战场中景轻掠浮现该招式的独立宋画插图缩影（让不同普通技能肉眼可见截然不同的招式画意）
 */
function drawSkillArtFlash(ctx, artImg, { w, h, dir, prog, fade }) {
  if (!artImg || prog < 0.06 || prog > 0.78) return;
  const localP = (prog - 0.06) / 0.72;
  const flashAlpha = Math.sin(localP * Math.PI) * 0.44 * fade;
  if (flashAlpha <= 0.01) return;

  const boxW = Math.min(138, w * 0.14);
  const boxH = boxW * 1.45;
  const cx = w * 0.5 - dir * (w * 0.12) + dir * localP * (w * 0.12);
  const cy = h * 0.34;

  ctx.save();
  ctx.globalAlpha = flashAlpha;
  ctx.translate(cx, cy);
  ctx.rotate(dir * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, boxW * 0.54, boxH * 0.48, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(artImg, -boxW * 0.55, -boxH * 0.55, boxW * 1.1, boxH * 1.1);
  ctx.restore();
}

export function createStageVfxDirector(canvas, { atmosphereMode = 'snow_frost' } = {}) {
  ensureBrushSpritesLoaded();
  const mode = ATMOSPHERE_MODES.includes(atmosphereMode) ? atmosphereMode : 'snow_frost';
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let rafId = 0;
  let running = false;
  let lastW = 960;
  let lastH = 540;
  let ambient = seedAmbientParticles(mode, lastW, lastH);
  let activeClashes = [];
  let activeTelegraphs = [];
  let activeStanceAura = null;

  function syncCanvasSize() {
    if (!canvas || !ctx) return { w: lastW, h: lastH };
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const w = Math.max(320, canvas.clientWidth || 960);
    const h = Math.max(200, canvas.clientHeight || 540);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      lastW = w;
      lastH = h;
      ambient = seedAmbientParticles(mode, w, h);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function drawAmbient(w, h, t) {
    if (!ctx) return;
    for (const p of ambient) {
      p.x += p.vx + Math.sin(t * 0.0012 + p.phase) * 0.26;
      p.y += p.vy;
      if (p.x < -24) p.x = w + 18;
      if (p.x > w + 24) p.x = -18;
      if (p.y < -24) p.y = h + 18;
      if (p.y > h + 24) p.y = -18;

      if (mode === 'snow_frost' || mode === 'ice_storm') {
        fillSoftInkMist(ctx, p.x, p.y, p.r * 2.1, 244, 248, 255, p.alpha * 0.72);
      } else if (mode === 'rain_mist') {
        fillOrganicInkDrop(ctx, p.x, p.y, 1.32, p.r * 3.4, 0.9, `rgba(202, 224, 236, ${p.alpha * 0.56})`);
      } else if (mode === 'night_candle') {
        const flicker = 0.65 + 0.35 * Math.sin(t * 0.006 + p.phase);
        fillSoftInkMist(ctx, p.x, p.y, p.r * 3.4, 255, 208, 114, p.alpha * flicker * 0.85);
      } else if (mode === 'dusk_embers') {
        fillOrganicInkDrop(ctx, p.x, p.y, p.tilt, p.r * 1.4, p.r * 0.65, `rgba(236, 122, 58, ${p.alpha * 0.76})`);
      } else if (mode === 'court_incense') {
        fillSoftInkMist(ctx, p.x, p.y, p.r, 222, 214, 192, p.alpha * 0.14);
      } else {
        fillSoftInkMist(ctx, p.x, p.y, p.r * 2.2, 255, 238, 192, p.alpha * 0.45);
      }
    }
  }

  /**
   * 压箱特技 / 拍案亮证 / 故交援护 · 专属多段差异化特效导演
   */
  function drawSignatureProfileVfx(c, w, h, { startX, startY, targetX, targetY, dir, prog, easeOut, hitProg, hitEase, fade }) {
    const prof = c.vfxProfile;

    // 暗场聚光氛围幕（让特技色彩极度突出）
    const veilA = Math.sin(Math.min(1, prog * 1.15) * Math.PI) * 0.42;
    ctx.fillStyle = `rgba(10, 7, 5, ${veilA})`;
    ctx.fillRect(0, 0, w, h);

    if (prof === 'ultimate_dragon_flag') {
      // 沥泉龙吟斩旗：青金泼墨盘龙 S 形穿云 + 裂旗红绸残片飞散
      const steps = 18;
      const maxSteps = Math.floor(steps * Math.min(1, easeOut * 1.35));
      for (let i = 0; i < maxSteps; i += 1) {
        const u = i / steps;
        const px = startX + (targetX - startX) * u;
        const py = startY + (targetY - startY) * u + Math.sin(u * Math.PI * 3.2 - prog * 7) * 44;
        fillSoftInkMist(ctx, px, py, 34 + Math.sin(u * Math.PI) * 32, 34, 142, 168, fade * 0.42);
        fillSoftInkMist(ctx, px + dir * 10, py - 8, 20, 242, 198, 96, fade * 0.48);
      }
      const feintSprite = brushSpriteCache.canvases.feint || brushSpriteCache.canvases.fierce;
      if (feintSprite) {
        drawDirectionalBrushSprite(ctx, feintSprite, {
          fromX: startX,
          fromY: startY + 26,
          toX: targetX,
          toY: targetY - 18,
          revealRatio: Math.min(1, easeOut * 1.35),
          thickness: Math.min(h * 0.52, 270),
          alpha: fade * 0.98
        });
      }
      if (hitProg > 0) {
        fillRingShockwave(ctx, targetX, targetY, 34 + hitEase * 170, 28, 76, 198, 212, fade * 0.72);
        fillRingShockwave(ctx, targetX, targetY, 18 + hitEase * 115, 22, 246, 204, 108, fade * 0.78);
        // 撕裂的敌帅旗红绸残片飞散
        for (let k = 0; k < 10; k += 1) {
          const ang = -1.2 + k * 0.28;
          const sx = targetX + Math.cos(ang) * hitEase * 180 * dir;
          const sy = targetY + Math.sin(ang) * hitEase * 130 + hitProg * 28;
          fillOrganicInkDrop(ctx, sx, sy, ang + prog * 3, 18, 4.5, `rgba(196, 38, 28, ${fade * 0.88})`);
        }
      }
      return;
    }

    if (prof === 'ultimate_twin_hammer') {
      // 双锤震浮屠：双道金墨重锤从天轰落 + 双重震地金砂裂波
      const plungeY = Math.min(targetY + 28, -40 + easeOut * (targetY + 86));
      for (const offset of [-38, 38]) {
        fillSoftInkMist(ctx, targetX + offset, plungeY, 64, 246, 192, 74, fade * 0.62);
        fillOrganicInkDrop(ctx, targetX + offset, plungeY - 22, Math.PI * 0.5, 68, 18, `rgba(226, 168, 56, ${fade * 0.72})`);
      }
      if (hitProg > 0) {
        fillRingShockwave(ctx, targetX, targetY + 18, 24 + hitEase * 210, 34, 248, 196, 86, fade * 0.86);
        fillRingShockwave(ctx, targetX, targetY + 18, 12 + hitEase * 132, 24, 212, 74, 34, fade * 0.72);
        for (let k = 0; k < 14; k += 1) {
          const ang = -Math.PI + (k / 13) * Math.PI;
          const dist = 30 + hitEase * (120 + (k % 3) * 44);
          fillOrganicInkDrop(
            ctx,
            targetX + Math.cos(ang) * dist,
            targetY + 24 + Math.sin(ang) * dist * 0.65,
            ang,
            13,
            5.5,
            k % 2 === 0 ? `rgba(250, 208, 102, ${fade * 0.9})` : `rgba(28, 20, 14, ${fade * 0.86})`
          );
        }
      }
      return;
    }

    if (prof === 'ultimate_crimson_poem') {
      // 满江红·泣血抗疏：全屏朱砂狂草血墨浪涌 + 四枚诗词朱印掠空
      const waveX = startX + (targetX - startX) * easeOut;
      fillSoftInkMist(ctx, waveX, h * 0.4, Math.min(w, h) * 0.44, 196, 36, 26, fade * 0.56);
      const fierceSprite = brushSpriteCache.canvases.fierce;
      if (fierceSprite) {
        drawDirectionalBrushSprite(ctx, fierceSprite, {
          fromX: startX - dir * 20,
          fromY: h * 0.48,
          toX: targetX + dir * 20,
          toY: h * 0.28,
          revealRatio: Math.min(1, easeOut * 1.25),
          thickness: Math.min(h * 0.54, 286),
          alpha: fade * 0.92
        });
      }
      const poemChars = ['壮', '怀', '忠', '肝'];
      poemChars.forEach((ch, idx) => {
        const delay = idx * 0.11;
        const pLocal = Math.max(0, Math.min(1, (prog - delay) / 0.65));
        if (pLocal <= 0) return;
        const cx = startX + (targetX - startX) * (0.22 + idx * 0.23);
        const cy = h * (0.28 + (idx % 2) * 0.16) - pLocal * 18;
        fillCarvedSealStamp(ctx, cx, cy, 42 + pLocal * 8, ch, Math.sin(pLocal * Math.PI) * 0.92, (idx - 1.5) * 0.08);
      });
      return;
    }

    if (prof === 'ultimate_court_edicts') {
      // 清君侧·百官联名：金光御柱 + 五枚朝臣朱砂印信连环压落
      fillSoftInkMist(ctx, targetX, h * 0.36, 175, 248, 204, 96, fade * 0.46);
      const seals = ['清', '君', '侧', '公', '论'];
      seals.forEach((ch, idx) => {
        const delay = idx * 0.09;
        const pLocal = Math.max(0, Math.min(1, (prog - delay) / 0.55));
        if (pLocal <= 0) return;
        const colX = targetX + (idx - 2) * 44;
        const rowY = targetY + (idx % 2 === 0 ? -36 : 24) - (1 - pLocal) * 48;
        fillCarvedSealStamp(ctx, colX, rowY, 44, ch, fade * Math.min(1, pLocal * 1.8), (idx - 2) * 0.06);
      });
      if (hitProg > 0) {
        fillRingShockwave(ctx, targetX, targetY, 32 + hitEase * 175, 30, 244, 194, 88, fade * 0.78);
      }
      return;
    }

    if (prof === 'special_iron_evidence') {
      // 拍案亮证 · 铁证如山：惊堂木黑墨震波 + 硕大朱砂「铁证」官印当胸压下
      const stampScale = hitProg > 0 ? (1.45 - Math.min(1, hitEase * 1.4) * 0.45) : 1.5;
      fillRingShockwave(ctx, targetX, targetY, 20 + easeOut * 210, 36, 188, 34, 24, fade * 0.85);
      fillCarvedSealStamp(ctx, targetX, targetY, 88 * stampScale, '铁证', fade * 0.96, -0.09, 'rgba(176, 28, 20, 0.95)');
      return;
    }

    if (prof === 'special_ally_favor') {
      // 故交援护：金鼓光环 + 绯金援军战旗扫屏
      fillRingShockwave(ctx, startX, startY, 30 + easeOut * 240, 32, 248, 206, 102, fade * 0.78);
      fillRingShockwave(ctx, targetX, targetY, 22 + hitEase * 165, 28, 214, 72, 42, fade * 0.76);
      const fierceSprite = brushSpriteCache.canvases.fierce;
      if (fierceSprite) {
        drawDirectionalBrushSprite(ctx, fierceSprite, {
          fromX: startX,
          fromY: startY,
          toX: targetX,
          toY: targetY,
          revealRatio: Math.min(1, easeOut * 1.3),
          thickness: 240,
          alpha: fade * 0.92
        });
      }
      fillCarvedSealStamp(ctx, targetX, targetY - 42, 54, '援军', fade * 0.92, 0.05, 'rgba(182, 126, 36, 0.94)');
    }
  }

  /**
   * 朝堂舌战普通文战三轨动效（彻底告别舞枪特效）
   */
  function drawDebateProfileVfx(c, w, h, { startX, startY, targetX, targetY, dir, prog, easeOut, hitProg, hitEase, fade }) {
    const prof = c.vfxProfile;
    if (prof === 'debate_canon') {
      // 经史大义：青玉书香云雾 + 北宋手绘竹简奏疏实绘贴图前推（废除程序矩形条）
      fillSoftInkMist(ctx, targetX - dir * 32, targetY, 138 + easeOut * 34, 58, 168, 142, fade * 0.52);
      const scrollSprite = brushSpriteCache.alphaSprites.debateScroll;
      if (scrollSprite && scrollSprite.complete && scrollSprite.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
        for (let i = 0; i < 3; i += 1) {
          const u = Math.max(0, Math.min(1, easeOut * (1.12 - i * 0.14)));
          const sx = startX + (targetX - startX) * (0.28 + u * 0.64);
          const sy = targetY + (i - 1) * 44 + Math.sin(i * 1.4 + prog * 4) * 16;
          const sz = (96 - i * 10) * (0.85 + u * 0.24);
          ctx.save();
          ctx.globalAlpha = fade * (0.90 - i * 0.16);
          ctx.translate(sx, sy);
          ctx.rotate(dir * (-0.12 + i * 0.1));
          ctx.drawImage(scrollSprite, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }
      }
      if (hitProg > 0) fillRingShockwave(ctx, targetX, targetY, 24 + hitEase * 125, 22, 74, 186, 158, fade * 0.68);
      return;
    }

    if (prof === 'debate_abacus') {
      // 核账诘问 / 以退为进：金墨算筹纵横攒射破绽
      for (let i = 0; i < 9; i += 1) {
        const u = Math.max(0, Math.min(1, easeOut * 1.25 - i * 0.04));
        const px = startX + (targetX - startX) * u;
        const py = startY + (i - 4) * 22 + Math.sin(u * Math.PI * 2 + i) * 16;
        fillOrganicInkDrop(ctx, px, py, Math.atan2(targetY - startY, targetX - startX), 26, 3.2, `rgba(238, 188, 86, ${fade * 0.88})`);
      }
      if (hitProg > 0) fillCarvedSealStamp(ctx, targetX, targetY, 44, '诘', fade * 0.86, 0.08, 'rgba(176, 124, 34, 0.92)');
      return;
    }

    // debate_decree：奏疏墨浪奔涌 + 朱批压顶
    const waveX = startX + (targetX - startX) * easeOut;
    fillSoftInkMist(ctx, waveX, targetY, 130, 32, 24, 18, fade * 0.64);
    fillSoftInkMist(ctx, waveX + dir * 24, targetY - 12, 92, 192, 46, 34, fade * 0.46);
    for (let i = 0; i < 7; i += 1) {
      const rx = startX + (targetX - startX) * Math.min(1, easeOut * (0.75 + i * 0.08));
      const ry = targetY + (i - 3) * 26;
      fillOrganicInkDrop(ctx, rx, ry, dir > 0 ? -0.1 : Math.PI + 0.1, 34, 5.5, i % 2 === 0 ? `rgba(24, 18, 14, ${fade * 0.82})` : `rgba(196, 46, 34, ${fade * 0.78})`);
    }
    if (hitProg > 0) fillCarvedSealStamp(ctx, targetX, targetY, 48, '谏', fade * 0.9, -0.07);
  }

  function drawClash(c, w, h, now) {
    const prog = (now - c.startedAt) / c.durationMs;
    if (prog < 0 || prog >= 1) return false;
    const easeOut = 1 - Math.pow(1 - prog, 3);
    const hitProg = Math.max(0, Math.min(1, (prog - 0.14) / 0.86));
    const hitEase = 1 - Math.pow(1 - hitProg, 3);
    const fade = prog < 0.72 ? 1 : Math.max(0, (1 - prog) / 0.28);

    const isRightAtk = c.attackerSide === 'right';
    const dir = isRightAtk ? -1 : 1;
    const startX = isRightAtk ? w * 0.82 : w * 0.18;
    const startY = h * 0.38;
    const targetX = isRightAtk ? w * 0.17 : w * 0.83;
    const targetY = h * 0.35;

    ctx.save();

    // 1. 玩家受击暗角与爆光晕染
    if (isRightAtk && prog < 0.65) {
      const hurtA = Math.sin((prog / 0.65) * Math.PI) * 0.36;
      const edgeG = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      edgeG.addColorStop(0, 'rgba(140, 22, 16, 0)');
      edgeG.addColorStop(1, `rgba(168, 28, 20, ${hurtA})`);
      ctx.fillStyle = edgeG;
      ctx.fillRect(0, 0, w, h);
    }

    if (prog < 0.32) {
      const flashA = (1 - prog / 0.32) * (c.heavyImpact ? 0.44 : 0.28);
      fillSoftInkMist(ctx, targetX, targetY, Math.min(w, h) * 0.34, isRightAtk ? 226 : 244, isRightAtk ? 64 : 204, isRightAtk ? 44 : 118, flashA);
    }

    // 2. 分轨核心特效：特技奥义 / 朝堂文战 / 武艺分轨
    const prof = c.vfxProfile || '';
    if (c.isSignature || prof.startsWith('ultimate_') || prof.startsWith('special_')) {
      drawSignatureProfileVfx(c, w, h, { startX, startY, targetX, targetY, dir, prog, easeOut, hitProg, hitEase, fade });
    } else if (prof.startsWith('debate_')) {
      const artImg = getCachedSkillArt(c.artSrc);
      drawSkillArtFlash(ctx, artImg, { w, h, dir, prog, fade });
      drawDebateProfileVfx(c, w, h, { startX, startY, targetX, targetY, dir, prog, easeOut, hitProg, hitEase, fade });
    } else {
      // 普通武艺技能：先掠现本招专属宋画缩影，再依流派分化笔势轨
      const artImg = getCachedSkillArt(c.artSrc);
      drawSkillArtFlash(ctx, artImg, { w, h, dir, prog, fade });

      const brushKey = c.stanceTag === 'steady' ? 'steady' : c.stanceTag === 'feint' ? 'feint' : 'fierce';
      const brushSprite = brushSpriteCache.canvases[brushKey];
      const reveal = Math.min(1, easeOut * 1.24);

      if (prof === 'heavy_cleave') {
        // 挑滑车·重劈：高弧起落砸击 + 金尘震环
        if (brushSprite) {
          drawDirectionalBrushSprite(ctx, brushSprite, {
            fromX: startX + dir * 40,
            fromY: h * 0.14,
            toX: targetX,
            toY: targetY + 34,
            revealRatio: reveal,
            thickness: Math.min(h * 0.48, 256),
            alpha: fade * 0.96
          });
        }
        if (hitProg > 0) fillRingShockwave(ctx, targetX, targetY + 18, 20 + hitEase * 135, 24, 242, 182, 82, fade * 0.68);
      } else if (prof === 'wide_sweep') {
        // 梨花横扫：石青大弧横扫 + 漫天梨花白瓣飞舞
        const wardSize = Math.min(w, h) * (0.48 + easeOut * 0.22);
        if (brushSprite) {
          ctx.save();
          ctx.globalAlpha = fade * 0.94;
          ctx.translate(targetX - dir * wardSize * 0.12, targetY);
          if (dir < 0) ctx.scale(-1, 1);
          ctx.rotate(easeOut * 0.35);
          ctx.drawImage(brushSprite, -wardSize * 0.5, -wardSize * 0.5, wardSize, wardSize);
          ctx.restore();
        }
        for (let i = 0; i < 12; i += 1) {
          const ang = (i / 12) * Math.PI * 2 + prog * 2.4;
          const rad = 42 + easeOut * 115;
          fillOrganicInkDrop(ctx, targetX + Math.cos(ang) * rad, targetY + Math.sin(ang) * rad * 0.65, ang, 7, 3.2, `rgba(248, 244, 232, ${fade * 0.85})`);
        }
      } else if (prof === 'coiling_return') {
        // 回马虚枪 / 虚晃：双段折返游龙轨迹
        const midX = (startX + targetX) * 0.5;
        const midY = startY - 56;
        if (brushSprite) {
          drawDirectionalBrushSprite(ctx, brushSprite, {
            fromX: startX,
            fromY: startY + 28,
            toX: midX,
            toY: midY,
            revealRatio: Math.min(1, easeOut * 1.8),
            thickness: 128,
            alpha: fade * 0.72
          });
          if (prog > 0.14) {
            drawDirectionalBrushSprite(ctx, brushSprite, {
              fromX: midX,
              fromY: midY,
              toX: targetX,
              toY: targetY + 12,
              revealRatio: Math.min(1, (prog - 0.14) * 1.9),
              thickness: Math.min(h * 0.44, 224),
              alpha: fade * 0.96
            });
          }
        }
      } else if (brushKey === 'steady') {
        const wardSize = Math.min(w, h) * (0.42 + easeOut * 0.18);
        if (brushSprite) {
          ctx.save();
          ctx.globalAlpha = fade * 0.94;
          ctx.translate(targetX - dir * wardSize * 0.16, targetY);
          if (dir < 0) ctx.scale(-1, 1);
          ctx.drawImage(brushSprite, -wardSize * 0.5, -wardSize * 0.5, wardSize, wardSize);
          ctx.restore();
        } else {
          fillSoftInkMist(ctx, targetX, targetY, wardSize * 0.45, 58, 156, 132, fade * 0.45);
        }
      } else if (brushSprite) {
        drawDirectionalBrushSprite(ctx, brushSprite, {
          fromX: startX,
          fromY: startY,
          toX: targetX,
          toY: targetY,
          revealRatio: reveal,
          thickness: Math.min(h * 0.44, c.heavyImpact ? 248 : 204),
          alpha: fade * 0.96
        });
      } else {
        fillSoftInkMist(ctx, startX + (targetX - startX) * reveal, targetY, 96, 188, 48, 34, fade * 0.36);
      }
    }

    // 3. 命中瞬间受击点泼墨炸裂与飞墨
    const impactSprite = brushSpriteCache.canvases.impact;
    if (hitProg > 0) {
      const burstSize = Math.min(w, h) * ((c.isSignature ? 0.44 : c.heavyImpact ? 0.36 : 0.28) + hitEase * 0.18);
      if (impactSprite) {
        ctx.save();
        ctx.globalAlpha = fade * (c.heavyImpact ? 0.96 : 0.86);
        ctx.translate(targetX, targetY);
        ctx.rotate(c.burstRot + hitEase * 0.14 * dir);
        ctx.drawImage(impactSprite, -burstSize * 0.5, -burstSize * 0.5, burstSize, burstSize);
        ctx.restore();
      }

      for (const sp of c.sparks) {
        const sx = targetX + sp.vx * hitEase * (c.isSignature ? 240 : 195);
        const sy = targetY + sp.vy * hitEase * (c.isSignature ? 175 : 148) + hitProg * hitProg * 38;
        const ang = Math.atan2(sp.vy + hitProg * 0.4, sp.vx);
        const dropColor = sp.isInk
          ? `rgba(24, 17, 13, ${fade * 0.88})`
          : isRightAtk
            ? `rgba(232, 96, 62, ${fade * 0.9})`
            : `rgba(242, 198, 102, ${fade * 0.92})`;
        fillOrganicInkDrop(
          ctx,
          sx,
          sy,
          ang,
          sp.r * 2.4 * (1 - prog * 0.35),
          sp.r * 0.72 * (1 - prog * 0.4),
          dropColor
        );
      }
    }

    // 4. 行楷水墨招名掠屏（特技交由 DOM 专属奥义横卷呈现大招名，普通招式于中景掠屏）
    if (!c.isSignature) {
      const textX = w * 0.5 + dir * w * 0.08;
      const textY = h * 0.41 - prog * 16;
      const scale = 0.9 + easeOut * 0.2;
      ctx.save();
      ctx.translate(textX, textY);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = 'bold 42px "STKaiti", "KaiTi", "Songti SC", "Noto Serif SC", serif';
      ctx.fillStyle = `rgba(16, 11, 8, ${fade * 0.82})`;
      ctx.fillText(c.moveName, 3, 4);

      ctx.fillStyle = isRightAtk
        ? `rgba(255, 166, 138, ${fade})`
        : (c.countered || c.heavyImpact ? `rgba(250, 220, 138, ${fade})` : `rgba(252, 244, 226, ${fade})`);
      ctx.fillText(c.moveName, 0, 0);

      if (c.impactText) {
        ctx.font = 'bold 21px "STKaiti", "KaiTi", "Songti SC", serif';
        ctx.fillStyle = isRightAtk ? `rgba(255, 214, 168, ${fade})` : `rgba(238, 92, 68, ${fade})`;
        ctx.fillText(c.impactText, 0, 38);
      }
      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  function drawTelegraph(tg, w, h, now) {
    const prog = (now - tg.startedAt) / tg.durationMs;
    if (prog < 0 || prog >= 1) return false;
    const easeOut = 1 - Math.pow(1 - prog, 3);
    const fade = prog < 0.62 ? 1 : Math.max(0, (1 - prog) / 0.38);
    const ox = tg.side === 'right' ? w * 0.81 : w * 0.19;
    const oy = h * 0.4;
    const dir = tg.side === 'right' ? -1 : 1;

    const brushKey = tg.stanceTag === 'steady' ? 'steady' : tg.stanceTag === 'feint' ? 'feint' : 'fierce';
    const sprite = brushSpriteCache.canvases[brushKey];

    ctx.save();
    if (brushKey === 'steady') {
      const size = Math.min(156, Math.min(w, h) * (0.18 + easeOut * 0.06));
      if (sprite) {
        ctx.globalAlpha = fade * 0.52;
        ctx.translate(tg.side === 'right' ? w * 0.87 : w * 0.13, h * 0.3);
        if (dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
      } else {
        fillSoftInkMist(ctx, ox, h * 0.3, size * 0.42, 58, 156, 132, fade * 0.28);
      }
    } else if (sprite) {
      drawDirectionalBrushSprite(ctx, sprite, {
        fromX: ox,
        fromY: oy + 10,
        toX: ox + dir * (w * 0.44 * easeOut),
        toY: oy - 12,
        revealRatio: Math.min(1, 0.35 + easeOut * 0.65),
        thickness: Math.min(h * 0.3, 142),
        alpha: fade * 0.78
      });
    } else {
      fillSoftInkMist(ctx, ox + dir * 64 * easeOut, oy, 82, 188, 56, 38, fade * 0.32);
    }

    for (const sp of tg.sparks) {
      const sx = ox + dir * sp.dx * easeOut * 185;
      const sy = oy + sp.dy * easeOut * 88;
      const color = tg.stanceTag === 'fierce'
        ? `rgba(218, 76, 48, ${fade * 0.82})`
        : tg.stanceTag === 'steady'
          ? `rgba(74, 172, 144, ${fade * 0.8})`
          : `rgba(222, 164, 62, ${fade * 0.82})`;
      fillOrganicInkDrop(ctx, sx, sy, Math.atan2(sp.dy, dir * sp.dx), sp.r * 2.1, sp.r * 0.65, color);
    }
    ctx.restore();
    return true;
  }

  function drawPersistentStanceAura(aura, w, h, now) {
    if (!aura || !ctx) return;
    const ox = aura.side === 'right' ? w * 0.85 : w * 0.15;
    const oy = h * 0.36;
    const dir = aura.side === 'right' ? -1 : 1;
    const pulse = 0.55 + 0.45 * Math.sin(now * 0.0046);
    const brushKey = aura.stanceTag === 'steady' ? 'steady' : aura.stanceTag === 'feint' ? 'feint' : 'fierce';
    const sprite = brushSpriteCache.canvases[brushKey];

    ctx.save();
    if (aura.stanceTag === 'fierce') {
      fillSoftInkMist(ctx, ox, oy, 132 + pulse * 28, 196, 48, 32, 0.2 * pulse);
    } else if (aura.stanceTag === 'steady') {
      fillSoftInkMist(ctx, ox, oy, 124 + pulse * 20, 56, 158, 132, 0.18 * pulse);
    } else {
      fillSoftInkMist(ctx, ox, oy, 124 + pulse * 22, 214, 156, 56, 0.18 * pulse);
    }

    if (sprite) {
      const cycle = (now % 1800) / 1800;
      const waveA = Math.sin(cycle * Math.PI) * 0.34;
      if (brushKey === 'steady') {
        const s = Math.min(136, Math.min(w, h) * 0.2) + pulse * 10;
        ctx.save();
        ctx.globalAlpha = waveA * 0.72;
        ctx.translate(aura.side === 'right' ? w * 0.87 : w * 0.13, h * 0.3);
        if (dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -s * 0.5, -s * 0.5, s, s);
        ctx.restore();
      } else {
        drawDirectionalBrushSprite(ctx, sprite, {
          fromX: ox + dir * 12,
          fromY: oy + 14,
          toX: ox + dir * (130 + cycle * 95),
          toY: oy - 10,
          revealRatio: 0.3 + cycle * 0.55,
          thickness: 92,
          alpha: waveA
        });
      }
    }
    ctx.restore();
  }

  function loop(now) {
    if (!running || !ctx) return;
    const { w, h } = syncCanvasSize();
    ctx.clearRect(0, 0, w, h);
    drawAmbient(w, h, now);
    drawPersistentStanceAura(activeStanceAura, w, h, now);
    activeTelegraphs = activeTelegraphs.filter((tg) => drawTelegraph(tg, w, h, now));
    activeClashes = activeClashes.filter((c) => drawClash(c, w, h, now));
    rafId = requestAnimationFrame(loop);
  }

  return {
    start() {
      if (!ctx || running) return;
      running = true;
      if (prefersReducedMotion()) {
        const { w, h } = syncCanvasSize();
        ctx.clearRect(0, 0, w, h);
        drawAmbient(w, h, 0);
        return;
      }
      rafId = requestAnimationFrame(loop);
    },

    stop() {
      running = false;
      if (rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = 0;
      activeClashes = [];
      activeTelegraphs = [];
      activeStanceAura = null;
    },

    triggerStanceTelegraph({
      side = 'right',
      stanceTag = 'fierce',
      moveName = ''
    } = {}) {
      const durationMs = 860;
      const sparks = [];
      for (let i = 0; i < 14; i += 1) {
        sparks.push({
          dx: 0.22 + Math.random() * 0.88,
          dy: (Math.random() - 0.5) * 0.95,
          r: 1.5 + Math.random() * 2.1
        });
      }
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      activeStanceAura = { side, stanceTag };
      activeTelegraphs.push({
        side,
        stanceTag,
        moveName,
        startedAt: now,
        durationMs,
        sparks
      });
      if (ctx && !running) {
        const { w, h } = syncCanvasSize();
        drawPersistentStanceAura(activeStanceAura, w, h, now + 180);
        drawTelegraph(activeTelegraphs[activeTelegraphs.length - 1], w, h, now + 180);
      }
      return { triggered: true, durationMs };
    },

    triggerClash({
      attackerSide = 'left',
      stanceTag = 'fierce',
      vfxProfile = 'spear_pierce',
      artSrc = '',
      isSignature = false,
      moveName = '直刺',
      countered = false,
      heavyImpact = false,
      impactText = ''
    } = {}) {
      const durationMs = isSignature ? 1120 : (heavyImpact ? 680 : 560);
      const sparks = [];
      const sparkCount = isSignature ? 36 : (heavyImpact || countered ? 26 : 16);
      for (let i = 0; i < sparkCount; i += 1) {
        const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.35;
        const speed = 0.42 + Math.random() * (isSignature ? 1.15 : 0.92);
        sparks.push({
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          r: 1.6 + Math.random() * (isSignature ? 3.2 : 2.6),
          isInk: i % 2 === 0
        });
      }

      if (artSrc) getCachedSkillArt(artSrc);
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      activeStanceAura = null;
      activeClashes.push({
        attackerSide,
        stanceTag,
        vfxProfile,
        artSrc,
        isSignature: Boolean(isSignature),
        moveName,
        countered,
        heavyImpact: Boolean(heavyImpact || isSignature),
        impactText: impactText || (countered ? '破势拆招！' : ''),
        burstRot: (Math.random() - 0.5) * 0.5,
        startedAt: now,
        durationMs,
        sparks
      });

      if (ctx && !running) {
        const { w, h } = syncCanvasSize();
        drawClash(activeClashes[activeClashes.length - 1], w, h, now + 180);
      }
      return { triggered: true, durationMs };
    }
  };
}
