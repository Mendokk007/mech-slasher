import { TUNING, DEEMO_LANES } from "../config.js";
import { sim, PATTERN_CAP } from "./combatState.js";
import { projectForward } from "./projection.js";

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function patternLaneSweep(leftToRight, type, finalType, stepDelay = 0.28, leadDelay = 0.36) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    const lane = leftToRight ? i : (4 - i);
    out.push({
      lane,
      delay: i === 0 ? leadDelay : stepDelay,
      type: i === 4 ? (finalType || "gold") : type
    });
  }
  return out;
}

function patternPendulumWave(startLeft, type, finalType, stepDelay = 0.24, leadDelay = 0.32) {
  const out = [];
  const seq = startLeft ? [0, 1, 2, 3, 4, 3, 2, 1, 0] : [4, 3, 2, 1, 0, 1, 2, 3, 4];
  for (let i = 0; i < seq.length; i++) {
    out.push({
      lane: seq[i],
      delay: i === 0 ? leadDelay : stepDelay,
      type: i === seq.length - 1 ? (finalType || "gold") : type
    });
  }
  return out;
}

function patternCenterOutWeave(type, finalType, stepDelay = 0.32, leadDelay = 0.38) {
  const out = [];
  const seq = [2, 1, 3, 2, 4];
  for (let i = 0; i < seq.length; i++) {
    out.push({
      lane: seq[i],
      delay: i === 0 ? leadDelay : stepDelay,
      type: i === seq.length - 1 ? (finalType || "gold") : type
    });
  }
  return out;
}

function patternClusterPairs(type, finalType, groupDelay = 0.40, leadDelay = 0.38) {
  const out = [];
  const pairs = [[1, 2], [2, 3], [3, 4], [2, 3]];
  for (let idx = 0; idx < pairs.length; idx++) {
    const [a, b] = pairs[idx];
    const isGold = idx === pairs.length - 1;
    out.push({ lane: a, delay: idx === 0 ? leadDelay : groupDelay, type: isGold ? (finalType || "gold") : type });
    out.push({ lane: b, delay: TUNING.CLUSTER_PAIR_GAP, type: isGold ? (finalType || "gold") : type });
  }
  return out;
}

function patternZigZagWeave(type, finalType, stepDelay = 0.28, leadDelay = 0.36) {
  const out = [];
  const seq = [1, 3, 2, 4, 3];
  for (let i = 0; i < seq.length; i++) {
    out.push({
      lane: seq[i],
      delay: i === 0 ? leadDelay : stepDelay,
      type: i === seq.length - 1 ? (finalType || "gold") : type
    });
  }
  return out;
}

function patternCallAndResponse(type, finalType) {
  const out = [];
  const first = [0, 1, 2, 3, 4];
  const second = [4, 3, 2, 1, 0];
  for (let i = 0; i < first.length; i++) {
    out.push({
      lane: first[i],
      delay: i === 0 ? 0.34 : 0.24,
      type
    });
  }
  for (let i = 0; i < second.length; i++) {
    out.push({
      lane: second[i],
      delay: i === 0 ? 0.42 : 0.24,
      type: i === second.length - 1 ? (finalType || "gold") : type
    });
  }
  return out;
}

// All pattern descriptors are built once at module load. Each phrase maps to a
// fixed list of one or more pre-built descriptors, so selecting a wave during
// play performs zero array/object allocations.
const DYNAMIC_TYPES = ["aegis", "osprey", "valkyrie"];

function pickDynamicVariantIndex() {
  const r = Math.random();
  return r < 0.48 ? 0 : (r < 0.82 ? 1 : 2);
}

function buildDynamicVariants(buildFn) {
  const variants = new Array(DYNAMIC_TYPES.length);
  for (let i = 0; i < DYNAMIC_TYPES.length; i++) {
    variants[i] = buildFn(DYNAMIC_TYPES[i]);
  }
  return variants;
}

function buildPatternTable(entryForPhrase) {
  const table = new Array(10);
  for (let phrase = 0; phrase < 10; phrase++) {
    table[phrase] = entryForPhrase(phrase);
  }
  return table;
}

const BREATHER_CENTER = patternCenterOutWeave("gold", "gold", 0.32, 0.38);
const BREATHER_SWEEP_L = patternLaneSweep(true, "gold", "gold", 0.28, 0.36);
const BREATHER_SWEEP_R = patternLaneSweep(false, "gold", "gold", 0.28, 0.36);
const BREATHER_ZIG = patternZigZagWeave("gold", "gold", 0.36, 0.42);

const BREATHER_TABLE = buildPatternTable((phrase) => {
  if (phrase < 5) return [BREATHER_CENTER];
  if (phrase < 8) return [phrase % 2 === 0 ? BREATHER_SWEEP_L : BREATHER_SWEEP_R];
  return [BREATHER_ZIG];
});

const SCOUT_CENTER = patternCenterOutWeave("aegis", "gold", 0.32, 0.38);
const SCOUT_SWEEP_L = patternLaneSweep(true, "osprey", "gold", 0.28, 0.36);
const SCOUT_SWEEP_R = patternLaneSweep(false, "osprey", "gold", 0.28, 0.36);
const SCOUT_ZIG = patternZigZagWeave("aegis", "gold", 0.28, 0.36);
const SCOUT_CLUSTER = patternClusterPairs("osprey", "gold", 0.40, 0.38);

const SCOUT_TABLE = buildPatternTable((phrase) => {
  if (phrase < 3) return [SCOUT_CENTER];
  if (phrase < 7) return [phrase % 2 === 0 ? SCOUT_SWEEP_L : SCOUT_SWEEP_R];
  if (phrase < 9) return [SCOUT_ZIG];
  return [SCOUT_CLUSTER];
});

const SWARM_SWEEP_L = buildDynamicVariants((type) => patternLaneSweep(true, type, "gold", 0.28, 0.36));
const SWARM_SWEEP_R = buildDynamicVariants((type) => patternLaneSweep(false, type, "gold", 0.28, 0.36));
const SWARM_PEND_L = buildDynamicVariants((type) => patternPendulumWave(true, type, "gold", 0.24, 0.32));
const SWARM_PEND_R = buildDynamicVariants((type) => patternPendulumWave(false, type, "gold", 0.24, 0.32));
const SWARM_ZIG = buildDynamicVariants((type) => patternZigZagWeave(type, "gold", 0.28, 0.36));
const SWARM_CALL = buildDynamicVariants((type) => patternCallAndResponse(type, "gold"));
const SWARM_CLUSTER_A = patternClusterPairs("aegis", "gold", 0.40, 0.38);
const SWARM_CLUSTER_O = patternClusterPairs("osprey", "gold", 0.40, 0.38);

const SWARM_TABLE = buildPatternTable((phrase) => {
  if (phrase === 0) return SWARM_SWEEP_L;
  if (phrase === 1) return [SWARM_CLUSTER_A];
  if (phrase === 2) return SWARM_PEND_L;
  if (phrase === 3) return SWARM_ZIG;
  if (phrase === 4) return SWARM_CALL;
  if (phrase === 5) return SWARM_SWEEP_R;
  if (phrase === 6) return [SWARM_CLUSTER_O];
  if (phrase === 7) return SWARM_PEND_R;
  if (phrase === 8) return SWARM_ZIG;
  return SWARM_CALL;
});

export function enqueueWavePattern(phaseKey) {
  const phrase = sim.deemoPhraseIndex % 10;
  sim.deemoPhraseIndex++;

  const variants = phaseKey === "BREATHER"
    ? BREATHER_TABLE[phrase]
    : (phaseKey === "SCOUT" ? SCOUT_TABLE[phrase] : SWARM_TABLE[phrase]);
  const pattern = variants.length === 1
    ? variants[0]
    : variants[pickDynamicVariantIndex()];

  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i];
    if (sim.patternCount >= PATTERN_CAP) break;
    const clampedLane = Math.max(0, Math.min(DEEMO_LANES.length - 1, p.lane));
    const slot = sim.patternSlots[(sim.patternHead + sim.patternCount) % PATTERN_CAP];
    slot.worldX = DEEMO_LANES[clampedLane];
    slot.worldY = 0.34;
    slot.delay = p.delay;
    slot.type = p.type;
    slot.laneIndex = clampedLane;
    sim.patternCount++;
  }
}

export function updateFarmSpawning(phaseKey, dt) {
  sim.spawnTimer -= dt;
  if (sim.spawnTimer <= 0) {
    if (sim.patternCount === 0) enqueueWavePattern(phaseKey);
    if (sim.patternCount > 0) {
      const slot = sim.patternSlots[sim.patternHead];
      sim.patternHead = (sim.patternHead + 1) % PATTERN_CAP;
      sim.patternCount--;

      const enemy = sim.enemyPool.acquire();
      if (enemy) {
        enemy.laneIndex = slot.laneIndex;
        enemy.worldX = slot.worldX;
        enemy.worldY = slot.worldY;
        enemy.worldZ = TUNING.Z_FAR;
        enemy.speedZ = clamp(
          TUNING.ENEMY_SPEED_BASE * sim.tempo,
          TUNING.ENEMY_SPEED_MIN,
          TUNING.ENEMY_SPEED_MAX
        );
        enemy.type = slot.type;
        enemy.swayPhase = 0;

        // Initialize current & previous screen coordinates immediately to prevent frame-1 interpolation pop
        projectForward(sim.proj, sim.canvas.width, sim.canvas.height, enemy.worldX, enemy.worldY, enemy.worldZ);
        enemy.projX = sim.proj.x;
        enemy.projY = sim.proj.y;
        enemy.prevProjX = sim.proj.x;
        enemy.prevProjY = sim.proj.y;
        enemy.projScale = sim.proj.scale;
      }

      const cadenceMult = sim.ultActiveTimer > 0 ? TUNING.ULT_SPAWN_RATE_MULT : 1.0;
      if (sim.patternCount === 0) {
        const rest = Math.max(
          TUNING.PATTERN_REST_MIN,
          TUNING.PATTERN_REST_SEC - Math.max(0, sim.cycleCount - 1) * TUNING.PATTERN_REST_CYCLE_STEP
        );
        sim.spawnTimer = rest / cadenceMult;
      } else if (slot.delay <= 0.06) {
        sim.spawnTimer = slot.delay / cadenceMult;
      } else {
        const scaled = (slot.delay - Math.max(0, sim.cycleCount - 1) * TUNING.SPAWN_CYCLE_STEP) / cadenceMult;
        sim.spawnTimer = clamp(scaled, TUNING.SPAWN_DELAY_MIN, TUNING.SPAWN_DELAY_MAX);
      }
    }
  }
}
