import { TUNING } from "../config.js";
import { sim, events, killPayload, hullPayload } from "./combatState.js";
import { spawnShockwave, spawnFloatingText } from "./effects.js";

/* Kill resolution + hull damage: score, combo, ult charge, slice halves, Deemo light-pillar particles */
export function onTargetDestroyed(
  x,
  y,
  basePts,
  isHeavy,
  swipeAngle,
  radius,
  color,
  laneIndex = 2,
  isCharming = false
) {
  sim.clearedCount++;
  sim.combo++;
  if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
  sim.comboTimer = TUNING.COMBO_DECAY_SEC;
  sim.comboPop = 1.0;
  sim.scorePop = 1.0;

  if (sim.ultActiveTimer <= 0) {
    sim.ultCharge = Math.min(1, sim.ultCharge + TUNING.ULT_CHARGE_PER_KILL * sim.runMods.ultGainMult);
  }

  sim.mechSwing = 1.0;
  sim.swingDir *= -1;

  const streakBonus = 1 + Math.floor(sim.combo / 5) * 0.25;
  const charmingBonus = isCharming ? 1.35 : 1.0;
  const gained = Math.round(basePts * streakBonus * charmingBonus * sim.mechStats.scoreMult * sim.runMods.scoreMult);
  sim.score += gained;

  const comboShakeBoost = Math.min(0.14, sim.combo * 0.004);
  sim.trauma = Math.min(1, sim.trauma + (isHeavy ? 0.20 : 0.10) + comboShakeBoost);
  sim.zoomPunch = Math.min(1, sim.zoomPunch + (isHeavy ? 0.45 : 0.20));

  const perp = swipeAngle + Math.PI * 0.5;
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1;
    const half = sim.slicePool.acquire();
    if (!half) break;
    half.x = x + Math.cos(perp) * side * 10;
    half.y = y + Math.sin(perp) * side * 10;
    half.vx = Math.cos(perp) * side * (170 + Math.random() * 90);
    half.vy = Math.sin(perp) * side * 120 - 110;
    half.rot = swipeAngle;
    half.vrot = side * 7.5;
    half.r = radius;
    half.color = color;
    half.life = 0.44;
    half.maxLife = 0.44;
  }

  // Radial cleave sparks
  const count = isHeavy ? 22 : TUNING.PARTICLES_PER_KILL;
  const bladeColor = sim.mechStats.def.blade;
  for (let i = 0; i < count; i++) {
    const p = sim.particlePool.acquire();
    if (!p) break;
    const spread = (Math.random() - 0.5) * 1.5;
    const ang = swipeAngle + spread;
    const spd = 230 + Math.random() * 440;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd - 80;
    p.life = 0.38 + Math.random() * 0.28;
    p.maxLife = p.life;
    p.size = isHeavy ? 5.8 : 4.2;
    p.color = i % 3 === 0 ? "#ffffff" : (i % 2 === 0 ? color : bladeColor);
  }

  // Vertical Deemo key-press light beam rising from the note hit
  const beamSparks = isCharming ? 7 : 4;
  for (let b = 0; b < beamSparks; b++) {
    const p = sim.particlePool.acquire();
    if (!p) break;
    p.x = x + (Math.random() - 0.5) * radius * 0.5;
    p.y = y - b * 8;
    p.vx = (Math.random() - 0.5) * 18;
    p.vy = -(480 + b * 75);
    p.life = 0.34;
    p.maxLife = 0.34;
    p.size = isCharming ? 5.5 : 4.0;
    p.color = isCharming ? "#facc15" : "#ffffff";
  }

  spawnShockwave(x, y, radius * (isCharming ? 1.15 : 0.85), isCharming ? "#facc15" : color, 340);

  killPayload.x = x;
  killPayload.y = y;
  killPayload.gained = gained;
  killPayload.color = isCharming ? "#facc15" : color;
  killPayload.combo = sim.combo;
  killPayload.isHeavy = isHeavy;
  killPayload.laneIndex = laneIndex;
  killPayload.isCharming = isCharming;
  events.emit("target:killed", killPayload);
}

export function onHullDamaged(x, y) {
  if (sim.ultActiveTimer > 0) return;
  const dmg = TUNING.MISS_HP_PENALTY;
  sim.hp = Math.max(0, sim.hp - dmg);
  sim.missedCount++;
  sim.combo = 0;
  sim.comboTimer = 0;
  if (sim.boss.active) {
    sim.boss.killTimer = Math.max(0.5, sim.boss.killTimer - 3.5);
  }
  sim.trauma = Math.min(1, sim.trauma + 0.30);
  sim.flashAlpha = 0.32;
  hullPayload.x = x;
  hullPayload.y = y;
  events.emit("hull:hit", hullPayload);
  spawnFloatingText(x, y - 22, `-${dmg} HP (${Math.ceil(sim.hp)}/${sim.maxHp})`, "#ff3b6b");
  if (sim.onHudUpdate) sim.onHudUpdate();
  if (sim.hp <= 0) {
    events.emit("run:over", { reason: "hull" });
  }
}