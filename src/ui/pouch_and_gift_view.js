/**
 * SPEC-141: 随身「锦囊」实体宝物弹窗/书匣面板、宋坊名物铺、按相性赠宝选匣与「金印启封」仪式卷轴
 * 严守暗金宋画统一视觉规范：纯器物牌匾点选、点亮式灯印、旧值➔新值跃迁，零网页表单/表格/SVG/伪斜体
 */
import { SKILL_LABEL_EIGHT_ZH } from '../data/chronicle_characters.js';
import {
  RARITY_META,
  RELATION_TIERS,
  SUPPLY_ICON_MAP,
  TASTE_LABELS_ZH,
  TREASURE_BY_ID,
  TREASURE_CATEGORIES,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveCharacterFavoriteTastes
} from '../data/song_treasures_and_affinity.js';
import { formatSongCurrency } from '../engine/character_career_and_ledger.js';
import { evaluateCourtBranches } from '../engine/court_balance_engine.js';
import { REGIMENT_TIERS } from '../engine/regiment_and_supplies.js';
import {
  computeEquipmentCombatBonuses,
  ensureCharacterRelationState,
  ensurePouchState,
  getMarketTreasureStock,
  resolveTreasureDefinition
} from '../engine/pouch_and_affinity_engine.js';
import { escapeHtml, SKILL_LABEL_ZH } from './asset_resolver.js';
import {
  renderAgeAwarePortraitHtml,
  renderSongModalShellHtml
} from './song_ui_kit.js';

/**
 * 五阶器物灯印（0/5 ➔ 5/5 逐级点亮，5 阶亲爱全亮鎏金）
 */
export function renderLampSealsHtml(tier = 0, { compact = false } = {}) {
  const safeTier = Math.max(0, Math.min(5, Math.floor(Number(tier) || 0)));
  const isMax = safeTier >= 5;
  const beads = [];
  for (let i = 1; i <= 5; i += 1) {
    const lit = i <= safeTier;
    beads.push(`<span class="lamp-seal-bead ${lit ? (isMax ? 'is-gold-lit' : 'is-lit') : 'is-dim'}" aria-hidden="true"></span>`);
  }
  return `<span class="lamp-seal-row ${compact ? 'is-compact' : ''} ${isMax ? 'is-beloved' : ''}" title="${escapeHtml(getRelationTierMeta(safeTier).label)} · ${safeTier}/5">${beads.join('')}</span>`;
}

function formatTreasureEffectBadges(def) {
  const parts = [];
  if (def.statBonuses) {
    for (const [k, v] of Object.entries(def.statBonuses)) {
      if (v) parts.push(`${SKILL_LABEL_EIGHT_ZH[k] || SKILL_LABEL_ZH[k] || k}增${v}`);
    }
  }
  if (def.duelBonuses) {
    if (def.duelBonuses.maxResolve) parts.push(`对决气势增${def.duelBonuses.maxResolve}`);
    if (def.duelBonuses.power) parts.push(`招式威势增${def.duelBonuses.power}`);
    if (def.duelBonuses.posture) parts.push(`破势增${def.duelBonuses.posture}`);
  }
  if (def.studyRewards?.skills) {
    for (const [k, v] of Object.entries(def.studyRewards.skills)) {
      if (v) parts.push(`研习${SKILL_LABEL_EIGHT_ZH[k] || SKILL_LABEL_ZH[k] || k}增${v}`);
    }
    if (def.studyRewards.unlockCardId) parts.push('可顿悟绝艺秘技');
  }
  if (def.consumeEffects) {
    if (def.consumeEffects.stamina) parts.push(`复气力${def.consumeEffects.stamina}`);
    if (def.consumeEffects.nextDuelResolve) parts.push(`下战气势增${def.consumeEffects.nextDuelResolve}`);
  }
  if (def.meritValue) parts.push(`上缴换功${def.meritValue}`);
  return parts;
}

/**
 * 随身「锦囊」主弹窗（兼容常态检视/佩带/研习/服用/变卖 与 面对具名人物的「解囊赠宝」双模式）
 */
export function renderPouchModalHtml(gameState, {
  activeCategory = 'all',
  selectedItemId = null,
  giftTargetChar = null,
  manifestIndex = null,
  ageContext = {}
} = {}) {
  const pouch = ensurePouchState(gameState);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  const allEntries = (pouch?.items || []).map((entry) => ({
    entry,
    def: resolveTreasureDefinition(entry)
  }));

  const filtered = allEntries.filter(({ def }) => {
    if (giftTargetChar && def.nonGiftable) return false;
    if (activeCategory === 'all') return true;
    return def.category === activeCategory;
  });

  const pickedObj = filtered.find((x) => x.entry.itemId === selectedItemId) || filtered[0] || null;
  const eqWeapon = pouch?.equipped?.weapon ? resolveTreasureDefinition(pouch.equipped.weapon) : null;
  const eqArmor = pouch?.equipped?.armor ? resolveTreasureDefinition(pouch.equipped.armor) : null;
  const eqBonuses = computeEquipmentCombatBonuses(gameState);

  let giftBannerHtml = '';
  if (giftTargetChar) {
    const compat = evaluateCharacterCompatibility(player, giftTargetChar);
    const rel = ensureCharacterRelationState(giftTargetChar);
    const favTastes = resolveCharacterFavoriteTastes(giftTargetChar);
    const showFavHint = rel.relationTier >= 2;
    const favText = showFavHint
      ? `平生所好：${favTastes.map((t) => TASTE_LABELS_ZH[t] || t).join(' · ')}`
      : '所好器物：相熟之后渐显端倪';

    giftBannerHtml = `
      <div class="pouch-gift-target-bar">
        <div class="pouch-gift-avatar">
          ${renderAgeAwarePortraitHtml(giftTargetChar, manifestIndex, 'portrait-img', ageContext)}
        </div>
        <div class="pouch-gift-meta">
          <div class="pouch-gift-head">
            <strong>${escapeHtml(giftTargetChar.name)}</strong>
            <span class="compat-badge tone-${escapeHtml(compat.tone)}">${escapeHtml(compat.label)}</span>
            ${renderLampSealsHtml(rel.relationTier, { compact: true })}
            <span class="relation-tier-caption">${escapeHtml(rel.tierLabel)} · ${rel.relationTier}/5</span>
          </div>
          <div class="pouch-gift-hint">${escapeHtml(favText)}</div>
        </div>
      </div>
    `;
  }

  const equipBarHtml = !giftTargetChar ? `
    <div class="pouch-equip-strip">
      <div class="pouch-equip-slot ${eqWeapon ? 'is-filled' : ''}">
        <span class="equip-slot-seal">刃</span>
        <div class="equip-slot-body">
          <span class="equip-slot-label">佩带兵刃</span>
          <strong>${escapeHtml(eqWeapon ? eqWeapon.name : '空缺 · 未佩兵刃')}</strong>
        </div>
        ${eqWeapon ? `<button type="button" class="song-btn song-btn-sm" data-pouch-unequip="weapon">卸下</button>` : ''}
      </div>
      <div class="pouch-equip-slot ${eqArmor ? 'is-filled' : ''}">
        <span class="equip-slot-seal">甲</span>
        <div class="equip-slot-body">
          <span class="equip-slot-label">佩带甲胄</span>
          <strong>${escapeHtml(eqArmor ? eqArmor.name : '空缺 · 未着护甲')}</strong>
        </div>
        ${eqArmor ? `<button type="button" class="song-btn song-btn-sm" data-pouch-unequip="armor">卸下</button>` : ''}
      </div>
      ${(eqBonuses.maxResolveBonus || eqBonuses.powerBonus || eqBonuses.postureBonus) ? `
        <div class="pouch-equip-summary">
          <span>阵前增益：气势+${eqBonuses.maxResolveBonus} · 威势+${eqBonuses.powerBonus} · 破势+${eqBonuses.postureBonus}</span>
        </div>
      ` : ''}
    </div>
  ` : '';

  const categoryPlaques = [
    { id: 'all', label: `全囊 ${allEntries.length}` },
    ...Object.values(TREASURE_CATEGORIES).map((cat) => ({
      id: cat.id,
      label: `${cat.label} ${allEntries.filter((x) => x.def.category === cat.id).length}`
    }))
  ];

  const renderDetailActions = (obj) => {
    if (!obj) return '';
    const { entry, def } = obj;
    const rarity = RARITY_META[def.rarity] || RARITY_META.common;
    const isEq = pouch.equipped?.weapon === entry.itemId || pouch.equipped?.armor === entry.itemId;
    const effects = formatTreasureEffectBadges(def);
    const tasteZh = TASTE_LABELS_ZH[def.tasteTag] || '雅器';

    const btns = [];
    if (giftTargetChar) {
      btns.push(`<button type="button" class="song-btn song-btn-cinnabar" data-pouch-gift="${escapeHtml(entry.itemId)}">呈赠予${escapeHtml(giftTargetChar.name)}</button>`);
    } else {
      if (def.category === 'weapon_armor') {
        btns.push(
          isEq
            ? `<button type="button" class="song-btn song-btn-sm" data-pouch-unequip="${escapeHtml(def.slot)}">卸下收囊</button>`
            : `<button type="button" class="song-btn song-btn-gold" data-pouch-equip="${escapeHtml(entry.itemId)}">佩带此器</button>`
        );
      } else if (def.category === 'manual_scroll') {
        btns.push(`<button type="button" class="song-btn song-btn-gold" data-pouch-study="${escapeHtml(entry.itemId)}">灯下研习</button>`);
      } else if (def.category === 'medicine_ration') {
        btns.push(`<button type="button" class="song-btn song-btn-celadon" data-pouch-consume="${escapeHtml(entry.itemId)}">随时服用</button>`);
      }
      if (def.meritValue) {
        btns.push(`<button type="button" class="song-btn song-btn-cinnabar song-btn-sm" data-pouch-turnin="${escapeHtml(entry.itemId)}">上缴换功</button>`);
      }
      if (!def.nonSellable && def.sellGuan > 0) {
        btns.push(`<button type="button" class="song-btn song-btn-sm" data-pouch-sell="${escapeHtml(entry.itemId)}">坊市变卖 · ${escapeHtml(formatSongCurrency(def.sellGuan))}</button>`);
      }
    }

    return `
      <div class="pouch-detail-panel rarity-${escapeHtml(rarity.tone)}">
        <div class="pouch-detail-head">
          <div class="pouch-detail-thumb">
            <img src="${escapeHtml(def.artSrc)}" alt="${escapeHtml(def.name)}" />
            <span class="pouch-thumb-seal">${escapeHtml(def.sealChar)}</span>
          </div>
          <div class="pouch-detail-titlebox">
            <div class="pouch-detail-name-row">
              <strong>${escapeHtml(def.name)}</strong>
              <span class="pouch-rarity-tag tone-${escapeHtml(rarity.tone)}">${escapeHtml(rarity.label)}</span>
              <span class="pouch-taste-tag">${escapeHtml(tasteZh)}</span>
            </div>
            <p class="pouch-detail-desc">${escapeHtml(def.description || '')}</p>
            ${effects.length ? `<div class="pouch-effect-line">${effects.map((e) => `<span class="pouch-fx-item"><span class="song-ornament-pip tone-gold" aria-hidden="true"></span>${escapeHtml(e)}</span>`).join('')}</div>` : ''}
          </div>
        </div>
        <div class="pouch-detail-actions">
          ${btns.join('')}
        </div>
      </div>
    `;
  };

  const bodyHtml = `
    <div class="pouch-modal-layout">
      ${giftBannerHtml}
      ${equipBarHtml}

      <div class="pouch-cat-bar" role="tablist" aria-label="锦囊器物分类">
        ${categoryPlaques.map((cp) => `
          <button type="button" class="song-plaque-option ${activeCategory === cp.id ? 'is-picked' : ''}" data-pouch-cat="${escapeHtml(cp.id)}">
            <span class="plaque-opt-dot" aria-hidden="true"></span>
            <span>${escapeHtml(cp.label)}</span>
          </button>
        `).join('')}
      </div>

      ${filtered.length === 0 ? `
        <div class="pouch-empty-note">此栏暂无器物。可经阵前胜捷缴获、或赴坊市名物铺选购珍玩兵书。</div>
      ` : `
        <div class="pouch-item-grid">
          ${filtered.map(({ entry, def }) => {
            const rarity = RARITY_META[def.rarity] || RARITY_META.common;
            const isSel = pickedObj?.entry?.itemId === entry.itemId;
            const isEq = pouch.equipped?.weapon === entry.itemId || pouch.equipped?.armor === entry.itemId;
            return `
              <button
                type="button"
                class="pouch-item-plaque rarity-${escapeHtml(rarity.tone)} ${isSel ? 'is-selected' : ''} ${isEq ? 'is-equipped' : ''}"
                data-pouch-pick="${escapeHtml(entry.itemId)}"
              >
                <span class="pouch-plaque-thumb">
                  <img src="${escapeHtml(def.artSrc)}" alt="${escapeHtml(def.name)}" />
                  <span class="pouch-plaque-seal">${escapeHtml(def.sealChar)}</span>
                </span>
                <span class="pouch-plaque-meta">
                  <strong class="pouch-plaque-name">${escapeHtml(def.name)}</strong>
                  <span class="pouch-plaque-sub">${escapeHtml(TREASURE_CATEGORIES[def.category]?.label || '器物')}${entry.qty > 1 ? ` · 存${entry.qty}` : ''}</span>
                </span>
                ${isEq ? '<span class="pouch-eq-chop">佩</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
        ${renderDetailActions(pickedObj)}
      `}
    </div>
  `;

  return renderSongModalShellHtml({
    seal: giftTargetChar ? '礼' : '囊',
    title: giftTargetChar ? `解囊赠宝 · ${giftTargetChar.name}` : '《随身锦囊》',
    subtitle: giftTargetChar
      ? '投其所好且相性契合者情谊倍增，满阶亲爱可启封主人公札'
      : `盘缠 ${formatSongCurrency(gameState?.ledger?.personalPurse || 0)} · 气力 ${gameState?.stamina ?? 100} · 藏物 ${allEntries.length} 种`,
    actionsHtml: '<button class="song-btn song-btn-sm" id="btn-modal-ok">合囊</button>',
    bodyHtml
  });
}

function renderCabinetEquipSocketsHtml(pouch, { showOpenAllBtn = false } = {}) {
  const eqW = pouch?.equipped?.weapon ? resolveTreasureDefinition(pouch.equipped.weapon) : null;
  const eqA = pouch?.equipped?.armor ? resolveTreasureDefinition(pouch.equipped.armor) : null;
  return `
    <div class="cab-section-head">
      <strong class="cab-section-title">佩带器物</strong>
      ${showOpenAllBtn ? '<button type="button" class="song-btn song-btn-gold song-btn-sm" id="btn-cab-open-pouch">展全囊</button>' : '<button type="button" class="song-btn song-btn-sm" id="btn-char-open-pouch">开锦囊</button>'}
    </div>
    <div class="cab-equip-icon-pair">
      <button type="button" class="cab-equip-tile ${eqW ? `is-filled rarity-${escapeHtml(RARITY_META[eqW.rarity]?.tone || 'bronze')}` : 'is-empty'}" data-char-relic="${escapeHtml(eqW ? eqW.id : '')}" title="${escapeHtml(eqW ? `已佩兵刃：${eqW.name}` : '未佩兵刃，点按入囊择兵')}">
        <span class="cab-equip-art">
          ${eqW ? `<img src="${escapeHtml(eqW.artSrc)}" alt="${escapeHtml(eqW.name)}" />` : '<span class="cab-socket-glyph">刃</span>'}
        </span>
        <span class="cab-equip-meta">
          <span class="cab-equip-slot-kicker">兵刃</span>
          <strong>${escapeHtml(eqW ? eqW.name : '未佩')}</strong>
        </span>
      </button>
      <button type="button" class="cab-equip-tile ${eqA ? `is-filled rarity-${escapeHtml(RARITY_META[eqA.rarity]?.tone || 'bronze')}` : 'is-empty'}" data-char-relic="${escapeHtml(eqA ? eqA.id : '')}" title="${escapeHtml(eqA ? `已着甲胄：${eqA.name}` : '未着甲胄，点按入囊择甲')}">
        <span class="cab-equip-art">
          ${eqA ? `<img src="${escapeHtml(eqA.artSrc)}" alt="${escapeHtml(eqA.name)}" />` : '<span class="cab-socket-glyph">甲</span>'}
        </span>
        <span class="cab-equip-meta">
          <span class="cab-equip-slot-kicker">甲胄</span>
          <strong>${escapeHtml(eqA ? eqA.name : '未着')}</strong>
        </span>
      </button>
    </div>
  `;
}

/**
 * SPEC-142: 书匣「人物生平」佩带双槽 + 随身器物图标格阵（彻底废除 • 纯文本列表）
 */
export function renderCabinetEquipmentAndIconGridHtml(gameState, { compactLimit = 8 } = {}) {
  const pouch = ensurePouchState(gameState);
  const entries = (pouch?.items || []).map((entry) => ({ entry, def: resolveTreasureDefinition(entry) }));
  const visible = entries.slice(0, compactLimit);
  const emptyCount = visible.length === 0 ? 4 : Math.max(0, (4 - (visible.length % 4)) % 4);

  return `
    <div class="lacquer-card">
      ${renderCabinetEquipSocketsHtml(pouch, { showOpenAllBtn: false })}
      <div class="cab-relic-subhead">
        <span>随身器物</span>
        <span class="cab-relic-count">${entries.length} 件</span>
      </div>
      <div class="cab-relic-icon-grid" aria-label="随身器物图标格">
        ${visible.map(({ entry, def }) => {
          const rarity = RARITY_META[def.rarity] || RARITY_META.common;
          const isEq = pouch.equipped?.weapon === entry.itemId || pouch.equipped?.armor === entry.itemId;
          return `
            <button
              type="button"
              class="cab-icon-slot rarity-${escapeHtml(rarity.tone)} ${isEq ? 'is-equipped' : ''}"
              data-char-relic="${escapeHtml(entry.itemId)}"
              title="${escapeHtml(def.name)} · ${escapeHtml(def.description || '')}"
            >
              <span class="cab-icon-frame">
                <img src="${escapeHtml(def.artSrc)}" alt="${escapeHtml(def.name)}" />
                ${isEq ? '<span class="cab-icon-eq">佩</span>' : ''}
                ${entry.qty > 1 ? `<span class="cab-icon-qty">×${entry.qty}</span>` : ''}
              </span>
              <span class="cab-icon-label">${escapeHtml(def.name)}</span>
            </button>
          `;
        }).join('')}
        ${Array.from({ length: emptyCount }, () => '<span class="cab-icon-slot is-placeholder" aria-hidden="true"><span class="cab-icon-frame"></span></span>').join('')}
      </div>
    </div>
  `;
}

/**
 * SPEC-142: 书匣「随身锦囊」页签（4 列实物图标格阵 + 底部选中项实景操作栏，零单字红方块文字行）
 */
export function renderPouchCabinetHtml(gameState, { selectedItemId = null } = {}) {
  const pouch = ensurePouchState(gameState);
  const entries = (pouch.items || []).map((entry) => ({ entry, def: resolveTreasureDefinition(entry) }));
  const picked = entries.find((x) => x.entry.itemId === selectedItemId) || entries[0] || null;
  const emptyPad = entries.length === 0 ? 4 : Math.max(0, (4 - (entries.length % 4)) % 4);

  const buildInspectorHtml = () => {
    if (!picked) {
      return '<div class="cab-pouch-empty">锦囊暂空。阵前胜捷或赴坊市名物铺皆可添置宋代器物。</div>';
    }
    const { entry, def } = picked;
    const rarity = RARITY_META[def.rarity] || RARITY_META.common;
    const isEq = pouch.equipped?.weapon === entry.itemId || pouch.equipped?.armor === entry.itemId;
    const effects = formatTreasureEffectBadges(def);
    const btns = [];
    if (def.category === 'weapon_armor') {
      btns.push(
        isEq
          ? `<button type="button" class="song-btn song-btn-sm" data-cab-unequip="${escapeHtml(def.slot)}">卸下</button>`
          : `<button type="button" class="song-btn song-btn-gold song-btn-sm" data-cab-equip="${escapeHtml(entry.itemId)}">佩带</button>`
      );
    } else if (def.category === 'manual_scroll') {
      btns.push(`<button type="button" class="song-btn song-btn-gold song-btn-sm" data-cab-study="${escapeHtml(entry.itemId)}">灯下研习</button>`);
    } else if (def.category === 'medicine_ration') {
      btns.push(`<button type="button" class="song-btn song-btn-celadon song-btn-sm" data-cab-consume="${escapeHtml(entry.itemId)}">随时服用</button>`);
    }
    if (def.meritValue) {
      btns.push(`<button type="button" class="song-btn song-btn-cinnabar song-btn-sm" data-cab-turnin="${escapeHtml(entry.itemId)}">上缴换功</button>`);
    }
    btns.push(`<button type="button" class="song-btn song-btn-sm" data-cab-open-item="${escapeHtml(entry.itemId)}">详笺</button>`);

    return `
      <div class="cab-pouch-inspector rarity-${escapeHtml(rarity.tone)}">
        <div class="cab-inspector-head">
          <span class="cab-inspector-art">
            <img src="${escapeHtml(def.artSrc)}" alt="${escapeHtml(def.name)}" />
          </span>
          <div class="cab-inspector-info">
            <div class="cab-inspector-name-row">
              <strong>${escapeHtml(def.name)}</strong>
              <span class="pouch-rarity-tag tone-${escapeHtml(rarity.tone)}">${escapeHtml(rarity.label)}</span>
            </div>
            ${effects.length ? `<div class="cab-inspector-fx">${effects.map((e) => `<span class="pouch-fx-item"><span class="song-ornament-pip tone-gold" aria-hidden="true"></span>${escapeHtml(e)}</span>`).join('')}</div>` : `<div class="cab-inspector-desc">${escapeHtml(def.description || '')}</div>`}
          </div>
        </div>
        <div class="cab-inspector-actions">${btns.join('')}</div>
      </div>
    `;
  };

  return `
    <div class="lacquer-card">
      ${renderCabinetEquipSocketsHtml(pouch, { showOpenAllBtn: true })}
      ${pouch.nextDuelResolveBonus > 0 ? `<div class="cab-tonic-banner">药石整备就绪 · 下场阵前气势增 ${pouch.nextDuelResolveBonus}</div>` : ''}
    </div>

    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">囊中器物</strong>
        <span class="cab-relic-count">${entries.length} 种</span>
      </div>
      <div class="cab-pouch-icon-grid" aria-label="锦囊器物图标格阵">
        ${entries.map(({ entry, def }) => {
          const rarity = RARITY_META[def.rarity] || RARITY_META.common;
          const isEq = pouch.equipped?.weapon === entry.itemId || pouch.equipped?.armor === entry.itemId;
          const isSel = picked?.entry?.itemId === entry.itemId;
          return `
            <button
              type="button"
              class="cab-icon-slot rarity-${escapeHtml(rarity.tone)} ${isEq ? 'is-equipped' : ''} ${isSel ? 'is-selected' : ''}"
              data-cab-pick="${escapeHtml(entry.itemId)}"
              title="${escapeHtml(def.name)}"
            >
              <span class="cab-icon-frame">
                <img src="${escapeHtml(def.artSrc)}" alt="${escapeHtml(def.name)}" />
                ${isEq ? '<span class="cab-icon-eq">佩</span>' : ''}
                ${entry.qty > 1 ? `<span class="cab-icon-qty">×${entry.qty}</span>` : ''}
              </span>
              <span class="cab-icon-label">${escapeHtml(def.name)}</span>
            </button>
          `;
        }).join('')}
        ${Array.from({ length: emptyPad }, () => '<span class="cab-icon-slot is-placeholder" aria-hidden="true"><span class="cab-icon-frame"></span></span>').join('')}
      </div>
      ${buildInspectorHtml()}
    </div>
  `;
}

/**
 * SPEC-142: 书匣「公私军需」页签（钱贯/官银/粮秣/战马/重械实物图标数牌）
 */
export function renderLedgerCabinetHtml(gameState) {
  const reg = gameState.regiments?.[0];
  const supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
  return `
    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">公私两本账</strong>
        <span class="cab-loyalty-chip">三军军心 ${gameState.ledger.armyLoyalty}</span>
      </div>
      <div class="cab-treasury-pair">
        <div class="cab-supply-tile tone-gold">
          <img class="cab-supply-art" src="${escapeHtml(SUPPLY_ICON_MAP.coin)}" alt="私囊盘缠" />
          <div class="cab-supply-meta">
            <span>私囊盘缠</span>
            <strong>${escapeHtml(formatSongCurrency(gameState.ledger.personalPurse))}</strong>
          </div>
        </div>
        <div class="cab-supply-tile tone-jade">
          <img class="cab-supply-art" src="${escapeHtml(SUPPLY_ICON_MAP.silver)}" alt="公库军饷" />
          <div class="cab-supply-meta">
            <span>公库军饷</span>
            <strong>${escapeHtml(formatSongCurrency(gameState.ledger.publicTreasury, { preferGuanWhenZero: true }))}</strong>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        <button class="song-btn song-btn-celadon song-btn-sm" id="btn-sub-army">倾私囊 400 贯贴军</button>
        <button class="song-btn song-btn-cinnabar song-btn-sm" id="btn-embezzle">挪支公库 500 贯</button>
        <button class="song-btn song-btn-sm" id="btn-delegate">委任幕僚代管</button>
      </div>
    </div>

    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">军需硬通货</strong>
      </div>
      <div class="cab-supply-icon-grid">
        <div class="cab-supply-cell">
          <img class="cab-supply-art" src="${escapeHtml(SUPPLY_ICON_MAP.grain)}" alt="粮秣" />
          <span class="cab-supply-name">粮秣</span>
          <strong>${supplies.grain} 石</strong>
        </div>
        <div class="cab-supply-cell">
          <img class="cab-supply-art" src="${escapeHtml(SUPPLY_ICON_MAP.warhorse)}" alt="战马" />
          <span class="cab-supply-name">战马</span>
          <strong>${supplies.warhorses} 匹</strong>
        </div>
        <div class="cab-supply-cell">
          <img class="cab-supply-art" src="${escapeHtml(SUPPLY_ICON_MAP.heavyGear)}" alt="重械" />
          <span class="cab-supply-name">重械</span>
          <strong>${supplies.heavyGear} 套</strong>
        </div>
      </div>
      ${reg ? `
        <div class="cab-regiment-box">
          <strong>${escapeHtml(reg.name)}</strong>
          <span>${escapeHtml(REGIMENT_TIERS[reg.unitType]?.name || '军营')} · 兵员 ${reg.manpower} · 历战 ${reg.veterancy}</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
          <button class="song-btn song-btn-gold song-btn-sm" data-promo="beiwui_cavalry">升编·背嵬重骑</button>
          <button class="song-btn song-btn-sm" data-promo="burenjia_heavy">升编·步人甲重步</button>
          <button class="song-btn song-btn-sm" data-promo="shenbigong_crossbow">升编·神臂弓弩营</button>
        </div>
      ` : '<div class="cab-pouch-empty" style="margin-top:8px;">当前尚无直辖建制营伍（赴留守司/帅司受职后可统领营伍）。</div>'}
    </div>
  `;
}

/**
 * SPEC-142: 书匣「行在朝局」页签（宋式势衡仪 + 十二道御赐金牌刻槽 + 怀中密证器物图标卡）
 */
export function renderCourtCabinetHtml(gameState, { debateWins = 0 } = {}) {
  const c = gameState.court;
  const branches = evaluateCourtBranches(c, { debateWins, retiredWish: true });
  const latestDibao = gameState.intel?.dibaoArchive?.[0];
  const totalBalance = Math.max(1, (c.northernMight || 0) + (c.qinFactionPower || 0));
  const northPct = Math.round(((c.northernMight || 0) / totalBalance) * 100);
  const plaques = Math.max(0, Math.min(12, Math.floor(Number(c.goldPlaqueCount) || 0)));

  return `
    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">行在朝局势衡</strong>
        <span class="cab-suspicion-tag ${c.imperialSuspicion >= 65 ? 'is-danger' : ''}">圣心猜忌 ${c.imperialSuspicion}</span>
      </div>
      <div class="court-balance-duel">
        <div class="court-duel-labels">
          <span class="tone-north">北伐军威 <strong>${c.northernMight}</strong></span>
          <span class="tone-peace">主和权势 <strong>${c.qinFactionPower}</strong></span>
        </div>
        <div class="court-scale-track">
          <span class="court-scale-north" style="width:${northPct}%"></span>
          <span class="court-scale-fulcrum" aria-hidden="true"></span>
        </div>
      </div>

      <div class="cab-relic-subhead" style="margin-top:10px;">
        <span>十二道御赐金牌</span>
        <span class="cab-relic-count">${plaques} / 12 道</span>
      </div>
      <div class="court-gold-plaque-rack" aria-label="十二道御赐金牌刻槽">
        ${Array.from({ length: 12 }, (_, idx) => {
          const lit = idx < plaques;
          return `
            <span class="gold-plaque-slot ${lit ? 'is-issued' : 'is-empty'}" title="${lit ? `第 ${idx + 1} 道御赐金牌已发` : `第 ${idx + 1} 席未发`}">
              <img src="${escapeHtml(SUPPLY_ICON_MAP.goldPlaque)}" alt="金牌" />
            </span>
          `;
        }).join('')}
      </div>

      <div class="court-branch-row">
        ${Object.values(branches).map((br) => `
          <span class="court-branch-seal ${br.unlocked ? 'is-lit' : ''}"><span class="song-ornament-pip ${br.unlocked ? 'tone-celadon' : 'tone-dim'}" aria-hidden="true"></span>${escapeHtml(br.title)}</span>
        `).join('')}
      </div>
    </div>

    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">怀中密证</strong>
        <span class="cab-relic-count">${(gameState.leverageBag || []).length} 件</span>
      </div>
      ${(gameState.leverageBag || []).length === 0
        ? '<div class="cab-pouch-empty">尚无密证。子夜华灯初上，权贵多隐身歌馆屏风后私议。</div>'
        : gameState.leverageBag.map((ev) => `
          <div class="cab-leverage-card ${ev.consumed ? 'is-consumed' : ''}">
            <img class="cab-leverage-art" src="${escapeHtml(SUPPLY_ICON_MAP.leverage)}" alt="密证" />
            <div class="cab-leverage-body">
              <span class="cab-leverage-tag">${ev.consumed ? '已核销' : '在握铁证'}</span>
              <p>${escapeHtml(ev.evidenceText)}</p>
            </div>
          </div>
        `).join('')}
    </div>

    <div class="lacquer-card">
      <div class="cab-section-head">
        <strong class="cab-section-title">《朝廷邸报》</strong>
      </div>
      ${(latestDibao?.headlines || []).length === 0
        ? '<div class="cab-pouch-empty">本月邸报尚未抵驿。</div>'
        : (latestDibao.headlines || []).map((h) => `<div class="cab-dibao-slip">${escapeHtml(h)}</div>`).join('')}
    </div>
  `;
}

/**
 * 坊市「宋坊名物铺」弹窗（买宝入囊 + 变卖换贯文，纯牌匾点选零网页表单）
 */
export function renderMarketShopModalHtml(gameState, nodeId, { mode = 'buy', selectedItemId = null } = {}) {
  const pouch = ensurePouchState(gameState);
  const purse = gameState?.ledger?.personalPurse || 0;
  const stock = getMarketTreasureStock(gameState, nodeId);
  const sellableEntries = (pouch?.items || [])
    .map((entry) => ({ entry, def: resolveTreasureDefinition(entry) }))
    .filter(({ def }) => !def.nonSellable && def.sellGuan > 0);

  const list = mode === 'buy'
    ? stock.map((def) => ({ itemId: def.id, def, qty: 1, price: def.priceGuan }))
    : sellableEntries.map(({ entry, def }) => ({ itemId: entry.itemId, def, qty: entry.qty || 1, price: def.sellGuan }));

  const picked = list.find((x) => x.itemId === selectedItemId) || list[0] || null;

  const bodyHtml = `
    <div class="pouch-modal-layout">
      <div class="pouch-cat-bar">
        <button type="button" class="song-plaque-option ${mode === 'buy' ? 'is-picked' : ''}" data-shop-mode="buy">
          <span class="plaque-opt-dot" aria-hidden="true"></span><span>入铺选购名物</span>
        </button>
        <button type="button" class="song-plaque-option ${mode === 'sell' ? 'is-picked' : ''}" data-shop-mode="sell">
          <span class="plaque-opt-dot" aria-hidden="true"></span><span>牙行变卖换钱 · ${sellableEntries.length}</span>
        </button>
      </div>

      ${list.length === 0 ? `
        <div class="pouch-empty-note">${mode === 'buy' ? '今日铺中名物已罄。' : '锦囊中暂无可售珍玩，可先赴阵前缴获或行商购得。'}</div>
      ` : `
        <div class="pouch-item-grid">
          ${list.map((row) => {
            const rarity = RARITY_META[row.def.rarity] || RARITY_META.common;
            const isSel = picked?.itemId === row.itemId;
            const ownedEntry = pouch.items.find((x) => x.itemId === row.itemId);
            const canAfford = mode !== 'buy' || purse >= row.price;
            return `
              <button
                type="button"
                class="pouch-item-plaque rarity-${escapeHtml(rarity.tone)} ${isSel ? 'is-selected' : ''} ${!canAfford ? 'is-dimmed' : ''}"
                data-shop-pick="${escapeHtml(row.itemId)}"
              >
                <span class="pouch-plaque-thumb">
                  <img src="${escapeHtml(row.def.artSrc)}" alt="${escapeHtml(row.def.name)}" />
                  <span class="pouch-plaque-seal">${escapeHtml(row.def.sealChar)}</span>
                </span>
                <span class="pouch-plaque-meta">
                  <strong class="pouch-plaque-name">${escapeHtml(row.def.name)}</strong>
                  <span class="pouch-plaque-sub">${escapeHtml(formatSongCurrency(row.price))}${ownedEntry && mode === 'buy' ? ` · 囊存${ownedEntry.qty}` : (mode === 'sell' && row.qty > 1 ? ` · 存${row.qty}` : '')}</span>
                </span>
              </button>
            `;
          }).join('')}
        </div>

        ${picked ? (() => {
          const rarity = RARITY_META[picked.def.rarity] || RARITY_META.common;
          const effects = formatTreasureEffectBadges(picked.def);
          const tasteZh = TASTE_LABELS_ZH[picked.def.tasteTag] || '雅器';
          const canAfford = purse >= picked.price;
          return `
            <div class="pouch-detail-panel rarity-${escapeHtml(rarity.tone)}">
              <div class="pouch-detail-head">
                <div class="pouch-detail-thumb">
                  <img src="${escapeHtml(picked.def.artSrc)}" alt="${escapeHtml(picked.def.name)}" />
                  <span class="pouch-thumb-seal">${escapeHtml(picked.def.sealChar)}</span>
                </div>
                <div class="pouch-detail-titlebox">
                  <div class="pouch-detail-name-row">
                    <strong>${escapeHtml(picked.def.name)}</strong>
                    <span class="pouch-rarity-tag tone-${escapeHtml(rarity.tone)}">${escapeHtml(rarity.label)}</span>
                    <span class="pouch-taste-tag">${escapeHtml(tasteZh)}</span>
                  </div>
                  <p class="pouch-detail-desc">${escapeHtml(picked.def.description || '')}</p>
                  ${effects.length ? `<div class="pouch-effect-line">${effects.map((e) => `<span class="pouch-fx-item"><span class="song-ornament-pip tone-gold" aria-hidden="true"></span>${escapeHtml(e)}</span>`).join('')}</div>` : ''}
                </div>
              </div>
              <div class="pouch-detail-actions">
                ${mode === 'buy'
                  ? `<button type="button" class="song-btn song-btn-gold" data-shop-buy="${escapeHtml(picked.itemId)}" ${canAfford ? '' : 'disabled'}>${canAfford ? `付 ${escapeHtml(formatSongCurrency(picked.price))} 收入锦囊` : `盘缠尚缺（需 ${escapeHtml(formatSongCurrency(picked.price))}）`}</button>`
                  : `<button type="button" class="song-btn song-btn-cinnabar" data-shop-sell="${escapeHtml(picked.itemId)}">以 ${escapeHtml(formatSongCurrency(picked.price))} 售予牙行</button>`}
              </div>
            </div>
          `;
        })() : ''}
      `}
    </div>
  `;

  return renderSongModalShellHtml({
    seal: '宝',
    title: '《宋坊名物铺》',
    subtitle: `随身盘缠：${formatSongCurrency(purse)} · 购宝可自用升级或按相性赠礼结交`,
    actionsHtml: '<button class="song-btn song-btn-sm" id="btn-modal-ok">离铺</button>',
    bodyHtml
  });
}

/**
 * 顶阶「亲爱 5/5 全亮」仪式弹卷：金印启封 · 获赠主人公札
 */
export function renderGoldenSealUnlockModalHtml(charObj, manifestIndex = null, ageContext = {}) {
  const ch = charObj || { id: 'hero', name: '无名豪杰', courtesy: '', unlockCardBio: '肝胆相照，生死与共。' };
  const bodyHtml = `
    <div class="golden-seal-stage">
      <div class="golden-seal-figure">
        ${renderAgeAwarePortraitHtml(ch, manifestIndex, 'portrait-img', ageContext)}
      </div>
      <div class="golden-seal-content">
        <div class="golden-seal-kicker">
          <span class="golden-chop-seal">金印启封</span>
          ${renderLampSealsHtml(5)}
        </div>
        <h3 class="golden-hero-name">${escapeHtml(ch.name)}${ch.courtesy ? `<small>字${escapeHtml(ch.courtesy)}</small>` : ''}</h3>
        <div class="golden-card-banner">获赠「${escapeHtml(ch.name)}」主人公札 · 情谊登顶「亲爱」</div>
        <p class="golden-hero-bio">「${escapeHtml(ch.unlockCardBio || '山河万里，唯君知我平生志。')}」</p>
        <div class="golden-unlock-tip">此札已永久铭入《群英宝鉴》，往后于《群雄自由行》择人画轴即可化身此人开局入世！</div>
      </div>
    </div>
  `;

  return renderSongModalShellHtml({
    seal: '印',
    title: '金印启封 · 主人公札',
    subtitle: '五灯全亮 · 永久铭入《群英宝鉴》',
    bodyHtml,
    footerHtml: '<button type="button" class="song-btn song-btn-gold" id="btn-modal-ok">珍藏入鉴</button>'
  });
}
