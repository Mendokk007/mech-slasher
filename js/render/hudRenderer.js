import { TUNING, HUD_LAYOUT } from "../config.js";
import { getMissileCooldownMax } from "../combat/combatState.js";

const STREAK_TIERS = [
  { min: 45, label: "GODLIKE!",     color: "#ffffff" },
  { min: 28, label: "UNSTOPPABLE!", color: "#ff3b6b" },
  { min: 15, label: "OVERDRIVE!",   color: "#c084fc" },
  { min: 5,  label: "CLEAN CLEAR!", color: "#38e8ff" }
];

function streakTier(combo) {
  for (let i = 0; i < STREAK_TIERS.length; i++) {
    if (combo >= STREAK_TIERS[i].min) return STREAK_TIERS[i];
  }
  return null;
}

// Quantized HUD string caches: labels only allocate when the displayed value
// (tenths for timers, whole percents for meters) actually changes.
function deci1String(cache, value) {
  const key = Math.round(value * 10);
  if (key !== cache.key) {
    cache.key = key;
    cache.text = cache.prefix + (key / 10).toFixed(1) + cache.suffix;
  }
  return cache.text;
}
function pctString(cache, value) {
  const key = Math.round(value * 100);
  if (key !== cache.key) {
    cache.key = key;
    cache.text = cache.prefix + key + cache.suffix;
  }
  return cache.text;
}
const salvoTimerCache = { prefix: "", suffix: "S", key: NaN, text: "" };
const ultTimerCache = { prefix: "", suffix: "S", key: NaN, text: "" };
const ultChargeCache = { prefix: "", suffix: "%", key: NaN, text: "" };
const overheatCdCache = { prefix: "THERMAL LOCKOUT // VENTING [", suffix: "S]", key: NaN, text: "" };
const overheatRemCache = { prefix: "CORE OVERHEAT // RETREAT FROM SPAWN [", suffix: "S]", key: NaN, text: "" };
const overheatPctCache = { prefix: "COOLING CORE // ", suffix: "", key: NaN, text: "" };

// Offscreen cache for centered Score + Combo text ONLY (redraws on score/combo/scale change,
// never on timer ticks). Rendered at a quantized H/720 scale so glyphs stay crisp without upscaling.
const SCORE_LAYER_W = 360;
const SCORE_LAYER_H = 64;
let scoreCacheCanvas = null;
let scoreCacheCtx = null;
let lastScoreValue = -1;
let lastComboValue = -1;
let lastScoreScale = -1;
let cachedScoreText = "";
let cachedScoreInt = -1;
let cachedComboText = "";
let cachedComboInt = -1;

function scoreScaleFor(H) {
  const raw = H / 720;
  return Math.round(Math.max(0.5, Math.min(1.5, raw)) * 20) / 20;
}

function ensureScoreCacheCanvas(scale) {
  const w = Math.ceil(SCORE_LAYER_W * scale);
  const h = Math.ceil(SCORE_LAYER_H * scale);
  if (scoreCacheCanvas && scoreCacheCanvas.width === w && scoreCacheCanvas.height === h) return;
  scoreCacheCanvas = document.createElement("canvas");
  scoreCacheCanvas.width = w;
  scoreCacheCanvas.height = h;
  scoreCacheCtx = scoreCacheCanvas.getContext("2d");
  scoreCacheCtx.setTransform(scale, 0, 0, scale, 0, 0);
}

function getScoreLayer(sim, H) {
  const scale = scoreScaleFor(H);
  ensureScoreCacheCanvas(scale);
  // Compare integers/quantized scale directly so no template-literal key is allocated per frame.
  if (sim.score === lastScoreValue && sim.combo === lastComboValue && scale === lastScoreScale) return scoreCacheCanvas;
  lastScoreValue = sim.score;
  lastComboValue = sim.combo;
  lastScoreScale = scale;

  if (sim.score !== cachedScoreInt) {
    cachedScoreInt = sim.score;
    cachedScoreText = sim.score.toLocaleString();
  }
  if (sim.combo !== cachedComboInt) {
    cachedComboInt = sim.combo;
    cachedComboText = `${sim.combo} COMBO`;
  }

  const c = scoreCacheCtx;
  const cx = SCORE_LAYER_W * 0.5;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, SCORE_LAYER_W, SCORE_LAYER_H);
  c.textAlign = "center";
  c.font = "700 10px 'Share Tech Mono', monospace";
  c.fillStyle = "#94a3b8";
  c.fillText("SCORE", cx, 10);

  c.font = "700 26px 'Rajdhani', sans-serif";
  c.fillStyle = "#ffffff";
  c.fillText(cachedScoreText, cx, 35);

  if (sim.combo > 0) {
    const combo = sim.combo;
    const comboColor = combo >= 45 ? "#ffffff" : (combo >= 28 ? "#ff3b6b" : (combo >= 15 ? "#c084fc" : "#38e8ff"));
    const tier = streakTier(combo);

    c.font = "700 18px 'Rajdhani', sans-serif";
    c.fillStyle = comboColor;
    c.fillText(cachedComboText, cx, tier ? 52 : 58);

    if (tier) {
      c.font = "700 9px 'Share Tech Mono', monospace";
      c.fillStyle = "#ffffff";
      c.fillText(tier.label, cx, 62);
    }
  }
  return scoreCacheCanvas;
}

// Offscreen cache for static phase header + [LMB]/[RMB] labels (only redraws on phase/ready state change)
let dockLabelsCanvas = null;
let dockLabelsCtx = null;
let dockKeyW = -1;
let dockKeySalvo = null;
let dockKeyUlt = null;
let dockKeyActive = null;
let dockKeyColor = "";
let dockKeyTitle = "";

let cachedTitleCycle = -1;
let cachedTitleStep = "";
let cachedTitleLabel = "";
let cachedStaticTitle = "";

function ensureDockLabelsCanvas() {
  if (dockLabelsCanvas) return;
  dockLabelsCanvas = document.createElement("canvas");
  dockLabelsCanvas.width = 620;
  dockLabelsCanvas.height = 64;
  dockLabelsCtx = dockLabelsCanvas.getContext("2d");
}

// Allocate HUD offscreen canvases once outside the combat frame loop
export function prewarmHudCanvases() {
  ensureScoreCacheCanvas(1);
  ensureDockLabelsCanvas();
}

function getDockLabelsLayer(dockW, salvoReady, ultReady, ultActive, phaseColor, staticTitle) {
  // Compare scalar components instead of allocating a composite key string.
  if (dockLabelsCanvas && dockKeyW === dockW && dockKeySalvo === salvoReady &&
      dockKeyUlt === ultReady && dockKeyActive === ultActive &&
      dockKeyColor === phaseColor && dockKeyTitle === staticTitle) return dockLabelsCanvas;
  ensureDockLabelsCanvas();
  dockKeyW = dockW;
  dockKeySalvo = salvoReady;
  dockKeyUlt = ultReady;
  dockKeyActive = ultActive;
  dockKeyColor = phaseColor;
  dockKeyTitle = staticTitle;

  const c = dockLabelsCtx;
  c.clearRect(0, 0, 620, 64);

  c.textAlign = "center";
  c.font = "700 14px 'Share Tech Mono', monospace";
  c.fillStyle = phaseColor;
  c.fillText(staticTitle, 310, 16);

  const dockLeft = 310 - dockW * 0.5;
  c.textAlign = "left";
  c.font = "700 13px 'Share Tech Mono', monospace";
  c.fillStyle = salvoReady ? "#ffffff" : "#7b8496";
  c.fillText("[LMB] SALVO", dockLeft + 12, 54);

  c.fillStyle = (ultReady || ultActive) ? "#ffffff" : "#7b8496";
  c.fillText("[RMB] SERAPH WINGS", 310 + 10, 54);

  return dockLabelsCanvas;
}

// Zero-allocation edge pulse: crimson on hull damage, cyan/gold during Ultimate.
// Solid fills only — no shadowBlur, gradients or "lighter" compositing.
export function drawEdgeFlicker(ctx, sim, W, H) {
  const flash = sim.flashAlpha;
  const ult = sim.ultActiveTimer > 0;
  if (flash <= 0.01 && !ult) return;

  const band = Math.max(6, (H * 0.032) | 0);
  ctx.save();
  if (ult) {
    const pulse = 0.5 + 0.5 * Math.sin(sim.simTime * 9);
    ctx.globalAlpha = 0.09 + pulse * 0.10;
    ctx.fillStyle = "#38e8ff";
    ctx.fillRect(0, 0, band, H);
    ctx.fillRect(W - band, 0, band, H);
    ctx.globalAlpha = 0.06 + (1 - pulse) * 0.09;
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, W, band);
    ctx.fillRect(0, H - band, W, band);
  }
  if (flash > 0.01) {
    ctx.globalAlpha = Math.min(0.32, flash * 0.42);
    ctx.fillStyle = "#ff3b6b";
    ctx.fillRect(0, 0, W, band);
    ctx.fillRect(0, H - band, W, band);
    ctx.fillRect(0, 0, band, H);
    ctx.fillRect(W - band, 0, band, H);
  }
  ctx.restore();
}

export function drawScoreStack(ctx, sim, W, H) {
  const layer = getScoreLayer(sim, H);
  const scale = lastScoreScale;
  const pop = Math.max(sim.scorePop, sim.comboPop);
  const combo = sim.combo;
  const comboColor = combo >= 45 ? "#ffffff" : (combo >= 28 ? "#ff3b6b" : (combo >= 15 ? "#c084fc" : "#38e8ff"));
  const layerH = SCORE_LAYER_H * scale;
  const barW = 160 * scale;
  const barH = Math.max(2, Math.round(3 * scale));

  ctx.save();
  // Upper-center band: clears drawOverheatMeter, drawBanner,
  // drawAbilityCallouts and the boss HP bar below the banner.
  ctx.translate((W * 0.5) | 0, ((H * HUD_LAYOUT.SCORE_STACK_Y_RATIO) | 0) + layerH * 0.5);
  if (pop > 0.02) {
    const sScale = 1 + pop * 0.14;
    ctx.scale(sScale, sScale);
  }
  ctx.drawImage(layer, -layer.width * 0.5, -layerH * 0.5);
  if (combo > 0) {
    const pct = Math.max(0, sim.comboTimer / TUNING.COMBO_DECAY_SEC);
    const barY = layerH * 0.5 + 1;
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(-barW * 0.5, barY, barW, barH);
    ctx.fillStyle = comboColor;
    ctx.fillRect(-barW * 0.5, barY, (barW * pct) | 0, barH);
  }
  ctx.restore();
}

export function drawBanner(ctx, sim, W, H) {
  if (sim.bannerLife <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, sim.bannerLife * 1.5);
  ctx.font = "700 28px 'Rajdhani', sans-serif";
  ctx.fillStyle = sim.bannerColor;
  ctx.textAlign = "center";
  ctx.fillText(sim.bannerText, (W * 0.5) | 0, (H * HUD_LAYOUT.BANNER_Y_RATIO) | 0);
  ctx.restore();
}

function drawOverheatMeter(ctx, sim, W, H, t) {
  const showHeat = sim.overheat > 0.02 || sim.overheatCooldown > 0;
  if (!showHeat || !sim.running) return;

  const isCooldown = sim.overheatCooldown > 0;
  const barW = 260;
  const barH = 10;
  const cx = (W * 0.5) | 0;
  const y = (H * HUD_LAYOUT.OVERHEAT_Y_RATIO) | 0;
  const slowPulse = Math.sin(t * 3.0) > 0;

  ctx.save();
  ctx.textAlign = "center";

  let label;
  let fillCol;
  let pct;

  if (isCooldown) {
    pct = sim.overheatCooldown / TUNING.OVERHEAT_COOLDOWN_SEC;
    fillCol = "#38e8ff";
    label = deci1String(overheatCdCache, sim.overheatCooldown);
  } else {
    pct = Math.min(1, Math.max(0, sim.overheat));
    const rem = Math.max(0, TUNING.OVERHEAT_FUSE_SEC - sim.overheatTimer);
    const critical = pct >= 0.70;
    fillCol = critical ? (slowPulse ? "#ffffff" : "#ff3b6b") : "#f97316";
    label = sim.inSpawnZone
      ? deci1String(overheatRemCache, rem)
      : pctString(overheatPctCache, pct);
  }

  ctx.font = "700 13px 'Share Tech Mono', monospace";
  ctx.fillStyle = fillCol;
  ctx.fillText(label, cx, y - 8);

  const bx = (cx - barW * 0.5) | 0;
  ctx.fillStyle = "rgba(10, 14, 24, 0.85)";
  ctx.fillRect(bx, y, barW, barH);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, y, barW, barH);

  ctx.fillStyle = fillCol;
  ctx.fillRect(bx, y, (barW * pct) | 0, barH);
  ctx.restore();
}

// Shared by the two explicit callout slots; defined once so no per-frame
// closure/array is created just to iterate two known objects.
function drawOneCallout(ctx, c, W, centerY) {
  const elapsed = c.maxLife - c.life;
  const popScale = elapsed < 0.14 ? 0.75 + (elapsed / 0.14) * 0.35 : 1.0;
  ctx.save();
  ctx.translate((W * 0.5) | 0, centerY);
  ctx.scale(popScale, popScale);
  ctx.globalAlpha = Math.min(1, c.life * 2.0);
  ctx.font = "700 24px 'Rajdhani', sans-serif";
  ctx.fillStyle = c.color;
  ctx.fillText(c.text, 0, 0);
  ctx.restore();
}

export function drawAbilityCallouts(ctx, sim, W, H, t) {
  if (!sim.running) return;
  drawOverheatMeter(ctx, sim, W, H, t);

  const hasUltCallout = sim.calloutUlt.life > 0;
  const hasMissileCallout = sim.calloutMissile.life > 0;
  const salvoReady = sim.missileCooldown <= 0;
  const ultReady = sim.ultCharge >= 1 && sim.ultActiveTimer <= 0;

  if (!hasUltCallout && !hasMissileCallout && !salvoReady && !ultReady) return;

  ctx.save();
  ctx.textAlign = "center";

  let centerY = (H * HUD_LAYOUT.CALLOUT_Y_RATIO) | 0;
  if (sim.calloutUlt.life > 0) {
    drawOneCallout(ctx, sim.calloutUlt, W, centerY);
    centerY += 32;
  }
  if (sim.calloutMissile.life > 0) {
    drawOneCallout(ctx, sim.calloutMissile, W, centerY);
    centerY += 32;
  }

  if (salvoReady || ultReady) {
    ctx.globalAlpha = 0.32;
    ctx.font = "700 11px 'Share Tech Mono', monospace";
    let tagY = (sim.mechY + H * TUNING.MECH_SCALE_RATIO * 0.72) | 0;
    const mx = sim.mechX | 0;
    if (ultReady) {
      ctx.fillStyle = "#ffffff";
      ctx.fillText("[RMB] SERAPH", mx, tagY);
      tagY += 14;
    }
    if (salvoReady) {
      ctx.fillStyle = "#38e8ff";
      ctx.fillText("[LMB] SALVO", mx, tagY);
    }
  }

  ctx.restore();
}

export function drawClickToStartOverlay(ctx, W, H) {
  const pulse = 0.75 + Math.sin(performance.now() * 0.001) * 0.15;
  ctx.save();
  ctx.fillStyle = "rgba(4, 6, 12, 0.48)";
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.globalAlpha = pulse;
  ctx.font = "700 34px 'Rajdhani', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("CLICK ANYWHERE TO START BATTLE", (W * 0.5) | 0, (H * 0.52) | 0);

  ctx.globalAlpha = 0.8;
  ctx.font = "700 13px 'Share Tech Mono', monospace";
  ctx.fillStyle = "#38e8ff";
  ctx.fillText("POINTER LOCKS AUTOMATICALLY // [ESC] TO PAUSE", (W * 0.5) | 0, ((H * 0.52) | 0) + 28);
  ctx.restore();
}

export function drawDebugOverlay(ctx, sim, W) {
  ctx.save();
  ctx.fillStyle = "rgba(6, 8, 13, 0.78)";
  ctx.fillRect(W - 210, 64, 192, 64);
  ctx.strokeStyle = "#38e8ff";
  ctx.lineWidth = 1;
  ctx.strokeRect(W - 210, 64, 192, 64);

  ctx.textAlign = "left";
  ctx.font = "700 12px 'Share Tech Mono', monospace";
  ctx.fillStyle = "#38e8ff";
  ctx.fillText(`FPS: ${sim.fps.toFixed(1)} (${sim.frameTimeMs.toFixed(1)} ms)`, W - 198, 84);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText(`ENEMIES: ${sim.enemyPool.activeCount} | PART: ${sim.particlePool.activeCount}`, W - 198, 102);
  ctx.fillText(`PHASE: ${sim.phaseIndex + 1}/4 (${sim.phaseTimer.toFixed(1)}s)`, W - 198, 120);
  ctx.restore();
}

export function drawBottomCluster(ctx, sim, W, H, t, phaseDef, phaseColor) {
  const barW = Math.min(540, (W * 0.44) | 0);
  const barH = 8;
  const dockW = 500;
  const dockH = 54;
  const totalH = 92;
  const startY = (H - totalH - 36) | 0;

  const salvoReady = sim.missileCooldown <= 0;
  const ultActive = sim.ultActiveTimer > 0;
  const ultReady = sim.ultCharge >= 1 && !ultActive;
  const anyReady = salvoReady || ultReady;
  const lowBossTime = sim.boss.active && sim.boss.killTimer < 12;
  const glacialWave = 0.5 + 0.5 * Math.sin(t * 0.5);

  const barX = (W * 0.5 - barW * 0.5) | 0;
  const headerColor = lowBossTime ? "#ff3b6b" : phaseColor;
  if (cachedTitleCycle !== sim.cycleCount || cachedTitleStep !== phaseDef.step || cachedTitleLabel !== phaseDef.label) {
    cachedTitleCycle = sim.cycleCount;
    cachedTitleStep = phaseDef.step;
    cachedTitleLabel = phaseDef.label;
    cachedStaticTitle = `LOOP ${String(sim.cycleCount).padStart(2, "0")} // PHASE ${phaseDef.step} — ${phaseDef.label}`;
  }
  const staticTitle = cachedStaticTitle;

  let pct = 1;
  if (phaseDef.timed) {
    pct = Math.max(0, sim.phaseTimer) / phaseDef.duration;
  } else if (sim.boss.active) {
    pct = Math.max(0, sim.boss.killTimer / sim.boss.maxKillTimer);
  }

  const cachedLabels = getDockLabelsLayer(dockW, salvoReady, ultReady, ultActive, headerColor, staticTitle);
  ctx.drawImage(cachedLabels, ((W * 0.5 - 310) | 0), startY - 16);

  ctx.save();

  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(barX, startY + 6, barW, barH);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, startY + 6, barW, barH);

  ctx.fillStyle = phaseColor;
  ctx.fillRect(barX, startY + 6, (barW * pct) | 0, barH);

  const dockX = (W * 0.5 - dockW * 0.5) | 0;
  const dockY = startY + 22;

  if (anyReady) {
    ctx.save();
    ctx.globalAlpha = 0.22 + glacialWave * 0.12;
    ctx.strokeStyle = ultReady ? "#ffffff" : "#38e8ff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dockX - 3, dockY - 3, dockW + 6, dockH + 6);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(10, 14, 24, 0.86)";
  ctx.strokeStyle = anyReady ? "rgba(56, 232, 255, 0.55)" : "rgba(56, 232, 255, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(dockX, dockY, dockW, dockH);
  ctx.strokeRect(dockX, dockY, dockW, dockH);

  const halfW = (dockW * 0.5 - 16) | 0;
  const salvoPct = salvoReady ? 1 : 1 - (sim.missileCooldown / getMissileCooldownMax());

  ctx.textAlign = "right";
  ctx.font = "700 13px 'Share Tech Mono', monospace";
  ctx.fillStyle = salvoReady ? "#38e8ff" : "#94a3b8";
  ctx.fillText(salvoReady ? "READY" : deci1String(salvoTimerCache, sim.missileCooldown), dockX + 12 + halfW, dockY + 20);

  ctx.fillStyle = "#161d2e";
  ctx.fillRect(dockX + 12, dockY + 28, halfW, 12);
  ctx.fillStyle = salvoReady ? "#38e8ff" : "#475569";
  ctx.fillRect(dockX + 12, dockY + 28, (halfW * salvoPct) | 0, 12);

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(((W * 0.5 - 1) | 0), dockY + 8, 2, dockH - 16);

  const rightX = ((W * 0.5 + 10) | 0);
  const ultPct = ultActive ? (sim.ultActiveTimer / TUNING.ULT_DURATION_SEC) : sim.ultCharge;

  ctx.fillStyle = ultActive ? "#ffffff" : (ultReady ? "#c084fc" : "#94a3b8");
  ctx.fillText(
    ultActive ? deci1String(ultTimerCache, sim.ultActiveTimer) : (ultReady ? "READY" : pctString(ultChargeCache, sim.ultCharge)),
    rightX + halfW - 6,
    dockY + 20
  );

  ctx.fillStyle = "#161d2e";
  ctx.fillRect(rightX, dockY + 28, halfW - 6, 12);
  ctx.fillStyle = ultActive ? "#ffffff" : (ultReady ? "#c084fc" : "#38e8ff");
  ctx.fillRect(rightX, dockY + 28, ((halfW - 6) * ultPct) | 0, 12);

  ctx.restore();
}