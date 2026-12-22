import { GameState } from "./state.js";

const BGM_TRACKS = {
  MENU:     "audio/hangar.mp3",
  SCOUT:    "audio/scout.mp3",
  SWARM:    "audio/swarm.mp3",
  BOSS:     "audio/boss.mp3",
  BREATHER: "audio/cruise.mp3",
  ULTIMATE: "audio/ultimate.mp3"
};

const SFX_FILES = {
  boomLight:     "audio/sfx/boom_light.ogg",
  boomHeavy:     "audio/sfx/boom_heavy.ogg",
  slashEnergy:   "audio/sfx/slash_energy.ogg",
  slashMetal:    "audio/sfx/slash_metal.ogg",
  readySalvo:    "audio/sfx/ready_salvo.ogg",
  readyUlt:      "audio/sfx/ready_ult.ogg",
  ultThruster:   "audio/sfx/ult_thruster.ogg",
  missileLaunch: "audio/sfx/missile_launch.ogg",
  hullWarning:   "audio/sfx/hull_warning.ogg",
  podOpen:       "audio/sfx/pod_open.ogg"
};

const ODE_TO_JOY_HZ = [
  329.63, 329.63, 349.23, 392.00,
  392.00, 349.23, 329.63, 293.66,
  261.63, 261.63, 293.66, 329.63,
  329.63, 293.66, 293.66,
  329.63, 329.63, 349.23, 392.00,
  392.00, 349.23, 329.63, 293.66,
  261.63, 261.63, 293.66, 329.63,
  293.66, 261.63, 261.63,
  293.66, 293.66, 329.63, 261.63,
  293.66, 329.63, 349.23, 329.63, 261.63,
  293.66, 329.63, 349.23, 329.63, 293.66,
  261.63, 293.66, 196.00,
  329.63, 329.63, 349.23, 392.00,
  392.00, 349.23, 329.63, 293.66,
  261.63, 261.63, 293.66, 329.63,
  293.66, 261.63, 261.63
];

// Module-level constant multiplier tables — no per-note array allocations in dense swarms.
const ODE_MULTIPLIERS_STANDARD = Object.freeze([1, 2]);
const ODE_MULTIPLIERS_EXTENDED = Object.freeze([1, 1.498, 2]);
const BGM_FADE_MS = 120;
const SFX_HEADROOM_CAP = 0.95;

export const AudioEngine = {
  ctx: null,
  explosionBuffer: null,
  sfxBuffers: Object.create(null),
  bgmCache: Object.create(null),
  sfxLoading: false,
  currentTrackKey: null,
  basePhaseKey: "MENU",
  ultOverride: false,
  bgmAudio: null,
  bgmFadeAudio: null,
  bgmFadeTimer: null,
  synthTimer: null,
  synthStep: 0,
  bgmGeneration: 0,
  sfxBus: null,
  sfxLoad: 0,
  sfxLoadTime: 0,
  lastPianoTime: 0,
  lastPianoNoteMs: 0,

  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.createExplosionBuffer();
      }
    }
    if (this.ctx && !this.sfxBus) {
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = SFX_HEADROOM_CAP;
      this.sfxBus.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (this.ctx && !this.sfxLoading) {
      this.preloadSfx();
      this.preloadBGM();
    }
  },

  // Short-term concurrent-SFX budget: keeps stacked multi-kill + %10 burst-chord
  // peaks at/below 0.95 without allocating a compressor or voice array.
  sfxHeadroom(voices = 1) {
    if (!this.ctx) return 1;
    const now = this.ctx.currentTime;
    const dt = this.sfxLoadTime > 0 ? Math.max(0, now - this.sfxLoadTime) : 0;
    this.sfxLoad = (this.sfxLoadTime > 0 ? this.sfxLoad * Math.exp(-dt / 0.12) : 0) + voices;
    this.sfxLoadTime = now;
    return Math.min(1, SFX_HEADROOM_CAP / Math.max(SFX_HEADROOM_CAP, this.sfxLoad * 0.48));
  },

  resetNoteTiming() {
    this.lastPianoTime = 0;
    this.lastPianoNoteMs = 0;
  },

  preloadBGM() {
    for (const [key, src] of Object.entries(BGM_TRACKS)) {
      if (this.bgmCache[key]) continue;
      const el = new Audio(src);
      el.loop = true;
      el.preload = "auto";
      this.bgmCache[key] = el;
    }
  },

  async preloadSfx() {
    this.sfxLoading = true;
    const entries = Object.entries(SFX_FILES);
    await Promise.all(entries.map(async ([key, url]) => {
      if (this.sfxBuffers[key]) return;
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        this.sfxBuffers[key] = await this.ctx.decodeAudioData(arr);
      } catch {
        // Optional SFX fallback
      }
    }));
  },

  playBuffer(key, gainMult = 1.0, playbackRate = 1.0, delaySec = 0) {
    const buf = this.sfxBuffers[key];
    const vol = this.getGain();
    if (!this.ctx || !buf || vol <= 0) return false;

    const now = this.ctx.currentTime + delaySec;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(playbackRate, now);

    const gain = this.ctx.createGain();
    const headroom = this.sfxHeadroom(1);
    gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * gainMult * headroom), now);

    src.connect(gain);
    gain.connect(this.sfxBus || this.ctx.destination);
    // Finished buffer sources must leave the audio graph instead of lingering in dense swarms.
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
    };
    src.start(now);
    return true;
  },

  createExplosionBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.9);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      const crack = t < 0.025 ? white * (1 - t / 0.025) * 0.85 : 0;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 2.4 + crack));
    }
    this.explosionBuffer = buffer;
  },

  getGain() {
    if (!GameState.data.settings.sound) return 0;
    return (GameState.data.settings.volume / 100) * 0.42;
  },

  setPhase(phaseKey) {
    this.basePhaseKey = phaseKey;
    if (!this.ultOverride) {
      this.switchTrack(phaseKey);
    }
  },

  setUltimateBGM(active) {
    this.ultOverride = active;
    this.switchTrack(active ? "ULTIMATE" : this.basePhaseKey);
  },

  switchTrack(trackKey) {
    if (this.currentTrackKey === trackKey && (this.bgmAudio || this.synthTimer)) return;
    const gen = ++this.bgmGeneration;
    this.currentTrackKey = trackKey;
    if (this.bgmFadeTimer) {
      clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    const outgoing = this.bgmFadeAudio || this.bgmAudio;
    if (this.bgmAudio && this.bgmAudio !== outgoing) this.bgmAudio.pause();
    this.bgmAudio = null;
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }

    // Smooth ~120ms fade-out before the new track starts instead of a hard cut.
    if (outgoing && GameState.data.settings.sound) {
      const startVol = Math.max(0, outgoing.volume);
      const steps = 4;
      let step = 0;
      this.bgmFadeAudio = outgoing;
      this.bgmFadeTimer = setInterval(() => {
        if (gen !== this.bgmGeneration) {
          clearInterval(this.bgmFadeTimer);
          this.bgmFadeTimer = null;
          return;
        }
        step++;
        outgoing.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          clearInterval(this.bgmFadeTimer);
          this.bgmFadeTimer = null;
          outgoing.pause();
          if (this.bgmFadeAudio === outgoing) this.bgmFadeAudio = null;
          this.startTrack(trackKey, gen);
        }
      }, BGM_FADE_MS / steps);
      return;
    }
    if (outgoing) outgoing.pause();
    this.bgmFadeAudio = null;
    this.startTrack(trackKey, gen);
  },

  startTrack(trackKey, gen) {
    if (!GameState.data.settings.sound) return;
    this.preloadBGM();
    const audio = this.bgmCache[trackKey] || this.bgmCache.MENU;
    audio.currentTime = 0;
    audio.volume = Math.min(1, this.getGain() * 1.15);

    audio.play().then(() => {
      if (gen !== this.bgmGeneration) {
        audio.pause();
        return;
      }
      this.bgmAudio = audio;
    }).catch((err) => {
      if (gen !== this.bgmGeneration) return;
      this.stopBGM();

      if (err && err.name === "NotAllowedError") {
        const unlock = () => {
          window.removeEventListener("pointerdown", unlock);
          if (gen === this.bgmGeneration && !this.bgmAudio) {
            this.currentTrackKey = null;
            this.switchTrack(trackKey);
          }
        };
        window.addEventListener("pointerdown", unlock, { once: true });
        return;
      }

      this.startFallbackSynth(trackKey, gen);
    });
  },

  stopBGM() {
    if (this.bgmFadeTimer) {
      clearInterval(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (this.bgmFadeAudio) {
      this.bgmFadeAudio.pause();
      this.bgmFadeAudio = null;
    }
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  },

  syncVolume() {
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.min(1, this.getGain() * 1.15);
    }
    if (!GameState.data.settings.sound) {
      this.bgmGeneration++;
      this.stopBGM();
    } else if (!this.bgmAudio && !this.synthTimer && this.currentTrackKey) {
      const key = this.currentTrackKey;
      this.currentTrackKey = null;
      this.switchTrack(key);
    }
  },

  startFallbackSynth(phaseKey, gen) {
    this.ensure();
    if (!this.ctx || gen !== this.bgmGeneration) return;

    const tempoMap = { MENU: 280, SCOUT: 165, SWARM: 132, BOSS: 125, BREATHER: 240, ULTIMATE: 118 };
    const interval = tempoMap[phaseKey] || 170;
    const patterns = {
      MENU:     [110, 0, 146.83, 0, 164.81, 0, 146.83, 0],
      SCOUT:    [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98],
      SWARM:    [130.81, 164.81, 196, 164.81, 146.83, 174.61, 220, 196],
      BOSS:     [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 98],
      BREATHER: [146.83, 0, 174.61, 220, 196, 0, 164.81, 146.83],
      ULTIMATE: [146.83, 220, 293.66, 220, 174.61, 261.63, 329.63, 293.66]
    };

    const seq = patterns[phaseKey] || patterns.SCOUT;
    this.synthStep = 0;

    this.synthTimer = setInterval(() => {
      if (gen !== this.bgmGeneration) {
        clearInterval(this.synthTimer);
        return;
      }
      const vol = this.getGain();
      if (vol <= 0 || !this.ctx) return;
      const freq = seq[this.synthStep % seq.length];
      this.synthStep++;
      if (!freq) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = phaseKey === "BOSS" ? "sawtooth" : (phaseKey === "ULTIMATE" ? "square" : "triangle");
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(vol * 0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (interval / 1000) * 0.9);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + (interval / 1000) * 0.92);
    }, interval);
  },

  playExplosion(combo = 0, isHeavy = false) {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    const comboPitch = 1 + Math.min(0.45, Math.max(0, combo) * 0.0075);
    const pitchJitter = (0.94 + Math.random() * 0.12) * comboPitch;

    this.playBuffer("slashEnergy", 0.72, 1.05 + Math.random() * 0.15);
    this.playBuffer("slashMetal", 0.65, 0.95 + Math.random() * 0.18);

    const boomKey = isHeavy ? "boomHeavy" : "boomLight";
    if (this.playBuffer(boomKey, isHeavy ? 1.15 : 0.95, pitchJitter)) {
      return;
    }

    const now = this.ctx.currentTime;
    const dur = isHeavy ? 0.48 : 0.35;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime((isHeavy ? 130 : 112) * pitchJitter, now);
    sub.frequency.exponentialRampToValueAtTime(28 * Math.min(1.25, comboPitch), now + dur * 0.85);

    subGain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * (isHeavy ? 1.0 : 0.8) * this.sfxHeadroom(1)), now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);

    sub.connect(subGain);
    subGain.connect(this.sfxBus || this.ctx.destination);
    sub.onended = () => {
      sub.disconnect();
      subGain.disconnect();
    };
    sub.start(now);
    sub.stop(now + dur);
  },

  playOdeToJoyNote(combo = 1, isCharming = false) {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    // 48ms minimum interval gate — enforced here at the audio boundary so every
    // caller (dense swarms included) stays rate-limited without duplicating timers.
    const nowMs = performance.now();
    if (nowMs - this.lastPianoNoteMs < 48) return;
    this.lastPianoNoteMs = nowMs;

    const rawNow = this.ctx.currentTime;
    const now = Math.max(rawNow, this.lastPianoTime + 0.032);
    this.lastPianoTime = now;

    const noteIdx = Math.max(0, combo - 1) % ODE_TO_JOY_HZ.length;
    const octaveShift = combo > ODE_TO_JOY_HZ.length ? 2.0 : 1.0;
    const baseFreq = ODE_TO_JOY_HZ[noteIdx] * octaveShift;

    const multipliers = (combo > 30 || isCharming)
      ? ODE_MULTIPLIERS_EXTENDED
      : ODE_MULTIPLIERS_STANDARD;
    const decay = isCharming ? 0.72 : 0.50;
    const headroom = this.sfxHeadroom(multipliers.length);

    for (let i = 0; i < multipliers.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(baseFreq * multipliers[i], now);

      const amp = (vol * (isCharming ? 0.44 : 0.34) * headroom) / (i === 0 ? 1 : 2.3);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + decay);

      osc.connect(gain);
      gain.connect(this.sfxBus || this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + decay + 0.02);
    }
  },

  playReadyCue(isUltimate = false) {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    const cueKey = isUltimate ? "readyUlt" : "readySalvo";
    if (this.playBuffer(cueKey, 0.95, 1.0)) return;

    const now = this.ctx.currentTime;
    const notes = isUltimate ? [587.33, 880, 1174.66] : [659.25, 987.77];
    const headroom = this.sfxHeadroom(notes.length);
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);

      gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * 0.28 * headroom), now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxBus || this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  },

  playMissileSalvo() {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    if (this.sfxBuffers.missileLaunch) {
      for (let i = 0; i < 4; i++) {
        this.playBuffer("missileLaunch", 0.65, 0.95 + i * 0.08, i * 0.045);
      }
      return;
    }

    const now = this.ctx.currentTime;
    const headroom = this.sfxHeadroom(4);
    for (let i = 0; i < 4; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      const t0 = now + i * 0.04;
      osc.frequency.setValueAtTime(240 + i * 45, t0);
      osc.frequency.exponentialRampToValueAtTime(85, t0 + 0.18);

      gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * 0.26 * headroom), t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.20);

      osc.connect(gain);
      gain.connect(this.sfxBus || this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + 0.22);
    }
  },

  playUltimate() {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    const now = this.ctx.currentTime;
    this.playExplosion(0, true);
    this.playBuffer("ultThruster", 0.95, 1.05);

    const headroom = this.sfxHeadroom(4);
    [293.66, 440, 587.33, 880].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.45);

      gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * 0.26 * headroom), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc.connect(gain);
      gain.connect(this.sfxBus || this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.58);
    });
  },

  playBurstChord() {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    const now = this.ctx.currentTime;
    const headroom = this.sfxHeadroom(4);
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      const t0 = now + idx * 0.03;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * 0.24 * headroom), t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxBus || this.ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + 0.48);
    });
  },

  playMiss() {
    this.ensure();
    const vol = this.getGain();
    if (!this.ctx || vol <= 0) return;

    if (this.playBuffer("hullWarning", 0.85, 0.92)) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.24);

    gain.gain.setValueAtTime(Math.min(SFX_HEADROOM_CAP, vol * 0.55 * this.sfxHeadroom(1)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxBus || this.ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.28);
  }
};
