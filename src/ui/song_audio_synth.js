/**
 * 《岳飞传：千里江山 × 三国志14》宋制雅乐战鼓纯 Web Audio 实时合成器
 * 严格遵循 SPEC-006 与 ADR-001：零外部音频文件、零二进制音频包、零依赖
 * 覆盖 tactical_board_16x12.js 全部 7 类音效 Cue 与可选五声音阶氛围 BGM 循环
 */

export const SUPPORTED_AUDIO_CUES = Object.freeze([
  'war_drum_muster',
  'bronze_zheng_gong',
  'bamboo_slip_tick',
  'blade_cavalry_clash',
  'shenbi_crossbow_volley',
  'fire_oil_roar',
  'pilipao_ice_shatter',
  'copper_coin_clink',
  'gong_deny'
]);

const CUE_SET = new Set(SUPPORTED_AUDIO_CUES);

// D 宫五声音阶（宫 D / 商 E / 角 F# / 徵 A / 羽 B）
const PENTATONIC_WORLD_HZ = Object.freeze([293.66, 329.63, 369.99, 440.0, 493.88, 587.33]);
const PENTATONIC_BATTLE_HZ = Object.freeze([146.83, 164.81, 220.0, 293.66, 329.63, 440.0]);

function resolveDefaultAudioContextCtor() {
  if (typeof globalThis === 'undefined') return null;
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

export class SongAudioSynth {
  constructor(options = {}) {
    this._muted = Boolean(options.muted);
    this._bgmEnabled = Boolean(options.bgmEnabled);
    this._masterGainLevel = Number.isFinite(options.masterGain) ? options.masterGain : 0.72;
    this._bgmGainLevel = Number.isFinite(options.bgmGain) ? options.bgmGain : 0.16;
    this._audioContextFactory =
      typeof options.audioContextFactory === 'function' ? options.audioContextFactory : null;

    this._ctx = null;
    this._masterGain = null;
    this._limiter = null;
    this._bgmGain = null;
    this._bgmTimer = null;
    this._bgmMode = null;
    this._bgmStep = 0;
    this._activeBgmNodes = new Set();
    this._noiseBufferCache = new Map();

    if (options.autoCreateContext) {
      this._ensureContext();
    }
  }

  isSupported() {
    return Boolean(this._audioContextFactory || resolveDefaultAudioContextCtor());
  }

  isMuted() {
    return this._muted;
  }

  isBgmEnabled() {
    return this._bgmEnabled;
  }

  setMuted(muted) {
    this._muted = Boolean(muted);
    if (this._masterGain && this._ctx) {
      const target = this._muted ? 0 : this._masterGainLevel;
      try {
        this._masterGain.gain.setValueAtTime(target, this._ctx.currentTime || 0);
      } catch {
        this._masterGain.gain.value = target;
      }
    }
    if (this._muted) {
      this.stopAmbientBgm();
    }
    return { muted: this._muted };
  }

  setBgmEnabled(enabled) {
    this._bgmEnabled = Boolean(enabled);
    if (!this._bgmEnabled) {
      this.stopAmbientBgm();
    }
    return { bgmEnabled: this._bgmEnabled };
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) {
      return { unlocked: false, reason: 'no_audio_context' };
    }
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        return { unlocked: false, reason: 'audio_locked' };
      }
    }
    return { unlocked: ctx.state === 'running', state: ctx.state || 'unknown' };
  }

  play(cueName, opts = {}) {
    if (!CUE_SET.has(cueName)) {
      return { played: false, reason: 'unknown_cue' };
    }
    if (this._muted) {
      return { played: false, reason: 'muted' };
    }
    const ctx = this._ensureContext();
    if (!ctx) {
      return { played: false, reason: 'no_audio_context' };
    }
    if (ctx.state === 'closed') {
      return { played: false, reason: 'audio_closed' };
    }
    if (ctx.state === 'suspended') {
      if (opts.userGesture && typeof ctx.resume === 'function') {
        try {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          return { played: false, reason: 'audio_locked' };
        }
      }
      if (ctx.state === 'suspended') {
        return { played: false, reason: 'audio_locked' };
      }
    }

    const volume = Number.isFinite(opts.volume) ? Math.max(0.05, Math.min(1.5, opts.volume)) : 1.0;
    const output = this._getCueOutputNode(ctx);
    const now = ctx.currentTime || 0;

    try {
      switch (cueName) {
        case 'war_drum_muster':
          this._synthWarDrumMuster(ctx, output, now, volume);
          break;
        case 'bronze_zheng_gong':
          this._synthBronzeZhengGong(ctx, output, now, volume);
          break;
        case 'bamboo_slip_tick':
          this._synthBambooSlipTick(ctx, output, now, volume);
          break;
        case 'blade_cavalry_clash':
          this._synthBladeCavalryClash(ctx, output, now, volume);
          break;
        case 'shenbi_crossbow_volley':
          this._synthShenbiCrossbowVolley(ctx, output, now, volume);
          break;
        case 'fire_oil_roar':
          this._synthFireOilRoar(ctx, output, now, volume);
          break;
        case 'pilipao_ice_shatter':
          this._synthPilipaoIceShatter(ctx, output, now, volume);
          break;
        case 'copper_coin_clink':
          this._synthCopperCoinClink(ctx, output, now, volume);
          break;
        case 'gong_deny':
          this._synthGongDeny(ctx, output, now, volume);
          break;
        default:
          return { played: false, reason: 'unknown_cue' };
      }
      return { played: true, cue: cueName };
    } catch {
      return { played: false, reason: 'audio_error' };
    }
  }

  startAmbientBgm(mode = 'world') {
    const normalizedMode = mode === 'battle' ? 'battle' : 'world';
    if (this._muted) {
      return { played: false, reason: 'muted' };
    }
    if (!this._bgmEnabled) {
      return { played: false, reason: 'bgm_disabled' };
    }
    const ctx = this._ensureContext();
    if (!ctx) {
      return { played: false, reason: 'no_audio_context' };
    }
    if (ctx.state === 'closed') {
      return { played: false, reason: 'audio_closed' };
    }
    if (ctx.state === 'suspended') {
      return { played: false, reason: 'audio_locked' };
    }

    this.stopAmbientBgm();
    this._bgmMode = normalizedMode;
    this._bgmStep = 0;

    const output = this._getCueOutputNode(ctx);
    const bgmGain = ctx.createGain();
    try {
      bgmGain.gain.setValueAtTime(this._bgmGainLevel, ctx.currentTime || 0);
    } catch {
      bgmGain.gain.value = this._bgmGainLevel;
    }
    bgmGain.connect(output);
    this._bgmGain = bgmGain;

    const intervalMs = normalizedMode === 'battle' ? 680 : 1450;
    const playStep = () => {
      if (this._muted || !this._bgmEnabled || !this._ctx || this._ctx.state !== 'running' || !this._bgmGain) {
        return;
      }
      try {
        this._triggerBgmPhrase(this._ctx, this._bgmGain, normalizedMode, this._bgmStep);
        this._bgmStep += 1;
      } catch {
        // 静默保护
      }
    };

    playStep();
    this._bgmTimer = setInterval(playStep, intervalMs);
    if (this._bgmTimer && typeof this._bgmTimer.unref === 'function') {
      this._bgmTimer.unref();
    }

    return { played: true, mode: normalizedMode };
  }

  stopAmbientBgm() {
    if (this._bgmTimer !== null) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
    for (const node of this._activeBgmNodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch {
        // ignore
      }
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {
        // ignore
      }
    }
    this._activeBgmNodes.clear();
    if (this._bgmGain) {
      try {
        this._bgmGain.disconnect();
      } catch {
        // ignore
      }
      this._bgmGain = null;
    }
    this._bgmMode = null;
    return { stopped: true };
  }

  dispose() {
    this.stopAmbientBgm();
    this._noiseBufferCache.clear();
    if (this._ctx && typeof this._ctx.close === 'function' && this._ctx.state !== 'closed') {
      try {
        const res = this._ctx.close();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // ignore
      }
    }
    this._ctx = null;
    this._masterGain = null;
    this._limiter = null;
  }

  // -------------------------------------------------------------------------
  // 内部 AudioContext / 限幅器与噪声缓冲工具
  // -------------------------------------------------------------------------

  _ensureContext() {
    if (this._ctx) return this._ctx;
    let ctx = null;
    try {
      if (this._audioContextFactory) {
        ctx = this._audioContextFactory();
      } else {
        const Ctor = resolveDefaultAudioContextCtor();
        if (!Ctor) return null;
        ctx = new Ctor();
      }
    } catch {
      return null;
    }
    if (!ctx) return null;

    this._ctx = ctx;
    const masterGain = ctx.createGain();
    const initialGain = this._muted ? 0 : this._masterGainLevel;
    try {
      masterGain.gain.setValueAtTime(initialGain, ctx.currentTime || 0);
    } catch {
      masterGain.gain.value = initialGain;
    }
    this._masterGain = masterGain;

    if (typeof ctx.createDynamicsCompressor === 'function') {
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold?.setValueAtTime?.(-6, ctx.currentTime || 0);
      limiter.knee?.setValueAtTime?.(12, ctx.currentTime || 0);
      limiter.ratio?.setValueAtTime?.(8, ctx.currentTime || 0);
      limiter.attack?.setValueAtTime?.(0.003, ctx.currentTime || 0);
      limiter.release?.setValueAtTime?.(0.14, ctx.currentTime || 0);
      masterGain.connect(limiter);
      limiter.connect(ctx.destination);
      this._limiter = limiter;
    } else {
      masterGain.connect(ctx.destination);
      this._limiter = null;
    }

    return ctx;
  }

  _getCueOutputNode(ctx) {
    return this._masterGain || ctx.destination;
  }

  _getNoiseBuffer(ctx, durationSec) {
    const key = Math.round(durationSec * 100);
    if (this._noiseBufferCache.has(key)) {
      return this._noiseBufferCache.get(key);
    }
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(64, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // 确定性伪随机白噪声，无外部依赖
    let seed = (key * 2654435761) >>> 0;
    for (let i = 0; i < length; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    this._noiseBufferCache.set(key, buffer);
    return buffer;
  }

  _playOscTone(ctx, dest, { type = 'sine', startFreq, endFreq = null, startTime, duration, peakGain, trackForBgm = false }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== null && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);

    if (trackForBgm) {
      this._activeBgmNodes.add(osc);
      osc.onended = () => {
        this._activeBgmNodes.delete(osc);
      };
    }
  }

  _playNoiseBurst(ctx, dest, { filterType = 'bandpass', startFreq, endFreq = null, q = 1.2, startTime, duration, peakGain }) {
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx, Math.max(duration + 0.05, 0.12));

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== null && endFreq > 0) {
      filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }
    if (filter.Q) {
      filter.Q.setValueAtTime(q, startTime);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  // -------------------------------------------------------------------------
  // 7 类宋金战场实时合成音效 Cue
  // -------------------------------------------------------------------------

  _synthCopperCoinClink(ctx, output, now, vol) {
    // 北宋青铜方孔钱分拍落袋清脆金属连音
    const coins = [
      { dt: 0.0, f0: 2349, f1: 2320, dur: 0.16, gain: 0.24 * vol },
      { dt: 0.075, f0: 2793, f1: 2760, dur: 0.17, gain: 0.26 * vol },
      { dt: 0.155, f0: 2093, f1: 2070, dur: 0.18, gain: 0.22 * vol },
      { dt: 0.23, f0: 3136, f1: 3090, dur: 0.21, gain: 0.27 * vol },
      { dt: 0.32, f0: 2637, f1: 2600, dur: 0.24, gain: 0.23 * vol }
    ];
    for (const c of coins) {
      this._playOscTone(ctx, output, {
        type: 'sine',
        startFreq: c.f0,
        endFreq: c.f1,
        startTime: now + c.dt,
        duration: c.dur,
        peakGain: c.gain
      });
      this._playOscTone(ctx, output, {
        type: 'triangle',
        startFreq: c.f0 * 1.502,
        endFreq: c.f1 * 1.495,
        startTime: now + c.dt,
        duration: c.dur * 0.72,
        peakGain: c.gain * 0.42
      });
    }
  }

  _synthGongDeny(ctx, output, now, vol) {
    // 太阁式门前挡驾：沉稳木梆伴低铜收止
    this._playOscTone(ctx, output, {
      type: 'triangle',
      startFreq: 196,
      endFreq: 146.83,
      startTime: now,
      duration: 0.28,
      peakGain: 0.34 * vol
    });
    this._playOscTone(ctx, output, {
      type: 'sine',
      startFreq: 146.83,
      endFreq: 110,
      startTime: now + 0.08,
      duration: 0.36,
      peakGain: 0.28 * vol
    });
  }

  _synthWarDrumMuster(ctx, output, now, vol) {
    // 升帐聚军三连击大鼓
    const strikes = [
      { dt: 0, gain: 0.72 * vol, dur: 0.34, f0: 118, f1: 44 },
      { dt: 0.22, gain: 0.54 * vol, dur: 0.26, f0: 108, f1: 42 },
      { dt: 0.42, gain: 0.85 * vol, dur: 0.48, f0: 124, f1: 38 }
    ];
    for (const s of strikes) {
      this._playOscTone(ctx, output, {
        type: 'sine',
        startFreq: s.f0,
        endFreq: s.f1,
        startTime: now + s.dt,
        duration: s.dur,
        peakGain: s.gain
      });
      this._playNoiseBurst(ctx, output, {
        filterType: 'lowpass',
        startFreq: 320,
        endFreq: 95,
        q: 0.9,
        startTime: now + s.dt,
        duration: 0.11,
        peakGain: 0.28 * vol
      });
    }
  }

  _synthBronzeZhengGong(ctx, output, now, vol) {
    // 鸣金铜钲泛音余韵
    const partials = [
      { freq: 196, dur: 1.4, gain: 0.42 * vol, type: 'sine' },
      { freq: 294, dur: 1.15, gain: 0.28 * vol, type: 'triangle' },
      { freq: 415, dur: 0.95, gain: 0.20 * vol, type: 'sine' },
      { freq: 587, dur: 0.72, gain: 0.12 * vol, type: 'triangle' }
    ];
    for (const p of partials) {
      this._playOscTone(ctx, output, {
        type: p.type,
        startFreq: p.freq,
        endFreq: p.freq * 0.985,
        startTime: now,
        duration: p.dur,
        peakGain: p.gain
      });
    }
    this._playNoiseBurst(ctx, output, {
      filterType: 'bandpass',
      startFreq: 1100,
      endFreq: 680,
      q: 2.2,
      startTime: now,
      duration: 0.08,
      peakGain: 0.18 * vol
    });
  }

  _synthBambooSlipTick(ctx, output, now, vol) {
    // 军令竹简清脆拨音
    this._playOscTone(ctx, output, {
      type: 'triangle',
      startFreq: 1120,
      endFreq: 620,
      startTime: now,
      duration: 0.045,
      peakGain: 0.26 * vol
    });
    this._playNoiseBurst(ctx, output, {
      filterType: 'highpass',
      startFreq: 1800,
      endFreq: 1200,
      q: 1.6,
      startTime: now,
      duration: 0.03,
      peakGain: 0.16 * vol
    });
  }

  _synthBladeCavalryClash(ctx, output, now, vol) {
    // 刀剑交鸣 + 战马撞阵低频闷响
    this._playOscTone(ctx, output, {
      type: 'sine',
      startFreq: 140,
      endFreq: 48,
      startTime: now,
      duration: 0.19,
      peakGain: 0.56 * vol
    });
    this._playOscTone(ctx, output, {
      type: 'sawtooth',
      startFreq: 1860,
      endFreq: 1240,
      startTime: now + 0.01,
      duration: 0.24,
      peakGain: 0.14 * vol
    });
    this._playOscTone(ctx, output, {
      type: 'triangle',
      startFreq: 2480,
      endFreq: 1920,
      startTime: now + 0.02,
      duration: 0.18,
      peakGain: 0.12 * vol
    });
    this._playNoiseBurst(ctx, output, {
      filterType: 'bandpass',
      startFreq: 2200,
      endFreq: 900,
      q: 2.0,
      startTime: now,
      duration: 0.16,
      peakGain: 0.34 * vol
    });
  }

  _synthShenbiCrossbowVolley(ctx, output, now, vol) {
    // 神臂弓连发弦振与破空箭啸
    const arrows = 4;
    for (let i = 0; i < arrows; i += 1) {
      const dt = i * 0.065;
      this._playOscTone(ctx, output, {
        type: 'triangle',
        startFreq: 290 + i * 24,
        endFreq: 120,
        startTime: now + dt,
        duration: 0.08,
        peakGain: 0.22 * vol
      });
      this._playNoiseBurst(ctx, output, {
        filterType: 'bandpass',
        startFreq: 3200 - i * 180,
        endFreq: 1100,
        q: 2.8,
        startTime: now + dt + 0.02,
        duration: 0.14,
        peakGain: 0.20 * vol
      });
    }
  }

  _synthFireOilRoar(ctx, output, now, vol) {
    // 猛火油暗道轰燃咆哮与火星爆裂
    this._playOscTone(ctx, output, {
      type: 'sine',
      startFreq: 92,
      endFreq: 32,
      startTime: now,
      duration: 0.62,
      peakGain: 0.58 * vol
    });
    this._playNoiseBurst(ctx, output, {
      filterType: 'lowpass',
      startFreq: 950,
      endFreq: 210,
      q: 0.8,
      startTime: now,
      duration: 0.78,
      peakGain: 0.52 * vol
    });
    this._playNoiseBurst(ctx, output, {
      filterType: 'bandpass',
      startFreq: 2600,
      endFreq: 1400,
      q: 3.1,
      startTime: now + 0.12,
      duration: 0.36,
      peakGain: 0.18 * vol
    });
  }

  _synthPilipaoIceShatter(ctx, output, now, vol) {
    // 霹雳炮震天巨响 + 江面冰层崩裂晶碎声
    this._playOscTone(ctx, output, {
      type: 'sine',
      startFreq: 110,
      endFreq: 28,
      startTime: now,
      duration: 0.55,
      peakGain: 0.78 * vol
    });
    this._playNoiseBurst(ctx, output, {
      filterType: 'lowpass',
      startFreq: 1400,
      endFreq: 180,
      q: 0.7,
      startTime: now,
      duration: 0.42,
      peakGain: 0.46 * vol
    });
    const shards = [
      { dt: 0.08, f0: 3400, f1: 2100 },
      { dt: 0.14, f0: 4200, f1: 2600 },
      { dt: 0.21, f0: 2950, f1: 1800 }
    ];
    for (const sh of shards) {
      this._playOscTone(ctx, output, {
        type: 'triangle',
        startFreq: sh.f0,
        endFreq: sh.f1,
        startTime: now + sh.dt,
        duration: 0.16,
        peakGain: 0.15 * vol
      });
    }
  }

  // -------------------------------------------------------------------------
  // 可选五声音阶宋制雅乐程序化氛围循环
  // -------------------------------------------------------------------------

  _triggerBgmPhrase(ctx, bgmGain, mode, step) {
    const now = ctx.currentTime || 0;
    if (mode === 'battle') {
      const note = PENTATONIC_BATTLE_HZ[step % PENTATONIC_BATTLE_HZ.length];
      // 战鼓低频脉动 + 铜钟泛音
      this._playOscTone(ctx, bgmGain, {
        type: 'sine',
        startFreq: 96,
        endFreq: 42,
        startTime: now,
        duration: 0.24,
        peakGain: step % 2 === 0 ? 0.55 : 0.34,
        trackForBgm: true
      });
      this._playOscTone(ctx, bgmGain, {
        type: 'triangle',
        startFreq: note,
        endFreq: note * 0.996,
        startTime: now + 0.04,
        duration: 0.52,
        peakGain: 0.28,
        trackForBgm: true
      });
      return;
    }

    // world 模式：千里江山古琴泛音与悠远低音衬托
    const melodyIndex = (step * 2 + (step % 3)) % PENTATONIC_WORLD_HZ.length;
    const note = PENTATONIC_WORLD_HZ[melodyIndex];
    this._playOscTone(ctx, bgmGain, {
      type: 'sine',
      startFreq: note,
      endFreq: note * 0.998,
      startTime: now,
      duration: 1.25,
      peakGain: 0.32,
      trackForBgm: true
    });
    if (step % 4 === 0) {
      this._playOscTone(ctx, bgmGain, {
        type: 'triangle',
        startFreq: 146.83,
        endFreq: 146.83,
        startTime: now,
        duration: 2.2,
        peakGain: 0.16,
        trackForBgm: true
      });
    }
  }
}
