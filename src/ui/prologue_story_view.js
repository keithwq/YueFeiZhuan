/**
 * SPEC-111 / SPEC-114 / SPEC-119 / SPEC-131:
 * 相州汤阴 RPG 新手村舞台、呼吸感节拍变速对话、姿态器物特写与四步亲手落针刺字仪式
 */
import { TREASURE_BY_ID } from '../data/song_treasures_and_affinity.js';
import { formatSongCurrency } from '../engine/character_career_and_ledger.js';
import {
  TANGYIN_MARKET_GOODS,
  TANGYIN_SELF_UPGRADES,
  TANGYIN_VILLAGE_LEVELS,
  TANGYIN_VILLAGE_PROJECTS,
  evaluateTangyinDepartureReadiness,
  getTangyinElapsedDays,
  getTangyinVillageSpots,
  resolveDawnFarewellBeatText,
  resolveTangyinSandboxInterior
} from '../engine/prologue_and_progression.js';
import {
  INTRO_REEL_BEATS,
  PACE_PROFILES,
  PROLOGUE_TIMELINES,
  TATTOO_RITUAL_STEPS,
  createTimelineCursor,
  getCurrentBeat,
  isAutoAdvanceableBeat
} from '../engine/cutscene_timeline.js';
import {
  attachSilkFallbackHandlers,
  escapeHtml,
  renderPortraitHtml,
  resolveEventScrollAsset,
  resolvePrologueSceneBackdrop,
  resolveStagePortraitAsset
} from './asset_resolver.js';
import { renderSongFudaDuelStage } from './song_fuda_duel_view.js';
import { renderSongChoiceRibbonGroupHtml, renderSongModalShellHtml } from './song_ui_kit.js';
import {
  TANGYIN_LOCAL_EDGES,
  TANGYIN_LOCAL_NODES,
  TANGYIN_MAP_DIMENSIONS,
  findTangyinLocalPath,
  resolveTangyinLocalNodeId
} from '../data/tangyin_local_map.js';
import { LocalScrollMapCanvas } from './local_scroll_map_canvas.js';

let activePrologueLocalMap = null;

export function destroyPrologueLocalMap() {
  if (activePrologueLocalMap) {
    activePrologueLocalMap.destroy();
    activePrologueLocalMap = null;
  }
}

export function resizePrologueLocalMap() {
  if (activePrologueLocalMap && activePrologueLocalMap.lastViewModel) {
    activePrologueLocalMap.frameLocalFocus(activePrologueLocalMap.currentNodeId);
  }
}

const PROLOGUE_BACKDROPS = Object.freeze({
  cottage_dawn: { src: './assets/prologue/bg_yue_cottage_dawn.jpg', mode: 'night_candle', grade: 'grade-cottage-dawn' },
  cottage_deliver_salt: { src: './assets/prologue/bg_yue_cottage_dawn.jpg', mode: 'night_candle', grade: 'grade-cottage-dawn' },
  cottage_visit: { src: './assets/prologue/bg_yue_cottage_dawn.jpg', mode: 'night_candle', grade: 'grade-cottage-dawn' },
  tangyin_hub: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  tangyin_village: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  village_day1_chat: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  village_refugees: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  village_gate_revisit: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  zhoutong_intro: { src: './assets/prologue/bg_zhoutong_yard_snow.jpg', mode: 'snow_frost', grade: 'grade-frost-arena' },
  zhoutong_sparring: { src: './assets/prologue/bg_zhoutong_yard_snow.jpg', mode: 'snow_frost', grade: 'grade-frost-arena' },
  zhoutong_outro: { src: './assets/prologue/bg_zhoutong_yard_snow.jpg', mode: 'snow_frost', grade: 'grade-frost-arena' },
  zhoutong_spear_entrust: { src: './assets/prologue/bg_zhoutong_inner_hall.jpg', mode: 'snow_frost', grade: 'grade-frost-arena' },
  zhoutong_revisit: { src: './assets/prologue/bg_zhoutong_yard_snow.jpg', mode: 'snow_frost', grade: 'grade-frost-arena' },
  market_early: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  tangyin_market: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'day_warm', grade: 'grade-market-noon' },
  market_reason_inspect: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'day_warm', grade: 'grade-market-noon' },
  market_duel_aftermath_win: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'day_warm', grade: 'grade-market-noon' },
  market_duel_aftermath_loss: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'day_warm', grade: 'grade-market-noon' },
  market_revisit: { src: './assets/prologue/bg_tangyin_rice_shop_winter.jpg', mode: 'day_warm', grade: 'grade-market-noon' },
  city_gate_early: { src: './assets/scenes/scene_ezhou_camp.webp', mode: 'snow_frost', grade: 'grade-frost-morning' },
  edict_dusk: { src: './assets/scenes/scene_ezhou_camp.webp', mode: 'dusk_embers', grade: 'grade-dusk-wall' },
  city_gate_after_edict: { src: './assets/scenes/scene_ezhou_camp.webp', mode: 'dusk_embers', grade: 'grade-dusk-wall' },
  tattoo_night: { src: './assets/prologue/bg_yue_cottage_dawn.jpg', mode: 'night_candle', grade: 'grade-tattoo-night' },
  tangyin_smithy: { src: './assets/prologue/bg_tangyin_smithy.jpg', mode: 'dusk_embers', grade: 'grade-cottage-dawn' },
  tangyin_clinic: { src: './assets/prologue/bg_tangyin_clinic.jpg', mode: 'night_candle', grade: 'grade-cottage-dawn' },
  tangyin_coal_escort: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  tangyin_herb_gather: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' },
  cottage_mother_salt_reply: { src: './assets/prologue/bg_yue_cottage_dawn.jpg', mode: 'night_candle', grade: 'grade-cottage-dawn' },
  tangyin_dawn_farewell: { src: './assets/prologue/bg_tangyin_frost_lane.jpg', mode: 'snow_frost', grade: 'grade-frost-morning' }
});

const LOCATION_PLATES = Object.freeze({
  cottage_dawn: { seal: '靖康', sub: '靖康元年冬 · 永和乡', title: '岳家茅舍' },
  cottage_deliver_salt: { seal: '归家', sub: '相州汤阴 · 暮色炊烟', title: '岳家茅舍' },
  cottage_visit: { seal: '家常', sub: '相州汤阴 · 永和乡', title: '岳家茅舍' },
  tangyin_hub: { seal: '汤阴', sub: '靖康元年冬 · 晨曦霜降', title: '相州汤阴' },
  tangyin_village: { seal: '霜晨', sub: '相州汤阴 · 村口枯树', title: '霜晨村巷' },
  village_day1_chat: { seal: '故交', sub: '相州汤阴 · 村口枯树', title: '霜晨叙旧' },
  village_refugees: { seal: '风声', sub: '相州汤阴 · 村口枯树', title: '河北流民南逃' },
  village_gate_revisit: { seal: '村口', sub: '相州汤阴 · 永和乡口', title: '村口枯树' },
  zhoutong_intro: { seal: '草堂', sub: '相州汤阴 · 寒梅雪院', title: '周同草堂' },
  zhoutong_sparring: { seal: '草堂', sub: '相州汤阴 · 寒梅雪院', title: '周同草堂' },
  zhoutong_outro: { seal: '草堂', sub: '相州汤阴 · 寒梅雪院', title: '周同草堂' },
  zhoutong_spear_entrust: { seal: '授枪', sub: '相州汤阴 · 寒梅雪院', title: '恩师托付' },
  zhoutong_revisit: { seal: '草堂', sub: '相州汤阴 · 寒梅雪院', title: '周同草堂' },
  market_early: { seal: '早市', sub: '相州汤阴 · 晨雾未散', title: '汤阴集市' },
  tangyin_market: { seal: '午市', sub: '相州汤阴 · 粮行茶棚外', title: '汤阴集市' },
  market_reason_inspect: { seal: '验秤', sub: '相州汤阴 · 粮行茶棚外', title: '当街验斗秤' },
  market_duel_aftermath_win: { seal: '立威', sub: '相州汤阴 · 粮行茶棚外', title: '街坊拜谢' },
  market_duel_aftermath_loss: { seal: '护邻', sub: '相州汤阴 · 粮行茶棚外', title: '牛皋解围' },
  market_revisit: { seal: '午市', sub: '相州汤阴 · 粮行茶棚外', title: '汤阴集市' },
  city_gate_early: { seal: '城门', sub: '相州汤阴 · 残雪官道', title: '相州土城门' },
  edict_dusk: { seal: '暮色', sub: '靖康元年冬 · 残阳烽烟', title: '相州土城门' },
  city_gate_after_edict: { seal: '暮色', sub: '相州汤阴 · 募敢战士榜', title: '相州土城门' },
  tattoo_night: { seal: '子夜', sub: '岳家茅舍 · 豆灯孤影', title: '慈母刺字' },
  tangyin_coal_escort: { seal: '押炭', sub: '相州汤阴 · 太行雪道', title: '太行押运硬焦炭' },
  tangyin_smithy: { seal: '炉坊', sub: '相州汤阴 · 鲁氏打铁作', title: '硬焦炭入炉' },
  tangyin_herb_gather: { seal: '采药', sub: '相州汤阴 · 寒坡雪岭', title: '雪坡采掘柴胡寒草' },
  tangyin_clinic: { seal: '药堂', sub: '相州汤阴 · 孙氏杏林铺', title: '寒草入药堂' },
  cottage_mother_salt_reply: { seal: '归家', sub: '相州汤阴 · 岳家茅舍', title: '盐姜入灶' },
  tangyin_dawn_farewell: { seal: '辞乡', sub: '靖康元年冬 · 次日晨雪', title: '汤阴村口石桥' }
});

const YOUTH_YUE_FEI_PORTRAIT_SRC = './assets/prologue/portrait_yue_fei_youth_cutout.png';
const YOUTH_NIU_GAO_PORTRAIT_SRC = './assets/prologue/portrait_niu_gao_youth_cutout.png';
const MOTHER_YAO_PORTRAIT_SRC = './assets/prologue/portrait_mother_yao_cutout.png';
const BAILIFF_PORTRAIT_SRC = './assets/portraits/cutouts/arch_inquisitor_spymaster_cutout.png';
const REFUGEE_PORTRAIT_SRC = './assets/portraits/cutouts/arch_master_artisan_cutout.png';

const PROLOGUE_PORTRAIT_VARIANTS = Object.freeze({
  yue_fei: {
    unarmed: './assets/prologue/portrait_yue_fei_youth_unarmed_cutout.png',
    spear: YOUTH_YUE_FEI_PORTRAIT_SRC,
    fierce: './assets/prologue/portrait_yue_fei_youth_fierce_cutout.png'
  },
  mother_yao: {
    calm: MOTHER_YAO_PORTRAIT_SRC,
    solemn: './assets/prologue/portrait_mother_yao_solemn_cutout.png'
  },
  niu_gao: {
    cheerful: YOUTH_NIU_GAO_PORTRAIT_SRC,
    angry: './assets/prologue/portrait_niu_gao_youth_angry_cutout.png'
  },
  wang_gui: {
    default: './assets/prologue/portrait_wang_gui_youth.png'
  },
  bailiff: {
    default: BAILIFF_PORTRAIT_SRC
  },
  refugee: {
    default: REFUGEE_PORTRAIT_SRC
  }
});

const PROLOGUE_PROP_CUTINS = Object.freeze({
  white_wax_spear: {
    src: './assets/prologue/prop_white_wax_spear.jpg',
    seal: '器',
    title: '白蜡木枪',
    caption: '夜夜摩挲生泽的练武木杆'
  },
  copper_coin_pouch: {
    src: './assets/prologue/prop_copper_coin_pouch.jpg',
    seal: '囊',
    title: '三百文粗布钱袋',
    caption: '麻绳穿好的北宋青铜方孔钱'
  }
});

function resolvePrologueActorImg(roleKey, stateKey) {
  const map = PROLOGUE_PORTRAIT_VARIANTS[roleKey];
  if (!map) return null;
  return map[stateKey] || Object.values(map)[0];
}

function renderPropCutInHtml(propKey, positionClass = '', isSandbox = false, { interactiveReceive = false, amountWen = 120, sceneKey = '' } = {}) {
  const baseProp = PROLOGUE_PROP_CUTINS[propKey];
  if (!baseProp) return '';
  let prop = baseProp;
  if (propKey === 'copper_coin_pouch' && isSandbox) {
    prop = { ...baseProp, title: '一百二十文粗布钱袋', caption: '寒门慈母积攒的百二十文北宋铜钱' };
  } else if (propKey === 'white_wax_spear') {
    prop = sceneKey === 'cottage_dawn'
      ? { ...baseProp, title: '自削练功木杆', caption: '冬夜摩挲起毛的旧练武木杆' }
      : { ...baseProp, title: '恩师白蜡木枪', caption: '周同伴身半生的铁箍白蜡木枪' };
  }
  return `
    <figure class="prop-cutin-frame ${escapeHtml(positionClass)} ${interactiveReceive ? 'is-interactive-prop' : ''}" ${interactiveReceive ? 'id="interactive-coin-pouch" role="button" tabindex="0" aria-label="双手接过慈母铜钱袋"' : ''}>
      <div class="prop-cutin-img-wrap">
        <img class="prop-cutin-img" src="${escapeHtml(prop.src)}" alt="${escapeHtml(prop.title)}" />
      </div>
      <figcaption class="prop-cutin-caption">
        <span class="prop-cutin-title">${escapeHtml(prop.title)}</span>
      </figcaption>
      ${interactiveReceive ? `
        <button type="button" class="song-btn song-btn-gold coin-receive-btn" id="btn-receive-mother-coins" data-p-act="receive-coins">
          双手接过钱袋（${amountWen}文）
        </button>
      ` : ''}
    </figure>
  `;
}

function renderCoinReceivePurseDockHtml({ received = false, amountWen = 120, justSettled = false } = {}) {
  return `
    <div class="coin-receive-purse-dock ${received ? 'is-settled' : 'is-awaiting'} ${justSettled ? 'is-just-settled' : ''}" id="coin-receive-purse-dock" aria-live="polite">
      <span class="coin-purse-pip" aria-hidden="true"></span>
      <span class="coin-purse-label">私囊</span>
      <strong class="coin-purse-val" id="coin-purse-val">${received ? `${amountWen}文` : '0文'}</strong>
      <span class="coin-purse-confirm" id="coin-purse-confirm">${received ? '已入囊' : ''}</span>
    </div>
  `;
}

function renderTangyinGateBounceHtml(gateBounce, manifestIndex) {
  if (!gateBounce) return '';
  const speakerChar = gateBounce.speakerChar || { id: 'tangyin_guard', name: gateBounce.speakerName || '乡邻' };
  const portraitHtml = renderActorPortraitHtml(speakerChar, manifestIndex, gateBounce.customImg || null);
  return `
    <div class="gate-bounce-overlay tangyin-gate-bounce-overlay" role="dialog" aria-label="${escapeHtml(gateBounce.title || '门前挡驾')}">
      <div class="gate-bounce-stage">
        <div class="gate-bounce-actor">
          ${portraitHtml}
        </div>
        <div class="gate-bounce-card">
          <div class="gate-bounce-head">
            <span class="gate-bounce-seal">${escapeHtml(gateBounce.sealChar || '止')}</span>
            <div class="gate-bounce-titles">
              <strong>${escapeHtml(gateBounce.title || '门前挡驾')}</strong>
              <span>${escapeHtml(gateBounce.speakerName || '乡邻')} · ${escapeHtml(gateBounce.badgeText || '暂缓入内')}</span>
            </div>
          </div>
          <p class="gate-bounce-quote">${escapeHtml(gateBounce.quote || gateBounce.reason || '请先办妥眼下要紧事再往此间。')}</p>
          <div class="gate-bounce-actions">
            ${gateBounce.targetSpotId ? `
              <button type="button" class="song-btn song-btn-gold song-btn-sm" data-tangyin-bounce-goto="${escapeHtml(gateBounce.targetSpotId)}">
                ${escapeHtml(gateBounce.targetActionLabel || '前往正途')}
              </button>
            ` : ''}
            <button type="button" class="song-btn song-btn-cinnabar song-btn-sm" data-tangyin-bounce-dismiss="1">退回村巷</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function playCoinArcFlightAnimation(stageEl, pouchEl, dockEl, valEl, confirmEl, targetWen, onComplete) {
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const canAnimate = !reducedMotion && typeof requestAnimationFrame === 'function' && stageEl && pouchEl && dockEl;

  if (!canAnimate) {
    if (valEl) valEl.textContent = `${targetWen}文`;
    if (confirmEl) confirmEl.textContent = '已收入私囊';
    dockEl?.classList.remove('is-awaiting', 'is-receiving');
    dockEl?.classList.add('is-settled', 'is-just-settled');
    setTimeout(() => onComplete?.(), 260);
    return;
  }

  const stageRect = stageEl.getBoundingClientRect();
  const pouchRect = pouchEl.getBoundingClientRect();
  const dockRect = dockEl.getBoundingClientRect();
  const sx = pouchRect.left - stageRect.left + pouchRect.width * 0.5;
  const sy = pouchRect.top - stageRect.top + pouchRect.height * 0.42;
  const tx = dockRect.left - stageRect.left + dockRect.width * 0.5;
  const ty = dockRect.top - stageRect.top + dockRect.height * 0.5;

  dockEl.classList.remove('is-awaiting');
  dockEl.classList.add('is-receiving');

  const coinCount = 7;
  const coins = [];
  for (let i = 0; i < coinCount; i += 1) {
    const coin = document.createElement('span');
    coin.className = 'flying-song-coin';
    coin.innerHTML = '<span class="coin-square-hole"></span>';
    stageEl.appendChild(coin);
    const delay = i * 62;
    const duration = 560 + (i % 3) * 34;
    const arcLift = 76 + (i % 4) * 26;
    const spreadX = (i - 3) * 14;
    coins.push({ el: coin, delay, duration, arcLift, spreadX, landed: false });
  }

  const startTs = performance.now();
  const totalAnimMs = 960;
  let settledTriggered = false;

  const tick = (now) => {
    const elapsed = now - startTs;
    let activeCount = 0;
    let landedCount = 0;

    for (const c of coins) {
      const local = elapsed - c.delay;
      if (local < 0) {
        c.el.style.opacity = '0';
        activeCount += 1;
        continue;
      }
      const rawT = Math.min(1, local / c.duration);
      const t = 1 - Math.pow(1 - rawT, 2.2);
      const cx = (sx + tx) * 0.5 + c.spreadX;
      const cy = Math.min(sy, ty) - c.arcLift;
      const omt = 1 - t;
      const x = omt * omt * (sx + c.spreadX * 0.35) + 2 * omt * t * cx + t * t * tx;
      const y = omt * omt * sy + 2 * omt * t * cy + t * t * ty;
      const scale = 1.08 - 0.36 * t;
      const rot = rawT * 420;
      c.el.style.transform = `translate3d(${(x - 12).toFixed(1)}px, ${(y - 12).toFixed(1)}px, 0) scale(${scale.toFixed(2)}) rotate(${rot.toFixed(0)}deg)`;
      c.el.style.opacity = rawT < 0.86 ? '1' : String(Math.max(0, (1 - rawT) / 0.14));

      if (rawT >= 1) {
        landedCount += 1;
        if (!c.landed) {
          c.landed = true;
          c.el.remove();
          dockEl.classList.remove('coin-dock-bump');
          void dockEl.offsetWidth;
          dockEl.classList.add('coin-dock-bump');
        }
      } else {
        activeCount += 1;
      }
    }

    // 随铜钱陆续落袋，顺滑滚动私囊计数
    if (valEl) {
      const rollProgress = Math.max(0, Math.min(1, (elapsed - 180) / 680));
      const eased = 1 - Math.pow(1 - rollProgress, 3);
      const shownWen = Math.round(targetWen * eased);
      valEl.textContent = `${shownWen}文`;
    }

    if (activeCount > 0 && elapsed < totalAnimMs + 180) {
      requestAnimationFrame(tick);
      return;
    }

    if (!settledTriggered) {
      settledTriggered = true;
      for (const c of coins) c.el.remove();
      if (valEl) valEl.textContent = `${targetWen}文`;
      if (confirmEl) confirmEl.textContent = '已收入私囊';
      dockEl.classList.remove('is-receiving', 'coin-dock-bump');
      dockEl.classList.add('is-settled', 'is-just-settled');
      setTimeout(() => onComplete?.(), 650);
    }
  };

  requestAnimationFrame(tick);
}

let activeSealPopoverOutsideHandler = null;
let activeOutcomeFadeTimer = null;
let activeOutcomeClearTimer = null;

function clearSealPopoverOutsideListener() {
  if (activeSealPopoverOutsideHandler && typeof document !== 'undefined') {
    document.removeEventListener('click', activeSealPopoverOutsideHandler);
  }
  activeSealPopoverOutsideHandler = null;
}

export function clearOutcomeRibbonTimer() {
  if (activeOutcomeFadeTimer) {
    clearTimeout(activeOutcomeFadeTimer);
    activeOutcomeFadeTimer = null;
  }
  if (activeOutcomeClearTimer) {
    clearTimeout(activeOutcomeClearTimer);
    activeOutcomeClearTimer = null;
  }
}

function scheduleOutcomeRibbonAutoDismiss(container, prologueState, holdMs = 3400) {
  clearOutcomeRibbonTimer();
  const ribbonEl = container?.querySelector?.('.stage-outcome-ribbon');
  if (!ribbonEl || typeof setTimeout !== 'function') return;
  const safeHoldMs = Math.max(1200, Math.min(3800, Number(holdMs) || 3400));
  activeOutcomeFadeTimer = setTimeout(() => {
    activeOutcomeFadeTimer = null;
    ribbonEl.classList.add('is-fading-out');
    activeOutcomeClearTimer = setTimeout(() => {
      activeOutcomeClearTimer = null;
      if (ribbonEl.parentNode) ribbonEl.remove();
      if (prologueState && Array.isArray(prologueState.activeOutcomes)) {
        prologueState.activeOutcomes = [];
      }
    }, 600);
  }, safeHoldMs);
}

function renderTangyinFiveSealsHtml(readiness, variant = 'interior') {
  if (!readiness || !Array.isArray(readiness.sealItems) || readiness.sealItems.length === 0) return '';
  const isHub = variant === 'hub';
  const litCount = readiness.litCount || 0;
  const totalCount = readiness.sealItems.length;
  return `
    <div class="tangyin-seal-bar ${isHub ? 'is-hub-bar' : 'is-interior-bar'}" ${isHub ? 'data-hub-readiness-bar="1"' : 'data-interior-readiness-bar="1"'} aria-label="从军五大根基契印">
      ${isHub ? `<span class="tangyin-seal-bar-caption">立志契印 ${litCount}/${totalCount}</span>` : ''}
      <div class="tangyin-seal-row" role="group" aria-label="立志契印明细">
        ${readiness.sealItems.map((s) => `
          <button
            type="button"
            class="tangyin-seal-node ${s.ok ? 'is-lit' : 'is-unlit'}"
            data-readiness-seal="${escapeHtml(s.id)}"
            aria-expanded="false"
            aria-label="${escapeHtml(`${s.shortTitle} ${s.progressText}：${s.detail}`)}"
          >
            <span class="tangyin-seal-stamp">${escapeHtml(s.sealChar)}</span>
            <span class="tangyin-seal-meta">
              <strong class="tangyin-seal-name">${escapeHtml(s.shortTitle)}</strong>
              <em class="tangyin-seal-val">${escapeHtml(s.progressText)}</em>
            </span>
          </button>
        `).join('')}
      </div>
      <div class="seal-popover" role="region" aria-label="立志五契印详注" aria-hidden="true">
        <div class="seal-popover-title-row">
          <span class="seal-popover-kicker">立志五契印</span>
          <span class="seal-popover-sub">已点亮 ${litCount}/${totalCount} · 悬停或点按查验</span>
        </div>
        <div class="seal-popover-list">
          ${readiness.sealItems.map((s) => `
            <div class="seal-popover-row ${s.ok ? 'is-lit' : 'is-unlit'}" data-seal-popover-row="${escapeHtml(s.id)}">
              <span class="seal-popover-stamp">${escapeHtml(s.sealChar)}</span>
              <div class="seal-popover-body">
                <div class="seal-popover-head">
                  <strong>${escapeHtml(s.shortTitle)}</strong>
                  <span class="seal-popover-status">${escapeHtml(s.ok ? `已成 · ${s.progressText}` : s.progressText)}</span>
                </div>
                <div class="seal-popover-detail">${escapeHtml(s.detail)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function bindTangyinSealPopover(container) {
  clearSealPopoverOutsideListener();
  const bar = container?.querySelector?.('.tangyin-seal-bar');
  const popover = bar?.querySelector?.('.seal-popover');
  if (!bar || !popover) return;
  const nodes = Array.from(bar.querySelectorAll('[data-readiness-seal]'));
  const rows = Array.from(popover.querySelectorAll('[data-seal-popover-row]'));
  let pinnedSealId = null;

  const syncOpenState = (open, focusId = null) => {
    popover.classList.toggle('is-open', open);
    popover.setAttribute('aria-hidden', open ? 'false' : 'true');
    nodes.forEach((btn) => {
      const id = btn.dataset.readinessSeal;
      const active = open && focusId === id;
      btn.classList.toggle('is-popover-active', active);
      btn.setAttribute('aria-expanded', open && (!focusId || active) ? 'true' : 'false');
    });
    rows.forEach((row) => {
      row.classList.toggle('is-focused', Boolean(open && focusId && row.dataset.sealPopoverRow === focusId));
    });
  };

  nodes.forEach((btn) => {
    const id = btn.dataset.readinessSeal;
    btn.addEventListener('mouseenter', () => {
      if (!pinnedSealId) syncOpenState(true, id);
      else syncOpenState(true, id);
    });
    btn.addEventListener('focus', () => {
      syncOpenState(true, id);
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pinnedSealId === id && popover.classList.contains('is-open')) {
        pinnedSealId = null;
        syncOpenState(false, null);
      } else {
        pinnedSealId = id;
        syncOpenState(true, id);
      }
    });
  });

  bar.addEventListener('mouseleave', () => {
    if (!pinnedSealId) syncOpenState(false, null);
    else syncOpenState(true, pinnedSealId);
  });

  popover.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  if (typeof document !== 'undefined') {
    activeSealPopoverOutsideHandler = (e) => {
      if (!bar.contains(e.target)) {
        pinnedSealId = null;
        syncOpenState(false, null);
      }
    };
    document.addEventListener('click', activeSealPopoverOutsideHandler);
  }
}

let activeTypewriterTimer = null;
let activeTypewriterHoldTimer = null;
let activeTypewriterFinish = null;
let introAutoTimer = null;

export function clearIntroAutoTimer() {
  if (introAutoTimer) {
    clearTimeout(introAutoTimer);
    introAutoTimer = null;
  }
}

export function clearBeatTypewriter() {
  if (activeTypewriterTimer) {
    clearInterval(activeTypewriterTimer);
    activeTypewriterTimer = null;
  }
  if (activeTypewriterHoldTimer) {
    clearTimeout(activeTypewriterHoldTimer);
    activeTypewriterHoldTimer = null;
  }
  activeTypewriterFinish = null;
}

export function finishActiveTypewriter() {
  if (typeof activeTypewriterFinish === 'function') {
    const fn = activeTypewriterFinish;
    clearBeatTypewriter();
    fn();
    return true;
  }
  return false;
}

/**
 * SPEC-114: 呼吸感动态节拍变速吐字（brisk / natural / solemn / impact + 留白呼吸停顿）
 */
export function startBeatTypewriter(textEl, fullText, onDone = null, paceProfile = 'natural') {
  clearBeatTypewriter();
  if (!textEl || !fullText) {
    onDone?.();
    return;
  }
  const profile = typeof paceProfile === 'number'
    ? { charMs: paceProfile, postDelayMs: 120 }
    : (PACE_PROFILES[paceProfile] || PACE_PROFILES.natural);

  const prefersReducedMotion = Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  if (prefersReducedMotion || typeof setInterval !== 'function') {
    textEl.textContent = fullText;
    onDone?.();
    return;
  }

  const chars = Array.from(fullText);
  let idx = 0;
  textEl.textContent = '';
  textEl.classList.add('is-typing');

  const completeNow = () => {
    textEl.textContent = fullText;
    textEl.classList.remove('is-typing');
    onDone?.();
  };

  activeTypewriterFinish = completeNow;
  activeTypewriterTimer = setInterval(() => {
    idx += 1;
    textEl.textContent = chars.slice(0, idx).join('');
    if (idx >= chars.length) {
      clearInterval(activeTypewriterTimer);
      activeTypewriterTimer = null;
      textEl.classList.remove('is-typing');
      if (profile.postDelayMs > 0) {
        activeTypewriterHoldTimer = setTimeout(() => {
          activeTypewriterHoldTimer = null;
          activeTypewriterFinish = null;
          onDone?.();
        }, profile.postDelayMs);
      } else {
        activeTypewriterFinish = null;
        onDone?.();
      }
    }
  }, profile.charMs);
}

function renderLocationPlateHtml(sceneKey) {
  const meta = LOCATION_PLATES[sceneKey];
  if (!meta) return '';
  return `
    <div class="scene-location-plate">
      <span class="location-era-seal">${escapeHtml(meta.seal)}</span>
      <div class="location-plate-text">
        <div class="location-era-sub">${escapeHtml(meta.sub)}</div>
        <div class="location-place-title">${escapeHtml(meta.title)}</div>
      </div>
    </div>
  `;
}

function renderActorPortraitHtml(charObj, manifestIndex, customImgSrc = null, context = { prologue: true }) {
  const resolved = resolveStagePortraitAsset(charObj, manifestIndex, customImgSrc, context);
  if (resolved && resolved.src) {
    const cutoutClass = resolved.cutout ? ' stage-portrait--grounded is-alpha-cutout' : '';
    const cutoutAttr = resolved.cutout ? ' data-cutout="1"' : '';
    const fb = resolved.fallbackPlaque
      ? ` data-silk-fallback="${escapeHtml(`${resolved.fallbackPlaque.title}|${resolved.fallbackPlaque.courtesy}|${resolved.fallbackPlaque.sealText}`)}"`
      : '';
    return `<img class="actor-portrait-img${cutoutClass}"${cutoutAttr}${fb} src="${escapeHtml(resolved.src)}" alt="${escapeHtml(resolved.alt || charObj?.name || '宋画立绘')}" loading="eager" />`;
  }
  return renderPortraitHtml(charObj, manifestIndex, 'actor-portrait-img');
}

function resolveActorFocusClass(side, focusSide) {
  if (focusSide === side) return 'actor-speaking stage-portrait--speaking';
  if (focusSide === 'left' || focusSide === 'right') return 'actor-dimmed stage-portrait--dimmed';
  return 'actor-ambient';
}

const preloadedIntroImgs = new Map();

export function preloadIntroReelImages(beats = INTRO_REEL_BEATS) {
  if (typeof Image === 'undefined' || !Array.isArray(beats)) return;
  for (const beat of beats) {
    const src = beat?.backdropSrc;
    if (!src || preloadedIntroImgs.has(src)) continue;
    const img = new Image();
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
    preloadedIntroImgs.set(src, img);
  }
}

export function renderIntroReel(container, manifestIndex, actions, beatIndex = 0, customBeats = null) {
  clearBeatTypewriter();
  clearIntroAutoTimer();
  const beatList = Array.isArray(customBeats) && customBeats.length > 0 ? customBeats : INTRO_REEL_BEATS;
  preloadIntroReelImages(beatList);
  const safeIdx = Math.max(0, Math.min(beatList.length - 1, Number(beatIndex) || 0));
  const beat = beatList[safeIdx];
  const backdropSrc = beat.backdropSrc || './assets/map/qianli_jiangshan_corridor_hd.jpg';
  const panClass = beat.panClass || 'intro-pan-right';

  container.innerHTML = `
    <div class="intro-reel-stage intro-film-synced" data-intro-index="${safeIdx}" data-intro-synced="1">
      <img class="intro-film-backdrop ${escapeHtml(panClass)}" src="${escapeHtml(backdropSrc)}" alt="大宋山河长卷片头" decoding="sync" />
      <div class="intro-film-letterbox"></div>
      <div class="prologue-skip-bar">
        <button class="ink-skip-link" id="btn-skip-intro">跳过片头</button>
      </div>
      <div class="intro-film-subtitle-dock">
        <span class="intro-film-seal">${escapeHtml(beat.seal)}</span>
        <p class="intro-reel-line" id="intro-type-line">${escapeHtml(beat.text)}</p>
        <div class="intro-progress-dots">
          ${beatList.map((_, i) => `<span class="intro-dot ${i === safeIdx ? 'active' : i < safeIdx ? 'done' : ''}"></span>`).join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-skip-intro')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearIntroAutoTimer();
    actions?.skipIntro?.();
  });

  // 支持轻触画卷切至下一镜，同时自动按舒缓读速推进
  container.querySelector('.intro-reel-stage')?.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    clearIntroAutoTimer();
    actions?.advanceIntro?.();
  });

  const stageEl = container.querySelector('.intro-reel-stage');
  const imgEl = container.querySelector('.intro-film-backdrop');
  const delayMs = Math.max(4000, Number(beat.durationMs) ? Number(beat.durationMs) + 400 : 4000);

  let revealed = false;
  const revealBothNow = () => {
    if (revealed) return;
    revealed = true;
    stageEl?.classList.add('is-beat-revealed');
    clearIntroAutoTimer();
    introAutoTimer = setTimeout(() => {
      introAutoTimer = null;
      actions?.advanceIntro?.();
    }, delayMs);
  };

  if (!imgEl || imgEl.complete) {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => revealBothNow());
    } else {
      revealBothNow();
    }
  } else {
    const fallbackCap = setTimeout(revealBothNow, 220);
    const onReady = () => {
      clearTimeout(fallbackCap);
      revealBothNow();
    };
    imgEl.addEventListener('load', onReady, { once: true });
    imgEl.addEventListener('error', onReady, { once: true });
  }
}

export function renderTitleScroll(container, manifestIndex, actions) {
  clearBeatTypewriter();
  const evtBanner = resolveEventScrollAsset('evt_huangtiandang', manifestIndex);
  const prefersReducedMotion = Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const bgMediaHtml = evtBanner.kind === 'webp' && evtBanner.videoSrc && !prefersReducedMotion
    ? `<video class="title-scroll-bg-media" autoplay loop muted playsinline poster="./assets/map/qianli_jiangshan_corridor_hd.jpg"><source src="${escapeHtml(evtBanner.videoSrc)}" type="video/webm" /></video>`
    : `<img class="title-scroll-bg-media title-kenburns" src="./assets/map/qianli_jiangshan_corridor_hd.jpg" alt="千里江山青绿长卷" />`;

  container.innerHTML = `
    <div class="title-scroll-stage stage-ink-fade-in">
      ${bgMediaHtml}
      <div class="title-scroll-vignette"></div>
      <div class="title-scroll-content">
        <div class="title-vertical-plaque">
          <span class="title-carved-seal">大宋</span>
          <h1 class="title-calligraphy">岳飞传：千里江山</h1>
          <p class="title-epigraph">三十功名尘与土，八千里路云和月</p>
        </div>
        <nav class="title-ink-menu" aria-label="画卷启程">
          <button class="title-ink-item primary" id="btn-title-new">
            <span class="ink-item-seal">传</span>
            <span class="ink-item-label">岳飞传 · 本传</span>
          </button>
          <button class="title-ink-item" id="btn-title-era">
            <span class="ink-item-dot"></span>
            <span class="ink-item-label">群雄自由行</span>
          </button>
          <button class="title-ink-item" id="btn-title-continue">
            <span class="ink-item-dot"></span>
            <span class="ink-item-label">续旧卷宗</span>
          </button>
        </nav>
      </div>
    </div>
  `;

  container.querySelector('#btn-title-new')?.addEventListener('click', () => actions.startStoryPrologue?.());
  container.querySelector('#btn-title-continue')?.addEventListener('click', () => actions.openSaveLoadModal?.());
  container.querySelector('#btn-title-era')?.addEventListener('click', () => actions.openEraSelectModal?.());
}

export function renderChronicleStartChoiceModalHtml() {
  const chapters = [
    {
      id: 'prologue',
      priority: true,
      seal: '乡',
      sealClass: 'is-cinnabar-seal',
      eraLabel: '序章 · 永和乡',
      title: '自汤阴寒晨启卷',
      tagline: '晨课试枪 · 乡里营造 · 慈母刺字',
      artSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
      artAlt: '靖康元年冬相州汤阴雪晨村巷'
    },
    {
      id: 'vol1_direct',
      priority: false,
      seal: '行',
      sealClass: 'is-celadon-seal',
      eraLabel: '卷一 · 靖康雪',
      title: '越序章直赴磁相道',
      tagline: '白蜡木枪 · 拔足南下 · 初入辕门',
      artSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
      artAlt: '东京汴梁留守司风雪帅堂'
    }
  ];

  const portalsHtml = `
    <div class="chronicle-portal-grid" role="group" aria-label="本传起手择章">
      ${chapters.map((ch) => `
        <button
          type="button"
          class="chronicle-portal-card ${ch.priority ? 'is-primary-portal' : 'is-direct-portal'}"
          data-chronicle-entry="${escapeHtml(ch.id)}"
        >
          <span class="chronicle-portal-art-wrap">
            <img class="chronicle-portal-art" src="${escapeHtml(ch.artSrc)}" alt="${escapeHtml(ch.artAlt)}" />
            <span class="chronicle-portal-mist" aria-hidden="true"></span>
            <span class="chronicle-portal-era">${escapeHtml(ch.eraLabel)}</span>
          </span>
          <span class="chronicle-portal-folio">
            <span class="chronicle-portal-head">
              <span class="dialogue-ribbon-seal ${ch.sealClass}" aria-hidden="true">${escapeHtml(ch.seal)}</span>
              <strong class="chronicle-portal-title">${escapeHtml(ch.title)}</strong>
            </span>
            <span class="chronicle-portal-tagline">${escapeHtml(ch.tagline)}</span>
          </span>
        </button>
      `).join('')}
    </div>
  `;

  return renderSongModalShellHtml({
    seal: '传',
    title: '岳飞传 · 本传启卷',
    subtitle: '靖康元年冬 · 择定入卷起手',
    actionsHtml: '<button type="button" class="song-btn song-btn-sm" data-close-chronicle-entry="1">合卷</button>',
    bodyHtml: `
      <div class="chronicle-entry-modal-body">
        ${portalsHtml}
      </div>
    `
  });
}

function renderOutcomeRibbonHtml(outcomes) {
  if (!Array.isArray(outcomes) || outcomes.length === 0) return '';
  return `
    <div class="stage-outcome-ribbon" aria-live="polite">
      ${outcomes.map((o) => `
        <span class="outcome-seal-chip tone-${escapeHtml(o.tone || 'gold')}">
          <span class="outcome-chip-dot"></span>
          <span>${escapeHtml(o.label)}</span>
        </span>
      `).join('')}
    </div>
  `;
}

/**
 * SPEC-111: 相州汤阴四时辰渐进漏斗实景村巷（单主焦点清晰突出，顺路活人低调暖金，已完成场所静默退隐）
 */
export function renderTangyinHubStage(container, gameState, manifestIndex, actions) {
  clearBeatTypewriter();
  destroyPrologueLocalMap();
  const p = gameState.prologue;
  const f = p.flags || {};
  const spots = getTangyinVillageSpots(p, gameState);
  const phase = gameState.world?.phase || 'dawn';
  const gradeClass = phase === 'night'
    ? 'grade-tattoo-night'
    : (phase === 'dusk' ? 'grade-dusk-wall' : (phase === 'day' ? 'grade-market-noon' : 'grade-frost-morning'));
  const atmoMode = phase === 'night'
    ? 'snow_frost'
    : (phase === 'dusk' ? 'dusk_embers' : (phase === 'day' ? 'day_warm' : 'snow_frost'));

  const dayNum = getTangyinElapsedDays(p, gameState);
  const zhDays = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  const dayLabel = p.taikouSandbox
    ? `十一月${zhDays[Math.min(30, dayNum)] || `${dayNum}日`}`
    : (dayNum >= 4 ? '十一月初四' : '十一月初一');
  const placeTitle = p.taikouSandbox ? '汤阴' : '相州汤阴';
  const phasePlateMeta = {
    dawn: { seal: '晨曦', sub: `靖康元年 ${dayLabel} · 晨曦`, title: placeTitle },
    day: { seal: '午时', sub: `靖康元年 ${dayLabel} · 午时`, title: placeTitle },
    dusk: { seal: '暮色', sub: `靖康元年 ${dayLabel} · 暮色`, title: placeTitle },
    night: { seal: '子夜', sub: `靖康元年 ${dayLabel} · 子夜`, title: placeTitle }
  }[phase] || LOCATION_PLATES.tangyin_hub;

  const sandboxReadiness = p.taikouSandbox ? evaluateTangyinDepartureReadiness(p, gameState) : null;
  const latestChronicle = p.taikouSandbox && phase === 'dawn' && dayNum >= 2 ? p.latestMorningChronicle : null;
  const selfHint = p.taikouSandbox
    ? (f.edictRead
      ? '募兵皇榜既已揭阅，快回岳家茅舍向慈母辞行刺字，踏上万里山河。'
      : phase === 'night'
        ? '子夜霜深，米行、铁匠作、药铺、草堂与私塾均已掩门歇业；可往村口老酒肆听河朔风声，或回岳家茅舍饮热姜汤安歇至次日晨曦。'
        : !f.visitedZhouTongMorning
          ? '腰间揣着娘亲攒下的铜钱——趁天色尚早，先去周同草堂向王贵师兄与恩师报到，莫误了晨桩。'
          : latestChronicle?.body
            ? `${latestChronicle.headline}：${latestChronicle.body}`
            : `汤阴七处坊铺各司其职（已历 ${dayNum} 日）：习枪、打铁、炮药、盘账、读经、把酒皆耗时半晌，一步一印攒足根基。`)
    : (f.spearEntrusted && f.edictRead
      ? '雪夜风紧，背枪看过募兵榜——茅舍豆灯未熄，该回去亲口禀明慈母了。'
      : f.spearEntrusted
        ? '周老先生已将随身白蜡木枪郑重托付于我。残阳压城，汤阴北道城门外似有驿卒贴榜。'
        : f.deliveredSalt && f.talkedRefugees
          ? '真定失守的惨讯就在村口哭喊，想起三日前周老先生说「另有话与我说」，须速再去草堂一趟。'
          : f.deliveredSalt
            ? '转眼三日过去，今晨北风格外刺骨，村口老枯树下忽然聚起许多衣衫褴褛的外乡人。'
            : f.zhouTongCleared && f.marketResolved
              ? '炊烟渐起，粗盐老姜都换足了——天色不早，先提回岳家茅舍交与娘亲罢。'
              : f.zhouTongCleared
                ? '周老先生嘱我细细温习三势，日头正高，先去汤阴集市替娘挑米换些盐姜。'
                : '腰间系着母亲给的三百文铜钱，先赴周老先生草堂练枪罢，路过村口顺道看看牛皋。');

  const villageLevel = p.villageLevel || 1;
  const levelMeta = TANGYIN_VILLAGE_LEVELS[villageLevel] || TANGYIN_VILLAGE_LEVELS[1];
  const renown = p.villageRenown || 0;
  const doneUpgrades = new Set(p.claimedSelfUpgrades || []);
  const doneProjects = new Set(p.villageUpgrades || []);
  const unlockedBag = gameState.unlockedCards;
  const isSelfUpgradeClaimed = (u) => {
    if (doneUpgrades.has(u.id)) return true;
    if (p.taikouSandbox && u.unlockedCardId) {
      return unlockedBag instanceof Set
        ? unlockedBag.has(u.unlockedCardId)
        : (Array.isArray(unlockedBag) && unlockedBag.includes(u.unlockedCardId));
    }
    return false;
  };
  const hasActionableWorkshop = Boolean(
    f.zhouTongCleared && (
      TANGYIN_SELF_UPGRADES.some((u) => !isSelfUpgradeClaimed(u) && u.unlockCheck(p) && renown >= u.costRenown) ||
      TANGYIN_VILLAGE_PROJECTS.some((pr) => !doneProjects.has(pr.id) && pr.unlockCheck(p) && renown >= pr.costRenown && (gameState.ledger?.personalPurse || 0) >= pr.costCopper)
    )
  );
  const growthScroll = p.pendingGrowthScroll || null;
  const showWorkshopDrawer = Boolean(p.workshopOpen);

  const workshopDrawerHtml = showWorkshopDrawer ? `
    <div class="tangyin-workshop-backdrop" id="tangyin-workshop-backdrop">
      <div class="tangyin-workshop-panel">
        <div class="tangyin-workshop-head">
          <div class="workshop-head-left">
            <span class="cinnabar-seal workshop-seal">营</span>
            <div>
              <strong class="workshop-title">汤阴乡里营造 · 淬艺修身</strong>
              <div class="workshop-sub">当前村貌：<strong>${escapeHtml(levelMeta.title)}（第 ${villageLevel} 阶）</strong> ｜ 乡望 <strong>${renown}</strong> ｜ ${escapeHtml(levelMeta.note)}</div>
            </div>
          </div>
          <button type="button" class="tangyin-ghost-btn" id="btn-close-tangyin-workshop">合卷回巷</button>
        </div>

        <div class="tangyin-workshop-grid">
          <section class="workshop-column">
            <h4 class="workshop-col-title">淬艺修身 · 个人与奥义升级</h4>
            ${TANGYIN_SELF_UPGRADES.map((u) => {
              const claimed = isSelfUpgradeClaimed(u);
              const unlocked = u.unlockCheck(p);
              const canAfford = unlocked && !claimed && renown >= u.costRenown;
              return `
                <div class="workshop-item ${claimed ? 'is-done' : (canAfford ? 'is-ready' : 'is-locked')}">
                  <div class="workshop-item-top">
                    <strong>${escapeHtml(u.title)}</strong>
                    <span class="workshop-cost">${claimed ? '已修成' : `乡望 ${u.costRenown}`}</span>
                  </div>
                  <div class="workshop-compare">
                    <span>${escapeHtml(u.beforeLabel)}</span>
                    <span class="spoils-arrow">➔</span>
                    <strong>${escapeHtml(u.afterLabel)}</strong>
                  </div>
                  <div class="workshop-item-foot">
                    <span class="workshop-hint">${escapeHtml(claimed ? '已融汇贯通，实战即刻生效' : (unlocked ? '点选即刻淬炼精进' : u.unlockHint))}</span>
                    ${claimed
                      ? '<span class="workshop-done-seal">已成</span>'
                      : `<button type="button" class="tangyin-upgrade-btn" data-self-upgrade="${escapeHtml(u.id)}" ${canAfford ? '' : 'disabled'}>亲手淬炼</button>`}
                  </div>
                </div>
              `;
            }).join('')}
          </section>

          <section class="workshop-column">
            <h4 class="workshop-col-title">改造汤阴 · 实体村貌蜕变（延续至相州）</h4>
            ${TANGYIN_VILLAGE_PROJECTS.map((pr) => {
              const built = doneProjects.has(pr.id);
              const unlocked = pr.unlockCheck(p);
              const copperText = pr.costCopper > 0 ? ` · 铜钱 ${Math.round(pr.costCopper * 1000)}文` : '';
              const canAfford = unlocked && !built && renown >= pr.costRenown && (gameState.ledger?.personalPurse || 0) >= pr.costCopper;
              return `
                <div class="workshop-item ${built ? 'is-done' : (canAfford ? 'is-ready' : 'is-locked')}">
                  <div class="workshop-item-top">
                    <strong>${escapeHtml(pr.title)}</strong>
                    <span class="workshop-cost">${built ? '已落成' : `乡望 ${pr.costRenown}${copperText}`}</span>
                  </div>
                  <div class="workshop-compare">
                    <span>${escapeHtml(pr.beforeState)}</span>
                    <span class="spoils-arrow">➔</span>
                    <strong>${escapeHtml(pr.afterState)}</strong>
                  </div>
                  <div class="workshop-item-foot">
                    <span class="workshop-hint">${escapeHtml(built ? pr.rewardSummary : (unlocked ? pr.rewardSummary : pr.unlockHint))}</span>
                    ${built
                      ? '<span class="workshop-done-seal">已改</span>'
                      : `<button type="button" class="tangyin-build-btn" data-village-project="${escapeHtml(pr.id)}" ${canAfford ? '' : 'disabled'}>动工改造</button>`}
                  </div>
                </div>
              `;
            }).join('')}
          </section>
        </div>
      </div>
    </div>
  ` : '';

  const growthBannerHtml = growthScroll && !showWorkshopDrawer
    ? renderCenteredTangyinHarvestHtml(growthScroll, Boolean(f.zhouTongCleared && !p.taikouSandbox))
    : '';

  const wasAlreadyHub = Boolean(container.querySelector('[data-tangyin-hub="1"]'));
  const hubStageAnimClass = (wasAlreadyHub || showWorkshopDrawer) ? '' : 'stage-ink-fade-in';
  const currentLocalNodeId = resolveTangyinLocalNodeId(p.currentLocation || 'cottage');

  container.innerHTML = `
    <div class="theatrical-stage tangyin-local-map-stage ${hubStageAnimClass} ${gradeClass} village-lv-${villageLevel}" data-atmosphere="${atmoMode}" data-tangyin-hub="1" data-tangyin-local-map="1" data-hub-phase="${escapeHtml(phase)}" data-village-level="${villageLevel}">
      <canvas class="tangyin-local-map-canvas" id="tangyin-local-map-canvas" aria-label="相州汤阴永和乡局部小舆图"></canvas>
      <div class="tangyin-local-map-controls" aria-label="汤阴小舆图镜头控制">
        <button type="button" class="world-lens-btn" id="btn-tangyin-zoom-in" title="放大汤阴舆图">放大</button>
        <span class="world-lens-sep" aria-hidden="true"></span>
        <button type="button" class="world-lens-btn" id="btn-tangyin-zoom-out" title="缩小汤阴舆图">缩小</button>
        <span class="world-lens-sep" aria-hidden="true"></span>
        <button type="button" class="world-lens-btn" id="btn-tangyin-center" title="居中全览汤阴">全览</button>
      </div>
      <div class="prologue-skip-bar">
        ${f.zhouTongCleared ? `
          <button type="button" class="tangyin-workshop-btn ${hasActionableWorkshop ? 'has-ready' : ''}" id="btn-open-tangyin-workshop">
            <span>乡里营造 · 淬艺</span>
            <em class="workshop-renown-pill">乡望 ${renown}</em>
          </button>
        ` : ''}
        <button class="ink-skip-link" id="btn-skip-prologue">略过序章</button>
      </div>
      ${renderOutcomeRibbonHtml(p.activeOutcomes)}
      <div class="scene-location-plate is-tangyin-hub-plate" data-village-status-plate="1">
        <span class="location-era-seal">${escapeHtml(villageLevel >= 3 ? '盛' : (villageLevel >= 2 ? '安' : '貌'))}</span>
        <div class="location-plate-text">
          <div class="location-era-sub">${escapeHtml(doneProjects.size > 0 ? `永和乡 · 已兴 ${doneProjects.size}/3 营造` : '永和乡 · 寒冬村貌')}</div>
          <div class="location-place-title">村貌 · ${escapeHtml(levelMeta.title)}</div>
        </div>
      </div>
      ${sandboxReadiness ? renderTangyinFiveSealsHtml(sandboxReadiness, 'hub') : ''}

      <nav class="tangyin-map-a11y-list sr-only" aria-label="相州汤阴实景地标快捷导航">
        ${spots.map((sp) => {
          const role = sp.role || (sp.highlight ? 'primary' : 'quiet');
          return `
            <button
              type="button"
              data-tangyin-spot="${escapeHtml(sp.id)}"
              data-spot-role="${escapeHtml(role)}"
              data-spot-closed="${sp.isClosedNow ? '1' : '0'}"
              data-spot-upgraded="${sp.upgraded ? '1' : '0'}"
              title="${escapeHtml(sp.note)}"
            >${escapeHtml(sp.name)}</button>
          `;
        }).join('')}
      </nav>

      ${growthBannerHtml}
      ${workshopDrawerHtml}
      ${renderTangyinGateBounceHtml(p.tangyinGateBounce, manifestIndex)}

      <div class="theatrical-subtitle-bar dialogue-scroll-panel tangyin-hub-whisper">
        <div class="dialogue-scroll-box from-left">
          <p class="subtitle-text spoken-dialogue-text" id="tangyin-hub-whisper-text">${escapeHtml(selfHint)}</p>
        </div>
      </div>
    </div>
  `;

  attachSilkFallbackHandlers(container);
  bindTangyinSealPopover(container);
  scheduleOutcomeRibbonAutoDismiss(container, p, 3400);
  const whisperEl = container.querySelector('#tangyin-hub-whisper-text');
  const mapCanvasEl = container.querySelector('#tangyin-local-map-canvas');

  // 将 7 地标沙盒或 5 地标经典轨映射到共享 LocalScrollMapCanvas 节点态
  const localToSpotId = {};
  const nodeStates = {};
  const visibleNodeIds = [];
  for (const sp of spots) {
    const localId = resolveTangyinLocalNodeId(sp.id);
    localToSpotId[localId] = sp.id;
    visibleNodeIds.push(localId);
    nodeStates[localId] = {
      displayName: sp.name,
      seal: sp.seal,
      role: sp.role || (sp.highlight ? 'primary' : 'quiet'),
      badge: sp.badge || '',
      note: sp.note || '',
      isOpenNow: !sp.isClosedNow,
      upgraded: Boolean(sp.upgraded)
    };
  }

  if (mapCanvasEl) {
    activePrologueLocalMap = new LocalScrollMapCanvas(mapCanvasEl, {
      mapDimensions: TANGYIN_MAP_DIMENSIONS,
      mapImageSrc: './assets/map/tangyin_town_map_hd.jpg',
      nodes: TANGYIN_LOCAL_NODES,
      edges: TANGYIN_LOCAL_EDGES,
      findPathFn: findTangyinLocalPath,
      onHoverNode: (hoveredLocalId) => {
        if (!whisperEl) return;
        if (!hoveredLocalId || !nodeStates[hoveredLocalId]) {
          whisperEl.textContent = selfHint;
          return;
        }
        const st = nodeStates[hoveredLocalId];
        const statusTail = st.isOpenNow === false
          ? '（子夜歇业打烊）'
          : (st.badge ? ` · ${st.badge}` : '');
        whisperEl.textContent = `${st.displayName}${statusTail} — ${st.note || '轻点沿村道步入'}`;
      },
      onActivateNode: (arrivedLocalId) => {
        const spotId = localToSpotId[arrivedLocalId] || arrivedLocalId;
        p.currentLocation = spotId;
        actions.enterTangyinSpot?.(spotId);
      },
      onDismiss: () => {
        if (whisperEl) whisperEl.textContent = selfHint;
      }
    });
    activePrologueLocalMap.currentNodeId = currentLocalNodeId;
    activePrologueLocalMap.lastViewModel = {
      phase,
      currentNodeId: currentLocalNodeId,
      visibleNodeIds,
      nodeStates,
      villageLevel,
      villageUpgrades: [...doneProjects]
    };
    activePrologueLocalMap.frameLocalFocus(currentLocalNodeId);
    activePrologueLocalMap.render(activePrologueLocalMap.lastViewModel);

    container.querySelector('#btn-tangyin-zoom-in')?.addEventListener('click', (e) => {
      e.stopPropagation();
      activePrologueLocalMap?.adjustZoom(0.16);
    });
    container.querySelector('#btn-tangyin-zoom-out')?.addEventListener('click', (e) => {
      e.stopPropagation();
      activePrologueLocalMap?.adjustZoom(-0.16);
    });
    container.querySelector('#btn-tangyin-center')?.addEventListener('click', (e) => {
      e.stopPropagation();
      activePrologueLocalMap?.frameLocalFocus();
    });
  }

  container.querySelector('#btn-skip-prologue')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.skipPrologue();
  });
  container.querySelector('#btn-open-tangyin-workshop')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.toggleTangyinWorkshop?.(true);
  });
  container.querySelector('#btn-close-tangyin-workshop')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.toggleTangyinWorkshop?.(false);
  });
  container.querySelector('#btn-growth-open-workshop')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.dismissGrowthScroll?.();
    actions.toggleTangyinWorkshop?.(true);
  });
  container.querySelector('#btn-growth-dismiss')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.dismissGrowthScroll?.();
  });
  container.querySelectorAll('[data-self-upgrade]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.applyPrologueUpgrade?.(btn.dataset.selfUpgrade);
    });
  });
  container.querySelectorAll('[data-village-project]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.buildVillageProject?.(btn.dataset.villageProject);
    });
  });
  container.querySelector('[data-tangyin-bounce-dismiss]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.dismissTangyinGateBounce?.();
  });
  container.querySelector('[data-tangyin-bounce-goto]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const targetId = e.currentTarget?.dataset?.tangyinBounceGoto;
    if (targetId) actions.gotoTangyinGateTarget?.(targetId);
  });
  container.querySelectorAll('[data-tangyin-spot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const spotId = btn.dataset.tangyinSpot;
      if (activePrologueLocalMap) {
        const localId = resolveTangyinLocalNodeId(spotId);
        activePrologueLocalMap.walkToAndActivate(localId, () => {
          p.currentLocation = spotId;
          actions.enterTangyinSpot?.(spotId);
        });
      } else {
        p.currentLocation = spotId;
        actions.enterTangyinSpot?.(spotId);
      }
    });
  });
}

/**
 * SPEC-114: 「慈母刺字」四步亲手落针交互式仪式舞台（尽 -> 忠 -> 报 -> 国）
 */
export function renderTattooRitualStage(container, gameState, manifestIndex, actions) {
  clearBeatTypewriter();
  destroyPrologueLocalMap();
  const p = gameState.prologue;
  const doneCount = Math.max(0, Math.min(4, Number(p.tattooRitualIndex) || 0));
  const finished = doneCount >= 4;
  const curStep = !finished ? TATTOO_RITUAL_STEPS[doneCount] : TATTOO_RITUAL_STEPS[3];
  const prefersReducedMotion = Boolean(
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const immediateReveal = prefersReducedMotion || typeof window === 'undefined' || typeof setTimeout !== 'function';
  const wasAlreadyRitual = Boolean(container.querySelector('.ceremony-immersive-stage[data-tattoo-step]'));

  container.innerHTML = `
    <div class="theatrical-stage ${wasAlreadyRitual ? '' : 'stage-ink-fade-in'} grade-tattoo-night ceremony-immersive-stage" data-atmosphere="night_candle" data-tattoo-step="${doneCount}">
      <img class="theatrical-backdrop-img" src="./assets/prologue/bg_yue_cottage_dawn.jpg" alt="子夜慈母刺字" />
      <div class="theatrical-vignette"></div>
      <canvas id="vfx-clash-canvas" class="vfx-clash-canvas"></canvas>
      ${renderLocationPlateHtml('tattoo_night')}

      <div class="tattoo-ceremony-center tattoo-ritual-interactive">
        <div class="tattoo-oil-glow ${doneCount > 0 ? 'is-pulsing' : ''}"></div>
        <div class="tattoo-calligraphy-monument" aria-label="尽忠报国刺字">
          ${TATTOO_RITUAL_STEPS.map((st, idx) => {
            const justInscribed = idx === doneCount - 1 && doneCount > 0 ? ' is-just-inscribed' : '';
            const stateCls = idx < doneCount
              ? `is-inscribed${justInscribed}`
              : (idx === doneCount && !finished ? 'is-pending' : 'is-unwritten');
            return `
              <span class="tattoo-brush-char ritual-char ${stateCls}">
                ${escapeHtml(st.char)}
              </span>
            `;
          }).join('')}
        </div>
        ${!finished ? `<p class="tattoo-ritual-whisper" id="tattoo-mother-line"></p>` : ''}
      </div>

      <div class="tattoo-ceremony-footer">
        <p class="tattoo-ceremony-caption" id="beat-type-target"></p>
        ${!finished ? `
          <button type="button" class="ink-choice-slip ceremonial tattoo-inscribe-btn" id="btn-tattoo-step" data-tattoo-inscribe="${doneCount}">
            <span class="ink-item-seal">${escapeHtml(curStep.char)}</span>
            <span class="ink-choice-text">${escapeHtml(curStep.buttonLabel)}</span>
          </button>
        ` : `
          <button type="button" class="ink-choice-slip ceremonial tattoo-depart-slip" id="btn-tattoo-depart" data-p-act="depart-tangyin" data-depart-ready="${immediateReveal ? '1' : '0'}" ${immediateReveal ? '' : 'disabled'}>
            <span class="ink-item-seal">行</span>
            <span class="ink-choice-text">拜别慈母，携枪出乡赴汴京</span>
          </button>
        `}
      </div>
    </div>
  `;

  attachSilkFallbackHandlers(container);
  const motherEl = container.querySelector('#tattoo-mother-line');
  const captionEl = container.querySelector('#beat-type-target');
  const departBtn = container.querySelector('#btn-tattoo-depart');
  if (!finished && motherEl) {
    startBeatTypewriter(motherEl, curStep.motherLine, () => {
      if (captionEl) captionEl.textContent = curStep.innerVow;
    }, 'solemn');
  } else if (captionEl) {
    const unlockDepartBtn = () => {
      if (!departBtn) return;
      departBtn.dataset.departReady = '1';
      departBtn.disabled = false;
    };
    startBeatTypewriter(captionEl, '墨针落背，四字入骨，山河重担自此一肩挑起。', () => {
      if (immediateReveal) {
        unlockDepartBtn();
      } else {
        setTimeout(unlockDepartBtn, 460);
      }
    }, 'solemn');
  }

  container.querySelector('#btn-skip-prologue')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.skipPrologue();
  });
  container.querySelector('#btn-tattoo-step')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.inscribeTattooStep?.();
  });
  departBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (departBtn.disabled || departBtn.dataset.departReady === '0') return;
    actions.departTangyin();
  });

  const vfxCanvas = container.querySelector('#vfx-clash-canvas');
  if (vfxCanvas && actions.mountStageVfx) {
    actions.mountStageVfx(vfxCanvas, 'night_candle');
  }
}

function renderCenteredTangyinHarvestHtml(growthScroll, showWorkshopBtn = false) {
  if (!growthScroll) return '';
  const cappedItems = (growthScroll.transitions || []).slice(0, 3);
  const subNote = growthScroll.subtitle
    ? `<p class="spoils-chronicle-note">${escapeHtml(growthScroll.subtitle)}</p>`
    : '';
  return `
    <div class="tangyin-harvest-center-backdrop" id="tangyin-harvest-backdrop">
      <div class="tangyin-harvest-center-modal tangyin-growth-banner duel-spoils-showcase is-centered" id="tangyin-growth-banner" role="dialog" aria-label="收获入囊">
        <div class="spoils-center-header">
          <span class="duel-aftermath-seal is-win">收获入囊</span>
          <strong class="spoils-verdict-title">${escapeHtml(growthScroll.title)}</strong>
        </div>
        ${subNote}
        <div class="spoils-focus-grid">
          ${cappedItems.map((tr) => tr.artSrc ? `
            <div class="spoils-focus-card is-loot tone-${escapeHtml(tr.tone || 'gold')}">
              <span class="spoils-loot-thumb"><img src="${escapeHtml(tr.artSrc)}" alt="${escapeHtml(tr.after)}" /></span>
              <div class="spoils-focus-text">
                <strong>${escapeHtml(tr.after)}</strong>
                <span>${escapeHtml(tr.label)}</span>
              </div>
            </div>
          ` : `
            <div class="spoils-focus-card is-stat tone-${escapeHtml(tr.tone || 'gold')}">
              <span class="spoils-focus-label">${escapeHtml(tr.label)}</span>
              <span class="spoils-chip-values">
                <em>${escapeHtml(tr.before)}</em>
                <span class="spoils-arrow">➔</span>
                <strong>${escapeHtml(tr.after)}</strong>
              </span>
            </div>
          `).join('')}
        </div>
        <div class="spoils-center-actions">
          ${showWorkshopBtn ? '<button type="button" class="tangyin-upgrade-btn" id="btn-growth-open-workshop">升级绝技 · 改造村庄</button>' : ''}
          <button type="button" class="tangyin-upgrade-btn" id="btn-growth-dismiss">收入行囊</button>
        </div>
      </div>
    </div>
  `;
}

function renderTangyinShelfModalHtml(gameState, p) {
  if ((p.currentLocation || '') !== 'market' || !p.openMarketShelf) return '';
  const purseStr = formatSongCurrency(gameState.ledger?.personalPurse || 0);
  return `
    <div class="tangyin-harvest-center-backdrop" id="tangyin-market-shelf-backdrop">
      <div class="tangyin-harvest-center-modal duel-spoils-showcase is-centered" role="dialog" aria-label="汤阴乡市货摊">
        <div class="spoils-center-header">
          <span class="duel-aftermath-seal is-win">乡市名物</span>
          <strong class="spoils-verdict-title">汤阴粮行百货 · 盘缠 ${escapeHtml(purseStr)}</strong>
        </div>
        <div class="tangyin-shelf-grid">
          ${TANGYIN_MARKET_GOODS.map((g) => {
            const def = TREASURE_BY_ID[g.itemId];
            const ok = (gameState.ledger?.personalPurse || 0) >= g.villagePriceGuan;
            return `
              <div class="tangyin-shelf-card">
                <img class="tangyin-shelf-icon" src="${escapeHtml(def?.artSrc || '')}" alt="${escapeHtml(def?.name || '')}" />
                <div class="tangyin-shelf-meta">
                  <strong>${escapeHtml(def?.name || g.itemId)} · ${escapeHtml(formatSongCurrency(g.villagePriceGuan))}</strong>
                  <span>${escapeHtml(g.pitch)}</span>
                </div>
                <button type="button" class="tangyin-upgrade-btn" data-buy-tangyin-good="${escapeHtml(g.itemId)}" ${ok ? '' : 'disabled'}>购置</button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="spoils-center-actions">
          <button type="button" class="song-btn song-btn-sm" data-sandbox-act="close-tangyin-shelf">收起货架</button>
        </div>
      </div>
    </div>
  `;
}

function renderTangyinSandboxInteriorStage(container, gameState, manifestIndex, actions) {
  const p = gameState.prologue;
  const locId = p.currentLocation || 'zhoutong_yard';
  const interior = resolveTangyinSandboxInterior(p, gameState, locId);
  const playerChar = gameState.roster.characters[gameState.playerId] || { name: '少年' };
  const leftImg = resolvePrologueActorImg('yue_fei', p.flags?.zhouTongCleared ? 'spear' : 'unarmed');
  const readiness = locId === 'city_gate' ? evaluateTangyinDepartureReadiness(p, gameState) : null;
  const readinessHtml = readiness ? renderTangyinFiveSealsHtml(readiness, 'interior') : '';
  const wasSameInterior = Boolean(container.querySelector(`[data-tangyin-interior="${locId}"]`));
  const fadeClass = wasSameInterior ? '' : 'stage-ink-fade-in';
  const gradeClass = interior.gradeClass || 'grade-cottage-dawn';
  const atmoMode = interior.atmosphereMode || 'snow_frost';
  const resolvedBackdropSrc = resolvePrologueSceneBackdrop(interior, manifestIndex);

  container.innerHTML = `
    <div class="theatrical-stage ${fadeClass} ${escapeHtml(gradeClass)}" data-atmosphere="${escapeHtml(atmoMode)}" data-tangyin-interior="${escapeHtml(locId)}">
      <img class="theatrical-backdrop-img" src="${escapeHtml(resolvedBackdropSrc)}" alt="${escapeHtml(interior.title)}" />
      <div class="theatrical-vignette"></div>
      <canvas id="vfx-clash-canvas" class="vfx-clash-canvas"></canvas>
      <div class="prologue-skip-bar">
        <button type="button" class="song-btn song-btn-sm" data-sandbox-act="leave-tangyin-bldg">迈步回村巷</button>
        <button class="ink-skip-link" id="btn-skip-prologue">略过序章</button>
      </div>
      <div class="scene-location-plate">
        <span class="location-era-seal">${escapeHtml(interior.seal)}</span>
        <div class="location-plate-text">
          <div class="location-era-sub">${escapeHtml(interior.badgeText)}</div>
          <div class="location-place-title">${escapeHtml(interior.title)}</div>
        </div>
      </div>
      <div class="theatrical-actors-layer">
        <div class="theatrical-actor actor-left actor-dimmed stage-portrait--dimmed">${renderActorPortraitHtml(playerChar, manifestIndex, leftImg, { prologue: true })}</div>
        <div class="theatrical-actor actor-right actor-speaking stage-portrait--speaking">${renderActorPortraitHtml(interior.hostActor, manifestIndex, interior.customHostImg || null, { prologue: true })}</div>
      </div>
      <div class="mid-stage-decision-overlay tangyin-interior-choices">
        ${readinessHtml}
        ${renderSongChoiceRibbonGroupHtml(interior.allowedActions, {
          ariaLabel: '起心动念',
          variant: 'interior',
          buttonAttrsFn: (ch) => ch.attrs || ''
        })}
      </div>
      <div class="theatrical-subtitle-bar dialogue-scroll-panel">
        <div class="dialogue-scroll-box from-right">
          <div class="subtitle-speaker-row speaker-align-right">
            <span class="subtitle-speaker">${escapeHtml(interior.hostActor?.name || '乡人')}</span>
            <span class="subtitle-speaker-rule"></span>
          </div>
          <p class="subtitle-text spoken-dialogue-text">${escapeHtml(interior.greetingText)}</p>
        </div>
      </div>
      ${renderTangyinShelfModalHtml(gameState, p)}
      ${renderCenteredTangyinHarvestHtml(p.pendingGrowthScroll, false)}
    </div>
  `;

  attachSilkFallbackHandlers(container);
  bindTangyinSealPopover(container);
  clearOutcomeRibbonTimer();
  container.querySelector('#btn-skip-prologue')?.addEventListener('click', (e) => { e.stopPropagation(); actions.skipPrologue?.(); });
  container.querySelector('#btn-growth-dismiss')?.addEventListener('click', (e) => { e.stopPropagation(); actions.dismissGrowthScroll?.(); });
  container.querySelectorAll('[data-buy-tangyin-good]').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); actions.buyTangyinGood?.(btn.dataset.buyTangyinGood); });
  });
  container.querySelectorAll('[data-sandbox-act]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.handleTangyinSandboxAct?.(btn.dataset.sandboxAct, { targetId: btn.dataset.target, charId: btn.dataset.cid });
    });
  });
  const vfxCanvas = container.querySelector('#vfx-clash-canvas');
  if (vfxCanvas && actions.mountStageVfx) {
    actions.mountStageVfx(vfxCanvas, atmoMode);
  }
}

export function renderPrologueStage(container, gameState, manifestIndex, actions, timelineCursor = null) {
  clearBeatTypewriter();
  destroyPrologueLocalMap();
  const p = gameState.prologue;
  const act = p.act;

  // 汤阴 RPG 自由新手村
  if (act === 'tangyin_hub') {
    renderTangyinHubStage(container, gameState, manifestIndex, actions);
    return;
  }

  if (act === 'tangyin_interior') {
    renderTangyinSandboxInteriorStage(container, gameState, manifestIndex, actions);
    return;
  }

  // 四步亲手落针刺字仪式
  if (act === 'tattoo_ritual') {
    renderTattooRitualStage(container, gameState, manifestIndex, actions);
    return;
  }

  // 周同试枪 / 汤阴集市执枪慑恶差：统一委托全游唯一 1v1 宋刻秘技札舞台
  if ((act === 'zhoutong_sparring' && p.sparPhase !== 'intro' && p.sparPhase !== 'outro') || act === 'market_duel') {
    renderSongFudaDuelStage(container, {
      gameState,
      session: gameState.activeDuel,
      manifestIndex,
      actions: {
        mountStageVfx: actions.mountStageVfx,
        triggerStanceTelegraph: actions.triggerStanceTelegraph,
        skipPrologue: actions.skipPrologue,
        playDuelMove: actions.playSparMove,
        continueMentorExchange: actions.continueSparExchange,
        finishDuel: actions.finishMarketDuel,
        exitDuel: actions.exitPrologueDuel
      },
      isPrologueContext: true,
      leftPortraitOverrideSrc: YOUTH_YUE_FEI_PORTRAIT_SRC,
      leftFiercePortraitSrc: resolvePrologueActorImg('yue_fei', 'fierce')
    });
    return;
  }

  const yueChar = gameState.roster.characters.yue_fei || { id: 'yue_fei', name: '岳飞', courtesy: '鹏举' };
  const zhouChar = gameState.roster.characters.zhou_tong || { id: 'zhou_tong', name: '周同', courtesy: '铁臂' };
  const niuChar = gameState.roster.characters.niu_gao || { id: 'niu_gao', name: '牛皋', courtesy: '伯远' };
  const yaoMother = { id: 'yao_shi', name: '母亲', courtesy: '姚氏', faction: 'song_court' };
  const bailiffChar = { id: 'county_bailiff', name: '县衙恶差', faction: 'song_court' };
  const refugeeChar = { id: 'hebei_refugee', name: '河北流民', faction: 'song_court' };

  const sceneKey = p.activeSceneKey
    || (act === 'zhoutong_sparring' && p.sparPhase === 'intro' ? 'zhoutong_intro'
      : act === 'zhoutong_sparring' && p.sparPhase === 'outro' ? 'zhoutong_outro'
        : 'cottage_dawn');

  const cursor = timelineCursor && timelineCursor.sceneKey === sceneKey
    ? timelineCursor
    : createTimelineCursor(sceneKey);
  const beat = getCurrentBeat(cursor);
  const effectiveBackdropKey = beat.backdropOverride && PROLOGUE_BACKDROPS[beat.backdropOverride]
    ? beat.backdropOverride
    : (PROLOGUE_BACKDROPS[sceneKey] ? sceneKey : 'cottage_dawn');
  const bgCfg = PROLOGUE_BACKDROPS[effectiveBackdropKey] || PROLOGUE_BACKDROPS.cottage_dawn;
  const coinsReceived = Boolean(p.flags?.receivedCoins);
  const isCoinReceiveBeat = beat.interactiveProp === 'receive_coins';
  const needInteractiveCoinReceive = Boolean(isCoinReceiveBeat && !coinsReceived);
  const canClickAdvance = isAutoAdvanceableBeat(beat, { coinsReceived });

  const hasSpear = Boolean(p.flags?.zhouTongCleared);
  const defaultLeftPose = hasSpear ? 'spear' : 'unarmed';
  const leftYueImg = resolvePrologueActorImg('yue_fei', beat.leftPose || defaultLeftPose);
  const rightMotherImg = resolvePrologueActorImg('mother_yao', beat.rightExpr || (sceneKey === 'tattoo_night' ? 'solemn' : 'calm'));
  const rightNiuImg = resolvePrologueActorImg('niu_gao', beat.rightExpr || 'cheerful');

  let seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: niuChar, rightImg: rightNiuImg };
  if (beat.rightActorRole === 'bailiff') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: bailiffChar, rightImg: BAILIFF_PORTRAIT_SRC };
  } else if (beat.rightActorRole === 'refugee') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: refugeeChar, rightImg: REFUGEE_PORTRAIT_SRC };
  } else if (beat.rightActorRole === 'niu_gao' || beat.speaker === '牛皋') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: niuChar, rightImg: rightNiuImg };
  } else if (beat.rightActorRole === 'mother_yao') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: yaoMother, rightImg: rightMotherImg };
  } else if (beat.rightActorRole === 'zhou_tong') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: zhouChar, rightImg: null };
  } else if (beat.rightActorRole === 'blacksmith') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: { id: 'tangyin_blacksmith', name: '鲁老铁匠', portraitId: 'arch_master_artisan' }, rightImg: null };
  } else if (beat.rightActorRole === 'apothecary') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: { id: 'tangyin_apothecary', name: '孙郎中', portraitId: 'arch_medical_saint' }, rightImg: null };
  } else if (beat.rightActorRole === 'liang_xing') {
    const liangChar = gameState.roster.characters.liang_xing || { id: 'liang_xing', name: '梁兴', title: '太行忠义豪杰' };
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: liangChar, rightImg: null };
  } else if (sceneKey.startsWith('zhoutong_')) {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: zhouChar, rightImg: null };
  } else if (sceneKey === 'cottage_dawn' || sceneKey === 'cottage_deliver_salt' || sceneKey === 'cottage_visit' || sceneKey === 'cottage_mother_salt_reply' || sceneKey === 'tattoo_night') {
    seatConfig = { leftChar: yueChar, leftImg: leftYueImg, rightChar: yaoMother, rightImg: rightMotherImg };
  }

  const leftFocusClass = resolveActorFocusClass('left', beat.focusSide);
  const rightFocusClass = resolveActorFocusClass('right', beat.focusSide);
  const leftEquipClass = beat.poseEquipCue ? 'actor-equip-sheen' : '';
  const leftActorHtml = beat.leftVisible && seatConfig.leftChar
    ? `<div class="theatrical-actor actor-left ${leftFocusClass} ${leftEquipClass}">
         ${renderActorPortraitHtml(seatConfig.leftChar, manifestIndex, seatConfig.leftImg)}
       </div>`
    : '<div class="actor-slot-spacer"></div>';

  const edictCenterHtml = beat.showEdictBanner
    ? `
      <div class="imperial-edict-banner edict-center-scroll">
        <div class="edict-seal-top">大宋募敢战士榜</div>
        <p>金骑南侵，黄河告急！凡河北忠义男儿、善射能枪者，皆可揭榜投效相州大营、驰援东京留守司！</p>
      </div>
    `
    : '';

  const rightActorHtml = beat.rightVisible && seatConfig.rightChar
    ? `<div class="theatrical-actor actor-right ${rightFocusClass}">
         ${renderActorPortraitHtml(seatConfig.rightChar, manifestIndex, seatConfig.rightImg)}
       </div>`
    : '<div class="actor-slot-spacer"></div>';

  let midStageChoiceHtml = '';
  if (beat.kind === 'choice') {
    const actAttr = `data-p-act="${escapeHtml(beat.actionType || 'cottage')}"`;
    midStageChoiceHtml = renderSongChoiceRibbonGroupHtml(beat.choices || [], {
      ariaLabel: '起心动念',
      variant: 'dialogue',
      groupClass: 'stage-choice-constellation',
      itemClass: 'dialogue-ink-ribbon',
      buttonAttrsFn: (ch) => `${actAttr} data-choice="${escapeHtml(ch.id)}" data-path="${escapeHtml(ch.id)}"`
    });
  }

  const hideSpeaker = Boolean(beat.hideSpeakerLabel || beat.isSelf || !beat.speaker);
  const hasAnyActor = Boolean(beat.leftVisible || beat.rightVisible);
  const isNarrationChannel = beat.kind === 'narration';
  const isThoughtChannel = beat.kind === 'dialogue' && Boolean(beat.isInnerThought);
  const isSpokenChannel = beat.kind === 'dialogue' && !beat.isInnerThought;

  let floatingNarrationHtml = '';
  let midStageThoughtHtml = '';
  let bottomBarHtml = '';
  let stageBodyHtml = '';
  let typeTargetSelector = null;
  let typeFullText = '';

  const isSandboxMode = Boolean(p.taikouSandbox);
  const coinAmountWen = isSandboxMode ? 120 : 300;
  const resolvedBeatText = (isSandboxMode && beat.id === 'mother_stitch_coins')
    ? '母亲默不作声，将攒了一冬的一百二十文铜钱系紧布袋，重重按进我掌心。'
    : (sceneKey === 'tangyin_dawn_farewell'
      ? resolveDawnFarewellBeatText(p, gameState, beat)
      : (beat.text || ''));
  const hasPropCutIn = Boolean(beat.propCutIn && PROLOGUE_PROP_CUTINS[beat.propCutIn]);
  const propCenterHtml = hasPropCutIn && !isThoughtChannel
    ? renderPropCutInHtml(beat.propCutIn, 'prop-in-center', isSandboxMode, {
        interactiveReceive: needInteractiveCoinReceive,
        amountWen: coinAmountWen,
        sceneKey
      })
    : '';
  const showCottagePurseDock = Boolean(sceneKey === 'cottage_dawn' && (isCoinReceiveBeat || coinsReceived));
  const cottagePurseDockHtml = showCottagePurseDock
    ? renderCoinReceivePurseDockHtml({ received: coinsReceived, amountWen: coinAmountWen })
    : '';

  if (beat.kind === 'curtain') {
    const curtainCueLabel = sceneKey === 'tangyin_dawn_farewell' ? '踏入千里江山' : '轻触画卷入画';
    stageBodyHtml = `
      <div class="curtain-opening-stage" data-beat-advance="1">
        <div class="curtain-inner">
          <span class="curtain-seal">${escapeHtml(beat.curtainSeal || '靖康')}</span>
          <h2 class="curtain-title">${escapeHtml(beat.curtainTitle || '')}</h2>
          <div class="curtain-divider"></div>
          <p class="curtain-sub" id="beat-type-target"></p>
          <div class="beat-advance-cue" id="beat-cue-el" style="opacity:0;">
            <span class="beat-cue-diamond"></span>
            <span>${curtainCueLabel}</span>
          </div>
        </div>
      </div>
    `;
    typeTargetSelector = '#beat-type-target';
    typeFullText = beat.curtainSub || '';
  } else {
    if (isNarrationChannel) {
      floatingNarrationHtml = `
        <div class="narration-floating-stage ${hasAnyActor ? 'above-actors' : 'center-frame'}">
          <div class="narration-floating-ribbon">
            <div class="subtitle-narration-aside floating-caption-text" id="beat-type-target"></div>
            ${canClickAdvance ? `
              <div class="beat-advance-cue narration-cue" id="beat-cue-el" style="opacity:0;">
                <span class="beat-cue-diamond"></span>
              </div>
            ` : ''}
          </div>
        </div>
      `;
      typeTargetSelector = '#beat-type-target';
      typeFullText = resolvedBeatText;
    } else if (isThoughtChannel) {
      midStageThoughtHtml = `
        <div class="thought-channel-stack">
          ${hasPropCutIn ? renderPropCutInHtml(beat.propCutIn, 'prop-beside-thought', isSandboxMode, { sceneKey }) : ''}
          <div class="thought-whisper-panel">
            <p class="thought-whisper-text self-monologue-text" id="beat-type-target"></p>
            <div class="beat-advance-cue thought-cue" id="beat-cue-el" style="opacity:0;">
              <span class="beat-cue-diamond"></span>
              <span>续念</span>
            </div>
          </div>
        </div>
      `;
      typeTargetSelector = '#beat-type-target';
      typeFullText = resolvedBeatText;
    } else if (isSpokenChannel) {
      const dirClass = beat.focusSide === 'right' ? 'from-right' : 'from-left';
      const sideHintClass = beat.focusSide === 'right' ? 'speaker-align-right' : 'speaker-align-left';
      const selfLineClass = hideSpeaker ? 'is-self-line' : '';
      bottomBarHtml = `
        <div class="theatrical-subtitle-bar dialogue-scroll-panel">
          <div class="dialogue-scroll-box ${dirClass} ${selfLineClass}">
            ${hideSpeaker ? '' : `
              <div class="subtitle-speaker-row ${sideHintClass}">
                <span class="subtitle-speaker">${escapeHtml(beat.speaker)}</span>
                <span class="subtitle-speaker-rule"></span>
              </div>
            `}
            <p class="subtitle-text spoken-dialogue-text" id="beat-type-target"></p>
            ${canClickAdvance ? `
              <div class="beat-advance-cue align-right" id="beat-cue-el" style="opacity:0;">
                <span class="beat-cue-diamond"></span>
                <span>继续</span>
              </div>
            ` : ''}
          </div>
        </div>
      `;
      typeTargetSelector = '#beat-type-target';
      typeFullText = resolvedBeatText;
    } else if (beat.kind === 'choice') {
      const sceneList = PROLOGUE_TIMELINES[sceneKey] || [];
      const prevBeat = cursor.beatIndex > 0 ? sceneList[cursor.beatIndex - 1] : null;
      const retainedPromptText = beat.promptText || (prevBeat && prevBeat.kind === 'dialogue' && !prevBeat.isSelf ? prevBeat.text : '');
      const retainedSpeaker = beat.promptSpeaker || (prevBeat && prevBeat.kind === 'dialogue' && !prevBeat.isSelf ? prevBeat.speaker : '');
      if (retainedPromptText) {
        bottomBarHtml = `
          <div class="theatrical-subtitle-bar dialogue-scroll-panel is-choice-prompt-bar">
            <div class="dialogue-scroll-box from-right">
              ${retainedSpeaker ? `
                <div class="subtitle-speaker-row speaker-align-right">
                  <span class="subtitle-speaker">${escapeHtml(retainedSpeaker)}</span>
                  <span class="subtitle-speaker-rule"></span>
                </div>
              ` : ''}
              <p class="subtitle-text spoken-dialogue-text">${escapeHtml(retainedPromptText)}</p>
            </div>
          </div>
        `;
      } else if ((beat.choices || []).length > 1) {
        bottomBarHtml = `
          <div class="theatrical-subtitle-bar choice-minimal-bar">
            <div class="subtitle-inner-frame">
              <div class="choice-whisper-floor">择一言以应</div>
            </div>
          </div>
        `;
      }
    }

    const layoutClass = beat.showEdictBanner
      ? (beat.kind === 'choice' ? 'edict-layout edict-choice-layout' : 'edict-layout')
      : beat.kind === 'choice'
        ? 'choice-theater-layout'
        : isThoughtChannel
          ? 'thought-stage-layout'
          : '';
    const showPlate = beat.kind === 'narration';

    const centerContentHtml = beat.showEdictBanner
      ? `<div class="edict-center-column">${edictCenterHtml}${midStageChoiceHtml}</div>`
      : `${midStageChoiceHtml}${midStageThoughtHtml}${propCenterHtml}`;

    const plateKey = LOCATION_PLATES[sceneKey] ? sceneKey : effectiveBackdropKey;
    stageBodyHtml = `
      ${showPlate ? renderLocationPlateHtml(plateKey) : ''}
      ${floatingNarrationHtml}
      <div class="theatrical-actors-layer ${layoutClass}">
        ${leftActorHtml}
        ${centerContentHtml}
        ${rightActorHtml}
      </div>
      ${bottomBarHtml}
    `;
  }

  const transitionClass = cursor.beatIndex === 0 || beat.id === 'buildup_cottage_lamp' ? 'stage-ink-fade-in' : '';
  const clickableClass = canClickAdvance ? 'stage-click-advance' : '';
  const paceProfile = beat.paceProfile || 'natural';
  const isCeremonyScene = sceneKey === 'tattoo_night';
  const isFarewellScene = sceneKey === 'tangyin_dawn_farewell';

  container.innerHTML = `
    <div class="theatrical-stage ${transitionClass} ${clickableClass} ${escapeHtml(bgCfg.grade)} ${isCeremonyScene ? 'ceremony-immersive-stage' : ''}" data-atmosphere="${escapeHtml(beat.kind === 'curtain' ? 'snow_frost' : bgCfg.mode)}" data-beat-id="${escapeHtml(beat.id)}" data-beat-kind="${escapeHtml(beat.kind)}" data-stage-phase="${escapeHtml(beat.stagePhase || '')}" data-pace-profile="${escapeHtml(paceProfile)}" data-focus-side="${escapeHtml(beat.focusSide)}">
      ${beat.kind === 'curtain' ? '' : `<img class="theatrical-backdrop-img backdrop-crossfade" src="${escapeHtml(bgCfg.src)}" alt="宋画舞台" />`}
      <div class="theatrical-vignette"></div>
      <canvas id="vfx-clash-canvas" class="vfx-clash-canvas"></canvas>
      ${isCeremonyScene || (isFarewellScene && beat.kind === 'curtain') ? '' : `
        <div class="prologue-skip-bar">
          ${p.flags?.receivedCoins && sceneKey !== 'cottage_dawn' && !isFarewellScene ? `<button class="ink-skip-link" id="btn-back-tangyin-hub">回汤阴村巷</button>` : ''}
          <button class="ink-skip-link" id="btn-skip-prologue">略过序章</button>
        </div>
      `}
      ${cottagePurseDockHtml}
      ${sceneKey === 'cottage_dawn' ? '' : renderOutcomeRibbonHtml(p.activeOutcomes)}
      ${stageBodyHtml}
    </div>
  `;

  attachSilkFallbackHandlers(container);
  clearSealPopoverOutsideListener();
  if (sceneKey !== 'cottage_dawn') {
    scheduleOutcomeRibbonAutoDismiss(container, p, 3400);
  } else {
    clearOutcomeRibbonTimer();
  }

  if (typeTargetSelector && typeFullText) {
    const targetEl = container.querySelector(typeTargetSelector);
    const cueEl = container.querySelector('#beat-cue-el');
    startBeatTypewriter(targetEl, typeFullText, () => {
      if (cueEl) cueEl.style.opacity = '';
    }, paceProfile);
  }

  container.querySelector('#btn-skip-prologue')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearBeatTypewriter();
    actions.skipPrologue();
  });
  container.querySelector('#btn-back-tangyin-hub')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearBeatTypewriter();
    actions.returnToTangyinHub?.();
  });

  if (canClickAdvance) {
    container.querySelector('.theatrical-stage')?.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (finishActiveTypewriter()) return;
      actions.advanceBeat?.();
    });
  } else {
    container.querySelector('.theatrical-stage')?.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('#interactive-coin-pouch')) return;
      finishActiveTypewriter();
    });
  }

  if (needInteractiveCoinReceive) {
    let coinReceiveFired = false;
    const handleReceiveCoins = (e) => {
      e?.stopPropagation?.();
      if (coinReceiveFired) return;
      coinReceiveFired = true;
      finishActiveTypewriter();
      const stageEl = container.querySelector('.theatrical-stage');
      const pouchEl = container.querySelector('#interactive-coin-pouch');
      const btnEl = container.querySelector('#btn-receive-mother-coins');
      const dockEl = container.querySelector('#coin-receive-purse-dock');
      const valEl = container.querySelector('#coin-purse-val');
      const confirmEl = container.querySelector('#coin-purse-confirm');

      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = '已收入私囊…';
      }
      pouchEl?.classList.add('is-collected');

      const res = actions.receiveMotherCoins?.();
      const targetWen = res?.amountWen || coinAmountWen;
      playCoinArcFlightAnimation(stageEl, pouchEl, dockEl, valEl, confirmEl, targetWen, () => {
        actions.advanceBeatAfterCoins?.();
      });
    };

    container.querySelector('#btn-receive-mother-coins')?.addEventListener('click', handleReceiveCoins);
    container.querySelector('#interactive-coin-pouch')?.addEventListener('click', handleReceiveCoins);
    container.querySelector('#interactive-coin-pouch')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleReceiveCoins(e);
      }
    });
  }

  container.querySelectorAll('[data-p-act]').forEach((btn) => {
    if (btn.dataset.pAct === 'receive-coins') return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearBeatTypewriter();
      const a = btn.dataset.pAct;
      const cid = btn.dataset.choice || btn.dataset.path;
      if (a === 'cottage') actions.chooseCottage?.(cid);
      if (a === 'cottage-visit') actions.chooseCottageVisit?.(cid);
      if (a === 'cottage-salt-sleep') actions.chooseSaltSleep?.(cid);
      if (a === 'village-day1') actions.chooseVillageDay1?.(cid);
      if (a === 'spear-entrust') actions.chooseSpearEntrust?.(cid);
      if (a === 'refugee') actions.chooseRefugee?.(cid);
      if (a === 'market') actions.chooseMarket?.(cid);
      if (a === 'market-proof') actions.chooseMarketProof?.(cid);
      if (a === 'edict-resolve') actions.chooseEdictResolve?.(cid);
      if (a === 'coal-escort-choice') actions.chooseCoalEscort?.(cid);
      if (a === 'herb-gather-choice') actions.chooseHerbGather?.(cid);
      if (a === 'mother-salt-reply') actions.chooseMotherSaltReply?.(cid);
      if (a === 'depart-tangyin') actions.departTangyin?.();
    });
  });

  const vfxCanvas = container.querySelector('#vfx-clash-canvas');
  if (vfxCanvas && actions.mountStageVfx) {
    actions.mountStageVfx(vfxCanvas, bgCfg.mode);
  }
}
