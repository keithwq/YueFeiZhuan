/**
 * SPEC-120 / SPEC-135 / SPEC-137 / SPEC-138:
 * - 「山河立志谱」两步一屏一事重塑（第一屏「择世画卷」-> 第二屏「择人聚光舞台」，彻底废除 30 框双栏网格与 7 根进度条）
 * - 五槽位宋刻《行旅卷宗簿》、极简名签版《群英宝鉴》与真 2:3 竖版水墨《秘技牌匣整备台》
 * - 入世首幕无框立绘四通道剧场（宗泽授阵图 & 各主角入世首幕）
 */
import { CHRONICLE_CHARACTERS, SCENARIO_DEFS, SKILL_LABEL_EIGHT_ZH } from '../data/chronicle_characters.js';
import { DUEL_CARDS, UNIFIED_STANCES } from '../data/duel_cards_and_fields.js';
import {
  TASTE_LABELS_ZH,
  evaluateCharacterCompatibility,
  getRelationTierMeta,
  resolveCharacterFavoriteTastes,
  resolveRelationTierFromPoints
} from '../data/song_treasures_and_affinity.js';
import { APTITUDE_FOCUSES } from '../engine/character_career_and_ledger.js';
import { TAIKOU_INTRO_REEL_BEATS } from '../engine/induction_cutscenes.js';
import { ERA_PROGRESSION_SCROLLS, getCharacterCardProgress } from '../engine/meta_profile_store.js';
import {
  attachSilkFallbackHandlers,
  escapeHtml,
  renderPortraitHtml,
  SKILL_LABEL_ZH
} from './asset_resolver.js';
import { renderLampSealsHtml } from './pouch_and_gift_view.js';
import { renderSingleFudaCardHtml } from './song_fuda_duel_view.js';
import {
  clearBeatTypewriter,
  finishActiveTypewriter,
  startBeatTypewriter
} from './prologue_story_view.js';
import {
  renderAgeAwarePortraitHtml,
  renderSongChoiceRibbonGroupHtml,
  renderSongModalShellHtml,
  renderSongPlaquePickerHtml
} from './song_ui_kit.js';

let taikouIntroTimer = null;

export function clearTaikouIntroTimer() {
  if (taikouIntroTimer) {
    clearTimeout(taikouIntroTimer);
    taikouIntroTimer = null;
  }
}

export function renderTaikouIntroReel(container, actions, beatIndex = 0) {
  clearTaikouIntroTimer();
  const safeIdx = Math.max(0, Math.min(TAIKOU_INTRO_REEL_BEATS.length - 1, Number(beatIndex) || 0));
  const beat = TAIKOU_INTRO_REEL_BEATS[safeIdx];

  container.innerHTML = `
    <div class="intro-reel-stage intro-film-fade" data-intro-index="${safeIdx}">
      <img class="intro-film-backdrop ${escapeHtml(beat.panClass)}" src="${escapeHtml(beat.backdropSrc)}" alt="大宋山河立志长卷" />
      <div class="intro-film-letterbox"></div>
      <div class="prologue-skip-bar">
        <button class="ink-skip-link" id="btn-skip-intro">跳过片头</button>
      </div>
      <div class="intro-film-subtitle-dock">
        <span class="intro-film-seal">${escapeHtml(beat.seal)}</span>
        <p class="intro-reel-line" id="intro-type-line">${escapeHtml(beat.text)}</p>
        <div class="intro-progress-dots">
          ${TAIKOU_INTRO_REEL_BEATS.map((_, i) => `<span class="intro-dot ${i === safeIdx ? 'active' : i < safeIdx ? 'done' : ''}"></span>`).join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-skip-intro')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTaikouIntroTimer();
    actions.skipIntro();
  });

  container.querySelector('.intro-reel-stage')?.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    clearTaikouIntroTimer();
    actions.advanceIntro();
  });

  taikouIntroTimer = setTimeout(() => {
    taikouIntroTimer = null;
    actions.advanceIntro();
  }, Math.max(3400, Number(beat.durationMs) || 3600));
}

export const ASPIRATION_LABELS_ZH = Object.freeze({
  northern_expedition: '誓死北伐',
  protect_people: '保境恤民',
  appease_peace: '苟安主和',
  wealth_power: '逐利慕权',
  chivalrous_freedom: '快意恩仇'
});

export const ORIGIN_LABELS_ZH = Object.freeze({
  scholar_general: '将门儒生',
  merchant_tycoon: '江南商魁',
  jianghu_hero: '太行豪侠'
});

export const CUSTOM_PORTRAIT_ARCHETYPES = Object.freeze([
  { id: 'arch_noble_scholar_lady', label: '名门才媛', src: './assets/portraits/archetypes/arch_noble_scholar_lady.webp' },
  { id: 'arch_frontier_marshal', label: '边关良将', src: './assets/portraits/archetypes/arch_frontier_marshal.webp' },
  { id: 'arch_literary_master', label: '风雅词宗', src: './assets/portraits/archetypes/arch_literary_master.webp' },
  { id: 'arch_merchant_tycoon', label: '市舶巨贾', src: './assets/portraits/archetypes/arch_merchant_tycoon.webp' },
  { id: 'arch_greenwood_overlord', label: '绿林寨主', src: './assets/portraits/archetypes/arch_greenwood_overlord.webp' },
  { id: 'arch_medical_saint', label: '悬壶医者', src: './assets/portraits/archetypes/arch_medical_saint.webp' }
]);

const STARTER_HOME_NODES_BY_ERA = Object.freeze({
  '1126_jingkang': [
    { id: 'kaifeng', name: '汴京' },
    { id: 'xiangzhou', name: '相州' },
    { id: 'taihang_camp', name: '太行寨' },
    { id: 'xuyi_market', name: '盱眙津' },
    { id: 'linan', name: '杭州' }
  ],
  '1134_shaoxing': [
    { id: 'linan', name: '临安' },
    { id: 'ezhou', name: '鄂州' },
    { id: 'xuyi_market', name: '盱眙' },
    { id: 'huangtiandang', name: '黄天荡' },
    { id: 'taihang_camp', name: '太行寨' }
  ]
});

const ERA_SCROLL_PAINTINGS = Object.freeze({
  '1126_jingkang': './assets/scenes/scene_ezhou_camp.webp',
  '1134_shaoxing': './assets/events/evt_huangtiandang.webp',
  '1130_jianyan': './assets/scenes/scene_xuyi_reed_ferry.webp',
  '1140_yancheng': './assets/map/tac_bg_frozen_river_hd.jpg',
  'all_stars_qianli': './assets/scenes/scene_fanlou_pavilion.webp'
});

function pickTopThreeTalents(skills = {}) {
  return Object.entries(skills)
    .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
    .slice(0, 3)
    .map(([k, v]) => ({
      label: SKILL_LABEL_EIGHT_ZH[k] || SKILL_LABEL_ZH[k] || k,
      value: v
    }));
}

/**
 * 全屏太阁式「立志入世长卷」—— 严格「一屏一事、分层渐进」：
 * - step === 'era'：只展示立轴时代画卷与全屏时代宋画，点击即入择人屏
 * - step === 'hero'：只展示单人聚光大立绘、平生志与前三绝艺题字 + 底部单行群英画轴
 */
export function renderInductionScrollView(container, indState, manifestIndex, actions) {
  const {
    scenarioId,
    tabMode,
    selectedHeroId,
    aptitudeFocus,
    yueStartMode,
    companionGuide,
    customDraft,
    metaProfile,
    playableHeroes,
    worldNodesById
  } = indState;

  const activeStep = indState.step || (tabMode === 'custom' ? 'hero' : 'era');
  const unlockedCount = metaProfile?.unlockedCards?.length || 8;
  const scDef = SCENARIO_DEFS[scenarioId] || SCENARIO_DEFS['1126_jingkang'];
  const eraBackdrop = ERA_SCROLL_PAINTINGS[scenarioId] || './assets/scenes/scene_ezhou_camp.webp';

  // ==================== 第一屏：择世画卷（一屏只选时代） ====================
  if (activeStep === 'era') {
    container.innerHTML = `
      <div class="induction-scroll-stage step-era-stage">
        <img class="induction-full-backdrop" src="${escapeHtml(eraBackdrop)}" alt="两宋时代长卷" />
        <div class="induction-ink-vignette"></div>

        <header class="induction-minimal-head">
          <div class="induction-minimal-title">
            <span class="cinnabar-seal song-plaque-seal">行</span>
            <span>群雄自由行 · 择一时代踏入十五城江山</span>
          </div>
          <div class="induction-top-btns">
            <button class="ink-skip-link" id="btn-ind-open-compendium">群英宝鉴 · ${unlockedCount}</button>
            <button class="ink-skip-link" id="btn-ind-back-title">返回标题</button>
          </div>
        </header>

        <div class="era-vertical-gallery" role="region" aria-label="时代画卷择定">
          ${ERA_PROGRESSION_SCROLLS.map((era) => {
            const isSel = era.id === scenarioId;
            const artSrc = ERA_SCROLL_PAINTINGS[era.id] || './assets/scenes/scene_fanlou_pavilion.webp';
            const shortLine = String(era.tagline || '').split(/[；。]/)[0];
            return `
              <button
                type="button"
                class="era-hanging-scroll ${isSel ? 'selected' : ''} ${era.playableNow ? 'is-playable' : 'is-sealed'}"
                ${era.playableNow ? `data-ind-era="${escapeHtml(era.id)}"` : 'disabled'}
              >
                <img class="era-scroll-art" src="${escapeHtml(artSrc)}" alt="${escapeHtml(era.title)}" />
                <span class="era-scroll-shade"></span>
                <span class="era-hanging-seal">${escapeHtml(era.seal)}</span>
                <strong class="era-hanging-title">${escapeHtml(era.title.replace('·', ' '))}</strong>
                <span class="era-hanging-note">
                  ${era.playableNow ? escapeHtml(shortLine) : `集满 ${era.requiredCards} 札启封`}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelector('#btn-ind-back-title')?.addEventListener('click', () => actions.backToTitle?.());
    container.querySelector('#btn-ind-open-compendium')?.addEventListener('click', () => actions.openCompendium?.());
    container.querySelectorAll('[data-ind-era]').forEach((btn) => {
      btn.addEventListener('click', () => actions.selectEra?.(btn.dataset.indEra));
    });
    return;
  }

  // ==================== 第二屏：择人入局（一屏只聚焦一人，同步展示未满阶收藏卡点亮进度） ====================
  const eraRosterList = Array.isArray(indState.eraRoster) && indState.eraRoster.length > 0
    ? indState.eraRoster
    : (playableHeroes || []).map((h) => ({ ...h, unlocked: true, cardTier: 5, tierLabel: '亲爱', remainingTiers: 0 }));
  const activeHistorical = eraRosterList.find((h) => h.id === selectedHeroId)
    || (playableHeroes || []).find((h) => h.id === selectedHeroId)
    || eraRosterList[0]
    || (playableHeroes || [])[0];
  const isSelectedUnlocked = tabMode === 'custom' ? true : Boolean(activeHistorical?.unlocked !== false);
  const previewChar = tabMode === 'custom' ? indState.previewCustomChar : activeHistorical;
  const previewSkills = { ...(previewChar?.skills || {}) };
  if (tabMode === 'historical' && APTITUDE_FOCUSES[aptitudeFocus]?.deltas) {
    for (const [k, d] of Object.entries(APTITUDE_FOCUSES[aptitudeFocus].deltas)) {
      if (typeof previewSkills[k] === 'number') previewSkills[k] = Math.min(105, previewSkills[k] + d);
    }
  }
  const topTalents = pickTopThreeTalents(previewSkills);
  const homeNodeName = worldNodesById?.[previewChar?.homeNodeId]?.name || previewChar?.homeNodeId || '汴京';
  const isYue1126 = tabMode === 'historical' && scenarioId === '1126_jingkang' && previewChar?.id === 'yue_fei';
  const homeOptions = STARTER_HOME_NODES_BY_ERA[scenarioId] || STARTER_HOME_NODES_BY_ERA['1126_jingkang'];
  const postLine = isYue1126 && yueStartMode === 'prologue'
    ? '相州汤阴 · 白身庄客'
    : `${homeNodeName} · ${previewChar?.initialPost?.postTitle || '在野布衣'}`;
  const selCardTier = Number(previewChar?.cardTier ?? (isSelectedUnlocked ? 5 : 0));
  const selTierMeta = getRelationTierMeta(selCardTier);
  const selRemaining = Math.max(0, 5 - selCardTier);
  const selFavTastes = resolveCharacterFavoriteTastes(previewChar);

  container.innerHTML = `
    <div class="induction-scroll-stage step-hero-stage">
      <img class="induction-full-backdrop" src="${escapeHtml(eraBackdrop)}" alt="${escapeHtml(scDef.title || '立志舞台')}" />
      <div class="induction-ink-vignette deep"></div>

      <header class="induction-minimal-head">
        <button type="button" class="ink-skip-link" id="btn-ind-back-era">
          ← ${escapeHtml(scDef.eraSeal)} · 重择时代
        </button>
        <div class="induction-top-btns">
          <button type="button" class="ink-mode-switch ${tabMode === 'historical' ? 'active' : ''}" data-ind-tab="historical">青史群英</button>
          <span class="hud-ink-dot">·</span>
          <button type="button" class="ink-mode-switch ${tabMode === 'custom' ? 'active' : ''}" data-ind-tab="custom">自创宋人</button>
          <span class="hud-ink-dot">·</span>
          <button type="button" class="ink-skip-link" id="btn-ind-back-title">返回标题</button>
        </div>
      </header>

      <div class="hero-spotlight-stage">
        <div class="hero-spotlight-figure">
          <div class="hero-frameless-portrait ${!isSelectedUnlocked ? `is-locked-tier-${selCardTier}` : ''}">
            ${renderAgeAwarePortraitHtml(previewChar, manifestIndex, 'portrait-img', {
              scenarioId,
              careerTier: isYue1126 && yueStartMode === 'prologue' ? 1 : (scenarioId === '1126_jingkang' ? 2 : 4)
            })}
          </div>
          ${tabMode === 'custom' ? `
            <div class="custom-archetype-row">
              ${CUSTOM_PORTRAIT_ARCHETYPES.map((arch) => `
                <button type="button" class="archetype-mini-dot ${customDraft.portraitId === arch.id ? 'selected' : ''}" data-ind-arch="${escapeHtml(arch.id)}" title="${escapeHtml(arch.label)}">
                  <img src="${escapeHtml(arch.src)}" alt="${escapeHtml(arch.label)}" />
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="hero-spotlight-calligraphy">
          ${tabMode === 'historical' ? `
            <div class="hero-title-cluster">
              <h2 class="hero-calligraphy-name">${escapeHtml(previewChar?.name || '')}</h2>
              ${previewChar?.courtesy && previewChar.courtesy !== '无字' ? `<span class="hero-courtesy-ink">字${escapeHtml(previewChar.courtesy)}</span>` : ''}
              <span class="cinnabar-seal song-plaque-seal">${escapeHtml(ASPIRATION_LABELS_ZH[previewChar?.aspiration] || '立志')}</span>
              ${isSelectedUnlocked && previewChar?.isCrossRunUnlocked ? '<span class="golden-unlocked-badge">金印已启封</span>' : ''}
            </div>
            <div class="hero-identity-ink">${escapeHtml(postLine)}</div>
            <p class="hero-quote-ink">「${escapeHtml(isSelectedUnlocked || selCardTier >= 3 ? (previewChar?.unlockCardBio || '仗剑携书入风尘，且向千里江山写平生。') : '局内结交赠宝渐升温情，满阶亲爱即启封此人主人公札。')}」</p>

            ${isSelectedUnlocked || selCardTier >= 4 ? `
              <div class="hero-top-talents" aria-label="平生三绝">
                ${topTalents.map((t) => `
                  <span class="hero-top-talent">
                    <span class="talent-name">${escapeHtml(t.label)}</span>
                    <strong class="talent-val">${t.value}</strong>
                  </span>
                `).join('<span class="hud-ink-dot" aria-hidden="true">·</span>')}
              </div>
            ` : `
              <div class="hero-locked-taste-hint">
                ${selCardTier >= 2
                  ? `所好器物：${escapeHtml(selFavTastes.map((t) => TASTE_LABELS_ZH[t] || t).join(' · '))}`
                  : '升至「相熟」揭其所好，「莫逆」窥其三绝，「亲爱」启封入局'}
              </div>
            `}

            <div class="hero-cta-cluster">
              ${isSelectedUnlocked ? `
                <button type="button" class="song-btn song-btn-cinnabar induction-launch-btn" id="btn-ind-launch">
                  展卷入世
                </button>
                <details class="hero-finetune-details">
                  <summary>微调早年倾向与起笔</summary>
                  <div class="hero-finetune-body">
                    <div class="aptitude-pill-row">
                      ${Object.values(APTITUDE_FOCUSES).map((f) => `
                        <button type="button" class="aptitude-pill ${aptitudeFocus === f.id ? 'selected' : ''}" data-ind-focus="${escapeHtml(f.id)}">
                          ${escapeHtml(f.label)}
                        </button>
                      `).join('')}
                    </div>
                    ${isYue1126 ? `
                      <div class="aptitude-pill-row">
                        <button type="button" class="aptitude-pill ${yueStartMode === 'prologue' ? 'selected' : ''}" data-ind-yuestart="prologue">寒门茅舍起（六幕立志）</button>
                        <button type="button" class="aptitude-pill ${yueStartMode === 'kaifeng_direct' ? 'selected' : ''}" data-ind-yuestart="kaifeng_direct">直赴汴京留守司</button>
                      </div>
                    ` : `
                      <div class="aptitude-pill-row">
                        <button type="button" class="aptitude-pill ${companionGuide ? 'selected' : ''}" id="btn-ind-toggle-guide">
                          ${companionGuide ? '开启入世引路剧场' : '直入州府自由行脚'}
                        </button>
                      </div>
                    `}
                  </div>
                </details>
              ` : `
                <div class="hero-locked-progress-box">
                  <div class="hero-locked-progress-row">
                    ${renderLampSealsHtml(selCardTier)}
                    <strong class="hero-locked-tier-label">${escapeHtml(selTierMeta.label)} · ${selCardTier}/5</strong>
                  </div>
                  <div class="hero-locked-progress-note">尚需再升 <strong>${selRemaining}</strong> 阶至「亲爱」，即可金印启封化身此人开局</div>
                </div>
              `}
            </div>
          ` : `
            <div class="custom-workshop-clean">
              <div class="custom-name-pair">
                <label class="workshop-inline-field">
                  <span>姓名</span>
                  <input id="ind-custom-name" class="song-input" value="${escapeHtml(customDraft.name)}" placeholder="沈清秋" />
                </label>
                <label class="workshop-inline-field">
                  <span>表字</span>
                  <input id="ind-custom-courtesy" class="song-input" value="${escapeHtml(customDraft.courtesy)}" placeholder="霜华" />
                </label>
              </div>
              <div class="workshop-clean-row">
                <span class="workshop-label">身姿</span>
                ${renderSongPlaquePickerHtml({
                  groupKey: 'gender',
                  selectedValue: customDraft.gender,
                  options: [{ value: 'F', label: '巾帼' }, { value: 'M', label: '须眉' }]
                })}
                <span class="workshop-label" style="margin-left:10px;">出身</span>
                ${renderSongPlaquePickerHtml({
                  groupKey: 'originTrait',
                  selectedValue: customDraft.originTrait,
                  options: Object.entries(ORIGIN_LABELS_ZH).map(([k, lbl]) => ({ value: k, label: lbl }))
                })}
              </div>
              <div class="workshop-clean-row">
                <span class="workshop-label">志向</span>
                ${renderSongPlaquePickerHtml({
                  groupKey: 'aspiration',
                  selectedValue: customDraft.aspiration,
                  options: Object.entries(ASPIRATION_LABELS_ZH).map(([k, lbl]) => ({ value: k, label: lbl }))
                })}
              </div>
              <div class="workshop-clean-row">
                <span class="workshop-label">落脚</span>
                ${renderSongPlaquePickerHtml({
                  groupKey: 'homeNodeId',
                  selectedValue: customDraft.homeNodeId,
                  options: homeOptions.map((n) => ({ value: n.id, label: n.name }))
                })}
              </div>
              <div class="hero-cta-cluster">
                <button type="button" class="song-btn song-btn-cinnabar induction-launch-btn" id="btn-ind-launch">
                  以此身入世
                </button>
              </div>
            </div>
          `}
        </div>
      </div>

      ${tabMode === 'historical' ? `
        <nav class="hero-filmstrip-bar" aria-label="当世可扮演人物与启封进度">
          ${eraRosterList.map((ch) => {
            const tierVal = Number(ch.cardTier ?? (ch.unlocked ? 5 : 0));
            const isLocked = ch.unlocked === false;
            return `
              <button type="button" class="hero-filmstrip-item ${previewChar?.id === ch.id ? 'selected' : ''} ${isLocked ? `is-locked-hero tier-${tierVal}` : ''}" data-ind-hero="${escapeHtml(ch.id)}">
                <span class="filmstrip-avatar">
                  ${renderAgeAwarePortraitHtml(ch, manifestIndex, 'portrait-img', {
                    scenarioId,
                    careerTier: ch.id === 'yue_fei' && scenarioId === '1126_jingkang' && yueStartMode === 'prologue' ? 1 : (scenarioId === '1126_jingkang' ? 2 : 4)
                  })}
                  ${!isLocked && ch.isCrossRunUnlocked ? '<span class="filmstrip-gold-chop" title="金印已启封">印</span>' : ''}
                </span>
                <span class="filmstrip-name">${escapeHtml(ch.name)}</span>
                ${isLocked ? `<span class="filmstrip-tier-dots" title="${escapeHtml(ch.tierLabel || '未逢')} ${tierVal}/5">${renderLampSealsHtml(tierVal, { compact: true })}</span>` : ''}
              </button>
            `;
          }).join('')}
          <button type="button" class="hero-filmstrip-item custom-entry" data-ind-tab="custom">
            <span class="filmstrip-custom-seal">创</span>
            <span class="filmstrip-name">自创宋人</span>
          </button>
        </nav>
      ` : ''}
    </div>
  `;

  attachSilkFallbackHandlers(container);

  container.querySelector('#btn-ind-back-title')?.addEventListener('click', () => actions.backToTitle?.());
  container.querySelector('#btn-ind-back-era')?.addEventListener('click', () => actions.backToEraStep?.());
  container.querySelectorAll('[data-ind-tab]').forEach((btn) => {
    btn.addEventListener('click', () => actions.selectTab?.(btn.dataset.indTab));
  });
  container.querySelectorAll('[data-ind-hero]').forEach((btn) => {
    btn.addEventListener('click', () => actions.selectHero?.(btn.dataset.indHero));
  });
  container.querySelectorAll('[data-ind-focus]').forEach((btn) => {
    btn.addEventListener('click', () => actions.selectFocus?.(btn.dataset.indFocus));
  });
  container.querySelectorAll('[data-ind-yuestart]').forEach((btn) => {
    btn.addEventListener('click', () => actions.selectYueStart?.(btn.dataset.indYuestart));
  });
  container.querySelector('#btn-ind-toggle-guide')?.addEventListener('click', () => actions.toggleCompanionGuide?.());

  if (tabMode === 'custom') {
    const readTextDraft = () => ({
      name: container.querySelector('#ind-custom-name')?.value ?? customDraft.name,
      courtesy: container.querySelector('#ind-custom-courtesy')?.value ?? customDraft.courtesy
    });
    ['#ind-custom-name', '#ind-custom-courtesy'].forEach((sel) => {
      container.querySelector(sel)?.addEventListener('blur', () => {
        actions.updateCustomDraft?.(readTextDraft());
      });
    });
    container.querySelectorAll('[data-plaque-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.updateCustomDraft?.({
          ...readTextDraft(),
          [btn.dataset.plaqueGroup]: btn.dataset.plaqueVal
        });
      });
    });
    container.querySelectorAll('[data-ind-arch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.updateCustomDraft?.({
          ...readTextDraft(),
          portraitId: btn.dataset.indArch
        });
      });
    });
  }

  container.querySelector('#btn-ind-launch')?.addEventListener('click', () => {
    const latestName = container.querySelector('#ind-custom-name')?.value;
    const latestCourtesy = container.querySelector('#ind-custom-courtesy')?.value;
    actions.launchSelectedCareer?.(latestName, latestCourtesy);
  });
}

/**
 * 五槽位宋刻《行旅卷宗簿》
 */
export function renderDossierBookModalHtml(slots, { canSaveCurrent = false, currentBackupStr = '' } = {}) {
  const bodyHtml = `
    <div class="dossier-slot-list">
      ${slots.map((s) => `
        <div class="dossier-slot-card ${s.occupied ? '' : 'empty'}">
          <div class="dossier-slot-main">
            <div class="dossier-slot-head">
              <span class="mini-seal">${escapeHtml(s.slotLabel.slice(0, 1))}</span>
              <strong>${escapeHtml(s.slotLabel)}</strong>
              ${s.occupied ? `<span class="dossier-date-ink">${escapeHtml(s.summary.eraDateLabel)}</span>` : '<span class="dossier-empty-hint">空卷</span>'}
            </div>
            ${s.occupied ? `
              <div class="dossier-slot-sub">
                <strong>${escapeHtml(s.summary.heroName)}</strong> · ${escapeHtml(s.summary.nodeName)}
              </div>
            ` : ''}
          </div>
          <div class="dossier-slot-btns">
            ${canSaveCurrent && s.slotId !== 'auto' ? `
              <button class="song-btn song-btn-gold song-btn-sm" data-slot-save="${escapeHtml(s.slotId)}">
                ${s.occupied ? '覆写' : '封存'}
              </button>
            ` : ''}
            ${s.occupied ? `
              <button class="song-btn song-btn-cinnabar song-btn-sm" data-slot-load="${escapeHtml(s.slotId)}">展卷续玩</button>
            ` : ''}
          </div>
        </div>
      `).join('')}
    </div>

    <details class="dossier-raw-details">
      <summary>拓本传抄备份</summary>
      <div class="dossier-raw-inner">
        <textarea id="dossier-raw-textarea" class="song-textarea" rows="2" placeholder="粘贴拓印卷宗文本…">${escapeHtml(currentBackupStr)}</textarea>
        <div class="dossier-raw-actions">
          <button class="song-btn song-btn-sm" id="btn-dossier-raw-load">凭拓本载入</button>
        </div>
      </div>
    </details>
  `;

  return renderSongModalShellHtml({
    seal: '卷',
    title: '《行旅卷宗簿》',
    subtitle: '入城与歇宿皆自动封存首卷',
    actionsHtml: '<button class="song-btn song-btn-sm" id="btn-modal-ok">合卷</button>',
    bodyHtml
  });
}

/**
 * SPEC-141: 《群英宝鉴》宋刻收藏卡逐级点亮体系（0/5 未逢 ➔ 5/5 亲爱金印启封主人公札）
 * 每升一阶逐步揭开：1阶相性评语 ➔ 2阶偏好志趣与立绘墨影 ➔ 3阶平生列传 ➔ 4阶前三绝艺全彩 ➔ 5阶金印启封新开局
 */
export function renderCompendiumModalHtml(metaProfile, manifestIndex, {
  playerAffinityCode = 5,
  filter = 'all',
  runCharacters = null,
  playerId = null
} = {}) {
  const safeMeta = metaProfile || { unlockedCards: [], cardTierByChar: {}, completedBiographies: [] };
  const bios = safeMeta.completedBiographies || [];
  const actorStub = { affinityCode: playerAffinityCode };
  const hasActiveRun = Boolean(runCharacters && typeof runCharacters === 'object');

  const cards = CHRONICLE_CHARACTERS.map((ch) => {
    const metaProg = getCharacterCardProgress(safeMeta, ch.id);
    const isSelf = Boolean(hasActiveRun && playerId && ch.id === playerId);
    const runChar = hasActiveRun ? runCharacters[ch.id] : null;
    // SPEC-155: 局内查鉴严格区分「本局实交好感」与「跨周目自由行可选」，严禁将未谋面人物预置为满阶「亲爱 · 5/5」
    let effectiveTier = metaProg.tier;
    if (hasActiveRun) {
      if (isSelf) {
        effectiveTier = 0;
      } else if (runChar) {
        effectiveTier = runChar.met
          ? resolveRelationTierFromPoints(
              Number.isFinite(runChar.bondPoints) ? runChar.bondPoints : (Number(runChar.affinity) || 22),
              true
            )
          : 0;
      } else {
        effectiveTier = 0;
      }
    }
    const tierMeta = getRelationTierMeta(effectiveTier);
    const prog = {
      ...metaProg,
      tier: effectiveTier,
      tierLabel: isSelf ? '本尊' : tierMeta.label,
      isSelf,
      isMetaUnlocked: metaProg.isProtagonistUnlocked
    };
    const compat = evaluateCharacterCompatibility(actorStub, ch);
    const tastes = resolveCharacterFavoriteTastes(ch);
    const topThree = pickTopThreeTalents(ch.skills);
    return { ch, prog, compat, tastes, topThree };
  });

  cards.sort((a, b) => {
    if (a.prog.isSelf !== b.prog.isSelf) return a.prog.isSelf ? -1 : 1;
    if (b.prog.tier !== a.prog.tier) return b.prog.tier - a.prog.tier;
    if (a.prog.isMetaUnlocked !== b.prog.isMetaUnlocked) return a.prog.isMetaUnlocked ? -1 : 1;
    return 0;
  });

  const unlockedCount = cards.filter((x) => x.prog.isMetaUnlocked).length;
  const inProgressCount = cards.filter((x) => !x.prog.isSelf && x.prog.tier > 0 && x.prog.tier < 5).length;
  const unmetCount = cards.filter((x) => !x.prog.isSelf && x.prog.tier === 0).length;

  const filteredCards = cards.filter(({ prog }) => {
    if (filter === 'unlocked') return prog.isMetaUnlocked;
    if (filter === 'progress') return !prog.isSelf && prog.tier > 0 && prog.tier < 5;
    if (filter === 'unmet') return !prog.isSelf && prog.tier === 0;
    return true;
  });

  const bodyHtml = `
    <div class="compendium-filter-bar" role="tablist" aria-label="群英宝鉴筛选">
      <button type="button" class="song-plaque-option ${filter === 'all' ? 'is-picked' : ''}" data-comp-filter="all">
        <span class="plaque-opt-dot" aria-hidden="true"></span><span>全录 ${cards.length}</span>
      </button>
      <button type="button" class="song-plaque-option ${filter === 'unlocked' ? 'is-picked' : ''}" data-comp-filter="unlocked">
        <span class="plaque-opt-dot" aria-hidden="true"></span><span>已启开局 ${unlockedCount}</span>
      </button>
      <button type="button" class="song-plaque-option ${filter === 'progress' ? 'is-picked' : ''}" data-comp-filter="progress">
        <span class="plaque-opt-dot" aria-hidden="true"></span><span>结交中 ${inProgressCount}</span>
      </button>
      <button type="button" class="song-plaque-option ${filter === 'unmet' ? 'is-picked' : ''}" data-comp-filter="unmet">
        <span class="plaque-opt-dot" aria-hidden="true"></span><span>未逢 ${unmetCount}</span>
      </button>
    </div>

    <div class="compendium-card-grid">
      ${filteredCards.map(({ ch, prog, compat, tastes, topThree }) => {
        const t = prog.tier;
        const isMax = t >= 5;
        let revealLine = '';
        if (prog.isSelf) {
          revealLine = topThree.map((s) => `${s.label}${s.value}`).join(' · ');
        } else if (t === 0) {
          revealLine = prog.isMetaUnlocked ? '素昧平生 · 自由行可选' : '素昧平生';
        } else if (t === 1) {
          revealLine = `相性：${compat.label}`;
        } else if (t === 2) {
          revealLine = `所好：${tastes.map((tk) => TASTE_LABELS_ZH[tk] || tk).join('·')}`;
        } else if (t === 3) {
          revealLine = ch.unlockCardBio ? ch.unlockCardBio.slice(0, 18) : (ASPIRATION_LABELS_ZH[ch.aspiration] || '');
        } else {
          revealLine = topThree.map((s) => `${s.label}${s.value}`).join(' · ');
        }

        const badgeText = prog.isSelf ? '本尊' : `${prog.tierLabel} · ${t}/5`;
        return `
          <div class="compendium-hero-card tier-${prog.isSelf ? 5 : t} ${isMax ? 'is-golden-card' : ''}" title="${escapeHtml(t >= 3 || prog.isSelf ? (ch.unlockCardBio || '') : `${ch.name} · ${prog.tierLabel}`)}">
            <div class="compendium-card-avatar">
              ${(t >= 1 || prog.isSelf)
                ? renderPortraitHtml(ch, manifestIndex, 'portrait-img')
                : `<span class="compendium-unmet-crest">${escapeHtml(ch.name.slice(0, 1))}</span>`}
              ${prog.isMetaUnlocked && !prog.isSelf ? '<span class="compendium-golden-seal" title="自由行可化身开局">主</span>' : ''}
            </div>
            <div class="compendium-card-meta">
              <div class="compendium-card-head">
                <strong class="compendium-name">${escapeHtml(ch.name)}</strong>
                <span class="compendium-tier-badge tier-${prog.isSelf ? 5 : t}">${escapeHtml(badgeText)}</span>
              </div>
              <div class="compendium-lamps-wrap">
                ${prog.isSelf
                  ? `<span class="compendium-compat-ink tone-gold">当世立志主角</span>`
                  : `${renderLampSealsHtml(t, { compact: true })}${t >= 1 ? `<span class="compendium-compat-ink tone-${escapeHtml(compat.tone)}">${escapeHtml(compat.label)}</span>` : ''}`}
              </div>
              <div class="compendium-reveal-line">${escapeHtml(revealLine)}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    ${bios.length > 0 ? `
      <div class="compendium-bios-box">
        ${bios.slice(0, 3).map((b) => `<div class="compendium-bio-line">《${escapeHtml(b.heroName)}传》· 世号「${escapeHtml(b.title)}」</div>`).join('')}
      </div>
    ` : ''}
  `;

  return renderSongModalShellHtml({
    seal: '鉴',
    title: '《群英宝鉴》',
    subtitle: `已启开局 ${unlockedCount} / ${CHRONICLE_CHARACTERS.length} 席 · 局内结交满阶「亲爱」启封新主人公札`,
    actionsHtml: '<button class="song-btn song-btn-sm" id="btn-modal-ok">合卷</button>',
    bodyHtml
  });
}

/**
 * 入世首幕无框立绘剧场（汴京宗泽授阵图 & 各主角入世首幕）
 */
export function renderInWorldCutsceneStage(container, sceneSpec, beatIndex, manifestIndex, actions) {
  clearBeatTypewriter();
  const beats = sceneSpec?.beats || [];
  const idx = Math.max(0, Math.min(beats.length - 1, Number(beatIndex) || 0));
  const beat = beats[idx];
  if (!beat) return;

  const leftFocus = beat.focusSide === 'left' ? 'actor-speaking' : (beat.focusSide === 'right' ? 'actor-dimmed' : 'actor-ambient');
  const rightFocus = beat.focusSide === 'right' ? 'actor-speaking' : (beat.focusSide === 'left' ? 'actor-dimmed' : 'actor-ambient');

  const cutsceneAgeCtx = sceneSpec?.ageContext || {
    year: sceneSpec?.eraSeal === '靖康' ? 1126 : 1134,
    careerTier: 2
  };
  const activeLeftChar = beat.leftChar || sceneSpec.leftChar;
  const activeRightChar = beat.rightChar || sceneSpec.rightChar;

  const leftHtml = beat.leftVisible && activeLeftChar
    ? `<div class="theatrical-actor actor-left ${leftFocus}">
         ${renderAgeAwarePortraitHtml(activeLeftChar, manifestIndex, 'actor-portrait-img', cutsceneAgeCtx)}
       </div>`
    : '<div class="actor-slot-spacer"></div>';

  const rightHtml = beat.rightVisible && activeRightChar
    ? `<div class="theatrical-actor actor-right ${rightFocus}">
         ${renderAgeAwarePortraitHtml(activeRightChar, manifestIndex, 'actor-portrait-img', cutsceneAgeCtx)}
       </div>`
    : '<div class="actor-slot-spacer"></div>';

  const hasAnyActor = Boolean(beat.leftVisible || beat.rightVisible);
  const canClickNext = beat.kind !== 'choice';
  const isLastBeat = idx === beats.length - 1;
  const resolvedText = beat.dynamicText === 'reply'
    ? (sceneSpec._branchReply || beat.text || '')
    : beat.dynamicText === 'followup'
      ? (sceneSpec._branchFollowup || beat.text || '')
      : (beat.text || '');

  let floatingNarrationHtml = '';
  let thoughtHtml = '';
  let midChoiceHtml = '';
  let bottomDialogueHtml = '';
  let typeTargetSelector = '';

  if (beat.kind === 'narration') {
    floatingNarrationHtml = `
      <div class="narration-floating-stage ${hasAnyActor ? 'above-actors' : 'center-frame'}">
        <div class="narration-floating-ribbon">
          <div class="subtitle-narration-aside floating-caption-text" id="beat-type-target"></div>
          <div class="beat-advance-cue narration-cue" id="beat-cue-el" style="opacity:0;"><span class="beat-cue-diamond"></span>${isLastBeat && sceneSpec.endCueLabel ? `<span>${escapeHtml(sceneSpec.endCueLabel)}</span>` : ''}</div>
        </div>
      </div>
    `;
    typeTargetSelector = '#beat-type-target';
  } else if (beat.kind === 'thought') {
    thoughtHtml = `
      <div class="thought-whisper-panel">
        <p class="thought-whisper-text self-monologue-text" id="beat-type-target"></p>
        <div class="beat-advance-cue thought-cue" id="beat-cue-el" style="opacity:0;"><span class="beat-cue-diamond"></span><span>${isLastBeat && sceneSpec.endCueLabel ? escapeHtml(sceneSpec.endCueLabel) : '续念'}</span></div>
      </div>
    `;
    typeTargetSelector = '#beat-type-target';
  } else if (beat.kind === 'choice') {
    const prevBeat = idx > 0 ? beats[idx - 1] : null;
    const retainedPromptText = beat.promptText || (prevBeat && prevBeat.kind === 'dialogue' && !prevBeat.isSelf ? prevBeat.text : '');
    const retainedSpeaker = beat.promptSpeaker || (prevBeat && prevBeat.kind === 'dialogue' && !prevBeat.isSelf ? prevBeat.speaker : '');
    midChoiceHtml = renderSongChoiceRibbonGroupHtml(beat.choices || [], {
      ariaLabel: '立志抉择',
      variant: 'dialogue',
      buttonAttrsFn: (ch) => `data-cutscene-choice="${escapeHtml(ch.id)}"`
    });
    bottomDialogueHtml = retainedPromptText
      ? `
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
      `
      : `
        <div class="theatrical-subtitle-bar choice-minimal-bar">
          <div class="subtitle-inner-frame"><div class="choice-whisper-floor">${escapeHtml(beat.choicePromptText || '择一言以应')}</div></div>
        </div>
      `;
  } else {
    const dirClass = beat.focusSide === 'right' ? 'from-right' : 'from-left';
    const sideHint = beat.focusSide === 'right' ? 'speaker-align-right' : 'speaker-align-left';
    const cueText = isLastBeat && sceneSpec.endCueLabel ? sceneSpec.endCueLabel : '继续';
    const selfLineClass = beat.isSelf ? 'is-self-line' : '';
    bottomDialogueHtml = `
      <div class="theatrical-subtitle-bar dialogue-scroll-panel">
        <div class="dialogue-scroll-box ${dirClass} ${selfLineClass}">
          ${beat.isSelf ? '' : `
            <div class="subtitle-speaker-row ${sideHint}">
              <span class="subtitle-speaker">${escapeHtml(beat.speaker || '')}</span>
              <span class="subtitle-speaker-rule"></span>
            </div>
          `}
          <p class="subtitle-text spoken-dialogue-text" id="beat-type-target"></p>
          <div class="beat-advance-cue align-right" id="beat-cue-el" style="opacity:0;"><span class="beat-cue-diamond"></span><span>${escapeHtml(cueText)}</span></div>
        </div>
      </div>
    `;
    typeTargetSelector = '#beat-type-target';
  }

  container.innerHTML = `
    <div class="theatrical-stage stage-ink-fade-in ${canClickNext ? 'stage-click-advance' : ''}">
      <img class="theatrical-backdrop-img" src="${escapeHtml(sceneSpec.backdropSrc || './assets/scenes/scene_ezhou_camp.webp')}" alt="${escapeHtml(sceneSpec.locationTitle || '大宋剧场')}" />
      <div class="theatrical-vignette"></div>
      <div class="prologue-skip-bar">
        <button class="ink-skip-link" id="btn-skip-inworld-cutscene">${escapeHtml(sceneSpec.skipLabel || '略过前情')}</button>
      </div>
      <div class="scene-location-plate">
        <span class="location-era-seal">${escapeHtml(sceneSpec.eraSeal || '大宋')}</span>
        <div class="location-plate-text">
          <div class="location-era-sub">${escapeHtml(sceneSpec.locationSub || '')}</div>
          <div class="location-place-title">${escapeHtml(sceneSpec.locationTitle || '')}</div>
        </div>
      </div>
      ${floatingNarrationHtml}
      <div class="theatrical-actors-layer ${beat.kind === 'choice' ? 'choice-theater-layout' : ''}">
        ${leftHtml}
        ${thoughtHtml}
        ${midChoiceHtml}
        ${rightHtml}
      </div>
      ${bottomDialogueHtml}
    </div>
  `;

  attachSilkFallbackHandlers(container);

  if (typeTargetSelector && resolvedText) {
    const targetEl = container.querySelector(typeTargetSelector);
    const cueEl = container.querySelector('#beat-cue-el');
    const pace = beat.paceProfile || (beat.kind === 'thought' ? 'solemn' : 'natural');
    startBeatTypewriter(targetEl, resolvedText, () => {
      if (cueEl) cueEl.style.opacity = '';
    }, pace);
  }

  container.querySelector('#btn-skip-inworld-cutscene')?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearBeatTypewriter();
    actions.finishCutscene?.('default');
  });

  if (canClickNext) {
    container.querySelector('.theatrical-stage')?.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (finishActiveTypewriter()) return;
      actions.nextBeat?.();
    });
  }

  container.querySelectorAll('[data-cutscene-choice]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearBeatTypewriter();
      actions.finishCutscene?.(btn.dataset.cutsceneChoice);
    });
  });
}

/**
 * 战前 7+2 秘技牌匣整备台（彻底清退 9 个纯文字红方框，100% 同源复用 2:3 竖版水墨宋刻秘技札实卡）
 */
export function renderDeckBuilderModalHtml(draftMode, selectedRegularSet, selectedTrumpSet) {
  const regPool = DUEL_CARDS.filter((c) => c.mode === draftMode && c.tier === 'regular');
  const trpPool = DUEL_CARDS.filter((c) => c.mode === draftMode && c.tier === 'trump');

  const bodyHtml = `
    <div class="deck-shelf-heading">
      <span>常备七札 · <strong>${selectedRegularSet.size}/7</strong></span>
      <span class="deck-shelf-hint">点选竖札以入匣或卸下（猛攻破稳守 · 稳守破虚招 · 虚招破猛攻）</span>
    </div>
    <div class="deck-fuda-shelf">
      ${regPool.map((c, idx) => renderSingleFudaCardHtml(c, idx, {
        compact: true,
        isPicked: selectedRegularSet.has(c.id),
        extraAttrs: `data-toggle-reg="${escapeHtml(c.id)}" title="${escapeHtml(UNIFIED_STANCES[c.stanceTag]?.label || '虚招')} · 威 ${c.basePower} · 破势 ${c.postureDamage}"`
      })).join('')}
    </div>

    <div class="deck-shelf-heading trump">
      <span>压箱二绝 · <strong>${selectedTrumpSet.size}/2</strong></span>
    </div>
    <div class="deck-fuda-shelf trump-shelf">
      ${trpPool.map((c, idx) => renderSingleFudaCardHtml(c, idx, {
        compact: true,
        isTrump: true,
        isPicked: selectedTrumpSet.has(c.id),
        extraAttrs: `data-toggle-trp="${escapeHtml(c.id)}" title="${escapeHtml(UNIFIED_STANCES[c.stanceTag]?.label || '虚招')} · 威 ${c.basePower} · 破势 ${c.postureDamage}"`
      })).join('')}
    </div>
  `;

  return renderSongModalShellHtml({
    seal: '札',
    title: '《秘技牌匣整备台》',
    actionsHtml: `
      <button class="song-btn song-btn-sm ${draftMode === 'martial' ? 'song-btn-cinnabar' : ''}" data-deck-mode="martial">武艺枪谱</button>
      <button class="song-btn song-btn-sm ${draftMode === 'debate' ? 'song-btn-cinnabar' : ''}" data-deck-mode="debate">朝堂辩词</button>
    `,
    bodyHtml,
    footerHtml: `
      <button class="song-btn song-btn-sm" id="btn-modal-ok">返回</button>
      <button class="song-btn song-btn-gold" id="btn-save-deck-loadout">封匣备用</button>
    `
  });
}

/**
 * SPEC-140: 宋刻卷一《靖康雪 · 初入辕门》结卷画卷与启封卷二《河朔锋芒》衔接总览
 */
export function renderVolumeCompletionScrollHtml(summary, manifestIndex = null) {
  const s = summary || {};
  const completedTitle = s.completedVolumeTitle || '卷一 · 靖康雪：初入辕门';
  const nextTitle = s.nextVolumeTitle || '卷二 · 河朔锋芒';
  const eraSpan = s.eraSpan || '靖康元年冬 — 靖康二年春';
  const milestones = Array.isArray(s.journeyMilestones) && s.journeyMilestones.length
    ? s.journeyMilestones
    : ['磁相道雪隘收服吉倩', '校场实枪入末等什长', '大帐初言得授准统制'];
  const retinueFallbackByName = {
    '吉倩': { id: 'ji_qian', name: '吉倩', title: '亲随游骑', portraitId: 'arch_greenwood_overlord' },
    '牛皋': { id: 'niu_gao', name: '牛皋', title: '亲随悍将', portraitId: null },
    '张宪': { id: 'zhang_xian', name: '张宪', title: '先锋副将', portraitId: 'hero_zhang_xian' }
  };
  const retinue = (Array.isArray(s.retinueMembers) ? s.retinueMembers : []).map((item) => {
    if (typeof item === 'string') {
      return retinueFallbackByName[item] || { id: item, name: item, title: '常驻亲随', portraitId: 'arch_frontier_marshal' };
    }
    return item;
  });
  const transitions = Array.isArray(s.transitions) ? s.transitions : [];
  const urgentText = s.urgentDispatchText || '金军南路再渡黄河，宗帅亲点前锋驰援河朔。';

  const bodyHtml = `
    <div class="volume-completion-scroll">
      <div class="volume-finale-epigraph">
        <span class="volume-finale-seal">结卷</span>
        <span class="volume-finale-verse">霜雪熬骨初登帅帐，旧部同袍皆在麾下，河朔烽烟正待挥鞭。</span>
      </div>

      <div class="volume-finale-grid">
        <section class="volume-finale-col">
          <div class="volume-col-heading">卷一历程碑记</div>
          <ul class="volume-milestone-list">
            ${milestones.map((m) => `
              <li><span class="volume-diamond" aria-hidden="true"></span><span>${escapeHtml(m)}</span></li>
            `).join('')}
          </ul>

          <div class="volume-col-heading" style="margin-top:10px;">常驻同袍班底</div>
          <div class="volume-retinue-row">
            ${retinue.length > 0 ? retinue.map((r) => `
              <div class="volume-retinue-chip">
                <div class="volume-retinue-avatar">
                  ${renderAgeAwarePortraitHtml(
                    { id: r.id, name: r.name, portraitId: r.portraitId },
                    manifestIndex,
                    'portrait-img',
                    { year: 1126, scenarioId: '1126_jingkang', careerTier: 3 }
                  )}
                </div>
                <div class="volume-retinue-meta">
                  <strong>${escapeHtml(r.name)}</strong>
                  <span>${escapeHtml(r.title || '常驻亲随')}</span>
                </div>
              </div>
            `).join('') : '<div class="volume-empty-note">同袍暂待点集。</div>'}
          </div>
        </section>

        <section class="volume-finale-col">
          <div class="volume-col-heading">器物与身世跃迁</div>
          <div class="volume-transition-list">
            ${transitions.map((tr) => `
              <div class="volume-trans-row tone-${escapeHtml(tr.tone || 'gold')}">
                <span class="volume-trans-label">${escapeHtml(tr.label)}</span>
                <span class="volume-trans-vals">
                  <em>${escapeHtml(tr.before)}</em>
                  <span class="spoils-arrow" aria-hidden="true">➔</span>
                  <strong>${escapeHtml(tr.after)}</strong>
                </span>
              </div>
            `).join('')}
          </div>

          <div class="volume-urgent-dispatch">
            <div class="volume-dispatch-kicker">八百里加急 · ${escapeHtml(nextTitle)}启封</div>
            <p class="volume-dispatch-text">${escapeHtml(urgentText)}</p>
            <div class="volume-unlock-note">云雾已散：启封洛阳、颍昌，并正式开启留守司朔日大帐评定。</div>
          </div>
        </section>
      </div>
    </div>
  `;

  return renderSongModalShellHtml({
    seal: '卷',
    title: completedTitle,
    subtitle: eraSpan,
    bodyHtml,
    footerHtml: `
      <button type="button" class="song-btn song-btn-cinnabar" id="btn-enter-volume-two">
        展启${escapeHtml(nextTitle)}
      </button>
    `
  });
}
