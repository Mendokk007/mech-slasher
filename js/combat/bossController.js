import { TUNING, BOSS_ARCHETYPES } from "../config.js";
import { AudioEngine } from "../audio.js";
import { sim, events } from "./combatState.js";
import { spawnFloatingText, spawnShockwave, triggerBanner } from "./effects.js";
import { onHullDamaged } from "./scoring.js";
import { HIGHWAY_GEOMETRY } from "./projection.js";

const AIM_OFFSETS_ENRAGED = [-0.34, -0.17, 0.17, 0.34];
const AIM_OFFSETS_NORMAL = [-0.22, 0, 0.22];

// Normalized weak-point slots per wpLayout, indexed by weak-point id (0..3).
// Each slot is a stable anchor; a small jitter keeps each relocation visibly
// distinct without scattering targets randomly across the hull.
const WEAK_POINT_LAYOUTS = {
  triangle:  [[0, -0.55], [-0.90, 0.45], [0.90, 0.45], [0, 0.18]],
  wingtips:  [[-1.00, -0.20], [1.00, -0.20], [-0.42, 0.45], [0.42, 0.45]],
  core:      [[0, 0], [-0.75, -0.45], [0.75, -0.45], [0, 0.60]],
  ring:      [[0, -0.82], [0.82, 0], [0, 0.82], [-0.82, 0]],
  twin:      [[-0.85, -0.40], [-0.85, 0.45], [0.85, -0.40], [0.85, 0.45]],
  cross:     [[0, -1.00], [0, 1.00], [-1.00, 0], [1.00, 0]],
  broadside: [[-1.00, 0], [-0.34, 0.35], [0.34, -0.35], [1.00, 0]]
};

export function relocateBossWeakPoint(wp, index = wp.id) {
  const W = sim.canvas.width;
  const H = sim.canvas.height;
  const boss = sim.boss;
  const arch = BOSS_ARCHETYPES[boss.variant] || BOSS_ARCHETYPES[0];
  const layout = WEAK_POINT_LAYOUTS[arch.wpLayout] || WEAK_POINT_LAYOUTS.triangle;
  const slot = layout[index % layout.length];
  // Anchors sit inside the hull silhouette; jitter is small enough that a
  // relocation still reads as a clean shift of the same formation slot.
  wp.offsetX = slot[0] * W * 0.16 + ((Math.random() * 2) - 1) * W * 0.008;
  wp.offsetY = slot[1] * H * 0.045 + ((Math.random() * 2) - 1) * H * 0.008;
  wp.pulse = Math.random() * Math.PI * 2;
  wp.alive = true;
  wp.gen++;
  return wp;
}

export function spawnRandomBoss() {
  const W = sim.canvas.width;
  const H = sim.canvas.height;
  const boss = sim.boss;

  // Randomized non-repeating selection: Cycle 1 and every later loop can pick
  // any archetype except the immediately preceding one.
  const count = BOSS_ARCHETYPES.length;
  let variant = Math.floor(Math.random() * count);
  if (variant === sim.lastBossVariant) {
    variant = (variant + 1 + Math.floor(Math.random() * (count - 1))) % count;
  }
  sim.lastBossVariant = variant;
  const arch = BOSS_ARCHETYPES[variant];
  const scaledHp = Math.round(arch.baseHp * (1 + (sim.cycleCount - 1) * 0.26));
  const killLimit = TUNING.BOSS_KILL_TIME_LIMIT_SEC + sim.runMods.bonusBossTime;

  boss.active = true;
  boss.variant = variant;
  boss.x = W * 0.5;
  boss.y = H * 0.26;
  boss.hp = scaledHp;
  boss.maxHp = scaledHp;
  boss.killTimer = killLimit;
  boss.maxKillTimer = killLimit;
  boss.hitFlash = 0;
  boss.fireTimer = 1.1;
  boss.telegraphTimer = 0;
  boss.spiralAngle = 0;
  boss.moveClock = 0;
  boss.enraged = false;
  boss.wpHitCooldown = 0;

  boss.wpCount = 3;
  for (let i = 0; i < 3; i++) relocateBossWeakPoint(boss.weakPoints[i], i);
  boss.weakPoints[3].alive = false;
}

export function damageBoss(amount, hitX, hitY, color = "#ffffff") {
  const boss = sim.boss;
  if (!boss.active) return;
  boss.hp = Math.max(0, boss.hp - amount);
  boss.hitFlash = 1.0;
  sim.clearedCount++;
  sim.combo++;
  if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
  sim.comboTimer = TUNING.COMBO_DECAY_SEC;
  sim.comboPop = 1.0;
  sim.scorePop = 1.0;

  sim.mechSwing = 1.0;
  sim.swingDir *= -1;

  const gained = Math.round(amount * 0.65 * sim.mechStats.scoreMult * sim.runMods.scoreMult);
  sim.score += gained;
  sim.trauma = Math.min(1, sim.trauma + 0.18);
  AudioEngine.playExplosion(sim.combo, true);

  if (!boss.enraged && boss.hp <= boss.maxHp * 0.5 && boss.hp > 0) {
    boss.enraged = true;
    relocateBossWeakPoint(boss.weakPoints[3], 3);
    boss.wpCount = 4;
    triggerBanner("CORE OVERDRIVE // PHASE 2 ENGAGED!", "#ff3b6b");
    AudioEngine.playBurstChord();
  }

  spawnShockwave(hitX, hitY, 22, "#ffffff", 280);
  spawnFloatingText(hitX, hitY - 18, `WEAKPOINT! -${Math.round(amount)}`, color, 540);

  if (boss.hp <= 0) {
    boss.active = false;
    sim.ringPool.clear();
    const killBonus = Math.round(1600 * sim.cycleCount * sim.mechStats.scoreMult * sim.runMods.scoreMult);
    sim.score += killBonus;
    sim.scorePop = 1.0;
    sim.trauma = 0.45;
    sim.zoomPunch = 0.8;
    AudioEngine.playBurstChord();
    triggerBanner(`FLAGSHIP DESTROYED! +${killBonus.toLocaleString()}`, "#ffffff");
    events.emit("boss:defeated");
  }
}

export function fireBossPattern(dprScale) {
  const boss = sim.boss;
  const v = boss.variant;
  const enraged = boss.enraged;
  const pool = sim.ringPool;
  const W = sim.canvas.width;
  const arch = BOSS_ARCHETYPES[v] || BOSS_ARCHETYPES[0];
  const color = arch.color;
  boss.spiralAngle += 0.42;
  // Cadence is a per-archetype parameter; the enraged value is shorter so
  // Overdrive raises density without ever exceeding MAX_RINGS in flight.
  boss.fireTimer = enraged ? arch.enragedCd : arch.fireCd;
  // Per-volley scalar rolls (zero per-frame allocations): alternate a flat
  // swept spread with a speed-staggered burst, plus gap/aim/arc variation.
  const swept = Math.random() < 0.5;
  const flip = Math.random() < 0.5 ? -1 : 1;
  const jitter = Math.random() * 2 - 1;

  if (v === 0) {
    // AEGIS FORTRESS — wide fan with one randomized sweeping safe lane gap.
    const count = enraged ? 9 : 7;
    const sweep = Math.sin(boss.spiralAngle) * flip + jitter * 0.45;
    const gapIndex = Math.max(0, Math.min(count - 1,
      Math.floor((sweep + 1) * 0.5 * (count - 1))));
    const fanWidth = Math.PI * (0.54 + Math.random() * 0.12);
    for (let i = 0; i < count; i++) {
      if (i === gapIndex) continue;
      const ring = pool.acquire();
      if (!ring) break;
      const ang = Math.PI * 0.5 + ((i / (count - 1)) - 0.5) * fanWidth;
      const spd = ((enraged ? 245 : 215) + (swept ? 0 : ((i + gapIndex) % 3) * 26)) * dprScale;
      ring.x = boss.x;
      ring.y = boss.y + 24 * dprScale;
      ring.vx = Math.cos(ang) * spd;
      ring.vy = Math.sin(ang) * spd;
      ring.radius = 10 * dprScale;
      ring.color = color;
    }
  } else if (v === 1) {
    // OSPREY LEVIATHAN — agile wing-tip dart sprays with varied convergence.
    const perSide = enraged ? 3 : 2;
    const spread = (swept ? 0.32 : 0.58) + Math.random() * 0.18;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      for (let b = 0; b < perSide; b++) {
        const ring = pool.acquire();
        if (!ring) break;
        const ang = Math.PI * 0.5 + Math.sin(boss.spiralAngle * 1.2 + b * 0.35) * spread * side * flip;
        const spd = ((enraged ? 255 : 235) + (swept ? 0 : b * 24)) * dprScale;
        ring.x = boss.x + side * (85 + b * 18) * dprScale;
        ring.y = boss.y + 18 * dprScale;
        ring.vx = Math.cos(ang) * spd;
        ring.vy = Math.sin(ang) * spd;
        ring.radius = 9.5 * dprScale;
        ring.color = color;
      }
    }
  } else if (v === 2) {
    // VALKYRIE ACE — snappy aimed center spread with randomized flare.
    const aim = Math.atan2(sim.mechY - boss.y, sim.mechX - boss.x) + jitter * 0.08;
    const offsets = enraged ? AIM_OFFSETS_ENRAGED : AIM_OFFSETS_NORMAL;
    const flare = swept ? 0.85 : 1.15 + Math.random() * 0.30;
    for (let k = 0; k < offsets.length; k++) {
      const ring = pool.acquire();
      if (!ring) break;
      const spd = (275 + (swept ? 0 : k * 18)) * dprScale;
      const ang = aim + offsets[k] * flare;
      ring.x = boss.x;
      ring.y = boss.y + 20 * dprScale;
      ring.vx = Math.cos(ang) * spd;
      ring.vy = Math.sin(ang) * spd;
      ring.radius = 9.5 * dprScale;
      ring.color = color;
    }
  } else if (v === 3) {
    // GOLIATH SIEGE RING — slow radial petal barrage with staggered rings.
    const petals = enraged ? 12 : 8;
    const phase = boss.spiralAngle + jitter * 0.35;
    for (let i = 0; i < petals; i++) {
      const ring = pool.acquire();
      if (!ring) break;
      const ang = phase + (i / petals) * Math.PI * 2;
      const spd = ((enraged ? 205 : 185) +
        (swept ? (i / petals) * 55 : ((i & 1) ? 32 : 0))) * dprScale;
      ring.x = boss.x;
      ring.y = boss.y;
      ring.vx = Math.cos(ang) * spd;
      ring.vy = Math.sin(ang) * spd;
      ring.radius = 11 * dprScale;
      ring.color = color;
    }
  } else if (v === 4) {
    // TWIN-SERAPH VANGUARD — mirrored dual-arc sweep with varied arc spacing.
    const perSide = enraged ? 3 : 2;
    const arcBase = 0.11 + Math.random() * 0.10;
    const arcStep = swept ? 0.14 : 0.21;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      for (let b = 0; b < perSide; b++) {
        const ring = pool.acquire();
        if (!ring) break;
        const ang = Math.PI * 0.5 - side * (arcBase + b * arcStep) + jitter * 0.04;
        const spd = (245 + (swept ? 0 : b * 22)) * dprScale;
        ring.x = boss.x + side * 145 * dprScale;
        ring.y = boss.y + 16 * dprScale;
        ring.vx = Math.cos(ang) * spd;
        ring.vy = Math.sin(ang) * spd;
        ring.radius = 10 * dprScale;
        ring.color = color;
      }
    }
  } else if (v === 5) {
    // CHRONO ECLIPSE — alternating counter-rotating double-helix streams.
    const perArm = enraged ? 3 : 2;
    const twist = (swept ? 0.14 : 0.24) * flip;
    for (let a = 0; a < 2; a++) {
      const dir = a === 0 ? 1 : -1;
      const helix = boss.spiralAngle * dir;
      for (let b = 0; b < perArm; b++) {
        const ring = pool.acquire();
        if (!ring) break;
        const ang = helix + a * Math.PI + b * twist;
        const spd = ((enraged ? 235 : 210) + (swept ? 0 : b * 20)) * dprScale;
        ring.x = boss.x + Math.cos(helix) * 46 * dprScale;
        ring.y = boss.y + 20 * dprScale + Math.sin(helix) * 18 * dprScale;
        ring.vx = Math.cos(ang) * spd;
        ring.vy = Math.sin(ang) * spd;
        ring.radius = 9 * dprScale;
        ring.color = color;
      }
    }
  } else {
    // HYPERION DREADNOUGHT — sweeping laser-wall volley with a randomized
    // safe lane gap plus a heavier aimed center lance.
    const lanes = enraged ? 11 : 9;
    const sweep = Math.sin(boss.spiralAngle * 0.8) * flip + jitter * 0.55;
    const gapIndex = Math.max(0, Math.min(lanes - 1,
      Math.floor((sweep + 1) * 0.5 * (lanes - 1))));
    const wallShift = jitter * 0.02;
    for (let i = 0; i < lanes; i++) {
      if (i === gapIndex) continue;
      const ring = pool.acquire();
      if (!ring) break;
      ring.x = W * (0.12 + wallShift + (i / (lanes - 1)) * 0.76);
      ring.y = boss.y + 26 * dprScale;
      ring.vx = 0;
      ring.vy = ((enraged ? 270 : 240) + (swept ? 0 : ((i + gapIndex) % 3) * 28)) * dprScale;
      ring.radius = 9 * dprScale;
      ring.color = color;
    }
    const lance = pool.acquire();
    if (lance) {
      const aim = Math.atan2(sim.mechY - boss.y, sim.mechX - boss.x) + jitter * 0.05;
      const spd = (enraged ? 330 : 295) * dprScale;
      lance.x = boss.x;
      lance.y = boss.y + 26 * dprScale;
      lance.vx = Math.cos(aim) * spd;
      lance.vy = Math.sin(aim) * spd;
      lance.radius = 12 * dprScale;
      lance.color = color;
    }
  }

  if (enraged) {
    // Enraged crossfire: two extra angled darts from pooled slots, bounded
    // well under MAX_RINGS and still despawning at the 0.965H bar.
    const aim = Math.atan2(sim.mechY - boss.y, sim.mechX - boss.x);
    const crossAngle = 0.28 + Math.random() * 0.30;
    const crossSpd = (swept ? 255 : 285) * dprScale;
    for (let c = 0; c < 2; c++) {
      const dart = pool.acquire();
      if (!dart) break;
      const ang = aim + (c === 0 ? flip : -flip) * crossAngle;
      dart.x = boss.x;
      dart.y = boss.y + 22 * dprScale;
      dart.vx = Math.cos(ang) * crossSpd;
      dart.vy = Math.sin(ang) * crossSpd;
      dart.radius = 9 * dprScale;
      dart.color = color;
    }
  }
}

export function updateBossEncounter(dt) {
  const boss = sim.boss;
  if (!boss.active) return;
  const W = sim.canvas.width;
  const H = sim.canvas.height;
  const dprScale = W / 1280;
  const arch = BOSS_ARCHETYPES[boss.variant] || BOSS_ARCHETYPES[0];

  boss.killTimer -= dt;
  if (boss.killTimer <= 0) {
    boss.killTimer = 0;
    events.emit("run:over", { reason: "boss_timeout" });
    return;
  }

  boss.moveClock += dt * (boss.enraged ? 1.85 : 1.25);
  const m = boss.moveClock;
  const style = arch.moveStyle;
  if (style === "figure8") {
    // Agile lateral figure-eight with a lighter vertical cross.
    boss.x = W * 0.5 + Math.sin(m * 1.30) * (W * 0.28);
    boss.y = H * 0.27 + Math.sin(m * 2.60) * (H * 0.030);
  } else if (style === "dash") {
    // Snappy horizontal strafe-hold via a tanh-softened square wave.
    boss.x = W * 0.5 + Math.tanh(Math.sin(m * 1.10) * 4) * (W * 0.24);
    boss.y = H * 0.265 + Math.sin(m * 0.70) * (H * 0.012);
  } else if (style === "anchor") {
    // Heavy, low-drift siege platform.
    boss.x = W * 0.5 + Math.sin(m * 0.55) * (W * 0.10);
    boss.y = H * 0.285 + Math.sin(m * 0.90) * (H * 0.015);
  } else if (style === "pendulum") {
    // Twin-arc pendulum sweep; the arc keeps motion in the upper band.
    boss.x = W * 0.5 + Math.sin(m) * (W * 0.30);
    boss.y = H * 0.26 + Math.abs(Math.sin(m)) * (H * 0.030);
  } else if (style === "orbit") {
    // Elliptical hover.
    boss.x = W * 0.5 + Math.cos(m * 1.15) * (W * 0.26);
    boss.y = H * 0.27 + Math.sin(m * 1.15) * (H * 0.030);
  } else {
    // "fortress" — wide, slow sweep (AEGIS FORTRESS / HYPERION DREADNOUGHT).
    boss.x = W * 0.5 + Math.sin(m * 0.80) * (W * 0.30);
    boss.y = H * 0.26 + Math.sin(m * 1.60) * (H * 0.016);
  }

  // Cadence is owned by the archetype's fireCd / enragedCd; the enraged
  // value is already shorter, so no extra rage multiplier is applied here.
  boss.fireTimer -= dt * (sim.tempo * 0.78);
  boss.telegraphTimer = Math.max(0, boss.telegraphTimer - dt);
  boss.hitFlash = Math.max(0, boss.hitFlash - dt * 5);

  if (boss.fireTimer <= 0) {
    boss.telegraphTimer = 0.22;
    fireBossPattern(dprScale);
  }

  // Boss HP is reduced exclusively by LMB homing missile impacts on live weak
  // points (weapons.js). Mech proximity / melee overlap never damages the boss:
  // the pilot's job in a boss phase is to dodge attack patterns and line up salvos.
  for (let i = 0; i < boss.wpCount; i++) {
    const wp = boss.weakPoints[i];
    if (!wp.alive || !boss.active) continue;
    wp.pulse += dt * 7;
  }
}

export function stepBossBullets(dt, W, H) {
  const hurtRadius = H * TUNING.HURTBOX_RADIUS_RATIO;
  const barY = H * HIGHWAY_GEOMETRY.BOTTOM_BAR_Y_RATIO;
  const items = sim.ringPool.items;
  const cap = sim.ringPool.capacity;
  for (let i = 0; i < cap; i++) {
    const r = items[i];
    if (!r.active) continue;
    r.x += r.vx * dt;
    r.y += r.vy * dt;

    if (r.y >= barY || r.y < -30 || r.x < -30 || r.x > W + 30) {
      sim.ringPool.release(r);
      continue;
    }

    const isImmune = sim.invulnTimer > 0 || sim.ultActiveTimer > 0;

    if (!isImmune && Math.hypot(r.x - sim.mechX, r.y - sim.mechY) < r.radius + hurtRadius) {
      sim.ringPool.release(r);
      sim.invulnTimer = 0.85;
      onHullDamaged(sim.mechX, sim.mechY);
    }
  }
}