import { TUNING, PHASES } from "../config.js";
import { ObjectPool, TrailRingBuffer, SpatialGrid2D, EventBus } from "../structures.js";

export const PATTERN_CAP = 16;
export const MAX_WEAK_POINTS = 4;

export const events = new EventBus();

export const killPayload = { x: 0, y: 0, gained: 0, color: "#fff", combo: 0, isHeavy: false };
export const hullPayload = { x: 0, y: 0 };
export const readyPayload = { isUlt: false };

function makeWeakPoint(id) {
  return { id, offsetX: 0, offsetY: 0, pulse: 0, alive: false, gen: 0 };
}

function makeRange(n, factory) {
  const arr = new Array(n);
  for (let i = 0; i < n; i++) arr[i] = factory(i);
  return arr;
}

export const sim = {
  canvas: null,
  ctx: null,
  canvasCssW: 1280,
  canvasCssH: 720,
  onHudUpdate: null,
  onGameOver: null,
  onFinishRun: null,
  boundLoop: null,

  running: false,
  // Deferred terminal/phase signals: emitted mid-step, flushed at the end of stepSimulation()
  pendingRunOverReason: null,
  pendingBossDefeated: false,
  paused: false,
  rafId: null,
  lastTime: 0,
  accumulator: 0,
  renderAlpha: 1,
  simTime: 0,

  showDebug: false,
  fps: 60,
  frameTimeMs: 16.6,

  hp: 110,
  maxHp: 110,
  score: 0,
  scorePop: 0,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  comboPop: 0,
  cycleCount: 1,
  lastBossVariant: -1,
  phaseIndex: 0,
  phaseTimer: 0,
  tempo: TUNING.BASE_START_TEMPO,
  clearedCount: 0,
  missedCount: 0,

  mechX: 640,
  mechY: 540,
  prevMechX: 640,
  prevMechY: 540,
  mechBank: 0,
  mechThrust: 0,
  mechSwing: 0,
  swingDir: 1,
  invulnTimer: 0,
  mechStats: null,

  overheat: 0,
  overheatTimer: 0,
  overheatCooldown: 0,
  inSpawnZone: false,

  wingTrails: makeRange(2, () => new TrailRingBuffer(12)),

  runMods: {
    reachMult: 1.0,
    bonusMissiles: 0,
    missileCdReduction: 0,
    scoreMult: 1.0,
    ultGainMult: 1.0,
    bonusBossTime: 0
  },

  ultCharge: 0,
  ultActiveTimer: 0,
  ultWasReady: false,
  missileCooldown: 0,
  missileWasReady: true,
  deemoPhraseIndex: 0,

  calloutUlt: { text: "", color: "#ffffff", life: 0, maxLife: 1.6 },
  calloutMissile: { text: "", color: "#c084fc", life: 0, maxLife: 1.6 },

  boss: {
    active: false,
    variant: 0,
    x: 640,
    y: 230,
    hp: 4800,
    maxHp: 4800,
    killTimer: 45,
    maxKillTimer: 45,
    hitFlash: 0,
    fireTimer: 0,
    telegraphTimer: 0,
    spiralAngle: 0,
    moveClock: 0,
    enraged: false,
    wpCount: 0,
    wpHitCooldown: 0,
    weakPoints: makeRange(MAX_WEAK_POINTS, makeWeakPoint)
  },

  patternSlots: makeRange(PATTERN_CAP, () => ({ worldX: 0, worldY: 0, delay: 0, type: "aegis", laneIndex: 2 })),
  patternHead: 0,
  patternCount: 0,
  spawnTimer: 0,

  hitStopMs: 0,
  bossSlowMoTimer: 0,
  trauma: 0,
  zoomPunch: 0,
  flashAlpha: 0,
  bannerText: "",
  bannerColor: "#38e8ff",
  bannerLife: 0,

  // Ring-buffer cursors for visual pools: a full pool overwrites its oldest slot in-place.
  particleCursor: 0,
  textCursor: 0,
  shockwaveCursor: 0,

  enemyPool: new ObjectPool(TUNING.MAX_ENEMIES, () => ({
    worldX: 0, worldY: 0.42, worldZ: TUNING.Z_FAR,
    speedZ: 3.4, type: "aegis", swayPhase: 0, laneIndex: 2,
    projX: 0, projY: 0, prevProjX: 0, prevProjY: 0, projScale: 1
  })),
  ringPool: new ObjectPool(TUNING.MAX_RINGS, () => ({
    x: 0, y: 0, vx: 0, vy: 0, radius: 11, color: "#ff3b6b"
  })),
  slicePool: new ObjectPool(TUNING.MAX_SLICES, () => ({
    x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, r: 22, color: "#fff", life: 0, maxLife: 0.45
  })),
  particlePool: new ObjectPool(TUNING.MAX_PARTICLES, () => ({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 3.5, color: "#fff"
  })),
  missilePool: new ObjectPool(TUNING.MAX_MISSILES, () => ({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, targetRef: null, targetType: "none", targetGen: 0,
    trail: new TrailRingBuffer(8)
  })),
  textPool: new ObjectPool(28, () => ({
    x: 0, y: 0, text: "", color: "#fff", life: 0, maxLife: 600
  })),
  wavePool: new ObjectPool(28, () => ({
    x: 0, y: 0, r: 10, life: 0, maxLife: 300, color: "#fff"
  })),

  enemyGrid: new SpatialGrid2D(8, 6, TUNING.MAX_ENEMIES),

  queryBuf: new Array(TUNING.MAX_ENEMIES),
  targetBuf: new Array(TUNING.MAX_ENEMIES),
  aliveWpBuf: new Array(MAX_WEAK_POINTS),
  proj: { x: 0, y: 0, scale: 1 },

  warpStars: makeRange(64, () => ({
    laneNorm: (Math.random() * 2 - 1) * 3.4,
    dist: Math.random(),
    speed: 0.42 + Math.random() * 0.95,
    colorIdx: Math.floor(Math.random() * 3)
  }))
};

// Ring-buffer acquire for the three visual pools: advances sim[cursorKey] on
// every spawn so a full pool recycles its oldest slot in-place with zero allocation.
function attachRingCursor(pool, cursorKey) {
  pool.acquire = function ringAcquire() {
    const cap = this.capacity;
    const stack = this.freeStack;
    const idx = sim[cursorKey];
    const obj = this.items[idx];
    if (obj.active) {
      // Full at the write head: overwrite the oldest live slot (freeStack unchanged).
    } else {
      for (let i = 0; i < this.freeTop; i++) {
        if (stack[i] === idx) {
          stack[i] = stack[--this.freeTop];
          break;
        }
      }
      obj.active = true;
    }
    sim[cursorKey] = (idx + 1) % cap;
    return obj;
  };
}
attachRingCursor(sim.particlePool, "particleCursor");
attachRingCursor(sim.textPool, "textCursor");
attachRingCursor(sim.wavePool, "shockwaveCursor");

export function getMissileCooldownMax() {
  if (sim.ultActiveTimer > 0) return TUNING.ULT_MISSILE_COOLDOWN_SEC;
  return Math.max(TUNING.MISSILE_COOLDOWN_FLOOR, TUNING.MISSILE_COOLDOWN_SEC - sim.runMods.missileCdReduction);
}

export function resetRun(stats, W, H) {
  sim.mechStats = stats;
  sim.pendingRunOverReason = null;
  sim.pendingBossDefeated = false;
  sim.hp = stats.maxHp;
  sim.maxHp = stats.maxHp;
  sim.score = 0;
  sim.scorePop = 0;
  sim.combo = 0;
  sim.maxCombo = 0;
  sim.comboTimer = 0;
  sim.comboPop = 0;
  sim.cycleCount = 1;
  sim.lastBossVariant = -1;
  sim.phaseIndex = 0;
  sim.phaseTimer = PHASES.SCOUT.duration;
  sim.tempo = TUNING.BASE_START_TEMPO;
  sim.clearedCount = 0;
  sim.missedCount = 0;
  sim.patternHead = 0;
  sim.patternCount = 0;
  sim.spawnTimer = 0.2;
  sim.deemoPhraseIndex = 0;
  sim.hitStopMs = 0;
  sim.bossSlowMoTimer = 0;
  sim.trauma = 0;
  sim.zoomPunch = 0;
  sim.flashAlpha = 0;
  sim.bannerText = "";
  sim.bannerColor = "#38e8ff";
  sim.bannerLife = 0;
  sim.invulnTimer = 0;
  sim.mechBank = 0;
  sim.mechThrust = 0;
  sim.mechSwing = 0;
  sim.swingDir = 1;
  sim.overheat = 0;
  sim.overheatTimer = 0;
  sim.overheatCooldown = 0;
  sim.inSpawnZone = false;
  sim.ultCharge = 0.45;
  sim.ultActiveTimer = 0;
  sim.ultWasReady = false;
  sim.missileCooldown = 0;
  sim.missileWasReady = true;
  sim.calloutUlt.text = "";
  sim.calloutUlt.color = "#ffffff";
  sim.calloutUlt.life = 0;
  sim.calloutMissile.text = "";
  sim.calloutMissile.color = "#c084fc";
  sim.calloutMissile.life = 0;
  sim.boss.active = false;
  sim.boss.wpHitCooldown = 0;
  sim.paused = false;
  sim.accumulator = 0;
  sim.renderAlpha = 1;
  sim.simTime = 0;

  const m = sim.runMods;
  m.reachMult = 1.0;
  m.bonusMissiles = 0;
  m.missileCdReduction = 0;
  m.scoreMult = 1.0;
  m.ultGainMult = 1.0;
  m.bonusBossTime = 0;

  sim.particleCursor = 0;
  sim.textCursor = 0;
  sim.shockwaveCursor = 0;
  sim.enemyPool.clear();
  sim.ringPool.clear();
  sim.slicePool.clear();
  sim.particlePool.clear();
  sim.missilePool.clear();
  sim.textPool.clear();
  sim.wavePool.clear();
  for (let i = 0; i < sim.wingTrails.length; i++) sim.wingTrails[i].clear();

  // Grid links and scratch buffers can retain references from the previous run.
  sim.enemyGrid.clear();
  sim.queryBuf.fill(null);
  sim.targetBuf.fill(null);
  sim.aliveWpBuf.fill(null);
  sim.proj.x = 0;
  sim.proj.y = 0;
  sim.proj.scale = 1;

  sim.mechX = W * 0.5;
  sim.mechY = H * TUNING.HIGHWAY_BOT_Y_RATIO;
  sim.prevMechX = sim.mechX;
  sim.prevMechY = sim.mechY;
}