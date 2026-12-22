import { TUNING } from "../config.js";
import { AudioEngine } from "../audio.js";
import { sim } from "./combatState.js";
import { requestLock } from "./pointerLock.js";
import { activateUltimate, fireHomingMissiles } from "./weapons.js";

/* DOM input -> simulation intent. `hooks` = { setPaused, handleResize, requestStart, skipToBoss } */
export function bindInput(hooks) {
  const canvas = sim.canvas;

  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === canvas;
    if (!locked && sim.running && !sim.paused && !document.getElementById("draftModal")?.classList.contains("active")) {
      hooks.setPaused(true);
    }
  });

  document.addEventListener("mousemove", (e) => {
    if (!sim.running || sim.paused) return;
    const W = canvas.width;
    const H = canvas.height;
    const minY = H * TUNING.MECH_MIN_Y_RATIO;
    const maxY = H * TUNING.MECH_MAX_Y_RATIO;

    if (document.pointerLockElement === canvas) {
      const cssW = sim.canvasCssW || W;
      const dpr = W / cssW;
      // Clamp Chromium pointer-lock hardware delta spikes
      const rawDx = Math.max(-140, Math.min(140, e.movementX));
      const rawDy = Math.max(-140, Math.min(140, e.movementY));
      const dx = rawDx * dpr * 1.18;
      const dy = rawDy * dpr * 1.18;
      sim.mechX = Math.max(W * 0.05, Math.min(W * 0.95, sim.mechX + dx));
      sim.mechY = Math.max(minY, Math.min(maxY, sim.mechY + dy));
      sim.mechBank = Math.max(-1, Math.min(1, dx / 24));
      sim.mechThrust = Math.max(-1, Math.min(1, -dy / 20));
    } else {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(TUNING.MECH_MIN_Y_RATIO, Math.min(TUNING.MECH_MAX_Y_RATIO, (e.clientY - rect.top) / rect.height));
      const dx = nx * W - sim.mechX;
      const dy = ny * H - sim.mechY;
      sim.mechBank = Math.max(-1, Math.min(1, dx / 40));
      sim.mechThrust = Math.max(-1, Math.min(1, -dy / 36));
      sim.mechX += dx;
      sim.mechY += dy;
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    AudioEngine.ensure();

    if (!sim.running) {
      const modalOpen = document.getElementById("resultModal")?.classList.contains("active");
      if (!modalOpen && e.button === 0 && hooks.requestStart) {
        hooks.requestStart();
      }
      return;
    }

    if (sim.paused) return;

    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) requestLock();

    if (e.button === 0) {
      fireHomingMissiles();
    } else if (e.button === 2) {
      activateUltimate();
    }
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    if (e.code === "F3") {
      e.preventDefault();
      sim.showDebug = !sim.showDebug;
      return;
    }

    if (!sim.running || sim.paused) return;

    if (e.code === "KeyB" && sim.showDebug && hooks.skipToBoss) {
      hooks.skipToBoss();
    }
  });

  window.addEventListener("resize", () => hooks.handleResize());
}