import { SurfaceType, Vec3 } from '../types/game';

/**
 * Single-scene Fantasy Putting Green terrain math.
 * World coordinates (meters):
 * - Green center is around (0, 0, 0), radius ~ 13m x 16m oval
 * - +Z is forward/away from default tee, -Z is toward camera
 */

export function getTerrainHeight(x: number, z: number): number {
  // Gentle rolling undulations on the putting green so Green Grid slopes are meaningful & fun
  const wave1 = Math.sin(x * 0.24 + 0.4) * Math.cos(z * 0.2 - 0.3) * 0.14;
  const wave2 = Math.sin((x + z) * 0.15) * 0.08;
  const ridge = Math.exp(-((x - 1.5) ** 2 + (z + 1.0) ** 2) / 28) * 0.11;

  // Outside the green (> 12m), gently rise toward the fantasy garden border
  const distFromCenter = Math.hypot(x * 1.08, z * 0.9);
  const borderRise = Math.max(0, distFromCenter - 11.5) * 0.12;

  return wave1 + wave2 + ridge + borderRise;
}

export function getTerrainNormal(x: number, z: number): Vec3 {
  const eps = 0.05;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  // Oval putting green
  const rx = x / 10.5;
  const rz = z / 12.0;
  const d2 = rx * rx + rz * rz;
  if (d2 <= 1.0) return 'green';
  if (d2 <= 1.35) return 'fairway';
  if (d2 <= 2.2) return 'rough';
  return 'out';
}

export function getSurfaceFriction(surface: SurfaceType): number {
  switch (surface) {
    case 'green':
      return 0.62; // smooth fast putting green
    case 'fairway':
      return 1.35;
    case 'rough':
      return 2.8;
    case 'out':
      return 4.0;
  }
}
