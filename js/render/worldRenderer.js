import { TUNING, DRONE_TIERS, BOSS_ARCHETYPES } from "../config.js";
import { drawEnemyDrone, getGlowSprite } from "../renderer.js";
import { HIGHWAY_GEOMETRY } from "../combat/projection.js";

const BUCKETS = 16;
const drawBuf = new Array(TUNING.MAX_ENEMIES);
const bucketCounts = new Int32Array(BUCKETS);
const bucketStarts = new Int32Array(BUCKETS + 1);
const ringColorBuf = new Array(TUNING.MAX_RINGS);

// Hoisted once at module load instead of allocating on the first drawDrones frame.
const droneWriteBuf = new Int32Array(BUCKETS);
drawDrones._w = droneWriteBuf;

let bgCacheW = 0;
let bgCacheH = 0;
const bgCacheMap = Object.create(null);

const droneSpriteCache = Object.create(null);

function getDroneSprite(type, color) {
  const key = `${type}_${color}`;
  if (droneSpriteCache[key]) return droneSpriteCache[key];

  const size = 180;
  const half = size * 0.5;
  const r = 34;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gctx = c.getContext("2d");

  const glow = getGlowSprite(color, 32);
  gctx.globalAlpha = 0.52;
  gctx.drawImage(glow, half - r * 1.65, half - r * 1.65, r * 3.3, r * 3.3);
  gctx.globalAlpha = 1;

  gctx.translate(half, half);
  drawEnemyDrone(gctx, type, r, color, 0);
  droneSpriteCache[key] = { canvas: c, baseR: r, size };
  return droneSpriteCache[key];
}

function getBackdropCanvas(W, H, modeKey, centerHex, ult) {
  if (bgCacheW !== W || bgCacheH !== H) {
    bgCacheW = W;
    bgCacheH = H;
    for (const k in bgCacheMap) delete bgCacheMap[k];
  }
  if (bgCacheMap[modeKey]) return bgCacheMap[modeKey];

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const gctx = c.getContext("2d", { alpha: false });
  const vanishX = W * 0.5;
  const vanishY = H * TUNING.VANISH_Y_RATIO;

  const bg = gctx.createRadialGradient(vanishX, vanishY, 10, vanishX, vanishY, W * 0.82);
  bg.addColorStop(0, centerHex);
  bg.addColorStop(0.45, "#0a0e18");
  bg.addColorStop(1, "#040508");
  gctx.fillStyle = bg;
  gctx.fillRect(0, 0, W, H);

  const horizonGlow = getGlowSprite(ult ? "#ffffff" : "#38e8ff", 128);
  gctx.globalAlpha = 0.24;
  gctx.drawImage(horizonGlow, (vanishX - 260) | 0, (vanishY - 120) | 0, 520, 240);
  gctx.globalAlpha = 1;

  gctx.strokeStyle = ult ? "rgba(255,255,255,0.09)" : "rgba(56,232,255,0.09)";
  gctx.lineWidth = 1.4;
  for (let i = 1; i <= 4; i++) {
    const z = i / 4;
    const rx = W * 0.58 * Math.pow(z, 1.45);
    const ry = H * 0.44 * Math.pow(z, 1.45);
    gctx.beginPath();
    gctx.ellipse(vanishX, vanishY, rx, ry, 0, 0, Math.PI * 2);
    gctx.stroke();
  }

  // Wide outer road boundaries
  const railTopY = H * HIGHWAY_GEOMETRY.RAIL_TOP_Y_RATIO;
  const railTopHalfW = W * HIGHWAY_GEOMETRY.RAIL_TOP_HALF_W_RATIO;
  const railEdgeY = H * HIGHWAY_GEOMETRY.RAIL_EDGE_Y_RATIO;
  const slopeDy = railEdgeY - railTopY;
  const slopeDx = (W * 0.5) - railTopHalfW;
  const tBot = (H - railTopY) / slopeDy;
  const botOuterHalfW = railTopHalfW + tBot * slopeDx;

  gctx.strokeStyle = ult ? "rgba(255, 255, 255, 0.55)" : "rgba(56, 189, 248, 0.56)";
  gctx.lineWidth = 2.8;
  gctx.beginPath();
  gctx.moveTo(vanishX - railTopHalfW, railTopY);
  gctx.lineTo(vanishX - botOuterHalfW, H);
  gctx.moveTo(vanishX + railTopHalfW, railTopY);
  gctx.lineTo(vanishX + botOuterHalfW, H);
  gctx.stroke();

  // 4 interior road-divider markings centered strictly between the 5 wide enemy trajectories
  const spawnY = H * HIGHWAY_GEOMETRY.SPAWN_Y_RATIO;
  const endY = H * HIGHWAY_GEOMETRY.ENDPOINT_Y_RATIO;
  const barY = H * HIGHWAY_GEOMETRY.BOTTOM_BAR_Y_RATIO;
  const topHalfW = W * HIGHWAY_GEOMETRY.SPAWN_HALF_W_RATIO;
  const botHalfW = W * HIGHWAY_GEOMETRY.ENDPOINT_HALF_W_RATIO;
  const sBar = (barY - spawnY) / (endY - spawnY);
  const dividers = HIGHWAY_GEOMETRY.ROAD_DIVIDERS;

  gctx.strokeStyle = ult ? "rgba(255, 255, 255, 0.14)" : "rgba(56, 232, 255, 0.12)";
  gctx.lineWidth = 1.4;
  gctx.beginPath();
  for (let i = 0; i < dividers.length; i++) {
    const dxNorm = dividers[i];
    const x0 = vanishX + dxNorm * topHalfW;
    const x1 = vanishX + dxNorm * botHalfW;
    const xBar = x0 + sBar * (x1 - x0);
    gctx.moveTo(x0, spawnY);
    gctx.lineTo(xBar, barY);
  }
  gctx.stroke();

  bgCacheMap[modeKey] = c;
  return c;
}

// Pre-build all cached world visuals outside the RAF loop
export function prewarmWorldVisuals(W, H) {
  if (!W || !H) return;
  getBackdropCanvas(W, H, "default", "#182036", false);
  getBackdropCanvas(W, H, "breather", "#1e2638", false);
  getBackdropCanvas(W, H, "ult", "#1e293b", true);
  for (const type in DRONE_TIERS) {
    const tier = DRONE_TIERS[type];
    if (tier) getDroneSprite(type, tier.color);
  }
  getGlowSprite("#ffffff", 36);
  getGlowSprite("#38e8ff", 48);
}

export function drawBackdrop(ctx, sim, W, H, t, phaseKey, phaseColor) {
  const vanishX = W * 0.5;
  const vanishY = H * TUNING.VANISH_Y_RATIO;
  const ult = sim.ultActiveTimer > 0;

  const modeKey = ult ? "ult" : (phaseKey === "BREATHER" ? "breather" : "default");
  const centerHex = ult ? "#1e293b" : (phaseKey === "BREATHER" ? "#1e2638" : "#182036");
  ctx.drawImage(getBackdropCanvas(W, H, modeKey, centerHex, ult), 0, 0);

  // Bottom road horizon bar at y = 0.965H (crimson pulse on hull breach)
  const barYInt = (H * HIGHWAY_GEOMETRY.BOTTOM_BAR_Y_RATIO) | 0;
  ctx.strokeStyle = sim.flashAlpha > 0.05
    ? "#ff3b6b"
    : (ult ? "rgba(255, 255, 255, 0.34)" : "rgba(255, 255, 255, 0.24)");
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(W * 0.02, barYInt);
  ctx.lineTo(W * 0.98, barYInt);
  ctx.stroke();

  if (!sim.boss.active) {
    const speedScroll = (t * 0.95 * sim.tempo * (ult ? 1.45 : 1.0)) % 1;

    // Scrolling highway lane-divider dashes along the 4 interior road markings
    const spawnY = H * HIGHWAY_GEOMETRY.SPAWN_Y_RATIO;
    const endY = H * HIGHWAY_GEOMETRY.ENDPOINT_Y_RATIO;
    const barY = H * HIGHWAY_GEOMETRY.BOTTOM_BAR_Y_RATIO;
    const topHalfW = W * HIGHWAY_GEOMETRY.SPAWN_HALF_W_RATIO;
    const botHalfW = W * HIGHWAY_GEOMETRY.ENDPOINT_HALF_W_RATIO;
    const sMax = (barY - spawnY) / (endY - spawnY);
    const dividers = HIGHWAY_GEOMETRY.ROAD_DIVIDERS;

    ctx.strokeStyle = ult ? "#ffffff" : "#38e8ff";
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let seg = 0; seg < 6; seg++) {
      const u1 = (seg + speedScroll) / 6;
      const u2 = u1 + 0.065;
      if (u2 > 1.0) continue;
      const s1 = (u1 * u1) * sMax;
      const s2 = (u2 * u2) * sMax;
      const y1 = spawnY + s1 * (endY - spawnY);
      const y2 = spawnY + s2 * (endY - spawnY);

      for (let d = 0; d < dividers.length; d++) {
        const dxNorm = dividers[d];
        const x0 = vanishX + dxNorm * topHalfW;
        const xEnd = vanishX + dxNorm * botHalfW;
        const spanX = xEnd - x0;
        ctx.moveTo(x0 + s1 * spanX, y1);
        ctx.lineTo(x0 + s2 * spanX, y2);
      }
    }
    ctx.stroke();

    // Outer road-shoulder perspective ticks along the wide blue boundaries
    const railTopY = H * HIGHWAY_GEOMETRY.RAIL_TOP_Y_RATIO;
    const railTopHalfW = W * HIGHWAY_GEOMETRY.RAIL_TOP_HALF_W_RATIO;
    const railEdgeY = H * HIGHWAY_GEOMETRY.RAIL_EDGE_Y_RATIO;
    const slopeDy = railEdgeY - railTopY;
    const slopeDx = (W * 0.5) - railTopHalfW;

    ctx.strokeStyle = ult ? "#ffffff" : "#38bdf8";
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const u = (i + speedScroll) / 6;
      const p = u * u * 1.45;
      const y = railTopY + p * slopeDy;
      if (y > H) continue;
      const halfW = railTopHalfW + p * slopeDx;
      const tickLen = 10 + p * 22;
      ctx.moveTo(vanishX - halfW, y);
      ctx.lineTo(vanishX - halfW - tickLen, y);
      ctx.moveTo(vanishX + halfW, y);
      ctx.lineTo(vanishX + halfW + tickLen, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Highway-aligned perspective warp star streaks
  const starSpawnY = H * HIGHWAY_GEOMETRY.SPAWN_Y_RATIO;
  const starEndY = H * HIGHWAY_GEOMETRY.ENDPOINT_Y_RATIO;
  const starTopHalfW = W * HIGHWAY_GEOMETRY.SPAWN_HALF_W_RATIO;
  const starBotHalfW = W * HIGHWAY_GEOMETRY.ENDPOINT_HALF_W_RATIO;
  const starDy = starEndY - starSpawnY;
  const streakLenMult = ult ? 0.085 : 0.036;
  const stars = sim.warpStars;

  ctx.lineWidth = ult ? 2.4 : 1.7;
  ctx.globalAlpha = ult ? 0.82 : 0.64;

  ctx.strokeStyle = phaseColor;
  ctx.beginPath();
  for (let i = 0; i < stars.length; i++) {
    const ws = stars[i];
    if (ws.colorIdx !== 0) continue;
    const topX = vanishX + ws.laneNorm * starTopHalfW;
    const botX = vanishX + ws.laneNorm * starBotHalfW;
    const dx = botX - topX;
    const t1 = ws.dist;
    const t2 = ws.dist + streakLenMult * sim.tempo * (0.35 + ws.dist);
    ctx.moveTo(topX + dx * t1, starSpawnY + starDy * t1);
    ctx.lineTo(topX + dx * t2, starSpawnY + starDy * t2);
  }
  ctx.stroke();

  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  for (let i = 0; i < stars.length; i++) {
    const ws = stars[i];
    if (ws.colorIdx === 0) continue;
    const topX = vanishX + ws.laneNorm * starTopHalfW;
    const botX = vanishX + ws.laneNorm * starBotHalfW;
    const dx = botX - topX;
    const t1 = ws.dist;
    const t2 = ws.dist + streakLenMult * sim.tempo * (0.35 + ws.dist);
    ctx.moveTo(topX + dx * t1, starSpawnY + starDy * t1);
    ctx.lineTo(topX + dx * t2, starSpawnY + starDy * t2);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  if (!sim.boss.active) {
    const dangerY = (H * TUNING.OVERHEAT_ZONE_Y_RATIO) | 0;
    ctx.strokeStyle = "#ff3b6b";
    ctx.globalAlpha = sim.inSpawnZone ? (0.72 + Math.sin(t * 8) * 0.28) : 0.58;
    ctx.lineWidth = sim.inSpawnZone ? 4.5 : 3.0;
    ctx.beginPath();
    ctx.moveTo((W * 0.29) | 0, dangerY);
    ctx.lineTo((W * 0.71) | 0, dangerY);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// Builds a distinct hull silhouette for each archetype shape using only
// batched path primitives — no shadowBlur, no per-frame gradients, no allocation.
function buildBossHullPath(ctx, shape, bw) {
  ctx.beginPath();
  switch (shape) {
    case "hex":
      ctx.moveTo(-bw * 0.40, -24);
      ctx.lineTo(bw * 0.40, -24);
      ctx.lineTo(bw * 0.52, 0);
      ctx.lineTo(bw * 0.40, 24);
      ctx.lineTo(-bw * 0.40, 24);
      ctx.lineTo(-bw * 0.52, 0);
      ctx.closePath();
      break;
    case "swept":
      ctx.moveTo(-bw * 0.54, -26);
      ctx.lineTo(-bw * 0.14, -6);
      ctx.lineTo(bw * 0.14, -6);
      ctx.lineTo(bw * 0.54, -26);
      ctx.lineTo(bw * 0.34, 26);
      ctx.lineTo(0, 44);
      ctx.lineTo(-bw * 0.34, 26);
      ctx.closePath();
      break;
    case "chevron":
      ctx.moveTo(-bw * 0.50, -20);
      ctx.lineTo(0, 10);
      ctx.lineTo(bw * 0.50, -20);
      ctx.lineTo(bw * 0.30, 30);
      ctx.lineTo(0, 6);
      ctx.lineTo(-bw * 0.30, 30);
      ctx.closePath();
      break;
    case "ring":
      ctx.arc(0, 0, bw * 0.34, 0, Math.PI * 2);
      ctx.moveTo(bw * 0.20, 0);
      ctx.arc(0, 0, bw * 0.20, 0, Math.PI * 2, true);
      break;
    case "seraph":
      ctx.moveTo(-bw * 0.56, -18);
      ctx.lineTo(-bw * 0.20, -6);
      ctx.lineTo(0, -22);
      ctx.lineTo(bw * 0.20, -6);
      ctx.lineTo(bw * 0.56, -18);
      ctx.lineTo(bw * 0.30, 22);
      ctx.lineTo(0, 42);
      ctx.lineTo(-bw * 0.30, 22);
      ctx.closePath();
      break;
    case "diamond":
      ctx.moveTo(0, -30);
      ctx.lineTo(bw * 0.44, 0);
      ctx.lineTo(0, 42);
      ctx.lineTo(-bw * 0.44, 0);
      ctx.closePath();
      break;
    case "citadel":
      ctx.moveTo(-bw * 0.52, -20);
      ctx.lineTo(-bw * 0.36, -20);
      ctx.lineTo(-bw * 0.36, -30);
      ctx.lineTo(-bw * 0.12, -30);
      ctx.lineTo(-bw * 0.12, -20);
      ctx.lineTo(bw * 0.12, -20);
      ctx.lineTo(bw * 0.12, -30);
      ctx.lineTo(bw * 0.36, -30);
      ctx.lineTo(bw * 0.36, -20);
      ctx.lineTo(bw * 0.52, -20);
      ctx.lineTo(bw * 0.52, 28);
      ctx.lineTo(-bw * 0.52, 28);
      ctx.closePath();
      break;
    default:
      ctx.moveTo(-bw * 0.52, -20);
      ctx.lineTo(bw * 0.52, -20);
      ctx.lineTo(bw * 0.38, 30);
      ctx.lineTo(0, 48);
      ctx.lineTo(-bw * 0.38, 30);
      ctx.closePath();
      break;
  }
}

export function drawBoss(ctx, sim, W) {
  const boss = sim.boss;
  if (!boss.active) return;
  const bw = W * 0.42;
  const arch = BOSS_ARCHETYPES[boss.variant] || BOSS_ARCHETYPES[0];
  const activeColor = boss.enraged ? "#ff3b6b" : arch.color;

  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.fillStyle = boss.hitFlash > 0.2 ? "#331b28" : "#161b28";
  ctx.strokeStyle = boss.telegraphTimer > 0 ? "#ffffff" : activeColor;
  ctx.lineWidth = boss.telegraphTimer > 0 ? 4.0 : 2.6;

  buildBossHullPath(ctx, arch.shape, bw);
  ctx.fill();
  ctx.stroke();

  const hpBarW = bw * 0.68;
  const hpPct = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(-hpBarW * 0.5, -54, hpBarW, 10);
  ctx.fillStyle = activeColor;
  ctx.fillRect(-hpBarW * 0.5, -54, hpBarW * hpPct, 10);
  // Only rebuild the HP string when its quantized inputs change; toLocaleString
  // and template concatenation must not run on every VSync frame.
  const hpInt = Math.ceil(boss.hp);
  if (boss._cachedHpInt !== hpInt || boss._cachedEnraged !== boss.enraged || boss._cachedVariant !== boss.variant) {
    boss._cachedHpInt = hpInt;
    boss._cachedEnraged = boss.enraged;
    boss._cachedVariant = boss.variant;
    const stageTag = boss.enraged ? "OVERDRIVE" : "PHASE 1";
    boss._cachedHpText = `${arch.name} [${stageTag}] // ${hpInt.toLocaleString()} HP`;
  }
  ctx.font = "700 13px 'Share Tech Mono', monospace";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(boss._cachedHpText, 0, -62);

  const wpGlow = getGlowSprite("#ffffff", 36);
  for (let i = 0; i < boss.wpCount; i++) {
    const wp = boss.weakPoints[i];
    if (!wp.alive) continue;
    const pulseScale = 1 + Math.sin(wp.pulse) * 0.22;

    ctx.drawImage(wpGlow, wp.offsetX - 36 * pulseScale, wp.offsetY - 36 * pulseScale, 72 * pulseScale, 72 * pulseScale);

    ctx.strokeStyle = "#38e8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wp.offsetX, wp.offsetY, 17 * pulseScale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(wp.offsetX, wp.offsetY, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDrones(ctx, sim) {
  const items = sim.enemyPool.items;
  const cap = sim.enemyPool.capacity;

  bucketCounts.fill(0);
  let activeN = 0;
  for (let i = 0; i < cap; i++) {
    const e = items[i];
    if (!e.active) continue;
    const zNorm = (e.worldZ - TUNING.Z_CAMERA_PASS) / (TUNING.Z_FAR - TUNING.Z_CAMERA_PASS);
    let b = Math.floor(zNorm * (BUCKETS - 1));
    if (b < 0) b = 0;
    if (b >= BUCKETS) b = BUCKETS - 1;
    bucketCounts[b]++;
    activeN++;
  }
  if (activeN === 0) return;

  bucketStarts[0] = 0;
  for (let b = 0; b < BUCKETS; b++) {
    bucketStarts[b + 1] = bucketStarts[b] + bucketCounts[b];
  }
  const w = drawDrones._w;
  for (let b = 0; b < BUCKETS; b++) w[b] = bucketStarts[b];

  for (let i = 0; i < cap; i++) {
    const e = items[i];
    if (!e.active) continue;
    const zNorm = (e.worldZ - TUNING.Z_CAMERA_PASS) / (TUNING.Z_FAR - TUNING.Z_CAMERA_PASS);
    let b = Math.floor(zNorm * (BUCKETS - 1));
    if (b < 0) b = 0;
    if (b >= BUCKETS) b = BUCKETS - 1;
    drawBuf[w[b]++] = e;
  }

  for (let b = BUCKETS - 1; b >= 0; b--) {
    const start = bucketStarts[b];
    const end = bucketStarts[b + 1];
    for (let idx = start; idx < end; idx++) {
      const e = drawBuf[idx];
      const tier = DRONE_TIERS[e.type] || DRONE_TIERS.aegis;
      const r = Math.max(14, 30 * e.projScale * tier.scale);
      const cached = getDroneSprite(e.type, tier.color);
      const drawSize = (cached.size * (r / cached.baseR)) | 0;
      const half = drawSize >> 1;
      ctx.drawImage(cached.canvas, (e.projX | 0) - half, (e.projY | 0) - half, drawSize, drawSize);
    }
  }
}

export function drawMissiles(ctx, sim) {
  const items = sim.missilePool.items;
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < sim.missilePool.capacity; i++) {
    const m = items[i];
    if (!m.active || m.trail.size <= 1) continue;
    const trail = m.trail;
    for (let k = 0; k < trail.size; k++) {
      if (k === 0) ctx.moveTo(trail.xAt(k), trail.yAt(k));
      else ctx.lineTo(trail.xAt(k), trail.yAt(k));
    }
  }
  ctx.stroke();

  for (let i = 0; i < sim.missilePool.capacity; i++) {
    const m = items[i];
    if (!m.active) continue;
    ctx.save();
    ctx.translate(m.x | 0, m.y | 0);
    ctx.rotate(Math.atan2(m.vy, m.vx));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-7, -2.5, 14, 5);
    ctx.fillStyle = "#38e8ff";
    ctx.fillRect(-10, -1.5, 4, 3);
    ctx.restore();
  }
}

export function drawSlices(ctx, sim) {
  const items = sim.slicePool.items;
  ctx.fillStyle = "#141824";
  ctx.lineWidth = 2;
  for (let i = 0; i < sim.slicePool.capacity; i++) {
    const s = items[i];
    if (!s.active) continue;
    const c = Math.cos(s.rot);
    const sn = Math.sin(s.rot);
    const r = s.r;
    const topY = -r * 0.85;

    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - r * c, s.y - r * sn);
    ctx.lineTo(s.x + r * c, s.y + r * sn);
    ctx.lineTo(s.x - topY * sn, s.y + topY * c);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawBossBullets(ctx, sim) {
  const items = sim.ringPool.items;
  const cap = sim.ringPool.capacity;
  let activeCount = 0;
  let colorCount = 0;

  for (let i = 0; i < cap; i++) {
    const r = items[i];
    if (!r.active) continue;
    activeCount++;
    const c = r.color || "#ff3b6b";
    let found = false;
    for (let j = 0; j < colorCount; j++) {
      if (ringColorBuf[j] === c) { found = true; break; }
    }
    if (!found) ringColorBuf[colorCount++] = c;
  }
  if (activeCount === 0) return;

  ctx.lineWidth = 3;
  for (let cIdx = 0; cIdx < colorCount; cIdx++) {
    const c = ringColorBuf[cIdx];
    ctx.strokeStyle = c;
    ctx.beginPath();
    for (let i = 0; i < cap; i++) {
      const r = items[i];
      if (!r.active || (r.color || "#ff3b6b") !== c) continue;
      ctx.moveTo(r.x + r.radius, r.y);
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let i = 0; i < cap; i++) {
    const r = items[i];
    if (!r.active) continue;
    const coreR = r.radius * 0.36;
    ctx.moveTo(r.x + coreR, r.y);
    ctx.arc(r.x, r.y, coreR, 0, Math.PI * 2);
  }
  ctx.fill();
}

export function drawWingTrails(ctx, sim) {
  if (sim.ultActiveTimer <= 0) return;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = 0.78;
  for (let i = 0; i < 2; i++) {
    const tr = sim.wingTrails[i];
    if (tr.size < 2) continue;
    ctx.beginPath();
    for (let k = 0; k < tr.size; k++) {
      const driftY = tr.yAt(k) + (tr.size - k) * 6.5;
      if (k === 0) ctx.moveTo(tr.xAt(k), driftY);
      else ctx.lineTo(tr.xAt(k), driftY);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}