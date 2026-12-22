import { TUNING, PHASES } from "./config.js";
import { GameState } from "./state.js";
import { AudioEngine } from "./audio.js";
import { sim, events, resetRun } from "./combat/combatState.js";
import { stepSimulation } from "./combat/simulation.js";
import { PHASE_ORDER, enterPhase, skipToBossPhase } from "./combat/phaseMachine.js";
import { spawnFloatingText, spawnShockwave, triggerBanner, triggerAbilityCallout } from "./combat/effects.js";
import { requestLock, releaseLock } from "./combat/pointerLock.js";
import { bindInput } from "./combat/input.js";
import { renderCombat, prewarmMechSprites, prewarmCombatVisuals } from "./render/combatRenderer.js";

let lastHudSyncMs = 0;
let smoothedDt = 1 / 60;

const REFRESH_STEPS = [1 / 60, 1 / 75, 1 / 90, 1 / 120, 1 / 144, 1 / 165, 1 / 240];
const VSYNC_TOLERANCE_SEC = 0.00085;
function snapToVSync(rawSec) {
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < REFRESH_STEPS.length; i++) {
    const dist = Math.abs(rawSec - REFRESH_STEPS[i]);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return (bestIdx >= 0 && bestDist <= VSYNC_TOLERANCE_SEC) ? REFRESH_STEPS[bestIdx] : rawSec;
}

export const CombatEngine = {
  state: sim,
  events,

  get running() { return sim.running; },
  get boss() { return sim.boss; },
  get ultActiveTimer() { return sim.ultActiveTimer; },
  get ultCharge() { return sim.ultCharge; },
  get phaseIndex() { return sim.phaseIndex; },
  get runMods() { return sim.runMods; },
  get tempo() { return sim.tempo; },

  setStartHandler(fn) {
    sim.requestStart = fn;
  },

  init() {
    sim.canvas = document.getElementById("gameCanvas");
    sim.ctx = sim.canvas.getContext("2d", { alpha: false });
    sim.boundLoop = (now) => this.loop(now);
    // Late-bound terminal callback: lets simulation.js finish a run without
    // importing CombatEngine (which would reintroduce the combat.js <-> simulation.js cycle).
    sim.onFinishRun = () => this.finishRun();

    prewarmMechSprites(sim.canvas.width, sim.canvas.height);
    prewarmCombatVisuals(sim.canvas.width, sim.canvas.height);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        sim.lastTime = performance.now();
        smoothedDt = 1 / 60;
      }
    });

    this.bindDomainEvents();
    bindInput({
      setPaused: (state) => this.setPaused(state),
      handleResize: () => this.handleResize(),
      requestStart: () => sim.requestStart?.(),
      skipToBoss: () => {
        if (sim.running && !sim.paused) skipToBossPhase();
      }
    });
    this.render();
  },

  bindDomainEvents() {
    events.on("target:killed", (p) => {
      // 48ms piano gate now lives in AudioEngine.playOdeToJoyNote at the audio
      // boundary; milestone burst chords stay outside it so a %10 kill still
      // lands its chord even when it arrives <48ms after the previous kill.
      AudioEngine.playOdeToJoyNote(p.combo, !!p.isCharming);
      if (p.combo % 10 === 0) {
        AudioEngine.playBurstChord();
        sim.trauma = Math.min(1, sim.trauma + 0.14);
      }
      const prefix = p.isCharming ? "CHARMING! " : "";
      const milestone = p.combo % 5 === 0 ? ` · ${p.combo}×!` : "";
      spawnFloatingText(p.x, p.y - 22, `${prefix}+${p.gained}${milestone}`, p.color);
    });

    events.on("ability:ready", (p) => {
      AudioEngine.playReadyCue(p.isUlt);
      spawnShockwave(sim.mechX, sim.mechY, 24, p.isUlt ? "#ffffff" : "#38e8ff", 380);
      triggerAbilityCallout(
        p.isUlt ? "SERAPH WINGS READY [RMB]" : "VALKYRIE SALVO READY [LMB]",
        p.isUlt ? "#ffffff" : "#38e8ff",
        p.isUlt
      );
    });

    events.on("ult:activated", () => {
      AudioEngine.playUltimate();
      AudioEngine.setUltimateBGM(true);
      for (let i = 0; i < sim.wingTrails.length; i++) sim.wingTrails[i].clear();
      sim.flashAlpha = 0.45;
      spawnShockwave(sim.mechX, sim.mechY, 34, "#ffffff", 520);
      triggerBanner(`SERAPH ROCKET-BOOST // DEEP REACH UNLOCKED (${TUNING.ULT_DURATION_SEC}S)`, "#ffffff");
    });

    events.on("hull:hit", (p) => {
      AudioEngine.playMiss();
      if (sim.boss.active) {
        spawnFloatingText(p.x, p.y, "-3.5S BOSS TIME!", "#ef4444", 550);
      }
    });

    // Defer terminal/phase transitions: emitting these mid-step must never call
    // finishRun()/advancePhase() reentrantly. stepSimulation() flushes them at
    // the very end of the frame, after every subsystem has finished.
    events.on("boss:defeated", () => {
      sim.bossSlowMoTimer = 0.65;
      sim.pendingBossDefeated = true;
    });
    // "breach" / "overheat" / "hull" / "boss_timeout" all flow through the
    // deferred pendingRunOverReason flush at the end of stepSimulation().
    events.on("run:over", (payload) => {
      sim.pendingRunOverReason = payload?.reason || "hull";
    });
  },

  setPaused(state) {
    if (!sim.running) return;
    // Draft picks own the pause state; releaseLock() from a pointerlockchange
    // while #draftModal is open must not raise the pause overlay over it.
    if (state && document.getElementById("draftModal")?.classList.contains("active")) return;
    sim.paused = state;
    const overlay = document.getElementById("pauseOverlay");
    if (state) {
      releaseLock();
      overlay?.classList.add("active");
    } else {
      overlay?.classList.remove("active");
      sim.lastTime = performance.now();
      smoothedDt = 1 / 60;
      requestLock();
    }
  },

  setDraftPause(active) {
    if (!active) document.getElementById("pauseOverlay")?.classList.remove("active");
    if (!sim.running) return;
    sim.paused = active;
    if (active) {
      releaseLock();
      sim.lastTime = performance.now();
      smoothedDt = 1 / 60;
    } else {
      sim.lastTime = performance.now();
      smoothedDt = 1 / 60;
      requestLock();
    }
  },

  handleResize() {
    const canvas = sim.canvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    sim.canvasCssW = rect.width;
    sim.canvasCssH = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, TUNING.MAX_DPR);
    const w = Math.floor(rect.width * dpr);
    const h = Math.floor(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      sim.mechX = w * 0.5;
      sim.mechY = h * TUNING.HIGHWAY_BOT_Y_RATIO;
      sim.prevMechX = sim.mechX;
      sim.prevMechY = sim.mechY;
      prewarmMechSprites(w, h);
      prewarmCombatVisuals(w, h);
    }
  },

  start(onHudUpdate, onGameOver) {
    if (sim.running) return;
    document.getElementById("battleWrap")?.classList.add("fullscreen-active");
    this.handleResize();
    sim.onHudUpdate = onHudUpdate;
    sim.onGameOver = onGameOver;

    const stats = GameState.getEffectiveStats(GameState.data.selectedMech);
    if (!stats) return;

    // Pre-build normal + Ultimate sprite strips before frame 1 so RMB activation never stutters
    prewarmMechSprites(sim.canvas.width, sim.canvas.height);
    prewarmCombatVisuals(sim.canvas.width, sim.canvas.height);

    resetRun(stats, sim.canvas.width, sim.canvas.height);
    document.getElementById("pauseOverlay")?.classList.remove("active");
    document.getElementById("draftModal")?.classList.remove("active");

    sim.running = true;
    sim.lastTime = performance.now();
    lastHudSyncMs = 0;
    AudioEngine.resetNoteTiming();
    smoothedDt = 1 / 60;

    AudioEngine.setUltimateBGM(false);
    AudioEngine.setPhase("SCOUT");
    AudioEngine.ensure();
    enterPhase("SCOUT");
    requestLock();

    if (sim.rafId) cancelAnimationFrame(sim.rafId);
    sim.rafId = requestAnimationFrame(sim.boundLoop);
  },

  abortToHangar() {
    sim.running = false;
    sim.paused = false;
    cancelAnimationFrame(sim.rafId);
    releaseLock();
    document.getElementById("pauseOverlay")?.classList.remove("active");
    document.getElementById("draftModal")?.classList.remove("active");
    document.getElementById("battleWrap")?.classList.remove("fullscreen-active");
    AudioEngine.setUltimateBGM(false);
    AudioEngine.setPhase("MENU");
    this.render();
  },

  finishRun() {
    if (!sim.running) return;
    sim.running = false;
    sim.paused = false;
    cancelAnimationFrame(sim.rafId);
    releaseLock();
    document.getElementById("pauseOverlay")?.classList.remove("active");
    document.getElementById("draftModal")?.classList.remove("active");
    document.getElementById("battleWrap")?.classList.remove("fullscreen-active");
    AudioEngine.setUltimateBGM(false);
    AudioEngine.setPhase("MENU");

    const alloy = Math.max(10, Math.floor(sim.score / 35) + sim.clearedCount);
    const credits = Math.max(25, Math.floor(sim.score / 15));
    GameState.data.materials += alloy;
    GameState.data.coins += credits;
    if (sim.score > GameState.data.bestScore) {
      GameState.data.bestScore = sim.score;
    }
    GameState.save();

    this.render();
    sim.onGameOver?.({
      score: sim.score,
      cleared: sim.clearedCount,
      missed: sim.missedCount,
      maxCombo: sim.maxCombo,
      alloy,
      credits
    });
  },

  loop(now = performance.now()) {
    if (!sim.running) return;
    const rawMs = Math.max(0, now - sim.lastTime);
    sim.lastTime = now;

    if (rawMs > 0) {
      sim.frameTimeMs = sim.frameTimeMs * 0.9 + rawMs * 0.1;
      sim.fps = 1000 / sim.frameTimeMs;
    }

    if (!sim.paused) {
      const clampedSec = Math.min(rawMs / 1000, TUNING.DT_CLAMP_MS / 1000);
      const snapped = snapToVSync(clampedSec);
      smoothedDt = smoothedDt * 0.72 + snapped * 0.28;
      sim.renderAlpha = 1;

      if (smoothedDt > 0) {
        stepSimulation(smoothedDt);
      }

      if (sim.onHudUpdate && now - lastHudSyncMs >= 250) {
        lastHudSyncMs = now;
        sim.onHudUpdate();
      }
    }
    this.render();
    if (sim.running) {
      sim.rafId = requestAnimationFrame(sim.boundLoop);
    }
  },

  render() {
    renderCombat(sim, PHASE_ORDER, PHASES);
  }
};
