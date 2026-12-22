import { PHASES, TUNING } from "../config.js";
import { AudioEngine } from "../audio.js";
import { sim } from "./combatState.js";
import { triggerBanner } from "./effects.js";
import { spawnRandomBoss } from "./bossController.js";
import { updateFarmSpawning } from "./waveDirector.js";

export const PHASE_ORDER = ["SCOUT", "SWARM", "BOSS", "BREATHER"];

// Uncapped exponential time + cycle tempo curve so pressure keeps climbing
export function computeTempo(cycleCount = sim.cycleCount) {
  const timeExp = Math.pow(1.014, sim.simTime / 10);
  const cycleExp = Math.pow(1.13, Math.max(0, cycleCount - 1));
  return TUNING.BASE_START_TEMPO * timeExp * cycleExp;
}

export function updatePhase(phaseKey, dt) {
  if (phaseKey !== "BOSS") {
    updateFarmSpawning(phaseKey, dt);
  }
}

export function enterPhase(phaseKey) {
  const cfg = PHASES[phaseKey] || PHASES.SCOUT;
  sim.phaseIndex = PHASE_ORDER.indexOf(cfg.id);
  if (sim.phaseIndex < 0) sim.phaseIndex = 0;

  sim.phaseTimer = cfg.timed ? cfg.duration : 0;
  sim.phaseDuration = cfg.timed ? cfg.duration : 0;
  sim.spawnAccumulator = 0;

  AudioEngine.setPhase(cfg.id);

  if (cfg.id === "BOSS") {
    sim.enemyPool.clear();
    sim.ringPool.clear();
    sim.patternHead = 0;
    sim.patternCount = 0;
    spawnRandomBoss();
    triggerBanner(`CYCLE ${sim.cycleCount} // ${cfg.label}`, cfg.color);
  } else {
    sim.boss.active = false;
    sim.ringPool.clear();
    triggerBanner(`PHASE ${cfg.step} // ${cfg.label}`, cfg.color);
  }
}

export function advancePhase() {
  const nextIndex = (sim.phaseIndex + 1) % PHASE_ORDER.length;
  let draftCycle = false;
  if (nextIndex === 0) {
    sim.cycleCount++;
    sim.tempo = computeTempo(sim.cycleCount);
    draftCycle = sim.cycleCount >= 2;
  }
  const nextKey = PHASE_ORDER[nextIndex];
  enterPhase(nextKey);
  if (draftCycle && sim.onDraftStart) sim.onDraftStart();
}

export function skipToBossPhase() {
  enterPhase("BOSS");
}