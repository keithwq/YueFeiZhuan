/**
 * 《岳飞传：千里江山 × 三国志14》宋画工笔 SVG 半身立绘程序化生成器
 * 供 src/ui/tactical_board_16x12.js 三国志14阵型横牌、侧栏主将框与右上角战法斜切特写直出调用
 */
import { getPersonageById } from '../data/personages_combat.js';

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || 'song_general');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolvePersonagePortraitSpec(personageRef, { state = null, forceCombatAttire = false } = {}) {
  const found = getPersonageById(personageRef) || (typeof personageRef === 'object' ? personageRef : null);
  const name = found?.name || (typeof personageRef === 'string' ? personageRef.replace(/^hero_/, '') : '宋将');
  const id = found?.id || (typeof personageRef === 'string' ? personageRef : `p_${hashStr(name)}`);
  const year = state?.currentYear || 1134;
  const birthYear = found?.birthYear || (name === '岳云' ? 1119 : name === '宗泽' ? 1060 : name === '完颜娄室' ? 1078 : 1098);
  const age = Math.max(18, Math.min(78, year - birthYear));
  const gender = found?.gender || (/夫人|娘|姬|红玉|清照/.test(name) ? 'F' : 'M');
  const faction = found?.faction || (/完颜|兀术/.test(name) ? 'jin_yanjing' : /刘豫/.test(name) ? 'wei_qi' : 'song_yue');
  const role = found?.role || found?.primaryCareerArchetype || (forceCombatAttire ? 'frontier_marshal' : 'civil_minister');

  let culture = 'song';
  let cultureLabel = '大宋';
  if (faction.startsWith('jin_') || found?.tier === 'jurchen_royalty' || /完颜/.test(name)) {
    culture = 'jurchen';
    cultureLabel = '女真金军';
  } else if (faction === 'western_xia') {
    culture = 'xixia';
    cultureLabel = '西夏党项';
  } else if (faction === 'wei_qi') {
    culture = 'weiqi';
    cultureLabel = '伪齐';
  } else if (faction === 'frontier_dali_steppe') {
    culture = 'steppe';
    cultureLabel = '塞北诸部';
  }

  const isCombat = Boolean(
    forceCombatAttire ||
    role === 'frontier_marshal' ||
    role === 'martial_grandmaster' ||
    gender === 'F' && name === '梁红玉'
  );

  let attireLabel = '山文铁铠';
  if (culture === 'jurchen') {
    attireLabel = isCombat ? '铁浮屠重甲' : '貂裘金袍';
  } else if (culture === 'xixia') {
    attireLabel = isCombat ? '铁鹞子黑甲' : '党项锦袍';
  } else if (culture === 'weiqi') {
    attireLabel = isCombat ? '步甲兜鍪' : '齐廷绯袍';
  } else if (gender === 'F' && isCombat) {
    attireLabel = '凤翅红缨甲';
  } else if (gender === 'F') {
    attireLabel = '宋制褙子';
  } else if (!isCombat) {
    attireLabel = '展脚幞头袍';
  }

  const ageLabel = age <= 24 ? `少年 · ${age}岁` : age <= 45 ? `壮年 · ${age}岁` : age <= 59 ? `中坚 · ${age}岁` : `宿将 · ${age}岁`;

  return {
    personageId: id,
    name,
    gender,
    faction,
    role,
    culture,
    cultureLabel,
    attireLabel,
    age,
    ageLabel,
    isCombat,
    seed: hashStr(`${id}_${name}`)
  };
}

export function generatePersonagePortraitSvg(personageRef, { state = null, forceCombatAttire = false, size = 64, showSeal = true } = {}) {
  const spec = resolvePersonagePortraitSpec(personageRef, { state, forceCombatAttire });
  const uid = `sgp_${spec.seed.toString(36)}_${size}`;
  const isFemale = spec.gender === 'F';
  const isElder = spec.age >= 55;
  const isYouth = spec.age <= 24;

  // 矿彩底色（《千里江山图》宋绢设色）
  const bgPalette = {
    song: ['#243f48', '#15252b', '#d9b56c'],
    jurchen: ['#26354a', '#141d28', '#8ec6ea'],
    xixia: ['#3a2846', '#1e1326', '#d8a8ff'],
    weiqi: ['#3b3d24', '#1d1e12', '#d2d48c'],
    steppe: ['#2d4239', '#16241f', '#b2decb']
  }[spec.culture] || ['#243f48', '#15252b', '#d9b56c'];

  const robeColors = {
    song: spec.isCombat ? ['#a82e24', '#721d17', '#e3ba60'] : ['#2d646b', '#1b3e44', '#dfb868'],
    jurchen: spec.isCombat ? ['#1f4f7c', '#12304c', '#a9d4f2'] : ['#3d4a58', '#222b36', '#d8c39a'],
    xixia: ['#5a3173', '#361c46', '#dfba73'],
    weiqi: ['#595e28', '#333614', '#d8ce7a'],
    steppe: ['#3b6352', '#213a2f', '#d5c188']
  }[spec.culture] || ['#a82e24', '#721d17', '#e3ba60'];

  const skinTone = isFemale ? '#f5dfcb' : spec.culture === 'jurchen' ? '#e4bfa0' : '#ebd0b3';
  const hairColor = isElder ? '#b9b5ab' : spec.culture === 'jurchen' ? '#201e20' : '#1b1a1c';
  const armorSilver = spec.culture === 'jurchen' ? '#708498' : '#b7b2a4';
  const armorDark = spec.culture === 'jurchen' ? '#364556' : '#5e5b52';

  // 头盔/幞头绘制
  let headgearSvg = '';
  if (spec.isCombat) {
    if (spec.culture === 'jurchen') {
      headgearSvg = `
        <path d="M26 37 C26 16, 74 16, 74 37 L77 45 L67 40 L33 40 L23 45 Z" fill="${armorDark}" stroke="#232c36" stroke-width="1.4"/>
        <path d="M47 18 L50 8 L53 18 Z" fill="#c83c32"/>
        <path d="M28 36 Q50 28 72 36" fill="none" stroke="${robeColors[2]}" stroke-width="2.2"/>
        <path d="M22 44 L17 60 L26 58 Z" fill="#6b523e" stroke="#2f2318" stroke-width="1"/>
        <path d="M78 44 L83 60 L74 58 Z" fill="#6b523e" stroke="#2f2318" stroke-width="1"/>
      `;
    } else if (spec.culture === 'xixia') {
      headgearSvg = `
        <path d="M29 36 L50 8 L71 36 Z" fill="#322b3a" stroke="${robeColors[2]}" stroke-width="1.4"/>
        <path d="M26 36 Q50 30 74 36 L76 43 L24 43 Z" fill="#463e52" stroke="#1e1824" stroke-width="1.2"/>
      `;
    } else if (isFemale) {
      headgearSvg = `
        <path d="M29 37 C30 19, 70 19, 71 37 Z" fill="#b82420" stroke="${robeColors[2]}" stroke-width="1.5"/>
        <path d="M25 22 L38 30 L28 34 Z" fill="#ffd97a" stroke="#8a5a18" stroke-width="1"/>
        <path d="M75 22 L62 30 L72 34 Z" fill="#ffd97a" stroke="#8a5a18" stroke-width="1"/>
        <path d="M48 18 C43 6, 57 4, 52 18 Z" fill="#ff4838"/>
        <circle cx="50" cy="24" r="3.2" fill="#ffe078"/>
      `;
    } else {
      // 宋制兜鍪 + 红缨
      headgearSvg = `
        <path d="M27 38 C28 16, 72 16, 73 38 L78 47 L67 42 L33 42 L22 47 Z" fill="${armorSilver}" stroke="#3e3a32" stroke-width="1.4"/>
        <path d="M29 34 Q50 26 71 34" fill="none" stroke="${robeColors[2]}" stroke-width="2.4"/>
        <path d="M46 16 Q50 5 54 16 L58 20 Q50 15 42 20 Z" fill="#cf2c24"/>
        <circle cx="50" cy="22" r="2.6" fill="#ffd972"/>
      `;
    }
  } else {
    if (isFemale) {
      headgearSvg = `
        <path d="M28 40 C26 16, 74 16, 72 40 C66 28, 34 28, 28 40 Z" fill="#1d1a1c"/>
        <path d="M36 24 Q50 16 64 24" fill="none" stroke="#ffd878" stroke-width="2.2"/>
        <circle cx="50" cy="18" r="3.6" fill="#e65044"/>
      `;
    } else {
      // 宋朝展脚幞头
      headgearSvg = `
        <rect x="6" y="24" width="88" height="4.8" rx="2.4" fill="#1d1d22"/>
        <path d="M30 36 L30 22 C30 14, 70 14, 70 22 L70 36 Z" fill="#23232a" stroke="#111" stroke-width="1.2"/>
        <path d="M33 27 Q50 23 67 27" fill="none" stroke="#484852" stroke-width="1.2"/>
      `;
    }
  }

  // 胡须与年龄质感
  let facialHairSvg = '';
  if (!isFemale && !isYouth) {
    if (isElder) {
      facialHairSvg = `
        <path d="M41 59 Q50 55 59 59 Q56 64 50 63 Q44 64 41 59 Z" fill="${hairColor}"/>
        <path d="M43 63 C42 75, 50 83, 50 83 C50 83, 58 75, 57 63 Z" fill="${hairColor}" opacity="0.92"/>
      `;
    } else if (spec.culture === 'jurchen') {
      facialHairSvg = `
        <path d="M40 59 Q50 55 60 59 L56 62 Q50 59 44 62 Z" fill="${hairColor}"/>
        <path d="M46 65 Q50 74 54 65" fill="none" stroke="${hairColor}" stroke-width="2.8" stroke-linecap="round"/>
      `;
    } else {
      facialHairSvg = `
        <path d="M42 58 Q50 55 58 58" fill="none" stroke="${hairColor}" stroke-width="2" stroke-linecap="round"/>
        <path d="M45 64 C46 72, 50 76, 50 76 C50 76, 54 72, 55 64" fill="${hairColor}" opacity="0.88"/>
      `;
    }
  }

  const eyeBrowAngle = spec.isCombat ? 2.2 : 0.4;
  const sealSvg = showSeal && size >= 44
    ? `<rect x="78" y="75" width="16" height="19" rx="1.5" fill="#9e221b" stroke="#ffd884" stroke-width="0.9"/>
       <text x="86" y="88" text-anchor="middle" fill="#fff2d2" font-size="9" font-family="serif" font-weight="700">${escapeXml(spec.name.slice(0, 1))}</text>`
    : '';

  const shoulderSvg = spec.isCombat
    ? `
      <path d="M8 100 C12 73, 28 66, 50 66 C72 66, 88 73, 92 100 Z" fill="${robeColors[0]}" stroke="#231614" stroke-width="1.4"/>
      <path d="M12 78 C22 68, 35 67, 42 78 L36 98 L10 98 Z" fill="${armorSilver}" stroke="${armorDark}" stroke-width="1.2"/>
      <path d="M88 78 C78 68, 65 67, 58 78 L64 98 L90 98 Z" fill="${armorSilver}" stroke="${armorDark}" stroke-width="1.2"/>
      <path d="M35 70 L50 86 L65 70" fill="none" stroke="${robeColors[2]}" stroke-width="3.2"/>
      <circle cx="34" cy="80" r="4.5" fill="${robeColors[2]}" stroke="#5a3c12" stroke-width="1"/>
      <circle cx="66" cy="80" r="4.5" fill="${robeColors[2]}" stroke="#5a3c12" stroke-width="1"/>
      <path d="M16 86 H38 M62 86 H84 M14 93 H37 M63 93 H86" stroke="${armorDark}" stroke-width="1" opacity="0.65"/>
    `
    : `
      <path d="M10 100 C14 73, 28 66, 50 66 C72 66, 86 73, 90 100 Z" fill="${robeColors[0]}" stroke="#1d1816" stroke-width="1.4"/>
      <path d="M36 66 L50 92 L64 66" fill="none" stroke="${robeColors[2]}" stroke-width="3.6"/>
      <path d="M40 66 L50 84 L60 66" fill="${robeColors[1]}"/>
      <path d="M35 90 Q50 95 65 90" fill="none" stroke="${robeColors[2]}" stroke-width="2"/>
    `;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${escapeXml(spec.name)}宋画立绘">
  <defs>
    <radialGradient id="${uid}_bg" cx="50%" cy="32%" r="72%">
      <stop offset="0%" stop-color="${bgPalette[0]}"/>
      <stop offset="100%" stop-color="${bgPalette[1]}"/>
    </radialGradient>
    <linearGradient id="${uid}_halo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgPalette[2]}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${bgPalette[2]}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#${uid}_bg)"/>
  <circle cx="50" cy="40" r="34" fill="url(#${uid}_halo)"/>
  <path d="M0 78 Q22 60 44 74 T100 68 L100 100 L0 100 Z" fill="${bgPalette[2]}" opacity="0.12"/>
  ${shoulderSvg}
  <rect x="43" y="59" width="14" height="12" rx="3" fill="${skinTone}" opacity="0.96"/>
  <ellipse cx="32" cy="49" rx="3.4" ry="5.5" fill="${skinTone}" stroke="#8a684e" stroke-width="0.9"/>
  <ellipse cx="68" cy="49" rx="3.4" ry="5.5" fill="${skinTone}" stroke="#8a684e" stroke-width="0.9"/>
  <path d="M33 36 C33 28, 67 28, 67 36 C67 55, 60 66, 50 67 C40 66, 33 55, 33 36 Z" fill="${skinTone}" stroke="#6c4d38" stroke-width="1.2"/>
  ${headgearSvg}
  <path d="M38 ${44 - eyeBrowAngle * 0.4} Q43 ${41.2 - eyeBrowAngle} 47 ${43 + eyeBrowAngle * 0.5}" fill="none" stroke="${hairColor}" stroke-width="${isFemale ? 1.5 : 2.2}" stroke-linecap="round"/>
  <path d="M62 ${44 - eyeBrowAngle * 0.4} Q57 ${41.2 - eyeBrowAngle} 53 ${43 + eyeBrowAngle * 0.5}" fill="none" stroke="${hairColor}" stroke-width="${isFemale ? 1.5 : 2.2}" stroke-linecap="round"/>
  <ellipse cx="42.5" cy="47.5" rx="2.5" ry="1.8" fill="#1c191a"/>
  <ellipse cx="57.5" cy="47.5" rx="2.5" ry="1.8" fill="#1c191a"/>
  <circle cx="43.2" cy="47" r="0.6" fill="#fff"/>
  <circle cx="58.2" cy="47" r="0.6" fill="#fff"/>
  <path d="M50 47 L49 54 L52 54.5" fill="none" stroke="#9e7456" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M44.5 59.5 Q50 ${isFemale ? 61.8 : 60.6} 55.5 59.5" fill="none" stroke="${isFemale ? '#c84b44' : '#8c5242'}" stroke-width="${isFemale ? 2.1 : 1.5}" stroke-linecap="round"/>
  ${facialHairSvg}
  <rect x="0.8" y="0.8" width="98.4" height="98.4" fill="none" stroke="${bgPalette[2]}" stroke-width="1.4" opacity="0.58"/>
  ${sealSvg}
</svg>`;
}
