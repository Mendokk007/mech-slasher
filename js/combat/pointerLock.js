import { sim } from "./combatState.js";

export function requestLock() {
  try { if (sim.canvas.requestPointerLock) sim.canvas.requestPointerLock(); } catch {}
}

export function releaseLock() {
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
}
