import { TUNING } from "../config.js";

// IMMUTABLE ROAD GEOMETRY — locked to the wide blue road boundaries,
// 5 red-line enemy trajectories spanning the full road width,
// and 4 interior road-divider markings centered between enemy paths.
export const HIGHWAY_GEOMETRY = Object.freeze({
  RAIL_TOP_Y_RATIO: 0.15,
  RAIL_TOP_HALF_W_RATIO: 0.165,
  RAIL_EDGE_Y_RATIO: 0.58,
  SPAWN_Y_RATIO: 0.18,
  SPAWN_HALF_W_RATIO: 0.135,
  ENDPOINT_Y_RATIO: 0.78,
  ENDPOINT_HALF_W_RATIO: 0.48,
  BOTTOM_BAR_Y_RATIO: 0.965,
  LANES: Object.freeze([-1.0, -0.5, 0.0, 0.5, 1.0]),
  ROAD_DIVIDERS: Object.freeze([-0.75, -0.25, 0.25, 0.75])
});

const INV_Z_FAR = 1 / TUNING.Z_FAR;
const INV_Z_JUDGE = 1 / TUNING.Z_JUDGMENT;
const INV_Z_SPAN = INV_Z_JUDGE - INV_Z_FAR;

// True 1/z perspective projection: drones spawn across the wide horizon
// and rush down the center of each road lane toward your intercept zone.
export function projectForward(out, W, H, worldX, _worldY, worldZ) {
  const safeZ = worldZ > 0.35 ? worldZ : 0.35;
  const s = ((1 / safeZ) - INV_Z_FAR) / INV_Z_SPAN;

  const topY = H * HIGHWAY_GEOMETRY.SPAWN_Y_RATIO;
  const botY = H * HIGHWAY_GEOMETRY.ENDPOINT_Y_RATIO;
  const topHalfW = W * HIGHWAY_GEOMETRY.SPAWN_HALF_W_RATIO;
  const botHalfW = W * HIGHWAY_GEOMETRY.ENDPOINT_HALF_W_RATIO;

  const cx = W * 0.5;
  const topX = cx + worldX * topHalfW;
  const botX = cx + worldX * botHalfW;

  out.x = topX + s * (botX - topX);
  out.y = topY + s * (botY - topY);
  out.scale = Math.max(0.14, 0.16 + 1.04 * s);
  return out;
}