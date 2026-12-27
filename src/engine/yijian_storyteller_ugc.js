/**
 * SPEC-103: 瓦舍茶肆《夷坚志》三层众创系统
 * 1) 100% 离线零依赖粉壁题墨 + 宋笺灵感签
 * 2) 可选唤醒 AI 说书人洪迈（BYOK / 本地接口 + 离线回退编译器）
 * 3) 零依赖「宋刻话本种子码」(YJ1:...) 编解码与「官修正史 / 瓦舍野史」阀门
 */

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function fnv1aHex(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function createYijianUgcState() {
  return {
    historyMode: 'teahouse_folklore', // 'official_history' | 'teahouse_folklore'
    wallNotes: [],
    storyPacks: []
  };
}

/**
 * 第一层：100% 离线粉壁题墨
 */
export function postWallNote(ugcState, { authorName = '无名茶客', nodeId = 'linan', text, tags = [] }) {
  const cleanText = String(text || '').trim();
  if (!cleanText) throw new Error('粉壁题墨不可为空');
  const note = {
    id: `wall_${Date.now()}_${ugcState.wallNotes.length + 1}`,
    authorName: String(authorName).trim() || '无名茶客',
    nodeId,
    text: cleanText,
    tags: Array.isArray(tags) ? tags.slice(0, 6) : [],
    endorsements: 1,
    createdAt: new Date().toISOString()
  };
  ugcState.wallNotes.unshift(note);
  return note;
}

export function endorseWallNote(ugcState, noteId) {
  const note = ugcState.wallNotes.find((n) => n.id === noteId);
  if (!note) throw new Error(`未找到粉壁题墨: ${noteId}`);
  note.endorsements += 1;
  return note;
}

export function exportInspirationSlip(note) {
  return [
    '【大宋瓦舍 · 宋笺灵感签】',
    `题壁人：${note.authorName} · 地点：${note.nodeId} · 附议：${note.endorsements}`,
    `墨迹：「${note.text}」`,
    `标签：${(note.tags || []).join(' / ') || '瓦舍奇闻'}`
  ].join('\n');
}

export function validateStoryPackSchema(pack) {
  if (!pack || typeof pack !== 'object') return { ok: false, error: '话本载荷必须为对象' };
  const { npc, caseEvent, signatureCard } = pack;
  if (!npc?.id || !npc?.name || !npc?.nodeId) return { ok: false, error: '话本缺少合法 npc (id/name/nodeId)' };
  if (!caseEvent?.id || !caseEvent?.title || !Array.isArray(caseEvent?.paths) || caseEvent.paths.length < 2) {
    return { ok: false, error: '话本缺少合法 caseEvent (至少 2 种解法)' };
  }
  if (!signatureCard?.id || !signatureCard?.name || !['martial', 'debate'].includes(signatureCard?.mode)) {
    return { ok: false, error: '话本缺少合法 signatureCard' };
  }
  return { ok: true };
}

export function buildStorytellerPrompt(noteText, worldContext = {}) {
  return [
    '你是南宋《夷坚志》作者洪迈，请将茶客的一句白话脑洞编译为严格 JSON（仅含 npc, caseEvent, signatureCard 三键）。',
    `当前时代：${worldContext.year || 1134} 年，地点：${worldContext.nodeId || 'linan'}。`,
    `茶客粉壁脑洞：「${noteText}」`
  ].join('\n');
}

function deterministicOfflineCompile(noteText) {
  const slug = fnv1aHex(noteText).slice(0, 6);
  const titleHint = noteText.slice(0, 14).replace(/[，。！？\s]/g, '') || '瓦舍奇人';
  return {
    schemaVersion: 1,
    title: `《夷坚志补》· ${titleHint}`,
    sourceNote: noteText,
    npc: {
      id: `ugc_npc_${slug}`,
      name: `奇人·${titleHint.slice(0, 4)}`,
      courtesy: '茶肆隐士',
      gender: 'F',
      nodeId: 'linan',
      bio: `源自瓦舍粉壁传闻：「${noteText}」`
    },
    caseEvent: {
      id: `ugc_case_${slug}`,
      title: `夷坚奇闻：${titleHint}`,
      nodeId: 'linan',
      deadlineDays: 15,
      summary: noteText,
      paths: [
        {
          id: `ugc_path_arts_${slug}`,
          title: '以诗词风雅结缘探秘',
          skillKey: 'arts',
          minSkill: 50,
          rewards: { reputation: 15, skillGain: 5 },
          consequence: { favorDebt: '奇人赠江湖密信', politicalRipple: '瓦舍传为佳话' }
        },
        {
          id: `ugc_path_martial_${slug}`,
          title: '夜探真相硬闯破局',
          skillKey: 'martial',
          minSkill: 50,
          rewards: { heavyGear: 20, skillGain: 5 },
          consequence: { favorDebt: '夺得秘藏重械图谱', politicalRipple: '惊动一方豪侠' }
        },
        {
          id: `ugc_path_commerce_${slug}`,
          title: '重金市易换取秘闻',
          skillKey: 'commerce',
          minSkill: 50,
          rewards: { warhorses: 15, skillGain: 5 },
          consequence: { favorDebt: '与奇人立下商约', politicalRipple: '坊市暗流涌动' }
        }
      ]
    },
    signatureCard: {
      id: `ugc_card_${slug}`,
      name: `奇招·${titleHint.slice(0, 5)}`,
      mode: 'martial',
      tier: 'trump',
      stanceTag: 'feint',
      basePower: 34,
      postureDamage: 28
    }
  };
}

/**
 * 第二层：可选唤醒 AI 说书人洪迈（支持 BYOK / 本地 Ollama endpoint，无 Key/离线时平滑回退内置编译）
 */
export async function invokeStorytellerAdapter(noteText, adapterConfig = {}, fetchImpl = globalThis.fetch) {
  const cleanText = String(noteText || '').trim();
  if (!cleanText) return { ok: false, error: '题墨为空，洪迈先生无从演述' };

  if (adapterConfig.mode === 'byok' && adapterConfig.endpoint && adapterConfig.apiKey && typeof fetchImpl === 'function') {
    try {
      const resp = await fetchImpl(adapterConfig.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adapterConfig.apiKey}`
        },
        body: JSON.stringify({
          model: adapterConfig.model || 'gpt-4o-mini',
          messages: [{ role: 'user', content: buildStorytellerPrompt(cleanText, adapterConfig.worldContext) }]
        })
      });
      if (resp.ok) {
        const json = await resp.json();
        const raw = json?.choices?.[0]?.message?.content || '';
        const candidate = JSON.parse(raw);
        const valid = validateStoryPackSchema(candidate);
        if (valid.ok) {
          return { ok: true, source: 'byok_ai', pack: candidate };
        }
      }
    } catch {
      // 网络失败平滑降级至离线确定性编译
    }
  }

  const fallbackPack = deterministicOfflineCompile(cleanText);
  return { ok: true, source: 'offline_fallback', pack: fallbackPack };
}

export function injectStoryPackIntoWorld(gameState, pack) {
  const valid = validateStoryPackSchema(pack);
  if (!valid.ok) return valid;

  gameState.customNpcs = gameState.customNpcs || [];
  gameState.customCases = gameState.customCases || [];
  gameState.customCards = gameState.customCards || [];
  gameState.ugc = gameState.ugc || createYijianUgcState();

  if (!gameState.customNpcs.some((n) => n.id === pack.npc.id)) gameState.customNpcs.push(pack.npc);
  if (!gameState.customCases.some((c) => c.id === pack.caseEvent.id)) gameState.customCases.push(pack.caseEvent);
  if (!gameState.customCards.some((k) => k.id === pack.signatureCard.id)) gameState.customCards.push(pack.signatureCard);
  if (!gameState.ugc.storyPacks.some((p) => p.npc?.id === pack.npc.id)) gameState.ugc.storyPacks.push(pack);

  return { ok: true, injectedNpcId: pack.npc.id, injectedCaseId: pack.caseEvent.id };
}

/**
 * 第三层：零依赖「宋刻话本种子码」编解码（前缀 YJ1: + 8 位 FNV1a 校验和）
 */
export function encodeStorySeedCode(pack) {
  const valid = validateStoryPackSchema(pack);
  if (!valid.ok) throw new Error(`拒绝编码非法话本: ${valid.error}`);
  const payload = JSON.stringify(pack);
  const checksum = fnv1aHex(payload);
  return `YJ1:${checksum}:${utf8ToBase64(payload)}`;
}

export function decodeStorySeedCode(seedCode) {
  try {
    const raw = String(seedCode || '').trim();
    if (!raw.startsWith('YJ1:')) return { ok: false, error: '话本种子码前缀必须为 YJ1:' };
    const parts = raw.split(':');
    if (parts.length !== 3) return { ok: false, error: '话本种子码分段损坏' };
    const [, checksum, b64] = parts;
    const payload = base64ToUtf8(b64);
    if (fnv1aHex(payload) !== checksum) {
      return { ok: false, error: '话本种子码校验和不一致（可能被篡改或复制截断）' };
    }
    const pack = JSON.parse(payload);
    const valid = validateStoryPackSchema(pack);
    if (!valid.ok) return valid;
    return { ok: true, pack };
  } catch (err) {
    return { ok: false, error: `话本种子码解析失败: ${err.message}` };
  }
}

export function setHistoryMode(ugcState, mode) {
  if (!['official_history', 'teahouse_folklore'].includes(mode)) {
    throw new Error(`非法正野史模式: ${mode}`);
  }
  ugcState.historyMode = mode;
  return ugcState.historyMode;
}
