/**
 * SPEC-151 / SPEC-138: 《岳飞传：千里江山》全游戏唯一共享「汝窑素绢 · 雅宋画卷」UI 原件库（Single UI Design System SSOT）
 * 遵循人类前注意视觉与「一屏一事、以画代框、去胶囊堆砌」铁律：
 * - 四色宋画器物材质：仿古熟绢暖宣(#F3ECE0/#E9DFCC) + 汝窑天青(#4D706A/#395853) + 松烟墨(#2A231C/#635749) + 朱砂篆印(#A63226)
 * - 严禁各视图私自新增纯白 SaaS 网页卡片、键值对表单、括号算式或 <select> 网页下拉框
 * - 大地图据点检视雅笺收敛为「大画幅宋画头图 + 单句镇守态势 + 单行无框笔墨路程跃迁」三层留白画笺
 */
import {
  escapeHtml,
  renderPortraitHtml,
  resolveSettlementSceneAsset
} from './asset_resolver.js';
import {
  NODE_MAP,
  resolveNodeAdminTitle,
  resolveNodeEntryLabels,
  resolveNodeMapName
} from '../data/corridor_15_nodes.js';

/**
 * 按历史年份与人生阶位解析年龄连续的人物立绘（消除 1126 年 23 岁少年岳飞突变 38 岁蓄须重甲老帅的断层）
 * - 1126 (<1132) 第 1 阶寒门白身：少年布衣执木枪 (portrait_yue_fei_youth.jpg)
 * - 1126 (<1132) 第 2~3 阶初投军效用小校/统领：同五官 23 岁无须轻甲红缨枪 (portrait_yue_fei_young_officer.jpg)
 * - >=1132 或第 4~5 阶开府建牙大帅：蓄须山文重甲统帅 (hero_yue_fei.webp)
 */
export function resolveAgeAwarePortraitSrc(character, ageContext = {}) {
  if (!character) return null;
  const year = Number(ageContext?.year) || (ageContext?.scenarioId === '1126_jingkang' ? 1126 : 1134);
  const tier = Number(ageContext?.careerTier) || (ageContext?.isPrologueYouth ? 1 : 2);

  if (character.id === 'yue_fei' && year < 1132 && tier < 4) {
    return tier <= 1
      ? './assets/prologue/portrait_yue_fei_youth.jpg'
      : './assets/prologue/portrait_yue_fei_young_officer.jpg';
  }
  if (character.id === 'niu_gao' && year < 1131) {
    return './assets/prologue/portrait_niu_gao_youth.jpg';
  }
  return null;
}

export function renderAgeAwarePortraitHtml(character, manifestIndex, imgClass = 'portrait-img', ageContext = {}) {
  const overrideSrc = resolveAgeAwarePortraitSrc(character, ageContext);
  if (overrideSrc) {
    return `<img class="${escapeHtml(imgClass)}" src="${escapeHtml(overrideSrc)}" alt="${escapeHtml(character?.name || '宋画立绘')}" />`;
  }
  return renderPortraitHtml(character, manifestIndex, imgClass);
}

export const FACTION_SEAL_META = Object.freeze({
  song_court: { char: '宋', label: '大宋王畿', color: '#a63226', sealTone: 'cinnabar' },
  song_yue: { char: '岳', label: '岳家背嵬', color: '#395853', sealTone: 'celadon' },
  song_han: { char: '韩', label: '淮东韩军', color: '#2e5e6e', sealTone: 'celadon' },
  loyalist_band: { char: '义', label: '太行忠义', color: '#9a531f', sealTone: 'gold' },
  jin_yanjing: { char: '金', label: '北国金师', color: '#4c5c6a', sealTone: 'muted' },
  wei_qi: { char: '齐', label: '河南伪齐', color: '#8a6f3e', sealTone: 'gold' },
  dongting_rebels: { char: '寨', label: '洞庭水寨', color: '#4d706a', sealTone: 'celadon' }
});

const ZH_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export function formatSongDaysLabel(days) {
  const n = Math.max(1, Math.round(Number(days) || 1));
  if (n <= 10) return `${ZH_DIGITS[n]}日程`;
  if (n < 20) return `十${ZH_DIGITS[n - 10]}日程`;
  return `${n}日程`;
}

export function resolveNodeSceneBannerSrc(node, manifestIndex = null) {
  const resolved = resolveSettlementSceneAsset(node, manifestIndex);
  if (resolved?.kind === 'webp' && resolved.src) return resolved.src;
  const nid = node?.id || '';
  if (nid === 'kaifeng' || nid === 'linan') return './assets/scenes/scene_fanlou_pavilion.webp';
  if (nid === 'xuyi_market' || nid === 'dengzhou_market' || nid === 'fengling_ferry' || nid === 'huangtiandang') {
    return './assets/scenes/scene_xuyi_reed_ferry.webp';
  }
  if (node?.prosperity === 'prosperous') return './assets/city/bg_song_city_panorama.jpg';
  return './assets/scenes/scene_ezhou_camp.webp';
}

/**
 * 原件 1：左上场所纪年极简横匾（全游城内、沙场通用）
 */
export function renderSongPlacePlaqueHtml({
  seal = '宋',
  title = '',
  badge = '',
  note = '',
  extraClass = ''
} = {}) {
  return `
    <div class="city-top-plate song-place-plaque ${escapeHtml(extraClass)}">
      <span class="cinnabar-seal song-plaque-seal">${escapeHtml(seal)}</span>
      <div>
        <div class="city-plate-row">
          <strong class="city-plate-name">${escapeHtml(title)}</strong>
          ${badge ? `<span class="city-plate-phase">${escapeHtml(badge)}</span>` : ''}
        </div>
        ${note ? `<div class="city-plate-note">${escapeHtml(note)}</div>` : ''}
      </div>
    </div>
  `;
}

/**
 * 原件 2：全游抉择交互原件（SPEC-153 语义物理分家）
 * - variant === 'dialogue'（剧场对白抉择）：无框水墨羽化第一人称直语行，彻底废除撕纸横幅、截断单字方印与双行策划灰副标
 * - variant === 'interior'（室内堂席行动）：紧凑宋式素绢轻墨堂务行，仅主线急务保留精巧朱砂单字印，其余统一手绘青瓷微标
 */
export function renderSongChoiceRibbonGroupHtml(choices = [], {
  ariaLabel = '起心动念',
  groupClass = 'stage-choice-constellation',
  itemClass = 'dialogue-ink-ribbon',
  variant = 'interior',
  buttonAttrsFn = null
} = {}) {
  const isDialogue = variant === 'dialogue';
  const countClass = choices.length >= 3 ? 'count-3' : choices.length === 1 ? 'count-1' : 'count-2';
  const variantGroupClass = isDialogue ? 'song-dialogue-choice-list' : 'song-interior-action-list';
  const variantItemClass = isDialogue ? 'is-dialogue-spoken' : 'is-interior-action';

  return `
    <div class="${escapeHtml(groupClass)} ${variantGroupClass} ${countClass}" role="group" aria-label="${escapeHtml(ariaLabel)}">
      ${choices.map((ch, idx) => {
        const extraAttrs = typeof buttonAttrsFn === 'function' ? buttonAttrsFn(ch, idx) : '';
        const isPrimary = ch.priority === 'primary' || ch.isPriority === true;
        const tierClass = isPrimary ? 'is-priority-ribbon' : 'is-routine-ribbon';

        if (isDialogue) {
          const spokenText = String(ch.spokenLine || ch.reply || ch.intentTitle || ch.label || '').trim();
          const pipClass = isPrimary ? 'dialogue-ribbon-diamond is-priority-pip' : 'dialogue-ribbon-diamond';
          return `
            <button type="button" class="ink-choice-slip ${escapeHtml(itemClass)} ${variantItemClass} ${tierClass}" ${extraAttrs}>
              <span class="${pipClass}" aria-hidden="true"></span>
              <span class="dialogue-ribbon-body">
                <span class="dialogue-ribbon-title is-spoken-quote">${escapeHtml(spokenText)}</span>
              </span>
            </button>
          `;
        }

        const title = ch.intentTitle || ch.label || '';
        const rawSeal = ch.seal ? String(ch.seal).trim() : '';
        // 室内堂席：仅主线急务且提供有效单字印时渲染朱砂石印，彻底杜绝将双字词硬截成莫名单字方印
        const showPrioritySeal = Boolean(isPrimary && rawSeal && rawSeal.length === 1);
        return `
          <button type="button" class="ink-choice-slip ${escapeHtml(itemClass)} ${variantItemClass} ${tierClass}" ${extraAttrs}>
            ${showPrioritySeal
              ? `<span class="dialogue-ribbon-seal is-cinnabar-seal" aria-hidden="true">${escapeHtml(rawSeal)}</span>`
              : `<span class="dialogue-ribbon-diamond ${isPrimary ? 'is-priority-pip' : ''}" aria-hidden="true"></span>`}
            <span class="dialogue-ribbon-body">
              <span class="dialogue-ribbon-title">${escapeHtml(title)}</span>
              ${ch.subNote ? `<span class="dialogue-ribbon-sub">${escapeHtml(ch.subNote)}</span>` : ''}
            </span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

/**
 * 原件 3：无框单行笔墨数值跃迁题记（去彩色胶囊盒子化，如「三日程 · 气力 100 ➔ 58 · 盘缠 300文 ➔ 150文」）
 */
export function renderSongStatTransitionHtml(items = []) {
  const parts = items.map((item) => {
    if (item.seal) {
      return `<strong class="ink-trans-lead ${item.tone ? `tone-${escapeHtml(item.tone)}` : ''}">${escapeHtml(item.seal)}</strong>`;
    }
    const hasJump = item.to !== undefined && item.to !== null && String(item.to) !== String(item.from);
    return `<span class="ink-trans-seg ${item.warn ? 'is-warn' : ''}">${escapeHtml(item.label || '')} ${escapeHtml(String(item.from ?? ''))}${hasJump ? ` <span class="trans-arrow" aria-hidden="true">➔</span> <strong class="trans-to">${escapeHtml(String(item.to))}</strong>` : ''}</span>`;
  });
  return `<div class="song-stat-transition-strip">${parts.join('<span class="ink-trans-dot" aria-hidden="true">·</span>')}</div>`;
}

/**
 * 原件 4：宋式素绢天青牌匾点选组（全面取代网页 <select> 下拉框）
 */
export function renderSongPlaquePickerHtml({
  groupKey,
  options = [],
  selectedValue = ''
} = {}) {
  return `
    <div class="song-plaque-picker" role="radiogroup" data-picker-group="${escapeHtml(groupKey)}">
      ${options.map((opt) => {
        const picked = String(opt.value) === String(selectedValue);
        return `
          <button
            type="button"
            class="song-plaque-option ${picked ? 'is-picked' : ''}"
            data-plaque-group="${escapeHtml(groupKey)}"
            data-plaque-val="${escapeHtml(String(opt.value))}"
            aria-pressed="${picked ? 'true' : 'false'}"
          >
            <span class="plaque-opt-dot" aria-hidden="true"></span>
            <span>${escapeHtml(opt.label)}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function summarizeSingleClause(poeticNote = '') {
  const clauses = String(poeticNote || '').split(/[，。；]/).map((s) => s.trim()).filter(Boolean);
  if (clauses.length === 0) return '';
  return clauses.slice(0, 2).join('，');
}

/**
 * 原件 5：大地图据点三层留白宋画笺（彻底清退嵌套子框、头像小盒与彩色胶囊堆叠）
 * 第一层：108px 城池宋画渐隐头图（含阵营印与城名）
 * 第二层：单句镇守态势轻语（或战云隔绝语）
 * 第三层：单行无框笔墨路程跃迁 + 单枚行脚主令键
 */
export function renderSongWorldNodeDossierHtml({
  node,
  adminTitle = '',
  scenarioId = '1134_shaoxing',
  poeticNote = '',
  intelView = { visibility: 'clear', exactTroops: null },
  route = null,
  currentStamina = 100,
  currentPurse = 0,
  governorChar = null,
  sceneBannerSrc = '',
  isHere = false,
  formatCurrencyFn = (v) => `${v}贯`,
  manifestIndex = null
} = {}) {
  const isFogged = intelView?.visibility === 'fog';
  const nodeDef = NODE_MAP[node?.id] || node || {};
  const sealMeta = FACTION_SEAL_META[node?.faction] || FACTION_SEAL_META.song_court;
  const banner = sceneBannerSrc || resolveNodeSceneBannerSrc(node, manifestIndex);
  const shortClause = summarizeSingleClause(poeticNote);
  const pureName = resolveNodeMapName(nodeDef, scenarioId) || String(node?.name || '').replace(/（[^）]*）|\([^)]*\)/g, '');
  const subAdmin = adminTitle || resolveNodeAdminTitle(nodeDef, scenarioId);
  const { enterVerb } = resolveNodeEntryLabels(nodeDef);

  const nextStamina = route ? Math.max(15, currentStamina - (route.estStamina || 0)) : currentStamina;
  const nextPurse = route ? Math.max(0, Math.round((currentPurse - (route.estSilver || 0)) * 1000) / 1000) : currentPurse;
  const shortFunds = Boolean(route && currentPurse < (route.estSilver || 0));

  const troopClause = !isFogged && intelView?.exactTroops !== null && intelView?.exactTroops !== undefined
    ? `领兵${Number(intelView.exactTroops).toLocaleString()}驻守`
    : '坐镇于此';

  const situationLineHtml = isFogged
    ? '河朔战云遮断，守将与虚实待探。'
    : governorChar
      ? `<strong>${escapeHtml(governorChar.name)}</strong>${escapeHtml(troopClause)}${shortClause ? `，${escapeHtml(shortClause)}` : ''}。`
      : `${escapeHtml(shortClause || '山河形胜，商旅往来')}。`;

  const transitionHtml = isHere
    ? ''
    : route
      ? renderSongStatTransitionHtml([
          { seal: formatSongDaysLabel(route.totalDays), tone: 'cinnabar' },
          { label: '气力', from: currentStamina, to: nextStamina, warn: nextStamina <= 20 },
          { label: '盘缠', from: formatCurrencyFn(currentPurse), to: formatCurrencyFn(nextPurse), warn: shortFunds }
        ])
      : '';

  return `
    <div class="node-dossier-card ${isFogged ? 'is-fogged' : ''}">
      <div class="node-dossier-banner">
        <img class="node-dossier-banner-img" src="${escapeHtml(banner)}" alt="${escapeHtml(pureName || '山河据点')}" />
        <div class="node-dossier-scrim"></div>
        ${isFogged ? '<span class="node-fog-seal">战云隔绝</span>' : ''}
        <div class="node-dossier-head">
          <span class="node-faction-chop is-seal-${escapeHtml(sealMeta.sealTone || 'cinnabar')}">${escapeHtml(sealMeta.char)}</span>
          <div class="node-dossier-titles">
            <strong class="node-dossier-title">${escapeHtml(pureName)}</strong>
            ${subAdmin ? `<span class="node-dossier-admin">${escapeHtml(subAdmin)}</span>` : ''}
          </div>
        </div>
      </div>

      <div class="node-dossier-body">
        <p class="node-dossier-poetic">${situationLineHtml}</p>
        ${intelView?.secretPlots?.length ? `<div class="node-secret-ribbon">${escapeHtml(intelView.secretPlots[0])}</div>` : ''}
        ${transitionHtml}
        <div class="node-dossier-actions">
          ${isHere
            ? `<button type="button" class="song-btn song-btn-cinnabar node-dossier-cta" id="btn-enter-node">${escapeHtml(enterVerb)}</button>`
            : `<button type="button" class="song-btn song-btn-celadon node-dossier-cta" id="btn-travel-node">启程前往</button>`}
        </div>
      </div>
    </div>
  `;
}

/**
 * 原件 6：宋裱熟绢通用卷轴模态框外壳
 */
export function renderSongModalShellHtml({
  seal = '卷',
  title = '',
  subtitle = '',
  actionsHtml = '',
  bodyHtml = '',
  footerHtml = ''
} = {}) {
  return `
    <div class="song-modal-shell">
      <div class="song-modal-head">
        <div class="song-modal-title-group">
          <span class="cinnabar-seal song-plaque-seal">${escapeHtml(seal)}</span>
          <div>
            <h3 class="song-modal-title">${escapeHtml(title)}</h3>
            ${subtitle ? `<div class="song-modal-sub">${escapeHtml(subtitle)}</div>` : ''}
          </div>
        </div>
        <div class="song-modal-head-actions">
          ${actionsHtml}
        </div>
      </div>
      <div class="song-modal-body">
        ${bodyHtml}
      </div>
      ${footerHtml ? `<div class="song-modal-foot">${footerHtml}</div>` : ''}
    </div>
  `;
}
