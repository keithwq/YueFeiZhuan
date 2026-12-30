/**
 * SPEC-106 / SPEC-107 / SPEC-108: 完整四级宋画资产解析器（AssetResolver）与表现层中文映射
 * Level 1) 活画循环视频 (evt_<id>_loop.webm，受 prefers-reduced-motion 约束)
 * Level 2) 具名英雄 WebP（显式 portraitId 或自动匹配 hero_<id>.webp）
 * Level 3) A 级职业/性别原型 WebP（11 席覆盖全编年史 40 人物且男女零错配）
 * Level 4) 「仿古熟绢 + 宋刻题跋 + 朱砂篆印」高雅占位
 * 永久零廉价几何小人 SVG
 */

const FACTION_SEAL_LABELS = Object.freeze({
  song_yue: '岳家军印',
  song_han: '淮东帅印',
  song_court: '大宋官印',
  jin_yanjing: '北国帅印',
  wei_qi: '伪齐旧印',
  loyalist_band: '忠义山河',
  dongting_rebels: '洞庭水印'
});

const BATTLE_BACKDROPS = Object.freeze({
  frozen_yellow_river: './assets/map/tac_bg_frozen_river_hd.jpg',
  huangtiandang_river: './assets/map/tac_bg_river_crossing_hd.jpg',
  xianren_mountain_pass: './assets/map/tac_bg_mountain_pass_hd.jpg',
  xiangyang_siege: './assets/map/tac_bg_walled_siege_hd.jpg'
});

export const SKILL_LABEL_ZH = Object.freeze({
  strategy: '兵略',
  martial: '武艺',
  governance: '政事理财',
  rhetoric: '纵横辩才',
  commerce: '市舶商算',
  craftMed: '营造医道',
  arts: '诗词风雅'
});

export const RANK_TIER_LABEL_ZH = Object.freeze({
  junior_officer: '低阶小校（自领一营）',
  colonel: '统制偏将（领两营）',
  commander: '大帅统制（全军号令）',
  marshal: '宣抚大帅（节制诸军）'
});

export const STANCE_LABEL_ZH = Object.freeze({
  fierce: '猛攻',
  steady: '稳守',
  feint: '卖破绽'
});

const SCENE_META = Object.freeze({
  scene_fanlou_pavilion: {
    title: '汴京樊楼 · 临安丰乐楼夜宴卷',
    subtitle: '雕梁画栋酒旗风，华灯初上暗流涌'
  },
  scene_washe_teahouse: {
    title: '瓦舍勾栏 · 茶肆粉壁说书卷',
    subtitle: '一壶清茶论天下，粉壁题墨留奇闻'
  },
  scene_xuyi_reed_ferry: {
    title: '盱眙榷场 · 芦苇荡黑渡卷',
    subtitle: '淮水寒烟芦荻深，两界盐马暗渡津'
  },
  scene_ezhou_camp: {
    title: '鄂州帅司 · 校场军屯演武卷',
    subtitle: '大江东去旌旗肃，背嵬精锐砺锋寒'
  }
});

export function formatFieldDescriptionZh(text) {
  return String(text ?? '')
    .replaceAll('(fierce)', '（猛攻）')
    .replaceAll('（fierce）', '（猛攻）')
    .replaceAll('(steady)', '（稳守）')
    .replaceAll('（steady）', '（稳守）')
    .replaceAll('(feint)', '（卖破绽）')
    .replaceAll('（feint）', '（卖破绽）')
    .replaceAll('兵权层级=commander', `兵权层级=${RANK_TIER_LABEL_ZH.commander}`)
    .replaceAll('兵权层级=junior_officer', `兵权层级=${RANK_TIER_LABEL_ZH.junior_officer}`)
    .replaceAll('兵权层级=colonel', `兵权层级=${RANK_TIER_LABEL_ZH.colonel}`)
    .replaceAll('兵权层级=marshal', `兵权层级=${RANK_TIER_LABEL_ZH.marshal}`);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const STAGE_CUTOUT_BY_FILENAME = Object.freeze({
  'portrait_yue_fei_youth_unarmed.jpg': './assets/prologue/portrait_yue_fei_youth_unarmed_cutout.png',
  'portrait_yue_fei_youth.jpg': './assets/prologue/portrait_yue_fei_youth_cutout.png',
  'portrait_yue_fei_youth_fierce.jpg': './assets/prologue/portrait_yue_fei_youth_fierce_cutout.png',
  'portrait_yue_fei_young_officer.jpg': './assets/prologue/portrait_yue_fei_young_officer_cutout.png',
  'portrait_mother_yao_solemn.jpg': './assets/prologue/portrait_mother_yao_solemn_cutout.png',
  'portrait_niu_gao_youth.jpg': './assets/prologue/portrait_niu_gao_youth_cutout.png',
  'portrait_niu_gao_youth_angry.jpg': './assets/prologue/portrait_niu_gao_youth_angry_cutout.png',
  'hero_zhou_tong.webp': './assets/portraits/cutouts/hero_zhou_tong_cutout.png',
  'hero_liang_xing.webp': './assets/portraits/cutouts/hero_liang_xing_cutout.png',
  'arch_master_artisan.webp': './assets/portraits/cutouts/arch_master_artisan_cutout.png',
  'arch_medical_saint.webp': './assets/portraits/cutouts/arch_medical_saint_cutout.png',
  'arch_merchant_tycoon.webp': './assets/portraits/cutouts/arch_merchant_tycoon_cutout.png',
  'arch_inquisitor_spymaster.webp': './assets/portraits/cutouts/arch_inquisitor_spymaster_cutout.png',
  'hero_yue_fei.webp': './assets/portraits/cutouts/hero_yue_fei_cutout.png',
  'hero_zong_ze.webp': './assets/portraits/cutouts/hero_zong_ze_cutout.png',
  'hero_zhang_xian.webp': './assets/portraits/cutouts/hero_zhang_xian_cutout.png',
  'hero_niu_gao.webp': './assets/portraits/cutouts/hero_niu_gao_cutout.png',
  'hero_han_shizhong.webp': './assets/portraits/cutouts/hero_han_shizhong_cutout.png',
  'hero_liang_hongyu.webp': './assets/portraits/cutouts/hero_liang_hongyu_cutout.png',
  'hero_li_qingzhao.webp': './assets/portraits/cutouts/hero_li_qingzhao_cutout.png'
});

const PROLOGUE_WINTER_MARKET_BACKDROP = './assets/prologue/bg_tangyin_rice_shop_winter.jpg';
const PROLOGUE_ZHOUTONG_INNER_HALL_BACKDROP = './assets/prologue/bg_zhoutong_inner_hall.jpg';
const PROLOGUE_MOTHER_YAO_CALM_CUTOUT = './assets/prologue/portrait_mother_yao_cutout.png';
const PROLOGUE_MOTHER_YAO_SOLEMN_CUTOUT = './assets/prologue/portrait_mother_yao_solemn_cutout.png';
const PROLOGUE_WANG_GUI_YOUTH_CUTOUT = './assets/prologue/portrait_wang_gui_youth.png';

function mapPathToCutoutIfAvailable(rawSrc) {
  if (!rawSrc) return { src: rawSrc, cutout: false };
  const s = String(rawSrc);
  if (s.endsWith('_cutout.png') || s.endsWith('portrait_wang_gui_youth.png')) {
    return { src: s, cutout: true };
  }
  const base = s.split('/').pop();
  if (base && STAGE_CUTOUT_BY_FILENAME[base]) {
    return { src: STAGE_CUTOUT_BY_FILENAME[base], cutout: true };
  }
  return { src: s, cutout: false };
}

export function indexArtManifest(manifestJson) {
  const portraitsById = new Map();
  const eventsById = new Map();
  const eventVideosById = new Map();
  const scenesById = new Map();
  const uiTexturesById = new Map();
  const cutoutsById = new Map();
  const prologueScenesById = new Map();
  const villageOverlaysById = new Map();

  for (const item of manifestJson?.assets || []) {
    if (!item?.path) continue;
    const webPath = item.path.startsWith('./') ? item.path : `./${item.path}`;
    if (item.domain === 'portrait_hero' || item.domain === 'portrait_archetype') {
      portraitsById.set(item.id, webPath);
    } else if (item.domain === 'event_still') {
      eventsById.set(item.id, webPath);
    } else if (item.domain === 'event_living_loop') {
      const baseEventId = item.eventId || item.id.replace(/_loop$/, '');
      eventVideosById.set(baseEventId, webPath);
    } else if (item.domain === 'scene_scroll') {
      scenesById.set(item.id, webPath);
    } else if (item.domain === 'ui_texture') {
      uiTexturesById.set(item.id, webPath);
    }
  }
  for (const item of manifestJson?.wave46PrologueAssets || []) {
    if (!item?.path) continue;
    const webPath = item.path.startsWith('./') ? item.path : `./${item.path}`;
    if (item.domain === 'portrait_cutout') {
      cutoutsById.set(item.id, webPath);
    } else if (item.domain === 'prologue_scene') {
      prologueScenesById.set(item.id, webPath);
    } else if (item.domain === 'village_overlay') {
      villageOverlaysById.set(item.id, webPath);
    }
  }
  return {
    portraitsById,
    eventsById,
    eventVideosById,
    scenesById,
    uiTexturesById,
    cutoutsById,
    prologueScenesById,
    villageOverlaysById,
    worldMapSrc: './assets/map/san11_shanhe_relief_hd.jpg'
  };
}

export async function loadArtManifest(manifestUrl = './assets/art_manifest.json') {
  try {
    const resp = await fetch(manifestUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = await resp.json();
    return indexArtManifest(json);
  } catch {
    return indexArtManifest({ assets: [] });
  }
}

/**
 * Level 3 原型推断：仅对具备真实职业/差遣/修为元数据的人物推断最匹配的宋代原型，
 * 无元数据对象返回 null 以严格保留 Level 4 熟绢题跋降级契约。
 */
export function pickArchetypeIdForCharacter(character) {
  if (!character) return null;
  if (character.archetypeId) return character.archetypeId;

  const post = character.initialPost || character.positions?.[0] || null;
  const skills = character.skills || null;
  if (!post && !skills) return null;

  // 女性无专属立绘角色统一匹配宋代才女/女官原型，杜绝胡须男性原型错配
  if (character.gender === 'F') {
    return 'arch_noble_scholar_lady';
  }

  const postType = post?.type || '';
  const postTitle = String(post?.postTitle || '');

  if (character.id === 'zhao_gou' || /皇帝|康王|高宗|宗室|摄政/.test(postTitle)) {
    return 'arch_sovereign';
  }
  if (postType === 'bandit_chief' || /寨主|水寨|天王|义军/.test(postTitle)) {
    return 'arch_greenwood_overlord';
  }
  if (postType === 'merchant_owner' || /商|东家|牙人|巨贾|盐/.test(postTitle)) {
    return 'arch_merchant_tycoon';
  }
  if (postType === 'envoy_spy' || /御史|密探|台谏|正言|皇城/.test(postTitle)) {
    return 'arch_inquisitor_spymaster';
  }
  if (/医|惠民/.test(postTitle)) {
    return 'arch_medical_saint';
  }
  if (/宗师|大侠|神射|剑客/.test(postTitle)) {
    return 'arch_martial_grandmaster';
  }
  if (skills && skills.craftMed >= 85 && (skills.martial || 0) < 82) {
    return 'arch_master_artisan';
  }
  if (skills && ((skills.martial || 0) >= 82 || ((skills.strategy || 0) >= 84 && (skills.governance || 0) < 88))) {
    return 'arch_frontier_marshal';
  }
  if (skills && (skills.arts || 0) >= 90 && (postType === 'commoner' || /大儒|词宗|书院|春秋/.test(postTitle))) {
    return 'arch_literary_master';
  }
  return 'arch_civil_minister';
}

export function resolvePortraitAsset(character, manifestIndex, context = null) {
  if (context && (context.prologue || context.youth)) {
    const cid = character?.id || '';
    if (cid === 'wang_gui') {
      return {
        kind: 'webp',
        tier: 'prologue_youth',
        cutout: true,
        src: manifestIndex?.cutoutsById?.get('portrait_wang_gui_youth') || PROLOGUE_WANG_GUI_YOUTH_CUTOUT,
        alt: `${character?.name || '少年王贵'}宋画立绘`,
        fallbackPlaque: buildPlaqueData(character)
      };
    }
    if (cid === 'yao_shi' || cid === 'mother_yao') {
      const isSolemn = context.pose === 'solemn';
      return {
        kind: 'webp',
        tier: 'prologue_youth',
        cutout: true,
        src: isSolemn
          ? (manifestIndex?.cutoutsById?.get('portrait_mother_yao_solemn_cutout') || PROLOGUE_MOTHER_YAO_SOLEMN_CUTOUT)
          : (manifestIndex?.cutoutsById?.get('portrait_mother_yao_cutout') || PROLOGUE_MOTHER_YAO_CALM_CUTOUT),
        alt: `${character?.name || '母亲姚氏'}宋画立绘`,
        fallbackPlaque: buildPlaqueData(character)
      };
    }
  }
  const pid = character?.portraitId;
  // Level 2a: 显式具名英雄 portraitId（非 arch_* 原型）
  if (pid && !pid.startsWith('arch_') && manifestIndex?.portraitsById?.has(pid)) {
    return {
      kind: 'webp',
      tier: 'explicit',
      src: manifestIndex.portraitsById.get(pid),
      alt: `${character.name}宋画立绘`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }
  // Level 2b: 按 character.id 自动索引具名英雄 WebP（优先级高于数据层旧 arch_* 原型，如 xu_miaoyun）
  const autoHeroId = character?.id ? `hero_${character.id}` : null;
  if (autoHeroId && manifestIndex?.portraitsById?.has(autoHeroId)) {
    return {
      kind: 'webp',
      tier: 'hero_auto',
      src: manifestIndex.portraitsById.get(autoHeroId),
      alt: `${character.name}宋画立绘`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }
  // Level 2c / 3a: 显式指定的原型 portraitId（如 arch_medical_saint）
  if (pid && manifestIndex?.portraitsById?.has(pid)) {
    return {
      kind: 'webp',
      tier: 'explicit_archetype',
      src: manifestIndex.portraitsById.get(pid),
      alt: `${character.name}宋画原型立绘`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }
  // Level 3b: A 级职业/性别原型 WebP 智能推断
  const archId = pickArchetypeIdForCharacter(character);
  if (archId && manifestIndex?.portraitsById?.has(archId)) {
    return {
      kind: 'webp',
      tier: 'archetype',
      archetypeId: archId,
      src: manifestIndex.portraitsById.get(archId),
      alt: `${character.name}宋画原型立绘`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }
  // Level 4: 仿古熟绢 + 宋刻题跋 + 朱砂篆印
  return buildPlaqueData(character);
}

function buildPlaqueData(character) {
  const faction = character?.faction || 'song_court';
  return {
    kind: 'silk_plaque',
    title: character?.name || '无名氏',
    courtesy: character?.courtesy ? `字·${character.courtesy}` : '宋代人物',
    sealText: FACTION_SEAL_LABELS[faction] || '千里江山',
    factionTint: faction
  };
}

export function resolveEventScrollAsset(eventId, manifestIndex) {
  if (eventId && manifestIndex?.eventsById?.has(eventId)) {
    return {
      kind: 'webp',
      src: manifestIndex.eventsById.get(eventId),
      videoSrc: manifestIndex?.eventVideosById?.get(eventId) || null,
      alt: `宋画事件横卷 ${eventId}`
    };
  }
  return {
    kind: 'silk_plaque',
    title: '山河风月纪事卷',
    courtesy: '大宋史馆题跋',
    sealText: '青史留痕',
    factionTint: 'song_court'
  };
}

export function resolveSettlementSceneAsset(node, manifestIndex, preferredSceneId = null) {
  let sceneId = preferredSceneId;
  if (!sceneId) {
    const nid = node?.id || '';
    if (nid === 'linan' || nid === 'kaifeng') {
      sceneId = node?.prosperity === 'prosperous' ? 'scene_fanlou_pavilion' : 'scene_washe_teahouse';
    } else if (nid === 'xuyi_market' || nid === 'dengzhou_market' || nid === 'fengling_ferry' || nid === 'huangtiandang') {
      sceneId = 'scene_xuyi_reed_ferry';
    } else if (node?.prosperity === 'prosperous') {
      sceneId = 'scene_washe_teahouse';
    } else {
      sceneId = 'scene_ezhou_camp';
    }
  }
  const meta = SCENE_META[sceneId] || {
    title: `${node?.name || '大宋聚落'} · 风俗长卷`,
    subtitle: '千里江山烟火处，昼夜无禁阅浮生'
  };
  if (sceneId && manifestIndex?.scenesById?.has(sceneId)) {
    return {
      kind: 'webp',
      sceneId,
      src: manifestIndex.scenesById.get(sceneId),
      alt: meta.title,
      title: meta.title,
      subtitle: meta.subtitle
    };
  }
  return {
    kind: 'silk_plaque',
    sceneId,
    title: meta.title,
    courtesy: meta.subtitle,
    sealText: '宋画长卷',
    factionTint: node?.faction || 'song_court'
  };
}

export function resolveStagePortraitAsset(character, manifestIndex, customImgSrc = null, context = {}) {
  const cid = character?.id || '';
  const rawCustom = customImgSrc ? String(customImgSrc) : '';
  const isPrologue = Boolean(context?.prologue || context?.youth);
  const isMotherYao = cid === 'yao_shi' || cid === 'mother_yao' || (isPrologue && rawCustom.includes('hero_song_wusao'));

  if (isMotherYao) {
    const isSolemn = context?.pose === 'solemn' || rawCustom.includes('portrait_mother_yao_solemn');
    const src = isSolemn
      ? (manifestIndex?.cutoutsById?.get('portrait_mother_yao_solemn_cutout') || PROLOGUE_MOTHER_YAO_SOLEMN_CUTOUT)
      : (manifestIndex?.cutoutsById?.get('portrait_mother_yao_cutout') || PROLOGUE_MOTHER_YAO_CALM_CUTOUT);
    return {
      kind: 'cutout',
      cutout: true,
      src,
      alt: `${character?.name || '母亲姚氏'}宋画立绘`,
      fallbackPlaque: buildPlaqueData(character || { name: '母亲姚氏', courtesy: '慈母' })
    };
  }

  if (isPrologue && cid === 'wang_gui') {
    return {
      kind: 'cutout',
      cutout: true,
      src: manifestIndex?.cutoutsById?.get('portrait_wang_gui_youth') || PROLOGUE_WANG_GUI_YOUTH_CUTOUT,
      alt: `${character?.name || '少年王贵'}宋画立绘`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }

  if (rawCustom) {
    const mapped = mapPathToCutoutIfAvailable(rawCustom);
    return {
      kind: mapped.cutout ? 'cutout' : 'webp',
      cutout: mapped.cutout,
      src: mapped.src,
      alt: `${character?.name || '宋画立绘'}`,
      fallbackPlaque: buildPlaqueData(character)
    };
  }

  const base = resolvePortraitAsset(character, manifestIndex, context);
  if (base?.kind === 'webp' && base.src) {
    const mapped = mapPathToCutoutIfAvailable(base.src);
    return {
      ...base,
      kind: mapped.cutout ? 'cutout' : base.kind,
      cutout: Boolean(base.cutout || mapped.cutout),
      src: mapped.src
    };
  }
  return base;
}

export function resolvePrologueSceneBackdrop(interiorOrScene, manifestIndex = null) {
  if (!interiorOrScene) return './assets/prologue/bg_yue_cottage_dawn.jpg';
  if (typeof interiorOrScene === 'string') {
    const key = interiorOrScene;
    if (key.startsWith('market_') || key === 'tangyin_market') {
      return manifestIndex?.prologueScenesById?.get('bg_tangyin_rice_shop_winter') || PROLOGUE_WINTER_MARKET_BACKDROP;
    }
    if (key === 'zhoutong_inner_hall' || key === 'zhoutong_spear_entrust') {
      return manifestIndex?.prologueScenesById?.get('bg_zhoutong_inner_hall') || PROLOGUE_ZHOUTONG_INNER_HALL_BACKDROP;
    }
    return key;
  }
  const locId = interiorOrScene.locationId || '';
  const access = interiorOrScene.accessLevel || '';
  if (locId === 'market' || access === 'tangyin_market_street') {
    return manifestIndex?.prologueScenesById?.get('bg_tangyin_rice_shop_winter') || PROLOGUE_WINTER_MARKET_BACKDROP;
  }
  if (access === 'yard_inner_master') {
    return manifestIndex?.prologueScenesById?.get('bg_zhoutong_inner_hall') || PROLOGUE_ZHOUTONG_INNER_HALL_BACKDROP;
  }
  return interiorOrScene.backdropSrc || './assets/prologue/bg_yue_cottage_dawn.jpg';
}

export function resolveBattleBackdrop(templateId) {
  return BATTLE_BACKDROPS[templateId] || BATTLE_BACKDROPS.frozen_yellow_river;
}

export function renderSilkPlaqueMarkup(plaque, extraClass = '') {
  return `
    <div class="silk-plaque ${escapeHtml(extraClass)}">
      <div>
        <div class="silk-plaque-title">${escapeHtml(plaque.title)}</div>
        <div class="silk-plaque-sub">${escapeHtml(plaque.courtesy || '')}</div>
      </div>
      <span class="cinnabar-seal">${escapeHtml(plaque.sealText || '千里江山')}</span>
    </div>
  `;
}

export function renderPortraitHtml(character, manifestIndex, imgClass = 'portrait-img') {
  const resolved = resolvePortraitAsset(character, manifestIndex);
  if (resolved.kind === 'webp') {
    const fallbackAttr = escapeHtml(
      `${resolved.fallbackPlaque.title}|${resolved.fallbackPlaque.courtesy}|${resolved.fallbackPlaque.sealText}`
    );
    return `<img class="${escapeHtml(imgClass)}" src="${escapeHtml(resolved.src)}" alt="${escapeHtml(resolved.alt)}" data-silk-fallback="${fallbackAttr}" />`;
  }
  return renderSilkPlaqueMarkup(resolved);
}

/**
 * 为容器内所有图片挂载无闪烁熟绢题跋降级，杜绝任何 naturalWidth === 0 破图图标
 */
export function attachSilkFallbackHandlers(rootEl) {
  if (!rootEl) return;
  for (const img of rootEl.querySelectorAll('img[data-silk-fallback]')) {
    if (img.dataset.boundFallback) continue;
    img.dataset.boundFallback = '1';
    img.addEventListener('error', () => {
      const [title, courtesy, sealText] = String(img.dataset.silkFallback || '无名氏|宋刻题跋|千里江山').split('|');
      const wrapper = document.createElement('div');
      wrapper.innerHTML = renderSilkPlaqueMarkup({ title, courtesy, sealText });
      img.replaceWith(wrapper.firstElementChild);
    });
  }
}
