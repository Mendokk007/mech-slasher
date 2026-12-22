import { TUNING } from "../config.js";
import { sim } from "./combatState.js";

let lastUltShockwaveTime = 0;

export function spawnFloatingText(x, y, text, color, lifeMs = TUNING.COMBO_TEXT_LIFE_MS) {
  const ft = sim.textPool.acquire();
  if (!ft) return;
  ft.x = x;
  ft.y = y;
  ft.text = text;
  ft.color = color;
  ft.life = lifeMs;
  ft.maxLife = lifeMs;
}

export function spawnShockwave(x, y, r, color, lifeMs = 320) {
  if (sim.ultActiveTimer > 0) {
    const now = sim.simTime;
    if (now - lastUltShockwaveTime < 0.12) return;
    lastUltShockwaveTime = now;
  }
  const sw = sim.wavePool.acquire();
  if (!sw) return;
  sw.x = x;
  sw.y = y;
  sw.r = r;
  sw.color = color;
  sw.life = lifeMs;
  sw.maxLife = lifeMs;
}

export function triggerBanner(text, color) {
  sim.bannerText = text;
  sim.bannerColor = color;
  sim.bannerLife = 1.6;
}

export function triggerAbilityCallout(text, color, isUlt) {
  const slot = isUlt ? sim.calloutUlt : sim.calloutMissile;
  slot.text = text;
  slot.color = color;
  slot.life = slot.maxLife;
}

export function stepEffects(dt) {
  let items = sim.slicePool.items;
  let cap = sim.slicePool.capacity;
  for (let i = 0; i < cap; i++) {
    const s = items[i];
    if (!s.active) continue;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 320 * dt;
    s.rot += s.vrot * dt;
    s.life -= dt;
    if (s.life <= 0) sim.slicePool.release(s);
  }

  // Particle update — cap active count during ult to avoid pool thrash
  items = sim.particlePool.items;
  cap = sim.particlePool.capacity;
  const ultActive = sim.ultActiveTimer > 0;
  const particleCap = ultActive ? TUNING.ULT_PARTICLE_CAP : cap;
  let activeCount = 0;
  for (let i = 0; i < cap; i++) {
    const p = items[i];
    if (!p.active) continue;
    if (ultActive && activeCount >= particleCap) {
      sim.particlePool.release(p);
      continue;
    }
    activeCount++;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 380 * dt;
    p.life -= dt;
    if (p.life <= 0) sim.particlePool.release(p);
  }

  items = sim.textPool.items;
  cap = sim.textPool.capacity;
  for (let i = 0; i < cap; i++) {
    const ft = items[i];
    if (!ft.active) continue;
    ft.life -= dt * 1000;
    if (ft.life <= 0) sim.textPool.release(ft);
  }

  items = sim.wavePool.items;
  cap = sim.wavePool.capacity;
  for (let i = 0; i < cap; i++) {
    const sw = items[i];
    if (!sw.active) continue;
    sw.life -= dt * 1000;
    sw.r += 540 * dt;
    if (sw.life <= 0) sim.wavePool.release(sw);
  }

  const boostMult = sim.ultActiveTimer > 0 ? 1.95 : 1.0;
  const stars = sim.warpStars;
  for (let i = 0; i < stars.length; i++) {
    const ws = stars[i];
    ws.dist += ws.speed * (0.48 + ws.dist * 1.45) * sim.tempo * boostMult * dt;
    if (ws.dist > 1.65) {
      ws.dist = 0.01 + Math.random() * 0.06;
      ws.laneNorm = (Math.random() * 2 - 1) * 3.4;
    }
  }

  sim.trauma = Math.max(0, sim.trauma - dt * 3.4);
  sim.zoomPunch = Math.max(0, sim.zoomPunch - dt * 4.5);
  sim.flashAlpha = Math.max(0, sim.flashAlpha - dt * 3.2);
  sim.bannerLife = Math.max(0, sim.bannerLife - dt);
  sim.calloutUlt.life = Math.max(0, sim.calloutUlt.life - dt);
  sim.calloutMissile.life = Math.max(0, sim.calloutMissile.life - dt);
}