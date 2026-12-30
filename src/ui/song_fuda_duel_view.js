/**
 * SPEC-132: 全游戏唯一的「1v1 宋刻秘技札对决」复用舞台渲染器
 * - 差异化北宋牌画 + 压箱特技全屏奥义横卷切镜浮层（.skill-cutin-overlay）
 * - 决胜严格二分流（撤去残置死牌匣，仅保留剧情承接或收获展卷）：
 *   * resolutionMode === 'story' -> 剧情承接推进条（.duel-story-aftermath-bar）直连战后实景剧情
 *   * resolutionMode === 'spoils' -> 宋刻战果与收获展卷（.duel-spoils-showcase，实算 旧值➔新值 器物跃迁）
 */
import { CARD_BY_ID, DUEL_CARDS, UNIFIED_STANCES } from '../data/duel_cards_and_fields.js';
import { computePassiveDeterrence, settleDuelSpoils } from '../engine/duel_card_engine.js';
import { attachSilkFallbackHandlers, escapeHtml } from './asset_resolver.js';
import { renderAgeAwarePortraitHtml } from './song_ui_kit.js';

export function renderSingleFudaCardHtml(
  card,
  idx,
  { isSealed = false, isTrump = false, isUsed = false, isPicked = false, compact = false, disabledAll = false, hideCounterCrib = false, extraAttrs = '' } = {}
) {
  const stance = UNIFIED_STANCES[card.stanceTag] || UNIFIED_STANCES.fierce;
  const artSrc = card.artSrc || stance.artFallback;
  const isDisabled = disabledAll || isSealed || isUsed;
  const slotClass = compact ? '' : `fuda-slot-${idx}`;
  const isLongTitle = Array.from(String(card.name || '')).length >= 5;
  const stateClasses = [
    'song-fuda-card',
    compact ? 'compact-fuda' : '',
    slotClass,
    `stance-${escapeHtml(card.stanceTag)}`,
    isTrump ? 'is-trump' : '',
    isLongTitle ? 'is-long-title' : '',
    isSealed ? 'is-sealed' : '',
    isUsed ? 'is-used' : '',
    isPicked ? 'is-deck-picked' : ''
  ].filter(Boolean).join(' ');

  // SPEC-155: 三合牌底脚标全程保持统一「破守 / 破虚 / 破攻」口径，严禁第三合中途变卦；hideCounterCrib 控制顶部观札提示栏隐藏直白口诀
  const footerLabel = compact
    ? (isTrump ? `绝技 · ${escapeHtml(stance.counterWord)}` : `威 ${card.basePower} · ${escapeHtml(stance.counterWord)}`)
    : escapeHtml(stance.counterWord);

  return `
    <button
      type="button"
      class="${stateClasses}"
      data-fuda-card="${escapeHtml(card.id)}"
      data-stance="${escapeHtml(card.stanceTag)}"
      data-name="${escapeHtml(card.name)}"
      data-heavy="${isTrump ? '1' : '0'}"
      data-sealed="${isSealed ? '1' : '0'}"
      aria-disabled="${isDisabled ? 'true' : 'false'}"
      ${extraAttrs}
    >
      <img class="fuda-art-img" src="${escapeHtml(artSrc)}" alt="${escapeHtml(card.name)}" />
      <span class="fuda-ink-vignette"></span>
      <span class="fuda-inner-hairline"></span>
      <span class="fuda-title-strip">${escapeHtml(card.name)}</span>
      <span class="fuda-stance-chop stance-${escapeHtml(card.stanceTag)}">${escapeHtml(stance.chop)}</span>
      ${isTrump && !isUsed ? '<span class="fuda-trump-tag">绝</span>' : ''}
      ${isPicked ? '<span class="fuda-picked-seal">入匣</span>' : ''}
      ${isSealed ? '<span class="fuda-sealed-ribbon">未习</span>' : ''}
      ${isUsed ? '<span class="fuda-sealed-ribbon">已施</span>' : ''}
      <span class="fuda-footer-edge">${footerLabel}</span>
    </button>
  `;
}

/**
 * 触发压箱特技 / 拍案亮证 / 故交援护的全屏宋画奥义横卷切镜（Cut-in）
 */
export function triggerSkillCutInBanner(stageRoot, clashVisual = {}) {
  const host = stageRoot?.closest?.('.theatrical-stage') || stageRoot;
  const overlay = host?.querySelector?.('#skill-cutin-overlay') || (typeof document !== 'undefined' ? document.getElementById('skill-cutin-overlay') : null);
  if (!overlay || !clashVisual?.isSignature || !clashVisual?.cutInArtSrc) return;

  const toneClass = clashVisual.stanceTag === 'steady'
    ? 'tone-jade'
    : (clashVisual.stanceTag === 'feint' ? 'tone-gold' : 'tone-cinnabar');

  overlay.innerHTML = `
    <div class="skill-cutin-banner ${toneClass}">
      <img class="skill-cutin-art" src="${escapeHtml(clashVisual.cutInArtSrc)}" alt="${escapeHtml(clashVisual.moveName || '绝技')}" />
      <div class="skill-cutin-scrim"></div>
      <div class="skill-cutin-caption">
        <span class="skill-cutin-seal">${escapeHtml(clashVisual.cutInSeal || '绝技')}</span>
        <div class="skill-cutin-text">
          <div class="skill-cutin-title">${escapeHtml(clashVisual.moveName || '')}</div>
          ${clashVisual.cutInTagline ? `<div class="skill-cutin-sub">${escapeHtml(clashVisual.cutInTagline)}</div>` : ''}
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
  }, 1060);
}

export function renderSongFudaDuelStage(container, {
  gameState,
  session,
  manifestIndex,
  actions,
  isDevMode = false,
  isPrologueContext = false,
  leftPortraitOverrideSrc = null,
  leftFiercePortraitSrc = null
}) {
  const isMentorMode = Boolean(session?.mentorSteps);
  const currentStep = isMentorMode ? session.getCurrentMentorStep() : null;
  const exchange = isMentorMode ? (session.pendingExchange || null) : null;
  const latestFormalLog = !isMentorMode && session?.log?.length ? session.log[session.log.length - 1] : null;

  const backdropSrc = session?.field?.backdropSrc || './assets/scenes/scene_ezhou_camp.webp';
  const atmosphereMode = session?.field?.atmosphereMode || 'day_warm';
  const stageDomId = isPrologueContext ? 'zhoutong-clash-stage' : 'formal-clash-stage';

  // 空闲态
  if (!session) {
    const leverageList = (gameState.leverageBag || []).filter((c) => !c.consumed);
    container.innerHTML = `
      <div class="theatrical-stage stage-ink-fade-in grade-dusk-wall" data-atmosphere="day_warm">
        <img class="theatrical-backdrop-img" src="./assets/scenes/scene_ezhou_camp.webp" alt="阵前对决舞台" />
        <div class="theatrical-vignette"></div>
        <div class="clash-arena-stage" id="${stageDomId}">
          <div class="clash-top-banner">
            <strong class="clash-scene-title">阵前对决</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="song-btn song-btn-cinnabar song-btn-sm" data-duel-start="drill_spar">校场演武切磋</button>
              <button class="song-btn song-btn-gold song-btn-sm" data-duel-start="debate_qin">紫宸殿论政 · 秦桧</button>
              <button class="song-btn song-btn-sm" data-duel-back="1">返回城中</button>
            </div>
          </div>
          <div class="duel-lobby-theatrical">
            <span class="cinnabar-seal duel-lobby-seal">宋刻秘技札</span>
            <h3 class="duel-lobby-title">择一对手，以攻守虚三势定胜负</h3>
            <p class="duel-lobby-sub">怀中实证把柄：${leverageList.length} 件</p>
          </div>
        </div>
      </div>
    `;
    container.querySelectorAll('[data-duel-start]').forEach((b) => {
      b.addEventListener('click', () => actions.startDuelPreset?.(b.dataset.duelStart));
    });
    container.querySelector('[data-duel-back]')?.addEventListener('click', () => {
      if (typeof actions.exitDuel === 'function') actions.exitDuel();
      else actions.switchStage?.('settlement');
    });
    return;
  }

  const SPECIAL_OPPONENT_PORTRAITS = {
    county_bailiff: './assets/portraits/archetypes/arch_inquisitor_spymaster.webp',
    jin_scout_captain: './assets/portraits/archetypes/arch_frontier_marshal.webp',
    geng_nanzhong: './assets/portraits/archetypes/arch_civil_minister.webp'
  };
  const playerChar = gameState.roster.characters[session.player.id] || { id: session.player.id, name: session.player.name };
  const oppChar = gameState.roster.characters[session.opponent.id] || {
    id: session.opponent.id,
    name: session.opponent.name,
    portraitId: session.opponent.portraitId || 'arch_frontier_marshal'
  };
  const passive = !isMentorMode ? computePassiveDeterrence(session.leverageCards, session.opponent.id) : null;
  const matchingLeverage = !isMentorMode
    ? (session.leverageCards || []).filter((c) => !c.consumed && c.targetId === session.opponent.id)
    : [];

  const duelAgeCtx = {
    year: gameState?.world?.year,
    scenarioId: gameState?.scenarioId,
    careerTier: gameState?.careerTier
  };
  const useFierceLeft = Boolean(leftFiercePortraitSrc && ((exchange && exchange.countered) || (latestFormalLog && latestFormalLog.countered)));
  const leftPortraitHtml = leftPortraitOverrideSrc
    ? `<img class="fighter-portrait-img" src="${escapeHtml(useFierceLeft ? leftFiercePortraitSrc : leftPortraitOverrideSrc)}" alt="${escapeHtml(session.player.name)}" />`
    : renderAgeAwarePortraitHtml(playerChar, manifestIndex, 'fighter-portrait-img', duelAgeCtx);
  const specialOppSrc = SPECIAL_OPPONENT_PORTRAITS[session.opponent.id];
  const rightPortraitHtml = specialOppSrc
    ? `<img class="fighter-portrait-img" src="${escapeHtml(specialOppSrc)}" alt="${escapeHtml(session.opponent.name)}" />`
    : renderAgeAwarePortraitHtml(oppChar, manifestIndex, 'fighter-portrait-img', duelAgeCtx);

  const activeTelegraph = typeof session.getActiveTelegraph === 'function'
    ? session.getActiveTelegraph()
    : null;
  const oppTelegraphStance = activeTelegraph?.stanceTag || null;
  const oppTelegraphMoveName = activeTelegraph?.moveName || '';

  const leftFighterClass = exchange
    ? (exchange.countered ? 'fighter-exchange-win' : 'fighter-exchange-miss')
    : 'actor-breathe';
  const rightFighterClass = exchange
    ? (exchange.countered ? 'fighter-exchange-recoil' : 'fighter-exchange-parry')
    : (oppTelegraphStance ? `fighter-telegraph-${oppTelegraphStance}` : 'actor-breathe');

  const topRightHtml = isMentorMode
    ? `
      <div class="clash-round-pips">
        ${session.mentorSteps.map((st) => {
          const activeNum = exchange ? exchange.stepNumber : (currentStep?.stepNumber || 1);
          const done = session.mentorStepIndex >= st.stepNumber && (!exchange || exchange.stepNumber !== st.stepNumber);
          return `<span class="round-pip ${done ? 'done' : activeNum === st.stepNumber ? 'current' : ''}">第${['一', '二', '三'][st.stepNumber - 1]}合</span>`;
        }).join('')}
      </div>
    `
    : `
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        ${session.status === 'active' ? `<button class="song-btn song-btn-sm" data-duel-deck="1">整备牌匣</button>` : ''}
        ${isDevMode ? `
          <button class="song-btn song-btn-cinnabar song-btn-sm" data-duel-start="martial_ice">雪夜黄河 · 完颜宗弼</button>
          <button class="song-btn song-btn-gold song-btn-sm" data-duel-start="debate_qin">紫宸殿 · 秦桧</button>
        ` : ''}
        ${session.status === 'active' ? `<button class="song-btn song-btn-sm" data-duel-back="1">返回城中</button>` : ''}
      </div>
    `;

  let centerZoneHtml = '';
  const fmtSignedDelta = (n) => (Number.isFinite(n) && n !== 0 ? (n > 0 ? `+${n}` : `${n}`) : '');
  const activeDeltaLog = exchange || latestFormalLog || null;
  const leftDeltaResolve = activeDeltaLog
    ? (Number.isFinite(activeDeltaLog.playerResolveDelta)
      ? fmtSignedDelta(activeDeltaLog.playerResolveDelta)
      : (activeDeltaLog.damageToPlayer ? `-${activeDeltaLog.damageToPlayer}` : ''))
    : '';
  const leftDeltaPosture = activeDeltaLog && Number.isFinite(activeDeltaLog.playerPostureDelta)
    ? fmtSignedDelta(activeDeltaLog.playerPostureDelta)
    : '';
  const rightDeltaResolve = activeDeltaLog
    ? (Number.isFinite(activeDeltaLog.opponentResolveDelta)
      ? fmtSignedDelta(activeDeltaLog.opponentResolveDelta)
      : (activeDeltaLog.damageToOpponent ? `-${activeDeltaLog.damageToOpponent}` : ''))
    : '';
  const rightDeltaPosture = activeDeltaLog && Number.isFinite(activeDeltaLog.opponentPostureDelta)
    ? fmtSignedDelta(activeDeltaLog.opponentPostureDelta)
    : '';

  if (isMentorMode) {
    if (exchange) {
      const taughtCard = exchange.signatureTaughtCardId ? CARD_BY_ID[exchange.signatureTaughtCardId] : null;
      if (taughtCard) {
        const taughtStance = UNIFIED_STANCES[taughtCard.stanceTag] || UNIFIED_STANCES.fierce;
        centerZoneHtml = `
          <div class="mentor-trump-bestowal-showcase stage-ink-fade-in" aria-label="师门亲传绝技">
            <div class="bestowal-card-mount">
              ${renderSingleFudaCardHtml(taughtCard, 0, { isTrump: true, disabledAll: true })}
            </div>
            <div class="bestowal-meta-col">
              <span class="ink-clash-verdict-seal win">师门绝技亲传</span>
              <strong class="bestowal-skill-title">《${escapeHtml(taughtCard.name)}》</strong>
              <p class="bestowal-skill-effect">${escapeHtml(taughtStance.label)}（${escapeHtml(taughtStance.counterWord)}）绝技 · 威 ${taughtCard.basePower} · 盘龙抖杆直破铁壁重防</p>
              <span class="bestowal-equip-hint">已装入压箱牌匣，留待破「铁壁固守」一举施放</span>
            </div>
          </div>
        `;
      } else {
        const verdictText = exchange.lessonSetback ? '受挫悟势' : (exchange.countered ? '破招' : '失势');
        const verbText = exchange.lessonSetback ? '被荡于' : (exchange.countered ? '破' : '落入');
        centerZoneHtml = `
          <div class="spar-exchange-plaque ink-clash-stamp ${exchange.countered ? 'is-counter' : 'is-miss'}">
            <div class="ink-clash-verdict-seal ${exchange.countered ? 'win' : 'miss'}">${verdictText}</div>
            <div class="spar-exchange-matchup">
              <span>${escapeHtml(exchange.playerCard)}</span>
              <span class="spar-exchange-verb ${exchange.countered ? 'win' : 'miss'}">${verbText}</span>
              <span>${escapeHtml(exchange.opponentCard)}</span>
            </div>
            ${exchange.lessonSetback
              ? `<div class="ink-clash-gain">悟得「立定」「虚晃」</div>`
              : (exchange.countered ? `<div class="ink-clash-gain">武艺 +3</div>` : '')}
          </div>
        `;
      }
    } else if (currentStep) {
      const oCard = CARD_BY_ID[currentStep.opponentCardId];
      const oStance = UNIFIED_STANCES[oCard?.stanceTag] || UNIFIED_STANCES.feint;
      centerZoneHtml = `
        <div class="master-stance-callout is-anchored-right stance-${escapeHtml(oStance.tag)}">
          <div class="master-stance-head">
            <span class="master-stance-who">${escapeHtml(session.opponent.name)}起势</span>
            <span class="martial-card-seal stance-${escapeHtml(oStance.tag)}">${escapeHtml(oStance.label)}</span>
            <span class="master-stance-move">${escapeHtml(currentStep.opponentMoveName || oCard?.name || '')}</span>
          </div>
          <p class="master-stance-line">${escapeHtml(currentStep.telegraphText)}</p>
        </div>
      `;
    }
  } else if (session.status === 'finished') {
    const spoils = settleDuelSpoils(gameState, session);
    const isStoryMode = session.resolutionMode === 'story';
    const focusCards = [];
    if (spoils?.lootItems?.length) {
      const it = spoils.lootItems[0];
      focusCards.push(`
        <div class="spoils-focus-card is-loot rarity-${escapeHtml(it.rarity || 'fine')}">
          <span class="spoils-loot-thumb">
            <img src="${escapeHtml(it.artSrc)}" alt="${escapeHtml(it.name)}" />
            <span class="spoils-loot-seal">${escapeHtml(it.sealChar || '宝')}</span>
          </span>
          <div class="spoils-focus-text">
            <strong>${escapeHtml(it.name)}</strong>
            <span>已入随身锦囊</span>
          </div>
        </div>
      `);
    }
    if (spoils?.unlockNotes?.length && focusCards.length < 3) {
      focusCards.push(`
        <div class="spoils-focus-card is-unlock tone-cinnabar">
          <span class="spoils-focus-seal">绝</span>
          <div class="spoils-focus-text">
            <strong>${escapeHtml(spoils.unlockNotes[0])}</strong>
            <span>实战顿悟新招</span>
          </div>
        </div>
      `);
    }
    for (const tr of (spoils?.transitions || [])) {
      if (focusCards.length >= 3) break;
      focusCards.push(`
        <div class="spoils-focus-card is-stat tone-${escapeHtml(tr.tone || 'gold')}">
          <span class="spoils-focus-label">${escapeHtml(tr.label)}</span>
          <span class="spoils-chip-values">
            <em>${escapeHtml(tr.before)}</em>
            <span class="spoils-arrow">➔</span>
            <strong>${escapeHtml(tr.after)}</strong>
          </span>
        </div>
      `);
    }

    centerZoneHtml = `
      <div class="duel-spoils-center-stage stage-ink-fade-in">
        <div class="duel-spoils-showcase is-centered ${isStoryMode ? 'duel-story-aftermath-bar is-story-spoils' : ''}">
          <div class="spoils-center-header">
            <span class="duel-aftermath-seal ${spoils.won ? 'is-win' : 'is-loss'}">${escapeHtml(spoils.verdictSeal)}</span>
            <strong class="spoils-verdict-title">${escapeHtml(spoils.verdictTitle)}</strong>
          </div>
          <div class="spoils-focus-grid">
            ${focusCards.join('')}
          </div>
          <div class="spoils-center-actions">
            <button type="button" class="song-btn song-btn-gold" data-duel-finish="1">${escapeHtml(spoils.exitLabel)}</button>
          </div>
        </div>
      </div>
    `;
  } else {
    centerZoneHtml = `
      <div class="formal-duel-center">
        <div class="formal-field-note">${escapeHtml(session.field.description)}</div>
        ${latestFormalLog ? `
          <div class="spar-exchange-plaque ink-clash-stamp formal-log-plaque ${latestFormalLog.countered ? 'is-counter' : 'is-miss'}">
            <div class="spar-exchange-matchup">${escapeHtml(latestFormalLog.summary)}</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  const unlockedSet = new Set(session.getUnlockedCardIds());
  const hideCribNow = Boolean(isMentorMode && currentStep?.hideCounterCrib);
  const defaultInspectHtml = isMentorMode
    ? (hideCribNow
      ? `<span class="fuda-inspect-idle">悬停秘技札体察招意，可施放新学师门绝技一举破关</span>`
      : `<span class="fuda-inspect-idle">猛攻破稳守 · 稳守破虚招 · 虚招破猛攻 — 悬停任意秘技札细观招效</span>`)
    : `<span class="fuda-inspect-idle">猛攻破稳守 · 稳守破虚招 · 虚招破猛攻 — 悬停秘技札观招效，点击出札迎敌</span>`;

  let bottomDeckHtml = '';
  if (isMentorMode && exchange) {
    const taughtCard = exchange.signatureTaughtCardId ? CARD_BY_ID[exchange.signatureTaughtCardId] : null;
    const continueLabel = taughtCard
      ? `拜领绝技《${taughtCard.name}》入匣`
      : exchange.lessonSetback
        ? '领悟三势 · 续试第二合'
        : (exchange.retryRequired ? '沉腰再拆这一合' : (exchange.completed ? '收枪拜谢恩师' : '继续下一合'));
    bottomDeckHtml = `
      <div class="theatrical-subtitle-bar dialogue-scroll-panel spar-verdict-bar">
        <div class="dialogue-scroll-box from-right">
          <div class="subtitle-speaker-row speaker-align-right">
            <span class="subtitle-speaker">${escapeHtml(session.opponent.name)}</span>
            <span class="subtitle-speaker-rule"></span>
          </div>
          <p class="subtitle-text spoken-dialogue-text">${escapeHtml(exchange.coachLine || '')}</p>
          <div class="beat-advance-cue align-right">
            <span class="beat-cue-diamond"></span>
            <button class="spar-continue-btn" id="btn-spar-continue">${escapeHtml(continueLabel)}</button>
          </div>
        </div>
      </div>
    `;
  } else if (isMentorMode) {
    const cards = session.player.deck.regular.map((cid) => CARD_BY_ID[cid]).filter(Boolean);
    const mentorTrumps = (session.player.deck.trump || []).map((cid) => CARD_BY_ID[cid]).filter(Boolean);
    bottomDeckHtml = `
      <div class="spar-deck-footer fuda-deck-footer">
        <div class="fuda-inspect-bar" id="fuda-inspect-bar" aria-live="polite">${defaultInspectHtml}</div>
        <div class="clash-fan-dock martial-fan-arc fuda-fan-row">
          ${cards.map((card, idx) => renderSingleFudaCardHtml(card, idx, {
            isSealed: !unlockedSet.has(card.id),
            hideCounterCrib: hideCribNow,
            compact: false,
            disabledAll: session.status !== 'active'
          })).join('')}
          ${mentorTrumps.map((card, idx) => renderSingleFudaCardHtml(card, cards.length + idx, {
            isTrump: true,
            isUsed: session.player.usedTrumps.has(card.id),
            hideCounterCrib: hideCribNow,
            compact: false,
            disabledAll: session.status !== 'active'
          })).join('')}
        </div>
      </div>
    `;
  } else if (session.status === 'finished') {
    bottomDeckHtml = '';
  } else {
    const regCards = session.player.deck.regular.map((cid) => CARD_BY_ID[cid] || DUEL_CARDS[0]);
    const trpCards = (session.player.deck.trump || []).map((cid) => CARD_BY_ID[cid]).filter(Boolean);
    bottomDeckHtml = `
      <div class="spar-deck-footer formal-fuda-console">
        <div class="formal-inspect-toolbar">
          <div class="fuda-inspect-bar" id="fuda-inspect-bar" aria-live="polite">${defaultInspectHtml}</div>
          <div class="formal-special-actions">
            ${matchingLeverage.map((ev) => `
              <button class="song-btn song-btn-cinnabar song-btn-sm" data-play-lev="${escapeHtml(ev.id)}">
                拍案亮证：${escapeHtml(ev.evidenceText.slice(0, 12))}…
              </button>
            `).join('')}
            ${(session.favorCards || []).filter((f) => !f.consumed).map((f) => `
              <button class="song-btn song-btn-gold song-btn-sm" data-play-fav="${escapeHtml(f.id)}">
                ${escapeHtml(f.label)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="formal-fuda-tray">
          <div class="formal-fuda-group">
            ${regCards.map((card, idx) => renderSingleFudaCardHtml(card, idx, {
              compact: true,
              disabledAll: false
            })).join('')}
          </div>
          ${trpCards.length ? `
            <div class="formal-fuda-divider"></div>
            <div class="formal-fuda-group trump-group">
              ${trpCards.map((card, idx) => renderSingleFudaCardHtml(card, idx, {
                isTrump: true,
                isUsed: session.player.usedTrumps.has(card.id),
                compact: true,
                disabledAll: false
              })).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="theatrical-stage stage-ink-fade-in ${exchange ? 'stage-click-advance' : ''} ${isMentorMode ? 'grade-frost-arena' : 'grade-dusk-wall'}" data-atmosphere="${escapeHtml(atmosphereMode)}" data-spar-phase="${exchange ? 'exchange' : 'ready'}">
      <img class="theatrical-backdrop-img" src="${escapeHtml(backdropSrc)}" alt="${escapeHtml(session.title)}" />
      <div class="theatrical-vignette"></div>
      <canvas id="vfx-clash-canvas" class="vfx-clash-canvas"></canvas>
      <div class="skill-cutin-overlay" id="skill-cutin-overlay" aria-hidden="true"></div>
      ${isPrologueContext ? `
        <div class="prologue-skip-bar">
          <button class="ink-skip-link" id="btn-skip-prologue">略过序章</button>
        </div>
      ` : ''}

      <div class="clash-arena-stage ${session.status === 'finished' ? 'is-duel-finished' : ''}" id="${stageDomId}">

        <div class="clash-top-banner">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong class="clash-scene-title">${escapeHtml(session.title)}</strong>
            ${!isMentorMode ? `<span class="duel-field-pill">${escapeHtml(session.field.name)}</span>` : ''}
            ${passive?.activeCount ? `<span class="tag-pill hero-pill-cinnabar">暗证震慑 -${passive.posturePenalty}</span>` : ''}
          </div>
          ${topRightHtml}
        </div>

        <div class="clash-fighters-stage spar-live-stage">
          <div class="fighter-column fighter-left ${leftFighterClass}" id="${isPrologueContext ? 'fighter-left' : 'duel-fighter-left'}">
            <div class="fighter-portrait-frame left-frame ${isMentorMode ? '' : 'compact-duel-frame'}">
              ${leftPortraitHtml}
              <div class="fighter-aura left-aura"></div>
            </div>
            <div class="spar-meter-strip left-meters">
              ${!isMentorMode ? `<div class="spar-meter-name">${escapeHtml(session.player.name)}</div>` : ''}
              <div class="spar-meter-row">
                <span class="spar-meter-label">气势</span>
                <div class="spar-meter-track"><div class="spar-meter-fill resolve-left" style="width:${Math.min(100, Math.round((session.player.resolve / (session.player.maxResolve || 100)) * 100))}%"></div></div>
                <span class="spar-meter-val">${session.player.resolve}${leftDeltaResolve ? `<em class="spar-meter-delta ${leftDeltaResolve.startsWith('+') ? 'is-gain' : 'is-loss'}">${leftDeltaResolve}</em>` : ''}</span>
              </div>
              <div class="spar-meter-row">
                <span class="spar-meter-label">架势</span>
                <div class="spar-meter-track"><div class="spar-meter-fill posture" style="width:${session.player.posture}%"></div></div>
                <span class="spar-meter-val">${session.player.posture}${leftDeltaPosture ? `<em class="spar-meter-delta ${leftDeltaPosture.startsWith('+') ? 'is-gain' : 'is-loss'}">${leftDeltaPosture}</em>` : ''}</span>
              </div>
            </div>
          </div>

          <div class="clash-center-zone ${isMentorMode ? 'spar-center-zone' : 'formal-center-zone'}">
            ${centerZoneHtml}
          </div>

          <div class="fighter-column fighter-right ${rightFighterClass}" id="${isPrologueContext ? 'fighter-right' : 'duel-fighter-right'}">
            <div class="fighter-portrait-frame right-frame ${isMentorMode ? '' : 'compact-duel-frame'}">
              ${rightPortraitHtml}
              <div class="fighter-aura right-aura"></div>
            </div>
            <div class="spar-meter-strip right-meters">
              ${!isMentorMode ? `<div class="spar-meter-name">${escapeHtml(session.opponent.name)}</div>` : ''}
              <div class="spar-meter-row">
                <span class="spar-meter-label">气势</span>
                <div class="spar-meter-track"><div class="spar-meter-fill resolve-right" style="width:${Math.min(100, Math.round((session.opponent.resolve / (session.opponent.maxResolve || 100)) * 100))}%"></div></div>
                <span class="spar-meter-val">${session.opponent.resolve}${rightDeltaResolve ? `<em class="spar-meter-delta ${rightDeltaResolve.startsWith('+') ? 'is-gain' : 'is-loss'}">${rightDeltaResolve}</em>` : ''}</span>
              </div>
              <div class="spar-meter-row">
                <span class="spar-meter-label">架势</span>
                <div class="spar-meter-track"><div class="spar-meter-fill posture" style="width:${session.opponent.posture}%"></div></div>
                <span class="spar-meter-val">${session.opponent.posture}${rightDeltaPosture ? `<em class="spar-meter-delta ${rightDeltaPosture.startsWith('+') ? 'is-gain' : 'is-loss'}">${rightDeltaPosture}</em>` : ''}</span>
              </div>
            </div>
          </div>
        </div>

        ${bottomDeckHtml}
      </div>
    </div>
  `;

  attachSilkFallbackHandlers(container);

  container.querySelector('#btn-skip-prologue')?.addEventListener('click', (e) => {
    e.stopPropagation();
    actions.skipPrologue?.();
  });
  container.querySelector('[data-duel-deck]')?.addEventListener('click', () => actions.openDeckBuilder?.());
  container.querySelectorAll('[data-duel-start]').forEach((b) => {
    b.addEventListener('click', () => actions.startDuelPreset?.(b.dataset.duelStart));
  });
  container.querySelector('[data-duel-back]')?.addEventListener('click', () => {
    if (typeof actions.exitDuel === 'function') actions.exitDuel();
    else actions.switchStage?.('settlement');
  });
  container.querySelector('[data-duel-finish]')?.addEventListener('click', () => actions.finishDuel?.());

  if (isMentorMode && exchange) {
    container.querySelector('#btn-spar-continue')?.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.continueMentorExchange?.();
    });
    container.querySelector('.theatrical-stage')?.addEventListener('click', (e) => {
      if (e.target?.closest?.('#btn-skip-prologue')) return;
      actions.continueMentorExchange?.();
    });
  } else if (session.status === 'active') {
    const inspectBar = container.querySelector('#fuda-inspect-bar');
    const showCardInspect = (cardId, isSealed) => {
      if (!inspectBar) return;
      const c = CARD_BY_ID[cardId];
      if (!c) {
        inspectBar.innerHTML = defaultInspectHtml;
        inspectBar.classList.remove('is-inspecting');
        return;
      }
      const st = UNIFIED_STANCES[c.stanceTag] || UNIFIED_STANCES.fierce;
      const sealNote = isSealed ? `<span class="fuda-sealed-note">尚未习得 · 暂不可出札</span>` : '';
      const sigTag = c.isSignature ? `<span class="fuda-sig-note">压箱绝技 · 专属奥义</span>` : '';
      const statNote = !isMentorMode ? `<span class="fuda-stat-note">威 ${c.basePower} · 破势 ${c.postureDamage}</span>` : '';
      inspectBar.classList.add('is-inspecting');
      inspectBar.innerHTML = `
        <span class="fuda-inspect-badge stance-${escapeHtml(c.stanceTag)}">${escapeHtml(c.name)} · ${escapeHtml(st.label)}</span>
        <span class="fuda-inspect-desc">${escapeHtml(c.roleSummary || '')}</span>
        ${sigTag}
        ${statNote}
        ${sealNote}
      `;
    };

    container.querySelectorAll('[data-fuda-card]').forEach((btn) => {
      const cid = btn.dataset.fudaCard;
      const isSealed = btn.dataset.sealed === '1';
      btn.addEventListener('mouseenter', () => showCardInspect(cid, isSealed));
      btn.addEventListener('focus', () => showCardInspect(cid, isSealed));
      btn.addEventListener('mouseleave', () => showCardInspect(null, false));
      btn.addEventListener('blur', () => showCardInspect(null, false));
      btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-disabled') === 'true') return;
        actions.playDuelMove?.(
          { cardId: cid },
          { stanceTag: btn.dataset.stance, moveName: btn.dataset.name, heavyImpact: btn.dataset.heavy === '1' }
        );
      });
    });

    container.querySelectorAll('[data-play-lev]').forEach((b) => {
      b.addEventListener('click', () => actions.playDuelMove?.(
        { leverageCardId: b.dataset.playLev },
        { stanceTag: 'fierce', moveName: '铁证如山', heavyImpact: true }
      ));
    });
    container.querySelectorAll('[data-play-fav]').forEach((b) => {
      b.addEventListener('click', () => actions.playDuelMove?.(
        { favorCardId: b.dataset.playFav },
        { stanceTag: 'steady', moveName: '故交援护', heavyImpact: true }
      ));
    });
  }

  const vfxCanvas = container.querySelector('#vfx-clash-canvas');
  if (vfxCanvas && actions.mountStageVfx) {
    actions.mountStageVfx(vfxCanvas, atmosphereMode);
    if (oppTelegraphStance && actions.triggerStanceTelegraph) {
      actions.triggerStanceTelegraph({
        side: 'right',
        stanceTag: oppTelegraphStance,
        moveName: oppTelegraphMoveName
      });
    }
  }
}
