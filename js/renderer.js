import { MECH_POOL } from "./config.js";

const glowCache = new Map();
const featherGradCache = new Map();
const rocketGradCache = new Map();

const WING_ANGLES = [-0.62, -0.25, 0.14];
const WING_LENGTHS = [1.55, 1.38, 1.18];

function getFeatherGrad(ctx, dir, lenBucket, sBucket) {
  const key = `${dir}_${lenBucket}_${sBucket}`;
  let grad = featherGradCache.get(key);
  if (!grad) {
    grad = ctx.createLinearGradient(0, 0, dir * lenBucket, -sBucket * 0.18);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, "rgba(241, 245, 249, 0.85)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    featherGradCache.set(key, grad);
  }
  return grad;
}

function getRocketGrad(ctx, sBucket) {
  let grad = rocketGradCache.get(sBucket);
  if (!grad) {
    grad = ctx.createLinearGradient(0, sBucket * 0.34, 0, sBucket * 1.65);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, "#38e8ff");
    grad.addColorStop(0.75, "rgba(192, 132, 252, 0.45)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    rocketGradCache.set(sBucket, grad);
  }
  return grad;
}

export function getGlowSprite(color, radius = 64) {
  const key = `${color}_${radius}`;
  if (glowCache.has(key)) return glowCache.get(key);

  const c = document.createElement("canvas");
  c.width = radius * 2;
  c.height = radius * 2;
  const ctx = c.getContext("2d");

  const g = ctx.createRadialGradient(radius, radius, 1, radius, radius, radius);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.28, color);
  g.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, radius * 2, radius * 2);
  glowCache.set(key, c);
  return c;
}

/* Shared Plasma Greatsword Helper (Downward-Held Default Stance) */
function drawPlasmaGreatsword(ctx, s, angle, primaryEnergy, secondaryEnergy) {
  ctx.save();
  ctx.rotate(angle);

  // Dark Tactical Hilt + Crossguard
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-3.5, -s * 0.14, 7, s * 0.22);
  ctx.fillStyle = secondaryEnergy;
  ctx.fillRect(-s * 0.09, -s * 0.16, s * 0.18, 5);

  // Outer & Inner Plasma Blade
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = primaryEnergy;
  ctx.beginPath();
  ctx.moveTo(-4.5, -s * 0.16);
  ctx.lineTo(0, -s * 1.15);
  ctx.lineTo(4.5, -s * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-1.8, -s * 0.18);
  ctx.lineTo(0, -s * 1.06);
  ctx.lineTo(1.8, -s * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawDorsalMech(ctx, opts, t) {
  const def = opts.def || MECH_POOL[0];
  const s = opts.size || 100;
  const sBucket = Math.round(s / 4) * 4;
  const swing = opts.swing || 0;
  const swingDir = opts.swingDir || 1;
  const bankAngle = opts.bank || 0;
  const thrustBoost = opts.thrust || 0;
  const ultActive = !!opts.ultActive;
  const missileCdPct = opts.missileCdPct ?? 1;

  const primaryEnergy = ultActive ? "#ffffff" : (def.blade || "#ffffff");
  const secondaryEnergy = ultActive ? "#e2e8f0" : def.trim;

  ctx.save();
  const hover = Math.sin(t * 4.5) * s * 0.015;
  ctx.translate(0, hover);
  ctx.rotate(bankAngle * 0.24);

  // 0. Rocket-Booster Shockwave & Jet Flame Cone (Active in Ultimate)
  if (ultActive) {
    const flameFlicker = 0.88 + Math.sin(t * 45) * 0.14;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Mach Shockwave Ring around thruster tail
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.56, s * 0.55 * flameFlicker, s * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // High-Velocity Rocket Exhaust Cone (cached gradient)
    ctx.fillStyle = getRocketGrad(ctx, sBucket);
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, s * 0.36);
    ctx.lineTo(s * 0.22, s * 0.36);
    ctx.lineTo(0, s * 1.65 * flameFlicker);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 1. Orbital Floor-Halo + Valkyrie Salvo Cooldown Arc
  ctx.save();
  ctx.translate(0, s * 0.44);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
  ctx.lineWidth = Math.max(1.5, s * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.46, s * 0.13, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = missileCdPct >= 1 ? "#ffffff" : "rgba(56, 232, 255, 0.45)";
  ctx.lineWidth = Math.max(2.2, s * 0.028);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.46, s * 0.13, 0, Math.PI * 0.1, Math.PI * 0.1 + Math.PI * 0.8 * missileCdPct);
  ctx.stroke();
  ctx.restore();

  // 2. Seraph Aegis Pure White Celestial Light-Wings (Cached Feather Gradients)
  if (ultActive) {
    const wingPulse = 1 + Math.sin(t * 14) * 0.07;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let d = 0; d < 2; d++) {
      const dir = d === 0 ? -1 : 1;
      for (let idx = 0; idx < 3; idx++) {
        ctx.save();
        ctx.translate(dir * s * 0.18, -s * 0.12);
        ctx.rotate(dir * (WING_ANGLES[idx] + Math.sin(t * 6 + idx) * 0.06));
        const len = s * WING_LENGTHS[idx] * wingPulse;
        const lenBucket = Math.round(len / 8) * 8;

        ctx.fillStyle = getFeatherGrad(ctx, dir, lenBucket, sBucket);
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.03);
        ctx.lineTo(dir * len, -s * 0.22);
        ctx.lineTo(dir * len * 0.86, s * 0.06);
        ctx.lineTo(0, s * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Twin Vernier Thruster Plumes
  const glow = getGlowSprite(primaryEnergy, 48);
  const plumeScale = s * (0.0085 + Math.abs(bankAngle) * 0.003 + Math.max(0, thrustBoost) * 0.007 + (ultActive ? 0.008 : 0));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(side * s * 0.16, s * 0.36);
    ctx.scale(plumeScale, plumeScale * (ultActive ? 2.2 : 1.5));
    ctx.drawImage(glow, -48, -48);
    ctx.restore();
  }

  // 4. Multi-Blade Articulated Hip Skirt & Wing-Binders
  const binderSpread = (ultActive ? 0.28 : 0) + Math.abs(bankAngle) * 0.12;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * s * 0.16, -s * 0.04);
    ctx.rotate(dir * binderSpread);

    for (let blade = 0; blade < 3; blade++) {
      ctx.save();
      ctx.rotate(dir * (0.18 + blade * 0.22));
      const bLen = s * (0.72 - blade * 0.11);

      ctx.fillStyle = "#161b26";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dir * bLen * 0.96, bLen * 0.38);
      ctx.lineTo(dir * bLen * 0.58, bLen * 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = def.armor;
      ctx.strokeStyle = secondaryEnergy;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.02);
      ctx.lineTo(dir * bLen, bLen * 0.34);
      ctx.lineTo(dir * bLen * 0.66, bLen * 0.46);
      ctx.lineTo(0, s * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 5. Sleek Armored Legs
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * s * 0.11, s * 0.12);
    ctx.fillStyle = "#141824";
    ctx.fillRect(-s * 0.04, 0, s * 0.08, s * 0.36);

    ctx.fillStyle = def.armor;
    ctx.strokeStyle = secondaryEnergy;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.045, s * 0.08);
    ctx.lineTo(s * 0.045, s * 0.08);
    ctx.lineTo(s * 0.03, s * 0.35);
    ctx.lineTo(-s * 0.03, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Mecha-Musume Torso & High-Collar Jacket
  ctx.fillStyle = "#181d2a";
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, -s * 0.18);
  ctx.lineTo(s * 0.12, -s * 0.18);
  ctx.lineTo(s * 0.09, s * 0.16);
  ctx.lineTo(-s * 0.09, s * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = def.armor;
  ctx.strokeStyle = secondaryEnergy;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, -s * 0.21);
  ctx.lineTo(s * 0.15, -s * 0.21);
  ctx.lineTo(s * 0.13, -s * 0.04);
  ctx.lineTo(-s * 0.13, -s * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff3b6b";
  ctx.beginPath();
  ctx.arc(0, -s * 0.13, s * 0.026, 0, Math.PI * 2);
  ctx.fill();

  // 7. Angled Visor Crest Helmet + Twin Crystal Antennae
  ctx.fillStyle = def.armor;
  ctx.strokeStyle = secondaryEnergy;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.09, -s * 0.33);
  ctx.lineTo(s * 0.09, -s * 0.33);
  ctx.lineTo(s * 0.07, -s * 0.21);
  ctx.lineTo(-s * 0.07, -s * 0.21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = primaryEnergy;
  ctx.fillRect(-s * 0.065, -s * 0.27, s * 0.13, s * 0.025);

  for (const dir of [-1, 1]) {
    ctx.fillStyle = primaryEnergy;
    ctx.beginPath();
    ctx.moveTo(dir * s * 0.08, -s * 0.30);
    ctx.lineTo(dir * s * 0.17, -s * 0.42);
    ctx.lineTo(dir * s * 0.11, -s * 0.24);
    ctx.closePath();
    ctx.fill();
  }

  // 8. Downward-Held Twin Plasma Greatswords (Inverse-Grip Default Stance -> Sweeping Upward Cleave)
  const rightDownRest = 2.72;
  const leftDownRest = -2.72;

  const rightAngle = (swing > 0.05 && swingDir > 0)
    ? (rightDownRest - swing * 3.25)
    : rightDownRest + Math.sin(t * 3.5) * 0.04;

  const leftAngle = (swing > 0.05 && swingDir < 0)
    ? (leftDownRest + swing * 3.25)
    : leftDownRest - Math.sin(t * 3.5) * 0.04;

  // Left-Arm Plasma Greatsword
  ctx.save();
  ctx.translate(-s * 0.22, -s * 0.06);
  drawPlasmaGreatsword(ctx, s, leftAngle, primaryEnergy, secondaryEnergy);
  ctx.restore();

  // Right-Arm Plasma Greatsword
  ctx.save();
  ctx.translate(s * 0.22, -s * 0.06);
  drawPlasmaGreatsword(ctx, s, rightAngle, primaryEnergy, secondaryEnergy);
  ctx.restore();

  // 9. Sweeping Plasma Cleave Crescent
  if (swing > 0.06) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = swing;
    ctx.strokeStyle = primaryEnergy;
    ctx.lineWidth = 10 * swing;
    ctx.beginPath();
    if (swingDir > 0) {
      ctx.arc(0, -s * 0.14, s * 1.18, Math.PI * 1.15, Math.PI * 1.96);
    } else {
      ctx.arc(0, -s * 0.14, s * 1.18, Math.PI * 1.04, Math.PI * 1.85);
    }
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3 * swing;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawEnemyDrone(ctx, type, r, color, t) {
  ctx.save();
  ctx.fillStyle = "#121622";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.0;

  if (type === "aegis" || type === "gold") {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.65);
    ctx.lineTo(r * 1.35, r * 0.1);
    ctx.lineTo(r * 1.15, -r * 0.55);
    ctx.lineTo(-r * 1.15, -r * 0.55);
    ctx.lineTo(-r * 1.35, r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = type === "gold" ? "#334155" : "#1e293b";
    ctx.fillRect(-r * 1.48, -r * 0.25, r * 0.36, r * 0.72);
    ctx.strokeRect(-r * 1.48, -r * 0.25, r * 0.36, r * 0.72);
    ctx.fillRect(r * 1.12, -r * 0.25, r * 0.36, r * 0.72);
    ctx.strokeRect(r * 1.12, -r * 0.25, r * 0.36, r * 0.72);

    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "osprey") {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.lineTo(r * 0.45, -r * 0.45);
    ctx.lineTo(-r * 0.45, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const spin = Math.cos(t * 28) * r * 0.42;
    for (const dir of [-1, 1]) {
      const rx = dir * r * 0.95;
      const ry = -r * 0.15;
      ctx.beginPath();
      ctx.ellipse(rx, ry, r * 0.52, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(rx - spin, ry);
      ctx.lineTo(rx + spin, ry);
      ctx.stroke();
      ctx.strokeStyle = color;
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, r * 1.05);
    ctx.lineTo(r * 1.35, -r * 0.45);
    ctx.lineTo(r * 0.35, -r * 0.30);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(-r * 0.35, -r * 0.30);
    ctx.lineTo(-r * 1.35, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}