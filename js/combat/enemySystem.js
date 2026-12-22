import { TUNING, DRONE_TIERS, DEEMO_LANES } from "../config.js";
import { sim, events, hullPayload } from "./combatState.js";
import { projectForward, HIGHWAY_GEOMETRY } from "./projection.js";
import { onTargetDestroyed } from "./scoring.js";
import { spawnFloatingText, spawnShockwave } from "./effects.js";

function resolveLaneIndex(e) {
  if (typeof e.laneIndex === "number") return e.laneIndex;
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < DEEMO_LANES.length; i++) {
    const d = Math.abs(e.worldX - DEEMO_LANES[i]);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function distSqPointToSegment(px, py, ax, ay, bx, by, invRxSq, invRySq) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  let t = 0;
  if (lenSq > 0.0001) {
    t = ((px - ax) * vx + (py - ay) * vy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return dx * dx * invRxSq + dy * dy * invRySq;
}

export function stepEnemies(dt, W, H, baseReach, dprScale, swipeAngle, armedDepth) {
  const grid = sim.enemyGrid;
  const pool = sim.enemyPool;
  const items = pool.items;
  const cap = pool.capacity;
  const p = sim.proj;

  // Forgiving swept-ellipse melee cleave calibrated for the wide open road
  const mechSize = H * TUNING.MECH_SCALE_RATIO;
  const cleaveRx = Math.max(mechSize * 1.62, baseReach * 1.72);
  const cleaveRy = Math.max(mechSize * 1.12, baseReach * 1.18);
  const minCleaveY = H * 0.28;

  const ax = sim.prevMechX;
  const ay = sim.prevMechY;
  const bx = sim.mechX;
  const by = sim.mechY;

  const ultActive = sim.ultActiveTimer > 0;
  const ultSpeedMult = ultActive ? TUNING.ULT_ENEMY_SPEED_MULT : 1.0;
  const barY = H * HIGHWAY_GEOMETRY.BOTTOM_BAR_Y_RATIO;

  grid.clear();
  for (let i = 0; i < cap; i++) {
    const e = items[i];
    if (!e.active) continue;

    e.prevProjX = e.projX;
    e.prevProjY = e.projY;

    // Straight-line trajectory along fixed invisible lane coordinate `e.worldX`
    e.worldZ -= e.speedZ * ultSpeedMult * dt;
    projectForward(p, W, H, e.worldX, e.worldY, e.worldZ);
    e.projX = p.x;
    e.projY = p.y;
    e.projScale = p.scale;

    if (e.projY >= barY || e.worldZ < TUNING.Z_CAMERA_PASS) {
      const dy = e.projY - e.prevProjY;
      let crossX = e.projX;
      if (dy > 0.0001) {
        let t = (barY - e.prevProjY) / dy;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        crossX = e.prevProjX + t * (e.projX - e.prevProjX);
      }
      const missX = Math.max(40, Math.min(W - 40, crossX));
      const missY = Math.round(barY);
      pool.release(e);

      if (!ultActive && sim.invulnTimer <= 0) {
        const dmg = TUNING.MISS_HP_PENALTY;
        sim.hp = Math.max(0, sim.hp - dmg);
        if (sim.onHudUpdate) sim.onHudUpdate();
        sim.missedCount++;
        sim.combo = 0;
        sim.comboTimer = 0;

        sim.invulnTimer = TUNING.MISS_INVULN_SEC;
        sim.trauma = Math.min(1, sim.trauma + 0.42);
        sim.flashAlpha = 0.32;
        if (sim.boss.active) {
          sim.boss.killTimer = Math.max(0.5, sim.boss.killTimer - 3.5);
        }

        hullPayload.x = missX;
        hullPayload.y = missY;
        events.emit("hull:hit", hullPayload);

        spawnShockwave(missX, missY, 16, "#ff3b6b");
        spawnFloatingText(missX, missY - 22, `BREACH -${dmg} HP (${Math.ceil(sim.hp)}/${sim.maxHp})`, "#ff3b6b");
        if (sim.hp <= 0) {
          events.emit("run:over", { reason: "breach" });
        }
      }
      continue;
    }

    grid.insert((p.x / W) * 2 - 1, (p.y / H) * 2 - 1, e);
  }

  const midX = (ax + bx) * 0.5;
  const midY = (ay + by) * 0.5;
  const spanX = Math.abs(bx - ax) * 0.5 + cleaveRx * 1.85;
  const spanY = Math.abs(by - ay) * 0.5 + cleaveRy * 1.85;
  const n = grid.queryBoxInto(
    (midX / W) * 2 - 1,
    (midY / H) * 2 - 1,
    (spanX / W) * 2,
    (spanY / H) * 2,
    sim.queryBuf
  );

  let kills = 0;
  for (let k = 0; k < n; k++) {
    const e = sim.queryBuf[k];
    if (!e.active || e.worldZ > armedDepth || e.projY < minCleaveY) continue;

    const tier = DRONE_TIERS[e.type] || DRONE_TIERS.aegis;
    const enemyRadius = Math.max(20, 30 * e.projScale * tier.scale);
    const rx = cleaveRx + enemyRadius * 0.95;
    const ry = cleaveRy + enemyRadius * 0.95;

    if (distSqPointToSegment(e.projX, e.projY, ax, ay, bx, by, 1 / (rx * rx), 1 / (ry * ry)) <= 1.0) {
      const laneIdx = resolveLaneIndex(e);
      const isCharming = Math.abs(e.worldZ - TUNING.Z_JUDGMENT) <= 0.85;
      const pts = isCharming ? Math.round(tier.pts * 1.25) : tier.pts;

      pool.release(e);
      kills++;

      sim.mechSwing = 1.0;
      sim.swingDir *= -1;
      sim.zoomPunch = Math.min(1, sim.zoomPunch + (isCharming ? 0.35 : 0.16));

      if (isCharming) {
        spawnShockwave(e.projX, e.projY, 16, "#ffffff");
        spawnFloatingText(e.projX, e.projY - 24, "PERFECT!", "#ffffff");
      }

      onTargetDestroyed(
        e.projX,
        e.projY,
        pts,
        e.type === "gold" || e.type === "aegis",
        swipeAngle,
        enemyRadius,
        tier.color,
        laneIdx,
        isCharming
      );
    }
  }

  sim.prevMechX = bx;
  sim.prevMechY = by;

  if (kills >= 2) {
    spawnShockwave(bx, by, 20, "#38e8ff");
    spawnFloatingText(bx, by - 46, `${kills}X CLEAVE!`, "#38e8ff");
  }

  return kills;
}