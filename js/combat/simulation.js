import { TUNING, PHASES } from "../config.js";
import { GameState } from "../state.js";
import { AudioEngine } from "../audio.js";
import { sim, events, readyPayload } from "./combatState.js";
import { stepEffects, spawnFloatingText, spawnShockwave, triggerBanner } from "./effects.js";
import { PHASE_ORDER, advancePhase, updatePhase, computeTempo } from "./phaseMachine.js";
import { stepEnemies } from "./enemySystem.js";
import { updateMissiles, getMissileCooldownMax } from "./weapons.js";
import { stepBossBullets, updateBossEncounter } from "./bossController.js";

const TIP_X = [-1.45, 1.45];
const TIP_Y = [-0.42, -0.42];

// One OVERHEAT_DAMAGE tick per second of camping; meltdown still lands at the full fuse.
const OVERHEAT_DAMAGE_TICK_SEC = 1.0;
let overheatDamageStage = 0;

function ventOverheatState() {
  overheatDamageStage = 0;
}

function applyOverheatDamage(ticks) {
  const dmg = TUNING.OVERHEAT_DAMAGE * ticks;
  sim.hp = Math.max(0, sim.hp - dmg);
  sim.trauma = Math.min(1, sim.trauma + 0.18 * ticks);
  sim.flashAlpha = Math.max(sim.flashAlpha, 0.28);
  spawnFloatingText(sim.mechX, sim.mechY - 26, `-${dmg} HP // OVERHEAT`, "#f97316");
  if (sim.onHudUpdate) sim.onHudUpdate();
  if (sim.hp <= 0) {
    events.emit("run:over", { reason: "overheat" });
  }
}

function updateSpawnOverheat(simDt, W, H) {
  if (sim.overheatCooldown > 0) {
    sim.overheatCooldown = Math.max(0, sim.overheatCooldown - simDt);
    sim.overheat = 0;
    sim.overheatTimer = 0;
    sim.inSpawnZone = false;
    ventOverheatState();
    return;
  }

  if (sim.ultActiveTimer > 0) {
    sim.inSpawnZone = false;
    sim.overheatTimer = Math.max(0, sim.overheatTimer - simDt * TUNING.OVERHEAT_COOL_RATE * TUNING.OVERHEAT_FUSE_SEC);
    sim.overheat = Math.max(0, sim.overheat - TUNING.OVERHEAT_COOL_RATE * simDt);
    overheatDamageStage = Math.floor(sim.overheatTimer / OVERHEAT_DAMAGE_TICK_SEC);
    return;
  }

  // Reachable anti-camp zone: hovering above 0.31H (mechY <= 0.31H) builds heat;
  // dropping below it decays the meter cleanly back to zero.
  const campThresholdY = H * TUNING.OVERHEAT_ZONE_Y_RATIO;
  sim.inSpawnZone = sim.mechY <= campThresholdY;

  if (sim.inSpawnZone) {
    sim.overheatTimer = Math.min(TUNING.OVERHEAT_FUSE_SEC, sim.overheatTimer + simDt);
    sim.overheat = sim.overheatTimer / TUNING.OVERHEAT_FUSE_SEC;

    const stage = Math.floor(sim.overheatTimer / OVERHEAT_DAMAGE_TICK_SEC);
    if (stage > overheatDamageStage) {
      const ticks = stage - overheatDamageStage;
      overheatDamageStage = stage;
      applyOverheatDamage(ticks);
      if (!sim.running) return;
    }

    if (sim.overheatTimer >= TUNING.OVERHEAT_FUSE_SEC) {
      sim.overheatTimer = TUNING.OVERHEAT_FUSE_SEC;
      sim.overheat = 1;
      sim.inSpawnZone = false;
      ventOverheatState();

      sim.hp = 0;
      sim.combo = 0;
      sim.comboTimer = 0;
      sim.trauma = 1;
      sim.flashAlpha = 0.75;
      if (sim.onHudUpdate) sim.onHudUpdate();

      spawnShockwave(sim.mechX, sim.mechY, 22, "#ff3b6b");
      spawnFloatingText(sim.mechX, sim.mechY - 26, "CORE MELTDOWN // KIA", "#ff3b6b");
      triggerBanner("SPAWN OVERHEAT // INSTANT KILL", "#ff3b6b");
      events.emit("run:over", { reason: "overheat" });
    }
  } else if (sim.overheat > 0 || sim.overheatTimer > 0) {
    sim.overheat = Math.max(0, sim.overheat - TUNING.OVERHEAT_COOL_RATE * simDt);
    sim.overheatTimer = sim.overheat * TUNING.OVERHEAT_FUSE_SEC;
    overheatDamageStage = Math.floor(sim.overheatTimer / OVERHEAT_DAMAGE_TICK_SEC);
  } else {
    ventOverheatState();
  }
}

export function stepSimulation(dt) {
  sim.simTime += dt;
  const reduced = GameState.data.settings.reducedMotion;

  const phaseKey = PHASE_ORDER[sim.phaseIndex];
  const phaseDef = PHASES[phaseKey];

  if (phaseDef.timed) {
    sim.phaseTimer -= dt;
    if (sim.phaseTimer <= 0) {
      advancePhase();
      return;
    }
  }

  let simDt = dt;
  if (sim.bossSlowMoTimer > 0 && !reduced) {
    sim.bossSlowMoTimer = Math.max(0, sim.bossSlowMoTimer - dt);
    simDt = dt * 0.35;
  }

  const W = sim.canvas.width;
  const H = sim.canvas.height;

  sim.tempo = computeTempo(sim.cycleCount);

  if (sim.ultActiveTimer > 0) {
    sim.ultActiveTimer = Math.max(0, sim.ultActiveTimer - simDt);
    const s = H * TUNING.MECH_SCALE_RATIO;
    for (let i = 0; i < 2; i++) {
      sim.wingTrails[i].push(sim.mechX + TIP_X[i] * s, sim.mechY + TIP_Y[i] * s);
    }
    if (sim.ultActiveTimer === 0) {
      AudioEngine.setUltimateBGM(false);
      for (let i = 0; i < 2; i++) sim.wingTrails[i].clear();
      // Overdrive is over: re-clamp any remaining cooldown against the freshly
      // evaluated normal cadence so getMissileCooldownMax() alone governs the
      // next salvo, with no 5.0s Ultimate state lingering past the window.
      const postUltCd = getMissileCooldownMax();
      if (sim.missileCooldown > postUltCd) sim.missileCooldown = postUltCd;
    }
  } else {
    sim.ultCharge = Math.min(1, sim.ultCharge + (simDt / TUNING.ULT_COOLDOWN_SEC) * sim.runMods.ultGainMult);
    if (sim.ultCharge >= 1 && !sim.ultWasReady) {
      sim.ultWasReady = true;
      readyPayload.isUlt = true;
      events.emit("ability:ready", readyPayload);
    }
  }

  if (sim.missileCooldown > 0) {
    sim.missileCooldown = Math.max(0, sim.missileCooldown - simDt);
    if (sim.missileCooldown === 0 && !sim.missileWasReady) {
      sim.missileWasReady = true;
      readyPayload.isUlt = false;
      events.emit("ability:ready", readyPayload);
    }
  }

  sim.mechBank *= Math.pow(0.05, simDt);
  sim.mechThrust *= Math.pow(0.05, simDt);
  sim.mechSwing = Math.max(0, sim.mechSwing - simDt * 6.5);
  sim.invulnTimer = Math.max(0, sim.invulnTimer - simDt);

  updateSpawnOverheat(simDt, W, H);

  if (sim.combo > 0) {
    sim.comboTimer -= simDt;
    if (sim.comboTimer <= 0) sim.combo = 0;
  }
  sim.comboPop = Math.max(0, sim.comboPop - simDt * 5);
  sim.scorePop = Math.max(0, sim.scorePop - simDt * 5);

  // run:over / boss:defeated may be emitted from any subsystem below. Never
  // switch phase or end the run reentrantly mid-step: guard each subsystem and
  // flush the deferred signals only after the whole step has finished.
  if (sim.running && !sim.pendingRunOverReason) {
    updatePhase(phaseKey, simDt);

    if (sim.boss.active && !sim.pendingRunOverReason) {
      updateBossEncounter(simDt);
    }
  }

  const dprScale = W / 1280;
  const ultMult = sim.ultActiveTimer > 0 ? TUNING.ULT_REACH_MULT : 1.0;
  const baseReach = sim.mechStats.bladeReach * dprScale * ultMult * sim.runMods.reachMult;
  const swipeAngle = Math.atan2(sim.mechThrust * -1, sim.mechBank || 1);

  const armedDepth = sim.ultActiveTimer > 0 ? TUNING.Z_ULT_ARMED_MAX : TUNING.Z_ARMED_MAX;

  if (sim.running && !sim.pendingRunOverReason) {
    stepEnemies(simDt, W, H, baseReach, dprScale, swipeAngle, armedDepth);
  }
  if (sim.running && !sim.pendingRunOverReason) {
    updateMissiles(simDt, W, H, dprScale);
    stepBossBullets(simDt, W, H);
  }

  stepEffects(simDt);

  // Deferred transitions: a run over is terminal and wins over a boss clear.
  if (sim.pendingRunOverReason) {
    sim.pendingBossDefeated = false;
    sim.pendingRunOverReason = null;
    if (sim.onFinishRun) sim.onFinishRun();
    return;
  }
  if (sim.pendingBossDefeated) {
    sim.pendingBossDefeated = false;
    advancePhase();
  }
}
