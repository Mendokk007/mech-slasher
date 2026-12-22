import { TUNING } from "../config.js";
import { GameState } from "../state.js";
import { drawDorsalMech, getGlowSprite } from "../renderer.js";
import { getMissileCooldownMax } from "../combat/combatState.js";
import {
  drawBackdrop, drawBoss, drawDrones, drawMissiles,
  drawSlices, drawBossBullets, drawWingTrails, prewarmWorldVisuals
} from "./worldRenderer.js";
import {
  drawScoreStack, drawEdgeFlicker, drawBanner, drawBottomCluster,
  drawAbilityCallouts, drawClickToStartOverlay, drawDebugOverlay,
  prewarmHudCanvases
} from "./hudRenderer.js";

let scanlineCanvas = null;
let scanlineW = 0;
let scanlineH = 0;

function getScanlineOverlay(W, H) {
  if (scanlineCanvas && scanlineW === W && scanlineH === H) return scanlineCanvas;
  scanlineW = W;
  scanlineH = H;
  scanlineCanvas = document.createElement("canvas");
  scanlineCanvas.width = W;
  scanlineCanvas.height = H;
  const sctx = scanlineCanvas.getContext("2d");
  sctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < H; y += 4) sctx.fillRect(0, y, W, 1);
  return scanlineCanvas;
}

let normalMechCanvas = null;
let normalMechKey = "";
let normalMechPad = 0;

function getNormalMechSprite(selDef, size) {
  const sRounded = Math.round(size);
  const key = `${selDef.id}_${sRounded}`;
  if (normalMechCanvas && normalMechKey === key) return normalMechCanvas;
  normalMechKey = key;
  normalMechPad = Math.ceil(sRounded * 1.6);

  const c = document.createElement("canvas");
  c.width = normalMechPad * 2;
  c.height = normalMechPad * 2;
  const gctx = c.getContext("2d");
  gctx.translate(normalMechPad, normalMechPad);
  drawDorsalMech(gctx, {
    def: selDef, size: sRounded, swing: 0, swingDir: 1, bank: 0, thrust: 0,
    ultActive: false, missileCdPct: 0
  }, 0);
  normalMechCanvas = c;
  return c;
}

const ULT_FRAME_COUNT = 4;
let ultFrameCanvases = null;
let ultFrameKey = "";
let ultFrameW = 0;
let ultFrameH = 0;
let ultFramePad = 0;

function buildUltFrameStrip(selDef, size, W, H) {
  const sRounded = Math.round(size);
  const key = `${selDef.id}_${sRounded}`;
  if (ultFrameCanvases && ultFrameKey === key && ultFrameW === W && ultFrameH === H) {
    return;
  }
  ultFrameKey = key;
  ultFrameW = W;
  ultFrameH = H;
  const pad = Math.ceil(sRounded * 2.1);
  ultFramePad = pad;
  ultFrameCanvases = [];
  for (let f = 0; f < ULT_FRAME_COUNT; f++) {
    const tPhase = (f / ULT_FRAME_COUNT) * Math.PI * 2;
    const c = document.createElement("canvas");
    c.width = pad * 2;
    c.height = pad * 2;
    const gctx = c.getContext("2d");
    gctx.translate(pad, pad);
    drawDorsalMech(gctx, {
      def: selDef, size: sRounded, swing: 0, swingDir: 1, bank: 0, thrust: 0,
      ultActive: true, missileCdPct: 1
    }, tPhase);
    ultFrameCanvases.push(c);
  }
}

// Pre-warm both normal and Ultimate mech sprites outside the combat frame loop
export function prewarmMechSprites(W, H) {
  if (!W || !H) return;
  const selDef = GameState.getMechDef(GameState.data.selectedMech);
  if (!selDef) return;
  const size = H * TUNING.MECH_SCALE_RATIO;
  getNormalMechSprite(selDef, size);
  buildUltFrameStrip(selDef, size, W, H);
}

// Pre-build every backdrop, drone sprite, glow, scanline overlay and HUD layer before frame 1
export function prewarmCombatVisuals(W, H) {
  if (!W || !H) return;
  prewarmWorldVisuals(W, H);
  getGlowSprite("#ffffff", 36);
  getGlowSprite("#38e8ff", 48);
  getScanlineOverlay(W, H);
  prewarmHudCanvases();
}

function drawMech(ctx, sim, W, H, t) {
  // mechStats is set by resetRun(); the only render before that is the idle
  // init() frame, which falls back to the prewarmed selection definition.
  const selDef = sim.mechStats ? sim.mechStats.def : GameState.getMechDef(GameState.data.selectedMech);
  const ult = sim.ultActiveTimer > 0;

  if (sim.invulnTimer <= 0 || ult || Math.floor(t * 20) % 2 === 0) {
    const size = H * TUNING.MECH_SCALE_RATIO;
    const mx = sim.mechX | 0;
    const my = sim.mechY | 0;

    if (ult) {
      buildUltFrameStrip(selDef, size, W, H);
      const frameIdx = Math.floor((t * 24) % ULT_FRAME_COUNT);
      const sprite = ultFrameCanvases[frameIdx];
      const pad = ultFramePad;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(sim.mechBank * 0.24);
      ctx.drawImage(sprite, -pad, -pad);
      ctx.restore();
    } else {
      const sprite = getNormalMechSprite(selDef, size);
      const pad = normalMechPad;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(sim.mechBank * 0.24);
      ctx.drawImage(sprite, -pad, -pad);

      const missileCdPct = 1 - (sim.missileCooldown / getMissileCooldownMax());
      ctx.strokeStyle = missileCdPct >= 1 ? "#ffffff" : "rgba(56, 232, 255, 0.45)";
      ctx.lineWidth = Math.max(2.2, size * 0.028);
      ctx.beginPath();
      ctx.ellipse(0, size * 0.44, size * 0.46, size * 0.13, 0, Math.PI * 0.1, Math.PI * 0.1 + Math.PI * 0.8 * missileCdPct);
      ctx.stroke();

      if (sim.mechSwing > 0.06) {
        const sw = sim.mechSwing;
        ctx.globalAlpha = sw;
        ctx.strokeStyle = selDef.blade || "#ffffff";
        ctx.lineWidth = 10 * sw;
        ctx.beginPath();
        if (sim.swingDir > 0) {
          ctx.arc(0, -size * 0.14, size * 1.18, Math.PI * 1.15, Math.PI * 1.96);
        } else {
          ctx.arc(0, -size * 0.14, size * 1.18, Math.PI * 1.04, Math.PI * 1.85);
        }
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3 * sw;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

const colorKeysBuf = new Array(8);
const MAX_VISIBLE_TEXTS = 12;

function drawVfx(ctx, sim) {
  let items = sim.wavePool.items;
  ctx.lineWidth = 3.5;
  for (let i = 0; i < sim.wavePool.capacity; i++) {
    const s = items[i];
    if (!s.active) continue;
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x | 0, s.y | 0, s.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Single-pass color-batched particle rendering (1 fill call per color)
  items = sim.particlePool.items;
  const cap = sim.particlePool.capacity;
  let colorCount = 0;
  for (let i = 0; i < cap; i++) {
    const p = items[i];
    if (!p.active) continue;
    let found = false;
    for (let j = 0; j < colorCount; j++) {
      if (colorKeysBuf[j] === p.color) { found = true; break; }
    }
    if (!found && colorCount < 8) {
      colorKeysBuf[colorCount++] = p.color;
    }
  }
  ctx.globalAlpha = 0.78;
  for (let c = 0; c < colorCount; c++) {
    const col = colorKeysBuf[c];
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < cap; i++) {
      const p = items[i];
      if (!p.active || p.color !== col) continue;
      const a = Math.max(0, p.life / p.maxLife);
      const sz = (p.size * (0.45 + 0.55 * a)) | 0;
      if (sz <= 0) continue;
      ctx.rect((p.x - (sz >> 1)) | 0, (p.y - (sz >> 1)) | 0, sz, sz);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Cap floating texts to the 12 freshest popups to eliminate glyph-rasterization stutter.
  // Touch font/textAlign only when at least one text is actually drawn.
  items = sim.textPool.items;
  const textCap = sim.textPool.capacity;
  let hasText = false;
  for (let i = textCap - 1; i >= 0; i--) {
    if (items[i].active) { hasText = true; break; }
  }
  if (hasText) {
    ctx.font = "700 18px 'Share Tech Mono', monospace";
    ctx.textAlign = "center";
    let drawnTexts = 0;
    for (let i = textCap - 1; i >= 0; i--) {
      const ft = items[i];
      if (!ft.active) continue;
      if (drawnTexts >= MAX_VISIBLE_TEXTS) continue;
      drawnTexts++;
      const progress = 1 - ft.life / ft.maxLife;
      const rise = progress * TUNING.COMBO_TEXT_RISE_PX;
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x | 0, (ft.y - rise) | 0);
    }
  }
  ctx.globalAlpha = 1;
}

export function renderCombat(sim, phaseOrder, phases) {
  const ctx = sim.ctx;
  const W = sim.canvas.width;
  const H = sim.canvas.height;
  const t = sim.simTime;
  const settings = GameState.data.settings;
  const reduced = settings.reducedMotion;
  const phaseKey = phaseOrder[sim.phaseIndex];
  const phaseDef = phases[phaseKey];
  const phaseColor = sim.ultActiveTimer > 0 ? "#ffffff" : phaseDef.color;

  const vanishX = W * 0.5;
  const vanishY = H * TUNING.VANISH_Y_RATIO;

  ctx.save();

  if (!reduced) {
    if (sim.zoomPunch > 0) {
      const z = 1 + sim.zoomPunch * 0.015;
      ctx.translate(vanishX, vanishY);
      ctx.scale(z, z);
      ctx.translate(-vanishX, -vanishY);
    }
    if (sim.trauma > 0) {
      const mag = sim.trauma * sim.trauma * TUNING.SHAKE_CAP_PX;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
  }

  drawBackdrop(ctx, sim, W, H, t, phaseKey, phaseColor);
  drawBoss(ctx, sim, W);
  drawDrones(ctx, sim, t);
  drawMissiles(ctx, sim);
  drawSlices(ctx, sim);
  drawBossBullets(ctx, sim);
  drawWingTrails(ctx, sim);
  drawMech(ctx, sim, W, H, t);
  drawVfx(ctx, sim);
  drawScoreStack(ctx, sim, W, H);
  drawBanner(ctx, sim, W, H);
  drawAbilityCallouts(ctx, sim, W, H, t);
  drawBottomCluster(ctx, sim, W, H, t, phaseDef, phaseColor);
  drawEdgeFlicker(ctx, sim, W, H);

  if (!sim.running) drawClickToStartOverlay(ctx, W, H);

  if (sim.flashAlpha > 0) {
    ctx.globalAlpha = sim.flashAlpha;
    ctx.fillStyle = sim.ultActiveTimer > 0 ? "#ffffff" : "#ef4444";
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  if (settings.scanlines) {
    ctx.drawImage(getScanlineOverlay(W, H), 0, 0);
  }

  if (sim.showDebug) {
    drawDebugOverlay(ctx, sim, W);
  }

  ctx.restore();
}