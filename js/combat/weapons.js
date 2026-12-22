import { TUNING, DRONE_TIERS } from "../config.js";
import { AudioEngine } from "../audio.js";
import { sim, events, getMissileCooldownMax } from "./combatState.js";
import { spawnFloatingText, spawnShockwave } from "./effects.js";
import { onTargetDestroyed } from "./scoring.js";
import { damageBoss, relocateBossWeakPoint } from "./bossController.js";

/* Player abilities: Seraph Wings ultimate + Valkyrie homing salvo (launch + guidance) */

export { getMissileCooldownMax };

export function activateUltimate() {
  if (sim.ultCharge < 1 || sim.ultActiveTimer > 0) return;
  sim.ultCharge = 0;
  sim.ultWasReady = false;
  sim.ultActiveTimer = TUNING.ULT_DURATION_SEC;
  // Overdrive starts immediately: pull any in-flight cooldown down to the 5.0s
  // Ultimate cadence so the first RMB-window salvo is never gated by the base timer.
  if (sim.missileCooldown > TUNING.ULT_MISSILE_COOLDOWN_SEC) sim.missileCooldown = TUNING.ULT_MISSILE_COOLDOWN_SEC;
  sim.trauma = 0.45;
  sim.zoomPunch = 0.85;
  sim.hitStopMs = 35;
  events.emit("ult:activated");
}

export function fireHomingMissiles() {
  if (sim.missileCooldown > 0) return;
  sim.missileCooldown = getMissileCooldownMax();
  sim.missileWasReady = false;
  AudioEngine.playMissileSalvo();
  sim.trauma = Math.min(1, sim.trauma + 0.16);

  // Muzzle flare shockwave + sparks on salvo launch
  spawnShockwave(sim.mechX, sim.mechY - 14, 18, "#c084fc", 240);
  for (let s = 0; s < 10; s++) {
    const p = sim.particlePool.acquire();
    if (!p) break;
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
    const spd = 220 + Math.random() * 260;
    p.x = sim.mechX + (s % 2 === 0 ? -14 : 14);
    p.y = sim.mechY - 14;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.life = 0.18 + Math.random() * 0.12;
    p.maxLife = p.life;
    p.size = 4.0;
    p.color = s % 2 === 0 ? "#ffffff" : "#c084fc";
  }

  const targets = sim.targetBuf;
  let targetN = 0;
  const eItems = sim.enemyPool.items;
  for (let i = 0; i < sim.enemyPool.capacity; i++) {
    if (eItems[i].active) targets[targetN++] = eItems[i];
  }

  const boss = sim.boss;
  const alive = sim.aliveWpBuf;
  let aliveN = 0;
  if (boss.active) {
    for (let i = 0; i < boss.wpCount; i++) {
      if (boss.weakPoints[i].alive) alive[aliveN++] = boss.weakPoints[i];
    }
  }

  const count = TUNING.MISSILE_BASE_COUNT + sim.runMods.bonusMissiles + Math.floor((sim.mechStats?.st?.reachLevel || 1) / 2) * 2;
  const dprScale = sim.canvas.width / 1280;

  for (let i = 0; i < count; i++) {
    const m = sim.missilePool.acquire();
    if (!m) break;

    const spreadAngle = -Math.PI * 0.5 + ((i / (count - 1)) - 0.5) * 2.35;
    const launchSpd = (380 + (i % 3) * 65) * dprScale;
    m.x = sim.mechX + (i % 2 === 0 ? -14 : 14) * dprScale;
    m.y = sim.mechY - 12 * dprScale;
    m.vx = Math.cos(spreadAngle) * launchSpd;
    m.vy = Math.sin(spreadAngle) * launchSpd;
    m.life = 2.8;
    m.trail.clear();

    if (boss.active && aliveN > 0) {
      const wp = alive[i % aliveN];
      m.targetType = "weakpoint";
      m.targetRef = wp;
      m.targetGen = wp.gen;
    } else if (targetN > 0) {
      m.targetType = "enemy";
      m.targetRef = targets[i % targetN];
      m.targetGen = 0;
    } else {
      m.targetType = "none";
      m.targetRef = null;
      m.targetGen = 0;
    }
  }

  spawnFloatingText(sim.mechX, sim.mechY - 34, "VALKYRIE SALVO!", "#ffffff", 520);
}

export function updateMissiles(dt, W, H, dprScale) {
  const boss = sim.boss;
  const items = sim.missilePool.items;
  const cap = sim.missilePool.capacity;

  for (let mi = 0; mi < cap; mi++) {
    const m = items[mi];
    if (!m.active) continue;
    m.life -= dt;
    if (m.life <= 0) {
      sim.missilePool.release(m);
      continue;
    }

    let tx = null;
    let ty = null;

    if (m.targetType === "enemy" && m.targetRef && m.targetRef.active) {
      tx = m.targetRef.projX;
      ty = m.targetRef.projY;
    } else if (
      m.targetType === "weakpoint" &&
      m.targetRef &&
      m.targetRef.alive &&
      m.targetRef.gen === m.targetGen &&
      boss.active
    ) {
      tx = boss.x + m.targetRef.offsetX;
      ty = boss.y + m.targetRef.offsetY;
    } else {
      const mNormX = (m.x / W) * 2 - 1;
      const mNormY = (m.y / H) * 2 - 1;
      const n = sim.enemyGrid.queryBoxInto(mNormX, mNormY, 0.85, 0.85, sim.queryBuf);
      let bestDist = Infinity;
      for (let k = 0; k < n; k++) {
        const cand = sim.queryBuf[k];
        if (!cand.active) continue;
        const d = Math.hypot(cand.projX - m.x, cand.projY - m.y);
        if (d < bestDist) {
          bestDist = d;
          m.targetType = "enemy";
          m.targetRef = cand;
          tx = cand.projX;
          ty = cand.projY;
        }
      }
      if (tx === null && boss.active && boss.wpCount > 0) {
        const wp = boss.weakPoints[0];
        m.targetType = "weakpoint";
        m.targetRef = wp;
        m.targetGen = wp.gen;
        tx = boss.x + wp.offsetX;
        ty = boss.y + wp.offsetY;
      }
    }

    if (tx !== null && ty !== null) {
      const desiredAngle = Math.atan2(ty - m.y, tx - m.x);
      const curAngle = Math.atan2(m.vy, m.vx);
      let diff = desiredAngle - curAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const turnRate = 10.5 * dt;
      const nextAngle = curAngle + Math.max(-turnRate, Math.min(turnRate, diff));
      const spd = Math.min(960 * dprScale, Math.hypot(m.vx, m.vy) + 490 * dprScale * dt);
      m.vx = Math.cos(nextAngle) * spd;
      m.vy = Math.sin(nextAngle) * spd;

      if (Math.hypot(tx - m.x, ty - m.y) < 34 * dprScale) {
        sim.missilePool.release(m);
        spawnShockwave(tx, ty, 16, "#ffffff", 240);

        if (m.targetType === "enemy" && m.targetRef.active) {
          const target = m.targetRef;
          sim.enemyPool.release(target);
          const tier = DRONE_TIERS[target.type] || DRONE_TIERS.aegis;
          onTargetDestroyed(tx, ty, tier.pts, true, nextAngle, 25 * dprScale, tier.color);
        } else if (m.targetType === "weakpoint" && boss.active) {
          const wp = m.targetRef;
          damageBoss(TUNING.MISSILE_DAMAGE, tx, ty, "#ffffff");
          if (boss.active && wp) relocateBossWeakPoint(wp);
        }
        continue;
      }
    }

    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.trail.push(m.x, m.y);
  }
}