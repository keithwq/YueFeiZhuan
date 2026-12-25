/**
 * SPEC-006 独立验收测试套件（Track C）
 * 覆盖 AC-006-01 .. AC-006-04
 * 运行：node ./scripts/tests/spec_006.test.mjs
 */
import assert from 'node:assert/strict';
import { ALL_PERSONAGES, PERSONAGES_BY_ID } from '../../src/data/personages_combat.js';
import {
  OFFICER_BONDS,
  SIGNATURE_TACTICS,
  SECRET_SCROLL_CARDS,
  resolveActiveBondsForUnit
} from '../../src/data/officer_bonds_and_tactics.js';
import {
  SongAudioSynth,
  SUPPORTED_AUDIO_CUES
} from '../../src/ui/song_audio_synth.js';

const results = [];

function check(acId, label, fn) {
  try {
    fn();
    results.push({ acId, label, ok: true });
    console.log(`[PASS] ${acId} — ${label}`);
  } catch (err) {
    results.push({ acId, label, ok: false, error: err });
    console.error(`[FAIL] ${acId} — ${label}: ${err.message}`);
  }
}

function createMockAudioContext(initialState = 'running') {
  const events = {
    oscillators: 0,
    bufferSources: 0,
    compressors: 0,
    gains: 0,
    filters: 0,
    resumes: 0,
    starts: 0,
    stops: 0
  };

  function makeAudioParam(initial = 0) {
    return {
      value: initial,
      setValueAtTime() { return this; },
      linearRampToValueAtTime() { return this; },
      exponentialRampToValueAtTime() { return this; },
      setTargetAtTime() { return this; },
      cancelScheduledValues() { return this; }
    };
  }

  function makeNode(type) {
    return {
      _type: type,
      connect(dest) { return dest; },
      disconnect() {}
    };
  }

  const ctx = {
    state: initialState,
    currentTime: 0,
    sampleRate: 44100,
    destination: makeNode('destination'),
    _events: events,
    resume() {
      events.resumes += 1;
      ctx.state = 'running';
      return Promise.resolve();
    },
    close() {
      ctx.state = 'closed';
      return Promise.resolve();
    },
    createGain() {
      events.gains += 1;
      return { ...makeNode('gain'), gain: makeAudioParam(1) };
    },
    createDynamicsCompressor() {
      events.compressors += 1;
      return {
        ...makeNode('compressor'),
        threshold: makeAudioParam(-6),
        knee: makeAudioParam(12),
        ratio: makeAudioParam(6),
        attack: makeAudioParam(0.003),
        release: makeAudioParam(0.15)
      };
    },
    createBiquadFilter() {
      events.filters += 1;
      return {
        ...makeNode('filter'),
        type: 'lowpass',
        frequency: makeAudioParam(1000),
        Q: makeAudioParam(1)
      };
    },
    createOscillator() {
      events.oscillators += 1;
      return {
        ...makeNode('osc'),
        type: 'sine',
        frequency: makeAudioParam(440),
        detune: makeAudioParam(0),
        onended: null,
        start() { events.starts += 1; },
        stop() { events.stops += 1; }
      };
    },
    createBuffer(channels, length) {
      const data = new Float32Array(length);
      return {
        numberOfChannels: channels,
        length,
        getChannelData() { return data; }
      };
    },
    createBufferSource() {
      events.bufferSources += 1;
      return {
        ...makeNode('bufferSource'),
        buffer: null,
        loop: false,
        start() { events.starts += 1; },
        stop() { events.stops += 1; }
      };
    }
  };

  return ctx;
}

// ---------------------------------------------------------------------------
// AC-006-01: OFFICER_BONDS 史实校验与 resolveActiveBondsForUnit 协同/去重/相性
// ---------------------------------------------------------------------------
check('AC-006-01', 'OFFICER_BONDS 结构完整且涵盖 5 大核心名将羁绊', () => {
  assert.ok(Array.isArray(OFFICER_BONDS) && OFFICER_BONDS.length >= 5, 'OFFICER_BONDS 至少包含 5 条羁绊');
  const requiredNames = [
    '岳家军·背嵬同心',
    '黄天荡·击鼓连心',
    '川陕·吴氏叠阵',
    '东京留守·薪火过河',
    '女真双璧·铁马南下'
  ];
  const ids = new Set();
  for (const bond of OFFICER_BONDS) {
    assert.equal(typeof bond.id, 'string');
    assert.ok(bond.id.length > 0);
    assert.ok(!ids.has(bond.id), `羁绊 ID 不得重复: ${bond.id}`);
    ids.add(bond.id);
    assert.equal(typeof bond.name, 'string');
    assert.ok(Array.isArray(bond.members) && bond.members.length >= 2);
    assert.equal(typeof bond.bonusLabel, 'string');
    assert.equal(typeof bond.atkPct, 'number');
    assert.equal(typeof bond.defPct, 'number');
    assert.equal(typeof bond.moraleBonus, 'number');
    assert.equal(typeof bond.chronicle, 'string');
    assert.ok(bond.chronicle.length >= 6);
  }
  const bondNames = new Set(OFFICER_BONDS.map((b) => b.name));
  for (const req of requiredNames) {
    assert.ok(bondNames.has(req), `缺少核心羁绊: ${req}`);
  }
});

check('AC-006-01', 'OFFICER_BONDS 全部 members ID 均可在 PERSONAGES_BY_ID 解析', () => {
  for (const bond of OFFICER_BONDS) {
    for (const memberId of bond.members) {
      assert.ok(
        PERSONAGES_BY_ID[memberId],
        `羁绊 ${bond.name} 的成员 ID ${memberId} 在 PERSONAGES_BY_ID 中不存在`
      );
    }
  }
});

check('AC-006-01', 'resolveActiveBondsForUnit 准确激活岳飞+岳云并去重不叠爆', () => {
  const yueFeiUnit = {
    id: 'u_yuefei',
    side: 'attacker',
    commanderId: 'hero_yue_fei',
    strategistId: 'hero_zhang_xian',
    vanguardId: 'hero_yue_yun',
    row: 6,
    col: 6,
    troops: 6000
  };
  const allyYueYun = {
    id: 'u_yueyun',
    side: 'attacker',
    commanderId: 'hero_yue_yun',
    row: 6,
    col: 7,
    troops: 5000
  };
  const allyYang = {
    id: 'u_yang',
    side: 'attacker',
    commanderId: 'hero_yang_zaixing',
    row: 7,
    col: 6,
    troops: 4500
  };
  const allyGao = {
    id: 'u_gao',
    side: 'attacker',
    commanderId: 'hero_gao_chong',
    row: 5,
    col: 6,
    troops: 4500
  };

  // 单队跨队邻近激活（无三将内部重叠）
  const soloYueFei = {
    id: 'u_solo_yuefei',
    side: 'attacker',
    commanderId: 'hero_yue_fei',
    row: 6,
    col: 6,
    troops: 6000
  };
  const pairRes = resolveActiveBondsForUnit(soloYueFei, [allyYueYun]);
  const beiweiBond = pairRes.bonds.find((b) => b.name === '岳家军·背嵬同心');
  assert.ok(beiweiBond, '岳飞+岳云邻近必须激活 岳家军·背嵬同心');
  assert.ok(pairRes.atkPct > 0 && pairRes.defPct > 0 && pairRes.moraleBonus > 0);

  // 同队三将 + 多名邻近同羁绊友军触发去重不叠爆
  const dedupRes = resolveActiveBondsForUnit(yueFeiUnit, [allyYueYun, allyYang, allyGao]);
  const beiweiMatches = dedupRes.bonds.filter((b) => b.name === '岳家军·背嵬同心');
  assert.equal(beiweiMatches.length, 1, '同羁绊必须去重，不得多次叠加');
  assert.equal(dedupRes.atkPct, beiweiBond.atkPct, '去重后攻击加成不得翻倍');
  assert.equal(dedupRes.defPct, beiweiBond.defPct, '去重后防御加成不得翻倍');
  assert.equal(dedupRes.moraleBonus, beiweiBond.moraleBonus, '去重后士气加成不得翻倍');

  // 同队三将内部也可独立激活羁绊
  const hanTrio = {
    id: 'u_han_trio',
    side: 'defender',
    commanderId: 'hero_han_shizhong',
    vanguardId: 'hero_liang_hongyu',
    row: 4,
    col: 4,
    troops: 5500
  };
  const trioRes = resolveActiveBondsForUnit(hanTrio, []);
  assert.ok(
    trioRes.bonds.some((b) => b.name === '黄天荡·击鼓连心'),
    '同队韩世忠+梁红玉应激活 黄天荡·击鼓连心'
  );
});

check('AC-006-01', 'resolveActiveBondsForUnit 支持 affinity <= 12 同袍默契且空/远距返回零值', () => {
  // 岳飞 (affinity 25) 与 李清照 (affinity 26) 差值 1 <= 12，无固定史实羁绊
  const yueUnit = {
    id: 'u_yue',
    side: 'attacker',
    commanderId: 'hero_yue_fei',
    row: 6,
    col: 6,
    troops: 5000
  };
  const liUnit = {
    id: 'u_li',
    side: 'attacker',
    commanderId: 'hero_li_qingzhao',
    row: 6,
    col: 7,
    troops: 3000
  };
  const rapportRes = resolveActiveBondsForUnit(yueUnit, [liUnit]);
  assert.equal(rapportRes.bonds.length, 1, '相性差<=12 应激活 1 条同袍默契');
  assert.ok(rapportRes.bonds[0].name.includes('默契'), '同袍默契条目名称应含“默契”');
  assert.ok(rapportRes.atkPct > 0 || rapportRes.defPct > 0 || rapportRes.moraleBonus > 0);

  // 从 2,049 史实人物库随机挑两位相性差为 12（边界值）的普通人物验证盘活能力
  const baseOfficer = ALL_PERSONAGES.find((p) => p.id === 'p_jin_wang_zhe'); // affinity 50
  const edgeOfficer = ALL_PERSONAGES.find(
    (p) => p.id !== baseOfficer.id && Math.abs((p.affinity ?? 999) - baseOfficer.affinity) === 12
  );
  if (edgeOfficer) {
    const edgeRes = resolveActiveBondsForUnit(
      { id: 'u_a', side: 'defender', commanderId: baseOfficer.id, row: 3, col: 3, troops: 4000 },
      [{ id: 'u_b', side: 'defender', commanderId: edgeOfficer.id, row: 3, col: 5, troops: 4000 }]
    );
    assert.ok(edgeRes.bonds.length >= 1, 'affinity 差值恰好为 12 且距离为 2 时应激活默契');
  }

  // 空友军、超距离、敌我不同阵营或相性差 > 12 均返回零值
  const emptyRes = resolveActiveBondsForUnit(yueUnit, []);
  assert.deepEqual(emptyRes, { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 });

  const farAlly = {
    id: 'u_far',
    side: 'attacker',
    commanderId: 'hero_yue_yun',
    row: 12,
    col: 16,
    troops: 5000
  };
  const farRes = resolveActiveBondsForUnit(yueUnit, [farAlly]);
  assert.deepEqual(farRes, { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 });

  const enemyUnit = {
    id: 'u_jin',
    side: 'defender',
    commanderId: 'hero_wanyan_zongbi',
    row: 6,
    col: 7,
    troops: 5000
  };
  const enemyRes = resolveActiveBondsForUnit(yueUnit, [enemyUnit]);
  assert.deepEqual(enemyRes, { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 });

  // 已溃灭友军不参与协同
  const deadAlly = {
    id: 'u_dead',
    side: 'attacker',
    commanderId: 'hero_yue_yun',
    row: 6,
    col: 7,
    troops: 0,
    eliminated: true
  };
  const deadRes = resolveActiveBondsForUnit(yueUnit, [deadAlly]);
  assert.deepEqual(deadRes, { bonds: [], atkPct: 0, defPct: 0, moraleBonus: 0 });
});

// ---------------------------------------------------------------------------
// AC-006-02: SIGNATURE_TACTICS 覆盖全部 10 位核心名将且字段合法
// ---------------------------------------------------------------------------
check('AC-006-02', 'SIGNATURE_TACTICS 覆盖 10 位核心名将且字段合法', () => {
  const requiredHeroes = [
    'hero_yue_fei',
    'hero_yue_yun',
    'hero_han_shizhong',
    'hero_liang_hongyu',
    'hero_wu_jie',
    'hero_yang_zaixing',
    'hero_gao_chong',
    'hero_zong_ze',
    'hero_wanyan_zongbi',
    'hero_wanyan_loushi'
  ];
  const validThemes = new Set(['crimson', 'cyan', 'gold']);

  for (const heroId of requiredHeroes) {
    assert.ok(PERSONAGES_BY_ID[heroId], `核心名将 ${heroId} 必须存在`);
    const tactic = SIGNATURE_TACTICS[heroId];
    assert.ok(tactic, `SIGNATURE_TACTICS 缺少 ${heroId}`);
    assert.equal(typeof tactic.title, 'string');
    assert.ok(tactic.title.length >= 2, `${heroId} 战法标题过短`);
    assert.equal(typeof tactic.subtitle, 'string');
    assert.ok(tactic.subtitle.length >= 2, `${heroId} 战法副标题过短`);
    assert.ok(validThemes.has(tactic.theme), `${heroId} 非法 theme: ${tactic.theme}`);
    assert.equal(typeof tactic.powerMultiplier, 'number');
    assert.ok(
      Number.isFinite(tactic.powerMultiplier) && tactic.powerMultiplier >= 1.0 && tactic.powerMultiplier <= 2.5,
      `${heroId} powerMultiplier 超出合理范围: ${tactic.powerMultiplier}`
    );
  }

  // 所有键均能解析至 PERSONAGES_BY_ID
  for (const [heroId, tactic] of Object.entries(SIGNATURE_TACTICS)) {
    assert.ok(PERSONAGES_BY_ID[heroId], `SIGNATURE_TACTICS 包含未知 heroId: ${heroId}`);
    assert.ok(validThemes.has(tactic.theme), `${heroId} 非法 theme: ${tactic.theme}`);
  }
});

// ---------------------------------------------------------------------------
// AC-006-03: SongAudioSynth 7 类音效 Cue + BGM 开关 + 安全降级
// ---------------------------------------------------------------------------
check('AC-006-03', 'SongAudioSynth 在无 AudioContext / 静音 / 未知 Cue 时安全返回', () => {
  const expectedCues = [
    'war_drum_muster',
    'bronze_zheng_gong',
    'bamboo_slip_tick',
    'blade_cavalry_clash',
    'shenbi_crossbow_volley',
    'fire_oil_roar',
    'pilipao_ice_shatter'
  ];
  assert.deepEqual([...SUPPORTED_AUDIO_CUES].sort(), [...expectedCues].sort());

  const synth = new SongAudioSynth();
  assert.equal(synth.isBgmEnabled(), false, 'BGM 默认必须关闭');

  for (const cue of expectedCues) {
    const res = synth.play(cue);
    assert.equal(res.played, false);
    assert.equal(typeof res.reason, 'string');
    assert.ok(res.reason.length > 0);
  }

  const unknownRes = synth.play('non_existent_cue_xyz');
  assert.deepEqual(unknownRes, { played: false, reason: 'unknown_cue' });

  synth.setMuted(true);
  assert.equal(synth.isMuted(), true);
  const mutedRes = synth.play('war_drum_muster');
  assert.deepEqual(mutedRes, { played: false, reason: 'muted' });

  // 无 AudioContext 下启停 BGM 不得抛错
  const bgmOff = synth.startAmbientBgm('world');
  assert.equal(bgmOff.played, false);
  synth.setBgmEnabled(true);
  const bgmMuted = synth.startAmbientBgm('battle');
  assert.equal(bgmMuted.played, false);
  synth.setMuted(false);
  const bgmNoCtx = synth.startAmbientBgm('world');
  assert.equal(bgmNoCtx.played, false);
  assert.doesNotThrow(() => synth.stopAmbientBgm());
});

check('AC-006-03', 'SongAudioSynth 在 mock AudioContext 下可合成全部 7 类音效并控制 BGM / 锁态', () => {
  const suspendedCtx = createMockAudioContext('suspended');
  const lockedSynth = new SongAudioSynth({ audioContextFactory: () => suspendedCtx });
  const lockedPlay = lockedSynth.play('war_drum_muster');
  assert.equal(lockedPlay.played, false, '尚未手势解锁时不得擅自播放');
  assert.equal(lockedPlay.reason, 'audio_locked');

  const runningCtx = createMockAudioContext('running');
  const synth = new SongAudioSynth({ audioContextFactory: () => runningCtx });

  for (const cue of SUPPORTED_AUDIO_CUES) {
    const res = synth.play(cue);
    assert.equal(res.played, true, `Cue ${cue} 应在 running AudioContext 下播放成功`);
    assert.equal(res.cue, cue);
  }
  assert.ok(runningCtx._events.compressors >= 1, '应挂载峰值限幅器防削波');
  assert.ok(runningCtx._events.oscillators >= 5, '应使用 Web Audio 振荡器实时合成');
  assert.ok(runningCtx._events.bufferSources >= 2, '应使用噪声包络合成打击/火油/弓弦');

  synth.setMuted(true);
  const mutedRes = synth.play('bronze_zheng_gong');
  assert.deepEqual(mutedRes, { played: false, reason: 'muted' });
  synth.setMuted(false);

  // 默认关闭 BGM
  const bgmDisabled = synth.startAmbientBgm('world');
  assert.equal(bgmDisabled.played, false);
  assert.equal(bgmDisabled.reason, 'bgm_disabled');

  // 开启 BGM 后可在 world 与 battle 间安全启停
  synth.setBgmEnabled(true);
  const bgmWorld = synth.startAmbientBgm('world');
  assert.equal(bgmWorld.played, true);
  assert.equal(bgmWorld.mode, 'world');

  const bgmBattle = synth.startAmbientBgm('battle');
  assert.equal(bgmBattle.played, true);
  assert.equal(bgmBattle.mode, 'battle');

  const stopped = synth.stopAmbientBgm();
  assert.equal(stopped.stopped, true);
  synth.dispose();
});

// ---------------------------------------------------------------------------
// AC-006-04: SECRET_SCROLL_CARDS 覆盖 5 类太阁秘技札且导师全部可解析
// ---------------------------------------------------------------------------
check('AC-006-04', 'SECRET_SCROLL_CARDS 覆盖 5 大类别且全部 masterOfficerId 可在 PERSONAGES_BY_ID 解析', () => {
  assert.ok(Array.isArray(SECRET_SCROLL_CARDS) && SECRET_SCROLL_CARDS.length >= 5);
  const requiredCategories = ['tactics', 'duel', 'domestic', 'medical', 'artisan'];
  const validCategories = new Set(requiredCategories);
  const seenCategories = new Set();
  const seenIds = new Set();

  for (const card of SECRET_SCROLL_CARDS) {
    assert.equal(typeof card.id, 'string');
    assert.ok(card.id.length > 0);
    assert.ok(!seenIds.has(card.id), `秘技札 ID 重复: ${card.id}`);
    seenIds.add(card.id);
    assert.equal(typeof card.name, 'string');
    assert.ok(card.name.length >= 2);
    assert.ok(validCategories.has(card.category), `非法秘技札类别: ${card.category}`);
    seenCategories.add(card.category);
    assert.equal(typeof card.masterOfficerId, 'string');
    assert.ok(
      PERSONAGES_BY_ID[card.masterOfficerId],
      `秘技札 ${card.name} 的导师 ID ${card.masterOfficerId} 不在 PERSONAGES_BY_ID 中`
    );
    assert.equal(typeof card.requiredAffinity, 'number');
    assert.ok(card.requiredAffinity >= 0 && card.requiredAffinity <= 100);
    assert.equal(typeof card.powerDesc, 'string');
    assert.ok(card.powerDesc.length >= 4);
    assert.equal(typeof card.effectKey, 'string');
    assert.ok(card.effectKey.length >= 2);
  }

  for (const cat of requiredCategories) {
    assert.ok(seenCategories.has(cat), `SECRET_SCROLL_CARDS 缺少类别: ${cat}`);
  }
});

// ---------------------------------------------------------------------------
// 汇总
// ---------------------------------------------------------------------------
const failed = results.filter((r) => !r.ok);
console.log(`\nSPEC-006 Test Summary: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length > 0) {
  process.exit(1);
}
