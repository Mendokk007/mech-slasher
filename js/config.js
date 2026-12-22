export const SAVE_KEY = "mech_slasher_v4_save";
export const PULL_COST = 100;
export const MAX_LEVEL = 10;

// Wide 5-lane coordinates matching the red trajectories:
// Top (0.18H): [0.365W, 0.4325W, 0.50W, 0.5675W, 0.635W]
// Intercept (0.78H): [0.02W, 0.26W, 0.50W, 0.74W, 0.98W]
export const DEEMO_LANES = Object.freeze([-1.0, -0.5, 0.0, 0.5, 1.0]);

// Frozen HUD vertical ratios, mirroring HIGHWAY_GEOMETRY (combat/projection.js).
export const HUD_LAYOUT = Object.freeze({
  SCORE_STACK_Y_RATIO: 0.004,
  OVERHEAT_Y_RATIO: 0.14,
  BANNER_Y_RATIO: 0.24,
  CALLOUT_Y_RATIO: 0.42
});

export const TUNING = {
  VANISH_Y_RATIO: 0.18,
  HIGHWAY_TOP_Y_RATIO: 0.18,
  HIGHWAY_BOT_Y_RATIO: 0.78,
  HIGHWAY_TOP_HALF_W: 0.135,
  HIGHWAY_BOT_HALF_W: 0.48,
  FOCAL_LENGTH: 1.15,
  SPAWN_HALF_WIDTH_RATIO: 0.72,
  Z_FAR: 18.0,
  Z_ARMED_MAX: 9.8,
  Z_ULT_ARMED_MAX: 11.5,
  Z_JUDGMENT: 3.2,
  Z_CAMERA_PASS: 2.35,
  MECH_SCALE_RATIO: 0.095,
  HURTBOX_RADIUS_RATIO: 0.011,
  DRAG_ZONE_Y_RATIO: 0.26,
  MECH_MIN_Y_RATIO: 0.26,
  MECH_MAX_Y_RATIO: 0.89,
  DRAG_EXPONENT: 1.6,
  BASE_START_TEMPO: 1.12,
  BOSS_KILL_TIME_LIMIT_SEC: 45,
  HIT_STOP_NORMAL_MS: 0,
  HIT_STOP_MULTI_MS: 0,
  SHAKE_CAP_PX: 5.0,
  PARTICLES_PER_KILL: 8,
  COMBO_DECAY_SEC: 2.85,
  COMBO_TEXT_LIFE_MS: 540,
  COMBO_TEXT_RISE_PX: 38,
  ULT_COOLDOWN_SEC: 35,
  ULT_DURATION_SEC: 20.0,
  ULT_CHARGE_PER_KILL: 0.015,
  ULT_REACH_MULT: 1.35,
  ULT_ENEMY_SPEED_MULT: 1.65,
  ULT_SPAWN_RATE_MULT: 1.22,
  ULT_PARTICLE_CAP: 72,
  MISSILE_COOLDOWN_SEC: 7.0,
  MISSILE_COOLDOWN_FLOOR: 5.5,
  ULT_MISSILE_COOLDOWN_SEC: 5.0,
  MISSILE_BASE_COUNT: 8,
  MISSILE_DAMAGE: 260,
  POD_SPAWN_CHANCE_PER_SEC: 0.0,
  WEAK_POINT_DAMAGE: 520,

  MISS_HP_PENALTY: 12,
  MISS_INVULN_SEC: 0.45,

  ENEMY_SPEED_BASE: 6.45,
  ENEMY_SPEED_MIN: 5.8,
  ENEMY_SPEED_MAX: 14.5,
  SPAWN_DELAY_MIN: 0.11,
  SPAWN_DELAY_MAX: 0.40,
  SPAWN_CYCLE_STEP: 0.010,
  PATTERN_REST_SEC: 0.45,
  PATTERN_REST_MIN: 0.16,
  PATTERN_REST_CYCLE_STEP: 0.04,
  CLUSTER_PAIR_GAP: 0.11,

  OVERHEAT_ZONE_Y_RATIO: 0.31,
  OVERHEAT_FUSE_SEC: 4.0,
  OVERHEAT_COOL_RATE: 0.45,
  OVERHEAT_DAMAGE: 15,
  OVERHEAT_COOLDOWN_SEC: 6.0,

  MAX_DPR: 1.0,
  MAX_ENEMIES: 64,
  MAX_RINGS: 84,
  MAX_SLICES: 64,
  MAX_PARTICLES: 120,
  MAX_MISSILES: 48,
  DT_CLAMP_MS: 50
};

export const PHASES = {
  SCOUT:    { id: "SCOUT",    step: "01/04", label: "VANGUARD SYMPHONY", duration: 6,    timed: true,  color: "#38e8ff" },
  SWARM:    { id: "SWARM",    step: "02/04", label: "CRESCENDO SWARM",   duration: 14,   timed: true,  color: "#c084fc" },
  BOSS:     { id: "BOSS",     step: "03/04", label: "FLAGSHIP SHOWDOWN", duration: null, timed: false, color: "#ff3b6b" },
  BREATHER: { id: "BREATHER", step: "04/04", label: "STARLIGHT NOCTURNE",duration: 5,    timed: true,  color: "#ffffff" }
};

export const DRONE_TIERS = {
  aegis:    { label: "AEGIS CARRIER",     scale: 1.92, hitMult: 1.35, pts: 45, color: "#38e8ff" },
  osprey:   { label: "OSPREY INTERCEPT",  scale: 1.56, hitMult: 1.18, pts: 35, color: "#c084fc" },
  valkyrie: { label: "VALKYRIE DART",     scale: 1.32, hitMult: 1.08, pts: 30, color: "#ff3b6b" },
  gold:     { label: "SOLAR ALLOY POD",   scale: 1.66, hitMult: 1.25, pts: 85, color: "#ffffff" }
};

// Boss archetypes rotate sequentially via (cycleCount - 1) % BOSS_ARCHETYPES.length.
// baseHp is tuned so a missile-only kill needs ~4-5 salvos (~24-33s) against the
// 45s BOSS_KILL_TIME_LIMIT_SEC, leaving Enraged Overdrive (<50% HP) real tension.
// fireCd / enragedCd are the normal / <50% HP volley cadences (seconds, pre-tempo).
// moveStyle / wpLayout / shape drive bossController.js movement, weak-point
// placement and worldRenderer.js hull silhouettes respectively.
export const BOSS_ARCHETYPES = [
  { id: 0, name: "AEGIS FORTRESS",       color: "#ff3b6b", baseHp: 8800,  moveStyle: "fortress",  wpLayout: "triangle",  fireCd: 1.70, enragedCd: 1.35, shape: "hex" },
  { id: 1, name: "OSPREY LEVIATHAN",     color: "#c084fc", baseHp: 8400,  moveStyle: "figure8",   wpLayout: "wingtips",  fireCd: 0.36, enragedCd: 0.28, shape: "swept" },
  { id: 2, name: "VALKYRIE ACE",         color: "#38e8ff", baseHp: 8200,  moveStyle: "dash",      wpLayout: "core",      fireCd: 1.30, enragedCd: 1.05, shape: "chevron" },
  { id: 3, name: "GOLIATH SIEGE RING",   color: "#f97316", baseHp: 10200, moveStyle: "anchor",    wpLayout: "ring",      fireCd: 1.48, enragedCd: 1.20, shape: "ring" },
  { id: 4, name: "TWIN-SERAPH VANGUARD", color: "#ffffff", baseHp: 9400,  moveStyle: "pendulum",  wpLayout: "twin",      fireCd: 1.38, enragedCd: 1.10, shape: "seraph" },
  { id: 5, name: "CHRONO ECLIPSE",       color: "#34d399", baseHp: 9200,  moveStyle: "orbit",     wpLayout: "cross",     fireCd: 0.42, enragedCd: 0.30, shape: "diamond" },
  { id: 6, name: "HYPERION DREADNOUGHT", color: "#facc15", baseHp: 10400, moveStyle: "fortress",  wpLayout: "broadside", fireCd: 1.55, enragedCd: 1.15, shape: "citadel" }
];

export const ROGUELITE_UPGRADES = [
  { id: "reach",     title: "TWIN-BLADE RESONANCE", desc: "+22% Cleave Reach",                    color: "#38e8ff" },
  { id: "salvo",     title: "CLUSTER WARHEADS",     desc: "+6 Homing Missiles & -1.5s Cooldown",  color: "#c084fc" },
  { id: "score",     title: "HARMONIC OVERCLOCK",   desc: "+35% Permanent Sortie Score Mult",     color: "#ffffff" },
  { id: "repair",    title: "CHRONO-CORE EXTEND",   desc: "+10s Boss Timer & +30 Hull Repair",   color: "#4ade80" },
  { id: "capacitor", title: "SERAPH CAPACITOR",     desc: "+35% Ult Charge & +50% Ult Gain Rate", color: "#facc15" }
];

export const RARITIES = {
  common:    { name: "COMMON",    weight: 60, dupMat: 15 },
  rare:      { name: "RARE",      weight: 30, dupMat: 35 },
  legendary: { name: "LEGENDARY", weight: 10, dupMat: 80 }
};

export const MECH_POOL = [
  { id: "seraph",   name: "SERAPH-HALO",  rarity: "common",    armor: "#f8fafc", trim: "#38e8ff", blade: "#ffffff", style: "interceptor", baseMult: 1.0, baseHp: 110, baseReach: 64 },
  { id: "kestrel",  name: "KESTREL-07",   rarity: "common",    armor: "#f1f5f9", trim: "#38bdf8", blade: "#e0f2fe", style: "interceptor", baseMult: 1.1, baseHp: 115, baseReach: 68 },
  { id: "paladin",  name: "PALADIN-IV",   rarity: "common",    armor: "#e2e8f0", trim: "#94a3b8", blade: "#ffffff", style: "interceptor", baseMult: 1.0, baseHp: 130, baseReach: 62 },
  { id: "valkyrie", name: "VALKYRIE-S",   rarity: "rare",      armor: "#ffffff", trim: "#ff3b6b", blade: "#ffffff", style: "interceptor", baseMult: 1.35, baseHp: 135, baseReach: 74 },
  { id: "astral",   name: "ASTRAL-WING",  rarity: "rare",      armor: "#f8fafc", trim: "#c084fc", blade: "#f3e8ff", style: "interceptor", baseMult: 1.45, baseHp: 130, baseReach: 76 },
  { id: "sovereign",name: "SOVEREIGN-EX", rarity: "legendary", armor: "#ffffff", trim: "#e2e8f0", blade: "#ffffff", style: "interceptor", baseMult: 1.85, baseHp: 165, baseReach: 86 }
];
